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
  <div :class="$style['ms-shape-shift--pin']" data-ms-pin="shape-shift">
    <section ref="stage" :class="$style['ms-shape-shift']" data-ms-stage="shape-shift" aria-label="Shape shift">
      <div :class="$style['ms-shape-shift__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
      <div :class="$style['ms-shape-shift__blob']" data-ms-id="blob" aria-hidden="true">
        <svg viewBox="0 0 200 200" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z" fill="#ff9a5a33" stroke="#ff9a5a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div :class="$style['ms-shape-shift__wave']" data-ms-id="wave" aria-hidden="true">
        <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M 0 50 C 25 0, 75 100, 100 50" fill="none" stroke="#7fd1b9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <p :class="$style['ms-shape-shift__caption-one']" data-ms-id="caption-one">{{ "Every shape\nhas a next one." }}</p>
      <p :class="$style['ms-shape-shift__caption-two']" data-ms-id="caption-two">{{ "Scroll, and it\nbecomes it." }}</p>
      <div :class="$style['ms-shape-shift__progress']" data-ms-id="progress" aria-hidden="true"></div>
    </section>
  </div>
</template>

<style module>
.ms-shape-shift--pin {
  height: calc(100vh * 3);
}

.ms-shape-shift {
  position: sticky;
  top: 0;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-shape-shift__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #16130f;
}

.ms-shape-shift__blob {
  position: absolute;
  left: 160px;
  top: 210px;
  width: 480px;
  height: 480px;
  box-sizing: border-box;
}

.ms-shape-shift__wave {
  position: absolute;
  left: 760px;
  top: 160px;
  width: 520px;
  height: 160px;
  box-sizing: border-box;
}

.ms-shape-shift__caption-one {
  position: absolute;
  left: 760px;
  top: 400px;
  width: 560px;
  height: 200px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #f6f2ea;
  font-family:
    ui-serif, Charter, "Bitstream Charter", "Sitka Text", Cambria, serif;
  font-size: 64px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-shape-shift__caption-two {
  position: absolute;
  left: 760px;
  top: 400px;
  width: 560px;
  height: 200px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #ff9a5a;
  font-family:
    ui-serif, Charter, "Bitstream Charter", "Sitka Text", Cambria, serif;
  font-size: 64px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-shape-shift__progress {
  position: absolute;
  left: 0;
  top: 880px;
  width: 1440px;
  height: 20px;
  box-sizing: border-box;
  background-color: #7fd1b9;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-shape-shift__blob {
  transform: rotate(0deg);
}

.ms-shape-shift__caption-one {
  opacity: 0;
  transform: translate(0, 0);
}

.ms-shape-shift__caption-two {
  opacity: 0;
}

.ms-shape-shift__progress {
  transform: translate(-1440px, 0);
}
</style>
