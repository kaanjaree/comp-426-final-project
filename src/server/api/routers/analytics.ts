import { db } from "@/db";
import { findHouseholdId } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { MonthSelection } from "@/server/models/inputs";
import { getMonthRange } from "@/utils/months";

const getFoodWaste = protectedProcedure.query(async ({ ctx }) => {
  const { subject } = ctx;
  const householdId = await findHouseholdId(subject.id);

  if (!householdId) return { totalEntries: 0 };

  const wasteLogs = await db.query.wasteLogs.findMany({
    columns: { id: true },
    where: { householdId },
  });

  return { totalEntries: wasteLogs.length };
});

// The trend chart calls this once per month
const monthlySummary = protectedProcedure
  .input(MonthSelection)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { month } = input;

    const householdId = await findHouseholdId(subject.id, input.householdId);

    if (!householdId) {
      return { month, totalSpent: 0, totalWasteRecords: 0, wasteByReason: {} };
    }

    const { start, end } = getMonthRange(month);

    const purchases = await db.query.groceryPurchases.findMany({
      columns: { totalCost: true },
      where: { householdId, purchasedAt: { gte: start, lt: end } },
    });

    const wasteLogs = await db.query.wasteLogs.findMany({
      columns: { reason: true },
      where: { householdId, wastedAt: { gte: start, lt: end } },
    });

    // Add up in cents so decimal amounts don't pick up rounding errors
    let totalCents = 0;
    for (const purchase of purchases) {
      totalCents += Math.round(Number(purchase.totalCost) * 100);
    }

    const wasteByReason: Record<string, number> = {};
    for (const log of wasteLogs) {
      wasteByReason[log.reason] = (wasteByReason[log.reason] ?? 0) + 1;
    }

    return {
      month,
      totalSpent: totalCents / 100,
      totalWasteRecords: wasteLogs.length,
      wasteByReason,
    };
  });

export const analyticsApiRouter = createTRPCRouter({
  getFoodWaste: getFoodWaste,
  monthlySummary: monthlySummary,
});
