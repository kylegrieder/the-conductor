import { type PerspectiveCamera, Vector3 } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { evenPace } from '../scene/even-pace';
import { CAR_LENGTH, SPEED } from '../scene/monorail';
import { monorailCurve } from '../scene/monorail-line';
import { pierCoasters, upright } from '../scene/pier-coaster';
import { railroadCurve } from '../scene/railroad-line';
import { FIRST_CAR, railroadStops, timetable } from '../scene/railroad-timetable';
import type { Stage } from '../scene/overrides';
import type { AppState, Store } from '../store';

const RIDES = {
    railroad: 'Ride the railroad',
    monorail: 'Ride the monorail',
    incredicoaster: 'Ride the Incredicoaster',
} as const;
const WALKS = {
    'main street': { x: 0, z: -13, turn: 0 },
    'new orleans square': { x: -24, z: -25.5, turn: 0.6 },
    'cars land': { x: 7.5, z: 27, turn: 3.6 },
} as const;
export type Journey = keyof typeof RIDES | keyof typeof WALKS;
const isWalk = (journey: Journey): journey is keyof typeof WALKS => journey in WALKS;
export const JOURNEYS: readonly (readonly [Journey, string])[] = [
    ...(Object.entries(RIDES) as [Journey, string][]),
    ['main street', 'Walk up Main Street'],
    ['new orleans square', 'Walk in New Orleans Square'],
    ['cars land', 'Walk in Cars Land'],
];

const COASTER_SPEED = 2.4;
const EYE_HEIGHT = 0.17;
const WALKING = 0.45;
const LOOK_SPEED = 0.004;
const CLOSE = { near: 0.03, fov: 62 } as const;
const AHEAD_KEYS = ['KeyW', 'ArrowUp'];
const BACK_KEYS = ['KeyS', 'ArrowDown'];

interface Seat {
    readonly eye: Vector3;
    readonly ahead: Vector3;
    readonly up: Vector3;
}
type Path = (seconds: number) => Seat;

const UP = new Vector3(0, 1, 0);

function rideOn(
    line: Parameters<typeof evenPace>[0],
    distanceAt: (seconds: number, length: number) => number,
    height: number,
    upAt: (at: Vector3, ahead: Vector3) => Vector3 = () => UP,
): Path {
    const curve = evenPace(line);
    const length = curve.getLength();
    return (seconds) => {
        const along = (((distanceAt(seconds, length) / length) % 1) + 1) % 1;
        const [at, ahead] = [curve.getPointAt(along), curve.getTangentAt(along)];
        const up = upAt(at, ahead);
        return { eye: at.addScaledVector(up, height), ahead, up };
    };
}

function pathsOf(map: ResortMap): Readonly<Record<keyof typeof RIDES, () => Path>> {
    return {
        railroad() {
            const line = railroadCurve(map.railroad);
            const frontOf = timetable(railroadStops(line), evenPace(line).getLength());
            return rideOn(line, (seconds) => frontOf(0, seconds) - FIRST_CAR, 0.46);
        },
        monorail: () => rideOn(monorailCurve(map), (seconds) => seconds * SPEED + CAR_LENGTH, 0.24),
        incredicoaster: () =>
            rideOn(pierCoasters(map).pier, (seconds) => seconds * COASTER_SPEED, 0.32, upright),
    };
}

function isInside(outline: Flat, x: number, z: number): boolean {
    let inside = false;
    for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
        const [xi = 0, zi = 0, xj = 0, zj = 0] = [
            outline[i],
            outline[i + 1],
            outline[j],
            outline[j + 1],
        ];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
}

// A trial of being in the park instead of above it, kept to previews until it proves worth having.
export function createRideAlong(store: Store<AppState>, stage: Stage, map: ResortMap) {
    const { viewer, uniforms } = stage;
    const { camera } = viewer;
    const canvas = document.querySelector<HTMLElement>('#park');
    const paths = pathsOf(map);
    const solid = [...map.buildings, ...map.water].map(({ outline }) => outline);
    const usual = { near: camera.near, fov: camera.fov };
    const listeners = new AbortController();
    const { signal } = listeners;
    const held = new Set<string>();
    let journey: Journey | undefined;
    let path: Path | undefined;
    let walker = { x: 0, z: 0 };
    let look = { turn: 0, tilt: 0 };
    let before = viewer.orbit();

    const walk = document.createElement('button');
    walk.type = 'button';
    walk.className = 'conductor-dev-walk';
    walk.textContent = 'Hold to walk';
    walk.hidden = true;
    document.body.append(walk);

    function setLens({ near, fov }: { readonly near: number; readonly fov: number }): void {
        Object.assign(camera, { near, fov });
        camera.updateProjectionMatrix();
    }

    function start(next: Journey): void {
        if (!journey) before = viewer.orbit();
        journey = next;
        look = { turn: 0, tilt: 0 };
        path = undefined;
        if (isWalk(next)) {
            walker = { x: WALKS[next].x, z: WALKS[next].z };
            look = { turn: WALKS[next].turn, tilt: 0 };
        } else path = paths[next]();
        walk.hidden = !isWalk(next);
        store.set({ bare: true, intro: 'none', panel: undefined, menu: undefined });
        setLens(CLOSE);
        canvas?.focus({ preventScroll: true });
    }

    function stop(): void {
        if (!journey) return;
        journey = undefined;
        walk.hidden = true;
        held.clear();
        setLens(usual);
        camera.up.copy(UP);
        viewer.flyTo(before);
    }

    function step(seconds: number): void {
        const pace = held.has('ahead') ? 1 : held.has('back') ? -1 : 0;
        if (!pace) return;
        const far = pace * WALKING * seconds;
        const x = walker.x - Math.sin(look.turn) * far;
        const z = walker.z - Math.cos(look.turn) * far;
        if (!solid.some((outline) => isInside(outline, x, z))) walker = { x, z };
    }

    function aim(eye: Vector3, ahead: Vector3, up: Vector3): void {
        const side = new Vector3().crossVectors(ahead, up).normalize();
        const facing = ahead.clone().applyAxisAngle(up, look.turn).applyAxisAngle(side, look.tilt);
        camera.position.copy(eye);
        camera.up.copy(up);
        camera.lookAt(eye.clone().add(facing));
        camera.updateMatrixWorld();
    }

    const keys = (event: KeyboardEvent) => {
        const way = AHEAD_KEYS.includes(event.code)
            ? 'ahead'
            : BACK_KEYS.includes(event.code)
              ? 'back'
              : undefined;
        if (!way || !journey) return;
        if (event.type === 'keydown') held.add(way);
        else held.delete(way);
    };
    window.addEventListener('keydown', keys, { signal });
    window.addEventListener('keyup', keys, { signal });
    walk.addEventListener('pointerdown', () => held.add('ahead'), { signal });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const)
        walk.addEventListener(end, () => held.delete('ahead'), { signal });
    walk.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    // Safari does not say how far a finger moved, so that is worked out here.
    let finger: { readonly x: number; readonly y: number } | undefined;
    canvas?.addEventListener('pointerdown', ({ clientX: x, clientY: y }) => (finger = { x, y }), {
        signal,
    });
    canvas?.addEventListener(
        'pointermove',
        ({ buttons, clientX: x, clientY: y }) => {
            if (!journey || !buttons || !finger) return;
            const tilt = look.tilt + (y - finger.y) * LOOK_SPEED;
            look = {
                turn: look.turn + (x - finger.x) * LOOK_SPEED,
                tilt: Math.min(1.2, Math.max(-1.2, tilt)),
            };
            finger = { x, y };
        },
        { signal },
    );
    const stopUpdates = store.subscribe(({ bare }) => {
        if (!bare) stop();
    });

    return {
        start,
        camera(_: PerspectiveCamera, seconds: number): void {
            if (!journey) return;
            if (path) {
                const { eye, ahead, up } = path(uniforms.time.value);
                aim(eye, ahead, up);
                return;
            }
            step(seconds);
            aim(new Vector3(walker.x, EYE_HEIGHT, walker.z), new Vector3(0, 0, -1), UP);
        },
        stop() {
            stop();
            listeners.abort();
            stopUpdates();
            walk.remove();
        },
    };
}
