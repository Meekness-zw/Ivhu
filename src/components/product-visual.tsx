import Image from "next/image";
import type { Product } from "@/lib/types";

type Props = {
  product: Product;
  className?: string;
  /** Scale of the product inside the frame (1 = default). */
  scale?: number;
  priority?: boolean;
  sizes?: string;
  /** "float": gentle continuous bob (hero, product page). "hover": lifts when a parent `.group` is hovered. */
  motion?: "float" | "hover";
};

/**
 * Renders a product "photo". Uses the real image when `product.image` is set,
 * otherwise draws a soft, studio-style illustration of the packaging.
 */
export function ProductVisual({
  product,
  className = "",
  scale = 1,
  priority,
  sizes = "(min-width: 1024px) 33vw, 90vw",
  motion,
}: Props) {
  const { visual } = product;
  const position = /\b(absolute|fixed)\b/.test(className) ? "" : "relative";

  if (product.image) {
    return (
      <div className={`${position} overflow-hidden ${className}`} style={{ background: visual.bg }}>
        <Image src={product.image} alt={product.name} fill priority={priority} sizes={sizes} className="object-cover" />
      </div>
    );
  }

  const id = product.slug;

  return (
    <div
      className={`${position} overflow-hidden ${className}`}
      style={{ background: visual.bg }}
      role="img"
      aria-label={product.name}
    >
      <svg
        viewBox="0 0 400 500"
        preserveAspectRatio="xMidYMax meet"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id={`${id}-light`} cx="50%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-shine`} x1="0" x2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="20%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="34%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="80%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
          </linearGradient>
          <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="400" height="500" fill={`url(#${id}-light)`} />

        {/* Pedestal */}
        <ellipse cx="200" cy="452" rx="150" ry="22" fill="#000" opacity="0.04" />
        <path d="M70 440 Q200 410 330 440 L330 500 L70 500 Z" fill="#ffffff" opacity="0.35" />

        <g transform={`translate(200 440) scale(${scale}) translate(-200 -440)`}>
          <ellipse
            cx="200"
            cy="438"
            rx="92"
            ry="12"
            fill={`url(#${id}-shadow)`}
            className={motion === "float" ? "svg-shadow" : motion === "hover" ? "svg-shadow-hover" : ""}
          />
          {visual.deco === "leaf" && <LeafSprig />}
          <g className={motion === "float" ? "svg-float" : motion === "hover" ? "svg-lift" : ""}>
            <Shape product={product} />
          </g>
          {visual.deco === "pebbles" && <Pebbles />}
        </g>
      </svg>
    </div>
  );
}

function Shape({ product }: { product: Product }) {
  const { shape, body, cap, label } = product.visual;
  const id = product.slug;
  const short = product.name.split(" ").slice(0, 2).join(" ");
  const darkBody = isDark(body);
  const textColor = darkBody && label === body ? "#f6efe6" : "#2a2622";

  switch (shape) {
    case "pump":
      return (
        <g>
          <rect x="230" y="104" width="34" height="12" rx="6" fill={cap} />
          <rect x="170" y="100" width="72" height="20" rx="9" fill={cap} />
          <rect x="194" y="118" width="12" height="34" fill={cap} />
          <rect x="174" y="148" width="52" height="28" rx="7" fill={cap} />
          <rect x="182" y="172" width="36" height="22" fill={body} />
          <rect x="138" y="190" width="124" height="248" rx="34" fill={body} />
          <rect x="138" y="190" width="124" height="248" rx="34" fill={`url(#${id}-shine)`} />
          <Label x={152} y={282} w={96} h={104} fill={label} text={textColor} name={short} size={product.size} />
        </g>
      );
    case "dropper":
      return (
        <g>
          <rect x="184" y="150" width="32" height="70" rx="16" fill={cap} />
          <rect x="168" y="212" width="64" height="40" rx="8" fill={cap} />
          <rect x="180" y="248" width="40" height="22" fill={body} />
          <rect x="146" y="264" width="108" height="174" rx="26" fill={body} />
          <rect x="146" y="264" width="108" height="174" rx="26" fill={`url(#${id}-shine)`} />
          <Label x={160} y={318} w={80} h={88} fill={label} text={textColor} name={short} size={product.size} />
        </g>
      );
    case "jar":
      return (
        <g>
          <rect x="118" y="318" width="164" height="120" rx="22" fill={body} />
          <rect x="118" y="318" width="164" height="120" rx="22" fill={`url(#${id}-shine)`} />
          <rect x="112" y="282" width="176" height="46" rx="14" fill={cap} />
          <rect x="112" y="282" width="176" height="46" rx="14" fill={`url(#${id}-shine)`} />
          <Label x={140} y={346} w={120} h={70} fill={label} text={textColor} name={short} size={product.size} flat />
        </g>
      );
    case "tube":
      return (
        <g>
          <path d="M142 118 H258 L240 372 H160 Z" fill={body} />
          <path d="M142 118 H258 L240 372 H160 Z" fill={`url(#${id}-shine)`} />
          <rect x="138" y="104" width="124" height="18" rx="3" fill={body} />
          <path d="M146 110 H254" stroke="#000" strokeOpacity="0.08" strokeWidth="2" strokeDasharray="3 4" />
          <rect x="160" y="370" width="80" height="68" rx="12" fill={cap} />
          <rect x="160" y="370" width="80" height="68" rx="12" fill={`url(#${id}-shine)`} />
          <Label x={164} y={190} w={72} h={120} fill={label} text={textColor} name={short} size={product.size} vertical />
        </g>
      );
  }
}

function Label({
  x,
  y,
  w,
  h,
  fill,
  text,
  name,
  size,
  flat,
  vertical,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  text: string;
  name: string;
  size: string;
  flat?: boolean;
  vertical?: boolean;
}) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={fill} opacity={flat ? 0 : 0.92} />
      <text
        x={cx}
        y={y + (vertical ? 44 : flat ? 30 : 38)}
        textAnchor="middle"
        fill={text}
        style={{ fontFamily: "var(--font-serif)", fontSize: vertical ? 30 : flat ? 32 : 28 }}
      >
        ivhu
      </text>
      <text
        x={cx}
        y={y + (vertical ? 66 : flat ? 50 : 60)}
        textAnchor="middle"
        fill={text}
        opacity="0.7"
        style={{ fontFamily: "var(--font-sans)", fontSize: 7.5, letterSpacing: 1.2, textTransform: "uppercase" }}
      >
        {name}
      </text>
      <text
        x={cx}
        y={y + h - 10}
        textAnchor="middle"
        fill={text}
        opacity="0.5"
        style={{ fontFamily: "var(--font-sans)", fontSize: 7, letterSpacing: 1 }}
      >
        {size}
      </text>
    </g>
  );
}

function Pebbles() {
  return (
    <g>
      <ellipse cx="300" cy="426" rx="34" ry="16" fill="#d9c3aa" />
      <ellipse cx="294" cy="420" rx="20" ry="6" fill="#ffffff" opacity="0.35" />
      <ellipse cx="96" cy="430" rx="22" ry="11" fill="#c7a585" />
      <ellipse cx="334" cy="434" rx="14" ry="7" fill="#b98760" />
    </g>
  );
}

function LeafSprig() {
  return (
    <g opacity="0.85" className="svg-sway">
      <path d="M300 438 C300 360 290 300 268 250" stroke="#6b7d5f" strokeWidth="3" fill="none" />
      <path d="M296 350 C320 330 340 334 350 318 C326 314 304 324 296 350Z" fill="#7d9270" />
      <path d="M288 300 C262 286 256 262 240 254 C246 280 264 296 288 300Z" fill="#8fa482" />
      <path d="M294 396 C318 384 336 392 348 380 C324 370 302 378 294 396Z" fill="#6b7d5f" />
    </g>
  );
}

function isDark(hex: string) {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 140;
}
