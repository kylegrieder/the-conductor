import type { Park, ParkSnapshot, Show } from '../shared/contract';
import type { RideAlongKey } from './ride-alongs';
import { USUAL_VOLUMES, type Volumes } from './volume';

export type Intro = 'none' | 'card' | 'opening';

export interface AppState {
    readonly snapshot: ParkSnapshot | undefined;
    readonly now: number;
    readonly status: string;
    // The park the camera has flown to, or neither for the whole resort.
    readonly park: Park | undefined;
    readonly film: boolean;
    readonly music: boolean;
    readonly noise: boolean;
    readonly volumes: Volumes;
    // Whether the columns of the waits stand over the park, and the names of the rides.
    readonly towers: boolean;
    readonly labels: boolean;
    // Whether the little windows onto videos of the park are showing.
    readonly clips: boolean;
    // Whether the map lies flat with north up, and one finger slides it.
    readonly flat: boolean;
    // Whether the park is drawn more plainly and less often, to spare the battery.
    readonly saver: boolean;
    readonly mickey: boolean;
    // Whether he stays away until he is asked something, unless the visitor has chosen for themselves.
    readonly shy: boolean;
    // Whether his speech bubble is open, and how many facts he has been asked for.
    readonly telling: boolean;
    readonly facts: number;
    // Whether an answer to a question is on its way.
    readonly asking: boolean;
    readonly intro: Intro;
    // The moment on the timeline, or undefined to stay with the present.
    readonly at: number | undefined;
    readonly playing: 'day' | 'rest' | 'show' | undefined;
    // How many times faster than life a replay runs, or whether it fits a whole day into a moment.
    readonly replay: 12 | 60 | 'day';
    // What the visitor has picked to replay, while a speed is still to be picked.
    readonly choosing: 'day' | 'rest' | undefined;
    // The parade or show that the visitor chose to watch.
    readonly watching: Show | undefined;
    // Whether the camera is still where it flew to for that show.
    readonly seated: boolean;
    readonly panel:
        'ask' | 'hood' | 'ride' | 'credits' | 'calendar' | 'records' | 'changes' | undefined;
    // Which of the menus is open.
    readonly menu: 'main' | 'filters' | 'replay' | undefined;
    // Whether everything but the park itself is hidden.
    readonly bare: boolean;
    // The ride that the visitor is aboard, for as long as everything else is hidden.
    readonly riding: RideAlongKey | undefined;
    // Whether the opening tip and map credit have had their time.
    readonly greeted: boolean;
    // Whether the words under the title are showing.
    readonly details: boolean;
    // Whether the timeline is one line, without its graph.
    readonly slim: boolean;
    // The land the camera has flown to, by its name on the map.
    readonly area: string | undefined;
    // The ride the camera has flown to.
    readonly ride: string | undefined;
    readonly route: readonly string[];
    // Counts flights, so flying to the same ride again still moves the camera.
    readonly flights: number;
}

// One shared value, so clearing an empty route is not mistaken for a change.
export const NO_ROUTE: readonly string[] = [];

export const freshState = (now: number, status = ''): AppState => ({
    snapshot: undefined,
    now,
    status,
    park: undefined,
    area: undefined,
    film: false,
    music: false,
    noise: false,
    volumes: USUAL_VOLUMES,
    towers: true,
    labels: true,
    clips: true,
    flat: false,
    saver: false,
    mickey: true,
    shy: false,
    telling: false,
    facts: 0,
    asking: false,
    intro: 'none',
    at: undefined,
    playing: undefined,
    replay: 12,
    choosing: undefined,
    watching: undefined,
    seated: false,
    panel: undefined,
    menu: undefined,
    bare: false,
    riding: undefined,
    greeted: false,
    details: true,
    slim: false,
    ride: undefined,
    route: NO_ROUTE,
    flights: 0,
});

// A phone has room for little besides the park, so everything else starts out of its way.
export const PHONE_START = {
    details: false,
    greeted: true,
    mickey: false,
    shy: true,
    slim: true,
} as const satisfies Partial<AppState>;

export const seesMickey = ({ mickey, shy, panel }: AppState): boolean =>
    mickey || (shy && panel === 'ask');

export interface Store<T> {
    get(): T;
    set(change: Partial<T>): void;
    subscribe(listener: (state: T) => void): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
    let state = initial;
    const listeners = new Set<(state: T) => void>();
    return {
        get: () => state,
        set(change) {
            const next = { ...state, ...change };
            const keys = Object.keys(change) as (keyof T)[];
            if (keys.every((key) => Object.is(state[key], next[key]))) return;
            state = next;
            listeners.forEach((listener) => listener(state));
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
    };
}
