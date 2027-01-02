import { Group, InstancedMesh, Mesh, Scene } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RideAlongKey } from '../page/ride-alongs';
import { createRideAlong } from '../page/scene/ride-along';
// Fetched ahead of time, because a busy machine can take longer over it than a test may wait.
import '../page/scene/ride-path';
import '../page/scene/ride-rooms';
import { createViewer } from '../page/scene/viewer';
import { RESORT } from './map-fixture';

const VIEW = { x: 0, y: 2, z: 0, distance: 30, turn: 0.2, tilt: 0.55 };
const FRAME = 1 / 60;
// A moment when the monorail is out in the open.
const OPEN = 20;

function setUp() {
    const page = Object.assign(new EventTarget(), { innerWidth: 1200 });
    vi.stubGlobal('window', page);
    vi.stubGlobal('HTMLSelectElement', class {});
    const target = Object.assign(new EventTarget(), {
        clientHeight: 800,
        setPointerCapture: () => undefined,
    });
    const canvas = target as unknown as HTMLCanvasElement;
    const viewer = createViewer(
        canvas,
        false,
        () => undefined,
        () => false,
    );
    viewer.resize(1.5);
    const scene = new Scene();
    const onRoom = vi.fn<(inside: boolean) => void>();
    const dim = vi.fn<(dark: number) => void>();
    const along = createRideAlong(RESORT, scene, viewer, canvas, {
        dim,
        onRoom,
        onMissing: () => undefined,
    });
    const move = (frames: number, at = OPEN) => {
        for (let i = 0; i < frames; i++) {
            viewer.move(FRAME);
            along.move(FRAME, at);
        }
    };
    const board = async (key: RideAlongKey) => {
        along.board(key);
        await vi.waitFor(() => {
            move(1);
            expect(viewer.camera.fov).toBeGreaterThan(60);
        }, 4000);
        move(60);
    };
    const point = (type: string, pointerId: number, clientX: number, clientY: number) =>
        target.dispatchEvent(
            Object.assign(new Event(type), { pointerId, button: 0, clientX, clientY }),
        );
    const press = (code: string, held: object = {}) => {
        const event = Object.assign(new Event('keydown', { cancelable: true }), { code, ...held });
        page.dispatchEvent(event);
        return event.defaultPrevented;
    };
    const wheel = () =>
        target.dispatchEvent(
            Object.assign(new Event('wheel', { cancelable: true }), { deltaY: 100 }),
        );
    const facing = () => {
        const [, , , , , , , , x = 0, y = 0, z = 0] = viewer.camera.matrixWorld.elements;
        return [-x, -y, -z] as const;
    };
    return { viewer, along, scene, onRoom, dim, move, board, point, press, wheel, facing };
}

const apart = (a: readonly number[], b: readonly number[]) =>
    Math.hypot(...a.map((value, i) => value - (b[i] ?? 0)));

describe('boarding a ride', () => {
    let ride: ReturnType<typeof setUp>;
    beforeEach(() => {
        ride = setUp();
    });
    afterEach(() => {
        ride.along.stop();
        vi.unstubAllGlobals();
    });

    it('looks around by dragging, and up as well once turned sideways', async () => {
        await ride.board('monorail');
        const ahead = ride.facing();
        ride.point('pointerdown', 1, 0, 0);
        ride.point('pointermove', 1, 390, 0);
        ride.move(1);
        const sideways = ride.facing();
        expect(apart(ahead, sideways)).toBeGreaterThan(1.2);
        ride.point('pointermove', 1, 390, 150);
        ride.move(1);
        expect(ride.facing()[1]).toBeGreaterThan(sideways[1] + 0.4);
    });

    it('keeps still when a second finger touches the screen', async () => {
        await ride.board('monorail');
        const before = ride.facing();
        ride.point('pointerdown', 1, 100, 200);
        ride.point('pointerdown', 2, 300, 600);
        for (let i = 1; i < 4; i++) {
            ride.point('pointermove', 1, 100 - i, 200 - i);
            ride.point('pointermove', 2, 300 + i, 600 + i);
        }
        ride.move(1);
        expect(apart(before, ride.facing())).toBeLessThan(0.03);
    });

    it('turns with the arrow keys, but leaves the browser its own shortcuts', async () => {
        await ride.board('monorail');
        expect(ride.press('ArrowLeft', { altKey: true })).toBe(false);
        expect(ride.press('ArrowLeft')).toBe(true);
    });

    it('comes back to the view the visitor was flying to, however much they looked around', async () => {
        ride.viewer.flyTo(VIEW);
        ride.move(20);
        await ride.board('monorail');
        ride.point('pointerdown', 1, 0, 200);
        for (let x = 0; x <= 3000; x += 50) ride.point('pointermove', 1, x, 200);
        ride.point('pointerup', 1, 3000, 200);
        for (let i = 0; i < 20; i++) ride.wheel();
        ride.move(200);
        ride.along.board(undefined);
        ride.move(1);
        const { distance, turn } = ride.viewer.orbit();
        expect(distance).toBeCloseTo(VIEW.distance, 0);
        expect(turn).toBeCloseTo(VIEW.turn, 1);
        expect(ride.viewer.camera.fov).toBeLessThan(40);
        ride.wheel();
        ride.move(30);
        expect(ride.viewer.orbit().distance).toBeGreaterThan(VIEW.distance);
    });

    it('hides the vehicles of another track while inside, and shows them again outside', async () => {
        const sleds = new InstancedMesh(undefined, undefined, 32);
        sleds.userData.indoors = 16;
        const whirls = new Group().add(sleds);
        whirls.name = 'whirls';
        ride.scene.add(whirls);
        await ride.board('matterhorn');
        const seen = new Map<boolean, number>();
        for (let at = 0; at < 60; at += 0.5) {
            ride.move(1, at);
            seen.set(ride.onRoom.mock.lastCall?.[0] === true, sleds.count);
        }
        expect([...seen].sort()).toEqual([
            [false, 32],
            [true, 16],
        ]);
        ride.along.board(undefined);
        expect(sleds.count).toBe(32);
    });

    // In the cavern of the bats, and out on the mountain.
    const [BATS, OUTSIDE] = [3, 45];
    const roomsIn = (scene: Scene) => scene.children.filter(({ name }) => name === 'rooms');
    const inTheBats = async () => {
        await ride.board('thunder');
        ride.move(30, BATS);
    };

    it('shows nothing but the room while the guest is in it', async () => {
        await inTheBats();
        expect(ride.viewer.camera.layers.mask).toBe(1 << 1);
        expect(ride.onRoom).toHaveBeenLastCalledWith(true);
        ride.move(1, OUTSIDE);
        expect(ride.viewer.camera.layers.mask).toBe(1);
        expect(ride.onRoom).toHaveBeenLastCalledWith(false);
    });

    it.each([
        ['getting off', () => ride.along.board(undefined)],
        ['the park stopping', () => ride.along.stop()],
    ])('clears the rooms away after %s', async (_, leave) => {
        await inTheBats();
        const gone = vi.fn();
        const meshes: Mesh[] = [];
        roomsIn(ride.scene)[0]?.traverse((part) => part instanceof Mesh && meshes.push(part));
        for (const { geometry } of meshes) geometry.addEventListener('dispose', gone);
        leave();
        expect(meshes.length).toBeGreaterThan(0);
        expect(gone).toHaveBeenCalledTimes(meshes.length);
        expect(roomsIn(ride.scene)).toEqual([]);
        expect(ride.viewer.camera.layers.mask).toBe(1);
        expect(ride.onRoom).toHaveBeenLastCalledWith(false);
    });

    it('leaves the old rooms behind when the guest changes rides', async () => {
        await inTheBats();
        ride.along.board('incredicoaster');
        await vi.waitFor(() => {
            ride.move(1);
            expect(ride.onRoom).toHaveBeenLastCalledWith(false);
        });
        expect(roomsIn(ride.scene)).toHaveLength(1);
    });

    it('boards once for a guest who gets off and straight back on', async () => {
        const add = vi.spyOn(ride.scene, 'add');
        ride.along.board('thunder');
        ride.along.board(undefined);
        await ride.board('thunder');
        expect(add).toHaveBeenCalledTimes(1);
    });

    it('hides the cars of the park in a room that none of them goes through', async () => {
        await ride.board('racers');
        const masks = new Set<number>();
        for (let at = 0; at < 200; at++) {
            ride.move(1, at);
            masks.add(ride.viewer.camera.layers.mask);
        }
        expect([...masks].sort()).toEqual([1, 1 << 1, 1 << 2]);
    });

    it('says nothing in the console about a ride without rooms', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await ride.board('gadget');
        expect(error).not.toHaveBeenCalled();
        error.mockRestore();
    });

    it('stays dark until every room is built, one in each frame', async () => {
        ride.along.board('thunder');
        await vi.waitFor(() => {
            ride.move(1);
            expect(roomsIn(ride.scene)).toHaveLength(1);
        });
        const built = () => roomsIn(ride.scene)[0]?.children.length ?? 0;
        const first = built();
        expect(ride.dim).toHaveBeenLastCalledWith(1);
        ride.move(1);
        expect(built()).toBe(first + 1);
        ride.move(60);
        expect(built()).toBe(5);
        expect(ride.dim).toHaveBeenLastCalledWith(0);
    });

    it('never leaves the page dark when the park stops', async () => {
        ride.along.board('monorail');
        await vi.waitFor(() => {
            ride.move(1);
            expect(ride.dim.mock.lastCall?.[0]).toBeGreaterThan(0.5);
        });
        ride.along.stop();
        expect(ride.dim).toHaveBeenLastCalledWith(0);
    });
});
