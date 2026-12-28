window.TP = window.TP || {};

(function (TP) {
  function createBoat() {
    const scarf = [];
    for (let i = 0; i < 5; i++) scarf.push({ x: TP.START.x - i * 6, y: TP.START.y });
    return {
      x: TP.START.x,
      y: TP.START.y,
      vx: 0,
      vy: 0,
      angle: TP.START.angle,
      angVel: 0,
      oil: 100,
      rowPhase: 0,
      oarCooldown: 0,
      surgeTimer: 0,
      slipstream: 0,
      bumpCooldown: 0,
      lanternAngle: 0,
      lanternVel: 0,
      catAlert: 0,
      catLookAngle: 0,
      blinkTimer: 2.2,
      scarf
    };
  }

  function createWorldState() {
    return {
      mode: 'title',
      time: 0,
      voyageTime: 0,
      freeSail: false,
      hitStop: 0,
      shake: 0,
      squall: 0,
      squallTarget: 0,
      squallTimer: 16,
      windAngle: 2.55,
      boat: createBoat(),
      delivered: new Set(),
      deliveredOrder: [],
      floats: TP.FLOATS.map((f, i) => ({ ...f, active: true, respawn: 0, phase: i * 1.1 })),
      particles: [],
      ripples: [],
      gulls: Array.from({ length: 12 }, (_, i) => ({
        x: 360 + (i * 197) % 1900,
        y: 260 + (i * 313) % 1200,
        ang: i * 0.8,
        speed: 22 + (i % 4) * 7,
        wing: i * 1.3,
        flee: 0
      })),
      windowLit: {}
    };
  }

  function sampleCurrent(x, y, t) {
    let fx = 0, fy = 0, strength = 0;
    for (let i = 0; i < TP.CURRENTS.length; i++) {
      const c = TP.CURRENTS[i];
      const mag = Math.hypot(c.vx, c.vy) || 1;
      const dx = x - c.x, dy = y - c.y;
      const ux = c.vx / mag, uy = c.vy / mag;
      const along = dx * ux + dy * uy;
      const perp = -dx * uy + dy * ux;
      if (Math.abs(along) < c.len * 0.52 && Math.abs(perp) < c.w) {
        const w = (1 - Math.abs(along) / (c.len * 0.52)) * (1 - Math.abs(perp) / c.w);
        const pulse = 0.88 + 0.14 * Math.sin(t * 1.5 + i);
        fx += c.vx * w * pulse;
        fy += c.vy * w * pulse;
        strength = Math.max(strength, w);
      }
    }
    return { fx, fy, strength };
  }

  function spawnRipple(state, x, y, r, alpha) {
    state.ripples.push({ x, y, r, maxR: r + 38, a: alpha });
    if (state.ripples.length > 90) state.ripples.shift();
  }

  function spawnSplash(state, x, y, count, vx, vy, tint) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 18 + Math.random() * 52;
      state.particles.push({
        x, y,
        vx: vx * 0.25 + Math.cos(a) * sp,
        vy: vy * 0.25 + Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        r: 1.5 + Math.random() * 2.5,
        tint: tint || 'ivory'
      });
    }
    if (state.particles.length > 180) state.particles.splice(0, state.particles.length - 180);
  }

  function stepSimulation(state, input, dt, events) {
    state.time += dt;
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return;
    }

    const boat = state.boat;
    state.shake = Math.max(0, state.shake - dt * 2.6);
    boat.bumpCooldown = Math.max(0, boat.bumpCooldown - dt);
    boat.oarCooldown = Math.max(0, boat.oarCooldown - dt);
    boat.surgeTimer = Math.max(0, boat.surgeTimer - dt);

    // Periodic coastal rain squall cadence
    state.squallTimer -= dt;
    if (state.squallTimer <= 0) {
      state.squallTarget = state.squallTarget > 0.4 ? 0 : 0.72 + Math.random() * 0.25;
      state.squallTimer = state.squallTarget > 0 ? 11 + Math.random() * 6 : 18 + Math.random() * 9;
      if (state.squallTarget > 0) state.windAngle = 2.15 + Math.random() * 0.9;
    }
    state.squall = TP.lerp(state.squall, state.squallTarget, dt * 0.42);

    let thrust = 0;
    let turn = 0;
    let wantSurge = false;

    if (state.mode === 'playing') {
      state.voyageTime += dt;
      if (input.pointerActive && input.worldTarget) {
        const dx = input.worldTarget.x - boat.x;
        const dy = input.worldTarget.y - boat.y;
        const d = Math.hypot(dx, dy);
        if (d > 26) {
          const desired = Math.atan2(dy, dx);
          turn = TP.clamp(TP.angleNorm(desired - boat.angle) * 2.2, -1, 1);
          thrust = TP.clamp((d - 20) / 110, 0.3, 1);
        }
      } else {
        if (input.left) turn -= 1;
        if (input.right) turn += 1;
        if (input.up) thrust += 1;
        if (input.down) thrust -= 0.58;
      }
      wantSurge = input.surge;
    } else if (state.mode === 'title') {
      // Gentle figure-eight idle drift along harbour channel
      thrust = 0.22;
      turn = Math.sin(state.time * 0.35) * 0.32;
    }

    boat.angVel = TP.lerp(boat.angVel, turn * 2.45, dt * 5.2);
    boat.angle = TP.angleNorm(boat.angle + boat.angVel * dt);

    const cos = Math.cos(boat.angle), sin = Math.sin(boat.angle);

    // Rhythmic rowing feel + strong surge impulse
    if (wantSurge && boat.oarCooldown <= 0 && boat.oil > 1.5 && state.mode === 'playing') {
      boat.oarCooldown = 0.72;
      boat.surgeTimer = 0.34;
      boat.vx += cos * 112;
      boat.vy += sin * 112;
      if (!state.freeSail) boat.oil = Math.max(0, boat.oil - 1.35);
      spawnRipple(state, boat.x - cos * 14, boat.y - sin * 14, 12, 0.55);
      spawnSplash(state, boat.x - cos * 12, boat.y - sin * 12, 9, -cos * 60, -sin * 60, 'ivory');
      events.onOar(true);
    } else if (Math.abs(thrust) > 0.2 && state.mode === 'playing') {
      const prevSin = Math.sin(boat.rowPhase);
      boat.rowPhase += dt * (4.1 + Math.abs(thrust) * 1.4);
      if (prevSin < 0 && Math.sin(boat.rowPhase) >= 0) {
        events.onOar(false);
        spawnRipple(state, boat.x - cos * 16, boat.y - sin * 16, 8, 0.34);
      }
    }

    const rowForce = thrust * (162 + 34 * Math.max(0, Math.sin(boat.rowPhase)));
    boat.vx += cos * rowForce * dt;
    boat.vy += sin * rowForce * dt;

    // Tidal currents & rain squall push
    const cur = sampleCurrent(boat.x, boat.y, state.time);
    boat.vx += cur.fx * dt * 1.05;
    boat.vy += cur.fy * dt * 1.05;
    const align = (cur.fx * cos + cur.fy * sin) / (Math.hypot(cur.fx, cur.fy) + 0.001);
    boat.slipstream = TP.lerp(boat.slipstream, cur.strength > 0.15 && align > 0.25 ? cur.strength : 0, dt * 2.5);

    if (state.mode === 'playing' && state.squall > 0.05) {
      boat.vx += Math.cos(state.windAngle) * 38 * state.squall * dt;
      boat.vy += Math.sin(state.windAngle) * 38 * state.squall * dt;
    }

    // Hydrodynamic keel drag (forward glides farther than sideways)
    const fwd = boat.vx * cos + boat.vy * sin;
    const lat = -boat.vx * sin + boat.vy * cos;
    const nf = fwd * Math.pow(0.27, dt);
    const nl = lat * Math.pow(0.05, dt);
    boat.vx = cos * nf - sin * nl;
    boat.vy = sin * nf + cos * nl;

    const speed = Math.hypot(boat.vx, boat.vy);
    const maxSpd = boat.surgeTimer > 0 ? 275 : 205;
    if (speed > maxSpd) {
      boat.vx = (boat.vx / speed) * maxSpd;
      boat.vy = (boat.vy / speed) * maxSpd;
    }

    boat.x = TP.clamp(boat.x + boat.vx * dt, TP.WORLD.margin, TP.WORLD.width - TP.WORLD.margin);
    boat.y = TP.clamp(boat.y + boat.vy * dt, TP.WORLD.margin, TP.WORLD.height - TP.WORLD.margin);

    // Subtle bow wake trail
    if (speed > 26 && Math.random() < dt * (4.5 + speed * 0.04)) {
      spawnRipple(state, boat.x - cos * 18, boat.y - sin * 18, 5, 0.26);
    }

    // Gentle bow lantern oil drain (slower inside slipstream, faster in squalls)
    if (state.mode === 'playing' && !state.freeSail) {
      const burn = (0.72 + Math.abs(thrust) * 0.35 + state.squall * 0.72) * (1 - boat.slipstream * 0.45);
      boat.oil = Math.max(0, boat.oil - burn * dt);
      if (boat.oil <= 0) events.onOutOfOil();
    }

    // Soft collision with islands & reefs + cat alertness
    let nearHazard = 0;
    const boatR = 17;
    const handleBump = (nx, ny, pen, soft) => {
      boat.x += nx * pen;
      boat.y += ny * pen;
      const vn = boat.vx * nx + boat.vy * ny;
      if (vn < 0) {
        boat.vx -= nx * vn * 1.45;
        boat.vy -= ny * vn * 1.45;
      }
      if (!soft && boat.bumpCooldown <= 0 && state.mode === 'playing') {
        const hit = TP.clamp(-vn / 140, 0.3, 1);
        boat.bumpCooldown = 0.55;
        state.hitStop = 0.042;
        state.shake = Math.max(state.shake, 0.38 * hit + 0.14);
        if (!state.freeSail) boat.oil = Math.max(0, boat.oil - (4.2 + hit * 3));
        spawnSplash(state, boat.x - nx * boatR, boat.y - ny * boatR, 10, nx * 40, ny * 40, 'amber');
        events.onBump(hit);
      }
    };

    for (let i = 0; i < TP.ISLANDS.length; i++) {
      const isl = TP.ISLANDS[i];
      const dx = (boat.x - isl.x) / (isl.rx + boatR);
      const dy = (boat.y - isl.y) / (isl.ry + boatR);
      const norm = Math.hypot(dx, dy);
      if (norm < 1.24) nearHazard = Math.max(nearHazard, 1.24 - norm);
      if (norm < 0.96 && norm > 0.001) {
        const nx = (boat.x - isl.x) / isl.rx;
        const ny = (boat.y - isl.y) / isl.ry;
        const m = Math.hypot(nx, ny) || 1;
        handleBump(nx / m, ny / m, (0.96 - norm) * Math.min(isl.rx, isl.ry), false);
      }
    }

    for (let i = 0; i < TP.REEFS.length; i++) {
      const r = TP.REEFS[i];
      const d = TP.dist(boat.x, boat.y, r.x, r.y);
      if (d < r.r + 74) nearHazard = Math.max(nearHazard, 0.9);
      if (d < r.r + boatR && d > 0.01) {
        handleBump((boat.x - r.x) / d, (boat.y - r.y) / d, r.r + boatR - d, false);
      }
    }

    // Damped pendulum physics for brass bow lantern
    const targetAng = TP.clamp(-boat.angVel * 0.24 - Math.sin(state.windAngle - boat.angle) * state.squall * 0.35, -0.58, 0.58);
    boat.lanternVel += ((targetAng - boat.lanternAngle) * 18 - boat.lanternVel * 3.6) * dt;
    boat.lanternAngle += boat.lanternVel * dt;

    // 5-node Verlet trailing vermilion scarf ribbon behind A-Koi
    const anchorX = boat.x - cos * 9;
    const anchorY = boat.y - sin * 9;
    boat.scarf[0].x = anchorX;
    boat.scarf[0].y = anchorY;
    for (let i = 1; i < boat.scarf.length; i++) {
      const p = boat.scarf[i], prev = boat.scarf[i - 1];
      const gustX = -cos * 18 + Math.cos(state.windAngle) * (16 + state.squall * 36);
      const gustY = -sin * 18 + Math.sin(state.windAngle) * (16 + state.squall * 36);
      p.x += (gustX + Math.sin(state.time * 5.2 + i) * 14) * dt * 0.45;
      p.y += (gustY + Math.cos(state.time * 4.7 + i) * 14) * dt * 0.45;
      const dx = p.x - prev.x, dy = p.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const seg = 5.4;
      p.x = prev.x + (dx / d) * seg;
      p.y = prev.y + (dy / d) * seg;
    }

    // Mō's mood & head gaze toward nearest undelivered pier (diegetic compass!)
    boat.catAlert = TP.lerp(boat.catAlert, TP.clamp(nearHazard + state.squall * 0.65, 0, 1), dt * 4);
    boat.blinkTimer -= dt;
    if (boat.blinkTimer < -0.14) boat.blinkTimer = 2.4 + Math.random() * 2.8;

    let nearest = null, bestD = Infinity;
    for (let i = 0; i < TP.PIERS.length; i++) {
      const p = TP.PIERS[i];
      if (!state.freeSail && state.delivered.has(p.id)) continue;
      const d = TP.dist(boat.x, boat.y, p.x, p.y);
      if (d < bestD) { bestD = d; nearest = p; }
    }
    if (nearest) {
      const targetLook = TP.angleNorm(Math.atan2(nearest.y - boat.y, nearest.x - boat.x) - boat.angle);
      boat.catLookAngle = TP.lerp(boat.catLookAngle, TP.clamp(targetLook, -1.25, 1.25), dt * 3.8);
    }

    // Collect floating lantern oil jars
    for (let i = 0; i < state.floats.length; i++) {
      const f = state.floats[i];
      if (!f.active) {
        f.respawn -= dt;
        if (f.respawn <= 0) f.active = true;
        continue;
      }
      if (state.mode === 'playing' && TP.dist(boat.x, boat.y, f.x, f.y) < 34) {
        f.active = false;
        f.respawn = 32;
        boat.oil = Math.min(100, boat.oil + 24);
        spawnSplash(state, f.x, f.y, 12, 0, 0, 'amber');
        events.onOil();
      }
    }

    // Deliver mail on entering a pier's warm docking glow
    if (state.mode === 'playing') {
      for (let i = 0; i < TP.PIERS.length; i++) {
        const p = TP.PIERS[i];
        if (state.delivered.has(p.id)) continue;
        if (TP.dist(boat.x, boat.y, p.x, p.y) < 62) {
          state.delivered.add(p.id);
          state.deliveredOrder.push(p);
          state.windowLit[p.islandId] = true;
          boat.oil = Math.min(100, boat.oil + 18);
          spawnSplash(state, p.x, p.y, 18, 0, -25, 'amber');
          spawnRipple(state, p.x, p.y, 18, 0.72);
          events.onDeliver(p, state.delivered.size);
        }
      }
    }

    // Particles, ripples & circling gulls
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.18, dt); pt.vy *= Math.pow(0.18, dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += dt * 32; rp.a -= dt * 0.24;
      if (rp.a <= 0 || rp.r > rp.maxR) state.ripples.splice(i, 1);
    }
    for (let i = 0; i < state.gulls.length; i++) {
      const g = state.gulls[i];
      const db = TP.dist(g.x, g.y, boat.x, boat.y);
      if (db < 130) g.flee = Math.min(1, g.flee + dt * 2.2);
      else g.flee = Math.max(0, g.flee - dt * 0.5);
      g.ang += dt * (0.28 + (i % 3) * 0.08);
      g.wing += dt * (4.2 + g.flee * 6.5);
      g.x += Math.cos(g.ang) * g.speed * (1 + g.flee * 1.4) * dt;
      g.y += Math.sin(g.ang) * g.speed * (1 + g.flee * 1.4) * dt;
    }

    return { nearestPier: nearest, nearestDist: bestD };
  }

  TP.createWorldState = createWorldState;
  TP.stepSimulation = stepSimulation;
})(window.TP);
