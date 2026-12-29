import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Heard } from '../page/listening';
import { createParkNoise } from '../page/park-noise';

interface Played {
    readonly loop: boolean;
    stopped: boolean;
}
const played: Played[] = [];
const loudness: number[] = [];
const context = {
    currentTime: 0,
    sampleRate: 8,
    destination: {},
    createBuffer: () => ({ copyToChannel: vi.fn(), length: 16, duration: 2 }),
    decodeAudioData: async () => ({ duration: 2 }),
};

class Node {
    readonly gain = { setTargetAtTime: (to: number) => loudness.push(to) };
    readonly pan = { setTargetAtTime: vi.fn() };
    connect = (next: unknown) => next;
    disconnect = vi.fn();
}
class Source extends Node {
    readonly record: Played;
    constructor(_: unknown, { loop = false }: { loop?: boolean }) {
        super();
        this.record = { loop, stopped: false };
    }
    start = () => played.push(this.record);
    stop = () => (this.record.stopped = true);
}

beforeEach(() => {
    played.length = loudness.length = context.currentTime = 0;
    vi.stubGlobal('GainNode', Node);
    vi.stubGlobal('BiquadFilterNode', Node);
    vi.stubGlobal('StereoPannerNode', Node);
    vi.stubGlobal('AudioBufferSourceNode', Source);
});
afterEach(() => vi.unstubAllGlobals());

const crowd: Heard = { key: 'crowd', recording: 'crowd', loudness: 0.5, pan: 0 };
const screams: Heard = { ...crowd, key: 'screams 1', recording: 'screams', every: [10, 20] };
const start = (load = vi.fn(async () => new ArrayBuffer(8))) => ({
    load,
    noise: createParkNoise(context as unknown as AudioContext, load),
});
const settle = async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
};
// The hiss of the rain always runs, and is silent when it is dry.
const recordings = () => played.slice(1);

describe('the noise of the park', () => {
    it('fetches a recording only once it can be heard, and only once', async () => {
        const { noise, load } = start();
        noise.set([], 0, 1);
        expect(load).not.toHaveBeenCalled();
        noise.set([crowd], 0, 1);
        noise.set([crowd], 0, 1);
        await settle();
        noise.set([crowd], 0, 1);
        expect(load).toHaveBeenCalledTimes(1);
        expect(recordings()).toEqual([{ loop: true, stopped: false }]);
    });

    it('lets go of what can no longer be heard', async () => {
        const { noise } = start();
        noise.set([crowd], 0, 1);
        await settle();
        noise.set([crowd], 0, 1);
        noise.set([], 0, 1);
        expect(recordings()[0]?.stopped).toBe(true);
        expect(loudness.at(-1)).toBe(0);
    });

    it('says nothing to the browser while nothing changes', async () => {
        const { noise } = start();
        noise.set([crowd], 0.5, 1);
        const said = loudness.length;
        noise.set([crowd], 0.5, 1);
        expect(loudness).toHaveLength(said);
    });

    it('starts afresh after it was turned off', async () => {
        const { noise } = start();
        noise.set([crowd], 0, 1);
        await settle();
        noise.set([crowd], 0, 1);
        noise.hush();
        expect(recordings()).toEqual([{ loop: true, stopped: true }]);
        noise.set([crowd], 0, 1);
        expect(recordings()).toHaveLength(2);
    });

    it('follows the volume, the rain too', () => {
        const { noise } = start();
        noise.set([], 1, 1);
        const [full = 0] = loudness;
        noise.set([], 1, 0.5);
        expect(loudness.at(-1)).toBeCloseTo(full / 4);
        noise.set([], 1, 0);
        expect(loudness.at(-1)).toBe(0);
    });

    it('leaves a while between one scream and the next', async () => {
        const { noise } = start();
        for (; context.currentTime < 60; context.currentTime += 0.25) {
            noise.set([screams], 0, 1);
            await settle();
        }
        expect(recordings().length).toBeGreaterThanOrEqual(3);
        expect(recordings().length).toBeLessThanOrEqual(7);
        expect(recordings().every(({ loop }) => !loop)).toBe(true);
    });

    it('goes on without a recording that cannot be fetched, and asks again later', async () => {
        const load = vi.fn(async () => new ArrayBuffer(8));
        load.mockRejectedValueOnce(new Error('No connection'));
        const { noise } = start(load);
        noise.set([crowd], 0, 1);
        await settle();
        noise.set([crowd], 0, 1);
        expect(load).toHaveBeenCalledTimes(1);
        context.currentTime = 60;
        noise.set([crowd], 0, 1);
        await settle();
        noise.set([crowd], 0, 1);
        expect(load).toHaveBeenCalledTimes(2);
        expect(recordings()).toHaveLength(1);
    });
});
