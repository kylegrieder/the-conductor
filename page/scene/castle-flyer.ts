import {
    AdditiveBlending,
    BufferGeometry,
    ConeGeometry,
    Float32BufferAttribute,
    Group,
    Mesh,
    MeshBasicMaterial,
    Points,
    ShaderMaterial,
    SphereGeometry,
    Vector3,
    type Curve,
} from 'three';

import type { CastleStyle } from './castle-show';
import type { Uniforms } from './materials';

const SPARKS = 60;

// A little ghost of a dog, trailing his sheet behind him.
function ghostDog(): Group {
    const [white, red] = ['#dfe6ff', '#ff5a2a'].map((color) => new MeshBasicMaterial({ color }));
    const sheet = new Mesh(new ConeGeometry(0.1, 0.5, 7).rotateX(-Math.PI / 2), white);
    sheet.position.z = -0.22;
    const head = new Mesh(new SphereGeometry(0.1, 8, 6).scale(0.8, 0.8, 1.2), white);
    const nose = new Mesh(new SphereGeometry(0.035, 6, 5), red);
    nose.position.set(0, 0.01, 0.15);
    const ears = [-1, 1].map((side) => {
        const ear = new Mesh(new ConeGeometry(0.035, 0.16, 4), white);
        ear.position.set(side * 0.09, 0, -0.03);
        ear.rotation.z = side * 2.4;
        return ear;
    });
    return new Group().add(sheet, head, nose, ...ears);
}

// Somebody who flies over the castle on a wire, with sparks falling behind.
export function createFlyer({ pointSize }: Uniforms) {
    const places = new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3);
    const ages = Array.from({ length: SPARKS }, (_, i) => i / SPARKS);
    const geometry = new BufferGeometry()
        .setAttribute('position', places)
        .setAttribute('age', new Float32BufferAttribute(ages, 1));
    const tint = { value: new Vector3(1, 0.85, 0.4) };
    const trail = new Points(
        geometry,
        new ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            uniforms: { pointSize, tint },
            vertexShader: `
                attribute float age;
                varying float vFade;
                uniform float pointSize;
                void main() {
                    vFade = pow(1. - age, 2.);
                    vec4 view = modelViewMatrix * vec4(position, 1.);
                    gl_Position = projectionMatrix * view;
                    gl_PointSize = clamp((.12 + .5 * step(age, .01)) * pointSize / -view.z, 1.5, 40.);
                }`,
            fragmentShader: `
                varying float vFade;
                uniform vec3 tint;
                void main() {
                    float r = length(gl_PointCoord - .5) * 2.;
                    gl_FragColor = vec4(tint * vFade * pow(max(1. - r, 0.), 1.6) * 2.4, 1.);
                }`,
        }),
    );
    trail.frustumCulled = false;
    const dog = ghostDog();
    const object = new Group().add(trail, dog);
    object.name = 'flyer';
    object.visible = false;
    const [at, ahead] = [new Vector3(), new Vector3()];
    return {
        object,
        move(way: Curve<Vector3> | undefined, along: number, style: CastleStyle, time: number) {
            object.visible = way !== undefined;
            if (!way) return;
            dog.visible = style === 'screams';
            if (dog.visible) tint.value.set(0.4, 0.55, 1);
            else tint.value.set(0.75, 1, 0.45);
            for (let i = 0; i < SPARKS; i++) {
                const behind = i / SPARKS;
                way.getPointAt(Math.max(along - behind * 0.22, 0), at);
                const drift = behind * 0.16;
                at.x += Math.sin(i * 12.9 + time * 2) * drift;
                at.y += Math.cos(i * 7.7) * drift - behind * behind * 0.8;
                places.setXYZ(i, at.x, at.y, at.z);
            }
            places.needsUpdate = true;
            way.getPointAt(along, dog.position);
            way.getTangentAt(along, ahead);
            dog.lookAt(ahead.add(dog.position));
        },
    };
}
