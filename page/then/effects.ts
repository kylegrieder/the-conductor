import type { Effects } from './open-page';
import { createPlayer } from '../band';
import type { Ear } from '../listening';
import { createNoisePlayer, loadHearing } from '../noise-player';
import type { Noise } from '../noises';
import { rememberChoice } from '../remembered-settings';
import { awaitPress, startsWithMusic, startsWithNoise } from '../sound-start';
import { earshot, listenToVolumes, rememberedVolumes } from '../volume';

// What a full park sounds like, where today's page goes by the waits.
const BUSIEST = 40;
const LISTEN_MS = 200;

export interface EffectsOfYear {
    // Kept once a visitor has chosen other than the year opens with.
    readonly key: string;
    readonly filmedFirst: boolean;
    readonly songs: 'MAIN_STREET' | 'MAIN_STREET_1955';
    crowdAt(ms: number): number;
    // What could be heard around the parks, where enough is known of it.
    readonly loadNoises?: () => Promise<readonly Noise[]>;
}
type FilmChoice = Pick<EffectsOfYear, 'key' | 'filmedFirst'>;

// Private windows and full disks refuse storage, and then the year opens as it first did.
export function wantsFilm({ key, filmedFirst }: FilmChoice): boolean {
    try {
        return (localStorage.getItem(key) === null) === filmedFirst;
    } catch {
        return filmedFirst;
    }
}

export function rememberFilm({ key, filmedFirst }: FilmChoice, film: boolean): void {
    try {
        if (film === filmedFirst) localStorage.removeItem(key);
        else localStorage.setItem(key, 'yes');
    } catch {
        return;
    }
}

const press = (node: HTMLElement, pressed: boolean) => {
    node.setAttribute('aria-pressed', String(pressed));
};

function createMusic(button: HTMLElement, moment: number, { songs, crowdAt }: EffectsOfYear) {
    const player = createPlayer(async () => {
        const { createTune, ...books } = await import('../songs');
        return createTune(books[songs]);
    });
    let [isOn, average] = [startsWithMusic(), crowdAt(moment) * BUSIEST];
    let volume = rememberedVolumes().music;
    let reaching = 1;
    const awaited = awaitPress(() => {
        woken = true;
        void play();
    });
    let woken = awaited.pressed;
    async function play(): Promise<void> {
        press(button, isOn);
        try {
            const mix = [{ place: undefined, loudness: reaching }];
            await player.play({ playing: isOn && woken && !document.hidden, average, volume, mix });
        } catch (error) {
            isOn = false;
            press(button, false);
            // Lets go of the band too, so that another press starts afresh.
            await player.play({ playing: false, average });
            throw new Error('The music could not start', { cause: error });
        }
    }
    return {
        play,
        toggle() {
            isOn = !isOn;
            rememberChoice('music', { music: isOn });
            void play();
        },
        setVolume(wanted: number) {
            volume = wanted;
            void play();
        },
        setDistance(distance: number) {
            if (earshot(distance) === reaching) return;
            reaching = earshot(distance);
            if (isOn) void play();
        },
        setMoment(ms: number) {
            average = crowdAt(ms) * BUSIEST;
            void play();
        },
        stop() {
            awaited.stop();
            isOn = false;
            press(button, false);
            player.stop();
        },
    };
}

// What the crowd and the rides sound like around the camera, all from fixed places.
function createNoise(
    button: HTMLElement,
    moment: number,
    { crowdAt, loadNoises }: Required<Pick<EffectsOfYear, 'crowdAt' | 'loadNoises'>>,
) {
    const player = createNoisePlayer();
    const fetchAll = async () => {
        const [hearing, noises] = await Promise.all([loadHearing(), loadNoises()]);
        return { hearing, noises };
    };
    let all: Awaited<ReturnType<typeof fetchAll>> | undefined;
    let [isOn, crowd, volume] = [startsWithNoise(), crowdAt(moment), rememberedVolumes().noise];
    let ear: Ear | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const awaited = awaitPress(() => {
        woken = true;
        void play();
    });
    let woken = awaited.pressed;
    function hear(): void {
        if (!all || !ear) return;
        const { hearing, noises } = all;
        const openShare = crowd > 0 ? 1 : 0;
        const now = { crowds: { dl: crowd, dca: crowd }, downtown: crowd, openShare, rides: [] };
        player.set(hearing, hearing.noisesAt(ear, now, [], noises), 0, volume);
    }
    async function play(): Promise<void> {
        press(button, isOn);
        const playing = isOn && woken && !document.hidden;
        clearInterval(timer);
        timer = playing ? setInterval(hear, LISTEN_MS) : undefined;
        try {
            await player.play(playing);
            if (playing) all ??= await fetchAll();
        } catch (error) {
            // Everything asked for while one download failed fails with it, and once is enough.
            if (!isOn) return;
            isOn = false;
            press(button, false);
            clearInterval(timer);
            void player.play(false);
            throw new Error('The park noise could not start', { cause: error });
        }
    }
    return {
        play,
        toggle() {
            isOn = !isOn;
            rememberChoice('noise', { noise: isOn });
            void play();
        },
        setVolume: (wanted: number) => void (volume = wanted),
        setEar: (wanted: Ear) => void (ear = wanted),
        setMoment: (ms: number) => void (crowd = crowdAt(ms)),
        stop() {
            awaited.stop();
            clearInterval(timer);
            isOn = false;
            player.stop();
        },
    };
}

function find(selector: string): HTMLElement {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
}

export const effectsOf =
    (year: EffectsOfYear) =>
    (moment: number, onFilm: (film: boolean) => void): Effects =>
        showEffects(year, moment, onFilm);

// Everything that a year lets visitors hear, behind its buttons and sliders.
function createSounds(year: EffectsOfYear, moment: number, signal: AbortSignal) {
    const musicButton = find('#music');
    const music = createMusic(musicButton, moment, year);
    const { crowdAt, loadNoises } = year;
    const noise = loadNoises && createNoise(find('#noise'), moment, { crowdAt, loadNoises });
    listenToVolumes(
        (name, volume) => (name === 'noise' ? noise : music)?.setVolume(volume),
        signal,
    );
    musicButton.addEventListener('click', music.toggle, { signal });
    if (noise) find('#noise').addEventListener('click', noise.toggle, { signal });
    const play = () => {
        void music.play();
        void noise?.play();
    };
    document.addEventListener('visibilitychange', play, { signal });
    play();
    return {
        setMoment(ms: number) {
            music.setMoment(ms);
            noise?.setMoment(ms);
        },
        setEar(ear: Ear) {
            music.setDistance(ear.distance);
            noise?.setEar(ear);
        },
        stop() {
            music.stop();
            noise?.stop();
        },
    };
}

function showEffects(
    year: EffectsOfYear,
    moment: number,
    onFilm: (film: boolean) => void,
): Effects {
    const [opener, menu] = [find('#filter-button'), find('#filters')];
    const filmButton = find('#film');
    let film = wantsFilm(year);
    const showFilm = () => {
        press(filmButton, film);
        document.body.classList.toggle('filmed', film);
    };
    const isOpen = () => opener.getAttribute('aria-expanded') === 'true';
    const setOpen = (open: boolean) => opener.setAttribute('aria-expanded', String(open));
    const listeners = new AbortController();
    const { signal } = listeners;
    const sounds = createSounds(year, moment, signal);
    opener.addEventListener('click', () => setOpen(!isOpen()), { signal });
    const setFilm = (wanted: boolean) => {
        film = wanted;
        rememberFilm(year, film);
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
    // The map keeps its touches to itself, so these are caught on the way down.
    document.addEventListener(
        'pointerdown',
        ({ target }) => {
            if (target instanceof Node && !opener.contains(target) && !menu.contains(target))
                setOpen(false);
        },
        { signal, capture: true },
    );
    showFilm();
    return {
        film: () => film,
        setMoment: sounds.setMoment,
        setEar: sounds.setEar,
        close() {
            if (!isOpen()) return false;
            if (menu.contains(document.activeElement)) opener.focus({ preventScroll: true });
            setOpen(false);
            return true;
        },
        stop() {
            listeners.abort();
            sounds.stop();
            setOpen(false);
            opener.hidden = true;
            document.body.classList.remove('filmed');
        },
    };
}
