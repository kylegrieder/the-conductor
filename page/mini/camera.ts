import type { MiniPark } from './packed-park';

const SECONDS_ROUND = 100;
const TILT = 0.52;
const FIELD = 0.5;
const DISTANCE = 166;
// Opens with the castle in front and the wheel behind, before anyone has scrolled away.
const START = 2;
const [NEAR, FAR] = [20, 400];

// Looks at the middle of the park from a point that circles it, as a matrix in column order.
export function cameraAt(
    { columns, rows }: Pick<MiniPark, 'columns' | 'rows'>,
    aspect: number,
    seconds: number,
): Float32Array {
    const turn = START + (seconds / SECONDS_ROUND) * Math.PI * 2;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const [up, along] = [Math.sin(TILT), Math.cos(TILT)];
    const right = [cos, 0, -sin] as const;
    const top = [-sin * up, along, -cos * up] as const;
    const back = [sin * along, up, cos * along] as const;
    const middle = [columns / 2, 0, rows / 2] as const;
    const dot = (axis: readonly [number, number, number]) =>
        axis[0] * middle[0] + axis[1] * middle[1] + axis[2] * middle[2];
    const zoom = 1 / Math.tan(FIELD / 2);
    const [wide, deep, shift] = [
        zoom / aspect,
        (NEAR + FAR) / (NEAR - FAR),
        (2 * NEAR * FAR) / (NEAR - FAR),
    ];
    const away = -dot(back) - DISTANCE;
    const column = (i: 0 | 1 | 2) => [right[i] * wide, top[i] * zoom, back[i] * deep, -back[i]];
    return new Float32Array([
        ...column(0),
        ...column(1),
        ...column(2),
        ...[-dot(right) * wide, -dot(top) * zoom, away * deep + shift, -away],
    ]);
}
