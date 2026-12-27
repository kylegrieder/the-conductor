import { WALL } from './architecture';
import { addLetter } from './block-letters';
import { addBox } from './boxes';
import type { Pieces } from './pieces';

interface ShopSign {
    readonly words: string;
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly low: number;
    readonly wide: number;
    readonly board: string;
    readonly letters: string;
}

const LETTER = 0.075;
const SIGNS: readonly ShopSign[] = [
    // Over the corner of the Five & Dime
    {
        words: 'FIVE DIME',
        x: 1.385,
        z: 7.412,
        turn: -2.36,
        low: 0.42,
        wide: 0.74,
        board: '#2f7a45',
        letters: '#ffd04a',
    },
    {
        words: 'BIG TOP TOYS',
        x: 1.09,
        z: 8.945,
        turn: -Math.PI / 2,
        low: 0.4,
        wide: 0.7,
        board: '#b8322c',
        letters: '#f4e3b0',
    },
    // The market's, at the end of the street
    {
        words: 'MARKET',
        x: -1.03,
        z: 12.93,
        turn: -0.08,
        low: 0.4,
        wide: 0.5,
        board: '#b9cfc8',
        letters: '#d8322a',
    },
];

// Plain names on painted boards, big enough to read from the air.
export function addBuenaSigns(pieces: Pieces): void {
    for (const { words, x, z, turn, low, wide, board, letters } of SIGNS) {
        const put = pieces.group(x, z, 1, { turn });
        const half = wide / 2;
        addBox(put, board, [-half, half], [low, low + 0.14], [-0.04, 0.03]);
        addBox(put, '#e8dfc0', [-half - 0.01, half + 0.01], [low - 0.012, low], [-0.04, 0.045]);
        const lamp = low + 0.14;
        addBox(put, '#fff0cf', [-half, half], [lamp, lamp + 0.014], [-0.03, 0.045], WALL.glass);
        const gap = (wide - 0.06) / words.length;
        [...words].forEach((letter, i) => {
            const across = (i - (words.length - 1) / 2) * gap;
            const at = pieces.group(
                x + Math.cos(turn) * across + Math.sin(turn) * 0.034,
                z - Math.sin(turn) * across + Math.cos(turn) * 0.034,
                1,
                { turn },
            );
            const height = Math.min(LETTER, gap * 1.25);
            const look = { colour: letters, height, thick: height * 0.2, glow: true } as const;
            addLetter(at, letter, low + 0.07 - height / 2, look);
        });
    }
}
