import { Vector3 } from 'three';

import type { ResortMap } from '../map/types';
import { autopiaFootprints } from './autopia';
import { thunderCurve } from './big-thunder-track';
import { nearBeam, onBuenaVista } from './buena-ground';
import { buenaFootprints, buenaRoofs } from './buena-vista';
import { chartCourse } from './boat-course';
import { ROUTES } from './boat-routes';
import { BUS_SIZE, busRoads } from './bus-line';
import { CARS_LAND } from './cars-ground';
import { carsFootprints, carsRoofs } from './cars-land';
import { filedBoxes } from './filed-boxes';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { onHollywood } from './hollywood-ground';
import { hollywoodFootprints, hollywoodRoofs } from './hollywood-land';
import { MALL_BEDS } from './mall-gardens';
import { trackSpots } from './matterhorn-track';
import { monorailCurve } from './monorail-line';
import { northFootprints, northRoofs } from './north-lands';
import { contains, edgeDistance, extent, points } from './outline';
import type { Plant } from './plants';
import { pierCoasters } from './pier-coaster';
import { railroadCurve } from './railroad-line';
import { raisedFootprints } from './raised-ways';
import { smallWorldFootprints } from './small-world-grounds';
import { storybookFootprints } from './storybook';
import { STREET_VEHICLES } from './street-route';
import { TROLLEY_CURVE } from './trolley-line';
import { waterfrontFootprints, waterfrontRoofs } from './waterfront-lands';
import { WATERFRONT } from './waterfront-ways';

// How far a crown spreads for a tree of size one, by its shape.
const SPREAD: Readonly<Partial<Record<Plant['kind'], number>>> = { round: 0.62, conifer: 0.32 };
const NORTH = { west: -43, east: 18, north: -90, south: -50.5 } as const;
const AUTOPIA = { west: 13.5, east: 31, north: -57, south: -38 } as const;
// The station of the bobsleds, which the first of these stops short of.
const CHALET = { west: 8.5, east: 13.9, north: -51, south: -46.5 } as const;
const [TRAIN, CAR] = [0.17, 0.08];
// Trains above this height pass over the trees.
const TREETOPS = 1.7;
// Roofs and rocks spread a little beyond their footprints.
const EAVES = 0.15;
const SMALLEST = 0.3;
// How far a shrub spreads, which matters only to the trolley, the buses and the boats.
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
const anywhere = () => true;
const inside = (land: Land) => (x: number, z: number) => within(land, x, z);

function solidsOf(map: ResortMap) {
    const decks = raisedFootprints().filter(([x = 0, z = 0]) => within(WATERFRONT, x, z));
    return [
        ...northFootprints(map),
        ...northRoofs(map),
        ...smallWorldFootprints(),
        ...autopiaFootprints(),
        ...storybookFootprints(),
        ...waterfrontFootprints(map),
        ...waterfrontRoofs(),
        ...carsFootprints(map),
        ...carsRoofs(),
        ...buenaFootprints(),
        ...buenaRoofs(),
        ...hollywoodFootprints(),
        ...hollywoodRoofs(),
        ...decks,
    ]
        .filter((outline) => !MALL_BEDS.includes(outline))
        .map((outline) => {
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
const bobsledsOf = (): Train[] =>
    trackSpots().flatMap((spots) =>
        spots
            .filter(({ at, outside }, i) => outside && i % 2 === 0 && at.y < PALM.high)
            .map(({ at: { x, y, z } }) => ({ x, y, z, half: CAR })),
    );
function trainsOf(map: ResortMap): readonly Train[] {
    const { pier, sky } = pierCoasters(map);
    return [
        { curve: railroadCurve(map.railroad), half: TRAIN, here: anywhere },
        ...map.coasters
            .filter(isGadgetLoop)
            .map((line) => ({ curve: gadgetCurve(line), half: CAR, here: inside(NORTH) })),
        { curve: pier, half: TRAIN, here: inside(WATERFRONT) },
        { curve: sky, half: CAR, here: inside(WATERFRONT) },
        { curve: monorailCurve(map), half: TRAIN, here: anywhere },
        { curve: thunderCurve(), half: CAR, here: anywhere },
        { curve: TROLLEY_CURVE, half: TRAIN, here: onLine },
    ]
        .flatMap(({ curve, half, here }) =>
            curve
                .getSpacedPoints(Math.ceil(curve.getLength() / 0.1))
                .filter(({ x, y, z }) => y < PALM.high && here(x, z))
                .map(({ x, y, z }) => ({ x, y, z, half })),
        )
        .concat(bobsledsOf());
}

// Where boats go, apart from the raised river of Grizzly River Run, which its own banks keep clear.
function boatLanes(): readonly Train[] {
    return Object.values(ROUTES).flatMap((route) => {
        const course = chartCourse(route);
        const steps = Math.ceil(course.length / 0.15);
        return Array.from({ length: steps }, (_, i) => {
            const { x, y, z } = course.pointAt((i / steps) * course.length, new Vector3());
            return { x, y, z, half: route.beam };
        }).filter(({ y }) => y > 0 && y < 0.1);
    });
}

// The ways of Main Street's vehicles, which turn between the trees of the hub.
function streetLanes(): readonly Train[] {
    return STREET_VEHICLES.flatMap(({ curve, width }) =>
        curve
            .getSpacedPoints(Math.ceil(curve.getLength() / 0.15))
            .map(({ x, y, z }) => ({ x, y, z, half: width / 2 + 0.04 })),
    );
}

const CELL = 2;
// The roads of the buses and street vehicles, and the boats' lanes, near a place, filed because there are far more plants than trains to ask about.
function trafficNear(map: ResortMap): (x: number, z: number) => readonly Train[] {
    const half = BUS_SIZE.coach.width / 2 + 0.04;
    const filed = new Map<string, Train[]>();
    const roads = busRoads(map).map(({ x, z }) => ({ x, y: 0, z, half }));
    for (const lane of [...roads, ...boatLanes(), ...streetLanes()]) {
        const { x, z } = lane;
        const [column, row] = [Math.floor(x / CELL), Math.floor(z / CELL)];
        for (const dx of [-1, 0, 1]) {
            for (const dz of [-1, 0, 1]) {
                const key = `${column + dx},${row + dz}`;
                const list = filed.get(key) ?? [];
                list.push(lane);
                filed.set(key, list);
            }
        }
    }
    return (x, z) => filed.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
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
    const solidsNear = filedBoxes(solids);
    const trainsNear = filedBoxes(
        trains.map((train) => ({
            ...train,
            box: { x0: train.x, x1: train.x, z0: train.z, z1: train.z },
        })),
        ({ half }) => half,
    );
    const traffic = trafficNear(map);
    const onGround = trains.filter(({ y, x, z }) => y < 0.1 && onLine(x, z));
    return (plant) => {
        const { x, z, size, kind } = plant;
        if (kind === 'palm') {
            const r = PALM.spread * Math.max(size, 1);
            const around = [x - r, x + r, z - r, z + r] as const;
            const models = onModelled(x, z) ? solidsNear(...around) : [];
            return palmFits(plant, models, trainsNear(...around)) ? plant : null;
        }
        if (kind === 'shrub') {
            const near = [...onGround, ...traffic(x, z)];
            return near.some((at) => aside(at, x, z) < SHRUB * size) ? null : plant;
        }
        const spread = SPREAD[kind];
        if (!spread) return plant;
        const reach = spread * size;
        const crowded =
            onModelled(x, z) || [NORTH, AUTOPIA, CHALET].some((land) => within(land, x, z));
        const r = reach + EAVES;
        const around = [x - r, x + r, z - r, z + r] as const;
        const toModels = (crowded ? solidsNear(...around) : [])
            .filter(nearTo(x, z, reach + EAVES))
            .map(({ corners }) =>
                contains(corners, x, z) ? 0 : edgeDistance(corners, x, z) - EAVES,
            );
        const low = trainsNear(...around).filter(({ y }) => y < TREETOPS);
        const passing = [...low, ...traffic(x, z)];
        const toTrains = passing.map((at) => aside(at, x, z));
        const room = [...toModels, ...toTrains].reduce((a, b) => Math.min(a, b), reach);
        if (room >= reach) return plant;
        return room / spread < SMALLEST ? null : { ...plant, size: room / spread };
    };
}
