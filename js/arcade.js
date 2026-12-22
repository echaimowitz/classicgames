/* The arcade shell: menu, game loop, pause / game-over screens, scaling.
   Games plug in with CG.register({...}); see js/games/_template.js. */
(function () {
  'use strict';
  const W = 360, H = 640;          // every game uses this virtual screen
  const STEP = 1 / 120;            // fixed physics step (smooth + stable)
  const font = CG.font, input = CG.input, audio = CG.audio, store = CG.store;

  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const games = [];
  CG.register = (def) => games.push(def);

  // Menu sections, in order.
  const CATEGORIES = [
    ['adventure', 'ADVENTURE'],
    ['arcade', 'ARCADE GAMES'],
    ['puzzle', 'MATH PUZZLES'],
    ['board', 'BOARD GAMES'],
  ];
  const catOf = (def) => def.category || 'arcade';

  /** Difficulty levels for arcade games. Games read api.mode() and api.diff(). */
  CG.DIFFICULTY = [
    { id: 'easy', label: 'EASY', sub: 'RELAXED: MORE LIVES, SLOWER' },
    { id: 'normal', label: 'NORMAL', sub: 'THE CLASSIC CHALLENGE' },
    { id: 'hard', label: 'HARD', sub: 'FAST AND FIERCE' },
  ];
  /** Pick a value by difficulty: diff(easy, normal, hard). */
  const diffPick = (e, n, h) => (mode === 'easy' ? e : mode === 'hard' ? h : n);

  // High scores: arcade games with difficulty levels keep one best per level.
  // (Scores from before levels existed count as NORMAL.)
  const scored = (def) => def.modes && catOf(def) !== 'board';
  function bestFor(def, m) {
    if (!scored(def) || !m) return store.best(def.id);
    return Math.max(store.get('best.' + def.id + '.' + m, 0), m === 'normal' ? store.best(def.id) : 0);
  }
  function setBestFor(def, m, v) {
    if (!scored(def) || !m) store.setBest(def.id, v);
    else store.set('best.' + def.id + '.' + m, v);
  }

  // ---- effects: particles, score popups, confetti, flashes ----------------
  const fx = (() => {
    let parts = [], pops = [], flashT = 0, flashC = '#fff', flashMax = 0.2;
    const COLORS = ['#4ef0ff', '#ff4fd8', '#ffd23f', '#5ee35e', '#ff8c42', '#a77bff'];
    return {
      /** Explosion of particles. opts: {color|colors, n, speed, life, size, gravity} */
      burst(x, y, o) {
        o = o || {};
        const n = o.n || 14, sp = o.speed || 160;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = sp * (0.35 + Math.random() * 0.65);
          const life = (o.life || 0.6) * (0.6 + Math.random() * 0.6);
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.gravity === undefined ? 300 : o.gravity,
            t: life, max: life, s: o.size || 3, c: o.colors ? o.colors[i % o.colors.length] : o.color || '#fff', spin: 0 });
        }
      },
      /** Floating text that drifts up and fades: "+100", "NICE!" */
      popup(x, y, text, color, size) { pops.push({ x, y, text: String(text), c: color || '#ffd23f', s: size || 2, t: 0.9 }); },
      /** Celebration: confetti falling from the top of the screen. */
      confetti(n) {
        for (let i = 0; i < (n || 80); i++) {
          parts.push({ x: Math.random() * W, y: -10 - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 90, g: 40,
            t: 3.2, max: 3.2, s: 3 + Math.random() * 3, c: COLORS[i % COLORS.length], spin: Math.random() * 6, confetti: true });
        }
      },
      flash(color, dur) { flashC = color || '#fff'; flashT = flashMax = dur || 0.18; },
      clear() { parts = []; pops = []; flashT = 0; },
      update(dt) {
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
          if (p.confetti) p.vx += Math.sin(p.t * 5 + p.spin) * 40 * dt;
          if (p.t <= 0 || p.y > H + 20) parts.splice(i, 1);
        }
        for (let i = pops.length - 1; i >= 0; i--) { pops[i].t -= dt; pops[i].y -= 40 * dt; if (pops[i].t <= 0) pops.splice(i, 1); }
        if (flashT > 0) flashT -= dt;
      },
      draw(g) {
        parts.forEach((p) => {
          g.globalAlpha = Math.min(1, p.t / p.max * 1.5);
          g.fillStyle = p.c;
          if (p.confetti) { const w = Math.abs(Math.cos(p.t * 6 + p.spin)) * p.s + 1; g.fillRect(p.x - w / 2, p.y - p.s / 2, w, p.s); }
          else g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        });
        g.globalAlpha = 1;
        pops.forEach((p) => {
          g.globalAlpha = Math.min(1, p.t * 2.5);
          const pop = p.t > 0.75 ? 1 + (p.t - 0.75) * 2 : 1;   // a little "pop" as it appears
          font.draw(g, p.text, p.x, p.y, p.s * pop, p.c, 'center');
        });
        g.globalAlpha = 1;
        if (flashT > 0) { g.globalAlpha = Math.max(0, flashT / flashMax) * 0.5; g.fillStyle = flashC; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      },
    };
  })();
  CG.fx = fx;

  // ---- helpers handed to every game -------------------------------------
  const util = {
    rand: (a, b) => a + Math.random() * (b - a),
    randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  };

  /** Turn an array of strings ('#' = pixel) into a cached sprite canvas. */
  const spriteCache = new Map();
  function sprite(rows, color, px) {
    px = px || 1;
    const multi = typeof color === 'object';   // {char: color} palette for multi-colour art
    const key = rows.join('|') + (multi ? JSON.stringify(color) : color) + px;
    let c = spriteCache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = rows[0].length * px;
    c.height = rows.length * px;
    const g = c.getContext('2d');
    if (!multi) g.fillStyle = color;
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        if (multi) { if (!color[ch]) continue; g.fillStyle = color[ch]; }
        g.fillRect(x * px, y * px, px, px);
      }
    });
    spriteCache.set(key, c);
    return c;
  }

  // ---- DOM ---------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  let menuEl, playEl, canvas, g, wrap, stage, pauseBtn;

  // ---- runtime state -----------------------------------------------------
  let current = null, inst = null, state = 'menu';
  let raf = 0, last = 0, acc = 0, overAt = 0, lastScore = 0, newBest = false, overTitle = 'GAME OVER', overColor = '#ff4d6d';
  let shakeT = 0, shakeAmt = 0;
  let mode = null, modeSel = 0;            // for games that offer modes (board games, difficulty)
  let overHot = null, wipeT = 0;          // game-over button hover, start-of-play iris wipe

  function makeApi(def) {
    return Object.assign({
      W, H, input, isTouch,
      sfx: audio.play,
      tone: audio.tone,
      text: font.draw,
      textWidth: font.width,
      sprite,
      best: () => bestFor(def, mode),
      mode: () => mode,
      /** diff(easy, normal, hard): pick a value for the current difficulty. */
      diff: diffPick,
      fx,
      /** Return to the mode-picker screen (board games' "change mode" button). */
      chooseMode() { state = 'ready'; updatePauseBtn(); },
      shake(amount, time) { shakeAmt = Math.max(shakeAmt, amount); shakeT = Math.max(shakeT, time || 0.3); },
      /** End the run. opts.title / opts.color replace "GAME OVER" (e.g. a solved puzzle). */
      gameOver(score, opts) {
        if (state !== 'playing') return;
        overTitle = (opts && opts.title) || 'GAME OVER';
        overColor = (opts && opts.color) || '#ff4d6d';
        if (opts && opts.win && !(score > bestFor(def, mode))) fx.confetti(60);
        lastScore = Math.floor(score || 0);
        newBest = lastScore > 0 && lastScore > bestFor(def, mode);
        if (newBest) { setBestFor(def, mode, lastScore); fx.confetti(90); }
        state = 'over';
        overAt = performance.now();
        overHot = null;
        audio.play(newBest ? 'win' : 'over');
        updatePauseBtn();
      },
    }, util);
  }

  // ---- screens -------------------------------------------------------------
  function buildMenu() {
    const logo = $('logo');
    logo.innerHTML = '';
    const big = window.innerWidth < 420 ? 4 : 5;
    logo.appendChild(font.label('CLASSIC', big, '#4ef0ff'));
    logo.appendChild(font.label('ARCADE', big, '#ff4fd8'));

    const grid = $('cart-grid');
    grid.innerHTML = '';
    let section = null;
    const order = (def) => CATEGORIES.findIndex((c) => c[0] === catOf(def));
    let idx = 0;
    games.slice().sort((a, b) => order(a) - order(b)).forEach((def) => {
      const cat = (CATEGORIES.find((c) => c[0] === catOf(def)) || CATEGORIES[1])[1];
      if (cat !== section) {
        section = cat;
        const h = document.createElement('h2');
        h.className = 'section-title';
        h.textContent = cat;
        grid.appendChild(h);
      }
      const card = document.createElement('button');
      card.className = 'cart';
      card.style.setProperty('--c', def.color);
      card.style.setProperty('--i', idx++);
      card.setAttribute('aria-label', 'Play ' + def.title);

      const art = document.createElement('canvas');
      art.className = 'cart-art';
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      art.width = 160 * dpr; art.height = 120 * dpr;
      const ag = art.getContext('2d');
      ag.scale(dpr, dpr);
      ag.imageSmoothingEnabled = false;
      ag.fillStyle = '#05050b';
      ag.fillRect(0, 0, 160, 120);
      try { def.icon && def.icon(ag, 160, 120, Object.assign({ sprite, text: font.draw }, util)); } catch (e) { console.error(e); }
      card.appendChild(art);

      const t = document.createElement('div');
      t.className = 'cart-title';
      t.appendChild(font.label(def.title, 2, def.color));
      card.appendChild(t);

      const d = document.createElement('p');
      d.className = 'cart-desc';
      d.textContent = def.tagline;
      card.appendChild(d);

      const b = document.createElement('div');
      b.className = 'cart-best';
      if (def.cardStat) b.textContent = def.cardStat() || 'NEW!';
      else {
        const best = scored(def) ? Math.max(...def.modes.map((m) => bestFor(def, m.id))) : store.best(def.id);
        b.textContent = best ? 'BEST ' + best : 'NEW!';
      }
      card.appendChild(b);

      card.addEventListener('click', () => { location.hash = '#/' + def.id; });
      grid.appendChild(card);
    });

    const soon = document.createElement('div');
    soon.className = 'cart soon';
    soon.innerHTML = '<div class="soon-inner">MORE<br>GAMES<br>COMING<br>SOON</div>';
    grid.appendChild(soon);
  }

  function showMenu() {
    stopLoop();
    state = 'menu';
    current = inst = null;
    input.setEnabled(false);
    playEl.hidden = true;
    menuEl.hidden = false;
    document.body.classList.remove('playing');
    buildMenu();
  }

  function launch(def) {
    current = def;
    inst = def.create(makeApi(def));
    mode = null;
    if (def.modes) {
      const saved = store.get('mode.' + def.id, def.modes[0].id);
      modeSel = Math.max(0, def.modes.findIndex((m) => m.id === saved));
    }
    fx.clear();
    inst.reset();
    state = 'ready';
    menuEl.hidden = true;
    playEl.hidden = false;
    document.body.classList.add('playing');
    $('play-title').innerHTML = '';
    $('play-title').appendChild(font.label(def.title, 2, def.color));
    input.setEnabled(true);
    resize();
    updatePauseBtn();
    startLoop();
  }

  function route() {
    const id = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
    const def = id && games.find((x) => x.id === id);
    if (def) launch(def); else showMenu();
  }

  // ---- loop ----------------------------------------------------------------
  function startLoop() {
    stopLoop();
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function setPaused(p) {
    if (p && state === 'playing') state = 'paused';
    else if (!p && state === 'paused') { state = 'playing'; last = performance.now(); acc = 0; }
    updatePauseBtn();
  }
  function updatePauseBtn() {
    if (!pauseBtn) return;
    pauseBtn.classList.toggle('is-paused', state === 'paused');
    pauseBtn.disabled = !(state === 'playing' || state === 'paused');
    pauseBtn.setAttribute('aria-label', state === 'paused' ? 'Resume' : 'Pause');
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.hit('KeyP', 'Escape')) {
      if (state === 'playing') setPaused(true);
      else if (state === 'paused') setPaused(false);
      input.endFrame();
    }

    if (state === 'playing') {
      acc += dt;
      let steps = 0;
      while (acc >= STEP && state === 'playing') {
        inst.update(STEP);
        acc -= STEP;
        if (steps++ === 0) input.endFrame(); // one-shot inputs are seen once
      }
      if (shakeT > 0) shakeT -= dt;
    } else {
      if (state === 'ready' && current.modes) readyModes();
      else if (state === 'ready' && input.action()) { state = 'playing'; wipeT = 0.4; audio.play('start'); updatePauseBtn(); }
      else if (state === 'paused' && input.action()) setPaused(false);
      else if (state === 'over') overInput(now);
      input.endFrame();
    }
    if (state !== 'paused') fx.update(dt);
    if (wipeT > 0) wipeT -= dt;
    draw(now);
  }

  function draw(now) {
    g.save();
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    if (shakeT > 0 && state === 'playing') {
      const a = shakeAmt * Math.min(1, shakeT / 0.3);
      g.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a);
    } else shakeAmt = 0;
    inst.draw(g, state);
    if (state !== 'over') fx.draw(g);
    g.restore();
    drawOverlay(now);
    if (state === 'over') fx.draw(g); // confetti over the game-over screen
    if (wipeT > 0) {
      // iris opening from the centre as play starts
      const r = (1 - wipeT / 0.4) * 420;
      g.save();
      g.fillStyle = '#000';
      g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, Math.max(1, r), 0, Math.PI * 2, true); g.fill('evenodd');
      g.restore();
    }
  }

  // ---- mode picker ---------------------------------------------------------
  const modeStep = () => (current && current.modes.length > 4 ? 54 : 62);
  const modeRect = (i) => ({ x: 40, y: (current && current.modes.length > 4 ? 214 : 236) + i * modeStep(), w: W - 80, h: modeStep() - 12 });
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  function startMode(i) {
    modeSel = i;
    mode = current.modes[i].id;
    store.set('mode.' + current.id, mode);
    fx.clear();
    inst.reset(mode);
    state = 'playing';
    wipeT = 0.4;
    audio.play('start');
    updatePauseBtn();
  }

  function readyModes() {
    const n = current.modes.length;
    if (input.hit('ArrowUp', 'KeyW')) { modeSel = (modeSel + n - 1) % n; audio.play('blip'); }
    if (input.hit('ArrowDown', 'KeyS')) { modeSel = (modeSel + 1) % n; audio.play('blip'); }
    const p = input.pointer;
    if (p.moved && p.type === 'mouse') {
      for (let i = 0; i < n; i++) if (inRect(p, modeRect(i))) modeSel = i;
    }
    if (p.justDown) {
      for (let i = 0; i < n; i++) if (inRect(p, modeRect(i))) { startMode(i); return; }
    }
    if (input.hit('Space', 'Enter')) startMode(modeSel);
  }

  function drawModes(now) {
    const T = font.draw, cx = W / 2;
    const size = font.width(current.title, 4) > W - 24 ? 3 : 4;
    T(g, current.title, cx, 110, size, current.color, 'center');
    const many = current.modes.length > 4;
    T(g, current.modesTitle || (scored(current) ? 'CHOOSE A LEVEL' : 'CHOOSE A MODE'), cx, many ? 172 : 186, 2, '#cfd3ff', 'center');
    current.modes.forEach((m, i) => {
      const r = modeRect(i), hot = i === modeSel;
      g.fillStyle = hot ? current.color : '#151528';
      g.fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle = hot ? '#000' : '#2a2a48';
      if (!hot) { g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2); g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h); }
      const sub = scored(current) && bestFor(current, m.id) ? 'BEST ' + bestFor(current, m.id) : m.sub;
      const tight = r.h < 46;
      T(g, m.label, cx, r.y + (sub ? (tight ? 7 : 10) : (r.h - 14) / 2), 2, hot ? '#000' : '#fff', 'center');
      if (sub) T(g, sub, cx, r.y + (tight ? 26 : 30), 1.5, hot ? '#000' : scored(current) && bestFor(current, m.id) ? '#ffd23f' : '#7d81a8', 'center');
    });
    const tip = (isTouch ? current.controls.touch : current.controls.keys) || [];
    const ty = modeRect(current.modes.length - 1).y + modeRect(0).h + 18;
    tip.forEach((l, i) => T(g, l, cx, ty + i * 22, 2, '#7d81a8', 'center'));
  }

  function blink(now, rate) { return Math.floor(now / (rate || 500)) % 2 === 0; }

  // Game over: games with levels get PLAY AGAIN + LEVEL buttons; others: tap anywhere
  const OVER_AGAIN = { x: 40, y: 410, w: W - 80, h: 50 };
  const OVER_LEVEL = { x: 40, y: 472, w: W - 80, h: 44 };
  function playAgain() {
    fx.clear();
    inst.reset(mode);
    state = 'playing';
    wipeT = 0.4;
    audio.play('start');
    updatePauseBtn();
  }
  function overInput(now) {
    if (now - overAt < 800) return;
    if (!scored(current)) { if (input.action()) playAgain(); return; }
    const p = input.pointer;
    if (p.moved && p.type === 'mouse') overHot = inRect(p, OVER_AGAIN) ? 'again' : inRect(p, OVER_LEVEL) ? 'level' : null;
    if ((p.justDown && inRect(p, OVER_AGAIN)) || input.hit('Space', 'Enter')) playAgain();
    else if ((p.justDown && inRect(p, OVER_LEVEL)) || input.hit('KeyM')) { state = 'ready'; updatePauseBtn(); }
  }
  function overButton(r, label, color, hot) {
    g.fillStyle = hot ? color : '#151528';
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = color;
    if (!hot) { g.fillRect(r.x, r.y, r.w, 2); g.fillRect(r.x, r.y + r.h - 2, r.w, 2); g.fillRect(r.x, r.y, 2, r.h); g.fillRect(r.x + r.w - 2, r.y, 2, r.h); }
    font.draw(g, label, r.x + r.w / 2, r.y + r.h / 2 - 7, 2, hot ? '#000' : '#fff', 'center');
  }

  function drawOverlay(now) {
    if (state === 'playing') return;
    const T = font.draw;
    // the mode picker sits on a near-solid backdrop so the board behind doesn't distract
    g.fillStyle = state === 'ready' && current.modes ? 'rgba(6,6,14,0.94)' : 'rgba(0,0,0,0.68)';
    g.fillRect(0, 0, W, H);
    const cx = W / 2;
    if (state === 'ready' && current.modes) {
      drawModes(now);
    } else if (state === 'ready') {
      const size = font.width(current.title, 4) > W - 24 ? 3 : 4;
      T(g, current.title, cx, 170, size, current.color, 'center');
      const lines = (isTouch ? current.controls.touch : current.controls.keys) || [];
      lines.forEach((l, i) => T(g, l, cx, 260 + i * 26, 2, '#cfd3ff', 'center'));
      if (blink(now, 450)) T(g, isTouch ? 'TAP TO START' : 'CLICK OR PRESS SPACE', cx, 420, 2, '#fff', 'center');
      const best = bestFor(current, mode);
      if (best) T(g, 'BEST ' + best, cx, 470, 2, '#ffd23f', 'center');
    } else if (state === 'paused') {
      T(g, 'PAUSED', cx, 250, 5, '#fff', 'center');
      if (blink(now, 500)) T(g, isTouch ? 'TAP TO RESUME' : 'CLICK OR PRESS SPACE', cx, 330, 2, '#cfd3ff', 'center');
    } else if (state === 'over') {
      // GAME OVER drops in and bounces
      const t = Math.min(1, (now - overAt) / 500);
      const drop = t < 1 ? -120 * (1 - t) * (1 - t) + Math.sin(t * Math.PI) * 10 : 0;
      T(g, overTitle, cx, 190 + drop, 5, overColor, 'center');
      const lvl = scored(current) && mode ? (current.modes.find((m) => m.id === mode) || {}).label : '';
      if (lvl) T(g, lvl, cx, 240, 2, '#7d81a8', 'center');
      T(g, 'SCORE', cx, 270, 2, '#cfd3ff', 'center');
      T(g, String(lastScore), cx, 294, 4, '#fff', 'center');
      if (newBest) {
        if (blink(now, 300)) T(g, 'NEW HIGH SCORE!', cx, 350, 3, '#ffd23f', 'center');
      } else {
        T(g, 'BEST ' + bestFor(current, mode), cx, 354, 2, '#ffd23f', 'center');
      }
      if (now - overAt > 800) {
        if (scored(current)) {
          overButton(OVER_AGAIN, 'PLAY AGAIN', '#5ee35e', overHot === 'again' || input.pointer.type !== 'mouse');
          overButton(OVER_LEVEL, 'CHANGE LEVEL', '#7b8cff', overHot === 'level');
        } else if (blink(now, 450)) T(g, isTouch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS SPACE', cx, 430, 2, '#fff', 'center');
      }
    }
  }

  // ---- sizing --------------------------------------------------------------
  function resize() {
    if (!stage || playEl.hidden) return;
    const aw = stage.clientWidth, ah = stage.clientHeight;
    const s = Math.max(0.1, Math.min(aw / W, ah / H));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = Math.floor(W * s), ch = Math.floor(H * s);
    wrap.style.width = cw + 'px';
    wrap.style.height = ch + 'px';
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
  }

  // ---- sound toggle --------------------------------------------------------
  function syncSound() {
    const m = audio.isMuted();
    document.querySelectorAll('.sound-btn').forEach((b) => {
      b.classList.toggle('is-muted', m);
      b.setAttribute('aria-label', m ? 'Sound off' : 'Sound on');
      const t = b.querySelector('.sound-text');
      if (t) t.textContent = m ? 'SOUND OFF' : 'SOUND ON';
    });
  }

  // ---- boot ----------------------------------------------------------------
  function boot() {
    menuEl = $('menu'); playEl = $('play'); canvas = $('screen');
    wrap = $('screen-wrap'); stage = $('stage'); pauseBtn = $('pause-btn');
    g = canvas.getContext('2d');
    input.attach(canvas);

    $('back-btn').addEventListener('click', () => { location.hash = ''; });
    pauseBtn.addEventListener('click', () => setPaused(state === 'playing'));
    document.querySelectorAll('.sound-btn').forEach((b) =>
      b.addEventListener('click', () => { audio.setMuted(!audio.isMuted()); audio.unlock(); syncSound(); audio.play('blip'); }));
    syncSound();

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
    window.addEventListener('blur', () => setPaused(true));
    window.addEventListener('hashchange', route);
    // iOS Safari ignores user-scalable=no for pinch; block it explicitly.
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    // "Add to Home Screen" tip on iPhone/iPad Safari when not installed yet.
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
    if (ios && !standalone) $('install-hint').hidden = false;

    route();

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  CG.boot = boot;
  CG.debug = () => ({ state, inst });
  CG.games = games;
})();
