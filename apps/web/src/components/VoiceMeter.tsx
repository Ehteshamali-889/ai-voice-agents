"use client";
import { createAudioAnalyser, type LocalAudioTrack, type RemoteAudioTrack } from "livekit-client";
import { useEffect, useRef } from "react";

const BARS = 32;
/** Volume (0..1) above which we treat the microphone as picking up speech. */
const VOICE = 0.06;

interface Props {
  track: LocalAudioTrack | RemoteAudioTrack | null;
  source: "you" | "agent" | "off";
  onVoice?(heard: boolean): void;
}

/** Live bars drawn from the real audio, so callers can see they are being heard. */
export function VoiceMeter({ track, source, onVoice }: Props) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const nodes = bars.current;
    if (!track || source === "off") return;
    let frame = 0;
    let lastVoice = 0;
    let heard = false;
    let meter: ReturnType<typeof createAudioAnalyser>;
    try {
      meter = createAudioAnalyser(track, { fftSize: 128, smoothingTimeConstant: 0.6 });
    } catch {
      return; // no Web Audio: the bars stay flat, the call still works
    }
    const data = new Uint8Array(meter.analyser.frequencyBinCount);
    const draw = () => {
      meter.analyser.getByteFrequencyData(data);
      nodes.forEach((node, i) => {
        // Speech sits in the low bins: mirror them around the middle of the meter.
        const bin = Math.abs(i - (BARS - 1) / 2) | 0;
        node?.style.setProperty("--level", String((data[bin + 1] ?? 0) / 255));
      });
      if (onVoice) {
        const now = performance.now();
        if (meter.calculateVolume() > VOICE) lastVoice = now;
        const speaking = lastVoice > 0 && now - lastVoice < 400;
        if (speaking !== heard) onVoice((heard = speaking));
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      void meter.cleanup();
      nodes.forEach((node) => node?.style.setProperty("--level", "0"));
      onVoice?.(false);
    };
  }, [track, source, onVoice]);

  return (
    <div className={`meter ${source}`} aria-hidden="true">
      {Array.from({ length: BARS }, (_, i) => (
        <span key={i} ref={(node) => void (bars.current[i] = node)} />
      ))}
    </div>
  );
}
