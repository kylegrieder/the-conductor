import {
    BackSide,
    DoubleSide,
    FrontSide,
    Group,
    InstancedMesh,
    Mesh,
    MeshDepthMaterial,
    type Material,
    type Object3D,
} from 'three';

// Three.js turns a shape inside out to draw its shadow.
const SHADOW_SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };

function shadowOf(mesh: Mesh, { side }: Material): Mesh {
    const material = new MeshDepthMaterial({ side: SHADOW_SIDE[side] });
    if (!(mesh instanceof InstancedMesh)) return new Mesh(mesh.geometry, material);
    const stand = new InstancedMesh(mesh.geometry, material, 0);
    stand.instanceColor = mesh.instanceColor;
    return stand;
}

const kindOf = (mesh: Mesh, { side }: Material) =>
    [side, mesh instanceof InstancedMesh && (mesh.instanceColor ? 'coloured' : 'plain')].join();

// Stands in for each new kind of shadow, whose shaders Three.js otherwise makes at the first picture.
export function createShadowStandIns(): (object: Object3D) => Group {
    const known = new Set<string>();
    return (object) => {
        const fresh = new Group();
        object.traverse((mesh) => {
            if (!(mesh instanceof Mesh) || !mesh.castShadow) return;
            for (const material of [mesh.material].flat() as Material[]) {
                const kind = kindOf(mesh, material);
                if (known.has(kind)) continue;
                known.add(kind);
                fresh.add(shadowOf(mesh, material));
            }
        });
        return fresh;
    };
}
