import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";
import motes from "../../public/scene/motes.json";

type Mote = { x: number; y: number; z: number; r: number; a: number; ph: number; sp: number; ax: number; ay: number };


export type SceneSettings = NonNullable<ResolvedConfig["scene"]>;

export const sceneDefaults = {
  dir: "scene",
  letterboxTop: 96,
  letterboxBottom: 124,
  offsetY: -52,
  swayX: 0,
  swayY: 0,
  pushIn: 0.05,
  fogOpacity: 0.65,
  dustOpacity: 1,
  rippleStrength: 14,
  grain: 0.08,
};

export const useSceneSettings = (config: ResolvedConfig) => ({ ...sceneDefaults, ...(config.scene ?? {}) });

/** Gerak kamera yang sama dipakai semua layer supaya konsisten. */
const useCamera = (config: ResolvedConfig) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width } = useVideoConfig();
  const s = useSceneSettings(config);
  const t = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  // Ayunan sangat lambat dengan periode berbeda di tiap sumbu, tidak pernah berulang terasa.
  const sx = Math.sin((2 * Math.PI * t) / 22) * s.swayX;
  const sy = Math.sin((2 * Math.PI * t) / 31 + 0.8) * s.swayY;
  return { t, progress, sx, sy, s, width, fps };
};

const layerStyle = (f: number, cam: ReturnType<typeof useCamera>): React.CSSProperties => {
  const scale = 1.07 + cam.s.pushIn * cam.progress * (0.35 + 0.65 * f);
  return {
    position: "absolute",
    inset: 0,
    transform: `translate3d(${(-cam.sx * f).toFixed(2)}px, ${(cam.s.offsetY - cam.sy * f).toFixed(2)}px, 0) scale(${scale.toFixed(5)})`,
    transformOrigin: "50% 50%",
    willChange: "transform",
  };
};

const imgStyle: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", display: "block" };

const Dust: React.FC<{ cam: ReturnType<typeof useCamera>; W: number; H: number }> = ({ cam, W, H }) => {
  const { t, s } = cam;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      {(motes as Mote[]).filter((_, i) => i % 5 !== 0).map((m, i) => {
        const f = 0.25 + 0.75 * m.z;
        const scale = 1.07 + s.pushIn * cam.progress * (0.35 + 0.65 * f);
        // posisi dalam ruang layer, lalu transformasi kamera yang sama dengan layer
        const lx = m.x * W + Math.sin(t * 0.32 * m.sp + m.ph) * m.ax + Math.sin(t * 0.11 + m.ph * 2) * 6;
        const ly = m.y * H + Math.cos(t * 0.27 * m.sp + m.ph * 1.3) * m.ay - t * 0.0;
        const x = (lx - W / 2) * scale + W / 2 - cam.sx * f;
        const y = (ly - H / 2) * scale + H / 2 + s.offsetY - cam.sy * f;
        const tw = 0.5 + 0.5 * Math.sin(t * 0.9 * m.sp + m.ph * 3);
        const o = Math.min(1, m.a * 1.5 * (0.4 + 0.6 * tw) * s.dustOpacity);
        const r = m.r * 0.85 * (0.9 + 0.3 * m.z) * scale;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={r * 2.4} fill="#fff1d2" opacity={o * 0.12} />
            <circle cx={x} cy={y} r={r} fill="#fff6e2" opacity={o} />
          </g>
        );
      })}
      </svg>
    </AbsoluteFill>
  );
};

const FogBand: React.FC<{
  tex: string;
  speed: number;
  top: number;
  height: number;
  opacity: number;
  tint: string;
  f: number;
  cam: ReturnType<typeof useCamera>;
  size: number;
  from?: number;
}> = ({ tex, speed, top, height, opacity, tint, f, cam, size, from = 0 }) => {
  const url = `url(${staticFile(`${cam.s.dir}/${tex}`)})`;
  const x = from + cam.t * speed;
  const breathe = 0.78 + 0.22 * Math.sin((2 * Math.PI * cam.t) / 19 + from);
  return (
    <div style={layerStyle(f, cam)}>
      <div
        style={{
          position: "absolute",
          left: -200,
          right: -200,
          top,
          height,
          background: tint,
          opacity: opacity * breathe,
          WebkitMaskImage: url,
          maskImage: url,
          WebkitMaskRepeat: "repeat-x",
          maskRepeat: "repeat-x",
          WebkitMaskSize: `${size}px 100%`,
          maskSize: `${size}px 100%`,
          WebkitMaskPosition: `${x}px 0`,
          maskPosition: `${x}px 0`,
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
};

export const Scene: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const cam = useCamera(config);
  const { width, height } = useVideoConfig();
  const { s, t } = cam;
  const d = s.dir;
  const src = (n: string) => staticFile(`${d}/${n}`);

  // Riak air: frekuensi noise "bernapas" pelan, tersapu dalam arah horizontal.
  const bfx = 0.011 + 0.003 * Math.sin(t * 1.1);
  const bfy = 0.07 + 0.018 * Math.sin(t * 1.6 + 1.2);
  const scaleD = s.rippleStrength * (0.75 + 0.25 * Math.sin(t * 2.1));
  const maskUrl = `url(${src("water_mask.png")})`;

  const base: React.CSSProperties = {
    position: "absolute",
    inset: 0,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#050807" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id="ripple" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={`${bfx} ${bfy}`} numOctaves={2} seed={4} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={scaleD} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div style={layerStyle(0.5, cam)}>
        <div style={base}>
          <Img src={src("cover.jpg")} style={imgStyle} />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            WebkitMaskImage: maskUrl,
            maskImage: maskUrl,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
          }}
        >
          <div style={{ ...base, filter: "url(#ripple)" }}>
            <Img src={src("cover.jpg")} style={imgStyle} />
          </div>
        </div>
      </div>

      <FogBand tex="fog_a.png" speed={22} top={150} height={420} opacity={s.fogOpacity * 0.55} tint="#c9e0d8" f={0.1} cam={cam} size={2300} from={1200} />
      <FogBand tex="fog_a.png" speed={30} top={330} height={420} opacity={s.fogOpacity * 0.9} tint="#b9d4cc" f={0.15} cam={cam} size={2300} />
      <FogBand tex="fog_b.png" speed={-42} top={470} height={400} opacity={s.fogOpacity} tint="#c6dcd4" f={0.4} cam={cam} size={2000} from={400} />
      <Dust cam={cam} W={width} H={height} />
      {/* kabut rendah di atas genangan */}
      <FogBand tex="fog_a.png" speed={-58} top={720} height={300} opacity={s.fogOpacity * 0.7} tint="#cfe2da" f={1} cam={cam} size={2600} from={900} />
    </AbsoluteFill>
  );
};
