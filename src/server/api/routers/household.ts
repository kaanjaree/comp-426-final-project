
import { db } from "@/db";
import { households, householdMembers, profiles } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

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

  // List members of the current user's household
  listMembers: protectedProcedure.query(async ({ ctx }) => {
    const [membership] = await db
      .select({
        householdId: householdMembers.householdId,
      })
      .from(householdMembers)
      .where(eq(householdMembers.userId, ctx.subject.id))
      .limit(1);

    if (!membership) {
      return [];
    }

    const members = await db
      .select({
        id: profiles.id,
        displayName: profiles.displayName,
        email: profiles.email,
        role: householdMembers.role,
        joinedAt: householdMembers.joinedAt,
      })
      .from(householdMembers)
      .innerJoin(
        profiles,
        eq(householdMembers.userId, profiles.id),
      )
      .where(
        eq(householdMembers.householdId, membership.householdId),
      )
      .orderBy(householdMembers.joinedAt);

    return members;
  }),

  // Add an existing user to a household (owner only)
  addMember: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("householdId" in input) ||
        typeof input.householdId !== "string" ||
        !("userId" in input) ||
        typeof input.userId !== "string"
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A household ID and user ID are required.",
        });
      }

      return {
        householdId: input.householdId,
        userId: input.userId,
      };
    })
    .mutation(async ({ ctx, input }) => {
      const [ownership] = await db
        .select()
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.householdId, input.householdId),
            eq(householdMembers.userId, ctx.subject.id),
            eq(householdMembers.role, "owner"),
          ),
        )
        .limit(1);

      if (!ownership) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only household owners can add members.",
        });
      }

      const [user] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, input.userId))
        .limit(1);

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No registered user was found.",
        });
      }

      const [existingMembership] = await db
        .select()
        .from(householdMembers)
        .where(
          and(
            eq(householdMembers.householdId, input.householdId),
            eq(householdMembers.userId, input.userId),
          ),
        )
        .limit(1);

      if (existingMembership) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This user is already a member of the household.",
        });
      }

      await db.insert(householdMembers).values({
        householdId: input.householdId,
        userId: input.userId,
        role: "member",
      });

      return {
        success: true,
        householdId: input.householdId,
        userId: input.userId,
        role: "member",
      };
    }),
});
