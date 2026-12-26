import type { Flat } from '../map/types';
import { addLetter } from './block-letters';
import { addBox, rectangle } from './boxes';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';
import { addTimber, type Point } from './timber';

// Across the two walks from the boulevard to the backlot, each with its front to the boulevard.
export const ARCHES = [
    { x: 11.35, z: 14.42, turn: -0.571, half: 0.4 },
    { x: 17.5, z: 13.34, turn: 0, half: 0.36 },
] as const;
export const PYLON = 0.075;
const [HIGH, SPRING, RISE, BAND] = [0.8, 0.52, 0.09, 0.15];
const [TAN, BRONZE, GOLD] = ['#c9a87c', '#3d342e', '#e0c48c'];
const NAME = 'HOLLYWOOD LAND';
const STEPS = 10;

type Arch = (typeof ARCHES)[number];

function addArch(put: Put, half: number): void {
    for (const side of [-1, 1]) {
        const x = side * half;
        addBox(put, '#a98c66', [x - 0.09, x + 0.09], [0, 0.12], [-0.09, 0.09]);
        addBox(put, TAN, [x - PYLON, x + PYLON], [0, HIGH - 0.04], [-PYLON, PYLON]);
        for (const rib of [-0.045, 0, 0.045]) {
            addBox(
                put,
                '#d9bd94',
                [x + rib - 0.012, x + rib + 0.012],
                [0.12, HIGH - 0.08],
                [-0.085, 0.085],
            );
        }
        put(slopes(0.15, 0.06, 0.15, 0.3), TAN, [x, HIGH - 0.01, 0]);
        addBox(put, BRONZE, [x - 0.03, x + 0.03], [0.36, 0.5], [0.07, 0.11]);
    }
    const bow = (share: number) => SPRING + RISE * (1 - (share * 2 - 1) ** 2);
    const inner = half - PYLON + 0.01;
    const at = (share: number, up: number): Point => [(share * 2 - 1) * inner, bow(share) + up, 0];
    for (let i = 0; i < STEPS; i++) {
        const [a, b] = [i / STEPS, (i + 1) / STEPS];
        addTimber(put, BRONZE, at(a, 0), at(b, 0), 0.05, 0.022);
        addTimber(put, BRONZE, at(a, BAND), at(b, BAND), 0.05, 0.022);
        addTimber(put, '#5b5048', at(a, BAND / 2), at(b, BAND / 2), 0.012, BAND);
    }
}

function addName(pieces: Pieces, { x, z, turn, half }: Arch): void {
    const reach = half - 0.125;
    // The gap between the two words is half as wide as a letter
    const step = (reach * 2) / (NAME.length - 1.5);
    const [thick, height] = [0.008, (step * 0.82 - 0.008) / 0.72];
    for (const [i, letter] of [...NAME].entries()) {
        const along = (i > NAME.indexOf(' ') ? i - 0.5 : i) * step - reach;
        const share = along / (half - PYLON) / 2 + 0.5;
        const base = SPRING + RISE * (1 - (share * 2 - 1) ** 2) + (BAND - height) / 2;
        const [ax, az] = placed({ x, z, turn }, [[along, 0.009]]);
        addLetter(pieces.group(ax ?? x, az ?? z, 1, { turn }), letter, base, {
            colour: GOLD,
            height,
            thick,
        });
    }
}

export function addHollywoodArches(pieces: Pieces): void {
    for (const arch of ARCHES) {
        addArch(pieces.group(arch.x, arch.z, 1, { turn: arch.turn }), arch.half);
        addName(pieces, arch);
    }
}

export const archFootprints = (): readonly Flat[] =>
    ARCHES.flatMap((arch) =>
        [-1, 1].map((side) => {
            const x = side * arch.half;
            return placed(arch, rectangle([x - 0.09, x + 0.09], [-0.09, 0.11]));
        }),
    );
export const archRoofs = (): readonly Flat[] =>
    ARCHES.map((arch) => placed(arch, rectangle([-arch.half, arch.half], [-0.03, 0.03])));
