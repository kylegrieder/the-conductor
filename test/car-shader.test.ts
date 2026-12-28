import { ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { expect, it } from 'vitest';

import { createUniforms, litMaterial } from '../page/scene/materials';

it('draws a vehicle at one size from every distance', () => {
    const { vertexShader, fragmentShader } = ShaderLib.lambert;
    const shader = { uniforms: {}, vertexShader, fragmentShader };
    litMaterial(createUniforms(), { surface: 'car' }).onBeforeCompile(
        shader as WebGLProgramParametersWithUniforms,
        {} as WebGLRenderer,
    );
    expect(shader.vertexShader).toContain('vWall = wall');
    expect(shader.vertexShader).not.toMatch(/transformed\s*\*=/);
});
