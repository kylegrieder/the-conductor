import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { board } from '../page/controls';
import { aboard, rideAlongOf, rideAlongs } from '../page/ride-alongs';
import { tunnelEnds } from '../page/scene/big-thunder-track';
import { evenPace } from '../page/scene/even-pace';
import { TUBES, tubeSpan } from '../page/scene/incredicoaster';
import { pierCoasters } from '../page/scene/pier-coaster';
import { CYCLE } from '../page/scene/railroad-timetable';
import { freshPose, ridePath } from '../page/scene/ride-path';
import { freshState } from '../page/store';
import { RESORT } from './map-fixture';

const FRAME = 1 / 60;
const LAP = 200;
const keys = rideAlongs().map(([key]) => key);

const posesOf = (key: (typeof keys)[number], seconds = LAP) => {
    const path = ridePath(key, RESORT);
    return Array.from({ length: seconds / FRAME }, (_, i) => path.poseAt(i * FRAME, freshPose()));
};

describe('riding along', () => {
    it.each(keys)('turns smoothly all the way round on %s', (key) => {
        const poses = posesOf(key);
        // How far the view swings from one picture to the next, as a direction and an amount
        const swings = poses.slice(1).map(({ ahead, dark }, i) => ({
            by: ahead.clone().sub(poses[i]?.ahead ?? ahead),
            dark,
        }));
        const jolts = swings
            .slice(1)
            .flatMap(({ by, dark }, i) => (dark < 1 ? [by.distanceTo(swings[i]?.by ?? by)] : []));
        // The bobsleds whip round one hairpin inside the mountain, just as it gets dark
        const [jolt, swing] = key === 'matterhorn' ? [0.0095, 0.1] : [0.006, 0.075];
        expect(Math.max(...jolts)).toBeLessThan(jolt);
        expect(
            Math.max(...swings.map(({ by, dark }) => (dark < 1 ? by.length() : 0))),
        ).toBeLessThan(swing);
    });

    it.each(keys)('never jumps on %s while anything can be seen', (key) => {
        const poses = posesOf(key);
        poses.slice(1).forEach(({ eye, dark }, i) => {
            const last = poses[i] ?? { eye, dark };
            if (Math.min(dark, last.dark) < 1) expect(eye.distanceTo(last.eye)).toBeLessThan(0.06);
        });
    });

    it('sits inside the tubes of the Incredicoaster and not in their roofs', () => {
        const curve = evenPace(pierCoasters(RESORT).pier);
        const length = curve.getLength();
        const path = ridePath('incredicoaster', RESORT);
        for (const tube of TUBES) {
            const [start, end] = tubeSpan(curve, tube);
            for (let along = start; along < end; along += 0.05) {
                const share = along / length;
                const ahead = curve.getTangentAt(share);
                const side = new Vector3(ahead.z, 0, -ahead.x).normalize();
                const middle = curve
                    .getPointAt(share)
                    .addScaledVector(new Vector3().crossVectors(ahead, side), 0.09);
                const off = path.poseAt(along / 2.4, freshPose()).eye.sub(middle);
                off.addScaledVector(ahead, -off.dot(ahead));
                expect(off.length(), tube.name).toBeLessThan(0.17);
            }
        }
    });

    it('hangs upside down at the top of the loop', () => {
        expect(Math.min(...posesOf('incredicoaster', 90).map(({ up }) => up.y))).toBeLessThan(-0.9);
    });

    it('is dark inside Big Thunder Mountain and nowhere far from its tunnels', () => {
        const poses = posesOf('thunder', 60);
        expect(
            poses.some(({ eye, dark, room }) => eye.y < 0.05 && dark < 1 && room === undefined),
        ).toBe(false);
        const seen = poses.filter(({ dark }) => dark === 0).length / poses.length;
        expect(seen).toBeGreaterThan(0.5);
        for (const [x, z] of tunnelEnds()) {
            const near = poses.filter(({ eye }) => Math.hypot(eye.x - x, eye.z - z) < 0.15);
            expect(near.some(({ dark, room }) => dark > 0.95 || room !== undefined)).toBe(true);
        }
    });

    it('shows every station that the railroad stops at', () => {
        const poses = posesOf('railroad', 4 * CYCLE);
        const waiting = poses.filter(
            ({ eye }, i) => i > 0 && poses[i - 1]?.eye.distanceTo(eye) === 0,
        );
        expect(waiting.length * FRAME).toBeGreaterThan(40);
        expect(Math.max(...waiting.map(({ dark }) => dark))).toBeLessThan(0.1);
        const hidden = poses.filter(({ dark }) => dark > 0.5).length / poses.length;
        expect(hidden).toBeLessThan(0.12);
    });

    it('starts from the cards of rides that are in the park', () => {
        for (const [key, { ride }] of rideAlongs()) {
            if (!ride) continue;
            expect(RIDES.some(({ id }) => id === ride)).toBe(true);
            expect(rideAlongOf(ride)).toBe(key);
        }
        expect(rideAlongOf(undefined)).toBeUndefined();
    });

    it('ends when the controls come back', () => {
        const state = { ...freshState(0), ...board(freshState(0), 'monorail') };
        expect(aboard(state)).toBe('monorail');
        expect(aboard({ ...state, bare: false })).toBeUndefined();
    });
});
