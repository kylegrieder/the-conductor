import {
    BoxGeometry,
    Color,
    CylinderGeometry,
    Group,
    Mesh,
    MeshBasicMaterial,
    SphereGeometry,
    type Object3D,
} from 'three';

import type { RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';
import { addBox } from './boxes';
import { SHAFT, TOWER } from './guardians-tower';
import { litMaterial, type Uniforms } from './materials';
import { createPieces } from './pieces';

// Seconds between one showing in a lane and the next.
export const EVERY = 42;
// The three lift shafts, seen from the plaza, and how long each waits for its turn.
export const LANES = [
    { x: -0.9, wait: 0 },
    { x: 0.08, wait: 28 },
    { x: 1.12, wait: 14 },
] as const;
export const OPENING = { low: 2.55, high: 3.55, half: 0.19 } as const;
// The beam between the two storeys of doors
const BEAM = 3.05;
const [ROOM, LIFT, COVER] = [SHAFT.front + 0.055, SHAFT.front + 0.065, SHAFT.front + 0.115];
const LIFT_TALL = 0.4;
const HIDDEN = 2.25;
const TOP = 3.28;
const [SHUTTER, FRAME, SEAT, PIPE] = ['#3a2a28', '#8a5a46', '#5a3a8a', '#a3a5a6'];
const lying = (thick: number, long: number) =>
    new CylinderGeometry(thick, thick, long, 7).rotateZ(Math.PI / 2);
const SHIRTS = ['#d8453a', '#f0ece2', '#2f9fb0', '#e0b23c'];

type Moment = readonly [seconds: number, value: number];
// The lift climbs into view, hangs there, and falls out of sight three times.
const HEIGHTS: readonly Moment[] = [
    [0.6, HIDDEN],
    [1.8, TOP],
    [3.4, TOP],
    [4, HIDDEN],
    [4.8, HIDDEN],
    [5.6, TOP + 0.03],
    [6.1, TOP + 0.03],
    [6.7, HIDDEN],
    [7.4, HIDDEN],
    [8, TOP - 0.45],
    [8.3, TOP - 0.45],
    [8.8, HIDDEN],
];
const DOORS: readonly Moment[] = [
    [1, 0],
    [1.5, 1],
    [9.2, 1],
    [9.9, 0],
];

function valueAt(moments: readonly Moment[], seconds: number): number {
    const next = moments.findIndex(([at]) => at > seconds);
    const [from, to] = [moments[Math.max(next - 1, 0)], moments.at(next)];
    if (!from || !to || next <= 0) return (next === 0 ? to : moments.at(-1))?.[1] ?? 0;
    const share = (seconds - from[0]) / (to[0] - from[0]);
    // A fall gathers speed, while everything else starts and stops gently.
    const eased = to[1] < from[1] ? share * share : share * share * (3 - 2 * share);
    return from[1] + (to[1] - from[1]) * eased;
}

export interface LiftShow {
    readonly open: number;
    readonly height: number;
}

export function liftAt(seconds: number, lane = 0): LiftShow {
    const into = (seconds + EVERY - (LANES[lane]?.wait ?? 0)) % EVERY;
    return { open: valueAt(DOORS, into), height: valueAt(HEIGHTS, into) };
}

const RUNNING: ReadonlySet<RideLook['kind']> = new Set(['wait', 'forecast', 'open']);

export function guardiansRuns(looks: readonly RideLook[]): boolean {
    const ride = RIDES.find(({ name }) => name === 'Guardians of the Galaxy');
    return looks.some(({ id, kind }) => id === ride?.id && RUNNING.has(kind));
}

// The frame round each lane's doors, whose lower part the lift drops behind.
function createCover(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const { low, high, half } = OPENING;
    for (const { x } of LANES) {
        const put = pieces.group(x, 0);
        const [out, deep] = [half + 0.05, [SHAFT.front, COVER + 0.03] as const];
        addBox(put, SHUTTER, [-out, out], [1.9, low], [SHAFT.front, COVER + 0.015]);
        for (const side of [-1, 1])
            addBox(put, FRAME, [side * out - 0.034, side * out + 0.034], [1.95, high + 0.08], deep);
        for (const y of [low, BEAM, high]) {
            addBox(put, SHUTTER, [-out, out], [y - 0.05, y + 0.02], [COVER, COVER + 0.05]);
            put(lying(0.022, out * 2), PIPE, [0, y + 0.01, COVER + 0.06]);
        }
        // The cluster of lamps over the top door
        put(lying(0.03, out * 2.1), PIPE, [0, high + 0.08, COVER + 0.05]);
        for (let i = 0; i < 5; i++)
            put(new SphereGeometry(0.032, 7, 5), PIPE, [i * 0.09 - 0.18, high + 0.03, COVER + 0.1]);
    }
    return pieces.build(uniforms);
}

// Two rows of riders with their arms up.
function createLift(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    addBox(put, SEAT, [-0.17, 0.17], [-LIFT_TALL / 2, -0.06], [0, 0.03]);
    for (const y of [-LIFT_TALL / 2, 0.17])
        addBox(put, FRAME, [-0.19, 0.19], [y, y + 0.025], [0, 0.04]);
    for (const [row, y] of [-0.09, 0.03].entries()) {
        for (let i = 0; i < 4; i++) {
            const x = -0.12 + i * 0.08;
            put(new BoxGeometry(0.05, 0.06, 0.02), SHIRTS[(i + row) % 4] ?? SEAT, [x, y, 0.02]);
            put(new SphereGeometry(0.02, 6, 5), '#d9a27c', [x, y + 0.05, 0.022]);
            for (const side of [-0.024, 0.024])
                put(new BoxGeometry(0.009, 0.05, 0.009), '#d9a27c', [x + side, y + 0.055, 0.022]);
        }
    }
    return pieces.build(uniforms);
}

function createDoor(uniforms: Uniforms, colour: string): Mesh {
    const tall = OPENING.high - OPENING.low;
    const door = new BoxGeometry(1, tall, 0.012).translate(
        0,
        OPENING.low + tall / 2,
        COVER + 0.006,
    );
    return new Mesh(door, litMaterial(uniforms, { surface: 'plain', colour }));
}

const [WARM, VIOLET] = [new Color('#ff9a3c'), new Color('#8a4cff')];

// One shaft: the lit room at the back of it, the lift, and the pair of doors in front.
function createLane(uniforms: Uniforms, x: number) {
    const { low, high, half } = OPENING;
    const lift = createLift(uniforms);
    const doors = ['#8f3a34', '#9a443a'].map((colour) => createDoor(uniforms, colour));
    const light = new MeshBasicMaterial();
    const room = new Mesh(new BoxGeometry(half * 2, high - low, 0.01), light);
    room.position.set(0, (low + high) / 2, ROOM);
    const object = new Group().add(room, lift, ...doors);
    object.position.x = x;
    return {
        object,
        pose({ open, height }: LiftShow, seconds: number): void {
            const wide = half * Math.max(1 - open, 0.08);
            doors.forEach((door, i) => {
                door.scale.x = wide;
                door.position.x = (i ? 1 : -1) * (half - wide / 2);
            });
            room.visible = lift.visible = open > 0;
            lift.position.set(0, height, LIFT);
            light.color.lerpColors(WARM, VIOLET, 0.5 + 0.5 * Math.sin(seconds * 5));
            light.color.multiplyScalar(0.12 + 1.4 * uniforms.night.value);
        },
        showing: () => room.visible,
    };
}

export interface GuardiansRide {
    readonly object: Object3D;
    show(looks: readonly RideLook[]): void;
    // `steady` keeps the doors to the pace of life, where they would otherwise flash.
    move(seconds: number, steady?: boolean): void;
}

export function createGuardiansRide(uniforms: Uniforms): GuardiansRide {
    const lanes = LANES.map(({ x }) => createLane(uniforms, x));
    const object = new Group().add(createCover(uniforms), ...lanes.map((lane) => lane.object));
    object.position.set(TOWER.x, 0, TOWER.z);
    object.rotation.y = TOWER.turn;
    let running = false;
    lanes.forEach((lane, i) => lane.pose(liftAt(0, i), 0));
    return {
        object,
        show(looks) {
            running = guardiansRuns(looks);
        },
        move(moved, steady = false) {
            const { time, ahead } = uniforms;
            const seconds = (steady ? time.value : moved) + ahead.value;
            // Doors that are open finish their showing after the ride stops.
            lanes.forEach((lane, i) => {
                if (running || lane.showing()) lane.pose(liftAt(seconds, i), time.value);
            });
        },
    };
}
