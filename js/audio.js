/* Golf Challenge — tiny WebAudio synthesizer. No external audio assets. */
(function () {
  'use strict';

  const Sound = {
    ctx: null,
    master: null,
    noise: null,
    chargeOsc: null,
    chargeGain: null,
    muted: false,

    init: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
        this.noise = this.makeNoise(1.6);
      } catch (e) { this.ctx = null; }
    },

    makeNoise: function (sec) {
      const len = Math.floor(this.ctx.sampleRate * sec);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    },

    setMuted: function (m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02); } catch (e) {}
      }
    },

    tone: function (freq, dur, opts) {
      if (!this.ctx) return;
      opts = opts || {};
      try {
        const t = this.ctx.currentTime + (opts.when || 0);
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = opts.type || 'sine';
        o.frequency.setValueAtTime(Math.max(20, freq), t);
        if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t + dur);
        const gain = opts.gain == null ? 0.12 : opts.gain;
        const attack = opts.attack == null ? 0.006 : opts.attack;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    },

    noiseBurst: function (dur, opts) {
      if (!this.ctx || !this.noise) return;
      opts = opts || {};
      try {
        const t = this.ctx.currentTime + (opts.when || 0);
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        src.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = opts.type || 'lowpass';
        f.frequency.setValueAtTime(opts.freq || 800, t);
        if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), t + dur);
        f.Q.value = opts.q == null ? 0.8 : opts.q;
        const g = this.ctx.createGain();
        const gain = opts.gain == null ? 0.15 : opts.gain;
        const attack = opts.attack == null ? 0.004 : opts.attack;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f); f.connect(g); g.connect(this.master);
        src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
      } catch (e) {}
    },

    /* ——— charge hum ——— */
    chargeStart: function () {
      this.init();
      if (!this.ctx) return;
      this.chargeStop();
      try {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = 170;
        g.gain.value = 0.0001;
        o.connect(g); g.connect(this.master);
        o.start();
        g.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 0.08);
        this.chargeOsc = o; this.chargeGain = g;
      } catch (e) {}
    },
    chargeUpdate: function (p) {
      if (!this.chargeOsc || !this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        this.chargeOsc.frequency.setTargetAtTime(170 + 500 * p * p, t, 0.035);
        this.chargeGain.gain.setTargetAtTime(0.028 + 0.03 * p, t, 0.06);
      } catch (e) {}
    },
    chargeStop: function () {
      if (!this.chargeOsc || !this.ctx) { this.chargeOsc = null; this.chargeGain = null; return; }
      try {
        const t = this.ctx.currentTime;
        this.chargeGain.gain.setTargetAtTime(0.0001, t, 0.018);
        this.chargeOsc.stop(t + 0.14);
      } catch (e) {}
      this.chargeOsc = null; this.chargeGain = null;
    },

    /* ——— game sounds ——— */
    click: function () { this.tone(620, 0.055, { type: 'triangle', gain: 0.045, slideTo: 760 }); },
    open: function () { this.tone(420, 0.08, { type: 'sine', gain: 0.045, slideTo: 580 }); },
    close: function () { this.tone(520, 0.08, { type: 'sine', gain: 0.04, slideTo: 360 }); },
    start: function () {
      const self = this;
      [392, 523.25, 659.25, 783.99].forEach(function (f, i) { self.tone(f, 0.32, { type: 'sine', gain: 0.075, when: i * 0.075, attack: 0.02 }); });
      this.noiseBurst(0.5, { type: 'bandpass', freq: 1400, q: 0.6, gain: 0.035, attack: 0.2 });
    },
    hit: function (club, power) {
      this.init();
      const v = 0.55 + 0.45 * power;
      if (club.id === 'driver') {
        this.noiseBurst(0.13, { type: 'lowpass', freq: 2300, freqEnd: 260, gain: 0.26 * v });
        this.tone(150, 0.2, { type: 'sine', gain: 0.17 * v, slideTo: 52 });
      } else if (club.id === 'iron') {
        this.noiseBurst(0.085, { type: 'bandpass', freq: 2300, q: 0.9, gain: 0.2 * v });
        this.tone(250, 0.11, { type: 'triangle', gain: 0.11 * v, slideTo: 95 });
      } else if (club.id === 'wedge') {
        this.noiseBurst(0.07, { type: 'highpass', freq: 1700, gain: 0.13 * v });
        this.tone(330, 0.09, { type: 'triangle', gain: 0.1 * v, slideTo: 130 });
      } else {
        this.tone(560, 0.055, { type: 'triangle', gain: 0.1 * v, slideTo: 300 });
        this.noiseBurst(0.03, { type: 'bandpass', freq: 1800, q: 1.2, gain: 0.07 * v });
      }
    },
    land: function (terrainKey) {
      if (terrainKey === 'sand') {
        this.noiseBurst(0.16, { type: 'bandpass', freq: 1500, q: 0.55, gain: 0.15 });
      } else if (terrainKey === 'green' || terrainKey === 'fringe') {
        this.noiseBurst(0.045, { type: 'lowpass', freq: 700, gain: 0.055 });
      } else if (terrainKey === 'rough') {
        this.noiseBurst(0.075, { type: 'bandpass', freq: 1100, q: 0.6, gain: 0.085 });
      } else {
        this.noiseBurst(0.055, { type: 'lowpass', freq: 1000, gain: 0.075 });
      }
    },
    bounce: function () { this.tone(190, 0.075, { type: 'sine', gain: 0.075, slideTo: 85 }); },
    tree: function () {
      this.noiseBurst(0.17, { type: 'bandpass', freq: 760, q: 0.6, gain: 0.2 });
      this.tone(120, 0.16, { type: 'triangle', gain: 0.11, slideTo: 55 });
    },
    rim: function () {
      this.tone(760, 0.09, { type: 'triangle', gain: 0.09, slideTo: 420 });
      this.noiseBurst(0.05, { type: 'bandpass', freq: 2000, gain: 0.06 });
    },
    splash: function () {
      this.noiseBurst(0.5, { type: 'lowpass', freq: 2800, freqEnd: 320, gain: 0.3 });
      this.noiseBurst(0.18, { type: 'bandpass', freq: 1300, q: 1.1, gain: 0.12, when: 0.11 });
      this.tone(230, 0.26, { type: 'sine', gain: 0.06, slideTo: 70 });
    },
    cup: function (diff) {
      this.noiseBurst(0.07, { type: 'lowpass', freq: 600, gain: 0.12 });
      this.tone(330, 0.1, { type: 'sine', gain: 0.13, slideTo: 170 });
      /* crowd swell */
      this.noiseBurst(1.35, { type: 'bandpass', freq: 950, freqEnd: 1250, q: 0.35, gain: 0.13, attack: 0.25, when: 0.1 });
      this.noiseBurst(1.25, { type: 'bandpass', freq: 1900, freqEnd: 2200, q: 0.5, gain: 0.055, attack: 0.3, when: 0.15 });
      const self = this;
      const notes = diff <= -1 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
      notes.forEach(function (f, i) { self.tone(f, 0.36, { type: 'sine', gain: 0.085, when: 0.22 + i * 0.11, attack: 0.01 }); });
    }
  };

  window.GOLF_SOUND = Sound;
})();
