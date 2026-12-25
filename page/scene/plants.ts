import type { GreenKind, ResortMap } from '../map/types';
import { onBank } from './embankment';
import { coveredGround } from './land-footprints';
import { contains, extent, points } from './outline';
import { between, type Random } from './random';
import { createZones, type Zone } from './zones';

export interface Plant {
    readonly kind: 'round' | 'conifer' | 'palm' | 'shrub';
    readonly x: number;
    readonly z: number;
    readonly size: number;
}

// Plants per square map unit.
const DENSITY: Readonly<Record<GreenKind, number>> = { grass: 1.6, wood: 1.5, scrub: 3, sand: 0 };
const PALM_SHARE: Readonly<Partial<Record<Zone, number>>> = {
    adventure: 0.4,
    street: 0.1,
    buena: 0.5,
    hollywood: 0.6,
    pier: 0.5,
    paradise: 0.4,
    cars: 0.15,
};
const ALPINE: ReadonlySet<Zone> = new Set(['bayou', 'grizzly', 'frontier']);
interface Trim {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
    readonly share: number;
    // The share for trees of a wood, which otherwise grow to their full size.
    readonly woods?: number;
    // Whether palms still grow here, which hide little.
    readonly palms?: true;
}

// Trees that are kept small, so that they never hide what stands behind them.
const TRIMMED: readonly Trim[] = [
    { west: -0.35, east: 1.2, north: -26.3, south: -15.9, share: 0.45 },
    { west: -3.4, east: 4, north: -15.9, south: -10, share: 0.75 },
    // The banks of the castle's moat
    { west: -3, east: 4.2, north: -42.5, south: -36, share: 0.55 },
    // Fantasyland's courtyard
    { west: -4.5, east: 3.4, north: -50, south: -42.5, share: 0.5 },
    // The way in to Tomorrowland
    { west: 5, east: 19.5, north: -37.6, south: -28.6, share: 0.5 },
    // Autopia, whose roads run between the trees
    { west: 13.5, east: 31.5, north: -57, south: -42.5, share: 0.65 },
    // The court in front of Pirates of the Caribbean, and the rest of New Orleans Square
    { west: -19, east: -15.2, north: -26.4, south: -23.6, share: 0.32 },
    { west: -25.8, east: -19, north: -26.6, south: -20.5, share: 0.45 },
    // The lawn of the Haunted Mansion, and the railroad station
    { west: -30.4, east: -26, north: -32.6, south: -26.8, share: 0.42 },
    { west: -29.5, east: -25.2, north: -26.8, south: -20.8, share: 0.5 },
    // The Treehouse, and the temple beside its queue bridge
    { west: -15.6, east: -13.1, north: -25.8, south: -22.6, share: 0.5, palms: true },
    { west: -14.9, east: -11.6, north: -23.4, south: -20.7, share: 0.75, woods: 0.75, palms: true },
    // The fronts of the boathouse and the Tiki Room, and the entrance arch
    { west: -11.6, east: -8, north: -27.3, south: -24.9, share: 0.75, palms: true },
    { west: -6.6, east: -3.6, north: -31, south: -29, share: 0.7, palms: true },
    // The river between the dock and the jungle, and the pool below Schweitzer Falls
    { west: -11.3, east: -7.8, north: -24.9, south: -22.6, share: 0.6, woods: 0.65, palms: true },
    { west: -8.7, east: -6.2, north: -19.9, south: -17.8, share: 0.7, woods: 0.7, palms: true },
];
// Where a single tree would stand right in front of something people come to see.
const VIEWS = [
    // The court of Pirates of the Caribbean, the Haunted Mansion's porch, Adventureland's arch
    [-17.05, -24.8, 0.75],
    [-28.1, -29.8, 0.6],
    [-4, -30.3, 0.9],
] as const;
const MATTERHORN = 'faaa8be9-cc1e-4535-ac20-04a535654bd0';

function shuffled<T>(list: readonly T[], random: Random): readonly T[] {
    return list
        .map((item) => ({ item, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ item }) => item);
}

const trimOf = (x: number, z: number) =>
    TRIMMED.find(({ west, east, north, south }) => x > west && x < east && z > north && z <= south);

export function plants(map: ResortMap, random: Random): readonly Plant[] {
    const zones = createZones(map);
    const tree = (x: number, z: number, size: number): Plant => {
        const { id, distance } = zones.nearest(x, z);
        const alpine = distance < 7 && (id === MATTERHORN || ALPINE.has(zones.zoneAt(x, z)));
        return { kind: alpine && random() < 0.55 ? 'conifer' : 'round', x, z, size };
    };
    const mapped = points(map.trees).map(({ x, y: z }): Plant => {
        const trim = trimOf(x, z);
        const palm = random() < (PALM_SHARE[zones.zoneAt(x, z)] ?? 0) || random() < 0.03;
        if (palm && (!trim || trim.palms))
            return { kind: 'palm', x, z, size: between(random, 0.9, 1.25) };
        return tree(x, z, between(random, 0.6, 1.15) * (trim?.share ?? 1));
    });
    const scattered = map.green.flatMap(({ kind, outline }) => {
        const corners = points(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        const count = Math.ceil((x1 - x0) * (z1 - z0) * DENSITY[kind] - random());
        return Array.from({ length: Math.max(count, 0) }).flatMap((): Plant[] => {
            const [x, z] = [between(random, x0, x1), between(random, z0, z1)];
            if (!contains(corners, x, z)) return [];
            if (kind === 'wood') {
                const share = trimOf(x, z)?.woods ?? 1;
                return [tree(x, z, between(random, 0.6, 1.1) * share)];
            }
            return [{ kind: 'shrub', x, z, size: between(random, 0.16, 0.42) }];
        });
    });
    const mesas = map.mesas.map(({ outline }) => points(outline));
    const houses = coveredGround(map).map(points);
    const clear = ({ x, z }: Plant) =>
        !onBank(x, z) &&
        !VIEWS.some(([vx, vz, radius]) => Math.hypot(x - vx, z - vz) < radius) &&
        ![...mesas, ...houses].some((solid) => contains(solid, x, z));
    return shuffled([...mapped, ...scattered].filter(clear), random);
}
