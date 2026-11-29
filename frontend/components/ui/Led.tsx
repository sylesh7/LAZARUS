"use client";
import { LedMatrix, LedPanel, LedStage } from "@/components/client";

/** Characters the landing's LED font can draw. Anything else becomes a blank. */
const LED_CHARS = new Set("ABCDEIKLMNOPRSTUWX€0123456789+. ".split(""));
export const ledText = (s: string) =>
  s
    .toUpperCase()
    .split("")
    .map((c) => (LED_CHARS.has(c) ? c : " "))
    .join("");

/**
 * A number (or host letter) on the landing's LED matrix: the same LedStage (tilts toward the
 * cursor), LedPanel (status LED, mono label strip, pads) and LedMatrix the landing uses.
 */
export function LedReadout(props: {
  text: string;
  /** mono text on the panel's strip, like the landing's "LZR-LM 48×48" */
  strip?: string;
  /** one line under the panel */
  caption?: React.ReactNode;
  status?: "on" | "blink" | "off";
  tone?: "accent" | "muted";
  density?: 1 | 2 | 3;
  reflect?: boolean;
  /** fixed width in characters, so the panel does not resize as the value changes */
  width?: number;
  ariaLabel?: string;
}) {
  const text = ledText(props.width ? props.text.padStart(props.width, " ") : props.text);
  const status = props.status ?? "on";
  return (
    <div className="readout">
      <LedStage reflect={props.reflect} lean="soft">
        <LedPanel status={status} live={status === "on"} label={props.strip}>
          <LedMatrix text={text} density={props.density ?? 2} tone={props.tone ?? (status === "off" ? "muted" : "accent")} label={props.ariaLabel ?? props.text} />
        </LedPanel>
      </LedStage>
      {props.caption && <span className="caption">{props.caption}</span>}
    </div>
  );
}
