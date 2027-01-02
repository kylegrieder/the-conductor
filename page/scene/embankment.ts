import { BoxGeometry, CylinderGeometry, type Mesh } from 'three';

import { addPipe } from './boxes';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { wedge } from './storefronts';

// How far the train station stands above the entrance plaza.
export const RISE = 0.42;
const TRACK = 0.09;
// The level part of the bank, and how far the track takes to come back down.
const LEVEL = { west: -3.2, east: 4 } as const;
const RAMP = 3.4;
const TUNNELS = [-2.6, 3.4] as const;
const TUNNEL_WIDTH = 0.8;

const [GRASS, BRICK, STONE] = ['#45692f', '#8a4a42', '#b3ada2'];

export const onBank = (x: number, z: number): boolean =>
    x > TUNNELS[0] && x < TUNNELS[1] && z > -10.5 && z < -7.6;

// How far the railroad stands above the ground round the Rivers of America, where paths and
// water pass beneath it.
export const NORTH_RISE = 0.46;
const NORTH = { south: -28, east: -8, down: -59.5, ramp: 5.4 } as const;
const ease = (value: number) => {
    const share = Math.min(1, Math.max(0, value));
    return share * share * (3 - 2 * share);
};

// The bridge that carries the railroad and its depot over the way in to Mickey's Toontown.
export const TOON_RISE = 0.5;
const TOON = { west: -3.3, east: 15.3, ramp: 5.4, north: -60 } as const;

function toonHeight(x: number): number {
    return (
        TRACK + TOON_RISE * ease((x - TOON.west) / TOON.ramp) * ease((TOON.east - x) / TOON.ramp)
    );
}

function northHeight(x: number, z: number): number {
    if (x > NORTH.east || z > NORTH.south || z < NORTH.down) return TRACK;
    const [up, down] = [(NORTH.south - z) / NORTH.ramp, (z - NORTH.down) / NORTH.ramp];
    return TRACK + NORTH_RISE * ease(up) * ease(down);
}

export function trackHeight(x: number, z: number): number {
    if (z < TOON.north && x > TOON.west) return toonHeight(x);
    if (z < -12) return northHeight(x, z);
    if (z > -6) return TRACK;
    const beyond = Math.max(LEVEL.west - x, x - LEVEL.east, 0);
    const share = Math.max(0, 1 - beyond / RAMP);
    return TRACK + RISE * share * share * (3 - 2 * share);
}

const CURLS = [
    [0.68, 0.5, 0.17, '#d88a78', 1],
    [1.02, 0.28, 0.15, '#e6b0a4', -1],
    [1.34, 0.52, 0.15, '#d88a78', -1],
] as const;

// The flower portrait that greets everyone at the gates.
function addFloralMickey(put: Put, hasCurls: boolean): void {
    const slope = Math.atan2(RISE, 0.8);
    // Each layer lies a little above the last, so that they never flicker through each other.
    let layer = 0;
    const disc = (x: number, up: number, radius: number, colour: string) => {
        const lift = 0.02 * ++layer;
        const at = [
            x,
            up * Math.sin(slope) + lift * Math.cos(slope),
            0.4 - up * Math.cos(slope) + lift * Math.sin(slope),
        ] as const;
        put(new CylinderGeometry(radius, radius, 0.03, 18), colour, at, (bed) => {
            bed.rotation.x = slope;
        });
    };
    // Curls of flowers on both sides of the portrait
    const onSlope = (x: number, up: number) =>
        [
            x,
            up * Math.sin(slope) + 0.02 * Math.cos(slope),
            0.4 - up * Math.cos(slope) + 0.02 * Math.sin(slope),
        ] as const;
    for (const side of hasCurls ? [-1, 1] : [])
        for (const [x, up, size, colour, way] of CURLS) {
            const line = Array.from({ length: 15 }, (_, i) => {
                const angle = (i / 14) * 4.6 * way;
                const radius = size * (1 - i / 19);
                return onSlope(
                    side * (x + Math.cos(angle) * radius),
                    up + Math.sin(angle) * radius,
                );
            });
            addPipe(put, colour, line, 0.036, 5);
        }
    disc(0, 0.42, 0.42, '#f1e6c8');
    disc(0, 0.4, 0.24, '#2b2a28');
    disc(-0.21, 0.64, 0.12, '#2b2a28');
    disc(0.21, 0.64, 0.12, '#2b2a28');
    disc(0, 0.36, 0.17, '#efc39c');
    disc(0, 0.27, 0.05, '#c2362f');
}

function addTunnel(put: Put): void {
    put(new BoxGeometry(TUNNEL_WIDTH, 0.1, 0.8), STONE, [0, RISE - 0.05, 0]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(TUNNEL_WIDTH + 0.2, 0.05, 0.05), BRICK, [0, RISE + 0.02, side * 0.4]);
        const wall = [(side * (TUNNEL_WIDTH + 0.06)) / 2, RISE / 2, 0] as const;
        put(new BoxGeometry(0.06, RISE, 0.86), STONE, wall);
    }
}

export function createEmbankment(uniforms: Uniforms, isFirstYear = false): Mesh {
    const pieces = createPieces();
    const [westTunnel, eastTunnel] = TUNNELS;
    const [west, east] = [westTunnel + TUNNEL_WIDTH / 2, eastTunnel - TUNNEL_WIDTH / 2];
    // The tunnels' own walls cover the last of the brick, which would flicker at the same place.
    const [middle, width] = [(west + east) / 2, east - west - 0.06];
    const bank = pieces.group(middle, -9.45);
    bank(new BoxGeometry(width, RISE, 1.75), BRICK, [0, RISE / 2, 0]);
    bank(new BoxGeometry(width, 0.03, 1.75), STONE, [0, RISE + 0.015, 0]);
    // In 1955 two plain flights of steps lead down to Town Square.
    for (const side of isFirstYear ? [-1, 1] : []) {
        for (let step = 0; step < 5; step++) {
            const height = (RISE * (5 - step)) / 6;
            const at = [side * 1.1, height / 2, -0.92 - step * 0.09] as const;
            bank(new BoxGeometry(0.6, height, 0.09), STONE, at);
        }
    }
    // A wedge half buried in the ground makes a lawn that slopes towards the gates.
    const lawn = pieces.group(middle, -8.57);
    lawn(wedge(1.6, RISE, width).rotateY(Math.PI / 2), GRASS, [0, 0, 0]);
    addFloralMickey(pieces.group(middle, -8.57 + 0.4), !isFirstYear);
    TUNNELS.forEach((x) => addTunnel(pieces.group(x, -9)));
    for (const [from, direction] of [
        [westTunnel - TUNNEL_WIDTH / 2, -1],
        [eastTunnel + TUNNEL_WIDTH / 2, 1],
    ] as const) {
        for (let i = 0; i < 12; i++) {
            const x = from + direction * ((i + 0.5) * 0.3 + 0.03);
            const height = trackHeight(x, -9) - TRACK;
            if (height < 0.02) continue;
            const slope = pieces.group(x, -9);
            slope(wedge(1.5, height * 1.5, 0.3).rotateY(Math.PI / 2), GRASS, [0, -height * 0.5, 0]);
            slope(new BoxGeometry(0.3, height, 0.5), GRASS, [0, height / 2, 0]);
        }
    }
    return pieces.build(uniforms);
}
