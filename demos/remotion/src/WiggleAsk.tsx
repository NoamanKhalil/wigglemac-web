import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
// Wiggle's real interface, redrawn: the same look and scenes the HyperFrames film uses.
import css from "../../ui/wiggle-ui.css";
import "../../ui/wiggle-films.js";

type Film = { duration: number; build: (root: HTMLElement) => (seconds: number) => void };
const film = (globalThis as unknown as { WiggleFilms: { ask: Film } }).WiggleFilms.ask;

export const FPS = 30;
export const DURATION = Math.round(film.duration * FPS);

/** Ask out loud, then replay a workflow. It does not send, listen, or click anything. */
export const WiggleAsk: React.FC = () => {
  const frame = useCurrentFrame();
  const host = useRef<HTMLDivElement>(null);
  const render = useRef<((seconds: number) => void) | null>(null);

  useLayoutEffect(() => {
    const root = host.current;
    if (!root) return;
    render.current = film.build(root);
    return () => {
      render.current = null;
      root.innerHTML = "";
    };
  }, []);

  useLayoutEffect(() => {
    render.current?.(frame / FPS);
  }, [frame]);

  return (
    <AbsoluteFill style={{ background: "#14121A" }}>
      <style>{css}</style>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
    </AbsoluteFill>
  );
};
