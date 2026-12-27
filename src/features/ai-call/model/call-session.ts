import type { StartAiCallResponse } from '../api/ai-calls';
import {
  MAX_AUDIO_FRAME_BYTES,
  failureFromClose,
  parseServerMessage,
  type CallControlType,
  type CallFailure,
  type DeviceMessage,
  type ServerMessage,
  type TaskCandidate,
  type WebSource,
} from './protocol';

export type AudioPort = {
  play(frame: ArrayBuffer): void;
  clear(): void;
};

export type CallStats = { latenciesMs: number[]; bargeInCount: number };

export type CallEvents = {
  onListening?: () => void;
  onSummary?: (s: { summary: string; taskCandidates: TaskCandidate[] }) => void;
  onDevice?: (m: DeviceMessage) => void;
  onSources?: (sources: WebSource[]) => void;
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
    ws.onopen = () => ws.send(this.start.context);
    ws.onmessage = (e) => this.handle(e.data);
    ws.onclose = (e) => this.finish(e.code);
    ws.onerror = () => {};
    this.socket = ws;
  }

  sendAudio(frame: ArrayBuffer) {
    if (!this.isOpen) return;
    for (let o = 0; o < frame.byteLength; o += MAX_AUDIO_FRAME_BYTES) {
      this.socket!.send(frame.slice(o, o + MAX_AUDIO_FRAME_BYTES));
    }
  }

  control(type: CallControlType) {
    if (!this.isOpen) return;
    this.socket!.send(JSON.stringify({ type }));
    if (type === 'interrupt') this.audio.clear();
  }

  deviceResult(actionId: number) {
    if (this.isOpen) this.socket!.send(JSON.stringify({ type: 'deviceResult', actionId }));
  }

  end() {
    this.control('end');
  }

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
      case 'device':
        this.events.onDevice?.({ actionId: msg.actionId, device: msg.device });
        break;
      case 'sources':
        if (msg.sources.length) this.events.onSources?.(msg.sources);
        break;
      case 'error':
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
