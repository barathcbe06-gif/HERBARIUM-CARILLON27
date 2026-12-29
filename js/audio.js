// Web Audio API Carillon Bell Synthesizer

class CarillonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.scale = "pentatonic";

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
    return this.muted;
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
