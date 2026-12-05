"use client";

import { useRouter } from "next/navigation";

import RecipeDetails from "@/components/RecipeDetails";
import useSavedRecipes from "@/hooks/useSavedRecipes";

type RecipePageProps = { recipeId: string };

export default function RecipePage({ recipeId }: RecipePageProps) {
  const router = useRouter();
  const { savedIds, saving, toggleSaved } = useSavedRecipes();

  return (
    <RecipeDetails
      recipeId={recipeId}
      isSaved={savedIds.has(recipeId)}
      saving={saving}
      onToggleSaved={() => toggleSaved(recipeId)}
      onBack={() => router.back()}
    />
  );
}
