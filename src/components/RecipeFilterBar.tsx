"use client";

import { inputClassName } from "@/components/FormCard";
import { api } from "@/utils/trpc/api";

export type RecipeFilterValues = {
  search: string;
  cuisine: string;
  category: string;
};

type RecipeFilterBarProps = {
  values: RecipeFilterValues;
  onChange: (values: RecipeFilterValues) => void;
  hasFilters: boolean;
  onClear: () => void;
};

export default function RecipeFilterBar({
  values,
  onChange,
  hasFilters,
  onClear,
}: RecipeFilterBarProps) {
  const { data: filterOptions } = api.recipes.filterOptions.useQuery();

  return (
    <section className="mt-6 rounded-2xl border border-cream-400 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={values.search}
          onChange={(e) => onChange({ ...values, search: e.target.value })}
          placeholder="Search recipes"
          aria-label="Search recipes"
          className={inputClassName}
        />

        <select
          value={values.cuisine}
          onChange={(e) => onChange({ ...values, cuisine: e.target.value })}
          aria-label="Cuisine"
          className="rounded-xl border border-cream-500 bg-cream-50 px-4 py-3 text-sm outline-none focus:border-coral-500 sm:w-56"
        >
          <option value="">Any cuisine</option>
          {filterOptions?.cuisines.map((cuisine) => (
            <option key={cuisine} value={cuisine}>
              {cuisine}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["", ...(filterOptions?.categories ?? [])].map((category) => (
          <button
            key={category || "all"}
            onClick={() => onChange({ ...values, category })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              values.category === category
                ? "bg-coral-500 text-white"
                : "border border-cream-400 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {category || "All"}
          </button>
        ))}

        {hasFilters && (
          <button
            onClick={onClear}
            className="px-2 py-1.5 text-xs font-semibold text-coral-650 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
