
import { db } from "@/db";
import { households, householdMembers } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { eq } from "drizzle-orm";

export const householdApiRouter = createTRPCRouter({
  // Create a household for the current user
  create: protectedProcedure.mutation(async ({ ctx }) => {
    const [household] = await db
      .insert(households)
      .values({
        name: "My Household",
        createdBy: ctx.subject.id,
      })
      .returning();

    if (!household) {
      throw new Error("Failed to create household.");
    }

    await db.insert(householdMembers).values({
      householdId: household.id,
      userId: ctx.subject.id,
      role: "owner",
    });

    return household;
  }),

  // Get the current user's household
  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    const [membership] = await db
      .select({
        id: households.id,
        name: households.name,
        role: householdMembers.role,
      })
      .from(householdMembers)
      .innerJoin(
        households,
        eq(householdMembers.householdId, households.id),
      )
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    return membership ?? null;
  }),
});
