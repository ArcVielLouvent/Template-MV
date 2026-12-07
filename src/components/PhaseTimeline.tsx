import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";
import { serifFamily } from "../fonts";
import { MARGIN_X } from "./TitleBlock";

const GAP = 8;

/**
 * Phase Timeline: bar tipis di bawah layar. Lebar tiap segmen proporsional dengan durasi fase,
 * fase aktif disorot (label terang, bar menebal), dan progres mengisi segmen secara kontinu.
 */
export const PhaseTimeline: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { fps, width, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const { accentColor, textColor } = config.style;
  const { phases, durationInSeconds } = config;

  const fadeIn = interpolate(frame, [fps * 1.2, fps * 2.8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - config.video.fadeOutSeconds * fps, durationInFrames - fps],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const totalWidth = width - MARGIN_X * 2;
  const usable = totalWidth - GAP * (phases.length - 1);

  // Posisi playhead (px dari kiri container), dihitung dari segmen aktif.
  let headX = 0;
  let cursor = 0;

  const segments = phases.map((phase, i) => {
    const span = phase.end - phase.start;
    const segW = (span / durationInSeconds) * usable;
    const progress = Math.min(1, Math.max(0, (t - phase.start) / span));

    // Sorotan halus: naik ~0,5 dtk sebelum masuk fase, turun ~0,5 dtk setelah keluar
    const emphasis = interpolate(
      t,
      [phase.start - 0.2, phase.start + 0.5, phase.end - 0.5, phase.end + 0.2],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
    const passed = t >= phase.end;
    const active = t >= phase.start && t < phase.end;

    if (active) headX = cursor + segW * progress;
    if (!active && t >= phase.end && i === phases.length - 1) headX = cursor + segW;

    const left = cursor;
    cursor += segW + GAP;

    return { phase, i, segW, left, progress, emphasis, passed, active };
  });

  const activeIndex = segments.findIndex((s) => s.active);

  // Perkiraan lebar label (nomor + nama, huruf kapital berspasi). Label yang tidak muat di segmennya
  // disembunyikan; khusus fase aktif, labelnya tetap tampil dan menggeser label tetangga yang bertabrakan.
  const LABEL_PAD = 40;
  const CHAR_W = 15.5;
  const labels = segments.map((s) => {
    const need = LABEL_PAD + s.phase.name.length * CHAR_W;
    const fits = need <= s.segW;
    const boxLeft = Math.max(0, Math.min(s.left, totalWidth - need));
    return { ...s, need, fits, boxLeft };
  });
  const activeLabel = activeIndex >= 0 ? labels[activeIndex] : null;

  return (
    <div
      style={{
        position: "absolute",
        left: MARGIN_X,
        width: totalWidth,
        bottom: 46,
        opacity: fadeIn * fadeOut,
        fontFamily: serifFamily,
      }}
    >
      {/* Label fase */}
      <div style={{ position: "relative", height: 26, marginBottom: 10 }}>
        {labels.map(({ phase, i, left, boxLeft, need, fits, emphasis, passed }) => {
          const overflowing = !fits;
          const base = (passed ? 0.5 : 0.4) + (1 - (passed ? 0.5 : 0.4)) * emphasis;

          // Label yang tidak muat hanya muncul saat fasenya aktif.
          let opacity = overflowing ? emphasis : base;

          // Label tetangga memudar bila bertabrakan dengan label aktif yang meluap.
          if (activeLabel && activeLabel.i !== i && !activeLabel.fits) {
            const overlaps = left < activeLabel.boxLeft + activeLabel.need + 24 && left + need > activeLabel.boxLeft - 24;
            if (overlaps) opacity *= 1 - activeLabel.emphasis;
          }
          if (opacity <= 0.01) return null;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: overflowing ? boxLeft : left,
                top: 0,
                whiteSpace: "nowrap",
                fontSize: 17,
                fontWeight: 500,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: emphasis > 0.5 ? accentColor : textColor,
                opacity,
                textShadow: "0 1px 8px rgba(0,0,0,0.7)",
              }}
            >
              <span style={{ opacity: 0.7, marginRight: 10 }}>{String(i + 1).padStart(2, "0")}</span>
              {phase.name}
            </div>
          );
        })}
      </div>

      {/* Bar */}
      <div style={{ position: "relative", height: 8 }}>
        {segments.map(({ i, segW, left, progress, emphasis, passed }) => {
          const h = 2 + emphasis * 2.5;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left,
                width: segW,
                top: (8 - h) / 2,
                height: h,
                borderRadius: h,
                backgroundColor: "rgba(255,255,255,0.18)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progress * 100}%`,
                  borderRadius: h,
                  backgroundColor: accentColor,
                  opacity: passed ? 0.55 : 0.55 + 0.45 * emphasis,
                }}
              />
            </div>
          );
        })}

        {/* Playhead */}
        {activeIndex >= 0 || t >= phases[phases.length - 1].end ? (
          <div
            style={{
              position: "absolute",
              left: headX - 5,
              top: -1,
              width: 10,
              height: 10,
              borderRadius: 10,
              backgroundColor: "#fff8e6",
              boxShadow: `0 0 12px 3px ${accentColor}aa`,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
