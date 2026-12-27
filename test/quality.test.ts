import { describe, expect, it } from 'vitest';

import {
    initialQuality,
    renderRatio,
    createGovernor,
    createResolution,
    governorFor,
    LEVELS,
    type Governor,
    type Level,
} from '../page/scene/quality';

function timed(start: Level, { phone = false, screen = 16.7 } = {}): Governor {
    const governor = createGovernor(start, phone);
    while (governor.timing()) governor.frame(screen);
    return governor;
}

function run(governor: Governor, seconds: number, frame: number | ((i: number) => number)): Level {
    let level = governor.level();
    for (let [i, spent] = [0, 0]; spent < seconds * 1000; i++) {
        const ms = typeof frame === 'number' ? frame : frame(i);
        level = governor.frame(ms);
        spent += ms;
    }
    return level;
}

describe('createGovernor', () => {
    it('keeps the level when frames are fast', () => {
        expect(run(timed('high'), 60, 16.8)).toBe('high');
    });

    it('lowers the level when frames stay slow', () => {
        expect(run(timed('high'), 5, 24)).not.toBe('high');
    });

    it('gives the park a second to settle first', () => {
        const governor = timed('high');
        run(governor, 0.9, 60);
        expect(run(governor, 10, 16.7)).toBe('high');
    });

    it('gives up high detail as soon as frames fall behind the screen', () => {
        expect(run(timed('high'), 10, 18.3)).toBe('medium');
    });

    it('holds on to medium for a screen that is only a little slow', () => {
        expect(run(timed('high'), 60, 20)).toBe('medium');
    });

    it('keeps the fuller low level on a screen that is only a little slow', () => {
        expect(run(timed('high'), 60, 26)).toBe('low');
    });

    it('goes on down while frames are still slow, and stops at the lowest', () => {
        expect(run(timed('high'), 60, 40)).toBe('lowest');
    });

    it('allows a phone slower frames', () => {
        expect(run(timed('medium', { phone: true }), 60, 36)).toBe('medium');
        expect(run(timed('medium', { phone: true }), 60, 45)).toBe('lowest');
    });

    it('never raises the level by itself', () => {
        const governor = timed('medium');
        expect(run(governor, 60, 4)).toBe('medium');
    });

    it('notices a screen that shows every other frame late', () => {
        expect(run(timed('high'), 10, (i) => (i % 2 ? 33.4 : 16.7))).not.toBe('high');
    });

    it('lowers a computer that takes a third of a second per frame', () => {
        expect(run(timed('high'), 30, 333)).toBe('lowest');
    });

    it('does not blame the computer for a slow screen', () => {
        expect(run(timed('high', { screen: 20 }), 60, 20)).toBe('high');
        expect(run(timed('high', { screen: 33.3 }), 60, 33.4)).toBe('high');
    });

    it('forgives one bad second', () => {
        const governor = timed('high');
        run(governor, 5, 16.7);
        run(governor, 1, 40);
        expect(run(governor, 20, 16.7)).toBe('high');
    });

    it('ignores a single long pause', () => {
        const governor = timed('high');
        run(governor, 5, 16.7);
        governor.frame(3000);
        expect(run(governor, 10, 16.7)).toBe('high');
    });

    it('starts judging again after a restart', () => {
        const governor = timed('high');
        for (let i = 0; i < 20; i++) {
            governor.restart();
            run(governor, 0.9, 60);
        }
        expect(governor.level()).toBe('high');
    });
});

describe('governorFor', () => {
    it('keeps a level fixed by the address', () => {
        const governor = governorFor('?view=park&quality=high', false);
        expect(governor.timing()).toBe(false);
        expect(run(governor, 60, 100)).toBe('high');
    });

    it('starts conservatively', () => {
        expect(governorFor('?view=park', false).level()).toBe('medium');
        expect(governorFor('?quality=toString', true).level()).toBe('low');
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
            'cars',
        ] as const) {
            expect(high[key]).toBeGreaterThanOrEqual(medium[key]);
            expect(medium[key]).toBeGreaterThanOrEqual(low[key]);
        }
    });
});
it('limits large screens even at high device pixel ratios', () => {
    expect(initialQuality(false, 4, 8)).toBe('low');
    expect(initialQuality(false, 8, 4)).toBe('low');
    for (const settings of Object.values(LEVELS))
        expect(renderRatio(2560, 1600, 3, settings) ** 2 * 2560 * 1600).toBeLessThanOrEqual(
            settings.pixels + 0.01,
        );
});
it('escapes sustained severe stalls after settling', () => {
    expect(run(timed('high'), 2.2, 100)).toBe('lowest');
});
it('reduces resolution for sustained stalls and restores it after prolonged headroom', () => {
    const resolution = createResolution();
    for (let i = 0; i < 29; i++) expect(resolution.frame(50)).toBe(false);
    resolution.frame(0);
    expect(resolution.frame(50)).toBe(false);
    for (let i = 0; i < 29; i++) resolution.frame(50);
    expect(resolution.scale()).toBe(0.8);
    for (let i = 0; i < 500; i++) resolution.frame(20);
    expect(resolution.scale()).toBe(1);
});
