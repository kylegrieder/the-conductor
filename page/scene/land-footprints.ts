import type { Flat, ResortMap } from '../map/types';
import { adventurelandFootprints } from './adventureland';
import { mansionFootprint } from './haunted-mansion';
import { newOrleansFootprints } from './new-orleans';
import { raisedFootprints } from './raised-ways';
import { riverFootprints, riverRocks, riverRoofs } from './river-lands';

// Everything solid in the western lands that the map itself does not show.
export function landFootprints(map: ResortMap): readonly Flat[] {
    return [
        ...newOrleansFootprints(),
        ...adventurelandFootprints(),
        ...riverFootprints(map),
        ...riverRocks(map),
        ...map.props.filter(({ kind }) => kind === 'mansion').map(mansionFootprint),
    ];
}

// The same with the raised ways, which guests can walk on but nothing can stand under.
export const coveredGround = (map: ResortMap): readonly Flat[] => [
    ...landFootprints(map),
    ...raisedFootprints(),
    ...riverRoofs(),
];
