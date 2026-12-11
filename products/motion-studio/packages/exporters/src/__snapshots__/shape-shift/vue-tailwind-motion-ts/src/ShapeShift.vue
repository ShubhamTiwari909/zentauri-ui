<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/shape-shift";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <div class="h-[calc(100vh_*_3)]" data-ms-pin="shape-shift">
    <section ref="stage" class="sticky top-0 w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]" data-ms-stage="shape-shift" aria-label="Shape shift">
      <div class="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#16130f]" data-ms-id="backdrop" aria-hidden="true"></div>
      <div class="absolute left-[160px] top-[210px] w-[480px] h-[480px] box-border [transform:rotate(0deg)]" data-ms-id="blob" aria-hidden="true">
        <svg viewBox="0 0 200 200" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z" fill="#ff9a5a33" stroke="#ff9a5a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div class="absolute left-[760px] top-[160px] w-[520px] h-[160px] box-border" data-ms-id="wave" aria-hidden="true">
        <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M 0 50 C 25 0, 75 100, 100 50" fill="none" stroke="#7fd1b9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <p class="absolute left-[760px] top-[400px] w-[560px] h-[200px] box-border m-0 max-w-none text-[#f6f2ea] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[64px] font-bold leading-[1.05] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0 [transform:translate(0,0)]" data-ms-id="caption-one">{{ "Every shape\nhas a next one." }}</p>
      <p class="absolute left-[760px] top-[400px] w-[560px] h-[200px] box-border m-0 max-w-none text-[#ff9a5a] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[64px] font-bold leading-[1.05] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0" data-ms-id="caption-two">{{ "Scroll, and it\nbecomes it." }}</p>
      <div class="absolute left-0 top-[880px] w-[1440px] h-[20px] box-border bg-[#7fd1b9] [transform:translate(-1440px,0)]" data-ms-id="progress" aria-hidden="true"></div>
    </section>
  </div>
</template>
