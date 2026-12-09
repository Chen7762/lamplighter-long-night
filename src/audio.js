// Procedural audio: every sound effect and the background music are synthesized at runtime with
// the Web Audio API. No audio files, no external services. See AUDIO section in GDD.md.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz

// Minimum gap between two plays of the same effect, so a horde does not turn into noise.
const THROTTLE_MS = { shoot: 70, hit: 45, death: 40, gem: 35, bossShot: 200 };

class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this.mode = "calm"; // calm | boss
    this.last = {};
    try {
      this.muted = localStorage.getItem("lamplighter-muted") === "1";
    } catch {
      /* storage unavailable: default unmuted */
    }
  }

  // Must be called from a user gesture (click / key) because of browser autoplay rules.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(this.master);
      this.noiseBuf = this.makeNoise();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem("lamplighter-muted", this.muted ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  makeNoise() {
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
    return buf;
  }

  // ---------------------------------------------------------------- primitives
  tone({ freq, freqEnd, type = "square", dur = 0.1, vol = 0.3, at = 0, attack = 0.005, bus }) {
    const c = this.ctx;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise({ dur = 0.15, vol = 0.3, at = 0, filter = 1200, filterEnd, q = 1, type = "lowpass", bus }) {
    const c = this.ctx;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(filter, t);
    if (filterEnd) f.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus ?? this.sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // ---------------------------------------------------------------- sound effects
  play(name) {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    const gap = THROTTLE_MS[name];
    if (gap && now - (this.last[name] ?? 0) < gap) return;
    this.last[name] = now;
    const fn = this.sfx[name];
    if (fn) fn.call(this);
  }

  sfx = {
    start() {
      [60, 64, 67, 72].forEach((n, i) => this.tone({ freq: NOTE(n), type: "triangle", dur: 0.25, vol: 0.25, at: i * 0.07 }));
    },
    shoot() {
      this.tone({ freq: 880 + Math.random() * 80, freqEnd: 440, type: "triangle", dur: 0.08, vol: 0.12 });
    },
    hit() {
      this.noise({ dur: 0.06, vol: 0.18, filter: 2500, filterEnd: 600, type: "bandpass", q: 2 });
    },
    death() {
      this.noise({ dur: 0.22, vol: 0.2, filter: 900, filterEnd: 150 });
      this.tone({ freq: 300, freqEnd: 90, type: "sine", dur: 0.18, vol: 0.12 });
    },
    gem() {
      this.tone({ freq: 1320 + Math.random() * 120, type: "sine", dur: 0.07, vol: 0.1 });
    },
    oil() {
      this.tone({ freq: 392, freqEnd: 784, type: "sine", dur: 0.25, vol: 0.25 });
      this.noise({ dur: 0.25, vol: 0.08, filter: 400, filterEnd: 1600, type: "bandpass", q: 3 });
    },
    levelUp() {
      [72, 76, 79, 84, 88].forEach((n, i) => this.tone({ freq: NOTE(n), type: "square", dur: 0.18, vol: 0.13, at: i * 0.06 }));
    },
    select() {
      this.tone({ freq: NOTE(84), type: "triangle", dur: 0.12, vol: 0.2 });
      this.tone({ freq: NOTE(91), type: "triangle", dur: 0.2, vol: 0.18, at: 0.06 });
    },
    pulse() {
      this.noise({ dur: 0.45, vol: 0.22, filter: 300, filterEnd: 4000, type: "bandpass", q: 1.5 });
      this.tone({ freq: NOTE(79), freqEnd: NOTE(91), type: "sine", dur: 0.35, vol: 0.12 });
    },
    candle() {
      this.noise({ dur: 0.08, vol: 0.1, filter: 3500, type: "highpass" });
    },
    hurt() {
      this.tone({ freq: 220, freqEnd: 70, type: "sawtooth", dur: 0.25, vol: 0.25 });
      this.noise({ dur: 0.15, vol: 0.2, filter: 800 });
    },
    lowOil() {
      this.tone({ freq: NOTE(57), type: "triangle", dur: 0.15, vol: 0.15 });
      this.tone({ freq: NOTE(57), type: "triangle", dur: 0.15, vol: 0.15, at: 0.2 });
    },
    bossAppear() {
      this.tone({ freq: 55, freqEnd: 41, type: "sawtooth", dur: 2.2, vol: 0.3, attack: 0.3 });
      this.tone({ freq: 82, freqEnd: 58, type: "sawtooth", dur: 2.2, vol: 0.2, attack: 0.3 });
      this.noise({ dur: 2, vol: 0.15, filter: 200, filterEnd: 60 });
    },
    bossShot() {
      this.tone({ freq: 520, freqEnd: 260, type: "square", dur: 0.2, vol: 0.09 });
    },
    bossSummon() {
      this.tone({ freq: 110, freqEnd: 220, type: "sawtooth", dur: 0.5, vol: 0.15 });
    },
    bossRage() {
      this.tone({ freq: 70, freqEnd: 140, type: "sawtooth", dur: 0.8, vol: 0.3 });
      this.noise({ dur: 0.8, vol: 0.2, filter: 600, filterEnd: 100 });
    },
    bossDash() {
      this.noise({ dur: 0.4, vol: 0.2, filter: 600, filterEnd: 3000, type: "bandpass", q: 2 });
    },
    bossDeath() {
      this.noise({ dur: 1.6, vol: 0.45, filter: 3000, filterEnd: 60 });
      this.tone({ freq: 160, freqEnd: 30, type: "sawtooth", dur: 1.4, vol: 0.3 });
    },
    victory() {
      [[72, 0], [76, 0.15], [79, 0.3], [84, 0.45], [79, 0.75], [84, 0.9]].forEach(([n, at]) =>
        this.tone({ freq: NOTE(n), type: "triangle", dur: 0.45, vol: 0.22, at }),
      );
      [48, 55, 60].forEach((n) => this.tone({ freq: NOTE(n), type: "sine", dur: 2, vol: 0.12, at: 0.45, attack: 0.1 }));
    },
    defeat() {
      [[69, 0], [65, 0.35], [62, 0.7], [57, 1.05]].forEach(([n, at]) =>
        this.tone({ freq: NOTE(n), type: "triangle", dur: 0.6, vol: 0.2, at }),
      );
    },
  };

  // ---------------------------------------------------------------- background music
  // A step sequencer with look-ahead scheduling. "calm": slow A-minor arpeggio over a drone.
  // "boss": faster, lower, with a pulsing bass and a noise hat.
  startMusic(mode = "calm") {
    if (!this.ctx) return;
    this.mode = mode;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    if (this.musicOn) return;
    this.musicOn = true;
    this.timer = setInterval(() => this.schedule(), 50);
  }

  setMusicMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
  }

  stopMusic() {
    this.musicOn = false;
    clearInterval(this.timer);
  }

  schedule() {
    if (!this.musicOn || !this.ctx) return;
    const boss = this.mode === "boss";
    const stepDur = boss ? 0.15 : 0.26;
    // chord roots per bar (8 steps per bar): Am - F - G - Em  /  boss: Am - Bb - Am - E
    const roots = boss ? [45, 46, 45, 40] : [45, 41, 43, 40];
    const minor = (r) => [r, r + 3, r + 7]; // simple triads (major for F/G/Bb/E via offset below)
    const major = (r) => [r, r + 4, r + 7];
    const quality = boss ? [minor, major, minor, major] : [minor, major, major, minor];
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      const s = this.step;
      const bar = Math.floor(s / 8) % 4;
      const beat = s % 8;
      const chord = quality[bar](roots[bar]);
      const t = this.nextTime - this.ctx.currentTime;
      const arp = [0, 1, 2, 1, 2, 0, 1, 2];
      const note = chord[arp[beat]] + 24 + (boss && beat % 4 === 3 ? 12 : 0);
      this.tone({ freq: NOTE(note), type: boss ? "square" : "triangle", dur: stepDur * 0.9, vol: boss ? 0.07 : 0.11, at: t, bus: this.musicBus });
      if (beat === 0) {
        this.tone({ freq: NOTE(chord[0]), type: "sine", dur: stepDur * 7.5, vol: 0.18, at: t, attack: 0.15, bus: this.musicBus });
      }
      if (boss) {
        if (beat % 2 === 0) this.tone({ freq: NOTE(chord[0] - 12), type: "sawtooth", dur: stepDur * 0.8, vol: 0.12, at: t, bus: this.musicBus });
        if (beat % 2 === 1) this.noise({ dur: 0.04, vol: 0.06, filter: 7000, type: "highpass", at: t, bus: this.musicBus });
      } else if (beat === 4 && bar % 2 === 1) {
        // distant bell
        this.tone({ freq: NOTE(chord[2] + 36), type: "sine", dur: 1.2, vol: 0.04, at: t, bus: this.musicBus });
      }
      this.nextTime += stepDur;
      this.step++;
    }
  }
}

export const audio = new Audio();
