import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { mealPlans } from "@/db/schema";
import { requireHouseholdId } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  MealPlanIdentity,
  MealPlanRange,
  NewMealPlan,
} from "@/server/models/inputs";

const create = protectedProcedure
  .input(NewMealPlan)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { householdId, recipeId, plannedFor, mealType } = input;

    await requireHouseholdId(subject.id, householdId);

    const recipe = await db.query.recipes.findFirst({
      where: { id: recipeId },
    });

    if (!recipe) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found." });
    }

    const [mealPlan] = await db
      .insert(mealPlans)
      .values({
        householdId,
        recipeId,
        plannedBy: subject.id,
        plannedFor,
        mealType,
      })
      .returning();

    return { success: true, mealPlan };
  });

const list = protectedProcedure
  .input(MealPlanRange)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { householdId, startDate, endDate } = input;

    await requireHouseholdId(subject.id, householdId);

    const plans = await db.query.mealPlans.findMany({
      where: { householdId, plannedFor: { gte: startDate, lte: endDate } },
      with: { recipe: true },
      orderBy: { plannedFor: "asc" },
    });

    return {
      mealPlans: plans.map((plan) => ({
        id: plan.id,
        recipeId: plan.recipeId,
        recipeTitle: plan.recipe.title,
        plannedFor: plan.plannedFor,
        mealType: plan.mealType,
      })),
    };
  });

const deleteMealPlan = protectedProcedure
  .input(MealPlanIdentity)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { mealPlanId } = input;

    const mealPlan = await db.query.mealPlans.findFirst({
      where: { id: mealPlanId },
    });

    if (!mealPlan) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Meal plan not found.",
      });
    }

    await requireHouseholdId(subject.id, mealPlan.householdId);

    await db.delete(mealPlans).where(eq(mealPlans.id, mealPlanId));

    return { success: true, mealPlanId, deleted: true };
  });

export const mealPlansApiRouter = createTRPCRouter({
  create: create,
  list: list,
  delete: deleteMealPlan,
});
