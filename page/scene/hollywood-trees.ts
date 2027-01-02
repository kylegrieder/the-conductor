// Shade trees of Hollywood Land, Avengers Campus and Buena Vista Street, from the aerial photograph.
export const HOLLYWOOD_TREES = [
    // The backlot's grove
    [12.3, 12.95, 0.5],
    [13.35, 13.25, 0.6],
    [12.5, 14.1, 0.42],
    [15.5, 11.75, 0.55],
    [16.5, 11.9, 0.5],
    [16.2, 12.8, 0.45],
    // The way in to Avengers Campus
    [15.18, 22.48, 0.7],
    [16.43, 22.4, 0.45],
    [19.05, 22, 0.5],
    [14.33, 23.46, 0.35],
    // Round Carthay Circle
    [2.42, 14.8, 0.72],
    [0.74, 14.94, 0.35],
] as const;

// Where the aerial photograph shows a grove of shade trees and no palm.
export const inBacklotGrove = (x: number, z: number): boolean =>
    x > 11.5 && x < 17.5 && z > 11 && z < 14.4;
