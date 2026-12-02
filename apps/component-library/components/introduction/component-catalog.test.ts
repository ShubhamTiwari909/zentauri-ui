import { expect, it } from "vitest";

import { sidebarComponentGroups } from "@/components/sidebar/sidebar-data";
import { componentsData } from "./data";

it("includes the same preview routes in the catalog and the component sidebar groups", () => {
  const catalog = componentsData.map(({ href }) => href).sort();
  const sidebar = sidebarComponentGroups
    .flatMap(({ items }) => items.map(({ href }) => href))
    .sort();

  expect(catalog).toEqual(sidebar);
});
