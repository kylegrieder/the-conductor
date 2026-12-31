import { ConeGeometry, CylinderGeometry, LatheGeometry, Vector2, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { addBox } from './boxes';
import { addBlockHouse } from './flat-roofs';
import { around, type Put } from './pieces';
import { band } from './shapes';

type Spot = readonly [x: number, z: number];
type Rise = readonly [away: number, y: number];

const EAVE = 1.4;
const COLLAR = { away: 1.48, y: 2.5 } as const;
export const FINS = 32;
const WHITE = '#f1efe8';
const FIN = '#fbf9f3';
const PANEL = '#e9e6de';
const [WALL, SHADE, PLANT, HATCH] = ['#eceae3', '#8b929c', '#a7aca6', '#b9855f'];

// The roof dips a little between the eave and the collar, like a circus tent.
const profile = (radius: number): readonly Rise[] => [
    [radius, EAVE],
    [radius * 0.84, 1.62],
    [radius * 0.68, 1.91],
    [radius * 0.54, 2.23],
    [COLLAR.away - 0.02, COLLAR.y],
];
const TIER: readonly Rise[] = [
    [1.34, 2.53],
    [0.98, 2.9],
];

// A beam that stands on edge down a roof, running out along the first axis.
function fin(line: readonly Rise[], tall: number, wide: number): BufferGeometry {
    const edge = (side: number, up: number) =>
        line.map(([away, y]) => [away + up * 0.3, y + up, (side * wide) / 2]);
    const [left, right] = [edge(-1, tall), edge(1, tall)];
    const [leftFoot, rightFoot] = [edge(-1, -0.02), edge(1, -0.02)];
    const end = (...corners: readonly (readonly number[] | undefined)[]) =>
        corners.flatMap((corner) => (corner ? [corner] : []));
    return mergeGeometries([
        band(left, right),
        band(right, rightFoot),
        band(leftFoot, left),
        band(end(left[0], right[0]), end(leftFoot[0], rightFoot[0])),
    ]);
}

function addFins(put: Put, count: number, shape: BufferGeometry): void {
    around(count, (angle) =>
        put(shape.clone(), FIN, [0, 0, 0], (piece) => {
            piece.rotation.y = -angle;
        }),
    );
}

const blade = (long: number, wide: number, high: number) =>
    new ConeGeometry(Math.SQRT1_2, 1, 4)
        .rotateY(Math.PI / 4)
        .translate(0, 0.5, 0)
        .scale(long, high, wide);

// Tall blades in pairs and threes, by how far round from the east each stands and how high.
const COLLAR_BLADES: readonly Rise[] = [
    [168, 0.7],
    [180, 0.9],
    [192, 1.05],
    [226, 0.5],
    [240, 0.5],
    [270, 0.55],
    [292, 0.55],
    [330, 0.45],
    [342, 0.5],
    [354, 0.4],
    [40, 0.45],
    [52, 0.55],
    [96, 0.55],
    [118, 0.55],
    [140, 0.45],
];
const CROWN_BLADES: readonly Rise[] = [
    [322, 0.7],
    [336, 0.82],
    [350, 0.95],
];
const MAST = { turn: 0.15, away: 0.85, foot: 2.95, tip: 4.3 } as const;

function addBlades(put: Put): void {
    const ring = (blades: readonly Rise[], away: number, foot: number, long: number) => {
        for (const [degrees, high] of blades) {
            const angle = (degrees * Math.PI) / 180;
            const spot = [Math.cos(angle) * away, foot, Math.sin(angle) * away] as const;
            put(blade(long, 0.055, high), FIN, spot, (piece) => {
                piece.rotation.y = -angle;
            });
        }
    };
    ring(COLLAR_BLADES, COLLAR.away - 0.07, COLLAR.y, 0.2);
    ring(CROWN_BLADES, 1.12, 2.78, 0.22);
    const [x, z] = [Math.cos(MAST.turn) * MAST.away, Math.sin(MAST.turn) * MAST.away];
    put(blade(0.1, 0.1, MAST.tip - MAST.foot), FIN, [x, MAST.foot, z]);
    around(3, (angle) => {
        const spot = [x + Math.cos(angle) * 0.13, MAST.foot, z + Math.sin(angle) * 0.13] as const;
        put(blade(0.13, 0.05, 0.95), FIN, spot, (leg) => {
            leg.rotation.order = 'YXZ';
            leg.rotation.set(0, -angle, 0.09);
        });
    });
}

// A stepped crown, whose upper plates tilt up towards the mast.
function addCrown(put: Put): void {
    const plate = (away: number, y: number, thick: number, tilt = 0, colour = WHITE) =>
        put(new CylinderGeometry(away, away * 0.98, thick, 40), colour, [0, y, 0], (piece) => {
            piece.rotation.z = tilt;
        });
    plate(COLLAR.away + 0.04, COLLAR.y, 0.07);
    const [[foot, low], [top, high]] = [TIER[0] ?? [1, 2.5], TIER[1] ?? [1, 2.9]];
    put(new CylinderGeometry(top, foot, high - low, 40, 1, true), PANEL, [0, (low + high) / 2, 0]);
    addFins(put, 24, fin(TIER, 0.05, 0.05));
    plate(1.26, 2.8, 0.04, 0.07);
    plate(1.12, 2.96, 0.06, 0.035);
    put(new CylinderGeometry(0.4, 0.4, 0.03, 20), PLANT, [-0.38, 2.99, 0.08]);
}

const arc = (from: number, to: number, away: (share: number) => number): readonly Spot[] =>
    Array.from({ length: 17 }, (_, i): Spot => {
        const angle = ((from + ((to - from) * i) / 16) * Math.PI) / 180;
        return [Math.cos(angle) * away(i / 16), Math.sin(angle) * away(i / 16)];
    });

// The deck that the queue crosses, only on the side of the courtyard.
function addTerrace(put: Put, radius: number): void {
    const sector = (reach: number): readonly Spot[] => [
        ...arc(-132, -12, (share) => radius + reach - Math.max(0, share - 0.6) * 1.6),
        ...arc(-12, -132, () => radius * 0.92),
    ];
    addBlockHouse(put, { outline: sector(0.68), high: 0.92, wall: SHADE, roof: WALL });
    addBlockHouse(put, {
        outline: sector(0.75),
        from: 0.92,
        high: 1.04,
        wall: WALL,
        roof: WALL,
        rim: WHITE,
    });
    // A step up to the foot of the roof
    addBlockHouse(put, {
        outline: sector(0.28),
        from: 1.04,
        high: 1.25,
        wall: WHITE,
        roof: WHITE,
    });
    addBox(put, HATCH, [-2.6, -2.15], [1.03, 1.15], [-3.05, -2.75]);
    addBox(put, HATCH, [2.72, 3.1], [1.03, 1.15], [-1.95, -1.7]);
}

export function addSpaceMountain(put: Put, radius: number): void {
    // The lower walls stand further out, round the PeopleMover's old track
    put(new CylinderGeometry(radius * 1.09, radius * 1.09, 1, 48), WALL, [0, 0.5, 0]);
    // Dark glass under the eave makes the roof seem to float.
    put(new CylinderGeometry(radius * 0.94, radius * 0.92, 0.4, 48), SHADE, [0, 1.2, 0]);
    const line = profile(radius);
    const roof = line.map(([away, y]) => new Vector2(away, y));
    put(new LatheGeometry(roof, 64), PANEL, [0, 0, 0]);
    put(new CylinderGeometry(radius * 1.01, radius * 0.99, 0.07, 64), WHITE, [0, EAVE, 0]);
    addFins(put, FINS, fin(line, 0.14, 0.14));
    addCrown(put);
    addBlades(put);
    addTerrace(put, radius);
}
