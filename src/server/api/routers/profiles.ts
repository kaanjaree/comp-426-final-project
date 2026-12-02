
/**
 * Handles profile creation and user lookup.
 */

import { TRPCError } from "@trpc/server";
import { eq, sql } from "drizzle-orm";

import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { db } from "@/db";
import { profiles, householdMembers } from "@/db/schema";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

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
      const supabase = await createSupabaseServerClient();

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user?.email || user.id !== ctx.subject.id) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Unable to retrieve the authenticated user's email.",
        });
      }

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

      const [newProfile] = await db
        .insert(profiles)
        .values({
          id: ctx.subject.id,
          email: user.email,
          displayName: input.displayName,
        })
        .returning({
          id: profiles.id,
          email: profiles.email,
          displayName: profiles.displayName,
        });

      return newProfile;
    }),

  findByEmail: protectedProcedure
    .input((input: unknown) => {
      if (
        typeof input !== "object" ||
        input === null ||
        !("email" in input) ||
        typeof input.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A valid email address is required.",
        });
      }

      return { email: input.email.trim().toLowerCase() };
    })
    .query(async ({ ctx, input }) => {
      // Only household owners can look up users to invite.
      const [ownedHousehold] = await db
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(
          sql`${householdMembers.userId} = ${ctx.subject.id}
            AND ${householdMembers.role} = 'owner'`,
        )
        .limit(1);

      if (!ownedHousehold) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only household owners can look up users to invite.",
        });
      }

      const [user] = await db
        .select({
          id: profiles.id,
          displayName: profiles.displayName,
        })
        .from(profiles)
        .where(sql`lower(${profiles.email}) = ${input.email}`)
        .limit(1);

      return { user: user ?? null };
    }),
});
