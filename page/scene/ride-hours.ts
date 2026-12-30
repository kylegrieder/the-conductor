import { Vector3, type CatmullRomCurve3 } from 'three';

import type { RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';

const IDLE: ReadonlySet<RideLook['kind']> = new Set(['closed', 'down', 'no-forecast']);

// A ride that nothing is known about is taken to be running.
export const isIdle = (look: RideLook | undefined): boolean =>
    look !== undefined && IDLE.has(look.kind);

export interface RideHours {
    move(seconds: number): void;
    show(looks: readonly RideLook[]): void;
    // Keeps the ride going, even while it is closed, for someone who rides along on it.
    board(ride: string | undefined): void;
}

// Moves what belongs to a ride only while the ride runs, and is told once when to put it to rest.
export function keepHours(
    name: string,
    pose: (seconds: number, resting: boolean) => void,
): RideHours {
    const id = RIDES.find((ride) => ride.name === name)?.id;
    if (!id) throw new Error(`No ride is called ${name}`);
    let [now, resting, isDown, boarded] = [0, false, false, false];
    function settle(): void {
        const wanted = isDown && !boarded;
        if (wanted === resting) return;
        resting = wanted;
        pose(now, resting);
    }
    return {
        move(seconds) {
            now = seconds;
            if (!resting) pose(seconds, false);
        },
        show(looks) {
            isDown = isIdle(looks.find((look) => look.id === id));
            settle();
        },
        board(ride) {
            boarded = ride === id;
            settle();
        },
    };
}

export function together(all: readonly RideHours[]): RideHours {
    return {
        move: (seconds) => all.forEach((each) => each.move(seconds)),
        show: (looks) => all.forEach((each) => each.show(looks)),
        board: (ride) => all.forEach((each) => each.board(ride)),
    };
}

// How far along a track the spot nearest to a station is, as a share of its length.
export function shareNear(curve: CatmullRomCurve3, [x, z]: readonly [number, number]): number {
    const steps = Math.ceil(curve.getLength() * 10);
    const at = new Vector3();
    let [nearest, gap] = [0, Infinity];
    for (let i = 0; i < steps; i++) {
        curve.getPointAt(i / steps, at);
        const away = Math.hypot(at.x - x, at.z - z);
        if (away < gap) [nearest, gap] = [i / steps, away];
    }
    return nearest;
}
