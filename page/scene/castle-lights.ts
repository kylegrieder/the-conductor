import {
    AdditiveBlending,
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
import { blend, castleLook, PATTERNS, type CastleLook } from './castle-scenes';
import type { CastleNight } from './castle-show';
import { createFlyer } from './castle-flyer';
import type { Uniforms } from './materials';
import type { Pace } from './world-of-color';

const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

// Each picture takes a place on the wall and gives how much of the second and third colours show.
const PICTURES = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 pictureOf(int picture, vec2 p, float t) {
    if (picture == 0) {
        float n = noise(p * 2.2 + vec2(t * .12, 0.));
        return vec2(smoothstep(.45, .7, n), smoothstep(.62, .85, noise(p * 3.1 - t * .1)));
    }
    if (picture == 1) {
        vec2 q = p * 4.5 + .25 * vec2(sin(p.y * 5.), sin(p.x * 4.));
        vec2 c = fract(q) - .5;
        float lit = step(.35, hash(floor(q)));
        float pane = (1. - smoothstep(.2, .26, max(abs(c.x) * 1.3, abs(c.y)))) * lit;
        return vec2(pane, smoothstep(.36, .42, abs(c.y)) * .4);
    }
    if (picture == 2) {
        float w = .5 + .5 * sin(p.y * 7. + sin(p.x * 3. + t * .5) * 1.6 - t * .7);
        return vec2(w * w, smoothstep(.85, 1., .5 + .5 * sin(p.y * 7. + p.x * 2. - t * .5)));
    }
    if (picture == 3) {
        float f = noise(vec2(p.x * 5., p.y * 2.2 - t * 1.1)) + .5 - p.y * .28;
        return vec2(smoothstep(.55, .8, f), smoothstep(.95, 1.15, f));
    }
    if (picture == 4) {
        vec2 q = p * 6. + vec2(0., t * .2), c = fract(q) - .5;
        float size = hash(floor(q));
        float s = max(0., 1. - length(c) * 7.) * step(.55, size) * (.6 + .4 * sin(t * 1.2 + size * 40.));
        return vec2(smoothstep(.4, .8, noise(p * 1.4 + t * .05)) * .7, s);
    }
    vec2 c = abs(fract(p * 3.2) - .5);
    float line = smoothstep(.38, .44, max(c.x, c.y));
    float across = smoothstep(.46, .5, abs(fract((p.x + p.y) * 1.6 + t * .06) - .5) + .02);
    return vec2(line, across);
}`;

function createWash(uniforms: Uniforms) {
    const own = {
        seconds: { value: 0 },
        strength: { value: 0 },
        change: { value: 1 },
        picture: { value: 0 },
        before: { value: 0 },
        colours: { value: [new Color(), new Color(), new Color()] },
    };
    const castle = createCastle(uniforms);
    const material = new ShaderMaterial({
        ...glowing,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        uniforms: own,
        vertexShader: `
            varying vec3 vWorld;
            varying vec3 vNormal;
            void main() {
                vec4 world = modelMatrix * vec4(position, 1.);
                vWorld = world.xyz;
                vNormal = normal;
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: `
            varying vec3 vWorld;
            varying vec3 vNormal;
            uniform float seconds, strength, change;
            uniform int picture, before;
            uniform vec3 colours[3];
            ${PICTURES}
            void main() {
                vec3 n = normalize(vNormal);
                // Thrown from the hub to the south, and from lamps on the ground at the sides
                float faces = .3 + .7 * clamp(n.z * .8 + abs(n.x) * .45, 0., 1.);
                vec2 at = vec2(vWorld.x + vWorld.z * .4, vWorld.y);
                vec2 drawn = mix(pictureOf(before, at, seconds), pictureOf(picture, at, seconds), change);
                vec3 colour = mix(colours[0] * .55, colours[1], clamp(drawn.x, 0., 1.));
                colour = mix(colour, colours[2] * 1.3, clamp(drawn.y, 0., 1.));
                gl_FragColor = vec4(colour * faces * strength * .85, 1.);
            }`,
    });
    const object = new Mesh(castle.geometry, material);
    object.name = 'castle colours';
    return {
        object,
        move({ scene, before, change, strength }: CastleLook, seconds: number) {
            own.seconds.value = seconds;
            own.strength.value = strength;
            own.change.value = change;
            own.picture.value = PATTERNS.indexOf(scene.pattern);
            own.before.value = PATTERNS.indexOf(before.pattern);
            own.colours.value.forEach((colour, i) =>
                blend(before.colours[i] ?? '#000', scene.colours[i] ?? '#000', change, colour),
            );
        },
    };
}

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
    const [wash, beams, ball] = [createWash(uniforms), createBeams(), createBall()];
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
