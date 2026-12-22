/* NUMBER GRIDS - two logic puzzles that share one grid engine:
     SUDOKU     fill every row, column and box with each number once.
     CAGE MATH  every row and column uses each number once, and the numbers
                in each outlined cage must make its target with its math sign
                (e.g. "6×" means the cage multiplies to 6).
   Every puzzle is freshly generated and checked to have exactly one answer.
   Tap a cell, then a number. NOTES lets you pencil in guesses. */
(function () {
  'use strict';
  const W = 360;
  const BOARD = { x: 12, y: 48, s: 336 };

  // ------------------------------------------------------------- helpers
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const bitCount = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

  // ------------------------------------------------------------- sudoku
  /** Sudoku of size n with br x bc boxes. Returns {n, br, bc, givens[], solution[]} */
  function makeSudoku(n, br, bc, targetClues) {
    const box = (i) => Math.floor(Math.floor(i / n) / br) * (n / bc) + Math.floor((i % n) / bc);
    const FULL = (1 << (n + 1)) - 2;
    function solve(grid, limit) {
      const rows = new Array(n).fill(0), cols = new Array(n).fill(0), boxes = new Array(n).fill(0);
      for (let i = 0; i < n * n; i++) if (grid[i]) { const b = 1 << grid[i]; rows[Math.floor(i / n)] |= b; cols[i % n] |= b; boxes[box(i)] |= b; }
      let count = 0;
      const g = grid.slice();
      (function rec() {
        if (count >= limit) return;
        // pick the empty cell with the fewest options
        let best = -1, bestMask = 0, bestN = 99;
        for (let i = 0; i < n * n; i++) {
          if (g[i]) continue;
          const m = FULL & ~(rows[Math.floor(i / n)] | cols[i % n] | boxes[box(i)]);
          const c = bitCount(m);
          if (c < bestN) { best = i; bestMask = m; bestN = c; if (c <= 1) break; }
        }
        if (best < 0) { count++; if (count === 1) solve.first = g.slice(); return; }
        if (!bestN) return;
        const r = Math.floor(best / n), c = best % n, b = box(best);
        const vals = [];
        for (let v = 1; v <= n; v++) if (bestMask & (1 << v)) vals.push(v);
        if (solve.random) shuffle(vals);
        for (const v of vals) {
          const bit = 1 << v;
          g[best] = v; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
          rec();
          g[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
          if (count >= limit) return;
        }
      })();
      return count;
    }
    solve.random = true;
    solve(new Array(n * n).fill(0), 1);
    const solution = solve.first;
    solve.random = false;
    const givens = solution.slice();
    let clues = n * n;
    // remove cells in symmetric pairs while the answer stays unique
    const order = shuffle([...Array(Math.ceil(n * n / 2)).keys()]);
    for (const i of order) {
      if (clues <= targetClues) break;
      const j = n * n - 1 - i;
      const a = givens[i], b = givens[j];
      givens[i] = 0; givens[j] = 0;
      if (solve(givens, 2) !== 1) { givens[i] = a; givens[j] = b; }
      else clues -= i === j ? 1 : 2;
    }
    return { n, br, bc, givens, solution, box };
  }

  // ------------------------------------------------------------- cage math
  /** Random Latin square, random cages, keep only puzzles with one answer. */
  function makeCages(n, ops, maxCage) {
    for (let attempt = 0; attempt < 400; attempt++) {
      // Latin square: shuffle a cyclic square's rows, columns and symbols
      const rp = shuffle([...Array(n).keys()]), cp = shuffle([...Array(n).keys()]), sp = shuffle([...Array(n).keys()]);
      const sol = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) sol.push(sp[(rp[r] + cp[c]) % n] + 1);
      // grow cages
      const cageOf = new Array(n * n).fill(-1), cages = [];
      for (const start of shuffle([...Array(n * n).keys()])) {
        if (cageOf[start] >= 0) continue;
        const roll = Math.random();
        const size = roll < 0.1 ? 1 : roll < 0.55 ? 2 : roll < 0.9 ? 3 : 4;
        const cells = [start]; cageOf[start] = cages.length;
        while (cells.length < Math.min(size, maxCage)) {
          const opts = [];
          cells.forEach((i) => {
            const r = Math.floor(i / n), c = i % n;
            [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([rr, cc]) => {
              if (rr >= 0 && rr < n && cc >= 0 && cc < n && cageOf[rr * n + cc] < 0) opts.push(rr * n + cc);
            });
          });
          if (!opts.length) break;
          const k = opts[Math.floor(Math.random() * opts.length)];
          cageOf[k] = cages.length; cells.push(k);
        }
        cages.push({ cells });
      }
      // pick an operation and target for each cage
      cages.forEach((cg) => {
        const v = cg.cells.map((i) => sol[i]);
        if (v.length === 1) { cg.op = ''; cg.target = v[0]; return; }
        const choices = [];
        if (v.length === 2) {
          const hi = Math.max(v[0], v[1]), lo = Math.min(v[0], v[1]);
          if (ops.includes('÷') && hi % lo === 0) choices.push(['÷', hi / lo], ['÷', hi / lo]);
          if (ops.includes('-')) choices.push(['-', hi - lo]);
        }
        if (ops.includes('×')) { const p = v.reduce((a, b) => a * b, 1); if (p <= 360) choices.push(['×', p]); }
        choices.push(['+', v.reduce((a, b) => a + b, 0)]);
        const [op, target] = choices[Math.floor(Math.random() * choices.length)];
        cg.op = op; cg.target = target;
      });
      if (countCageSolutions(n, cages, cageOf, 2) === 1) {
        cages.forEach((cg) => { cg.cells.sort((a, b) => a - b); cg.label = cg.target + (cg.op || ''); });
        return { n, cages, cageOf, solution: sol, givens: new Array(n * n).fill(0) };
      }
    }
    return null;
  }

  function cageOk(cg, g, n) {
    let sum = 0, prod = 1, filled = 0;
    const vals = [];
    for (const i of cg.cells) if (g[i]) { sum += g[i]; prod *= g[i]; filled++; vals.push(g[i]); }
    const left = cg.cells.length - filled;
    if (cg.op === '') return !filled || vals[0] === cg.target;
    if (cg.op === '+') return left ? sum + left <= cg.target && sum + left * n >= cg.target : sum === cg.target;
    if (cg.op === '×') return left ? cg.target % prod === 0 : prod === cg.target;
    if (left) return true;
    const hi = Math.max(vals[0], vals[1]), lo = Math.min(vals[0], vals[1]);
    return cg.op === '-' ? hi - lo === cg.target : hi === lo * cg.target;
  }

  function countCageSolutions(n, cages, cageOf, limit) {
    const g = new Array(n * n).fill(0), rows = new Array(n).fill(0), cols = new Array(n).fill(0);
    const FULL = (1 << (n + 1)) - 2;
    // single-cell cages are known straight away
    let count = 0, nodes = 0;
    (function rec() {
      if (count >= limit || nodes > 200000) return;
      nodes++;
      let best = -1, bestMask = 0, bestN = 99;
      for (let i = 0; i < n * n; i++) {
        if (g[i]) continue;
        let m = FULL & ~(rows[Math.floor(i / n)] | cols[i % n]);
        const cg = cages[cageOf[i]];
        if (cg.op === '') m &= 1 << cg.target;
        const c = bitCount(m);
        if (c < bestN) { best = i; bestMask = m; bestN = c; if (c <= 1) break; }
      }
      if (best < 0) { count++; return; }
      if (!bestN) return;
      const r = Math.floor(best / n), c = best % n, cg = cages[cageOf[best]];
      for (let v = 1; v <= n; v++) {
        if (!(bestMask & (1 << v))) continue;
        g[best] = v;
        if (cageOk(cg, g, n)) {
          rows[r] |= 1 << v; cols[c] |= 1 << v;
          rec();
          rows[r] &= ~(1 << v); cols[c] &= ~(1 << v);
        }
        g[best] = 0;
        if (count >= limit) return;
      }
    })();
    return nodes > 200000 ? limit : count; // too hard to prove unique: treat as not unique
  }

  // ------------------------------------------------------------- the game
  function gridGame(cfg) {
    CG.register({
      id: cfg.id,
      title: cfg.title,
      category: 'puzzle',
      tagline: cfg.tagline,
      color: cfg.color,
      modes: cfg.modes,
      modesTitle: 'CHOOSE A PUZZLE SIZE',
      controls: {
        touch: ['TAP A CELL, THEN A NUMBER'],
        keys: ['ARROWS + NUMBERS, N = NOTES, H = HINT'],
      },
      icon: cfg.icon,

      create(api) {
        const { input } = api;
        let P, n, cell, ox, oy, vals, notes, notesMode, sel, mistakes, hints, time, done, doneT, pops, flashes, wrongT, padRects, toolRects;

        function layout() {
          cell = Math.floor(BOARD.s / n);
          ox = BOARD.x + Math.floor((BOARD.s - cell * n) / 2); oy = BOARD.y;
          const padY = oy + cell * n + 14;
          const gap = 4, bw = Math.floor((BOARD.s - gap * (n - 1)) / n);
          const pw = bw * n + gap * (n - 1), px = BOARD.x + Math.floor((BOARD.s - pw) / 2);
          padRects = [];
          for (let v = 1; v <= n; v++) padRects.push({ v, x: px + (v - 1) * (bw + gap), y: padY, w: bw, h: 54 });
          const tw = Math.floor((BOARD.s - gap * 2) / 3);
          toolRects = ['NOTES', 'ERASE', 'HINT'].map((k, i) => ({ k, x: BOARD.x + i * (tw + gap), y: padY + 64, w: tw, h: 42 }));
        }

        function reset(mode) {
          const m = cfg.modes.find((q) => q.id === mode) || cfg.modes[0];
          P = cfg.make(m);
          n = P.n;
          vals = P.givens.slice();
          notes = new Array(n * n).fill(0);
          notesMode = false; mistakes = 0; hints = 0; time = 0; done = false; doneT = 0; wrongT = 0;
          pops = new Array(n * n).fill(0); flashes = [];
          sel = vals.indexOf(0);
          layout();
          P.score = m.score;
        }

        const isGiven = (i) => P.givens[i] > 0;
        const unitsOf = (i) => {
          const r = Math.floor(i / n), c = i % n, out = [];
          out.push([...Array(n).keys()].map((k) => r * n + k));
          out.push([...Array(n).keys()].map((k) => k * n + c));
          if (P.box) { const b = P.box(i); out.push([...Array(n * n).keys()].filter((k) => P.box(k) === b)); }
          if (P.cages) out.push(P.cages[P.cageOf[i]].cells);
          return out;
        };

        function place(v) {
          if (done || sel < 0 || isGiven(sel)) { api.sfx('wall'); return; }
          if (notesMode && v) {
            if (vals[sel]) return;
            notes[sel] ^= 1 << v;
            api.tone({ f: 700, d: 0.03, v: 0.15, type: 'triangle' });
            return;
          }
          if (vals[sel] === v) return;
          vals[sel] = v;
          if (!v) { api.sfx('blip'); return; }
          pops[sel] = 0.25;
          if (v !== P.solution[sel]) {
            mistakes++; wrongT = 0.4;
            api.sfx('miss'); api.shake(3, 0.15);
            return;
          }
          api.tone({ f: 520 + v * 40, f2: 880 + v * 40, d: 0.08, v: 0.25, type: 'square' });
          // clear this number from notes in the same row / column / box
          unitsOf(sel).forEach((u) => u.forEach((k) => { notes[k] &= ~(1 << v); }));
          // a finished row / column / box / cage sparkles
          unitsOf(sel).forEach((u) => {
            if (u.every((k) => vals[k] === P.solution[k])) {
              flashes.push({ cells: u, t: 0.6 });
              const cx = u.reduce((a, k) => a + k % n, 0) / u.length, cy = u.reduce((a, k) => a + Math.floor(k / n), 0) / u.length;
              api.fx.burst(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, { color: cfg.color, n: 10, speed: 120 });
            }
          });
          if (flashes.length) api.sfx('bonus');
          if (vals.every((x, k) => x === P.solution[k])) solved();
        }

        function hint() {
          if (done) return;
          let i = sel >= 0 && vals[sel] !== P.solution[sel] ? sel : -1;
          if (i < 0) {
            const open = [];
            vals.forEach((x, k) => { if (x !== P.solution[k]) open.push(k); });
            // prefer the cell with the fewest possibilities
            i = open[Math.floor(Math.random() * open.length)];
          }
          if (i == null) return;
          hints++;
          sel = i;
          const wasNotes = notesMode; notesMode = false;
          vals[i] = 0;
          place(P.solution[i]);
          notesMode = wasNotes;
          api.fx.popup(ox + (i % n + 0.5) * cell, oy + Math.floor(i / n) * cell, 'HINT', '#ffd23f', 1.5);
        }

        function solved() {
          done = true; doneT = 0;
          api.sfx('win');
          api.fx.confetti(80);
        }

        const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
        let pressed = null, pressedT = 0;

        function update(dt) {
          for (let i = 0; i < pops.length; i++) if (pops[i] > 0) pops[i] -= dt;
          for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t -= dt; if (flashes[i].t <= 0) flashes.splice(i, 1); }
          if (wrongT > 0) wrongT -= dt;
          if (pressedT > 0) pressedT -= dt;
          if (done) {
            doneT += dt;
            if (doneT > 2.4) {
              const score = Math.max(50, P.score - Math.floor(time) - mistakes * 40 - hints * 120);
              api.gameOver(score, { title: 'SOLVED!', color: '#5ee35e', win: true });
            }
            return;
          }
          time += dt;
          const p = input.pointer;
          if (p.justDown) {
            if (p.x >= ox && p.x < ox + cell * n && p.y >= oy && p.y < oy + cell * n) {
              sel = Math.floor((p.y - oy) / cell) * n + Math.floor((p.x - ox) / cell);
              api.tone({ f: 330, d: 0.03, v: 0.12, type: 'triangle' });
            }
            padRects.forEach((r) => { if (inR(p, r)) { place(r.v); pressed = r; pressedT = 0.12; } });
            toolRects.forEach((r) => {
              if (!inR(p, r)) return;
              pressed = r; pressedT = 0.12;
              if (r.k === 'NOTES') { notesMode = !notesMode; api.sfx('blip'); }
              else if (r.k === 'ERASE') { if (sel >= 0 && !isGiven(sel)) { vals[sel] = 0; notes[sel] = 0; api.sfx('blip'); } }
              else hint();
            });
          }
          const mv = (dr, dc) => { if (sel < 0) sel = 0; else { const r = (Math.floor(sel / n) + dr + n) % n, c = (sel % n + dc + n) % n; sel = r * n + c; } };
          if (input.hit('ArrowUp', 'KeyW')) mv(-1, 0);
          if (input.hit('ArrowDown', 'KeyS')) mv(1, 0);
          if (input.hit('ArrowLeft', 'KeyA')) mv(0, -1);
          if (input.hit('ArrowRight', 'KeyD')) mv(0, 1);
          for (let v = 1; v <= n; v++) if (input.hit('Digit' + v, 'Numpad' + v)) place(v);
          if (input.hit('Backspace', 'Delete', 'Digit0', 'Numpad0') && sel >= 0 && !isGiven(sel)) { vals[sel] = 0; notes[sel] = 0; }
          if (input.hit('KeyN')) { notesMode = !notesMode; api.sfx('blip'); }
          if (input.hit('KeyH')) hint();
        }

        function draw(g, state) {
          const T = api.text;
          g.fillStyle = '#0b0b18'; g.fillRect(0, 0, W, 640);
          // header
          const mm = Math.floor(time / 60), ss = Math.floor(time % 60);
          T(g, mm + ':' + (ss < 10 ? '0' : '') + ss, 12, 16, 2, '#cfd3ff');
          T(g, 'MISTAKES ' + mistakes, W - 12, 16, 2, mistakes ? '#ff4d6d' : '#7d81a8', 'right');

          const S = vals[sel] || 0, selR = Math.floor(sel / n), selC = sel % n;
          const selBox = P.box && sel >= 0 ? P.box(sel) : -1, selCage = P.cages && sel >= 0 ? P.cageOf[sel] : -1;
          for (let i = 0; i < n * n; i++) {
            const r = Math.floor(i / n), c = i % n, x = ox + c * cell, y = oy + r * cell;
            let bg = '#f4f1e8';
            if (P.box && (Math.floor(r / P.br) + Math.floor(c / P.bc)) % 2) bg = '#e9e4d6';
            if (sel >= 0 && !done && (r === selR || c === selC || (P.box && P.box(i) === selBox) || (P.cages && P.cageOf[i] === selCage))) bg = '#dce6fa';
            if (S && vals[i] === S && !done) bg = '#bcd0ff';
            if (i === sel && !done) bg = wrongT > 0 ? '#ffb0bd' : '#8fb0ff';
            const fl = flashes.find((f) => f.cells.includes(i));
            if (fl) bg = fl.t % 0.2 > 0.1 ? '#fff3a0' : bg;
            if (done) { // victory wave
              const wave = Math.sin(doneT * 8 - (r + c) * 0.7);
              bg = wave > 0.6 ? cfg.color : '#f4f1e8';
            }
            g.fillStyle = bg; g.fillRect(x, y, cell, cell);
            const v = vals[i];
            if (v) {
              const pop = pops[i] > 0 ? 1 + pops[i] * 1.6 : 1;
              const wrong = v !== P.solution[i];
              const col = isGiven(i) ? '#1a1a2a' : wrong ? '#e0203c' : '#2a56d8';
              const sz = Math.max(2, Math.floor(cell / 14)) * pop;
              T(g, String(v), x + cell / 2, y + cell / 2 - sz * 3.5 + (P.cages ? 3 : 0), sz, col, 'center');
            } else if (notes[i]) {
              const k = Math.ceil(Math.sqrt(n));
              const ns = cell >= 50 ? 1.5 : 1;
              for (let q = 1; q <= n; q++) if (notes[i] & (1 << q)) {
                const nx = x + ((q - 1) % k + 0.5) * cell / k, ny = y + (Math.floor((q - 1) / k) + 0.5) * (cell - (P.cages ? 10 : 0)) / k + (P.cages ? 10 : 0);
                T(g, String(q), nx, ny - 3.5 * ns, ns, '#5a5e88', 'center');
              }
            }
          }
          // grid lines
          g.fillStyle = '#b8b2a0';
          for (let k = 1; k < n; k++) { g.fillRect(ox + k * cell, oy, 1, cell * n); g.fillRect(ox, oy + k * cell, cell * n, 1); }
          g.fillStyle = '#1a1a2a';
          if (P.box) {
            for (let k = 0; k <= n; k += P.bc) g.fillRect(ox + k * cell - 1, oy, 3, cell * n);
            for (let k = 0; k <= n; k += P.br) g.fillRect(ox, oy + k * cell - 1, cell * n, 3);
          } else {
            // cage outlines: thick line wherever neighbours belong to different cages
            for (let i = 0; i < n * n; i++) {
              const r = Math.floor(i / n), c = i % n, x = ox + c * cell, y = oy + r * cell;
              if (c + 1 < n && P.cageOf[i] !== P.cageOf[i + 1]) g.fillRect(x + cell - 1, y - 1, 3, cell + 2);
              if (r + 1 < n && P.cageOf[i] !== P.cageOf[i + n]) g.fillRect(x - 1, y + cell - 1, cell + 2, 3);
            }
            g.fillRect(ox - 1, oy - 1, cell * n + 2, 3); g.fillRect(ox - 1, oy + cell * n - 2, cell * n + 2, 3);
            g.fillRect(ox - 1, oy - 1, 3, cell * n + 2); g.fillRect(ox + cell * n - 2, oy - 1, 3, cell * n + 2);
            const ls = cell >= 60 ? 2 : 1.5;
            P.cages.forEach((cg) => {
              const i = cg.cells[0];
              T(g, cg.label, ox + (i % n) * cell + 4, oy + Math.floor(i / n) * cell + 4, ls, '#1a1a2a');
            });
          }

          // number pad
          padRects.forEach((r) => {
            const hot = pressed === r && pressedT > 0;
            // how many of this number are still to place?
            const left = P.solution.filter((x, k) => x === r.v && vals[k] !== x).length;
            g.fillStyle = hot ? cfg.color : left ? '#1c2040' : '#12121e';
            g.fillRect(r.x, r.y, r.w, r.h);
            g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(r.x, r.y + r.h - 4, r.w, 4);
            T(g, String(r.v), r.x + r.w / 2, r.y + (n > 6 ? 17 : 12), n > 6 ? 3 : 4, hot ? '#000' : left ? (notesMode ? '#9a9ec8' : '#fff') : '#3a3a58', 'center');
            if (left && n <= 6) T(g, String(left), r.x + r.w - 4, r.y + r.h - 14, 1, '#7d81a8', 'right');
          });
          toolRects.forEach((r) => {
            const on = r.k === 'NOTES' && notesMode, hot = pressed === r && pressedT > 0;
            g.fillStyle = on ? '#ffd23f' : hot ? cfg.color : '#1c2040';
            g.fillRect(r.x, r.y, r.w, r.h);
            T(g, r.k === 'NOTES' ? (notesMode ? 'NOTES ON' : 'NOTES') : r.k, r.x + r.w / 2, r.y + 14, 2, on || hot ? '#000' : '#cfd3ff', 'center');
          });
          const tipY = toolRects[0].y + 60;
          if (state === 'playing' && !done) {
            cfg.rule.forEach((l, k) => T(g, l, W / 2, tipY + k * 18, 1.5, '#7d81a8', 'center'));
            if (hints) T(g, 'HINTS USED ' + hints, W / 2, tipY + 60, 1.5, '#ffd23f', 'center');
          }
          if (done && state === 'playing') T(g, 'SOLVED!', W / 2, tipY, 3, cfg.color, 'center');
        }

        return {
          reset, update, draw,
          peek: () => ({ vals, solution: P.solution, givens: P.givens, mistakes, done, place, setSel: (i) => { sel = i; }, P }),
        };
      },
    });
  }

  // ------------------------------------------------------------- registrations
  gridGame({
    id: 'sudoku',
    title: 'Sudoku',
    color: '#7b8cff',
    tagline: 'Every row, column and box gets each number once. Five sizes and levels!',
    rule: ['EVERY ROW, COLUMN AND BOX', 'USES EACH NUMBER ONCE'],
    modes: [
      { id: 'mini', label: 'MINI 4×4', sub: 'NUMBERS 1-4, A GREAT START', score: 300 },
      { id: 'six', label: 'JUNIOR 6×6', sub: 'NUMBERS 1-6', score: 600 },
      { id: 'easy', label: 'EASY 9×9', sub: 'LOTS OF CLUES', score: 1200 },
      { id: 'medium', label: 'MEDIUM 9×9', sub: 'FEWER CLUES', score: 1800 },
      { id: 'hard', label: 'HARD 9×9', sub: 'FOR SUDOKU MASTERS', score: 2600 },
    ],
    make(m) {
      if (m.id === 'mini') return makeSudoku(4, 2, 2, 6);
      if (m.id === 'six') return makeSudoku(6, 2, 3, 14);
      return makeSudoku(9, 3, 3, { easy: 40, medium: 32, hard: 25 }[m.id]);
    },
    icon(g, w, h, u) {
      g.fillStyle = '#14142a'; g.fillRect(0, 0, w, h);
      const s = 30, x0 = 35, y0 = 15;
      g.fillStyle = '#f4f1e8'; g.fillRect(x0, y0, s * 3, s * 3);
      g.fillStyle = '#8fb0ff'; g.fillRect(x0 + s, y0 + s, s, s);
      const nums = [5, 0, 9, 0, 7, 0, 3, 0, 1];
      nums.forEach((v, i) => { if (v) u.text(g, String(v), x0 + (i % 3) * s + 15, y0 + Math.floor(i / 3) * s + 8, 2, i === 4 ? '#2a56d8' : '#1a1a2a', 'center'); });
      g.fillStyle = '#1a1a2a';
      for (let k = 0; k <= 3; k++) { g.fillRect(x0 + k * s - 1, y0, 2, s * 3); g.fillRect(x0, y0 + k * s - 1, s * 3, 2); }
    },
  });

  gridGame({
    id: 'cage-math',
    title: 'Cage Math',
    color: '#ff9f43',
    tagline: 'No repeats in any row or column, and every cage must hit its math target.',
    rule: ['NO REPEATS IN ANY ROW OR COLUMN.', 'EACH CAGE MUST MAKE ITS TARGET:', '6× MEANS THE CAGE MULTIPLIES TO 6'],
    modes: [
      { id: 'c3', label: '3×3  ADD', sub: 'NUMBERS 1-3, ONLY +', score: 200, n: 3, ops: '+', max: 3 },
      { id: 'c4', label: '4×4  ADD & SUBTRACT', sub: 'NUMBERS 1-4, + AND -', score: 500, n: 4, ops: '+-', max: 3 },
      { id: 'c5', label: '5×5  ADD, SUB, TIMES', sub: 'NUMBERS 1-5, + - ×', score: 1000, n: 5, ops: '+-×', max: 3 },
      { id: 'c6', label: '6×6  ALL FOUR', sub: 'NUMBERS 1-6, + - × ÷', score: 1800, n: 6, ops: '+-×÷', max: 4 },
      { id: 'c7', label: '7×7  CHAMPION', sub: 'NUMBERS 1-7, + - × ÷', score: 3000, n: 7, ops: '+-×÷', max: 4 },
    ],
    make(m) {
      let p = null;
      while (!p) p = makeCages(m.n, m.ops, m.max);
      return p;
    },
    icon(g, w, h, u) {
      g.fillStyle = '#1e1408'; g.fillRect(0, 0, w, h);
      const s = 40, x0 = 20, y0 = 0;
      g.fillStyle = '#f4f1e8'; g.fillRect(x0, y0, s * 3, s * 3);
      g.fillStyle = '#1a1a2a';
      g.fillRect(x0, y0, s * 3, 3); g.fillRect(x0, y0 + s * 3 - 3, s * 3, 3); g.fillRect(x0, y0, 3, s * 3); g.fillRect(x0 + s * 3 - 3, y0, 3, s * 3);
      g.fillRect(x0 + s - 1, y0, 3, s * 2); g.fillRect(x0, y0 + s * 2 - 1, s * 3, 3); g.fillRect(x0 + s, y0 + s - 1, s * 2, 3);
      u.text(g, '6×', x0 + 4, y0 + 4, 1.5, '#1a1a2a');
      u.text(g, '5+', x0 + s + 4, y0 + 4, 1.5, '#1a1a2a');
      u.text(g, '1-', x0 + 4, y0 + s * 2 + 4, 1.5, '#1a1a2a');
      u.text(g, '3', x0 + 20, y0 + 52, 3, '#2a56d8', 'center');
      u.text(g, '2', x0 + 20, y0 + 12, 3, '#2a56d8', 'center');
    },
  });

  CG.grids = { makeSudoku, makeCages };
})();
