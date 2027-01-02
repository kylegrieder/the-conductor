import { describe, expect, it } from 'vitest';

import {
    createGovernor,
    createSavingGovernor,
    governorFor,
    isEarly,
    LEVELS,
    renderRatio,
    savingLevel,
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

    it('starts computers at high and phones at medium', () => {
        expect(governorFor('?view=park', false).level()).toBe('high');
        expect(governorFor('?quality=toString', true).level()).toBe('medium');
    });
});

describe('LEVELS', () => {
    it('keeps the fine shading of corners, leaves and walls to the highest', () => {
        const fine = Object.entries(LEVELS).filter(([, { fine }]) => fine);
        expect(fine.map(([level]) => level)).toEqual(['high']);
    });

    it('asks less of the computer at each step down', () => {
        const { high, medium, low } = LEVELS;
        for (const key of [
            'pixelRatio',
            'smoothing',
            'shadowSize',
            'plantShare',
            'cars',
        ] as const) {
            expect(high[key]).toBeGreaterThanOrEqual(medium[key]);
            expect(medium[key]).toBeGreaterThanOrEqual(low[key]);
        }
    });
});

describe('renderRatio', () => {
    const [WIDE, HUGE] = [
        { width: 1920, height: 1080 },
        { width: 3840, height: 2160 },
    ];

    it('leaves screens up to Full HD as sharp as their level allows', () => {
        for (const level of ['high', 'medium', 'low', 'lowest'] as const)
            expect(renderRatio(WIDE, 3, LEVELS[level])).toBe(LEVELS[level].pixelRatio);
    });

    it('never draws more than the screen can show', () => {
        expect(renderRatio(WIDE, 1, LEVELS.high)).toBe(1);
    });

    it('caps the pixels of a very large screen', () => {
        const ratio = renderRatio(HUGE, 2, LEVELS.high);
        expect(ratio).toBeLessThan(1.75);
        expect(ratio ** 2 * HUGE.width * HUGE.height).toBeCloseTo(LEVELS.high.pixels, -2);
    });
});

describe('the battery saver', () => {
    // How many frames a second are drawn on a screen that refreshes this often.
    const drawn = (refresh: number) => {
        let [before, count] = [0, 0];
        for (let i = 1; i <= refresh; i++) {
            const at = (i * 1000) / refresh;
            if (isEarly(at - before, true)) continue;
            before = at;
            count++;
        }
        return count;
    };

    it('draws about half as often on an ordinary screen, however fast the screen is', () => {
        for (const refresh of [50, 60, 72, 75, 90, 120, 144, 165]) {
            expect(drawn(refresh)).toBeGreaterThanOrEqual(25);
            expect(drawn(refresh)).toBeLessThanOrEqual(38);
        }
    });

    it('skips nothing while it is off', () => {
        expect(isEarly(4, false)).toBe(false);
    });

    it('lowers the detail, but never raises it', () => {
        expect(savingLevel('high', 'low')).toBe('low');
        expect(savingLevel('lowest', 'low')).toBe('lowest');
        expect(savingLevel('high', 'lowest')).toBe('lowest');
    });

    it('still helps a device that cannot keep even that pace', () => {
        for (const phone of [true, false]) {
            expect(run(createSavingGovernor(phone), 20, 60)).toBe('lowest');
            expect(run(createSavingGovernor(phone), 60, 1000 / 30)).toBe('low');
            expect(run(createSavingGovernor(phone), 60, 40)).toBe('low');
        }
    });
});
