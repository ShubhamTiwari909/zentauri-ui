"use client";

import { useId, type ComponentPropsWithoutRef } from "react";
import {
  zuiFilterBuilderControl,
  zuiFilterBuilderSelect,
  zuiFilterBuilderSelectIcon,
} from "../../design-system/filter-builder";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import {
  maxFilterDepth,
  maxFilterNodes,
  maxGroupChildren,
  operatorsFor,
  ruleError,
  unary,
} from "./filters";
import type { FilterBuilderProps, FilterGroup, FilterRule } from "./types";
import { filterBuilderVariants } from "./variants";

const operatorLabels = {
  equals: "Is",
  "not-equals": "Is not",
  contains: "Contains",
  "less-than": "Less than",
  "greater-than": "Greater than",
  before: "Before",
  after: "After",
  between: "Between",
  "is-empty": "Is empty",
  "is-not-empty": "Is not empty",
};

function FilterSelect({
  className,
  ...props
}: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="relative block min-w-0">
      <select
        {...props}
        className={cn(
          zuiFilterBuilderControl,
          zuiFilterBuilderSelect,
          className,
        )}
      />
      <svg
        aria-hidden="true"
        className={zuiFilterBuilderSelectIcon}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </span>
  );
}

function nextId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(2)), (value) =>
    value.toString(36),
  ).join("-");
}

function countNodes(group: FilterGroup): number {
  return (
    1 +
    group.children.reduce(
      (count, child) =>
        count + (child.kind === "group" ? countNodes(child) : 1),
      0,
    )
  );
}

export function FilterBuilder({
  fields,
  value,
  onValueChange,
  disabled,
  className,
}: FilterBuilderProps) {
  const labelId = useId();
  const nodeCount = countNodes(value);

  function newRule(): FilterRule {
    return {
      kind: "rule",
      id: nextId(),
      field: fields[0]?.id ?? "",
      operator: "equals",
      value: "",
    };
  }

  function renderGroup(
    group: FilterGroup,
    update: (group: FilterGroup) => void,
    depth = 1,
    remove?: () => void,
  ) {
    const addDisabled =
      fields.length === 0 ||
      group.children.length >= maxGroupChildren ||
      nodeCount >= maxFilterNodes;
    let ruleNumber = 0;
    return (
      <fieldset
        disabled={disabled}
        className={cn(filterBuilderVariants(), depth === 1 && className)}
        aria-label={depth === 1 ? undefined : "Nested filter group"}
        aria-labelledby={depth === 1 ? labelId : undefined}
      >
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <span id={depth === 1 ? labelId : undefined}>Match</span>
            <FilterSelect
              aria-label="Match rules"
              className="w-auto"
              value={group.combinator}
              onChange={(event) =>
                update({
                  ...group,
                  combinator: event.target.value === "or" ? "or" : "and",
                })
              }
            >
              <option value="and">All rules</option>
              <option value="or">Any rule</option>
            </FilterSelect>
          </label>
          {remove && (
            <Button size="sm" type="button" appearance="ghost" onClick={remove}>
              Remove group
            </Button>
          )}
        </div>
        {group.children.map((node, index) => {
          const replace = (replacement: FilterGroup | FilterRule) =>
            update({
              ...group,
              children: group.children.map((child, position) =>
                position === index ? replacement : child,
              ),
            });
          const removeNode = () =>
            update({
              ...group,
              children: group.children.filter(
                (_, position) => position !== index,
              ),
            });
          if (node.kind === "group")
            return (
              <div key={node.id}>
                {renderGroup(node, replace, depth + 1, removeNode)}
              </div>
            );
          ruleNumber += 1;
          const field = fields.find((entry) => entry.id === node.field);
          const error = field && ruleError(node, field);
          const errorId = labelId + "-error-" + node.id;
          const range = node.operator === "between";
          return (
            <div
              key={node.id}
              role="group"
              aria-label={`Rule ${ruleNumber}`}
              className="grid min-w-0 grid-cols-1 items-start gap-2 @min-[35rem]/filter-group:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)_auto]"
            >
              <FilterSelect
                aria-label="Field"
                value={node.field}
                onChange={(event) =>
                  replace({
                    ...node,
                    field: event.target.value,
                    operator: "equals",
                    value: "",
                    valueTo: undefined,
                  })
                }
              >
                {!field && (
                  <option value={node.field} disabled>
                    Unavailable field
                  </option>
                )}
                {fields.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect
                aria-label="Operator"
                value={node.operator}
                disabled={!field}
                onChange={(event) => {
                  const operator =
                    field &&
                    operatorsFor(field).find(
                      (option) => option === event.target.value,
                    );
                  if (operator)
                    replace({
                      ...node,
                      operator,
                      value: unary(operator) ? "" : node.value,
                      valueTo: operator === "between" ? "" : undefined,
                    });
                }}
              >
                {field &&
                  operatorsFor(field).map((operator) => (
                    <option key={operator} value={operator}>
                      {operatorLabels[operator]}
                    </option>
                  ))}
              </FilterSelect>
              {unary(node.operator) ? (
                <span className="hidden @min-[35rem]/filter-group:block" />
              ) : field?.options ? (
                <FilterSelect
                  aria-label="Value"
                  value={node.value}
                  onChange={(event) =>
                    replace({ ...node, value: event.target.value })
                  }
                >
                  <option value="">Choose a value</option>
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </FilterSelect>
              ) : (
                <div className="min-w-0 space-y-1">
                  {(["value", "valueTo"] as const)
                    .slice(0, range ? 2 : 1)
                    .map((key) => (
                      <input
                        key={key}
                        type={field?.type ?? "text"}
                        step={field?.type === "number" ? "any" : undefined}
                        aria-label={
                          range
                            ? key === "value"
                              ? "Lower bound"
                              : "Upper bound"
                            : "Value"
                        }
                        aria-invalid={!!error}
                        aria-describedby={error ? errorId : undefined}
                        className={zuiFilterBuilderControl}
                        disabled={!field}
                        placeholder={
                          range
                            ? key === "value"
                              ? "From"
                              : "To"
                            : "Enter a value"
                        }
                        value={node[key] ?? ""}
                        maxLength={200}
                        onChange={(event) =>
                          replace({ ...node, [key]: event.target.value })
                        }
                      />
                    ))}
                  {error && (
                    <p className="text-xs" id={errorId} role="alert">
                      {error}
                    </p>
                  )}
                </div>
              )}
              <Button
                type="button"
                size="sm"
                appearance="ghost"
                className="justify-self-start"
                onClick={removeNode}
              >
                Remove rule
              </Button>
            </div>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            appearance="outline"
            disabled={addDisabled}
            onClick={() =>
              update({ ...group, children: [...group.children, newRule()] })
            }
          >
            Add rule
          </Button>
          {depth < maxFilterDepth && (
            <Button
              type="button"
              size="sm"
              appearance="ghost"
              disabled={addDisabled || nodeCount + 2 > maxFilterNodes}
              onClick={() =>
                update({
                  ...group,
                  children: [
                    ...group.children,
                    {
                      id: nextId(),
                      kind: "group",
                      combinator: "and",
                      children: [newRule()],
                    },
                  ],
                })
              }
            >
              Add group
            </Button>
          )}
        </div>
      </fieldset>
    );
  }

  return renderGroup(value, onValueChange);
}
