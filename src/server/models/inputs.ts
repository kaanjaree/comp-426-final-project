import { z } from "zod";

import { isDateString } from "@/utils/dates";
import { isMonthString } from "@/utils/months";

const requiredText = (message: string) =>
  z
    .string({ required_error: message, invalid_type_error: message })
    .trim()
    .min(1, message);

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const dateText = (message: string) =>
  z.string({ required_error: message }).refine(isDateString, message);

const optionalDate = z
  .union([z.literal(""), dateText("Dates must be YYYY-MM-DD.")])
  .nullish()
  .transform((value) => (value === "" ? null : value));

const monthText = z
  .string({ required_error: "Month must look like 2026-11." })
  .refine(isMonthString, "Month must look like 2026-11.");

const quantity = z
  .number({
    required_error: "Quantity is required.",
    invalid_type_error: "Quantity must be greater than zero.",
  })
  .positive("Quantity must be greater than zero.");

const HouseholdScope = z.object({ householdId: optionalText });

export const InventoryFilters = HouseholdScope.extend({
  category: optionalText,
  location: optionalText,
  status: z.enum(["available", "consumed", "discarded"]).optional(),
}).default({});

export const ExpiringFilters = HouseholdScope.extend({
  daysAhead: z
    .number()
    .int("daysAhead must be a whole number from 0 to 365.")
    .min(0, "daysAhead must be a whole number from 0 to 365.")
    .max(365, "daysAhead must be a whole number from 0 to 365.")
    .default(3),
}).default({});

export const NewInventoryItem = HouseholdScope.extend({
  name: requiredText("name is required."),
  category: requiredText("category is required."),
  quantity,
  unit: requiredText("unit is required."),
  location: requiredText("location is required."),
  purchaseDate: optionalDate,
  expirationDate: optionalDate,
  purchaseId: optionalText,
  imageUrl: optionalText,
});

export const InventoryItemIdentity = z.object({
  id: requiredText("Grocery ID is required."),
});

export const InventoryItemUpdate = InventoryItemIdentity.extend({
  quantity: quantity.optional(),
  unit: optionalText,
  location: optionalText,
  purchaseDate: optionalDate,
  expirationDate: optionalDate,
  status: z.enum(["available", "consumed", "discarded"]).optional(),
  imageUrl: optionalText.nullable(),
});

export const WastedItem = InventoryItemIdentity.extend({
  reason: requiredText("Please provide a reason for wasting this item."),
  quantityWasted: quantity.optional(),
});

export const NewPurchase = HouseholdScope.extend({
  storeName: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value || null),
  totalCost: z
    .number({
      required_error: "Total cost must be a positive amount.",
      invalid_type_error: "Total cost must be a positive amount.",
    })
    .min(0, "Total cost must be a positive amount.")
    .max(1e8, "Total cost must be a positive amount.")
    .transform((value) => Math.round(value * 100) / 100),
  purchasedAt: z.date().default(() => new Date()),
});

export const PurchaseFilters = HouseholdScope.extend({
  month: monthText.optional(),
}).default({});

export const MonthSelection = HouseholdScope.extend({ month: monthText });

export const NewHousehold = z
  .object({
    name: requiredText("Household name cannot be empty.").default(
      "My Household",
    ),
  })
  .default({});

export const HouseholdMember = z.object({
  householdId: requiredText("A household ID and user ID are required."),
  userId: requiredText("A household ID and user ID are required."),
});

export const NewProfile = z.object({
  displayName: requiredText("A display name is required."),
});

export const EmailLookup = z.object({
  email: z
    .string({ required_error: "A valid email address is required." })
    .trim()
    .toLowerCase()
    .email("A valid email address is required."),
});

export const NewMealPlan = z.object({
  householdId: requiredText("Invalid meal plan information."),
  recipeId: requiredText("Invalid meal plan information."),
  plannedFor: dateText("Invalid planned date."),
  mealType: z
    .string({ required_error: "Invalid meal plan information." })
    .toLowerCase()
    .pipe(
      z.enum(["breakfast", "lunch", "dinner"], {
        message: "Meal type must be breakfast, lunch, or dinner.",
      }),
    ),
});

export const MealPlanRange = z
  .object({
    householdId: requiredText("Invalid meal plan search information."),
    startDate: dateText("Invalid date range."),
    endDate: dateText("Invalid date range."),
  })
  .refine((range) => range.startDate <= range.endDate, "Invalid date range.");

export const MealPlanIdentity = z.object({
  mealPlanId: requiredText("A valid meal plan ID is required."),
});

const recipeFilterFields = z.object({
  search: optionalText,
  cuisine: optionalText,
  category: optionalText,
});

export const RecipeFilters = recipeFilterFields.default({});

export const RecipePage = recipeFilterFields.extend({
  cursor: z.number().int().min(0).default(0),
});

export const RecommendationOptions = HouseholdScope.extend({
  maxPrepTimeMinutes: z
    .number()
    .positive("Max prep time must be a positive number.")
    .optional(),
  cursor: z.number().int().min(0).default(0),
  savedOnly: z.boolean().default(false),
});

export const RecipeIdentity = z.object({
  recipeId: requiredText("A valid recipe ID is required."),
});

export const RecipeDetailsRequest = z.object({
  // Checked as a UUID since it comes from the page URL (/recipes/[id])
  recipeId: requiredText(
    "A valid recipe ID and household ID are required.",
  ).uuid("A valid recipe ID and household ID are required."),
  householdId: requiredText("A valid recipe ID and household ID are required."),
});
