import { parkNow, type ParkNow } from '../shared/park-now';
import { createPlayer } from './band';
import type { Ear, RideSpot } from './listening';
import type { ParkNoise } from './park-noise';
import type { AppState, Store } from './store';
import { earshot } from './volume';

// A touch counts only as it lifts, and some assistive technology sends nothing but a click.
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'click'] as const;
// Often enough that what is heard glides along with the camera.
const LISTEN_MS = 200;

export interface Sound {
    // From here on, what is heard depends on where the camera is.
    follow(ear: () => Ear, rides: readonly RideSpot[]): void;
    stop(): void;
}

interface Listener {
    readonly ear: () => Ear;
    readonly rides: readonly RideSpot[];
}

const loadHearing = () => import('./hearing');
type Hearing = Awaited<ReturnType<typeof loadHearing>>;

function createNoisePlayer() {
    let context: AudioContext | undefined;
    let noise: ParkNoise | undefined;
    return {
        // Phones allow sound only from the press itself, so the rest is fetched after this.
        async play(playing: boolean): Promise<void> {
            if (!playing) {
                noise?.hush();
                return context?.suspend();
            }
            context ??= new AudioContext();
            await context.resume();
        },
        set({ createParkNoise, fetchRecording }: Hearing, ...sounds: Parameters<ParkNoise['set']>) {
            if (context?.state !== 'running') return;
            noise ??= createParkNoise(context, fetchRecording);
            noise.set(...sounds);
        },
        stop() {
            void context?.close();
            [context, noise] = [undefined, undefined];
        },
    };
}

export function startSound(store: Store<AppState>): Sound {
    const player = createPlayer(async (place) => {
        const { createTune, songsOf } = await import('./songs');
        return createTune(songsOf(place));
    });
    const noises = createNoisePlayer();
    const gestures = new AbortController();
    // Browsers refuse audio before a press or a key, so sound left on waits for one.
    let woken = navigator.userActivation?.hasBeenActive === true;
    let hearing: Hearing | undefined;
    let listener: Listener | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let playing = { music: false, noise: false };
    let park: ParkNow | undefined;
    let { volumes } = store.get();

    async function attempt(name: 'music' | 'noise', start: () => Promise<void>): Promise<void> {
        try {
            await start();
        } catch (error) {
            // Everything asked for while one download failed fails with it, and once is enough.
            if (!store.get()[name]) return;
            store.set({ [name]: false });
            throw new Error(`The ${name} could not start`, { cause: error });
        }
    }

    function hear(): void {
        if (!park) return;
        const { average, rain } = park;
        const heard = hearing && listener && { ear: listener.ear(), ...hearing };
        const mix = heard?.musicAt(heard.ear);
        const music = {
            playing: playing.music,
            average,
            volume: volumes.music,
            ...(mix && { mix }),
        };
        void attempt('music', () => player.play(music));
        if (playing.noise && heard && listener)
            noises.set(
                heard,
                heard.noisesAt(heard.ear, park, listener.rides),
                rain * earshot(heard.ear.distance),
                volumes.noise,
            );
    }

    async function fetchHearing(): Promise<void> {
        if (!hearing && (playing.music || playing.noise)) hearing = await loadHearing();
    }

    function update({ snapshot, now, at, music, noise, ...state }: AppState): void {
        volumes = state.volumes;
        const isHeard = woken && !document.hidden;
        const before = playing;
        playing = { music: isHeard && music, noise: isHeard && noise };
        const isOn = playing.music || playing.noise;
        if (isOn || !park) park = parkNow(snapshot, now, at);
        if (playing.noise !== before.noise) void attempt('noise', () => noises.play(playing.noise));
        hear();
        if (playing.noise) void attempt('noise', fetchHearing);
        // Without it the music of the whole park simply goes on, and the next change asks again.
        else void fetchHearing().catch(() => {});
        if (isOn === (timer !== undefined)) return;
        clearInterval(timer);
        timer = isOn ? setInterval(hear, LISTEN_MS) : undefined;
    }

    const onHide = () => update(store.get());
    const wake = () => {
        // Escape is a key that the browser does not count.
        if (navigator.userActivation?.hasBeenActive === false) return;
        woken = true;
        gestures.abort();
        update(store.get());
    };
    if (!woken) {
        const options = { capture: true, signal: gestures.signal };
        for (const type of GESTURES) document.addEventListener(type, wake, options);
    }
    document.addEventListener('visibilitychange', onHide);
    const stopUpdates = store.subscribe(update);
    return {
        follow(ear, rides) {
            listener = { ear, rides };
        },
        stop() {
            gestures.abort();
            clearInterval(timer);
            document.removeEventListener('visibilitychange', onHide);
            stopUpdates();
            player.stop();
            noises.stop();
        },
    };
}
