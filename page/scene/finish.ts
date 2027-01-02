// Turns light into the colours of the screen, which is the dearest work done for each pixel.
const TONES = `
varying vec2 vUv;
uniform sampler2D source, glow, shade;
uniform vec2 shadeTexel;
uniform float exposure, night;
uniform bool shaded;
vec3 halo;
float kept = 1.;
vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.);
}
vec3 seen(vec2 uv) {
    return pow(aces((texture2D(source, uv).rgb * kept + halo) * exposure), vec3(1. / 2.2));
}
void findHalo() {
    halo = texture2D(glow, vUv).rgb * mix(.35, .8, night);
    if (!shaded) return;
    // The shade is grainy, and this many neighbours hold every direction that it was looked for in
    float sum = 0.;
    for (int i = 0; i < 4; i++)
        sum += texture2D(shade, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * shadeTexel).r;
    kept = mix(sum * .25, 1., .45 * night);
}`;

// Keeps each pixel's brightness beside its colour, for the edges to be found by.
export const TONED = `${TONES}
void main() {
    findHalo();
    vec3 colour = seen(vUv);
    gl_FragColor = vec4(colour, dot(colour, vec3(.3, .59, .11)));
}`;

const SHARP = `${TONES}
vec3 finished() {
    findHalo();
    return seen(vUv);
}`;

// Blends along edges found by brightness, which costs far less than extra samples.
const SOFTENED = `${TONES}
uniform sampler2D toned;
uniform vec2 texel;
float brightness(vec2 offset) { return texture2D(toned, vUv + offset * texel).a; }
vec3 finished() {
    vec4 middle = texture2D(toned, vUv);
    float nw = brightness(vec2(-1., 1.)), ne = brightness(vec2(1., 1.));
    float sw = brightness(vec2(-1., -1.)), se = brightness(vec2(1., -1.));
    float darkest = min(middle.a, min(min(nw, ne), min(sw, se)));
    float lightest = max(middle.a, max(max(nw, ne), max(sw, se)));
    if (lightest - darkest < max(.03, lightest * .1)) return middle.rgb;
    vec2 along = vec2(sw + se - nw - ne, nw + sw - ne - se);
    float ease = max((nw + ne + sw + se) * .03, .008);
    float scale = 1. / (min(abs(along.x), abs(along.y)) + ease);
    vec2 path = clamp(along * scale, -8., 8.) * texel;
    // Mixed as light rather than as tones, which would darken every edge.
    findHalo();
    vec3 near = .5 * (seen(vUv - path / 6.) + seen(vUv + path / 6.));
    vec3 far = near * .5 + .25 * (seen(vUv - path * .5) + seen(vUv + path * .5));
    float check = dot(far, vec3(.3, .59, .11));
    return check < darkest || check > lightest ? near : far;
}`;

// His spot on the screen: a warm light on him at night, and a shadow under him by day.
const STAGE = `
uniform vec4 stageBox;
uniform bool staged;
vec2 onStage() { return (vUv - stageBox.xy) / stageBox.zw; }
vec3 stageLit(vec3 colour) {
    vec2 at = onStage();
    vec2 middle = (at - vec2(.5, .45)) * vec2(1., 1.1);
    float shadow = length((at - vec2(.5, .1)) * vec2(2., 7.));
    colour += vec3(1., .72, .36) * exp(-dot(middle, middle) * 7.) * .3 * night;
    return colour * (1. - .45 * (1. - night) * exp(-shadow * shadow));
}
`;

// Black and white film with grain, dust and a flickering lamp, run at 18 pictures a second.
const FILM = `
uniform float time, wave, iris, aspect;
float speck(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
vec3 filmed(vec3 colour) {
    float picture = mod(floor(time * 18.), 997.);
    float grey = dot(colour, vec3(.36, .5, .14));
    vec3 old = vec3(pow(clamp(grey * 1.12, 0., 1.2), .9)) * vec3(1., .97, .9);
    old *= 1. + (speck(vec2(picture, 3.)) - .5) * .1;
    old += (speck(floor(vUv * vec2(900., 700.)) + picture * 7.) - .5) * .15;
    old += step(.9985, speck(vec2(floor(vUv.x * 700.), picture))) * .16;
    return old * (1. - .5 * pow(length(vUv - .5) * 1.25, 3.));
}
vec3 waveOver(vec3 colour) {
    vec2 from = stageBox.xy + stageBox.zw * .5;
    float reach = length((vUv - from) * vec2(aspect, 1.));
    colour = mix(colour, filmed(colour), smoothstep(wave - .12, wave, reach));
    float edge = (reach - wave) * 16.;
    float shine = exp(-edge * edge) * step(wave, 3.) * smoothstep(.02, .2, wave);
    return colour + vec3(1., .85, .5) * shine * .8;
}`;

const LAST = `${STAGE}${FILM}
void main() {
    vec3 colour = finished();
    colour = mix(vec3(dot(colour, vec3(.3, .55, .15))), colour, 1.14);
    colour *= 1. - .6 * pow(length((vUv - .5) * vec2(1.05, 1.)), 2.);
    if (staged) colour = stageLit(colour);
    float opened = length((vUv - vec2(.5, .56)) * vec2(aspect, 1.));
    colour *= 1. - smoothstep(iris - .012, iris, opened);
    if (wave < 8.) colour = waveOver(colour);
    gl_FragColor = vec4(colour, 1.);
}`;

export const FINISH = `${SHARP}${LAST}`;
// The same picture from one whose tones are ready, for the levels without extra samples.
export const SOFT_FINISH = `${SOFTENED}${LAST}`;
