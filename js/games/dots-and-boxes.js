/* DOTS & BOXES - take turns drawing lines between dots.
   Close the fourth side of a box to claim it AND take another turn.
   Most boxes wins. vs CPU (easy / medium / hard) or 2 players on one device. */
(function () {
  'use strict';
  const W = 360;
  const B = 5, SP = 54;                       // 5 x 5 boxes, 6 x 6 dots
  const BX = (W - B * SP) / 2, BY = 186;
  const COLORS = CG.boardkit.colors('dots-and-boxes', ['#4ef0ff', '#ff8c42']);
  const K = CG.boardkit;

  // every edge: horizontal (r 0..B, c 0..B-1) then vertical (r 0..B-1, c 0..B)
  const EDGES = [];
  for (let r = 0; r <= B; r++) for (let c = 0; c < B; c++) EDGES.push({ h: true, r, c });
  for (let r = 0; r < B; r++) for (let c = 0; c <= B; c++) EDGES.push({ h: false, r, c });
  EDGES.forEach((e, i) => {
    e.i = i;
    e.x1 = BX + e.c * SP; e.y1 = BY + e.r * SP;
    e.x2 = e.x1 + (e.h ? SP : 0); e.y2 = e.y1 + (e.h ? 0 : SP);
    e.mx = (e.x1 + e.x2) / 2; e.my = (e.y1 + e.y2) / 2;
    // boxes on either side of this edge
    e.boxes = [];
    if (e.h) { if (e.r > 0) e.boxes.push((e.r - 1) * B + e.c); if (e.r < B) e.boxes.push(e.r * B + e.c); }
    else { if (e.c > 0) e.boxes.push(e.r * B + e.c - 1); if (e.c < B) e.boxes.push(e.r * B + e.c); }
  });
  // the four edges around each box
  const BOX_EDGES = [];
  for (let r = 0; r < B; r++) for (let c = 0; c < B; c++) {
    const hTop = r * B + c, hBot = (r + 1) * B + c, off = (B + 1) * B;
    BOX_EDGES.push([hTop, hBot, off + r * (B + 1) + c, off + r * (B + 1) + c + 1]);
  }

  function sides(drawn, box) { const e = BOX_EDGES[box]; return (drawn[e[0]] >= 0) + (drawn[e[1]] >= 0) + (drawn[e[2]] >= 0) + (drawn[e[3]] >= 0); }

  CG.register({
    id: 'dots-and-boxes',
    title: 'Dots & Boxes',
    category: 'board',
    tagline: 'Draw lines, close boxes, steal extra turns. Most boxes wins.',
    color: '#4ecbff',
    modes: K.MODES,
    cardStat: () => K.cardStat('dots-and-boxes'),
    controls: {
      touch: ['TAP BETWEEN TWO DOTS'],
      keys: ['CLICK, OR ARROWS + SPACE'],
    },

    icon(g, w, h) {
      const s = 24, ox = 32, oy = 12;
      g.globalAlpha = 0.3;
      g.fillStyle = COLORS[0]; g.fillRect(ox, oy, s, s); g.fillRect(ox + s, oy, s, s);
      g.fillStyle = COLORS[1]; g.fillRect(ox + s * 2, oy + s, s, s);
      g.globalAlpha = 1;
      g.fillStyle = COLORS[0];
      g.fillRect(ox, oy, s * 2, 3); g.fillRect(ox, oy + s, s * 2, 3); g.fillRect(ox, oy, 3, s); g.fillRect(ox + s, oy, 3, s); g.fillRect(ox + s * 2, oy, 3, s);
      g.fillStyle = COLORS[1];
      g.fillRect(ox + s * 2, oy + s, s, 3); g.fillRect(ox + s * 2, oy + s * 2, s, 3); g.fillRect(ox + s * 3, oy + s, 3, s); g.fillRect(ox + s * 2, oy + s, 3, s);
      g.fillRect(ox + s, oy + s * 3, s, 3);
      g.fillStyle = '#fff';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) g.fillRect(ox + c * s - 2, oy + r * s - 2, 6, 6);
    },

    create(api) {
      const { input } = api;
      let drawn, boxes, lastEdge, cur, boxAnim;

      // ---------- AI helpers ----------
      const free = (d) => EDGES.filter((e) => d[e.i] < 0);
      const completes = (d, e) => e.boxes.some((b) => sides(d, b) === 3);
      const isSafe = (d, e) => e.boxes.every((b) => sides(d, b) < 2);
      // if we draw edge e, how many boxes can the opponent then grab in a row?
      function giveaway(e) {
        const d = drawn.slice();
        d[e.i] = 1;
        let n = 0;
        for (;;) {
          const take = free(d).find((x) => completes(d, x));
          if (!take) break;
          take.boxes.forEach((b) => { if (sides(d, b) === 3) n++; });
          d[take.i] = 0;
        }
        return n;
      }
      function cpuChoice(level) {
        const options = free(drawn);
        const grab = options.filter((e) => completes(drawn, e));
        const safe = options.filter((e) => isSafe(drawn, e) && !completes(drawn, e));
        if (level === 'easy') {
          if (grab.length && Math.random() < 0.6) return api.pick(grab);
          if (safe.length && Math.random() < 0.5) return api.pick(safe);
          return api.pick(options);
        }
        if (grab.length) return api.pick(grab);
        if (safe.length) return api.pick(safe);
        if (level === 'medium') return api.pick(options);
        // hard: forced to open something up, so give away as little as possible
        let best = Infinity, list = [];
        options.forEach((e) => {
          const n = giveaway(e);
          if (n < best) { best = n; list = [e]; } else if (n === best) list.push(e);
        });
        return api.pick(list);
      }

      // ---------- match ----------
      const count = (who) => boxes.reduce((n, v) => n + (v === who ? 1 : 0), 0);
      const match = K.match(api, {
        id: 'dots-and-boxes',
        colors: COLORS,
        drawPiece: (g, who, x, y, s) => {
          g.fillStyle = COLORS[who]; g.globalAlpha = 0.35; g.fillRect(x - s, y - s, s * 2, s * 2);
          g.globalAlpha = 1; g.fillRect(x - s, y - s, s * 2, 3); g.fillRect(x - s, y + s - 3, s * 2, 3);
          g.fillRect(x - s, y - s, 3, s * 2); g.fillRect(x + s - 3, y - s, 3, s * 2);
        },
        newRound() {
          drawn = new Array(EDGES.length).fill(-1);
          boxes = new Array(B * B).fill(-1);
          boxAnim = new Array(B * B).fill(0);
          lastEdge = -1;
        },
        cpuMove(level) { play(cpuChoice(level)); },
        statusText: () => 'BOXES ' + count(0) + '  VS  ' + count(1),
      });

      function play(e) {
        if (!e || drawn[e.i] >= 0) return;
        const who = match.turn;
        drawn[e.i] = who;
        lastEdge = e.i;
        let closed = 0;
        e.boxes.forEach((b) => { if (boxes[b] < 0 && sides(drawn, b) === 4) { boxes[b] = who; boxAnim[b] = 0.01; closed++; } });
        if (closed) api.sfx(closed > 1 ? 'bonus' : 'eat'); else api.sfx('blip');
        if (boxes.every((b) => b >= 0)) {
          const a = count(0), c = count(1);
          match.finish(a > c ? 0 : c > a ? 1 : -1);
        } else if (closed) {
          if (match.isCpuTurn()) match.thinkT = 0.4; // CPU keeps going
        } else match.next();
      }

      function nearest(x, y, maxD) {
        let best = null, bd = maxD;
        EDGES.forEach((e) => {
          const d = Math.hypot(e.mx - x, e.my - y);
          if (d < bd) { bd = d; best = e; }
        });
        return best;
      }

      function moveCursor(dx, dy) {
        const c = EDGES[cur];
        let best = null, bs = Infinity;
        EDGES.forEach((e) => {
          const ex = e.mx - c.mx, ey = e.my - c.my;
          const along = ex * dx + ey * dy;
          if (along <= 1) return;
          const side = Math.abs(ex * dy) + Math.abs(ey * dx);
          const s = along + side * 2;
          if (s < bs) { bs = s; best = e; }
        });
        if (best) cur = best.i;
      }

      function reset(mode) { cur = Math.floor(EDGES.length / 4); match.reset(mode); }

      function update(dt) {
        for (let i = 0; i < boxAnim.length; i++) if (boxAnim[i] > 0 && boxAnim[i] < 1) boxAnim[i] = Math.min(1, boxAnim[i] + dt * 5);
        if (match.update(dt)) return;
        const p = input.pointer;
        if (p.moved && p.type === 'mouse') { const e = nearest(p.x, p.y, SP * 0.5); if (e) cur = e.i; }
        if (input.hit('ArrowLeft', 'KeyA')) moveCursor(-1, 0);
        if (input.hit('ArrowRight', 'KeyD')) moveCursor(1, 0);
        if (input.hit('ArrowUp', 'KeyW')) moveCursor(0, -1);
        if (input.hit('ArrowDown', 'KeyS')) moveCursor(0, 1);
        let pick = null;
        if (p.justDown) { const e = nearest(p.x, p.y, SP * 0.5); if (e) { cur = e.i; pick = e; } }
        if (input.hit('Space', 'Enter')) pick = EDGES[cur];
        if (pick) { if (drawn[pick.i] < 0) play(pick); else api.sfx('wall'); }
      }

      function draw(g) {
        g.fillStyle = '#080814';
        g.fillRect(0, 0, W, 640);
        match.drawHeader(g);

        // claimed boxes
        for (let b = 0; b < B * B; b++) {
          if (boxes[b] < 0) continue;
          const x = BX + (b % B) * SP, y = BY + Math.floor(b / B) * SP;
          const t = boxAnim[b], s = (SP - 8) * t;
          g.fillStyle = COLORS[boxes[b]];
          g.globalAlpha = 0.3;
          g.fillRect(x + SP / 2 - s / 2, y + SP / 2 - s / 2, s, s);
          g.globalAlpha = 1;
          if (t >= 1) api.text(g, match.cpu ? (boxes[b] ? 'C' : 'Y') : String(boxes[b] + 1), x + SP / 2, y + SP / 2 - 7, 2, COLORS[boxes[b]], 'center');
        }

        // edges
        EDGES.forEach((e) => {
          const who = drawn[e.i];
          if (who < 0) {
            g.fillStyle = '#1c1c34';
            if (e.h) for (let x = e.x1 + 8; x < e.x2 - 6; x += 8) g.fillRect(x, e.y1 - 1, 4, 2);
            else for (let y = e.y1 + 8; y < e.y2 - 6; y += 8) g.fillRect(e.x1 - 1, y, 2, 4);
            return;
          }
          g.fillStyle = COLORS[who];
          if (e.h) g.fillRect(e.x1, e.y1 - 2.5, SP, 5); else g.fillRect(e.x1 - 2.5, e.y1, 5, SP);
          if (e.i === lastEdge) {
            g.fillStyle = 'rgba(255,255,255,0.5)';
            if (e.h) g.fillRect(e.x1, e.y1 - 1, SP, 2); else g.fillRect(e.x1 - 1, e.y1, 2, SP);
          }
        });

        // cursor
        if (match.isHumanTurn()) {
          const e = EDGES[cur];
          if (drawn[e.i] < 0) {
            g.fillStyle = COLORS[match.turn];
            g.globalAlpha = 0.45 + Math.sin(performance.now() / 150) * 0.2;
            if (e.h) g.fillRect(e.x1, e.y1 - 2.5, SP, 5); else g.fillRect(e.x1 - 2.5, e.y1, 5, SP);
            g.globalAlpha = 1;
          }
        }

        // dots
        g.fillStyle = '#fff';
        for (let r = 0; r <= B; r++) for (let c = 0; c <= B; c++) g.fillRect(BX + c * SP - 4, BY + r * SP - 4, 8, 8);

        match.drawFooter(g);
      }

      return { reset, update, draw, peek: () => ({ drawn, boxes, match }) };
    },
  });
})();
