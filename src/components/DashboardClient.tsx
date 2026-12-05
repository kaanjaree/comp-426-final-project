"use client";

import { useSyncExternalStore } from "react";

import CategoryIcon from "@/components/CategoryIcon";
import HouseholdMembers from "@/components/HouseholdMembers";
import StatCard from "@/components/StatCard";
import { daysUntil } from "@/utils/dates";
import { formatMoney, formatQuantity } from "@/utils/format";
import { toMonthString } from "@/utils/months";
import type { Subject } from "@/utils/supabase/auth";
import { api } from "@/utils/trpc/api";

type DashboardClientProps = { user: Subject };

const QUICK_ACTIONS = [
  { href: "/inventory", icon: "🛒", label: "Add groceries" },
  { href: "/recipes", icon: "🍳", label: "Find a recipe" },
  { href: "/meal-planner", icon: "📅", label: "Plan a meal" },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function subscribeToNothing() {
  return () => {};
}

function getExpirationStatus(date: string | null) {
  if (!date) return "No expiration date";

  const daysUntilExpiration = daysUntil(date);

  if (daysUntilExpiration < 0) return "Expired";
  if (daysUntilExpiration === 0) return "Today";
  if (daysUntilExpiration === 1) return "Tomorrow";
  if (daysUntilExpiration <= 3) return `In ${daysUntilExpiration} days`;

  return "Fresh";
}

function getStatusStyle(status: string) {
  if (status === "Expired") return "bg-coral-150 text-coral-800";
  if (status === "Today") return "bg-coral-50 text-coral-650";
  return "bg-honey-50 text-honey-600";
}

export default function DashboardClient({ user }: DashboardClientProps) {
  // Greet by the browser's clock; the server render uses a neutral greeting instead
  const greeting = useSyncExternalStore(
    subscribeToNothing,
    getGreeting,
    () => "Welcome back",
  );

  const { data: inventoryItems = [], isLoading: isLoadingInventory } =
    api.inventory.list.useQuery();

  const {
    data: expiringItems = [],
    isLoading: isLoadingExpiring,
    error: expiringError,
  } = api.inventory.getExpiring.useQuery();

  const {
    data: foodWasteData,
    isLoading: isLoadingFoodWaste,
    error: foodWasteError,
  } = api.analytics.getFoodWaste.useQuery();

  const {
    data: savedRecipes = [],
    isLoading: isLoadingSavedRecipes,
    error: savedRecipesError,
  } = api.recipes.listSaved.useQuery();

  const { data: monthlySummary, isLoading: isLoadingSpending } =
    api.analytics.monthlySummary.useQuery({ month: toMonthString() });

  const expiringSoonCount = expiringItems.filter((item) => {
    const days = item.expirationDate ? daysUntil(item.expirationDate) : -1;
    return days >= 0 && days <= 3;
  }).length;

  const totalWaste = foodWasteData?.totalEntries ?? 0;

  return (
    <>
      <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {greeting}!
          </h2>
        </div>

        <a
          href="/inventory"
          className="inline-flex items-center justify-center rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600"
        >
          + Add groceries
        </a>
      </section>

      <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total items"
          icon="🧺"
          iconClassName="bg-sage-100"
          loading={isLoadingInventory}
          value={inventoryItems.length}
          note="Items in your inventory"
        />

        <StatCard
          label="Expiring soon"
          icon="⏳"
          iconClassName="bg-honey-100"
          loading={isLoadingExpiring}
          value={expiringSoonCount}
          note="Within the next 3 days"
          noteClassName="text-honey-500"
        />

        <StatCard
          label="Saved recipes"
          icon="♡"
          iconClassName="bg-coral-100"
          loading={isLoadingSavedRecipes}
          failed={Boolean(savedRecipesError)}
          value={savedRecipes.length}
          note={
            savedRecipesError
              ? "Unable to load saved recipes."
              : "Recipes bookmarked"
          }
        />

        <StatCard
          label="Food waste"
          icon="🌱"
          iconClassName="bg-leaf-100"
          loading={isLoadingFoodWaste}
          failed={Boolean(foodWasteError)}
          value={totalWaste}
          noteClassName="text-leaf-500"
          note={
            isLoadingFoodWaste
              ? "Loading waste data..."
              : foodWasteError
                ? "Unable to load waste data."
                : totalWaste === 0
                  ? "No food waste recorded yet."
                  : `All time · ${monthlySummary?.totalWasteRecords ?? 0} this month`
          }
        />

        <StatCard
          label="Spent this month"
          matchIconHeight
          loading={isLoadingSpending}
          value={formatMoney(monthlySummary?.totalSpent ?? 0)}
          note="See spending details"
          href="/spending"
          className="sm:col-span-2 lg:col-span-1"
        />
      </section>

      <HouseholdMembers user={user} />

      <section className="mt-8 grid gap-6 xl:grid-cols-5">
        <div className="rounded-2xl border border-cream-400 bg-white p-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Expiration alerts</h3>
            </div>

            <a
              href="/inventory"
              className="text-sm font-semibold text-coral-700 hover:underline"
            >
              View all
            </a>
          </div>

          {isLoadingExpiring ? (
            <p className="py-10 text-center text-sm text-gray-400">
              Checking expiration dates...
            </p>
          ) : expiringError ? (
            <p className="py-10 text-center text-sm text-red-500">
              Unable to load expiration alerts.
            </p>
          ) : expiringItems.length === 0 ? (
            <div className="mt-6 rounded-xl bg-sage-50 p-6 text-center">
              <p className="text-sm font-semibold text-sage-700">
                Your groceries are looking fresh! 🌱
              </p>
              <p className="mt-1 text-xs text-sage-500">
                No expired or soon-to-expire groceries.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {expiringItems.map((item) => {
                const status = getExpirationStatus(item.expirationDate);

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-cream-300 p-4"
                  >
                    <div className="flex items-center gap-4">
                      <CategoryIcon category={item.category} large />

                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          {item.category ?? "Uncategorized"} ·{" "}
                          {formatQuantity(item.quantity, item.unit)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${getStatusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-cream-400 bg-white p-6 xl:col-span-2">
          <h3 className="text-lg font-bold">Quick actions</h3>

          <div className="mt-6 space-y-3">
            {QUICK_ACTIONS.map((action) => (
              <a
                key={action.href}
                href={action.href}
                className="flex items-center gap-4 rounded-xl bg-cream-50 p-4 transition hover:bg-cream-200"
              >
                <span className="text-2xl">{action.icon}</span>
                <div>
                  <p className="text-sm font-semibold">{action.label}</p>
                </div>
                <span className="ml-auto text-gray-400">→</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
