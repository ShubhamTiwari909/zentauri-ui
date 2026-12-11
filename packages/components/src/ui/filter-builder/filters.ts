import type { FilterField, FilterGroup, FilterRule } from "./types";

export const emptyFilterGroup: FilterGroup = {
  id: "root",
  kind: "group",
  combinator: "and",
  children: [],
};

export const maxFilterDepth = 3;
export const maxGroupChildren = 8;
export const maxFilterNodes = 16;

export function operatorsFor(field: FilterField) {
  return field.options
    ? (["equals", "not-equals"] as const)
    : (["equals", "not-equals", "contains"] as const);
}

/** Validate a serialized filter against the fields allowed in the current view. */
export function parseFilterGroup(
  json: string,
  fields: readonly FilterField[],
): FilterGroup | null {
  // Allow JSON escape sequences for every character in a full tree.
  if (json.length > 32_000) return null;
  const fieldMap = new Map(fields.map((field) => [field.id, field]));
  const ids = new Set<string>();

  function valid(
    node: unknown,
    depth: number,
  ): node is FilterGroup | FilterRule {
    if (
      !node ||
      typeof node !== "object" ||
      !("id" in node) ||
      typeof node.id !== "string" ||
      !node.id ||
      node.id.length > 128 ||
      ids.has(node.id) ||
      !("kind" in node)
    )
      return false;
    ids.add(node.id);
    if (ids.size > maxFilterNodes) return false;

    if (node.kind === "group") {
      return (
        depth <= maxFilterDepth &&
        "combinator" in node &&
        (node.combinator === "and" || node.combinator === "or") &&
        "children" in node &&
        Array.isArray(node.children) &&
        node.children.length <= maxGroupChildren &&
        node.children.every((child) => valid(child, depth + 1))
      );
    }

    if (
      node.kind !== "rule" ||
      !("field" in node) ||
      typeof node.field !== "string" ||
      !("value" in node) ||
      typeof node.value !== "string" ||
      !("operator" in node)
    )
      return false;
    const field = fieldMap.get(node.field);
    return Boolean(
      field &&
      operatorsFor(field).some((operator) => operator === node.operator) &&
      (field.options
        ? node.value === "" ||
          field.options.some((option) => option.value === node.value)
        : node.value.length <= 200),
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  return valid(parsed, 1) && parsed.kind === "group" ? parsed : null;
}

/** Evaluate a tree against a record. Empty groups and blank rules are ignored. */
export function matchesFilter(
  group: FilterGroup,
  readField: (field: string) => string,
): boolean {
  function evaluate(node: FilterGroup | FilterRule): boolean | undefined {
    if (node.kind === "rule") {
      const expected = node.value.trim().toLowerCase();
      if (!expected) return undefined;
      const current = readField(node.field).trim().toLowerCase();
      if (node.operator === "contains") return current.includes(expected);
      return node.operator === "equals"
        ? current === expected
        : current !== expected;
    }
    const active = node.children
      .map(evaluate)
      .filter((result) => result !== undefined);
    if (active.length === 0) return undefined;
    return node.combinator === "and"
      ? active.every(Boolean)
      : active.some(Boolean);
  }
  return evaluate(group) ?? true;
}
