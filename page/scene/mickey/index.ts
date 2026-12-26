import { Mesh, PerspectiveCamera, Scene } from 'three';

import { createStageLight } from './cel';
import { createConductor, type Direction } from './conductor';
import { createFigure } from './figure';

export interface Mickey {
    readonly scene: Scene;
    readonly camera: PerspectiveCamera;
    resize(aspect: number): void;
    move(step: number, direction: Direction, night: number): void;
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
    camera.position.set(0, 2.75, 14.2);
    camera.lookAt(0, 2.16, 0);

    return {
        scene,
        camera,
        resize(aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        },
        move(step, direction, night) {
            light.key.value.setRGB(1, mix(1, 0.93, night), mix(1, 0.8, night));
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
