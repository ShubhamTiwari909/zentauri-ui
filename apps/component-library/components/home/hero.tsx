import Link from "next/link";
import { FiArrowDown, FiArrowRight, FiLayers } from "react-icons/fi";

import { PaletteControls } from "./home-palette";
import styles from "./home.module.css";

export function HomeHero() {
  return (
    <section aria-labelledby="home-hero-title" className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <h1 id="home-hero-title">
            Build UI.
            <br />
            Make it <em>yours.</em>
          </h1>
          <p className={styles.heroDescription}>
            Open-source React components for Tailwind CSS v4. Theme them with
            CSS variables, compose accessible primitives, and add motion where
            it matters.
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} href="/preview/installation">
              Get started <FiArrowRight aria-hidden />
            </Link>
            <Link className={styles.secondary} href="/preview/components">
              Browse components
            </Link>
          </div>
          <ul className={styles.heroDetails}>
            <li>
              <code>--zui-*</code> tokens
            </li>
            <li>Typed React APIs</li>
            <li>
              <Link href="/preview/hooks">
                Browse hooks <FiArrowRight aria-hidden />
              </Link>
            </li>
          </ul>
        </div>

        <figure className={styles.specimen}>
          <div className={styles.artwork} aria-hidden="true" />
          <figcaption className={styles.specimenCaption}>
            <span>
              <FiLayers aria-hidden /> Component layers
            </span>
            <span>Theme / Structure / Motion</span>
          </figcaption>
          <PaletteControls />
        </figure>
      </div>

      <div className={styles.heroFoot}>
        <a href="#components-in-context">
          Try the live components <FiArrowDown aria-hidden />
        </a>
        <a href="#motion-lab">Motion experiments</a>
      </div>
    </section>
  );
}
