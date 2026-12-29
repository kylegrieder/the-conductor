import { Group, Vector3, type Object3D } from 'three';

import { face } from '../scene/facing';

import type { Uniforms } from '../scene/materials';
import { createPieces, type Put } from '../scene/pieces';
import { addHorse, addHorseLeg, BODIES, HIP_HEIGHT, HORSE_HIPS } from '../scene/street-models';
import { placeOn, shareAt, STREET_VEHICLES, type StreetVehicle } from '../scene/street-route';
import { recoloured } from './colours';
import { addFireWagon, FIRE_TEAM, FIRE_WAGON, WHITE_COAT } from './fire-wagon';
import { createOldStreet } from './old-street';
import type { Signs } from './signs';
import type { Moving } from './trains';

// The motor vehicles of today arrived from 1956 on, so everything on the street was drawn by horses.
const streetcars = (): readonly StreetVehicle[] =>
    STREET_VEHICLES.filter(({ name }) => name === 'streetcar').flatMap((car) => [
        car,
        { ...car, start: (car.start + 0.5) % 1 },
    ]);

const aside =
    (put: Put, side: number): Put =>
    (geometry, colour, [x, y, z], ...rest) =>
        put(geometry, colour, [x + side, y, z], ...rest);

const [CAR_BEHIND, HORSE_AHEAD, STRIDE] = [-0.17, 0.32, 26];

interface Drawn {
    readonly body: (put: Put) => void;
    // How far to the side each horse of the team walks, and the colours of its coat.
    readonly team: readonly number[];
    readonly coat: Readonly<Record<string, string>>;
}

function createHorseDrawn(vehicle: StreetVehicle, drawn: Drawn, uniforms: Uniforms): Moving {
    const { body, team, coat } = drawn;
    const build = (draw: (put: Put) => void) => {
        const pieces = createPieces();
        draw(pieces.group(0, 0));
        return pieces.build(uniforms);
    };
    const [car, horse] = [
        build(body),
        build((put) => team.forEach((side) => addHorse(aside(recoloured(put, coat), side)))),
    ];
    const hips = team.flatMap((side) =>
        HORSE_HIPS.map(([x, z, phase]) => [x + side, z, phase + side * 9] as const),
    );
    const legs = hips.map(([x, z, phase]) => {
        const leg = build((put) => addHorseLeg(recoloured(put, coat)));
        leg.position.set(x, HIP_HEIGHT, z);
        horse.add(leg);
        return { leg, phase };
    });
    const stand = (piece: Object3D, share: number, by: number, axles: number) => {
        const { at, ahead } = placeOn(vehicle, share, by, axles);
        piece.position.copy(at);
        face(piece.quaternion, ahead);
    };
    const before = new Vector3();
    return {
        object: new Group().add(car, horse),
        move(seconds) {
            const share = shareAt(vehicle, seconds);
            stand(car, share, CAR_BEHIND, vehicle.length * 0.4);
            stand(horse, share, HORSE_AHEAD, 0.12);
            const walking = before.distanceTo(horse.position) > 1e-5;
            before.copy(horse.position);
            const gone = share * vehicle.curve.getLength() * STRIDE;
            for (const { leg, phase } of legs)
                leg.rotation.x = walking ? Math.sin(gone + phase) * 0.45 : 0;
        },
    };
}

export function createOldMainStreet(uniforms: Uniforms, signs: Signs): Moving {
    const cars = streetcars().map((vehicle) =>
        createHorseDrawn(vehicle, { body: BODIES[vehicle.name], team: [0], coat: {} }, uniforms),
    );
    const wagon = { body: addFireWagon, team: FIRE_TEAM, coat: WHITE_COAT };
    const fire = createHorseDrawn(FIRE_WAGON, wagon, uniforms);
    if (fire.object.children[0]) fire.object.children[0].name = 'fire wagon';
    cars.push(fire);
    const move = (seconds: number) => cars.forEach((car) => car.move(seconds));
    move(0);
    return {
        object: new Group().add(
            createOldStreet(uniforms, signs),
            ...cars.map(({ object }) => object),
        ),
        move,
    };
}
