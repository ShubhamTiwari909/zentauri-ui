import { useEffect, useRef } from "react";

// The browser's own animation engine, the Web Animations API: there is nothing to install.

// Springs, as linear() curves sampled from the same spring the editor previews.
const ease = {
  spring1:
    "linear(0, 0.00514, 0.01958, 0.04193, 0.07091, 0.10535, 0.14417, 0.18639, 0.23114, 0.27763, 0.32517, 0.37312, 0.42097, 0.46824, 0.51453, 0.55951, 0.6029, 0.64449, 0.68409, 0.72157, 0.75684, 0.78984, 0.82054, 0.84895, 0.87507, 0.89896, 0.92068, 0.94029, 0.95788, 0.97354, 0.98738, 0.99949, 1.01, 1.019, 1.0266, 1.03293, 1.03808, 1.04215, 1.04527, 1.04751, 1.04897, 1.04975, 1.04992, 1.04957, 1.04877, 1.04759, 1.04609, 1.04432, 1.04235, 1.04021, 1.03796, 1.03562, 1.03324, 1.03085, 1.02846, 1.02611, 1.02381, 1.02158, 1.01943, 1.01737, 1.01541, 1.01356, 1.01182, 1.0102, 1.00868, 1.00729, 1.006, 1.00483, 1.00377, 1.00281, 1.00195, 1.00118, 1.00051, 0.99992, 0.99941, 0.99897, 0.99861, 0.9983, 0.99806, 0.99786, 0.99772, 0.99761, 0.99754, 0.99751, 0.99751, 0.99753, 0.99757, 0.99764, 0.99771, 0.9978, 0.99791, 0.99801, 0.99813, 0.99824, 0.99836, 0.99848, 0.9986, 0.99872, 0.99883, 0.99894, 0.99905, 0.99915, 0.99925, 0.99934, 0.99943, 0.99951, 0.99958, 0.99965, 0.99971, 0.99977, 0.99982, 0.99987, 0.99991, 1)",
  spring2:
    "linear(0, 0.00905, 0.03405, 0.072, 0.12013, 0.17597, 0.23727, 0.30209, 0.36872, 0.43569, 0.50177, 0.56594, 0.62739, 0.68547, 0.73971, 0.78977, 0.83544, 0.87664, 0.91335, 0.94567, 0.97372, 0.99771, 1.01787, 1.03446, 1.04777, 1.05809, 1.06572, 1.07097, 1.07412, 1.07546, 1.07526, 1.07377, 1.07122, 1.06783, 1.0638, 1.05929, 1.05447, 1.04947, 1.04441, 1.03938, 1.03448, 1.02976, 1.02527, 1.02107, 1.01718, 1.01361, 1.01038, 1.00748, 1.00493, 1.00269, 1.00078, 0.99915, 0.99781, 0.99672, 0.99586, 0.99522, 0.99476, 0.99447, 0.99432, 0.9943, 0.99438, 0.99454, 0.99478, 0.99507, 0.9954, 0.99575, 0.99613, 0.99651, 0.99689, 0.99727, 0.99763, 0.99797, 0.9983, 0.9986, 0.99888, 1)",
  spring3:
    "linear(0, 0.00788, 0.02983, 0.06344, 0.10646, 0.15683, 0.21271, 0.27241, 0.33446, 0.39756, 0.46057, 0.52256, 0.58271, 0.64037, 0.69503, 0.74629, 0.79387, 0.83758, 0.87732, 0.91307, 0.94486, 0.97281, 0.99704, 1.01773, 1.03509, 1.04934, 1.06073, 1.0695, 1.07591, 1.08021, 1.08264, 1.08344, 1.08284, 1.08106, 1.07829, 1.07473, 1.07056, 1.06591, 1.06094, 1.05577, 1.05051, 1.04525, 1.04007, 1.03504, 1.03022, 1.02565, 1.02136, 1.01737, 1.01371, 1.01038, 1.00738, 1.00471, 1.00237, 1.00033, 0.99859, 0.99713, 0.99593, 0.99497, 0.99423, 0.99369, 0.99332, 0.99311, 0.99304, 0.99308, 0.99323, 0.99346, 0.99375, 0.9941, 0.99448, 0.9949, 0.99533, 0.99577, 0.9962, 0.99664, 0.99706, 1)",
  spring4:
    "linear(0, 0.01538, 0.05886, 0.12614, 0.21268, 0.31382, 0.42497, 0.54169, 0.65989, 0.77583, 0.88626, 0.98842, 1.08011, 1.15966, 1.22596, 1.27841, 1.31691, 1.34175, 1.35364, 1.3536, 1.34289, 1.32295, 1.29538, 1.26181, 1.2239, 1.18324, 1.14136, 1.09964, 1.05934, 1.02152, 0.98705, 0.95663, 0.93074, 0.90968, 0.89359, 0.88241, 0.87596, 0.87395, 0.87595, 0.88149, 0.89001, 0.90096, 0.91373, 0.92776, 0.94248, 0.95738, 0.97199, 0.98589, 0.99875, 1.01028, 1.02028, 1.02861, 1.03519, 1.04001, 1.04312, 1.04459, 1.04456, 1.04319, 1.04066, 1.03717, 1.03293, 1.02814, 1.02301, 1.01773, 1.01247, 1.0074, 1.00263, 0.9983, 0.99447, 0.99122, 0.98858, 0.98656, 0.98516, 0.98436, 0.98411, 1)",
};

/** One layer's animation: it holds its first and last keyframes before and after it plays. */
const animate = (
  target: Element,
  keyframes: Keyframe[],
  length: number,
  delay = 0,
  composite: CompositeOperation = "replace",
) =>
  target.animate(keyframes, {
    duration: length,
    delay,
    fill: "both",
    composite,
  });

/**
 * A timeline: its layers' animations, paused, each padded to the timeline's length so they
 * play, reverse and seek as one.
 */
function group(duration: number, animations: Animation[]) {
  for (const animation of animations) {
    const { delay = 0, duration: length = 0 } = animation.effect!.getTiming();
    animation.effect!.updateTiming({
      endDelay: duration - Number(delay) - Number(length),
    });
    animation.pause();
  }
  return {
    duration,
    get time() {
      return Number(animations[0]?.currentTime ?? 0);
    },
    get rate() {
      return animations[0]?.playbackRate ?? 1;
    },
    seek(time: number) {
      for (const animation of animations) animation.currentTime = time;
    },
    play(rate = 1) {
      for (const animation of animations) {
        animation.playbackRate = rate;
        animation.play();
      }
    },
    pause() {
      for (const animation of animations) animation.pause();
    },
    cancel() {
      for (const animation of animations) animation.cancel();
    },
  };
}

type Timeline = ReturnType<typeof group>;

/**
 * Play the animation on its stage, the element with data-ms-stage. Call it once the element
 * is on the page; the function it returns stops the animation.
 */
function play(stage: HTMLElement): () => void {
  const el = (id: string) =>
    stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timeline = group(1130, [
    animate(
      el("plan"),
      [
        { offset: 0, translate: "0px 60px", easing: ease.spring1 },
        { offset: 1, translate: "0px 0px" },
      ],
      900,
      0,
      "add",
    ),
    animate(
      el("plan"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      400,
    ),
    ...["feature-projects", "feature-exports", "feature-motion"].map((id, i) =>
      animate(
        el(id),
        [
          { offset: 0, opacity: 0 },
          {
            offset: 0.538462,
            opacity: 0,
            easing: "cubic-bezier(0, 0, 0.58, 1)",
          },
          { offset: 1, opacity: 1 },
        ],
        650,
        [0, 90, 180][i],
      ),
    ),
    ...["feature-projects", "feature-exports", "feature-motion"].map((id, i) =>
      animate(
        el(id),
        [
          { offset: 0, translate: "-16px 0px" },
          { offset: 0.368421, translate: "-16px 0px", easing: ease.spring2 },
          { offset: 1, translate: "0px 0px" },
        ],
        950,
        [0, 90, 180][i],
        "add",
      ),
    ),
  ]);

  // Hover on "Plan card": plays on enter, reverses on leave.
  const lift = group(600, [
    animate(
      el("plan"),
      [
        { offset: 0, scale: 1, easing: ease.spring3 },
        { offset: 1, scale: 1.03 },
      ],
      600,
    ),
    animate(
      el("glow"),
      [
        { offset: 0, opacity: 0, easing: "cubic-bezier(0, 0, 0.58, 1)" },
        { offset: 1, opacity: 1 },
      ],
      300,
    ),
  ]);

  // Click on "Choose plan": each click plays it forward, then back.
  const choose = group(700, [
    animate(
      el("button-surface"),
      [
        {
          offset: 0,
          backgroundColor: "#1f1a14",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        { offset: 1, backgroundColor: "#2f9e6b" },
      ],
      300,
    ),
    animate(
      el("check"),
      [
        { offset: 0, scale: 0 },
        { offset: 0.142857, scale: 0, easing: ease.spring4 },
        { offset: 1, scale: 1 },
      ],
      700,
    ),
  ]);

  // Respect reduced motion: show the finished state without animating.
  if (reduced) {
    timeline.seek(timeline.duration);
  } else {
    timeline.play();
  }

  // Interactions. Under reduced motion they jump to their end or start instead of animating.
  const forward = (timeline: Timeline) => {
    if (reduced) timeline.seek(timeline.duration);
    else if (timeline.time < timeline.duration || timeline.rate < 0)
      timeline.play(1);
  };
  const back = (timeline: Timeline) => {
    if (reduced) timeline.seek(0);
    else if (timeline.time > 0) timeline.play(-1);
  };
  const toggle = (timeline: Timeline) =>
    timeline.rate > 0 && timeline.time > 0 ? back(timeline) : forward(timeline);
  const listeners = new AbortController();
  const on = (id: string, type: string, handler: (event: Event) => void) =>
    el(id).addEventListener(type, handler, { signal: listeners.signal });
  // A clickable layer is a button: Enter and Space press it too.
  const onPress = (id: string, handler: () => void) => {
    on(id, "click", handler);
    on(id, "keydown", (event) => {
      const { key } = event as KeyboardEvent;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        handler();
      }
    });
  };

  on("plan", "pointerenter", () => forward(lift));
  on("plan", "pointerleave", () => back(lift));
  onPress("button", () => toggle(choose));

  // Stop the animations and everything that plays them: the elements go back to their own styles.
  return () => {
    listeners.abort();
    timeline.cancel();
    lift.cancel();
    choose.cancel();
  };
}

export default function PricingCard() {
  const scope = useRef<HTMLElement>(null);

  // Plays once the stage is on the page; the function play() returns stops it on unmount.
  useEffect(() => play(scope.current!), []);

  return (
    <section
      ref={scope}
      className="relative w-[1440px] h-[900px] max-w-none p-0 overflow-clip [font-family:ui-sans-serif,system-ui,sans-serif]"
      data-ms-stage="pricing-card"
      aria-label="Pricing card"
    >
      <div
        className="absolute left-0 top-0 w-[1440px] h-[900px] box-border bg-[#efe9df]"
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className="absolute left-[470px] top-[120px] w-[500px] h-[660px] box-border bg-[radial-gradient(circle,#ff9a5a66_0%,#ff9a5a00_70%)] rounded-[50%]"
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div
        className="absolute left-[520px] top-[170px] w-[400px] h-[560px] box-border"
        data-ms-id="plan"
      >
        <div
          className="absolute left-0 top-0 w-[400px] h-[560px] box-border bg-[#ffffff] rounded-[28px] shadow-[0_24px_48px_-16px_#2b1d0f33]"
          data-ms-id="surface"
          aria-hidden="true"
        />
        <p
          className="absolute left-[40px] top-[40px] w-[320px] h-[20px] box-border m-0 max-w-none text-[#8a6f52] [font-family:ui-monospace,'Cascadia_Code','Source_Code_Pro',Menlo,Consolas,'DejaVu_Sans_Mono',monospace] text-[14px] font-bold leading-[1.1] tracking-[0.24em] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="eyebrow"
        >
          STUDIO
        </p>
        <p
          className="absolute left-[40px] top-[68px] w-[320px] h-[56px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-serif,Charter,'Bitstream_Charter','Sitka_Text',Cambria,serif] text-[44px] font-bold leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="title"
        >
          Studio plan
        </p>
        <p
          className="absolute left-[40px] top-[128px] w-[320px] h-[30px] box-border m-0 max-w-none text-[#5b5348] [font-family:ui-sans-serif,system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
          data-ms-id="price"
        >
          $24 / month
        </p>
        <div
          className="absolute left-[40px] top-[196px] w-[320px] h-[128px] box-border"
          data-ms-id="features"
        >
          <p
            className="absolute left-0 top-0 w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-projects"
          >
            {"✓  Unlimited projects"}
          </p>
          <p
            className="absolute left-0 top-[48px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-exports"
          >
            {"✓  Every export target"}
          </p>
          <p
            className="absolute left-0 top-[96px] w-[320px] h-[32px] box-border m-0 max-w-none text-[#1f1a14] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] leading-[1.1] tracking-[normal] text-start whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="feature-motion"
          >
            {"✓  Springs, stagger and triggers"}
          </p>
        </div>
        <div
          className="absolute left-[40px] top-[456px] w-[320px] h-[64px] box-border cursor-pointer"
          data-ms-id="button"
          role="button"
          tabIndex={0}
          aria-label="Choose plan"
        >
          <div
            className="absolute left-0 top-0 w-[320px] h-[64px] box-border bg-[#1f1a14] rounded-[32px]"
            data-ms-id="button-surface"
            aria-hidden="true"
          />
          <p
            className="absolute left-0 top-0 w-[320px] h-[64px] box-border m-0 max-w-none text-[#ffffff] [font-family:ui-sans-serif,system-ui,sans-serif] text-[20px] font-bold leading-[3.2] tracking-[normal] text-center whitespace-pre-wrap [text-wrap-style:auto] hyphens-manual"
            data-ms-id="button-label"
          >
            Choose plan
          </p>
          <div
            className="absolute left-[268px] top-[20px] w-[24px] h-[24px] box-border bg-[#ffffff] rounded-[50%]"
            data-ms-id="check"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
