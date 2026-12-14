import { SAMPLE_RATE } from '../model/protocol';

/** Float32(-1..1) → PCM16 리틀엔디언. 샘플레이트가 다르면 선형 보간으로 16kHz로 맞춘다 */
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

/** PCM16 리틀엔디언 → Float32. 홀수 바이트의 마지막 1바이트는 버린다 */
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
