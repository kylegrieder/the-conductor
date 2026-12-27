// The round bed at the foot of Main Street, which holds the tree in winter and the pumpkin in autumn.
export const TOWN_TREE = { x: 0.4, z: -15.05, radius: 0.42 } as const;
// From one row of shops to the other, and where the garlands hang between them.
export const STREET = {
    west: -0.3,
    east: 1.13,
    swags: [-16.9, -18.4, -19.9, -21.9, -23.4, -24.9],
} as const;
// Bulbs outline only the shops that face the street or the square, and not the roofs behind them.
export const facesGuests = (x: number, z: number): boolean => z > -16 || (x > -1.1 && x < 1.9);

export const DOWNTOWN_TREE = { x: -53.4, z: 3.3 } as const;
