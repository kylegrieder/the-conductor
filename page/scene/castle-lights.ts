import {
    CatmullRomCurve3,
    Color,
    CylinderGeometry,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    Quaternion,
    ShaderMaterial,
    SphereGeometry,
    Vector3,
} from 'three';

import { createCastle } from './castle';
import { blend, castleLook, type CastleLook } from './castle-scenes';
import type { CastleNight } from './castle-show';
import { createFlyer } from './castle-flyer';
import type { Uniforms } from './materials';
import type { Pace } from './night-show';
import { createWash, glowing, PICTURES } from './wash';

const [BEAMS, LONG] = [18, 24];
const FROM = new Vector3(0.4, 1.2, -44);
function createBeams() {
    const own = { colour: { value: new Color() } };
    const material = new ShaderMaterial({
        ...glowing,
        uniforms: own,
        vertexShader: `
            varying float vUp;
            void main() {
                vUp = uv.y;
                gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying float vUp;
            uniform vec3 colour;
            void main() { gl_FragColor = vec4(colour * pow(max(1. - vUp, 0.), 1.8) * .3, 1.); }`,
    });
    const beam = new CylinderGeometry(0.34, 0.05, LONG, 6, 1, true).translate(0, LONG / 2, 0);
    const object = new InstancedMesh(beam, material, BEAMS);
    object.frustumCulled = false;
    object.name = 'searchlights';
    const [matrix, turn, up, one] = [
        new Matrix4(),
        new Quaternion(),
        new Vector3(0, 1, 0),
        new Vector3(1, 1, 1),
    ];
    const [towards, foot] = [new Vector3(), new Vector3()];
    return {
        object,
        move({ scene, before, change, strength }: CastleLook, seconds: number) {
            const [from, to] = [before.beams ?? '#000000', scene.beams ?? '#000000'];
            blend(from, to, change, own.colour.value).multiplyScalar(strength);
            object.visible = from !== to || to !== '#000000';
            for (let i = 0; i < BEAMS; i++) {
                const share = i / (BEAMS - 1) - 0.5;
                const lean = share * 1.9 + 0.12 * Math.sin(seconds * 0.35 + i * 0.9);
                towards.set(Math.sin(lean), Math.cos(lean), -0.18).normalize();
                foot.copy(FROM).setX(FROM.x + share * 3);
                object.setMatrixAt(
                    i,
                    matrix.compose(foot, turn.setFromUnitVectors(up, towards), one),
                );
            }
            object.instanceMatrix.needsUpdate = true;
        },
    };
}

// A great ball to the left of the castle as guests see it, with a face or a moon thrown on it.
function createBall() {
    const own = { strength: { value: 0 }, moon: { value: 0 } };
    const material = new ShaderMaterial({
        uniforms: own,
        vertexShader: `
            varying vec3 vAt;
            void main() {
                vAt = normal;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec3 vAt;
            uniform float strength, moon;
            ${PICTURES}
            void main() {
                vec2 p = vAt.xy;
                float eye = length((vec2(abs(p.x), p.y) - vec2(.36, .2)) * vec2(1., .85 + .3 * step(0., p.x)));
                float grin = abs(p.y + .42 - p.x * p.x * .55);
                float stitch = step(abs(fract(p.x * 5.) - .5), .07) * step(grin, .11) * step(abs(p.x), .72);
                float dark = max(1. - smoothstep(.2, .24, eye), max(step(grin, .025) * step(abs(p.x), .74), stitch));
                dark = max(dark, 1. - smoothstep(.04, .06, length((vec2(abs(p.x), p.y) - vec2(.07, -.1)) * vec2(1., .6))));
                vec3 face = mix(vec3(.8, .86, 1.), vec3(.02, .03, .12), dark * step(0., vAt.z));
                vec3 orb = vec3(1., .56, .1) * (.75 + .4 * noise(p * 5.));
                gl_FragColor = vec4(mix(face, orb, moon) * (.35 + .65 * max(vAt.z, 0.)) * strength, 1.);
            }`,
    });
    const object = new Mesh(new SphereGeometry(0.44, 24, 18), material);
    object.position.set(-1.7, 1.9, -40.9);
    object.name = 'ball';
    return {
        object,
        move({ scene, before, change, strength }: CastleLook) {
            object.visible = scene.ball !== undefined;
            own.strength.value = strength * 1.4;
            const moon = (each: typeof scene) => (each.ball === 'moon' ? 1 : 0);
            own.moon.value = moon(before) + (moon(scene) - moon(before)) * change;
        },
    };
}

// From the top of the Matterhorn, over the castle and away behind Frontierland.
const FLIGHT = new CatmullRomCurve3([
    new Vector3(7.6, 7, -46),
    new Vector3(4, 6.4, -42),
    new Vector3(0.6, 5.2, -39.4),
    new Vector3(-2.8, 5.8, -41),
    new Vector3(-6.5, 5.4, -44),
]);
const FLIES = 24;

export interface CastleLights {
    readonly object: Group;
    move(night: CastleNight, pace: Pace, time: number, lit?: number): void;
}

const HELD = 60;
export function createCastleLights(uniforms: Uniforms): CastleLights {
    const [wash, beams, ball] = [
        createWash(createCastle(uniforms).geometry, 'castle colours'),
        createBeams(),
        createBall(),
    ];
    const flyer = createFlyer(uniforms);
    const pole = new Mesh(
        new CylinderGeometry(0.02, 0.03, 1.5, 6).translate(-1.7, 0.75, -40.9),
        new MeshBasicMaterial({ color: '#0c0c12' }),
    );
    const object = new Group().add(wash.object, beams.object, ball.object, pole, flyer.object);
    return {
        object,
        move(night, pace, time, lit = 1) {
            // Hurried past, one picture is held so that nothing flashes
            const shown = castleLook(pace === 'held' ? { ...night, seconds: HELD } : night);
            const look = { ...shown, strength: shown.strength * lit };
            const seconds = pace === 'live' ? time : 0;
            wash.move(look, seconds);
            beams.move(look, seconds);
            ball.move(look);
            pole.visible = ball.object.visible;
            const since = night.seconds - look.scene.from - 12;
            const along = (since % (FLIES * 2)) / FLIES;
            const flies = look.scene.flyer && pace === 'live' && since > 0 && along < 1;
            flyer.move(flies ? FLIGHT : undefined, along, night.style, time);
        },
    };
}
