type Brush = CanvasRenderingContext2D;
type Line = readonly (readonly [x: number, z: number])[];

const [PLUM, ROSE, SAGE, SAND] = ['#8c7274', '#a58a86', '#8f9f92', '#c2ae98'];

// The street from the bridge over Disneyland Drive to the plaza between the parks.
const STREET: Line = [
    [-50.8, 0.55],
    [-47.9, 0.3],
    [-44.7, -0.05],
    [-42.5, -0.35],
    [-40.6, -0.6],
    [-38.4, -0.6],
];
const RING = { x: -36.4, z: 0.4, radius: 1.62 } as const;
const EAST: Line = [
    [-35, 1],
    [-33.6, 1.7],
    [-32.6, 2.7],
    [-31, 3.9],
    [-29, 4.35],
    [-26.8, 4.6],
    [-24.8, 4.5],
    [-21.5, 4],
    [-18, 3.4],
    [-14.4, 2.75],
];
// Ribbons of paler stone that wander from side to side.
const RIBBONS: readonly (readonly [line: Line, colour: string])[] = [
    [STREET.map(([x, z], i) => [x, z + (i % 2 ? 0.3 : -0.28)]), SAGE],
    [STREET.map(([x, z], i) => [x, z + (i % 2 ? -0.3 : 0.25)]), SAND],
    [EAST.map(([x, z], i) => [x, z + (i % 2 ? 0.26 : -0.3)]), SAGE],
    [EAST.map(([x, z], i) => [x, z + (i % 2 ? -0.32 : 0.2)]), SAND],
];

// The lawn beside the bowling alley, where people sit under red parasols.
const LAWN: Line = [
    [-41.5, -6.3],
    [-40.35, -6.3],
    [-39.95, -3.7],
    [-40.5, -2.75],
    [-41.9, -2.7],
    [-41.05, -4.4],
];

function curve(brush: Brush, line: Line, width: number, colour: string): void {
    const [first = [0, 0]] = line;
    brush.beginPath();
    brush.moveTo(...first);
    line.slice(1).forEach(([x, z], i) => {
        const [nx, nz] = line[i + 2] ?? [x, z];
        brush.quadraticCurveTo(x, z, (x + nx) / 2, (z + nz) / 2);
    });
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

// Plum and rose paving with winding ribbons, drawn before the planting beds that stand in it.
export function paintDowntown(brush: Brush): void {
    curve(brush, STREET, 1.5, PLUM);
    curve(brush, EAST, 1.35, PLUM);
    brush.beginPath();
    brush.arc(RING.x, RING.z, RING.radius, 0, 7);
    brush.fillStyle = PLUM;
    brush.fill();
    curve(brush, STREET, 0.6, ROSE);
    curve(brush, EAST, 0.55, ROSE);
    RIBBONS.forEach(([line, colour]) => curve(brush, line, 0.09, colour));
    brush.beginPath();
    brush.arc(RING.x, RING.z, 1.34, 0, 7);
    brush.lineWidth = 0.1;
    brush.strokeStyle = SAND;
    brush.stroke();
    brush.beginPath();
    LAWN.forEach(([x, z]) => brush.lineTo(x, z));
    brush.fillStyle = '#5f8a3a';
    brush.fill();
}
