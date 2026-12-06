import { SiteNavLink } from "../site-header/site-link";

import {
  getSiteChromeNavItems,
  getSiteFooterBrand,
  type SiteHeaderSite,
} from "../site-header/navigation";

export type SiteFooterProps = {
  site: SiteHeaderSite;
};

export function SiteFooter({ site }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const navItems = getSiteChromeNavItems(site);
  const brand = getSiteFooterBrand(site);

  return (
    <footer
      data-slot="site-footer"
      className="border-t border-site-dark-line bg-site-dark px-4 py-10 text-site-dark-muted backdrop-blur-md sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-md space-y-3">
          <p className="text-sm font-semibold tracking-wide text-site-dark-ink">
            {brand.name}
          </p>
          <p className="text-sm leading-relaxed text-site-dark-muted">
            {brand.description}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-3 sm:items-end">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-site-dark-muted">
            Explore
          </p>
          <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-x-6 sm:gap-y-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <SiteNavLink
                  item={item}
                  className="text-sm text-site-dark-ink underline-offset-4 transition hover:text-site-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent"
                />
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-8 max-w-7xl border-t border-site-dark-line pt-6 text-center text-xs text-site-dark-muted sm:text-left">
        © {year} Zentauri UI. All rights reserved.
      </div>
    </footer>
  );
}

SiteFooter.displayName = "SiteFooter";
