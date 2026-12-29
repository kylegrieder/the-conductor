import { ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, addPipe } from './boxes';
import { circle, points } from './outline';
import type { Pieces, Put } from './pieces';
import type { Line } from './timber';

export function addParasol(put: Put, x: number, z: number, colour: string, base = 0): void {
    put(new CylinderGeometry(0.008, 0.008, 0.24, 4, 1, true), '#e8e6de', [x, base + 0.12, z]);
    put(new ConeGeometry(0.15, 0.07, 8), colour, [x, base + 0.25, z]);
}

// Room for a pole, but not for the cloth, which guests walk below.
export const parasolFootprints = (spots: Flat): readonly Flat[] =>
    points(spots).map(({ x, y: z }) => circle(x, z, 0.03));

export interface SlideTower {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly base: number;
    readonly height: number;
    readonly colours: readonly string[];
    readonly frame: string;
    // The same as its frame when left out.
    readonly roof?: string;
}

// An open stair tower with two flumes that wind down to the water.
export function addSlideTower(pieces: Pieces, tower: SlideTower): void {
    const { x, z, turn, base, height, colours, frame, roof = frame } = tower;
    const put = pieces.group(x, z, 1, { turn, base });
    for (const px of [-0.2, 0.2]) {
        for (const pz of [-0.2, 0.2]) {
            addBox(put, frame, [px - 0.02, px + 0.02], [0, height + 0.3], [pz - 0.02, pz + 0.02]);
        }
    }
    for (const share of [0.35, 0.7, 1]) {
        const up = height * share;
        addBox(put, '#d9d4c6', [-0.24, 0.24], [up - 0.02, up], [-0.24, 0.24]);
    }
    put(new ConeGeometry(0.42, 0.18, 4).rotateY(Math.PI / 4), roof, [0, height + 0.38, 0]);
    colours.forEach((colour, i) => {
        const way = i ? 1 : -1;
        const steps = 14;
        const flume: Line = Array.from({ length: steps + 1 }, (_, step) => {
            const share = step / steps;
            const angle = way * share * Math.PI * 1.7;
            const [across, out] = [0.42 * Math.sin(angle), 0.62 - 0.42 * Math.cos(angle)];
            const down = height * (1 - share) + 0.06;
            return [way * (0.24 + 0.12 * i) + across, down, out + share * 0.75];
        });
        addPipe(put, colour, flume, 0.055, 7);
        for (const step of [5, 9]) {
            const [px = 0, up = 0, pz = 0] = flume[step] ?? [];
            addBox(put, frame, [px - 0.012, px + 0.012], [0, up], [pz - 0.012, pz + 0.012]);
        }
    });
}

const GAZEBO_COLUMNS = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    return [Math.sin(angle) * 0.34, Math.cos(angle) * 0.34] as const;
});
export const gazeboFootprints = (x: number, z: number): readonly Flat[] =>
    GAZEBO_COLUMNS.map(([across, out]) => circle(x + across, z + out, 0.03));

// A round summerhouse on columns.
export function addGazebo(pieces: Pieces, x: number, z: number): void {
    const put = pieces.group(x, z);
    put(new CylinderGeometry(0.42, 0.45, 0.05, 12), '#d8d3c8', [0, 0.025, 0]);
    for (const [across, out] of GAZEBO_COLUMNS) {
        const column = new CylinderGeometry(0.014, 0.014, 0.46, 5, 1, true);
        put(column, '#f4f2ec', [across, 0.27, out]);
    }
    put(new CylinderGeometry(0.4, 0.4, 0.05, 12), '#f4f2ec', [0, 0.52, 0]);
    put(new ConeGeometry(0.42, 0.24, 12), '#dfe7ec', [0, 0.665, 0]);
}
