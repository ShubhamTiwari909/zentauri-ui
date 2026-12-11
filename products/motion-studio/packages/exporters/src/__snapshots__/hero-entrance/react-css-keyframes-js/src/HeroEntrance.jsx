import "./HeroEntrance.css";
import "./HeroEntrance.animation.css";

export default function HeroEntrance() {
  return (
    <section
      className="ms-hero-entrance"
      data-ms-stage="hero-entrance"
      aria-label="Hero entrance"
    >
      <div
        className="ms-hero-entrance__backdrop"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="ms-hero-entrance__orb"
        data-ms-id="orb"
        aria-hidden="true"
      />
      <p className="ms-hero-entrance__eyebrow" data-ms-id="eyebrow">
        New · Spring collection
      </p>
      <p className="ms-hero-entrance__headline" data-ms-id="headline">
        Explore the world
      </p>
      <div
        className="ms-hero-entrance__cta"
        data-ms-id="cta"
        aria-hidden="true"
      />
    </section>
  );
}
