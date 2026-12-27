import { InstancedMesh, Matrix4, Mesh, Quaternion, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { addMonstro, createMonstroLife, MONSTRO_FOOTPRINT } from '../page/scene/monstro';
import { contains, ring, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { boatPlace, FLEETS, INDOORS } from '../page/scene/ride-boats';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
const pieces = createPieces();
addMonstro(pieces);
const whale: Mesh = pieces.build(uniforms);
whale.updateMatrixWorld();

const story = FLEETS.find(({ name }) => name === 'story boats');
if (!story) throw new Error('No boats in Storybook Land');
const rest = { at: new Vector3(), rotation: new Quaternion() };

// Every moment of one boat's trip in which it is close to the whale.
const passing = Array.from({ length: 2640 }, (_, i) => {
    boatPlace(story, 0, i / 10, rest);
    return { at: rest.at.clone(), ahead: new Vector3(0, 0, 1).applyQuaternion(rest.rotation) };
}).filter(({ at }) => Math.hypot(at.x - 4.35, at.z + 50.55) < 0.9);
const hits = (from: Vector3, way: Vector3, far: number) =>
    new Raycaster(from, way, 0, far).intersectObject(whale).length;

describe('Monstro', () => {
    it('lets the boats and their guests between his jaws', () => {
        const struck = passing
            .filter(({ at }) => !INDOORS(at.x, at.z))
            .filter(({ at, ahead }) => {
                const side = new Vector3(ahead.z, 0, -ahead.x);
                return [-0.1, 0, 0.1].some((across) =>
                    [0.06, 0.13, 0.2].some((up) => {
                        const from = at.clone().addScaledVector(side, across).setY(up);
                        return hits(from, ahead, 0.02) > 0;
                    }),
                );
            });
        expect(passing.length).toBeGreaterThan(20);
        expect(struck).toEqual([]);
    });

    it('swallows them before they go out of sight', () => {
        const first = passing.find(({ at }) => INDOORS(at.x, at.z));
        if (!first) throw new Error('No boat goes in');
        expect(hits(first.at.clone().setY(0.1), new Vector3(0, 1, 0), 1)).toBeGreaterThan(0);
    });

    it('keeps off the paths and stands beside the landing', () => {
        const body = ring(MONSTRO_FOOTPRINT);
        const walked = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [0, 0.25, 0.5, 0.75, 1].map((t) => a.clone().lerp(b, t)))
            .filter(({ x, y }) => contains(body, x, y));
        expect(walked).toEqual([]);
        expect(contains(body, 4.05, -49.98)).toBe(false);
    });

    const life = createMonstroLife(uniforms);
    const part = (name: string): InstancedMesh => {
        const mesh = life.object.getObjectByName(name);
        if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${name}`);
        return mesh;
    };
    const heights = (mesh: InstancedMesh) =>
        Array.from({ length: mesh.count }, (_, i) => {
            const matrix = new Matrix4();
            mesh.getMatrixAt(i, matrix);
            return new Vector3().setFromMatrixScale(matrix).y;
        });
    const over = (name: string) =>
        Array.from({ length: 600 }, (_, i) => {
            life.move(i / 10);
            return Math.max(...heights(part(name)));
        });

    it('closes his eyes now and then', () => {
        const lids = over('lids');
        const [open, shut] = [Math.min(...lids), Math.max(...lids)];
        expect(open).toBeLessThan(shut * 0.4);
        const closed = lids.filter((lid) => lid > shut * 0.9).length / lids.length;
        expect(closed).toBeGreaterThan(0.01);
        expect(closed).toBeLessThan(0.35);
    });

    it('keeps every puff of steam at a real place', () => {
        const spout = part('spout');
        const lost = Array.from({ length: 200 }, (_, i) => i / 10).filter((seconds) => {
            life.move(seconds);
            return !spout.instanceMatrix.array.every(Number.isFinite);
        });
        expect(lost).toEqual([]);
    });

    it('blows steam from time to time, and not all the time', () => {
        const blowing = over('spout').filter((size) => size > 0.001).length / 600;
        expect(blowing).toBeGreaterThan(0.1);
        expect(blowing).toBeLessThan(0.5);
    });
});
