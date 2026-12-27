// A drawing is made of layers, each of which holds the outlines to fill with one colour.
export type Point = readonly [x: number, y: number];
export type Drawing = readonly (readonly (readonly Point[])[])[];

export const LAYERS = 8;
// Points are kept to a quarter of a unit, which is finer than the film's own grain.
const FINE = 4;
const FAR = -128;

// Each outline is its length, its first point, and then a pair of small steps to every other one.
export function packReel(drawings: readonly Drawing[]): Uint8Array<ArrayBuffer> {
    const bytes: number[] = [];
    const wide = (value: number) => bytes.push(value & 255, (value >> 8) & 255);
    wide(drawings.length);
    for (const outlines of drawings.flat()) {
        bytes.push(outlines.length);
        for (const outline of outlines) {
            const points = outline.map(([x, y]) => [Math.round(x * FINE), Math.round(y * FINE)]);
            wide(points.length);
            let [atX, atY] = [0, 0];
            points.forEach(([x = 0, y = 0], i) => {
                const [dx, dy] = [x - atX, y - atY];
                if (i > 0 && Math.max(Math.abs(dx), Math.abs(dy)) < 128)
                    bytes.push(dx & 255, dy & 255);
                else {
                    if (i > 0) bytes.push(FAR & 255);
                    wide(x);
                    wide(y);
                }
                [atX, atY] = [x, y];
            });
        }
    }
    return new Uint8Array(bytes);
}

export function unpackReel(buffer: ArrayBuffer): readonly Drawing[] {
    const data = new DataView(buffer);
    let at = 0;
    const wide = () => data.getInt16((at += 2) - 2, true);
    const small = () => data.getInt8(at++);
    const list = <T>(length: number, read: (i: number) => T) =>
        Array.from({ length }, (_, i) => read(i));
    const outline = (): readonly Point[] => {
        let [x, y] = [0, 0];
        return list(wide(), (i) => {
            const step = i > 0 ? small() : FAR;
            [x, y] = step === FAR ? [wide(), wide()] : [x + step, y + small()];
            return [x / FINE, y / FINE];
        });
    };
    return list(wide(), () => list(LAYERS, () => list(data.getUint8(at++), outline)));
}
