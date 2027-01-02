import { Matrix4, Quaternion, Vector3 } from 'three';

import type { RideAlongKey } from '../ride-alongs';
import { ORBITOR, orbitorTurn, rocketAt } from './astro-orbitor';
import { cabinAt, WHEEL } from './pal-a-round';
import { boatPlace, FLEETS, UNDER_WAY } from './ride-boats';
import { cycleAt } from './ride-cycle';
import type { RidePath } from './ride-path';
import { roll, shift, spin, type Beat } from './whirl';
import { WHIRLS } from './whirling-rides';

type Point = readonly [x: number, y: number, z: number];

// A seat that is fixed to something moving, whose place on the map is worked out for each moment.
interface Carried {
    readonly place: (out: Matrix4, seconds: number) => void;
    readonly eye: Point;
    readonly ahead: Point;
    readonly turn?: number;
    // Over how many seconds the way a guest faces is evened out, where the seat is jerked about.
    readonly ease?: number;
}

const ALONG: Point = [1, 0, 0];
const OUTWARD: Point = [0, 0, 1];

function on(name: string, i: number): Carried['place'] {
    const whirl = WHIRLS.find(({ parts }) => parts.some((part) => part.name === name));
    const part = whirl?.parts.find((each) => each.name === name);
    if (!whirl || !part) throw new Error(`No ride has ${name}`);
    const beat: Beat = { power: 0, turned: 0, seconds: 0 };
    const posed = new Matrix4();
    return (out, seconds) => {
        beat.seconds = seconds + whirl.into;
        cycleAt(whirl.cycle, beat.seconds, beat);
        part.pose(posed.identity(), i, beat);
        out.makeTranslation(whirl.at[0], 0, whirl.at[1]).multiply(posed);
    };
}

function onRaft(): Carried['place'] {
    const fleet = FLEETS.find(({ name }) => name === 'island raft');
    if (!fleet) throw new Error('The raft is missing');
    const place = { at: new Vector3(), rotation: new Quaternion() };
    const whole = new Vector3(1, 1, 1);
    return (out, seconds) => {
        boatPlace(fleet, 0, UNDER_WAY + seconds, place);
        out.compose(place.at, place.rotation, whole);
    };
}

const SEATS: Readonly<Partial<Record<RideAlongKey, () => Carried>>> = {
    raft: () => ({ place: onRaft(), eye: [0.1, 0.3, 0.15], ahead: OUTWARD }),
    // On the outside row, half turned to look at the park going by
    carrousel: () => ({
        place: on('carrousel horses', 3),
        eye: [-0.01, 0.125, 0],
        ahead: ALONG,
        turn: -0.5,
    }),
    critters: () => ({ place: on('critters', 3), eye: [-0.01, 0.13, 0], ahead: ALONG, turn: -0.5 }),
    dumbo: () => ({ place: on('elephants', 2), eye: [-0.03, 0.17, 0], ahead: ALONG }),
    tea: () => ({ place: on('tea cups', 4), eye: [-0.05, 0.16, 0], ahead: ALONG }),
    swings: () => ({ place: on('swings chairs', 0), eye: [0, -0.7, 0], ahead: ALONG }),
    zephyr: () => ({ place: on('zephyr rockets', 1), eye: [0.17, -2, 0.036], ahead: ALONG }),
    jellyfish: () => ({
        place: on('west jellyfish seats', 0),
        eye: [0, -0.16, 0.03],
        ahead: OUTWARD,
    }),
    whirlwind: () => ({ place: on('memory balls', 0), eye: [0.14, 0.05, 0.52], ahead: ALONG }),
    mater: () => ({ place: on('trailers', 2), eye: [-0.1, 0.2, 0], ahead: ALONG, ease: 0.9 }),
    luigi: () => ({ place: on('roadsters', 1), eye: [-0.03, 0.165, 0], ahead: ALONG }),
    astro: () => ({
        place(out, seconds) {
            const { angle, high, out: far } = rocketAt(1);
            out.makeTranslation(ORBITOR.x, high, ORBITOR.z);
            shift(spin(out, angle + orbitorTurn(seconds)), 0, 0, far);
        },
        eye: [0, 0.09, 0],
        ahead: [-1, 0, 0],
    }),
    wheel: () => ({
        place(out, seconds) {
            const { x, y, swing } = cabinAt(0, seconds);
            out.makeTranslation(WHEEL.x, WHEEL.y, WHEEL.z);
            roll(shift(spin(out, WHEEL.turn), x, y, 0), swing);
        },
        // In front of the rim, which would otherwise fill the view twice in every turn
        eye: [0, -0.14, -0.3],
        // Over the water and the park beyond it
        ahead: [0, 0, -1],
    }),
};

export function carriedPath(key: RideAlongKey): RidePath {
    const seat = SEATS[key]?.();
    if (!seat) throw new Error(`Nobody can ride along on ${key}`);
    const { place, eye, ahead, turn = 0, ease = 0 } = seat;
    const matrix = new Matrix4();
    const facing = new Vector3();
    const moments = ease ? Array.from({ length: 13 }, (_, i) => ((i - 6) / 12) * ease) : [0];
    return {
        rooms: [],
        turn,
        poseAt(seconds, pose) {
            pose.ahead.set(0, 0, 0);
            for (const moment of moments) {
                place(matrix, seconds + moment);
                const weight = ease ? Math.cos((moment / ease) * Math.PI) + 0.02 : 1;
                pose.ahead.addScaledVector(facing.set(...ahead).transformDirection(matrix), weight);
            }
            pose.ahead.normalize();
            place(matrix, seconds);
            pose.eye.set(...eye).applyMatrix4(matrix);
            pose.up.set(0, 1, 0).transformDirection(matrix);
            pose.dark = 0;
            pose.room = undefined;
            return pose;
        },
    };
}
