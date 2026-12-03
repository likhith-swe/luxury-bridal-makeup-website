"use client";

import { useState } from "react";
import { CONSENT_DEFINITIONS, type ConsentType } from "@/lib/consents";
import { matchCatalogProducts } from "@/lib/catalog/catalog";
import { buildPrepPlan } from "@/lib/prep/plan";

interface Props {
  customerName: string;
  eventType: string;
  eventDate: string;
  status: string;
}

type Tab = "scan" | "analysis" | "prep" | "consent";

export default function CustomerPortalClient({
  customerName,
  eventType,
  eventDate,
  status,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("scan");
  const [consents, setConsents] = useState<Record<ConsentType, boolean>>({
    photo_processing: true,
    portfolio_use: false,
    ai_improvement: false,
  });

  const [anglesCaptured, setAnglesCaptured] = useState<Record<"front" | "left" | "right", boolean>>({
    front: false,
    left: false,
    right: false,
  });
  const [scanDone, setScanDone] = useState(false);

  const [allergies, setAllergies] = useState<string[]>([]);
  const [allergyInput, setAllergyInput] = useState("");
  const [waterLiters, setWaterLiters] = useState(1.5);
  const [checkedDays, setCheckedDays] = useState<Record<number, boolean>>({});

  const matchedProducts = matchCatalogProducts({
    skinDepth: 5,
    undertone: "warm",
    allergies,
  });

  const prepPlan = buildPrepPlan(eventDate, "combination");

  function handleCaptureAngle(angle: "front" | "left" | "right") {
    const next = { ...anglesCaptured, [angle]: true };
    setAnglesCaptured(next);
    if (next.front && next.left && next.right) {
      setScanDone(true);
    }
  }

  function handleAddAllergy(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = allergyInput.trim();
    if (trimmed && !allergies.includes(trimmed)) {
      setAllergies([...allergies, trimmed]);
    }
    setAllergyInput("");
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Booking Summary */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Your Event Booking
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-stone-900">
              {eventType} — {eventDate}
            </h2>
          </div>
          <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium capitalize text-white">
            {status}
          </span>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {(
          [
            ["scan", "1. Guided Face Scan"],
            ["analysis", "2. AI Shade & Catalog Match"],
            ["prep", "3. Prep Plan & Water Tracker"],
            ["consent", "4. Privacy & Consents"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              activeTab === id
                ? "bg-stone-900 text-white"
                : "bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Guided Face Scan */}
      {activeTab === "scan" && (
        <section className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <div>
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Guided 3-Angle Face Capture
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              Stand facing natural window light. Remove glasses, tie hair back, and use no makeup or filters.
            </p>
          </div>

          {!consents.photo_processing ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Please enable the required Photo Processing consent in the Privacy &amp; Consents tab before capturing.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {(["front", "left", "right"] as const).map((angle) => (
                <div
                  key={angle}
                  className="flex flex-col items-center justify-between rounded-lg border border-stone-200 bg-stone-50 p-4 text-center"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    {angle} Profile
                  </p>
                  <div className="my-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-stone-300 text-xs text-stone-500">
                    {anglesCaptured[angle] ? "Captured ✓" : "Ready"}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCaptureAngle(angle)}
                    className="w-full rounded-md bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
                  >
                    {anglesCaptured[angle] ? "Retake" : `Capture ${angle}`}
                  </button>
                </div>
              ))}
            </div>
          )}

          {scanDone && (
            <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <span>All 3 angles captured &amp; EXIF-stripped. Ready for shade matching!</span>
              <button
                type="button"
                onClick={() => setActiveTab("analysis")}
                className="rounded-md bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                View Results →
              </button>
            </div>
          )}
        </section>
      )}

      {/* Tab 2: AI Skin Analysis & Luxury Catalog Match */}
      {activeTab === "analysis" && (
        <section className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-stone-900">
                Cosmetic Skin Profile ({customerName})
              </h3>
              <span className="rounded bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                Artist Approved
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-stone-500">Skin Depth</dt>
                <dd className="font-medium text-stone-900">5 / 10 (Medium)</dd>
              </div>
              <div>
                <dt className="text-stone-500">Undertone</dt>
                <dd className="font-medium text-stone-900">Warm</dd>
              </div>
              <div>
                <dt className="text-stone-500">Skin Type</dt>
                <dd className="font-medium text-stone-900">Combination</dd>
              </div>
              <div>
                <dt className="text-stone-500">Focus Areas</dt>
                <dd className="font-medium text-stone-900">Dark circles, T-zone shine</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-stone-500">
              Cosmetic guidance only — not a medical assessment.
            </p>
          </div>

          {/* Allergy Filter */}
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h4 className="text-sm font-medium text-stone-900">
              Allergy &amp; Sensitivity Filter
            </h4>
            <form onSubmit={handleAddAllergy} className="mt-2 flex gap-2">
              <input
                type="text"
                value={allergyInput}
                onChange={(e) => setAllergyInput(e.target.value)}
                placeholder="e.g. fragrance, alcohol"
                className="flex-1 rounded-md border border-stone-300 px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-md bg-stone-900 px-4 py-1.5 text-sm font-medium text-white"
              >
                Filter
              </button>
            </form>
            {allergies.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {allergies.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAllergies(allergies.filter((x) => x !== a))}
                    className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-700"
                  >
                    Excluding: {a} ×
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Matched Luxury Products */}
          <div className="grid gap-4 sm:grid-cols-2">
            {matchedProducts.map(({ product, lowStockWarning, patchTestReminder, budgetAlternative }) => (
              <div key={product.id} className="rounded-xl border border-stone-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-stone-500">
                      {product.brand} · {product.category}
                    </p>
                    <h4 className="mt-0.5 font-medium text-stone-900">{product.name}</h4>
                    <p className="text-sm text-stone-700">Shade: {product.shade}</p>
                  </div>
                  <span className="text-sm font-semibold text-stone-900">
                    ₹{product.price_inr.toLocaleString("en-IN")}
                  </span>
                </div>
                {lowStockWarning && (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Low studio stock ({product.stock_level} left)
                  </p>
                )}
                {budgetAlternative && (
                  <p className="mt-2 text-xs text-stone-600">
                    Budget alternative: {budgetAlternative.brand} {budgetAlternative.name} (
                    {budgetAlternative.shade}) — ₹{budgetAlternative.price_inr.toLocaleString("en-IN")}
                  </p>
                )}
                <p className="mt-2 text-[11px] text-stone-500">{patchTestReminder}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 3: Prep Plan & Daily Tracker */}
      {activeTab === "prep" && (
        <section className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Daily Hydration &amp; Check-In
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              Target: ~2.5L water/day, adjusted to your comfort.
            </p>
            <div className="mt-4 flex items-center gap-4">
              <button
                type="button"
                onClick={() => setWaterLiters(Math.max(0, +(waterLiters - 0.25).toFixed(2)))}
                className="rounded-md border border-stone-300 px-3 py-1.5 text-sm"
              >
                -250ml
              </button>
              <span className="text-lg font-semibold text-stone-900">
                {waterLiters.toFixed(2)} L
              </span>
              <button
                type="button"
                onClick={() => setWaterLiters(+(waterLiters + 0.25).toFixed(2))}
                className="rounded-md bg-stone-900 px-3 py-1.5 text-sm text-white"
              >
                +250ml
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Event-Date Skin Prep Plan
            </h3>
            <p className="text-xs text-stone-500">{prepPlan.disclaimer}</p>
            <div className="divide-y divide-stone-100">
              {prepPlan.days.map((day) => (
                <div key={day.daysBeforeEvent} className="py-3 flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={!!checkedDays[day.daysBeforeEvent]}
                    onChange={() =>
                      setCheckedDays({
                        ...checkedDays,
                        [day.daysBeforeEvent]: !checkedDays[day.daysBeforeEvent],
                      })
                    }
                    className="mt-1 h-4 w-4 accent-stone-900"
                  />
                  <div className="text-sm">
                    <p className="font-medium text-stone-900">{day.label}</p>
                    <p className="text-stone-600">AM: {day.skincareAm}</p>
                    <p className="text-stone-600">PM: {day.skincarePm}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{day.dietNote}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tab 4: Privacy & Consents */}
      {activeTab === "consent" && (
        <section className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
          <h3 className="font-serif text-lg font-semibold text-stone-900">
            Privacy &amp; Consent Settings
          </h3>
          {CONSENT_DEFINITIONS.map((c) => (
            <label
              key={c.type}
              className="flex items-start gap-3 rounded-lg border border-stone-200 p-4 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={consents[c.type]}
                onChange={() =>
                  setConsents({ ...consents, [c.type]: !consents[c.type] })
                }
                className="mt-1 h-4 w-4 accent-stone-900"
              />
              <div className="text-sm">
                <p className="font-medium text-stone-900">
                  {c.title} (v{c.version})
                </p>
                <p className="mt-1 text-stone-600">{c.description}</p>
              </div>
            </label>
          ))}
        </section>
      )}
    </div>
  );
}
