interface Box {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
}

const within = (x: number, z: number) => (box: Box) =>
    x > box.west && x < box.east && z > box.north && z < box.south;

export const ESPLANADE: Box = { west: -12.9, east: 9.7, north: -5, south: 3.5 };
// Buena Vista Street with Carthay Circle, and where the trolley's rails meet Hollywood Boulevard.
const STREET: Box = { west: -5.1, east: 5.96, north: 3.2, south: 21.3 };
const BOULEVARD: Box = { west: 5.9, east: 7.6, north: 15.2, south: 17 };

export const onBuenaVista = (x: number, z: number): boolean =>
    [ESPLANADE, STREET, BOULEVARD].some(within(x, z));
export const onBuenaStreet = (x: number, z: number): boolean => within(x, z)(STREET);
