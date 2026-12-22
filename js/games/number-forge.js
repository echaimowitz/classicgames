/* NUMBER FORGE - smash numbers together to hit the target.
   Tap a number, tap + - × ÷, tap another number: they melt into one new
   number. Use every number and finish on the target! Every puzzle is
   checked by a solver so it always has an answer. Beat the clock: each
   solve adds time, skipping costs time. */
(function () {
  'use strict';
  const W = 360;

  // ---- fractions (some hard puzzles need them in the middle) --------------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const frac = (n, d) => { if (d < 0) { n = -n; d = -d; } const k = gcd(n, d); return { n: n / k, d: d / k }; };
  function apply(a, op, b) {
    if (op === '+') return frac(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === '-') return frac(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === '×') return frac(a.n * b.n, a.d * b.d);
    if (!b.n) return null;
    return frac(a.n * b.d, a.d * b.n);
  }
  const show = (f) => (f.d === 1 ? String(f.n) : f.n + '/' + f.d);

  /** Count ways to reach target (stops at cap). intOnly: every step must be a whole number >= 0. */
  function solutions(nums, target, intOnly, cap) {
    let count = 0;
    const OPS = ['+', '-', '×', '÷'];
    (function rec(list) {
      if (count >= cap) return;
      if (list.length === 1) { if (list[0].d === 1 && list[0].n === target) count++; return; }
      for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        for (const op of OPS) {
          if ((op === '+' || op === '×') && j < i) continue; // order doesn't matter
          const r = apply(list[i], op, list[j]);
          if (!r) continue;
          if (intOnly && (r.d !== 1 || r.n < 0)) continue;
          const rest = list.filter((_, k) => k !== i && k !== j);
          rest.push(r);
          rec(rest);
          if (count >= cap) return;
        }
      }
    })(nums.map((x) => frac(x, 1)));
    return count;
  }
  /** Every whole-number value reachable using all the numbers. */
  function reachable(nums) {
    const out = new Set();
    (function rec(list) {
      if (list.length === 1) { if (list[0].d === 1) out.add(list[0].n); return; }
      for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        for (const op of ['+', '-', '×', '÷']) {
          const r = apply(list[i], op, list[j]);
          if (!r || r.d !== 1 || r.n < 0) continue;
          rec(list.filter((_, k) => k !== i && k !== j).concat([r]));
        }
      }
    })(nums.map((x) => frac(x, 1)));
    return out;
  }

  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const MODES = [
    { id: 'ten', label: 'MAKE 10', sub: '3 NUMBERS FROM 1 TO 9', time: 120 },
    { id: 'twentyfour', label: 'MAKE 24', sub: '4 NUMBERS, ALWAYS WHOLE STEPS', time: 120 },
    { id: 'mystery', label: 'MOVING TARGET', sub: 'A NEW TARGET EVERY PUZZLE', time: 120 },
    { id: 'master', label: 'MASTER 24', sub: 'TRICKY ONES, MAYBE FRACTIONS!', time: 150 },
  ];
  function makePuzzle(mode) {
    for (let tries = 0; tries < 5000; tries++) {
      if (mode === 'ten') {
        const nums = [ri(1, 9), ri(1, 9), ri(1, 9)];
        if (solutions(nums, 10, true, 1)) return { nums, target: 10 };
      } else if (mode === 'twentyfour') {
        const nums = [ri(1, 9), ri(1, 9), ri(1, 9), ri(1, 9)];
        if (solutions(nums, 24, true, 1)) return { nums, target: 24 };
      } else if (mode === 'mystery') {
        const nums = [ri(1, 12), ri(1, 12), ri(1, 9), ri(1, 9)];
        const vals = [...reachable(nums)].filter((v) => v >= 12 && v <= 99);
        if (vals.length) return { nums, target: vals[Math.floor(Math.random() * vals.length)] };
      } else {
        const nums = [ri(1, 13), ri(1, 13), ri(1, 13), ri(1, 13)];
        const ways = solutions(nums, 24, false, 7);
        if (ways >= 1 && ways <= 6) return { nums, target: 24 };
      }
    }
    return { nums: [4, 6, 1, 1], target: 24 };
  }

  CG.register({
    id: 'number-forge',
    title: 'Number Forge',
    category: 'puzzle',
    tagline: 'Smash numbers together with + - × ÷ to hit the target. Make 24 and more!',
    color: '#ff5f7e',
    modes: MODES,
    modesTitle: 'CHOOSE A CHALLENGE',
    controls: {
      touch: ['TAP A NUMBER, A SIGN, A NUMBER', 'USE ALL NUMBERS TO HIT THE TARGET'],
      keys: ['1-5 PICK, + - * / SIGN, Z UNDO', 'USE ALL NUMBERS TO HIT THE TARGET'],
    },

    icon(g, w, h, u) {
      g.fillStyle = '#1a0c14'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff5f7e'; g.beginPath(); g.arc(w / 2, 34, 26, 0, Math.PI * 2); g.fill();
      u.text(g, '24', w / 2, 24, 3, '#fff', 'center');
      const tile = (x, y, v) => { g.fillStyle = '#ffd23f'; g.fillRect(x, y, 30, 30); g.fillStyle = '#c8941a'; g.fillRect(x, y + 26, 30, 4); u.text(g, v, x + 15, y + 8, 2, '#3a2000', 'center'); };
      tile(14, 74, '8'); tile(52, 74, '3'); tile(98, 74, '4'); tile(136, 74, '2');
      u.text(g, '×', 89, 80, 2, '#fff', 'center');
    },

    create(api) {
      const { input, lerp } = api;
      let puz, tiles, sel, op, history, clock, score, solved, streak, puzT, state2, stateT, bad, nextId, pressed, pressedT;

      const OPS = ['+', '-', '×', '÷'];
      const OP_R = OPS.map((o, i) => ({ o, x: 14 + i * 84, y: 432, w: 76, h: 64 }));
      const TOOLS = [{ k: 'UNDO', x: 14, y: 512, w: 104, h: 44 }, { k: 'RESET', x: 128, y: 512, w: 104, h: 44 }, { k: 'SKIP', x: 242, y: 512, w: 104, h: 44 }];
      const TILE = 92;

      function slots(k) {
        const pos = [];
        const rows = k <= 3 ? [k] : k === 4 ? [2, 2] : [3, 2];
        rows.forEach((cnt, r) => {
          const tot = cnt * TILE + (cnt - 1) * 16;
          for (let i = 0; i < cnt; i++) pos.push({ x: W / 2 - tot / 2 + i * (TILE + 16), y: (rows.length === 1 ? 260 : 196 + r * (TILE + 18)) });
        });
        return pos;
      }
      function relayout() { slots(tiles.length).forEach((p, i) => { tiles[i].tx = p.x; tiles[i].ty = p.y; }); }

      function newPuzzle() {
        puz = makePuzzle(api.mode() || 'twentyfour');
        tiles = puz.nums.map((v) => ({ id: nextId++, v: frac(v, 1), x: W / 2 - TILE / 2, y: 700, s: 0 }));
        relayout();
        tiles.forEach((t, i) => { t.x = t.tx; t.y = t.ty + 60; t.s = 0; t.delay = i * 0.06; });
        sel = -1; op = null; history = []; puzT = 0; state2 = 'play'; stateT = 0;
      }

      function reset() {
        nextId = 1;
        const m = MODES.find((q) => q.id === api.mode()) || MODES[1];
        clock = m.time; score = 0; solved = 0; streak = 0; bad = 0; pressedT = 0;
        newPuzzle();
      }

      function snapshot() { return tiles.map((t) => ({ id: t.id, v: t.v })); }
      function restore(snap) {
        tiles = snap.map((q) => Object.assign({ x: W / 2, y: 330, s: 1 }, tiles.find((t) => t.id === q.id) || {}, q));
        relayout();
        sel = -1; op = null;
      }

      function tapTile(i) {
        if (state2 !== 'play') return;
        if (sel < 0 || op === null) { sel = sel === i ? -1 : i; api.tone({ f: 440, d: 0.04, v: 0.2, type: 'triangle' }); return; }
        if (i === sel) { sel = -1; op = null; return; }
        const a = tiles[sel], b = tiles[i];
        const r = apply(a.v, op, b.v);
        if (!r) { bad = 0.35; api.sfx('wall'); api.fx.popup(b.x + TILE / 2, b.y - 10, "CAN'T ÷ 0", '#ff4d6d', 2); op = null; return; }
        history.push(snapshot());
        const nt = { id: nextId++, v: r, x: b.x, y: b.y, s: 1.35 };
        // merge animation: A slides into B, a flash, the new number pops
        api.fx.burst(b.x + TILE / 2, b.y + TILE / 2, { colors: ['#ffd23f', '#ff5f7e', '#fff'], n: 14, speed: 160 });
        api.tone({ f: 300, f2: 700, d: 0.12, v: 0.3, type: 'square' });
        tiles = tiles.filter((_, k) => k !== sel && k !== i);
        tiles.splice(Math.min(sel, i), 0, nt);
        relayout();
        sel = tiles.length > 1 ? tiles.indexOf(nt) : -1; op = null;
        if (tiles.length === 1) finish();
      }

      function finish() {
        const t = tiles[0];
        if (t.v.d === 1 && t.v.n === puz.target) {
          solved++; streak++;
          const speed = Math.max(0, Math.floor(30 - puzT)) * 5;
          const pts = 100 + speed + Math.min(streak - 1, 5) * 25;
          score += pts;
          clock = Math.min(clock + 15, 180);
          state2 = 'win'; stateT = 0;
          api.sfx('level');
          api.fx.burst(W / 2, t.y + TILE / 2, { colors: ['#5ee35e', '#ffd23f', '#4ef0ff', '#fff'], n: 40, speed: 260 });
          api.fx.popup(W / 2, 170, '+' + pts + '  +15S', '#5ee35e', 2.5);
          api.fx.flash('#5ee35e', 0.15);
        } else {
          state2 = 'miss'; stateT = 0; streak = 0;
          api.sfx('miss'); api.shake(4, 0.2);
        }
      }

      function undo() {
        if (state2 !== 'play' || !history.length) return;
        restore(history.pop()); api.sfx('blip');
      }
      function resetPuzzle() {
        if (state2 !== 'play' || !history.length) return;
        restore(history[0]); history = []; api.sfx('blip');
      }
      function skip() {
        if (state2 !== 'play') return;
        clock -= 15; streak = 0;
        api.sfx('miss');
        api.fx.popup(W / 2, 170, '-15S', '#ff4d6d', 2.5);
        state2 = 'skip'; stateT = 0;
      }

      const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

      function update(dt) {
        tiles.forEach((t) => {
          if (t.delay > 0) { t.delay -= dt; return; }
          t.x = lerp(t.x, t.tx, Math.min(1, dt * 14)); t.y = lerp(t.y, t.ty, Math.min(1, dt * 14));
          t.s = lerp(t.s, 1, Math.min(1, dt * 10));
        });
        if (bad > 0) bad -= dt;
        if (pressedT > 0) pressedT -= dt;
        stateT += dt;
        if (state2 === 'win' && stateT > 0.9) newPuzzle();
        if (state2 === 'skip' && stateT > 0.3) newPuzzle();
        if (state2 === 'miss' && stateT > 0.7) { state2 = 'play'; restore(history[0] || snapshot()); history = []; }
        if (state2 === 'play') puzT += dt;
        clock -= dt;
        if (clock <= 0) { clock = 0; api.gameOver(score); return; }
        if (clock < 10 && Math.floor(clock) !== Math.floor(clock + dt)) api.tone({ f: 880, d: 0.05, v: 0.2, type: 'square' });

        const p = input.pointer;
        if (p.justDown) {
          tiles.forEach((t, i) => { if (p.x >= t.x && p.x <= t.x + TILE && p.y >= t.y && p.y <= t.y + TILE) tapTile(i); });
          OP_R.forEach((r) => { if (inR(p, r)) { pressed = r; pressedT = 0.12; pickOp(r.o); } });
          TOOLS.forEach((r) => { if (inR(p, r)) { pressed = r; pressedT = 0.12; ({ UNDO: undo, RESET: resetPuzzle, SKIP: skip })[r.k](); } });
        }
        for (let k = 1; k <= 5; k++) if (input.hit('Digit' + k, 'Numpad' + k) && tiles[k - 1]) tapTile(k - 1);
        if (input.hit('NumpadAdd', 'Equal')) pickOp('+');
        if (input.hit('Minus', 'NumpadSubtract')) pickOp('-');
        if (input.hit('NumpadMultiply', 'KeyX')) pickOp('×');
        if (input.hit('Slash', 'NumpadDivide')) pickOp('÷');
        if (input.hit('KeyZ', 'Backspace')) undo();
        if (input.hit('KeyR')) resetPuzzle();
        if (input.hit('KeyS')) skip();
      }
      function pickOp(o) {
        if (state2 !== 'play') return;
        if (sel < 0) { api.fx.popup(W / 2, 410, 'PICK A NUMBER FIRST', '#ffd23f', 1.5); api.sfx('wall'); return; }
        op = op === o ? null : o;
        api.tone({ f: 620, d: 0.04, v: 0.2, type: 'triangle' });
      }

      function draw(g, state) {
        const T = api.text, now = performance.now() / 1000;
        const grd = g.createLinearGradient(0, 0, 0, 640);
        grd.addColorStop(0, '#1e0a1a'); grd.addColorStop(1, '#0a0a18');
        g.fillStyle = grd; g.fillRect(0, 0, W, 640);
        // forge embers
        for (let i = 0; i < 18; i++) {
          const y = 640 - ((now * 30 + i * 53) % 640), x = (i * 71 + Math.sin(now + i) * 10) % W;
          g.fillStyle = 'rgba(255,140,66,' + (0.15 + (i % 3) * 0.08) + ')'; g.fillRect(x, y, 3, 3);
        }

        // HUD
        T(g, String(score), 12, 12, 2, '#fff');
        T(g, 'SOLVED ' + solved, W - 12, 12, 2, '#5ee35e', 'right');
        // clock bar
        const frac2 = Math.min(1, clock / 180);
        g.fillStyle = '#2a1a2a'; g.fillRect(12, 34, W - 24, 8);
        g.fillStyle = clock < 10 ? (Math.floor(now * 4) % 2 ? '#ff4d6d' : '#ffd23f') : '#ff8c42';
        g.fillRect(12, 34, (W - 24) * frac2, 8);
        T(g, Math.ceil(clock) + 'S', W / 2, 48, 1.5, clock < 10 ? '#ff4d6d' : '#cfd3ff', 'center');

        // target
        const pulse = 1 + Math.sin(now * 3) * 0.03 + (state2 === 'win' ? Math.max(0, 0.3 - stateT) : 0);
        g.save(); g.translate(W / 2, 112); g.scale(pulse, pulse);
        g.fillStyle = state2 === 'win' ? '#5ee35e' : '#ff5f7e';
        g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fill();
        T(g, 'TARGET', 0, -30, 1, '#fff', 'center');
        T(g, String(puz.target), 0, -12, puz.target > 99 ? 3 : 4, '#fff', 'center');
        g.restore();

        // tiles
        const shakeX = state2 === 'miss' ? Math.sin(stateT * 50) * 6 * Math.max(0, 0.5 - stateT) : 0;
        tiles.forEach((t, i) => {
          if (t.delay > 0) return;
          const s = t.s, isSel = i === sel;
          const cx = t.x + TILE / 2 + shakeX, cy = t.y + TILE / 2 + (isSel ? -6 + Math.sin(now * 6) * 2 : 0);
          g.save(); g.translate(cx, cy); g.scale(s, s);
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(-TILE / 2 + 4, -TILE / 2 + 8, TILE, TILE);
          const last = tiles.length === 1;
          g.fillStyle = last ? (state2 === 'win' ? '#5ee35e' : '#ff4d6d') : isSel ? '#fff3a0' : '#ffd23f';
          g.fillRect(-TILE / 2, -TILE / 2, TILE, TILE);
          g.fillStyle = last ? 'rgba(0,0,0,0.25)' : '#c8941a'; g.fillRect(-TILE / 2, TILE / 2 - 8, TILE, 8);
          g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-TILE / 2 + 6, -TILE / 2 + 6, 14, 4);
          if (isSel) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(-TILE / 2 - 4, -TILE / 2 - 4, TILE + 8, TILE + 8); }
          const txt = show(t.v);
          const size = txt.length <= 2 ? 5 : txt.length === 3 ? 4 : txt.length <= 5 ? 2.5 : 2;
          T(g, txt, 0, -size * 3.5 - 2, size, '#3a2000', 'center');
          if (!api.isTouch && !last) T(g, String(i + 1), -TILE / 2 + 6, TILE / 2 - 22, 1, '#8a6010');
          g.restore();
        });
        if (state2 === 'miss') T(g, 'NOT ' + puz.target + ' - TRY AGAIN!', W / 2, 400, 2, '#ff4d6d', 'center');

        // operators
        OP_R.forEach((r) => {
          const on = op === r.o, hot = pressed === r && pressedT > 0;
          g.fillStyle = on ? '#ff5f7e' : hot ? '#ffd23f' : sel >= 0 ? '#3a2040' : '#22182a';
          g.fillRect(r.x, r.y, r.w, r.h);
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(r.x, r.y + r.h - 5, r.w, 5);
          T(g, r.o, r.x + r.w / 2, r.y + 16, 4, on || hot ? '#fff' : sel >= 0 ? '#fff' : '#6a5a7a', 'center');
        });
        TOOLS.forEach((r) => {
          const hot = pressed === r && pressedT > 0;
          g.fillStyle = hot ? '#ffd23f' : '#1c1830'; g.fillRect(r.x, r.y, r.w, r.h);
          T(g, r.k, r.x + r.w / 2, r.y + 15, 2, hot ? '#000' : r.k === 'SKIP' ? '#ff8c8c' : '#cfd3ff', 'center');
        });
        if (state === 'playing') {
          const tip = sel < 0 ? 'TAP A NUMBER' : op === null ? 'NOW PICK + - × OR ÷' : 'NOW TAP ANOTHER NUMBER';
          T(g, tip, W / 2, 578, 2, '#9a9ec8', 'center');
          T(g, 'SKIP COSTS 15S  SOLVE GIVES +15S', W / 2, 604, 1.5, '#5a4e6a', 'center');
        }
      }

      return { reset, update, draw, peek: () => ({ puz, tiles, sel, op, score, solved, clock, tapTile, pickOp }) };
    },
  });

  CG.forge = { solutions, makePuzzle, reachable };
})();
