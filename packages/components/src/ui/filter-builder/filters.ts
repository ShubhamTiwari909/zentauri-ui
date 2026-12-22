import type {
  FilterField,
  FilterGroup,
  FilterRule,
  FilterOperator,
} from "./types";

export const emptyFilterGroup: FilterGroup = {
  id: "root",
  kind: "group",
  combinator: "and",
  children: [],
};

export const maxFilterDepth = 3;
export const maxGroupChildren = 8;
export const maxFilterNodes = 16;

export function operatorsFor(field: FilterField): FilterOperator[] {
  const operators: FilterOperator[] = ["equals", "not-equals"];
  if (!field.options) {
    if (field.type === "number")
      operators.push("greater-than", "less-than", "between");
    else if (field.type === "date")
      operators.push("before", "after", "between");
    else operators.push("contains");
  }
  return [...operators, "is-empty", "is-not-empty"];
}

export function unary(operator: FilterOperator) {
  return operator === "is-empty" || operator === "is-not-empty";
}

// Calendar days compare without converting a local date to an instant.
function ordered(value: string, type: "number" | "date"): number {
  if (type === "number")
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)
      ? Number(value)
      : NaN;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000"))
    return NaN;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) &&
    date.toISOString().slice(0, 10) === value
    ? date.valueOf()
    : NaN;
}

export function ruleError(
  rule: FilterRule,
  field: FilterField,
): string | undefined {
  const { operator, value, valueTo } = rule;
  if (operator !== "between" && valueTo !== undefined)
    return "Unexpected upper bound.";
  if (unary(operator))
    return value === "" ? undefined : "Clear the value for an empty check.";
  if (field.options)
    return value === "" ||
      field.options.some((option) => option.value === value)
      ? undefined
      : "Choose a listed value.";
  if (value.length > 200 || (valueTo?.length ?? 0) > 200)
    return "Value is too long.";
  if (!field.type || field.type === "text") return;
  if (!value && operator !== "between") return;
  const lower = ordered(value, field.type);
  const upper =
    operator === "between" ? ordered(valueTo ?? "", field.type) : lower;
  if (!Number.isFinite(lower) || !Number.isFinite(upper))
    return operator === "between"
      ? "Enter both valid bounds."
      : "Enter a valid " + field.type + ".";
  if (lower > upper) return "The upper bound must be at least the lower bound.";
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
    if (
      !field ||
      !operatorsFor(field).some((operator) => operator === node.operator) ||
      ("valueTo" in node && typeof node.valueTo !== "string")
    )
      return false;
    return !ruleError(node as FilterRule, field);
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
  readField: (field: string) => string | number | null | undefined,
  fields: readonly FilterField[] = [],
): boolean {
  function evaluate(node: FilterGroup | FilterRule): boolean | undefined {
    if (node.kind === "rule") {
      if (
        !unary(node.operator) &&
        !node.value.trim() &&
        node.operator !== "between"
      )
        return undefined;
      const current = String(readField(node.field) ?? "").trim();
      if (node.operator === "is-empty") return current === "";
      if (node.operator === "is-not-empty") return current !== "";
      const field = fields.find((entry) => entry.id === node.field);
      const type = field?.options ? "text" : field?.type;
      if (type === "number" || type === "date") {
        const actual = ordered(current, type);
        const expected = ordered(node.value, type);
        if (!Number.isFinite(actual) || !Number.isFinite(expected))
          return false;
        switch (node.operator) {
          case "equals":
            return actual === expected;
          case "not-equals":
            return actual !== expected;
          case "before":
          case "less-than":
            return actual < expected;
          case "after":
          case "greater-than":
            return actual > expected;
          case "between": {
            const end = ordered(node.valueTo ?? "", type);
            return Number.isFinite(end) && actual >= expected && actual <= end;
          }
          default:
            return false;
        }
      }
      const expected = node.value.trim().toLowerCase();
      const text = current.toLowerCase();
      if (node.operator === "contains") return text.includes(expected);
      return node.operator === "equals"
        ? text === expected
        : node.operator === "not-equals" && text !== expected;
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
