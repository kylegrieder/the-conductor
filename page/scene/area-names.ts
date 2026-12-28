import { Vector3, type PerspectiveCamera } from 'three';

import { AREAS, type AreaName, type Tier } from './areas';
import { areaOf, firstClear, LABEL_HEIGHT, placeLabels, type Area, type LabelBox } from './labels';
import type { Point } from './pick';

// Keeps a name that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 6;
// A name the keyboard is on must not vanish while the camera sways.
const FOCUS_BONUS = 1000;
// Where else the name of a whole park may stand when Mickey or the page's own text is in its way.
const ASIDE = [0, 40, 80, 120, -40, -80].flatMap((right) =>
    [0, -36, 36, -72].map((down) => ({ right, down })),
);
type Aside = (typeof ASIDE)[number];
// How much room there must be before a name goes back, or it would hop as the camera sways.
const ROOM = 14;
// A finger needs a bigger target than a line of small text.
const FINGER = { wide: 10, high: 44 } as const;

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

// The one of some areas that a tap is on, or is nearest to if it only just misses.
export function touched(point: Point, areas: readonly (Area | undefined)[]): number {
    const away = areas.map((area) => {
        if (!area) return Infinity;
        const { left, right, top, bottom } = area;
        const high = Math.max((bottom - top) / 2, FINGER.high / 2);
        const [across, up] = [
            Math.abs(point.x - (left + right) / 2) - (right - left) / 2,
            Math.abs(point.y - (top + bottom) / 2) - (bottom - top) / 2,
        ];
        if (across > FINGER.wide || up > high - (bottom - top) / 2) return Infinity;
        return Math.max(across, 0) + Math.max(up, 0);
    });
    const least = Math.min(...away);
    return least === Infinity ? -1 : away.indexOf(least);
}

export interface AreaNames {
    // Which names to show, or none at all.
    setTier(tier: Tier | undefined): void;
    // Gives back everything on the screen that the windows onto videos should not cover.
    place(camera: PerspectiveCamera, taken: readonly Area[]): readonly Area[];
    pick(point: Point): AreaName | undefined;
    // Reads the size of each name, which changes with the screen and with the font.
    measure(): void;
    stop(): void;
}

function createName(area: AreaName, onChoose: (area: AreaName) => void) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = area.label ?? area.name;
    if (!area.hasCard) node.ariaLabel = `Fly to ${area.name}`;
    else if (area.label) node.ariaLabel = area.name;
    // The pointer goes to the park below, so only the keyboard and screen readers press these.
    node.addEventListener('click', () => onChoose(area));
    return { area, node, at: new Vector3(...area.at), shown: false };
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
    }));
    const at = new Vector3();
    let tier: Tier | undefined;
    host.replaceChildren(...names.map(({ node }) => node));

    function boxesFor(camera: PerspectiveCamera, taken: readonly Area[]) {
        const { clientWidth, clientHeight } = host;
        const screen = { width: clientWidth, height: clientHeight };
        return names.flatMap((name) => {
            const { area, node, at: stand, width, height, shown } = name;
            if (!tier || !area.tiers.includes(tier)) return [];
            at.copy(stand).project(camera);
            if (at.z >= 1) return [];
            const [x, y] = [((at.x + 1) * clientWidth) / 2, ((1 - at.y) * clientHeight) / 2];
            const focused = document.activeElement === node ? FOCUS_BONUS : 0;
            const bonus = focused + (shown ? STAYING_BONUS : 0);
            const priority = bonus - stand.distanceTo(camera.position);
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
        measure() {
            for (const name of names) {
                name.width = name.node.offsetWidth;
                name.height = Math.max(name.node.offsetHeight, LABEL_HEIGHT);
            }
        },
        place(camera, taken) {
            const boxes = boxesFor(camera, taken);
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
            const areas = names.map(({ node, shown }) =>
                shown ? node.getBoundingClientRect() : undefined,
            );
            return names[touched(point, areas)]?.area;
        },
        stop() {
            if (host.contains(document.activeElement)) onHidden();
            host.replaceChildren();
        },
    };
}
