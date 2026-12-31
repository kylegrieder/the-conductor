import { fill, stroke, type Brush } from './brush';

// The round planter in the middle of Tomorrowland, which a sunburst of coloured paving surrounds.
export const PLANTER_RING = { x: 17.85, z: -30.25 } as const;
const [SLATE, RUST, RUBY, KERB, HEDGE] = ['#8d8b91', '#9a6f60', '#80594f', '#c9c2b6', '#55743a'];
const POINTS = 14;

function ringAt(brush: Brush, radius: number, width: number, colour: string, from = 0, to = 7) {
    brush.beginPath();
    brush.arc(PLANTER_RING.x, PLANTER_RING.z, radius, from, to);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

function disc(brush: Brush, [x, z]: readonly [number, number], radius: number, colour: string) {
    brush.beginPath();
    brush.arc(x, z, radius, 0, Math.PI * 2);
    brush.fillStyle = colour;
    brush.fill();
}

export function paintTomorrowPlaza(brush: Brush): void {
    const { x, z } = PLANTER_RING;
    // The broad bands that swirl in from the way past Star Tours
    fill(brush, [14.95, -32.6, 15.6, -32.75, 17, -31.15, 16.55, -30.8], RUBY);
    disc(brush, [x, z], 1.62, SLATE);
    for (let i = 0; i < POINTS; i++) {
        const at = (turn: number, away: number) => {
            const angle = ((i + turn) / POINTS) * Math.PI * 2;
            return [x + Math.cos(angle) * away, z + Math.sin(angle) * away];
        };
        fill(brush, [...at(0.06, 1.12), ...at(0.5, 1.6), ...at(0.94, 1.12)], RUST);
    }
    disc(brush, [x, z], 1.1, '#a5a2a3');
    ringAt(brush, 1.1, 0.045, '#4b474b');
    for (let i = 0; i < 4; i++) {
        const from = (i * Math.PI) / 2 + 0.98;
        ringAt(brush, 0.68, 0.36, KERB, from, from + 1.12);
        ringAt(brush, 0.68, 0.26, HEDGE, from + 0.04, from + 1.08);
    }
    disc(brush, [x, z], 0.4, RUBY);
    ringAt(brush, 0.4, 0.03, KERB);
    disc(brush, [16.75, -29.2], 0.29, '#c28f45');
    stroke(brush, [16.2, -31.9, 17.1, -31.5, 18, -31.95], 0.12, RUBY);
}
