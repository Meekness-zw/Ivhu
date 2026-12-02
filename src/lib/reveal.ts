import type { CSSProperties } from "react";

/**
 * Props for a staggered scroll-reveal (handled by <ScrollReveal />).
 * Usage: <div {...reveal(i)}>…</div>
 */
export function reveal(index = 0, step = 80, columns = 4) {
  return {
    "data-reveal": "",
    style: { "--reveal-delay": `${(index % columns) * step}ms` } as CSSProperties,
  };
}
