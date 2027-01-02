import {
    Color,
    DepthTexture,
    DirectionalLight,
    Fog,
    HemisphereLight,
    LessEqualCompare,
    LinearFilter,
    RedFormat,
    UnsignedIntType,
    Vector3,
    WebGLRenderTarget,
    type Scene,
} from 'three';

import type { Weather } from '../../shared/weather';
import { skyAt, type Sky, type Vec3 } from './astronomy';
import { lightAt, type Light } from './light';
import type { Uniforms } from './materials';
import { INDOOR_LAYER } from './ride-layers';
import { createSkyDome } from './sky-dome';

const MOONLIGHT = '#8fb0ff';
const DARK_SKY: Vec3 = [-0.3, 0.8, 0.5];
// Redrawing shadows is slow, so they wait until the light has turned about a quarter of a degree.
const SHADOW_STEP = 0.004;
// While the timeline plays, the sun races and shadows would otherwise be redrawn every frame.
const HURRIED_SHADOW_STEP = 0.035;
const FOG_FROM = 150;
const FOG_TO = 430;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

interface Source {
    readonly direction: Vector3;
    readonly colour: Color;
    readonly strength: number;
}

function brightestSource({ sun, moon }: Sky, light: Light, cloud: number): Source {
    const veil = 1 - 0.75 * cloud;
    if (sun.altitude > 0.6) {
        const rising = clamp((sun.altitude - 0.6) / 2);
        return {
            direction: new Vector3(...sun.direction).normalize(),
            colour: new Color().setRGB(...light.sunColour),
            strength: light.sunStrength * veil * rising,
        };
    }
    const moonUp = moon.altitude > 4;
    return {
        direction: new Vector3(...(moonUp ? moon.direction : DARK_SKY)).normalize(),
        colour: new Color(MOONLIGHT),
        strength: moonUp ? 0.55 * moon.lit * veil * clamp(-sun.altitude / 6) : 0,
    };
}

// Three.js would add a colour layer as large as the depths, though nothing ever looks at it.
function createShadowMap(size: number): WebGLRenderTarget {
    const depthTexture = new DepthTexture(size, size, UnsignedIntType);
    depthTexture.compareFunction = LessEqualCompare;
    depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
    return new WebGLRenderTarget(size, size, { format: RedFormat, depthTexture });
}

function createSun(): DirectionalLight {
    const sun = new DirectionalLight();
    sun.castShadow = true;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.06;
    sun.shadow.autoUpdate = false;
    const { camera } = sun.shadow;
    Object.assign(camera, { left: -72, right: 72, top: 84, bottom: -84, near: 1, far: 420 });
    // Otherwise a redraw while the viewing camera is in a room would leave the whole park out.
    camera.layers.enable(INDOOR_LAYER);
    // Three.js does this only for a shadow map that it makes itself.
    camera.updateProjectionMatrix();
    sun.target.position.set(-16, 0, -8);
    return sun;
}

// Clouds take the blue out of a sky, and rain clouds some of its light.
function overcast(colour: Color, cloud: number, rain: number): void {
    const grey = colour.r * 0.3 + colour.g * 0.5 + colour.b * 0.2;
    colour.lerp(new Color(grey, grey * 1.03, grey * 1.08), cloud * 0.8);
    colour.multiplyScalar(1 - 0.3 * rain);
}

export interface Lighting {
    setShadowSize(size: number): void;
    // Off while the park is drawn as lines, which would cast shadows like wire.
    setShadows(on: boolean): void;
    // Evens the light out for the ride vehicles while the camera is in a room of a ride.
    setIndoors(on: boolean): void;
    update(
        ms: number,
        sky: Pick<Weather, 'cloud' | 'rain'>,
        pullBack: number,
        hurried: boolean,
    ): { readonly exposure: number; readonly night: number };
}

const INDOORS = { exposure: 1, night: 1 } as const;

export function createLighting(scene: Scene, uniforms: Uniforms): Lighting {
    const sun = createSun();
    const fill = new HemisphereLight();
    const fog = new Fog('#ffffff', FOG_FROM, FOG_TO);
    const dome = createSkyDome(uniforms);
    const shadowsFrom = new Vector3();
    let shadows = true;
    let indoors = false;
    scene.fog = fog;
    // After all that is solid, which hides most of it, but before the town's ground at 1.
    dome.object.renderOrder = 0.5;
    scene.add(sun, sun.target, fill, dome.object);
    return {
        setShadowSize(size) {
            if (sun.shadow.mapSize.x === size) return;
            sun.shadow.mapSize.setScalar(size);
            sun.shadow.map?.depthTexture?.dispose();
            sun.shadow.map?.dispose();
            sun.shadow.map = createShadowMap(size);
            sun.shadow.needsUpdate = true;
        },
        setShadows(on) {
            shadows = on;
            if (on) sun.shadow.needsUpdate = true;
        },
        setIndoors(on) {
            indoors = on;
        },
        update(ms, { cloud, rain }, pullBack, hurried) {
            const sky = skyAt(ms);
            const light = lightAt(sky.sun.altitude);
            const { direction, colour, strength } = brightestSource(sky, light, cloud);
            sun.color.copy(colour);
            sun.intensity = strength * (1 - 0.6 * rain);
            sun.position.copy(sun.target.position).addScaledVector(direction, 200);
            const turned = shadowsFrom.distanceTo(direction);
            if (shadows && !indoors && turned > (hurried ? HURRIED_SHADOW_STEP : SHADOW_STEP)) {
                shadowsFrom.copy(direction);
                sun.shadow.needsUpdate = true;
            }
            fill.color.setRGB(...light.fill);
            fill.groundColor.setRGB(...light.bounce);
            fill.intensity = light.fillStrength * (1 + 0.35 * cloud);
            uniforms.night.value = light.night;
            uniforms.zenith.value.setRGB(...light.zenith);
            uniforms.horizon.value.setRGB(...light.horizon);
            overcast(uniforms.zenith.value, cloud, rain);
            overcast(uniforms.horizon.value, cloud * 0.7, rain);
            uniforms.ambient.value.copy(fill.color).multiplyScalar(fill.intensity * 0.8);
            uniforms.sunColour.value.copy(colour).multiplyScalar(sun.intensity);
            uniforms.sunDirection.value.copy(direction);
            // Narrow screens stand further back, and would otherwise see the park through haze.
            fog.near = FOG_FROM * pullBack * (1 - 0.6 * rain);
            fog.far = FOG_TO * pullBack * (1 - 0.35 * rain);
            fog.color.copy(uniforms.horizon.value).lerp(uniforms.zenith.value, 0.25);
            dome.show(sky, light, 1 - cloud);
            if (indoors) {
                sun.intensity = 0;
                fill.color.set('#ffe2bd');
                fill.groundColor.set('#5a4636');
                fill.intensity = 0.7;
                return INDOORS;
            }
            return { exposure: light.exposure, night: light.night };
        },
    };
}
