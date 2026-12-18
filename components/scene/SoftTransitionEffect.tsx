"use client";

import { forwardRef, useMemo } from "react";
import { Effect } from "postprocessing";
import { Uniform } from "three";

const softTransitionFragmentShader = /* glsl */ `
  uniform float uBlur;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    if (uBlur <= 0.002) {
      outputColor = inputColor;
      return;
    }

    float radial = length(uv - vec2(0.5)) * 1.4142;
    float radius = clamp(uBlur, 0.0, 1.0) * (0.0025 + radial * 0.0075);

    vec4 acc = inputColor;
    // Isotropic 8-tap optical blur (no RGB channel split, no pixelation)
    acc += texture2D(inputBuffer, clamp(uv + vec2( 1.0,  0.0) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2(-1.0,  0.0) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2( 0.0,  1.0) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2( 0.0, -1.0) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2( 0.707,  0.707) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2(-0.707,  0.707) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2( 0.707, -0.707) * radius, 0.0, 1.0));
    acc += texture2D(inputBuffer, clamp(uv + vec2(-0.707, -0.707) * radius, 0.0, 1.0));

    outputColor = acc / 9.0;
  }
`;

export class SoftTransitionEffectImpl extends Effect {
  constructor() {
    super("SoftTransitionEffect", softTransitionFragmentShader, {
      uniforms: new Map<string, Uniform<number>>([["uBlur", new Uniform(0)]]),
    });
  }
}

export const SoftTransition = forwardRef<SoftTransitionEffectImpl>(
  function SoftTransition(_props, ref) {
    const effect = useMemo(() => new SoftTransitionEffectImpl(), []);
    return <primitive ref={ref} object={effect} dispose={null} />;
  }
);
