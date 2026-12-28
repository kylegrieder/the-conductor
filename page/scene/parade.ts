import { Group } from 'three';

import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { fetchLater, type Later } from './fetch-later';
import { ropeOff } from './make-way';
import type { Uniforms } from './materials';
import type { Cast } from './parade-cast';
import { paradesAt, ROPES_MS, type ParadeName, type Programme } from './parade-route';
import type { Unit } from './parades/kit';

type Build = (map: ResortMap, uniforms: Uniforms) => Cast;
const UNITS: Readonly<Record<ParadeName, () => Promise<readonly Unit[]>>> = {
    christmas: async () => (await import('./parades/christmas')).CHRISTMAS,
    navidad: async () => (await import('./parades/navidad')).NAVIDAD,
    magic: async () => (await import('./parades/magic-happens')).MAGIC_HAPPENS,
    mulan: async () => (await import('./parades/mulan')).MULAN,
    frightful: async () => (await import('./parades/frightful')).FRIGHTFUL,
};
// Downloads of their own, because each parade is only out for an hour or two of some days.
export async function loadParade(programme: Programme): Promise<Build> {
    const [{ buildCast }, units] = await Promise.all([
        import('./parade-cast'),
        UNITS[programme.name](),
    ]);
    return (map, uniforms) => buildCast(programme, units, map, uniforms);
}

export interface Parades {
    readonly object: Group;
    move(shows: readonly Show[], now: number, time: number): void;
    stop(): void;
}

export function createParades(
    map: ResortMap,
    uniforms: Uniforms,
    onArrive: () => void = () => undefined,
    loader = loadParade,
): Parades {
    const object = new Group();
    object.name = 'parades';
    const casts = new Map<ParadeName, Cast>();
    const later = new Map<ParadeName, Later<Build>>();
    let roped = false;

    function castOf(programme: Programme): Cast | undefined {
        const known = casts.get(programme.name);
        if (known) return known;
        const fetching =
            later.get(programme.name) ??
            fetchLater(programme.listed, () => loader(programme), onArrive);
        later.set(programme.name, fetching);
        const build = fetching.get();
        if (!build) return undefined;
        const cast = build(map, uniforms);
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
        stop: () => later.forEach(({ stop }) => stop()),
    };
}
