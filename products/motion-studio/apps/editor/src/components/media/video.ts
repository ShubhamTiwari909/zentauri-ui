/** Only user-picked, muted WebM files. No path or network loading. */
export async function videoLayer(file: File, trim: number, duration: number, signal: AbortSignal) {
  if (file.size > 32 * 1024 * 1024 || file.type !== "video/webm")
    throw Error("Choose a local WebM up to 32 MiB.");
  // Picker metadata can be forged. Require the EBML signature and never
  // propagate an input-controlled MIME type to the browser's media sink.
  const header = new DataView(await file.slice(0, 4).arrayBuffer());
  if (header.byteLength !== 4 || header.getUint32(0) !== 0x1a45dfa3)
    throw Error("Invalid WebM header.");
  signal.throwIfAborted();
  const url = URL.createObjectURL(new Blob([file], { type: "video/webm" })),
    video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  function wait(event: string) {
    signal.throwIfAborted();
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(fail, 8000);
      function cleanup() {
        clearTimeout(timer);
        signal.removeEventListener("abort", fail);
        video.removeEventListener(event, done);
        video.removeEventListener("error", fail);
      }
      function done() {
        cleanup();
        resolve();
      }
      function fail() {
        cleanup();
        reject(Error("Cannot decode local WebM."));
      }
      video.addEventListener(event, done);
      video.addEventListener("error", fail);
      signal.addEventListener("abort", fail, { once: true });
    });
  }
  function close() {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
  try {
    const loaded = wait("loadeddata");
    if (!url.startsWith("blob:")) throw Error("Expected local video data.");
    video.src = url;
    await loaded;
    if (
      !Number.isFinite(video.duration) ||
      video.duration * 1000 + 1 < duration + trim ||
      video.videoWidth * video.videoHeight > 1920 * 1080
    )
      throw Error("Video must cover the trimmed range and fit 1080p.");
    const canvas = document.createElement("canvas");
    return {
      close,
      async sample(ms: number, width: number, height: number) {
        const time = (ms + trim) / 1000;
        if (video.currentTime !== time) {
          const ready = wait("seeked");
          video.currentTime = time;
          await ready;
        }
        canvas.width = width;
        canvas.height = height;
        const factor = Math.max(width / video.videoWidth, height / video.videoHeight),
          w = video.videoWidth * factor,
          h = video.videoHeight * factor;
        canvas.getContext("2d")!.drawImage(video, (width - w) / 2, (height - h) / 2, w, h);
        return canvas.toDataURL("image/png");
      },
    };
  } catch (e) {
    close();
    throw e;
  }
}
