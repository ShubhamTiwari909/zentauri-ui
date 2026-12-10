export type RecipeDocumentation = {
  description: string;
  docsPath: string;
  code: string;
  componentDependencies: string[];
  hookDependencies?: string[];
  peerDependencies?: string[];
};

export function getRecipeInstallCommands(recipe: RecipeDocumentation) {
  const command = "pnpm dlx @zentauri-ui/zentauri-components add";
  return [
    `${command} ${recipe.componentDependencies.join(" ")}`,
    ...(recipe.hookDependencies?.length
      ? [`${command} hook ${recipe.hookDependencies.join(" ")}`]
      : []),
    ...(recipe.peerDependencies?.length
      ? [`pnpm add ${recipe.peerDependencies.join(" ")}`]
      : []),
  ];
}
