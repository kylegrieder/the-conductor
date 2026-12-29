import { BoxGeometry, CircleGeometry, CylinderGeometry, RingGeometry, SphereGeometry } from 'three';

import type { Uniforms } from '../scene/materials';
import { around, createPieces, type Pieces, type Put } from '../scene/pieces';
import { addTimber } from '../scene/timber';
import { FLIGHT_CIRCLE, FLIGHT_REACH as REACH } from './plots';
import type { Signs } from './signs';
import type { Moving } from './trains';

const [TAR, PALE, DARK, STEEL] = ['#6b6764', '#d9d3c4', '#4a4644', '#c3cacd'];
const [RED, GOLD, WATER, NAVY] = ['#c8282c', '#d2a83e', '#3f9fae', '#2a2f3a'];
// The side towards the halls, from which photographs look across the ring at the rocket.
const NEAR = -2.4;

const flat = (geometry: CircleGeometry | RingGeometry) => geometry.rotateX(-Math.PI / 2);

// Pale quarters in a dark cross, with a compass in the middle and a pool along one edge.
function addFloor(put: Put): void {
    put(flat(new CircleGeometry(REACH, 48)), TAR, [0, 0.016, 0]);
    put(flat(new CircleGeometry(0.72, 48)), PALE, [0, 0.022, 0]);
    put(flat(new RingGeometry(0.82, 0.86, 48)), DARK, [0, 0.022, 0]);
    for (const turn of [0, Math.PI / 2])
        put(new BoxGeometry(1.44, 0.004, 0.09), DARK, [0, 0.026, 0], (stripe) => {
            stripe.rotation.y = turn;
        });
    put(flat(new CircleGeometry(0.19, 28)), DARK, [0, 0.031, 0]);
    put(flat(new CircleGeometry(0.16, 28)), PALE, [0, 0.034, 0]);
    around(4, (angle) => {
        const tip = [Math.sin(angle) * 0.15, 0.037, Math.cos(angle) * 0.15] as const;
        addTimber(put, RED, [0, 0.037, 0], tip, 0.03, 0.004);
    });
    const pool = new RingGeometry(0.86, 0.99, 24, 1, Math.PI * 0.86, Math.PI * 0.5);
    put(flat(pool), WATER, [0, 0.036, 0]);
}

// High wire on posts, benches all round it, and lamps like bunches of balls.
function addFence(put: Put): void {
    const posts = 26;
    const at = (i: number, y: number) => {
        const angle = (i / posts) * Math.PI * 2;
        return [Math.sin(angle) * REACH, y, Math.cos(angle) * REACH] as const;
    };
    for (let i = 0; i < posts; i++) {
        addTimber(put, STEEL, at(i, 0), at(i, 0.24), 0.009);
        for (const height of [0.05, 0.12, 0.18, 0.24])
            addTimber(put, STEEL, at(i, height), at(i + 1, height), 0.004);
    }
    around(18, (angle, i) => {
        if (i % 6 === 5) return;
        const spot = [Math.sin(angle) * 1.12, 0.045, Math.cos(angle) * 1.12] as const;
        put(new BoxGeometry(0.24, 0.014, 0.06), i % 2 ? '#e8e2d2' : '#5f8f8a', spot, (bench) => {
            bench.rotation.y = angle;
        });
    });
    around(8, (angle, i) => {
        const [x, z] = [Math.sin(angle + 0.2) * 1.05, Math.cos(angle + 0.2) * 1.05];
        put(new CylinderGeometry(0.007, 0.009, 0.46, 5), STEEL, [x, 0.23, z]);
        put(new CylinderGeometry(0.08, 0.08, 0.008, 14), '#efe8d4', [x, 0.46, z]);
        for (const [j, height] of [0.3, 0.36, 0.41].entries())
            put(new SphereGeometry(0.02, 7, 5), j === i % 3 ? GOLD : STEEL, [
                x + (j % 2 ? 0.025 : -0.025),
                height,
                z,
            ]);
    });
    // The members' tables, with their models laid out.
    for (const x of [-0.24, 0, 0.24])
        put(new BoxGeometry(0.2, 0.08, 0.07), '#7a6a58', [x, 0.05, 0.9]);
}

function addMast(pieces: Pieces, signs: Signs): void {
    const [x, z] = [
        FLIGHT_CIRCLE[0] + Math.sin(NEAR) * 1.22,
        FLIGHT_CIRCLE[1] + Math.cos(NEAR) * 1.22,
    ];
    const put = pieces.group(x, z, 1, { turn: NEAR });
    const hang = signs.group(x, z, { turn: NEAR });
    for (const [dx, dz] of [
        [-0.09, 0.05],
        [0.09, 0.05],
        [0, -0.08],
    ] as const)
        addTimber(put, '#efe8d4', [dx, 0, dz], [0, 0.72, 0], 0.012);
    put(new CylinderGeometry(0.001, 0.03, 0.2, 6), RED, [0, 0.82, 0]);
    put(new BoxGeometry(0.62, 0.13, 0.014), NAVY, [0.12, 0.5, 0.05]);
    const look = { board: NAVY, ink: '#f4efe2', face: 'plain' } as const;
    hang('ROCKET TO THE MOON', look, [0.6, 0.11], [0.12, 0.5, 0.0585]);
    put(new CylinderGeometry(0.13, 0.13, 0.014, 24).rotateX(Math.PI / 2), GOLD, [-0.3, 0.4, 0]);
    const emblem = { board: '#efe8d4', ink: RED, face: 'plain' } as const;
    hang('FLIGHT\nCIRCLE', emblem, [0.2, 0.12], [-0.3, 0.4, 0.009]);
    put(new CylinderGeometry(0.008, 0.008, 0.4, 5), STEEL, [-0.3, 0.2, -0.01]);
}

export function addFlightCircle(pieces: Pieces, signs: Signs): void {
    // Turned so that its cross lies as it did against the rocket behind it.
    const put = pieces.group(...FLIGHT_CIRCLE, 1, { turn: NEAR + Math.PI / 4 });
    addFloor(put);
    addFence(put);
    addMast(pieces, signs);
}

const [WIRE, HEIGHT, LAP] = [0.62, 0.17, 5];

// A model plane on its wires, going round the member who holds them.
export function createFlyer(uniforms: Uniforms): Moving {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new CylinderGeometry(0.018, 0.022, 0.1, 6), '#3a5a8a', [0, 0.05, 0]);
    put(new SphereGeometry(0.02, 6, 5), '#d9a37c', [0, 0.13, 0]);
    addTimber(put, '#8a8a86', [0, 0.1, 0], [WIRE, HEIGHT, 0], 0.003);
    put(new BoxGeometry(0.026, 0.026, 0.13), RED, [WIRE, HEIGHT, 0]);
    put(new BoxGeometry(0.17, 0.008, 0.045), GOLD, [WIRE, HEIGHT + 0.01, 0.015]);
    put(new BoxGeometry(0.07, 0.006, 0.025), GOLD, [WIRE, HEIGHT + 0.008, -0.06]);
    put(new BoxGeometry(0.006, 0.035, 0.028), RED, [WIRE, HEIGHT + 0.022, -0.06]);
    const object = pieces.build(uniforms);
    object.position.set(FLIGHT_CIRCLE[0], 0.03, FLIGHT_CIRCLE[1]);
    return {
        object,
        move: (seconds) => (object.rotation.y = (-seconds / LAP) * Math.PI * 2),
    };
}
