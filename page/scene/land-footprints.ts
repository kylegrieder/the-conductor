import type { Flat, ResortMap } from '../map/types';
import { adventurelandFootprints } from './adventureland';
import { aliceFootprints } from './alice';
import { AUTOPIA_PAD, autopiaFootprints } from './autopia';
import { buenaFootprints, buenaRoofs } from './buena-vista';
import { carsFootprints, carsRoofs } from './cars-land';
import { standingOn } from './cleared';
import { decorFootprints } from './decor/places';
import { grillFootprints } from './galactic-grill';
import { mansionFootprint } from './haunted-mansion';
import { HUB } from './hub-paving';
import { onHollywood } from './hollywood-ground';
import { hollywoodFootprints, hollywoodRoofs } from './hollywood-land';
import { trackPosts } from './matterhorn-details';
import { trackFootprints } from './matterhorn-track';
import { amongGuests, monorailPosts } from './monorail-line';
import { newOrleansFootprints } from './new-orleans';
import { northFootprints, northRoofs } from './north-lands';
import { circle, ring, ringCentre } from './outline';
import { raisedFootprints } from './raised-ways';
import { resortWestFootprints, resortWestRoofs } from './resort-west';
import { riverFootprints, riverRocks, riverRoofs } from './river-lands';
import { smallWorldFootprints } from './small-world-grounds';
import { spaceFootprints } from './space-entrance';
import { storybookFootprints } from './storybook';
import { SQUARE_BEDS } from './town-square';
import { waterfrontFootprints, waterfrontRoofs } from './waterfront-lands';

// The posts of the monorail's beam where guests walk among them.
const beamFootprints = (map: ResortMap): readonly Flat[] =>
    monorailPosts(map)
        .filter(([x, z]) => amongGuests(x, z) || onHollywood(x, z))
        .map(([x, z]) => circle(x, z, 0.1));

const allFootprints = (map: ResortMap): readonly Flat[] => [
    ...decorFootprints(),
    circle(HUB.x, HUB.z, 0.2),
    ...SQUARE_BEDS,
    ...newOrleansFootprints(),
    ...adventurelandFootprints(),
    ...riverFootprints(map),
    ...riverRocks(map),
    ...northFootprints(map),
    ...smallWorldFootprints(),
    ...autopiaFootprints(),
    ...storybookFootprints(),
    ...spaceFootprints(),
    ...grillFootprints(),
    ...waterfrontFootprints(map),
    ...carsFootprints(map),
    ...buenaFootprints(),
    ...hollywoodFootprints(),
    ...resortWestFootprints(),
    ...beamFootprints(map),
    ...aliceFootprints(),
    ...trackFootprints(),
    ...trackPosts().map(({ at }) => circle(at.x, at.z, 0.03)),
    ...map.props.filter(({ kind }) => kind === 'mansion').map(mansionFootprint),
];

function standing(map: ResortMap, all: readonly Flat[]): readonly Flat[] {
    if (!map.cleared) return all;
    const stands = standingOn(map);
    return all.filter((outline) => {
        const { x, y } = ringCentre(ring(outline));
        return stands(x, y);
    });
}

// Everything solid that the map itself does not show.
export const landFootprints = (map: ResortMap): readonly Flat[] =>
    standing(map, allFootprints(map));

// The same with the raised ways, which guests can walk on but nothing can stand under.
export const coveredGround = (map: ResortMap): readonly Flat[] =>
    standing(map, [
        ...landFootprints(map),
        ...raisedFootprints(),
        AUTOPIA_PAD,
        ...riverRoofs(),
        ...northRoofs(map),
        ...waterfrontRoofs(),
        ...carsRoofs(),
        ...buenaRoofs(),
        ...hollywoodRoofs(),
        ...resortWestRoofs(),
    ]);
