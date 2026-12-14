export class Sfx {
  private ctx: AudioContext | null = null;
  enabled = true;

  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private tone(freq: number, duration: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noise(duration: number, gain: number, delay = 0, filterFreq = 1200) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
  }

  click() {
    this.tone(660, 0.07, 'triangle', 0.05, 880);
  }
  till() {
    this.noise(0.16, 0.12, 0, 700);
    this.tone(120, 0.14, 'sine', 0.06, 70);
  }
  plant() {
    this.tone(520, 0.1, 'sine', 0.07, 780);
    this.tone(780, 0.12, 'sine', 0.04, 1040, 0.05);
  }
  water() {
    this.noise(0.3, 0.07, 0, 2600);
    this.tone(900, 0.18, 'sine', 0.03, 1300);
  }
  harvest() {
    this.tone(700, 0.09, 'triangle', 0.07, 900);
    this.tone(900, 0.1, 'triangle', 0.06, 1200, 0.07);
    this.tone(1200, 0.14, 'triangle', 0.05, 1600, 0.14);
  }
  chop() {
    this.noise(0.1, 0.13, 0, 900);
    this.tone(160, 0.1, 'square', 0.04, 90);
  }
  mine() {
    this.noise(0.08, 0.12, 0, 1600);
    this.tone(220, 0.08, 'square', 0.035, 120);
  }
  build() {
    this.tone(220, 0.09, 'square', 0.05, 160);
    this.noise(0.08, 0.08, 0, 800);
    this.tone(440, 0.08, 'triangle', 0.035, 520, 0.06);
  }
  coin() {
    this.tone(1050, 0.08, 'triangle', 0.05, 1400);
    this.tone(1400, 0.1, 'triangle', 0.04, 1800, 0.06);
  }
  level() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.06, n, i * 0.09));
  }
  error() {
    this.tone(180, 0.16, 'sawtooth', 0.045, 120);
  }
  pop() {
    this.tone(420, 0.06, 'sine', 0.05, 620);
  }
  splash() {
    this.noise(0.22, 0.06, 0, 2200);
  }
}
