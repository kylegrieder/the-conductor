import { Mesh, PerspectiveCamera, Scene, Vector3, type Matrix4 } from 'three';

import type { Uniforms } from '../materials';
import { createStageLight } from './cel';
import { createConductor, type Direction } from './conductor';
import { createFigure } from './figure';

export interface Mickey {
    readonly scene: Scene;
    readonly camera: PerspectiveCamera;
    resize(aspect: number): void;
    move(step: number, direction: Direction, sun: Uniforms, viewFrom: Matrix4): void;
    dispose(): void;
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

// He has a stage of his own in front of the park, so he stays put while the camera flies.
export function createMickey(): Mickey {
    const light = createStageLight();
    const conductor = createConductor();
    const figure = createFigure(light);
    const scene = new Scene().add(figure.object);
    const camera = new PerspectiveCamera(22, 1, 1, 60);
    const toward = new Vector3();
    camera.position.set(0, 2.75, 14.2);
    camera.lookAt(0, 2.16, 0);

    function lightFrom({ sunDirection, night }: Uniforms, viewFrom: Matrix4): void {
        toward.copy(sunDirection.value).transformDirection(viewFrom);
        // Kept in front and above, because a face lit from behind is only a dark shape.
        toward.set(toward.x, Math.max(toward.y, 0.25) + 0.2, Math.abs(toward.z) * 0.5 + 0.45);
        light.light.value.lerp(toward.normalize(), 0.1);
        const n = night.value;
        light.key.value.setRGB(1, mix(1, 0.93, n), mix(0.98, 0.8, n));
        light.shade.value.setRGB(mix(0.66, 0.42, n), mix(0.68, 0.38, n), mix(0.8, 0.55, n));
        light.rim.value.setRGB(mix(0.75, 1, n), mix(0.88, 0.72, n), mix(1, 0.4, n));
    }

    return {
        scene,
        camera,
        resize(aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        },
        move(step, direction, sun, viewFrom) {
            lightFrom(sun, viewFrom);
            figure.show(conductor.move(step, direction));
        },
        dispose() {
            scene.traverse((object) => {
                if (!(object instanceof Mesh)) return;
                object.geometry.dispose();
                [object.material].flat().forEach((material) => material.dispose());
            });
        },
    };
}
