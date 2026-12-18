/** Float32(-1..1) → PCM16. 샘플레이트가 다르면 선형 보간으로 맞춘다 */
export function floatToPcm16(input: Float32Array, inputRate: number, outRate: number): Int16Array {
  const ratio = inputRate / outRate;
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
  return out;
}

/** 16-bit 모노 PCM 조각들에 44바이트 WAV 헤더를 붙인다 */
export function pcm16ToWav(chunks: Int16Array[], sampleRate: number): Uint8Array {
  const samples = chunks.reduce((n, c) => n + c.length, 0);
  const dataBytes = samples * 2;
  const out = new Uint8Array(44 + dataBytes);
  const v = new DataView(out.buffer);
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i));
  };
  text(0, 'RIFF');
  v.setUint32(4, 36 + dataBytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  v.setUint32(16, 16, true); // fmt 크기
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // 모노
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true); // 초당 바이트
  v.setUint16(32, 2, true); // 블록 크기
  v.setUint16(34, 16, true); // 비트 깊이
  text(36, 'data');
  v.setUint32(40, dataBytes, true);
  let at = 44;
  for (const c of chunks) {
    for (let i = 0; i < c.length; i++, at += 2) v.setInt16(at, c[i], true);
  }
  return out;
}
