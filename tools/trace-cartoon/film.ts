import type { Grid } from './grid';

// The stretch of The Barnyard Concert in which he first turns to conduct.
export const CLIP = { from: 213, frames: 293, fps: 23.976 } as const;
export const SOURCE: Grid = { width: 537, height: 422 };
// Frames are traced at twice the film's size, so that outlines fall between its pixels.
export const SCALE = 2;
export const GRID: Grid = { width: SOURCE.width * SCALE, height: SOURCE.height * SCALE };

// The pixel's place in the film's own units.
export const filmX = (k: number): number => (k % GRID.width) / SCALE;
export const filmY = (k: number): number => k / GRID.width / SCALE;
