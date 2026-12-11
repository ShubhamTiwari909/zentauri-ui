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
  <section ref="stage" :class="$style['ms-loading-dots']" data-ms-stage="loading-dots" aria-label="Loading dots">
    <div :class="$style['ms-loading-dots__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
    <div :class="$style['ms-loading-dots__dot-1']" data-ms-id="dot-1" aria-hidden="true"></div>
    <div :class="$style['ms-loading-dots__dot-2']" data-ms-id="dot-2" aria-hidden="true"></div>
    <div :class="$style['ms-loading-dots__dot-3']" data-ms-id="dot-3" aria-hidden="true"></div>
    <p :class="$style['ms-loading-dots__label']" data-ms-id="label">Loading</p>
  </section>
</template>

<style module>
.ms-loading-dots {
  position: relative;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-loading-dots__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #10131a;
}

.ms-loading-dots__dot-1 {
  position: absolute;
  left: 612px;
  top: 426px;
  width: 48px;
  height: 48px;
  box-sizing: border-box;
  background-color: #7c8cff;
  border-radius: 50%;
}

.ms-loading-dots__dot-2 {
  position: absolute;
  left: 696px;
  top: 426px;
  width: 48px;
  height: 48px;
  box-sizing: border-box;
  background-color: #7c8cff;
  border-radius: 50%;
}

.ms-loading-dots__dot-3 {
  position: absolute;
  left: 780px;
  top: 426px;
  width: 48px;
  height: 48px;
  box-sizing: border-box;
  background-color: #7c8cff;
  border-radius: 50%;
}

.ms-loading-dots__label {
  position: absolute;
  left: 668px;
  top: 520px;
  width: 104px;
  height: 32px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #c9cdd8;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-loading-dots__dot-1 {
  transform: translate(0, 0);
}

.ms-loading-dots__dot-2 {
  background-color: #7c8cff;
  transform: translate(0, 0);
}

.ms-loading-dots__dot-3 {
  transform: translate(0, 0) scale(1);
}

.ms-loading-dots__label {
  opacity: 0.4;
}
</style>
