import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";
import { useSceneSettings } from "./Scene";

/** Letterbox sinematik, vinyet lembut, dan grain film halus (digambar setengah resolusi lalu diperbesar agar butirnya terasa seperti film). */
export const Cinema: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const s = useSceneSettings(config);
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // Grain berganti 12 kali per detik agar tidak terlihat seperti noise video.
  const seed = Math.floor(frame / 2.5) % 97;
  const gw = Math.round(width / 2);
  const gh = Math.round(height / 2);

  return (
    <>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 85% 80% at 50% 48%, rgba(0,0,0,0) 55%, rgba(2,6,6,0.5) 100%)",
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: s.grain * 6 }}>
        <svg width={width} height={height} viewBox={`0 0 ${gw} ${gh}`} preserveAspectRatio="none" style={{ display: "block" }}>
          <filter id="grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={gw} height={gh} filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: s.letterboxTop, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: s.letterboxBottom, background: "#000" }} />
    </>
  );
};
