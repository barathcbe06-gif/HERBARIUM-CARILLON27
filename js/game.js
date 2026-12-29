// Herbarium Carillon — Main Game Engine

(() => {
  const GRID_SIZE = 16; // 4x4 glass bell-jars
  const STORAGE_KEY = "herbarium_carillon_save_v1";

  const audio = new window.CarillonAudio();
  const specimens = window.SPECIMENS;
  const commissions = window.COMMISSIONS;

  // Game State
  const state = {
    mode: "commissions", // 'commissions' | 'zen'
    tool: "play", // 'play' | 'prune'
    selectedSpecimenId: "moonbell",
    unlockedIds: new Set(["moonbell", "snowdrop", "lavender", "foxglove"]),
    commissionIndex: 0,
    playerSequence: [],
    isPlayingMotif: false,
    breezeActive: false,
    breezeTimer: null,
    breezeCursor: 0,
    contamination: 24,
    connectSourceIdx: null,
    connections: [], // array of [idxA, idxB]
    grid: Array(GRID_SIZE).fill(null) // stores specimenId or null
  };

  // DOM Elements
  const elGrid = document.getElementById("carillon-grid");
  const elSpecimenList = document.getElementById("specimen-list");
  const elSpecimenCount = document.getElementById("specimen-count");
  const elStatus = document.getElementById("status-message");
  const elLastNote = document.getElementById("last-note");
  const elContamText = document.getElementById("contamination-text");
  const elContamFill = document.getElementById("contamination-fill");
  const elBanner = document.getElementById("commission-banner");
  const elCommTag = document.getElementById("commission-level");
  const elCommTitle = document.getElementById("commission-title");
  const elCommDesc = document.getElementById("commission-desc");
  const elCanvas = document.getElementById("fx-canvas");
  const ctx = elCanvas.getContext("2d");

  const btnModeComm = document.getElementById("btn-mode-commissions");
  const btnModeZen = document.getElementById("btn-mode-zen");
  const btnListen = document.getElementById("btn-listen");
  const btnPlayChord = document.getElementById("btn-play-chord");
  const btnClearGrid = document.getElementById("btn-clear-grid");
  const elGate = document.getElementById("greenhouse-gate");
  const elGateIcon = document.getElementById("gate-icon");
  const elGateLabel = document.getElementById("gate-label");
  const elInfoLevel = document.getElementById("info-level");
  const elInfoProgress = document.getElementById("info-progress");
  const btnRestartLevel = document.getElementById("btn-restart-level");
  const btnBreeze = document.getElementById("btn-breeze");
  const btnAlmanac = document.getElementById("btn-almanac");
  const btnCloseAlmanac = document.getElementById("btn-close-almanac");
  const btnMute = document.getElementById("btn-mute");
  const selectScale = document.getElementById("scale-select");
  const btnToolPlay = document.getElementById("btn-tool-play");
  const btnToolConnect = document.getElementById("btn-tool-connect");
  const btnToolPrune = document.getElementById("btn-tool-prune");
  const elAlmanacDialog = document.getElementById("almanac-dialog");
  const elAlmanacGrid = document.getElementById("almanac-grid");

  // Main Menu & Modals
  const elMainMenu = document.getElementById("main-menu");
  const elGameShell = document.getElementById("game-shell");
  const btnMenuPlay = document.getElementById("btn-menu-play");
  const btnMenuSettings = document.getElementById("btn-menu-settings");
  const btnMenuInstructions = document.getElementById("btn-menu-instructions");
  const btnBackMenu = document.getElementById("btn-back-menu");
  const elSettingsDialog = document.getElementById("settings-dialog");
  const btnCloseSettings = document.getElementById("btn-close-settings");
  const elInstructionsDialog = document.getElementById("instructions-dialog");
  const btnCloseInstructions = document.getElementById("btn-close-instructions");
  const elLevelCompleteDialog = document.getElementById("level-complete-dialog");
  const elLcTitle = document.getElementById("lc-title");
  const elLcDesc = document.getElementById("lc-desc");
  const elLcUnlock = document.getElementById("lc-unlock");
  const btnCloseLc = document.getElementById("btn-close-lc");
  const btnStayLevel = document.getElementById("btn-stay-level");
  const btnNextLevel = document.getElementById("btn-next-level");
  const elOutcomeDialog = document.getElementById("outcome-dialog");
  const elOutcomeTitle = document.getElementById("outcome-title");
  const elOutcomeDesc = document.getElementById("outcome-desc");
  const btnOutcomeHome = document.getElementById("btn-outcome-home");
  const btnOutcomeAgain = document.getElementById("btn-outcome-again");
  const selectSettingsScale = document.getElementById("settings-scale");
  const btnSettingsMute = document.getElementById("settings-mute");
  const btnResetSave = document.getElementById("btn-reset-save");

  // Particle FX & Playable Character
  const ripples = [];
  const petals = [];
  const keeper = new window.ConservatoryKeeper();
  let lastFrameTime = performance.now();

  function resizeCanvas() {
    const rect = elCanvas.parentElement.getBoundingClientRect();
    elCanvas.width = rect.width;
    elCanvas.height = rect.height;
  }

  function moveKeeperToCell(cellIndex) {
    const cellEl = elGrid.children[cellIndex];
    if (!cellEl) return;
    const canvasRect = elCanvas.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();
    const x = cellRect.left - canvasRect.left + cellRect.width / 2;
    const y = cellRect.top - canvasRect.top + cellRect.height / 2;
    keeper.moveTo(x, y);
  }

  function spawnRipple(cellIndex, color, noteLabel = "♪") {
    const cellEl = elGrid.children[cellIndex];
    if (!cellEl) return;
    const canvasRect = elCanvas.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();
    const x = cellRect.left - canvasRect.left + cellRect.width / 2;
    const y = cellRect.top - canvasRect.top + cellRect.height / 2;
    ripples.push({ x, y, r: 12, maxR: 84, alpha: 0.95, color });
    ripples.push({ x, y, r: 4, maxR: 56, alpha: 0.75, color: "#f0d78c" });

    // Glowing petal burst & floating note
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const speed = 1.2 + Math.random() * 1.6;
      petals.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 3 + Math.random() * 3,
        alpha: 1,
        color,
        rot: Math.random() * Math.PI
      });
    }
    petals.push({
      x,
      y: y - 14,
      vx: 0,
      vy: -0.9,
      alpha: 1,
      color: "#f0d78c",
      text: `♪ ${noteLabel}`
    });
  }

  function drawConnections() {
    if (!state.connections.length) return;
    const canvasRect = elCanvas.getBoundingClientRect();

    ctx.save();
    state.connections.forEach(([a, b]) => {
      const cellA = elGrid.children[a];
      const cellB = elGrid.children[b];
      if (!cellA || !cellB) return;

      const rA = cellA.getBoundingClientRect();
      const rB = cellB.getBoundingClientRect();
      const x1 = rA.left - canvasRect.left + rA.width / 2;
      const y1 = rA.top - canvasRect.top + rA.height / 2;
      const x2 = rB.left - canvasRect.left + rB.width / 2;
      const y2 = rB.top - canvasRect.top + rB.height / 2;

      // Outer glow rail
      ctx.strokeStyle = "rgba(79, 209, 165, 0.28)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Crisp inner brass rail
      ctx.strokeStyle = "rgba(240, 215, 140, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function animateFX(now = performance.now()) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    ctx.clearRect(0, 0, elCanvas.width, elCanvas.height);
    drawConnections();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 1.9;
      rp.alpha *= 0.94;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (rp.alpha < 0.03 || rp.r >= rp.maxR) {
        ripples.splice(i, 1);
      }
    }

    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha *= 0.955;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.text) {
        ctx.font = "600 13px Georgia, serif";
        ctx.fillStyle = p.color;
        ctx.textAlign = "center";
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (p.alpha < 0.04) {
        petals.splice(i, 1);
      }
    }

    // Build collision obstacles from planted bell-jars
    const canvasRect = elCanvas.getBoundingClientRect();
    const obstacles = [];
    state.grid.forEach((specId, idx) => {
      if (!specId) return;
      const cellEl = elGrid.children[idx];
      if (!cellEl) return;
      const r = cellEl.getBoundingClientRect();
      obstacles.push({
        x: r.left - canvasRect.left + r.width / 2,
        y: r.top - canvasRect.top + r.height / 2,
        r: Math.min(r.width, r.height) * 0.32
      });
    });

    keeper.update(dt, elCanvas.width, elCanvas.height, obstacles);
    keeper.draw(ctx);

    requestAnimationFrame(animateFX);
  }

  // Persistence
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.unlockedIds)) {
        state.unlockedIds = new Set(data.unlockedIds);
      }
      if (typeof data.commissionIndex === "number") {
        state.commissionIndex = Math.min(data.commissionIndex, commissions.length - 1);
      }
      if (Array.isArray(data.grid) && data.grid.length === GRID_SIZE) {
        state.grid = data.grid;
      }
      if (Array.isArray(data.connections)) {
        state.connections = data.connections;
      }
    } catch {
      // Ignore corrupt save
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          unlockedIds: Array.from(state.unlockedIds),
          commissionIndex: state.commissionIndex,
          connections: state.connections,
          grid: state.grid
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function seedStarterGrid() {
    if (state.grid.some((x) => x !== null)) return;
    state.grid[5] = "moonbell";
    state.grid[6] = "lavender";
    state.grid[9] = "snowdrop";
    state.grid[10] = "foxglove";
    state.connections = [
      [5, 6],
      [6, 10],
      [10, 9],
      [9, 5]
    ];
  }

  function seedLevel2Grid() {
    state.grid = Array(GRID_SIZE).fill(null);
    state.grid[1] = "snowdrop";  // lunar
    state.grid[2] = "fern";      // verdant
    state.grid[4] = "lavender";  // verdant
    state.grid[7] = "foxglove";  // solar
    state.grid[9] = "moonbell";  // lunar
    state.grid[14] = "foxglove"; // solar
    state.connections = [
      [1, 2],
      [2, 7],
      [1, 4],
      [4, 9],
      [9, 14],
      [7, 14]
    ];
    saveProgress();
    renderGrid();
  }

  function getSpecimen(id) {
    return specimens.find((s) => s.id === id);
  }

  function setStatus(msg) {
    elStatus.textContent = msg;
  }

  function updateContamination(delta) {
    state.contamination = Math.max(0, Math.min(100, state.contamination + delta));
    const pct = Math.round(state.contamination);
    if (elContamText) elContamText.textContent = `${pct}%`;
    if (elContamFill) elContamFill.style.width = `${pct}%`;
    if (typeof window.setContaminationLevel === "function") {
      window.setContaminationLevel(pct);
    }
    if (pct >= 100 && elOutcomeDialog && !elOutcomeDialog.open && !elGameShell.classList.contains("hidden")) {
      audio.playSfx("error");
      elOutcomeTitle.textContent = "🍂 Conservatory Overgrown";
      elOutcomeDesc.textContent = "Spore contamination reached 100%. Ring bells and play harmonic chords to purify the air!";
      elOutcomeDialog.showModal();
    }
  }

  // Render Folio
  function renderFolio() {
    elSpecimenList.innerHTML = "";
    elSpecimenCount.textContent = `${state.unlockedIds.size} / ${specimens.length}`;

    specimens.forEach((spec) => {
      const unlocked = state.unlockedIds.has(spec.id);
      const btn = document.createElement("button");
      btn.className = "specimen-card";
      if (!unlocked) btn.classList.add("locked");
      if (state.selectedSpecimenId === spec.id && unlocked) {
        btn.classList.add("selected");
      }

      const noteInfo = audio.getNoteInfo(spec.degree);
      const chargeInfo = window.CHARGES[spec.charge];
      btn.innerHTML = `
        <div class="specimen-icon" style="border-color: ${unlocked ? spec.color : "transparent"}">
          <span>${unlocked ? spec.glyph : "🔒"}</span>
        </div>
        <div class="specimen-meta">
          <div class="specimen-name">${unlocked ? spec.name : "Undiscovered"}</div>
          <div class="specimen-latin">${unlocked ? `${spec.latin} • ${chargeInfo.icon} ${chargeInfo.label}` : "Complete commissions"}</div>
        </div>
        <span class="specimen-note">${unlocked ? noteInfo.note : "—"}</span>
      `;

      if (unlocked) {
        btn.addEventListener("click", () => {
          state.selectedSpecimenId = spec.id;
          state.tool = "play";
          updateToolButtons();
          renderFolio();
          setStatus(`Selected ${spec.name} (${noteInfo.note}). Click an empty bell-jar to plant.`);
        });
      }

      elSpecimenList.appendChild(btn);
    });
  }

  // Render Grid
  function renderGrid() {
    elGrid.innerHTML = "";
    state.grid.forEach((specId, idx) => {
      const cell = document.createElement("button");
      cell.className = "bell-cell";
      cell.setAttribute("role", "gridcell");

      if (specId) {
        const spec = getSpecimen(specId);
        const noteInfo = audio.getNoteInfo(spec.degree);
        const chargeInfo = window.CHARGES[spec.charge];
        cell.classList.add("planted");
        if (state.connectSourceIdx === idx) {
          cell.classList.add("connect-source");
        }
        cell.setAttribute("aria-label", `${spec.name} (${noteInfo.note}, ${chargeInfo.label} charge)`);
        cell.innerHTML = `
          <span class="charge-badge" title="${chargeInfo.label} Charge">${chargeInfo.icon}</span>
          <span style="font-size: 1.85rem; filter: drop-shadow(0 0 8px ${spec.color})">${spec.glyph}</span>
          <span class="cell-note">${noteInfo.note}</span>
        `;
      } else {
        cell.setAttribute("aria-label", "Empty bell-jar");
        cell.innerHTML = `<span class="empty-dot"></span>`;
      }

      cell.addEventListener("click", () => handleCellClick(idx));
      elGrid.appendChild(cell);
    });
  }

  function ringCell(idx, fromMotif = false) {
    const specId = state.grid[idx];
    if (!specId) return;
    const spec = getSpecimen(specId);
    const noteInfo = audio.playBell(spec.degree);

    const cellEl = elGrid.children[idx];
    if (cellEl) {
      cellEl.classList.remove("ringing");
      void cellEl.offsetWidth;
      cellEl.classList.add("ringing");
      setTimeout(() => cellEl.classList.remove("ringing"), 380);
    }

    spawnRipple(idx, spec.color, noteInfo.note);
    elLastNote.textContent = `♪ ${noteInfo.note} (${spec.name})`;
    updateContamination(-1.5);

    if (!fromMotif && state.mode === "commissions" && !state.isPlayingMotif) {
      checkCommissionInput(spec.degree);
    }
  }

  function handleCellClick(idx) {
    moveKeeperToCell(idx);
    const current = state.grid[idx];

    if (state.tool === "connect") {
      if (!current) {
        setStatus("Select a planted node to connect.");
        return;
      }
      if (state.connectSourceIdx === null) {
        state.connectSourceIdx = idx;
        renderGrid();
        setStatus("Select a second planted node to toggle a connecting rail.");
        return;
      }
      if (state.connectSourceIdx === idx) {
        state.connectSourceIdx = null;
        renderGrid();
        setStatus("Connection cancelled.");
        return;
      }
      const a = Math.min(state.connectSourceIdx, idx);
      const b = Math.max(state.connectSourceIdx, idx);
      const existing = state.connections.findIndex(([x, y]) => x === a && y === b);
      if (existing !== -1) {
        state.connections.splice(existing, 1);
        audio.playSfx("connect");
        setStatus("Removed connecting rail.");
      } else {
        state.connections.push([a, b]);
        audio.playSfx("connect");
        setStatus("Connected nodes with a resonant rail!");
      }
      state.connectSourceIdx = null;
      saveProgress();
      renderGrid();
      return;
    }

    if (state.tool === "prune") {
      if (current) {
        state.grid[idx] = null;
        state.connections = state.connections.filter(([a, b]) => a !== idx && b !== idx);
        saveProgress();
        renderGrid();
        setStatus("Pruned bell-jar.");
      }
      return;
    }

    if (current) {
      ringCell(idx);
    } else if (state.selectedSpecimenId && state.unlockedIds.has(state.selectedSpecimenId)) {
      const spec = getSpecimen(state.selectedSpecimenId);
      const row = Math.floor(idx / 4);
      const col = idx % 4;

      // Prevent matching charges on the same rail (row or column)
      const conflictIdx = state.grid.findIndex((otherId, otherIdx) => {
        if (!otherId) return false;
        const otherRow = Math.floor(otherIdx / 4);
        const otherCol = otherIdx % 4;
        if (otherRow !== row && otherCol !== col) return false;
        const otherSpec = getSpecimen(otherId);
        return otherSpec && otherSpec.charge === spec.charge;
      });

      if (conflictIdx !== -1) {
        const chargeInfo = window.CHARGES[spec.charge];
        const cellEl = elGrid.children[idx];
        if (cellEl) {
          cellEl.classList.remove("blocked");
          void cellEl.offsetWidth;
          cellEl.classList.add("blocked");
          setTimeout(() => cellEl.classList.remove("blocked"), 380);
        }
        setStatus(`Blocked: a ${chargeInfo.label} (${chargeInfo.icon}) node is already on this rail!`);
        audio.playSfx("error");
        return;
      }

      state.grid[idx] = state.selectedSpecimenId;
      audio.playSfx("plant");
      saveProgress();
      renderGrid();
      ringCell(idx);
      setStatus(`Planted ${spec.name} (${window.CHARGES[spec.charge].label} charge).`);
    }
  }

  function updateInfoPanel() {
    const comm = commissions[state.commissionIndex];
    if (elInfoLevel) {
      elInfoLevel.textContent = `${state.commissionIndex + 1} / ${commissions.length}`;
    }
    if (elInfoProgress && comm) {
      elInfoProgress.textContent = `${state.playerSequence.length} / ${comm.sequence.length} notes`;
    }
  }

  // Commission Logic
  function renderCommissionBanner() {
    updateInfoPanel();
    if (state.mode !== "commissions") {
      elBanner.classList.add("hidden");
      return;
    }
    elBanner.classList.remove("hidden");
    const comm = commissions[state.commissionIndex];
    elCommTag.textContent = comm.tag;
    elCommTitle.textContent = comm.title;
    elCommDesc.textContent = comm.desc;
  }

  function playCommissionMotif() {
    if (state.isPlayingMotif) return;
    const comm = commissions[state.commissionIndex];
    state.isPlayingMotif = true;
    state.playerSequence = [];
    setStatus("Listening to the conservatory motif...");

    comm.sequence.forEach((degree, i) => {
      setTimeout(() => {
        const noteInfo = audio.playBell(degree, 1.8, 0.2);
        elLastNote.textContent = `♪ ${noteInfo.note}`;
        if (i === comm.sequence.length - 1) {
          setTimeout(() => {
            state.isPlayingMotif = false;
            setStatus("Your turn: ring the matching bells in order!");
          }, 500);
        }
      }, i * 620);
    });
  }

  function checkCommissionInput(degree) {
    const comm = commissions[state.commissionIndex];
    const expected = comm.sequence[state.playerSequence.length];

    if (degree === expected) {
      state.playerSequence.push(degree);
      updateInfoPanel();
      if (state.playerSequence.length === comm.sequence.length) {
        if (comm.targetContamination !== undefined && state.contamination > comm.targetContamination) {
          setStatus(`Motif matched! Purify Spores to ≤ ${comm.targetContamination}% (ring bells or play a chord) to finish!`);
          return;
        }
        // Commission Complete!
        const unlockedSpec = getSpecimen(comm.unlocks);
        const newlyUnlocked = unlockedSpec && !state.unlockedIds.has(unlockedSpec.id);
        if (unlockedSpec) {
          state.unlockedIds.add(unlockedSpec.id);
        }

        const isFinalLevel = state.commissionIndex === commissions.length - 1;
        if (!isFinalLevel) {
          state.commissionIndex++;
        }
        state.playerSequence = [];
        saveProgress();
        renderFolio();
        renderCommissionBanner();

        if (newlyUnlocked) {
          setStatus(`✨ Commission complete! Unlocked ${unlockedSpec.name} (${unlockedSpec.latin}).`);
        } else {
          setStatus("✨ Commission complete! The conservatory resonates in harmony.");
        }

        if (isFinalLevel && elOutcomeDialog) {
          audio.playSfx("unlock");
          elOutcomeTitle.textContent = "🏆 Conservatory Mastered!";
          elOutcomeDesc.textContent = "You completed all commissions and unlocked the rare Glass Rose!";
          elOutcomeDialog.showModal();
        } else if (elLevelCompleteDialog) {
          elLcTitle.textContent = `✨ ${comm.tag} Complete!`;
          elLcDesc.textContent = `You mastered "${comm.title}".`;
          if (unlockedSpec) {
            const noteInfo = audio.getNoteInfo(unlockedSpec.degree);
            elLcUnlock.innerHTML = `
              <div style="font-size: 1.6rem">${unlockedSpec.glyph}</div>
              <h4>Unlocked: ${unlockedSpec.name}</h4>
              <div class="latin">${unlockedSpec.latin} • ${noteInfo.note}</div>
              <p>${unlockedSpec.lore}</p>
            `;
          }
          elLevelCompleteDialog.showModal();
        }
      } else {
        setStatus(`Harmony ${state.playerSequence.length} / ${comm.sequence.length} matched...`);
      }
    } else {
      state.playerSequence = [];
      updateInfoPanel();
      updateContamination(8);
      setStatus("A discordant note — listen to the motif again or retry from the first bell.");
    }
  }

  // Wind Breeze Auto-Arpeggiator
  function toggleBreeze() {
    state.breezeActive = !state.breezeActive;
    btnBreeze.classList.toggle("active", state.breezeActive);

    if (state.breezeActive) {
      setStatus("Wind Breeze active — gentle air sweeps across your planted bells.");
      state.breezeTimer = setInterval(() => {
        const plantedIndices = state.grid
          .map((val, idx) => (val ? idx : -1))
          .filter((idx) => idx !== -1);
        if (plantedIndices.length === 0) return;
        const targetIdx = plantedIndices[state.breezeCursor % plantedIndices.length];
        state.breezeCursor++;
        ringCell(targetIdx, true);
      }, 650);
    } else {
      clearInterval(state.breezeTimer);
      state.breezeTimer = null;
      setStatus("Wind Breeze paused.");
    }
  }

  function updateToolButtons() {
    btnToolPlay.classList.toggle("active", state.tool === "play");
    btnToolConnect.classList.toggle("active", state.tool === "connect");
    btnToolPrune.classList.toggle("active", state.tool === "prune");
  }

  function renderAlmanac() {
    elAlmanacGrid.innerHTML = "";
    specimens.forEach((spec) => {
      const unlocked = state.unlockedIds.has(spec.id);
      const card = document.createElement("div");
      card.className = "almanac-card";
      if (!unlocked) card.classList.add("locked");
      const noteInfo = audio.getNoteInfo(spec.degree);
      card.innerHTML = `
        <div style="font-size: 1.5rem">${unlocked ? spec.glyph : "🔒"}</div>
        <h4>${unlocked ? spec.name : "Undiscovered Specimen"}</h4>
        <div class="latin">${unlocked ? `${spec.latin} • ${noteInfo.note}` : "Complete more commissions"}</div>
        <p>${unlocked ? spec.lore : "This botanical bell has not yet been cataloged."}</p>
      `;
      elAlmanacGrid.appendChild(card);
    });
  }

  // Event Listeners
  btnModeComm.addEventListener("click", () => {
    state.mode = "commissions";
    state.playerSequence = [];
    btnModeComm.classList.add("active");
    btnModeZen.classList.remove("active");
    renderCommissionBanner();
    setStatus("Commission Mode: listen to motifs and unlock new specimens.");
  });

  btnModeZen.addEventListener("click", () => {
    state.mode = "zen";
    btnModeZen.classList.add("active");
    btnModeComm.classList.remove("active");
    renderCommissionBanner();
    setStatus("Zen Garden: arrange specimens freely and compose with Wind Breeze.");
  });

  btnListen.addEventListener("click", playCommissionMotif);

  btnPlayChord.addEventListener("click", () => {
    // Collect all nodes connected by rails (or all planted nodes if none connected)
    const connectedSet = new Set();
    state.connections.forEach(([a, b]) => {
      if (state.grid[a] && state.grid[b]) {
        connectedSet.add(a);
        connectedSet.add(b);
      }
    });

    const targetIndices =
      connectedSet.size > 0
        ? Array.from(connectedSet)
        : state.grid.map((v, i) => (v ? i : -1)).filter((i) => i !== -1);

    if (targetIndices.length === 0) {
      setStatus("Plant some flower nodes first to play a chord.");
      return;
    }

    const degrees = targetIndices.map((idx) => getSpecimen(state.grid[idx]).degree);
    const uniqueDegrees = Array.from(new Set(degrees));
    const notes = audio.playChord(degrees);

    targetIndices.forEach((idx, i) => {
      setTimeout(() => {
        const spec = getSpecimen(state.grid[idx]);
        const noteInfo = audio.getNoteInfo(spec.degree);
        spawnRipple(idx, spec.color, noteInfo.note);
      }, i * 45);
    });

    const noteNames = notes.map((n) => n.note).join(" + ");
    elLastNote.textContent = `♪ ${noteNames}`;

    if (uniqueDegrees.length >= 3) {
      // Celebratory harmonic chord chime & unlock Greenhouse Gate
      setTimeout(() => audio.playBell(uniqueDegrees[0] + 5, 1.4, 0.14), 260);
      if (elGate && !elGate.classList.contains("open")) {
        elGate.classList.add("open");
        elGateIcon.textContent = "🔓";
        elGateLabel.textContent = "Sanctum Gate Unlocked — Conservatory in Full Resonance!";
        audio.playSfx("unlock");
      }
      setStatus(`✨ Harmonic Chord Resonated: ${noteNames} — Gate Unlocked!`);
      updateContamination(-12);
    } else {
      setStatus(`Played ${noteNames}. Connect 3+ different notes to form a full harmonic chord!`);
    }
  });

  btnClearGrid.addEventListener("click", () => {
    state.grid.fill(null);
    state.connections = [];
    state.connectSourceIdx = null;
    state.playerSequence = [];
    updateInfoPanel();
    saveProgress();
    renderGrid();
    setStatus("Cleared the conservatory grid.");
  });

  if (btnRestartLevel) {
    btnRestartLevel.addEventListener("click", () => {
      state.playerSequence = [];
      state.connectSourceIdx = null;
      state.contamination = 24;
      updateContamination(0);
      if (state.commissionIndex === 1) {
        seedLevel2Grid();
      } else {
        state.grid = Array(GRID_SIZE).fill(null);
        seedStarterGrid();
        saveProgress();
        renderGrid();
      }
      updateInfoPanel();
      setStatus(`Restarted Level ${state.commissionIndex + 1}.`);
    });
  }

  btnBreeze.addEventListener("click", toggleBreeze);

  function syncAudioUI() {
    btnMute.textContent = audio.muted ? "🔇" : "🔊";
    btnSettingsMute.textContent = audio.muted ? "🔇 Muted" : "🔊 Enabled";
    selectScale.value = audio.scale;
    selectSettingsScale.value = audio.scale;
  }

  btnMute.addEventListener("click", () => {
    audio.toggleMute();
    syncAudioUI();
  });

  btnSettingsMute.addEventListener("click", () => {
    audio.toggleMute();
    syncAudioUI();
  });

  selectScale.addEventListener("change", (e) => {
    audio.setScale(e.target.value);
    syncAudioUI();
    renderFolio();
    renderGrid();
    setStatus(`Tuned conservatory to ${e.target.options[e.target.selectedIndex].text}.`);
  });

  selectSettingsScale.addEventListener("change", (e) => {
    audio.setScale(e.target.value);
    syncAudioUI();
    renderFolio();
    renderGrid();
  });

  // Main Menu & Modal Listeners
  btnMenuPlay.addEventListener("click", () => {
    audio.ensureContext();
    audio.startAmbientMusic();
    elMainMenu.classList.add("hidden");
    elGameShell.classList.remove("hidden");
    resizeCanvas();
  });

  btnBackMenu.addEventListener("click", () => {
    elGameShell.classList.add("hidden");
    elMainMenu.classList.remove("hidden");
  });

  btnMenuSettings.addEventListener("click", () => {
    syncAudioUI();
    elSettingsDialog.showModal();
  });

  btnCloseSettings.addEventListener("click", () => {
    elSettingsDialog.close();
  });

  btnMenuInstructions.addEventListener("click", () => {
    elInstructionsDialog.showModal();
  });

  btnCloseInstructions.addEventListener("click", () => {
    elInstructionsDialog.close();
  });

  if (btnOutcomeAgain && btnOutcomeHome) {
    const resetForPlayAgain = () => {
      state.playerSequence = [];
      state.connectSourceIdx = null;
      state.contamination = 24;
      updateContamination(0);
      if (state.commissionIndex === commissions.length - 1) {
        state.commissionIndex = 0;
      }
      state.grid = Array(GRID_SIZE).fill(null);
      seedStarterGrid();
      saveProgress();
      renderFolio();
      renderGrid();
      renderCommissionBanner();
      updateInfoPanel();
      elOutcomeDialog.close();
    };

    btnOutcomeAgain.addEventListener("click", () => {
      resetForPlayAgain();
      setStatus("Conservatory reset — ready to play again!");
    });

    btnOutcomeHome.addEventListener("click", () => {
      resetForPlayAgain();
      elGameShell.classList.add("hidden");
      elMainMenu.classList.remove("hidden");
    });
  }

  if (btnCloseLc) {
    btnCloseLc.addEventListener("click", () => elLevelCompleteDialog.close());
    btnStayLevel.addEventListener("click", () => elLevelCompleteDialog.close());
    btnNextLevel.addEventListener("click", () => {
      elLevelCompleteDialog.close();
      if (state.commissionIndex === 1) {
        seedLevel2Grid();
      }
      playCommissionMotif();
    });
  }

  btnResetSave.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state.unlockedIds = new Set(["moonbell", "snowdrop", "lavender", "foxglove"]);
    state.commissionIndex = 0;
    state.playerSequence = [];
    state.grid = Array(GRID_SIZE).fill(null);
    seedStarterGrid();
    renderFolio();
    renderGrid();
    renderCommissionBanner();
    if (elGate) {
      elGate.classList.remove("open");
      elGateIcon.textContent = "🔒";
      elGateLabel.textContent = "Sanctum Gate Locked — Play a 3-note Harmonic Chord to unlock";
    }
    setStatus("Save data reset to starter conservatory.");
    elSettingsDialog.close();
  });

  btnToolPlay.addEventListener("click", () => {
    state.tool = "play";
    state.connectSourceIdx = null;
    updateToolButtons();
    renderGrid();
    setStatus("Ring / Plant tool active.");
  });

  btnToolConnect.addEventListener("click", () => {
    state.tool = "connect";
    state.connectSourceIdx = null;
    updateToolButtons();
    renderGrid();
    setStatus("Connect tool active: click two planted nodes to add or remove a rail.");
  });

  btnToolPrune.addEventListener("click", () => {
    state.tool = "prune";
    state.connectSourceIdx = null;
    updateToolButtons();
    renderGrid();
    setStatus("Prune tool active: click a planted bell-jar to remove it.");
  });

  btnAlmanac.addEventListener("click", () => {
    renderAlmanac();
    elAlmanacDialog.showModal();
  });

  btnCloseAlmanac.addEventListener("click", () => {
    elAlmanacDialog.close();
  });

  window.addEventListener("resize", resizeCanvas);

  // Keyboard controls for playable character (WASD / Arrows + Space/Enter to interact)
  window.addEventListener("keydown", (e) => {
    if (elGameShell.classList.contains("hidden")) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }
    keeper.keys.add(e.key);

    if (e.key === " " || e.key === "Enter") {
      // Find nearest bell-jar to the character
      const canvasRect = elCanvas.getBoundingClientRect();
      let bestIdx = 0;
      let bestDist = Infinity;
      Array.from(elGrid.children).forEach((cellEl, idx) => {
        const rect = cellEl.getBoundingClientRect();
        const cx = rect.left - canvasRect.left + rect.width / 2;
        const cy = rect.top - canvasRect.top + rect.height / 2;
        const d = Math.hypot(cx - keeper.x, cy - keeper.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      handleCellClick(bestIdx);
    }
  });

  window.addEventListener("keyup", (e) => {
    keeper.keys.delete(e.key);
  });

  // Spore challenge: slowly raises contamination during sporeChallenge levels
  setInterval(() => {
    if (elGameShell.classList.contains("hidden")) return;
    const comm = commissions[state.commissionIndex];
    if (comm && comm.sporeChallenge && state.mode === "commissions") {
      updateContamination(2);
    }
  }, 3000);

  // Init
  loadSave();
  seedStarterGrid();
  renderFolio();
  renderGrid();
  renderCommissionBanner();
  resizeCanvas();
  animateFX();
})();
