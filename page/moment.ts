import { AREAS, areaView } from './scene/areas';
import { skyAt } from './scene/astronomy';
import { viewOf, WHOLE_RESORT, type Orbit } from './scene/camera';
import type { AppState } from './store';
import { choose, rangeOf } from './timeline';

export type Light = 'day' | 'night';

export interface Moment {
    readonly at: number | undefined;
    readonly view: Orbit;
    readonly film: boolean;
}
interface Place {
    readonly name: string;
    readonly slug: string;
    readonly view: Orbit;
}

const MINUTE = 60_000;
const FULL_TURN = 2 * Math.PI;
// From farther away than this no single land fills the screen.
const LAND_FILLS = 85;
const NUMBER = /^-?\d+(\.\d+)?$/;
const PARTS = [
    ['x', -84, 48],
    ['y', 0, 30],
    ['z', -80, 64],
    // The seats for the shows are nearer than any other view.
    ['distance', 8, 240],
    ['turn', -FULL_TURN, FULL_TURN],
    ['tilt', 0.12, 1.45],
] as const;

const slugOf = (name: string) =>
    name
        .toLowerCase()
        .replace(/['’.,:]/g, '')
        .replace(/[^a-z0-9]+/g, '-');

const RESORT: Place = {
    name: 'Disneyland Resort',
    slug: 'disneyland-resort',
    view: WHOLE_RESORT,
};
// The parks are left out, because any view of one is nearer to one of its lands.
const LANDS: readonly Place[] = AREAS.filter(
    ({ park, hasCard, minor }) => !park && !hasCard && !minor,
).map(({ name }) => ({ name, slug: slugOf(name), view: areaView(name) ?? viewOf(undefined) }));
export const PLACES: readonly Place[] = [RESORT, ...LANDS];

export function placeOf({ x, z, distance }: Orbit): Place {
    if (distance > LAND_FILLS) return RESORT;
    const away = ({ view }: Place) => Math.hypot(view.x - x, view.z - z);
    return LANDS.reduce(
        (near, land) => (away(land) < away(near) ? land : near),
        LANDS[0] ?? RESORT,
    );
}

export const lightAt = (at: number): Light => (skyAt(at).sun.altitude > 0 ? 'day' : 'night');
export const titleOf = (name: string, light: Light): string =>
    `${name} ${light === 'day' ? 'by day' : 'at night'}`;
export const pageOf = (slug: string, light: Light): string => `see/${slug}-${light}/`;

const short = (value: number) => String(Math.round(value * 1000) / 1000);

export function pathTo({ at = Date.now(), view, film }: Moment): string {
    const near = { ...view, turn: view.turn % FULL_TURN };
    const from = PARTS.map(([key]) => short(near[key])).join('_');
    const query = `at=${Math.floor(at / MINUTE)}&from=${from}${film ? '&film=1' : ''}`;
    return `/${pageOf(placeOf(view).slug, lightAt(at))}?${query}`;
}

function within(text: string | null | undefined, low: number, high: number): number | undefined {
    const value = text && NUMBER.test(text) ? Number(text) : NaN;
    return value >= low && value <= high ? value : undefined;
}

// Anybody can write such a link, so whatever does not fit the park is refused.
export function momentFrom(search: string): Moment | undefined {
    const asked = new URLSearchParams(search);
    const parts = asked.get('from')?.split('_') ?? [];
    const values = PARTS.map(([, low, high], i) => within(parts[i], low, high));
    const [x, y, z, distance, turn, tilt] = values;
    if (parts.length !== PARTS.length || x === undefined || y === undefined) return undefined;
    if (z === undefined || distance === undefined) return undefined;
    if (turn === undefined || tilt === undefined) return undefined;
    const minutes = within(asked.get('at'), 0, 1e8);
    return {
        at: minutes === undefined ? undefined : minutes * MINUTE,
        view: { x, y, z, distance, turn, tilt },
        film: asked.get('film') === '1',
    };
}

// Nothing at all for a moment that the timeline no longer reaches.
export function timeOf(
    { snapshot, now }: Pick<AppState, 'snapshot' | 'now'>,
    at: number,
): Partial<AppState> | undefined {
    const range = rangeOf(snapshot, now);
    return at < range.from || at > range.to + MINUTE ? undefined : choose(range, at);
}
