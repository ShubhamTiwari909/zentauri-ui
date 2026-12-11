<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/hero-entrance";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" class="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]" data-ms-stage="hero-entrance" aria-label="Hero entrance">
    <div class="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#f4f1ea]" data-ms-id="backdrop" aria-hidden="true"></div>
    <div class="absolute left-[1010px] top-[200px] w-[330px] h-[330px] box-border bg-[#ff6a3d] rounded-[50%] opacity-0 [transform:scale(0.6)]" data-ms-id="orb" aria-hidden="true"></div>
    <p class="absolute left-[120px] top-[250px] w-[520px] h-[32px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-0" data-ms-id="eyebrow">New · Spring collection</p>
    <p class="absolute left-[120px] top-[296px] w-[860px] h-[120px] box-border m-0 max-w-none text-[#16130f] [font-family:ui-sans-serif,system-ui,sans-serif] text-[96px] font-extrabold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual [filter:blur(calc(var(--ms-blur,0)_*_1px))] opacity-0 [--ms-blur:12] [transform:translate(0,48px)]" data-ms-id="headline">Explore the world</p>
    <div class="absolute left-[120px] top-[468px] w-[220px] h-[64px] box-border bg-[#16130f] rounded-[32px] opacity-0" data-ms-id="cta" aria-hidden="true"></div>
  </section>
</template>
