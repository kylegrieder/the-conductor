import type { Object3D, Scene } from 'three';

import type { Orbit } from '../scene/camera';
import type { createLighting } from '../scene/lighting';
import type { Uniforms } from '../scene/materials';
import type { LevelSettings } from '../scene/quality';

// Closer in the attractions are named, and further away only the lands.
export type Tier = 'lands' | 'attractions';

export interface Place {
    readonly id: string;
    readonly name: string;
    readonly tier: Tier;
    // Where its name floats, over whatever stands there.
    readonly at: readonly [x: number, y: number, z: number];
}

export interface OldLand {
    readonly scene: Scene;
    readonly uniforms: Uniforms;
    readonly lighting: ReturnType<typeof createLighting>;
    setDetail(settings: LevelSettings): void;
    setMoment(ms: number): void;
    move(seconds: number): void;
}

// A year that the time machine stops at.
export interface Era {
    readonly year: number;
    readonly home: Orbit;
    readonly places: readonly Place[];
    // Aims short of the place when a card covers the lower part of a small screen.
    viewOf(id: string, lifted: boolean): Orbit;
    tierAt(distance: number, before: Tier): Tier;
    buildLand(small: boolean, warm: (object: Object3D, scene: Scene) => void): Promise<OldLand>;
}
