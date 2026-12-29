import type { Flat } from '../map/types';
import { contains, ring } from '../scene/outline';

const region = (outline: Flat) => {
    const corners = ring(outline);
    return (x: number, z: number): boolean => contains(corners, x, z);
};

// Star Wars: Galaxy's Edge, which took the river's north end, Big Thunder Ranch and a yard in 2016.
export const inGalaxy = region([
    -42.5, -48.8, -35.6, -48.8, -33.6, -52.6, -28, -55, -23.5, -52.6, -14.6, -51.4, -11.4, -53.4,
    -9.6, -58.6, -6.9, -62.6, -11.8, -66.4, -14.6, -73, -29.6, -73.1, -31.6, -69.2, -41.6, -61,
]);
// Cars Land, where guests' cars stood until 2007.
export const inCarsLand = region([
    -4.6, 30.4, 1.6, 27, 5, 27, 12, 25.6, 20.4, 25.6, 20.4, 47, 12, 47.4, 11, 51.4, -7.6, 51.4,
    -8.4, 41.6, -3.4, 36.4,
]);
// Avengers Campus, with a farm at its west end and the film theatre at its east end.
export const inCampus = region([
    -1.4, 19.6, 4, 16.4, 20.6, 16.4, 20.6, 25.6, 12, 25.6, 5, 27, 0, 27,
]);
// Buena Vista Street and Carthay Circle, from the gates to the bridge at Grizzly Peak.
export const inBuenaVista = region([
    -7.6, 5.4, 9, 5.4, 9, 9.6, 4.6, 10.4, 4.6, 16.2, 4, 21.4, -4.2, 21.4, -4.6, 13.4, -7.6, 11,
]);
// The Little Mermaid's palace, on and behind the site of Golden Dreams.
export const inMermaid = region([-27.2, 28.2, -19.2, 28.2, -19.2, 33.4, -27.2, 33.4]);
export const inToonRailway = region([2.6, -73.2, 11.2, -73.2, 11.2, -65.2, 7.2, -65.4, 6.4, -70.6]);
