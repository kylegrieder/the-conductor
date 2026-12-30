import type { Flat, ResortMap } from '../map/types';
import { rectangle } from './boxes';
import { HOTEL_GARAGE } from './disneyland-hotel';
import { bayRows } from './lot-bays';
import { contains, extent, points, segments } from './outline';
import { DECKS, roofOf } from './parking-structures';
import { PLACE_GARAGE } from './pixar-place-hotel';
import { resortWestFootprints } from './resort-west';
import type { Post } from './street-furniture';
import { LANE } from './streets';
import { nearSegment, surroundingTrees } from './surrounding-spots';
import { createZones } from './zones';

type Kind = 'freeway' | 'street' | 'road' | 'lot' | 'deck';
export interface TownLamp extends Omit<Post, 'reach'> {
    readonly kind: Kind;
}

interface LampLook {
    readonly height: number;
    // Two heads back to back, as in the middle of a parking lot, or one on an arm over the road.
    readonly twin: boolean;
    readonly gap: number;
    readonly pool: { readonly reach: number; readonly strength: number; readonly colour: string };
}
const [SODIUM, WHITE] = ['#ffb46a', '#ffdcae'] as const;
export const LAMP_LOOKS: Readonly<Record<Kind, LampLook>> = {
    freeway: {
        height: 1.25,
        twin: false,
        gap: 4.6,
        pool: { reach: 3.4, strength: 0.42, colour: SODIUM },
    },
    street: {
        height: 0.86,
        twin: false,
        gap: 4.8,
        pool: { reach: 2.7, strength: 0.4, colour: SODIUM },
    },
    road: {
        height: 0.7,
        twin: false,
        gap: 6,
        pool: { reach: 2.5, strength: 0.3, colour: SODIUM },
    },
    lot: {
        height: 0.95,
        twin: true,
        gap: 5,
        pool: { reach: 3.6, strength: 0.36, colour: WHITE },
    },
    deck: {
        height: 0.62,
        twin: true,
        gap: 4.2,
        pool: { reach: 2.9, strength: 0.24, colour: WHITE },
    },
};

const KERB = 0.16;
const ROAD_HALF = 0.31;
// Lamps closer together than this would stand in each other's light.
const APART = 2.4;
const TREE = 0.28;

type Spot = Pick<Post, 'x' | 'z'>;
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const isNear = (a: Spot, b: Spot, reach: number) => distance(a, b) < reach;

// Round each house, from its two corners on the map.
export const houseOutlines = ({ surroundings: { houses } }: ResortMap): readonly Flat[] =>
    Array.from({ length: houses.length / 4 }, (_, i) => {
        const [x0 = 0, z0 = 0, x1 = 0, z1 = 0] = houses.slice(i * 4, i * 4 + 4);
        return [x0, z0, x1, z0, x1, z1, x0, z1];
    });

type Box = ReturnType<typeof extent>;
const CELL = 4;

// Looks only at what is near a place, because phones would take half a second to look at it all.
function nearby<T extends { readonly box: Box }>(all: readonly T[]) {
    const cells = new Map<string, T[]>();
    const cell = (value: number) => Math.floor(value / CELL);
    for (const each of all) {
        const { x0, x1, z0, z1 } = each.box;
        for (let i = cell(x0); i <= cell(x1); i++)
            for (let j = cell(z0); j <= cell(z1); j++) {
                const key = `${i},${j}`;
                const held = cells.get(key);
                if (held) held.push(each);
                else cells.set(key, [each]);
            }
    }
    return ({ x, z }: Spot): readonly T[] => cells.get(`${cell(x)},${cell(z)}`) ?? [];
}

const around = (x: number, z: number, reach: number): Box => ({
    x0: x - reach,
    x1: x + reach,
    z0: z - reach,
    z1: z + reach,
});
const widened = ({ x0, x1, z0, z1 }: Box, by: number): Box => ({
    x0: x0 - by,
    x1: x1 + by,
    z0: z0 - by,
    z1: z1 + by,
});

// Whether a post can stand at a place, clear of every road, wall and tree.
function clearance(map: ResortMap): (spot: Spot) => boolean {
    const { surroundings, streets } = map;
    const solids = [
        ...resortWestFootprints(),
        ...[...map.buildings, ...surroundings.buildings].map(({ outline }) => outline),
        ...surroundings.pools,
        ...houseOutlines(map),
    ].map((outline) => ({ corners: points(outline), box: extent(points(outline)) }));
    const lines = [
        ...streets.map(({ line, lanes }) => [line, (lanes * LANE) / 2 + 0.05] as const),
        ...[...surroundings.roads, ...map.roads].map((line) => [line, ROAD_HALF + 0.02] as const),
        [surroundings.tramway, 0.5] as const,
        ...map.monorail.map((line) => [line, 0.3] as const),
        [map.railroad, 0.35] as const,
    ].flatMap(([line, reach]) =>
        segments(line).map((segment) => ({
            segment,
            reach,
            box: widened(extent(segment), reach),
        })),
    );
    const trees = surroundingTrees(map).map((tree) => ({
        tree,
        box: around(tree.x, tree.z, TREE),
    }));
    const [solidsAt, linesAt, treesAt] = [nearby(solids), nearby(lines), nearby(trees)];
    return (spot) =>
        !linesAt(spot).some(({ segment, reach }) => nearSegment(segment, spot.x, spot.z, reach)) &&
        !solidsAt(spot).some(({ corners }) => contains(corners, spot.x, spot.z)) &&
        !treesAt(spot).some(({ tree }) => isNear(tree, spot, TREE));
}

// Posts down the right-hand side of a line, with their arms over the road.
function alongLine(line: Flat, side: number, kind: Kind): readonly TownLamp[] {
    const { gap } = LAMP_LOOKS[kind];
    let left = gap / 2;
    return segments(line).flatMap(([a, b]) => {
        const length = a.distanceTo(b);
        const ahead = b.clone().sub(a).normalize();
        const turn = Math.atan2(ahead.x, ahead.y);
        const found: TownLamp[] = [];
        for (; left < length; left += gap) {
            const at = a.clone().addScaledVector(ahead, left);
            found.push({
                ...{ x: at.x - ahead.y * side, z: at.y + ahead.x * side },
                ...{ turn, base: 0, kind },
            });
        }
        left -= length;
        return found;
    });
}

// Between the noses of the cars where a lot has marked bays, and spread evenly where it has none.
function lotLamps(outline: Flat, isClear: (spot: Spot) => boolean): readonly TownLamp[] {
    const corners = points(outline);
    const { x0, x1, z0, z1 } = extent(corners);
    const { gap } = LAMP_LOOKS.lot;
    const noses = bayRows(outline)
        .flat()
        .map(({ x, z, long }) => ({ x: x + long[0], z: z + long[1] }));
    const [across, down] = [x1 - x0, z1 - z0].map((size) => Math.max(1, Math.round(size / gap)));
    const cells = Array.from({ length: (across ?? 1) * (down ?? 1) }, (_, i) => ({
        x: x0 + (((i % (across ?? 1)) + 0.5) / (across ?? 1)) * (x1 - x0),
        z: z0 + ((Math.floor(i / (across ?? 1)) + 0.5) / (down ?? 1)) * (z1 - z0),
    }));
    return cells.flatMap((cell) => {
        const spot = noses
            .filter((nose) => isNear(nose, cell, gap / 2))
            .toSorted((a, b) => distance(a, cell) - distance(b, cell))
            .find(isClear);
        const { x, z } = spot ?? cell;
        if (!spot && !(contains(corners, x, z) && isClear(cell))) return [];
        return [{ x, z, turn: 0, base: 0, kind: 'lot' as const }];
    });
}

// Rows of posts down the middle of each open roof, between the cars.
function deckLamps(): readonly TownLamp[] {
    const { gap } = LAMP_LOOKS.deck;
    return DECKS.flatMap((deck) => {
        const [[west, east], base] = [deck.x, roofOf(deck)];
        // Halfway between two rows that are nose to nose
        const aisles = deck.rows
            .slice(1)
            .map((z, i) => ({ z: (z + (deck.rows[i] ?? z)) / 2, wide: z - (deck.rows[i] ?? z) }))
            .filter(({ wide }) => wide < 0.7)
            .map(({ z }) => z);
        const count = Math.round((east - west) / gap);
        return aisles
            .filter((_, i) => i % 2 === 0)
            .flatMap((z, row) =>
                Array.from({ length: count }, (_, i): TownLamp => {
                    const x = west + ((i + (row % 2 ? 0.7 : 0.3)) / count) * (east - west);
                    return { x, z, turn: Math.PI / 2, base, kind: 'deck' };
                }),
            );
    });
}

// On the smaller garages beside the hotels, between two rows of cars.
const garageLamps = (): readonly TownLamp[] =>
    [
        ...[-7.4, -3.4, 0.6].map((z) => ({ x: -81.83, z, base: HOTEL_GARAGE.top })),
        ...[-7.4, -3.4, 0.6].map((z) => ({ x: -80.52, z: z + 2, base: HOTEL_GARAGE.top })),
        ...[32.3, 36.6].map((z) => ({ x: -59.6, z, base: PLACE_GARAGE.top })),
    ].map((spot) => ({ ...spot, turn: 0, kind: 'deck' }));

const LIT_DECKS: readonly Flat[] = [...DECKS, HOTEL_GARAGE, PLACE_GARAGE].map(({ x, z }) =>
    rectangle(x, z).flat(),
);

function plan(map: ResortMap, taken: readonly Spot[]): readonly TownLamp[] {
    const { surroundings, streets } = map;
    const isClear = clearance(map);
    const zones = createZones(map);
    const lots = [...surroundings.parking, ...map.parking];
    const edges = streets.flatMap(({ kind, line, lanes }) => {
        if (kind === 'avenue') return [];
        return alongLine(line, (lanes * LANE) / 2 + KERB, kind);
    });
    // The lands have lamps of their own, so these go only where no land is.
    const roads = [...surroundings.roads, ...map.roads]
        .flatMap((line) => alongLine(line, ROAD_HALF + KERB / 2, 'road'))
        .filter(({ x, z }) => zones.zoneAt(x, z) === 'plain');
    const kept: TownLamp[] = [];
    for (const lamp of [...edges, ...lots.flatMap((lot) => lotLamps(lot, isClear)), ...roads]) {
        const crowded = [taken, kept].some((others) =>
            others.some((other) => isNear(other, lamp, APART)),
        );
        if (!crowded && isClear(lamp)) kept.push(lamp);
    }
    return [...kept, ...deckLamps(), ...garageLamps()];
}

const planned = new WeakMap<ResortMap['surroundings'], readonly TownLamp[]>();

// Every lamp round the resort but those of the avenues, whose places are `taken`.
export function townLamps(map: ResortMap, taken: readonly Spot[]): readonly TownLamp[] {
    const known = planned.get(map.surroundings) ?? plan(map, taken);
    planned.set(map.surroundings, known);
    return known;
}

// The open roofs that their own lamps light from above.
export const litDecks = (): readonly Flat[] => LIT_DECKS;
