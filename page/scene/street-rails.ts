import { CatmullRomCurve3, Vector3 } from 'three';

import type { Put } from './pieces';
import { RAILS, STREET_GAUGE } from './street-route';
import { sweep } from './sweep';

// Many short pieces, so that the two ways along the street lie exactly over each other.
const STEPS = 420;

export function addStreetRails(put: Put): void {
    for (const side of [-1, 1]) {
        const rail = Array.from({ length: STEPS + 1 }, (_, i) => {
            const at = RAILS.getPointAt(i / STEPS);
            const { x, z } = RAILS.getTangentAt(i / STEPS);
            const aside = (side * STREET_GAUGE) / 2;
            return at.add(new Vector3(-z * aside, 0.006, x * aside));
        });
        put(sweep(new CatmullRomCurve3(rail), STEPS, 0.013, 0.012), '#74706c', [0, 0, 0]);
    }
}
