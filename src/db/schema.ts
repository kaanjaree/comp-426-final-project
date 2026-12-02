
import {
    pgTable,
    uuid,
    text,
    timestamp,
    numeric,
    boolean,
    primaryKey,
} from "drizzle-orm/pg-core";

// ==========================================
// TABLE 1: profiles
// Stores additional information about users.
// ID matches Supabase Auth auth.users.id.
// ==========================================

export const profiles = pgTable("profiles", {
    id: uuid("id").primaryKey(),
    email: text("email").notNull().unique(),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 2: households
// Stores households created by users.
// ==========================================

export const households = pgTable("households", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    createdBy: uuid("created_by")
    .notNull()
    .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 3: household_members
// Connects users to households (many-to-many).
// ==========================================

export const householdMembers = pgTable(
    "household_members",
    {
        householdId: uuid("household_id")
        .notNull()
        .references(() => households.id),
        userId: uuid("user_id")
        .notNull()
        .references(() => profiles.id),
        role: text("role").notNull().default("member"),
        joinedAt: timestamp("joined_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.householdId, table.userId] }),
    ]
);

// ==========================================
// TABLE 4: ingredients
// Stores standardized ingredient information.
// ==========================================

export const ingredients = pgTable("ingredients", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 5: grocery_purchases
// Records purchases for spending analytics.
// ==========================================

export const groceryPurchases = pgTable("grocery_purchases", {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
    .notNull()
    .references(() => households.id),
    purchasedBy: uuid("purchased_by")
    .notNull()
    .references(() => profiles.id),
    storeName: text("store_name"),
    totalCost: numeric("total_cost", {
        precision: 10,
        scale: 2,
    }).notNull(),
    purchasedAt: timestamp("purchased_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 6: inventory_items
// Stores groceries tracked by each household.
// ==========================================

export const inventoryItems = pgTable("inventory_items", {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
    .notNull()
    .references(() => households.id),
    ingredientId: uuid("ingredient_id")
    .notNull()
    .references(() => ingredients.id),
    purchaseId: uuid("purchase_id").references(
        () => groceryPurchases.id
    ),
    addedBy: uuid("added_by")
    .notNull()
    .references(() => profiles.id),
    quantity: numeric("quantity", {
        precision: 10,
        scale: 2,
    }).notNull(),
    unit: text("unit").notNull(),
    location: text("location").notNull(),
    purchaseDate: timestamp("purchase_date", { mode: "date" }),
    expirationDate: timestamp("expiration_date", { mode: "date" }),
    imageUrl: text("image_url"),
    status: text("status").notNull().default("available"),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 7: waste_logs
// Records discarded food for waste analytics.
// ==========================================

export const wasteLogs = pgTable("waste_logs", {
    id: uuid("id").defaultRandom().primaryKey(),
    inventoryItemId: uuid("inventory_item_id")
    .notNull()
    .references(() => inventoryItems.id),
    householdId: uuid("household_id")
    .notNull()
    .references(() => households.id),
    quantityWasted: numeric("quantity_wasted", {
        precision: 10,
        scale: 2,
    }).notNull(),
    reason: text("reason").notNull(),
    wastedAt: timestamp("wasted_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 8: recipes
// Stores predefined recipes for recommendations.
// ==========================================

export const recipes = pgTable("recipes", {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    instructions: text("instructions").notNull(),
    prepTimeMinutes: numeric("prep_time_minutes").notNull(),
    imageUrl: text("image_url"),
    createdBy: uuid("created_by").references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// TABLE 9: recipe_ingredients
// Connects recipes and ingredients (many-to-many).
// ==========================================

export const recipeIngredients = pgTable(
    "recipe_ingredients",
    {
        recipeId: uuid("recipe_id")
        .notNull()
        .references(() => recipes.id),
        ingredientId: uuid("ingredient_id")
        .notNull()
        .references(() => ingredients.id),
        quantity: numeric("quantity", {
            precision: 10,
            scale: 2,
        }).notNull(),
        unit: text("unit").notNull(),
        isOptional: boolean("is_optional").notNull().default(false),
    },
    (table) => [
        primaryKey({ columns: [table.recipeId, table.ingredientId] }),
    ]
);

// ==========================================
// TABLE 10: saved_recipes
// Tracks recipes saved by individual users.
// Many-to-many between users and recipes.
// ==========================================

export const savedRecipes = pgTable(
    "saved_recipes",
    {
        userId: uuid("user_id")
        .notNull()
        .references(() => profiles.id),
        recipeId: uuid("recipe_id")
        .notNull()
        .references(() => recipes.id),
        savedAt: timestamp("saved_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.userId, table.recipeId] }),
    ]
);

// ==========================================
// TABLE 11: meal_plans
// Stores scheduled household meals.
// ==========================================

export const mealPlans = pgTable("meal_plans", {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
    .notNull()
    .references(() => households.id),
    recipeId: uuid("recipe_id")
    .notNull()
    .references(() => recipes.id),
    plannedBy: uuid("planned_by")
    .notNull()
    .references(() => profiles.id),
    plannedFor: timestamp("planned_for", { mode: "date" }).notNull(),
    mealType: text("meal_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
