/* SKY SHIELD - missiles rain down on your cities. Tap the sky to launch an
   interceptor: it bursts where you tapped, and anything caught in the blast
   is gone. Missiles start splitting from wave 3, so catch them early. */
(function () {
  'use strict';
  const W = 360, H = 640;
  const GROUND = 584;
  const BASE = { x: W / 2, y: GROUND - 18 };
  const CITY_X = [34, 82, 130, 230, 278, 326];
  const MIN_AIM_Y = 60, MAX_AIM_Y = GROUND - 40;

  const CITY = [
    '....##......',
    '....##..#...',
    '.#..####.#..',
    '.#.#####.##.',
    '##########.#',
    '############',
  ];
  const RUBBLE = [
    '............',
    '............',
    '............',
    '.#......#...',
    '##.#..#.##.#',
    '############',
  ];
  const BLAST_COLORS = ['#ffd23f', '#ff8c42', '#ff4fd8', '#4ef0ff', '#ff4d6d'];

  CG.register({
    id: 'sky-shield',
    title: 'Sky Shield',
    tagline: 'Tap the sky to burst incoming missiles before they flatten your cities.',
    color: '#ff8c42',
    modes: CG.DIFFICULTY,
    controls: {
      touch: ['TAP THE SKY TO FIRE', 'CATCH MISSILES IN BLASTS', 'SAVE AMMO FOR BONUS'],
      keys: ['CLICK THE SKY TO FIRE', 'OR ARROWS + SPACE', 'SAVE AMMO FOR BONUS'],
    },

    icon(g, w, h, u) {
      g.fillStyle = '#ff4d6d';
      g.fillRect(20, 10, 2, 2); g.fillRect(28, 26, 2, 2); g.fillRect(36, 42, 2, 2); g.fillRect(44, 58, 3, 3);
      g.fillRect(140, 12, 2, 2); g.fillRect(128, 30, 2, 2); g.fillRect(116, 48, 3, 3);
      g.strokeStyle = 'rgba(255,77,109,0.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(10, -4); g.lineTo(45, 59); g.moveTo(150, -4); g.lineTo(117, 49); g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(100, 46, 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(100, 46, 7, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(78,240,255,0.6)'; g.beginPath(); g.moveTo(80, 100); g.lineTo(98, 50); g.stroke();
      g.fillStyle = '#3a2a1a'; g.fillRect(0, 104, w, 16);
      const c = u.sprite(CITY, '#4ef0ff', 2);
      g.drawImage(c, 14, 92); g.drawImage(c, 44, 92); g.drawImage(c, 112, 92); g.drawImage(c, 140, 92);
      g.fillStyle = '#ff8c42'; g.fillRect(72, 96, 16, 8); g.fillRect(78, 90, 4, 6);
    },

    create(api) {
      const { input, rand, randInt, clamp, pick } = api;
      let cities, ammo, missiles, shots, blasts, sparks, stars;
      let wave, score, toSpawn, spawnT, waveT, banner, bannerT, bonusInfo, aim, nextCityAt, overT, baseDown;

      function reset() {
        cities = CITY_X.map((x) => ({ x, alive: true }));
        wave = 0; score = 0; nextCityAt = 10000;
        missiles = []; shots = []; blasts = []; sparks = [];
        aim = { x: W / 2, y: 300 };
        overT = 0;
        stars = [];
        for (let i = 0; i < 60; i++) stars.push({ x: rand(0, W), y: rand(0, GROUND - 60), b: rand(0.2, 0.8) });
        startWave();
      }

      const waveCount = () => api.diff(6, 8, 10) + wave * 2;
      const missileSpeed = () => Math.min(api.diff(20, 26, 34) + wave * api.diff(4.5, 6, 7), api.diff(70, 90, 110));
      const splitChance = () => (wave >= 3 ? Math.min(0.12 + (wave - 3) * 0.05, 0.4) : 0);

      function startWave() {
        wave++;
        ammo = 24;
        baseDown = false;
        toSpawn = waveCount();
        spawnT = 1.6;
        waveT = 0;
        bonusInfo = null;
        banner = 'WAVE ' + wave; bannerT = 1.6;
      }

      function targets() {
        const t = cities.filter((c) => c.alive).map((c) => c.x);
        t.push(BASE.x);
        return t;
      }

      function launchMissile(x, y, tx) {
        const dx = tx - x, dy = GROUND - 6 - y, len = Math.hypot(dx, dy);
        const sp = missileSpeed() * rand(0.85, 1.15);
        missiles.push({
          sx: x, sy: y, x, y, vx: dx / len * sp, vy: dy / len * sp, tx,
          canSplit: Math.random() < splitChance(), splitY: rand(160, 300),
        });
      }

      function spawnMissile() {
        launchMissile(rand(10, W - 10), -6, pick(targets()) + rand(-6, 6));
      }

      function fire(x, y) {
        if (baseDown) { api.sfx('wall'); return; }
        if (ammo <= 0) { api.sfx('wall'); return; }
        y = clamp(y, MIN_AIM_Y, MAX_AIM_Y);
        ammo--;
        const dx = x - BASE.x, dy = y - BASE.y, len = Math.max(1, Math.hypot(dx, dy));
        shots.push({ x: BASE.x, y: BASE.y - 8, sx: BASE.x, sy: BASE.y - 8, tx: x, ty: y, vx: dx / len * 560, vy: dy / len * 560 });
        api.sfx('shoot');
      }

      function burst(x, y, big) {
        blasts.push({ x, y, t: 0, max: big ? 40 : 34, enemy: false });
        api.sfx('hit');
      }

      function hitGround(m) {
        blasts.push({ x: m.x, y: GROUND - 4, t: 0, max: 22, enemy: true });
        // which target was hit?
        const city = cities.find((c) => c.alive && Math.abs(c.x - m.x) < 16);
        if (city) {
          city.alive = false;
          api.sfx('explode'); api.shake(6, 0.35);
          for (let i = 0; i < 24; i++) sparks.push({ x: city.x, y: GROUND - 8, vx: rand(-90, 90), vy: rand(-180, -40), t: rand(0.6, 1.1), c: pick(['#4ef0ff', '#ffd23f', '#ff8c42']) });
        } else if (Math.abs(BASE.x - m.x) < 20 && !baseDown) {
          baseDown = true; ammo = 0;
          api.sfx('explode'); api.shake(6, 0.35);
          banner = 'LAUNCHER HIT!'; bannerT = 1.4;
        } else api.sfx('hit');
      }

      function blastRadius(b) {
        // grow fast, hold, then shrink
        if (b.t < 0.3) return b.max * (b.t / 0.3);
        if (b.t < 0.75) return b.max;
        return Math.max(0, b.max * (1 - (b.t - 0.75) / 0.45));
      }

      function update(dt) {
        // aiming with keys
        const ax = input.axisX(), ay = input.axisY();
        if (ax || ay) { aim.x = clamp(aim.x + ax * 340 * dt, 6, W - 6); aim.y = clamp(aim.y + ay * 340 * dt, MIN_AIM_Y, MAX_AIM_Y); }
        const p = input.pointer;
        if (p.moved && p.type === 'mouse') { aim.x = p.x; aim.y = clamp(p.y, MIN_AIM_Y, MAX_AIM_Y); }
        if (overT <= 0 && !bonusInfo) {
          if (p.justDown) { aim.x = p.x; aim.y = clamp(p.y, MIN_AIM_Y, MAX_AIM_Y); fire(p.x, p.y); }
          if (input.hit('Space', 'Enter')) fire(aim.x, aim.y);
        }

        if (bannerT > 0) bannerT -= dt;

        // spawning
        if (toSpawn > 0 && overT <= 0) {
          spawnT -= dt;
          if (spawnT <= 0) {
            const n = Math.min(toSpawn, Math.random() < 0.35 + wave * 0.03 ? 2 : 1);
            for (let i = 0; i < n; i++) spawnMissile();
            toSpawn -= n;
            spawnT = Math.max(0.55, rand(1.6, 2.6) - wave * 0.12);
          }
        }

        // interceptors
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.x += s.vx * dt; s.y += s.vy * dt;
          if ((s.ty - s.y) * s.vy <= 0) { burst(s.tx, s.ty); shots.splice(i, 1); }
        }

        // missiles
        for (let i = missiles.length - 1; i >= 0; i--) {
          const m = missiles[i];
          m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.canSplit && m.y >= m.splitY) {
            m.canSplit = false;
            const n = randInt(2, 3);
            for (let k = 0; k < n; k++) {
              launchMissile(m.x, m.y, pick(targets()) + rand(-6, 6));
              const c = missiles[missiles.length - 1]; c.sx = m.x; c.sy = m.y;
            }
            missiles.splice(i, 1);
            api.tone({ f: 900, f2: 500, d: 0.12, v: 0.2, type: 'square' });
            continue;
          }
          if (m.y >= GROUND - 6) { hitGround(m); missiles.splice(i, 1); }
        }

        // blasts destroy missiles (chain reactions!)
        for (let i = blasts.length - 1; i >= 0; i--) {
          const b = blasts[i];
          b.t += dt;
          const r = blastRadius(b);
          if (!b.enemy) {
            for (let k = missiles.length - 1; k >= 0; k--) {
              const m = missiles[k];
              if (Math.hypot(m.x - b.x, m.y - b.y) <= r + 2) {
                missiles.splice(k, 1);
                score += 25 * Math.min(wave, 6);
                blasts.push({ x: m.x, y: m.y, t: 0, max: 26, enemy: false });
                api.sfx('explode');
              }
            }
          }
          if (b.t > 1.2) blasts.splice(i, 1);
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
          if (s.t <= 0 || s.y > GROUND) sparks.splice(i, 1);
        }

        if (overT > 0) {
          overT -= dt;
          if (overT <= 0) api.gameOver(score);
          return;
        }

        // all cities gone: game over once the sky settles
        if (!cities.some((c) => c.alive)) {
          banner = 'THE END'; bannerT = 2.2;
          overT = 2.2;
          return;
        }

        // wave complete: count the bonus, then go again
        if (toSpawn === 0 && missiles.length === 0 && shots.length === 0 && blasts.length === 0) {
          if (!bonusInfo) {
            const alive = cities.filter((c) => c.alive).length;
            const mult = Math.min(wave, 6);
            bonusInfo = { ammo, alive, pts: (ammo * 5 + alive * 100) * mult, t: 0 };
            score += bonusInfo.pts;
            api.sfx('level');
            // bonus city every 10,000
            while (score >= nextCityAt) {
              nextCityAt += 10000;
              const dead = cities.find((c) => !c.alive);
              if (dead) { dead.alive = true; bonusInfo.city = true; api.sfx('life'); }
            }
          }
          bonusInfo.t += dt;
          if (bonusInfo.t > 2.4) startWave();
        }
      }

      function draw(g, state) {
        const T = api.text;
        // sky
        const grd = g.createLinearGradient(0, 0, 0, GROUND);
        grd.addColorStop(0, '#05050f'); grd.addColorStop(1, '#1a0f2e');
        g.fillStyle = grd; g.fillRect(0, 0, W, H);
        stars.forEach((s) => { g.fillStyle = 'rgba(255,255,255,' + s.b + ')'; g.fillRect(s.x, s.y, 1.5, 1.5); });

        // ground + cities + launcher
        g.fillStyle = '#3a2a1a'; g.fillRect(0, GROUND, W, H - GROUND);
        g.fillStyle = '#5a4026'; g.fillRect(0, GROUND, W, 3);
        cities.forEach((c) => g.drawImage(api.sprite(c.alive ? CITY : RUBBLE, c.alive ? '#4ef0ff' : '#5a4026', 2), c.x - 12, GROUND - 12));
        g.fillStyle = baseDown ? '#5a4026' : '#ff8c42';
        g.beginPath(); g.moveTo(BASE.x - 22, GROUND); g.lineTo(BASE.x - 10, BASE.y - 2); g.lineTo(BASE.x + 10, BASE.y - 2); g.lineTo(BASE.x + 22, GROUND); g.fill();
        if (!baseDown) { g.fillRect(BASE.x - 3, BASE.y - 12, 6, 12); }

        // ammo pips under the ground line
        for (let i = 0; i < 24; i++) {
          g.fillStyle = i < ammo ? '#ffd23f' : '#2a1e12';
          g.fillRect(W / 2 - 24 * 6 / 2 + i * 6, GROUND + 14, 4, 8);
        }
        T(g, baseDown ? 'LAUNCHER DOWN' : ammo ? 'AMMO ' + ammo : 'OUT OF AMMO!', W / 2, GROUND + 30, 1.5, ammo ? '#c9a46a' : '#ff4d6d', 'center');

        // enemy trails
        g.lineWidth = 1.5;
        missiles.forEach((m) => {
          g.strokeStyle = 'rgba(255,77,109,0.55)';
          g.beginPath(); g.moveTo(m.sx, m.sy); g.lineTo(m.x, m.y); g.stroke();
          g.fillStyle = Math.floor(performance.now() / 80) % 2 ? '#fff' : '#ff4d6d';
          g.fillRect(m.x - 2, m.y - 2, 4, 4);
        });
        // interceptors
        shots.forEach((s) => {
          g.strokeStyle = 'rgba(78,240,255,0.6)';
          g.beginPath(); g.moveTo(s.sx, s.sy); g.lineTo(s.x, s.y); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
          // target marker
          g.strokeStyle = '#4ef0ff';
          g.beginPath(); g.moveTo(s.tx - 4, s.ty - 4); g.lineTo(s.tx + 4, s.ty + 4); g.moveTo(s.tx + 4, s.ty - 4); g.lineTo(s.tx - 4, s.ty + 4); g.stroke();
        });
        // blasts
        blasts.forEach((b) => {
          const r = blastRadius(b);
          if (r <= 0) return;
          g.fillStyle = BLAST_COLORS[Math.floor(performance.now() / 50 + b.x) % BLAST_COLORS.length];
          g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.55)';
          g.beginPath(); g.arc(b.x, b.y, r * 0.4, 0, Math.PI * 2); g.fill();
        });
        sparks.forEach((s) => { g.fillStyle = s.c; g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); });

        // crosshair (keyboard / mouse)
        if (input.pointer.type === 'mouse' || !api.isTouch) {
          g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(aim.x - 10, aim.y); g.lineTo(aim.x - 4, aim.y); g.moveTo(aim.x + 4, aim.y); g.lineTo(aim.x + 10, aim.y);
          g.moveTo(aim.x, aim.y - 10); g.lineTo(aim.x, aim.y - 4); g.moveTo(aim.x, aim.y + 4); g.lineTo(aim.x, aim.y + 10);
          g.stroke();
        }

        // HUD
        T(g, String(score), 10, 10, 2, '#fff');
        T(g, 'WAVE ' + wave, W - 10, 10, 2, '#ff8c42', 'right');

        if (state !== 'playing') { /* the shell's overlay is showing */ }
        else if (bonusInfo) {
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(30, 220, W - 60, 150);
          T(g, 'WAVE CLEAR!', W / 2, 236, 3, '#ffd23f', 'center');
          T(g, 'CITIES ' + bonusInfo.alive + ' × 100', W / 2, 280, 2, '#4ef0ff', 'center');
          T(g, 'AMMO ' + bonusInfo.ammo + ' × 5', W / 2, 304, 2, '#c9a46a', 'center');
          T(g, '× ' + Math.min(wave, 6) + '  = ' + bonusInfo.pts, W / 2, 334, 2, '#fff', 'center');
          if (bonusInfo.city) T(g, 'BONUS CITY!', W / 2, 390, 2, '#5ee35e', 'center');
        } else if (bannerT > 0) {
          T(g, banner, W / 2, 250, 4, banner === 'THE END' ? '#ff4d6d' : '#fff', 'center');
        }
      }

      return { reset, update, draw, peek: () => ({ wave, score, missiles, cities, ammo, aim, blasts, fire }) };
    },
  });
})();
