import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { heightAt, MALIBOOMER_RIDE, ORANGE_RIDE, STINGER } from '../page/2001/rides';
import { MALIBOOMER } from '../page/2001/solid';
import { TENANTS } from '../page/2001/tenants';
import { cycleAt } from '../page/scene/ride-cycle';
import { createUniforms } from '../page/scene/materials';
import { createWhirls, type Whirl } from '../page/scene/whirl';

const spotsOf = ({ parts, cycle }: Whirl, name: string, seconds: number, from = new Vector3()) => {
    const part = parts.find((each) => each.name === name);
    const beat = { ...cycleAt(cycle, seconds, { power: 0, turned: 0 }), seconds };
    return Array.from({ length: part?.count ?? 0 }, (_, i) => {
        const out = new Matrix4();
        part?.pose(out, i, beat);
        return from.clone().applyMatrix4(out);
    });
};
const times = Array.from({ length: 240 }, (_, i) => i / 2);

describe('Maliboomer', () => {
    it('shoots its seats up, lets them drop and brings them back down', () => {
        const heights = times.map(heightAt);
        expect(Math.min(...heights)).toBe(0);
        expect(Math.max(...heights)).toBeGreaterThan(0.9);
        expect(heightAt(0)).toBe(0);
    });

    it('moves without a jump', () => {
        for (let at = 0; at < 90; at += 0.02)
            expect(Math.abs(heightAt(at + 0.02) - heightAt(at))).toBeLessThan(0.03);
    });

    it('keeps every seat on its tower', () => {
        for (const at of times)
            for (const { y } of spotsOf(MALIBOOMER_RIDE, 'maliboomer seats', at)) {
                expect(y).toBeGreaterThan(0.1);
                expect(y).toBeLessThan(MALIBOOMER.height - 0.2);
            }
    });
});

describe('the rides of 2001 after closing', () => {
    it('stand still at the ground with nobody on them', () => {
        const whirls = createWhirls([ORANGE_RIDE, MALIBOOMER_RIDE], createUniforms());
        whirls.move(30);
        whirls.rest(true);
        const meshes: InstancedMesh[] = [];
        whirls.object.traverse((each) => each instanceof InstancedMesh && meshes.push(each));
        const poses = () =>
            meshes.map(({ name, instanceMatrix }) => [name, Array.from(instanceMatrix.array)]);
        const resting = poses();
        whirls.move(47);
        expect(poses()).toEqual(resting);
        for (const { name, instanceMatrix } of meshes) {
            if (name.endsWith('riders')) expect(instanceMatrix.array[0]).toBeCloseTo(0);
            if (name === 'maliboomer seats') expect(instanceMatrix.array[13 + 32]).toBeCloseTo(0.3);
        }
    });
});

describe('the Orange Stinger', () => {
    it('swings its bees round inside the peel', () => {
        const seat = new Vector3(0, -0.785, 0.05);
        for (const at of times)
            for (const { x, y, z } of spotsOf(ORANGE_RIDE, 'swings chairs', at, seat)) {
                expect(Math.hypot(x, y - STINGER.rise, z)).toBeLessThan(STINGER.reach - 0.04);
                expect(Math.hypot(x, z)).toBeGreaterThan(STINGER.core + 0.03);
            }
    });
});

describe('the signs of Downtown Disney in 2001', () => {
    it('name nobody who moved in later', () => {
        const words = TENANTS.map(({ words: each }) => each).join();
        expect(words).toContain('RAINFOREST CAFE');
        expect(words).not.toMatch(/SPLITSVILLE|BLACK TAP|EARL|PARKSIDE|TRADING POST/);
    });
});
