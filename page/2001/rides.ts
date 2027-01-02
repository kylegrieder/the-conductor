import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, Vector3, type Matrix4 } from 'three';

import { sillySwings } from '../scene/silly-swings';
import { shift, spin, type Part, type Whirl } from '../scene/whirl';
import { around, type Put } from '../scene/pieces';
import { MALIBOOMER } from './solid';

export const STINGER = { reach: 1.3, rise: 1.25, core: 0.14 } as const;
const BEE: Readonly<Record<string, string>> = { '#c8262c': '#f4cf30' };

// The swings that hang there today are the same ones, in other colours and under another top.
function swings(name: string): Part {
    const part = sillySwings.parts.find((each) => each.name === name);
    if (!part) throw new Error(`The swings have no ${name}`);
    return part;
}
const [CANOPY, CHAIRS] = [swings('swings canopy'), swings('swings chairs')];

function addSlice(put: Put): void {
    put(new CylinderGeometry(0.64, 0.64, 0.07, 24), '#ef8420', [0, 0.05, 0]);
    put(new CylinderGeometry(0.59, 0.59, 0.01, 24), '#f9d9a0', [0, 0.01, 0]);
    around(10, (angle) => {
        put(
            new BoxGeometry(0.15, 0.012, 0.36),
            '#f29a35',
            [Math.sin(angle) * 0.36, 0.004, Math.cos(angle) * 0.36],
            (wedge) => {
                wedge.rotation.y = angle;
            },
        );
    });
}

export const ORANGE_RIDE: Whirl = {
    ...sillySwings,
    ride: 'Orange Stinger',
    parts: [
        { ...CANOPY, count: 1, draw: addSlice },
        {
            ...CHAIRS,
            draw(put) {
                CHAIRS.draw((geometry, colour, ...rest) =>
                    put(geometry, BEE[String(colour)] ?? colour, ...rest),
                );
                put(new BoxGeometry(0.054, 0.012, 0.054), '#2b2620', [0, -0.77, 0]);
            },
        },
        swings('swings riders'),
    ],
};

const LAP = 42;
const [LIFTING, SHOT, FALLING] = [3, 2.4, 9];
const ease = (share: number): number => share * share * (3 - 2 * share);

// How far up its tower a seat is, from 0 at the ground to 1, this long after people get on.
export function heightAt(seconds: number): number {
    const into = seconds % LAP;
    const shot = into - LIFTING;
    if (shot <= 0) return 0;
    if (shot < SHOT) return Math.sin((shot / SHOT) * (Math.PI / 2));
    const fallen = (shot - SHOT) / FALLING;
    if (fallen >= 1) return 0;
    const bounce = Math.sin(fallen * Math.PI * 3) ** 2 * 0.3 * (1 - fallen);
    return Math.max(0, 1 - ease(fallen)) * (1 - bounce);
}

export const TOWERS = [
    [0, -0.42],
    [-0.42, 0.34],
    [0.42, 0.34],
] as const;
const [LOWEST, HIGHEST] = [0.3, MALIBOOMER.height - 0.45];

function addSeats(put: Put): void {
    put(new BoxGeometry(0.5, 0.16, 0.5), '#3f8fbf', [0, 0, 0]);
    // The clear shields that kept the screams from the houses near by
    put(new BoxGeometry(0.66, 0.02, 0.66), '#cfe6ee', [0, 0.13, 0]);
}

const SHIRTS = ['#c8403a', '#e8e4d8', '#e0b040', '#4a8a5a', '#8a5a9a', '#e88a5a'] as const;
const NOBODY = new Vector3(0, 0, 0);

// Four to a side, with their legs hanging.
function addRiders(put: Put): void {
    for (let i = 0; i < 16; i++) {
        const [side, along] = [Math.floor(i / 4) * (Math.PI / 2), ((i % 4) - 1.5) * 0.11];
        const at = (out: number, y: number) =>
            [
                Math.sin(side) * out + Math.cos(side) * along,
                y,
                Math.cos(side) * out - Math.sin(side) * along,
            ] as const;
        put(
            new BoxGeometry(0.05, 0.08, 0.05),
            SHIRTS[(i * 5) % SHIRTS.length] ?? '#fff',
            at(0.28, 0.02),
        );
        put(new BoxGeometry(0.04, 0.07, 0.03), '#3c4a6a', at(0.3, -0.06));
        put(new IcosahedronGeometry(0.022, 0), '#c99a78', at(0.28, 0.085));
    }
}

function poseSeats(out: Matrix4, i: number, { seconds }: { readonly seconds: number }): void {
    const [x, z] = TOWERS[i] ?? TOWERS[0];
    spin(out, MALIBOOMER.turn);
    // At rest every seat is down, whichever tower it is on.
    const share = seconds === 0 ? 0 : heightAt(seconds + (i * LAP) / TOWERS.length);
    shift(out, x, LOWEST + (HIGHEST - LOWEST) * share, z);
}

export const MALIBOOMER_RIDE: Whirl = {
    ride: 'Maliboomer',
    at: [MALIBOOMER.x, MALIBOOMER.z],
    reach: MALIBOOMER.height,
    // Each tower keeps its own time, so together they never rest.
    cycle: { run: 1e6, rest: 1, ramp: 1 },
    into: 1,
    parts: [
        { name: 'maliboomer seats', count: TOWERS.length, draw: addSeats, pose: poseSeats },
        {
            name: 'maliboomer riders',
            count: TOWERS.length,
            draw: addRiders,
            pose(out, i, beat) {
                poseSeats(out, i, beat);
                if (beat.seconds === 0) out.scale(NOBODY);
            },
        },
    ],
};
