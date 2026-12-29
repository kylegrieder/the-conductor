import { CylinderGeometry, Vector3 } from 'three';

import { CAVES, FALLS, lining, mouthOf, outward } from './matterhorn';
import { rockAt, spotsNear } from './matterhorn-rock';
import { trackSpots, type TrackSpot } from './matterhorn-track';
import type { Put } from './pieces';
import { band } from './shapes';

const UP = new Vector3(0, 1, 0);
const AROUND = 12;

// An upright ring of points round a place, clockwise as seen by somebody looking in.
function hoop(at: Vector3, inward: Vector3, wide: number, tall: number): Vector3[] {
    const side = new Vector3().crossVectors(inward, UP).normalize();
    return Array.from({ length: AROUND }, (_, i) => {
        const angle = (i / AROUND) * Math.PI * 2;
        return at
            .clone()
            .addScaledVector(side, Math.cos(angle) * wide)
            .addScaledVector(UP, Math.sin(angle) * tall);
    });
}

// Moves the edge of a hole in to where it meets the rock, so that nothing sticks out of the face.
function sunk(ring: readonly Vector3[], inward: Vector3): Vector3[] {
    return ring.map((at) => {
        const place = at.clone().addScaledVector(inward, -0.3);
        for (let i = 0; i < 40; i++) {
            if (rockAt(place.x, place.z) > place.y + 0.01) break;
            place.addScaledVector(inward, 0.02);
        }
        return place.addScaledVector(inward, 0.015);
    });
}

// Draws the wall of a tunnel in where it would stick out into the open beside it.
function buried(at: Vector3, middle: Vector3): Vector3 {
    for (let i = 0; i < 8 && rockAt(at.x, at.z) < at.y + 0.01; i++) at.lerp(middle, 0.2);
    return at;
}

const LIFT = 0.06;
// The dark way in at each end of a tunnel, which narrows from the ragged edge of the rock.
function portals(spots: readonly TrackSpot[]): readonly Vector3[][][] {
    return spots.flatMap(({ outside }, i) => {
        const next = spots[(i + 1) % spots.length];
        if (!next || next.outside === outside) return [];
        const step = outside ? 1 : -1;
        const from = outside ? i + 1 : i;
        // The walls of a short tunnel stop half way, short of its other end
        const half =
            [...spots.keys()].findIndex(
                (n) => spots.at((from + n * step) % spots.length)?.outside,
            ) / 2;
        const rings = [1, 6, 14].flatMap((far, k) => {
            const away = Math.min(far, Math.floor(half));
            const [here, on] = [0, 1].map(
                (more) => spots.at((from + (away + more) * step) % spots.length)?.at,
            );
            if (!here || !on) return [];
            const inward = on.clone().sub(here).setY(0).normalize();
            const size = [0.135, 0.15, 0.13][k] ?? 0.13;
            const ring = hoop(here.clone().setY(here.y + LIFT), inward, size, size * 0.95);
            return [(k ? ring : sunk(ring, inward)).map((at) => buried(at, here))];
        });
        return [rings];
    });
}

function caveRings(cave: (typeof CAVES)[number]): Vector3[][] {
    const inward = outward(cave).negate();
    const middle = mouthOf(cave).setY(cave.foot + cave.tall / 2);
    return [
        [0, 1.4],
        [0.35, 1.45],
        [0.7, 0.8],
    ].map(([deep = 0, size = 1], i) => {
        const ring = hoop(
            middle.clone().addScaledVector(inward, deep),
            inward,
            (cave.wide / 2) * size,
            (cave.tall / 2) * size,
        );
        return i ? ring : sunk(ring, inward);
    });
}

function addFalls(put: Put): void {
    for (const {
        from: [fx, fz],
        to: [tx, tz],
        half,
    } of FALLS) {
        const [dx, dz] = [tx - fx, tz - fz];
        const long = Math.hypot(dx, dz);
        const [sx, sz] = [(-dz / long) * half, (dx / long) * half];
        const steps = 22;
        let last = Infinity;
        const line = Array.from({ length: steps + 1 }, (_, i) => {
            const [x, z] = [fx + (dx * i) / steps, fz + (dz * i) / steps];
            const high = Math.max(...[-1, 0, 1].map((k) => rockAt(x + sx * k, z + sz * k)), 0);
            last = Math.min(last, high + 0.025);
            return [x, last, z] as const;
        });
        const edge = (side: number) => line.map(([x, y, z]) => [x + sx * side, y, z + sz * side]);
        const [left, right, thread] = [edge(1), edge(-1), edge(0.35)];
        put(band(left, right), '#b9d3de', [0, 0, 0]);
        const lift = (points: number[][]) =>
            points.map(([x = 0, y = 0, z = 0]) => [x, y + 0.01, z]);
        put(band(lift(thread), lift(edge(-0.35))), '#eef6f9', [0, 0, 0]);
    }
}

const [POST_GAP, POST_ROOM] = [0.4, 0.09];
// Where posts hold up the track that runs above the ground, clear of any track lower down.
export function trackPosts(): readonly TrackSpot[] {
    const open = trackSpots().map((spots) => spots.filter(({ outside }) => outside));
    return open.flatMap((spots) => {
        let last = -Infinity;
        return spots.filter(({ at, along }) => {
            const high = at.y - Math.max(0, rockAt(at.x, at.z));
            if (high < 0.12 || along - last < POST_GAP) return false;
            const blocked = spotsNear(at.x, at.z, POST_ROOM)
                .flat()
                .some(({ spot }) => spot.at.y < at.y - 0.05);
            if (!blocked) last = along;
            return !blocked;
        });
    });
}

// Everything in the rock besides the rock, in the park's own places.
export function addMatterhornDetails(put: Put): void {
    for (const spots of trackSpots())
        for (const rings of portals(spots)) put(lining(rings), 'painted', [0, 0, 0]);
    for (const cave of CAVES) put(lining(caveRings(cave)), 'painted', [0, 0, 0]);
    for (const { at } of trackPosts()) {
        const [foot, top] = [Math.max(0, rockAt(at.x, at.z)) - 0.02, at.y - 0.02];
        const post = new CylinderGeometry(0.012, 0.014, top - foot, 5);
        put(post, '#565a5e', [at.x, (foot + top) / 2, at.z]);
    }
    addFalls(put);
}
