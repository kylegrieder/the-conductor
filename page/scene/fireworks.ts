import { Group } from 'three';

import type { ResortMap } from '../map/types';
import { fetchLater } from './fetch-later';
import type { Bursts, FireworksStyle } from './firework-bursts';
import type { Uniforms } from './materials';
import type { Random } from './random';

type Build = (map: ResortMap, uniforms: Uniforms, random: Random) => Bursts;
const LOAD = async (): Promise<Build> => (await import('./firework-bursts')).createBursts;

export interface Fireworks {
    readonly object: Group;
    // Adds bursts to the queue, which go off one after another.
    launch(count: number): void;
    move(step: number, showing: boolean, style?: FireworksStyle): void;
    stop(): void;
}

// Most visits see none, so they are only downloaded for the first burst.
export function createFireworks(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    load: () => Promise<Build> = LOAD,
): Fireworks {
    const object = new Group();
    const later = fetchLater('The fireworks', load);
    let bursts: Bursts | undefined;
    let waiting = 0;
    return {
        object,
        launch(count) {
            waiting = Math.max(waiting, count);
        },
        move(step, showing, style) {
            const build = !bursts && (showing || waiting > 0) ? later.get() : undefined;
            if (build) {
                bursts = build(map, uniforms, random);
                object.add(bursts.object);
            }
            if (!bursts) return;
            bursts.launch(waiting);
            waiting = 0;
            bursts.move(step, showing, style);
        },
        stop: later.stop,
    };
}
