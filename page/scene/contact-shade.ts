// Darkens the corners where things meet, which the light of the sky hardly reaches.
export const CONTACT_SHADE = `
varying vec2 vUv;
uniform highp sampler2D depths;
uniform vec2 slope, clip;
vec3 pointAt(vec2 uv) {
    float z = clip.x * clip.y / ((clip.y - clip.x) * texture2D(depths, uv).r - clip.y);
    return vec3((uv * 2. - 1.) * slope * -z, z);
}
void main() {
    vec3 here = pointAt(vUv);
    float away = -here.z;
    vec3 facing = normalize(cross(dFdx(here), dFdy(here)));
    float reach = .25 + .012 * away;
    vec2 wide = min(reach / (2. * slope * away), vec2(.08));
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
    float hidden = 0.;
    for (int i = 0; i < 12; i++) {
        float far = (float(i) + .5) / 12., angle = turn + float(i) * 2.4;
        vec3 there = pointAt(vUv + vec2(cos(angle), sin(angle)) * sqrt(far) * wide) - here;
        float apart = dot(there, there);
        float over = max(dot(there, facing) - .0015 * away, 0.) / sqrt(apart + .0001);
        hidden += over * max(1. - apart / (reach * reach * 2.), 0.);
    }
    float shade = clamp(1. - hidden / 12. * 2.1, 0., 1.);
    gl_FragColor = vec4(mix(shade, 1., smoothstep(160., 330., away)));
}`;
