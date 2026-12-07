import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";

type Particle = {
  x0: number;
  y0: number;
  radius: number;
  riseSpeed: number; // px per detik
  swayAmp: number;
  swayFreq: number; // Hz
  phase: number;
  twinkleFreq: number; // Hz
  baseOpacity: number;
  warm: boolean;
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Partikel debu cahaya transparan. Deterministik (random berbasis seed) sehingga
 * setiap frame identik di setiap render, dan bergerak naik dengan pola loop mulus.
 */
export const Particles: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const { particleCount, particleOpacity, accentColor } = config.style;

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: particleCount }, (_, i) => {
        const depth = random(`depth-${i}`); // 0 jauh, 1 dekat
        return {
          x0: random(`x-${i}`) * width,
          y0: random(`y-${i}`) * height,
          radius: 1.1 + depth * depth * 4.2,
          riseSpeed: 5 + depth * 20,
          swayAmp: 8 + random(`sa-${i}`) * 34,
          swayFreq: 0.05 + random(`sf-${i}`) * 0.12,
          phase: random(`ph-${i}`) * Math.PI * 2,
          twinkleFreq: 0.15 + random(`tf-${i}`) * 0.45,
          baseOpacity: 0.22 + random(`bo-${i}`) * 0.6,
          warm: random(`w-${i}`) > 0.35,
        };
      }),
    [particleCount, width, height],
  );

  const edge = height * 0.12;

  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id="dust-warm">
            <stop offset="0%" stopColor="#fff6dc" stopOpacity="1" />
            <stop offset="35%" stopColor={accentColor} stopOpacity="0.55" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dust-cool">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="40%" stopColor="#dfe8ff" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#dfe8ff" stopOpacity="0" />
          </radialGradient>
          <filter id="dust-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>

        {particles.map((p, i) => {
          const y = mod(p.y0 - p.riseSpeed * t, height);
          const x = p.x0 + Math.sin(t * p.swayFreq * Math.PI * 2 + p.phase) * p.swayAmp;

          // Memudar di tepi atas/bawah agar lompatan loop tidak terlihat
          const edgeFade = Math.min(1, y / edge, (height - y) / edge);
          const twinkle = 0.65 + 0.35 * Math.sin(t * p.twinkleFreq * Math.PI * 2 + p.phase * 1.7);
          const opacity = Math.max(0, p.baseOpacity * twinkle * edgeFade * particleOpacity);

          const glow = p.radius * 5;
          const soft = p.radius > 3.4;

          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={glow}
              fill={p.warm ? "url(#dust-warm)" : "url(#dust-cool)"}
              opacity={opacity}
              filter={soft ? "url(#dust-soft)" : undefined}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
