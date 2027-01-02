import { Color, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Put } from './pieces';
import { noise, rockStack, type RockPaint } from './rock-shapes';
import type { Section, Stage } from './room';
import { addTimber } from './timber';

// Half of an arch from the floor on one side over to the other, this wide and high.
export const arch = (half: number, high: number, foot = -0.12, corners = 9): Section =>
    Array.from({ length: corners }, (_, i) => {
        const angle = (Math.PI * i) / (corners - 1);
        return [Math.cos(angle) * half, foot + Math.sin(angle) ** 0.7 * (high - foot)] as const;
    });
export const floor = (half: number, up = -0.06): Section => [
    [half * 1.1, up],
    [half * 0.4, up],
    [-half * 0.4, up],
    [-half * 1.1, up],
];

// Rock whose grain comes from noise, in two colours.
export const grain =
    (...colours: readonly [string, string]) =>
    (along: number, aside: number, up: number): Color =>
        new Color(colours[0]).lerp(
            new Color(colours[1]),
            noise(Math.round(along * 6), Math.round(aside * 9 + up * 13)),
        );

export function addCave(
    stage: Stage,
    size: { readonly half: number; readonly high: number; readonly rough?: number },
    paint: ReturnType<typeof grain>,
): void {
    const { half, high, rough = 0.28 } = size;
    stage.wall({ section: arch(half, high), paint, rough });
    stage.wall({ section: floor(half), paint });
}

// Calls for something every so often along a room, on one side and then the other.
export function alternate(
    { length }: Stage,
    gap: number,
    draw: (along: number, side: 1 | -1, i: number) => void,
): void {
    for (let i = 0; (i + 0.5) * gap < length; i++) draw((i + 0.5) * gap, i % 2 ? 1 : -1, i);
}

// Square timber frames that hold a mine shaft up.
export function addShaft(stage: Stage, half: number, high: number, gap = 0.5): void {
    const wood = '#8a6138';
    for (let along = gap / 2; along < stage.length; along += gap) {
        const put = stage.place(along, 0.0001);
        const [foot, top] = [-0.1, high];
        addTimber(put, wood, [0, foot, -half], [0, top, -half], 0.05);
        addTimber(put, wood, [0, foot, half], [0, top, half], 0.05);
        addTimber(put, wood, [0, top, -half - 0.05], [0, top, half + 0.05], 0.06);
    }
}

export function addLantern(
    stage: Stage,
    along: number,
    aside: number,
    up: number,
    reach = 1,
): void {
    const put = stage.glow(along, aside, up);
    put(new CylinderGeometry(0.014, 0.018, 0.045, 6), '#ffd08a', [0, 0, 0]);
    stage.place(along, aside, up)(new ConeGeometry(0.028, 0.02, 6), '#2c2420', [0, 0.034, 0]);
    stage.lamp(along, aside * 0.85, up, { colour: '#ffcf9a', reach, power: 1.3 });
}

// Rock that hangs from the roof, or stands on the floor.
export function addDrip(put: Put, colour: string, tall: number, thick: number, standing = false) {
    const cone = new ConeGeometry(thick, tall, 6);
    if (!standing) cone.rotateX(Math.PI);
    put(cone, colour, [0, (standing ? tall : -tall) / 2, 0]);
}

export function addBoulder(put: Put, paint: RockPaint, tall: number, wide: number, seed: number) {
    const layers = [
        { y: -0.05, radius: wide },
        { y: tall * 0.5, radius: wide * 0.9 },
        { y: tall * 0.85, radius: wide * 0.66 },
        { y: tall, radius: wide * 0.3 },
    ];
    put(rockStack(layers, { sides: 7, seed, rough: 0.35, paint }), 'painted', [0, 0, 0]);
}

export function addBush(put: Put, colour: string, size: number): void {
    put(new SphereGeometry(size, 7, 5), colour, [0, size * 0.7, 0]);
    put(new SphereGeometry(size * 0.7, 7, 5), colour, [size * 0.8, size * 0.5, size * 0.2]);
}

// Blends through colours placed along a stretch from 0 to 1, and keeps the last of them past its ends.
export function blended(
    stops: readonly (readonly [at: number, colour: string])[],
    share: number,
): Color {
    const here = Math.min(1, Math.max(0, share));
    const next = Math.max(
        1,
        stops.findIndex(([at]) => at >= here),
    );
    const [from, to] = [stops[next - 1], stops[next]];
    if (!from || !to) return new Color();
    const by = (here - from[0]) / (to[0] - from[0]);
    return new Color(from[1]).lerp(new Color(to[1]), by);
}
