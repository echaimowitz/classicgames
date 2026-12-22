/* NUMBER RAIN - math problems fall like raindrops. Type the answer to pop
   them before they reach the pond. Pop 10 to go up a level: the numbers get
   bigger and the rain gets faster. Five kinds of math to choose from. */
(function () {
  'use strict';
  const W = 360, H = 640;
  const POND = 392;                      // water line
  const PAD_Y = 458, KEY_W = 112, KEY_H = 42, KEY_GAP = 4;
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'OK'];
  const keyRect = (i) => ({ x: 6 + (i % 3) * (KEY_W + KEY_GAP), y: PAD_Y + Math.floor(i / 3) * (KEY_H + KEY_GAP), w: KEY_W, h: KEY_H });

  const MODES = [
    { id: 'add', label: '+  ADDITION', sub: 'START WITH SUMS TO 18' },
    { id: 'sub', label: '-  SUBTRACTION', sub: 'TAKE AWAY, NEVER BELOW ZERO' },
    { id: 'mul', label: '×  TIMES TABLES', sub: 'FROM 2× ALL THE WAY TO 12×' },
    { id: 'div', label: '÷  DIVISION', sub: 'ALWAYS COMES OUT EVEN' },
    { id: 'mix', label: 'MIX IT UP', sub: 'ALL FOUR, SHUFFLED' },
  ];

  CG.register({
    id: 'number-rain',
    title: 'Number Rain',
    category: 'puzzle',
    tagline: 'Math problems rain down. Type the answers to pop them before they splash!',
    color: '#4ecbff',
    modes: MODES,
    modesTitle: 'CHOOSE YOUR MATH',
    controls: {
      touch: ['TAP THE ANSWER ON THE KEYPAD'],
      keys: ['TYPE THE ANSWER, ENTER = OK'],
    },

    icon(g, w, h, u) {
      g.fillStyle = '#0a1830'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(120,180,255,0.3)';
      for (let i = 0; i < 14; i++) g.fillRect((i * 37) % w, (i * 23) % 80, 1, 8);
      const drop = (x, y, txt, c) => {
        g.fillStyle = c; g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(x - 9, y - 14); g.lineTo(x, y - 28); g.lineTo(x + 9, y - 14); g.fill();
        u.text(g, txt, x, y - 5, 1.5, '#fff', 'center');
      };
      drop(46, 42, '7+5', '#2a7ad8'); drop(116, 30, '3×4', '#4ecbff'); drop(84, 74, '9-2', '#2a7ad8');
      g.fillStyle = '#1a5aa8'; g.fillRect(0, 100, w, 20);
      g.fillStyle = '#4ecbff'; for (let x = 0; x < w; x += 16) g.fillRect(x, 100, 10, 3);
    },

    create(api) {
      const { input, rand, randInt, pick } = api;
      let drops, typed, lives, score, level, popped, combo, spawnT, flashBad, shakeIn, banner, bannerT, rain, ripples, overT, okHot;

      function makeProblem(kind, L) {
        if (kind === 'mix') kind = pick(['add', 'sub', 'mul', 'div']);
        let a, b, ans, op;
        if (kind === 'add') {
          op = '+';
          if (L <= 1) { a = randInt(0, 9); b = randInt(0, 9); }
          else if (L === 2) { a = randInt(5, 15); b = randInt(1, 9); }
          else if (L === 3) { a = randInt(10, 40); b = randInt(2, 9); }
          else if (L === 4) { a = randInt(10, 50); b = randInt(10, 40); }
          else { a = randInt(20, 99); b = randInt(10, 99); }
          ans = a + b;
        } else if (kind === 'sub') {
          op = '-';
          if (L <= 1) { b = randInt(0, 9); ans = randInt(0, 9); }
          else if (L === 2) { b = randInt(1, 9); ans = randInt(2, 12); }
          else if (L === 3) { b = randInt(2, 9); ans = randInt(5, 40); }
          else if (L === 4) { b = randInt(10, 40); ans = randInt(5, 50); }
          else { b = randInt(10, 99); ans = randInt(5, 99); }
          a = ans + b;
        } else if (kind === 'mul') {
          op = '×';
          const top = [5, 6, 9, 10, 12][Math.min(4, L - 1)];
          a = randInt(L <= 1 ? 1 : 2, top); b = randInt(L <= 1 ? 1 : 2, Math.min(top, L <= 2 ? 6 : top));
          if (Math.random() < 0.5) [a, b] = [b, a];
          ans = a * b;
        } else {
          op = '÷';
          const top = [5, 6, 9, 10, 12][Math.min(4, L - 1)];
          b = randInt(L <= 1 ? 1 : 2, top); ans = randInt(L <= 1 ? 1 : 2, top);
          a = b * ans;
        }
        return { text: a + op + b, ans };
      }

      function spawn() {
        const p = makeProblem(api.mode() || 'add', level);
        const wdt = api.textWidth(p.text, 2.5) + 24;
        // keep new drops from overlapping ones that are still high up
        let x = 0;
        for (let tries = 0; tries < 12; tries++) {
          x = rand(wdt / 2 + 6, W - wdt / 2 - 6);
          if (!drops.some((d) => d.y < 120 && Math.abs(d.x - x) < (d.w + wdt) / 2 + 6)) break;
        }
        drops.push({ x, y: -30, w: wdt, text: p.text, ans: p.ans, vy: fallSpeed() * rand(0.85, 1.15), wob: rand(0, 6), born: 0 });
      }
      const fallSpeed = () => 16 + level * 5;
      const spawnGap = () => Math.max(1.3, 4.2 - level * 0.35);

      function reset() {
        drops = []; typed = ''; lives = 3; score = 0; level = 1; popped = 0; combo = 0;
        spawnT = 0.6; flashBad = 0; shakeIn = 0; banner = 'LEVEL 1'; bannerT = 1.4; overT = 0; okHot = false;
        ripples = [];
        rain = [];
        for (let i = 0; i < 40; i++) rain.push({ x: rand(0, W), y: rand(0, POND), s: rand(200, 320) });
      }

      function popDrop(d) {
        drops.splice(drops.indexOf(d), 1);
        combo++;
        const pts = 10 * level * Math.min(combo, 5);
        score += pts;
        popped++;
        api.fx.burst(d.x, d.y, { colors: ['#4ecbff', '#c8f0ff', '#ffffff'], n: 16, speed: 170 });
        api.fx.popup(d.x, d.y - 26, combo > 1 ? '+' + pts + ' ×' + Math.min(combo, 5) : '+' + pts, combo > 2 ? '#ffd23f' : '#fff', 2);
        api.tone({ f: 600 + Math.min(combo, 8) * 80, f2: 1200 + Math.min(combo, 8) * 80, d: 0.09, v: 0.3, type: 'square' });
        if (popped % 10 === 0) {
          level++;
          banner = 'LEVEL ' + level + '!'; bannerT = 1.6;
          api.sfx('level');
          api.fx.flash('#4ecbff', 0.25);
        }
      }

      function wrong() {
        combo = 0; flashBad = 0.35; shakeIn = 0.3;
        api.sfx('wall');
        typed = '';
      }

      /** Check what's typed: pop a match if it can't be the start of a longer answer. */
      function check(force) {
        if (!typed) return;
        const v = +typed;
        const matches = drops.filter((d) => d.ans === v).sort((a, b) => b.y - a.y);
        const longer = drops.some((d) => String(d.ans).length > typed.length && String(d.ans).startsWith(typed));
        if (matches.length && (force || !longer)) { popDrop(matches[0]); typed = ''; return; }
        if (force || !longer && !matches.length) wrong();
      }

      function press(k) {
        if (k === 'DEL') { typed = typed.slice(0, -1); api.sfx('blip'); return; }
        if (k === 'OK') { check(true); return; }
        if (typed.length >= 4) return;
        typed += k;
        api.tone({ f: 500 + (+k) * 30, d: 0.04, v: 0.2, type: 'triangle' });
        check(false);
      }

      function update(dt) {
        rain.forEach((r) => { r.y += r.s * dt; if (r.y > POND) { r.y = rand(-40, 0); r.x = rand(0, W); } });
        for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t > 0.8) ripples.splice(i, 1); }
        if (flashBad > 0) flashBad -= dt;
        if (shakeIn > 0) shakeIn -= dt;
        if (bannerT > 0) bannerT -= dt;
        if (overT > 0) { overT -= dt; if (overT <= 0) api.gameOver(score); return; }

        // keypad (touch / mouse) and keyboard
        const p = input.pointer;
        if (p.moved && p.type === 'mouse') okHot = null;
        if (p.justDown) KEYS.forEach((k, i) => { const r = keyRect(i); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { press(k); pressedKey = i; pressedT = 0.12; } });
        for (let d = 0; d <= 9; d++) if (input.hit('Digit' + d, 'Numpad' + d)) press(String(d));
        if (input.hit('Backspace')) press('DEL');
        if (input.hit('Enter', 'NumpadEnter', 'Space')) press('OK');
        if (pressedT > 0) pressedT -= dt;

        spawnT -= dt;
        if (spawnT <= 0 && drops.length < 4 + Math.floor(level / 2)) { spawn(); spawnT = spawnGap() * rand(0.8, 1.2); }
        if (!drops.length && spawnT > 0.6) spawnT = 0.6; // never leave the sky empty for long

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.born += dt;
          d.y += d.vy * dt;
          if (d.y > POND - 4) {
            drops.splice(i, 1);
            lives--; combo = 0;
            ripples.push({ x: d.x, t: 0 });
            api.sfx('miss'); api.shake(4, 0.25);
            api.fx.burst(d.x, POND, { color: '#4ecbff', n: 18, speed: 150, up: 120 });
            api.fx.popup(d.x, POND - 30, d.text + '=' + d.ans, '#ff4d6d', 2);
            if (lives <= 0) { overT = 1.4; banner = 'SPLASH!'; bannerT = 1.4; return; }
          }
        }
      }
      let pressedKey = -1, pressedT = 0;

      function draw(g, state) {
        const T = api.text, now = performance.now() / 1000;
        // stormy sky
        const grd = g.createLinearGradient(0, 0, 0, POND);
        grd.addColorStop(0, '#0a1024'); grd.addColorStop(1, '#16305a');
        g.fillStyle = grd; g.fillRect(0, 0, W, POND);
        g.fillStyle = 'rgba(140,190,255,0.25)';
        rain.forEach((r) => g.fillRect(r.x, r.y, 1, 9));
        // clouds
        g.fillStyle = '#1c2a48';
        for (let i = 0; i < 6; i++) { const x = (i * 72 + now * 8) % (W + 80) - 60; g.fillRect(x, 34 + (i % 2) * 8, 70, 18); g.fillRect(x + 14, 26 + (i % 2) * 8, 40, 10); }

        // drops
        drops.forEach((d) => {
          const danger = d.y > POND - 110;
          const x = d.x + Math.sin(now * 2 + d.wob) * 3, y = d.y, s = Math.min(1, d.born * 4);
          const r = d.w / 2;
          g.save(); g.translate(x, y); g.scale(s, s);
          g.fillStyle = danger ? '#d84a6a' : '#2a7ad8';
          g.beginPath(); g.ellipse(0, 0, r, 20, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.moveTo(-10, -16); g.lineTo(0, -34); g.lineTo(10, -16); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-r * 0.6, -12, 6, 8);
          T(g, d.text, 0, -8, 2.5, '#fff', 'center');
          g.restore();
        });

        // pond
        g.fillStyle = '#1a5aa8'; g.fillRect(0, POND, W, PAD_Y - POND);
        g.fillStyle = '#4ecbff';
        for (let x = 0; x < W; x += 6) g.fillRect(x, POND + Math.sin(x / 18 + now * 3) * 2, 6, 3);
        ripples.forEach((rp) => {
          g.strokeStyle = 'rgba(200,240,255,' + (0.8 - rp.t) + ')'; g.lineWidth = 2;
          g.beginPath(); g.ellipse(rp.x, POND + 6, 10 + rp.t * 50, 3 + rp.t * 8, 0, 0, Math.PI * 2); g.stroke();
        });

        // answer box
        const ix = shakeIn > 0 ? Math.sin(shakeIn * 60) * 6 : 0;
        g.fillStyle = flashBad > 0 ? '#5a1a2a' : '#0d2a50'; g.fillRect(70 + ix, POND + 14, 220, 40);
        g.fillStyle = flashBad > 0 ? '#ff4d6d' : '#4ecbff';
        g.fillRect(70 + ix, POND + 14, 220, 2); g.fillRect(70 + ix, POND + 52, 220, 2); g.fillRect(70 + ix, POND + 14, 2, 40); g.fillRect(288 + ix, POND + 14, 2, 40);
        const cursor = Math.floor(now * 2) % 2 ? '_' : '';
        T(g, typed ? typed + cursor : (flashBad > 0 ? 'NOPE!' : cursor || ' '), W / 2 + ix, POND + 23, 3, flashBad > 0 ? '#ff4d6d' : '#fff', 'center');
        // lives (left) and combo (right) in the pond
        for (let i = 0; i < 3; i++) T(g, '@', 14 + i * 16, POND + 28, 2, i < lives ? '#ff4d6d' : '#0d2a50');
        if (combo > 1) T(g, '×' + Math.min(combo, 5), W - 14, POND + 28, 2, '#ffd23f', 'right');

        // keypad
        g.fillStyle = '#081830'; g.fillRect(0, PAD_Y - 4, W, H - PAD_Y + 4);
        KEYS.forEach((k, i) => {
          const r = keyRect(i), down = pressedT > 0 && pressedKey === i;
          const ok = k === 'OK', del = k === 'DEL';
          g.fillStyle = down ? '#4ecbff' : ok ? '#1d5a3a' : del ? '#3a1d2a' : '#12305a';
          g.fillRect(r.x, r.y + (down ? 2 : 0), r.w, r.h - (down ? 2 : 0));
          if (!down) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(r.x, r.y + r.h - 4, r.w, 4); }
          T(g, k, r.x + r.w / 2, r.y + r.h / 2 - (k.length > 1 ? 6 : 9) + (down ? 1 : 0), k.length > 1 ? 2 : 3, down ? '#000' : ok ? '#5ee35e' : del ? '#ff4d6d' : '#fff', 'center');
        });

        // HUD
        T(g, String(score), 10, 8, 2, '#fff');
        T(g, 'LEVEL ' + level, W - 10, 8, 2, '#4ecbff', 'right');
        if (bannerT > 0 && state === 'playing') {
          const a = Math.min(1, bannerT * 2);
          g.globalAlpha = a;
          T(g, banner, W / 2, 170 - (1 - a) * 20, 4, banner === 'SPLASH!' ? '#ff4d6d' : '#ffd23f', 'center');
          g.globalAlpha = 1;
        }
      }

      return { reset, update, draw, peek: () => ({ drops, typed, lives, score, level, press }) };
    },
  });
})();
