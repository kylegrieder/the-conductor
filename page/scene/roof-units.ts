import { BoxGeometry } from 'three';

import { addBox, type Span } from './boxes';
import type { Pieces, Put } from './pieces';
import { band } from './shapes';

const SHADES = {
    plant: '#8a8c80',
    patch: '#bcc1c2',
    dark: '#44484b',
    brown: '#855a3f',
    white: '#efede6',
    glass: '#9fc6cb',
    tan: '#b9ab93',
    sage: '#a2a494',
} as const;
type Shade = keyof typeof SHADES;

// Something on a flat roof, by its middle, its size and how far it stands up.
export type Unit = readonly [x: number, z: number, wide: number, deep: number, up: number];

export interface RoofPlan {
    readonly high: number;
    readonly turn?: number;
    readonly units: Readonly<Partial<Record<Shade, readonly Unit[]>>>;
}

const SHADE_NAMES = Object.keys(SHADES) as readonly Shade[];

// The machines, hatches and patches that an aerial photograph shows on a roof.
export function addRoofPlan(put: Put, { high, turn = 0, units }: RoofPlan): void {
    for (const [i, shade] of SHADE_NAMES.entries()) {
        // Every colour starts at its own depth, so that no two lie in one plane inside the roof
        const sunk = 0.01 + i * 0.003;
        for (const [x, z, wide, deep, up] of units[shade] ?? []) {
            const box = new BoxGeometry(wide, up + sunk, deep).rotateY(turn);
            put(box, SHADES[shade], [x, high + (up - sunk) / 2, z]);
        }
    }
}

const loop = ([west, east]: Span, [north, south]: Span, inset: number, y: number) =>
    [
        [west + inset, north + inset],
        [east - inset, north + inset],
        [east - inset, south - inset],
        [west + inset, south - inset],
        [west + inset, north + inset],
    ].map(([x = 0, z = 0]) => [x, y, z]);

// A kerb round a rectangle, open in the middle.
export function addKerb(
    put: Put,
    colour: string,
    x: Span,
    [low, high]: Span,
    z: Span,
    wide = 0.05,
    // How far its top slopes down towards the middle.
    dip = 0,
): void {
    const at = (inset: number, y: number) => loop(x, z, inset, y);
    put(band(at(0, low), at(0, high)), colour, [0, 0, 0]);
    put(band(at(0, high), at(wide, high - dip)), colour, [0, 0, 0]);
    put(band(at(wide, high - dip), at(wide, low)), colour, [0, 0, 0]);
}

// Beams across a row of posts, reaching out from a wall or a planted bank.
export interface Trellis {
    readonly line: readonly (readonly [x: number, z: number])[];
    // How far it reaches to the right of the line, and how high it stands.
    readonly reach: number;
    readonly high: number;
    readonly colour: string;
    // The gap between two slats.
    readonly gap?: number;
    // The height of the terrace that it stands on.
    readonly base?: number;
    // Whether it needs posts of its own along the line too, having no wall there.
    readonly free?: boolean;
}

export function addTrellis(pieces: Pieces, trellis: Trellis): void {
    const { line, reach, high, colour, gap = 0.16, base = 0, free = false } = trellis;
    line.slice(1).forEach((to, i) => {
        const [x, z] = line[i] ?? to;
        const [dx, dz] = [to[0] - x, to[1] - z];
        const half = Math.hypot(dx, dz) / 2;
        const put = pieces.group(x + dx / 2, z + dz / 2, 1, { turn: Math.atan2(-dz, dx) });
        for (const out of free ? [reach, 0.04] : [reach]) {
            for (const at of [-half + 0.03, half - 0.03]) {
                addBox(put, colour, [at - 0.022, at + 0.022], [base, high], [out - 0.04, out]);
            }
            const beam: Span = [-half - 0.03, half + 0.03];
            addBox(put, colour, beam, [high, high + 0.03], [out - 0.05, out]);
        }
        const slats = Math.max(2, Math.round((half * 2) / gap));
        for (let slat = 0; slat < slats; slat++) {
            const at = -half + ((slat + 0.5) * half * 2) / slats;
            const across: Span = [at - 0.014, at + 0.014];
            addBox(put, colour, across, [high + 0.025, high + 0.055], [-0.02, reach + 0.08]);
        }
    });
}

// The ground that a trellis covers, for keeping plants out from under it.
export const trellisCover = ({
    line,
    reach,
}: Pick<Trellis, 'line' | 'reach'>): readonly (readonly number[])[] =>
    line.slice(1).map(([bx, bz], i) => {
        const [ax, az] = line[i] ?? [bx, bz];
        const long = Math.hypot(bx - ax, bz - az) || 1;
        const [ox, oz] = [(-(bz - az) / long) * reach, ((bx - ax) / long) * reach];
        return [ax, az, bx, bz, bx + ox, bz + oz, ax + ox, az + oz];
    });
