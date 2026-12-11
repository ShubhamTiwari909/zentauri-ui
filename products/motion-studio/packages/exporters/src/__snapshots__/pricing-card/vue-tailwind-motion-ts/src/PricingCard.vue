<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/pricing-card";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" class="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]" data-ms-stage="pricing-card" aria-label="Pricing card">
    <div class="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#efe9df]" data-ms-id="backdrop" aria-hidden="true"></div>
    <div class="absolute left-[470px] top-[120px] w-[500px] h-[660px] box-border bg-[radial-gradient(circle,#ff9a5a66_0%,#ff9a5a00_70%)] rounded-[50%] opacity-0" data-ms-id="glow" aria-hidden="true"></div>
    <div class="absolute left-[520px] top-[170px] w-[400px] h-[560px] box-border opacity-0 [transform:translate(0,60px)_scale(1)]" data-ms-id="plan">
      <div class="absolute left-0 top-0 w-[400px] h-[560px] box-border bg-[#ffffff] rounded-[28px] shadow-[0_24px_48px_-16px_#2b1d0f33]" data-ms-id="surface" aria-hidden="true"></div>
      <p class="absolute left-[40px] top-[40px] w-[320px] h-[20px] box-border m-0 max-w-none text-[#8a6f52] [font-family:ui-monospace,'Cascadia_Code','Source_Code_Pro',Menlo,Consolas,'DejaVu_Sans_Mono',monospace] text-[14px] font-bold leading-[1.1] tracking-[0.24em] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual" data-ms-id="eyebrow">STUDIO</p>
      <p class="absolute left-[40px] top-[68px] w-[320px] h-[56px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[44px] font-bold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual" data-ms-id="title">Studio plan</p>
      <p class="absolute left-[40px] top-[128px] w-[320px] h-[30px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual" data-ms-id="price">$24 / month</p>
      <div class="absolute left-[40px] top-[196px] w-[320px] h-[128px] box-border" data-ms-id="features">
        <p class="absolute left-0 top-0 w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0 [transform:translate(-16px,0)]" data-ms-id="feature-projects">{{ "✓  Unlimited projects" }}</p>
        <p class="absolute left-0 top-[48px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0 [transform:translate(-16px,0)]" data-ms-id="feature-exports">{{ "✓  Every export target" }}</p>
        <p class="absolute left-0 top-[96px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0 [transform:translate(-16px,0)]" data-ms-id="feature-motion">{{ "✓  Springs, stagger and triggers" }}</p>
      </div>
      <div class="absolute left-[40px] top-[456px] w-[320px] h-[64px] box-border cursor-pointer" data-ms-id="button" role="button" tabindex="0" aria-label="Choose plan">
        <div class="absolute left-0 top-0 w-[320px] h-[64px] box-border bg-[#1f1a14] rounded-[32px]" data-ms-id="button-surface" aria-hidden="true"></div>
        <p class="absolute left-0 top-0 w-[320px] h-[64px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-bold leading-[3.2] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual" data-ms-id="button-label">Choose plan</p>
        <div class="absolute left-[268px] top-[20px] w-[24px] h-[24px] box-border bg-[#ffffff] rounded-[50%] [transform:scale(0)]" data-ms-id="check" aria-hidden="true"></div>
      </div>
    </div>
  </section>
</template>
