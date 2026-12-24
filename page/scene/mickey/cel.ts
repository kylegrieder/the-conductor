import {
    BackSide,
    Color,
    DoubleSide,
    ShaderMaterial,
    Vector2,
    Vector3,
    type ColorRepresentation,
} from 'three';

// He is drawn after the scene is turned into screen colour, so his paints skip that step.
export const screenColour = (colour: ColorRepresentation): Color =>
    new Color(colour).convertLinearToSRGB();

export function createStageLight() {
    return {
        light: { value: new Vector3(-0.5, 0.7, 0.6).normalize() },
        key: { value: new Color(1, 1, 1) },
        shade: { value: new Color(0.55, 0.55, 0.7) },
        rim: { value: new Color(1, 0.9, 0.7) },
    };
}
export type StageLight = ReturnType<typeof createStageLight>;

const VERTEX = `
attribute vec3 paint;
attribute float gloss;
varying vec3 vFacing, vEye, vPaint, vPlace;
varying float vGloss;
void main() {
    vPlace = position;
    vPaint = paint;
    vGloss = gloss;
    vFacing = normalize(normalMatrix * normal);
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vEye = -view.xyz;
    gl_Position = projectionMatrix * view;
}`;

// Flat tones with a hard edge between light and shade, as on a painted cel.
const CEL = `
varying vec3 vFacing, vEye, vPaint, vPlace;
varying float vGloss;
uniform vec3 light, key, shade, rim;

vec3 cel(vec3 paint, float gloss) {
    vec3 facing = normalize(vFacing), eye = normalize(vEye);
    if (dot(facing, eye) < 0.) facing = -facing;
    float lit = dot(facing, normalize(light));
    vec3 colour = paint * mix(shade, key, smoothstep(-.06, .02, lit));
    colour *= 1. + .1 * smoothstep(.62, .7, lit);
    float sheen = dot(facing, normalize(normalize(light) + eye));
    colour += gloss * key * (smoothstep(.955, .97, sheen) * .6 + smoothstep(.72, .95, sheen) * .07);
    float edge = pow(1. - max(dot(facing, eye), 0.), 2.6);
    float caught = smoothstep(.28, .5, edge) * (.12 + .88 * smoothstep(-.3, .5, lit));
    return colour + rim * caught * mix(.16, .5, gloss);
}`;

const SOLID = `${CEL}
void main() {
    gl_FragColor = vec4(vGloss < 0. ? vPaint : cel(vPaint, vGloss), 1.);
}`;

const FACE = `${CEL}
uniform vec2 look;
uniform float blink;
float oval(vec2 at, vec2 middle, vec2 size) { return length((at - middle) / size) - 1.; }
void main() {
    vec2 at = vPlace.xy;
    float soft = fwidth(length(at)) * 1.6 + .004;
    vec2 lobe = vec2(.315, .5);
    float brow = min(oval(at, vec2(-.27, .24), lobe), oval(at, vec2(.27, .24), lobe));
    float mask = min(brow, oval(at, vec2(0., -.42), vec2(.8, .47)));
    float shown = (1. - smoothstep(-soft * 3., soft * 3., mask)) * step(.02, vPlace.z);
    vec3 skin = cel(vec3(1., .91, .81), 0.);
    for (int i = 0; i < 2; i++) {
        vec2 middle = vec2(i == 0 ? -.225 : .225, .16) + look * vec2(.085, .09);
        vec2 size = vec2(.115, .27 * max(blink, .06));
        float eye = 1. - smoothstep(-soft * 8., soft * 8., oval(at, middle, size));
        vec2 inside = (at - middle) / size;
        // The slice cut from each eye is how cartoons of the time showed a gleam.
        float slice = 1. - smoothstep(.30, .36, abs(atan(inside.y, inside.x) - .95));
        eye *= 1. - slice * step(.08, length(inside)) * step(.5, blink);
        skin = mix(skin, vec3(.03, .02, .03), eye);
    }
    gl_FragColor = vec4(mix(cel(vPaint, vGloss), skin, shown), 1.);
}`;

const INK_VERTEX = `
attribute float ink;
void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    view.xyz += normalize(normalMatrix * normal) * .034 * ink;
    gl_Position = projectionMatrix * view;
}`;

export function createCel(stage: StageLight) {
    const face = { look: { value: new Vector2() }, blink: { value: 1 } };
    const shared = { side: DoubleSide, vertexShader: VERTEX };
    return {
        face,
        solid: new ShaderMaterial({ ...shared, uniforms: { ...stage }, fragmentShader: SOLID }),
        head: new ShaderMaterial({
            ...shared,
            uniforms: { ...stage, ...face },
            fragmentShader: FACE,
        }),
        // A slightly larger copy seen from inside leaves a drawn line round every shape.
        ink: new ShaderMaterial({
            side: BackSide,
            vertexShader: INK_VERTEX,
            fragmentShader: 'void main() { gl_FragColor = vec4(.035, .025, .03, 1.); }',
        }),
    };
}
export type Cel = ReturnType<typeof createCel>;
