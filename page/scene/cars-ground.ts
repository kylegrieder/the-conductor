// Where Cars Land lies, with the edge of the square that leads to its entrance arch.
export const CARS_LAND = { west: -8.6, east: 11.6, north: 27, south: 58 } as const;
export const onCarsLand = (x: number, z: number): boolean =>
    x > CARS_LAND.west && x < CARS_LAND.east && z > CARS_LAND.north && z < CARS_LAND.south;
