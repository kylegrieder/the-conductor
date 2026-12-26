import type { Flat, ResortMap } from '../map/types';
import { adventurelandFootprints } from './adventureland';
import { carsFootprints, carsRoofs } from './cars-land';
import { mansionFootprint } from './haunted-mansion';
import { newOrleansFootprints } from './new-orleans';
import { northFootprints, northRoofs } from './north-lands';
import { raisedFootprints } from './raised-ways';
import { riverFootprints, riverRocks, riverRoofs } from './river-lands';
import { waterfrontFootprints, waterfrontRoofs } from './waterfront-lands';

// Everything solid that the map itself does not show.
export function landFootprints(map: ResortMap): readonly Flat[] {
    return [
        ...newOrleansFootprints(),
        ...adventurelandFootprints(),
        ...riverFootprints(map),
        ...riverRocks(map),
        ...northFootprints(map),
        ...waterfrontFootprints(map),
        ...carsFootprints(map),
        ...map.props.filter(({ kind }) => kind === 'mansion').map(mansionFootprint),
    ];
}

// The same with the raised ways, which guests can walk on but nothing can stand under.
export const coveredGround = (map: ResortMap): readonly Flat[] => [
    ...landFootprints(map),
    ...raisedFootprints(),
    ...riverRoofs(),
    ...northRoofs(map),
    ...waterfrontRoofs(),
    ...carsRoofs(),
];
