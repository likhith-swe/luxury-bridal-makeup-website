export interface CatalogProduct {
  id: string;
  brand: string;
  name: string;
  category: "foundation" | "concealer" | "primer" | "blush" | "setting_spray";
  shade: string;
  skin_depth_min: number;
  skin_depth_max: number;
  undertone: "cool" | "neutral" | "warm" | "olive" | "all";
  finish: "matte" | "natural" | "radiant";
  price_inr: number;
  tier: "luxury" | "budget";
  budget_alternative_id?: string;
  ingredients: string[];
  stock_level: number;
  approved: boolean;
}

export const STUDIO_CATALOG: CatalogProduct[] = [
  {
    id: "armani-ls-6",
    brand: "Armani Beauty",
    name: "Luminous Silk Foundation",
    category: "foundation",
    shade: "6.0 Medium Olive",
    skin_depth_min: 4,
    skin_depth_max: 6,
    undertone: "olive",
    finish: "radiant",
    price_inr: 6200,
    tier: "luxury",
    budget_alternative_id: "loreal-tm-w5",
    ingredients: ["water", "cyclopentasiloxane", "glycerin", "dimethicone"],
    stock_level: 3,
    approved: true,
  },
  {
    id: "dior-fbg-3w",
    brand: "Dior",
    name: "Forever Skin Glow",
    category: "foundation",
    shade: "3W Warm",
    skin_depth_min: 4,
    skin_depth_max: 6,
    undertone: "warm",
    finish: "radiant",
    price_inr: 5800,
    tier: "luxury",
    budget_alternative_id: "loreal-tm-w5",
    ingredients: ["water", "alcohol", "glycerin", "fragrance"],
    stock_level: 2,
    approved: true,
  },
  {
    id: "nars-rcc-ginger",
    brand: "NARS",
    name: "Radiant Creamy Concealer",
    category: "concealer",
    shade: "Ginger (Medium 2)",
    skin_depth_min: 4,
    skin_depth_max: 7,
    undertone: "warm",
    finish: "natural",
    price_inr: 3400,
    tier: "luxury",
    ingredients: ["water", "dimethicone", "glycerin", "tocopherol"],
    stock_level: 4,
    approved: true,
  },
  {
    id: "ct-flawless-filter-4",
    brand: "Charlotte Tilbury",
    name: "Hollywood Flawless Filter",
    category: "primer",
    shade: "4 Medium",
    skin_depth_min: 3,
    skin_depth_max: 6,
    undertone: "all",
    finish: "radiant",
    price_inr: 4600,
    tier: "luxury",
    ingredients: ["water", "squalane", "glycerin"],
    stock_level: 1,
    approved: true,
  },
  {
    id: "chanel-les-beiges-bd41",
    brand: "Chanel",
    name: "Les Beiges Healthy Glow",
    category: "foundation",
    shade: "BD41",
    skin_depth_min: 3,
    skin_depth_max: 5,
    undertone: "neutral",
    finish: "natural",
    price_inr: 6400,
    tier: "luxury",
    ingredients: ["water", "dimethicone", "glycerin", "fragrance"],
    stock_level: 3,
    approved: true,
  },
  {
    id: "loreal-tm-w5",
    brand: "L'Oreal Paris",
    name: "True Match Super-Blendable",
    category: "foundation",
    shade: "W5 Golden Sand",
    skin_depth_min: 4,
    skin_depth_max: 6,
    undertone: "warm",
    finish: "natural",
    price_inr: 1150,
    tier: "budget",
    ingredients: ["water", "dimethicone", "glycerin"],
    stock_level: 5,
    approved: true,
  },
];

export interface MatchOptions {
  skinDepth: number;
  undertone: "cool" | "neutral" | "warm" | "olive";
  allergies: string[];
}

export interface MatchedProduct {
  product: CatalogProduct;
  lowStockWarning: boolean;
  patchTestReminder: string;
  budgetAlternative?: CatalogProduct;
}

export function matchCatalogProducts(opts: MatchOptions): MatchedProduct[] {
  const allergySet = new Set(opts.allergies.map((a) => a.trim().toLowerCase()));

  return STUDIO_CATALOG.filter((p) => {
    if (!p.approved || p.stock_level <= 0 || p.tier !== "luxury") return false;
    const depthOk = opts.skinDepth >= p.skin_depth_min && opts.skinDepth <= p.skin_depth_max;
    const toneOk = p.undertone === "all" || p.undertone === opts.undertone;
    const hasAllergen = p.ingredients.some((ing) => allergySet.has(ing.toLowerCase()));
    return depthOk && toneOk && !hasAllergen;
  }).map((p) => {
    const alt = p.budget_alternative_id
      ? STUDIO_CATALOG.find(
          (b) =>
            b.id === p.budget_alternative_id &&
            b.approved &&
            !b.ingredients.some((ing) => allergySet.has(ing.toLowerCase()))
        )
      : undefined;

    return {
      product: p,
      lowStockWarning: p.stock_level <= 2,
      patchTestReminder: "Perform a 24-hour inner-arm patch test before event day.",
      budgetAlternative: alt,
    };
  });
}
