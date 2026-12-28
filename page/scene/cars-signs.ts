import { BoxGeometry, CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import { circle } from './outline';
import type { Pieces } from './pieces';
import { besideStreet, ROUTE_66, ROUTE_WIDTH } from './route-66';
import { prism } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];
const [TIN, RUST, POST, INK] = ['#a9aeae', '#9a5532', '#6b4a35', '#23262a'];

// Over the way in to Mater's yard, facing the street.
export const GATE = { x: -2.05, z: 29.95, turn: -0.51 } as const;
const REACH = 0.27;
const gatePosts = [-REACH, REACH].map((side): Spot => [
    GATE.x + Math.cos(GATE.turn) * side,
    GATE.z - Math.sin(GATE.turn) * side,
]);

// A sheet of patched tin on two timbers with old tyres hung from it, its lettering left out.
export function addJunkyardGate(pieces: Pieces): void {
    const { x, z, turn } = GATE;
    const put = pieces.group(x, z, 1, { turn });
    for (const side of [-REACH, REACH])
        addTimber(put, POST, [side, 0, 0], [side * 0.96, 0.86, 0], 0.036);
    addTimber(put, POST, [-REACH - 0.09, 0.47, 0], [REACH + 0.09, 0.45, 0], 0.028);
    addBox(put, TIN, [-0.34, 0.34], [0.49, 0.79], [0.012, 0.03]);
    // Ribs of the corrugated sheet, and the patches that hold it together
    for (let i = 0; i < 9; i++) {
        const left = -0.325 + i * 0.075;
        addBox(put, '#c0c5c4', [left, left + 0.022], [0.495, 0.785], [0.02, 0.036]);
    }
    addBox(put, RUST, [-0.36, -0.2], [0.7, 0.81], [0.025, 0.042]);
    addBox(put, RUST, [0.17, 0.35], [0.475, 0.56], [0.025, 0.042]);
    addBox(put, '#7d4227', [-0.17, 0.19], [0.6, 0.7], [0.025, 0.044]);
    for (const [left, wide] of [
        [-0.14, 0.12],
        [0.01, 0.15],
    ] as const)
        addBox(put, '#ffd9a0', [left, left + wide], [0.635, 0.665], [0.03, 0.049], WALL.neon);
    for (const [at, hung] of [
        [-0.17, 0.4],
        [0.14, 0.37],
    ] as const) {
        put(new CylinderGeometry(0.004, 0.004, 0.47 - hung, 4), INK, [at, (0.47 + hung) / 2, 0]);
        put(new TorusGeometry(0.05, 0.02, 6, 12), '#2a2a2c', [at, hung - 0.04, 0]);
    }
}

// The outline of a road sign's shield, with its top towards -z.
const SHIELD: readonly Spot[] = [
    [-0.13, -0.17],
    [0, -0.145],
    [0.13, -0.17],
    [0.175, -0.1],
    [0.165, 0.04],
    [0.1, 0.13],
    [0, 0.185],
    [-0.1, 0.13],
    [-0.165, 0.04],
    [-0.175, -0.1],
];
const grown = (share: number) => SHIELD.map(([x, z]): Spot => [x * share, z * share]);

interface Shield {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // Painted on the road if it has no height.
    readonly high?: number;
    readonly size: number;
}

export function addShield(pieces: Pieces, { x, z, turn, high, size }: Shield): void {
    const put = pieces.group(x, z, 1, { turn });
    const stand = (piece: { rotation: { x: number } }) => {
        if (high !== undefined) piece.rotation.x = Math.PI / 2;
    };
    const [low, step] = high === undefined ? [0, 0.003] : [0.016, 0.005];
    const at = [0, high ?? 0, 0] as const;
    put(prism(grown(size), [0, low + step]), INK, at, stand);
    put(prism(grown(size * 0.88), [0, low + step * 2]), '#f2f0ea', at, stand);
    for (const side of [-0.07, 0.07]) {
        const flat = (geometry: BufferGeometry) =>
            geometry.scale(size, 1, size).translate(0, low + step * 2.6, 0);
        const ring = new TorusGeometry(0.036, 0.012, 4, 10).rotateX(Math.PI / 2);
        put(flat(ring.scale(1, 0.12, 1).translate(side, 0, 0.03)), INK, at, stand);
        // A six is a ring with a stroke that leans back over it from its left
        const stroke = new BoxGeometry(0.024, 0.003, 0.11).rotateY(-0.42);
        put(flat(stroke.translate(side - 0.018, 0, -0.03)), INK, at, stand);
    }
}

const [[X0, Z0], [X1, Z1]] = ROUTE_66;
// Read by somebody who walks in from the courthouse, with the street ahead of them.
const UP_STREET = Math.atan2(X1 - X0, Z1 - Z0);
const PAINTED = [3.4, 7.4, 11.1].map((along) => besideStreet(along, 0.24));
const [SIGN_X, SIGN_Z] = besideStreet(10, ROUTE_WIDTH / 2 + 0.12);
const SIGN_HIGH = 0.52;

export function addRouteShields(pieces: Pieces): void {
    for (const [x, z] of PAINTED) addShield(pieces, { x, z, turn: UP_STREET, size: 1.05 });
    const put = pieces.group(SIGN_X, SIGN_Z, 1, { turn: UP_STREET });
    addTimber(put, '#8b9096', [0, 0, 0], [0, SIGN_HIGH + 0.06, 0], 0.016);
    addShield(pieces, { x: SIGN_X, z: SIGN_Z, turn: UP_STREET, high: SIGN_HIGH, size: 0.62 });
}

export function addCarsSigns(pieces: Pieces): void {
    addJunkyardGate(pieces);
    addRouteShields(pieces);
}

export const carsSignFootprints = (): readonly Flat[] => [
    ...gatePosts.map(([x, z]) => circle(x, z, 0.035)),
    circle(SIGN_X, SIGN_Z, 0.03),
];
