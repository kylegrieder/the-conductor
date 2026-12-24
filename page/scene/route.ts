import {
    BufferAttribute,
    BufferGeometry,
    Mesh,
    QuadraticBezierCurve3,
    ShaderMaterial,
    TubeGeometry,
    Vector3,
    type Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { ResortMap } from '../map/types';
import type { Uniforms } from './materials';

const THICKNESS = 0.24;
const SEGMENTS = 40;
const SIDES = 6;
const ABOVE_FOOT = 1;

const VERTEX = `
attribute float along;
varying float vAlong, vFacing;
void main() {
    vAlong = along;
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
    gl_Position = projectionMatrix * view;
}`;

// The dark rim outlines the gold by day, and each pulse is sharpest at its leading end.
const FRAGMENT = `
varying float vAlong, vFacing;
uniform float time, night;
void main() {
    float pulse = pow(fract(vAlong / 6. - time * 1.1), 3.);
    vec3 gold = vec3(1., .52, .05) * mix(1.1, 1.7, night);
    vec3 colour = gold + vec3(1.6, 1.3, .7) * pulse * mix(1., 1.6, night);
    vec3 rim = mix(vec3(.09, .03, .0), gold * .6, night);
    gl_FragColor = vec4(mix(rim, colour, smoothstep(.25, .7, vFacing)), 1.);
}`;

export interface Route {
    readonly object: Object3D;
    show(rides: readonly string[]): void;
}

// One hop, whose along values carry on from where the last one ended.
function arc(from: Vector3, to: Vector3, travelled: number) {
    const span = from.distanceTo(to);
    const peak = from.clone().lerp(to, 0.5);
    // A quadratic curve rises only half as far as its control point.
    peak.y = Math.max(from.y, to.y) + 2 * Math.min(Math.max(span * 0.3, 5), 14);
    const curve = new QuadraticBezierCurve3(from, peak, to);
    const geometry = new TubeGeometry(curve, SEGMENTS, THICKNESS, SIDES);
    const length = curve.getLength();
    const uv = geometry.getAttribute('uv');
    const along = Float32Array.from(
        { length: uv.count },
        (_, i) => travelled + uv.getX(i) * length,
    );
    geometry.setAttribute('along', new BufferAttribute(along, 1));
    return { geometry, length };
}

function arcsThrough(stops: readonly Vector3[]): BufferGeometry {
    let travelled = 0;
    const arcs = stops.slice(1).map((to, i) => {
        const { geometry, length } = arc(stops[i] ?? to, to, travelled);
        travelled += length;
        return geometry;
    });
    const merged = mergeGeometries(arcs);
    arcs.forEach((geometry) => geometry.dispose());
    return merged;
}

export function createRoute(
    map: ResortMap,
    { time, night }: Uniforms,
    feet: ReadonlyMap<string, number>,
    calm: boolean,
): Route {
    const places = new Map(
        map.rides.map(({ id, x, z }) => [id, new Vector3(x, (feet.get(id) ?? 0) + ABOVE_FOOT, z)]),
    );
    const material = new ShaderMaterial({
        uniforms: { time: calm ? { value: 0 } : time, night },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
    });
    const mesh = new Mesh(new BufferGeometry(), material);
    mesh.visible = false;
    return {
        object: mesh,
        show(rides) {
            const stops = rides
                .flatMap((id) => places.get(id) ?? [])
                // A ride listed twice running would make an arc with no length.
                .filter((stop, i, all) => stop !== all[i - 1]);
            mesh.geometry.dispose();
            mesh.visible = stops.length > 1;
            mesh.geometry = mesh.visible ? arcsThrough(stops) : new BufferGeometry();
        },
    };
}
