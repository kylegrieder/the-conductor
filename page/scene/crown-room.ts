import type { ResortMap } from '../map/types';
import { filedBoxes } from './filed-boxes';
import { nearBeam, onBuenaVista } from './buena-ground';
import { buenaFootprints, buenaRoofs } from './buena-vista';
import { CARS_LAND } from './cars-ground';
import { carsFootprints, carsRoofs } from './cars-land';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { onHollywood } from './hollywood-ground';
import { hollywoodFootprints, hollywoodRoofs } from './hollywood-land';
import { monorailCurve } from './monorail-line';
import { northFootprints, northRoofs } from './north-lands';
import { contains, edgeDistance, extent, points } from './outline';
import type { Plant } from './plants';
import { pierCoasters } from './pier-coaster';
import { railroadCurve } from './railroad-line';
import { raisedFootprints } from './raised-ways';
import { TROLLEY_CURVE } from './trolley-line';
import { waterfrontFootprints, waterfrontRoofs } from './waterfront-lands';
import { WATERFRONT } from './waterfront-ways';

// How far a crown spreads for a tree of size one, by its shape.
const SPREAD: Readonly<Partial<Record<Plant['kind'], number>>> = { round: 0.62, conifer: 0.32 };
const NORTH = { west: -43, east: 18, north: -90, south: -50.5 } as const;
const [TRAIN, CAR] = [0.17, 0.08];
// Trains above this height pass over the trees.
const TREETOPS = 1.7;
// Roofs and rocks spread a little beyond their footprints.
const EAVES = 0.15;
const SMALLEST = 0.3;
// How far a shrub spreads, which matters only to the trolley.
const SHRUB = 0.66;
// Palms keep their size, so one whose fronds would meet something does not grow.
const PALM = { spread: 0.44, trunk: 0.04, low: 0.75, high: 2 } as const;

interface Land {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
}
const within = ({ west, east, north, south }: Land, x: number, z: number) =>
    x > west && x < east && z > north && z < south;

const onLine = (x: number, z: number) => onBuenaVista(x, z) || onHollywood(x, z);
// Palms are checked here as well as trees.
const onModelled = (x: number, z: number) =>
    within(WATERFRONT, x, z) || within(CARS_LAND, x, z) || onLine(x, z) || nearBeam(x, z);
const underBeam = (x: number, z: number) => nearBeam(x, z) || onHollywood(x, z);
const inside = (land: Land) => (x: number, z: number) => within(land, x, z);

function solidsOf(map: ResortMap) {
    const decks = raisedFootprints().filter(([x = 0, z = 0]) => within(WATERFRONT, x, z));
    return [
        ...northFootprints(map),
        ...northRoofs(map),
        ...waterfrontFootprints(map),
        ...waterfrontRoofs(),
        ...carsFootprints(map),
        ...carsRoofs(),
        ...buenaFootprints(),
        ...buenaRoofs(),
        ...hollywoodFootprints(),
        ...hollywoodRoofs(),
        ...decks,
    ].map((outline) => {
        const corners = points(outline);
        return { corners, box: extent(corners) };
    });
}

interface Train {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly half: number;
}
function trainsOf(map: ResortMap): readonly Train[] {
    const { pier, sky } = pierCoasters(map);
    return [
        { curve: railroadCurve(map.railroad), half: TRAIN, here: inside(NORTH) },
        ...map.coasters
            .filter(isGadgetLoop)
            .map((line) => ({ curve: gadgetCurve(line), half: CAR, here: inside(NORTH) })),
        { curve: pier, half: TRAIN, here: inside(WATERFRONT) },
        { curve: sky, half: CAR, here: inside(WATERFRONT) },
        { curve: monorailCurve(map), half: TRAIN, here: underBeam },
        { curve: TROLLEY_CURVE, half: TRAIN, here: onLine },
    ].flatMap(({ curve, half, here }) =>
        curve
            .getSpacedPoints(Math.ceil(curve.getLength() / 0.1))
            .filter(({ x, y, z }) => y < PALM.high && here(x, z))
            .map(({ x, y, z }) => ({ x, y, z, half })),
    );
}

type Solid = ReturnType<typeof solidsOf>[number];
const nearTo =
    (x: number, z: number, reach: number) =>
    ({ box: { x0, x1, z0, z1 } }: Solid) =>
        x > x0 - reach && x < x1 + reach && z > z0 - reach && z < z1 + reach;

const aside = (at: Train, x: number, z: number) => Math.hypot(at.x - x, at.z - z) - at.half;

function palmFits(
    { x, z, size }: Plant,
    solids: readonly Solid[],
    trains: readonly Train[],
): boolean {
    // The fronds of a small palm are only shortened to its sides, and it may be turned any way
    const spread = PALM.spread * Math.max(size, 1);
    return (
        !trains.some((at) => aside(at, x, z) < (at.y > PALM.low ? spread : PALM.trunk)) &&
        !solids
            .filter(nearTo(x, z, spread))
            .some(({ corners }) => edgeDistance(corners, x, z) < spread)
    );
}

// Shrinks the trees of some lands until their crowns clear the trains and the models.
export function crownRoom(map: ResortMap): (plant: Plant) => Plant | null {
    const [solids, trains] = [solidsOf(map), trainsOf(map)];
    const nearby = filedBoxes(solids);
    const tracks = filedBoxes(
        trains.map((at) => ({ ...at, box: { x0: at.x, x1: at.x, z0: at.z, z1: at.z } })),
        (at) => at.half,
    );
    const onGround = trains.filter(({ y, x, z }) => y < 0.1 && onLine(x, z));
    return (plant) => {
        const { x, z, size, kind } = plant;
        if (kind === 'palm') {
            const r = PALM.spread * Math.max(size, 1);
            return !onModelled(x, z) ||
                palmFits(
                    plant,
                    nearby(x - r, x + r, z - r, z + r),
                    tracks(x - r, x + r, z - r, z + r),
                )
                ? plant
                : null;
        }
        if (kind === 'shrub') {
            return onGround.some((at) => aside(at, x, z) < SHRUB * size) ? null : plant;
        }
        const spread = SPREAD[kind];
        if (!spread || (!within(NORTH, x, z) && !onModelled(x, z))) return plant;
        const reach = spread * size;
        const r = reach + EAVES;
        const toModels = nearby(x - r, x + r, z - r, z + r)
            .filter(nearTo(x, z, reach + EAVES))
            .map(({ corners }) =>
                contains(corners, x, z) ? 0 : edgeDistance(corners, x, z) - EAVES,
            );
        const toTrains = tracks(x - reach, x + reach, z - reach, z + reach)
            .filter((at) => at.y < TREETOPS)
            .map((at) => aside(at, x, z));
        const room = [...toModels, ...toTrains].reduce((a, b) => Math.min(a, b), reach);
        if (room >= reach) return plant;
        return room / spread < SMALLEST ? null : { ...plant, size: room / spread };
    };
}
