import type { GuideStatus } from '../shared/guide';
import { aboard } from './ride-alongs';
import type { AppState, Store } from './store';

interface Shown {
    stop(): void;
}
type Show = (store: Store<AppState>) => Shown;

export interface Part {
    readonly isWanted: (state: AppState) => boolean;
    readonly load: () => Promise<Show>;
    // What to go back to when it cannot be fetched, so that the next press tries again.
    readonly unwanted: Partial<AppState>;
    // For what most visitors never open.
    readonly onlyWhenWanted?: boolean;
}

export const RIDE_DETAILS: Part = {
    isWanted: ({ panel }) => panel === 'ride',
    load: async () => (await import('./ride-panel')).showRide,
    unwanted: { panel: undefined },
};
export const RIDING_BAR: Part = {
    isWanted: (state) => aboard(state) !== undefined,
    load: async () => (await import('./ride-hud')).showRideHud,
    // Without the bar there would be no way off.
    unwanted: { bare: false, riding: undefined },
    onlyWhenWanted: true,
};
export const CROWD_CALENDAR: Part = {
    isWanted: ({ panel }) => panel === 'calendar',
    load: async () => (await import('./crowd-panel')).showCrowds,
    unwanted: { panel: undefined },
};
export const RECORD_BOOK: Part = {
    isWanted: ({ panel }) => panel === 'records',
    load: async () => (await import('./record-panel')).showRecords,
    unwanted: { panel: undefined },
};
export const CHANGES: Part = {
    isWanted: ({ panel }) => panel === 'changes',
    load: async () => (await import('./change-log-panel')).showChanges,
    unwanted: { panel: undefined },
    onlyWhenWanted: true,
};
export const MICKEYS_FACTS: Part = {
    isWanted: ({ telling }) => telling,
    load: async () => (await import('./mickey-bubble')).showBubble,
    unwanted: { telling: false },
};

export const askMickey = (status: Promise<GuideStatus>, calm: boolean): Part => ({
    isWanted: ({ panel }) => panel === 'ask',
    load: async () => {
        const [{ showGuide }, known] = await Promise.all([import('./guide-panel'), status]);
        return (store) => showGuide(store, calm, known);
    },
    unwanted: { panel: undefined },
    onlyWhenWanted: true,
});

// Long enough for the park itself to have arrived first.
const FETCH_ANYWAY_MS = 5000;

// A part of the page that is downloaded after the park, or as soon as the visitor asks for it.
export function showLater(
    store: Store<AppState>,
    { isWanted, load, unwanted, onlyWhenWanted }: Part,
    tell: (note: string) => void,
): Shown {
    let shown: Shown | undefined;
    let [asking, stopped, failed] = [false, false, false];

    async function ask(): Promise<void> {
        if (asking || shown || stopped) return;
        asking = true;
        try {
            const show = await load();
            // Stopping can happen while it is on its way.
            if (stopped) return;
            shown = show(store);
            if (failed) tell('');
        } catch (error) {
            console.warn('A part of the page did not arrive', error);
            if (!stopped && isWanted(store.get())) {
                failed = true;
                tell('That did not arrive. Please try again.');
                store.set(unwanted);
            }
        } finally {
            asking = false;
        }
    }

    const askIfWanted = (state: AppState) => {
        if (isWanted(state)) void ask();
    };
    const stopAsking = store.subscribe(askIfWanted);
    const anyway = onlyWhenWanted ? undefined : setTimeout(() => void ask(), FETCH_ANYWAY_MS);
    askIfWanted(store.get());
    return {
        stop() {
            stopped = true;
            clearTimeout(anyway);
            stopAsking();
            shown?.stop();
        },
    };
}
