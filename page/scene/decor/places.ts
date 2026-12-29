import type { Flat } from '../../map/types';
import { circle } from '../outline';
import { ROUTE_66 } from '../route-66';

// The round bed at the foot of Main Street, which holds the tree in winter and the pumpkin in autumn.
export const TOWN_TREE = { x: 0.4, z: -15.05, radius: 0.42 } as const;
export const POINSETTIAS = { x: 0.35, z: -13.6, radius: 0.33 } as const;
export const DOWNTOWN_TREE = { x: -53.4, z: 3.05, half: 0.4 } as const;
// From one row of shops to the other, and where the garlands hang between them.
export const STREET = {
    west: -0.3,
    east: 1.13,
    swags: [-16.9, -18.4, -19.9, -21.9, -23.4, -24.9],
} as const;
// The fronts step out a little towards the hub, and a side street crosses between the blocks.
const SIDE_STREET = [-21.75, -20.2] as const;
export const buntingAt = (side: 'west' | 'east', z: number): number | undefined => {
    if (z > SIDE_STREET[0] && z < SIDE_STREET[1]) return undefined;
    // Two shops have bay windows, which stand out from the rest of their row
    if (side === 'west') return Math.abs(z + 17.96) < 0.1 ? -0.14 : -0.2;
    if (z > SIDE_STREET[1]) return 1.05;
    return Math.abs(z + 23.21) < 0.3 ? 0.84 : 0.94;
};
export const BUNTING_ALONG = Array.from({ length: 22 }, (_, i) => -16.7 - i * 0.42);

// Bulbs outline only the shops that face the street or the square, and not the roofs behind them.
export function facesGuests(x: number, z: number): boolean {
    if (z > -16) return true;
    // Between the corners of each block stand vents and hatches, which carry no bulbs
    const behind = (z > -25.3 && z < -21.9) || (z > -20 && z < -16.3);
    return behind ? x > -1 && x < 1.75 : x > -1.1 && x < 1.9;
}

// A place on Route 66, by how far along it is and how far to one side.
export function onRoute66(along: number, out: number): readonly [x: number, z: number] {
    const [[x0, z0], [x1, z1]] = ROUTE_66;
    const long = Math.hypot(x1 - x0, z1 - z0);
    const [ahead, across] = [(x1 - x0) / long, (z1 - z0) / long];
    return [x0 + ahead * along + across * out, z0 + across * along - ahead * out];
}
const POST = 0.72;
export const GARLANDS = Array.from({ length: 7 }, (_, i) => ({
    along: 1.6 + i * 1.9,
    posts: [onRoute66(1.6 + i * 1.9, -POST), onRoute66(1.6 + i * 1.9, POST)] as const,
}));

// Beside the porch of Mickey's House.
export const MICKEYS_TREE = { x: -1.025, z: -71.045, radius: 0.11 } as const;
// In front of Minnie's House.
export const MINNIES_TREE = { x: 0.606, z: -71.598, radius: 0.15 } as const;

// Kept clear of guests all year, so that nobody has to move when a season begins.
export const decorFootprints = (): readonly Flat[] => {
    const { x, z, half } = DOWNTOWN_TREE;
    return [
        circle(TOWN_TREE.x, TOWN_TREE.z, TOWN_TREE.radius + 0.04),
        circle(POINSETTIAS.x, POINSETTIAS.z, POINSETTIAS.radius + 0.07),
        ...[MICKEYS_TREE, MINNIES_TREE].map(({ x: tx, z: tz, radius }) =>
            circle(tx, tz, radius + 0.04),
        ),
        [x - half, z - half, x + half, z - half, x + half, z + half, x - half, z + half],
        ...GARLANDS.flatMap(({ posts }) => posts.map(([px, pz]) => circle(px, pz, 0.035))),
    ];
};
