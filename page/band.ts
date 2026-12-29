import type { Note, Tune } from './tune';
import { DEFAULT_VOLUME, loudnessOf } from './volume';

// At full volume, which leaves room for whatever else the visitor is listening to.
const LOUDNESS = 0.45;
const LOOK_AHEAD = 0.25;
const CHECK_MS = 80;
const FADE_SECONDS = 0.3;
const VOLUME_SECONDS = 0.05;
const WHOLE_PARK: readonly Playlist[] = [{ place: undefined, loudness: 1 }];

export interface Playlist {
    // The land whose songs these are, or none for those of the whole park.
    readonly place: string | undefined;
    readonly loudness: number;
}

export interface Playing {
    readonly playing: boolean;
    // How busy the park is, in the minutes of an average wait.
    readonly average: number;
    // From 0 to 1, as the visitor has set it.
    readonly volume?: number;
    // Everything to be heard at once, or only the songs of the whole park.
    readonly mix?: readonly Playlist[];
}

export interface Player {
    // Fails when the browser refuses to make a sound.
    play(wanted: Playing): Promise<void>;
    stop(): void;
}

function createBand() {
    const context = new AudioContext();
    // Old speakers had no high notes, and the tune is easier on the ears without them.
    const speaker = new BiquadFilterNode(context, { type: 'lowpass', frequency: 3200 });
    const master = new GainNode(context, { gain: 0 });
    speaker.connect(master).connect(context.destination);
    let loudness = 0;
    return {
        context,
        setVolume(volume: number): void {
            const wanted = LOUDNESS * loudnessOf(volume);
            if (wanted === loudness) return;
            loudness = wanted;
            master.gain.setTargetAtTime(wanted, context.currentTime, VOLUME_SECONDS);
        },
        createStand(): GainNode {
            const stand = new GainNode(context, { gain: 0 });
            stand.connect(speaker);
            return stand;
        },
        play({ pitch, length, volume, shape, held }: Note, start: number, stand: GainNode): void {
            const voice = new OscillatorNode(context, { type: shape, frequency: pitch });
            const loudness = new GainNode(context, { gain: 0 });
            loudness.gain.setValueAtTime(0, start);
            // A note that starts at full volume clicks.
            loudness.gain.linearRampToValueAtTime(volume, start + (held ? 0.03 : 0.004));
            if (held) loudness.gain.setValueAtTime(volume, start + length * 0.75);
            loudness.gain.exponentialRampToValueAtTime(0.0001, start + length);
            voice.connect(loudness).connect(stand);
            voice.start(start);
            voice.stop(start + length);
        },
    };
}

interface Group {
    readonly stand: GainNode;
    readonly ready: Promise<void>;
    tune?: Tune;
    beat: number;
    next: number;
    loudness: number;
}

export function createPlayer(load: (place?: string) => Promise<Tune>): Player {
    const groups = new Map<string | undefined, Group>();
    let band: ReturnType<typeof createBand> | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let average = 0;

    function playAhead(): void {
        if (band?.context.state !== 'running') return;
        const { currentTime } = band.context;
        for (const group of groups.values()) {
            if (!group.tune || group.loudness === 0) continue;
            // After a pause the missed beats are dropped, or they would all play at once.
            group.next = Math.max(group.next, currentTime + 0.03);
            while (group.next < currentTime + LOOK_AHEAD) {
                const { notes, seconds } = group.tune(group.beat, average);
                for (const note of notes) band.play(note, group.next, group.stand);
                group.next += seconds;
                group.beat++;
            }
        }
    }

    function gather(place: string | undefined, stand: GainNode): Group {
        const songs = load(place).then(
            (tune) => {
                group.tune = tune;
            },
            (error: unknown) => {
                groups.delete(place);
                stand.disconnect();
                throw error;
            },
        );
        const group: Group = { stand, ready: songs, beat: 0, next: 0, loudness: 0 };
        groups.set(place, group);
        return group;
    }

    // Each land's band keeps its place in its song while the visitor is elsewhere.
    async function blend(mix: readonly Playlist[]): Promise<void> {
        if (!band) return;
        const { context, createStand } = band;
        const wanted = mix.map(({ place, loudness }) => {
            const group = groups.get(place) ?? gather(place, createStand());
            return { group, loudness };
        });
        for (const group of groups.values()) {
            const loudness = wanted.find((each) => each.group === group)?.loudness ?? 0;
            if (loudness === group.loudness) continue;
            group.loudness = loudness;
            group.stand.gain.setTargetAtTime(loudness, context.currentTime, FADE_SECONDS);
        }
        await Promise.all(wanted.map(({ group }) => group.ready));
    }

    return {
        async play({ playing, mix = WHOLE_PARK, volume = DEFAULT_VOLUME, ...wanted }) {
            average = wanted.average;
            if (playing !== (timer !== undefined)) {
                clearInterval(timer);
                timer = playing ? setInterval(playAhead, CHECK_MS) : undefined;
                if (!playing) return band?.context.suspend();
                band ??= createBand();
                // Phones allow sound only from the press itself, so this comes before the songs.
                await band.context.resume();
            }
            if (!playing) return;
            band?.setVolume(volume);
            await blend(mix);
        },
        stop() {
            clearInterval(timer);
            void band?.context.close();
            groups.clear();
            [timer, band] = [undefined, undefined];
        },
    };
}
