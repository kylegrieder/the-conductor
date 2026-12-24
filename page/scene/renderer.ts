import {
    Camera,
    HalfFloatType,
    LinearSRGBColorSpace,
    Mesh,
    PCFShadowMap,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    Vector2,
    Vector4,
    WebGLRenderer,
    WebGLRenderTarget,
    type PerspectiveCamera,
    type Texture,
} from 'three';

import type { FilmFrame } from './film';
import { FINISH } from './finish';
import type { LevelSettings } from './quality';

const FULL_SCREEN = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
}`;

const BLUR = `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 stride;
uniform float threshold;
void main() {
    vec3 sum = vec3(0.);
    float total = 0.;
    for (int i = -6; i <= 6; i++) {
        float weight = exp(-float(i * i) / 14.);
        vec3 colour = max(texture2D(source, vUv + stride * float(i)).rgb - threshold, 0.);
        sum += min(colour, vec3(4.)) * weight;
        total += weight;
    }
    gl_FragColor = vec4(sum / total, 1.);
}`;

type Detail = Pick<LevelSettings, 'smoothing' | 'glow'>;

// In canvas pixels before scaling, measured from the top left.
export interface Box {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export interface Picture {
    readonly scene: Scene;
    readonly camera: PerspectiveCamera;
    readonly exposure: number;
    readonly night: number;
    readonly time: number;
    readonly film: FilmFrame;
    readonly stage: { readonly scene: Scene; readonly camera: PerspectiveCamera } | undefined;
}

export interface SceneRenderer {
    setStage(box: Box): void;
    resize(width: number, height: number, pixelRatio: number, detail: Detail): void;
    render(picture: Picture): void;
    // What the last picture took to draw.
    drawn(): { readonly draws: number; readonly triangles: number };
    dispose(): void;
}

function createPasses() {
    const source = { value: null as Texture | null };
    const stride = { value: new Vector2() };
    const threshold = { value: 0 };
    const shared = { depthTest: false, vertexShader: FULL_SCREEN };
    const finishing = {
        source: { value: null as Texture | null },
        glow: { value: null as Texture | null },
        exposure: { value: 1 },
        night: { value: 0 },
        texel: { value: new Vector2() },
        soften: { value: false },
        stage: { value: null as Texture | null },
        stageBox: { value: new Vector4(0, 0, 1, 1) },
        staged: { value: false },
        time: { value: 0 },
        wave: { value: 9 },
        iris: { value: 9 },
        aspect: { value: 1 },
    };
    return {
        source,
        stride,
        threshold,
        finishing,
        blur: new ShaderMaterial({
            ...shared,
            uniforms: { source, stride, threshold },
            fragmentShader: BLUR,
        }),
        finish: new ShaderMaterial({ ...shared, uniforms: finishing, fragmentShader: FINISH }),
    };
}

export function createRenderer(canvas: HTMLCanvasElement): SceneRenderer {
    const gl = new WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    // The last pass turns linear light into screen colour itself.
    gl.outputColorSpace = LinearSRGBColorSpace;
    // Three.js only logs a shader that fails, which would leave parts of the park black.
    gl.debug.onShaderError = (context, program, vertex, fragment) => {
        const log = [vertex, fragment].map((shader) => context.getShaderInfoLog(shader));
        throw new Error(
            `A shader failed: ${[context.getProgramInfoLog(program), ...log].join(' ')}`,
        );
    };
    // One picture takes several passes, so the count restarts with each picture instead.
    gl.info.autoReset = false;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
    const light = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
    const across = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    const glow = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    const stage = new WebGLRenderTarget(4, 4, { samples: 4 });
    const passes = createPasses();
    const quad = new Mesh(new PlaneGeometry(2, 2), passes.blur);
    quad.frustumCulled = false;
    const screen = new Scene().add(quad);
    const flat = new Camera();
    let glowing = true;

    function draw(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
        quad.material = material;
        gl.setRenderTarget(target);
        gl.render(screen, flat);
    }

    // Blurs the brightest parts at a quarter of the size.
    function spread(night: number): void {
        passes.source.value = light.texture;
        passes.threshold.value = 1.5 + (0.55 - 1.5) * night;
        passes.stride.value.set(1.4 / across.width, 0);
        draw(passes.blur, across);
        passes.source.value = across.texture;
        passes.threshold.value = 0;
        passes.stride.value.set(0, 1.4 / glow.height);
        draw(passes.blur, glow);
    }

    function drawStage({ stage: actor }: Picture): void {
        passes.finishing.staged.value = actor !== undefined;
        passes.finishing.stage.value = actor ? stage.texture : null;
        if (!actor) return;
        gl.setRenderTarget(stage);
        gl.setClearAlpha(0);
        gl.render(actor.scene, actor.camera);
        gl.setClearAlpha(1);
    }

    return {
        setStage({ x, y, width, height }) {
            const { clientWidth, clientHeight } = canvas;
            const ratio = gl.getPixelRatio();
            stage.setSize(
                Math.max(Math.round(width * ratio), 1),
                Math.max(Math.round(height * ratio), 1),
            );
            passes.finishing.stageBox.value.set(
                x / clientWidth,
                1 - (y + height) / clientHeight,
                width / clientWidth,
                height / clientHeight,
            );
        },
        resize(width, height, pixelRatio, detail) {
            glowing = detail.glow;
            if (light.samples !== detail.smoothing) {
                light.samples = detail.smoothing;
                light.dispose();
            }
            gl.setPixelRatio(pixelRatio);
            gl.setSize(width, height, false);
            const [w, h] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
            light.setSize(w, h);
            passes.finishing.aspect.value = width / height;
            passes.finishing.texel.value.set(1 / w, 1 / h);
            passes.finishing.soften.value = detail.smoothing === 0;
            across.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            glow.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
        },
        render(picture) {
            const { scene, camera, exposure, night, time, film } = picture;
            gl.info.reset();
            drawStage(picture);
            gl.setRenderTarget(light);
            gl.render(scene, camera);
            if (glowing) spread(night);
            passes.finishing.source.value = light.texture;
            passes.finishing.glow.value = glowing ? glow.texture : null;
            passes.finishing.exposure.value = exposure;
            passes.finishing.night.value = night;
            passes.finishing.time.value = time;
            passes.finishing.wave.value = film.wave;
            passes.finishing.iris.value = film.iris;
            draw(passes.finish, null);
        },
        drawn() {
            const { calls, triangles, lines } = gl.info.render;
            // A wireframe draws three lines for every triangle.
            return { draws: calls, triangles: triangles + Math.round(lines / 3) };
        },
        dispose() {
            [light, across, glow, stage].forEach((target) => target.dispose());
            gl.dispose();
        },
    };
}
