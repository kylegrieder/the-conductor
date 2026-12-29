import { Group } from 'three';

import { fetchLater } from './fetch-later';
import type { Uniforms } from './materials';
import type { Rainfall, View } from './rainfall';

const LOAD = async () => (await import('./rainfall')).createRainfall;

export interface Rain {
    readonly object: Group;
    move(seconds: number, view: View, hard: number): void;
    stop(): void;
}

// Most days are dry, so the falling rain is only downloaded for a wet one.
export function createRain(
    uniforms: Uniforms,
    load: () => Promise<(uniforms: Uniforms) => Rainfall> = LOAD,
): Rain {
    const object = new Group();
    object.visible = false;
    const later = fetchLater('The rain', load);
    let rainfall: Rainfall | undefined;
    return {
        object,
        move(seconds, view, hard) {
            object.visible = hard > 0;
            if (!object.visible) return;
            const build = rainfall ? undefined : later.get();
            if (build) {
                rainfall = build(uniforms);
                object.add(rainfall.object);
            }
            rainfall?.move(seconds, view);
        },
        stop: later.stop,
    };
}
