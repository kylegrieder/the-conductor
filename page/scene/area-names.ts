import { Vector3, type PerspectiveCamera } from 'three';

import { AREAS, type AreaName, type Tier } from './areas';
import { areaOf, firstClear, placeLabels, type Area } from './labels';
import type { Point } from './pick';

// Keeps a name that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 6;
// A name the keyboard is on must not vanish while the camera sways.
const FOCUS_BONUS = 1000;
// Where else the name of a whole park may stand when Mickey or the page's own text is in its way.
const ASIDE = [0, 40, 80, 120, -40, -80].flatMap((right) =>
    [0, -36, 36, -72].map((down) => ({ right, down })),
);

export interface AreaNames {
    // Which names to show, or none while the rides' own names are up.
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
    node.textContent = area.name;
    node.ariaLabel = `Fly to ${area.name}`;
    // The pointer goes to the park below, so only the keyboard and screen readers press these.
    node.addEventListener('click', () => onChoose(area));
    return { area, node, at: new Vector3(...area.at), width: 0, shown: false, aside: ASIDE[0] };
}

// The names of the lands and the parks, which stand in for the rides' names from further away.
export function createAreaNames(
    host: HTMLElement,
    onChoose: (area: AreaName) => void,
    onHidden: () => void,
): AreaNames {
    const names = AREAS.map((area) => createName(area, onChoose));
    const at = new Vector3();
    let tier: Tier | undefined;
    host.replaceChildren(...names.map(({ node }) => node));

    function boxesFor(camera: PerspectiveCamera, taken: readonly Area[]) {
        const { clientWidth, clientHeight } = host;
        const screen = { width: clientWidth, height: clientHeight };
        return names.flatMap((name) => {
            const { area, node, at: stand, width, shown } = name;
            if (!tier || !area.tiers.includes(tier)) return [];
            at.copy(stand).project(camera);
            if (at.z >= 1) return [];
            const [x, y] = [((at.x + 1) * clientWidth) / 2, ((1 - at.y) * clientHeight) / 2];
            const focused = document.activeElement === node ? FOCUS_BONUS : 0;
            const bonus = focused + (shown ? STAYING_BONUS : 0);
            const priority = bonus - stand.distanceTo(camera.position);
            const box = { id: area.name, x, y, width, priority };
            if (tier !== 'parks') return [box];
            // The place it already has comes first, so that it doesn't jump about as the camera sways.
            const places = [name.aside, ...ASIDE].map((aside) => ({
                ...box,
                x: x + (aside?.right ?? 0),
                y: y + (aside?.down ?? 0),
                aside,
            }));
            const clear = firstClear(places, screen, taken);
            name.aside = clear?.aside ?? ASIDE[0];
            return [clear ?? box];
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
            for (const name of names) name.width = name.node.offsetWidth;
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
        pick({ x, y }) {
            return names.find(({ node, shown }) => {
                if (!shown) return false;
                const { left, right, top, bottom } = node.getBoundingClientRect();
                return x >= left && x <= right && y >= top && y <= bottom;
            })?.area;
        },
        stop() {
            if (host.contains(document.activeElement)) onHidden();
            host.replaceChildren();
        },
    };
}
