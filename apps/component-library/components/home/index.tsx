import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { SiteHeader } from "@/components/common/site-header";
import { PreviewSeoDoc } from "@/components/preview/seo/seo-doc";
import type { PreviewSeoDocument } from "@/lib/preview-seo";

import { HomeHero } from "./hero";
import { HomeMarketingLoader } from "./marketing-loader";
import { MotionLab } from "./motion-lab";
import styles from "./home.module.css";
import content from "./home-content.module.css";

type HomePageProps = {
  seo: PreviewSeoDocument;
};

export default function HomePage({ seo }: HomePageProps) {
  return (
    <div className={styles.home}>
      <SiteHeader className={styles.header} />
      <main>
        <HomeHero />
        <div className={styles.libraryInner}>
          <HomeMarketingLoader />
        </div>
        <div className={content.labBand}>
          <MotionLab />
        </div>
        <section
          id="reference"
          aria-labelledby="reference-heading"
          className={content.reference}
        >
          <h2 id="reference-heading">Reference &amp; FAQ</h2>
          <PreviewSeoDoc doc={seo} />
        </section>
        <div className={content.closeBand}>
          <section
            className={content.close}
            aria-labelledby="home-setup-heading"
          >
            <div>
              <h2 id="home-setup-heading">Build with Zentauri.</h2>
              <p>
                Install the package and configure Tailwind CSS v4 for your
                project.
              </p>
            </div>
            <Link className={styles.primary} href="/preview/installation">
              Read the setup guide <FiArrowRight aria-hidden />
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}
