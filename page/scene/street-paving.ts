import type { CatmullRomCurve3 } from 'three';

import { CAR_LANE, RAILS } from './street-route';
import { paintSquareRoad } from './town-square';

type Brush = CanvasRenderingContext2D;

const [KERB, ASPHALT, BRICK, PAVEMENT] = ['#d3c8b8', '#80848a', '#9c6656', '#a57568'];

function stroke(brush: Brush, curve: CatmullRomCurve3, width: number, colour: string): void {
    brush.beginPath();
    for (const { x, z } of curve.getSpacedPoints(260)) brush.lineTo(x, z);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

// Main Street's road between its kerbs, the loops at both ends, and the brick between the rails.
export function paintMainStreet(brush: Brush): void {
    brush.fillStyle = PAVEMENT;
    brush.fillRect(-0.5, -30.7, 1.78, 14.2);
    for (const [grow, colour] of [
        [0.07, KERB],
        [0, ASPHALT],
    ] as const) {
        stroke(brush, CAR_LANE, 0.36 + grow, colour);
        stroke(brush, RAILS, 0.36 + grow, colour);
    }
    paintSquareRoad(brush, ASPHALT);
    stroke(brush, RAILS, 0.17, BRICK);
}
