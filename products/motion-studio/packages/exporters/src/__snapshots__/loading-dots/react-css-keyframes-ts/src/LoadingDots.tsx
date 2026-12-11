import "./LoadingDots.css";
import "./LoadingDots.animation.css";

export default function LoadingDots() {
  return (
    <section
      className="ms-loading-dots"
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className="ms-loading-dots__backdrop"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="ms-loading-dots__dot-1"
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className="ms-loading-dots__dot-2"
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className="ms-loading-dots__dot-3"
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p className="ms-loading-dots__label" data-ms-id="label">
        Loading
      </p>
    </section>
  );
}
