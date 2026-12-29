import { Color, Mesh, type Object3D } from 'three';

import type { ResortMap } from '../map/types';
import { createZones } from '../scene/zones';

// Turns the white halls of today's Tomorrowland the tan and copper that they wore until 2003.
const COPPER = new Color('#c79a6c');

export function tintTomorrowland(walls: Object3D, map: ResortMap): Object3D {
    const { zoneAt } = createZones(map);
    walls.traverse((each) => {
        if (!(each instanceof Mesh)) return;
        const at = each.geometry.getAttribute('position');
        const colour = each.geometry.getAttribute('color');
        if (!at || !colour) return;
        for (let i = 0; i < at.count; i++) {
            if (zoneAt(at.getX(i), at.getZ(i)) !== 'tomorrow') continue;
            colour.setXYZ(
                i,
                colour.getX(i) * COPPER.r,
                colour.getY(i) * COPPER.g,
                colour.getZ(i) * COPPER.b,
            );
        }
    });
    return walls;
}
