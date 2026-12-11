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
  <section ref="stage" :class="$style['ms-scroll-story']" data-ms-stage="scroll-story" aria-label="Scroll story">
    <div :class="$style['ms-scroll-story__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
    <p :class="$style['ms-scroll-story__heading']" data-ms-id="heading">Draw, scroll, reveal</p>
    <div :class="$style['ms-scroll-story__underline']" data-ms-id="underline" aria-hidden="true">
      <svg viewBox="0 0 720 40" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
        <path d="M0 20 C 120 0, 240 40, 360 18 S 600 8, 720 24" fill="none" stroke="#ff6a3d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
      </svg>
    </div>
    <div :class="$style['ms-scroll-story__icons']" data-ms-id="icons">
      <div :class="$style['ms-scroll-story__icon-ring']" data-ms-id="icon-ring" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M48 8 A 40 40 0 1 1 47.9 8" fill="none" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div :class="$style['ms-scroll-story__icon-check']" data-ms-id="icon-check" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M20 50 L 40 70 L 78 28" fill="none" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
      <div :class="$style['ms-scroll-story__icon-star']" data-ms-id="icon-star" aria-hidden="true">
        <svg viewBox="0 0 96 96" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
          <path d="M48 10 L 58 38 L 88 38 L 64 56 L 72 86 L 48 68 L 24 86 L 32 56 L 8 38 L 38 38 Z" fill="#2a52be22" stroke="#2a52be" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
        </svg>
      </div>
    </div>
    <div :class="$style['ms-scroll-story__panel']" data-ms-id="panel" aria-hidden="true"></div>
    <div :class="$style['ms-scroll-story__chart']" data-ms-id="chart" aria-hidden="true">
      <svg viewBox="0 0 540 220" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">
        <path d="M0 200 L 90 150 L 180 170 L 270 90 L 360 110 L 450 40 L 540 60" fill="none" stroke="#2f9e6b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" style="stroke-dashoffset: calc(1 - var(--ms-draw, 1))" />
      </svg>
    </div>
    <div :class="$style['ms-scroll-story__chart-dot']" data-ms-id="chart-dot" aria-hidden="true"></div>
    <div :class="$style['ms-scroll-story__badge']" data-ms-id="badge" aria-hidden="true"></div>
    <p :class="$style['ms-scroll-story__badge-label']" data-ms-id="badge-label">New</p>
  </section>
</template>

<style module>
.ms-scroll-story {
  position: relative;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-scroll-story__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #f6f2ea;
}

.ms-scroll-story__heading {
  position: absolute;
  left: 120px;
  top: 90px;
  width: 900px;
  height: 96px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #1f1a14;
  font-family:
    ui-serif, Charter, "Bitstream Charter", "Sitka Text", Cambria, serif;
  font-size: 80px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-scroll-story__underline {
  position: absolute;
  left: 120px;
  top: 196px;
  width: 720px;
  height: 40px;
  box-sizing: border-box;
}

.ms-scroll-story__icons {
  position: absolute;
  left: 120px;
  top: 300px;
  width: 360px;
  height: 96px;
  box-sizing: border-box;
}

.ms-scroll-story__icon-ring {
  position: absolute;
  left: 0;
  top: 0;
  width: 96px;
  height: 96px;
  box-sizing: border-box;
}

.ms-scroll-story__icon-check {
  position: absolute;
  left: 132px;
  top: 0;
  width: 96px;
  height: 96px;
  box-sizing: border-box;
}

.ms-scroll-story__icon-star {
  position: absolute;
  left: 264px;
  top: 0;
  width: 96px;
  height: 96px;
  box-sizing: border-box;
}

.ms-scroll-story__panel {
  position: absolute;
  left: 120px;
  top: 480px;
  width: 620px;
  height: 340px;
  box-sizing: border-box;
  background-color: #ffffff;
  border-radius: 20px;
  box-shadow: 0 16px 40px -16px #1f1a1433;
}

.ms-scroll-story__chart {
  position: absolute;
  left: 160px;
  top: 540px;
  width: 540px;
  height: 220px;
  box-sizing: border-box;
}

.ms-scroll-story__chart-dot {
  position: absolute;
  left: 152px;
  top: 732px;
  width: 16px;
  height: 16px;
  box-sizing: border-box;
  background-color: #2c5cff;
  border-radius: 50%;
  border: 3px solid #ffffff;
}

.ms-scroll-story__badge {
  position: absolute;
  left: 960px;
  top: 540px;
  width: 240px;
  height: 240px;
  box-sizing: border-box;
  background-color: #2a52be;
  border-radius: 50%;
}

.ms-scroll-story__badge-label {
  position: absolute;
  left: 960px;
  top: 630px;
  width: 240px;
  height: 60px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #ffffff;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 44px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: center;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-scroll-story__underline {
  --ms-draw: 0;
}

.ms-scroll-story__icon-ring {
  --ms-draw: 0;
}

.ms-scroll-story__icon-check {
  --ms-draw: 0;
}

.ms-scroll-story__icon-star {
  --ms-draw: 0;
}

.ms-scroll-story__panel {
  transform: translate(0, 60px);
}

.ms-scroll-story__chart {
  --ms-draw: 0;
}

.ms-scroll-story__chart-dot {
  transform: translate(0, 0);
}

.ms-scroll-story__badge {
  opacity: 0;
  transform: scale(0.6);
}

.ms-scroll-story__badge-label {
  opacity: 0;
}
</style>
