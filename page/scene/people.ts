import { Color } from 'three';

import { LAMP_UV, lampsOn } from './materials';

export const CLOTHES = ['#d8453a', '#2f6fb0', '#f0ece2', '#e0b23c', '#5a9a62', '#d98aa6'] as const;

const SKINS = ['#f3d2b8', '#e2b08a', '#c98d62', '#a56d45', '#7c4e31', '#54351f'];
const skins = SKINS.map(
    (hex) => `vec3(${new Color(hex).toArray().map((part) => part.toFixed(4))})`,
);

// The share of the picture's height that a guest right beside the camera may take.
export const NEAREST_GUEST = 0.05;

// The fewest pixels that still show as a steady dot.
const SMALLEST = 1.3;

// A figure is a head above a body, so it is taller than the plain dot it becomes far away.
const FIGURE = 1.5;

// Lights a tiny figure from the sky by day and from the lamps around it by night.
export const PERSON_LIGHT = `
varying vec3 vSkin;
varying vec2 vFigure;
vec3 skin = vec3(.5);
uniform vec3 ambient, sunColour;
uniform sampler2D lampMap, lateMap;
uniform float night, lamps;
// Whoever uses this declares pointSize and guestCap before it.
float dotSize(float depth) { return .13 * pointSize / -depth; }
bool hasHead(float depth) { return dotSize(depth) > 3.; }
float personSize(float depth) {
    return clamp(dotSize(depth), ${SMALLEST.toFixed(2)}, guestCap) * (hasHead(depth) ? ${FIGURE} : 1.);
}
// Where guests would be too small to draw, fewer stand for all, so a distant crowd never swells.
bool isSeen(float depth, float who) {
    float size = dotSize(depth) / ${SMALLEST.toFixed(2)};
    return fract(sin(who * 53.9) * 7351.3) < size * size;
}
vec3 personLight(vec3 colour, vec3 vWorld) {
    vec3 lamp = texture2D(lampMap, ${LAMP_UV}).rgb * night * ${lampsOn('vWorld.xz')} * 1.5;
    vec3 light = ambient * .4 + sunColour * .16;
    vSkin = skin * light + (skin * .85 + .15) * lamp;
    // How upright it looks from here, and whether it is large enough to have a head.
    vFigure = vec2(viewMatrix[1][1], float(hasHead((viewMatrix * vec4(vWorld, 1.)).z)));
    return colour * light + (colour * .85 + .15) * lamp;
}`;

// In the rain some guests open umbrellas, some put on ponchos and the rest get wet.
export const PERSON_COVER = `
uniform float rain;
varying float vCover;
vec3 covered(vec3 colour, float who, inout float wide) {
    vec3 skins[${skins.length}] = vec3[${skins.length}](${skins.join()});
    skin = skins[int(fract(sin(who * 37.3) * 9173.1) * ${skins.length}.)];
    float choice = fract(sin(who * 91.7) * 4375.5), hue = fract(choice * 57.3);
    float ready = smoothstep(0., .15, rain) * (.3 + .55 * rain);
    vCover = step(choice, ready * .6);
    if (vCover > .5) {
        // All that shows of a guest under an umbrella is what they wear.
        skin = colour;
        wide *= 1.75;
        return hue < .4 ? vec3(.05, .055, .07) : hue < .55 ? vec3(.62, .05, .06)
            : hue < .7 ? vec3(.05, .13, .4) : hue < .85 ? vec3(.75, .78, .8) : vec3(.85, .6, .05);
    }
    if (choice > ready) return colour;
    wide *= 1.15;
    return hue < .6 ? vec3(.62, .7, .76) : hue < .85 ? vec3(.8, .68, .1) : vec3(.12, .3, .6);
}`;

// Seen level, the head stands over the body, and seen from above it covers the shoulders.
export const PERSON_DOT = `
varying vec3 vColour, vSkin;
varying float vCover;
varying vec2 vFigure;
float oval(vec2 at, vec2 middle, vec2 size) { return length((at - middle) / size); }
void main() {
    vec2 at = gl_PointCoord - .5;
    float up = vFigure.x;
    if (vFigure.y < .5) {
        if (length(at) > .5) discard;
        gl_FragColor = vec4(mix(vColour, vSkin, .3 * (1. - vCover)), 1.);
        return;
    }
    if (vCover > .5) {
        vec2 dome = vec2(at.x, at.y + .2 * up) / vec2(.42, mix(.42, .2, up));
        float away = length(dome);
        if (away < 1.) {
            // The eight panels of an umbrella, which slope away from its tip.
            float panel = step(.5, fract(atan(dome.y, dome.x) * .6366));
            gl_FragColor = vec4(vColour * (.78 + .3 * panel) * (1.2 - away * .5), 1.);
            return;
        }
        // What shows of the guest beneath it.
        if (oval(at, vec2(0., .16 * up), vec2(.16, .2 + .1 * up)) > 1.) discard;
        gl_FragColor = vec4(vSkin * .7, 1.);
        return;
    }
    if (oval(at, vec2(0., -.3 * up), vec2(.19)) < 1.) {
        gl_FragColor = vec4(vSkin, 1.);
        return;
    }
    if (oval(at, vec2(0., .16 * up), vec2(.28, mix(.2, .34, up))) > 1.) discard;
    gl_FragColor = vec4(vColour * (1. - .25 * at.y), 1.);
}`;
