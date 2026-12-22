# Classic Arcade

Retro arcade games in the spirit of the classic home consoles: chunky pixels,
bleepy sounds, simple controls. Runs in any modern browser on **iPhone or PC**,
installs to the iPhone home screen like an app, and works offline.

No build step and no dependencies: just HTML, CSS and JavaScript.

## The games

### Adventure

| Game | What it is | Touch | Keyboard |
|---|---|---|---|
| **Pixel Peaks** | Side-scrolling platformer with 6 worlds × 4 levels: Green Meadow, Crystal Caves, Lava Peaks, Frosty Summit (slippery ice), Cloud Kingdom (floating islands) and Moon Base (low gravity). Stomp slimes and bats, dodge hedgehogs and lava jumpers, bump star boxes, bounce on springs, ride moving platforms, hit checkpoints, and find 3 hidden gems per level | On-screen ← → and JUMP buttons (multitouch) | ← → / A D, Space / ↑ to jump (hold for higher), C on the map to change hero |

**The story:** grumpy Baron Drizzle, a storm cloud in a top hat, broke the
Star Lantern that lights the valley at night, and its 72 Starlight Gems
scattered across six worlds. Find the gems and get past the Baron's
henchmen: **every world ends with a boss fight** (the last level of each
world, marked with a red ring on the map). Dodge each boss's attacks, then
stomp it 3 times when it's vulnerable (spinning stars show when):

| World | Boss | Watch out for | Stomp when |
|---|---|---|---|
| Green Meadow | King Gloop, a giant crowned slime | He leaps at you (watch his shadow), landing shockwaves | He's sitting on the ground |
| Crystal Caves | Digger Dot, a mole in a miner's helmet | Thrown rocks, tunnels under you and bursts up | She's dazed |
| Lava Peaks | Sir Sizzle, a living fireball | Bouncing fireballs | He cools to stone |
| Frosty Summit | Big Brrr, a yeti | Rolling snowballs, falling icicles, a charge | He hits the wall and gets dizzy |
| Cloud Kingdom | Jolt, an electric jellyfish | Sparks aimed at you | Her power drains and she sinks |
| Moon Base | Baron Drizzle himself | Rain, and lightning after a flashing warning | He's tired |

Bosses speed up after each hit. There's an opening and an ending, plus a
secret "perfect" ending for finding all 72 gems. The lantern on the world
map lights up as you collect gems, and the STORY button replays the opening.

**Pick your hero.** Each one has a special ability:

| Hero | Ability |
|---|---|
| Pip the Fox | All-rounder |
| Bruno the Bear | 5 hearts, a bit slower |
| Pebble the Penguin | Never slips, and zooms on ice |
| Stripes the Tiger | Fastest runner |
| Clover the Bunny | Super high jumps |
| Hoot the Owl | Hold jump to glide |
| Bamboo the Panda | Coin magnet |
| Ribbit the Frog | Double jump |

Clearing a level unlocks the next one on the world map, which has two pages.
Your best score and gems are saved per level. `tools/check-levels.js` uses the
game's own physics to show that every hero can finish every level and reach
every gem.

### Math puzzles

| Game | What it is | Levels |
|---|---|---|
| **Number Rain** | Math problems fall like rain. Type the answer before they splash. Every 10 pops is a new level, with bigger numbers and faster rain | Addition, Subtraction, Times tables, Division, Mix |
| **Sudoku** | Every row, column and box uses each number once. Pencil notes, hints, mistake count | Mini 4×4, Junior 6×6, Easy / Medium / Hard 9×9 |
| **Cage Math** | Latin-square logic: no repeats in a row or column, and each outlined cage must make its target (`6×` = multiplies to 6) | 3×3 + only, 4×4 + −, 5×5 + − ×, 6×6 all four, 7×7 |
| **Number Forge** | Tap a number, a sign, another number: they merge. Use them all to hit the target before the clock runs out | Make 10, Make 24, Moving target, Master 24 (may need fractions) |

Every puzzle is generated fresh and checked by a solver: Sudoku and Cage Math
always have exactly one answer, and Number Forge puzzles always have at least one.

### Arcade

Every arcade game has **Easy**, **Normal** and **Hard**. Easy gives more lives
and slower enemies, and Hard is faster and fiercer. High scores are kept
separately for each level.

| Game | Genre | Touch | Keyboard / mouse |
|---|---|---|---|
| **Paddle Duel** | Paddle duel vs. CPU | Drag anywhere | Mouse or ← → / A D |
| **Brickfall** | Brick breaker, 8 levels + power-ups | Drag, tap to launch | Mouse or ← →, Space to launch |
| **Star Sentinel** | Formation shooter (auto-fire) | Drag to steer | Mouse or ← → |
| **Neon Serpent** | Snake | Swipe to turn | Arrows / WASD |
| **Crystal Drift** | Rock-blasting space shooter (auto-aim) | Drag to fly | Mouse or arrows |
| **Maze Bandit** | Maze chase, 3 vaults, 4 guard personalities | Swipe to turn | Arrows / WASD |
| **Turbo Lanes** | Night-time lane racer with fuel | Tap left / right side | ← → or click sides |
| **Sky Shield** | Missile defense: protect 6 cities, splitting missiles from wave 3 | Tap the sky to fire | Click, or arrows + Space |
| **Road Hopper** | Hop a chick across a road and a river to 4 nests | Tap to hop forward, swipe any way | Arrows / WASD |
| **Lunar Drop** | Lander: touch down gently, tiny pads score more | Hold for engine, slide to steer | ↑ / Space engine, ← → steer |
| **Bug Blaster** | Shoot a winding segmented bug through a crystal field (auto-fire) | Drag anywhere | Mouse or arrows |

### Board games

Each board game has four modes: **vs CPU Easy**, **Medium**, **Hard**, or
**2 Players**, taking turns on one device. Players take turns going first, and
your win / loss / draw record is saved for each mode. Tap **RESET** (top right of
the board, or press R) twice to clear the record for the mode you are playing.
Tap **COLORS** (top left, or press C) to pick each player's piece color. Pick
a color the other player has and you swap. Choices are saved per game.

| Game | How to play | CPU on Hard |
|---|---|---|
| **Tic-Tac-Toe** | Tap a square | Unbeatable: checks every possible game |
| **Four in a Row** | Tap a column to drop a disc | Looks many moves ahead (time-limited search) |
| **Checkers** | Tap a piece, then a glowing square. Jumps are mandatory | Looks ahead, follows capture sequences |
| **Reversi** | Tap a glowing square to flip discs | Values corners and edges, limits your options |
| **Dots & Boxes** | Tap between two dots | Never gives a free box, sacrifices the smallest chain |
| **Mancala** | Tap one of your pits to sow its seeds (Kalah rules) | Searches deep, chains extra turns and captures |
| **Five in a Row** | Tap a point on the 11 × 11 grid | Searches for double threats you can't block |

On PC, board games also work with arrows + Space, and `M` returns to mode
select after a round.

`P` or `Esc` pauses on PC. The game auto-pauses if you switch apps. High
scores are saved on the device.

## Play it

**On a PC:** open `index.html` in a browser (double-clicking it works).

**On an iPhone:** the files need to be hosted somewhere. The easiest free
option is GitHub Pages:

1. On GitHub, open the repo's **Settings → Pages**.
2. Under *Build and deployment*, choose **Deploy from a branch**, branch
   `main`, folder `/ (root)`, then **Save**.
3. After a minute the site is live at
   `https://<your-username>.github.io/classicgames/`.
4. Open that link in **Safari** on the iPhone, tap **Share → Add to Home
   Screen**. It now launches full-screen like a normal app and works offline.

**Testing locally on your phone:** run `python3 -m http.server 8000` in this
folder and visit `http://<your-computer's-ip>:8000` from the phone (same Wi-Fi).

## Project layout

```
index.html            page shell + list of game scripts
css/style.css         menu + game-screen styling
js/font.js            5x7 pixel font used everywhere
js/audio.js           synthesized retro sound effects (WebAudio)
js/input.js           keyboard + mouse + touch + swipe in one place
js/storage.js         high scores / settings (localStorage)
js/arcade.js          menu, game loop, pause / game-over screens, mode picker, scaling
js/boardkit.js        shared board-game parts: modes, scoreboard, CPU turns, records, colors
js/games/*.js         one file per game (number-grids.js holds Sudoku + Cage Math)
js/games/_template.js starting point for a new game
sw.js                 offline cache (service worker)
tools/smoke-test.js   headless test that plays every game
tools/check-levels.js proves every Pixel Peaks level is beatable (node tools/check-levels.js)
```

## Adding a new game

1. Copy `js/games/_template.js` to `js/games/your-game.js`, then give it a
   unique `id`, a `title` and a `color`.
2. Add `<script src="js/games/your-game.js"></script>` to `index.html`, next
   to the other games.
3. Add the file to the `FILES` list in `sw.js` and bump `VERSION` (e.g.
   `cg-v2`), so installed copies pick up the change.

The shell already handles the rest: the menu card, start, pause and game-over
screens, high scores, touch and keyboard input, sound, and scaling to any
screen. Every game draws on the same 360 × 640 portrait canvas. The template's
comments list the full `api`.

**Levels:** add `modes: CG.DIFFICULTY` and use `api.diff(easy, normal, hard)`
wherever a number should change with the level (lives, speeds). For custom
levels, give `modes` your own list of `{id, label, sub}` and read
`api.mode()` in `reset`. Pick a section with `category`: `'adventure'`,
`'puzzle'`, `'board'`, or leave it out for arcade.

**Effects:** `api.fx.burst(x, y, {color})`, `api.fx.popup(x, y, text)`,
`api.fx.confetti()` and `api.fx.flash(color)` add particles and celebrations.
`api.gameOver(score, {title: 'SOLVED!', color})` changes the end-screen title.
`input.touchIn(rect)` supports on-screen buttons held by several fingers at once.

**A board game?** Add `category: 'board'`, `modes: CG.boardkit.MODES` and
`cardStat`, then build a `CG.boardkit.match(...)` that handles turns, the
scoreboard and the win / loss record. Get the piece colors with
`const COLORS = CG.boardkit.colors('your-id', [p1, p2])` and always draw with
`COLORS[who]`: the COLORS / RESET buttons then work automatically.
`js/games/tic-tac-toe.js` is the simplest example to copy.

Whenever you change any file, bump `VERSION` in `sw.js`. Otherwise phones
that installed the app keep running the cached copy.

## Testing

```
python3 -m http.server 8765 &
node tools/smoke-test.js     # needs Playwright: npm i -g playwright
```

It opens every game at iPhone size, plays it with a bot until game over, and
fails if any JavaScript error occurs.
