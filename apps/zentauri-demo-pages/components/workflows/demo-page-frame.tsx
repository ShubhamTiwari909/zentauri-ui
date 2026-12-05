import type { ReactNode } from "react";
import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";

import { ThemeProvider } from "@/components/dashboard/theme/theme-context";
import { ThemeSwitcher } from "@/components/dashboard/theme/theme-switcher";

export function DemoPageFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"
            >
              <FiArrowLeft aria-hidden /> All demos
            </Link>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-6 opacity-80 sm:text-base">
              {description}
            </p>
          </div>
          <ThemeSwitcher />
        </header>
        {children}
      </main>
    </ThemeProvider>
  );
}
