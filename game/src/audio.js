// Golden Hour Pier — audio.js
// Synthesized sound only: every effect is built with the WebAudio API.
// No audio files, no network. M toggles mute; the mute button mirrors it.
(function (global) {
  'use strict';

  var AudioSys = {
    ctx: null,
    muted: false,
    _reelClickAt: 0,

    // Lazily created on the first user gesture (browsers require that).
    ensure: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    },

    setMuted: function (m) {
      this.muted = !!m;
      if (this.ctx) {
        if (this.muted) this.ctx.suspend();
        else this.ctx.resume();
      }
    },

    _tone: function (freq, dur, type, gain, slideTo) {
      if (!this.ctx || this.muted) return;
      var t = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(gain || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },

    _noise: function (dur, gain, filterFreq) {
      if (!this.ctx || this.muted) return;
      var t = this.ctx.currentTime;
      var len = Math.floor(this.ctx.sampleRate * dur);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(gain || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      src.start(t);
    },

    // --- named game effects ---------------------------------------------
    cast: function () { this._noise(0.35, 0.10, 2400); this._tone(520, 0.25, 'sine', 0.05, 180); },
    plop: function () { this._noise(0.18, 0.22, 700); this._tone(220, 0.18, 'sine', 0.14, 70); },
    bite: function () { this._tone(880, 0.12, 'square', 0.10); this._tone(1320, 0.18, 'square', 0.10); },
    reelClick: function () {
      var now = Date.now();
      if (now - this._reelClickAt < 90) return;
      this._reelClickAt = now;
      this._tone(1900 + Math.random() * 300, 0.03, 'square', 0.04);
    },
    snap: function () { this._noise(0.25, 0.25, 3000); this._tone(300, 0.3, 'sawtooth', 0.10, 60); },
    splash: function () { this._noise(0.4, 0.18, 900); },
    catchFanfare: function () {
      var self = this;
      [523, 659, 784, 1047].forEach(function (f, i) {
        setTimeout(function () { self._tone(f, 0.22, 'triangle', 0.12); }, i * 110);
      });
    },
    coin: function () { this._tone(1568, 0.1, 'sine', 0.09); this._tone(2093, 0.16, 'sine', 0.09); },
    buy: function () { this._tone(660, 0.1, 'triangle', 0.1); this._tone(990, 0.18, 'triangle', 0.1); },
    dayEnd: function () {
      var self = this;
      [392, 330, 262].forEach(function (f, i) {
        setTimeout(function () { self._tone(f, 0.35, 'triangle', 0.1); }, i * 180);
      });
    }
  };

  global.GHP_Audio = AudioSys;
})(window);
