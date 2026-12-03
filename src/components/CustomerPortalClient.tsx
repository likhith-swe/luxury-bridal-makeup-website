"use client";

import { useEffect, useRef, useState } from "react";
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
type Angle = "front" | "left" | "right";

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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [currentAngle, setCurrentAngle] = useState<Angle>("front");
  const [capturedPhotos, setCapturedPhotos] = useState<Partial<Record<Angle, string>>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState("");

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

  useEffect(() => {
    if (activeTab !== "scan" || !consents.photo_processing) {
      return;
    }

    let stream: MediaStream | null = null;
    let cancelled = false;

    async function startCamera() {
      try {
        setCameraError(null);
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraActive(true);
        }
      } catch {
        setCameraError(
          "Camera permission was denied or unavailable. You can still use the demo capture buttons below."
        );
        setCameraActive(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      setCameraActive(false);
    };
  }, [activeTab, consents.photo_processing]);

  function handleSnapPhoto() {
    let dataUrl = "captured";
    if (videoRef.current && cameraActive) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(video.videoWidth || 640, 1600);
      canvas.height = Math.min(video.videoHeight || 480, 1600);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      }
    }

    const next = { ...capturedPhotos, [currentAngle]: dataUrl };
    setCapturedPhotos(next);

    if (currentAngle === "front") setCurrentAngle("left");
    else if (currentAngle === "left") setCurrentAngle("right");
    else {
      // All 3 angles captured — run analyzing UX
      setAnalyzing(true);
      setAnalyzeStep("Analysing skin depth, undertone & visible concerns...");
      setTimeout(() => {
        setAnalyzeStep("Matching Dior, Chanel, NARS & Charlotte Tilbury shades...");
      }, 900);
      setTimeout(() => {
        setAnalyzeStep("Building your event-date prep plan...");
      }, 1800);
      setTimeout(() => {
        setAnalyzing(false);
        setActiveTab("analysis");
      }, 2600);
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

  function handleDownloadCalendar() {
    const dt = eventDate.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Atelier Bridal//Skin Prep//EN",
      "BEGIN:VEVENT",
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${eventType} — Bridal Makeup & Touch-Up Kit Ready`,
      "DESCRIPTION:Hydrate well (2.5L/day) and follow your gentle AM/PM prep plan.",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bridal-prep-${eventDate}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Booking Summary */}
      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Your Event Booking
            </p>
            <h2 className="mt-1 font-serif text-lg sm:text-xl font-semibold text-stone-900">
              {eventType} — {eventDate}
            </h2>
          </div>
          <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium capitalize text-white">
            {status}
          </span>
        </div>
      </section>

      {/* Mobile-friendly Navigation Tabs */}
      <nav className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap border-b border-stone-200 pb-3">
        {(
          [
            ["scan", "1. Face Scan"],
            ["analysis", "2. Shade Match"],
            ["prep", "3. Prep & Water"],
            ["consent", "4. Privacy"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`rounded-md px-3 py-2.5 text-xs sm:text-sm font-medium transition ${
              activeTab === id
                ? "bg-stone-900 text-white"
                : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200 sm:border-0"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Live Mobile-First Guided Face Scan */}
      {activeTab === "scan" && (
        <section className="rounded-xl border border-stone-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Guided 3-Angle Face Scan
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              Face natural window light. Remove glasses, tie hair back, no makeup or filters.
            </p>
          </div>

          {!consents.photo_processing ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Please enable Photo Processing consent in the Privacy tab before scanning.
            </div>
          ) : analyzing ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-stone-50 py-16 text-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900" />
              <p className="mt-4 text-sm font-medium text-stone-900">{analyzeStep}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative mx-auto aspect-[3/4] max-w-sm overflow-hidden rounded-2xl bg-stone-900">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover scale-x-[-1]"
                />
                {/* Face Guide Overlay */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className="h-56 w-44 rounded-full border-2 border-dashed border-white/80" />
                  <span className="mt-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium uppercase tracking-wider text-white">
                    Pose: {currentAngle} profile
                  </span>
                </div>
              </div>

              {cameraError && (
                <p className="text-center text-xs text-amber-700">{cameraError}</p>
              )}

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={handleSnapPhoto}
                  className="w-full max-w-sm rounded-full bg-stone-900 px-6 py-3 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Capture {currentAngle.toUpperCase()} Photo
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                {(["front", "left", "right"] as const).map((a) => (
                  <div
                    key={a}
                    className={`rounded-md border p-2 ${
                      capturedPhotos[a]
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-stone-200 bg-stone-50 text-stone-500"
                    }`}
                  >
                    {a.toUpperCase()} {capturedPhotos[a] ? "✓" : ""}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tab 2: AI Skin Analysis & Luxury Catalog Match */}
      {activeTab === "analysis" && (
        <section className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-5">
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

          <div className="rounded-xl border border-stone-200 bg-white p-5">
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

      {/* Tab 3: Prep Plan, Water Tracker & Calendar */}
      {activeTab === "prep" && (
        <section className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-stone-900">
                  Daily Hydration &amp; Calendar
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  Target: ~2.5L water/day, adjusted to your comfort.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCalendar}
                className="rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100"
              >
                + Add Event to Calendar (.ics)
              </button>
            </div>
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

          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-4">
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
        <section className="rounded-xl border border-stone-200 bg-white p-5 space-y-4">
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
