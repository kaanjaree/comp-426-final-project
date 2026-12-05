import { notFound } from "next/navigation";

import { requireUser } from "@/utils/supabase/auth";
import RecipePage from "./recipe-page";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: PageProps<"/recipes/[id]">) {
  await requireUser();
  const { id } = await params;

  if (!UUID_PATTERN.test(id)) notFound();

  return <RecipePage recipeId={id} />;
}
