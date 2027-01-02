import {
    Camera,
    DepthTexture,
    HalfFloatType,
    LinearSRGBColorSpace,
    Mesh,
    PCFShadowMap,
    PlaneGeometry,
    RedFormat,
    RGBAFormat,
    RGBFormat,
    Scene,
    ShaderMaterial,
    UnsignedInt101111Type,
    UnsignedIntType,
    Vector2,
    Vector4,
    WebGLRenderer,
    WebGLRenderTarget,
    type Object3D,
    type PerspectiveCamera,
    type Texture,
} from 'three';

import { CONTACT_SHADE } from './contact-shade';
import type { FilmFrame } from './film';
import { FINISH, SOFT_FINISH, TONED } from './finish';
import type { LevelSettings } from './quality';
import { createShadowStandIns } from './shader-warmer';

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

type Detail = Pick<LevelSettings, 'smoothing' | 'glow' | 'fine'>;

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
    readonly staged: boolean;
}

export interface SceneRenderer {
    setStage(box: Box): void;
    // Tells whether the picture is kept in packed floats.
    resize(width: number, height: number, pixelRatio: number, detail: Detail): boolean;
    // Starts on an object's shaders, which the graphics card can prepare while the page works.
    warm(object: Object3D, scene: Scene): void;
    // Readies the materials without holding up the page, as drawing them at once would.
    prepare(scene: Scene, camera: Camera, late: Promise<unknown>): Promise<void>;
    // Whether the graphics card has gone away since the start, even if it has come back.
    lost(): boolean;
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
        shade: { value: null as Texture | null },
        shadeTexel: { value: new Vector2() },
        shaded: { value: false },
        exposure: { value: 1 },
        night: { value: 0 },
        texel: { value: new Vector2() },
        toned: { value: null as Texture | null },
        stageBox: { value: new Vector4(0, 0, 1, 1) },
        staged: { value: false },
        time: { value: 0 },
        wave: { value: 9 },
        iris: { value: 9 },
        aspect: { value: 1 },
    };
    const drawn = (fragmentShader: string, uniforms: ShaderMaterial['uniforms'] = finishing) =>
        new ShaderMaterial({ ...shared, uniforms, fragmentShader });
    const contact = {
        depths: { value: null as Texture | null },
        slope: { value: new Vector2() },
        clip: { value: new Vector2() },
    };
    const shade = drawn(CONTACT_SHADE, contact);
    const blur = drawn(BLUR, { source, stride, threshold });
    const [tone, finish, softFinish] = [drawn(TONED), drawn(FINISH), drawn(SOFT_FINISH)];
    const all = [shade, blur, tone, finish, softFinish];
    return {
        source,
        stride,
        threshold,
        finishing,
        contact,
        shade,
        blur,
        tone,
        finish,
        softFinish,
        all,
    };
}

const HALF_FLOATS = { type: HalfFloatType, format: RGBAFormat } as const;
// Half the size, which spares slow memory, but slower when each pixel holds several samples.
const PACKED = { type: UnsignedInt101111Type, format: RGBFormat } as const;

type Attachments = Readonly<Record<'COLOR_ATTACHMENT0' | 'DEPTH_ATTACHMENT', number>>;

// Where samples go straight into the picture's texture, their colour is the picture itself.
export function spentBuffers(
    names: Attachments,
    samples: number,
    direct: boolean,
    keepsDepth = false,
): number[] {
    const { COLOR_ATTACHMENT0, DEPTH_ATTACHMENT } = names;
    const depth = keepsDepth ? [] : [DEPTH_ATTACHMENT];
    return samples > 0 && !direct ? [...depth, COLOR_ATTACHMENT0] : depth;
}

export function createRenderer(canvas: HTMLCanvasElement): SceneRenderer {
    // Only the last pass is drawn on the canvas itself, and it is flat.
    const gl = new WebGLRenderer({ canvas, powerPreference: 'high-performance', depth: false });
    const context = gl.getContext();
    if (!(context instanceof WebGL2RenderingContext)) throw new Error('This browser lacks WebGL 2');
    let lost = false;
    canvas.addEventListener('webglcontextlost', () => (lost = true), { once: true });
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
    const shade = new WebGLRenderTarget(4, 4, { format: RedFormat, depthBuffer: false });
    const toned = new WebGLRenderTarget(4, 4, { depthBuffer: false });
    const passes = createPasses();
    const quad = new Mesh(new PlaneGeometry(2, 2), passes.blur);
    quad.frustumCulled = false;
    const screen = new Scene().add(quad);
    const flat = new Camera();
    const standIns = createShadowStandIns();
    let glowing = true;
    let shading = false;
    let softening = false;

    for (const material of passes.all) {
        quad.material = material;
        gl.compile(screen, flat);
    }

    // Phones copy a target's pixels to and from slow memory unless told that nobody needs them.
    const forget = (...attachments: number[]) =>
        context.invalidateFramebuffer(context.DRAW_FRAMEBUFFER, attachments);

    // Draws a scene whose depth, and whose separate samples, are of no use once it is finished.
    function drawScene(scene: Scene, camera: Camera, target: WebGLRenderTarget): void {
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        const direct = gl.extensions.has('WEBGL_multisampled_render_to_texture');
        forget(...spentBuffers(context, target.samples, direct, shading));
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

    // Worked out at half the size, as shade this soft has no edges to lose.
    function shadeCorners({ near, far, fov, aspect }: PerspectiveCamera): void {
        const tall = Math.tan((fov * Math.PI) / 360);
        passes.contact.depths.value = light.depthTexture;
        passes.contact.slope.value.set(tall * aspect, tall);
        passes.contact.clip.value.set(near, far);
        draw(passes.shade, shade);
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

    return {
        setStage({ x, y, width, height }) {
            const { clientWidth, clientHeight } = canvas;
            passes.finishing.stageBox.value.set(
                x / clientWidth,
                1 - (y + height) / clientHeight,
                width / clientWidth,
                height / clientHeight,
            );
        },
        resize(width, height, pixelRatio, detail) {
            glowing = detail.glow;
            if (shading !== detail.fine) {
                shading = detail.fine;
                light.dispose();
                light.depthTexture?.dispose();
                light.depthTexture = shading ? new DepthTexture(4, 4, UnsignedIntType) : null;
                light.resolveDepthBuffer = shading;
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
            softening = detail.smoothing === 0;
            if (softening) toned.setSize(w, h);
            else toned.dispose();
            passes.finishing.toned.value = toned.texture;
            const half = shading
                ? ([Math.max(w >> 1, 1), Math.max(h >> 1, 1)] as const)
                : ([4, 4] as const);
            shade.setSize(...half);
            passes.finishing.shadeTexel.value.set(1 / half[0], 1 / half[1]);
            passes.finishing.shade.value = shade.texture;
            passes.finishing.shaded.value = shading;
            across.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            glow.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            return light.texture.type === PACKED.type;
        },
        warm(object, scene) {
            gl.setRenderTarget(light);
            gl.compile(object, flat, scene);
            // Shadows are drawn without fog, and a shader made with it would go unused.
            const { fog } = scene;
            scene.fog = null;
            gl.compile(standIns(object), flat, scene);
            scene.fog = fog;
        },
        async prepare(scene, camera, late) {
            // Materials are made for the kind of target that they will be drawn on.
            gl.setRenderTarget(light);
            await Promise.race([gl.compileAsync(scene, camera), late]);
        },
        render(picture) {
            const { scene, camera, exposure, night, time, film } = picture;
            gl.info.reset();
            passes.finishing.staged.value = picture.staged;
            drawScene(scene, camera, light);
            if (shading) shadeCorners(camera);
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
        lost: () => lost || context.isContextLost(),
        dispose() {
            [light, across, glow, shade, toned].forEach((target) => target.dispose());
            gl.dispose();
        },
    };
}
