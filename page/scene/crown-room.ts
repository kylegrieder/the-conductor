import type { ResortMap } from '../map/types';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { northFootprints, northRoofs } from './north-lands';
import { contains, edgeDistance, extent, points } from './outline';
import type { Plant } from './plants';
import { pierCoasters } from './pier-coaster';
import { railroadCurve } from './railroad-line';
import { raisedFootprints } from './raised-ways';
import { waterfrontFootprints, waterfrontRoofs } from './waterfront-lands';

// How far a crown spreads for a tree of size one, by its shape.
const SPREAD: Readonly<Partial<Record<Plant['kind'], number>>> = { round: 0.62, conifer: 0.32 };
const NORTH = { west: -43, east: 18, north: -90, south: -50.5 } as const;
const WATERFRONT = { west: -39, east: -4.5, north: 5.5, south: 58 } as const;
const [TRAIN, CAR] = [0.17, 0.08];
// Trains above this height pass over the trees.
const TREETOPS = 1.7;
// Roofs and rocks spread a little beyond their footprints.
const EAVES = 0.15;
const SMALLEST = 0.3;

interface Land {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
}
const within = ({ west, east, north, south }: Land, x: number, z: number) =>
    x > west && x < east && z > north && z < south;

function solidsOf(map: ResortMap) {
    const decks = raisedFootprints().filter(([x = 0, z = 0]) => within(WATERFRONT, x, z));
    return [
        ...northFootprints(map),
        ...northRoofs(map),
        ...waterfrontFootprints(map),
        ...waterfrontRoofs(),
        ...decks,
    ].map((outline) => {
        const corners = points(outline);
        return { corners, box: extent(corners) };
    });
}

function trainsOf(map: ResortMap) {
    const { pier, sky } = pierCoasters(map);
    return [
        { curve: railroadCurve(map.railroad), half: TRAIN, land: NORTH },
        ...map.coasters
            .filter(isGadgetLoop)
            .map((line) => ({ curve: gadgetCurve(line), half: CAR, land: NORTH })),
        { curve: pier, half: TRAIN, land: WATERFRONT },
        { curve: sky, half: CAR, land: WATERFRONT },
    ].flatMap(({ curve, half, land }) =>
        curve
            .getSpacedPoints(Math.ceil(curve.getLength() / 0.1))
            .filter(({ x, y, z }) => y < TREETOPS && within(land, x, z))
            .map(({ x, z }) => ({ x, z, half })),
    );
}

// Shrinks the trees of some lands until their crowns clear the trains and the models.
export function crownRoom(map: ResortMap): (plant: Plant) => Plant | null {
    const [solids, trains] = [solidsOf(map), trainsOf(map)];
    return (plant) => {
        const { x, z, size } = plant;
        const spread = SPREAD[plant.kind];
        if (!spread || ![NORTH, WATERFRONT].some((land) => within(land, x, z))) return plant;
        const reach = spread * size;
        const near = reach + EAVES;
        const toModels = solids
            .filter(
                ({ box: { x0, x1, z0, z1 } }) =>
                    x > x0 - near && x < x1 + near && z > z0 - near && z < z1 + near,
            )
            .map(({ corners }) =>
                contains(corners, x, z) ? 0 : edgeDistance(corners, x, z) - EAVES,
            );
        const toTrains = trains.map((at) => Math.hypot(at.x - x, at.z - z) - at.half);
        const room = [...toModels, ...toTrains].reduce((a, b) => Math.min(a, b), reach);
        if (room >= reach) return plant;
        return room / spread < SMALLEST ? null : { ...plant, size: room / spread };
    };
}
