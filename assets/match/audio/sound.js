// @ts-nocheck
/* Crowd, kicks, whistle and net: everything synthesised with Web Audio, no audio files.
   Purely cosmetic, so it uses Math.random freely. Master gain 0.72 → compressor → tanh soft-clip. */
import { store } from '../ui/store.js';

const rand = (a, b) => a + Math.random() * (b - a);

export const Sound = (() => {
  let ctx = null, master = null, noiseBuf = null, clapBufs = [], applauseBuf = null, ambGain = null, clapBus = null;
  let muted = store.get('sgb-muted', false);

  function pink(sec) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;    b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;    b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  // one "clap" = a couple dozen people clapping at slightly different moments
  function clapBuffer(people) {
    const sr = ctx.sampleRate, len = Math.floor(sr * 0.16);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let p = 0; p < people; p++) {
      const start = Math.floor(rand(0, 0.05) * sr), amp = rand(0.25, 0.6), tau = rand(0.004, 0.009) * sr;
      for (let i = 0; i < 0.04 * sr && start + i < len; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / tau);
    }
    return buf;
  }

  function applause(sec, rate) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      const n = Math.floor(sec * rate);
      for (let k = 0; k < n; k++) {
        const start = Math.floor(Math.random() * len), amp = rand(0.1, 0.35), tau = rand(0.003, 0.008) * sr;
        for (let i = 0; i < 0.03 * sr && start + i < len; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / tau);
      }
    }
    return buf;
  }

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.72;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 8;
      comp.attack.value = 0.004; comp.release.value = 0.25;
      // gentle tanh soft-clip as a final safety net
      const clip = ctx.createWaveShaper(), curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x); }
      clip.curve = curve;
      master.connect(comp); comp.connect(clip); clip.connect(ctx.destination);
      noiseBuf = pink(4);
      clapBufs = [clapBuffer(26), clapBuffer(30), clapBuffer(22)];
      applauseBuf = applause(3, 260);
      clapBus = ctx.createBiquadFilter();
      clapBus.type = 'bandpass'; clapBus.frequency.value = 1500; clapBus.Q.value = 0.8;
      const cg = ctx.createGain(); cg.gain.value = 0.55;
      clapBus.connect(cg); cg.connect(master);
      ambience();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  const live = () => ctx && !muted && ctx.state !== 'closed';

  function noiseSrc(t) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    return s;
  }

  function biquad(type, f, q) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; if (q) b.Q.value = q;
    return b;
  }

  function ambience() {
    const src = noiseSrc();
    const bp = biquad('bandpass', 520, 0.5);
    const lp = biquad('lowpass', 2000);
    ambGain = ctx.createGain();
    ambGain.gain.value = 0;
    ambGain.gain.setTargetAtTime(0.36, ctx.currentTime, 1.5);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.11; lg.gain.value = 0.1;
    lfo.connect(lg); lg.connect(ambGain.gain); lfo.start();
    src.connect(bp); bp.connect(lp); lp.connect(ambGain); ambGain.connect(master);
    src.start(0, Math.random() * 3);
    // the odd murmur of a crowd that is paying attention
    setInterval(() => {
      if (live() && ctx.state === 'running' && Math.random() < 0.45) crowd({ dur: rand(2, 3.4), peak: 0.16, voices: 8, vowel: 'oh', rise: 0.03, attack: 0.9, noise: 0.6 });
    }, 4300);
  }

  function crowd({ dur = 1.8, peak = 0.5, voices = 12, vowel = 'oh', rise = 0.08, attack = 0.35, noise = 1, delay = 0, bright = 1 }) {
    if (!live()) return;
    const t0 = ctx.currentTime + delay + 0.01, t1 = t0 + dur;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(peak, t0 + attack);
    out.gain.linearRampToValueAtTime(peak * 0.62, t0 + Math.max(attack + 0.05, dur * 0.55));
    out.gain.exponentialRampToValueAtTime(0.0001, t1);
    const lp = biquad('lowpass', 2700 * bright);
    lp.connect(out); out.connect(master);

    const F = vowel === 'ah'
      ? [[760, 1.3, 1], [1180, 2, 0.55], [2500, 3, 0.18]]
      : [[470, 1.3, 1], [840, 2, 0.5], [2450, 3, 0.12]];
    const formIn = ctx.createGain();
    F.forEach(([f, q, g]) => {
      const bp = biquad('bandpass', f, q), gg = ctx.createGain();
      gg.gain.value = g;
      formIn.connect(bp); bp.connect(gg); gg.connect(lp);
    });

    const vg = 1.5 / Math.sqrt(voices);
    for (let i = 0; i < voices; i++) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      const base = Math.random() < 0.55 ? rand(105, 175) : rand(190, 330);
      o.frequency.setValueAtTime(base, t0);
      o.frequency.linearRampToValueAtTime(base * (1 + rise * rand(0.6, 1.4)), t0 + dur * 0.7);
      const vib = ctx.createOscillator(), vgn = ctx.createGain();
      vib.frequency.value = rand(4, 7.5); vgn.gain.value = base * rand(0.012, 0.03);
      vib.connect(vgn); vgn.connect(o.frequency);
      const g = ctx.createGain(), on = t0 + rand(0, attack * 0.8);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vg * rand(0.6, 1), on + 0.12);
      o.connect(g); g.connect(formIn);
      o.start(t0); o.stop(t1 + 0.05); vib.start(t0); vib.stop(t1 + 0.05);
    }

    const n = noiseSrc(), nb = biquad('bandpass', 950, 0.7), ng = ctx.createGain();
    ng.gain.value = 0.9 * noise;
    n.connect(nb); nb.connect(ng); ng.connect(lp);
    n.start(t0, Math.random() * 3); n.stop(t1 + 0.05);
  }

  function applaud(peak = 0.4, dur = 2.2, delay = 0) {
    if (!live()) return;
    const t0 = ctx.currentTime + delay, s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = applauseBuf;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(g); g.connect(clapBus);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  }

  function claps(start = 0) {
    if (!live()) return;
    const beats = [0, 0.36, 0.72, 1.44, 1.8, 2.16, 2.88, 3.24, 3.6, 4.32, 4.68, 5.04];
    const t0 = ctx.currentTime + start;
    beats.forEach((b, i) => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = clapBufs[i % clapBufs.length];
      g.gain.value = 0.9 * (1 - i / beats.length * 0.5);
      s.connect(g); g.connect(clapBus);
      s.start(t0 + b);
    });
  }

  function kick(power = 1) {
    if (!live()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(130 + power * 40, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.75 * power, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.25);
    const n = noiseSrc(), hp = biquad('highpass', 1300), ng = ctx.createGain();
    ng.gain.setValueAtTime(0.4 * power, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(hp); hp.connect(ng); ng.connect(master);
    n.start(t, Math.random() * 3); n.stop(t + 0.08);
  }

  function touch() { kick(0.38); }

  function whistle(pattern = [[0, 0.16], [0.24, 0.6]]) {
    if (!live()) return;
    pattern.forEach(([st, len]) => {
      const t = ctx.currentTime + st + 0.02;
      const o = ctx.createOscillator(), fm = ctx.createOscillator(), fmg = ctx.createGain(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = rand(2680, 2780);
      fm.type = 'sine'; fm.frequency.value = rand(28, 34); fmg.gain.value = 140;
      fm.connect(fmg); fmg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.setValueAtTime(0.16, t + len - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(master);
      o.start(t); fm.start(t); o.stop(t + len + 0.05); fm.stop(t + len + 0.05);
      const n = noiseSrc(), bp = biquad('bandpass', 2750, 3), ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      ng.gain.setValueAtTime(0.12, t + len - 0.05);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + len);
      n.connect(bp); bp.connect(ng); ng.connect(master);
      n.start(t, Math.random() * 3); n.stop(t + len + 0.05);
    });
  }

  function net() {
    if (!live()) return;
    const t = ctx.currentTime;
    const n = noiseSrc(), lp = biquad('lowpass', 1400), g = ctx.createGain();
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(lp); lp.connect(g); g.connect(master);
    n.start(t, Math.random() * 3); n.stop(t + 0.5);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.32);
  }

  // crowd reaction to a completed pass — louder the closer to goal
  function cheer(p) {
    crowd({ dur: 1.5 + p * 0.9, peak: 0.32 + p * 0.5, voices: 10 + Math.round(p * 8), vowel: 'oh', rise: 0.05 + p * 0.12, attack: 0.28 });
    applaud(0.18 + p * 0.3, 1.6 + p);
  }

  function anticipation() {
    crowd({ dur: 1.8, peak: 0.75, voices: 16, vowel: 'oh', rise: 0.32, attack: 1.2, noise: 1.1 });
  }

  function goal() {
    net();
    crowd({ dur: 6.5, peak: 1.25, voices: 26, vowel: 'ah', rise: 0.22, attack: 0.22, noise: 1.4, bright: 1.25 });
    crowd({ dur: 4.5, peak: 0.85, voices: 16, vowel: 'oh', rise: 0.1, attack: 0.6, delay: 2.4 });
    applaud(0.85, 6.5, 0.2);
    claps(2.7);
  }

  function setMuted(m) {
    muted = m;
    store.set('sgb-muted', m);
    if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.72, ctx.currentTime, 0.08);
  }

  function duck(v) { if (ctx && ambGain) ambGain.gain.setTargetAtTime(0.36 * v, ctx.currentTime, 0.5); }
  function pause() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  return { unlock, kick, touch, whistle, cheer, anticipation, goal, setMuted, duck, pause, resume, crowd, get muted() { return muted; } };
})();
