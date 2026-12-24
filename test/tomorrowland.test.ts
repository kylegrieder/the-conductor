import { Box3, Color, InstancedMesh, Raycaster, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import type { PropKind, ResortMap } from '../page/map/types';
import { createAstroRockets } from '../page/scene/astro-orbitor';
import { matterhornGeometry } from '../page/scene/matterhorn';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { contains, points, ring, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { createProps } from '../page/scene/props';
import { addSpaceMountain } from '../page/scene/space-mountain';
import { createTomorrowland } from '../page/scene/tomorrowland';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
const land = createTomorrowland(RESORT, uniforms);
land.updateMatrixWorld(true);

const hits = (model: Object3D, at: Vector3, towards: Vector3, reach: number) =>
    new Raycaster(at, towards.normalize(), 0, reach).intersectObject(model, true);
const topAt = (model: Object3D, x: number, z: number) =>
    hits(model, new Vector3(x, 9, z), new Vector3(0, -1, 0), 9)[0]?.point.y ?? 0;
const blocksAt = (x: number, z: number): ResortMap['buildings'] =>
    RESORT.buildings.filter(({ outline }) => contains(ring(outline), x, z));
const only = (kind: PropKind) => {
    const [prop, ...rest] = RESORT.props.filter((known) => known.kind === kind);
    if (!prop || rest.length > 0) throw new Error(`Expected one ${kind}`);
    return prop;
};

describe('the Matterhorn', () => {
    const geometry = matterhornGeometry();
    const position = geometry.getAttribute('position');
    const colour = geometry.getAttribute('color');
    const { min, max } = new Box3().setFromBufferAttribute(position as never);
    const white = (from: number, to: number) => {
        const shades = Array.from({ length: position.count }, (_, i) => i)
            .filter((i) => position.getY(i) >= from * max.y && position.getY(i) < to * max.y)
            .map((i) => colour.getY(i));
        return shades.filter((shade) => shade > 0.7).length / shades.length;
    };

    it('is as tall as life and a little wider than it is tall', () => {
        // The real one is 45 m high, drawn a quarter taller like everything else.
        expect(max.y).toBeGreaterThan(5.2);
        expect(max.y).toBeLessThan(6.2);
        expect(max.z - min.z).toBeGreaterThan(max.y * 1.1);
    });

    it('is bare rock low down, patchy half way and snowy at the top', () => {
        expect(white(0, 0.25)).toBeLessThan(0.02);
        expect(white(0.4, 0.65)).toBeGreaterThan(0.1);
        expect(white(0.4, 0.65)).toBeLessThan(0.6);
        expect(white(0.8, 1.01)).toBeGreaterThan(0.6);
    });

    it('has its summit west of the middle, as seen from Tomorrowland', () => {
        let highest = 0;
        for (let i = 0; i < position.count; i++) {
            if (position.getY(i) > position.getY(highest)) highest = i;
        }
        expect(position.getX(highest)).toBeLessThan((min.x + max.x) / 2 - 0.2);
    });
});

describe('Space Mountain', () => {
    const pieces = createPieces();
    addSpaceMountain(pieces.group(0, 0), 3.3);
    const cone = pieces.build(uniforms);

    it('is a wide, shallow cone under a flat crown and thin spires', () => {
        const { max } = new Box3().setFromObject(cone);
        expect(max.y).toBeGreaterThan(4);
        expect(max.y).toBeLessThan(4.8);
        expect(topAt(cone, 3, 0.4)).toBeLessThan(1.8);
        expect(topAt(cone, 0.6, 0.1)).toBeCloseTo(topAt(cone, 0.1, 0.6), 1);
    });

    it('stands on the mapped building it shares with the Magic Eye Theater', () => {
        expect(blocksAt(16, -25).some(({ style }) => style === 'spaceport')).toBe(true);
    });
});

describe('the PeopleMover’s old track', () => {
    it('runs over the entrance, high enough to walk under', () => {
        for (const x of [10, 12, 14]) {
            const top = topAt(land, x, -33.35);
            expect(top).toBeGreaterThan(0.6);
            expect(top).toBeLessThan(0.9);
        }
        const below = hits(land, new Vector3(8, 0.25, -33.7), new Vector3(1, 0, 0), 6);
        expect(below).toEqual([]);
    });

    it('is one of the map’s own lines, and carries on over Autopia', () => {
        const all = RESORT.peoplemover.flatMap((line) => points(line));
        expect(all.some(({ x, y }) => Math.hypot(x - 16, y + 54) < 1)).toBe(true);
        const longest = RESORT.peoplemover
            .flatMap(segments)
            .reduce((most, [from, to]) => Math.max(most, from.distanceTo(to)), 0);
        expect(longest).toBeLessThan(8);
    });
});

describe('Tomorrowland’s landmarks', () => {
    it.each(['astro', 'observatron', 'launchbay', 'autopia', 'trainstop', 'rocket'] as const)(
        'has one %s, with no mapped block in its place',
        (kind) => {
            const { x, z } = only(kind);
            expect(blocksAt(x, z)).toEqual([]);
        },
    );

    it('turns the Astro Orbitor’s rockets around its spire', () => {
        const { object, move } = createAstroRockets(uniforms);
        const spin = () => {
            object.updateMatrixWorld(true);
            return new Vector3(1, 0, 0).applyMatrix4(object.matrixWorld);
        };
        move(0);
        const before = spin();
        move(2);
        expect(spin().distanceTo(before)).toBeGreaterThan(0.2);
        expect(new Box3().setFromObject(object).min.y).toBeGreaterThan(0.1);
    });

    it('lifts the Observatron’s dishes above the track', () => {
        const props = createProps({ ...RESORT, props: [only('observatron')] }, uniforms);
        const { max } = new Box3().setFromObject(props);
        expect(max.y).toBeGreaterThan(2);
        expect(max.y).toBeLessThan(2.9);
    });

    it('hides the submarine ride under a rocky hill, not a white building', () => {
        expect(blocksAt(22, -44.6)).toEqual([]);
        const hill = RESORT.mesas.find(({ outline }) => contains(ring(outline), 22, -44.6));
        expect(hill?.kind).toBe('lagoon');
    });

    it('draws the way on to the submarine dock once, with the dock', () => {
        const ramps = RESORT.bridges.filter(({ outline }) =>
            points(outline).every(({ x, y }) => Math.hypot(x - 18.7, y + 40.5) < 0.5),
        );
        expect(ramps).toEqual([]);
    });

    it('floats its yellow submarines on the lagoon', () => {
        const lagoon = RESORT.water.find(({ outline }) => contains(ring(outline), 16.5, -42.5));
        if (!lagoon) throw new Error('The lagoon is missing');
        const yellow = new Color('#f2c414');
        const position = land.geometry.getAttribute('position');
        const colour = land.geometry.getAttribute('color');
        const hulls = Array.from({ length: position.count }, (_, i) => i).filter(
            (i) => Math.abs(colour.getX(i) - yellow.r) + Math.abs(colour.getZ(i) - yellow.b) < 0.01,
        );
        expect(hulls.length).toBeGreaterThan(100);
        const ashore = hulls.filter(
            (i) => !contains(ring(lagoon.outline), position.getX(i), position.getZ(i)),
        );
        expect(ashore).toEqual([]);
    });
});

describe('the monorail', () => {
    const { object, move } = createMonorail(RESORT, uniforms);
    move(0);
    object.updateMatrixWorld(true);

    it('runs a red, a blue and an orange train of five cars', () => {
        const bodies = object.getObjectByName('bodies');
        if (!(bodies instanceof InstancedMesh)) throw new Error('No monorail cars');
        const colours = Array.from({ length: bodies.count }, (_, i) => {
            const colour = new Color();
            bodies.getColorAt(i, colour);
            return colour.getHexString();
        });
        expect(colours).toHaveLength(15);
        expect(new Set(colours).size).toBe(3);
    });

    it('stops under a roof, with the beam running clear through the station', () => {
        const beam = segments(RESORT.monorail[0] ?? []).flatMap(([from, to]) =>
            [0, 0.25, 0.5, 0.75].map((share) => from.clone().lerp(to, share)),
        );
        const near = beam.filter(({ x, y }) => Math.hypot(x - 21.1, y + 41.2) < 1.6);
        expect(near.length).toBeGreaterThan(0);
        for (const { x, y } of near) {
            expect(topAt(land, x, y)).toBeGreaterThan(1.6);
            const onBeam = hits(land, new Vector3(x, 1.6, y), new Vector3(0, -1, 0), 0.4);
            expect(onBeam).toEqual([]);
        }
    });
});
