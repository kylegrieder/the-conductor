import type { Object3D } from 'three';

import type { ResortMap } from '../map/types';
import { addGrizzlyPeak, FACING } from '../scene/grizzly-peak';
import type { Uniforms } from '../scene/materials';
import { matterhornGeometry } from '../scene/matterhorn';
import { addMatterhornDetails } from '../scene/matterhorn-details';
import { addMatterhornTrack } from '../scene/matterhorn-track';
import { createPieces } from '../scene/pieces';
import { addSpaceMountain } from '../scene/space-mountain';
import { borrowed } from './borrow';
import { BRONZE } from './bronze';

export function createPeaks(map: ResortMap, uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const { matterhorn, space, grizzly } = map.landmarks;
    pieces.group(matterhorn[0], matterhorn[1])(matterhornGeometry(), 'painted', [0, 0, 0]);
    addMatterhornDetails(pieces.group(0, 0));
    addMatterhornTrack(pieces.group(0, 0));
    addGrizzlyPeak(pieces.group(grizzly[0], grizzly[1], 1, { turn: FACING }));
    addSpaceMountain(borrowed(pieces, { colours: BRONZE }).group(space[0], space[1]), space[2]);
    return pieces.build(uniforms);
}
