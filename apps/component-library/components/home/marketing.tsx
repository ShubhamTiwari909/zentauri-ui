"use client";

import { ToastProvider } from "@zentauri-ui/zentauri-components/ui/toast";
import { ToastViewportAnimated } from "@zentauri-ui/zentauri-components/ui/toast/animated";

import { HomeAccessibility } from "./marketing/accessibility-section";
import { HomeComparisonTable } from "./marketing/comparison-table";
import { HomeComponentShowcase } from "./marketing/component-showcase";
import { HomeDxSection } from "./marketing/dx-section";
import { HomeFeatureHighlights } from "./marketing/feature-highlights";
import { HomeHooksShowcase } from "./marketing/hooks-showcase";
import { HomeInstallSection } from "./marketing/install-section";
import { HomePackageHealth } from "./marketing/package-health";
import content from "./home-content.module.css";
import { HomePatternDemos } from "./marketing/pattern-demos";

export function HomeMarketing() {
  return (
    <ToastProvider>
      <div className={content.marketing}>
        <HomeComponentShowcase />
        <HomePatternDemos />
        <HomeInstallSection />
        <HomeHooksShowcase />
        <div className={content.editorialPair}>
          <HomeFeatureHighlights />
          <HomeDxSection />
        </div>
        <HomeAccessibility />
        <HomePackageHealth />
        <HomeComparisonTable />
      </div>
      <ToastViewportAnimated position="bottom-right" className="" />
    </ToastProvider>
  );
}
