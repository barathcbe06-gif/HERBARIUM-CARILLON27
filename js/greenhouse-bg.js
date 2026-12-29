// 2D Greenhouse Conservatory Background (Glass Structures, Plants, Flowers & Light Shafts)

(() => {
  const canvas = document.getElementById("greenhouse-bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let time = 0;

  // Floating pollen motes
  const motes = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.2,
    vx: (Math.random() - 0.5) * 0.00018,
    vy: -0.00012 - Math.random() * 0.00022,
    alpha: 0.25 + Math.random() * 0.55
  }));

  // Floating greenhouse spores
  let contamination = 24;
  window.setContaminationLevel = (lvl) => {
    contamination = Math.max(0, Math.min(100, lvl));
  };

  const spores = Array.from({ length: 28 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 2 + Math.random() * 3.2,
    phase: Math.random() * Math.PI * 2,
    vx: (Math.random() - 0.5) * 0.00025,
    vy: (Math.random() - 0.5) * 0.0002
  }));

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  }

  function drawGlassArchitecture() {
    // Deep conservatory sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b1915");
    sky.addColorStop(0.55, "#10241d");
    sky.addColorStop(1, "#08120e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Soft volumetric light shafts from glass roof
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const startX = width * (0.18 + i * 0.22);
      const grad = ctx.createLinearGradient(startX, 0, startX + 120, height * 0.85);
      grad.addColorStop(0, "rgba(240, 215, 140, 0.09)");
      grad.addColorStop(0.6, "rgba(79, 209, 165, 0.03)");
      grad.addColorStop(1, "rgba(11, 20, 17, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(startX - 40, 0);
      ctx.lineTo(startX + 70, 0);
      ctx.lineTo(startX + 260, height);
      ctx.lineTo(startX + 40, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Arched iron-and-glass conservatory ribs
    ctx.save();
    ctx.strokeStyle = "rgba(212, 175, 55, 0.14)";
    ctx.lineWidth = 2;

    const cols = 6;
    for (let i = 0; i <= cols; i++) {
      const x = (width / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x, height * 0.22);
      ctx.quadraticCurveTo(x, 20, width / 2, 0);
      ctx.stroke();
    }

    // Horizontal glass muntin bars
    const rows = [0.16, 0.34, 0.56, 0.78];
    rows.forEach((r) => {
      const y = height * r;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawFernFrond(x, y, length, angle, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + sway);

    ctx.strokeStyle = "rgba(79, 168, 130, 0.38)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.4, -18, length, 6);
    ctx.stroke();

    const leaflets = 9;
    for (let i = 1; i <= leaflets; i++) {
      const t = i / (leaflets + 1);
      const lx = length * t;
      const ly = -18 * 2 * t * (1 - t) + 6 * t * t;
      const size = (1 - t * 0.55) * 18;
      ctx.fillStyle = i % 2 === 0 ? "rgba(62, 145, 110, 0.34)" : "rgba(95, 185, 145, 0.28)";
      ctx.beginPath();
      ctx.ellipse(lx, ly - size * 0.4, size * 0.55, size * 0.22, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(lx, ly + size * 0.4, size * 0.55, size * 0.22, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlower(x, y, petalColor, centerColor, scale, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.scale(scale, scale);

    // Stem
    ctx.strokeStyle = "rgba(85, 160, 120, 0.42)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, 30, 0, 65);
    ctx.stroke();

    // Petals
    ctx.fillStyle = petalColor;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -11, 5.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBotanicals() {
    const sway = Math.sin(time * 0.0012) * 0.04;

    // Left & Right corner ferns
    drawFernFrond(20, height - 10, 160, -0.75, sway);
    drawFernFrond(10, height - 40, 130, -1.1, -sway * 0.8);
    drawFernFrond(width - 20, height - 10, 165, -2.35, -sway);
    drawFernFrond(width - 10, height - 45, 135, -2.0, sway * 0.8);

    // Hanging vines from top corners
    drawFernFrond(40, 10, 140, 0.75, sway * 0.9);
    drawFernFrond(width - 40, 10, 140, 2.35, -sway * 0.9);

    // Blooming conservatory flowers along the lower edges
    drawFlower(95, height - 58, "rgba(143, 211, 244, 0.42)", "rgba(240, 215, 140, 0.7)", 1.05, sway);
    drawFlower(145, height - 42, "rgba(195, 155, 211, 0.42)", "rgba(240, 215, 140, 0.7)", 0.85, -sway);
    drawFlower(width - 105, height - 55, "rgba(247, 220, 111, 0.38)", "rgba(255, 245, 200, 0.75)", 1.0, -sway);
    drawFlower(width - 160, height - 40, "rgba(241, 148, 138, 0.38)", "rgba(240, 215, 140, 0.7)", 0.82, sway);
  }

  function drawMotes() {
    motes.forEach((m) => {
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -0.02) m.y = 1.02;
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;

      ctx.beginPath();
      ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 215, 140, ${m.alpha})`;
      ctx.fill();
    });
  }

  function drawSpores() {
    const activeCount = Math.max(6, Math.round((contamination / 100) * spores.length));
    for (let i = 0; i < activeCount; i++) {
      const s = spores[i];
      s.x += s.vx + Math.sin(time * 0.001 + s.phase) * 0.00012;
      s.y += s.vy;
      if (s.y < -0.03) s.y = 1.03;
      if (s.y > 1.03) s.y = -0.03;
      if (s.x < -0.03) s.x = 1.03;
      if (s.x > 1.03) s.x = -0.03;

      const pulse = 0.3 + 0.35 * Math.sin(time * 0.003 + s.phase);
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(163, 230, 185, ${pulse})`;
      ctx.shadowColor = "rgba(118, 215, 196, 0.7)";
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.restore();
    }
  }

  function render(now) {
    time = now;
    drawGlassArchitecture();
    drawBotanicals();
    drawMotes();
    drawSpores();
    requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(render);
})();
