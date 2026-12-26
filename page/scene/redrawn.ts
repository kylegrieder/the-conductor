import type { Flat } from '../map/types';
import { contains, ring } from './outline';

// Inside each mapped block that a model replaces: two round shops, then Autopia's two canopies.
const REDRAWN = [
    [8.55, -59.5],
    [8.1, -56.9],
    [24.6, -39],
    [22.8, -37.5],
] as const;

export const isRedrawn = (outline: Flat): boolean => {
    const corners = ring(outline);
    return REDRAWN.some(([x, z]) => contains(corners, x, z));
};
