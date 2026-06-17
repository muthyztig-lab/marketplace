// Generates a hand-drawn style Excalidraw architecture diagram (Ukrainian labels,
// columns Клієнт / Сервер / Зовнішнє, simple drawn icons).
// Run: node scripts/gen-architecture.mjs  ->  zxckys-architecture.excalidraw
import { writeFileSync } from 'node:fs';

const rnd = () => Math.floor(Math.random() * 2 ** 31);
const els = [];
let n = 0;
const nid = (p) => `${p}_${n++}`;

const INK = '#1e1e1e';
const BLUE = '#1971c2';
const GREEN = '#2f9e44';
const VIOLET = '#9c36b5';
const ORANGE = '#e8590c';
const GRAY = '#868e96';

function base(extra) {
  return {
    angle: 0, strokeColor: INK, backgroundColor: 'transparent', fillStyle: 'solid',
    strokeWidth: 1.5, strokeStyle: 'solid', roughness: 1.2, opacity: 100,
    groupIds: [], frameId: null, roundness: { type: 3 }, seed: rnd(),
    version: 1, versionNonce: rnd(), isDeleted: false, boundElements: [],
    updated: Date.now(), link: null, locked: false, ...extra,
  };
}

function rect(x, y, w, h, o = {}) {
  els.push(base({ id: nid('r'), type: 'rectangle', x, y, width: w, height: h, ...o }));
}
function ellipse(x, y, w, h, o = {}) {
  els.push(base({ id: nid('e'), type: 'ellipse', x, y, width: w, height: h, roundness: null, ...o }));
}
function line(x, y, pts, o = {}) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  els.push(base({
    id: nid('l'), type: 'line', x, y,
    width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys),
    points: pts, roundness: { type: 2 }, lastCommittedPoint: null, ...o,
  }));
}
function txt(x, y, text, o = {}) {
  const size = o.fontSize || 16;
  const lines = text.split('\n');
  const w = Math.max(...lines.map(l => l.length)) * size * 0.55;
  els.push(base({
    id: nid('t'), type: 'text', x, y, width: w, height: lines.length * size * 1.25,
    text, fontSize: size, fontFamily: 1, textAlign: o.textAlign || 'left',
    verticalAlign: 'top', containerId: null, originalText: text, lineHeight: 1.25,
    roundness: null, strokeColor: o.strokeColor || INK, backgroundColor: 'transparent',
    ...o,
  }));
}
// node: rounded box + centered bound hand-drawn label
function node(x, y, w, h, text, o = {}) {
  const id = nid('node');
  const tid = id + '_t';
  els.push(base({
    id, type: 'rectangle', x, y, width: w, height: h,
    strokeColor: o.strokeColor || INK, backgroundColor: o.backgroundColor || '#ffffff',
    boundElements: [{ type: 'text', id: tid }], strokeWidth: o.strokeWidth || 1.5,
    strokeStyle: o.strokeStyle || 'solid',
  }));
  const size = o.fontSize || 15;
  const lines = text.split('\n');
  els.push(base({
    id: tid, type: 'text', x: x + 6, y: y + h / 2 - (lines.length * size * 1.25) / 2,
    width: w - 12, height: lines.length * size * 1.25,
    text, fontSize: size, fontFamily: 1, textAlign: 'center', verticalAlign: 'middle',
    containerId: id, originalText: text, lineHeight: 1.25, roundness: null,
    strokeColor: o.textColor || INK, backgroundColor: 'transparent',
  }));
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
}
// dashed grouping container
function group(x, y, w, h, color) {
  rect(x, y, w, h, { strokeColor: color, backgroundColor: '#ffffff', strokeStyle: 'dashed', strokeWidth: 1.5, opacity: 100 });
}
function arrow(x1, y1, x2, y2, o = {}) {
  els.push(base({
    id: nid('a'), type: 'arrow', x: x1, y: y1, width: x2 - x1, height: y2 - y1,
    strokeColor: o.strokeColor || INK, strokeWidth: o.strokeWidth || 1.5,
    strokeStyle: o.strokeStyle || 'solid', roundness: { type: 2 },
    points: [[0, 0], [x2 - x1, y2 - y1]], lastCommittedPoint: null,
    startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: 'arrow',
  }));
  if (o.label) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    txt(mx - o.label.length * 4, my - 9, o.label, { fontSize: 13, strokeColor: o.strokeColor || GRAY, backgroundColor: '#ffffff', textAlign: 'center' });
  }
}

/* ---------------- ICONS (simple hand-drawn shapes) ---------------- */
function iconPerson(x, y, c = INK) {
  ellipse(x + 12, y, 22, 22, { strokeColor: c });            // head
  line(x, y + 50, [[0, 0], [4, -22], [28, -22], [32, 0]], { strokeColor: c }); // shoulders
}
function iconPhone(x, y, c = INK) {
  rect(x, y, 56, 96, { strokeColor: c, roundness: { type: 3 } });
  line(x + 20, y + 8, [[0, 0], [16, 0]], { strokeColor: c }); // speaker
  ellipse(x + 24, y + 84, 8, 8, { strokeColor: c });         // home btn
}
function iconAtom(x, y, c = BLUE) {
  ellipse(x + 10, y + 10, 8, 8, { strokeColor: c, backgroundColor: c, fillStyle: 'solid' });
  ellipse(x - 8, y + 6, 40, 16, { strokeColor: c });
  ellipse(x - 8, y + 6, 40, 16, { strokeColor: c, angle: 1.05 });
  ellipse(x - 8, y + 6, 40, 16, { strokeColor: c, angle: 2.1 });
}
function iconTriangle(x, y, c = INK) { // Vercel mark
  line(x, y + 26, [[0, 0], [16, -26], [32, 0], [0, 0]], { strokeColor: c, backgroundColor: c, fillStyle: 'solid' });
}
function iconBolt(x, y, c = GREEN) { // Supabase / realtime
  line(x + 12, y, [[0, 0], [-10, 18], [2, 18], [-4, 32], [12, 10], [2, 10], [10, 0]], { strokeColor: c, backgroundColor: c, fillStyle: 'solid' });
}
function iconLock(x, y, c = INK) {
  rect(x, y + 12, 28, 22, { strokeColor: c, roundness: { type: 3 } });
  line(x + 6, y + 12, [[0, 0], [0, -6], [16, -6], [16, 0]], { strokeColor: c }); // shackle
}
function iconDb(x, y, c = INK) {
  ellipse(x, y, 44, 14, { strokeColor: c });
  line(x, y + 7, [[0, 0], [0, 30]], { strokeColor: c });
  line(x + 44, y + 7, [[0, 0], [0, 30]], { strokeColor: c });
  ellipse(x, y + 30, 44, 14, { strokeColor: c });
}
function iconFolder(x, y, c = INK) {
  line(x, y + 6, [[0, 0], [2, -6], [16, -6], [20, 0]], { strokeColor: c });
  rect(x, y + 4, 44, 30, { strokeColor: c, roundness: { type: 3 } });
}
function iconChat(x, y, c = INK) {
  rect(x, y, 44, 30, { strokeColor: c, roundness: { type: 3 } });
  line(x + 10, y + 30, [[0, 0], [0, 10], [12, 0]], { strokeColor: c });
}
function iconCard(x, y, c = INK) {
  rect(x, y, 48, 32, { strokeColor: c, roundness: { type: 3 } });
  line(x, y + 10, [[0, 0], [48, 0]], { strokeColor: c });
}
function iconMail(x, y, c = INK) {
  rect(x, y, 48, 32, { strokeColor: c, roundness: { type: 3 } });
  line(x, y + 2, [[0, 0], [24, 18], [48, 0]], { strokeColor: c });
}

/* ---------------- TITLE ---------------- */
txt(440, 24, 'Marketplace — архітектура сайту', { fontSize: 28, strokeColor: INK });
line(440, 64, [[0, 0], [470, 0]], { strokeColor: BLUE, strokeWidth: 2 });

/* column separators */
line(408, 80, [[0, 0], [0, 700]], { strokeColor: '#ced4da', strokeStyle: 'dashed', strokeWidth: 1.5, roundness: null });
line(1008, 80, [[0, 0], [0, 700]], { strokeColor: '#ced4da', strokeStyle: 'dashed', strokeWidth: 1.5, roundness: null });

/* column headers */
txt(150, 92, 'Клієнт', { fontSize: 24, strokeColor: BLUE });
txt(640, 92, 'Сервер', { fontSize: 24, strokeColor: GREEN });
txt(1060, 92, 'Зовнішнє', { fontSize: 24, strokeColor: VIOLET });

/* ---------------- COLUMN 1 — КЛІЄНТ ---------------- */
iconPerson(70, 165, INK);
txt(58, 230, 'Користувач', { fontSize: 15 });
iconPhone(235, 150, INK);
txt(225, 255, 'Браузер', { fontSize: 15 });
arrow(150, 195, 232, 195, {});

const spa = { x: 45, y: 295, w: 335, h: 305 };
group(spa.x, spa.y, spa.w, spa.h, BLUE);
iconAtom(78, 320, BLUE);
txt(105, 312, 'React SPA · Vite', { fontSize: 17, strokeColor: BLUE });
// three mini screens
const screens = [
  { x: 62, cap: 'Головна\nПошук' },
  { x: 166, cap: 'Оголошення\nЧат' },
  { x: 270, cap: 'Профіль\nПост Ad' },
];
for (const s of screens) {
  rect(s.x, 360, 92, 150, { strokeColor: INK, roundness: { type: 3 } });
  rect(s.x + 12, 372, 68, 34, { strokeColor: GRAY, backgroundColor: '#e7f5ff', roundness: { type: 3 } });
  rect(s.x + 12, 414, 68, 12, { strokeColor: GRAY, roundness: { type: 3 } });
  rect(s.x + 12, 432, 68, 12, { strokeColor: GRAY, roundness: { type: 3 } });
  rect(s.x + 12, 458, 44, 16, { strokeColor: BLUE, backgroundColor: '#d0ebff', roundness: { type: 3 } });
  txt(s.x + 6, 516, s.cap, { fontSize: 12, textAlign: 'center', strokeColor: INK });
}

/* ---------------- COLUMN 2 — СЕРВЕР ---------------- */
// Vercel platform
const vc = { x: 430, y: 135, w: 560, h: 245 };
group(vc.x, vc.y, vc.w, vc.h, INK);
iconTriangle(452, 150, INK);
txt(492, 148, 'Vercel  ·  хостинг + serverless', { fontSize: 16, strokeColor: INK });
const reactBuild = node(452, 185, 250, 52, 'Статика (dist)\nзбірка React', { fontSize: 14, backgroundColor: '#f8f9fa' });
// serverless /api
const apiBox = { x: 452, y: 255, w: 520, h: 110 };
group(apiBox.x, apiBox.y, apiBox.w, apiBox.h, VIOLET);
txt(462, 258, 'Serverless  /api', { fontSize: 14, strokeColor: VIOLET });
const aAi    = node(460, 288, 118, 64, 'ai-support\nAI-чат', { fontSize: 13, strokeColor: VIOLET });
const aCheck = node(588, 288, 122, 64, 'create-\ncheckout', { fontSize: 13, strokeColor: VIOLET });
const aHook  = node(720, 288, 122, 64, 'stripe-\nwebhook', { fontSize: 13, strokeColor: VIOLET });
node(852, 288, 110, 64, 'sitemap\nSEO', { fontSize: 13, strokeColor: VIOLET });

// Supabase platform
const sb = { x: 430, y: 400, w: 560, h: 325 };
group(sb.x, sb.y, sb.w, sb.h, GREEN);
iconBolt(452, 414, GREEN);
txt(488, 414, 'Supabase  ·  backend-as-a-service', { fontSize: 16, strokeColor: GREEN });
const sDb = node(452, 458, 250, 115, '\n\nPostgreSQL + RLS\nlistings · profiles · messages\nreviews · reports · support', { fontSize: 12, strokeColor: GREEN, backgroundColor: '#ebfbee' });
iconDb(553, 470, GREEN);
const sAuth  = node(715, 458, 120, 115, '\n\nAuth\nсесії', { fontSize: 13, strokeColor: GREEN, backgroundColor: '#ebfbee' });
iconLock(761, 476, GREEN);
const sStore = node(848, 458, 122, 115, '\n\nStorage\nфото', { fontSize: 13, strokeColor: GREEN, backgroundColor: '#ebfbee' });
iconFolder(887, 478, GREEN);
const sRt   = node(452, 588, 250, 120, '\nRealtime\nживий чат · відгуки', { fontSize: 13, strokeColor: GREEN, backgroundColor: '#ebfbee' });
iconBolt(566, 600, GREEN);
const sEdge = node(715, 588, 255, 120, '\n\nEdge Function\nsend-notification-email', { fontSize: 12, strokeColor: GREEN, backgroundColor: '#ebfbee' });
iconMail(818, 600, GREEN);

/* ---------------- COLUMN 3 — ЗОВНІШНЄ ---------------- */
const eGroq   = node(1035, 160, 250, 120, '\n\nGroq · LLM (llama 3.3)\nAI-підтримка (тільки англ.)', { fontSize: 13, strokeColor: VIOLET, backgroundColor: '#f3f0ff' });
iconChat(1138, 176, VIOLET);
const eStripe = node(1035, 315, 250, 105, '\n\nStripe\nоплата бустів', { fontSize: 14, strokeColor: ORANGE, backgroundColor: '#fff4e6' });
iconCard(1136, 330, ORANGE);
const eMail   = node(1035, 455, 250, 105, '\n\nEmail / SMTP\nсповіщення', { fontSize: 14, strokeColor: BLUE, backgroundColor: '#e7f5ff' });
iconMail(1136, 470, BLUE);

/* ---------------- ARROWS ---------------- */
arrow(295, 205, vc.x, 200, { strokeColor: INK, label: 'запит сторінки' });
arrow(spa.x + spa.w, 340, apiBox.x, 305, { strokeColor: VIOLET, label: 'fetch /api' });
arrow(spa.x + spa.w, 470, sb.x, 500, { strokeColor: GREEN, label: 'дані / auth / realtime' });
arrow(aAi.cx, aAi.y, eGroq.x, 230, { strokeColor: VIOLET, label: 'AI-запит' });
arrow(aCheck.r, aCheck.cy, eStripe.x, 345, { strokeColor: ORANGE, label: 'оплата' });
arrow(eStripe.x, 395, aHook.r, aHook.cy, { strokeColor: ORANGE, strokeStyle: 'dashed', label: 'webhook' });
arrow(sEdge.r, sEdge.cy, eMail.x, eMail.b - 20, { strokeColor: BLUE, strokeStyle: 'dashed', label: 'сповіщення' });

/* ---------------- BOTTOM NOTES ---------------- */
line(45, 745, [[0, 0], [1240, 0]], { strokeColor: INK, strokeWidth: 1.5, roundness: null });
txt(55, 758,
  '•  Фронтенд і serverless /api задеплоєні на Vercel\n' +
  '•  Supabase: база (PostgreSQL + RLS), авторизація, сховище, realtime-чат\n' +
  '•  AI-підтримка працює через Groq — швидко, безкоштовно, відповідає лише по сайту\n' +
  '•  Оплата бустів — Stripe + webhook, який оновлює статус у базі',
  { fontSize: 15, strokeColor: INK });

/* ---------------- WRITE ---------------- */
const doc = {
  type: 'excalidraw', version: 2, source: 'https://excalidraw.com',
  elements: els, appState: { gridSize: null, viewBackgroundColor: '#ffffff' }, files: {},
};
writeFileSync(new URL('../zxckys-architecture.excalidraw', import.meta.url), JSON.stringify(doc, null, 2));
console.log('Wrote zxckys-architecture.excalidraw with', els.length, 'elements');
