import type { ParkNoise } from './park-noise';

export const loadHearing = () => import('./hearing');
export type Hearing = Awaited<ReturnType<typeof loadHearing>>;

export function createNoisePlayer() {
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
