/**
 * A fake Web Audio graph for node tests. Every observable operation (node creation, `type` / `buffer` / `loop` /
 * `.value` assignments, AudioParam automation with its arguments, connections by node id, start / stop times,
 * `onended` wiring, disconnects) is appended to the context's `log`, so a test can compare whole recordings.
 * AudioParams also keep their automation timeline (`events`, `settled()`) for tests that check where a param ends up.
 */

function fmt(v: unknown): string {
  if (typeof v === 'number') return String(v);
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'object' && 'id' in v) return String((v as { id: unknown }).id);
  return JSON.stringify(v);
}

export class FakeParam {
  public events: Array<{ kind: string; value: number; time: number }> = [];
  private v: number;

  constructor(private readonly log: string[], public readonly id: string, value: number) {
    this.v = value;
  }

  get value(): number {
    return this.v;
  }

  set value(x: number) {
    this.v = x;
    this.log.push(`${this.id}.value=${fmt(x)}`);
  }

  setValueAtTime(value: number, time: number): this {
    this.events.push({ kind: 'set', value, time });
    this.log.push(`${this.id}.setValueAtTime(${fmt(value)},${fmt(time)})`);
    return this;
  }

  linearRampToValueAtTime(value: number, time: number): this {
    this.events.push({ kind: 'linear', value, time });
    this.log.push(`${this.id}.linearRamp(${fmt(value)},${fmt(time)})`);
    return this;
  }

  exponentialRampToValueAtTime(value: number, time: number): this {
    this.events.push({ kind: 'exp', value, time });
    this.log.push(`${this.id}.expRamp(${fmt(value)},${fmt(time)})`);
    return this;
  }

  setTargetAtTime(value: number, time: number, tau: number): this {
    this.events.push({ kind: 'target', value, time });
    this.log.push(`${this.id}.setTarget(${fmt(value)},${fmt(time)},${fmt(tau)})`);
    return this;
  }

  cancelScheduledValues(time: number): this {
    this.events = this.events.filter((e) => e.time < time);
    this.log.push(`${this.id}.cancel(${fmt(time)})`);
    return this;
  }

  /** The value the timeline converges to (the last scheduled event wins). */
  settled(): number {
    return this.events.length > 0 ? this.events[this.events.length - 1].value : this.v;
  }
}

export class FakeNode {
  public readonly gain: FakeParam;
  public readonly frequency: FakeParam;
  public readonly detune: FakeParam;
  public readonly Q: FakeParam;
  public readonly delayTime: FakeParam;
  public readonly threshold: FakeParam;
  public readonly knee: FakeParam;
  public readonly ratio: FakeParam;
  public readonly attack: FakeParam;
  public readonly release: FakeParam;
  public readonly playbackRate: FakeParam;
  public readonly pan: FakeParam;
  public reduction = 0;
  public frequencyBinCount = 64;
  public disconnected = 0;
  private props: Record<string, unknown> = { type: '', buffer: null, loop: false, fftSize: 2048, smoothingTimeConstant: 0 };
  private handler: (() => void) | null = null;

  constructor(private readonly log: string[], public readonly id: string) {
    const p = (name: string, v: number) => new FakeParam(log, `${id}.${name}`, v);
    this.gain = p('gain', 1);
    this.frequency = p('frequency', 350);
    this.detune = p('detune', 0);
    this.Q = p('Q', 1);
    this.delayTime = p('delayTime', 0);
    this.threshold = p('threshold', 0);
    this.knee = p('knee', 0);
    this.ratio = p('ratio', 1);
    this.attack = p('attack', 0);
    this.release = p('release', 0);
    this.playbackRate = p('playbackRate', 1);
    this.pan = p('pan', 0);
  }

  private setProp(name: string, v: unknown): void {
    this.props[name] = v;
    this.log.push(`${this.id}.${name}=${fmt(v)}`);
  }

  get type(): string { return this.props.type as string; }
  set type(v: string) { this.setProp('type', v); }
  get buffer(): unknown { return this.props.buffer; }
  set buffer(v: unknown) { this.setProp('buffer', v); }
  get loop(): boolean { return this.props.loop as boolean; }
  set loop(v: boolean) { this.setProp('loop', v); }
  get fftSize(): number { return this.props.fftSize as number; }
  set fftSize(v: number) { this.setProp('fftSize', v); }
  get smoothingTimeConstant(): number { return this.props.smoothingTimeConstant as number; }
  set smoothingTimeConstant(v: number) { this.setProp('smoothingTimeConstant', v); }

  get onended(): (() => void) | null { return this.handler; }
  set onended(fn: (() => void) | null) {
    this.handler = fn;
    this.log.push(`${this.id}.onended set`);
  }

  connect(target: FakeNode | FakeParam): FakeNode | FakeParam {
    this.log.push(`${this.id}->${target.id}`);
    return target;
  }

  disconnect(): void {
    this.disconnected++;
    this.log.push(`${this.id}.disconnect`);
  }

  start(when?: number): void {
    this.log.push(`${this.id}.start(${fmt(when)})`);
  }

  stop(when?: number): void {
    this.log.push(`${this.id}.stop(${fmt(when)})`);
  }

  getByteFrequencyData(): void {}
}

export class FakeBuffer {
  private readonly data: Float32Array[];
  constructor(public readonly id: string, channels: number, public readonly length: number, public readonly sampleRate: number) {
    this.data = Array.from({ length: channels }, () => new Float32Array(length));
  }
  getChannelData(ch: number): Float32Array {
    return this.data[ch];
  }
}

export class FakeAudioContext {
  /** Every operation on this context's graph, in order. */
  public readonly log: string[] = [];
  /** Every node created on this context, in creation order. */
  public readonly nodes: FakeNode[] = [];
  public state = 'running';
  public currentTime = 1;
  public sampleRate = 8000;
  public readonly destination: FakeNode;
  private nextId = 0;

  constructor() {
    this.destination = new FakeNode(this.log, 'dest');
  }

  private make(kind: string): FakeNode {
    const node = new FakeNode(this.log, `${kind}#${this.nextId++}`);
    this.nodes.push(node);
    this.log.push(`create ${node.id}`);
    return node;
  }

  createGain() { return this.make('gain'); }
  createBiquadFilter() { return this.make('biquad'); }
  createDynamicsCompressor() { return this.make('comp'); }
  createAnalyser() { return this.make('analyser'); }
  createOscillator() { return this.make('osc'); }
  createBufferSource() { return this.make('src'); }
  createDelay(max?: number) {
    const node = this.make('delay');
    this.log.push(`${node.id} max=${fmt(max)}`);
    return node;
  }
  createStereoPanner() { return this.make('pan'); }
  createBuffer(channels: number, length: number, rate: number) {
    const buf = new FakeBuffer(`buf#${this.nextId++}`, channels, length, rate);
    this.log.push(`create ${buf.id}(${channels},${length},${rate})`);
    return buf;
  }
  resume() { return Promise.resolve(); }
}

/** A deterministic Math.random replacement (32-bit LCG); `reset()` restarts the sequence. */
export class SeededRandom {
  private s = 0;
  constructor(private readonly seed = 12345) {
    this.reset();
  }
  reset(): void {
    this.s = this.seed >>> 0;
  }
  next = (): number => {
    this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0;
    return this.s / 0x100000000;
  };
}

/** Install a fake `window` (AudioContext plus inert timers); returns a restore function. */
export function installFakeWindow(): () => void {
  const g = globalThis as unknown as { window?: unknown };
  const saved = g.window;
  g.window = {
    AudioContext: FakeAudioContext,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  return () => {
    g.window = saved;
  };
}
