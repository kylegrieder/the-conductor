import {
    InstancedMesh,
    Mesh,
    MeshLambertMaterial,
    BoxGeometry,
    DirectionalLight,
    Scene,
} from 'three';
import { describe, expect, it } from 'vitest';

import { usedToday } from '../functions/src/guide/budget';
import { LIMITS } from '../functions/src/guide/limits';
import { createLighting } from '../page/scene/lighting';
import { createUniforms } from '../page/scene/materials';
import { createPlanting } from '../page/scene/planting';
import { createGovernor } from '../page/scene/quality';
import { createRandom } from '../page/scene/random';
import { hoodRows } from '../page/hood-rows';
import { createMeter } from '../page/scene/meter';
import { createXray } from '../page/scene/xray';
import { freshState } from '../page/store';
import { RESORT } from './map-fixture';
import { makeSnapshot, NOW } from './snapshot-fixture';

const figures = { fps: 59.6, draws: 71, triangles: 412_345, level: 'medium' } as const;
const state = { ...freshState(NOW), snapshot: makeSnapshot({ updatedAt: NOW - 3 * 60_000 }) };
const rows = (...args: Parameters<typeof hoodRows>) => Object.fromEntries(hoodRows(...args));

describe('the site engineering figures', () => {
    it('come from the renderer, the data and the guide', () => {
        expect(rows(state, figures, { open: true, usedToday: 0.042 }, false)).toMatchObject({
            'Frames a second': '60',
            'Draw calls a frame': '71',
            'Triangles drawn': '412,345',
            'Detail level': 'Medium',
            'Age of the waits': '3 min',
            "Claude's budget used today": '4%',
        });
    });

    it('say so when there is nothing to show', () => {
        const empty = rows({ ...state, snapshot: undefined }, undefined, { open: false }, false);
        expect(empty).toMatchObject({
            'Frames a second': 'Measuring',
            'Age of the waits': 'No data yet',
        });
        expect(empty).not.toHaveProperty("Claude's budget used today");
    });

    it('do not call a still picture slow', () => {
        const calm = rows(state, { ...figures, fps: 1 }, { open: false }, true);
        expect(calm['Frames a second']).toBe('Only when something changes');
    });
});

describe('the frame meter', () => {
    it('reports twice a second, from the time the frames really took', () => {
        const meter = createMeter();
        const reports = Array.from({ length: 60 }, () => meter.add(20)).filter(
            (fps) => fps !== undefined,
        );
        expect(reports).toHaveLength(2);
        expect(reports[0]).toBeCloseTo(50);
    });
});

describe('the share of the budget used', () => {
    const spending = { month: '2026-12', monthSpent: 0, day: '2026-12-23', open: {} };
    const noon = Date.parse('2026-12-23T20:00:00Z');

    it('counts today only, and never passes the whole', () => {
        const most = LIMITS.siteDay - LIMITS.reserved;
        const half = { ...spending, daySpent: most / 2 };
        expect(usedToday(half, noon)).toBe(0.5);
        expect(usedToday(half, noon + 24 * 3_600_000)).toBe(0);
        expect(usedToday(undefined, noon)).toBe(0);
        expect(usedToday({ ...half, daySpent: most }, noon)).toBe(1);
        expect(usedToday({ ...half, monthSpent: LIMITS.siteMonth }, noon)).toBe(1);
        expect(usedToday({ ...spending, daySpent: LIMITS.siteDay * 2 }, noon)).toBe(1);
    });
});

describe('the real park as a wireframe', () => {
    const uniforms = createUniforms();
    const scene = new Scene();
    const lighting = createLighting(scene, uniforms);
    const planting = createPlanting(RESORT, uniforms, createRandom(1));
    scene.add(planting.object);
    const xray = createXray(scene);
    const visible = () => {
        const shown: string[] = [];
        scene.traverse((object) => {
            if (!(object instanceof Mesh) || !object.visible) return;
            shown.push([object.material].flat()[0]?.name ?? '');
        });
        return shown;
    };

    it('hides the trees and the sky', () => {
        expect(visible()).toEqual(expect.arrayContaining(['plant', 'sky']));
        xray.set(true);
        expect(visible()).toEqual([]);
        xray.set(false);
    });

    it('leaves the shadows alone, then draws them afresh', () => {
        const sun = scene.children.find((child) => child instanceof DirectionalLight);
        if (!(sun instanceof DirectionalLight)) throw new Error('No sun');
        const { shadow } = sun;
        const redrawn = (at: number) => {
            shadow.needsUpdate = false;
            lighting.update(at, { cloud: 0, rain: 0 }, 1, false);
            return shadow.needsUpdate;
        };
        lighting.setShadows(false);
        expect(redrawn(NOW)).toBe(false);
        lighting.setShadows(true);
        expect(shadow.needsUpdate).toBe(true);
        expect(redrawn(NOW + 3_600_000)).toBe(true);
    });
});

describe('the detail level while the lines are showing', () => {
    it('still times the screen, but is not lowered by slow lines', () => {
        const governor = createGovernor('high', false);
        governor.pause(true);
        for (let i = 0; i < 12; i++) governor.frame(16);
        expect(governor.timing()).toBe(false);
        for (let i = 0; i < 600; i++) governor.frame(60);
        expect(governor.level()).toBe('high');
        governor.pause(false);
        for (let i = 0; i < 600; i++) governor.frame(60);
        expect(governor.level()).not.toBe('high');
    });
});

describe('the wireframe', () => {
    it('draws the real shapes as lines, and puts everything back', () => {
        const named = (name: string) => Object.assign(new MeshLambertMaterial(), { name });
        const wall = new Mesh(new BoxGeometry(), named('wall'));
        const trees = new InstancedMesh(new BoxGeometry(), named('plant'), 2);
        const scene = new Scene().add(wall, trees);
        const before = wall.material;
        const xray = createXray(scene);
        xray.set(true);
        expect(wall.material).toMatchObject({ wireframe: true });
        expect(trees.visible).toBe(false);
        xray.set(true);
        xray.set(false);
        expect(wall.material).toBe(before);
        expect(trees.visible).toBe(true);
        expect(scene.background).toBeNull();
    });
});
