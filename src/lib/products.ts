import type { Brand, Category, Product, SiteContent } from "./types";

export type { Brand, Category, Product, ProductShape, Decoration, SiteContent, HeroSlide } from "./types";

/*
 * Starter catalog. The live store reads from Supabase once it's connected;
 * until then (and for the admin's "Import starter catalog" button) this data is used.
 */

export const seedCategories: Category[] = [
  { slug: "cleansers", name: "Cleansers", blurb: "Gentle, balancing washes", position: 0 },
  { slug: "serums", name: "Serums & oils", blurb: "Concentrated botanicals", position: 1 },
  { slug: "moisturisers", name: "Moisturisers", blurb: "Lasting, dewy hydration", position: 2 },
  { slug: "masks", name: "Masks", blurb: "Weekly earth rituals", position: 3 },
  { slug: "body", name: "Body care", blurb: "Nourish head to toe", position: 4 },
];

export const seedBrands: Brand[] = [
  { slug: "ivhu", name: "ivhu", blurb: "Botanical skincare by Ruth", position: 0 },
];

const seedProductData: Omit<Product, "id" | "published" | "inStock" | "position" | "brand">[] = [
  {
    slug: "marula-glow-oil",
    name: "Marula Glow Oil",
    subtitle: "Fast-absorbing face oil",
    category: "serums",
    size: "30ML",
    price: 32,
    bestSeller: true,
    description:
      "A featherlight face oil cold-pressed from marula kernels. It sinks in within seconds to soften dry patches, restore bounce and leave a healthy, never-greasy glow.",
    keyIngredients: ["Marula oil", "Vitamin E", "Rosehip oil"],
    howToUse:
      "Warm 3–4 drops between your palms and press gently into clean skin, morning or night. Use as the last step of your routine.",
    visual: { shape: "dropper", bg: "#f7ece0", body: "#b98760", cap: "#3b2116", label: "#f6ebdd", deco: "pebbles" },
  },
  {
    slug: "baobab-cleansing-gel",
    name: "Baobab Cleansing Gel",
    subtitle: "Gentle daily face wash",
    category: "cleansers",
    size: "150ML",
    price: 18,
    bestSeller: true,
    description:
      "A soft, low-foam gel that lifts away sunscreen, make-up and the day without stripping. Baobab and oat keep skin calm and comfortable after every rinse.",
    keyIngredients: ["Baobab seed oil", "Colloidal oat", "Glycerin"],
    howToUse: "Massage one pump onto damp skin for 30 seconds, then rinse with lukewarm water. Use morning and evening.",
    visual: { shape: "pump", bg: "#f4e9dc", body: "#fbf6ef", cap: "#70452d", label: "#ffffff", deco: "leaf" },
  },
  {
    slug: "rooibos-calm-serum",
    name: "Rooibos Calm Serum",
    subtitle: "Soothing antioxidant serum",
    category: "serums",
    size: "30ML",
    price: 28,
    isNew: true,
    description:
      "A water-light serum that leans on rooibos and niacinamide to tame redness, even tone and defend against daily stressors.",
    keyIngredients: ["Rooibos extract", "Niacinamide 4%", "Panthenol"],
    howToUse: "Apply 2–3 drops to clean skin before moisturiser. Suitable for morning and night use.",
    visual: { shape: "dropper", bg: "#efe1d0", body: "#f6ebdd", cap: "#70452d", label: "#ffffff", deco: "none" },
  },
  {
    slug: "shea-cloud-cream",
    name: "Shea Cloud Cream",
    subtitle: "Rich overnight moisturiser",
    category: "moisturisers",
    size: "50ML",
    price: 26,
    bestSeller: true,
    description:
      "A whipped, cushiony cream that melts into skin overnight. Unrefined shea and ceramides rebuild the barrier so you wake up soft, plump and rested.",
    keyIngredients: ["Shea butter", "Ceramide complex", "Squalane"],
    howToUse: "Scoop a pea-sized amount and smooth over face and neck as the final step of your evening routine.",
    visual: { shape: "jar", bg: "#f9f3ec", body: "#fbf6ef", cap: "#dcc0a3", label: "#fbf6ef", deco: "pebbles" },
  },
  {
    slug: "aloe-dew-gel-cream",
    name: "Aloe Dew Gel Cream",
    subtitle: "Lightweight daily hydration",
    category: "moisturisers",
    size: "60ML",
    price: 22,
    isNew: true,
    description:
      "A bouncy gel-cream for skin that wants water, not weight. Aloe and hyaluronic acid deliver an instant drink and a fresh, dewy finish that sits beautifully under SPF.",
    keyIngredients: ["Aloe vera", "Hyaluronic acid", "Cucumber water"],
    howToUse: "Smooth a small amount over face and neck after serum, morning and night.",
    visual: { shape: "tube", bg: "#f2e6d7", body: "#fbf6ef", cap: "#b98760", label: "#fbf6ef", deco: "leaf" },
  },
  {
    slug: "kalahari-body-wash",
    name: "Kalahari Body Wash",
    subtitle: "Hand & body wash",
    category: "body",
    size: "300ML",
    price: 16,
    bestSeller: true,
    description:
      "A creamy, softly scented wash with Kalahari melon oil that cleanses without that tight, squeaky feeling. Made for hands, body and every day.",
    keyIngredients: ["Kalahari melon oil", "Coconut-derived cleansers", "Lemongrass"],
    howToUse: "Lather onto wet skin and rinse well. Follow with Shea & Cocoa Body Butter.",
    visual: { shape: "pump", bg: "#f8f0e6", body: "#dcc0a3", cap: "#3b2116", label: "#f6ebdd", deco: "pebbles" },
  },
  {
    slug: "ivhu-earth-clay-mask",
    name: "Ivhu Earth Clay Mask",
    subtitle: "Purifying weekly mask",
    category: "masks",
    size: "75ML",
    price: 24,
    isNew: true,
    description:
      "Our namesake: ivhu means earth. Mineral-rich kaolin and red clay draw out congestion while moringa keeps skin balanced, never tight.",
    keyIngredients: ["Kaolin & red clay", "Moringa oil", "Willow bark"],
    howToUse:
      "Apply an even layer to clean skin, leave for 8–10 minutes, then rinse with warm water. Use 1–2 times a week.",
    visual: { shape: "jar", bg: "#f3e5d7", body: "#70452d", cap: "#f6ebdd", label: "#70452d", deco: "none" },
  },
  {
    slug: "sun-veil-spf-30",
    name: "Sun Veil SPF 30",
    subtitle: "Daily mineral sunscreen",
    category: "moisturisers",
    size: "50ML",
    price: 20,
    bestSeller: true,
    description:
      "A sheer, mineral sunscreen with zero white cast on deeper skin tones. Light, breathable protection you will actually want to wear every day.",
    keyIngredients: ["Zinc oxide", "Baobab oil", "Vitamin C"],
    howToUse: "Apply generously as the last step of your morning routine. Reapply every two hours in direct sun.",
    visual: { shape: "tube", bg: "#fbf6ef", body: "#fffdf8", cap: "#b98760", label: "#fffdf8", deco: "pebbles" },
  },
  {
    slug: "shea-cocoa-body-butter",
    name: "Shea & Cocoa Body Butter",
    subtitle: "Deep-nourish body cream",
    category: "body",
    size: "200ML",
    price: 19,
    compareAt: 24,
    description:
      "A rich, slow-melting butter for elbows, knees and everything in between. Shea and cocoa seal in moisture for a soft, satin finish that lasts all day.",
    keyIngredients: ["Shea butter", "Cocoa butter", "Baobab oil"],
    howToUse: "Massage into skin straight after showering, while skin is still slightly damp.",
    visual: { shape: "jar", bg: "#f4eadf", body: "#3b2116", cap: "#dcc0a3", label: "#3b2116", deco: "leaf" },
  },
];

export const seedProducts: Product[] = seedProductData.map((p, i) => ({
  ...p,
  id: p.slug,
  brand: "ivhu",
  published: true,
  inStock: true,
  position: i,
}));

export const defaultContent: SiteContent = {
  hero: {
    eyebrow: "Rooted in nature",
    headline: "Unlock the glow *that’s already* yours",
    subtext: "Botanical skincare made from African plants. Clinically gentle, honestly made.",
    slides: [
      {
        productSlug: "marula-glow-oil",
        blurb: "Say goodbye to dryness and dullness with our fast-absorbing marula face oil.",
        type: "Face oil",
        usedFor: "Dry skin",
      },
      {
        productSlug: "baobab-cleansing-gel",
        blurb: "A soft, low-foam cleanse that leaves skin calm, clean and never tight.",
        type: "Cleanser",
        usedFor: "All skin",
      },
      {
        productSlug: "shea-cloud-cream",
        blurb: "Wake up to plump, rested skin with our whipped overnight shea cream.",
        type: "Moisturiser",
        usedFor: "Night care",
      },
    ],
  },
  freeShippingThreshold: 50,
};

export { formatPrice, slugify } from "./format";
