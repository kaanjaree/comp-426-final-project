import { TRPCError } from "@trpc/server";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { EmailLookup, NewProfile } from "@/server/models/inputs";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

// Supabase Auth only creates auth.users; signup calls this to create the profile
const handleNewUser = protectedProcedure
  .input(NewProfile)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email || user.id !== subject.id) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Unable to retrieve the authenticated user's email.",
      });
    }

    const existingProfile = await db.query.profiles.findFirst({
      where: { id: subject.id },
    });

    if (existingProfile) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "A profile already exists for this user.",
      });
    }

    const [newProfile] = await db
      .insert(profiles)
      .values({
        id: subject.id,
        email: user.email,
        displayName: input.displayName,
      })
      .returning({
        id: profiles.id,
        email: profiles.email,
        displayName: profiles.displayName,
      });

    return newProfile;
  });

// Owners only, for inviting roommates
const findByEmail = protectedProcedure
  .input(EmailLookup)
  .query(async ({ ctx, input }) => {
    const { subject } = ctx;
    const { email } = input;

    const ownedHousehold = await db.query.householdMembers.findFirst({
      where: { userId: subject.id, role: "owner" },
    });

    if (!ownedHousehold) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only household owners can look up users to invite.",
      });
    }

    // ilike = case-insensitive match; escape "_" and "%" so they match literally
    const user = await db.query.profiles.findFirst({
      columns: { id: true, displayName: true },
      where: { email: { ilike: email.replace(/[\\%_]/g, "\\$&") } },
    });

    return { user: user ?? null };
  });

export const profilesApiRouter = createTRPCRouter({
  handleNewUser: handleNewUser,
  findByEmail: findByEmail,
});
