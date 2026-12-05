import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { householdMembers, households } from "@/db/schema";
import { getMembership } from "@/server/api/households";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { HouseholdMember, NewHousehold } from "@/server/models/inputs";

const create = protectedProcedure
  .input(NewHousehold)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;

    return db.transaction(async (tx) => {
      const [household] = await tx
        .insert(households)
        .values({ name: input.name, createdBy: subject.id })
        .returning();

      await tx.insert(householdMembers).values({
        householdId: household.id,
        userId: subject.id,
        role: "owner",
      });

      return household;
    });
  });

const getCurrent = protectedProcedure.query(async ({ ctx }) => {
  const { subject } = ctx;
  const membership = await db.query.householdMembers.findFirst({
    where: { userId: subject.id },
    with: { household: true },
    orderBy: { joinedAt: "desc" },
  });

  if (!membership) return null;

  const { household, role } = membership;
  return { id: household.id, name: household.name, role };
});

const listMine = protectedProcedure.query(async ({ ctx }) => {
  const { subject } = ctx;
  const memberships = await db.query.householdMembers.findMany({
    where: { userId: subject.id },
    with: { household: true },
    orderBy: { joinedAt: "desc" },
  });

  return {
    households: memberships.map(({ household, role }) => ({
      id: household.id,
      name: household.name,
      role,
    })),
  };
});

const listMembers = protectedProcedure.query(async ({ ctx }) => {
  const { subject } = ctx;
  const membership = await getMembership(subject.id);

  if (!membership) return [];

  const members = await db.query.householdMembers.findMany({
    where: { householdId: membership.householdId },
    with: { profile: true },
    orderBy: { joinedAt: "asc" },
  });

  return members.map(({ profile, role, joinedAt }) => ({
    id: profile.id,
    displayName: profile.displayName,
    email: profile.email,
    role,
    joinedAt,
  }));
});

const addMember = protectedProcedure
  .input(HouseholdMember)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { householdId, userId } = input;

    const callerMembership = await getMembership(subject.id, householdId);

    if (callerMembership?.role !== "owner") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only household owners can add members.",
      });
    }

    const user = await db.query.profiles.findFirst({ where: { id: userId } });

    if (!user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "No registered user was found.",
      });
    }

    if (await getMembership(userId, householdId)) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "This user is already a member of the household.",
      });
    }

    await db
      .insert(householdMembers)
      .values({ householdId, userId, role: "member" });

    return { success: true, householdId, userId, role: "member" };
  });

// Owners can remove anyone and anyone can leave, but the last owner can't leave.
// Groceries and waste logs the person added stay with the household.
const removeMember = protectedProcedure
  .input(HouseholdMember)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { householdId, userId } = input;

    const callerMembership = await getMembership(subject.id, householdId);

    if (!callerMembership) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You are not a member of this household.",
      });
    }

    const isLeaving = userId === subject.id;

    if (!isLeaving && callerMembership.role !== "owner") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only household owners can remove other members.",
      });
    }

    const targetMembership = isLeaving
      ? callerMembership
      : await getMembership(userId, householdId);

    if (!targetMembership) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "This user is not a member of the household.",
      });
    }

    if (targetMembership.role === "owner") {
      const owners = await db.query.householdMembers.findMany({
        where: { householdId, role: "owner" },
      });

      if (owners.length <= 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "The last owner can't leave. Make someone else an owner first.",
        });
      }
    }

    await db
      .delete(householdMembers)
      .where(
        and(
          eq(householdMembers.householdId, householdId),
          eq(householdMembers.userId, userId),
        ),
      );

    return { success: true, householdId, userId, removed: true };
  });

export const householdApiRouter = createTRPCRouter({
  create: create,
  getCurrent: getCurrent,
  listMine: listMine,
  listMembers: listMembers,
  addMember: addMember,
  removeMember: removeMember,
});
