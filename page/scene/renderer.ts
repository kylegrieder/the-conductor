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
    WebGLRenderer,
    WebGLRenderTarget,
    type PerspectiveCamera,
    type Texture,
} from 'three';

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

// When softening, blends along edges found by brightness, which costs far less than extra samples.
const FINISH = `
varying vec2 vUv;
uniform sampler2D source, glow;
uniform float exposure, night;
uniform vec2 texel;
uniform bool soften;
vec3 halo;
vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.);
}
vec3 seen(vec2 uv) {
    return pow(aces((texture2D(source, uv).rgb + halo) * exposure), vec3(1. / 2.2));
}
float brightness(vec2 offset) {
    return dot(seen(vUv + offset * texel), vec3(.3, .59, .11));
}
vec3 softened(vec3 middle) {
    float nw = brightness(vec2(-1., 1.)), ne = brightness(vec2(1., 1.));
    float sw = brightness(vec2(-1., -1.)), se = brightness(vec2(1., -1.));
    float m = dot(middle, vec3(.3, .59, .11));
    float darkest = min(m, min(min(nw, ne), min(sw, se)));
    float lightest = max(m, max(max(nw, ne), max(sw, se)));
    if (lightest - darkest < max(.03, lightest * .1)) return middle;
    vec2 along = vec2(sw + se - nw - ne, nw + sw - ne - se);
    float ease = max((nw + ne + sw + se) * .03, .008);
    float scale = 1. / (min(abs(along.x), abs(along.y)) + ease);
    vec2 path = clamp(along * scale, -8., 8.) * texel;
    vec3 near = .5 * (seen(vUv - path / 6.) + seen(vUv + path / 6.));
    vec3 far = near * .5 + .25 * (seen(vUv - path * .5) + seen(vUv + path * .5));
    float check = dot(far, vec3(.3, .59, .11));
    return check < darkest || check > lightest ? near : far;
}
void main() {
    halo = texture2D(glow, vUv).rgb * mix(.35, .8, night);
    vec3 colour = seen(vUv);
    if (soften) colour = softened(colour);
    colour = mix(vec3(dot(colour, vec3(.3, .55, .15))), colour, 1.14);
    colour *= 1. - .6 * pow(length((vUv - .5) * vec2(1.05, 1.)), 2.);
    gl_FragColor = vec4(colour, 1.);
}`;

type Detail = Pick<LevelSettings, 'smoothing' | 'glow'>;

export interface SceneRenderer {
    resize(width: number, height: number, pixelRatio: number, detail: Detail): void;
    render(scene: Scene, camera: PerspectiveCamera, exposure: number, night: number): void;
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
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
    const light = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
    const across = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    const glow = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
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

    return {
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
            passes.finishing.texel.value.set(1 / w, 1 / h);
            passes.finishing.soften.value = detail.smoothing === 0;
            across.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
            glow.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
        },
        render(scene, camera, exposure, night) {
            gl.setRenderTarget(light);
            gl.render(scene, camera);
            if (glowing) spread(night);
            passes.finishing.source.value = light.texture;
            passes.finishing.glow.value = glowing ? glow.texture : null;
            passes.finishing.exposure.value = exposure;
            passes.finishing.night.value = night;
            draw(passes.finish, null);
        },
        dispose() {
            [light, across, glow].forEach((target) => target.dispose());
            gl.dispose();
        },
    };
}
