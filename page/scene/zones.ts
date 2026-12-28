import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';

export type Zone =
    | 'street'
    | 'adventure'
    | 'orleans'
    | 'bayou'
    | 'frontier'
    | 'galaxy'
    | 'fantasy'
    | 'toon'
    | 'tomorrow'
    | 'buena'
    | 'hollywood'
    | 'avengers'
    | 'cars'
    | 'fransokyo'
    | 'pier'
    | 'paradise'
    | 'grizzly'
    | 'vineyard'
    | 'downtown'
    | 'plain';

const COLOURS: Readonly<Record<string, string>> = {
    Fantasyland: '#ff5f8c',
    'Hollywood Land': '#ff5f8c',
    Tomorrowland: '#2fc9e6',
    'Paradise Gardens Park': '#2fc9e6',
    'Adventureland and New Orleans Square': '#a4e03c',
    Frontierland: '#ff8a2e',
    'Cars Land': '#ff8a2e',
    "Star Wars: Galaxy's Edge": '#ff4a3a',
    'Avengers Campus': '#ff4a3a',
    "Mickey's Toontown": '#ffce2e',
    'Pixar Pier': '#ffce2e',
    'Main Street, U.S.A.': '#ffce2e',
    'Bayou Country': '#3fdc98',
    'Grizzly Peak': '#3fdc98',
};

type Area = readonly [zone: Zone, west: number, east: number, north: number, south: number];

// No map marks where the lands meet, so these were drawn by hand around their buildings.
// Where two overlap, the first one wins.
const AREAS: readonly Area[] = [
    ['plain', -46, -38, -79, -72],
    ['plain', -11, -9.5, -73, -70],
    ['street', -4.4, -2.5, -28.5, -26.9],
    ['downtown', -50, -26, -12, 5],
    ['street', 3.6, 8.6, -30, -5.5],
    ['street', -7.2, 3.6, -27, -5.5],
    ['adventure', -17.5, -3.9, -31, -22],
    ['orleans', -31.5, -17.5, -31, -21],
    ['bayou', -45, -28.6, -43.5, -26],
    ['galaxy', -46, -9.5, -79, -50],
    ['toon', -9.5, 12, -80, -62.6],
    ['fantasy', -9.5, 6.3, -62.6, -45],
    ['fantasy', 6.3, 18, -72, -45],
    ['fantasy', -5.9, 6.3, -45, -36.3],
    ['frontier', -29, -5.9, -52, -31],
    ['tomorrow', 4.4, 32, -48, -21.5],
    ['grizzly', -18, -5.2, 5.5, 14.5],
    ['grizzly', -27, -4, 14.5, 25.6],
    ['buena', -7.5, 5.2, 3.5, 22],
    ['hollywood', 5.2, 27, 4.5, 23],
    ['fransokyo', -6.5, -3.3, 34, 38.6],
    ['cars', -6.5, 6, 32.4, 60],
    ['cars', 6, 10, 35, 48],
    ['avengers', 0.4, 25, 22, 34],
    ['avengers', 11.2, 24, 34, 46],
    ['pier', -34, -16.6, 41.6, 58],
    ['pier', -16.6, -11, 46.5, 58],
    ['fransokyo', -19, -6.5, 32.2, 46.5],
    ['vineyard', -16, 0.4, 24.5, 32.4],
    ['paradise', -46, -16, 26, 43],
];

export interface NearestRide {
    readonly id: string;
    readonly land: string;
    readonly distance: number;
}
export interface Zones {
    nearest(x: number, z: number): NearestRide;
    zoneAt(x: number, z: number): Zone;
}

export const landColour = (land: string): string | undefined => COLOURS[land];

export function createZones(map: ResortMap): Zones {
    const lands = new Map(RIDES.map(({ id, land }) => [id, land]));
    const nearest = (x: number, z: number) =>
        map.rides.reduce<NearestRide>(
            (best, ride) => {
                const distance = Math.hypot(ride.x - x, ride.z - z);
                if (distance >= best.distance) return best;
                return { id: ride.id, land: lands.get(ride.id) ?? '', distance };
            },
            { id: '', land: '', distance: Infinity },
        );
    return {
        nearest,
        zoneAt(x, z) {
            const area = AREAS.find(
                ([, west, east, north, south]) => x > west && x < east && z > north && z < south,
            );
            return area?.[0] ?? 'plain';
        },
    };
}
