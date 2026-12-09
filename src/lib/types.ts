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
  /** Kept in step with stock: false hides the product from the store. */
  inStock: boolean;
  /**
   * Units on hand. null = not counted yet (follows inStock).
   * undefined = the inventory database update hasn't been run.
   */
  stock?: number | null;
  /** What the options are called: "Size", "Colour", "Scent"... "" = no options. */
  variantType?: string;
  /** Options shoppers choose from, each with its own stock and optional price. */
  variants?: Variant[];
  description: string;
  keyIngredients: string[];
  howToUse: string;
  /** Illustration used when there is no photo. */
  visual: ProductVisualStyle;
  /** Photo URL (uploaded in the admin panel). Takes priority over the illustration. */
  image?: string | null;
  /** More photos, shown after the main one on the product page. */
  images?: string[];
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

/** One option of a product: a size, colour, scent... */
export type Variant = {
  id: string;
  name: string;
  /** Hex colour shown as a circle (colours and shades). */
  swatch?: string | null;
  /** null = same price as the product. */
  price?: number | null;
  /** null = not counted yet. */
  stock?: number | null;
  position: number;
};

/** One product line in a recorded sale. Name and brand are copied at the time of sale. */
export type SaleItem = {
  productId: string | null;
  productName: string;
  /** The option sold, e.g. "Rose" or "50ML". "" when the product has no options. */
  variantName: string;
  brandName: string;
  unitPrice: number;
  quantity: number;
};

/** A sale the admin recorded (in person, WhatsApp, Instagram...). */
export type Sale = {
  id: string;
  /** YYYY-MM-DD */
  soldOn: string;
  channel: string;
  customer: string;
  payment: string;
  notes: string;
  total: number;
  items: SaleItem[];
};
