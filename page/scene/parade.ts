import { Group } from 'three';

import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { fetchLater } from './fetch-later';
import { ropeOff } from './make-way';
import type { Uniforms } from './materials';
import type { Cast } from './parade-cast';
import { paradesAt, ROPES_MS, type ParadeName, type Programme } from './parade-route';

type Build = (programme: Programme, map: ResortMap, uniforms: Uniforms) => Cast;
// A download of its own, because a parade is only out for an hour or two of the day.
const LOAD = async (): Promise<Build> => (await import('./parade-cast')).buildCast;

export interface Parades {
    readonly object: Group;
    move(shows: readonly Show[], now: number, time: number): void;
    stop(): void;
}

export function createParades(
    map: ResortMap,
    uniforms: Uniforms,
    onArrive: () => void = () => undefined,
    load = LOAD,
): Parades {
    const object = new Group();
    object.name = 'parades';
    const casts = new Map<ParadeName, Cast>();
    const later = fetchLater('The parade', load, onArrive);
    let roped = false;

    function castOf(programme: Programme): Cast | undefined {
        const known = casts.get(programme.name);
        const build = known ? undefined : later.get();
        if (!build) return known;
        const cast = build(programme, map, uniforms);
        casts.set(programme.name, cast);
        object.add(cast.object);
        onArrive();
        return cast;
    }

    return {
        object,
        move(shows, now, time) {
            const running = paradesAt(shows, now);
            for (const [name, cast] of casts)
                cast.object.visible = running.some(({ programme }) => programme.name === name);
            for (const parade of running) castOf(parade.programme)?.move(parade, time);
            const closing = paradesAt(shows, now, ROPES_MS);
            if (!closing.length && !roped) return;
            ropeOff({ stretches: uniforms.stretches.value, ropes: uniforms.ropes.value }, closing);
            roped = closing.length > 0;
        },
        stop: later.stop,
    };
}
