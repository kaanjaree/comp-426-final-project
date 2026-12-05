"use client";

import Link from "next/link";
import { InView } from "react-intersection-observer";

import { pluralize } from "@/utils/format";

export type RecipeMatch = {
  matchPercentage: number;
  matchedIngredients: number;
  totalIngredients: number;
  expiringIngredients: number;
  missingIngredients: number;
};

type RecipeCardProps = {
  recipe: {
    id: string;
    title: string;
    description: string | null;
    prepTimeMinutes: number;
  };
  match?: RecipeMatch;
  isSaved: boolean;
  saving: boolean;
  onToggleSaved: () => void;
  href: string;
  onVisible?: () => void;
};

export default function RecipeCard({
  recipe,
  match,
  isSaved,
  saving,
  onToggleSaved,
  href,
  onVisible,
}: RecipeCardProps) {
  return (
    <article className="flex flex-col rounded-2xl border border-cream-400 bg-white p-6 transition hover:shadow-sm">
      {onVisible && <InView onChange={(inView) => inView && onVisible()} />}

      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sage-50 text-2xl">
          🍽️
        </div>

        <button
          onClick={onToggleSaved}
          disabled={saving}
          aria-label={isSaved ? "Unsave recipe" : "Save recipe"}
          className={`rounded-full px-3 py-2 text-lg transition ${
            isSaved
              ? "bg-coral-100 text-coral-650"
              : "bg-cream-50 text-gray-400 hover:bg-coral-100 hover:text-coral-650"
          }`}
        >
          {isSaved ? "♥" : "♡"}
        </button>
      </div>

      <Link
        href={href}
        className="mt-5 text-left text-lg font-bold hover:text-coral-700"
      >
        {recipe.title}
      </Link>

      <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
        {recipe.description}
      </p>

      <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
        <span>⏱</span>
        <span>{recipe.prepTimeMinutes} minutes</span>
      </div>

      {match && (
        <div className="mt-5 rounded-xl bg-sage-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-sage-700">
              {match.matchPercentage}% match
            </p>
            <span className="text-xs text-sage-500">✨</span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-leaf-400"
              style={{ width: `${match.matchPercentage}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-sage-500">
            {match.matchedIngredients} of {match.totalIngredients} required
            ingredients available
          </p>

          {match.expiringIngredients > 0 && (
            <p className="mt-2 text-xs font-medium text-honey-600">
              ⏳ Uses {match.expiringIngredients}{" "}
              {pluralize(match.expiringIngredients, "ingredient")} expiring soon
            </p>
          )}

          {match.missingIngredients > 0 && (
            <p className="mt-2 text-xs text-gray-500">
              {match.missingIngredients}{" "}
              {pluralize(match.missingIngredients, "ingredient")} still needed
            </p>
          )}
        </div>
      )}

      <div className="mt-auto space-y-2 pt-5">
        <Link
          href={href}
          className="block w-full rounded-xl border border-cream-400 px-4 py-3 text-center text-sm font-semibold text-gray-600 transition hover:bg-cream-50"
        >
          View recipe →
        </Link>

        <button
          onClick={onToggleSaved}
          disabled={saving}
          className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
            isSaved
              ? "bg-sage-50 text-leaf-650 hover:bg-coral-100 hover:text-coral-900"
              : "bg-coral-500 text-white hover:bg-coral-600"
          }`}
        >
          {isSaved ? "✓ Saved · Remove" : "♡ Save recipe"}
        </button>
      </div>
    </article>
  );
}
