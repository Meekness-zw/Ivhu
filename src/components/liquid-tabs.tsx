"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

/**
 * A row of tabs or pills with a liquid highlight behind the active one.
 * When the active tab changes, the leading edge of the highlight races ahead,
 * the trailing edge catches up, and a small droplet follows and merges back in
 * (an SVG "goo" filter blends the shapes like liquid).
 *
 * Mark each tab with `data-liquid-key`; the one matching `activeKey` gets the highlight.
 * Style active tab text yourself (e.g. white), it sits on top of the highlight.
 */
export function LiquidTabs({
  activeKey,
  children,
  className = "",
  color = "var(--color-moss)",
}: {
  activeKey: string;
  children: ReactNode;
  className?: string;
  color?: string;
}) {
  const filterId = `goo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const track = useRef<HTMLDivElement>(null);
  const blob = useRef<HTMLSpanElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const last = useRef<{ left: number; width: number } | null>(null);
  const keyRef = useRef(activeKey);

  // Position the highlight after every render (the tabs or their sizes may have changed).
  useLayoutEffect(() => {
    // In a scrolling row, bring a newly selected tab into view.
    if (keyRef.current !== activeKey) {
      track.current
        ?.querySelector<HTMLElement>(`[data-liquid-key="${CSS.escape(activeKey)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
    keyRef.current = activeKey;
    place(track.current, blob.current, drop.current, activeKey, last);
  });

  // Keep it aligned, without animating, when the layout resizes (fonts loading, window resize).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let seen = false;
    const ro = new ResizeObserver(() => {
      if (!seen) return void (seen = true); // skip the initial callback
      place(el, blob.current, drop.current, keyRef.current, last, true);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={track} className={`relative isolate inline-flex ${className}`}>
      <svg aria-hidden className="pointer-events-none absolute size-0">
        <filter id={filterId}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ filter: `url(#${filterId})` }}>
        <span ref={blob} className="liquid-wobble absolute rounded-full opacity-0" style={{ background: color }} />
        <span ref={drop} className="liquid-drift absolute rounded-full opacity-0" style={{ background: color }} />
      </span>
      {children}
    </div>
  );
}

function place(
  track: HTMLDivElement | null,
  blob: HTMLSpanElement | null,
  drop: HTMLSpanElement | null,
  activeKey: string,
  last: { current: { left: number; width: number } | null },
  instant = false,
) {
  if (!track || !blob || !drop) return;
  const active = track.querySelector<HTMLElement>(`[data-liquid-key="${CSS.escape(activeKey)}"]`);
  if (!active) {
    blob.style.opacity = drop.style.opacity = "0";
    last.current = null;
    return;
  }

  const left = active.offsetLeft;
  const width = active.offsetWidth;
  const top = active.offsetTop;
  const height = active.offsetHeight;
  const right = track.offsetWidth - left - width;
  const prev = last.current;
  if (prev && prev.left === left && prev.width === width && !instant) return;

  const first = !prev || instant;
  const movingRight = prev ? left > prev.left : true;
  // The edge in the direction of travel leads; the other edge lags behind, so the blob stretches.
  const lead = `0.38s ${EASE}`;
  const lag = `0.62s ${EASE} 0.08s`;
  blob.style.transition = first
    ? "none"
    : `left ${movingRight ? lag : lead}, right ${movingRight ? lead : lag}, opacity 0.3s`;
  blob.style.top = `${top}px`;
  blob.style.height = `${height}px`;
  blob.style.left = `${left}px`;
  blob.style.right = `${right}px`;
  blob.style.opacity = "1";

  // The droplet trails behind the centre and merges back in.
  const size = Math.round(height * 0.72);
  drop.style.transition = first ? "none" : `left 1.05s cubic-bezier(0.5, 0, 0.25, 1) 0.1s, opacity 0.3s`;
  drop.style.width = drop.style.height = `${size}px`;
  drop.style.top = `${top + (height - size) / 2}px`;
  drop.style.left = `${left + width / 2 - size / 2}px`;
  drop.style.opacity = "1";
  // How far the resting bubble roams inside the pill (used by the idle animation in globals.css).
  drop.style.setProperty("--roam", `${Math.max(0, (width - size) / 2) * 0.7}px`);
  drop.style.setProperty("--rise", `${Math.round(height * 0.2)}px`);

  last.current = { left, width };
}
