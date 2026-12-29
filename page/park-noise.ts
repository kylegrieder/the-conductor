import type { Heard } from './listening';
import type { Recording } from './noises';

const LOUDNESS = 0.45;
const RAIN_LOUDNESS = 0.05;
const FADE_SECONDS = 0.5;
const RETRY_SECONDS = 30;
// Encoders add silence at both ends, so each loop has a little more than its whole seconds.
const LOOP_START = 0.2;

export interface ParkNoise {
    set(heard: readonly Heard[], rain: number): void;
}

interface Channel {
    readonly gain: GainNode;
    readonly side: StereoPannerNode;
    source: AudioBufferSourceNode | undefined;
    next: number;
}

// Two seconds of hiss, played round and round.
function hiss(context: AudioContext): AudioBufferSourceNode {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    buffer.copyToChannel(
        Float32Array.from({ length: buffer.length }, () => Math.random() * 2 - 1),
        0,
    );
    return new AudioBufferSourceNode(context, { buffer, loop: true });
}

function createRain(context: AudioContext): (hard: number) => void {
    const rain = new GainNode(context, { gain: 0 });
    const patter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1900, Q: 0.4 });
    const drops = hiss(context);
    drops.connect(patter).connect(rain).connect(context.destination);
    drops.start();
    return (hard) => {
        const loudness = RAIN_LOUDNESS * Math.sqrt(hard);
        rain.gain.setTargetAtTime(loudness, context.currentTime, FADE_SECONDS);
    };
}

// Fetches each recording the first time that it is wanted.
function createShelf(context: AudioContext, load: (name: Recording) => Promise<ArrayBuffer>) {
    const ready = new Map<Recording, AudioBuffer>();
    const waits = new Map<Recording, number>();
    async function fetchOne(name: Recording): Promise<void> {
        waits.set(name, Infinity);
        try {
            ready.set(name, await context.decodeAudioData(await load(name)));
        } catch {
            // The rest of the park can be heard without it.
            waits.set(name, context.currentTime + RETRY_SECONDS);
        }
    }
    return (name: Recording): AudioBuffer | undefined => {
        const found = ready.get(name);
        if (!found && context.currentTime >= (waits.get(name) ?? 0)) void fetchOne(name);
        return found;
    };
}

const between = ([least, most]: readonly [number, number]) =>
    least + Math.random() * (most - least);

export function createParkNoise(
    context: AudioContext,
    load: (name: Recording) => Promise<ArrayBuffer>,
): ParkNoise {
    const channels = new Map<string, Channel>();
    const everything = new GainNode(context, { gain: LOUDNESS });
    everything.connect(context.destination);
    const setRain = createRain(context);
    const take = createShelf(context, load);

    function open({ every }: Heard): Channel {
        const gain = new GainNode(context, { gain: 0 });
        const side = new StereoPannerNode(context);
        gain.connect(side).connect(everything);
        // Arriving somewhere should not take a whole wait to be heard.
        const next = context.currentTime + (every ? Math.random() * 0.4 * every[0] : 0);
        return { gain, side, source: undefined, next };
    }

    function start(channel: Channel, buffer: AudioBuffer, every: Heard['every']): void {
        // The same recording at a slightly different speed is harder to recognise.
        const playbackRate = every ? between([0.94, 1.06]) : 1;
        const loopEnd = LOOP_START + Math.floor(buffer.duration);
        const loop = every ? {} : { loop: true, loopStart: LOOP_START, loopEnd };
        const source = new AudioBufferSourceNode(context, { buffer, playbackRate, ...loop });
        source.connect(channel.gain);
        source.start();
        channel.source = source;
        if (every) channel.next = context.currentTime + buffer.duration + between(every);
    }

    return {
        set(heard, rain) {
            const { currentTime } = context;
            setRain(rain);
            const keys = new Set(heard.map(({ key }) => key));
            for (const [key, { gain, source }] of channels) {
                if (keys.has(key)) continue;
                gain.gain.setTargetAtTime(0, currentTime, FADE_SECONDS);
                source?.stop(currentTime + FADE_SECONDS * 6);
                channels.delete(key);
            }
            for (const each of heard) {
                const channel = channels.get(each.key) ?? open(each);
                channels.set(each.key, channel);
                channel.gain.gain.setTargetAtTime(each.loudness, currentTime, FADE_SECONDS);
                channel.side.pan.setTargetAtTime(each.pan, currentTime, FADE_SECONDS);
                const buffer = take(each.recording);
                const isDue = each.every ? currentTime >= channel.next : !channel.source;
                if (buffer && isDue) start(channel, buffer, each.every);
            }
        },
    };
}
