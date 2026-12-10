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
function effLoad(id) { const b = baseLoad(id); return b == null ? null : round05(b * repriseFactor()); }
function loadLabel(load, id) {
  const n = load == null || load === '' ? null : Number(load);
  if (isPdc(id)) return !n ? 'PDC' : `PDC +${n}`;
  return n == null || !isFinite(n) ? '— kg' : `${n} kg`;
}
function setsCount(it) { return repriseFactor() < 1 ? it.sets[0] : it.sets[1]; }
function setsLabel(it) { const [a, b] = it.sets.map(Number); return repriseFactor() < 1 ? String(a) : (a === b ? String(a) : `${a}–${b}`); }
function repsLabel(it, id) { const [a, b] = it.reps.map(Number); return (a === b ? String(a) : `${a}→${b}`) + unit(id); }
function loadIncrement(id) {
  const e = exo(id);
  return (['quadri', 'ischio', 'fessiers'].includes(e.group) || ['hinge', 'squat'].includes(e.pattern)) ? db.step * 2 : db.step;
}
function exHistory(id) {
  return db.logs.filter(l => l.type === 'session').flatMap(l => l.results.filter(r => r.ex === id && r.status !== 'none').map(r => ({ ...r, day: l.day })));
}
function suggestion(id) {
  if (repriseFactor() < 1) return null;
  const base = baseLoad(id); if (base == null) return null;
  const hist = exHistory(id); let streak = 0;
  for (let k = hist.length - 1; k >= 0; k--) {
    const r = hist[k], ok = r.status === 'done' || (r.status === 'up' && r.kind === 'reps');
    if (ok && r.load === base) streak++; else break;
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
  const pdc = isPdc(id);
  const r = await dialog(`
    <h3>${h(title)}</h3>
    <p class="mut">${h(exo(id).name)}${pdc ? ' — lest en kg (0 = poids du corps)' : ''}</p>
    <div class="stepper">
      <button type="button" data-d="-1">−</button>
      <input type="number" inputmode="decimal" step="0.5" id="ld" value="${initial ?? ''}" placeholder="kg">
      <button type="button" data-d="1">+</button>
    </div>
    ${withReps ? `<label>${unit(id) ? 'Secondes' : 'Reps'} faites (optionnel, ex. 12-10-8-8)</label><input id="rp" inputmode="text">` : ''}
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button><button class="btn-primary" value="ok">Valider</button></div>`, body => {
      body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
        const i = $('#ld', body); i.value = Math.max(0, round05((parseFloat(i.value) || 0) + Number(b.dataset.d) * db.step)); vib(10);
      });
    });
  if (r !== 'ok') return null;
  const v = parseFloat($('#ld').value);
  return { load: isNaN(v) ? (pdc ? 0 : null) : v, reps: withReps ? ($('#rp').value || '').trim() : '' };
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
async function mark(i, status) {
  const cur = db.current, it = curItems()[i], id = it.ex, f = repriseFactor(), eff = effLoad(id);
  const res = { ex: id, status, load: eff, reps: '', sets: setsCount(it) };
  if (status === 'done') {
    if (eff == null && !isPdc(id)) {
      const r = await loadDialog('Charge utilisée ?', id, '', false); if (!r) return;
      res.load = r.load; if (r.load != null) db.targets[id] = { load: round05(r.load / f) };
    } else if (eff == null) res.load = 0;
  } else if (status === 'up') {
    const kind = await dialog(`
      <h3>Qu'est-ce qui a progressé ?</h3>
      <p class="mut">D'abord les reps jusqu'au haut de la fourchette, ensuite la charge.</p>
      <div class="stack" style="margin-top:14px">
        <button class="full choice" value="reps">${ic('repeat')}<span>Plus de reps<small>Même charge</small></span></button>
        <button class="full choice" value="load">${ic('up')}<span>Plus lourd<small>Nouvelle charge de référence</small></span></button>
        <button class="full btn-ghost" value="">Annuler</button>
      </div>`);
    if (!kind) return;
    res.kind = kind;
    if (kind === 'reps') {
      const reps = await repsDialog(id, it); if (reps == null) return;
      res.reps = reps; res.load = eff ?? (isPdc(id) ? 0 : null);
    } else {
      const r = await loadDialog('Nouvelle charge', id, eff == null ? '' : round05(eff + loadIncrement(id)), true); if (!r) return;
      res.load = r.load; res.reps = r.reps;
      const b = baseLoad(id);
      if (r.load != null) { if (f < 1) { if (b == null || r.load > b) db.targets[id] = { load: r.load }; } else db.targets[id] = { load: r.load }; }
    }
  } else if (status === 'down') {
    const r = await loadDialog('Moins que prévu — charge faite', id, eff ?? '', true); if (!r) return;
    res.load = r.load; res.reps = r.reps;
    if (baseLoad(id) == null && r.load != null) db.targets[id] = { load: round05(r.load / f) };
  }
  cur.results[i] = res;
  vib(status === 'up' ? [20, 40, 20] : 25);
  await save();
  location.hash = i + 1 < curItems().length ? `#/run/${i + 1}` : '#/end';
}
async function finishSession() {
  const cur = db.current, s = curSession(), items = curItems();
  const results = items.map((it, i) => cur.results[i] || { ex: it.ex, status: 'none', load: null, reps: '', sets: 0 });
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'session', programId: cur.programId, sessionId: cur.sessionId,
    sessionName: sessionLogName(s), reprise: repriseFactor() < 1 ? repriseFactor() : null, results });
  db.current = null;
  if (prog().id === cur.programId && (cur.split ?? db.split) === db.split && stepAt() === cur.sessionId) setCursor(cursor() + 1);
  await save(); vib([30, 60, 30, 60, 80]);
  location.hash = '#/';
}
async function skipSession() {
  const sid = stepAt(), s = sessionOf(sid);
  const n = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
  if (!await confirmDlg('Sauter cette séance ?', `<b>${h(sessionLogName(s))}</b> sera comptée comme sautée${n ? ` (déjà ${n} fois)` : ''}. Elle reste visible dans l'historique.`, 'Sauter', true)) return;
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'skip', programId: prog().id, sessionId: sid, sessionName: sessionLogName(s) });
  setCursor(cursor() + 1); await save(); render();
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
    kind: r.kind === 'reps' || r.kind === 'load' ? r.kind : undefined };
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
    reprise: l.reprise == null ? null : num(l.reprise, null, 0, 1), results: (Array.isArray(l.results) ? l.results : []).slice(0, 40).map(sanitizeResult) }));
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
  o.current = null; // une séance en cours n'est jamais restaurée depuis un fichier
  o.version = 3;
  return o;
}

/* ---------------- Export / Import ---------------- */
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function exportData(withPhotos) {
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
      <ul class="list preview">${items.map(it => `<li>${dot(exo(it.ex).group)}<span class="grow">${h(exo(it.ex).name)}</span><span class="sr">${setsLabel(it)} × ${repsLabel(it, it.ex)}</span></li>`).join('')}</ul>
      <button class="btn-big" data-act="start" data-sid="${h(sid)}">${ic('play', 's')} Commencer</button>
      <div style="text-align:center"><button class="btn-link" data-act="skip">Sauter cette séance</button></div>
    </div>`;
  }
  let up = '';
  const L = planOf().rotation.length;
  for (let k = 1; k <= Math.min(3, L - 1); k++) {
    const x = stepAt(k);
    up += `<li><span class="mut num" style="width:18px">${k}</span>${x === 'rest' ? `<span class="grow mut">Repos</span>` : `<span class="grow">${h(sessionTitle(sessionOf(x)))}</span>`}</li>`;
  }
  return `<div class="over" style="margin-top:6px">${h(date)}</div><h1>${APP_NAME}</h1>
    ${banners()}${hero}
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
  const st = res && stMap[res.status] ? `<div class="status ${stMap[res.status][0]}">${ic(stMap[res.status][1], 's')} ${stMap[res.status][2]}${res.kind === 'reps' ? ' (reps)' : ''} · ${loadLabel(res.load, id)}${res.reps ? ' · ' + h(res.reps) : ''}</div>` : '';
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
        <div class="groups" style="margin-top:6px"><span data-muscle="${h(e.group)}">${dot(e.group)}${h(g.label)}</span>${e.page ? `<span class="mut">${ic('book', 's')} p. ${h(e.page)}</span>` : ''}${e.uni ? '<span class="tag">Unilatéral · par côté</span>' : ''}</div></div>
      <button class="btn-icon" data-act="swap" data-i="${i}" aria-label="Variante">${ic('swap', 's')}</button>
    </div>
    ${sub}${miss}
    <div class="metrics">
      <div class="glass"><b>${setsLabel(it)}</b><small>séries</small></div>
      <div class="glass"><b>${repsLabel(it, id)}</b><small>${unit(id) ? 'secondes' : 'reps'}</small></div>
      <div class="glass"><b>${loadLabel(eff, id)}</b><small>${repriseFactor() < 1 && base != null ? `base ${base}` : 'charge'}</small></div>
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
  const icn = { done: ['check', 'var(--acc)'], up: ['up', 'var(--up)'], down: ['down', 'var(--down)'] };
  const rows = items.map((it, i) => {
    const r = cur.results[i], x = r && icn[r.status];
    return `<div class="res"><a href="#/run/${i}" class="k" style="color:inherit"><span style="color:${x ? x[1] : 'var(--mut)'}">${ic(x ? x[0] : 'x', 's')}</span>${h(exo(it.ex).name)}</a>
      <span class="mut">${r ? loadLabel(r.load, it.ex) : 'non fait'}</span></div>`;
  }).join('');
  const nUp = Object.values(cur.results).filter(r => r.status === 'up').length, nDone = Object.keys(cur.results).length;
  return `<h1>Fin de séance</h1>
    <div class="card hero"><h2>${h(sessionTitle(s))}</h2><p class="mut">${nDone}/${items.length} exercices · ${nUp} progrès</p></div>
    <div class="card">${rows}</div>
    <button class="btn-big" data-act="finish">Valider la séance</button>
    <div class="row" style="margin-top:10px">
      <button class="grow" data-go="0">${ic('left', 's')} Revenir</button>
      <button class="grow btn-danger" data-act="cancel">Annuler</button>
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
  const e = exo(id), g = GROUPS[e.group] || {}, url = await photoURL(id), hist = exHistory(id), pts = hist.filter(r => r.load != null);
  let spark = '';
  if (pts.length >= 2) {
    const ys = pts.map(p => p.load), mn = Math.min(...ys), mx = Math.max(...ys), W = 300, H = 60;
    const xy = pts.map((p, k) => `${(k / (pts.length - 1)) * W},${H - 6 - ((p.load - mn) / ((mx - mn) || 1)) * (H - 12)}`).join(' ');
    spark = `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
      <p class="mut">${mn} → ${ys[ys.length - 1]} kg · max ${mx}</p>`;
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
      <label style="margin-top:0">Charge de référence${isPdc(id) ? ' (lest en kg)' : ''}</label>
      <div class="stepper"><button type="button" data-act="tg" data-d="-1">−</button>
        <input type="number" inputmode="decimal" step="0.5" id="tg-in" value="${baseLoad(id) ?? ''}" placeholder="—">
        <button type="button" data-act="tg" data-d="1">+</button></div>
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
    <p class="mut">${nOk}/${Object.keys(all).length} disponibles. Ce qui est désactivé est remplacé automatiquement dans les programmes.</p>
    ${Object.keys(GROUPS).filter(g => byG[g]).map(g => `
      <h3 class="row" style="gap:8px">${dot(g)}${GROUPS[g].label}</h3>
      <div class="card" style="padding:0 16px">${byG[g].map(k => {
        const miss = missingEquip(k), forced = k in db.overrides;
        return `<div class="switch line"><a href="#/exo/${h(k)}" style="color:inherit" class="grow">${h(all[k].name)}
          ${miss.length && !forced ? `<br><span class="mut">manque : ${h(miss.map(m => EQUIPMENT[m]).join(', '))}</span>` : forced ? '<br><span class="mut">réglé manuellement</span>' : ''}</a>
          <input type="checkbox" data-act="avail" data-id="${h(k)}" ${available(k) ? 'checked' : ''}></div>`;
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
    <h3 style="margin-top:0">30 derniers jours</h3>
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
      <div class="seg">${[[0, 'Complètes'], [2, '2 ex.'], [3, '3 ex.'], [4, '4 ex.']].map(([v, l]) => `<button data-act="split" data-v="${v}" class="${db.split === v ? 'on' : ''}">${l}</button>`).join('')}</div>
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
      <div class="seg">${[2, 3, 4].map(v => `<button data-act="repweeks" data-v="${v}" class="${db.repriseWeeks === v ? 'on' : ''}">${v} semaines</button>`).join('')}</div>
      <p class="mut" style="margin-top:10px">${repriseSteps().map((f, k) => `Sem. ${k + 1} : ${Math.round(f * 100)} %`).join(' · ')} · puis 100 %.<br>
        Exemple : 40 kg habituels → ${round05(40 * repriseSteps()[0])} kg la 1re semaine.</p>
      ${db.reprise.active ? `<div class="banner acc" style="margin-bottom:0">${ic('repeat', 's')}<span class="grow">En cours : semaine ${repriseWeek() + 1}/${repriseSteps().length} · ${Math.round(repriseFactor() * 100)} %</span></div>
        <div class="row" style="margin-top:8px"><button class="btn-small grow" data-act="rep" data-d="-1">${ic('left', 's')} Palier</button><button class="btn-small grow" data-act="rep" data-d="1">Palier ${ic('right', 's')}</button></div>` : ''}
      <label>Plus petit écart de charge possible avec tes disques</label>
      <div class="seg">${[1, 1.25, 2, 2.5, 5].map(v => `<button data-act="step" data-v="${v}" class="${db.step == v ? 'on' : ''}">${String(v).replace('.', ',')}</button>`).join('')}</div>
      <p class="mut" style="margin-top:10px">Monte d'abord les reps. Après ${STREAK_FOR_LOAD_UP} séances validées à la même charge, l'app propose d'augmenter (×2 pour les jambes).</p>
    </div>

    <h3>Sauvegarde</h3>
    <div class="card stack">
      <p class="mut" style="margin:0">Dernier export : ${db.lastExport ? new Date(db.lastExport).toLocaleString('fr-FR') : 'jamais'} · ${nPhotos} photo(s) perso</p>
      <button class="full btn-primary" data-act="export" data-p="1">${ic('save', 's')} Exporter</button>
      <button class="full" data-act="export" data-p="0">Exporter sans photos</button>
      <button class="full" data-act="import">${ic('upload', 's')} Importer</button>
      ${persisted === false ? '<button class="full btn-ghost" data-act="persist">Protéger le stockage</button>' : ''}
    </div>

    <h3>Données</h3>
    <div class="card"><button class="full btn-danger" data-act="reset">${ic('trash', 's')} Tout effacer</button></div>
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
  const t = [['home', '#/', 'Aujourd\'hui', 'home'], ['prog', '#/prog', 'Programme', 'list'], ['hist', '#/hist', 'Historique', 'chart'], ['settings', '#/settings', 'Réglages', 'sliders']];
  $('#tabs').innerHTML = t.map(([k, href, label, icon]) => `<a href="${href}" class="${k === tab ? 'on' : ''}">${ic(icon)}${label}</a>`).join('');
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
  renderTabs({ prog: 'prog', progs: 'prog', exo: 'prog', hist: 'hist', settings: 'settings', exos: 'settings' }[route] || 'home');
  if (render.keep) { window.scrollTo(0, y); render.keep = false; } else window.scrollTo(0, 0);
}
function rerenderInPlace() { render.keep = true; return render(); }

async function keepAwake() { try { if (!wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch (_) {} }
function releaseAwake() { try { wakeLock && wakeLock.release(); } catch (_) {} wakeLock = null; }

/* ---------------- Événements ---------------- */
document.addEventListener('click', async ev => {
  const go = ev.target.closest('[data-go]');
  if (go) { location.hash = go.dataset.go === 'end' ? '#/end' : `#/run/${go.dataset.go}`; return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const a = el.dataset.act;
  if (a === 'start') startSession(el.dataset.sid);
  else if (a === 'skip') skipSession();
  else if (a === 'skiprest') { setCursor(cursor() + 1); await save(); render(); }
  else if (a === 'mark') mark(Number(el.dataset.i), el.dataset.s);
  else if (a === 'swap') swapDialog(Number(el.dataset.i));
  else if (a === 'applysug') { db.targets[el.dataset.id] = { load: Number(el.dataset.l) }; await save(); vib(30); rerenderInPlace(); }
  else if (a === 'leave') location.hash = '#/';
  else if (a === 'back') { ev.preventDefault(); history.length > 1 ? history.back() : (location.hash = '#/prog'); }
  else if (a === 'finish') finishSession();
  else if (a === 'cancel') { if (await confirmDlg('Annuler la séance ?', 'Rien ne sera enregistré dans l\'historique.', 'Annuler la séance', true)) { db.current = null; await save(); location.hash = '#/'; } }
  else if (a === 'photo') photoMenu(el.dataset.id);
  else if (a === 'setcursor') {
    const k = Number(el.dataset.k), sid = planOf().rotation[k];
    if (await confirmDlg('Reprendre le cycle ici ?', `La prochaine séance sera « ${h(sid === 'rest' ? 'Repos' : sessionTitle(sessionOf(sid)))} ».`, 'Confirmer')) { setCursor(k); await save(); location.hash = '#/'; }
  }
  else if (a === 'tg') { const i = $('#tg-in'); i.value = Math.max(0, round05((parseFloat(i.value) || 0) + Number(el.dataset.d) * db.step)); }
  else if (a === 'tgsave') { const v = parseFloat($('#tg-in').value); db.targets[el.dataset.id] = { load: isNaN(v) ? null : v }; await save(); vib(20); alertDlg('Charge enregistrée.'); }
  else if (a === 'tipsave') { db.tips[el.dataset.id] = $('#tips-in').value.trim(); await save(); vib(20); alertDlg('Notes enregistrées.'); }
  else if (a === 'dellog') { if (await confirmDlg('Supprimer cette entrée ?', 'Elle disparaît de l\'historique.', 'Supprimer', true)) { db.logs = db.logs.filter(l => l.id !== el.dataset.id); await save(); rerenderInPlace(); } }
  else if (a === 'setprog') { if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.'); db.programId = el.dataset.id; await save(); location.hash = '#/prog'; }
  else if (a === 'delprog') { ev.stopPropagation(); if (await confirmDlg('Supprimer ce programme ?', '', 'Supprimer', true)) { delete db.customPrograms[el.dataset.id]; planCache.clear(); await save(); render(); } }
  else if (a === 'split') {
    if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.');
    const v = Number(el.dataset.v); if (v === db.split) return;
    const cur = stepAt(), base = cur === 'rest' ? null : sessionOf(cur).base;
    db.split = v;
    const r = planOf().rotation, idx = base ? r.findIndex(x => x !== 'rest' && sessionOf(x).base === base) : -1;
    if (idx >= 0) setCursor(idx);
    await save(); rerenderInPlace();
  }
  else if (a === 'step') { db.step = Number(el.dataset.v); await save(); rerenderInPlace(); }
  else if (a === 'repweeks') { db.repriseWeeks = Number(el.dataset.v); await save(); rerenderInPlace(); }
  else if (a === 'equipok') { db.equipSetup = true; await save(); rerenderInPlace(); }
  else if (a === 'rep') {
    const d = parseDay(db.reprise.start); d.setDate(d.getDate() - 7 * Number(el.dataset.d));
    db.reprise.start = dayStr(d); if (daysBetween(db.reprise.start, dayStr()) < 0) db.reprise.start = dayStr();
    await save(); rerenderInPlace();
  }
  else if (a === 'export') exportData(el.dataset.p === '1');
  else if (a === 'import') { const i = $('#file-import'); i.value = ''; i.click(); }
  else if (a === 'persist') { try { await navigator.storage.persist(); } catch (_) {} rerenderInPlace(); }
  else if (a === 'update') { const w = swReg && swReg.waiting; if (w) w.postMessage({ type: 'SKIP_WAITING' }); else location.reload(); }
  else if (a === 'checkupdate') {
    if (!swReg) return alertDlg('Mises à jour indisponibles ici.');
    await swReg.update().catch(() => {});
    setTimeout(() => { if (!swReg.waiting && !swReg.installing) alertDlg('Tu as la dernière version.'); }, 1500);
  }
  else if (a === 'reset') {
    if (await confirmDlg('Tout effacer ?', 'Historique, charges, photos : tout sera supprimé. Exporte avant.', 'Effacer', true) &&
        await confirmDlg('Vraiment ?', 'Dernière chance.', 'Oui, tout effacer', true)) {
      db = DEFAULT_DB(); await save(); await idb.clear('photos'); photoCache = {}; planCache.clear(); location.hash = '#/'; render();
    }
  }
});
document.addEventListener('change', async ev => {
  const el = ev.target, a = el.dataset.act;
  if (a === 'reprise') { db.reprise = el.checked ? { active: true, start: dayStr() } : { active: false, start: null }; await save(); rerenderInPlace(); }
  else if (a === 'equip') { db.equipment[el.dataset.id] = el.checked; db.equipSetup = true; await save(); rerenderInPlace(); }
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
// Balayage gauche / droite entre les exercices pendant la séance
let touch0 = null;
document.addEventListener('touchstart', e => {
  if (!document.body.classList.contains('run') || $('#dlg').open || e.touches.length !== 1) { touch0 = null; return; }
  touch0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!touch0) return;
  const dx = e.changedTouches[0].clientX - touch0.x, dy = e.changedTouches[0].clientY - touch0.y, dt = Date.now() - touch0.t;
  touch0 = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 60 || dt > 600) return;
  const [, route, arg] = (location.hash || '').split('/');
  if (route !== 'run' || !db.current) return;
  const i = parseInt(arg, 10) || 0, n = curItems().length;
  if (dx < 0) location.hash = i + 1 < n ? `#/run/${i + 1}` : '#/end';
  else if (i > 0) location.hash = `#/run/${i - 1}`;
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
    const cur = saved.current;
    db = sanitizeDB(mergeDefaults(saved));
    if (cur && allPrograms()[cur.programId]) db.current = cur;  // la séance locale en cours est conservée
    if (db.current && db.current.split == null) db.current.split = 0;
  } else { try { navigator.storage?.persist?.(); } catch (_) {} }
  await save();
  render();
}
initSW();
boot();
