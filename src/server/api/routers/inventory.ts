import { TRPCError } from "@trpc/server";
import { EmptyFilter, eq } from "drizzle-orm";

import { db } from "@/db";
import { ingredients, inventoryItems, wasteLogs } from "@/db/schema";
import { findHouseholdId, requireHouseholdId } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  ExpiringFilters,
  InventoryFilters,
  InventoryItemIdentity,
  InventoryItemUpdate,
  NewInventoryItem,
  WastedItem,
} from "@/server/models/inputs";
import { daysFromToday, daysUntil } from "@/utils/dates";

async function requireItemHousehold(userId: string, itemId: string) {
  const item = await db.query.inventoryItems.findFirst({
    columns: { householdId: true },
    where: { id: itemId },
  });

  if (!item) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Grocery not found." });
  }

  return requireHouseholdId(userId, item.householdId);
}

const list = protectedProcedure
  .input(InventoryFilters)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { category, location, status } = input;

    const householdId = await findHouseholdId(subject.id, input.householdId);

    if (!householdId) return [];

    const items = await db.query.inventoryItems.findMany({
      where: {
        householdId,
        status: status ?? "available",
        location: location ? { ilike: location } : EmptyFilter,
        ingredient: category ? { category: { ilike: category } } : EmptyFilter,
      },
      with: { ingredient: true },
      orderBy: { expirationDate: "asc" },
    });

    return items.map(({ ingredient, ...item }) => ({
      ...item,
      name: ingredient.name,
      category: ingredient.category,
    }));
  });

const getExpiring = protectedProcedure
  .input(ExpiringFilters)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { daysAhead } = input;

    const householdId = await findHouseholdId(subject.id, input.householdId);

    if (!householdId) return [];

    const items = await db.query.inventoryItems.findMany({
      where: {
        householdId,
        status: "available",
        expirationDate: { isNotNull: true, lte: daysFromToday(daysAhead) },
      },
      with: { ingredient: true },
      orderBy: { expirationDate: "asc" },
    });

    return items.map(({ ingredient, ...item }) => ({
      ...item,
      name: ingredient.name,
      category: ingredient.category,
      daysRemaining: item.expirationDate
        ? daysUntil(item.expirationDate)
        : null,
    }));
  });

const create = protectedProcedure
  .input(NewInventoryItem)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const householdId = await requireHouseholdId(subject.id, input.householdId);

    if (input.purchaseId) {
      const purchase = await db.query.groceryPurchases.findFirst({
        where: { id: input.purchaseId, householdId },
      });

      if (!purchase) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Purchase not found.",
        });
      }
    }

    // Reuse the ingredient if one with this name exists (ignoring case)
    const existingIngredient = await db.query.ingredients.findFirst({
      where: { name: { ilike: input.name } },
    });

    let ingredientId = existingIngredient?.id;

    if (!ingredientId) {
      const [newIngredient] = await db
        .insert(ingredients)
        .values({ name: input.name, category: input.category })
        .returning({ id: ingredients.id });

      ingredientId = newIngredient.id;
    }

    const [newItem] = await db
      .insert(inventoryItems)
      .values({
        householdId,
        ingredientId,
        purchaseId: input.purchaseId,
        addedBy: subject.id,
        quantity: String(input.quantity),
        unit: input.unit,
        location: input.location,
        purchaseDate: input.purchaseDate,
        expirationDate: input.expirationDate,
        imageUrl: input.imageUrl,
      })
      .returning();

    return newItem;
  });

const update = protectedProcedure
  .input(InventoryItemUpdate)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { id, quantity, ...fields } = input;

    await requireItemHousehold(subject.id, id);

    const [updatedItem] = await db
      .update(inventoryItems)
      .set({
        ...fields,
        quantity: quantity === undefined ? undefined : String(quantity),
        updatedAt: new Date(),
      })
      .where(eq(inventoryItems.id, id))
      .returning();

    return updatedItem;
  });

const deleteItem = protectedProcedure
  .input(InventoryItemIdentity)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { id } = input;

    await requireItemHousehold(subject.id, id);

    // Items with waste history are only marked discarded, to keep the waste stats
    const wasteLog = await db.query.wasteLogs.findFirst({
      where: { inventoryItemId: id },
    });
    const keptForWasteHistory = Boolean(wasteLog);

    if (keptForWasteHistory) {
      await db
        .update(inventoryItems)
        .set({ status: "discarded", updatedAt: new Date() })
        .where(eq(inventoryItems.id, id));
    } else {
      await db.delete(inventoryItems).where(eq(inventoryItems.id, id));
    }

    return { success: true, id, deleted: true, keptForWasteHistory };
  });

// Logs waste and lowers the quantity in one transaction. Without quantityWasted
// (or when all of it is wasted) the item becomes discarded.
const markWasted = protectedProcedure
  .input(WastedItem)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { id, reason, quantityWasted } = input;

    return db.transaction(async (tx) => {
      const item = await tx.query.inventoryItems.findFirst({
        where: { id, status: "available" },
      });

      if (!item) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Grocery not found or already discarded.",
        });
      }

      await requireHouseholdId(subject.id, item.householdId);

      const currentQuantity = Number(item.quantity);
      const wasted = Math.min(
        quantityWasted ?? currentQuantity,
        currentQuantity,
      );
      const remaining = currentQuantity - wasted;
      const status = remaining > 0 ? "available" : "discarded";

      const [wasteLog] = await tx
        .insert(wasteLogs)
        .values({
          inventoryItemId: item.id,
          householdId: item.householdId,
          quantityWasted: String(wasted),
          reason,
        })
        .returning({ id: wasteLogs.id });

      await tx
        .update(inventoryItems)
        .set({
          quantity: String(remaining > 0 ? remaining : currentQuantity),
          status,
          updatedAt: new Date(),
        })
        .where(eq(inventoryItems.id, item.id));

      return {
        success: true,
        itemId: item.id,
        wasteLogId: wasteLog.id,
        status,
      };
    });
  });

export const inventoryApiRouter = createTRPCRouter({
  list: list,
  getExpiring: getExpiring,
  create: create,
  update: update,
  delete: deleteItem,
  markWasted: markWasted,
});
