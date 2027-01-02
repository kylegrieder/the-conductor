import { Quaternion, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { PARASOLS, PAVILION } from '../page/scene/bayou-country';
import { walkers } from '../page/scene/crowd-plan';
import { createUniforms } from '../page/scene/materials';
import { plants } from '../page/scene/plants';
import { toEdge } from '../page/scene/plain-walls';
import { POOH_TRACK } from '../page/scene/pooh-track';
import { createRandom } from '../page/scene/random';
import { berthOf, boatPlace, FLEETS } from '../page/scene/ride-boats';
import { createRiverLands } from '../page/scene/river-lands';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const scenery = sceneryOf(createRiverLands(RESORT, createUniforms()));
const topAt = (x: number, z: number) =>
    firstHit(scenery, new Vector3(x, 3, z), new Vector3(0, -1, 0), 3)?.y ?? 0;
const fromTrack = (x: number, z: number) =>
    Math.min(
        ...POOH_TRACK.slice(1).map(([tx, tz], i) => {
            const [fx, fz] = POOH_TRACK[i] ?? [tx, tz];
            return toEdge(x, z, [new Vector2(fx, fz), new Vector2(tx, tz)]);
        }),
    );

describe('the outdoor half of Winnie the Pooh', () => {
    const hives = FLEETS.find(({ ride }) => ride === 'Winnie the Pooh');

    it('sends beehives along the mapped track, and keeps them there while it is closed', () => {
        if (!hives) throw new Error('no beehives');
        const place = { at: new Vector3(), rotation: new Quaternion() };
        const spots = Array.from({ length: 200 }, (_, i) => {
            boatPlace(hives, 0, (i / 200) * hives.course.lap, place);
            return fromTrack(place.at.x, place.at.z);
        });
        expect(spots.filter((gap) => gap < 0.06).length).toBeGreaterThan(60);
        berthOf(hives, 0, place);
        expect(fromTrack(place.at.x, place.at.z)).toBeLessThan(0.06);
    });

    it('has a red barn over the doorway that the track goes in by', () => {
        const [x, z] = POOH_TRACK.at(-1) ?? [0, 0];
        expect(topAt(x - 0.14, z - 0.28)).toBeGreaterThan(0.4);
        expect(topAt(x - 0.14, z - 0.28)).toBeLessThan(0.75);
    });

    it('keeps trees and guests off the rails', () => {
        const grown = plants(RESORT, createRandom(7)).filter(({ x, z }) => fromTrack(x, z) < 0.15);
        expect(grown).toEqual([]);
        const line = POOH_TRACK.map(([x, z]) => new Vector2(x, z));
        const struck = walkers(RESORT, createRandom(13), 6000).filter(({ from, to }) =>
            line.some(
                ({ x, y }) => toEdge(x, y, [new Vector2(...from), new Vector2(...to)]) < 0.08,
            ),
        );
        expect(struck).toEqual([]);
    });
});

describe('the river side of the Hungry Bear', () => {
    it('has a raised pavilion with a pointed roof at its corner', () => {
        const { x, z, radius } = PAVILION;
        expect(topAt(x, z)).toBeGreaterThan(1);
        const rim = [0, 1, 2, 3, 4, 5].map((i) => {
            const angle = (i * Math.PI) / 3;
            return topAt(x + Math.sin(angle) * radius * 0.85, z + Math.cos(angle) * radius * 0.85);
        });
        for (const height of rim) expect(height).toBeGreaterThan(0.6);
        for (const height of rim) expect(height).toBeLessThan(topAt(x, z));
    });

    it('has brown and blue-green parasols by the canoes', () => {
        const colours = PARASOLS.map(([, , colour]) => colour);
        expect(new Set(colours).size).toBe(2);
        for (const [x, z] of PARASOLS) expect(topAt(x + 0.03, z)).toBeGreaterThan(0.25);
    });
});
