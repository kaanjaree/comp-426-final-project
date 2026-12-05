import { api } from "@/utils/trpc/api";

export default function useSavedRecipes() {
  const utils = api.useUtils();

  const { data: savedRecipes = [] } = api.recipes.listSaved.useQuery();

  const refreshSaved = async () => {
    await utils.recipes.listSaved.invalidate();
    await utils.recipes.recommend.invalidate({ savedOnly: true });
  };

  const saveRecipe = api.recipes.save.useMutation({ onSuccess: refreshSaved });
  const unsaveRecipe = api.recipes.unsave.useMutation({
    onSuccess: refreshSaved,
  });

  const savedIds = new Set(savedRecipes.map((recipe) => recipe.id));

  const toggleSaved = (recipeId: string) => {
    if (savedIds.has(recipeId)) {
      unsaveRecipe.mutate({ recipeId });
    } else {
      saveRecipe.mutate({ recipeId });
    }
  };

  return {
    savedIds,
    saving: saveRecipe.isPending || unsaveRecipe.isPending,
    toggleSaved,
  };
}
