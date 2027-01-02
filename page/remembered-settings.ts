import type { AppState } from './store';

const KEY = 'conductor:settings';
// Where the battery saver used to be kept by itself.
const OLD_SAVER = 'conductor:battery-saver';
const NAMES = [
    'towers',
    'labels',
    'clips',
    'mickey',
    'film',
    'music',
    'noise',
    'flat',
    'saver',
    'slim',
] as const;

export type Settings = Partial<Pick<AppState, (typeof NAMES)[number]>>;

// Anything may be in the storage, so only what reads as a choice is taken.
function parsed(text: string | null): Settings {
    let found: unknown;
    try {
        found = JSON.parse(text ?? '');
    } catch {
        return {};
    }
    if (typeof found !== 'object' || found === null) return {};
    const record = found as Record<string, unknown>;
    // One button used to turn on everything that could be heard.
    if (typeof record.sound === 'boolean') record.music ??= record.sound;
    return Object.fromEntries(
        NAMES.flatMap((name) =>
            typeof record[name] === 'boolean' ? [[name, record[name]] as const] : [],
        ),
    );
}

// Browsers that block storage throw here, and simply forget the choices.
export function rememberedSettings(): Settings {
    try {
        const kept = parsed(localStorage.getItem(KEY));
        if (localStorage.getItem(OLD_SAVER) === null) return kept;
        const moved = { saver: true, ...kept };
        localStorage.setItem(KEY, JSON.stringify(moved));
        localStorage.removeItem(OLD_SAVER);
        return moved;
    } catch {
        return {};
    }
}

// Called only for what the visitor pressed, never for what the page switches by itself.
export function rememberChoice(button: string, change: Partial<AppState>): void {
    const name = NAMES.find((each) => each === button);
    const on = name && change[name];
    if (name === undefined || on === undefined) return;
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...rememberedSettings(), [name]: on }));
    } catch {
        /* The choice still holds for this visit. */
    }
}

export function restoredState(followsLink: boolean): Partial<AppState> {
    const { film, ...rest } = rememberedSettings();
    return {
        ...rest,
        // A shared link says for itself how it is to look.
        ...(film !== undefined && !followsLink && { film }),
        // Whoever has shown or hidden Mickey decides from then on.
        ...(rest.mickey !== undefined && { shy: false }),
    };
}
