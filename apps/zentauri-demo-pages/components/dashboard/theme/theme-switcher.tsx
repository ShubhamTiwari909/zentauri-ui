"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@zentauri-ui/zentauri-components/ui/select";
import { Toggle } from "@zentauri-ui/zentauri-components/ui/toggle";

import { useDashboardTheme } from "@/components/dashboard/theme/theme-context";

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="inline-block size-3 rounded-full ring-1 ring-black/10 dark:ring-white/20"
      style={{ background: color }}
    />
  );
}

export function ThemeSwitcher() {
  const { theme, setThemeId, mode, toggleMode, themes } = useDashboardTheme();

  return (
    <div className="flex max-w-full flex-wrap items-center gap-3">
      <div className="w-40 max-w-full">
        <Select
          multiple={false}
          value={[theme.id]}
          onChange={(values) => {
            const next = values[0];
            if (next) setThemeId(next);
          }}
        >
          <SelectTrigger
            aria-label={`Select theme, current theme: ${theme.name}`}
            className="min-h-11 w-full gap-2"
          >
            <span className="flex items-center gap-2">
              <Swatch color={theme.swatch} />
              <span>{theme.name}</span>
            </span>
          </SelectTrigger>
          <SelectContent className="max-h-72 w-full overflow-y-auto">
            {themes.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                <span className="flex items-center gap-2">
                  <Swatch color={t.swatch} />
                  {t.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <FiSun aria-hidden className="size-4 opacity-80" />
        <Toggle
          appearance="gradient-purple"
          aria-label="Toggle dark mode"
          checked={mode === "dark"}
          onCheckedChange={toggleMode}
        />
        <FiMoon aria-hidden className="size-4 opacity-80" />
      </div>
    </div>
  );
}
