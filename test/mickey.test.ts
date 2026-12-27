import { describe, expect, it } from 'vitest';

import { conduct, idle, type Act } from '../page/scene/mickey/acts';
import { SHEET } from '../page/scene/mickey/drawing';
import { mickeyParts } from '../page/scene/mickey/figure';
import { headStrokes } from '../page/scene/mickey/head';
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

    it('moves smoothly for as long as an act lasts', () => {
        for (const act of ACTS) {
            // Without the half second in which he moves into it
            const poses = perform([act], 6).slice(30).map(jointsOf);
            for (const j of poses[0]?.keys() ?? []) {
                const leaps = poses
                    .slice(1)
                    .map((joints, i) => apart(joints[j] ?? still, poses[i]?.[j] ?? still));
                // Judged against its own pace, because a hand that rests should not jump at all
                const usual = leaps.toSorted((x, y) => x - y)[Math.floor(leaps.length * 0.95)];
                expect(Math.max(...leaps), `${act} ${j}`).toBeLessThan((usual ?? 0) * 2 + 1);
            }
        }
    });

    it('never flips the light in his eyes from one side to the other', () => {
        const cutAt = (x: number) => {
            const { path } = headStrokes({ ...idle(0), lids: 0, look: [x, 0] })[5] ?? { path: '' };
            const [from = 0, , to = 0] = path.match(/-?[\d.]+/g)?.map(Number) ?? [];
            return to - from;
        };
        for (let x = -0.6; x < 0.6; x += 0.01)
            expect(Math.abs(cutAt(x + 0.01) - cutAt(x)), x.toFixed(2)).toBeLessThan(2);
    });

    it('stays on his sheet, baton and all', () => {
        for (const pose of ACTS.flatMap((act) => perform([act], 20, 90))) {
            const stick = mickeyParts(pose)[3]!;
            for (const end of [-20, 74]) {
                const x = 20 + stick.at[0] + end * Math.cos(stick.angle);
                const y = stick.at[1] + end * Math.sin(stick.angle);
                expect(x).toBeLessThan(SHEET.width - 5);
                expect(y).toBeGreaterThan(5);
            }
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

it('throws the baton twice around its centre and catches it at the release point', () => {
    const toss = (frame: number) => conduct(frame / 24, frame / 12);
    const centre = (frame: number) => {
        const { at, angle } = mickeyParts(toss(frame))[3]!;
        return [at[0] + 27 * Math.cos(angle), at[1] + 27 * Math.sin(angle)] as const;
    };
    expect(centre(18)).toEqual(centre(40));
    expect(toss(18).far.grip).toBe('fist');
    expect(toss(29).far.grip).toBe('open');
    expect(toss(40).far.grip).toBe('fist');
    expect(centre(29)[1]).toBeCloseTo(centre(18)[1] - 82);
    for (let frame = 19; frame < 40; frame++) {
        expect(centre(frame)[0]).toBeCloseTo(centre(18)[0]);
        expect(centre(frame)[1]).toBeCloseTo(centre(58 - frame)[1]);
        expect(toss(frame).spin).toBeCloseTo((frame - 18) / 11);
    }
});

it('finishes an airborne spin before changing acts', () => {
    const actor = createPerformer();
    let pose = idle(0);
    for (let i = 0; i < 29; i++)
        pose = actor.move(1 / 24, { act: 'conduct', average: 20, calm: false });
    expect(pose.spin).toBeCloseTo(1);
    for (let i = 0; i < 10; i++) {
        const next = actor.move(1 / 24, { act: 'greet', average: 20, calm: false });
        expect(next.spin).toBeGreaterThan(pose.spin!);
        pose = next;
    }
    for (let i = 0; i < 16; i++)
        pose = actor.move(1 / 24, { act: 'greet', average: 20, calm: false });
    expect(pose.spin).toBeUndefined();
    expect(pose.turn).toBe(1);
});
