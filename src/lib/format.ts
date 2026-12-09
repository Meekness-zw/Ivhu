export function formatPrice(value: number) {
  return `$${value.toFixed(2)}`;
}

/** URL-safe slug from a product or category name. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** At or below this many units a product is flagged as running low in the admin. */
export const LOW_STOCK = 3;

/** "2026-12" → "December 2026" */
export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** "Size" → "sizes", "Finish" → "finishes" (lowercase). */
export function plural(word: string) {
  const w = word.toLowerCase();
  return /(s|sh|ch|x)$/.test(w) ? `${w}es` : `${w}s`;
}
