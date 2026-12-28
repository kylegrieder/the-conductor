import { Color, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Scene } from 'three';

const LINES = '#8fe0cf';
const PAPER = '#070d22';

export interface Xray {
    set(on: boolean): void;
}

// Draws the park's own triangles as lines, by lending every solid shape another material.
const HIDDEN: ReadonlySet<string> = new Set(['plant', 'sky', 'projection', 'rain']);

export function createXray(scene: Scene): Xray {
    const lines = new MeshBasicMaterial({
        color: LINES,
        wireframe: true,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        fog: false,
    });
    const paper = new MeshBasicMaterial({ color: PAPER, fog: false });
    let undo: (() => void)[] = [];

    function lend(mesh: Mesh): void {
        const { material, visible } = mesh;
        const { name } = [material].flat()[0] ?? { name: '' };
        undo.push(() => Object.assign(mesh, { material, visible }));
        if (name === 'ground') mesh.material = paper;
        // Thousands of trees would bury the buildings in lines.
        else if (HIDDEN.has(name)) mesh.visible = false;
        else if (material instanceof MeshLambertMaterial) mesh.material = lines;
    }

    return {
        set(on) {
            if (on === undo.length > 0) return;
            if (on) {
                scene.background = new Color(PAPER);
                undo.push(() => void (scene.background = null));
                scene.traverse((object) => {
                    if (object instanceof Mesh) lend(object);
                });
                return;
            }
            undo.forEach((step) => step());
            undo = [];
            lines.dispose();
            paper.dispose();
        },
    };
}
