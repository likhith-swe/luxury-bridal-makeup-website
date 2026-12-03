export interface PrepDay {
  daysBeforeEvent: number;
  label: string;
  skincareAm: string;
  skincarePm: string;
  hydrationNote: string;
  dietNote: string;
}

export interface PrepPlan {
  daysRemaining: number;
  disclaimer: string;
  days: PrepDay[];
}

export function buildPrepPlan(
  eventDateStr: string,
  skinType: "dry" | "normal" | "oily" | "combination"
): PrepPlan {
  const eventDate = new Date(eventDateStr);
  const today = new Date();
  const diffMs = eventDate.getTime() - today.getTime();
  const daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const count = Math.min(daysRemaining, 7);

  const moisturizer =
    skinType === "dry"
      ? "Rich ceramide barrier cream"
      : skinType === "oily"
        ? "Lightweight oil-free gel moisturizer"
        : "Balanced hyaluronic lotion";

  const days: PrepDay[] = [];
  for (let d = count; d >= 1; d--) {
    days.push({
      daysBeforeEvent: d,
      label: d === 1 ? "1 Day Before Event" : `${d} Days Before Event`,
      skincareAm: `Gentle cleanser + ${moisturizer} + Broad-spectrum SPF 50`,
      skincarePm:
        d <= 2
          ? `Gentle cleanser + ${moisturizer} (no new actives close to event)`
          : `Gentle cleanser + ${moisturizer}`,
      hydrationNote: "Aim for ~2.5L water/day, adjusted to your comfort.",
      dietNote:
        "Balanced whole foods, fresh fruit, and low-sodium meals. No crash diets.",
    });
  }

  return {
    daysRemaining,
    disclaimer:
      "Cosmetic and general wellness guidance only — not medical advice. Consult a dermatologist for persistent skin concerns.",
    days,
  };
}
