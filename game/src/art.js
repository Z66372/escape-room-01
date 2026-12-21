// art.js — the whole workshop is painted procedurally on one canvas:
// a moonlit clockmaker's room in a single frame. Back wall, arched
// window with four stained panes (their pale dots are the safe code,
// hidden in plain sight), the stopped clock, bookshelf, workbench
// with its dial-locked drawer, vent grate, wall safe with keypad,
// and the door carrying all three locks. The inventory bar runs
// along the bottom; zoom views open as panels over the dimmed room.

import { ITEMS, ITEM_ORDER, PANE_COLOURS, PANE_DOTS, objective } from './puzzles.js';

export const W = 1280;
export const H = 720;
export const INVENTORY_Y = 648;

// Clickable regions of the room view, shared with main.js input.
export const HOTSPOTS = [
  { id: 'books',  x: 40,   y: 104, w: 214, h: 402, label: 'Bookshelf' },
  { id: 'window', x: 428,  y: 52,  w: 224, h: 318, label: 'Arched window' },
  { id: 'clock',  x: 688,  y: 74,  w: 132, h: 162, label: 'Stopped clock' },
  { id: 'plaque', x: 846,  y: 104, w: 150, h: 196, label: 'Workshop rules' },
  { id: 'drawer', x: 288,  y: 440, w: 212, h: 116, label: 'Workbench drawer — dial lock' },
  { id: 'vent',   x: 596,  y: 458, w: 96,  h: 92,  label: 'Vent grate' },
  { id: 'safe',   x: 828,  y: 348, w: 170, h: 216, label: 'Wall safe — keypad' },
  { id: 'door',   x: 1036, y: 84,  w: 186, h: 518, label: 'Door — three locks' },
  { id: 'cat',    x: 240,  y: 566, w: 150, h: 64,  label: 'Moth, the workshop cat' },
];

// Zoom panel geometry and its interactive pieces (shared with input).
export const PANEL = { x: 240, y: 64, w: 800, h: 512 };
export const CLOSE_BTN = { x: PANEL.x + PANEL.w - 52, y: PANEL.y + 14, w: 38, h: 38 };
export const DIAL_CENTRES = [470, 640, 810].map((x) => ({ x, y: 318, r: 76 }));
export const DIAL_OPEN_BTN = { x: 545, y: 478, w: 190, h: 52 };
export const TAKE_BTN = { x: 545, y: 478, w: 190, h: 52 };
export const KEYPAD_ORIGIN = { x: 712, y: 264 };
export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
export function keypadRect(i) {
  const col = i % 3, row = Math.floor(i / 3);
  return { x: KEYPAD_ORIGIN.x + col * 82, y: KEYPAD_ORIGIN.y + row * 66, w: 70, h: 54 };
}
export const DOOR_LOCKS = {
  chain:    { x: 430, y: 252, w: 150, h: 150, label: 'Chain padlock' },
  deadbolt: { x: 712, y: 252, w: 150, h: 150, label: 'Moon-key deadbolt' },
  gear:     { x: 566, y: 420, w: 150, h: 128, label: 'Gear bolt' },
};
export const TOP_BUTTONS = [
  { id: 'hint', x: 952, y: 14, w: 96, h: 36, label: '💡 Hint' },
  { id: 'help', x: 1056, y: 14, w: 84, h: 36, label: '? Help' },
  { id: 'mute', x: 1148, y: 14, w: 52, h: 36, label: '♪' },
  { id: 'restart', x: 1206, y: 14, w: 60, h: 36, label: '↺' },
];
export function inventorySlot(i) { return { x: 330 + i * 104, y: INVENTORY_Y + 10, w: 92, h: 52 }; }

// ---- small painting helpers -------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fill(ctx, colour) { ctx.fillStyle = colour; ctx.fill(); }
function text(ctx, str, x, y, { size = 18, colour = '#e8dcc0', align = 'center', font = 'Georgia, serif', weight = '' } = {}) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
// Deterministic pseudo-random so stars/books/dust never shimmer.
function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

// ---- the room ----------------------------------------------------------
function paintWalls(ctx, dawn) {
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  if (dawn) { g.addColorStop(0, '#4a4460'); g.addColorStop(1, '#6b5a52'); }
  else { g.addColorStop(0, '#232c47'); g.addColorStop(0.6, '#2c3552'); g.addColorStop(1, '#3a3a52'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 618);
  // plaster panels + wainscot
  ctx.strokeStyle = 'rgba(255,235,200,0.07)'; ctx.lineWidth = 2;
  for (let x = 20; x < W; x += 160) ctx.strokeRect(x, 26, 140, 430);
  ctx.fillStyle = '#2a2338'; ctx.fillRect(0, 470, W, 148);
  ctx.fillStyle = '#463a56'; ctx.fillRect(0, 462, W, 10);
  // floorboards in perspective
  const fg = ctx.createLinearGradient(0, 600, 0, 648);
  fg.addColorStop(0, '#4c3626'); fg.addColorStop(1, '#33241a');
  ctx.fillStyle = fg; ctx.fillRect(0, 600, W, 48);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let i = 0; i <= 16; i++) {
    ctx.beginPath(); ctx.moveTo(i * 80, 648); ctx.lineTo(640 + (i * 80 - 640) * 0.82, 600); ctx.stroke();
  }
  // rug with a woven medallion
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(330, 648); ctx.lineTo(950, 648); ctx.lineTo(880, 596); ctx.lineTo(400, 596); ctx.closePath();
  ctx.fillStyle = '#5d2f3a'; ctx.fill();
  ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 624, 150, 20, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(201,161,92,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 624, 70, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function paintWindow(ctx, t, dawn) {
  const x = 428, y = 52, w = 224, h = 330;
  ctx.save();
  // arched opening
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.closePath();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  if (dawn) { sky.addColorStop(0, '#f7c98b'); sky.addColorStop(1, '#f2e3c2'); }
  else { sky.addColorStop(0, '#101a38'); sky.addColorStop(0.7, '#1d2c55'); sky.addColorStop(1, '#2c3d6b'); }
  ctx.fillStyle = sky; ctx.fill();
  ctx.clip();
  // stars + moon
  for (let i = 0; i < 70; i++) {
    const sx = x + seeded(i) * w, sy = y + seeded(i + 90) * (h - 60);
    ctx.globalAlpha = 0.35 + 0.6 * seeded(i + 7) * (0.7 + 0.3 * Math.sin(t * 1.4 + i));
    ctx.fillStyle = '#f4ecd4'; ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const moon = ctx.createRadialGradient(x + 158, y + 96, 6, x + 158, y + 96, 66);
  moon.addColorStop(0, 'rgba(250,240,205,0.95)'); moon.addColorStop(0.35, 'rgba(240,225,175,0.55)');
  moon.addColorStop(1, 'rgba(240,225,175,0)');
  ctx.fillStyle = moon; ctx.fillRect(x + 80, y + 20, 160, 160);
  ctx.beginPath(); ctx.arc(x + 158, y + 96, 27, 0, Math.PI * 2);
  ctx.fillStyle = dawn ? '#fff3d6' : '#f6ebc8'; ctx.fill();
  ctx.beginPath(); ctx.arc(x + 146, y + 88, 5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(190,170,130,0.5)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x + 168, y + 108, 4, 0, Math.PI * 2); ctx.fill();
  // rooftops + clock tower silhouette
  ctx.fillStyle = dawn ? '#7a5c50' : '#0c1226';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 268); ctx.lineTo(x + 52, y + 238); ctx.lineTo(x + 104, y + 268);
  ctx.lineTo(x + 128, y + 268); ctx.lineTo(x + 128, y + 196); ctx.lineTo(x + 142, y + 168);
  ctx.lineTo(x + 156, y + 196); ctx.lineTo(x + 156, y + 268); ctx.lineTo(x + 190, y + 244);
  ctx.lineTo(x + w, y + 268); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 142, y + 222, 11, 0, Math.PI * 2);
  ctx.fillStyle = dawn ? '#ffe9bb' : '#e8d9a8'; ctx.fill();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(255,196,110,${0.55 + 0.4 * seeded(i + 40)})`;
    ctx.fillRect(x + 14 + seeded(i + 3) * (w - 30), y + 282 + seeded(i + 11) * 34, 5, 7);
  }
  ctx.restore();
  // frame + mullions
  ctx.strokeStyle = '#191423'; ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = '#241c33';
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 6); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 196); ctx.lineTo(x + w - 4, y + 196); ctx.stroke();
  // The four stained panes across the arch — dots in plain sight.
  const paneW = (w - 24) / 4;
  for (let i = 0; i < 4; i++) {
    const px = x + 12 + i * paneW, py = y + 118;
    rr(ctx, px + 3, py, paneW - 6, 64, 8);
    ctx.globalAlpha = 0.88; fill(ctx, PANE_COLOURS[i]); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#191423'; ctx.lineWidth = 3; ctx.stroke();
    paintDots(ctx, px + paneW / 2, py + 32, PANE_DOTS[i], 5, '#fff7dd');
  }
  // moonbeam onto the floor
  if (!dawn) {
    const beam = ctx.createLinearGradient(x + 40, y + 180, x + 260, 648);
    beam.addColorStop(0, 'rgba(220,228,255,0.16)'); beam.addColorStop(1, 'rgba(220,228,255,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 190); ctx.lineTo(x + 200, y + 190);
    ctx.lineTo(x + 330, 648); ctx.lineTo(x + 90, 648); ctx.closePath(); ctx.fill();
  }
  // sill with a plant
  ctx.fillStyle = '#241c33'; ctx.fillRect(x - 12, y + h, w + 24, 14);
  ctx.fillStyle = '#8a4b38';
  ctx.beginPath(); ctx.moveTo(x + 26, y + h); ctx.lineTo(x + 34, y + h - 26); ctx.lineTo(x + 62, y + h - 26); ctx.lineTo(x + 70, y + h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4d7a52'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x + 48, y + h - 24);
    ctx.quadraticCurveTo(x + 48 + (i - 2.5) * 12, y + h - 52, x + 48 + (i - 2.5) * 20, y + h - 62 - seeded(i) * 14);
    ctx.stroke();
  }
}

// Pale dots arranged like dice pips — the window's quiet arithmetic.
export function paintDots(ctx, cx, cy, n, r, colour) {
  const spots = {
    1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  }[n] || [];
  ctx.fillStyle = colour;
  for (const [dx, dy] of spots) {
    ctx.beginPath(); ctx.arc(cx + dx * r * 2.4, cy + dy * r * 2.4, r, 0, Math.PI * 2); ctx.fill();
  }
}

function paintClock(ctx, cx, cy, r, big = false) {
  ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, Math.PI * 2); fill(ctx, '#3d2c1e');
  ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); fill(ctx, '#c9a15c');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); fill(ctx, '#f2e7cb');
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    if (big) text(ctx, numerals[i], cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26), { size: 22, colour: '#4a3826', weight: 'bold' });
    else {
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10), 2.6, 0, Math.PI * 2);
      fill(ctx, '#4a3826');
    }
  }
  // Stopped at 7:42 — hour hand just past VII, minute hand on VIII⅖.
  const hourA = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#33241a'; ctx.lineCap = 'round';
  ctx.lineWidth = big ? 9 : 6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hourA) * r * 0.52, cy + Math.sin(hourA) * r * 0.52); ctx.stroke();
  ctx.lineWidth = big ? 6 : 4;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minA) * r * 0.8, cy + Math.sin(minA) * r * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, big ? 9 : 6, 0, Math.PI * 2); fill(ctx, '#8a6a34');
  if (big) text(ctx, 'VELL · FECIT', cx, cy + r * 0.42, { size: 15, colour: '#8a6a34' });
}

function paintBookshelf(ctx) {
  const x = 40, y = 104, w = 214, h = 402;
  rr(ctx, x, y, w, h, 6); fill(ctx, '#33241c');
  ctx.strokeStyle = '#1d130e'; ctx.lineWidth = 4; ctx.stroke();
  const spine = ['#7a3b3b', '#3b5a7a', '#4d7a52', '#8a6a34', '#5d4370', '#94502e', '#37555e', '#7a3b5c'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 18 + shelf * 96;
    let bx = x + 14;
    let i = shelf * 20;
    while (bx < x + w - 30) {
      const bw = 13 + seeded(i) * 12, bh = 62 + seeded(i + 1) * 16;
      if (seeded(i + 2) > 0.9) { bx += 16; i++; continue; } // a gap
      rr(ctx, bx, sy + 78 - bh, bw, bh, 2); fill(ctx, spine[Math.floor(seeded(i + 3) * spine.length)]);
      ctx.fillStyle = 'rgba(232,217,168,0.75)';
      ctx.fillRect(bx + 2, sy + 78 - bh + 8, bw - 4, 2);
      ctx.fillRect(bx + 2, sy + 78 - bh + 15, bw - 4, 2);
      bx += bw + 2; i++;
    }
    ctx.fillStyle = '#241811'; ctx.fillRect(x + 8, sy + 78, w - 16, 9);
  }
  // a small hourglass on top
  ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 92, y - 34); ctx.lineTo(x + 122, y - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 92, y - 2); ctx.lineTo(x + 122, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 96, y - 34); ctx.lineTo(x + 118, y - 2); ctx.moveTo(x + 118, y - 34); ctx.lineTo(x + 96, y - 2); ctx.stroke();
  ctx.fillStyle = '#e3c878';
  ctx.beginPath(); ctx.moveTo(x + 101, y - 6); ctx.lineTo(x + 113, y - 6); ctx.lineTo(x + 107, y - 16); ctx.closePath(); ctx.fill();
}

function paintWorkbench(ctx, game, t) {
  const x = 272, y = 440, w = 300;
  // bench top + legs
  rr(ctx, x - 8, y - 16, w + 16, 22, 4); fill(ctx, '#5d4030');
  ctx.fillStyle = '#43301f';
  ctx.fillRect(x + 6, y + 6, 16, 140); ctx.fillRect(x + w - 22, y + 6, 16, 140);
  ctx.fillRect(x + 6, y + 118, w - 12, 12);
  // drawer front with its three dials (lock furniture, always visible)
  const dx = 288, dy = 452, dw = 212, dh = 92;
  rr(ctx, dx, dy, dw, dh, 6); fill(ctx, game.drawerOpen ? '#2c1e14' : '#4c3626');
  ctx.strokeStyle = '#241811'; ctx.lineWidth = 3; ctx.stroke();
  if (game.drawerOpen) {
    rr(ctx, dx + 10, dy + 12, dw - 20, dh - 24, 4); fill(ctx, '#1d130e');
    if (!game.tookDrawer) {
      paintItemIcon(ctx, 'screwdriver', dx + 62, dy + 46, 1);
      paintItemIcon(ctx, 'note', dx + 146, dy + 46, 1);
    } else text(ctx, '(empty)', dx + dw / 2, dy + dh / 2, { size: 16, colour: '#8a7a5e', font: 'italic Georgia, serif' });
  } else {
    for (let i = 0; i < 3; i++) paintDial(ctx, dx + 52 + i * 54, dy + 46, 21, game.dials[i], false);
    text(ctx, 'DIAL LOCK', dx + dw / 2, dy + 14, { size: 11, colour: '#c9a15c' });
  }
  // tools + a half-mended pocket watch on the bench
  ctx.strokeStyle = '#9aa4b5'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 236, y - 22); ctx.lineTo(x + 268, y - 30); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 196, y - 26, 15, 0, Math.PI * 2); fill(ctx, '#c9a15c');
  ctx.beginPath(); ctx.arc(x + 196, y - 26, 11, 0, Math.PI * 2); fill(ctx, '#f2e7cb');
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 196, y - 26); ctx.lineTo(x + 196, y - 35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 196, y - 26); ctx.lineTo(x + 203, y - 22); ctx.stroke();
  // lamp with a warm flickering glow
  const flicker = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.7);
  const glow = ctx.createRadialGradient(x + 40, y - 92, 8, x + 40, y - 92, 190);
  glow.addColorStop(0, `rgba(255,196,110,${0.42 * flicker})`);
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 160, y - 290, 400, 400);
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 18, y - 16); ctx.quadraticCurveTo(x + 16, y - 84, x + 40, y - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, y - 104); ctx.lineTo(x + 66, y - 104); ctx.lineTo(x + 56, y - 76); ctx.lineTo(x + 26, y - 76); ctx.closePath();
  fill(ctx, '#37555e');
  ctx.beginPath(); ctx.arc(x + 41, y - 84, 9, 0, Math.PI * 2);
  fill(ctx, `rgba(255,224,150,${flicker})`);
}

export function paintDial(ctx, cx, cy, r, digit, focused) {
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); fill(ctx, focused ? '#e3c878' : '#8a6a34');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); fill(ctx, '#2c2118');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), 1.8, 0, Math.PI * 2);
    fill(ctx, 'rgba(232,217,168,0.55)');
  }
  text(ctx, String(digit), cx, cy + 1, { size: r * 1.05, colour: '#f2e7cb', weight: 'bold' });
}

function paintVent(ctx, game) {
  const x = 596, y = 458, w = 96, h = 92;
  rr(ctx, x, y, w, h, 6); fill(ctx, '#1a1f30');
  ctx.strokeStyle = '#4a5170'; ctx.lineWidth = 3; ctx.stroke();
  if (game.ventOpen) {
    if (!game.tookBrassKey) paintItemIcon(ctx, 'brass-key', x + w / 2, y + h / 2, 1.1);
    else text(ctx, '(empty)', x + w / 2, y + h / 2, { size: 14, colour: '#66708e', font: 'italic Georgia, serif' });
    // the grate leaning beside the opening
    ctx.save(); ctx.translate(x + w + 8, y + h); ctx.rotate(-0.32);
    rr(ctx, 0, -h, 12, h, 3); fill(ctx, '#39415e'); ctx.restore();
  } else {
    ctx.fillStyle = '#39415e';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 10, y + 12 + i * 16, w - 20, 8);
    for (const [sx, sy] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); fill(ctx, '#9aa4b5');
      ctx.strokeStyle = '#39415e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 3.4, sy); ctx.lineTo(sx + 3.4, sy); ctx.stroke();
    }
  }
}

function paintSafe(ctx, game) {
  const x = 828, y = 348, w = 170, h = 216;
  // stand
  ctx.fillStyle = '#33241c'; ctx.fillRect(x + 8, y + h, w - 16, 40);
  rr(ctx, x, y, w, h, 12); fill(ctx, '#2e3a44');
  ctx.strokeStyle = '#141c24'; ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, x + 14, y + 14, w - 28, h - 28, 9); fill(ctx, game.safeOpen ? '#10161c' : '#3a4a56');
  ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 2; ctx.stroke();
  if (game.safeOpen) {
    if (!game.tookSafe) {
      paintItemIcon(ctx, 'moon-key', x + 52, y + 92, 1.15);
      paintItemIcon(ctx, 'gear', x + 118, y + 92, 1.15);
      text(ctx, 'moon key · gear', x + w / 2, y + 150, { size: 14, colour: '#c9b98f' });
    } else text(ctx, '(empty)', x + w / 2, y + h / 2, { size: 16, colour: '#66708e', font: 'italic Georgia, serif' });
  } else {
    // keypad on the safe door — the brief's keypad, visible in-frame
    rr(ctx, x + 34, y + 30, w - 68, 34, 5); fill(ctx, '#0e2a22');
    text(ctx, game.keypad.padEnd(4, '·').split('').join(' '), x + w / 2, y + 48,
      { size: 21, colour: '#7fe8b8', font: 'monospace' });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      rr(ctx, x + 38 + c * 36, y + 74 + r * 29, 28, 21, 4); fill(ctx, '#222e38');
      ctx.strokeStyle = '#55636e'; ctx.lineWidth = 1; ctx.stroke();
    }
    text(ctx, 'KEYPAD', x + w / 2, y + h - 8, { size: 11, colour: '#c9a15c' });
  }
  // hinge + handle wheel
  ctx.fillStyle = '#141c24'; ctx.fillRect(x + 2, y + 34, 10, 44); ctx.fillRect(x + 2, y + h - 78, 10, 44);
}

function paintPlaque(ctx) {
  const x = 846, y = 104, w = 150, h = 196;
  rr(ctx, x, y, w, h, 6); fill(ctx, '#e8dcc0');
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, 'WORKSHOP', x + w / 2, y + 30, { size: 17, colour: '#4a3826', weight: 'bold' });
  text(ctx, 'RULES', x + w / 2, y + 54, { size: 17, colour: '#4a3826', weight: 'bold' });
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 22, y + 72); ctx.lineTo(x + w - 22, y + 72); ctx.stroke();
  const lines = ['I. The chain', 'II. The moon', 'III. The gear', '', 'Out by dawn,', 'apprentice.'];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 96 + i * 17, { size: 14.5, colour: '#5d4a30' }));
}

export function paintGear(ctx, cx, cy, r, angle, colour = '#c9a15c') {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
  ctx.fillStyle = colour;
  for (let i = 0; i < 12; i++) {
    ctx.save(); ctx.rotate((i / 12) * Math.PI * 2);
    ctx.fillRect(-r * 0.16, -r * 1.18, r * 0.32, r * 0.34);
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); fill(ctx, 'rgba(0,0,0,0.22)');
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); fill(ctx, '#2c2118');
  ctx.restore();
}

function paintPadlock(ctx, cx, cy, s, open) {
  ctx.strokeStyle = '#9aa4b5'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  if (open) ctx.arc(cx - 12 * s, cy - 16 * s, 17 * s, Math.PI * 0.95, Math.PI * 2.05);
  else ctx.arc(cx, cy - 14 * s, 17 * s, Math.PI, Math.PI * 2);
  ctx.stroke();
  rr(ctx, cx - 26 * s, cy - 14 * s, 52 * s, 44 * s, 7 * s); fill(ctx, open ? '#8a9a6a' : '#c9a15c');
  ctx.strokeStyle = '#6a5226'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 4 * s, 6 * s, 0, Math.PI * 2); fill(ctx, '#33241a');
  ctx.fillRect(cx - 2.4 * s, cy + 4 * s, 4.8 * s, 12 * s);
}

function paintDoor(ctx, game, dawn) {
  const x = 1036, y = 84, w = 186, h = 518;
  // frame
  ctx.fillStyle = '#241811'; ctx.fillRect(x - 14, y - 14, w + 28, h + 14);
  if (dawn) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#f7d9a0'); g.addColorStop(1, '#e8a87c');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.beginPath(); ctx.arc(x + w / 2, y + 300, 44, 0, Math.PI * 2); fill(ctx, '#fff3d6');
    ctx.fillStyle = 'rgba(122,92,80,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 420); ctx.lineTo(x + 60, y + 386);
    ctx.lineTo(x + 120, y + 420); ctx.lineTo(x + w, y + 396); ctx.lineTo(x + w, y + h);
    ctx.closePath(); ctx.fill();
    // the door itself, swung open
    ctx.save(); ctx.translate(x, y); ctx.transform(0.34, 0.06, 0, 1, 0, 0);
    ctx.fillStyle = '#4c3626'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2c1e14'; ctx.lineWidth = 4;
    ctx.strokeRect(18, 24, w - 36, 200); ctx.strokeRect(18, 260, w - 36, 220);
    ctx.restore();
    return;
  }
  // closed door: planks + panels
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#5d4030'); g.addColorStop(0.5, '#6b4a36'); g.addColorStop(1, '#4c3626');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 4, y); ctx.lineTo(x + i * w / 4, y + h); ctx.stroke(); }
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 4;
  ctx.strokeRect(x + 20, y + 26, w - 40, 168);
  ctx.strokeRect(x + 20, y + 330, w - 40, 160);
  // LOCK 1 — chain across the door + padlock
  if (!game.chainOpen) {
    ctx.strokeStyle = '#9aa4b5'; ctx.lineWidth = 7;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(x - 6, y + 238); ctx.lineTo(x + w + 6, y + 262); ctx.stroke();
    ctx.setLineDash([]);
    paintPadlock(ctx, x + 52, y + 262, 1, false);
  } else paintPadlock(ctx, x + 40, y + 560, 0.8, true);
  // LOCK 2 — crescent keyhole plate + handle
  rr(ctx, x + w - 74, y + 226, 52, 84, 8); fill(ctx, '#8a6a34');
  ctx.strokeStyle = '#5d4a1e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w - 48, y + 252, 11, 0, Math.PI * 2); fill(ctx, '#f2e7cb');
  ctx.beginPath(); ctx.arc(x + w - 42, y + 248, 9, 0, Math.PI * 2); fill(ctx, '#8a6a34');
  ctx.beginPath(); ctx.arc(x + w - 48, y + 282, 6, 0, Math.PI * 2);
  fill(ctx, game.deadboltOpen ? '#7fe8b8' : '#1d130e');
  ctx.fillRect(x + w - 50.5, y + 282, 5, 13);
  ctx.beginPath(); ctx.arc(x + w - 96, y + 268, 13, 0, Math.PI * 2); fill(ctx, '#c9a15c');
  // LOCK 3 — gear socket + bolt bar
  const gx = x + w / 2, gy = y + 418;
  ctx.beginPath(); ctx.arc(gx, gy, 40, 0, Math.PI * 2); fill(ctx, '#2c2118');
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3; ctx.stroke();
  if (game.gearSeated) paintGear(ctx, gx, gy, 30, game.gearTurns * 0.9);
  else text(ctx, '⚙', gx, gy, { size: 34, colour: 'rgba(201,161,92,0.4)' });
  const boltShift = game.boltOpen ? -52 : 0;
  rr(ctx, x + 16 + boltShift, gy - 58, w - 32, 16, 5); fill(ctx, game.boltOpen ? '#8a9a6a' : '#9aa4b5');
  ctx.strokeStyle = '#39415e'; ctx.lineWidth = 2; ctx.stroke();
  // three lock lamps over the door
  const lamps = [game.chainOpen, game.deadboltOpen, game.boltOpen];
  lamps.forEach((on, i) => {
    ctx.beginPath(); ctx.arc(x + 46 + i * 46, y + 16, 8, 0, Math.PI * 2);
    fill(ctx, on ? '#7fe8b8' : '#5d2f3a');
    ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 2; ctx.stroke();
  });
  text(ctx, 'THREE LOCKS', x + w / 2, y + h - 14, { size: 12, colour: '#c9a15c' });
}

function paintCat(ctx, t) {
  const x = 315, y = 608;
  const breathe = Math.sin(t * 1.6) * 2;
  ctx.fillStyle = '#191423';
  ctx.beginPath(); ctx.ellipse(x, y, 62, 24 + breathe * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 52, y - 12, 21, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-66, -40]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 26); ctx.lineTo(x + dx + 6, y - 44); ctx.lineTo(x + dx + 14, y - 27);
    ctx.closePath(); ctx.fill();
  }
  // tail curled round, tip flicking
  ctx.strokeStyle = '#191423'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 56, y + 6);
  ctx.quadraticCurveTo(x + 96, y + 14, x + 88, y - 16 + Math.sin(t * 2.2) * 5); ctx.stroke();
  // closed, contented eyes
  ctx.strokeStyle = '#c9b98f'; ctx.lineWidth = 2;
  for (const dx of [-60, -44]) {
    ctx.beginPath(); ctx.arc(x + dx, y - 14, 5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  text(ctx, 'z', x - 84, y - 44 + Math.sin(t * 1.6) * 3, { size: 18, colour: 'rgba(205,191,163,0.8)', font: 'italic Georgia, serif' });
  text(ctx, 'z', x - 98, y - 62 + Math.sin(t * 1.6 + 1) * 3, { size: 13, colour: 'rgba(205,191,163,0.55)', font: 'italic Georgia, serif' });
}

// ---- inventory item icons (drawn, never emoji) ------------------------
export function paintItemIcon(ctx, id, cx, cy, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.lineCap = 'round';
  if (id === 'screwdriver') {
    ctx.rotate(-0.7);
    rr(ctx, -7, -26, 14, 26, 6); fill(ctx, '#a83e32');
    ctx.fillStyle = '#c9a15c'; ctx.fillRect(-7, -2, 14, 5);
    ctx.fillStyle = '#c7cedb'; ctx.fillRect(-3, 3, 6, 24);
    ctx.beginPath(); ctx.moveTo(-3, 27); ctx.lineTo(3, 27); ctx.lineTo(0, 33); ctx.closePath(); ctx.fill();
  } else if (id === 'note') {
    ctx.rotate(0.08);
    rr(ctx, -19, -24, 38, 48, 3); fill(ctx, '#efe3c2');
    ctx.strokeStyle = '#b39b6a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#7a6248'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-12, -12 + i * 10);
      ctx.lineTo(12 - (i === 3 ? 10 : 0), -12 + i * 10); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(11, 17, 6, 0, Math.PI * 2); fill(ctx, '#a83e32');
  } else if (id === 'brass-key' || id === 'moon-key') {
    ctx.rotate(-0.5);
    const metal = id === 'brass-key' ? '#c9a15c' : '#d9d3e8';
    ctx.strokeStyle = metal; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-16, 0, 11, 0, Math.PI * 2); ctx.stroke();
    if (id === 'moon-key') {
      ctx.beginPath(); ctx.arc(-16, 0, 9, 0, Math.PI * 2); fill(ctx, '#f2e7cb');
      ctx.beginPath(); ctx.arc(-11, -3, 7.5, 0, Math.PI * 2); fill(ctx, 'rgba(60,52,80,0.9)');
    }
    ctx.strokeStyle = metal; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(26, 13); ctx.stroke();
  } else if (id === 'gear') {
    paintGear(ctx, 0, 0, 21, 0.4);
  }
  ctx.restore();
}

function paintInventory(ctx, game) {
  ctx.fillStyle = '#12172a'; ctx.fillRect(0, INVENTORY_Y, W, H - INVENTORY_Y);
  ctx.fillStyle = '#c9a15c'; ctx.fillRect(0, INVENTORY_Y, W, 2);
  text(ctx, 'INVENTORY', 150, INVENTORY_Y + 26, { size: 16, colour: '#c9a15c', weight: 'bold' });
  text(ctx, 'what you have found', 150, INVENTORY_Y + 48, { size: 12.5, colour: '#8a94b5', font: 'italic Georgia, serif' });
  ITEM_ORDER.forEach((id, i) => {
    const slot = inventorySlot(i);
    const held = game.inventory.includes(id);
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    fill(ctx, game.selected === id ? '#3d3a24' : '#1b2138');
    ctx.strokeStyle = game.selected === id ? '#e3c878' : '#39415e';
    ctx.lineWidth = game.selected === id ? 3 : 1.5; ctx.stroke();
    if (held) {
      paintItemIcon(ctx, id, slot.x + 22, slot.y + slot.h / 2, 0.68);
      const words = ITEMS[id].name.split(' ');
      if (words.length > 1) {
        text(ctx, words[0], slot.x + 40, slot.y + slot.h / 2 - 9, { size: 12, colour: '#e8dcc0', align: 'left' });
        text(ctx, words.slice(1).join(' '), slot.x + 40, slot.y + slot.h / 2 + 9, { size: 12, colour: '#e8dcc0', align: 'left' });
      } else {
        text(ctx, id === 'screwdriver' ? 'Screw-' : ITEMS[id].name, slot.x + 40, slot.y + slot.h / 2 - 9, { size: 12, colour: '#e8dcc0', align: 'left' });
        text(ctx, 'driver', slot.x + 40, slot.y + slot.h / 2 + 9, { size: 12, colour: '#e8dcc0', align: 'left' });
      }
      text(ctx, String(i + 1), slot.x + slot.w - 9, slot.y + 11, { size: 11, colour: '#66708e' });
    } else {
      text(ctx, '·', slot.x + slot.w / 2, slot.y + slot.h / 2, { size: 20, colour: '#39415e' });
    }
  });
  const locks = [game.chainOpen, game.deadboltOpen, game.boltOpen].filter(Boolean).length;
  text(ctx, `locks open ${locks} / 3`, 1118, INVENTORY_Y + 26, { size: 16, colour: locks === 3 ? '#7fe8b8' : '#c9b98f', weight: 'bold' });
  text(ctx, game.selected ? `selected: ${ITEMS[game.selected].name}` : 'click an item to select it',
    1118, INVENTORY_Y + 48, { size: 12.5, colour: '#8a94b5', font: 'italic Georgia, serif' });
}

function paintHud(ctx, game, hoverId) {
  // objective, top-left
  rr(ctx, 14, 12, 560, 40, 9); fill(ctx, 'rgba(10,14,26,0.72)');
  ctx.strokeStyle = 'rgba(201,161,92,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, '◷ ' + objective(game), 30, 33, { size: 16.5, colour: '#e8dcc0', align: 'left' });
  // timer
  const mm = String(Math.floor(game.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(game.elapsed % 60)).padStart(2, '0');
  rr(ctx, 836, 14, 104, 36, 9); fill(ctx, 'rgba(10,14,26,0.72)');
  ctx.strokeStyle = 'rgba(201,161,92,0.5)'; ctx.stroke();
  text(ctx, `${mm}:${ss}`, 888, 33, { size: 18, colour: '#e8dcc0', font: 'monospace' });
  for (const btn of TOP_BUTTONS) {
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 9);
    fill(ctx, hoverId === btn.id ? '#2c3350' : 'rgba(10,14,26,0.72)');
    ctx.strokeStyle = 'rgba(201,161,92,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, btn.id === 'mute' && game.muted ? '✕' : btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1,
      { size: 15, colour: '#e8dcc0' });
  }
  // narration / message line above the inventory
  if (game.message) {
    ctx.font = 'italic 18px Georgia, serif';
    const w = Math.min(1120, ctx.measureText(game.message).width + 44);
    rr(ctx, (W - w) / 2, INVENTORY_Y - 52, w, 40, 10); fill(ctx, 'rgba(10,14,26,0.85)');
    ctx.strokeStyle = 'rgba(201,161,92,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, game.message, W / 2, INVENTORY_Y - 31, { size: 18, colour: '#f2e7cb', font: 'italic Georgia, serif' });
  }
}

function paintHover(ctx, hover, mouse) {
  if (!hover) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(227,200,120,0.9)'; ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  rr(ctx, hover.x, hover.y, hover.w, hover.h, 10); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '15px Georgia, serif';
  const w = ctx.measureText(hover.label).width + 24;
  const lx = Math.min(Math.max(mouse.x - w / 2, 8), W - w - 8);
  const ly = Math.max(60, hover.y - 36);
  rr(ctx, lx, ly, w, 28, 8); fill(ctx, 'rgba(10,14,26,0.9)');
  ctx.strokeStyle = 'rgba(201,161,92,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, hover.label, lx + w / 2, ly + 15, { size: 15, colour: '#f2e7cb' });
  ctx.restore();
}

// ---- zoom panels --------------------------------------------------------
function panelBase(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(6,8,16,0.68)'; ctx.fillRect(0, 0, W, INVENTORY_Y);
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); fill(ctx, '#1e2438');
  ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, title, PANEL.x + PANEL.w / 2, PANEL.y + 40, { size: 27, colour: '#f2e7cb', weight: 'bold' });
  if (subtitle) text(ctx, subtitle, PANEL.x + PANEL.w / 2, PANEL.y + 72,
    { size: 16, colour: '#aab4d4', font: 'italic Georgia, serif' });
  rr(ctx, CLOSE_BTN.x, CLOSE_BTN.y, CLOSE_BTN.w, CLOSE_BTN.h, 9); fill(ctx, '#2c3350');
  ctx.strokeStyle = 'rgba(201,161,92,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, '✕', CLOSE_BTN.x + CLOSE_BTN.w / 2, CLOSE_BTN.y + CLOSE_BTN.h / 2 + 1, { size: 17, colour: '#e8dcc0' });
  text(ctx, 'Esc to step back', PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 18, { size: 13, colour: '#66708e' });
}

function bigButton(ctx, rect, label, enabled = true) {
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 11);
  fill(ctx, enabled ? '#8a6a34' : '#39415e');
  ctx.strokeStyle = enabled ? '#e3c878' : '#4a5170'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1,
    { size: 19, colour: enabled ? '#fff7dd' : '#8a94b5', weight: 'bold' });
}

function paintZoom(ctx, game, t) {
  const view = game.view;
  if (view === 'clock') {
    panelBase(ctx, 'The stopped clock', 'Maestra Vell never let it stop. Tonight she stopped it herself.');
    paintClock(ctx, 640, 322, 148, true);
    text(ctx, 'The hands rest at 7:42.', 640, 512, { size: 20, colour: '#f2e7cb' });
    text(ctx, 'Beneath the dial, a fresh scratch: "Begin where time did."', 640, 542,
      { size: 16, colour: '#aab4d4', font: 'italic Georgia, serif' });
  } else if (view === 'window') {
    panelBase(ctx, 'The arched window', 'Moonlight, rooftops — and four stained panes, in plain sight.');
    for (let i = 0; i < 4; i++) {
      const px = 352 + i * 148;
      rr(ctx, px, 150, 128, 190, 14);
      ctx.globalAlpha = 0.92; fill(ctx, PANE_COLOURS[i]); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#14101f'; ctx.lineWidth = 5; ctx.stroke();
      paintDots(ctx, px + 64, 245, PANE_DOTS[i], 13, '#fff7dd');
    }
    // moon + rooftops strip below the panes
    ctx.fillStyle = '#141d3a'; ctx.fillRect(352, 356, 576, 96);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(244,236,212,0.85)';
      ctx.fillRect(360 + seeded(i + 5) * 560, 364 + seeded(i + 21) * 40, 2, 2);
    }
    ctx.beginPath(); ctx.arc(848, 392, 24, 0, Math.PI * 2); fill(ctx, '#f6ebc8');
    ctx.fillStyle = '#0c1226';
    ctx.beginPath();
    ctx.moveTo(352, 452); ctx.lineTo(352, 424); ctx.lineTo(430, 400); ctx.lineTo(510, 424);
    ctx.lineTo(600, 404); ctx.lineTo(700, 428); ctx.lineTo(800, 408); ctx.lineTo(928, 430);
    ctx.lineTo(928, 452); ctx.closePath(); ctx.fill();
    text(ctx, 'Each pane carries pale dots. Count them, left to right.', 640, 492,
      { size: 18, colour: '#f2e7cb', font: 'italic Georgia, serif' });
  } else if (view === 'drawer') {
    if (!game.drawerOpen) {
      panelBase(ctx, 'Workbench drawer — dial lock', 'Three brass dials. Click ▲▼ or use ← → ↑ ↓, then open.');
      const shake = performance.now() < game.shakeUntil ? Math.sin(performance.now() / 28) * 6 : 0;
      ctx.save(); ctx.translate(shake, 0);
      rr(ctx, 360, 150, 560, 300, 14); fill(ctx, '#4c3626');
      ctx.strokeStyle = '#241811'; ctx.lineWidth = 4; ctx.stroke();
      DIAL_CENTRES.forEach((c, i) => {
        text(ctx, '▲', c.x, c.y - 118, { size: 26, colour: game.dialFocus === i ? '#e3c878' : '#aab4d4' });
        paintDial(ctx, c.x, c.y, c.r, game.dials[i], game.dialFocus === i);
        text(ctx, '▼', c.x, c.y + 118, { size: 26, colour: game.dialFocus === i ? '#e3c878' : '#aab4d4' });
      });
      ctx.restore();
      bigButton(ctx, DIAL_OPEN_BTN, 'OPEN DRAWER');
    } else {
      panelBase(ctx, 'The drawer, open', game.tookDrawer ? 'Nothing left but pencil shavings.' : 'A screwdriver and a torn note, laid out like an exam.');
      rr(ctx, 360, 150, 560, 300, 14); fill(ctx, '#241811');
      ctx.strokeStyle = '#4c3626'; ctx.lineWidth = 4; ctx.stroke();
      if (!game.tookDrawer) {
        paintItemIcon(ctx, 'screwdriver', 520, 300, 2.1);
        paintItemIcon(ctx, 'note', 740, 300, 2.1);
        text(ctx, 'Screwdriver', 520, 392, { size: 17, colour: '#e8dcc0' });
        text(ctx, 'Torn note', 740, 392, { size: 17, colour: '#e8dcc0' });
        bigButton(ctx, TAKE_BTN, 'TAKE BOTH');
      } else text(ctx, '(empty)', 640, 300, { size: 22, colour: '#8a7a5e', font: 'italic Georgia, serif' });
    }
  } else if (view === 'safe') {
    if (!game.safeOpen) {
      panelBase(ctx, 'Wall safe — keypad', 'Four numbers. Type them, or tap the keys.');
      const shake = performance.now() < game.shakeUntil ? Math.sin(performance.now() / 28) * 6 : 0;
      ctx.save(); ctx.translate(shake, 0);
      rr(ctx, 330, 152, 300, 360, 16); fill(ctx, '#2e3a44');
      ctx.strokeStyle = '#141c24'; ctx.lineWidth = 4; ctx.stroke();
      rr(ctx, 356, 178, 248, 308, 12); fill(ctx, '#3a4a56');
      ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(480, 300, 62, 0, Math.PI * 2);
      ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 10; ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        ctx.beginPath(); ctx.moveTo(480, 300);
        ctx.lineTo(480 + Math.cos(a) * 58, 300 + Math.sin(a) * 58);
        ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 9; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(480, 300, 16, 0, Math.PI * 2); fill(ctx, '#8a6a34');
      text(ctx, 'VELL & CO.', 480, 428, { size: 17, colour: '#c9a15c' });
      ctx.restore();
      // keypad plate
      rr(ctx, 676, 152, 292, 382, 14); fill(ctx, '#222e38');
      ctx.strokeStyle = '#55636e'; ctx.lineWidth = 2; ctx.stroke();
      rr(ctx, 696, 174, 252, 62, 8); fill(ctx, '#0e2a22');
      text(ctx, game.keypad.padEnd(4, '·').split('').join('  '), 822, 206,
        { size: 36, colour: '#7fe8b8', font: 'monospace' });
      KEYPAD_KEYS.forEach((key, i) => {
        const r = keypadRect(i);
        rr(ctx, r.x, r.y, r.w, r.h, 9);
        fill(ctx, key === '⏎' ? '#8a6a34' : '#39465a');
        ctx.strokeStyle = '#141c24'; ctx.lineWidth = 2; ctx.stroke();
        text(ctx, key, r.x + r.w / 2, r.y + r.h / 2 + 1,
          { size: 24, colour: key === '⏎' ? '#fff7dd' : '#e8dcc0', weight: 'bold' });
      });
    } else {
      panelBase(ctx, 'The safe, open', game.tookSafe ? 'Velvet, dust, and the smell of machine oil.' : 'On green velvet: a moon key and a brass gear.');
      rr(ctx, 380, 150, 520, 300, 16); fill(ctx, '#10161c');
      ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#1e4034'; ctx.fillRect(404, 386, 472, 40);
      if (!game.tookSafe) {
        paintItemIcon(ctx, 'moon-key', 540, 292, 2.3);
        paintItemIcon(ctx, 'gear', 740, 292, 2.3);
        text(ctx, 'Moon key', 540, 392, { size: 17, colour: '#e8dcc0' });
        text(ctx, 'Brass gear', 740, 392, { size: 17, colour: '#e8dcc0' });
        bigButton(ctx, TAKE_BTN, 'TAKE BOTH');
      } else text(ctx, '(empty)', 640, 300, { size: 22, colour: '#66708e', font: 'italic Georgia, serif' });
    }
  } else if (view === 'vent') {
    panelBase(ctx, 'Vent grate', game.ventOpen
      ? (game.tookBrassKey ? 'Dust, and a square of moonlight.' : 'Something brass was hidden behind the grate.')
      : 'Four flat-head screws. Something glints behind the slats.');
    rr(ctx, 440, 150, 400, 300, 14); fill(ctx, '#141a2c');
    ctx.strokeStyle = '#4a5170'; ctx.lineWidth = 4; ctx.stroke();
    if (game.ventOpen) {
      if (!game.tookBrassKey) {
        paintItemIcon(ctx, 'brass-key', 640, 292, 2.4);
        text(ctx, 'Brass key', 640, 392, { size: 17, colour: '#e8dcc0' });
        bigButton(ctx, TAKE_BTN, 'TAKE KEY');
      } else text(ctx, '(empty)', 640, 300, { size: 22, colour: '#66708e', font: 'italic Georgia, serif' });
    } else {
      ctx.fillStyle = '#39415e';
      for (let i = 0; i < 6; i++) ctx.fillRect(472, 182 + i * 44, 336, 24);
      for (const [sx, sy] of [[468, 178], [812, 178], [468, 422], [812, 422]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); fill(ctx, '#c7cedb');
        ctx.strokeStyle = '#39415e'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sx - 10, sy); ctx.lineTo(sx + 10, sy); ctx.stroke();
      }
      paintItemIcon(ctx, 'brass-key', 640, 300, 1.4);
      ctx.fillStyle = 'rgba(20,26,44,0.55)'; ctx.fillRect(440, 150, 400, 300);
      text(ctx, game.selected === 'screwdriver'
        ? 'Screwdriver selected — click the grate to unscrew it.'
        : 'Select the screwdriver in your inventory, then click the grate.',
        640, 492, { size: 17, colour: '#f2e7cb', font: 'italic Georgia, serif' });
    }
  } else if (view === 'door') {
    panelBase(ctx, 'The door — three locks', 'Chain, moon and gear. Select an item below, then click its lock.');
    // door slab behind the three lock stations
    rr(ctx, 380, 128, 520, 420, 12); fill(ctx, '#503a2a');
    ctx.strokeStyle = '#2c1e14'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(380 + i * 130, 128); ctx.lineTo(380 + i * 130, 548); ctx.stroke();
    }
    // chain station
    const c = DOOR_LOCKS.chain;
    if (!game.chainOpen) {
      ctx.strokeStyle = '#9aa4b5'; ctx.lineWidth = 9; ctx.setLineDash([12, 7]);
      ctx.beginPath(); ctx.moveTo(380, c.y + 40); ctx.lineTo(900, c.y + 66); ctx.stroke();
      ctx.setLineDash([]);
      paintPadlock(ctx, c.x + c.w / 2, c.y + 84, 1.5, false);
    } else paintPadlock(ctx, c.x + c.w / 2, c.y + 92, 1.3, true);
    text(ctx, game.chainOpen ? 'I. Chain — open' : 'I. Chain padlock', c.x + c.w / 2, c.y - 18,
      { size: 17, colour: game.chainOpen ? '#7fe8b8' : '#f2e7cb', weight: 'bold' });
    // deadbolt station
    const d = DOOR_LOCKS.deadbolt;
    rr(ctx, d.x + 34, d.y + 6, 82, 128, 10); fill(ctx, '#8a6a34');
    ctx.strokeStyle = '#5d4a1e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x + 75, d.y + 44, 17, 0, Math.PI * 2); fill(ctx, '#f2e7cb');
    ctx.beginPath(); ctx.arc(d.x + 84, d.y + 38, 14, 0, Math.PI * 2); fill(ctx, '#8a6a34');
    ctx.beginPath(); ctx.arc(d.x + 75, d.y + 92, 9, 0, Math.PI * 2);
    fill(ctx, game.deadboltOpen ? '#7fe8b8' : '#1d130e');
    ctx.fillRect(d.x + 71, d.y + 92, 8, 20);
    text(ctx, game.deadboltOpen ? 'II. Moon — open' : 'II. Moon deadbolt', d.x + d.w / 2, d.y - 18,
      { size: 17, colour: game.deadboltOpen ? '#7fe8b8' : '#f2e7cb', weight: 'bold' });
    // gear station
    const g = DOOR_LOCKS.gear;
    const boltShift = game.boltOpen ? -70 : 0;
    rr(ctx, 420 + boltShift, g.y - 34, 440, 22, 6); fill(ctx, game.boltOpen ? '#8a9a6a' : '#9aa4b5');
    ctx.strokeStyle = '#39415e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.x + g.w / 2, g.y + 62, 56, 0, Math.PI * 2); fill(ctx, '#2c2118');
    ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3; ctx.stroke();
    if (game.gearSeated) {
      paintGear(ctx, g.x + g.w / 2, g.y + 62, 44, game.gearTurns * 0.9);
      // crank handle
      const a = game.gearTurns * 0.9 - 0.6;
      ctx.strokeStyle = '#c7cedb'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(g.x + g.w / 2, g.y + 62);
      ctx.lineTo(g.x + g.w / 2 + Math.cos(a) * 66, g.y + 62 + Math.sin(a) * 66); ctx.stroke();
      ctx.beginPath(); ctx.arc(g.x + g.w / 2 + Math.cos(a) * 66, g.y + 62 + Math.sin(a) * 66, 11, 0, Math.PI * 2);
      fill(ctx, '#a83e32');
    } else text(ctx, '⚙', g.x + g.w / 2, g.y + 64, { size: 52, colour: 'rgba(201,161,92,0.4)' });
    text(ctx, game.boltOpen ? 'III. Gear bolt — drawn'
      : game.gearSeated ? `III. Gear bolt — crank it (${game.gearTurns}/3)`
      : 'III. Gear bolt — gear missing',
      g.x + g.w / 2, g.y - 52, { size: 17, colour: game.boltOpen ? '#7fe8b8' : '#f2e7cb', weight: 'bold' });
  } else if (view === 'note') {
    panelBase(ctx, 'Torn note', 'Maestra Vell\u2019s handwriting, hurried for once.');
    ctx.save(); ctx.translate(640, 320); ctx.rotate(-0.03);
    rr(ctx, -230, -150, 460, 300, 6); fill(ctx, '#efe3c2');
    ctx.strokeStyle = '#b39b6a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '"The safe sings', 0, -78, { size: 30, colour: '#4a3826', font: 'italic Georgia, serif' });
    text(ctx, 'what the window counts."', 0, -36, { size: 30, colour: '#4a3826', font: 'italic Georgia, serif' });
    text(ctx, '— V.', 120, 30, { size: 26, colour: '#4a3826', font: 'italic Georgia, serif' });
    text(ctx, '(the rest is torn away)', 0, 104, { size: 16, colour: '#8a7a5e', font: 'italic Georgia, serif' });
    ctx.restore();
  } else if (view === 'books') {
    panelBase(ctx, 'Bookshelf', 'Horology, escapements, and one suspiciously light volume.');
    const titles = ['On Escapements', 'The Pendulum Atlas', 'Gears & Grief', 'A History of Hours',
      'Moonphase Tables', 'The Patient Hand', 'Springs, Vol. II', 'What the Cat Knows'];
    titles.forEach((title, i) => {
      const bx = 356 + i * 72;
      rr(ctx, bx, 190, 58, 250, 5);
      fill(ctx, ['#7a3b3b', '#3b5a7a', '#4d7a52', '#8a6a34', '#5d4370', '#94502e', '#37555e', '#7a3b5c'][i]);
      ctx.save(); ctx.translate(bx + 29, 315); ctx.rotate(-Math.PI / 2);
      text(ctx, title, 0, 0, { size: 16, colour: '#f2e7cb' });
      ctx.restore();
    });
    text(ctx, '"What the Cat Knows" is hollow. Inside: a pencil. You leave it.', 640, 492,
      { size: 17, colour: '#f2e7cb', font: 'italic Georgia, serif' });
  } else if (view === 'plaque') {
    panelBase(ctx, 'Workshop rules', 'Painted by Maestra Vell. No exceptions, apparently.');
    const lines = [
      'I.   The chain answers to brass.',
      'II.  The moon answers to the moon.',
      'III. The gear answers to a patient hand.',
      '',
      'Everything you need is in this room.',
      'Everything in this room is telling the truth.',
      '',
      'Out by dawn, apprentice.',
    ];
    lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 40,
      { size: 21, colour: i === 7 ? '#e3c878' : '#e8dcc0', font: i === 7 ? 'italic Georgia, serif' : 'Georgia, serif' }));
  }
}

// ---- title / help / victory overlays ------------------------------------
export const START_BTN = { x: 90, y: 470, w: 300, h: 60 };
export const HELP_BTN = { x: 90, y: 546, w: 300, h: 48 };
export const AGAIN_BTN = { x: 490, y: 540, w: 300, h: 56 };

function paintTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6,8,16,0.45)'; ctx.fillRect(0, 0, W, INVENTORY_Y);
  rr(ctx, 56, 92, 470, 522, 18); fill(ctx, 'rgba(14,18,34,0.92)');
  ctx.strokeStyle = '#c9a15c'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, 'THE CLOCKMAKER\u2019S', 291, 158, { size: 34, colour: '#f2e7cb', weight: 'bold' });
  text(ctx, 'LAST HOUR', 291, 204, { size: 52, colour: '#e3c878', weight: 'bold' });
  text(ctx, 'an escape room in one moonlit frame', 291, 244,
    { size: 16.5, colour: '#aab4d4', font: 'italic Georgia, serif' });
  const story = [
    'Maestra Vell has locked her workshop —',
    'and you, her apprentice, inside it.',
    'Three locks guard the door: chain, moon',
    'and gear. The clock has stopped, the safe',
    'is humming, and dawn is one hour away.',
    '',
    'Everything you need is in this room.',
    'Everything in this room is telling the truth.',
  ];
  story.forEach((line, i) => text(ctx, line, 291, 288 + i * 24, { size: 16.5, colour: '#d9cdb2' }));
  bigButton(ctx, START_BTN, '▶  BEGIN THE HOUR');
  rr(ctx, HELP_BTN.x, HELP_BTN.y, HELP_BTN.w, HELP_BTN.h, 11); fill(ctx, '#2c3350');
  ctx.strokeStyle = 'rgba(201,161,92,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'How to play  (H)', HELP_BTN.x + HELP_BTN.w / 2, HELP_BTN.y + HELP_BTN.h / 2 + 1,
    { size: 17, colour: '#e8dcc0' });
  if (game.best) text(ctx, `best escape: ${game.best}`, 291, 622, { size: 14, colour: '#8a94b5' });
}

function paintHelp(ctx) {
  panelBase(ctx, 'How to play', 'A point-and-click escape room. Keyboard works too.');
  const rows = [
    ['Click / tap', 'look at things, open zooms, press keys and dials'],
    ['Inventory bar', 'click an item to select it, then click where it belongs'],
    ['1 – 5', 'select an inventory item by number'],
    ['Tab + Enter', 'cycle the room\u2019s hotspots and activate one'],
    ['← → ↑ ↓', 'choose and turn the drawer dials'],
    ['0 – 9, Enter', 'type the safe keypad code'],
    ['H / M / R', 'help · mute · restart the hour'],
    ['Esc', 'step back from a zoom'],
  ];
  rows.forEach(([key, what], i) => {
    text(ctx, key, 470, 196 + i * 42, { size: 18, colour: '#e3c878', align: 'right', weight: 'bold' });
    text(ctx, what, 500, 196 + i * 42, { size: 18, colour: '#e8dcc0', align: 'left' });
  });
  text(ctx, 'Stuck? The Hint button always knows the next step — it only costs score.',
    640, 548, { size: 16, colour: '#aab4d4', font: 'italic Georgia, serif' });
}

function paintVictory(ctx, game) {
  ctx.fillStyle = 'rgba(40,26,18,0.35)'; ctx.fillRect(0, 0, W, INVENTORY_Y);
  rr(ctx, 340, 96, 600, 512, 18); fill(ctx, 'rgba(20,16,28,0.94)');
  ctx.strokeStyle = '#e3c878'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '☀  DAWN, AND OUT', 640, 156, { size: 40, colour: '#f7d9a0', weight: 'bold' });
  const stars = game.finalScore ? game.finalScore.stars : 1;
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 212, { size: 44, colour: '#e3c878' });
  const mm = String(Math.floor(game.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(game.elapsed % 60)).padStart(2, '0');
  const lines = [
    `You slipped out in ${mm}:${ss}, as the rooftops turned gold.`,
    'Moth the cat watched you go, unimpressed,',
    'which from Moth is practically applause.',
    '',
    `hints used ${game.hintsUsed}   ·   wrong codes ${game.wrongTries}   ·   cat pets ${game.catPets}`,
    `score ${game.finalScore ? game.finalScore.score : 0}`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 272 + i * 34,
    { size: i === 5 ? 26 : 18, colour: i === 5 ? '#e3c878' : '#e8dcc0',
      weight: i === 5 ? 'bold' : '', font: i < 3 ? 'italic Georgia, serif' : 'Georgia, serif' }));
  bigButton(ctx, AGAIN_BTN, '↺  PLAY AGAIN');
}

// ---- one frame ------------------------------------------------------------
export function drawScene(ctx, game, t, hover, mouse) {
  const dawn = game.screen === 'victory';
  paintWalls(ctx, dawn);
  paintWindow(ctx, t, dawn);
  paintBookshelf(ctx);
  paintClock(ctx, 754, 150, 56);
  paintPlaque(ctx);
  paintWorkbench(ctx, game, t);
  paintVent(ctx, game);
  paintSafe(ctx, game);
  paintDoor(ctx, game, dawn);
  paintCat(ctx, t);
  // drifting dust in the moonbeam
  ctx.fillStyle = 'rgba(240,232,205,0.5)';
  for (let i = 0; i < 26; i++) {
    const dx = 470 + seeded(i + 60) * 320 + Math.sin(t * 0.4 + i) * 12;
    const dy = 180 + ((seeded(i + 80) * 420 + t * 9) % 440);
    ctx.globalAlpha = 0.12 + 0.25 * seeded(i + 3);
    ctx.beginPath(); ctx.arc(dx, dy, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (game.screen === 'room' && !game.view) paintHover(ctx, hover, mouse);
  paintInventory(ctx, game);
  if (game.screen === 'title') paintTitle(ctx, game);
  else if (game.screen === 'victory') paintVictory(ctx, game);
  else {
    if (game.view) paintZoom(ctx, game, t);
    if (game.screen === 'help') paintHelp(ctx);
    paintHud(ctx, game, hover && hover.topButton ? hover.id : null);
  }
}
