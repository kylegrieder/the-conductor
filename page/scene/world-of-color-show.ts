import {
    AdditiveBlending,
    BufferGeometry,
    Color,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    Mesh,
    PlaneGeometry,
    Points,
    ShaderMaterial,
    Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { placeOf } from './landmarks';
import type { ResortMap } from '../map/types';
import { clearWalks } from './crowd';
import { dryLand } from './dry-land';
import type { Uniforms } from './materials';
import { contains, extent, ring } from './outline';
import { TURN_SPEED, WHEEL_RADIUS } from './pal-a-round';
import { raisedAt } from './raised-ways';
import { createRandom } from './random';
import { createWatchers, type Watcher } from './watchers';
import { LASTS_SECONDS, type Pace } from './world-of-color';
import {
    lookAt,
    momentOf,
    ORIGINAL,
    SEASON_OF_LIGHT,
    type Look,
    type Picture,
    type Scene,
} from './world-of-color-scenes';
import { ALONG, createWater, HALF, MIDDLE, OUT } from './world-of-color-water';

const FACING = Math.atan2(OUT.x, OUT.z);
const PICTURES: readonly Picture[] = ['snow', 'heart', 'star', 'swirl'];
const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

const SHAPES = `
float snow(vec2 p) {
    float r = length(p), a = atan(p.y, p.x);
    return (1. - smoothstep(.02, .1, abs(sin(a * 3.)) * r)) * step(r, .8) + (1. - smoothstep(.02, .06, abs(r - .45))) * .5;
}
float heart(vec2 p) {
    p = vec2(abs(p.x), p.y + .25);
    float d = length(p - vec2(.28, .45)) - .32;
    float low = max(p.x + abs(p.y - .22) * .95 - .56, p.y - .5);
    return 1. - smoothstep(0., .08, min(d, low));
}
float star(vec2 p) {
    float a = atan(p.x, p.y), r = length(p);
    return 1. - smoothstep(0., .1, r - .32 - .3 * pow(.5 + .5 * cos(a * 5.), 2.));
}
float swirl(vec2 p) {
    float r = length(p);
    return smoothstep(.55, 1., .5 + .5 * sin(atan(p.y, p.x) * 3. + r * 9. - seconds)) * (1. - smoothstep(.5, 1., r));
}`;

// Three fans of fine spray side by side, the middle one the largest, with pictures thrown on them.
function mistFans(): BufferGeometry {
    const fans = [
        { at: -3.9, wide: 1.85, high: 1.5 },
        { at: 0, wide: 2.2, high: 1.85 },
        { at: 3.9, wide: 1.85, high: 1.5 },
    ].map(({ at, wide, high }) =>
        new PlaneGeometry(wide * 2, high)
            .rotateY(FACING)
            .translate(
                MIDDLE.x + ALONG.x * at - OUT.x * 0.7,
                0.05 + high / 2,
                MIDDLE.z + ALONG.z * at - OUT.z * 0.7,
            ),
    );
    return mergeGeometries(fans);
}

function createMist() {
    const own = {
        seconds: { value: 0 },
        strength: { value: 0 },
        picture: { value: 0 },
        first: { value: new Color() },
        second: { value: new Color() },
    };
    const material = new ShaderMaterial({
        ...glowing,
        side: DoubleSide,
        uniforms: own,
        vertexShader: `
            varying vec2 vPlace;
            void main() {
                vPlace = vec2(uv.x * 2. - 1., uv.y);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec2 vPlace;
            uniform float seconds, strength;
            uniform int picture;
            uniform vec3 first, second;
            ${SHAPES}
            void main() {
                float r = length(vPlace);
                float fan = (1. - smoothstep(.75, 1., r)) * (.75 + .25 * sin(atan(vPlace.y, vPlace.x) * 40. + seconds * 3.));
                vec2 at = vec2(vPlace.x * 1.2, vPlace.y) * 2.6 + vec2(0., seconds * (picture == 0 ? .25 : -.12));
                vec2 cell = fract(at + vec2(mod(floor(at.y), 2.) * .5, 0.)) * 2.4 - 1.2;
                float drawn = picture == 0 ? snow(cell)
                    : picture == 1 ? heart((vPlace - vec2(0., .45)) * (2.3 + .15 * sin(seconds * 2.)))
                    : picture == 2 ? star(cell)
                    : swirl((vPlace - vec2(0., .4)) * 1.4);
                vec3 colour = mix(first * .28, second * 1.1 + .15, clamp(drawn, 0., 1.));
                gl_FragColor = vec4(colour * fan * strength, 1.);
            }`,
    });
    const object = new Mesh(mistFans(), material);
    object.name = 'mist';
    return {
        object,
        move({ colours, picture, mist }: Look, seconds: number) {
            own.seconds.value = seconds;
            own.strength.value = mist;
            own.picture.value = PICTURES.indexOf(picture);
            own.first.value.copy(colours[0]);
            own.second.value.copy(colours[1]);
        },
    };
}

// What the lit water throws back from the bay around the platform.
function createShine() {
    const own = { colour: { value: new Color() } };
    const material = new ShaderMaterial({
        ...glowing,
        uniforms: own,
        vertexShader: `
            varying vec2 vPlace;
            void main() {
                vPlace = uv * 2. - 1.;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec2 vPlace;
            uniform vec3 colour;
            void main() { gl_FragColor = vec4(colour * pow(max(1. - length(vPlace), 0.), 1.6), 1.); }`,
    });
    const flat = new PlaneGeometry(HALF * 2.5, 6.4).rotateX(-Math.PI / 2).rotateY(FACING);
    const object = new Mesh(flat.translate(MIDDLE.x, 0.05, MIDDLE.z), material);
    object.name = 'shine';
    return { object, move: ({ glow }: Look) => void own.colour.value.copy(glow) };
}

const SPOKES = 24;
// The wheel's own lights, which play along with the show on both of its sides.
function createWheelLights(map: ResortMap, { pointSize }: Uniforms) {
    const [places, turns]: [number[], number[]] = [[], []];
    for (const side of [-0.24, 0.24])
        for (let spoke = 0; spoke < SPOKES; spoke++)
            for (let ring = 0; ring < 8; ring++) {
                const out = ring < 7 ? 1.25 + ring * 0.17 : WHEEL_RADIUS;
                const angle = ((spoke + (ring < 7 ? 0 : 0.5)) / SPOKES) * Math.PI * 2;
                places.push(Math.cos(angle) * out, Math.sin(angle) * out, side);
                turns.push(spoke / SPOKES, out / WHEEL_RADIUS);
            }
    const geometry = new BufferGeometry()
        .setAttribute('position', new Float32BufferAttribute(places, 3))
        .setAttribute('turn', new Float32BufferAttribute(turns, 2));
    const colours = [new Color(), new Color(), new Color()];
    const own = { seconds: { value: 0 }, colours: { value: colours } };
    const material = new ShaderMaterial({
        ...glowing,
        uniforms: { ...own, pointSize },
        vertexShader: `
            attribute vec2 turn;
            varying vec3 vColour;
            uniform float seconds, pointSize;
            uniform vec3 colours[3];
            void main() {
                float band = mod(floor(turn.x * 12. + turn.y * 6. - seconds * .8), 3.);
                vec3 colour = band < .5 ? colours[0] : band < 1.5 ? colours[1] : colours[2];
                vColour = colour * (.55 + .45 * sin(turn.y * 9. - seconds * 2.4));
                vec4 view = modelViewMatrix * vec4(position, 1.);
                gl_Position = projectionMatrix * view;
                gl_PointSize = clamp(.2 * pointSize / -view.z, 1.5, 14.);
            }`,
        fragmentShader: `
            varying vec3 vColour;
            void main() {
                float r = length(gl_PointCoord - .5) * 2.;
                gl_FragColor = vec4(vColour * pow(max(1. - r, 0.), 1.3) * 1.8, 1.);
            }`,
    });
    const object = new Points(geometry, material);
    object.name = 'wheel lights';
    const { x, z } = placeOf(map, 'Pixar Pal-A-Round');
    object.position.copy(new Vector3(x, 2.85, z));
    object.rotation.y = -0.7;
    return {
        object,
        // The lights sit on the spokes, so they turn by the same clock as the wheel does
        move(look: Look, seconds: number, time: number) {
            own.seconds.value = seconds;
            object.rotation.z = time * TURN_SPEED;
            colours.forEach((colour, i) => colour.copy(look.colours[i] ?? look.colours[0]));
        },
    };
}

const AUDIENCE = 620;
// Paradise Park, whose terraces face the wheel across the bay.
const TERRACES = { west: -29.5, east: -15.6, north: 33.2, south: 38.8 } as const;
export function audience(map: ResortMap): readonly Watcher[] {
    const random = createRandom(73);
    const [clear, dry] = [clearWalks(map), dryLand(map)];
    const { west, east, north, south } = TERRACES;
    const beds = map.green
        .map(({ outline }) => ring(outline))
        .filter((bed) => {
            const { x0, x1, z0, z1 } = extent(bed);
            return x1 > west && x0 < east && z1 > north && z0 < south;
        });
    const guests: Watcher[] = [];
    for (let tries = 0; tries < AUDIENCE * 12 && guests.length < AUDIENCE; tries++) {
        // More of them towards the water, where the view is best
        const [x, z] = [
            west + random() * (east - west),
            north + Math.sqrt(random()) * (south - north),
        ];
        if (
            !dry(x, z) ||
            raisedAt(x, z) > 0 ||
            !clear([x, z], [x, z]) ||
            beds.some((bed) => contains(bed, x, z))
        )
            continue;
        guests.push({ x, z, order: random() });
    }
    return guests;
}

export interface Now {
    readonly seconds: number;
    // How many of the audience have come, from none to all.
    readonly gathered: number;
    readonly holidays: boolean;
    readonly pace: Pace;
    // Whether the show is being played through faster than it runs.
    readonly quick: boolean;
    // The clock that the park's rides move by.
    readonly time: number;
}
export interface WaterShow {
    readonly object: Group;
    move(now: Now): void;
}

// Where nothing may move, each scene stands still once it has fully begun.
const SETTLED = 6;
// The one picture that stands for the whole show while the day flies past.
const HELD = 81;
// Scenes still melt into one another when they are played quickly, but in no more than the shortest.
const QUICK_CHANGE = 20;

function heldAt(scenes: readonly Scene[], seconds: number, pace: Pace): number {
    if (pace === 'live' || seconds < 0) return seconds;
    if (pace === 'held') return HELD;
    return (momentOf(scenes, seconds)?.scene.from ?? 0) + SETTLED;
}

export function buildShow(map: ResortMap, uniforms: Uniforms): WaterShow {
    const [water, mist, shine] = [createWater(), createMist(), createShine()];
    const wheel = createWheelLights(map, uniforms);
    const watchers = createWatchers(audience(map), uniforms, createRandom(79));
    const playing = new Group().add(shine.object, mist.object, water.object, wheel.object);
    const object = new Group().add(playing, watchers.object);
    return {
        object,
        move({ seconds, gathered, holidays, pace, quick, time }) {
            const scenes = holidays ? SEASON_OF_LIGHT : ORIGINAL;
            const over = scenes.at(-1)?.from ?? LASTS_SECONDS;
            const left = Math.max((seconds - over) / (LASTS_SECONDS - over), 0);
            watchers.show(left * 2 - 1, gathered * 1.5 - 0.5);
            const at = heldAt(scenes, seconds, pace);
            const moment = momentOf(
                scenes,
                at,
                quick && pace === 'live' ? QUICK_CHANGE : undefined,
            );
            playing.visible = moment !== undefined;
            if (!moment) return;
            const look = lookAt(moment);
            // The water dances by a clock of its own, or it would flicker when played quickly
            const beat = pace === 'live' ? time : at;
            water.move(moment, beat);
            mist.move(look, beat);
            shine.move(look);
            wheel.move(look, beat, time);
        },
    };
}
