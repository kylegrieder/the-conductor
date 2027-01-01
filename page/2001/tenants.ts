import type { Sign } from '../scene/downtown-signs';

// Only tenants whose buildings are known still to stand, under whoever has them now.
export const TENANTS: readonly Sign[] = [
    {
        ...{ words: 'HOUSE OF BLUES', from: [-39.4, -2.8], to: [-37.3, -3.39], out: 0.13 },
        ...{ base: 1.245, gap: 0.13, height: 0.13, colour: '#5fa8e8', board: '#3a2a22' },
    },
    {
        ...{ words: 'JAZZ KITCHEN', from: [-41.8, 0.52], to: [-43.8, 0.52], out: 0.05 },
        ...{ base: 0.46, gap: 0.12, height: 0.1, colour: '#ff9a2e', board: '#2b2622' },
    },
    {
        ...{ words: 'CATAL', from: [-36, 2.3], to: [-37.2, 2.2], out: 0.2 },
        ...{ base: 0.43, gap: 0.14, height: 0.11, colour: '#d8ccb0', board: '#222226' },
    },
    {
        ...{ words: 'RAINFOREST CAFE', from: [-55.65, -1.5], to: [-52.95, -1.5], out: 0.09 },
        ...{ base: 0.45, gap: 0.12, height: 0.1, colour: '#f2c84a', board: '#2f5a3a' },
    },
];
