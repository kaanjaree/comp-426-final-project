
import { db } from "@/db";
import {
  householdMembers,
  inventoryItems,
  ingredients,
  wasteLogs,
} from "@/db/schema";
import {
  createTRPCRouter,
  protectedProcedure,
} from "@/server/api/trpc";
import {
  eq,
  and,
  ilike,
  lte,
  isNotNull,
  asc,
} from "drizzle-orm";

export const inventoryApiRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const membership = await db
      .select({ householdId: householdMembers.householdId })
      .from(householdMembers)
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    if (membership.length === 0) return [];

    const items = await db
      .select({
        id: inventoryItems.id,
        ingredientId: inventoryItems.ingredientId,
        name: ingredients.name,
        category: ingredients.category,
        quantity: inventoryItems.quantity,
        unit: inventoryItems.unit,
        location: inventoryItems.location,
        purchaseDate: inventoryItems.purchaseDate,
        expirationDate: inventoryItems.expirationDate,
        status: inventoryItems.status,
        imageUrl: inventoryItems.imageUrl,
      })
      .from(inventoryItems)
      .innerJoin(
        ingredients,
        eq(inventoryItems.ingredientId, ingredients.id),
      )
      .where(
        and(
          eq(inventoryItems.householdId, membership[0].householdId),
          eq(inventoryItems.status, "available"),
        ),
      );

    return items;
  }),

  getExpiring: protectedProcedure.query(async ({ ctx }) => {
    const membership = await db
      .select({ householdId: householdMembers.householdId })
      .from(householdMembers)
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    if (membership.length === 0) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(today.getDate() + 3);
    threeDaysFromNow.setHours(23, 59, 59, 999);

    const items = await db
      .select({
        id: inventoryItems.id,
        name: ingredients.name,
        category: ingredients.category,
        quantity: inventoryItems.quantity,
        unit: inventoryItems.unit,
        location: inventoryItems.location,
        expirationDate: inventoryItems.expirationDate,
      })
      .from(inventoryItems)
      .innerJoin(
        ingredients,
        eq(inventoryItems.ingredientId, ingredients.id),
      )
      .where(
        and(
          eq(inventoryItems.householdId, membership[0].householdId),
          eq(inventoryItems.status, "available"),
          isNotNull(inventoryItems.expirationDate),
          lte(inventoryItems.expirationDate, threeDaysFromNow),
        ),
      )
      .orderBy(asc(inventoryItems.expirationDate));

    return items;
  }),

  create: protectedProcedure
    .input((input: unknown) => {
      if (!input || typeof input !== "object") {
        throw new Error("Invalid grocery information.");
      }

      const data = input as Record<string, unknown>;

      const requiredStrings = [
        "name",
        "category",
        "unit",
        "location",
      ] as const;

      for (const field of requiredStrings) {
        if (
          typeof data[field] !== "string" ||
          !data[field].trim()
        ) {
          throw new Error(`${field} is required.`);
        }
      }

      const quantity = Number(data.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Quantity must be greater than zero.");
      }

      const isValidDate = (value: unknown) =>
        value === null ||
        value === undefined ||
        (value instanceof Date && !Number.isNaN(value.getTime())) ||
        (typeof value === "string" &&
          !Number.isNaN(Date.parse(value)));

      if (
        !isValidDate(data.purchaseDate) ||
        !isValidDate(data.expirationDate)
      ) {
        throw new Error("Please provide valid dates.");
      }

      return {
        name: (data.name as string).trim(),
        category: (data.category as string).trim(),
        quantity,
        unit: (data.unit as string).trim(),
        location: (data.location as string).trim(),
        purchaseDate:
          data.purchaseDate instanceof Date
            ? data.purchaseDate
            : typeof data.purchaseDate === "string"
              ? new Date(data.purchaseDate)
              : null,
        expirationDate:
          data.expirationDate instanceof Date
            ? data.expirationDate
            : typeof data.expirationDate === "string"
              ? new Date(data.expirationDate)
              : null,
      };
    })
    .mutation(async ({ ctx, input }) => {
      const membership = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(eq(householdMembers.userId, ctx.subject.id))
        .limit(1);

      if (membership.length === 0) {
        throw new Error("You do not belong to a household.");
      }

      const householdId = membership[0].householdId;

      const existingIngredient = await db
        .select({ id: ingredients.id })
        .from(ingredients)
        .where(ilike(ingredients.name, input.name))
        .limit(1);

      let ingredientId: string;

      if (existingIngredient.length > 0) {
        ingredientId = existingIngredient[0].id;
      } else {
        const [newIngredient] = await db
          .insert(ingredients)
          .values({
            name: input.name,
            category: input.category,
          })
          .returning({ id: ingredients.id });

        if (!newIngredient) {
          throw new Error("Unable to create ingredient.");
        }

        ingredientId = newIngredient.id;
      }

      const [newItem] = await db
        .insert(inventoryItems)
        .values({
          householdId,
          ingredientId,
          addedBy: ctx.subject.id,
          quantity: String(input.quantity),
          unit: input.unit,
          location: input.location,
          purchaseDate: input.purchaseDate,
          expirationDate: input.expirationDate,
        })
        .returning();

      if (!newItem) {
        throw new Error("Unable to add grocery to inventory.");
      }

      return newItem;
    }),

  update: protectedProcedure
    .input((input: unknown) => {
      if (!input || typeof input !== "object") {
        throw new Error("Invalid grocery information.");
      }

      const data = input as Record<string, unknown>;

      if (typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("Grocery ID is required.");
      }

      if (
        typeof data.unit !== "string" ||
        !data.unit.trim()
      ) {
        throw new Error("Unit is required.");
      }

      if (
        typeof data.location !== "string" ||
        !data.location.trim()
      ) {
        throw new Error("Location is required.");
      }

      const quantity = Number(data.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Quantity must be greater than zero.");
      }

      const isValidDate = (value: unknown) =>
        value === null ||
        value === undefined ||
        (value instanceof Date && !Number.isNaN(value.getTime())) ||
        (typeof value === "string" &&
          !Number.isNaN(Date.parse(value)));

      if (
        !isValidDate(data.purchaseDate) ||
        !isValidDate(data.expirationDate)
      ) {
        throw new Error("Please provide valid dates.");
      }

      return {
        id: data.id.trim(),
        quantity,
        unit: data.unit.trim(),
        location: data.location.trim(),
        purchaseDate:
          data.purchaseDate instanceof Date
            ? data.purchaseDate
            : typeof data.purchaseDate === "string"
              ? new Date(data.purchaseDate)
              : null,
        expirationDate:
          data.expirationDate instanceof Date
            ? data.expirationDate
            : typeof data.expirationDate === "string"
              ? new Date(data.expirationDate)
              : null,
      };
    })
    .mutation(async ({ ctx, input }) => {
      const membership = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(eq(householdMembers.userId, ctx.subject.id))
        .limit(1);

      if (membership.length === 0) {
        throw new Error("You do not belong to a household.");
      }

      const [updatedItem] = await db
        .update(inventoryItems)
        .set({
          quantity: String(input.quantity),
          unit: input.unit,
          location: input.location,
          purchaseDate: input.purchaseDate,
          expirationDate: input.expirationDate,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(inventoryItems.id, input.id),
            eq(inventoryItems.householdId, membership[0].householdId),
            eq(inventoryItems.status, "available"),
          ),
        )
        .returning();

      if (!updatedItem) {
        throw new Error("Grocery not found or could not be updated.");
      }

      return updatedItem;
    }),

  delete: protectedProcedure
    .input((input: unknown) => {
      if (!input || typeof input !== "object") {
        throw new Error("Invalid grocery information.");
      }

      const data = input as Record<string, unknown>;

      if (typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("Grocery ID is required.");
      }

      return {
        id: data.id.trim(),
      };
    })
    .mutation(async ({ ctx, input }) => {
      const membership = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(eq(householdMembers.userId, ctx.subject.id))
        .limit(1);

      if (membership.length === 0) {
        throw new Error("You do not belong to a household.");
      }

      const [deletedItem] = await db
        .delete(inventoryItems)
        .where(
          and(
            eq(inventoryItems.id, input.id),
            eq(
              inventoryItems.householdId,
              membership[0].householdId,
            ),
          ),
        )
        .returning({ id: inventoryItems.id });

      if (!deletedItem) {
        throw new Error("Grocery not found or could not be deleted.");
      }

      return deletedItem;
    }),

  markWasted: protectedProcedure
    .input((input: unknown) => {
      if (!input || typeof input !== "object") {
        throw new Error("Invalid food waste information.");
      }

      const data = input as Record<string, unknown>;

      if (typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("Grocery ID is required.");
      }

      if (typeof data.reason !== "string" || !data.reason.trim()) {
        throw new Error("Please provide a reason for wasting this item.");
      }

      return {
        id: data.id.trim(),
        reason: data.reason.trim(),
      };
    })
    .mutation(async ({ ctx, input }) => {
      const membership = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(eq(householdMembers.userId, ctx.subject.id))
        .limit(1);

      if (membership.length === 0) {
        throw new Error("You do not belong to a household.");
      }

      const householdId = membership[0].householdId;

      return await db.transaction(async (tx) => {
        const [item] = await tx
          .select()
          .from(inventoryItems)
          .where(
            and(
              eq(inventoryItems.id, input.id),
              eq(inventoryItems.householdId, householdId),
              eq(inventoryItems.status, "available"),
            ),
          )
          .limit(1);

        if (!item) {
          throw new Error("Grocery not found or already discarded.");
        }

        await tx.insert(wasteLogs).values({
          inventoryItemId: item.id,
          householdId,
          quantityWasted: item.quantity,
          reason: input.reason,
        });

        const [updatedItem] = await tx
          .update(inventoryItems)
          .set({
            status: "discarded",
            updatedAt: new Date(),
          })
          .where(eq(inventoryItems.id, item.id))
          .returning();

        if (!updatedItem) {
          throw new Error("Unable to update inventory item.");
        }

        return { success: true };
      });
    }),
});
