"use client";

import { useEffect, useState } from "react";

import RecipeCard from "@/components/RecipeCard";
import RecipeFilterBar, {
  type RecipeFilterValues,
} from "@/components/RecipeFilterBar";
import useSavedRecipes from "@/hooks/useSavedRecipes";
import { pluralize } from "@/utils/format";
import { api } from "@/utils/trpc/api";

type RecipeTab = "all" | "recommended" | "saved";

const TABS: { value: RecipeTab; label: string; heading: string }[] = [
  { value: "all", label: "All recipes", heading: "All recipes" },
  {
    value: "recommended",
    label: "✨ For my kitchen",
    heading: "Recommended for you",
  },
  { value: "saved", label: "♡ Saved recipes", heading: "Your saved recipes" },
];

// Recipes per page; must match PAGE_SIZE in the recipes router
const PAGE_SIZE = 25;

const INFINITE_OPTIONS = {
  initialCursor: 0,
  getNextPageParam: (lastPage: unknown[], pages: unknown[][]) =>
    lastPage.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
};

const NO_FILTERS: RecipeFilterValues = {
  search: "",
  cuisine: "",
  category: "",
};

export default function RecipesClient() {
  const [activeTab, setActiveTab] = useState<RecipeTab>("all");

  // `search` trails the search box by 300 ms so we don't query on every keystroke
  const [filterInputs, setFilterInputs] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timeout = setTimeout(
      () => setSearch(filterInputs.search.trim()),
      300,
    );
    return () => clearTimeout(timeout);
  }, [filterInputs.search]);

  const recipeFilters = { ...filterInputs, search };
  const hasFilters = Boolean(
    search || filterInputs.cuisine || filterInputs.category,
  );

  const {
    data: recipePages,
    isLoading: isLoadingRecipes,
    error: recipesError,
    fetchNextPage: fetchNextRecipes,
  } = api.recipes.list.useInfiniteQuery(recipeFilters, INFINITE_OPTIONS);

  const {
    data: recommendationPages,
    isLoading: isLoadingRecommendations,
    fetchNextPage: fetchNextRecommendations,
  } = api.recipes.recommend.useInfiniteQuery({}, INFINITE_OPTIONS);

  const { data: savedMatches = [], isLoading: isLoadingSaved } =
    api.recipes.recommend.useQuery({ savedOnly: true });

  const { data: totalCount } = api.recipes.count.useQuery({});
  const { data: filteredCount } = api.recipes.count.useQuery(recipeFilters);

  const { savedIds, saving, toggleSaved } = useSavedRecipes();

  const allRecipes = recipePages?.pages.flat() ?? [];
  const recommendations = recommendationPages?.pages.flat() ?? [];

  const tab = {
    all: {
      recipes: allRecipes,
      loading: isLoadingRecipes,
      count: filteredCount?.total ?? allRecipes.length,
      fetchNext: fetchNextRecipes,
    },
    recommended: {
      recipes: recommendations,
      loading: isLoadingRecommendations,
      count: totalCount?.total ?? recommendations.length,
      fetchNext: fetchNextRecommendations,
    },
    saved: {
      recipes: savedMatches,
      loading: isLoadingSaved,
      count: savedMatches.length,
      fetchNext: undefined,
    },
  }[activeTab];

  return (
    <>
      <section>
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
          Recipes
        </h2>
      </section>

      <section className="mt-8 flex flex-wrap gap-3">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setActiveTab(value)}
            className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
              activeTab === value
                ? "bg-coral-500 text-white"
                : "border border-cream-400 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {label}
          </button>
        ))}
      </section>

      {activeTab === "all" && (
        <RecipeFilterBar
          values={filterInputs}
          onChange={setFilterInputs}
          hasFilters={hasFilters}
          onClear={() => {
            setFilterInputs(NO_FILTERS);
            setSearch("");
          }}
        />
      )}

      <div className="mt-8 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">
            {TABS.find(({ value }) => value === activeTab)?.heading}
          </h3>
          <p className="mt-1 text-sm text-gray-400">
            {tab.loading
              ? "Loading recipes..."
              : `${tab.count} ${pluralize(tab.count, "recipe")}`}
          </p>
        </div>
      </div>

      {tab.loading ? (
        <div className="mt-8 rounded-2xl border border-cream-400 bg-white p-10 text-center text-sm text-gray-400">
          Loading recipes...
        </div>
      ) : activeTab === "all" && recipesError ? (
        <div className="mt-8 rounded-2xl border border-cream-400 bg-white p-10 text-center text-sm text-red-500">
          Unable to load recipes. Please try again.
        </div>
      ) : tab.recipes.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-cream-400 bg-white p-10 text-center">
          <p className="text-3xl">🍽️</p>
          <h3 className="mt-3 font-semibold">
            {activeTab === "saved"
              ? "No saved recipes yet"
              : "No recipes found"}
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            {activeTab === "saved"
              ? "Save recipes you love and find them here later."
              : activeTab === "all" && hasFilters
                ? "Try a different search or filter."
                : "Add some groceries to your inventory to get started."}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {tab.recipes.map((recipe, index) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              match={"matchPercentage" in recipe ? recipe : undefined}
              isSaved={savedIds.has(recipe.id)}
              saving={saving}
              onToggleSaved={() => toggleSaved(recipe.id)}
              href={`/recipes/${recipe.id}`}
              // The 20th card of each 25-recipe page loads the next page as it scrolls into view
              onVisible={
                tab.fetchNext && index % PAGE_SIZE === 20
                  ? () => tab.fetchNext?.()
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
