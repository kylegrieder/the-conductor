import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createPlayer } from '../page/band';
import { createTune, MAIN_STREET, MAIN_STREET_1955 } from '../page/songs';

const heard = {
    voices: 0,
    resumed: 0,
    suspended: 0,
    closed: 0,
    refuse: false,
    now: 0,
    disconnected: 0,
    gains: [] as number[],
    shapes: new Set(),
};

class Node {
    readonly gain = {
        setTargetAtTime: (to: number) => heard.gains.push(to),
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
    };
    connect = (next: unknown) => next;
    disconnect = () => heard.disconnected++;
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
    get currentTime(): number {
        return heard.now;
    }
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

const wanted = { playing: true, average: 20 };

beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(heard, {
        voices: 0,
        resumed: 0,
        suspended: 0,
        closed: 0,
        refuse: false,
        now: 0,
        disconnected: 0,
    });
    heard.shapes.clear();
    heard.gains.length = 0;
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

    it('plays two lands at once on the way from one to the other, then goes on with one', async () => {
        const beats: Record<string, number[]> = {};
        const load = vi.fn(async (place = 'the park') => (beat: number) => {
            (beats[place] ??= []).push(beat);
            return { notes: [], seconds: 0.1 };
        });
        const player = createPlayer(load);
        const hear = async (...places: string[]) => {
            const mix = places.map((place) => ({ place, loudness: 0.7 }));
            await player.play({ ...wanted, mix });
            vi.advanceTimersByTime(80);
        };
        await hear('Fantasyland');
        await hear('Fantasyland', 'Cars Land');
        const first = beats['Fantasyland']?.length ?? 0;
        expect(first).toBeGreaterThan(0);
        expect(beats['Cars Land']?.[0]).toBe(0);
        await hear('Cars Land');
        expect(beats['Fantasyland']).toHaveLength(first);
        await player.play({ ...wanted, playing: false });
        heard.now = 10;
        await hear('Fantasyland');
        expect(beats['Fantasyland']?.[first]).toBe(first);
        expect(load).toHaveBeenCalledTimes(2);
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

    it('lets go of the place it kept for songs that never came', async () => {
        const player = createPlayer(async () => {
            throw new Error('No connection');
        });
        await expect(player.play(wanted)).rejects.toThrow('No connection');
        expect(heard.disconnected).toBe(1);
        player.stop();
    });

    it('follows the volume, down to silence', async () => {
        const player = createPlayer(async () => createTune(MAIN_STREET));
        await player.play({ ...wanted, volume: 0.5 });
        const [half = 0] = heard.gains;
        await player.play({ ...wanted, volume: 1 });
        expect(heard.gains.at(-1)).toBeCloseTo(half * 4);
        await player.play({ ...wanted, volume: 0 });
        expect(heard.gains.at(-1)).toBe(0);
        const said = heard.gains.length;
        await player.play({ ...wanted, volume: 0 });
        expect(heard.gains).toHaveLength(said);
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
