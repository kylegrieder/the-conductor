import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';

import type { Pieces } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

// Smugglers Run's hall runs square in the east and slantwise along the road in the west.
const SLANT = 0.53;
const HALL = 1.625;

// What the aerial photograph shows on the land's big plain roofs.
export const GALAXY_ROOFS: readonly RoofPlan[] = [
    {
        high: HALL,
        units: {
            white: [
                [-21.62, -70.76, 0.53, 1.07, 0.3],
                [-18.44, -70.76, 0.53, 1.07, 0.3],
                [-19.95, -70.05, 0.32, 0.89, 0.26],
                [-21.07, -68.73, 0.32, 0.5, 0.2],
                [-18.2, -67.35, 0.2, 0.8, 0.14],
                [-16.05, -72.3, 1.4, 0.6, 0.12],
            ],
            plant: [
                [-19.95, -71.56, 1.42, 0.14, 0.12],
                [-17.64, -70.37, 0.25, 0.25, 0.1],
                [-15.4, -68.86, 0.15, 0.3, 0.16],
                [-21.75, -69.75, 0.1, 0.9, 0.1],
                [-21.45, -69.75, 0.1, 0.9, 0.1],
                [-18.55, -69.75, 0.1, 0.9, 0.1],
                [-19.05, -69.45, 0.9, 0.1, 0.1],
                [-16.1, -70.6, 0.14, 1.1, 0.1],
                [-22.95, -70.3, 0.4, 0.3, 0.12],
                [-17.2, -68.45, 0.7, 0.12, 0.1],
            ],
            patch: [
                [-24.1, -70.5, 0.7, 0.55, 0.05],
                [-16.57, -70.4, 0.1, 4.2, 0.08],
                [-23.4, -69.3, 0.05, 1.5, 0.03],
                [-20.35, -71.2, 0.05, 2, 0.03],
                [-20.8, -72.3, 4, 0.05, 0.03],
                [-17.6, -69.3, 1.9, 0.05, 0.03],
            ],
        },
    },
    {
        high: HALL,
        turn: SLANT,
        units: {
            white: [
                [-26.76, -68.09, 1.05, 0.6, 0.26],
                [-25.09, -65.25, 1, 0.55, 0.22],
                [-25.82, -66.8, 0.8, 0.35, 0.2],
            ],
            plant: [
                [-25.5, -68.5, 0.9, 0.12, 0.1],
                [-27.3, -67.5, 0.12, 0.7, 0.1],
                [-24.9, -66.5, 1.3, 0.12, 0.1],
                [-26.2, -66, 0.6, 0.12, 0.1],
                [-25.6, -64.6, 0.3, 0.3, 0.1],
                [-26.3, -69.4, 0.35, 0.25, 0.1],
            ],
            patch: [
                [-26.2, -67.5, 2.6, 0.05, 0.03],
                [-25.4, -65.9, 2.2, 0.05, 0.03],
                [-25.6, -69.7, 2, 0.05, 0.03],
            ],
        },
    },
];

// The shed by the Resistance's forest, whose roof arches gently from its front to its back.
const SHED = { x: -32.68, z: -57.57, turn: 0.51, west: -1.3, east: 1.6 } as const;
const [BACK, BACK_EAST, FRONT] = [-1.16, -0.51, 0.69];
export const shedRoofAt = (share: number): number => 0.866 + 0.16 * 4 * share * (1 - share);

function addShedRoof(pieces: Pieces): void {
    const { x, z, turn, west, east } = SHED;
    const put = pieces.group(x, z, 1, { turn });
    const along = (share: number, back: number) => back + (FRONT - back) * share;
    const steps = 10;
    const corners: number[] = [];
    for (let i = 0; i < steps; i++) {
        const [near, far] = [i / steps, (i + 1) / steps];
        const [a, b] = [near, far].map((s) => [west, shedRoofAt(s), along(s, BACK)] as const);
        const [d, c] = [near, far].map((s) => [east, shedRoofAt(s), along(s, BACK_EAST)] as const);
        if (!a || !b || !c || !d) continue;
        const [footWest, footEast] = [
            [west, 0.86, along(0.5, BACK)],
            [east, 0.86, along(0.5, BACK_EAST)],
        ] as const;
        corners.push(...[a, b, c, a, c, d, a, footWest, b, d, c, footEast].flat());
    }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
    shape.computeVertexNormals();
    put(shape, '#c9cac7', [0, 0, 0]);
    const middle = (west + east) / 2;
    const reach = (share: number) => (along(share, BACK) + along(share, BACK_EAST)) / 2;
    const slant = (share: number) => Math.atan2(along(share, BACK) - along(share, BACK_EAST), 2.9);
    for (const share of [0.14, 0.32, 0.5, 0.68, 0.86]) {
        const at = [middle, shedRoofAt(share), reach(share)] as const;
        put(new BoxGeometry(2.8, 0.03, 0.04), '#eceeec', at, (rib) => {
            rib.rotation.y = slant(share);
        });
    }
    for (let i = 0; i < 6; i++) {
        const at = [west + 0.35 + i * 0.42, shedRoofAt(0.6) + 0.01, reach(0.59)] as const;
        put(new BoxGeometry(0.07, 0.06, 0.05), '#4c4f50', at);
    }
}

export function addGalaxyRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    GALAXY_ROOFS.forEach((plan) => addRoofPlan(put, plan));
    addShedRoof(pieces);
}
