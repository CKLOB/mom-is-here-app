import { SAMPLE_RATE } from '../model/protocol';

export function floatToPcm16(input: Float32Array, inputRate: number): ArrayBuffer {
  const ratio = inputRate / SAMPLE_RATE;
  const length = ratio === 1 ? input.length : Math.floor(input.length / ratio);
  const out = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    let s: number;
    if (ratio === 1) {
      s = input[i];
    } else {
      const pos = i * ratio;
      const i0 = Math.floor(pos);
      const i1 = Math.min(i0 + 1, input.length - 1);
      s = input[i0] + (input[i1] - input[i0]) * (pos - i0);
    }
    s = Math.max(-1, Math.min(1, s));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out.buffer;
}

export function pcm16ToFloat(frame: ArrayBuffer): Float32Array<ArrayBuffer> {
  const samples = Math.floor(frame.byteLength / 2);
  const view = new DataView(frame);
  const out = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const v = view.getInt16(i * 2, true);
    out[i] = v < 0 ? v / 0x8000 : v / 0x7fff;
  }
  return out;
}
