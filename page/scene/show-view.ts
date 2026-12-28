import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { FANTASMIC, lightsCastle, WORLD_OF_COLOR } from '../shows';
import type { Orbit } from './camera';
import { paradesAt, PROGRAMMES } from './parade-route';
import type { Spot } from './viewer';
import { MIDDLE, OUT } from './world-of-color-water';

// The camera keeps this far behind the front of a parade, so that floats fill the picture.
const BEHIND = 2.5;
// Steep enough to see over the shops of Main Street and past the Matterhorn.
const DOWN_THE_STREET = { distance: 10.5, turn: 0.1, tilt: 0.92 } as const;
const ON_THE_TERRACE = { distance: 11, turn: 0.75, tilt: 0.62 } as const;
// Steep enough that Carthay Circle hides little of a parade that passes behind it.
const ROUND_CARTHAY = { distance: 11, turn: 0.75, tilt: 1 } as const;

// The part of a parade to look at, while one with this name is out.
export function paradeSpot(shows: readonly Show[], name: string, now: number): Spot | undefined {
    const running = paradesAt(shows, now).find(({ programme }) => programme.listed === name);
    if (!running) return undefined;
    const { programme, head, back } = running;
    const { curve, long } = programme;
    const way = curve.getLength();
    const along = Math.min(Math.max(head - Math.min(BEHIND, long / 2), 0), way);
    const { x, z } = curve.getPointAt(back ? 1 - along / way : along / way);
    return { x, z };
}

// Aiming this share of the distance short draws a show above Mickey and the timeline on a phone.
const LIFT = 0.17;
export const lifted = (view: Orbit): Orbit => ({
    ...view,
    x: view.x + Math.sin(view.turn) * view.distance * LIFT,
    z: view.z + Math.cos(view.turn) * view.distance * LIFT,
});

// Where to stand for a show, or nothing if it is not one that the park draws.
export function showView(
    { landmarks }: Pick<ResortMap, 'landmarks'>,
    shows: readonly Show[],
    show: Show,
    now: number,
): Orbit | undefined {
    const { name, kind, park } = show;
    if (kind === 'fireworks' || lightsCastle(show)) {
        const [x, z] = landmarks.castle;
        return { x, y: 9, z: z - 4, distance: 46, turn: 0.12, tilt: 0.2 };
    }
    // Among the audience in Paradise Park, facing the wheel across the water
    if (name === WORLD_OF_COLOR)
        return { ...MIDDLE, y: 2.6, distance: 23, turn: Math.atan2(OUT.x, OUT.z), tilt: 0.32 };
    // From the promenade, over the heads of the audience
    if (name === FANTASMIC)
        return { x: -20.15, y: 0.6, z: -30.4, distance: 9.6, turn: 0.08, tilt: 0.36 };
    const spot = paradeSpot(shows, name, now);
    if (!spot) return undefined;
    if (park === 'dl') return { ...spot, y: 0.4, ...DOWN_THE_STREET };
    const stays = PROGRAMMES.some(({ listed, staysMs }) => listed === name && staysMs > 0);
    return { ...spot, y: 0.4, ...(stays ? ON_THE_TERRACE : ROUND_CARTHAY) };
}
