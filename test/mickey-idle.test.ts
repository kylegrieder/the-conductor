import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { REST } from '../page/scene/mickey/conductor';
import { restPose, tidied } from '../page/scene/mickey/idle';
import { type Drawing, type Point, unpackReel } from '../page/scene/mickey/reel';

const file = readFileSync('page/scene/mickey/dance.bin');
const still = unpackReel(new Uint8Array(file).buffer)[REST] ?? [];
// A closed lid adds an outline to his face, so everything but that layer is compared.
const bodyOf = (drawing: Drawing): readonly Point[] =>
    drawing.filter((_, layer) => layer !== 1).flat(2);
const flat = bodyOf(tidied(still));
const at = (seconds: number): readonly Point[] => bodyOf(restPose(still, seconds));
function inside(line: readonly Point[], x: number, y: number): boolean {
    let within = false;
    line.forEach(([ax, ay], i) => {
        const [bx, by] = line[(i + 1) % line.length] ?? [ax, ay];
        if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) within = !within;
    });
    return within;
}
const MINUTE = Array.from({ length: 60 * 24 }, (_, i) => i / 24);
const moved = (a: readonly Point[], b: readonly Point[]) =>
    a.map(([x, y], i) => Math.hypot(x - (b[i]?.[0] ?? 0), y - (b[i]?.[1] ?? 0)));

describe('Mickey at rest', () => {
    it('starts from the drawing that the dance ends on', () => {
        expect(Math.max(...moved(at(0), flat))).toBeLessThan(0.01);
    });

    it('breathes without ever leaving the spot', () => {
        const furthest = MINUTE.map((seconds) => Math.max(...moved(at(seconds), flat)));
        expect(Math.max(...furthest)).toBeGreaterThan(3);
        expect(Math.max(...furthest)).toBeLessThan(26);
        // The heel of his near shoe
        const heel = flat.findIndex(([x, y]) => x > 340 && y > 340);
        expect(Math.max(...MINUTE.map((s) => moved(at(s), flat)[heel] ?? 99))).toBeLessThan(0.5);
    });

    it('moves smoothly from frame to frame', () => {
        const leaps = MINUTE.slice(1).map((seconds) =>
            Math.max(...moved(at(seconds), at(seconds - 1 / 24))),
        );
        expect(Math.max(...leaps)).toBeLessThan(6);
    });

    it('blinks every few seconds', () => {
        const eyeIn = (drawing: typeof still) =>
            drawing[1]?.find((line) =>
                line.every(([x, y]) => x > 308 && x < 329 && y > 90 && y < 134),
            ) ?? [];
        const eye = eyeIn(still);
        expect(eye.length).toBeGreaterThan(10);
        const height = (outline: readonly Point[]) => {
            const ys = outline.map(([, y]) => y);
            return Math.max(...ys) - Math.min(...ys);
        };
        const shut = MINUTE.map(
            (seconds) => height(eyeIn(restPose(still, seconds))) < height(eye) / 4,
        );
        const blinks = shut.filter((closed, i) => closed && !shut[i - 1]).length;
        expect(blinks).toBeGreaterThan(8);
        expect(blinks).toBeLessThan(24);
        expect(shut.filter(Boolean).length / shut.length).toBeLessThan(0.06);
    });

    it('closes both eyes together', () => {
        const FAR_PUPIL = [293, 106] as const;
        const NEAR_PUPIL = [320, 104] as const;
        const isWhite = (drawing: Drawing, [x, y]: Point) =>
            (drawing[1] ?? []).filter((line) => inside(line, x, y)).length % 2 === 1;
        const open = restPose(still, 0);
        const shut = restPose(still, 2.6 + 0.085);
        for (const pupil of [FAR_PUPIL, NEAR_PUPIL]) {
            expect(isWhite(open, pupil)).toBe(false);
            expect(isWhite(shut, pupil)).toBe(true);
        }
    });

    it('has no speck beside his eye', () => {
        const specks = (drawing: Drawing) =>
            (drawing[1] ?? []).filter((line) =>
                line.every(([x, y]) => x > 323 && x < 332 && y > 120 && y < 129),
            );
        expect(specks(still)).toHaveLength(1);
        expect(specks(tidied(still))).toHaveLength(0);
    });
});
