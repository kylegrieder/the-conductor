import { Group, Vector4, type Object3D } from 'three';

import type { Season } from '../../shared/seasons';
import { face } from './facing';
import type { Uniforms } from './materials';
import type { Fleet } from './street-fleet';
import { placeOn, shareAt, STREET_VEHICLES, type StreetVehicle } from './street-route';

// The streetcar and its horse share one place on the rails, the car behind and the horse ahead.
const [CAR_BEHIND, HORSE_AHEAD] = [-0.17, 0.32];
const FADE_SECONDS = 0.8;
const RETRY_MS = 60_000;

export interface StreetVehicles {
    readonly object: Group;
    // Where each one is and which way it faces, for guests to step out of the way of.
    readonly places: readonly Vector4[];
    move(time: number, step: number, running: boolean): void;
    wear(season: Season | undefined): void;
    stop(): void;
}

type Load = () => Promise<(uniforms: Uniforms) => Fleet>;
// A download of its own, because the vehicles have gone home by the middle of the afternoon.
const LOAD: Load = async () => (await import('./street-fleet')).buildFleet;

export function createStreetVehicles(
    uniforms: Uniforms,
    onArrive: () => void = () => undefined,
    load = LOAD,
): StreetVehicles {
    const object = new Group();
    object.name = 'street vehicles';
    object.visible = false;
    const places = STREET_VEHICLES.map(() => new Vector4(0, 9999, 0, 1));
    let fleet: Fleet | undefined;
    let [asked, stopped, shown, festive] = [-Infinity, false, 0, false];
    const trim = () => fleet?.trimmings.forEach((piece) => (piece.visible = festive));

    async function fetchFleet(): Promise<void> {
        asked = Infinity;
        try {
            const build = await load();
            if (stopped) return;
            fleet = build(uniforms);
            trim();
            object.add(...fleet.bodies, fleet.horse.object);
            onArrive();
        } catch (error) {
            // The street is worth seeing without them, and they are asked for again before long.
            asked = performance.now();
            console.warn('The Main Street vehicles did not arrive', error);
        }
    }

    function stand(piece: Object3D, vehicle: StreetVehicle, share: number, by: number): void {
        const { at, ahead } = placeOn(vehicle, share, by, vehicle.length * 0.4);
        piece.position.copy(at);
        face(piece.quaternion, ahead);
        piece.scale.setScalar(Math.max(shown, 0.001));
    }

    function place({ bodies, horse }: Fleet, vehicle: StreetVehicle, i: number, time: number) {
        const [body, spot] = [bodies[i], places[i]];
        if (!body || !spot) return;
        const share = shareAt(vehicle, time);
        const pulled = vehicle.name === 'streetcar';
        stand(body, vehicle, share, pulled ? CAR_BEHIND : 0);
        if (pulled) {
            stand(horse.object, { ...vehicle, length: 0.3 }, share, HORSE_AHEAD);
            horse.walk(share * vehicle.curve.getLength());
        }
        const { at, ahead } = placeOn(vehicle, share, 0, vehicle.length * 0.4);
        // Its length says how far the vehicle has faded in, and so how far guests step aside
        spot.set(at.x, at.z, ahead.x * shown, ahead.z * shown);
    }

    return {
        object,
        places,
        move(time, step, running) {
            if (running && performance.now() - asked > RETRY_MS) void fetchFleet();
            if (!fleet || (!running && !object.visible)) return;
            const change = step / FADE_SECONDS;
            shown = Math.min(1, Math.max(0, shown + (running ? change : -change)));
            object.visible = shown > 0;
            if (!object.visible) places.forEach((spot) => spot.set(0, 9999, 0, 1));
            else
                for (const [i, vehicle] of STREET_VEHICLES.entries())
                    place(fleet, vehicle, i, time);
        },
        wear(season) {
            festive = season === 'winter';
            trim();
        },
        stop() {
            stopped = true;
        },
    };
}
