import { Section, SectionCard } from "@/components/common/Section";
import { PreviewHeroSeoBlock } from "@/components/preview/seo/hero-seo-block";
import type { PreviewSeoDocument } from "@/lib/preview-seo";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
} from "@zentauri-ui/zentauri-components/ui/accordion";
import { AccordionContentAnimated } from "@zentauri-ui/zentauri-components/ui/accordion/animated";

export function AccordionHeroSection({ seo }: { seo: PreviewSeoDocument }) {
  return (
    <Section variant="hero">
      <PreviewHeroSeoBlock seo={seo} />

      <SectionCard>
        <Accordion
          type="single"
          defaultValue="item-1"
          appearance="separated"
          size="md"
          className="p-0 [&_[data-slot=accordion-item]]:px-4 [&_[data-slot=accordion-content]]:text-slate-700 dark:[&_[data-slot=accordion-content]]:text-site-dark-ink/75"
        >
          <AccordionItem value="item-1">
            <AccordionTrigger>Shipping</AccordionTrigger>
            <AccordionContentAnimated transitionVariant="smooth">
              <p className="text-sm">
                Standard delivery in 3-5 business days. Express options at
                checkout.
              </p>
            </AccordionContentAnimated>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>Returns</AccordionTrigger>
            <AccordionContentAnimated transitionVariant="smooth">
              <p className="text-sm">
                Free returns within 30 days of delivery in original condition.
              </p>
            </AccordionContentAnimated>
          </AccordionItem>
        </Accordion>
      </SectionCard>
    </Section>
  );
}
