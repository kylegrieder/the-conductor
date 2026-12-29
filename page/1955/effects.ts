import { createPlayer } from '../band';
import { crowdAt } from './last-day';

const COLOUR = 'conductor:1955-in-colour';
// What a full park sounds like, where today's page goes by the waits.
const BUSIEST = 40;

// Private windows and full disks refuse storage, and then the film is simply back next time.
export function wantsFilm(): boolean {
    try {
        return localStorage.getItem(COLOUR) === null;
    } catch {
        return true;
    }
}

export function rememberFilm(film: boolean): void {
    try {
        if (film) localStorage.removeItem(COLOUR);
        else localStorage.setItem(COLOUR, 'yes');
    } catch {
        return;
    }
}

export interface Effects {
    readonly film: () => boolean;
    setMoment(ms: number): void;
    // Closes the menu, and says whether it was open.
    close(): boolean;
    // Turns everything off for good, once there is no park left to look at.
    stop(): void;
}

const press = (node: HTMLElement, pressed: boolean) => {
    node.setAttribute('aria-pressed', String(pressed));
};

function createSound(button: HTMLElement, moment: number) {
    const player = createPlayer(async () => {
        const { createTune, MAIN_STREET_1955 } = await import('../songs');
        return createTune(MAIN_STREET_1955);
    });
    let [sound, average] = [false, crowdAt(moment) * BUSIEST];
    async function play(): Promise<void> {
        press(button, sound);
        try {
            await player.play({ playing: sound && !document.hidden, average, rain: 0 });
        } catch (error) {
            sound = false;
            press(button, false);
            // Lets go of the band too, so that another press starts afresh.
            await player.play({ playing: false, average, rain: 0 });
            throw new Error('The sound could not start', { cause: error });
        }
    }
    return {
        play,
        toggle() {
            sound = !sound;
            void play();
        },
        setMoment(ms: number) {
            average = crowdAt(ms) * BUSIEST;
            void play();
        },
        stop() {
            sound = false;
            press(button, false);
            player.stop();
        },
    };
}

function find(selector: string): HTMLElement {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
}

export function showEffects(moment: number, onFilm: (film: boolean) => void): Effects {
    const [opener, menu] = [find('#filter-button'), find('#filters')];
    const [filmButton, soundButton] = [find('#film'), find('#sound')];
    const sound = createSound(soundButton, moment);
    let film = wantsFilm();
    const showFilm = () => {
        press(filmButton, film);
        document.body.classList.toggle('filmed', film);
    };
    const isOpen = () => opener.getAttribute('aria-expanded') === 'true';
    const setOpen = (open: boolean) => opener.setAttribute('aria-expanded', String(open));
    const listeners = new AbortController();
    const { signal } = listeners;
    opener.addEventListener('click', () => setOpen(!isOpen()), { signal });
    const setFilm = (wanted: boolean) => {
        film = wanted;
        rememberFilm(film);
        showFilm();
        onFilm(film);
    };
    filmButton.addEventListener('click', () => setFilm(!film), { signal });
    find('#in-colour').addEventListener(
        'click',
        () => {
            // This button goes with the film, so the keyboard is taken to where it can come back.
            opener.focus({ preventScroll: true });
            setFilm(false);
        },
        { signal },
    );
    soundButton.addEventListener('click', sound.toggle, { signal });
    // The map keeps its touches to itself, so these are caught on the way down.
    document.addEventListener(
        'pointerdown',
        ({ target }) => {
            if (target instanceof Node && !opener.contains(target) && !menu.contains(target))
                setOpen(false);
        },
        { signal, capture: true },
    );
    document.addEventListener('visibilitychange', () => void sound.play(), { signal });
    showFilm();
    return {
        film: () => film,
        setMoment: sound.setMoment,
        close() {
            if (!isOpen()) return false;
            if (menu.contains(document.activeElement)) opener.focus({ preventScroll: true });
            setOpen(false);
            return true;
        },
        stop() {
            listeners.abort();
            sound.stop();
            setOpen(false);
            opener.hidden = true;
            document.body.classList.remove('filmed');
        },
    };
}
