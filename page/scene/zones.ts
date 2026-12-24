import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';

export type Zone =
    | 'fantasy'
    | 'tomorrow'
    | 'adventure'
    | 'frontier'
    | 'galaxy'
    | 'toon'
    | 'bayou'
    | 'street'
    | 'plain';

interface Land {
    readonly zone: Zone;
    readonly colour: string;
}

const LANDS: Readonly<Record<string, Land>> = {
    Fantasyland: { zone: 'fantasy', colour: '#ff5f8c' },
    'Hollywood Land': { zone: 'fantasy', colour: '#ff5f8c' },
    Tomorrowland: { zone: 'tomorrow', colour: '#2fc9e6' },
    'Paradise Gardens Park': { zone: 'tomorrow', colour: '#2fc9e6' },
    'Adventureland and New Orleans Square': { zone: 'adventure', colour: '#a4e03c' },
    Frontierland: { zone: 'frontier', colour: '#ff8a2e' },
    'Cars Land': { zone: 'frontier', colour: '#ff8a2e' },
    "Star Wars: Galaxy's Edge": { zone: 'galaxy', colour: '#ff4a3a' },
    'Avengers Campus': { zone: 'tomorrow', colour: '#ff4a3a' },
    "Mickey's Toontown": { zone: 'toon', colour: '#ffce2e' },
    'Pixar Pier': { zone: 'toon', colour: '#ffce2e' },
    'Bayou Country': { zone: 'bayou', colour: '#3fdc98' },
    'Grizzly Peak': { zone: 'bayou', colour: '#3fdc98' },
};
// Main Street and Buena Vista Street have no rides of their own to mark them.
const STREETS = [
    [0, -12],
    [0, -18],
    [0, -24],
    [-0.5, 6],
    [-0.5, 12],
] as const;

export interface NearestRide {
    readonly id: string;
    readonly land: string;
    readonly distance: number;
}
export interface Zones {
    nearest(x: number, z: number): NearestRide;
    zoneAt(x: number, z: number): Zone;
}

export const landColour = (land: string): string | undefined => LANDS[land]?.colour;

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
            if (STREETS.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 4.6)) return 'street';
            const { land, distance } = nearest(x, z);
            return distance < 7 ? (LANDS[land]?.zone ?? 'plain') : 'plain';
        },
    };
}
