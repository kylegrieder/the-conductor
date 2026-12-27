import { CatmullRomCurve3, Vector3 } from 'three';

import type { ResortMap } from '../map/types';
import { onBuenaVista } from './buena-ground';
import { edgeDistance, points, ring } from './outline';

export const BEAM_HEIGHT = 1.15;
export const POST_TOP = BEAM_HEIGHT - 0.06;
const POST_GAP = 2.4;

// In the planters of the Esplanade, then on roofs and beside most paths of California Adventure.
const PLACED: readonly (readonly [x: number, z: number])[] = [
    [-11.65, -4.6],
    [-9.4, -4.7],
    [-7.05, -4.2],
    [-4.7, -3.8],
    [-2, -3.4],
    [0.4, -3.3],
    [2.9, -3.5],
    [4.95, -3.75],
    [7.9, -4.3],
    ...[-13.3, -11.4, -9.5, -7.1, -4.6, -2.4, 3.2, 5.5, 7.4, 9, 11.3, 13.75, 16.2].map(
        (x) => [x, 9.7] as const,
    ),
];

// Even spacing would stand these where guests walk and buses drive, so they slide along the beam.
export const SLID: readonly (readonly [x: number, z: number, along: number])[] = [
    [18, 9.1, 0.45],
    [-33.49, -7.16, 0.45],
];

export function monorailCurve({ monorail: [line = []] }: ResortMap): CatmullRomCurve3 {
    // A closed curve joins its own ends, so the repeated last point would make a kink.
    const corners = points(line)
        .slice(0, -1)
        .map(({ x, y }) => new Vector3(x, BEAM_HEIGHT, y));
    return new CatmullRomCurve3(corners, true, 'centripetal');
}

// Where the beam crosses California Adventure, between the hotel and the parking lot.
const inPark = (x: number, z: number) => x > -13.5 && x < 17 && z > 9 && z < 10.5;
// Where people walk among its posts, which are therefore solid to them.
export const amongGuests = (x: number, z: number): boolean => inPark(x, z) || onBuenaVista(x, z);

// Where the posts of the beam stand on the ground.
export function monorailPosts(
    map: ResortMap,
    curve = monorailCurve(map),
): readonly (readonly [x: number, z: number])[] {
    const count = Math.floor(curve.getLength() / POST_GAP);
    const track = map.peoplemover.map(ring);
    // The beam can span the gap where a post would stand in the PeopleMover's track.
    const clear = ({ x, z }: Vector3) => track.every((line) => edgeDistance(line, x, z) > 0.3);
    const along = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.05));
    const nearest = ([x, z]: readonly [number, number]) =>
        along.reduce((best, at) =>
            Math.hypot(at.x - x, at.z - z) < Math.hypot(best.x - x, best.z - z) ? at : best,
        );
    const slid = (share: number) => {
        const { x, z } = curve.getPointAt(share);
        const [, , by = 0] = SLID.find(([sx, sz]) => Math.hypot(sx - x, sz - z) < 0.2) ?? [];
        return curve.getPointAt((share + by / curve.getLength() + 1) % 1);
    };
    const spaced = Array.from({ length: count }, (_, i) => slid(i / count))
        .filter(clear)
        .filter(({ x, z }) => !amongGuests(x, z));
    return [...spaced, ...PLACED.map(nearest)].map(({ x, z }) => [x, z]);
}
