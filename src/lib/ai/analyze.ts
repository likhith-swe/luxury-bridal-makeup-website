import { VISION_ANALYSIS_PROMPT } from "./prompts";
import { callVisionModel, getAiConfig } from "./provider";
import { skinAnalysisSchema, type SkinAnalysis } from "./schema";

export interface AnalysisResult {
  status: "needs_review" | "needs_manual_review" | "retake_requested";
  analysis: SkinAnalysis | null;
  lowConfidence: boolean;
}

async function runSingleAnalysis(imagesBase64: string[]): Promise<SkinAnalysis | null> {
  const config = getAiConfig();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callVisionModel(
        { prompt: VISION_ANALYSIS_PROMPT, imagesBase64 },
        config
      );
      const parsedJson = JSON.parse(raw) as unknown;
      const validated = skinAnalysisSchema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }
    } catch {
      // Retry once on malformed output or transient error
    }
  }
  return null;
}

/**
 * Runs the analysis twice and compares depth & undertone for reliability.
 * Never receives customer name, email, phone, or booking details.
 */
export async function analyzeFacePhotos(imagesBase64: string[]): Promise<AnalysisResult> {
  const [run1, run2] = await Promise.all([
    runSingleAnalysis(imagesBase64),
    runSingleAnalysis(imagesBase64),
  ]);

  if (!run1 || !run2) {
    return { status: "needs_manual_review", analysis: run1 ?? run2, lowConfidence: true };
  }

  if (!run1.image_quality_ok || !run2.image_quality_ok) {
    return { status: "retake_requested", analysis: run1, lowConfidence: true };
  }

  const depthDiff = Math.abs(run1.skin_depth - run2.skin_depth);
  const undertoneMismatch = run1.undertone !== run2.undertone;
  const lowConfidence = depthDiff > 1 || undertoneMismatch;

  return {
    status: "needs_review",
    analysis: run1,
    lowConfidence,
  };
}
