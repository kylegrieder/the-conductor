import { Matrix4, Object3D, Vector3 } from 'three';

import type { Pieces, Put } from '../scene/pieces';

export interface Borrowing {
    // Colours of today, and what they were.
    readonly colours?: Readonly<Record<string, string>>;
    // Says of the middle of a piece whether it had yet to be built.
    readonly without?: (at: Vector3) => boolean;
}

// Lets a model of today draw itself without what came later, and in the colours it had then.
export function borrowed(pieces: Pieces, { colours = {}, without }: Borrowing): Pieces {
    const isLater = (place: Matrix4, [geometry, , at, adjust]: Parameters<Put>) => {
        if (!without) return false;
        const piece = new Object3D();
        piece.position.set(...at);
        adjust?.(piece);
        piece.updateMatrix();
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        const middle = geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
        return without(middle.applyMatrix4(piece.matrix).applyMatrix4(place));
    };
    return {
        ...pieces,
        group(x, z, scale = 1, { turn = 0, base = 0 } = {}) {
            const put = pieces.group(x, z, scale, { turn, base });
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (...piece) => {
                if (isLater(place, piece)) return;
                const [geometry, colour, ...rest] = piece;
                put(geometry, colours[String(colour)] ?? colour, ...rest);
            };
        },
    };
}
