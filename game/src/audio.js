// audio.js — every sound in the game is synthesised with WebAudio: no audio
// files, nothing to load. A tiny note sequencer plays the barnyard tune;
// short oscillator/noise blips make the gobbles, squawks and clangs.

const MELODY = [
  // A cheerful folk-ish loop in D major, [note, beats] — 0 means a rest.
  ['D4', 1], ['F#4', 1], ['A4', 1], ['D5', 1], ['C#5', 1], ['A4', 1], ['F#4', 1], ['E4', 1],
  ['D4', 1], ['F#4', 1], ['A4', 1], ['B4', 1], ['A4', 2], [0, 1],
  ['D4', 1], ['F#4', 1], ['A4', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['C#5', 1], ['B4', 1],
  ['A4', 1], ['F#4', 1], ['D4', 1], ['E4', 1], ['D4', 3], [0, 1],
];
const BASS = [
  ['D3', 2], ['A2', 2], ['B2', 2], ['A2', 2],
  ['D3', 2], ['A2', 2], ['D3', 2], ['A2', 2],
];
const NOTE_FREQ = {};
{
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let oct = 2; oct <= 6; oct++) {
    names.forEach((n, i) => {
      const midi = (oct + 1) * 12 + i;
      NOTE_FREQ[n + oct] = 440 * Math.pow(2, (midi - 69) / 12);
    });
  }
}

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this._beat = 0;
    this._nextNoteAt = 0;
    this._melodyIdx = 0;
    this._bassIdx = 0;
    this._beatLen = 60 / 132 / 1; // 132 bpm quarter notes
  }

  // Browsers only let audio start after a gesture; main.js calls this from
  // the first key press or click.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  startMusic() {
    this.unlock();
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this._nextNoteAt = this.ctx.currentTime + 0.05;
    this._melodyIdx = 0;
    this._bassIdx = 0;
  }

  stopMusic() { this.musicOn = false; }

  // Driven from the game loop; schedules notes a little ahead of time.
  updateMusic() {
    if (!this.musicOn || !this.ctx || this.muted) return;
    while (this._nextNoteAt < this.ctx.currentTime + 0.18) {
      const [note, beats] = MELODY[this._melodyIdx];
      if (note) this._tone(NOTE_FREQ[note], this._nextNoteAt, beats * this._beatLen * 0.92, 'triangle', 0.16);
      if (this._melodyIdx % 2 === 0) {
        const [bass] = BASS[(this._bassIdx++) % BASS.length];
        this._tone(NOTE_FREQ[bass], this._nextNoteAt, this._beatLen * 1.8, 'sine', 0.14);
      }
      this._nextNoteAt += beats * this._beatLen;
      this._melodyIdx = (this._melodyIdx + 1) % MELODY.length;
    }
  }

  _tone(freq, at, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g); g.connect(this.master);
    o.start(at); o.stop(at + dur + 0.02);
  }

  _noise(at, dur, vol, freq) {
    if (!this.ctx) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(at);
  }

  _now() { return this.ctx ? this.ctx.currentTime : 0; }

  gobble() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    for (let i = 0; i < 5; i++) this._tone(620 - i * 40, t + i * 0.055, 0.06, 'sawtooth', 0.10, 300);
  }

  squawk() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    this._tone(900, t, 0.22, 'sawtooth', 0.20, 240);
    this._noise(t, 0.15, 0.10, 1800);
  }

  pop() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    this._tone(520, t, 0.09, 'square', 0.14, 980);
  }

  goldenPop() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    [660, 880, 1320].forEach((f, i) => this._tone(f, t + i * 0.06, 0.12, 'square', 0.12));
  }

  clang() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    this._tone(2400, t, 0.18, 'square', 0.10, 1500);
    this._tone(1750, t, 0.12, 'square', 0.07, 900);
    this._noise(t, 0.08, 0.12, 3000);
  }

  whistle() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    this._tone(1800, t, 0.45, 'sine', 0.06, 3400);
  }

  whoosh() {
    if (!this.ctx || this.muted) return;
    this._noise(this._now(), 0.22, 0.16, 700);
  }

  flame() {
    if (!this.ctx || this.muted) return;
    this._noise(this._now(), 0.7, 0.13, 420);
  }

  thud() {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    this._tone(120, t, 0.16, 'sine', 0.25, 55);
    this._noise(t, 0.08, 0.10, 300);
  }

  splash() {
    if (!this.ctx || this.muted) return;
    this._noise(this._now(), 0.3, 0.10, 900);
  }

  fanfare(win) {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    const seq = win ? [523, 659, 784, 1046, 784, 1046] : [392, 330, 262, 196];
    seq.forEach((f, i) => this._tone(f, t + i * 0.13, 0.22, 'triangle', 0.16));
  }
}
