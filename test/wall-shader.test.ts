import { ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { WALL } from '../page/scene/architecture';
import { createUniforms, litMaterial } from '../page/scene/materials';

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
