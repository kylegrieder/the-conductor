import type { Vector2 } from 'three';

import type { GreenKind, ResortMap } from '../map/types';
import { CARS_TREES } from './cars-trees';
import { crownRoom } from './crown-room';
import { HOLLYWOOD_TREES, inBacklotGrove } from './hollywood-trees';
import { onHubBrick } from './hub-paving';
import { onBank } from './embankment';
import { filedBoxes } from './filed-boxes';
import { coveredGround } from './land-footprints';
import { MALL_BEDS } from './mall-gardens';
import { crowdsLoop, LOOP_PLANTS } from './pier-plants';
import { FOOT } from './matterhorn-rock';
import { GRIZZLY_PINES } from './grizzly-pines';
import { contains, extent, points } from './outline';
import { PARADE_WAY } from './parade-route';
import { toontownWoods } from './toontown-woods';
import { between, createRandom, type Random } from './random';
import { STREET_TREES, takenByStreetTree, underShadeTree } from './street-trees';
import { createZones, type Zone, type Zones } from './zones';

export interface Plant {
    readonly kind: 'round' | 'conifer' | 'palm' | 'shrub';
    readonly x: number;
    readonly z: number;
    readonly size: number;
    // How high the middle of a round crown is held, where a trunk is drawn for it.
    readonly up?: number;
}

// Plants per square map unit.
const DENSITY: Readonly<Record<GreenKind, number>> = { grass: 1.6, wood: 1.5, scrub: 3, sand: 0 };
const PALM_SHARE: Readonly<Partial<Record<Zone, number>>> = {
    adventure: 0.4,
    street: 0.1,
    buena: 0.5,
    hollywood: 0.6,
    pier: 0.5,
    paradise: 0.4,
    cars: 0.15,
};
const PALMLESS: ReadonlySet<Zone> = new Set(['bayou', 'frontier', 'galaxy', 'toon']);
const ALPINE: ReadonlySet<Zone> = new Set(['bayou', 'grizzly', 'frontier', 'galaxy']);
interface Trim {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
    readonly share: number;
    // The share for trees of a wood, which otherwise grow to their full size.
    readonly woods?: number;
    // Whether palms still grow here, which hide little.
    readonly palms?: true;
    // Whether every tree here has a round crown, because the tall conifers hide too much.
    readonly round?: true;
}

// Trees that are kept small, so that they never hide what stands behind them.
const TRIMMED: readonly Trim[] = [
    // The way in to Mickey's Toontown, and its lanes, whose trees are clipped small
    { west: 4.8, east: 8.6, north: -65, south: -60.6, share: 0.42, woods: 0.42 },
    { west: -6.4, east: 10.6, north: -73.6, south: -65.6, share: 0.52, woods: 0.55, round: true },
    { west: -3, east: 10.6, north: -65.6, south: -62, share: 0.6, woods: 0.6 },
    { west: -8.8, east: -3, north: -65.6, south: -60.2, share: 0.5, woods: 0.5, round: true },
    { west: -0.35, east: 1.2, north: -26.3, south: -15.9, share: 0.45 },
    { west: -3.4, east: 4, north: -15.9, south: -10, share: 0.75 },
    // The beds of the hub, which the streetcar circles
    { west: -1.8, east: 2.5, north: -35.4, south: -31.2, share: 0.42, round: true },
    // The banks of the castle's moat
    { west: -3, east: 4.2, north: -42.5, south: -36, share: 0.55 },
    // Fantasyland's courtyard
    { west: -4.5, east: 3.4, north: -50, south: -42.5, share: 0.5 },
    // The round planter in Tomorrowland, the trees at Space Mountain, then the rest of the way in
    { west: 16.9, east: 18.9, north: -31.2, south: -29.2, share: 0.4, round: true },
    { west: 15.8, east: 17.4, north: -29, south: -28.3, share: 0.48, round: true },
    { west: 5, east: 19.5, north: -37.6, south: -28.6, share: 0.5 },
    // The storybook canal's islands, and the little train beside it
    { west: -4.6, east: 7.4, north: -56, south: -50.4, share: 0.42, woods: 0.45, round: true },
    // The gardens beside the mall, and the chalet of the bobsleds
    { west: 9.4, east: 13.5, north: -57.2, south: -50.9, share: 0.5, woods: 0.5, round: true },
    { west: 8.9, east: 13.9, north: -50.9, south: -47.2, share: 0.55, woods: 0.55 },
    // The canal and the mall in front of the boat ride, then the grove east of it
    { west: 7.2, east: 13.5, north: -62.4, south: -57.2, share: 0.34, woods: 0.4, round: true },
    { west: 13.5, east: 19, north: -62.4, south: -57.2, share: 0.75, woods: 0.75, round: true },
    // Autopia, whose roads run between the trees
    { west: 13.5, east: 31.5, north: -57, south: -38.6, share: 0.7, woods: 0.85 },
    // The court in front of Pirates of the Caribbean, and the rest of New Orleans Square
    { west: -19, east: -15.2, north: -26.4, south: -23.6, share: 0.32 },
    { west: -25.8, east: -19, north: -26.6, south: -20.5, share: 0.45 },
    // The lawn of the Haunted Mansion, and the railroad station
    { west: -30.4, east: -26, north: -32.6, south: -26.8, share: 0.42 },
    { west: -29.5, east: -25.2, north: -26.8, south: -20.8, share: 0.5 },
    // The Treehouse, and the temple beside its queue bridge
    { west: -15.6, east: -13.1, north: -25.8, south: -22.6, share: 0.5, palms: true },
    { west: -14.9, east: -11.6, north: -23.4, south: -20.7, share: 0.75, woods: 0.75, palms: true },
    // The fronts of the boathouse and the Tiki Room, and the entrance arch
    { west: -11.6, east: -8, north: -27.3, south: -24.9, share: 0.75, palms: true },
    { west: -6.6, east: -3.6, north: -31, south: -29, share: 0.7, palms: true },
    // The leafy yard south of the Hyperion Theater
    { west: 17.9, east: 24.4, north: 18.6, south: 22.6, share: 0.62, round: true },
    // The river between the dock and the jungle, and the pool below Schweitzer Falls
    { west: -11.3, east: -7.8, north: -24.9, south: -22.6, share: 0.6, woods: 0.65, palms: true },
    { west: -8.7, east: -6.2, north: -19.9, south: -17.8, share: 0.7, woods: 0.7, palms: true },
    // Rainbow Ridge, then the station and rocks of Big Thunder Mountain
    { west: -10.6, east: -8.7, north: -42.4, south: -39, share: 0.4, woods: 0.45, round: true },
    { west: -15.4, east: -9, north: -50.8, south: -38, share: 0.5, woods: 0.5, round: true },
    // Frontierland's street, and the bank where the Mark Twain lands
    { west: -13.4, east: -4.4, north: -38, south: -32.6, share: 0.5, round: true },
    { west: -15.6, east: -13.4, north: -37.6, south: -30.5, share: 0.42, round: true },
    // The bridge over Bear Creek, and the tipis
    { west: -17.8, east: -15.4, north: -47.4, south: -44.4, share: 0.4, woods: 0.45, round: true },
    { west: -22.6, east: -19.8, north: -49.3, south: -47.2, share: 0.4, woods: 0.4, round: true },
    // Tiana's Bayou Adventure, the Hungry Bear and Fowler's Harbor
    { west: -36.2, east: -28.6, north: -37.4, south: -32.6, share: 0.4, woods: 0.4, round: true },
    { west: -34.4, east: -30.2, north: -43.4, south: -36.6, share: 0.5, woods: 0.5, round: true },
    { west: -28.4, east: -24, north: -35.6, south: -30.4, share: 0.55, round: true },
    // Tom Sawyer Island's tavern, cove, Castle Rock, fort and cabin
    { west: -21.8, east: -18, north: -33.6, south: -30, share: 0.5, woods: 0.5, round: true },
    { west: -23.4, east: -19.4, north: -39, south: -35.8, share: 0.42, woods: 0.45, round: true },
    { west: -26.4, east: -23.4, north: -40.4, south: -38, share: 0.45, woods: 0.45, round: true },
    { west: -29.4, east: -27, north: -43.9, south: -41, share: 0.42, woods: 0.45, round: true },
    { west: -28.1, east: -26.2, north: -49.8, south: -48, share: 0.4, woods: 0.4, round: true },
    // Black Spire Outpost, and the clearings of the Resistance's fighters
    { west: -28, east: -12, north: -66.6, south: -56, share: 0.36, woods: 0.36, round: true },
    { west: -12, east: -9.8, north: -61.4, south: -56.4, share: 0.5, woods: 0.55, round: true },
    { west: -24, east: -19, north: -56, south: -54.4, share: 0.45, woods: 0.45, round: true },
    { west: -36.6, east: -33.4, north: -53.4, south: -50.6, share: 0.45, woods: 0.45, round: true },
    { west: -39, east: -35.8, north: -56.8, south: -54, share: 0.42, woods: 0.42, round: true },
    { west: -39.6, east: -36.8, north: -54, south: -51, share: 0.4, woods: 0.4, round: true },
    // The shore of Pixar Pier and the ground round the Incredicoaster
    { west: -28, east: -11.5, north: 43, south: 53, share: 0.45, woods: 0.45, palms: true },
    // The terraces before The Little Mermaid, and the rides of Paradise Gardens
    { west: -28.6, east: -18.2, north: 32.6, south: 38.4, share: 0.42, palms: true },
    { west: -37.6, east: -28.6, north: 28.5, south: 41.5, share: 0.5, woods: 0.5, palms: true },
    // The two ends of San Fransokyo's bridge, and the wharf
    { west: -17.6, east: -10.6, north: 32.6, south: 42, share: 0.45, woods: 0.5, palms: true },
    // Grizzly River Run and its bridges, the Redwood Creek Challenge Trail, and the airfield
    { west: -21.6, east: -9.6, north: 13.4, south: 27, share: 0.95, woods: 0.95, palms: true },
    { west: -27.4, east: -21.6, north: 20.4, south: 28, share: 0.9, woods: 0.9, palms: true },
    { west: -13.8, east: -5, north: 8.6, south: 13.4, share: 0.7, woods: 0.7, palms: true },
    // Radiator Springs, and the desert round its racers' roads, which has no palms
    { west: -6.2, east: 9.8, north: 27, south: 42.4, share: 0.6, woods: 0.6, round: true },
    { west: -8.6, east: 11.6, north: 42.4, south: 58, share: 0.45, woods: 0.5, round: true },
    // The orchard round the Esplanade's booths, then Buena Vista Street and its little park
    { west: -6.4, east: -3.8, north: -4.6, south: -0.6, share: 0.5 },
    { west: -1.45, east: 3, north: 4.4, south: 7.1, share: 0.45 },
    { west: -1.2, east: 1.3, north: 7.1, south: 14.2, share: 0.36 },
    { west: 1, east: 4, north: 13.3, south: 15.8, share: 0.5 },
];
// The palms that line the Esplanade's western walks and the wall beside the gate.
const PALM_ROWS = [
    { west: -28.4, east: -25, north: -4.6, south: -3.45 },
    { west: -25, east: -17.5, north: -3.9, south: -2.95 },
    { west: -17.5, east: -14, north: -4.6, south: -3.2 },
    { west: -12.1, east: -9, north: -3, south: 0.7 },
    { west: -9, east: -6.5, north: -4.6, south: 0.7 },
    { west: -6.2, east: -4.2, north: -0.5, south: 0 },
    { west: -3.65, east: -3, north: -2.8, south: -0.6 },
    { west: -3.5, east: -2.9, north: 1.2, south: 3.2 },
    { west: -3.9, east: -1.5, north: 4.6, south: 6 },
] as const;
const inPalmRow = (x: number, z: number) =>
    PALM_ROWS.some(
        ({ west, east, north, south }) => x > west && x < east && z > north && z < south,
    );
// The leafy western side of Paradise Gardens and the forest of Grizzly Peak, where the aerial
// photograph shows hardly a palm.
const inGroves = (x: number, z: number) =>
    x > -45 && z < 40 && (x < -26 ? z > 24.4 : inBacklotGrove(x, z) || (x < -5 && z > 8 && z < 28));
// The north and the middle of Tom Sawyer Island and the jungle, which are unbroken canopies.
const THICK = [
    { west: -13.1, east: -3.9, north: -31, south: -17, times: 1.4 },
    { west: -30.5, east: -25, north: -48.4, south: -41, times: 1.5 },
    { west: -23, east: -18, north: -38, south: -33.6, times: 1.4 },
] as const;
// The jungle of the Jungle Cruise, whose crowns all but meet over its river.
const JUNGLE = { west: -13, east: -3.8, north: -24.6, south: -12.5, gap: 0.62 } as const;

function jungleTrees(map: ResortMap, dice: Random): readonly Plant[] {
    const { west, east, north, south, gap } = JUNGLE;
    const banks = map.green.map(({ outline }) => points(outline));
    const [wide, deep] = [Math.ceil((east - west) / gap), Math.ceil((south - north) / gap)];
    return Array.from({ length: wide * deep }, (_, i): Plant => {
        const x = west + ((i % wide) + between(dice, 0.1, 0.9)) * gap;
        const z = north + (Math.floor(i / wide) + between(dice, 0.1, 0.9)) * gap;
        const kind = dice() < 0.14 ? 'palm' : 'round';
        return { kind, x, z, size: between(dice, 0.8, 1.2) };
    }).filter(({ x, z }) => banks.some((bank) => contains(bank, x, z)));
}

// Half the width that a parade needs, and how much of a tree's size its crown reaches out.
const [FLOAT_ROOM, CROWN] = [0.24, 0.66];
// Trees beside the parades' ways are kept small enough for the floats to pass, or left out.
function besideParade(plant: Plant): Plant | undefined {
    const away = PARADE_WAY.reduce(
        (nearest, [x, z]) => Math.min(nearest, Math.hypot(plant.x - x, plant.z - z)),
        Infinity,
    );
    const size = Math.min(plant.size, (away - FLOAT_ROOM) / CROWN);
    if (size < 0.2 && size < plant.size) return undefined;
    return size === plant.size ? plant : { ...plant, size };
}
// Where a single tree would stand right in front of something people come to see.
const VIEWS = [
    // Tomorrowland's round planter, and the tables and rocket at Alien Pizza Planet
    [18.5, -30.2, 0.55],
    [17.3, -30.1, 0.15],
    [18.7, -28.8, 0.3],
    [19.7, -30.2, 0.5],
    // The tree or the pumpkin at the foot of Main Street, as seen from the station
    [0.4, -14.7, 1.25],
    // The parasols round the hub and in front of the Plaza Inn
    [1.2, -31.9, 0.15],
    [-0.7, -29.3, 0.15],
    [3.8, -29.7, 0.15],
    [3.4, -29, 0.15],
    [4, -28.6, 0.15],
    // CASEY JR and STORYBOOK LAND, spelled in flowers
    [-3.5, -51.95, 0.6],
    [-2.85, -52.02, 0.6],
    [-2.3, -52.3, 0.6],
    [-1.85, -52.72, 0.6],
    [4.85, -50.82, 0.6],
    [5.6, -50.98, 0.6],
    [6.1, -51.42, 0.6],
    [6.4, -52, 0.6],
    // The ways in to Snow White's and Pinocchio's rides
    [-0.55, -45.05, 0.5],
    [-0.95, -46.1, 0.5],
    // Alice's deck of leaves, and the tea party beside it
    [6.05, -46.1, 1.15],
    [4.95, -46.95, 0.65],
    [6.7, -48.55, 1.2],
    // Winnie the Pooh's track, platform and barn
    [-39.2, -36.45, 0.42],
    [-38.5, -36.8, 0.5],
    [-37.8, -36.85, 0.45],
    [-37.2, -37.3, 0.45],
    [-36.6, -37.6, 0.5],
    // The umbrellas in front of the test kitchen
    [10.72, 26.8, 0.6],
    [13.4, 26.78, 0.8],
    // Mickey's porch, Minnie's, the El CapiTOON's marquee and Roger Rabbit's front
    [-2.4, -70, 0.75],
    [0.1, -70.9, 0.55],
    [4.6, -70.1, 0.9],
    [8, -66.9, 0.7],
    // The gateway to Mickey's Toontown under the railroad
    [6.2, -62, 0.9],
    [6, -60.7, 0.7],
    // The clock tower and its canal, seen from the mall
    [12.4, -59.6, 1.3],
    [9.2, -58.7, 0.8],
    [13.6, -58.9, 0.4],
    // The footbridge in Goofy's yard
    [2.95, -65.8, 0.95],
    // The mouths of the railroad's hill, seen from the street, and the shuttle from the village
    [-8.6, -63.3, 0.9],
    [-6.1, -62.9, 1.2],
    [-3.6, -63.6, 0.9],
    [-13.6, -58.9, 0.8],
    [-12.5, -57.6, 0.7],
    // The court of Pirates of the Caribbean, the Haunted Mansion's porch, Adventureland's arch
    [-17.05, -24.8, 0.75],
    [-28.1, -29.8, 0.6],
    [-4, -30.3, 0.9],
    // Tiana's chute, the Hungry Bear's bridges, Fowler's Harbor and the Pooh Stix Bridge
    [-31.1, -35.1, 0.8],
    [-33.3, -36.7, 0.5],
    [-31.9, -37.3, 0.5],
    [-25.5, -32.4, 0.8],
    [-38.18, -36.2, 0.6],
    // San Fransokyo's bridge, the Mermaid's arch, Jessie's carousel and the bear of Grizzly Peak
    [-15.6, 35.6, 0.8],
    [-12.4, 37.1, 0.7],
    [-22.42, 34, 1],
    [-21.4, 49.6, 0.7],
    [-7.9, 23.9, 1],
    // The rockets of Golden Zephyr, King Arthur's horses and the bobsleds' last turn
    [-31.4, 33.6, 0.1],
    [0.4, -47.5, 1],
    [13, -42.88, 0.1],
    // The arch of Cars Land, the way in to the racers' queue, the truss and Fillmore's dome
    [-6, 41.6, 1.1],
    [-5.4, 42.4, 0.8],
    [3.3, 43.6, 0.95],
    [3.1, 45, 0.9],
    [-4.2, 33.1, 1],
] as const;
// The tall pines and cedars round Mickey's Toontown and Fantasyland, in metres by the survey.
const PINES = [
    ...GRIZZLY_PINES,
    [0.35, -66.05, 23],
    [2.05, -65.35, 24],
    [3.9, -65.45, 24],
    [4.6, -65.25, 21],
    [1.2, -65.45, 29],
    [-0.6, -65.4, 21],
    [-2.7, -65.35, 13],
    [9.4, -64.8, 23],
    [8.8, -64.35, 23],
    [7.5, -64.35, 17],
    [16.25, -61.75, 29],
    [15.55, -60.65, 29],
    [4.6, -60.6, 20],
    [5.55, -60.6, 19],
    [5.35, -58.85, 28],
    [3.3, -58.6, 27],
    [0.1, -58.05, 31],
    [5.25, -57.9, 29],
    [-1.5, -57.5, 23],
    [6.85, -56.55, 24],
    [2.25, -55.75, 18],
    [-1.95, -55.95, 29],
    [0.3, -55.8, 26],
    [-1.1, -55.75, 26],
    [-5, -55.75, 17],
    [-6.05, -55.45, 18],
    [-3.9, -55.4, 21],
    [-6.25, -54.05, 17],
    [-7.8, -50.55, 21],
    [-7.65, -49, 31],
    [-8.5, -47.8, 28],
    [-7.7, -47.25, 27],
    [-7.5, -46.2, 26],
    [-8.4, -45.8, 25],
    [-7.6, -45.4, 29],
] as const;
// Drawn shorter than they grow, so that the land behind them stays in view.
const PINE_SIZE = 0.036;
// The trees of the mall and its gardens as the aerial photograph shows them, by size.
export const MALL_TREES = [
    // In the planters
    [11.4, -56.5, 0.5],
    [10.42, -55.7, 0.55],
    [10.5, -55.28, 0.45],
    [10.85, -53.92, 0.55],
    [11.35, -52.85, 0.4],
    [10.45, -52.95, 0.5],
    [10.5, -52.42, 0.5],
    // The grove west of the mall
    [7.35, -56.35, 0.85],
    [8.45, -55.9, 0.7],
    [7.75, -55.35, 0.85],
    [8.45, -54.85, 0.65],
    [7.6, -54.3, 0.85],
    [8.45, -53.7, 0.65],
    [7.7, -53.35, 0.75],
    [7.2, -51.4, 0.6],
    [7.65, -50.8, 0.6],
    [6.9, -55, 0.7],
    [8.9, -54.3, 0.7],
    [8.3, -51.5, 0.75],
    [8.7, -50.4, 0.6],
    // Between the mall and the bobsleds
    [9.6, -50.25, 0.65],
    [10.45, -50, 0.55],
    [11.7, -50.9, 0.65],
    [12.4, -50.35, 0.7],
    [13.3, -48.75, 0.6],
    // Round the canal
    [9, -58.4, 0.45],
    [12.5, -59.08, 0.4],
    [13.05, -59.33, 0.35],
    [13.45, -59.8, 0.35],
    [14.2, -59.1, 0.55],
    [15.2, -60.3, 0.75],
] as const;
// The middles of the places in the wilder lands that pines grow round.
const PINE_COUNTRY = [
    [-37.8, -36.6],
    [-37.6, -53.4],
    [-35.5, -31.3],
    [-28.9, -38],
    [-27.3, -28.5],
    [-20.5, -63.15],
    [-23.5, 24.1],
    [-23.4, -28.7],
    [-14.8, 16.7],
    [-14, -34.9],
    [-13.4, -38.1],
    [-9.4, 7.5],
    [-4.5, -67.9],
    [-5.4, -28.4],
    [-1.6, -46],
    [-0.9, -43.8],
    [-1.02, 29.96],
] as const;
// The places beside the Matterhorn whose trees are broad-leaved, though its pines are close.
const LEAFY = [
    [7, -46.4],
    [6.7, -48.6],
    [11.9, -36.5],
    [19.4, -42.8],
    [1.3, -44],
    [22.9, -39.4],
] as const;
const PINES_REACH = 7;

function shuffled<T>(list: readonly T[], random: Random): readonly T[] {
    return list
        .map((item) => ({ item, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ item }) => item);
}

// Mixes a few in evenly, because slow devices draw only the first part of the list.
function spread<T>(list: readonly T[], few: readonly T[]): readonly T[] {
    const gap = Math.ceil(list.length / (few.length || 1));
    return list.flatMap((item, i) => {
        const extra = i % gap === 0 ? few[i / gap] : undefined;
        return extra === undefined ? [item] : [extra, item];
    });
}

const trimOf = (x: number, z: number) =>
    TRIMMED.find(({ west, east, north, south }) => x > west && x < east && z > north && z <= south);

function amongPines(zones: Zones, x: number, z: number): boolean {
    const from = ([atX, atZ]: readonly [number, number]) => Math.hypot(x - atX, z - atZ);
    const mountain = from(FOOT);
    if (mountain < PINES_REACH && LEAFY.every((place) => from(place) > mountain)) return true;
    return (
        ALPINE.has(zones.zoneAt(x, z)) && PINE_COUNTRY.some((place) => from(place) < PINES_REACH)
    );
}

export function plants(map: ResortMap, random: Random): readonly Plant[] {
    const zones = createZones(map);
    const tree = (x: number, z: number, size: number, dice = random): Plant => {
        const alpine = !trimOf(x, z)?.round && amongPines(zones, x, z);
        return { kind: alpine && dice() < 0.55 ? 'conifer' : 'round', x, z, size };
    };
    const planted = ({ x, y: z }: Vector2, dice: Random): Plant => {
        const trim = trimOf(x, z);
        const palm =
            dice() < (PALM_SHARE[zones.zoneAt(x, z)] ?? 0) ||
            (dice() < 0.03 && !PALMLESS.has(zones.zoneAt(x, z)));
        // Rolls the same dice as any other tree, so that the plants after it stay as they are
        if (inPalmRow(x, z)) return { kind: 'palm', x, z, size: between(dice, 0.62, 0.8) };
        if (palm && (!trim || trim.palms)) {
            const size = between(dice, 0.9, 1.25);
            return inGroves(x, z)
                ? { kind: 'round', x, z, size: size * (x < -26 ? 0.6 : 0.75) }
                : { kind: 'palm', x, z, size };
        }
        return tree(x, z, between(dice, 0.6, 1.15) * (trim?.share ?? 1), dice);
    };
    const mapped = [...points(map.trees).map((at) => planted(at, random)), ...LOOP_PLANTS];
    const scattered = map.green.flatMap(({ kind, outline }) => {
        const corners = points(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
        const thick = THICK.find(
            ({ west, east, north, south }) => mx > west && mx < east && mz > north && mz < south,
        );
        const density = DENSITY[kind] * (kind === 'wood' ? (thick?.times ?? 1) : 1);
        const count = Math.ceil((x1 - x0) * (z1 - z0) * density - random());
        return Array.from({ length: Math.max(count, 0) }).flatMap((): Plant[] => {
            const [x, z] = [between(random, x0, x1), between(random, z0, z1)];
            if (!contains(corners, x, z)) return [];
            if (kind === 'wood') {
                const share = trimOf(x, z)?.woods ?? 1;
                return [tree(x, z, between(random, 0.6, 1.1) * share)];
            }
            return [{ kind: 'shrub', x, z, size: between(random, 0.16, 0.42) }];
        });
    });
    const shade = CARS_TREES.map(([x, z, size]): Plant => ({ kind: 'round', x, z, size }));
    const canopies = map.buildings.filter(({ style }) => style === 'canopy');
    const solids = [
        ...[...map.mesas, ...canopies].map(({ outline }) => outline),
        ...coveredGround(map),
    ].map((outline) => ({ corners: points(outline), box: extent(points(outline)) }));
    const nearby = filedBoxes(solids);
    const inside = (x: number, z: number) =>
        nearby(x, x, z, z).some(
            ({ corners, box: { x0, x1, z0, z1 } }) =>
                x >= x0 && x <= x1 && z >= z0 && z <= z1 && contains(corners, x, z),
        );
    const clear = ({ x, z }: Plant) =>
        !onBank(x, z) &&
        !takenByStreetTree(x, z) &&
        !underShadeTree(x, z) &&
        !onHubBrick(x, z) &&
        !VIEWS.some(([vx, vz, radius]) => Math.hypot(x - vx, z - vz) < radius) &&
        !crowdsLoop(x, z) &&
        !inside(x, z);
    const fitted = crownRoom(map);
    const growing = (all: readonly Plant[]) =>
        all.filter(clear).flatMap((plant) => {
            const fits = fitted(plant);
            return (fits && besideParade(fits)) ?? [];
        });
    // Rolled apart from the rest, so that a new survey changes no tree that already stands
    const dice = createRandom(71);
    const surveyed = [
        ...points(map.surveyedTrees).map((at) => planted(at, dice)),
        ...toontownWoods(map, createRandom(1993)),
    ];
    const pines = PINES.map(([x, z, metres]): Plant => ({
        kind: 'conifer',
        x,
        z,
        size: metres * PINE_SIZE,
    }));
    const hand = [...MALL_TREES, ...HOLLYWOOD_TREES].flatMap(([x, z, size]): readonly Plant[] => {
        const planter = MALL_BEDS.some((bed) => contains(points(bed), x, z));
        const fits = inside(x, z) && !planter ? undefined : fitted({ kind: 'round', x, z, size });
        const passed = fits && besideParade(fits);
        return passed ? [passed] : [];
    });
    return spread(
        [
            ...shuffled([...growing([...mapped, ...scattered, ...shade]), ...STREET_TREES], random),
            ...growing(surveyed),
            ...growing(pines),
            ...growing(jungleTrees(map, createRandom(23))),
        ],
        hand,
    );
}
