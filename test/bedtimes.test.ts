import { describe, expect, it } from 'vitest';

import { WALL } from '../page/scene/architecture';
import { bedtimeAt, litShare } from '../page/scene/bedtimes';
import { addDisneylandHotel } from '../page/scene/disneyland-hotel';
import { addGrandCalifornian } from '../page/scene/grand-californian';
import { lightLevel, planLamplight } from '../page/scene/lamplight';
import { createUniforms, RESORT_CORE } from '../page/scene/materials';
import { points, ringCentre, segments } from '../page/scene/outline';
import { createPieces, type Pieces } from '../page/scene/pieces';
import { addPixarPlaceHotel } from '../page/scene/pixar-place-hotel';
import { homeLight, isHome, wallLamps } from '../page/scene/town-light';
import { houseOutlines } from '../page/scene/town-lamps';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

// Winter time in Anaheim is eight hours behind.
const winter = (hour: number, minute = 0) => Date.UTC(2026, 1, 25, hour + 8, minute);
const shareAt = (hour: number, minute = 0) => litShare(bedtimeAt(winter(hour, minute)));

const zones = createZones(RESORT);

describe('the lights of homes and hotel rooms', () => {
    it.each([12, 17, 20, 22])('are all free to be on at %i:00', (hour) =>
        expect(shareAt(hour)).toBe(1),
    );

    it('start to go out at eleven, a few at a time', () => {
        expect(shareAt(22, 59)).toBe(1);
        expect(shareAt(23, 20)).toBeLessThan(0.98);
        expect(shareAt(23, 20)).toBeGreaterThan(0.75);
        expect(shareAt(24, 30)).toBeLessThan(0.5);
    });

    it('are nearly all out from half past one until five', () => {
        for (const [hour, minute] of [
            [1, 30],
            [3, 0],
            [4, 59],
        ] as const) {
            expect(shareAt(hour, minute)).toBeLessThan(0.07);
            expect(shareAt(hour, minute)).toBeGreaterThan(0);
        }
        expect(shareAt(1)).toBeLessThan(0.2);
    });

    it('come on again from five, a few every few minutes', () => {
        const steps = Array.from({ length: 13 }, (_, i) => shareAt(5, i * 10));
        for (const [i, share] of steps.entries())
            if (i) expect(share - (steps[i - 1] ?? 1)).toBeGreaterThan(0);
        for (const [i, share] of steps.entries())
            if (i) expect(share - (steps[i - 1] ?? 1)).toBeLessThan(0.08);
        expect(shareAt(6)).toBeLessThan(0.3);
    });

    it('never jump from one minute to the next while it is dark', () => {
        const night = Array.from({ length: 12 * 60 }, (_, i) => shareAt(20, i));
        const jumps = night.map((share, i) => Math.abs(share - (night[i - 1] ?? share)));
        expect(Math.max(...jumps)).toBeLessThan(0.02);
    });

    it('keep Anaheim time in summer too', () => {
        const summer = Date.UTC(2026, 6, 10, 10);
        expect(litShare(bedtimeAt(summer))).toBeLessThan(0.07);
    });
});

describe('what goes dark at bedtime', () => {
    const patternsOf = (add: (pieces: Pieces) => void): ReadonlySet<number> => {
        const pieces = createPieces({ windowed: true });
        add(pieces);
        const wall = pieces.build(createUniforms()).geometry.getAttribute('wall');
        return new Set(Array.from({ length: wall.count }, (_, i) => Math.round(wall.getY(i))));
    };

    it.each([
        ['Disneyland Hotel', addDisneylandHotel, WALL.rooms],
        ['Pixar Place Hotel', addPixarPlaceHotel, WALL.rooms],
        ['Grand Californian', addGrandCalifornian, WALL.homes],
    ] as const)('covers the rooms of the %s', (_, add, pattern) =>
        expect([...patternsOf(add)]).toContain(pattern),
    );

    it('covers the glow round every house, but not round a place of work', () => {
        const [homes, town] = [homeLight(RESORT), planLamplight(RESORT, zones)].map(lightLevel);
        if (!homes || !town) throw new Error('There is no light to measure');
        for (const outline of houseOutlines(RESORT)) {
            const [x = 0, z = 0] = outline;
            expect(homes(x, z)).toBeGreaterThan(0.05);
        }
        const works = RESORT.surroundings.buildings.filter(
            (building) => !isHome(building) && building.style !== 'canopy',
        );
        expect(works.length).toBeGreaterThan(20);
        for (const { outline } of works) {
            const [edge] = segments(outline);
            const at = edge?.[0].clone().lerp(edge[1], 0.5);
            if (at) expect(town(at.x, at.y)).toBeGreaterThan(0.06);
        }
    });

    it('has no glow from homes where the shader does not look for one', () => {
        const { x, z, width, depth } = RESORT_CORE;
        const homes = lightLevel(homeLight(RESORT));
        const spots = Array.from({ length: 60 }, (_, i) => i / 59).flatMap((share) => [
            [x + width * share, z],
            [x + width * share, z + depth],
            [x, z + depth * share],
            [x + width, z + depth * share],
            [x + width * share, z + depth * share],
        ]);
        expect(spots.filter(([px = 0, pz = 0]) => homes(px, pz) > 0)).toEqual([]);
    });

    it('splits the lamps on walls between homes and work', () => {
        const [homes, works] = [true, false].map((atHome) => wallLamps(RESORT, zones, atHome));
        expect(homes?.length).toBeGreaterThan(300);
        expect(works?.length).toBeGreaterThan(300);
        const flats = RESORT.surroundings.buildings.filter(isHome);
        expect(flats.some(({ style }) => style === 'motel')).toBe(true);
        expect(flats.some(({ outline }) => ringCentre(points(outline)).x < -88)).toBe(true);
    });
});
