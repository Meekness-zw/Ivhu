import type { SVGProps } from "react";

/**
 * Minimalist fine-line icons: a single hairline stroke, no fills.
 * Drawn on a 48px grid; size them with width/height.
 */
type Props = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.1,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** A sprig: a curved stem with three leaves. */
export function SprigIcon(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M14 40C20 31 27 21 36 10" />
      <path d="M19 33c-4.5.5-7.5-1.5-8.5-5.5 4.5-.5 7.5 1.5 8.5 5.5Z" />
      <path d="M25 25c-4.5 0-7.5-2.5-8-6.5 4.5 0 7.5 2.5 8 6.5Z" />
      <path d="M26.5 23c3-3.5 6.5-4.5 10-3-2.5 3.5-6 4.5-10 3Z" />
    </svg>
  );
}

/** A heart with a fine stem through it, like a leaf. */
export function LeafHeartIcon(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M24 37C15 31 10 25.5 10 19.5 10 15 13.5 12 17.5 12c3 0 5.2 1.7 6.5 4 1.3-2.3 3.5-4 6.5-4 4 0 7.5 3 7.5 7.5C38 25.5 33 31 24 37Z" />
      <path d="M24 16v26" />
    </svg>
  );
}

/** Three overlapping rings: every skin tone. */
export function SkinTonesIcon(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="24" cy="18" r="8.5" />
      <circle cx="18" cy="29" r="8.5" />
      <circle cx="30" cy="29" r="8.5" />
    </svg>
  );
}

/** A droplet with a small highlight: pure, nothing harsh. */
export function PureDropIcon(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M24 7s-11 13-11 21a11 11 0 0 0 22 0C35 20 24 7 24 7Z" />
      <path d="M18 29.5c.3 3 2.4 5.3 5.5 5.8" />
    </svg>
  );
}

/** A check inside a fine circle: dermatologist tested. */
export function LaurelCheckIcon(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="24" cy="24" r="15" />
      <path d="m18 24.5 4 4 8-9" />
    </svg>
  );
}
