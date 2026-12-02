
"use client";

import { useState } from "react";
import ProfileMenu from "@/components/ProfileMenu";
import { api } from "@/utils/trpc/api";

function getWeekStart(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());
  return result;
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatWeekday(date: Date) {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

function formatMonthDay(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

const mealTypes = [
  { value: "breakfast", label: "Breakfast", emoji: "🌅" },
  { value: "lunch", label: "Lunch", emoji: "🥗" },
  { value: "dinner", label: "Dinner", emoji: "🍽️" },
];

export default function MealPlannerClient() {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [selectedMealType, setSelectedMealType] = useState("dinner");
  const [selectedRecipeId, setSelectedRecipeId] = useState("");

  const utils = api.useUtils();

  const householdQuery = api.household.getCurrent.useQuery();
  const householdId = householdQuery.data?.id;

  const recipesQuery = api.recipes.list.useQuery();

  const startDate = formatDate(weekStart);
  const endDate = formatDate(
    new Date(
      weekStart.getFullYear(),
      weekStart.getMonth(),
      weekStart.getDate() + 6,
    ),
  );

  const mealPlansQuery = api.mealPlans.list.useQuery(
    {
      householdId: householdId ?? "",
      startDate,
      endDate,
    },
    {
      enabled: !!householdId,
    },
  );

  const createMeal = api.mealPlans.create.useMutation({
    onSuccess: async () => {
      await utils.mealPlans.list.invalidate();
      setSelectedRecipeId("");
    },
  });

  const deleteMeal = api.mealPlans.delete.useMutation({
    onSuccess: async () => {
      await utils.mealPlans.list.invalidate();
    },
  });

  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return date;
  });

  const goToWeek = (direction: number) => {
    const nextWeek = new Date(weekStart);
    nextWeek.setDate(nextWeek.getDate() + direction * 7);
    setWeekStart(nextWeek);
  };

  const handleCreateMeal = () => {
    if (!householdId || !selectedRecipeId) return;

    createMeal.mutate({
      householdId,
      recipeId: selectedRecipeId,
      plannedFor: selectedDate,
      mealType: selectedMealType,
    });
  };

  const mealPlans = mealPlansQuery.data?.mealPlans ?? [];
  const recipes = recipesQuery.data ?? [];

  const selectedRecipe = recipes.find(
    (recipe) => recipe.id === selectedRecipeId,
  );

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292D29]">
      {/* Sidebar */}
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
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            <span>♨</span> Recipes
          </a>
          <a
            href="/meal-planner"
            className="flex items-center gap-3 rounded-xl bg-[#FFF0ED] px-4 py-3 text-sm font-semibold text-[#E66F6F]"
          >
            <span>▣</span> Meal Planner
          </a>
        </nav>

        <div className="mt-auto rounded-2xl bg-[#F3F6EE] p-5">
          <p className="text-sm font-semibold text-[#53634B]">
            A little less waste 🌱
          </p>
          <p className="mt-2 text-xs leading-5 text-[#77846F]">
            Plan your meals and make the most of every ingredient.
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
          {/* Page heading */}
          <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-[#D47D6C]">
                PLAN AHEAD, EAT WELL
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                Meal Planner 📅
              </h2>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Organize your meals for the week using your favorite recipes.
              </p>
            </div>
            <button
              onClick={() => {
                setSelectedDate(formatDate(new Date()));
                setSelectedMealType("dinner");
                setSelectedRecipeId("");
                document
                  .getElementById("add-meal")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EB6868]"
            >
              + Plan a meal
            </button>
          </section>

          {/* Week navigation */}
          <section className="mt-10 rounded-2xl border border-[#ECEAE3] bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold">Your weekly plan</h3>
                <p className="mt-1 text-sm text-gray-400">
                  {formatMonthDay(weekDates[0])} –{" "}
                  {formatMonthDay(weekDates[6])},{" "}
                  {weekDates[6].getFullYear()}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => goToWeek(-1)}
                  className="rounded-lg border border-[#ECEAE3] px-4 py-2 text-sm hover:bg-gray-50"
                >
                  ← Previous
                </button>
                <button
                  onClick={() => {
                    const currentWeek = getWeekStart(new Date());
                    setWeekStart(currentWeek);
                    setSelectedDate(formatDate(new Date()));
                  }}
                  className="rounded-lg border border-[#ECEAE3] px-4 py-2 text-sm hover:bg-gray-50"
                >
                  Today
                </button>
                <button
                  onClick={() => goToWeek(1)}
                  className="rounded-lg border border-[#ECEAE3] px-4 py-2 text-sm hover:bg-gray-50"
                >
                  Next →
                </button>
              </div>
            </div>

            {/* Days */}
            <div className="mt-6 grid grid-cols-7 gap-2">
              {weekDates.map((date) => {
                const dateString = formatDate(date);
                const isSelected = selectedDate === dateString;
                const isToday = formatDate(new Date()) === dateString;

                return (
                  <button
                    key={dateString}
                    onClick={() => setSelectedDate(dateString)}
                    className={`rounded-xl border p-2 text-center transition sm:p-4 ${
                      isSelected
                        ? "border-[#FD7979] bg-[#FFF0ED] text-[#D96565]"
                        : "border-[#ECEAE3] hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <p className="text-xs font-medium">
                      {formatWeekday(date)}
                    </p>
                    <p className="mt-2 text-lg font-bold">
                      {date.getDate()}
                    </p>
                    {isToday && (
                      <p className="mt-1 text-[10px] font-semibold">Today</p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected day meals */}
            <div className="mt-8">
              <h4 className="font-bold">
                Meals for{" "}
                {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                  "en-US",
                  { weekday: "long", month: "long", day: "numeric" },
                )}
              </h4>

              {mealPlansQuery.isLoading ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  Loading your meal plan...
                </p>
              ) : mealPlansQuery.error ? (
                <p className="py-8 text-center text-sm text-red-500">
                  Unable to load your meal plan.
                </p>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {mealTypes.map((mealType) => {
                    const mealsForType = mealPlans.filter(
                      (meal) =>
                        formatDate(new Date(meal.plannedFor)) === selectedDate &&
                        meal.mealType.toLowerCase() === mealType.value,
                    );

                    return (
                      <div
                        key={mealType.value}
                        className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-4"
                      >
                        <div className="flex items-center gap-2">
                          <span>{mealType.emoji}</span>
                          <h5 className="text-sm font-semibold">
                            {mealType.label}
                          </h5>
                        </div>

                        {mealsForType.length === 0 ? (
                          <button
                            onClick={() => {
                              setSelectedMealType(mealType.value);
                              document
                                .getElementById("add-meal")
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="mt-4 w-full rounded-lg border border-dashed border-[#D9D5CA] py-4 text-xs text-gray-400 transition hover:border-[#FD7979] hover:text-[#D96565]"
                          >
                            + Add a meal
                          </button>
                        ) : (
                          <div className="mt-3 space-y-2">
                            {mealsForType.map((meal) => (
                              <div
                                key={meal.id}
                                className="flex items-center justify-between gap-2 rounded-lg bg-white p-3"
                              >
                                <a
                                  href={`/recipes?recipeId=${meal.recipeId}`}
                                  className="text-sm font-medium text-[#53634B] hover:underline"
                                >
                                  {meal.recipeTitle}
                                </a>
                                <button
                                  onClick={() =>
                                    deleteMeal.mutate({
                                      mealPlanId: meal.id,
                                    })
                                  }
                                  disabled={deleteMeal.isPending}
                                  className="shrink-0 text-xs text-gray-400 hover:text-red-500"
                                  title="Remove meal"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Add meal */}
          <section
            id="add-meal"
            className="mt-8 rounded-2xl border border-[#ECEAE3] bg-white p-6"
          >
            <h3 className="text-lg font-bold">Add a meal</h3>
            <p className="mt-1 text-sm text-gray-400">
              Choose a recipe, date, and meal type.
            </p>

            {householdQuery.isLoading || recipesQuery.isLoading ? (
              <p className="mt-6 text-sm text-gray-400">Loading...</p>
            ) : !householdId ? (
              <p className="mt-6 text-sm text-red-500">
                No household found for your account.
              </p>
            ) : recipesQuery.error ? (
              <p className="mt-6 text-sm text-red-500">
                Unable to load recipes.
              </p>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Recipe
                  </label>
                  <select
                    value={selectedRecipeId}
                    onChange={(event) =>
                      setSelectedRecipeId(event.target.value)
                    }
                    className="w-full rounded-xl border border-[#EAE8E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                  >
                    <option value="">Choose a recipe</option>
                    {recipes.map((recipe) => (
                      <option key={recipe.id} value={recipe.id}>
                        {recipe.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(event) => setSelectedDate(event.target.value)}
                    className="w-full rounded-xl border border-[#EAE8E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Meal
                  </label>
                  <select
                    value={selectedMealType}
                    onChange={(event) => setSelectedMealType(event.target.value)}
                    className="w-full rounded-xl border border-[#EAE8E1] bg-white px-4 py-3 text-sm outline-none focus:border-[#FD7979]"
                  >
                    {mealTypes.map((mealType) => (
                      <option key={mealType.value} value={mealType.value}>
                        {mealType.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    onClick={handleCreateMeal}
                    disabled={!selectedRecipeId || createMeal.isPending}
                    className="w-full rounded-xl bg-[#FD7979] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EB6868] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {createMeal.isPending ? "Adding..." : "Add to meal plan"}
                  </button>
                </div>
              </div>
            )}

            {selectedRecipe && (
              <p className="mt-4 text-xs text-gray-400">
                Selected: {selectedRecipe.title}
              </p>
            )}

            {createMeal.error && (
              <p className="mt-4 text-sm text-red-500">
                {createMeal.error.message}
              </p>
            )}

            {createMeal.isSuccess && (
              <p className="mt-4 text-sm text-green-700">
                Meal added to your plan!
              </p>
            )}

            {deleteMeal.error && (
              <p className="mt-4 text-sm text-red-500">
                {deleteMeal.error.message}
              </p>
            )}
          </section>

          <footer className="py-8 text-center text-xs text-gray-400">
            FridgeFriend · A fresher way to manage food
          </footer>
        </div>
      </div>
    </main>
  );
}
