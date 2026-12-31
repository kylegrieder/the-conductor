import { InstancedMesh, Matrix4, Points, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDE_ALONGS } from '../page/ride-alongs';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createTracks } from '../page/scene/tracks';
import type { RideLook } from '../shared/park-now';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
uniforms.night.value = 1;
const tracks = createTracks(RESORT, uniforms);
const landmarks = createLandmarks(RESORT, uniforms);

const looksOf = (kind: 'down' | 'closed' | 'open', ...names: string[]): readonly RideLook[] =>
    RIDES.map(({ id, name }) => ({ id, kind: names.includes(name) ? kind : 'open' }));

// Where everything that can move is, by the spot at which it is drawn.
function spots(object: Object3D): readonly Vector3[] {
    const found: Vector3[] = [];
    const place = new Matrix4();
    object.updateMatrixWorld(true);
    object.traverse((each) => {
        if (each instanceof InstancedMesh) {
            for (let i = 0; i < each.count; i++) {
                each.getMatrixAt(i, place);
                const shown = new Vector3().setFromMatrixScale(place).x > 0;
                place.premultiply(each.matrixWorld);
                found.push(new Vector3().setFromMatrixPosition(place).setY(shown ? 1 : -1));
            }
        } else if (each instanceof Points) {
            const at = each.geometry.getAttribute('position');
            for (let i = 0; i < at.count; i++)
                found.push(new Vector3(at.getX(i), at.getY(i) > -1 ? 1 : -1, at.getZ(i)));
        } else {
            found.push(new Vector3(each.rotation.y, 1, each.rotation.z).add(each.position));
        }
    });
    return found;
}

function movers({ object, move }: Pick<typeof tracks, 'object' | 'move'>): readonly boolean[] {
    move(100);
    const before = spots(object);
    move(103.3);
    return spots(object).map((at, i) => at.distanceTo(before[i] ?? at) > 1e-6);
}
const countOf = (moving: readonly boolean[]) => moving.filter(Boolean).length;

const ON_TRACKS = [
    'Incredicoaster',
    'Radiator Springs Racers',
    'Big Thunder Mountain',
    'Gadgetcoaster',
    'Autopia',
    'Casey Jr. Circus Train',
    'Disneyland Monorail',
    'Disneyland Railroad',
    "Goofy's Sky School",
];

describe('a ride that is not running', () => {
    it.each(ON_TRACKS)('stops the vehicles of %s and no others', (name) => {
        tracks.show(looksOf('open'));
        const all = movers(tracks);
        tracks.show(looksOf('down', name));
        const others = movers(tracks);
        expect(countOf(others)).toBeLessThan(countOf(all));
        tracks.show(looksOf('down', ...ON_TRACKS.filter((each) => each !== name)));
        const own = movers(tracks);
        expect(own.some((moves, i) => moves && others[i] && !isTrolleyOrTram(i))).toBe(false);
        tracks.show(looksOf('open'));
        expect(countOf(movers(tracks))).toBe(countOf(all));
    });

    it.each(['Pixar Pal-A-Round', 'Astro Orbitor'])('stops %s', (name) => {
        landmarks.show(looksOf('open'));
        const all = countOf(movers(landmarks));
        landmarks.show(looksOf('closed', name));
        expect(countOf(movers(landmarks))).toBeLessThan(all);
        landmarks.show(looksOf('open'));
        expect(countOf(movers(landmarks))).toBe(all);
    });

    it.each([
        ['Incredicoaster', -14.05, 50.02, 6],
        ['Gadgetcoaster', -4.57, -67.89, 6],
        ['Big Thunder Mountain', -12.55, -40.07, 6],
        ['Casey Jr. Circus Train', -0.6, -52.3, 7],
        ['Autopia', 27.1, -39.6, 9],
        ['Disneyland Monorail', 21.1, -41.24, 5],
        ['Disneyland Monorail', -51.6, -3.7, 5],
    ])('leaves vehicles of %s at its station by %f, %f', (name, x, z, least) => {
        tracks.show(looksOf('down', name));
        tracks.move(140);
        const near = spots(tracks.object).filter(
            (at) => at.y > 0 && Math.hypot(at.x - x, at.z - z) < 3,
        );
        expect(near.length).toBeGreaterThanOrEqual(least);
    });

    it('leaves none of the racers out on their roads', () => {
        const onRoad = () =>
            spots(tracks.object).filter(
                ({ x, y, z }) => y > 0 && x > -7.5 && x < 10.5 && z > 43 && z < 53.5,
            ).length;
        tracks.show(looksOf('open'));
        tracks.move(60);
        const running = onRoad();
        tracks.show(looksOf('down', 'Radiator Springs Racers'));
        tracks.move(61);
        // Ten racers and four sightseers, of five boxes and three lights each
        expect(running - onRoad()).toBe(14 * 8);
    });

    it('goes on for someone who rides along, and stops when they get off', () => {
        for (const [key, { name }] of Object.entries(RIDE_ALONGS)) {
            const ride = RIDES.find(({ id }) => id === RIDE_ALONGS[key as 'sky'].ride);
            tracks.show(looksOf('down', ...ON_TRACKS));
            const still = countOf(movers(tracks));
            tracks.board(key as keyof typeof RIDE_ALONGS);
            expect(countOf(movers(tracks)), ride?.name ?? name).toBeGreaterThan(still);
            tracks.board(undefined);
            expect(countOf(movers(tracks))).toBe(still);
        }
    });
});

// What no ride's hours stop: the red trolley and the trams from the parking structure.
let always: readonly boolean[] | undefined;
function isTrolleyOrTram(i: number): boolean {
    if (!always) {
        tracks.show(looksOf('down', ...ON_TRACKS));
        always = movers(tracks);
    }
    return always[i] ?? false;
}
