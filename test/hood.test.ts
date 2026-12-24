import { InstancedMesh, Mesh, MeshLambertMaterial, BoxGeometry, Scene } from 'three';
import { describe, expect, it } from 'vitest';

import { usedToday } from '../functions/src/guide/budget';
import { LIMITS } from '../functions/src/guide/limits';
import { hoodRows } from '../page/hood-rows';
import { createMeter } from '../page/scene/meter';
import { createXray } from '../page/scene/xray';
import { freshState } from '../page/store';
import { makeSnapshot, NOW } from './snapshot-fixture';

const figures = { fps: 59.6, draws: 71, triangles: 412_345, level: 'medium' } as const;
const state = { ...freshState(NOW), snapshot: makeSnapshot({ updatedAt: NOW - 3 * 60_000 }) };
const rows = (...args: Parameters<typeof hoodRows>) => Object.fromEntries(hoodRows(...args));

describe('the figures under the hood', () => {
    it('come from the renderer, the data and the guide', () => {
        expect(rows(state, figures, { open: true, usedToday: 0.042 }, false)).toMatchObject({
            'Frames a second': '60',
            'Draw calls a frame': '71',
            'Triangles in view': '412,345',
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
        const half = { ...spending, daySpent: LIMITS.siteDay / 2 };
        expect(usedToday(half, noon)).toBe(0.5);
        expect(usedToday(half, noon + 24 * 3_600_000)).toBe(0);
        expect(usedToday(undefined, noon)).toBe(0);
        expect(usedToday({ ...spending, daySpent: LIMITS.siteDay * 2 }, noon)).toBe(1);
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
