import React, { useLayoutEffect } from "react";
import { staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { createSmoothSvgPath, useWindowedAudioData, visualizeAudioWaveform } from "@remotion/media-utils";
import type { ResolvedConfig } from "../config";
import { MARGIN_X } from "./TitleBlock";

const HEIGHT = 56;
const SAMPLES = 220;

/**
 * Waveform tipis dan minimalis, sinkron dengan frame audio saat ini.
 * Memakai windowed audio data supaya file audio panjang (10+ menit) tidak dimuat sekaligus.
 */
export const Waveform: React.FC<{ config: ResolvedConfig; audioDurationInSeconds: number }> = ({
  config,
  audioDurationInSeconds,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const { accentColor, waveformOpacity } = config.style;

  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src: staticFile(config.assets.audio),
    frame,
    fps,
    windowInSeconds: 30,
  });

  // Tahan render sampai data audio untuk frame ini benar-benar termuat dan mencakup waktu saat ini.
  // Tanpa ini, frame yang diambil terlalu cepat akan menampilkan garis datar.
  const { delayRender, continueRender } = useDelayRender();
  const time = Math.min(frame / fps, Math.max(0, audioDurationInSeconds - 0.05));
  const covered =
    audioData !== null &&
    time >= dataOffsetInSeconds - 0.25 &&
    time <= dataOffsetInSeconds + audioData.durationInSeconds + 0.25;

  useLayoutEffect(() => {
    if (covered) return;
    const handle = delayRender(`Waveform: menunggu data audio untuk detik ${time.toFixed(2)}`, {
      timeoutInMilliseconds: 120000,
    });
    return () => continueRender(handle);
  }, [covered, time, delayRender, continueRender]);

  const w = width - MARGIN_X * 2;

  let path = `M 0 ${HEIGHT / 2} L ${w} ${HEIGHT / 2}`;
  if (audioData && covered) {
    const wave = visualizeAudioWaveform({
      fps,
      frame,
      audioData,
      numberOfSamples: SAMPLES,
      windowInSeconds: 0.9,
      dataOffsetInSeconds,
    });

    // Amplitudo diperkuat sedikit, lalu dibatasi dengan tanh agar puncak tidak terpotong.
    const points = wave.map((v, i) => ({
      x: (i / (SAMPLES - 1)) * w,
      y: HEIGHT / 2 - Math.tanh(v * 2.4) * (HEIGHT / 2 - 3),
    }));
    path = createSmoothSvgPath({ points });
  }

  return (
    <div style={{ position: "absolute", left: MARGIN_X, right: MARGIN_X, bottom: 112, height: HEIGHT }}>
      <svg width={w} height={HEIGHT} viewBox={`0 0 ${w} ${HEIGHT}`} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="wf-fade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="12%" stopColor="#fff" stopOpacity="1" />
            <stop offset="88%" stopColor="#fff" stopOpacity="1" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="wf-mask" maskUnits="userSpaceOnUse" x="0" y="-10" width={w} height={HEIGHT + 20}>
            <rect x="0" y="-10" width={w} height={HEIGHT + 20} fill="url(#wf-fade)" />
          </mask>
        </defs>

        <g mask="url(#wf-mask)">
          {/* Garis tengah sangat tipis sebagai jangkar visual */}
          <line
            x1="0"
            x2={w}
            y1={HEIGHT / 2}
            y2={HEIGHT / 2}
            stroke={accentColor}
            strokeOpacity={0.14}
            strokeWidth={1}
          />
          <path
            d={path}
            fill="none"
            stroke={accentColor}
            strokeOpacity={waveformOpacity}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
};
