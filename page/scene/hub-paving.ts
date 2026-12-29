type Brush = CanvasRenderingContext2D;

// The middle of the plaza in front of the castle, where the statue stands.
export const HUB = { x: 0.36, z: -33.28 } as const;
const [BRICK, INNER_BRICK, JOINT] = ['#a57568', '#ad7a6b', '#c9b3a4'];
const [HEDGE, FLOWERS, LAWN] = ['#4d6b35', '#8a7f5c', '#6b8a45'];
const WAY = 0.42;
const QUARTER = Math.PI / 2;

// Whether a place is on the brick inside the hub's road, and not in one of its beds.
export function onHubBrick(x: number, z: number): boolean {
    const [dx, dz] = [Math.abs(x - HUB.x), Math.abs(z - HUB.z)];
    const away = Math.hypot(dx, dz);
    return away < 2.02 && (away < 0.62 || away > 1.86 || dx < WAY || dz < WAY);
}

function disc(brush: Brush, radius: number, colour: string): void {
    brush.beginPath();
    brush.arc(HUB.x, HUB.z, radius, 0, Math.PI * 2);
    brush.fillStyle = colour;
    brush.fill();
}

// One quarter of a bed, with straight sides along the ways that cross the plaza.
function bed(brush: Brush, i: number, [inner, outer]: readonly [number, number], colour: string) {
    const start = i * QUARTER;
    const aside = (radius: number) => Math.asin(WAY / radius);
    brush.beginPath();
    brush.arc(HUB.x, HUB.z, outer, start + aside(outer), start + QUARTER - aside(outer));
    brush.arc(HUB.x, HUB.z, inner, start + QUARTER - aside(inner), start + aside(inner), true);
    brush.closePath();
    brush.fillStyle = colour;
    brush.fill();
}

// The brick round the hub's road, which the road is painted over.
export function paintHubBrick(brush: Brush): void {
    disc(brush, 3.55, BRICK);
}

// The plaza inside the road, over the lawns that the map puts there.
export function paintHubPlaza(brush: Brush): void {
    disc(brush, 2.02, JOINT);
    disc(brush, 1.98, INNER_BRICK);
    for (let i = 0; i < 4; i++) {
        bed(brush, i, [0.62, 1.86], FLOWERS);
        bed(brush, i, [0.62, 1.42], HEDGE);
        bed(brush, i, [0.66, 1.16], LAWN);
    }
    disc(brush, 0.44, JOINT);
    disc(brush, 0.4, '#8d6f78');
    disc(brush, 0.18, HEDGE);
}
