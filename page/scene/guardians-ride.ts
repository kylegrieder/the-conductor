import {
    BoxGeometry,
    Color,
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

// Seconds between one showing at the top of the tower and the next.
export const EVERY = 26;
const [WEST, EAST] = [0.42, 0.84];
export const OPENING = { low: 3.95, high: 4.75 } as const;
const MIDDLE = (WEST + EAST) / 2;
const [ROOM, LIFT, COVER] = [SHAFT.front + 0.055, SHAFT.front + 0.065, SHAFT.front + 0.115];
const LIFT_TALL = 0.4;
const HIDDEN = 3.45;
const TOP = 4.36;
const [SHUTTER, FRAME, SEAT] = ['#2f2b2a', '#7d6a58', '#5a3a8a'];
const SHIRTS = ['#d8453a', '#f0ece2', '#2f9fb0', '#e0b23c'];

type Moment = readonly [seconds: number, value: number];
// The lift climbs into view, hangs there, and falls out of sight three times.
const HEIGHTS: readonly Moment[] = [
    [0.6, HIDDEN],
    [1.8, TOP],
    [3.4, TOP],
    [4, HIDDEN],
    [4.8, HIDDEN],
    [5.6, TOP + 0.1],
    [6.1, TOP + 0.1],
    [6.7, HIDDEN],
    [7.4, HIDDEN],
    [8, TOP - 0.1],
    [8.3, TOP - 0.1],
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

export function liftAt(seconds: number): LiftShow {
    const into = seconds % EVERY;
    return { open: valueAt(DOORS, into), height: valueAt(HEIGHTS, into) };
}

const RUNNING: ReadonlySet<RideLook['kind']> = new Set(['wait', 'forecast', 'open']);

export function guardiansRuns(looks: readonly RideLook[]): boolean {
    const ride = RIDES.find(({ name }) => name === 'Guardians of the Galaxy');
    return looks.some(({ id, kind }) => id === ride?.id && RUNNING.has(kind));
}

// Panels above and below the opening, which the lift passes behind.
function createCover(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    const depth = [COVER, COVER + 0.015] as const;
    addBox(put, SHUTTER, [WEST - 0.01, EAST + 0.01], [2.05, OPENING.low], depth);
    addBox(put, SHUTTER, [WEST - 0.01, EAST + 0.01], [OPENING.high, SHAFT.high - 0.02], depth);
    for (let y = 2.2; y < OPENING.low; y += 0.25)
        addBox(put, FRAME, [WEST, EAST], [y, y + 0.03], [COVER, COVER + 0.03]);
    for (const y of [OPENING.low, OPENING.high])
        addBox(put, FRAME, [WEST - 0.02, EAST + 0.02], [y - 0.03, y + 0.03], [COVER, COVER + 0.04]);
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

function createDoor(uniforms: Uniforms): Mesh {
    const tall = OPENING.high - OPENING.low;
    const door = new BoxGeometry(1, tall, 0.012).translate(
        0,
        OPENING.low + tall / 2,
        COVER + 0.006,
    );
    return new Mesh(door, litMaterial(uniforms, { surface: 'plain', colour: '#4a4340' }));
}

const [WARM, VIOLET] = [new Color('#ff9a3c'), new Color('#8a4cff')];

export interface GuardiansRide {
    readonly object: Object3D;
    show(looks: readonly RideLook[]): void;
    move(seconds: number): void;
}

export function createGuardiansRide(uniforms: Uniforms): GuardiansRide {
    const lift = createLift(uniforms);
    const doors = [createDoor(uniforms), createDoor(uniforms)] as const;
    const light = new MeshBasicMaterial();
    const tall = OPENING.high - OPENING.low;
    const room = new Mesh(new BoxGeometry(EAST - WEST, tall, 0.01), light);
    room.position.set(MIDDLE, OPENING.low + tall / 2, ROOM);
    const object = new Group().add(createCover(uniforms), room, lift, ...doors);
    object.position.set(TOWER.x, 0, TOWER.z);
    object.rotation.y = TOWER.turn;
    let running = false;

    function pose({ open, height }: LiftShow, seconds: number): void {
        const wide = ((EAST - WEST) / 2) * Math.max(1 - open, 0.08);
        doors.forEach((door, i) => {
            door.scale.x = wide;
            door.position.x = i ? EAST - wide / 2 : WEST + wide / 2;
        });
        room.visible = lift.visible = open > 0;
        lift.position.set(MIDDLE, height, LIFT);
        light.color.lerpColors(WARM, VIOLET, 0.5 + 0.5 * Math.sin(seconds * 5));
        light.color.multiplyScalar(0.7 + 0.9 * uniforms.night.value);
    }

    pose(liftAt(0), 0);
    return {
        object,
        show(looks) {
            running = guardiansRuns(looks);
        },
        move(seconds) {
            // The doors finish closing after the ride stops.
            if (running || room.visible) pose(liftAt(seconds), seconds);
        },
    };
}
