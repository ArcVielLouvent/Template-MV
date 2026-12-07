import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";

/**
 * Gambar cover dengan zoom-in sangat halus (default 100% -> 106%) selama seluruh video,
 * ditambah vignette dan gradasi bawah supaya teks tetap terbaca.
 */
export const Background: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { zoomFrom, zoomTo, darkness } = config.style;

  const scale = interpolate(frame, [0, durationInFrames], [zoomFrom, zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#050505", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "50% 50%",
          willChange: "transform",
        }}
      >
        <Img
          src={staticFile(config.assets.cover)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {/* Peredam umum */}
      <AbsoluteFill style={{ backgroundColor: `rgba(4, 4, 8, ${darkness * 0.35})` }} />

      {/* Vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 80% 75% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      {/* Gradasi bawah untuk judul, waveform, dan timeline */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to top, rgba(3,3,6,${0.55 + darkness}) 0%, rgba(3,3,6,${
            0.25 + darkness * 0.5
          }) 28%, rgba(3,3,6,0) 58%)`,
        }}
      />
    </AbsoluteFill>
  );
};
