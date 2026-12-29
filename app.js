/* Fonte Club — suivi muscu perso, 100 % local (IndexedDB). */
'use strict';

const APP_NAME = 'Fonte Club';
const APP_ID = 'fonte-club';
const LEGACY_IDS = ['haltere-ego'];
const REPRISE_PLANS = { 2: [0.7, 0.85], 3: [0.65, 0.8, 0.9], 4: [0.6, 0.7, 0.8, 0.9] };
const repriseSteps = () => REPRISE_PLANS[db.repriseWeeks] || REPRISE_PLANS[3];
const BACKUP_REMIND_DAYS = 14;
const STREAK_FOR_LOAD_UP = 2;

const GROUPS = {
  pecs:      { label: 'Pectoraux',       short: 'Pecs',       color: '#e9967a' },
  dos:       { label: 'Dos',             short: 'Dos',        color: '#7fb2ff' },
  epaules:   { label: 'Épaules',         short: 'Épaules',    color: '#b9a3ff' },
  biceps:    { label: 'Biceps',          short: 'Biceps',     color: '#7dd3b0' },
  triceps:   { label: 'Triceps',         short: 'Triceps',    color: '#6fd0d6' },
  avantbras: { label: 'Avant-bras',      short: 'Avant-bras', color: '#a7b0ba' },
  abdos:     { label: 'Abdos',           short: 'Abdos',      color: '#e8c27a' },
  quadri:    { label: 'Quadriceps',      short: 'Quadris',    color: '#ff8a95' },
  ischio:    { label: 'Ischio-jambiers', short: 'Ischios',    color: '#f0a0c8' },
  fessiers:  { label: 'Fessiers',        short: 'Fessiers',   color: '#d9a6e8' },
  mollets:   { label: 'Mollets',         short: 'Mollets',    color: '#c9b48a' },
};

const EQUIPMENT = {
  barre: 'Barre droite + disques', halteres: 'Haltères', banc: 'Banc plat', banc_incl: 'Banc inclinable',
  rack: 'Rack / cage à squat', smith: 'Barre guidée (Smith)', barre_fixe: 'Barre de traction',
  paralleles: 'Barres parallèles (dips)', poulie_haute: 'Poulie haute', poulie_basse: 'Poulie basse', poulie_double: 'Double poulie (vis-à-vis)',
  pec_deck: 'Butterfly (pec deck)', leg_ext: 'Leg extension', leg_curl: 'Leg curl', presse: 'Presse à cuisses',
  hack: 'Hack squat', mollets_machine: 'Machine à mollets', roue: 'Roue abdominale',
};

/* ---------------- Icônes (traits, style Lucide) ---------------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  chart: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  save: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 5h16"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L3 18l3 3 6.2-6.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-2.5z"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

/* ---------------- IndexedDB ---------------- */
function openDB(name) {
  return new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function txOn(d, store, mode, fn) {
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  });
}
const idb = {
  _db: null,
  async d() { return this._db || (this._db = await openDB(APP_ID)); },
  async get(s, k) { return txOn(await this.d(), s, 'readonly', st => st.get(k)); },
  async set(s, k, v) { return txOn(await this.d(), s, 'readwrite', st => st.put(v, k)); },
  async del(s, k) { return txOn(await this.d(), s, 'readwrite', st => st.delete(k)); },
  async keys(s) { return txOn(await this.d(), s, 'readonly', st => st.getAllKeys()); },
  async clear(s) { return txOn(await this.d(), s, 'readwrite', st => st.clear()); },
};
async function migrateLegacy() {
  for (const name of LEGACY_IDS) {
    try {
      if (indexedDB.databases) { const list = await indexedDB.databases(); if (!list.some(x => x.name === name)) continue; }
      const old = await openDB(name);
      const data = await txOn(old, 'kv', 'readonly', s => s.get('db'));
      if (!data) { old.close(); continue; }
      const keys = await txOn(old, 'photos', 'readonly', s => s.getAllKeys());
      for (const k of keys) await idb.set('photos', k, await txOn(old, 'photos', 'readonly', s => s.get(k)));
      old.close();
      return data;
    } catch (_) {}
  }
  return null;
}

/* ---------------- État ---------------- */
const DEFAULT_DB = () => ({
  version: 3,
  programId: 'delavier-5j',
  cursors: {},          // "programId|split" -> index dans la rotation effective
  targets: {},
  tips: {},
  logs: [],
  current: null,
  reprise: { active: false, start: null },
  repriseWeeks: 3,      // durée du mode reprise (2, 3 ou 4 semaines)
  step: 1,
  split: 3,             // séances courtes : nb max d'exercices par séance (0 = séances complètes)
  lastExport: null,
  customPrograms: {},
  equipment: Object.fromEntries(Object.keys(EQUIPMENT).map(k => [k, true])),
  equipSetup: false,
  overrides: {},
  swaps: {},
  units: {},            // exId -> 'kg' | 'niv' (niveaux de la machine)
  adjust: {},           // exId -> { sets: delta } (décisions du coach)
  profile: { age: '', height: '', weight: '', goal: 'Reprendre ma masse et prendre du muscle' },
  cap: null,            // { month, items[{title, detail}], sessionsTarget, summary }
  coachPending: null,   // réponse du coach en attente de validation
  bilans: {},           // 'YYYY-MM' -> date du bilan
});

let db = DEFAULT_DB();
let BUILTIN = {}, CATALOG = {};
let photoCache = {};
let wakeLock = null, swReg = null;

async function save() { await idb.set('kv', 'db', db); }

/* ---------------- Utilitaires ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const fmtDay = s => parseDay(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const round05 = x => Math.round(x * 2) / 2;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const dot = g => `<i class="dot" style="background:${GROUPS[g]?.color || '#888'}"></i>`;

function allPrograms() { return { ...BUILTIN, ...db.customPrograms }; }
function prog() { const p = allPrograms(); return p[db.programId] || Object.values(p)[0]; }
function allExercises() { const out = { ...CATALOG }; Object.values(allPrograms()).forEach(p => Object.assign(out, p.exercises || {})); return out; }
function exo(id) { return CATALOG[id] || allExercises()[id] || { name: id, group: 'abdos', pattern: '', req: [], page: null, eq: 'charge', tips: '' }; }
function isPdc(id) { return exo(id).eq === 'pdc'; }
function unit(id) { return exo(id).unit === 's' ? 's' : ''; }
const LEVEL_MAX = 12;
const STREAK_FOR_LEVEL = 3;
const MACHINE_EQ = ['smith', 'poulie_haute', 'poulie_basse', 'poulie_double', 'pec_deck', 'leg_ext', 'leg_curl', 'presse', 'hack', 'mollets_machine'];
function isMachine(id) { return (exo(id).req || []).some(r => MACHINE_EQ.includes(r)); }
function isLvl(id) { return db.units[id] === 'niv'; }
function unitOf(id) { return isLvl(id) ? 'niv' : 'kg'; }
function normLoad(id, v) { return isLvl(id) ? Math.max(1, Math.min(LEVEL_MAX, Math.round(v))) : round05(v); }

/* ---------------- Plan effectif (séances courtes) ----------------
   Mode « séances courtes » : chaque séance du programme est découpée en parties de N exercices max,
   les jours de repos disparaissent (tu t'entraînes quand tu veux, l'ordre est garanti). */
const planCache = new Map();
function planOf(p = prog(), split = db.split) {
  const key = p.id + '|' + split;
  if (planCache.has(key)) return planCache.get(key);
  const sessions = {}, rotation = [];
  for (const sid of p.rotation) {
    if (sid === 'rest') { if (!split) rotation.push('rest'); continue; }
    const s = p.sessions[sid];
    const ex = s.exercises.map((it, i) => ({ ...it, srcIdx: i }));
    if (!split || ex.length <= split) {
      if (!sessions[sid]) sessions[sid] = { name: s.name, base: sid, baseName: s.name, part: 1, parts: 1, exercises: ex };
      rotation.push(sid);
      continue;
    }
    const parts = Math.ceil(ex.length / split), size = Math.floor(ex.length / parts), extra = ex.length % parts;
    let at = 0;
    for (let k = 0; k < parts; k++) {
      const n = size + (k < extra ? 1 : 0), chunk = ex.slice(at, at + n); at += n;
      const id = `${sid}~${k}`;
      if (!sessions[id]) {
        const gs = [...new Set(chunk.map(c => exo(c.ex).group))].map(g => GROUPS[g]?.short || g);
        sessions[id] = { name: gs.join(' · '), base: sid, baseName: s.name, part: k + 1, parts, exercises: chunk };
      }
      rotation.push(id);
    }
  }
  const out = { rotation, sessions };
  planCache.set(key, out);
  return out;
}
function curKey() { return prog().id + '|' + db.split; }
function cursor() { return db.cursors[curKey()] || 0; }
function setCursor(n) { const L = planOf().rotation.length; db.cursors[curKey()] = ((n % L) + L) % L; }
function stepAt(o = 0) { const r = planOf().rotation; return r[(cursor() + o) % r.length]; }
function sessionOf(sid, programId) { const p = programId ? allPrograms()[programId] : prog(); return planOf(p).sessions[sid]; }
function sessionTitle(s) { return s.parts > 1 ? s.name : s.name; }
function sessionOver(s) { return s.parts > 1 ? `${s.baseName} — partie ${s.part}/${s.parts}` : ''; }
function sessionLogName(s) { return s.parts > 1 ? `${s.name} (${s.part}/${s.parts})` : s.name; }

/* ---------------- Matériel & variantes ---------------- */
function missingEquip(id) { return (exo(id).req || []).filter(r => db.equipment[r] === false); }
function available(id) { return id in db.overrides ? db.overrides[id] : missingEquip(id).length === 0; }
function candidates(origId, exclude = new Set()) {
  const o = exo(origId), all = allExercises(), ids = Object.keys(all);
  const list = [...(o.alt || []), ...ids.filter(k => all[k].pattern && all[k].pattern === o.pattern), ...ids.filter(k => all[k].group === o.group)];
  return [...new Set(list)].filter(k => k !== origId && available(k) && !exclude.has(k));
}
function resolveSession(sid, programId = prog().id) {
  const s = sessionOf(sid, programId), used = new Set();
  const plan = s.exercises.map(it => {
    const key = `${programId}:${s.base}:${it.srcIdx}`, sw = db.swaps[key];
    if (sw) { used.add(sw); return { ...it, ex: sw, orig: it.ex, key, swapped: true }; }
    if (available(it.ex)) { used.add(it.ex); return { ...it, orig: it.ex, key }; }
    return { ...it, orig: it.ex, key, pending: true };
  });
  return plan.map(x => {
    if (!x.pending) return x;
    const c = candidates(x.orig, used)[0];
    if (c) { used.add(c); return { ...x, ex: c, pending: undefined, sub: true }; }
    return { ...x, pending: undefined, missing: true };
  }).map(x => {
    const d = (db.adjust[x.ex] && db.adjust[x.ex].sets) || 0;
    return d ? { ...x, sets: x.sets.map(v => Math.max(1, Math.min(10, v + d))), adjusted: d } : x;
  });
}
const groupsOfItems = items => [...new Set(items.map(e => exo(e.ex).group))];

/* ---------------- Charges, reprise, progression ---------------- */
function repriseWeek() { return Math.floor(daysBetween(db.reprise.start, dayStr()) / 7); }
function repriseFactor() {
  const r = db.reprise; if (!r.active || !r.start) return 1;
  const w = repriseWeek(); return w >= repriseSteps().length ? 1 : repriseSteps()[Math.max(0, w)];
}
function checkRepriseEnd() {
  if (db.reprise.active && db.reprise.start && repriseWeek() >= repriseSteps().length) { db.reprise.active = false; return true; }
  return false;
}
function baseLoad(id) { const t = db.targets[id]; return t && t.load != null ? t.load : null; }
function effLoad(id) { const b = baseLoad(id); return b == null ? null : normLoad(id, b * repriseFactor()); }
function loadLabel(load, id) {
  const n = load == null || load === '' ? null : Number(load);
  if (isLvl(id)) return n == null || !isFinite(n) ? 'Niv. —' : `Niv. ${n}`;
  if (isPdc(id)) return !n ? 'PDC' : `PDC +${n}`;
  return n == null || !isFinite(n) ? '— kg' : `${n} kg`;
}
function setsCount(it) { return repriseFactor() < 1 ? it.sets[0] : it.sets[1]; }
function setsLabel(it) { const [a, b] = it.sets.map(Number); return repriseFactor() < 1 ? String(a) : (a === b ? String(a) : `${a}–${b}`); }
function repsLabel(it, id) { const [a, b] = it.reps.map(Number); return (a === b ? String(a) : `${a}→${b}`) + unit(id); }
function loadIncrement(id) {
  if (isLvl(id)) return 1;
  const e = exo(id);
  return (['quadri', 'ischio', 'fessiers'].includes(e.group) || ['hinge', 'squat'].includes(e.pattern)) ? db.step * 2 : db.step;
}
function exHistory(id) {
  return db.logs.filter(l => l.type === 'session').flatMap(l => l.results.filter(r => r.ex === id && r.status !== 'none').map(r => ({ ...r, day: l.day })));
}
function suggestion(id) {
  if (repriseFactor() < 1) return null;
  const base = baseLoad(id); if (base == null) return null;
  const hist = exHistory(id), u = unitOf(id); let streak = 0;
  for (let k = hist.length - 1; k >= 0; k--) {
    const r = hist[k], ok = r.status === 'done' || (r.status === 'up' && r.kind === 'reps');
    if (ok && r.load === base && (r.unit || 'kg') === u) streak++; else break;
  }
  if (isLvl(id)) {
    if (streak < STREAK_FOR_LEVEL) return null;
    if (base >= LEVEL_MAX) return { text: `Niveau maximum atteint : continue de monter les reps.`, load: null };
    return { text: `${streak} séances validées au niveau ${base}. Tente le <b>niveau ${base + 1}</b> sur la 1re série, garde le ${base} pour les suivantes.`, load: base + 1 };
  }
  if (streak < STREAK_FOR_LOAD_UP) return null;
  if (isPdc(id) && !base) return { text: `${streak} séances validées : ajoute 1–2 reps par série, ou un lest léger.`, load: null };
  const nl = round05(base + loadIncrement(id));
  return { text: `${streak} séances validées à ${loadLabel(base, id)}. Passe à <b>${loadLabel(nl, id)}</b>.`, load: nl };
}

/* ---------------- Repos automatiques (mode séances complètes uniquement) ---------------- */
function lastActivityDay() { for (let i = db.logs.length - 1; i >= 0; i--) if (db.logs[i].day) return db.logs[i].day; return null; }
function todayLog() { const t = dayStr(); return db.logs.filter(l => l.day === t); }
function autoRest() {
  if (db.current || db.split) return false;
  const today = dayStr(), last = lastActivityDay();
  if (last === today) return false;
  let changed = false, missed = last ? Math.max(0, daysBetween(last, today) - 1) : 0;
  while (stepAt() === 'rest' && missed > 0) { setCursor(cursor() + 1); missed--; changed = true; }
  if (stepAt() === 'rest' && last) {
    db.logs.push({ id: uid(), day: today, at: Date.now(), type: 'rest', programId: prog().id });
    setCursor(cursor() + 1); changed = true;
  }
  return changed;
}

/* ---------------- Images ---------------- */
async function photoURL(id) {
  if (id in photoCache) return photoCache[id];
  const blob = await idb.get('photos', id);
  photoCache[id] = blob ? URL.createObjectURL(blob) : null;
  return photoCache[id];
}
async function compressImage(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.8));
}
let photoTarget = null;
function pickPhoto(id, camera) { photoTarget = id; const inp = $(camera ? '#file-photo-cam' : '#file-photo-gal'); inp.value = ''; inp.click(); }
async function onPhotoFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f || !photoTarget) return;
  await idb.set('photos', photoTarget, await compressImage(f));
  if (photoCache[photoTarget]) URL.revokeObjectURL(photoCache[photoTarget]);
  delete photoCache[photoTarget]; photoTarget = null;
  rerenderInPlace();
}
async function photoMenu(id) {
  const has = await photoURL(id), e = exo(id);
  const r = await dialog(`
    <h3>Image — ${h(e.name)}</h3>
    <p class="mut">Ta photo remplace l'illustration par défaut.${e.page ? ` Astuce : la planche du livre est p. ${h(e.page)}.` : ''}</p>
    <div class="stack" style="margin-top:14px">
      <button class="full btn-primary" value="cam">${ic('camera')} Prendre une photo</button>
      <button class="full" value="gal">${ic('image')} Choisir dans la galerie</button>
      ${has ? `<button class="full btn-danger" value="del">${ic('trash')} Revenir à l'illustration</button>` : ''}
      <button class="full btn-ghost" value="">Annuler</button>
    </div>`);
  if (r === 'cam' || r === 'gal') pickPhoto(id, r === 'cam');
  if (r === 'del') { await idb.del('photos', id); delete photoCache[id]; rerenderInPlace(); }
}
function mediaBlock(id, url) {
  const e = exo(id);
  const cam = `<button type="button" class="cam" data-act="photo" data-id="${h(id)}" aria-label="Changer l'image">${ic('camera', 's')}</button>`;
  if (url) return `<div class="media"><img src="${url}" alt="">${cam}</div>`;
  if (e.img) {
    const b = e.img > 1 ? `<img class="b" src="img/${h(id)}-1.jpg" alt="" loading="lazy">` : '';
    return `<div class="media ${e.img > 1 ? 'anim' : ''}"><img src="img/${h(id)}-0.jpg" alt="">${b}${cam}</div>`;
  }
  return `<div class="glass noimg" data-act="photo" data-id="${h(id)}">${ic('image')}<span class="grow">Ajouter une image</span>${e.page ? `<span>${ic('book', 's')} p. ${h(e.page)}</span>` : ''}</div>`;
}

/* ---------------- Dialogues ---------------- */
function dialog(html, onOpen) {
  const d = $('#dlg'), body = $('#dlg-body');
  body.innerHTML = html;
  return new Promise(res => {
    const close = () => { d.removeEventListener('close', close); res(d.returnValue); };
    d.returnValue = ''; d.addEventListener('close', close); d.showModal();
    const r = d.getBoundingClientRect();
    d.style.transformOrigin = lastPt && Date.now() - lastPt.t < 1500 ? `${lastPt.x - r.left}px ${lastPt.y - r.top}px` : '50% 50%';
    d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop');
    onOpen && onOpen(body);
  });
}
function confirmDlg(title, text, okLabel = 'OK', danger = false) {
  return dialog(`<h3>${title}</h3><p class="mut">${text}</p>
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button>
    <button class="${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${okLabel}</button></div>`).then(r => r === 'ok');
}
function alertDlg(text) { return dialog(`<p>${text}</p><div class="dlg-actions"><button class="btn-primary" value="ok">OK</button></div>`); }
async function loadDialog(title, id, initial, withReps) {
  const pdc = isPdc(id), lv = isLvl(id), stp = lv ? 1 : db.step;
  const r = await dialog(`
    <h3>${h(title)}</h3>
    <p class="mut">${h(exo(id).name)}${lv ? ` — niveau de la pile (1 à ${LEVEL_MAX})` : pdc ? ' — lest en kg (0 = poids du corps)' : ''}</p>
    <div class="stepper">
      <button type="button" data-d="-1" aria-label="Moins">−</button>
      <input type="number" inputmode="${lv ? 'numeric' : 'decimal'}" step="${lv ? 1 : 0.5}" id="ld" value="${initial ?? ''}" placeholder="${lv ? 'niveau' : 'kg'}">
      <button type="button" data-d="1" aria-label="Plus">+</button>
    </div>
    ${withReps ? `<label>${unit(id) ? 'Secondes' : 'Reps'} faites (optionnel, ex. 12-10-8-8)</label><input id="rp" inputmode="text">` : ''}
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button><button class="btn-primary" value="ok">Valider</button></div>`, body => {
      body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
        const i = $('#ld', body), v = (parseFloat(i.value) || (lv ? 0 : 0)) + Number(b.dataset.d) * stp;
        i.value = lv ? Math.max(1, Math.min(LEVEL_MAX, Math.round(v))) : Math.max(0, round05(v)); vib(10);
      });
    });
  if (r !== 'ok') return null;
  const v = parseFloat($('#ld').value);
  return { load: isNaN(v) ? (pdc && !lv ? 0 : null) : normLoad(id, v), reps: withReps ? ($('#rp').value || '').trim() : '' };
}
async function repsDialog(id, it) {
  const u = unit(id) ? 'secondes' : 'reps';
  const r = await dialog(`
    <h3>Plus de ${u}, même charge</h3>
    <p class="mut">${h(exo(id).name)} · objectif ${setsLabel(it)} × ${repsLabel(it, id)}</p>
    <label>${u[0].toUpperCase() + u.slice(1)} faites par série</label>
    <input id="rp" inputmode="text" placeholder="ex. 12-11-10-9">
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button><button class="btn-primary" value="ok">Valider</button></div>`);
  return r === 'ok' ? ($('#rp').value || '').trim() : null;
}

/* ---------------- Séance ---------------- */
function startSession(sid) {
  db.current = { programId: prog().id, sessionId: sid, split: db.split, startedAt: Date.now(), items: resolveSession(sid), results: {} };
  save(); location.hash = '#/run/0';
}
function curSession() { const c = db.current; return planOf(allPrograms()[c.programId], c.split ?? db.split).sessions[c.sessionId]; }
function curItems() { const c = db.current; if (!c.items) c.items = resolveSession(c.sessionId, c.programId); return c.items; }
async function askUnit(id) {
  const r = await dialog(`<h3>Comment fais-tu cet exercice ?</h3>
    <p class="mut">${h(exo(id).name)} · choix mémorisé, modifiable dans Réglages, Exercices.</p>
    <div class="stack" style="margin-top:14px">
      <button class="full choice" value="niv">${ic('sliders')}<span>Machine à niveaux<small>Pile graduée de 1 à ${LEVEL_MAX}</small></span></button>
      <button class="full choice" value="kg">${ic('tool')}<span>En kilos<small>Haltères, barre, disques</small></span></button>
      <button class="full btn-ghost" value="">Annuler</button>
    </div>`);
  if (!r) return false;
  db.units[id] = r; await save(); return true;
}
let undoState = null;
async function mark(i, status) {
  const cur = db.current, it = curItems()[i], id = it.ex;
  if (isMachine(id) && !(id in db.units) && baseLoad(id) == null) { if (!await askUnit(id)) return; }
  const f = repriseFactor(), eff = effLoad(id);
  const prevTarget = db.targets[id] ? { ...db.targets[id] } : null, prevRes = cur.results[i];
  const res = { ex: id, status, load: eff, reps: '', sets: setsCount(it), unit: unitOf(id) };
  if (status === 'done') {
    if (eff == null && !(isPdc(id) && !isLvl(id))) {
      const r = await loadDialog(isLvl(id) ? 'Niveau utilisé ?' : 'Charge utilisée ?', id, '', false); if (!r) return;
      res.load = r.load; if (r.load != null) db.targets[id] = { load: normLoad(id, r.load / f) };
    } else if (eff == null) res.load = 0;
  } else if (status === 'up') {
    const kind = await dialog(`
      <h3>Qu'est-ce qui a progressé ?</h3>
      <p class="mut">D'abord les reps jusqu'au haut de la fourchette, ensuite la charge.</p>
      <div class="stack" style="margin-top:14px">
        <button class="full choice" value="reps">${ic('repeat')}<span>Plus de reps<small>Même charge</small></span></button>
        <button class="full choice" value="load">${ic('up')}<span>${isLvl(id) ? 'Niveau supérieur' : 'Plus lourd'}<small>Nouvelle charge de référence</small></span></button>
        <button class="full btn-ghost" value="">Annuler</button>
      </div>`);
    if (!kind) return;
    res.kind = kind;
    if (kind === 'reps') {
      const reps = await repsDialog(id, it); if (reps == null) return;
      res.reps = reps; res.load = eff ?? (isPdc(id) && !isLvl(id) ? 0 : null);
    } else {
      const r = await loadDialog(isLvl(id) ? 'Nouveau niveau' : 'Nouvelle charge', id, eff == null ? '' : normLoad(id, eff + loadIncrement(id)), true); if (!r) return;
      res.load = r.load; res.reps = r.reps;
      const b = baseLoad(id);
      if (r.load != null) { if (f < 1) { if (b == null || r.load > b) db.targets[id] = { load: r.load }; } else db.targets[id] = { load: r.load }; }
    }
  } else if (status === 'down') {
    const r = await loadDialog(isLvl(id) ? 'Moins que prévu — niveau fait' : 'Moins que prévu — charge faite', id, eff ?? '', true); if (!r) return;
    res.load = r.load; res.reps = r.reps;
    if (baseLoad(id) == null && r.load != null) db.targets[id] = { load: normLoad(id, r.load / f) };
  }
  // record personnel : meilleure charge jamais faite sur cet exercice (même unité)
  const past = exHistory(id).filter(r => r.load != null && (r.unit || 'kg') === res.unit);
  if (status !== 'down' && res.load != null && past.length && res.load > Math.max(...past.map(r => r.load))) res.pr = true;
  cur.results[i] = res;
  vib(res.pr ? [20, 30, 20, 30, 40] : status === 'up' ? [20, 40, 20] : 25);
  flash(status);
  await save();
  undoState = { i, id, prevTarget, prevRes };
  location.hash = i + 1 < curItems().length ? `#/run/${i + 1}` : '#/end';
  const lbl = { done: 'Fait', up: 'Mieux', down: 'Moins' }[status];
  toast(`${res.pr ? 'Record ! ' : ''}${lbl} · ${exo(id).name}`, 'Annuler', undoMark);
}
async function undoMark() {
  const u = undoState; undoState = null;
  if (!u || !db.current) return;
  if (u.prevRes) db.current.results[u.i] = u.prevRes; else delete db.current.results[u.i];
  if (u.prevTarget) db.targets[u.id] = u.prevTarget; else delete db.targets[u.id];
  await save(); location.hash = `#/run/${u.i}`;
}
async function finishSession() {
  const cur = db.current, s = curSession(), items = curItems();
  const results = items.map((it, i) => cur.results[i] || { ex: it.ex, status: 'none', load: null, reps: '', sets: 0 });
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'session', programId: cur.programId, sessionId: cur.sessionId,
    sessionName: sessionLogName(s), reprise: repriseFactor() < 1 ? repriseFactor() : null, results, feel: cleanFeel(cur.feel) });
  db.current = null;
  if (prog().id === cur.programId && (cur.split ?? db.split) === db.split && stepAt() === cur.sessionId) setCursor(cursor() + 1);
  await save(); vib([30, 60, 30, 60, 80]);
  location.hash = '#/';
  toast('Séance enregistrée. Bien joué.');
}
async function skipSession() {
  const sid = stepAt(), s = sessionOf(sid);
  const n = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'skip', programId: prog().id, sessionId: sid, sessionName: sessionLogName(s) });
  setCursor(cursor() + 1); await save(); render();
  toast(`${sessionLogName(s)} sautée${n ? ` (${n + 1}e fois)` : ''}. Elle reste dans l'historique.`);
}
async function swapDialog(i) {
  const cur = db.current, it = curItems()[i], used = new Set(curItems().map(x => x.ex));
  const list = [...new Set([it.orig, ...candidates(it.orig)])].filter(k => k === it.orig || k === it.ex || !used.has(k));
  const r = await dialog(`
    <h3>Variante</h3><p class="mut">Pour « ${h(exo(it.orig).name)} ». Mémorisé pour cette séance.</p>
    <div class="stack" style="max-height:55vh;overflow:auto;margin-top:12px">
      ${list.map(k => `<button class="full choice ${k === it.ex ? 'btn-primary' : ''}" value="${h(k)}">${dot(exo(k).group)}<span>${h(exo(k).name)}<small>${k === it.orig ? 'Original du programme' : h(GROUPS[exo(k).group]?.label || '')}${!available(k) ? ' · matériel manquant' : ''}</small></span></button>`).join('')}
    </div>
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button></div>`);
  if (!r || r === it.ex) return;
  if (r === it.orig && available(r)) delete db.swaps[it.key]; else db.swaps[it.key] = r;
  cur.items[i] = { ...it, ex: r, swapped: r !== it.orig, sub: false, missing: !available(r) };
  delete cur.results[i];
  await save(); rerenderInPlace();
}


/* ---------------- Assainissement des imports (fichiers non fiables) ---------------- */
const str = (v, max = 200) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max);
const num = (v, d = 0, min = 0, max = 1e4) => { const n = Number(v); return isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const idOk = v => typeof v === 'string' && /^[a-z0-9_~\-]{1,64}$/i.test(v);
const pair = (v, min, max) => Array.isArray(v) && v.length === 2 ? [num(v[0], min, min, max), num(v[1], min, min, max)] : null;
function sanitizeExercise(e) {
  return { name: str(e.name, 80) || 'Exercice', group: GROUPS[e.group] ? e.group : 'abdos', pattern: str(e.pattern, 30),
    req: Array.isArray(e.req) ? e.req.filter(r => EQUIPMENT[r]) : [], page: e.page == null ? null : num(e.page, null, 1, 999),
    eq: e.eq === 'pdc' ? 'pdc' : 'charge', tips: str(e.tips, 400), unit: e.unit === 's' ? 's' : undefined, uni: !!e.uni,
    alt: Array.isArray(e.alt) ? e.alt.filter(idOk) : [], img: 0 };
}
function sanitizeProgram(p) {
  const out = { format: 'fonte-club-program', id: idOk(p.id) ? p.id : 'custom-' + uid(), name: str(p.name, 80) || 'Programme', desc: str(p.desc, 300),
    rotation: [], sessions: {}, exercises: {} };
  Object.entries(p.exercises || {}).forEach(([k, v]) => { if (idOk(k) && v && typeof v === 'object') out.exercises[k] = sanitizeExercise(v); });
  Object.entries(p.sessions || {}).forEach(([sid, se]) => {
    if (!idOk(sid) || sid.includes('~') || !se || !Array.isArray(se.exercises)) return;
    const ex = se.exercises.slice(0, 30).map(it => ({ ex: str(it && it.ex, 64), sets: pair(it && it.sets, 1, 20), reps: pair(it && it.reps, 1, 600) }))
      .filter(it => idOk(it.ex) && it.sets && it.reps);
    if (ex.length) out.sessions[sid] = { name: str(se.name, 80) || sid, exercises: ex };
  });
  out.rotation = (Array.isArray(p.rotation) ? p.rotation : []).slice(0, 60).filter(r => r === 'rest' || out.sessions[r]);
  if (!out.rotation.some(r => r !== 'rest')) out.rotation = [];
  return out;
}
function sanitizeResult(r) {
  r = r || {};
  return { ex: idOk(r.ex) ? r.ex : 'inconnu', status: ['done', 'up', 'down', 'none'].includes(r.status) ? r.status : 'none',
    load: r.load == null ? null : num(r.load, null, 0, 1000), reps: str(r.reps, 60), sets: num(r.sets, 0, 0, 20),
    kind: r.kind === 'reps' || r.kind === 'load' ? r.kind : undefined, unit: r.unit === 'niv' ? 'niv' : 'kg', pr: r.pr === true ? true : undefined };
}
function sanitizeDB(d) {
  const o = DEFAULT_DB();
  if (!d || typeof d !== 'object') return o;
  if (idOk(d.programId)) o.programId = d.programId;
  Object.entries(d.cursors || {}).forEach(([k, v]) => { o.cursors[str(k, 100)] = num(v, 0, 0, 1000); });
  Object.entries(d.targets || {}).forEach(([k, v]) => { if (idOk(k) && v) o.targets[k] = { load: v.load == null ? null : num(v.load, null, 0, 1000) }; });
  Object.entries(d.tips || {}).forEach(([k, v]) => { if (idOk(k)) o.tips[k] = str(v, 400); });
  o.logs = (Array.isArray(d.logs) ? d.logs : []).slice(-5000).filter(l => l && /^\d{4}-\d\d-\d\d$/.test(l.day)).map(l => ({
    id: idOk(l.id) ? l.id : uid(), day: l.day, at: num(l.at, 0, 0, 1e14), type: ['session', 'skip', 'rest'].includes(l.type) ? l.type : 'rest',
    programId: str(l.programId, 64), sessionId: str(l.sessionId, 64), sessionName: str(l.sessionName, 120),
    reprise: l.reprise == null ? null : num(l.reprise, null, 0, 1), results: (Array.isArray(l.results) ? l.results : []).slice(0, 40).map(sanitizeResult),
    feel: cleanFeel(l.feel) }));
  o.reprise = d.reprise && d.reprise.active && /^\d{4}-\d\d-\d\d$/.test(d.reprise.start) ? { active: true, start: d.reprise.start } : { active: false, start: null };
  if ([2, 3, 4].includes(d.repriseWeeks)) o.repriseWeeks = d.repriseWeeks;
  o.step = num(d.step, 1, 0.5, 10);
  o.split = [0, 2, 3, 4].includes(d.split) ? d.split : 3;
  o.lastExport = d.lastExport == null ? null : num(d.lastExport, null, 0, 1e14);
  Object.values(d.customPrograms || {}).forEach(p => { if (p && typeof p === 'object') { const c = sanitizeProgram(p); if (c.rotation.length) o.customPrograms[c.id] = c; } });
  Object.keys(EQUIPMENT).forEach(k => { if (d.equipment && typeof d.equipment[k] === 'boolean') o.equipment[k] = d.equipment[k]; });
  o.equipSetup = !!d.equipSetup;
  Object.entries(d.overrides || {}).forEach(([k, v]) => { if (idOk(k) && typeof v === 'boolean') o.overrides[k] = v; });
  Object.entries(d.swaps || {}).forEach(([k, v]) => { if (typeof k === 'string' && k.length < 200 && idOk(v)) o.swaps[k] = v; });
  Object.entries(d.units || {}).forEach(([k, v]) => { if (idOk(k) && (v === 'kg' || v === 'niv')) o.units[k] = v; });
  Object.entries(d.adjust || {}).forEach(([k, v]) => { if (idOk(k) && v && typeof v === 'object') o.adjust[k] = { sets: num(v.sets, 0, -3, 3) }; });
  if (d.profile && typeof d.profile === 'object') o.profile = { age: str(d.profile.age, 3), height: str(d.profile.height, 4), weight: str(d.profile.weight, 5), goal: str(d.profile.goal, 160) || o.profile.goal };
  if (d.cap && typeof d.cap === 'object' && /^\d{4}-\d\d$/.test(d.cap.month)) o.cap = { month: d.cap.month, sessionsTarget: num(d.cap.sessionsTarget, 16, 1, 40), summary: str(d.cap.summary, 600),
    items: (Array.isArray(d.cap.items) ? d.cap.items : []).slice(0, 5).map(x => ({ title: str(x && x.title, 90), detail: str(x && x.detail, 300) })) };
  Object.entries(d.bilans || {}).forEach(([k, v]) => { if (/^\d{4}-\d\d$/.test(k) && /^\d{4}-\d\d-\d\d$/.test(v)) o.bilans[k] = v; });
  o.coachPending = null; // revalidé à part (dépend des programmes chargés)
  o.current = null; // une séance en cours n'est jamais restaurée depuis un fichier
  o.version = 3;
  return o;
}

/* ---------------- Export / Import ---------------- */
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function exportData(withPhotos, btn) {
  btn && btn.classList.add('busy');
  try { await exportInner(withPhotos); } finally { btn && btn.classList.remove('busy'); }
}
async function exportInner(withPhotos) {
  const photos = {};
  if (withPhotos) for (const k of await idb.keys('photos')) photos[k] = await blobToDataURL(await idb.get('photos', k));
  const payload = { format: APP_ID + '-backup', version: 3, exportedAt: new Date().toISOString(), db, photos };
  const name = `${APP_ID}-sauvegarde-${dayStr()}.json`;
  const file = new File([JSON.stringify(payload)], name, { type: 'application/json' });
  let shared = false;
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); shared = true; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  if (!shared) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  db.lastExport = Date.now(); await save(); rerenderInPlace();
}
async function importFile(e) {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  if (f.size > 60 * 1024 * 1024) return alertDlg('Fichier trop gros (60 Mo max).');
  let data;
  try { data = JSON.parse(await f.text()); } catch (_) { return alertDlg('Fichier illisible (JSON invalide).'); }
  if (!data || typeof data !== 'object') return alertDlg('Format non reconnu.');
  if (data && data.db && /-backup$/.test(data.format || '')) {
    if (!await confirmDlg('Restaurer la sauvegarde ?', `Sauvegarde du ${new Date(data.exportedAt).toLocaleString('fr-FR')} — ${data.db.logs?.length || 0} entrées. Remplace toutes les données actuelles.`, 'Restaurer', true)) return;
    db = sanitizeDB(mergeDefaults(data.db));
    await idb.clear('photos'); photoCache = {};
    for (const [k, v] of Object.entries(data.photos || {})) {
      // uniquement des images encodées dans le fichier : jamais d'URL externe
      if (idOk(k) && typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(v) && v.length < 8e6) await idb.set('photos', k, await (await fetch(v)).blob());
    }
    planCache.clear(); await save(); location.hash = '#/'; render();
    return alertDlg('Sauvegarde restaurée.');
  }
  if (data.format === 'fonte-club-coach') {
    const mk = dueBilan() || monthKey(), c = sanitizeCoach(data, capMonthFor(mk));
    if (!c) return alertDlg('Décisions du coach illisibles.');
    db.coachPending = { ...c, choice: c.decisions.map(() => 'yes'), reviewed: mk };
    await save(); location.hash = '#/coach'; return;
  }
  if (data.sessions && data.rotation) {
    const err = validateProgram(data); if (err) return alertDlg('Programme invalide : ' + h(err));
    data = sanitizeProgram(data);
    if (!data.rotation.length) return alertDlg('Programme invalide : aucune séance exploitable.');
    if (BUILTIN[data.id]) data.id = 'custom-' + data.id;
    db.customPrograms[data.id] = data; planCache.clear();
    if (await confirmDlg('Programme importé', `<b>${h(data.name)}</b> ajouté. L'activer maintenant ?`, 'Activer')) db.programId = data.id;
    await save(); render(); return;
  }
  alertDlg('Format non reconnu.');
}
function validateProgram(p) {
  if (!p.name || !Array.isArray(p.rotation) || !p.sessions) return 'champs name / rotation / sessions requis';
  for (const r of p.rotation) if (r !== 'rest' && !p.sessions[r]) return `séance "${r}" absente`;
  for (const [sid, s] of Object.entries(p.sessions)) {
    if (!Array.isArray(s.exercises)) return `séance ${sid} sans exercices`;
    for (const it of s.exercises) {
      if (!it.ex || !Array.isArray(it.sets) || !Array.isArray(it.reps)) return `exercice mal formé dans ${sid}`;
      if (!CATALOG[it.ex] && !(p.exercises && p.exercises[it.ex])) return `exercice inconnu "${it.ex}"`;
    }
  }
  return null;
}

/* ---------------- Mises à jour ---------------- */
function initSW() {
  if (!('serviceWorker' in navigator)) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    swReg = reg;
    const show = () => { $('#update').hidden = false; };
    if (reg.waiting && navigator.serviceWorker.controller) show();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(); });
    });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
}
async function appVersion() {
  try { const k = (await caches.keys()).find(x => x.startsWith(APP_ID + '-') && !x.includes('img')); return k ? k.replace(APP_ID + '-', '') : '?'; } catch (_) { return '?'; }
}


/* ---------------- Coach mensuel ---------------- */
const monthKey = (day = dayStr()) => day.slice(0, 7);
const mkDate = mk => { const [y, m] = mk.split('-').map(Number); return new Date(y, m - 1, 1); };
const monthName = mk => mkDate(mk).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const monthShort = mk => mkDate(mk).toLocaleDateString('fr-FR', { month: 'long' });
const addMonths = (mk, n) => { const d = mkDate(mk); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const EFFORT_LABELS = ['Facile', 'Correct', 'Dur', 'Très dur', 'À bloc'];
const EFFORT_HINTS = ['Il restait 5 reps ou plus en réserve.', 'Il restait 3–4 reps en réserve.', 'Il restait 1–2 reps : la bonne zone.', 'Plus rien en réserve sur les dernières séries.', 'Échec ou presque sur plusieurs séries.'];
const FORME_LABELS = ['Fatigué', 'Normal', 'En forme'];
const ZONES = ['Épaule', 'Coude', 'Poignet', 'Dos', 'Hanche', 'Genou', 'Autre'];
const FENCE = '```';

function cleanFeel(f) {
  if (!f || typeof f !== 'object') return undefined;
  const effort = [1, 2, 3, 4, 5].includes(f.effort) ? f.effort : null;
  const forme = [0, 1, 2].includes(f.forme) ? f.forme : null;
  const pain = f.pain === true;
  const out = { effort, forme, pain, zone: pain && ZONES.includes(f.zone) ? f.zone : null, note: str(f.note, 200).trim() };
  return effort == null && forme == null && !pain && !out.note ? undefined : out;
}

function monthStats(mk) {
  const L = db.logs.filter(l => l.day && l.day.startsWith(mk));
  const S = L.filter(l => l.type === 'session'), K = L.filter(l => l.type === 'skip');
  const res = S.flatMap(l => l.results.map(r => ({ ...r, day: l.day })));
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const efforts = S.map(l => l.feel && l.feel.effort).filter(Boolean);
  const formes = S.map(l => l.feel && l.feel.forme).filter(v => v != null);
  const pains = S.filter(l => l.feel && l.feel.pain).map(l => ({ day: l.day, zone: l.feel.zone || 'zone non précisée', session: l.sessionName }));
  const notes = S.filter(l => l.feel && l.feel.note).map(l => ({ day: l.day, note: l.feel.note }));
  const sets = {};
  res.forEach(r => { if (r.status !== 'none') { const g = exo(r.ex).group; sets[g] = (sets[g] || 0) + (r.sets || 3); } });
  const byEx = {};
  res.filter(r => r.status !== 'none' && r.load != null).forEach(r => (byEx[r.ex] = byEx[r.ex] || []).push(r));
  const progress = Object.entries(byEx).map(([ex, rs]) => ({
    ex, unit: rs[rs.length - 1].unit || 'kg', first: rs[0].load, last: rs[rs.length - 1].load, n: rs.length,
    ups: rs.filter(r => r.status === 'up').length, downs: rs.filter(r => r.status === 'down').length,
  })).sort((a, b) => (b.last - b.first) - (a.last - a.first) || b.ups - a.ups);
  const skipsBy = {}; K.forEach(l => { skipsBy[l.sessionName] = (skipsBy[l.sessionName] || 0) + 1; });
  return { mk, sessions: S.length, skips: K.length, skipsBy, ups: res.filter(r => r.status === 'up').length, prs: res.filter(r => r.pr).length,
    effort: avg(efforts), effortN: efforts.length, forme: avg(formes), pains, notes, sets, progress, weeks: new Set(S.map(l => weekStart(l.day))).size };
}
function dueBilan() {
  const cur = monthKey(), prev = addMonths(cur, -1);
  if (!db.bilans[prev] && db.logs.some(l => l.type === 'session' && l.day.startsWith(prev))) return prev;
  if (new Date().getDate() >= 25 && !db.bilans[cur] && monthStats(cur).sessions >= 4) return cur;
  return null;
}
const capMonthFor = mk => (mk >= monthKey() ? addMonths(mk, 1) : monthKey());

function buildPrompt(mk) {
  const st = monthStats(mk), p = prog(), pr = db.profile, capM = capMonthFor(mk);
  const prevCap = db.cap && db.cap.month === mk ? db.cap : null;
  const L = [];
  L.push(`Tu es mon coach de musculation. On fait le bilan de ${monthName(mk)} et tu fixes le cap de ${monthName(capM)}.`);
  L.push('Réponds en français, court et concret.', '');
  L.push('## Moi');
  L.push(`- Âge : ${pr.age || '?'} ans · taille : ${pr.height || '?'} cm · poids : ${pr.weight || '?'} kg`);
  L.push(`- Objectif : ${pr.goal || 'non précisé'}`);
  L.push(`- Je m'entraîne à la maison, le matin, en séances ${db.split ? `courtes de ${db.split} exercices maximum` : 'complètes'}.`, '');
  L.push('## Mon matériel');
  L.push(`- Disponible : ${Object.entries(EQUIPMENT).filter(([k]) => db.equipment[k] !== false).map(([, v]) => v).join(', ')}.`);
  L.push(`- Machine multifonction graduée en niveaux de 1 à ${LEVEL_MAX}. L'écart de charge entre deux niveaux est important : monter d'un niveau est rare et marque un vrai progrès. Un niveau ne se compare qu'au sein d'un même exercice (le poids réel dépend du poste : barre guidée ou poulie). « Niv. » = niveau, sinon kg.`);
  L.push('- Progression utilisée : double progression (d\'abord les reps jusqu\'au haut de la fourchette, ensuite la charge).', '');
  L.push(`## Programme actuel : ${p.name}`);
  Object.keys(planOf().sessions).forEach(sid => {
    const s = planOf().sessions[sid];
    L.push(`- ${sessionLogName(s)} [séance ${s.base}] : ${resolveSession(sid).map(it => `${exo(it.ex).name} [${it.ex}] (${setsLabel(it)}×${repsLabel(it, it.ex)}, ${loadLabel(effLoad(it.ex), it.ex)})`).join(' ; ')}`);
  });
  L.push('', `## Bilan de ${monthName(mk)}`);
  L.push(`- Séances faites : ${st.sessions} (sur ${st.weeks} semaines actives) · sautées : ${st.skips}${st.skips ? ` (${Object.entries(st.skipsBy).map(([n, c]) => `${n} ×${c}`).join(', ')})` : ''}`);
  L.push(`- Progrès validés : ${st.ups} · records personnels : ${st.prs}`);
  L.push(`- Effort moyen (1 facile → 5 à bloc) : ${st.effort ? st.effort.toFixed(1) : 'non renseigné'}${st.effortN ? ` sur ${st.effortN} séances` : ''}`);
  L.push(`- Forme moyenne (0 fatigué → 2 en forme) : ${st.forme != null ? st.forme.toFixed(1) : 'non renseignée'}`);
  L.push(`- Douleurs / gênes : ${st.pains.length ? st.pains.map(x => `${x.zone} le ${x.day} (${x.session})`).join(' ; ') : 'aucune'}`);
  if (st.notes.length) L.push(`- Mes remarques : ${st.notes.map(x => `${x.day} : ${x.note}`).join(' ; ')}`);
  L.push(`- Séries par muscle : ${Object.keys(GROUPS).map(g => `${GROUPS[g].short} ${st.sets[g] || 0}`).join(', ')}`);
  L.push(`- Évolution par exercice : ${st.progress.length ? st.progress.map(x => `${exo(x.ex).name} ${loadLabel(x.first, x.ex)} → ${loadLabel(x.last, x.ex)} (${x.n} fois${x.ups ? `, ${x.ups} progrès` : ''}${x.downs ? `, ${x.downs} en baisse` : ''})`).join(' ; ') : 'pas de données'}`);
  if (prevCap) L.push(`- Cap fixé pour ce mois : ${prevCap.items.map(x => x.title).join(' ; ') || 'aucune décision'} · objectif ${prevCap.sessionsTarget} séances, fait ${st.sessions}.`);
  L.push('', '## Ce que j\'attends');
  L.push('1. Un diagnostic en 3 phrases maximum.');
  L.push('2. Exactement 3 décisions concrètes pour le mois prochain, chacune avec un « pourquoi » court.');
  L.push('3. Règles : en cas de douleur articulaire, alléger ou remplacer l\'exercice, ne jamais forcer, et me conseiller de consulter si elle persiste. Au plus ±1 série par exercice et par mois. Pour la machine, raisonne en niveaux.');
  L.push('4. Termine par UN bloc JSON au format exact ci-dessous (je le colle dans l\'app) :', '');
  L.push(FENCE + 'json');
  L.push(JSON.stringify({ format: 'fonte-club-coach', month: capM, summary: 'diagnostic en 3 phrases', sessionsTarget: Math.max(8, st.sessions || 16),
    decisions: [{ title: 'titre court', detail: 'ce qui change concrètement', why: 'pourquoi, en une phrase', actions: [{ type: 'sets', ex: 'rowing', delta: 1 }] }] }, null, 2));
  L.push(FENCE, '');
  L.push('Actions possibles (0 à 3 par décision ; une décision sans action reste un conseil affiché dans l\'app) :');
  L.push('- {"type":"swap","from":"<id exercice>","to":"<id exercice>"} : remplacer un exercice partout dans le programme');
  L.push('- {"type":"sets","ex":"<id exercice>","delta":1} : +1 ou -1 série');
  L.push('- {"type":"target","ex":"<id exercice>","load":8} : nouvelle charge de référence (kg, ou niveau pour la machine)');
  L.push('- {"type":"next","session":"<id séance>"} : séance par laquelle reprendre le cycle');
  L.push('- {"type":"split","value":3} : exercices max par séance (0 = complètes, 2, 3 ou 4)');
  L.push('- {"type":"program","id":"<id programme>"} : changer de programme');
  L.push('', `Séances du programme : ${Object.entries(p.sessions).map(([k, s]) => `${k} = ${s.name}`).join(' ; ')}`);
  L.push(`Programmes : ${Object.values(allPrograms()).map(x => `${x.id} = ${x.name}`).join(' ; ')}`);
  L.push(`Exercices disponibles : ${Object.keys(allExercises()).filter(available).map(k => `${k} = ${exo(k).name}${isLvl(k) ? ' (niveaux)' : ''}`).join(' ; ')}`);
  return L.join('\n');
}

function sanitizeCoach(j, capM) {
  if (!j || typeof j !== 'object' || !Array.isArray(j.decisions)) return null;
  const all = allExercises(), exOk = id => idOk(id) && !!all[id];
  const acts = arr => (Array.isArray(arr) ? arr : []).slice(0, 4).map(a => {
    if (!a || typeof a !== 'object') return null;
    if (a.type === 'swap' && exOk(a.from) && exOk(a.to) && a.from !== a.to) return { type: 'swap', from: a.from, to: a.to };
    if (a.type === 'sets' && exOk(a.ex) && [-1, 1].includes(Number(a.delta))) return { type: 'sets', ex: a.ex, delta: Number(a.delta) };
    if (a.type === 'target' && exOk(a.ex) && a.load !== '' && isFinite(Number(a.load))) return { type: 'target', ex: a.ex, load: num(a.load, 0, 0, 500) };
    if (a.type === 'next' && idOk(a.session)) return { type: 'next', session: a.session };
    if (a.type === 'split' && [0, 2, 3, 4].includes(Number(a.value))) return { type: 'split', value: Number(a.value) };
    if (a.type === 'program' && idOk(a.id) && allPrograms()[a.id]) return { type: 'program', id: a.id };
    return null;
  }).filter(Boolean);
  const decisions = j.decisions.slice(0, 5).map(d => (d && typeof d === 'object'
    ? { title: str(d.title, 90) || 'Décision', detail: str(d.detail, 300), why: str(d.why, 220), actions: acts(d.actions) } : null)).filter(Boolean);
  if (!decisions.length) return null;
  return { month: /^\d{4}-\d\d$/.test(j.month) ? j.month : capM, summary: str(j.summary, 600), sessionsTarget: num(j.sessionsTarget, 16, 1, 40), decisions };
}
function parseCoach(text, capM) {
  text = str(text, 200000);
  const cands = [];
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i); if (fence) cands.push(fence[1]);
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a >= 0 && b > a) cands.push(text.slice(a, b + 1));
  for (const c of cands) { try { const r = sanitizeCoach(JSON.parse(c), capM); if (r) return r; } catch (_) {} }
  return null;
}
function sanitizePending(cp) {
  if (!cp || typeof cp !== 'object') return null;
  const reviewed = /^\d{4}-\d\d$/.test(cp.reviewed) ? cp.reviewed : monthKey();
  const c = sanitizeCoach(cp, capMonthFor(reviewed)); if (!c) return null;
  const choice = c.decisions.map((_, i) => (Array.isArray(cp.choice) && cp.choice[i] === 'no' ? 'no' : 'yes'));
  return { ...c, choice, reviewed };
}
function actionLabel(a) {
  const n = id => exo(id).name;
  if (a.type === 'swap') return `Remplace ${n(a.from)} par ${n(a.to)}`;
  if (a.type === 'sets') return `${a.delta > 0 ? '+1' : '−1'} série : ${n(a.ex)}`;
  if (a.type === 'target') return `Charge de référence, ${n(a.ex)} : ${loadLabel(a.load, a.ex)}`;
  if (a.type === 'next') return `Reprise du cycle : ${(prog().sessions[a.session] || {}).name || a.session}`;
  if (a.type === 'split') return a.value ? `Séances de ${a.value} exercices max` : 'Séances complètes';
  if (a.type === 'program') return `Programme : ${allPrograms()[a.id].name}`;
  return '';
}
function setSplit(v) {
  const cur = stepAt(), base = cur === 'rest' ? null : sessionOf(cur).base;
  db.split = v;
  const r = planOf().rotation, idx = base ? r.findIndex(x => x !== 'rest' && sessionOf(x).base === base) : -1;
  if (idx >= 0) setCursor(idx);
}
async function applyCoach() {
  const c = db.coachPending; if (!c) return;
  const ok = c.decisions.filter((_, i) => c.choice[i] === 'yes');
  for (const d of ok) for (const a of d.actions) {
    if (a.type === 'program' && allPrograms()[a.id]) db.programId = a.id;
    else if (a.type === 'split') setSplit(a.value);
  }
  const p = prog();
  for (const d of ok) for (const a of d.actions) {
    if (a.type === 'swap') {
      Object.entries(p.sessions).forEach(([sid, s]) => s.exercises.forEach((it, idx) => {
        const key = `${p.id}:${sid}:${idx}`;
        if (it.ex === a.from || db.swaps[key] === a.from) db.swaps[key] = a.to;
      }));
    } else if (a.type === 'sets') {
      const cur = (db.adjust[a.ex] && db.adjust[a.ex].sets) || 0;
      db.adjust[a.ex] = { sets: Math.max(-3, Math.min(3, cur + a.delta)) };
    } else if (a.type === 'target') db.targets[a.ex] = { load: normLoad(a.ex, a.load) };
    else if (a.type === 'next' && p.sessions[a.session]) {
      const r = planOf().rotation, k = r.findIndex(x => x !== 'rest' && sessionOf(x).base === a.session);
      if (k >= 0) setCursor(k);
    }
  }
  db.cap = { month: c.month, sessionsTarget: c.sessionsTarget, summary: c.summary, items: ok.map(d => ({ title: d.title, detail: d.detail })) };
  db.bilans[c.reviewed] = dayStr();
  db.coachPending = null; planCache.clear();
  await save();
  location.hash = '#/';
  toast(`${ok.length} décision${ok.length > 1 ? 's' : ''} appliquée${ok.length > 1 ? 's' : ''}. Cap de ${monthShort(c.month)} en place.`);
}
async function copyPrompt(mk, btn) {
  const text = buildPrompt(mk), t0 = Date.now();
  btn && btn.classList.add('busy');
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {}
  await new Promise(r => setTimeout(r, Math.max(0, 700 - (Date.now() - t0))));
  btn && btn.classList.remove('busy');
  if (ok) { vib(25); toast('Résumé copié. Colle-le dans ton projet Claude « Coach Fonte Club ».'); return; }
  await dialog(`<h3>Résumé du mois</h3><p class="mut">Copie ce texte (appui long, Tout sélectionner, Copier).</p>
    <textarea id="cp" style="min-height:50vh">${h(text)}</textarea>
    <div class="dlg-actions"><button class="btn-primary" value="ok">Fermer</button></div>`, b => { const t = $('#cp', b); t.focus(); t.select(); });
}
async function pasteCoach(mk) {
  const r = await dialog(`<h3>Réponse du coach</h3><p class="mut">Colle toute la réponse de Claude : l'app y trouve le bloc de décisions.</p>
    <textarea id="ca" style="min-height:38vh" placeholder="Colle la réponse ici"></textarea>
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button><button class="btn-primary" value="ok">Lire les décisions</button></div>`);
  if (r !== 'ok') return;
  const c = parseCoach($('#ca').value, capMonthFor(mk));
  if (!c) return alertDlg('Aucun bloc de décisions valide trouvé. Vérifie que la réponse contient le bloc JSON « fonte-club-coach ».');
  db.coachPending = { ...c, choice: c.decisions.map(() => 'yes'), reviewed: mk };
  await save(); location.hash = '#/coach';
}

/* ---------------- Retours visuels : toast, coche, record ---------------- */
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
let toastTimer = null;
function toast(text, actionLabel, fn, ms = 4000) {
  const t = $('#toast'); if (!t) return;
  clearTimeout(toastTimer);
  t.innerHTML = `<span class="grow">${h(text)}</span>${actionLabel ? `<button type="button" class="btn-small">${h(actionLabel)}</button>` : ''}`;
  t.hidden = false; t.classList.remove('out'); void t.offsetWidth; t.classList.add('in');
  const b = t.querySelector('button');
  if (b) b.onclick = () => { hideToast(); vib(10); fn && fn(); };
  toastTimer = setTimeout(hideToast, ms);
}
function hideToast() { const t = $('#toast'); if (!t || t.hidden) return; t.classList.remove('in'); t.classList.add('out'); setTimeout(() => { t.hidden = true; }, 220); }
function flash(kind) {
  if (reduced()) return;
  const d = document.createElement('div');
  d.className = `flash flash-${kind}`;
  d.innerHTML = `<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="${kind === 'up' ? 'M26 37V15M17 24l9-9 9 9' : kind === 'down' ? 'M26 15v22M17 28l9 9 9-9' : 'M15 27l7 7 15-16'}"/></svg>`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 700);
}

/* ---------------- Vues du coach ---------------- */
function capCard() {
  const mk = monthKey(), c = db.cap;
  if (!c || c.month < mk) {
    const due = dueBilan();
    return due ? `<a class="banner acc" href="#/bilan/${due}">${ic('chart')}<span class="grow">Le bilan de ${monthShort(due)} est prêt : 2 minutes avec le coach.</span>${ic('right', 's')}</a>` : '';
  }
  const future = c.month > mk, st = monthStats(c.month), target = c.sessionsTarget || 16;
  const pct = future ? 0 : Math.min(100, Math.round((st.sessions / target) * 100));
  return `<a class="card liquid-card" href="#/bilan/${future ? mk : c.month}" data-liquid="${pct}" data-lkey="${c.month}">
    <div class="liquid"><svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6 Q 25 0 50 6 T 100 6 T 150 6 T 200 6 V12 H0 Z"/></svg></div>
    <div class="cap-in">
      <div class="row between"><span class="over" style="color:var(--acc)">Cap de ${monthShort(c.month)}</span><span class="mut num">${future ? 'démarre le 1er' : `${st.sessions}/${target} séances`}</span></div>
      ${c.items.length ? `<ul class="cap-list">${c.items.map(it => `<li><i class="dot" style="background:var(--acc)"></i><span>${h(it.title)}</span></li>`).join('')}</ul>` : '<p class="mut">Aucune décision retenue : on garde le cap.</p>'}
    </div></a>`;
}
function viewBilan(mk) {
  if (!/^\d{4}-\d\d$/.test(mk || '')) mk = dueBilan() || monthKey();
  const st = monthStats(mk), c = db.cap && db.cap.month === mk ? db.cap : null, cur = monthKey();
  const effW = st.effort ? ((st.effort - 1) / 4) * 100 : 0, forW = st.forme != null ? (st.forme / 2) * 100 : 0;
  const prof = db.profile, profOk = prof.age && prof.height && prof.weight;
  const prog3 = st.progress.slice(0, 6).map(x => `<div class="res"><span>${dot(exo(x.ex).group)} ${h(exo(x.ex).name)}</span><span class="mut num">${loadLabel(x.first, x.ex)} → <b style="color:${x.last > x.first ? 'var(--acc)' : 'inherit'}">${loadLabel(x.last, x.ex)}</b></span></div>`).join('');
  return `<p class="row between"><a href="#/hist" class="row" style="display:inline-flex;gap:4px">${ic('left', 's')} Historique</a>
      <span class="row" style="gap:6px"><a class="btn btn-icon" href="#/bilan/${addMonths(mk, -1)}" aria-label="Mois précédent">${ic('left', 's')}</a>
      ${mk < cur ? `<a class="btn btn-icon" href="#/bilan/${addMonths(mk, 1)}" aria-label="Mois suivant">${ic('right', 's')}</a>` : ''}</span></p>
    <div class="over">Bilan · ${h(monthName(mk))}</div><h1>Ton mois en bref</h1>
    ${db.bilans[mk] ? `<div class="banner acc">${ic('check', 's')}<span class="grow">Bilan fait le ${fmtDay(db.bilans[mk])}.</span></div>` : ''}
    <div class="metrics" style="margin-top:0">
      <div class="glass"><b>${st.sessions}</b><small>séances</small></div>
      <div class="glass"><b>${st.ups}</b><small>progrès</small></div>
      <div class="glass"><b style="color:${st.skips ? 'var(--bad)' : 'inherit'}">${st.skips}</b><small>sautées</small></div>
    </div>
    <h3>Ressenti</h3>
    <div class="card">
      <div class="hbar wide"><span>Effort</span><span class="t"><b style="width:${effW}%;background:var(--acc)"></b></span><span class="v">${st.effort ? EFFORT_LABELS[Math.round(st.effort) - 1] : '—'}</span></div>
      <div class="hbar wide"><span>Forme</span><span class="t"><b style="width:${forW}%;background:var(--up)"></b></span><span class="v">${st.forme != null ? FORME_LABELS[Math.round(st.forme)] : '—'}</span></div>
      <p class="mut" style="margin:10px 0 0">${st.pains.length ? `${st.pains.length} gêne${st.pains.length > 1 ? 's' : ''} : ${h(st.pains.map(x => `${x.zone} (${fmtDay(x.day)})`).join(', '))}` : 'Aucune douleur signalée.'}</p>
    </div>
    ${c ? `<h3>Cap du mois</h3><div class="card">${c.items.map(it => `<div class="res"><span>${h(it.title)}</span></div>`).join('')}
      <div class="res"><span>Objectif séances</span><span class="num" style="color:${st.sessions >= c.sessionsTarget ? 'var(--acc)' : 'var(--down)'}">${st.sessions}/${c.sessionsTarget}</span></div></div>` : ''}
    ${prog3 ? `<h3>Évolution</h3><div class="card">${prog3}</div>` : ''}
    <h3>Le coach</h3>
    <div class="card" style="border-style:dashed">
      <p class="mut" style="margin-top:0">Ce que le résumé contient : séances, charges et ressentis du mois, ton matériel, ton programme et ton profil.</p>
      ${!profOk ? `<a class="banner warn" href="#/settings" style="margin-bottom:0">${ic('info', 's')}<span class="grow">Complète ton profil (âge, taille, poids) pour des conseils plus justes.</span></a>` : ''}
    </div>
    <div class="stack">
      <button class="full btn-primary" data-act="copyprompt" data-mk="${mk}">${ic('save', 's')} 1. Copier le résumé pour le coach</button>
      <button class="full" data-act="pastecoach" data-mk="${mk}">${ic('upload', 's')} 2. Coller la réponse du coach</button>
    </div>
    <p class="mut" style="text-align:center;font-size:.8rem">Colle le résumé dans ton projet Claude « Coach Fonte Club », puis colle ici sa réponse. Rien ne change sans ta validation.</p>`;
}
function viewCoach() {
  const c = db.coachPending;
  if (!c) { location.hash = '#/bilan'; return ''; }
  const n = c.choice.filter(x => x === 'yes').length;
  return `<div class="over">Retour du coach · ${h(monthShort(c.reviewed))}</div><h1>Les décisions</h1>
    ${c.summary ? `<p style="color:#c9cfd6">${h(c.summary)}</p>` : ''}
    ${c.decisions.map((d, i) => `<div class="card" style="border-color:${c.choice[i] === 'yes' ? 'rgba(125,211,176,.45)' : 'var(--stroke)'}">
      <div class="row" style="align-items:baseline"><span class="num" style="color:var(--acc);font-weight:700">${i + 1}</span>
        <div class="grow"><b style="font-weight:600">${h(d.title)}</b>
          ${d.detail ? `<p style="margin:2px 0;color:#c9cfd6;font-size:.9rem">${h(d.detail)}</p>` : ''}
          ${d.why ? `<p class="mut" style="margin:2px 0;font-size:.82rem">Pourquoi : ${h(d.why)}</p>` : ''}
          ${d.actions.length ? `<p class="mut" style="margin:4px 0 0;font-size:.8rem">${d.actions.map(a => `${ic('right', 's')} ${h(actionLabel(a))}`).join('<br>')}</p>` : '<p class="mut" style="margin:4px 0 0;font-size:.8rem">Conseil : rien ne change dans l\'app.</p>'}
        </div></div>
      <div class="seg ${c.choice[i] === 'yes' ? 'acc' : ''}" data-seg="dec-${i}" style="margin-top:10px">
        <button data-act="coachdec" data-i="${i}" data-v="no" class="${c.choice[i] === 'no' ? 'on' : ''}">Refuser</button>
        <button data-act="coachdec" data-i="${i}" data-v="yes" class="${c.choice[i] === 'yes' ? 'on' : ''}">Valider</button>
      </div></div>`).join('')}
    <p class="mut" style="text-align:center">Les décisions validées deviennent le cap de ${h(monthShort(c.month))}.</p>
    <button class="btn-big" data-act="coachapply">${n ? `Appliquer ${n} décision${n > 1 ? 's' : ''}` : 'Ne rien changer'}</button>
    <div style="text-align:center"><button class="btn-link" data-act="coachdrop">Ignorer cette réponse</button></div>`;
}

/* ---------------- Vues ---------------- */
function weekStrip() {
  const today = dayStr(), mon = weekStart(today); let out = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), ls = db.logs.filter(l => l.day === d);
    const s = ls.some(l => l.type === 'session'), k = ls.some(l => l.type === 'skip');
    const label = parseDay(d).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    const cls = [s ? 's' : k ? 'k' : '', d === today ? 't' : '', d > today ? 'f' : ''].join(' ');
    out += `<div class="${d === today ? 'today' : ''}">${label}<i class="${cls}">${s ? ic('check', 's') : k ? ic('x', 's') : parseDay(d).getDate()}</i></div>`;
  }
  return `<div class="week">${out}</div>`;
}
function banners() {
  let b = '';
  if (!db.equipSetup) b += `<a class="banner acc" href="#/settings">${ic('tool')}<span class="grow">Indique ton matériel pour adapter les programmes.</span>${ic('right', 's')}</a>`;
  if (db.reprise.active) b += `<div class="banner acc">${ic('repeat')}<span class="grow"><b>Reprise</b> — semaine ${repriseWeek() + 1}/${repriseSteps().length}, charges à ${Math.round(repriseFactor() * 100)} %</span></div>`;
  const n = db.logs.filter(l => l.type === 'session').length, since = db.lastExport ? (Date.now() - db.lastExport) / 86400000 : Infinity;
  if (n >= 3 && since > BACKUP_REMIND_DAYS)
    b += `<a class="banner warn" href="#/settings">${ic('save')}<span class="grow">${db.lastExport ? `Dernière sauvegarde il y a ${Math.floor(since)} jours.` : 'Aucune sauvegarde pour l\'instant.'}</span>${ic('right', 's')}</a>`;
  return b;
}
const groupLine = items => `<div class="groups">${groupsOfItems(items).map(g => `<span data-muscle="${g}">${dot(g)}${GROUPS[g]?.label}</span>`).join('')}</div>`;

function viewHome() {
  const sid = stepAt(), tl = todayLog();
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  let hero;
  if (db.current) {
    const s = curSession(), items = curItems(), done = Object.keys(db.current.results).length;
    hero = `<div class="card hero"><div class="over">Séance en cours</div><h2 style="margin-top:6px">${h(sessionTitle(s))}</h2>
      <p class="mut">${done}/${items.length} exercices validés</p>
      <a class="btn btn-big" href="#/run/${Math.min(done, items.length - 1)}">${ic('play', 's')} Reprendre</a></div>`;
  } else if (sid === 'rest') {
    const next = stepAt(1), did = tl.some(l => l.type === 'session');
    hero = `<div class="card hero"><div class="over">${did ? 'Séance faite' : 'Aujourd\'hui'}</div>
      <h2 style="margin-top:6px" class="row">${ic('moon')} Repos</h2>
      <p class="mut">Ensuite : ${h(next === 'rest' ? 'repos' : sessionTitle(sessionOf(next)))}</p>
      <button class="btn-link" data-act="skiprest">Passer le repos et m'entraîner</button></div>`;
  } else {
    const s = sessionOf(sid), items = resolveSession(sid);
    const did = tl.some(l => l.type === 'session');
    const skipped = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
    hero = `<div class="card hero">
      <div class="row between"><span class="over">${did ? 'Prochaine séance' : 'Séance du jour'}</span>${skipped ? `<span class="tag" style="background:rgba(255,122,133,.15);color:var(--bad)">sautée ${skipped}×</span>` : ''}</div>
      <h2 style="margin-top:6px">${h(sessionTitle(s))}</h2>
      ${sessionOver(s) ? `<p class="mut">${h(sessionOver(s))}</p>` : ''}
      <ul class="list preview">${items.map(it => `<li>${dot(exo(it.ex).group)}<span class="grow">${h(exo(it.ex).name)}</span><span class="sr">${setsLabel(it)} × ${repsLabel(it, it.ex)}${effLoad(it.ex) != null || isLvl(it.ex) ? ` · ${loadLabel(effLoad(it.ex), it.ex)}` : ''}</span></li>`).join('')}</ul>
      <button class="btn-big" data-act="start" data-sid="${h(sid)}">${ic('play', 's')} Commencer</button>
      <div style="text-align:center;margin-top:6px"><button class="btn-link hold" data-hold="skip" data-ms="1400" data-confirm="Sauter cette séance ? Elle sera comptée comme sautée."><span class="hold-fill"></span><span class="hold-txt">Maintenir pour sauter la séance</span></button></div>
    </div>`;
  }
  let up = '';
  const L = planOf().rotation.length;
  for (let k = 1; k <= Math.min(3, L - 1); k++) {
    const x = stepAt(k);
    up += `<li><span class="mut num" style="width:18px">${k}</span>${x === 'rest' ? `<span class="grow mut">Repos</span>` : `<span class="grow">${h(sessionTitle(sessionOf(x)))}</span>`}</li>`;
  }
  return `<div class="over" style="margin-top:6px">${h(date)}</div><h1>${APP_NAME}</h1>
    ${banners()}${capCard()}${hero}
    <div class="card">${weekStrip()}</div>
    <h3>Ensuite</h3><div class="card" style="padding:4px 16px"><ul class="list">${up}</ul></div>`;
}

async function viewRun(i) {
  const cur = db.current; if (!cur) { location.hash = '#/'; return ''; }
  const s = curSession(), items = curItems(), n = items.length;
  i = Math.max(0, Math.min(n - 1, i));
  const it = items[i], id = it.ex, e = exo(id), g = GROUPS[e.group] || {};
  const url = await photoURL(id), res = cur.results[i];
  const eff = effLoad(id), base = baseLoad(id), tips = db.tips[id] ?? e.tips;
  const done = Object.keys(cur.results).length, sug = !res ? suggestion(id) : null;
  const segs = items.map((_, k) => `<a href="#/run/${k}" class="${cur.results[k] ? cur.results[k].status : ''} ${k === i ? 'cur' : ''}"></a>`).join('');
  const stMap = { done: ['st-done', 'check', 'Fait'], up: ['st-up', 'up', 'Amélioré'], down: ['st-down', 'down', 'Moins'] };
  const st = res && stMap[res.status] ? `<div class="status ${stMap[res.status][0]}">${ic(stMap[res.status][1], 's')} ${stMap[res.status][2]}${res.kind === 'reps' ? ' (reps)' : ''} · ${loadLabel(res.load, id)}${res.reps ? ' · ' + h(res.reps) : ''}${res.pr ? ' <span class="tag pr">Record</span>' : ''}</div>` : '';
  const sub = it.ex !== it.orig ? `<div class="banner">${ic('swap', 's')}<span class="grow mut">Remplace ${h(exo(it.orig).name)}${it.sub ? ' (matériel absent)' : ''}</span></div>` : '';
  const miss = it.missing ? `<div class="banner bad">${ic('warn', 's')}<span class="grow">Matériel manquant. Choisis une variante.</span></div>` : '';

  return `<div class="runbar">
      <div class="row between"><button class="btn-icon" data-act="leave" aria-label="Quitter">${ic('x', 's')}</button>
        <div class="grow" style="text-align:center"><div style="font-weight:600;font-size:.95rem">${h(sessionTitle(s))}</div></div>
        <span class="mut num" style="width:42px;text-align:right">${i + 1}/${n}</span></div>
      <div class="segs">${segs}</div>
    </div>
    <div class="runbody">
    ${mediaBlock(id, url)}
    <div class="row" style="margin-top:16px;align-items:flex-start">
      <div class="grow"><h1 style="margin:0">${h(e.name)}</h1>
        <div class="groups" style="margin-top:6px"><span data-muscle="${h(e.group)}">${dot(e.group)}${h(g.label)}</span>${e.page ? `<span class="mut">${ic('book', 's')} p. ${h(e.page)}</span>` : ''}${e.uni ? '<span class="tag">Unilatéral · par côté</span>' : ''}${isLvl(id) ? '<span class="tag">Machine · niveaux</span>' : ''}${it.adjusted ? `<span class="tag">${it.adjusted > 0 ? '+' : ''}${it.adjusted} série · coach</span>` : ''}</div></div>
      <button class="btn-icon" data-act="swap" data-i="${i}" aria-label="Variante">${ic('swap', 's')}</button>
    </div>
    ${sub}${miss}
    <div class="metrics">
      <div class="glass"><b>${setsLabel(it)}</b><small>séries</small></div>
      <div class="glass"><b>${repsLabel(it, id)}</b><small>${unit(id) ? 'secondes' : 'reps'}</small></div>
      <div class="glass"><b data-roll="${h(id)}">${loadLabel(eff, id)}</b><small>${repriseFactor() < 1 && base != null ? `base ${isLvl(id) ? 'niv. ' + base : base}` : isLvl(id) ? 'niveau' : 'charge'}</small></div>
    </div>
    ${sug ? `<div class="banner acc">${ic('up', 's')}<span class="grow">${sug.text}</span>${sug.load != null ? `<button class="btn-small btn-primary" data-act="applysug" data-id="${h(id)}" data-l="${sug.load}">Appliquer</button>` : ''}</div>` : ''}
    ${tips ? `<div class="tip">${h(tips)}</div>` : ''}
    ${st}
    <div class="actions">
      <button class="a-down" data-act="mark" data-i="${i}" data-s="down">${ic('down')}Moins</button>
      <button class="a-done" data-act="mark" data-i="${i}" data-s="done">${ic('check', 'l')}Fait</button>
      <button class="a-up" data-act="mark" data-i="${i}" data-s="up">${ic('up')}Mieux</button>
    </div>
    <div class="nav2">
      <button ${i === 0 ? 'disabled' : ''} data-go="${i - 1}">${ic('left', 's')} Préc.</button>
      ${i < n - 1 ? `<button data-go="${i + 1}">Passer ${ic('right', 's')}</button>` : `<button class="btn-primary" data-go="end">Terminer · ${done}/${n}</button>`}
    </div></div>`;
}

function viewEnd() {
  const cur = db.current; if (!cur) { location.hash = '#/'; return ''; }
  const s = curSession(), items = curItems();
  const f = cur.feel || (cur.feel = { effort: null, forme: null, pain: null, zone: null, note: '' });
  const icn = { done: ['check', 'var(--acc)'], up: ['up', 'var(--up)'], down: ['down', 'var(--down)'] };
  const rows = items.map((it, i) => {
    const r = cur.results[i], x = r && icn[r.status];
    return `<div class="res"><a href="#/run/${i}" class="k" style="color:inherit"><span style="color:${x ? x[1] : 'var(--mut)'}">${ic(x ? x[0] : 'x', 's')}</span>${h(exo(it.ex).name)}</a>
      <span class="mut">${r ? loadLabel(r.load, it.ex) : 'non fait'}${r && r.pr ? ' <span class="tag pr">Record</span>' : ''}</span></div>`;
  }).join('');
  const nUp = Object.values(cur.results).filter(r => r.status === 'up').length, nDone = Object.keys(cur.results).length;
  const btn = (k, v, label, on) => `<button data-act="feel" data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${label}</button>`;
  return `<div class="over">Fin de séance</div><h1>${nUp ? 'Bien joué, ça progresse.' : 'Bien joué.'}</h1>
    <p class="mut" style="margin-top:-6px">${h(sessionTitle(s))} · ${nDone}/${items.length} exercices${nUp ? ` · ${nUp} progrès` : ''}</p>
    <div class="card">${rows}</div>
    <h3>3 questions · 10 secondes</h3>
    <div class="card">
      <b style="font-weight:600">Effort global</b>
      <p class="mut" style="margin:2px 0 10px">${f.effort ? EFFORT_HINTS[f.effort - 1] : 'Combien de reps restait-il en réserve ?'}</p>
      <div class="seg acc seg5" data-seg="effort">${EFFORT_LABELS.map((l, k) => btn('effort', k + 1, `<b class="num">${k + 1}</b><small>${l}</small>`, f.effort === k + 1)).join('')}</div>
    </div>
    <div class="card">
      <b style="font-weight:600">Forme du jour</b>
      <p class="mut" style="margin:2px 0 10px">Sommeil et énergie, en un mot.</p>
      <div class="seg acc" data-seg="forme">${FORME_LABELS.map((l, k) => btn('forme', k, l, f.forme === k)).join('')}</div>
    </div>
    <div class="card">
      <b style="font-weight:600">Douleur ou gêne ?</b>
      <p class="mut" style="margin:2px 0 10px">Pas les courbatures : une gêne articulaire ou inhabituelle.</p>
      <div class="seg ${f.pain ? 'warn' : 'acc'}" data-seg="pain">${btn('pain', 0, 'Non', f.pain === false)}${btn('pain', 1, 'Oui', f.pain === true)}</div>
      ${f.pain ? `<div class="chips-row">${ZONES.map(z => `<button data-act="feel" data-k="zone" data-v="${h(z)}" class="chip-btn ${f.zone === z ? 'on' : ''}" aria-pressed="${f.zone === z}">${h(z)}</button>`).join('')}</div>` : ''}
    </div>
    <label for="feel-note">Une remarque ? (facultatif)</label>
    <input id="feel-note" data-feel-note maxlength="200" value="${h(f.note || '')}" placeholder="ex. poulie qui accroche au niveau 9">
    <button class="btn-big" data-act="finish">Valider la séance</button>
    <div class="stack" style="margin-top:10px">
      <button class="full" data-go="0">${ic('left', 's')} Revenir aux exercices</button>
      <button class="full btn-danger hold" data-hold="cancel" data-ms="1200" data-confirm="Annuler la séance ? Rien ne sera enregistré."><span class="hold-fill"></span><span class="hold-txt">Maintenir pour annuler la séance</span></button>
    </div>`;
}


function viewProgs() {
  const all = allPrograms();
  return `<p><a href="#/prog" class="row" style="display:inline-flex;gap:4px">${ic('left', 's')} Programme</a></p><h1>Changer de programme</h1>
    <p class="mut">Ta progression (charges, historique) est conservée quel que soit le programme.</p>
    ${Object.values(all).map(p => {
      const nS = Object.keys(p.sessions).length, nR = p.rotation.filter(r => r === 'rest').length;
      return `<div class="glass prog-opt ${p.id === db.programId ? 'on' : ''}" data-act="setprog" data-id="${h(p.id)}">
        <div class="row between"><b style="font-weight:600">${h(p.name)}</b>${p.id === db.programId ? `<span class="tag">Actuel</span>` : db.customPrograms[p.id] ? '<span class="tag">importé</span>' : ''}</div>
        <span class="mut">${h(p.desc || '')}</span>
        <div class="mut" style="font-size:.78rem;margin-top:6px">${nS} séances${nR ? ` · ${nR} repos par cycle` : ''}</div>
        ${db.customPrograms[p.id] && p.id !== db.programId ? `<button class="btn-small btn-danger" style="margin-top:8px" data-act="delprog" data-id="${h(p.id)}">Supprimer</button>` : ''}
      </div>`;
    }).join('')}
    <h3>Sur mesure</h3>
    <div class="card"><p class="mut" style="margin-top:0">Demande un programme à Claude (fichier .json), puis importe-le ici.</p>
      <button class="full" data-act="import">${ic('upload', 's')} Importer un programme</button></div>`;
}

function viewProg() {
  const p = prog(), pl = planOf(), c = cursor();
  let lastBase = null, n = 0;
  const steps = pl.rotation.map((sid, k) => {
    const isCur = k === c;
    if (sid === 'rest') { lastBase = null; return `<div class="card step ${isCur ? 'cur' : ''}" style="padding:12px 16px"><span class="n">${ic('moon', 's')}</span><span class="grow mut">Repos</span>${isCur ? '<span class="tag">Prochaine</span>' : ''}</div>`; }
    const s = pl.sessions[sid], items = resolveSession(sid);
    let head = '';
    if (s.parts > 1 && s.base !== lastBase) head = `<h3>${h(s.baseName)}</h3>`;
    else if (s.parts === 1 && lastBase !== null && pl.sessions[pl.rotation[k - 1]]?.parts > 1) head = '<h3>&nbsp;</h3>';
    lastBase = s.base; n++;
    return `${head}<details class="card" style="padding:12px 16px" ${isCur ? 'open' : ''}>
      <summary class="step ${isCur ? 'cur' : ''}"><span class="n num">${n}</span>
        <span class="grow"><b style="font-weight:600">${h(sessionTitle(s))}</b><br><span class="mut">${s.parts > 1 ? `Partie ${s.part}/${s.parts} · ` : ''}${items.length} exercices</span></span>
        ${isCur ? '<span class="tag">Prochaine</span>' : ''}<span class="chev">${ic('chev', 's')}</span></summary>
      <ul class="list" style="margin-top:8px">${items.map(it => `
        <li><a class="li" href="#/exo/${h(it.ex)}">${it.missing ? `<span style="color:var(--bad)">${ic('warn', 's')}</span>` : dot(exo(it.ex).group)}
          <span class="grow">${h(exo(it.ex).name)}${it.ex !== it.orig ? `<br><span class="mut">remplace ${h(exo(it.orig).name)}</span>` : ''}</span>
          <span class="mut num" style="text-align:right;font-size:.82rem">${setsLabel(it)} × ${repsLabel(it, it.ex)}<br>${loadLabel(effLoad(it.ex), it.ex)}</span></a></li>`).join('')}
      </ul>
      ${!isCur ? `<button class="btn-link" data-act="setcursor" data-k="${k}">Reprendre le cycle ici</button>` : ''}
    </details>`;
  }).join('');
  return `<h1>Programme</h1>
    <div class="card"><div class="row between"><b>${h(p.name)}</b><a href="#/progs" class="btn-small btn" style="padding:6px 10px">Changer</a></div>
      <p class="mut">${db.split ? `Séances courtes : ${db.split} exercices max. Les séances s'enchaînent dans l'ordre, une par entraînement.` : 'Séances complètes avec jours de repos.'} Une séance non faite reste en attente.</p></div>
    ${db.split ? '' : '<h3>Le cycle, dans l\'ordre</h3>'}${steps}`;
}

async function viewExo(id) {
  const e = exo(id), g = GROUPS[e.group] || {}, url = await photoURL(id), hist = exHistory(id), pts = hist.filter(r => r.load != null && (r.unit || 'kg') === unitOf(id));
  let spark = '';
  if (pts.length >= 2) {
    const ys = pts.map(p => p.load), mn = Math.min(...ys), mx = Math.max(...ys), W = 300, H = 60;
    const xy = pts.map((p, k) => `${(k / (pts.length - 1)) * W},${H - 6 - ((p.load - mn) / ((mx - mn) || 1)) * (H - 12)}`).join(' ');
    spark = `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
      <p class="mut">${loadLabel(mn, id)} → ${loadLabel(ys[ys.length - 1], id)} · max ${loadLabel(mx, id)}</p>`;
  }
  const icn = { done: 'check', up: 'up', down: 'down' }, miss = missingEquip(id);
  return `<p><a href="#/prog" data-act="back" class="row" style="display:inline-flex;gap:4px">${ic('left', 's')} Retour</a></p>
    ${mediaBlock(id, url)}
    <h1 style="margin-top:16px;margin-bottom:6px">${h(e.name)}</h1>
    <div class="groups"><span data-muscle="${h(e.group)}">${dot(e.group)}${h(g.label)}</span>${e.page ? `<span class="mut">${ic('book', 's')} p. ${h(e.page)}</span>` : ''}${e.uni ? '<span class="tag">Unilatéral</span>' : ''}</div>
    ${tipsHtml(id, e)}
    <div class="card switch"><span>Disponible<br><span class="mut">${(e.req || []).length ? h(e.req.map(r => EQUIPMENT[r] || r).join(' · ')) : 'Sans matériel'}${miss.length ? ' — manque : ' + h(miss.map(k => EQUIPMENT[k]).join(', ')) : ''}</span></span>
      <input type="checkbox" data-act="avail" data-id="${h(id)}" ${available(id) ? 'checked' : ''}></div>
    <div class="card">
      <label style="margin-top:0">Unité</label>
      <div class="seg" data-seg="unit-${h(id)}">
        <button data-act="unit" data-id="${h(id)}" data-v="kg" class="${!isLvl(id) ? 'on' : ''}">Kilos</button>
        <button data-act="unit" data-id="${h(id)}" data-v="niv" class="${isLvl(id) ? 'on' : ''}">Niveaux machine</button>
      </div>
      <label>Charge de référence${isLvl(id) ? ` (niveau 1 à ${LEVEL_MAX})` : isPdc(id) ? ' (lest en kg)' : ''}</label>
      <div class="stepper"><button type="button" data-act="tg" data-id="${h(id)}" data-d="-1" aria-label="Moins">−</button>
        <input type="number" inputmode="decimal" step="${isLvl(id) ? 1 : 0.5}" id="tg-in" value="${baseLoad(id) ?? ''}" placeholder="—">
        <button type="button" data-act="tg" data-id="${h(id)}" data-d="1" aria-label="Plus">+</button></div>
      <button class="btn-small full" data-act="tgsave" data-id="${h(id)}">Enregistrer</button>
    </div>
    <h3>Progression</h3>
    <div class="card">${spark || '<p class="mut">Pas encore assez de données.</p>'}
      ${hist.slice().reverse().slice(0, 30).map(r => `<div class="res"><span class="k">${ic(icn[r.status] || 'check', 's')} ${fmtDay(r.day)}</span><span class="mut">${loadLabel(r.load, id)}${r.reps ? ' · ' + h(r.reps) : ''}</span></div>`).join('')}
    </div>`;
}
function tipsHtml(id, e) {
  return `<div class="card"><label style="margin-top:0">Points clés</label>
    <textarea id="tips-in">${h(db.tips[id] ?? e.tips ?? '')}</textarea>
    <button class="btn-small full" style="margin-top:8px" data-act="tipsave" data-id="${h(id)}">Enregistrer</button></div>`;
}

function viewExos() {
  const all = allExercises(), byG = {};
  Object.entries(all).forEach(([k, v]) => (byG[v.group] = byG[v.group] || []).push(k));
  const nOk = Object.keys(all).filter(available).length;
  return `<p><a href="#/settings" class="row" style="display:inline-flex;gap:4px">${ic('left', 's')} Réglages</a></p><h1>Exercices</h1>
    <p class="mut">${nOk}/${Object.keys(all).length} disponibles. Ce qui est désactivé est remplacé automatiquement dans les programmes.
      Sur la machine, choisis comment tu fais l'exercice : en kilos ou en niveaux (1 à ${LEVEL_MAX}). Sinon, l'app te le demande la première fois.</p>
    ${Object.keys(GROUPS).filter(g => byG[g]).map(g => `
      <h3 class="row" style="gap:8px">${dot(g)}${GROUPS[g].label}</h3>
      <div class="card" style="padding:0 16px">${byG[g].map(k => {
        const miss = missingEquip(k), forced = k in db.overrides;
        return `<div class="switch line"><a href="#/exo/${h(k)}" style="color:inherit" class="grow">${h(all[k].name)}
          ${miss.length && !forced ? `<br><span class="mut">manque : ${h(miss.map(m => EQUIPMENT[m]).join(', '))}</span>` : forced ? '<br><span class="mut">réglé manuellement</span>' : ''}</a>
          <input type="checkbox" data-act="avail" data-id="${h(k)}" ${available(k) ? 'checked' : ''}></div>
          ${isMachine(k) && available(k) ? `<div class="seg mini" data-seg="u-${h(k)}" style="margin:-4px 0 10px">
            <button data-act="unit" data-id="${h(k)}" data-v="kg" class="${db.units[k] === 'kg' ? 'on' : ''}">Kilos</button>
            <button data-act="unit" data-id="${h(k)}" data-v="niv" class="${db.units[k] === 'niv' ? 'on' : ''}">Niveaux</button></div>` : ''}`;
      }).join('')}</div>`).join('')}`;
}

function weekStart(dStr) { const d = parseDay(dStr); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dayStr(d); }
function chartWeeks() {
  const W = 12, start = weekStart(addDays(dayStr(), -7 * (W - 1)));
  const weeks = Array.from({ length: W }, (_, k) => ({ d: addDays(start, 7 * k), s: 0, k: 0 }));
  db.logs.forEach(l => {
    if (l.day < start) return;
    const idx = Math.floor(daysBetween(start, l.day) / 7); if (idx < 0 || idx >= W) return;
    if (l.type === 'session') weeks[idx].s++; else if (l.type === 'skip') weeks[idx].k++;
  });
  const mx = Math.max(5, ...weeks.map(w => w.s)), CW = 320, CH = 130, bw = CW / W;
  const bars = weeks.map((w, k) => {
    const hh = (w.s / mx) * (CH - 36), x = k * bw + 4, y = CH - 16 - hh;
    return `<rect x="${x}" y="${y}" width="${bw - 8}" height="${Math.max(hh, 2)}" rx="4" fill="${k === W - 1 ? 'var(--acc)' : 'rgba(125,211,176,.45)'}"/>
      ${w.s ? `<text x="${x + (bw - 8) / 2}" y="${y - 4}" text-anchor="middle" font-size="9" fill="#c9cfd6">${w.s}</text>` : ''}
      ${w.k ? `<circle cx="${x + (bw - 8) / 2}" cy="${CH - 8}" r="2.5" fill="var(--bad)"/>` : ''}`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${CW} ${CH}">${bars}</svg>
    <div class="row between mut" style="font-size:.72rem"><span>il y a 12 sem.</span><span>cette semaine</span></div>`;
}
function chartGroups() {
  const from = addDays(dayStr(), -29), sets = {};
  db.logs.filter(l => l.type === 'session' && l.day >= from).forEach(l => l.results.forEach(r => {
    if (r.status === 'none') return;
    const g = exo(r.ex).group; sets[g] = (sets[g] || 0) + (r.sets || 3);
  }));
  const mx = Math.max(1, ...Object.values(sets));
  return Object.keys(GROUPS).map(g => `<div class="hbar" data-muscle="${g}"><span>${GROUPS[g].short}</span>
    <span class="t"><b style="width:${((sets[g] || 0) / mx) * 100}%;background:${GROUPS[g].color}"></b></span><span class="v">${sets[g] || 0}</span></div>`).join('');
}
function viewHist() {
  const logs = db.logs.filter(l => l.type !== 'rest').slice().reverse();
  const from = addDays(dayStr(), -29), l30 = db.logs.filter(l => l.day >= from);
  const nS = l30.filter(l => l.type === 'session').length, nK = l30.filter(l => l.type === 'skip').length;
  const ups = l30.filter(l => l.type === 'session').flatMap(l => l.results).filter(r => r.status === 'up').length;
  const icn = { done: ['check', 'var(--acc)'], up: ['up', 'var(--up)'], down: ['down', 'var(--down)'], none: ['x', 'var(--mut)'] };
  const list = logs.slice(0, 100).map(l => {
    if (l.type === 'skip') return `<div class="card row" style="padding:12px 16px;border-color:rgba(255,122,133,.3)"><span style="color:var(--bad)">${ic('x', 's')}</span><span class="grow">${h(l.sessionName)} <span class="mut">sautée</span></span><span class="mut">${fmtDay(l.day)}</span></div>`;
    const nUp = l.results.filter(r => r.status === 'up').length, nDone = l.results.filter(r => r.status !== 'none').length;
    return `<details class="card" style="padding:12px 16px"><summary class="row"><span class="grow"><b style="font-weight:600">${h(l.sessionName)}</b><br>
      <span class="mut">${nDone}/${l.results.length} exercices${nUp ? ` · ${nUp} progrès` : ''}${l.reprise ? ` · reprise ${Math.round(l.reprise * 100)} %` : ''}</span></span>
      <span class="mut">${fmtDay(l.day)}</span><span class="chev">${ic('chev', 's')}</span></summary>
      <div style="margin-top:8px">${l.results.map(r => `<div class="res"><span class="k"><span style="color:${icn[r.status][1]}">${ic(icn[r.status][0], 's')}</span>${h(exo(r.ex).name)}</span><span class="mut">${r.status === 'none' ? '—' : loadLabel(r.load, r.ex)}${r.reps ? ' · ' + h(r.reps) : ''}</span></div>`).join('')}</div>
      <div style="text-align:right"><button class="btn-small btn-danger" data-act="dellog" data-id="${h(l.id)}">${ic('trash', 's')} Supprimer</button></div>
    </details>`;
  }).join('');
  return `<h1>Historique</h1>
    <a class="card row" href="#/bilan" style="color:inherit;padding:14px 16px">${ic('chart')}<span class="grow"><b style="font-weight:600">Bilan du mois</b><br><span class="mut">Résumé pour le coach et ses décisions</span></span>${ic('right', 's')}</a>
    <h3>30 derniers jours</h3>
    <div class="metrics" style="margin-top:0">
      <div class="glass"><b>${nS}</b><small>séances</small></div>
      <div class="glass"><b>${ups}</b><small>progrès</small></div>
      <div class="glass"><b style="color:${nK ? 'var(--bad)' : 'inherit'}">${nK}</b><small>sautées</small></div>
    </div>
    <h3>Séances par semaine</h3><div class="card">${chartWeeks()}</div>
    <h3>Séries par muscle · 30 jours</h3><div class="card">${chartGroups()}<p class="mut" style="font-size:.78rem;margin-top:10px">Maintiens un muscle appuyé pour le voir sur le corps.</p></div>
    <h3>Journal</h3>${list || '<div class="card"><p class="mut">Rien pour l\'instant.</p></div>'}`;
}

async function viewSettings() {
  let persisted = null;
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (_) {}
  const nPhotos = (await idb.keys('photos')).length, nEx = Object.keys(allExercises()), nOk = nEx.filter(available).length;
  return `<h1>Réglages</h1>

    <h3>Format des séances</h3>
    <div class="card">
      <div class="seg" data-seg="split">${[[0, 'Complètes'], [2, '2 ex.'], [3, '3 ex.'], [4, '4 ex.']].map(([v, l]) => `<button data-act="split" data-v="${v}" class="${db.split === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="mut" style="margin-top:10px">${db.split ? `Chaque séance du programme est découpée en parties de ${db.split} exercices max. Une partie par entraînement, dans l'ordre : tout le programme est couvert, rien n'est sauté.` : 'Séances complètes, avec les jours de repos du programme.'}</p>
    </div>

    <h3>Matériel</h3>
    <div class="card" style="padding:0 16px">
      ${Object.entries(EQUIPMENT).map(([k, label]) => `<div class="switch line"><span>${h(label)}</span><input type="checkbox" data-act="equip" data-id="${k}" ${db.equipment[k] !== false ? 'checked' : ''}></div>`).join('')}
    </div>
    <div class="stack">
      ${!db.equipSetup ? '<button class="full btn-primary" data-act="equipok">C\'est mon matériel</button>' : ''}
      <a class="btn full" href="#/exos">Affiner par exercice · ${nOk}/${nEx.length} ${ic('right', 's')}</a>
    </div>

    <h3>Progression</h3>
    <div class="card">
      <div class="switch"><span>Mode reprise<br><span class="mut">Après une pause : charges réduites qui remontent chaque semaine</span></span>
        <input type="checkbox" data-act="reprise" ${db.reprise.active ? 'checked' : ''}></div>
      <label>Durée</label>
      <div class="seg" data-seg="rep">${[2, 3, 4].map(v => `<button data-act="repweeks" data-v="${v}" class="${db.repriseWeeks === v ? 'on' : ''}">${v} semaines</button>`).join('')}</div>
      <p class="mut" style="margin-top:10px">${repriseSteps().map((f, k) => `Sem. ${k + 1} : ${Math.round(f * 100)} %`).join(' · ')} · puis 100 %.<br>
        Exemple : 40 kg habituels → ${round05(40 * repriseSteps()[0])} kg la 1re semaine.</p>
      ${db.reprise.active ? `<div class="banner acc" style="margin-bottom:0">${ic('repeat', 's')}<span class="grow">En cours : semaine ${repriseWeek() + 1}/${repriseSteps().length} · ${Math.round(repriseFactor() * 100)} %</span></div>
        <div class="row" style="margin-top:8px"><button class="btn-small grow" data-act="rep" data-d="-1">${ic('left', 's')} Palier</button><button class="btn-small grow" data-act="rep" data-d="1">Palier ${ic('right', 's')}</button></div>` : ''}
      <label>Plus petit écart de charge possible avec tes disques</label>
      <div class="seg" data-seg="step">${[1, 1.25, 2, 2.5, 5].map(v => `<button data-act="step" data-v="${v}" class="${db.step == v ? 'on' : ''}">${String(v).replace('.', ',')}</button>`).join('')}</div>
      <p class="mut" style="margin-top:10px">Monte d'abord les reps. Après ${STREAK_FOR_LOAD_UP} séances validées à la même charge, l'app propose d'augmenter (×2 pour les jambes). Sur la machine à niveaux : après ${STREAK_FOR_LEVEL} séances, elle propose de tenter le niveau suivant sur la 1re série.</p>
    </div>

    <h3>Profil pour le coach</h3>
    <div class="card">
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        <div><label for="pf-age" style="margin-top:0">Âge</label><input id="pf-age" data-prof="age" inputmode="numeric" maxlength="3" value="${h(db.profile.age)}"></div>
        <div><label for="pf-h" style="margin-top:0">Taille (cm)</label><input id="pf-h" data-prof="height" inputmode="numeric" maxlength="4" value="${h(db.profile.height)}"></div>
        <div><label for="pf-w" style="margin-top:0">Poids (kg)</label><input id="pf-w" data-prof="weight" inputmode="decimal" maxlength="5" value="${h(db.profile.weight)}"></div>
      </div>
      <label for="pf-goal">Objectif</label>
      <input id="pf-goal" data-prof="goal" maxlength="160" value="${h(db.profile.goal)}">
      <p class="mut" style="margin-bottom:0">Reste sur ton téléphone. N'apparaît que dans le résumé que tu copies pour le coach.</p>
    </div>

    <h3>Sauvegarde</h3>
    <div class="card stack">
      <p class="mut" style="margin:0">Dernier export : ${db.lastExport ? new Date(db.lastExport).toLocaleString('fr-FR') : 'jamais'} · ${nPhotos} photo(s) perso</p>
      <button class="full btn-primary" data-act="export" data-p="1" style="position:relative">${ic('save', 's')} Exporter</button>
      <button class="full" data-act="export" data-p="0">Exporter sans photos</button>
      <button class="full" data-act="import">${ic('upload', 's')} Importer</button>
      ${persisted === false ? '<button class="full btn-ghost" data-act="persist">Protéger le stockage</button>' : ''}
    </div>

    <h3>Données</h3>
    <div class="card"><button class="full btn-danger hold" data-hold="reset" data-ms="3000" data-confirm="Tout effacer ? Historique, charges et photos seront supprimés."><span class="hold-fill"></span><span class="hold-txt">${ic('trash', 's')} Maintenir 3 s pour tout effacer</span></button>
      <p class="mut" style="margin-bottom:0;font-size:.8rem">Pense à exporter avant.</p></div>
    <p class="mut" style="text-align:center;font-size:.78rem">${APP_NAME} · version ${h(await appVersion())}<br>Photos : Free Exercise DB (domaine public), retouchées<br>
      <button class="btn-link" data-act="checkupdate">Rechercher une mise à jour</button></p>`;
}


/* ---------------- Carte du corps (appui long sur un muscle) ---------------- */
function bodySVG(sel) {
  const on = g => g === sel ? (GROUPS[g]?.color || '#7dd3b0') : 'rgba(255,255,255,.13)';
  const N = 'rgba(255,255,255,.07)';
  const pair = (fn, cx, dx) => fn(cx - dx) + fn(cx + dx);
  const E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  const common = cx => `<circle cx="${cx}" cy="20" r="11" fill="${N}"/><rect x="${cx - 5}" y="30" width="10" height="8" rx="3" fill="${N}"/>
    ${pair(x => `<circle cx="${x}" cy="111" r="4.5" fill="${N}"/>`, cx, 37)}
    <rect x="${cx - 17}" y="96" width="34" height="13" rx="6" fill="${N}"/>
    ${pair(x => E(x, 160, 5, 4, N), cx, 9)}${pair(x => E(x, 203, 6, 3.5, N), cx, 10)}`;
  const front = cx => common(cx)
    + pair(x => E(x, 46, 9, 8, on('epaules')), cx, 22)
    + pair(x => E(x, 53, 11, 9, on('pecs')), cx, 10)
    + `<rect x="${cx - 10}" y="64" width="20" height="32" rx="6" fill="${on('abdos')}"/>`
    + pair(x => E(x, 79, 4, 13, on('abdos')), cx, 15)
    + pair(x => E(x, 67, 6, 12, on('biceps')), cx, 30)
    + pair(x => E(x, 92, 5, 13, on('avantbras')), cx, 35)
    + pair(x => E(x, 133, 9, 24, on('quadri')), cx, 9)
    + pair(x => E(x, 181, 6, 17, on('mollets')), cx, 9);
  const back = cx => common(cx)
    + `<path d="M${cx - 14} 37 L${cx + 14} 37 L${cx + 21} 50 L${cx} 62 L${cx - 21} 50 Z" fill="${on('dos')}"/>`
    + pair(x => E(x, 70, 10, 16, on('dos')), cx, 12)
    + `<rect x="${cx - 7}" y="84" width="14" height="12" rx="4" fill="${on('dos')}"/>`
    + pair(x => E(x, 46, 9, 8, on('epaules')), cx, 22)
    + pair(x => E(x, 67, 6, 12, on('triceps')), cx, 30)
    + pair(x => E(x, 92, 5, 13, on('avantbras')), cx, 35)
    + pair(x => E(x, 109, 10, 9, on('fessiers')), cx, 9)
    + pair(x => E(x, 138, 8, 21, on('ischio')), cx, 9)
    + pair(x => E(x, 179, 7, 15, on('mollets')), cx, 9);
  return `<svg viewBox="0 0 220 226" class="bodymap">${front(55)}${back(165)}
    <text x="55" y="222" text-anchor="middle" font-size="9" fill="#8a929c">FACE</text>
    <text x="165" y="222" text-anchor="middle" font-size="9" fill="#8a929c">DOS</text></svg>`;
}
let pressTimer = null;
function showBody(g) {
  const el = $('#bodypop'); if (!el || !GROUPS[g]) return;
  el.innerHTML = `<div class="row" style="gap:8px;justify-content:center;margin-bottom:8px">${dot(g)}<b>${GROUPS[g].label}</b></div>${bodySVG(g)}`;
  el.hidden = false; vib(15);
}
function hideBody() { clearTimeout(pressTimer); const el = $('#bodypop'); if (el) el.hidden = true; }
document.addEventListener('pointerdown', e => {
  const m = e.target.closest('[data-muscle]'); if (!m) return;
  clearTimeout(pressTimer); pressTimer = setTimeout(() => showBody(m.dataset.muscle), 220);
});
['pointerup', 'pointercancel', 'scroll'].forEach(t => document.addEventListener(t, hideBody, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-muscle]')) e.preventDefault(); });

/* ---------------- Routeur ---------------- */
function renderTabs(tab) {
  const nav = $('#tabs');
  if (!nav.querySelector('.tpill')) {
    const t = [['home', '#/', 'Aujourd\'hui', 'home'], ['prog', '#/prog', 'Programme', 'list'], ['hist', '#/hist', 'Historique', 'chart'], ['settings', '#/settings', 'Réglages', 'sliders']];
    nav.innerHTML = '<span class="tpill" aria-hidden="true"></span>' + t.map(([k, href, label, icon]) => `<a href="${href}" data-tab="${k}">${ic(icon)}${label}</a>`).join('');
  }
  let on = null;
  nav.querySelectorAll('a').forEach(a => { const x = a.dataset.tab === tab; a.classList.toggle('on', x); if (x) on = a; });
  const pill = nav.querySelector('.tpill');
  if (on && on.offsetWidth) { pill.style.left = on.offsetLeft + 'px'; pill.style.width = on.offsetWidth + 'px'; pill.style.opacity = 1; }
}
/* Pastille qui glisse dans les sélecteurs (.seg) */
const segMem = {};
function glideSegs() {
  document.querySelectorAll('.seg[data-seg]').forEach(seg => {
    let pill = seg.querySelector('.spill');
    if (!pill) { pill = document.createElement('span'); pill.className = 'spill'; pill.setAttribute('aria-hidden', 'true'); seg.prepend(pill); }
    const on = seg.querySelector('button.on'), key = seg.dataset.seg;
    if (!on) { pill.style.opacity = 0; delete segMem[key]; return; }
    const to = { l: on.offsetLeft, t: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, from = segMem[key];
    const put = p => { pill.style.left = p.l + 'px'; pill.style.top = p.t + 'px'; pill.style.width = p.w + 'px'; pill.style.height = p.h + 'px'; };
    pill.style.opacity = 1;
    if (from && !reduced()) { pill.style.transition = 'none'; put(from); void pill.offsetWidth; pill.style.transition = ''; }
    put(to); segMem[key] = to;
  });
}
const rollMem = {}, liquidMem = {};
function afterRender() {
  glideSegs();
  // reflet de chargement tant que l'illustration n'est pas là
  document.querySelectorAll('.media > img:first-child').forEach(img => {
    if (img.complete) return;
    const m = img.closest('.media'); m.classList.add('loading');
    const done = () => m.classList.remove('loading');
    img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true });
  });
  // chiffre qui défile quand la charge change
  document.querySelectorAll('[data-roll]').forEach(el => {
    const k = el.dataset.roll, v = el.textContent;
    if (rollMem[k] != null && rollMem[k] !== v && !reduced()) { el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll'); }
    rollMem[k] = v;
  });
  // remplissage liquide du cap du mois
  document.querySelectorAll('.liquid-card').forEach(card => {
    const lq = card.querySelector('.liquid'), to = Number(card.dataset.liquid) || 0, key = card.dataset.lkey;
    let from = liquidMem[key];
    if (from == null) { try { from = Number(localStorage.getItem('fc-liq-' + key)); } catch (_) { from = 0; } }
    if (!isFinite(from)) from = 0;
    lq.style.transition = 'none'; lq.style.height = (reduced() ? to : from) + '%'; void lq.offsetWidth; lq.style.transition = '';
    requestAnimationFrame(() => { lq.style.height = to + '%'; });
    if (from !== to && !reduced()) lq.classList.add('wavy');
    liquidMem[key] = to; try { localStorage.setItem('fc-liq-' + key, String(to)); } catch (_) {}
  });
}
async function render() {
  const [, route, arg] = (location.hash || '#/').split('/');
  if (checkRepriseEnd()) save();
  if (autoRest()) save();
  const run = route === 'run' || route === 'end';
  document.body.classList.toggle('run', run);
  if (run) keepAwake(); else releaseAwake();
  let html;
  if (route === 'run') html = await viewRun(parseInt(arg, 10) || 0);
  else if (route === 'end') html = viewEnd();
  else if (route === 'prog') html = viewProg();
  else if (route === 'exo') html = await viewExo(decodeURIComponent(arg || ''));
  else if (route === 'exos') html = viewExos();
  else if (route === 'progs') html = viewProgs();
  else if (route === 'hist') html = viewHist();
  else if (route === 'settings') html = await viewSettings();
  else if (route === 'bilan') html = viewBilan(arg);
  else if (route === 'coach') html = viewCoach();
  else html = viewHome();
  const y = window.scrollY, app = $('#app');
  app.innerHTML = html;
  // Animations : glissement entre exercices, apparition douce entre écrans
  const idx = route === 'run' ? (parseInt(arg, 10) || 0) : null;
  if (!render.keep) {
    let cls = 'v-enter';
    if (idx != null && render.lastIdx != null && render.lastRoute === 'run' && idx !== render.lastIdx) cls = idx > render.lastIdx ? 'slide-l' : 'slide-r';
    app.classList.remove('v-enter', 'slide-l', 'slide-r'); void app.offsetWidth; app.classList.add(cls);
  }
  render.lastRoute = route; render.lastIdx = idx;
  renderTabs({ prog: 'prog', progs: 'prog', exo: 'prog', hist: 'hist', bilan: 'hist', coach: 'hist', settings: 'settings', exos: 'settings' }[route] || 'home');
  afterRender();
  if (render.keep) { window.scrollTo(0, y); render.keep = false; } else window.scrollTo(0, 0);
}
function rerenderInPlace() { render.keep = true; return render(); }

async function keepAwake() { try { if (!wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch (_) {} }
function releaseAwake() { try { wakeLock && wakeLock.release(); } catch (_) {} wakeLock = null; }

/* ---------------- Événements ---------------- */
let lastPt = null;
document.addEventListener('pointerdown', e => { lastPt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
/* Maintenir pour confirmer : se remplit, se vide si on lâche trop tôt */
let holdT = null, holdEl = null;
async function runHold(kind) {
  if (kind === 'skip') skipSession();
  else if (kind === 'cancel') { db.current = null; await save(); location.hash = '#/'; toast('Séance annulée.'); }
  else if (kind === 'reset') { db = DEFAULT_DB(); await save(); await idb.clear('photos'); photoCache = {}; planCache.clear(); location.hash = '#/'; render(); toast('Toutes les données ont été effacées.'); }
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-hold]'); if (!b) return;
  const ms = Number(b.dataset.ms) || 1200;
  holdEl = b; b.style.setProperty('--ms', ms + 'ms'); b.classList.add('holding'); vib(8);
  holdT = setTimeout(() => { b.classList.remove('holding'); holdEl = null; vib(60); runHold(b.dataset.hold); }, ms);
});
const holdEnd = () => { if (!holdEl) return; clearTimeout(holdT); holdEl.classList.remove('holding'); holdEl = null; };
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, holdEnd, true));
document.addEventListener('pointermove', e => {
  if (!holdEl) return;
  const r = holdEl.getBoundingClientRect();
  if (e.clientX < r.left - 20 || e.clientX > r.right + 20 || e.clientY < r.top - 20 || e.clientY > r.bottom + 20) holdEnd();
}, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

document.addEventListener('click', async ev => {
  const hb = ev.target.closest('[data-hold]');
  if (hb) { if (ev.detail === 0 && await confirmDlg('Confirmer', h(hb.dataset.confirm || ''), 'Confirmer', true)) runHold(hb.dataset.hold); return; }
  const go = ev.target.closest('[data-go]');
  if (go) { location.hash = go.dataset.go === 'end' ? '#/end' : `#/run/${go.dataset.go}`; return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const a = el.dataset.act;
  if (a === 'start') startSession(el.dataset.sid);
  else if (a === 'skiprest') { setCursor(cursor() + 1); await save(); render(); }
  else if (a === 'mark') mark(Number(el.dataset.i), el.dataset.s);
  else if (a === 'swap') swapDialog(Number(el.dataset.i));
  else if (a === 'applysug') { db.targets[el.dataset.id] = { load: normLoad(el.dataset.id, Number(el.dataset.l)) }; await save(); vib(30); rerenderInPlace(); }
  else if (a === 'feel') {
    const f = db.current && (db.current.feel || (db.current.feel = {})); if (!f) return;
    const k = el.dataset.k, v = el.dataset.v;
    if (k === 'effort') f.effort = Number(v);
    else if (k === 'forme') f.forme = Number(v);
    else if (k === 'pain') { f.pain = v === '1'; if (!f.pain) f.zone = null; }
    else if (k === 'zone') f.zone = f.zone === v ? null : v;
    vib(8); await save(); rerenderInPlace();
  }
  else if (a === 'unit') { db.units[el.dataset.id] = el.dataset.v; vib(8); await save(); rerenderInPlace(); }
  else if (a === 'copyprompt') copyPrompt(el.dataset.mk, el);
  else if (a === 'pastecoach') pasteCoach(el.dataset.mk);
  else if (a === 'coachdec') { if (db.coachPending) { db.coachPending.choice[Number(el.dataset.i)] = el.dataset.v; vib(8); await save(); rerenderInPlace(); } }
  else if (a === 'coachapply') applyCoach();
  else if (a === 'coachdrop') { if (await confirmDlg('Ignorer cette réponse ?', 'Aucune décision ne sera appliquée.', 'Ignorer', true)) { db.coachPending = null; await save(); location.hash = '#/bilan'; } }
  else if (a === 'leave') location.hash = '#/';
  else if (a === 'back') { ev.preventDefault(); history.length > 1 ? history.back() : (location.hash = '#/prog'); }
  else if (a === 'finish') finishSession();
  else if (a === 'photo') photoMenu(el.dataset.id);
  else if (a === 'setcursor') {
    const k = Number(el.dataset.k), sid = planOf().rotation[k];
    if (await confirmDlg('Reprendre le cycle ici ?', `La prochaine séance sera « ${h(sid === 'rest' ? 'Repos' : sessionTitle(sessionOf(sid)))} ».`, 'Confirmer')) { setCursor(k); await save(); location.hash = '#/'; }
  }
  else if (a === 'tg') {
    const i = $('#tg-in'), id = el.dataset.id, v = (parseFloat(i.value) || 0) + Number(el.dataset.d) * (isLvl(id) ? 1 : db.step);
    i.value = isLvl(id) ? Math.max(1, Math.min(LEVEL_MAX, Math.round(v))) : Math.max(0, round05(v));
  }
  else if (a === 'tgsave') { const v = parseFloat($('#tg-in').value), id = el.dataset.id; db.targets[id] = { load: isNaN(v) ? null : normLoad(id, v) }; await save(); vib(20); toast('Charge enregistrée.'); }
  else if (a === 'tipsave') { db.tips[el.dataset.id] = $('#tips-in').value.trim(); await save(); vib(20); toast('Notes enregistrées.'); }
  else if (a === 'dellog') { if (await confirmDlg('Supprimer cette entrée ?', 'Elle disparaît de l\'historique.', 'Supprimer', true)) { db.logs = db.logs.filter(l => l.id !== el.dataset.id); await save(); rerenderInPlace(); } }
  else if (a === 'setprog') { if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.'); db.programId = el.dataset.id; await save(); location.hash = '#/prog'; }
  else if (a === 'delprog') { ev.stopPropagation(); if (await confirmDlg('Supprimer ce programme ?', '', 'Supprimer', true)) { delete db.customPrograms[el.dataset.id]; planCache.clear(); await save(); render(); } }
  else if (a === 'split') {
    if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.');
    const v = Number(el.dataset.v); if (v === db.split) return;
    setSplit(v); await save(); rerenderInPlace();
  }
  else if (a === 'step') { db.step = Number(el.dataset.v); await save(); rerenderInPlace(); }
  else if (a === 'repweeks') { db.repriseWeeks = Number(el.dataset.v); await save(); rerenderInPlace(); }
  else if (a === 'equipok') { db.equipSetup = true; await save(); rerenderInPlace(); }
  else if (a === 'rep') {
    const d = parseDay(db.reprise.start); d.setDate(d.getDate() - 7 * Number(el.dataset.d));
    db.reprise.start = dayStr(d); if (daysBetween(db.reprise.start, dayStr()) < 0) db.reprise.start = dayStr();
    await save(); rerenderInPlace();
  }
  else if (a === 'export') exportData(el.dataset.p === '1', el);
  else if (a === 'import') { const i = $('#file-import'); i.value = ''; i.click(); }
  else if (a === 'persist') { try { await navigator.storage.persist(); } catch (_) {} rerenderInPlace(); }
  else if (a === 'update') { const w = swReg && swReg.waiting; if (w) w.postMessage({ type: 'SKIP_WAITING' }); else location.reload(); }
  else if (a === 'checkupdate') {
    if (!swReg) return alertDlg('Mises à jour indisponibles ici.');
    await swReg.update().catch(() => {});
    setTimeout(() => { if (!swReg.waiting && !swReg.installing) alertDlg('Tu as la dernière version.'); }, 1500);
  }
});
document.addEventListener('change', async ev => {
  const el = ev.target, a = el.dataset.act;
  if (a === 'reprise') { db.reprise = el.checked ? { active: true, start: dayStr() } : { active: false, start: null }; await save(); rerenderInPlace(); }
  else if (a === 'equip') { db.equipment[el.dataset.id] = el.checked; db.equipSetup = true; await save(); rerenderInPlace(); }
  else if (el.dataset.prof) { db.profile[el.dataset.prof] = str(el.value, el.dataset.prof === 'goal' ? 160 : 5).trim(); await save(); }
  else if (el.hasAttribute('data-feel-note')) { if (db.current) { (db.current.feel || (db.current.feel = {})).note = str(el.value, 200); await save(); } }
  else if (a === 'avail') {
    const id = el.dataset.id, eqOk = missingEquip(id).length === 0;
    if (el.checked === eqOk) delete db.overrides[id]; else db.overrides[id] = el.checked;
    await save(); rerenderInPlace();
  }
});
$('#file-photo-cam').addEventListener('change', onPhotoFile);
$('#file-photo-gal').addEventListener('change', onPhotoFile);
$('#file-import').addEventListener('change', importFile);
window.addEventListener('hashchange', render);
// Balayage : la carte suit le doigt, penche selon la vitesse et revient en place si le geste est trop court
let drag = null;
document.addEventListener('touchstart', e => {
  drag = null;
  if (!document.body.classList.contains('run') || $('#dlg').open || e.touches.length !== 1) return;
  if (e.target.closest('input, textarea, [data-hold], .seg')) return;
  const el = $('.runbody'); if (!el || !el.contains(e.target)) return;
  const t = e.touches[0];
  drag = { x: t.clientX, y: t.clientY, lx: t.clientX, lt: Date.now(), v: 0, dx: 0, el, on: false };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!drag) return;
  const t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { drag.on = true; drag.el.style.transition = 'none'; }
    else if (Math.abs(dy) > 12) { drag = null; return; }
    else return;
  }
  const now = Date.now(); drag.v = (t.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = t.clientX; drag.lt = now;
  const i = parseInt((location.hash.split('/')[2]) || '0', 10) || 0;
  drag.edge = dx > 0 && i === 0;
  drag.dx = dx;
  const tx = drag.edge ? dx * 0.3 : dx, rot = reduced() ? 0 : Math.max(-6, Math.min(6, drag.v * 7));
  drag.el.style.transform = `translateX(${tx}px) rotate(${rot}deg)`;
}, { passive: true });
document.addEventListener('touchend', () => {
  const d = drag; drag = null;
  if (!d || !d.on) return;
  const [, route, arg] = location.hash.split('/');
  const i = parseInt(arg, 10) || 0, n = db.current ? curItems().length : 0, el = d.el;
  const go = route === 'run' && !d.edge && (Math.abs(d.dx) > 90 || (Math.abs(d.v) > 0.55 && Math.abs(d.dx) > 30));
  if (go) {
    const dir = d.dx < 0 ? -1 : 1;
    el.style.transition = 'transform .16s ease-in, opacity .16s';
    el.style.transform = `translateX(${dir * window.innerWidth * 0.6}px) rotate(${reduced() ? 0 : dir * 4}deg)`; el.style.opacity = '0';
    setTimeout(() => { location.hash = dir < 0 ? (i + 1 < n ? `#/run/${i + 1}` : '#/end') : `#/run/${i - 1}`; }, 140);
  } else {
    el.style.transition = 'transform .45s cubic-bezier(.2, 1.5, .4, 1)'; el.style.transform = '';
  }
}, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (swReg) swReg.update().catch(() => {});
  if (document.body.classList.contains('run')) { wakeLock = null; keepAwake(); } else rerenderInPlace();
});

/* ---------------- Démarrage ---------------- */
function mergeDefaults(saved) {
  const d = DEFAULT_DB(), out = Object.assign(d, saved);
  out.equipment = Object.assign(DEFAULT_DB().equipment, saved.equipment || {});
  if ((saved.version || 1) < 3) {
    // v2 → v3 : curseurs indexés par "programme|format"
    const old = saved.cursors || {}; out.cursors = {};
    Object.entries(old).forEach(([k, v]) => { if (!k.includes('|')) out.cursors[k + '|0'] = v; else out.cursors[k] = v; });
    if (!('split' in saved)) out.split = 3;
    out.version = 3;
  }
  return out;
}
async function boot() {
  try {
    const [cat, index] = await Promise.all([fetch('programs/exercises.json').then(r => r.json()), fetch('programs/index.json').then(r => r.json())]);
    CATALOG = cat;
    (await Promise.all(index.map(x => fetch('programs/' + x.file).then(r => r.json())))).forEach(p => BUILTIN[p.id] = p);
  } catch (e) { $('#app').innerHTML = `<div class="banner bad">Impossible de charger les programmes : ${h(e.message)}</div>`; return; }
  let saved = await idb.get('kv', 'db');
  if (!saved) saved = await migrateLegacy();
  if (saved) {
    const cur = saved.current, cp = saved.coachPending;
    db = sanitizeDB(mergeDefaults(saved));
    if (cur && allPrograms()[cur.programId]) db.current = cur;  // la séance locale en cours est conservée
    if (cp) db.coachPending = sanitizePending(cp);
    if (db.current && db.current.split == null) db.current.split = 0;
  } else { try { navigator.storage?.persist?.(); } catch (_) {} }
  await save();
  render();
}
initSW();
boot();
