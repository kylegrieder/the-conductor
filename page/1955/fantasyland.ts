import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D } from 'three';

import { createCastle } from '../scene/castle';
import { addDumbo, addTeaParty, FANTASYLAND_WHIRLS } from '../scene/fantasyland-rides';
import type { Uniforms } from '../scene/materials';
import { createPieces, type Pieces, type Put } from '../scene/pieces';
import { addFence } from '../scene/timber';
import { createWhirls, type Whirl, type Whirls } from '../scene/whirl';
import { recoloured, repaint } from './colours';
import type { OldPark } from './old-park';
import { addPirateShip } from './pirate-ship';
import type { Hang, Signs } from './signs';
import { addPennant, addStripedCone } from './solids';
import { addTables } from './tables';
import { addCarrouselTent, addTournament } from './tournament';

const CREAM = '#f3ead2';
const [RED, BLUE, YELLOW, GREEN] = ['#c23a34', '#3a6fb0', '#e6b93c', '#3f8f63'];
// The big top of the Mickey Mouse Club Circus, with its ring of side walls and two poles.
function addBigTop(put: Put, hang: Hang): void {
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
    const look = { board: '#f6efe2', ink: RED, face: 'slab' } as const;
    hang('MAIN ENTRANCE', look, [0.7, 0.11], [-1.17, 0.43, 2.064], (sign) => {
        sign.rotation.y = -0.5;
    });
    [RED, BLUE, YELLOW, GREEN].forEach((colour, i) => {
        const at = [2.6, 0.17, -1.2 + i * 0.62] as const;
        put(new BoxGeometry(0.5, 0.2, 0.26), colour, at);
        put(new BoxGeometry(0.54, 0.03, 0.3), CREAM, [at[0], 0.29, at[2]]);
        put(new BoxGeometry(0.4, 0.13, 0.27), '#3a332e', [at[0], 0.18, at[2]]);
    });
}

const OLD_CANVAS = { '#7a62b0': '#c23a34', '#66aad1': '#c23a34' };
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

// Grey stone under slate-blue roofs: the pinks, the lilacs and the bright blue came long afterwards.
const OLD_CASTLE = {
    ...{ '#e3a3a2': '#c4bdb5', '#ebcfd0': '#d0cac1', '#c9b8d4': '#b5b1ae' },
    ...{ '#6a7d94': '#96979a', '#5a6c84': '#83858a', '#2450a8': '#46648c', '#7f9fce': '#8a9bb0' },
};

export const OLD_COLOURS = [OLD_CANVAS, OLD_ELEPHANTS, OLD_CUPS, OLD_CASTLE] as const;

// Long heraldic banners, hung on both sides of the gate over the drawbridge.
function addBanners(pieces: Pieces): void {
    for (const [x, first, second] of [
        [-0.42, RED, CREAM],
        [-0.16, '#d8803a', '#6a4a8a'],
        [0.94, '#d8803a', '#6a4a8a'],
        [1.2, RED, CREAM],
    ] as const) {
        const put = pieces.group(x, -39.95);
        put(new BoxGeometry(0.07, 0.6, 0.015), first, [-0.035, 0.72, 0]);
        put(new BoxGeometry(0.07, 0.6, 0.015), second, [0.035, 0.72, 0]);
        put(new BoxGeometry(0.18, 0.02, 0.03), YELLOW, [0, 1.03, 0]);
    }
}

export function createFantasyland(park: OldPark, uniforms: Uniforms, signs: Signs): OldFantasyland {
    const at = (id: string) => park.spots[id] ?? ([0, 0] as const);
    const [ring, cups, elephants, tent] = ['carrousel', 'tea-party', 'dumbo', 'circus'].map(at);
    const pieces = createPieces();
    addTournament(pieces, signs, park);
    addPirateShip(pieces.group(...at('pirate-ship'), 1, { turn: -1.2, base: 0.02 }));
    addTables(pieces, [3.1, -48.5], 12, ['#f1ede0', '#e8d9b0', '#f1ede0'], 0.8);
    addBanners(pieces);
    const stand = (spot: readonly [number, number] | undefined, scale = 1) =>
        pieces.group(spot?.[0] ?? 0, spot?.[1] ?? 0, scale);
    addCarrouselTent(stand(ring));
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
    addBigTop(stand(tent), signs.group(tent?.[0] ?? 0, tent?.[1] ?? 0));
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
