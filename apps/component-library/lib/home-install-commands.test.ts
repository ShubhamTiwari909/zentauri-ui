import { expect, it } from "vitest";

import {
  animatedComponents,
  uiComponents,
} from "../../../packages/components/cli/registry.json";
import { CLI_ADD_COMMANDS } from "./home-install-commands";

it("includes every vendorable UI component once in each package-manager command", () => {
  const expected = [
    ...new Set([...uiComponents, ...animatedComponents]),
  ].sort();
  const prefixes = {
    npm: "npx @zentauri-ui/zentauri-components add ",
    pnpm: "pnpm dlx @zentauri-ui/zentauri-components add ",
    yarn: "yarn dlx @zentauri-ui/zentauri-components add ",
  } as const;

  for (const manager of ["npm", "pnpm", "yarn"] as const) {
    const command = CLI_ADD_COMMANDS[manager];
    const prefix = prefixes[manager];
    expect(command.startsWith(prefix)).toBe(true);
    expect(command.slice(prefix.length).split(" ").sort()).toEqual(expected);
  }
});
