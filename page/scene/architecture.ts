import type { BuildingStyle } from '../map/types';
import type { Zone } from './zones';

export type Palette = readonly [string, ...string[]];

// The wall patterns drawn by the shader in materials.ts, by number.
export const WALL = {
    bare: 0,
    grid: 1,
    victorian: 2,
    halfTimber: 3,
    planks: 4,
    outpost: 5,
    deco: 6,
    ribbon: 7,
    arcade: 8,
    lace: 9,
    toon: 10,
    ribs: 11,
    logs: 12,
    brick: 13,
} as const;

export type Roof = 'flat' | 'hip' | 'gable' | 'dome' | 'pagoda';

export interface Kit {
    readonly walls: Palette;
    readonly roofs: Palette;
    readonly trim: string;
    readonly pattern: number;
    readonly roof: Roof;
    // How steeply a sloped roof rises, against its usual pitch.
    readonly pitch: number;
    // Long walls become a row of fronts this wide, with parapets of differing height.
    readonly fronts?: { readonly width: number; readonly parapet: number };
    // Buildings with a larger footprint than this are show buildings, meant not to be noticed.
    readonly largest: number;
    // No building of this kind is drawn taller, in map units.
    readonly tallest?: number;
}

const kit = (
    walls: Palette,
    roofs: Palette,
    trim: string,
    pattern: number,
    roof: Roof,
    rest: Partial<Pick<Kit, 'pitch' | 'fronts' | 'largest'>> = {},
): Kit => ({ walls, roofs, trim, pattern, roof, pitch: 1, largest: 22, ...rest });

export const KITS: Readonly<Record<Zone, Kit>> = {
    // Turn-of-the-century brick and painted clapboard under bracketed cornices.
    street: kit(
        ['#b8604f', '#ecd9ae', '#a3bd9c', '#d99c74', '#a9bccd', '#efe4d2', '#c98a8f'],
        ['#59636f', '#6d4f48'],
        '#fbf5e6',
        WALL.victorian,
        'hip',
        { fronts: { width: 0.85, parapet: 0.26 } },
    ),
    // Los Angeles in the 1920s: stucco, clay tile and stepped parapets.
    buena: kit(
        ['#f0e2c6', '#dcb389', '#c5d2c0', '#e8c9a8', '#c08a68'],
        ['#b0593a', '#96492f'],
        '#4f8a80',
        WALL.arcade,
        'hip',
        { fronts: { width: 1.15, parapet: 0.24 } },
    ),
    // Bamboo and timber huts under thatch.
    adventure: kit(
        ['#93795a', '#7f6a50', '#a8926f'],
        ['#8b7a5e', '#756750', '#847e76', '#7c6353'],
        '#5f4a35',
        WALL.logs,
        'hip',
        { pitch: 1.7, fronts: { width: 1.2, parapet: 0.02 } },
    ),
    // Pastel stucco, tall shutters and iron-lace balconies.
    orleans: kit(
        ['#dba394', '#ecd59f', '#a5c2b2', '#e0b384', '#c9b6d3'],
        ['#5c5f63', '#6b5a52'],
        '#2c3a34',
        WALL.lace,
        'hip',
        { fronts: { width: 0.95, parapet: 0.1 } },
    ),
    // Board walls behind tall false fronts.
    frontier: kit(
        ['#a65a38', '#c48b55', '#8d6747', '#d8b680', '#76897f'],
        ['#6b4a37', '#7c5a44'],
        '#f1e4c6',
        WALL.planks,
        'gable',
        { fronts: { width: 0.9, parapet: 0.36 } },
    ),
    // Weathered cabins among the trees.
    bayou: kit(
        ['#7d6248', '#93765a', '#6a5a48'],
        ['#5a4a38', '#6b6a4a'],
        '#c9b48a',
        WALL.logs,
        'gable',
        { pitch: 1.3, fronts: { width: 1.1, parapet: 0.02 } },
    ),
    // Sun-bleached domes with rusted metal and few openings.
    galaxy: kit(
        ['#bda384', '#a98f70', '#ccb492'],
        ['#93866f', '#7d8b85', '#a8927a'],
        '#5c7f7c',
        WALL.outpost,
        'dome',
    ),
    // A Bavarian village: plaster, dark beams and steep coloured roofs.
    fantasy: kit(
        ['#efe1c4', '#e2caa2', '#ecd2c4'],
        ['#6c8083', '#a65145', '#7f7461', '#7e5a58'],
        '#6a4630',
        WALL.halfTimber,
        'gable',
        { pitch: 2.1, fronts: { width: 1, parapet: 0.03 } },
    ),
    // Bright, rounded and never quite straight.
    toon: kit(
        ['#f7c93f', '#f3866a', '#74c8dc', '#b5de70', '#f59fc4'],
        ['#dd4237', '#3a8fcd', '#7b4aa8', '#ec922a'],
        '#ffffff',
        WALL.toon,
        'hip',
        { pitch: 1.8, largest: 23, fronts: { width: 1.2, parapet: 0.12 } },
    ),
    // Plain white panels around show buildings that have no windows.
    tomorrow: kit(
        ['#f0efe9', '#dfe1e0', '#e6e3dc'],
        ['#b9bdbd', '#aeb4b6', '#c2c2bc'],
        '#4fb3cb',
        WALL.ribs,
        'flat',
        { largest: 60 },
    ),
    // Streamlined movie palaces and studio fronts.
    hollywood: kit(
        ['#f3e3c5', '#e9bd9b', '#c9d8c9', '#edd0cf'],
        ['#bdb5a5', '#a89f90'],
        '#c5503f',
        WALL.deco,
        'flat',
        { fronts: { width: 1.3, parapet: 0.36 }, largest: 60 },
    ),
    // A reclaimed Stark factory: brick, steel and glass.
    avengers: kit(
        ['#a75b45', '#8f989f', '#b06a50', '#76828b'],
        ['#68727a', '#555f68'],
        '#d8392b',
        WALL.brick,
        'flat',
        { largest: 60 },
    ),
    // Route 66 roadside stops in faded desert paint.
    cars: kit(
        ['#ecd3a6', '#dc8c58', '#93cbc0', '#f0e7d2', '#d8705a'],
        ['#ba5136', '#8f9188', '#cf8d49'],
        '#e24b36',
        WALL.victorian,
        'hip',
        { fronts: { width: 1.05, parapet: 0.24 } },
    ),
    // San Francisco wharf buildings with Tokyo roofs.
    fransokyo: kit(
        ['#c9503a', '#ead6ae', '#578f94', '#93483a'],
        ['#2b7276', '#3b4d66', '#93372d'],
        '#f3c552',
        WALL.brick,
        'pagoda',
        { pitch: 1.2, fronts: { width: 1.3, parapet: 0.03 } },
    ),
    // A white seaside pier with candy-coloured roofs.
    pier: kit(
        ['#fbf8ee', '#f8e59e', '#b7e1ee', '#fac0ab'],
        ['#2a87cb', '#e63f34', '#f5b932'],
        '#e63f34',
        WALL.victorian,
        'hip',
        { pitch: 1.5, fronts: { width: 1.2, parapet: 0.05 } },
    ),
    // A Victorian lakeside park with copper-green roofs.
    paradise: kit(
        ['#f0e3c6', '#cde2d9', '#f4dab1'],
        ['#3d8e83', '#c66a43'],
        '#fbf5e6',
        WALL.arcade,
        'hip',
        { pitch: 1.3, largest: 26, fronts: { width: 1.3, parapet: 0.05 } },
    ),
    // National-park lodges and an old airfield.
    grizzly: kit(
        ['#7b5638', '#916a44', '#6e5a3e'],
        ['#4c6148', '#5f4b39'],
        '#c9a96a',
        WALL.logs,
        'gable',
        { pitch: 1.3, fronts: { width: 1.3, parapet: 0.02 } },
    ),
    // A mission-style winery.
    vineyard: kit(['#f0dfbb', '#e0c394'], ['#ba6039', '#a85334'], '#8a5a36', WALL.arcade, 'hip', {
        fronts: { width: 1.2, parapet: 0.04 },
    }),
    downtown: kit(
        ['#eee2cc', '#d9b797', '#b4c5c8', '#cf8d66'],
        ['#a09a8d', '#8c857a'],
        '#fbf5e6',
        WALL.grid,
        'flat',
        { fronts: { width: 1.5, parapet: 0.2 }, largest: 80 },
    ),
    plain: kit(
        ['#cbc6b7', '#b7bfae', '#c4beae'],
        ['#d2cec5', '#bfbcb4'],
        '#a9a598',
        WALL.ribs,
        'flat',
    ),
};

const STONE: Palette = ['#a08e78', '#94836e', '#ab9a82'];
const { toon, cars, tomorrow } = KITS;

// Buildings people know on sight, which their land's own mix of colours would get wrong.
const STYLES: Readonly<Partial<Record<BuildingStyle, Kit>>> = {
    timber: kit(['#75563d'], ['#4f6350', '#465a4a'], '#5a4029', WALL.grid, 'gable', {
        pitch: 1.4,
        fronts: { width: 1.3, parapet: 0.02 },
        largest: Infinity,
    }),
    stone: kit(STONE, STONE, '#a08e78', WALL.bare, 'hip'),
    plain: { ...KITS.plain, pattern: WALL.bare },
    offices: {
        ...KITS.plain,
        walls: ['#ddd6c6', '#cfc9bc'],
        pattern: WALL.grid,
        largest: Infinity,
    },
    mickeys: { ...toon, walls: ['#f8dc82'], roofs: ['#d63a2f'], largest: 60 },
    minnies: { ...toon, walls: ['#f6b3cf'], roofs: ['#a56fc0'] },
    goofys: { ...toon, walls: ['#8fd0a0'], roofs: ['#e88a2c'] },
    // The building that Space Mountain shares with the Magic Eye Theater.
    spaceport: {
        ...tomorrow,
        walls: ['#eceae3'],
        roofs: ['#a9afb3'],
        largest: Infinity,
        tallest: 0.78,
    },
    smallworld: {
        ...tomorrow,
        pattern: WALL.ribbon,
        walls: ['#fdfdfb'],
        roofs: ['#e9eef2'],
        largest: Infinity,
    },
    flos: {
        ...tomorrow,
        pattern: WALL.ribbon,
        walls: ['#f6f7f4'],
        roofs: ['#58c4bd'],
        trim: '#f06a9b',
    },
    ramones: {
        ...cars,
        walls: ['#e9d3ae', '#7e5aa8', '#5fa86d'],
        trim: '#5fa86d',
        pattern: WALL.deco,
    },
    luigis: { ...cars, walls: ['#f5e6c0', '#e9c66b'], roofs: ['#3f8a4e'], trim: '#c9362b' },
    curios: { ...cars, walls: ['#b5503a'], pattern: WALL.planks },
    mission: { ...KITS.vineyard, pitch: 1 },
    tent: { ...KITS.plain, roofs: ['#f4f4f2'], trim: '#e4e6e8' },
    // The plain roofs behind the shopfronts and village houses that are drawn one by one.
    backlot: {
        ...KITS.plain,
        walls: ['#d9d2c2'],
        roofs: ['#c9c6bc', '#c0bdb4'],
        pattern: WALL.bare,
        largest: 0,
        tallest: 0.66,
    },
    // Big ride buildings that guests are not meant to notice.
    backstage: {
        ...KITS.plain,
        walls: ['#cbc5b4'],
        roofs: ['#d3cfc3'],
        pattern: WALL.bare,
        largest: 0,
        tallest: 0.8,
    },
    // North African mud brick around the Adventureland Bazaar.
    adobe: {
        ...KITS.vineyard,
        walls: ['#e2cda6', '#d8bf94', '#dcc7a4'],
        roofs: ['#cdbb99'],
        trim: '#a9784e',
        roof: 'flat',
        fronts: { width: 0.7, parapet: 0.2 },
        largest: Infinity,
    },
    // Pastel houses with white trim along the river.
    riverbelle: {
        ...KITS.street,
        walls: ['#dda08a', '#9ec0ca', '#efe6cc'],
        roofs: ['#86685c', '#7a6058'],
        trim: '#f2eee0',
        fronts: { width: 0.9, parapet: 0.05 },
    },
    cottage: {
        ...KITS.street,
        walls: ['#ebd3bf'],
        roofs: ['#8a7d78'],
        trim: '#ffffff',
        fronts: { width: 1.4, parapet: 0.03 },
    },
};

export function kitFor(style: BuildingStyle | undefined, zone: Zone): Kit {
    return (style && STYLES[style]) ?? KITS[zone];
}
