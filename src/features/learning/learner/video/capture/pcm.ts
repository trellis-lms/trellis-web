/** Small PCM helpers for the listening mode. Samples are mono floats in [-1, 1]. */

export function rms(samples: Float32Array, from = 0, to = samples.length): number {
  const end = Math.min(to, samples.length);
  const start = Math.max(0, from);
  if (end <= start) return 0;
  let sum = 0;
  for (let index = start; index < end; index += 1) {
    const value = samples[index] ?? 0;
    sum += value * value;
  }
  return Math.sqrt(sum / (end - start));
}

export function concat(parts: readonly Float32Array[]): Float32Array {
  const total = parts.reduce((length, part) => length + part.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/**
 * Converts to `toRate`. An integer ratio (48 kHz -> 16 kHz, the usual tab rate) averages each
 * block, which doubles as the low-pass filter decimation needs; any other ratio interpolates.
 */
export function resample(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return samples;
  const ratio = fromRate / toRate;
  const length = Math.floor(samples.length / ratio);
  const out = new Float32Array(length);
  if (Number.isInteger(ratio)) {
    for (let index = 0; index < length; index += 1) {
      let sum = 0;
      for (let offset = 0; offset < ratio; offset += 1) {
        sum += samples[index * ratio + offset] ?? 0;
      }
      out[index] = sum / ratio;
    }
    return out;
  }
  for (let index = 0; index < length; index += 1) {
    const position = index * ratio;
    const before = Math.floor(position);
    const weight = position - before;
    out[index] = (samples[before] ?? 0) * (1 - weight) + (samples[before + 1] ?? 0) * weight;
  }
  return out;
}
