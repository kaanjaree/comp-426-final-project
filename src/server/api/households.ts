import { TRPCError } from "@trpc/server";
import { EmptyFilter } from "drizzle-orm";

import { db } from "@/db";

// A user can be in several households (signup creates one, and owners can add
// them to theirs). Without a householdId, use the one they joined most recently.
export async function getMembership(userId: string, householdId?: string) {
  const membership = await db.query.householdMembers.findFirst({
    columns: { householdId: true, role: true },
    where: { userId, householdId: householdId ?? EmptyFilter },
    orderBy: { joinedAt: "desc" },
  });

  return membership ?? null;
}

export async function requireHouseholdId(userId: string, householdId?: string) {
  const membership = await getMembership(userId, householdId);

  if (!membership) {
    throw new TRPCError(
      householdId
        ? {
            code: "FORBIDDEN",
            message: "You are not a member of this household.",
          }
        : { code: "NOT_FOUND", message: "You do not belong to a household." },
    );
  }

  return membership.householdId;
}

// Like requireHouseholdId, but returns null when the user has no household
export async function findHouseholdId(userId: string, householdId?: string) {
  if (householdId) return requireHouseholdId(userId, householdId);

  const membership = await getMembership(userId);
  return membership?.householdId ?? null;
}
