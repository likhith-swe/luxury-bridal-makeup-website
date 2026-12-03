import { describe, expect, it } from "vitest";
import { detectImageType, stripJpegExif } from "@/lib/security/image";
import { analyzeFacePhotos } from "@/lib/ai/analyze";
import { matchCatalogProducts } from "@/lib/catalog/catalog";
import { buildPrepPlan } from "@/lib/prep/plan";

describe("Phase 2: image validation and EXIF stripping", () => {
  it("rejects non-image files renamed to .jpg", () => {
    const fakeJpg = Buffer.from("<html><script>alert(1)</script></html>");
    expect(detectImageType(fakeJpg)).toBeNull();
  });

  it("detects valid JPEG magic bytes and strips APP1 EXIF segment", () => {
    const soi = Buffer.from([0xff, 0xd8]);
    const app1 = Buffer.from([0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]); // APP1 Exif
    const sos = Buffer.from([0xff, 0xda, 0x00, 0x02, 0x00, 0xff, 0xd9]);
    const withExif = Buffer.concat([soi, app1, sos]);

    expect(detectImageType(withExif)).toBe("image/jpeg");
    const stripped = stripJpegExif(withExif);
    expect(stripped.includes(Buffer.from("Exif"))).toBe(false);
  });
});

describe("Phase 3: AI analysis reliability", () => {
  it("returns valid structured cosmetic analysis in mock mode", async () => {
    const res = await analyzeFacePhotos(["fake_b64_front", "fake_b64_left", "fake_b64_right"]);
    expect(res.status).toBe("needs_review");
    expect(res.analysis?.skin_depth).toBeGreaterThanOrEqual(1);
    expect(res.analysis?.skin_depth).toBeLessThanOrEqual(10);
  });
});

describe("Phase 4: catalog matching & allergen filtering", () => {
  it("filters out products containing customer allergens", () => {
    const matches = matchCatalogProducts({
      skinDepth: 5,
      undertone: "warm",
      allergies: ["fragrance"],
    });
    expect(matches.some((m) => m.product.id === "dior-fbg-3w")).toBe(false);
    expect(matches.some((m) => m.product.id === "nars-rcc-ginger")).toBe(true);
  });

  it("flags low stock items", () => {
    const matches = matchCatalogProducts({
      skinDepth: 5,
      undertone: "warm",
      allergies: [],
    });
    const ct = matches.find((m) => m.product.id === "ct-flawless-filter-4");
    expect(ct?.lowStockWarning).toBe(true);
  });
});

describe("Phase 5: prep plan safe limits", () => {
  it("builds a day-by-day plan with cosmetic disclaimer and no crash diets", () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const plan = buildPrepPlan(future, "combination");
    expect(plan.days.length).toBeGreaterThan(0);
    expect(plan.disclaimer.toLowerCase()).toContain("not medical advice");
    expect(plan.days[0]?.dietNote.toLowerCase()).toContain("no crash diets");
  });
});
