
import { db } from "@/db";
import {
  mealPlans,
  householdMembers,
  recipes,
} from "@/db/schema";
import {
  createTRPCRouter,
  protectedProcedure,
} from "@/server/api/trpc";
import { and, eq, gte, lt, asc } from "drizzle-orm";

export const mealPlansApiRouter = createTRPCRouter({
  // Create a meal plan
  create: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("householdId" in input) ||
        typeof input.householdId !== "string" ||
        !("recipeId" in input) ||
        typeof input.recipeId !== "string" ||
        !("plannedFor" in input) ||
        typeof input.plannedFor !== "string" ||
        !("mealType" in input) ||
        typeof input.mealType !== "string"
      ) {
        throw new Error("Invalid meal plan information.");
      }

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(input.plannedFor) ||
        Number.isNaN(new Date(`${input.plannedFor}T00:00:00`).getTime())
      ) {
        throw new Error("Invalid planned date.");
      }

      if (
        !["breakfast", "lunch", "dinner"].includes(
          input.mealType.toLowerCase(),
        )
      ) {
        throw new Error("Meal type must be breakfast, lunch, or dinner.");
      }

      return {
        householdId: input.householdId,
        recipeId: input.recipeId,
        plannedFor: input.plannedFor,
        mealType: input.mealType.toLowerCase(),
      };
    })
    .mutation(async ({ ctx, input }) => {
      // Verify the user belongs to the household
      const [membership] = await db
        .select()
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.householdId, input.householdId),
            eq(householdMembers.userId, ctx.subject.id),
          ),
        )
        .limit(1);

      if (!membership) {
        throw new Error("You are not a member of this household.");
      }

      // Verify the recipe exists
      const [recipe] = await db
        .select()
        .from(recipes)
        .where(eq(recipes.id, input.recipeId))
        .limit(1);

      if (!recipe) {
        throw new Error("Recipe not found.");
      }

      const [mealPlan] = await db
        .insert(mealPlans)
        .values({
          householdId: input.householdId,
          recipeId: input.recipeId,
          plannedBy: ctx.subject.id,
          plannedFor: new Date(`${input.plannedFor}T00:00:00`),
          mealType: input.mealType,
        })
        .returning();

      if (!mealPlan) {
        throw new Error("Failed to create meal plan.");
      }

      return {
        success: true,
        mealPlan,
      };
    }),

  // List meals within a date range
  list: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("householdId" in input) ||
        typeof input.householdId !== "string" ||
        !("startDate" in input) ||
        typeof input.startDate !== "string" ||
        !("endDate" in input) ||
        typeof input.endDate !== "string"
      ) {
        throw new Error("Invalid meal plan search information.");
      }

      const start = new Date(`${input.startDate}T00:00:00`);
      const end = new Date(`${input.endDate}T00:00:00`);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start > end
      ) {
        throw new Error("Invalid date range.");
      }

      return {
        householdId: input.householdId,
        startDate: input.startDate,
        endDate: input.endDate,
      };
    })
    .query(async ({ ctx, input }) => {
      // Verify household membership
      const [membership] = await db
        .select()
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.householdId, input.householdId),
            eq(householdMembers.userId, ctx.subject.id),
          ),
        )
        .limit(1);

      if (!membership) {
        throw new Error("You are not a member of this household.");
      }

      // Convert dates for database queries
      const startDate = new Date(`${input.startDate}T00:00:00`);
      const endExclusive = new Date(`${input.endDate}T00:00:00`);
      endExclusive.setDate(endExclusive.getDate() + 1);

      const results = await db
        .select({
          id: mealPlans.id,
          recipeId: mealPlans.recipeId,
          recipeTitle: recipes.title,
          plannedFor: mealPlans.plannedFor,
          mealType: mealPlans.mealType,
        })
        .from(mealPlans)
        .innerJoin(recipes, eq(mealPlans.recipeId, recipes.id))
        .where(
          and(
            eq(mealPlans.householdId, input.householdId),
            gte(mealPlans.plannedFor, startDate),
            lt(mealPlans.plannedFor, endExclusive),
          ),
        )
        .orderBy(asc(mealPlans.plannedFor));

      return {
        mealPlans: results,
      };
    }),

  // Delete a scheduled meal
  delete: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("mealPlanId" in input) ||
        typeof input.mealPlanId !== "string"
      ) {
        throw new Error("A valid meal plan ID is required.");
      }

      return {
        mealPlanId: input.mealPlanId,
      };
    })
    .mutation(async ({ ctx, input }) => {
      // Find the meal plan
      const [mealPlan] = await db
        .select()
        .from(mealPlans)
        .where(eq(mealPlans.id, input.mealPlanId))
        .limit(1);

      if (!mealPlan) {
        throw new Error("Meal plan not found.");
      }

      // Verify household membership
      const [membership] = await db
        .select()
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.householdId, mealPlan.householdId),
            eq(householdMembers.userId, ctx.subject.id),
          ),
        )
        .limit(1);

      if (!membership) {
        throw new Error("You are not a member of this household.");
      }

      await db
        .delete(mealPlans)
        .where(eq(mealPlans.id, input.mealPlanId));

      return {
        success: true,
        mealPlanId: input.mealPlanId,
        deleted: true,
      };
    }),
});
