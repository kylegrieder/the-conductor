import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createPlayer } from '../page/band';
import { createTune, MAIN_STREET, MAIN_STREET_1955 } from '../page/songs';

const heard = { voices: 0, resumed: 0, suspended: 0, closed: 0, refuse: false, shapes: new Set() };

class Node {
    readonly gain = {
        setTargetAtTime: vi.fn(),
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
    };
    connect = (next: unknown) => next;
    start = vi.fn();
    stop = vi.fn();
}

class Voice extends Node {
    constructor(_: unknown, { type }: { type: string }) {
        super();
        heard.voices++;
        heard.shapes.add(type);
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
    heard.shapes.clear();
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
        const player = createPlayer(async () => createTune(MAIN_STREET));
        await player.play({ ...wanted, playing: false });
        vi.advanceTimersByTime(1000);
        expect(heard).toMatchObject({ voices: 0, resumed: 0 });
    });

    it('plays, and falls silent again', async () => {
        const player = createPlayer(async () => createTune(MAIN_STREET));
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

    it('brings brass to the park of 1955', async () => {
        const player = createPlayer(async () => createTune(MAIN_STREET_1955));
        await player.play(wanted);
        vi.advanceTimersByTime(1000);
        expect(heard.shapes).toContain('sawtooth');
        player.stop();
    });

    it('starts only once while it goes on playing', async () => {
        const player = createPlayer(async () => createTune(MAIN_STREET));
        await player.play(wanted);
        await player.play({ ...wanted, average: 40 });
        expect(heard.resumed).toBe(1);
        player.stop();
    });

    it('says so when the browser refuses', async () => {
        heard.refuse = true;
        const player = createPlayer(async () => createTune(MAIN_STREET));
        await expect(player.play(wanted)).rejects.toThrow('No sound here');
        await player.play({ ...wanted, playing: false });
        expect(vi.getTimerCount()).toBe(0);
    });

    it('starts the browser playing before it has the songs, as phones insist', () => {
        const player = createPlayer(() => new Promise(() => {}));
        void player.play(wanted);
        vi.advanceTimersByTime(1000);
        expect(heard).toMatchObject({ resumed: 1, voices: 0 });
        player.stop();
    });

    it('says so when the songs cannot be fetched, and can try again', async () => {
        const load = vi.fn(async () => createTune(MAIN_STREET));
        load.mockRejectedValueOnce(new Error('No connection'));
        const player = createPlayer(load);
        await expect(player.play(wanted)).rejects.toThrow('No connection');
        await player.play({ ...wanted, playing: false });
        await player.play(wanted);
        vi.advanceTimersByTime(200);
        expect(heard.voices).toBeGreaterThan(0);
        player.stop();
    });

    it('can be stopped twice, and leaves nothing running', async () => {
        const player = createPlayer(async () => createTune(MAIN_STREET));
        await player.play(wanted);
        player.stop();
        player.stop();
        expect(heard.closed).toBe(1);
        expect(vi.getTimerCount()).toBe(0);
    });
});
