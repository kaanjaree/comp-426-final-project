"use client";

import { useState } from "react";

import FormCard, { FormField, inputClassName } from "@/components/FormCard";
import SpendingTrendChart from "@/components/SpendingTrendChart";
import StatCard from "@/components/StatCard";
import { daysFromToday, parseDateString } from "@/utils/dates";
import { formatMoney, pluralize } from "@/utils/format";
import { formatMonth, shiftMonth, toMonthString } from "@/utils/months";
import { api } from "@/utils/trpc/api";

export default function SpendingPage() {
  const currentMonth = toMonthString();
  const [month, setMonth] = useState(currentMonth);

  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() => daysFromToday(0));

  const utils = api.useUtils();

  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
  } = api.analytics.monthlySummary.useQuery({ month });

  const {
    data: purchaseData,
    isLoading: purchasesLoading,
    error: purchasesError,
  } = api.purchases.list.useQuery({ month });

  const createPurchase = api.purchases.create.useMutation({
    onSuccess: async () => {
      await utils.purchases.list.invalidate();
      await utils.analytics.monthlySummary.invalidate();

      setShowPurchaseForm(false);
      setStoreName("");
      setTotalCost("");
      setPurchaseDate(daysFromToday(0));
    },
  });

  function handleLogPurchase() {
    // Noon on the chosen day keeps the purchase in that day (and month) in any time zone
    const purchasedAt = parseDateString(purchaseDate);
    purchasedAt.setHours(12);

    createPurchase.mutate({
      storeName: storeName.trim() || null,
      totalCost: Number(totalCost),
      purchasedAt,
    });
  }

  const purchases = purchaseData?.purchases ?? [];

  const wasteReasons = Object.entries(summary?.wasteByReason ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  const [topReason, topReasonCount = 0] = wasteReasons[0] ?? [];

  return (
    <>
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Spending
          </h2>
        </div>

        <button
          onClick={() => setShowPurchaseForm(!showPurchaseForm)}
          className="rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600"
        >
          {showPurchaseForm ? "Cancel" : "Log purchase"}
        </button>
      </section>

      {showPurchaseForm && (
        <FormCard
          title="Log a purchase"
          onSubmit={handleLogPurchase}
          onCancel={() => setShowPurchaseForm(false)}
          submitLabel="Save purchase"
          pendingLabel="Saving..."
          pending={createPurchase.isPending}
          error={createPurchase.error?.message}
        >
          <FormField label="Store (optional)" htmlFor="store-name">
            <input
              id="store-name"
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="e.g. Harris Teeter"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Total cost ($)" htmlFor="total-cost">
            <input
              id="total-cost"
              type="number"
              min="0"
              step="0.01"
              required
              value={totalCost}
              onChange={(e) => setTotalCost(e.target.value)}
              placeholder="0.00"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Purchase date" htmlFor="purchase-date">
            <input
              id="purchase-date"
              type="date"
              required
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </FormCard>
      )}

      <section className="mt-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h3 className="text-lg font-bold">{formatMonth(month)}</h3>

        <div className="flex gap-2">
          <button
            onClick={() => setMonth(shiftMonth(month, -1))}
            className="rounded-lg border border-cream-400 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            Previous
          </button>
          <button
            onClick={() => setMonth(currentMonth)}
            className="rounded-lg border border-cream-400 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            This month
          </button>
          <button
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={month >= currentMonth}
            className="rounded-lg border border-cream-400 bg-white px-4 py-2 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-6 grid gap-5 sm:grid-cols-3">
        <StatCard
          label="Spent this month"
          loading={summaryLoading}
          failed={Boolean(summaryError)}
          value={formatMoney(summary?.totalSpent ?? 0)}
          note={`From ${purchases.length} logged ${pluralize(purchases.length, "purchase")}`}
        />

        <StatCard
          label="Items wasted"
          loading={summaryLoading}
          failed={Boolean(summaryError)}
          value={summary?.totalWasteRecords ?? 0}
          note="Waste records this month"
          noteClassName="text-honey-500"
        />

        <StatCard
          label="Top waste reason"
          loading={summaryLoading}
          value={topReason ?? "None"}
          noteClassName="text-leaf-500"
          note={
            summaryLoading
              ? "Loading..."
              : topReason
                ? `${topReasonCount} ${pluralize(topReasonCount, "time")} this month`
                : "Nothing wasted this month"
          }
        />
      </section>

      {summaryError && (
        <p className="mt-4 rounded-xl bg-coral-150 p-3 text-sm text-coral-800">
          Unable to load this month&apos;s summary.
        </p>
      )}

      <section className="mt-8 grid gap-6 xl:grid-cols-5">
        <SpendingTrendChart selectedMonth={month} onSelectMonth={setMonth} />

        <div className="rounded-2xl border border-cream-400 bg-white p-6 xl:col-span-2">
          <h3 className="text-lg font-bold">Waste by reason</h3>

          {summaryLoading ? (
            <p className="py-10 text-center text-sm text-gray-400">
              Loading waste data...
            </p>
          ) : wasteReasons.length === 0 ? (
            <div className="mt-6 rounded-xl bg-sage-50 p-6 text-center">
              <p className="text-sm font-semibold text-sage-700">
                No food wasted this month
              </p>
              <p className="mt-1 text-xs text-sage-500">
                Discarded items from your inventory show up here.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {wasteReasons.map(([reason, records]) => (
                <div key={reason}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{reason}</span>
                    <span className="text-gray-500">{records}</span>
                  </div>
                  <div className="mt-2 h-2.5 rounded-full bg-cream-100">
                    <div
                      className="h-2.5 rounded-full bg-peach-600"
                      style={{ width: `${(records / topReasonCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-cream-400 bg-white p-6">
        <h3 className="text-lg font-bold">Purchases</h3>

        {purchasesLoading ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Loading purchases...
          </p>
        ) : purchasesError ? (
          <p className="mt-4 rounded-xl bg-coral-150 p-3 text-sm text-coral-800">
            Unable to load purchases.
          </p>
        ) : purchases.length === 0 ? (
          <p className="mt-6 rounded-xl bg-cream-50 p-4 text-sm text-gray-500">
            No purchases logged this month.
          </p>
        ) : (
          <div className="mt-6 divide-y divide-cream-300 rounded-xl border border-cream-300">
            {purchases.map((purchase) => (
              <div
                key={purchase.id}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-800">
                    {purchase.storeName ?? "Grocery trip"}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {purchase.purchasedAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold">
                  {formatMoney(purchase.totalCost)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
