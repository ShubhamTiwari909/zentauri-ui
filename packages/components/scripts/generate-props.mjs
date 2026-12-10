import { existsSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import ts from "typescript";

import { readTsupList } from "./tsup-entries.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outPath = join(root, "cli", "props.json");
const srcDir = join(root, "src");

const domAllowlist = new Set([
  "children",
  "className",
  "id",
  "style",
  "title",
  "onClick",
]);

const typeFormatFlags =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType;

/**
 * Load package TypeScript compiler options and source file names.
 *
 * The generator uses the compiler type checker to resolve aliases,
 * intersections, `VariantProps<typeof ...>`, and inherited React props. It
 * reuses the package `tsconfig.json` so path resolution and JSX settings match
 * normal package development, while forcing `noEmit` because this script only
 * inspects types.
 *
 * @returns {{ options: ts.CompilerOptions, fileNames: string[] }} Compiler
 * options and source files for `ts.createProgram`.
 * @throws {Error} When `tsconfig.json` cannot be found or parsed.
 */
function readCompilerOptions() {
  const configPath = ts.findConfigFile(
    root,
    ts.sys.fileExists,
    "tsconfig.json",
  );
  if (!configPath) {
    throw new Error("Could not find packages/components/tsconfig.json");
  }

  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) {
    throw new Error(
      ts.flattenDiagnosticMessageText(config.error.messageText, "\n"),
    );
  }

  const parsed = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    dirname(configPath),
  );

  return {
    options: {
      ...parsed.options,
      noEmit: true,
      skipLibCheck: true,
    },
    fileNames: parsed.fileNames,
  };
}

/**
 * Convert a cva variant export name into the corresponding component stem.
 *
 * Examples:
 * - `accordionVariants` -> `Accordion`
 * - `accordionContentVariants` -> `AccordionContent`
 *
 * The stem is later compared with exported `*Props` type names so variant
 * options/defaults can be attached to the right subcomponent.
 *
 * @param {string} value Variant export identifier.
 * @returns {string} PascalCase subcomponent stem.
 */
function pascalCaseIdentifier(value) {
  return value
    .replace(/Variants$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Prefix internal manifest keys with the source entry kind.
 *
 * Static and animated entries can export similarly named prop types. The prefix
 * keeps generated `subcomponents[].name` values deterministic and distinct
 * while `displayName` remains clean for docs UI.
 *
 * @param {"static" | "animated"} sourceKind Entry type being processed.
 * @returns {string} Stable manifest prefix.
 */
function sourceKindPrefix(sourceKind) {
  return sourceKind === "animated" ? "animated:" : "static:";
}

/**
 * Check whether a resolved file path is inside an expected directory.
 *
 * Used to decide whether a prop declaration came from package source or from an
 * external dependency such as `@types/react`. That distinction drives DOM prop
 * filtering.
 *
 * @param {string} parent Absolute parent directory.
 * @param {string} child Absolute child path to test.
 * @returns {boolean} True when `child` is within `parent`.
 */
function isInside(parent, child) {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

/**
 * Detect whether a TypeScript declaration is explicitly exported.
 *
 * Only exported `*Props` types are part of the public API docs. Internal helper
 * types in `types.ts` should not appear in the manifest unless they are
 * intentionally exported and pass later filters.
 *
 * @param {ts.Node} node TypeScript declaration node.
 * @returns {boolean} True when the declaration has an `export` modifier.
 */
function isExported(node) {
  return Boolean(
    node.modifiers?.some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    ),
  );
}

/**
 * Normalize property names from object literal members.
 *
 * The variant parser only needs simple identifier/string/numeric keys from cva
 * config objects. Computed property names are ignored because the design-system
 * variant maps should be statically discoverable.
 *
 * @param {ts.PropertyName} name Object property name node.
 * @returns {string | undefined} Readable property name when supported.
 */
function getPropertyName(name) {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNumericLiteral(name)
  ) {
    return name.text;
  }
  return undefined;
}

/**
 * Read a string or boolean literal initializer from an AST node.
 *
 * @param {ts.Node} node Candidate initializer node.
 * @returns {string | undefined} Display-friendly literal text.
 */
function readDefaultLiteral(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return "true";
  if (node.kind === ts.SyntaxKind.FalseKeyword) return "false";
  return undefined;
}

/**
 * Convert a simple object literal into a string map.
 *
 * This reads `defaultVariants` string and boolean literals such as
 * `{ appearance: "default", size: "md", wrap: true }`. Other expressions
 * are skipped so the manifest only records statically known defaults.
 *
 * @param {ts.Node | undefined} node Candidate object literal node.
 * @returns {Record<string, string>} Property name to string literal value map.
 */
function readObjectLiteral(node) {
  if (!node || !ts.isObjectLiteralExpression(node)) {
    return {};
  }

  const values = {};
  for (const prop of node.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const name = getPropertyName(prop.name);
    const value = readDefaultLiteral(prop.initializer);
    if (name && value) {
      values[name] = value;
    }
  }
  return values;
}

/**
 * Find a named property assignment in an object literal.
 *
 * @param {ts.ObjectLiteralExpression} objectLiteral Object literal to inspect.
 * @param {string} propertyName Property name to find.
 * @returns {ts.PropertyAssignment | undefined} Matching property assignment.
 */
function findObjectProperty(objectLiteral, propertyName) {
  return objectLiteral.properties.find(
    (prop) =>
      ts.isPropertyAssignment(prop) &&
      getPropertyName(prop.name) === propertyName,
  );
}

/**
 * Resolve option keys from a cva variant map expression.
 *
 * cva configs often point at imported design-system constants such as
 * `zuiAccordionAppearances` rather than inline object literals. When the map is
 * inline, this reads object keys directly. Otherwise it asks the type checker
 * for the expression's properties so imported `as const` objects still produce
 * concrete option lists.
 *
 * @param {ts.TypeChecker} checker Active compiler type checker.
 * @param {ts.Expression} expression Variant map expression.
 * @returns {string[]} Sorted variant option keys.
 */
function getObjectKeysFromExpression(checker, expression) {
  if (ts.isObjectLiteralExpression(expression)) {
    return expression.properties
      .map((prop) =>
        ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)
          ? getPropertyName(prop.name)
          : undefined,
      )
      .filter(Boolean)
      .sort();
  }

  const type = checker.getTypeAtLocation(expression);
  return type
    .getProperties()
    .map((symbol) => symbol.getName())
    .filter((name) => name !== "__index")
    .sort();
}

/**
 * Extract cva variant groups, option keys, and default variants for a component.
 *
 * The prop type checker can tell us a prop named `appearance` exists, but the
 * cva config is the best source for display-friendly option lists and defaults.
 * This function walks `src/<directory>/<component>/variants.ts`, finds exported
 * `*Variants` variables, and records the `variants` and `defaultVariants`
 * config blocks for later merging into prop rows.
 *
 * @param {ts.Program} program TypeScript program containing package sources.
 * @param {ts.TypeChecker} checker Active compiler type checker.
 * @param {string} componentName Component or chart slug.
 * @param {"ui" | "charts"} [directory="ui"] Source directory containing the variant file.
 * @returns {Array<{ name: string, subcomponentName: string, variants: Record<string, string[]>, defaults: Record<string, string> }>} Variant metadata.
 */
function readVariantDefinitions(
  program,
  checker,
  componentName,
  directory = "ui",
) {
  const variantsPath = join(srcDir, directory, componentName, "variants.ts");
  const source = program.getSourceFile(variantsPath);
  if (!source) return [];

  const definitions = [];

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text.endsWith("Variants") &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const config = node.initializer.arguments[1];
      if (!config || !ts.isObjectLiteralExpression(config)) {
        return;
      }

      const variantsProp = findObjectProperty(config, "variants");
      const defaultsProp = findObjectProperty(config, "defaultVariants");
      const variants = {};

      if (
        variantsProp &&
        ts.isObjectLiteralExpression(variantsProp.initializer)
      ) {
        for (const prop of variantsProp.initializer.properties) {
          if (!ts.isPropertyAssignment(prop)) continue;
          const group = getPropertyName(prop.name);
          if (!group) continue;
          variants[group] = getObjectKeysFromExpression(
            checker,
            prop.initializer,
          );
        }
      }

      definitions.push({
        name: node.name.text,
        subcomponentName: pascalCaseIdentifier(node.name.text),
        variants,
        defaults: readObjectLiteral(defaultsProp?.initializer),
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(source);
  return definitions.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Read human-authored JSDoc metadata from a resolved prop symbol.
 *
 * The compiler API resolves documentation through aliases and intersections, so
 * using symbol documentation here keeps descriptions attached to props even
 * when they come through `AccordionBaseProps`, `VariantProps`, or other helper
 * types.
 *
 * @param {ts.TypeChecker} checker Active compiler type checker.
 * @param {ts.Symbol} symbol Prop symbol from the resolved props type.
 * @returns {{ description: string, tags: ts.JSDocTagInfo[] }} Plain
 * description text and parsed JSDoc tags.
 */
function getPropDocs(checker, symbol) {
  return {
    description: ts.displayPartsToString(
      symbol.getDocumentationComment(checker),
    ),
    tags: symbol.getJsDocTags(checker),
  };
}

/**
 * Extract a display default from JSDoc tags.
 *
 * Destructured runtime defaults are difficult to recover reliably from React
 * implementation files. For non-variant props, the docs convention is to use
 * `@default` or `@defaultValue` in `types.ts`; variant defaults are handled
 * separately from cva `defaultVariants`.
 *
 * @param {ts.JSDocTagInfo[]} tags JSDoc tags returned by the compiler.
 * @returns {string | undefined} Default value text from documentation tags.
 */
function getDefaultFromTags(tags) {
  const tag = tags.find(
    (item) => item.name === "default" || item.name === "defaultValue",
  );
  if (!tag?.text) return undefined;
  return (
    tag.text
      .map((part) => part.text)
      .join("")
      .trim() || undefined
  );
}

/**
 * Detect whether a prop is marked deprecated in JSDoc.
 *
 * @param {ts.JSDocTagInfo[]} tags JSDoc tags returned by the compiler.
 * @returns {boolean} True when a `@deprecated` tag is present.
 */
function hasDeprecatedTag(tags) {
  return tags.some((tag) => tag.name === "deprecated");
}

/**
 * Assign a non-variant prop to a docs table group.
 *
 * These groups are intentionally heuristic: they are presentation buckets for
 * the generated table, not a formal type-system classification. Locally
 * declared controlled-state names are promoted above generic behavior props,
 * common content/DOM props get their own groups, and external inherited props
 * are hidden behind the "Inherited HTML props" disclosure in the docs UI.
 *
 * @param {string} name Prop name.
 * @param {boolean} isDom Whether every declaration came from outside package source.
 * @returns {"controlled" | "content" | "dom" | "behavior"} Display group.
 */
function classifyProp(name, isDom) {
  if (isDom) return "dom";
  if (
    name === "value" ||
    name === "values" ||
    name === "defaultValue" ||
    name === "defaultValues" ||
    name === "checked" ||
    name === "defaultChecked" ||
    name === "open" ||
    name === "defaultOpen" ||
    name === "activeIndex" ||
    name === "defaultActiveIndex" ||
    name === "onActiveIndexChange" ||
    name.startsWith("onValue") ||
    name.startsWith("onOpen") ||
    name.startsWith("onChecked")
  ) {
    return "controlled";
  }
  if (name === "children" || name === "center") return "content";
  if (name === "className" || name === "style" || name === "id") return "dom";
  return "behavior";
}

/**
 * Determine whether a prop is optional in the public API table.
 *
 * Uses TypeScript's own optionality flag rather than looking for `undefined`
 * in the resolved type string: a required prop can legitimately accept
 * `undefined` as a *value* — `children: ReactNode` is the common case — and
 * the old string test reported every one of those as optional.
 *
 * Question tokens are still consulted as a fallback for symbols synthesised
 * from an intersection that do not carry the flag — but *every* declaration
 * has to be optional. An intersection of React's `children?: ReactNode` with a
 * local required `children: ReactNode` is required, and testing `some()` there
 * would let the inherited optional declaration win.
 *
 * @param {ts.Symbol} symbol Prop symbol.
 * @returns {boolean} True when the prop should be displayed as optional.
 */
function isOptionalProperty(symbol) {
  if ((symbol.flags & ts.SymbolFlags.Optional) !== 0) return true;
  const declarations = symbol.getDeclarations() ?? [];
  return (
    declarations.length > 0 &&
    declarations.every((declaration) => Boolean(declaration.questionToken))
  );
}

/**
 * Describe whether prop declarations are local to this package or inherited.
 *
 * A prop may have one or more declarations. If any declaration lives under
 * `src/`, we treat it as part of Zentauri's authored API and keep it. Props
 * declared only in external files, typically React DOM attribute types, are
 * considered inherited DOM props and are filtered or collapsed.
 *
 * @param {ts.Declaration[]} declarations Declaration nodes for a prop symbol.
 * @returns {{ local: boolean, external: boolean }} Declaration source flags.
 */
function getDeclarationScope(declarations) {
  const files = declarations.map((declaration) =>
    resolve(declaration.getSourceFile().fileName),
  );
  const local = files.some((file) => isInside(srcDir, file));
  const external = !local;
  return { local, external };
}

/**
 * Decide whether an individual prop should be written to the manifest.
 *
 * The main goal is to avoid dumping the entire React DOM attribute surface into
 * every component table. Locally declared props are kept, noisy `aria-*` and
 * `data-*` index-style props are skipped, undocumented `ref` props are hidden,
 * and inherited DOM props are reduced to a small allowlist that users commonly
 * override.
 *
 * @param {string} name Prop name.
 * @param {ts.Declaration[]} declarations Declaration nodes for the prop.
 * @param {string} description Resolved JSDoc description, if any.
 * @returns {boolean} True when the prop should be included in `props.json`.
 */
function shouldIncludeProp(name, declarations, description, componentName) {
  if (
    componentName === "typography" &&
    ["ref", "href", "target", "rel", "download", "referrerPolicy"].includes(
      name,
    )
  )
    return true;
  if (name === "ref" && !description) return false;
  if (name.startsWith("aria-") || name.startsWith("data-")) return false;

  const scope = getDeclarationScope(declarations);
  if (scope.local) return true;

  return domAllowlist.has(name);
}

/**
 * Decide whether an exported `*Props` type represents a public component API.
 *
 * Some exported types are implementation helpers (`BaseProps`,
 * `SectionProps`, motion preset helper props) rather than components users
 * import directly. Filtering those here keeps one table per actual subcomponent
 * while still allowing real compound exports such as `AccordionItemProps`.
 *
 * @param {string} name Exported type or interface name.
 * @returns {boolean} True when this props type should become a subcomponent table.
 */
function shouldIncludePropsType(name) {
  return !(
    name.endsWith("BaseProps") ||
    name.endsWith("SectionProps") ||
    name.endsWith("PresetMotionProps") ||
    name.endsWith("DomDragProps")
  );
}

/**
 * Normalize verbose compiler type strings for display.
 *
 * The TypeScript checker sometimes prefixes resolved aliases with
 * `import("...").`. That is technically precise but noisy for docs users, so
 * this strips those module qualifiers and collapses whitespace.
 *
 * @param {string} typeString Raw `checker.typeToString(...)` output.
 * @returns {string} Display-friendly type text.
 */
function cleanType(typeString) {
  return typeString
    .replace(/import\("[^"]+"\)\./g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Merge directly referenced cva definitions with the closest stem match.
 *
 * Root props usually map exactly (`AccordionProps` ->
 * `accordionVariants`). Compound components use stems such as
 * `AccordionContentProps` -> `accordionContentVariants`. The prefix fallback
 * handles cases where the cva export stem is slightly longer than the prop
 * type stem.
 *
 * A root can combine several `VariantProps` types, such as Toolbar inheriting
 * item sizes. Read those references instead of documenting only its root cva.
 * The stem fallback retains support for props that inherit through type aliases.
 *
 * @param {ts.TypeAliasDeclaration | ts.InterfaceDeclaration} node Props declaration.
 * @param {ts.TypeChecker} checker Active compiler type checker.
 * @param {Array<{ name: string, subcomponentName: string, variants: Record<string, string[]>, defaults: Record<string, string> }>} variantDefinitions Parsed variant definitions.
 * @returns {{ variants: Record<string, string[]>, defaults: Record<string, string> } | undefined} Matching variant metadata.
 */
function findVariantDefinition(
  node,
  checker,
  variantDefinitions,
  componentName,
) {
  const stem = node.name.text.replace(/Props$/, "");
  const exact = variantDefinitions.find(
    (definition) => definition.subcomponentName === stem,
  );
  const lowerStem = stem.toLowerCase();
  // Preserve the existing component matching boundary; exported helper aliases
  // without a component stem should not acquire their own variant tables.
  const matches = new Set(
    exact
      ? [exact]
      : componentName === "typography"
        ? variantDefinitions.filter((definition) =>
            definition.subcomponentName.toLowerCase().startsWith(lowerStem),
          )
        : variantDefinitions
            .filter((definition) =>
              definition.subcomponentName.toLowerCase().startsWith(lowerStem),
            )
            .slice(0, 1),
  );
  if (componentName !== "typography" && !matches.size) return undefined;
  const visited = new Set();
  function visit(child) {
    if (visited.has(child)) return;
    visited.add(child);
    if (
      ts.isTypeReferenceNode(child) &&
      ts.isIdentifier(child.typeName) &&
      child.typeName.text === "VariantProps"
    ) {
      const argument = child.typeArguments?.[0];
      if (argument && ts.isTypeQueryNode(argument)) {
        let symbol = checker.getSymbolAtLocation(argument.exprName);
        if (symbol && symbol.flags & ts.SymbolFlags.Alias)
          symbol = checker.getAliasedSymbol(symbol);
        const definition = variantDefinitions.find(
          (entry) => entry.name === symbol?.name,
        );
        if (definition) matches.add(definition);
      }
    }
    if (
      componentName === "typography" &&
      ts.isTypeReferenceNode(child) &&
      ts.isIdentifier(child.typeName)
    ) {
      let symbol = checker.getSymbolAtLocation(child.typeName);
      if (symbol && symbol.flags & ts.SymbolFlags.Alias)
        symbol = checker.getAliasedSymbol(symbol);
      for (const declaration of symbol?.declarations ?? []) {
        if (
          isInside(srcDir, declaration.getSourceFile().fileName) &&
          (ts.isTypeAliasDeclaration(declaration) ||
            ts.isInterfaceDeclaration(declaration))
        ) {
          visit(declaration);
        }
      }
    }
    ts.forEachChild(child, visit);
  }
  visit(node);
  if (!matches.size) return undefined;
  return {
    variants: Object.assign({}, ...[...matches].map((entry) => entry.variants)),
    defaults: Object.assign({}, ...[...matches].map((entry) => entry.defaults)),
  };
}

/**
 * Build a stable sort key for prop rows.
 *
 * Sorting by group first makes generated diffs readable and keeps the docs
 * table predictable: variants first, then state, behavior, content, and
 * inherited DOM props.
 *
 * @param {{ group: string, name: string }} prop Manifest prop row.
 * @returns {string} Stable sort key.
 */
function propSortValue(prop) {
  const groups = ["variant", "controlled", "behavior", "content", "dom"];
  return `${groups.indexOf(prop.group)}:${prop.name}`;
}

/**
 * Convert one exported props type/interface declaration into manifest rows.
 *
 * This is the core docgen pass. It asks the compiler for the fully resolved
 * type of the props declaration, iterates the resulting property symbols,
 * filters inherited noise, formats type strings, merges JSDoc metadata, and
 * upgrades cva-backed props into variant rows with options/defaults.
 *
 * @param {ts.TypeAliasDeclaration | ts.InterfaceDeclaration} node Exported `*Props` declaration.
 * @param {ts.TypeChecker} checker Active compiler type checker.
 * @param {{ variants: Record<string, string[]>, defaults: Record<string, string> } | undefined} variantDefinition Matching cva metadata.
 * @param {string} componentName UI component slug.
 * @returns {Array<Record<string, unknown>>} Sorted prop manifest rows.
 */
function readPropsForNode(node, checker, variantDefinition, componentName) {
  const type = checker.getTypeAtLocation(node.name);
  const props = [];

  for (const symbol of type.getProperties()) {
    const name = symbol.getName();
    const declarations = symbol.getDeclarations() ?? [];
    const { description, tags } = getPropDocs(checker, symbol);

    if (!shouldIncludeProp(name, declarations, description, componentName)) {
      continue;
    }

    const valueDeclaration = declarations[0] ?? node;
    const propType = checker.getTypeOfSymbolAtLocation(
      symbol,
      valueDeclaration,
    );
    const typeString = cleanType(
      checker.typeToString(propType, valueDeclaration, typeFormatFlags),
    );
    const scope = getDeclarationScope(declarations);
    const variantOptions = variantDefinition?.variants[name];
    const jsDocDefault = getDefaultFromTags(tags);

    props.push({
      name,
      type: variantOptions ? "enum" : typeString,
      required: !isOptionalProperty(symbol),
      ...(variantOptions
        ? {
            default: variantDefinition.defaults[name],
            group: "variant",
            isVariant: true,
            options: variantOptions,
            variantGroup: name,
          }
        : {
            ...(jsDocDefault ? { default: jsDocDefault } : {}),
            group: classifyProp(name, scope.external),
          }),
      ...(description ? { description } : {}),
      deprecated: hasDeprecatedTag(tags),
    });
  }

  return props.sort((a, b) => propSortValue(a).localeCompare(propSortValue(b)));
}

/**
 * Read all public props declarations for one static or animated component entry.
 *
 * Static entries inspect `src/ui/<name>/types.ts or src/charts/<name>/types.ts` and merge cva metadata from
 * `variants.ts`. Animated entries inspect `src/ui/<name>/animated/types.ts`;
 * they intentionally do not merge static cva definitions because animated prop
 * types usually extend static props and add motion-specific behavior.
 *
 * @param {{ program: ts.Program, checker: ts.TypeChecker, componentName: string, sourceKind: "static" | "animated", directory?: "ui" | "charts" }} params Extraction inputs.
 * @returns {Array<{ name: string, displayName: string, propsType: string, source: string, props: Array<Record<string, unknown>> }>} Subcomponent manifest entries.
 */
function readPropsFile({
  program,
  checker,
  componentName,
  sourceKind,
  directory = "ui",
}) {
  const typeFile = join(
    srcDir,
    directory,
    componentName,
    sourceKind === "animated" ? "animated/types.ts" : "types.ts",
  );

  if (!existsSync(typeFile)) {
    return [];
  }

  const source = program.getSourceFile(typeFile);
  if (!source) {
    return [];
  }

  const variantDefinitions =
    sourceKind === "static"
      ? readVariantDefinitions(program, checker, componentName, directory)
      : [];

  const subcomponents = [];

  for (const statement of source.statements) {
    const isPropsDeclaration =
      (ts.isTypeAliasDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement)) &&
      isExported(statement) &&
      statement.name.text.endsWith("Props") &&
      shouldIncludePropsType(statement.name.text);

    if (!isPropsDeclaration) {
      continue;
    }

    const propsType = statement.name.text;
    const props = readPropsForNode(
      statement,
      checker,
      findVariantDefinition(
        statement,
        checker,
        variantDefinitions,
        componentName,
      ),
      componentName,
    );

    if (props.length === 0) {
      continue;
    }

    const name = propsType.replace(/Props$/, "");
    subcomponents.push({
      name: `${sourceKindPrefix(sourceKind)}${name}`,
      displayName: name,
      propsType,
      source: sourceKind,
      props,
    });
  }

  return subcomponents.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Read props from the standalone Permission System entry. Resolve each public
 * component's own parameter so Can and Cannot both appear with their shared type.
 * @param {ts.Program} program
 * @param {ts.TypeChecker} checker
 */
function readPermissionProps(program, checker) {
  const entry = program.getSourceFile(join(srcDir, "permission", "index.ts"));
  const entrySymbol = entry && checker.getSymbolAtLocation(entry);
  if (!entrySymbol) {
    throw new Error(
      "Could not load the Permission System entry for props metadata.",
    );
  }

  const subcomponents = [];
  for (const exported of checker.getExportsOfModule(entrySymbol)) {
    const name = exported.getName();
    if (!/^[A-Z]/.test(name)) continue;

    const symbol =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported;
    const component = symbol.valueDeclaration;
    if (!component || !ts.isFunctionDeclaration(component)) continue;

    const annotation = component.parameters[0]?.type;
    if (!annotation) continue;

    const type = checker.getTypeAtLocation(annotation);
    const propsDeclaration = (type.aliasSymbol ?? type.symbol)
      ?.getDeclarations()
      ?.find(
        (node) =>
          ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node),
      );
    if (!propsDeclaration) continue;

    const props = readPropsForNode(
      propsDeclaration,
      checker,
      undefined,
      "permission",
    );
    if (props.length === 0) continue;

    subcomponents.push({
      name: `static:${name}`,
      displayName: name,
      propsType: propsDeclaration.name.text,
      source: "static",
      props,
    });
  }
  return subcomponents.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Build the complete props documentation manifest in memory.
 *
 * This is exported so `check-props.mjs` can regenerate the expected manifest
 * without writing to disk. It covers static and animated UI entries from
 * `tsup.config.ts` and the standalone Permission System entry.
 *
 * @returns {{
 *   $schema: string,
 *   version: number,
 *   generatedFrom: string,
 *   components: Record<string, { slug: string, subcomponents: Array<Record<string, unknown>> }>
 * }} Fully generated props manifest.
 */
export function buildPropsManifest() {
  const uiComponentNames = readTsupList("uiComponentNames");
  const uiAnimatedComponentNames = new Set(
    readTsupList("uiAnimatedComponentNames"),
  );
  const componentNames = [
    ...new Set([
      ...readTsupList("chartEntryNames"),
      ...uiComponentNames,
      ...uiAnimatedComponentNames,
      "permission",
    ]),
  ].sort();
  const { options, fileNames } = readCompilerOptions();
  const program = ts.createProgram(fileNames, options);
  const checker = program.getTypeChecker();
  const components = {};

  for (const componentName of componentNames) {
    const subcomponents =
      componentName === "permission"
        ? readPermissionProps(program, checker)
        : [
            ...readPropsFile({
              program,
              checker,
              componentName,
              sourceKind: "static",
              directory:
                uiComponentNames.includes(componentName) ||
                uiAnimatedComponentNames.has(componentName)
                  ? "ui"
                  : "charts",
            }),
            ...(uiAnimatedComponentNames.has(componentName)
              ? readPropsFile({
                  program,
                  checker,
                  componentName,
                  sourceKind: "animated",
                })
              : []),
          ];

    if (subcomponents.length === 0) {
      continue;
    }

    components[componentName] = {
      slug: componentName,
      subcomponents,
    };
  }

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    version: 1,
    generatedFrom:
      "packages/components/tsup.config.ts uiComponentNames + uiAnimatedComponentNames + chartEntryNames and packages/components/src/permission/index.ts",
    components,
  };
}

/**
 * Serialize the manifest with deterministic formatting.
 *
 * Keeping the exact `JSON.stringify(..., null, 2) + "\n"` format in one helper
 * means the writer and freshness checker compare identical bytes.
 *
 * @param {Record<string, unknown>} manifest Manifest returned by `buildPropsManifest`.
 * @returns {string} Pretty JSON with a trailing newline.
 */
export function serializePropsManifest(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/**
 * CLI entrypoint for `pnpm --filter @zentauri-ui/zentauri-components generate:props`.
 *
 * Generates `packages/components/cli/props.json`, which is checked into the
 * repository and consumed by the docs app through the package export
 * `@zentauri-ui/zentauri-components/props.json`.
 *
 * @returns {void}
 */
function main() {
  const manifest = buildPropsManifest();
  writeFileSync(outPath, serializePropsManifest(manifest), "utf8");
  console.log(
    `Wrote ${outPath} (${Object.keys(manifest.components).length} components)`,
  );
}

// `process.argv[1]` is undefined under a scriptless `node -e` / `--import`,
// where pathToFileURL would throw before this module could be imported.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
