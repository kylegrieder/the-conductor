import { Group, type Vector4 } from 'three';

import type { ResortMap } from '../map/types';
import { noStretches, ropeOff } from './make-way';
import type { Uniforms } from './materials';
import type { Cast } from './parade-cast';
import { paradesAt, type ParadeName, type Programme } from './parade-route';
import type { Show } from '../../shared/contract';

type Build = (programme: Programme, map: ResortMap, uniforms: Uniforms) => Cast;
type Load = () => Promise<Build>;
// A download of its own, because a parade is only out for an hour or two of the day.
const LOAD: Load = async () => (await import('./parade-cast')).buildCast;
const RETRY_MS = 60_000;

export interface Parades {
    readonly object: Group;
    // Where guests have to keep off, for the crowd to go round.
    readonly stretches: Vector4[];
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
    const stretches = noStretches();
    const casts = new Map<ParadeName, Cast>();
    let build: Build | undefined;
    let [asked, stopped, roped] = [-Infinity, false, false];

    async function fetchCast(): Promise<void> {
        asked = Infinity;
        try {
            const arrived = await load();
            if (stopped) return;
            build = arrived;
            onArrive();
        } catch (error) {
            // The park is worth seeing without them, and they are asked for again before long.
            asked = performance.now();
            console.warn('The parade did not arrive', error);
        }
    }

    function castOf(programme: Programme): Cast | undefined {
        const known = casts.get(programme.name);
        if (known || !build) return known;
        const cast = build(programme, map, uniforms);
        casts.set(programme.name, cast);
        object.add(cast.object);
        onArrive();
        return cast;
    }

    return {
        object,
        stretches,
        move(shows, now, time) {
            const running = paradesAt(shows, now);
            if (running.length && !build && performance.now() - asked > RETRY_MS) void fetchCast();
            const out = build ? running : [];
            for (const [name, cast] of casts)
                cast.object.visible = out.some(({ programme }) => programme.name === name);
            for (const parade of out) castOf(parade.programme)?.move(parade, time);
            if (!out.length && !roped) return;
            ropeOff(stretches, out);
            roped = out.length > 0;
        },
        stop() {
            stopped = true;
        },
    };
}
