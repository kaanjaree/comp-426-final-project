
/**
 * Defines the tRPC context and procedure stems used by FridgeFriend.
 *
 * The context includes the currently authenticated user,
 * verified through Supabase Auth.
 *
 * publicProcedure: API routes available without authentication.
 * protectedProcedure: API routes available only to signed-in users.
 */

import { createSupabaseServerClient } from "@/utils/supabase/clients/server";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { Subject } from "../models/auth";

/** Define the context */
interface CreateContextOptions {
  subject: Subject | null;
}

const createInnerTRPCContext = ({ subject }: CreateContextOptions) => {
  return {
    subject,
  };
};

/** Create the context using the current Supabase session */
export const createTRPCContext = async () => {
  const supabase = await createSupabaseServerClient();

  const { data: userData, error } = await supabase.auth.getClaims();

  return createInnerTRPCContext({
    subject:
      !error && userData?.claims?.sub
        ? {
            id: userData.claims.sub,
          }
        : null,
  });
};

/** Initialize tRPC */
const t = initTRPC
  .context<Awaited<ReturnType<typeof createTRPCContext>>>()
  .create({
    transformer: superjson,
  });

/** Create a server-side caller */
export const createCallerFactory = t.createCallerFactory;

export const createTRPCRouter = t.router;

/** Middleware for timing procedure execution */
const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = Date.now();

  const result = await next();

  const end = Date.now();

  console.log(`[TRPC] ${path} took ${end - start}ms to execute`);

  return result;
});

/** Public (unauthenticated) procedure */
export const publicProcedure = t.procedure.use(timingMiddleware);

/** Protected (authenticated) procedure */
export const protectedProcedure = t.procedure
  .use(timingMiddleware)
  .use(({ ctx, next }) => {
    if (!ctx.subject) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
      });
    }

    return next({
      ctx: {
        subject: ctx.subject,
      },
    });
  });
