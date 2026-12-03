export type AiProviderKind = "gemini" | "openai-compatible" | "mock";

export interface AiConfig {
  visionProvider: AiProviderKind;
  visionModel: string;
  textProvider: AiProviderKind;
  textModel: string;
  apiKey: string;
  baseUrl?: string;
}

export function getAiConfig(): AiConfig {
  return {
    visionProvider: (process.env.AI_VISION_PROVIDER as AiProviderKind) ?? "mock",
    visionModel: process.env.AI_VISION_MODEL ?? "gemini-2.5-flash",
    textProvider: (process.env.AI_TEXT_PROVIDER as AiProviderKind) ?? "mock",
    textModel: process.env.AI_TEXT_MODEL ?? "gemini-2.5-flash",
    apiKey: process.env.AI_API_KEY ?? "",
    baseUrl: process.env.AI_BASE_URL,
  };
}

export interface VisionInput {
  prompt: string;
  imagesBase64: string[];
}

export async function callVisionModel(
  input: VisionInput,
  config: AiConfig = getAiConfig()
): Promise<string> {
  if (config.visionProvider === "mock" || !config.apiKey) {
    return JSON.stringify({
      skin_depth: 5,
      undertone: "warm",
      skin_type: "combination",
      concerns: [
        { name: "dark_circles", severity: "low", confidence: 0.82 },
        { name: "shine", severity: "low", confidence: 0.78 },
      ],
      image_quality_ok: true,
      lighting_note: "Even natural window light",
      overall_confidence: 0.85,
    });
  }

  if (config.visionProvider === "openai-compatible") {
    const baseUrl = config.baseUrl ?? "https://api.openai.com/v1";
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.visionModel,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: input.prompt },
              ...input.imagesBase64.map((b64) => ({
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${b64}` },
              })),
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Vision API error: ${res.status}`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? "";
  }

  // Gemini REST API
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.visionModel}:generateContent?key=${config.apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: input.prompt },
            ...input.imagesBase64.map((b64) => ({
              inline_data: { mime_type: "image/jpeg", data: b64 },
            })),
          ],
        },
      ],
      generationConfig: { responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}
