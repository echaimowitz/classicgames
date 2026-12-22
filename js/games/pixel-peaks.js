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

  // Frosty Summit: 'I' is slippery ice
  const FROST = [
    [1, [
      '......................',
      '..........ooo.........',
      '......................',
      '......................',
      '......*...*...........',
      '......................',
      '......................',
      '....e..........e......',
      'IIIIIIIIIIIIIIIIIIIIII',
      '######################',
      '######################',
    ]],
    [1, [
      '....................',
      '.........G..........',
      '....................',
      '.......IIII.........',
      '....................',
      '....................',
      'IIIIII.....IIIIIIIII',
      '######.....#########',
      '######.....#########',
    ]],
    [1, [
      '......................',
      '...............G......',
      '......................',
      '.............III......',
      '......................',
      '.........III..........',
      '......................',
      '.....III.........p....',
      'IIIIIIIIIIIIIIIIIIIIII',
      '######################',
      '######################',
    ]],
    [2, [
      '......................',
      '.........ooo..........',
      '......................',
      '......................',
      '.......b..............',
      '......................',
      '......................',
      'IIIIIIIII^^^^IIIIIIIII',
      '######################',
      '######################',
    ]],
    [2, [
      '..........................',
      '...........ooo............',
      '..........................',
      '..........................',
      '.......m..................',
      '..........................',
      '..........................',
      'IIII..................IIII',
      '####..................####',
      '####..................####',
    ]],
    [2, [
      '....................',
      '.........G..........',
      '....................',
      '.......=====........',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.S...........e......',
      'IIIIIIIIIIIIIIIIIIII',
      '####################',
      '####################',
    ]],
    [3, [
      '..........................',
      '....o.....o......o........',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      'III...III....III....III..I',
      '###...###....###....###..#',
      '###...###....###....###..#',
    ]],
    [3, [
      '........................',
      '..........ooo...........',
      '........................',
      '........................',
      '......B*hB..............',
      '........................',
      '........................',
      '...p.......e......p.....',
      'IIIIIIIIIIIIIIIIIIIIIIII',
      '########################',
      '########################',
    ]],
  ];

  // Cloud Kingdom: floating islands high above nothing at all
  const SKY = [
    [1, [
      '......................',
      '..........ooo.........',
      '......................',
      '......................',
      '......................',
      '.........====.........',
      '......................',
      '......................',
      '####....#####....#####',
      '####....#####....#####',
      '####....#####....#####',
    ]],
    [1, [
      '........................',
      '..........G.............',
      '........................',
      '........................',
      '.........===............',
      '........................',
      '........................',
      '.....===.......===......',
      '###..................###',
      '###..................###',
      '###..................###',
    ]],
    [2, [
      '..........................',
      '...........ooo............',
      '..........................',
      '..........................',
      '..........................',
      '.....m....................',
      '..........................',
      '..........................',
      '###.................######',
      '###.................######',
      '###.................######',
    ]],
    [2, [
      '........................',
      '...........G............',
      '........................',
      '........................',
      '..........===...........',
      '........................',
      '........................',
      '........................',
      '........................',
      '.......S.......b........',
      '###...###....####...####',
      '###...###....####...####',
      '###...###....####...####',
    ]],
    [2, [
      '......................',
      '......................',
      '.......ooo............',
      '......................',
      '......................',
      '.....v.....v..........',
      '......................',
      '......................',
      '###...............####',
      '###...............####',
      '###...............####',
    ]],
    [3, [
      '............................',
      '............................',
      '............................',
      '.........G..................',
      '............................',
      '........###.................',
      '..............b.............',
      '...................ooo......',
      '###...####....####....######',
      '###...####....####....######',
      '###...####....####....######',
    ]],
    [3, [
      '..........................',
      '..........................',
      '...b..........b...........',
      '..........................',
      '.......ooo.......ooo......',
      '..........................',
      '..........................',
      '...e......p.........e.....',
      '##########################',
      '##########################',
      '##########################',
    ]],
  ];

  // Moon Base: low gravity, giant floaty jumps over craters
  const MOON = [
    [1, [
      '....................',
      '.........ooo........',
      '....................',
      '....................',
      '....................',
      '....................',
      '................e...',
      '#######......#######',
      '#######......#######',
      '#######......#######',
    ]],
    [1, [
      '......................',
      '......................',
      '..........G...........',
      '......................',
      '........######........',
      '......................',
      '......................',
      '..e...............p...',
      '######################',
      '######################',
      '######################',
    ]],
    [2, [
      '...........................',
      '.....ooo..........ooo......',
      '...........................',
      '...........................',
      '...........................',
      '...........................',
      '...........................',
      '####.....####.....#########',
      '####.....####.....#########',
      '####.....####.....#########',
    ]],
    [2, [
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '...G......................',
      '..===.....................',
      '.........b......b.........',
      '..........................',
      '..........................',
      '....p.......e.......p.....',
      '##########################',
      '##########################',
      '##########################',
    ]],
    [3, [
      '..........................',
      '...........ooo............',
      '..........................',
      '..........................',
      '..........................',
      '..........v...............',
      '..........................',
      '..........................',
      '####................######',
      '####^^^^^^^^^^^^^^^^######',
      '##########################',
    ]],
    [3, [
      '..........................',
      '.....G....................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........S...............',
      '###......###......########',
      '###~~~~~~###~~~~~~########',
      '##########################',
    ]],
  ];

  // The final showdown with Baron Drizzle (replaces the goal of the very last level).
  // The arena is exactly one screen wide (cols 2-13); the flag appears when he's beaten.
  const BOSS_ARENA = [
    '..............##',
    '..............##',
    '..............##',
    '..............##',
    '..............##',
    '....==....==..##',
    '..............##',
    '..............##',
    '..............##',
    '............F.##',
    '################',
    '################',
    '################',
  ];

  // one line of story for each world, shown when a level starts
  const WORLD_STORY = [
    "THE BARON'S SLIMES GUARD THE FIRST GEMS.",
    'SOME GEMS BOUNCED DEEP UNDERGROUND.',
    'HE HID GEMS IN THE VOLCANO TO MELT THEM!',
    'HE FROZE THE MOUNTAIN PATH. CAREFUL!',
    "YOU'VE REACHED THE BARON'S CLOUD HOME.",
    'HE FLED TO THE MOON. CHASE HIM DOWN!',
  ];

  const WORLDS = [
    { name: 'GREEN MEADOW', boss: 'gloop', bossName: 'KING GLOOP', pool: MEADOW, sky: ['#5fb4ff', '#bfe6ff'], hills: ['#5cc46a', '#3e9a52'], ground: '#8a5a2b', top: '#5ee35e', dark: '#5e3b1a', slime: '#ff4fa3', sun: 'rgba(255,255,255,0.5)', cloud: 'rgba(255,255,255,0.75)' },
    { name: 'CRYSTAL CAVES', boss: 'digger', bossName: 'DIGGER DOT', pool: MEADOW.slice(0, 4).concat(CAVES), sky: ['#140c2a', '#2a1a4a'], hills: ['#2a1d52', '#3a2a6a'], ground: '#4a4a6a', top: '#a77bff', dark: '#2c2c44', slime: '#ffd23f', cave: true },
    { name: 'LAVA PEAKS', boss: 'sizzle', bossName: 'SIR SIZZLE', pool: LAVA.concat(CAVES.slice(1, 4)), sky: ['#2a0a14', '#8a2a1a'], hills: ['#4a1a1a', '#6a2a1a'], ground: '#5a3a3a', top: '#ff8c42', dark: '#3a2020', slime: '#4ef0ff', sun: 'rgba(255,140,66,0.35)', cloud: 'rgba(80,30,30,0.5)' },
    { name: 'FROSTY SUMMIT', boss: 'brrr', bossName: 'BIG BRRR', pool: FROST.concat(MEADOW.slice(4, 8)), sky: ['#7ec4ff', '#e8f6ff'], hills: ['#e4f2ff', '#b8daf5'], ground: '#5a7aa8', top: '#ffffff', dark: '#3e5a86', slime: '#ff7a1a', sun: 'rgba(255,255,255,0.7)', cloud: 'rgba(255,255,255,0.85)', snow: true },
    { name: 'CLOUD KINGDOM', boss: 'jolt', bossName: 'JOLT', pool: SKY, sky: ['#ff9fd2', '#ffe4c4'], hills: ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.8)'], ground: '#9a72d8', top: '#ffd6f5', dark: '#7050b0', slime: '#2a8cff', sun: 'rgba(255,240,180,0.8)', cloud: 'rgba(255,255,255,0.9)' },
    { name: 'MOON BASE', boss: 'drizzle', bossName: 'BARON DRIZZLE', pool: MOON, sky: ['#04041a', '#1a1a44'], hills: ['#24244a', '#33335c'], ground: '#8a8aa6', top: '#d4d4ea', dark: '#5a5a78', slime: '#7dff5e', stars: true, grav: 0.55 },
  ];
  const LEVELS_PER_WORLD = 4, LEVEL_COUNT = WORLDS.length * LEVELS_PER_WORLD;
  const PER_PAGE = 3 * LEVELS_PER_WORLD, PAGES = Math.ceil(LEVEL_COUNT / PER_PAGE); // map shows 3 worlds per page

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
    const count = 5 + k + Math.min(w, 3);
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
    const finale = k === LEVELS_PER_WORLD - 1; // every world ends with a boss
    const chunks = [START].concat(mid.slice(0, half), [CHECK], mid.slice(half), [finale ? BOSS_ARENA : GOAL]);
    const arenaCol = finale ? chunks.slice(0, -1).reduce((a, c) => a + c[0].length, 0) : -1;
    const parts = chunks.map(pad);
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
    return { rows, world, w, k, n, arenaCol };
  }

  // ---------------------------------------------------------------- tiles
  const SOLID = new Set(['#', 'B', '*', 'h', 'u', 'S', 'x', 'I']);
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
    // hero stats (see HEROES) and world gravity (the moon is floaty)
    const gm = p.gravMul || 1, low = gm < 1;
    const jv = (p.jumpV || JUMP_V) * (low ? 0.9 : 1);
    const slip = p.ground && p.onIce && !p.grip;              // ice: slow to start, slow to stop
    const run = (p.run || RUN) * (p.ground && p.onIce && p.grip ? 1.3 : 1);
    const acc = p.ground ? (slip ? 420 : 1700) : 1050;
    if (dir) p.vx += dir * acc * dt;
    else if (p.ground) { const f = (slip ? 160 : 1900) * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
    else p.vx *= 1 - 1.2 * dt;
    p.vx = Math.max(-run, Math.min(run, p.vx));

    // jump buffering + coyote time make jumps feel forgiving
    if (ctl.jump) p.buf = 0.12; else p.buf = Math.max(0, p.buf - dt);
    p.coyote = p.ground ? 0.1 : Math.max(0, p.coyote - dt);
    if (p.ground) p.air2 = !!p.dbl;
    if (p.buf > 0 && p.coyote > 0) { p.vy = -jv; p.buf = 0; p.coyote = 0; p.ground = false; ev.jumped = true; }
    else if (ctl.jump && !p.ground && p.air2) { p.vy = -jv * 0.9; p.buf = 0; p.air2 = false; p.boost = false; ev.jumped = true; ev.dbl = true; }
    // let go early for a short hop (springs and stomps always bounce full height)
    if (p.vy >= 0) p.boost = false;
    p.vy += GRAV * gm * dt * (p.vy < 0 && !ctl.jumpHeld && !p.boost ? 2.4 : 1);
    const maxFall = p.glide && ctl.jumpHeld ? 75 : MAX_FALL * (low ? 0.7 : 1);
    if (p.vy > maxFall) { p.vy = maxFall; if (p.glide && ctl.jumpHeld) ev.gliding = true; }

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
          if (ch === 'S') { p.vy = -SPRING_V * (low ? 0.8 : 1); p.boost = true; ev.spring = true; ev.springAt = [c, r]; }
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
      p.onIce = !!ev.standOn && tileAt(ev.standOn[0], ev.standOn[1]) === 'I';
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
  // ---- heroes: every animal has a top half; legs are shared (l = leg, f = foot)
  const LEGS = {
    idle: ['..ll...ll...', '..ff...ff...'],
    run1: ['.ll.....ll..', '.ff.....ff..'],
    run2: ['...ll.ll....', '...ff.ff....'],
    jump: ['.ll....ll...', 'ff.......ff.'],
  };
  const HEROES = [
    { id: 'fox', name: 'PIP', animal: 'FOX', perk: ['ALL-ROUNDER', 'GOOD AT EVERYTHING'],
      pal: { o: '#ff8c42', w: '#fff3e0', K: '#1a1a2a', l: '#ff8c42', f: '#3a2a1a' },
      top: ['........o..o', '........oo.o', '.......ooooo', '.......ooKoo', '.......oowwK', 'w.....ooowww', 'wo..oooooww.', '.ooooooooo..', '..oowwwwoo..', '..ooooooo...'] },
    { id: 'bear', name: 'BRUNO', animal: 'BEAR', perk: ['5 HEARTS!', 'A BIT SLOWER'], hearts: 5, run: 148, jumpV: 550,
      pal: { b: '#9a5a2a', m: '#e8c090', K: '#1a1a2a', n: '#1a1a2a', l: '#9a5a2a', f: '#5a3010' },
      top: ['.......b..b.', '......bbbbbb', '......bbbbbb', '......bbKbbb', '......bbbmmn', '......bbbmm.', '.bbbbbbbbb..', 'bbbbbbbbbb..', 'bbbmmmmbbb..', '.bbbbbbbb...'] },
    { id: 'penguin', name: 'PEBBLE', animal: 'PENGUIN', perk: ['NEVER SLIPS AND', 'ZOOMS ON ICE'], grip: true,
      pal: { k: '#1e2440', w: '#ffffff', K: '#000000', y: '#ffb020', l: '#1e2440', f: '#ffb020' },
      top: ['.......kkk..', '......kkkkk.', '......kwKwk.', '......kwwwyy', '......kwwwy.', '.....kkwwk..', '....kkwwwwk.', '...kkkwwwwk.', '....kkwwwwk.', '.....kkkkk..'] },
    { id: 'tiger', name: 'STRIPES', animal: 'TIGER', perk: ['FASTEST', 'RUNNER'], run: 200,
      pal: { o: '#ffa020', s: '#1a1a2a', w: '#fff8e8', K: '#1a1a2a', l: '#ffa020', f: '#1a1a2a' },
      top: ['........o..o', '........oooo', '.......osoos', '.......ooKoo', '.......oowwK', 's.....ooowww', 'os..osososw.', '.osososooo..', '..oowwwwoo..', '..sosososo..'] },
    { id: 'bunny', name: 'CLOVER', animal: 'BUNNY', perk: ['SUPER HIGH', 'JUMPS'], jumpV: 640,
      pal: { w: '#f4f0ff', p: '#ff9ccf', K: '#1a1a2a', n: '#ff5fa0', l: '#f4f0ff', f: '#c8c0e0' },
      top: ['.........w.w', '.........wpw', '.........wpw', '........wwww', '.......wwKwn', '.......wwwww', '.w..wwwwwww.', 'wwwwwwwwww..', '.wwwwwwwww..', '..wwwwwww...'] },
    { id: 'owl', name: 'HOOT', animal: 'OWL', perk: ['HOLD JUMP', 'TO GLIDE'], glide: true, run: 155,
      pal: { b: '#8a5a3a', c: '#f0d8a8', w: '#ffffff', K: '#1a1a2a', y: '#ffb020', l: '#ffb020', f: '#ffb020' },
      top: ['.....b...b..', '.....bbbbb..', '....bwwbwwb.', '....bwKbwKb.', '....bbbybbb.', '...bbccyccb.', '..bbbcccccb.', '.bbbbcccccb.', '..bbbcccccb.', '....bbbbbb..'] },
    { id: 'panda', name: 'BAMBOO', animal: 'PANDA', perk: ['COIN MAGNET', 'PULLS IN COINS'], magnet: true, run: 155,
      pal: { k: '#1a1a2a', w: '#ffffff', K: '#ffffff', n: '#1a1a2a', l: '#1a1a2a', f: '#1a1a2a' },
      top: ['.......k..k.', '......wwwwww', '......wwwwww', '......wkKwww', '......wkkwwn', '......wwwww.', '.kkkkkkwww..', 'kkkkkkwwww..', 'kkkwwwwkkk..', '.kkwwwwkk...'] },
    { id: 'frog', name: 'RIBBIT', animal: 'FROG', perk: ['DOUBLE JUMP', 'TAP JUMP IN AIR'], dbl: true,
      pal: { g: '#3ccf5a', d: '#1e7a32', w: '#ffffff', K: '#1a1a2a', y: '#e8ff9a', l: '#3ccf5a', f: '#1e7a32' },
      top: ['.......ww.ww', '.......wKgwK', '......gggggg', '......gggggg', '......ggdddd', '......gggggg', '..gggggggggg', '.ggggyyyyggg', '.gggyyyyyyg.', '..ggggggggg.'] },
  ];
  const heroFrame = (h, frame) => h.top.concat(LEGS[frame]);
  const whiteOut = (pal) => { const o = {}; Object.keys(pal).forEach((k) => { o[k] = '#ffffff'; }); o.K = '#ff4d6d'; return o; };

  // slimes: bright, outlined, and a different color in every world so they pop out
  const SLIME = [
    '...oooooo...',
    '..oghhgggo..',
    '.oghggggggo.',
    '.ogwKggwKgo.',
    'oggwKggwKggo',
    'oggggggggggo',
    'oggggggggggo',
    '.oooooooooo.',
  ];
  const slimePal = (c) => ({ g: c, h: '#ffffff', o: '#1a1030', w: '#ffffff', K: '#000000' });
  const HOG = ['.s.s.s.s..', 'ssssssss..', 'sssssssbb.', 'ssssssbKbb', 'sssssbbbbn', '.bbbbbbbb.', '..k....k..'];
  const BAT1 = ['w..........w', 'ww.bbbbbb.ww', 'wwbbKbbKbbww', '.w.bbbbbb.w.', '....b..b....'];
  const BAT2 = ['............', '...bbbbbb...', '.wbbKbbKbbw.', 'wwwbbbbbbwww', 'w...b..b...w'];

  CG.register({
    id: 'pixel-peaks',
    title: 'Pixel Peaks',
    category: 'adventure',
    tagline: 'Rescue the Starlight Gems from Baron Drizzle! 8 heroes, 6 worlds, 24 levels.',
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
      g.drawImage(u.sprite(heroFrame(HEROES[0], 'jump'), HEROES[0].pal, 3), 64, 62);
      g.drawImage(u.sprite(SLIME, slimePal('#ff4fa3'), 2), 114, 84);
    },

    create(api) {
      const { input, clamp, rand } = api;
      let save, scene, mapSel, lvl, tiles, player, cam, objs, plats, parts, coins, gemsGot, hearts, maxHearts;
      let checkpoint, t, levelT, deaths, stomps, clear, bumps, crumbles, introT, shakeT, msg, msgT, mapT, hurtT;
      let mapPage = 0, pickSel = 0, pickFrom = 'map', flakes = [];
      let boss = null, shots = [], marks = [], bossBonus = 0, story = null;
      const hero = () => HEROES.find((h) => h.id === save.hero) || HEROES[0];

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
        mapPage = Math.floor(mapSel / PER_PAGE);
        parts = [];
        // first time: choose a hero
        if (!save.introSeen) openStory('intro');
        else if (!save.hero) openPick('map');
      }
      function openPick(from) {
        scene = 'pick'; pickFrom = from; mapT = 0;
        pickSel = Math.max(0, HEROES.findIndex((h) => h.id === save.hero));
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
          else if (ch === 'e') { objs.push({ k: 'slime', x: x + 2, y: y + T - 14, w: 20, h: 14, vx: -38 - Math.min(lvl.w, 3) * 8 }); row[c] = '.'; }
          else if (ch === 'p') { objs.push({ k: 'hog', x: x + 2, y: y + T - 16, w: 20, h: 16, vx: -44 - Math.min(lvl.w, 3) * 8 }); row[c] = '.'; }
          else if (ch === 'b') { objs.push({ k: 'bat', x0: x, y0: y, x, y, w: 22, h: 12, ph: rand(0, 6), range: 60 }); row[c] = '.'; }
          else if (ch === 'j') { objs.push({ k: 'jumper', x: x + 3, y0: y + T * 2, y: y + T * 2, w: 18, h: 18, vy: 0, wait: rand(0.5, 2) }); row[c] = '.'; }
          else if (ch === 'm') { plats.push({ x, y, w: T * 3, h: 10, ox: x, oy: y, ax: 1, range: T * 8, sp: 55, ph: 0, dx: 0, dy: 0 }); row[c] = '.'; }
          else if (ch === 'v') { plats.push({ x, y, w: T * 3, h: 10, ox: x, oy: y, ax: 0, range: T * 4, sp: 45, ph: 0, dx: 0, dy: 0 }); row[c] = '.'; }
          else if (ch === 'o') objs.push({ k: 'coin', x: x + 6, y: y + 4, w: 12, h: 16 }), row[c] = '.';
          else if (ch === 'g') objs.push({ k: 'gem', x: x + 4, y: y + 4, w: 16, h: 16 }), row[c] = '.';
          else if (ch === 'C') objs.push({ k: 'check', x: x + 4, y: y - T, w: 16, h: T * 2, on: false }), row[c] = '.';
          else if (ch === 'F') objs.push({ k: 'flag', x: x + 6, y: y - T * 3, w: 12, h: T * 4, hidden: lvl.arenaCol >= 0 }), row[c] = '.';
        }));
        const hz = hero();
        player = { x: px, y: py, w: 16, h: 22, vx: 0, vy: 0, ground: false, coyote: 0, buf: 0, face: 1, inv: 0, squash: 0, ride: null,
          run: hz.run, jumpV: hz.jumpV, grip: hz.grip, glide: hz.glide, dbl: hz.dbl, gravMul: lvl.world.grav || 1 };
        flakes = [];
        for (let i = 0; i < 50; i++) flakes.push({ x: rand(0, W), y: rand(0, VIEW_H), s: rand(20, 50), z: rand(1, 3) });
        checkpoint = { x: px, y: py };
        cam = { x: 0, y: ROWS * T - VH };
        boss = null; shots = []; marks = []; bossBonus = 0;
        coins = 0; gemsGot = 0; maxHearts = hz.hearts || 3; hearts = maxHearts; deaths = 0; stomps = 0; levelT = 0;
        clear = null; introT = 2.6; shakeT = 0; msg = ''; msgT = 0; hurtT = 0;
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
        shots = []; marks = [];
      }

      function bump(c, r) {
        const ch = tiles[r][c];
        if (ch === '*' || ch === 'h') {
          tiles[r][c] = 'u';
          bumps.push({ c, r, t: 0.2 });
          if (ch === '*') { coins++; popup(c * T + 12, r * T - 6, '+1'); api.sfx('eat'); puff(c * T + 12, r * T, '#ffd23f', 6); }
          else { maxHearts = Math.min(6, maxHearts + 1); hearts = Math.min(maxHearts, hearts + 1); popup(c * T + 12, r * T - 6, '+@', '#ff4d6d'); api.sfx('life'); }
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
        const score = coins * 10 + gemsGot * 200 + stomps * 50 + Math.max(0, 240 - secs) * 5 + bossBonus;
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
        if (scene === 'pick') return updatePick(dt);
        if (scene === 'story') return updateStory(dt);
        if (clear) return updateClear(dt);

        const p = input.pointer;
        if (p.justDown && inR(p, BTN_MAP)) { scene = 'map'; api.sfx('blip'); return; }
        levelT += dt;
        if (lvl.world.snow) flakes.forEach((f) => { f.y += f.s * dt; f.x += Math.sin(t * 2 + f.s) * 12 * dt - (cam.x - (f.cx || cam.x)) * 0.3; f.cx = cam.x; if (f.y > VIEW_H) { f.y = -4; f.x = rand(0, W); } f.x = (f.x + W) % W; });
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
        if (ev.jumped) { api.tone({ f: ev.dbl ? 560 : 380, f2: ev.dbl ? 1100 : 760, d: 0.12, v: 0.25, type: 'square' }); player.squash = -0.25; }
        if (ev.dbl) puff(player.x + 8, player.y + 22, '#e8ff9a', 10, 90);
        if (ev.gliding && Math.random() < dt * 12) puff(player.x + 8 - player.face * 8, player.y + 8, '#f0d8a8', 1, 30);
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
          if (o.hidden) continue;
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
          if (o.k === 'coin' && hero().magnet) {
            const dx = player.x + 8 - (o.x + 6), dy = player.y + 11 - (o.y + 8), d = Math.hypot(dx, dy);
            if (d < 90 && d > 1) { o.x += dx / d * 260 * dt; o.y += dy / d * 260 * dt; }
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
            player.vy = ctl.jumpHeld ? -(player.jumpV || JUMP_V) * 0.95 : -380;
            player.squash = -0.3;
          } else hurt();
        }

        if (lvl.arenaCol >= 0) { updateBoss(dt); if (clear) return; }

        // camera: lead a little in the facing direction (locked on the arena in the boss fight)
        const lw = tiles[0].length * T;
        const target = boss ? (lvl.arenaCol + 2) * T : clamp(player.x + 8 - VW / 2 + player.face * 24, 0, Math.max(0, lw - VW));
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
        if (!next && ((p.justDown && inR(p, BTN_NEXT)) || input.hit('Space', 'Enter'))) { openStory('ending'); return; }
        if ((p.justDown && inR(p, next ? BTN_TOMAP : BTN_NEXT)) || input.hit('KeyM', 'Escape')) {
          scene = 'map'; mapSel = Math.min(LEVEL_COUNT - 1, lvl.n + (next ? 1 : 0)); api.sfx('blip');
        }
      }
      const BTN_NEXT = { x: 50, y: 430, w: 260, h: 50 }, BTN_TOMAP = { x: 50, y: 492, w: 260, h: 40 };

      // ------------------------------------------------------------ map
      const node = (n) => {
        const w = Math.floor(n / LEVELS_PER_WORLD) % 3, k = n % LEVELS_PER_WORLD;
        const xs = w % 2 ? [292, 212, 132, 52] : [68, 148, 228, 308]; // the path snakes back and forth
        return { x: xs[k], y: 192 + w * 136 + (k % 2 ? 18 : -6) };
      };
      const STORY_BTN = { x: 8, y: 48, w: 60, h: 26 };
      const totalGems = () => save.gems.reduce((a, b) => a + (b || 0), 0);
      const PG_L = { x: 10, y: 546, w: 70, h: 44 }, PG_R = { x: W - 80, y: 546, w: 70, h: 44 }, HERO_BTN = { x: 96, y: 540, w: 168, h: 56 };
      function updateMap(dt) {
        mapT += dt;
        const p = input.pointer;
        const go = (n) => { mapSel = n; mapPage = Math.floor(n / PER_PAGE); api.sfx('blip'); };
        if (input.hit('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS')) { if (mapSel + 1 < LEVEL_COUNT && unlocked(mapSel + 1)) go(mapSel + 1); }
        if (input.hit('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW')) { if (mapSel > 0) go(mapSel - 1); }
        if (input.hit('KeyC')) { openPick('map'); return; }
        if (p.justDown) {
          if (inR(p, PG_L) && mapPage > 0) { mapPage--; api.sfx('blip'); return; }
          if (inR(p, PG_R) && mapPage + 1 < PAGES) { mapPage++; api.sfx('blip'); return; }
          if (inR(p, HERO_BTN)) { openPick('map'); api.sfx('blip'); return; }
          if (inR(p, STORY_BTN)) { openStory('intro'); api.sfx('blip'); return; }
          for (let n = mapPage * PER_PAGE; n < Math.min(LEVEL_COUNT, (mapPage + 1) * PER_PAGE); n++) {
            const q = node(n);
            if (Math.hypot(p.x - q.x, p.y - q.y) < 30) {
              if (!unlocked(n)) { api.sfx('wall'); return; }
              mapSel = n; startLevel(n); return;
            }
          }
        }
        if (input.hit('Space', 'Enter') && unlocked(mapSel)) startLevel(mapSel);
      }

      // ------------------------------------------------------------ bosses
      // One boss guards the end of every world. They all share this engine:
      // shots (rain, rocks, fireballs...), marks (warnings before something
      // lands), and the rule that you stomp a boss when it's vulnerable
      // (dizzy, tired, cooled...). Three stomps wins.
      const groundY = () => (ROWS - 3) * T;
      const fillEllipse = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); g.fill(); };
      function shoot(x, y, vx, vy, k, o) { shots.push(Object.assign({ x, y, vx, vy, k, r: 6, g: 0, life: 4 }, o || {})); }

      const BOSS_DEFS = {
        // ---- 1: King Gloop, a giant crowned slime. Leaps at you; stomp him when he sits.
        gloop: {
          w: 72, h: 52, ground: true, first: 'idle', colors: ['#ff4fa3', '#ffffff'],
          vul: (b) => b.state === 'idle' || b.state === 'tired',
          ai(b, dt, A) {
            if (b.state === 'idle') {
              if (b.t > 1.2 / A.sp) {
                const tx = clamp(A.px, A.ax + 40, A.ax + A.aw - 40);
                b.state = 'hop'; b.t = 0; b.vx = (tx - b.x) / 0.9; b.vy = -580; b.n++;
                api.tone({ f: 200, f2: 500, d: 0.2, v: 0.25, type: 'square' });
              }
            } else if (b.state === 'hop') {
              b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
              b.x = clamp(b.x, A.ax + 36, A.ax + A.aw - 36);
              if (b.vy > 0 && b.y >= A.rest) {
                b.y = A.rest; shakeT = 0.3; api.sfx('hard');
                [-1, 1].forEach((d) => shoot(b.x + d * 30, A.gy - 7, d * 150 * A.sp, 0, 'wave', { r: 7, roll: true }));
                b.state = b.n >= 3 ? 'tired' : 'idle'; b.t = 0; if (b.n >= 3) b.n = 0;
              }
            } else if (b.state === 'tired' && b.t > 2.6) { b.state = 'idle'; b.t = 0; }
          },
          onHit(b, A) { // bounce away to the far side
            const tx = b.x < A.ax + A.aw / 2 ? A.ax + A.aw - 50 : A.ax + 50;
            b.state = 'hop'; b.t = 0; b.vx = (tx - b.x) / 0.95; b.vy = -620; b.n = 0;
          },
          draw(g, b, fl) {
            const sq = b.state === 'hop' ? clamp(-b.vy / 2000, -0.2, 0.25) : Math.sin(b.t * 6) * 0.05;
            const sx = 1 - sq, sy = 1 + sq;
            g.fillStyle = fl ? '#fff' : '#1a1030'; fillEllipse(g, 0, 4, 38 * sx, 28 * sy);
            g.fillStyle = fl ? '#fff' : '#ff4fa3'; fillEllipse(g, 0, 4, 35 * sx, 25 * sy);
            g.fillStyle = 'rgba(255,255,255,0.6)'; fillEllipse(g, -16 * sx, -8 * sy, 7, 5);
            faceEyes(g, -12 * sx, -2, 12 * sx, -2, b.state === 'tired', '#1a1030');
            g.fillStyle = '#1a1030'; g.fillRect(-6, 10, 12, 3);
            // crown
            const cy = -21 * sy - 6;
            g.fillStyle = '#ffd23f'; g.fillRect(-14, cy, 28, 8);
            [-14, -3, 8].forEach((x) => { g.beginPath(); g.moveTo(x, cy); g.lineTo(x + 3, cy - 8); g.lineTo(x + 6, cy); g.fill(); });
            g.fillStyle = '#ff4d6d'; g.fillRect(-2, cy + 2, 4, 4);
          },
        },

        // ---- 2: Digger Dot, a mole in a miner's helmet. Throws rocks, tunnels under you,
        //         bursts up and gets dazed: stomp!
        digger: {
          w: 58, h: 58, ground: true, first: 'up', colors: ['#7a5030', '#c89a6a', '#ffd23f'],
          vul: (b) => b.state === 'dazed',
          solid: (b) => b.state !== 'dig' && b.state !== 'tunnel',
          ai(b, dt, A) {
            b.face = A.px < b.x ? -1 : 1;
            if (b.state === 'up') {
              b.dy = 0; b.cd -= dt;
              if (b.cd <= 0 && b.n < 3) {
                b.cd = 0.8 / A.sp; b.n++;
                shoot(b.x + b.face * 20, b.y - 10, clamp((A.px - b.x) / 0.9, -230, 230), -430, 'rock', { r: 7, g: 900 });
                api.tone({ f: 300, f2: 150, d: 0.1, v: 0.2, type: 'square' });
              }
              if (b.t > 2.8) { b.state = 'dig'; b.t = 0; b.n = 0; }
            } else if (b.state === 'dig') {
              b.dy = Math.min(1, b.t / 0.5) * b.h;
              if (Math.random() < dt * 30) puff(b.x + rand(-20, 20), A.gy - 2, '#8a6a4a', 1, 60);
              if (b.t > 0.5) { b.state = 'tunnel'; b.t = 0; }
            } else if (b.state === 'tunnel') {
              b.x += clamp(A.px - b.x, -1, 1) * 150 * A.sp * dt;
              b.x = clamp(b.x, A.ax + 30, A.ax + A.aw - 30);
              if (Math.random() < dt * 25) puff(b.x + rand(-12, 12), A.gy - 2, '#8a6a4a', 1, 50);
              if (b.t > 1.7) { b.state = 'pop'; b.t = 0; shakeT = 0.3; api.sfx('explode');
                [-130, 0, 130].forEach((vx) => shoot(b.x, A.gy - 20, vx, -520, 'rock', { r: 6, g: 900 })); }
            } else if (b.state === 'pop') {
              b.dy = Math.max(0, 1 - b.t / 0.25) * b.h;
              if (b.t > 0.35) { b.state = 'dazed'; b.t = 0; }
            } else if (b.state === 'dazed' && b.t > 2.5) { b.state = 'up'; b.t = 0; b.cd = 0.4; }
          },
          onHit(b) { b.state = 'dig'; b.t = 0; },
          draw(g, b, fl, A) {
            if (b.state === 'tunnel') { // a moving mound of dirt
              g.fillStyle = '#6a4a2a'; fillEllipse(g, 0, b.h / 2 - 2, 26, 10);
              g.fillStyle = '#8a6a4a'; fillEllipse(g, 0, b.h / 2 - 5, 18, 6);
              return;
            }
            g.save(); g.beginPath(); g.rect(-60, -80, 120, 80 + b.h / 2); g.clip(); // hide what's underground
            g.translate(0, b.dy || 0); g.scale(b.face || 1, 1);
            g.fillStyle = fl ? '#fff' : '#7a5030'; fillEllipse(g, 0, 4, 27, 27);
            g.fillStyle = fl ? '#fff' : '#c89a6a'; fillEllipse(g, 4, 12, 16, 16);
            g.fillStyle = '#ff9ccf'; fillEllipse(g, 24, 2, 7, 6);
            faceEyes(g, 4, -6, 16, -6, b.state === 'dazed', '#1a1a2a', true);
            g.fillStyle = '#e8e8f0'; g.fillRect(14, 22, 4, 7); g.fillRect(20, 22, 4, 7); g.fillRect(-20, 22, 4, 7);
            // miner helmet + lamp
            g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, -14, 22, Math.PI, 0); g.fill(); g.fillRect(-24, -16, 48, 5);
            g.fillStyle = '#fff6c0'; g.fillRect(-4, -30, 9, 8);
            g.restore();
          },
        },

        // ---- 3: Sir Sizzle, a living fireball. Spits bouncing fireballs; stomp him when he cools to stone.
        sizzle: {
          w: 56, h: 56, ground: true, first: 'hot', colors: ['#ff8c42', '#ffd23f', '#ff4d1a'],
          vul: (b) => b.state === 'cool',
          ai(b, dt, A) {
            if (b.state === 'hot') {
              b.x += b.dir * 55 * A.sp * dt;
              if (b.x < A.ax + 40) b.dir = 1; if (b.x > A.ax + A.aw - 40) b.dir = -1;
              b.y = A.rest - Math.abs(Math.sin(b.t * 6)) * 14;
              b.cd -= dt;
              if (b.cd <= 0) {
                b.cd = 1.3 / A.sp;
                [-70, 0, 70].forEach((s) => shoot(b.x, b.y - 20, clamp((A.px - b.x) / 1.1, -200, 200) + s, -480, 'fire', { r: 7, g: 800, bounce: 0.55, life: 3.2 }));
                api.tone({ f: 500, f2: 200, d: 0.15, v: 0.2, type: 'sawtooth' });
              }
              if (Math.random() < dt * 15) puff(b.x + rand(-20, 20), b.y - 26, '#ffd23f', 1, 40);
              if (b.t > 5.5) { b.state = 'cool'; b.t = 0; b.y = A.rest; api.tone({ f: 900, f2: 300, d: 0.5, v: 0.2, type: 'triangle' }); }
            } else if (b.state === 'cool') {
              if (Math.random() < dt * 8) puff(b.x + rand(-16, 16), b.y - 28, '#cfd3ff', 1, 30);
              if (b.t > 2.8) { b.state = 'hot'; b.t = 0; b.cd = 0.6; }
            }
          },
          onHit(b) { b.state = 'hot'; b.t = 0; b.cd = 0.8; },
          draw(g, b, fl) {
            const cool = b.state === 'cool', tt = t || 0;
            if (!cool) { // flickering flames
              g.fillStyle = fl ? '#fff' : '#ff4d1a';
              for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; const h = 34 + Math.sin(tt * 12 + i) * 6; g.beginPath(); g.moveTo(Math.sin(a) * 22 - 7, -4); g.lineTo(Math.sin(a) * 30, -h); g.lineTo(Math.sin(a) * 22 + 7, -4); g.fill(); }
            }
            g.fillStyle = fl ? '#fff' : cool ? '#5a5a6a' : '#ff8c42'; fillEllipse(g, 0, 4, 27, 25);
            g.fillStyle = fl ? '#fff' : cool ? '#7a7a8a' : '#ffd23f'; fillEllipse(g, 0, 8, 17, 15);
            if (cool) { g.fillStyle = '#ff8c42'; g.fillRect(-14, -6, 8, 2); g.fillRect(-8, -4, 2, 8); g.fillRect(8, 10, 10, 2); }
            faceEyes(g, -9, -2, 9, -2, cool, '#3a1000');
            g.fillStyle = '#3a1000'; if (cool) g.fillRect(-5, 12, 10, 3); else { g.fillRect(-7, 11, 14, 3); g.fillRect(-7, 8, 3, 3); g.fillRect(4, 8, 3, 3); }
            // a dashing little knight's plume
            g.fillStyle = '#c0c8e0'; g.fillRect(-12, -26, 24, 6);
            g.fillStyle = '#ff4fd8'; g.fillRect(-3, -36, 6, 10);
          },
        },

        // ---- 4: Big Brrr, a yeti. Rolls snowballs, shakes icicles loose, then charges
        //         into the wall and gets dizzy: stomp!
        brrr: {
          w: 60, h: 66, ground: true, first: 'throw', colors: ['#ffffff', '#a8e8ff', '#8ab0d8'],
          vul: (b) => b.state === 'dizzy',
          ai(b, dt, A) {
            if (b.state !== 'charge' && b.state !== 'dizzy') b.face = A.px < b.x ? -1 : 1;
            if (b.state === 'throw') {
              b.cd -= dt;
              if (b.cd <= 0 && b.n < 3) {
                b.cd = 1.0 / A.sp; b.n++;
                shoot(b.x + b.face * 34, A.gy - 9, b.face * 170 * A.sp, 0, 'snow', { r: 9, roll: true });
                api.tone({ f: 260, f2: 160, d: 0.12, v: 0.2, type: 'square' });
              }
              if (b.t > 3.4) { b.state = 'roar'; b.t = 0; b.n = 0; }
            } else if (b.state === 'roar') {
              if (b.n === 0 && b.t > 0.3) {
                b.n = 1; shakeT = 0.6; api.sfx('explode');
                [A.px, A.px - 80, A.px + 80].forEach((x) => {
                  const cx = clamp(x, A.ax + 12, A.ax + A.aw - 12);
                  marks.push({ kind: 'drop', x: cx, t: 0, dur: 0.9, fn: () => shoot(cx, A.gy - 300, 0, 0, 'ice', { r: 6, g: 1300 }) });
                });
              }
              if (b.t > 2) { b.state = 'charge'; b.t = 0; b.dir = A.px < b.x ? -1 : 1; b.face = b.dir; }
            } else if (b.state === 'charge') {
              if (b.t > 0.6) {
                b.x += b.dir * 330 * A.sp * dt;
                if (Math.random() < dt * 20) puff(b.x - b.dir * 20, A.gy - 4, '#ffffff', 1, 40);
                if (b.x < A.ax + 32 || b.x > A.ax + A.aw - 32) {
                  b.x = clamp(b.x, A.ax + 32, A.ax + A.aw - 32);
                  b.state = 'dizzy'; b.t = 0; shakeT = 0.4; api.sfx('hard');
                  puff(b.x + b.dir * 30, b.y, '#ffffff', 16, 140);
                }
              }
            } else if (b.state === 'dizzy' && b.t > 2.6) { b.state = 'throw'; b.t = 0; b.n = 0; b.cd = 0.5; }
          },
          onHit(b) { b.state = 'throw'; b.t = 0; b.n = 0; b.cd = 0.7; },
          draw(g, b, fl) {
            const crouch = b.state === 'charge' && b.t < 0.6 ? 4 : 0;
            g.save(); g.scale(b.face || 1, 1); g.translate(0, crouch);
            g.fillStyle = fl ? '#fff' : '#e8f0ff';
            fillEllipse(g, 0, 6, 30, 30); g.fillRect(-26, -24, 52, 30);
            fillEllipse(g, -28, 8, 8, 14); fillEllipse(g, 28, 8, 8, 14); // arms
            g.fillRect(-20, 30, 14, 6); g.fillRect(6, 30, 14, 6);           // feet
            g.fillStyle = fl ? '#fff' : '#8ab0d8'; fillEllipse(g, 6, -10, 18, 15);
            faceEyes(g, 0, -15, 12, -15, b.state === 'dizzy', '#1a1a2a');
            g.fillStyle = '#1a1a2a'; g.fillRect(-2, -2, 16, 4);
            g.fillStyle = '#ffffff'; g.fillRect(0, -2, 3, 5); g.fillRect(10, -2, 3, 5);
            g.fillStyle = '#c0d8f0'; g.fillRect(-26, -30, 6, 8); g.fillRect(20, -30, 6, 8); // little horns
            g.restore();
          },
        },

        // ---- 5: Jolt, an electric jellyfish. Fires sparks at you; when her power drains she sinks: stomp!
        jolt: {
          w: 60, h: 50, ground: false, first: 'zap', colors: ['#c77dff', '#4ef0ff', '#ffffff'],
          vul: (b) => b.state === 'drain',
          ai(b, dt, A) {
            const floatY = A.gy - 200;
            if (b.state === 'zap') {
              b.x += b.dir * 65 * A.sp * dt;
              if (b.x < A.ax + 44) b.dir = 1; if (b.x > A.ax + A.aw - 44) b.dir = -1;
              b.y += (floatY + Math.sin(b.t * 2.5) * 14 - b.y) * Math.min(1, dt * 4);
              b.cd -= dt;
              if (b.cd <= 0) {
                b.cd = 1.1 / A.sp;
                const dx = A.px - b.x, dy = A.py - b.y, d = Math.hypot(dx, dy) || 1, sp = 140 * A.sp;
                shoot(b.x, b.y + 20, dx / d * sp, dy / d * sp, 'orb', { r: 7, life: 4 });
                api.tone({ f: 1200, f2: 600, d: 0.1, v: 0.18, type: 'square' });
              }
              if (b.t > 5.2) { b.state = 'drain'; b.t = 0; api.tone({ f: 600, f2: 100, d: 0.6, v: 0.2, type: 'sawtooth' }); }
            } else if (b.state === 'drain') {
              b.y += (A.gy - 66 - b.y) * Math.min(1, dt * 3);
              if (b.t > 3.6) { b.state = 'zap'; b.t = 0; b.cd = 0.8; }
            }
          },
          onHit(b) { b.state = 'zap'; b.t = 0; b.cd = 1; },
          draw(g, b, fl) {
            const drained = b.state === 'drain', tt = t || 0;
            // wiggly tentacles
            g.fillStyle = drained ? '#5a6a8a' : '#4ef0ff';
            for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) g.fillRect(-20 + i * 10 + Math.sin(tt * 6 + i + k * 0.8) * 3, 8 + k * 5, 3, 4);
            g.fillStyle = fl ? '#fff' : drained ? '#6a5a8a' : '#c77dff';
            g.beginPath(); g.arc(0, 6, 30, Math.PI, 0); g.fill(); g.fillRect(-30, 4, 60, 6);
            g.fillStyle = fl ? '#fff' : drained ? '#8a7aa8' : '#e8b8ff'; fillEllipse(g, -8, -10, 10, 7);
            faceEyes(g, -10, -2, 10, -2, drained, '#2a1040');
            if (!drained && Math.floor(tt * 10) % 2) { // crackling sparks
              g.fillStyle = '#ffffff';
              for (let i = 0; i < 4; i++) { const a = tt * 3 + i * 1.6; g.fillRect(Math.cos(a) * 36 - 2, Math.sin(a) * 26 - 4, 4, 4); }
            }
          },
        },

        // ---- 6: Baron Drizzle, the big bad. Rain and lightning; stomp him when he's tired.
        drizzle: {
          w: 68, h: 44, ground: false, first: 'float', colors: ['#cfd3ff', '#7cc8ff', '#ffffff'],
          vul: (b) => b.state === 'tired',
          ai(b, dt, A) {
            const floatY = A.gy - 196;
            if (b.state === 'float') {
              b.x += b.dir * 70 * A.sp * dt;
              if (b.x < A.ax + 48) { b.x = A.ax + 48; b.dir = 1; }
              if (b.x > A.ax + A.aw - 48) { b.x = A.ax + A.aw - 48; b.dir = -1; }
              b.y += (floatY + Math.sin(b.t * 3) * 10 - b.y) * Math.min(1, dt * 4);
              b.cd -= dt;
              if (b.cd <= 0) {
                b.cd = 0.9 / A.sp;
                shoot(b.x + rand(-26, 26), b.y + 18, 0, 40, 'rain', { r: 3, g: 500 });
                api.tone({ f: 900, f2: 500, d: 0.05, v: 0.12, type: 'triangle' });
              }
              if (b.t > 4.5) { b.state = 'zap'; b.t = 0; b.n = 0; }
            } else if (b.state === 'zap') {
              b.y = floatY + Math.sin(b.t * 20) * 3;
              const active = marks.some((m) => m.kind === 'bolt');
              if (!active && b.n < 4 - b.hp) {
                marks.push({ kind: 'bolt', x: A.px, t: 0, dur: 0.9, top: b.y });
                b.n++;
                api.tone({ f: 200, f2: 1200, d: 0.4, v: 0.2, type: 'sawtooth' });
              }
              if (!active && b.n >= 4 - b.hp) { b.state = 'tired'; b.t = 0; msg = 'HE IS TIRED - STOMP HIM!'; msgT = 1.4; }
            } else if (b.state === 'tired') {
              b.y += (A.gy - 64 - b.y) * Math.min(1, dt * 3);
              if (b.t > 4) { b.state = 'float'; b.t = 0; }
            }
          },
          onHit(b) { b.state = 'float'; b.t = 0; b.cd = 1; },
          draw(g, b, fl, A) {
            const tired = b.state === 'tired';
            const dark = fl ? '#ffffff' : tired ? '#7a7e9a' : '#4a4e6a', light = fl ? '#ffffff' : '#6a6e8a';
            g.fillStyle = dark;
            [[-22, 4, 18], [0, -4, 24], [22, 4, 18], [-10, 10, 16], [12, 10, 16]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
            g.fillStyle = light; g.beginPath(); g.arc(-4, -14, 12, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#1a1a2a'; g.fillRect(-14, -46, 28, 22); g.fillRect(-20, -26, 40, 5);
            g.fillStyle = '#ff4d6d'; g.fillRect(-14, -32, 28, 4);
            faceEyes(g, -10.5, -1, 10.5, -1, tired, '#1a1a2a');
            if (!tired) { g.fillStyle = '#1a1a2a'; g.fillRect(-18, -10, 6, 3); g.fillRect(-13, -8, 6, 3); g.fillRect(12, -10, 6, 3); g.fillRect(7, -8, 6, 3); }
            g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(10.5, -1, 8, 0, Math.PI * 2); g.stroke();
            g.fillStyle = '#ffd23f'; g.fillRect(17, 6, 2, 10);
            g.fillStyle = '#1a1a2a';
            if (tired) g.fillRect(-6, 12, 12, 3); else { g.fillRect(-7, 14, 14, 3); g.fillRect(-9, 16, 3, 3); g.fillRect(6, 16, 3, 3); }
          },
        },
      };

      // two eyes: open (looking at the player) or dizzy X's
      function faceEyes(g, x1, y1, x2, y2, dizzy, ink, small) {
        const s = small ? 0.8 : 1;
        [[x1, y1], [x2, y2]].forEach(([x, y]) => {
          g.fillStyle = '#ffffff'; g.fillRect(x - 5 * s, y - 5 * s, 10 * s, 10 * s);
          g.fillStyle = ink;
          if (dizzy) { g.fillRect(x - 4 * s, y - 4 * s, 3, 3); g.fillRect(x + 1 * s, y + 1 * s, 3, 3); g.fillRect(x + 1 * s, y - 4 * s, 3, 3); g.fillRect(x - 4 * s, y + 1 * s, 3, 3); }
          else { const look = boss ? clamp((player.x - boss.x) / 60, -1, 1) * 2 : 0; g.fillRect(x - 2 + look, y - 2, 4, 5); }
        });
      }

      function updateBoss(dt) {
        const ax = (lvl.arenaCol + 2) * T, aw = 12 * T, gy = groundY();
        const kind = lvl.world.boss, def = BOSS_DEFS[kind];
        if (!boss) {
          if (player.x < ax + T) return;
          // shut the door behind you
          for (let r = ROWS - 13; r < ROWS - 3; r++) tiles[r][lvl.arenaCol + 1] = '#';
          puff(ax - 12, gy - 60, '#cfd3ff', 16, 120);
          checkpoint = { x: ax + T * 1.5, y: gy - 22 };
          boss = { kind, x: ax + aw / 2 + 40, y: gy - 330, w: def.w, h: def.h, hp: 3, state: 'enter', t: 0, dir: -1, hitT: 0, ang: 0, s: 1, n: 0, cd: 1, vx: 0, vy: 0, dy: 0, face: -1 };
          msg = lvl.world.bossName + '!'; msgT = 1.8; shakeT = 0.4;
          api.sfx('explode');
          return;
        }
        const b = boss, A = { ax, aw, gy, sp: 1 + (3 - b.hp) * 0.35, px: player.x + player.w / 2, py: player.y + player.h / 2, rest: gy - def.h / 2 };
        b.t += dt;
        if (b.hitT > 0) b.hitT -= dt;

        // shots: fly, fall, bounce or roll; they hurt on touch
        for (let i = shots.length - 1; i >= 0; i--) {
          const q = shots[i];
          q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.y + q.r >= gy) {
            if (q.roll) { q.y = gy - q.r; q.vy = 0; }
            else if (q.bounce && q.vy > 120) { q.y = gy - q.r; q.vy = -q.vy * q.bounce; }
            else { shots.splice(i, 1); puff(q.x, gy - 2, q.k === 'fire' ? '#ff8c42' : q.k === 'rain' || q.k === 'ice' ? '#a8e8ff' : '#cfd3ff', 4, 60); continue; }
          }
          if (q.life <= 0 || q.x < ax - 30 || q.x > ax + aw + 30 || q.y < gy - 420) { shots.splice(i, 1); continue; }
          if (player.inv <= 0 && q.x + q.r > player.x && q.x - q.r < player.x + player.w && q.y + q.r > player.y && q.y - q.r < player.y + player.h) {
            shots.splice(i, 1); hurt(); break; // (a knockout clears the shots)
          }
        }
        // marks: a warning, then something happens there
        for (let i = marks.length - 1; i >= 0; i--) {
          const m = marks[i];
          m.t += dt;
          if (m.kind === 'drop' && m.t >= m.dur) { marks.splice(i, 1); m.fn(); continue; }
          if (m.kind === 'bolt') {
            if (m.t >= m.dur && !m.hit) { m.hit = true; api.sfx('explode'); shakeT = 0.25; puff(m.x, gy - 4, '#ffd23f', 14, 160); }
            if (m.hit && m.t < m.dur + 0.25 && Math.abs(A.px - m.x) < 16) { hurt(); break; }
            if (m.t > m.dur + 0.3) marks.splice(i, 1);
          }
        }
        if (!boss) return;

        if (b.state === 'enter') {
          if (def.ground) {
            b.vy += 1200 * dt; b.y += b.vy * dt;
            if (b.y >= A.rest) { b.y = A.rest; b.vy = 0; if (!b.landed) { b.landed = true; shakeT = 0.4; api.sfx('hard'); puff(b.x, gy - 4, '#cfd3ff', 14, 120); } }
          } else b.y += (gy - 196 - b.y) * Math.min(1, dt * 2);
          if (b.t > 1.6) { b.state = def.first; b.t = 0; b.cd = 0.8; }
          return;
        }
        if (b.state === 'defeat') {
          b.ang += dt * 10; b.s = Math.max(0.3, 1 - b.t * 0.35); b.y -= 60 * dt;
          if (Math.random() < dt * 20) puff(b.x + rand(-30, 30), b.y + rand(-20, 20), def.colors[0], 2, 80);
          if (b.t > 2.2) {
            b.state = 'gone'; shots = []; marks = [];
            const flag = objs.find((o) => o.k === 'flag');
            if (flag) { flag.hidden = false; puff(flag.x + 6, flag.y + 40, '#ffd23f', 24, 160); }
            msg = 'YOU WON! GRAB THE FLAG!'; msgT = 2.2;
            api.sfx('level'); api.fx.confetti(80);
          }
          return;
        }
        if (b.state === 'gone') return;
        def.ai(b, dt, A);

        const box = { x: b.x - b.w / 2, y: b.y - b.h / 2 + (b.dy || 0), w: b.w, h: b.h - (b.dy || 0) };
        const touching = (!def.solid || def.solid(b)) && player.x < box.x + box.w && player.x + player.w > box.x && player.y < box.y + box.h && player.y + player.h > box.y;
        const vul = def.vul(b);
        if (touching && vul && player.vy > 0 && player.y + player.h < box.y + 22 && b.hitT <= 0) {
          b.hp--; b.hitT = 0.9;
          player.vy = -(player.jumpV || JUMP_V) * 0.9; player.boost = true; player.inv = Math.max(player.inv, 0.7);
          api.sfx('hit'); shakeT = 0.3;
          api.fx.burst(b.x, b.y, { colors: def.colors, n: 26, speed: 210 });
          popup(b.x, b.y - b.h / 2 - 14, b.hp ? 'OUCH!' : 'NOOO!', '#ffd23f');
          shots = []; marks = [];
          if (b.hp <= 0) { b.state = 'defeat'; b.t = 0; b.dy = 0; bossBonus = lvl.w === WORLDS.length - 1 ? 1500 : 1000; api.sfx('explode'); }
          else { def.onHit(b, A); if (b.hp === 1) { msg = 'ONE MORE HIT!'; msgT = 1.2; } }
        } else if (touching && !vul) hurt();
      }

      function drawBoss(g) {
        const b = boss, def = BOSS_DEFS[b.kind], gy = groundY();
        // warnings
        marks.forEach((m) => {
          if (m.kind === 'bolt' && !m.hit) {
            if (Math.floor(m.t * 10) % 2) { g.fillStyle = 'rgba(255,210,63,0.25)'; g.fillRect(m.x - 14, m.top, 28, gy - m.top); }
            g.fillStyle = '#ffd23f'; g.fillRect(m.x - 10, gy - 4, 20, 4);
          } else if (m.kind === 'bolt') {
            g.fillStyle = '#fff6a0';
            let x = m.x, y = m.top + 20;
            while (y < gy) { const nx = m.x + rand(-10, 10), ny = Math.min(gy, y + 26); g.beginPath(); g.moveTo(x - 4, y); g.lineTo(nx - 4, ny); g.lineTo(nx + 4, ny); g.lineTo(x + 4, y); g.fill(); x = nx; y = ny; }
          } else if (m.kind === 'drop') {
            if (Math.floor(m.t * 10) % 2) { g.fillStyle = 'rgba(168,232,255,0.25)'; g.fillRect(m.x - 10, gy - 300, 20, 300); }
            g.fillStyle = '#a8e8ff'; g.fillRect(m.x - 9, gy - 4, 18, 4);
          }
        });
        // shots
        shots.forEach((q) => {
          if (q.k === 'rain') { g.fillStyle = '#7cc8ff'; g.fillRect(q.x - 2, q.y - 2, 4, 7); g.fillRect(q.x - 1, q.y - 5, 2, 3); }
          else if (q.k === 'rock') { g.fillStyle = '#8a7a6a'; g.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); g.fillStyle = '#5a4a3a'; g.fillRect(q.x - q.r, q.y + q.r - 3, q.r * 2, 3); }
          else if (q.k === 'fire') { g.fillStyle = '#ff4d1a'; fillEllipse(g, q.x, q.y, q.r + 2, q.r + 2); g.fillStyle = '#ffd23f'; fillEllipse(g, q.x, q.y, q.r - 2, q.r - 2); }
          else if (q.k === 'snow') { g.fillStyle = '#ffffff'; fillEllipse(g, q.x, q.y, q.r, q.r); g.fillStyle = '#c0d8f0'; g.fillRect(q.x - 3, q.y + 2, 6, 3); }
          else if (q.k === 'ice') { g.fillStyle = '#a8e8ff'; g.beginPath(); g.moveTo(q.x - 6, q.y - 12); g.lineTo(q.x + 6, q.y - 12); g.lineTo(q.x, q.y + 8); g.fill(); }
          else if (q.k === 'orb') { g.fillStyle = Math.floor((t || 0) * 16) % 2 ? '#4ef0ff' : '#c77dff'; fillEllipse(g, q.x, q.y, q.r + 2, q.r + 2); g.fillStyle = '#fff'; fillEllipse(g, q.x, q.y, 3, 3); }
          else if (q.k === 'wave') { g.fillStyle = '#ff4fa3'; g.beginPath(); g.arc(q.x, q.y + q.r, q.r + 2, Math.PI, 0); g.fill(); }
        });
        if (b.state === 'gone') return;
        // a shadow shows where a leaping boss will land
        if (b.state === 'hop' || b.state === 'enter') { g.fillStyle = 'rgba(0,0,0,0.3)'; fillEllipse(g, b.x, gy - 2, 30, 5); }
        g.save(); g.translate(b.x, b.y); g.rotate(b.state === 'defeat' ? b.ang : 0); g.scale(b.s, b.s);
        def.draw(g, b, b.hitT > 0 && Math.floor(b.hitT * 16) % 2);
        g.restore();
        if (def.vul(b) && b.state !== 'defeat') { // spinning stars: now's your chance!
          for (let i = 0; i < 3; i++) {
            const a = (t || 0) * 4 + i * 2.1;
            api.text(g, '*', b.x + Math.cos(a) * 30, b.y - b.h / 2 - 22 + (b.dy || 0) + Math.sin(a) * 6, 1.5, '#ffd23f', 'center');
          }
        }
      }

      function drawBossBar(g) {
        const y = VIEW_Y + VIEW_H - 26;
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(50, y, 260, 22);
        api.text(g, lvl.world.bossName, 60, y + 7, 1.5, '#cfd3ff');
        for (let i = 0; i < 3; i++) api.text(g, '@', 254 + i * 16, y + 5, 2, i < boss.hp ? BOSS_DEFS[boss.kind].colors[0] : '#2a2a48');
      }

      // ------------------------------------------------------------ story
      function drawLantern(g, x, y, s, lit) {
        lit = clamp(lit, 0, 1);
        if (lit > 0) {
          const rg = g.createRadialGradient(x, y, 4, x, y, 70 * s);
          rg.addColorStop(0, 'rgba(255,240,150,' + (0.65 * lit) + ')'); rg.addColorStop(1, 'rgba(255,240,150,0)');
          g.fillStyle = rg; g.beginPath(); g.arc(x, y, 70 * s, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#8a6a2a'; g.fillRect(x - 1 * s, y - 34 * s, 2 * s, 12 * s);
        g.fillStyle = '#c8941a'; g.fillRect(x - 12 * s, y - 24 * s, 24 * s, 6 * s); g.fillRect(x - 15 * s, y + 18 * s, 30 * s, 6 * s);
        const glass = lit <= 0 ? '#2a2a48' : 'rgb(' + Math.round(42 + 213 * lit) + ',' + Math.round(42 + 204 * lit) + ',' + Math.round(72 + 120 * lit) + ')';
        g.fillStyle = glass; g.fillRect(x - 11 * s, y - 18 * s, 22 * s, 36 * s);
        g.fillStyle = '#c8941a'; g.fillRect(x - 13 * s, y - 18 * s, 3 * s, 36 * s); g.fillRect(x + 10 * s, y - 18 * s, 3 * s, 36 * s); g.fillRect(x - 1 * s, y - 18 * s, 2 * s, 36 * s);
        // a star glows in the middle
        if (lit > 0) { g.fillStyle = '#ffffff'; g.globalAlpha = lit; g.fillRect(x - 6 * s, y - 2 * s, 12 * s, 4 * s); g.fillRect(x - 2 * s, y - 6 * s, 4 * s, 12 * s); g.globalAlpha = 1; }
      }

      function drawDrizzleSmall(g, x, y, s, sad) {
        g.save(); g.translate(x, y); g.scale(s, s);
        g.fillStyle = '#4a4e6a';
        [[-22, 4, 18], [0, -4, 24], [22, 4, 18]].forEach(([cx, cy, r]) => { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); });
        g.fillStyle = '#1a1a2a'; g.fillRect(-14, -46, 28, 22); g.fillRect(-20, -26, 40, 5);
        g.fillStyle = '#fff'; g.fillRect(-16, -6, 11, 10); g.fillRect(5, -6, 11, 10);
        g.fillStyle = '#1a1a2a'; g.fillRect(-12, -3, 4, 5); g.fillRect(9, -3, 4, 5);
        if (sad) { g.fillRect(-7, 16, 14, 3); g.fillRect(-9, 13, 3, 3); g.fillRect(6, 13, 3, 3); g.fillStyle = '#7cc8ff'; g.fillRect(-14, 6, 3, 6); }
        else { g.fillRect(-18, -10, 6, 3); g.fillRect(-13, -8, 6, 3); g.fillRect(12, -10, 6, 3); g.fillRect(7, -8, 6, 3); g.fillRect(-8, 12, 16, 3); g.fillRect(-10, 9, 3, 3); g.fillRect(7, 9, 3, 3); }
        g.restore();
      }

      const STORIES = {
        intro: [
          { text: 'HIGH ABOVE THE PEAKS FLOATS THE STAR LANTERN.', art: 'lantern' },
          { text: 'EVERY NIGHT ITS LIGHT GUIDES THE ANIMALS OF THE VALLEY SAFELY HOME.', art: 'animals' },
          { text: 'BUT GRUMPY BARON DRIZZLE HATES THE LIGHT. HE WANTS IT GLOOMY ALL THE TIME!', art: 'baron' },
          { text: 'CRASH! HE BROKE THE LANTERN, AND ITS 72 STARLIGHT GEMS SCATTERED ACROSS SIX WORLDS.', art: 'crash' },
          { text: 'NOW ONE BRAVE HERO MUST FIND THE GEMS, STOP THE BARON AND LIGHT THE SKY AGAIN!', art: 'hero' },
        ],
        ending: [
          { text: 'BARON DRIZZLE FLOATS AWAY, ALL RAINED OUT. MAYBE HE JUST NEEDED A NAP.', art: 'sadbaron' },
          { text: 'THE STARLIGHT GEMS FLY HOME TO THE LANTERN...', art: 'return' },
          { text: 'THE STAR LANTERN SHINES AGAIN! THE WHOLE VALLEY CHEERS. THANK YOU, HERO!', art: 'party' },
          { text: '', art: 'final' },
        ],
      };

      function openStory(kind) {
        const pages = STORIES[kind].slice();
        if (kind === 'ending') {
          const got = totalGems(), all = LEVEL_COUNT * 3;
          pages[pages.length - 1] = got >= all
            ? { text: 'PERFECT! YOU FOUND ALL ' + all + ' GEMS. THE LANTERN SHINES BRIGHTER THAN EVER!', art: 'perfect' }
            : { text: 'YOU FOUND ' + got + ' OF ' + all + ' GEMS. FIND THEM ALL FOR A SECRET ENDING!', art: 'final' };
        }
        story = { kind, pages, i: 0, t: 0 };
        scene = 'story'; parts = [];
        if (kind === 'ending') { api.sfx('win'); }
      }
      const SKIP_BTN = { x: W - 70, y: 10, w: 62, h: 28 };
      function storyDone() {
        if (story.kind === 'intro') { save.introSeen = true; CG.store.set('peaks.save', save); }
        if (story.kind === 'intro' && !save.hero) openPick('map');
        else { scene = 'map'; mapT = 0; mapPage = Math.floor(mapSel / PER_PAGE); }
        story = null;
      }
      function updateStory(dt) {
        story.t += dt;
        const p = input.pointer, page = story.pages[story.i];
        if (p.justDown && inR(p, SKIP_BTN)) { storyDone(); api.sfx('blip'); return; }
        if (story.t > 0.25 && (p.justDown || input.hit('Space', 'Enter'))) {
          if (story.t * 40 < page.text.length) { story.t = page.text.length / 40 + 0.3; return; } // finish the typing first
          story.i++; story.t = 0;
          api.sfx('blip');
          if (story.i >= story.pages.length) { storyDone(); return; }
          const art = story.pages[story.i].art;
          if (art === 'crash') { api.sfx('explode'); api.fx.flash('#ffffff', 0.4); api.shake(6, 0.4); }
          if (art === 'party' || art === 'perfect') { api.fx.confetti(art === 'perfect' ? 140 : 90); api.sfx('level'); }
        }
        if (input.hit('Escape', 'KeyM')) storyDone();
      }
      function wrap(text, n) {
        const out = []; let line = '';
        text.split(' ').forEach((w) => { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
        if (line) out.push(line);
        return out;
      }
      function drawStory(g, state) {
        const page = story.pages[story.i], tt = story.t, art = page.art;
        // night sky (it gets brighter in the happy ending)
        const happy = ['return', 'party', 'perfect', 'final'].includes(art);
        const grd = g.createLinearGradient(0, 0, 0, 460);
        grd.addColorStop(0, happy ? '#1a2a6a' : '#0a0a24'); grd.addColorStop(1, happy ? '#ff9fd2' : '#2a1a4a');
        g.fillStyle = grd; g.fillRect(0, 0, W, 460);
        for (let i = 0; i < 50; i++) { g.fillStyle = (i + Math.floor(tt * 3)) % 9 ? 'rgba(255,255,255,0.5)' : '#fff'; g.fillRect((i * 97) % W, (i * 53) % 300, 2, 2); }
        // mountains
        g.fillStyle = '#2a1d52'; g.beginPath(); g.moveTo(0, 460);
        [[0, 360], [70, 280], [140, 350], [200, 260], [270, 340], [330, 290], [360, 320], [360, 460]].forEach(([x, y]) => g.lineTo(x, y)); g.fill();
        g.fillStyle = '#3e9a52'; g.fillRect(0, 410, W, 50);
        g.fillStyle = '#5ee35e'; g.fillRect(0, 410, W, 4);
        const hz = hero();
        const LX = W / 2, LY = 140;
        if (art === 'lantern') {
          // light rays turning slowly
          g.save(); g.translate(LX, LY); g.rotate(tt * 0.3); g.fillStyle = 'rgba(255,240,150,0.12)';
          for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -200); g.lineTo(14, -200); g.fill(); }
          g.restore();
          drawLantern(g, LX, LY, 2, 1);
        } else if (art === 'animals') {
          drawLantern(g, LX, LY, 1.6, 1);
          HEROES.forEach((h, i) => {
            const x = 16 + i * 42, hop = Math.abs(Math.sin(tt * 4 + i)) * 6;
            g.drawImage(api.sprite(heroFrame(h, Math.floor(tt * 8 + i) % 2 ? 'run1' : 'run2'), h.pal, 2), x, 386 - hop);
          });
        } else if (art === 'baron') {
          drawLantern(g, LX - 40, LY, 1.6, 1);
          const bx = W + 60 - Math.min(1, tt / 1.5) * 150;
          drawDrizzleSmall(g, bx, LY + 10, 1.4, false);
          g.fillStyle = '#7cc8ff';
          for (let i = 0; i < 10; i++) g.fillRect(bx - 30 + (i * 7) % 60, LY + 50 + ((tt * 200 + i * 37) % 200), 2, 6);
        } else if (art === 'crash') {
          drawLantern(g, LX, LY, 1.6, 0);
          // gems fly out in every direction
          for (let i = 0; i < 24; i++) {
            const a = i / 24 * Math.PI * 2, d = Math.min(1, tt / 1.2) * (120 + (i % 3) * 40);
            const x = LX + Math.cos(a) * d, y = LY + Math.sin(a) * d * 0.8 + tt * tt * 40;
            g.fillStyle = '#4ef0ff'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill();
          }
          drawDrizzleSmall(g, W - 70, LY - 30, 1.1, false);
          if (tt < 0.3) { g.fillStyle = 'rgba(255,255,255,' + (1 - tt / 0.3) + ')'; g.fillRect(0, 0, W, 460); }
        } else if (art === 'hero') {
          drawLantern(g, LX, LY - 20, 1.2, 0);
          g.drawImage(api.sprite(heroFrame(hz, Math.floor(tt * 6) % 2 ? 'run1' : 'idle'), hz.pal, 5), LX - 30, 410 - 60 - Math.abs(Math.sin(tt * 4)) * 10);
          for (let i = 0; i < 6; i++) { const a = tt * 1.5 + i; g.fillStyle = '#4ef0ff'; g.fillRect(LX + Math.cos(a) * 90 - 3, 300 + Math.sin(a) * 30, 6, 6); }
        } else if (art === 'sadbaron') {
          drawDrizzleSmall(g, LX + tt * 30, LY + 40 - tt * 12, 1, true);
          g.drawImage(api.sprite(heroFrame(hz, 'idle'), hz.pal, 4), 60, 410 - 48);
        } else if (art === 'return') {
          const k = Math.min(1, tt / 2.5);
          for (let i = 0; i < 24; i++) {
            const a = i / 24 * Math.PI * 2, d = (1 - k) * (150 + (i % 3) * 30);
            const x = LX + Math.cos(a) * d, y = LY + Math.sin(a) * d * 0.8;
            g.fillStyle = '#4ef0ff'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill();
          }
          drawLantern(g, LX, LY, 1.8, k);
        } else {
          // party / perfect / final: the lantern shines, everyone jumps for joy
          const perfect = art === 'perfect';
          if (perfect) { // rainbow
            ['#ff4d6d', '#ff8c42', '#ffd23f', '#5ee35e', '#4ecbff', '#a77bff'].forEach((c, i) => {
              g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.arc(LX, 420, 230 - i * 8, Math.PI, 0); g.stroke();
            });
          }
          g.save(); g.translate(LX, LY); g.rotate(tt * 0.4); g.fillStyle = perfect ? 'rgba(255,215,80,0.22)' : 'rgba(255,240,150,0.14)';
          for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-16, -240); g.lineTo(16, -240); g.fill(); }
          g.restore();
          drawLantern(g, LX, LY, 2, 1);
          HEROES.forEach((h, i) => {
            const x = 16 + i * 42, hop = Math.abs(Math.sin(tt * 5 + i * 0.8)) * 22;
            g.drawImage(api.sprite(heroFrame(h, hop > 6 ? 'jump' : 'idle'), h.pal, 2), x, 386 - hop);
          });
          if (perfect) api.text(g, 'PERFECT!', W / 2, 250, 4, '#ffd23f', 'center');
        }
        // story text box with typewriter text
        g.fillStyle = '#0b0b18'; g.fillRect(0, 460, W, 180);
        g.fillStyle = '#ffd23f'; g.fillRect(0, 460, W, 3);
        const shown = page.text.slice(0, Math.floor(tt * 40));
        wrap(shown, 26).forEach((l, i) => api.text(g, l, 16, 482 + i * 24, 2, '#fff'));
        if (tt * 40 >= page.text.length && Math.floor(tt * 2) % 2) api.text(g, api.isTouch ? 'TAP' : 'SPACE', W - 16, 612, 1.5, '#ffd23f', 'right');
        // page dots
        story.pages.forEach((_, i) => { g.fillStyle = i === story.i ? '#ffd23f' : '#3a3a58'; g.fillRect(16 + i * 14, 616, 8, 8); });
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(SKIP_BTN.x, SKIP_BTN.y, SKIP_BTN.w, SKIP_BTN.h);
        api.text(g, 'SKIP', SKIP_BTN.x + SKIP_BTN.w / 2, SKIP_BTN.y + 9, 1.5, '#cfd3ff', 'center');
      }

      // ------------------------------------------------------------ hero select
      const pickCard = (i) => ({ x: 10 + (i % 2) * 174, y: 64 + Math.floor(i / 2) * 116, w: 166, h: 108 });
      const PICK_GO = { x: 50, y: 546, w: 260, h: 50 };
      function updatePick(dt) {
        mapT += dt;
        const p = input.pointer;
        const choose = (i) => { if (i !== pickSel) { pickSel = i; api.tone({ f: 520 + i * 40, f2: 900 + i * 40, d: 0.1, v: 0.25, type: 'square' }); } };
        if (input.hit('ArrowRight', 'KeyD')) choose((pickSel + 1) % HEROES.length);
        if (input.hit('ArrowLeft', 'KeyA')) choose((pickSel + HEROES.length - 1) % HEROES.length);
        if (input.hit('ArrowDown', 'KeyS')) choose((pickSel + 2) % HEROES.length);
        if (input.hit('ArrowUp', 'KeyW')) choose((pickSel + HEROES.length - 2) % HEROES.length);
        let go = input.hit('Space', 'Enter');
        if (p.justDown) {
          HEROES.forEach((h, i) => { if (inR(p, pickCard(i))) { if (i === pickSel && mapT > 0.3) go = true; choose(i); } });
          if (inR(p, PICK_GO)) go = true;
        }
        if (go) {
          save.hero = HEROES[pickSel].id;
          CG.store.set('peaks.save', save);
          api.sfx('power');
          const c = pickCard(pickSel);
          api.fx.burst(c.x + 40, c.y + 50, { colors: ['#ffd23f', '#fff', '#ff8c42'], n: 24, speed: 180 });
          scene = 'map'; mapT = 0;
        }
      }
      function drawPick(g) {
        const T = api.text;
        const grd = g.createLinearGradient(0, 0, 0, H);
        grd.addColorStop(0, '#1a2a6a'); grd.addColorStop(1, '#3a1a4a');
        g.fillStyle = grd; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect((i * 83) % W, (i * 137 + mapT * 12) % H, 2, 2); }
        T(g, 'CHOOSE YOUR HERO', W / 2, 24, 3, '#ffd23f', 'center');
        HEROES.forEach((h, i) => {
          const c = pickCard(i), sel = i === pickSel;
          g.fillStyle = sel ? 'rgba(255,210,63,0.25)' : 'rgba(0,0,0,0.35)'; g.fillRect(c.x, c.y, c.w, c.h);
          g.fillStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.15)';
          g.fillRect(c.x, c.y, c.w, 3); g.fillRect(c.x, c.y + c.h - 3, c.w, 3); g.fillRect(c.x, c.y, 3, c.h); g.fillRect(c.x + c.w - 3, c.y, 3, c.h);
          // the chosen hero runs on the spot and hops
          const frame = sel ? (Math.floor(mapT * 10) % 2 ? 'run1' : 'run2') : 'idle';
          const hop = sel ? Math.abs(Math.sin(mapT * 5)) * 8 : 0;
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(c.x + 14, c.y + 82, 44, 5);
          g.drawImage(api.sprite(heroFrame(h, frame), h.pal, 3), c.x + 18, c.y + 46 - hop);
          T(g, h.name, c.x + 108, c.y + 14, 2, sel ? '#ffd23f' : '#fff', 'center');
          T(g, 'THE ' + h.animal, c.x + 108, c.y + 34, 1, '#9a9ec8', 'center');
          h.perk.forEach((l, k) => T(g, l, c.x + 108, c.y + 56 + k * 14, 1, sel ? '#5ee35e' : '#cfd3ff', 'center'));
        });
        g.fillStyle = '#5ee35e'; g.fillRect(PICK_GO.x, PICK_GO.y, PICK_GO.w, PICK_GO.h);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(PICK_GO.x, PICK_GO.y + PICK_GO.h - 5, PICK_GO.w, 5);
        T(g, 'GO WITH ' + HEROES[pickSel].name + '!', W / 2, PICK_GO.y + 17, 2, '#000', 'center');
        T(g, api.isTouch ? 'TAP A HERO, THEN GO' : 'ARROWS TO CHOOSE, SPACE TO GO', W / 2, 610, 1.5, '#9a9ec8', 'center');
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
        } else if (world.stars) {
          // twinkling stars and the home planet hanging in space
          for (let i = 0; i < 60; i++) {
            const x = ((i * 89 - scroll * 0.05) % 400 + 400) % 400 - 20, y = VIEW_Y + (i * 47) % 330;
            g.fillStyle = (i + Math.floor((t || 0) * 2)) % 7 ? 'rgba(255,255,255,0.6)' : '#fff';
            g.fillRect(x, y, i % 3 ? 2 : 3, i % 3 ? 2 : 3);
          }
          const px = 270 - scroll * 0.02, py = VIEW_Y + 90;
          g.fillStyle = '#2a6aff'; g.beginPath(); g.arc(px, py, 36, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#3ccf5a'; g.fillRect(px - 20, py - 14, 18, 12); g.fillRect(px + 4, py + 4, 20, 14); g.fillRect(px - 10, py + 14, 10, 8);
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(px - 26, py - 2, 14, 4); g.fillRect(px + 8, py - 20, 16, 4);
          g.fillStyle = 'rgba(0,0,30,0.35)'; g.beginPath(); g.arc(px + 12, py + 6, 34, 0, Math.PI * 2); g.fill();
        } else {
          // sun / glow and drifting clouds
          g.fillStyle = world.sun;
          g.beginPath(); g.arc(290 - scroll * 0.02, VIEW_Y + 70, 34, 0, Math.PI * 2); g.fill();
          for (let i = 0; i < (world.snow ? 4 : 5); i++) {
            const x = ((i * 140 - scroll * 0.15 + (t || 0) * 6) % 560 + 560) % 560 - 100, y = VIEW_Y + 40 + i * 37 % 120;
            g.fillStyle = world.cloud;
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
        } else if (ch === 'I') {
          const above = tileAt(c, r - 1);
          g.fillStyle = '#a8e8ff'; g.fillRect(x, y, T, T);
          g.fillStyle = '#7cc8f0'; g.fillRect(x, y + T - 5, T, 5);
          g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x + 4, y + 6, 8, 3); g.fillRect(x + 4, y + 9, 3, 4);
          if (!isSolid(above)) { g.fillStyle = '#ffffff'; g.fillRect(x, y, T, 4); g.fillRect(x + (c * 7) % 16, y + 4, 5, 3); }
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
          if (o.hidden || o.x + o.w < cx - 40 || o.x > cx + VW + 40) return;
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
            const spr = api.sprite(SLIME, slimePal(lvl.world.slime), 2);
            g.save(); g.translate(o.x + o.w / 2, o.y + o.h);
            if (o.flip) g.scale(1, -1);
            g.scale(o.vx > 0 ? -1 / sq : 1 / sq, sq);
            g.drawImage(spr, -12, -16); g.restore();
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
          const hz = hero();
          const spr = api.sprite(heroFrame(hz, frame), hurtT > 0 ? whiteOut(hz.pal) : hz.pal, 2);
          const sy = 1 - player.squash, sxs = 1 + player.squash;
          g.save();
          g.translate(player.x + player.w / 2, player.y + player.h);
          g.scale(player.face * sxs, sy);
          g.drawImage(spr, -12, -24);
          g.restore();
        }

        if (boss) drawBoss(g);

        // particles (world space)
        parts.forEach((q) => {
          g.globalAlpha = Math.min(1, q.t * 2);
          if (q.text) api.text(g, q.text, q.x, q.y, 1.5, q.c, 'center');
          else { g.fillStyle = q.c; g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); }
        });
        g.globalAlpha = 1;
        g.restore();
        if (wd.snow) {
          g.fillStyle = 'rgba(255,255,255,0.85)';
          flakes.forEach((f) => g.fillRect(f.x, VIEW_Y + f.y, f.z, f.z));
        }
      }

      function drawHud(g) {
        g.fillStyle = '#07070d'; g.fillRect(0, 0, W, VIEW_Y);
        for (let i = 0; i < maxHearts; i++) api.text(g, '@', 8 + i * 16, 12, 2, i < hearts ? '#ff4d6d' : '#3a2a3a');
        g.fillStyle = '#ffd23f'; g.fillRect(110, 12, 10, 14);
        api.text(g, '× ' + coins, 126, 12, 2, '#fff');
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
          else { btn(BTN_NEXT, 'SEE THE ENDING!', '#ffd23f', true); btn(BTN_TOMAP, 'MAP', '#7b8cff', false); }
        }
      }

      function drawMap(g) {
        // the sky changes as the worlds get wilder
        const grd = g.createLinearGradient(0, 0, 0, H);
        if (mapPage === 0) { grd.addColorStop(0, '#5fb4ff'); grd.addColorStop(0.45, '#2a1a4a'); grd.addColorStop(1, '#8a2a1a'); }
        else { grd.addColorStop(0, '#9ad4ff'); grd.addColorStop(0.45, '#ff9fd2'); grd.addColorStop(1, '#0a0a2a'); }
        g.fillStyle = grd; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 4; i++) {
          const x = ((i * 120 + mapT * 10) % 480) - 60;
          g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x, 60 + i * 13, 50, 10); g.fillRect(x + 10, 53 + i * 13, 26, 8);
        }
        api.text(g, 'PIXEL PEAKS', W / 2, 22, 4, '#fff', 'center');
        api.text(g, 'PIXEL PEAKS', W / 2, 20, 4, '#ff8c42', 'center');
        // the Star Lantern lights up as you bring gems home
        const got = totalGems();
        drawLantern(g, W - 30, 62, 0.8, got / (LEVEL_COUNT * 3));
        api.text(g, got + '/' + LEVEL_COUNT * 3, W - 30, 92, 1, '#fff6c0', 'center');
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(STORY_BTN.x, STORY_BTN.y, STORY_BTN.w, STORY_BTN.h);
        api.text(g, 'STORY', STORY_BTN.x + STORY_BTN.w / 2, STORY_BTN.y + 8, 1.5, '#fff', 'center');
        const first = mapPage * PER_PAGE, lastN = Math.min(LEVEL_COUNT, first + PER_PAGE);
        for (let w = mapPage * 3; w < Math.min(WORLDS.length, mapPage * 3 + 3); w++) {
          const y = 112 + (w % 3) * 136;
          api.text(g, (w + 1) + '  ' + WORLDS[w].name, W / 2 + 1, y + 1, 2, 'rgba(0,0,0,0.5)', 'center');
          api.text(g, (w + 1) + '  ' + WORLDS[w].name, W / 2, y, 2, '#fff', 'center');
        }
        // dotted path
        for (let n = first; n + 1 < lastN; n++) {
          const a = node(n), b = node(n + 1);
          const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
          for (let i = 1; i < steps; i++) {
            g.fillStyle = save.cleared[n] ? '#ffd23f' : 'rgba(255,255,255,0.3)';
            g.fillRect(a.x + (b.x - a.x) * i / steps - 2, a.y + (b.y - a.y) * i / steps - 2, 4, 4);
          }
        }
        for (let n = first; n < lastN; n++) {
          const q = node(n), open = unlocked(n), done = !!save.cleared[n], sel = n === mapSel;
          const r = sel ? 24 + Math.sin(mapT * 5) * 2 : 22;
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(q.x + 2, q.y + 3, r, 0, Math.PI * 2); g.fill();
          if (n % LEVELS_PER_WORLD === LEVELS_PER_WORLD - 1) { // boss level: red ring
            g.fillStyle = open ? '#ff4d6d' : '#5a2a3a'; g.beginPath(); g.arc(q.x, q.y, r + 4, 0, Math.PI * 2); g.fill();
          }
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
            // your hero waits on the selected level, bobbing
            const bob = Math.abs(Math.sin(mapT * 6)) * 5, h = hero();
            g.drawImage(api.sprite(heroFrame(h, 'idle'), h.pal, 2), q.x - 12, q.y - r - 26 - bob);
          }
        }
        // page arrows and the hero button
        const btn = (r, on) => {
          g.fillStyle = on ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.15)'; g.fillRect(r.x, r.y, r.w, r.h);
          g.fillStyle = on ? '#fff' : 'rgba(255,255,255,0.2)';
          g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2); g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h);
        };
        btn(PG_L, mapPage > 0); api.text(g, '{', PG_L.x + PG_L.w / 2, PG_L.y + 10, 3, mapPage > 0 ? '#fff' : 'rgba(255,255,255,0.2)', 'center');
        btn(PG_R, mapPage + 1 < PAGES); api.text(g, '}', PG_R.x + PG_R.w / 2, PG_R.y + 10, 3, mapPage + 1 < PAGES ? '#fff' : 'rgba(255,255,255,0.2)', 'center');
        const h = hero();
        btn(HERO_BTN, true);
        g.drawImage(api.sprite(heroFrame(h, 'idle'), h.pal, 3), HERO_BTN.x + 8, HERO_BTN.y + 6 - Math.abs(Math.sin(mapT * 3)) * 3);
        api.text(g, h.name, HERO_BTN.x + 108, HERO_BTN.y + 12, 2, '#ffd23f', 'center');
        api.text(g, 'CHANGE HERO', HERO_BTN.x + 108, HERO_BTN.y + 34, 1, '#fff', 'center');
        const best = save.best[mapSel];
        api.text(g, (api.isTouch ? 'TAP A LEVEL TO PLAY' : 'ARROWS + SPACE, C = HERO') + '   PAGE ' + (mapPage + 1) + '/' + PAGES, W / 2, 606, 1.5, '#fff', 'center');
        if (best) api.text(g, 'BEST ' + best, W / 2, 626, 1.5, '#ffd23f', 'center');
        parts.forEach((q) => { g.fillStyle = q.c; g.fillRect(q.x, q.y, 3, 3); });
      }

      function draw(g, state) {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        if (scene === 'map') { drawMap(g); return; }
        if (scene === 'pick') { drawPick(g); return; }
        if (scene === 'story') { drawStory(g, state); return; }
        drawWorld(g);
        drawHud(g);
        drawControls(g);
        if (introT > 0 && state === 'playing') {
          const a = Math.min(1, introT * 2);
          g.globalAlpha = a;
          g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 200, W, 112);
          api.text(g, 'WORLD ' + (lvl.w + 1) + '-' + (lvl.k + 1), W / 2, 214, 3, '#fff', 'center');
          api.text(g, lvl.world.name, W / 2, 252, 2, lvl.world.top, 'center');
          const cap = lvl.arenaCol >= 0 ? 'BOSS AHEAD: ' + lvl.world.bossName + '!' : WORLD_STORY[lvl.w];
          api.text(g, cap, W / 2, 282, cap.length > 34 ? 1 : 1.5, '#ffd23f', 'center');
          g.globalAlpha = 1;
        }
        if (boss && boss.state !== 'gone') drawBossBar(g);
        if (msgT > 0) api.text(g, msg, W / 2, 260, msg.length > 12 ? 2 : 4, msg.length > 12 ? '#ffd23f' : '#ff4d6d', 'center');
        if (clear) drawClear(g);
      }

      return {
        reset, update, draw,
        peek: () => ({ scene, player, lvl, tiles, objs, coins, gemsGot, hearts, deaths, clear, startLevel, cam, boss, story }),
      };
    },
  });

  // exported for the level checker (tools/check-levels.js)
  CG.peaks = { buildLevel, stepPlayer, LEVEL_COUNT, T, ROWS, isSolid, HEROES };
})();
