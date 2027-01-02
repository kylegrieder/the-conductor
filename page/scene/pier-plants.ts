const PALMS = [
    [-18.28, 53.77],
    [-17.57, 54.41],
    [-16.94, 54.61],
    [-16.3, 54.03],
    [-15.54, 53.77],
].map(([x = 0, z = 0]) => ({ kind: 'palm', x, z, size: 0.62 }) as const);

const SHRUBS = [
    [-17.49, 52.34],
    [-16.76, 52.23],
    [-16.1, 52.5],
    [-18.55, 53.2],
    [-18.3, 54.4],
    [-17.77, 55.09],
    [-17.11, 55.25],
    [-16.47, 54.67],
    [-16.08, 55.09],
].map(([x = 0, z = 0]) => ({ kind: 'shrub', x, z, size: 0.24 }) as const);

// What grows on the sand inside the coaster's loop, from the aerial photograph.
export const LOOP_PLANTS = [...PALMS, ...SHRUBS];

// Whether something else would grow there.
export const crowdsLoop = (x: number, z: number): boolean =>
    Math.hypot(x + 17.1, z - 53.8) < 2.1 &&
    !LOOP_PLANTS.some((plant) => plant.x === x && plant.z === z);
