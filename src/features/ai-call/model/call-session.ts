import type { StartAiCallResponse } from '../api/ai-calls';
import {
  MAX_AUDIO_FRAME_BYTES,
  failureFromClose,
  parseServerMessage,
  type CallControlType,
  type CallFailure,
  type ServerMessage,
  type TaskCandidate,
} from './protocol';

/** 마이크 캡처·재생은 네이티브 모듈이 맡는다. 세션은 이 포트만 안다. */
export type AudioPort = {
  /** AI 음성 프레임 재생 (PCM16 LE, 16kHz, 모노) */
  play(frame: ArrayBuffer): void;
  /** 재생 버퍼 비우기 */
  clear(): void;
};

export type CallStats = { latenciesMs: number[]; bargeInCount: number };

export type CallEvents = {
  onListening?: () => void;
  onSummary?: (s: { summary: string; taskCandidates: TaskCandidate[] }) => void;
  /** 연결이 닫히면 한 번. 종료 API에 stats를 보낸다 */
  onClosed?: (r: {
    code: number;
    clean: boolean;
    failure: CallFailure | null;
    stats: CallStats;
  }) => void;
};

type SocketLike = {
  binaryType: string;
  readyState: number;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: ((e: { code: number }) => void) | null;
  onerror: (() => void) | null;
  send(data: string | ArrayBuffer): void;
  close(code?: number): void;
};

export type SocketFactory = (url: string, headers: Record<string, string>) => SocketLike;

// React Native의 WebSocket은 세 번째 인자로 헤더를 받는다.
const defaultFactory: SocketFactory = (url, headers) =>
  new (
    WebSocket as unknown as new (
      u: string,
      p: string[] | undefined,
      o: { headers: Record<string, string> },
    ) => SocketLike
  )(url, undefined, { headers });

const OPEN = 1;

export class AiCallSession {
  private socket: SocketLike | null = null;
  private latenciesMs: number[] = [];
  private bargeInCount = 0;
  private closed = false;

  constructor(
    private readonly start: StartAiCallResponse,
    private readonly audio: AudioPort,
    private readonly events: CallEvents = {},
    private readonly factory: SocketFactory = defaultFactory,
  ) {}

  connect() {
    const ws = this.factory(this.start.connectUrl, {
      Authorization: `Bearer ${this.start.ticket}`,
    });
    ws.binaryType = 'arraybuffer';
    // context는 파싱·재직렬화 없이 받은 문자열 그대로 첫 메시지로 보낸다 (ctxHash)
    ws.onopen = () => ws.send(this.start.context);
    ws.onmessage = (e) => this.handle(e.data);
    ws.onclose = (e) => this.finish(e.code);
    // 오류 뒤에는 항상 close가 온다
    ws.onerror = () => {};
    this.socket = ws;
  }

  /** 마이크 프레임. 16000바이트를 넘으면 잘라서 보낸다 */
  sendAudio(frame: ArrayBuffer) {
    if (!this.isOpen) return;
    for (let o = 0; o < frame.byteLength; o += MAX_AUDIO_FRAME_BYTES) {
      this.socket!.send(frame.slice(o, o + MAX_AUDIO_FRAME_BYTES));
    }
  }

  control(type: CallControlType) {
    if (!this.isOpen) return;
    this.socket!.send(JSON.stringify({ type }));
    // 발화 중단 버튼은 로컬 재생도 바로 멈춘다
    if (type === 'interrupt') this.audio.clear();
  }

  end() {
    this.control('end');
  }

  /** 요약을 기다리지 않고 끊는다. 종료 API는 그래도 불러야 한다 */
  abort() {
    this.socket?.close(1000);
  }

  get stats(): CallStats {
    return { latenciesMs: [...this.latenciesMs], bargeInCount: this.bargeInCount };
  }

  private get isOpen() {
    return !this.closed && this.socket?.readyState === OPEN;
  }

  private handle(data: unknown) {
    if (typeof data !== 'string') {
      this.audio.play(data as ArrayBuffer);
      return;
    }
    const msg: ServerMessage | null = parseServerMessage(data);
    if (!msg) return;
    switch (msg.type) {
      case 'listening':
        this.events.onListening?.();
        break;
      case 'interrupt':
        this.bargeInCount += 1;
        this.audio.clear();
        break;
      case 'latency':
        this.latenciesMs.push(msg.sttFinalToFirstAudioMs);
        break;
      case 'summary':
        this.events.onSummary?.({ summary: msg.summary, taskCandidates: msg.taskCandidates });
        break;
      case 'error':
        // 이 뒤 서버가 4000+status로 닫는다. 처리는 close에서
        break;
    }
  }

  private finish(code: number) {
    if (this.closed) return;
    this.closed = true;
    this.audio.clear();
    const failure = code === 1000 ? null : failureFromClose(code);
    this.events.onClosed?.({ code, clean: code === 1000, failure, stats: this.stats });
  }
}
