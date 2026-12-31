import { Color } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { PLAZA_LIGHT } from './brush';
import { HOTEL_WALKS } from './grand-californian-grounds';
import { contains, extent, points, segments } from './outline';
import { hotelPaths, hotelPlazas, onHotelGrounds } from './resort-grounds';
import { ridePools } from './ride-lights';
import { planTownLight } from './town-light';
import { landColour, type Zones } from './zones';

export interface Pool {
    readonly x: number;
    readonly z: number;
    readonly reach: number;
    readonly colour: string;
    readonly strength: number;
    // From 0, for a lamp on a post, to 1, for a floodlight that climbs a mountain.
    readonly high?: number;
}
export interface LitPath {
    readonly line: Flat;
    // Wide and faint, then narrow and bright.
    readonly strokes: readonly (readonly [width: number, colour: string])[];
}
export interface Lamplight {
    readonly paths: readonly LitPath[];
    readonly plazas: readonly Flat[];
    readonly pools: readonly Pool[];
    // Roofs that are lit from above, where the light would otherwise stay below.
    readonly decks?: readonly Flat[];
}

type Strokes = LitPath['strokes'];
const [WARM, FAINT, HOTEL]: readonly [Strokes, Strokes, Strokes] = [
    [
        [1.5, '#3a2410'],
        [0.6, '#4a3016'],
    ],
    [
        [1.5, '#0d0a08'],
        [0.6, '#100c08'],
    ],
    [
        [1.5, '#2c1c0d'],
        [0.5, '#3a2712'],
    ],
];
const NEAR_RIDE = 13;
const RIDE_REACH = 3.6;
const CROWDED = 5.5;

// Every path that a guest may take is lit, and only ways behind the scenes are left dim.
function strokesFor(line: Flat, zones: Zones): Strokes {
    return points(line).some(
        ({ x, y }) =>
            onHotelGrounds(x, y) ||
            zones.zoneAt(x, y) !== 'plain' ||
            zones.nearest(x, y).distance < NEAR_RIDE,
    )
        ? WARM
        : FAINT;
}

export function planLamplight(map: ResortMap, zones: Zones): Lamplight {
    const town = planTownLight(map, zones);
    return {
        paths: [
            ...town.paths,
            ...map.paths.map((line) => ({ line, strokes: strokesFor(line, zones) })),
            ...[...hotelPaths(map), ...HOTEL_WALKS.map(({ line }) => line.flat())].map((line) => ({
                line,
                strokes: HOTEL,
            })),
        ],
        plazas: [...map.plazas, ...hotelPlazas(map)],
        pools: [
            ...map.rides.map(({ x, z }) => {
                // Rides that stand close together would otherwise light their paths twice over.
                const near = map.rides.filter((r) => Math.hypot(r.x - x, r.z - z) < CROWDED);
                const colour = `#${new Color(landColour(zones.nearest(x, z).land)).getHexString()}`;
                return { x, z, reach: RIDE_REACH, colour, strength: 0.6 / near.length ** 0.6 };
            }),
            ...ridePools(map),
            ...town.pools,
        ],
        decks: town.decks,
    };
}

const luminance = (colour: string): number => {
    const value = parseInt(colour.slice(1), 16);
    return (((value >> 16) & 255) * 0.3 + ((value >> 8) & 255) * 0.59 + (value & 255) * 0.11) / 255;
};

// How bright the ground is at a point, from 0 to 1, without having to paint it.
export function lightLevel({ paths, plazas, pools }: Lamplight): (x: number, z: number) => number {
    const strips = paths.flatMap(({ line, strokes }) =>
        segments(line).map((ends) => ({ ends, strokes })),
    );
    const squares = plazas.map((outline) => ({
        corners: points(outline),
        box: extent(points(outline)),
    }));
    return (x, z) => {
        let level = 0;
        for (const { ends, strokes } of strips) {
            const [{ x: ax, y: az }, { x: bx, y: bz }] = ends;
            const [dx, dz] = [bx - ax, bz - az];
            const along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
            const share = Math.min(Math.max(along, 0), 1);
            const away = Math.hypot(ax + dx * share - x, az + dz * share - z);
            for (const [width, colour] of strokes) if (away < width / 2) level += luminance(colour);
        }
        for (const { corners, box } of squares) {
            if (x < box.x0 || x > box.x1 || z < box.z0 || z > box.z1) continue;
            if (contains(corners, x, z)) level += luminance(PLAZA_LIGHT);
        }
        for (const { x: px, z: pz, reach, colour, strength } of pools) {
            const away = Math.hypot(px - x, pz - z);
            if (away < reach) level += luminance(colour) * strength * (1 - away / reach);
        }
        return level;
    };
}
