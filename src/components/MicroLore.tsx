import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ResolvedConfig } from "../config";
import { serifFamily } from "../fonts";
import { MARGIN_X } from "./TitleBlock";

const FADE = 1.3; // detik

/**
 * Teks micro-lore di kanan bawah. Muncul dan hilang sesuai timestamp di config.json,
 * dengan fade, geser halus, dan blur ringan.
 */
export const MicroLore: React.FC<{ config: ResolvedConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { accentColor, textColor } = config.style;

  return (
    <>
      {config.microLore.map((item, i) => {
        const len = item.end - item.start;
        const fade = Math.min(FADE, len / 2.2);

        const visibility = interpolate(
          t,
          [item.start, item.start + fade, item.end - fade, item.end],
          [0, 1, 1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.4, 0, 0.2, 1),
          },
        );
        if (visibility <= 0.001) return null;

        // Masuk dari bawah, keluar ke atas
        const rising = t < (item.start + item.end) / 2;
        const shift = rising ? (1 - visibility) * 14 : -(1 - visibility) * 10;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              right: MARGIN_X,
              bottom: 232,
              maxWidth: 560,
              textAlign: "right",
              fontFamily: serifFamily,
              opacity: visibility,
              transform: `translateY(${shift}px)`,
              filter: `blur(${(1 - visibility) * 6}px)`,
            }}
          >
            <div
              style={{
                marginLeft: "auto",
                marginBottom: 16,
                height: 1,
                width: 44 * visibility,
                backgroundColor: accentColor,
                opacity: 0.8,
              }}
            />
            <div
              style={{
                fontSize: 31,
                lineHeight: 1.38,
                fontStyle: "italic",
                fontWeight: 400,
                color: textColor,
                textWrap: "balance",
                textShadow: "0 2px 20px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.5)",
              }}
            >
              {item.text}
            </div>
          </div>
        );
      })}
    </>
  );
};
