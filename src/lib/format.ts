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
