import { describe, expect, it } from 'vitest';

import { averageLabel, landLooks } from '../page/scene/land-waits';
import { AREAS } from '../page/scene/areas';
import type { RideLook } from '../shared/park-now';
import { RIDES } from '../shared/rides';

const idOf = (name: string) => RIDES.find((ride) => ride.name === name)?.id ?? '';
const waits = (minutes: Readonly<Record<string, number>>): RideLook[] =>
    Object.entries(minutes).map(([name, wait]) => ({
        id: idOf(name),
        kind: 'wait',
        minutes: wait,
    }));
const lookAt = (looks: readonly RideLook[], name: string) =>
    landLooks(looks).find(({ id }) => id === name);

describe('landLooks', () => {
    it('averages the rides of each land', () => {
        const cars = RIDES.filter(({ land }) => land === 'Cars Land').slice(0, 2);
        const two = cars.map(({ id }, i): RideLook => ({
            id,
            kind: 'wait',
            minutes: [70, 20][i] ?? 0,
        }));
        expect(lookAt(two, 'Cars Land')).toMatchObject({ kind: 'wait', minutes: 45 });
    });

    it('leaves out rides with no wait posted, and lands with none at all', () => {
        const [a, b, c] = RIDES.filter(({ land }) => land === 'Fantasyland');
        const looks: RideLook[] = [
            { id: a?.id ?? '', kind: 'wait', minutes: 30 },
            { id: b?.id ?? '', kind: 'down' },
            { id: c?.id ?? '', kind: 'open' },
        ];
        expect(lookAt(looks, 'Fantasyland')).toMatchObject({ minutes: 30 });
        expect(lookAt(looks, 'Tomorrowland')).toBeUndefined();
    });

    it('tells Adventureland from New Orleans Square', () => {
        const looks = waits({
            'Jungle Cruise': 10,
            'Indiana Jones Adventure': 50,
            'Pirates of the Caribbean': 20,
            'Haunted Mansion': 40,
        });
        expect(lookAt(looks, 'Adventureland')).toMatchObject({ minutes: 30 });
        expect(lookAt(looks, 'New Orleans Square')).toMatchObject({ minutes: 30 });
    });

    it('averages each park too', () => {
        const looks = waits({ 'Jungle Cruise': 10, 'Haunted Mansion': 40 });
        expect(lookAt(looks, 'Disneyland Park')).toMatchObject({ minutes: 25 });
        expect(lookAt(looks, 'Disney California Adventure')).toBeUndefined();
    });

    it('never passes a forecast off as measured', () => {
        const [ride] = RIDES;
        const looks: RideLook[] = [{ id: ride?.id ?? '', kind: 'forecast', minutes: 33 }];
        const [land] = landLooks(looks);
        expect(land?.kind).toBe('forecast');
        expect(land && averageLabel(land)).toBe('about 35 min');
    });

    it('has a name on the map for the land of every ride', () => {
        const names = new Set(AREAS.map(({ name }) => name));
        const all = landLooks(RIDES.map(({ id }) => ({ id, kind: 'wait', minutes: 5 })));
        expect(all.filter(({ id }) => !names.has(id))).toEqual([]);
        expect(all.length).toBeGreaterThan(14);
    });
});
