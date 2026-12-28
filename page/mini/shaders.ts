const TONE = `
vec3 tone(vec3 light) {
    vec3 c = light * exposure;
    c = c / (c + 0.75) * 1.35;
    return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
float speckle(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}`;

export const PARK_VERTEX = `#version 300 es
in vec4 place;
in vec4 paint;
uniform mat4 camera;
uniform float steps;
out vec3 at;
out vec3 colour;
flat out int face;
flat out float glow;
void main() {
    at = place.xyz / steps;
    face = int(place.w);
    colour = pow(paint.rgb, vec3(2.2));
    glow = paint.a;
    gl_Position = camera * vec4(at, 1.0);
}`;

export const PARK_FRAGMENT = `#version 300 es
precision highp float;
in vec3 at;
in vec3 colour;
flat in int face;
flat in float glow;
uniform vec3 sun;
uniform vec3 sunColour;
uniform vec3 fill;
uniform float exposure;
uniform float night;
out vec4 result;
const vec3 NORMALS[5] = vec3[5](
    vec3(0, 1, 0), vec3(0, 0, -1), vec3(0, 0, 1), vec3(-1, 0, 0), vec3(1, 0, 0));
${TONE}
void main() {
    vec3 normal = NORMALS[face];
    float lit = max(dot(normal, sun), 0.0);
    float open = face == 0 ? 1.0 : 0.62;
    vec3 light = colour * (sunColour * lit + fill * open) * (0.32 + night * 0.35);
    // A wall lies exactly between two blocks, so it steps inside before asking which it is on.
    vec3 block = floor(at - normal * 0.5);
    bool lamp = face == 0
        ? speckle(block) > 0.93 && glow < 0.2 && at.y < 0.5 && at.y > 0.1
        : glow > 0.8 && speckle(block) > 0.45;
    if (lamp) light += vec3(1.0, 0.55, 0.18) * night * 1.1;
    if (glow > 0.2 && glow < 0.8) light += colour * night * 0.7;
    result = vec4(tone(light), 1.0);
}`;

export const SKY_VERTEX = `#version 300 es
out vec2 spot;
void main() {
    spot = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(spot, 0.9999, 1.0);
}`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 spot;
uniform vec3 zenith;
uniform vec3 horizon;
uniform float exposure;
uniform float night;
out vec4 result;
const float BANDS = 7.0;
${TONE}
void main() {
    float up = floor((spot.y * 0.5 + 0.5) * BANDS) / (BANDS - 1.0);
    vec3 light = mix(horizon, zenith, up);
    if (speckle(vec3(gl_FragCoord.xy, 1.0)) > 0.994) light += night * 0.6;
    result = vec4(tone(light), 1.0);
}`;
