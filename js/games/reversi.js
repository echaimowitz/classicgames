/* REVERSI - outflank your opponent's discs to flip them to your colour.
   Highlighted squares show your legal moves. Most discs when the board fills wins.
   vs CPU (easy / medium / hard) or 2 players on one device. */
(function () {
  'use strict';
  const W = 360;
  const N = 8, CELL = 40, BX = (W - N * CELL) / 2, BY = 150;
  const COLORS = CG.boardkit.colors('reversi', ['#4ef0ff', '#ff4fd8']);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // classic positional weights: corners great, squares next to corners risky
  const WEIGHTS = [
    100, -20, 10, 5, 5, 10, -20, 100,
    -20, -50, -2, -2, -2, -2, -50, -20,
    10, -2, 1, 1, 1, 1, -2, 10,
    5, -2, 1, 0, 0, 1, -2, 5,
    5, -2, 1, 0, 0, 1, -2, 5,
    10, -2, 1, 1, 1, 1, -2, 10,
    -20, -50, -2, -2, -2, -2, -50, -20,
    100, -20, 10, 5, 5, 10, -20, 100,
  ];
  const K = CG.boardkit;

  function drawDisc(g, who, cx, cy, r, squash) {
    const sx = squash === undefined ? 1 : Math.max(0.08, squash);
    g.save();
    g.translate(cx, cy);
    g.scale(sx, 1);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath(); g.arc(1.5, 2.5, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = COLORS[who];
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, r * 0.7, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  CG.register({
    id: 'reversi',
    title: 'Reversi',
    category: 'board',
    tagline: 'Trap discs between yours to flip them. Grab the corners!',
    color: '#5ee35e',
    modes: K.MODES,
    cardStat: () => K.cardStat('reversi'),
    controls: {
      touch: ['TAP A GLOWING SQUARE'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      const cs = 13, ox = 28, oy = 8;
      g.fillStyle = '#0c4a30'; g.fillRect(ox, oy, cs * 8, cs * 8);
      g.fillStyle = '#07301f';
      for (let i = 1; i < 8; i++) { g.fillRect(ox + i * cs, oy, 1, cs * 8); g.fillRect(ox, oy + i * cs, cs * 8, 1); }
      const set = { 27: 0, 28: 1, 35: 1, 36: 0, 29: 0, 37: 0, 44: 1, 20: 1, 43: 0, 19: 0, 21: 1 };
      for (const i in set) drawDisc(g, set[i], ox + (i % 8) * cs + cs / 2, oy + Math.floor(i / 8) * cs + cs / 2, cs * 0.4);
    },

    create(api) {
      const { input } = api;
      let board, flipT, last, cur, passMsg, passT, moves;

      // ---------- rules ----------
      function flipsFor(b, i, who) {
        if (b[i] >= 0) return null;
        const x0 = i % N, y0 = Math.floor(i / N);
        let all = null;
        for (const [dx, dy] of DIRS) {
          let x = x0 + dx, y = y0 + dy;
          const run = [];
          while (x >= 0 && x < N && y >= 0 && y < N && b[y * N + x] === 1 - who) { run.push(y * N + x); x += dx; y += dy; }
          if (run.length && x >= 0 && x < N && y >= 0 && y < N && b[y * N + x] === who) (all || (all = [])).push(...run);
        }
        return all;
      }
      function legal(b, who) {
        const out = [];
        for (let i = 0; i < N * N; i++) { const f = flipsFor(b, i, who); if (f) out.push({ i, f }); }
        return out;
      }
      const count = (b, who) => b.reduce((n, v) => n + (v === who ? 1 : 0), 0);

      // ---------- AI ----------
      function evaluate(b, who) {
        let s = 0;
        for (let i = 0; i < 64; i++) { if (b[i] === who) s += WEIGHTS[i]; else if (b[i] === 1 - who) s -= WEIGHTS[i]; }
        s += 5 * (legal(b, who).length - legal(b, 1 - who).length);
        return s;
      }
      let nodes = 0;
      function negamax(b, depth, alpha, beta, who, timeUp) {
        if ((++nodes & 511) === 0 && timeUp()) throw K.TIMEOUT;
        const ms = legal(b, who);
        if (!ms.length) {
          if (!legal(b, 1 - who).length) return (count(b, who) - count(b, 1 - who)) * 1000; // game over
          return -negamax(b, depth - 1, -beta, -alpha, 1 - who, timeUp);              // forced pass
        }
        if (depth <= 0) return evaluate(b, who);
        ms.sort((a, c) => WEIGHTS[c.i] - WEIGHTS[a.i]);
        let best = -Infinity;
        for (const m of ms) {
          b[m.i] = who; m.f.forEach((k) => { b[k] = who; });
          const s = -negamax(b, depth - 1, -beta, -alpha, 1 - who, timeUp);
          b[m.i] = -1; m.f.forEach((k) => { b[k] = 1 - who; });
          if (s > best) best = s;
          if (s > alpha) alpha = s;
          if (alpha >= beta) break;
        }
        return best;
      }
      function searchRoot(depth, timeUp, noise) {
        const me = match.turn, b = board.slice();
        let best = -Infinity, pick = null;
        for (const m of legal(b, me)) {
          b[m.i] = me; m.f.forEach((k) => { b[k] = me; });
          const s = -negamax(b, depth - 1, -Infinity, Infinity, 1 - me, timeUp) + (noise ? api.rand(-noise, noise) : 0);
          b[m.i] = -1; m.f.forEach((k) => { b[k] = 1 - me; });
          if (s > best) { best = s; pick = m.i; }
        }
        return pick;
      }
      function cpuChoice(level) {
        const ms = legal(board, match.turn);
        if (level === 'easy') {
          if (Math.random() < 0.5) return api.pick(ms).i;
          return ms.reduce((a, c) => (c.f.length > a.f.length ? c : a)).i; // greedy: most flips
        }
        if (level === 'medium') return searchRoot(2, () => false, 12);
        return K.deepen(9, 500, (d, timeUp) => searchRoot(d, timeUp, 0)) ?? ms[0].i;
      }

      // ---------- match ----------
      const match = K.match(api, {
        id: 'reversi',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => drawDisc(g, who, x, y, s),
        newRound() {
          board = new Array(64).fill(-1);
          board[27] = 1; board[36] = 1; board[28] = 0; board[35] = 0;
          flipT = new Array(64).fill(0);
          last = -1; passMsg = ''; passT = 0;
          moves = legal(board, 0);
        },
        cpuMove(level) { play(cpuChoice(level)); },
        statusText: () => count(board, 0) + ' DISCS  VS  ' + count(board, 1),
      });

      function play(i) {
        const who = match.turn;
        const f = flipsFor(board, i, who);
        if (!f) return;
        board[i] = who;
        f.forEach((k) => { board[k] = who; flipT[k] = 1; });
        last = i;
        api.tone({ f: 330 + f.length * 60, d: 0.08, v: 0.35, type: 'triangle' });

        const other = 1 - who;
        if (legal(board, other).length) {
          match.next();
        } else if (legal(board, who).length) {
          // the other side must pass; same player goes again
          passMsg = (match.cpu ? (other === 1 ? 'CPU' : 'YOU') : 'P' + (other + 1)) + ' MUST PASS';
          passT = 1.8;
          api.sfx('hard');
          match.next(); match.next();
        } else {
          const a = count(board, 0), b = count(board, 1);
          match.finish(a > b ? 0 : b > a ? 1 : -1);
        }
        moves = legal(board, match.turn);
      }

      function reset(mode) { cur = { x: 2, y: 3 }; match.reset(mode); }

      function update(dt) {
        for (let i = 0; i < 64; i++) if (flipT[i] > 0) flipT[i] = Math.max(0, flipT[i] - dt * 4);
        if (passT > 0) passT -= dt;
        if (match.update(dt)) return;

        const p = input.pointer;
        const cell = (x, y) => {
          const cx = Math.floor((x - BX) / CELL), cy = Math.floor((y - BY) / CELL);
          return cx >= 0 && cx < N && cy >= 0 && cy < N ? { x: cx, y: cy } : null;
        };
        if (p.moved && p.type === 'mouse') { const c = cell(p.x, p.y); if (c) cur = c; }
        if (input.hit('ArrowLeft', 'KeyA')) cur.x = (cur.x + N - 1) % N;
        if (input.hit('ArrowRight', 'KeyD')) cur.x = (cur.x + 1) % N;
        if (input.hit('ArrowUp', 'KeyW')) cur.y = (cur.y + N - 1) % N;
        if (input.hit('ArrowDown', 'KeyS')) cur.y = (cur.y + 1) % N;
        let pick = null;
        if (p.justDown) { const c = cell(p.x, p.y); if (c) { cur = c; pick = c; } }
        if (input.hit('Space', 'Enter')) pick = cur;
        if (pick) {
          const i = pick.y * N + pick.x;
          if (moves.some((m) => m.i === i)) play(i); else api.sfx('wall');
        }
      }

      function draw(g) {
        g.fillStyle = '#080814';
        g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // felt board
        g.fillStyle = '#0c4a30';
        g.fillRect(BX - 6, BY - 6, N * CELL + 12, N * CELL + 12);
        g.fillStyle = '#1d6b47';
        g.fillRect(BX - 6, BY - 6, N * CELL + 12, 3);
        g.fillStyle = '#07301f';
        for (let k = 0; k <= N; k++) { g.fillRect(BX + k * CELL - 1, BY, 2, N * CELL); g.fillRect(BX, BY + k * CELL - 1, N * CELL, 2); }
        [[2, 2], [6, 2], [2, 6], [6, 6]].forEach(([x, y]) => g.fillRect(BX + x * CELL - 3, BY + y * CELL - 3, 6, 6));

        // legal-move hints for the human
        if (match.isHumanTurn()) {
          const pulse = 0.25 + Math.sin(performance.now() / 220) * 0.1;
          moves.forEach((m) => {
            const x = BX + (m.i % N) * CELL + CELL / 2, y = BY + Math.floor(m.i / N) * CELL + CELL / 2;
            g.fillStyle = COLORS[match.turn];
            g.globalAlpha = pulse;
            g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
          });
          g.globalAlpha = 1;
          const ci = cur.y * N + cur.x;
          if (board[ci] < 0 && moves.some((m) => m.i === ci)) {
            g.globalAlpha = 0.4;
            drawDisc(g, match.turn, BX + cur.x * CELL + CELL / 2, BY + cur.y * CELL + CELL / 2, CELL * 0.4);
            g.globalAlpha = 1;
          }
          g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
          g.strokeRect(BX + cur.x * CELL + 2, BY + cur.y * CELL + 2, CELL - 4, CELL - 4);
        }

        // discs (flip animation: squash to a sliver, swap colour, grow back)
        for (let i = 0; i < 64; i++) {
          if (board[i] < 0) continue;
          const x = BX + (i % N) * CELL + CELL / 2, y = BY + Math.floor(i / N) * CELL + CELL / 2;
          const t = flipT[i];
          const who = t > 0.5 ? 1 - board[i] : board[i];
          drawDisc(g, who, x, y, CELL * 0.4, Math.abs(1 - 2 * t));
        }
        if (last >= 0) {
          g.fillStyle = '#ffd23f';
          g.fillRect(BX + (last % N) * CELL + CELL / 2 - 2, BY + Math.floor(last / N) * CELL + CELL / 2 - 2, 4, 4);
        }
        if (passT > 0) {
          g.fillStyle = 'rgba(0,0,0,0.75)';
          g.fillRect(0, BY + N * CELL / 2 - 26, W, 52);
          api.text(g, passMsg, W / 2, BY + N * CELL / 2 - 10, 3, '#ffd23f', 'center');
        }
        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ board, match, moves }) };
    },
  });
})();
