export type ProductShape = "pump" | "dropper" | "jar" | "tube";
export type Decoration = "pebbles" | "leaf" | "none";

export type ProductVisualStyle = {
  shape: ProductShape;
  bg: string;
  body: string;
  cap: string;
  label: string;
  deco?: Decoration;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  /** Brand slug (the main shop filter). */
  brand: string;
  /** Display name of the brand, filled in for the storefront. */
  brandName?: string;
  /** Product type slug, e.g. serums (stored in the categories table). */
  category: string;
  size: string;
  price: number;
  compareAt?: number | null;
  bestSeller?: boolean;
  isNew?: boolean;
  published: boolean;
  inStock: boolean;
  description: string;
  keyIngredients: string[];
  howToUse: string;
  /** Illustration used when there is no photo. */
  visual: ProductVisualStyle;
  /** Photo URL (uploaded in the admin panel). Takes priority over the illustration. */
  image?: string | null;
  position: number;
};

export type Category = {
  slug: string;
  name: string;
  blurb: string;
  /** Cover photo for the homepage category card. Falls back to a product illustration. */
  image?: string | null;
  position: number;
};

/** A brand the store sells. Brands are the main way shoppers browse the shop. */
export type Brand = {
  slug: string;
  name: string;
  blurb: string;
  /** Brand logo or cover photo. */
  image?: string | null;
  position: number;
};

export type HeroSlide = {
  productSlug: string;
  /** Optional photo that replaces the product illustration in the hero. */
  image?: string | null;
  blurb: string;
  type: string;
  usedFor: string;
};

export type SiteContent = {
  hero: {
    eyebrow: string;
    /** Wrap words in *stars* to show them in the italic serif font. */
    headline: string;
    subtext: string;
    slides: HeroSlide[];
  };
  freeShippingThreshold: number;
};

export type Catalog = {
  products: Product[];
  /** Product types (cleansers, serums...). */
  categories: Category[];
  brands: Brand[];
};
