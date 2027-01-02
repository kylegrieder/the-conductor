import { InstancedMesh, Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';

import type { RideLook } from '../shared/park-now';
import { columnScale, columnShape, createColumns } from '../page/scene/columns';
import { createUniforms } from '../page/scene/materials';
import { landColour } from '../page/scene/zones';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

const LAND = 'Fantasyland';

describe('columnShape', () => {
    it('grows with the wait', () => {
        const height = (minutes: number) =>
            columnShape({ id: 'a', kind: 'wait', minutes }, LAND)?.height;
        expect(height(60)).toBeCloseTo(6.65);
        expect(height(0)).toBeCloseTo(0.35);
    });

    it('shows a ride that is down as a short red column', () => {
        const shape = columnShape({ id: 'a', kind: 'down' }, LAND);
        expect(shape).toMatchObject({ height: 1, colour: '#ff2413', hollow: false });
    });

    it('shows an open ride with no wait as a short hollow column', () => {
        const shape = columnShape({ id: 'a', kind: 'open' }, LAND);
        expect(shape).toMatchObject({ height: 0.6, colour: '#ff5f8c', hollow: true });
    });

    it('stripes a forecast, so it never looks measured', () => {
        const shape = columnShape({ id: 'a', kind: 'forecast', minutes: 60 }, LAND);
        expect(shape).toMatchObject({ hollow: true, striped: true });
        expect(shape?.height).toBeCloseTo(6.65);
        expect(columnShape({ id: 'a', kind: 'no-forecast' }, LAND)).toBeNull();
    });

    it('shows nothing for closed or unknown rides', () => {
        expect(columnShape({ id: 'a', kind: 'closed' }, LAND)).toBeNull();
        expect(columnShape({ id: 'a', kind: 'unknown' }, LAND)).toBeNull();
    });

    it('has a colour for every land', () => {
        expect(RIDES.filter(({ land }) => !landColour(land))).toEqual([]);
    });
});

describe('createColumns', () => {
    const [ride] = RESORT.rides;
    const id = ride?.id ?? '';
    const waiting = (minutes: number): RideLook[] => [{ id, kind: 'wait', minutes }];

    it('sinks every column while the towers are hidden, and raises them again', () => {
        const columns = createColumns(RESORT, createUniforms(), true);
        columns.show(waiting(40));
        columns.move(1);
        const tall = columns.topOf(id);
        expect(tall).toBeGreaterThan(4);
        columns.setShown(undefined);
        columns.move(1);
        expect(columns.topOf(id)).toBe(0);
        columns.show(waiting(60));
        columns.move(1);
        expect(columns.topOf(id)).toBe(0);
        columns.setShown('rides');
        columns.move(1);
        expect(columns.topOf(id)).toBeGreaterThan(tall);
    });

    it('tells the graphics chip which columns to stripe', () => {
        const columns = createColumns(RESORT, createUniforms(), false);
        const [outer] = columns.object.children;
        const style = () =>
            outer instanceof InstancedMesh ? outer.geometry.getAttribute('hollow').getX(0) : NaN;
        columns.show([{ id, kind: 'forecast', minutes: 30 }]);
        expect(style()).toBe(2);
        columns.show([{ id, kind: 'open' }]);
        expect(style()).toBe(1);
        columns.show(waiting(30));
        expect(style()).toBe(0);
    });

    it('eases to a new wait in about half a second', () => {
        const columns = createColumns(RESORT, createUniforms(), false);
        columns.show(waiting(60));
        columns.move(0.05);
        expect(columns.topOf(id)).toBeGreaterThan(0);
        expect(columns.topOf(id)).toBeLessThan(4);
        for (let i = 0; i < 12; i++) columns.move(0.05);
        expect(columns.topOf(id)).toBeGreaterThan(6.3);
    });

    it('changes at once with reduced motion', () => {
        const columns = createColumns(RESORT, createUniforms(), true);
        columns.show(waiting(60));
        columns.move(0);
        expect(columns.topOf(id)).toBeCloseTo(6.65);
    });

    it('starts from the top of whatever stands there', () => {
        const columns = createColumns(RESORT, createUniforms(), true, new Map([[id, 5]]));
        columns.show(waiting(60));
        columns.move(0);
        expect(columns.topOf(id)).toBeCloseTo(11.65);
    });

    it('keeps a hollow column hollow while it shrinks away', () => {
        const columns = createColumns(RESORT, createUniforms(), false);
        columns.show([{ id, kind: 'open' }]);
        for (let i = 0; i < 40; i++) columns.move(0.05);
        columns.show([{ id, kind: 'closed' }]);
        columns.move(0.05);
        expect(columns.topOf(id)).toBeGreaterThan(0.1);
        const [, core] = columns.object.children;
        const matrix = new Matrix4();
        if (core instanceof InstancedMesh) core.getMatrixAt(0, matrix);
        expect(core).toBeInstanceOf(InstancedMesh);
        expect(matrix.elements[0]).toBe(0);
    });

    it('trades the rides for one tower for each land from further away', () => {
        const columns = createColumns(RESORT, createUniforms(), true);
        columns.show([...waiting(60), { id: 'Fantasyland', kind: 'wait', minutes: 20 }]);
        columns.setShown('lands');
        columns.move(0);
        expect(columns.topOf(id)).toBe(0);
        expect(columns.topOf('Fantasyland')).toBeCloseTo(2.45);
        columns.setShown('rides');
        columns.move(0);
        expect(columns.topOf(id)).toBeCloseTo(6.65);
        expect(columns.topOf('Fantasyland')).toBe(0);
    });

    it('grows and shrinks with the distance, so towers stay about as big on the screen', () => {
        const columns = createColumns(RESORT, createUniforms(), true);
        columns.show(waiting(60));
        columns.move(0, 1, 2);
        expect(columns.topOf(id)).toBeCloseTo(13.3);
        const onScreen = (distance: number) => columnScale(distance) / distance;
        for (const distance of [15, 36, 75, 237])
            expect(onScreen(distance) / onScreen(34), `${distance}`).toBeGreaterThan(0.7);
        expect(onScreen(15) / onScreen(34)).toBeLessThan(1.2);
    });

    it('takes the column away when the wait is no longer known', () => {
        const columns = createColumns(RESORT, createUniforms(), true);
        columns.show(waiting(60));
        columns.move(0);
        columns.show([]);
        columns.move(0);
        expect(columns.topOf(id)).toBe(0);
    });
});
