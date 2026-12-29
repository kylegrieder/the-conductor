import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Loaded first, because a busy machine can take longer over it than a test may wait.
import '../page/hearing';
import { MAIN_STREET, MAIN_STREET_1955 } from '../page/songs';
import { startSound, type Sound } from '../page/sound';
import { createStore, freshState } from '../page/store';
import { createTune, readScore, type Song } from '../page/tune';

const player = vi.hoisted(() => ({
    play: vi.fn(
        async (_wanted: { playing: boolean; mix?: readonly { place: string | undefined }[] }) => {},
    ),
    stop: vi.fn(),
}));
vi.mock('../page/band', () => ({ createPlayer: () => player }));
const noise = vi.hoisted(() => ({ set: vi.fn(), hush: vi.fn() }));
vi.mock('../page/park-noise', () => ({ createParkNoise: () => noise }));

const SONGS: readonly Song[] = [...new Set([...MAIN_STREET.songs, ...MAIN_STREET_1955.songs])];

const lengthOf = (song: Song) => readScore(song).steps;

function played(average: number, book = MAIN_STREET) {
    const tune = createTune(book);
    const steps = book.songs.reduce((sum, song) => sum + lengthOf(song), 0);
    return Array.from({ length: steps }, (_, step) => tune(step, average));
}

const seconds = (average: number) => played(average).reduce((sum, beat) => sum + beat.seconds, 0);

describe('the songs of Main Street', () => {
    it.each(SONGS)('gives $name whole bars, with a chord for each', (song) => {
        const { chords, steps } = readScore(song);
        const written = [...song.melody.matchAll(/\.(\d+)/g)];
        expect(written.reduce((sum, [, length]) => sum + Number(length), 0)).toBe(steps);
        expect(chords.length * song.pulse * song.pulses).toBe(steps - song.pickup);
        expect(song.pickup).toBeLessThan(song.pulse * song.pulses);
    });

    it.each(SONGS)('sets $name to chords that fit its tune', (song) => {
        const { melody, chords } = readScore(song);
        const span = song.pulse * song.pulses;
        const heard = melody.flatMap(({ at, pitch, steps }) => {
            const chord = chords[Math.floor((at - song.pickup) / span)];
            return chord?.length
                ? [{ steps, fits: chord.some((note) => (note - pitch) % 12 === 0) }]
                : [];
        });
        const total = (notes: typeof heard) => notes.reduce((sum, { steps }) => sum + steps, 0);
        expect(total(heard.filter(({ fits }) => fits)) / total(heard)).toBeGreaterThan(0.65);
    });

    it('are all old enough to belong to everyone', () => {
        for (const { year } of SONGS) expect(year).toBeLessThan(1930);
    });

    it('opens "In the Good Old Summer Time" with its own tune', () => {
        const [summer] = MAIN_STREET_1955.songs;
        const opening = summer && readScore(summer).melody.slice(0, 7);
        expect(opening?.map(({ pitch }) => pitch)).toEqual([65, 67, 65, 62, 65, 70, 74]);
    });

    it('has a mistake in a score pointed out', () => {
        const [song] = MAIN_STREET.songs;
        if (!song) throw new Error('No songs');
        expect(() => readScore({ ...song, melody: 'H4.2' })).toThrow('H4.2');
        expect(() => readScore({ ...song, chords: 'Gsus' })).toThrow('Gsus');
    });
});

describe('the tune', () => {
    it('gets faster and fuller with the parks', () => {
        expect(seconds(40)).toBeLessThan(seconds(5));
        expect(seconds(500)).toBe(seconds(40));
        const notes = (average: number) => played(average).flatMap((beat) => beat.notes).length;
        expect(notes(40)).toBeGreaterThan(notes(0));
    });

    it('stays quiet and within hearing', () => {
        for (const book of [MAIN_STREET, MAIN_STREET_1955])
            for (const { pitch, volume, length } of played(30, book).flatMap(
                ({ notes }) => notes,
            )) {
                expect(pitch).toBeGreaterThan(50);
                expect(pitch).toBeLessThan(1800);
                expect(volume).toBeLessThanOrEqual(0.16);
                expect(length).toBeGreaterThan(0);
            }
    });

    it('is in tune', () => {
        const [lead] = createTune(MAIN_STREET_1955)(0, 0).notes;
        expect(lead?.pitch).toBeCloseTo(349.23, 1);
    });

    it('goes back to the first song after the last', () => {
        const steps = MAIN_STREET.songs.reduce((sum, song) => sum + lengthOf(song), 0);
        const tune = createTune(MAIN_STREET);
        expect(tune(steps + 9, 10)).toEqual(tune(9, 10));
    });
});

describe('sound left on from another visit', () => {
    const heard = new Map<string, () => void>();
    const activation = { hasBeenActive: false };
    const asked = () => player.play.mock.calls.map(([{ playing }]) => playing);
    const gesture = (type: string) => heard.get(type)?.();

    beforeEach(() => {
        heard.clear();
        player.play.mockClear();
        activation.hasBeenActive = false;
        vi.stubGlobal('navigator', { userActivation: activation });
        vi.stubGlobal('document', {
            hidden: false,
            addEventListener: (type: string, listener: () => void) => heard.set(type, listener),
            removeEventListener: () => {},
        });
    });
    afterEach(() => {
        started?.stop();
        vi.unstubAllGlobals();
    });

    let started: Sound | undefined;
    const start = () => {
        const store = createStore({ ...freshState(0), music: true });
        started = startSound(store);
        store.set({ now: 1 });
        return store;
    };

    it('waits for a press or a key, which the browser asks for', () => {
        const store = start();
        gesture('keydown');
        expect(asked()).toEqual([false]);
        activation.hasBeenActive = true;
        gesture('pointerup');
        expect(asked()).toEqual([false, true]);
        expect(store.get().music).toBe(true);
    });

    it('plays at once where the visitor has already pressed something', () => {
        activation.hasBeenActive = true;
        start();
        expect(asked()).toEqual([true]);
    });

    describe('while the camera moves', () => {
        const states: string[] = [];
        beforeEach(() => {
            vi.useFakeTimers();
            noise.set.mockClear();
            states.length = 0;
            activation.hasBeenActive = true;
            vi.stubGlobal(
                'AudioContext',
                class {
                    state = 'suspended';
                    resume = async () => void states.push((this.state = 'running'));
                    suspend = async () => void states.push((this.state = 'suspended'));
                    close = async () => void states.push('closed');
                },
            );
        });
        afterEach(() => vi.useRealTimers());

        const at = (x: number, z: number) => ({ x, z, distance: 15, turn: 0 });
        const places = () => player.play.mock.lastCall?.[0].mix?.map(({ place }) => place);
        // The hearing is a download of its own, so real time has to pass.
        const settle = () => vi.waitFor(() => expect(places()).toBeDefined());

        it('plays the music of the land below, without anything else changing', async () => {
            const ear = { ...at(0, -51) };
            const store = createStore({ ...freshState(0), music: true });
            const sound = startSound(store);
            sound.follow(() => ear, []);
            store.set({ now: 1 });
            await settle();
            expect(places()).toEqual(['Fantasyland']);
            Object.assign(ear, at(1, 41));
            vi.advanceTimersByTime(200);
            expect(places()).toEqual(['Cars Land']);
            expect(noise.set).not.toHaveBeenCalled();
            sound.stop();
            expect(vi.getTimerCount()).toBe(0);
        });

        it('turns off and says so only once when the songs cannot be fetched', async () => {
            vi.useRealTimers();
            const thrown = vi.fn();
            const others = process.listeners('unhandledRejection');
            process.removeAllListeners('unhandledRejection').on('unhandledRejection', thrown);
            const refused = new Error('No connection');
            player.play.mockRejectedValueOnce(refused).mockRejectedValueOnce(refused);
            const store = createStore({ ...freshState(0), music: true });
            const sound = startSound(store);
            store.set({ now: 1 });
            store.set({ now: 2 });
            await new Promise((resolve) => setTimeout(resolve, 5));
            process.removeAllListeners('unhandledRejection');
            for (const other of others) process.on('unhandledRejection', other);
            expect(store.get().music).toBe(false);
            expect(thrown).toHaveBeenCalledTimes(1);
            sound.stop();
        });

        it('starts and stops the noise by itself', async () => {
            const store = createStore({ ...freshState(0) });
            const sound = startSound(store);
            sound.follow(() => at(0, -51), []);
            store.set({ noise: true });
            expect(states).toEqual(['running']);
            await settle();
            vi.advanceTimersByTime(200);
            expect(noise.set).toHaveBeenCalled();
            expect(asked()).not.toContain(true);
            store.set({ noise: false });
            expect(states).toEqual(['running', 'suspended']);
            noise.set.mockClear();
            vi.advanceTimersByTime(1000);
            expect(noise.set).not.toHaveBeenCalled();
            sound.stop();
        });
    });
});
