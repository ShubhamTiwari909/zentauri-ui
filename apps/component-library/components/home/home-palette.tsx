"use client";

import {
  sitePalettes,
  useSitePalette,
  type SitePalette,
} from "@zentauri-ui/shared/site-palette";
import styles from "./home.module.css";

export function PaletteControls() {
  const state = useSitePalette();
  if (!state) return null;
  const { palette, selectPalette } = state;

  return (
    <div className={styles.paletteControls}>
      <fieldset className={styles.paletteChoices}>
        <legend>Site palette samples</legend>
        {(Object.keys(sitePalettes) as SitePalette[]).map((id) => (
          <label key={id} className={styles.paletteChoice} data-swatch={id}>
            <input
              type="radio"
              name="zentauri-palette-samples"
              checked={palette === id}
              onChange={() => selectPalette(id)}
            />
            <span aria-hidden="true" />
            {sitePalettes[id].label}
          </label>
        ))}
      </fieldset>
      <ul className={styles.proportions} aria-label="Palette color proportions">
        {sitePalettes[palette].colors.map((color, index) => (
          <li key={color}>
            <span>{[60, 30, 10][index]}%</span>
            <span className="sr-only"> {color}</span>
          </li>
        ))}
      </ul>
      <p className={styles.paletteNames}>
        {sitePalettes[palette].colors.join(" / ")}
      </p>
    </div>
  );
}
