/* Checks that every Pixel Peaks level can be finished.
   Uses the game's own physics (CG.peaks.stepPlayer) and searches every spot
   Pip can stand on, trying walks and jumps (all directions, short to full
   hops, standing or running starts). Enemies are ignored; moving platforms
   are treated as standing still at several points along their path (you
   can always wait for them). Every hero is checked with their own stats
   (speed, jump, ice grip) and each world's gravity; special moves like the
   owl's glide or the frog's double jump are not used, so they only make
   things easier. Usage: node tools/check-levels.js [hero-id ...] */
const fs = require('fs');
const path = require('path');
global.window = global;
global.CG = { store: { get: (k, f) => f, set() {} }, register() {} };
eval(fs.readFileSync(path.join(__dirname, '../js/games/pixel-peaks.js'), 'utf8'));
const { buildLevel, stepPlayer, LEVEL_COUNT, T, ROWS, HEROES } = CG.peaks;
const only = process.argv.slice(2);

const DT = 1 / 60;
let failed = 0;
for (const hero of HEROES.filter((h) => !only.length || only.includes(h.id))) {
let heroFails = 0;
for (let n = 0; n < LEVEL_COUNT; n++) {
  const lvl = buildLevel(n);
  const STATS = { run: hero.run, jumpV: hero.jumpV, grip: hero.grip, gravMul: lvl.world.grav || 1 };
  const rows = lvl.rows.map((r) => r.slice());
  const width = rows[0].length;
  let start = null, flag = null;
  const gems = [];
  const plats = [];
  rows.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === 'P') start = { x: c * T + 4, y: r * T + T - 22 };
    if (ch === 'g') gems.push({ x: c * T + 4, y: r * T + 4, w: 16, h: 16 });
    if (ch === 'F') flag = { x: c * T + 6, y: r * T - T * 3, w: 12, h: T * 4 };
    if (ch === 'm') for (let f = 0; f <= 1.001; f += 0.125) plats.push({ x: c * T + f * T * 8, y: r * T, w: T * 3, h: 10, dx: 0, dy: 0 });
    if (ch === 'v') for (let f = 0; f <= 1.001; f += 0.25) plats.push({ x: c * T, y: r * T - f * T * 4, w: T * 3, h: 10, dx: 0, dy: 0 });
    if ('PCFoegpbjmvg'.includes(ch)) row[c] = '.';
  }));
  const tileAt = (c, r) => (r < 0 ? '.' : r >= ROWS || c >= width ? '.' : c < 0 ? '#' : rows[r][c]);
  const deadly = (p) => {
    if (p.y > ROWS * T + 40) return true;
    const c0 = Math.floor((p.x + 2) / T), c1 = Math.floor((p.x + p.w - 2) / T);
    const r0 = Math.floor((p.y + 4) / T), r1 = Math.floor((p.y + p.h - 1) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const ch = tileAt(c, r);
      if (ch === '~') return true;
      if (ch === '^' && p.y + p.h > r * T + 10) return true;
    }
    return false;
  };
  const touch = (p, o) => p.x < o.x + o.w && p.x + p.w > o.x && p.y < o.y + o.h && p.y + p.h > o.y;
  const atFlag = (p) => touch(p, flag);
  const gotGems = new Set();
  const key = (p) => Math.round(p.x / 6) + ',' + Math.round(p.y / 4);

  const seen = new Set();
  const queue = [];
  // settle onto the ground first
  const s0 = { x: start.x, y: start.y, w: 16, h: 22, ...STATS, vx: 0, vy: 0, ground: false, coyote: 0, buf: 0 };
  for (let i = 0; i < 30; i++) stepPlayer(s0, {}, DT, tileAt, plats);
  queue.push(s0); seen.add(key(s0));
  let ok = false, maxX = 0, steps = 0;
  const actions = [];
  for (const dir of [-1, 0, 1]) for (const hold of [0.05, 0.12, 0.2, 0.3, 0.45, 0.7]) for (const run of [0, 1]) actions.push({ dir, hold, run, jump: true });
  actions.push({ dir: -1, walk: 0.2 }, { dir: 1, walk: 0.2 });

  while (queue.length) {
    const s = queue.shift();
    maxX = Math.max(maxX, s.x);
    for (const a of actions) {
      if (a.run && a.dir === 0) continue;
      const p = Object.assign({}, s, { vx: a.run ? a.dir * (hero.run || 165) : 0, vy: 0, buf: 0, coyote: 0.1, ground: true });
      let tt = 0, died = false, first = true;
      while (tt < 3.5) {
        const ctl = { left: a.dir < 0, right: a.dir > 0, jump: a.jump && first, jumpHeld: a.jump && tt < a.hold };
        first = false;
        stepPlayer(p, ctl, DT, tileAt, plats);
        steps++;
        tt += DT;
        if (deadly(p)) { died = true; break; }
        gems.forEach((gm, i) => { if (touch(p, gm)) gotGems.add(i); });
        if (atFlag(p)) { ok = true; died = true; break; }
        if (a.walk && tt >= a.walk && p.ground) break;
        if (a.jump && tt > 0.1 && p.ground) break;
      }
      if (died || !p.ground) continue;
      const k = key(p);
      if (!seen.has(k)) { seen.add(k); queue.push({ x: p.x, y: p.y, w: 16, h: 22, ...STATS, vx: 0, vy: 0, ground: true, coyote: 0, buf: 0 }); }
    }
  }
  const name = (Math.floor(n / 4) + 1) + '-' + (n % 4 + 1);
  const allGems = gotGems.size === gems.length;
  if (!ok || !allGems || only.length) console.log(hero.name.padEnd(8), name.padEnd(5), ok && allGems ? 'OK  ' : 'FAIL', ('width ' + width).padEnd(10), ('gems ' + gotGems.size + '/' + gems.length).padEnd(9), 'states ' + seen.size,
    ok ? '' : 'got stuck near column ' + Math.round(maxX / T),
    allGems ? '' : 'unreachable gem at column ' + gems.filter((g, i) => !gotGems.has(i)).map((g) => Math.round(g.x / T)).join(','));
  if (!ok || !allGems) { failed++; heroFails++; }
}
console.log(hero.name.padEnd(8), heroFails ? heroFails + ' level(s) FAIL' : 'all ' + LEVEL_COUNT + ' levels OK');
}
console.log(failed ? failed + ' level(s) cannot be finished' : 'All levels can be finished');
process.exit(failed ? 1 : 0);
