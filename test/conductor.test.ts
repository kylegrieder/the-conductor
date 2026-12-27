import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    createConductor,
    DRAWINGS,
    ORDER,
    REST,
    type Direction,
} from '../page/scene/mickey/conductor';
import { createMickey } from '../page/scene/mickey';
import { LAYERS, packReel, unpackReel, type Drawing } from '../page/scene/mickey/reel';

const BUSY: Direction = { average: 20, talking: false, performing: true, calm: false };
const conduct = (seconds: number, change: Partial<Direction> = {}, fps = 60) => {
    const conductor = createConductor();
    return Array.from({ length: seconds * fps }, () =>
        conductor.move(1 / fps, { ...BUSY, ...change }),
    ).map(({ drawing }) => drawing);
};
const changes = (shown: readonly number[]) =>
    shown.filter((index, i) => i > 0 && index !== shown[i - 1]).length;

describe('the conductor', () => {
    it('shows the drawings in the order of the film, a little slower than it ran', () => {
        const shown = conduct(10).filter((index, i, all) => index !== all[i - 1]);
        const from = ORDER.indexOf(REST);
        const round = [...ORDER, ...ORDER].slice(from, from + 100);
        const pace = changes(conduct(10)) / 10;
        expect(shown.slice(0, 100)).toEqual(round);
        expect(pace).toBeGreaterThan(17);
        expect(pace).toBeLessThan(20);
    });

    it('dances faster when the waits are longer', () => {
        expect(changes(conduct(10, { average: 70 }))).toBeGreaterThan(
            changes(conduct(10, { average: 5 })),
        );
    });

    it('keeps time on slow and fast screens alike', () => {
        expect(conduct(8, {}, 20).at(-1)).toBe(conduct(8, {}, 120).at(-1));
    });

    it('goes on singing for as long as he talks', () => {
        const late = conduct(30, { talking: true }).slice(6 * 60);
        expect(new Set(late)).toEqual(new Set(ORDER.slice(64, 96)));
    });

    it('rests on one drawing until he is needed', () => {
        const conductor = createConductor();
        const rest = Array.from({ length: 600 }, () =>
            conductor.move(1 / 60, { ...BUSY, performing: false }),
        );
        expect(new Set(rest.map(({ drawing }) => drawing))).toEqual(new Set([REST]));
        expect(rest.at(-1)?.rested).toBeCloseTo(10);
    });

    it('finishes his phrase before he rests again', () => {
        const conductor = createConductor();
        for (let i = 0; i < 60; i++) conductor.move(1 / 60, BUSY);
        const after = Array.from({ length: 6 * 60 }, () =>
            conductor.move(1 / 60, { ...BUSY, performing: false }),
        );
        expect(after[0]?.rested).toBeUndefined();
        const stop = after.findIndex(({ rested }) => rested !== undefined);
        const last = after[stop - 1]?.drawing ?? 0;
        // Both of these lead straight into the resting drawing in the film.
        expect([34, 66]).toContain(last);
        expect(after.at(-1)?.rested).toBeGreaterThan(0);
    });

    it('rests on both feet with his hands low, and not in the middle of a step', () => {
        expect(REST).toBe(35);
    });

    it('stands still for calm visitors', () => {
        expect(new Set(conduct(3, { calm: true })).size).toBe(1);
    });
});

describe('the reel', () => {
    const packed = readFileSync('page/scene/mickey/dance.bin');
    const reel = unpackReel(new Uint8Array(packed).buffer);

    it('gives back what was packed, near and far', () => {
        const outline = [
            [1, 2.25],
            [300, 4],
            [299.5, 5],
            [172, 5],
        ] as const;
        const drawing: Drawing = Array.from({ length: LAYERS }, (_, i) => (i % 2 ? [] : [outline]));
        expect(unpackReel(packReel([drawing, drawing]).buffer)).toEqual([drawing, drawing]);
    });

    it('holds every drawing that the dance calls for, and no other', () => {
        expect(reel).toHaveLength(DRAWINGS);
        expect(new Set(ORDER).size).toBe(DRAWINGS);
    });

    it('gives him ink, a face, shorts and shoes in every drawing', () => {
        for (const [ink, face, shorts, , shoes] of reel) {
            for (const layer of [ink, face, shorts, shoes]) {
                expect(layer?.length).toBeGreaterThan(0);
            }
        }
    });

    it('is a small download', () => {
        expect(packed.length).toBeLessThan(150_000);
    });
});

describe('Mickey', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('asks to be drawn once his drawings arrive, for a park that is resting', async () => {
        const canvas = { getContext: () => ({}), remove: () => undefined };
        vi.stubGlobal('document', { createElement: () => canvas });
        let arrive = (_: Response) => {};
        vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (arrive = resolve)));
        const ready = vi.fn();
        createMickey({ replaceChildren: () => undefined } as unknown as HTMLElement, ready);
        await Promise.resolve();
        expect(ready).not.toHaveBeenCalled();
        arrive(new Response(new Uint8Array(readFileSync('page/scene/mickey/dance.bin'))));
        await vi.waitFor(() => expect(ready).toHaveBeenCalledOnce());
    });
});
