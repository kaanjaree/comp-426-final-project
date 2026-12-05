"use client";

import Link from "next/link";
import { useState } from "react";

import { FormField } from "@/components/FormCard";
import { parseDateString, toDateString } from "@/utils/dates";
import { api } from "@/utils/trpc/api";

const fieldClassName =
  "w-full rounded-xl border border-cream-500 bg-white px-4 py-3 text-sm outline-none focus:border-coral-500";

function getWeekStart(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());
  return result;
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

function scrollToAddMeal() {
  document.getElementById("add-meal")?.scrollIntoView({ behavior: "smooth" });
}

const mealTypes = [
  { value: "breakfast", label: "Breakfast", emoji: "🌅" },
  { value: "lunch", label: "Lunch", emoji: "🥗" },
  { value: "dinner", label: "Dinner", emoji: "🍽️" },
];

export default function MealPlannerClient() {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  const [selectedMealType, setSelectedMealType] = useState("dinner");
  const [selectedRecipeId, setSelectedRecipeId] = useState("");

  const utils = api.useUtils();

  const householdQuery = api.household.getCurrent.useQuery();
  const householdId = householdQuery.data?.id;

  const recipesQuery = api.recipes.listTitles.useQuery();

  const startDate = toDateString(weekStart);
  const endDate = toDateString(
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
    // Select a day in the new week: today if it's this week, otherwise Sunday
    const thisWeek = getWeekStart(new Date());
    setSelectedDate(
      toDateString(
        nextWeek.getTime() === thisWeek.getTime() ? new Date() : nextWeek,
      ),
    );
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
    <>
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Meal Planner
          </h2>
        </div>
        <button
          onClick={() => {
            setSelectedDate(toDateString(new Date()));
            setSelectedMealType("dinner");
            setSelectedRecipeId("");
            scrollToAddMeal();
          }}
          className="rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral-600"
        >
          + Plan a meal
        </button>
      </section>

      <section className="mt-10 rounded-2xl border border-cream-400 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold">Your weekly plan</h3>
            <p className="mt-1 text-sm text-gray-400">
              {formatMonthDay(weekDates[0])} – {formatMonthDay(weekDates[6])},{" "}
              {weekDates[6].getFullYear()}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => goToWeek(-1)}
              className="rounded-lg border border-cream-400 px-4 py-2 text-sm hover:bg-gray-50"
            >
              ← Previous
            </button>
            <button
              onClick={() => {
                const currentWeek = getWeekStart(new Date());
                setWeekStart(currentWeek);
                setSelectedDate(toDateString(new Date()));
              }}
              className="rounded-lg border border-cream-400 px-4 py-2 text-sm hover:bg-gray-50"
            >
              Today
            </button>
            <button
              onClick={() => goToWeek(1)}
              className="rounded-lg border border-cream-400 px-4 py-2 text-sm hover:bg-gray-50"
            >
              Next →
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-2">
          {weekDates.map((date) => {
            const dateString = toDateString(date);
            const isSelected = selectedDate === dateString;
            const isToday = toDateString(new Date()) === dateString;

            return (
              <button
                key={dateString}
                onClick={() => setSelectedDate(dateString)}
                className={`rounded-xl border p-2 text-center transition sm:p-4 ${
                  isSelected
                    ? "border-coral-500 bg-coral-50 text-coral-750"
                    : "border-cream-400 hover:bg-cream-50"
                }`}
              >
                <p className="text-xs font-medium">{formatWeekday(date)}</p>
                <p className="mt-2 text-lg font-bold">{date.getDate()}</p>
                {isToday && (
                  <p className="mt-1 text-[10px] font-semibold">Today</p>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          <h4 className="font-bold">
            Meals for{" "}
            {parseDateString(selectedDate).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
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
                    meal.plannedFor === selectedDate &&
                    meal.mealType.toLowerCase() === mealType.value,
                );

                return (
                  <div
                    key={mealType.value}
                    className="rounded-xl border border-cream-400 bg-cream-50 p-4"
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
                          scrollToAddMeal();
                        }}
                        className="mt-4 w-full rounded-lg border border-dashed border-cream-700 py-4 text-xs text-gray-400 transition hover:border-coral-500 hover:text-coral-750"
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
                            <Link
                              href={`/recipes/${meal.recipeId}`}
                              className="text-sm font-medium text-sage-700 hover:underline"
                            >
                              {meal.recipeTitle}
                            </Link>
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

      <section
        id="add-meal"
        className="mt-8 rounded-2xl border border-cream-400 bg-white p-6"
      >
        <h3 className="text-lg font-bold">Add a meal</h3>

        {householdQuery.isLoading || recipesQuery.isLoading ? (
          <p className="mt-6 text-sm text-gray-400">Loading...</p>
        ) : !householdId ? (
          <p className="mt-6 text-sm text-red-500">
            No household found for your account.
          </p>
        ) : recipesQuery.error ? (
          <p className="mt-6 text-sm text-red-500">Unable to load recipes.</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <FormField label="Recipe">
              <select
                value={selectedRecipeId}
                onChange={(event) => setSelectedRecipeId(event.target.value)}
                className={fieldClassName}
              >
                <option value="">Choose a recipe</option>
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.title}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Date">
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className={fieldClassName}
              />
            </FormField>

            <FormField label="Meal">
              <select
                value={selectedMealType}
                onChange={(event) => setSelectedMealType(event.target.value)}
                className={fieldClassName}
              >
                {mealTypes.map((mealType) => (
                  <option key={mealType.value} value={mealType.value}>
                    {mealType.label}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="flex items-end">
              <button
                onClick={handleCreateMeal}
                disabled={!selectedRecipeId || createMeal.isPending}
                className="w-full rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-50"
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
    </>
  );
}
