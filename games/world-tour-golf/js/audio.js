// audio.js — all sound is synthesised at runtime (no samples to license).
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.vol = 0.8; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.vol; this.master.connect(this.ctx.destination);
      const n = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    } catch (e) { this.ctx = null; }
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : this.vol; }
  _noise(dur, type, freq, q, gain, when = 0, attack = 0.002) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05); return f;
  }
  _tone(f0, f1, dur, gain, when = 0, type = 'sine') {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  impact(kind, power, lie) {
    const p = 0.35 + 0.65 * Math.min(1, power);
    if (lie === 'sand') { this._noise(0.28, 'lowpass', 1100, 0.6, 0.7 * p); this._tone(110, 60, 0.12, 0.4 * p); return; }
    if (kind === 'putter') { this._tone(1250, 900, 0.035, 0.22 + 0.2 * p); this._noise(0.03, 'bandpass', 2400, 2, 0.12); return; }
    if (kind === 'wood') { this._noise(0.07, 'highpass', 2200, 0.7, 0.9 * p); this._tone(3300, 2500, 0.16, 0.22 * p, 0, 'triangle'); this._tone(2100, 1700, 0.11, 0.2 * p, 0, 'triangle'); this._tone(240, 90, 0.07, 0.5 * p); }
    else { this._noise(0.05, 'bandpass', 3200, 0.9, 0.8 * p); this._tone(200, 70, 0.09, 0.6 * p); this._noise(0.16, 'lowpass', 700, 0.5, 0.25 * p, 0.02); }
    this._noise(0.5, 'bandpass', 900, 0.4, 0.07 * p, 0.03, 0.05);     // whoosh tail
  }
  bounce(surf, speed) {
    const v = Math.min(1, speed / 22);
    if (surf === 'sand') { this._noise(0.2, 'lowpass', 900, 0.5, 0.35 * v + 0.1); return; }
    this._tone(95, 48, 0.09, 0.3 * v + 0.05); this._noise(0.05, 'lowpass', surf === 'green' ? 500 : 1300, 0.6, 0.18 * v);
  }
  tree(hard) { if (hard) { this._tone(700, 280, 0.06, 0.4, 0, 'triangle'); this._noise(0.05, 'bandpass', 1500, 2, 0.4); } this._noise(0.35, 'highpass', 3500, 0.5, 0.16, 0, 0.03); }
  splash() { const f = this._noise(0.7, 'bandpass', 1400, 0.7, 0.6, 0, 0.01); if (f) f.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.6); this._tone(160, 60, 0.25, 0.4); }
  lip() { this._tone(520, 430, 0.05, 0.25, 0, 'triangle'); }
  cup() { this._tone(430, 330, 0.07, 0.4, 0, 'triangle'); this._tone(310, 240, 0.08, 0.35, 0.09, 'triangle'); this._tone(260, 210, 0.07, 0.25, 0.17, 'triangle'); this._noise(0.12, 'bandpass', 1800, 3, 0.15, 0.02); }
  ui() { this._tone(880, 760, 0.04, 0.08); }
  tick() { this._tone(1500, 1400, 0.02, 0.07); }
  applause(level = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, dur = 1.6 + level * 1.6;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.5;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * level, t + 0.25); g.gain.setValueAtTime(0.16 * level, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'sawtooth'; lfo.frequency.value = 17; lg.gain.value = 0.06 * level; lfo.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur); lfo.start(t); lfo.stop(t + dur);
    if (level > 1) for (let i = 0; i < 4; i++) this._tone(600 + Math.random() * 500, 900 + Math.random() * 400, 0.3, 0.03, 0.15 + i * 0.2, 'sawtooth');
  }
  groan() { this._tone(210, 150, 0.6, 0.05, 0, 'sawtooth'); this._tone(170, 120, 0.7, 0.05, 0.05, 'sawtooth'); }
  ambience(cond, windMps) {
    if (!this.ctx || this._amb) return; const c = this.ctx; this._amb = true;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.02 + Math.min(0.2, windMps * 0.018); s.connect(f); f.connect(this.windGain); this.windGain.connect(this.master); s.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(this.windGain.gain); lfo.start();
    if (cond.rain) { const r = c.createBufferSource(); r.buffer = this.noise; r.loop = true; const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 2600; const rg = c.createGain(); rg.gain.value = 0.07; r.connect(rf); rf.connect(rg); rg.connect(this.master); r.start(); this._rain = r; }
    else {
      const bird = () => {
        if (!this._amb) return;
        const kind = Math.random(), n = 2 + (Math.random() * 4 | 0), base = 2300 + Math.random() * 2200, g = 0.012 + Math.random() * 0.02;
        for (let i = 0; i < n; i++) { if (kind < 0.5) this._tone(base, base * (1.15 + Math.random() * 0.25), 0.07, g, i * 0.11); else this._tone(base * 1.3, base * 0.8, 0.09, g, i * 0.16); }
        this._birdT = setTimeout(bird, 1200 + Math.random() * 5200);
      };
      this._birdT = setTimeout(bird, 900);
    }
    this._wind = s;
  }
  stopAmbience() { this._amb = false; clearTimeout(this._birdT); try { this._wind && this._wind.stop(); this._rain && this._rain.stop(); } catch (e) {} this._wind = this._rain = null; }
}
