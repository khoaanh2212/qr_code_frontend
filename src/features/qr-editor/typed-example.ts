"use client";

import { useEffect, useMemo, useState } from "react";

const HOLD_MS = 1500;
const DELETE_MS = 50;
const PAUSE_MS = 450;
const TYPE_MS = 100;

/**
 * One loop of typed examples, as [text shown, ms before the next], after qr-code-generator.com's
 * website field: the start all examples share stays, each example's own end is deleted a letter at
 * a time, a short pause, then the next one is typed and held. The last frame leads back to the first.
 */
export function typewriterFrames(examples: readonly string[]): [string, number][] {
  if (examples.length < 2) return examples.length ? [[examples[0], HOLD_MS]] : [];
  let prefix = examples[0];
  for (const e of examples) while (!e.startsWith(prefix)) prefix = prefix.slice(0, -1);
  const frames: [string, number][] = [];
  examples.forEach((current, i) => {
    const next = examples[(i + 1) % examples.length];
    frames.push([current, HOLD_MS]);
    for (let n = current.length - 1; n > prefix.length; n--) frames.push([current.slice(0, n), DELETE_MS]);
    // The emptied start waits a moment, unless it is itself an example (held above or next).
    if (current !== prefix && next !== prefix) frames.push([prefix, PAUSE_MS]);
    for (let n = prefix.length + 1; n < next.length; n++) frames.push([next.slice(0, n), TYPE_MS]);
  });
  return frames;
}

/**
 * The examples typed one after another (`typewriterFrames`) while `active` (the field is empty);
 * back to the first when it stops. It holds the first example while the field `fieldId` has focus (WCAG 2.2.2:
 * no moving text where someone is typing) and under prefers-reduced-motion.
 */
export function useTypedExample(examples: readonly string[], active: boolean, fieldId: string): string {
  const frames = useMemo(() => typewriterFrames(examples), [examples]);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active || frames.length < 2) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    let id = 0;
    const wait = () => {
      id = window.setTimeout(() => {
        // With focus it holds the first whole example: never a half-typed one to read out.
        n = document.activeElement?.id === fieldId ? 0 : (n + 1) % frames.length;
        setI(n);
        wait();
      }, frames[n][1]);
    };
    wait();
    return () => {
      window.clearTimeout(id);
      setI(0);
    };
  }, [active, frames, fieldId]);
  return frames[i]?.[0] ?? examples[0] ?? "";
}
