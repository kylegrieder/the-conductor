interface Box {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
}

// Hollywood Land, Avengers Campus, and the building site to the south of it.
const LANDS: readonly Box[] = [
    { west: 5.96, east: 25.6, north: 3.5, south: 22.2 },
    { west: 4.2, east: 24, north: 22.2, south: 33.4 },
    { west: 11.2, east: 24, north: 33.4, south: 46 },
];

export const onHollywood = (x: number, z: number): boolean =>
    LANDS.some(({ west, east, north, south }) => x > west && x < east && z > north && z < south);
