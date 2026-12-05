"use client";

import { formatMoney } from "@/utils/format";
import { formatMonth, shiftMonth, toMonthString } from "@/utils/months";
import { api } from "@/utils/trpc/api";

const MONTH_COUNT = 6;

type SpendingTrendChartProps = {
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
};

export default function SpendingTrendChart({
  selectedMonth,
  onSelectMonth,
}: SpendingTrendChartProps) {
  // Show the last six months, unless the selected month is older than that
  const currentMonth = toMonthString();
  const oldestRecentMonth = shiftMonth(currentMonth, -(MONTH_COUNT - 1));
  const lastMonth =
    selectedMonth >= oldestRecentMonth ? currentMonth : selectedMonth;
  const months = Array.from({ length: MONTH_COUNT }, (_, index) =>
    shiftMonth(lastMonth, index - (MONTH_COUNT - 1)),
  );

  const monthQueries = api.useQueries((t) =>
    months.map((month) => t.analytics.monthlySummary({ month })),
  );

  const loading = monthQueries.some((query) => query.isLoading);
  const highestSpent = Math.max(
    ...monthQueries.map((query) => query.data?.totalSpent ?? 0),
  );

  return (
    <div className="rounded-2xl border border-cream-400 bg-white p-6 xl:col-span-3">
      <h3 className="text-lg font-bold">Last 6 months</h3>

      {loading ? (
        <p className="py-16 text-center text-sm text-gray-400">
          Loading spending history...
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-6 gap-2 sm:gap-3">
          {monthQueries.map((query, index) => {
            const month = months[index];
            const spent = query.data?.totalSpent ?? 0;
            const wasted = query.data?.totalWasteRecords ?? 0;
            const barHeight =
              highestSpent > 0 ? (spent / highestSpent) * 100 : 0;
            const isSelected = month === selectedMonth;

            return (
              <button
                key={month}
                onClick={() => onSelectMonth(month)}
                className="flex flex-col items-center rounded-xl p-1 transition hover:bg-cream-50"
              >
                <div className="flex h-40 w-full items-end justify-center rounded-lg bg-cream-50">
                  <div
                    className={`w-full max-w-12 rounded-t-lg transition-all ${
                      isSelected ? "bg-coral-500" : "bg-coral-200"
                    }`}
                    style={{ height: `${barHeight}%` }}
                  />
                </div>
                <p
                  className={`mt-3 text-xs ${
                    isSelected
                      ? "font-semibold text-coral-650"
                      : "font-medium text-gray-600"
                  }`}
                >
                  {formatMonth(month, "short")}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {formatMoney(spent, true)}
                </p>
                <p className="mt-1 text-xs text-gray-400">{wasted} wasted</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
