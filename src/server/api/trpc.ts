import { createSupabaseServerClient } from "@/utils/supabase/clients/server";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { Subject } from "../models/auth";

interface CreateContextOptions {
  subject: Subject | null;
}

const createInnerTRPCContext = ({ subject }: CreateContextOptions) => {
  return {
    subject,
  };
};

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

const t = initTRPC
  .context<Awaited<ReturnType<typeof createTRPCContext>>>()
  .create({
    transformer: superjson,
    // When an input fails its zod schema, send the first problem's message
    errorFormatter({ shape, error }) {
      if (error.cause instanceof ZodError) {
        return {
          ...shape,
          message: error.cause.issues[0]?.message ?? shape.message,
        };
      }

      return shape;
    },
  });

export const createCallerFactory = t.createCallerFactory;

export const createTRPCRouter = t.router;

const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = Date.now();

  const result = await next();

  const end = Date.now();

  console.log(`[TRPC] ${path} took ${end - start}ms to execute`);

  return result;
});

export const publicProcedure = t.procedure.use(timingMiddleware);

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
