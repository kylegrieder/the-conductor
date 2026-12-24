import { describe, expect, it } from 'vitest';

import {
    chosenLevel,
    createGovernor,
    LEVELS,
    type Governor,
    type Level,
} from '../page/scene/quality';

function run(governor: Governor, count: number, ms: number): Level {
    let level = governor.frame(ms);
    for (let i = 1; i < count; i++) level = governor.frame(ms);
    return level;
}

describe('createGovernor', () => {
    it('keeps the level when frames are fast', () => {
        expect(run(createGovernor('high', false), 200, 16)).toBe('high');
    });

    it('lowers the level after a slow stretch', () => {
        const governor = createGovernor('high', false);
        expect(run(governor, 89, 24)).toBe('high');
        expect(governor.frame(24)).toBe('medium');
    });

    it('gives up high detail as soon as frames fall behind the screen', () => {
        expect(run(createGovernor('high', false), 90, 18.3)).toBe('medium');
        expect(run(createGovernor('high', false), 600, 16.8)).toBe('high');
    });

    it('holds on to medium for a screen that is only a little slow', () => {
        expect(run(createGovernor('high', false), 600, 20)).toBe('medium');
    });

    it('allows a phone slower frames', () => {
        expect(run(createGovernor('medium', true), 300, 36)).toBe('medium');
        expect(run(createGovernor('medium', true), 90, 45)).toBe('low');
    });

    it('measures again after lowering, and stops at low', () => {
        const governor = createGovernor('high', false);
        expect(run(governor, 179, 30)).toBe('medium');
        expect(governor.frame(30)).toBe('low');
        expect(run(governor, 400, 90)).toBe('low');
    });

    it('never raises the level by itself', () => {
        const governor = createGovernor('high', false);
        run(governor, 90, 30);
        expect(run(governor, 1000, 4)).toBe('medium');
    });

    it('notices a screen that shows every other frame late', () => {
        const governor = createGovernor('high', false);
        run(governor, 30, 16.7);
        const levels = Array.from({ length: 60 }, (_, i) =>
            governor.frame(i % 2 && i > 2 ? 33.4 : 16.7),
        );
        expect(levels.at(-1)).toBe('medium');
    });

    it('forgives a few hitches', () => {
        const governor = createGovernor('high', false);
        run(governor, 30, 16.7);
        const levels = Array.from({ length: 60 }, (_, i) => governor.frame(i < 5 ? 200 : 16.7));
        expect(levels.at(-1)).toBe('high');
    });

    it('ignores a single long pause', () => {
        const governor = createGovernor('high', false);
        run(governor, 60, 16);
        governor.frame(3000);
        expect(run(governor, 200, 16)).toBe('high');
        expect(run(createGovernor('high', false), 200, 400)).toBe('high');
    });
});

describe('chosenLevel', () => {
    it('reads a fixed level from the address', () => {
        expect(chosenLevel('?view=park&quality=low')).toBe('low');
    });

    it('ignores anything else', () => {
        expect(chosenLevel('?view=park')).toBeUndefined();
        expect(chosenLevel('?quality=toString')).toBeUndefined();
    });
});

describe('LEVELS', () => {
    it('asks less of the computer at each step down', () => {
        const { high, medium, low } = LEVELS;
        for (const key of [
            'pixelRatio',
            'smoothing',
            'shadowSize',
            'plantShare',
            'people',
        ] as const) {
            expect(high[key]).toBeGreaterThanOrEqual(medium[key]);
            expect(medium[key]).toBeGreaterThanOrEqual(low[key]);
        }
    });
});
