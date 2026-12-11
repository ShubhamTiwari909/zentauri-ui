<script setup lang="ts">
import { ref } from "vue";
// Copied from the Event ticket export (Vue, CSS Modules, Motion, TypeScript), as its README says.
import EventTicket from "./exported/EventTicket.vue";

const view = ref<"ticket" | "details">("ticket");
</script>

<template>
  <header class="site-header">
    <a href="/" class="brand">Nightjar</a>
    <nav aria-label="Main">
      <a href="#events" aria-current="page">Events</a>
      <a href="#venues">Venues</a>
    </nav>
  </header>

  <main id="events">
    <section class="intro">
      <h1>Midsummer night run</h1>
      <p>
        Nightjar is a made-up events site. This page renders an exported animation component inside
        an ordinary Vue app, styled with a CSS module.
      </p>
      <div class="switch">
        <button type="button" :aria-pressed="view === 'ticket'" @click="view = 'ticket'">
          Your ticket
        </button>
        <button type="button" :aria-pressed="view === 'details'" @click="view = 'details'">
          Event details
        </button>
      </div>
    </section>

    <!-- The exported stage is a fixed artboard: centre it, and crop it on narrow windows. -->
    <div class="stage">
      <EventTicket v-if="view === 'ticket'" />
      <dl v-else class="details">
        <dt>Starts</dt>
        <dd>21 June, 10 pm</dd>
        <dt>Distance</dt>
        <dd>10 km, by the river</dd>
      </dl>
    </div>
  </main>
</template>
