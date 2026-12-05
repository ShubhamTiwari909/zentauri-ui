export function GET() {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval>;
  let progress = 0;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("retry: 8000\n\n"));
      timer = setInterval(() => {
        progress += 25;
        controller.enqueue(
          encoder.encode(`event: progress\ndata: ${progress}\n\n`),
        );
        if (progress === 100) {
          clearInterval(timer);
          controller.close();
        }
      }, 400);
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
