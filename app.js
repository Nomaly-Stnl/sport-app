/* Haltère Ego — suivi muscu perso, 100 % local (IndexedDB). */
'use strict';

const APP_NAME = 'Haltère Ego';
const APP_ID = 'haltere-ego';
const REPRISE_STEPS = [0.6, 0.7, 0.8, 0.9]; // facteur de charge par semaine de reprise
const BACKUP_REMIND_DAYS = 14;

const GROUPS = {
  pecs:      { label: 'Pectoraux',      emoji: '🛡️', color: '#ff5a1f' },
  dos:       { label: 'Dos',            emoji: '🦅', color: '#3d9bff' },
  epaules:   { label: 'Épaules',        emoji: '🥥', color: '#b06bff' },
  biceps:    { label: 'Biceps',         emoji: '💪', color: '#2ecc71' },
  triceps:   { label: 'Triceps',        emoji: '🔱', color: '#1abc9c' },
  avantbras: { label: 'Avant-bras',     emoji: '✊', color: '#95a5a6' },
  abdos:     { label: 'Abdos',          emoji: '🍫', color: '#f5a623' },
  quadri:    { label: 'Quadriceps',     emoji: '🦵', color: '#ff4d5e' },
  ischio:    { label: 'Ischio-jambiers',emoji: '🦿', color: '#e84393' },
  mollets:   { label: 'Mollets',        emoji: '🐪', color: '#c0a16b' },
};

/* ---------------- IndexedDB ---------------- */
const idb = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open(APP_ID, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');
      };
      r.onsuccess = () => { this._db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(store, mode, fn) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
    });
  },
  get(store, key) { return this.tx(store, 'readonly', s => s.get(key)); },
  set(store, key, val) { return this.tx(store, 'readwrite', s => s.put(val, key)); },
  del(store, key) { return this.tx(store, 'readwrite', s => s.delete(key)); },
  keys(store) { return this.tx(store, 'readonly', s => s.getAllKeys()); },
  clear(store) { return this.tx(store, 'readwrite', s => s.clear()); },
};

/* ---------------- State ---------------- */
const DEFAULT_DB = () => ({
  version: 1,
  programId: 'delavier-5j',
  cursors: {},
  targets: {},        // exId -> { load }
  tips: {},           // exId -> texte perso
  logs: [],           // { id, day, at, type: session|skip|rest, programId, sessionId, sessionName, results[] }
  current: null,      // séance en cours
  reprise: { active: false, start: null },
  step: 1,            // incrément de charge (kg)
  lastExport: null,
  customPrograms: {},
});

let db = DEFAULT_DB();
let BUILTIN = {};     // id -> program
let CATALOG = {};     // exId -> exercise
let photoCache = {};  // exId -> objectURL | null
let wakeLock = null;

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
function exo(id) {
  const p = prog();
  return (p && p.exercises && p.exercises[id]) || CATALOG[id] ||
    Object.values(db.customPrograms).map(x => x.exercises && x.exercises[id]).find(Boolean) ||
    { name: id, group: 'abdos', page: null, eq: 'machine', tips: '' };
}
function cursor() { return db.cursors[prog().id] || 0; }
function setCursor(n) { const p = prog(); db.cursors[p.id] = ((n % p.rotation.length) + p.rotation.length) % p.rotation.length; }
function stepAt(offset = 0) { const p = prog(); return p.rotation[(cursor() + offset) % p.rotation.length]; }
function sessionOf(sid) { return prog().sessions[sid]; }
function groupsOf(session) { return [...new Set(session.exercises.map(e => exo(e.ex).group))]; }
function isPdc(id) { return exo(id).eq === 'pdc'; }

function repriseFactor() {
  const r = db.reprise;
  if (!r.active || !r.start) return 1;
  const w = Math.floor(daysBetween(r.start, dayStr()) / 7);
  if (w >= REPRISE_STEPS.length) return 1;
  return REPRISE_STEPS[Math.max(0, w)];
}
function repriseWeek() { return Math.floor(daysBetween(db.reprise.start, dayStr()) / 7); }
function checkRepriseEnd() {
  if (db.reprise.active && db.reprise.start && repriseWeek() >= REPRISE_STEPS.length) {
    db.reprise.active = false; return true;
  }
  return false;
}

function baseLoad(id) { const t = db.targets[id]; return t && t.load != null ? t.load : null; }
function effLoad(id) {
  const b = baseLoad(id);
  if (b == null) return null;
  return round05(b * repriseFactor());
}
function loadLabel(load, id) {
  if (isPdc(id)) return !load ? 'PDC' : `PDC +${load}`;
  return load == null ? '? kg' : `${load} kg`;
}
function setsLabel(it) {
  const f = repriseFactor() < 1;
  const s = f ? it.sets[0] : (it.sets[0] === it.sets[1] ? it.sets[0] : `${it.sets[0]}–${it.sets[1]}`);
  return String(s);
}
function repsLabel(it) { return it.reps[0] === it.reps[1] ? String(it.reps[0]) : `${it.reps[0]}→${it.reps[1]}`; }

function lastActivityDay() {
  for (let i = db.logs.length - 1; i >= 0; i--) if (db.logs[i].day) return db.logs[i].day;
  return null;
}
function todayLog() { const t = dayStr(); return db.logs.filter(l => l.day === t); }

/* Jours de repos : consommés automatiquement avec le calendrier.
   Les séances, elles, ne sont JAMAIS sautées automatiquement (anti-skip). */
function autoRest() {
  if (db.current) return false;
  const today = dayStr();
  const last = lastActivityDay();
  if (last === today) return false;
  let changed = false;
  let missed = last ? Math.max(0, daysBetween(last, today) - 1) : 0;
  // jours passés sans activité = repos déjà pris
  while (stepAt() === 'rest' && missed > 0) { setCursor(cursor() + 1); missed--; changed = true; }
  // repos du jour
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
  const max = 1200;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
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
  const blob = await compressImage(f);
  await idb.set('photos', photoTarget, blob);
  if (photoCache[photoTarget]) URL.revokeObjectURL(photoCache[photoTarget]);
  delete photoCache[photoTarget];
  photoTarget = null;
  render();
}
async function photoMenu(id) {
  const has = await photoURL(id);
  const r = await dialog(`
    <h3>Image : ${h(exo(id).name)}</h3>
    <p class="mut">Astuce : photographie la planche du livre (p. ${h(exo(id).page ?? '?')}).</p>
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
        ${e.page ? `<div class="page">📖 p. ${h(e.page)}</div>` : ''}<div class="mut">Touchez pour ajouter une photo</div></div>`;
  return `<div class="img" style="${url ? '' : `background:linear-gradient(160deg, ${g.color || '#333'}33, var(--card))`}"
            data-act="photo" data-id="${h(id)}">${inner}<span class="cam">📷</span></div>`;
}

/* ---------------- Dialog ---------------- */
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
    ${withReps ? `<label>Reps faites (optionnel, ex. 12-10-8-8)</label><input id="rp" inputmode="text">` : ''}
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

/* ---------------- Séance ---------------- */
function startSession(sid) {
  db.current = { programId: prog().id, sessionId: sid, startedAt: Date.now(), results: {} };
  save(); location.hash = '#/run/0';
}
async function mark(i, status) {
  const cur = db.current, it = sessionOf(cur.sessionId).exercises[i], id = it.ex;
  const f = repriseFactor();
  let eff = effLoad(id);
  let res = { ex: id, status, load: eff, reps: '' };

  if (status === 'done' && eff == null && !isPdc(id)) {
    const r = await loadDialog('Charge utilisée ?', id, '', false);
    if (!r) return;
    res.load = r.load;
    db.targets[id] = { load: r.load == null ? null : round05(r.load / f) };
  } else if (status === 'done' && eff == null && isPdc(id)) {
    res.load = 0;
  } else if (status === 'up') {
    const r = await loadDialog('⬆️ Amélioré ! Nouvelle charge', id, eff == null ? '' : round05(eff + db.step), true);
    if (!r) return;
    res.load = r.load; res.reps = r.reps;
    const b = baseLoad(id);
    if (r.load != null) {
      if (f < 1) { if (b == null || r.load > b) db.targets[id] = { load: r.load }; }
      else db.targets[id] = { load: r.load };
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
  const n = sessionOf(cur.sessionId).exercises.length;
  location.hash = i + 1 < n ? `#/run/${i + 1}` : '#/end';
}
async function finishSession() {
  const cur = db.current, s = sessionOf(cur.sessionId);
  const results = s.exercises.map((it, i) => cur.results[i] || { ex: it.ex, status: 'none', load: null, reps: '' });
  db.logs.push({ id: uid(), day: dayStr(), at: Date.now(), type: 'session', programId: cur.programId,
    sessionId: cur.sessionId, sessionName: s.name, reprise: repriseFactor() < 1 ? repriseFactor() : null, results });
  db.current = null;
  if (stepAt() === cur.sessionId) setCursor(cursor() + 1);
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

/* ---------------- Export / Import ---------------- */
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function exportData(withPhotos) {
  const photos = {};
  if (withPhotos) for (const k of await idb.keys('photos')) photos[k] = await blobToDataURL(await idb.get('photos', k));
  const payload = { format: APP_ID + '-backup', version: 1, exportedAt: new Date().toISOString(), db, photos };
  const name = `${APP_ID}-sauvegarde-${dayStr()}.json`;
  const text = JSON.stringify(payload);
  const file = new File([text], name, { type: 'application/json' });
  let shared = false;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name }); shared = true;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (!shared) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  db.lastExport = Date.now(); await save(); render();
}
async function importFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  let data;
  try { data = JSON.parse(await f.text()); } catch (_) { return alertDlg('Fichier illisible (JSON invalide).'); }

  if (data.format === APP_ID + '-backup' && data.db) {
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
  if (data.format === APP_ID + '-program' || (data.sessions && data.rotation)) {
    const err = validateProgram(data);
    if (err) return alertDlg('Programme invalide : ' + h(err));
    if (!data.id) data.id = 'custom-' + uid();
    db.customPrograms[data.id] = data;
    const act = await confirmDlg('Programme importé', `<b>${h(data.name)}</b> ajouté. L'activer maintenant ?`, 'Activer');
    if (act) { db.programId = data.id; }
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
function alertDlg(text) { return dialog(`<p>${text}</p><div class="dlg-actions"><button class="btn-primary" value="ok">OK</button></div>`); }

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
  if (db.reprise.active) {
    const w = repriseWeek();
    b += `<div class="banner info">🔄 <b>Mode reprise</b> — semaine ${w + 1}/${REPRISE_STEPS.length} : charges à <b>${Math.round(repriseFactor() * 100)} %</b>, séries au minimum.</div>`;
  }
  const sessions = db.logs.filter(l => l.type === 'session').length;
  const since = db.lastExport ? (Date.now() - db.lastExport) / 86400000 : Infinity;
  if (sessions >= 3 && since > BACKUP_REMIND_DAYS)
    b += `<div class="banner warn">💾 ${db.lastExport ? `Dernière sauvegarde il y a ${Math.floor(since)} j.` : 'Aucune sauvegarde encore.'}
      <a href="#/settings">Exporter</a> (WhatsApp / NAS).</div>`;
  return b;
}

function viewHome() {
  const p = prog();
  const sid = stepAt();
  const tl = todayLog();
  let hero = '';

  if (db.current) {
    const s = sessionOf(db.current.sessionId);
    const done = Object.keys(db.current.results).length;
    hero = `<div class="card hero"><p class="mut">Séance en cours</p><h2 style="margin-top:4px">${h(s.name)}</h2>
      <p>${done}/${s.exercises.length} exercices validés</p>
      <a class="btn btn-big" href="#/run/${Math.min(done, s.exercises.length - 1)}">▶ Reprendre</a></div>`;
  } else if (sid === 'rest') {
    const next = stepAt(1);
    const did = tl.some(l => l.type === 'session');
    hero = `<div class="card hero"><h2 style="margin-top:0">${did ? '✅ Séance faite. Prochaine étape : repos 😴' : '😴 Jour de repos'}</h2>
      <p class="mut">Prochaine séance : <b>${h(next === 'rest' ? 'Repos' : sessionOf(next).name)}</b></p>
      <button class="btn-ghost full" data-act="skiprest">Passer le repos et m'entraîner</button></div>`;
  } else {
    const s = sessionOf(sid);
    const didToday = tl.some(l => l.type === 'session'), restToday = tl.some(l => l.type === 'rest');
    const title = didToday ? '✅ Séance du jour faite — prochaine' : restToday ? '😴 Repos aujourd\'hui — prochaine séance' : 'Aujourd\'hui';
    const skipped = db.logs.filter(l => l.type === 'skip' && l.sessionId === sid).length;
    hero = `<div class="card hero">
      <p class="mut">${title}</p>
      <h2 style="margin-top:4px">${h(s.name)}</h2>
      <div class="chips">${groupsOf(s).map(g => `<span class="chip" style="background:${GROUPS[g]?.color}33">${GROUPS[g]?.emoji} ${GROUPS[g]?.label}</span>`).join('')}</div>
      <p class="mut">${s.exercises.length} exercices${skipped ? ` · <span style="color:var(--bad)">sautée ${skipped}× 🐔</span>` : ''}</p>
      <button class="btn-big" data-act="start" data-sid="${h(sid)}">▶ Commencer</button>
      <div style="text-align:right;margin-top:8px"><button class="btn-small btn-ghost" data-act="skip">Sauter…</button></div>
    </div>`;
  }

  // À venir
  let up = '';
  for (let k = 1; k <= Math.min(4, p.rotation.length - 1); k++) {
    const x = stepAt(k);
    up += `<li><span class="mut" style="width:22px">+${k}</span><span>${x === 'rest' ? '😴 Repos' : h(sessionOf(x).name)}</span></li>`;
  }

  // Stats 30 j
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
  const s = sessionOf(cur.sessionId), n = s.exercises.length;
  i = Math.max(0, Math.min(n - 1, i));
  const it = s.exercises[i], id = it.ex, e = exo(id), g = GROUPS[e.group] || {};
  const url = await photoURL(id);
  const res = cur.results[i];
  const eff = effLoad(id), base = baseLoad(id);
  const tips = db.tips[id] ?? e.tips;
  const done = Object.keys(cur.results).length;

  const dots = s.exercises.map((_, k) => {
    const r = cur.results[k];
    return `<a href="#/run/${k}" class="${r ? r.status : ''} ${k === i ? 'cur' : ''}"></a>`;
  }).join('');

  const stMap = { done: ['st-done', '✅ Fait'], up: ['st-up', '⬆️ Amélioré'], down: ['st-down', '⬇️ Moins'] };
  const st = res && stMap[res.status] ? `<div class="status ${stMap[res.status][0]}">${stMap[res.status][1]} — ${loadLabel(res.load, id)}${res.reps ? ' · ' + h(res.reps) : ''}</div>` : '';

  return `<div class="runbar">
      <div class="row between"><button class="btn-small btn-ghost" data-act="leave">✕</button>
        <b class="grow" style="text-align:center">${h(s.name)}</b><span class="mut">${i + 1}/${n}</span></div>
      <div class="dots">${dots}</div>
    </div>
    ${imgBlock(id, url)}
    <h1 style="margin-top:14px">${h(e.name)}</h1>
    <div class="chips"><span class="chip" style="background:${g.color}33">${g.emoji} ${h(g.label)}</span>
      ${e.page ? `<span class="chip">📖 p. ${h(e.page)}</span>` : ''}</div>
    <div class="target">
      <div><b>${setsLabel(it)}</b><small>séries</small></div>
      <div><b>${repsLabel(it)}</b><small>reps</small></div>
      <div><b>${loadLabel(eff, id)}</b><small>${repriseFactor() < 1 && base != null ? `base ${base} kg` : 'charge'}</small></div>
    </div>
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
  const s = sessionOf(cur.sessionId);
  const ic = { done: '✅', up: '⬆️', down: '⬇️' };
  const rows = s.exercises.map((it, i) => {
    const r = cur.results[i];
    return `<div class="res"><a href="#/run/${i}" style="color:inherit">${r ? ic[r.status] : '⬜'} ${h(exo(it.ex).name)}</a>
      <span class="mut">${r ? loadLabel(r.load, it.ex) : 'non fait'}</span></div>`;
  }).join('');
  const nUp = Object.values(cur.results).filter(r => r.status === 'up').length;
  const nDone = Object.keys(cur.results).length;
  return `<h1>Fin de séance</h1>
    <div class="card hero"><h2 style="margin-top:0">${h(s.name)}</h2>
      <p>${nDone}/${s.exercises.length} exercices · ⬆️ ${nUp} progrès</p></div>
    <div class="card">${rows}</div>
    <button class="btn-big" data-act="finish">💾 Valider la séance</button>
    <div class="row" style="margin-top:10px">
      <button class="grow" onclick="location.hash='#/run/0'">← Revenir</button>
      <button class="grow btn-danger" data-act="cancel">Annuler la séance</button>
    </div>`;
}

function viewProg() {
  const p = prog();
  const c = cursor();
  const rot = p.rotation.map((x, k) => `<span class="chip" style="${k === c ? 'background:var(--acc);color:#fff' : ''}">${x === 'rest' ? '😴' : h(x.toUpperCase())}</span>`).join('');
  const sess = Object.entries(p.sessions).map(([sid, s]) => `
    <details class="card"><summary><div class="row between"><b>${h(s.name)}</b><span class="mut">${s.exercises.length} ex. ▾</span></div></summary>
      <ul class="list" style="margin-top:8px">${s.exercises.map(it => `
        <li><a class="li" href="#/exo/${h(it.ex)}"><span>${GROUPS[exo(it.ex).group]?.emoji || ''}</span>
          <span class="grow">${h(exo(it.ex).name)}<br><span class="mut">${setsLabel(it)} × ${repsLabel(it)} · ${loadLabel(effLoad(it.ex), it.ex)}</span></span><span class="mut">›</span></a></li>`).join('')}
      </ul>
      <button class="btn-small btn-ghost" data-act="setcursor" data-sid="${h(sid)}">📍 Faire de cette séance la prochaine</button>
    </details>`).join('');
  return `<h1>Programme</h1>
    <div class="card"><h3>${h(p.name)}</h3><p class="mut">${h(p.desc || '')}</p>
      <div class="chips">${rot}</div><p class="mut">Le cycle tourne en boucle. Une séance non faite reste en attente : pas d'oubli possible.</p></div>
    ${sess}
    <p class="mut">Changer de programme : <a href="#/settings">Réglages</a>.</p>`;
}

async function viewExo(id) {
  const e = exo(id), g = GROUPS[e.group] || {};
  const url = await photoURL(id);
  const hist = db.logs.filter(l => l.type === 'session').flatMap(l => l.results.filter(r => r.ex === id && r.status !== 'none').map(r => ({ ...r, day: l.day })));
  const pts = hist.filter(r => r.load != null);
  let spark = '';
  if (pts.length >= 2) {
    const ys = pts.map(p => p.load), mn = Math.min(...ys), mx = Math.max(...ys), W = 300, H = 60;
    const xy = pts.map((p, k) => `${(k / (pts.length - 1)) * W},${H - 6 - ((p.load - mn) / ((mx - mn) || 1)) * (H - 12)}`).join(' ');
    spark = `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <p class="mut">${mn} → ${ys[ys.length - 1]} kg (max ${mx})</p>`;
  }
  const ic = { done: '✅', up: '⬆️', down: '⬇️' };
  return `<p><a href="javascript:history.back()">← Retour</a></p>
    ${imgBlock(id, url)}
    <h1 style="margin-top:14px">${h(e.name)}</h1>
    <div class="chips"><span class="chip" style="background:${g.color}33">${g.emoji} ${h(g.label)}</span>${e.page ? `<span class="chip">📖 p. ${e.page}</span>` : ''}</div>
    <div class="card">
      <label>Charge de travail (base${isPdc(id) ? ', lest en kg' : ''})</label>
      <div class="stepper">
        <button type="button" data-act="tg" data-id="${h(id)}" data-d="-1">−</button>
        <input type="number" inputmode="decimal" step="0.5" id="tg-in" value="${baseLoad(id) ?? ''}" placeholder="?">
        <button type="button" data-act="tg" data-id="${h(id)}" data-d="1">+</button>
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
    <label class="prog-opt ${p.id === db.programId ? 'on' : ''}" data-act="setprog" data-id="${h(p.id)}">
      <b style="color:var(--txt)">${h(p.name)}</b>${db.customPrograms[p.id] ? ' <span class="chip">importé</span>' : ''}<br>
      <span class="mut">${h(p.desc || '')}</span>
      ${db.customPrograms[p.id] && p.id !== db.programId ? `<br><button class="btn-small btn-danger" style="margin-top:6px" data-act="delprog" data-id="${h(p.id)}">Supprimer</button>` : ''}
    </label>`).join('');
  let persisted = null;
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (_) {}
  const nPhotos = (await idb.keys('photos')).length;
  return `<h1>Réglages</h1>
    <h2>Programme actif</h2>${progs}
    <p class="mut">Nouveau programme : demande-le à Claude (fichier .json), puis « Importer » ci-dessous.</p>

    <h2>Mode reprise</h2>
    <div class="card">
      <div class="switch"><span>Reprise après une pause<br><span class="mut">Charges à 60 → 70 → 80 → 90 % sur 4 semaines, séries au minimum, puis retour auto à 100 %.</span></span>
      <input type="checkbox" data-act="reprise" ${db.reprise.active ? 'checked' : ''}></div>
      ${db.reprise.active ? `<p>Semaine ${repriseWeek() + 1}/${REPRISE_STEPS.length} — ${Math.round(repriseFactor() * 100)} %</p>
        <div class="row"><button class="btn-small grow" data-act="rep" data-d="-1">← Palier préc.</button><button class="btn-small grow" data-act="rep" data-d="1">Palier suivant →</button></div>` : ''}
    </div>

    <h2>Incrément de charge</h2>
    <div class="card"><select data-act="step">${[0.5, 1, 2, 2.5, 5].map(v => `<option value="${v}" ${db.step == v ? 'selected' : ''}>${v} kg</option>`).join('')}</select></div>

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
    <p class="mut" style="text-align:center">${APP_NAME} · v1 · données 100 % locales</p>`;
}

/* ---------------- Router ---------------- */
async function render() {
  const app = $('#app');
  const hash = location.hash || '#/';
  const [, route, arg] = hash.split('/');
  if (checkRepriseEnd()) { save(); }
  if (autoRest()) { save(); }

  let html = '';
  const run = route === 'run' || route === 'end';
  document.body.classList.toggle('run', run);
  if (run) keepAwake(); else releaseAwake();

  if (route === 'run') html = await viewRun(parseInt(arg, 10) || 0);
  else if (route === 'end') html = viewEnd();
  else if (route === 'prog') html = viewProg();
  else if (route === 'exo') html = await viewExo(decodeURIComponent(arg || ''));
  else if (route === 'hist') html = viewHist();
  else if (route === 'settings') html = await viewSettings();
  else html = viewHome();

  app.innerHTML = html;
  const tab = { prog: 'prog', exo: 'prog', hist: 'hist', settings: 'settings' }[route] || 'home';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  if (!run) window.scrollTo(0, 0);
}

async function keepAwake() {
  try { if (!wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch (_) {}
}
function releaseAwake() { try { wakeLock && wakeLock.release(); } catch (_) {} wakeLock = null; }

/* ---------------- Events ---------------- */
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
  const a = el.dataset.act;
  if (a === 'start') startSession(el.dataset.sid);
  else if (a === 'skip') skipSession();
  else if (a === 'skiprest') { setCursor(cursor() + 1); await save(); render(); }
  else if (a === 'mark') mark(Number(el.dataset.i), el.dataset.s);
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
    if (ev.target.closest('[data-act="delprog"]')) return;
    if (db.current) return alertDlg('Termine ou annule la séance en cours d\'abord.');
    db.programId = el.dataset.id; await save(); render();
  }
  else if (a === 'delprog') {
    ev.stopPropagation();
    if (await confirmDlg('Supprimer ce programme importé ?', '', 'Supprimer', true)) { delete db.customPrograms[el.dataset.id]; await save(); render(); }
  }
  else if (a === 'rep') { const d = new Date(parseDay(db.reprise.start)); d.setDate(d.getDate() - 7 * Number(el.dataset.d)); db.reprise.start = dayStr(d); if (daysBetween(db.reprise.start, dayStr()) < 0) db.reprise.start = dayStr(); await save(); render(); }
  else if (a === 'export') exportData(el.dataset.p === '1');
  else if (a === 'import') { const i = $('#file-import'); i.value = ''; i.click(); }
  else if (a === 'persist') { try { await navigator.storage.persist(); } catch (_) {} render(); }
  else if (a === 'reset') {
    if (await confirmDlg('Tout effacer ?', 'Historique, charges, photos : <b>tout</b> sera supprimé. Exporte avant !', 'Effacer', true) &&
        await confirmDlg('Vraiment ?', 'Dernière chance.', 'Oui, tout effacer', true)) {
      db = DEFAULT_DB(); await save(); await idb.clear('photos'); photoCache = {}; location.hash = '#/'; render();
    }
  }
});
document.addEventListener('change', async ev => {
  const el = ev.target;
  if (el.dataset.act === 'reprise') {
    db.reprise = el.checked ? { active: true, start: dayStr() } : { active: false, start: null };
    await save(); render();
  } else if (el.dataset.act === 'step') { db.step = Number(el.value); await save(); }
});
$('#file-photo-cam').addEventListener('change', onPhotoFile);
$('#file-photo-gal').addEventListener('change', onPhotoFile);
$('#file-import').addEventListener('change', importFile);
window.addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (document.body.classList.contains('run')) { wakeLock = null; keepAwake(); } else render(); } });

/* ---------------- Boot ---------------- */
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
  const saved = await idb.get('kv', 'db');
  if (saved) db = Object.assign(DEFAULT_DB(), saved);
  else {
    await save();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}
  }
  render();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
