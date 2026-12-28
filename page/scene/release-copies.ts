import { BufferAttribute, InstancedMesh, Mesh, type Object3D } from 'three';

// Where the shapes are still matters to the decorations and to drawing them in lines.
const ONLY_DRAWN = ['color', 'wall'];

// The page's own copy of a colour is of no use once the graphics card has it.
export function releaseCopies(object: Object3D): void {
    object.traverse((mesh) => {
        if (!(mesh instanceof Mesh) || mesh instanceof InstancedMesh) return;
        for (const name of ONLY_DRAWN) {
            const attribute = mesh.geometry.getAttribute(name);
            if (!attribute) continue;
            const held = attribute instanceof BufferAttribute ? attribute : attribute.data;
            held.onUpload(() => (held.array = held.array.slice(0, 0)));
        }
    });
}
