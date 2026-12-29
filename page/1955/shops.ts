import type { Front, Row } from '../scene/storefronts';
import { SHOP_DEPTH } from '../scene/storefronts';
import { WALL } from '../scene/architecture';

// The fronts of 1955, coloured from photographs taken that summer, autumn and Christmas.
const [CREAM, WHITE, SLATE] = ['#f0dfae', '#f3efe2', '#5d6468'];
const { brick } = WALL;
type Fronts = readonly Front[];

const row = (from: Row['from'], to: Row['to'], fronts: Fronts, depth = SHOP_DEPTH): Row => ({
    from,
    to,
    depth,
    fronts,
});
const onRight = (...args: Parameters<typeof row>): Row => ({ ...row(...args), side: 'right' });

const front = (
    name: string,
    [width, storeys]: readonly [number, number],
    [wall, trim]: readonly [string, string],
    more: Partial<Front> = {},
): Front => ({ name, width, storeys, wall, trim, ...more });
const mansard = (colour: string) => ({ kind: 'mansard', colour }) as const;
const gable = (colour: string) => ({ kind: 'gable', colour }) as const;

const EMPORIUM = ['#ecd9a0', '#f6ecd0'] as const;
const EMPORIUM_ROOF = { roof: mansard('#6f7d74'), cresting: '#3b4a44' } as const;
const UPJOHN = ['#7f9ba6', '#efd58a'] as const;
const CARNATION = ['#a8564a', '#f3ead6'] as const;
const CARNATION_ROOF = { roof: mansard('#6a4a3c'), cresting: '#38424a' } as const;
const MARKET = ['#e9dcc4', '#f4eeda'] as const;
const MARKET_ROOF = { roof: mansard('#7d5548'), cresting: '#d9d2bf' } as const;
const PLAZA = ['#f1ece0', '#faf7ee'] as const;
const PLAZA_ROOF = { roof: mansard('#6d6058'), cresting: '#e8e2d2' } as const;
const [RED_STRIPE, PINK_STRIPE] = [['#b8403a', WHITE] as const, ['#d98f86', CREAM] as const];

const WEST: readonly Row[] = [
    row([-3.56, -10.7], [-3.56, -11.9], [front('Police', [1, 1.5], ['#9c5f50', CREAM])]),
    row(
        [-3.24, -11.9],
        [-3.24, -13.4],
        [
            front('City Hall', [1, 2], ['#a87862', '#ead9b4'], {
                pattern: brick,
                balcony: true,
                cresting: '#4a4a46',
                roof: mansard('#6e6a62'),
                turret: { at: 'middle', top: 'mansard', colour: '#6e6a62' },
            }),
        ],
    ),
    row(
        [-3.36, -13.5],
        [-3.36, -15.33],
        [
            front('Town Square porch', [1, 1.4], ['#a26a58', CREAM], { balcony: true }),
            front('Fire Department', [1, 2], ['#a65a4c', '#f0dfa8'], {
                pattern: brick,
                crown: 'stepped',
            }),
        ],
    ),
    row(
        [-4.3, -15.86],
        [-2.5, -15.86],
        [
            front('Wurlitzer annex', [1, 1.6], ['#cdbfa4', WHITE], { crown: 'stepped' }),
            front('Emporium, west wing', [2, 2], EMPORIUM, EMPORIUM_ROOF),
        ],
    ),
    row([-2.5, -15.72], [-1, -15.66], [front('Emporium', [1, 2], EMPORIUM, EMPORIUM_ROOF)]),
    row(
        [-1, -15.66],
        [-0.32, -16.35],
        [
            front('Emporium, corner', [1, 2], EMPORIUM, {
                ...EMPORIUM_ROOF,
                turret: { at: 'middle', top: 'mansard', colour: '#4f5f5a' },
            }),
        ],
    ),
    row(
        [-0.32, -16.35],
        [-0.32, -17.8],
        [front('Emporium, street', [1, 2], EMPORIUM, EMPORIUM_ROOF)],
    ),
    row(
        [-0.3, -17.8],
        [-0.3, -20.55],
        [
            front('Crystal Arcade', [9, 2], ['#4f8278', '#c9b678'], {
                roof: gable('#3f675f'),
                crown: 'arch',
            }),
            front('Tall brick front', [7, 2.7], ['#9a4c40', '#efe3cc'], {
                pattern: brick,
                crown: 'stepped',
                awning: ['#8c4038', '#8c4038'],
            }),
            front('Upjohn Pharmacy', [9, 2], UPJOHN, {
                crown: 'arch',
                awning: ['#e8d9b0', '#e8d9b0'],
            }),
        ],
    ),
    row(
        [-0.38, -20.62],
        [-1.6, -20.44],
        [front('Upjohn, side street', [1, 2], UPJOHN, { awning: ['#6f8894', '#6f8894'] })],
    ),
    row(
        [-2.4, -21.18],
        [-0.36, -21.55],
        [
            front('Carnation, side street', [1, 2], CARNATION, {
                ...CARNATION_ROOF,
                awning: PINK_STRIPE,
            }),
        ],
    ),
    row(
        [-0.32, -21.55],
        [-0.32, -22.5],
        [
            front('Carnation Ice Cream Parlor', [1, 2], CARNATION, {
                ...CARNATION_ROOF,
                awning: PINK_STRIPE,
                turret: { at: 'start', top: 'mansard', colour: '#6a4a3c' },
            }),
        ],
    ),
    row(
        [-0.34, -22.5],
        [-0.34, -26.06],
        [
            front('Sunny-View Farms', [4, 2.4], ['#86463a', '#f2ead2'], {
                pattern: brick,
                awning: [WHITE, '#b8403a'],
            }),
            front('Puffin Bake Shop', [4, 2], ['#dfbb5c', '#f4e6b0'], {
                pattern: brick,
                crown: 'arch',
                awning: [WHITE, '#6f8894'],
            }),
            front('Penny Arcade', [7, 1.9], ['#8c3434', '#e8d9b4'], { roof: gable('#7a4a44') }),
            front('Candy Palace', [7, 1.9], ['#d9a79a', WHITE], {
                crown: 'arch',
                awning: RED_STRIPE,
            }),
            front('Candy Palace, north', [3, 1.8], ['#a9b4b4', CREAM], { crown: 'pediment' }),
            front('Coca-Cola Refreshment Corner', [7, 2], ['#a9483e', '#efe0c0'], {
                pattern: brick,
                roof: mansard(SLATE),
                cresting: '#e8dfc8',
                awning: RED_STRIPE,
            }),
        ],
    ),
    row(
        [-0.38, -26.08],
        [-2.4, -25.74],
        [
            front('Refreshment Corner, side', [1, 2], ['#a9483e', '#efe0c0'], {
                pattern: brick,
                roof: mansard(SLATE),
                awning: RED_STRIPE,
            }),
        ],
    ),
];

const TOWN = ['#e8dfc8', '#fbf7ea'] as const;
const OPERA = ['#e6d9b4', WHITE] as const;
const BANK = ['#c4a48c', WHITE] as const;

const EAST: readonly Row[] = [
    onRight(
        [4.16, -10.4],
        [4.16, -12.2],
        [front('Bank of America', [1, 1.9], BANK, { crown: 'arch' })],
    ),
    onRight(
        [3.78, -12.3],
        [3.78, -13.9],
        [front('Opera House', [1, 2.5], OPERA, { crown: 'pediment', balcony: true })],
        0.6,
    ),
    onRight([4.14, -13.9], [4.14, -15.36], [front('Town Square, east', [1, 1.7], OPERA)]),
    onRight(
        [3.36, -15.66],
        [1.74, -15.72],
        [
            front('Maxwell House Coffee Shop', [6, 2], ['#d9c08a', WHITE], { balcony: true }),
            front('Town Square, north', [6, 2.8], TOWN, { cresting: '#c9c2ae' }),
        ],
    ),
    onRight([1.74, -15.72], [1.15, -16.28], [front('Town Square corner', [1, 2.8], TOWN)]),
    onRight(
        [1.15, -16.28],
        [1.15, -20.1],
        [
            front('Wonderland Music', [8, 2.8], ['#b9bdb6', WHITE], {
                awning: ['#4f6f5e', WHITE],
            }),
            front('Tobacconist', [5, 1.9], ['#ded2b4', WHITE], { crown: 'arch' }),
            front('Main Street Cinema', [9, 2], ['#a8604e', '#ecdcb8'], {
                pattern: brick,
                crown: 'arch',
            }),
            front('Jewelry shop', [4, 1.7], ['#7c9a8c', CREAM], { roof: gable('#5a5c58') }),
            front('Yale & Towne', [5, 2.1], ['#9c5a3c', CREAM], {
                pattern: brick,
                crown: 'pediment',
            }),
            front('Butcher shop', [4, 1.9], ['#f0ebdc', WHITE], {
                awning: ['#3c5a48', '#3c5a48'],
            }),
            front('Swift Market House', [7, 2], MARKET, {
                ...MARKET_ROOF,
                awning: ['#3c5a48', '#3c5a48'],
            }),
        ],
    ),
    onRight(
        [1.2, -20.24],
        [3.08, -20.63],
        [
            front('Swift Market House, side', [1, 2], MARKET, {
                ...MARKET_ROOF,
                turret: { at: 'start', top: 'mansard', colour: '#7d5548' },
            }),
        ],
    ),
    onRight(
        [3, -21.42],
        [1.3, -21],
        [
            front('Side street', [1, 2], ['#b9826c', CREAM], {
                pattern: brick,
                balcony: true,
            }),
        ],
    ),
    onRight(
        [1.06, -21.1],
        [1.06, -25.85],
        [
            front('Gibson greeting cards', [7, 1.9], ['#d8c39c', WHITE], {
                turret: { at: 'start', top: 'cone', colour: '#6f6a62' },
            }),
            front("Ellen's Gift Shop", [4, 2.1], ['#8a4438', WHITE], { pattern: brick }),
            front('Blue Bird Shoes', [4, 1.9], ['#e6dcc4', WHITE], { crown: 'pediment' }),
            front('Eastman Kodak', [8, 2.2], ['#9a4a3a', '#efe3cc'], {
                pattern: brick,
                crown: 'stepped',
                balcony: true,
                awning: ['#ece6d4', '#ece6d4'],
            }),
            front('Timex', [4, 1.8], ['#e6d3a0', WHITE], { roof: gable('#7a5a4a') }),
            front("Grandma's Baby Shop", [6, 2.5], ['#d9c7a8', '#4a3a34']),
            front('Intimate Apparel', [5, 1.8], ['#efe4c4', WHITE], {
                roof: gable('#8a7a62'),
                balcony: true,
            }),
            front('Ruggles China', [7, 2.1], ['#d6c8ac', '#e8dcc2'], { crown: 'pediment' }),
            front('Plaza Apartments', [11, 1.9], ['#ecd49a', '#f4e6c0'], {
                awning: ['#8a5a42', '#8a5a42'],
            }),
        ],
    ),
    onRight([1.2, -26.08], [3.3, -25.44], [front('On the hub', [1, 1.8], ['#d8c9a8', WHITE])]),
    onRight(
        [7.3, -24.76],
        [3.86, -26.34],
        [front('Red Wagon Inn, south', [1, 1.5], PLAZA, PLAZA_ROOF)],
    ),
    onRight(
        [3.86, -26.36],
        [4.44, -28.14],
        [front('Red Wagon Inn, west', [1, 1.5], PLAZA, PLAZA_ROOF)],
    ),
    onRight(
        [4.36, -28.16],
        [5.04, -29.2],
        [
            front('Red Wagon Inn', [1, 1.6], PLAZA, {
                ...PLAZA_ROOF,
                turret: { at: 'middle', top: 'mansard', colour: '#6d6058' },
            }),
        ],
    ),
    onRight(
        [5.06, -29.2],
        [5.06, -30.54],
        [front('Red Wagon Inn, north', [1, 1.5], PLAZA, PLAZA_ROOF)],
    ),
];

export const SHOPS: readonly Row[] = [...WEST, ...EAST];

type Block = readonly [x: number, z: number, width: number, depth: number, height: number];
// The plain halls that the fronts hide, as wide as the aerial photographs show them.
export const BACKS: readonly Block[] = [
    [-1.65, -18.2, 1.95, 4, 0.8],
    [-3.4, -17.2, 1.6, 2, 0.66],
    [-1.35, -23.7, 1.4, 3.7, 0.78],
    [-3.95, -13.4, 0.9, 3, 0.62],
    [2.45, -18, 1.9, 3.8, 0.8],
    [2.1, -23.4, 1.5, 3.7, 0.78],
    // The Opera House, which was the park's own sawmill and the largest hall in it.
    [6.8, -12.95, 3, 4.7, 1.12],
    [4.8, -13, 1, 4.6, 0.72],
    // The stores and workshops in the yard.
    [-4.3, -22.6, 0.7, 2.4, 0.5],
    [9.6, -16.9, 1.8, 1.3, 0.55],
    [12.6, -18.4, 1.2, 2.2, 0.5],
    [8.2, -20.4, 2.1, 1, 0.48],
    [14.8, -20.8, 2.4, 1.1, 0.5],
    [11.2, -22.4, 1.4, 0.9, 0.45],
    [10.6, -13.6, 1.3, 1.1, 0.46],
];
