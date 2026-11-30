
/**
 * Server-side helper used by protected pages to load
 * the currently authenticated user.
 *
 * If no user is signed in, redirect to the login page.
 */

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export type Subject = {
  id: string;
};

export async function requireUser(): Promise<Subject> {
  const supabase = await createSupabaseServerClient();

  const { data: userData, error: userError } =
    await supabase.auth.getClaims();

  if (userError || !userData?.claims?.sub) {
    redirect("/login");
  }

  return { id: userData.claims.sub };
}
