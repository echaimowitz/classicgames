/* LUNAR DROP - bring the lander down gently on a landing pad. Smaller pads
   score more. Fuel is limited; every safe landing tops it up a little. */
(function () {
  'use strict';
  const W = 360, H = 640;
  const SAFE_VY = 42, SAFE_VX = 26;
  const MAX_FUEL = 100;

  const SHIP = [
    '....####....',
    '...#cccc#...',
    '..#cccccc#..',
    '..#cc##cc#..',
    '..########..',
    '.##########.',
    '.#.#....#.#.',
    '#..#....#..#',
    '#..........#',
  ];
  const SHIP_PAL = { '#': '#cfd3ff', c: '#4ef0ff' };
  const SHIP_W = 24, SHIP_H = 18; // drawn at 2x

  CG.register({
    id: 'lunar-drop',
    title: 'Lunar Drop',
    tagline: 'Feather the thrusters and land softly. Tiny pads pay big.',
    color: '#cfd3ff',
    modes: CG.DIFFICULTY,
    controls: {
      touch: ['HOLD TO FIRE THE ENGINE', 'SLIDE LEFT / RIGHT TO STEER', 'LAND SLOWLY ON A PAD'],
      keys: ['^ OR SPACE: ENGINE', '{ }: SIDE THRUSTERS', 'LAND SLOWLY ON A PAD'],
    },

    icon(g, w, h, u) {
      g.fillStyle = '#fff';
      [[12, 10], [40, 30], [70, 8], [130, 20], [150, 44], [100, 36]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
      g.fillStyle = '#2a2a40';
      g.beginPath(); g.moveTo(0, h); g.lineTo(0, 90); g.lineTo(30, 70); g.lineTo(50, 96); g.lineTo(80, 96); g.lineTo(100, 80); g.lineTo(130, 104); g.lineTo(160, 76); g.lineTo(160, h); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(50, 94, 30, 3);
      g.drawImage(u.sprite(SHIP, SHIP_PAL, 2), 53, 40);
      g.fillStyle = '#ff8c42'; g.fillRect(60, 58, 10, 8); g.fillStyle = '#ffd23f'; g.fillRect(62, 58, 6, 14);
    },

    create(api) {
      const { input, rand, randInt, clamp } = api;
      let ship, terrain, pads, stars, level, score, ships, fuel, state, stateT, msg, msg2, debris, flame, anchorX, wind;

      function makeTerrain() {
        // random ridge line, then flatten a few pads into it
        const n = 19, step = W / (n - 1);
        terrain = [];
        let y = rand(470, 540);
        for (let i = 0; i < n; i++) {
          y = clamp(y + rand(-56, 56), 380, 600);
          terrain.push({ x: i * step, y });
        }
        pads = [];
        const sizes = level < 3 ? [3, 2, 2] : level < 6 ? [3, 2, 1] : [2, 1, 1];
        const used = new Set();
        sizes.forEach((segs) => {
          for (let tries = 0; tries < 40; tries++) {
            const a = randInt(1, n - 2 - segs);
            let ok = true;
            for (let k = a - 1; k <= a + segs + 1; k++) if (used.has(k)) ok = false;
            if (!ok) continue;
            const py = Math.min(...terrain.slice(a, a + segs + 1).map((p) => p.y)) + rand(0, 20);
            for (let k = a; k <= a + segs; k++) { terrain[k].y = py; used.add(k); }
            const width = segs * step;
            pads.push({ x1: terrain[a].x, x2: terrain[a + segs].x, y: py, mult: width <= 21 ? 5 : width <= 41 ? 3 : 2 });
            break;
          }
        });
      }

      function groundAt(x) {
        const step = W / (terrain.length - 1);
        const i = clamp(Math.floor(x / step), 0, terrain.length - 2);
        const a = terrain[i], b = terrain[i + 1];
        return a.y + (b.y - a.y) * ((x - a.x) / (b.x - a.x));
      }

      function newLevel() {
        makeTerrain();
        ship = { x: rand(60, W - 60), y: 70, vx: rand(-30, 30), vy: 8 };
        wind = level >= 4 ? rand(-6, 6) * Math.min(1, (level - 3) / 4) : 0;
        state = 'flying'; stateT = 0; msg = 'LEVEL ' + level; msg2 = ''; stateT = 1.4;
        debris = []; anchorX = null;
      }

      function reset() {
        level = 1; score = 0; ships = api.diff(5, 3, 2); fuel = MAX_FUEL;
        stars = [];
        for (let i = 0; i < 70; i++) stars.push({ x: rand(0, W), y: rand(0, 420), b: rand(0.2, 0.9) });
        newLevel();
      }

      const gravity = () => api.diff(16, 20, 24) + Math.min(level - 1, 8) * 2.2;

      function touchDown() {
        const left = groundAt(ship.x - 9), right = groundAt(ship.x + 9);
        const pad = pads.find((p) => ship.x - 8 >= p.x1 - 2 && ship.x + 8 <= p.x2 + 2);
        const soft = Math.abs(ship.vy) <= SAFE_VY && Math.abs(ship.vx) <= SAFE_VX;
        if (pad && soft) {
          const perfect = Math.abs(ship.vy) < SAFE_VY * 0.5 && Math.abs(ship.vx) < SAFE_VX * 0.5;
          const pts = pad.mult * (perfect ? 100 : 50) + Math.floor(fuel) * 2;
          score += pts;
          ship.y = pad.y - SHIP_H / 2; ship.vx = ship.vy = 0;
          state = 'landed'; stateT = 2.2;
          msg = perfect ? 'PERFECT LANDING!' : 'NICE LANDING!';
          msg2 = '× ' + pad.mult + ' PAD  +' + pts;
          fuel = Math.min(MAX_FUEL, fuel + 35);
          api.sfx(perfect ? 'win' : 'point');
        } else {
          state = 'crashed'; stateT = 2;
          msg = 'CRASHED!';
          msg2 = !pad ? 'NOT ON A PAD' : Math.abs(ship.vy) > SAFE_VY ? 'TOO FAST DOWN' : 'TOO FAST SIDEWAYS';
          ships--;
          api.sfx('die'); api.shake(7, 0.4);
          for (let i = 0; i < 26; i++) debris.push({ x: ship.x, y: Math.min(left, right) - 6, vx: rand(-120, 120), vy: rand(-200, -40), t: rand(0.8, 1.6), c: rand(0, 1) < 0.5 ? '#cfd3ff' : '#ff8c42' });
        }
      }

      function update(dt) {
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.vy += 160 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.t -= dt;
          if (d.y > groundAt(clamp(d.x, 0, W)) && d.vy > 0) { d.vy *= -0.3; d.vx *= 0.6; }
          if (d.t <= 0) debris.splice(i, 1);
        }
        if (state !== 'flying') {
          stateT -= dt;
          if (stateT <= 0) {
            if (state === 'landed') { level++; newLevel(); }
            else if (ships <= 0) api.gameOver(score);
            else { newLevel(); }
          }
          return;
        }
        if (stateT > 0) stateT -= dt;

        // controls: hold = engine; slide from where you touched = side thrusters
        const p = input.pointer;
        let up = input.held('ArrowUp', 'KeyW', 'Space');
        let side = input.axisX();
        if (p.down) {
          if (p.justDown || anchorX === null) anchorX = p.x;
          up = true;
          const dx = p.x - anchorX;
          if (Math.abs(dx) > 14) side = Math.sign(dx);
          // keep the anchor close so reversing is quick
          if (Math.abs(dx) > 50) anchorX = p.x - Math.sign(dx) * 50;
        } else anchorX = null;
        if (fuel <= 0) { up = false; side = 0; }

        flame = up ? 1 : 0;
        ship.vy += gravity() * dt;
        ship.vx += wind * dt;
        if (up) { ship.vy -= 58 * dt; fuel -= 9 * dt; }
        if (side) { ship.vx += side * 34 * dt; fuel -= 4 * dt; }
        fuel = Math.max(0, fuel);
        ship.x += ship.vx * dt; ship.y += ship.vy * dt;
        if (ship.x < SHIP_W / 2) { ship.x = SHIP_W / 2; ship.vx = Math.abs(ship.vx) * 0.3; }
        if (ship.x > W - SHIP_W / 2) { ship.x = W - SHIP_W / 2; ship.vx = -Math.abs(ship.vx) * 0.3; }
        if (ship.y < -60) { ship.y = -60; ship.vy = Math.max(ship.vy, 0); }

        // engine hum
        if (up && Math.random() < dt * 14) api.tone({ f: rand(70, 110), d: 0.07, v: 0.12, type: 'sawtooth' });

        // contact: check the two feet and the middle
        const feetY = ship.y + SHIP_H / 2;
        if (feetY >= groundAt(ship.x - 9) || feetY >= groundAt(ship.x + 9) || feetY >= groundAt(ship.x)) touchDown();
      }

      function gauge(g, label, v, safe, x, y) {
        const T = api.text, ok = Math.abs(v) <= safe;
        T(g, label, x, y, 1.5, '#7d81a8');
        T(g, String(Math.round(Math.abs(v))) + (v > 0.5 ? (label === 'DOWN' ? ' _' : ' }') : v < -0.5 ? (label === 'DOWN' ? ' ^' : ' {') : ''), x, y + 14, 2, ok ? '#5ee35e' : '#ff4d6d');
      }

      function draw(g, state0) {
        const T = api.text;
        g.fillStyle = '#04040c'; g.fillRect(0, 0, W, H);
        stars.forEach((s) => { g.fillStyle = 'rgba(255,255,255,' + s.b + ')'; g.fillRect(s.x, s.y, 1.5, 1.5); });
        // a distant planet
        g.fillStyle = '#1d2a5a'; g.beginPath(); g.arc(300, 130, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2a3a7a'; g.beginPath(); g.arc(292, 122, 26, 0, Math.PI * 2); g.fill();

        // terrain
        g.fillStyle = '#1a1a2c';
        g.beginPath(); g.moveTo(0, H);
        terrain.forEach((p) => g.lineTo(p.x, p.y));
        g.lineTo(W, H); g.closePath(); g.fill();
        g.strokeStyle = '#7d81a8'; g.lineWidth = 2;
        g.beginPath(); terrain.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
        pads.forEach((pd) => {
          const blink = Math.floor(performance.now() / 400) % 2;
          g.fillStyle = '#ffd23f'; g.fillRect(pd.x1, pd.y - 2, pd.x2 - pd.x1, 4);
          g.fillStyle = blink ? '#ff4d6d' : '#5a1a2a'; g.fillRect(pd.x1, pd.y - 6, 3, 4); g.fillRect(pd.x2 - 3, pd.y - 6, 3, 4);
          T(g, '×' + pd.mult, (pd.x1 + pd.x2) / 2, pd.y + 8, 1.5, '#ffd23f', 'center');
        });

        // ship
        if (state !== 'crashed') {
          const sx = ship.x - SHIP_W / 2, sy = ship.y - SHIP_H / 2;
          if (flame && state === 'flying') {
            const f = rand(10, 20);
            g.fillStyle = '#ff8c42'; g.fillRect(ship.x - 5, sy + SHIP_H - 2, 10, f * 0.7);
            g.fillStyle = '#ffd23f'; g.fillRect(ship.x - 3, sy + SHIP_H - 2, 6, f);
          }
          const side = input.axisX() || (input.pointer.down && anchorX !== null ? Math.sign(Math.round((input.pointer.x - anchorX) / 14)) : 0);
          if (side && state === 'flying' && fuel > 0) {
            g.fillStyle = '#fff';
            const jx = side > 0 ? sx - 5 : sx + SHIP_W + 1;
            g.fillRect(jx, sy + 6, 4, 3);
          }
          g.drawImage(api.sprite(SHIP, SHIP_PAL, 2), sx, sy);
        }
        debris.forEach((d) => { g.fillStyle = d.c; g.fillRect(d.x - 2, d.y - 2, 4, 4); });

        // HUD
        T(g, String(score), 10, 10, 2, '#fff');
        T(g, 'LEVEL ' + level, W - 10, 10, 2, '#cfd3ff', 'right');
        for (let i = 0; i < ships; i++) g.drawImage(api.sprite(SHIP, SHIP_PAL, 1), 10 + i * 16, 32);
        T(g, 'FUEL', 10, 56, 1.5, '#7d81a8');
        g.fillStyle = '#1c1c34'; g.fillRect(50, 56, 110, 10);
        g.fillStyle = fuel < 20 ? '#ff4d6d' : '#ffd23f'; g.fillRect(50, 56, 110 * fuel / MAX_FUEL, 10);
        gauge(g, 'DOWN', ship.vy, SAFE_VY, W - 140, 36);
        gauge(g, 'SIDE', ship.vx, SAFE_VX, W - 66, 36);
        if (wind) T(g, 'WIND ' + (wind > 0 ? '}' : '{'), W - 10, 72, 1.5, '#4ef0ff', 'right');
        // altitude over ground
        const alt = Math.max(0, Math.round(groundAt(clamp(ship.x, 0, W)) - (ship.y + SHIP_H / 2)));
        if (state === 'flying' && alt < 160) T(g, String(alt), ship.x + 18, ship.y - 4, 1.5, '#7d81a8');

        if (state0 === 'playing' && (state !== 'flying' || stateT > 0)) {
          const col = state === 'crashed' ? '#ff4d6d' : state === 'landed' ? '#5ee35e' : '#fff';
          T(g, msg, W / 2, 200, msg.length > 12 ? 3 : 4, col, 'center');
          if (msg2) T(g, msg2, W / 2, 246, 2, '#ffd23f', 'center');
          if (state === 'crashed' && ships <= 0) T(g, 'NO SHIPS LEFT', W / 2, 276, 2, '#ff4d6d', 'center');
        }
        if (state0 === 'playing' && fuel <= 0 && state === 'flying') T(g, 'OUT OF FUEL!', W / 2, 200, 3, '#ff4d6d', 'center');
      }

      return { reset, update, draw, peek: () => ({ ship, pads, fuel, level, score, ships, state, groundAt }) };
    },
  });
})();
