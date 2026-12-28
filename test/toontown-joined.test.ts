import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Pieces } from '../page/scene/pieces';
import { addToontownDowntown } from '../page/scene/toontown-downtown';
import { addToontownHills } from '../page/scene/toontown-hills';
import { addToontownHouses } from '../page/scene/toontown-houses';
import { addToontownPark } from '../page/scene/toontown-park';
import { addToontownRoofs } from '../page/scene/toontown-roofs';
import { addToontownTheater } from '../page/scene/toontown-theater';
import { flickering, floating, mappedParts, partsOf } from './parts';

const mapped = mappedParts([-7, 11], [-74, -64]);
// Neighbours on the map share walls that no camera sees, whichever model is drawn.
const onTheMap = flickering(mapped, 0.02);
const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ['downtown', addToontownDowntown],
    ['the park and its fountain', addToontownPark],
    ['the hills', addToontownHills],
    ['the houses', addToontownHouses],
    ['the rooftops', addToontownRoofs],
    ['the theatre and the food hall', addToontownTheater],
];

// The scenery behind the hills is layers of paint, a hair apart so that they do not flicker.
const isPainted = ({ box }: ReturnType<typeof partsOf>[number]) => box.max.z < -73.4;

describe('the models of Toontown', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (name, draw) => {
        const parts = partsOf(draw);
        const loose = floating([...parts, ...mapped]).filter(
            (part) => parts.includes(part) && !(name === 'the hills' && isPainted(part)),
        );
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        const between = flickering([...partsOf(draw), ...mapped], 0.02);
        expect(between.filter((pair) => !onTheMap.includes(pair))).toEqual([]);
    });
});
