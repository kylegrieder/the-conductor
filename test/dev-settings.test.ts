import { describe, expect, it } from 'vitest';

import { createClock, momentAt, wallClock } from '../page/dev/dev-clock';
import {
    decodeSettings,
    encodeSettings,
    switchedBy,
    tunedPark,
    type DevSettings,
} from '../page/dev/settings';
import { AREAS, areaView } from '../page/scene/areas';
import { parkNow } from '../shared/park-now';
import { RIDES } from '../shared/rides';

const all: DevSettings = {
    time: 1_798_000_000_000,
    rate: 60,
    pace: 2,
    cloud: 0.5,
    rain: 0.75,
    level: 'low',
    ratio: 1.25,
    guests: 0.25,
    cars: 0,
    lamps: 'off',
    waits: { kind: 'random', seed: 7 },
    hidden: ['guests', 'water'],
    off: ['towers', 'mickey'],
    film: true,
    wire: true,
    noFog: true,
    mickeyPace: 0.5,
    season: 'winter',
    camera: { x: -8.5, y: 1, z: -39, distance: 88, turn: -0.16, tilt: 0.58 },
};

describe('a developer link', () => {
    it('bring back the view of every place that there is to fly to', () => {
        for (const { name } of AREAS) {
            const camera = areaView(name);
            if (!camera) throw new Error(`No view of ${name}`);
            const found = decodeSettings(encodeSettings({ camera })).camera;
            expect(found?.distance, name).toBe(camera.distance);
        }
    });

    it('brings back every setting', () => {
        expect(decodeSettings(encodeSettings(all))).toEqual(all);
    });

    it('survives the address bar unescaped', () => {
        const value = encodeSettings(all);
        expect(new URLSearchParams({ dev: value }).toString()).toBe(`dev=${value}`);
    });

    it('ignores what it does not know', () => {
        expect(decodeSettings('zz_1*q_ultra*h_castle.cars*nonsense')).toEqual({ hidden: ['cars'] });
    });

    it('ignores values out of range', () => {
        expect(decodeSettings('t_5*r_7*c_2*g_-1*x_40*w_900*p_*at_0_0_0_9999_0_0.5')).toEqual({});
    });
});

describe('the switches of a developer link', () => {
    it('are all set, so that nothing remembered changes its view', () => {
        expect(switchedBy(decodeSettings('off_towers'))).toEqual({
            towers: false,
            labels: true,
            clips: true,
            mickey: true,
            film: false,
        });
        expect(switchedBy(decodeSettings('film'))).toMatchObject({ towers: true, film: true });
    });
});

describe('tuned waits', () => {
    const now = parkNow(undefined, 0);

    it('sets every ride to one wait', () => {
        const { rides } = tunedPark(now, { waits: { kind: 'all', minutes: 45 } });
        expect(rides).toHaveLength(RIDES.length);
        expect(rides.every((ride) => 'minutes' in ride && ride.minutes === 45)).toBe(true);
    });

    it('gives the same random waits for the same seed', () => {
        const settings: DevSettings = { waits: { kind: 'random', seed: 3 } };
        expect(tunedPark(now, settings).rides).toEqual(tunedPark(now, settings).rides);
    });

    it('leaves the park alone without settings', () => {
        expect(tunedPark(now, {})).toEqual(now);
    });
});

describe('the developer clock', () => {
    it('reads Anaheim time and writes it back', () => {
        const ms = momentAt('2026-07-04', 21 * 60 + 15);
        expect(new Date(ms).toISOString()).toBe('2026-07-05T04:15:00.000Z');
        expect(wallClock(ms)).toEqual({ date: '2026-07-04', minutes: 1275 });
    });

    it('runs at its rate', () => {
        let real = 1000;
        const clock = createClock(() => real);
        clock.set(500_000, 60);
        real += 2000;
        expect(clock.read()).toBe(620_000);
    });
});
