"use client";

import { useEffect } from "react";

const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

/**
 * Fades elements with a `data-reveal` attribute up into view as they scroll in.
 * Optional stagger: style={{ "--reveal-delay": "120ms" }} (see lib/reveal.ts).
 *
 * The fade runs through the Web Animations API instead of toggling attributes or classes,
 * so it never changes markup React owns — content that hydrates later (streamed sections)
 * can't hit a hydration mismatch.
 */
export function ScrollReveal() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new WeakSet<Element>();

    const show = (el: Element) => {
      const delay = parseFloat(getComputedStyle(el).getPropertyValue("--reveal-delay")) || 0;
      el.animate(
        [
          { opacity: 0, transform: "translateY(28px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: reduceMotion ? 0 : 1000, delay: reduceMotion ? 0 : delay, easing: EASE, fill: "forwards" },
      );
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const watch = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    };
    const scan = (root: ParentNode) => root.querySelectorAll("[data-reveal]").forEach(watch);
    scan(document);

    // Pick up elements added later (route changes, tab switches, streamed content).
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (n instanceof Element) {
            if (n.matches("[data-reveal]")) watch(n);
            scan(n);
          }
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
