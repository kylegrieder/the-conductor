import {
    BoxGeometry,
    Color,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    InstancedMesh,
    Matrix4,
    MeshBasicMaterial,
    Quaternion,
    SphereGeometry,
    Vector3,
    type CatmullRomCurve3,
    type Mesh,
    type Object3D,
} from 'three';

import { evenPace } from './even-pace';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { CAR_PITCH, CARS, FIRST_CAR, railroadStops, timetable } from './railroad-timetable';
import { inTunnel } from './railroad-tunnel';

const SIDES = [-1, 1] as const;
const [BRASS, IRON, RED, GLASS] = ['#d9a83c', '#1d1f21', '#a81e2a', '#2b3338'];

interface Engine {
    readonly cab: string;
    readonly roof: string;
    readonly boiler: string;
    readonly smokebox: string;
    readonly domes: string;
    readonly stack: 'diamond' | 'straight';
    // A Forney engine carries its water behind the cab instead of in a tender.
    readonly tank?: true;
    // The stripes on its cars' awnings and sides.
    readonly stripes: string;
}

// The park's Holliday, Ripley, Gurley and Marsh, painted as they are in photographs.
const ENGINES: readonly Engine[] = [
    {
        cab: '#b3202c',
        roof: '#7d1a20',
        boiler: '#1f3a36',
        smokebox: IRON,
        domes: '#b3202c',
        stack: 'diamond',
        stripes: '#c02a34',
    },
    {
        cab: '#17493f',
        roof: '#b3202c',
        boiler: '#1c4a42',
        smokebox: '#7d8286',
        domes: '#1d5a4c',
        stack: 'straight',
        stripes: '#1f7a58',
    },
    {
        cab: '#12514e',
        roof: '#1b2a2b',
        boiler: '#23272a',
        smokebox: IRON,
        domes: BRASS,
        stack: 'straight',
        tank: true,
        stripes: '#2a62a8',
    },
    {
        cab: '#c01f2b',
        roof: '#8e1a22',
        boiler: '#a81e2a',
        smokebox: '#6d7175',
        domes: BRASS,
        stack: 'diamond',
        stripes: '#d8a02c',
    },
];

const lying = (radius: number, long: number, sides = 12) =>
    new CylinderGeometry(radius, radius, long, sides).rotateX(Math.PI / 2);
const wheel = (radius: number) =>
    new CylinderGeometry(radius, radius, 0.018, 12).rotateZ(Math.PI / 2);

// Everything is measured back from the tip of the cowcatcher, at z = 0.
const CHIMNEY = { y: 0.47, z: -0.17 } as const;

function addStack(put: Put, kind: Engine['stack'], colour: string): void {
    const { z } = CHIMNEY;
    put(new CylinderGeometry(0.022, 0.026, 0.12, 10), colour, [0, 0.35, z]);
    if (kind === 'diamond') {
        put(new CylinderGeometry(0.058, 0.024, 0.06, 10), IRON, [0, 0.42, z]);
        put(new CylinderGeometry(0.034, 0.058, 0.03, 10), IRON, [0, 0.465, z]);
        return;
    }
    put(new CylinderGeometry(0.037, 0.024, 0.035, 10), BRASS, [0, 0.427, z]);
}

function addRunningGear(put: Put): void {
    put(new BoxGeometry(0.13, 0.03, 0.62), RED, [0, 0.135, -0.4]);
    for (const side of SIDES) {
        for (const z of [-0.37, -0.52]) {
            put(wheel(0.062), RED, [side * 0.08, 0.145, z]);
            put(wheel(0.022), BRASS, [side * 0.086, 0.145, z]);
        }
        for (const z of [-0.14, -0.23]) put(wheel(0.034), RED, [side * 0.07, 0.115, z]);
        put(lying(0.028, 0.1, 8), IRON, [side * 0.095, 0.15, -0.185]);
        put(new BoxGeometry(0.01, 0.014, 0.3), '#b9bec2', [side * 0.098, 0.145, -0.4]);
    }
}

function addCowcatcher(put: Put): void {
    const slats = new CylinderGeometry(0.035, 0.12, 0.085, 4, 1).rotateY(Math.PI / 4);
    put(slats.scale(1, 1, 0.75), RED, [0, 0.115, -0.075]);
    put(new BoxGeometry(0.2, 0.024, 0.03), RED, [0, 0.165, -0.1]);
}

function addBoiler(put: Put, { boiler, smokebox, domes, stack }: Engine): void {
    put(lying(0.066, 0.09), smokebox, [0, 0.235, -0.165]);
    put(lying(0.05, 0.012), '#c9ced1', [0, 0.235, -0.118]);
    put(lying(0.064, 0.27), boiler, [0, 0.235, -0.34]);
    for (const z of [-0.215, -0.3, -0.39]) put(lying(0.0665, 0.01), BRASS, [0, 0.235, z]);
    for (const z of [-0.265, -0.385]) {
        put(new CylinderGeometry(0.03, 0.034, 0.05, 10), domes, [0, 0.315, z]);
        put(new SphereGeometry(0.031, 10, 5, 0, 7, 0, Math.PI / 2), BRASS, [0, 0.34, z]);
    }
    put(new CylinderGeometry(0.008, 0.02, 0.03, 8), BRASS, [0, 0.325, -0.325]);
    put(new BoxGeometry(0.05, 0.06, 0.045), IRON, [0, 0.335, -0.115]);
    put(lying(0.021, 0.012), '#fff3c8', [0, 0.337, -0.09]);
    addStack(put, stack, smokebox);
}

function addCab(put: Put, { cab, roof }: Engine): void {
    put(new BoxGeometry(0.18, 0.18, 0.15), cab, [0, 0.245, -0.55]);
    put(new BoxGeometry(0.186, 0.075, 0.1), GLASS, [0, 0.29, -0.55]);
    put(new BoxGeometry(0.19, 0.075, 0.012), cab, [0, 0.29, -0.55]);
    put(new BoxGeometry(0.183, 0.01, 0.152), BRASS, [0, 0.24, -0.55]);
    put(new BoxGeometry(0.215, 0.018, 0.2), roof, [0, 0.345, -0.56]);
    put(new BoxGeometry(0.13, 0.018, 0.19), roof, [0, 0.36, -0.56]);
}

// The tender, or the tank and coal bunker that a Forney engine has in its place.
function addTender(put: Put, { cab, tank }: Engine): void {
    const [middle, long] = tank ? [-0.72, 0.19] : [-0.79, 0.27];
    put(new BoxGeometry(0.18, 0.15, long), cab, [0, 0.235, middle]);
    put(new BoxGeometry(0.183, 0.012, long + 0.004), BRASS, [0, 0.18, middle]);
    put(new BoxGeometry(0.183, 0.012, long + 0.004), BRASS, [0, 0.29, middle]);
    put(new BoxGeometry(0.14, 0.04, long * 0.8), IRON, [0, 0.32, middle]);
    put(new BoxGeometry(0.12, 0.03, long), RED, [0, 0.135, middle]);
    for (const side of SIDES)
        for (const end of SIDES)
            put(wheel(0.034), RED, [side * 0.07, 0.115, middle + end * long * 0.32]);
}

function createEngine(engine: Engine, uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    addRunningGear(put);
    addCowcatcher(put);
    addBoiler(put, engine);
    addCab(put, engine);
    addTender(put, engine);
    const mesh = pieces.build(uniforms);
    mesh.name = 'engine';
    mesh.frustumCulled = false;
    return mesh;
}

const CAR_LONG = 0.62;
const STRIPES = 10;
const stripeAt = (i: number) => (-0.5 + (i + 0.5) / STRIPES) * CAR_LONG;
const WHITE = '#ffffff';

function addStripes(put: Put, odd: number): void {
    const wide = CAR_LONG / STRIPES;
    for (let i = odd; i < STRIPES; i += 2) {
        put(new BoxGeometry(0.24, 0.014, wide), WHITE, [0, 0.402, stripeAt(i)]);
        for (const side of SIDES) {
            put(new BoxGeometry(0.012, 0.03, wide), WHITE, [side * 0.12, 0.387, stripeAt(i)]);
            put(new BoxGeometry(0.012, 0.075, wide), WHITE, [side * 0.1, 0.195, stripeAt(i)]);
        }
    }
}

const GUESTS = ['#d8453a', '#2f6fb0', '#f0ece2', '#e0b23c', '#5a9a62', '#d98aa6'];

function addOpenCar(put: Put): void {
    put(new BoxGeometry(0.21, 0.03, CAR_LONG), RED, [0, 0.145, 0]);
    put(new BoxGeometry(0.212, 0.008, CAR_LONG + 0.002), BRASS, [0, 0.145, 0]);
    put(new BoxGeometry(0.07, 0.03, CAR_PITCH), IRON, [0, 0.125, 0]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.016, 0.014, CAR_LONG), RED, [side * 0.1, 0.24, 0]);
        for (let i = 0; i < 5; i++) {
            const z = (-0.5 + i / 4) * (CAR_LONG - 0.02);
            put(new BoxGeometry(0.012, 0.24, 0.012), RED, [side * 0.1, 0.28, z]);
        }
        for (const z of [-0.23, -0.17, 0.17, 0.23]) put(wheel(0.03), IRON, [side * 0.07, 0.11, z]);
    }
    for (let i = 0; i < 12; i++) {
        const at = [i % 2 ? 0.045 : -0.045, 0.235, -0.26 + i * 0.047] as const;
        put(new BoxGeometry(0.05, 0.07, 0.026), GUESTS[(i * 5) % 6] ?? WHITE, at);
        put(new IcosahedronGeometry(0.017, 0), '#d9a27c', [at[0], 0.287, at[2]]);
    }
}

// One mesh takes each train's stripes as its colour, and the other is the same for every car.
function createCars(uniforms: Uniforms): readonly InstancedMesh[] {
    const [tinted, plain] = [createPieces(), createPieces()];
    addStripes(tinted.group(0, 0), 0);
    addStripes(plain.group(0, 0), 1);
    addOpenCar(plain.group(0, 0));
    return [tinted, plain].map((pieces) => {
        const { geometry, material } = pieces.build(uniforms);
        const mesh = new InstancedMesh(geometry, material, ENGINES.length * CARS);
        mesh.name = 'cars';
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        return mesh;
    });
}

const PUFFS = 8;
const LASTS = 3.6;

function createSteam(): InstancedMesh {
    const material = new MeshBasicMaterial({
        color: '#e9ebee',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
    });
    const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, ENGINES.length * PUFFS);
    mesh.name = 'steam';
    mesh.frustumCulled = false;
    return mesh;
}

export interface RailroadTrains {
    readonly object: Object3D;
    move(seconds: number): void;
}

const FORWARD = new Vector3(0, 0, 1);
const STEAM = new Color('#eef0f2');

export function createRailroadTrains(line: CatmullRomCurve3, uniforms: Uniforms): RailroadTrains {
    const curve = evenPace(line);
    const length = curve.getLength();
    const frontOf = timetable(railroadStops(line), length);
    const engines = ENGINES.map((engine) => createEngine(engine, uniforms));
    const cars = createCars(uniforms);
    const steam = createSteam();
    ENGINES.forEach(({ stripes }, train) => {
        for (let car = 0; car < CARS; car++)
            cars[0]?.setColorAt(train * CARS + car, new Color(stripes));
    });
    const [at, ahead, size] = [new Vector3(), new Vector3(), new Vector3(1, 1, 1)];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];
    const track = (distance: number) => {
        const along = (((distance / length) % 1) + 1) % 1;
        curve.getPointAt(along, at);
        curve.getTangentAt(along, ahead);
        rotation.setFromUnitVectors(FORWARD, ahead);
    };

    function puff(train: number, i: number, seconds: number): void {
        const age = (seconds + (i * LASTS) / PUFFS + train) % LASTS;
        track(frontOf(train, Math.max(0, seconds - age)) + CHIMNEY.z);
        const spread = 0.022 + age * 0.03;
        const fading = Math.min(1, (LASTS - age) / 1.2);
        at.y += CHIMNEY.y + 0.02 + age * 0.13;
        size.setScalar(inTunnel(at.x, at.z) ? 0 : spread * fading);
        steam.setMatrixAt(train * PUFFS + i, matrix.compose(at, rotation, size));
        size.setScalar(1);
    }

    function move(seconds: number): void {
        engines.forEach((engine, train) => {
            const front = frontOf(train, seconds);
            // The middle of the engine sits on the track, and both its ends swing out a little.
            track(front - 0.45);
            engine.position.copy(at).addScaledVector(ahead, 0.45);
            engine.quaternion.copy(rotation);
            for (let car = 0; car < CARS; car++) {
                track(front - FIRST_CAR - car * CAR_PITCH);
                matrix.compose(at, rotation, size);
                for (const mesh of cars) mesh.setMatrixAt(train * CARS + car, matrix);
            }
            for (let i = 0; i < PUFFS; i++) puff(train, i, seconds);
        });
        for (const mesh of [...cars, steam]) mesh.instanceMatrix.needsUpdate = true;
        const { material } = steam;
        if (material instanceof MeshBasicMaterial)
            material.color.copy(STEAM).multiplyScalar(1 - 0.72 * uniforms.night.value);
    }

    move(0);
    return { object: new Group().add(...engines, ...cars, steam), move };
}
