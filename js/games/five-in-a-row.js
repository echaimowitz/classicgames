/* FIVE IN A ROW - take turns placing stones on an 11 x 11 grid.
   The first to line up five (or more) in a row, column or diagonal wins. */
(function () {
  'use strict';
  const W = 360;
  const K = CG.boardkit;
  const COLORS = K.colors('five-in-a-row', ['#f2f2ff', '#ff4d6d']);
  const N = 11, S = 30;
  const BX = (W - (N - 1) * S) / 2, BY = 176;
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  // every run of 5 points on the board, and which runs each point belongs to
  const WINS = [], CELL_WINS = [];
  for (let i = 0; i < N * N; i++) CELL_WINS.push([]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of DIRS) {
    const ex = x + dx * 4, ey = y + dy * 4;
    if (ex < 0 || ey < 0 || ex >= N || ey >= N) continue;
    const w = [];
    for (let k = 0; k < 5; k++) w.push((y + dy * k) * N + x + dx * k);
    w.forEach((c) => CELL_WINS[c].push(WINS.length));
    WINS.push(w);
  }

  // Pattern scores, read on a 9-cell line through the candidate point
  // ('x' = the mover's stones incl. the new one, '_' = empty, 'o' = blocked).
  const PATTERNS = [
    ['xxxxx', 1e7],
    ['_xxxx_', 1e6],
    ['xxxx_', 1e5], ['_xxxx', 1e5], ['xxx_x', 1e5], ['x_xxx', 1e5], ['xx_xx', 1e5],
    ['_xxx__', 1.2e4], ['__xxx_', 1.2e4], ['_xx_x_', 1e4], ['_x_xx_', 1e4],
    ['xxx__', 900], ['__xxx', 900], ['xx_x_', 800], ['_x_xx', 800], ['x_xx_', 800], ['_xx_x', 800], ['xx__x', 600], ['x__xx', 600], ['x_x_x', 600], ['_xxx_', 1000],
    ['__xx__', 400], ['_xx__', 300], ['__xx_', 300], ['_x_x_', 250], ['_x__x_', 150],
    ['xx___', 60], ['___xx', 60],
  ];

  CG.register({
    id: 'five-in-a-row',
    title: 'Five in a Row',
    category: 'board',
    tagline: 'Line up five stones before your opponent does. Easy to learn, deep to master.',
    color: '#f2f2ff',
    modes: K.MODES,
    cardStat: () => K.cardStat('five-in-a-row'),
    controls: {
      touch: ['TAP A POINT TO PLACE'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      g.fillStyle = '#c89a5a'; g.fillRect(24, 4, 112, 112);
      g.strokeStyle = '#7a5428'; g.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        g.beginPath(); g.moveTo(32 + i * 14, 12); g.lineTo(32 + i * 14, 110); g.stroke();
        g.beginPath(); g.moveTo(32, 12 + i * 14); g.lineTo(130, 12 + i * 14); g.stroke();
      }
      const st = (x, y, who) => { g.fillStyle = COLORS[who]; g.beginPath(); g.arc(32 + x * 14, 12 + y * 14, 6, 0, Math.PI * 2); g.fill(); };
      [[1, 5], [2, 4], [3, 3], [4, 2], [5, 1]].forEach(([x, y]) => st(x, y, 0));
      [[2, 5], [3, 5], [4, 4], [5, 3], [3, 2], [6, 4]].forEach(([x, y]) => st(x, y, 1));
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(46, 82); g.lineTo(102, 26); g.stroke();
    },

    create(api) {
      const { input } = api;
      let cells, cur, last, winLine, winT, moves;

      const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -2 : cells[y * N + x]);

      function lineAt(x, y, dx, dy, who) {
        let s = '';
        for (let k = -4; k <= 4; k++) {
          const v = k === 0 ? who : at(x + dx * k, y + dy * k);
          s += v === who ? 'x' : v === -1 ? '_' : 'o';
        }
        return s;
      }

      /** How good is placing `who` at (x,y)? Sum of the best pattern per direction. */
      function patternScore(x, y, who) {
        let total = 0;
        for (const [dx, dy] of DIRS) {
          const s = lineAt(x, y, dx, dy, who);
          let best = 0;
          for (const [pat, v] of PATTERNS) {
            if (v <= best) continue;
            let from = 0, idx;
            while ((idx = s.indexOf(pat, from)) >= 0) {
              if (idx <= 4 && idx + pat.length > 4) { best = v; break; } // must include the new stone
              from = idx + 1;
            }
          }
          if (!best) best = 5;
          total += best;
        }
        return total;
      }

      function candidates() {
        const out = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          if (cells[y * N + x] !== -1) continue;
          let near = false;
          for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
            const v = at(x + dx, y + dy);
            if (v === 0 || v === 1) { near = true; break; }
          }
          if (near) out.push({ x, y });
        }
        return out;
      }

      function scored(who, defense) {
        return candidates().map((c) => {
          const a = patternScore(c.x, c.y, who), d = patternScore(c.x, c.y, 1 - who);
          // centre bias breaks ties early in the game
          const centre = 6 - (Math.abs(c.x - 5) + Math.abs(c.y - 5)) * 0.5;
          return { x: c.x, y: c.y, v: a + d * defense + centre };
        }).sort((p, q) => q.v - p.v);
      }

      function cpuChoice(level) {
        const who = match.turn;
        if (moves === 0) return { x: 5, y: 5 };
        if (level === 'easy') {
          const list = scored(who, 0.6);
          // usually takes a win or blocks one, otherwise plays loosely
          if (list[0].v >= 9e6 && Math.random() < 0.8) return list[0];
          if (Math.random() < 0.5) return list[0];
          return api.pick(list.slice(0, Math.min(8, list.length)));
        }
        if (level === 'medium') {
          const list = scored(who, 0.85);
          if (list[0].v >= 1e5 || Math.random() < 0.7) return list[0];
          return api.pick(list.slice(0, Math.min(3, list.length)));
        }
        return hardMove(who);
      }

      // ---------- hard: alpha-beta search over every 5-cell window ----------
      // cnt[w*2+p] = how many of player p's stones sit in window w
      const cnt = new Int8Array(WINS.length * 2);
      function rebuildCounts() {
        cnt.fill(0);
        for (let c = 0; c < N * N; c++) if (cells[c] >= 0) for (const w of CELL_WINS[c]) cnt[w * 2 + cells[c]]++;
      }
      function put(c, p) { cells[c] = p; for (const w of CELL_WINS[c]) cnt[w * 2 + p]++; }
      function take(c, p) { cells[c] = -1; for (const w of CELL_WINS[c]) cnt[w * 2 + p]--; }
      const madeFive = (c, p) => CELL_WINS[c].some((w) => cnt[w * 2 + p] === 5);

      const EV = [0, 1, 8, 60, 400];
      /** Static score for the side to move. */
      function evaluate(me) {
        let sm = 0, so = 0, myFour = false;
        const oppDone = new Set();
        for (let w = 0; w < WINS.length; w++) {
          const a = cnt[w * 2 + me], o = cnt[w * 2 + 1 - me];
          if (a && o) continue;
          if (a) { if (a >= 4) myFour = true; sm += EV[Math.min(a, 4)]; }
          else if (o) {
            if (o >= 4) for (const c of WINS[w]) if (cells[c] < 0) oppDone.add(c);
            so += EV[Math.min(o, 4)];
          }
        }
        if (myFour) return 1e8;              // I complete five right now
        if (oppDone.size >= 2) return -1e8;  // two ways for them to win: can't block both
        return sm * 1.2 - so;
      }
      const WV = [0, 1, 6, 40, 300, 1e6];
      function orderedMoves(me, limit) {
        const list = [];
        for (let c = 0; c < N * N; c++) {
          if (cells[c] >= 0) continue;
          let near = false;
          const x = c % N, y = (c - x) / N;
          for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
            const v = at(x + dx, y + dy);
            if (v === 0 || v === 1) { near = true; break; }
          }
          if (!near) continue;
          let sc = 0;
          for (const w of CELL_WINS[c]) {
            const a = cnt[w * 2 + me], o = cnt[w * 2 + 1 - me];
            if (!o) sc += WV[a + 1] * (a + 1 === 5 ? 10 : 1);   // attack (winning = top)
            if (!a) sc += WV[o + 1] * 0.9;                      // defence
          }
          list.push({ c, sc });
        }
        list.sort((p, q) => q.sc - p.sc);
        return list.slice(0, limit);
      }
      function negamax(depth, alpha, beta, me, timeUp) {
        if (timeUp()) throw K.TIMEOUT;
        const e = evaluate(me);
        if (e >= 1e8 || e <= -1e8 || depth === 0) return e;
        let best = -Infinity;
        for (const { c } of orderedMoves(me, 7)) {
          put(c, me);
          const v = madeFive(c, me) ? 1e9 + depth : -negamax(depth - 1, -beta, -alpha, 1 - me, timeUp);
          take(c, me);
          if (v > best) best = v;
          if (best > alpha) alpha = best;
          if (alpha >= beta) break;
        }
        return best === -Infinity ? 0 : best;
      }
      function hardMove(who) {
        rebuildCounts();
        const root = orderedMoves(who, 10);
        const saved = cells.slice();
        let pickC;
        try {
          pickC = K.deepen(12, 420, (depth, timeUp) => {
            let best = root[0].c, bv = -Infinity;
            for (const { c } of root) {
              put(c, who);
              const v = madeFive(c, who) ? 2e9 : -negamax(depth - 1, -Infinity, -bv + 1, 1 - who, timeUp);
              take(c, who);
              if (v > bv) { bv = v; best = c; }
            }
            return best;
          });
        } finally {
          // a timed-out search may leave stones behind: restore the real board
          for (let i = 0; i < cells.length; i++) cells[i] = saved[i];
        }
        const c = pickC === null || pickC === undefined ? root[0].c : pickC;
        return { x: c % N, y: Math.floor(c / N) };
      }

      function fiveFrom(x, y) {
        const who = at(x, y);
        for (const [dx, dy] of DIRS) {
          let a = 0, b = 0;
          while (at(x + dx * (a + 1), y + dy * (a + 1)) === who) a++;
          while (at(x - dx * (b + 1), y - dy * (b + 1)) === who) b++;
          if (a + b + 1 >= 5) return [x - dx * b, y - dy * b, x + dx * a, y + dy * a];
        }
        return null;
      }

      const match = K.match(api, {
        id: 'five-in-a-row',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => drawStone(g, who, x, y, s),
        newRound() {
          cells = new Array(N * N).fill(-1);
          last = -1; winLine = null; winT = 0; moves = 0;
        },
        cpuMove(level) { place(cpuChoice(level)); },
      });

      function place(c) {
        if (!c || cells[c.y * N + c.x] !== -1) return;
        cells[c.y * N + c.x] = match.turn;
        last = c.y * N + c.x;
        moves++;
        api.tone({ f: match.turn ? 420 : 560, d: 0.05, v: 0.3, type: 'triangle' });
        const line = fiveFrom(c.x, c.y);
        if (line) { winLine = line; winT = 0; match.finish(match.turn); }
        else if (moves === N * N) match.finish(-1);
        else match.next();
      }

      function drawStone(g, who, x, y, r) {
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.beginPath(); g.arc(x + 1.5, y + 2, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = COLORS[who];
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(40,24,8,0.55)'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); g.fill();
      }

      function reset(mode) { cur = { x: 5, y: 5 }; match.reset(mode); }

      function pointAt(px, py) {
        const x = Math.round((px - BX) / S), y = Math.round((py - BY) / S);
        if (x < 0 || y < 0 || x >= N || y >= N) return null;
        if (Math.hypot(px - (BX + x * S), py - (BY + y * S)) > S * 0.62) return null;
        return { x, y };
      }

      function update(dt) {
        if (winLine) winT = Math.min(1, winT + dt * 2.5);
        if (match.update(dt)) return;
        const p = input.pointer;
        if (input.hit('ArrowLeft', 'KeyA')) cur.x = (cur.x + N - 1) % N;
        if (input.hit('ArrowRight', 'KeyD')) cur.x = (cur.x + 1) % N;
        if (input.hit('ArrowUp', 'KeyW')) cur.y = (cur.y + N - 1) % N;
        if (input.hit('ArrowDown', 'KeyS')) cur.y = (cur.y + 1) % N;
        if (p.moved && p.type === 'mouse') { const q = pointAt(p.x, p.y); if (q) cur = q; }
        let pick = null;
        if (p.justDown) { const q = pointAt(p.x, p.y); if (q) { cur = q; pick = q; } }
        if (input.hit('Space', 'Enter')) pick = { x: cur.x, y: cur.y };
        if (pick) { if (cells[pick.y * N + pick.x] === -1) place(pick); else api.sfx('wall'); }
      }

      function draw(g) {
        g.fillStyle = '#080814'; g.fillRect(0, 0, W, 640);
        match.drawHeader(g);
        // wooden board
        const pad = 18, size = (N - 1) * S;
        g.fillStyle = '#b5874a'; g.fillRect(BX - pad, BY - pad, size + pad * 2, size + pad * 2);
        g.fillStyle = '#c89a5a'; g.fillRect(BX - pad + 3, BY - pad + 3, size + pad * 2 - 6, size + pad * 2 - 6);
        g.strokeStyle = '#7a5428'; g.lineWidth = 1.5;
        for (let i = 0; i < N; i++) {
          g.beginPath(); g.moveTo(BX + i * S, BY); g.lineTo(BX + i * S, BY + size); g.stroke();
          g.beginPath(); g.moveTo(BX, BY + i * S); g.lineTo(BX + size, BY + i * S); g.stroke();
        }
        g.fillStyle = '#7a5428';
        [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]].forEach(([x, y]) => g.fillRect(BX + x * S - 3, BY + y * S - 3, 6, 6));

        // stones
        for (let i = 0; i < N * N; i++) {
          if (cells[i] < 0) continue;
          const x = BX + (i % N) * S, y = BY + Math.floor(i / N) * S;
          drawStone(g, cells[i], x, y, S * 0.42);
          if (i === last && !winLine) { g.fillStyle = cells[i] === 0 ? '#000' : '#fff'; g.fillRect(x - 2, y - 2, 4, 4); }
        }

        // cursor / ghost stone
        if (match.isHumanTurn() && input.pointer.type !== 'touch' && cells[cur.y * N + cur.x] === -1) {
          g.globalAlpha = 0.4;
          drawStone(g, match.turn, BX + cur.x * S, BY + cur.y * S, S * 0.42);
          g.globalAlpha = 1;
        }

        if (winLine) {
          const [x1, y1, x2, y2] = winLine;
          const ax = BX + x1 * S, ay = BY + y1 * S, bx = BX + x2 * S, by = BY + y2 * S;
          g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.lineCap = 'round';
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (bx - ax) * winT, ay + (by - ay) * winT); g.stroke();
          g.lineCap = 'butt';
        }
        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ cells, match, moves, place }) };
    },
  });
})();
