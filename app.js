/* Fonte Club — suivi muscu perso, 100 % local (IndexedDB). */
'use strict';

const APP_NAME = 'Fonte Club';
const APP_ID = 'fonte-club';
const LEGACY_IDS = ['haltere-ego'];           // anciennes bases à migrer
const REPRISE_STEPS = [0.6, 0.7, 0.8, 0.9];   // facteur de charge par semaine de reprise
const BACKUP_REMIND_DAYS = 14;
const STREAK_FOR_LOAD_UP = 2;                 // séances réussies à la même charge avant de suggérer +charge

const GROUPS = {
  pecs:      { label: 'Pectoraux',       emoji: '🛡️', color: '#ff5a1f' },
  dos:       { label: 'Dos',             emoji: '🦅', color: '#3d9bff' },
  epaules:   { label: 'Épaules',         emoji: '🥥', color: '#b06bff' },
  biceps:    { label: 'Biceps',          emoji: '💪', color: '#2ecc71' },
  triceps:   { label: 'Triceps',         emoji: '🔱', color: '#1abc9c' },
  avantbras: { label: 'Avant-bras',      emoji: '✊', color: '#95a5a6' },
  abdos:     { label: 'Abdos',           emoji: '🍫', color: '#f5a623' },
  quadri:    { label: 'Quadriceps',      emoji: '🦵', color: '#ff4d5e' },
  ischio:    { label: 'Ischio-jambiers', emoji: '🦿', color: '#e84393' },
  fessiers:  { label: 'Fessiers',        emoji: '🍑', color: '#fd79a8' },
  mollets:   { label: 'Mollets',         emoji: '🐪', color: '#c0a16b' },
};

const EQUIPMENT = {
  barre:           'Barre droite + disques',
  halteres:        'Haltères',
  banc:            'Banc plat',
  banc_incl:       'Banc inclinable',
  rack:            'Rack / cage à squat',
  smith:           'Barre guidée (Smith)',
  barre_fixe:      'Barre de traction',
  paralleles:      'Barres parallèles (dips)',
  poulie_haute:    'Poulie haute',
  poulie_basse:    'Poulie basse',
  pec_deck:        'Butterfly (pec deck)',
  leg_ext:         'Leg extension',
  leg_curl:        'Leg curl',
  presse:          'Presse à cuisses',
  hack:            'Hack squat',
  mollets_machine: 'Machine à mollets',
  roue:            'Roue abdominale',
};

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
      if (indexedDB.databases) {
        const list = await indexedDB.databases();
        if (!list.some(x => x.name === name)) continue;
      }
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

/* ---------------- State ---------------- */
const DEFAULT_DB = () => ({
  version: 2,
  programId: 'delavier-5j',
  cursors: {},
  targets: {},        // exId -> { load }
  tips: {},           // exId -> notes perso
  logs: [],           // { id, day, at, type: session|skip|rest, programId, sessionId, sessionName, results[] }
  current: null,      // séance en cours { programId, sessionId, items[], results{} }
  reprise: { active: false, start: null },
  step: 1,            // incrément de charge (kg)
  lastExport: null,
  customPrograms: {},
  equipment: Object.fromEntries(Object.keys(EQUIPMENT).map(k => [k, true])),
  equipSetup: false,  // l'utilisateur a-t-il configuré son matériel ?
  overrides: {},      // exId -> true/false (forcer dispo / indispo)
  swaps: {},          // "prog:session:idx" -> exId (variante choisie)
});

let db = DEFAULT_DB();
let BUILTIN = {};
let CATALOG = {};
let photoCache = {};
let wakeLock = null;
let swReg = null;

async function save() { await idb.set('kv', 'db', db); }

/* ---------------- Helpers ---------------- */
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

function allPrograms() { return { ...BUILTIN, ...db.customPrograms }; }
function prog() { const p = allPrograms(); return p[db.programId] || Object.values(p)[0]; }
function allExercises() {
  const out = { ...CATALOG };
  Object.values(allPrograms()).forEach(p => Object.assign(out, p.exercises || {}));
  return out;
}
function exo(id) {
  return CATALOG[id] || allExercises()[id] || { name: id, group: 'abdos', pattern: '', req: [], page: null, eq: 'charge', tips: '' };
}
function cursor() { return db.cursors[prog().id] || 0; }
function setCursor(n) { const p = prog(); db.cursors[p.id] = ((n % p.rotation.length) + p.rotation.length) % p.rotation.length; }
function stepAt(offset = 0) { const p = prog(); return p.rotation[(cursor() + offset) % p.rotation.length]; }
function sessionOf(sid) { return prog().sessions[sid]; }
function isPdc(id) { return exo(id).eq === 'pdc'; }
function unit(id) { return exo(id).unit === 's' ? 's' : ''; }

/* ---------------- Matériel & variantes ---------------- */
function missingEquip(id) { return (exo(id).req || []).filter(r => db.equipment[r] === false); }
function available(id) {
  if (id in db.overrides) return db.overrides[id];
  return missingEquip(id).length === 0;
}
function candidates(origId, exclude = new Set()) {
  const o = exo(origId), all = allExercises(), ids = Object.keys(all);
  const list = [
    ...(o.alt || []),
    ...ids.filter(k => all[k].pattern && all[k].pattern === o.pattern),
    ...ids.filter(k => all[k].group === o.group),
  ];
  return [...new Set(list)].filter(k => k !== origId && available(k) && !exclude.has(k));
}
/* Résout la liste réelle d'exercices d'une séance : variante choisie > original dispo > remplaçant auto. */
function resolveSession(sid, programId = prog().id) {
  const p = allPrograms()[programId], s = p.sessions[sid];
  const used = new Set();
  const plan = s.exercises.map((it, idx) => {
    const key = `${programId}:${sid}:${idx}`;
    const sw = db.swaps[key];
    if (sw && exo(sw)) { used.add(sw); return { ...it, ex: sw, orig: it.ex, key, swapped: true }; }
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
function groupsOfItems(items) { return [...new Set(items.map(e => exo(e.ex).group))]; }

/* ---------------- Charges, reprise, progression ---------------- */
function repriseWeek() { return Math.floor(daysBetween(db.reprise.start, dayStr()) / 7); }
function repriseFactor() {
  const r = db.reprise;
  if (!r.active || !r.start) return 1;
  const w = repriseWeek();
  return w >= REPRISE_STEPS.length ? 1 : REPRISE_STEPS[Math.max(0, w)];
}
function checkRepriseEnd() {
  if (db.reprise.active && db.reprise.start && repriseWeek() >= REPRISE_STEPS.length) { db.reprise.active = false; return true; }
  return false;
}
function baseLoad(id) { const t = db.targets[id]; return t && t.load != null ? t.load : null; }
function effLoad(id) { const b = baseLoad(id); return b == null ? null : round05(b * repriseFactor()); }
function loadLabel(load, id) {
  if (isPdc(id)) return !load ? 'PDC' : `PDC +${load}`;
  return load == null ? '? kg' : `${load} kg`;
}
function setsLabel(it) {
  const s = repriseFactor() < 1 ? it.sets[0] : (it.sets[0] === it.sets[1] ? it.sets[0] : `${it.sets[0]}–${it.sets[1]}`);
  return String(s);
}
function repsLabel(it, id) {
  const u = unit(id);
  return (it.reps[0] === it.reps[1] ? String(it.reps[0]) : `${it.reps[0]}→${it.reps[1]}`) + u;
}
function loadIncrement(id) {
  const e = exo(id);
  const big = ['quadri', 'ischio', 'fessiers'].includes(e.group) || ['hinge', 'squat'].includes(e.pattern);
  return big ? db.step * 2 : db.step;
}
function exHistory(id) {
  return db.logs.filter(l => l.type === 'session')
    .flatMap(l => l.results.filter(r => r.ex === id && r.status !== 'none').map(r => ({ ...r, day: l.day })));
}
/* Double progression : on monte d'abord les reps ; après N séances réussies à la même charge → +charge. */
function suggestion(id) {
  if (repriseFactor() < 1) return null;
  const base = baseLoad(id);
  if (base == null) return null;
  const hist = exHistory(id);
  let streak = 0;
  for (let k = hist.length - 1; k >= 0; k--) {
    const r = hist[k];
    const ok = r.status === 'done' || (r.status === 'up' && r.kind === 'reps');
    if (ok && r.load === base) streak++; else break;
  }
  if (streak < STREAK_FOR_LOAD_UP) return null;
  if (isPdc(id) && !base) return { text: `${streak} séances validées : ajoute 1–2 reps par série, ou un lest léger.`, load: null };
  const nl = round05(base + loadIncrement(id));
  return { text: `${streak} séances validées à ${loadLabel(base, id)} → passe à <b>${loadLabel(nl, id)}</b>`, load: nl };
}

/* ---------------- Repos auto (les séances ne sont JAMAIS sautées automatiquement) ---------------- */
function lastActivityDay() { for (let i = db.logs.length - 1; i >= 0; i--) if (db.logs[i].day) return db.logs[i].day; return null; }
function todayLog() { const t = dayStr(); return db.logs.filter(l => l.day === t); }
function autoRest() {
  if (db.current) return false;
  const today = dayStr(), last = lastActivityDay();
  if (last === today) return false;
  let changed = false;
  let missed = last ? Math.max(0, daysBetween(last, today) - 1) : 0;
  while (stepAt() === 'rest' && missed > 0) { setCursor(cursor() + 1); missed--; changed = true; }
  if (stepAt() === 'rest' && last) {
    db.logs.push({ id: uid(), day: today, at: Date.now(), type: 'rest', programId: prog().id });
    setCursor(cursor() + 1); changed = true;
  }
  return changed;
}

/* ---------------- Photos ---------------- */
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
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.78));
}
let photoTarget = null;
function pickPhoto(id, camera) {
  photoTarget = id;
  const inp = $(camera ? '#file-photo-cam' : '#file-photo-gal');
  inp.value = ''; inp.click();
}
async function onPhotoFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f || !photoTarget) return;
  await idb.set('photos', photoTarget, await compressImage(f));
  if (photoCache[photoTarget]) URL.revokeObjectURL(photoCache[photoTarget]);
  delete photoCache[photoTarget];
  photoTarget = null;
  render();
}
async function photoMenu(id) {
  const has = await photoURL(id), e = exo(id);
  const r = await dialog(`
    <h3>Image : ${h(e.name)}</h3>
    <p class="mut">${e.page ? `Astuce : photographie la planche du livre (p. ${h(e.page)}).` : 'Photo, capture d\'écran ou schéma : ce qui t\'aide à visualiser le mouvement.'}</p>
    <div class="stack">
      <button class="full btn-primary" value="cam">📷 Prendre une photo</button>
      <button class="full" value="gal">🖼️ Choisir dans la galerie</button>
      ${has ? '<button class="full btn-danger" value="del">Supprimer l\'image</button>' : ''}
      <button class="full btn-ghost" value="">Annuler</button>
    </div>`);
  if (r === 'cam' || r === 'gal') pickPhoto(id, r === 'cam');
  if (r === 'del') { await idb.del('photos', id); delete photoCache[id]; render(); }
}
function imgBlock(id, url) {
  const e = exo(id), g = GROUPS[e.group] || {};
  const inner = url
    ? `<img src="${url}" alt="${h(e.name)}">`
    : `<div class="ph"><div class="big">${g.emoji || '🏋️'}</div><div>${h(g.label || '')}</div>
        ${e.page ? `<div class="page">📖 p. ${h(e.page)}</div>` : ''}<div class="mut">Touchez pour ajouter une image</div></div>`;
  return `<div class="img" style="${url ? '' : `background:linear-gradient(160deg, ${g.color || '#333'}33, var(--card))`}"
            data-act="photo" data-id="${h(id)}">${inner}<span class="cam">📷</span></div>`;
}

/* ---------------- Dialogues ---------------- */
function dialog(html, onOpen) {
  const d = $('#dlg'), body = $('#dlg-body');
  body.innerHTML = html;
  return new Promise(res => {
    const close = () => { d.removeEventListener('close', close); res(d.returnValue); };
    d.returnValue = '';
    d.addEventListener('close', close);
    d.showModal();
    onOpen && onOpen(body);
  });
}
function confirmDlg(title, text, okLabel = 'OK', danger = false) {
  return dialog(`<h3>${title}</h3><p>${text}</p>
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button>
    <button class="${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${okLabel}</button></div>`).then(r => r === 'ok');
}
function alertDlg(text) { return dialog(`<p>${text}</p><div class="dlg-actions"><button class="btn-primary" value="ok">OK</button></div>`); }
async function loadDialog(title, id, initial, withReps, repsHint = '') {
  const pdc = isPdc(id);
  const r = await dialog(`
    <h3>${h(title)}</h3>
    <p class="mut">${h(exo(id).name)}${pdc ? ' — lest en kg (0 = poids du corps)' : ''}</p>
    <div class="stepper">
      <button type="button" data-d="-1">−</button>
      <input type="number" inputmode="decimal" step="0.5" id="ld" value="${initial ?? ''}" placeholder="kg">
      <button type="button" data-d="1">+</button>
    </div>
    ${withReps ? `<label>${unit(id) ? 'Secondes' : 'Reps'} faites (optionnel, ex. ${repsHint || '12-10-8-8'})</label><input id="rp" inputmode="text">` : ''}
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button>
    <button class="btn-primary" value="ok">Valider</button></div>`, body => {
      body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
        const i = $('#ld', body); const v = parseFloat(i.value) || 0;
        i.value = Math.max(0, round05(v + Number(b.dataset.d) * db.step)); vib(10);
      });
    });
  if (r !== 'ok') return null;
  const v = parseFloat($('#ld').value);
  return { load: isNaN(v) ? (pdc ? 0 : null) : v, reps: withReps ? ($('#rp').value || '').trim() : '' };
}
async function repsDialog(id, it) {
  const u = unit(id) ? 'secondes' : 'reps';
  const r = await dialog(`
    <h3>🔁 Plus de ${u} — même charge</h3>
    <p class="mut">${h(exo(id).name)} · objectif ${setsLabel(it)} × ${repsLabel(it, id)}</p>
    <label>${u[0].toUpperCase() + u.slice(1)} faites par série</label>
    <input id="rp" inputmode="text" placeholder="ex. 12-11-10-9">
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button>
    <button class="btn-primary" value="ok">Valider</button></div>`);
  if (r !== 'ok') return null;
  return ($('#rp').value || '').trim();
}

/* ---------------- Séance ---------------- */
function startSession(sid) {
  db.current = { programId: prog().id, sessionId: sid, startedAt: Date.now(), items: resolveSession(sid), results: {} };
  save(); location.hash = '#/run/0';
}
function curItems() {
  const c = db.current;
  if (!c.items) c.items = resolveSession(c.sessionId, c.programId);
  return c.items;
}
async function mark(i, status) {
  const cur = db.current, it = curItems()[i], id = it.ex;
  const f = repriseFactor();
  const eff = effLoad(id);
  const res = { ex: id, status, load: eff, reps: '' };

  if (status === 'done') {
    if (eff == null && !isPdc(id)) {
      const r = await loadDialog('Charge utilisée ?', id, '', false);
      if (!r) return;
      res.load = r.load;
      if (r.load != null) db.targets[id] = { load: round05(r.load / f) };
    } else if (eff == null) res.load = 0;
  } else if (status === 'up') {
    const kind = await dialog(`
      <h3>⬆️ Qu'est-ce qui a progressé ?</h3>
      <p class="mut">Règle coach : d'abord les reps (haut de la fourchette sur toutes les séries), ensuite la charge.</p>
      <div class="stack">
        <button class="full" value="reps">🔁 Plus de reps, même charge</button>
        <button class="full btn-primary" value="load">🏋️ Plus lourd</button>
        <button class="full btn-ghost" value="">Annuler</button>
      </div>`);
    if (!kind) return;
    res.kind = kind;
    if (kind === 'reps') {
      const reps = await repsDialog(id, it);
      if (reps == null) return;
      res.reps = reps; res.load = eff ?? (isPdc(id) ? 0 : null);
    } else {
      const r = await loadDialog('🏋️ Nouvelle charge', id, eff == null ? '' : round05(eff + loadIncrement(id)), true);
      if (!r) return;
      res.load = r.load; res.reps = r.reps;
      const b = baseLoad(id);
      if (r.load != null) {
        if (f < 1) { if (b == null || r.load > b) db.targets[id] = { load: r.load }; }
        else db.targets[id] = { load: r.load };
      }
    }
  } else if (status === 'down') {
    const r = await loadDialog('⬇️ Moins que prévu — charge faite', id, eff ?? '', true);
    if (!r) return;
    res.load = r.load; res.reps = r.reps;
    if (baseLoad(id) == null && r.load != null) db.targets[id] = { load: round05(r.load / f) };
  }
  cur.results[i] = res;
  vib(status === 'up' ? [20, 40, 20] : 25);
  await save();
  location.hash = i + 1 < curItems().length ? `#/run/${i + 1}` : '#/end';
}
async function finishSession() {
  const cur = db.current, s = allPrograms()[cur.programId].sessions[cur.sessionId], items = curItems();
  const results = items.map((it, i) => cur.results[i] || { ex: it.ex, status: 'none', load: null, reps: '' });
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'session', programId: cur.programId,
    sessionId: cur.sessionId, sessionName: s.name, reprise: repriseFactor() < 1 ? repriseFactor() : null, results });
  db.current = null;
  if (prog().id === cur.programId && stepAt() === cur.sessionId) setCursor(cursor() + 1);
  await save(); vib([30, 60, 30, 60, 80]);
  location.hash = '#/';
}
async function skipSession() {
  const sid = stepAt(), s = sessionOf(sid);
  const n = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
  const ok = await confirmDlg('Sauter cette séance ?',
    `<b>${h(s.name)}</b> sera comptée comme <b>sautée</b> (déjà ${n} fois). Elle restera visible dans tes stats. Sûr ?`,
    'Oui, je saute 🐔', true);
  if (!ok) return;
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'skip', programId: prog().id, sessionId: sid, sessionName: s.name });
  setCursor(cursor() + 1); await save(); render();
}
async function swapDialog(i) {
  const cur = db.current, it = curItems()[i];
  const used = new Set(curItems().map(x => x.ex));
  const list = [...new Set([it.orig, ...candidates(it.orig, new Set())])].filter(k => k === it.orig || !used.has(k) || k === it.ex);
  const r = await dialog(`
    <h3>🔁 Variante pour « ${h(exo(it.orig).name)} »</h3>
    <p class="mut">Le choix est mémorisé pour cette séance du programme.</p>
    <div class="stack" style="max-height:55vh;overflow:auto">
      ${list.map(k => `<button class="full ${k === it.ex ? 'btn-primary' : ''}" value="${h(k)}" style="justify-content:flex-start;text-align:left">
        ${GROUPS[exo(k).group]?.emoji || ''} ${h(exo(k).name)}${k === it.orig ? ' <span class="mut">(original)</span>' : ''}${!available(k) ? ' ⚠️' : ''}</button>`).join('')}
    </div>
    <div class="dlg-actions"><button class="btn-ghost" value="">Annuler</button></div>`);
  if (!r || r === it.ex) return;
  if (r === it.orig && available(r)) delete db.swaps[it.key]; else db.swaps[it.key] = r;
  cur.items[i] = { ...it, ex: r, swapped: r !== it.orig, sub: false, missing: !available(r) };
  delete cur.results[i];
  await save(); render();
}

/* ---------------- Export / Import ---------------- */
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function exportData(withPhotos) {
  const photos = {};
  if (withPhotos) for (const k of await idb.keys('photos')) photos[k] = await blobToDataURL(await idb.get('photos', k));
  const payload = { format: APP_ID + '-backup', version: 2, exportedAt: new Date().toISOString(), db, photos };
  const name = `${APP_ID}-sauvegarde-${dayStr()}.json`;
  const file = new File([JSON.stringify(payload)], name, { type: 'application/json' });
  let shared = false;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); shared = true; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (!shared) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  db.lastExport = Date.now(); await save(); render();
}
const isBackup = d => d && d.db && /-backup$/.test(d.format || '');
async function importFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  let data;
  try { data = JSON.parse(await f.text()); } catch (_) { return alertDlg('Fichier illisible (JSON invalide).'); }

  if (isBackup(data)) {
    const ok = await confirmDlg('Restaurer la sauvegarde ?',
      `Sauvegarde du ${new Date(data.exportedAt).toLocaleString('fr-FR')} — ${data.db.logs?.length || 0} entrées. <b>Remplace toutes les données actuelles.</b>`,
      'Restaurer', true);
    if (!ok) return;
    db = Object.assign(DEFAULT_DB(), data.db);
    await idb.clear('photos'); photoCache = {};
    for (const [k, v] of Object.entries(data.photos || {})) await idb.set('photos', k, await (await fetch(v)).blob());
    await save(); location.hash = '#/'; render();
    return alertDlg('Sauvegarde restaurée ✅');
  }
  if (data.sessions && data.rotation) {
    const err = validateProgram(data);
    if (err) return alertDlg('Programme invalide : ' + h(err));
    if (!data.id) data.id = 'custom-' + uid();
    db.customPrograms[data.id] = data;
    const act = await confirmDlg('Programme importé', `<b>${h(data.name)}</b> ajouté. L'activer maintenant ?`, 'Activer');
    if (act) db.programId = data.id;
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
      if (!CATALOG[it.ex] && !(p.exercises && p.exercises[it.ex])) return `exercice inconnu "${it.ex}" (ajoute-le dans "exercises")`;
    }
  }
  return null;
}

/* ---------------- Mise à jour de l'app ---------------- */
function showUpdateBanner() {
  const b = $('#update');
  if (!b) return;
  b.hidden = false;
}
async function applyUpdate() {
  const w = swReg && swReg.waiting;
  if (w) w.postMessage({ type: 'SKIP_WAITING' }); else location.reload();
}
function initSW() {
  if (!('serviceWorker' in navigator)) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    swReg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner();
      });
    });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
}
async function appVersion() {
  try { const k = (await caches.keys()).find(x => x.startsWith(APP_ID)); return k ? k.replace(APP_ID + '-', '') : '?'; } catch (_) { return '?'; }
}

/* ---------------- Vues ---------------- */
function weekStrip() {
  const today = dayStr();
  let out = '';
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    const ls = db.logs.filter(l => l.day === d);
    const s = ls.some(l => l.type === 'session'), k = ls.some(l => l.type === 'skip');
    const label = parseDay(d).toLocaleDateString('fr-FR', { weekday: 'narrow' });
    out += `<div>${label}<i class="${s ? 's' : k ? 'k' : ''} ${d === today ? 't' : ''}">${s ? '✓' : k ? '✗' : ls.some(l => l.type === 'rest') ? 'z' : ''}</i></div>`;
  }
  return `<div class="week">${out}</div>`;
}
function banners() {
  let b = '';
  if (!db.equipSetup) b += `<div class="banner info">🧰 Indique ton matériel pour que les programmes s'adaptent. <a href="#/settings">Configurer</a></div>`;
  if (db.reprise.active)
    b += `<div class="banner info">🔄 <b>Mode reprise</b> — semaine ${repriseWeek() + 1}/${REPRISE_STEPS.length} : charges à <b>${Math.round(repriseFactor() * 100)} %</b>, séries au minimum.</div>`;
  const sessions = db.logs.filter(l => l.type === 'session').length;
  const since = db.lastExport ? (Date.now() - db.lastExport) / 86400000 : Infinity;
  if (sessions >= 3 && since > BACKUP_REMIND_DAYS)
    b += `<div class="banner warn">💾 ${db.lastExport ? `Dernière sauvegarde il y a ${Math.floor(since)} j.` : 'Aucune sauvegarde encore.'}
      <a href="#/settings">Exporter</a> (WhatsApp / NAS).</div>`;
  return b;
}
function groupChips(items) {
  return groupsOfItems(items).map(g => `<span class="chip" style="background:${GROUPS[g]?.color}33">${GROUPS[g]?.emoji} ${GROUPS[g]?.label}</span>`).join('');
}

function viewHome() {
  const p = prog(), sid = stepAt(), tl = todayLog();
  let hero = '';
  if (db.current) {
    const s = allPrograms()[db.current.programId].sessions[db.current.sessionId], items = curItems();
    const done = Object.keys(db.current.results).length;
    hero = `<div class="card hero"><p class="mut">Séance en cours</p><h2 style="margin-top:4px">${h(s.name)}</h2>
      <p>${done}/${items.length} exercices validés</p>
      <a class="btn btn-big" href="#/run/${Math.min(done, items.length - 1)}">▶ Reprendre</a></div>`;
  } else if (sid === 'rest') {
    const next = stepAt(1), did = tl.some(l => l.type === 'session');
    hero = `<div class="card hero"><h2 style="margin-top:0">${did ? '✅ Séance faite. Prochaine étape : repos 😴' : '😴 Jour de repos'}</h2>
      <p class="mut">Prochaine séance : <b>${h(next === 'rest' ? 'Repos' : sessionOf(next).name)}</b></p>
      <button class="btn-ghost full" data-act="skiprest">Passer le repos et m'entraîner</button></div>`;
  } else {
    const s = sessionOf(sid), items = resolveSession(sid);
    const didToday = tl.some(l => l.type === 'session'), restToday = tl.some(l => l.type === 'rest');
    const title = didToday ? '✅ Séance du jour faite — prochaine' : restToday ? '😴 Repos aujourd\'hui — prochaine séance' : 'Aujourd\'hui';
    const skipped = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
    const nSub = items.filter(x => x.sub).length, nMiss = items.filter(x => x.missing).length;
    hero = `<div class="card hero">
      <p class="mut">${title}</p>
      <h2 style="margin-top:4px">${h(s.name)}</h2>
      <div class="chips">${groupChips(items)}</div>
      <p class="mut">${items.length} exercices${nSub ? ` · 🔁 ${nSub} adapté(s) à ton matériel` : ''}${nMiss ? ` · ⚠️ ${nMiss} sans matériel` : ''}${skipped ? ` · <span style="color:var(--bad)">sautée ${skipped}× 🐔</span>` : ''}</p>
      <button class="btn-big" data-act="start" data-sid="${h(sid)}">▶ Commencer</button>
      <div style="text-align:right;margin-top:8px"><button class="btn-small btn-ghost" data-act="skip">Sauter…</button></div>
    </div>`;
  }
  let up = '';
  for (let k = 1; k <= Math.min(4, p.rotation.length - 1); k++) {
    const x = stepAt(k);
    up += `<li><span class="mut" style="width:22px">+${k}</span><span>${x === 'rest' ? '😴 Repos' : h(sessionOf(x).name)}</span></li>`;
  }
  const from = addDays(dayStr(), -29);
  const l30 = db.logs.filter(l => l.day >= from);
  const nS = l30.filter(l => l.type === 'session').length;
  const skips = {};
  l30.filter(l => l.type === 'skip').forEach(l => skips[l.sessionName] = (skips[l.sessionName] || 0) + 1);
  const ups = l30.filter(l => l.type === 'session').flatMap(l => l.results).filter(r => r.status === 'up').length;

  return `<h1>${APP_NAME}</h1>
    ${banners()}
    ${hero}
    <div class="card">${weekStrip()}</div>
    <div class="card"><h3>À venir</h3><ul class="list">${up}</ul><p class="mut">Programme : ${h(p.name)}</p></div>
    <div class="card"><h3>30 derniers jours</h3>
      <p>🏋️ <b>${nS}</b> séances · ⬆️ <b>${ups}</b> progrès</p>
      ${Object.keys(skips).length ? `<p style="color:var(--bad)">🐔 Sautées : ${Object.entries(skips).map(([n, c]) => `${h(n)} ×${c}`).join(', ')}</p>` : '<p class="mut">Aucune séance sautée 👌</p>'}
    </div>`;
}

async function viewRun(i) {
  const cur = db.current;
  if (!cur) { location.hash = '#/'; return ''; }
  const s = allPrograms()[cur.programId].sessions[cur.sessionId], items = curItems(), n = items.length;
  i = Math.max(0, Math.min(n - 1, i));
  const it = items[i], id = it.ex, e = exo(id), g = GROUPS[e.group] || {};
  const url = await photoURL(id);
  const res = cur.results[i];
  const eff = effLoad(id), base = baseLoad(id);
  const tips = db.tips[id] ?? e.tips;
  const done = Object.keys(cur.results).length;
  const sug = !res ? suggestion(id) : null;

  const dots = items.map((_, k) => {
    const r = cur.results[k];
    return `<a href="#/run/${k}" class="${r ? r.status : ''} ${k === i ? 'cur' : ''}"></a>`;
  }).join('');
  const stMap = { done: ['st-done', '✅ Fait'], up: ['st-up', '⬆️ Amélioré'], down: ['st-down', '⬇️ Moins'] };
  const st = res && stMap[res.status]
    ? `<div class="status ${stMap[res.status][0]}">${stMap[res.status][1]}${res.kind === 'reps' ? ' (reps)' : res.kind === 'load' ? ' (charge)' : ''} — ${loadLabel(res.load, id)}${res.reps ? ' · ' + h(res.reps) : ''}</div>` : '';
  const subNote = it.ex !== it.orig ? `<div class="banner info" style="margin:8px 0">🔁 Remplace <b>${h(exo(it.orig).name)}</b>${it.sub ? ' (matériel absent)' : ''}</div>` : '';
  const missNote = it.missing ? `<div class="banner bad" style="margin:8px 0">⚠️ Matériel manquant (${h(missingEquip(id).map(k => EQUIPMENT[k]).join(', '))}). Choisis une variante 🔁.</div>` : '';

  return `<div class="runbar">
      <div class="row between"><button class="btn-small btn-ghost" data-act="leave">✕</button>
        <b class="grow" style="text-align:center">${h(s.name)}</b><span class="mut">${i + 1}/${n}</span></div>
      <div class="dots">${dots}</div>
    </div>
    ${imgBlock(id, url)}
    <div class="row between" style="margin-top:14px"><h1 style="margin:0" class="grow">${h(e.name)}</h1>
      <button class="btn-small" data-act="swap" data-i="${i}">🔁 Variante</button></div>
    <div class="chips"><span class="chip" style="background:${g.color}33">${g.emoji} ${h(g.label)}</span>
      ${e.page ? `<span class="chip">📖 p. ${h(e.page)}</span>` : ''}</div>
    ${subNote}${missNote}
    <div class="target">
      <div><b>${setsLabel(it)}</b><small>séries</small></div>
      <div><b>${repsLabel(it, id)}</b><small>${unit(id) ? 'secondes' : 'reps'}</small></div>
      <div><b>${loadLabel(eff, id)}</b><small>${repriseFactor() < 1 && base != null ? `base ${base} kg` : 'charge'}</small></div>
    </div>
    ${sug ? `<div class="banner info" style="display:flex;gap:8px;align-items:center"><span class="grow">💡 ${sug.text}</span>
      ${sug.load != null ? `<button class="btn-small btn-primary" data-act="applysug" data-id="${h(id)}" data-l="${sug.load}">Appliquer</button>` : ''}</div>` : ''}
    ${tips ? `<div class="tips">💡 ${h(tips)}</div>` : ''}
    ${st}
    <div class="actions">
      <button class="a-down" data-act="mark" data-i="${i}" data-s="down"><span>⬇️</span>Moins</button>
      <button class="a-done" data-act="mark" data-i="${i}" data-s="done"><span>✅</span>Fait</button>
      <button class="a-up" data-act="mark" data-i="${i}" data-s="up"><span>⬆️</span>Amélioré</button>
    </div>
    <div class="nav2">
      <button ${i === 0 ? 'disabled style="opacity:.3"' : ''} onclick="location.hash='#/run/${i - 1}'">← Préc.</button>
      ${i < n - 1 ? `<button onclick="location.hash='#/run/${i + 1}'">Passer →</button>` : `<button class="btn-primary" onclick="location.hash='#/end'">Terminer (${done}/${n})</button>`}
    </div>`;
}

function viewEnd() {
  const cur = db.current;
  if (!cur) { location.hash = '#/'; return ''; }
  const s = allPrograms()[cur.programId].sessions[cur.sessionId], items = curItems();
  const ic = { done: '✅', up: '⬆️', down: '⬇️' };
  const rows = items.map((it, i) => {
    const r = cur.results[i];
    return `<div class="res"><a href="#/run/${i}" style="color:inherit">${r ? ic[r.status] : '⬜'} ${h(exo(it.ex).name)}</a>
      <span class="mut">${r ? loadLabel(r.load, it.ex) : 'non fait'}</span></div>`;
  }).join('');
  const nUp = Object.values(cur.results).filter(r => r.status === 'up').length;
  const nDone = Object.keys(cur.results).length;
  return `<h1>Fin de séance</h1>
    <div class="card hero"><h2 style="margin-top:0">${h(s.name)}</h2>
      <p>${nDone}/${items.length} exercices · ⬆️ ${nUp} progrès</p></div>
    <div class="card">${rows}</div>
    <button class="btn-big" data-act="finish">💾 Valider la séance</button>
    <div class="row" style="margin-top:10px">
      <button class="grow" onclick="location.hash='#/run/0'">← Revenir</button>
      <button class="grow btn-danger" data-act="cancel">Annuler la séance</button>
    </div>`;
}

function viewProg() {
  const p = prog(), c = cursor();
  const rot = p.rotation.map((x, k) => `<span class="chip" style="${k === c ? 'background:var(--acc);color:#fff' : ''}">${x === 'rest' ? '😴' : h(x.toUpperCase())}</span>`).join('');
  const sess = Object.entries(p.sessions).map(([sid, s]) => {
    const items = resolveSession(sid);
    return `<details class="card"><summary><div class="row between"><b>${h(s.name)}</b><span class="mut">${items.length} ex. ▾</span></div></summary>
      <ul class="list" style="margin-top:8px">${items.map(it => `
        <li><a class="li" href="#/exo/${h(it.ex)}"><span>${it.missing ? '⚠️' : GROUPS[exo(it.ex).group]?.emoji || ''}</span>
          <span class="grow">${h(exo(it.ex).name)}${it.ex !== it.orig ? ` <span class="mut">🔁 ${h(exo(it.orig).name)}</span>` : ''}<br>
          <span class="mut">${setsLabel(it)} × ${repsLabel(it, it.ex)} · ${loadLabel(effLoad(it.ex), it.ex)}</span></span><span class="mut">›</span></a></li>`).join('')}
      </ul>
      <button class="btn-small btn-ghost" data-act="setcursor" data-sid="${h(sid)}">📍 Faire de cette séance la prochaine</button>
    </details>`;
  }).join('');
  return `<h1>Programme</h1>
    <div class="card"><h3>${h(p.name)}</h3><p class="mut">${h(p.desc || '')}</p>
      <div class="chips">${rot}</div><p class="mut">Le cycle tourne en boucle. Une séance non faite reste en attente : pas d'oubli possible.</p></div>
    ${sess}
    <p class="mut">Changer de programme ou de matériel : <a href="#/settings">Réglages</a>.</p>`;
}

async function viewExo(id) {
  const e = exo(id), g = GROUPS[e.group] || {};
  const url = await photoURL(id);
  const hist = exHistory(id);
  const pts = hist.filter(r => r.load != null);
  let spark = '';
  if (pts.length >= 2) {
    const ys = pts.map(p => p.load), mn = Math.min(...ys), mx = Math.max(...ys), W = 300, H = 60;
    const xy = pts.map((p, k) => `${(k / (pts.length - 1)) * W},${H - 6 - ((p.load - mn) / ((mx - mn) || 1)) * (H - 12)}`).join(' ');
    spark = `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <p class="mut">${mn} → ${ys[ys.length - 1]} kg (max ${mx})</p>`;
  }
  const ic = { done: '✅', up: '⬆️', down: '⬇️' };
  const miss = missingEquip(id);
  return `<p><a href="javascript:history.back()">← Retour</a></p>
    ${imgBlock(id, url)}
    <h1 style="margin-top:14px">${h(e.name)}</h1>
    <div class="chips"><span class="chip" style="background:${g.color}33">${g.emoji} ${h(g.label)}</span>${e.page ? `<span class="chip">📖 p. ${e.page}</span>` : ''}
      ${(e.req || []).map(r => `<span class="chip" style="${db.equipment[r] === false ? 'text-decoration:line-through;opacity:.6' : ''}">${h(EQUIPMENT[r] || r)}</span>`).join('')}</div>
    <div class="card switch"><span>Je peux faire cet exercice${miss.length ? `<br><span class="mut">Manque : ${h(miss.map(k => EQUIPMENT[k]).join(', '))}</span>` : ''}</span>
      <input type="checkbox" data-act="avail" data-id="${h(id)}" ${available(id) ? 'checked' : ''}></div>
    <div class="card">
      <label>Charge de travail (base${isPdc(id) ? ', lest en kg' : ''})</label>
      <div class="stepper">
        <button type="button" data-act="tg" data-d="-1">−</button>
        <input type="number" inputmode="decimal" step="0.5" id="tg-in" value="${baseLoad(id) ?? ''}" placeholder="?">
        <button type="button" data-act="tg" data-d="1">+</button>
      </div>
      <button class="btn-small full" data-act="tgsave" data-id="${h(id)}">Enregistrer la charge</button>
      <label>Points clés (tes notes)</label>
      <textarea id="tips-in">${h(db.tips[id] ?? e.tips ?? '')}</textarea>
      <button class="btn-small full" style="margin-top:8px" data-act="tipsave" data-id="${h(id)}">Enregistrer les notes</button>
    </div>
    <div class="card"><h3>Progression</h3>${spark || '<p class="mut">Pas encore assez de données.</p>'}
      ${hist.slice().reverse().slice(0, 30).map(r => `<div class="res"><span>${ic[r.status] || ''} ${fmtDay(r.day)}</span><span class="mut">${loadLabel(r.load, id)}${r.reps ? ' · ' + h(r.reps) : ''}</span></div>`).join('')}
    </div>`;
}

function viewExos() {
  const all = allExercises();
  const byG = {};
  Object.entries(all).forEach(([k, v]) => (byG[v.group] = byG[v.group] || []).push(k));
  const nOk = Object.keys(all).filter(available).length;
  return `<p><a href="#/settings">← Réglages</a></p><h1>Exercices</h1>
    <p class="mut">${nOk}/${Object.keys(all).length} disponibles. Décoche ce que tu ne peux pas faire : les programmes choisiront une variante automatiquement.</p>
    ${Object.keys(GROUPS).filter(g => byG[g]).map(g => `
      <h2>${GROUPS[g].emoji} ${GROUPS[g].label}</h2>
      <div class="card" style="padding:4px 14px">${byG[g].map(k => {
        const miss = missingEquip(k), forced = k in db.overrides;
        return `<div class="switch" style="padding:10px 0;border-bottom:1px solid var(--line)">
          <a href="#/exo/${h(k)}" style="color:inherit;text-decoration:none" class="grow">${h(all[k].name)}${all[k].page ? ` <span class="mut">p.${all[k].page}</span>` : ''}
          ${miss.length && !forced ? `<br><span class="mut">manque : ${h(miss.map(m => EQUIPMENT[m]).join(', '))}</span>` : ''}${forced ? '<br><span class="mut">réglé à la main</span>' : ''}</a>
          <input type="checkbox" data-act="avail" data-id="${h(k)}" ${available(k) ? 'checked' : ''}></div>`;
      }).join('')}</div>`).join('')}`;
}

function viewHist() {
  const logs = db.logs.filter(l => l.type !== 'rest').slice().reverse();
  if (!logs.length) return `<h1>Historique</h1><div class="card"><p class="mut">Rien encore. Première séance → ici.</p></div>`;
  const ic = { done: '✅', up: '⬆️', down: '⬇️', none: '⬜' };
  return `<h1>Historique</h1>` + logs.slice(0, 120).map(l => {
    if (l.type === 'skip') return `<div class="card" style="border-left:4px solid var(--bad)"><div class="row between"><span>🐔 <b>${h(l.sessionName)}</b> sautée</span><span class="mut">${fmtDay(l.day)}</span></div></div>`;
    const nUp = l.results.filter(r => r.status === 'up').length, nDone = l.results.filter(r => r.status !== 'none').length;
    return `<details class="card hist-item"><summary><div class="row between"><b>${h(l.sessionName)}</b><span class="mut">${fmtDay(l.day)}</span></div>
      <p class="mut">${nDone}/${l.results.length} ex. · ⬆️ ${nUp}${l.reprise ? ` · reprise ${Math.round(l.reprise * 100)} %` : ''}</p></summary>
      ${l.results.map(r => `<div class="res"><span>${ic[r.status]} ${h(exo(r.ex).name)}</span><span class="mut">${r.status === 'none' ? '—' : loadLabel(r.load, r.ex)}${r.reps ? ' · ' + h(r.reps) : ''}</span></div>`).join('')}
      <div style="text-align:right;margin-top:8px"><button class="btn-small btn-danger" data-act="dellog" data-id="${l.id}">Supprimer</button></div>
    </details>`;
  }).join('');
}

async function viewSettings() {
  const all = allPrograms();
  const progs = Object.values(all).map(p => `
    <div class="prog-opt ${p.id === db.programId ? 'on' : ''}" data-act="setprog" data-id="${h(p.id)}">
      <b>${h(p.name)}</b>${db.customPrograms[p.id] ? ' <span class="chip">importé</span>' : ''}<br>
      <span class="mut">${h(p.desc || '')}</span>
      ${db.customPrograms[p.id] && p.id !== db.programId ? `<br><button class="btn-small btn-danger" style="margin-top:6px" data-act="delprog" data-id="${h(p.id)}">Supprimer</button>` : ''}
    </div>`).join('');
  let persisted = null;
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (_) {}
  const nPhotos = (await idb.keys('photos')).length;
  const nEx = Object.keys(allExercises()), nOk = nEx.filter(available).length;
  return `<h1>Réglages</h1>
    <h2>Programme actif</h2>${progs}
    <p class="mut">Nouveau programme : demande-le à Claude (fichier .json), puis « Importer » ci-dessous.</p>

    <h2>🧰 Mon matériel</h2>
    <div class="card" style="padding:4px 14px">
      ${Object.entries(EQUIPMENT).map(([k, label]) => `<div class="switch" style="padding:10px 0;border-bottom:1px solid var(--line)"><span>${h(label)}</span>
        <input type="checkbox" data-act="equip" data-id="${k}" ${db.equipment[k] !== false ? 'checked' : ''}></div>`).join('')}
      <div style="padding:12px 0" class="stack">
        ${!db.equipSetup ? '<button class="full btn-primary" data-act="equipok">✅ C\'est mon matériel</button>' : ''}
        <a class="btn full" href="#/exos">Affiner exercice par exercice (${nOk}/${nEx.length} dispo) →</a>
      </div>
    </div>

    <h2>Mode reprise</h2>
    <div class="card">
      <div class="switch"><span>Reprise après une pause<br><span class="mut">Charges à 60 → 70 → 80 → 90 % sur 4 semaines, séries au minimum, puis retour auto à 100 %.</span></span>
      <input type="checkbox" data-act="reprise" ${db.reprise.active ? 'checked' : ''}></div>
      ${db.reprise.active ? `<p>Semaine ${repriseWeek() + 1}/${REPRISE_STEPS.length} — ${Math.round(repriseFactor() * 100)} %</p>
        <div class="row"><button class="btn-small grow" data-act="rep" data-d="-1">← Palier préc.</button><button class="btn-small grow" data-act="rep" data-d="1">Palier suivant →</button></div>` : ''}
    </div>

    <h2>Progression</h2>
    <div class="card">
      <p class="mut">Double progression : monte d'abord les reps. Après ${STREAK_FOR_LOAD_UP} séances validées à la même charge, l'app propose +charge.</p>
      <label>Incrément de charge (×2 pour jambes / soulevé de terre)</label>
      <select data-act="step">${[0.5, 1, 1.25, 2, 2.5, 5].map(v => `<option value="${v}" ${db.step == v ? 'selected' : ''}>${v} kg</option>`).join('')}</select>
    </div>

    <h2>Sauvegarde</h2>
    <div class="card stack">
      <p class="mut">Dernier export : ${db.lastExport ? new Date(db.lastExport).toLocaleString('fr-FR') : 'jamais'} · ${nPhotos} photo(s)</p>
      <button class="full btn-primary" data-act="export" data-p="1">💾 Exporter (avec photos)</button>
      <button class="full" data-act="export" data-p="0">Exporter sans photos (léger)</button>
      <button class="full" data-act="import">📂 Importer sauvegarde ou programme</button>
      ${persisted === false ? '<button class="full btn-ghost" data-act="persist">🔒 Protéger le stockage (éviter effacement auto)</button>' : persisted ? '<p class="mut">🔒 Stockage protégé par le navigateur.</p>' : ''}
    </div>

    <h2>Zone dangereuse</h2>
    <div class="card"><button class="full btn-danger" data-act="reset">Tout effacer</button></div>
    <p class="mut" style="text-align:center">${APP_NAME} · version ${h(await appVersion())} · données 100 % locales<br>
      <button class="btn-small btn-ghost" style="margin-top:8px" data-act="checkupdate">Rechercher une mise à jour</button></p>`;
}

/* ---------------- Router ---------------- */
async function render() {
  const app = $('#app');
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
  else if (route === 'hist') html = viewHist();
  else if (route === 'settings') html = await viewSettings();
  else html = viewHome();

  const y = window.scrollY;
  app.innerHTML = html;
  const tab = { prog: 'prog', exo: 'prog', hist: 'hist', settings: 'settings', exos: 'settings' }[route] || 'home';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  if (render.keepScroll) { window.scrollTo(0, y); render.keepScroll = false; } else if (!run) window.scrollTo(0, 0);
}
function rerenderInPlace() { render.keepScroll = true; return render(); }

async function keepAwake() {
  try { if (!wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch (_) {}
}
function releaseAwake() { try { wakeLock && wakeLock.release(); } catch (_) {} wakeLock = null; }

/* ---------------- Événements ---------------- */
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
  const a = el.dataset.act;
  if (a === 'start') startSession(el.dataset.sid);
  else if (a === 'skip') skipSession();
  else if (a === 'skiprest') { setCursor(cursor() + 1); await save(); render(); }
  else if (a === 'mark') mark(Number(el.dataset.i), el.dataset.s);
  else if (a === 'swap') swapDialog(Number(el.dataset.i));
  else if (a === 'applysug') { db.targets[el.dataset.id] = { load: Number(el.dataset.l) }; await save(); vib(30); rerenderInPlace(); }
  else if (a === 'leave') location.hash = '#/';
  else if (a === 'finish') finishSession();
  else if (a === 'cancel') {
    if (await confirmDlg('Annuler la séance ?', 'Rien ne sera enregistré dans l\'historique (les charges modifiées restent).', 'Annuler la séance', true)) {
      db.current = null; await save(); location.hash = '#/';
    }
  }
  else if (a === 'photo') photoMenu(el.dataset.id);
  else if (a === 'setcursor') {
    const sid = el.dataset.sid, idx = prog().rotation.indexOf(sid);
    if (idx >= 0 && await confirmDlg('Changer la prochaine séance ?', `La prochaine séance sera <b>${h(sessionOf(sid).name)}</b>.`)) { setCursor(idx); await save(); location.hash = '#/'; }
  }
  else if (a === 'tg') { const i = $('#tg-in'); i.value = Math.max(0, round05((parseFloat(i.value) || 0) + Number(el.dataset.d) * db.step)); }
  else if (a === 'tgsave') { const v = parseFloat($('#tg-in').value); db.targets[el.dataset.id] = { load: isNaN(v) ? null : v }; await save(); vib(20); alertDlg('Charge enregistrée ✅'); }
  else if (a === 'tipsave') { db.tips[el.dataset.id] = $('#tips-in').value.trim(); await save(); vib(20); alertDlg('Notes enregistrées ✅'); }
  else if (a === 'dellog') {
    if (await confirmDlg('Supprimer cette entrée ?', 'Elle disparaît de l\'historique.', 'Supprimer', true)) { db.logs = db.logs.filter(l => l.id !== el.dataset.id); await save(); render(); }
  }
  else if (a === 'setprog') {
    if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.');
    db.programId = el.dataset.id; await save(); rerenderInPlace();
  }
  else if (a === 'delprog') {
    ev.stopPropagation();
    if (await confirmDlg('Supprimer ce programme importé ?', '', 'Supprimer', true)) { delete db.customPrograms[el.dataset.id]; await save(); render(); }
  }
  else if (a === 'equipok') { db.equipSetup = true; await save(); rerenderInPlace(); }
  else if (a === 'rep') {
    const d = parseDay(db.reprise.start); d.setDate(d.getDate() - 7 * Number(el.dataset.d));
    db.reprise.start = dayStr(d); if (daysBetween(db.reprise.start, dayStr()) < 0) db.reprise.start = dayStr();
    await save(); rerenderInPlace();
  }
  else if (a === 'export') exportData(el.dataset.p === '1');
  else if (a === 'import') { const i = $('#file-import'); i.value = ''; i.click(); }
  else if (a === 'persist') { try { await navigator.storage.persist(); } catch (_) {} rerenderInPlace(); }
  else if (a === 'update') applyUpdate();
  else if (a === 'checkupdate') {
    if (!swReg) return alertDlg('Service worker indisponible.');
    await swReg.update().catch(() => {});
    setTimeout(() => { if (!swReg.waiting && !swReg.installing) alertDlg('Tu as déjà la dernière version ✅'); }, 1500);
  }
  else if (a === 'reset') {
    if (await confirmDlg('Tout effacer ?', 'Historique, charges, photos : <b>tout</b> sera supprimé. Exporte avant !', 'Effacer', true) &&
        await confirmDlg('Vraiment ?', 'Dernière chance.', 'Oui, tout effacer', true)) {
      db = DEFAULT_DB(); await save(); await idb.clear('photos'); photoCache = {}; location.hash = '#/'; render();
    }
  }
});
document.addEventListener('change', async ev => {
  const el = ev.target, a = el.dataset.act;
  if (a === 'reprise') {
    db.reprise = el.checked ? { active: true, start: dayStr() } : { active: false, start: null };
    await save(); rerenderInPlace();
  } else if (a === 'step') { db.step = Number(el.value); await save(); }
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
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (swReg) swReg.update().catch(() => {});
  if (document.body.classList.contains('run')) { wakeLock = null; keepAwake(); } else render();
});

/* ---------------- Démarrage ---------------- */
async function boot() {
  try {
    const [cat, index] = await Promise.all([
      fetch('programs/exercises.json').then(r => r.json()),
      fetch('programs/index.json').then(r => r.json()),
    ]);
    CATALOG = cat;
    const ps = await Promise.all(index.map(x => fetch('programs/' + x.file).then(r => r.json())));
    ps.forEach(p => BUILTIN[p.id] = p);
  } catch (e) {
    $('#app').innerHTML = `<div class="banner bad">Impossible de charger les programmes : ${h(e.message)}</div>`;
    return;
  }
  let saved = await idb.get('kv', 'db');
  if (!saved) saved = await migrateLegacy();
  if (saved) {
    const d = DEFAULT_DB();
    db = Object.assign(d, saved);
    db.equipment = Object.assign(d.equipment, saved.equipment || {});
    if (db.current && !allPrograms()[db.current.programId]) db.current = null;
    await save();
  } else {
    await save();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}
  }
  render();
}
initSW();
boot();
