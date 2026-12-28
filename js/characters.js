window.TP = window.TP || {};

(function (TP) {
  function drawParticles(ctx, state) {
    state.particles.forEach((pt) => {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.tint === 'amber'
        ? `rgba(253,226,158,${a * 0.9})`
        : `rgba(237,228,208,${a * 0.72})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawScarf(ctx, scarf) {
    ctx.save();
    ctx.strokeStyle = TP.PALETTE.vermilion;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    scarf.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  }

  function drawSampanAndCast(ctx, state) {
    const b = state.boat;
    const oilRatio = TP.clamp(b.oil / 100, 0, 1);
    const flicker = 0.92 + 0.08 * Math.sin(state.time * 13) + 0.04 * Math.cos(state.time * 7.3);

    // Draw trailing vermilion scarf in world space behind A-Koi
    drawScarf(ctx, b.scarf);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    // Lantern ambient pool on dark harbour water around bow
    const lr = (76 + oilRatio * 108) * flicker;
    const lx = 28, ly = 0;
    const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
    lg.addColorStop(0, `rgba(253,226,158,${0.46 * Math.max(0.18, oilRatio)})`);
    lg.addColorStop(0.42, `rgba(242,169,59,${0.18 * Math.max(0.14, oilRatio)})`);
    lg.addColorStop(1, 'rgba(242,169,59,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();

    // Soft keel shadow on water
    ctx.fillStyle = 'rgba(8, 17, 25, 0.44)';
    ctx.beginPath();
    ctx.ellipse(-1, 4, 29, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated rowing oar synchronized to rowPhase
    const stroke = Math.sin(b.rowPhase);
    const sweep = Math.cos(b.rowPhase) * 0.42;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(-8, side * 9.5);
      ctx.rotate(side * (0.48 + sweep));
      ctx.strokeStyle = '#c8ae86';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4 - stroke * 3, side * 19); ctx.stroke();
      ctx.fillStyle = '#b4956a';
      ctx.beginPath(); ctx.ellipse(-5 - stroke * 3, side * 21, 5.2, 2.2, side * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Cedar sampan curved hull (top-down 3/4 craft)
    ctx.fillStyle = TP.PALETTE.cedarDark;
    ctx.beginPath();
    ctx.moveTo(-27, 0);
    ctx.quadraticCurveTo(-15, -13, 18, -10);
    ctx.quadraticCurveTo(30, -4, 34, 0);
    ctx.quadraticCurveTo(30, 4, 18, 10);
    ctx.quadraticCurveTo(-15, 13, -27, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = TP.PALETTE.cedar;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-12, -9.5, 15, -7.2);
    ctx.quadraticCurveTo(25, -2.5, 28, 0);
    ctx.quadraticCurveTo(25, 2.5, 15, 7.2);
    ctx.quadraticCurveTo(-12, 9.5, -22, 0);
    ctx.closePath();
    ctx.fill();

    // Fine vermilion waterline trim stripe
    ctx.strokeStyle = 'rgba(217, 75, 48, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, -7.2);
    ctx.quadraticCurveTo(6, -10.5, 28, -2.2);
    ctx.stroke();

    // Arched woven bamboo canopy shelter
    ctx.fillStyle = TP.PALETTE.canopy;
    ctx.strokeStyle = '#6f614d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-5, -8.5, 18, 17, 4);
    ctx.fill();
    ctx.stroke();
    for (let x = -1; x <= 10; x += 5) {
      ctx.beginPath(); ctx.moveTo(x, -8.5); ctx.lineTo(x, 8.5); ctx.stroke();
    }
    // Small mail satchel with vermilion wax dot
    ctx.fillStyle = TP.PALETTE.washi;
    ctx.fillRect(14, -4, 7, 5);
    ctx.fillStyle = TP.PALETTE.vermilion;
    ctx.beginPath(); ctx.arc(17.5, -1.5, 1.3, 0, Math.PI * 2); ctx.fill();

    // ---------- A-KOI (Apprentice Rower in woven bamboo douli hat) ----------
    ctx.save();
    ctx.translate(-11, 0);
    ctx.rotate(stroke * 0.08);
    // Oiled ivory rain cloak shoulders
    ctx.fillStyle = TP.PALETTE.washi;
    ctx.strokeStyle = '#1b2c3b';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(0, 0, 7.2, 8.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Conical bamboo hat with radial ribs & dusk highlight
    ctx.fillStyle = '#c8af84';
    ctx.beginPath(); ctx.arc(0, 0, 9.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7e6642';
    ctx.lineWidth = 0.85;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 9.4, Math.sin(ang) * 9.4); ctx.stroke();
    }
    ctx.strokeStyle = '#f6ead0';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 9.3, -1.2, 0.9); ctx.stroke();
    ctx.fillStyle = '#6f5938';
    ctx.beginPath(); ctx.arc(0, 0, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ---------- MŌ (Grumpy One-Eared Harbour Cat on the prow) ----------
    ctx.save();
    ctx.translate(21, -0.5);
    // Tail: calm lazy S-wave vs upright bristled alert curve
    const tailWag = Math.sin(state.time * (3.2 + b.catAlert * 6)) * (0.4 + b.catAlert * 0.2);
    ctx.strokeStyle = TP.PALETTE.catGinger;
    ctx.lineWidth = b.catAlert > 0.45 ? 3.2 : 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-8, tailWag * 8 - b.catAlert * 4, -10, tailWag * 12);
    ctx.stroke();

    // Plump calico body
    ctx.fillStyle = TP.PALETTE.catCream;
    ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TP.PALETTE.catGinger;
    ctx.beginPath(); ctx.ellipse(-1, -1.5, 3, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();

    // Rotating head — organic living compass pointing toward nearest undelivered pier!
    ctx.save();
    ctx.rotate(b.catLookAngle);
    ctx.fillStyle = TP.PALETTE.catCream;
    ctx.beginPath(); ctx.arc(2.2, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    // Intact ginger left ear + notched right ear
    ctx.fillStyle = TP.PALETTE.catGinger;
    ctx.beginPath(); ctx.moveTo(0.8, -3.5); ctx.lineTo(-1.2, -5.8); ctx.lineTo(2.8, -3.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = TP.PALETTE.catCream;
    ctx.beginPath(); ctx.moveTo(0.8, 3.5); ctx.lineTo(-0.8, 5.2); ctx.lineTo(2.2, 3.9); ctx.closePath(); ctx.fill();
    // Blinking eyes
    if (b.blinkTimer > 0) {
      ctx.fillStyle = '#1b2c3b';
      ctx.fillRect(4.2, -2, 1.3, 1.1);
      ctx.fillRect(4.2, 0.9, 1.3, 1.1);
    }
    ctx.restore();

    // Tiny vermilion collar & brass bell glint
    ctx.strokeStyle = TP.PALETTE.vermilion;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(1.2, 0, 3.5, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = TP.PALETTE.amber;
    ctx.beginPath(); ctx.arc(4.8, 0, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Swinging brass bow lantern on bamboo pole
    ctx.save();
    ctx.translate(29, 0);
    ctx.rotate(b.lanternAngle);
    ctx.strokeStyle = '#c4ab82';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(5, 0); ctx.stroke();
    ctx.fillStyle = oilRatio > 0.08 ? `rgba(253,226,158,${0.85 * flicker})` : '#5c5244';
    ctx.beginPath(); ctx.arc(6.5, 0, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2b20';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  TP.drawParticles = drawParticles;
  TP.drawSampanAndCast = drawSampanAndCast;
})(window.TP);
