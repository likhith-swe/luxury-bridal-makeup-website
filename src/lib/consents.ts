export type ConsentType = "photo_processing" | "portfolio_use" | "ai_improvement";

export interface ConsentDefinition {
  type: ConsentType;
  version: string;
  required: boolean;
  defaultChecked: boolean;
  title: string;
  description: string;
}

export const CONSENT_DEFINITIONS: ConsentDefinition[] = [
  {
    type: "photo_processing",
    version: "1.0",
    required: true,
    defaultChecked: false,
    title: "Face Photo Processing for Cosmetic Skin Prep (Required)",
    description:
      "Draft for legal review: I consent to the studio processing my face photos (front, left, right) to analyse cosmetic skin tone, undertone, and visible concerns, and to prepare my bridal skincare and makeup recommendations. Photos are stored privately and automatically deleted 90 days after my event date. I can withdraw this consent and delete my photos at any time.",
  },
  {
    type: "portfolio_use",
    version: "1.0",
    required: false,
    defaultChecked: false,
    title: "Studio Portfolio Gallery (Optional)",
    description:
      "Draft for legal review: I allow the studio to feature my before-and-after look in its private or public portfolio. Off by default; you may withdraw at any time.",
  },
  {
    type: "ai_improvement",
    version: "1.0",
    required: false,
    defaultChecked: false,
    title: "Improve Studio AI Accuracy (Optional)",
    description:
      "Draft for legal review: I allow the studio to use my anonymised scan and artist corrections to improve future shade matching. Off by default; you may withdraw at any time.",
  },
];
