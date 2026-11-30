
/**
 * Client-side entrypoint for the FridgeFriend tRPC API.
 */

import { createTRPCReact } from "@trpc/react-query";
import {
  type inferRouterInputs,
  type inferRouterOutputs,
} from "@trpc/server";

import { type AppRouter } from "@/server/api/root";

/** Type-safe React Query hooks for the tRPC API. */
export const api = createTRPCReact<AppRouter>();

/** Type inference helper for API inputs. */
export type RouterInputs = inferRouterInputs<AppRouter>;

/** Type inference helper for API outputs. */
export type RouterOutputs = inferRouterOutputs<AppRouter>;
