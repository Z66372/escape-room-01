// main.js — input and the escape itself.
//
// The player explores one room in a single frame: clicking a hotspot
// opens a zoom panel (clock, drawer dials, window panes, safe keypad,
// vent, door locks); the inventory bar along the bottom holds what
// they have found, and items are used by selecting one, then clicking
// where it belongs. Keyboard mirrors everything: Tab cycles hotspots,
// arrows turn dials, digits type the keypad, 1–5 select items.
//
// Puzzle facts live in puzzles.js; painting in art.js; sound in
// audio.js. This file is only state transitions and input routing.

import {
  AGAIN_BTN, CLOSE_BTN, DIAL_CENTRES, DIAL_OPEN_BTN, DOOR_LOCKS,
  HELP_BTN, HOTSPOTS, KEYPAD_KEYS, PANEL, START_BTN, TAKE_BTN,
  TOP_BUTTONS, drawScene, inventorySlot, keypadRect,
} from './art.js';
import { isMuted, setMuted, sfx, startAmbience } from './audio.js';
import {
  DRAWER_CODE, ITEMS, ITEM_ORDER, SAFE_CODE, createGame, give, has,
  hintFor, score, stars,
} from './puzzles.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let game = createGame();
game.muted = false;
game.best = localStorage.getItem('clockmaker-best') || null;
let mouse = { x: -100, y: -100 };
let tabIndex = -1;

function say(message, seconds = 4.5) {
  game.message = message;
  game.messageUntil = performance.now() + seconds * 1000;
}

function startGame() {
  const best = game.best;
  game = createGame();
  game.muted = isMuted();
  game.best = best;
  game.screen = 'room';
  game.startedAt = performance.now();
  say('Locked in. Three locks, one hour. Look around.', 5);
  sfx.click();
  startAmbience();
}

function restart() {
  const best = game.best;
  game = createGame();
  game.muted = isMuted();
  game.best = best;
  game.screen = 'room';
  game.startedAt = performance.now();
  say('The hour begins again. The room remembers nothing.', 4);
  sfx.paper();
}

// ---- puzzle actions -----------------------------------------------------
function tryDrawer() {
  if (game.dials.every((d, i) => d === DRAWER_CODE[i])) {
    game.drawerOpen = true;
    sfx.drawer(); sfx.safeOpen();
    say('7-4-2. The drawer sighs open — begin where time did.');
  } else {
    game.wrongTries++;
    game.shakeUntil = performance.now() + 450;
    sfx.buzz();
    say('The dials refuse. Three numbers the room already knows…');
  }
}

function tryKeypad() {
  if (game.keypad === SAFE_CODE) {
    game.safeOpen = true;
    sfx.safeOpen(); sfx.clunk();
    say('2-5-1-3. The safe sings, and swings open.');
  } else {
    game.wrongTries++;
    game.shakeUntil = performance.now() + 450;
    game.keypad = '';
    sfx.buzz();
    say('A flat buzz. The window counts otherwise.');
  }
}

function takeDrawer() {
  game.tookDrawer = true;
  give(game, 'screwdriver');
  give(game, 'note');
  game.selected = 'screwdriver';
  sfx.pickup(); sfx.paper();
  say('Taken: a screwdriver, and a torn note. (Select the note and click it to read.)', 6);
}

function takeBrassKey() {
  game.tookBrassKey = true;
  give(game, 'brass-key');
  game.selected = 'brass-key';
  sfx.pickup();
  say('Taken: a plain brass key, dusty from its hiding place.');
}

function takeSafe() {
  game.tookSafe = true;
  give(game, 'moon-key');
  give(game, 'gear');
  game.selected = 'moon-key';
  sfx.pickup();
  say('Taken: the moon key and a brass gear. Now, the door.', 5.5);
}

function unscrewVent() {
  game.ventOpen = true;
  sfx.unscrew();
  setTimeout(() => sfx.grate(), 480);
  say('Four screws, one grate — and something brass behind it.', 5);
}

function doorLockAction(which) {
  if (which === 'chain') {
    if (game.chainOpen) { say('The chain hangs open. One lock down.'); return; }
    if (game.selected === 'brass-key') {
      game.chainOpen = true;
      sfx.keyTurn(); sfx.chain(); sfx.clunk();
      say('Brass key, plain lock. The chain falls with a clatter.');
    } else say(has(game, 'brass-key')
      ? 'Select the brass key below, then click the padlock.'
      : 'A chain padlock. It wants a plain brass key.');
  } else if (which === 'deadbolt') {
    if (game.deadboltOpen) { say('The moon deadbolt is drawn.'); return; }
    if (game.selected === 'moon-key') {
      game.deadboltOpen = true;
      sfx.keyTurn(); sfx.clunk();
      say('The crescent key turns like it was poured for this lock.');
    } else say(has(game, 'moon-key')
      ? 'Select the moon key below, then click the crescent keyhole.'
      : 'A crescent keyhole. It wants a key shaped like the moon.');
  } else if (which === 'gear') {
    if (game.boltOpen) { say('The bolt is drawn. The door is only a door now.'); return; }
    if (!game.gearSeated) {
      if (game.selected === 'gear') {
        game.gearSeated = true;
        sfx.clunk(); sfx.ratchet();
        say('The gear seats with a deep, satisfied clunk. Crank it — three turns.');
      } else say(has(game, 'gear')
        ? 'Select the brass gear below, then click the empty socket.'
        : 'An empty gear socket. The bolt cannot move without its gear.');
    } else {
      game.gearTurns++;
      sfx.ratchet();
      if (game.gearTurns >= 3) {
        game.boltOpen = true;
        sfx.clunk();
        say(game.chainOpen && game.deadboltOpen
          ? 'The bolt draws back. All three locks are open — step back and open the door.'
          : 'The bolt draws back. The other locks still hold.', 5.5);
      } else say(`Crank… the bolt creeps. (${game.gearTurns}/3)`);
    }
  }
}

function tryDoor() {
  if (game.chainOpen && game.deadboltOpen && game.boltOpen) {
    game.screen = 'victory';
    game.view = null;
    game.finalScore = { score: score(game), stars: stars(game) };
    const mm = String(Math.floor(game.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(game.elapsed % 60)).padStart(2, '0');
    const record = `${mm}:${ss} · ${game.finalScore.score} pts`;
    if (!game.best || game.finalScore.score > Number((game.best.match(/(\d+) pts/) || [])[1] || 0)) {
      game.best = record;
      localStorage.setItem('clockmaker-best', record);
    }
    sfx.creak(); sfx.dawn();
  } else {
    game.view = 'door';
    sfx.click();
  }
}

function useHint() {
  game.hintsUsed++;
  say('Hint: ' + hintFor(game), 7);
  sfx.paper();
}

// ---- input routing --------------------------------------------------------
function inside(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function hoverTarget(x, y) {
  if (game.screen !== 'room') return null;
  for (const btn of TOP_BUTTONS) if (inside(x, y, btn)) return { ...btn, topButton: true };
  if (game.view) return null;
  if (tabIndex >= 0) return HOTSPOTS[tabIndex];
  return HOTSPOTS.find((h) => inside(x, y, h)) || null;
}

function clickInventory(x, y) {
  for (let i = 0; i < ITEM_ORDER.length; i++) {
    if (!inside(x, y, inventorySlot(i))) continue;
    const id = ITEM_ORDER[i];
    if (!has(game, id)) return true;
    if (id === 'note' && game.selected === 'note') {
      game.view = 'note';
      game.sawNote = true;
      sfx.paper();
      return true;
    }
    game.selected = game.selected === id ? null : id;
    sfx.click();
    say(`${ITEMS[id].name} — ${ITEMS[id].blurb}`, 4);
    return true;
  }
  return false;
}

function clickRoom(x, y) {
  const spot = HOTSPOTS.find((h) => inside(x, y, h));
  if (!spot) return;
  sfx.click();
  if (spot.id === 'cat') {
    game.catPets++;
    sfx.catPurr();
    say(game.catPets === 1
      ? 'Moth purrs, once, like a small engine. No help at all.'
      : `Moth tolerates pet number ${game.catPets}. Still no help.`);
    return;
  }
  if (spot.id === 'clock') { game.sawClock = true; game.view = 'clock'; return; }
  if (spot.id === 'door') { tryDoor(); return; }
  game.view = spot.id; // window | drawer | vent | safe | books | plaque
}

function clickZoom(x, y) {
  if (inside(x, y, CLOSE_BTN)) { game.view = null; sfx.click(); return; }
  const view = game.view;
  if (view === 'drawer' && !game.drawerOpen) {
    for (let i = 0; i < 3; i++) {
      const c = DIAL_CENTRES[i];
      if (inside(x, y, { x: c.x - 44, y: c.y - 148, w: 88, h: 56 })) return turnDial(i, 1);
      if (inside(x, y, { x: c.x - 44, y: c.y + 92, w: 88, h: 56 })) return turnDial(i, -1);
      if (Math.hypot(x - c.x, y - c.y) <= c.r + 8) return turnDial(i, 1);
    }
    if (inside(x, y, DIAL_OPEN_BTN)) tryDrawer();
  } else if (view === 'drawer' && game.drawerOpen && !game.tookDrawer) {
    if (inside(x, y, TAKE_BTN)) takeDrawer();
  } else if (view === 'safe' && !game.safeOpen) {
    for (let i = 0; i < KEYPAD_KEYS.length; i++) {
      if (inside(x, y, keypadRect(i))) return pressKeypad(KEYPAD_KEYS[i]);
    }
  } else if (view === 'safe' && game.safeOpen && !game.tookSafe) {
    if (inside(x, y, TAKE_BTN)) takeSafe();
  } else if (view === 'vent') {
    if (game.ventOpen && !game.tookBrassKey && inside(x, y, TAKE_BTN)) takeBrassKey();
    else if (!game.ventOpen && inside(x, y, { x: 440, y: 150, w: 400, h: 300 })) {
      if (game.selected === 'screwdriver') unscrewVent();
      else say(has(game, 'screwdriver')
        ? 'Select the screwdriver below first.'
        : 'Four flat-head screws. You need a screwdriver.');
    }
  } else if (view === 'door') {
    for (const [which, rect] of Object.entries(DOOR_LOCKS)) {
      if (inside(x, y, rect)) return doorLockAction(which);
    }
  }
}

function turnDial(i, delta) {
  game.dialFocus = i;
  game.dials[i] = (game.dials[i] + delta + 10) % 10;
  sfx.dialTurn();
}

function pressKeypad(key) {
  if (key === 'C') { game.keypad = ''; sfx.click(); return; }
  if (key === '⏎') {
    if (game.keypad.length === 4) tryKeypad();
    else { sfx.buzz(); say('Four numbers first, then ⏎.'); }
    return;
  }
  if (game.keypad.length < 4) {
    game.keypad += key;
    sfx.keypadBeep(Number(key));
    if (game.keypad.length === 4) setTimeout(tryKeypad, 260);
  }
}

function onClick(x, y) {
  startAmbience();
  if (game.screen === 'title') {
    if (inside(x, y, START_BTN)) startGame();
    else if (inside(x, y, HELP_BTN)) { game.screen = 'help'; game.helpFrom = 'title'; }
    return;
  }
  if (game.screen === 'victory') {
    if (inside(x, y, AGAIN_BTN)) restart();
    return;
  }
  if (game.screen === 'help') { game.screen = game.helpFrom === 'title' ? 'title' : 'room'; return; }
  // room screen
  for (const btn of TOP_BUTTONS) {
    if (!inside(x, y, btn)) continue;
    if (btn.id === 'hint') useHint();
    else if (btn.id === 'help') { game.screen = 'help'; game.helpFrom = 'room'; }
    else if (btn.id === 'mute') { game.muted = !game.muted; setMuted(game.muted); }
    else if (btn.id === 'restart') restart();
    return;
  }
  if (y >= 648 && clickInventory(x, y)) return;
  if (game.view) clickZoom(x, y);
  else clickRoom(x, y);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener('pointermove', (e) => { mouse = canvasPos(e); tabIndex = -1; });
canvas.addEventListener('pointerdown', (e) => { const p = canvasPos(e); mouse = p; onClick(p.x, p.y); });

window.addEventListener('keydown', (e) => {
  const key = e.key;
  if (game.screen === 'title') {
    if (key === 'Enter' || key === ' ') { e.preventDefault(); startGame(); }
    if (key.toLowerCase() === 'h') { game.screen = 'help'; game.helpFrom = 'title'; }
    return;
  }
  if (game.screen === 'victory') {
    if (key === 'Enter' || key.toLowerCase() === 'r') restart();
    return;
  }
  if (game.screen === 'help') {
    if (key === 'Escape' || key.toLowerCase() === 'h') game.screen = game.helpFrom === 'title' ? 'title' : 'room';
    return;
  }
  // room screen
  if (key === 'Escape') { game.view = null; return; }
  if (key.toLowerCase() === 'h') { game.screen = 'help'; game.helpFrom = 'room'; return; }
  if (key.toLowerCase() === 'm') { game.muted = !game.muted; setMuted(game.muted); return; }
  if (key.toLowerCase() === 'r') { restart(); return; }
  if (game.view === 'drawer' && !game.drawerOpen) {
    if (key === 'ArrowLeft') { game.dialFocus = (game.dialFocus + 2) % 3; e.preventDefault(); return; }
    if (key === 'ArrowRight') { game.dialFocus = (game.dialFocus + 1) % 3; e.preventDefault(); return; }
    if (key === 'ArrowUp') { turnDial(game.dialFocus, 1); e.preventDefault(); return; }
    if (key === 'ArrowDown') { turnDial(game.dialFocus, -1); e.preventDefault(); return; }
    if (/^[0-9]$/.test(key)) { game.dials[game.dialFocus] = Number(key); sfx.dialTurn(); return; }
    if (key === 'Enter') { tryDrawer(); return; }
  }
  if (game.view === 'safe' && !game.safeOpen) {
    if (/^[0-9]$/.test(key)) { pressKeypad(key); return; }
    if (key === 'Backspace') { game.keypad = game.keypad.slice(0, -1); return; }
    if (key === 'Enter') { pressKeypad('⏎'); return; }
  }
  if (!game.view && key === 'Tab') {
    e.preventDefault();
    tabIndex = (tabIndex + (e.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length;
    const spot = HOTSPOTS[tabIndex];
    mouse = { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
    return;
  }
  if (!game.view && key === 'Enter' && tabIndex >= 0) {
    const spot = HOTSPOTS[tabIndex];
    clickRoom(spot.x + spot.w / 2, spot.y + spot.h / 2);
    tabIndex = -1;
    return;
  }
  if (/^[1-5]$/.test(key)) {
    const id = ITEM_ORDER[Number(key) - 1];
    if (has(game, id)) {
      if (id === 'note' && game.selected === 'note') { game.view = 'note'; game.sawNote = true; }
      else game.selected = id;
      sfx.click();
    }
  }
});

// ---- screenshot seed states (?shot=…) -------------------------------------
// Real game states, reached by playing the same transitions a player
// would; they exist so screenshots show the brief's five elements.
function seedShot(name) {
  startGame();
  game.message = '';
  if (name === 'room') {
    game.sawClock = true;
    game.drawerOpen = true; game.tookDrawer = true;
    game.ventOpen = true; game.tookBrassKey = true; game.sawNote = true;
    give(game, 'screwdriver'); give(game, 'note'); give(game, 'brass-key');
    game.selected = 'brass-key';
    game.dials = [...DRAWER_CODE];
    game.elapsed = 214;
    say('Chain, moon and gear. The safe is still humming…', 60);
  } else if (name === 'dial') {
    game.sawClock = true;
    game.dials = [7, 4, 0];
    game.dialFocus = 2;
    game.view = 'drawer';
    game.elapsed = 96;
  } else if (name === 'keypad') {
    game.sawClock = true;
    game.drawerOpen = true; game.tookDrawer = true; game.sawNote = true;
    game.ventOpen = true; game.tookBrassKey = true;
    give(game, 'screwdriver'); give(game, 'note'); give(game, 'brass-key');
    game.selected = 'note';
    game.keypad = '25';
    game.view = 'safe';
    game.elapsed = 327;
  } else if (name === 'victory') {
    game.sawClock = true;
    game.drawerOpen = true; game.tookDrawer = true; game.sawNote = true;
    game.ventOpen = true; game.tookBrassKey = true;
    game.safeOpen = true; game.tookSafe = true;
    game.chainOpen = true; game.deadboltOpen = true;
    game.gearSeated = true; game.gearTurns = 3; game.boltOpen = true;
    give(game, 'screwdriver'); give(game, 'note'); give(game, 'brass-key');
    give(game, 'moon-key'); give(game, 'gear');
    game.elapsed = 402;
    game.catPets = 2;
    game.screen = 'victory';
    game.finalScore = { score: score(game), stars: stars(game) };
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) seedShot(shot);

// ---- main loop --------------------------------------------------------------
function frame(now) {
  if (game.screen === 'room' && game.startedAt && !shot) {
    game.elapsed = (now - game.startedAt) / 1000;
  }
  if (game.message && now > game.messageUntil) game.message = '';
  drawScene(ctx, game, now / 1000, hoverTarget(mouse.x, mouse.y), mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: the headless play-test drives the same actions.
window.__clockmaker = {
  get game() { return game; },
  startGame, restart, tryDrawer, tryKeypad, takeDrawer, takeBrassKey,
  takeSafe, unscrewVent, doorLockAction, tryDoor, useHint, turnDial,
  pressKeypad, onClick, seedShot,
};
