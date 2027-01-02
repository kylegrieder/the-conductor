import type { Flat } from '../map/types';
import { contains, ring } from './outline';

// Inside each mapped block that a model replaces: River Belle Terrace, Bengal Barbecue, both halves of
// the Bazaar, the water tower of Goofy's Sky School, the ways in to the Silly Symphony Swings, two
// round shops, Autopia's two canopies, Alien Pizza Planet, then Downtown Disney from west to east.
const REDRAWN = [
    [-13.6, -27.5],
    [-12, -27.3],
    [-10.4, -28.6],
    [-8.6, -29.2],
    [-34.93, 31.6],
    [-36.05, 38.85],
    [-35.68, 39.2],
    [-34.6, 39.5],
    [-33.7, 39.5],
    [8.55, -59.5],
    [8.1, -56.9],
    [24.6, -39],
    [22.8, -37.5],
    [21, -27],
    [-60.5, -1.5],
    [-63.7, -1.7],
    [-50, -1.2],
    // A block over the woods below Black Spire Outpost, where the aerial photograph has only trees
    [-26.7, -54.7],
    [-49.6, 2.4],
    [-44, 2],
    [-43.3, 1.3],
    [-43, 0.7],
    [-41.75, 3.5],
    [-41.2, 1],
    [-41, -6.2],
    [-38.4, -2.4],
    [-39, -5],
    [-38.6, 0.6],
    [-37.6, -1.75],
    [-34.55, -0.3],
    [-36, -2.4],
    [-36.4, 0.4],
    [-38, 3],
    [-35.1, 1.9],
    [-30, 1.2],
    [-28.7, 2.6],
    [-28.1, 2.9],
] as const;

// Winnie the Pooh's hall without its two barns, which are models of their own.
const POOH_HALL = [
    -37.3, -40.4, -36.8, -40.6, -36.4, -39.4, -36.9, -39.2, -39.9, -38.5, -40.32, -38.35, -41,
    -40.7, -40.6, -40.9, -40.8, -41.6, -41, -41.5, -41.2, -42.2, -41, -42.3, -41.2, -42.8, -40.4,
    -43.1, -40.5, -43.4, -39.3, -43.8, -38.5, -43.4, -38.1, -42.1, -37.9, -42.1,
];
export const withoutBarns = (outline: Flat): Flat =>
    contains(ring(outline), -39, -41) ? POOH_HALL : outline;

export const isRedrawn = (outline: Flat): boolean => {
    const corners = ring(outline);
    return REDRAWN.some(([x, z]) => contains(corners, x, z));
};
