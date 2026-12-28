import type { PerspectiveCamera, Scene } from 'three';

import type { ParkNow } from '../../shared/park-now';
import type { Dress } from '../../shared/seasons';
import type { Zooms } from './areas';
import type { Fireworks } from './fireworks';
import type { Uniforms } from './materials';
import type { Level } from './quality';
import type { Viewer } from './viewer';

// Each one that is given takes the place of what the park would have worked out for itself.
export interface Overrides {
    skyTime?(): { readonly ms: number; readonly hurried: boolean } | undefined;
    park?(now: ParkNow): ParkNow;
    dress?(usual: Dress): Dress;
    zooms?(usual: Zooms): Zooms;
    level?(): Level | undefined;
    pixelRatio?(): number | undefined;
    pace?(): number;
    mickeyPace?(): number;
    holdsCamera?(): boolean;
    frame?(ms: number): void;
    // Called once the camera has been placed as usual, to place it anywhere else.
    camera?(camera: PerspectiveCamera, step: number): void;
}

// The running park, for anything that wants to look closely or try things out.
export interface Stage {
    readonly scene: Scene;
    readonly uniforms: Uniforms;
    readonly viewer: Viewer;
    readonly fireworks: Fireworks;
    readonly feet: ReadonlyMap<string, number>;
    override(next: Overrides): void;
    // Works everything out again, after an override has changed.
    refresh(): void;
    drawn(): { readonly draws: number; readonly triangles: number; readonly level: Level };
    stop(): void;
}
