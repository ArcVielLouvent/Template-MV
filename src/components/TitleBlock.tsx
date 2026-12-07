import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";
import { serifFamily } from "../fonts";

export const MARGIN_X = 96;

/**
 * Judul (serif) dan subjudul/label di kiri bawah. Masuk perlahan, tetap diam,
 * lalu hilang bersama fade-out akhir video.
 */
export const TitleBlock: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { accentColor, textColor } = config.style;

  const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
  const enter = (delaySec: number, lenSec = 1.8) =>
    interpolate(frame, [delaySec * fps, (delaySec + lenSec) * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOut,
    });

  const exit = interpolate(
    frame,
    [durationInFrames - config.video.fadeOutSeconds * fps, durationInFrames - fps],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const label = enter(1.0);
  const title = enter(1.4);
  const rule = enter(1.9, 1.6);

  // Judul panjang diperkecil otomatis agar tidak menabrak sisi kanan.
  const len = config.title.length;
  const fontSize = Math.max(58, Math.min(100, 100 - Math.max(0, len - 22) * 1.7));

  return (
    <div
      style={{
        position: "absolute",
        left: MARGIN_X,
        bottom: 214,
        maxWidth: 1060,
        color: config.style.textColor,
        fontFamily: serifFamily,
        opacity: exit,
      }}
    >
      {config.subtitle ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginBottom: 20,
            opacity: label,
            transform: `translateY(${(1 - label) * 10}px)`,
            color: accentColor,
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "0.38em",
            textTransform: "uppercase",
            whiteSpace: "pre",
          }}
        >
          <span
            style={{
              display: "inline-block",
              height: 1,
              width: 56 * label,
              backgroundColor: accentColor,
              opacity: 0.85,
            }}
          />
          <span>{config.subtitle}</span>
        </div>
      ) : null}

      <div
        style={{
          fontSize,
          lineHeight: 1.02,
          fontWeight: 500,
          letterSpacing: "0.005em",
          color: textColor,
          opacity: title,
          transform: `translateY(${(1 - title) * 22}px)`,
          filter: `blur(${(1 - title) * 8}px)`,
          textShadow: "0 2px 28px rgba(0,0,0,0.65), 0 0 2px rgba(0,0,0,0.4)",
          textWrap: "balance",
        }}
      >
        {config.title}
      </div>

      <div
        style={{
          marginTop: 26,
          height: 1,
          width: 120 * rule,
          background: `linear-gradient(to right, ${accentColor}, rgba(0,0,0,0))`,
        }}
      />
    </div>
  );
};
