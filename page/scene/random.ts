export type Random = () => number;

// Seeded, so every visitor sees the same park.
export function createRandom(seed: number): Random {
    let state = seed;
    return () => {
        state = (state * 16_807) % 2_147_483_647;
        return state / 2_147_483_647;
    };
}

export const between = (random: Random, low: number, high: number): number =>
    low + random() * (high - low);

export function pick<T>(random: Random, list: readonly [T, ...T[]]): T {
    return list[Math.floor(random() * list.length)] ?? list[0];
}
