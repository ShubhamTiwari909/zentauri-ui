<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/loading-dots";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" class="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]" data-ms-stage="loading-dots" aria-label="Loading dots">
    <div class="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#10131a]" data-ms-id="backdrop" aria-hidden="true"></div>
    <div class="absolute left-[612px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)]" data-ms-id="dot-1" aria-hidden="true"></div>
    <div class="absolute left-[696px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)]" data-ms-id="dot-2" aria-hidden="true"></div>
    <div class="absolute left-[780px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%] [transform:translate(0,0)_scale(1)]" data-ms-id="dot-3" aria-hidden="true"></div>
    <p class="absolute left-[668px] top-[520px] w-[104px] h-[32px] box-border m-0 max-w-none text-[#c9cdd8] [font-family:ui-sans-serif,system-ui,sans-serif] text-[24px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual opacity-[0.4]" data-ms-id="label">Loading</p>
  </section>
</template>
