import { Color, Group, InstancedMesh, Matrix4, Sphere, Vector3, type Object3D } from 'three';

import type { RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { cycleAt, type Clock, type Cycle } from './ride-cycle';
import { isIdle } from './ride-hours';

export interface Beat extends Clock {
    seconds: number;
}

export interface Part {
    readonly name: string;
    readonly count: number;
    // How many of them, from the first, are on the track of whoever rides along through its rooms.
    readonly indoors?: number;
    readonly draw: (put: Put) => void;
    // One for each copy, over whatever is drawn in white.
    readonly colours?: readonly string[];
    // Whether it has bulbs, which take a dearer kind of paint.
    readonly lit?: true;
    // Turns the resting place of a copy, which starts at the middle of the ride, into its pose.
    readonly pose: (out: Matrix4, i: number, beat: Beat) => void;
}

export interface Whirl {
    // The ride on the map whose opening hours it keeps.
    readonly ride: string;
    readonly at: readonly [x: number, z: number];
    // How far from its middle anything of it ever gets.
    readonly reach: number;
    readonly cycle: Cycle;
    // How far into its run it is when the page opens, so that rides do not start together.
    readonly into: number;
    readonly parts: readonly Part[];
}

const step = new Matrix4();
export const spin = (out: Matrix4, angle: number): Matrix4 =>
    out.multiply(step.makeRotationY(angle));
export const pitch = (out: Matrix4, angle: number): Matrix4 =>
    out.multiply(step.makeRotationX(angle));
export const roll = (out: Matrix4, angle: number): Matrix4 =>
    out.multiply(step.makeRotationZ(angle));
export const shift = (out: Matrix4, x: number, y: number, z: number): Matrix4 =>
    out.multiply(step.makeTranslation(x, y, z));

function meshOf(part: Part, reach: number, uniforms: Uniforms): InstancedMesh {
    const pieces = createPieces({ windowed: part.lit === true });
    part.draw(pieces.group(0, 0));
    const { geometry, material } = pieces.build(uniforms);
    const mesh = new InstancedMesh(geometry, material, part.count);
    mesh.name = part.name;
    mesh.userData.indoors = part.indoors;
    mesh.boundingSphere = new Sphere(new Vector3(0, reach / 2, 0), reach * 1.2);
    // The shadows are drawn less often than the rides move.
    mesh.receiveShadow = true;
    part.colours?.forEach((colour, i) => mesh.setColorAt(i, new Color(colour)));
    return mesh;
}

const RESTING: Beat = { power: 0, turned: 0, seconds: 0 };

export interface Whirls {
    readonly object: Object3D;
    move(seconds: number): void;
    show(looks: readonly RideLook[]): void;
    // Keeps a ride going, even while it is closed, for someone who rides along on it.
    board(ride: string | undefined): void;
    // Stops every ride, as at night in a year whose opening hours nobody publishes now.
    rest(resting: boolean): void;
}

export function createWhirls(whirls: readonly Whirl[], uniforms: Uniforms): Whirls {
    const rides = whirls.map((whirl) => {
        const parts = whirl.parts.map((part) => ({
            part,
            mesh: meshOf(part, whirl.reach, uniforms),
        }));
        const object = new Group().add(...parts.map(({ mesh }) => mesh));
        object.position.set(whirl.at[0], 0, whirl.at[1]);
        const id = RIDES.find(({ name }) => name === whirl.ride)?.id;
        return { whirl, id, parts, object, idle: false, restedAt: NaN };
    });
    const [beat, matrix] = [{ ...RESTING }, new Matrix4()];
    let now = 0;
    let latest: readonly RideLook[] = [];
    let boarded: string | undefined;
    let resting = false;
    function set(ride: (typeof rides)[number]): void {
        const { whirl, parts, idle } = ride;
        beat.seconds = idle ? 0 : now + whirl.into;
        if (idle) Object.assign(beat, RESTING);
        else cycleAt(whirl.cycle, beat.seconds, beat);
        // Everything at rest is already where it should be
        if (beat.power === 0 && beat.turned === ride.restedAt) return;
        ride.restedAt = beat.power === 0 ? beat.turned : NaN;
        for (const { part, mesh } of parts) {
            for (let i = 0; i < part.count; i++) {
                matrix.identity();
                part.pose(matrix, i, beat);
                mesh.setMatrixAt(i, matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
        }
    }
    function settle(): void {
        for (const ride of rides) {
            const idle =
                resting || (ride.id !== boarded && isIdle(latest.find(({ id }) => id === ride.id)));
            if (idle === ride.idle) continue;
            ride.idle = idle;
            ride.restedAt = NaN;
            set(ride);
        }
    }
    rides.forEach(set);
    const object = new Group().add(...rides.map((ride) => ride.object));
    object.name = 'whirls';
    return {
        object,
        move(seconds) {
            now = seconds;
            for (const ride of rides) if (!ride.idle) set(ride);
        },
        show(looks) {
            latest = looks;
            settle();
        },
        board(ride) {
            boarded = ride;
            settle();
        },
        rest(wanted) {
            resting = wanted;
            settle();
        },
    };
}
