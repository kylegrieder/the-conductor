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
    glass: 14,
    rooms: 15,
    neon: 16,
    panels: 17,
    icy: 18,
    stone: 19,
    tiles: 20,
    snowy: 21,
} as const;

// Added to a wall's pattern to say when its lights go out: at bedtime, or as its store closes.
export const HOURS = { always: 0, bedtime: 32, untilTen: 64, untilEleven: 96, untilMidnight: 128 };
export const HOURS_STEP = 32;

// Panes of these colours are shop windows, which every model draws and none has to light itself.
export const LIT_GLASS: ReadonlySet<unknown> = new Set([
    '#33505c',
    '#39474a',
    '#36454a',
    '#3d4a4c',
    '#1f4a70',
    '#3e6e8a',
]);

export type Roof = 'flat' | 'hip' | 'gable' | 'pagoda';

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
    // Los Angeles in the 1920s: stucco and stepped parapets round flat roofs.
    buena: kit(
        ['#f0e2c6', '#dcb389', '#c5d2c0', '#e8c9a8', '#c08a68'],
        ['#a9a8a2', '#bdbcb6'],
        '#4f8a80',
        WALL.arcade,
        'flat',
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
        ['#8d7a64', '#a08c70', '#7c6a56', '#b39d7c', '#76897f'],
        ['#6f6252', '#7c6a56'],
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
        ['#b3a48e', '#a19581', '#c0b39d'],
        ['#c4bcab', '#b5ac9a', '#cdc6b6'],
        '#5c7f7c',
        WALL.outpost,
        'flat',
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
        ['#e3e4e0', '#dadcd9', '#e6e4de'],
        '#4fb3cb',
        WALL.ribs,
        'flat',
        { largest: 60 },
    ),
    // The sheds behind the scenes, because everything guests see here is modelled by hand.
    hollywood: kit(['#d9cbb0', '#cdbd9f'], ['#c9c6bc', '#b9b6ae'], '#b7a88c', WALL.ribs, 'flat', {
        largest: 60,
    }),
    avengers: kit(['#c4c1b8', '#b4b6b4'], ['#aeb2b2', '#9fa4a6'], '#989c9c', WALL.ribs, 'flat', {
        largest: 60,
    }),
    // Route 66 roadside stops in faded desert paint.
    cars: kit(
        ['#ecd3a6', '#dc8c58', '#93cbc0', '#f0e7d2', '#d8705a'],
        ['#ba5136', '#8f9188', '#cf8d49'],
        '#e24b36',
        WALL.victorian,
        'hip',
        { fronts: { width: 1.05, parapet: 0.24 } },
    ),
    // Warehouses on a wharf, under shallow roofs of corrugated metal.
    fransokyo: kit(
        ['#8e3a2e', '#d9c68c', '#4f7f76', '#c9ae86', '#476f7c'],
        ['#a9aaa4', '#8b9a9a', '#9a9c98'],
        '#2f6e5a',
        WALL.planks,
        'gable',
        { pitch: 0.8, fronts: { width: 0.72, parapet: 0.08 } },
    ),
    // A cream seaside pier with sea-blue roofs.
    pier: kit(
        ['#eadfc0', '#f4efe2', '#dfe6e0'],
        ['#5a9cae', '#4f90a4', '#5894a6'],
        '#f4efe2',
        WALL.victorian,
        'hip',
        { pitch: 1.5, fronts: { width: 1.2, parapet: 0.05 } },
    ),
    // A Victorian lakeside park with roofs of old copper.
    paradise: kit(
        ['#e8dcc0', '#f0e3c6', '#ecd8c0'],
        ['#7e9e8c', '#6fa08a'],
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
    vineyard: kit(['#f0dfbb', '#e0c394'], ['#9f6555', '#935a4b'], '#8a5a36', WALL.arcade, 'hip', {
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
const { tomorrow } = KITS;

const hall = (wall: string, roof: string): Kit => ({
    ...KITS.plain,
    walls: [wall],
    roofs: [roof],
    pattern: WALL.bare,
    largest: Infinity,
});

// Buildings people know on sight, which their land's own mix of colours would get wrong.
const STYLES: Readonly<Partial<Record<BuildingStyle, Kit>>> = {
    timber: kit(['#75563d'], ['#4f6350', '#465a4a'], '#5a4029', WALL.grid, 'gable', {
        pitch: 1.4,
        fronts: { width: 1.3, parapet: 0.02 },
        largest: Infinity,
    }),
    // Shops of Pixar Pier that stand on San Fransokyo's side of the water.
    seaside: KITS.pier,
    // Paradise Garden Grill and the hall beside the Mermaid.
    gardenhall: { ...KITS.paradise, roofs: ['#eceeea'], roof: 'flat', largest: Infinity },
    // Rushin' River Outfitters, in red boards under green trim.
    clapboard: {
        ...KITS.grizzly,
        walls: ['#a2301f'],
        roofs: ['#6f6862'],
        trim: '#3f6a4a',
        pattern: WALL.planks,
    },
    // The corrugated workshops of Grizzly Peak Airfield.
    shed: {
        ...KITS.grizzly,
        walls: ['#7a8070'],
        roofs: ['#c4c8c4'],
        trim: '#5a4a3c',
        pattern: WALL.ribs,
    },
    stone: kit(STONE, STONE, '#a08e78', WALL.bare, 'hip'),
    plain: { ...KITS.plain, pattern: WALL.bare },
    offices: {
        ...KITS.plain,
        walls: ['#ddd6c6', '#cfc9bc'],
        pattern: WALL.grid,
        largest: Infinity,
    },
    // The hotels across the streets from the resort, each in its own stucco.
    motel: {
        ...KITS.plain,
        walls: ['#e8d3b0', '#d9a883', '#e9e2d2', '#b9c9c4', '#cf8f6d', '#d8c79a', '#c7b7a6'],
        roofs: ['#b9b3a6', '#a89f92', '#c8bba6'],
        pattern: WALL.grid + HOURS.bedtime,
        largest: Infinity,
    },
    // The apartments across Walnut Street, whose windows show at night.
    flats: { ...KITS.plain, pattern: WALL.grid + HOURS.bedtime, largest: Infinity },
    // The building that Space Mountain shares with the Magic Eye Theater.
    spaceport: {
        ...tomorrow,
        walls: ['#eceae3'],
        roofs: ['#e2e3df'],
        largest: Infinity,
        tallest: 0.78,
    },
    // The blue deck between Space Mountain's wings.
    courtyard: {
        ...tomorrow,
        walls: ['#e4e6e8'],
        roofs: ['#87a2c4'],
        largest: Infinity,
    },
    smallworld: {
        ...tomorrow,
        pattern: WALL.ribbon,
        walls: ['#fdfdfb'],
        roofs: ['#e9eef2'],
        largest: Infinity,
    },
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
    // The flat-roofed halls behind the house fronts of Mickey's Toontown.
    toonstage: {
        ...KITS.plain,
        walls: ['#ead9b8'],
        roofs: ['#dcdad3'],
        pattern: WALL.bare,
        largest: Infinity,
        tallest: 0.72,
    },
    // Big ride buildings that guests are not meant to notice.
    backstage: {
        ...KITS.plain,
        walls: ['#cbc5b4'],
        roofs: ['#d3cfc3'],
        pattern: WALL.bare,
        largest: 0,
    },
    // The halls of Pirates of the Caribbean and Indiana Jones Adventure, and the latter's green sheds.
    sagehall: hall('#c6c4b4', '#b9c3be'),
    whitehall: hall('#cfd2cc', '#eceeea'),
    // The halls behind Pixar Pier
    showhall: hall('#cfd2cc', '#eceeea'),
    greenhall: hall('#8b9c85', '#9cae95'),
    tealhall: hall('#c6c4b4', '#5a8c96'),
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
    cottage: {
        ...KITS.street,
        walls: ['#ebd3bf'],
        roofs: ['#bfa987'],
        trim: '#ffffff',
        fronts: { width: 1.4, parapet: 0.03 },
    },
    // The halls on both sides of Disneyland's entrance, and the roofs over its gates.
    gatehouse: {
        ...KITS.street,
        walls: ['#efe2c8', '#e6d3b4', '#f1ead8'],
        roofs: ['#ebe6d6'],
        roof: 'flat',
        largest: Infinity,
    },
    turnstiles: { ...KITS.street, roofs: ['#a3ada5'], pitch: 0.4 },
};

export function kitFor(style: BuildingStyle | undefined, zone: Zone): Kit {
    return (style && STYLES[style]) ?? KITS[zone];
}
