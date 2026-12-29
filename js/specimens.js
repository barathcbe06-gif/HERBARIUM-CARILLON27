// Botanical Specimen Catalog & Harmonic Commissions

window.CHARGES = {
  solar: { id: "solar", label: "Solar", icon: "☀️", color: "#f7dc6f" },
  lunar: { id: "lunar", label: "Lunar", icon: "🌙", color: "#8fd3f4" },
  verdant: { id: "verdant", label: "Verdant", icon: "🍃", color: "#76d7c4" }
};

window.SPECIMENS = [
  {
    id: "moonbell",
    name: "Moonbell",
    latin: "Campanula noctis",
    degree: 0,
    charge: "lunar",
    color: "#8fd3f4",
    glyph: "🔔",
    lore: "A nocturnal bellflower whose translucent petals chime softly when brushed by evening mist."
  },
  {
    id: "snowdrop",
    name: "Spring Snowdrop",
    latin: "Galanthus vernus",
    degree: 1,
    charge: "lunar",
    color: "#e6f2ff",
    glyph: "❄️",
    lore: "First to pierce the frost, its nodding white blossom rings with a clear, high-winter clarity."
  },
  {
    id: "lavender",
    name: "Singing Lavender",
    latin: "Lavandula cantans",
    degree: 2,
    charge: "verdant",
    color: "#c39bd3",
    glyph: "🪻",
    lore: "Dried spikes of this conservatory cultivar hum a warm third when placed near glass."
  },
  {
    id: "foxglove",
    name: "Golden Foxglove",
    latin: "Digitalis aurea",
    degree: 3,
    charge: "solar",
    color: "#f7dc6f",
    glyph: "🌼",
    lore: "Each thimble-shaped bloom acts as a miniature brass resonator, sustaining golden fifths."
  },
  {
    id: "fern",
    name: "Silver Fern",
    latin: "Filix argentea",
    degree: 4,
    charge: "verdant",
    color: "#76d7c4",
    glyph: "🌿",
    lore: "Its unfurling fronds shimmer like struck silver, anchoring the harmonic sixth."
  },
  {
    id: "poppy",
    name: "Dream Poppy",
    latin: "Papaver somnium",
    degree: 5,
    charge: "solar",
    color: "#f1948a",
    glyph: "🌺",
    lore: "A velvet-red specimen whose octave chime lulls the conservatory into quiet reverence."
  },
  {
    id: "iris",
    name: "Crystal Iris",
    latin: "Iris crystallina",
    degree: 6,
    charge: "lunar",
    color: "#a9cce3",
    glyph: "💠",
    lore: "Grown in quartz-rich soil, its petals refract candlelight and ring with a crystalline upper ninth."
  },
  {
    id: "glassrose",
    name: "Glass Rose",
    latin: "Rosa vitrea",
    degree: 7,
    charge: "solar",
    color: "#f9e79f",
    glyph: "🥀",
    lore: "The rarest pressed specimen in the Herbarium; its delicate chime crowns every chord."
  }
];

window.COMMISSIONS = [
  {
    id: 1,
    tag: "Level 1 • Conservatory Entry",
    title: "The First Awakening",
    desc: "Easy Puzzle: Click ▶ Listen Motif, then ring Moonbell → Singing Lavender → Golden Foxglove in order.",
    sequence: [0, 2, 3], // Moonbell -> Singing Lavender -> Golden Foxglove
    unlocks: "fern"
  },
  {
    id: 2,
    tag: "Level 2 • Silver Canopy",
    title: "Silver Canopy",
    desc: "Dual-Target Puzzle: Echo the 5-note motif AND purify Spores to ≤ 20%!",
    sequence: [1, 4, 2, 3, 4], // Snowdrop -> Silver Fern -> Lavender -> Foxglove -> Silver Fern
    sporeChallenge: true,
    targetContamination: 20,
    unlocks: "poppy"
  },
  {
    id: 3,
    tag: "Commission III",
    title: "Nocturne in Glass",
    desc: "Ring the 4-note evening cadence to awaken the Crystal Iris.",
    sequence: [0, 3, 5, 4],
    unlocks: "iris"
  },
  {
    id: 4,
    tag: "Commission IV",
    title: "Crown of the Carillon",
    desc: "Complete the 5-note grand arpeggio to unlock the Glass Rose.",
    sequence: [0, 2, 4, 6, 5],
    unlocks: "glassrose"
  }
];
