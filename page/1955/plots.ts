import { contains, points } from '../scene/outline';
import { BACKS } from './shops';

// The Red Wagon Inn's halls, behind the fronts that it turns to the hub.
export const INN = [
    7.3, -24.8, 3.95, -26.4, 4.5, -28.1, 5.1, -29.2, 5.1, -30.5, 6.6, -30.3, 7.9, -26.4,
];
export const PAVILION = [-3.4, -27.6] as const;
const PAVILION_REACH = 1.6;
export const FLIGHT_CIRCLE = [17.95, -35] as const;
export const FLIGHT_REACH = 1.02;
export const BANDSTAND = [-14.3, -32.4] as const;
export const CORRAL = [-10.4, -38.6] as const;
// The shop fronts stand this far out from the roofs behind them.
const FRONTS = 0.37;

const inn = points(INN);

// Whether one of the buildings that the map does not know covers this place.
export function onPlot(x: number, z: number, gap = 0): boolean {
    if (Math.hypot(x - PAVILION[0], z - PAVILION[1]) < PAVILION_REACH + gap) return true;
    if (Math.hypot(x - FLIGHT_CIRCLE[0], z - FLIGHT_CIRCLE[1]) < FLIGHT_REACH + gap) return true;
    if (Math.hypot(x - BANDSTAND[0], z - BANDSTAND[1]) < 0.5 + gap) return true;
    if (Math.abs(x - CORRAL[0]) < 0.8 + gap && Math.abs(z - CORRAL[1]) < 0.4 + gap) return true;
    if (contains(inn, x, z)) return true;
    const reach = FRONTS + gap;
    return BACKS.some(
        ([left, top, width, depth]) =>
            Math.abs(x - left) < width / 2 + reach && Math.abs(z - top) < depth / 2 + reach,
    );
}
