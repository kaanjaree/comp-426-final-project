import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { relations } from "./relations";

// Reuse one pool across dev hot reloads (each reload would open another, and
// Supabase's session pooler allows only 15 connections)
const globalForDb = globalThis as unknown as { client?: postgres.Sql };

// prepare: false is required by Supabase's transaction pooler (used on Vercel)
export const client =
  globalForDb.client ?? postgres(process.env.DATABASE_URL!, { prepare: false });

if (process.env.NODE_ENV !== "production") globalForDb.client = client;

export const db = drizzle({ client, relations });
