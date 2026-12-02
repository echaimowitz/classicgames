/* Board-game kit: the shared parts of every turn-based game.
   - the standard modes (vs CPU easy / medium / hard, or 2 players on one device)
   - a scoreboard header with whose turn it is
   - CPU "thinking" pauses so its moves are easy to follow
   - end-of-round buttons (PLAY AGAIN / MODES) and saved win-loss records
   - a RESET button (tap twice, or press R twice) that clears the current mode's record
   A game builds one `match` and hands it the game-specific bits. */
(function () {
  'use strict';
  const W = 360;

  const MODES = [
    { id: 'easy', label: 'VS CPU: EASY', sub: 'A RELAXED OPPONENT' },
    { id: 'medium', label: 'VS CPU: MEDIUM', sub: 'PLAYS SMART, MAKES MISTAKES' },
    { id: 'hard', label: 'VS CPU: HARD', sub: 'BRING YOUR A-GAME' },
    { id: '2p', label: '2 PLAYERS', sub: 'TAKE TURNS ON ONE DEVICE' },
  ];

  const recKey = (id, mode) => 'rec.' + id + '.' + mode;
  const getRec = (id, mode) => CG.store.get(recKey(id, mode), { a: 0, b: 0, d: 0 });

  /** Menu-card line: your overall record against the CPU. */
  function cardStat(id) {
    let w = 0, l = 0, d = 0;
    ['easy', 'medium', 'hard'].forEach((m) => { const r = getRec(id, m); w += r.a; l += r.b; d += r.d; });
    return w + l + d ? 'VS CPU  W ' + w + '  L ' + l + '  D ' + d : '';
  }

  const BTN_AGAIN = { x: 16, y: 586, w: 204, h: 44 };
  const BTN_MODES = { x: 232, y: 586, w: 112, h: 44 };
  const BTN_CLEAR = { x: 286, y: 2, w: 70, h: 26 }; // header, top right
  const CONFIRM_SECS = 2.5;
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  function button(g, api, r, label, color, hot) {
    g.fillStyle = hot ? color : '#151528';
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = color;
    if (!hot) {
      g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2);
      g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h);
    }
    api.text(g, label, r.x + r.w / 2, r.y + r.h / 2 - 7, 2, hot ? '#000' : '#fff', 'center');
  }

  /**
   * opts: {
   *   id, colors: [p1, p2], drawPiece(g, who, cx, cy, size),
   *   newRound(first),          // set up a fresh board; `first` (0|1) moves first
   *   cpuMove(level),           // choose + play the CPU's move (CPU is always player 1)
   *   statusText(),             // optional extra line, e.g. disc counts
   * }
   */
  function match(api, opts) {
    const m = {
      mode: 'medium', cpu: true, turn: 0, first: 0, result: null, rec: null,
      thinkT: 0, endT: 0, hot: null, winText: '', winColor: '#fff', confirmT: 0, clearedT: 0,
      names: ['YOU', 'CPU'],
    };

    m.reset = function (mode) {
      m.mode = mode || api.mode() || 'medium';
      m.cpu = m.mode !== '2p';
      m.names = m.cpu ? ['YOU', 'CPU'] : ['P1', 'P2'];
      m.rec = getRec(opts.id, m.mode);
      m.confirmT = 0; m.clearedT = 0;
      m.first = 0;
      m.start();
    };

    m.start = function () {
      m.turn = m.first;
      m.result = null;
      m.thinkT = 0.6;
      opts.newRound(m.first);
    };

    // CG.autoplay = { 0: 'easy', 1: 'hard' } makes the CPU play both seats (used by the test bots)
    m.isCpuTurn = () => !m.result && ((m.cpu && m.turn === 1) || !!CG.autoplay);
    m.isHumanTurn = () => !m.result && !m.isCpuTurn();
    m.next = function () { m.turn = 1 - m.turn; if (m.isCpuTurn()) m.thinkT = api.rand(0.35, 0.6); };

    /** winner: 0 or 1, or -1 for a draw */
    m.finish = function (winner) {
      if (m.result) return;
      m.result = { winner };
      m.endT = 0;
      if (winner === 0) m.rec.a++; else if (winner === 1) m.rec.b++; else m.rec.d++;
      CG.store.set(recKey(opts.id, m.mode), m.rec);
      if (winner === -1) { m.winText = "IT'S A DRAW"; m.winColor = '#cfd3ff'; api.sfx('point'); }
      else if (m.cpu) {
        m.winText = winner === 0 ? 'YOU WIN!' : 'CPU WINS';
        m.winColor = winner === 0 ? '#ffd23f' : '#ff4d6d';
        api.sfx(winner === 0 ? 'win' : 'over');
      } else {
        m.winText = 'PLAYER ' + (winner + 1) + ' WINS!';
        m.winColor = opts.colors[winner];
        api.sfx('win');
      }
    };

    /** Call every update. Returns true while the match itself is busy
        (CPU thinking or round over), so the game should skip human input. */
    m.clearRecord = function () {
      m.rec = { a: 0, b: 0, d: 0 };
      CG.store.set(recKey(opts.id, m.mode), m.rec);
    };

    m.update = function (dt) {
      const p = api.input.pointer;
      if (p.type === 'mouse' && p.moved) {
        m.hot = inRect(p, BTN_CLEAR) ? 'clear'
          : m.result && inRect(p, BTN_AGAIN) ? 'again' : m.result && inRect(p, BTN_MODES) ? 'modes' : null;
      }
      // RESET: first press asks "SURE?", a second press within a few seconds clears the record
      m.confirmT = Math.max(0, m.confirmT - dt);
      m.clearedT = Math.max(0, m.clearedT - dt);
      if ((p.justDown && inRect(p, BTN_CLEAR)) || api.input.hit('KeyR')) {
        if (m.confirmT > 0) {
          m.confirmT = 0; m.clearedT = 1.6;
          m.clearRecord();
          api.sfx('miss');
        } else {
          m.confirmT = CONFIRM_SECS;
          api.sfx('blip');
        }
        return true; // this tap was for the button, not the board
      }
      if (m.result) {
        m.endT += dt;
        if (m.endT < 0.6) return true;
        if ((p.justDown && inRect(p, BTN_AGAIN)) || api.input.hit('Space', 'Enter')) {
          m.first = 1 - m.first; // take turns going first
          api.sfx('start');
          m.start();
        } else if ((p.justDown && inRect(p, BTN_MODES)) || api.input.hit('KeyM')) {
          api.chooseMode();
        }
        return true;
      }
      if (m.isCpuTurn()) {
        m.thinkT -= dt;
        if (m.thinkT <= 0) { m.thinkT = Infinity; opts.cpuMove(CG.autoplay ? CG.autoplay[m.turn] : m.mode); } // asked once per turn
        return true;
      }
      return false;
    };

    m.drawHeader = function (g) {
      const T = api.text;
      const label = (MODES.find((x) => x.id === m.mode) || MODES[1]).label;
      T(g, label, W / 2, 10, 2, '#7d81a8', 'center');
      // RESET button (top right); turns red and asks SURE? while waiting for the second press
      const r = BTN_CLEAR, sure = m.confirmT > 0, hot = m.hot === 'clear';
      const col = sure ? '#ff4d6d' : hot ? '#cfd3ff' : '#4a4e78';
      g.fillStyle = sure ? 'rgba(255,77,109,0.18)' : '#0d0d1c';
      g.fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle = col;
      g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2);
      g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h);
      T(g, m.clearedT > 0 ? 'DONE' : sure ? 'SURE?' : 'RESET', r.x + r.w / 2, r.y + 8, 1.5, sure ? '#fff' : col, 'center');
      // two player panels
      [0, 1].forEach((who) => {
        const x = who === 0 ? 10 : W / 2 + 5, w = W / 2 - 15, y = 32, h = 54;
        const active = !m.result && m.turn === who;
        g.fillStyle = active ? 'rgba(255,255,255,0.08)' : '#0d0d1c';
        g.fillRect(x, y, w, h);
        g.fillStyle = active ? opts.colors[who] : '#22223a';
        g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 3, w, 3); g.fillRect(x, y, 3, h); g.fillRect(x + w - 3, y, 3, h);
        opts.drawPiece(g, who, x + 26, y + h / 2, 15);
        T(g, m.names[who], x + 50, y + 10, 2, active ? '#fff' : '#9a9ec8');
        const wins = who === 0 ? m.rec.a : m.rec.b;
        T(g, 'WINS ' + wins, x + 50, y + 32, 1.5, '#7d81a8');
      });
    };

    m.drawFooter = function (g) {
      const T = api.text, y = 548;
      if (m.result) {
        T(g, m.winText, W / 2, y - 6, 3, m.winColor, 'center');
        if (m.endT >= 0.6) {
          const kb = api.input.pointer.type === 'mouse';
          button(g, api, BTN_AGAIN, 'PLAY AGAIN', '#5ee35e', m.hot === 'again' || !kb);
          button(g, api, BTN_MODES, 'MODES', '#7b8cff', m.hot === 'modes');
        }
        return;
      }
      let txt;
      if (m.cpu) txt = m.turn === 0 ? 'YOUR TURN' : 'CPU IS THINKING' + '...'.slice(0, 1 + Math.floor(performance.now() / 300) % 3);
      else txt = 'PLAYER ' + (m.turn + 1) + "'S TURN";
      T(g, txt, W / 2, y, 2, m.turn === 0 ? opts.colors[0] : opts.colors[1], 'center');
      const extra = opts.statusText && opts.statusText();
      if (extra) T(g, extra, W / 2, y + 28, 2, '#7d81a8', 'center');
      T(g, 'DRAWS ' + m.rec.d, W / 2, 616, 1.5, '#4a4e78', 'center');
    };

    return m;
  }

  /** Run a search with a time budget: calls fn(depth) for depth = 1, 2, ...
      until the deadline, returning the last result that finished in time.
      fn should throw TIMEOUT (checking `timeUp()`) to abandon a deep search. */
  const TIMEOUT = { timeout: true };
  function deepen(maxDepth, budgetMs, fn) {
    const deadline = performance.now() + budgetMs;
    const timeUp = () => performance.now() > deadline;
    let best = null;
    for (let d = 1; d <= maxDepth; d++) {
      try { best = fn(d, timeUp); } catch (e) { if (e !== TIMEOUT) throw e; break; }
      if (timeUp()) break;
    }
    return best;
  }

  window.CG = window.CG || {};
  CG.boardkit = { MODES, match, cardStat, inRect, button, deepen, TIMEOUT, BTN_CLEAR };
})();
