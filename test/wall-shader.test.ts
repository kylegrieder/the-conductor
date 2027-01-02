import { ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { WALL } from '../page/scene/architecture';
import { createUniforms, litMaterial } from '../page/scene/materials';

describe('the fine look of leaves', () => {
    it('cuts nothing away, as phones would pay for that even while it is off', () => {
        const { vertexShader, fragmentShader } = ShaderLib.lambert;
        const shader = { uniforms: {}, vertexShader, fragmentShader };
        litMaterial(createUniforms(), { surface: 'leaf' }).onBeforeCompile(
            shader as WebGLProgramParametersWithUniforms,
            {} as WebGLRenderer,
        );
        expect(shader.fragmentShader).toContain('fine * ');
        expect(shader.fragmentShader).not.toContain('discard');
    });
});

describe('the walls after dark', () => {
    it('glow in the colour of their tubes where they are neon', () => {
        const { vertexShader, fragmentShader } = ShaderLib.lambert;
        const shader = { uniforms: {}, vertexShader, fragmentShader };
        litMaterial(createUniforms(), { surface: 'wall' }).onBeforeCompile(
            shader as WebGLProgramParametersWithUniforms,
            {} as WebGLRenderer,
        );
        for (const pattern of [WALL.neon, WALL.panels])
            expect(shader.fragmentShader).toContain(`if (pattern == ${pattern}) {`);
        const [, neon = ''] = shader.fragmentShader.split(`if (pattern == ${WALL.neon}) {`);
        expect(neon.split('}')[0]).toMatch(/totalEmissiveRadiance \+= diffuseColor\.rgb \* night/);
    });
});
