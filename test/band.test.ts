import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createPlayer } from '../page/band';

const heard = { voices: 0, resumed: 0, suspended: 0, closed: 0, refuse: false };

class Node {
    readonly gain = {
        setTargetAtTime: vi.fn(),
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
    };
    connect = (next: unknown) => next;
    start = vi.fn();
    stop = vi.fn();
}

class Voice extends Node {
    constructor() {
        super();
        heard.voices++;
    }
}

class Context {
    state = 'suspended';
    currentTime = 0;
    sampleRate = 8;
    destination = new Node();
    createBuffer = (_: number, length: number) => ({ length, copyToChannel: vi.fn() });
    async resume(): Promise<void> {
        if (heard.refuse) throw new Error('No sound here');
        heard.resumed++;
        this.state = 'running';
    }
    async suspend(): Promise<void> {
        heard.suspended++;
        this.state = 'suspended';
    }
    async close(): Promise<void> {
        heard.closed++;
    }
}

const wanted = { playing: true, average: 20, rain: 0 };

beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(heard, { voices: 0, resumed: 0, suspended: 0, closed: 0, refuse: false });
    vi.stubGlobal('AudioContext', Context);
    vi.stubGlobal('OscillatorNode', Voice);
    for (const kind of ['BiquadFilterNode', 'GainNode', 'AudioBufferSourceNode'])
        vi.stubGlobal(kind, Node);
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('the band', () => {
    it('makes no sound until it is asked to', async () => {
        const player = createPlayer();
        await player.play({ ...wanted, playing: false });
        vi.advanceTimersByTime(1000);
        expect(heard).toMatchObject({ voices: 0, resumed: 0 });
    });

    it('plays, and falls silent again', async () => {
        const player = createPlayer();
        await player.play(wanted);
        vi.advanceTimersByTime(200);
        expect(heard.voices).toBeGreaterThan(0);
        await player.play({ ...wanted, playing: false });
        const before = heard.voices;
        vi.advanceTimersByTime(1000);
        expect(heard).toMatchObject({ voices: before, suspended: 1 });
        player.stop();
        expect(heard.closed).toBe(1);
    });

    it('starts only once while it goes on playing', async () => {
        const player = createPlayer();
        await player.play(wanted);
        await player.play({ ...wanted, average: 40 });
        expect(heard.resumed).toBe(1);
        player.stop();
    });

    it('says so when the browser refuses', async () => {
        heard.refuse = true;
        const player = createPlayer();
        await expect(player.play(wanted)).rejects.toThrow('No sound here');
        await player.play({ ...wanted, playing: false });
        expect(vi.getTimerCount()).toBe(0);
    });

    it('can be stopped twice, and leaves nothing running', async () => {
        const player = createPlayer();
        await player.play(wanted);
        player.stop();
        player.stop();
        expect(heard.closed).toBe(1);
        expect(vi.getTimerCount()).toBe(0);
    });
});
