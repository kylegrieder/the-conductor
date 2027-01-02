import { Box3, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { PROP_KINDS, type PropKind, type ResortMap } from '../page/map/types';
import { HEIGHT_SCALE } from '../page/scene/building-mesh';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { createProps } from '../page/scene/props';
import { RESORT } from './map-fixture';

type Prop = ResortMap['props'][number];
const KINDS = PROP_KINDS;
const build = (prop: Partial<Prop>): Mesh =>
    createProps(
        { ...RESORT, props: [{ kind: 'falcon', x: 0, z: 0, turn: 0, base: 0, ...prop }] },
        createUniforms(),
    );

describe('createProps', () => {
    it.each(KINDS)('stands a %s on its base', (kind) => {
        const box = new Box3().setFromObject(build({ kind, x: 5, z: -7, base: 2 }));
        expect(box.min.y).toBeGreaterThanOrEqual(2 * HEIGHT_SCALE - 0.01);
        expect(box.min.y).toBeLessThan(2 * HEIGHT_SCALE + 0.3);
        const middle = box.getCenter(new Vector3());
        expect(Math.hypot(middle.x - 5, middle.z + 7)).toBeLessThan(1);
        expect(box.getSize(new Vector3()).length()).toBeLessThan(14);
    });

    it('turns the falcon so its prongs lead', () => {
        const ahead = new Box3().setFromObject(build({ turn: 0 }));
        expect(ahead.max.z).toBeGreaterThan(-ahead.min.z + 0.3);
        const east = new Box3().setFromObject(build({ turn: Math.PI / 2 }));
        expect(east.max.x).toBeGreaterThan(-east.min.x + 0.3);
    });
});

describe('the resort', () => {
    it('has all five Cozy Cones and the other buildings people know', () => {
        const count = (kind: PropKind) => RESORT.props.filter((prop) => prop.kind === kind).length;
        expect(count('cone')).toBe(5);
        for (const kind of ['carthay', 'mansion', 'carrousel', 'smallworld', 'station'] as const) {
            expect(count(kind)).toBe(1);
        }
    });

    it('points the plane at Grizzly Peak the way it is mapped', () => {
        const plane = RESORT.props.find(({ kind }) => kind === 'plane');
        expect(plane?.turn).toBeCloseTo(1.07);
    });

    it('stands the boats on the ground, and the Observatron with its own platform', () => {
        const bases = (kind: PropKind) =>
            RESORT.props.filter((prop) => prop.kind === kind).map(({ base }) => base);
        expect(bases('boat')).toEqual([0]);
        expect(bases('observatron')).toEqual([0]);
    });

    it('stands everything on the ground except what stands on a roof or a bank', () => {
        const raised = RESORT.props.filter(({ base }) => base > 0).map(({ kind }) => kind);
        expect(raised.sort()).toEqual(['station']);
    });

    it('leaves no mapped block around the small world clock or the hub of the swings', () => {
        const hubs = RESORT.props.filter(({ kind }) => kind === 'smallworld' || kind === 'swings');
        const blocked = hubs.filter(({ x, z }) =>
            RESORT.buildings.some(({ outline }) => contains(ring(outline), x, z)),
        );
        expect(blocked).toEqual([]);
    });

    it('keeps the porch and front wall of the Haunted Mansion in front of its ride building', () => {
        const mansion = RESORT.props.find(({ kind }) => kind === 'mansion');
        if (!mansion) throw new Error('No mansion on the map');
        const { x, z, turn } = mansion;
        const front = [0.58, 0.76].flatMap((ahead) =>
            [-0.65, -0.3, 0, 0.3, 0.65].map((across) => ({
                x: x + Math.sin(turn) * ahead + Math.cos(turn) * across,
                z: z + Math.cos(turn) * ahead - Math.sin(turn) * across,
            })),
        );
        const buried = front.filter((spot) =>
            RESORT.buildings.some(({ outline }) => contains(ring(outline), spot.x, spot.z)),
        );
        expect(buried).toEqual([]);
    });

    it('turns the nose of Kylo Ren’s ship to the court west of it', () => {
        const ship = RESORT.props.find(({ kind }) => kind === 'echelon');
        expect(Math.sin(ship?.turn ?? 0)).toBeCloseTo(-1, 1);
    });

    it('has the ships of Galaxy’s Edge, with no building in their place', () => {
        const ships = RESORT.props.filter(({ kind }) =>
            ['falcon', 'xwing', 'orangexwing', 'echelon'].includes(kind),
        );
        expect(ships.map(({ kind }) => kind).sort()).toEqual([
            'echelon',
            'falcon',
            'orangexwing',
            'xwing',
        ]);
        const covered = ships.filter(({ x, z }) =>
            RESORT.buildings.some(({ outline }) => contains(ring(outline), x, z)),
        );
        expect(covered).toEqual([]);
    });
});
