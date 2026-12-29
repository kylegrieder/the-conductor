import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D } from 'three';

import { createCastle } from '../scene/castle';
import { addDumbo, addTeaParty, carrousel, FANTASYLAND_WHIRLS } from '../scene/fantasyland-rides';
import type { Uniforms } from '../scene/materials';
import { createPieces, type Pieces, type Put } from '../scene/pieces';
import { addFence } from '../scene/timber';
import { createWhirls, type Whirl, type Whirls } from '../scene/whirl';
import { recoloured, repaint } from './colours';
import type { OldPark } from './old-park';
import { addPennant, addStripedCone, looksAt, sidesOf, slab, type Side } from './solids';

const [STONE, PARAPET, CREAM] = ['#b9b4aa', '#cfc9bc', '#f3ead2'];
const [RED, BLUE, YELLOW, GREEN] = ['#c23a34', '#3a6fb0', '#e6b93c', '#3f8f63'];
const PAIRS: readonly (readonly [string, string])[] = [
    [RED, CREAM],
    [BLUE, CREAM],
    [YELLOW, RED],
    [GREEN, CREAM],
    [CREAM, BLUE],
];
const COURT = [0.2, -45] as const;
const WALL_HEIGHT = 0.95;

function addBattlements(put: Put, length: number): void {
    put(new BoxGeometry(length + 0.06, 0.05, 0.12), PARAPET, [0, WALL_HEIGHT, 0]);
    const teeth = Math.floor(length / 0.17);
    for (let i = 0; i < teeth; i++)
        put(new BoxGeometry(0.09, 0.1, 0.1), PARAPET, [
            ((i + 0.5) / teeth - 0.5) * length,
            WALL_HEIGHT + 0.07,
            0,
        ]);
}

// A canvas awning in stripes, with a scalloped edge that hangs from it.
function addAwning(put: Put, length: number, [first, second]: readonly [string, string]): void {
    const stripes = Math.max(4, Math.round(length / 0.11));
    const wide = length / stripes;
    for (let i = 0; i < stripes; i++) {
        const x = (i + 0.5) * wide - length / 2;
        const colour = i % 2 ? second : first;
        put(new BoxGeometry(wide, 0.012, 0.4), colour, [x, 0.52, 0.2], (cloth) => {
            cloth.rotation.x = 0.4;
        });
        put(new BoxGeometry(wide * 0.9, 0.07, 0.008), colour, [x, 0.415, 0.385]);
        put(new BoxGeometry(wide, 0.3, 0.016), colour, [x, 0.78, 0.012]);
    }
    for (const side of [-1, 1])
        put(new CylinderGeometry(0.012, 0.012, 0.42, 5), CREAM, [
            side * (length / 2 - 0.03),
            0.21,
            0.38,
        ]);
}

// A round tent-like turret beside each way in.
function addTurret(put: Put, x: number, colour: string, tall: number): void {
    put(new CylinderGeometry(0.15, 0.16, tall, 12), CREAM, [x, tall / 2, 0.06]);
    put(new CylinderGeometry(0.19, 0.17, 0.06, 12), colour, [x, tall, 0.06]);
    addStripedCone(put, [colour, CREAM], [0.2, tall + 0.03, 0.42], [x, 0.06], 12);
    addPennant(put, colour === YELLOW ? RED : YELLOW, x, tall + 0.44, 0.06);
}

function dress(pieces: Pieces, side: Side, i: number): void {
    const put = pieces.group(side.x, side.z, 1, { turn: side.turn });
    addBattlements(put, side.length);
    if (side.length < 0.55 || !looksAt(side, COURT)) return;
    const colours = PAIRS[i % PAIRS.length] ?? [RED, CREAM];
    put(new BoxGeometry(side.length * 0.8, 0.38, 0.02), '#4a4440', [0, 0.19, 0.01]);
    addAwning(put, side.length - 0.2, colours);
    if (side.length > 0.9) addTurret(put, 0, colours[0], 1.12);
    addTurret(put, side.length / 2, PAIRS[(i + 1) % PAIRS.length]?.[0] ?? BLUE, 0.98);
}

function addHalls(pieces: Pieces, park: OldPark): void {
    park.halls.fantasy.forEach((outline, i) => {
        pieces.group(0, 0)(slab(outline, WALL_HEIGHT), STONE, [0, 0, 0]);
        sidesOf(outline).forEach((side, j) => dress(pieces, side, i * 2 + j));
    });
}

// The big top of the Mickey Mouse Club Circus, with its ring of side walls and two poles.
function addBigTop(put: Put): void {
    const stripes = ['#cf4a4a', '#f6efe2'];
    addStripedCone(put, stripes, [1.9, 0, 0.6, 1.9], [0, 0], 36);
    addStripedCone(put, stripes, [2, 0.6, 0.62, 0.7], [0, 0], 36);
    addStripedCone(put, stripes, [0.7, 1.22, 0.42, 0.02], [0, 0], 36);
    addPennant(put, BLUE, 0, 1.62, 0);
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const [x, z] = [Math.cos(angle), Math.sin(angle)];
        put(new CylinderGeometry(0.012, 0.012, 0.72, 4), '#e8dcb8', [x * 1.98, 0.36, z * 1.98]);
        if (i % 3 === 0) addPennant(put, i % 2 ? YELLOW : RED, x * 1.98, 0.7, z * 1.98);
    }
    // The marquee at the way in, and the animals' wagons round the back.
    put(
        new BoxGeometry(0.8, 0.5, 0.7),
        '#f6efe2',
        [-1, 0.25, 1.75],
        (tent) => (tent.rotation.y = -0.5),
    );
    put(
        new ConeGeometry(0.62, 0.3, 4),
        '#cf4a4a',
        [-1, 0.65, 1.75],
        (tent) => (tent.rotation.y = 0.3),
    );
    [RED, BLUE, YELLOW, GREEN].forEach((colour, i) => {
        const at = [2.6, 0.17, -1.2 + i * 0.62] as const;
        put(new BoxGeometry(0.5, 0.2, 0.26), colour, at);
        put(new BoxGeometry(0.54, 0.03, 0.3), CREAM, [at[0], 0.29, at[2]]);
        put(new BoxGeometry(0.4, 0.13, 0.27), '#3a332e', [at[0], 0.18, at[2]]);
    });
}

const OLD_CANVAS = { '#7a62b0': '#c23a34', '#e9a9c9': '#3a6fb0', '#66aad1': '#c23a34' };
const OLD_ELEPHANTS = { '#c22f5a': '#c23a34', '#6a4a9c': '#3a6fb0', '#b8305a': '#c23a34' };
const OLD_CUPS = {
    '#b0305e': '#c8453c',
    '#7e4a9c': '#e6b93c',
    '#c84a7e': '#e6b93c',
    '#6a3f94': '#c8453c',
    '#8a5ab0': '#e6b93c',
    '#c86a9c': '#d8603c',
};

// In 1955 the horses were every colour that horses come in, and only later were all made white.
const COATS = ['#8a5a38', '#c9a679', '#8f8d8a', '#2c2826', '#f2ede2'];
const CHINA = ['#8fc0a0', '#f2ead2', '#e8a9a4'];

const swapsFor = (part: string) =>
    part.startsWith('carrousel') ? OLD_CANVAS : part.startsWith('tea') ? OLD_CUPS : OLD_ELEPHANTS;
const coloursFor = (part: string) =>
    part === 'carrousel horses' ? COATS : part === 'tea cups' ? CHINA : undefined;

function asItWas(whirl: Whirl, at: readonly [number, number]): Whirl {
    const parts = whirl.parts.map((part) => {
        const colours = coloursFor(part.name);
        const spread = Array.from(
            { length: part.count },
            (_, i) => colours?.[i % colours.length] ?? '#fff',
        );
        return {
            ...part,
            draw: (put: Put) => part.draw(recoloured(put, swapsFor(part.name))),
            ...(colours ? { colours: spread } : {}),
        };
    });
    return { ...whirl, at, parts };
}

export interface OldFantasyland {
    readonly object: Object3D;
    readonly whirls: Whirls;
}

// The pinks and lilacs of the castle's upper walls were painted on long afterwards.
const OLD_CASTLE = { '#e3a3a2': '#d3cfc6', '#ebcfd0': '#dedad0', '#c9b8d4': '#c3c2c0' };

export function createFantasyland(park: OldPark, uniforms: Uniforms): OldFantasyland {
    const at = (id: string) => park.spots[id] ?? ([0, 0] as const);
    const [ring, cups, elephants, tent] = ['carrousel', 'tea-party', 'dumbo', 'circus'].map(at);
    const pieces = createPieces();
    addHalls(pieces, park);
    const stand = (spot: readonly [number, number] | undefined, scale = 1) =>
        pieces.group(spot?.[0] ?? 0, spot?.[1] ?? 0, scale);
    carrousel(recoloured(stand(ring), OLD_CANVAS));
    addTeaParty(stand(cups, 0.9));
    addDumbo(recoloured(stand(elephants), OLD_ELEPHANTS));
    addFence(
        stand(elephants),
        Array.from({ length: 21 }, (_, i) => {
            const angle = (i / 20) * Math.PI * 2;
            return [Math.cos(angle) * 1.25, 0, Math.sin(angle) * 1.25] as const;
        }),
        { colour: YELLOW, height: 0.12 },
    );
    addBigTop(stand(tent));
    const [horses, dumbos, tea] = FANTASYLAND_WHIRLS;
    const whirls = createWhirls(
        [
            [horses, ring],
            [dumbos, elephants],
            [tea, cups],
        ].flatMap(([whirl, spot]) => {
            if (!whirl || !spot || 'length' in whirl || !('length' in spot)) return [];
            return [asItWas(whirl, spot)];
        }),
        uniforms,
    );
    const castle = repaint(createCastle(uniforms), OLD_CASTLE);
    return { object: new Group().add(pieces.build(uniforms), castle, whirls.object), whirls };
}
