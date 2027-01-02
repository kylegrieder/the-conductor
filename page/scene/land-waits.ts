import type { RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';
import { AREAS } from './areas';

// The list of rides counts these two lands as one, but the map names each of them.
const BOTH = 'Adventureland and New Orleans Square';
const ORLEANS: ReadonlySet<string> = new Set(['Pirates of the Caribbean', 'Haunted Mansion']);

const landOf = ({ name, land }: (typeof RIDES)[number]): string => {
    if (land !== BOTH) return land;
    return ORLEANS.has(name) ? 'New Orleans Square' : 'Adventureland';
};

const PARK_NAMES = new Map(AREAS.flatMap(({ name, park }) => (park ? [[park, name]] : [])));
// Every name on the map that gets an average, and the rides that count towards it.
const PLACES = new Map<string, { readonly land: string; readonly rides: Set<string> }>();
for (const ride of RIDES) {
    for (const name of [landOf(ride), PARK_NAMES.get(ride.park)]) {
        if (!name) continue;
        const place = PLACES.get(name) ?? { land: ride.land, rides: new Set() };
        PLACES.set(name, place);
        place.rides.add(ride.id);
    }
}

// Where the tower of each land stands, and the land whose colour it takes.
export const LAND_SPOTS = AREAS.flatMap(({ name, park, at: [x, , z] }) => {
    const place = PLACES.get(name);
    return place && !park ? [{ id: name, x, z, land: place.land }] : [];
});

// The average wait of each land and park, under its name on the map.
export function landLooks(looks: readonly RideLook[]): RideLook[] {
    return [...PLACES].flatMap(([id, { rides }]): RideLook[] => {
        const timed = looks.flatMap((look) =>
            rides.has(look.id) && 'minutes' in look ? [look] : [],
        );
        if (!timed.length) return [];
        const total = timed.reduce((sum, { minutes }) => sum + minutes, 0);
        const kind = timed.some((look) => look.kind === 'forecast') ? 'forecast' : 'wait';
        return [{ id, kind, minutes: total / timed.length }];
    });
}

export function averageLabel(look: RideLook): string {
    if (!('minutes' in look)) return '';
    return look.kind === 'forecast'
        ? `about ${Math.round(look.minutes / 5) * 5} min`
        : `average ${Math.round(look.minutes)} min`;
}
