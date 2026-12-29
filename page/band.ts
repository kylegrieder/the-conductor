import { beatLength, notesFor, type Note } from './tune';

const LOUDNESS = 0.9;
const LOOK_AHEAD = 0.25;
const CHECK_MS = 80;
const RAIN_LOUDNESS = 0.05;
const RAIN_FADE_SECONDS = 0.6;

export interface Playing {
    readonly playing: boolean;
    // How busy the park is, in the minutes of an average wait.
    readonly average: number;
    readonly rain: number;
}

export interface Player {
    // Fails when the browser refuses to make a sound.
    play(wanted: Playing): Promise<void>;
    stop(): void;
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

function createBand() {
    const context = new AudioContext();
    // Old speakers had no high notes, and the tune is easier on the ears without them.
    const speaker = new BiquadFilterNode(context, { type: 'lowpass', frequency: 3200 });
    speaker.connect(new GainNode(context, { gain: LOUDNESS })).connect(context.destination);
    const rain = new GainNode(context, { gain: 0 });
    const patter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1900, Q: 0.4 });
    const drops = hiss(context);
    drops.connect(patter).connect(rain).connect(context.destination);
    drops.start();
    return {
        context,
        setRain(hard: number): void {
            const loudness = RAIN_LOUDNESS * Math.sqrt(hard);
            rain.gain.setTargetAtTime(loudness, context.currentTime, RAIN_FADE_SECONDS);
        },
        play({ pitch, length, volume, shape, late }: Note, at: number): void {
            const start = at + late;
            const voice = new OscillatorNode(context, { type: shape, frequency: pitch });
            const loudness = new GainNode(context, { gain: 0 });
            loudness.gain.setValueAtTime(volume, start);
            loudness.gain.exponentialRampToValueAtTime(0.0001, start + length);
            voice.connect(loudness).connect(speaker);
            voice.start(start);
            voice.stop(start + length);
        },
    };
}

export function createPlayer(): Player {
    let band: ReturnType<typeof createBand> | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let [average, beat, next] = [0, 0, 0];

    function playAhead(): void {
        if (band?.context.state !== 'running') return;
        const { currentTime } = band.context;
        // After a pause the missed beats are dropped, or they would all play at once.
        next = Math.max(next, currentTime + 0.03);
        while (next < currentTime + LOOK_AHEAD) {
            for (const note of notesFor(beat, average, Math.random)) band.play(note, next);
            next += beatLength(average);
            beat++;
        }
    }

    return {
        async play({ playing, rain, ...wanted }) {
            average = wanted.average;
            band?.setRain(rain);
            if (playing === (timer !== undefined)) return;
            clearInterval(timer);
            timer = playing ? setInterval(playAhead, CHECK_MS) : undefined;
            if (playing) {
                band ??= createBand();
                band.setRain(rain);
                await band.context.resume();
            } else await band?.context.suspend();
        },
        stop() {
            clearInterval(timer);
            void band?.context.close();
            [timer, band] = [undefined, undefined];
        },
    };
}
