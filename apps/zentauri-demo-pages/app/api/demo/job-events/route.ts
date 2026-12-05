import { getJobSnapshots } from "@/components/workflows/job-snapshots";

export function GET(request: Request) {
  const fail = new URL(request.url).searchParams.get("outcome") === "failure";
  const frames = getJobSnapshots(fail, new Date().toISOString()).values();
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval>;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("retry: 5000\n\n"));
      timer = setInterval(() => {
        const frame = frames.next();
        if (frame.done) {
          clearInterval(timer);
          controller.close();
          return;
        }
        controller.enqueue(
          encoder.encode(
            `event: job\ndata: ${JSON.stringify(frame.value)}\n\n`,
          ),
        );
      }, 550);
    },
    cancel() {
      clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
