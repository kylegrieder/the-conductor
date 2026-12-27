import { describe, expect, it } from 'vitest';

import type { Drawing, Point } from '../page/scene/mickey/reel';
import { tapered } from '../tools/trace-cartoon/baton';
import { joinedTongue } from '../tools/trace-cartoon/tongue';
import {
    areaOf,
    opened,
    rounded,
    mend,
    mendAll,
    SAME,
    smoothed,
} from '../tools/trace-cartoon/mend';

const square = (x: number, y: number, size: number): readonly Point[] => [
    [x, y],
    [x + size, y],
    [x + size, y + size],
    [x, y + size],
];
const drawing = (...layers: (readonly (readonly Point[])[])[]): Drawing =>
    Array.from({ length: 7 }, (_, i) => layers[i] ?? []);

describe('mending the traced drawings', () => {
    it('drops specks and keeps everything of any size', () => {
        const mended = mend(
            drawing([square(100, 200, 40)], [square(10, 10, 3), square(50, 50, 20)]),
        );
        expect(mended[0]).toHaveLength(1);
        expect(mended[1]).toHaveLength(1);
    });

    it('closes pinholes between his ears and head, but not the gap between his legs', () => {
        const ink = [square(100, 20, 300), square(200, 60, 7), square(200, 280, 7)];
        expect(mend(drawing(ink))[0]).toHaveLength(2);
    });

    it('takes the wobble out of an edge without shrinking the shape', () => {
        const round = Array.from({ length: 48 }, (_, i): Point => {
            const radius = 40 + (i % 2 ? 0.8 : -0.8);
            const angle = (i / 48) * Math.PI * 2;
            return [200 + Math.cos(angle) * radius, 200 + Math.sin(angle) * radius];
        });
        const radii = smoothed(round).map(([x, y]) => Math.hypot(x - 200, y - 200));
        expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.8);
        expect(areaOf(smoothed(round)) / areaOf(round)).toBeCloseTo(1, 1);
    });

    it('leaves sharp corners where they are', () => {
        expect(smoothed(square(0, 0, 30))).toEqual(square(0, 0, 30));
    });

    it('trims a bulge back to the curve of his ear, and leaves the baton alone', () => {
        const ear = [100, 100, 40] as const;
        expect(rounded([[100, 56]], [ear])[0]?.[1]).toBeCloseTo(60);
        expect(rounded([[100, 40]], [ear])[0]).toEqual([100, 40]);
        expect(rounded([[100, 144]], [ear])[0]).toEqual([100, 144]);
    });

    it('does not flatten one ear where the other overlaps it', () => {
        const onNear: Point = [160 - 24, 100 - 32];
        const far = [100, 100, 40, 14] as const;
        expect(rounded([onNear], [far])[0]).not.toEqual(onNear);
        expect(rounded([onNear], [far, [160, 100, 40]])[0]).toEqual(onNear);
    });

    it('gives a lumpy baton a clean point without moving it', () => {
        const left = Array.from({ length: 21 }, (_, i): Point => [
            96 - (i === 2 ? 4 : 0),
            10 + i * 4,
        ]);
        const right = left.map(([x, y]): Point => [x < 96 ? 106 : 101, y]).reverse();
        const baton = [...left.slice(0, -1), [96, 90], [101, 90], ...right.slice(1)] as Point[];
        const clean = tapered(baton, []);
        const near = clean.filter(([, y]) => y < 40).map(([x]) => Math.abs(x - 98.5));
        expect(Math.max(...near)).toBeLessThan(3);
        expect(Math.min(...clean.map(([, y]) => y))).toBeCloseTo(10, 0);
    });

    it('opens a gap that was painted in, so the park shows through it', () => {
        const patch = square(380, 180, 20);
        const body = square(300, 160, 120);
        const [ink, face] = opened(drawing([body], [patch, square(320, 200, 20)]), [[390, 190]]);
        expect(ink).toEqual([body, patch]);
        expect(face).toHaveLength(1);
    });

    it('joins the pieces of a broken tongue, and keeps it off his chin', () => {
        const pieces = [square(300, 200, 12), square(316, 200, 12)];
        const chin = square(296, 209, 40);
        const joined = joinedTongue(pieces, [chin]);
        expect(joined).toHaveLength(1);
        expect(Math.max(...(joined[0] ?? []).map(([, y]) => y))).toBeLessThan(210);
    });

    it('uses one tracing for each drawing that the film held for two frames', () => {
        const reel = Array.from({ length: 67 }, (_, i) => drawing([square(100 + i, 200, 40)]));
        const mended = mendAll(reel);
        for (const [copy, original] of SAME) expect(mended[copy]).toBe(mended[original]);
    });
});
