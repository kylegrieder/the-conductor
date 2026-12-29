import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    Vector3,
} from 'three';

import type { Pieces } from '../scene/pieces';
import { addFence } from '../scene/timber';
import type { Signs } from './signs';
import { addPennant, loft } from './solids';

const [WHITE, ROOF, UNDER, GOLD] = ['#f4f1e6', '#c98f7c', '#dd8a3e', '#d9b04a'];
const [BOOTH, MINT] = ['#eef0e4', '#b7cdb9'];
const FLAGS = ['#c23a34', '#e6b93c', '#3a6fb0', '#f4f1e6'];

// The canopy over the turnstiles bows out towards the cars, as part of a wide circle.
const [MIDDLE, RADIUS, FRONT, REACH] = [0.4, 15.5, -5.9, 0.34];
const onCanopy = (share: number, out = 0) => {
    const angle = (share - 0.5) * 0.7;
    const radius = RADIUS + out;
    return {
        x: MIDDLE + Math.sin(angle) * radius,
        z: FRONT - RADIUS + Math.cos(angle) * radius,
        angle,
    };
};

function addCanopy(pieces: Pieces, signs: Signs): void {
    const put = pieces.group(0, 0);
    const line = Array.from({ length: 33 }, (_, i) => {
        const { x, z } = onCanopy(i / 32);
        return new Vector3(x, 0, z);
    });
    const strip = (from: readonly [number, number], to: readonly [number, number]) =>
        loft(line, [from, to]);
    put(strip([REACH, 0.5], [-REACH, 0.5]), ROOF, [0, 0, 0]);
    put(strip([-REACH, 0.45], [REACH, 0.45]), UNDER, [0, 0, 0]);
    for (const side of [-REACH, REACH]) put(strip([side, 0.41], [side, 0.52]), WHITE, [0, 0, 0]);
    for (let i = 0; i <= 16; i++) {
        const { x, z, angle } = onCanopy(i / 16);
        const post = pieces.group(x, z, 1, { turn: angle });
        for (const side of [-0.22, 0.22])
            post(new CylinderGeometry(0.014, 0.014, 0.45, 5), WHITE, [0, 0.225, side]);
        post(new BoxGeometry(0.1, 0.13, 0.26), '#5e6a66', [0, 0.065, 0]);
        post(new ConeGeometry(0.03, 0.12, 6), GOLD, [0, 0.56, 0]);
        post(new SphereGeometry(0.022, 6, 5), GOLD, [0, 0.63, 0]);
        if (i % 2) addPennant(post, FLAGS[(i >> 1) % FLAGS.length] ?? WHITE, 0, 0.6, -0.2);
    }
    // One white disc for each letter of the park's name.
    [...'DISNEYLAND'].forEach((letter, i) => {
        const { x, z, angle } = onCanopy(0.5 + (i - 4.5) * 0.062, REACH + 0.02);
        const disc = pieces.group(x, z, 1, { turn: angle });
        disc(new CylinderGeometry(0.12, 0.12, 0.02, 14).rotateX(Math.PI / 2), WHITE, [0, 0.6, 0]);
        disc(new TorusGeometry(0.12, 0.012, 4, 14), GOLD, [0, 0.6, 0.008]);
        signs.group(x, z, { turn: angle })(
            letter,
            { board: WHITE, ink: '#b3372f', face: 'plain' },
            [0.13, 0.15],
            [0, 0.6, 0.016],
        );
    });
}

// Six wide booths in two staggered rows, each under a flat pale green roof.
const BOOTHS = [-3.6, -2, -0.4, 1.2, 2.8, 4.4].map((x, i) => [x, i % 2 ? -4.05 : -4.65] as const);

function addBooths(pieces: Pieces): void {
    for (const [x, z] of BOOTHS) {
        const put = pieces.group(x, z);
        put(new BoxGeometry(0.62, 0.2, 0.36), BOOTH, [0, 0.1, 0]);
        put(new BoxGeometry(0.58, 0.18, 0.32), '#4b5a58', [0, 0.29, 0]);
        for (const side of [-0.3, 0, 0.3])
            put(new BoxGeometry(0.03, 0.2, 0.37), BOOTH, [side, 0.29, 0]);
        put(new BoxGeometry(1.06, 0.05, 0.62), WHITE, [0, 0.4, 0]);
        put(new BoxGeometry(1, 0.02, 0.56), MINT, [0, 0.43, 0]);
    }
}

// Chain link kept everyone else on the parking lot's side.
function addWire(pieces: Pieces): void {
    const wire = { colour: '#9da3a2', height: 0.24, bars: 3, gap: 0.5, thick: 0.007 };
    const [left, right] = [onCanopy(0), onCanopy(1)];
    const put = pieces.group(0, 0);
    addFence(
        put,
        [
            [left.x - 4.4, 0, left.z - 0.3],
            [left.x, 0, left.z],
        ],
        wire,
    );
    addFence(
        put,
        [
            [right.x, 0, right.z],
            [right.x + 4.4, 0, right.z - 0.3],
        ],
        wire,
    );
}

// The toll booths for the parking lot, off the road on the east side.
function addTolls(pieces: Pieces, signs: Signs): void {
    for (let i = 0; i < 5; i++) {
        const booth = pieces.group(25.6, 10.2 + i * 0.75, 1, { turn: Math.PI / 2 });
        booth(new BoxGeometry(0.2, 0.36, 0.3), '#f0e8d4', [0, 0.18, 0]);
        booth(new BoxGeometry(0.75, 0.04, 0.5), '#5f86a8', [0, 0.4, 0]);
    }
    // The park's name in spaced letters, years before its sign on the boulevard.
    const at = [25.6, 11.7, { turn: Math.PI / 2 }] as const;
    const [put, hang] = [pieces.group(at[0], at[1], 1, at[2]), signs.group(...at)];
    [...'DISNEYLAND'].forEach((letter, i) => {
        const x = (i - 4.5) * 0.37;
        put(new BoxGeometry(0.26, 0.3, 0.03), '#c8453c', [x, 0.6, 0]);
        put(new BoxGeometry(0.02, 0.1, 0.02), '#e9e2d0', [x, 0.44, 0]);
        hang(
            letter,
            { board: '#c8453c', ink: '#f6f0e2', face: 'plain' },
            [0.23, 0.27],
            [x, 0.6, 0.017],
        );
    });
}

export function addEntrance(pieces: Pieces, signs: Signs): void {
    addCanopy(pieces, signs);
    addBooths(pieces);
    addWire(pieces);
    addTolls(pieces, signs);
}
