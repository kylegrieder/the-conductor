import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import { rideView, WHOLE_RESORT, type Orbit } from '../scene/camera';

export interface Place {
    readonly name: string;
    readonly view: Orbit;
}

const over = (x: number, z: number, distance = 34): Orbit => ({
    ...{ x, y: 1, z, distance },
    turn: 0.2,
    tilt: 0.62,
});

// Places with no rides to work their middle out from.
const WALKS: readonly Place[] = [
    { name: 'Whole resort', view: WHOLE_RESORT },
    { name: 'Main Street', view: over(-1, -17) },
    { name: 'Esplanade', view: over(-4, 0) },
    { name: 'Downtown Disney', view: over(-32, 2, 42) },
    { name: 'Disneyland Hotel', view: over(-74, 9) },
    { name: 'Pixar Place Hotel', view: over(-53, 31) },
    { name: 'Grand Californian Hotel', view: over(-29, 13) },
];

function landPlaces(map: ResortMap): readonly Place[] {
    const spots = new Map(map.rides.map((ride) => [ride.id, ride]));
    const lands = Map.groupBy(RIDES, ({ land }) => land);
    return [...lands].flatMap(([name, rides]) => {
        const found = rides.flatMap(({ id }) => spots.get(id) ?? []);
        if (!found.length) return [];
        const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
        const view = over(mean(found.map(({ x }) => x)), mean(found.map(({ z }) => z)));
        return [{ name, view }];
    });
}

const byName = (a: Place, b: Place) => a.name.localeCompare(b.name);

export const landsOf = (map: ResortMap): readonly Place[] => [
    ...WALKS,
    ...landPlaces(map).toSorted(byName),
];

export function ridesOf(map: ResortMap, feet: ReadonlyMap<string, number>): readonly Place[] {
    const places = RIDES.flatMap(({ id, name }) => {
        const view = rideView(map, id, feet.get(id));
        return view ? [{ name, view }] : [];
    });
    return places.toSorted(byName);
}
