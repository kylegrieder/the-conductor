import { skyAt } from '../scene/astronomy';
import { lightAt, type Rgb } from '../scene/light';
import { cameraAt } from './camera';
import { createMovers } from './movers';
import type { MiniPark } from './packed-park';
import {
    BYTES_PER_CORNER,
    cubeQuads,
    INDEXES_PER_QUAD,
    parkQuads,
    quadIndexes,
    STEPS,
    type Quads,
} from './quads';
import { PARK_FRAGMENT, PARK_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders';

function programOf(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
    const program = gl.createProgram();
    for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error('No shader could be made');
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'place');
    gl.bindAttribLocation(program, 1, 'paint');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(`The tiny park could not be drawn: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
}

function meshOf(gl: WebGL2RenderingContext, most: number) {
    const shape = gl.createVertexArray();
    const corners = gl.createBuffer();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.SHORT, false, BYTES_PER_CORNER, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, BYTES_PER_CORNER, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, quadIndexes(most), gl.STATIC_DRAW);
    let count = 0;
    return {
        fill(quads: Quads, usage: number): void {
            gl.bindBuffer(gl.ARRAY_BUFFER, corners);
            gl.bufferData(gl.ARRAY_BUFFER, quads.data, usage);
            count = quads.count;
        },
        draw(): void {
            gl.bindVertexArray(shape);
            gl.drawElements(gl.TRIANGLES, count * INDEXES_PER_QUAD, gl.UNSIGNED_INT, 0);
        },
    };
}

const times = (colour: Rgb, strength: number): Rgb => [
    colour[0] * strength,
    colour[1] * strength,
    colour[2] * strength,
];

function lightsAt(now: number): Readonly<Record<string, Rgb | number>> {
    const { sun } = skyAt(now);
    const light = lightAt(sun.altitude);
    return {
        sun: sun.direction,
        sunColour: times(light.sunColour, light.sunStrength),
        fill: times(light.fill, light.fillStrength),
        zenith: light.zenith,
        horizon: light.horizon,
        exposure: light.exposure,
        night: light.night,
    };
}

// More than every car and cabin together, at five faces each.
const MOST_MOVING = 400;

export interface Painter {
    // The clock decides the light, and the seconds how far everything has moved.
    paint(now: number, seconds: number): void;
}

export function createPainter(canvas: HTMLCanvasElement, park: MiniPark): Painter | undefined {
    const gl = canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        powerPreference: 'low-power',
    });
    if (!gl) return undefined;
    const solid = programOf(gl, PARK_VERTEX, PARK_FRAGMENT);
    const sky = programOf(gl, SKY_VERTEX, SKY_FRAGMENT);
    const ground = parkQuads(park);
    const still = meshOf(gl, ground.count);
    still.fill(ground, gl.STATIC_DRAW);
    const moversAt = createMovers(park);
    const moving = meshOf(gl, MOST_MOVING);
    const backdrop = gl.createVertexArray();
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    function use(program: WebGLProgram, values: ReturnType<typeof lightsAt>): void {
        gl?.useProgram(program);
        for (const [name, value] of Object.entries(values)) {
            const spot = gl?.getUniformLocation(program, name) ?? null;
            if (typeof value === 'number') gl?.uniform1f(spot, value);
            else gl?.uniform3f(spot, ...value);
        }
    }

    return {
        paint(now, seconds) {
            const { width, height } = canvas;
            const lights = lightsAt(now);
            gl.viewport(0, 0, width, height);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            use(solid, { ...lights, steps: STEPS });
            const camera = cameraAt(park, width / height, seconds);
            gl.uniformMatrix4fv(gl.getUniformLocation(solid, 'camera'), false, camera);
            still.draw();
            moving.fill(cubeQuads(moversAt(seconds)), gl.DYNAMIC_DRAW);
            moving.draw();
            use(sky, lights);
            gl.bindVertexArray(backdrop);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}
