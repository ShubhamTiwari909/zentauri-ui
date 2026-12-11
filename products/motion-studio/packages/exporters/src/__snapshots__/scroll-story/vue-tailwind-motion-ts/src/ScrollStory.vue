<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/scroll-story";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" class="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]" data-ms-stage="scroll-story" aria-label="Scroll story">
    <div class="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#f6f2ea]" data-ms-id="backdrop" aria-hidden="true"></div>
    <p class="absolute left-[120px] top-[90px] w-[900px] h-[96px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[80px] font-bold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual" data-ms-id="heading">Draw, scroll, reveal</p>
    <div class="absolute left-[120px] top-[196px] w-[720px] h-[40px] box-border [--ms-draw:0]" data-ms-id="underline" aria-hidden="true">
      <svg viewBox="0 0 720 40" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
        <path d="M0 20 C 120 0, 240 40, 360 18 S 600 8, 720 24" fill="none" stroke="#ff6a3d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
      </svg>
    </div>
    <div class="absolute left-[120px] top-[300px] w-[360px] h-[96px] box-border" data-ms-id="icons">
      <div class="absolute left-0 top-0 w-[96px] h-[96px] box-border [--ms-draw:0]" data-ms-id="icon-ring" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M48 8 A 40 40 0 1 1 47.9 8" fill="none" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div class="absolute left-[132px] top-0 w-[96px] h-[96px] box-border [--ms-draw:0]" data-ms-id="icon-check" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M20 50 L 40 70 L 78 28" fill="none" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div class="absolute left-[264px] top-0 w-[96px] h-[96px] box-border [--ms-draw:0]" data-ms-id="icon-star" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M48 10 L 58 38 L 88 38 L 64 56 L 72 86 L 48 68 L 24 86 L 32 56 L 8 38 L 38 38 Z" fill="#2a52be22" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
    </div>
    <div class="absolute left-[120px] top-[480px] w-[620px] h-[340px] box-border bg-[#ffffff] rounded-[20px] shadow-[0_16px_40px_-16px_#1f1a1433] [transform:translate(0,60px)]" data-ms-id="panel" aria-hidden="true"></div>
    <div class="absolute left-[160px] top-[540px] w-[540px] h-[220px] box-border [--ms-draw:0]" data-ms-id="chart" aria-hidden="true">
      <svg viewBox="0 0 540 220" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
        <path d="M0 200 L 90 150 L 180 170 L 270 90 L 360 110 L 450 40 L 540 60" fill="none" stroke="#2f9e6b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
      </svg>
    </div>
    <div class="absolute left-[152px] top-[732px] w-[16px] h-[16px] box-border bg-[#2c5cff] rounded-[50%] border-[3px] border-solid border-[#ffffff] [transform:translate(0,0)]" data-ms-id="chart-dot" aria-hidden="true"></div>
    <div class="absolute left-[960px] top-[540px] w-[240px] h-[240px] box-border bg-[#2a52be] rounded-[50%] opacity-0 [transform:scale(0.6)]" data-ms-id="badge" aria-hidden="true"></div>
    <p class="absolute left-[960px] top-[630px] w-[240px] h-[60px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[44px] font-extrabold leading-[1.1] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0" data-ms-id="badge-label">New</p>
  </section>
</template>
