import { Vector3, type PerspectiveCamera } from 'three';

import type { RideLook } from '../../shared/park-now';
import { AREAS, type AreaName, type Tier } from './areas';
import {
    areaOf,
    firstClear,
    LABEL_HEIGHT,
    placeLabels,
    touched,
    type Area,
    type LabelBox,
} from './label-places';
import { averageLabel } from './land-waits';
import type { Point } from './pick';

export { touched };

// Keeps a name that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 6;
// Less than the keyboard's bonus, so that only a name in use outranks a bigger place's.
const MINOR_PENALTY = 500;
// A name the keyboard is on must not vanish while the camera sways.
const FOCUS_BONUS = 1000;
// Where else the name of a whole park may stand when Mickey or the page's own text is in its way.
const ASIDE = [0, 40, 80, 120, -40, -80].flatMap((right) =>
    [0, -36, 36, -72].map((down) => ({ right, down })),
);
type Aside = (typeof ASIDE)[number];
// How much room there must be before a name goes back, or it would hop as the camera sways.
const ROOM = 14;
// Where a name stands: in its own place if there is room, or else where it was, or anywhere clear.
export function placeAside(
    box: LabelBox,
    before: Aside | undefined,
    screen: { readonly width: number; readonly height: number },
    taken: readonly Area[],
): { readonly box: LabelBox; readonly aside: Aside | undefined } {
    const moved = (aside: Aside | undefined) => ({
        ...box,
        x: box.x + (aside?.right ?? 0),
        y: box.y + (aside?.down ?? 0),
        aside,
    });
    const roomy = taken.map(({ left, top, right, bottom }) => ({
        left: left - ROOM,
        top: top - ROOM,
        right: right + ROOM,
        bottom: bottom + ROOM,
    }));
    const clear =
        firstClear([moved(undefined)], screen, roomy) ??
        firstClear([before, ...ASIDE].map(moved), screen, taken);
    return clear ? { box: clear, aside: clear.aside } : { box, aside: undefined };
}

// The part of the screen that a land's tower takes up, as thin as a line.
export function towerOn(
    camera: PerspectiveCamera,
    screen: { readonly width: number; readonly height: number },
    stand: Vector3,
    height: number,
): Area | undefined {
    if (!height) return undefined;
    const foot = stand.clone().setY(0).project(camera);
    const head = stand.clone().setY(height).project(camera);
    if (foot.z >= 1 || head.z >= 1) return undefined;
    const x = ((foot.x + 1) * screen.width) / 2;
    const [top, bottom] = [head, foot].map(({ y }) => ((1 - y) * screen.height) / 2);
    return { left: x, right: x, top: top ?? 0, bottom: bottom ?? 0 };
}

// A tower is there to be tapped even where its name had no room to show.
export function nameOrTower(name: Area | undefined, tower: Area | undefined): Area | undefined {
    if (!name || !tower) return name ?? tower;
    return { ...name, bottom: Math.max(name.bottom, tower.bottom) };
}

export interface AreaNames {
    // Which names to show, or none at all.
    setTier(tier: Tier | undefined): void;
    // Puts the average wait of each land and park beneath its name.
    show(looks: readonly RideLook[]): void;
    // Gives back everything on the screen that the windows onto videos should not cover.
    place(
        camera: PerspectiveCamera,
        taken: readonly Area[],
        topOf: (id: string) => number,
    ): readonly Area[];
    pick(point: Point): AreaName | undefined;
    // Reads the size of each name, which changes with the screen and with the font.
    measure(): void;
    stop(): void;
}

function createName(area: AreaName, onChoose: (area: AreaName) => void) {
    const node = document.createElement('button');
    node.type = 'button';
    const wait = document.createElement('b');
    node.append(area.label ?? area.name, wait);
    if (area.hasCard && area.label) node.ariaLabel = area.name;
    if (!area.hasCard) node.ariaLabel = `Fly to ${area.name}`;
    // The pointer goes to the park below, so only the keyboard and screen readers press these.
    node.addEventListener('click', () => onChoose(area));
    return { area, node, wait, at: new Vector3(...area.at), shown: false };
}

// The names of the lands and the parks, which stand in for the rides' names from further away.
export function createAreaNames(
    host: HTMLElement,
    onChoose: (area: AreaName) => void,
    onHidden: () => void,
): AreaNames {
    const names = AREAS.map((area) => ({
        ...createName(area, onChoose),
        ...{ width: 0, height: LABEL_HEIGHT },
        aside: undefined as Aside | undefined,
        tower: undefined as Area | undefined,
    }));
    const at = new Vector3();
    let tier: Tier | undefined;
    host.replaceChildren(...names.map(({ node }) => node));

    function boxesFor(
        camera: PerspectiveCamera,
        taken: readonly Area[],
        topOf: (id: string) => number,
    ) {
        const { clientWidth, clientHeight } = host;
        const screen = { width: clientWidth, height: clientHeight };
        return names.flatMap((name) => {
            const { area, node, at: stand, width, height, shown } = name;
            name.tower = undefined;
            if (!tier || !area.tiers.includes(tier)) return [];
            const top = tier === 'lands' ? topOf(area.name) : 0;
            name.tower = towerOn(camera, screen, stand, top);
            at.copy(stand)
                .setY(Math.max(stand.y, top + 0.7))
                .project(camera);
            if (at.z >= 1) return [];
            const [x, y] = [((at.x + 1) * clientWidth) / 2, ((1 - at.y) * clientHeight) / 2];
            const focused = document.activeElement === node ? FOCUS_BONUS : 0;
            const bonus = focused + (shown ? STAYING_BONUS : 0);
            const yields = area.minor ? MINOR_PENALTY : 0;
            const priority = bonus - yields - stand.distanceTo(camera.position);
            const box = { id: area.name, x, y, width, height, priority };
            if (tier !== 'parks') return [box];
            const placed = placeAside(box, name.aside, screen, taken);
            name.aside = placed.aside;
            return [placed.box];
        });
    }

    return {
        setTier(next) {
            if (next === tier) return;
            tier = next;
            host.classList.toggle('far', next === 'parks');
            this.measure();
        },
        show(looks) {
            const known = new Map(looks.map((look) => [look.id, averageLabel(look)]));
            let changed = false;
            for (const { area, node, wait } of names) {
                const text = known.get(area.name) ?? '';
                if (text === wait.textContent) continue;
                changed = true;
                wait.textContent = text;
                node.ariaLabel = `Fly to ${area.name}${text && `, ${text} wait`}`;
            }
            if (changed) this.measure();
        },
        measure() {
            for (const name of names) {
                name.width = name.node.offsetWidth;
                name.height = Math.max(name.node.offsetHeight, LABEL_HEIGHT);
            }
        },
        place(camera, taken, topOf) {
            const boxes = boxesFor(camera, taken, topOf);
            if (!boxes.length && !names.some(({ shown }) => shown)) return taken;
            const screen = { width: host.clientWidth, height: host.clientHeight };
            const chosen = new Set(placeLabels(boxes, screen, boxes.length, taken));
            const places = new Map(boxes.map((box) => [box.id, box]));
            for (const name of names) {
                const box = places.get(name.area.name);
                name.shown = box !== undefined && chosen.has(name.area.name);
                if (!name.shown && document.activeElement === name.node) onHidden();
                name.node.classList.toggle('shown', name.shown);
                if (name.shown && box)
                    name.node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
            return [...taken, ...boxes.filter(({ id }) => chosen.has(id)).map(areaOf)];
        },
        pick(point) {
            const areas = names.map(({ node, shown, tower }) => {
                if (!shown) return nameOrTower(undefined, tower);
                const { left, right, top, bottom } = node.getBoundingClientRect();
                return nameOrTower({ left, right, top, bottom }, tower);
            });
            return names[touched(point, areas)]?.area;
        },
        stop() {
            if (host.contains(document.activeElement)) onHidden();
            host.replaceChildren();
        },
    };
}
