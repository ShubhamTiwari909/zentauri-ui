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
  <section ref="stage" :class="$style['ms-hero-entrance']" data-ms-stage="hero-entrance" aria-label="Hero entrance">
    <div :class="$style['ms-hero-entrance__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
    <div :class="$style['ms-hero-entrance__orb']" data-ms-id="orb" aria-hidden="true"></div>
    <p :class="$style['ms-hero-entrance__eyebrow']" data-ms-id="eyebrow">New · Spring collection</p>
    <p :class="$style['ms-hero-entrance__headline']" data-ms-id="headline">Explore the world</p>
    <div :class="$style['ms-hero-entrance__cta']" data-ms-id="cta" aria-hidden="true"></div>
  </section>
</template>

<style module>
.ms-hero-entrance {
  position: relative;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-hero-entrance__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #f4f1ea;
}

.ms-hero-entrance__orb {
  position: absolute;
  left: 1010px;
  top: 200px;
  width: 330px;
  height: 330px;
  box-sizing: border-box;
  background-color: #ff6a3d;
  border-radius: 50%;
}

.ms-hero-entrance__eyebrow {
  position: absolute;
  left: 120px;
  top: 250px;
  width: 520px;
  height: 32px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #5b5348;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-hero-entrance__headline {
  position: absolute;
  left: 120px;
  top: 296px;
  width: 860px;
  height: 120px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #16130f;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 96px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
  filter: blur(calc(var(--ms-blur, 0) * 1px));
}

.ms-hero-entrance__cta {
  position: absolute;
  left: 120px;
  top: 468px;
  width: 220px;
  height: 64px;
  box-sizing: border-box;
  background-color: #16130f;
  border-radius: 32px;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-hero-entrance__orb {
  opacity: 0;
  transform: scale(0.6);
}

.ms-hero-entrance__eyebrow {
  opacity: 0;
}

.ms-hero-entrance__headline {
  opacity: 0;
  --ms-blur: 12;
  transform: translate(0, 48px);
}

.ms-hero-entrance__cta {
  opacity: 0;
  background-color: #16130f;
}
</style>
