import { CanvasTexture, Color, SRGBColorSpace, type Texture } from 'three';

import type { Flat, GreenKind, ResortMap } from '../map/types';
import { paintBuenaStreet, paintEsplanade } from './buena-paving';
import { paintHollywood, paintOverLawns } from './hollywood-paving';
import { PAINTED } from './materials';
import { extent, points } from './outline';
import { between, type Random } from './random';
import { ARCH_ROAD, ROUTE_66, ROUTE_WIDTH } from './route-66';
import { BEACH_SHORE } from './waterside';
import { landColour, type Zone, type Zones } from './zones';

type Brush = CanvasRenderingContext2D;

const PAVING: Readonly<Record<Zone, string>> = {
    street: '#b08a7c',
    adventure: '#a98d68',
    orleans: '#b3a596',
    bayou: '#a08a6b',
    frontier: '#b98a5f',
    galaxy: '#9c8568',
    fantasy: '#c4a5a0',
    toon: '#d3a986',
    tomorrow: '#aeb4bd',
    buena: '#b7a392',
    hollywood: '#b9a7a2',
    avengers: '#9d9fa2',
    cars: '#b0765a',
    fransokyo: '#a99a90',
    pier: '#998a84',
    paradise: '#c0ad95',
    grizzly: '#a08b72',
    vineyard: '#c9ad85',
    downtown: '#bba99a',
    plain: '#b1aca2',
};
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
const DESERT = ['#b99a6c', '#c09f74'] as const;
const ASPHALT = '#44464a';

// Autopia's roads are not mapped, only the planted islands between them.
const AUTOPIA: Flat = [
    13.6, -47.2, 18.2, -46.2, 25.4, -46, 27.4, -42.4, 28.8, -42.6, 31, -47.5, 30.6, -52.5, 27.5,
    -56.6, 22, -57.2, 17, -56.8, 15.4, -54, 13.6, -50.4,
];

function paint(
    scale: number,
    background: string,
    draw: (brush: Brush) => void,
    create = () => document.createElement('canvas'),
): Texture {
    const canvas = create();
    canvas.width = PAINTED.width * scale;
    canvas.height = PAINTED.depth * scale;
    // Chrome empties a canvas that is kept on the graphics chip when that chip's process restarts
    const brush = canvas.getContext('2d', { willReadFrequently: true });
    if (!brush) throw new Error('This browser cannot paint the ground');
    brush.fillStyle = background;
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.setTransform(scale, 0, 0, scale, -PAINTED.x * scale, -PAINTED.z * scale);
    brush.lineJoin = 'round';
    brush.lineCap = 'round';
    draw(brush);
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.anisotropy = 8;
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
    const { x0, x1, z0, z1 } = extent(points(outline));
    brush.beginPath();
    for (let z = z0; z < z1; z += 1.7) {
        for (let x = x0; x < x1; x += 0.27) {
            brush.moveTo(x, z);
            brush.lineTo(x, z + 0.9);
        }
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

export function paintGround(
    map: ResortMap,
    zones: Zones,
    random: Random,
    small: boolean,
    scale: number,
): Texture {
    const paving = ([x = 0, z = 0]: Flat) => PAVING[zones.zoneAt(x, z)];
    const texture = paint(scale, '#8f8a72', (brush) => {
        fill(brush, AUTOPIA, '#a3a39d');
        map.roads.forEach((road) => stroke(brush, road, 0.72, '#5f6163'));
        map.parking.forEach((outline) => paintParking(brush, outline));
        fill(brush, ORNAMENT_VALLEY, '#c69a72');
        map.paths.forEach((path) => stroke(brush, path, 0.62, paving(path)));
        for (const plaza of map.plazas) {
            fill(brush, plaza, paving(plaza));
            stroke(brush, plaza, 0.12, paving(plaza));
        }
        paintRoute66(brush);
        paintEsplanade(brush);
        paintBuenaStreet(brush);
        paintHollywood(brush);
        map.green.forEach(({ kind, outline }, i) => {
            const dry =
                kind === 'scrub' && zones.zoneAt(outline[0] ?? 0, outline[1] ?? 0) === 'cars';
            const shades = dry ? DESERT : GREENS[kind];
            fill(brush, outline, shades[i % shades.length] ?? '#5f8a3a');
            if (kind === 'grass') stroke(brush, outline, 0.05, '#d6cdbd');
        });
        paintOverLawns(brush);
        fill(brush, BEACH, '#cdb894');
        const total = small ? 9000 : 34000;
        const count = Math.min(total, 45 * scale * scale);
        paintSpeckles(brush, count, random);
        // Keep the planting seed stable across quality settings.
        for (let i = count; i < total; i++) for (let j = 0; j < 5; j++) random();
    });
    texture.anisotropy = scale <= 7 ? 1 : scale <= 10 ? 2 : 4;
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

// Darkens the ground beside walls and under trees, which the sun's shadows alone leave too clean.
export function paintShade(map: ResortMap, create?: () => HTMLCanvasElement): Texture {
    return paint(
        5,
        '#ffffff',
        (brush) => {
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
            for (const { x, y } of points(map.trees)) {
                brush.beginPath();
                brush.arc(x, y, 0.55, 0, 7);
                brush.fill();
            }
        },
        create,
    );
}

export function paintLamplight(
    map: ResortMap,
    zones: Zones,
    create?: () => HTMLCanvasElement,
): Texture {
    return paint(
        5,
        '#000000',
        (brush) => {
            brush.globalCompositeOperation = 'lighter';
            for (const path of map.paths) {
                const near = zones.nearest(path[0] ?? 0, path[1] ?? 0).distance < 13;
                stroke(brush, path, 1.5, near ? '#3a2410' : '#0d0a08');
                stroke(brush, path, 0.6, near ? '#4a3016' : '#100c08');
            }
            map.plazas.forEach((plaza) => fill(brush, plaza, '#4a3218'));
            for (const { x, z } of map.rides) {
                const colour = new Color(landColour(zones.nearest(x, z).land)).getHexString();
                const pool = brush.createRadialGradient(x, z, 0, x, z, 3.6);
                pool.addColorStop(0, `#${colour}99`);
                pool.addColorStop(1, `#${colour}00`);
                brush.fillStyle = pool;
                brush.fillRect(x - 4, z - 4, 8, 8);
            }
        },
        create,
    );
}
