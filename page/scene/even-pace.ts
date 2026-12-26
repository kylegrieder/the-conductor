import type { CatmullRomCurve3 } from 'three';

const PER_UNIT = 35;

// A copy measured finely enough for trains, whose cars bunch up on a long line's 200 usual steps.
export function evenPace(curve: CatmullRomCurve3): CatmullRomCurve3 {
    const even = curve.clone();
    even.arcLengthDivisions = Math.max(
        curve.arcLengthDivisions,
        Math.ceil(curve.getLength() * PER_UNIT),
    );
    even.needsUpdate = true;
    return even;
}
