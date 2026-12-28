import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Pieces } from '../page/scene/pieces';
import { addToontownDowntown } from '../page/scene/toontown-downtown';
import { addToontownPark } from '../page/scene/toontown-park';
import { addToontownTheater } from '../page/scene/toontown-theater';
import { flickering, floating, mappedParts, partsOf } from './parts';

const mapped = mappedParts([-7, 11], [-74, -64]);
// Neighbours on the map share walls that no camera sees, whichever model is drawn.
const onTheMap = flickering(mapped, 0.02);
const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ['downtown', addToontownDowntown],
    ['the park and its fountain', addToontownPark],
    ['the theatre and the food hall', addToontownTheater],
];

describe('the models of Toontown', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        const loose = floating([...parts, ...mapped]).filter((part) => parts.includes(part));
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
