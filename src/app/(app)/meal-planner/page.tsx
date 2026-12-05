
import { requireUser } from "@/utils/supabase/auth";
import MealPlannerClient from "./MealPlannerClient";

export default async function MealPlannerPage() {
  await requireUser();

  return <MealPlannerClient />;
}
