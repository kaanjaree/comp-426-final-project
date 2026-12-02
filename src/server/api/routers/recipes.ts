
import { db } from "@/db";
import {
  recipes,
  recipeIngredients,
  ingredients,
  savedRecipes,
  householdMembers,
  inventoryItems,
} from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { eq, and, asc } from "drizzle-orm";

export const recipesApiRouter = createTRPCRouter({
  // Get all recipes and their ingredients
  list: protectedProcedure.query(async () => {
    const allRecipes = await db
      .select()
      .from(recipes)
      .orderBy(asc(recipes.title));

    const allRecipeIngredients = await db
      .select({
        recipeId: recipeIngredients.recipeId,
        ingredientId: ingredients.id,
        ingredientName: ingredients.name,
        category: ingredients.category,
        quantity: recipeIngredients.quantity,
        unit: recipeIngredients.unit,
        isOptional: recipeIngredients.isOptional,
      })
      .from(recipeIngredients)
      .innerJoin(
        ingredients,
        eq(recipeIngredients.ingredientId, ingredients.id),
      );

    return allRecipes.map((recipe) => ({
      ...recipe,
      ingredients: allRecipeIngredients.filter(
        (ingredient) => ingredient.recipeId === recipe.id,
      ),
    }));
  }),

  // Recommend recipes based on household inventory
  recommend: protectedProcedure.query(async ({ ctx }) => {
    const membership = await db
      .select({ householdId: householdMembers.householdId })
      .from(householdMembers)
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    if (membership.length === 0) return [];

    const householdInventory = await db
      .select({
        ingredientId: inventoryItems.ingredientId,
        expirationDate: inventoryItems.expirationDate,
      })
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.householdId, membership[0].householdId),
          eq(inventoryItems.status, "available"),
        ),
      );

    const allRecipes = await db.select().from(recipes);

    const allRecipeIngredients = await db
      .select({
        recipeId: recipeIngredients.recipeId,
        ingredientId: recipeIngredients.ingredientId,
        isOptional: recipeIngredients.isOptional,
      })
      .from(recipeIngredients);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return allRecipes
      .map((recipe) => {
        const requiredIngredients = allRecipeIngredients.filter(
          (item) => item.recipeId === recipe.id && !item.isOptional,
        );

        const matchingIngredients = requiredIngredients.filter(
          (required) =>
            householdInventory.some(
              (item) => item.ingredientId === required.ingredientId,
            ),
        );

        const expiringMatches = matchingIngredients.filter((match) =>
          householdInventory.some((item) => {
            if (
              item.ingredientId !== match.ingredientId ||
              !item.expirationDate
            ) {
              return false;
            }

            const expiration = new Date(item.expirationDate);
            expiration.setHours(0, 0, 0, 0);

            return (
              expiration.getTime() <=
              today.getTime() + 3 * 24 * 60 * 60 * 1000
            );
          }),
        );

        const totalRequired = requiredIngredients.length;
        const matchedCount = matchingIngredients.length;

        return {
          ...recipe,
          matchedIngredients: matchedCount,
          totalIngredients: totalRequired,
          missingIngredients: requiredIngredients.length - matchedCount,
          expiringIngredients: expiringMatches.length,
          matchPercentage:
            totalRequired === 0
              ? 0
              : Math.round((matchedCount / totalRequired) * 100),
        };
      })
      .sort(
        (a, b) =>
          b.expiringIngredients - a.expiringIngredients ||
          b.matchPercentage - a.matchPercentage,
      );
  }),

  // Get one recipe's full details and check household inventory
  get: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("recipeId" in input) ||
        typeof input.recipeId !== "string" ||
        !("householdId" in input) ||
        typeof input.householdId !== "string"
      ) {
        throw new Error("A valid recipe ID and household ID are required.");
      }

      return {
        recipeId: input.recipeId,
        householdId: input.householdId,
      };
    })
    .query(async ({ ctx, input }) => {
      // Verify the signed-in user belongs to the requested household
      const membership = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.userId, ctx.subject.id),
            eq(householdMembers.householdId, input.householdId),
          ),
        )
        .limit(1);

      if (membership.length === 0) {
        throw new Error("You are not a member of this household.");
      }

      // Retrieve the recipe
      const recipeResult = await db
        .select()
        .from(recipes)
        .where(eq(recipes.id, input.recipeId))
        .limit(1);

      if (recipeResult.length === 0) {
        throw new Error("Recipe not found.");
      }

      const recipe = recipeResult[0];

      // Retrieve the recipe's ingredients
      const recipeIngredientList = await db
        .select({
          name: ingredients.name,
          ingredientId: ingredients.id,
          quantity: recipeIngredients.quantity,
          unit: recipeIngredients.unit,
          isOptional: recipeIngredients.isOptional,
        })
        .from(recipeIngredients)
        .innerJoin(
          ingredients,
          eq(recipeIngredients.ingredientId, ingredients.id),
        )
        .where(eq(recipeIngredients.recipeId, input.recipeId));

      // Retrieve available ingredients in this household
      const householdInventory = await db
        .select({
          ingredientId: inventoryItems.ingredientId,
        })
        .from(inventoryItems)
        .where(
          and(
            eq(inventoryItems.householdId, input.householdId),
            eq(inventoryItems.status, "available"),
          ),
        );

      const availableIngredientIds = new Set(
        householdInventory.map((item) => item.ingredientId),
      );

      return {
        id: recipe.id,
        title: recipe.title,
        instructions: recipe.instructions,
        prepTimeMinutes: recipe.prepTimeMinutes,
        imageUrl: recipe.imageUrl,
        ingredients: recipeIngredientList.map((ingredient) => ({
          name: ingredient.name,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          isOptional: ingredient.isOptional,
          inInventory: availableIngredientIds.has(
            ingredient.ingredientId,
          ),
        })),
      };
    }),

  // Save a recipe to the current user's favorites
  save: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("recipeId" in input) ||
        typeof input.recipeId !== "string"
      ) {
        throw new Error("A valid recipe ID is required.");
      }

      return { recipeId: input.recipeId };
    })
    .mutation(async ({ ctx, input }) => {
      const recipe = await db
        .select({ id: recipes.id })
        .from(recipes)
        .where(eq(recipes.id, input.recipeId))
        .limit(1);

      if (recipe.length === 0) {
        throw new Error("Recipe not found.");
      }

      await db
        .insert(savedRecipes)
        .values({
          userId: ctx.subject.id,
          recipeId: input.recipeId,
        })
        .onConflictDoNothing();

      return { success: true };
    }),

  // Get the current user's saved recipes
  listSaved: protectedProcedure.query(async ({ ctx }) => {
    const saved = await db
      .select({
        savedAt: savedRecipes.savedAt,
        recipe: recipes,
      })
      .from(savedRecipes)
      .innerJoin(recipes, eq(savedRecipes.recipeId, recipes.id))
      .where(eq(savedRecipes.userId, ctx.subject.id))
      .orderBy(asc(recipes.title));

    return saved.map((item) => ({
      ...item.recipe,
      savedAt: item.savedAt,
    }));
  }),

  // Remove a recipe from the current user's favorites
  unsave: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("recipeId" in input) ||
        typeof input.recipeId !== "string"
      ) {
        throw new Error("A valid recipe ID is required.");
      }

      return { recipeId: input.recipeId };
    })
    .mutation(async ({ ctx, input }) => {
      await db
        .delete(savedRecipes)
        .where(
          and(
            eq(savedRecipes.userId, ctx.subject.id),
            eq(savedRecipes.recipeId, input.recipeId),
          ),
        );

      return {
        success: true,
        recipeId: input.recipeId,
        saved: false,
      };
    }),
});
