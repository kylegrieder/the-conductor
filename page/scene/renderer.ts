import {
    Camera,
    HalfFloatType,
    LinearSRGBColorSpace,
    Mesh,
    PCFShadowMap,
    PlaneGeometry,
    RGBAFormat,
    RGBFormat,
    Scene,
    ShaderMaterial,
    UnsignedInt101111Type,
    Vector2,
    Vector4,
    WebGLRenderer,
    WebGLRenderTarget,
    type PerspectiveCamera,
    type Texture,
} from 'three';

import type { FilmFrame } from './film';
import { FINISH, SOFT_FINISH, TONED } from './finish';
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

type Detail = Pick<LevelSettings, 'smoothing' | 'glow' | 'shadowSize'>;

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
    lost(): boolean;
    readonly maxTextureSize: number;
    setStage(box: Box): void;
    // Tells whether the picture is kept in packed floats.
    resize(width: number, height: number, pixelRatio: number, detail: Detail): boolean;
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
        toned: { value: null as Texture | null },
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
        tone: new ShaderMaterial({ ...shared, uniforms: finishing, fragmentShader: TONED }),
        finish: new ShaderMaterial({ ...shared, uniforms: finishing, fragmentShader: FINISH }),
        softFinish: new ShaderMaterial({
            ...shared,
            uniforms: finishing,
            fragmentShader: SOFT_FINISH,
        }),
    };
}

const HALF_FLOATS = { type: HalfFloatType, format: RGBAFormat } as const;
// Half the size, which spares slow memory, but slower when each pixel holds several samples.
const PACKED = { type: UnsignedInt101111Type, format: RGBFormat } as const;

type Attachments = Readonly<Record<'COLOR_ATTACHMENT0' | 'DEPTH_ATTACHMENT', number>>;

// Where samples go straight into the picture's texture, their colour is the picture itself.
export function spentBuffers(names: Attachments, samples: number, direct: boolean): number[] {
    const { COLOR_ATTACHMENT0, DEPTH_ATTACHMENT } = names;
    return samples > 0 && !direct ? [DEPTH_ATTACHMENT, COLOR_ATTACHMENT0] : [DEPTH_ATTACHMENT];
}

export function createRenderer(canvas: HTMLCanvasElement): SceneRenderer {
    // Only the last pass is drawn on the canvas itself, and it is flat.
    const gl = new WebGLRenderer({ canvas, powerPreference: 'high-performance', depth: false });
    const context = gl.getContext();
    if (!(context instanceof WebGL2RenderingContext)) throw new Error('This browser lacks WebGL 2');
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
    const light = new WebGLRenderTarget(4, 4, {
        ...HALF_FLOATS,
        samples: 4,
        resolveDepthBuffer: false,
    });
    const across = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    const glow = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    const toned = new WebGLRenderTarget(4, 4, { depthBuffer: false });
    const stage = new WebGLRenderTarget(4, 4, { samples: 4, resolveDepthBuffer: false });
    const passes = createPasses();
    const quad = new Mesh(new PlaneGeometry(2, 2), passes.blur);
    quad.frustumCulled = false;
    const screen = new Scene().add(quad);
    const flat = new Camera();
    let glowing = true;
    let softening = false;

    // Phones copy a target's pixels to and from slow memory unless told that nobody needs them.
    const forget = (...attachments: number[]) =>
        context.invalidateFramebuffer(context.DRAW_FRAMEBUFFER, attachments);

    // Draws a scene whose depth, and whose separate samples, are of no use once it is finished.
    function drawScene(scene: Scene, camera: Camera, target: WebGLRenderTarget): void {
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        const direct = gl.extensions.has('WEBGL_multisampled_render_to_texture');
        forget(...spentBuffers(context, target.samples, direct));
    }

    // Paints over every pixel, so wiping them first would only waste time.
    function draw(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
        quad.material = material;
        gl.setRenderTarget(target);
        if (target) forget(context.COLOR_ATTACHMENT0);
        gl.autoClear = false;
        gl.render(screen, flat);
        gl.autoClear = true;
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

    // Softening reads each pixel's tones many times over, so they are worked out once beforehand.
    function finish(): void {
        if (softening) draw(passes.tone, toned);
        draw(softening ? passes.softFinish : passes.finish, null);
    }

    function drawStage({ stage: actor }: Picture): void {
        passes.finishing.staged.value = actor !== undefined;
        passes.finishing.stage.value = actor ? stage.texture : null;
        if (!actor) return;
        gl.setClearAlpha(0);
        drawScene(actor.scene, actor.camera, stage);
        gl.setClearAlpha(1);
    }

    return {
        lost: () => context.isContextLost(),
        maxTextureSize: gl.capabilities.maxTextureSize,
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
            const samples = detail.glow ? detail.smoothing : 0;
            if (stage.samples !== samples) {
                stage.dispose();
                stage.samples = samples;
            }
            if (light.samples !== detail.smoothing) {
                const packed = !detail.smoothing && gl.extensions.has('EXT_color_buffer_float');
                Object.assign(light.texture, packed ? PACKED : HALF_FLOATS);
                light.samples = detail.smoothing;
                light.dispose();
            }
            gl.setPixelRatio(pixelRatio);
            gl.setSize(width, height, false);
            const [w, h] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
            light.setSize(w, h);
            passes.finishing.aspect.value = width / height;
            passes.finishing.texel.value.set(1 / w, 1 / h);
            softening = detail.smoothing === 0 && detail.shadowSize > 0;
            if (softening) toned.setSize(w, h);
            else toned.dispose();
            passes.finishing.toned.value = toned.texture;
            across.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            glow.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            return light.texture.type === PACKED.type;
        },
        render(picture) {
            const { scene, camera, exposure, night, time, film } = picture;
            gl.info.reset();
            drawStage(picture);
            drawScene(scene, camera, light);
            if (glowing) spread(night);
            passes.finishing.source.value = light.texture;
            passes.finishing.glow.value = glowing ? glow.texture : null;
            passes.finishing.exposure.value = exposure;
            passes.finishing.night.value = night;
            passes.finishing.time.value = time;
            passes.finishing.wave.value = film.wave;
            passes.finishing.iris.value = film.iris;
            finish();
        },
        drawn() {
            const { calls, triangles, lines } = gl.info.render;
            // A wireframe draws three lines for every triangle.
            return { draws: calls, triangles: triangles + Math.round(lines / 3) };
        },
        dispose() {
            [light, across, glow, toned, stage].forEach((target) => target.dispose());
            gl.dispose();
        },
    };
}
