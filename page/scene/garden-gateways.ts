import { BoxGeometry, ConeGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [CREAM, TRIM, TAN] = ['#efe3c4', '#f8f1dd', '#c9a06a'];

// The cream gateways into the courtyard of Paradise Garden Grill, each facing out of it.
export const GATEWAYS = [
    { x: -35.9, z: 32.25, turn: Math.PI / 2 },
    { x: -37.83, z: 38.45, turn: 0.675 },
] as const;
export const GATE_HALF = 0.48;
export const GATE_TOWER = 0.78;
// How high the arch between the towers is at some distance from its middle.
export const archAt = (x: number): number => 0.66 - (x / GATE_HALF) ** 2 * 0.1;

function addGateway(put: Put): void {
    for (const side of [-1, 1]) {
        const x = side * GATE_HALF;
        put(new BoxGeometry(0.16, 0.22, 0.16), CREAM, [x, 0.11, 0]);
        put(new BoxGeometry(0.17, 0.02, 0.17), TAN, [x, 0.225, 0]);
        put(new BoxGeometry(0.11, GATE_TOWER - 0.22, 0.11), CREAM, [x, (GATE_TOWER + 0.22) / 2, 0]);
        put(new BoxGeometry(0.15, 0.025, 0.15), TRIM, [x, GATE_TOWER, 0]);
        put(new ConeGeometry(0.03, 0.2, 5), TRIM, [x, GATE_TOWER + 0.1, 0]);
        // A globe of light on the arch, either side of its crest
        put(new SphereGeometry(0.03, 7, 5), '#ffffff', [side * 0.2, archAt(0.2) + 0.13, 0]);
        put(new BoxGeometry(0.014, 0.1, 0.014), TRIM, [side * 0.2, archAt(0.2) + 0.06, 0]);
    }
    const steps = 8;
    const across = (i: number) => (i / steps - 0.5) * 2 * GATE_HALF;
    for (const z of [-0.04, 0.04]) {
        for (let i = 0; i < steps; i++) {
            const [from, to] = [across(i), across(i + 1)];
            addTimber(put, TRIM, [from, archAt(from), z], [to, archAt(to), z], 0.02);
            addTimber(put, TRIM, [from, archAt(from) - 0.1, z], [to, archAt(to) - 0.1, z], 0.014);
            const [low, high] = i % 2 ? [from, to] : [to, from];
            addTimber(put, TRIM, [low, archAt(low) - 0.1, z], [high, archAt(high), z], 0.01);
        }
    }
}

export function addGateways(pieces: Pieces): void {
    for (const { x, z, turn } of GATEWAYS) addGateway(pieces.group(x, z, 1, { turn }));
}

export const gatewayFootprints = (): readonly Flat[] =>
    GATEWAYS.flatMap((gate) =>
        // Each with the planter beside it
        [-1, 1].map((side) =>
            placed(gate, [
                [side * (GATE_HALF - 0.08), -0.2],
                [side * (GATE_HALF + 0.24), -0.2],
                [side * (GATE_HALF + 0.24), 0.2],
                [side * (GATE_HALF - 0.08), 0.2],
            ]),
        ),
    );
export const gatewayRoofs = (): readonly Flat[] =>
    GATEWAYS.map(({ x, z }) => circle(x, z, GATE_HALF + 0.1));
