import { Vector3, type PerspectiveCamera } from 'three';

import type { Park } from '../../shared/contract';
import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import { lookLabel, type RideLook } from '../../shared/park-now';
import { columnScale } from './columns';
import { placeChips, type PlacedChip } from './flat-map';
import { areaOf, placeLabels, touched, type Area, type LabelBox } from './label-places';
import { createLabelWatch } from './label-watch';
import { pickRide, type Point, type Spot } from './pick';

export * from './label-places';

const LETTER_WIDTH = 7.8;
const WAIT_LETTER_WIDTH = 12;
const NARROWEST = 64;
const CHIP_LETTER = 7;
const CHIP_SIDES = 14;
const PHONE = 600;
const DOWN_PRIORITY = 38;
const CLOSED_PRIORITY = -10;
// Keeps a label that is already up from trading places with an equal one as the camera sways.
const STAYING_BONUS = 4;
// A label the keyboard is on must not vanish while the camera sways.
const FOCUS_BONUS = 1000;
const COLUMN_RADIUS = 0.62;

const IDLE: ReadonlySet<RideLook['kind']> = new Set(['closed', 'unknown', 'no-forecast']);
// A park with no more than this share of its rides running is closing or closed.
const STRAGGLERS = 0.2;
const PARKS = new Map(RIDES.map(({ id, park }) => [id, park]));

export function openParks(looks: readonly RideLook[]): ReadonlySet<Park> {
    const parks = new Set(PARKS.values());
    return new Set(
        [...parks].filter((park) => {
            const rides = looks.filter(({ id }) => PARKS.get(id) === park);
            const running = rides.filter(({ kind }) => !IDLE.has(kind));
            return running.length > rides.length * STRAGGLERS;
        }),
    );
}

// A closed ride is only worth naming while the rest of its park runs, or it looks like a mistake.
export function labelPriority(look: RideLook, parkOpen = true): number | null {
    if ('minutes' in look) return look.minutes;
    if (look.kind === 'down') return DOWN_PRIORITY;
    if (look.kind === 'closed' || look.kind === 'no-forecast')
        return parkOpen ? CLOSED_PRIORITY : null;
    return look.kind === 'open' ? 0 : null;
}

// Forecast waits are longer than the names of some rides.
export const labelWidth = (name: string, wait: string): number =>
    Math.max(name.length * LETTER_WIDTH, wait.length * WAIT_LETTER_WIDTH, NARROWEST);

export const labelLimit = (width: number): number => (width <= PHONE ? 6 : 16);

interface Label {
    readonly id: string;
    readonly park: Park;
    readonly foot: Vector3;
    readonly node: HTMLButtonElement;
    readonly wait: HTMLElement;
    readonly name: string;
    width: number;
    priority: number | null;
    shown: boolean;
    standing: boolean;
}

export interface Labels {
    show(looks: readonly RideLook[]): void;
    setShown(shown: boolean): void;
    // On the one-hand map every ride shows its wait, and its name where there is room.
    setFlat(flat: boolean): void;
    // Gives back everything on the screen that nothing else should cover.
    place(camera: PerspectiveCamera, topOf: (id: string) => number): readonly Area[];
    // The ride under a point on the screen, by its label, its column or the ground below.
    pick(
        point: Point,
        camera: PerspectiveCamera,
        topOf: (id: string) => number,
        exactly: boolean,
    ): string | undefined;
    measure(): void;
    stop(): void;
}

function createLabel(id: string, x: number, z: number, onChoose: (id: string) => void): Label {
    const { name, park } = RIDES.find((ride) => ride.id === id) ?? { name: '', park: 'dl' };
    const node = document.createElement('button');
    const wait = document.createElement('b');
    node.type = 'button';
    const words = document.createElement('span');
    words.textContent = name;
    node.append(wait, ' ', words);
    // The pointer goes to the park below, so only the keyboard and screen readers press these.
    node.addEventListener('click', () => onChoose(id));
    return {
        id,
        park,
        foot: new Vector3(x, 0, z),
        node,
        wait,
        name,
        width: labelWidth(name, ''),
        priority: null,
        shown: false,
        standing: false,
    };
}

const WORDS = 'header > *, main > p, footer > *';
// The words that are folded away still take up room while they slide out of sight.
const FOLDED = 'header > :not(:has(#title)), #title, #note, .stale main > #status, footer > *';

function textAreas(): Area[] {
    const folded = document.body.classList.contains('folded');
    const text = document.querySelectorAll(folded ? FOLDED : WORDS);
    const areas = [...text].map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect();
    });
    const solid = [
        ...document.querySelectorAll(
            "#mickey, #menu, #menu[aria-expanded='true'] ~ #controls, #tray, #filter-button, #filters, #bubble, #ask, #hood, #ride, #credits, #calendar, #records, #changes",
        ),
    ];
    return [...areas, ...solid.map((element) => element.getBoundingClientRect())];
}

export function createLabels(
    host: HTMLElement,
    map: ResortMap,
    onChoose: (id: string) => void,
    onHidden: () => void,
): Labels {
    const labels = map.rides.map(({ id, x, z }) => createLabel(id, x, z, onChoose));
    const at = new Vector3();
    let keepClear: readonly Area[] = [];
    let visible = true;
    let flat = false;
    const asides = new Map<string, number>();
    const watch = createLabelWatch();
    let covered: readonly Area[] = [];
    host.replaceChildren(...labels.map(({ node }) => node));

    function chipsFor(
        boxes: readonly LabelBox[],
        screen: { readonly width: number; readonly height: number },
    ): ReadonlyMap<string, PlacedChip> {
        const known = new Map(labels.map((label) => [label.id, label]));
        const chips = boxes.map((box) => {
            const { name = '', wait } = known.get(box.id) ?? {};
            const width = (wait?.textContent?.length ?? 0) * CHIP_LETTER + CHIP_SIDES;
            return { ...box, name, width };
        });
        const placed = placeChips(chips, screen, asides, keepClear);
        for (const [id, { aside }] of placed) asides.set(id, aside);
        return placed;
    }

    return {
        measure() {
            watch.reset();
            keepClear = textAreas();
        },
        show(looks) {
            watch.reset();
            const known = new Map(looks.map((look) => [look.id, look]));
            const open = openParks(looks);
            for (const label of labels) {
                const look = known.get(label.id);
                label.standing = look !== undefined && !IDLE.has(look.kind);
                label.priority = look ? labelPriority(look, open.has(label.park)) : null;
                const wait = look ? lookLabel(look) : '';
                if (look) label.wait.textContent = wait;
                label.width = labelWidth(label.name, wait);
                label.node.classList.toggle('down', look?.kind === 'down');
                label.node.classList.toggle(
                    'closed',
                    look?.kind === 'closed' || look?.kind === 'no-forecast',
                );
            }
        },
        setFlat(next) {
            flat = next;
            asides.clear();
            host.classList.toggle('flat', flat);
            watch.reset();
        },
        setShown(next) {
            visible = next;
            watch.reset();
        },
        place(camera, topOf) {
            const heights = labels.map(({ id }) => topOf(id));
            if (!watch.moved(camera, heights, document.activeElement)) return covered;
            const { clientWidth: width, clientHeight: height } = host;
            const boxes = labels.flatMap(({ id, foot, node, width: wide, priority, shown }) => {
                if (priority === null || !visible) return [];
                at.copy(foot)
                    .setY(topOf(id) + 0.7)
                    .project(camera);
                if (at.z >= 1) return [];
                const [x, y] = [((at.x + 1) * width) / 2, ((1 - at.y) * height) / 2];
                const focused = document.activeElement === node ? FOCUS_BONUS : 0;
                const staying = shown ? STAYING_BONUS : 0;
                return [{ id, x, y, width: wide, priority: priority + staying + focused }];
            });
            const chips = flat ? chipsFor(boxes, { width, height }) : undefined;
            const chosen = new Set(
                chips?.keys() ??
                    placeLabels(boxes, { width, height }, labelLimit(width), keepClear),
            );
            const places = new Map<string, Point>(chips ?? boxes.map((box) => [box.id, box]));
            for (const label of labels) {
                label.shown = chosen.has(label.id);
                if (!label.shown && document.activeElement === label.node) onHidden();
                label.node.classList.toggle('shown', label.shown);
                label.node.classList.toggle('named', chips?.get(label.id)?.named === true);
                const box = places.get(label.id);
                if (!label.shown || !box) continue;
                label.node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
            covered = [
                ...keepClear,
                ...(chips
                    ? [...chips.values()].map(({ area }) => area)
                    : boxes.filter(({ id }) => chosen.has(id)).map((box) => areaOf(box))),
            ];
            return covered;
        },
        pick(point, camera, topOf, exactly) {
            if (flat) {
                const shown = labels.filter((label) => label.shown);
                const areas = shown.map(({ wait }) => wait.getBoundingClientRect());
                const chip = shown[touched(point, areas)];
                if (chip) return chip.id;
            }
            const { clientWidth: width, clientHeight: height } = host;
            const screen = (y: number, foot: Vector3) => {
                at.copy(foot).setY(y).project(camera);
                return { x: ((at.x + 1) * width) / 2, y: ((1 - at.y) * height) / 2 };
            };
            const scale = (camera.projectionMatrix.elements[5] * height) / 2;
            const spots = labels.flatMap(({ id, foot, node, shown, standing }): Spot[] => {
                const base = screen(0, foot);
                if (at.z >= 1) return [];
                const away = foot.distanceTo(camera.position);
                const radius = (COLUMN_RADIUS * columnScale(away) * scale) / away;
                const label = shown ? node.getBoundingClientRect() : undefined;
                const top = screen(topOf(id), foot);
                return [{ id, foot: base, top, radius, standing, ...(label && { label }) }];
            });
            return pickRide(point, spots, exactly);
        },
        stop() {
            if (host.contains(document.activeElement)) onHidden();
            host.replaceChildren();
        },
    };
}
