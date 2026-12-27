import { IcosahedronGeometry } from 'three';

import type { Put } from './pieces';
import type { StreetVehicle } from './street-route';

const [FIR, RED] = ['#2f4a2a', '#c01820'];
const BALLS = [RED, '#c99a2e', '#c9ced3'] as const;

const tuft = (put: Put, colour: string, size: number, at: readonly [number, number, number]) =>
    put(new IcosahedronGeometry(size, 0), colour, at);

// A rope of fir and ornaments round the roof of the horseless carriage.
function trimJitney(put: Put): void {
    for (let i = 0; i <= 12; i++) {
        const z = -0.21 + i * 0.028;
        const y = 0.332 - Math.sin((i % 4) * (Math.PI / 4)) * 0.014;
        for (const side of [-1, 1]) {
            tuft(put, FIR, 0.015, [side * 0.09, y, z]);
            if (i % 2) tuft(put, BALLS[((i - 1) / 2) % 3] ?? RED, 0.009, [side * 0.102, y, z]);
        }
    }
    for (let i = -2; i <= 2; i++) tuft(put, FIR, 0.016, [i * 0.036, 0.332, 0.134]);
}

// A spray of poinsettias at the head of every post of the streetcar.
function trimStreetcar(put: Put): void {
    for (let row = 0; row < 6; row++) {
        const z = 0.2 - row * 0.077;
        for (const side of [-1, 1]) {
            tuft(put, FIR, 0.016, [side * 0.094, 0.318, z]);
            tuft(put, RED, 0.013, [side * 0.103, 0.326, z + 0.008]);
            tuft(put, RED, 0.011, [side * 0.102, 0.31, z - 0.008]);
        }
    }
}

// What the vehicles wear for the holidays. The other two were photographed without any.
export const TRIMMINGS: Readonly<Partial<Record<StreetVehicle['name'], (put: Put) => void>>> = {
    streetcar: trimStreetcar,
    jitney: trimJitney,
};
