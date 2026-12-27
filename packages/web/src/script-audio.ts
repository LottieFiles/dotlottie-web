import type { ScriptAudio } from './core/dotlottie-player';

export type { ScriptAudio };

export type ScriptAudioCall = {
  [Name in keyof ScriptAudio]: [name: Name, ...args: Parameters<ScriptAudio[Name]>];
}[keyof ScriptAudio];

const WORDS = 11;
const LOOPING = 1 << 8;
const PAUSED = 1 << 9;
const STOPPING = 1 << 10;
const STARTED = 1 << 11;
const LOUDER = 1 << 12;
const FASTER = 1 << 13;

const SOFTLY = 0.005;
const STILL = 250;

let context: AudioContext | null = null;
const heard = new Set<ScriptAudioPlayer>();

class Glide {
  private _begin = 0;

  private _end = 0;

  private _from = 0;

  private _to = 0;

  public constructor(private readonly _param: AudioParam) {}

  public at(time: number): number {
    if (time >= this._end) return this._to;

    return this._from + ((this._to - this._from) * Math.max(0, time - this._begin)) / (this._end - this._begin);
  }

  public go(from: number, to: number, begin: number, seconds: number): void {
    this._from = from;
    this._to = to;
    this._begin = begin;
    this._end = begin + seconds;
    this._param.cancelScheduledValues(0);
    this._param.setValueAtTime(from, begin);
    if (seconds > 0) this._param.linearRampToValueAtTime(to, this._end);
  }
}

interface Voice {
  gain: GainNode;
  isEnding: boolean;
  source: AudioBufferSourceNode | null;
  speed: Glide;
  start: number;
  tag: number;
  volume: Glide;
}

export class ScriptAudioPlayer implements ScriptAudio {
  private _isBehind = false;

  private _lastFrame = 0;

  private _output: GainNode | null = null;

  private readonly _paused: number[] = [];

  private _sounds = new Map<number, AudioBuffer | null>();

  private _timer: ReturnType<typeof setInterval> | null = null;

  private _ending = new AbortController();

  private readonly _voices: Array<Voice | undefined> = [];

  private _volume = 1;

  public addFile(sound: number, data: Uint8Array): void {
    const { context } = this._open();
    const sounds = this._sounds;

    sounds.set(sound, null);
    context.decodeAudioData(data.buffer as ArrayBuffer).then(
      (buffer) => {
        if (!sounds.has(sound)) return;
        sounds.set(sound, buffer);
        this._isBehind = true;
      },
      () => {},
    );
  }

  public addSamples(sound: number, samples: Float32Array, rate: number, stereo: boolean): void {
    const { context } = this._open();
    const channels = stereo ? 2 : 1;
    const frames = samples.length / channels;

    if (!frames) return;

    const buffer = context.createBuffer(channels, frames, rate);

    for (let channel = 0; channel < channels; channel += 1) {
      const to = buffer.getChannelData(channel);

      for (let frame = 0; frame < frames; frame += 1) {
        to[frame] = Math.min(1, Math.max(-1, samples[frame * channels + channel] as number));
      }
    }

    this._sounds.set(sound, buffer);
  }

  public remove(sound: number): void {
    this._sounds.delete(sound);
  }

  public setVolume(volume: number): void {
    this._volume = volume;
    if (this._output) this._output.gain.setTargetAtTime(volume, this._output.context.currentTime, SOFTLY);
  }

  public play(records: Uint32Array): boolean {
    this._lastFrame = performance.now();
    this._timer ??= setInterval(() => {
      if (performance.now() - this._lastFrame > STILL) this._rest();
    }, STILL / 2);

    if (context && !heard.has(this)) {
      heard.add(this);
      context.resume().catch(() => {});
    }

    if (context?.state === 'running') {
      const numbers = new Float32Array(records.buffer, records.byteOffset, records.length);

      for (let at = 0; at < records.length; at += WORDS) {
        this._hear(context, records.subarray(at, at + WORDS), numbers.subarray(at, at + WORDS));
      }
    }

    const isBehind = this._isBehind;

    this._isBehind = false;

    return isBehind;
  }

  public end(): void {
    this._rest();
    this._ending.abort();
    this._ending = new AbortController();
    this._output = null;
    this._sounds.clear();
    this._sounds = new Map();
  }

  private _open(): { context: AudioContext; output: GainNode } {
    context ??= new AudioContext();

    const shared = context;

    if (!this._output) {
      this._output = new GainNode(shared, { gain: this._volume });
      this._output.connect(shared.destination);

      const { signal } = this._ending;
      const resume = (): void => {
        if (heard.has(this) && shared.state !== 'running') shared.resume().catch(() => {});
      };

      shared.addEventListener('statechange', () => (this._isBehind = true), { signal });
      for (const name of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
        addEventListener(name, resume, { capture: true, passive: true, signal });
      }
    }

    return { context: shared, output: this._output };
  }

  private _rest(): void {
    if (this._timer !== null) clearInterval(this._timer);
    this._timer = null;
    for (const voice of this._voices) if (voice) this._stop(voice);
    this._voices.length = 0;
    this._isBehind = true;
    heard.delete(this);
    if (heard.size === 0) {
      setTimeout(() => {
        if (heard.size === 0) context?.suspend().catch(() => {});
      }, STILL);
    }
  }

  private _stop(voice: Voice, seconds = 0): void {
    const { source } = voice;

    if (!source) return;

    const now = source.context.currentTime;
    const time = Math.max(seconds, SOFTLY);

    voice.source = null;
    voice.volume.go(voice.volume.at(now), 0, now, time);
    source.stop(now + time);
  }

  private _hear(shared: AudioContext, words: Uint32Array, numbers: Float32Array): void {
    const [bits, number, tag] = words as unknown as [number, number, number];
    const [delay, position, volume, volumeTo, volumeIn, speed, speedTo, speedIn] = Array.from(numbers.subarray(3)) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const slot = bits % 32;
    const now = shared.currentTime;
    const has = (what: number): boolean => (bits & what) !== 0;
    let voice = this._voices[slot];

    if (voice?.tag !== tag) {
      if (!has(STARTED) && this._paused[slot] !== tag) return;
      if (voice) this._stop(voice);
      this._voices[slot] = voice = undefined;
    }
    if (voice?.isEnding) return;

    if (has(PAUSED)) {
      if (voice) this._stop(voice);
      this._voices[slot] = undefined;
      this._paused[slot] = tag;

      return;
    }

    if (voice?.source) {
      voice.source.loop = has(LOOPING);
      if (has(STOPPING)) {
        voice.isEnding = true;
        this._stop(voice, volumeIn);

        return;
      }

      const from = Math.max(now, voice.start);

      if (has(LOUDER)) voice.volume.go(voice.volume.at(from), volumeTo, from, Math.max(volumeIn, SOFTLY));
      if (has(FASTER)) voice.speed.go(voice.speed.at(from), speedTo, from, speedIn);

      return;
    }

    const buffer = this._sounds.get(number);
    const output = this._output;

    if (voice || !buffer || !output) return;

    const gain = new GainNode(shared);
    const source = new AudioBufferSourceNode(shared, { buffer, loop: has(LOOPING) });
    const begin = now + delay;
    const started: Voice = {
      gain,
      isEnding: has(STOPPING),
      source,
      speed: new Glide(source.playbackRate),
      start: begin,
      tag,
      volume: new Glide(gain.gain),
    };

    if (position > 0 && volumeIn < SOFTLY) started.volume.go(0, volumeTo, begin, SOFTLY);
    else started.volume.go(volume, volumeTo, begin, volumeIn);
    started.speed.go(speed, speedTo, begin, speedIn);
    source.connect(gain).connect(output);
    source.onended = (): void => {
      started.source = null;
      gain.disconnect();
    };
    source.start(begin, position);
    if (has(STOPPING)) source.stop(begin + volumeIn);
    this._voices[slot] = started;
  }
}

export class ScriptAudioSender implements ScriptAudio {
  private _isBehind = false;

  private _lastFrame = 0;

  public constructor(private readonly _send: (call: ScriptAudioCall, transfer: Transferable[]) => void) {}

  public addFile(sound: number, data: Uint8Array): void {
    this._send(['addFile', sound, data], [data.buffer as ArrayBuffer]);
  }

  public addSamples(sound: number, samples: Float32Array, rate: number, stereo: boolean): void {
    const copy = samples.slice();

    this._send(['addSamples', sound, copy, rate, stereo], [copy.buffer]);
  }

  public remove(sound: number): void {
    this._send(['remove', sound], []);
  }

  public setVolume(volume: number): void {
    this._send(['setVolume', volume], []);
  }

  public play(records: Uint32Array): boolean {
    const now = performance.now();

    if (records.length > 0 || now - this._lastFrame > STILL / 4) {
      const copy = records.slice();

      this._lastFrame = now;
      this._send(['play', copy], [copy.buffer]);
    }

    const isBehind = this._isBehind;

    this._isBehind = false;

    return isBehind;
  }

  public end(): void {
    this._send(['end'], []);
  }

  public repeat(): void {
    this._isBehind = true;
  }
}
