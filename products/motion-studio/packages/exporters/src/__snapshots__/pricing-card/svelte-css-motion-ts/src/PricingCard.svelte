<script lang="ts">
  import { play } from "./scripts/pricing-card";

  let stage: HTMLElement;

  // Plays once the stage is on the page; Svelte calls what play() returns when it leaves.
  $effect(() => play(stage));
</script>

<section bind:this={stage} class="ms-pricing-card" data-ms-stage="pricing-card" aria-label="Pricing card">
  <div class="ms-pricing-card__backdrop" data-ms-id="backdrop" aria-hidden="true"></div>
  <div class="ms-pricing-card__glow" data-ms-id="glow" aria-hidden="true"></div>
  <div class="ms-pricing-card__plan" data-ms-id="plan">
    <div class="ms-pricing-card__surface" data-ms-id="surface" aria-hidden="true"></div>
    <p class="ms-pricing-card__eyebrow" data-ms-id="eyebrow">STUDIO</p>
    <p class="ms-pricing-card__title" data-ms-id="title">Studio plan</p>
    <p class="ms-pricing-card__price" data-ms-id="price">$24 / month</p>
    <div class="ms-pricing-card__features" data-ms-id="features">
      <p class="ms-pricing-card__feature-projects" data-ms-id="feature-projects">{"✓  Unlimited projects"}</p>
      <p class="ms-pricing-card__feature-exports" data-ms-id="feature-exports">{"✓  Every export target"}</p>
      <p class="ms-pricing-card__feature-motion" data-ms-id="feature-motion">{"✓  Springs, stagger and triggers"}</p>
    </div>
    <div class="ms-pricing-card__button" data-ms-id="button" role="button" tabindex="0" aria-label="Choose plan">
      <div class="ms-pricing-card__button-surface" data-ms-id="button-surface" aria-hidden="true"></div>
      <p class="ms-pricing-card__button-label" data-ms-id="button-label">Choose plan</p>
      <div class="ms-pricing-card__check" data-ms-id="check" aria-hidden="true"></div>
    </div>
  </div>
</section>

<style>
  .ms-pricing-card {
    position: relative;
    width: 1440px;
    height: 900px;
    max-width: none;
    padding: 0;
    overflow: clip;
    font-family: ui-sans-serif, system-ui, sans-serif;
  }

  .ms-pricing-card__backdrop {
    position: absolute;
    left: 0;
    top: 0;
    width: 1440px;
    height: 900px;
    box-sizing: border-box;
    background-color: #efe9df;
  }

  .ms-pricing-card__glow {
    position: absolute;
    left: 470px;
    top: 120px;
    width: 500px;
    height: 660px;
    box-sizing: border-box;
    background-image: radial-gradient(circle, #ff9a5a66 0%, #ff9a5a00 70%);
    border-radius: 50%;
  }

  .ms-pricing-card__plan {
    position: absolute;
    left: 520px;
    top: 170px;
    width: 400px;
    height: 560px;
    box-sizing: border-box;
  }

  .ms-pricing-card__surface {
    position: absolute;
    left: 0;
    top: 0;
    width: 400px;
    height: 560px;
    box-sizing: border-box;
    background-color: #ffffff;
    border-radius: 28px;
    box-shadow: 0 24px 48px -16px #2b1d0f33;
  }

  .ms-pricing-card__eyebrow {
    position: absolute;
    left: 40px;
    top: 40px;
    width: 320px;
    height: 20px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #8a6f52;
    font-family:
      ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas,
      "DejaVu Sans Mono", monospace;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: 0.24em;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__title {
    position: absolute;
    left: 40px;
    top: 68px;
    width: 320px;
    height: 56px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #1f1a14;
    font-family:
      ui-serif, Charter, "Bitstream Charter", "Sitka Text", Cambria, serif;
    font-size: 44px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: normal;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__price {
    position: absolute;
    left: 40px;
    top: 128px;
    width: 320px;
    height: 30px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #5b5348;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 22px;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: normal;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__features {
    position: absolute;
    left: 40px;
    top: 196px;
    width: 320px;
    height: 128px;
    box-sizing: border-box;
  }

  .ms-pricing-card__feature-projects {
    position: absolute;
    left: 0;
    top: 0;
    width: 320px;
    height: 32px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #1f1a14;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 20px;
    line-height: 1.1;
    letter-spacing: normal;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__feature-exports {
    position: absolute;
    left: 0;
    top: 48px;
    width: 320px;
    height: 32px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #1f1a14;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 20px;
    line-height: 1.1;
    letter-spacing: normal;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__feature-motion {
    position: absolute;
    left: 0;
    top: 96px;
    width: 320px;
    height: 32px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #1f1a14;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 20px;
    line-height: 1.1;
    letter-spacing: normal;
    text-align: start;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__button {
    position: absolute;
    left: 40px;
    top: 456px;
    width: 320px;
    height: 64px;
    box-sizing: border-box;
    cursor: pointer;
  }

  .ms-pricing-card__button-surface {
    position: absolute;
    left: 0;
    top: 0;
    width: 320px;
    height: 64px;
    box-sizing: border-box;
    background-color: #1f1a14;
    border-radius: 32px;
  }

  .ms-pricing-card__button-label {
    position: absolute;
    left: 0;
    top: 0;
    width: 320px;
    height: 64px;
    box-sizing: border-box;
    margin: 0;
    max-width: none;
    color: #ffffff;
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 20px;
    font-weight: 700;
    line-height: 3.2;
    letter-spacing: normal;
    text-align: center;
    white-space: pre-wrap;
    text-wrap-style: auto;
    hyphens: manual;
  }

  .ms-pricing-card__check {
    position: absolute;
    left: 268px;
    top: 20px;
    width: 24px;
    height: 24px;
    box-sizing: border-box;
    background-color: #ffffff;
    border-radius: 50%;
  }

  /* Starting state: the first keyframe, held until the animation takes over. */
  .ms-pricing-card__plan {
    opacity: 0;
    transform: translate(0, 60px) scale(1);
  }

  .ms-pricing-card__feature-projects {
    opacity: 0;
    transform: translate(-16px, 0);
  }

  .ms-pricing-card__feature-exports {
    opacity: 0;
    transform: translate(-16px, 0);
  }

  .ms-pricing-card__feature-motion {
    opacity: 0;
    transform: translate(-16px, 0);
  }

  .ms-pricing-card__glow {
    opacity: 0;
  }

  .ms-pricing-card__button-surface {
    background-color: #1f1a14;
  }

  .ms-pricing-card__check {
    transform: scale(0);
  }
</style>
