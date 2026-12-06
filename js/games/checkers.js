/* CHECKERS - American rules: move diagonally forward, jumps are mandatory,
   keep jumping when you can, reach the far row to become a king (moves both ways).
   Take all your opponent's pieces or leave them with no moves to win.
   vs CPU (easy / medium / hard) or 2 players on one device. */
(function () {
  'use strict';
  const W = 360;
  const N = 8, CELL = 40, BX = (W - N * CELL) / 2, BY = 150;
  const COLORS = CG.boardkit.colors('checkers', ['#ff4d6d', '#cfd3ff']);
  const DRAW_PLIES = 60; // this many moves with no capture or new king = draw
  const K = CG.boardkit;

  // board values: 0 empty, 1 P1 man, 2 P1 king, 3 P2 man, 4 P2 king
  const owner = (v) => (v === 1 || v === 2 ? 0 : v >= 3 ? 1 : -1);
  const isKing = (v) => v === 2 || v === 4;
  const sq = (x, y) => y * N + x;

  function genMoves(b, who) {
    const caps = [], steps = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i];
      if (owner(v) !== who) continue;
      const x = i % N, y = Math.floor(i / N);
      const fwd = who === 0 ? -1 : 1;
      const dirs = isKing(v) ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, fwd], [-1, fwd]];
      // jumps (depth-first so multi-jumps become one move)
      const jump = (bb, cx, cy, path, taken, piece) => {
        let extended = false;
        {
          for (const [dx, dy] of dirs) {
            const mx = cx + dx, my = cy + dy, lx = cx + 2 * dx, ly = cy + 2 * dy;
            if (lx < 0 || lx >= N || ly < 0 || ly >= N) continue;
            const mid = sq(mx, my), land = sq(lx, ly);
            if (owner(bb[mid]) !== 1 - who || bb[land] !== 0) continue;
            const nb = bb.slice();
            nb[mid] = 0; nb[sq(cx, cy)] = 0; nb[land] = piece;
            extended = true;
            // a man that reaches the king row stops there (American rules)
            const crowned = !isKing(piece) && (ly === 0 || ly === N - 1);
            if (crowned) caps.push({ from: i, path: path.concat(land), caps: taken.concat(mid) });
            else jump(nb, lx, ly, path.concat(land), taken.concat(mid), piece);
          }
        }
        if (!extended && path.length) caps.push({ from: i, path, caps: taken });
      };
      jump(b, x, y, [], [], v);
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < N && ny >= 0 && ny < N && b[sq(nx, ny)] === 0) steps.push({ from: i, path: [sq(nx, ny)], caps: [] });
      }
    }
    return caps.length ? caps : steps;
  }

  function apply(b, m) {
    const nb = b.slice();
    let v = nb[m.from];
    nb[m.from] = 0;
    m.caps.forEach((c) => { nb[c] = 0; });
    const to = m.path[m.path.length - 1];
    const row = Math.floor(to / N);
    let crowned = false;
    if (v === 1 && row === 0) { v = 2; crowned = true; }
    if (v === 3 && row === N - 1) { v = 4; crowned = true; }
    nb[to] = v;
    return { board: nb, crowned };
  }

  function drawPiece(g, v, cx, cy, r) {
    const who = owner(v);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.arc(cx + 1.5, cy + 3, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = CG.boardkit.shade(COLORS[who], 0.6);
    g.beginPath(); g.arc(cx, cy + 2, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = COLORS[who];
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r * 0.66, 0, Math.PI * 2); g.stroke();
    if (isKing(v)) {
      // little pixel crown
      const s = r / 7;
      g.fillStyle = '#ffd23f';
      g.fillRect(cx - 4 * s, cy - 1 * s, 8 * s, 4 * s);
      g.fillRect(cx - 4 * s, cy - 4 * s, 2 * s, 3 * s);
      g.fillRect(cx - 1 * s, cy - 5 * s, 2 * s, 4 * s);
      g.fillRect(cx + 2 * s, cy - 4 * s, 2 * s, 3 * s);
    }
  }

  CG.register({
    id: 'checkers',
    title: 'Checkers',
    category: 'board',
    tagline: 'Jump, double-jump and crown your kings. Legal moves light up.',
    color: '#ff4d6d',
    modes: K.MODES,
    cardStat: () => K.cardStat('checkers'),
    controls: {
      touch: ['TAP A PIECE, THEN A SQUARE'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      const cs = 13, ox = 28, oy = 8;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? '#3a2a5a' : '#151528';
        g.fillRect(ox + x * cs, oy + y * cs, cs, cs);
      }
      const p = { 1: 3, 3: 3, 5: 3, 10: 3, 12: 3, 14: 3, 26: 4, 33: 1, 49: 1, 51: 1, 53: 1, 55: 1, 42: 2, 60: 1, 62: 1 };
      for (const i in p) drawPiece(g, p[i], ox + (i % 8) * cs + cs / 2, oy + Math.floor(i / 8) * cs + cs / 2 - 1, cs * 0.38);
    },

    create(api) {
      const { input } = api;
      let board, moves, sel, steps, cur, quiet, lastMove, slide, plies;

      // ---------- AI ----------
      function evaluate(b, who) {
        let s = 0;
        for (let i = 0; i < 64; i++) {
          const v = b[i];
          if (!v) continue;
          const o = owner(v), y = Math.floor(i / N), x = i % N;
          let val = isKing(v) ? 175 : 100 + (o === 0 ? (7 - y) : y) * 4; // men like to advance
          if (x >= 2 && x <= 5 && y >= 2 && y <= 5) val += 6;               // and the centre
          if (!isKing(v) && (o === 0 ? y === 7 : y === 0)) val += 8;        // back row guards
          s += o === who ? val : -val;
        }
        return s;
      }
      let nodes = 0;
      function negamax(b, depth, alpha, beta, who, ply, timeUp) {
        if ((++nodes & 511) === 0 && timeUp()) throw K.TIMEOUT;
        const ms = genMoves(b, who);
        if (!ms.length) return -10000 + ply;
        if (depth <= 0 && !ms[0].caps.length) return evaluate(b, who); // keep searching through captures
        if (depth <= -6) return evaluate(b, who);
        let best = -Infinity;
        for (const m of ms) {
          const s = -negamax(apply(b, m).board, depth - 1, -beta, -alpha, 1 - who, ply + 1, timeUp);
          if (s > best) best = s;
          if (s > alpha) alpha = s;
          if (alpha >= beta) break;
        }
        return best;
      }
      function searchRoot(depth, timeUp, noise) {
        let best = -Infinity, pick = moves[0];
        const order = moves.slice().sort(() => Math.random() - 0.5); // variety between equal moves
        for (const m of order) {
          const s = -negamax(apply(board, m).board, depth - 1, -Infinity, Infinity, 1 - match.turn, 1, timeUp) + (noise ? api.rand(-noise, noise) : 0);
          if (s > best) { best = s; pick = m; }
        }
        return pick;
      }
      function cpuChoice(level) {
        if (level === 'easy') return Math.random() < 0.6 ? api.pick(moves) : searchRoot(1, () => false, 30);
        if (level === 'medium') return searchRoot(3, () => false, 20);
        return K.deepen(12, 550, (d, timeUp) => searchRoot(d, timeUp, 0)) || moves[0];
      }

      // ---------- match ----------
      const count = (who) => board.reduce((n, v) => n + (owner(v) === who ? 1 : 0), 0);
      const match = K.match(api, {
        id: 'checkers',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => drawPiece(g, who === 0 ? 1 : 3, x, y, s),
        newRound() {
          board = new Array(64).fill(0);
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            if ((x + y) % 2 === 0) continue;
            if (y <= 2) board[sq(x, y)] = 3;
            else if (y >= 5) board[sq(x, y)] = 1;
          }
          sel = -1; steps = []; quiet = 0; lastMove = null; slide = null; plies = 0;
          moves = genMoves(board, match.turn);
        },
        cpuMove(level) { commit(cpuChoice(level)); },
        statusText: () => {
          if (match.isHumanTurn() && moves.length && moves[0].caps.length) return 'YOU MUST JUMP!';
          return 'PIECES ' + count(0) + '  VS  ' + count(1);
        },
      });

      function commit(m) {
        const r = apply(board, m);
        board = r.board;
        lastMove = m;
        slide = { pts: [m.from].concat(m.path), t: 0 };
        sel = -1; steps = [];
        plies++;
        quiet = m.caps.length || r.crowned ? 0 : quiet + 1;
        if (r.crowned) api.sfx('power');
        else if (m.caps.length) api.sfx(m.caps.length > 1 ? 'bonus' : 'hit');
        else api.sfx('blip');
        const other = 1 - match.turn;
        if (!genMoves(board, other).length) { match.finish(match.turn); return; }
        if (quiet >= DRAW_PLIES) { match.finish(-1); return; }
        match.next();
        moves = genMoves(board, match.turn);
      }

      const candidates = () => moves.filter((m) => m.from === sel && steps.every((s, k) => m.path[k] === s));
      const movable = () => new Set(moves.map((m) => m.from));

      function tapSquare(i) {
        const mov = movable();
        if (sel >= 0) {
          const targets = candidates().map((m) => m.path[steps.length]);
          if (targets.includes(i)) {
            steps.push(i);
            const done = candidates().find((m) => m.path.length === steps.length);
            if (done) commit(done); else api.sfx('hit'); // mid multi-jump: keep going
            return;
          }
          if (steps.length) { api.sfx('wall'); return; } // must finish the jump sequence
        }
        if (mov.has(i)) { sel = i; steps = []; api.sfx('blip'); }
        else if (owner(board[i]) === match.turn) { api.sfx('wall'); sel = -1; } // can't move (e.g. a jump elsewhere is required)
        else sel = -1;
      }

      function reset(mode) { cur = { x: 2, y: 5 }; match.reset(mode); }

      function update(dt) {
        if (slide) {
          slide.t += dt / 0.16;
          if (slide.t >= slide.pts.length - 1) slide = null;
          else return;
        }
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
        if (p.justDown) { const c = cell(p.x, p.y); if (c) { cur = c; tapSquare(sq(c.x, c.y)); } }
        else if (input.hit('Space', 'Enter')) tapSquare(sq(cur.x, cur.y));
      }

      function draw(g) {
        g.fillStyle = '#080814';
        g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // board
        g.fillStyle = '#2a2a48';
        g.fillRect(BX - 6, BY - 6, N * CELL + 12, N * CELL + 12);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          g.fillStyle = (x + y) % 2 ? '#3a2a5a' : '#151528';
          g.fillRect(BX + x * CELL, BY + y * CELL, CELL, CELL);
        }
        // last move trail
        if (lastMove && !slide) {
          g.fillStyle = 'rgba(255,210,63,0.16)';
          [lastMove.from].concat(lastMove.path).forEach((i) => g.fillRect(BX + (i % N) * CELL, BY + Math.floor(i / N) * CELL, CELL, CELL));
        }

        const human = match.isHumanTurn() && !slide;
        if (human) {
          // pieces that can move
          g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2;
          movable().forEach((i) => g.strokeRect(BX + (i % N) * CELL + 2, BY + Math.floor(i / N) * CELL + 2, CELL - 4, CELL - 4));
          // selected piece + its next landing squares
          if (sel >= 0) {
            const at = steps.length ? steps[steps.length - 1] : sel;
            g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
            g.strokeRect(BX + (at % N) * CELL + 2, BY + Math.floor(at / N) * CELL + 2, CELL - 4, CELL - 4);
            const pulse = 0.45 + Math.sin(performance.now() / 150) * 0.2;
            candidates().forEach((m) => {
              const t = m.path[steps.length];
              g.fillStyle = 'rgba(94,227,94,' + pulse + ')';
              g.beginPath(); g.arc(BX + (t % N) * CELL + CELL / 2, BY + Math.floor(t / N) * CELL + CELL / 2, 7, 0, Math.PI * 2); g.fill();
            });
          }
        }

        // pieces
        const slideTo = slide ? slide.pts[slide.pts.length - 1] : -1;
        const midJump = sel >= 0 && steps.length ? steps[steps.length - 1] : -1;
        const capturedSoFar = new Set();
        if (midJump >= 0) {
          const m = candidates()[0];
          if (m) m.caps.slice(0, steps.length).forEach((c) => capturedSoFar.add(c));
        }
        for (let i = 0; i < 64; i++) {
          const v = board[i];
          if (!v || i === slideTo || (midJump >= 0 && i === sel)) continue;
          const x = BX + (i % N) * CELL + CELL / 2, y = BY + Math.floor(i / N) * CELL + CELL / 2;
          g.globalAlpha = capturedSoFar.has(i) ? 0.3 : 1;
          drawPiece(g, v, x, y, CELL * 0.36);
        }
        g.globalAlpha = 1;
        if (midJump >= 0) drawPiece(g, board[sel], BX + (midJump % N) * CELL + CELL / 2, BY + Math.floor(midJump / N) * CELL + CELL / 2, CELL * 0.36);
        if (slide) {
          const k = Math.min(Math.floor(slide.t), slide.pts.length - 2), f = slide.t - k;
          const a = slide.pts[k], b = slide.pts[k + 1];
          const x = BX + ((a % N) + ((b % N) - (a % N)) * f) * CELL + CELL / 2;
          const y = BY + (Math.floor(a / N) + (Math.floor(b / N) - Math.floor(a / N)) * f) * CELL + CELL / 2;
          drawPiece(g, board[slideTo], x, y - Math.sin(f * Math.PI) * 6, CELL * 0.36);
        }

        // keyboard cursor
        if (human && input.pointer.type !== 'touch') {
          g.strokeStyle = 'rgba(78,240,255,0.6)'; g.lineWidth = 2;
          g.strokeRect(BX + cur.x * CELL + 5, BY + cur.y * CELL + 5, CELL - 10, CELL - 10);
        }
        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ board, moves, match, sel, steps }) };
    },
  });
})();
