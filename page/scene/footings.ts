import type { ResortMap } from '../map/types';
import { raisedAt } from './raised-ways';

// The height of the ground at each ride's queue, where its column starts.
export const footings = (map: Pick<ResortMap, 'rides'>): ReadonlyMap<string, number> =>
    new Map(map.rides.map(({ id, x, z }) => [id, raisedAt(x, z)]));
