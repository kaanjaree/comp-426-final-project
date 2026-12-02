
"use client";

import { useState } from "react";
import ProfileMenu from "@/components/ProfileMenu";
import { api } from "@/utils/trpc/api";

type RecipeTab = "all" | "recommended" | "saved";

export default function RecipesClient() {
  const [activeTab, setActiveTab] = useState<RecipeTab>("all");
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

  const {
    data: allRecipes = [],
    isLoading: isLoadingRecipes,
    error: recipesError,
  } = api.recipes.list.useQuery();

  const {
    data: recommendations = [],
    isLoading: isLoadingRecommendations,
  } = api.recipes.recommend.useQuery();

  const {
    data: savedRecipes = [],
    isLoading: isLoadingSaved,
  } = api.recipes.listSaved.useQuery();

  // Get the current user's household
  const { data: currentHousehold, isLoading: isLoadingHousehold } =
    api.household.getCurrent.useQuery();

  // Get full details for the selected recipe
  const {
    data: recipeDetails,
    isLoading: isLoadingRecipeDetails,
    error: recipeDetailsError,
  } = api.recipes.get.useQuery(
    {
      recipeId: selectedRecipeId ?? "",
      householdId: currentHousehold?.id ?? "",
    },
    {
      enabled: Boolean(selectedRecipeId && currentHousehold?.id),
    },
  );

  const utils = api.useUtils();

  // Save a recipe
  const saveRecipe = api.recipes.save.useMutation({
    onSuccess: async () => {
      await utils.recipes.listSaved.invalidate();
    },
  });

  // Remove a recipe from saved recipes
  const unsaveRecipe = api.recipes.unsave.useMutation({
    onSuccess: async () => {
      await utils.recipes.listSaved.invalidate();
    },
  });

  const savedIds = new Set(savedRecipes.map((recipe) => recipe.id));

  const displayedRecipes =
    activeTab === "recommended"
      ? recommendations
      : activeTab === "saved"
        ? savedRecipes
        : allRecipes;

  const isLoading =
    activeTab === "recommended"
      ? isLoadingRecommendations
      : activeTab === "saved"
        ? isLoadingSaved
        : isLoadingRecipes;

  const currentError = activeTab === "all" ? recipesError : null;

  const selectedRecipe = allRecipes.find(
    (recipe) => recipe.id === selectedRecipeId,
  );

  // Toggle whether a recipe is saved
  const toggleSaved = (recipeId: string) => {
    if (savedIds.has(recipeId)) {
      unsaveRecipe.mutate({ recipeId });
    } else {
      saveRecipe.mutate({ recipeId });
    }
  };

  const isSavingOrUnsaving =
    saveRecipe.isPending || unsaveRecipe.isPending;

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292D29]">
      {/* Navigation */}
      <aside className="fixed left-0 top-0 z-10 hidden h-screen w-64 border-r border-[#EAE8E1] bg-white px-6 py-8 md:flex md:flex-col">
        <a href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FD7979] text-xl">
            🥬
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FridgeFriend</h1>
            <p className="text-xs text-gray-400">
              A fresher way to manage food
            </p>
          </div>
        </a>

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
          Workspace
        </p>

        <nav className="space-y-2">
          <a
            href="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>▦</span> Dashboard
          </a>

          <a
            href="/inventory"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>▤</span> My Inventory
          </a>

          <a
            href="/recipes"
            className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 font-semibold text-[#E66F6F]"
          >
            <span>♨</span> Recipes
          </a>

          <a
            href="/meal-planner"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>▣</span> Meal Planner
          </a>
        </nav>

        <div className="mt-auto rounded-2xl bg-[#F3F6EE] p-5">
          <p className="text-sm font-semibold text-[#53634B]">
            A little less waste 🌱
          </p>
          <p className="mt-2 text-xs leading-5 text-[#77846F]">
            Find delicious ways to use the ingredients you already have.
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="md:ml-64">
        <header className="flex items-center justify-between border-b border-[#EAE8E1] bg-white px-6 py-5 md:px-10">
          <div>
            <p className="text-xs text-gray-400">HOUSEHOLD WORKSPACE</p>
            <p className="mt-1 text-sm font-semibold">My Kitchen</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">My Household</p>
              <p className="text-xs text-gray-400">Personal workspace</p>
            </div>
            <ProfileMenu />
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
          {selectedRecipe ? (
            /* Recipe details */
            <>
              <button
                onClick={() => setSelectedRecipeId(null)}
                className="mb-8 text-sm font-semibold text-[#E57972] hover:underline"
              >
                ← Back to recipes
              </button>

              <section className="rounded-2xl border border-[#ECEAE3] bg-white p-6 md:p-10">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-medium text-[#D47D6C]">
                      FRIDGEFRIEND RECIPE
                    </p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight">
                      {recipeDetails?.title ?? selectedRecipe.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">
                      {selectedRecipe.description}
                    </p>
                    <p className="mt-4 text-sm text-gray-400">
                      ⏱{" "}
                      {recipeDetails?.prepTimeMinutes ??
                        selectedRecipe.prepTimeMinutes}{" "}
                      minutes
                    </p>
                  </div>

                  <button
                    onClick={() => toggleSaved(selectedRecipe.id)}
                    disabled={isSavingOrUnsaving}
                    className={`rounded-xl px-5 py-3 text-sm font-semibold ${
                      savedIds.has(selectedRecipe.id)
                        ? "bg-[#F3F6EE] text-[#637B59]"
                        : "bg-[#FD7979] text-white hover:bg-[#EB6868]"
                    }`}
                  >
                    {savedIds.has(selectedRecipe.id)
                      ? "✓ Saved · Remove"
                      : "♡ Save recipe"}
                  </button>
                </div>

                {isLoadingHousehold || isLoadingRecipeDetails ? (
                  <div className="mt-10 rounded-xl bg-[#FAF9F6] p-8 text-center text-sm text-gray-400">
                    Loading recipe details and checking your inventory...
                  </div>
                ) : !currentHousehold ? (
                  <div className="mt-10 rounded-xl bg-[#FAF9F6] p-8 text-center text-sm text-gray-500">
                    You need to belong to a household to check ingredient
                    availability.
                  </div>
                ) : recipeDetailsError ? (
                  <div className="mt-10 rounded-xl bg-[#FAF9F6] p-8 text-center text-sm text-red-500">
                    Unable to load recipe details. Please try again.
                  </div>
                ) : recipeDetails ? (
                  <div className="mt-10 grid gap-10 md:grid-cols-2">
                    {/* Ingredients */}
                    <div>
                      <h3 className="text-lg font-bold">Ingredients</h3>
                      <p className="mt-1 text-sm text-gray-400">
                        See what you have and what you still need
                      </p>

                      <div className="mt-5 space-y-3">
                        {recipeDetails.ingredients.map((ingredient, index) => (
                          <div
                            key={`${ingredient.name}-${index}`}
                            className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] p-4"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="text-xl">🥬</span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold">
                                  {ingredient.name}
                                </p>
                                {ingredient.isOptional && (
                                  <p className="text-xs text-gray-400">
                                    Optional
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-sm text-gray-500">
                                {Number(ingredient.quantity)} {ingredient.unit}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  ingredient.inInventory
                                    ? "bg-[#E8F1E3] text-[#536F49]"
                                    : "bg-[#FCEBEC] text-[#C45F5F]"
                                }`}
                              >
                                {ingredient.inInventory
                                  ? "✓ In inventory"
                                  : "Missing"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Instructions */}
                    <div>
                      <h3 className="text-lg font-bold">Instructions</h3>
                      <p className="mt-1 text-sm text-gray-400">
                        Follow these steps to prepare your meal
                      </p>

                      <div className="mt-5 rounded-xl bg-[#F3F6EE] p-6">
                        <p className="whitespace-pre-line text-sm leading-7 text-[#53634B]">
                          {recipeDetails.instructions}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>
            </>
          ) : (
            <>
              {/* Welcome */}
              <section>
                <p className="text-sm font-medium text-[#D47D6C]">
                  MADE FOR YOUR KITCHEN
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                  Discover recipes 🍳
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500">
                  Find something delicious to make with the ingredients you
                  already have. Save your favorites and make the most of
                  your groceries.
                </p>
              </section>

              {/* Recipe tabs */}
              <section className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    activeTab === "all"
                      ? "bg-[#FD7979] text-white"
                      : "border border-[#ECEAE3] bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  All recipes
                </button>

                <button
                  onClick={() => setActiveTab("recommended")}
                  className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    activeTab === "recommended"
                      ? "bg-[#FD7979] text-white"
                      : "border border-[#ECEAE3] bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  ✨ For my kitchen
                </button>

                <button
                  onClick={() => setActiveTab("saved")}
                  className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    activeTab === "saved"
                      ? "bg-[#FD7979] text-white"
                      : "border border-[#ECEAE3] bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  ♡ Saved recipes
                </button>
              </section>

              {/* Recipe count */}
              <div className="mt-8 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">
                    {activeTab === "all"
                      ? "All recipes"
                      : activeTab === "recommended"
                        ? "Recommended for you"
                        : "Your saved recipes"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-400">
                    {isLoading
                      ? "Loading recipes..."
                      : `${displayedRecipes.length} recipes`}
                  </p>
                </div>
              </div>

              {/* Recipe cards */}
              {isLoading ? (
                <div className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-10 text-center text-sm text-gray-400">
                  Loading recipes...
                </div>
              ) : currentError ? (
                <div className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-10 text-center text-sm text-red-500">
                  Unable to load recipes. Please try again.
                </div>
              ) : displayedRecipes.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-10 text-center">
                  <p className="text-3xl">🍽️</p>
                  <h3 className="mt-3 font-semibold">
                    {activeTab === "saved"
                      ? "No saved recipes yet"
                      : "No recipes found"}
                  </h3>
                  <p className="mt-2 text-sm text-gray-400">
                    {activeTab === "saved"
                      ? "Save recipes you love and find them here later."
                      : "Add some groceries to your inventory to get started."}
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {displayedRecipes.map((recipe) => {
                    const isSaved = savedIds.has(recipe.id);

                    const recommendation =
                      activeTab === "recommended"
                        ? recommendations.find((item) => item.id === recipe.id)
                        : null;

                    return (
                      <article
                        key={recipe.id}
                        className="flex flex-col rounded-2xl border border-[#ECEAE3] bg-white p-6 transition hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F6EE] text-2xl">
                            🍽️
                          </div>

                          <button
                            onClick={() => toggleSaved(recipe.id)}
                            disabled={isSavingOrUnsaving}
                            aria-label={
                              isSaved ? "Unsave recipe" : "Save recipe"
                            }
                            className={`rounded-full px-3 py-2 text-lg transition ${
                              isSaved
                                ? "bg-[#FCEBEC] text-[#E66F6F]"
                                : "bg-[#FAF9F6] text-gray-400 hover:bg-[#FCEBEC] hover:text-[#E66F6F]"
                            }`}
                          >
                            {isSaved ? "♥" : "♡"}
                          </button>
                        </div>

                        <button
                          onClick={() => setSelectedRecipeId(recipe.id)}
                          className="mt-5 text-left text-lg font-bold hover:text-[#E57972]"
                        >
                          {recipe.title}
                        </button>

                        <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
                          {recipe.description}
                        </p>

                        <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                          <span>⏱</span>
                          <span>{recipe.prepTimeMinutes} minutes</span>
                        </div>

                        {recommendation && (
                          <div className="mt-5 rounded-xl bg-[#F3F6EE] p-4">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-[#53634B]">
                                {recommendation.matchPercentage}% match
                              </p>
                              <span className="text-xs text-[#77846F]">
                                ✨
                              </span>
                            </div>

                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                              <div
                                className="h-full rounded-full bg-[#8DA47E]"
                                style={{
                                  width: `${recommendation.matchPercentage}%`,
                                }}
                              />
                            </div>

                            <p className="mt-3 text-xs text-[#77846F]">
                              {recommendation.matchedIngredients} of{" "}
                              {recommendation.totalIngredients} required
                              ingredients available
                            </p>

                            {recommendation.expiringIngredients > 0 && (
                              <p className="mt-2 text-xs font-medium text-[#B77A37]">
                                ⏳ Uses {recommendation.expiringIngredients}{" "}
                                ingredient(s) expiring soon
                              </p>
                            )}

                            {recommendation.missingIngredients > 0 && (
                              <p className="mt-2 text-xs text-gray-500">
                                {recommendation.missingIngredients} ingredients
                                still needed
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-auto space-y-2 pt-5">
                          <button
                            onClick={() => setSelectedRecipeId(recipe.id)}
                            className="w-full rounded-xl border border-[#ECEAE3] px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9F6]"
                          >
                            View recipe →
                          </button>

                          <button
                            onClick={() => toggleSaved(recipe.id)}
                            disabled={isSavingOrUnsaving}
                            className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                              isSaved
                                ? "bg-[#F3F6EE] text-[#637B59] hover:bg-[#FCEBEC] hover:text-[#C45F5F]"
                                : "bg-[#FD7979] text-white hover:bg-[#EB6868]"
                            }`}
                          >
                            {isSaved ? "✓ Saved · Remove" : "♡ Save recipe"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          <footer className="py-8 text-center text-xs text-gray-400">
            FridgeFriend · A fresher way to manage food
          </footer>
        </div>
      </div>
    </main>
  );
}
