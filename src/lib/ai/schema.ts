import { z } from "zod";

export const ALLOWED_UNDERTONES = ["cool", "neutral", "warm", "olive"] as const;
export const ALLOWED_SKIN_TYPES = ["dry", "normal", "oily", "combination"] as const;
export const ALLOWED_CONCERNS = [
  "redness",
  "uneven_texture",
  "dark_circles",
  "visible_blemishes",
  "dryness",
  "shine",
  "hyperpigmentation",
] as const;

export const skinConcernSchema = z
  .object({
    name: z.enum(ALLOWED_CONCERNS),
    severity: z.enum(["low", "medium", "high"]),
    confidence: z.number().min(0).max(1),
  })
  .strict();

export const skinAnalysisSchema = z
  .object({
    skin_depth: z.number().int().min(1).max(10),
    undertone: z.enum(ALLOWED_UNDERTONES),
    skin_type: z.enum(ALLOWED_SKIN_TYPES),
    concerns: z.array(skinConcernSchema).max(7),
    image_quality_ok: z.boolean(),
    lighting_note: z.string().max(200),
    overall_confidence: z.number().min(0).max(1),
  })
  .strict();

export type SkinAnalysis = z.infer<typeof skinAnalysisSchema>;
