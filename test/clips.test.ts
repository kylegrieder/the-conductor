import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { cardPlace } from '../page/clip-card';
import { CLIPS } from '../page/clips';
import { HOTEL_FACTS } from '../page/hotel-facts';
import { RIDE_FACTS } from '../page/ride-facts';
import { AREAS } from '../page/scene/areas';
import { placeMarkers } from '../page/scene/clip-markers';
import { playerUrl } from '../page/video-player';

const SCREEN = { width: 390, height: 844 };
const CARD = { width: 374, height: 300 };

describe('the clips', () => {
    it('each belong to a different area', () => {
        expect(new Set(CLIPS.map(({ area }) => area)).size).toBe(CLIPS.length);
        expect(CLIPS.every(({ id }) => /^[\w-]{11}$/.test(id))).toBe(true);
    });

    it('leave the rides to their own cards, which have a video already', () => {
        const rides = Object.values(RIDE_FACTS).map(({ fullName }) => fullName.toLowerCase());
        const lands = new Set(AREAS.map(({ name }) => name));
        const onRides = CLIPS.filter(
            ({ area }) =>
                !lands.has(area) && rides.some((ride) => ride.includes(area.toLowerCase())),
        );
        expect(onRides.map(({ area }) => area)).toEqual([]);
    });

    it('leave the hotels to their own cards too', () => {
        const onHotels = CLIPS.filter(({ area }) => area in HOTEL_FACTS);
        expect(onHotels.map(({ area }) => area)).toEqual([]);
    });

    it('wait to be pressed, then play from where the video reaches the area', () => {
        const [clip] = CLIPS;
        if (!clip) throw new Error('There are no clips');
        const url = new URL(playerUrl(clip));
        expect(url.searchParams.get('autoplay')).toBe('0');
        expect(url.searchParams.get('controls')).toBe('1');
        expect(url.searchParams.get('start')).toBe(String(clip.start));
        expect(readFileSync('firebase.json', 'utf8')).toMatch(
            new RegExp(`frame-src [^;]*${url.origin}`),
        );
    });
});

describe('cardPlace', () => {
    const marker = (left: number, top: number) => ({ left, top, width: 34, height: 26 });

    it('sits above its window, or below when there is no room', () => {
        expect(cardPlace(marker(180, 500), CARD, SCREEN).y).toBe(500 - 300 - 8);
        expect(cardPlace(marker(180, 100), CARD, SCREEN).y).toBe(100 + 26 + 8);
    });

    it('stays wholly on the screen', () => {
        for (const left of [0, 200, 380])
            for (const top of [0, 290, 830]) {
                const { x, y } = cardPlace(marker(left, top), CARD, SCREEN);
                expect(x).toBeGreaterThanOrEqual(8);
                expect(x + CARD.width).toBeLessThanOrEqual(SCREEN.width - 8);
                expect(y).toBeGreaterThanOrEqual(8);
                expect(y + CARD.height).toBeLessThanOrEqual(SCREEN.height - 8);
            }
    });
});

describe('a window', () => {
    const screen = { width: 1000, height: 800 };
    const label = { left: 470, right: 530, top: 370, bottom: 410 };
    const at = (inUse: boolean) => [
        { id: 'castle', x: 500, y: 400, width: 36, priority: 1, inUse },
        { id: 'pier', x: 200, y: 400, width: 36, priority: 0, inUse: false },
    ];

    it('gives way to the name of a ride', () => {
        expect(placeMarkers(at(false), screen, 9, [label])).toEqual(['pier']);
    });

    it('stays where it is while somebody uses it', () => {
        expect(placeMarkers(at(true), screen, 9, [label])).toEqual(['castle', 'pier']);
    });
});
