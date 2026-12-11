import "./LoadingDots.animation.css";

export default function LoadingDots() {
  return (
    <section
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="loading-dots"
      aria-label="Loading dots"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#10131a]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[612px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-1"
        aria-hidden="true"
      />
      <div
        className="absolute left-[696px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-2"
        aria-hidden="true"
      />
      <div
        className="absolute left-[780px] top-[426px] w-[48px] h-[48px] box-border bg-[#7c8cff] rounded-[50%]"
        data-ms-id="dot-3"
        aria-hidden="true"
      />
      <p
        className="absolute left-[668px] top-[520px] w-[104px] h-[32px] box-border m-0 max-w-none text-[#c9cdd8] [font-family:ui-sans-serif,system-ui,sans-serif] text-[24px] font-semibold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
        data-ms-id="label"
      >
        Loading
      </p>
    </section>
  );
}
