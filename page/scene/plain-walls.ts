import { Vector2 } from 'three';

import type { ResortMap } from '../map/types';
import { onBuenaVista } from './buena-ground';
import { railsOf, waysOf } from './bridges';
import { POST, postSpots } from './building-mesh';
import { onCarsLand } from './cars-ground';
import { downtownDisneyFootprints } from './downtown-disney';
import { filedBoxes } from './filed-boxes';
import { onHollywood } from './hollywood-ground';
import { contains, extent, points, ring, segments, type Ring } from './outline';
import { isPierSiding } from './pier-coaster';
import { raisedAt } from './raised-ways';
import { isRedrawn } from './redrawn';
import { hotelPools, onHotelGrounds } from './resort-grounds';
import { onWaterfront } from './waterfront-ways';

type Spot = readonly [x: number, z: number];
type Edge = readonly [from: Vector2, to: Vector2];
const onDowntown = (x: number, z: number): boolean => x > -54 && x < -14 && z > -8 && z < 6;
const onCheckedGround = (x: number, z: number): boolean =>
    onDowntown(x, z) ||
    onHotelGrounds(x, z) ||
    onWaterfront(x, z) ||
    onCarsLand(x, z) ||
    onBuenaVista(x, z) ||
    onHollywood(x, z);

interface Wall {
    readonly edges: readonly Edge[];
    readonly half: number;
    // The outline of something that is solid all the way through.
    readonly solid?: Ring;
    // Whether bridges cross over it.
    readonly low?: true;
}

// How far from their middle people brush against things, measured to the corner of a turned body.
const SHOULDER = 0.045;
const [RAIL, TRACK] = [0.022, 0.12];
// Hills bulge a little beyond their outlines.
const SPREAD = 0.1;
// Pillars and signs stand out this far from the shops beside the hotels.
const PILLARS = 0.38;
const SHOP_FRONTS = 0.16;
// Window frames stand out from the shops that models draw over the map's own.
const SHUTTERS = 0.06;
const shops = () =>
    downtownDisneyFootprints()
        .map(ring)
        .filter((corners) => {
            const { x0, x1, z0, z1 } = extent(corners);
            return x1 - x0 > 1.5 && z1 - z0 > 1.5;
        });
const frontOf = ([corner]: Ring): number =>
    corner && onHotelGrounds(corner.x, corner.y) ? PILLARS : SHOP_FRONTS;
const OPEN: ReadonlySet<string> = new Set(['canopy', 'tent', 'turnstiles', 'star']);

const around = (corners: Ring): Edge[] =>
    corners.map((from, i) => [from, corners[(i + 1) % corners.length] ?? from]);

// What the map itself draws in the lands that are checked; elsewhere its paths run on through arcades.
function wallsOf(map: ResortMap): readonly Wall[] {
    const outlines = [
        ...[...map.buildings, ...map.surroundings.buildings].filter(
            ({ style }) => !OPEN.has(style ?? ''),
        ),
        ...[...map.rocks, ...hotelPools(map)].map((outline) => ({ outline })),
    ].map(({ outline }) => outline);
    const hills = map.mesas.map(({ outline }) => ring(outline));
    const posts = map.buildings
        .filter(({ style }) => style && style !== 'star' && OPEN.has(style))
        .flatMap(({ outline }) => postSpots(ring(outline)));
    const ways = waysOf(map);
    const rails = map.bridges
        .filter(({ kind, outline }) => {
            return kind !== 'timber' && points(outline).some(({ x, y }) => onCheckedGround(x, y));
        })
        .flatMap((bridge) => railsOf(bridge, ways));
    return [
        ...outlines.map((outline) => {
            const solid = ring(outline);
            const front = isRedrawn(outline) && onDowntown(solid[0]?.x ?? 0, solid[0]?.y ?? 0);
            return { solid, edges: around(solid), half: front ? SHUTTERS : 0 };
        }),
        ...shops().map((solid) => ({ solid, edges: around(solid), half: frontOf(solid) })),
        ...hills.map((solid) => ({ solid, edges: around(solid), half: SPREAD })),
        ...posts.map((at): Wall => ({ edges: [[at, at]], half: POST * Math.SQRT2 })),
        ...rails.map((edge): Wall => ({ edges: [edge], half: RAIL })),
        ...map.coasters
            .filter(isPierSiding)
            .flatMap(segments)
            .map((edge): Wall => ({ edges: [edge], half: TRACK, low: true })),
    ];
}

export function toEdge(x: number, z: number, [a, b]: Edge): number {
    const [dx, dz] = [b.x - a.x, b.y - a.y];
    const share = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
    const along = Math.min(1, Math.max(0, share));
    return Math.hypot(x - a.x - dx * along, z - a.y - dz * along);
}

function crosses([a, b]: Edge, [c, d]: Edge): boolean {
    const side = (p: Vector2, q: Vector2, r: Vector2) =>
        (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

const apart = (a: Edge, b: Edge): number =>
    crosses(a, b)
        ? 0
        : Math.min(
              ...a.map(({ x, y }) => toEdge(x, y, b)),
              ...b.map(({ x, y }) => toEdge(x, y, a)),
          );

// Tells whether a straight walk keeps clear of every wall, post and rail that the map draws.
export function missesWalls(map: ResortMap): (from: Spot, to: Spot) => boolean {
    const walls = filedBoxes(
        wallsOf(map).map((wall) => ({
            ...wall,
            box: extent(wall.edges.flat()),
            room: SHOULDER + wall.half,
        })),
        ({ room }) => room,
    );
    return ([x0, z0], [x1, z1]) => {
        if (!onCheckedGround(x0, z0) && !onCheckedGround(x1, z1)) return true;
        const walk: Edge = [new Vector2(x0, z0), new Vector2(x1, z1)];
        const [west, east] = [Math.min(x0, x1), Math.max(x0, x1)];
        const [north, south] = [Math.min(z0, z1), Math.max(z0, z1)];
        return !walls(west, east, north, south).some(
            ({ box, room, edges, solid, low }) =>
                box.x1 > west - room &&
                box.x0 < east + room &&
                box.z1 > north - room &&
                box.z0 < south + room &&
                !(low && raisedAt(x0, z0) && raisedAt(x1, z1)) &&
                ((solid && contains(solid, x0, z0)) ||
                    edges.some(
                        ([a, b]) =>
                            Math.max(a.x, b.x) > west - room &&
                            Math.min(a.x, b.x) < east + room &&
                            Math.max(a.y, b.y) > north - room &&
                            Math.min(a.y, b.y) < south + room &&
                            apart(walk, [a, b]) < room,
                    )),
        );
    };
}
