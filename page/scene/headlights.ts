import { Quaternion, Vector3, type Points } from 'three';

import { AUTOPIA_CAR, AUTOPIA_CARS, AUTOPIA_SPEED } from './autopia-road';
import { face } from './facing';
import { createGlow } from './glow';
import type { Uniforms } from './materials';
import { keepHours, type RideHours } from './ride-hours';
import { CAR, RACE, RACE_SPEED, ROAD_CARS, SCENIC_SPEED, type RoadCar } from './racers-road';

interface Light {
    readonly ride: string;
    readonly car: RoadCar;
    readonly speed: number;
    // To the left, up and ahead of the middle of the road.
    readonly seat: Vector3;
    readonly colour: readonly [number, number, number];
}

function lightsOf(
    ride: string,
    car: RoadCar,
    speed: number,
    { width, length }: typeof CAR | typeof AUTOPIA_CAR,
) {
    const light = (side: number, ahead: number, colour: Light['colour']): Light => ({
        ride,
        car,
        speed,
        seat: new Vector3(side * width * 0.3 - car.aside, 0.075, (ahead * length) / 2),
        colour,
    });
    const [white, red] = [
        [1, 0.9, 0.66],
        [0.8, 0.05, 0.03],
    ] as const;
    return [light(1, 1.15, white), light(-1, 1.15, white), light(0, -1.1, red)];
}

const autopiaLights = (): readonly Light[] =>
    AUTOPIA_CARS.flatMap((car) => lightsOf('Autopia', car, AUTOPIA_SPEED, AUTOPIA_CAR));
export const carLights = (): readonly Light[] => [
    ...autopiaLights(),
    ...ROAD_CARS.flatMap((car) =>
        lightsOf(
            'Radiator Springs Racers',
            car,
            car.road === RACE ? RACE_SPEED : SCENIC_SPEED,
            CAR,
        ),
    ),
];

const UP = new Vector3(0, 1, 0);
// Under the ground, where a light that is off is out of sight.
const OFF = -9;

// The headlights and tail lights of the cars that guests ride in, which move along with them.
export function createHeadlights(
    uniforms: Uniforms,
    hasRacers = true,
): {
    readonly object: Points;
    readonly hours: readonly RideHours[];
    move(seconds: number): void;
} {
    const lights = hasRacers ? carLights() : autopiaLights();
    const colours = lights.flatMap(({ colour }) => [...colour]);
    const object = createGlow(
        lights.flatMap(() => [0, 0, 0]),
        colours,
        { size: 0.24, strength: 1.2 },
        uniforms,
    );
    const position = object.geometry.getAttribute('position');
    const [at, ahead, reach, turn] = [
        new Vector3(),
        new Vector3(),
        new Vector3(),
        new Quaternion(),
    ];
    const poseOf = (ride: string) => (seconds: number, resting: boolean) => {
        if (resting) {
            lights.forEach((light, i) => {
                if (light.ride === ride) position.setY(i, OFF);
            });
            position.needsUpdate = true;
            return;
        }
        // Nobody sees them by day, so they wait until it gets dark.
        if (uniforms.night.value === 0 && seconds > 0) return;
        lights.forEach(({ ride: own, car: { road, offset }, speed, seat }, i) => {
            if (own !== ride) return;
            const along = ((((seconds * speed - offset) / road.length) % 1) + 1) % 1;
            road.curve.getPointAt(along, at);
            face(turn, road.curve.getTangentAt(along, ahead), UP);
            at.add(reach.copy(seat).applyQuaternion(turn));
            position.setXYZ(i, at.x, at.y, at.z);
        });
        position.needsUpdate = true;
    };
    const rides = [...new Set(lights.map(({ ride }) => ride))];
    const hours = rides.map((ride) => keepHours(ride, poseOf(ride)));
    const move = (seconds: number) => hours.forEach((each) => each.move(seconds));
    move(0);
    return { object, hours, move };
}
