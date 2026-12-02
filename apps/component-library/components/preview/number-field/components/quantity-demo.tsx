"use client";

import { useState } from "react";
import {
  NumberField,
  numberFieldAppearances,
  type NumberFieldAppearance,
  type NumberFieldValue,
} from "@zentauri-ui/zentauri-components/ui/number-field";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

function quantityExample(appearance: NumberFieldAppearance) {
  return `"use client";

import { useState } from "react";
import { NumberField, type NumberFieldValue } from "@zentauri-ui/zentauri-components/ui/number-field";

export default function Quantity() {
  const [quantity, setQuantity] = useState<NumberFieldValue>(2);

  return (
    <NumberField
      appearance="${appearance}"
      label="Quantity"
      description="Choose 1 to 12 whole boxes."
      name="quantity"
      inputMode="numeric"
      value={quantity}
      onValueChange={(next) => setQuantity(next === null ? null : Math.round(next))}
      min={1}
      max={12}
      step={1}
    />
  );
}`;
}

const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const boxPrice = 16;

export function QuantityDemo() {
  const [appearance, setAppearance] =
    useState<NumberFieldAppearance>("default");
  const [quantity, setQuantity] = useState<NumberFieldValue>(2);

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as NumberFieldAppearance)
          }
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {numberFieldAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={quantityExample(appearance)}>
        <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-6 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50">
          <h3 className="font-semibold">Packing boxes</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            $16.00 per box
          </p>
          <NumberField
            appearance={appearance}
            className="mt-4"
            label="Quantity"
            description="Choose 1 to 12 whole boxes."
            inputMode="numeric"
            value={quantity}
            onValueChange={(next) =>
              setQuantity(next === null ? null : Math.round(next))
            }
            min={1}
            max={12}
            step={1}
          />
          <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <span className="text-sm font-medium">Subtotal</span>
            <output
              aria-label="Subtotal"
              className="text-lg font-semibold tabular-nums"
            >
              {priceFormat.format((quantity ?? 0) * boxPrice)}
            </output>
          </div>
        </div>
      </PreviewCodeShowcase>
    </div>
  );
}
