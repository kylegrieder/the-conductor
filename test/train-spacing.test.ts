import { InstancedMesh, Matrix4, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { roadCarBoxes } from '../page/scene/road-cars';
import { createTracks } from '../page/scene/tracks';
import { trolleyBoxes } from '../page/scene/trolley-line';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();

interface Place {
    readonly at: Vector3;
    readonly long: number;
}
function placesIn(mesh: InstancedMesh, count = mesh.count): readonly Place[] {
    const matrix = new Matrix4();
    return Array.from({ length: count }, (_, i) => {
        mesh.getMatrixAt(i, matrix);
        const long = new Vector3().setFromMatrixScale(matrix).z;
        return { at: new Vector3().setFromMatrixPosition(matrix), long };
    });
}
const meshesOf = ({ children }: Object3D) =>
    children.filter((child): child is InstancedMesh => child instanceof InstancedMesh);

describe('the cars of the monorail', () => {
    const { object, move } = createMonorail(RESORT, uniforms);
    const bodies = meshesOf(object).find(({ name }) => name === 'bodies');
    const [cars, gap] = [5, 0.74];

    it('keep close together all the way round', () => {
        const gaps = Array.from({ length: 400 }, (_, i) => i * 0.4).flatMap((seconds) => {
            move(seconds);
            const places = bodies ? placesIn(bodies) : [];
            return places.flatMap(({ at }, i) => {
                const next = places[i + 1];
                return next && (i + 1) % cars ? [at.distanceTo(next.at)] : [];
            });
        });
        expect(gaps.length).toBe(400 * 12);
        expect(Math.min(...gaps)).toBeGreaterThan(gap * 0.95);
        expect(Math.max(...gaps)).toBeLessThan(gap * 1.05);
    });
});

describe('the cars of the railroad and the coasters', () => {
    const { object, move } = createTracks(RESORT, uniforms);
    const trains = meshesOf(object).at(-1);
    const count = (trains?.count ?? 0) - trolleyBoxes().length - roadCarBoxes().length;

    it('neither bunch up nor drift apart', () => {
        const pairs = Array.from({ length: count - 1 }, (): number[] => []);
        for (let i = 0; i < 300; i++) {
            move(i * 1.9);
            const places = trains ? placesIn(trains, count) : [];
            pairs.forEach((gaps, car) => {
                const [here, next] = [places[car], places[car + 1]];
                if (here && next)
                    gaps.push(here.at.distanceTo(next.at) / ((here.long / 1.02) * 1.2));
            });
        }
        // The first car of the next train is usually far from the last car of this one
        const usual = (gaps: readonly number[]) => gaps.toSorted((a, b) => a - b)[150] ?? 0;
        const coupled = pairs.filter((gaps) => usual(gaps) < 1.5);
        const shares = coupled.flat();
        expect(count).toBeGreaterThan(25);
        expect(coupled.length).toBeGreaterThan(20);
        // Cars are measured straight across the hairpins of Goofy's Sky School
        expect(Math.min(...shares)).toBeGreaterThan(0.6);
        const railroad = pairs.slice(0, 6).flat();
        expect(Math.min(...railroad)).toBeGreaterThan(0.95);
        expect(Math.max(...shares)).toBeLessThan(1.1);
    });
});
