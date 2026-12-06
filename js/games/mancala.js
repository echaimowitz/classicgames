/* MANCALA - the classic seed-sowing game (Kalah rules, 4 seeds per pit).
   Pick one of your pits: its seeds are sown one at a time around the board
   (counter-clockwise, skipping your opponent's store).
   - Last seed in your own store: take another turn.
   - Last seed in an empty pit on your side: capture it and the seeds opposite.
   When either side runs out, the rest go to their owner. Most seeds wins.

   Board (portrait): your pits are the left column (sown top to bottom into
   your store at the bottom); the opponent's pits are the right column (sown
   bottom to top into their store at the top). */
(function () {
  'use strict';
  const W = 360;
  const K = CG.boardkit;
  const COLORS = K.colors('mancala', ['#ffd23f', '#5b8cff']);
  const SEEDS = 4;
  const STORE = [6, 13];
  const PIT_W = 116, PIT_H = 50, PH = 54, PY = 152;
  const LX = 112, RX = 248;                       // column centers
  const STORE_RECT = [{ x: 48, y: 482, w: 264, h: 48 }, { x: 48, y: 98, w: 264, h: 48 }];
  const SEED_COLORS = ['#f2ead3', '#9fe8ff', '#ffc8a0', '#d4c1ff', '#b8f5c0', '#ffb3c8'];

  // where each of the 14 slots is drawn
  function slotCenter(i) {
    if (i === 6) return { x: W / 2, y: STORE_RECT[0].y + STORE_RECT[0].h / 2 };
    if (i === 13) return { x: W / 2, y: STORE_RECT[1].y + STORE_RECT[1].h / 2 };
    if (i < 6) return { x: LX, y: PY + i * PH + PH / 2 };
    return { x: RX, y: PY + (12 - i) * PH + PH / 2 };
  }
  const pitsOf = (who) => (who === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
  const opposite = (i) => 12 - i;

  // ---- pure game logic (used by the board and by the AI) -----------------
  /** Sow from pit i for player who. Returns {b, again, path, captured}. */
  function sow(board, who, i) {
    const b = board.slice();
    let n = b[i];
    b[i] = 0;
    let j = i;
    const path = [];
    while (n > 0) {
      j = (j + 1) % 14;
      if (j === STORE[1 - who]) continue;
      b[j]++; n--; path.push(j);
    }
    let captured = 0;
    const mine = who === 0 ? j <= 5 : j >= 7 && j <= 12;
    if (mine && b[j] === 1 && b[opposite(j)] > 0) {
      captured = b[opposite(j)] + 1;
      b[STORE[who]] += captured;
      b[j] = 0; b[opposite(j)] = 0;
    }
    return { b, again: j === STORE[who], path, captured, last: j };
  }
  const sideEmpty = (b, who) => pitsOf(who).every((i) => b[i] === 0);
  function sweep(b) {
    b = b.slice();
    [0, 1].forEach((w) => pitsOf(w).forEach((i) => { b[STORE[w]] += b[i]; b[i] = 0; }));
    return b;
  }
  const over = (b) => sideEmpty(b, 0) || sideEmpty(b, 1);
  const legal = (b, who) => pitsOf(who).filter((i) => b[i] > 0);

  CG.register({
    id: 'mancala',
    title: 'Mancala',
    category: 'board',
    tagline: 'Sow seeds, chain extra turns and capture your way to the bigger store.',
    color: '#ffd23f',
    modes: K.MODES,
    cardStat: () => K.cardStat('mancala'),
    controls: {
      touch: ['TAP ONE OF YOUR PITS'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      g.fillStyle = '#5a3a1e'; g.fillRect(10, 22, 140, 76);
      g.fillStyle = '#7a5230'; g.fillRect(10, 22, 140, 4);
      g.fillStyle = '#2e1c0c';
      g.fillRect(16, 30, 18, 60); g.fillRect(126, 30, 18, 60);
      for (let i = 0; i < 6; i++) { g.fillRect(40 + i * 14, 32, 11, 24); g.fillRect(40 + i * 14, 64, 11, 24); }
      const seeds = [[44, 40], [47, 46], [58, 38], [72, 44], [86, 40], [100, 48], [44, 72], [60, 78], [74, 70], [88, 76], [102, 72], [114, 80], [20, 50], [26, 60], [22, 72], [130, 44], [136, 56]];
      seeds.forEach(([x, y], i) => { g.fillStyle = SEED_COLORS[i % SEED_COLORS.length]; g.fillRect(x, y, 4, 4); });
      g.fillStyle = COLORS[0]; g.fillRect(10, 98, 140, 3);
      g.fillStyle = COLORS[1]; g.fillRect(10, 19, 140, 3);
    },

    create(api) {
      const { input } = api;
      let board, anim, cur, lastSlot, msg, msgT;

      // ---------- AI ----------
      function evalFor(b, who) { return b[STORE[who]] - b[STORE[1 - who]]; }
      function search(b, toMove, me, depth, alpha, beta, timeUp) {
        if (timeUp && timeUp()) throw K.TIMEOUT;
        if (over(b)) { const f = sweep(b); return evalFor(f, me) * 100; }
        if (depth === 0) return evalFor(b, me) * 100 + (pitsOf(me).reduce((s, i) => s + b[i], 0) - pitsOf(1 - me).reduce((s, i) => s + b[i], 0)) * 5;
        const moves = ordered(b, toMove);
        if (toMove === me) {
          let best = -Infinity;
          for (const i of moves) {
            const r = sow(b, toMove, i);
            const v = search(r.b, r.again ? toMove : 1 - toMove, me, r.again ? depth : depth - 1, alpha, beta, timeUp);
            if (v > best) best = v;
            if (best > alpha) alpha = best;
            if (alpha >= beta) break;
          }
          return best;
        }
        let best = Infinity;
        for (const i of moves) {
          const r = sow(b, toMove, i);
          const v = search(r.b, r.again ? toMove : 1 - toMove, me, r.again ? depth : depth - 1, alpha, beta, timeUp);
          if (v < best) best = v;
          if (best < beta) beta = best;
          if (alpha >= beta) break;
        }
        return best;
      }
      // try extra-turn moves and captures first: much faster pruning
      function ordered(b, who) {
        return legal(b, who).map((i) => {
          const r = sow(b, who, i);
          return { i, k: (r.again ? 100 : 0) + r.captured * 5 };
        }).sort((a, c) => c.k - a.k).map((x) => x.i);
      }
      function bestMove(b, who, maxDepth, budget) {
        return K.deepen(maxDepth, budget, (depth, timeUp) => {
          let best = null, bv = -Infinity;
          for (const i of ordered(b, who)) {
            const r = sow(b, who, i);
            // alpha sits just below the best so far: a move that is cut off can't
            // sneak ahead on the random tie-break (scores step in whole points)
            const v = search(r.b, r.again ? who : 1 - who, who, r.again ? depth : depth - 1, bv - 1, Infinity, timeUp) + Math.random() * 0.5;
            if (v > bv) { bv = v; best = i; }
          }
          return best;
        });
      }
      function cpuChoice(level) {
        const who = match.turn, moves = legal(board, who);
        if (level === 'easy') {
          // grabs an extra turn now and then, otherwise any pit
          const again = moves.filter((i) => sow(board, who, i).again);
          if (again.length && Math.random() < 0.5) return api.pick(again);
          return api.pick(moves);
        }
        if (level === 'medium') {
          if (Math.random() < 0.25) return api.pick(moves);
          return bestMove(board, who, 2, 200);
        }
        return bestMove(board, who, 14, 450);
      }

      // ---------- match ----------
      const match = K.match(api, {
        id: 'mancala',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => {
          g.fillStyle = K.shade(COLORS[who], 0.35);
          g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = COLORS[who]; g.lineWidth = 3;
          g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 0, Math.PI * 2); g.stroke();
          g.fillStyle = COLORS[who];
          g.fillRect(x - 5, y - 3, 4, 4); g.fillRect(x + 1, y - 1, 4, 4); g.fillRect(x - 2, y + 3, 4, 4);
        },
        newRound() {
          board = [];
          for (let i = 0; i < 14; i++) board.push(i === 6 || i === 13 ? 0 : SEEDS);
          anim = null; lastSlot = -1; msg = ''; msgT = 0;
        },
        cpuMove(level) { play(cpuChoice(level)); },
        statusText: () => '',
      });

      function play(i) {
        if (anim || i === null || i === undefined || board[i] === 0) return;
        const who = match.turn;
        const r = sow(board, who, i);
        // animate the sowing one seed at a time
        const n = board[i];
        board[i] = 0;
        anim = { who, from: i, path: r.path, step: 0, t: 0, result: r, dt: n > 12 ? 0.07 : 0.11 };
        api.sfx('blip');
      }

      function finishMove() {
        const { who, result } = anim;
        board = result.b;
        lastSlot = result.last;
        anim = null;
        if (result.captured) { msg = 'CAPTURED ' + result.captured + '!'; msgT = 1.2; api.sfx('bonus'); }
        if (over(board)) {
          board = sweep(board);
          const a = board[6], c = board[13];
          match.finish(a > c ? 0 : c > a ? 1 : -1);
          return;
        }
        if (result.again) {
          msg = 'GO AGAIN!'; msgT = 1.1;
          if (!result.captured) api.sfx('point');
          if (match.isCpuTurn()) match.thinkT = 0.5; // CPU moves again
        } else match.next();
      }

      function reset(mode) { cur = 2; match.reset(mode); }

      function pitAt(x, y) {
        for (let i = 0; i < 14; i++) {
          if (i === 6 || i === 13) continue;
          const c = slotCenter(i);
          if (Math.abs(x - c.x) <= PIT_W / 2 + 4 && Math.abs(y - c.y) <= PH / 2) return i;
        }
        return -1;
      }

      function update(dt) {
        if (msgT > 0) msgT -= dt;
        if (anim) {
          anim.t += dt;
          while (anim && anim.t >= anim.dt) {
            anim.t -= anim.dt;
            const j = anim.path[anim.step];
            board[j]++;
            api.tone({ f: 500 + (anim.step % 6) * 70, d: 0.04, v: 0.18, type: 'triangle' });
            anim.step++;
            if (anim.step >= anim.path.length) finishMove();
          }
          return;
        }
        if (match.update(dt)) return;
        const who = match.turn, mine = pitsOf(who);
        const p = input.pointer;
        // keyboard: Up/Down walks along the current player's column
        let ci = mine.indexOf(cur);
        if (ci < 0) { ci = 2; cur = mine[ci]; }
        const downIsNext = who === 0; // the left column runs top to bottom
        if (input.hit('ArrowUp', 'KeyW')) cur = mine[Math.max(0, Math.min(5, ci + (downIsNext ? -1 : 1)))];
        if (input.hit('ArrowDown', 'KeyS')) cur = mine[Math.max(0, Math.min(5, ci + (downIsNext ? 1 : -1)))];
        if (p.moved && p.type === 'mouse') { const i = pitAt(p.x, p.y); if (mine.includes(i)) cur = i; }
        let pick = -1;
        if (p.justDown) { const i = pitAt(p.x, p.y); if (mine.includes(i)) { cur = i; pick = i; } else if (i >= 0) api.sfx('wall'); }
        if (input.hit('Space', 'Enter')) pick = cur;
        if (pick >= 0) { if (board[pick] > 0) play(pick); else api.sfx('wall'); }
      }

      function drawSeeds(g, i, x, y, n, wide) {
        // scatter seeds in a stable pattern so they don't jitter
        const max = Math.min(n, wide ? 40 : 18);
        for (let k = 0; k < max; k++) {
          const a = k * 2.399 + i, rr = Math.sqrt(k + 0.5) * (wide ? 4.4 : 5.2);
          const sx = x + Math.cos(a) * rr * (wide ? 2.5 : 1.5), sy = y + Math.sin(a) * rr * 0.8;
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(sx + 1, sy + 1.5, 3.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = SEED_COLORS[(k + i * 3) % SEED_COLORS.length];
          g.beginPath(); g.arc(sx, sy, 3.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(sx - 2, sy - 2, 2, 2);
        }
      }

      function draw(g) {
        const T = api.text;
        g.fillStyle = '#080814'; g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // wooden board
        g.fillStyle = '#4a2f18'; g.fillRect(40, 92, W - 80, 444);
        g.fillStyle = '#6b4424'; g.fillRect(40, 92, W - 80, 4);
        g.fillStyle = '#2e1c0c'; g.fillRect(40, 532, W - 80, 4);

        // stores
        [0, 1].forEach((who) => {
          const r = STORE_RECT[who], idx = STORE[who];
          g.fillStyle = '#24160a'; g.fillRect(r.x, r.y, r.w, r.h);
          g.fillStyle = COLORS[who]; g.fillRect(r.x, who === 0 ? r.y + r.h - 3 : r.y, r.w, 3);
          drawSeeds(g, idx, r.x + 70, r.y + r.h / 2, board[idx], true);
          T(g, String(board[idx]), r.x + r.w - 14, r.y + 12, 3, COLORS[who], 'right');
          if (lastSlot === idx && !anim) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
        });

        // pits
        const human = match.isHumanTurn() && !anim;
        for (let i = 0; i < 14; i++) {
          if (i === 6 || i === 13) continue;
          const c = slotCenter(i), owner = i < 6 ? 0 : 1;
          const x = c.x - PIT_W / 2, y = c.y - PIT_H / 2;
          const canPick = human && owner === match.turn && board[i] > 0;
          g.fillStyle = '#24160a'; g.fillRect(x, y, PIT_W, PIT_H);
          g.fillStyle = K.shade(COLORS[owner], 0.45); g.fillRect(owner === 0 ? x : x + PIT_W - 3, y, 3, PIT_H);
          if (canPick) {
            g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, y, PIT_W, PIT_H);
          }
          if (anim && anim.from === i) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, y, PIT_W, PIT_H); }
          drawSeeds(g, i, c.x, c.y, board[i], false);
          // count
          const tx = owner === 0 ? 14 : W - 14;
          T(g, String(board[i]), tx, c.y - 7, 2, board[i] ? '#cfd3ff' : '#4a4e78', owner === 0 ? 'left' : 'right');
          if (lastSlot === i && !anim) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, PIT_W - 2, PIT_H - 2); }
          // cursor
          if (canPick && i === cur && input.pointer.type !== 'touch') {
            g.strokeStyle = COLORS[owner]; g.lineWidth = 3;
            g.strokeRect(x - 2, y - 2, PIT_W + 4, PIT_H + 4);
          }
        }

        // sowing direction hints
        g.fillStyle = 'rgba(255,255,255,0.18)';
        T(g, '_', LX, 136, 1.5, 'rgba(255,255,255,0.25)', 'center');
        T(g, '^', RX, 472, 1.5, 'rgba(255,255,255,0.25)', 'center');

        if (msgT > 0) {
          g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, 300, W, 40);
          T(g, msg, W / 2, 310, 3, '#ffd23f', 'center');
        }
        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ board, match, anim, play }) };
    },
  });
})();
