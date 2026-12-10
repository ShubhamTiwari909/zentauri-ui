<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/event-ticket";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" :class="$style['ms-event-ticket']" data-ms-stage="event-ticket" aria-label="Event ticket">
    <div :class="$style['ms-event-ticket__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
    <div :class="$style['ms-event-ticket__glow']" data-ms-id="glow" aria-hidden="true"></div>
    <div :class="$style['ms-event-ticket__ticket']" data-ms-id="ticket">
      <div :class="$style['ms-event-ticket__stub']" data-ms-id="stub" aria-hidden="true"></div>
      <div :class="$style['ms-event-ticket__perforation']" data-ms-id="perforation" aria-hidden="true"></div>
      <p :class="$style['ms-event-ticket__eyebrow']" data-ms-id="eyebrow">Admit one</p>
      <p :class="$style['ms-event-ticket__title']" data-ms-id="title"><span :class="$style['ms-event-ticket--sr']">{{ "Night\nGarden" }}</span><span aria-hidden="true"><span :class="$style['ms-event-ticket--word']"><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__0" data-ms-piece>N</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__1" data-ms-piece>i</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__2" data-ms-piece>g</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__3" data-ms-piece>h</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__4" data-ms-piece>t</span></span>{{ "\n" }}<span :class="$style['ms-event-ticket--word']"><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__5" data-ms-piece>G</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__6" data-ms-piece>a</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__7" data-ms-piece>r</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__8" data-ms-piece>d</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__9" data-ms-piece>e</span><span :class="$style['ms-event-ticket--piece']" data-ms-id="title__10" data-ms-piece>n</span></span></span></p>
      <p :class="$style['ms-event-ticket__details']" data-ms-id="details">Sat 14 Feb · Gate 3</p>
      <div :class="$style['ms-event-ticket__seat']" data-ms-id="seat" aria-hidden="true"></div>
      <p :class="$style['ms-event-ticket__seat-label']" data-ms-id="seat-label">Seat 12A</p>
    </div>
  </section>
</template>

<style module>
.ms-event-ticket {
  position: relative;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-event-ticket__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #1d1b3a;
  background-image: linear-gradient(135deg, #1d1b3a 0%, #3b2f6b 100%);
}

.ms-event-ticket__glow {
  position: absolute;
  left: 860px;
  top: 40px;
  width: 520px;
  height: 520px;
  box-sizing: border-box;
  background-image: radial-gradient(circle, #ff9a5a99 0%, #ff9a5a00 70%);
  border-radius: 50%;
  filter: blur(24px);
  mix-blend-mode: screen;
}

.ms-event-ticket__ticket {
  position: absolute;
  left: 420px;
  top: 210px;
  width: 600px;
  height: 480px;
  box-sizing: border-box;
}

.ms-event-ticket__stub {
  position: absolute;
  left: 0;
  top: 0;
  width: 600px;
  height: 480px;
  box-sizing: border-box;
  background-color: #fff8ef;
  border-radius: 32px 32px 12px 12px;
  border-width: 2px 2px 2px 10px;
  border-style: solid;
  border-color: #e8dccb #e8dccb #e8dccb #ff8a5c;
  outline: 2px dashed #ffffff66;
  outline-offset: 8px;
  box-shadow: 0 24px 48px -12px #0b0a1a66;
}

.ms-event-ticket__perforation {
  position: absolute;
  left: 32px;
  top: 330px;
  width: 536px;
  height: 4px;
  box-sizing: border-box;
  border: 2px dashed #c9b8a3;
}

.ms-event-ticket__eyebrow {
  position: absolute;
  left: 0;
  top: 48px;
  width: 600px;
  height: 24px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #8a6f52;
  font-family:
    ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas,
    "DejaVu Sans Mono", monospace;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: 0.3em;
  text-align: center;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
  text-transform: uppercase;
}

.ms-event-ticket__title {
  position: absolute;
  left: 40px;
  top: 96px;
  width: 520px;
  height: 180px;
  box-sizing: border-box;
  text-shadow: 0 3px 0 #ffb38a;
  margin: 0;
  max-width: none;
  color: #241b3d;
  font-family:
    ui-serif, Charter, "Bitstream Charter", "Sitka Text", Cambria, serif;
  font-size: 88px;
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.02em;
  text-align: center;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-event-ticket__details {
  position: absolute;
  left: 40px;
  top: 360px;
  width: 520px;
  height: 32px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #5b4a6b;
  font-family:
    Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif;
  font-size: 24px;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: center;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
  font-style: italic;
}

.ms-event-ticket__seat {
  position: absolute;
  left: 220px;
  top: 408px;
  width: 160px;
  height: 48px;
  box-sizing: border-box;
  background-color: #241b3dcc;
  border-radius: 24px;
  box-shadow: inset 0 -3px 0 0 #00000033;
  backdrop-filter: blur(6px);
}

.ms-event-ticket__seat-label {
  position: absolute;
  left: 220px;
  top: 408px;
  width: 160px;
  height: 48px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #ffffff;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: center;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.ms-event-ticket--piece {
  display: inline-block;
}

.ms-event-ticket--word {
  display: inline-block;
  white-space: nowrap;
}

.ms-event-ticket--sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-event-ticket__glow {
  opacity: 0;
  transform: scale(0.6);
}

.ms-event-ticket__ticket {
  opacity: 0;
  transform: translate(0, 120px) rotate(4deg);
}

.ms-event-ticket__title {
  transform: translate(0, 16px);
}

.ms-event-ticket__title [data-ms-piece] {
  opacity: 0;
}

.ms-event-ticket__eyebrow {
  opacity: 0;
}

.ms-event-ticket__seat {
  background-color: #241b3d;
  transform: scale(0);
}

.ms-event-ticket__seat-label {
  opacity: 0;
}
</style>
