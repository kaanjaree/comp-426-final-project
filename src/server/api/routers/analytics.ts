
import { db } from "@/db";
import {
  householdMembers,
  wasteLogs,
  inventoryItems,
} from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { eq, sql } from "drizzle-orm";

export const analyticsApiRouter = createTRPCRouter({
  getFoodWaste: protectedProcedure.query(async ({ ctx }) => {
    const membership = await db
      .select({ householdId: householdMembers.householdId })
      .from(householdMembers)
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    if (membership.length === 0) {
      return {
        totalEntries: 0,
        quantitiesByUnit: [],
      };
    }

    const wasteData = await db
      .select({
        unit: inventoryItems.unit,
        totalQuantity: sql<string>`sum(${wasteLogs.quantityWasted})`,
        totalEntries: sql<number>`count(${wasteLogs.id})`,
      })
      .from(wasteLogs)
      .innerJoin(
        inventoryItems,
        eq(wasteLogs.inventoryItemId, inventoryItems.id),
      )
      .where(eq(wasteLogs.householdId, membership[0].householdId))
      .groupBy(inventoryItems.unit);

    return {
      totalEntries: wasteData.reduce(
        (total, item) => total + Number(item.totalEntries),
        0,
      ),
      quantitiesByUnit: wasteData.map((item) => ({
        unit: item.unit,
        quantity: Number(item.totalQuantity),
      })),
    };
  }),
});
