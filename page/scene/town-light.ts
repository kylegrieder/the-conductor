import type { BuildingStyle, Flat, ResortMap } from '../map/types';
import { HEIGHT_SCALE } from './building-mesh';
import type { Lamplight, LitPath, Pool } from './lamplight';
import { points, ring, ringCentre, segments } from './outline';
import { streetLamps } from './street-furniture';
import { LANE } from './streets';
import { houseOutlines, LAMP_LOOKS, litDecks, townLamps } from './town-lamps';
import type { Zones } from './zones';

// Between its lamps a road is dim, but never black.
const roadside = (wide: number): LitPath['strokes'] => [
    [wide + 2.6, '#060403'],
    [wide + 1.5, '#070503'],
    [wide + 0.5, '#0c0805'],
];
// In thin steps, because a light with a hard edge looks like an outline.
const WALLS: LitPath['strokes'] = [
    [4.2, '#050302'],
    [2.8, '#060402'],
    [1.7, '#080503'],
    [0.9, '#0e0905'],
    [0.4, '#120c06'],
];
const ROAD_WIDTH = 0.62;
const WALL_GAP = 3.4;
const SHORTEST_WALL = 0.9;

// Halls that guests pass by without seeing any door or window.
const WORKING: ReadonlySet<BuildingStyle | undefined> = new Set<BuildingStyle>([
    'backstage',
    'offices',
    'plain',
    'shed',
    'sagehall',
    'whitehall',
    'greenhall',
    'tealhall',
    'showhall',
]);

type Building = ResortMap['buildings'][number];

// Everything the map has west of Walnut Street is somebody's home.
const WALNUT_STREET = -88;

// Where people sleep, outside the resort: the hotels over the road and the flats.
export const isHome = ({ style, outline: [x = 0] }: Building): boolean =>
    style === 'motel' || (!style && x < WALNUT_STREET);

function plainBuildings(map: ResortMap, { zoneAt }: Pick<Zones, 'zoneAt'>): readonly Building[] {
    const behindTheScenes = map.buildings.filter(({ style, outline }) => {
        if (style === 'drawn') return false;
        const { x, y } = ringCentre(points(outline));
        return WORKING.has(style) || zoneAt(x, y) === 'plain';
    });
    return [...map.surroundings.buildings, ...behindTheScenes].filter(
        ({ style }) => style !== 'canopy',
    );
}

const closed = (outline: Flat): Flat => [...outline, ...outline.slice(0, 2)];

const glowRound = (outline: Flat): LitPath => ({ line: closed(outline), strokes: WALLS });

// The glow round everything that goes dark when people go to bed.
export function homeLight(map: ResortMap): Lamplight {
    const flats = map.surroundings.buildings.filter(isHome).map(({ outline }) => outline);
    return { paths: [...houseOutlines(map), ...flats].map(glowRound), plazas: [], pools: [] };
}

export interface TownLight {
    readonly paths: readonly LitPath[];
    readonly pools: readonly Pool[];
    // Roofs with lamps of their own, which light everything on them from above.
    readonly decks: readonly Flat[];
}

// The roads, lots and plain buildings round the parks, and those behind the scenes.
export function planTownLight(map: ResortMap, zones: Zones): TownLight {
    const { streets, surroundings, roads } = map;
    const avenues = streetLamps(map);
    const lamps = [
        ...avenues.map(({ x, z, turn }) => ({ x, z, turn, kind: 'street' as const })),
        ...townLamps(map, avenues),
    ];
    return {
        paths: [
            ...streets.map(({ line, lanes }): LitPath => ({
                line,
                strokes: roadside(lanes * LANE),
            })),
            ...[...surroundings.roads, ...roads].map((line): LitPath => ({
                line,
                strokes: roadside(ROAD_WIDTH),
            })),
            ...plainBuildings(map, zones)
                .filter((building) => !isHome(building))
                .map(({ outline }) => glowRound(outline)),
        ],
        pools: lamps.map(({ x, z, turn, kind }): Pool => {
            const { pool, twin } = LAMP_LOOKS[kind];
            const out = twin ? 0 : 0.5;
            return { ...pool, x: x + Math.cos(turn) * out, z: z - Math.sin(turn) * out };
        }),
        decks: litDecks(map),
    };
}

// Where a lamp hangs on the walls of each home, or of each other plain building, as x, y, z in turn.
export function wallLamps(map: ResortMap, zones: Zones, atHome: boolean): readonly number[] {
    const buildings = plainBuildings(map, zones).filter((each) => isHome(each) === atHome);
    return buildings.flatMap(({ outline, height }) => {
        const up = Math.min(height * HEIGHT_SCALE * 0.72, 0.62);
        return segments(closed([...ring(outline)].flatMap(({ x, y }) => [x, y]))).flatMap(
            ([a, b]) => {
                const length = a.distanceTo(b);
                if (length < SHORTEST_WALL) return [];
                const count = Math.max(1, Math.round(length / WALL_GAP));
                // Just clear of the wall, on its outer side
                const [ox, oz] = [((b.y - a.y) / length) * 0.05, ((a.x - b.x) / length) * 0.05];
                return Array.from({ length: count }, (_, i) => {
                    const { x, y: z } = a.clone().lerp(b, (i + 0.5) / count);
                    return [x + ox, up, z + oz];
                }).flat();
            },
        );
    });
}

// A light by the front door of each house, on the side that faces the nearest road.
export function porchLights({ surroundings: { houses } }: ResortMap): readonly number[] {
    return Array.from({ length: houses.length / 4 }, (_, i) => {
        const [x0 = 0, z0 = 0, x1 = 0, z1 = 0] = houses.slice(i * 4, i * 4 + 4);
        const front = i % 2 ? z0 - 0.06 : z1 + 0.06;
        return [x0 + (x1 - x0) * 0.4, 0.3, front, x0 + (x1 - x0) * 0.7, 0.22, front];
    }).flat();
}
