import { describe, expect, it } from 'vitest';

import type { Act } from '../page/scene/mickey/acts';
import { SHEET } from '../page/scene/mickey/drawing';
import { mickeyParts } from '../page/scene/mickey/figure';
import { beatsPerSecond, createPerformer } from '../page/scene/mickey/performer';
import type { Point, Pose } from '../page/scene/mickey/pose';

const FRAME = 1 / 60;
const ACTS: readonly Act[] = ['idle', 'dance', 'greet', 'conduct'];

function perform(acts: readonly Act[], seconds: number, average = 25, calm = false) {
    const performer = createPerformer();
    const frames = Math.round(seconds / FRAME);
    return acts.flatMap((act) =>
        Array.from({ length: frames }, () => performer.move(FRAME, { act, average, calm })),
    );
}
const jointsOf = ({ hips, neck, head, near, far, nearFoot, farFoot }: Pose): readonly Point[] => [
    hips,
    neck,
    head,
    near.at,
    far.at,
    nearFoot.at,
    farFoot.at,
];
const apart = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);
const still: Point = [0, 0];

describe('Mickey idling', () => {
    const minute = perform(['idle'], 60);

    it('keeps his arms down at either side of him', () => {
        for (const { hips, near, far } of minute) {
            expect(near.at[0]).toBeLessThan(hips[0] - 35);
            expect(far.at[0]).toBeGreaterThan(hips[0] + 35);
            expect(Math.min(near.at[1], far.at[1])).toBeGreaterThan(hips[1] - 20);
        }
    });

    it('stands on the same spot, breathing', () => {
        const [first] = minute;
        expect(new Set(minute.map(({ nearFoot }) => nearFoot.at.join())).size).toBe(1);
        const moved = minute.map(({ head }) => apart(head, first?.head ?? still));
        expect(Math.max(...moved)).toBeGreaterThan(3);
        expect(Math.max(...moved)).toBeLessThan(22);
    });

    it('blinks every few seconds', () => {
        const shut = minute.map(({ lids }) => lids > 0.7);
        const blinks = shut.filter((closed, i) => closed && !shut[i - 1]).length;
        expect(blinks).toBeGreaterThan(8);
        expect(blinks).toBeLessThan(26);
        expect(shut.filter(Boolean).length / shut.length).toBeLessThan(0.06);
    });
});

describe('Mickey performing', () => {
    it('never jumps, even from one act into another', () => {
        const order = ACTS.flatMap((from) => ACTS.flatMap((to) => [from, to]));
        // Changes land part way through each act, and some before the last has finished.
        const leaps = [1.37, 0.21].flatMap((seconds) => {
            const poses = perform(order, seconds).map(jointsOf);
            return poses.slice(1).map((joints, i) => {
                const before = poses[i] ?? joints;
                return Math.max(...joints.map((at, j) => apart(at, before[j] ?? at)));
            });
        });
        expect(Math.max(...leaps)).toBeLessThan(24);
    });

    it('stays on his sheet, baton and all', () => {
        for (const pose of ACTS.flatMap((act) => perform([act], 20, 90))) {
            const palm = pose.far.angle * Math.PI * 2;
            const points = pose.baton * Math.PI * 2;
            const tip: Point = [
                20 + pose.far.at[0] + Math.cos(palm) * 18 + Math.cos(points) * 74,
                pose.far.at[1] + Math.sin(palm) * 18 + Math.sin(points) * 74,
            ];
            expect(tip[0]).toBeLessThan(SHEET.width - 4);
            expect(tip[1]).toBeGreaterThan(4);
            expect(pose.near.at[0]).toBeGreaterThan(36);
            expect(pose.head[1]).toBeGreaterThan(112);
        }
    });

    it('beats time faster when the waits are longer', () => {
        expect(beatsPerSecond(60)).toBeGreaterThan(beatsPerSecond(10));
        const turns = (average: number) => {
            const ys = perform(['conduct'], 20, average).map(({ far }) => far.at[1]);
            return ys.filter((y, i) => y > (ys[i - 1] ?? y) && y >= (ys[i + 1] ?? y)).length;
        };
        expect(turns(60)).toBeGreaterThan(turns(5));
    });

    it('stands still for calm visitors', () => {
        expect(new Set(perform(ACTS, 1, 25, true)).size).toBe(1);
    });

    it('is drawn whole in every pose', () => {
        for (const pose of perform(ACTS, 2)) {
            const parts = mickeyParts(pose);
            expect(parts).toHaveLength(13);
            const drawn = parts.flatMap(({ strokes }) => strokes.map(({ path }) => path));
            expect(drawn.join()).not.toMatch(/NaN|Infinity|undefined/);
        }
    });
});
