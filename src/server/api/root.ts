
/**
 * Configuration for the FridgeFriend server-side tRPC API.
 */

import {
  createCallerFactory,
  createTRPCRouter,
} from "@/server/api/trpc";

import { profilesApiRouter } from "./routers/profiles";
import { householdApiRouter } from "./routers/household";
import { inventoryApiRouter } from "./routers/inventory";
import { purchasesApiRouter } from "./routers/purchases";
import { recipesApiRouter } from "./routers/recipes";
import { mealPlansApiRouter } from "./routers/mealPlans";
import { analyticsApiRouter } from "./routers/analytics";

/** Primary router for the API server. */
export const appRouter = createTRPCRouter({
  profiles: profilesApiRouter,
  household: householdApiRouter,
  inventory: inventoryApiRouter,
  purchases: purchasesApiRouter,
  recipes: recipesApiRouter,
  mealPlans: mealPlansApiRouter,
  analytics: analyticsApiRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
