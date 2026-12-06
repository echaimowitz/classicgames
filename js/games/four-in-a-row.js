/* FOUR IN A ROW - drop discs into a 7 x 6 grid; four in a line wins.
   vs CPU (easy / medium / hard look-ahead search) or 2 players on one device. */
(function () {
  'use strict';
  const W = 360;
  const COLS = 7, ROWS = 6, CELL = 46;
  const BX = (W - COLS * CELL) / 2, BY = 206;
  const COLORS = CG.boardkit.colors('four-in-a-row', ['#ffd23f', '#ff4d6d']);
  const ORDER = [3, 2, 4, 1, 5, 0, 6]; // try centre columns first: better pruning
  const K = CG.boardkit;

  // every possible line of four, precomputed for the evaluator
  const WINDOWS = [];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(([dc, dr]) => {
        const ec = c + dc * 3, er = r + dr * 3;
        if (ec < 0 || ec >= COLS || er < 0 || er >= ROWS) return;
        WINDOWS.push([0, 1, 2, 3].map((k) => (c + dc * k) * ROWS + (r + dr * k)));
      });
    }
  }

  function drawDisc(g, who, cx, cy, r) {
    g.fillStyle = COLORS[who];
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = Math.max(1.5, r * 0.18);
    g.beginPath(); g.arc(cx, cy, r * 0.62, 0, Math.PI * 2); g.stroke();
  }

  CG.register({
    id: 'four-in-a-row',
    title: 'Four in a Row',
    category: 'board',
    tagline: 'Drop discs and line up four before your opponent does.',
    color: '#ffd23f',
    modes: K.MODES,
    cardStat: () => K.cardStat('four-in-a-row'),
    controls: {
      touch: ['TAP A COLUMN TO DROP'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      const cs = 17, ox = 21, oy = 14;
      const fill = { '0,5': 0, '1,5': 1, '2,5': 0, '3,5': 1, '3,4': 0, '2,4': 1, '4,5': 0, '4,4': 1, '4,3': 0, '3,3': 0, '5,5': 1, '2,3': 1, '5,2': 0 };
      g.fillStyle = '#2446c8'; g.fillRect(ox - 4, oy - 4, cs * 7 + 8, cs * 6 + 8);
      for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) {
        const v = fill[c + ',' + r];
        g.fillStyle = v === undefined ? '#05050b' : COLORS[v];
        g.beginPath(); g.arc(ox + c * cs + cs / 2, oy + r * cs + cs / 2, cs * 0.38, 0, Math.PI * 2); g.fill();
      }
    },

    create(api) {
      const { input } = api;
      let cells, heights, moves, drop, win, cur, flash;

      // ---------- rules helpers (cells[col * ROWS + row], row 0 = bottom) ----------
      function lineAt(col, row, who) {
        for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
          const line = [[col, row]];
          for (const s of [1, -1]) {
            let c = col + dc * s, r = row + dr * s;
            while (c >= 0 && c < COLS && r >= 0 && r < ROWS && cells[c * ROWS + r] === who) {
              line.push([c, r]); c += dc * s; r += dr * s;
            }
          }
          if (line.length >= 4) return line;
        }
        return null;
      }
      function place(col, who) { const r = heights[col]++; cells[col * ROWS + r] = who; moves++; return r; }
      function unplace(col) { const r = --heights[col]; cells[col * ROWS + r] = -1; moves--; }

      // ---------- AI ----------
      function evaluate(who) {
        let s = 0;
        for (let i = 0; i < WINDOWS.length; i++) {
          const wdw = WINDOWS[i];
          let mine = 0, theirs = 0;
          for (let k = 0; k < 4; k++) { const v = cells[wdw[k]]; if (v === who) mine++; else if (v === 1 - who) theirs++; }
          if (theirs === 0) s += mine === 3 ? 5 : mine === 2 ? 2 : 0;
          else if (mine === 0) s -= theirs === 3 ? 5 : theirs === 2 ? 2 : 0;
        }
        for (let r = 0; r < ROWS; r++) { const v = cells[3 * ROWS + r]; if (v === who) s += 3; else if (v === 1 - who) s -= 3; }
        return s;
      }

      let nodes = 0;
      function negamax(depth, alpha, beta, who, timeUp) {
        if (moves === COLS * ROWS) return 0;
        if ((++nodes & 1023) === 0 && timeUp()) throw K.TIMEOUT;
        // immediate win?
        for (const c of ORDER) {
          if (heights[c] >= ROWS) continue;
          const r = place(c, who);
          const won = lineAt(c, r, who);
          unplace(c);
          if (won) return 100000 + depth;
        }
        if (depth === 0) return evaluate(who);
        let best = -Infinity;
        for (const c of ORDER) {
          if (heights[c] >= ROWS) continue;
          place(c, who);
          const s = -negamax(depth - 1, -beta, -alpha, 1 - who, timeUp);
          unplace(c);
          if (s > best) best = s;
          if (s > alpha) alpha = s;
          if (alpha >= beta) break;
        }
        return best;
      }

      function search(depth, timeUp, noise) {
        const me = match.turn;
        let best = -Infinity, choices = [];
        for (const c of ORDER) {
          if (heights[c] >= ROWS) continue;
          const r = place(c, me);
          let s = lineAt(c, r, me) ? 1e6 : -negamax(depth - 1, -Infinity, Infinity, 1 - me, timeUp);
          unplace(c);
          s += noise ? api.rand(-noise, noise) : 0;
          if (s > best + 0.001) { best = s; choices = [c]; } else if (Math.abs(s - best) <= 0.001) choices.push(c);
        }
        return choices[0];
      }

      function cpuChoice(level) {
        const open = ORDER.filter((c) => heights[c] < ROWS);
        const winFor = (who) => open.find((c) => { const r = place(c, who); const w = lineAt(c, r, who); unplace(c); return w; });
        if (level === 'easy') {
          const w = winFor(match.turn), b = winFor(1 - match.turn);
          if (w !== undefined && Math.random() < 0.6) return w;
          if (b !== undefined && Math.random() < 0.5) return b;
          return Math.random() < 0.5 ? open[0] : api.pick(open);
        }
        const never = () => false; // medium has no time limit
        if (level === 'medium') return search(3, never, 4);
        // the search places and removes discs as it explores; if the time budget
        // cuts it off mid-way, restore the real board from a snapshot
        const saved = { cells: cells.slice(), heights: heights.slice(), moves };
        try {
          return K.deepen(10, 450, (d, timeUp) => search(d, timeUp, 0)) ?? open[0];
        } finally {
          cells = saved.cells; heights = saved.heights; moves = saved.moves;
        }
      }

      // ---------- match wiring ----------
      const match = K.match(api, {
        id: 'four-in-a-row',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => drawDisc(g, who, x, y, s),
        newRound() {
          cells = new Array(COLS * ROWS).fill(-1);
          heights = new Array(COLS).fill(0);
          moves = 0; drop = null; win = null; flash = 0;
        },
        cpuMove(level) { startDrop(cpuChoice(level)); },
      });

      function startDrop(col) {
        if (drop || heights[col] >= ROWS) return;
        const row = heights[col];
        drop = { col, row, who: match.turn, y: BY - CELL / 2, vy: 0, bounced: false };
        api.sfx('blip');
      }

      function landDrop() {
        const { col, who } = drop;
        const row = place(col, who);
        drop = null;
        api.tone({ f: 220 + row * 40, d: 0.06, v: 0.35, type: 'triangle' });
        const line = lineAt(col, row, who);
        if (line) { win = line; match.finish(who); }
        else if (moves === COLS * ROWS) match.finish(-1);
        else match.next();
      }

      function reset(mode) { cur = 3; match.reset(mode); }

      function update(dt) {
        flash += dt;
        if (drop) {
          const target = BY + (ROWS - 1 - drop.row) * CELL + CELL / 2;
          drop.vy += 2600 * dt;
          drop.y += drop.vy * dt;
          if (drop.y >= target) {
            drop.y = target;
            if (!drop.bounced && drop.vy > 500) { drop.vy = -drop.vy * 0.25; drop.bounced = true; }
            else landDrop();
          }
          return;
        }
        if (match.update(dt)) return;

        const p = input.pointer;
        const colAt = (x) => Math.floor((x - BX) / CELL);
        if (p.moved && p.type === 'mouse') { const c = colAt(p.x); if (c >= 0 && c < COLS) cur = c; }
        if (input.hit('ArrowLeft', 'KeyA')) cur = (cur + COLS - 1) % COLS;
        if (input.hit('ArrowRight', 'KeyD')) cur = (cur + 1) % COLS;
        let pick = null;
        if (p.justDown && p.y > BY - 80 && p.y < BY + ROWS * CELL + 20) {
          const c = colAt(p.x);
          if (c >= 0 && c < COLS) { cur = c; pick = c; }
        }
        if (input.hit('Space', 'Enter', 'ArrowDown', 'KeyS')) pick = cur;
        if (pick !== null) {
          if (heights[pick] < ROWS) startDrop(pick); else api.sfx('wall');
        }
      }

      function draw(g) {
        g.fillStyle = '#080814';
        g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // ghost disc above the chosen column
        if (match.isHumanTurn() && !drop) {
          g.globalAlpha = 0.5 + Math.sin(flash * 6) * 0.2;
          drawDisc(g, match.turn, BX + cur * CELL + CELL / 2, BY - 30, CELL * 0.4);
          g.globalAlpha = 1;
          if (heights[cur] < ROWS) {
            g.fillStyle = 'rgba(255,255,255,0.05)';
            g.fillRect(BX + cur * CELL, BY, CELL, ROWS * CELL);
          }
        }

        // discs (drawn before the board so they sit "inside" it)
        const winSet = new Set((win || []).map(([c, r]) => c + ',' + r));
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            const v = cells[c * ROWS + r];
            if (v < 0) continue;
            const x = BX + c * CELL + CELL / 2, y = BY + (ROWS - 1 - r) * CELL + CELL / 2;
            const lit = winSet.has(c + ',' + r);
            g.globalAlpha = win && !lit ? 0.45 : 1;
            drawDisc(g, v, x, y, CELL * 0.4);
            if (lit && Math.floor(flash * 4) % 2) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x, y, CELL * 0.4, 0, 6.3); g.fill(); }
          }
        }
        g.globalAlpha = 1;
        if (drop) drawDisc(g, drop.who, BX + drop.col * CELL + CELL / 2, drop.y, CELL * 0.4);

        // the board itself: a blue panel with round holes
        g.fillStyle = '#2446c8';
        g.beginPath();
        g.rect(BX - 6, BY - 6, COLS * CELL + 12, ROWS * CELL + 12);
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
          const x = BX + c * CELL + CELL / 2, y = BY + r * CELL + CELL / 2;
          g.moveTo(x + CELL * 0.42, y);
          g.arc(x, y, CELL * 0.42, 0, Math.PI * 2);
        }
        g.fill('evenodd');
        g.fillStyle = '#4b6cff';
        g.fillRect(BX - 6, BY - 6, COLS * CELL + 12, 3);
        g.fillStyle = '#16297a';
        g.fillRect(BX - 6, BY + ROWS * CELL + 3, COLS * CELL + 12, 3);
        // feet
        g.fillStyle = '#16297a';
        g.fillRect(BX - 14, BY + ROWS * CELL + 6, 18, 20);
        g.fillRect(BX + COLS * CELL - 4, BY + ROWS * CELL + 6, 18, 20);

        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ cells, heights, match, drop }) };
    },
  });
})();
