import { defineRelations } from "drizzle-orm";

import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  householdMembers: {
    household: r.one.households({
      from: r.householdMembers.householdId,
      to: r.households.id,
      optional: false,
    }),
    profile: r.one.profiles({
      from: r.householdMembers.userId,
      to: r.profiles.id,
      optional: false,
    }),
  },

  inventoryItems: {
    ingredient: r.one.ingredients({
      from: r.inventoryItems.ingredientId,
      to: r.ingredients.id,
      optional: false,
    }),
  },

  recipes: {
    recipeIngredients: r.many.recipeIngredients({
      from: r.recipes.id,
      to: r.recipeIngredients.recipeId,
    }),
    savedRecipes: r.many.savedRecipes({
      from: r.recipes.id,
      to: r.savedRecipes.recipeId,
    }),
  },

  recipeIngredients: {
    ingredient: r.one.ingredients({
      from: r.recipeIngredients.ingredientId,
      to: r.ingredients.id,
      optional: false,
    }),
  },

  savedRecipes: {
    recipe: r.one.recipes({
      from: r.savedRecipes.recipeId,
      to: r.recipes.id,
      optional: false,
    }),
  },

  mealPlans: {
    recipe: r.one.recipes({
      from: r.mealPlans.recipeId,
      to: r.recipes.id,
      optional: false,
    }),
  },
}));
