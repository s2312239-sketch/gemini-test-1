window.TP = window.TP || {};

(function (TP) {
  let grainCanvas = null;
  let washCanvas = null;

  function buildTextures() {
    // Seamless cotton washi grain overlay baked once offline
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 256;
    grainCanvas.height = 256;
    const g = grainCanvas.getContext('2d');
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 216 + (Math.random() - 0.5) * 34;
      img.data[i] = n;
      img.data[i + 1] = n - 6;
      img.data[i + 2] = n - 18;
      img.data[i + 3] = 10 + Math.random() * 14;
    }
    g.putImageData(img, 0, 0);
    g.lineWidth = 0.8;
    for (let i = 0; i < 65; i++) {
      g.strokeStyle = i % 3 ? 'rgba(237,228,208,0.06)' : 'rgba(18,34,48,0.06)';
      const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * Math.PI * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10 + 3, x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      g.stroke();
    }

    // Subtle woodblock wave line tile
    washCanvas = document.createElement('canvas');
    washCanvas.width = 220;
    washCanvas.height = 140;
    const w = washCanvas.getContext('2d');
    w.strokeStyle = 'rgba(237, 228, 208, 0.055)';
    w.lineWidth = 1.1;
    for (let y = 14; y < 140; y += 26) {
      w.beginPath();
      for (let x = 0; x <= 220; x += 14) {
        const wy = y + Math.sin((x / 220) * Math.PI * 2 + y * 0.1) * 3.5;
        if (x === 0) w.moveTo(x, wy); else w.lineTo(x, wy);
      }
      w.stroke();
    }
  }

  function getDuskColors(deliveredCount) {
    const p = deliveredCount / TP.PIERS.length;
    const phases = TP.DUSK_PHASES;
    const scaled = p * (phases.length - 1);
    const i = Math.min(phases.length - 2, Math.floor(scaled));
    const f = scaled - i;
    return {
      water: TP.lerpHex(phases[i].water, phases[i + 1].water, f),
      waterDeep: TP.lerpHex(phases[i].waterDeep, phases[i + 1].waterDeep, f),
      mist: TP.lerpHex(phases[i].mist, phases[i + 1].mist, f),
      rock: TP.lerpHex(phases[i].rock, phases[i + 1].rock, f),
      edge: TP.lerpHex(phases[i].edge, phases[i + 1].edge, f)
    };
  }

  // Painted dusk coastal horizon rendered for the live title view
  function drawTitleBackdrop(ctx, w, h, t) {
    const hy = h * 0.59;
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#122332');
    sky.addColorStop(0.62, '#2d495b');
    sky.addColorStop(1, '#d6cab4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy + 2);

    const mx = w * 0.72, my = h * 0.24;
    const mh = ctx.createRadialGradient(mx, my, 18, mx, my, Math.min(w, h) * 0.28);
    mh.addColorStop(0, 'rgba(242,234,214,0.34)');
    mh.addColorStop(1, 'rgba(242,234,214,0)');
    ctx.fillStyle = mh;
    ctx.beginPath(); ctx.arc(mx, my, Math.min(w, h) * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2ead6';
    ctx.beginPath(); ctx.arc(mx, my, Math.min(w, h) * 0.042, 0, Math.PI * 2); ctx.fill();

    // Distant shin-hanga mountain layers
    const drawRidge = (base, amp, freq, seed, col, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, hy + 2);
      for (let x = 0; x <= w; x += 22) {
        const xn = x / w;
        const env = 0.25 + 0.85 * Math.exp(-Math.pow((xn - seed) / 0.24, 2)) + 0.45 * Math.exp(-Math.pow((xn - (1 - seed * 0.7)) / 0.2, 2));
        const y = base - Math.max(0, (Math.sin(xn * freq + seed * 9) * 0.5 + 0.6 + Math.cos(xn * freq * 2.1 - seed * 5) * 0.28) * amp * env);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, hy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawRidge(hy, h * 0.14, 7.2, 0.72, '#5e737a', 0.82);
    drawRidge(hy + 4, h * 0.13, 8.8, 0.16, '#354d5b', 0.92);
    drawRidge(hy + 6, h * 0.15, 10.4, 0.91, '#1d3140', 1);

    // Distant village lantern flecks along right ridge
    for (let i = 0; i < 16; i++) {
      const lx = w * (0.64 + (i * 0.022));
      const ly = hy - 8 - ((i * 19) % 44);
      const pulse = 0.65 + 0.35 * Math.sin(t * 2 + i * 1.4);
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12);
      g.addColorStop(0, `rgba(250,214,128,${0.85 * pulse})`);
      g.addColorStop(1, 'rgba(242,169,59,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 12, 0, Math.PI * 2); ctx.fill();
    }

    // Water plane with broken shimmering moon reflection strokes
    const wat = ctx.createLinearGradient(0, hy, 0, h);
    wat.addColorStop(0, '#6a8086');
    wat.addColorStop(0.28, '#284050');
    wat.addColorStop(1, '#0e1c29');
    ctx.fillStyle = wat;
    ctx.fillRect(0, hy, w, h - hy);

    for (let row = 0; row < 40; row++) {
      const yn = row / 40;
      const y = hy + 6 + yn * (h - hy - 14);
      const spread = 16 + yn * 86;
      const drift = Math.sin(t * 0.9 + row * 0.7) * (6 + yn * 12);
      ctx.fillStyle = `rgba(238,228,200,${(1 - yn * 0.62) * 0.28})`;
      ctx.fillRect(mx + drift - spread * 0.5, y, spread * (0.35 + ((row * 37) % 10) * 0.05), 1.6);
    }

    // Subtle paper grain over title
    if (grainCanvas) {
      const pat = ctx.createPattern(grainCanvas, 'repeat');
      if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); }
    }
  }

  function drawIsland(ctx, isl, colors, lit, t) {
    // Pale wet shoreline foam ring
    ctx.save();
    ctx.strokeStyle = 'rgba(237, 228, 208, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    isl.poly.forEach((p, idx) => {
      const ex = isl.x + (p.x - isl.x) * (1.07 + 0.015 * Math.sin(t * 1.4 + isl.seed + idx));
      const ey = isl.y + (p.y - isl.y) * (1.07 + 0.015 * Math.sin(t * 1.4 + isl.seed + idx));
      if (idx === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
    });
    ctx.closePath();
    ctx.stroke();

    // Granite landmass silhouette + slight sunlit bevel
    ctx.fillStyle = colors.rock;
    ctx.beginPath();
    isl.poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.35;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner ridge plateau contour for woodblock elevation feel
    ctx.fillStyle = 'rgba(15, 29, 41, 0.34)';
    ctx.beginPath();
    isl.poly.forEach((p, idx) => {
      const ix = isl.x + (p.x - isl.x) * 0.68 - 6;
      const iy = isl.y + (p.y - isl.y) * 0.68 - 10;
      if (idx === 0) ctx.moveTo(ix, iy); else ctx.lineTo(ix, iy);
    });
    ctx.closePath();
    ctx.fill();

    // Stilt / hillside cottages whose windows glow permanently amber once delivered!
    isl.houses.forEach((h, i) => {
      const hx = isl.x + h.dx, hy = isl.y + h.dy;
      ctx.fillStyle = '#182836';
      ctx.fillRect(hx - 14, hy - 8, 28, 17);
      ctx.fillStyle = '#2d4152';
      ctx.beginPath();
      ctx.moveTo(hx - 18, hy - 7);
      ctx.lineTo(hx, hy - 18);
      ctx.lineTo(hx + 18, hy - 7);
      ctx.closePath();
      ctx.fill();

      const flick = lit ? (0.85 + 0.15 * Math.sin(t * 2.6 + i * 2.1)) : 0.25;
      if (lit) {
        const g = ctx.createRadialGradient(hx, hy, 2, hx, hy, 34);
        g.addColorStop(0, `rgba(242,169,59,${0.44 * flick})`);
        g.addColorStop(1, 'rgba(242,169,59,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(hx, hy, 34, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = lit ? `rgba(253,226,158,${flick})` : 'rgba(143,167,168,0.22)';
      ctx.fillRect(hx - 7, hy - 3, 5, 5);
      ctx.fillRect(hx + 2, hy - 3, 5, 5);
    });

    // Lighthouse tower perched on Stone Gull Rock
    if (isl.id === TP.LIGHTHOUSE.islandId) {
      const lx = TP.LIGHTHOUSE.x, ly = TP.LIGHTHOUSE.y;
      ctx.fillStyle = '#ede4d0';
      ctx.beginPath();
      ctx.moveTo(lx - 11, ly + 10); ctx.lineTo(lx + 11, ly + 10);
      ctx.lineTo(lx + 7, ly - 32); ctx.lineTo(lx - 7, ly - 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d94b30';
      ctx.fillRect(lx - 9, ly - 15, 18, 9);
      ctx.fillStyle = '#1b2c3b';
      ctx.beginPath(); ctx.moveTo(lx - 9, ly - 32); ctx.lineTo(lx, ly - 44); ctx.lineTo(lx + 9, ly - 32); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawWorld(ctx, state, cam, w, h) {
    if (!grainCanvas) buildTextures();
    const colors = getDuskColors(state.delivered.size);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, colors.water);
    bg.addColorStop(1, colors.waterDeep);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5 - cam.x, h * 0.5 - cam.y);

    // Subtle drifting woodblock water texture
    const pat = ctx.createPattern(washCanvas, 'repeat');
    if (pat) {
      ctx.save();
      ctx.translate(Math.sin(state.time * 0.16) * 28, state.time * 6);
      ctx.fillStyle = pat;
      ctx.fillRect(cam.x - w, cam.y - h, w * 2, h * 2);
      ctx.restore();
    }

    // Calligraphic tidal current ribbons
    TP.CURRENTS.forEach((c, ci) => {
      const mag = Math.hypot(c.vx, c.vy);
      const ang = Math.atan2(c.vy, c.vx);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(ang);
      for (let lane = -2; lane <= 2; lane++) {
        const y = lane * 14;
        const shift = ((state.time * (mag * 0.9) + ci * 40 + lane * 26) % 120) - 60;
        const half = c.len * 0.36;
        ctx.strokeStyle = 'rgba(237, 228, 208, 0.20)';
        ctx.lineWidth = lane === 0 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(-half + shift * 0.5, y);
        ctx.quadraticCurveTo(shift * 0.5, y + Math.sin(state.time * 2 + lane) * 4, half * 0.65 + shift * 0.5, y);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Expanding water ripples
    state.ripples.forEach((rp) => {
      ctx.strokeStyle = `rgba(237,228,208,${Math.max(0, rp.a)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    });

    // Granite reefs with pale animated concentric foam rings
    TP.REEFS.forEach((r, i) => {
      const ring = r.r + 7 + Math.sin(state.time * 2.1 + i) * 3;
      ctx.strokeStyle = 'rgba(237, 228, 208, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, ring, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = colors.rock;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(237,228,208,0.16)';
      ctx.beginPath(); ctx.arc(r.x - r.r * 0.25, r.y - r.r * 0.25, r.r * 0.48, 0, Math.PI * 2); ctx.fill();
    });

    // Islands & lit village cottages
    TP.ISLANDS.forEach((isl) => drawIsland(ctx, isl, colors, Boolean(state.windowLit[isl.id]), state.time));

    // Wooden piers with warm awaiting lantern pillars
    TP.PIERS.forEach((p, i) => {
      const done = state.delivered.has(p.id);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.dockAngle);
      ctx.fillStyle = '#3a2b23';
      ctx.fillRect(-26, -7, 46, 14);
      ctx.strokeStyle = 'rgba(237,228,208,0.28)';
      ctx.lineWidth = 1;
      for (let x = -22; x < 18; x += 7) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x, 7); ctx.stroke(); }
      ctx.restore();

      const pulse = 0.72 + 0.28 * Math.sin(state.time * 2.4 + i);
      const rad = done ? 26 : 56 * (0.9 + 0.1 * pulse);
      const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, rad);
      if (done) {
        glow.addColorStop(0, 'rgba(242,169,59,0.28)');
        glow.addColorStop(1, 'rgba(242,169,59,0)');
      } else {
        glow.addColorStop(0, `rgba(242,169,59,${0.62 * pulse})`);
        glow.addColorStop(0.5, `rgba(242,169,59,${0.2 * pulse})`);
        glow.addColorStop(1, 'rgba(242,169,59,0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();

      if (!done) {
        ctx.strokeStyle = `rgba(242,169,59,${0.48 * pulse})`;
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, 44 + 4 * pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      // Small wax-sealed marker lamp at pier tip
      ctx.fillStyle = done ? '#fde29e' : '#f2a93b';
      ctx.beginPath(); ctx.arc(p.x, p.y, done ? 3.5 : 5, 0, Math.PI * 2); ctx.fill();
      // Subtle pier name engraved in dusk mist
      ctx.fillStyle = done ? 'rgba(237,228,208,0.42)' : 'rgba(237,228,208,0.82)';
      ctx.font = '11px Avenir Next, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.pier.toUpperCase(), p.x, p.y - 26);
    });

    // Red-and-ivory channel buoys
    TP.BUOYS.forEach((b, i) => {
      const bob = Math.sin(state.time * 2.2 + i) * 2.4;
      ctx.fillStyle = '#ede4d0';
      ctx.beginPath(); ctx.arc(b.x, b.y + bob, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d94b30';
      ctx.beginPath(); ctx.arc(b.x, b.y + bob, 3.2, 0, Math.PI * 2); ctx.fill();
    });

    // Swaying marsh reeds
    TP.REEDS.forEach((rc, ri) => {
      for (let j = 0; j < rc.n; j++) {
        const rx = rc.x + Math.cos(j * 2.4) * (12 + (j % 3) * 11);
        const ry = rc.y + Math.sin(j * 1.9) * (10 + (j % 2) * 9);
        const sway = Math.sin(state.time * 1.8 + ri + j * 0.6) * (3 + state.squall * 6);
        ctx.strokeStyle = 'rgba(143, 167, 168, 0.44)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + sway * 0.6, ry - 9, rx + sway, ry - 18);
        ctx.stroke();
      }
    });

    // Floating lantern oil jars
    state.floats.forEach((f) => {
      if (!f.active) return;
      const bob = Math.sin(state.time * 2.6 + f.phase) * 2.2;
      const g = ctx.createRadialGradient(f.x, f.y + bob, 1, f.x, f.y + bob, 22);
      g.addColorStop(0, 'rgba(253,226,158,0.68)');
      g.addColorStop(1, 'rgba(242,169,59,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y + bob, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2a93b';
      ctx.beginPath(); ctx.arc(f.x, f.y + bob, 4.8, 0, Math.PI * 2); ctx.fill();
    });

    ctx.restore();
  }

  function drawAtmosphere(ctx, state, cam, w, h) {
    // Rotating volumetric Stone Gull Lighthouse fog beam
    ctx.save();
    ctx.translate(w * 0.5 - cam.x, h * 0.5 - cam.y);
    const lx = TP.LIGHTHOUSE.x, ly = TP.LIGHTHOUSE.y - 30;
    const beamAng = state.time * 0.34;
    ctx.translate(lx, ly);
    ctx.rotate(beamAng);
    const bg = ctx.createRadialGradient(0, 0, 10, 0, 0, 440);
    bg.addColorStop(0, 'rgba(253,226,158,0.22)');
    bg.addColorStop(1, 'rgba(242,169,59,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 440, -0.17, 0.17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Circling harbour gulls with soft shadow below
    ctx.save();
    ctx.translate(w * 0.5 - cam.x, h * 0.5 - cam.y);
    state.gulls.forEach((g) => {
      const flap = Math.sin(g.wing) * 5;
      ctx.strokeStyle = 'rgba(12,24,35,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(g.x - 8, g.y + 18); ctx.quadraticCurveTo(g.x - 4, g.y + 15, g.x, g.y + 18);
      ctx.quadraticCurveTo(g.x + 4, g.y + 15, g.x + 8, g.y + 18);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(237,228,208,0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(g.x - 9, g.y + flap); ctx.quadraticCurveTo(g.x - 4, g.y - 4, g.x, g.y);
      ctx.quadraticCurveTo(g.x + 4, g.y - 4, g.x + 9, g.y + flap);
      ctx.stroke();
    });
    ctx.restore();

    // Soft coastal rain streaks intensifying during squalls
    const rainCount = Math.floor(24 + state.squall * 95);
    ctx.strokeStyle = `rgba(217, 228, 224, ${0.12 + state.squall * 0.24})`;
    ctx.lineWidth = 1;
    const rx = Math.cos(state.windAngle) * 18;
    const ry = Math.sin(state.windAngle) * 26;
    ctx.beginPath();
    for (let i = 0; i < rainCount; i++) {
      const sx = ((i * 191 + state.time * (160 + state.squall * 190)) % (w + 60)) - 30;
      const sy = ((i * 127 + state.time * (360 + state.squall * 240)) % (h + 60)) - 30;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + rx, sy + Math.max(12, Math.abs(ry)));
    }
    ctx.stroke();

    // Subtle dusk vignette framing + paper cotton grain overlay
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(10,20,30,0)');
    vig.addColorStop(1, `rgba(10,20,30,${0.36 + (1 - state.boat.oil / 100) * 0.28})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (grainCanvas) {
      const pat = ctx.createPattern(grainCanvas, 'repeat');
      if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); }
    }
  }

  TP.WorldRenderer = { drawTitleBackdrop, drawWorld, drawAtmosphere };
})(window.TP);
