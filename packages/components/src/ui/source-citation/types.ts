import type { VariantProps } from "class-variance-authority";
import type { sourceCitationVariants } from "./variants";

export type SourceCitationAppearance = NonNullable<
  VariantProps<typeof sourceCitationVariants>["appearance"]
>;

export type SourceCitationItem = {
  id: string;
  title: string;
  href: string;
  description?: string;
};

export type SourceCitationProps = VariantProps<
  typeof sourceCitationVariants
> & {
  source: SourceCitationItem;
  number?: number;
  className?: string;
};

export type SourceCitationListProps = VariantProps<
  typeof sourceCitationVariants
> & {
  sources: readonly SourceCitationItem[];
  label?: string;
  className?: string;
};
