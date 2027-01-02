import { Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { rideAlongs } from '../page/ride-alongs';
import { lapAt } from '../page/scene/racers-lap';
import { RACE, RACE_SPEED, ROAD_CARS, SCENIC, SCENIC_SPEED } from '../page/scene/racers-road';
import { INDOOR_LAYER } from '../page/scene/ride-layers';
import { freshPose, ridePath, type Pose } from '../page/scene/ride-path';
import { createRooms } from '../page/scene/ride-rooms';
import { RESORT } from './map-fixture';

const keys = rideAlongs().map(([key]) => key);
const indoors = keys.filter((key) => ridePath(key, RESORT).rooms.length > 0);
const SECONDS = 400;

function roomsOf(key: (typeof keys)[number]) {
    const built = createRooms(ridePath(key, RESORT).rooms);
    while (!built.build());
    return built;
}

function posesIn(key: (typeof keys)[number], gap: number): Pose[] {
    const path = ridePath(key, RESORT);
    return Array.from({ length: SECONDS / gap }, (_, i) => path.poseAt(i * gap, freshPose()));
}

describe('the rooms of a ride', () => {
    it('are on every ride that goes indoors', () => {
        expect(indoors).toEqual([
            'incredicoaster',
            'racers',
            'thunder',
            'railroad',
            'matterhorn',
            'storybook',
            'grizzly',
        ]);
    });

    it.each(indoors)('can be seen on %s, and change only in the dark', (key) => {
        const poses = posesIn(key, 1 / 30);
        const { rooms } = ridePath(key, RESORT);
        rooms.forEach(({ name, from, to }, i) => {
            // The corner of one building is behind a guest in less than a blink
            if (to - from < 0.6) return;
            const darks = poses.filter(({ room }) => room === i).map(({ dark }) => dark);
            expect(Math.min(...darks), name).toBeLessThan(0.45);
        });
        poses.slice(1).forEach(({ room, dark }, i) => {
            const last = poses[i];
            if (last && last.room !== room) expect(Math.max(dark, last.dark)).toBeGreaterThan(0.8);
        });
    });

    it.each(indoors)('never flash on %s more than three times in a second', (key) => {
        const darks = posesIn(key, 1 / 30).map(({ dark }) => dark > 0.5);
        const falls = darks.map((dark, i) => (dark && !darks[i - 1] ? 1 : 0));
        const most = Math.max(
            ...falls.map((_, i) => falls.slice(i, i + 30).reduce<number>((sum, n) => sum + n, 0)),
        );
        expect(most).toBeLessThanOrEqual(3);
    });

    it.each(indoors)(
        'close in all round on %s and keep clear of the guest',
        (key) => {
            const built = roomsOf(key);
            built.object.updateMatrixWorld(true);
            const caster = new Raycaster();
            caster.layers.set(INDOOR_LAYER);
            const away = new Vector3();
            for (const pose of posesIn(key, key === 'railroad' ? 2.3 : 0.7)) {
                if (pose.room === undefined || pose.dark > 0.5) continue;
                const mesh = built.object.children[pose.room];
                if (!(mesh instanceof Mesh)) throw new Error('A room was not built');
                const name = ridePath(key, RESORT).rooms[pose.room]?.name;
                caster.set(pose.eye, pose.ahead);
                const [ahead] = caster.intersectObject(mesh);
                if (ahead) expect(ahead.distance, name).toBeGreaterThan(0.09);
                // A raft spins round, so its guests may be facing along the tunnel or across it
                const spins = key === 'grizzly';
                for (const turn of [-Math.PI / 2, Math.PI / 2]) {
                    if (spins) away.copy(pose.up);
                    else away.copy(pose.ahead).applyAxisAngle(pose.up, turn);
                    caster.set(pose.eye, away);
                    expect(caster.intersectObject(mesh).length, name).toBeGreaterThan(0);
                }
            }
            built.dispose();
        },
        60_000,
    );

    it('shows the room that the guest is in and no other', () => {
        const rooms = roomsOf('thunder');
        for (const pose of posesIn('thunder', 0.5)) {
            rooms.show(pose);
            const seen = rooms.object.children.flatMap(({ visible }, i) => (visible ? [i] : []));
            expect(seen).toEqual(pose.room === undefined ? [] : [pose.room]);
        }
    });
});

describe('a lap of the racers', () => {
    it('changes cars just as the next one sets out', () => {
        const laps = [
            ['scenic', SCENIC, SCENIC_SPEED],
            ['race', RACE, RACE_SPEED],
        ] as const;
        for (const [leg, road, speed] of laps) {
            const cars = ROAD_CARS.filter((car) => car.road === road);
            for (let seconds = 0; seconds < 1000; seconds += 0.37) {
                const place = lapAt(seconds);
                if (place.leg !== leg) continue;
                const along = place.share * road.length;
                const near = cars.some(({ offset }) => {
                    const at = (seconds * speed + offset) % road.length;
                    return Math.abs(at - along) < 0.01;
                });
                expect(near, `${leg} at ${seconds}`).toBe(true);
            }
        }
    });

    it('waits at the station where guests can see it', () => {
        const path = ridePath('racers', RESORT);
        const waiting = posesIn('racers', 0.25).filter(({ eye }, i) => {
            return i > 0 && eye.distanceTo(path.poseAt((i - 1) * 0.25, freshPose()).eye) < 1e-6;
        });
        expect(waiting.length).toBeGreaterThan(4);
        for (const { dark } of waiting) expect(dark).toBeLessThan(0.05);
    });
});
