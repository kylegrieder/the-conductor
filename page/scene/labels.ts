import { Vector3, type PerspectiveCamera } from 'three';

import type { Park } from '../../shared/contract';
import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import { lookLabel, type RideLook } from '../park-now';

export interface LabelBox {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly priority: number;
}
export interface Area {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}

const LABEL_HEIGHT = 44;
const LETTER_WIDTH = 7.8;
const NARROWEST = 64;
const EDGE = 4;
const PHONE = 600;
const DOWN_PRIORITY = 38;
const CLOSED_PRIORITY = -10;
// Keeps a label that is already up from trading places with an equal one as the camera sways.
const STAYING_BONUS = 4;

const areaOf = ({ x, y, width }: LabelBox): Area => ({
    left: x - width / 2,
    top: y - LABEL_HEIGHT,
    right: x + width / 2,
    bottom: y,
});
const overlaps = (a: Area, b: Area) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export function placeLabels(
    boxes: readonly LabelBox[],
    screen: { readonly width: number; readonly height: number },
    limit: number,
    keepClear: readonly Area[] = [],
): readonly string[] {
    const taken = [...keepClear];
    const shown: string[] = [];
    for (const box of [...boxes].sort((a, b) => b.priority - a.priority)) {
        if (shown.length >= limit) break;
        const area = areaOf(box);
        const inside =
            area.left >= EDGE &&
            area.right <= screen.width - EDGE &&
            area.top >= EDGE &&
            area.bottom <= screen.height - EDGE;
        if (!inside || taken.some((other) => overlaps(area, other))) continue;
        taken.push(area);
        shown.push(box.id);
    }
    return shown;
}

// A park with no more than this share of its rides running is closing or closed.
const STRAGGLERS = 0.2;
const PARKS = new Map(RIDES.map(({ id, park }) => [id, park]));

export function openParks(looks: readonly RideLook[]): ReadonlySet<Park> {
    const parks = new Set(PARKS.values());
    return new Set(
        [...parks].filter((park) => {
            const rides = looks.filter(({ id }) => PARKS.get(id) === park);
            const running = rides.filter(({ kind }) => kind !== 'closed' && kind !== 'unknown');
            return running.length > rides.length * STRAGGLERS;
        }),
    );
}

// A closed ride is only worth naming while the rest of its park runs, or it looks like a mistake.
export function labelPriority(look: RideLook, parkOpen = true): number | null {
    if (look.kind === 'wait') return look.minutes;
    if (look.kind === 'down') return DOWN_PRIORITY;
    if (look.kind === 'closed') return parkOpen ? CLOSED_PRIORITY : null;
    return look.kind === 'open' ? 0 : null;
}

export const labelLimit = (width: number): number => (width <= PHONE ? 6 : 16);

interface Label {
    readonly id: string;
    readonly park: Park;
    readonly foot: Vector3;
    readonly node: HTMLElement;
    readonly wait: HTMLElement;
    readonly width: number;
    priority: number | null;
    shown: boolean;
}

export interface Labels {
    show(looks: readonly RideLook[]): void;
    place(camera: PerspectiveCamera, topOf: (id: string) => number): void;
    measure(): void;
    stop(): void;
}

function createLabel(id: string, x: number, z: number): Label {
    const { name, park } = RIDES.find((ride) => ride.id === id) ?? { name: '', park: 'dl' };
    const node = document.createElement('div');
    const wait = document.createElement('b');
    node.append(wait, name);
    const width = Math.max(name.length * LETTER_WIDTH, NARROWEST);
    return {
        id,
        park,
        foot: new Vector3(x, 0, z),
        node,
        wait,
        width,
        priority: null,
        shown: false,
    };
}

function textAreas(): Area[] {
    const text = document.querySelectorAll('header > *, main > p, footer > *');
    const areas = [...text].map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect();
    });
    const mickey = document.querySelector('#mickey')?.getBoundingClientRect();
    return mickey ? [...areas, mickey] : areas;
}

export function createLabels(host: HTMLElement, map: ResortMap): Labels {
    const labels = map.rides.map(({ id, x, z }) => createLabel(id, x, z));
    const at = new Vector3();
    let keepClear: readonly Area[] = [];
    host.replaceChildren(...labels.map(({ node }) => node));
    return {
        measure() {
            keepClear = textAreas();
        },
        show(looks) {
            const known = new Map(looks.map((look) => [look.id, look]));
            const open = openParks(looks);
            for (const label of labels) {
                const look = known.get(label.id);
                label.priority = look ? labelPriority(look, open.has(label.park)) : null;
                if (look) label.wait.textContent = lookLabel(look);
                label.node.classList.toggle('down', look?.kind === 'down');
                label.node.classList.toggle('closed', look?.kind === 'closed');
            }
        },
        place(camera, topOf) {
            const { clientWidth: width, clientHeight: height } = host;
            const boxes = labels.flatMap(({ id, foot, width: wide, priority, shown }) => {
                if (priority === null) return [];
                at.copy(foot)
                    .setY(topOf(id) + 0.7)
                    .project(camera);
                if (at.z >= 1) return [];
                const [x, y] = [((at.x + 1) * width) / 2, ((1 - at.y) * height) / 2];
                return [
                    { id, x, y, width: wide, priority: priority + (shown ? STAYING_BONUS : 0) },
                ];
            });
            const chosen = new Set(
                placeLabels(boxes, { width, height }, labelLimit(width), keepClear),
            );
            const places = new Map(boxes.map((box) => [box.id, box]));
            for (const label of labels) {
                label.shown = chosen.has(label.id);
                label.node.classList.toggle('shown', label.shown);
                const box = places.get(label.id);
                if (!label.shown || !box) continue;
                label.node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
        },
        stop: () => host.replaceChildren(),
    };
}
