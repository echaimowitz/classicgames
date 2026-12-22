/* ROAD HOPPER - guide a little chick across a busy road and a fast river
   to the four nests at the top. Fill every nest to clear the level. */
(function () {
  'use strict';
  const W = 360, H = 640;
  const C = 40;                 // cell size
  const COLS = 9, ROWS = 13;
  const TOP = 60;               // y of row 0 (the nests)
  const rowY = (r) => TOP + r * C;
  const NEST_COLS = [1, 3, 5, 7];
  const START_ROW = 12, MEDIAN_ROW = 6;
  const TIME = 30;

  // Lane definitions per row: kind, direction, base speed (px/s), object lengths, gap range
  const LANES = {
    1: { kind: 'log', dir: 1, speed: 40, len: [3, 4], gap: [2, 3] },
    2: { kind: 'pad', dir: -1, speed: 50, len: [2, 3], gap: [2, 3] },
    3: { kind: 'log', dir: 1, speed: 70, len: [2, 3], gap: [2, 4] },
    4: { kind: 'log', dir: -1, speed: 34, len: [4, 5], gap: [2, 3] },
    5: { kind: 'pad', dir: 1, speed: 56, len: [2, 3], gap: [2, 3] },
    7: { kind: 'truck', dir: -1, speed: 46, len: [2, 2], gap: [3, 5] },
    8: { kind: 'car', dir: 1, speed: 88, len: [1, 1], gap: [3, 5] },
    9: { kind: 'car', dir: -1, speed: 60, len: [1, 1], gap: [2, 4] },
    10: { kind: 'car', dir: 1, speed: 36, len: [1, 1], gap: [2, 4] },
    11: { kind: 'car', dir: -1, speed: 52, len: [1, 1], gap: [3, 4] },
  };
  const CAR_COLORS = ['#ff4d6d', '#ffd23f', '#4ef0ff', '#ff4fd8', '#5ee35e', '#ff8c42'];

  const CHICK = [
    '....####....',
    '...######...',
    '..##o##o##..',
    '..########..',
    '.###bbbb###.',
    '.####bb####.',
    '############',
    '.##########.',
    '..########..',
    '...ff..ff...',
  ];
  const CHICK_PAL = { '#': '#ffd23f', o: '#000', b: '#ff8c42', f: '#ff8c42' };

  CG.register({
    id: 'road-hopper',
    title: 'Road Hopper',
    tagline: 'Hop a chick through traffic and across the river to the nests.',
    color: '#5ee35e',
    modes: CG.DIFFICULTY,
    controls: {
      touch: ['TAP TO HOP FORWARD', 'SWIPE TO HOP ANY WAY', 'RIDE LOGS, AVOID WATER'],
      keys: ['ARROW KEYS TO HOP', 'RIDE LOGS, AVOID WATER', 'FILL ALL FOUR NESTS'],
    },

    icon(g, w, h, u) {
      g.fillStyle = '#123a6b'; g.fillRect(0, 0, w, 44);
      g.fillStyle = '#8a5a2b'; g.fillRect(10, 8, 60, 14); g.fillRect(96, 26, 50, 14);
      g.fillStyle = '#2b2b38'; g.fillRect(0, 52, w, 56);
      g.fillStyle = '#4a4a5c'; for (let x = 4; x < w; x += 20) g.fillRect(x, 79, 10, 2);
      g.fillStyle = '#ff4d6d'; g.fillRect(20, 58, 30, 16);
      g.fillStyle = '#4ef0ff'; g.fillRect(110, 86, 30, 16);
      g.fillStyle = '#2a7a2a'; g.fillRect(0, 44, w, 8); g.fillRect(0, 108, w, 12);
      g.drawImage(u.sprite(CHICK, CHICK_PAL, 2), 68, 82);
    },

    create(api) {
      const { input, rand, randInt, pick } = api;
      let lanes, hop, nests, lives, score, level, timeLeft, bestRow, dead, deadT, clearT, msg, msgT, gem, gemT;

      function makeLanes() {
        lanes = {};
        const mult = api.diff(0.8, 1, 1.2) + (level - 1) * 0.14;
        Object.keys(LANES).forEach((k) => {
          const d = LANES[k], r = +k;
          const items = [];
          let x = rand(-2, 0) * C;
          const span = W + 8 * C;
          while (x < span) {
            const len = randInt(d.len[0], d.len[1]);
            items.push({ x, len, color: pick(CAR_COLORS), sink: d.kind === 'pad' && level >= 2 && Math.random() < 0.35 ? rand(0, 6) : -1 });
            x += (len + randInt(d.gap[0], d.gap[1])) * C;
          }
          lanes[r] = { kind: d.kind, dir: d.dir, speed: d.speed * mult, items, span: Math.max(x, span) };
        });
      }

      function reset() {
        level = 1; lives = api.diff(5, 3, 2); score = 0;
        nests = NEST_COLS.map(() => false);
        makeLanes();
        newHopper();
        msg = 'LEVEL 1'; msgT = 1.4;
        gem = -1; gemT = 6;
      }

      function newHopper() {
        hop = { col: 4, row: START_ROW, x: 4 * C + C / 2, y: rowY(START_ROW) + C / 2, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, face: 'up' };
        timeLeft = TIME;
        bestRow = START_ROW;
        dead = false; deadT = 0; clearT = 0;
      }

      // item position, wrapped into [-len*C, span)
      function itemX(lane, it) {
        let x = it.x % lane.span;
        if (x < -it.len * C) x += lane.span;
        return x - 3 * C;
      }

      function sunk(it) {
        if (it.sink < 0) return false;
        const ph = (it.sink + performance.now() / 1000) % 6;
        return ph > 4.6 && ph < 5.6; // under water for about a second
      }
      function sinking(it) {
        if (it.sink < 0) return false;
        const ph = (it.sink + performance.now() / 1000) % 6;
        return ph > 3.8 && ph < 6;
      }

      function die(why) {
        if (dead) return;
        dead = true; deadT = 1.1; msg = why; msgT = 1.1;
        lives--;
        api.sfx('die'); api.shake(4, 0.3);
      }

      function tryHop(dir) {
        if (hop.t < 1 || dead || clearT > 0) return;
        let dc = 0, dr = 0;
        if (dir === 'up') dr = -1; else if (dir === 'down') dr = 1; else if (dir === 'left') dc = -1; else dc = 1;
        const nr = hop.row + dr;
        if (nr > START_ROW || nr < 0) return;
        let nx = hop.x + dc * C;
        if (nx < C / 2 - 2 || nx > W - C / 2 + 2) return;
        // snap to the grid when hopping onto solid ground
        if (!LANES[nr] || LANES[nr].kind !== 'log' && LANES[nr].kind !== 'pad') nx = Math.round((nx - C / 2) / C) * C + C / 2;
        hop.fx = hop.x; hop.fy = hop.y; hop.tx = nx; hop.ty = rowY(nr) + C / 2;
        hop.row = nr; hop.t = 0; hop.face = dir;
        api.tone({ f: 520, f2: 760, d: 0.06, v: 0.25, type: 'square' });
      }

      function land() {
        const r = hop.row;
        if (r < bestRow) { score += 10 * (bestRow - r); bestRow = r; }
        if (r === 0) {
          const col = Math.floor(hop.x / C);
          const ni = NEST_COLS.indexOf(col);
          const ok = ni >= 0 && Math.abs(hop.x - (col * C + C / 2)) < 16 && !nests[ni];
          if (!ok) { die(ni >= 0 && nests[ni] ? 'NEST TAKEN!' : 'OUCH! HEDGE'); return; }
          nests[ni] = true;
          let pts = 50 + Math.floor(timeLeft) * 10;
          if (gem === ni) { pts += 200; gem = -1; msg = 'GEM +200'; msgT = 1; api.sfx('bonus'); } else api.sfx('point');
          score += pts;
          if (nests.every(Boolean)) {
            score += 1000;
            clearT = 2;
            msg = 'LEVEL CLEAR!'; msgT = 2;
            api.sfx('level');
          } else newHopper();
        }
      }

      function update(dt) {
        // move lanes
        Object.keys(lanes).forEach((k) => {
          const l = lanes[k];
          l.items.forEach((it) => { it.x += l.dir * l.speed * dt; if (it.x < 0) it.x += l.span; });
        });
        if (msgT > 0) msgT -= dt;
        gemT -= dt;
        if (gemT <= 0) {
          const open = nests.map((n, i) => (n ? -1 : i)).filter((i) => i >= 0);
          gem = gem < 0 && open.length ? pick(open) : -1;
          gemT = gem < 0 ? rand(4, 8) : 5;
        }

        if (clearT > 0) {
          clearT -= dt;
          if (clearT <= 0) {
            level++;
            nests = NEST_COLS.map(() => false);
            makeLanes();
            newHopper();
            msg = 'LEVEL ' + level; msgT = 1.4;
          }
          return;
        }

        if (dead) {
          deadT -= dt;
          if (deadT <= 0) {
            if (lives <= 0) { api.gameOver(score); return; }
            newHopper();
          }
          return;
        }

        // input
        // a swipe hops that way; a quick tap (no swipe) hops forward
        const p = input.pointer;
        if (p.justDown) swiped = false;
        const d = input.dirPressed();
        if (d) { tryHop(d); if (p.down || p.justUp) swiped = true; }
        if (p.justUp && !swiped && !d) tryHop('up');

        // hopping animation
        if (hop.t < 1) {
          hop.t = Math.min(1, hop.t + dt / 0.12);
          hop.x = hop.fx + (hop.tx - hop.fx) * hop.t;
          hop.y = hop.fy + (hop.ty - hop.fy) * hop.t;
          if (hop.t >= 1) land();
          if (dead || clearT > 0) return;
        }

        timeLeft -= dt;
        if (timeLeft <= 0) { die('OUT OF TIME'); return; }

        const lane = lanes[hop.row];
        if (!lane || hop.t < 1) return;
        if (lane.kind === 'car' || lane.kind === 'truck') {
          for (const it of lane.items) {
            const x = itemX(lane, it);
            if (hop.x + 12 > x + 3 && hop.x - 12 < x + it.len * C - 3) { die('SPLAT!'); return; }
          }
        } else {
          // river: must be standing on something
          let ride = null;
          for (const it of lane.items) {
            const x = itemX(lane, it);
            if (hop.x > x + 4 && hop.x < x + it.len * C - 4 && !sunk(it)) { ride = it; break; }
          }
          if (!ride) { die('SPLASH!'); return; }
          hop.x += lane.dir * lane.speed * dt;
          if (hop.x < C / 2 - 16 || hop.x > W - C / 2 + 16) { die('SWEPT AWAY!'); return; }
        }
      }
      let swiped = false;

      function drawCar(g, x, y, len, color, dir, truck) {
        const w = len * C - 6;
        g.fillStyle = color;
        g.fillRect(x + 3, y + 7, w, C - 14);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        if (truck) {
          const cab = dir > 0 ? x + 3 + w - 20 : x + 3;
          g.fillStyle = '#e8e8f0'; g.fillRect(dir > 0 ? x + 3 : x + 25, y + 7, w - 22, C - 14);
          g.fillStyle = color; g.fillRect(cab, y + 7, 20, C - 14);
          g.fillStyle = '#0d0d1c'; g.fillRect(dir > 0 ? cab + 12 : cab + 2, y + 11, 6, C - 22);
        } else {
          g.fillStyle = '#0d0d1c';
          g.fillRect(x + 3 + (dir > 0 ? w - 14 : 6), y + 11, 8, C - 22);
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3 + w / 2 - 4, y + 9, 8, C - 18);
        }
        g.fillStyle = '#000';
        g.fillRect(x + 8, y + 4, 8, 4); g.fillRect(x + w - 10, y + 4, 8, 4);
        g.fillRect(x + 8, y + C - 8, 8, 4); g.fillRect(x + w - 10, y + C - 8, 8, 4);
        g.fillStyle = dir > 0 ? '#fff6a0' : '#ff4d6d';
        g.fillRect(dir > 0 ? x + w + 1 : x + 3, y + 9, 2, 4); g.fillRect(dir > 0 ? x + w + 1 : x + 3, y + C - 13, 2, 4);
      }

      function draw(g, state) {
        const T = api.text;
        g.fillStyle = '#05050b'; g.fillRect(0, 0, W, H);
        // water
        g.fillStyle = '#123a6b'; g.fillRect(0, rowY(1), W, 5 * C);
        g.fillStyle = 'rgba(255,255,255,0.06)';
        const wt = performance.now() / 1000;
        for (let r = 1; r <= 5; r++) for (let x = (wt * 20 * (r % 2 ? 1 : -1)) % 40 - 40; x < W; x += 40) g.fillRect(x, rowY(r) + 18, 14, 2);
        // road
        g.fillStyle = '#2b2b38'; g.fillRect(0, rowY(7), W, 5 * C);
        g.fillStyle = '#4a4a5c';
        for (let r = 8; r <= 11; r++) for (let x = 6; x < W; x += 30) g.fillRect(x, rowY(r) - 1, 14, 2);
        // safe strips
        g.fillStyle = '#2a5a2a'; g.fillRect(0, rowY(MEDIAN_ROW), W, C); g.fillRect(0, rowY(START_ROW), W, C);
        g.fillStyle = '#3a7a3a';
        for (let x = 4; x < W; x += 16) { g.fillRect(x, rowY(MEDIAN_ROW) + 12, 3, 3); g.fillRect(x + 8, rowY(START_ROW) + 26, 3, 3); }
        // hedge + nests
        g.fillStyle = '#1d5a1d'; g.fillRect(0, rowY(0), W, C);
        g.fillStyle = '#2a7a2a'; for (let x = 0; x < W; x += 10) g.fillRect(x, rowY(0) + (x % 20 ? 4 : 0), 8, 6);
        NEST_COLS.forEach((c, i) => {
          const x = c * C, y = rowY(0);
          g.fillStyle = '#123a6b'; g.fillRect(x + 2, y + 6, C - 4, C - 6);
          g.fillStyle = '#8a5a2b'; g.fillRect(x + 6, y + 24, C - 12, 10); g.fillRect(x + 4, y + 28, C - 8, 6);
          if (nests[i]) g.drawImage(api.sprite(CHICK, CHICK_PAL, 2.5), x + 5, y + 6);
          else if (gem === i) {
            g.fillStyle = Math.floor(wt * 6) % 2 ? '#ff4fd8' : '#4ef0ff';
            g.beginPath(); g.moveTo(x + 20, y + 8); g.lineTo(x + 28, y + 16); g.lineTo(x + 20, y + 26); g.lineTo(x + 12, y + 16); g.fill();
          }
        });

        // lanes
        Object.keys(lanes).forEach((k) => {
          const l = lanes[k], y = rowY(+k);
          l.items.forEach((it) => {
            const x = itemX(l, it);
            if (x > W || x + it.len * C < 0) return;
            if (l.kind === 'log') {
              g.fillStyle = '#8a5a2b'; g.fillRect(x + 2, y + 6, it.len * C - 4, C - 12);
              g.fillStyle = '#6b4220'; for (let i = 0; i < it.len; i++) g.fillRect(x + i * C + 10, y + 14, 16, 3);
              g.fillStyle = '#b07a42'; g.fillRect(x + 2, y + 6, it.len * C - 4, 3);
            } else if (l.kind === 'pad') {
              const s = sunk(it), sk = sinking(it);
              for (let i = 0; i < it.len; i++) {
                const cx = x + i * C + C / 2, cy = y + C / 2;
                g.fillStyle = s ? 'rgba(46,160,80,0.25)' : sk && Math.floor(wt * 8) % 2 ? '#2a8a4a' : '#3cbf5a';
                g.beginPath(); g.arc(cx, cy, 15, 0.3, Math.PI * 2); g.lineTo(cx, cy); g.fill();
                if (!s) { g.fillStyle = '#ff9ecf'; g.fillRect(cx - 3, cy - 8, 6, 6); }
              }
            } else drawCar(g, x, y, it.len, it.color, l.dir, l.kind === 'truck');
          });
        });

        // hopper
        if (!dead || Math.floor(deadT * 10) % 2) {
          const lift = hop.t < 1 ? Math.sin(hop.t * Math.PI) * 6 : 0;
          const spr = api.sprite(CHICK, dead ? { '#': '#ff4d6d', o: '#000', b: '#fff', f: '#fff' } : CHICK_PAL, 2.5);
          g.save();
          g.translate(hop.x, hop.y - lift);
          const rot = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[hop.face];
          g.rotate(rot);
          g.drawImage(spr, -15, -13);
          g.restore();
        }

        // HUD
        T(g, String(score), 10, 12, 2, '#fff');
        T(g, 'LEVEL ' + level, W - 10, 12, 2, '#5ee35e', 'right');
        for (let i = 0; i < lives; i++) g.drawImage(api.sprite(CHICK, CHICK_PAL, 1.5), 10 + i * 24, 34);
        const by = rowY(ROWS) + 12;
        T(g, 'TIME', 10, by, 2, '#7d81a8');
        const frac = Math.max(0, timeLeft / TIME);
        g.fillStyle = '#1c1c34'; g.fillRect(70, by, W - 80, 14);
        g.fillStyle = frac < 0.25 ? '#ff4d6d' : '#5ee35e'; g.fillRect(70, by, (W - 80) * frac, 14);

        if (msgT > 0 && state === 'playing') {
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, rowY(MEDIAN_ROW) - 4, W, C + 8);
          T(g, msg, W / 2, rowY(MEDIAN_ROW) + 8, 3, dead ? '#ff4d6d' : '#ffd23f', 'center');
        }
      }

      return { reset, update, draw, peek: () => ({ hop, lives, score, level, nests, lanes, dead, tryHop, msg }) };
    },
  });
})();
