import {
    AdditiveBlending,
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Group,
    MathUtils,
    Mesh,
    PlaneGeometry,
    Points,
    Quaternion,
    ShaderMaterial,
    Vector3,
    Vector4,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { gather } from './audience';
import { createDecor } from './decor/kit';
import { FANTASMIC_SECONDS } from './fantasmic';
import { ACTS, raftAlong, type Act } from './fantasmic-acts';
import { createMists } from './fantasmic-mist';
import { FANTASMIC_SCENES, SPRAYS, STAGE, type RiverScene } from './fantasmic-scenes';
import type { Uniforms } from './materials';
import type { Pace, Production } from './night-show';
import { createPieces } from './pieces';
import { createRandom } from './random';
import { columbia, markTwain } from './river-boats';
import { driftPlace, sailPlace, type Place } from './ride-boats';
import { addStageHouses } from './tom-sawyer-island';
import { createWash, glowing } from './wash';
import { createWatchers, type Watcher } from './watchers';
import { momentOf, type Moment } from './world-of-color-scenes';
import { createWater, type Jet } from './world-of-color-water';

const ACROSS = { x: 1, z: 0 } as const;
// The water round the tip of the island, clear of where the ships sail.
const FRONT = -30;

function rowOf(kind: Jet['kind'], count: number, reach: number, z: number): readonly Jet[] {
    return Array.from({ length: count }, (_, i): Jet => {
        const along = (i / (count - 1)) * 2 - 1;
        return { kind, x: STAGE.x + along * reach, z: z - along * along * 0.5, along, odd: i % 2 };
    });
}
export const riverJets = (): readonly Jet[] => [
    ...rowOf('grid', 21, 1.3, FRONT),
    ...rowOf('whip', 14, 1.15, FRONT - 0.1),
    ...rowOf('geyser', 6, 1.2, FRONT + 0.05),
    ...rowOf('flame', 24, 1.3, FRONT + 0.1),
    ...rowOf('laser', 12, 0.08, STAGE.z - 0.1),
];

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
    const flat = new PlaneGeometry(6.4, 3.2).rotateX(-Math.PI / 2);
    const object = new Mesh(flat.translate(STAGE.x, 0.045, FRONT + 0.4), material);
    object.name = 'river shine';
    const second = new Color();
    return {
        object,
        move({ scene, before, mix }: Moment<RiverScene>) {
            const glowOf = (each: RiverScene | undefined, into: Color) =>
                each?.flame
                    ? into.set('#ff8a20').multiplyScalar(0.7)
                    : into
                          .set(each?.colours[1] ?? '#000000')
                          .multiplyScalar(0.1 + (each?.grid[1] ?? 0) * 0.45);
            own.colour.value
                .copy(glowOf(before, own.colour.value))
                .lerp(glowOf(scene, second), mix);
        },
    };
}

const EACH = 130;
const SPARKS = {
    vertexShader: `
            attribute float which;
            varying vec3 vTint;
            uniform float seconds, pointSize;
            uniform vec4 spots[${SPRAYS.length}];
            uniform vec3 kinds[${SPRAYS.length}], tints[${SPRAYS.length}];
            void main() {
                int i = int(which + .5);
                vec4 spot = spots[i];
                vec3 kind = kinds[i];
                bool burst = kind.z > .5;
                float age = burst ? fract(seconds / 3. + which * .37) : fract(seconds * .8 + position.z);
                float turn = position.x * 6.2832, up = position.y * 2. - 1.;
                vec3 ball = vec3(cos(turn) * sqrt(1. - up * up), up, sin(turn) * sqrt(1. - up * up));
                float lean = (position.x * 2. - 1.) * kind.y;
                vec3 fan = vec3(sin(lean), cos(lean), (position.y - .5) * .25) * (.7 + .3 * position.y);
                vec3 way = burst ? ball * (1. - exp(-age * 5.)) : fan * age * (2. - age);
                vec4 view = viewMatrix * vec4(spot.xyz + way * kind.x - vec3(0., age * age * .3, 0.), 1.);
                // Rockets come up from dark, because together they would flash
                float bright = pow(1. - age, 1.5) * (burst ? smoothstep(0., .12, age) : 1.);
                vTint = tints[i] * bright * spot.w * 2.2;
                gl_Position = spot.w > .01 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
                gl_PointSize = clamp((burst ? .2 : .09) * pointSize / -view.z, 1.4, 14.);
            }`,
    fragmentShader: `
            varying vec3 vTint;
            void main() {
                float r = length(gl_PointCoord - .5) * 2.;
                gl_FragColor = vec4(vTint * pow(max(1. - r, 0.), 1.4), 1.);
            }`,
} as const;
// Fans of sparks that pour for as long as they are lit, and rockets that burst now and then.
function createSprays({ pointSize }: Uniforms) {
    const random = createRandom(83);
    const [seeds, which]: [number[], number[]] = [[], []];
    SPRAYS.forEach((_, i) => {
        for (let k = 0; k < EACH; k++) {
            seeds.push(random(), random(), random());
            which.push(i);
        }
    });
    const geometry = new BufferGeometry()
        .setAttribute('position', new Float32BufferAttribute(seeds, 3))
        .setAttribute('which', new Float32BufferAttribute(which, 1));
    const spots = SPRAYS.map(({ at: [x, y, z] }) => new Vector4(x, y, z, 0));
    const kinds = SPRAYS.map(({ reach, wide, burst }) => new Vector3(reach, wide, burst ? 1 : 0));
    const tints = SPRAYS.map(({ colour }) => new Color(colour));
    const own = { seconds: { value: 0 }, spots: { value: spots } };
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...own, pointSize, kinds: { value: kinds }, tints: { value: tints } },
        ...SPARKS,
    });
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    object.name = 'sparks';
    return {
        object,
        move(at: number, beat: number) {
            own.seconds.value = beat;
            SPRAYS.forEach(({ from, to }, i) => {
                const spot = spots[i];
                if (spot) spot.w = MathUtils.clamp(Math.min(at - from, to - at), 0, 1);
            });
            object.visible = spots.some(({ w }) => w > 0);
        },
    };
}

// Adds light to something in its own colours, on top of how it is drawn already.
const spotlight = (strength: { value: number }) =>
    new ShaderMaterial({
        ...glowing,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        uniforms: { strength },
        vertexShader: `
            attribute vec3 color;
            varying vec3 vColour;
            uniform float strength;
            void main() {
                vec3 n = normalize(mat3(modelMatrix) * normal);
                vColour = color * strength * (.25 + .75 * clamp(n.z * .8 + n.y * .3 + .1, 0., 1.));
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec3 vColour;
            void main() { gl_FragColor = vec4(vColour, 1.); }`,
    });

const APPEARS = 1.2;
const place: Place = { at: new Vector3(), rotation: new Quaternion() };
// Puts an act where it belongs at a moment, and says how much of it is there, from 0 to 1.
function pose(act: Act, object: Object3D, at: number, seconds: number): number {
    const { from, to, aboard, raft, lift, grow } = act;
    const shown = MathUtils.clamp(Math.min(at - from, to - at) / APPEARS, 0, 1);
    const tall = grow?.(at) ?? 1;
    if (shown === 0 || tall === 0) return 0;
    const share = shown * shown * (3 - 2 * shown);
    object.scale.set(share, share * tall, share);
    if (lift && act.at) object.position.y = act.at[1] + lift(at);
    if (aboard) {
        if (!sailPlace(aboard, seconds, place)) return 0;
        object.position.copy(place.at);
        object.quaternion.copy(place.rotation);
        object.scale.setScalar(share);
    }
    if (raft !== undefined) {
        const along = raftAlong(from, raft, at);
        const near = MathUtils.clamp(Math.min(along + 1.5, 15.5 - along), 0, 1);
        driftPlace(along, place);
        object.position.copy(place.at);
        object.quaternion.copy(place.rotation);
        object.scale.setScalar(near * share);
        return near * share;
    }
    return share;
}

// The scenery stays dark, so that the eye goes to whoever is playing.
const UNLIT: ReadonlySet<string> = new Set(['set', 'light tower']);
function createCompany(uniforms: Uniforms) {
    const spot = spotlight({ value: 0.9 });
    const parts = ACTS.map((act, i) => {
        const decor = createDecor({ uniforms }, 91 + i);
        act.draw(decor);
        const object = decor.build();
        object.name = act.name;
        const figures = object.children.find((child) => child instanceof Mesh);
        if (figures instanceof Mesh && !UNLIT.has(act.name))
            object.add(new Mesh(figures.geometry, spot));
        if (act.at) object.position.set(...act.at);
        return { act, object };
    });
    return {
        object: new Group().add(...parts.map(({ object }) => object)),
        move(at: number, seconds: number, without: boolean) {
            for (const { act, object } of parts)
                object.visible = !(without && act.aboard) && pose(act, object, at, seconds) > 0.001;
        },
    };
}

const LIGHTS_UP = 8;
const SHIPS = [
    { ship: 'Columbia', draw: columbia, bright: 1 },
    { ship: 'Mark Twain', draw: markTwain, bright: 0.62 },
] as const;
// Follow-spots from the bank, which pick out each ship for as long as it has a cast aboard.
function createShipLights(uniforms: Uniforms) {
    const lit = SHIPS.map(({ ship, draw, bright }) => {
        const pieces = createPieces();
        draw(pieces.group(0, 0));
        const strength = { value: 0 };
        const object = new Mesh(pieces.build(uniforms).geometry, spotlight(strength));
        const cast = ACTS.find(({ aboard }) => aboard === ship);
        return { ship, object, strength, bright, from: cast?.from ?? 0, to: cast?.to ?? 0 };
    });
    return {
        object: new Group().add(...lit.map(({ object }) => object)),
        move(seconds: number, without: boolean) {
            for (const { ship, object, strength, bright, from, to } of lit) {
                const up = Math.min(seconds - from, to - seconds) / LIGHTS_UP;
                strength.value = MathUtils.clamp(up, 0, 1) * bright;
                object.visible = !without && up > 0 && sailPlace(ship, seconds, place);
                if (!object.visible) continue;
                object.position.copy(place.at);
                object.quaternion.copy(place.rotation);
            }
        },
    };
}

// The promenade along the river, from the bridge at New Orleans Square to Frontierland.
export const RIVERBANK = {
    west: -25,
    east: -16.4,
    north: -27.7,
    south: -24.6,
    best: 'north',
} as const;
export const riverAudience = (map: ResortMap): readonly Watcher[] =>
    gather(map, RIVERBANK, 560, 97);

// Where nothing may move, each scene stands still once it has fully begun.
const SETTLED = 6;
// Mickey among his fountains stands for the whole show while the day flies past.
const HELD = 60;
const QUICK_CHANGE = 20;

function heldAt(seconds: number, pace: Pace): number {
    if (pace === 'live' || seconds < 0) return seconds;
    if (pace === 'held') return HELD;
    const { from = 0, best = SETTLED } = momentOf(FANTASMIC_SCENES, seconds)?.scene ?? {};
    return from + best;
}

export function buildFantasmic(map: ResortMap, uniforms: Uniforms): Production {
    const pieces = createPieces();
    addStageHouses(pieces);
    const wash = createWash(pieces.build(uniforms).geometry, 'mill colours');
    const [water, mists, shine] = [createWater(riverJets(), ACROSS), createMists(), createShine()];
    const [sprays, company] = [createSprays(uniforms), createCompany(uniforms)];
    const shipLights = createShipLights(uniforms);
    const watchers = createWatchers(riverAudience(map), uniforms, createRandom(101));
    const playing = new Group().add(
        shine.object,
        wash.object,
        water.object,
        mists.object,
        sprays.object,
    );
    return {
        object: new Group().add(playing, company.object, shipLights.object, watchers.object),
        move({ seconds, gathered, pace, quick, time, ships }) {
            const over = FANTASMIC_SCENES.at(-1)?.from ?? FANTASMIC_SECONDS;
            const left = Math.max((seconds - over) / (FANTASMIC_SECONDS - over), 0);
            watchers.show(left * 2 - 1, gathered * 1.5 - 0.5);
            const at = heldAt(seconds, pace);
            const without = pace === 'held' || !ships;
            company.move(at, seconds, without);
            shipLights.move(seconds, without);
            const change = quick && pace === 'live' ? QUICK_CHANGE : undefined;
            const moment = momentOf(FANTASMIC_SCENES, at, change);
            playing.visible = moment !== undefined;
            if (!moment) return;
            const { scene, before = scene, mix } = moment;
            // The water dances by a clock of its own, or it would flicker when played quickly
            const beat = pace === 'live' ? time : at;
            water.move(moment, beat);
            mists.move(moment, beat);
            shine.move(moment);
            sprays.move(at, beat);
            const strength = MathUtils.lerp(moment.before?.lit ?? 0, scene.lit, mix);
            wash.move({ scene, before, change: mix, strength }, beat);
        },
    };
}
