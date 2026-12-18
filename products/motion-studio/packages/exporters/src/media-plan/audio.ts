export const rate = 48000;
const sample = (ms: number) => Math.round((ms * rate) / 1000);
export function clicks(durationMs: number, times: number[]) {
  if (!Number.isInteger(durationMs) || durationMs < 1 || durationMs > 30000 || times.length > 128)
    throw Error("Invalid click track.");
  const out = new Float32Array(sample(durationMs));
  for (const ms of times) {
    if (!Number.isInteger(ms) || ms < 0 || ms >= durationMs) throw Error("Beat outside selection.");
    for (let i = 0; i < 480 && sample(ms) + i < out.length; i++)
      out[sample(ms) + i] = 0.8 * Math.cos((Math.PI * i) / 24) * (1 - i / 480);
  }
  return out;
}
export function waveform(data: Float32Array) {
  const peaks: number[] = [],
    suggestions: { atMs: number; confidence: number }[] = [];
  let last = -100;
  for (let i = 0; i < data.length; i += 480) {
    let peak = 0;
    for (let k = i; k < Math.min(data.length, i + 480); k++)
      peak = Math.max(peak, Math.abs(data[k]!));
    if (peak > 0.4 && peak > (peaks.at(-1) ?? 0) + 0.3 && i / 48 - last >= 100) {
      last = i / 48;
      suggestions.push({ atMs: last, confidence: Math.min(1, peak) });
    }
    peaks.push(peak);
  }
  return { peaks, suggestions };
}
export function mixAudio(
  durationMs: number,
  tracks: { data: Float32Array; trimMs: number; atMs: number; fadeMs: number; gain: number }[],
) {
  if (!Number.isInteger(durationMs) || durationMs < 1 || durationMs > 30000 || tracks.length > 8)
    throw Error("Invalid audio mix.");
  const out = new Float32Array(sample(durationMs));
  for (const { data, trimMs, atMs, fadeMs, gain } of tracks) {
    if (
      ![trimMs, atMs, fadeMs].every((t) => Number.isInteger(t) && t >= 0 && t <= 30000) ||
      sample(trimMs) >= data.length ||
      atMs >= durationMs ||
      !(gain >= 0 && gain <= 2)
    )
      throw Error("Invalid audio trim or gain.");
    const n = Math.min(data.length - sample(trimMs), out.length - sample(atMs));
    for (let i = 0; i < n; i++) {
      const fade = fadeMs ? Math.min(1, i / sample(fadeMs), (n - 1 - i) / sample(fadeMs)) : 1;
      const j = i + sample(atMs);
      out[j] = out[j]! + data[i + sample(trimMs)]! * gain * fade;
    }
  }
  return out.map((x) => Math.max(-1, Math.min(x, 1)));
}
export function wav(data: Float32Array) {
  const bytes = new Uint8Array(44 + data.length * 2),
    v = new DataView(bytes.buffer);
  for (const [offset, text] of [
    [0, "RIFF"],
    [8, "WAVEfmt "],
    [36, "data"],
  ] as const)
    bytes.set(new TextEncoder().encode(text), offset);
  for (const [offset, value] of [
    [4, bytes.length - 8],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, data.length * 2],
  ] as const)
    v.setUint32(offset, value, true);
  for (const [offset, value] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ] as const)
    v.setUint16(offset, value, true);
  data.forEach((x, i) =>
    v.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(x, 1)) * 32767), true),
  );
  return bytes;
}
export function decodeWav(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes.length < 46 ||
    bytes.length > 44 + 60 * rate ||
    bytes.length % 2 ||
    v.getUint32(0) !== 0x52494646 ||
    v.getUint32(8) !== 0x57415645 ||
    v.getUint32(12) !== 0x666d7420 ||
    v.getUint32(16, true) !== 16 ||
    v.getUint16(20, true) !== 1 ||
    v.getUint16(22, true) !== 1 ||
    v.getUint32(24, true) !== rate ||
    v.getUint16(34, true) !== 16 ||
    v.getUint32(36) !== 0x64617461 ||
    v.getUint32(40, true) !== bytes.length - 44
  )
    throw Error("Use a canonical mono 48 kHz PCM16 WAV up to 30 seconds.");
  return Float32Array.from(
    { length: (bytes.length - 44) / 2 },
    (_, i) => v.getInt16(44 + 2 * i, true) / 32768,
  );
}
