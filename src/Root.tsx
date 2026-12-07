import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { MusicVideo, MusicVideoProps } from "./MusicVideo";
import { rawConfig, resolveConfig } from "./config";

const { fps, width, height } = rawConfig.video;

/**
 * Durasi video = durasi file audio (kecuali "video.durationInSeconds" diisi di config.json).
 * Config divalidasi di sini sehingga kesalahan timestamp muncul sebelum render dimulai.
 */
const calculateMetadata: CalculateMetadataFunction<MusicVideoProps> = async () => {
  const audioDurationInSeconds = await getAudioDurationInSeconds(staticFile(rawConfig.assets.audio));
  const override = rawConfig.video.durationInSeconds;
  const durationInSeconds = typeof override === "number" && override > 0 ? override : audioDurationInSeconds;

  const resolved = resolveConfig(durationInSeconds);
  resolved.warnings.forEach((w) => console.warn(`[config.json] ${w}`));

  return {
    durationInFrames: Math.max(1, Math.ceil(durationInSeconds * fps)),
    props: { durationInSeconds, audioDurationInSeconds },
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MusicVideo"
    component={MusicVideo}
    width={width}
    height={height}
    fps={fps}
    durationInFrames={fps * 60}
    defaultProps={{ durationInSeconds: 60, audioDurationInSeconds: 60 }}
    calculateMetadata={calculateMetadata}
  />
);
