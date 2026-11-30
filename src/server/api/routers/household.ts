
import { db } from "@/db";
import { households, householdMembers } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";

export const householdApiRouter = createTRPCRouter({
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
});
