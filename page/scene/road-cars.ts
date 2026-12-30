import type { Vector3Tuple } from 'three';

import { AUTOPIA_CARS, AUTOPIA_SPEED, type AutopiaCar } from './autopia-road';
import { RACE, RACE_SPEED, ROAD_CARS, SCENIC_SPEED, type Road, type RoadCar } from './racers-road';
import { littleTrainBoxes } from './storybook';

// One box of a car, placed from the middle of its road.
export interface CarBox {
    readonly road: Road;
    readonly ride: string;
    // The share of the road where it waits while the ride is closed, unless it is put away.
    readonly rest?: number;
    // In shares of the road.
    readonly speed: number;
    readonly offset: number;
    // To the right, up and ahead.
    readonly seat: Vector3Tuple;
    readonly size: Vector3Tuple;
    readonly colour: string;
}

type Part = readonly [up: number, ahead: number, size: Vector3Tuple, colour?: string];
// An open car: dark wheels, a low body, a tail, seats and a windscreen.
const PARTS: readonly Part[] = [
    [0.022, 0, [0.165, 0.044, 0.31], '#26282b'],
    [0.06, 0.01, [0.15, 0.05, 0.38]],
    [0.1, -0.14, [0.13, 0.04, 0.09]],
    [0.1, -0.04, [0.11, 0.06, 0.1], '#3a3532'],
    [0.105, 0.055, [0.125, 0.045, 0.025], '#dfe9ec'],
];

const boxesOf = ({ road, offset, aside, colour }: RoadCar): readonly CarBox[] =>
    PARTS.map(([up, ahead, size, own]) => ({
        road,
        // They spend the night indoors
        ride: 'Radiator Springs Racers',
        speed: (road === RACE ? RACE_SPEED : SCENIC_SPEED) / road.length,
        offset: offset / road.length,
        seat: [aside, up, ahead],
        size,
        colour: own ?? colour,
    }));

// A little open car with a rubber bumper all round it.
const SMALL_PARTS: readonly Part[] = [
    [0.03, 0, [0.13, 0.03, 0.25], '#33363a'],
    [0.058, 0, [0.105, 0.045, 0.21]],
    [0.09, -0.045, [0.085, 0.05, 0.05], '#efe9dc'],
];
const smallBoxes = ({ road, rest, offset, aside, colour }: AutopiaCar): readonly CarBox[] =>
    SMALL_PARTS.map(([up, ahead, size, own]) => ({
        road,
        ride: 'Autopia',
        ...(rest !== undefined && { rest }),
        speed: AUTOPIA_SPEED / road.length,
        offset: offset / road.length,
        seat: [aside, up, ahead],
        size,
        colour: own ?? colour,
    }));

export const roadCarBoxes = (hasRacers = true): readonly CarBox[] => [
    ...(hasRacers ? ROAD_CARS : []).flatMap(boxesOf),
    ...AUTOPIA_CARS.flatMap(smallBoxes),
    ...littleTrainBoxes(),
];
