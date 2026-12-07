import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { zuiGlobalThemeTokens as tokens } from "@zentauri-ui/zentauri-components/design-system/tokens";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { Card } from "@zentauri-ui/zentauri-components/ui/card";
import { CopyButton } from "@zentauri-ui/zentauri-components/ui/copy-button";
import { Grid, type GridGap } from "@zentauri-ui/zentauri-components/ui/grid";
import { Heading, Text } from "@zentauri-ui/zentauri-components/ui/typography";

import {
  componentTokenReferenceGroups,
  zuiTokenReferences,
} from "./token-reference-data";

const typographyTokens =
  componentTokenReferenceGroups.find(({ slug }) => slug === "typography")
    ?.tokens ?? [];
const gridTokens =
  componentTokenReferenceGroups.find(({ slug }) => slug === "grid")?.tokens ??
  [];
const gaps = [
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
] as const satisfies readonly GridGap[];

const typographySamples = [
  { label: "Page title", level: 1, sample: "A place to begin" },
  { label: "Section heading", level: 2, sample: "Give each section a name" },
  {
    label: "Subheading",
    level: 3,
    sample: "Guide the reader through the details",
  },
] as const;

const colorGroups = [
  {
    label: "Brand and surfaces",
    columns: "xl:grid-cols-3",
    colors: [
      { label: "Brand", light: tokens.brand, dark: tokens.brandDark },
      { label: "Foreground", light: tokens.fg, dark: tokens.fgDark },
      {
        label: "Muted surface",
        light: tokens.surfaceMuted,
        dark: tokens.surfaceMutedDark,
      },
    ],
  },
  {
    label: "Status",
    columns: "xl:grid-cols-4",
    colors: [
      {
        label: "Success",
        light: tokens.statusSuccess,
        dark: tokens.statusSuccessDark,
      },
      {
        label: "Warning",
        light: tokens.statusWarning,
        dark: tokens.statusWarningDark,
      },
      {
        label: "Error",
        light: tokens.statusError,
        dark: tokens.statusErrorDark,
      },
      { label: "Info", light: tokens.statusInfo, dark: tokens.statusInfoDark },
    ],
  },
] as const;

const headingClass =
  "text-2xl font-semibold tracking-tight text-site-dark-ink sm:text-3xl";
const descriptionClass = "max-w-prose text-sm leading-6 text-site-dark-muted";
const sectionClass =
  "min-w-0 scroll-mt-44 space-y-5 border-t border-site-dark-line pt-6 sm:scroll-mt-24 sm:pt-8";
const specimenClass = "text-site-dark-ink!";
const codeClass = "wrap-anywhere font-mono text-xs text-site-dark-muted";

function globalFallback(name: string) {
  return zuiTokenReferences.find((token) => token.name === name)?.fallback;
}

function TypographySample({
  label,
  tokenPrefix,
  children,
}: {
  label: string;
  tokenPrefix: string;
  children: ReactNode;
}) {
  const sizeName = `${tokenPrefix}-size`;
  const sizes = [
    { name: sizeName, label: "base" },
    { name: `${sizeName}-md`, label: "from md" },
  ].flatMap(({ name, label }) => {
    const token = typographyTokens.find((token) => token.name === name);
    return token ? [`${token.fallback} ${label}`] : [];
  });
  const leading = typographyTokens.find(
    (token) => token.name === `${tokenPrefix}-leading`,
  )?.fallback;
  const weight = typographyTokens.find(
    (token) => token.name === `${tokenPrefix}-weight`,
  )?.fallback;

  return (
    <div className="grid gap-3 py-4 lg:grid-cols-[minmax(11rem,1fr)_minmax(0,2fr)] lg:items-center">
      <dt className="space-y-1 text-sm font-semibold text-site-dark-ink">
        <span>{label}</span>
        <code className={`block ${codeClass}`}>
          {sizes.length ? sizeName : tokenPrefix}
        </code>
        {sizes.length ? (
          <p className="text-xs font-normal text-site-dark-muted">
            {sizes.join(" / ")}
          </p>
        ) : null}
        {leading ? (
          <p className="text-xs font-normal text-site-dark-muted">
            Line height {leading}
            {weight && weight !== "initial" ? ` · Weight ${weight}` : ""}
          </p>
        ) : null}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function TypographySpecimens() {
  return (
    <section
      id="typography"
      aria-labelledby="typography-heading"
      className={sectionClass}
    >
      <div className="space-y-2">
        <h2 id="typography-heading" className={headingClass}>
          Typography
        </h2>
        <p className={descriptionClass}>
          Use headings to establish hierarchy, body text for reading, and
          captions for supporting details.
        </p>
      </div>
      <dl className="divide-y divide-site-dark-line border-y border-site-dark-line">
        {typographySamples.map(({ label, level, sample }) => (
          <TypographySample
            key={label}
            label={label}
            tokenPrefix={`--zui-typography-heading-${level}`}
          >
            <Heading level={3} displayLevel={level} className={specimenClass}>
              {sample}
            </Heading>
          </TypographySample>
        ))}
        <TypographySample label="Body" tokenPrefix="--zui-typography-text-base">
          <Text preset="body" className={specimenClass}>
            Give each paragraph enough room to breathe.
          </Text>
        </TypographySample>
        <TypographySample
          label="Caption"
          tokenPrefix="--zui-typography-text-sm"
        >
          <Text preset="caption" className={specimenClass}>
            Updated yesterday
          </Text>
        </TypographySample>
        <TypographySample
          label="Monospace"
          tokenPrefix="--zui-typography-font-mono"
        >
          <Text font="mono" className={specimenClass}>
            {'font="mono"'}
          </Text>
        </TypographySample>
      </dl>
      <Link
        href="/preview/typography/scale"
        className="text-sm font-semibold text-site-accent underline underline-offset-4"
      >
        Explore the full type scale and presets
      </Link>
    </section>
  );
}

function ColorSpecimens() {
  return (
    <section
      id="colors"
      aria-labelledby="colors-heading"
      className={sectionClass}
    >
      <div className="space-y-2">
        <h2 id="colors-heading" className={headingClass}>
          Colors
        </h2>
        <p className={descriptionClass}>
          Pick tokens by role. These swatches show the default light and dark
          values side by side. Each copy button copies the CSS variable name.
        </p>
      </div>
      {colorGroups.map(({ label, colors, columns }) => (
        <div key={label} className="space-y-3">
          <h3 className="text-sm font-semibold text-site-dark-ink">{label}</h3>
          <ul className={`grid gap-x-3 gap-y-5 sm:grid-cols-2 ${columns}`}>
            {colors.map(({ label: role, light, dark }) => (
              <li key={role} className="min-w-0 space-y-2">
                <p className="text-sm font-semibold text-site-dark-ink">
                  {role}
                </p>
                <div
                  className="grid h-16 grid-cols-2 overflow-hidden rounded-xl border border-site-dark-line"
                  aria-hidden="true"
                >
                  <span style={{ backgroundColor: globalFallback(light) }} />
                  <span style={{ backgroundColor: globalFallback(dark) }} />
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  {[
                    { mode: "Light", name: light },
                    { mode: "Dark", name: dark },
                  ].map(({ mode, name }) => (
                    <div key={name} className="min-w-0 space-y-1">
                      <dt className="flex items-center justify-between gap-1 text-xs text-site-dark-muted">
                        <span>{mode}</span>
                        <CopyButton
                          value={name}
                          size="sm"
                          appearance="ghost"
                          className="text-site-dark-ink! hover:bg-site-docs-panel!"
                          label={`Copy ${name}`}
                          copiedLabel={`Copied ${name}`}
                        />
                      </dt>
                      <dd className={codeClass}>
                        <code className="block">{globalFallback(name)}</code>
                        <code className="block">{name}</code>
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function SpacingSpecimens() {
  return (
    <section
      id="spacing"
      aria-labelledby="spacing-heading"
      className={sectionClass}
    >
      <div className="space-y-2">
        <h2 id="spacing-heading" className={headingClass}>
          Spacing
        </h2>
        <p className={descriptionClass}>
          Use the Grid gap scale to space related items. Each pair below uses
          the named gap on a two-column Grid.
        </p>
      </div>
      <dl className="divide-y divide-site-dark-line border-y border-site-dark-line">
        {gaps.map((gap) => {
          const name = `--zui-grid-gap-${gap}`;
          const fallback = gridTokens.find(
            (token) => token.name === name,
          )?.fallback;
          return (
            <div
              key={gap}
              className="grid gap-3 py-3 sm:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)] sm:items-center"
            >
              <dt className="space-y-1 text-sm text-site-dark-ink">
                <span className="font-semibold">{gap}</span>
                {fallback ? (
                  <span className="ml-2 text-site-dark-muted">{fallback}</span>
                ) : null}
                <code className={`block ${codeClass}`}>{name}</code>
              </dt>
              <dd className="w-fit max-w-full">
                <Grid
                  layout={{ mode: "fixed", columns: 2 }}
                  gap={gap}
                  stackOnMobile={false}
                  aria-hidden="true"
                >
                  <span className="h-6 w-10 rounded-sm bg-site-accent/65" />
                  <span className="h-6 w-10 rounded-sm bg-site-accent/65" />
                </Grid>
              </dd>
            </div>
          );
        })}
      </dl>
      <Link
        href="/preview/components/grid"
        className="text-sm font-semibold text-site-accent underline underline-offset-4"
      >
        See responsive Grid examples
      </Link>
    </section>
  );
}

function ShapeSpecimens() {
  const radius = globalFallback(tokens.radius);
  const shadow = globalFallback(tokens.shadowDark);
  const style = {
    borderRadius: `var(${tokens.radius}, ${radius})`,
    boxShadow: `var(${tokens.shadowDark}, ${shadow})`,
  } satisfies CSSProperties;

  return (
    <section
      id="shape-and-focus"
      aria-labelledby="shape-heading"
      className={sectionClass}
    >
      <div className="space-y-2">
        <h2 id="shape-heading" className={headingClass}>
          Shape and focus
        </h2>
        <p className={descriptionClass}>
          Use radius and shadow for surfaces, and give interactive controls a
          visible keyboard focus indicator.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-site-dark-line bg-site-docs-panel p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-site-dark-ink">
            Radius and shadow
          </h3>
          <Card
            className="bg-site-docs! p-4! text-sm text-site-dark-ink!"
            style={style}
          >
            Example card
          </Card>
          <div className="space-y-1">
            <code className={`block ${codeClass}`}>
              {tokens.radius} · {radius}
            </code>
            <code className={`block ${codeClass}`}>{tokens.shadowDark}</code>
          </div>
        </div>
        <div className="space-y-4 rounded-xl border border-site-dark-line bg-site-docs-panel p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-site-dark-ink">
            Keyboard focus
          </h3>
          <Button appearance="default" className="focus-visible:ring-offset-2">
            Focus example
          </Button>
          <p className={descriptionClass}>
            Tab to the button to preview its focus ring.
          </p>
          <code className={`block ${codeClass}`}>
            {tokens.focusRing} / {tokens.focusRingDark}
          </code>
        </div>
      </div>
    </section>
  );
}

export function DesignFoundations() {
  return (
    <div className="min-w-0 space-y-10 sm:space-y-12">
      <TypographySpecimens />
      <ColorSpecimens />
      <SpacingSpecimens />
      <ShapeSpecimens />
    </div>
  );
}
