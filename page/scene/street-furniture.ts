import { BoxGeometry, Group, type BufferGeometry, type Object3D } from 'three';

import type { ResortMap, Street } from '../map/types';
import { addBox } from './boxes';
import { createGlow } from './glow';
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { points, segments } from './outline';
import { createPieces, type Put } from './pieces';
import { bridges, LANE } from './streets';
import { porchLights, wallLamps } from './town-light';
import { LAMP_LOOKS, townLamps } from './town-lamps';
import { isUnderDeck } from './underpass';
import { createZones } from './zones';

const GREEN = '#2f5a50';
const LAMP_GAP = 4.5;
const LAMP_TOP = 0.86;
const KERB = 0.16;

export interface Post {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // How far its arm reaches over the road.
    readonly reach: number;
    readonly base: number;
}

const avenuesOf = (streets: readonly Street[]) => streets.filter(({ kind }) => kind !== 'freeway');

// A mast for every signal on the map, on the kerb to the right of the way the traffic runs.
export function signalPosts(map: ResortMap): readonly Post[] {
    const { streets, surroundings } = map;
    const rise = bridges(map);
    const placed: Post[] = [];
    for (const { x, y: z } of points(surroundings.signals)) {
        const near = avenuesOf(streets)
            .flatMap(({ line, lanes }) =>
                segments(line).map(([a, b]) => {
                    const ahead = b.clone().sub(a);
                    const along = ((x - a.x) * ahead.x + (z - a.y) * ahead.y) / ahead.lengthSq();
                    const at = a.clone().addScaledVector(ahead, Math.min(Math.max(along, 0), 1));
                    return { at, ahead: ahead.normalize(), lanes };
                }),
            )
            .map((found) => ({ ...found, gap: Math.hypot(found.at.x - x, found.at.y - z) }))
            .sort((a, b) => a.gap - b.gap)[0];
        if (!near || near.gap > 1) continue;
        const { at, ahead, lanes } = near;
        const side = (lanes * LANE) / 2 + KERB;
        const [px, pz] = [at.x - ahead.y * side, at.y + ahead.x * side];
        if (placed.some((post) => Math.hypot(post.x - px, post.z - pz) < 0.9)) continue;
        const turn = Math.atan2(ahead.x, ahead.y);
        placed.push({ x: px, z: pz, turn, reach: lanes * LANE * 0.8, base: rise(at.x, at.y) });
    }
    return placed;
}

// Lamps along the outer kerb of every avenue, spaced evenly.
export function streetLamps(map: ResortMap): readonly Post[] {
    const { streets } = map;
    const rise = bridges(map);
    return streets
        .filter(({ kind }) => kind === 'avenue')
        .flatMap(({ line, lanes }) => {
            let left = LAMP_GAP / 2;
            return segments(line).flatMap(([a, b]) => {
                const length = a.distanceTo(b);
                const ahead = b.clone().sub(a).normalize();
                const side = (lanes * LANE) / 2 + KERB;
                const found: Post[] = [];
                for (; left < length; left += LAMP_GAP) {
                    const at = a.clone().addScaledVector(ahead, left);
                    const [x, z] = [at.x - ahead.y * side, at.y + ahead.x * side];
                    const turn = Math.atan2(ahead.x, ahead.y);
                    const height = rise(at.x, at.y);
                    if (height < 0 && isUnderDeck(z)) continue;
                    // Beside the cutting they stand on the ground above, not down on the road
                    found.push({ x, z, turn, reach: 0.3, base: Math.max(height, 0) });
                }
                left -= length;
                return found;
            });
        });
}

function shape(draw: (put: Put) => void, uniforms: Uniforms): BufferGeometry {
    const pieces = createPieces();
    draw(pieces.group(0, 0));
    return pieces.build(uniforms).geometry;
}

// The arm runs across the road to the left, one unit long, so that it can be stretched to fit.
const mast = (put: Put) => {
    addBox(put, GREEN, [-0.022, 0.022], [0, 0.74], [-0.022, 0.022]);
    addBox(put, '#23262a', [0.03, 0.075], [0.28, 0.4], [-0.02, 0.02]);
};
const arm = (put: Put) => {
    addBox(put, GREEN, [0, 1], [0.7, 0.725], [-0.012, 0.012]);
    for (const x of [0.45, 0.72, 0.98]) {
        addBox(put, '#23262a', [x - 0.022, x + 0.022], [0.6, 0.74], [-0.03, 0.02]);
        addBox(put, '#35c46a', [x - 0.012, x + 0.012], [0.615, 0.645], [-0.036, -0.03]);
    }
};
const lamp = (put: Put) => {
    addBox(put, GREEN, [-0.012, 0.012], [0, LAMP_TOP], [-0.012, 0.012]);
    addBox(put, GREEN, [0, 0.3], [LAMP_TOP - 0.012, LAMP_TOP + 0.008], [-0.01, 0.01]);
    put(new BoxGeometry(0.1, 0.022, 0.05), '#e9e5d6', [0.27, LAMP_TOP - 0.02, 0]);
};

// A post with a head on either side.
const twin = (put: Put) => {
    addBox(put, '#8b9096', [-0.014, 0.014], [0, LAMP_TOP], [-0.014, 0.014]);
    addBox(put, '#8b9096', [-0.2, 0.2], [LAMP_TOP - 0.012, LAMP_TOP + 0.008], [-0.01, 0.01]);
    for (const x of [-0.18, 0.18]) {
        put(new BoxGeometry(0.1, 0.022, 0.06), '#e9e5d6', [x, LAMP_TOP - 0.02, 0]);
    }
};

// The lamps of the lots, side streets and freeway, with a point of light under every head.
function createTownLamps(map: ResortMap, avenues: readonly Post[], uniforms: Uniforms) {
    const lamps = townLamps(map, avenues);
    const glows = lamps.flatMap(({ x, z, turn, base, kind }) => {
        const look = LAMP_LOOKS[kind];
        const heads = look.twin ? [-0.18, 0.18] : [0.27];
        return heads.flatMap((out) => [
            x + Math.cos(turn) * out,
            base + look.height - 0.03,
            z - Math.sin(turn) * out,
        ]);
    });
    const place = (some: typeof lamps) =>
        some.map(({ x, z, turn, base, kind }): Instance => ({
            at: [x, base, z],
            size: [1, LAMP_LOOKS[kind].height / LAMP_TOP, 1],
            turn,
        }));
    const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    const zones = createZones(map);
    const works = wallLamps(map, zones, false);
    const homes = [...wallLamps(map, zones, true), ...porchLights(map)];
    const amber = (count: number) => Array.from({ length: count }, () => [1, 0.74, 0.44]).flat();
    return [
        ...[false, true].map((isTwin) => {
            const some = lamps.filter(({ kind }) => LAMP_LOOKS[kind].twin === isTwin);
            const mesh = instanced(shape(isTwin ? twin : lamp, uniforms), material, place(some));
            mesh.castShadow = false;
            return mesh;
        }),
        createGlow(glows, amber(glows.length / 3), { size: 0.55, strength: 0.7 }, uniforms),
        createGlow(works, amber(works.length / 3), { size: 0.34, strength: 0.6 }, uniforms),
        createGlow(
            homes,
            amber(homes.length / 3),
            { size: 0.34, strength: 0.6, atHome: true },
            uniforms,
        ),
    ];
}

export function createStreetFurniture(map: ResortMap, uniforms: Uniforms): Object3D {
    const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    const [signals, lamps] = [signalPosts(map), streetLamps(map)];
    const spot = ({ x, z, turn, base }: Post, stretch = 1): Instance => ({
        at: [x, base, z],
        size: [stretch, 1, 1],
        turn,
    });
    const glows = lamps.flatMap(({ x, z, turn, base }) => [
        x + Math.cos(turn) * 0.27,
        base + LAMP_TOP - 0.03,
        z - Math.sin(turn) * 0.27,
    ]);
    const warm = lamps.flatMap(() => [1, 0.72, 0.42]);
    return new Group().add(
        instanced(
            shape(mast, uniforms),
            material,
            signals.map((post) => spot(post)),
        ),
        instanced(
            shape(arm, uniforms),
            material,
            signals.map((post) => spot(post, post.reach)),
        ),
        instanced(
            shape(lamp, uniforms),
            material,
            lamps.map((post) => spot(post)),
        ),
        createGlow(glows, warm, { size: 0.6, strength: 0.7 }, uniforms),
        ...createTownLamps(map, lamps, uniforms),
    );
}
