/**
 * Handles profile creation after a user signs up.
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export const profilesApiRouter = createTRPCRouter({
  handleNewUser: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("displayName" in input) ||
        typeof input.displayName !== "string" ||
        input.displayName.trim().length === 0
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A display name is required.",
        });
      }

      return { displayName: input.displayName.trim() };
    })
    .mutation(async ({ ctx, input }) => {
      const [existingProfile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, ctx.subject.id))
      .limit(1);

      if (existingProfile) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A profile already exists for this user.",
        });
      }

      await db.insert(profiles).values({
        id: ctx.subject.id,
        displayName: input.displayName,
      });

      return { success: true };
    }),
});