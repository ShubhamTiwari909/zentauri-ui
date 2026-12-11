export type FilterOperator = "equals" | "not-equals" | "contains";

export type FilterField = {
  id: string;
  label: string;
  options?: readonly { value: string; label: string }[];
};

export type FilterRule = {
  id: string;
  kind: "rule";
  field: string;
  operator: FilterOperator;
  value: string;
};

export type FilterGroup = {
  id: string;
  kind: "group";
  combinator: "and" | "or";
  children: readonly (FilterGroup | FilterRule)[];
};

export type FilterBuilderProps = {
  /** Fields available to each rule. Fields with options use exact comparisons. */
  fields: readonly FilterField[];
  /** The controlled tree of filter groups and rules. */
  value: FilterGroup;
  onValueChange: (value: FilterGroup) => void;
  disabled?: boolean;
  className?: string;
};
