
import { requireUser } from "@/utils/supabase/auth";
import RecipesClient from "./RecipesClient";

export default async function RecipesPage() {
  await requireUser();

  return <RecipesClient />;
}
