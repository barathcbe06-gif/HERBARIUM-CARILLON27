// Web Audio API Carillon Bell Synthesizer

class CarillonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.scale = "pentatonic";
    this.ambientGain = null;
    this.ambientStarted = false;

    // Frequencies (Hz) for 8 bell degrees across 3 scales
    this.scales = {
      pentatonic: [
        { note: "C4", freq: 261.63 },
        { note: "D4", freq: 293.66 },
        { note: "E4", freq: 329.63 },
        { note: "G4", freq: 392.00 },
        { note: "A4", freq: 440.00 },
        { note: "C5", freq: 523.25 },
        { note: "D5", freq: 587.33 },
        { note: "E5", freq: 659.25 }
      ],
      lydian: [
        { note: "F4", freq: 349.23 },
        { note: "G4", freq: 392.00 },
        { note: "A4", freq: 440.00 },
        { note: "B4", freq: 493.88 },
        { note: "C5", freq: 523.25 },
        { note: "D5", freq: 587.33 },
        { note: "E5", freq: 659.25 },
        { note: "F5", freq: 698.46 }
      ],
      dorian: [
        { note: "D4", freq: 293.66 },
        { note: "E4", freq: 329.63 },
        { note: "F4", freq: 349.23 },
        { note: "G4", freq: 392.00 },
        { note: "A4", freq: 440.00 },
        { note: "B4", freq: 493.88 },
        { note: "C5", freq: 523.25 },
        { note: "D5", freq: 587.33 }
      ]
    };
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  getNoteInfo(degreeIndex) {
    const list = this.scales[this.scale] || this.scales.pentatonic;
    return list[degreeIndex % list.length];
  }

  setScale(scaleName) {
    if (this.scales[scaleName]) {
      this.scale = scaleName;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  }

  startAmbientMusic() {
    if (this.ambientStarted) return;
    this.ensureContext();
    this.ambientStarted = true;

    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.muted ? 0 : 0.045, now);

    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);

    // Warm conservatory pad chord (C3, G3, E4)
    [130.81, 196.0, 329.63].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 1) * 4, now);
      osc.connect(filter);
      osc.start(now);
    });
  }

  playSfx(type) {
    if (this.muted) return;
    this.ensureContext();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (type === "plant") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === "connect") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (type === "error") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === "unlock") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f, now + idx * 0.08);
        og.gain.setValueAtTime(0.12, now + idx * 0.08);
        og.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
        o.connect(og).connect(this.ctx.destination);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.46);
      });
    }
  }

  playBell(degreeIndex, duration = 2.1, gainLevel = 0.22) {
    if (this.muted) return this.getNoteInfo(degreeIndex);
    this.ensureContext();

    const { freq, note } = this.getNoteInfo(degreeIndex);
    const now = this.ctx.currentTime;

    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    masterGain.connect(this.ctx.destination);

    // Carillon bell partials (fundamental + shimmering overtones)
    const partials = [
      { ratio: 1.0, amp: 1.0, type: "sine" },
      { ratio: 2.0, amp: 0.45, type: "sine" },
      { ratio: 2.756, amp: 0.22, type: "triangle" },
      { ratio: 4.0, amp: 0.12, type: "sine" }
    ];

    partials.forEach((p) => {
      const osc = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.ratio, now);

      pGain.gain.setValueAtTime(p.amp, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + duration / (p.ratio * 0.65));

      osc.connect(pGain);
      pGain.connect(masterGain);
      osc.start(now);
      osc.stop(now + duration);
    });

    return { freq, note };
  }

  playChord(degrees, staggerMs = 45) {
    if (this.muted || !degrees.length) {
      return degrees.map((d) => this.getNoteInfo(d));
    }
    this.ensureContext();
    const notes = [];
    degrees.forEach((deg, idx) => {
      const info = this.getNoteInfo(deg);
      notes.push(info);
      setTimeout(() => {
        this.playBell(deg, 2.4, 0.16);
      }, idx * staggerMs);
    });
    return notes;
  }
}

window.CarillonAudio = CarillonAudio;
