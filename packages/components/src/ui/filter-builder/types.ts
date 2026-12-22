export type FilterOperator =
  | "equals"
  | "not-equals"
  | "contains"
  | "greater-than"
  | "less-than"
  | "before"
  | "after"
  | "between"
  | "is-empty"
  | "is-not-empty";

export type FilterField = {
  id: string;
  label: string;
  /** Defaults to text. Explicit choices take precedence. Dates use YYYY-MM-DD. */
  type?: "text" | "number" | "date";
  options?: readonly { value: string; label: string }[];
};

export type FilterRule = {
  id: string;
  kind: "rule";
  field: string;
  operator: FilterOperator;
  value: string;
  /** Inclusive upper bound for between. */
  valueTo?: string;
};

export type FilterGroup = {
  id: string;
  kind: "group";
  combinator: "and" | "or";
  children: readonly (FilterGroup | FilterRule)[];
};

export type FilterBuilderProps = {
  /** Fields available to each rule. Set type to number or date for ordered comparisons and ranges. */
  fields: readonly FilterField[];
  /** The controlled tree of filter groups and rules. */
  value: FilterGroup;
  onValueChange: (value: FilterGroup) => void;
  disabled?: boolean;
  className?: string;
};
