/* TIC-TAC-TOE - three in a row wins.
   vs CPU (easy / medium / unbeatable hard) or 2 players on one device. */
(function () {
  'use strict';
  const W = 360;
  const CELL = 96, BX = (W - CELL * 3) / 2, BY = 184;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const COLORS = CG.boardkit.colors('tic-tac-toe', ['#4ef0ff', '#ff4fd8']);
  const K = CG.boardkit;

  function check(b) {
    for (const l of LINES) {
      if (b[l[0]] >= 0 && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { w: b[l[0]], line: l };
    }
    return b.every((v) => v >= 0) ? { w: -1 } : null;
  }

  // full game-tree search: +score means good for `me`; quicker wins score higher
  function minimax(b, who, me, depth) {
    const r = check(b);
    if (r) return r.w === -1 ? 0 : (r.w === me ? 10 - depth : depth - 10);
    let best = who === me ? -99 : 99;
    for (let i = 0; i < 9; i++) {
      if (b[i] >= 0) continue;
      b[i] = who;
      const s = minimax(b, 1 - who, me, depth + 1);
      b[i] = -1;
      best = who === me ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }

  function drawMark(g, who, cx, cy, size, t) {
    const s = size * (t === undefined ? 1 : Math.min(1, t));
    g.strokeStyle = COLORS[who];
    g.lineWidth = Math.max(3, size / 3.2);
    g.lineCap = 'square';
    g.beginPath();
    if (who === 0) {
      g.moveTo(cx - s, cy - s); g.lineTo(cx + s, cy + s);
      g.moveTo(cx + s, cy - s); g.lineTo(cx - s, cy + s);
    } else {
      g.arc(cx, cy, s, 0, Math.PI * 2);
    }
    g.stroke();
  }

  CG.register({
    id: 'tic-tac-toe',
    title: 'Tic-Tac-Toe',
    category: 'board',
    tagline: 'Three in a row. Beat the CPU on easy, or try to tie the unbeatable hard mode.',
    color: '#4ef0ff',
    modes: K.MODES,
    cardStat: () => K.cardStat('tic-tac-toe'),
    controls: {
      touch: ['TAP A SQUARE TO PLAY'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      g.fillStyle = '#3a3a60';
      g.fillRect(64, 14, 4, 92); g.fillRect(94, 14, 4, 92);
      g.fillRect(36, 42, 90, 4); g.fillRect(36, 72, 90, 4);
      drawMark(g, 0, 50, 28, 9); drawMark(g, 1, 81, 59, 10); drawMark(g, 0, 112, 90, 9);
      drawMark(g, 1, 112, 28, 10);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(42, 20); g.lineTo(120, 98); g.stroke();
    },

    create(api) {
      const { input } = api;
      let board, anim, win, winT, cur;

      const match = K.match(api, {
        id: 'tic-tac-toe',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => drawMark(g, who, x, y, s * 0.7),
        newRound() { board = new Array(9).fill(-1); anim = new Array(9).fill(0); win = null; winT = 0; },
        cpuMove(level) { play(cpuChoice(level)); },
      });

      function play(i) {
        board[i] = match.turn;
        anim[i] = 0.01;
        api.sfx('blip');
        const r = check(board);
        if (r) { win = r; match.finish(r.w); } else match.next();
      }

      function cpuChoice(level) {
        const me = match.turn;
        const empty = [];
        for (let i = 0; i < 9; i++) if (board[i] < 0) empty.push(i);
        const winning = (who) => empty.find((i) => { board[i] = who; const r = check(board); board[i] = -1; return r && r.w === who; });
        const bestMoves = () => {
          let best = -99, list = [];
          empty.forEach((i) => {
            board[i] = me;
            const s = minimax(board, 1 - me, me, 1);
            board[i] = -1;
            if (s > best) { best = s; list = [i]; } else if (s === best) list.push(i);
          });
          return list;
        };
        if (level === 'hard') return api.pick(bestMoves());
        const w = winning(me);
        if (level === 'easy') {
          if (w !== undefined && Math.random() < 0.5) return w;
          return api.pick(empty);
        }
        // medium: always takes a win and blocks yours, otherwise sometimes plays the best move
        if (w !== undefined) return w;
        const block = winning(1 - me);
        if (block !== undefined) return block;
        return Math.random() < 0.55 ? api.pick(bestMoves()) : api.pick(empty);
      }

      function reset(mode) {
        cur = { x: 1, y: 1 };
        match.reset(mode);
      }

      function update(dt) {
        for (let i = 0; i < 9; i++) if (anim[i] > 0 && anim[i] < 1) anim[i] = Math.min(1, anim[i] + dt * 7);
        if (win) winT = Math.min(1, winT + dt * 3);
        if (match.update(dt)) return;

        // ---- human move
        const p = input.pointer;
        const cell = (x, y) => {
          const cx = Math.floor((x - BX) / CELL), cy = Math.floor((y - BY) / CELL);
          return cx >= 0 && cx < 3 && cy >= 0 && cy < 3 ? { x: cx, y: cy } : null;
        };
        if (p.moved && p.type === 'mouse') { const c = cell(p.x, p.y); if (c) cur = c; }
        if (input.hit('ArrowLeft', 'KeyA')) cur.x = (cur.x + 2) % 3;
        if (input.hit('ArrowRight', 'KeyD')) cur.x = (cur.x + 1) % 3;
        if (input.hit('ArrowUp', 'KeyW')) cur.y = (cur.y + 2) % 3;
        if (input.hit('ArrowDown', 'KeyS')) cur.y = (cur.y + 1) % 3;
        let pick = null;
        if (p.justDown) { const c = cell(p.x, p.y); if (c) { cur = c; pick = c; } }
        if (input.hit('Space', 'Enter')) pick = cur;
        if (pick) {
          const i = pick.y * 3 + pick.x;
          if (board[i] < 0) play(i); else api.sfx('wall');
        }
      }

      function draw(g) {
        g.fillStyle = '#080814';
        g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // cursor / hover
        if (match.isHumanTurn()) {
          const i = cur.y * 3 + cur.x;
          if (board[i] < 0) {
            g.fillStyle = 'rgba(255,255,255,0.06)';
            g.fillRect(BX + cur.x * CELL, BY + cur.y * CELL, CELL, CELL);
            g.globalAlpha = 0.25;
            drawMark(g, match.turn, BX + cur.x * CELL + CELL / 2, BY + cur.y * CELL + CELL / 2, CELL * 0.28);
            g.globalAlpha = 1;
          }
        }
        // grid
        g.fillStyle = '#3a3a60';
        for (let k = 1; k < 3; k++) {
          g.fillRect(BX + k * CELL - 3, BY + 6, 6, CELL * 3 - 12);
          g.fillRect(BX + 6, BY + k * CELL - 3, CELL * 3 - 12, 6);
        }
        // marks
        for (let i = 0; i < 9; i++) {
          if (board[i] < 0) continue;
          const x = BX + (i % 3) * CELL + CELL / 2, y = BY + Math.floor(i / 3) * CELL + CELL / 2;
          const dim = win && win.line && !win.line.includes(i);
          g.globalAlpha = dim ? 0.35 : 1;
          drawMark(g, board[i], x, y, CELL * 0.28, anim[i]);
        }
        g.globalAlpha = 1;
        // winning line
        if (win && win.line) {
          const a = win.line[0], b = win.line[2];
          const ax = BX + (a % 3) * CELL + CELL / 2, ay = BY + Math.floor(a / 3) * CELL + CELL / 2;
          const bx = BX + (b % 3) * CELL + CELL / 2, by = BY + Math.floor(b / 3) * CELL + CELL / 2;
          const ex = ax - (bx - ax) * 0.18, ey = ay - (by - ay) * 0.18;
          const fx = bx + (bx - ax) * 0.18, fy = by + (by - ay) * 0.18;
          g.strokeStyle = '#ffd23f'; g.lineWidth = 7; g.lineCap = 'round';
          g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + (fx - ex) * winT, ey + (fy - ey) * winT); g.stroke();
        }
        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ board, match }) };
    },
  });
})();
