import type { ParkNow, RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';
import type { Dress } from '../../shared/seasons';
import type { Zooms } from '../scene/areas';
import type { Orbit } from '../scene/camera';
import { LEVELS, type Level } from '../scene/quality';
import { createRandom } from '../scene/random';

export const RATES = [0, 1, 60, 600, 3600] as const;
export const LAYERS = ['guests', 'cars', 'trains', 'trams', 'buses', 'trees', 'water'] as const;
export type Layer = (typeof LAYERS)[number];
// The parts of the park the page can already hide by itself.
export const SWITCHES = ['towers', 'labels', 'clips', 'mickey'] as const;
export type Switch = (typeof SWITCHES)[number];

// A link says how every switch was, so nothing that the browser remembers may change its view.
export function switchedBy({ off, film }: { off?: readonly Switch[]; film?: boolean }) {
    const switches = Object.fromEntries(SWITCHES.map((name) => [name, !off?.includes(name)]));
    return { ...(switches as Record<Switch, boolean>), film: film === true };
}

export const SEASONS = ['none', 'winter', 'halloween', 'lunar'] as const;

export type Waits =
    | { readonly kind: 'all'; readonly minutes: number }
    | { readonly kind: 'random'; readonly seed: number }
    | { readonly kind: 'closed' };

export interface DevSettings {
    time?: number;
    rate?: number;
    pace?: number;
    cloud?: number;
    rain?: number;
    level?: Level;
    ratio?: number;
    guests?: number;
    cars?: number;
    lamps?: 'on' | 'off';
    waits?: Waits;
    hidden?: readonly Layer[];
    off?: readonly Switch[];
    film?: true;
    wire?: true;
    noFog?: true;
    mickeyPace?: number;
    camera?: Orbit;
    zooms?: Partial<Zooms>;
    season?: (typeof SEASONS)[number];
}

const LONGEST = 600;
const NUMBER = /^-?\d+(\.\d+)?$/;
const CAMERA = [
    ['x', -84, 48],
    ['y', 0, 30],
    ['z', -80, 64],
    ['distance', 8, 240],
    ['turn', -1000, 1000],
    ['tilt', 0.12, 1.45],
] as const;

function within(text: string, low: number, high: number): number | undefined {
    const value = NUMBER.test(text) ? Number(text) : NaN;
    return value >= low && value <= high ? value : undefined;
}

const oneOf = <T>(all: readonly T[], value: unknown): T | undefined =>
    all.find((entry) => entry === value);

const someOf = <T>(all: readonly T[], text: string): readonly T[] | undefined => {
    const found = all.filter((entry) => text.split('.').includes(String(entry)));
    return found.length ? found : undefined;
};

function waitsFrom(text: string): Waits | undefined {
    if (text === 'closed') return { kind: 'closed' };
    if (text.startsWith('r')) {
        const seed = within(text.slice(1), 1, 9999);
        return seed === undefined ? undefined : { kind: 'random', seed };
    }
    const minutes = within(text, 0, 300);
    return minutes === undefined ? undefined : { kind: 'all', minutes };
}

function cameraFrom(text: string): Orbit | undefined {
    const parts = text.split('_');
    const values = CAMERA.map(([, low, high], i) => within(parts[i] ?? '', low, high));
    const [x, y, z, distance, turn, tilt] = values;
    if (x === undefined || y === undefined || z === undefined) return undefined;
    if (distance === undefined || turn === undefined || tilt === undefined) return undefined;
    return { x, y, z, distance, turn, tilt };
}

export const ZOOM_KEYS = ['lands', 'parks', 'clips'] as const;

function zoomsFrom(text: string): Partial<Zooms> | undefined {
    const values = text.split('_');
    const found = ZOOM_KEYS.flatMap((key, i) => {
        const value = within(values[i] ?? '', 10, 260);
        return value === undefined ? [] : [[key, value] as const];
    });
    return found.length ? Object.fromEntries(found) : undefined;
}

type Reader = (text: string) => Partial<DevSettings>;

const READERS: Readonly<Record<string, Reader>> = {
    t: (text) => ({ time: within(text, 946_684_800_000, 4_102_444_800_000) }),
    r: (text) => ({ rate: oneOf<number>(RATES, within(text, 0, 3600)) }),
    p: (text) => ({ pace: within(text, 0, 8) }),
    c: (text) => ({ cloud: within(text, 0, 1) }),
    rain: (text) => ({ rain: within(text, 0, 1) }),
    q: (text) => ({ level: oneOf(Object.keys(LEVELS) as Level[], text) }),
    x: (text) => ({ ratio: within(text, 0.25, 3) }),
    g: (text) => ({ guests: within(text, 0, 1) }),
    v: (text) => ({ cars: within(text, 0, 1) }),
    l: (text) => ({ lamps: oneOf(['on', 'off'] as const, text) }),
    w: (text) => ({ waits: waitsFrom(text) }),
    h: (text) => ({ hidden: someOf(LAYERS, text) }),
    off: (text) => ({ off: someOf(SWITCHES, text) }),
    film: () => ({ film: true }),
    wire: () => ({ wire: true }),
    nofog: () => ({ noFog: true }),
    m: (text) => ({ mickeyPace: within(text, 0, 4) }),
    s: (text) => ({ season: oneOf(SEASONS, text) }),
    z: (text) => ({ zooms: zoomsFrom(text) }),
    at: (text) => ({ camera: cameraFrom(text) }),
};

export function decodeSettings(value: string): DevSettings {
    const settings: Record<string, unknown> = {};
    for (const entry of value.slice(0, LONGEST).split('*')) {
        const [name = '', ...rest] = entry.split('_');
        const read = Object.hasOwn(READERS, name) ? READERS[name] : undefined;
        for (const [key, found] of Object.entries(read?.(rest.join('_')) ?? {})) {
            if (found !== undefined) settings[key] = found;
        }
    }
    return settings as DevSettings;
}

const short = (value: number) => String(Math.round(value * 1000) / 1000);

function waitsText(waits: Waits): string {
    if (waits.kind === 'closed') return 'closed';
    return waits.kind === 'random' ? `r${waits.seed}` : String(waits.minutes);
}

export function encodeSettings(s: DevSettings): string {
    const entries: readonly (readonly [string, string | number | undefined])[] = [
        ['t', s.time && Math.round(s.time)],
        ['r', s.rate],
        ['p', s.pace],
        ['c', s.cloud],
        ['rain', s.rain],
        ['q', s.level],
        ['x', s.ratio],
        ['g', s.guests],
        ['v', s.cars],
        ['l', s.lamps],
        ['w', s.waits && waitsText(s.waits)],
        ['h', s.hidden?.join('.') || undefined],
        ['off', s.off?.join('.') || undefined],
        ['film', s.film && ''],
        ['wire', s.wire && ''],
        ['nofog', s.noFog && ''],
        ['m', s.mickeyPace],
        ['s', s.season],
        ['z', s.zooms && ZOOM_KEYS.map((key) => s.zooms?.[key] ?? '').join('_')],
        ['at', s.camera && CAMERA.map(([key]) => short(s.camera?.[key] ?? 0)).join('_')],
    ];
    return entries
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => (value === '' ? name : `${name}_${value}`))
        .join('*');
}

function tunedRides(waits: Waits): readonly RideLook[] {
    if (waits.kind === 'closed') return RIDES.map(({ id }) => ({ id, kind: 'closed' }));
    const random = createRandom(waits.kind === 'random' ? waits.seed : 1);
    return RIDES.map(({ id }) => {
        const minutes = waits.kind === 'all' ? waits.minutes : Math.floor(random() * 25) * 5;
        return { id, kind: 'wait', minutes };
    });
}

export function tunedDress(usual: Dress, { season }: DevSettings): Dress {
    if (!season) return usual;
    if (season === 'none') return { season: undefined, mansion: false, smallWorld: false };
    return { season, mansion: season !== 'lunar', smallWorld: season === 'winter' };
}

export function tunedPark(now: ParkNow, settings: DevSettings): ParkNow {
    const { waits, cloud, rain, lamps, guests, cars } = settings;
    return {
        ...now,
        ...(waits && { rides: tunedRides(waits) }),
        // Rain falls from a covered sky, unless the clouds are set as well.
        ...(rain !== undefined && { rain, wet: rain && 1, cloud: rain ? 1 : now.cloud }),
        ...(cloud !== undefined && { cloud }),
        ...(lamps && { lamps: lamps === 'on' ? 1 : 0 }),
        ...(guests !== undefined && {
            crowds: { dl: guests, dca: guests },
            downtown: guests,
            parked: guests,
        }),
        ...(cars !== undefined && { traffic: { ...now.traffic, level: cars } }),
    };
}
