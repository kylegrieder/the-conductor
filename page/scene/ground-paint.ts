import {
    CanvasTexture,
    DataTexture,
    LinearFilter,
    LinearMipmapLinearFilter,
    SRGBColorSpace,
    type Texture,
} from 'three';

import type { Flat, GreenKind, ResortMap } from '../map/types';
import { paintBuenaStreet, paintEsplanade } from './buena-paving';
import { paintDowntown } from './downtown-paving';
import { paintHollywood, paintOverLawns } from './hollywood-paving';
import { paintBusBays } from './bus-paving';
import { paintHubBrick, paintHubPlaza } from './hub-paving';
import { PLAZA_LIGHT, type Lamplight, type Pool } from './lamplight';
import { BAY, bayPairs } from './lot-bays';
import { LAMPED, PAINTED } from './materials';
import { contains, extent, points, ring } from './outline';
import { between, type Random } from './random';
import { ARCH_ROAD, ROUTE_66, ROUTE_WIDTH } from './route-66';
import { BEACH_SHORE } from './waterside';
import { paintMainStreet } from './street-paving';
import { paintLagoon } from './waterfront-paving';
import { CANAL_BEDS, YELLOW_COURT } from './small-world-grounds';
import { FOUNTAIN } from './toontown-park';
import type { Zone, Zones } from './zones';

type Brush = CanvasRenderingContext2D;

const PAVING: Readonly<Record<Zone, string>> = {
    street: '#b08a7c',
    adventure: '#a39383',
    orleans: '#a39d97',
    bayou: '#a08a6b',
    frontier: '#a28c78',
    galaxy: '#8f8276',
    fantasy: '#ab989a',
    toon: '#92908c',
    tomorrow: '#a9a6a6',
    buena: '#a59b92',
    hollywood: '#a59d99',
    avengers: '#8f9193',
    cars: '#9b7d6e',
    fransokyo: '#9d8a88',
    pier: '#958987',
    paradise: '#a6988f',
    grizzly: '#978a7c',
    vineyard: '#a89286',
    downtown: '#bba99a',
    plain: '#b1aca2',
};
// The grey asphalt of the mall in front of the canal boat ride, and a red court west of it.
const MALL_PAVING = '#979096';
const FLOWER_COURT: Flat = [6.4, -60.7, 7.3, -60.65, 7.5, -60.1, 6.5, -60.05];
const GREENS: Readonly<Record<GreenKind, readonly string[]>> = {
    grass: ['#5f8a3a', '#6d9445', '#557f38'],
    wood: ['#3d6330', '#456b35'],
    scrub: ['#7a8450', '#6e7d47'],
    sand: ['#dcc898'],
};

// The sand and red earth between the racers' roads.
const ORNAMENT_VALLEY: Flat = [
    -8.2, 43, -6.2, 42.75, -5.2, 42.75, -3.5, 42.45, -1.2, 42.75, -0.6, 43, 0.9, 43.05, 1.7, 43.6,
    5, 43.8, 5.5, 43.2, 7, 42.3, 9.6, 42.3, 11.2, 44, 11.1, 46.8, 5.6, 53.8, 2, 51, -8, 51.2,
];
// The little beach beside Golden Zephyr.
const BEACH: Flat = BEACH_SHORE.flat();
// Earth of a land's own, where the map has scrub, sand or the floor of a forest.
const EARTH: Readonly<Partial<Record<Zone, Partial<Record<GreenKind, readonly string[]>>>>> = {
    cars: { scrub: ['#b99a6c', '#c09f74'] },
    frontier: { scrub: ['#a5805e', '#ad8a66'], sand: ['#b28d69'] },
    pier: { sand: ['#b9af97'] },
    grizzly: { grass: ['#46492f', '#3f452b'], wood: ['#393f28', '#40442c'] },
};
const ASPHALT = '#44464a';

// Autopia is planted all over, except where its own roads are drawn.
const AUTOPIA: Flat = [
    13.6, -47.2, 18.2, -46.2, 25.4, -46, 25.6, -42.4, 24.6, -41, 27.6, -39.2, 29, -39, 29.6, -42.6,
    31, -47.5, 30.6, -52.5, 27.5, -56.6, 22, -57.2, 17, -56.8, 15.4, -54, 13.6, -50.4,
];
// The two parks and the yards behind them, inside the roads that run round them.
const RESORT_GROUNDS: Flat = [
    -45.4, -59.5, -40.5, -65.5, -31.2, -70.8, -28.3, -79.4, 20.3, -79.8, 21.4, -66.5, 24.2, -61.5,
    30.6, -56, 31, -19.2, 28.6, -18.6, 27.9, 45.5, 24.6, 48.2, 9.4, 54.9, 9.4, 61.2, -38.4, 61.2,
    -44.6, 57.5, -45.4, 38, -45.3, 28.4, -38.5, 27.4, -28, 28.2, -15.3, 4, -15.6, 1.8, -7, 2.8, 7,
    4, 9, -5, -9, -7.6, -16, -5.2, -28, -3.4, -34, -9.6, -42.3, -20.6, -44.1, -26,
];
const BACKSTAGE = '#77797a';
export const BEDS = '#56713c';
// The wooded banks of Grizzly River Run, between its buildings and its channels.
const GRIZZLY_WOODS: Flat = [
    -20, 19, -17, 12.5, -12, 11, -5.4, 15.5, -5, 21, -6, 25.5, -13, 27, -18.5, 25.6,
];
// The courts of Black Spire Outpost, up to the foot of every wall.
const SPIRE_COURTS: Flat = [
    -30.6, -57.4, -28.2, -58, -26, -61.9, -23.2, -64, -22, -67, -18.6, -66, -17.2, -64.6, -14.8,
    -62.2, -12.4, -60.6, -11.4, -58.8, -12.5, -56.8, -14.2, -56, -19.5, -54.6, -23.5, -55, -28,
    -56.6,
];
// The brick streets of Mickey's Toontown, on the aerial photograph.
const TOON_BRICK: readonly Flat[] = [
    [3, -71.9, 5, -71.9, 5.3, -71.3, 5, -70, 4.2, -69.7, 3.1, -69.2, 2.8, -69.7, 2.9, -71],
    [3.3, -68.7, 4, -69.1, 4.05, -68.4, 4.9, -67.9, 4.4, -67.8, 3.8, -68.2],
    [5.6, -69.9, 6.3, -70.3, 7, -70.2, 7.2, -69.6, 6.9, -69.5, 6.2, -69.7],
    [
        5.8, -67.6, 6.6, -67.75, 7.1, -68.2, 7.8, -68.1, 8.2, -67.5, 9.1, -66.9, 8.7, -66.5, 7.6,
        -67.4, 6.4, -67.5,
    ],
];
// The planted banks of Storybook Land, inside and between Casey Jr.'s tracks.
const STORYBOOK_BANKS: Flat = [
    -4.75, -53.9, -3.9, -54.85, -2, -55.35, 2.2, -55.4, 4.4, -55.35, 5.6, -54.7, 6.1, -53.6, 6,
    -52.4, 5.2, -51.5, 3.9, -51.8, 3.2, -53, 2.6, -53.8, -1.9, -53.85, -2.3, -52.9, -3.3, -52.4,
    -4.6, -52.8,
];
const FOUNTAIN_RINGS = [
    [1.42, '#a7a39b'],
    [0.86, '#a8583f'],
    [0.76, '#b9a88e'],
] as const;
// The desert floor under Big Thunder Mountain's track.
const THUNDER_DESERT: Flat = [
    -15.5, -50.5, -10, -51, -7.3, -49.3, -7.6, -42, -12, -41.5, -15.8, -43, -16.5, -46.5,
];
const FORECOURT: Flat = [
    21.2, -40.6, 22.9, -41, 24.6, -41, 27.6, -39.2, 28, -38, 27.2, -36.6, 21.8, -36.6, 21.2, -38.4,
];

interface Area {
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly depth: number;
}

function drawn(area: Area, scale: number, background: string, draw: (brush: Brush) => void): Brush {
    const canvas = document.createElement('canvas');
    canvas.width = area.width * scale;
    canvas.height = area.depth * scale;
    // Chrome empties a canvas that is kept on the graphics chip when that chip's process restarts
    const brush = canvas.getContext('2d', { willReadFrequently: true });
    if (!brush) throw new Error('This browser cannot paint the ground');
    brush.fillStyle = background;
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.setTransform(scale, 0, 0, scale, -area.x * scale, -area.z * scale);
    brush.lineJoin = 'round';
    brush.lineCap = 'round';
    draw(brush);
    return brush;
}

const pixelsOf = (brush: Brush) =>
    brush.getImageData(0, 0, brush.canvas.width, brush.canvas.height);

function paint(scale: number, background: string, draw: (brush: Brush) => void): Texture {
    const { canvas } = drawn(PAINTED, scale, background, draw);
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.anisotropy = 8;
    // Tens of megabytes, which nobody looks at again once the graphics card has the picture.
    texture.onUpdate = () => (canvas.width = canvas.height = 1);
    return texture;
}

function trace(brush: Brush, line: Flat): void {
    brush.beginPath();
    points(line).forEach(({ x, y }) => brush.lineTo(x, y));
}

function stroke(brush: Brush, line: Flat, width: number, colour: string): void {
    trace(brush, line);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

function fill(brush: Brush, outline: Flat, colour: string, holes: readonly Flat[] = []): void {
    trace(brush, outline);
    brush.closePath();
    for (const hole of holes) {
        points(hole).forEach(({ x, y }, i) => (i ? brush.lineTo(x, y) : brush.moveTo(x, y)));
        brush.closePath();
    }
    brush.fillStyle = colour;
    brush.fill('evenodd');
}

function paintParking(brush: Brush, outline: Flat): void {
    brush.save();
    fill(brush, outline, '#6b6d70');
    brush.clip();
    brush.beginPath();
    for (const [x, z] of bayPairs(outline)) {
        brush.moveTo(x, z);
        brush.lineTo(x, z + 2 * BAY.long);
    }
    brush.strokeStyle = '#c9cbc8';
    brush.lineWidth = 0.03;
    brush.stroke();
    brush.restore();
}

function paintSpeckles(brush: Brush, count: number, random: Random): void {
    const { x, z, width, depth } = PAINTED;
    for (let i = 0; i < count; i++) {
        brush.fillStyle = random() < 0.5 ? '#00000012' : '#ffffff10';
        const size = between(random, 0.05, 0.5);
        const [left, top] = [between(random, x, x + width), between(random, z, z + depth)];
        brush.fillRect(left, top, size, size * between(random, 0.5, 1.6));
    }
}

function paintToontown(brush: Brush): void {
    for (const outline of TOON_BRICK) fill(brush, outline, '#a86f62');
    for (const [radius, colour] of FOUNTAIN_RINGS) {
        brush.beginPath();
        brush.arc(FOUNTAIN.x, FOUNTAIN.z, radius, 0, Math.PI * 2);
        brush.fillStyle = colour;
        brush.fill();
    }
}

function paintRoute66(brush: Brush): void {
    stroke(brush, ROUTE_66.flat(), ROUTE_WIDTH + 0.14, '#b8aa98');
    stroke(brush, ARCH_ROAD.flat(), 0.62, '#55565a');
    stroke(brush, ROUTE_66.flat(), ROUTE_WIDTH, ASPHALT);
    brush.save();
    brush.lineCap = 'butt';
    brush.setLineDash([0.22, 0.42]);
    stroke(brush, ROUTE_66.flat(), 0.035, '#d9d6c8');
    brush.restore();
}

function middle(outline: Flat): readonly [x: number, z: number] {
    const { x0, x1, z0, z1 } = extent(ring(outline));
    return [(x0 + x1) / 2, (z0 + z1) / 2];
}

export function paintGround(map: ResortMap, zones: Zones, random: Random, small: boolean): Texture {
    const planted = ring(AUTOPIA);
    const paving = ([x = 0, z = 0]: Flat) =>
        x > 4.2 && x < 17 && z > -62 && z < -46.5 ? MALL_PAVING : PAVING[zones.zoneAt(x, z)];
    const texture = paint(small ? 14 : 28, '#8f8a72', (brush) => {
        fill(brush, RESORT_GROUNDS, BACKSTAGE);
        for (const outline of map.ground.planted) {
            fill(brush, outline, BEDS);
            stroke(brush, outline, 0.08, BEDS);
        }
        for (const outline of map.ground.paved) {
            fill(brush, outline, paving(outline));
            stroke(brush, outline, 0.12, paving(outline));
        }
        fill(brush, SPIRE_COURTS, PAVING.galaxy);
        fill(brush, THUNDER_DESERT, '#a97f5c');
        fill(brush, GRIZZLY_WOODS, BEDS);
        fill(brush, AUTOPIA, GREENS.wood[0] ?? '#3d6330');
        fill(brush, FORECOURT, '#b9b6ac');
        fill(brush, STORYBOOK_BANKS, GREENS.grass[0] ?? '#5f8a3a');
        map.roads.forEach((road) => stroke(brush, road, 0.72, '#5f6163'));
        map.parking.forEach((outline) => paintParking(brush, outline));
        fill(brush, ORNAMENT_VALLEY, '#c69a72');
        map.paths.forEach((path) => stroke(brush, path, 0.62, paving(path)));
        for (const plaza of map.plazas) {
            fill(brush, plaza, paving(plaza));
            stroke(brush, plaza, 0.12, paving(plaza));
        }
        paintToontown(brush);
        paintBusBays(brush);
        paintRoute66(brush);
        paintDowntown(brush);
        paintEsplanade(brush);
        paintHubBrick(brush);
        paintMainStreet(brush);
        paintBuenaStreet(brush);
        paintHollywood(brush);
        map.green.forEach(({ kind, outline }, i) => {
            const [x = 0, z = 0] = outline;
            // Fantasyland's border cuts through the desert
            const desert = contains(ring(THUNDER_DESERT), ...middle(outline));
            const earth = EARTH[desert ? 'frontier' : zones.zoneAt(x, z)];
            const shades = earth?.[kind] ?? GREENS[kind];
            // Nothing on Batuu is mown
            const wild = kind !== 'wood' && zones.zoneAt(...middle(outline)) === 'galaxy';
            fill(brush, outline, wild ? '#4f5f3a' : (shades[i % shades.length] ?? '#5f8a3a'));
            if (kind === 'grass' && !wild && !contains(planted, x, z))
                stroke(brush, outline, 0.05, '#d6cdbd');
        });
        paintOverLawns(brush);
        paintHubPlaza(brush);
        paintLagoon(brush);
        fill(brush, BEACH, '#cdb894');
        for (const bed of CANAL_BEDS) {
            fill(brush, bed, '#5f4b42');
            stroke(brush, [...bed, ...bed.slice(0, 2)], 0.09, '#4f7a3c');
        }
        fill(brush, YELLOW_COURT, '#cbb85a');
        fill(brush, FLOWER_COURT, '#806461');
        paintSpeckles(brush, small ? 9_000 : 34_000, random);
    });
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

// Darkens the ground beside walls and under trees, which the sun's shadows alone leave too clean.
export function paintShade(map: ResortMap): Texture {
    return paint(5, '#ffffff', (brush) => {
        for (const { height, outline, holes = [] } of map.buildings) {
            const strength = Math.min(0.8, 0.25 + height * 0.5);
            brush.globalAlpha = strength;
            fill(brush, outline, '#000000', holes);
            brush.globalAlpha = strength * 0.6;
            brush.closePath();
            brush.lineWidth = 0.55;
            brush.strokeStyle = '#000000';
            brush.stroke();
        }
        brush.globalAlpha = 0.35;
        for (const { x, y } of points([...map.trees, ...map.surveyedTrees])) {
            brush.beginPath();
            brush.arc(x, y, 0.55, 0, 7);
            brush.fill();
        }
    });
}

const LAMP_SCALE = 5;

function paintPool(brush: Brush, { x, z, reach }: Pool, inner: string, outer: string): void {
    const pool = brush.createRadialGradient(x, z, 0, x, z, reach);
    pool.addColorStop(0, inner);
    pool.addColorStop(1, outer);
    brush.fillStyle = pool;
    brush.fillRect(x - reach, z - reach, reach * 2, reach * 2);
}

const byte = (share: number) =>
    Math.round(share * 255)
        .toString(16)
        .padStart(2, '0');

export function paintLamplight({ paths, plazas, pools }: Lamplight): Texture {
    const light = drawn(LAMPED, LAMP_SCALE, '#000000', (brush) => {
        brush.globalCompositeOperation = 'lighter';
        for (const { line, strokes } of paths)
            for (const [width, colour] of strokes) stroke(brush, line, width, colour);
        plazas.forEach((plaza) => fill(brush, plaza, PLAZA_LIGHT));
        for (const pool of pools)
            paintPool(brush, pool, `${pool.colour}${byte(pool.strength)}`, `${pool.colour}00`);
    });
    const height = drawn(LAMPED, LAMP_SCALE, '#000000', (brush) => {
        brush.globalCompositeOperation = 'lighten';
        for (const pool of pools) {
            const level = byte(pool.high ?? 0);
            if (pool.high) paintPool(brush, pool, `#${level}${level}${level}`, '#000000');
        }
    });
    const { data, width, height: rows } = pixelsOf(light);
    const { data: highs } = pixelsOf(height);
    // How high the light carries goes in the fourth channel, which a canvas would mix into the rest.
    for (let i = 0; i < data.length; i += 4) data[i + 3] = highs[i] ?? 0;
    const texture = new DataTexture(new Uint8Array(data.buffer), width, rows);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
}
