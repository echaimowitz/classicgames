/* BUG BLASTER - a long segmented bug winds down through a field of crystals.
   Shoot a segment and it splits in two (and leaves a crystal behind).
   Watch out for the spider that bounces through your patch. */
(function () {
  'use strict';
  const W = 360, H = 640;
  const CELL = 20, COLS = 18, ROWS = 28, TOP = 40;
  const ZONE = 22;                         // first row of the player zone
  const cx = (c) => c * CELL + CELL / 2;
  const cy = (r) => TOP + r * CELL + CELL / 2;

  const SHIP = [
    '...##...',
    '...##...',
    '..####..',
    '.#.##.#.',
    '########',
    '##.##.##',
    '#......#',
  ];
  const SPIDER = [
    '#..##..#',
    '.#.##.#.',
    '..####..',
    '########',
    '..####..',
    '.#....#.',
    '#......#',
  ];
  const CRYSTAL_COLORS = ['#3a2a6a', '#6a4ac8', '#a77bff', '#d4b8ff'];

  CG.register({
    id: 'bug-blaster',
    title: 'Bug Blaster',
    tagline: 'Split a winding bug into pieces before it reaches your patch.',
    color: '#a77bff',
    modes: CG.DIFFICULTY,
    controls: {
      touch: ['DRAG ANYWHERE TO MOVE', 'YOUR BLASTER FIRES ITSELF', 'HEADS ARE WORTH THE MOST'],
      keys: ['MOUSE OR ARROWS TO MOVE', 'YOUR BLASTER FIRES ITSELF', 'HEADS ARE WORTH THE MOST'],
    },

    icon(g, w, h, u) {
      const cols = ['#a77bff', '#6a4ac8', '#d4b8ff'];
      [[20, 20], [100, 14], [130, 50], [40, 64], [90, 80], [60, 36]].forEach(([x, y], i) => {
        g.fillStyle = cols[i % 3];
        g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y); g.lineTo(x, y + 7); g.lineTo(x - 6, y); g.fill();
      });
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i === 0 ? '#ff4fd8' : '#5ee35e';
        g.beginPath(); g.arc(112 - i * 12, 34, 6, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#fff'; g.fillRect(114, 31, 2, 2);
      g.fillStyle = '#ffd23f'; g.fillRect(79, 60, 2, 10);
      g.drawImage(u.sprite(SHIP, '#4ef0ff', 2), 72, 96);
    },

    create(api) {
      const { input, rand, randInt, clamp } = api;
      let crystals, segs, bullet, spider, spiderT, ship, lives, score, wave, dead, deadT, msg, msgT, bits, anchor, nextLifeAt;

      const key = (c, r) => r * COLS + c;
      const hasCrystal = (c, r) => crystals.has(key(c, r));

      function seedCrystals(n) {
        for (let i = 0; i < n; i++) {
          const c = randInt(0, COLS - 1), r = randInt(2, ZONE - 2);
          crystals.set(key(c, r), 3);
        }
      }

      const speed = () => Math.min(api.diff(5.5, 7, 8.5) + wave * 0.7, api.diff(11, 13, 15)); // cells per second

      function spawnBug() {
        segs = [];
        const n = 10;
        let leader = null;
        for (let i = 0; i < n; i++) {
          const s = { c: 9 - i, r: 0, fc: 9 - i, fr: 0, dir: 1, vdir: 1, t: 1, head: i === 0, leader };
          segs.push(s); leader = s;
        }
        // extra lone heads from wave 3
        for (let i = 0; i < Math.min(wave - 2, 4); i++) {
          const c = randInt(0, COLS - 1);
          segs.push({ c, r: randInt(0, 2), fc: c, fr: 0, dir: Math.random() < 0.5 ? 1 : -1, vdir: 1, t: 1, head: true, leader: null });
        }
      }

      function reset() {
        crystals = new Map();
        seedCrystals(42);
        lives = api.diff(5, 3, 2); score = 0; wave = 1; nextLifeAt = 12000;
        ship = { x: W / 2, y: cy(ROWS - 2) };
        bullet = null; spider = null; spiderT = rand(5, 9);
        bits = [];
        dead = false; deadT = 0;
        spawnBug();
        msg = 'WAVE 1'; msgT = 1.2;
      }

      // Advance one segment to its next cell.
      function stepSeg(s) {
        s.fc = s.c; s.fr = s.r;
        const nc = s.c + s.dir;
        const blocked = nc < 0 || nc >= COLS || hasCrystal(nc, s.r);
        if (!blocked) { s.c = nc; return; }
        // turn: drop (or climb, once in the player zone) one row and reverse
        let nr = s.r + s.vdir;
        if (nr >= ROWS) { s.vdir = -1; nr = s.r - 1; }
        else if (nr < ZONE && s.vdir < 0) { s.vdir = 1; nr = s.r + 1; }
        s.r = nr;
        s.dir = -s.dir;
      }

      const segPos = (s) => ({ x: cx(s.fc) + (cx(s.c) - cx(s.fc)) * s.t, y: cy(s.fr) + (cy(s.r) - cy(s.fr)) * s.t });

      function addScore(n) {
        score += n;
        if (score >= nextLifeAt) { nextLifeAt += 12000; lives++; api.sfx('life'); }
      }

      function pop(x, y, color, n) {
        for (let i = 0; i < (n || 10); i++) bits.push({ x, y, vx: rand(-110, 110), vy: rand(-110, 110), t: rand(0.25, 0.5), c: color });
      }

      function killSeg(s) {
        const p = segPos(s);
        segs.splice(segs.indexOf(s), 1);
        segs.forEach((o) => { if (o.leader === s) { o.leader = null; o.head = true; } });
        addScore(s.head ? 100 : 10);
        // leave a crystal where it died
        const c = clamp(Math.round((p.x - CELL / 2) / CELL), 0, COLS - 1), r = clamp(Math.round((p.y - TOP - CELL / 2) / CELL), 0, ROWS - 1);
        if (r < ROWS - 1) crystals.set(key(c, r), 3);
        pop(p.x, p.y, s.head ? '#ff4fd8' : '#5ee35e');
        api.sfx('hit');
      }

      function die() {
        dead = true; deadT = 1.6; lives--;
        pop(ship.x, ship.y, '#4ef0ff', 30);
        api.sfx('die'); api.shake(6, 0.4);
        msg = lives > 0 ? 'OUCH!' : 'GAME OVER'; msgT = 1.6;
      }

      function update(dt) {
        for (let i = bits.length - 1; i >= 0; i--) {
          const b = bits[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt;
          if (b.t <= 0) bits.splice(i, 1);
        }
        if (msgT > 0) msgT -= dt;

        if (dead) {
          deadT -= dt;
          if (deadT <= 0) {
            if (lives <= 0) { api.gameOver(score); return; }
            // regrow damaged crystals, clear the patch, and send in a fresh bug
            crystals.forEach((v, k) => crystals.set(k, 3));
            spider = null; spiderT = rand(5, 9); bullet = null;
            dead = false;
            ship = { x: W / 2, y: cy(ROWS - 2) };
            spawnBug();
          }
          return;
        }

        // ---- ship movement
        const p = input.pointer;
        const minY = TOP + ZONE * CELL + 8, maxY = TOP + ROWS * CELL - 8;
        if (p.type === 'mouse') {
          if (p.moved) { ship.x = p.x; ship.y = p.y; }
        } else if (p.down) {
          // relative drag: your finger never hides the ship
          if (p.justDown || !anchor) anchor = { x: p.x, y: p.y };
          ship.x += (p.x - anchor.x) * 1.3; ship.y += (p.y - anchor.y) * 1.3;
          anchor = { x: p.x, y: p.y };
        } else anchor = null;
        ship.x += input.axisX() * 260 * dt; ship.y += input.axisY() * 260 * dt;
        ship.x = clamp(ship.x, 8, W - 8); ship.y = clamp(ship.y, minY, maxY);

        // ---- auto-fire
        if (!bullet) { bullet = { x: ship.x, y: ship.y - 10 }; api.tone({ f: 1400, f2: 900, d: 0.03, v: 0.08, type: 'square' }); }
        bullet.y -= 900 * dt;
        if (bullet.y < TOP) bullet = null;

        // ---- bullet vs crystal
        if (bullet) {
          const c = Math.floor(bullet.x / CELL), r = Math.floor((bullet.y - TOP) / CELL);
          if (r >= 0 && r < ROWS && hasCrystal(c, r)) {
            const k = key(c, r), hp = crystals.get(k) - 1;
            if (hp <= 0) { crystals.delete(k); addScore(1); pop(cx(c), cy(r), '#a77bff', 6); } else crystals.set(k, hp);
            bullet = null;
            api.sfx('wall');
          }
        }

        // ---- bug movement
        const sp = speed();
        for (const s of segs) {
          s.t += sp * dt * (s.r >= ZONE ? 1.15 : 1);
          if (s.t >= 1) { s.t -= 1; stepSeg(s); }
        }

        // ---- bullet vs bug
        if (bullet) {
          for (const s of segs) {
            const q = segPos(s);
            if (Math.abs(q.x - bullet.x) < 10 && Math.abs(q.y - bullet.y) < 11) { killSeg(s); bullet = null; break; }
          }
        }

        // ---- spider
        spiderT -= dt;
        if (!spider && spiderT <= 0) {
          const fromLeft = Math.random() < 0.5;
          spider = { x: fromLeft ? -16 : W + 16, y: TOP + (ZONE - 2) * CELL, vx: (fromLeft ? 1 : -1) * rand(60, 90 + wave * 6), vy: rand(100, 150) };
          api.tone({ f: 200, f2: 300, d: 0.3, v: 0.15, type: 'triangle' });
        }
        if (spider) {
          spider.x += spider.vx * dt; spider.y += spider.vy * dt;
          const top = TOP + (ZONE - 3) * CELL, bot = TOP + ROWS * CELL - 10;
          if (spider.y < top) { spider.y = top; spider.vy = Math.abs(spider.vy); }
          if (spider.y > bot) { spider.y = bot; spider.vy = -Math.abs(spider.vy) * rand(0.8, 1.2); }
          if (Math.random() < dt * 1.2) spider.vy = -spider.vy;
          // munch crystals
          const c = Math.floor(spider.x / CELL), r = Math.floor((spider.y - TOP) / CELL);
          if (c >= 0 && c < COLS && hasCrystal(c, r)) crystals.delete(key(c, r));
          if (spider.x < -30 || spider.x > W + 30) { spider = null; spiderT = rand(4, 8); }
          else if (bullet && Math.abs(bullet.x - spider.x) < 14 && Math.abs(bullet.y - spider.y) < 10) {
            const d = Math.hypot(spider.x - ship.x, spider.y - ship.y);
            const pts = d < 60 ? 900 : d < 120 ? 600 : 300;
            addScore(pts);
            pop(spider.x, spider.y, '#ff8c42', 16);
            msg = '+' + pts; msgT = 0.8;
            spider = null; spiderT = rand(4, 8); bullet = null;
            api.sfx('bonus');
          } else if (Math.abs(spider.x - ship.x) < 14 && Math.abs(spider.y - ship.y) < 12) { die(); return; }
        }

        // ---- bug vs ship
        for (const s of segs) {
          const q = segPos(s);
          if (Math.abs(q.x - ship.x) < 13 && Math.abs(q.y - ship.y) < 13) { die(); return; }
        }

        // ---- wave cleared
        if (!segs.length) {
          wave++;
          addScore(500);
          msg = 'WAVE ' + wave; msgT = 1.2;
          api.sfx('level');
          if (crystals.size < 30) seedCrystals(10);
          spawnBug();
        }
      }

      function draw(g, state) {
        const T = api.text;
        g.fillStyle = '#07060f'; g.fillRect(0, 0, W, H);
        // player zone tint
        g.fillStyle = 'rgba(78,240,255,0.04)'; g.fillRect(0, TOP + ZONE * CELL, W, (ROWS - ZONE) * CELL);
        g.fillStyle = 'rgba(78,240,255,0.15)'; g.fillRect(0, TOP + ZONE * CELL, W, 1);

        // crystals
        crystals.forEach((hp, k) => {
          const c = k % COLS, r = Math.floor(k / COLS), x = cx(c), y = cy(r), s = 3 + hp * 2.3;
          g.fillStyle = CRYSTAL_COLORS[hp];
          g.beginPath(); g.moveTo(x, y - s - 1); g.lineTo(x + s * 0.8, y); g.lineTo(x, y + s + 1); g.lineTo(x - s * 0.8, y); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 1, y - s + 2, 2, s);
        });

        // the bug
        const wig = performance.now() / 90;
        segs.forEach((s, i) => {
          const q = segPos(s);
          g.fillStyle = s.head ? '#ff4fd8' : '#5ee35e';
          g.beginPath(); g.arc(q.x, q.y, 8, 0, Math.PI * 2); g.fill();
          g.fillStyle = s.head ? '#ffb3f0' : '#a8f5a8';
          g.fillRect(q.x - 3, q.y - 5, 3, 3);
          // little legs
          g.fillStyle = s.head ? '#ff4fd8' : '#3aa83a';
          const l = Math.sin(wig + i) * 2;
          g.fillRect(q.x - 6 + l, q.y + 7, 2, 3); g.fillRect(q.x + 4 - l, q.y + 7, 2, 3);
          if (s.head) { g.fillStyle = '#000'; g.fillRect(q.x + (s.dir > 0 ? 2 : -4), q.y - 2, 2, 2); }
        });

        if (spider) g.drawImage(api.sprite(SPIDER, '#ff8c42', 2), spider.x - 8, spider.y - 7);
        if (bullet) { g.fillStyle = '#ffd23f'; g.fillRect(bullet.x - 1, bullet.y - 6, 2, 10); }
        if (!dead) g.drawImage(api.sprite(SHIP, '#4ef0ff', 2), ship.x - 8, ship.y - 7);
        bits.forEach((b) => { g.fillStyle = b.c; g.fillRect(b.x - 1.5, b.y - 1.5, 3, 3); });

        // HUD
        T(g, String(score), 10, 12, 2, '#fff');
        T(g, 'WAVE ' + wave, W / 2, 12, 2, '#a77bff', 'center');
        for (let i = 0; i < Math.min(lives, 6); i++) g.drawImage(api.sprite(SHIP, '#4ef0ff', 1.5), W - 20 - i * 16, 12);
        if (msgT > 0 && state === 'playing') T(g, msg, W / 2, 280, msg.length > 6 ? 4 : 3, msg === 'GAME OVER' || msg === 'OUCH!' ? '#ff4d6d' : '#ffd23f', 'center');
      }

      return { reset, update, draw, peek: () => ({ ship, segs, spider, lives, score, wave, crystals }) };
    },
  });
})();
