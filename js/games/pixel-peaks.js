/* PIXEL PEAKS - a side-scrolling platform adventure starring Pip the fox.
   3 worlds x 4 levels. Run, jump, stomp slimes and bats, bump star boxes,
   bounce on springs, ride platforms and find the 3 hidden gems in every
   level. Clear a level to unlock the next one on the map.

   Levels are stitched together from hand-made "chunks" (below). Each chunk
   is bottom-aligned; its last 3 rows are the ground. Legend:
     #  ground          B  brick (smash from below)   *  star box (coin)
     h  heart box       o  coin                      G  possible gem spot
     =  ledge you can jump up through                S  spring
     ^  spikes          ~  lava                      x  crumbling block
     e  slime (stomp)   b  bat (stomp)               p  hedgehog (spiky!)
     j  lava jumper     m  sideways platform         v  up-down platform
     P  start           C  checkpoint                F  goal flag          */
(function () {
  'use strict';
  const W = 360, H = 640;
  const T = 24, ROWS = 20, VIEW_Y = 40, VIEW_H = ROWS * T; // world view: y 40..520
  const Z = 1.25, VW = W / Z, VH = VIEW_H / Z;               // camera zoom: 288 x 384 world px on screen
  const GRAV = 1500, JUMP_V = 560, RUN = 165, SPRING_V = 830, MAX_FALL = 720;

  // ---------------------------------------------------------------- chunks
  const START = [
    '..........................',
    '..............ooo.........',
    '..........................',
    '..........................',
    '..P.......................',
    '##########################',
    '##########################',
    '##########################',
  ];
  const CHECK = [
    '..............',
    '......C.......',
    '##############',
    '##############',
    '##############',
  ];
  const GOAL = [
    '......................',
    '.................F....',
    '...............#######',
    '.............#########',
    '...........###########',
    '.........#############',
    '...ooo...#############',
    '######################',
    '######################',
    '######################',
  ];

  // [tier, rows]  tier 1 = gentle, 3 = tricky
  const MEADOW = [
    [1, [
      '..................',
      '.......ooo........',
      '..................',
      '..................',
      '....*..B*B..h.....',
      '..................',
      '..................',
      '...........e......',
      '##################',
      '##################',
      '##################',
    ]],
    [1, [
      '................',
      '......ooo.......',
      '................',
      '.......G........',
      '................',
      '................',
      '#####....#######',
      '#####....#######',
      '#####....#######',
    ]],
    [1, [
      '....................',
      '...........G........',
      '....................',
      '...........###......',
      '.........#####......',
      '.......#######......',
      '.....#########...e..',
      '####################',
      '####################',
      '####################',
    ]],
    [1, [
      '......................',
      '..........ooooo.......',
      '......................',
      '......................',
      '........======........',
      '......................',
      '......................',
      '....e.........e.......',
      '######################',
      '######################',
      '######################',
    ]],
    [2, [
      '..................',
      '........ooo.......',
      '..................',
      '........G.........',
      '..................',
      '......#####.......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..S...............',
      '##################',
      '##################',
      '##################',
    ]],
    [2, [
      '........................',
      '.........ooo............',
      '........................',
      '........................',
      '......m.................',
      '........................',
      '........................',
      '####...............#####',
      '####...............#####',
      '####...............#####',
    ]],
    [2, [
      '......................',
      '......................',
      '........b.......b.....',
      '......................',
      '..........ooo.........',
      '......................',
      '......................',
      '..........p...........',
      '######################',
      '######################',
      '######################',
    ]],
    [2, [
      '....................',
      '...G................',
      '..===...............',
      '....................',
      '....................',
      '.......===.....ooo..',
      '....................',
      '....................',
      '............e.......',
      '####################',
      '####################',
      '####################',
    ]],
    [3, [
      '..........................',
      '.....o.....o.....o........',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '###...##...###....##...###',
      '###...##...###....##...###',
      '###...##...###....##...###',
    ]],
    [3, [
      '..........................',
      '..............ooo.........',
      '..........................',
      '............#####.........',
      '..........................',
      '........*.........b.......',
      '..........................',
      '..........................',
      '...e.....p.......e....e...',
      '##########################',
      '##########################',
      '##########################',
    ]],
  ];

  const CAVES = [
    [1, [
      '....................',
      '........ooo.........',
      '....................',
      '....................',
      '....................',
      '......xxxxxxxxx.....',
      '....................',
      '####..............##',
      '####..............##',
      '####..............##',
    ]],
    [1, [
      '......................',
      '......................',
      '.....B*B......ooo.....',
      '......................',
      '......................',
      '...e........e......e..',
      '######################',
      '######################',
      '######################',
    ]],
    [1, [
      '..................',
      '........G.........',
      '..................',
      '......=====.......',
      '..................',
      '..................',
      '..................',
      '######^^^^^^######',
      '##################',
      '##################',
    ]],
    [2, [
      '........................',
      '........................',
      '......b.........b.......',
      '........................',
      '...........ooo..........',
      '........................',
      '........................',
      '#####....######....#####',
      '#####....######....#####',
      '#####....######....#####',
    ]],
    [2, [
      '......................',
      '...........ooo........',
      '......................',
      '......................',
      '......................',
      '......v...............',
      '..............v.......',
      '......................',
      '###................###',
      '###................###',
      '###................###',
    ]],
    [2, [
      '....................',
      '..........G.........',
      '....................',
      '........xxxx........',
      '....................',
      '....................',
      '...xxx.......xxx....',
      '....................',
      '##................##',
      '##................##',
      '##................##',
    ]],
    [3, [
      '..........................',
      '.......o......o......o....',
      '..........................',
      '..........................',
      '.....p.........p..........',
      '#####^^#######^^#######^^#',
      '##########################',
      '##########################',
    ]],
    [3, [
      '........................',
      '.....G..................',
      '....===.................',
      '........................',
      '........................',
      '..........===...b.......',
      '........................',
      '........................',
      '..S...........e.....e...',
      '########################',
      '########################',
      '########################',
    ]],
  ];

  const LAVA = [
    [1, [
      '....................',
      '.........ooo........',
      '....................',
      '....................',
      '....................',
      '.........j..........',
      '########~~~~########',
      '########~~~~########',
      '####################',
    ]],
    [1, [
      '......................',
      '..........ooo.........',
      '......................',
      '......................',
      '.....*.........h......',
      '......................',
      '......................',
      '....p.........e.......',
      '######################',
      '######################',
      '######################',
    ]],
    [2, [
      '..........................',
      '........G.................',
      '..........................',
      '.......###.......###......',
      '..........................',
      '..........................',
      '....###.......###.....###.',
      '..........................',
      '###~~~~~~~~~~~~~~~~~~~~###',
      '###~~~~~~~~~~~~~~~~~~~~###',
      '##########################',
    ]],
    [2, [
      '........................',
      '.........ooo............',
      '........................',
      '........................',
      '......m.................',
      '........................',
      '........................',
      '...........j............',
      '####~~~~~~~~~~~~~~~#####',
      '####~~~~~~~~~~~~~~~#####',
      '########################',
    ]],
    [2, [
      '......................',
      '......................',
      '..........G...........',
      '......................',
      '......................',
      '......................',
      '.....xxxxxxxxxx.......',
      '......................',
      '###~~~~~~~~~~~~~~~~###',
      '###~~~~~~~~~~~~~~~~###',
      '######################',
    ]],
    [3, [
      '..........................',
      '..........................',
      '...b.........b.........b..',
      '..........................',
      '..........................',
      '......ooo.......ooo.......',
      '..........................',
      '..........................',
      '..p......e.........p......',
      '##########################',
      '##########################',
      '##########################',
    ]],
    [3, [
      '........................',
      '...........G............',
      '........................',
      '........................',
      '.........#####..........',
      '........................',
      '........................',
      '........................',
      '........................',
      '...S..........j.........',
      '#####~~~~~~~~~~~~~######',
      '#####~~~~~~~~~~~~~######',
      '########################',
    ]],
  ];

  const WORLDS = [
    { name: 'GREEN MEADOW', pool: MEADOW, sky: ['#5fb4ff', '#bfe6ff'], hills: ['#5cc46a', '#3e9a52'], ground: '#8a5a2b', top: '#5ee35e', dark: '#5e3b1a', bg: '#5fb4ff' },
    { name: 'CRYSTAL CAVES', pool: MEADOW.slice(0, 4).concat(CAVES), sky: ['#140c2a', '#2a1a4a'], hills: ['#2a1d52', '#3a2a6a'], ground: '#4a4a6a', top: '#a77bff', dark: '#2c2c44', bg: '#140c2a', cave: true },
    { name: 'LAVA PEAKS', pool: LAVA.concat(CAVES.slice(1, 4)), sky: ['#2a0a14', '#8a2a1a'], hills: ['#4a1a1a', '#6a2a1a'], ground: '#5a3a3a', top: '#ff8c42', dark: '#3a2020', bg: '#2a0a14' },
  ];
  const LEVELS_PER_WORLD = 4, LEVEL_COUNT = WORLDS.length * LEVELS_PER_WORLD;

  // Seeded random so a level is the same every time you play it.
  function rng(seed) {
    let s = seed * 2654435761 % 4294967296;
    return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  }
  const pad = (rows) => {
    const w = rows[0].length;
    const out = [];
    for (let i = rows.length; i < ROWS; i++) out.push('.'.repeat(w));
    return out.concat(rows);
  };

  /** Build level n (0-based): start, random chunks (harder later), checkpoint, goal. */
  function buildLevel(n) {
    const w = Math.floor(n / LEVELS_PER_WORLD), k = n % LEVELS_PER_WORLD;
    const world = WORLDS[w], rand = rng(n * 7919 + 17);
    const maxTier = [1, 2, 2, 3][k] + (w > 0 ? 1 : 0);
    const pool = world.pool.filter((c) => c[0] <= maxTier);
    const count = 5 + k + w;
    const mid = [];
    let last = -1;
    for (let i = 0; i < count; i++) {
      // prefer harder chunks in later levels, never the same chunk twice in a row
      let idx;
      do { idx = Math.floor(rand() * pool.length); } while (pool.length > 1 && idx === last);
      last = idx;
      mid.push(pool[idx][1]);
    }
    const half = Math.ceil(mid.length / 2);
    const parts = [START].concat(mid.slice(0, half), [CHECK], mid.slice(half), [GOAL]).map(pad);
    const rows = [];
    for (let r = 0; r < ROWS; r++) rows.push(parts.map((p) => p[r]).join('').split(''));
    // caves get a rocky ceiling
    if (world.cave) for (const r of [0, 1]) rows[r] = rows[r].map(() => '#');
    // choose 3 gem spots spread across the level; other G marks become coins
    const spots = [];
    rows.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'G') spots.push([r, c]); }));
    spots.sort((a, b) => a[1] - b[1]);
    const pickN = Math.min(3, spots.length), chosen = new Set();
    for (let i = 0; i < pickN; i++) chosen.add(Math.floor((i + 0.5) * spots.length / pickN));
    spots.forEach(([r, c], i) => { rows[r][c] = chosen.has(i) ? 'g' : 'o'; });
    // not enough G marks: turn far-apart coins into gems
    let gems = pickN;
    if (gems < 3) {
      const coins = [];
      rows.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'o') coins.push([r, c]); }));
      coins.sort((a, b) => a[1] - b[1]);
      for (let i = 0; gems < 3 && coins.length; i++, gems++) {
        const [r, c] = coins[Math.floor((gems + 0.5) * coins.length / 3) % coins.length];
        rows[r][c] = 'g';
      }
    }
    return { rows, world, w, k, n };
  }

  // ---------------------------------------------------------------- tiles
  const SOLID = new Set(['#', 'B', '*', 'h', 'u', 'S', 'x']);
  const isSolid = (ch) => SOLID.has(ch);

  /**
   * Pure player physics (also used by the level checker in tools/).
   * p: {x, y, w, h, vx, vy, ground, coyote, buf}; ctl: {left, right, jump, jumpHeld}
   * tileAt(c, r) -> char; platforms: [{x, y, w, h, dx, dy}] (one-way, from above)
   * Returns events: {landed, bumped: [[c, r]], spring}
   */
  function stepPlayer(p, ctl, dt, tileAt, platforms) {
    const ev = { bumped: [], landed: false, spring: false };
    const dir = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
    const acc = p.ground ? 1700 : 1050;
    if (dir) p.vx += dir * acc * dt;
    else if (p.ground) { const f = 1900 * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
    else p.vx *= 1 - 1.2 * dt;
    p.vx = Math.max(-RUN, Math.min(RUN, p.vx));

    // jump buffering + coyote time make jumps feel forgiving
    if (ctl.jump) p.buf = 0.12; else p.buf = Math.max(0, p.buf - dt);
    p.coyote = p.ground ? 0.1 : Math.max(0, p.coyote - dt);
    if (p.buf > 0 && p.coyote > 0) { p.vy = -JUMP_V; p.buf = 0; p.coyote = 0; p.ground = false; ev.jumped = true; }
    // let go early for a short hop (springs and stomps always bounce full height)
    if (p.vy >= 0) p.boost = false;
    p.vy += GRAV * dt * (p.vy < 0 && !ctl.jumpHeld && !p.boost ? 2.4 : 1);
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;

    // horizontal
    p.x += p.vx * dt;
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    let r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - 0.01) / T);
    if (p.vx > 0) {
      const c = Math.floor((p.x + p.w) / T);
      for (let r = r0; r <= r1; r++) if (isSolid(tileAt(c, r))) { p.x = c * T - p.w; p.vx = 0; break; }
    } else if (p.vx < 0) {
      const c = Math.floor(p.x / T);
      for (let r = r0; r <= r1; r++) if (isSolid(tileAt(c, r))) { p.x = (c + 1) * T; p.vx = 0; break; }
    }

    // vertical
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    const wasGround = p.ground;
    p.ground = false;
    const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 0.01) / T);
    if (p.vy >= 0) {
      const r = Math.floor((p.y + p.h) / T);
      for (let c = c0; c <= c1; c++) {
        const ch = tileAt(c, r);
        if (isSolid(ch) || (ch === '=' && prevBottom <= r * T + 0.5)) {
          p.y = r * T - p.h;
          if (ch === 'S') { p.vy = -SPRING_V; p.boost = true; ev.spring = true; ev.springAt = [c, r]; }
          else { if (!wasGround) ev.landed = true; p.vy = 0; p.ground = true; ev.standOn = [c, r]; }
          break;
        }
      }
      // moving platforms (one-way from above)
      if (!p.ground && !ev.spring) {
        for (const pl of platforms) {
          if (p.x + p.w > pl.x && p.x < pl.x + pl.w && prevBottom <= pl.y + 2 + Math.max(0, pl.dy * dt) && p.y + p.h >= pl.y) {
            p.y = pl.y - p.h; if (!wasGround) ev.landed = true; p.vy = 0; p.ground = true; ev.platform = pl; break;
          }
        }
      }
    } else {
      const r = Math.floor(p.y / T);
      for (let c = c0; c <= c1; c++) {
        if (isSolid(tileAt(c, r))) {
          p.y = (r + 1) * T; p.vy = 0;
          // bump the block nearest the middle of Pip's head
          const mid = Math.floor((p.x + p.w / 2) / T);
          ev.bumped.push([isSolid(tileAt(mid, r)) ? mid : c, r]);
          break;
        }
      }
    }
    return ev;
  }

  // ---------------------------------------------------------------- art
  const FOX_PAL = { o: '#ff8c42', w: '#fff3e0', K: '#1a1a2a', k: '#3a2a1a', d: '#c85a1a' };
  const FOX_TOP = [
    '........o..o',
    '........oo.o',
    '.......ooooo',
    '.......ooKoo',
    '.......oowwK',
    'w.....ooowww',
    'wo..oooooww.',
    '.ooooooooo..',
    '..oowwwwoo..',
    '..ooooooo...',
  ];
  const FOX = {
    idle: FOX_TOP.concat(['..oo...oo...', '..kk...kk...']),
    run1: FOX_TOP.concat(['.oo.....oo..', '.kk.....kk..']),
    run2: FOX_TOP.concat(['...oo.oo....', '...kk.kk....']),
    jump: FOX_TOP.concat(['.oo....oo...', 'kk.......kk.']),
  };
  const SLIME = ['...gggg...', '.gggggggg.', 'ggwKggwKgg', 'gggggggggg', 'gggggggggg', '.gggggggg.'];
  const HOG = ['.s.s.s.s..', 'ssssssss..', 'sssssssbb.', 'ssssssbKbb', 'sssssbbbbn', '.bbbbbbbb.', '..k....k..'];
  const BAT1 = ['w..........w', 'ww.bbbbbb.ww', 'wwbbKbbKbbww', '.w.bbbbbb.w.', '....b..b....'];
  const BAT2 = ['............', '...bbbbbb...', '.wbbKbbKbbw.', 'wwwbbbbbbwww', 'w...b..b...w'];

  CG.register({
    id: 'pixel-peaks',
    title: 'Pixel Peaks',
    category: 'adventure',
    tagline: 'Run, jump and stomp through 12 levels with Pip the fox. Find every gem!',
    color: '#ff8c42',
    cardStat() {
      const s = CG.store.get('peaks.save', null);
      if (!s) return '';
      const gems = (s.gems || []).reduce((a, b) => a + (b || 0), 0);
      return 'CLEARED ' + Math.min(LEVEL_COUNT, (s.cleared || []).filter(Boolean).length) + '/' + LEVEL_COUNT + '  GEMS ' + gems + '/' + LEVEL_COUNT * 3;
    },
    controls: {
      touch: ['BUTTONS: { } RUN, JUMP', 'STOMP SLIMES AND BATS', 'FIND 3 GEMS PER LEVEL'],
      keys: ['{ } OR A D TO RUN', 'SPACE / ^ TO JUMP', 'FIND 3 GEMS PER LEVEL'],
    },

    icon(g, w, h, u) {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#5fb4ff'); grd.addColorStop(1, '#bfe6ff');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5cc46a'; g.beginPath(); g.arc(30, 110, 50, Math.PI, 0); g.fill();
      g.fillStyle = '#3e9a52'; g.beginPath(); g.arc(130, 115, 45, Math.PI, 0); g.fill();
      g.fillStyle = '#8a5a2b'; g.fillRect(0, 100, w, 20);
      g.fillStyle = '#5ee35e'; g.fillRect(0, 100, w, 4);
      g.fillStyle = '#ffd23f'; g.fillRect(70, 40, 16, 16); g.fillStyle = '#c8941a'; g.fillRect(70, 52, 16, 4);
      g.fillStyle = '#fff'; g.fillRect(76, 44, 4, 6);
      g.fillStyle = '#ffd23f'; [[100, 30], [112, 30], [124, 30]].forEach(([x, y]) => g.fillRect(x, y, 6, 8));
      g.drawImage(u.sprite(FOX.jump, FOX_PAL, 3), 64, 62);
      g.drawImage(u.sprite(SLIME, { g: '#5ee35e', w: '#fff', K: '#000' }, 2), 118, 88);
    },

    create(api) {
      const { input, clamp, rand } = api;
      let save, scene, mapSel, lvl, tiles, player, cam, objs, plats, parts, coins, gemsGot, hearts, maxHearts;
      let checkpoint, t, levelT, deaths, stomps, clear, bumps, crumbles, introT, shakeT, msg, msgT, mapT, hurtT;

      function loadSave() {
        save = CG.store.get('peaks.save', null) || { cleared: [], gems: [], best: [] };
        save.cleared = save.cleared || []; save.gems = save.gems || []; save.best = save.best || [];
      }
      const unlocked = (n) => n === 0 || !!save.cleared[n - 1];

      function reset() {
        loadSave();
        scene = 'map'; mapT = 0;
        mapSel = 0;
        for (let i = 0; i < LEVEL_COUNT; i++) if (unlocked(i) && !save.cleared[i]) { mapSel = i; break; }
        parts = [];
      }

      // ------------------------------------------------------------ level
      function startLevel(n) {
        lvl = buildLevel(n);
        tiles = lvl.rows.map((r) => r.slice());
        objs = []; plats = []; parts = []; bumps = []; crumbles = [];
        let px = 2 * T, py = 15 * T;
        tiles.forEach((row, r) => row.forEach((ch, c) => {
          const x = c * T, y = r * T;
          if (ch === 'P') { px = x + 4; py = y + T - 22; row[c] = '.'; }
          else if (ch === 'e') { objs.push({ k: 'slime', x: x + 2, y: y + T - 14, w: 20, h: 14, vx: -38 - lvl.w * 8 }); row[c] = '.'; }
          else if (ch === 'p') { objs.push({ k: 'hog', x: x + 2, y: y + T - 16, w: 20, h: 16, vx: -44 - lvl.w * 8 }); row[c] = '.'; }
          else if (ch === 'b') { objs.push({ k: 'bat', x0: x, y0: y, x, y, w: 22, h: 12, ph: rand(0, 6), range: 60 }); row[c] = '.'; }
          else if (ch === 'j') { objs.push({ k: 'jumper', x: x + 3, y0: y + T * 2, y: y + T * 2, w: 18, h: 18, vy: 0, wait: rand(0.5, 2) }); row[c] = '.'; }
          else if (ch === 'm') { plats.push({ x, y, w: T * 3, h: 10, ox: x, oy: y, ax: 1, range: T * 8, sp: 55, ph: 0, dx: 0, dy: 0 }); row[c] = '.'; }
          else if (ch === 'v') { plats.push({ x, y, w: T * 3, h: 10, ox: x, oy: y, ax: 0, range: T * 4, sp: 45, ph: 0, dx: 0, dy: 0 }); row[c] = '.'; }
          else if (ch === 'o') objs.push({ k: 'coin', x: x + 6, y: y + 4, w: 12, h: 16 }), row[c] = '.';
          else if (ch === 'g') objs.push({ k: 'gem', x: x + 4, y: y + 4, w: 16, h: 16 }), row[c] = '.';
          else if (ch === 'C') objs.push({ k: 'check', x: x + 4, y: y - T, w: 16, h: T * 2, on: false }), row[c] = '.';
          else if (ch === 'F') objs.push({ k: 'flag', x: x + 6, y: y - T * 3, w: 12, h: T * 4 }), row[c] = '.';
        }));
        player = { x: px, y: py, w: 16, h: 22, vx: 0, vy: 0, ground: false, coyote: 0, buf: 0, face: 1, inv: 0, squash: 0, ride: null };
        checkpoint = { x: px, y: py };
        cam = { x: 0, y: ROWS * T - VH };
        coins = 0; gemsGot = 0; maxHearts = 3; hearts = 3; deaths = 0; stomps = 0; levelT = 0;
        clear = null; introT = 1.8; shakeT = 0; msg = ''; msgT = 0; hurtT = 0;
        scene = 'play';
        api.sfx('start');
      }

      const tileAt = (c, r) => (r < 0 ? '.' : r >= ROWS || c < 0 || c >= tiles[0].length ? (c < 0 ? '#' : '.') : tiles[r][c]);

      function puff(x, y, color, n, sp) {
        for (let i = 0; i < (n || 8); i++) {
          const a = rand(0, Math.PI * 2), v = rand(0.3, 1) * (sp || 90);
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: rand(0.3, 0.6), c: color, s: rand(2, 4) });
        }
      }
      function popup(x, y, text, color) { parts.push({ x, y, vx: 0, vy: -50, t: 0.8, text, c: color || '#ffd23f' }); }

      function hurt() {
        if (player.inv > 0 || clear) return;
        hearts--;
        player.inv = 1.4; hurtT = 0.3;
        player.vy = -320; player.vx = -player.face * 150;
        api.sfx('miss'); shakeT = 0.25;
        if (hearts <= 0) die();
      }
      function die() {
        if (clear) return;
        deaths++;
        api.sfx('die');
        puff(player.x + 8, player.y + 11, '#ff8c42', 18, 160);
        msg = 'OOPS!'; msgT = 1;
        hearts = maxHearts;
        player.x = checkpoint.x; player.y = checkpoint.y; player.vx = player.vy = 0; player.inv = 1.2;
        shakeT = 0.3;
      }

      function bump(c, r) {
        const ch = tiles[r][c];
        if (ch === '*' || ch === 'h') {
          tiles[r][c] = 'u';
          bumps.push({ c, r, t: 0.2 });
          if (ch === '*') { coins++; popup(c * T + 12, r * T - 6, '+1'); api.sfx('eat'); puff(c * T + 12, r * T, '#ffd23f', 6); }
          else { maxHearts = Math.min(5, maxHearts + 1); hearts = Math.min(maxHearts, hearts + 1); popup(c * T + 12, r * T - 6, '+@', '#ff4d6d'); api.sfx('life'); }
        } else if (ch === 'B') {
          tiles[r][c] = '.';
          api.sfx('brick');
          for (let i = 0; i < 4; i++) parts.push({ x: c * T + 6 + (i % 2) * 12, y: r * T + 6 + (i > 1 ? 12 : 0), vx: (i % 2 ? 1 : -1) * rand(60, 110), vy: rand(-320, -200), t: 1, c: lvl.world.ground, s: 8, grav: true });
        } else {
          bumps.push({ c, r, t: 0.15 });
          api.sfx('wall');
        }
        // anything standing on a bumped block gets knocked out
        objs.forEach((o) => {
          if ((o.k === 'slime') && !o.dead && Math.abs(o.x + o.w / 2 - (c * T + 12)) < 20 && Math.abs(o.y + o.h - r * T) < 4) squash(o, true);
        });
      }

      function squash(o, flip) {
        o.dead = true; o.deadT = 0.5; o.flip = flip;
        stomps++;
        api.sfx('hit');
        puff(o.x + o.w / 2, o.y + o.h / 2, o.k === 'bat' ? '#a77bff' : '#5ee35e', 10);
        popup(o.x + o.w / 2, o.y - 4, '+50', '#fff');
      }

      function finishLevel() {
        const secs = Math.floor(levelT);
        const score = coins * 10 + gemsGot * 200 + stomps * 50 + Math.max(0, 240 - secs) * 5;
        const n = lvl.n;
        const firstTime = !save.cleared[n];
        save.cleared[n] = true;
        save.gems[n] = Math.max(save.gems[n] || 0, gemsGot);
        const newBest = score > (save.best[n] || 0);
        if (newBest) save.best[n] = score;
        CG.store.set('peaks.save', save);
        clear = { t: 0, score, secs, newBest, firstTime };
        api.sfx('win');
        api.fx.confetti(90);
      }

      // ------------------------------------------------------------ controls
      const BTN_L = { x: 8, y: 532, w: 84, h: 100 }, BTN_R = { x: 98, y: 532, w: 84, h: 100 }, BTN_J = { x: 246, y: 532, w: 106, h: 100 };
      const BTN_MAP = { x: W - 64, y: 6, w: 58, h: 26 };
      const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      let jumpWasHeld = false;
      function controls() {
        const p = input.pointer, mouseDown = p.down && p.type === 'mouse';
        const left = input.held('ArrowLeft', 'KeyA') || input.touchIn(BTN_L) || (mouseDown && inR(p, BTN_L));
        const right = input.held('ArrowRight', 'KeyD') || input.touchIn(BTN_R) || (mouseDown && inR(p, BTN_R));
        const held = input.held('Space', 'ArrowUp', 'KeyW', 'KeyZ') || input.touchIn(BTN_J) || (mouseDown && inR(p, BTN_J));
        const jump = held && !jumpWasHeld;
        jumpWasHeld = held;
        return { left, right, jump, jumpHeld: held };
      }

      // ------------------------------------------------------------ update
      function update(dt) {
        t = (t || 0) + dt;
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i];
          q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.grav || q.s) q.vy += (q.grav ? 900 : 200) * dt;
          if (q.t <= 0) parts.splice(i, 1);
        }
        if (scene === 'map') return updateMap(dt);
        if (clear) return updateClear(dt);

        const p = input.pointer;
        if (p.justDown && inR(p, BTN_MAP)) { scene = 'map'; api.sfx('blip'); return; }
        levelT += dt;
        if (introT > 0) introT -= dt;
        if (msgT > 0) msgT -= dt;
        if (shakeT > 0) shakeT -= dt;
        if (hurtT > 0) hurtT -= dt;

        // moving platforms
        plats.forEach((pl) => {
          pl.ph += dt * pl.sp / pl.range * Math.PI;
          const off = (1 - Math.cos(pl.ph)) / 2 * pl.range;
          const nx = pl.ax ? pl.ox + off : pl.ox, ny = pl.ax ? pl.oy : pl.oy - off;
          pl.dx = (nx - pl.x) / dt; pl.dy = (ny - pl.y) / dt;
          pl.x = nx; pl.y = ny;
        });
        // carry a rider
        if (player.ride) { player.x += player.ride.dx * dt; player.y = player.ride.y - player.h; }

        const ctl = controls();
        if (ctl.left) player.face = -1; else if (ctl.right) player.face = 1;
        const ev = stepPlayer(player, ctl, dt, tileAt, plats);
        player.ride = ev.platform || null;
        if (ev.jumped) { api.tone({ f: 380, f2: 760, d: 0.12, v: 0.25, type: 'square' }); player.squash = -0.25; }
        if (ev.landed) { player.squash = 0.25; puff(player.x + 8, player.y + 22, '#e8e0d0', 5, 50); }
        if (ev.spring) {
          api.tone({ f: 300, f2: 1200, d: 0.25, v: 0.3, type: 'triangle' });
          bumps.push({ c: ev.springAt[0], r: ev.springAt[1], t: 0.25, spring: true });
          player.squash = -0.35;
        }
        ev.bumped.forEach(([c, r]) => bump(c, r));
        if (player.squash) player.squash *= Math.pow(0.0005, dt);
        if (Math.abs(player.squash) < 0.01) player.squash = 0;
        if (player.inv > 0) player.inv -= dt;
        // running dust
        if (player.ground && Math.abs(player.vx) > 120 && Math.random() < dt * 10) puff(player.x + 8 - player.face * 6, player.y + 22, '#e8e0d0', 1, 30);

        // crumbling blocks
        if (ev.standOn && tiles[ev.standOn[1]][ev.standOn[0]] === 'x') {
          const [c, r] = ev.standOn;
          if (!crumbles.some((q) => q.c === c && q.r === r)) crumbles.push({ c, r, t: 0.45, gone: 0 });
        }
        for (let i = crumbles.length - 1; i >= 0; i--) {
          const q = crumbles[i];
          if (q.gone > 0) { q.gone -= dt; if (q.gone <= 0) { tiles[q.r][q.c] = 'x'; crumbles.splice(i, 1); } continue; }
          q.t -= dt;
          if (q.t <= 0) {
            tiles[q.r][q.c] = '.'; q.gone = 3;
            parts.push({ x: q.c * T + 12, y: q.r * T + 12, vx: 0, vy: 0, t: 1, c: lvl.world.ground, s: 20, grav: true });
            api.tone({ f: 160, f2: 60, d: 0.2, v: 0.25, type: 'sawtooth' });
          }
        }
        for (let i = bumps.length - 1; i >= 0; i--) { bumps[i].t -= dt; if (bumps[i].t <= 0) bumps.splice(i, 1); }

        // hazards
        const cx0 = Math.floor((player.x + 2) / T), cx1 = Math.floor((player.x + player.w - 2) / T);
        const ry0 = Math.floor((player.y + 4) / T), ry1 = Math.floor((player.y + player.h - 1) / T);
        for (let r = ry0; r <= ry1; r++) for (let c = cx0; c <= cx1; c++) {
          const ch = tileAt(c, r);
          if (ch === '~') { die(); return; }
          if (ch === '^' && player.y + player.h > r * T + 10) hurt();
        }
        if (player.y > ROWS * T + 40) { die(); return; }

        // objects
        const pr = { x: player.x, y: player.y, w: player.w, h: player.h };
        const hit = (o) => pr.x < o.x + o.w && pr.x + pr.w > o.x && pr.y < o.y + o.h && pr.y + pr.h > o.y;
        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i];
          if (o.dead) { o.deadT -= dt; if (o.flip) { o.y += 200 * dt; } if (o.deadT <= 0) objs.splice(i, 1); continue; }
          if (o.k === 'slime' || o.k === 'hog') {
            // walk, turn at walls and ledges
            o.x += o.vx * dt;
            const ahead = o.vx > 0 ? o.x + o.w + 1 : o.x - 1;
            const c = Math.floor(ahead / T), rFeet = Math.floor((o.y + o.h + 2) / T), rBody = Math.floor((o.y + o.h - 2) / T);
            if (isSolid(tileAt(c, rBody)) || !isSolid(tileAt(c, rFeet)) && tileAt(c, rFeet) !== '=' || tileAt(c, rFeet) === '~' || tileAt(c, rBody) === '^') o.vx = -o.vx;
          } else if (o.k === 'bat') {
            o.ph += dt * 1.6;
            o.x = o.x0 + Math.sin(o.ph) * o.range; o.y = o.y0 + Math.sin(o.ph * 2) * 12;
          } else if (o.k === 'jumper') {
            if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) o.vy = -640; }
            else { o.vy += 900 * dt; o.y += o.vy * dt; if (o.y >= o.y0) { o.y = o.y0; o.wait = rand(1.2, 2.2); } }
          }
          if (!hit(o)) continue;
          if (o.k === 'coin') { coins++; objs.splice(i, 1); api.sfx('eat'); puff(o.x + 6, o.y + 8, '#ffd23f', 5, 60); continue; }
          if (o.k === 'gem') { gemsGot++; objs.splice(i, 1); api.sfx('bonus'); puff(o.x + 8, o.y + 8, '#4ef0ff', 14, 120); popup(o.x + 8, o.y - 6, 'GEM!', '#4ef0ff'); continue; }
          if (o.k === 'check') {
            if (!o.on) { o.on = true; checkpoint = { x: o.x, y: o.y + T * 2 - 22 }; hearts = maxHearts; api.sfx('power'); popup(o.x + 8, o.y - 8, 'CHECKPOINT', '#5ee35e'); puff(o.x + 8, o.y, '#5ee35e', 16, 120); }
            continue;
          }
          if (o.k === 'flag') { finishLevel(); return; }
          // enemies: stomp from above (not hedgehogs or lava jumpers)
          const stompable = o.k === 'slime' || o.k === 'bat';
          if (stompable && player.vy > 60 && player.y + player.h - o.y < 14) {
            squash(o, false);
            player.vy = ctl.jumpHeld ? -JUMP_V * 0.95 : -380;
            player.squash = -0.3;
          } else hurt();
        }

        // camera: lead a little in the facing direction
        const lw = tiles[0].length * T;
        const target = clamp(player.x + 8 - VW / 2 + player.face * 24, 0, Math.max(0, lw - VW));
        cam.x += (target - cam.x) * Math.min(1, dt * 6);
        const ty = clamp(player.y - VH * 0.4, 0, ROWS * T - VH);
        cam.y += (ty - cam.y) * Math.min(1, dt * 4);
      }

      function updateClear(dt) {
        clear.t += dt;
        if (clear.t < 1.2) return;
        const p = input.pointer;
        const next = lvl.n + 1 < LEVEL_COUNT;
        if ((p.justDown && inR(p, BTN_NEXT) && next) || (input.hit('Space', 'Enter') && next)) { startLevel(lvl.n + 1); return; }
        if ((p.justDown && inR(p, next ? BTN_TOMAP : BTN_NEXT)) || input.hit('KeyM', 'Escape') || (!next && input.hit('Space', 'Enter'))) {
          scene = 'map'; mapSel = Math.min(LEVEL_COUNT - 1, lvl.n + (next ? 1 : 0)); api.sfx('blip');
        }
      }
      const BTN_NEXT = { x: 50, y: 430, w: 260, h: 50 }, BTN_TOMAP = { x: 50, y: 492, w: 260, h: 40 };

      // ------------------------------------------------------------ map
      const node = (n) => {
        const w = Math.floor(n / LEVELS_PER_WORLD), k = n % LEVELS_PER_WORLD;
        const xs = w % 2 ? [292, 212, 132, 52] : [68, 148, 228, 308]; // the path snakes back and forth
        return { x: xs[k], y: 190 + w * 140 + (k % 2 ? 18 : -6) };
      };
      function updateMap(dt) {
        mapT += dt;
        const p = input.pointer;
        if (input.hit('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS')) { if (mapSel + 1 < LEVEL_COUNT && unlocked(mapSel + 1)) { mapSel++; api.sfx('blip'); } }
        if (input.hit('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW')) { if (mapSel > 0) { mapSel--; api.sfx('blip'); } }
        if (p.justDown) {
          for (let n = 0; n < LEVEL_COUNT; n++) {
            const q = node(n);
            if (Math.hypot(p.x - q.x, p.y - q.y) < 30) {
              if (!unlocked(n)) { api.sfx('wall'); return; }
              mapSel = n; startLevel(n); return;
            }
          }
        }
        if (input.hit('Space', 'Enter') && unlocked(mapSel)) startLevel(mapSel);
      }

      // ------------------------------------------------------------ drawing
      function drawSky(g, world, scroll) {
        const grd = g.createLinearGradient(0, VIEW_Y, 0, VIEW_Y + VIEW_H);
        grd.addColorStop(0, world.sky[0]); grd.addColorStop(1, world.sky[1]);
        g.fillStyle = grd; g.fillRect(0, VIEW_Y, W, VIEW_H);
        if (world.cave) {
          // glowing crystals far away
          for (let i = 0; i < 14; i++) {
            const x = ((i * 97 - scroll * 0.2) % 460 + 460) % 460 - 50, y = VIEW_Y + 60 + (i * 53) % 300;
            g.fillStyle = i % 2 ? 'rgba(167,123,255,0.25)' : 'rgba(78,240,255,0.18)';
            g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 7, y); g.lineTo(x, y + 14); g.lineTo(x - 7, y); g.fill();
          }
        } else {
          // sun / glow and drifting clouds
          g.fillStyle = lvl && lvl.w === 2 ? 'rgba(255,140,66,0.35)' : 'rgba(255,255,255,0.5)';
          g.beginPath(); g.arc(290 - scroll * 0.02, VIEW_Y + 70, 34, 0, Math.PI * 2); g.fill();
          for (let i = 0; i < 5; i++) {
            const x = ((i * 140 - scroll * 0.15 + (t || 0) * 6) % 560 + 560) % 560 - 100, y = VIEW_Y + 40 + i * 37 % 120;
            g.fillStyle = world === WORLDS[2] ? 'rgba(80,30,30,0.5)' : 'rgba(255,255,255,0.75)';
            g.fillRect(x, y, 60, 12); g.fillRect(x + 12, y - 8, 30, 10);
          }
        }
        // two layers of parallax hills
        [[0.25, world.hills[0], 300, 70], [0.5, world.hills[1], 340, 50]].forEach(([f, col, base, amp]) => {
          g.fillStyle = col;
          g.beginPath(); g.moveTo(0, VIEW_Y + VIEW_H);
          for (let x = 0; x <= W; x += 8) {
            const wx = x + scroll * f;
            g.lineTo(x, VIEW_Y + base - Math.abs(Math.sin(wx / 90)) * amp - Math.sin(wx / 37) * 8);
          }
          g.lineTo(W, VIEW_Y + VIEW_H); g.fill();
        });
      }

      function drawTile(g, ch, x, y, c, r) {
        const wd = lvl.world;
        if (ch === '#') {
          const above = tileAt(c, r - 1);
          g.fillStyle = wd.ground; g.fillRect(x, y, T, T);
          g.fillStyle = wd.dark; g.fillRect(x + ((c * 7 + r * 3) % 14) + 2, y + ((c * 5 + r * 11) % 14) + 4, 4, 4);
          if (!isSolid(above) && above !== '~') {
            g.fillStyle = wd.top; g.fillRect(x, y, T, 6);
            g.fillRect(x + (c * 5) % 18, y + 6, 3, 3);
          }
        } else if (ch === 'B') {
          g.fillStyle = '#b8632e'; g.fillRect(x, y, T, T);
          g.fillStyle = '#7a3a18';
          g.fillRect(x, y + 11, T, 2); g.fillRect(x + 11, y, 2, 11); g.fillRect(x + 5, y + 13, 2, 11); g.fillRect(x + 17, y + 13, 2, 11);
          g.fillStyle = '#e08a4a'; g.fillRect(x, y, T, 2);
        } else if (ch === '*' || ch === 'h' || ch === 'u') {
          const used = ch === 'u';
          g.fillStyle = used ? '#6a5a4a' : '#ffd23f'; g.fillRect(x, y, T, T);
          g.fillStyle = used ? '#4a3a2a' : '#c8941a'; g.fillRect(x, y + T - 4, T, 4); g.fillRect(x + T - 4, y, 4, T);
          if (!used) {
            const pulse = Math.floor((t || 0) * 4) % 2;
            g.fillStyle = pulse ? '#fff' : '#fff6c0';
            if (ch === 'h') api.text(g, '@', x + 12, y + 5, 2, '#ff4d6d', 'center');
            else { // a little star
              g.fillRect(x + 10, y + 4, 4, 14); g.fillRect(x + 5, y + 9, 14, 4); g.fillRect(x + 7, y + 6, 10, 10);
            }
          } else { g.fillStyle = '#4a3a2a'; g.fillRect(x + 4, y + 4, 3, 3); g.fillRect(x + 17, y + 4, 3, 3); }
        } else if (ch === '=') {
          g.fillStyle = '#c89a5a'; g.fillRect(x, y, T, 6);
          g.fillStyle = '#8a6030'; g.fillRect(x, y + 6, T, 2); g.fillRect(x + 4, y + 8, 3, 6); g.fillRect(x + 17, y + 8, 3, 6);
        } else if (ch === 'S') {
          g.fillStyle = '#7d81a8'; g.fillRect(x + 4, y + 12, 16, 12);
          g.fillStyle = '#cfd3ff'; for (let i = 0; i < 3; i++) g.fillRect(x + 6, y + 13 + i * 4, 12, 2);
          g.fillStyle = '#ff4d6d'; g.fillRect(x + 1, y + 8, 22, 5);
        } else if (ch === '^') {
          g.fillStyle = '#cfd3ff';
          for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + i * 8, y + T); g.lineTo(x + i * 8 + 4, y + 10); g.lineTo(x + i * 8 + 8, y + T); g.fill(); }
        } else if (ch === '~') {
          const top = !(tileAt(c, r - 1) === '~');
          g.fillStyle = '#ff4d1a'; g.fillRect(x, y, T, T);
          g.fillStyle = '#ffb020';
          if (top) { const wv = Math.sin((t || 0) * 4 + c) * 2; g.fillRect(x, y + 2 + wv, T, 5); }
          g.fillStyle = '#ffd23f'; g.fillRect(x + ((c * 7 + Math.floor((t || 0) * 3)) % 18), y + 10 + (r % 2) * 6, 3, 3);
        } else if (ch === 'x') {
          const q = crumbles.find((k) => k.c === c && k.r === r);
          const sh = q && q.gone <= 0 ? rand(-1.5, 1.5) : 0;
          g.fillStyle = '#9a7a5a'; g.fillRect(x + sh, y, T, T - 6);
          g.fillStyle = '#6a4a2a'; g.fillRect(x + 6 + sh, y + 4, 2, 10); g.fillRect(x + 14 + sh, y + 2, 2, 8); g.fillRect(x + sh, y + T - 8, T, 2);
        }
      }

      function drawWorld(g) {
        const wd = lvl.world, cx = Math.round(cam.x * Z) / Z, cy = Math.round(cam.y * Z) / Z;
        const sx = shakeT > 0 ? rand(-3, 3) : 0;
        drawSky(g, wd, cx);
        g.save();
        g.beginPath(); g.rect(0, VIEW_Y, W, VIEW_H); g.clip();
        g.translate(sx, VIEW_Y);
        g.scale(Z, Z);
        g.translate(-cx, -cy);
        const c0 = Math.max(0, Math.floor(cx / T)), c1 = Math.min(tiles[0].length - 1, Math.floor((cx + VW) / T) + 1);
        for (let r = Math.max(0, Math.floor(cy / T)); r < ROWS; r++) for (let c = c0; c <= c1; c++) {
          const ch = tiles[r][c];
          if (ch === '.') continue;
          const b = bumps.find((q) => q.c === c && q.r === r);
          const off = b ? (b.spring ? Math.sin(b.t / 0.25 * Math.PI) * 6 : -Math.sin(b.t / 0.2 * Math.PI) * 6) : 0;
          drawTile(g, ch, c * T, r * T + off, c, r);
        }
        // platforms
        plats.forEach((pl) => {
          g.fillStyle = '#4ef0ff'; g.fillRect(pl.x, pl.y, pl.w, pl.h);
          g.fillStyle = '#1a8a9a'; g.fillRect(pl.x, pl.y + pl.h - 3, pl.w, 3);
          g.fillStyle = '#fff'; g.fillRect(pl.x + 4, pl.y + 2, pl.w - 8, 2);
        });
        // objects
        objs.forEach((o) => {
          if (o.x + o.w < cx - 40 || o.x > cx + VW + 40) return;
          if (o.k === 'coin') {
            const s = Math.abs(Math.cos((t || 0) * 4 + o.x * 0.05));
            g.fillStyle = '#ffd23f'; g.fillRect(o.x + 6 - 6 * s, o.y, 12 * s + 1, 16);
            g.fillStyle = '#c8941a'; g.fillRect(o.x + 6 - 2 * s, o.y + 4, 4 * s + 0.5, 8);
          } else if (o.k === 'gem') {
            const bob = Math.sin((t || 0) * 3 + o.x) * 3, cx2 = o.x + 8, cy = o.y + 8 + bob;
            g.fillStyle = '#4ef0ff'; g.beginPath(); g.moveTo(cx2, cy - 10); g.lineTo(cx2 + 8, cy - 2); g.lineTo(cx2, cy + 10); g.lineTo(cx2 - 8, cy - 2); g.fill();
            g.fillStyle = '#c8fbff'; g.fillRect(cx2 - 3, cy - 5, 3, 4);
            if (Math.floor((t || 0) * 5 + o.x) % 6 === 0) { g.fillStyle = '#fff'; g.fillRect(cx2 + 6, cy - 10, 2, 2); }
          } else if (o.k === 'check' || o.k === 'flag') {
            const big = o.k === 'flag';
            g.fillStyle = '#cfd3ff'; g.fillRect(o.x + 6, o.y, 3, o.h);
            g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(o.x + 7.5, o.y, 4, 0, Math.PI * 2); g.fill();
            const wave = Math.sin((t || 0) * 6) * 3;
            const col = big ? '#ff4fd8' : o.on ? '#5ee35e' : '#7d81a8';
            const fy = big || o.on ? o.y + 4 : o.y + o.h - 22;
            g.fillStyle = col;
            g.beginPath(); g.moveTo(o.x + 9, fy); g.lineTo(o.x + 9 + (big ? 30 : 20) + wave, fy + (big ? 10 : 7)); g.lineTo(o.x + 9, fy + (big ? 20 : 14)); g.fill();
            if (big) api.text(g, '*', o.x + 18, fy + 4, 1.5, '#fff');
          } else if (o.k === 'slime') {
            const sq = o.dead ? 0.35 : 1 + Math.sin((t || 0) * 8 + o.x) * 0.08;
            const spr = api.sprite(SLIME, { g: '#5ee35e', w: '#fff', K: '#000' }, 2);
            g.save(); g.translate(o.x + o.w / 2, o.y + o.h);
            if (o.flip) g.scale(1, -1);
            g.scale(o.vx > 0 ? -1 / sq : 1 / sq, sq);
            g.drawImage(spr, -10, -12); g.restore();
          } else if (o.k === 'hog') {
            const spr = api.sprite(HOG, { s: '#7a5a3a', b: '#c89a6a', K: '#000', k: '#3a2a1a', n: '#000' }, 2.2);
            g.save(); g.translate(o.x + o.w / 2, o.y + o.h - 15); if (o.vx > 0) g.scale(-1, 1);
            g.drawImage(spr, -11, 0); g.restore();
          } else if (o.k === 'bat') {
            const spr = api.sprite(Math.floor((t || 0) * 8) % 2 ? BAT1 : BAT2, { w: '#a77bff', b: '#5a3a9a', K: '#ffd23f' }, 2);
            g.save(); g.translate(o.x + o.w / 2, o.y + o.h / 2); if (o.dead) g.scale(1, 0.3);
            g.drawImage(spr, -12, -5); g.restore();
          } else if (o.k === 'jumper') {
            if (o.wait > 0 && o.y >= o.y0) return;
            const r = 9 + Math.sin((t || 0) * 20) * 1;
            g.fillStyle = '#ff4d1a'; g.beginPath(); g.arc(o.x + 9, o.y + 9, r, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(o.x + 9, o.y + 7, r * 0.55, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#000'; g.fillRect(o.x + 5, o.y + 6, 2, 3); g.fillRect(o.x + 11, o.y + 6, 2, 3);
          }
        });

        // Pip
        if (!(player.inv > 0 && Math.floor(player.inv * 12) % 2)) {
          const frame = !player.ground ? 'jump' : Math.abs(player.vx) > 20 ? (Math.floor((t || 0) * 12) % 2 ? 'run1' : 'run2') : 'idle';
          const spr = api.sprite(FOX[frame], hurtT > 0 ? { o: '#fff', w: '#fff', K: '#ff4d6d', k: '#fff', d: '#fff' } : FOX_PAL, 2);
          const sy = 1 - player.squash, sxs = 1 + player.squash;
          g.save();
          g.translate(player.x + player.w / 2, player.y + player.h);
          g.scale(player.face * sxs, sy);
          g.drawImage(spr, -12, -24);
          g.restore();
        }

        // particles (world space)
        parts.forEach((q) => {
          g.globalAlpha = Math.min(1, q.t * 2);
          if (q.text) api.text(g, q.text, q.x, q.y, 1.5, q.c, 'center');
          else { g.fillStyle = q.c; g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); }
        });
        g.globalAlpha = 1;
        g.restore();
      }

      function drawHud(g) {
        g.fillStyle = '#07070d'; g.fillRect(0, 0, W, VIEW_Y);
        for (let i = 0; i < maxHearts; i++) api.text(g, '@', 10 + i * 18, 12, 2, i < hearts ? '#ff4d6d' : '#3a2a3a');
        g.fillStyle = '#ffd23f'; g.fillRect(112, 12, 10, 14);
        api.text(g, '× ' + coins, 128, 12, 2, '#fff');
        for (let i = 0; i < 3; i++) {
          const x = 196 + i * 18, y = 19;
          g.fillStyle = i < gemsGot ? '#4ef0ff' : '#2a2a48';
          g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 6, y - 1); g.lineTo(x, y + 8); g.lineTo(x - 6, y - 1); g.fill();
        }
        // MAP button
        const b = BTN_MAP;
        g.fillStyle = '#151528'; g.fillRect(b.x, b.y, b.w, b.h);
        g.fillStyle = '#4a4e78'; g.fillRect(b.x, b.y, b.w, 2); g.fillRect(b.x, b.y + b.h - 2, b.w, 2); g.fillRect(b.x, b.y, 2, b.h); g.fillRect(b.x + b.w - 2, b.y, 2, b.h);
        api.text(g, 'MAP', b.x + b.w / 2, b.y + 7, 1.5, '#cfd3ff', 'center');
      }

      function drawControls(g) {
        g.fillStyle = '#0b0b16'; g.fillRect(0, VIEW_Y + VIEW_H, W, H - VIEW_Y - VIEW_H);
        g.fillStyle = '#1c1c34'; g.fillRect(0, VIEW_Y + VIEW_H, W, 2);
        const showPads = api.isTouch || input.pointer.type === 'touch';
        if (!showPads) {
          api.text(g, '{ } MOVE    SPACE JUMP', W / 2, 560, 2, '#4a4e78', 'center');
          api.text(g, 'HOLD JUMP TO GO HIGHER', W / 2, 590, 1.5, '#4a4e78', 'center');
          return;
        }
        const pad = (r, label, on) => {
          g.fillStyle = on ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
          g.fillRect(r.x, r.y, r.w, r.h);
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2); g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h);
          api.text(g, label, r.x + r.w / 2, r.y + r.h / 2 - 10, label.length > 1 ? 3 : 4, on ? '#fff' : '#9a9ec8', 'center');
        };
        pad(BTN_L, '{', input.touchIn(BTN_L));
        pad(BTN_R, '}', input.touchIn(BTN_R));
        pad(BTN_J, 'JUMP', input.touchIn(BTN_J));
      }

      function drawClear(g) {
        const k = Math.min(1, clear.t / 0.5);
        g.fillStyle = 'rgba(0,0,0,' + 0.6 * k + ')'; g.fillRect(0, 0, W, H);
        const y0 = 110 - (1 - k) * 80;
        api.text(g, 'LEVEL CLEAR!', W / 2, y0, 4, '#ffd23f', 'center');
        // gems pop in one at a time
        for (let i = 0; i < 3; i++) {
          const show = clear.t > 0.5 + i * 0.25, got = i < gemsGot;
          const x = W / 2 - 50 + i * 50, y = y0 + 80;
          const s = show ? (got ? 1 + Math.max(0, 0.4 - (clear.t - 0.5 - i * 0.25)) : 1) : 0;
          g.fillStyle = got ? '#4ef0ff' : '#2a2a48';
          g.beginPath(); g.moveTo(x, y - 16 * s); g.lineTo(x + 12 * s, y - 2 * s); g.lineTo(x, y + 16 * s); g.lineTo(x - 12 * s, y - 2 * s); g.fill();
        }
        const lines = [['COINS', coins], ['GEMS', gemsGot + '/3'], ['STOMPS', stomps], ['TIME', clear.secs + 'S']];
        lines.forEach(([a, b], i) => {
          if (clear.t < 0.8 + i * 0.15) return;
          api.text(g, a, 70, y0 + 130 + i * 28, 2, '#cfd3ff');
          api.text(g, String(b), W - 70, y0 + 130 + i * 28, 2, '#fff', 'right');
        });
        if (clear.t > 1.2) {
          api.text(g, 'SCORE ' + clear.score, W / 2, y0 + 254, 3, clear.newBest ? '#ffd23f' : '#fff', 'center');
          const next = lvl.n + 1 < LEVEL_COUNT;
          const btn = (r, label, col, hot) => {
            g.fillStyle = hot ? col : '#151528'; g.fillRect(r.x, r.y, r.w, r.h);
            g.fillStyle = col; if (!hot) { g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2); g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h); }
            api.text(g, label, r.x + r.w / 2, r.y + r.h / 2 - 7, 2, hot ? '#000' : '#fff', 'center');
          };
          if (next) { btn(BTN_NEXT, 'NEXT LEVEL', '#5ee35e', true); btn(BTN_TOMAP, 'MAP', '#7b8cff', false); }
          else { btn(BTN_NEXT, 'YOU BEAT THE GAME!', '#ffd23f', true); }
        }
      }

      function drawMap(g) {
        // sky that shifts from meadow to lava as you go down
        const grd = g.createLinearGradient(0, 0, 0, H);
        grd.addColorStop(0, '#5fb4ff'); grd.addColorStop(0.45, '#2a1a4a'); grd.addColorStop(1, '#8a2a1a');
        g.fillStyle = grd; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 4; i++) {
          const x = ((i * 120 + mapT * 10) % 480) - 60;
          g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x, 70 + i * 13, 50, 10); g.fillRect(x + 10, 63 + i * 13, 26, 8);
        }
        api.text(g, 'PIXEL PEAKS', W / 2, 22, 4, '#fff', 'center');
        api.text(g, 'PIXEL PEAKS', W / 2, 20, 4, '#ff8c42', 'center');
        WORLDS.forEach((wd, w) => {
          const y = 132 + w * 140;
          api.text(g, (w + 1) + '  ' + wd.name, W / 2, y, 2, '#fff', 'center');
        });
        // dotted path
        for (let n = 0; n + 1 < LEVEL_COUNT; n++) {
          const a = node(n), b = node(n + 1);
          const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
          for (let i = 1; i < steps; i++) {
            g.fillStyle = save.cleared[n] ? '#ffd23f' : 'rgba(255,255,255,0.3)';
            g.fillRect(a.x + (b.x - a.x) * i / steps - 2, a.y + (b.y - a.y) * i / steps - 2, 4, 4);
          }
        }
        for (let n = 0; n < LEVEL_COUNT; n++) {
          const q = node(n), open = unlocked(n), done = !!save.cleared[n], sel = n === mapSel;
          const r = sel ? 24 + Math.sin(mapT * 5) * 2 : 22;
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(q.x + 2, q.y + 3, r, 0, Math.PI * 2); g.fill();
          g.fillStyle = !open ? '#2a2a3a' : done ? '#5ee35e' : '#ffd23f';
          g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fill();
          g.fillStyle = !open ? '#3a3a4a' : done ? '#3aa83a' : '#c8941a';
          g.beginPath(); g.arc(q.x, q.y, r - 5, 0, Math.PI * 2); g.fill();
          if (open) api.text(g, (Math.floor(n / LEVELS_PER_WORLD) + 1) + '-' + (n % LEVELS_PER_WORLD + 1), q.x, q.y - 6, 1.5, '#fff', 'center');
          else { g.fillStyle = '#7d81a8'; g.fillRect(q.x - 6, q.y - 2, 12, 9); g.strokeStyle = '#7d81a8'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y - 3, 4, Math.PI, 0); g.stroke(); }
          // gems earned
          const got = save.gems[n] || 0;
          if (done) for (let i = 0; i < 3; i++) { g.fillStyle = i < got ? '#4ef0ff' : 'rgba(0,0,0,0.4)'; g.fillRect(q.x - 13 + i * 10, q.y + r + 3, 6, 6); }
          if (sel) {
            // Pip waits on the selected level, bobbing
            const bob = Math.abs(Math.sin(mapT * 6)) * 5;
            g.drawImage(api.sprite(FOX.idle, FOX_PAL, 2), q.x - 12, q.y - r - 26 - bob);
          }
        }
        const best = save.best[mapSel];
        api.text(g, api.isTouch ? 'TAP A LEVEL TO PLAY' : 'ARROWS + SPACE, OR CLICK', W / 2, 600, 2, '#fff', 'center');
        if (best) api.text(g, 'BEST ' + best, W / 2, 622, 1.5, '#ffd23f', 'center');
        parts.forEach((q) => { g.fillStyle = q.c; g.fillRect(q.x, q.y, 3, 3); });
      }

      function draw(g, state) {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        if (scene === 'map') { drawMap(g); return; }
        drawWorld(g);
        drawHud(g);
        drawControls(g);
        if (introT > 0 && state === 'playing') {
          const a = Math.min(1, introT * 2);
          g.globalAlpha = a;
          g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 200, W, 90);
          api.text(g, 'WORLD ' + (lvl.w + 1) + '-' + (lvl.k + 1), W / 2, 214, 3, '#fff', 'center');
          api.text(g, lvl.world.name, W / 2, 252, 2, lvl.world.top, 'center');
          g.globalAlpha = 1;
        }
        if (msgT > 0) api.text(g, msg, W / 2, 260, 4, '#ff4d6d', 'center');
        if (clear) drawClear(g);
      }

      return {
        reset, update, draw,
        peek: () => ({ scene, player, lvl, tiles, objs, coins, gemsGot, hearts, deaths, clear, startLevel, cam }),
      };
    },
  });

  // exported for the level checker (tools/check-levels.js)
  CG.peaks = { buildLevel, stepPlayer, LEVEL_COUNT, T, ROWS, isSolid };
})();
