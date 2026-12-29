import { BoxGeometry } from 'three';

import type { Pieces } from '../scene/pieces';
import type { Row } from '../scene/storefronts';
import { SHOPS } from './shops';
import type { Look, Signs } from './signs';

const [WHITE, CREAM, DARK] = ['#f4efe2', '#efe0b8', '#2c2a2a'];
const [RED, GREEN, GOLD] = ['#b4322c', '#24443a', '#e2bd62'];

interface Board extends Look {
    readonly words: string;
    // How much of its shop's width it takes up.
    readonly wide?: number;
}
const board = (words: string, colour: string, ink: string, more: Partial<Board> = {}): Board => ({
    words,
    board: colour,
    ink,
    ...more,
});

// Along the front, over the windows, worded as photographs of 1955 show wherever one can be read.
export const BOARDS: Readonly<Record<string, Board>> = {
    'City Hall': board('CITY HALL', '#6b4a3c', GOLD, { wide: 0.5 }),
    'Fire Department': board('FIRE DEPT.', '#7d2f28', GOLD, { wide: 0.6 }),
    'Bank of America': board('BANK OF AMERICA', '#efe6d2', DARK, { wide: 0.8 }),
    'Opera House': board('OPERA HOUSE', WHITE, '#6b4a3c', { wide: 0.7 }),
    Emporium: board('EMPORIUM', '#6d2f2a', GOLD, { wide: 0.7 }),
    'Emporium, street': board('EMPORIUM', '#6d2f2a', GOLD, { wide: 0.6 }),
    'Crystal Arcade': board('CRYSTAL ARCADE', '#2f5f54', '#e8b9a0', { wide: 0.8 }),
    'Upjohn Pharmacy': board('UPJOHN PHARMACY', '#2a4038', CREAM, { wide: 0.86 }),
    'Carnation Ice Cream Parlor': board('Carnation Company', WHITE, RED, { face: 'script' }),
    'Sunny-View Farms': board('SUNNY-VIEW FARMS, INC.\nJELLIES & JAMS', WHITE, DARK),
    'Puffin Bake Shop': board('PUFFIN\nBAKE SHOP', WHITE, '#5a4a3a', { rim: '#5a4a3a' }),
    'Penny Arcade': board('PENNY ARCADE', '#8c3434', '#fff0c0', { face: 'slab', wide: 0.8 }),
    'Candy Palace': board('CANDY PALACE', WHITE, '#a8423c', { wide: 0.8 }),
    'Coca-Cola Refreshment Corner': board('REFRESHMENT CORNER', RED, WHITE, { wide: 0.8 }),
    'Maxwell House Coffee Shop': board('MAXWELL HOUSE COFFEE', '#2f4a66', WHITE, { wide: 0.8 }),
    'Wonderland Music': board('WONDERLAND\nMUSIC CO.', '#6f7f7a', '#fff0c0', { face: 'slab' }),
    Tobacconist: board('TOBACCONIST', '#ded2b4', DARK, { wide: 0.86 }),
    'Main Street Cinema': board('MAIN STREET CINEMA', '#2f3f5a', '#fff0c0', { wide: 0.7 }),
    'Yale & Towne': board('YALE & TOWNE', '#e0ac3a', DARK, { wide: 0.86 }),
    'Butcher shop': board('BUTCHER SHOP', '#5d7a66', WHITE, { wide: 0.86 }),
    'Swift Market House': board('MARKET HOUSE', RED, WHITE, { wide: 0.8 }),
    'Gibson greeting cards': board('GIBSON', '#e6d9b8', '#3a5a4a', { wide: 0.5 }),
    'Blue Bird Shoes': board('BLUE BIRD SHOES\nFOR CHILDREN', WHITE, '#2f5a8a'),
    'Intimate Apparel': board('INTIMATE APPAREL', '#3a3430', CREAM),
    'Ruggles China': board('RUGGLES CHINA & GLASS SHOP', WHITE, DARK),
    'Red Wagon Inn': board('RED WAGON INN', WHITE, RED, { wide: 0.7 }),
};

// Hung out over the pavement with their letters one above another, read from up and down the street.
export const HANGING: Readonly<Record<string, Board>> = {
    'Tall brick front': board('THE UPJOHN CO', GREEN, WHITE),
    'Carnation Ice Cream Parlor': board('CARNATION', WHITE, RED),
    'Sunny-View Farms': board('JELLIES & JAMS', WHITE, '#4a7a4a'),
    'Swift Market House': board('SWIFT', RED, WHITE),
    'Gibson greeting cards': board('GIBSON', '#dfe3c4', GREEN),
    'Eastman Kodak': board('EASTMAN', '#8f2f28', '#f0b04a'),
};
const KODAK = board('Kodak', '#edbb3c', RED, { face: 'slab', rim: RED });

const stacked = (words: string) =>
    words
        .split(' ')
        .flatMap((word) => [...word])
        .join('\n');

const [ABOVE_WINDOWS, LETTER] = [0.515, 0.075] as const;

interface Shop {
    readonly name: string;
    readonly x: number;
    readonly width: number;
    readonly out: number;
}
function shopsOf({ from, to, side = 'left', fronts }: Row) {
    const along = side === 'left' ? 1 : -1;
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const total = fronts.reduce((sum, { width }) => sum + width, 0);
    let walked = 0;
    const shops = fronts.map(({ name, width: share, balcony }): Shop => {
        const width = (share / total) * Math.hypot(dx, dz);
        walked += width;
        return { name, width, x: along * (walked - width / 2), out: balcony ? 0.225 : 0.075 };
    });
    return { shops, turn: Math.atan2(-dz * along, dx * along) };
}

export function addShopSigns(pieces: Pieces, signs: Signs): void {
    for (const row of SHOPS) {
        const { shops, turn } = shopsOf(row);
        const put = pieces.group(...row.from, 1, { turn });
        const hang = signs.group(...row.from, { turn });
        for (const { name, x, width, out } of shops) {
            const flat = BOARDS[name];
            if (flat) {
                const lines = flat.words.split('\n').length;
                const size = [width * (flat.wide ?? 0.94), 0.06 + lines * 0.045] as const;
                const y = ABOVE_WINDOWS + (lines - 1) * 0.02;
                const box = new BoxGeometry(size[0] + 0.02, size[1] + 0.02, out - 0.005);
                put(box, flat.rim ?? '#d8cdb4', [x, y, (out - 0.005) / 2]);
                hang(flat.words, flat, size, [x, y, out]);
            }
            const tall = HANGING[name];
            if (!tall) continue;
            const words = stacked(tall.words);
            const height = words.split('\n').length * LETTER;
            const y = 0.66 + height / 2;
            put(new BoxGeometry(0.022, height + 0.03, 0.13), GOLD, [x, y, 0.13]);
            for (const way of [-1, 1])
                hang(words, tall, [0.105, height], [x + way * 0.0125, y, 0.13], (sign) => {
                    sign.rotation.y = (way * Math.PI) / 2;
                });
            if (name !== 'Eastman Kodak') continue;
            put(new BoxGeometry(0.02, 0.12, 0.24), RED, [x, 0.6, 0.19]);
            for (const way of [-1, 1])
                hang(KODAK.words, KODAK, [0.24, 0.12], [x + way * 0.012, 0.6, 0.19], (sign) => {
                    sign.rotation.y = (way * Math.PI) / 2;
                });
        }
    }
}
