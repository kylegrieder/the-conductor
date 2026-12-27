import { Matrix4, type Camera } from 'three';

// Tells whether the labels need placing again, which costs too much to do for a still picture.
export function createLabelWatch() {
    const [view, lens] = [new Matrix4(), new Matrix4()];
    let tops: readonly number[] = [];
    let focused: unknown;
    let known = false;
    return {
        reset(): void {
            known = false;
        },
        moved(camera: Camera, heights: readonly number[], focus: unknown): boolean {
            const same =
                known &&
                focus === focused &&
                view.equals(camera.matrixWorldInverse) &&
                lens.equals(camera.projectionMatrix) &&
                heights.length === tops.length &&
                heights.every((height, i) => height === tops[i]);
            if (same) return false;
            view.copy(camera.matrixWorldInverse);
            lens.copy(camera.projectionMatrix);
            tops = heights;
            focused = focus;
            known = true;
            return true;
        },
    };
}
