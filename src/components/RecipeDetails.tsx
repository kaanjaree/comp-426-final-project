"use client";

import { formatQuantity } from "@/utils/format";
import { api } from "@/utils/trpc/api";

type RecipeDetailsProps = {
  recipeId: string;
  isSaved: boolean;
  saving: boolean;
  onToggleSaved: () => void;
  onBack: () => void;
};

export default function RecipeDetails({
  recipeId,
  isSaved,
  saving,
  onToggleSaved,
  onBack,
}: RecipeDetailsProps) {
  const { data: household, isLoading: isLoadingHousehold } =
    api.household.getCurrent.useQuery();

  const {
    data: details,
    isLoading: isLoadingDetails,
    error: detailsError,
  } = api.recipes.get.useQuery(
    { recipeId, householdId: household?.id ?? "" },
    { enabled: Boolean(household?.id) },
  );

  return (
    <>
      <button
        onClick={onBack}
        className="mb-8 text-sm font-semibold text-coral-700 hover:underline"
      >
        ← Back
      </button>

      <section className="rounded-2xl border border-cream-400 bg-white p-6 md:p-10">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              {details?.title ?? "Loading recipe..."}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">
              {details?.description}
            </p>
            {details && (
              <p className="mt-4 text-sm text-gray-400">
                ⏱ {details.prepTimeMinutes} minutes
              </p>
            )}
          </div>

          <button
            onClick={onToggleSaved}
            disabled={saving}
            className={`rounded-xl px-5 py-3 text-sm font-semibold ${
              isSaved
                ? "bg-sage-50 text-leaf-650"
                : "bg-coral-500 text-white hover:bg-coral-600"
            }`}
          >
            {isSaved ? "✓ Saved · Remove" : "♡ Save recipe"}
          </button>
        </div>

        {isLoadingHousehold || isLoadingDetails ? (
          <div className="mt-10 rounded-xl bg-cream-50 p-8 text-center text-sm text-gray-400">
            Loading recipe details and checking your inventory...
          </div>
        ) : !household ? (
          <div className="mt-10 rounded-xl bg-cream-50 p-8 text-center text-sm text-gray-500">
            You need to belong to a household to check ingredient availability.
          </div>
        ) : detailsError ? (
          <div className="mt-10 rounded-xl bg-cream-50 p-8 text-center text-sm text-red-500">
            Unable to load recipe details. Please try again.
          </div>
        ) : details ? (
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="text-lg font-bold">Ingredients</h3>

              <div className="mt-5 space-y-3">
                {details.ingredients.map((ingredient, index) => (
                  <div
                    key={`${ingredient.name}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-cream-50 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="text-xl">🥬</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {ingredient.name}
                        </p>
                        {ingredient.isOptional && (
                          <p className="text-xs text-gray-400">Optional</p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm text-gray-500">
                        {formatQuantity(ingredient.quantity, ingredient.unit)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          ingredient.inInventory
                            ? "bg-leaf-150 text-leaf-700"
                            : "bg-coral-100 text-coral-900"
                        }`}
                      >
                        {ingredient.inInventory ? "✓ In inventory" : "Missing"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold">Instructions</h3>

              <div className="mt-5 rounded-xl bg-sage-50 p-6">
                <p className="text-sm leading-7 whitespace-pre-line text-sage-700">
                  {details.instructions}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}
