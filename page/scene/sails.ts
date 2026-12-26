import { BufferGeometry, Float32BufferAttribute } from 'three';

import type { Flat } from '../map/types';
import { addBox } from './boxes';
import type { Put } from './pieces';
import type { Point } from './timber';

export interface Sail {
    readonly colour: string;
    readonly rim: readonly Point[];
    readonly top: Point;
    // Which corners of the rim stand on a post.
    readonly posts: readonly number[];
}

const POST = '#c9ccce';

// A stretched roof of flat facets round one high point, which can be seen from below as well.
export function addSail(put: Put, { colour, rim, top, posts }: Sail): void {
    const faces = rim.flatMap((a, i) => {
        const b = rim[(i + 1) % rim.length] ?? a;
        return [top, a, b, top, b, a];
    });
    const sheet = new BufferGeometry();
    sheet.setAttribute('position', new Float32BufferAttribute(faces.flat(), 3));
    sheet.computeVertexNormals();
    put(sheet, colour, [0, 0, 0]);
    for (const i of posts) {
        const [x, y, z] = rim[i] ?? top;
        addBox(put, POST, [x - 0.016, x + 0.016], [0, y + 0.004], [z - 0.016, z + 0.016]);
    }
}

export const sailRoof = ({ rim }: Sail): Flat => rim.flatMap(([x, , z]) => [x, z]);

export const sailPosts = ({ rim, posts }: Sail): readonly Flat[] =>
    posts.flatMap((i) => {
        const corner = rim[i];
        if (!corner) return [];
        const [x, , z] = corner;
        const [w, e, n, s] = [x - 0.025, x + 0.025, z - 0.025, z + 0.025];
        return [[w, n, e, n, e, s, w, s]];
    });
