/**
 * Konwertuje próbki Float32 (-1.0..1.0) na 16-bit PCM Little Endian (ArrayBuffer).
 */
export function float32ToPcm16Buffer(float32: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

/**
 * Odtwarza surowy strumień PCM 24kHz mono otrzymany z Gemini Live API.
 */
export class PcmAudioPlayer {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;

  constructor(private sampleRate = 24000) {}

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ sampleRate: this.sampleRate });
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playPcmChunk(pcmBytes: ArrayBuffer): void {
    const ctx = this.ensureContext();
    const sampleCount = Math.floor(pcmBytes.byteLength / 2);
    if (sampleCount <= 0) return;

    const view = new DataView(pcmBytes);
    const audioBuffer = ctx.createBuffer(1, sampleCount, this.sampleRate);
    const channelData = audioBuffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const int16 = view.getInt16(i * 2, true);
      channelData[i] = int16 / 32768;
    }

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }
    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  stop(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.nextStartTime = 0;
    }
  }
}
