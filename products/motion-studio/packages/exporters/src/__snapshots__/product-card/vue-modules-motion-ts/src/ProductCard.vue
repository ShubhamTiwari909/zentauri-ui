<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { play } from "./scripts/product-card";

const stage = ref<HTMLElement>();
let stop: (() => void) | undefined;

// The animation plays once the stage is on the page, and stops before it leaves.
onMounted(() => {
  stop = play(stage.value!);
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <section ref="stage" :class="$style['ms-product-card']" data-ms-stage="product-card" aria-label="Product card">
    <div :class="$style['ms-product-card__backdrop']" data-ms-id="backdrop" aria-hidden="true"></div>
    <div :class="$style['ms-product-card__card']" data-ms-id="card" aria-hidden="true"></div>
    <img :class="$style['ms-product-card__photo']" data-ms-id="photo" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22sky%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23c9d6ff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23eef1f6%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22600%22%20height%3D%22400%22%20fill%3D%22url(%23sky)%22%2F%3E%3Cellipse%20cx%3D%22300%22%20cy%3D%22318%22%20rx%3D%22190%22%20ry%3D%2218%22%20fill%3D%22%2310131a%22%20opacity%3D%22.12%22%2F%3E%3Cpath%20d%3D%22M120%20290C130%20240%20170%20200%20230%20190L300%20150C330%20135%20360%20150%20370%20175L380%20205C430%20215%20470%20235%20480%20270L482%20300H120Z%22%20fill%3D%22%232c5cff%22%2F%3E%3Cpath%20d%3D%22M118%20296H484L478%20312C380%20318%20220%20318%20124%20312Z%22%20fill%3D%22%2310131a%22%2F%3E%3Cpath%20d%3D%22M300%20150L318%20196M330%20144L344%20190%22%20stroke%3D%22%23fff%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E" alt="A blue trail running shoe on a pale blue background" />
    <p :class="$style['ms-product-card__title']" data-ms-id="title">Trail Runner 3</p>
    <p :class="$style['ms-product-card__was-price']" data-ms-id="was-price">$159</p>
    <div :class="$style['ms-product-card__badge']" data-ms-id="badge" aria-hidden="true"></div>
    <p :class="$style['ms-product-card__price']" data-ms-id="price">$129</p>
  </section>
</template>

<style module>
.ms-product-card {
  position: relative;
  width: 1440px;
  height: 900px;
  max-width: none;
  padding: 0;
  overflow: clip;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.ms-product-card__backdrop {
  position: absolute;
  left: 0;
  top: 0;
  width: 1440px;
  height: 900px;
  box-sizing: border-box;
  background-color: #eef1f6;
}

.ms-product-card__card {
  position: absolute;
  left: 460px;
  top: 140px;
  width: 520px;
  height: 620px;
  box-sizing: border-box;
  background-color: #ffffff;
  border-radius: 24px;
}

.ms-product-card__photo {
  position: absolute;
  left: 492px;
  top: 172px;
  width: 456px;
  height: 300px;
  box-sizing: border-box;
  border-radius: 16px;
  object-fit: cover;
  object-position: 50% 65%;
  filter: brightness(1.05) saturate(1.15) grayscale(var(--ms-grayscale, 0));
}

.ms-product-card__title {
  position: absolute;
  left: 492px;
  top: 504px;
  width: 360px;
  height: 48px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #10131a;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 40px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

.ms-product-card__was-price {
  position: absolute;
  left: 492px;
  top: 568px;
  width: 120px;
  height: 32px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #8b93a5;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 22px;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
  text-decoration-line: line-through;
}

.ms-product-card__badge {
  position: absolute;
  left: 836px;
  top: 584px;
  width: 112px;
  height: 112px;
  box-sizing: border-box;
  background-color: #ff5a3c;
  border-radius: 50%;
}

.ms-product-card__price {
  position: absolute;
  left: 852px;
  top: 622px;
  width: 80px;
  height: 36px;
  box-sizing: border-box;
  margin: 0;
  max-width: none;
  color: #ffffff;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: normal;
  text-align: start;
  white-space: pre-wrap;
  text-wrap-style: auto;
  hyphens: manual;
}

/* Starting state: the first keyframe, held until the animation takes over. */
.ms-product-card__card {
  opacity: 0;
  transform: translate(0, 80px) rotate(-4deg);
}

.ms-product-card__photo {
  opacity: 0;
  --ms-grayscale: 1;
  transform: translate(0, 80px) rotate(-4deg);
}

.ms-product-card__title {
  opacity: 0;
  transform: translate(-24px, 0);
}

.ms-product-card__badge {
  transform: scale(0);
}

.ms-product-card__price {
  opacity: 0;
}
</style>
