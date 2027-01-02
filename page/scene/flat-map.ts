import type { Orbit } from './camera';
import { overlaps, touched, type Area } from './label-places';
import type { Point } from './pick';

// How near and far the one-hand map goes, in which every ride keeps its wait.
export const FLAT_ZOOM = { nearest: 18, furthest: 42 } as const;
const FLAT_TILT = 1.1;
const USUAL_TILT = 0.6;
// From further than this the whole resort is in view, which the flat map cannot show.
const WHOLE = 100;
const MIDDLE = { x: 0, z: -36 } as const;
const FULL_TURN = 2 * Math.PI;

// The same place seen from nearly overhead, with north up.
export const flattened = (orbit: Orbit, from = orbit.turn): Orbit => ({
    ...orbit,
    ...(orbit.distance > WHOLE && MIDDLE),
    y: 0,
    // The nearest north, so that the camera never spins around to get there.
    turn: Math.round(from / FULL_TURN) * FULL_TURN,
    tilt: FLAT_TILT,
    distance: Math.min(FLAT_ZOOM.furthest, Math.max(FLAT_ZOOM.nearest, orbit.distance)),
});

export const unflattened = (orbit: Orbit): Orbit => ({ ...orbit, tilt: USUAL_TILT });

export interface Chip {
    readonly id: string;
    // The middle of its bottom edge.
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly name: string;
    readonly priority: number;
}

export interface PlacedChip {
    readonly x: number;
    readonly y: number;
    // Which of the places around its ride it took.
    readonly aside: number;
    readonly area: Area;
    // Where its ride's name stands, if there was room for one.
    readonly name: Area | undefined;
}

const HIGH = 24;
// The steps to the places around a ride, in chips, from the nearest outwards.
const ASIDES = [0, 1, 2, 3].flatMap((ring) =>
    [-ring, ...Array.from({ length: 2 * ring }, (_, i) => i - ring + 1)].flatMap((across) =>
        [-ring, ...Array.from({ length: 2 * ring }, (_, i) => i - ring + 1)]
            .filter((down) => Math.max(Math.abs(across), Math.abs(down)) === ring)
            .map((down) => ({ across: across * 0.55, down: down * 1.1 })),
    ),
);
const NAME_LETTER = 6.2;
const NAME_WIDTH = 112;
const NAME_LINE = 13;
const NAME_GAP = 3;

const areaAt = (x: number, y: number, width: number): Area => ({
    left: x - width / 2,
    top: y - HIGH,
    right: x + width / 2,
    bottom: y,
});

function nameArea({ name }: Chip, x: number, bottom: number): Area {
    const letters = name.length * NAME_LETTER;
    const width = Math.min(letters, NAME_WIDTH);
    // Words seldom fill a line, so a long name gets one more line than its letters need.
    const lines = letters > NAME_WIDTH ? Math.ceil(letters / NAME_WIDTH + 0.3) : 1;
    return {
        left: x - width / 2,
        right: x + width / 2,
        top: bottom + NAME_GAP,
        bottom: bottom + NAME_GAP + lines * NAME_LINE,
    };
}

// Every wait on the screen gets a place of its own, and then the names fill the room that is left.
export function placeChips(
    chips: readonly Chip[],
    screen: { readonly width: number; readonly height: number },
    before: ReadonlyMap<string, number>,
    keepClear: readonly Area[] = [],
): ReadonlyMap<string, PlacedChip> {
    const isClear = (area: Area, taken: readonly Area[]) =>
        !taken.some((other) => overlaps(area, other));
    const isSeen = ({ left, right, top, bottom }: Area) =>
        left >= 0 && right <= screen.width && top >= 0 && bottom <= screen.height;
    const waits: Area[] = [];
    const placed = new Map<
        string,
        { chip: Chip; x: number; y: number; aside: number; area: Area }
    >();
    for (const chip of [...chips].sort((a, b) => b.priority - a.priority)) {
        const own = areaAt(chip.x, chip.y, chip.width);
        if (!isSeen(own) || !isClear(own, keepClear)) continue;
        const places = [before.get(chip.id) ?? 0, ...ASIDES.keys()].flatMap((aside) => {
            const step = ASIDES[aside];
            if (!step) return [];
            const [x, y] = [chip.x + step.across * chip.width, chip.y + step.down * HIGH];
            return [{ chip, x, y, aside, area: areaAt(x, y, chip.width) }];
        });
        const place =
            places.find(
                ({ area }) => isSeen(area) && isClear(area, waits) && isClear(area, keepClear),
            ) ?? places[0];
        if (!place) continue;
        waits.push(place.area);
        placed.set(chip.id, place);
    }
    const taken = [...waits, ...keepClear];
    return new Map(
        [...placed].map(([id, { chip, x, y, aside, area }]) => {
            const name = nameArea(chip, x, y);
            const named = isSeen(name) && isClear(name, taken);
            if (named) taken.push(name);
            return [id, { x, y, aside, area, name: named ? name : undefined }];
        }),
    );
}

const areasOf = ({ area, name }: PlacedChip): readonly Area[] => (name ? [area, name] : [area]);

// All the room that the waits and the names take up.
export const chipAreas = (placed: ReadonlyMap<string, PlacedChip>): readonly Area[] =>
    [...placed.values()].flatMap(areasOf);

// The ride whose wait or name is under a tap.
export function chipAt(point: Point, placed: ReadonlyMap<string, PlacedChip>): string | undefined {
    const spots = [...placed].flatMap(([id, chip]) => areasOf(chip).map((area) => ({ id, area })));
    return spots[
        touched(
            point,
            spots.map(({ area }) => area),
        )
    ]?.id;
}
