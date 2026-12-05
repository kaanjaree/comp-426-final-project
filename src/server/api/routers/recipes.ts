import { TRPCError } from "@trpc/server";
import { and, EmptyFilter, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { savedRecipes } from "@/db/schema";
import { findHouseholdId, requireHouseholdId } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  RecipeDetailsRequest,
  RecipeFilters,
  RecipeIdentity,
  RecipePage,
  RecommendationOptions,
} from "@/server/models/inputs";
import { daysFromToday } from "@/utils/dates";

// Must match PAGE_SIZE in RecipesClient
const PAGE_SIZE = 25;

function recipeFilter(filters: z.infer<typeof RecipeFilters>) {
  const { search, cuisine, category } = filters;

  return {
    // Escape LIKE wildcards so "%" or "_" in the search match literally
    title: search
      ? { ilike: `%${search.replace(/[\\%_]/g, "\\$&")}%` }
      : EmptyFilter,
    cuisine: cuisine ?? EmptyFilter,
    category: category ?? EmptyFilter,
  } as const;
}

const listTitles = protectedProcedure.query(async () => {
  return db.query.recipes.findMany({
    columns: { id: true, title: true },
    orderBy: { title: "asc" },
  });
});

const filterOptions = protectedProcedure.query(async () => {
  const rows = await db.query.recipes.findMany({
    columns: { cuisine: true, category: true },
  });

  const cuisines = new Set<string>();
  const categories = new Set<string>();

  for (const row of rows) {
    if (row.cuisine !== null) cuisines.add(row.cuisine);
    if (row.category !== null) categories.add(row.category);
  }

  return {
    cuisines: [...cuisines].sort(),
    categories: [...categories].sort(),
  };
});

const countRecipes = protectedProcedure
  .input(RecipeFilters)
  .query(async ({ input }) => {
    const matches = await db.query.recipes.findMany({
      columns: { id: true },
      where: recipeFilter(input),
    });

    return { total: matches.length };
  });

const list = protectedProcedure.input(RecipePage).query(async ({ input }) => {
  const { cursor } = input;

  return db.query.recipes.findMany({
    where: recipeFilter(input),
    orderBy: { title: "asc", id: "asc" },
    limit: PAGE_SIZE,
    offset: cursor,
  });
});

// Ranks every recipe (expiring ingredients first, then best match) and returns one
// page, or all saved recipes with savedOnly
const recommend = protectedProcedure
  .input(RecommendationOptions)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { maxPrepTimeMinutes, cursor, savedOnly } = input;

    const householdId = await findHouseholdId(subject.id, input.householdId);

    if (!householdId) return [];

    const inventory = await db.query.inventoryItems.findMany({
      columns: { ingredientId: true, expirationDate: true },
      where: { householdId, status: "available" },
    });

    const candidates = await db.query.recipes.findMany({
      where: {
        prepTimeMinutes: maxPrepTimeMinutes
          ? { lte: maxPrepTimeMinutes }
          : EmptyFilter,
        savedRecipes: savedOnly ? { userId: subject.id } : EmptyFilter,
      },
      with: {
        recipeIngredients: {
          columns: { ingredientId: true },
          where: { isOptional: false },
        },
      },
    });

    // "YYYY-MM-DD" strings compare correctly as text
    const expiringCutoff = daysFromToday(3);
    const inStock = new Set(inventory.map((item) => item.ingredientId));
    const expiringSoon = new Set(
      inventory
        .filter(
          (item) =>
            item.expirationDate !== null &&
            item.expirationDate <= expiringCutoff,
        )
        .map((item) => item.ingredientId),
    );

    return candidates
      .map(({ recipeIngredients, ...recipe }) => {
        const required = recipeIngredients.map((item) => item.ingredientId);
        const matched = required.filter((id) => inStock.has(id));

        return {
          ...recipe,
          matchedIngredients: matched.length,
          totalIngredients: required.length,
          missingIngredients: required.length - matched.length,
          expiringIngredients: matched.filter((id) => expiringSoon.has(id))
            .length,
          matchPercentage:
            required.length === 0
              ? 0
              : Math.round((matched.length / required.length) * 100),
        };
      })
      .sort(
        (a, b) =>
          b.expiringIngredients - a.expiringIngredients ||
          b.matchPercentage - a.matchPercentage ||
          a.title.localeCompare(b.title),
      )
      .slice(cursor, savedOnly ? undefined : cursor + PAGE_SIZE);
  });

const get = protectedProcedure
  .input(RecipeDetailsRequest)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { recipeId, householdId } = input;

    await requireHouseholdId(subject.id, householdId);

    const recipe = await db.query.recipes.findFirst({
      where: { id: recipeId },
      with: { recipeIngredients: { with: { ingredient: true } } },
    });

    if (!recipe) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found." });
    }

    const inventory = await db.query.inventoryItems.findMany({
      columns: { ingredientId: true },
      where: { householdId, status: "available" },
    });
    const inStock = new Set(inventory.map((item) => item.ingredientId));

    return {
      id: recipe.id,
      title: recipe.title,
      description: recipe.description,
      instructions: recipe.instructions,
      prepTimeMinutes: recipe.prepTimeMinutes,
      imageUrl: recipe.imageUrl,
      ingredients: recipe.recipeIngredients.map((item) => ({
        name: item.ingredient.name,
        quantity: item.quantity,
        unit: item.unit,
        isOptional: item.isOptional,
        inInventory: inStock.has(item.ingredientId),
      })),
    };
  });

const save = protectedProcedure
  .input(RecipeIdentity)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { recipeId } = input;

    const recipe = await db.query.recipes.findFirst({
      where: { id: recipeId },
    });

    if (!recipe) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found." });
    }

    const alreadySaved = await db.query.savedRecipes.findFirst({
      where: { userId: subject.id, recipeId },
    });

    if (!alreadySaved) {
      await db.insert(savedRecipes).values({ userId: subject.id, recipeId });
    }

    return { success: true, recipeId, saved: true };
  });

const listSaved = protectedProcedure.query(async ({ ctx }) => {
  const { subject } = ctx;

  const saved = await db.query.savedRecipes.findMany({
    where: { userId: subject.id },
    with: { recipe: true },
    orderBy: { savedAt: "desc" },
  });

  return saved.map(({ recipe, savedAt }) => ({ ...recipe, savedAt }));
});

const unsave = protectedProcedure
  .input(RecipeIdentity)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { recipeId } = input;

    await db
      .delete(savedRecipes)
      .where(
        and(
          eq(savedRecipes.userId, subject.id),
          eq(savedRecipes.recipeId, recipeId),
        ),
      );

    return { success: true, recipeId, saved: false };
  });

export const recipesApiRouter = createTRPCRouter({
  listTitles: listTitles,
  filterOptions: filterOptions,
  count: countRecipes,
  list: list,
  recommend: recommend,
  get: get,
  save: save,
  listSaved: listSaved,
  unsave: unsave,
});
