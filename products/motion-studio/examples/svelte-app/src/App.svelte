<script>
  // Copied from the Product card export (Svelte, CSS, GSAP, JavaScript), as its README says.
  import ProductCard from "./exported/ProductCard.svelte";

  let view = $state("card");
</script>

<header class="site-header">
  <a href="/" class="brand">Fieldkit</a>
  <nav aria-label="Main">
    <a href="#bags" aria-current="page">Bags</a>
    <a href="#journal">Journal</a>
  </nav>
</header>

<main id="bags">
  <section class="intro">
    <h1>The daypack</h1>
    <p>
      Fieldkit is a made-up shop. This page renders an exported animation component inside an
      ordinary Svelte app.
    </p>
    <div class="switch">
      <button type="button" aria-pressed={view === "card"} onclick={() => (view = "card")}>
        Product
      </button>
      <button type="button" aria-pressed={view === "specs"} onclick={() => (view = "specs")}>
        Specifications
      </button>
    </div>
  </section>

  <!-- The exported stage is a fixed artboard: centre it, and crop it on narrow windows. -->
  <div class="stage">
    {#if view === "card"}
      <ProductCard />
    {:else}
      <dl class="details">
        <dt>Volume</dt>
        <dd>22 litres</dd>
        <dt>Weight</dt>
        <dd>640 g</dd>
      </dl>
    {/if}
  </div>
</main>
