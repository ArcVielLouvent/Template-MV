import React from "react";
import { AbsoluteFill, Html5Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { resolveConfig } from "./config";
import { Background } from "./components/Background";
import { Particles } from "./components/Particles";
import { Scene } from "./components/Scene";
import { Cinema } from "./components/Cinema";
import { TitleBlock } from "./components/TitleBlock";
import { MicroLore } from "./components/MicroLore";
import { Waveform } from "./components/Waveform";
import { PhaseTimeline } from "./components/PhaseTimeline";
import "./fonts";

export type MusicVideoProps = {
  /** Durasi video (detik) */
  durationInSeconds: number;
  /** Durasi asli file audio (detik) */
  audioDurationInSeconds: number;
};

export const MusicVideo: React.FC<MusicVideoProps> = ({ durationInSeconds, audioDurationInSeconds }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const config = resolveConfig(durationInSeconds);

  const { fadeInSeconds, fadeOutSeconds } = config.video;
  const gain = config.audio?.volume ?? 1;

  // Fade dari/ke hitam untuk gambar
  const blackout = interpolate(
    frame,
    [0, fadeInSeconds * fps, durationInFrames - fadeOutSeconds * fps, durationInFrames],
    [1, 0, 0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // Fade audio dengan kurva yang sama
  const volume = (f: number) =>
    gain *
    interpolate(
      f,
      [0, fadeInSeconds * fps, durationInFrames - fadeOutSeconds * fps, durationInFrames],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {config.scene ? (
        <>
          <Scene config={config} />
          <Cinema config={config} />
        </>
      ) : (
        <>
          <Background config={config} />
          <Particles config={config} />
        </>
      )}
      <MicroLore config={config} />
      <TitleBlock config={config} />
      <Waveform config={config} audioDurationInSeconds={audioDurationInSeconds} />
      <PhaseTimeline config={config} />

      <AbsoluteFill style={{ backgroundColor: "#000", opacity: blackout, pointerEvents: "none" }} />

      <Html5Audio src={staticFile(config.assets.audio)} volume={volume} />
    </AbsoluteFill>
  );
};
