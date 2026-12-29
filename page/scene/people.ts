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

// In the rain some guests open umbrellas, some put on ponchos and the rest get wet.
export const PERSON_COVER = `
uniform float rain;
varying float vCover;
vec3 covered(vec3 colour, float who, inout float wide) {
    float choice = fract(sin(who * 91.7) * 4375.5), hue = fract(choice * 57.3);
    float ready = smoothstep(0., .15, rain) * (.3 + .55 * rain);
    vCover = step(choice, ready * .6);
    if (vCover > .5) {
        wide *= 1.75;
        return hue < .4 ? vec3(.05, .055, .07) : hue < .55 ? vec3(.62, .05, .06)
            : hue < .7 ? vec3(.05, .13, .4) : hue < .85 ? vec3(.75, .78, .8) : vec3(.85, .6, .05);
    }
    if (choice > ready) return colour;
    wide *= 1.15;
    return hue < .6 ? vec3(.62, .7, .76) : hue < .85 ? vec3(.8, .68, .1) : vec3(.12, .3, .6);
}`;

export const PERSON_DOT = `
varying vec3 vColour;
varying float vCover;
void main() {
    vec2 at = gl_PointCoord - .5;
    float away = length(at);
    if (away > .5) discard;
    // The eight panels of an umbrella, which slope away from its tip.
    float panel = step(.5, fract(atan(at.y, at.x) * .6366));
    float dome = mix(1., (.78 + .3 * panel) * (1.2 - away), vCover);
    gl_FragColor = vec4(vColour * dome, 1.);
}`;
