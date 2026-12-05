import { EmptyFilter } from "drizzle-orm";

import { db } from "@/db";
import { groceryPurchases } from "@/db/schema";
import { findHouseholdId, requireHouseholdId } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { NewPurchase, PurchaseFilters } from "@/server/models/inputs";
import { getMonthRange } from "@/utils/months";

// totalCost is a decimal column (a string from the database); send a number
function toPurchase(purchase: typeof groceryPurchases.$inferSelect) {
  return { ...purchase, totalCost: Number(purchase.totalCost) };
}

const create = protectedProcedure
  .input(NewPurchase)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const householdId = await requireHouseholdId(subject.id, input.householdId);

    const [purchase] = await db
      .insert(groceryPurchases)
      .values({
        householdId,
        purchasedBy: subject.id,
        storeName: input.storeName,
        totalCost: input.totalCost.toFixed(2),
        purchasedAt: input.purchasedAt,
      })
      .returning();

    return { success: true, purchase: toPurchase(purchase) };
  });

const list = protectedProcedure
  .input(PurchaseFilters)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { month } = input;

    const householdId = await findHouseholdId(subject.id, input.householdId);

    if (!householdId) return { purchases: [] };

    const range = month ? getMonthRange(month) : null;

    const purchases = await db.query.groceryPurchases.findMany({
      where: {
        householdId,
        purchasedAt: range ? { gte: range.start, lt: range.end } : EmptyFilter,
      },
      orderBy: { purchasedAt: "desc" },
    });

    return { purchases: purchases.map(toPurchase) };
  });

export const purchasesApiRouter = createTRPCRouter({
  create: create,
  list: list,
});
