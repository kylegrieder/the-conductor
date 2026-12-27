import { LAMP_UV, lampsOn } from './materials';

export const CLOTHES = ['#d8453a', '#2f6fb0', '#f0ece2', '#e0b23c', '#5a9a62', '#d98aa6'] as const;

// Lights a tiny figure from the sky by day and from the lamps around it by night.
export const PERSON_LIGHT = `
uniform vec3 ambient, sunColour;
uniform sampler2D lampMap;
uniform float night, lamps;
vec3 personLight(vec3 colour, vec3 vWorld) {
    vec3 lamp = texture2D(lampMap, ${LAMP_UV}).rgb * night * ${lampsOn('vWorld.xz')} * 1.5;
    return colour * (ambient * .4 + sunColour * .16) + (colour * .6 + .4) * lamp;
}`;

export const PERSON_DOT = `
varying vec3 vColour;
void main() {
    if (length(gl_PointCoord - .5) > .5) discard;
    gl_FragColor = vec4(vColour, 1.);
}`;
