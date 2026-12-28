window.TP = window.TP || {};

(function (TP) {
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');

  const ui = {
    title: $('titleOverlay'),
    hud: $('hud'),
    compass: $('compassHud'),
    hint: $('hintBar'),
    delivered: $('deliveredCount'),
    oilFill: $('oilFill'),
    oilPct: $('oilPct'),
    gust: $('gustIndicator'),
    pierBadge: $('pierBadge'),
    needle: $('compassNeedle'),
    compassDot: $('compassDot'),
    compassDist: $('compassDist'),
    toast: $('deliveryToast'),
    toastPortrait: $('toastPortrait'),
    toastName: $('toastName'),
    toastPier: $('toastPier'),
    toastExcerpt: $('toastExcerpt'),
    toastIndex: $('toastIndex'),
    journalModal: $('journalModal'),
    journalList: $('journalList'),
    pauseModal: $('pauseModal'),
    endModal: $('endModal'),
    endTitle: $('endTitle'),
    endSubtitle: $('endSubtitle'),
    endStatDelivered: $('endStatDelivered'),
    endStatTime: $('endStatTime'),
    endStatBest: $('endStatBest'),
    iconTitleSound: $('iconTitleSound'),
    iconHudSound: $('iconHudSound')
  };

  let width = 1280, height = 720, dpr = 1;
  let state = TP.createWorldState();
  const cam = { x: TP.START.x, y: TP.START.y };
  let toastTimer = 0;
  let hintTimer = 0;
  let lastTs = 0;
  let bestSec = null;

  try {
    const saved = localStorage.getItem('tidepost_best_sec');
    if (saved) bestSec = parseFloat(saved);
  } catch (_) {}

  const input = { left: false, right: false, up: false, down: false, surge: false, pointerActive: false, worldTarget: null };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncSoundIcons() {
    const src = TP.Audio.isMuted() ? 'assets/icons/bell-off.svg' : 'assets/icons/bell.svg';
    ui.iconTitleSound.src = src;
    ui.iconHudSound.src = src;
  }

  function renderJournal() {
    ui.journalList.innerHTML = '';
    TP.PIERS.forEach((p) => {
      const done = state.delivered.has(p.id);
      const row = document.createElement('div');
      row.className = 'journal-item' + (done ? '' : ' sealed');
      row.innerHTML = `
        <img src="${p.portrait}" alt="${p.name}" />
        <div>
          <h3>${p.name}${done ? '<span class="seal-dot">DELIVERED</span>' : '<span class="seal-dot">UNOPENED</span>'}</h3>
          <div class="journal-pier">${p.pier.toUpperCase()} &middot; ${p.role}</div>
          <p class="journal-quote">${done ? p.excerpt : 'Reach this glowing pier to break the wax seal.'}</p>
        </div>`;
      ui.journalList.appendChild(row);
    });
  }

  function showToast(pier, count) {
    ui.toastPortrait.src = pier.portrait;
    ui.toastName.textContent = pier.name;
    ui.toastPier.textContent = `${pier.pier.toUpperCase()} · ${pier.role.toUpperCase()}`;
    ui.toastExcerpt.textContent = pier.excerpt;
    ui.toastIndex.textContent = `${count} / 7`;
    ui.toast.classList.remove('hidden');
    toastTimer = 6.2;
  }

  function showEndModal(success) {
    state.mode = success ? 'complete' : 'dark';
    ui.pauseModal.classList.add('hidden');
    ui.toast.classList.add('hidden');
    ui.endStatDelivered.textContent = `${state.delivered.size} / 7`;
    ui.endStatTime.textContent = formatTime(state.voyageTime);
    if (success) {
      if (bestSec === null || state.voyageTime < bestSec) {
        bestSec = state.voyageTime;
        try { localStorage.setItem('tidepost_best_sec', String(bestSec)); } catch (_) {}
      }
      ui.endTitle.textContent = 'Every Window Lit';
      ui.endSubtitle.textContent = 'Across the dark cove, seven quiet homes answer your lantern back.';
      TP.Audio.playComplete();
    } else {
      ui.endTitle.textContent = 'The Wick Grew Low';
      ui.endSubtitle.textContent = `The tide carried A-Koi and Mō gently home. ${state.delivered.size} of 7 windows still shine on the ridge.`;
    }
    ui.endStatBest.textContent = bestSec !== null ? formatTime(bestSec) : '--:--';
    ui.endModal.classList.remove('hidden');
  }

  function startVoyage(freeSail) {
    TP.Audio.unlock();
    TP.Audio.playStamp();
    state = TP.createWorldState();
    state.mode = 'playing';
    state.freeSail = Boolean(freeSail);
    if (freeSail) TP.PIERS.forEach((p) => { state.delivered.add(p.id); state.windowLit[p.islandId] = true; });
    cam.x = state.boat.x;
    cam.y = state.boat.y;
    ui.title.classList.add('hidden');
    ui.endModal.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.journalModal.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.compass.classList.remove('hidden');
    ui.hint.classList.remove('hidden');
    hintTimer = 11;
    ui.delivered.textContent = `${state.delivered.size} / 7`;
  }

  const events = {
    onOar: (strong) => TP.Audio.playOar(strong),
    onBump: (intensity) => TP.Audio.playBump(intensity),
    onOil: () => TP.Audio.playOil(),
    onDeliver: (pier, count) => {
      TP.Audio.playDeliver(count);
      ui.delivered.textContent = `${count} / 7`;
      showToast(pier, count);
      if (count === TP.PIERS.length && !state.freeSail) {
        setTimeout(() => showEndModal(true), 2200);
      }
    },
    onOutOfOil: () => {
      if (state.mode === 'playing') showEndModal(false);
    }
  };

  function updateHUD(nav) {
    const pct = Math.round(state.boat.oil);
    ui.oilFill.style.width = `${pct}%`;
    ui.oilFill.classList.toggle('low', pct < 26);
    ui.oilPct.textContent = `${pct}%`;
    ui.gust.classList.toggle('hidden', state.squall < 0.35);

    if (nav && nav.nearestPier && !state.freeSail) {
      const deg = (Math.atan2(nav.nearestPier.y - state.boat.y, nav.nearestPier.x - state.boat.x) * 180) / Math.PI + 90;
      ui.needle.style.transform = `rotate(${deg}deg)`;
      ui.compassDot.textContent = nav.nearestPier.pier.toUpperCase();
      ui.compassDist.textContent = `${Math.max(0, Math.round(nav.nearestDist * 0.25))} m`;
      const showPier = nav.nearestDist < 190;
      ui.pierBadge.classList.toggle('hidden', !showPier);
      if (showPier) ui.pierBadge.textContent = `${nav.nearestPier.pier} · ${nav.nearestPier.name}`;
    } else {
      ui.compassDot.textContent = 'FREE SAIL';
      ui.compassDist.textContent = 'LIT BAY';
      ui.pierBadge.classList.add('hidden');
    }
  }

  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 0.016;
    lastTs = ts;
    const dt = Math.min(rawDt, 0.05);

    if (state.mode === 'playing' || state.mode === 'title') {
      const nav = TP.stepSimulation(state, input, dt, events);
      TP.Audio.updateAmbient(state.squall, state.boat.slipstream, state.mode === 'playing');
      if (state.mode === 'playing') {
        updateHUD(nav);
        if (toastTimer > 0 && (toastTimer -= dt) <= 0) ui.toast.classList.add('hidden');
        if (hintTimer > 0 && (hintTimer -= dt) <= 0) ui.hint.classList.add('hidden');
      }
    }

    // Smooth camera look-ahead & damped shake
    const leadX = state.boat.vx * 0.26;
    const leadY = state.boat.vy * 0.26;
    cam.x = TP.lerp(cam.x, TP.clamp(state.boat.x + leadX, width * 0.3, TP.WORLD.width - width * 0.3), dt * 4.2);
    cam.y = TP.lerp(cam.y, TP.clamp(state.boat.y + leadY, height * 0.3, TP.WORLD.height - height * 0.3), dt * 4.2);
    const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
    const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;

    if (state.mode === 'title') {
      TP.WorldRenderer.drawTitleBackdrop(ctx, width, height, state.time);
    } else {
      ctx.save();
      ctx.translate(sx, sy);
      TP.WorldRenderer.drawWorld(ctx, state, cam, width, height);
      ctx.save();
      ctx.translate(width * 0.5 - cam.x, height * 0.5 - cam.y);
      TP.drawParticles(ctx, state);
      TP.drawSampanAndCast(ctx, state);
      ctx.restore();
      TP.WorldRenderer.drawAtmosphere(ctx, state, cam, width, height);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  // Keyboard & Pointer Controls
  const keyMap = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'surge', ShiftLeft: 'surge', ShiftRight: 'surge' };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Escape' && state.mode === 'playing') togglePause();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
  });

  const updatePointerTarget = (e) => {
    input.worldTarget = { x: cam.x + (e.clientX - width * 0.5), y: cam.y + (e.clientY - height * 0.5) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    TP.Audio.unlock();
    input.pointerActive = true;
    updatePointerTarget(e);
  });
  window.addEventListener('pointermove', (e) => { if (input.pointerActive) updatePointerTarget(e); });
  window.addEventListener('pointerup', () => { input.pointerActive = false; });

  function togglePause() {
    if (state.mode === 'playing') { state.mode = 'paused'; ui.pauseModal.classList.remove('hidden'); }
    else if (state.mode === 'paused') { state.mode = 'playing'; ui.pauseModal.classList.add('hidden'); }
  }

  // UI Button Wiring
  $('btnStart').addEventListener('click', () => startVoyage(false));
  $('btnEndSail').addEventListener('click', () => startVoyage(false));
  $('btnEndFree').addEventListener('click', () => startVoyage(true));
  $('btnPauseRestart').addEventListener('click', () => startVoyage(false));
  $('btnPause').addEventListener('click', togglePause);
  $('btnResume').addEventListener('click', togglePause);

  const openJournal = () => { TP.Audio.unlock(); renderJournal(); ui.journalModal.classList.remove('hidden'); };
  $('btnTitleJournal').addEventListener('click', openJournal);
  $('btnHudJournal').addEventListener('click', openJournal);
  $('btnCloseJournal').addEventListener('click', () => ui.journalModal.classList.add('hidden'));

  const handleMute = () => { TP.Audio.unlock(); TP.Audio.toggleMute(); syncSoundIcons(); };
  $('btnTitleSound').addEventListener('click', handleMute);
  $('btnHudSound').addEventListener('click', handleMute);

  window.addEventListener('resize', resize);
  resize();
  syncSoundIcons();
  requestAnimationFrame(frame);
})(window.TP);
