import { describe, expect, it, vi } from 'vitest';

import { openPark } from '../page/open-park';

function stage(load: () => Promise<string>, start: () => void | Promise<void> = () => undefined) {
    const calls: string[] = [];
    return {
        calls,
        load,
        show: () => void calls.push('show'),
        start: vi.fn(() => {
            calls.push('start');
            return start();
        }),
        fallBack: () => void calls.push('fallBack'),
    };
}

describe('openPark', () => {
    it('keeps the list on screen until everything has arrived', async () => {
        let arrive: (value: string) => void = () => undefined;
        const park = stage(() => new Promise((resolve) => (arrive = resolve)));
        const opening = openPark(park);
        await Promise.resolve();
        expect(park.calls).toEqual([]);
        arrive('map');
        await opening;
        expect(park.calls).toEqual(['show', 'start']);
        expect(park.start).toHaveBeenCalledWith('map');
    });

    it('goes back to the list when the download fails', async () => {
        const park = stage(() => Promise.reject(new Error('offline')));
        await expect(openPark(park)).rejects.toThrow('The 3D park could not start');
        expect(park.calls).toEqual(['fallBack']);
    });

    it('goes back to the list when the park fails halfway through being built', async () => {
        const park = stage(
            () => Promise.resolve('map'),
            () => Promise.reject(new Error('no memory')),
        );
        await expect(openPark(park)).rejects.toThrow('The 3D park could not start');
        expect(park.calls).toEqual(['show', 'start', 'fallBack']);
    });

    it('goes back to the list when the park cannot start', async () => {
        const park = stage(
            () => Promise.resolve('map'),
            () => {
                throw new Error('no memory');
            },
        );
        await expect(openPark(park)).rejects.toThrow('The 3D park could not start');
        expect(park.calls).toEqual(['show', 'start', 'fallBack']);
    });
});
