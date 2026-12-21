// puzzles.js — the escape chain, stated once, in one place.
//
// The room is the workshop of Maestra Vell, clockmaker, who has locked
// her apprentice in for the last hour before dawn. Three locks guard
// the door, and each one is opened by something the room itself tells
// you — nothing is guessed:
//
//   LOCK 1, the chain padlock. Its brass key hides behind the vent
//     grate, which needs a screwdriver.
//   LOCK 2, the moon-key deadbolt. The ornate moon key rests in the
//     wall safe.
//   LOCK 3, the gear bolt. A missing gear must be seated and cranked;
//     the gear also rests in the safe.
//
//   The screwdriver (and a torn note) sit in the workbench drawer,
//   whose three-dial lock is set to the hour the wall clock stopped:
//   7:42. The note says the safe "sings what the window counts" —
//   the four stained panes over the arch carry 2, 5, 1 and 3 pale
//   dots, in plain sight the whole time. Safe keypad: 2-5-1-3.
//
// Every fact above is discoverable in-game by looking: the clock
// zoom, the note, and the window zoom each state their piece.

export const DRAWER_CODE = [7, 4, 2];       // the stopped clock: 7:42
export const SAFE_CODE = '2513';            // dots on the stained panes
export const PANE_DOTS = [2, 5, 1, 3];      // left to right, in plain sight
export const PANE_COLOURS = ['#7fb2d9', '#d98a7f', '#8fd0a8', '#e3c878'];

export const ITEMS = {
  screwdriver: { name: 'Screwdriver', blurb: 'A flat-head screwdriver, still warm from the bench lamp.' },
  note:        { name: 'Torn note',   blurb: '"The safe sings what the window counts. — V."' },
  'brass-key': { name: 'Brass key',   blurb: 'A plain brass key. It smells faintly of dust and oil.' },
  'moon-key':  { name: 'Moon key',    blurb: 'An ornate key whose bow is a crescent moon.' },
  gear:        { name: 'Brass gear',  blurb: 'A heavy gear, twelve teeth, freshly oiled.' },
};
export const ITEM_ORDER = ['screwdriver', 'note', 'brass-key', 'moon-key', 'gear'];

// Fresh state for one attempt. `view` is the zoom currently open
// (null = the whole room in a single frame).
export function createGame() {
  return {
    screen: 'title',            // title | room | help | victory
    view: null,                 // clock | drawer | window | safe | vent | door | note | books
    startedAt: null,
    elapsed: 0,                 // seconds, frozen at victory
    hintsUsed: 0,
    wrongTries: 0,
    message: '',
    messageUntil: 0,
    inventory: [],              // item ids, in pickup order
    selected: null,             // selected inventory item id
    // puzzle progress
    sawClock: false,
    drawerOpen: false,
    tookDrawer: false,          // screwdriver + note collected
    ventOpen: false,
    tookBrassKey: false,
    sawNote: false,
    safeOpen: false,
    tookSafe: false,            // moon key + gear collected
    chainOpen: false,           // door lock 1
    deadboltOpen: false,        // door lock 2
    gearSeated: false,
    gearTurns: 0,               // door lock 3 needs three cranks
    boltOpen: false,
    // lock inputs
    dials: [0, 0, 0],
    dialFocus: 0,
    keypad: '',
    shakeUntil: 0,
    catPets: 0,
    finalScore: null,
  };
}

export function has(game, item) { return game.inventory.includes(item); }

export function give(game, item) {
  if (!has(game, item)) game.inventory.push(item);
}

// The one-line objective shown top-left; it always names the next
// reachable step without giving the answer away.
export function objective(game) {
  if (game.boltOpen && game.chainOpen && game.deadboltOpen) return 'Open the door.';
  if (game.chainOpen && game.deadboltOpen) return 'Seat the gear and crank the bolt.';
  if (game.tookSafe) return 'Work the three locks on the door.';
  if (game.safeOpen) return 'Take what the safe was keeping.';
  if (game.tookBrassKey) return 'The safe wants four numbers. The room knows them.';
  if (game.ventOpen) return 'Take what the vent was hiding.';
  if (game.tookDrawer) return 'A screwdriver opens more than drawers. Look low.';
  if (game.drawerOpen) return 'Take what the drawer was keeping.';
  if (game.sawClock) return 'The drawer dials want three numbers. The room knows them.';
  return 'Look around. The clock stopped for a reason.';
}

// Progressive hints: each press reveals the next rung for the step
// the player is actually on. Hints cost score, never progress.
export function hintFor(game) {
  if (!game.sawClock) return 'Click the round wall clock. Maestra Vell never let it stop.';
  if (!game.drawerOpen) return 'The drawer dials take the hour the clock stopped: read it as three digits.';
  if (!game.tookDrawer) return 'Open the drawer and take both things inside.';
  if (!game.ventOpen) return 'Select the screwdriver, then click the vent grate under the window.';
  if (!game.tookBrassKey) return 'Something brass glints inside the vent. Take it.';
  if (!game.safeOpen) return game.sawNote
    ? 'Count the pale dots on the four stained panes, left to right. That is the keypad code.'
    : 'Read the torn note in your inventory (select it, then click it again).';
  if (!game.tookSafe) return 'The safe holds two things. Take both.';
  if (!game.chainOpen) return 'Select the brass key, open the door view, and click the chain padlock.';
  if (!game.deadboltOpen) return 'Select the moon key and click the crescent keyhole.';
  if (!game.gearSeated) return 'Select the brass gear and click the empty socket on the door.';
  if (!game.boltOpen) return 'Crank the gear three times to draw the bolt.';
  return 'All three locks are open. Click the door handle.';
}

// Score: a base for escaping, minus time, hints and wrong codes.
export function score(game) {
  const timePenalty = Math.floor(game.elapsed) * 2;
  const total = 3000 - timePenalty - game.hintsUsed * 150 - game.wrongTries * 75;
  return Math.max(300, total);
}
export function stars(game) {
  const s = score(game);
  return s >= 2400 ? 3 : s >= 1600 ? 2 : 1;
}
