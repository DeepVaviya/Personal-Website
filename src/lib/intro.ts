"use client";

/**
 * Tiny pub/sub that lets the intro director tell the hero & header when to
 * play, plus a skip hook (any input fast-forwards the opening).
 * Anything that subscribes after the intro has started runs immediately.
 */
let done = false;
const subs = new Set<() => void>();

export function onIntroDone(cb: () => void): () => void {
  if (done) {
    cb();
    return () => {};
  }
  subs.add(cb);
  return () => subs.delete(cb);
}

export function finishIntro() {
  if (done) return;
  done = true;
  subs.forEach((f) => f());
  subs.clear();
}

let skipFn: (() => void) | null = null;
export function registerSkip(fn: () => void) {
  skipFn = fn;
  return () => {
    if (skipFn === fn) skipFn = null;
  };
}
export function skipIntro() {
  skipFn?.();
}
