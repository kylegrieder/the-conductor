import { existsSync, readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { Mickey } from '../page/scene/mickey';
import type { Act } from '../page/scene/mickey/acts';
import { createConductor, wantsWillie } from '../page/scene/willie/conductor';
import { createPlayback } from '../page/scene/willie/playback';

const CELS = 'studies/willie/cels';
const FRAME = 1 / 24;
const direct = (act: Act, average = 20.25, calm = false) => ({ act, average, calm });

function plays(act: Act, frames: number, average?: number): number[] {
    const playback = createPlayback();
    playback.move(0, direct(act, average));
    return Array.from({ length: frames }, () => playback.move(FRAME, direct(act, average)));
}

describe("The 1928 Mickey's playback", () => {
    it('gives one downbeat in two seconds and ends on the drawing it began with', () => {
        const shown = plays('conduct', 48);
        expect(shown.filter((cel, i) => cel === 17 && shown[i - 1] !== 17)).toHaveLength(1);
        expect(shown[0]).toBe(1);
        expect(shown.at(-1)).toBe(1);
    });

    it('conducts a busy park faster than a quiet one', () => {
        const downbeats = (average: number) =>
            plays('conduct', 480, average).filter((cel, i, all) => cel === 17 && all[i - 1] !== 17)
                .length;
        expect(downbeats(60)).toBeGreaterThan(downbeats(0));
    });

    it('starts each action from its beginning', () => {
        const playback = createPlayback();
        for (let i = 0; i < 24; i++) playback.move(FRAME, direct('conduct'));
        playback.move(FRAME, direct('idle'));
        expect(playback.move(FRAME, direct('conduct'))).toBe(1);
    });

    it('stands still for visitors who ask for less motion', () => {
        const playback = createPlayback();
        const shown = Array.from({ length: 96 }, () =>
            playback.move(FRAME, direct('conduct', 20, true)),
        );
        expect(new Set(shown)).toEqual(new Set([1]));
    });

    it('has a drawing for every cel it shows', () => {
        const acts: readonly Act[] = ['idle', 'conduct', 'dance', 'greet'];
        for (const cel of new Set(acts.flatMap((act) => plays(act, 480))))
            expect(existsSync(`${CELS}/${String(cel).padStart(2, '0')}.svg`)).toBe(true);
    });
});

describe("The 1928 Mickey's cels", () => {
    it('share one sheet and fetch nothing', () => {
        const files = readdirSync(CELS);
        expect(files).toHaveLength(24);
        for (const file of files) {
            const art = readFileSync(`${CELS}/${file}`, 'utf8');
            expect(art).toContain('viewBox="0 0 400 440"');
            expect(art).not.toMatch(/href|<script|<image|NaN|undefined/);
        }
    });
});

function stand(log: string[], name: string): Mickey {
    return {
        resize: (width, height) => void log.push(`${name} ${width}x${height}`),
        move: () => void log.push(`${name} moves`),
        dispose: () => void log.push(`${name} goes`),
    };
}
const settled = () => new Promise((done) => setTimeout(done, 0));

describe('the conductor preview', () => {
    it('is only for those who ask for it', () => {
        expect(wantsWillie('?conductor=willie')).toBe(true);
        expect(wantsWillie('')).toBe(false);
        expect(wantsWillie('?conductor=other')).toBe(false);
    });

    it('keeps Mickey until the 1928 one is ready, then swaps at the same size', async () => {
        const log: string[] = [];
        const conductor = createConductor(
            stand(log, 'mickey'),
            async () => stand(log, 'willie'),
            () => void log.push('redraw'),
        );
        conductor.resize(150, 165);
        conductor.move(0, direct('idle'), false);
        await settled();
        conductor.move(0, direct('idle'), false);
        expect(log).toEqual([
            'mickey 150x165',
            'mickey moves',
            'mickey goes',
            'willie 150x165',
            'redraw',
            'willie moves',
        ]);
    });

    it('keeps Mickey when the drawings cannot be fetched', async () => {
        const log: string[] = [];
        const conductor = createConductor(
            stand(log, 'mickey'),
            () => Promise.reject(new Error('offline')),
            () => undefined,
        );
        await settled();
        conductor.move(0, direct('idle'), false);
        expect(log).toEqual(['mickey moves']);
    });

    it('throws away drawings that arrive after the park has closed', async () => {
        const log: string[] = [];
        const conductor = createConductor(
            stand(log, 'mickey'),
            async () => stand(log, 'willie'),
            () => void log.push('redraw'),
        );
        conductor.dispose();
        await settled();
        expect(log).toEqual(['mickey goes', 'willie goes']);
    });
});
