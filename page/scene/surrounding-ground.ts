import { BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector2 } from 'three';

import type { Flat, GreenKind, ResortMap } from '../map/types';
import { DOWNTOWN_GROUNDS } from './downtown-paving';
import { BEDS } from './ground-paint';
import { bayLines } from './lot-bays';
import { litMaterial, type Uniforms } from './materials';
import { points, segments, triangles } from './outline';
import { beside, bridges, LANE } from './streets';
import { FULLY_PAINTED } from './surrounding-spots';
import { outsideUnderpass } from './underpass';

const REACH = { x0: -104, x1: 60, z0: -101, z1: 83 } as const;
const SKIRT = { x0: -150, x1: 106, z0: -147, z1: 129 } as const;
const GROUND = 0.012;
const MARKS = 0.085;
const TOWN = '#8d8a80';
// The colour of the open ground beyond, which the town fades into.
const COUNTRY = '#666a53';
const ROAD = '#62646a';
const PAVEMENT = '#b3aea4';
const PLAZA = '#b7a596';
const LOT = '#6b6d70';
// The yards behind the parks, where they reach past the painted ground.
const YARDS: readonly Flat[] = [
    [-28.6, -79.6, 20.3, -79.8, 21.2, -75.6, -28.6, -75.6],
    [-43.4, 57.6, 9.4, 57.6, 9.4, 61.2, -38.4, 61.2],
    // North of the parking structures, where trucks and trailers stand
    [-66.2, -97.3, -55, -97.3, -55, -91, -53.4, -88.3, -58.5, -87.3, -66.2, -87.3],
    [-84.4, -93.2, -75.3, -93.2, -75.3, -88.8, -84.4, -88.8],
];
const YARD = '#77797a';
const MARKING = '#a9abaa';
const POOL = '#4fb3c9';
const PAINT = '#dcdcd6';
const GREENS: Readonly<Record<GreenKind, string>> = {
    grass: '#64893f',
    wood: '#426632',
    scrub: '#74804b',
    sand: '#dcc898',
};
const ROAD_WIDTH = 0.62;
const PATH_WIDTH = 0.34;
const PAVEMENT_WIDTH = 0.3;

type Corner = Pick<Vector2, 'x' | 'y'>;
type Quad = readonly [Corner, Corner, Corner, Corner];

function createSheet() {
    const [position, colours]: [number[], number[]] = [[], []];
    const push = ({ x, y }: Corner, { r, g, b }: Color, height: number) => {
        position.push(x, height, y);
        colours.push(r, g, b);
    };
    // Lit from above only when its corners run anticlockwise as seen from there.
    const face = (
        [a, b, c]: readonly [Corner, Corner, Corner],
        [first, second, third]: readonly [Color, Color, Color],
        height = GROUND,
    ) => {
        const up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0;
        push(a, first, height);
        push(up ? b : c, up ? second : third, height);
        push(up ? c : b, up ? third : second, height);
    };
    const quad = (
        [a, b, c, d]: Quad,
        colour: string,
        height?: number,
        // The colour of the last two corners, where it is another one.
        far = colour,
    ) => {
        const [near, other] = [new Color(colour), new Color(far)];
        face([a, b, c], [near, near, other], height);
        face([a, c, d], [near, other, other], height);
    };
    const strip = (line: readonly Vector2[], from: number, to: number, colour: string) => {
        const [near, far] = [beside(line, from), beside(line, to)];
        near.slice(1).forEach((b, i) => {
            const [a, c, d] = [near[i], far[i + 1], far[i]];
            if (a && c && d) quad([a, b, c, d], colour);
        });
    };
    const area = (outline: Flat, colour: string) => {
        const paint = new Color(colour);
        triangles(points(outline)).forEach((corners) => face(corners, [paint, paint, paint]));
    };
    return {
        quad,
        strip,
        area,
        build(uniforms: Uniforms, order: number): Mesh {
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
            geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
            const up = position.map((_, i) => (i % 3 === 1 ? 1 : 0));
            geometry.setAttribute('normal', new Float32BufferAttribute(up, 3));
            const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
            // Layers in one plane are told apart by the order they are drawn in, not by depth.
            Object.assign(material, {
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -1,
                polygonOffsetUnits: -1,
            });
            const mesh = new Mesh(geometry, material);
            mesh.renderOrder = order;
            mesh.receiveShadow = true;
            return mesh;
        },
    };
}
type Sheet = ReturnType<typeof createSheet>;

// Everything round the painted ground, in four pieces.
function addTown({ quad }: Sheet): void {
    const { x0, x1, z0, z1 } = FULLY_PAINTED;
    for (const [west, east, north, south] of [
        [REACH.x0, REACH.x1, REACH.z0, z0],
        [REACH.x0, REACH.x1, z1, REACH.z1],
        [REACH.x0, x0, z0, z1],
        [x1, REACH.x1, z0, z1],
    ] as const) {
        const at = (x: number, y: number) => ({ x, y });
        quad([at(west, north), at(east, north), at(east, south), at(west, south)], TOWN);
    }
    const ends = [REACH, SKIRT].map(({ x0: west, x1: east, z0: north, z1: south }) => [
        { x: west, y: north },
        { x: east, y: north },
        { x: east, y: south },
        { x: west, y: south },
    ]);
    const [near = [], far = []] = ends;
    near.forEach((a, i) => {
        const [b, c, d] = [near[(i + 1) % 4], far[(i + 1) % 4], far[i]];
        if (b && c && d) quad([a, b, c, d], TOWN, undefined, COUNTRY);
    });
}

const beyondPaint = (outline: Flat): boolean => {
    const { x0, x1, z0, z1 } = FULLY_PAINTED;
    return points(outline).some(({ x, y }) => x < x0 || x > x1 || y < z0 || y > z1);
};

// The stretches of a road that leave the painted ground, and no more of what is painted there.
function partsBeyondPaint(line: Flat): readonly (readonly Vector2[])[] {
    const parts: Vector2[][] = [[]];
    for (const [from, to] of segments(line)) {
        const part = parts.at(-1);
        if (!beyondPaint([from.x, from.y, to.x, to.y])) {
            if (part?.length) parts.push([]);
        } else if (part?.length) part.push(to);
        else part?.push(from, to);
    }
    return parts.filter(({ length }) => length > 1);
}

function addLot(sheet: Sheet, outline: Flat): void {
    sheet.area(outline, LOT);
    for (const line of bayLines(outline)) {
        const ends = line.map(([x, z]) => new Vector2(x, z));
        sheet.strip(ends, -0.015, 0.015, MARKING);
    }
}

export function createSurroundingGround(map: ResortMap, uniforms: Uniforms): Mesh {
    const { roads, paths, plazas, parking, green, pools } = map.surroundings;
    const sheet = createSheet();
    addTown(sheet);
    // Parts of the resort that reach past its painted ground are drawn again on top of the town.
    YARDS.forEach((outline) => sheet.area(outline, YARD));
    map.ground.planted.filter(beyondPaint).forEach((outline) => sheet.area(outline, BEDS));
    map.roads
        .flatMap(partsBeyondPaint)
        .forEach((line) => sheet.strip(line, -ROAD_WIDTH / 2, ROAD_WIDTH / 2, ROAD));
    map.parking.filter(beyondPaint).forEach((outline) => addLot(sheet, outline));
    parking.forEach((outline) => addLot(sheet, outline));
    for (const { kind, outline } of [
        ...map.green.filter(({ outline }) => beyondPaint(outline)),
        ...green,
    ]) {
        sheet.area(outline, GREENS[kind]);
    }
    plazas.forEach((outline) => sheet.area(outline, PLAZA));
    roads.forEach((line) => sheet.strip(points(line), -ROAD_WIDTH / 2, ROAD_WIDTH / 2, ROAD));
    paths.forEach((line) => sheet.strip(points(line), -PATH_WIDTH / 2, PATH_WIDTH / 2, PLAZA));
    DOWNTOWN_GROUNDS.filter(([, outline]) => beyondPaint(outline)).forEach(([colour, outline]) =>
        sheet.area(outline, colour),
    );
    pools.forEach((outline) => sheet.area(outline, POOL));
    for (const { kind, lanes, oneWay, line } of map.streets) {
        if (kind === 'freeway') continue;
        const half = (lanes * LANE) / 2;
        for (const middle of outsideUnderpass(points(line))) {
            sheet.strip(middle, half, half + PAVEMENT_WIDTH, PAVEMENT);
            if (!oneWay) sheet.strip(middle, -half - PAVEMENT_WIDTH, -half, PAVEMENT);
        }
    }
    return sheet.build(uniforms, 1);
}

const BAR = { gap: 0.22, wide: 0.11, long: 0.34 } as const;

// The white bars of the crossings, which lie on top of the roads.
export function createCrossings({ streets, surroundings }: ResortMap, uniforms: Uniforms): Mesh {
    const sheet = createSheet();
    const rise = bridges({ streets, surroundings });
    for (const [from, to] of surroundings.crossings.map(points)) {
        if (!from || !to) continue;
        const length = from.distanceTo(to);
        const ahead = to.clone().sub(from).normalize();
        const side = { x: (-ahead.y * BAR.long) / 2, y: (ahead.x * BAR.long) / 2 };
        for (let along = 0.2; along < length - 0.2; along += BAR.gap) {
            const corner = (step: number, way: number) => ({
                x: from.x + ahead.x * (along + step) + side.x * way,
                y: from.y + ahead.y * (along + step) + side.y * way,
            });
            const { x, y } = corner(0, 0);
            sheet.quad(
                [corner(0, -1), corner(BAR.wide, -1), corner(BAR.wide, 1), corner(0, 1)],
                PAINT,
                MARKS + rise(x, y),
            );
        }
    }
    return sheet.build(uniforms, 2);
}
