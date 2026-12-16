# Card reveal

Motion Studio authored this recipe under MIT. The preview uses plain rectangles and no external assets. The source is [recipe.json](recipe.json). The [resolved acceptance project](resolved.json) is a complete v8 file that can be opened in the editor or used as a host integration fixture.

## Preview and test

1. Open the resolved file and scrub through 0, 80, 160 and 760 ms. Each card moves up by 24 px and settles at its own opacity and frame.
2. Select the three cards in order and open **Browse recipes**. Select **Card reveal** to see six ownership conflicts. Cancel to keep all six tracks.
3. To reproduce the fixture from scratch, use the project in `catalog.test.ts`. Bind `card` to `["one", "two", "three"]`. The timeline ID is `studio-card-reveal`. The other built-in slots are `item` for hover and `headline` for words. Host bindings stay outside the project.

## Contribute a recipe

Start with a new namespaced ID and version. Keep previously released definitions immutable. Declare the compatible layer kinds, one slot, trigger, parameter defaults and at most three distinct X, Y or opacity tracks. Positions are offsets from the layer frame. Opacity values multiply resting opacity. Each key time is in milliseconds at the default duration. Word pieces use the parent text's opacity. Use the existing native split for word reveals.

Record authorship, license, preview and asset origins. Recipes have no scripts, external dependencies or aliases. Add the validated definition to the catalog and cover successful expansion, rejected targets and conflicts. For example, `RecipeSchema.safeParse({...recipe, trigger: "pointer-follow"})` must fail. Include a resolved project with no live dependency on the pack.

From the repo root, run `pnpm --filter @motion-studio/fixtures exec vitest run src/catalog -u` to regenerate the acceptance fixture and [machine-readable recipe catalog](../../../../../docs/recipes.json). Inspect the generated changes and rerun without `-u`. Removing a catalog registration leaves materialized projects usable.
