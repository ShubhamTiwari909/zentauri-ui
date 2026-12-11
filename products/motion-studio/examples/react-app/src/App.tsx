import { useState } from "react";
// Copied from the Pricing card export (React, Tailwind, Motion, TypeScript), as its README says.
import PricingCard from "./exported/PricingCard";

const FEATURES = [
  ["Notebooks", "Unlimited", "Unlimited"],
  ["Offline editing", "Yes", "Yes"],
  ["Shared notebooks", "3", "Unlimited"],
  ["Version history", "30 days", "Forever"],
];

/** A plain comparison table: switching to it unmounts the animated card, which cleans up. */
function Comparison() {
  return (
    <table className="w-full max-w-3xl border-collapse text-left">
      <thead>
        <tr className="border-b border-stone-300 font-sans">
          <th className="py-3">Feature</th>
          <th className="py-3">Free</th>
          <th className="py-3">Studio</th>
        </tr>
      </thead>
      <tbody>
        {FEATURES.map(([feature, free, studio]) => (
          <tr key={feature} className="border-b border-stone-200">
            <td className="py-3">{feature}</td>
            <td className="py-3">{free}</td>
            <td className="py-3">{studio}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function App() {
  const [view, setView] = useState<"plan" | "compare">("plan");
  const choice = (value: typeof view, label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => setView(value)}
      className="rounded-md px-4 py-2 font-sans text-sm font-semibold aria-pressed:bg-stone-900 aria-pressed:text-white"
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">
      <header className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
        <a href="/" className="font-sans text-lg font-bold">
          Paperwing
        </a>
        <nav aria-label="Main" className="flex gap-5 font-sans text-sm">
          <a href="#notes">Notes</a>
          <a href="#pricing" aria-current="page">
            Pricing
          </a>
        </nav>
      </header>

      <main id="pricing">
        <div className="mx-auto max-w-5xl px-6 pt-12">
          <h1 className="text-4xl font-bold">Pricing</h1>
          <p className="mt-3 max-w-prose text-lg">
            Paperwing is a made-up notes app. This page renders an exported animation component
            inside an ordinary React app.
          </p>
          <div className="mt-8 inline-flex gap-1 rounded-lg border border-stone-300 p-1">
            {choice("plan", "The Studio plan")}
            {choice("compare", "Compare plans")}
          </div>
        </div>

        {/* The exported stage is a fixed 1440 × 900 artboard: centre it, and crop it on narrow windows. */}
        <div className="mt-8 flex justify-center overflow-hidden bg-stone-100">
          {view === "plan" ? (
            <PricingCard />
          ) : (
            <div className="w-full px-6 py-12">
              <Comparison />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
