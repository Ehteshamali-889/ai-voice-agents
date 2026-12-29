"use client";
import { createAudioAnalyser, type LocalAudioTrack, type RemoteAudioTrack } from "livekit-client";
import { useEffect, useRef } from "react";
import { createVoiceGate } from "@/lib/voice-gate";

const BARS = 32;
/** Frequencies that carry speech. Fan and mains hum sit mostly below this. */
const SPEECH_HZ = [250, 3800] as const;

interface Props {
  track: LocalAudioTrack | RemoteAudioTrack | null;
  source: "you" | "agent" | "off";
  onVoice?(heard: boolean): void;
}

/** Live bars drawn from the real audio. They stay flat unless somebody is speaking. */
export function VoiceMeter({ track, source, onVoice }: Props) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const nodes = bars.current;
    if (!track || source === "off") return;
    let frame = 0;
    let heard = false;
    let meter: ReturnType<typeof createAudioAnalyser>;
    try {
      meter = createAudioAnalyser(track, { fftSize: 1024, smoothingTimeConstant: 0.5 });
    } catch {
      return; // no Web Audio: the bars stay flat, the call still works
    }
    const data = new Uint8Array(meter.analyser.frequencyBinCount);
    const hzPerBin = meter.analyser.context.sampleRate / meter.analyser.fftSize;
    const [first, last] = SPEECH_HZ.map((hz) => Math.round(hz / hzPerBin)) as [number, number];
    const perBar = Math.max(1, Math.floor((last - first) / (BARS / 2)));
    const gate = createVoiceGate();
    const draw = () => {
      meter.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let bin = first; bin < last; bin++) sum += data[bin] ?? 0;
      const speaking = gate(sum / ((last - first) * 255), performance.now());
      nodes.forEach((node, i) => {
        // Low speech frequencies in the middle, higher ones towards the edges.
        const step = Math.abs(i - (BARS - 1) / 2) | 0;
        const level = speaking ? (data[first + step * perBar] ?? 0) / 255 : 0;
        node?.style.setProperty("--level", String(level));
      });
      if (speaking !== heard) {
        heard = speaking;
        onVoice?.(speaking);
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
