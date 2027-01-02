(function(){'use strict';
// ===== rdzeń: narzędzia, stan, harmonogram, program =====
const P = window.PLAN, IC = P.icons;
const KEY = 'plan8';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = (s) => { const a = String(s).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monOf = (d) => addD(d, -((d.getDay() + 6) % 7));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; };
const fmt = (x, d) => Number(x).toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: d == null ? 1 : d });
const pl = (n, a, b, c) => { n = Math.abs(n); return n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + pad(s % 60); };
const NB1 = /(\d|–) (?=(?:kg|cm|min|s|h|g|t|l|kcal|powt|tys|lat|lata|rok|dni|tyg|serii|serie|seria)(?![a-ząćęłńóśźż]))/g, NB2 = /(^|[\s(„])([aiouwzAIOUWZ]) (?=\S)/g;
const nbt = (s) => s.replace(NB1, '$1\u00a0').replace(/ × /g, '\u00a0×\u00a0').replace(/ · /g, '\u00a0· ').replace(NB2, '$1$2\u00a0'); // liczba z jednostką i „w”, „z”, „i” nie zostają same na końcu linii
function tidy(root) { if (!root) return; const w = document.createTreeWalker(root, 4); let n; while ((n = w.nextNode())) { const t = n.nodeValue; if (t.length < 3 || n.parentNode.nodeName === 'TEXTAREA') continue; const r = nbt(t); if (r !== t) n.nodeValue = r; } }
const icon = (n, cls) => `<svg class="ic${n === 'play' || n === 'pause' ? ' f' : ''}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;
const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let TODAY = ymd(new Date());

const DN = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
const DFULL = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const GEN = ['niedzieli', 'poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty'];
const MN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dshort = (ds) => { const d = parseD(ds); return d.getDate() + '.' + pad(d.getMonth() + 1); };
const dlong = (ds) => { const d = parseD(ds); return DFULL[d.getDay()] + ', ' + d.getDate() + ' ' + MN[d.getMonth()]; };

const TRAIN = ['dom', 'A', 'B', 'C', 'D'];
const GYM = ['A', 'B', 'C', 'D'];
const ALLS = ['A', 'B', 'C', 'D', 'dom', 'ext', 'mob', 'pool', 'off'], EVERY = ['A', 'B', 'C', 'D', 'E', 'F', 'dom', 'ext', 'mob', 'pool', 'off']; // EVERY: wszystko, co może być w historii
const TT = { dom: 'Brzuch w domu', A: 'Trening A', B: 'Trening B', C: 'Trening C', D: 'Trening D', E: 'Trening E', F: 'Trening F', pool: 'Basen', off: 'Wolne', mob: 'Postawa i mobilność', ext: 'Trening dodatkowy' };
const LET = { dom: 'Br', A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', pool: '≈', off: '–', mob: 'P', ext: '+' };
const TONE = { dom: 'abs', A: 'back', B: 'chest', C: 'arms', D: 'shoulder', E: 'back', F: 'legs', pool: 'rest', off: 'rest', mob: 'legs', ext: 'acc' };
const SUB = { pool: '30–45 min, spokojnie, najlepiej na plecach', off: 'Regeneracja: sen, kroki, białko' };
const DEF_TPL = { 1: 'dom', 2: 'C', 3: 'pool', 4: 'D', 5: 'pool', 6: 'A', 0: 'B' };
const GNAME = { back: 'Plecy', chest: 'Klatka', shoulder: 'Barki', arms: 'Ręce', abs: 'Brzuch', legs: 'Nogi' };
const MUS = { chest: 'klatka piersiowa', delt_f: 'przedni akton barku', delt_s: 'boczny akton barku', delt_r: 'tylny akton barku', traps: 'czworoboczny', lats: 'najszerszy grzbietu',
  erect: 'prostowniki grzbietu', biceps: 'biceps', triceps: 'triceps', forearm: 'przedramiona', abs: 'prosty brzucha', obliq: 'skośne brzucha', serr: 'zębaty przedni',
  hipflex: 'zginacze bioder', glutes: 'pośladki', gmed: 'pośladek średni', quads: 'czworogłowe uda', hams: 'tył uda', adduct: 'przywodziciele', calves: 'łydki', tib: 'przód goleni', neck: 'szyja' };
const BLK = ['warm', 'pre', 'main', 'post'];
const BICON = { warm: 'flame', pre: 'spark', main: 'gym', post: 'moon' };

// ---------- zapis: localStorage + kopia w IndexedDB ----------
const SET0 = { rir: 1, auto: 1, sound: 1, hint: 0, lead: 1, wake: 1, tg: '18:00', th: '20:30' };
const thisMonday = () => ymd(monOf(parseD(TODAY)));
const blank = () => ({ v: 2, start: thisMonday(), inst: TODAY, tpl: Object.assign({}, DEF_TPL), ovr: {}, skip: {}, swap: {}, logs: {}, body: {}, prof: { h: '' }, notes: {}, avoid: {}, set: Object.assign({}, SET0), bk: 0 });
function migrate(o) {
  if (!o || typeof o !== 'object' || !o.v) return null;
  const r = Object.assign(blank(), o);
  r.v = 2;
  r.tpl = Object.assign({}, DEF_TPL, o.tpl || {});
  ['ovr', 'skip', 'swap', 'logs', 'body', 'notes', 'avoid'].forEach((k) => { if (!r[k] || typeof r[k] !== 'object') r[k] = {}; }); ['cx', 'ow', 'own', 'rec', 'plt', 'focus', 'fbal', 'st', 'nd', 'cs'].forEach((k) => { if (k in r && (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k]))) delete r[k]; });
  r.prof = Object.assign({ h: '' }, o.prof || {});
  r.set = Object.assign({}, SET0, o.set || {});
  if (r.dl && !Array.isArray(r.dl)) delete r.dl;
  const isDs = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  if (!isDs(r.start)) r.start = thisMonday();
  if (!isDs(r.inst) || !o.inst) r.inst = r.start;
  if (r.plan && (r.plan.type !== 'gen' || !r.plan.ses || !r.plan.slots || !r.plan.tpl)) delete r.plan;
  for (const k in r.tpl) if (!EVERY.includes(r.tpl[k])) r.tpl[k] = DEF_TPL[k];
  for (const k in r.ovr) if (!EVERY.includes(r.ovr[k])) delete r.ovr[k];
  const logs = {}; // uszkodzone wpisy historii są odrzucane zamiast wywracać aplikację
  for (const k in r.logs) {
    const L = r.logs[k];
    if (!L || typeof L !== 'object' || !isDs(L.d) || !EVERY.includes(L.s)) continue;
    if (!L.ex || typeof L.ex !== 'object') L.ex = {};
    for (const id in L.ex) if (!Array.isArray(L.ex[id])) delete L.ex[id];
    logs[k] = L;
  }
  r.logs = logs;
  for (const k in r.body) if (!r.body[k] || typeof r.body[k] !== 'object') delete r.body[k];
  for (const k in r.swap) { const sl = k.split('|')[1]; if (/^(g[A-F]h?_|ow_)/.test(sl) && !P.slots[sl]) continue; if (r.cx && r.cx[r.swap[k]] && P.slots[sl]) continue; if (!P.slots[sl] || !P.slots[sl].o.some((x) => x[0] === r.swap[k]) && !freeOpt(r.swap[k])) delete r.swap[k]; }
  return r;
}
const delLog = (k) => { delete S.logs[k]; (S.del = S.del || {})[k] = 1; }; // ślad usunięcia, żeby synchronizacja nie przywróciła wpisu
P.ses0 = P.ses; P.slots0 = P.slots;
const IDB = {
  db: null,
  open() { return new Promise((res, rej) => { try { const q = indexedDB.open('plan8', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); },
  async put(v) { try { const db = this.db || (this.db = await this.open()); await new Promise((res) => { const tx = db.transaction('kv', 'readwrite'); tx.oncomplete = tx.onerror = tx.onabort = () => res(); tx.objectStore('kv').put(v, 'state'); }); } catch (e) { } },
  async get() { try { const db = this.db || (this.db = await this.open()); return await new Promise((res) => { const r = db.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); } catch (e) { return null; } },
  async kv(mode, f) { const db = this.db || (this.db = await this.open()); return new Promise((res, rej) => { const tx = db.transaction('kv', mode), r = f(tx.objectStore('kv')); tx.oncomplete = () => res(r && r.result); tx.onerror = tx.onabort = () => rej(tx.error); }); },
  // kopie dzienne w telefonie: stan sprzed pierwszej zmiany w danym dniu, ostatnie 10 dni z użyciem
  async snap(txt) { try { const o = JSON.parse(txt), n = Object.keys(o.logs || {}).length; if (!n && !(o.prof || {}).onb) return; const K = (await this.snaps()), k = 'snap:' + ymd(new Date()); if (K.includes(k)) return; await this.kv('readwrite', (st) => { st.put({ at: Date.now(), v: P.v, n, txt }, k); K.concat(k).sort().slice(0, -10).forEach((x) => st.delete(x)); }); } catch (e) { } },
  async snaps() { return (await this.kv('readonly', (st) => st.getAllKeys())).filter((k) => String(k).startsWith('snap:')).sort(); },
  async clear() { try { await this.kv('readwrite', (st) => st.clear()); } catch (e) { } }
};
let S = null;
try { S = migrate(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { S = null; }
const fresh = !S;
if (S) { const t0 = localStorage.getItem(KEY); setTimeout(() => IDB.snap(t0), 1500); } // kopia sprzed zmian, także przed pierwszym użyciem nowej wersji
if (!S) S = blank();
let lastTxt = '', idbT = null, saveWarned = false, saveOff = false;
function save() {
  if (saveOff) return;
  const txt = JSON.stringify(S);
  try { localStorage.setItem(KEY, txt); } catch (e) { if (!saveWarned) { toast('Nie udało się zapisać danych w telefonie', 'warn'); saveWarned = true; } }
  clearTimeout(idbT);
  idbT = setTimeout(() => IDB.put(txt), 400);
  if (txt !== lastTxt) { lastTxt = txt; cloudDirty(); pushDirty(); }
}
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }

// ---------- harmonogram ----------
const dowOf = (ds) => parseD(ds).getDay();
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sesOn = (ds) => has(S.ovr, ds) ? S.ovr[ds] : S.tpl[dowOf(ds)];
function setOn(ds, s) { if (s === S.tpl[dowOf(ds)]) delete S.ovr[ds]; else S.ovr[ds] = s; }
const weekDates = (mon) => [0, 1, 2, 3, 4, 5, 6].map((i) => ymd(addD(mon, i)));
const isRest = (s) => s === 'pool' || s === 'off' || s === 'mob';
const isTrain = (s) => TRAIN.includes(s) || s === 'ext'; // „ext” = trening dodatkowy, nie jest wymagany w tygodniu
const timeOf = (s) => s === 'dom' || (S.plan && S.plan.ses[s] && S.plan.ses[s].kind === 'home') ? S.set.th : GYM.includes(s) || s === 'ext' ? S.set.tg : '';
function swapDays(a, b) { const x = sesOn(a), y = sesOn(b); setOn(a, y); setOn(b, x); }
// wstaw trening w dzień i przesuń kolejne, aż najbliższy dzień odpoczynku przejmie przesunięcie
function insertAt(ds, sid) {
  const days = weekDates(monOf(parseD(ds))).filter((d) => d >= ds);
  const seq = days.map(sesOn);
  const from = seq.indexOf(sid);
  if (from === 0) return null;
  if (from > 0) { // ten trening jest później w tym tygodniu: zamień miejscami zamiast dublować
    setOn(days[from], seq[0]); setOn(days[0], sid); return null;
  }
  let j = seq.findIndex((s) => isRest(s));
  if (j === 0) { setOn(ds, sid); return null; }
  let dropped = null;
  if (j < 0) { j = seq.length - 1; dropped = seq[seq.length - 1]; }
  for (let i = j; i >= 1; i--) setOn(days[i], seq[i - 1]);
  setOn(days[0], sid);
  return dropped && !isRest(dropped) ? dropped : null;
}
function validate(days) {
  const seq = days.map(sesOn), out = [];
  TRAIN.forEach((s) => {
    const c = seq.filter((x) => x === s).length;
    if (!c) out.push(['warn', `${TT[s]} nie ma terminu w tym tygodniu.`]);
    if (c > 1) out.push(['warn', `${TT[s]} jest zaplanowany ${c} razy.`]);
  });
  for (let i = 0; i <= seq.length - 3; i++) if ([0, 1, 2].every((j) => GYM.includes(seq[i + j]) || seq[i + j] === 'ext')) { out.push(['warn', 'Trzy dni siłowni z rzędu. Wstaw między nie basen albo dzień wolny.']); break; }
  if (S.plan) { for (let i = 0; i < seq.length - 1; i++) { const x = S.plan.ses[seq[i]], y = S.plan.ses[seq[i + 1]]; if (!x || !y) continue; const c = (x.groups || []).filter((g) => (y.groups || []).includes(g) && g !== 'abs' && g !== 'arms'); if (c.length >= 2 && c.length >= Math.min(x.groups.length, y.groups.length) - 1) { out.push(['info', `${seq[i]} i ${seq[i + 1]} dzień po dniu obciążają te same partie (${c.map((g) => GNAME[g].toLowerCase()).join(', ')}). Jeśli możesz, rozdziel je dniem przerwy.`]); break; } } }
  else for (let i = 0; i < seq.length - 1; i++) {
    const p = seq[i] + seq[i + 1];
    if (p === 'AC' || p === 'CA') out.push(['info', 'A i C dzień po dniu: oba mocno obciążają plecy, lepiej rozdziel je dniem przerwy.']);
    if (p === 'BD' || p === 'DB') out.push(['info', 'B i D dzień po dniu: oba obciążają klatkę i barki, lepiej rozdziel je dniem przerwy.']);
  }
  if (!out.length) out.push(['ok', 'Układ w porządku: każdy trening ma termin, najwyżej dwa dni siłowni z rzędu.']);
  return out;
}

// ---------- fazy programu ----------
function weekNo(ds) {
  const diff = Math.round((parseD(ds) - monOf(parseD(S.start))) / 864e5);
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
}
function phase(ds) {
  const w = weekNo(ds || TODAY), dl = S.dl && dlNow(ds || TODAY);
  if (!w) return { w: 0, wc: 0, block: 1, name: 'Przed startem', f: 1, rir: '', desc: 'Program zaczyna się ' + dshort(S.start) + '.' };
  const wc = ((w - 1) % 8) + 1, block = Math.floor((w - 1) / 8) + 1;
  if (dl) return { w, wc, block, cyc: cycOf(block), name: 'Odciążenie', f: 0.5, rir: '3–4', dl: 1, desc: 'Lżejszy tydzień za Twoją zgodą: ok. połowa serii i 10% mniejsze ciężary.' };
  if (wc === 8 && S.nd && S.nd[ymd(monOf(parseD(ds || TODAY)))]) return { w, wc, block, cyc: cycOf(block), name: 'Budowa objętości', f: 1, rir: '2–3', desc: 'Lżejszy tydzień pominięty na Twoje życzenie. Wszystkie serie, zapas 2–3 powtórzeń.' };
  if (wc <= 2) return { w, wc, block, cyc: cycOf(block), name: 'Adaptacja', f: 0.65, rir: '3–4', desc: 'Rób ok. 2/3 serii (pozostałe są opcjonalne), zostaw 3–4 powtórzenia w zapasie i dobierz ciężary startowe.' };
  if (wc <= 5) return { w, wc, block, cyc: cycOf(block), name: 'Budowa objętości', f: 1, rir: '2–3', desc: 'Wszystkie serie, zapas 2–3 powtórzeń. Gdy zrobisz górną granicę powtórzeń we wszystkich seriach, dodaj ciężar.' };
  if (wc <= 7) return { w, wc, block, cyc: cycOf(block), name: 'Intensyfikacja', f: 1, rir: '1–2', desc: 'Najwyższe ciężary w bloku, zapas 1–2, w izolacjach ostatnia seria do 0–1.' };
  return { w, wc, block, cyc: cycOf(block), name: 'Odciążenie', f: 0.5, rir: '3–4', dl: 1, desc: 'Ok. połowa serii i lżejsze ciężary. Ciało nadrabia regenerację przed kolejnym blokiem.' };
}

// ---------- program: sloty, ćwiczenia, dawki ----------
const EX = (id) => P.ex[id];
const swKey = (sid, slot) => sid + '|' + slot;
const freeOpt = (id) => !!(P.ex[id] && P.ex[id].m && P.ex[id].m.pat); // ćwiczenie spoza listy miejsca, wybrane w „Więcej podobnych”
const optOf = (slot, id) => P.slots[slot].o.find((o) => o[0] === id) || (freeOpt(id) ? doseFor(id, slot) : P.slots[slot].o[0]);
function actualOf(sid, slot, ds) { const a = S.swap[swKey(sid, slot)]; const sl = P.slots[slot]; return a && (sl.o.some((o) => o[0] === a) || freeOpt(a)) ? a : defOpt(sid, slot, ds); }
function parseRx(rx) {
  if (rx[0] === 't') return { sec: +rx.slice(1), time: true };
  const m = /^(\d+)(?:–(\d+))?/.exec(rx);
  return { lo: +m[1], hi: +(m[2] || m[1]), time: false };
}
function rxLabel(rx, ex) {
  const r = parseRx(rx);
  const side = ex && ex.sd ? ' na stronę' : '';
  if (r.time) return (r.sec >= 120 ? Math.round(r.sec / 60) + ' min' : r.sec + ' s') + side;
  return (r.lo === r.hi ? r.lo : r.lo + '–' + r.hi) + ' ' + pl(r.hi, 'powt.', 'powt.', 'powt.') + side;
}
const restLabel = (s) => !s ? 'bez przerwy' : s >= 60 ? (s % 60 ? mmss(s) : s / 60 + ' min') : s + ' s';
// lista pozycji sesji w kolejności wykonywania
function sessionItems(sid, ds) {
  ds = ds || (RUN && RUN.sid === sid ? RUN.ds : TODAY);
  const ses = sesDef(sid, ds); let out = [];
  if (!ses) return out;
  let g = 0;
  BLK.forEach((b) => (ses[b] || []).forEach((it) => {
    if (Array.isArray(it)) { g++; it.forEach((slot, i) => out.push({ blk: b, slot, ss: g, ssi: i, ssn: it.length })); }
    else out.push({ blk: b, slot: it, ss: 0 });
  }));
  out.forEach((it) => { it.id = actualOf(sid, it.slot, ds); it.o = optOf(it.slot, it.id); it.rest = P.slots[it.slot].rest; it.ramp = !!P.slots[it.slot].ramp; });
  const seen = new Set(); out = out.filter((it) => !seen.has(it.id) && seen.add(it.id)); // ta sama pozycja nie może wystąpić dwa razy
  out = applyAvoid(sid, ds, out);
  out.forEach((it) => { tune(it, ds); if (S.st) stRx(it, ds); });
  out = trimTime(out, sid); return (S.focus && S.focus[ds]) || S.fbal ? applyFocus(sid, ds, out) : out;
}
// plan serii dla pozycji: rozgrzewkowe + robocze (+ opcjonalne wg fazy)
function setPlan(it, ph) {
  const e = EX(it.id), n = it.o[1];
  const req = it.blk === 'main' && !isOwnSl(it.slot) && !it.fo ? Math.max(1, Math.round(n * (ph || phase()).f * (S.plan ? 1 : LVF[S.prof.lvl] || 1))) : n;
  const rows = [];
  if (it.ramp && (e.t === 'kg' || e.t === 'as')) { rows.push({ wu: 1, pct: 0.5, reps: 8 }); rows.push({ wu: 1, pct: 0.75, reps: 4 }); }
  for (let i = 0; i < n; i++) rows.push({ wu: 0, opt: i >= req, n: i + 1 });
  return rows;
}
const estMin = (sid, ds) => Math.max(5, Math.round(itemsMin(sessionItems(sid, ds)) / 5) * 5);
const exCount = (sid, ds) => sessionItems(sid, ds).filter((it) => it.blk === 'main').length;

// ---------- dziennik ----------
const logKey = (sid, d) => (d || TODAY) + '|' + sid;
function getLog(sid, create, d) {
  const k = logKey(sid, d);
  if (!S.logs[k] && create) { S.logs[k] = { d: d || TODAY, s: sid, ex: {} }; if (phase(d).dl) S.logs[k].dl = 1; const w = sid === 'ext' && ownDef(d); if (w) { S.logs[k].own = w.own; S.logs[k].nm = w.title; } }
  return S.logs[k];
}
const setsDone = (L) => L && L.ex ? Object.values(L.ex).reduce((a, arr) => a + arr.filter((x) => x && x.k && !x.u).length, 0) : 0;
const isDone = (L) => !!L && (!!L.fin || setsDone(L) > 0);
const durMin = (L) => L && L.st ? Math.max(1, Math.round(((L.fin || Date.now()) - L.st) / 60000)) : 0;
const e1rm = (x, t) => t === 'as' ? (100 - clamp(num(x.w), 0, 90)) * (1 + num(x.r) / 30) : num(x.w) > 0 ? num(x.w) * (1 + num(x.r) / 30) : num(x.r);
const volOf = (L) => L && L.ex ? Object.values(L.ex).reduce((a, arr) => a + arr.reduce((b, x) => b + (x && x.k && !x.u ? num(x.w) * num(x.r) : 0), 0), 0) : 0;
// najlepszy wynik ćwiczenia poza wskazanym wpisem
function bestOf(id, skipKey) {
  let b = 0; const t = (EX(id) || {}).t;
  for (const k in S.logs) { if (k === skipKey) continue; const a = S.logs[k].ex && S.logs[k].ex[id]; if (a) a.forEach((x) => { if (x && x.k && !x.u) b = Math.max(b, e1rm(x, t)); }); }
  return b;
}
// ostatni wpis z tym ćwiczeniem (przed wskazanym)
function lastOf(id, skipKey) {
  let best = null, soft = null; // lekki dzień nie obniża kolejnych ciężarów: liczy się tylko, gdy nie ma innego wpisu
  for (const k in S.logs) {
    if (k === skipKey) continue;
    const L = S.logs[k], a = L.ex && L.ex[id];
    if (!a || !a.some((x) => x && x.k && !x.u)) continue;
    if (L.dl || L.fo && L.fo.lv === 0 && EX(id) && EX(id).p.some((m) => L.fo.m.includes(m))) { if (!soft || L.d > soft.d) soft = L; continue; }
    if (!best || L.d > best.d || (L.d === best.d && (L.st || 0) > (best.st || 0))) best = L;
  }
  best = best || soft;
  return best ? { d: best.d, sets: best.ex[id].filter((x) => x && x.k && !x.u), log: best } : null;
}
const r25 = (w) => Math.round(w / 2.5) * 2.5;
// podpowiedź ciężaru na dziś
const suggest = (id, rx, skipKey) => coachSug(id, parseRx(rx), suggest0(id, rx, skipKey), skipKey);
function suggest0(id, rx, skipKey) {
  const e = EX(id), r = parseRx(rx), last = lastOf(id, skipKey);
  if (!last) return { w: 0, reps: r.time ? r.sec : r.lo, last: null, up: false };
  const ws = last.sets.map((x) => num(x.w)), top = Math.max.apply(null, ws.concat(0));
  const hit = !r.time && last.sets.length > 0 && last.sets.every((x) => num(x.r) >= r.hi);
  let w = top;
  const gap = Math.round((parseD(TODAY) - parseD(last.d)) / 864e5);
  if (e.t === 'kg' && gap >= 14 && top > 0) return { w: r25(top * (gap >= 28 ? 0.8 : 0.9)) || top, reps: r.lo, last, up: false, back: gap }; // powrót po przerwie: lżej
  if (e.t === 'kg' && hit && top > 0) w = top + (top >= 20 ? 2.5 : 1);
  if (e.t === 'as' && hit && top > 0) w = Math.max(0, top - (top > 10 ? 5 : 2.5));
  return { w, reps: r.time ? r.sec : (hit ? r.lo : Math.max(r.lo, Math.min(r.hi, Math.max.apply(null, last.sets.map((x) => num(x.r)).concat(0))))), last, up: hit };
}
const setStr = (x, e) => e.t === 'time' || e.t === 'cardio' ? (num(x.r) >= 120 ? Math.round(num(x.r) / 60) + '\u00a0min' : num(x.r) + '\u00a0s') : num(x.w) > 0 ? fmt(num(x.w)) + (e.t === 'as' ? '\u00a0kg\u00a0wsp.' : '\u00a0kg') + ' × ' + num(x.r) : num(x.r) + '\u00a0powt.';

// ===== 3D: dane póz, przeglądarki i nieruchome obrazy =====
const XS = window.XS || {};
const TONES = { back: '#4D7CFF', chest: '#FF5D52', shoulder: '#FFB020', arms: '#B07CFF', abs: '#21D3A4', legs: '#FF6FAE' };
let can3d = false;
try { can3d = !!(window.E3 && E3.ok()); } catch (e) { can3d = false; }
if (window.E3) { E3.BODY_Q = '?v=' + P.h3; E3.onReady = (R) => { const p = avOn() ? avData() : null; if (p) return E3.AV.setOn(R, p); }; }

const exCache = {};
function ex3d(id) {
  const spec = XS[id];
  if (!spec) return null;
  if (!exCache[id]) {
    const e = EX(id);
    exCache[id] = { spec, mus: { p: e.p.join(','), s: e.s.join(','), st: e.st.join(','), side: spec.side || '' }, col: TONES[e.g] };
  }
  return exCache[id];
}

// ---------- nieruchome obrazy (miniatury i plansze) z pamięcią w telefonie ----------
const stillMem = new Map(), stillJobs = new Map(), stillQueue = [];
let stillBusy = false, stillDB = null;
function sdb() {
  if (!stillDB) {
    stillDB = new Promise((res) => {
      try {
        const q = indexedDB.open('e3thumbs', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('kv');
        q.onsuccess = () => {
          const db = q.result;
          try { // po zmianie modelu lub animacji stare obrazy są usuwane
            const st = db.transaction('kv', 'readwrite').objectStore('kv'), r = st.get('ver');
            r.onsuccess = () => { const v = P.h3 + avSig(); if (r.result !== v) { st.clear(); st.put(v, 'ver'); } res(db); };
            r.onerror = () => res(db);
          } catch (e) { res(db); }
        };
        q.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  return stillDB;
}
function resetStills() { stillMem.clear(); stillDB = null; $$('[data-poster]').forEach((x) => { delete x.dataset.poster; }); } // nowy awatar = nowe miniatury
const sget = (k) => sdb().then((db) => new Promise((res) => { if (!db) return res(null); try { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); } }));
const sput = (k, v) => sdb().then((db) => { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } });
function still(id, w, h) {
  const key = id + '|' + w + 'x' + h;
  if (stillMem.has(key)) return Promise.resolve(stillMem.get(key));
  const old = stillJobs.get(key);
  if (old) { const i = stillQueue.indexOf(key); if (i >= 0) { stillQueue.splice(i, 1); stillQueue.push(key); } return old.p; }
  const job = { id, w, h };
  job.p = new Promise((res) => { job.res = res; });
  stillJobs.set(key, job); stillQueue.push(key);
  pumpStills();
  return job.p;
}
async function pumpStills() {
  if (stillBusy) return;
  stillBusy = true;
  while (stillQueue.length) {
    const key = stillQueue.pop(), job = stillJobs.get(key);
    let url = null;
    try {
      url = await sget(key);
      if (!url) {
        const ex = ex3d(job.id);
        if (ex && can3d) {
          const cv = document.createElement('canvas'); cv.width = job.w; cv.height = job.h;
          await E3.thumb(ex, cv);
          url = cv.toDataURL('image/jpeg', 0.86);
          sput(key, url);
          await new Promise((r) => setTimeout(r, 12)); // oddech dla przewijania
        }
      }
    } catch (e) { url = null; }
    if (url) stillMem.set(key, url);
    stillJobs.delete(key);
    job.res(url);
  }
  stillBusy = false;
}

// ---------- przeglądarki 3D ----------
const figHtml = (id, cls) => `<div class="fig3d${cls ? ' ' + cls : ''}" data-x="${id}" data-g="${EX(id).g}" style="--c:var(--${EX(id).g})">${can3d && XS[id] ? '' : '<p class="no3d">Animacja 3D jest niedostępna na tym urządzeniu. Opis techniki i film znajdziesz w szczegółach.</p>'}</div>`;
function makeViewer(slot) {
  const d = document.createElement('div');
  slot.appendChild(d);
  return new E3.Viewer(d, { autoplay: !reduce });
}
function stillSize(slot) {
  const cw = slot.clientWidth || 370, ch = slot.clientHeight || 360;
  const w = Math.min(760, Math.round(cw * 1.6 / 10) * 10);
  return [w, Math.round(w * ch / cw / 10) * 10];
}
function setPoster(slot) {
  const id = slot.dataset.x;
  if (!can3d || !XS[id] || slot.dataset.poster === id) return;
  slot.dataset.poster = id;
  const [w, h] = stillSize(slot);
  still(id, w, h).then((url) => { if (url) slot.style.backgroundImage = `url("${url}")`; else delete slot.dataset.poster; });
}
// jeden widok w trybie treningu — przenoszony na aktualnie oglądaną stronę
let RUNV = null;
function runFigure() {
  if (!RUN || !can3d) return;
  const slot = $(`.pg[data-i="${RUN.page}"] .fig3d`);
  if (!slot) return;
  [RUN.page - 1, RUN.page + 1].forEach((k) => { const s = $(`.pg[data-i="${k}"] .fig3d`); if (s) setPoster(s); });
  setPoster(slot);
  const ex = ex3d(slot.dataset.x);
  if (!ex) return;
  if (!RUNV) RUNV = makeViewer(slot);
  else if (RUNV.el.parentNode !== slot) slot.appendChild(RUNV.el);
  if (stack.some((s) => s.viewer)) return; // płótno jest teraz w arkuszu
  RUNV.set(ex, true);
}
// po zamknięciu arkusza płótno wraca do widoku pod spodem
function reviveViewer() {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].viewer) { stack[i].viewer.activate(); return; }
  if (RUNV && RUN && runEl().classList.contains('on')) runFigure(); else if (PROFV && curTab === 'prof') PROFV.activate();
}
function sheetViewer(sh, id) {
  const slot = $('.fig3d', sh), ex = ex3d(id), ent = stack.find((s) => s.sh === sh);
  if (!slot || !ex || !ent || !can3d) return;
  setPoster(slot);
  ent.viewer = makeViewer(slot);
  ent.viewer.set(ex);
}

// ===== plan ciągły, dopasowanie do użytkownika, przerwy i trening zastępczy =====
const CYC = [
  { n: 'Baza', d: 'Technika i spokojne budowanie ciężarów.' },
  { n: 'Masa', d: 'Więcej serii w ćwiczeniach dodatkowych.', acc: 1 },
  { n: 'Siła', d: 'Mniej powtórzeń i dłuższe przerwy w głównych bojach.', ramp: -2, rest: 30 },
  { n: 'Detal', d: 'Więcej powtórzeń w izolacjach, krótsze przerwy.', reps: 2, rest: -15 }
];
const cycOf = (block) => CYC[((block || 1) - 1) % CYC.length];
const GOALS = { masa: 'Masa i sylwetka', sila: 'Siła', redukcja: 'Redukcja' };
const LEVELS = { start: 'Początkujący', mid: 'Średni', pro: 'Zaawansowany' };
const LVF = { start: 0.8, mid: 1, pro: 1 };
const HOME = P.ses.dom, GYMABS = P.ses.domg;
// plan w użyciu: stały (domyślny) albo ułożony z wywiadu; podmienia sesje i miejsca, nie rusza historii
const homeKit = () => new Set((S.plan ? S.plan.ans.kit : S.prof.kit) || []);
const twins = {};
function applyPlan() {
  for (const k in twins) delete twins[k]; for (const k in poolCache) delete poolCache[k];
  P.ses = Object.assign({}, P.ses0, S.plan ? S.plan.ses : {}); P.slots = Object.assign({}, P.slots0, S.plan ? S.plan.slots : {});
  const ids = S.plan ? Object.keys(S.plan.ses) : ['dom', 'A', 'B', 'C', 'D']; TRAIN.length = 0; TRAIN.push(...ids); GYM.length = 0; GYM.push(...(S.plan ? ids : ['A', 'B', 'C', 'D'])); ALLS.length = 0; ALLS.push(...(S.plan ? ids.concat('mob', 'pool', 'off') : ['A', 'B', 'C', 'D', 'dom', 'ext', 'mob', 'pool', 'off']));
  Object.assign(TONE, { A: 'back', B: 'chest', C: 'arms', D: 'shoulder', E: 'back', F: 'legs' }); if (S.plan) ids.forEach((k) => { TONE[k] = S.plan.ses[k].tone; });
  if (S.plan) for (const d in S.tpl) if (!ALLS.includes(S.tpl[d])) S.tpl[d] = S.plan.tpl[d] || 'off';
  applyVariant(); regOwn(); if (typeof buildWhere === 'function') buildWhere();
}
// miejsce treningu na dany dzień: siłownia albo dom (druga wersja liczona z tych samych partii)
const baseKind = (sid) => (P.ses[sid] && P.ses[sid].kind === 'home' ? 'home' : 'gym');
const placeOf = (sid, ds) => (S.loc && S.loc[(ds || TODAY) + '|' + sid]) || baseKind(sid);
const canPlace = (sid) => GYM.includes(sid);
function twinOf(sid) { const k = sid + '|' + baseKind(sid); if (!(k in twins)) { const a = normAns(S.plan ? S.plan.ans : { sex: S.prof.sex || 'm', age: S.prof.a || 25, h: num(S.prof.h) || 175, w: latestBody('w') || 75, goal: S.prof.goal || 'masa', lvl: S.prof.lvl || 'mid', days: [1, 2, 4, 6], min: num(S.prof.max) || 75, kit: S.prof.kit || [], posture: ['lord'], seed: 7 }); a.old = S.plan && S.plan.v >= 2 ? 0 : 1; const t = twinSes(sid, a, baseKind(sid) !== 'home'); if (t) Object.assign(P.slots, t.slots); twins[k] = t ? t.ses : null; } return twins[k]; }
const sesDef = (sid, ds) => (sid === 'ext' && ownDef(ds)) || (canPlace(sid) && placeOf(sid, ds) !== baseKind(sid) && twinOf(sid)) || P.ses[sid];
function setPlace(sid, ds, v) { S.loc = S.loc || {}; if (v === baseKind(sid)) delete S.loc[ds + '|' + sid]; else S.loc[ds + '|' + sid] = v; for (const k in S.loc) if (k.slice(0, 10) < ymd(addD(parseD(TODAY), -400))) delete S.loc[k]; if (S.avoid[ds]) S.avoid[ds].map = {}; save(); }
function applyVariant() { if (S.plan) return; P.ses.dom = S.prof.abs === 'gym' ? GYMABS : HOME; TT.dom = S.prof.abs === 'gym' ? 'Brzuch na siłowni' : 'Brzuch w domu'; }
const rankOf = (id) => (P.rank && P.rank[id] != null ? P.rank[id] : 1);
const isGymSes = (sid, ds) => sid !== 'mob' && !(sid === 'dom' && P.ses.dom === HOME) && !(canPlace(sid) && placeOf(sid, ds) === 'home');
// ćwiczenie domyślne: w kolejnych blokach izolacje zmieniają się na inne popularne warianty
function defOpt(sid, slot, ds) {
  const sl = P.slots[slot], b = phase(ds).block || 1;
  if (sl.lib || b < 2 || sl.ramp || /^g[A-F]h_/.test(slot) || !isGymSes(sid, ds) || !(P.ses[sid].main || []).some((x) => [].concat(x).includes(slot))) return sl.o[0][0];
  const taken = new Set((P.ses[sid].main || []).flat().filter((x) => x !== slot).map((x) => P.slots[x].o[0][0]));
  const L = sl.o.filter((o, i) => i === 0 || (rankOf(o[0]) === 0 && !taken.has(o[0]))).slice(0, 3);
  return L[(b - 1) % L.length][0];
}
function shiftRx(rx, d) { if (!d || rx[0] === 't') return rx; const r = parseRx(rx); if (r.time) return rx; const lo = Math.max(4, r.lo + d), hi = Math.max(lo + 1, r.hi + d); return r.lo === r.hi ? String(Math.max(4, r.lo + d)) : lo + '–' + hi; }
function tune(it, ds) { // dawka wg celu i bloku
  if (it.blk !== 'main' || isOwnSl(it.slot)) return it;
  const SL = P.slots[it.slot]; if (SL.lib) { if (SL.wave && it.id === SL.o[0][0]) { const w = phase(ds).wc, v = SL.wave[w === 8 ? 0 : Math.max(0, w - 1) % 3]; it.o = [it.id, v[0], v[1]]; } return it; } // gotowy plan ma własne zakresy
  const e = EX(it.id), c = cycOf(phase(ds).block), g = S.plan ? '' : S.prof.goal || 'masa', soft = S.plan && (S.plan.ans.gentle || S.plan.ans.youth || S.plan.ans.lvl === 'start'); let [id, n, rx] = it.o, rest = it.rest;
  if (e.t === 'kg' || e.t === 'as') {
    const strong = it.ramp, d = (strong ? (soft ? 0 : c.ramp || 0) + (g === 'sila' ? -2 : 0) : (c.reps || 0));
    rx = shiftRx(rx, Math.max(-3, d)); if (!strong && c.acc && n < 4 && !it.ss) n++;
    if (rest) rest = Math.max(30, rest + (strong && c.rest > 0 ? c.rest : 0) + (!strong && c.rest < 0 ? c.rest : 0) + (g === 'sila' && strong ? 30 : 0) + (g === 'redukcja' ? -15 : 0));
  }
  return Object.assign(it, { o: [id, n, rx], rest });
}

// ---------- pomijanie mięśni ----------
const avoidOf = (ds) => { const a = S.avoid[ds || TODAY]; return a && a.m && a.m.length ? a : null; };
// mięśnie faktycznie obciążane: z opisu ćwiczenia + praca chwytu, podporu i utrzymania ciężaru
const LOADS = {};
function loadsOf(id) {
  if (LOADS[id]) return LOADS[id];
  const e = EX(id), s = new Set([...e.p, ...e.s, ...e.st]), q = e.eq, n = e.n.toLowerCase();
  const pas = e.t === 'time' && !e.p.length && !e.s.length;
  if (!pas) {
    if (/Hantl|Hantel|Sztang|Kettle|kettle|Drążek|drążek|Talerz|Poręcze|TRX|Bramownica|lina/.test(q) && !(/Hip thrust/.test(e.n))) s.add('forearm');
    if (/wiosł|ściąg|podciąg|przyciąganie (liny|drążka)|zwis/.test(n)) { s.add('biceps'); s.add('forearm'); }
    if (/podpor|pompk|deska|niedźwied|w psie|planche|kraba/.test(n)) { s.add('delt_f'); s.add('triceps'); s.add('serr'); s.add('abs'); }
    if (/wycisk|dip/.test(n) && !/nogami/.test(n)) { s.add('triceps'); s.add('delt_f'); }
    if (/Sztanga/.test(q) && /przysiad|martwy|wykrok|opadzie/.test(n)) s.add('erect');
    if (/przysiad|wykrok|martwy/.test(n)) s.add('glutes');
  }
  if (s.has('gmed')) s.add('glutes'); if (s.has('glutes') && e.p.includes('glutes')) s.add('gmed');
  return (LOADS[id] = s);
}
const hits = (id, m) => { const L = loadsOf(id); return m.some((x) => L.has(x)); };
const mainIds = (sid) => (P.ses[sid].main || []).flat();
const poolCache = {};
function poolFor(sid, ds) { // zbiór ćwiczeń zastępczych: ta sama lokalizacja, popularny sprzęt
  const gym = isGymSes(sid, ds), k = gym ? 'g' : 'h'; if (poolCache[k]) return poolCache[k];
  const out = {};
  if (S.plan || (!gym && canPlace(sid))) { const kit = gym ? GYMKIT : homeKit(), a = S.plan ? S.plan.ans : normAns({ kit: [...kit], lvl: S.prof.lvl || 'mid' }), any = Object.keys(P.slots0)[0]; for (const id in P.ex) { const e = EX(id); if (e.m && !e.own && e.m.b.includes('main') && kitOk(e, kit) && exSafe(id, a) && (!gym || rankOf(id) < 2)) out[id] = { o: baseDose(id), slot: baseSlot(id) || any }; } return (poolCache[k] = out); } (gym ? ['A', 'B', 'C', 'D', 'ext'] : ['dom', 'mob']).forEach((s) => (s === 'dom' ? HOME.main.flat() : mainIds(s)).forEach((sl) => P.slots[sl].o.forEach((o) => { if (!out[o[0]] && (!gym || rankOf(o[0]) < 2)) out[o[0]] = { o, slot: sl }; })));
  if (gym) GYMABS.main.flat().forEach((sl) => P.slots[sl].o.forEach((o) => { if (!out[o[0]] && rankOf(o[0]) < 2) out[o[0]] = { o, slot: sl }; }));
  return (poolCache[k] = out);
}
function candidates(sid, slot, ds, m, used, count) {
  const src = P.slots[slot], pool = poolFor(sid, ds), next = sesOn(ymd(addD(parseD(ds), 1)));
  const tomorrow = new Set(isTrain(next) ? mainIds(next).flatMap((sl) => EX(P.slots[sl].o[0][0]).p) : []);
  const wantP = new Set(src.o.flatMap((o) => EX(o[0]).p).filter((x) => !m.includes(x))), same = new Set(src.o.map((o) => o[0]));
  const L = [];
  for (const id in pool) {
    if (used.has(id) || hits(id, m)) continue; const e = EX(id); if (!e.p.length || e.t === 'cardio') continue;
    if (e.p.every((x) => (count[x] || 0) >= 3)) continue;
    let sc = 0; e.p.forEach((x) => { if (wantP.has(x)) sc += 4; sc += [2.2, 0.8, -1.5, -5][Math.min(3, count[x] || 0)]; if (tomorrow.has(x)) sc -= 1.4; });
    sc /= Math.sqrt(e.p.length); if (same.has(id)) sc += 3; if (rankOf(id) === 0) sc += 1.5; if (P.slots[pool[id].slot].o[0][0] === id) sc += 1; if (e.t === 'kg') sc += 0.4;
    L.push([sc, id]);
  }
  return L.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).map((x) => x[1]);
}
// wynik jest zapisywany, więc trening zastępczy nie zmienia się w trakcie dnia
function buildSubs(sid, ds, base) {
  const A = S.avoid[ds], m = A.m, map = {}, used = new Set(), count = {};
  base.forEach((it) => { if (!hits(it.id, m)) { used.add(it.id); if (it.blk === 'main') EX(it.id).p.forEach((x) => { count[x] = (count[x] || 0) + 1; }); } });
  base.forEach((it) => {
    if (!hits(it.id, m)) return;
    let pick = null;
    const free = P.slots[it.slot].o.map((o) => o[0]).filter((id) => !used.has(id) && !hits(id, m) && (it.blk !== 'main' || !isGymSes(sid, ds) || rankOf(id) < 2));
    if (it.blk === 'main') pick = free.find((id) => EX(id).p.some((x) => EX(it.id).p.includes(x))) || candidates(sid, it.slot, ds, m, used, count)[0] || null;
    else {
      pick = free[0] || null;
      if (!pick) for (const s of S.plan ? TRAIN : ['A', 'B', 'C', 'D', 'ext', 'dom']) { const c = (P.ses[s][it.blk] || []).flat().flatMap((sl) => P.slots[sl].o).map((o) => o[0]).find((id) => !used.has(id) && !hits(id, m) && EX(id).t === EX(it.id).t); if (c) { pick = c; break; } }
    }
    map[it.slot] = pick || '-';
    if (pick) { used.add(pick); if (it.blk === 'main') EX(pick).p.forEach((x) => { count[x] = (count[x] || 0) + 1; }); }
  });
  return map;
}
const baseSlot = (id) => { for (const sl in P.slots0) if (P.slots0[sl].o.some((o) => o[0] === id)) return sl; return null; };
function doseFor(id, slot) { // seria i zakres ćwiczenia spoza slotu
  const own = P.slots[slot].o.find((o) => o[0] === id); if (own) return own;
  for (const sl in P.slots) { const o = P.slots[sl].o.find((x) => x[0] === id); if (o) return [id, clamp(o[1], 2, 4), o[2]]; }
  if (!/^(x|c)_/.test(id)) return baseDose(id);
  const m = P.slots[slot].o[0], e = EX(id), r = parseRx(m[2]); // nowe warianty: serie i zakres z miejsca w planie
  if (r.time || e.t === 'time') return [id, clamp(m[1], 2, 4), e.t === 'time' ? 't30' : '10–12'];
  return [id, clamp(m[1], 2, 5), EX(m[0]).t !== e.t && e.t !== 'kg' ? '8–15' : r.lo < 8 && !isCompound(e) ? '8–12' : m[2]];
}
function setAvoid(ds, m) {
  if (!m.length) delete S.avoid[ds]; else S.avoid[ds] = { m: m.slice(), map: {} };
  for (const k in S.avoid) if (k < ymd(addD(parseD(TODAY), -30))) delete S.avoid[k];
  save(); if (RUN && RUN.ds === ds) runRebuild();
}
function applyAvoid(sid, ds, items) {
  const A = avoidOf(ds); if (!A) return items;
  if (!A.map) A.map = {};
  const v = isGymSes(sid, ds) ? sid : sid + '-h';
  if (!A.map[v] || items.some((it) => hits(it.id, A.m) && !A.map[v][it.slot])) { A.map[v] = Object.assign(buildSubs(sid, ds, items), {}); save(); }
  const M = A.map[v], out = [];
  items.forEach((it) => {
    const id = M[it.slot];
    if (id === '-') return;
    if (id && id !== it.id) { it.from = it.id; it.id = id; it.o = doseFor(id, it.slot); it.ramp = it.ramp && EX(id).t === 'kg'; }
    out.push(it);
  });
  const n = {}; out.forEach((it) => { if (it.ss) n[it.ss] = (n[it.ss] || 0) + 1; }); // rozbite superserie
  const k = {}; out.forEach((it) => { if (it.ss) { if (n[it.ss] < 2) { it.ss = 0; it.rest = it.rest || 75; } else { k[it.ss] = (k[it.ss] || 0); it.ssi = k[it.ss]++; it.ssn = n[it.ss]; } } });
  return out;
}
function itemsMin(items) {
  let s = 0;
  items.forEach((it) => { const e = EX(it.id), r = parseRx(it.o[2]), n = it.o[1] + (it.ramp ? 2 : 0), work = r.time ? r.sec * (e.sd ? 2 : 1) + (e.sd ? 5 : 0) : r.hi * 3.2 * (e.sd ? 2 : 1); s += n * work + Math.max(0, n - 1) * it.rest + (it.ss && it.ssi < it.ssn - 1 ? 0 : 45); });
  return s / 60;
}
function trimTime(items, sid) { // limit czasu: odpadają ostatnie ćwiczenia dodatkowe
  const lim = S.plan ? 0 : num(S.prof.max); if (!lim || items.some((x) => isOwnSl(x.slot)) || !isTrain(sid)) return items;
  const L = items.slice();
  while (itemsMin(L) > lim + 2) {
    const mains = L.filter((x) => x.blk === 'main'); if (mains.length <= 4) break;
    const c = mains.filter((x) => !x.ramp).pop(); if (!c) break;
    if (c.ss) for (let i = L.length - 1; i >= 0; i--) { if (L[i].ss === c.ss) L.splice(i, 1); } else L.splice(L.indexOf(c), 1);
  }
  return L;
}

// ---------- dzień wolny i przerwa ----------
function keepUndo() { S.undo = JSON.stringify({ ovr: S.ovr, start: S.start, skip: S.skip }); }
function undoPlan() { try { const u = JSON.parse(S.undo); S.ovr = u.ovr; S.start = u.start; S.skip = u.skip; delete S.undo; save(); return true; } catch (e) { return false; } }
function restShift(ds) { // dzień wolny, a treningi przesuwają się do najbliższego dnia odpoczynku
  keepUndo();
  const days = [...Array(21)].map((_, i) => ymd(addD(parseD(ds), i))), seq = days.map(sesOn);
  let j = seq.findIndex((s, i) => i > 0 && isRest(s)); if (j < 0) j = days.length - 1;
  for (let i = j; i >= 1; i--) setOn(days[i], seq[i - 1]);
  setOn(ds, 'off');
}
function restSkip(ds) { keepUndo(); setOn(ds, 'off'); }
function restBreak(ds, n) { // przerwa: plan rusza dalej po powrocie, licznik tygodni stoi
  keepUndo();
  const w = Math.floor(n / 7);
  for (let i = 0; i < n; i++) S.ovr[ymd(addD(parseD(ds), i))] = 'off';
  if (w) S.start = ymd(addD(parseD(S.start), w * 7));
}
function restSheet(ds) {
  const s = sesOn(ds), tr = isTrain(s), w = ds === TODAY ? 'dziś' : dshort(ds);
  const row = (k, n, ic, a, b) => `<button type="button" class="row press" data-act="restgo" data-ds="${ds}" data-k="${k}" data-n="${n}"><span class="badge xs" style="--c:var(--${ic})">${icon(k === 'break' ? 'cal' : k === 'shift' ? 'chev' : 'x')}</span><span class="dt"><b>${a}</b><small>${b}</small></span></button>`;
  let h = `<p class="lead">Coś wypadło albo potrzebujesz odpocząć? Wybierz, co zrobić z planem.</p>`;
  if (tr) h += `<div class="list">` + row('shift', 1, 'back', 'Wolne, a treningi przesuń', `${esc(TT[s])} i kolejne treningi idą o dzień dalej`) + row('skip', 1, 'rest', 'Odpuść tylko ten trening', 'Reszta tygodnia zostaje bez zmian') + '</div>';
  h += `<h3 class="sec" style="font-size:16px">Dłuższa przerwa, np. kontuzja</h3><div class="list">` + [[3, '3 dni', 'Krótki odpoczynek'], [7, 'Tydzień', 'Tydzień programu poczeka na Ciebie'], [14, '2 tygodnie', 'Program zatrzyma się na 2 tygodnie'], [28, '4 tygodnie', 'Program zatrzyma się na 4 tygodnie']].map(([n, a, b]) => row('break', n, 'shoulder', a + ' wolnego', b)).join('') + '</div>';
  if (S.undo) h += `<button type="button" class="btn ghost" data-act="planundo">Cofnij ostatnią zmianę planu</button>`;
  h += `<div class="note err" style="margin-top:14px">${icon('warn')}<div><b>Przy kontuzji</b>Silny ból, obrzęk, drętwienie albo ból promieniujący do ręki lub nogi skonsultuj z lekarzem lub fizjoterapeutą, zanim wrócisz do ćwiczeń. Po przerwie zacznij lżej, aplikacja obniży podpowiadane ciężary.</div></div>`;
  openSheet(h, { title: 'Dzień wolny · ' + w });
}

// ===== awatar: dane sylwetki z profilu i pomiarów =====
const MF = { waist: ['Pas', 'na wysokości pępka, na wydechu', 50, 180], chest: ['Klatka', 'na wysokości brodawek', 60, 180], hips: ['Biodra', 'w najszerszym miejscu', 60, 190], neck: ['Szyja', 'pod krtanią', 25, 65], arm: ['Ramię', 'w połowie, ręka luźno', 16, 65], thigh: ['Udo', 'w górnej części', 30, 100], calf: ['Łydka', 'w najszerszym miejscu', 20, 65] };
const lastM = (f, ds) => { let v = 0, d0 = ''; for (const d in S.body) if (d > d0 && (!ds || d <= ds) && S.body[d] && num(S.body[d][f])) { v = num(S.body[d][f]); d0 = d; } return v; };
const ageOf = () => Math.round(num(S.prof.a)) || 0;
const isYouth = () => ageOf() > 0 && ageOf() < 18;
const avOn = () => !!(S.prof.av && S.prof.av.on && num(S.prof.h) >= 120 && lastM('w'));
function avData(ds, over) {
  const v = S.prof.av || {}, o = { sex: S.prof.sex || 'm', h: num(S.prof.h) || 175, w: lastM('w', ds) || lastM('w') || 75, age: ageOf() || 25, skin: v.skin, hair: v.hair, style: v.style, beard: v.beard, eyes: v.eyes, cloth: v.cloth, face: v.face || {}, cup: v.cup || 0, shoulder: v.shoulder || 0, build: v.build, tank: isYouth() ? 1 : 0 };
  const fresh = (f) => { const x = lastM(f, ds); if (!x) return 0; let d0 = ''; for (const d in S.body) if (d > d0 && (!ds || d <= ds) && num((S.body[d] || {})[f])) d0 = d; const w0 = lastM('w', d0) || o.w; return Math.abs(w0 - o.w) > 4 ? 0 : x; }; // obwód sprzed dużej zmiany wagi już nie opisuje sylwetki
  for (const f in MF) o[f] = fresh(f); o.bf = lastM('bf', ds); return Object.assign(o, over || {});
}
const avSig = () => (avOn() ? '|' + JSON.stringify(avData()) : '');
let avT = null, avPrev = '';
function avRefresh() { // po zmianie wagi, obwodów lub wyglądu
  const s = avSig(); if (s === avPrev) return; avPrev = s; resetStills(); if (!can3d || !window.E3 || !E3.R) return;
  clearTimeout(avT); avT = setTimeout(() => { (avOn() ? E3.AV.set(avData()) : Promise.resolve(E3.AV.off())).then(() => { const a = E3.active(); if (a) a._kick(true); $$('.fig3d[data-poster]').forEach(setPoster); hydrateThumbs(document.body); }).catch(() => { }); }, 60);
}
// widok awatara: jedna przeglądarka w danym miejscu
function avViewer(box, o) {
  const d = document.createElement('div'); box.appendChild(d); const v = new E3.Viewer(d, { autoplay: !reduce, av: 1, dressed: isYouth() ? 1 : 0 });
  v.set({ spec: XS._av, mus: { p: '', s: '', st: '' }, col: '#4D7CFF' }).then(() => { v.yaw = o && o.yaw != null ? o.yaw : 18; v.pitch = 3; v.camS = null; v._kick(true); }); return v;
}
// ---------- kreator postaci ----------
const AVT = { sil: 'Sylwetka', hair: 'Włosy', skin: 'Skóra i oczy', face: 'Twarz', wear: 'Strój' };
const HAIRN = { short: 'Krótkie', crop: 'Zaczesane do tyłu', quiff: 'Postawione', side: 'Długa grzywka', buzz: 'Na jeża', bald: 'Bez włosów', pony: 'Kucyk', bun: 'Kok', bob: 'Bob z grzywką', bob2: 'Do ramion', braid: 'Warkocz', long: 'Długie' };
const FACEN = { f_wide: 'Szerokość twarzy', f_jaw: 'Szczęka', f_chinw: 'Szerokość brody', f_chinh: 'Długość brody', f_cheek: 'Kości policzkowe', f_lips: 'Usta', f_mouthw: 'Szerokość ust', f_nosew: 'Szerokość nosa', f_nosel: 'Długość nosa' };
const avDef = () => ({ on: 1, skin: 1, hair: 1, style: S.prof.sex === 'f' ? 'bob2' : 'short', beard: 0, eyes: 0, cloth: 0, cup: 0, shoulder: 0, face: {} });
function avInfo(sol, d) { // co wyszło z danych i czy postać się z nimi zgadza
  const bmi = d.w / (d.h / 100) ** 2, ms = Object.keys(MF).filter((k) => d[k]), off = ms.filter((k) => Math.abs(sol.meas[k] - d[k]) > 1.5);
  return `<div class="avst"><span><b class="num">${fmt(d.w, 1)}</b>kg</span><span><b class="num">${fmt(d.h, 0)}</b>cm</span><span><b class="num">${isYouth() ? fmt(bmi, 1) : '~' + fmt(sol.bf, 0) + '%'}</b>${isYouth() ? 'BMI' : 'tłuszczu'}</span><span><b class="num">${fmt(d.waist || sol.meas.waist, 0)}</b>${d.waist ? 'cm w pasie' : 'cm pas (szac.)'}</span></div>` +
    `<p class="foot" style="margin:8px 0 0">${ms.length ? `Sylwetka dopasowana do ${ms.length} ${pl(ms.length, 'obwodu', 'obwodów', 'obwodów')}, wzrostu i masy ciała${off.length ? '. Nie da się pogodzić z resztą: ' + off.map((k) => `${MF[k][0].toLowerCase()} (postać ma ${fmt(sol.meas[k], 0)} cm)`).join(', ') + '. Sprawdź ten pomiar' : ''}.` : 'Sylwetka z wzrostu, masy, wieku i płci. Dodaj obwody, a będzie dokładniejsza.'}${isYouth() ? '' : ` Tkanka tłuszczowa ${esc(sol.bfSrc)} to szacunek, zwykle z błędem 3–5 punktów.`}</p>`;
}
function avCreator(host, ent, o) { // host: miejsce w arkuszu albo kroku wywiadu; ent.viewer sprząta arkusz
  o = o || {}; S.prof.av = Object.assign(avDef(), S.prof.av || {}, o.keepOff ? {} : { on: 1 }); const A = S.prof.av; if (!A.face) A.face = {}; let tab = 'sil', V3 = null, T = null, my = 0;
  host.innerHTML = `<div class="avbox"><div class="avv" id="avv"></div><div class="avviews">${[['18', 'Przód'], ['90', 'Bok'], ['198', 'Tył'], ['face', 'Twarz']].map(([v, n], i) => `<button type="button" class="chip${i ? '' : ' on'}" data-avy="${v}">${n}</button>`).join('')}</div></div><div id="avi"></div><div class="seg avseg">${Object.entries(AVT).map(([k, n]) => `<button type="button" data-avt="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><div id="avp"></div>`;
  const sw = (k, list) => `<div class="swat">${list.map((c, i) => `<button type="button" data-avk="${k}" data-v="${i}" class="${(A[k] || 0) === i ? 'on' : ''}" style="background:${c}" aria-label="${i + 1}"></button>`).join('')}</div>`;
  const ch = (k, obj, def) => `<div class="chips">${Object.entries(obj).map(([v, n]) => `<button type="button" class="chip big${String(A[k] == null || A[k] === '' ? def : A[k]) === v ? ' on' : ''}" data-avk="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const sl = (k, n, lo, hi, v, face) => `<label class="sld"><span>${n}</span><input type="range" min="${lo}" max="${hi}" step="0.05" value="${v}" data-avs="${k}"${face ? ' data-face="1"' : ''}></label>`;
  const panel = () => { const f = S.prof.sex === 'f'; let h = '';
    if (tab === 'sil') { const nm = !lastM('waist') || !lastM('neck'); h = (nm && !lastM('bf') ? `<label class="ol">Jak wyglądasz przy tej wadze?</label>` + ch('build', { slim: 'Szczupło', avg: 'Przeciętnie', ath: 'Muskularnie', soft: 'Pełniej' }, 'avg') : '') + sl('shoulder', 'Szerokość barków', -1, 1, A.shoulder || 0) + (f && !isYouth() ? sl('cup', 'Biust', -1, 1.5, A.cup || 0) : '') + (o.meas === false ? '' : `<button type="button" class="btn sec2 sm2" data-act="meas" style="margin-top:12px;width:100%">${icon('plus')}Wpisz obwody i wagę</button>`); }
    if (tab === 'hair') h = `<label class="ol">Fryzura</label>` + ch('style', HAIRN, f ? 'bob2' : 'short') + `<label class="ol">Kolor</label>` + sw('hair', E3.AV.HAIR) + (f ? '' : `<label class="ol">Zarost</label>` + ch('beard', { 0: 'Brak', 0.35: 'Kilkudniowy', 0.7: 'Krótka broda', 1: 'Pełna broda' }, 0));
    if (tab === 'skin') h = `<label class="ol">Karnacja</label>` + sw('skin', E3.AV.SKIN) + `<label class="ol">Oczy</label>` + sw('eyes', E3.AV.EYES);
    if (tab === 'face') h = Object.entries(FACEN).map(([k, n]) => sl(k, n, -1, 1, A.face[k] || 0, 1)).join('') + `<button type="button" class="btn ghost" data-avz="1">Przywróć twarz domyślną</button>`;
    if (tab === 'wear') h = `<label class="ol">Kolor ${isYouth() ? 'stroju' : 'bielizny'}</label>` + sw('cloth', E3.AV.WEARC) + `<p class="foot">W podglądzie postać jest ${isYouth() ? 'w stroju sportowym' : 'w samej bieliźnie, żeby było widać prawdziwą sylwetkę'}. W animacjach ćwiczeń ma strój sportowy w tym kolorze.</p>`;
    $('#avp', host).innerHTML = h; };
  const upd = (fast) => { save(); clearTimeout(T); T = setTimeout(() => { const d = avData(), q = ++my; E3.AV.set(d).then((sol) => { if (!sol || q !== my || !document.body.contains(host)) return; avPrev = avSig(); $('#avi', host).innerHTML = avInfo(sol, d); if (V3) V3._kick(true); if (o.onChange) o.onChange(sol); }).catch(() => { $('#avi', host).innerHTML = '<p class="foot">Podgląd postaci jest niedostępny na tym urządzeniu.</p>'; }); }, fast ? 0 : 90); };
  if (host.avOff) host.avOff(); const ac = new AbortController(); host.avOff = () => ac.abort();
  host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.avt) { tab = d.avt; $$('[data-avt]', host).forEach((x) => x.classList.toggle('on', x === b)); panel(); if (V3) { const fc = tab === 'hair' || tab === 'skin' || tab === 'face'; view(fc ? 'face' : '18'); } haptic(); }
    else if (d.avy) { view(d.avy); haptic(); }
    else if (d.avk) { const v = d.avk === 'style' || d.avk === 'build' ? d.v : num(d.v); A[d.avk] = v; panel(); haptic(); upd(); }
    else if (d.avz) { A.face = {}; panel(); upd(); } }, { signal: ac.signal });
  host.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.avs; if (!k) return; const v = Math.abs(+e.target.value) < 0.06 ? 0 : +e.target.value; if (e.target.dataset.face) A.face[k] = v; else A[k] = v; upd(); }, { signal: ac.signal });
  const view = (y) => { $$('[data-avy]', host).forEach((x) => x.classList.toggle('on', x.dataset.avy === y)); if (!V3) return; V3.face = y === 'face'; V3.yaw = y === 'face' ? 14 : +y; V3.pitch = 3; V3.zoom = 1; V3.camS = null; V3._kick(true); };
  panel(); if (!can3d || !XS._av) { $('.avbox', host).innerHTML = '<p class="foot">Podgląd 3D jest niedostępny na tym urządzeniu. Dane zapiszą się i tak.</p>'; return { refresh() { } }; }
  $('#avi', host).innerHTML = '<p class="foot">Buduję sylwetkę…</p>'; V3 = avViewer($('#avv', host)); if (ent) ent.viewer = V3; upd(1);
  return { refresh() { panel(); upd(); }, viewer: () => V3 };
}
function avatarSheet() {
  if (!num(S.prof.h) || !lastM('w')) { measSheet(() => avatarSheet()); return; }
  const sh = openSheet('<div id="avc"></div>', { full: true, title: 'Mój awatar', foot: `<button type="button" class="btn pri" data-act="close">Gotowe</button>`, onClose: () => { avPrev = ''; avRefresh(); refreshAll(); } });
  AVC = avCreator($('#avc', sh), stack.find((x) => x.sh === sh));
}
let AVC = null;
// ---------- pomiary ciała ----------
const mField = (k, n, hint, u, v) => `<div class="mf"><label for="m-${k}">${n}<small>${hint}</small></label><div class="inrow"><input class="inp" id="m-${k}" data-m="${k}" type="text" inputmode="decimal" value="${v ? esc(fmt(v)) : ''}" placeholder="–"><span>${u}</span></div></div>`;
function measSheet(cb) {
  const today = S.body[TODAY] || {}, youth = isYouth();
  const h = `<p class="lead">Mierz rano, na czczo, taśmą przylegającą do skóry. Wypełnij tylko to, co zmierzysz dziś. Puste pole nic nie zmienia.</p>${num(S.prof.h) ? '' : mField('h', 'Wzrost', 'bez butów', 'cm', 0)}${mField('w', 'Masa ciała', 'rano, po toalecie', 'kg', num(today.w))}` + Object.entries(MF).map(([k, m]) => mField(k, m[0], (lastM(k) ? 'ostatnio ' + fmt(lastM(k)) + ' cm · ' : '') + m[1], 'cm', num(today[k]))).join('') + (youth ? '' : mField('bf', 'Tkanka tłuszczowa', 'tylko z wiarygodnego pomiaru, np. DXA', '%', num(today.bf)));
  const sh = openSheet(h, { full: true, title: 'Pomiary ciała', foot: `<button type="button" class="btn pri" id="m-ok">Zapisz pomiary</button>` });
  $('#m-ok', sh).addEventListener('click', () => { const o = {}; let bad = '';
    $$('[data-m]', sh).forEach((i) => { const k = i.dataset.m, t = i.value.trim(); if (!t) return; const v = num(t), r = k === 'w' ? [25, 300] : k === 'h' ? [120, 230] : k === 'bf' ? [3, 65] : MF[k].slice(2); if (v < r[0] || v > r[1]) { bad = bad || `${k === 'w' ? 'Masa ciała' : k === 'h' ? 'Wzrost' : k === 'bf' ? 'Tkanka tłuszczowa' : MF[k][0]}: wpisz wartość od ${r[0]} do ${r[1]}`; return; } if (k === 'h') S.prof.h = v; else o[k] = v; });
    if (bad) { toast(bad, 'warn'); return; } if (Object.keys(o).length) { S.body[TODAY] = Object.assign({}, S.body[TODAY], o); }
    save(); haptic(); closeSheet(stack.find((x) => x.sh === sh)); toast('Pomiary zapisane'); if (AVC && $('#avc')) AVC.refresh(); else avRefresh(); refreshAll(); if (cb && num(S.prof.h) && lastM('w')) setTimeout(cb, 450); });
}
// sylwetka w czasie: ta sama postać z danych z wybranego dnia
function avTimeSheet() {
  const ds = Object.keys(S.body).filter((d) => num((S.body[d] || {}).w) || num((S.body[d] || {}).waist)).sort(); if (ds.length < 2 || !can3d) return;
  const pick = ds.length <= 6 ? ds : [...new Set([0, 0.2, 0.4, 0.6, 0.8, 1].map((q) => ds[Math.round(q * (ds.length - 1))]))];
  const sh = openSheet(`<div class="avv" id="avv2"></div><div class="chips" style="justify-content:center;margin:12px 0">${pick.map((d, i) => `<button type="button" class="chip big${i === pick.length - 1 ? ' on' : ''}" data-tday="${d}">${dshort(d)}</button>`).join('')}</div><div id="avi2"></div><p class="foot">Postać jest liczona z pomiarów z danego dnia, więc pokazuje tyle, ile zmierzono. To nie jest zdjęcie.</p>`, { full: true, title: 'Sylwetka w czasie', onClose: () => { avPrev = ''; avRefresh(); } });
  const V3 = avViewer($('#avv2', sh)); stack.find((x) => x.sh === sh).viewer = V3;
  const go = (d) => { const a = avData(d); E3.AV.set(a).then((sol) => { if (sol && document.body.contains(sh)) { $('#avi2', sh).innerHTML = avInfo(sol, a); V3._kick(true); } }).catch(() => { }); };
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-tday]'); if (!b) return; $$('[data-tday]', sh).forEach((x) => x.classList.toggle('on', x === b)); haptic(); go(b.dataset.tday); }); go(ds[ds.length - 1]);
}

// ===== układanie planu z wywiadu: czysta logika, bez ekranu (test: qa/plan_qa.js) =====
const NOPT = 7; // ćwiczenie podstawowe + 6 zamienników
const ROLE = {
  hpress: { p: ['hpress'], f: ['ipress', 'vpress', 'tri'], g: 'chest', k: 'main', n: 'wyciskanie w poziomie' }, ipress: { p: ['ipress'], f: ['hpress', 'vpress', 'fly'], g: 'chest', k: 'main', n: 'wyciskanie na skosie' },
  vpress: { p: ['vpress'], f: ['ipress', 'side', 'hpress'], g: 'shoulder', k: 'main', n: 'wyciskanie nad głowę' }, fly: { p: ['fly'], f: ['hpress', 'ipress'], g: 'chest', k: 'acc', n: 'rozpiętki' },
  hpull: { p: ['hpull'], f: ['vpull', 'rear', 'low'], g: 'back', k: 'main', n: 'wiosłowanie' }, vpull: { p: ['vpull'], f: ['hpull', 'rear', 'low'], g: 'back', k: 'main', n: 'ściąganie lub podciąganie' },
  rear: { p: ['rear'], f: ['hpull', 'vpull'], g: 'shoulder', k: 'acc', n: 'tył barków' }, side: { p: ['side'], f: ['vpress', 'rear'], g: 'shoulder', k: 'acc', n: 'bok barków' }, trap: { p: ['trap', 'rear'], f: ['hpull'], g: 'back', k: 'acc', n: 'czworoboczny' },
  bi: { p: ['bi'], f: ['vpull', 'hpull'], g: 'arms', k: 'acc', n: 'biceps' }, tri: { p: ['tri'], f: ['hpress'], g: 'arms', k: 'acc', n: 'triceps' },
  squat: { p: ['squat'], f: ['lunge', 'kext'], g: 'legs', k: 'main', n: 'przysiad' }, lunge: { p: ['lunge'], f: ['squat', 'kext'], g: 'legs', k: 'main', n: 'wykrok' }, kext: { p: ['kext'], f: ['squat', 'lunge'], g: 'legs', k: 'acc', n: 'przód uda' },
  hinge: { p: ['hinge'], f: ['kflex', 'glute', 'low'], g: 'legs', k: 'main', n: 'zgięcie w biodrach' }, kflex: { p: ['kflex'], f: ['hinge', 'glute', 'low'], g: 'legs', k: 'acc', n: 'tył uda' }, glute: { p: ['glute'], f: ['abd', 'kflex', 'hinge'], g: 'legs', k: 'acc', n: 'pośladki' }, abd: { p: ['abd'], f: ['glute'], g: 'legs', k: 'acc', n: 'bok bioder' },
  calf: { p: ['calf'], f: [], g: 'legs', k: 'acc', n: 'łydki' }, low: { p: ['low'], f: ['glute', 'cext'], g: 'back', k: 'acc', n: 'dolne plecy' },
  cext: { p: ['cext'], f: ['crot', 'cflex'], g: 'abs', k: 'core', n: 'stabilizacja brzucha' }, cflex: { p: ['cflex'], f: ['cext', 'crot'], g: 'abs', k: 'core', n: 'zgięcia brzucha' }, crot: { p: ['crot'], f: ['cext', 'cflex'], g: 'abs', k: 'core', n: 'skośne brzucha' }
};
const TPLS = {
  FA: { t: 'Całe ciało: przysiad i klatka', tone: 'legs', r: ['squat', 'hpress', 'hpull', 'cext', 'side', 'kflex', 'tri', 'calf'] }, FB: { t: 'Całe ciało: biodra i plecy', tone: 'back', r: ['hinge', 'vpull', 'ipress', 'crot', 'lunge', 'bi', 'rear', 'abd'] }, FC: { t: 'Całe ciało: nogi i barki', tone: 'shoulder', r: ['lunge', 'vpress', 'hpull', 'cflex', 'glute', 'fly', 'bi', 'tri'] },
  U1: { t: 'Góra: klatka i plecy', tone: 'chest', r: ['hpress', 'hpull', 'vpress', 'vpull', 'side', 'tri', 'bi'] }, L1: { t: 'Dół: przód uda i brzuch', tone: 'legs', r: ['squat', 'kflex', 'cext', 'lunge', 'glute', 'calf', 'cflex'] },
  U2: { t: 'Góra: plecy i barki', tone: 'back', r: ['vpull', 'ipress', 'hpull', 'rear', 'fly', 'bi', 'tri', 'side'] }, L2: { t: 'Dół: tył uda i pośladki', tone: 'legs', r: ['hinge', 'lunge', 'crot', 'kext', 'glute', 'abd', 'calf', 'cext'] },
  P1: { t: 'Pchanie: klatka, barki, triceps', tone: 'chest', r: ['hpress', 'vpress', 'ipress', 'side', 'tri', 'fly'] }, Q1: { t: 'Ciągnięcie: plecy i biceps', tone: 'back', r: ['vpull', 'hpull', 'rear', 'bi', 'trap', 'low'] },
  P2: { t: 'Pchanie: barki i górna klatka', tone: 'shoulder', r: ['ipress', 'vpress', 'fly', 'side', 'tri', 'hpress'] }, Q2: { t: 'Ciągnięcie: plecy i tył barków', tone: 'back', r: ['hpull', 'vpull', 'rear', 'bi', 'trap'] }
};
const SPLIT = { 1: ['FA'], 2: ['FA', 'FB'], 3: ['FA', 'FB', 'FC'], 4: ['U1', 'L1', 'U2', 'L2'], 5: ['U1', 'L1', 'P2', 'Q1', 'L2'], 6: ['P1', 'Q1', 'L1', 'P2', 'Q2', 'L2'] };
const PRIO = { back: ['hpull', 'vpull', 'rear'], chest: ['ipress', 'fly', 'hpress'], shoulder: ['side', 'rear', 'vpress'], arms: ['bi', 'tri'], abs: ['cflex', 'crot', 'cext'], legs: ['squat', 'kflex', 'lunge'], glutes: ['glute', 'abd', 'hinge'] };
const PRN = { back: 'plecy', chest: 'klatka', shoulder: 'barki', arms: 'ręce', abs: 'brzuch', legs: 'nogi', glutes: 'pośladki' };
const KITN = { db: 'Hantle', kb: 'Kettlebell', band: 'Gumy oporowe', bench: 'Ławka', bar: 'Drążek', dip: 'Poręcze', trx: 'TRX lub kółka', ball: 'Piłka gimnastyczna', wheel: 'Kółko do brzucha', roller: 'Wałek lub piłka do masażu', bb: 'Sztanga', rope: 'Skakanka', bike: 'Rowerek', tread: 'Bieżnia' };
const PAIN = { back: 'Dolne plecy', knee: 'Kolana', shoulder: 'Barki', neck: 'Szyja', wrist: 'Nadgarstki', elbow: 'Łokcie', hip: 'Biodra', ankle: 'Kostki i stopy' };
const HATE = { mat: 'Ćwiczenia na macie', squat: 'Przysiady', hinge: 'Martwe ciągi', pull: 'Podciąganie', jump: 'Skoki', plank: 'Deski i podpory', bar: 'Wolna sztanga', mach: 'Maszyny', push: 'Pompki', cardio: 'Długie cardio' };
const hateRe = {
  mat: (e) => /mata|bez sprzętu/i.test(e.eq) && /leż|desk|mat|mostek|klęk|siad|robak|spięci|unoszen/i.test(e.n + ' ' + e.steps.join(' ')), squat: (e) => /przysiad|hack/i.test(e.n), hinge: (e) => /martwy|rumuńsk/i.test(e.n), pull: (e) => /podciąg/i.test(e.n), jump: (e) => e.m.c.includes('imp'),
  plank: (e) => /desk|podpor|niedźwied|planche|robak|wspinac/i.test(e.n), bar: (e) => /sztang/i.test(e.eq) && !/smith|wyciąg/i.test(e.eq), mach: (e) => /maszyn|suwnic|hack|smith/i.test(e.eq), push: (e) => /pompk/i.test(e.n), cardio: () => false
};
function seedRnd(seed, id) { let h = 2166136261 ^ seed; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const GYMKIT = new Set(['gym', 'cable', 'db', 'kb', 'bench', 'bar', 'dip', 'bb', 'band', 'ball', 'trx', 'med', 'wheel', 'roller', 'bike', 'tread', 'rope']);
const kitOk = (e, kit) => e.m && e.m.kit.some((a) => a.every((x) => kit.has(x)));
const isCompound = (e) => ['hpress', 'ipress', 'vpress', 'hpull', 'vpull', 'squat', 'lunge', 'hinge'].includes(e.m.pat);
// normalizacja odpowiedzi: braki nie mogą zepsuć planu
// plany ułożone przed 8.0 nie mają nowych odpowiedzi: dokładam puste, reszta zostaje bez zmian
const fillAns = (a) => { if (a && !a.cond) { const d = { prioM: [], cond: [], ag: {}, pi: {}, test: {}, eqL: [], reps: 'mix' }; for (const k in d) if (a[k] == null) a[k] = d[k]; } return a; };
function normAns(a) {
  a = Object.assign({ sex: 'm', age: 25, h: 175, w: 75, goal: 'masa', lvl: 'start', days: [1, 3, 5], min: 60, place: 'gym', homeDays: [], kit: [], pain: [], pnow: [], posture: [], prio: [], less: [], like: [], ban: [], hate: [], pace: 'mid', sleep: 'mid', stress: 'mid', job: 'sit', act: 'low', swim: 0, seed: 1, prioM: [], cond: [], ag: {}, test: {}, eqL: [], reps: 'mix', look: 'ath', hz: 24, sportD: 0, brk: 0, prot: 'mid' }, a || {});
  for (const k of ['prioM', 'cond', 'eqL', 'prio', 'less', 'like', 'ban', 'hate', 'pain', 'pnow', 'posture', 'kit', 'homeDays', 'days']) if (!Array.isArray(a[k])) a[k] = []; for (const k of ['ag', 'test']) if (!a[k] || typeof a[k] !== 'object') a[k] = {};
  a.prioM = a.prioM.filter((m) => MM.includes(m)).slice(0, 3); if (a.prioM.length) { a.prio = [...new Set(a.prioM.map((m) => MGR[m]))]; } a.ag = Object.fromEntries(Object.entries(a.ag).filter(([k]) => a.pain.includes(k) || a.pnow.includes(k))); a.press = a.press || a.cond.includes('htn') ? 1 : 0; a.sportD = clamp(num(a.sportD), 0, 7); if (num(a.brk) >= 8) a.back2 = 1; else if (a.brk) delete a.back2;
  a.age = clamp(Math.round(num(a.age)) || 25, 10, 95); a.days = [...new Set(a.days.map(Number))].filter((d) => d >= 0 && d <= 6).sort((x, y) => (x + 6) % 7 - (y + 6) % 7); if (!a.days.length) a.days = [1, 3, 5]; if (a.days.length > 6) a.days = a.days.slice(0, 6); a.min = clamp(num(a.min) || 60, 20, 120);
  a.homeDays = a.place === 'both' ? a.homeDays.map(Number).filter((d) => a.days.includes(d)) : a.place === 'home' ? a.days.slice() : [];
  a.youth = a.age < 18; a.senior = a.age >= 60; a.bmi = a.w / (a.h / 100) ** 2; a.gentle = a.youth && a.age < 16 || a.senior || a.pnow.length > 0 || a.bmi >= 35 || !!a.back2 || a.cond.some((x) => ['joint', 'osteo'].includes(x));
  const rec = (a.sleep === 'low' ? 1 : 0) + (a.stress === 'high' ? 1 : 0) + (a.job === 'hard' ? 1 : 0) + (a.senior ? 1 : 0) + (a.goal === 'redukcja' ? 0.5 : 0) + (a.sportD >= 4 ? 1 : a.sportD >= 2 ? 0.5 : 0); a.rec = rec >= 2 ? 2 : rec >= 1 ? 1 : 0;
  a.less = a.less.filter((x) => !a.prio.includes(x)); return a;
}
// czy ćwiczenie pasuje do osoby (bezpieczeństwo jest twardym warunkiem, gust miękkim)
function exSafe(id, a) {
  fillAns(a);
  const e = P.ex[id]; if (!e || !e.m) return false; const c = e.m.c;
  if (a.pain.concat(a.pnow).some((x) => c.includes(x))) return false;
  if (exBlock(e, a, id)) return false; if (a.ban.includes(id)) return false; const pt = e.m.pat; // przy bólu odczuwanym teraz odpada cały wzorzec, a nie tylko trudne warianty
  if (a.pnow.includes('knee') && ['squat', 'lunge', 'kext'].includes(pt) || a.pnow.includes('shoulder') && ['vpress', 'ipress', 'side', 'fly'].includes(pt) || a.pnow.includes('back') && ['hinge', 'low', 'cflex'].includes(pt) || a.pnow.includes('elbow') && ['tri', 'bi'].includes(pt) || a.pnow.includes('ankle') && pt === 'calf' || a.pnow.includes('hip') && ['abd', 'lunge', 'hinge'].includes(pt)) return false;
  if (e.m.lv === 3 && (a.lvl !== 'pro' || a.gentle)) return false; if (e.m.lv === 2 && (a.lvl === 'start' || a.gentle)) return false;
  if (c.includes('imp') && (a.bmi >= 30 || a.senior || a.quiet || a.pnow.length || a.pain.some((x) => ['knee', 'ankle', 'hip', 'back'].includes(x)) || a.hate.includes('jump'))) return false;
  if (c.includes('inv') && (a.senior || a.press)) return false;
  if ((a.posture.includes('kyph') || a.senior) && c.includes('back') && e.m.pat === 'cflex') return false; // przy zaokrąglonych plecach bez obciążonych skłonów tułowia
  return true;
}
// wide: gdy sprzętu jest mało, zamienniki z całej grupy ruchów (pchanie, ciągnięcie, nogi, brzuch)
const WIDE = [['hpress', 'vpress', 'ipress', 'tri', 'fly', 'side'], ['hpull', 'vpull', 'rear', 'low', 'trap', 'bi'], ['squat', 'lunge', 'kext', 'hinge', 'kflex', 'glute', 'abd', 'calf'], ['cext', 'cflex', 'crot', 'low']];
function rolePool(role, a, kit, home, wide) {
  const mk = rolePool.memo && role + (home ? 'h' : 'g') + (wide || ''); if (mk && rolePool.memo[mk]) return rolePool.memo[mk];
  const R0 = ROLE[role], R = wide ? Object.assign({}, R0, { f: [...new Set(R0.f.concat(WIDE.find((w) => w.includes(role)) || []))] }) : R0, out = [];
  for (const id in P.ex) { const e = P.ex[id]; if (!e.m || e.own || !e.m.pat || a.old && P.born[id] || !(e.m.b.includes('main') || e.m.b.includes('mob') || e.m.b.includes('pre') || e.m.b.includes('warm')) || !kitOk(e, kit) || !exSafe(id, a)) continue; const i = R.p.indexOf(e.m.pat), j = R.f.indexOf(e.m.pat); if (i < 0 && j < 0) continue;
    let s = i >= 0 ? 12 - i * 2 : 5 - j * 1.6; const rk = P.rank[id] == null ? 1 : P.rank[id];
    if (!home) { s -= rk * 2.2; if (R0.k !== 'core' && !['glute', 'abd', 'low'].includes(role) && e.t !== 'kg' && e.t !== 'as' && !/pull|chin|dip/.test(id)) s -= 4; s += topOf(id); if (/mata/i.test(e.eq) && R.k !== 'core') s -= 3; } else if (e.t === 'kg') s += 2.5;
    if (a.lvl === 'start' && !home && e.m.kit.some((k) => k.includes('gym') || k.includes('cable'))) s += 1.6; if (a.lvl === 'pro' && e.m.lv === 2) s += 1.2; if (a.lvl === 'mid' && e.m.lv === 2) s -= 0.6;
    if (a.goal === 'sila' && R.k === 'main' && !a.gentle && /sztang/i.test(e.eq)) s += 2.6; if (a.goal === 'zdrowie' && /hantl|bez sprzętu|wyciąg/i.test(e.eq)) s += 0.8; if (a.goal === 'redukcja' && isCompound(e)) s += 0.8;
    if (a.gentle && /maszyn|wyciąg|suwnic/i.test(e.eq)) s += 1.5; if (e.t === 'time' && R.k === 'main') s -= 2;
    if (a.posture.includes('lord') && (e.p.includes('abs') || e.p.includes('glutes'))) s += 0.7; if (a.posture.includes('kyph') && (e.p.includes('delt_r') || e.p.includes('traps'))) s += 0.9;
    if (/^x_/.test(id)) s -= 2.4; // sprawdzone klasyki na pierwszym miejscu, nowe warianty uzupełniają listę
    if (a.like.includes(id)) s += 14; let bad = false; for (const h of a.hate) if (hateRe[h] && hateRe[h](e)) bad = true; if (bad) s -= 9;
    s += exTaste(e, a, id) + seedRnd(a.seed, id) * 1.6; out.push([s, id, i >= 0 ? 1 : 0]); }
  out.sort((x, y) => y[0] - x[0]); if (mk) rolePool.memo[mk] = out; return out;
}
// 7 różnych opcji: najlepsza + 6 zamienników o możliwie innym sprzęcie
// popularność: im bliżej początku listy w stałym programie, tym bardziej typowe ćwiczenie
function topOf(id) { if (!topOf.m) { topOf.m = {}; const src = P.slots0 || P.slots; for (const sl in src) src[sl].o.forEach((o, i) => { const v = i === 0 ? 3.2 : Math.max(0, 1.6 - i * 0.3); topOf.m[o[0]] = Math.max(topOf.m[o[0]] || 0, v); }); } return topOf.m[id] || 0; }
function pick7(L, st, need) {
  need = need || NOPT; const eq = {}, res = []; const cand = L.filter((x) => !st.ses.has(x[1]));
  const take = (x) => { res.push(x[1]); const k = P.ex[x[1]].eq; eq[k] = (eq[k] || 0) + 1; };
  const first = cand.filter((x) => !st.def.has(x[1]))[0] || cand[0]; if (!first) return null; take(first);
  while (res.length < need) { let b = null, bs = -1e9; for (const x of cand) { if (res.includes(x[1])) continue; const s = x[0] - (eq[P.ex[x[1]].eq] || 0) * 1.7 - (st.all.has(x[1]) ? 5 : 0) - (st.def.has(x[1]) ? 4 : 0) - (st.hold && st.hold.has(x[1]) ? 4 : 0); if (s > bs) { bs = s; b = x; } } if (!b) return null; take(b); }
  return res;
}
function baseDose(id) { if (!baseDose.m) { baseDose.m = {}; const src = P.slots0 || P.slots; for (const sl in src) for (const o of src[sl].o) if (!baseDose.m[o[0]]) baseDose.m[o[0]] = o; } const e = P.ex[id]; return baseDose.m[id] || [id, 3, e.t === 'time' ? 't30' : '10–12']; }
function doseGen(id, role, a, idx) { // serie i powtórzenia z celu, poziomu i regeneracji
  const e = P.ex[id], R = ROLE[role], main = R.k === 'main', G = a.goal, o = baseDose(id); let n = a.lvl === 'start' ? 2 : 3; if (main && a.lvl !== 'start') n = a.lvl === 'pro' ? 4 : 3; if (main && idx < 2 && a.lvl === 'start') n = 3; if (G === 'sila' && main && idx < 2 && a.lvl !== 'start') n = 4;
  if (a.rec === 2) n = Math.max(2, n - 1); if (a.prio.some((p) => PRIO[p].includes(role)) && a.rec < 2 && !a.gentle && a.lvl !== 'start') n = Math.min(4, n + 1); if (a.min <= 30) n = Math.min(3, n);
  let rx = o[2];
  if (e.t === 'kg' || e.t === 'as') { rx = { sila: main ? (idx < 2 ? '4–6' : '6–8') : '8–10', masa: main ? (idx < 1 ? '6–8' : '8–10') : '10–15', redukcja: main ? '8–12' : '12–15', zdrowie: main ? '10–12' : '12–15', kondycja: main ? '12–15' : '15–20' }[G] || '8–12';
    if (a.reps === 'heavy' && !a.gentle && !a.youth && a.lvl !== 'start') rx = { '8–10': '6–8', '8–12': '6–10', '10–15': '8–12', '12–15': '10–12', '10–12': '8–10', '15–20': '12–15' }[rx] || rx; if (a.reps === 'light' && !(G === 'sila' && main)) rx = { '6–8': '8–12', '8–10': '10–15', '8–12': '10–15', '10–15': '12–20', '12–15': '15–20' }[rx] || rx;
    if (a.lvl === 'start' && /^(4–6|6–8|6–10)$/.test(rx)) rx = '8–10'; if (a.gentle || a.youth) rx = /^(4–6|6–8|6–10|8–10|8–12)$/.test(rx) ? '10–12' : rx; if (R.k === 'core') rx = '10–15'; if (parseRx(rx).lo < 8 && (e.sd || e.m.pat === 'lunge' || /pullover|pullthrough|prayer|landmine|kneel/.test(id) || !isCompound(e))) rx = '8–10'; }
  else if (e.t === 'time') { const s = parseRx(o[2]).sec || 30; rx = 't' + (o[2][0] === 't' ? Math.round(clamp(s * (a.lvl === 'start' ? 0.75 : a.lvl === 'pro' ? 1.2 : 1), 15, a.press && !a.old ? 40 : 90) / 5) * 5 : 30); }
  else if (o[2][0] !== 't') { const r = parseRx(o[2]); if (a.lvl === 'start' && r.lo > 8) rx = Math.max(6, r.lo - 2) + '–' + Math.max(8, r.hi - 2); if (a.lvl === 'pro' && r.hi < 20) rx = r.lo + 2 + '–' + (r.hi + 3); }
  return [id, n, rx];
}
function restGen(role, a) { const R = ROLE[role], b = { sila: [180, 90, 60], masa: [120, 75, 45], redukcja: a.old ? [75, 45, 30] : [90, 60, 45], zdrowie: [90, 60, 40], kondycja: [60, 40, 30] }[a.goal] || [100, 60, 45]; const x = b[R.k === 'main' ? 0 : R.k === 'acc' ? 1 : 2] * (a.pace === 'fast' ? 0.75 : a.pace === 'slow' ? 1.3 : 1) * (a.senior ? 1.15 : 1); return Math.max(30, Math.round(x / 15) * 15); }
// rozgrzewka, ruch przygotowujący i rozciąganie: te same zasady, 7 opcji w każdym miejscu
function prepPool(kind, a, kit, want, home) {
  const mk = rolePool.memo && '#' + kind + (home ? 'h' : 'g') + want.join(); if (mk && rolePool.memo[mk]) return rolePool.memo[mk];
  const out = []; const slotKind = (id) => P.ex[id].m.b;
  for (const id in P.ex) { const e = P.ex[id]; if (!e.m || e.own || a.old && P.born[id] || !slotKind(id).includes(kind) || !kitOk(e, kit) || !exSafe(id, a)) continue; let s = 0; const mus = kind === 'post' ? e.st : e.p.concat(e.s, e.st);
    want.forEach((m, i) => { if (mus.includes(m)) s += 4 - i * 0.35; }); if (kind === 'post' && !e.st.length) s -= 3; if (home && !e.m.kit.some((k) => !k.length)) s += 0.5; if (!home) s -= (P.rank[id] || 0) * 0.8; if (a.hate.some((h) => hateRe[h] && hateRe[h](e))) s -= 3;
    if (kind === 'post' && a.posture.includes('lord') && e.st.includes('hipflex')) s += 1.5; if (kind !== 'warm' && a.posture.includes('kyph') && (e.st.includes('chest') || e.p.includes('traps'))) s += 1.5; s += seedRnd(a.seed + 7, id) * 1.4; out.push([s, id, e.t]); }
  out.sort((x, y) => y[0] - x[0]); if (mk) rolePool.memo[mk] = out; return out;
}
const CARD = (id) => { const e = P.ex[id]; return e.t === 'cardio' || (e.t === 'time' && parseRx(baseDose(id)[2]).sec >= 120); };
const GM = { back: ['lats', 'traps', 'erect'], chest: ['chest', 'delt_f'], shoulder: ['delt_s', 'delt_r', 'delt_f'], arms: ['biceps', 'triceps', 'forearm'], abs: ['abs', 'obliq'], legs: ['quads', 'hams', 'glutes', 'hipflex', 'calves', 'adduct'] };
function buildSes(key, roles, T, a, st, kit, home, slots) {
  st.ses = new Set(st.keep || []); const pre = 'g' + key + (home ? 'h' : ''), S0 = { letter: key[0], title: T.t, tone: T.tone, kind: home ? 'home' : 'gym', note: '', gen: 1, warm: [], pre: [], main: [], post: [] };
  const add = (blk, i, ids, dose, rest, x) => { const sl = pre + '_' + blk.slice(0, 2) + i; slots[sl] = Object.assign({ o: ids.map(dose), rest }, x || {}); S0[blk].push(sl); ids.forEach((id) => { st.ses.add(id); st.all.add(id); }); st.def.add(ids[0]); return sl; };
  const groups = st.groups || [...new Set(roles.map((r) => ROLE[r].g))], want = groups.flatMap((g) => GM[g]);
  const mm = []; let i = 0; const target = roles.length, got = new Set(), FILL = roles.some((r) => ROLE[r].g === 'legs') ? ['lunge', 'glute', 'squat', 'kflex', 'cext', 'abd', 'low', 'cflex', 'hpress', 'rear', 'crot'] : ['rear', 'hpress', 'low', 'cext', 'vpress', 'crot', 'glute', 'cflex', 'hpull', 'lunge'];
  for (const r of roles.concat(FILL, a.old ? [] : Object.keys(ROLE))) { if (got.has(r) || i >= target) continue; const ids = pick7(rolePool(r, a, kit, home), st) || pick7(rolePool(r, a, kit, home, 1), st); if (!ids) { st.miss.push(key + ':' + r); continue; } got.add(r); const main = ROLE[r].k === 'main', sl = add('main', i, ids, (id) => doseGen(id, r, a, i), restGen(r, a), { ramp: main && i < 2 && P.ex[ids[0]].t === 'kg' ? 1 : 0, role: r }); mm.push([sl, r]); i++; }
  // rozgrzewka: 1 ogólna + 1 aktywacja
  const short = a.min <= 30, W = prepPool('warm', a, kit, want, home), c1 = pick7(W.filter((x) => CARD(x[1])), st) || pick7(W.filter((x) => /cardio|time/.test(x[2])), st) || (a.old ? null : pick7(W, st) || pick7(prepPool('pre', a, kit, want, home), st)); if (c1) add('warm', 0, c1, (id) => { const o = baseDose(id); return [id, 1, CARD(id) ? 't' + (short ? 180 : a.senior || !a.old && (a.cond.includes('asthma') || a.press) ? 420 : 300) : 't60']; }, 0);
  const c2 = pick7(W.filter((x) => !CARD(x[1])), st); if (c2 && !short) add('warm', 1, c2, baseDose, 20);
  const D1 = prepPool('pre', a, kit, want, home); for (let k = 0; k < (short ? 1 : 2); k++) { const q = pick7(D1, st); if (q) add('pre', k, q, baseDose, 15); }
  const usedM = groups.map((g) => GM[g]); for (let k = 0; k < (short ? 2 : 3); k++) { const w = usedM[k % usedM.length].concat(want), q = pick7(prepPool('post', a, kit, w, home), st); if (q) add('post', k, q, baseDose, 15); }
  // superserie: krótszy trening bez utraty objętości
  if ((a.pace === 'fast' || a.min <= 45) && !a.gentle) { const PAIR = [['bi', 'tri'], ['side', 'rear'], ['fly', 'rear'], ['kext', 'kflex'], ['glute', 'cext'], ['calf', 'crot'], ['calf', 'cflex'], ['calf', 'cext']]; for (const [x, y] of PAIR) { const p = mm.find((q) => q[1] === x && S0.main.includes(q[0])), q = mm.find((z) => z[1] === y && S0.main.includes(z[0])); if (!p || !q) continue; const at = Math.min(S0.main.indexOf(p[0]), S0.main.indexOf(q[0])); S0.main = S0.main.filter((z) => z !== p[0] && z !== q[0]); S0.main.splice(at, 0, [p[0], q[0]]); slots[p[0]].rest = 0; } }
  return S0;
}
const mainMin = (S0, slots) => { const it = []; for (const b of ['warm', 'pre', 'main', 'post']) for (const x of S0[b]) [].concat(x).forEach((sl, i, A) => it.push({ id: slots[sl].o[0][0], o: slots[sl].o[0], rest: slots[sl].rest, ramp: slots[sl].ramp, ss: A.length > 1 ? 1 : 0, ssi: i, ssn: A.length })); return itemsMin(it); };
function trimSes(S0, slots, lim) { // skracanie od najmniej ważnych: ćwiczenia, serie, przerwy (nigdy poniżej 3 ćwiczeń)
  const cnt = () => S0.main.flat().length, over = (k) => mainMin(S0, slots) > lim + k, dropLast = () => { const x = S0.main.pop(); if (Array.isArray(x)) { S0.main.push(x[0]); slots[x[0]].rest = slots[x[1]].rest; delete slots[x[1]]; } else delete slots[x]; };
  while (over(4) && cnt() > 5) dropLast();
  for (let g = 0; over(4) && g < 12; g++) { const L = S0.main.flat().filter((sl) => slots[sl].o[0][1] > 2); if (!L.length) break; slots[L[L.length - 1]].o.forEach((o) => { o[1] = Math.max(2, o[1] - 1); }); }
  while (over(4) && cnt() > 3) dropLast();
  for (let g = 0; over(4) && g < 8; g++) S0.main.flat().forEach((sl) => { if (slots[sl].rest > 45) slots[sl].rest -= 15; });
  if (over(4) && S0.pre.length > 1) delete slots[S0.pre.pop()]; if (over(4) && S0.post.length > 2) delete slots[S0.post.pop()]; if (over(4) && S0.warm.length) slots[S0.warm[0]].o.forEach((o) => { const x = parseRx(o[2]); if (x.sec > 180) o[2] = 't180'; });
}
const LETS = ['A', 'B', 'C', 'D', 'E', 'F'];
function planVol(p) { const o = { back: 0, chest: 0, shoulder: 0, arms: 0, abs: 0, legs: 0 }; for (const k in p.ses) for (const sl of p.ses[k].main.flat()) { const s = p.slots[sl], e = P.ex[s.o[0][0]]; for (const g in GRP) if (e.p.some((m) => GRP[g].includes(m))) o[g] += s.o[0][1]; } return o; }
function noteFor(S0, slots, a, home) { const n = S0.main.flat().map((sl) => ROLE[slots[sl].role].n); return `${home ? 'Wersja domowa. ' : ''}Zaczynasz od: ${n.slice(0, 2).join(', ')}. ${a.goal === 'sila' ? 'Dłuższe przerwy przy głównych ćwiczeniach, technika przed ciężarem.' : a.goal === 'redukcja' ? 'Krótsze przerwy i duże ćwiczenia: więcej pracy w tym samym czasie.' : 'Ostatnie powtórzenia mają być trudne, ale czyste technicznie.'}`; }
function whyFor(a, p) {
  const n = a.days.length, w = [], S1 = (x) => fmt(x, 0), g = { masa: 'Masa mięśniowa: o wyniku decyduje głównie liczba serii w tygodniu, więc od niej zaczyna się cały plan.', sila: 'Siła: mało powtórzeń, długie przerwy i główne ćwiczenia na początku treningu.', redukcja: 'Redukcja: utrzymane ciężary i serie, żeby tracić tłuszcz, a nie mięśnie. O spadku wagi decyduje jedzenie.', zdrowie: 'Zdrowie: całe ciało, umiarkowane ciężary i duży zapas.', kondycja: 'Kondycja: więcej powtórzeń i krótsze przerwy.' }[a.goal]; w.push(['Cel', g]);
  const alt = (p.tried || []).filter(([x]) => x !== p.split).map(([x]) => x); if (p.split) w.push(['Podział', `${n} ${pl(n, 'trening', 'treningi', 'treningów')}: ${p.split}.` + (alt.length ? ` Wypadł lepiej niż: ${[...new Set(alt)].join('; ')}.` : '') + (n > 1 ? ' Kolejność dni ustawiona tak, żeby te same partie miały przerwę.' : '')]);
  if (p.W) { const big = MM.filter((m) => MWT[m] >= 0.85 && !(p.lim || []).includes(m)), lo = Math.min(...big.map((m) => p.mv[m])), hi = Math.max(...big.map((m) => p.mv[m])); w.push(['Objętość', `Duże partie dostają od ${S1(lo)} do ${S1(hi)} serii w tygodniu (praca pośrednia liczy się za pół serii). ` + (a.lvl === 'start' ? 'Na początku mniej wystarcza, a stawy i ścięgna mają czas się przyzwyczaić.' : 'Dla budowy mięśni wytyczne ACSM z 2026 r. mówią o ok. 10 seriach na partię.')]); }
  w.push(['Poziom', a.lvl === 'start' ? 'Stabilne ćwiczenia bez trudnych technicznie ruchów. Najpierw technika, potem ciężar.' : a.lvl === 'mid' ? 'Mieszanka wolnych ciężarów i maszyn.' : 'Więcej serii i trudniejsze warianty.']);
  if (a.pain.length || a.pnow.length) w.push(['Wrażliwe miejsca', 'Usunięte ćwiczenia, które mocno obciążają: ' + a.pain.concat(a.pnow).filter((x, i, A) => A.indexOf(x) === i).map((x) => PAIN[x].toLowerCase()).join(', ') + '. Dotyczy to także zamienników i rozgrzewki.' + (Object.values(a.ag).some((x) => x.length) ? ' Odpadły też ruchy, które według Ciebie nasilają ból.' : '')]);
  const T = a.test || {}, tx = [T.oh === 0 && 'bez wyciskania prosto nad głowę', T.sq === 0 && 'przysiady w stabilnych wersjach zamiast ze sztangą', T.hin === 0 && 'bez martwego ciągu z podłogi', T.bal === 0 && 'mniej ćwiczeń na jednej nodze', T.pul === 0 && 'podciąganie tylko ze wspomaganiem', T.pus === 0 && 'łatwiejsze wersje pompek'].filter(Boolean); if (tx.length) w.push(['Testy ruchu', tx.join(', ').replace(/^./, (c) => c.toUpperCase()) + '.']);
  const cx = [a.cond.includes('htn') && 'bez pozycji głową w dół i długiego wstrzymywania', a.cond.includes('osteo') && 'bez zgięć tułowia, skrętów z ciężarem i skoków', a.cond.includes('joint') && 'więcej maszyn, bez skoków', a.cond.includes('asthma') && 'dłuższa, spokojna rozgrzewka i leki pod ręką', a.cond.includes('diab') && 'sprawdzaj cukier przed treningiem i miej przy sobie coś słodkiego', a.cond.includes('beta') && 'kieruj się oddechem i zapasem powtórzeń, nie tętnem'].filter(Boolean); if (cx.length) w.push(['Zdrowie', cx.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.']);
  if (a.posture.length) w.push(['Postawa', [a.posture.includes('lord') ? 'więcej pracy pośladków i brzucha oraz rozciąganie zginaczy bioder' : '', a.posture.includes('kyph') ? 'więcej pracy górnych pleców i tyłu barków oraz rozciąganie klatki' : ''].filter(Boolean).join('; ') + '.']);
  if (a.prioM.length || a.prio.length) w.push(['Priorytety', (a.prioM.length ? a.prioM.map((m) => MMN[m]) : a.prio.map((x) => PRN[x])).join(', ').replace(/^./, (c) => c.toUpperCase()) + ': więcej serii w tygodniu i wcześniej w treningu.']); if (a.less.length) w.push(['Mniej', a.less.map((x) => PRN[x]).join(', ').replace(/^./, (c) => c.toUpperCase()) + ': tylko tyle, żeby utrzymać równowagę.']);
  if (a.rec) w.push(['Regeneracja', a.rec === 2 ? 'Sen, stres, praca, wiek lub inny sport oznaczają wolniejszą regenerację, więc serii jest wyraźnie mniej.' : 'Objętość jest trochę niższa, bo regeneracja jest ograniczona. Gdy śpisz gorzej, zrób tylko serie obowiązkowe.']);
  if (a.gentle) w.push(['Ostrożny start', 'Bez małej liczby powtórzeń z dużym ciężarem, więcej maszyn i stabilnych pozycji.']); if (a.youth) w.push(['Wiek', 'Poniżej 18 lat: co najmniej 8–10 powtórzeń, bez rekordów na jedno powtórzenie. Trenuj pod okiem dorosłego lub trenera.']);
  if (n > (a.lvl === 'start' || a.gentle ? 4 : 6)) w.push(['Tempo na start', `Zaznaczono ${n} dni. Dni powyżej 4 są krótsze, żeby ciało zdążyło się zregenerować.`]);
  return w;
}
// wersja domowa (albo siłowniana) dowolnego treningu: te same partie, inny sprzęt
function twinSes(sid, a, toHome) {
  fillAns(a);
  const src = P.ses[sid]; if (!src) return null; const slots = {}, st = { all: new Set(), def: new Set(), ses: new Set(), miss: [] }, kit = toHome ? new Set(a.kit) : GYMKIT, roles = [];
  for (const sl of src.main.flat()) { const e = P.ex[P.slots[sl].o[0][0]]; let r = P.slots[sl].role || (e.m && ROLE[e.m.pat] ? e.m.pat : null); if (!r || roles.includes(r)) { const alt = r && ROLE[r].f.find((x) => ROLE[x] && !roles.includes(x)); r = alt || null; } if (r) roles.push(r); }
  const S0 = buildSes(sid, roles, { t: src.title, tone: src.tone }, a, st, kit, toHome, slots); trimSes(S0, slots, a.min || 60); S0.note = toHome ? 'Te same partie co na siłowni, ze sprzętem, który masz w domu. Bez większych ciężarów rób serie bliżej zmęczenia i wolniej opuszczaj.' : 'Te same partie co w domu, na sprzęcie z siłowni.'; return { ses: S0, slots };
}

// ===== algorytm planu 2: cele tygodniowe na mięsień, wybór podziału, układ dni, dobór serii i kontrola (test: qa/algo_qa.js) =====
// Założenia liczbowe: ACSM 2026 (co najmniej 2 razy w tygodniu, ok. 10 serii na partię dla masy, ciężko i mało serii dla siły), Pelland i in. (serie pośrednie liczone jako 0,5,
// malejące korzyści), Remmert i in. (ok. 11 serii na partię w jednym treningu to górna granica opłacalności), Singer i in. (przerwy co najmniej 60 s), WHO 2020, NSCA dla młodzieży.
const MM = ['chest', 'delt_f', 'delt_s', 'delt_r', 'lats', 'traps', 'biceps', 'triceps', 'abs', 'obliq', 'quads', 'hams', 'glutes', 'calves'];
const MMN = { chest: 'klatka', delt_f: 'przód barków', delt_s: 'bok barków', delt_r: 'tył barków', lats: 'najszerszy grzbietu', traps: 'górne plecy', biceps: 'biceps', triceps: 'triceps', abs: 'brzuch', obliq: 'skośne brzucha', quads: 'przód uda', hams: 'tył uda', glutes: 'pośladki', calves: 'łydki' };
const MR = { chest: ['ipress', 'fly', 'hpress'], delt_f: ['vpress', 'ipress'], delt_s: ['side', 'vpress'], delt_r: ['rear', 'hpull'], lats: ['vpull', 'hpull'], traps: ['hpull', 'trap', 'rear'], biceps: ['bi', 'vpull'], triceps: ['tri', 'hpress'], abs: ['cflex', 'cext'], obliq: ['crot'], quads: ['squat', 'kext', 'lunge'], hams: ['kflex', 'hinge'], glutes: ['glute', 'hinge', 'abd'], calves: ['calf'] };
const MGR = { chest: 'chest', delt_f: 'shoulder', delt_s: 'shoulder', delt_r: 'shoulder', lats: 'back', traps: 'back', biceps: 'arms', triceps: 'arms', abs: 'abs', obliq: 'abs', quads: 'legs', hams: 'legs', calves: 'legs', glutes: 'glutes' };
const MBIG = ['chest', 'lats', 'traps', 'quads', 'hams', 'glutes'];
// waga mięśnia w celu tygodniowym: małe partie dostają dużo pracy pośrednio, więc nie potrzebują pełnej puli
const MWT = { chest: 1, delt_f: 0.6, delt_s: 0.8, delt_r: 0.7, lats: 1, traps: 0.9, biceps: 0.75, triceps: 0.75, abs: 0.6, obliq: 0.4, quads: 1, hams: 0.85, glutes: 0.9, calves: 0.5 };
const COND = { htn: 'Leczone nadciśnienie', diab: 'Cukrzyca lub stan przedcukrzycowy', asthma: 'Astma', joint: 'Choroba zwyrodnieniowa lub zapalna stawów', osteo: 'Osteoporoza lub osteopenia', beta: 'Leki zwalniające tętno (np. beta-blokery)' };
// co nasila ból -> wykluczone wzorce (p), słowa w nazwie (r)
const AGG = {
  knee: { deep: ['Głęboki przysiad', { p: ['squat', 'lunge'], x: /skrzyn|do ławki|ścian/i }], ext: ['Prostowanie nogi', { p: ['kext'] }], stair: ['Schody i wykroki', { p: ['lunge'] }], kneel: ['Klękanie', { r: /klęk|na kolanach/i }] },
  back: { bend: ['Schylanie się', { p: ['hinge', 'cflex'], r: /w opadzie|skłon/i }], ext: ['Odginanie w tył', { p: ['low'], r: /nad głow.*stoj|superman/i }], twist: ['Skręty', { p: ['crot'], r: /skręt|rotac/i }], lift: ['Dźwiganie', { c: 'back' }] },
  shoulder: { over: ['Ręce nad głową', { p: ['vpress', 'vpull'], r: /nad głow|zza głowy|pullover/i }], push: ['Wyciskanie', { p: ['hpress', 'ipress', 'fly'] }], side: ['Unoszenie w bok', { p: ['side'] }] },
  elbow: { flex: ['Zginanie', { p: ['bi'] }], ext: ['Prostowanie', { p: ['tri'] }], grip: ['Mocny chwyt', { r: /martwy|podciąg|spacer farmera|zwis/i }] },
  hip: { deep: ['Głębokie zginanie', { p: ['squat', 'lunge'] }], side: ['Ruch w bok', { p: ['abd'] }] }, neck: { over: ['Ręce nad głową', { p: ['vpress', 'trap'] }], curl: ['Unoszenie głowy', { p: ['cflex'] }] },
  wrist: { sup: ['Podpór na dłoniach', { r: /pompk|podpor|niedźwied|deska z dłońmi|psie/i }] }, ankle: { calf: ['Wspięcia na palce', { p: ['calf'] }], jump: ['Skoki i bieg', { c: 'imp' }] }
};
const TESTQ = { oh: ['Ręce nad głową', 'Stań plecami do ściany i unieś proste ręce. Dotkniesz kciukami ściany bez odrywania lędźwi?'], sq: ['Głęboki przysiad', 'Zejdziesz nisko z piętami na ziemi i bez upadania w tył?'], hin: ['Skłon', 'Z lekko ugiętymi kolanami sięgniesz dłońmi za połowę goleni, z prostymi plecami?'], bal: ['Równowaga', 'Ustoisz 20 sekund na każdej nodze?'] };
const uniq = (a) => [...new Set(a)];
// wyniki testów i choroby: dodatkowe twarde zakazy; bez odpowiedzi nic się nie zmienia
function exBlock(e, a, id) {
  for (const loc in a.ag || {}) for (const k of a.ag[loc]) { const g = AGG[loc] && AGG[loc][k]; if (!g) continue; const r = g[1]; if (r.p && r.p.includes(e.m.pat) && !(r.x && r.x.test(e.n)) || r.c && e.m.c.includes(r.c) || r.r && r.r.test(e.n)) return 'ból: ' + loc; }
  const c = a.cond || [], T = a.test || {};
  if (c.includes('osteo') && (e.m.pat === 'cflex' || e.m.c.includes('imp') || /brzuszk|spięci|scyzoryk|rowerek \(|przysiad ze skrętem/i.test(e.n) || /skręt|rotac/i.test(e.n) && e.t !== 'bw' && e.m.pat === 'crot')) return 'osteoporoza';
  if (c.includes('htn') && e.m.c.includes('inv')) return 'nadciśnienie'; if (c.includes('joint') && e.m.c.includes('imp')) return 'stawy';
  if (T.oh === 0 && /wycisk\S* .*nad głow|nad głow\S* .*wycisk|rwanie|podrzut/i.test(e.n) && !/skos|landmine/i.test(id + e.n)) return 'zakres barków'; if (T.oh === 0 && e.m.pat === 'vpress' && !/landmine|skos|uniesienie talerza/i.test(id + e.n)) return 'zakres barków'; if (T.oh === 0 && e.m.pat === 'tri' && /nad głow|zza głowy/i.test(e.n)) return 'zakres barków';
  if (T.sq === 0 && /^(squat_bb|front_squat|deep_squat_hold|x_sq_.*_(bb|fb))$/.test(id)) return 'zakres przysiadu'; if (T.hin === 0 && /martwy ciąg z podłogi|^Martwy ciąg( sumo)?$/i.test(e.n)) return 'zakres skłonu';
  if (T.bal === 0 && e.m.lv >= 2 && /jednej nodze|bułgar/i.test(e.n)) return 'równowaga';
  return '';
}
function exTaste(e, a, id) { // miękkie preferencje
  let s = 0; const T = a.test || {}, q = a.eqL || [];
  if (q.length) { const m = { bb: /sztang|gryf/i, db: /hant/i, cab: /wyciąg|bram/i, mach: /maszyn|suwnic|smith|hack/i, kb: /kettle/i, bw: /bez sprzętu|drążek|poręcze|^mata$/i }; if (q.some((k) => m[k] && m[k].test(e.eq))) s += 3; }
  if (T.bal === 0 && /jednej nodze|jednonóż|bułgar|wykrok/i.test(e.n)) s -= 4; if (T.sq === 0 && e.m.pat === 'squat' && /suwnic|do ławki|skrzyni|piętami na/i.test(e.n)) s += 3; if (T.pul === 0 && /^podciąg|chinup|pullup/i.test(e.n + id) && !/wspomag|gum|assist|band/i.test(e.n + id)) s -= 9; if (T.pus === 0 && /pompk/i.test(e.n) && e.m.lv >= 1 && !/kolan|podwyższ|ścian|ławce/i.test(e.n)) s -= 6;
  if ((a.cond || []).includes('joint') && /maszyn|wyciąg|suwnic/i.test(e.eq)) s += 1.5; return s;
}
// ---------- 1. cel tygodniowy (serie, praca pośrednia liczona jako 0,5) ----------
function weekTarget(a) {
  const base = { start: 8, mid: 12, pro: 15 }[a.lvl], g = { masa: 1, sila: 0.8, redukcja: 0.85, zdrowie: 0.7, kondycja: 0.7 }[a.goal] || 0.9;
  const rec = 1 - 0.12 * a.rec, age = a.senior ? 0.85 : a.youth ? 0.8 : 1, ease = a.back2 ? 0.8 : 1, sp = 1 - Math.min(0.2, (a.sportD || 0) * 0.05), T = {}, pr = a.prioM && a.prioM.length ? a.prioM : a.prio.flatMap((p) => MM.filter((m) => MGR[m] === p)), le = a.less.flatMap((p) => MM.filter((m) => MGR[m] === p || p === 'legs' && MGR[m] === 'legs'));
  for (const m of MM) { let x = base * g * rec * age * ease * (['quads', 'hams', 'glutes', 'calves'].includes(m) ? sp : 1) * MWT[m]; if (pr.includes(m)) x = Math.max(x * 1.35, Math.min(10, x * 1.8)) * (a.gentle ? 0.9 : 1); else if (le.includes(m)) x *= 0.55; T[m] = Math.round(clamp(x, 2, 20) * 2) / 2; }
  return T;
}
// ile z idealnego celu mieści się w podanym czasie: reszta partii schodzi równo, priorytety na końcu
function fitTarget(W, a, RV) {
  const over = a.min <= 30 ? 9 : a.senior ? 17 : 14, per = (k) => (k === 'main' ? 0.8 : 0.65) + restGen(k === 'main' ? 'squat' : 'bi', a) / 60 * 0.8, mps = (per('main') + per('acc')) / 2 + 1.5 / (a.lvl === 'start' || a.rec === 2 ? 2 : 3), pairK = (a.pace === 'fast' || a.min <= 45) && !a.gentle ? 0.86 : 1, maxD = a.lvl === 'start' || a.senior || a.gentle ? 4 : 6;
  const sets = a.days.reduce((s, d, i) => s + Math.min(a.gentle ? 18 : 25, Math.max(9, (i >= maxD ? Math.min(a.min, 35) : a.min) - over) / (mps * pairK)), 0), lim = [], T = Object.assign({}, W), kinds = uniq(a.days.map((d) => a.homeDays.includes(d)));
  for (const m of MM) { let b = 0; for (const h of kinds) for (const r in ROLE) { const v = RV(r, h); if (v) b = Math.max(b, v[m]); } if (b < 1) { lim.push(m); T[m] = b ? T[m] * 0.45 : 0; } }
  const pr = a.prioM.length ? a.prioM : a.prio.flatMap((p) => MM.filter((m) => MGR[m] === p)), S = (k) => MM.reduce((s, m) => s + T[m] * (pr.includes(m) ? Math.min(1, k * 1.35) : k), 0), cap = sets * 1.7; let k = 1; while (k > 0.3 && S(k) > cap) k -= 0.02;
  for (const m of MM) T[m] = Math.round(T[m] * (pr.includes(m) ? Math.min(1, k * 1.35) : k) * 10) / 10; return { W: T, fit: +k.toFixed(2), lim };
}
const volOne = (V, id, n, k) => { const e = P.ex[id]; for (const m of e.p) if (m in V) V[m] += n * (k || 1); for (const m of e.s) if (m in V) V[m] += n * 0.5 * (k || 1); return V; };
const zeroV = () => Object.fromEntries(MM.map((m) => [m, 0]));
const sesVol = (S0, slots) => S0.main.flat().reduce((V, sl) => volOne(V, slots[sl].o[0][0], slots[sl].o[0][1]), zeroV());
function planMV(p) { const V = zeroV(); for (const k in p.ses) { const v = sesVol(p.ses[k], p.slots); for (const m of MM) V[m] += v[m]; } return V; }
const lossV = (V, T, pr) => { let s = 0; for (const m of MM) { if (!T[m]) continue; const x = (V[m] - T[m]) / T[m]; s += (x < 0 ? 1.7 * x * x : x > 0.25 ? 0.8 * (x - 0.25) ** 2 : 0) * (0.5 + MWT[m]) * (pr && pr.includes(m) ? 1.8 : 1); } return s; };
// ---------- 2. podziały tygodnia ----------
const SPL2 = { 1: [['FA']], 2: [['FA', 'FB'], ['FA', 'FC']], 3: [['FA', 'FB', 'FC'], ['U1', 'L1', 'FB'], ['P1', 'Q1', 'L1']], 4: [['U1', 'L1', 'U2', 'L2'], ['FA', 'FB', 'FC', 'FB'], ['U1', 'L1', 'FA', 'FB']], 5: [['U1', 'L1', 'P2', 'Q1', 'L2'], ['U1', 'L1', 'U2', 'L2', 'FA'], ['P1', 'Q1', 'L1', 'U2', 'L2']], 6: [['P1', 'Q1', 'L1', 'P2', 'Q2', 'L2'], ['U1', 'L1', 'U2', 'L2', 'U1', 'L1']] };
const SPN = { F: 'całe ciało', U: 'góra i dół', P: 'pchanie, ciągnięcie i nogi' };
const spName = (T) => { const f = T.filter((x) => x[0] === 'F').length, p = T.filter((x) => /^[PQ]/.test(x)).length; return f === T.length ? SPN.F : p === 0 && !f ? SPN.U : p ? (T.some((x) => x[0] === 'U') ? 'góra, dół i osobne dni pchania i ciągnięcia' : SPN.P) : 'góra, dół i całe ciało'; };
function perms(A) { if (A.length < 2) return [A]; const out = [], seen = new Set(); A.forEach((x, i) => { if (seen.has(x)) return; seen.add(x); perms(A.filter((_, j) => j !== i)).forEach((r) => out.push([x].concat(r))); }); return out; }
const gapDays = (d1, d2) => ((d2 - d1 + 7) % 7) || 7;
function clash(vols, days) { // te same duże partie w dwa kolejne dni (także niedziela i poniedziałek)
  let s = 0; const n = days.length; if (n < 2) return 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (gapDays(days[i], days[j]) !== 1) continue; for (const m of MBIG) if (vols[i][m] >= 3 && vols[j][m] >= 3) s += Math.min(vols[i][m], vols[j][m]) / 4; } return s;
}
function freqOf(vols) { const f = {}; for (const m of MM) f[m] = vols.filter((v) => v[m] >= 2).length; return f; }
// ---------- 3. role w treningach: przeszukiwanie lokalne na wektorach obciążenia ----------
function roleVec(a, kits) { const C = {}; return (r, home) => { const k = r + (home ? 'h' : ''); if (!(k in C)) { const L = rolePool(r, a, kits[home ? 1 : 0], home), x = L.length >= NOPT ? L[0] : null; C[k] = x ? volOne(zeroV(), x[1], 1) : null; } return C[k]; }; }
const roleSets = (r, a, i) => { const R = ROLE[r]; let n = a.lvl === 'start' ? (R.k === 'main' && i < 2 ? 3 : 2) : R.k === 'main' ? (a.lvl === 'pro' ? 4 : 3) : 3; if (a.rec === 2) n = Math.max(2, n - 1); return n; };
const roleMin = (r, a, i) => { const n = roleSets(r, a, i), k = ROLE[r].k; return n * (k === 'main' ? 0.75 : 0.65) + (n - 1) * restGen(r, a) / 60 + 0.75 + (k === 'main' && i < 2 ? 1.6 : 0); };
function planRoles(T, days, a, RV, W, pr, adj) {
  const n = T.length, over = a.min <= 30 ? 9 : a.senior ? 17 : 14, maxD = a.lvl === 'start' || a.senior || a.gentle ? 4 : 6, cap = T.map((_, i) => Math.max(8, (i >= maxD ? Math.min(a.min, 35) : a.min) + 2 - over - (adj ? adj[i] : 0))), homeAt = (i) => a.homeDays.includes(days[i]), L = T.map((t, i) => { let R = TPLS[t].r.filter((r) => RV(r, homeAt(i))); return R; });
  const pairK = (a.pace === 'fast' || a.min <= 45) && !a.gentle ? 0.86 : 1, minOf = (R) => R.reduce((s, r, i) => s + roleMin(r, a, i), 0) * pairK, isL = (t) => t[0] === 'L', okRole = (r, t) => (t[0] === 'F' ? true : t[0] === 'P' ? ['hpress', 'ipress', 'vpress', 'fly', 'side', 'tri', 'cext', 'cflex', 'crot'].includes(r) : t[0] === 'Q' ? ['hpull', 'vpull', 'rear', 'bi', 'trap', 'low', 'cext', 'cflex', 'crot'].includes(r) : isL(t) ? ['legs', 'abs'].includes(ROLE[r].g) || r === 'low' : ROLE[r].g !== 'legs');
  const memo = new Map(), sesM = (R, i) => { const k = (homeAt(i) ? 'h' : 'g') + R.join(); let x = memo.get(k); if (!x) memo.set(k, (x = { v: volR(R, i), m: minOf(R), main: R.filter((r) => ROLE[r].k === 'main').length, core: R.filter((r) => ROLE[r].k === 'core').length })); return x; };
  const vecC = {}, vec = (r, h) => vecC[r + h] || (vecC[r + h] = MM.map((m) => RV(r, h)[m])), NM = MM.length, WA = MM.map((m) => W[m]), KA = MM.map((m) => (0.5 + MWT[m]) * (pr && pr.includes(m) ? 1.8 : 1)), BIG = MBIG.map((m) => [MM.indexOf(m), 0.75 * (a.less.includes(MGR[m]) ? 0.2 : 1)]), consec = days.map((d, i) => n > 1 && gapDays(d, days[(i + 1) % n]) === 1);
  const volR = (R, i) => { const V = new Float64Array(NM), h = homeAt(i); R.forEach((r, j) => { const v = vec(r, h), k = roleSets(r, a, j); for (let q = 0; q < NM; q++) V[q] += v[q] * k; }); return V; };
  const cost = () => { const SM = L.map(sesM), vols = SM.map((x) => x.v); let s = 0; for (let q = 0; q < NM; q++) { let t = 0; for (const v of vols) { t += v[q]; if (v[q] > 10) s += (v[q] - 10) * 0.15; } if (!WA[q]) continue; const x = (t - WA[q]) / WA[q]; s += (x < 0 ? 1.7 * x * x : x > 0.25 ? 0.8 * (x - 0.25) ** 2 : 0) * KA[q]; }
    if (n > 1) for (const [q, w] of BIG) { let f = 0; for (const v of vols) if (v[q] >= 2) f++; if (f < 2) s += w; }
    const FL = L.flat(), nIn = (q) => { let c = 0; for (const r of FL) if (q.includes(r)) c++; return c; }; L.forEach((R, i) => { const o = SM[i].m - cap[i]; if (o > 0) s += o * 0.09; if (R.length < 4 && a.min > 35) s += 0.5; if (SM[i].main < 2) s += 0.6; const c = SM[i].core; if (c > 2) s += 1; if (!R.length) s += 9; });
    const push = nIn(['hpress', 'ipress', 'vpress', 'fly']), pull = nIn(['hpull', 'vpull', 'rear']); if (push > pull) s += (push - pull) * 0.35; if (a.posture.includes('kyph') && !FL.includes('rear')) s += 0.8; if (!SM.some((x) => x.core)) s += 1; if (a.posture.includes('lord') && !FL.includes('cext')) s += 0.5;
    const has = nIn, may = (q) => q.some((r) => RV(r, homeAt(0))); for (const q of [['squat', 'lunge'], ['hinge'], ['hpress', 'ipress'], ['hpull', 'vpull']]) if (!has(q) && may(q)) s += 0.7;
    L.forEach((R, i) => { if (isL(T[i]) && !R.some((r) => ['squat', 'lunge', 'hinge'].includes(r))) s += 1.2; }); if (a.goal === 'sila') { const w = [['squat'], ['hinge'], ['hpress'], ['vpress'], ['hpull', 'vpull']]; for (const q of w) if (may(q)) s += Math.max(0, (n >= 4 ? 2 : 1) - has(q)) * 0.5; } for (let i = 0; i < n; i++) if (consec[i]) { const A = vols[i], B = vols[(i + 1) % n]; for (const [q] of BIG) if (A[q] >= 3 && B[q] >= 3) s += Math.min(A[q], B[q]) * 0.03; } return s; };
  const RL = Object.keys(ROLE), mayC = {}; let best = cost();
  for (let it = 0; it < 40; it++) { let mv = null, mb = best - 1e-4;
    for (let i = 0; i < n; i++) { const R = L[i], cand = RL.filter((r) => !R.includes(r) && okRole(r, T[i]) && RV(r, homeAt(i)));
      for (let j = 0; j <= R.length; j++) { const keep = R.slice(); if (j < R.length) { L[i] = keep.filter((_, q) => q !== j); if (L[i].length >= 3) { const c = cost(); if (c < mb) { mb = c; mv = [i, L[i]]; } } }
        for (const r of cand) { if (j < R.length && ROLE[R[j]].k === 'main' && ROLE[r].k !== 'main' && j < 2) continue; const N = keep.slice(); if (j < R.length) N[j] = r; else N.push(r); if (N.length > 9) continue; L[i] = N; const c = cost(); if (c < mb) { mb = c; mv = [i, N]; } } L[i] = keep; } }
    if (!mv) break; L[mv[0]] = mv[1]; best = mb; }
  // kolejność: priorytety i duże ćwiczenia na początku, brzuch na końcu (chyba że jest priorytetem)
  const pri = (r) => (pr.some((m) => MR[m].includes(r)) ? -1.5 : 0), ORD = { main: 0, acc: 2, core: 3 }; L.forEach((R, i) => { const base = TPLS[T[i]].r; L[i] = R.map((r) => [ORD[ROLE[r].k] + pri(r) + (base.indexOf(r) < 0 ? 9 : base.indexOf(r)) * 0.05 + (r === 'low' ? 0.9 : 0), r]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); });
  return { L, cost: best };
}
// ---------- 4. dostrajanie liczby serii na gotowym planie ----------
function tuneSets(ses, slots, a, W, pr, lims) {
  const keys = Object.keys(ses), hiN = a.lvl === 'pro' ? 5 : 4, loN = 2, all = keys.flatMap((k) => ses[k].main.flat().map((sl) => [k, sl]));
  const cost = () => { const V = zeroV(); let s = 0; for (const k of keys) { const v = sesVol(ses[k], slots); for (const m of MM) { V[m] += v[m]; if (v[m] > 10) s += (v[m] - 10) * 0.2; } const o = mainMin(ses[k], slots) - lims[k]; if (o > 0) s += o * 0.25; const tot = ses[k].main.flat().reduce((q, sl) => q + slots[sl].o[0][1], 0); if (tot > (a.gentle ? 18 : 26)) s += (tot - (a.gentle ? 18 : 26)) * 0.3; } return s + lossV(V, W, pr); };
  const set = (sl, d) => slots[sl].o.forEach((o) => { o[1] = o[1] + d; }); let best = cost();
  for (let it = 0; it < 60; it++) { let mv = null, mb = best - 1e-4; for (const [k, sl] of all) for (const d of [1, -1]) { const n = slots[sl].o[0][1] + d; if (n < loN || n > (a.gentle || a.youth || a.lvl === 'start' ? 3 : hiN)) continue; set(sl, d); const c = cost(); set(sl, -d); if (c < mb) { mb = c; mv = [sl, d]; } } if (!mv) break; set(mv[0], mv[1]); best = mb; }
  return best;
}
// ---------- 5. kontrola gotowego planu: liczona od nowa z samego wyniku ----------
function auditPlan(p) {
  const a = p.ans, out = [], ok = (hard, n, c, d) => out.push({ n, ok: !!c, hard: hard ? 1 : 0, d: c ? '' : d || '' }), ks = Object.keys(p.ses), hk = new Set(a.kit), all = [], mains = [];
  for (const k of ks) for (const b of ['warm', 'pre', 'main', 'post']) for (const sl of (p.ses[k][b] || []).flat()) { const s = p.slots[sl]; s.o.forEach((o, i) => { all.push([k, b, sl, o, i]); if (b === 'main' && !i) mains.push([k, sl, o]); }); }
  const E = (o) => P.ex[o[0]], bad = (f) => all.filter(f), nm = (L) => L.slice(0, 2).map((x) => E(x[3]).n).join(', ');
  let L = bad(([k, , , o]) => !kitOk(E(o), p.ses[k].kind === 'home' ? hk : GYMKIT)); ok(1, 'Masz sprzęt do każdego ćwiczenia i zamiennika', !L.length, nm(L));
  L = bad(([, , , o]) => a.pain.concat(a.pnow).some((x) => E(o).m.c.includes(x))); ok(1, 'Nic nie obciąża mocno wrażliwych miejsc', !L.length, nm(L));
  L = bad(([, , , o]) => exBlock(E(o), a, o[0])); ok(1, 'Zgodność z testami ruchu, bólem i chorobami', !L.length, nm(L));
  L = bad(([, , , o]) => E(o).m.lv === 3 && (a.lvl !== 'pro' || a.gentle) || E(o).m.lv === 2 && (a.lvl === 'start' || a.gentle)); ok(1, 'Trudność dopasowana do doświadczenia', !L.length, nm(L));
  L = bad(([, , , o]) => a.ban.includes(o[0])); ok(1, 'Bez ćwiczeń, które odrzucasz', !L.length, nm(L));
  L = bad(([, b, , o]) => b === 'main' && E(o).t === 'kg' && (a.youth || a.gentle || a.lvl === 'start') && parseRx(o[2]).lo < 8); ok(1, 'Bezpieczny zakres powtórzeń', !L.length, nm(L));
  L = bad(([, b, , o]) => { const r = parseRx(o[2]); return !(o[1] >= 1 && o[1] <= 5) || (r.time ? r.sec < 10 || b === 'main' && (a.cond || []).includes('htn') && r.sec > 45 : !(r.lo >= 3 && r.hi >= r.lo && r.hi <= 30)); }); ok(1, 'Poprawne serie, powtórzenia i czasy', !L.length, nm(L));
  const slo = ks.flatMap((k) => ['warm', 'pre', 'main', 'post'].flatMap((b) => p.ses[k][b].flat())); ok(1, 'W każdym miejscu 7 różnych opcji', slo.every((sl) => p.slots[sl].o.length === NOPT && new Set(p.slots[sl].o.map((o) => o[0])).size === NOPT), '');
  ok(1, 'Żadne ćwiczenie nie powtarza się w jednym treningu', ks.every((k) => { const ids = ['warm', 'pre', 'main', 'post'].flatMap((b) => p.ses[k][b].flat().map((sl) => p.slots[sl].o[0][0])); return new Set(ids).size === ids.length; }), '');
  ok(1, 'Rozgrzewka przed i rozciąganie po każdym treningu', ks.every((k) => p.ses[k].warm.length && p.ses[k].post.length), '');
  const tr = Object.keys(p.tpl).filter((d) => p.ses[p.tpl[d]]); ok(1, 'Co najmniej jeden dzień bez siłowni', tr.length <= 6 && tr.length === a.days.length, '');
  const tm = ks.map((k) => [k, mainMin(p.ses[k], p.slots)]), lt = tm.filter(([, m]) => m > a.min + 6); ok(0, `Każdy trening mieści się w ${a.min} min`, !lt.length, lt.map(([k, m]) => `${k}: ok. ${Math.round(m)} min`).join(', '));
  const vols = ks.map((k) => sesVol(p.ses[k], p.slots)), V = planMV(p), W = p.W || weekTarget(a), f = freqOf(vols), lim = p.lim || [];
  const lo = MM.filter((m) => !lim.includes(m) && V[m] < W[m] * 0.6), hi = MM.filter((m) => V[m] > Math.max(22, W[m] * 2)); ok(0, 'Każdy mięsień dostaje dość pracy w tygodniu', !lo.length, lo.map((m) => MMN[m]).join(', ')); ok(0, 'Żaden mięsień nie jest przeciążony', !hi.length, hi.map((m) => MMN[m]).join(', '));
  const lf = ks.length > 1 ? MBIG.filter((m) => f[m] < 2 && !lim.includes(m) && !a.less.includes(MGR[m])) : []; ok(0, 'Duże partie co najmniej 2 razy w tygodniu', ks.length > 1 && !lf.length, ks.length < 2 ? 'przy jednym treningu to niemożliwe' : lf.map((m) => MMN[m]).join(', '));
  const ss = vols.flatMap((v, i) => MM.filter((m) => v[m] > 11.5).map((m) => ks[i] + ': ' + MMN[m])); ok(0, 'Najwyżej ok. 11 serii na partię w jednym treningu', !ss.length, ss.join(', '));
  const days = tr.map(Number).sort((x, y) => (x + 6) % 7 - (y + 6) % 7), cl = clash(days.map((d) => vols[ks.indexOf(p.tpl[d])]), days); ok(0, 'Partie mają czas na regenerację między dniami', cl < 4.5, 'kilka treningów dzień po dniu obciąża te same partie');
  const sum = (R) => mains.filter(([, sl]) => R.includes(p.slots[sl].role)).reduce((s, x) => s + x[2][1], 0), ph = sum(['hpress', 'ipress', 'vpress', 'fly']), pu = sum(['hpull', 'vpull', 'rear']); ok(0, 'Równowaga pchania i ciągnięcia', pu >= ph * 0.8, `${ph} serii pchania i ${pu} ciągnięcia`);
  const pm = (a.prioM || []).filter((m) => !lim.includes(m) && V[m] < W[m] * 0.75); if ((a.prioM || []).length) ok(0, 'Priorytety mają pełną objętość', !pm.length, pm.map((m) => MMN[m]).join(', '));
  return out;
}
// ---------- 6. całość ----------
function makePlan(ans) {
  const a = normAns(ans), n = a.days.length, hk = new Set(a.kit), W0 = weekTarget(a), pr = a.prioM.length ? a.prioM : a.prio.flatMap((p) => MM.filter((m) => MGR[m] === p)); rolePool.memo = {};
  try {
    const RV = roleVec(a, [GYMKIT, hk]), C = [], F = fitTarget(W0, a, RV), W = F.W;
    for (const T0 of SPL2[Math.min(n, 6)]) { if (/^[PQ]/.test(T0[0]) && a.lvl === 'start' && n < 5) continue;
      const quick = T0.map((t, i) => { const V = zeroV(); TPLS[t].r.slice(0, 6).forEach((r, j) => { const v = RV(r, a.homeDays.includes(a.days[i])); if (v) for (const m of MM) V[m] += v[m] * roleSets(r, a, j); }); return V; }), by = {}; T0.forEach((t, i) => { by[t] = quick[i]; });
      let bp = null, bc = 1e9; for (const p of perms(T0)) { const c = clash(p.map((t) => by[t]), a.days) + (p[0] === T0[0] ? 0 : 0.05); if (c < bc) { bc = c; bp = p; } }
      const r = planRoles(bp, a.days, a, RV, W, pr); C.push(Object.assign(r, { T: bp, score: r.cost + (a.lvl === 'start' && T0[0][0] !== 'F' && n <= 3 ? 0.25 : 0) })); }
    C.sort((x, y) => x.score - y.score); let win = null;
    for (const c of C) { let p = buildPlan(a, c, W, pr, F), adj = a.days.map(() => 0), cc = c; for (let k = 0; k < 3 && p.cut.some((x) => x > 3 || x < -6); k++) { adj = adj.map((x, i) => clamp(x + (p.cut[i] > 3 || p.cut[i] < -6 ? p.cut[i] - 1 : 0), -15, a.min * 0.6)); const c2 = Object.assign(planRoles(c.T, a.days, a, RV, W, pr, adj), { T: c.T }), p2 = buildPlan(a, c2, W, pr, F); if (p2.loss < p.loss) p = p2; else p.cut = p2.cut; if (p !== p2 && k) break; } delete p.cut; const bad = p.audit.filter((x) => !x.ok), sc = bad.filter((x) => x.hard).length * 100 + bad.filter((x) => !x.hard).length * 0.6 + p.loss + (n > 1 ? MBIG.filter((m) => !F.lim.includes(m) && !a.less.includes(MGR[m]) && freqOf(Object.values(p.ses).map((x) => sesVol(x, p.slots)))[m] < 2).length * 0.45 : 0); if (!win || sc < win.sc) win = { p, sc, c }; if (!bad.length) break; }
    const p = win.p; p.fit = F.fit; p.lim = F.lim; p.split = spName(win.c.T); p.tried = C.map((c) => [spName(c.T), +c.score.toFixed(2)]); p.why = whyFor(a, p); return p;
  } finally { rolePool.memo = null; }
}
function buildPlan(a, c, W, pr, F) {
  const n = a.days.length, slots = {}, ses = {}, tpl = {}, st = { all: new Set(), def: new Set(), ses: new Set(), miss: [], hold: new Set() }, hk = new Set(a.kit), maxD = a.lvl === 'start' || a.senior || a.gentle ? 4 : 6, lims = {}, cut = [];
  a.days.forEach((d, i) => { const home = a.homeDays.includes(d), kit = home ? hk : GYMKIT; for (const r of c.L[i].slice(0, 3)) { const f = rolePool(r, a, kit, home).find((x) => !st.hold.has(x[1])); if (f && ROLE[r].k === 'main') st.hold.add(f[1]); } });
  a.days.forEach((d, i) => { const key = LETS[i], tp = TPLS[c.T[i]], home = a.homeDays.includes(d), lim = i >= maxD ? Math.min(a.min, 35) : a.min; lims[key] = lim;
    const S0 = buildSes(key, c.L[i], tp, a, st, home ? hk : GYMKIT, home, slots); cut.push(Math.round(mainMin(S0, slots) - lim)); trimSes(S0, slots, lim); if (S0.main.flat().length < 3) st.miss.push(key + ':za mało'); S0.groups = [...new Set(S0.main.flat().map((sl) => ROLE[slots[sl].role].g))]; S0.title = titleOf(S0, slots, tp.t); ses[key] = S0; tpl[d] = key; });
  const loss = tuneSets(ses, slots, a, W, pr, lims); for (const k in ses) { trimSes(ses[k], slots, lims[k]); ses[k].note = noteFor(ses[k], slots, a, ses[k].kind === 'home'); }
  const rest = [1, 2, 3, 4, 5, 6, 0].filter((d) => !(d in tpl)); let pool = a.swim ? Math.min(a.swim, rest.length) : 0, mob = a.posture.length || a.pain.length || a.pnow.length || a.job === 'sit' ? 1 : 0;
  rest.forEach((d) => { if (pool > 0) { tpl[d] = 'pool'; pool--; } else if (mob > 0) { tpl[d] = 'mob'; mob--; } else tpl[d] = 'off'; });
  const p = { type: 'gen', v: 2, made: TODAY, ans: a, ses, slots, tpl, miss: st.miss, W, fit: F.fit, lim: F.lim, loss: +loss.toFixed(3), days: n }; p.vol = planVol(p); p.mv = planMV(p); p.audit = auditPlan(p); p.cut = cut; return p;
}
function titleOf(S0, slots, t0) { const g = {}; S0.main.flat().forEach((sl) => { const r = ROLE[slots[sl].role]; g[r.g] = (g[r.g] || 0) + slots[sl].o[0][1]; }); const L = Object.entries(g).sort((x, y) => y[1] - x[1]).map((x) => x[0]), pre = t0.split(':')[0]; if (!L.length) return t0; const nm = { back: 'plecy', chest: 'klatka', shoulder: 'barki', arms: 'ręce', abs: 'brzuch', legs: 'nogi' }; if (pre === 'Dół') { const h = S0.main.flat().slice(0, 1).map((sl) => slots[sl].role)[0]; return 'Dół: ' + (['hinge', 'glute', 'kflex'].includes(h) ? 'tył uda i pośladki' : 'przód uda i brzuch'); } return pre + ': ' + L.slice(0, 2).map((x) => nm[x]).join(' i '); }

// ===== prognoza sylwetki i celu: szacunek z przedziałem, tylko dla dorosłych (test: qa/goal_qa.js) =====
// Źródła założeń: Benito i in. 2020 (przeciętnie ok. 1,5 kg mięśni w badaniach u mężczyzn), spadek masy 0,5–1% tygodniowo i białko ok. 1,6–2 g/kg (Refalo, Iraki i in.).
const BF_FLOOR = { m: 10, f: 18 };
function bfOf(d) { if (window.E3 && E3.AV && E3.AV.bodyFat) return E3.AV.bodyFat(d).bf; const f = d.sex === 'f', bmi = d.w / (d.h / 100) ** 2; return clamp(d.bf > 2 ? d.bf : 1.2 * bmi + 0.23 * (d.age || 25) - (f ? 0 : 10.8) - 5.4, f ? 10 : 4, 55); }
const kgRange = (h) => [Math.ceil(18.5 * (h / 100) ** 2), Math.floor(40 * (h / 100) ** 2)];
// q: {sex, age, h, w, bf, goal, lvl, tw, rec (0–2), fit (0–1), prot, days, back2}; zwraca tydzień po tygodniu masę, mięśnie (beztłuszczowe), tłuszcz i przedział
function forecast(q, weeks) {
  const f = q.sex === 'f', fl = BF_FLOOR[f ? 'f' : 'm'], H2 = (q.h / 100) ** 2, minW = 18.5 * H2, tw = q.tw ? (q.tw > q.w && q.tw < minW ? q.tw : clamp(q.tw, minW, Math.max(q.w, 40 * H2))) : 0, base = { start: 0.6, mid: 0.3, pro: 0.12 }[q.lvl] || 0.3, ageK = q.age >= 60 ? 0.6 : q.age >= 45 ? 0.75 : q.age >= 35 ? 0.9 : 1;
  const k = base * (f ? 0.55 : 1) * ageK * (1 - 0.15 * (q.rec || 0)) * (0.55 + 0.45 * clamp(q.fit == null ? 0.8 : q.fit, 0, 1)) * ({ low: 0.7, mid: 0.9, good: 1 }[q.prot] || 0.9) * (q.days <= 1 ? 0.6 : q.days === 2 ? 0.85 : 1) * (q.back2 && q.lvl !== 'start' ? 1.3 : 1);
  let w = q.w, fat = q.w * q.bf / 100, hit = tw && Math.abs(tw - w) < 0.5 ? 0 : null, stop = ''; const dir0 = tw ? Math.sign(Math.round((tw - w) * 2)) : q.goal === 'redukcja' ? -1 : q.goal === 'masa' ? 1 : 0, out = [{ t: 0, w, fat, lean: w - fat, bf: q.bf, lo: w, hi: w }], N = Math.max(weeks, 1);
  for (let t = 1; t <= N; t++) {
    const bf = fat / w * 100, decay = Math.exp(-t / 70); let dir = hit != null || stop ? 0 : dir0, dL = k / 4.345 * decay, dF = 0;
    if (dir < 0) { const over = bf - fl, r = clamp(0.3 + over * 0.028, 0.25, 0.7) / 100 * w; if (over <= 0.3 || w - r * 1.1 < minW) { stop = over <= 0.3 ? 'bf' : 'bmi'; dir = 0; } else { dL *= bf > (f ? 32 : 24) ? 0.55 : 0.2; dL -= r * clamp(0.16 - over * 0.006, 0.03, 0.14); dF = -(r + dL); } }
    if (dir > 0) { const r = { start: 0.28, mid: 0.2, pro: 0.12 }[q.lvl] / 100 * w * (f ? 0.75 : 1), cap = f ? 32 : 22; if (bf > cap && !tw) { stop = 'top'; dir = 0; } else dF = Math.max(r * 0.35, r - dL); }
    if (!dir) { dL *= 0.6; dF = bf > fl + 2 ? -dL * (dir0 === 0 ? 1 : 0.9) : 0; }
    let nw = w + dL + dF; if (tw && dir && (tw - nw) * dir <= 0) { const s = (tw - w) / (nw - w || 1); dL *= s; dF *= s; nw = tw; hit = t; }
    w = nw; fat = Math.max(w * fl / 100 * (bf < fl ? bf / fl : 1), fat + dF); const ch = Math.abs(w - q.w), un = 0.4 + ch * 0.35 + t * 0.012; out.push({ t, w, fat, lean: w - fat, bf: fat / w * 100, lo: Math.min(w, Math.max(minW, w - un)), hi: w + un });
  }
  return { L: out, hit, stop, dir: dir0, tw };
}
// obwody idą za zmianą tłuszczu i mięśni; tylko te, które ktoś zmierzył
function bodyAt(d, p0, p) {
  const dF = p.fat - p0.fat, dL = p.lean - p0.lean, k = { waist: [1.05, 0.05], hips: [0.7, 0.25], chest: [0.55, 0.9], neck: [0.2, 0.18], arm: [0.16, 0.42], thigh: [0.38, 0.5], calf: [0.12, 0.16] }, o = Object.assign({}, d, { w: +p.w.toFixed(2), bf: +p.bf.toFixed(1) });
  for (const m in k) if (d[m]) o[m] = +(d[m] + dF * k[m][0] + dL * k[m][1]).toFixed(1); return o;
}
const goalOK = () => !isYouth() && num(S.prof.h) >= 120 && lastM('w') > 0;
const HZN = { 12: '3 mies.', 24: '6 mies.', 52: 'Rok' };
function goalQ(a, fit) { const d = avData(); return { sex: d.sex, age: d.age, h: d.h, w: d.w, bf: bfOf(d), goal: a.goal, lvl: a.lvl, tw: num(a.tw), rec: (a.sleep === 'low' ? 1 : 0) + (a.stress === 'high' ? 0.6 : 0), fit, prot: a.prot, days: a.days.length, back2: num(a.brk) >= 8 }; }
// propozycje wagi z wybranej sylwetki
const LOOKS = { lean: ['Szczupła', 'wyraźniejszy brzuch, mniejsza waga'], ath: ['Atletyczna', 'więcej mięśni i mniej tłuszczu'], big: ['Muskularna', 'wyraźnie więcej masy'], same: ['Jak teraz', 'ta sama waga, lepsza sprawność'] };
function lookW(look, q, wk) { const f = q.sex === 'f', g = forecast(Object.assign({}, q, { tw: 0, goal: look === 'big' ? 'masa' : 'zdrowie' }), wk), lean = g.L[wk].lean, [lo, hi] = kgRange(q.h); if (look === 'same') return Math.round(q.w); if (look === 'big') return Math.round(clamp(g.L[wk].w, lo, hi)); return Math.round(clamp(lean / (1 - (look === 'lean' ? (f ? 21 : 12) : f ? 24 : 15) / 100), lo, Math.max(q.w, lo))); }
// ---------- interaktywny model: suwak czasu, porównanie z dziś ----------
const goalViewHtml = (hz) => `<div class="avbox gv"><div class="avv" id="gvv"></div><div class="avviews">${[['18', 'Przód'], ['90', 'Bok'], ['198', 'Tył']].map(([v, n], i) => `<button type="button" class="chip${i ? '' : ' on'}" data-gy="${v}">${n}</button>`).join('')}</div></div><label class="sld gsl"><span id="gvt"></span><input type="range" id="gvr" min="0" max="${hz}" step="1" value="${hz}" aria-label="Tydzień prognozy"></label><div class="seg gseg"><button type="button" data-gt="0">Dziś</button><button type="button" data-gt="1" class="on">Przy celu</button></div><div id="gvi"></div>`;
function goalMount(root, ent, get) { // get(): {q, hz}; zwraca funkcję odświeżenia
  let V3 = null, tm = 0, T = null, F = null, d0 = null, hz = 24, touched = 0; const el = (s) => $(s, root);
  if (can3d && XS._av) { V3 = avViewer(el('#gvv')); ent.viewer = V3; } else el('.gv').remove();
  const wkN = (t) => (!t ? 'Dziś' : t < 9 ? `Za ${t} ${pl(t, 'tydzień', 'tygodnie', 'tygodni')}` : `Za ok. ${fmt(t / 4.345, 0)} mies.`);
  const show = (now) => {
    const t = Math.min(T, hz), p = F.L[t], p0 = F.L[0]; el('#gvt').textContent = wkN(t); el('#gvr').value = t; $$('[data-gt]', root).forEach((b) => b.classList.toggle('on', b.dataset.gt === (t ? '1' : '0') && (t === 0 || t === end()))); const dl = p.lean - p0.lean, df = p.fat - p0.fat, sg = (x) => (Math.abs(x) < 0.05 ? '0' : (x > 0 ? '+' : '−') + fmt(Math.abs(x), 1));
    el('#gvi').innerHTML = `<div class="avst"><span><b class="num">${fmt(p.w, 1)}</b>kg</span><span><b class="num">~${fmt(p.bf, 0)}%</b>tłuszczu</span><span><b class="num">${sg(dl)}</b>kg bez tłuszczu</span><span><b class="num">${sg(df)}</b>kg tłuszczu</span></div>` + goalChart(F, t, hz) + `<p class="gt">${goalText(F, hz)}</p>`;
    clearTimeout(tm); if (V3) tm = setTimeout(() => { E3.AV.set(bodyAt(d0, p0, p)).then(() => { if (document.body.contains(root)) V3._kick(true); }).catch(() => { }); }, now ? 0 : 90);
  };
  const end = () => (F.hit != null && F.hit > 0 ? Math.min(F.hit, hz) : hz);
  const upd = () => { T = null; touched = 0; const g = get(); hz = g.hz; F = forecast(g.q, hz); d0 = avData(null, { bf: g.q.bf }); el('#gvr').max = hz; if (T == null || !touched) T = end(); T = Math.min(T, hz); show(); };
  root.addEventListener('input', (e) => { if (e.target.id === 'gvr') { T = +e.target.value; touched = 1; show(); } });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-gt],[data-gy]'); if (!b) return; haptic(); if (b.dataset.gt) { T = b.dataset.gt === '1' ? end() : 0; touched = b.dataset.gt === '1' ? 0 : 1; show(1); } else if (V3) { V3.yaw = +b.dataset.gy; V3.camA = null; V3._kick(true); $$('[data-gy]', root).forEach((x) => x.classList.toggle('on', x === b)); } });
  upd(); return upd;
}
function goalChart(F, t, hz) { const L = F.L.slice(0, hz + 1), W = 320, H = 92, lo = Math.min(...L.map((p) => p.lo)) - 0.5, hi = Math.max(...L.map((p) => p.hi)) + 0.5, X = (i) => 6 + i / hz * (W - 12), Y = (v) => 8 + (hi - v) / (hi - lo) * (H - 16), ln = (f) => L.map((p, i) => `${X(i).toFixed(1)},${Y(f(p)).toFixed(1)}`); const tw = F.tw && F.tw > lo && F.tw < hi ? `<line x1="6" x2="${W - 6}" y1="${Y(F.tw)}" y2="${Y(F.tw)}" class="gc-t"/>` : '';
  return `<svg class="gc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prognoza masy ciała"><polygon points="${ln((p) => p.hi).concat(ln((p) => p.lo).reverse()).join(' ')}"/>${tw}<polyline points="${ln((p) => p.w).join(' ')}"/><circle cx="${X(t)}" cy="${Y(L[t].w)}" r="5"/></svg><div class="bmil"><span>dziś ${fmt(L[0].w, 1)} kg</span><span>${{ 12: '3 mies.', 24: '6 mies.', 52: 'rok' }[hz] || ''} ${fmt(L[hz].lo, 0)}–${fmt(L[hz].hi, 0)} kg</span></div>`; }
function goalText(F, hz) {
  let s;
  if (F.tw && F.hit === 0) s = 'Waga zostaje, zmienia się skład ciała.'; else if (F.tw && F.hit) s = `${fmt(F.tw, 1)} kg w bezpiecznym tempie to ok. ${F.hit < 9 ? F.hit + ' ' + pl(F.hit, 'tydzień', 'tygodnie', 'tygodni') : fmt(F.hit / 4.345, 0) + ' mies.'}`.replace(/\.?$/, '.'); else if (F.tw && F.stop) s = `Zatrzymuję prognozę wcześniej, bo dalszy spadek byłby niezdrowy.`; else if (F.tw) { const m = forecastTo(F); s = `W tym czasie nie da się bezpiecznie dojść do ${fmt(F.tw, 1)} kg.` + (m ? ` Realnie zajmie to ok. ${fmt(m / 4.345, 0)} mies.` : ''); } else s = 'Bez wagi docelowej pokazuję typowy efekt.';
  return `${s} To szacunek z badań przy regularnym treningu, śnie i jedzeniu, a nie obietnica.`;
}
const forecastTo = (F) => { const L = F.L, n = L.length - 1, r = (L[n].w - L[0].w) / n; return r && (F.tw - L[0].w) * r > 0 ? Math.min(260, Math.round((F.tw - L[0].w) / r)) : 0; };
function goalSheet() { // z Profilu: ta sama prognoza na aktualnych pomiarach i ułożonym planie
  if (!goalOK()) { toast('Prognoza sylwetki jest dla dorosłych z podaną wagą i wzrostem', 'warn'); return; } const a = Object.assign({ goal: 'zdrowie', lvl: 'mid', days: [1, 3, 5] }, S.plan ? S.plan.ans : {}, { tw: S.prof.tw }); if (!S.plan) a.goal = 'masa', a.days = Object.values(S.tpl).filter(isTrain); let hz = num(a.hz) in HZN ? num(a.hz) : 24;
  const sh = openSheet(`<div class="chips g3" style="margin-bottom:12px">${Object.entries(HZN).map(([v, n]) => `<button type="button" class="chip big${+v === hz ? ' on' : ''}" data-ghz="${v}">${n}</button>`).join('')}</div>` + goalViewHtml(hz), { full: true, title: 'Sylwetka przy celu', onClose: () => { avPrev = ''; avRefresh(); } }), ent = stack.find((x) => x.sh === sh);
  const upd = goalMount(sh, ent, () => ({ q: goalQ(a, S.plan && S.plan.fit), hz })); sh.addEventListener('click', (e) => { const b = e.target.closest('[data-ghz]'); if (!b) return; hz = +b.dataset.ghz; $$('[data-ghz]', sh).forEach((x) => x.classList.toggle('on', x === b)); haptic(); upd(); });
}

// ===== trener: jeden algorytm dla zapasu powtórzeń, korekty w trakcie, zastoju i lżejszego tygodnia =====
// Zapis: seria.e = zapas (0–4, 4 = „4 i więcej”), L.adj[id] = ciężar przyjęty w trakcie, L.adn[id] = seria, przy której korektę odrzucono, L.dl = trening z lżejszego tygodnia.
// S.st[id] = przyjęta zmiana po zastoju { k:'up'|'w'|'rx'|'v', d, w, rx, u, t:[historia] }, S.dl = [{a,b}] lżejsze tygodnie za zgodą, S.nd[poniedziałek] = odrzucony planowy, S.cs[klucz] = data, do której nie pytam.
// Bez danych o zapasie wszystko liczy się tak jak dawniej. Zasada: najwyżej jedna zmiana naraz, ciężar albo liczba serii.
const soft4 = () => !!(S.plan && (S.plan.ans.gentle || S.plan.ans.youth));
const wStep = (id, w) => (w >= 20 ? 2.5 : 1);
const rndW = (id, w) => (w >= 20 ? r25(w) : Math.max(1, Math.round(w)));
const upW = (id, w) => w + wStep(id, w), dnW = (id, w) => Math.max(0, w - wStep(id, w - 0.01));
const rirMid = (s) => { const m = /^(\d)(?:–(\d))?/.exec(s || ''); return m ? (+m[1] + +(m[2] || m[1])) / 2 : 2.5; };
const rirGoal = (L) => (L && L.fo ? rirMid(FLV[L.fo.lv][2]) : rirMid(phase(L ? L.d : TODAY).rir));
const okSet = (x) => x && x.k && !x.u && !x.sp;
// ---------- ciężar na następny raz ----------
function coachSug(id, r, res, skipKey) {
  const e = EX(id), last = res.last, kg = e.t === 'kg', as = e.t === 'as', ds = (S.logs[skipKey] || {}).d || TODAY, ph = phase(ds), st = (S.st || {})[id];
  if (!last || r.time) return res;
  if (!res.back && (kg || as)) {
    const L = last.log || {}, adj = L.adj && L.adj[id]; let sets = last.sets.filter((x) => !x.sp); if (!sets.length) sets = last.sets;
    if (adj > 0 && sets.some((x) => num(x.w) === adj)) { sets = sets.filter((x) => num(x.w) === adj); const hit = sets.length > 1 && sets.every((x) => num(x.r) >= r.hi); res = Object.assign({}, res, { w: hit ? (kg ? upW(id, adj) : Math.max(0, adj - (adj > 10 ? 5 : 2.5))) : adj, up: hit, why: hit ? '' : `Ostatnio w trakcie zmieniliśmy ciężar na ${fmt(adj)} kg i od niego ruszamy.` }); }
    const top = adj > 0 ? adj : kg ? Math.max(...sets.map((x) => num(x.w))) : Math.max(...sets.map((x) => num(x.w))), T = sets.filter((x) => num(x.w) === top), E = T.filter((x) => x.e != null), tr = rirGoal(L);
    if (top > 0 && E.length) { const m = Math.min(...E.map((x) => x.e)), hit = T.every((x) => num(x.r) >= r.hi), okLo = T.every((x) => num(x.r) >= r.lo), up = kg ? upW(id, top) : Math.max(0, top - (top > 10 ? 5 : 2.5)), dn = kg ? dnW(id, top) : top + 5, many = E.length >= Math.min(2, T.length);
      if (hit && m === 0) res = Object.assign({}, res, { w: top, reps: r.hi, up: false, why: 'Zrobione w całości, ale bez zapasu. Powtórz ten ciężar, a potem dołożymy.' });
      else if (hit) { const two = kg && m >= 4 && tr <= 2.5 && !soft4() && many ? upW(id, up) : up, w = two <= top * 1.075 ? two : up; res = Object.assign({}, res, { w, up: true, why: m >= 4 ? 'Został Ci duży zapas, więc ciężar rośnie.' : '' }); }
      else if (okLo && m >= 4 && tr <= 2.5 && many) res = Object.assign({}, res, { w: up, reps: r.lo, up: true, why: 'Powtórzeń było mniej niż górna granica, ale z dużym zapasem. Ten ciężar jest za lekki.' });
      else if (!okLo && m === 0) res = Object.assign({}, res, { w: dn, reps: r.lo, up: false, why: `Ostatnio zabrakło sił na ${r.lo} powtórzeń, więc schodzę o jeden krok.` }); }
  }
  if (st && st.w > 0 && !Object.values(S.logs).some((L) => L.d > st.d && L.ex && L.ex[id] && L.ex[id].some(okSet) && L !== S.logs[skipKey])) res = Object.assign({}, res, { w: st.w, up: st.k === 'up', back: 0, reps: st.k === 'w' ? r.hi : r.lo, why: st.k === 'up' ? 'Zgodnie z ustaleniem: krok w górę, bo miałeś duży zapas.' : 'Zgodnie z ustaleniem: lżej, żeby ruszyć z miejsca.' });
  if (ph.dl && kg && res.w > 0 && !res.back) { const base = Math.max(...last.sets.map((x) => num(x.w)).concat(0)); res = Object.assign({}, res, { w: rndW(id, Math.min(res.w, base) * 0.9), up: false, reps: r.lo, why: 'Lżejszy tydzień: ok. 10% mniej, bez walki.' }); }
  return res;
}
// ---------- korekta w trakcie treningu ----------
function midFix(id, x, r, tr, noUp) { // x: ostatnia zrobiona seria; zwraca { w, dir, why } albo null
  const e = EX(id), w = num(x.w), n = num(x.r); if (r.time || !(w > 0) || !n || e.t !== 'kg' && e.t !== 'as') return null; const known = x.e != null, mid = Math.round((r.lo + r.hi) / 2);
  const heavy = n < r.lo || known && x.e === 0 && tr >= 2 && n - 2 < r.lo, light = known ? x.e >= tr + 1.5 && n >= r.lo || n > r.hi && x.e >= tr : n >= r.hi + 3; if (!heavy && (!light || noUp)) return null;
  const why = heavy ? (n < r.lo ? `Wyszło ${n}, a plan to ${r.lo === r.hi ? r.lo : r.lo + '–' + r.hi}.` : 'Ta seria była bez zapasu, kolejne mogą się nie udać.') : known && x.e >= 4 ? 'Został Ci duży zapas.' : `Wyszło ${n}, więcej niż w planie.`;
  if (e.t === 'as') { const v = heavy ? w + 5 : Math.max(0, w - 5); return v === w ? null : { w: v, dir: heavy ? -1 : 1, why }; }
  const e1 = w * (1 + (n + (known ? x.e : heavy ? 0 : 2)) / 30), want = e1 / (1 + (mid + tr) / 30) * 0.985; let v = rndW(id, heavy ? Math.min(want, w) : Math.max(want, w)); const lim = soft4() ? 0.05 : 0.1;
  if (heavy) { if (v >= w) v = dnW(id, w); while (v < w * (1 - lim) && upW(id, v) < w) v = upW(id, v); } else { if (v <= w) v = upW(id, w); while (v > w * (1 + lim) && dnW(id, v) > w) v = dnW(id, v); if (v > w * 1.1 && v - w > 2.5) return null; }
  return v === w || v <= 0 ? null : { w: v, dir: heavy ? -1 : 1, why };
}
// ---------- zastój ----------
function exRuns(id, from) { // kolejne treningi ćwiczenia bez lekkich dni i przerw
  const e = EX(id), H = Object.values(S.logs).filter((L) => L.d > from && !L.dl && !(L.fo && L.fo.lv === 0) && L.ex && L.ex[id] && L.ex[id].some(okSet)).sort((a, b) => (a.d < b.d ? -1 : 1)).map((L) => { const s = L.ex[id].filter(okSet), c = s.filter((x) => x.e != null), t3 = (q, f) => q.map(f).sort((a, b) => b - a).slice(0, 3), mean = (q) => q.reduce((a, x) => a + x, 0) / q.length; return { d: L.d, b: Math.max(...s.map((x) => e1rm(x, e.t))), v: mean(t3(s, (x) => e1rm(x, e.t))), c: c.length ? mean(t3(c, (x) => e1rm({ w: x.w, r: num(x.r) + x.e }, e.t))) : 0, g: c.length ? mean(c.map((x) => x.e)) - rirGoal(L) : null, s }; });
  for (let i = H.length - 1; i > 0; i--) if (parseD(H[i].d) - parseD(H[i - 1].d) > 21 * 864e5) return H.slice(i); return H;
}
function stallOf(id) {
  const e = EX(id); if (!e || e.t === 'time' || e.t === 'cardio') return null; const st = (S.st || {})[id], from = [ymd(addD(parseD(TODAY), -100)), st ? st.d : ''].sort().pop(), H = exRuns(id, from), k = !soft4() && (S.plan ? S.plan.ans.lvl : S.prof.lvl) === 'start' ? 3 : 4;
  if (H.length < k + 2 || parseD(TODAY) - parseD(H[H.length - 1].d) > 16 * 864e5) return null; // za mało danych albo ćwiczenie już nieużywane
  const a = H.slice(0, -k), b = H.slice(-k), mx = (L, f) => Math.max(...L.map((x) => x[f])); if (mx(b, 'b') > mx(a, 'b') * 1.004 || mx(b, 'v') > mx(a, 'v') * 1.006 || b.every((x) => x.c) && a.every((x) => x.c) && mx(b, 'c') > mx(a, 'c') * 1.006) return null; // z zapasem widać postęp, zanim przybędzie powtórzeń
  const best = H.reduce((m, x) => (x.b > m.b * 1.004 ? x : m), H[0]), n = H.filter((x) => x.d > best.d).length, G = b.filter((x) => x.g != null);
  return { id, n: Math.max(n, k), since: best.d, drop: mx(b, 'b') < mx(a, 'b') * 0.95, top: Math.max(...H[H.length - 1].s.map((x) => num(x.w))), best: best.b, e: G.length >= 2 ? G.reduce((s, x) => s + x.g, 0) / G.length : null };
}
const planMains = () => { const out = []; (S.plan ? TRAIN : TRAIN.concat('ext')).forEach((sid) => { if (P.ses[sid]) try { sessionItemsDry(sid, TODAY).forEach((it) => { if (it.blk === 'main' && !out.some((x) => x.id === it.id)) out.push({ id: it.id, slot: it.slot, sid, o: it.o, all: null }); }); } catch (x) { } }); return out; };
function stallFix(s, it) { // jedna konkretna propozycja, za każdym razem inna niż poprzednia
  const id = s.id, e = EX(id), r = parseRx(it.o[2]), tried = ((S.st || {})[id] || {}).t || [], was = (k) => tried.some((x) => x.k === k && parseD(TODAY) - parseD(x.d) < 120 * 864e5), kg = e.t === 'kg' && s.top > 0;
  if (kg && s.e != null && s.e >= 0.9 && !was('up')) return { k: 'up', w: upW(id, s.top), t: `Dołóż do ${fmt(upW(id, s.top))} kg`, why: 'Zwykle zostaje Ci więcej zapasu, niż trzeba, więc mięsień nie ma powodu rosnąć.' };
  if (kg && s.top >= 10 && !was('w')) { const w = rndW(id, s.top * 0.9); if (w < s.top) return { k: 'w', w, t: `Zejdź na ${fmt(w)} kg i buduj od nowa`, why: 'Ok. 10% lżej, pełne zakresy, potem co trening krok w górę. Zwykle po kilku treningach mijasz stary wynik.' }; }
  if (!was('rx')) { const rx = r.hi <= 6 ? '8–10' : r.hi <= 10 ? '10–12' : soft4() ? '12–15' : e.t === 'kg' ? '8–10' : '12–15', q = parseRx(rx), w = kg ? rndW(id, Math.min(s.best / (1 + ((q.lo + q.hi) / 2 + 2) / 30), s.top * (q.hi < r.hi ? 1.05 : 1))) : 0; if (rx !== it.o[2]) return { k: 'rx', rx, w, t: `Przez 4 tygodnie rób ${rx.replace('–', ' do ')} powtórzeń${w ? ` z ${fmt(w)} kg` : ''}`, why: 'Inny zakres to nowy bodziec przy tym samym ruchu. Potem wracasz do poprzedniego.' }; }
  const a = S.plan ? S.plan.ans : normAns({ kit: S.prof.kit || [], lvl: S.prof.lvl || 'mid' }), used = new Set(sessionItemsDry(it.sid, TODAY).map((x) => x.id)), v = P.slots[it.slot].o.map((o) => o[0]).find((x) => x !== id && !used.has(x) && EX(x).p[0] === e.p[0] && EX(x).t === e.t && exSafe(x, a) && !tried.some((y) => y.v === x));
  return v ? { k: 'v', v, t: `Zamień na: ${EX(v).n}`, why: 'Ciężar i zakres już zmienialiśmy. Podobny ruch z innej strony zwykle odblokowuje postęp.' } : null;
}
function stallList() { const out = [], c = {}; Object.values(S.logs).forEach((L) => { if (L.ex) for (const id in L.ex) c[id] = (c[id] || 0) + 1; }); const hot = new Set(Object.keys(c).filter((id) => c[id] >= 5 && EX(id) && stallOf(id))); if (!hot.size) return out; for (const it of planMains()) { if (!hot.has(it.id)) continue; if (snoozed('st|' + it.id)) continue; const s = stallOf(it.id); if (!s) continue; const f = stallFix(s, it); if (f) out.push({ s, f, it }); } return out.sort((a, b) => (b.s.drop ? 9 : 0) + b.s.n - (a.s.drop ? 9 : 0) - a.s.n); }
function stallTake(x) { const id = x.s.id, old = (S.st || {})[id] || {}; S.st = S.st || {}; const f = x.f; S.st[id] = { k: f.k, d: TODAY, t: (old.t || []).concat({ k: f.k, d: TODAY, v: f.v }).slice(-6) }; if (f.w) S.st[id].w = f.w; if (f.k === 'rx') { S.st[id].rx = f.rx; S.st[id].u = ymd(addD(parseD(TODAY), 28)); } if (f.k === 'v') S.swap[swKey(x.it.sid, x.it.slot)] = f.v; save(); }
const stRx = (it, ds) => { const s = S.st && S.st[it.id]; if (s && s.k === 'rx' && it.blk === 'main' && ds >= s.d && ds <= s.u) it.o = [it.o[0], it.o[1], s.rx]; };
// ---------- lżejszy tydzień ----------
const snoozed = (k) => !!(S.cs && S.cs[k] >= TODAY), snooze = (k, n) => { S.cs = S.cs || {}; for (const q in S.cs) if (S.cs[q] < TODAY) delete S.cs[q]; S.cs[k] = ymd(addD(parseD(TODAY), n)); save(); };
const dlNow = (ds) => (S.dl || []).find((x) => ds >= x.a && ds <= x.b);
function weeksHard() { // pełne tygodnie pracy od ostatniego luzu albo przerwy
  const D = [...new Set(Object.values(S.logs).filter((L) => isTrain(L.s) || GYM.includes(L.s) ? isDone(L) : 0).filter((L) => !L.dl && phase(L.d).name !== 'Odciążenie').map((L) => L.d))].filter((d) => d <= TODAY).sort(); if (!D.length) return 0; let s = D[0];
  for (let i = 1; i < D.length; i++) if (parseD(D[i]) - parseD(D[i - 1]) > 9 * 864e5) s = D[i]; if (parseD(TODAY) - parseD(D[D.length - 1]) > 9 * 864e5) return 0;
  for (const x of S.dl || []) if (x.b < TODAY && x.b > s) s = x.b; return Math.floor((parseD(TODAY) - parseD(s)) / (7 * 864e5));
}
function fatigue() { // sygnały zmęczenia; każdy osobno nic nie znaczy, dopiero razem
  const now = parseD(TODAY), ago = (d) => (now - parseD(d)) / 864e5, why = []; let sc = 0, n = 0, dn = 0; const ids = new Set(); Object.values(S.logs).forEach((L) => { if (L.ex && !L.dl && ago(L.d) >= 0 && ago(L.d) <= 9) Object.keys(L.ex).forEach((id) => ids.add(id)); });
  for (const id of ids) { const e = EX(id); if (!e || e.t === 'time' || e.t === 'cardio') continue; const H = exRuns(id, ymd(addD(now, -60))); if (H.length < 4) continue; const l = H[H.length - 1], p = H.slice(-5, -1); if (ago(l.d) > 9) continue; n++; if (l.b < Math.max(...p.map((x) => x.b)) * 0.97) dn++; }
  if (n >= 4 && dn / n >= 0.5) { sc += dn / n >= 0.7 ? 3 : 2; why.push(`słabsze wyniki w ${dn} z ${n} ćwiczeń`); }
  let c = 0, g = 0; Object.values(S.logs).forEach((L) => { if (!L.ex || L.dl || ago(L.d) < 0 || ago(L.d) > 7) return; const t = rirGoal(L); Object.values(L.ex).forEach((a) => a.forEach((x) => { if (okSet(x) && x.e != null) { c++; g += t - x.e; } })); }); if (c >= 8 && g / c >= 1) { sc++; why.push('serie idą ciężej, niż powinny'); }
  const sore = Object.values(S.rec || {}).filter((x) => x.v === 1 && Date.now() - x.t < 6 * 864e5).length; if (sore >= 3) { sc++; why.push('dużo mięśni nadal boli'); }
  const fb = typeof fatFb === 'function' ? fatFb() : 0; if (fb) { sc += fb; why.push('oceniasz treningi jako bardzo męczące'); }
  const w = weeksHard(); if (w >= 6) { sc++; why.push(`${w} tygodni bez luzu`); } return { sc, why, w, n };
}
function coachState() { // jedna sprawa naraz: najpierw zmęczenie, potem zastój
  if (S.prof.hold || RUN) return null; const d = dlNow(TODAY); if (d) return { k: 'on', b: d.b }; const ph = phase(), mon = ymd(monOf(parseD(TODAY)));
  if (!Object.values(S.logs).some(isDone)) return null;
  if (ph.wc === 8) return S.nd && S.nd[mon] || snoozed('w8') ? null : { k: 'w8', f: fatigue() };
  const f = fatigue(); if (f.sc >= 3) return ph.w && ph.wc >= 3 && ph.wc <= 6 && f.w >= 3 && !snoozed('dl') ? { k: 'dl', f } : null; // przy dużym zmęczeniu nie doradzam zmian w ćwiczeniach
  const L = stallList(); return L.length ? { k: 'st', L } : null;
}
function coachHtml() {
  let c = null; try { c = coachState(); } catch (e) { console.error(e); } if (!c) return ''; const box = (t, p, b) => `<div class="coach"><h3>${t}</h3><p>${p}</p><div class="twob">${b}</div></div>`, B = (k, n, pri) => `<button type="button" class="btn sm2 ${pri ? 'pri' : 'sec2'}" data-act="coach" data-k="${k}">${n}</button>`;
  if (c.k === 'on') return box(`Lżejszy tydzień do ${dshort(c.b)}`, 'Ok. połowa serii i 10% mniejsze ciężary. Te treningi nie cofną Twoich podpowiedzi.', B('dlend', 'Zakończ wcześniej'));
  if (c.k === 'dl') return box('Zrobić teraz lżejszy tydzień?', `Widzę ${c.f.why.slice(0, 2).join(' i ')}. Tydzień z połową serii zwykle przywraca siły. Nic nie zmienię bez Twojej zgody.`, B('dlno', 'Nie teraz') + B('dlyes', 'Tak, od dziś', 1));
  if (c.k === 'w8') { const tired = c.f.sc >= 2 || soft4(), rec = (S.dl || []).some((x) => parseD(TODAY) - parseD(x.b) < 24 * 864e5); return box('W planie jest lżejszy tydzień', tired && !rec ? `Zostaw go${c.f.why.length ? ': widzę ' + c.f.why[0] : ''}. Po nim łatwiej ruszyć z nowym blokiem.` : rec ? 'Niedawno miałeś już luźniejszy tydzień, więc ten możesz pominąć.' : 'Nie widzę oznak dużego zmęczenia. Możesz go zostawić albo trenować normalnie.', B('w8no', 'Trenuj normalnie') + B('w8yes', 'Zostaw lżejszy', 1)); }
  const x = c.L[0]; return box(`${esc(EX(x.s.id).n)}: ${x.s.drop ? 'wyniki spadają' : 'bez postępu'}`, `Najlepszy wynik jest z ${dshort(x.s.since)}, potem ${x.s.n} ${pl(x.s.n, 'trening', 'treningi', 'treningów')} bez poprawy. Propozycja: ${esc(x.f.t[0].toLowerCase() + x.f.t.slice(1))}. ${esc(x.f.why)}`, B('stno', 'Zostaw tak') + B('styes', 'Zastosuj', 1)) + (c.L.length > 1 ? `<p class="focn">Kolejne ćwiczenia do sprawdzenia: ${c.L.length - 1}. Pokażę je po tej decyzji.</p>` : '');
}
function coachAct(k) {
  const mon = ymd(monOf(parseD(TODAY)));
  if (k === 'dlyes') { S.dl = (S.dl || []).slice(-12).concat({ a: TODAY, b: ymd(addD(parseD(TODAY), 6)) }); save(); toast('Lżejszy tydzień ustawiony'); } else if (k === 'dlno') { snooze('dl', 6); toast('Zapytam ponownie, jeśli zmęczenie zostanie'); }
  else if (k === 'dlend') { const d = dlNow(TODAY); if (d) { d.b = ymd(addD(parseD(TODAY), -1)); if (d.b < d.a) S.dl = S.dl.filter((x) => x !== d); save(); } toast('Wracasz do zwykłych serii'); }
  else if (k === 'w8no') { S.nd = S.nd || {}; S.nd[mon] = 1; save(); toast('Ten tydzień trenujesz normalnie'); } else if (k === 'w8yes') { snooze('w8', 7); toast('Zostaje lżejszy tydzień'); }
  else if (k === 'styes' || k === 'stno') { const x = stallList()[0]; if (!x) return refreshAll(); if (k === 'styes') { stallTake(x); toast('Zmiana zapisana'); } else { snooze('st|' + x.s.id, 21); } }
  haptic(); refreshAll();
}

// ===== powłoka: karty, arkusze, komunikaty, dźwięk, figury, mapa mięśni =====
let toastT = null;
function toast(msg, kind) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.className = 'toast' + (kind === 'warn' ? ' warn' : '');
  t.innerHTML = icon(kind === 'warn' ? 'warn' : kind === 'pr' ? 'trophy' : 'check') + '<span>' + esc(msg) + '</span>';
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2300);
}
function confirmDlg(title, text, ok, danger, cancel) {
  return new Promise((res) => {
    const d = document.createElement('div');
    d.className = 'dlg';
    d.innerHTML = `<div class="box" role="alertdialog" aria-modal="true"><div class="bt"><h4>${esc(title)}</h4>${text ? `<p>${esc(text)}</p>` : ''}</div><div class="ba"><button type="button" data-v="0">${esc(cancel || 'Anuluj')}</button><button type="button" data-v="1" class="${danger ? 'd' : 'b'}">${esc(ok || 'OK')}</button></div></div>`;
    document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b && e.target !== d) return;
      d.classList.remove('on');
      setTimeout(() => d.remove(), 250);
      res(!!b && b.dataset.v === '1');
    });
  });
}

// ---------- dźwięk i haptyka ----------
let AC = null;
function audioUnlock() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
  } catch (e) { }
}
function beep(kind) {
  if (!S.set.sound || !AC) return;
  try {
    const seq = kind === 'end' ? [[880, 0, 0.16], [880, 0.22, 0.16], [1320, 0.44, 0.34]] : kind === 'tick' ? [[660, 0, 0.09]] : kind === 'side' ? [[740, 0, 0.14], [990, 0.18, 0.2]] : [[990, 0, 0.12]];
    seq.forEach(([f, d, len]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, AC.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.35, AC.currentTime + d + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d + len);
      o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + d); o.stop(AC.currentTime + d + len + 0.02);
    });
  } catch (e) { }
}
let hapEl = null;
function haptic() {
  try {
    if (navigator.vibrate) { navigator.vibrate(10); return; }
    if (!hapEl) {
      hapEl = document.createElement('label');
      hapEl.setAttribute('aria-hidden', 'true');
      hapEl.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden';
      hapEl.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.appendChild(hapEl);
    }
    hapEl.click();
  } catch (e) { }
}
document.addEventListener('touchend', audioUnlock, { once: true, passive: true });
document.addEventListener('click', audioUnlock, { once: true });

// ---------- miniatury i mapa mięśni ----------
const thumbHtml = (id) => `<div class="thumb" data-x="${id}" data-g="${EX(id).g}"></div>`;
let thumbIO = null;
function hydrateThumbs(root) {
  const list = $$('.thumb[data-x]:not([data-q])', root || document);
  if (!('IntersectionObserver' in window)) { list.forEach(fillThumb); return; }
  if (!thumbIO) thumbIO = new IntersectionObserver((ents) => ents.filter((en) => en.isIntersecting).reverse().forEach((en) => { fillThumb(en.target); thumbIO.unobserve(en.target); }), { rootMargin: '240px' });
  list.forEach((t) => thumbIO.observe(t));
}
function fillThumb(t) {
  const id = t.dataset.x;
  if (!id || t.dataset.q) return;
  t.dataset.q = '1';
  if (!can3d || !XS[id]) { t.innerHTML = icon('gym'); t.classList.add('no3d'); return; }
  still(id, 186, 150).then((url) => { if (url) { t.style.backgroundImage = `url("${url}")`; t.classList.add('rd'); } else delete t.dataset.q; });
}
function mapHtml(e) {
  const cls = (m) => e.p.includes(m) ? 'p' : e.s.includes(m) ? 's' : e.st.includes(m) ? 't' : '';
  const view = (side, h) => `<svg viewBox="0 0 500 ${h}" aria-hidden="true"><path class="bs" d="${P.map.base[side]}"/>` +
    Object.keys(P.map[side]).map((m) => { const c = cls(m); return `<path class="mu ${c}"${c === 't' ? ` style="fill:url(#mm-${e.g})"` : ''} d="${P.map[side][m]}"/>`; }).join('') + '</svg>';
  const L = [];
  if (e.p.length) L.push(`<span><i style="background:var(--${e.g})"></i>Główne</span>`);
  if (e.s.length) L.push(`<span><i style="background:color-mix(in srgb,var(--${e.g}) 45%,#2E333D)"></i>Pomocnicze</span>`);
  if (e.st.length) L.push(`<span><i style="background:repeating-linear-gradient(135deg,var(--${e.g}) 0 3px,#2E333D 3px 6px)"></i>Rozciągane</span>`);
  return `<div class="mmap" style="--c:var(--${e.g})"><figure>${view('front', 1000)}<figcaption>Przód</figcaption></figure><figure>${view('back', 1110)}<figcaption>Tył</figcaption></figure></div><div class="legend">${L.join('')}</div>`;
}
const musList = (arr) => arr.map((m) => MUS[m] || m).join(', ');

// ---------- arkusze (od dołu, ze stosu) ----------
const stack = [];
function openSheet(html, o) {
  o = o || {};
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const sh = document.createElement('div'); sh.className = 'sheet' + (o.full ? ' full' : '');
  sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
  if (o.tone) sh.style.setProperty('--c', 'var(--' + o.tone + ')');
  sh.innerHTML = `<div class="grab"></div><div class="sh"><h3>${o.title || ''}</h3><button type="button" class="x" data-act="close" aria-label="Zamknij">${icon('x')}</button></div><div class="sb">${html}</div>${o.foot ? `<div class="sf">${o.foot}</div>` : ''}`;
  document.body.appendChild(bd); document.body.appendChild(sh);
  const ent = { bd, sh, onClose: o.onClose };
  stack.push(ent);
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('on'); sh.classList.add('on'); }));
  bd.addEventListener('click', () => closeSheet(ent));
  sh.addEventListener('click', (e) => { if (e.target.closest('[data-act="close"]')) closeSheet(ent); });
  dragClose(ent); tidy(sh);
  hydrateThumbs(sh);
  return sh;
}
function closeSheet(ent) {
  ent = ent || stack[stack.length - 1];
  if (!ent || ent.closing) return;
  ent.closing = true;
  const i = stack.indexOf(ent); if (i >= 0) stack.splice(i, 1);
  ent.bd.classList.remove('on'); ent.sh.classList.remove('on'); ent.sh.style.transform = '';
  if (ent.viewer) { ent.viewer.destroy(); ent.viewer = null; reviveViewer(); }
  setTimeout(() => { ent.bd.remove(); ent.sh.remove(); }, 430);
  if (ent.onClose) ent.onClose();
}
const closeAll = () => { while (stack.length) closeSheet(stack[stack.length - 1]); };
function dragClose(ent) {
  const sh = ent.sh, sb = $('.sb', sh);
  let y0 = 0, dy = 0, t0 = 0, on = false;
  const start = (e) => {
    if (e.target.closest('.e3v')) return; // przeciąganie po modelu obraca kamerę
    const fromBody = e.target.closest('.sb');
    if (fromBody && sb.scrollTop > 0) return;
    if (e.target.closest('input,select,textarea,button:not(.grab)') && !e.target.closest('.grab')) { if (!fromBody) return; }
    y0 = e.touches ? e.touches[0].clientY : e.clientY; dy = 0; t0 = Date.now(); on = true;
  };
  const move = (e) => {
    if (!on) return;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    dy = y - y0;
    if (dy <= 0) { if (e.target.closest('.sb')) { on = false; } sh.style.transform = ''; return; }
    if (e.target.closest('.sb') && sb.scrollTop > 0) { on = false; return; }
    if (e.cancelable) e.preventDefault();
    sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`;
  };
  const end = () => {
    if (!on) return; on = false;
    sh.style.transition = '';
    const v = dy / Math.max(1, Date.now() - t0);
    if (dy > 140 || (dy > 50 && v > 0.6)) closeSheet(ent); else sh.style.transform = '';
  };
  sh.addEventListener('touchstart', start, { passive: true });
  sh.addEventListener('touchmove', move, { passive: false });
  sh.addEventListener('touchend', end);
  sh.addEventListener('touchcancel', end);
}

// ---------- karty aplikacji ----------
const TABS = [['today', 'Dziś', 'home'], ['plan', 'Plan', 'cal'], ['lib', 'Ćwiczenia', 'gym'], ['prog', 'Postępy', 'chart'], ['prof', 'Profil', 'user']];
let curTab = 'today';
const scrollPos = {};
const RENDER = {};
function showTab(t, keep) {
  if (!RENDER[t]) t = 'today';
  if (t !== 'prof') profOff();
  scrollPos[curTab] = window.scrollY;
  curTab = t;
  $$('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + t));
  $$('.tabbar button').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  RENDER[t]();
  window.scrollTo(0, keep ? scrollPos[t] || 0 : 0);
  watchTitle();
  try { localStorage.setItem(KEY + '.ui', JSON.stringify({ t, at: Date.now() })); } catch (e) { }
}
let navT = 0;
function watchTitle() { // pasek z tytułem pojawia się dopiero, gdy duży tytuł schowa się pod górną krawędzią
  navT = 0; tidy($('#v-' + curTab)); const big = $('#v-' + curTab + ' .big'), nav = $('#nav'); if (!big || !nav) return nav && nav.classList.remove('on');
  const t = $('b', nav); if (t.textContent !== big.textContent) t.textContent = big.textContent;
  nav.classList.toggle('on', window.scrollY > 4 && big.getBoundingClientRect().bottom < nav.offsetHeight);
}
const navSoon = () => { if (!navT) navT = requestAnimationFrame(watchTitle); };
window.addEventListener('scroll', navSoon, { passive: true }); window.addEventListener('resize', navSoon);
if ('MutationObserver' in window && $('#app')) new MutationObserver(navSoon).observe($('#app'), { childList: true, subtree: true });
const lt = (eyebrow, title, right) => `<div class="lt"><p class="eyebrow">${eyebrow}</p><div class="lt-row"><h1 class="big">${title}</h1>${right || ''}</div></div>`;
function refreshAll() { if (RENDER[curTab]) RENDER[curTab](); }

// ===== karta Dziś =====
function logSummary(L) {
  if (L.q && !setsDone(L)) return 'bez zapisu serii';
  const sets = setsDone(L), vol = volOf(L), min = durMin(L);
  return [min ? min + ' min' : '', sets + ' ' + pl(sets, 'seria', 'serie', 'serii'), vol ? fmt(vol, 0) + ' kg' : ''].filter(Boolean).join(' · ');
}
function plannedSets(sid, ds) { const ph = phase(); return sessionItems(sid, ds).reduce((a, it) => a + setPlan(it, ph).filter((r) => !r.wu && !r.opt).length, 0); }
function heroHtml(ds, sid) {
  const tone = TONE[sid] || 'rest';
  const today = ds === TODAY;
  if (isTrain(sid) || sid === 'mob') {
    const ses = sesDef(sid, ds), L = S.logs[logKey(sid, ds)];
    const done = L && L.fin, prog = L && !L.fin && setsDone(L) > 0;
    const tm = timeOf(sid);
    let h = `<div class="hero" style="--c:var(--${tone})"><div class="top"><div class="badge" style="--c:var(--${tone})">${LET[sid]}</div><div style="min-width:0">` +
      `<p class="k">${today ? 'Dziś' : esc(DFULL[dowOf(ds)])}${tm ? ' · ' + tm : ''}</p><h2>${esc(ses.title)}</h2></div></div>`;
    h += `<div class="meta"><span>${icon('clock')}ok. ${estMin(sid, ds)} min</span><span>${icon('gym')}${exCount(sid, ds)} ${pl(exCount(sid, ds), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</span>${sid !== 'mob' && !ses.own ? `<span>${icon('flame')}${esc(phase(ds).name)}</span>` : ''}</div>`;
    if (done) {
      h += `<div class="meta" style="color:var(--ok);font-weight:650"><span>${icon('check')}Ukończony · ${esc(logSummary(L))}</span></div>`;
      h += `<button type="button" class="btn sec2" data-act="logview" data-k="${logKey(sid, ds)}" style="margin-top:14px">Podsumowanie treningu</button>`;
      if (L.q) h += `<button type="button" class="btn ghost" data-act="unmark" data-sid="${sid}" data-ds="${ds}">Cofnij zaliczenie</button>`;
    } else {
      if (prog) { const pd = setsDone(L), pt = Math.max(pd, plannedSets(sid, ds)); h += `<div class="prog"><i style="width:${Math.round(pd / pt * 100)}%"></i></div>`; }
      h += `<button type="button" class="btn pri" data-act="start" data-sid="${sid}" data-ds="${ds}">${icon('play')}${prog ? 'Kontynuuj trening' : 'Rozpocznij trening'}</button>`;
      const qa = (act, ic, n) => `<button type="button" class="press" data-act="${act}" data-sid="${sid}" data-ds="${ds}">${icon(ic)}<span>${n}</span></button>`;
      if (sid !== 'mob') h += placeSeg(sid, ds) + avoidLine(ds) + (ds >= TODAY ? focusLine(sid, ds) : '');
      h += `<div class="qa">` + qa('preview', 'list', 'Podgląd') + (ds <= TODAY ? qa('markdone', 'check', 'Zalicz') : '') + (sid !== 'mob' ? qa('avoid', 'body', 'Omiń mięśnie') + qa('rest', 'moon', 'Dzień wolny') : '') + '</div>';
    }
    return h + '</div>';
  }
  const L = S.logs[logKey('pool', ds)], pdone = L && L.fin;
  let h = `<div class="hero rest"><div class="top"><div class="badge" style="--c:var(--rest)">${sid === 'pool' ? '≈' : '–'}</div><div><p class="k">${today ? 'Dziś' : esc(DFULL[dowOf(ds)])}</p><h2>${sid === 'pool' ? 'Basen' : 'Dzień wolny'}</h2></div></div>`;
  h += `<p class="meta" style="display:block">${esc(SUB[sid] || '')}</p>`;
  if (sid === 'pool') h += `<button type="button" class="btn ${pdone ? 'sec2' : 'pri'}" data-act="pool" data-ds="${ds}" style="--c:var(--abs)">${icon('check')}${pdone ? 'Basen zaliczony' : 'Oznacz basen jako zrobiony'}</button>`;
  const mL = S.logs[logKey('mob', ds)];
  h += `<button type="button" class="btn ${sid === 'pool' ? 'ghost' : 'pri'}" data-act="${mL && mL.fin ? 'logview' : 'start'}" data-sid="mob" data-ds="${ds}" data-k="${logKey('mob', ds)}" style="--c:var(--legs)">${mL && mL.fin ? 'Mobilność zrobiona · ' + esc(logSummary(mL)) : 'Postawa i mobilność · ok. ' + estMin('mob') + ' min'}</button>`;
  if (today && !(S.logs[logKey('ext', ds)] && isDone(S.logs[logKey('ext', ds)])) && S.xd !== TODAY) h += `<button type="button" class="btn ghost" data-act="focus" data-sid="off" data-ds="${ds}">${icon('target')}Trening wybranej partii</button>`;
  return h + '</div>';
}
function missedList() {
  const out = [], mon = monOf(parseD(TODAY));
  weekDates(mon).forEach((ds) => {
    if (ds >= TODAY || ds < S.start || ds < S.inst) return;
    const s = sesOn(ds);
    if (isTrain(s) && !isDone(S.logs[logKey(s, ds)]) && !S.skip[ds]) {
      const later = weekDates(mon).some((d) => d !== ds && isDone(S.logs[logKey(s, d)]));
      if (!later) out.push([ds, s]);
    }
  });
  return out;
}
function missedHtml() {
  const m = missedList();
  if (!m.length) return '';
  return `<div class="card" style="margin-top:12px;border-color:color-mix(in srgb,var(--warn) 30%,var(--ln))">` + m.map(([ds, s]) => `<div class="inrow" style="gap:12px"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><div style="flex:1;min-width:0"><b style="display:block;font-size:15px">Zaległy: ${esc(TT[s])}</b><small style="color:var(--t2);font-size:13px">zaplanowany na ${esc(DFULL[dowOf(ds)])}, ${dshort(ds)}</small></div>` +
    `<button type="button" class="btn sm sec2" data-act="skipday" data-ds="${ds}">Pomiń</button><button type="button" class="btn sm pri" data-act="dotoday" data-sid="${s}" data-ds="${ds}" style="--c:var(--${TONE[s]})">Dziś</button></div>`).join('<div style="height:10px"></div>') + '</div>';
}
function weekStripHtml(mon) {
  mon = mon || monOf(parseD(TODAY));
  return '<div class="wstrip">' + weekDates(mon).map((ds) => {
    const s = sesOn(ds), d = parseD(ds), L = isTrain(s) || s === 'mob' ? S.logs[logKey(s, ds)] : S.logs[logKey('pool', ds)];
    const done = s === 'off' ? false : isDone(L);
    const miss = isTrain(s) && ds < TODAY && ds >= S.start && ds >= S.inst && !done && !S.skip[ds];
    return `<button type="button" class="wd${isRest(s) && s !== 'mob' ? ' rest' : ''}${ds === TODAY ? ' today' : ''}${done ? ' done' : ''}${miss ? ' miss' : ''}" data-act="day" data-ds="${ds}" style="--c:var(--${TONE[s]})" aria-label="${esc(DFULL[d.getDay()] + ' ' + dshort(ds) + ': ' + TT[s])}"><small>${DN[d.getDay()]}</small><span class="l">${LET[s]}</span><small>${d.getDate()}</small></button>`;
  }).join('') + '</div>';
}
function ringHtml(p, label, tone) {
  const R = 25, C = 2 * Math.PI * R;
  return `<div class="ring" style="--c:var(--${tone || 'acc'})"><svg viewBox="0 0 58 58"><circle class="tr" cx="29" cy="29" r="${R}"/><circle class="pv" cx="29" cy="29" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - clamp(p, 0, 1))).toFixed(1)}"/></svg><b>${label}</b></div>`;
}
function phaseHtml(ph) {
  if (!ph.w) return `<div class="card phase">${ringHtml(0, '0/8')}<div class="dt"><b>${esc(ph.name)}</b><small>${esc(ph.desc)}</small></div></div>`;
  return `<div class="card phase">${ringHtml(ph.wc / 8, ph.wc + '/8')}<div class="dt"><b>Blok ${ph.block}: ${esc(ph.cyc.n)} · ${esc(ph.name)}</b><small>${esc(ph.desc)}${ph.rir ? ' Zapas: ' + ph.rir + ' powt.' : ''}</small></div></div>`;
}
function weekStatsHtml() {
  const days = weekDates(monOf(parseD(TODAY)));
  const logs = Object.values(S.logs).filter((L) => days.includes(L.d) && isTrain(L.s));
  const plan = days.filter((d) => isTrain(sesOn(d))).length;
  const done = logs.filter(isDone).length;
  const sets = logs.reduce((a, L) => a + setsDone(L), 0), min = logs.reduce((a, L) => a + durMin(L), 0), vol = logs.reduce((a, L) => a + volOf(L), 0);
  return `<div class="tiles"><div class="tile"><span>Treningi</span><b class="num">${done}<small>/ ${plan}</small></b><i>w tym tygodniu</i></div><div class="tile"><span>Serie robocze</span><b class="num">${sets}</b><i>ukończone</i></div>` +
    `<div class="tile"><span>Czas</span><b class="num">${min}<small>min</small></b><i>na treningach</i></div><div class="tile"><span>Objętość</span><b class="num">${vol >= 1000 ? fmt(vol / 1000, 1) + '<small>t</small>' : fmt(vol, 0) + '<small>kg</small>'}</b><i>ciężar × powtórzenia</i></div></div>`;
}
function nextHtml() {
  for (let i = 1; i <= 7; i++) {
    const ds = ymd(addD(parseD(TODAY), i)), s = sesOn(ds);
    if (isTrain(s)) return `<div class="list" style="margin-top:12px"><button type="button" class="row press" data-act="preview" data-sid="${s}" data-ds="${ds}"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><span class="dt"><b>${i === 1 ? 'Jutro' : esc(DFULL[dowOf(ds)][0].toUpperCase() + DFULL[dowOf(ds)].slice(1))} · ${esc(TT[s])}</b><small>${tail(esc(sesT(s, ds)), timeOf(s))}</small></span>${icon('chev', 'chev')}</button></div>`;
  }
  return '';
}
RENDER.today = function () {
  const sid = sesOn(TODAY);
  let h = lt(dlong(TODAY), S.prof.name ? 'Cześć, ' + esc(S.prof.name) : 'Dziś', `<button type="button" class="icb press" data-act="tab" data-t="prof" aria-label="Profil">${icon('user')}</button>`);
  // trening dodatkowy ustawiony na dziś: osobna karta na górze, trening z planu zostaje pod nią
  const xt = S.xd === TODAY && sid !== 'ext';
  if (xt) { h += heroHtml(TODAY, 'ext'); if (!S.logs[logKey('ext', TODAY)]) h += `<button type="button" class="btn ghost" data-act="exttoday" data-off="1">Usuń z dzisiaj</button>`; h += `<h3 class="sec">W planie na dziś</h3>`; }
  if (S.prof.hold) h += holdHtml();
  h += heroHtml(TODAY, sid);
  if (!S.prof.hold) h += coachHtml() || recHintHtml(sid);
  h += accNudge();
  h += missedHtml();
  h += `<div class="sech"><h3 class="sec">Ten tydzień</h3><button type="button" class="tbtn" data-act="tab" data-t="plan">Edytuj plan</button></div>`;
  h += weekStripHtml() + phaseHtml(phase());
  if (!S.plan && sid !== 'ext' && !xt) h += `<h3 class="sec">Dodatkowy trening</h3>` + extCardHtml(!S.logs[logKey('ext', TODAY)]);
  h += `<h3 class="sec">Podsumowanie tygodnia</h3>` + weekStatsHtml();
  const nx = nextHtml();
  if (nx) h += `<h3 class="sec">Następny trening</h3>` + nx;
  $('#v-today').innerHTML = h;
};

// ===== karta Plan: tydzień, 8 tygodni, treningi =====
let planSeg = 'week', wOff = 0;
function dayStatus(ds) {
  const s = sesOn(ds), L = isTrain(s) || s === 'mob' ? S.logs[logKey(s, ds)] : S.logs[logKey('pool', ds)];
  if (s !== 'off' && isDone(L)) return ['ok', 'Zrobione'];
  if (ds === TODAY && s !== 'off') return ['now', 'Dziś'];
  if (isTrain(s) && ds < TODAY && ds >= S.start && ds >= S.inst) return S.skip[ds] ? ['', 'Pominięty'] : ['miss', 'Zaległy'];
  return ['', ''];
}
const tail = (a, b) => (b ? b + (a ? ' · ' + a : '') : a); // najpierw godzina, potem opis
function weekListHtml(mon) {
  return '<div class="list">' + weekDates(mon).map((ds) => {
    const s = sesOn(ds), d = parseD(ds), st = dayStatus(ds), ovr = has(S.ovr, ds);
    const sub = isTrain(s) || s === 'mob' ? tail(sesT(s, ds) === TT[s] ? '' : esc(sesT(s, ds)), timeOf(s)) : esc(SUB[s] || '');
    return `<button type="button" class="day press${ds === TODAY ? ' today' : ''}${ds < TODAY ? ' past' : ''}" data-act="day" data-ds="${ds}">` +
      `<span class="dd"><small>${DN[d.getDay()]}</small><b>${d.getDate()}</b></span><div class="badge xs" style="--c:var(--${TONE[s]})">${LET[s]}</div>` +
      `<span class="dt"><b>${esc(TT[s])}${ovr ? ' <span style="color:var(--t3);font-weight:500;font-size:12px">· zmienione</span>' : ''}</b><small>${sub}</small></span>${st[1] ? `<span class="st ${st[0]}">${st[1]}</span>` : icon('chev', 'chev')}</button>`;
  }).join('') + '</div>';
}
let gB = null; // przeglądany blok
function grid8Html(block) {
  const ph = phase(), st = monOf(parseD(S.start)), blockStart = addD(st, (block - 1) * 56);
  let g = '<div class="grid8"><span></span>' + [1, 2, 3, 4, 5, 6, 0].map((i) => `<span class="h">${DN[i]}</span>`).join('');
  for (let w = 0; w < 8; w++) {
    const cur = ph.wc === w + 1 && ph.block === block;
    g += `<span class="w${cur ? ' cur' : ''}">T${w + 1}</span>`;
    for (let i = 0; i < 7; i++) {
      const ds = ymd(addD(blockStart, w * 7 + i)), s = sesOn(ds), stt = dayStatus(ds)[0];
      const rest = isRest(s) && s !== 'mob';
      g += `<button type="button" data-act="day" data-ds="${ds}" class="c${rest ? ' r' : ''}${stt === 'ok' ? ' ok' : ''}${stt === 'miss' ? ' miss' : ''}${ds === TODAY ? ' td' : ''}" style="--c:var(--${TONE[s]})" aria-label="${esc(dshort(ds) + ' ' + TT[s])}">${LET[s]}</button>`;
    }
  }
  return g + '</div>';
}
function yearHtml() {
  const cur = phase().block, st = monOf(parseD(S.start)), b0 = Math.max(1, cur - 1);
  return '<div class="list">' + [...Array(7)].map((_, i) => b0 + i).map((b) => { const c = cycOf(b), a = addD(st, (b - 1) * 56), z = addD(a, 55); return `<button type="button" class="row press" data-act="gblock" data-b="${b}"><span class="chip${b === cur ? ' c' : ''}" style="--c:var(--acc);min-width:62px;justify-content:center">Blok ${b}</span><span class="dt"><b>${c.n}</b><small>${a.getDate()} ${MN[a.getMonth()]} – ${z.getDate()} ${MN[z.getMonth()]} ${z.getFullYear()}</small></span>${b === (gB || cur) ? icon('check') : icon('chev', 'chev')}</button>`; }).join('') + '</div>';
}
function sesCardsHtml() {
  return '<div class="sescards">' + TRAIN.filter((s) => s !== 'dom').concat(P.ses.dom && !S.plan ? 'dom' : [], 'mob').map((s) => `<button type="button" class="sescard press" data-act="preview" data-sid="${s}" style="--c:var(--${TONE[s]})"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><b>${esc(P.ses[s].title)}</b><small>${exCount(s)} ${pl(exCount(s), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${estMin(s)} min</small></button>`).join('') + '</div>';
}
// trening dodatkowy: karta i wybór dnia (nic nie trafia do planu samo)
function extCardHtml(add) {
  const L = S.logs[logKey('ext', TODAY)], fin = L && L.fin, prog = L && !fin && setsDone(L) > 0;
  const plan = Object.keys(S.ovr).filter((d) => d >= TODAY && S.ovr[d] === 'ext').sort()[0];
  const sub = fin ? 'Dziś zrobiony' : prog ? 'W trakcie' : plan ? (plan === TODAY ? 'W planie na dziś' : 'W planie: ' + DFULL[dowOf(plan)] + ', ' + dshort(plan)) : `Oszczędza ręce · ${exCount('ext')} ${pl(exCount('ext'), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${estMin('ext')} min`;
  return `<div class="list"><button type="button" class="row press" data-act="preview" data-sid="ext" data-ds="${TODAY}"><div class="badge s" style="--c:var(--acc)">+</div><span class="dt"><b>${esc(sesT('ext', TODAY))}</b><small>${sub}</small></span>${icon('chev', 'chev')}</button>${add ? `<button type="button" class="row press" data-act="exttoday"><span class="dt"><b style="color:var(--acc)">Dodaj na dziś</b></span>${icon('plus', 'chev')}</button>` : ''}</div>`;
}
function extDaySheet(own) {
  const days = [...Array(14)].map((_, i) => ymd(addD(parseD(TODAY), i))).filter((d) => isRest(sesOn(d)) && !isDone(S.logs[logKey(sesOn(d), d)]));
  openSheet(`<p class="lead">Wybierz dzień bez treningu. Pozostałe treningi zostaną na swoich miejscach.</p>` + (days.length ? '<div class="list">' + days.map((d) => `<button type="button" class="row press" data-act="extset" data-ds="${d}" data-k="${own || ''}"><div class="badge xs" style="--c:var(--rest)">${LET[sesOn(d)]}</div><span class="dt"><b>${d === TODAY ? 'Dziś' : esc(DFULL[dowOf(d)][0].toUpperCase() + DFULL[dowOf(d)].slice(1)) + ', ' + dshort(d)}</b><small>Zamiast: ${esc(TT[sesOn(d)])}</small></span>${icon('chev', 'chev')}</button>`).join('') + '</div>' : '<div class="empty">Brak wolnych dni w najbliższych 2 tygodniach.</div>') + `<p class="foot">Aby cofnąć, stuknij ten dzień w Planie i wybierz „Przywróć domyślny”.</p>`, { title: 'Dodaj do planu' });
}
RENDER.plan = function () {
  const mon = addD(monOf(parseD(TODAY)), wOff * 7), days = weekDates(mon);
  let h = lt('Blok ' + phase(days[0]).block + ' · tydzień ' + (phase(days[0]).wc || '–') + ' · ' + esc(phase(days[0]).name), 'Plan');
  h += `<div class="seg" role="tablist">${[['week', 'Tydzień'], ['g8', 'Rok'], ['ses', 'Treningi'], ['lib', 'Gotowe']].map(([k, n]) => `<button type="button" class="${planSeg === k ? 'on' : ''}" data-act="pseg" data-k="${k}">${n}</button>`).join('')}</div>`;
  if (planSeg === 'week') {
    const lab = wOff === 0 ? 'Ten tydzień' : wOff === 1 ? 'Przyszły tydzień' : wOff === -1 ? 'Poprzedni tydzień' : '';
    h += `<div class="wnav" style="margin-top:16px"><button type="button" data-act="wprev" aria-label="Poprzedni tydzień">${icon('chevL')}</button><span>${lab ? lab + ' · ' : ''}${dshort(days[0])}–${dshort(days[6])}</span><button type="button" data-act="wnext" aria-label="Następny tydzień">${icon('chev')}</button></div>`;
    h += weekListHtml(mon);
    h += '<div class="vbox">' + validate(days).map(([k, t]) => `<div class="vmsg ${k}">${icon(k === 'ok' ? 'check' : k === 'warn' ? 'warn' : 'info')}<span>${esc(t)}</span></div>`).join('') + '</div>';
    h += `<p class="foot">Stuknij dzień, żeby zamienić go z innym albo wstawić trening i przesunąć kolejne dni. Zmiany dotyczą tylko tego tygodnia.</p>`;
    h += `<h3 class="sec">Stały układ tygodnia</h3><div class="list">` + [1, 2, 3, 4, 5, 6, 0].map((i) => `<div class="row"><span class="dt"><b>${DFULL[i][0].toUpperCase() + DFULL[i].slice(1)}</b></span><select class="rin" style="width:auto;padding:0 8px" data-act="tpl" data-d="${i}" aria-label="Trening w ${DFULL[i]}">${ALLS.map((s) => `<option value="${s}"${S.tpl[i] === s ? ' selected' : ''}>${esc(TT[s])}</option>`).join('')}</select></div>`).join('') + '</div>';
    h += `<p class="foot">To domyślny układ każdego tygodnia. Godziny treningów ustawisz w Profilu.</p>`;
  } else if (planSeg === 'g8') {
    const bb = gB || phase().block, cy = cycOf(bb);
    h += `<div class="wnav" style="margin-top:16px"><button type="button" data-act="gblock" data-b="${Math.max(1, bb - 1)}" aria-label="Poprzedni blok">${icon('chevL')}</button><span>Blok ${bb} · ${cy.n}</span><button type="button" data-act="gblock" data-b="${bb + 1}" aria-label="Następny blok">${icon('chev')}</button></div><p class="foot" style="text-align:center;margin:0 0 10px">${cy.d}</p><div class="card">${grid8Html(bb)}</div>`;
    h += `<div class="legend" style="margin:12px 4px 0"><span><i style="background:var(--ok)"></i>zrobione</span><span><i style="background:var(--s3)"></i>zaplanowane</span><span><i style="outline:2px solid var(--acc)"></i>dziś</span></div>`;
    h += `<h3 class="sec">Plan na cały rok</h3>` + yearHtml() + `<p class="foot">Plan nie ma końca: po bloku od razu zaczyna się następny, z innym akcentem i częściowo innymi ćwiczeniami. Co 8. tydzień jest lżejszy, żeby ciało nadrobiło regenerację.</p>`;
    h += `<h3 class="sec">Fazy każdego bloku</h3><div class="list">` + [[1, 2, 'Adaptacja', '2/3 serii, zapas 3–4 powt., dobór ciężarów'], [3, 5, 'Budowa objętości', 'wszystkie serie, zapas 2–3, progresja ciężaru'], [6, 7, 'Intensyfikacja', 'najwyższe ciężary, zapas 1–2'], [8, 8, 'Odciążenie', 'połowa serii, lżej']].map(([a, b, n, d]) => {
      const on = phase().wc >= a && phase().wc <= b;
      return `<div class="row"><span class="chip${on ? ' c' : ''}" style="--c:var(--acc);min-width:62px;justify-content:center">T${a}${b > a ? '–' + b : ''}</span><span class="dt"><b>${n}</b><small>${d}</small></span></div>`;
    }).join('') + '</div>';
  } else if (planSeg === 'lib') { h += libHtml();
  } else {
    h += `<div style="margin-top:16px">${sesCardsHtml()}</div>` + (S.plan ? '' : `<h3 class="sec">Dodatkowy trening</h3>` + extCardHtml()) + owHtml();
    h += `<p class="foot">Każdy trening z planu ma rozgrzewkę, rozciąganie w ruchu przed częścią główną i rozciąganie statyczne na koniec. Każde ćwiczenie w planie ma 6 zamienników.</p>`;
  }
  $('#v-plan').innerHTML = h;
};
function daySheet(ds) {
  const s = sesOn(ds), d = parseD(ds), st = dayStatus(ds);
  let h = `<div class="inrow" style="margin-bottom:12px"><div class="badge" style="--c:var(--${TONE[s]})">${LET[s]}</div><div style="flex:1;min-width:0"><b style="display:block;font-size:17px">${esc(TT[s])}</b><small style="color:var(--t2)">${isTrain(s) || s === 'mob' ? (sesT(s, ds) === TT[s] ? `ok. ${estMin(s, ds)} min` : esc(sesT(s, ds))) : esc(SUB[s] || '')}</small></div>${st[1] ? `<span class="chip">${st[1]}</span>` : ''}</div>`;
  if (isTrain(s) || s === 'mob') h += `<button type="button" class="btn pri" data-act="preview" data-sid="${s}" data-ds="${ds}" style="--c:var(--${TONE[s]})">Otwórz trening</button>` + (ds > TODAY ? '' : st[0] !== 'ok' || !(S.logs[logKey(s, ds)] || {}).fin ? markBtn(s, ds) : S.logs[logKey(s, ds)].q ? `<button type="button" class="btn sec2" data-act="unmark" data-sid="${s}" data-ds="${ds}" style="margin-top:8px">Cofnij zaliczenie</button>` : '');
  else if (s === 'pool') h += `<button type="button" class="btn sec2" data-act="pool" data-ds="${ds}">${S.logs[logKey('pool', ds)] && S.logs[logKey('pool', ds)].fin ? 'Cofnij: basen zaliczony' : 'Oznacz basen jako zrobiony'}</button>`;
  if (ds >= TODAY && st[0] !== 'ok') h += (isTrain(s) ? avoidLine(ds) : '') + `<div class="twob">${isTrain(s) ? `<button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${ds}">${icon('body')}Omiń mięśnie</button>` : ''}<button type="button" class="btn sec2 sm2" data-act="rest" data-ds="${ds}">${icon('moon')}Dzień wolny</button></div>`;
  h += `<h3 class="sec" style="font-size:16px;margin-top:20px">Zamień z innym dniem</h3><div class="list">` + weekDates(monOf(d)).filter((x) => x !== ds).map((x) => {
    const o = sesOn(x);
    return `<button type="button" class="row press" data-act="swapday" data-a="${ds}" data-b="${x}"><span class="dd" style="width:34px;text-align:center;font-weight:700;color:var(--t3);font-size:13px">${DN[dowOf(x)]}</span><div class="badge xs" style="--c:var(--${TONE[o]})">${LET[o]}</div><span class="dt"><b>${esc(TT[o])}</b><small>${dshort(x)}</small></span>${icon('swap', 'chev')}</button>`;
  }).join('') + '</div>';
  h += `<h3 class="sec" style="font-size:16px">Wstaw w ten dzień</h3><p class="foot" style="margin:-4px 0 10px">Wybrany trening trafi na ten dzień, a kolejne przesuną się do najbliższego dnia odpoczynku.</p><div class="chips">` +
    ALLS.map((o) => `<button type="button" class="chip${o === s ? ' c' : ''}" style="--c:var(--${TONE[o]})" data-act="setday" data-ds="${ds}" data-s="${o}">${esc(TT[o])}</button>`).join('') + '</div>';
  if (has(S.ovr, ds)) h += `<button type="button" class="btn ghost" data-act="resetday" data-ds="${ds}" style="margin-top:12px">Przywróć domyślny (${esc(TT[S.tpl[dowOf(ds)]])})</button>`;
  if (st[0] === 'miss') h += `<button type="button" class="btn ghost" data-act="skipday" data-ds="${ds}">Pomiń ten trening</button>`;
  openSheet(h, { title: DFULL[d.getDay()][0].toUpperCase() + DFULL[d.getDay()].slice(1) + ', ' + d.getDate() + ' ' + MN[d.getMonth()] });
}

// ===== gotowe plany wg metod znanych trenerów =====
// Treningi, nazwy, opisy i plakaty są własne. Od autora metody pochodzi tylko ogólna zasada (podział tygodnia, zakres powtórzeń, sposób dokładania), z podpisem i linkiem.
// Ćwiczenie: rola:id:serie:powtórzenia:przerwa[:r = serie wstępne, w = fala 3 tygodni]
const LIBP = [
  { id: 'fala', n: 'Fala', by: 'Jim Wendler', m: '5/3/1', who: 'Były trójboista, autor metody 5/3/1', g: 'sila', lvl: 'start', d: [1, 3, 5], min: 60, c: ['#F2E9D8', '#CE3A1A', '#14213D', '#14213D'], src: 'https://www.jimwendler.com/blogs/jimwendler-com/101065094-5-3-1-for-a-beginner',
    lead: 'Co tydzień mniej powtórzeń i większy ciężar, po trzech tygodniach fala rusza od nowa. Zaczynasz celowo za lekko, dzięki temu długo rośniesz bez ściany.',
    r: ['Tydzień 1 to piątki, tydzień 2 trójki, tydzień 3 serie po 5, 3 i 1.', 'Startuj od ok. 90% tego, co naprawdę podniesiesz. Duma poczeka.', 'Po fali dodaj 2,5 kg w wyciskaniach i 5 kg w przysiadzie i martwym ciągu.'],
    s: [['Przysiad i ławka', 'legs', 'squat:squat_bb:3:5:180:rw hpress:bench_press:3:5:150:rw hpull:row_1arm:3:10–12:75 rear:face_pull:3:15–20:45 cext:plank:3:t40:45'], ['Martwy ciąg i barki', 'back', 'hinge:deadlift:3:5:180:rw vpress:ohp_bb:3:5:150:rw vpull:pulldown_v:3:10–12:75 lunge:split_squat_db:2:10–12:75 cflex:hanging_knee:3:10–15:45'], ['Ławka i przysiad', 'chest', 'hpress:bench_press:3:5:150:rw squat:squat_bb:3:5:180:rw hpull:cable_row:3:10–12:75 tri:pushdown:2:12–15:45 bi:db_curl:2:12–15:45']] },
  { id: 'pietra', n: 'Trzy piętra', by: 'Cody Lefever', m: 'GZCL', who: 'Trójboista i trener, twórca metody GZCL', g: 'sila', lvl: 'start', d: [1, 2, 4, 6], min: 55, c: ['#101B2D', '#F5B82E', '#E9EEF5'], src: 'https://thefitness.wiki/routines/gzclp/',
    lead: 'Każdy trening ma trzy piętra: jedno ciężkie ćwiczenie, jedno średnie i lekkie dodatki. Im lżej, tym więcej powtórzeń, mniej więcej jak 1 do 2 do 3.',
    r: ['Piętro 1: ciężko, 5 serii po 3, długie przerwy.', 'Piętro 2: 3 serie po 10 w innym dużym ruchu.', 'Piętro 3: po 15 i więcej, blisko zmęczenia. Dodawaj ciężar, gdy ostatnia seria idzie lekko.'],
    s: [['Ciężki przysiad', 'legs', 'squat:squat_bb:5:3:180:r ipress:incline_press:3:10:90 hpull:machine_row:3:15–20:60 calf:calf_seated:3:15–20:45'], ['Ciężkie barki', 'shoulder', 'vpress:ohp_bb:5:3:150:r hinge:rdl_bb:3:10:120 vpull:pulldown:3:15–20:60 cflex:cable_crunch:3:12–15:45'], ['Ciężka ławka', 'chest', 'hpress:bench_press:5:3:150:r squat:leg_press:3:10:120 rear:rear_delt:3:15–20:45 tri:oh_tri:3:15–20:45'], ['Ciężki martwy ciąg', 'back', 'hinge:deadlift:5:3:180:r vpress:ohp_db:3:10:90 vpull:pulldown_under:3:15–20:60 bi:cable_curl:3:15–20:45']] },
  { id: 'sztanga', n: 'Pierwsza sztanga', by: 'Mark Rippetoe', m: 'Progresja liniowa', who: 'Trener siły, autor „Starting Strength”', g: 'sila', lvl: 'start', d: [1, 3, 5], min: 60, c: ['#C9D6DF', '#1E2022', '#E4572E'], src: 'https://startingstrength.com/get-started/programs',
    lead: 'Mało ćwiczeń, za to na każdym treningu trochę ciężej. Dla osób, które zaczynają i chcą szybko nauczyć się podstaw.',
    r: ['Przysiad jest na każdym treningu, bo uczy najwięcej.', 'Dodaj 2,5 kg, gdy wszystkie serie wyjdą czysto. W wyciskaniach wystarczy 1–2 kg.', 'Gdy trzy razy z rzędu utkniesz, zdejmij 10% i idź w górę jeszcze raz.'],
    s: [['Przysiad, ławka, ciąg', 'legs', 'squat:squat_bb:3:5:180:r hpress:bench_press:3:5:180:r hinge:deadlift:1:5:180:r cext:plank:3:t30:45'], ['Przysiad, barki, drążek', 'shoulder', 'squat:squat_bb:3:5:180:r vpress:ohp_bb:3:5:180:r vpull:chinup_assist:3:6–8:120 low:back_ext:3:10–12:60'], ['Przysiad, ławka, wiosło', 'chest', 'squat:squat_bb:3:5:180:r hpress:bench_press:3:5:180:r hpull:row_bb:3:6–8:120 cflex:hanging_knee:3:10–12:45']] },
  { id: 'piatki', n: 'Piątki', by: 'Reg Park', m: '5 × 5', who: 'Trzykrotny Mr. Universe, idol młodego Arnolda', g: 'masa', lvl: 'mid', d: [1, 3, 5], min: 70, c: ['#C8341C', '#FFF3E0', '#3A0D08'], src: 'https://www.muscleandstrength.com/node/49409',
    lead: 'Pięć serii po pięć w kilku wielkich ćwiczeniach, całe ciało trzy razy w tygodniu. Siła i masa bez rozdrabniania się.',
    r: ['Dwie pierwsze serie rozgrzewają, trzy ostatnie są tym samym ciężarem roboczym.', 'Zrobisz 3 × 5 bez straty techniki: następnym razem więcej na sztandze.', 'Między trzema ciężkimi seriami odpoczywaj 3–5 minut.'],
    s: [['Piątki: przysiad i ławka', 'legs', 'low:back_ext:3:10:60 squat:squat_bb:5:5:180:r hpress:bench_press:5:5:180:r hpull:row_bb:3:8–10:90 calf:calf:3:15–20:45'], ['Piątki: ciąg i barki', 'back', 'hinge:deadlift:5:5:180:r vpress:ohp_bb:5:5:150:r vpull:pullup:3:6–10:90 bi:ezcurl:3:8–10:60 cext:ab_wheel:3:8–12:45'], ['Piątki: przód i skos', 'chest', 'low:back_ext:3:10:60 squat:front_squat:5:5:180:r ipress:incline_bb:5:5:150:r hpull:tbar_row:3:8–10:90 tri:skull:3:8–10:60']] },
  { id: 'bieguny', n: 'Dwa bieguny', by: 'Brandon Campbell', m: 'PHUL', who: 'Edukator siłowy, twórca układu PHUL', g: 'masa', lvl: 'mid', d: [1, 2, 4, 5], min: 65, c: ['#1B1B3A', '#FF5E5B', '#D8F3FF'], src: 'https://www.muscleandstrength.com/workouts/phul-workout',
    lead: 'Dwa dni ciężkie i dwa dni na objętość. Góra i dół wracają dwa razy w tygodniu, za każdym razem z innej strony.',
    r: ['W dni siłowe myśl o ciężarze: 3–6 powtórzeń i pełny odpoczynek.', 'W dni masowe myśl o mięśniu: 8–15 powtórzeń, krócej.', 'Najpierw dobij do górnej granicy powtórzeń, potem dodaj ciężar.'],
    s: [['Góra: siła', 'chest', 'hpress:bench_press:4:3–5:180:r hpull:row_bb:4:3–5:150:r vpress:ohp_db:3:5–8:120 vpull:pulldown:3:6–8:90 bi:ezcurl:2:6–10:60 tri:skull:2:6–10:60'], ['Dół: siła', 'legs', 'squat:squat_bb:4:3–5:180:r hinge:deadlift:3:3–5:180:r lunge:split_squat_db:3:8–10:90 kflex:leg_curl:3:6–10:75 calf:calf:4:8–10:45'], ['Góra: objętość', 'back', 'ipress:incline_press:4:8–12:90 hpull:cable_row:4:8–12:90 fly:cable_fly:3:12–15:60 vpull:pullover:3:10–15:60 side:lateral_raise:4:12–15:45 bi:incline_curl:3:10–12:45 tri:pushdown:3:10–15:45'], ['Dół: objętość', 'legs', 'squat:hack_squat:4:8–12:120:r hinge:rdl_bb:3:8–12:105 kext:leg_extension:3:12–15:60 kflex:leg_curl_seated:3:12–15:60 glute:hip_thrust:3:10–12:75 calf:calf_seated:4:12–15:45']] },
  { id: 'fronty', n: 'Pięć frontów', by: 'Layne Norton', m: 'PHAT', who: 'Doktor nauk żywieniowych, kulturysta i trójboista', g: 'masa', lvl: 'pro', adv: 1, d: [1, 2, 4, 5, 6], min: 60, c: ['#0E3B2E', '#E9FF70', '#F4F1DE'], src: 'https://biolayne.com/articles/training/phat-power-hypertrophy-adaptive-training/',
    lead: 'Dwa dni siłowe otwierają tydzień, trzy dni objętości go domykają. Dni objętości zaczynają się szybkimi, lekkimi trójkami. Dużo pracy, dla osób ze stażem.',
    r: ['W dniach siłowych 3–5 powtórzeń w głównym ćwiczeniu.', 'Szybkie trójki robisz z ok. 65–70% ciężaru z dnia siłowego i każde powtórzenie ma być dynamiczne.', 'Zmęczenie narasta. Lżejszy ósmy tydzień jest obowiązkowy, nie opcjonalny.'],
    s: [['Góra: ciężko', 'back', 'hpull:row_bb:3:3–5:180:r hpress:db_bench:3:3–5:180:r vpull:pullup:2:6–10:120 vpress:ohp_machine:3:6–10:90 bi:ezcurl:3:6–10:60 tri:close_bench:3:6–10:75'], ['Dół: ciężko', 'legs', 'squat:squat_bb:3:3–5:210:r hinge:rdl_bb:3:5–8:150:r squat:leg_press:2:6–10:120 kflex:leg_curl:2:6–10:75 calf:calf:3:6–10:60'], ['Plecy i barki: objętość', 'shoulder', 'hpull:machine_row:5:3:60 vpull:pulldown_wide:3:8–12:75 hpull:cable_row:3:8–12:75 side:lateral_raise:3:12–20:45 rear:rear_delt:3:12–20:45 vpress:arnold:3:8–12:75'], ['Nogi: objętość', 'legs', 'squat:smith_squat:5:3:75 squat:leg_press:3:10–15:90 kext:leg_extension:3:15–20:60 kflex:leg_curl_seated:3:12–15:60 glute:hip_thrust:3:8–12:90 calf:calf_seated:4:12–15:45'], ['Klatka i ręce: objętość', 'chest', 'hpress:bench_press:5:3:60:r ipress:incline_press:3:8–12:75 fly:cable_fly:3:12–15:60 bi:preacher:3:8–12:60 bi:hammer:2:12–15:45 tri:oh_tri:3:8–12:60 tri:pushdown_bar:2:12–15:45']] },
  { id: 'zlota', n: 'Złota era', by: 'Arnold Schwarzenegger', m: 'Podział na przeciwne partie', who: 'Siedmiokrotny Mr. Olympia', g: 'masa', lvl: 'pro', adv: 1, d: [1, 2, 3, 4, 5, 6], min: 60, c: ['#F2A516', '#7A1F0B', '#FFF1CF'], src: 'https://legionathletics.com/arnold-split',
    lead: 'Klatka z plecami, barki z rękami, osobno nogi, a potem wszystko drugi raz. Wysoka objętość w duchu lat siedemdziesiątych, tu przycięta do rozsądnych rozmiarów.',
    r: ['Łącz przeciwne partie: gdy jedna pracuje, druga odpoczywa.', 'Pierwsza połowa tygodnia cięższa, druga lżejsza i z większą liczbą powtórzeń.', 'Sześć treningów wymaga snu i jedzenia. Gdy ich brakuje, wybierz plan na cztery dni.'],
    s: [['Klatka i plecy, ciężej', 'chest', 'hpress:bench_press:4:6–10:120:r vpull:pullup:4:6–10:90 ipress:incline_bb:3:8–10:90 hpull:tbar_row:3:8–10:90 fly:db_fly_flat:3:10–12:60 cflex:hanging_knee:3:12–15:30'], ['Barki i ręce, ciężej', 'shoulder', 'vpress:ohp_bb:4:6–10:120:r side:lateral_raise:4:10–12:45 bi:bb_curl:3:8–10:60 tri:close_bench:3:8–10:75 bi:incline_curl:3:10–12:45 tri:oh_tri_db:3:10–12:45'], ['Nogi, ciężej', 'legs', 'squat:squat_bb:4:6–10:150:r hinge:rdl_bb:3:8–10:120:r lunge:walking_lunge:3:10–12:75 kflex:leg_curl:3:10–12:60 calf:calf:5:12–15:45'], ['Klatka i plecy, lżej', 'back', 'ipress:incline_press:4:10–12:75 hpull:cable_row:4:10–12:75 fly:cable_fly:3:12–15:45 vpull:db_pullover:3:12–15:60 cext:ab_wheel:3:10–12:45'], ['Barki i ręce, lżej', 'arms', 'vpress:arnold:3:10–12:75 rear:rear_delt:4:12–15:45 side:cable_lateral:3:12–15:45 bi:concentration_curl:3:12–15:45 tri:pushdown:3:12–15:45 bi:reverse_curl:2:12–15:45'], ['Nogi, lżej', 'legs', 'squat:front_squat:3:8–12:120:r kext:leg_extension:4:12–15:60 kflex:leg_curl_seated:4:12–15:60 low:back_ext:3:12–15:60 calf:calf_seated:4:15–20:45']] },
  { id: 'jedna', n: 'Jedna seria', by: 'Dorian Yates', m: 'Krew i pot, mała objętość', who: 'Sześciokrotny Mr. Olympia', g: 'masa', lvl: 'pro', adv: 1, d: [1, 2, 4, 6], min: 45, c: ['#17181A', '#F4F4F2', '#C4161C'], src: 'https://www.setforset.com/blogs/news/dorian-yates-blood-and-guts',
    lead: 'Rozgrzewasz się porządnie, a potem robisz jedną serię, po której nie ma już nic do dodania. Krótko, ciężko i z długim odpoczynkiem między treningami.',
    r: ['Serie wstępne są do połowy wysiłku. Liczy się ta jedna.', 'Opuszczaj ciężar wolno, 3–4 sekundy.', 'Do upadku tylko na maszynach i wyciągach. Przy wolnej sztandze zostaw jedno powtórzenie albo miej asekurację.'],
    s: [['Klatka i biceps', 'chest', 'ipress:incline_press:2:6–8:180:r hpress:chest_press_m:1:6–8:150:r fly:cable_fly:1:10–12:120 bi:incline_curl:1:6–8:120 bi:preacher_m:1:8–10:90 cflex:cable_crunch:2:12–15:60'], ['Nogi', 'legs', 'kext:leg_extension:1:12–15:120 squat:leg_press:2:10–12:210:r squat:hack_squat:1:8–10:180:r kflex:leg_curl:1:8–10:120 hinge:db_rdl:1:8–10:120 calf:calf:2:10–12:90'], ['Plecy', 'back', 'vpull:machine_pullover:1:8–12:150 vpull:pulldown_under:2:8–10:150:r hpull:machine_row:1:8–10:150:r hpull:cable_row_1arm:1:8–10:120 rear:rear_delt:1:10–12:90 low:back_ext:1:10–15:90'], ['Barki i triceps', 'shoulder', 'vpress:ohp_machine:2:8–10:150:r side:lateral_machine:1:10–12:120 side:cable_lateral:1:12–15:90 tri:pushdown_bar:1:10–12:120 tri:oh_tri_1arm:1:10–12:90 trap:shrug_bb:1:10–12:90']] },
  { id: 'minimum', n: 'Minimum', by: 'Mike Mentzer', m: 'Heavy Duty', who: 'Mr. Universe z maksymalną notą, teoretyk treningu HIT', g: 'masa', lvl: 'mid', adv: 1, d: [1, 4, 6], min: 35, c: ['#DAD7CD', '#22333B', '#EAAC8B'], src: 'https://legionathletics.com/mike-mentzer-workout-routine',
    lead: 'Najmniejsza dawka, która jeszcze działa: kilka ćwiczeń, po jednej bardzo ciężkiej serii. Dobry, gdy masz mało czasu albo wolno się regenerujesz.',
    r: ['Jedna seria, prawie do upadku, wolno i bez szarpania.', 'Jeśli dwa razy z rzędu nie idzie do przodu, dodaj dzień odpoczynku, nie serię.', 'Uczciwie: badania częściej wskazują, że więcej serii daje więcej masy. To plan na oszczędność czasu.'],
    s: [['Klatka i plecy', 'chest', 'fly:cable_fly:1:8–12:60 ipress:incline_machine:1:6–10:150:r vpull:pulldown_under:1:6–10:150:r hpull:hammer_row:1:8–10:120 low:back_ext:1:10–15:60'], ['Nogi i brzuch', 'legs', 'kext:leg_extension:1:10–15:60 squat:leg_press:1:8–12:180:r kflex:leg_curl_seated:1:8–12:120 calf:calf_press:1:12–20:90 cflex:cable_crunch:1:12–20:60'], ['Barki i ręce', 'arms', 'side:lateral_machine:1:8–12:90 rear:rear_delt:1:8–12:90 vpress:ohp_machine:1:6–10:120:r bi:machine_curl:1:6–10:120 tri:pushdown_bar:1:8–12:90 tri:dips_m:1:6–10:90']] },
  { id: 'setka', n: 'Setka', by: 'Charles Poliquin', m: '10 × 10', who: 'Trener olimpijczyków, spopularyzował niemiecki trening objętościowy', g: 'masa', lvl: 'mid', adv: 1, d: [1, 3, 5], min: 60, c: ['#2F5DFF', '#FFFFFF', '#FFD400'], src: 'https://www.bodybuilding.com/fun/build-max-muscle-with-german-volume-training.html',
    lead: 'Dziesięć serii po dziesięć w jednym głównym ćwiczeniu, zawsze tym samym ciężarem. Pierwsze serie są łatwe, ostatnich nie zapomnisz.',
    r: ['Weź ciężar, który podniesiesz ok. 20 razy, czyli mniej więcej 60% maksimum.', 'Przerwy 60–90 sekund, pilnuj zegarka.', 'Ciężar rośnie dopiero, gdy wyjdzie pełne 10 × 10. Po 4–6 tygodniach zmień plan.'],
    s: [['Setka w wyciskaniu', 'chest', 'hpress:bench_press:10:10:90:r hpull:row_chest:4:10:75 fly:cable_fly:3:12–15:60 rear:face_pull:3:15–20:45'], ['Setka w przysiadzie', 'legs', 'squat:smith_squat:10:10:90:r kflex:leg_curl:4:10:75 calf:calf:3:15–20:45 cflex:hanging_knee:3:12–15:45'], ['Setka w ściąganiu', 'back', 'vpull:pulldown:10:10:90 vpress:ohp_db:4:10:75 bi:db_curl:3:10–12:45 tri:oh_tri:3:10–12:45']] },
  { id: 'kierunki', n: 'Trzy kierunki', by: 'Bret Contreras', m: 'Zasada trzech części', who: 'Doktor biomechaniki sportu, spopularyzował hip thrust', g: 'masa', lvl: 'start', d: [1, 3, 5], min: 60, c: ['#FFB3C7', '#5A0F3C', '#FF4D2E'], src: 'https://bretcontreras.com/the-glute-guys-secrets-the-art-of-glute-building-part-ii-programming/',
    lead: 'Pośladki pracują w trzech kierunkach: w górę, w przód i w bok. Każdy trening zbiera po trochu z każdego, a góra ciała dostaje solidne minimum.',
    r: ['Jedna trzecia serii pionowo, jedna trzecia poziomo, jedna trzecia w bok.', 'Na górze ruchu zatrzymaj napięcie na sekundę.', 'Tylko część serii blisko upadku. Ruchy w bok zniosą więcej, przysiady mniej.'],
    s: [['Mocno w przód', 'legs', 'glute:hip_thrust:4:6–10:120:r squat:goblet:3:8–12:90 abd:hip_abduction_m:3:15–25:45 hpull:cable_row:3:8–12:75 hpress:db_bench:2:8–12:75'], ['Mocno w górę', 'legs', 'squat:squat_bb:3:6–10:150:r hinge:db_rdl:3:8–12:105 glute:glute_kickback_cable:3:12–15:60 abd:side_abduction:3:15–25:45 vpull:pulldown:3:8–12:75'], ['Mocno w bok', 'legs', 'abd:hip_abduction_m:4:12–20:60 glute:hip_thrust:4:10–15:90 lunge:bulgarian_split:3:8–12:90 vpress:ohp_db:3:8–12:75 cext:plank:3:t30:45']] },
  { id: 'trojka', n: 'Pchaj, ciągnij, nogi', by: 'Metallicadpa', m: 'PPL z Reddita', who: 'Użytkownik r/Fitness, którego plan stał się klasykiem', g: 'masa', lvl: 'mid', d: [1, 2, 3, 4, 5, 6], min: 60, c: ['#5B2A86', '#F9F871', '#FF7AA2'], src: 'https://www.liftosaur.com/programs/metallicadpappl',
    lead: 'Trzy rodzaje treningu, każdy dwa razy. Prosty do zapamiętania, a partie, które pracują razem, razem też odpoczywają.',
    r: ['Pierwsze ćwiczenie dnia jest ciężkie, reszta po 8–12 i więcej.', 'W drugiej połowie tygodnia główne ćwiczenie się zmienia, żeby nic nie było przeciążone.', 'Wypadł dzień? Zrób następny w kolejce, nie nadrabiaj dwóch naraz.'],
    s: [['Pchanie 1', 'chest', 'hpress:bench_press:4:5–8:150:r vpress:ohp_db:3:8–12:90 ipress:incline_press:3:8–12:90 side:lateral_raise:3:15–20:45 tri:pushdown:3:8–12:60'], ['Ciąganie 1', 'back', 'hinge:deadlift:3:5:180:r vpull:pulldown:3:8–12:75 hpull:cable_row:3:8–12:75 rear:face_pull:4:15–20:45 bi:hammer:3:8–12:60'], ['Nogi 1', 'legs', 'squat:squat_bb:4:5–8:180:r hinge:rdl_bb:3:8–12:120 squat:leg_press:3:8–12:105 kflex:leg_curl:3:8–12:60 calf:calf:4:8–12:45'], ['Pchanie 2', 'shoulder', 'vpress:ohp_bb:4:5–8:150:r hpress:db_bench:3:8–12:90 fly:cable_fly:3:12–15:60 side:cable_lateral:3:15–20:45 tri:oh_tri:3:8–12:60'], ['Ciąganie 2', 'back', 'hpull:row_bb:4:5–8:150:r vpull:pullup:3:6–10:90 hpull:row_chest:3:10–12:75 rear:rear_delt:3:15–20:45 bi:ezcurl:3:8–12:60'], ['Nogi 2', 'legs', 'squat:front_squat:3:6–10:150:r lunge:bulgarian_split:3:8–12:90 kext:leg_extension:3:12–15:60 kflex:leg_curl_seated:3:12–15:60 calf:calf_seated:4:12–15:45']] },
  { id: 'zelazo', n: 'Bez żelaza', by: 'Społeczność r/bodyweightfitness', m: 'Masa własnego ciała', who: 'Kalistenika dla zwykłych ludzi', g: 'zdrowie', lvl: 'start', home: 1, d: [1, 3, 5], min: 45, c: ['#BFE3C0', '#1D3B2A', '#FF6B35'], src: 'https://www.reddit.com/r/bodyweightfitness/wiki/kb/recommended_routine/',
    lead: 'Całe ciało trzy razy w tygodniu, w domu. Gdy wariant robi się łatwy, nie dokładasz ciężaru, tylko przechodzisz do trudniejszego.',
    r: ['Wybierz wariant, który zrobisz 5–8 razy czysto.', 'Trzy serie po 8 bez walki: czas na trudniejszy zamiennik z listy.', 'Drążek lub kółka bardzo pomagają. Zaznacz je w Profilu w „Sprzęt w domu”.'],
    s: [['Ciągnij i przysiadaj', 'back', 'vpull:pullup_band:3:5–8:90 lunge:split_squat_bw:3:8–12:60 hpress:pushup:3:6–12:60 low:superman_hold:3:10–15:45 cext:plank:3:t40:45'], ['Pchaj i zginaj', 'chest', 'hpress:pushup_incline:3:8–12:75 hpull:inv_row:3:5–8:90 glute:sl_bridge_hug:3:8–12:60 squat:air_squat:3:12–20:60 cext:side_plank:3:t25:45'], ['Wszystko po trochu', 'legs', 'squat:cossack:3:6–10:75 vpull:prone_lat_pull:3:10–15:60 tri:close_pushup:3:5–10:75 kflex:towel_leg_curl:3:6–10:60 cflex:hip_lift_vertical:3:8–12:45']] }
];
const LGO = { sila: 'Siła', masa: 'Masa', zdrowie: 'Sprawność' }, LLV = { start: 'Od zera', mid: 'Po kilku miesiącach', pro: 'Dla doświadczonych' }, LVO = { start: 0, mid: 1, pro: 2 };
const libOf = (id) => LIBP.find((x) => x.id === id);
const libItems = (s) => s.split(' ').map((x) => { const q = x.split(':'); return { r: q[0], id: q[1], n: +q[2], rx: q[3], rest: +q[4], f: q[5] || '' }; });
// ---------- plakaty: płaskie figury policzone z zasady planu, bez zdjęć i cudzych znaków ----------
const ART = {
  fala: (a, b, c) => [[5, 10, 40, c], [3, 19, 84, b], [1, 50, 164, b]].map(([n, r, y, f]) => [...Array(n)].map((_, i) => `<circle cx="${120 + (i - (n - 1) / 2) * r * 2.6}" cy="${y}" r="${r}" fill="${f}"/>`).join('')).join(''),
  pietra: (a, b, c) => `<path fill="${b}" d="M86 54h68v46H86z"/><path fill="${c}" d="M52 108h64v46H52zM124 108h64v46h-64z"/><path fill="none" stroke="${c}" stroke-width="3" d="M19.500 163.500h61v43h-61zM89.500 163.500h61v43h-61zM159.500 163.500h61v43h-61z"/>`,
  sztanga: (a, b, c) => `<path fill="${b}" d="M0 132h240v8H0z"/><path fill="${b}" d="M44 68h22v136H44z"/><path fill="${c}" d="M74 92h14v88H74z"/>`,
  piatki: (a, b, c) => [...Array(25)].map((_, i) => `<circle cx="${40 + i % 5 * 40}" cy="${52 + Math.floor(i / 5) * 40}" r="15" fill="${i > 9 ? b : 'none'}" stroke="${b}" stroke-width="3"/>`).join(''),
  bieguny: (a, b, c) => `<path fill="${b}" d="M0 0h120v240H0z"/><path fill="${a}" d="M22 62h76v56H22zM22 128h76v56H22z"/>` + [...Array(28)].map((_, i) => `<circle cx="${143 + i % 4 * 24}" cy="${56 + Math.floor(i / 4) * 22}" r="6" fill="${c}"/>`).join(''),
  fronty: (a, b, c) => `<path fill="${b}" d="M18 44h46v172H18zM72 70h46v146H72z"/>` + [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => `<path fill="${c}" d="M${130 + i * 34 + j * 7} ${96 - i * 22}h4v${120 + i * 22}h-4z"/>`).join('')).join(''),
  zlota: (a, b, c) => [...Array(13)].map((_, i) => `<path fill="${b}" transform="rotate(${-90 + i * 15} 120 212)" d="M117 20l6 0l7 90h-20z"/>`).join('') + `<path fill="${c}" d="M48 212a72 72 0 0 1 144 0z"/><path fill="${b}" d="M0 212h240v6H0z"/>`,
  jedna: (a, b, c) => [0, 1, 2, 4, 5].map((i) => `<path fill="none" stroke="${b}" stroke-opacity=".28" stroke-width="2" d="M${21 + i * 34} ${150 - (i < 3 ? i * 18 : 30)}h24V216h-24z"/>`).join('') + `<path fill="${c}" d="M122 32h26v184h-26z"/>`,
  minimum: (a, b, c) => `<circle cx="120" cy="128" r="82" fill="none" stroke="${b}" stroke-width="2"/><circle cx="120" cy="46" r="13" fill="${b}"/><path stroke="${b}" stroke-width="2" d="M120 128V46"/><circle cx="120" cy="128" r="5" fill="${b}"/>`,
  setka: (a, b, c) => [...Array(100)].map((_, i) => `<path fill="${i === 99 ? c : b}" d="M${31 + i % 10 * 18} ${40 + Math.floor(i / 10) * 18}h13v13h-13z"/>`).join(''),
  kierunki: (a, b, c) => `<path fill="${b}" d="M104 130V76H82l38-44 38 44h-22v54z"/><path fill="${c}" d="M110 140v-0h54v-22l44 38-44 38v-22h-54z"/><path fill="none" stroke="${b}" stroke-width="5" d="M96 140L48 196M48 168v28h28"/>`,
  trojka: (a, b, c) => `<path fill="${b}" d="M24 44h60l46 42-46 42H24l46-42z"/><path fill="${c}" d="M216 88h-60l-46 42 46 42h60l-46-42z"/><path fill="${b}" d="M36 150v28l42 40 42-40v-28l-42 40z"/>`,
  zelazo: (a, b, c) => `<path fill="${b}" d="M0 46h240v9H0z"/><path fill="none" stroke="${b}" stroke-width="4" d="M84 55v76M156 55v76"/><circle cx="84" cy="158" r="27" fill="none" stroke="${c}" stroke-width="10"/><circle cx="156" cy="158" r="27" fill="none" stroke="${c}" stroke-width="10"/>`
};
const artSvg = (L) => `<svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART[L.id](...L.c)}</svg>`;
// ---------- złożenie planu ----------
function libAns(L, days) {
  const u = S.plan ? S.plan.ans : { sex: S.prof.sex || 'm', age: num(S.prof.a) || 25, h: num(S.prof.h) || 175, w: latestBody('w') || 75, lvl: S.prof.lvl || 'mid', kit: S.prof.kit || [], seed: 7 };
  const q = normAns(Object.assign({}, u)), a = normAns(Object.assign({}, JSON.parse(JSON.stringify(u)), { days: days || L.d, min: L.min, goal: L.g, place: L.home ? 'home' : 'gym', homeDays: [], prio: [], prioM: [], less: [], pace: 'mid' }));
  a.lvl0 = q.lvl; if (!a.youth && !a.gentle && LVO[L.lvl] > LVO[a.lvl]) a.lvl = L.lvl; a.soft = a.youth || a.gentle; return a;
}
function libBlock(L) { // kiedy planu nie wolno włączyć
  const a = libAns(L); if (S.prof.hold) return 'Najpierw potrzebna jest zgoda lekarza. Zaznaczysz ją w zakładce Dziś.';
  if (L.adv && a.youth) return 'Ten plan jest dla dorosłych. Przed osiemnastką lepiej rosnąć na spokojniejszych planach, np. „Pierwsza sztanga” albo „Trzy kierunki”.';
  if (L.adv && a.gentle) return 'Przy Twoich odpowiedziach o zdrowiu lub przerwie w treningu ten plan jest za ciężki. Wybierz spokojniejszy.'; return '';
}
function makeLib(L, days) {
  const a = libAns(L, days), home = !!L.home, kit = home ? new Set(a.kit) : GYMKIT, slots = {}, ses = {}, tpl = {}, chg = [], miss = [], all = new Set();
  L.s.forEach(([title, tone, str], i) => {
    const key = LETS[i], pre = 'g' + key + (home ? 'h' : ''), I = libItems(str), used = new Set(), M = [];
    for (const x of I) { const ok = exSafe(x.id, a) && kitOk(P.ex[x.id], kit) && !used.has(x.id); let id = x.id; if (!ok) { const mine = new Set(I.map((y) => y.id)), q = rolePool(x.r, a, kit, home).concat(rolePool(x.r, a, kit, home, 1)).find((y) => !used.has(y[1]) && !mine.has(y[1])); if (!q) { miss.push(x.id); continue; } id = q[1]; chg.push([x.id, id]); } used.add(id); M.push(Object.assign({}, x, { id })); }
    const st = { all, def: new Set(), ses: new Set(used), miss: [] }, main = [];
    M.forEach((x, j) => {
      const e0 = P.ex[x.id], lo0 = a.soft ? 8 : 1, dose = (id) => { const e = P.ex[id]; let rx = x.rx; if (e.t === 'time') rx = e0.t === 'time' ? x.rx[0] === 't' ? x.rx : 't30' : 't30'; else if (rx[0] === 't') rx = '10–15'; const r = parseRx(rx); if (!r.time && (r.lo < lo0 || r.lo < 6 && id !== x.id && (e.sd || !isCompound(e) || e.t !== 'kg'))) rx = '8–10'; return [id, a.soft ? Math.min(x.n, 4) : x.n, rx]; };
      st.ses.delete(x.id); const pool = [[99, x.id, 1]].concat(rolePool(x.r, a, kit, home).filter((y) => y[1] !== x.id)); let ids = pick7(pool, st); if (!ids) ids = pick7([[99, x.id, 1]].concat(rolePool(x.r, a, kit, home, 1).filter((y) => y[1] !== x.id)), st); if (!ids) ids = [x.id];
      const sl = pre + '_ma' + j; slots[sl] = { o: ids.map(dose), rest: x.rest, role: x.r, lib: 1, ramp: x.f.includes('r') && e0.t === 'kg' ? 1 : 0 }; if (x.f.includes('w') && !a.soft && e0.t === 'kg') slots[sl].wave = [[3, '5'], [3, '3'], [3, '1–5']]; main.push(sl); ids.forEach((id) => st.ses.add(id));
    });
    st.keep = [...st.ses]; st.groups = [...new Set(M.map((x) => ROLE[x.r].g))]; const S0 = buildSes(key, [], { t: title, tone }, a, st, kit, home, slots); S0.main = main; S0.groups = st.groups; S0.note = L.r[i % L.r.length]; ses[key] = S0; tpl[a.days[i]] = key; });
  for (const d of [1, 2, 3, 4, 5, 6, 0]) if (!(d in tpl)) tpl[d] = 'off';
  const p = { type: 'gen', v: 2, lib: L.id, made: TODAY, ans: a, ses, slots, tpl, miss, chg, days: a.days.length, fit: 1, lim: [] }; p.vol = planVol(p); p.mv = planMV(p); p.W = p.mv; p.split = L.m;
  p.why = [['Metoda', `${L.m}, ${L.by}. ${L.lead}`]].concat(L.r.map((x, i) => ['Zasada ' + (i + 1), x]), chg.length ? [['Dopasowanie', `${chg.length} ${pl(chg.length, 'ćwiczenie zamienione', 'ćwiczenia zamienione', 'ćwiczeń zamienionych')} ze względu na Twoje odpowiedzi lub sprzęt.`]] : []); return p;
}
// ---------- włączanie i powrót ----------
function useLib(L, days) {
  const p = makeLib(L, days), cur = S.plan; if (!cur || !cur.lib) S.planBase = { plan: cur || null, tpl: Object.assign({}, S.tpl), ovr: Object.assign({}, S.ovr), swap: Object.assign({}, S.swap), avoid: Object.assign({}, S.avoid), lock: S.prof.lock || 0 };
  usePlan(p, 0); save(); closeAll(); refreshAll(); showTab('today'); toast(`Plan „${L.n}” włączony`);
}
async function baseBack() {
  const b = S.planBase, keep = S.planPrev, cur = S.plan; if (!b) return; if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); return; } S.planPrev = b; await planBack(); if (S.plan === cur) { S.planPrev = keep; return; }
  for (const d in b.ovr || {}) if (d >= TODAY) S.ovr[d] = b.ovr[d]; for (const k in b.swap || {}) if (/\|g[A-F]h?_/.test(k)) S.swap[k] = b.swap[k]; for (const d in b.avoid || {}) if (d >= TODAY) S.avoid[d] = b.avoid[d]; if (b.lock) S.prof.lock = 1; delete S.planBase; applyPlan(); save(); refreshAll();
}
// ---------- mocny brzuch: pojedyncze treningi do zrobienia dziś albo w wybrany dzień ----------
const ABSP = [
  { id: 'stal', n: 'Stal', by: 'Nasz układ', m: 'Z ciężarem', min: 35, lvl: 'mid', c: ['#D5DBE1', '#191B1F', '#E0431B'], lead: 'Brzuch trenowany jak każdy inny mięsień: z oporem, w umiarkowanych powtórzeniach i z dokładaniem kilogramów.', r: ['Zwijaj żebra do miednicy, nie ciągnij rękami.', 'Gdy zrobisz górną granicę we wszystkich seriach, dołóż najmniejszy krążek.'], it: 'cable_crunch:4:8–12:75 hanging_knee:4:8–12:75 ab_wheel:3:8–10:75 cable_chop:3:10–12:45 suitcase_carry:3:t40:45' },
  { id: 'zwis', n: 'Zwis', by: 'Nasz układ', m: 'Drążek i ławka', min: 35, lvl: 'mid', c: ['#FFC93C', '#1F2A44', '#D7263D'], lead: 'Najtrudniejsza dla większości część: podwijanie miednicy od dołu. Zaczynasz w zwisie, kończysz na ławce.', r: ['Ruch kończy się podwinięciem miednicy, a nie samym uniesieniem kolan.', 'Opuszczaj nogi 3 sekundy, bez bujania.'], it: 'hanging_knee:5:8–12:75 rev_crunch_decline:4:10–12:60 leg_lower_bench:3:8–12:60 side_hipdip:3:12–15:30 plank:3:t45:45' },
  { id: 'skosy', n: 'Skosy', by: 'Nasz układ', m: 'Rotacja i antyrotacja', min: 40, lvl: 'mid', c: ['#0B6E6E', '#F6F1E7', '#FF9B42'], lead: 'Boki brzucha mają dwa zadania: obracać tułów i nie pozwolić mu się obrócić. Tu ćwiczysz oba.', r: ['Obracaj klatkę razem z biodrami, nie same lędźwie.', 'W wypychaniu Pallofa nic się nie rusza poza rękami.'], it: 'pallof_press:4:10–12:45 cable_chop:4:10–12:45 cable_lift:3:10–12:45 side_plank_reach:3:10–12:30 suitcase_carry:4:t40:45' },
  { id: 'podloga', n: 'Podłoga', by: 'Nasz układ', m: 'Bez sprzętu', min: 35, lvl: 'mid', home: 1, c: ['#F4EBDD', '#3B1F5B', '#F0503C'], lead: 'Sześć ćwiczeń na macie, krótkie przerwy. Wystarczy kawałek podłogi i ręcznik.', r: ['Lędźwie cały czas blisko podłogi. Gdy się odrywają, skróć ruch.', 'Lepiej 8 wolnych powtórzeń niż 20 szarpanych.'], it: 'tuck_hollow:3:t30:30 toe_touch_crunch:3:12–15:45 rev_crunch_floor:4:12–15:45 bicycle_crunch:3:15–20:45 side_hipdip:3:12–15:30 plank_pike:3:8–12:60' },
  { id: 'dwanascie', n: 'Cztery minuty', by: 'Izumi Tabata', m: 'Rytm 20/10', who: 'Japoński naukowiec, autor badania interwałowego z 1996 roku', min: 15, lvl: 'mid', home: 1, c: ['#111111', '#F7F7F2', '#00C2A8'], src: 'https://pmc.ncbi.nlm.nih.gov/articles/pmid/31004287', lead: 'Osiem rund: 20 sekund pracy i 10 przerwy. Trzy takie bloki, każdy po cztery minuty.', r: ['Uczciwie: oryginalny protokół robiono na rowerze, na skraju możliwości. Tu pożyczamy sam rytm.', 'Gdy technika siada, przerwij rundę i wróć w następnej.'], it: 'plank:8:t20:10 tuck_hollow:8:t20:10 boat_hold:8:t20:10' },
  { id: 'rdzen', n: 'Wielka trójka', by: 'Stuart McGill', m: 'Sztywny tułów', who: 'Profesor biomechaniki kręgosłupa z Uniwersytetu Waterloo', min: 15, lvl: 'start', home: 1, c: ['#9CC5F2', '#0E2240', '#FFFFFF'], src: 'https://www.health.harvard.edu/staying-healthy/three-moves-for-better-spine-health', lead: 'Trzy ćwiczenia, które uczą tułów trzymać pozycję. Dobre także przed ciężkimi przysiadami i martwym ciągiem.', r: ['Każde powtórzenie trzymaj do 10 sekund i oddychaj.', 'Serie mogą maleć: najpierw 5 powtórzeń, potem 3, na końcu 1.'], it: 'curl_up_mcgill:3:5:30 side_plank:3:t30:30 bird_dog:3:5:30' },
  { id: 'mata', n: 'Kontrola', by: 'Joseph Pilates', m: 'Klasyczna mata', who: 'Twórca metody, książka „Return to Life”, 1945', min: 20, lvl: 'mid', home: 1, c: ['#E7A9A0', '#47151C', '#FFF6EC'], src: 'https://www.pilatesanytime.com/blog/mat/the-34-pilates-mat-exercises-', lead: 'Płynne, wolne ćwiczenia na macie, jedno po drugim. Wygląda niewinnie, a pali jak mało co.', r: ['Ruch prowadzi oddech: wydech na wysiłku.', 'Mało powtórzeń, za to każde tak samo dokładne.'], it: 'pilates_hundred:2:t50:30 roll_up:3:5–8:30 single_leg_reach:3:8–10:20 bicycle_crunch:3:8–10:20 curl_down_negative:3:5–8:30' }
];
Object.assign(ART, {
  stal: (a, b, c) => [0, 1, 2].map((i) => `<path fill="${b}" d="M50 ${44 + i * 54}h64v44H50zM126 ${44 + i * 54}h64v44h-64z"/>`).join('') + `<path fill="${c}" d="M126 152h64v44h-64z"/>`,
  zwis: (a, b, c) => `<path fill="${b}" d="M0 36h240v9H0z"/><path fill="none" stroke="${b}" stroke-width="16" d="M120 45v92"/><path fill="none" stroke="${c}" stroke-width="16" d="M120 130L190 92"/><path fill="none" stroke="${b}" stroke-opacity=".3" stroke-width="3" stroke-dasharray="3 8" d="M120 216A80 80 0 0 0 192 96"/>`,
  skosy: (a, b, c) => [...Array(7)].map((_, i) => `<path fill="${i === 3 ? c : b}" d="M${-20 + i * 36} 210L${44 + i * 36} 40h18L${-2 + i * 36} 210z"/>`).join(''),
  podloga: (a, b, c) => `<path fill="${b}" d="M0 176h240v6H0z"/><path fill="none" stroke="${c}" stroke-width="18" d="M30 166Q120 20 210 166"/><path fill="none" stroke="${b}" stroke-width="5" d="M66 166Q120 78 174 166"/>`,
  dwanascie: (a, b, c) => [...Array(8)].map((_, i) => `<path fill="${i % 8 === 7 ? c : b}" transform="rotate(${i * 45} 120 120)" d="M114 24h12v50h-12z"/>`).join('') + `<circle cx="120" cy="120" r="15" fill="${c}"/>`,
  rdzen: (a, b, c) => `<circle cx="120" cy="88" r="54" fill="${b}"/><circle cx="82" cy="152" r="54" fill="${c}"/><circle cx="158" cy="152" r="54" fill="none" stroke="${b}" stroke-width="6"/>`,
  mata: (a, b, c) => [0, 1, 2, 3, 4].map((i) => `<circle cx="120" cy="120" r="${88 - i * 18}" fill="none" stroke="${i === 4 ? c : b}" stroke-width="7" stroke-dasharray="${(88 - i * 18) * 4.7} 999" transform="rotate(${i * 38} 120 120)"/>`).join('')
});
function absItems(A) { // zamienia to, czego ta osoba nie powinna albo nie ma na czym zrobić
  const a = S.plan ? S.plan.ans : normAns({ kit: S.prof.kit || [], lvl: 'pro', place: 'both' }), kit = A.home ? new Set(a.kit || []) : GYMKIT, q = ('cat_cow:1:10–12:15 dead_bug:1:10–12:20 ' + A.it).split(' ').map((x) => x.split(':')), used = new Set(), chg = []; a.lvl = a.lvl || 'mid'; const a2 = Object.assign({}, a, { lvl: a.lvl === 'start' && !a.gentle && !a.youth ? 'mid' : a.lvl });
  const it = q.map(([id, n, rx, rest]) => { const ok = (x) => exSafe(x, a2) && kitOk(P.ex[x], kit) && !used.has(x); let x = id; if (!ok(id)) { const p = P.ex[id].m.pat, mine = new Set(q.map((y) => y[0])), c = [...rolePool(p === 'crot' ? 'crot' : p === 'cext' ? 'cext' : 'cflex', a2, kit, !!A.home), ...rolePool('cext', a2, kit, !!A.home, 1)].map((y) => y[1]).find((y) => ok(y) && !mine.has(y)); if (!c) return null; x = c; chg.push(id); } used.add(x); const e = P.ex[x], r = parseRx(rx); return [x, a.gentle ? Math.min(3, +n) : +n, e.t === 'time' ? (r.time ? rx : 't30') : r.time ? '10–12' : rx, +rest, 0]; }).filter(Boolean); return { it, chg };
}
function absSheet(id) {
  const A = ABSP.find((x) => x.id === id), { it, chg } = absItems(A), a = S.plan ? S.plan.ans : {}, blk = S.prof.hold ? 'Najpierw potrzebna jest zgoda lekarza. Zaznaczysz ją w zakładce Dziś.' : a.gentle && id === 'dwanascie' ? 'Przy Twoich odpowiedziach o zdrowiu ten rytm jest za ostry. Wybierz „Wielką trójkę” albo „Kontrolę”.' : '', own = A.by === 'Nasz układ';
  let h = `<div class="lib-h" style="${libVars(A)}"><div>${artSvg(A)}</div><p class="pm">${esc(A.m)}</p><h2>${esc(A.n)}</h2><p class="pb">${own ? esc(A.by) : 'Według metody: ' + esc(A.by)}</p></div><p class="lib-l">${esc(A.lead)}</p>${A.who ? `<p class="foot" style="margin-top:6px">${esc(A.by)}: ${esc(A.who)}.</p>` : ''}`;
  h += `<dl class="lib-n"><div><dt>Czas</dt><dd>~${A.min}<small> min</small></dd></div><div><dt>Serie</dt><dd>${it.slice(2).reduce((s, x) => s + x[1], 0)}</dd></div><div><dt>Miejsce</dt><dd class="t">${A.home ? 'Dom lub siłownia' : 'Siłownia'}</dd></div></dl>`;
  if (blk) h += `<div class="note err">${icon('warn')}<div><b>Nie teraz</b>${blk}</div></div>`; if (chg.length) h += `<div class="note why">${icon('info')}<div><b>Dopasowany do Ciebie</b>Zamieniam: ${chg.map((x) => esc(P.ex[x].n)).join(', ')}.</div></div>`;
  h += `<h3 class="sec">Ćwiczenia</h3><div class="list">${it.map(([x, n, rx, rest], i) => `<div class="exr" data-act="ex" data-id="${x}" role="button" tabindex="0">${thumbHtml(x)}<span class="dt"><b>${esc(P.ex[x].n)}</b><small>${i < 2 ? 'Rozgrzewka · ' : ''}${n} × ${esc(rxLabel(rx, P.ex[x]))} · przerwa ${rest} s</small></span></div>`).join('')}</div><h3 class="sec">Jak to robić</h3><ol class="lib-r">${A.r.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Dwa, trzy razy w tygodniu wystarczy. Brzuch też potrzebuje doby lub dwóch odpoczynku.</li></ol>`;
  if (A.src) h += `<div class="list" style="margin-top:16px"><a class="row press" href="${A.src}" target="_blank" rel="noopener"><span class="dt"><b>Poznaj metodę u źródła</b><small>${esc(new URL(A.src).hostname.replace('www.', ''))}</small></span>${icon('ext', 'chev')}</a></div>`;
  h += `<p class="foot">${own ? '' : `Nasza wersja, nie oryginalny program. ${esc(A.by)} nie ma związku z tą aplikacją. `}Ćwiczenia wzmacniają brzuch, ale to, czy go widać, zależy głównie od jedzenia i tkanki tłuszczowej.</p>`;
  const sh = openSheet(h, { full: true, title: '', foot: `<button type="button" class="btn pri" data-act="absgo" data-id="${id}"${blk ? ' disabled' : ''}>${icon('play')}Zrób dziś</button><button type="button" class="btn ghost" data-act="absday" data-id="${id}"${blk ? ' disabled' : ''}>Dodaj na inny dzień</button>` }); sh.classList.add('libs'); hydrateThumbs(sh);
}
function absUse(id, act) { const A = ABSP.find((x) => x.id === id), k = 'abs_' + id; S.ow = S.ow || {}; S.ow[k] = { n: 'Brzuch: ' + A.n, wu: 0, x: 1, u: Date.now(), it: absItems(A).it }; applyPlan(); save(); ownAct(act === 'absgo' ? 'owgo' : 'owday', { k }); } // x: trening działa, ale nie zaśmieca listy „Moje treningi”
const absPoster = (A) => `<button type="button" class="poster press" data-act="abs" data-id="${A.id}" style="${libVars(A)}"><span class="pm">${esc(A.m)}</span>${artSvg(A)}<span class="pt">${esc(A.n)}</span><span class="pb">${esc(A.by)}</span><span class="pd">${A.min} min · ${A.home ? 'dom' : 'siłownia'}</span></button>`;
// ---------- ekrany ----------
let LF = 'all', LS = null;
function libScore(L) { const a = S.plan ? S.plan.ans : {}, n = S.planBase ? Object.values(S.planBase.tpl).filter((x) => /^[A-F]$/.test(x)).length : Object.values(S.tpl).filter(isTrain).length, lv = (S.prof.lvl || a.lvl0 || a.lvl || 'mid'), g = S.prof.goal || a.goal || 'masa'; return -Math.abs(L.d.length - n) - Math.max(0, LVO[L.lvl] - LVO[lv]) * 2.5 + (L.g === g || g === 'redukcja' && L.g === 'masa' ? 1.5 : 0) - (L.home && a.place !== 'home' ? 2.5 : 0) + (!L.home && a.place === 'home' ? -5 : 0) - (libBlock(L) ? 9 : 0); }
const LFS = [['all', 'Wszystkie'], ['sila', 'Siła'], ['masa', 'Masa'], ['d3', '3 dni'], ['d4', '4 dni'], ['d5', '5–6 dni'], ['start', 'Na początek'], ['short', 'Do 55 min'], ['home', 'W domu']];
const libFit = (L) => LF === 'all' || L.g === LF || LF === 'd3' && L.d.length === 3 || LF === 'd4' && L.d.length === 4 || LF === 'd5' && L.d.length > 4 || LF === 'start' && L.lvl === 'start' || LF === 'short' && L.min <= 55 || LF === 'home' && L.home;
const libVars = (L) => `--pa:${L.c[0]};--pb:${L.c[1]};--pc:${L.c[2]};--ps:${L.c[3] || L.c[1]}`;
const poster = (L, big) => `<button type="button" class="poster press${big ? ' big' : ''}" data-act="lib" data-id="${L.id}" style="${libVars(L)}"><span class="pm">${esc(L.m)}</span>${artSvg(L)}<span class="pt">${esc(L.n)}</span><span class="pb">${esc(L.by)}</span><span class="pd">${L.d.length} dni · ${LGO[L.g]} · ${L.min} min</span>${S.plan && S.plan.lib === L.id ? `<i class="pon">${icon('check')}</i>` : ''}</button>`;
function libHtml() {
  const cur = S.plan && S.plan.lib && libOf(S.plan.lib), A = LIBP.filter(libFit), best = LIBP.slice().sort((x, y) => libScore(y) - libScore(x))[0]; let h = '';
  if (S.planBase) h += `<div class="list" style="margin-top:16px"><button type="button" class="row press" data-act="libback"><span class="badge xs" style="--c:var(--ok)">${icon('swap')}</span><span class="dt"><b>Wróć do mojego planu</b><small>${S.planBase.plan ? 'Plan z wywiadu' : 'Stały plan A, B, C, D'}, zapisany bez zmian</small></span>${icon('chev', 'chev')}</button></div>`;
  h += `<div class="lib-top"><h3>${cur ? 'Trenujesz teraz' : 'Najbliżej Twojego rytmu'}</h3>${poster(cur || best, 1)}</div>`;
  h += `<div class="lib-top"><h3>Mocny brzuch</h3><div class="lib-s">${ABSP.map(absPoster).join('')}</div></div><div class="lib-top"><h3>Całe plany</h3></div>`;
  h += `<div class="lib-f" role="group" aria-label="Filtr planów">${LFS.map(([k, n]) => `<button type="button" class="${LF === k ? 'on' : ''}" data-act="libf" data-k="${k}">${n}</button>`).join('')}</div>`;
  return h + `<div class="posters">${A.map((L) => poster(L)).join('') || ''}</div><p class="foot">Treningi ułożyliśmy sami na podstawie publicznie opisanych metod. To nie są oryginalne programy tych osób i nikt z nich nie współpracuje z tą aplikacją.</p>`;
}
function libSheet(id) {
  const L = libOf(id); if (!L) return; const p = makeLib(L), blk = libBlock(L), on = S.plan && S.plan.lib === id; LS = { id, days: p.ans.days.slice() };
  const lim = LVO[L.lvl] > LVO[p.ans.lvl0], rows = (k) => p.ses[k].main.map((sl) => { const s = p.slots[sl], [x, n, rx] = s.o[0], e = P.ex[x]; return `<div class="exr" data-act="ex" data-id="${x}" role="button" tabindex="0">${thumbHtml(x)}<span class="dt"><b>${esc(e.n)}</b><small>${s.wave ? '3 × 5, potem 3, potem 5/3/1' : `${n} × ${esc(rxLabel(rx, e))}`}</small></span></div>`; }).join('');
  let h = `<div class="lib-h" style="${libVars(L)}"><div>${artSvg(L)}</div><p class="pm">${esc(L.m)}</p><h2>${esc(L.n)}</h2><p class="pb">Według metody: ${esc(L.by)}</p></div><p class="lib-l">${esc(L.lead)}</p><p class="foot" style="margin-top:6px">${esc(L.by)}: ${esc(L.who)}.</p>`;
  h += `<dl class="lib-n"><div><dt>Treningi</dt><dd>${L.d.length}<small> / tydz.</small></dd></div><div><dt>Czas</dt><dd>~${L.min}<small> min</small></dd></div><div><dt>Poziom</dt><dd class="t">${LLV[L.lvl]}</dd></div></dl>`;
  if (blk) h += `<div class="note err">${icon('warn')}<div><b>Nie teraz</b>${blk}</div></div>`; else if (lim) h += `<div class="note why">${icon('info')}<div><b>Wyżej niż Twój poziom</b>Plan jest wymagający. Zacznij od mniejszych ciężarów i rób serie opcjonalne dopiero od trzeciego tygodnia.</div></div>`;
  if (p.chg.length) h += `<div class="note why">${icon('info')}<div><b>Dopasowany do Ciebie</b>${p.chg.length} ${pl(p.chg.length, 'ćwiczenie jest zamienione', 'ćwiczenia są zamienione', 'ćwiczeń jest zamienionych')} ze względu na Twoje zdrowie, doświadczenie lub sprzęt.</div></div>`;
  h += `<h3 class="sec">Jak to działa</h3><ol class="lib-r">${L.r.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
  h += `<h3 class="sec">Treningi</h3><div class="list">${Object.keys(p.ses).map((k, i) => `<details class="wses"${i ? '' : ' open'}><summary class="row"><span class="badge xs" style="--c:var(--${p.ses[k].tone})">${k}</span><span class="dt"><b>${esc(p.ses[k].title)}</b><small>${p.ses[k].main.length} ${pl(p.ses[k].main.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} + rozgrzewka i rozciąganie</small></span>${icon('chevD', 'chev')}</summary>${rows(k)}</details>`).join('')}</div>`;
  h += `<h3 class="sec">Twoje dni</h3><div class="chips g7" id="lib-d"></div><p class="foot" id="lib-df"></p><div class="list" style="margin-top:16px"><a class="row press" href="${L.src}" target="_blank" rel="noopener"><span class="dt"><b>Poznaj metodę u źródła</b><small>${esc(new URL(L.src).hostname.replace('www.', ''))}</small></span>${icon('ext', 'chev')}</a></div><p class="foot">Nasza wersja, nie oryginalny program. ${esc(L.by)} nie współpracuje z tą aplikacją. Plan jest edukacyjny i nie zastępuje porady lekarza ani trenera.</p>`;
  const sh = openSheet(h, { full: true, title: '', foot: `<button type="button" class="btn pri" data-act="libuse"${blk ? ' disabled' : ''}>${on ? 'Zapisz dni' : 'Trenuj tym planem'}</button>` }); sh.classList.add('libs'); if (on) LS.days = [1, 2, 3, 4, 5, 6, 0].filter((d) => S.plan.ses[S.tpl[d]]); if (LS.days.length !== L.d.length) LS.days = L.d.slice(); libDays(); hydrateThumbs(sh);
}
function libDays() { const L = libOf(LS.id), n = L.d.length, b = $('#lib-d'); if (!b) return; b.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip big${LS.days.includes(d) ? ' on' : ''}" data-act="libday" data-d="${d}" aria-pressed="${LS.days.includes(d)}">${DN[d]}</button>`).join(''); const k = LS.days.length; $('#lib-df').textContent = k === n ? 'Kolejność treningów ustawi się sama.' : k < n ? `Wybierz jeszcze ${n - k} ${pl(n - k, 'dzień', 'dni', 'dni')}.` : `O ${k - n} ${pl(k - n, 'dzień', 'dni', 'dni')} za dużo.`; const u = $('[data-act="libuse"]'); if (u) u.disabled = k !== n || !!libBlock(L); }
async function libUse() {
  const L = libOf(LS.id), days = LS.days.slice(); if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); return; } if (libBlock(L) || days.length !== L.d.length) return; const on = S.plan && S.plan.lib === L.id;
  if (on) { const k = Object.keys(S.plan.ses), D = days.sort((x, y) => (x + 6) % 7 - (y + 6) % 7); for (let d = 0; d < 7; d++) S.tpl[d] = 'off'; D.forEach((d, i) => { S.tpl[d] = k[i]; }); S.plan.tpl = Object.assign({}, S.tpl); save(); closeAll(); refreshAll(); toast('Dni zapisane'); return; }
  if (!(await confirmDlg(`Włączyć „${L.n}”?`, S.plan && S.plan.lib ? 'Zastąpi obecny gotowy plan. Historia i rekordy zostają, a do swojego planu nadal wrócisz jednym stuknięciem.' : 'Twój obecny plan zostanie zapisany bez zmian i wrócisz do niego jednym stuknięciem. Historia i rekordy zostają.', 'Włącz'))) return; useLib(L, days);
}

// ===== podgląd treningu i zamienniki =====
function doseLine(it) {
  const e = EX(it.id), n = it.o[1];
  let s = (e.t === 'cardio' ? '' : n + '\u00a0×\u00a0') + rxLabel(it.o[2], e);
  if (it.rest && !(it.ss && it.ssi < it.ssn - 1)) s += ' · przerwa ' + restLabel(it.rest);
  if (it.ss && it.ssi < it.ssn - 1) s += ' · od razu następne';
  if (it.ramp && (e.t === 'kg' || e.t === 'as')) s += ' · +2 serie wstępne';
  return s;
}
function blockMin(items) {
  let s = 0;
  items.forEach((it) => { const e = EX(it.id), r = parseRx(it.o[2]), n = it.o[1]; s += n * (r.time ? r.sec * (e.sd ? 2 : 1) : r.hi * 3.2 * (e.sd ? 2 : 1)) + Math.max(0, n - 1) * it.rest + 30; });
  return Math.max(1, Math.round(s / 60));
}
function itemRow(it, sid, L, act) {
  const e = EX(it.id), done = L && L.ex && L.ex[it.id] && L.ex[it.id].some((x) => x && x.k && !x.u);
  return `<div class="exr${done ? ' done' : ''}" data-act="${act || 'ex'}" data-id="${it.id}" role="button" tabindex="0">${thumbHtml(it.id)}<span class="dt"><b>${esc(e.n)}</b><small>${it.from ? '<em class="sub">zastępstwo</em> ' : ''}${esc(doseLine(it))}</small></span>` +
    (done ? `<span class="ok">${icon('check')}</span>` : '') + (sid ? `<button type="button" class="sw" data-act="swap" data-sid="${sid}" data-slot="${it.slot}" aria-label="Zamień ćwiczenie">${icon('swap')}</button>` : '') + '</div>';
}
function blocksHtml(sid, ds, act) {
  const items = sessionItems(sid, ds), L = ds ? S.logs[logKey(sid, ds)] : null;
  let h = '';
  BLK.forEach((b) => {
    const list = items.filter((it) => it.blk === b);
    if (!list.length) return;
    const B = P.blocks[b];
    h += `<section class="blk ${b}"><div class="blkh"><span class="bi">${icon(BICON[b])}</span><span class="dt"><b>${esc(B.name)}</b><small>${list.length} ${pl(list.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${blockMin(list)} min</small></span><button type="button" class="inf" data-act="why" aria-label="Dlaczego tak">${icon('info')}</button></div><div class="blkwhy hide">${esc(B.why)}</div>`;
    let i = 0;
    while (i < list.length) {
      const it = list[i];
      if (it.ss) {
        const grp = list.filter((x) => x.ss === it.ss);
        h += `<div class="ss" style="--c:var(--${EX(grp[0].id).g})"><div class="sslab">Superseria · ${grp.length} ćwiczenia na zmianę</div>${grp.map((g) => itemRow(g, sid, L, act)).join('')}</div>`;
        i += grp.length;
      } else { h += itemRow(it, sid, L, act); i++; }
    }
    h += '</section>';
  });
  return h;
}
function previewBody(sid, ds) {
  const ses = sesDef(sid, ds), tone = TONE[sid], ph = phase(ds || TODAY);
  let h = `<div class="inrow" style="gap:14px;margin:2px 0 10px"><div class="badge" style="--c:var(--${tone})">${LET[sid]}</div><div style="flex:1;min-width:0"><b style="display:block;font-size:19px;line-height:1.25;font-weight:750">${esc(ses.title)}</b><small style="color:var(--t2);font-size:13.5px">ok. ${estMin(sid, ds)} min · ${exCount(sid, ds)} ${pl(exCount(sid, ds), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} w części głównej</small></div></div>`;
  h += `<p class="lead" style="margin-bottom:6px">${esc(ses.note)}</p>`;
  if (sid !== 'mob' && ph.w) h += `<div class="chips" style="margin:8px 0 4px"><span class="chip c" style="--c:var(--acc)">${icon('flame')}Tydzień ${ph.wc} · ${esc(ph.name)}</span>${ph.rir ? `<span class="chip">Zapas ${ph.rir} powt.</span>` : ''}</div>`;
  if (canPlace(sid) && ds) h += placeSeg(sid, ds);
  if (sid !== 'mob' && isTrain(sid) && ds >= TODAY && !(S.logs[logKey(sid, ds)] && S.logs[logKey(sid, ds)].fin)) h += focusLine(sid, ds);
  if (sid !== 'mob') h += avoidLine(ds) + `<button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${ds}" style="margin:8px 0 4px">${icon('body')}Omiń zmęczone mięśnie</button>`;
  return h + blocksHtml(sid, ds) + `<p class="foot">Stuknij ćwiczenie, żeby zobaczyć technikę, mięśnie i film. Przycisk ${'⇄'} otwiera zamienniki.</p>`;
}
// zaliczenie całego treningu jednym stuknięciem (bez wpisywania serii)
const markBtn = (sid, ds) => `<button type="button" class="btn sec2" data-act="markdone" data-sid="${sid}" data-ds="${ds}" style="margin-top:8px">${icon('check')}Zalicz cały trening</button>`;
function markDone(sid, ds) {
  const L = getLog(sid, true, ds); L.fin = Date.now(); L.q = 1; if (L.st && ds !== TODAY) L.fin = lastActivity(L, L.st);
  focusLog(sid, ds); if (RUN && RUN.sid === sid && RUN.ds === ds) endRun();
  save(); haptic(); closeAll(); refreshAll(); toast(TT[sid] + ' zaliczony');
}
function unmark(sid, ds) {
  const k = logKey(sid, ds), L = S.logs[k]; if (!L) return;
  if (S.fbal) for (const q in S.fbal) if (S.fbal[q].from === ds) delete S.fbal[q];
  if (setsDone(L)) { L.fin = 0; delete L.q; delete L.fo; } else delLog(k);
  save(); haptic(); closeAll(); refreshAll(); toast('Cofnięto zaliczenie');
}
let prevSheet = null;
function openPreview(sid, ds) {
  ds = ds || TODAY;
  const canStart = isTrain(sid) || sid === 'mob';
  const L = S.logs[logKey(sid, ds)];
  let foot = canStart ? (L && L.fin ? `<button type="button" class="btn sec2" data-act="logview" data-k="${logKey(sid, ds)}">Podsumowanie treningu</button>` : `<button type="button" class="btn pri" data-act="start" data-sid="${sid}" data-ds="${ds}" style="--c:var(--${TONE[sid]})">${icon('play')}${L && setsDone(L) ? 'Kontynuuj trening' : 'Rozpocznij trening'}</button>` + (ds <= TODAY ? markBtn(sid, ds) : '')) : '';
  if (sid === 'ext' && !(L && (L.fin || setsDone(L))) && sesOn(ds) !== 'ext') foot += `<button type="button" class="btn ghost" data-act="extday">Dodaj do planu na wybrany dzień</button>`;
  const sh = openSheet(previewBody(sid, ds), { full: true, title: (sid === 'ext' && ownDef(ds) ? esc(ownDef(ds).title) : TT[sid]) + (ds !== TODAY ? ' · ' + dshort(ds) : ''), tone: TONE[sid], foot, onClose: () => { prevSheet = null; } });
  prevSheet = { sh, sid, ds };
}
function refreshPreview() {
  if (!prevSheet || !document.body.contains(prevSheet.sh)) return;
  const sb = $('.sb', prevSheet.sh), y = sb.scrollTop;
  sb.innerHTML = previewBody(prevSheet.sid, prevSheet.ds);
  sb.scrollTop = y;
  hydrateThumbs(sb);
}
function swapSheet(sid, slot, after) {
  const ds = RUN && RUN.sid === sid ? RUN.ds : prevSheet ? prevSheet.ds : TODAY, items = sessionItems(sid, ds), it = items.find((x) => x.slot === slot);
  const sl = P.slots[slot], cur = it ? it.id : actualOf(sid, slot, ds), A = avoidOf(ds);
  const run = RUN && RUN.sid === sid ? getLog(sid, false, RUN.ds) : null, used = new Set(items.map((x) => x.id)); used.delete(cur);
  const locked = run && run.ex && run.ex[cur] && run.ex[cur].some((x) => x && x.k);
  let list = sl.o.filter((o) => o[0] === cur || !used.has(o[0]));
  if (A) { list = list.filter((o) => !hits(o[0], A.m)); if (!list.some((o) => o[0] === cur)) list.unshift(doseFor(cur, slot)); if (list.length < 7 && it && it.blk === 'main') candidates(sid, slot, ds, A.m, new Set([...used, ...list.map((o) => o[0])]), {}).slice(0, 7 - list.length).forEach((id) => list.push(doseFor(id, slot))); }
  if (!list.some((o) => o[0] === cur)) list.unshift(doseFor(cur, slot));
  let h = `<p class="lead">${A ? 'Pokazuję tylko ćwiczenia, które omijają: ' + esc(musList(A.m)) + '.' : 'Inne ćwiczenia na te same mięśnie. Najpierw popularne maszyny, sztanga i hantle, niżej wersje na macie i z rzadszym sprzętem.'} Stuknij miniaturę, aby wybrać.</p>`;
  if (locked) h += `<div class="vmsg warn" style="margin-bottom:8px">${icon('warn')}<span>W tym treningu masz już zapisane serie tego ćwiczenia. Po zamianie zostaną w historii, a kolejne serie zapiszesz w nowym ćwiczeniu.</span></div>`;
  let cut = 0; const main = defOpt(sid, slot, ds);
  h += list.map(([id, n, rx], i) => {
    const e = EX(id), lo = rankOf(id) === 2 && !cut && i > 0 && it && it.blk === 'main'; if (lo) cut = 1;
    return (lo ? '<h4 class="optsep">Mata, gumy i rzadszy sprzęt</h4>' : '') + `<div class="opt${id === cur ? ' on' : ''}" role="button" tabindex="0" aria-pressed="${id === cur}" data-act="pick" data-sid="${sid}" data-slot="${slot}" data-id="${id}" data-ds="${ds}" style="--c:var(--${e.g})">${thumbHtml(id)}<span class="dt"><b>${esc(e.n)}</b><small>${id === main ? 'Podstawowe · ' : ''}${esc(e.eq)} · ${e.t === 'cardio' ? '' : n + '\u00a0×\u00a0'}${esc(rxLabel(rx, e))}</small></span><button type="button" class="sw" data-act="ex" data-id="${id}" aria-label="Animacja i technika">${icon('info')}</button></div>`;
  }).join('');
  h += `<div id="simil"></div><p class="foot">${A ? 'Ten wybór dotyczy tylko tego dnia.' : 'Wybór zapamiętuję dla tego treningu. Możesz go zmienić w każdej chwili.'}</p>`;
  const sh = openSheet(h, { title: 'Zamień ćwiczenie', onClose: after });
  const inn = new Set(list.map((o) => o[0])), ref = EX(list.some((o) => o[0] === main) ? main : cur); SIM = null;
  if (ref.m && ref.m.pat && it && it.blk !== 'warm' && it.blk !== 'post') {
    const home = !!(sesDef(sid, ds) || {}).home || (sesDef(sid, ds) || {}).kind === 'home', kit = S.plan && S.plan.ans && home ? new Set(S.plan.ans.kit || []) : null, m = ref.p[0];
    const L = Object.keys(P.ex).filter((id) => { const e = EX(id); return e.m && e.own !== 2 && e.m.pat === ref.m.pat && !inn.has(id) && !used.has(id) && !(A && hits(id, A.m)) && (!kit || kitOk(e, kit)); });
    const near = (id) => { const e = EX(id); return (e.own ? -20 : 0) + (e.p[0] === m ? 0 : 4) + (rankOf(id) || 0) + (e.eq === ref.eq ? -1.5 : 0) + (e.m.lv - 1); };
    L.sort((a, b) => near(a) - near(b) || EX(a).n.localeCompare(EX(b).n, 'pl')); const by = {}, mix = []; L.forEach((id) => { const k = (EQC.find((c) => c[2].test(EX(id).eq)) || ['inne'])[0]; (by[k] = by[k] || []).push(id); }); // na przemian różny sprzęt
    for (let i = 0; mix.length < L.length; i++) for (const k in by) if (by[k][i]) mix.push(by[k][i]);
    if (L.length) { SIM = { L: mix, sid, slot, ds, eq: 'all', n: 12 }; drawSim(); }
  }
}
let SIM = null;
const EQC = [['db', 'Hantle', /hant/i], ['bb', 'Sztanga', /sztang|gryf/i], ['cab', 'Wyciąg', /wyciąg/i], ['mach', 'Maszyny', /maszyn|suwnic|smith|hack/i], ['kb', 'Kettlebell', /kettle/i], ['band', 'Gumy', /gum/i], ['plate', 'Talerz', /talerz/i], ['bw', 'Bez sprzętu', /bez sprzętu|^mata$|^drążek|^ściana/i]];
const eqIs = (e, k) => { const c = EQC.find((x) => x[0] === k); return !c || c[2].test(e.eq); };
function drawSim() { // „Więcej podobnych”: ten sam wzorzec ruchu, spoza krótkiej listy
  const box = $('#simil'); if (!box || !SIM) return; const Z = SIM, L = Z.L.filter((id) => eqIs(EX(id), Z.eq)), cs = EQC.filter((c) => Z.L.some((id) => c[2].test(EX(id).eq)));
  box.innerHTML = `<h4 class="optsep">Więcej podobnych · ${Z.L.length}</h4><div class="hs">${[['all', 'Wszystkie']].concat(cs).map(([k, n]) => `<button type="button" class="chip${Z.eq === k ? ' c' : ''}" style="--c:var(--acc)" data-act="simeq" data-k="${k}">${n}</button>`).join('')}</div>` +
    L.slice(0, Z.n).map((id) => { const e = EX(id), o = doseFor(id, Z.slot); return `<div class="opt" role="button" tabindex="0" data-act="pick" data-sid="${Z.sid}" data-slot="${Z.slot}" data-id="${id}" data-ds="${Z.ds}" style="--c:var(--${e.g})">${thumbHtml(id)}<span class="dt"><b>${esc(e.n)}</b><small>${esc(e.eq)} · ${o[1]}\u00a0×\u00a0${esc(rxLabel(o[2], e))}</small></span><button type="button" class="sw" data-act="ex" data-id="${id}" aria-label="Animacja i technika">${icon('info')}</button></div>`; }).join('') +
    (L.length > Z.n ? `<button type="button" class="btn sec2" data-act="simmore">Pokaż kolejne (${L.length - Z.n})</button>` : ''); hydrateThumbs(box); chipView(box);
}
const chipView = (root) => $$('.hs', root).forEach((x) => { const c = $('.chip.c', x); if (c) x.scrollLeft = Math.max(0, c.offsetLeft - x.offsetLeft - 60); });
function pickSwap(sid, slot, id, ds) {
  const A = avoidOf(ds), v = isGymSes(sid) ? sid : sid + '-h';
  if (A) { A.map = A.map || {}; A.map[v] = A.map[v] || {}; A.map[v][slot] = id; }
  else if (id === defOpt(sid, slot, ds)) delete S.swap[swKey(sid, slot)]; else S.swap[swKey(sid, slot)] = id;
  save(); haptic();
  closeSheet();
  refreshPreview();
  if (RUN && RUN.sid === sid) runRebuild();
  toast('Wybrano: ' + EX(id).n);
}

// ===== manekin: które mięśnie dziś pominąć =====
const MORDER = ['chest', 'delt_f', 'delt_s', 'delt_r', 'biceps', 'triceps', 'forearm', 'traps', 'lats', 'erect', 'abs', 'obliq', 'serr', 'glutes', 'gmed', 'hipflex', 'quads', 'hams', 'adduct', 'calves', 'tib'];
const MGRP = [['Klatka', ['chest']], ['Barki', ['delt_f', 'delt_s', 'delt_r']], ['Ręce', ['biceps', 'triceps', 'forearm']], ['Plecy', ['traps', 'lats', 'erect']], ['Brzuch', ['abs', 'obliq', 'serr']], ['Pośladki', ['glutes', 'gmed']], ['Uda', ['quads', 'hams', 'adduct', 'hipflex']], ['Łydki', ['calves', 'tib']]];
function avoidLine(ds) {
  const A = avoidOf(ds); if (!A) return '';
  return `<div class="avl">${icon('body')}<span>Omijam: <b>${esc(musList(A.m))}</b></span></div>`;
}
function bodySheet(ds, pre) {
  const sel = new Set(pre && pre.length ? pre : (avoidOf(ds) || { m: [] }).m); let V3 = null;
  const s = sesOn(ds), sid = isTrain(s) ? s : 'ext';
  const chips = () => MGRP.map(([n, m]) => `<button type="button" class="chip${m.every((x) => sel.has(x)) ? ' on' : ''}" data-g="${m.join(',')}">${n}</button>`).join('');
  const all = () => MORDER.map((m) => `<button type="button" class="chip${sel.has(m) ? ' on' : ''}" data-m="${m}">${esc(MUS[m])}</button>`).join('');
  const info = () => { if (!sel.size) return 'Stuknij mięsień na manekinie albo wybierz go z listy.'; const keep = S.avoid[ds]; S.avoid[ds] = { m: [...sel], map: {} }; let n = 0, r = 0; try { const it = sessionItemsDry(sid, ds); n = it.length; r = it.filter((x) => x.from).length; } finally { if (keep) S.avoid[ds] = keep; else delete S.avoid[ds]; } return n < 3 ? 'Przy tylu pominiętych mięśniach zostaje za mało ćwiczeń. Lepszy będzie dzień wolny.' : `Omijam: ${musList([...sel])}. Zostaje ${n} ${pl(n, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} w części głównej, w tym ${r} ${pl(r, 'zastępcze', 'zastępcze', 'zastępczych')}.`; };
  const sh = openSheet(`<p class="lead">Zaznacz mięśnie, które są przemęczone lub bolą. Ułożę trening, który ich nie obciąża, także pomocniczo.</p><div class="man" id="man"></div><div class="man-views"><button type="button" class="chip" data-y="15">Przód</button><button type="button" class="chip" data-y="90">Bok</button><button type="button" class="chip" data-y="180">Tył</button></div><p class="foot" id="man-i" aria-live="polite" style="margin:0 4px 14px"></p><h3 class="sec" style="font-size:16px;margin-top:4px">Całe partie</h3><div class="mchips" id="mg"></div><h3 class="sec" style="font-size:16px">Pojedyncze mięśnie</h3><div class="mchips" id="mm"></div><p class="foot">Ból stawu, obrzęk albo drętwienie to nie zakwasy. W takim razie wybierz dzień wolny i skonsultuj to ze specjalistą.</p>`,
    { full: true, title: 'Omiń mięśnie · ' + (ds === TODAY ? 'dziś' : dshort(ds)), foot: `<button type="button" class="btn pri" id="man-ok">Ułóż trening</button>`, onClose: () => { refreshPreview(); } });
  const ent = stack.find((x) => x.sh === sh);
  const draw = () => { $('#mg', sh).innerHTML = chips(); $('#mm', sh).innerHTML = all(); $('#man-i', sh).textContent = info(); $('#man-ok', sh).textContent = sel.size ? 'Ułóż trening' : 'Trenuj bez pomijania'; if (V3) E3.setActive(V3, [...sel]); };
  const flip = (m) => { const on = m.every((x) => sel.has(x)); m.forEach((x) => (on ? sel.delete(x) : sel.add(x))); haptic(); draw(); };
  sh.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) flip(b.dataset.g.split(',')); else if (b.dataset.m) flip([b.dataset.m]); else if (b.dataset.y && V3) { V3.yaw = +b.dataset.y; V3.camA = null; V3._kick(true); }
    else if (b.id === 'man-ok') { setAvoid(ds, [...sel]); closeSheet(ent); refreshAll(); toast(sel.size ? 'Trening ułożony od nowa' : 'Pełny trening przywrócony'); }
  });
  draw();
  const box = $('#man', sh);
  if (!can3d || !XS._body) { box.remove(); $('.man-views', sh).remove(); return; }
  V3 = new E3.Viewer(box.appendChild(document.createElement('div')), { autoplay: !reduce });
  ent.viewer = V3;
  V3.set({ spec: XS._body, mus: { p: '', s: '', st: '' }, col: '#FF5D52' }).then(() => { if (V3.failed) { box.remove(); return; } V3.zoom = 0.86; E3.setActive(V3, [...sel]); });
  let d0 = null;
  V3.stage.addEventListener('pointerdown', (e) => { d0 = [e.clientX, e.clientY, Date.now()]; });
  V3.stage.addEventListener('pointerup', (e) => { if (!d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 9 || Date.now() - d0[2] > 600) return; const m = E3.pick(V3, e.clientX, e.clientY); if (m && MUS[m]) flip([m]); });
}
// podgląd liczby ćwiczeń bez zapisywania
function sessionItemsDry(sid, ds) { saveOff = true; try { return sessionItems(sid, ds).filter((it) => it.blk === 'main'); } finally { saveOff = false; } }

// ===== „Dziś stawiam na…”: wybrana partia, intensywność i pamięć =====
// S.focus[dzień] = { sid, v, g, m, lv, n:{slot:serie}, add:[[opcje,przerwa]], t, d, eq }: gotowy wynik, więc trening nie zmienia się w ciągu dnia.
// Dziennik dostaje L.fo = { g, m, lv, t, n, hit, fb }: z niego liczę następną dawkę. S.fbal[sesja] = { from, u, n:{slot:±1} }: wyrównanie kolejnych treningów.
const FG = [['brzuch', 'Brzuch', ['abs', 'obliq']], ['klatka', 'Klatka', ['chest']], ['plecy', 'Plecy', ['lats', 'traps']], ['barki', 'Barki', ['delt_s', 'delt_r', 'delt_f']], ['biceps', 'Biceps', ['biceps']], ['triceps', 'Triceps', ['triceps']], ['posladki', 'Pośladki', ['glutes', 'gmed']], ['uda', 'Uda', ['quads', 'hams']], ['lydki', 'Łydki', ['calves']]];
const FLV = [['Lekko', 'Technika i krew w mięśniu. Ciężary ok. 10% niższe, zapas 3–4 powtórzeń.', '3–4'], ['Normalnie', 'Solidna dawka. Zapas 2 powtórzeń.', '2'], ['Mocno', 'Dużo serii, ostatnia prawie do końca sił. Zapas 0–1 powtórzenia.', '0–1']];
const FDOSE = { brzuch: [6, 9, 12], klatka: [5, 8, 11], plecy: [6, 9, 12], barki: [5, 8, 11], biceps: [4, 7, 9], triceps: [4, 7, 9], posladki: [5, 8, 11], uda: [6, 9, 12], lydki: [4, 7, 10] };
const fgOf = (k) => FG.find((x) => x[0] === k), fMus = (g) => [...new Set(g.flatMap((k) => fgOf(k)[2]))], fName = (g) => g.map((k) => fgOf(k)[1].toLowerCase()).join(' i ');
const fDirect = (id, m) => EX(id).p.some((x) => m.includes(x));
const focusOf = (sid, ds) => { const f = (S.focus || {})[ds || TODAY]; return f && f.sid === sid ? f : null; };
// ---------- pamięć: ile ostatnio było, jak poszło i co z tego wynika ----------
function focusMem(k) {
  const L = Object.values(S.logs).filter((x) => x.fo && x.fo.g && x.fo.g.includes(k) && isDone(x) && Math.round((parseD(TODAY) - parseD(x.d)) / 864e5) <= 60).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)); let adj = 0;
  for (const x of L) { const f = x.fo, r = f.t ? f.n / f.t : 1; let q = f.fb === -1 ? 1 : f.fb === 1 ? -1 : f.fb === 0 ? 0 : null; if (r < 0.7) q = -1; else if (q == null) q = !x.q && r >= 0.95 && f.hit >= 0.6 ? 1 : 0; else if (!q && r >= 0.95 && f.hit >= 0.8) q = 1; adj = clamp(adj + q, -2, 4); }
  return { n: L.length, last: L[L.length - 1] || null, adj };
}
function focusTarget(g, lv, R) { // liczba serii na partię, po uwzględnieniu pamięci, poziomu i zmęczenia
  const a = S.plan ? S.plan.ans : {}, lf = (a.gentle || a.youth ? 0.75 : 1) * ({ start: 0.8, mid: 1, pro: 1.15 }[S.prof.lvl || a.lvl || 'mid'] || 1), split = g.length > 1 ? 0.7 : 1;
  return g.map((k) => { const M = focusMem(k), pc = Math.min(...fgOf(k)[2].slice(0, 2).map((m) => (R[m] ? R[m].pc : 100))), rf = pc < 45 ? 0.55 : pc < 65 ? 0.8 : 1; return { k, pc, mem: M, t: Math.max(3, Math.round((FDOSE[k][lv] * lf + M.adj) * split * rf)) }; });
}
// ---------- układanie ----------
const fSets = (items, m) => items.reduce((a, it) => a + (it.blk === 'main' && fDirect(it.id, m) ? it.o[1] : 0), 0);
function focusBuild(sid, ds, g, lv, base) {
  const m = fMus(g), R = recovery(), T = focusTarget(g, lv, R), gym = isGymSes(sid, ds), A = avoidOf(ds), L = S.logs[logKey(sid, ds)], lock = (id) => !!(L && L.ex && L.ex[id] && L.ex[id].some((x) => x && x.k)), main = base.filter((x) => x.blk === 'main'), solo = !main.length;
  const f = { sid, v: gym ? 'g' : 'h', g, m, lv, n: {}, add: [], t: 0, d: {} }, t0 = itemsMin(base), pool = poolFor(sid, ds), used = new Set(base.map((x) => x.id)), next = sesOn(ymd(addD(parseD(ds), 1))), tom = new Set(isTrain(next) ? mainIds(next).flatMap((sl) => EX(P.slots[sl].o[0][0]).p) : []);
  const hist = {}; Object.values(S.logs).forEach((x) => { const age = Math.round((parseD(ds) - parseD(x.d)) / 864e5); if (age > 0 && age <= 42) for (const id in x.ex || {}) if (x.ex[id].some((y) => y && y.k && !y.u)) { hist[id] = hist[id] || [0, 99]; hist[id][0]++; hist[id][1] = Math.min(hist[id][1], age); } });
  const owner = (id) => { for (const x of EX(id).p) { const k = g.find((y) => fgOf(y)[2].includes(x)); if (k) return k; } return ''; }; // przy dwóch partiach ćwiczenie liczy się tylko do jednej
  for (const q of T) { const M = fgOf(q.k)[2], t = Math.round(q.t * (solo ? 1.35 : 1)); const have = main.reduce((s, it) => s + (owner(it.id) === q.k ? it.o[1] : 0), 0); f.t += Math.max(t, 0); let need = t - have;
    if (need < 0 && lv === 0) { for (const it of main.slice().reverse()) { if (need >= 0) break; if (owner(it.id) !== q.k || lock(it.id)) continue; const c = Math.min(-need, it.o[1] - 2); if (c > 0) { f.n[it.slot] = it.o[1] - c; need += c; } } continue; }
    for (const it of main) if (need > 0 && owner(it.id) === q.k && !it.ss && !it.ramp && it.o[1] < 4) { f.n[it.slot] = it.o[1] + 1; need--; } // najpierw dokładam do tego, co już jest w planie
    const pats = new Set(main.filter((x) => fDirect(x.id, M)).map((x) => (EX(x.id).m || {}).pat)), cov = {}; let guard = 0;
    while (need > 1 && guard++ < 5) { let best = null; const rank = [];
      for (const id in pool) { const e = EX(id); if (used.has(id) || !e.m || e.t === 'cardio' || owner(id) !== q.k || e.own === 2 || A && hits(id, A.m)) continue; if (e.m.lv === 3 && lv < 2) continue; const h = hist[id]; let s = 4 - (rankOf(id) || 0) * 2 + (e.t === 'kg' ? 1 + lv * 0.5 : 0) + (e.p[0] === M[0] ? 1.4 : 0) - (pats.has(e.m.pat) ? 2.6 : 0) + (lv === 2 && e.m.lv === 2 ? 1 : 0) - (lv === 0 && e.m.lv > 1 ? 2 : 0) + (gym && typeof topOf === 'function' ? topOf(id) * 0.6 : 0);
        if (e.p.length) s -= Math.min(2, cov[e.p[0]] || 0) * 1.3; if (h) s += h[1] <= 1 ? -2 : h[0] <= 4 ? 2.4 : -1.2; /* do czterech razy wracam do tego samego, żeby było widać postęp, potem zmiana */ if (e.p.concat(e.s).some((x) => tom.has(x) && !M.includes(x))) s -= 0.5; if (/^x_/.test(id)) s -= 2.5; if (e.p.some((x) => !M.includes(x))) s -= 1; if (/Hantl|Sztang/.test(e.eq) && e.m.pat === 'hinge') s -= 1.5; s += seedRnd(7, id + ds) * 0.5; rank.push([s, id]); }
      rank.sort((x, y) => y[0] - x[0]); if (!rank.length) break; best = rank[0][1]; const e = EX(best), n = need === 5 ? 3 : Math.min(4, need), alt = rank.slice(1).filter((x) => EX(x[1]).m.pat === e.m.pat).concat(rank.slice(1)).map((x) => x[1]), ids = [...new Set([best].concat(alt))].slice(0, 7);
      f.add.push([ids.map((id) => { const o = pool[id].o, r = parseRx(o[2]); return [id, n, EX(id).t === 'time' ? 't' + [20, 30, 45][lv] : r.time ? '10–12' : lv === 0 && !isCompound(EX(id)) ? '12–15' : o[2]]; }), lv === 2 ? 75 : 60]); used.add(best); pats.add(e.m.pat); cov[e.p[0]] = (cov[e.p[0]] || 0) + 1; need -= n; } }
  if (!solo) { // reszta ustępuje miejsca: najpierw izolacje, potem pojedyncze serie, główne boje zostają
    const lim = t0 + (lv === 2 ? 6 : 3); let k = 0; const rest = () => main.filter((x) => !fDirect(x.id, m) && !lock(x.id) && f.n[x.slot] !== 0);
    while (itemsMin(focusApply(f, base)) > lim && k++ < 40) { const q = rest(), iso = q.filter((x) => !x.ramp && !isCompound(EX(x.id))), cur = (x) => (f.n[x.slot] == null ? x.o[1] : f.n[x.slot]); let c = iso.filter((x) => cur(x) > 2).pop(); if (c) { f.n[c.slot] = cur(c) - 1; continue; } c = iso.pop(); if (c && q.length > 2) { f.n[c.slot] = 0; continue; } c = q.filter((x) => cur(x) > 2).pop(); if (c) { f.n[c.slot] = cur(c) - 1; continue; } c = q.filter((x) => !x.ramp).pop(); if (c && q.length > 2) { f.n[c.slot] = 0; continue; } break; }
    const out = focusApply(f, base); for (const x of MM) { const a = main.reduce((s, it) => s + (EX(it.id).p.includes(x) ? it.o[1] : 0), 0), b = out.reduce((s, it) => s + (it.blk === 'main' && EX(it.id).p.includes(x) ? it.o[1] : 0), 0); if (a !== b) f.d[x] = b - a; } }
  f.pc = T.map((x) => x.pc); f.mem = T.map((x) => x.mem); return f;
}
function focusApply(f, items) {
  const out = []; items.forEach((it) => { const n = f.n[it.slot]; if (n === 0) return; out.push(n ? Object.assign({}, it, { o: [it.o[0], n, it.o[2]] }) : Object.assign({}, it)); });
  const add = f.add.map(([o, rest], i) => { const slot = `fo_${f.sid}_${f.ds || 'x'}_${i}`; P.slots[slot] = { o, rest, lib: 1 }; const a = S.swap[swKey(f.sid, slot)], id = a && P.ex[a] ? a : o[0][0]; return { blk: 'main', slot, ss: 0, id, o: o.find((x) => x[0] === id) || [id, o[0][1], doseFor(id, slot)[2]], rest, ramp: false, fo: 1 }; });
  out.forEach((it) => { if (it.blk === 'main' && fDirect(it.id, f.m)) it.fo = 1; });
  const core = f.m.every((x) => ['abs', 'obliq', 'biceps', 'triceps'].includes(x)); let p = -1; // brzuch i ręce po ciężkich bojach, żeby tułów i chwyt były świeże; reszta od razu po rozgrzewce
  if (core) { p = out.reduce((a, it, i) => (it.blk === 'main' && it.ramp ? i + 1 : a), -1); } if (p < 0) p = out.findIndex((it) => it.blk === 'main'); if (p < 0) p = out.findIndex((it) => it.blk === 'post'); if (p < 0) p = out.length; out.splice(p, 0, ...add);
  const ss = {}; out.forEach((it) => { if (it.ss) (ss[it.ss] = ss[it.ss] || []).push(it); }); for (const k in ss) { const L = ss[k]; if (L.length < 2) { L[0].ss = 0; L[0].rest = L[0].rest || 60; } else L.forEach((x, i) => { x.ssi = i; x.ssn = L.length; }); } return out;
}
// wywoływane na końcu sessionItems
function applyFocus(sid, ds, items) {
  const f = focusOf(sid, ds);
  if (f) { const v = isGymSes(sid, ds) ? 'g' : 'h'; if (f.v !== v) { const n = Object.assign(focusBuild(sid, ds, f.g, f.lv, items), { ds, eq: f.eq }); delete n.mem; S.focus[ds] = n; save(); return focusApply(n, items); } return focusApply(f, items); }
  const b = (S.fbal || {})[sid]; if (!b || ds <= b.from || ds > b.u || S.logs[logKey(sid, ds)] && S.logs[logKey(sid, ds)].fo) return items;
  if (Object.values(S.logs).some((L) => L.s === sid && L.d > b.from && L.d < ds && isDone(L))) return items; // wyrównanie działa tylko raz
  return items.map((it) => (b.n[it.slot] && it.blk === 'main' && it.o[1] + b.n[it.slot] > 1 ? Object.assign({}, it, { o: [it.o[0], it.o[1] + b.n[it.slot], it.o[2]], bal: b.n[it.slot] }) : it));
}
const focusBase = (sid, ds) => { const k = S.focus && S.focus[ds]; if (k) delete S.focus[ds]; saveOff = true; try { return sid === 'ext' && !ownDef(ds) ? [] : sessionItems(sid, ds); } finally { saveOff = false; if (k) S.focus[ds] = k; } };
// ---------- zapis po treningu ----------
function focusLog(sid, ds) { // po zakończeniu: co wyszło i jak wyrównać resztę tygodnia
  const L = S.logs[logKey(sid, ds)], f = (S.focus || {})[ds]; if (!L || !f || f.sid !== sid && !(sid === 'ext' && f.own)) return; const m = f.m; let n = 0, hit = 0, all = 0;
  const items = f.own ? sessionItems('ext', ds) : sessionItems(sid, ds);
  if (setsDone(L)) for (const id in L.ex) { if (!EX(id) || !fDirect(id, m)) continue; const it = items.find((x) => x.id === id), r = it ? parseRx(it.o[2]) : null; L.ex[id].forEach((x) => { if (!x || !x.k || x.u) return; n++; all++; if (!r || num(x.r) >= (r.time ? r.sec : r.hi)) hit++; }); } else n = f.t;
  const old = L.fo || {}; L.fo = { g: f.g, m, lv: f.lv, t: f.t, n, hit: all ? +(hit / all).toFixed(2) : 0 }; if (old.fb != null) L.fo.fb = old.fb; focusBalance(f, sid, ds);
}
function focusBalance(f, sid0, ds) {
  if (!f.eq || !S.plan || S.plan.lib) return; const D = Object.assign({}, f.d), u = ymd(addD(parseD(ds), 7)); if (f.own) f.m.forEach((x) => { D[x] = Math.round(f.t / f.m.length); }); S.fbal = S.fbal || {}; for (const k in S.fbal) if (S.fbal[k].u < ds || S.fbal[k].from === ds) delete S.fbal[k]; const seen = new Set();
  for (let i = 1; i <= 7; i++) { const d = ymd(addD(parseD(ds), i)), s = sesOn(d); if (!isTrain(s) || seen.has(s) || S.fbal[s]) continue; seen.add(s); const n = {}; let plus = 0;
    for (const it of sessionItems(s, d)) { if (it.blk !== 'main' || it.ramp || it.ss) continue; const p = EX(it.id).p; if (i <= 2 && p.some((x) => f.m.includes(x) && D[x] > 2) && it.o[1] > 2) { n[it.slot] = -1; p.forEach((x) => { if (D[x]) D[x]--; }); } else if (plus < 3 && it.o[1] < 5 && p.some((x) => D[x] < 0 && !f.m.includes(x))) { n[it.slot] = 1; plus++; p.forEach((x) => { if (D[x] < 0) D[x]++; }); } }
    if (Object.keys(n).length) S.fbal[s] = { from: ds, u, n }; }
}
const balOf = (sid, ds) => sessionItems(sid, ds).filter((x) => x.bal);
// ---------- ekran ----------
function focusLine(sid, ds) {
  if (sid === 'ext' && ownDef(ds) && !((S.focus || {})[ds] || {}).own) return '';
  const f = focusOf(sid, ds) || (sid === 'ext' && (S.focus || {})[ds] && S.focus[ds].own ? S.focus[ds] : null), b = f ? [] : balOf(sid, ds);
  let h = `<button type="button" class="focb press${f ? ' on' : ''}" data-act="focus" data-sid="${sid}" data-ds="${ds}">${icon('target')}<span>${f ? `<b>Dziś: ${esc(fName(f.g))}, ${FLV[f.lv][0].toLowerCase()}</b><small>${f.t} ${pl(f.t, 'seria', 'serie', 'serii')}. Stuknij, żeby zmienić</small>` : `<b>Postaw na jedną partię</b><small>Wybierz mięśnie i intensywność</small>`}</span>${icon('chev', 'chev')}</button>`;
  if (b.length) h += `<p class="focn">Po ostatniej zmianie partii wyrównuję serie: ${b.slice(0, 3).map((x) => esc(EX(x.id).n) + ' ' + (x.bal > 0 ? '+1' : '−1')).join(', ')}.</p>`; return h;
}
function focusSheet(sid, ds) {
  const rest = !isTrain(sid); if (rest) sid = 'ext'; const ex = focusOf(sid, ds) || (rest && (S.focus || {})[ds]) || null, base = rest ? [] : focusBase(sid, ds), R = recovery(), L = S.logs[logKey(sid, ds)]; if (L && L.fin) { toast('Ten trening jest już zapisany', 'warn'); return; }
  let g = ex ? ex.g.slice() : [], lv = ex ? ex.lv : 1, eq = ex && ex.eq != null ? ex.eq : S.plan && !S.plan.lib ? 1 : 0, F = null; const canEq = !!S.plan && !S.plan.lib, strong = !(S.plan && (S.plan.ans.gentle || S.plan.ans.youth && S.plan.ans.lvl === 'start'));
  const sh = openSheet('<div id="foc"></div>', { full: true, title: rest ? 'Trening wybranej partii' : 'Na co dziś stawiasz?', foot: `<button type="button" class="btn pri" id="foc-ok" disabled>Wybierz partię</button>${ex ? '<button type="button" class="btn ghost" id="foc-x">Wróć do zwykłego treningu</button>' : ''}` });
  const draw = () => {
    F = g.length ? focusBuild(sid, ds, g, lv, base) : null; const y = $('.sb', sh).scrollTop;
    let h = `<div class="fgr">${FG.map(([k, n, m]) => { const pc = Math.min(...m.slice(0, 2).map((x) => (R[x] ? R[x].pc : 100))); return `<button type="button" class="fgb${g.includes(k) ? ' on' : ''}" data-g="${k}" aria-pressed="${g.includes(k)}"><b>${n}</b><small style="--q:${recCol(pc)}"><i style="width:${pc}%"></i></small><em>${pc >= 80 ? 'gotowe' : pc >= 55 ? 'prawie gotowe' : 'zmęczone'}</em></button>`; }).join('')}</div><p class="foot">Możesz wybrać dwie partie. Pasek pokazuje, na ile mięsień odpoczął.</p>`;
    h += `<h3 class="sec">Intensywność</h3><div class="seg" role="tablist">${FLV.map((x, i) => `<button type="button" class="${lv === i ? 'on' : ''}" data-lv="${i}"${i === 2 && !strong ? ' disabled' : ''}>${x[0]}</button>`).join('')}</div><p class="foot">${FLV[lv][1]}</p>`;
    if (F) { const out = focusApply(Object.assign({}, F, { ds: 'x' }), base), now = fSets(out, F.m), was = fSets(base, F.m), t1 = Math.round(itemsMin(out) / 5) * 5, t0 = Math.round(itemsMin(base) / 5) * 5, cut = base.filter((x) => F.n[x.slot] === 0), low = base.filter((x) => F.n[x.slot] && F.n[x.slot] < x.o[1]);
      g.forEach((k, i) => { const M = F.mem[i], x = M.last && M.last.fo; if (x) h += `<div class="note why">${icon('chart')}<div><b>Pamiętam: ${fgOf(k)[1].toLowerCase()}, ${dshort(M.last.d)}</b>${FLV[x.lv][0]}, zrobione ${x.n} z ${x.t} serii${x.fb != null ? ', ocena: ' + ['za lekko', 'w sam raz', 'za mocno'][x.fb + 1] : ''}. ${M.adj > 0 ? `Dziś daję o ${M.adj} ${pl(M.adj, 'serię', 'serie', 'serii')} więcej niż na początku.` : M.adj < 0 ? 'Dziś daję mniej serii.' : 'Dziś dawka zostaje podobna.'}</div></div>`; if (F.pc[i] < 65) h += `<div class="note err">${icon('warn')}<div><b>${fgOf(k)[1]}: mięśnie jeszcze odpoczywają</b>Zmniejszam liczbę serii. Lepszy efekt da ten trening za dzień lub dwa.</div></div>`; });
      h += `<h3 class="sec">Tak to ułożę</h3><dl class="lib-n"><div><dt>${esc(fName(g)[0].toUpperCase() + fName(g).slice(1))}</dt><dd>${was && was !== now ? `<small>${was} → </small>` : ''}${now}<small> ${pl(now, 'seria', 'serie', 'serii')}</small></dd></div><div><dt>Czas</dt><dd>~${t1}<small> min${t0 && t0 !== t1 ? `, było ${t0}` : ''}</small></dd></div></dl>`;
      h += `<div class="list">${out.filter((x) => x.blk === 'main').map((x) => `<div class="exr" data-act="ex" data-id="${x.id}" role="button" tabindex="0">${thumbHtml(x.id)}<span class="dt"><b>${esc(EX(x.id).n)}</b><small>${x.o[1]} × ${esc(rxLabel(x.o[2], EX(x.id)))}${/^fo_/.test(x.slot) ? ' · nowe' : ''}</small></span></div>`).join('')}</div>`;
      if (cut.length || low.length) h += `<p class="foot">${cut.length ? 'Dziś wypada: ' + cut.map((x) => esc(EX(x.id).n)).join(', ') + '. ' : ''}${low.length ? 'Mniej serii: ' + low.map((x) => esc(EX(x.id).n)).join(', ') + '.' : ''}</p>`;
      if (canEq) h += `<button type="button" class="focq press" data-eq aria-pressed="${!!eq}"><span><b>Wyrównaj kolejne treningi</b><small>Przez 7 dni oddam to, co dziś wypada, i odejmę od mocno zrobionej partii</small></span><i class="${eq ? 'on' : ''}"></i></button>`; else h += `<p class="foot">${S.plan ? 'Gotowy plan' : 'Stały plan'} zostaje bez zmian, zmieniam tylko ten jeden trening.</p>`;
    }
    $('#foc', sh).innerHTML = h; $('.sb', sh).scrollTop = y; hydrateThumbs(sh); const b = $('#foc-ok', sh); b.disabled = !F; b.textContent = F ? (rest ? 'Zacznij trening' : 'Ułóż trening') : 'Wybierz partię'; };
  sh.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { const k = b.dataset.g, i = g.indexOf(k); if (i >= 0) g.splice(i, 1); else { g.push(k); if (g.length > 2) g.shift(); } haptic(); draw(); } else if (b.dataset.lv) { lv = +b.dataset.lv; haptic(); draw(); } else if ('eq' in b.dataset) { eq = eq ? 0 : 1; haptic(); draw(); }
    else if (b.id === 'foc-x') { if (ex.own) { if (S.own) delete S.own[ds]; if (S.xd === ds) delete S.xd; } delete S.focus[ds]; save(); if (RUN && RUN.ds === ds) runRebuild(); closeAll(); refreshAll(); toast('Zwykły trening przywrócony'); }
    else if (b.id === 'foc-ok' && F) focusUse(F, sid, ds, eq, rest); });
  draw();
}
function focusUse(F, sid, ds, eq, rest) {
  delete F.mem; F.ds = ds; F.eq = eq ? 1 : 0;
  if (rest) { const m = owBlock(ds); if (m) { toast(m, 'warn'); return; } if (S.prof.hold) { toast('Najpierw potwierdź zgodę lekarza', 'warn'); return; } const k = 'fo' + ds; S.ow = S.ow || {}; S.ow[k] = { n: fName(F.g)[0].toUpperCase() + fName(F.g).slice(1) + ', ' + FLV[F.lv][0].toLowerCase(), wu: 1, x: 1, u: Date.now(), it: F.add.map(([o, r]) => [o[0][0], o[0][1], o[0][2], r, 0]) }; F.own = 1; F.sid = '-'; }
  S.focus = S.focus || {}; S.focus[ds] = F; for (const d in S.focus) if (d < ymd(addD(parseD(TODAY), -30))) delete S.focus[d]; for (const k in S.swap) { const q = /\|fo_.*_(\d{4}-\d\d-\d\d)_/.exec(k); if (q && q[1] < ymd(addD(parseD(TODAY), -30)) || /\|fo_/.test(k) && k.includes('_' + ds + '_') && !RUN) delete S.swap[k]; }
  if (rest) { applyPlan(); save(); closeAll(); if (ds === TODAY) ownAct('owgo', { k: 'fo' + ds }); return; }
  save(); if (RUN && RUN.ds === ds && RUN.sid === sid) runRebuild(); closeAll(); refreshAll(); toast('Trening ułożony: ' + fName(F.g));
}
function focusAsk(k) { const L = S.logs[k]; if (!L || !L.fo) return ''; const f = L.fo; return `<div class="focr"><b>${esc(fName(f.g)[0].toUpperCase() + fName(f.g).slice(1))}: jak poszło?</b><div class="seg">${[['Za lekko', -1], ['W sam raz', 0], ['Za mocno', 1]].map(([n, v]) => `<button type="button" class="${f.fb === v ? 'on' : ''}" data-act="focfb" data-k="${esc(k)}" data-v="${v}">${n}</button>`).join('')}</div><p class="foot">${f.fb == null ? 'Od tego zależy liczba serii następnym razem.' : ['Następnym razem dołożę serię.', 'Zapamiętane. Gdy wyjdą wszystkie powtórzenia, sam dołożę serię.', 'Następnym razem będzie o serię mniej.'][f.fb + 1]}</p></div>`; }

// ===== szczegóły ćwiczenia, film =====
const WHERE = {};
function buildWhere() { // gdzie ćwiczenie występuje: najpierw plan z wywiadu, potem reszta bazy
  for (const k in WHERE) delete WHERE[k]; const put = (ses, slots, sid, base) => BLK.forEach((b) => (ses[b] || []).forEach((it) => [].concat(it).forEach((slot) => slots[slot].o.forEach(([id], i) => { if (base && WHERE[id]) return; WHERE[id] = { sid: sid === 'domg' ? 'dom' : sid, slot, blk: b, i, base: base ? 1 : 0 }; }))));
  if (S.plan) Object.keys(S.plan.ses).reverse().forEach((sid) => put(S.plan.ses[sid], S.plan.slots, sid));
  ['domg', 'ext', 'A', 'B', 'C', 'D', 'dom', 'mob'].forEach((sid) => { if (S.plan) put(P.ses0[sid], P.slots0, sid, 1); else put(sid === 'dom' ? HOME : P.ses0[sid], P.slots0, sid); });
  for (const id in P.ex) if (P.ex[id].m && P.ex[id].own !== 2 && !WHERE[id]) { const b = P.ex[id].m.b; WHERE[id] = { sid: '', slot: '', blk: b.includes('main') || b.includes('mob') ? 'main' : b[0] || 'pre', i: 0, base: 1 }; }
}
const whereTxt = (w) => (w.base ? 'Baza ćwiczeń' : TT[w.sid]);
const TLAB = { kg: 'Z obciążeniem', bw: 'Masa ciała', as: 'Z asystą (kg wsparcia)', time: 'Na czas', cardio: 'Cardio' };
function exHist(id) {
  return Object.values(S.logs).filter((L) => L.ex && L.ex[id] && L.ex[id].some((x) => x && x.k && !x.u)).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.st || 0) - (a.st || 0)));
}
function openEx(id) {
  const e = EX(id), w = WHERE[id];
  let h = XS[id] ? figHtml(id, 'big') : '';
  h += `<div class="xd-h"><span class="chip c" style="--c:var(--${e.g})">${esc(GNAME[e.g])}</span><span class="chip">${esc(e.eq)}</span><span class="chip">${esc(TLAB[e.t])}</span>${e.sd ? '<span class="chip">Na każdą stronę</span>' : ''}</div>`;
  if (w) h += `<p class="foot" style="margin:6px 2px 0">${e.own ? 'Twoje własne ćwiczenie' : (w.base ? 'Spoza Twojego planu' : 'W planie') + `: <b style="color:var(--t2)">${esc(whereTxt(w))}</b>`} · ${esc(P.blocks[w.blk].name.toLowerCase())}${w.i ? ' · zamiennik ' + w.i : ''}</p>`;
  if (e.why) h += `<div class="note why">${icon('target')}<div><b>Po co</b>${esc(e.why)}</div></div>`;
  h += `<h3 class="sec">Mięśnie</h3>${mapHtml(e)}<div class="musl">` +
    (e.p.length ? `<div><span>Główne</span><span>${esc(musList(e.p))}</span></div>` : '') +
    (e.s.length ? `<div><span>Pomocnicze</span><span>${esc(musList(e.s))}</span></div>` : '') +
    (e.st.length ? `<div><span>Rozciągane</span><span>${esc(musList(e.st))}</span></div>` : '') + '</div>';
  if (e.steps.length) h += `<h3 class="sec">Jak wykonać</h3><ol class="steps">${e.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;
  if (e.err) h += `<div class="note err">${icon('warn')}<div><b>Najczęstszy błąd</b>${esc(e.err)}</div></div>`;
  if (e.lord) h += `<div class="note lord">${icon('spine')}<div><b>Przy lordozie</b>${esc(e.lord)}</div></div>`;
  if (e.v) h += `<h3 class="sec">Film instruktażowy</h3><button type="button" class="vid press" data-act="video" data-id="${id}"><span class="vt" style="background-image:url('https://i.ytimg.com/vi/${e.v}/mqdefault.jpg')"></span><span class="dt"><b>${esc(e.vt || e.n)}</b><small>${esc(e.vc || 'YouTube')}</small></span>${icon('chev', 'chev')}</button>`;
  else if (e.q) h += `<h3 class="sec">Film</h3><a class="vid press yq" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.q)}" target="_blank" rel="noopener"><span class="vt">${icon('search')}</span><span class="dt"><b>Znajdź film na YouTube</b><small>Otworzy wyszukiwanie dokładnie tego wariantu</small></span>${icon('chev', 'chev')}</a>`;
  const hist = exHist(id);
  if (hist.length) {
    const best = hist.reduce((b, L) => { L.ex[id].forEach((x) => { if (x && x.k && !x.u && (!b || e1rm(x, e.t) > e1rm(b, e.t))) b = x; }); return b; }, null);
    h += `<h3 class="sec">Historia</h3>`;
    if (best && (e.t === 'kg' || e.t === 'as' || e.t === 'bw')) h += `<div class="note why" style="margin:0 0 10px">${icon('trophy')}<div><b>Najlepsza seria</b>${esc(setStr(best, e))}${e.t === 'kg' && num(best.w) ? ' · szacowany maks. ' + fmt(e1rm(best), 0) + ' kg' : ''}</div></div>`;
    h += '<div class="hist">' + hist.slice(0, 6).map((L) => `<div class="h"><span>${dshort(L.d)} · ${esc(logName(L))}</span><b>${L.ex[id].filter((x) => x && x.k && !x.u).map((x) => setStr(x, e)).join(', ')}</b></div>`).join('') + '</div>';
  }
  if (e.own !== 2) h += `<div class="twob" style="margin-top:20px">${hasBar(id) ? `<button type="button" class="btn sec2 sm2" data-act="plates" data-id="${id}">${icon('gym')}Talerze</button>` : ''}<button type="button" class="btn sec2 sm2" data-act="${e.own ? 'exedit' : 'excopy'}" data-id="${id}">${icon('plus')}${e.own ? 'Edytuj' : 'Zrób własną wersję'}</button></div>`;
  const sh = openSheet(h, { full: true, title: esc(e.n), tone: e.g });
  sheetViewer(sh, id);
}
function openVideo(id) {
  const e = EX(id);
  if (!e.v) return;
  const url = 'https://www.youtube.com/watch?v=' + e.v;
  let h = navigator.onLine === false ? `<div class="empty">Film wymaga internetu. Połącz się i spróbuj ponownie.</div>` :
    `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${e.v}?rel=0&playsinline=1&modestbranding=1" title="${esc(e.vt || e.n)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  h += `<p style="margin:12px 2px 0;font-weight:600">${esc(e.vt || '')}</p><p class="foot" style="margin-top:4px">${esc(e.vc || '')}</p>`;
  h += `<a class="btn sec2" href="${url}" target="_blank" rel="noopener" style="margin-top:14px">${icon('ext')}Otwórz w YouTube</a>`;
  openSheet(h, { title: esc(e.n) });
}

// ===== własne ćwiczenia i treningi =====
// S.cx: ćwiczenia, S.ow: treningi, S.own: który własny trening robię danego dnia (jako „ext”). Usunięte mają x:1 i zostają, bo wskazuje na nie historia.
const isOwnEx = (id) => /^c_/.test(id), isOwnSl = (sl) => /^ow_/.test(sl);
const RXO = ['1–3', '3–5', '5–8', '6–10', '8–12', '10–15', '12–20', '15–25', 't20', 't30', 't45', 't60', 't90', 't120', 't300', 't600', 't1200', 't1800'];
const cleanT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const ytId = (u) => { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})(?![\w-])/.exec(String(u || '')); return m ? m[1] : ''; };
const grpOf = (m) => Object.keys(GRP).find((g) => GRP[g].includes(m)) || (['serr', 'hipflex'].includes(m) ? 'abs' : m === 'tib' ? 'legs' : m === 'neck' ? 'back' : 'back');
// dane z zewnątrz (kod, kopia, chmura) zawsze przechodzą przez to sito
function cleanCx(c) {
  if (!c || typeof c !== 'object' || !cleanT(c.n, 70)) return null; const M = (a) => (Array.isArray(a) ? [...new Set(a.filter((m) => has(MUS, m)))].slice(0, 6) : []), p = M(c.p);
  return { n: cleanT(c.n, 70), g: has(GNAME, c.g) ? c.g : p.length ? grpOf(p[0]) : 'back', eq: cleanT(c.eq, 40) || 'Własne', t: ['kg', 'bw', 'as', 'time', 'cardio'].includes(c.t) ? c.t : 'kg', sd: c.sd ? 1 : 0, p, s: M(c.s).filter((m) => !p.includes(m)), steps: (Array.isArray(c.steps) ? c.steps : []).map((x) => cleanT(x, 200)).filter(Boolean).slice(0, 8), src: typeof c.src === 'string' && P.ex[c.src] && !isOwnEx(c.src) ? c.src : '', v: /^[\w-]{11}$/.test(c.v) ? c.v : '', x: c.x ? 1 : 0, u: num(c.u) };
}
function cleanOw(w) {
  if (!w || typeof w !== 'object' || !cleanT(w.n, 40) || !Array.isArray(w.it)) return null;
  return { n: cleanT(w.n, 40), wu: w.wu ? 1 : 0, x: w.x ? 1 : 0, u: num(w.u), it: w.it.filter((i) => Array.isArray(i) && typeof i[0] === 'string' && has(P.ex, i[0])).slice(0, 30).map((i) => [i[0], clamp(Math.round(num(i[1])) || 3, 1, 12), RXO.includes(i[2]) || /^\d{1,2}(–\d{1,2})?$/.test(i[2]) && num(i[2]) > 0 || /^t[1-9]\d{1,3}$/.test(i[2]) ? i[2] : P.ex[i[0]].t === 'time' ? 't30' : '8–12', clamp(Math.round(num(i[3])), 0, 600), i[4] ? 1 : 0]) };
}
function regOwn() {
  for (const id in P.ex) if (isOwnEx(id)) { delete P.ex[id]; delete XS[id]; delete exCache[id]; delete LOADS[id]; if (typeof LIBT === 'object') delete LIBT[id]; }
  for (const id in S.cx || {}) { const c = cleanCx(S.cx[id]); if (!isOwnEx(id) || !c) continue; const r = c.src ? P.ex[c.src] : null;
    P.ex[id] = { n: c.n, g: c.g, eq: c.eq, t: c.t, sd: c.sd, p: c.p, s: c.s, st: [], why: '', steps: c.steps.length ? c.steps : r ? r.steps : [], err: '', v: c.v, vt: c.n, vc: 'YouTube', own: c.x ? 2 : 1, src: c.src, m: { pat: r && r.m && r.m.pat || '', kit: [], lv: 1, c: [], b: ['main'] } }; if (c.src && XS[c.src]) XS[id] = XS[c.src]; }
  for (const k in P.ses) if (/^ow_/.test(k)) delete P.ses[k]; for (const k in P.slots) if (isOwnSl(k)) delete P.slots[k];
  for (const k in S.ow || {}) { const w = cleanOw(S.ow[k]); if (!w || !w.it.length) continue; const main = []; let grp = null;
    w.it.forEach(([id, n, rx, rest, ss], i) => { const sl = 'ow_' + k + '_' + i; P.slots[sl] = { o: [[id, n, rx]], rest }; if (grp) { grp.push(sl); if (!ss) grp = null; } else if (ss && i < w.it.length - 1) { grp = [sl]; main.push(grp); } else main.push(sl); });
    const E0 = P.ses0.ext; P.ses['ow_' + k] = { letter: '+', title: w.n, tone: 'acc', kind: 'gym', own: k, note: 'Twój trening. Serie i powtórzenia są dokładnie takie jak w edytorze, fazy programu ich nie zmieniają.', warm: w.wu ? E0.warm : [], pre: w.wu ? E0.pre : [], main, post: w.wu ? E0.post : [] }; }
}
const ownDef = (ds) => { const k = S.own && S.own[ds || TODAY]; return k && P.ses['ow_' + k] || null; };
const sesT = (sid, ds) => (sesDef(sid, ds) || P.ses[sid] || {}).title || TT[sid] || '';
const logName = (L) => (L.nm ? cleanT(L.nm, 40) : TT[L.s] || '');
const ownList = () => Object.keys(S.ow || {}).filter((k) => !S.ow[k].x && P.ses['ow_' + k]).sort((a, b) => num(S.ow[b].u) - num(S.ow[a].u));
const exLive = (id) => P.ex[id] && P.ex[id].own !== 2 && WHERE[id];
const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

// ---------- wybór ćwiczenia: jedna lista dla edytora, importu i „podobne do” ----------
function pickEx(title, cb, o) {
  o = o || {}; let q = '', g = 'all', n = 30, tm = null;
  const list = () => { const Q = norm(q.trim()).split(/\s+/).filter(Boolean); return Object.keys(P.ex).filter((id) => { const e = P.ex[id]; if (!exLive(id) || o.noOwn && e.own || g === 'own' && !e.own || g !== 'all' && g !== 'own' && e.g !== g) return false; if (!Q.length) return o.all || WHERE[id].blk === 'main'; const T = LIBT[id] || (LIBT[id] = norm(e.n + ' ' + e.eq + ' ' + musList(e.p.concat(e.s, e.st)))); return Q.every((w) => T.includes(w)); }).sort((a, b) => (P.ex[b].own ? 1 : 0) - (P.ex[a].own ? 1 : 0) || rankOf(a) - rankOf(b) || (P.ex[a].n.length - P.ex[b].n.length) * (Q.length ? 1 : 0) || LCOL.compare(P.ex[a].n, P.ex[b].n)); };
  const sh = openSheet(`<label class="search">${icon('search')}<input type="search" placeholder="Szukaj: nazwa, sprzęt, mięsień" autocomplete="off" enterkeyhint="search" aria-label="Szukaj ćwiczenia"></label><div class="hs" style="margin:12px 0 4px"></div><div class="pxr"></div>`, { full: true, title }), ent = stack.find((x) => x.sh === sh);
  const draw = () => { const L = list(); $('.hs', sh).innerHTML = [['all', 'Wszystkie']].concat(!o.noOwn && Object.values(P.ex).some((e) => e.own === 1) ? [['own', 'Własne']] : [], Object.entries(GNAME)).map(([k, t]) => `<button type="button" class="chip${g === k ? ' c' : ''}" style="--c:var(--${GNAME[k] ? k : 'acc'})" data-pg="${k}">${t}</button>`).join('');
    $('.pxr', sh).innerHTML = (L.length ? `<div class="list" style="margin-top:8px">${L.slice(0, n).map((id) => `<div class="exr" role="button" tabindex="0" data-px="${id}">${thumbHtml(id)}<span class="dt"><b>${esc(P.ex[id].n)}</b><small>${esc(P.ex[id].eq)}</small></span>${icon('plus', 'chev')}</div>`).join('')}</div>` : '<div class="empty">Nic nie znaleziono. Spróbuj krótszej nazwy.</div>') + (L.length > n ? `<button type="button" class="btn sec2" data-pm="1">Pokaż kolejne (${L.length - n})</button>` : '') + (o.extra || ''); hydrateThumbs(sh); };
  sh.addEventListener('input', (e) => { if (e.target.type !== 'search') return; q = e.target.value; n = 30; clearTimeout(tm); tm = setTimeout(draw, 120); });
  sh.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.px) { e.preventDefault(); e.target.click(); } });
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-px],[data-pg],[data-pm],[data-pex]'); if (!b) return; haptic(); if (b.dataset.pg) { g = b.dataset.pg; n = 30; draw(); } else if (b.dataset.pm) { n += 40; draw(); } else { closeSheet(ent); cb(b.dataset.px || '', b.dataset.pex); } });
  draw();
}

// ---------- edytor ćwiczenia ----------
const EQN = ['Hantle', 'Sztanga', 'Wyciąg', 'Maszyna', 'Kettlebell', 'Gumy', 'Drążek', 'Bez sprzętu'];
function exEditor(id, from, done) {
  const D = id ? cleanCx(S.cx[id]) : { n: '', g: '', eq: '', t: 'kg', sd: 0, p: [], s: [], steps: [], src: '', v: '' }; let link = D.v ? 'https://youtu.be/' + D.v : '', txt = D.steps.join('\n');
  const base = (x) => { const e = P.ex[x]; if (!e) return; D.src = e.own ? e.src : x; D.p = e.p.slice(); D.s = e.s.slice(); D.t = e.t; D.sd = e.sd ? 1 : 0; D.eq = e.eq; D.g = e.g; if (!D.n && from) D.n = cleanT(e.n + ' (moja wersja)', 70); if (!txt) txt = e.steps.join('\n'); }; if (from) base(from);
  const sh = openSheet('', { full: true, title: id ? 'Edytuj ćwiczenie' : 'Nowe ćwiczenie', foot: `<button type="button" class="btn pri" data-xe="save">Zapisz ćwiczenie</button>` }), ent = stack.find((x) => x.sh === sh);
  const ch = (k, v, t, on) => `<button type="button" class="chip big${on ? ' on' : ''}" aria-pressed="${on}" data-xe="${k}" data-v="${v}">${t}</button>`;
  const draw = () => { const y = $('.sb', sh).scrollTop; $('.sb', sh).innerHTML = `<label class="fl" for="xe-n">Nazwa</label><input class="inp w" id="xe-n" maxlength="70" placeholder="np. Wiosło na maszynie w mojej siłowni" value="${esc(D.n)}">` +
      `<h4 class="fl">Podobne do <small>da animację, mięśnie i technikę</small></h4>${D.src && P.ex[D.src] ? `<div class="exr card">${thumbHtml(D.src)}<span class="dt"><b>${esc(P.ex[D.src].n)}</b><small>Animacja z tego ćwiczenia</small></span><button type="button" class="sw" data-xe="nosrc" aria-label="Usuń animację">${icon('x')}</button></div>` : ''}<button type="button" class="btn sec2 sm2" data-xe="src">${icon('search')}${D.src ? 'Wybierz inne' : 'Znajdź podobne w bazie'}</button>` +
      `<h4 class="fl">Jak zapisujesz serie</h4><div class="chips">${[['kg', 'Ciężar i powtórzenia'], ['bw', 'Same powtórzenia'], ['time', 'Czas'], ['as', 'Z asystą'], ['cardio', 'Cardio']].map(([v, t]) => ch('t', v, t, D.t === v)).join('')}</div>` +
      `<h4 class="fl">Mięśnie główne <small>do nich liczę serie</small></h4><div class="chips">${MORDER.map((m) => ch('p', m, cap1(MUS[m]), D.p.includes(m))).join('')}</div>` +
      `<h4 class="fl">Mięśnie pomocnicze <small>opcjonalnie</small></h4><div class="chips">${MORDER.filter((m) => !D.p.includes(m)).map((m) => ch('s', m, cap1(MUS[m]), D.s.includes(m))).join('')}</div>` +
      `<h4 class="fl">Sprzęt</h4><div class="chips">${EQN.concat(D.eq && !EQN.includes(D.eq) ? [D.eq] : []).map((v) => ch('eq', esc(v), esc(v), D.eq === v)).join('')}</div><h4 class="fl">Strony</h4><div class="chips">${ch('sd', 0, 'Obie naraz', !D.sd)}${ch('sd', 1, 'Każda osobno', !!D.sd)}</div>` +
      `<label class="fl" for="xe-s">Technika <small>każda linia to osobny krok</small></label><textarea class="inp w ta" id="xe-s" rows="4" maxlength="1200" placeholder="np. Ustawienie siedziska na 4">${esc(txt)}</textarea><label class="fl" for="xe-v">Film z YouTube <small>opcjonalnie</small></label><input class="inp w" id="xe-v" inputmode="url" placeholder="Wklej link" value="${esc(link)}">` + (id ? `<button type="button" class="btn dang" data-xe="del" style="margin-top:22px">${icon('trash')}Usuń ćwiczenie</button><p class="foot">Zapisane serie zostaną w historii.</p>` : ''); $('.sb', sh).scrollTop = y; hydrateThumbs(sh); tidy(sh); };
  sh.addEventListener('input', (e) => { const t = e.target; if (t.id === 'xe-n') D.n = t.value; else if (t.id === 'xe-s') txt = t.value; else if (t.id === 'xe-v') link = t.value; });
  sh.addEventListener('click', async (e) => { const b = e.target.closest('[data-xe]'); if (!b) return; const k = b.dataset.xe, v = b.dataset.v; haptic();
    if (k === 'src') { pickEx('Podobne do', (x) => { base(x); draw(); }, { noOwn: 1, all: 1 }); return; } if (k === 'nosrc') D.src = ''; else if (k === 't' || k === 'eq') D[k] = v; else if (k === 'sd') D.sd = +v;
    else if (k === 'p' || k === 's') { const A = D[k], i = A.indexOf(v); if (i >= 0) A.splice(i, 1); else if (A.length >= 6) { toast('Najwyżej 6 mięśni', 'warn'); return; } else A.push(v); if (k === 'p') { D.s = D.s.filter((m) => m !== v); D.g = D.p.length ? grpOf(D.p[0]) : ''; } }
    else if (k === 'del') { if (RUN && RUN.items.some((x) => x.id === id)) { toast('To ćwiczenie jest w trwającym treningu', 'warn'); return; } const use = ownList().filter((w) => S.ow[w].it.some((x) => x[0] === id)); if (!(await confirmDlg('Usunąć ćwiczenie?', 'Zniknie z listy' + (use.length ? ' i z treningów: ' + use.map((w) => S.ow[w].n).join(', ') : '') + '. Historia zostanie.', 'Usuń', true))) return; use.forEach((w) => { S.ow[w].it = S.ow[w].it.filter((x) => x[0] !== id); S.ow[w].u = Date.now(); if (!S.ow[w].it.length) S.ow[w].x = 1; }); for (const s in S.swap) if (S.swap[s] === id) delete S.swap[s]; S.cx[id].x = 1; S.cx[id].u = Date.now(); applyPlan(); save(); closeAll(); refreshAll(); toast('Ćwiczenie usunięte'); return; }
    else if (k === 'save') {
      if (!cleanT(D.n, 70)) { toast('Wpisz nazwę ćwiczenia', 'warn'); $('#xe-n', sh).focus(); return; } if (!D.p.length && D.t !== 'cardio') { toast('Zaznacz przynajmniej jeden mięsień główny', 'warn'); return; } if (link.trim() && !ytId(link)) { toast('To nie jest link do filmu na YouTube', 'warn'); return; }
      const nn = norm(cleanT(D.n, 70)), dup = Object.keys(P.ex).find((x) => x !== id && P.ex[x].own !== 2 && norm(P.ex[x].n) === nn); if (dup) { toast('Ćwiczenie o tej nazwie już jest w bazie', 'warn'); return; }
      const nid = id || newId('c_'); S.cx = S.cx || {}; S.cx[nid] = cleanCx(Object.assign({}, D, { v: ytId(link), steps: txt.split('\n'), u: Date.now() })); applyPlan(); if (stillMem) [...stillMem.keys()].filter((x) => x.startsWith(nid + '|')).forEach((x) => { stillMem.delete(x); }); resetStillOf(nid); save(); closeSheet(ent); toast(id ? 'Zapisano zmiany' : 'Ćwiczenie dodane'); if (done) done(nid); else { if (id) closeAll(); refreshAll(); if (RUN && RUN.items.some((x) => x.id === nid)) runRebuild(); } return; }
    draw(); });
  draw();
}
const resetStillOf = (id) => sdb().then((db) => { if (!db) return; try { const st = db.transaction('kv', 'readwrite').objectStore('kv'), r = st.getAllKeys(); r.onsuccess = () => r.result.filter((k) => String(k).startsWith(id + '|')).forEach((k) => st.delete(k)); } catch (e) { } });

// ---------- edytor treningu ----------
function sesToItems(sid) { return sessionItems(sid).filter((it) => it.blk === 'main').map((it) => [it.id, it.o[1], it.o[2], it.rest || 60, it.ss && it.ssi < it.ssn - 1 ? 1 : 0]); }
function owEditor(k, init) {
  const D = JSON.parse(JSON.stringify(k ? cleanOw(S.ow[k]) : init || { n: '', it: [], wu: 1 })); let dirty = !!init;
  const sh = openSheet('', { full: true, title: k ? 'Edytuj trening' : 'Nowy trening', tone: 'acc', foot: `<button type="button" class="btn pri" data-we="save">Zapisz trening</button>` }), ent = stack.find((x) => x.sh === sh);
  const mins = () => { const L = D.it.map(([id, n, rx, rest, ss]) => ({ id, o: [id, n, rx], rest, ss, ssi: 0, ssn: ss ? 2 : 1 })); return L.length ? Math.max(5, Math.round(itemsMin(L) / 5) * 5) + (D.wu ? 10 : 0) : 0; };
  const step = (key, i, t, lab) => `<div class="stp"><button type="button" data-we="${key}-" data-i="${i}" aria-label="${lab} mniej">−</button><span class="num">${t}</span><button type="button" data-we="${key}+" data-i="${i}" aria-label="${lab} więcej">+</button></div>`;
  const draw = () => { const y = $('.sb', sh).scrollTop, V = {}; D.it.forEach(([id, n]) => { const e = P.ex[id]; e.p.forEach((m) => { const g = grpOf(m); V[g] = V[g] || {}; V[g][id] = n; }); }); const vol = Object.entries(V).map(([g, o]) => [g, Object.values(o).reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]);
    $('.sb', sh).innerHTML = `<label class="fl" for="we-n">Nazwa</label><input class="inp w" id="we-n" maxlength="40" placeholder="np. Góra w 40 minut" value="${esc(D.n)}">` + (D.it.length ? `<div class="chips" style="margin:12px 0"><span class="chip c" style="--c:var(--acc)">${icon('clock')}ok. ${mins()} min</span>${vol.map(([g, n]) => `<span class="chip c" style="--c:var(--${g})">${GNAME[g]} ${n}</span>`).join('')}</div>` : `<p class="lead" style="margin:14px 0">Dodaj ćwiczenia z bazy albo własne. Potem ustaw serie, powtórzenia i przerwy.</p>`) +
      D.it.map(([id, n, rx, rest, ss], i) => { const e = P.ex[id], RO = RXO.filter((r) => (e.t === 'time' || e.t === 'cardio') === (r[0] === 't')), opts = RO.includes(rx) ? RO : [rx].concat(RO); return `<div class="wei card${ss ? ' lk1' : ''}${i && D.it[i - 1][4] ? ' lk2' : ''}" style="--c:var(--${e.g})"><div class="weh">${thumbHtml(id)}<b data-act="ex" data-id="${id}">${esc(e.n)}</b><button type="button" class="sw" data-we="rm" data-i="${i}" aria-label="Usuń z treningu">${icon('trash')}</button></div><div class="weg"><div><small>Serie</small>${step('n', i, n, 'Serie')}</div><div><small>${e.t === 'time' || e.t === 'cardio' ? 'Czas' : 'Powtórzenia'}</small><select class="rin" data-wr="${i}" aria-label="Zakres">${opts.map((r) => `<option value="${esc(r)}"${r === rx ? ' selected' : ''}>${esc(rxLabel(r).replace(' powt.', ''))}</option>`).join('')}</select></div><div><small>Przerwa</small>${step('r', i, rest ? restLabel(rest) : 'brak', 'Przerwa')}</div></div><div class="wef"><button type="button" class="tbtn" data-we="up" data-i="${i}"${i ? '' : ' disabled'}>Wyżej</button><button type="button" class="tbtn" data-we="dn" data-i="${i}"${i < D.it.length - 1 ? '' : ' disabled'}>Niżej</button>${i < D.it.length - 1 ? `<button type="button" class="tbtn" data-we="ss" data-i="${i}">${ss ? 'Rozłącz superserię' : 'Połącz z następnym'}</button>` : ''}</div></div>`; }).join('') +
      `<button type="button" class="btn sec2" data-we="add" style="margin-top:12px">${icon('plus')}Dodaj ćwiczenie</button><div class="list" style="margin-top:16px"><div class="row"><span class="dt"><b>Rozgrzewka i rozciąganie</b><small>Dodaje ok. 10 min</small></span><button type="button" class="tog${D.wu ? ' on' : ''}" role="switch" aria-checked="${!!D.wu}" aria-label="Rozgrzewka i rozciąganie" data-we="wu"></button></div></div>`; $('.sb', sh).scrollTop = y; hydrateThumbs(sh); tidy(sh); };
  sh.addEventListener('input', (e) => { if (e.target.id === 'we-n') { D.n = e.target.value; dirty = 1; } }); sh.addEventListener('change', (e) => { const i = e.target.dataset.wr; if (i != null) { D.it[+i][2] = e.target.value; dirty = 1; draw(); } });
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-we]'); if (!b) return; const a = b.dataset.we, i = +b.dataset.i, x = D.it[i]; haptic(); dirty = 1;
    if (a === 'add') { pickEx('Dodaj ćwiczenie', (id, ex) => { const put = (id) => { if (D.it.length >= 30) { toast('Najwyżej 30 ćwiczeń', 'warn'); return; } if (D.it.some((y) => y[0] === id)) { toast('To ćwiczenie już jest na liście', 'warn'); return; } const o = baseDose(id), t = P.ex[id].t, tm = t === 'time' || t === 'cardio'; D.it.push([id, t === 'cardio' ? 1 : clamp(o[1], 2, 4), tm === (o[2][0] === 't') ? o[2] : tm ? 't30' : '8–12', t === 'cardio' ? 0 : P.ex[id].m && isCompound(P.ex[id]) ? 120 : 75, 0]); draw(); const sb = $('.sb', sh); sb.scrollTop = sb.scrollHeight; }; if (ex) exEditor('', '', put); else put(id); }, { extra: `<button type="button" class="btn sec2" data-pex="1" style="margin-top:12px">${icon('plus')}Nie ma na liście? Dodaj własne</button>` }); return; }
    if (a === 'rm') { if (i && D.it[i - 1][4] && !x[4]) D.it[i - 1][4] = 0; D.it.splice(i, 1); if (D.it.length) D.it[D.it.length - 1][4] = 0; } else if (a === 'up' || a === 'dn') { const j = a === 'up' ? i - 1 : i + 1, A = D.it, s1 = A[i][4], s2 = A[j][4]; [A[i], A[j]] = [A[j], A[i]]; A[i][4] = s1; A[j][4] = s2; } else if (a === 'n-') x[1] = Math.max(1, x[1] - 1); else if (a === 'n+') x[1] = Math.min(12, x[1] + 1); else if (a === 'r-') x[3] = Math.max(0, x[3] - 15); else if (a === 'r+') x[3] = Math.min(600, x[3] + 15); else if (a === 'ss') x[4] = x[4] ? 0 : 1; else if (a === 'wu') D.wu = D.wu ? 0 : 1;
    else if (a === 'save') { if (!cleanT(D.n, 40)) { toast('Wpisz nazwę treningu', 'warn'); $('#we-n', sh).focus(); return; } if (!D.it.length) { toast('Dodaj przynajmniej jedno ćwiczenie', 'warn'); return; } if (RUN && S.own && S.own[RUN.ds] === k && k) { toast('Ten trening trwa. Zmienisz go po zakończeniu', 'warn'); return; } const nk = k || newId('w'); S.ow = S.ow || {}; S.ow[nk] = Object.assign(cleanOw(D), { u: Date.now() }); if (k) for (const s in S.swap) if (s.includes('|ow_' + k + '_')) delete S.swap[s]; applyPlan(); save(); dirty = 0; closeAll(); refreshAll(); toast('Trening zapisany'); owSheet(nk); return; }
    draw(); });
  draw();
}
// karta treningu: co można z nim zrobić
function owSheet(k) {
  const w = P.ses['ow_' + k]; if (!w) return; const d = S.ow[k], n = Object.values(S.logs).filter((L) => L.own === k && isDone(L)).length, r = (a, ic, c, t, s) => `<button type="button" class="row press" data-act="${a}" data-k="${k}"><span class="badge xs" style="--c:var(--${c})">${icon(ic)}</span><span class="dt"><b${c === 'bad' ? ' style="color:var(--bad)"' : ''}>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${icon('chev', 'chev')}</button>`;
  openSheet(`<p class="lead">${d.it.length} ${pl(d.it.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ${n ? `zrobiony ${n} ${pl(n, 'raz', 'razy', 'razy')}` : 'jeszcze nierobiony'}</p><div class="list">${d.it.map(([id, s, rx]) => `<div class="exr" data-act="ex" data-id="${id}" role="button" tabindex="0">${thumbHtml(id)}<span class="dt"><b>${esc(P.ex[id].n)}</b><small>${P.ex[id].t === 'cardio' ? '' : s + ' × '}${esc(rxLabel(rx, P.ex[id]))}</small></span></div>`).join('')}</div><div class="list" style="margin-top:16px">` + r('owday', 'cal', 'back', 'Dodaj do planu', 'Na wybrany wolny dzień') + r('owedit', 'gym', 'acc', 'Edytuj', '') + r('owshare', 'ext', 'abs', 'Udostępnij kod', 'Znajomy wklei go w swojej aplikacji') + r('owcopy', 'plus', 'arms', 'Zduplikuj', '') + r('owdel', 'trash', 'bad', 'Usuń', '') + '</div>', { full: true, title: esc(w.title), tone: 'acc', foot: `<button type="button" class="btn pri" data-act="owgo" data-k="${k}">${icon('play')}Zacznij teraz</button>` });
}
function owHtml() {
  const L = ownList(), row = (a, x, bd, t, s, c) => `<button type="button" class="row press" data-act="${a}"${x}><div class="badge s" style="--c:var(--${c || 'acc'})">${bd}</div><span class="dt"><b>${t}</b><small>${s}</small></span>${icon('chev', 'chev')}</button>`;
  return `<h3 class="sec">Moje treningi</h3><div class="list">${L.map((k) => row('owopen', ` data-k="${k}"`, icon('gym'), esc(S.ow[k].n), `${S.ow[k].it.length} ${pl(S.ow[k].it.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${owMin(k)} min`)).join('')}${row('ownew', '', icon('plus'), 'Nowy trening', 'Od zera, z planu albo z kodu', 'ok')}</div>`;
}
const owMin = (k) => { const L = P.ses['ow_' + k].main.concat(P.ses['ow_' + k].warm, P.ses['ow_' + k].post).flat().map((sl) => ({ id: P.slots[sl].o[0][0], o: P.slots[sl].o[0], rest: P.slots[sl].rest })); return Math.max(5, Math.round(itemsMin(L) / 5) * 5); };
function owNew() {
  const T = TRAIN.filter((s) => P.ses[s]); openSheet(`<div class="list"><button type="button" class="row press" data-act="owedit" data-k=""><div class="badge s" style="--c:var(--ok)">${icon('plus')}</div><span class="dt"><b>Pusty trening</b><small>Sam dodasz ćwiczenia</small></span>${icon('chev', 'chev')}</button><button type="button" class="row press" data-act="owpaste"><div class="badge s" style="--c:var(--abs)">${icon('download')}</div><span class="dt"><b>Mam kod treningu</b><small>Od znajomego lub trenera</small></span>${icon('chev', 'chev')}</button></div><h3 class="sec" style="font-size:16px">Na podstawie Twojego planu</h3><div class="list">${T.map((s) => `<button type="button" class="row press" data-act="owfrom" data-sid="${s}"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><span class="dt"><b>${esc(TT[s])}</b><small>${esc(P.ses[s].title)}</small></span>${icon('chev', 'chev')}</button>`).join('')}</div><p class="foot">Kopia jest osobna. Twój plan się nie zmieni.</p>`, { title: 'Nowy trening' });
}
// dziś można mieć jeden trening dodatkowy; zapisanego nie nadpisuję
function owBlock(ds) { const L = S.logs[logKey('ext', ds)]; if (RUN) return 'Najpierw zakończ trwający trening'; if (L && (L.fin || setsDone(L)) ) return ds === TODAY ? 'Dziś masz już zapisany dodatkowy trening' : 'Tego dnia jest już zapisany dodatkowy trening'; return ''; }
function owSet(k, ds) { S.own = S.own || {}; S.own[ds] = k; for (const d in S.own) if (d < ymd(addD(parseD(TODAY), -400))) delete S.own[d]; delete S.logs[logKey('ext', ds)]; }
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
function owCode(k) { const w = cleanOw(S.ow[k]), cx = {}; w.it.forEach(([id]) => { if (isOwnEx(id)) { const c = cleanCx(S.cx[id]); delete c.u; delete c.x; cx[id] = c; } }); return 'TRENING1.' + b64(JSON.stringify({ n: w.n, wu: w.wu, it: w.it, cx })) + '.'; }
function owImport(txt) { // zwraca dane treningu albo null; obce ćwiczenia dostają nowe id
  try { const m = /TRENING1\.([\w-]+)\./.exec(String(txt).replace(/\s+/g, '')); if (!m || m[1].length > 60000) return null; const o = JSON.parse(unb64(m[1])), map = {}, add = {}; for (const id in o.cx || {}) { const c = cleanCx(o.cx[id]); if (!isOwnEx(id) || !c) continue; c.x = 0; const same = Object.keys(P.ex).find((x) => P.ex[x].own === 1 && norm(P.ex[x].n) === norm(c.n)); if (same) map[id] = same; else { const nid = newId('c_'); map[id] = nid; add[nid] = Object.assign(c, { u: Date.now() }); } }
    const it = (Array.isArray(o.it) ? o.it : []).filter((i) => Array.isArray(i) && (map[i[0]] || !isOwnEx(i[0]) && has(P.ex, i[0]))); if (!it.length) return null; const lost = o.it.length - it.length; S.cx = Object.assign({}, S.cx, add); regOwn(); const w = cleanOw({ n: o.n, wu: o.wu, it: it.map((i) => [map[i[0]] || i[0]].concat(i.slice(1))) }); if (!w) return null; return { w, lost, add: Object.keys(add) }; } catch (e) { return null; }
}
function owPaste() {
  const sh = openSheet(`<p class="lead">Wklej całą wiadomość z kodem. Zobaczysz trening, zanim go zapiszesz.</p><textarea class="inp w ta" id="ow-c" rows="5" placeholder="TRENING1.…" aria-label="Kod treningu"></textarea>`, { title: 'Kod treningu', foot: '<button type="button" class="btn pri" id="ow-cb">Wczytaj</button>' });
  $('#ow-cb', sh).addEventListener('click', () => { const r = owImport($('#ow-c', sh).value); if (!r) { toast('Ten kod jest niepełny albo uszkodzony', 'warn'); return; } applyPlan(); save(); closeAll(); owEditor('', r.w); if (r.lost) toast(`Pominięto ${r.lost} ${pl(r.lost, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}, których nie ma w tej wersji`, 'warn'); });
}
async function shareText(txt, title) { try { if (navigator.share) { await navigator.share({ title, text: txt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(txt); toast('Skopiowano'); } catch (e) { openSheet(`<textarea class="inp w ta" rows="8" readonly>${esc(txt)}</textarea>`, { title: 'Skopiuj tekst' }); } }
async function ownAct(a, d) {
  switch (a) {
    case 'exnew': exEditor(); break; case 'exedit': exEditor(d.id); break; case 'excopy': exEditor('', d.id); break;
    case 'owopen': owSheet(d.k); break; case 'ownew': owNew(); break; case 'owpaste': closeSheet(); owPaste(); break; case 'owedit': if (!d.k) closeSheet(); owEditor(d.k); break;
    case 'owfrom': closeSheet(); owEditor('', { n: cleanT(TT[d.sid] + ', moja wersja', 40), it: sesToItems(d.sid), wu: 1 }); break; case 'owcopy': closeSheet(); owEditor('', Object.assign(cleanOw(S.ow[d.k]), { n: cleanT(S.ow[d.k].n, 34) + ' kopia' })); break;
    case 'owgo': { const m = owBlock(TODAY); if (m) { toast(m, 'warn'); break; } if (S.prof.hold) { toast('Najpierw potwierdź zgodę lekarza', 'warn'); break; } owSet(d.k, TODAY); if (sesOn(TODAY) !== 'ext') S.xd = TODAY; save(); startRun('ext', TODAY); break; }
    case 'owday': extDaySheet(d.k); break;
    case 'owshare': shareText(`Trening „${S.ow[d.k].n}”. Otwórz aplikację: Plan, Treningi, Nowy trening, Mam kod treningu.\n\n${owCode(d.k)}`, S.ow[d.k].n); break;
    case 'owdel': { if (RUN && S.own && S.own[RUN.ds] === d.k) { toast('Najpierw zakończ trwający trening', 'warn'); break; } if (!(await confirmDlg('Usunąć trening?', 'Zapisane wyniki zostaną w historii.', 'Usuń', true))) break; S.ow[d.k].x = 1; S.ow[d.k].u = Date.now(); for (const ds in S.own || {}) if (S.own[ds] === d.k && ds >= TODAY) { if (!S.logs[logKey('ext', ds)]) { delete S.own[ds]; if (S.ovr[ds] === 'ext') delete S.ovr[ds]; if (S.xd === ds) delete S.xd; } } applyPlan(); save(); closeAll(); refreshAll(); toast('Trening usunięty'); break; }
  }
}

// ===== tryb treningu =====
let RUN = null, tickT = null, wake = null, pageIO = null;
const RKEY = KEY + '.run';
const runEl = () => $('#run');
function saveRun() { try { if (RUN) localStorage.setItem(RKEY, JSON.stringify({ sid: RUN.sid, ds: RUN.ds, page: RUN.page, rest: RUN.rest, tm: RUN.tm, t0: RUN.t0 })); else localStorage.removeItem(RKEY); } catch (e) { } }
const runLog = (create) => getLog(RUN.sid, create, RUN.ds);
const runKey = () => logKey(RUN.sid, RUN.ds);
const foLv = (it) => { const f = it.blk === 'main' && RUN && (S.focus || {})[RUN.ds]; return f && (f.own && RUN.sid === 'ext' || f.sid === RUN.sid && it.fo) ? f.lv : null; };
const foRir = (it) => { const v = foLv(it); return v == null ? '' : FLV[v][2]; };
const foSug = (it, sg) => { if (foLv(it) === 0 && sg.last && sg.w > 0 && EX(it.id).t === 'kg') { const w = r25(sg.w * 0.9); return Object.assign({}, sg, { w: w > 0 ? w : sg.w, up: false }); } return sg; }; // lekko: ok. 10% mniej, nadal z pamięci ostatnich wyników
const canRir = (it) => S.set.rir && it.blk === 'main' && !/^(time|cardio)$/.test(EX(it.id).t);
const runGoal = (it) => rirMid(foRir(it) || RUN.ph.rir);
function rirRow(i, j) { return `<div class="rirq" role="group" aria-label="Zapas powtórzeń"><span>Ile jeszcze byś zrobił?</span>${[0, 1, 2, 3, 4].map((v) => `<button type="button" data-r="rir" data-i="${i}" data-j="${j}" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>`; }
function fixRow(i) { // propozycja innego ciężaru na kolejne serie
  const it = RUN.items[i], L = runLog(false), arr = L && L.ex[it.id] || []; if (it.blk !== 'main' || !L) return ''; const rows = rowsOf(it); let j = -1; arr.forEach((x, k) => { if (okSet(x) && !(rows[k] || {}).wu) j = k; }); if (j < 0 || L.adn && L.adn[it.id] === j || !rows.some((r, k) => k > j && !(arr[k] && arr[k].k))) return '';
  const f = midFix(it.id, arr[j], parseRx(it.o[2]), runGoal(it), RUN.ph.dl || foLv(it) === 0); if (!f || L.adj && L.adj[it.id] === f.w) return '';
  return `<div class="fixq"><p><b>${f.dir < 0 ? 'Za ciężko' : 'Za lekko'}.</b> ${f.why} Następne serie: <b>${fmt(f.w)} kg</b>?</p><button type="button" data-r="fixno" data-i="${i}" data-j="${j}">Zostaw</button><button type="button" class="on" data-r="fixyes" data-i="${i}" data-w="${f.w}">Zmień</button></div>`; }
function rowsOf(it) {
  const plan = setPlan(it, RUN.ph), L = runLog(false), arr = L && L.ex[it.id] || [];
  const rows = plan.slice();
  for (let j = plan.length; j < arr.length; j++) rows.push({ wu: 0, opt: 0, n: j - plan.filter((r) => r.wu).length + 1, extra: 1 });
  return rows;
}
function startRun(sid, ds) {
  ds = ds || TODAY;
  if (S.prof.hold && isTrain(sid)) { toast('Najpierw potwierdź zgodę lekarza', 'warn'); return; }
  if (RUN && (RUN.sid !== sid || RUN.ds !== ds)) {
    confirmDlg('Trwa inny trening', `${TT[RUN.sid]} jest w trakcie. Zakończ go albo wróć do niego.`, 'Wróć do treningu', false, 'Zamknij').then((ok) => { if (ok) openRun(); });
    return;
  }
  closeAll();
  if (!RUN) {
    RUN = { sid, ds, page: 0, rest: null, tm: null, t0: Date.now() };
    const L = runLog(false);
    if (L) { // wznowienie: pierwsze ćwiczenie z niezrobionymi seriami
      const items = sessionItems(sid, ds);
      const k = items.findIndex((it) => rowsOf(Object.assign(it, {})).some((r, j) => !r.opt && !(L.ex[it.id] && L.ex[it.id][j] && L.ex[it.id][j].k)));
      RUN.page = Math.max(0, k);
    }
  }
  buildRun();
  openRun();
}
function setMini(on) { $('#mini').classList.toggle('on', on); document.body.classList.toggle('hasmini', on); }
function openRun() {
  const r = runEl();
  r.classList.add('on');
  setMini(false);
  document.documentElement.style.overflow = 'hidden';
  requestWake();
  goPage(RUN.page, true);
  tick();
}
function minimizeRun() {
  runEl().classList.remove('on');
  document.documentElement.style.overflow = '';
  releaseWake();
  if (RUN) { setMini(true); tick(); }
  refreshAll();
}
function buildRun() {
  RUN.items = sessionItems(RUN.sid, RUN.ds);
  RUN.page = clamp(RUN.page | 0, 0, RUN.items.length - 1);
  if (RUN.tm && !RUN.items[RUN.tm.i]) RUN.tm = null;
  RUN.ph = phase(RUN.ds);
  const r = runEl(), tone = TONE[RUN.sid];
  r.style.setProperty('--c', 'var(--' + tone + ')');
  $('#mini').style.setProperty('--c', 'var(--' + tone + ')');
  r.innerHTML = `<div class="rt"><button type="button" class="icb press" data-r="min" aria-label="Zminimalizuj trening">${icon('chevD')}</button><div class="tt"><b>${esc(RUN.sid === 'ext' && ownDef(RUN.ds) || sesT(RUN.sid, RUN.ds).startsWith(TT[RUN.sid]) ? sesT(RUN.sid, RUN.ds) : TT[RUN.sid] + ' · ' + sesT(RUN.sid, RUN.ds))}</b><small id="r-clock" class="num">0:00</small></div><button type="button" class="fin press" data-r="finish">Zakończ</button></div>` +
    `<div class="rprog">${RUN.items.map((it, i) => `<i data-i="${i}" style="--k:var(--k-${it.blk})"><b></b></i>`).join('')}</div>` +
    `<div class="pages" id="pages">${RUN.items.map((it, i) => `<section class="pg" data-i="${i}" style="--c:var(--${EX(it.id).g});--k:var(--k-${it.blk})"></section>`).join('')}</div>` +
    `<div class="pgnav"><button type="button" class="btn sec2" data-r="prev" aria-label="Poprzednie ćwiczenie">${icon('chevL')}</button><button type="button" class="btn pri" data-r="next" id="r-next">Następne ćwiczenie${icon('chev')}</button></div>` +
    `<div class="restov" id="rest" aria-live="polite"><div class="rr"><svg viewBox="0 0 64 64"><circle class="bgc" cx="32" cy="32" r="28"/><circle class="fgc" cx="32" cy="32" r="28" stroke-dasharray="175.9" stroke-dashoffset="0"/></svg><b class="num" id="rest-v">0:00</b></div>` +
    `<div class="dt"><b id="rest-t">Przerwa</b><small id="rest-n"></small></div><div class="rb"><button type="button" data-r="r-" aria-label="Skróć o 15 sekund">−15</button><button type="button" data-r="r+" aria-label="Wydłuż o 15 sekund">+15</button><button type="button" class="sk" data-r="rskip">Dalej</button></div></div>`;
  RUN.items.forEach((it, i) => renderPage(i));
  const pages = $('#pages');
  if (pageIO) pageIO.disconnect();
  pageIO = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting && en.intersectionRatio > 0.6) setPage(+en.target.dataset.i); }), { root: pages, threshold: [0.61] });
  $$('.pg', pages).forEach((p) => pageIO.observe(p));
  updProg();
}
function runRebuild() { if (!RUN) return; const p = RUN.page; buildRun(); goPage(p, true); }
function setPage(i) {
  if (!RUN || i === RUN.page || !runEl().classList.contains('on')) return;
  RUN.page = i; saveRun();
  runFigure();
  updProg(); updNav();
}
function goPage(i, instant) {
  const pages = $('#pages');
  if (!pages || !RUN) return;
  i = clamp(i, 0, RUN.items.length - 1);
  RUN.page = i; saveRun();
  pages.scrollTo({ left: i * pages.clientWidth, behavior: instant || reduce ? 'auto' : 'smooth' });
  runFigure();
  updProg(); updNav();
}
function hintHtml(it) {
  const e = EX(it.id), r = parseRx(it.o[2]);
  if (it.blk !== 'main' || e.t === 'cardio') return e.lord && it.blk !== 'main' ? '' : '';
  const sg = foSug(it, suggest(it.id, it.o[2], runKey()));
  if (!sg.last) return `<div class="hint">${icon('info')}<span>${e.t === 'kg' ? `Pierwszy raz: dobierz ciężar, z którym zrobisz <b>${r.time ? r.sec + ' s' : r.hi + ' powt.'}</b> z zapasem ${foRir(it) || RUN.ph.rir || '2–3'} powt.` : e.t === 'as' ? 'Dobierz wsparcie tak, żeby zrobić górny zakres powtórzeń z zapasem.' : `Cel: ${esc(rxLabel(it.o[2], e))} w każdej serii, z pełną kontrolą.`}</span></div>`;
  const last = sg.last.sets.map((x) => setStr(x, e)).join(', ');
  let tip = '';
  if (sg.back) tip = ` Po ${sg.back} dniach przerwy zacznij lżej: <b>${fmt(sg.w)} kg</b>.`;
  else if (e.t === 'kg' && sg.w) tip = sg.up ? ` Dziś spróbuj <b>${fmt(sg.w)} kg</b> — ostatnio zrobione górne zakresy.` : ` Zostań przy <b>${fmt(sg.w)} kg</b> i dobij do ${r.hi} powt.`;
  if (e.t === 'as' && sg.up) tip = ` Zmniejsz wsparcie do <b>${fmt(sg.w)} kg</b>.`;
  if (sg.why) tip = ` ${sg.w ? `Dziś <b>${fmt(sg.w)} kg</b>. ` : ''}${sg.why}`;
  if (e.t === 'bw' && sg.up) tip = ' Wszystkie serie w górnym zakresie: dodaj powtórzenie lub utrudnij wersję.';
  return `<div class="hint">${icon('trophy')}<span>Ostatnio (${dshort(sg.last.d)}): <b>${esc(last)}</b>.${tip}</span></div>`;
}
function renderPage(i) {
  const it = RUN.items[i], e = EX(it.id), pg = $(`.pg[data-i="${i}"]`), r = parseRx(it.o[2]);
  if (!pg) return;
  const blkN = RUN.items.filter((x) => x.blk === it.blk), bi = blkN.indexOf(it);
  let h = `<div class="bl">${esc(P.blocks[it.blk].name)}${it.ss ? `<span class="ssb">Superseria ${it.ssi + 1}/${it.ssn}</span>` : ''}<span class="n">${bi + 1}/${blkN.length}${blkN.length === RUN.items.length ? '' : ' · ' + (i + 1) + '/' + RUN.items.length}</span></div>`;
  h += figHtml(it.id);
  h += `<div class="nm"><h2>${esc(e.n)}</h2><button type="button" class="icb press" data-r="info" data-id="${it.id}" aria-label="Technika i mięśnie">${icon('info')}</button><button type="button" class="icb press" data-r="swap" data-slot="${it.slot}" aria-label="Zamień ćwiczenie">${icon('swap')}</button></div>`;
  const rxs = [];
  rxs.push(e.t === 'cardio' ? `<span><b>${Math.round(r.sec / 60)} min</b> spokojnie</span>` : `<span><b>${it.o[1]} ×</b> ${esc(rxLabel(it.o[2], e))}</span>`);
  if (it.rest && !(it.ss && it.ssi < it.ssn - 1)) rxs.push(`<span>przerwa <b>${restLabel(it.rest)}</b></span>`);
  if (it.ss && it.ssi < it.ssn - 1) rxs.push('<span>bez przerwy do następnego</span>');
  if (it.blk === 'main' && RUN.ph.rir) rxs.push(`<span>zapas <b>${foRir(it) || RUN.ph.rir}</b></span>`);
  h += `<div class="rx">${rxs.join('')}${it.blk === 'main' && hasBar(it.id) ? `<button type="button" class="press" data-r="plates" data-i="${i}">${icon('gym')}Talerze</button>` : ''}</div>`;
  h += hintHtml(it);
  h += `<div class="tslot"></div>`;
  h += setsHtml(i);
  pg.innerHTML = h; tidy(pg);
  if (RUN.tm && RUN.tm.i === i) drawTimer();
}
function setsHtml(i) {
  const it = RUN.items[i], e = EX(it.id), r = parseRx(it.o[2]), L = runLog(false), arr = (L && L.ex[it.id]) || [];
  const rows = rowsOf(it);
  if (e.t === 'cardio') {
    const x = arr[0], done = x && x.k;
    return `<div class="timer" data-i="${i}"><div class="tr2"><svg viewBox="0 0 184 184"><circle class="bgc" cx="92" cy="92" r="82"/><circle class="fgc" cx="92" cy="92" r="82" stroke-dasharray="515.2" stroke-dashoffset="${done ? 0 : 515.2}"/></svg><div class="tv"><b class="num">${done ? '✓' : mmss(r.sec)}</b><small>${done ? 'zrobione' : 'tempo rozmowy'}</small></div></div>` +
      `<div class="tc">${done ? `<button type="button" class="btn sec2" data-r="undo" data-i="${i}" data-j="0">Cofnij</button>` : `<button type="button" class="btn pri" data-r="tstart" data-i="${i}" data-j="0">${icon('play')}Start ${Math.round(r.sec / 60)} min</button><button type="button" class="btn sec2" data-r="ck" data-i="${i}" data-j="0" style="flex:0 0 auto;width:auto;padding:0 16px">${icon('check')}</button>`}</div></div>`;
  }
  const sg = it.blk === 'main' ? foSug(it, suggest(it.id, it.o[2], runKey())) : { w: 0, reps: r.time ? r.sec : r.lo };
  const hasW = e.t === 'kg' || e.t === 'as';
  const c3 = !hasW;
  let h = `<div class="sets${c3 ? ' c3' : ''}" data-i="${i}"><div class="hd"><span>Seria</span>${hasW ? `<span>${e.t === 'as' ? 'Wsparcie kg' : 'kg'}</span>` : ''}<span>${r.time ? 'Czas' + (e.sd ? ' / str.' : '') : 'Powt.' + (e.sd ? ' / str.' : '')}</span><span>✓</span></div>`;
  const adj = L && L.adj && L.adj[it.id]; const lw = arr.reduce((a, x, k) => (okSet(x) && !(rows[k] || {}).wu && num(x.w) > 0 ? num(x.w) : a), 0); let ask = -1; if (canRir(it)) arr.forEach((x, k) => { if (okSet(x) && !(rows[k] || {}).wu) ask = x.e == null ? k : -1; }); if (RUN.re && RUN.re[0] === i && arr[RUN.re[1]] && arr[RUN.re[1]].k) ask = RUN.re[1];
  rows.forEach((row, j) => {
    const x = arr[j] || {}, done = !!x.k;
    const pw = row.wu ? (sg.w ? r25(sg.w * row.pct) : '') : (adj || lw || sg.w || '');
    const pr = row.wu ? row.reps : (r.time ? r.sec : sg.reps || r.lo);
    const lab = row.wu ? `W${j + 1}<small>wstęp</small>` : `${row.n}${done && x.e != null ? `<small class="re" data-r="rere" data-i="${i}" data-j="${j}" role="button" aria-label="Zmień zapas">zapas ${x.e === 4 ? '4+' : x.e}</small>` : row.opt ? '<small>opcja</small>' : ''}`;
    h += `<div class="set${done ? ' done' : ''}${row.wu ? ' wu' : ''}${row.opt && !done ? ' opt' : ''}" data-j="${j}"><span class="sn">${lab}</span>`;
    if (hasW) h += `<input type="text" inputmode="decimal" data-f="w" placeholder="${pw === '' ? '–' : fmt(pw)}" value="${x.w != null && x.w !== '' ? esc(fmt(num(x.w))) : ''}" aria-label="Ciężar, seria ${j + 1}">`;
    if (r.time) h += `<button type="button" class="tbtn2" data-r="tstart" data-i="${i}" data-j="${j}">${done ? mmss(num(x.r)) : icon('play') + mmss(pr)}</button>`;
    else h += `<input type="text" inputmode="numeric" data-f="r" placeholder="${pr}" value="${x.r != null && x.r !== '' ? esc(num(x.r)) : ''}" aria-label="Powtórzenia, seria ${j + 1}">`;
    h += `<button type="button" class="ck" data-r="ck" data-i="${i}" data-j="${j}" aria-label="${done ? 'Cofnij serię' : 'Seria zrobiona'}">${icon('check')}</button></div>`;
    if (ask === j) h += rirRow(i, j);
  });
  return h + fixRow(i) + `<button type="button" class="addset" data-r="add" data-i="${i}">${icon('plus')}Dodaj serię</button></div>`;
}
function refreshSets(i) {
  const pg = $(`.pg[data-i="${i}"]`); if (!pg) return;
  const old = $('.sets,.timer:not(.live)', pg);
  const tmp = document.createElement('div'); tmp.innerHTML = setsHtml(i);
  if (old) old.replaceWith(tmp.firstElementChild); else pg.appendChild(tmp.firstElementChild);
}
function rowVals(i, j) {
  const it = RUN.items[i], e = EX(it.id), r = parseRx(it.o[2]);
  const row = $(`.pg[data-i="${i}"] .set[data-j="${j}"]`);
  const wi = row && $('input[data-f="w"]', row), ri = row && $('input[data-f="r"]', row);
  const w = wi ? (wi.value.trim() !== '' ? num(wi.value) : num(wi.placeholder)) : 0;
  const reps = r.time ? null : ri ? (ri.value.trim() !== '' ? num(ri.value) : num(ri.placeholder)) : 0;
  return { w, r: reps, e, rr: r, wi, ri };
}
function storeSet(i, j, patch) {
  const it = RUN.items[i], L = runLog(true);
  if (!L.st) L.st = RUN.t0 || Date.now();
  const arr = L.ex[it.id] || (L.ex[it.id] = []);
  while (arr.length <= j) arr.push(null);
  const rows = rowsOf(it);
  arr[j] = Object.assign(arr[j] || {}, patch);
  if (rows[j] && rows[j].wu) arr[j].u = 1;
  save();
  return arr[j];
}
function completeSet(i, j, secs) {
  const it = RUN.items[i], v = rowVals(i, j), e = v.e, L = runLog(true), cur = L.ex[it.id] && L.ex[it.id][j];
  if (cur && cur.k && secs == null) { // cofnięcie
    cur.k = 0; delete cur.pr; delete cur.e; if (L.adn) delete L.adn[it.id]; save(); refreshSets(i); updProg(); haptic(); return;
  }
  let x;
  if (e.t === 'cardio' || v.rr.time) x = { w: e.t === 'kg' ? v.w : 0, r: secs != null ? secs : v.rr.sec, k: 1, t: Date.now() };
  else {
    if (!v.r || v.r <= 0) { toast('Wpisz liczbę powtórzeń', 'warn'); if (v.ri) v.ri.focus(); return; }
    if (e.t === 'kg' && !v.w && !(rowsOf(it)[j] || {}).wu) { toast('Wpisz ciężar', 'warn'); if (v.wi) v.wi.focus(); return; }
    x = { w: v.w, r: v.r, k: 1, t: Date.now() };
  }
  const row = rowsOf(it)[j] || {};
  const prev = bestOf(it.id, runKey());
  x = storeSet(i, j, x);
  if (!row.wu && it.blk === 'main' && prev > 0 && e1rm(x, e.t) > prev + 0.01 && e.t !== 'cardio') { x.pr = 1; save(); toast('Nowy rekord: ' + setStr(x, e), 'pr'); beep('side'); }
  haptic(); beep('tick');
  refreshSets(i); updProg();
  afterSet(i, j, row);
}
function nextTodo(i) {
  const it = RUN.items[i], L = runLog(false), arr = (L && L.ex[it.id]) || [];
  return rowsOf(it).findIndex((r, j) => !r.opt && !(arr[j] && arr[j].k));
}
function afterSet(i, j, row) {
  const it = RUN.items[i];
  if (it.ss && it.ssi < it.ssn - 1) { setTimeout(() => goPage(i + 1), 380); return; }
  const left = nextTodo(i);
  let back = null;
  if (it.ss) { const first = i - it.ssi; if (nextTodo(first) >= 0) back = first; }
  const rest = row.wu ? 60 : it.rest;
  let nxt = '';
  if (back != null) nxt = 'Następnie: ' + EX(RUN.items[back].id).n + ' · seria ' + (nextTodo(back) + 1 - rowsOf(RUN.items[back]).filter((r) => r.wu).length);
  else if (left >= 0) { const rr = rowsOf(it)[left]; nxt = 'Następnie: ' + (rr.wu ? 'seria wstępna ' : 'seria ' + rr.n) + ' · ' + EX(it.id).n; }
  else if (RUN.items[i + 1]) nxt = 'Następne ćwiczenie: ' + EX(RUN.items[i + 1].id).n;
  else nxt = 'To była ostatnia seria treningu';
  if (S.set.auto && rest > 0 && (left >= 0 || back != null || RUN.items[i + 1])) startRest(rest, nxt, back != null ? back : left < 0 ? i + 1 : null);
  else if (left < 0 && back == null && RUN.items[i + 1]) setTimeout(() => goPage(i + 1), 600);
  if (left < 0 && back == null && !RUN.items[i + 1]) { const nb = $('#r-next'); if (nb) nb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 600, iterations: 2 }); toast('Wszystkie serie zrobione. Zakończ trening'); }
}
function startRest(sec, nxt, goTo) {
  RUN.rest = { end: Date.now() + sec * 1000, dur: sec, n: nxt, go: goTo };
  saveRun();
  runEl().classList.add('resting');
  const el = $('#rest'); el.classList.remove('done'); el.classList.add('on');
  $('#rest-t').textContent = 'Przerwa';
  $('#rest-n').textContent = nxt;
  tick();
}
function endRest(skip) {
  if (!RUN || !RUN.rest) return;
  const go = RUN.rest.go;
  RUN.rest = null; saveRun();
  runEl().classList.remove('resting');
  $('#rest') && $('#rest').classList.remove('on');
  if (go != null && RUN.items[go] && go !== RUN.page) goPage(go);
  if (!skip) { beep('end'); haptic(); }
}

// ---------- stoper do ćwiczeń na czas ----------
function startTimer(i, j) {
  const it = RUN.items[i], e = EX(it.id), r = parseRx(it.o[2]);
  if (RUN.tm && RUN.tm.i === i && RUN.tm.j === j) return;
  const L = runLog(false), x = L && L.ex[it.id] && L.ex[it.id][j];
  if (x && x.k) { completeSet(i, j); return; }
  if (RUN.rest) endRest(true);
  const lead = S.set.lead && e.t !== 'cardio' ? 3 : 0;
  RUN.tm = { i, j, ph: lead ? 'lead' : 'work', side: 1, sides: e.sd ? 2 : 1, sec: r.sec, end: Date.now() + (lead || r.sec) * 1000, pause: null, lastBeep: 0 };
  if (!$(`.pg[data-i="${i}"] .tslot`)) { renderPage(i); runFigure(); }
  saveRun(); drawTimer(); tick();
  audioUnlock(); haptic(); requestWake();
}
function drawTimer() {
  const T = RUN && RUN.tm; if (!T) return;
  const pg = $(`.pg[data-i="${T.i}"]`), slot = pg && $('.tslot', pg);
  if (!slot) return;
  const it = RUN.items[T.i], e = EX(it.id);
  if (e.t === 'cardio') { const old = $('.timer:not(.live)', pg); if (old) old.remove(); }
  let box = $('.timer.live', slot);
  if (!box) {
    slot.innerHTML = `<div class="timer live"><div class="tr2"><svg viewBox="0 0 184 184"><circle class="bgc" cx="92" cy="92" r="82"/><circle class="fgc" cx="92" cy="92" r="82" stroke-dasharray="515.2" stroke-dashoffset="0"/></svg><div class="tv"><b class="num" id="tm-v">0:00</b><small id="tm-l"></small></div></div>` +
      `<div class="tc"><button type="button" class="btn sec2" data-r="tpause" id="tm-p">${icon('pause')}Pauza</button><button type="button" class="btn pri" data-r="tdone">${icon('check')}Gotowe</button></div><button type="button" class="btn ghost" data-r="tcancel" style="height:36px;font-size:14.5px">Anuluj serię</button></div>`;
    box = $('.timer.live', slot);
    slot.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }
  updTimer();
}
function updTimer() {
  const T = RUN && RUN.tm; if (!T) return;
  const box = $('.timer.live'); if (!box) return;
  const left = (T.pause != null ? T.pause : T.end - Date.now()) / 1000;
  const total = T.ph === 'lead' ? 3 : T.ph === 'swap' ? 5 : T.sec;
  box.classList.toggle('lead', T.ph === 'lead'); box.classList.toggle('swap', T.ph === 'swap');
  $('#tm-v').textContent = T.ph === 'work' ? mmss(Math.ceil(left)) : Math.ceil(left);
  $('#tm-l').textContent = T.ph === 'lead' ? 'Przygotuj się' : T.ph === 'swap' ? 'Zmień stronę' : (T.sides > 1 ? (T.side === 1 ? 'Pierwsza strona' : 'Druga strona') : (T.pause != null ? 'Pauza' : 'Trzymaj'));
  $('.fgc', box).setAttribute('stroke-dashoffset', (515.2 * (1 - clamp(left / total, 0, 1))).toFixed(1));
  const p = $('#tm-p'); if (p) p.innerHTML = T.pause != null ? icon('play') + 'Wznów' : icon('pause') + 'Pauza';
}
function timerStep() {
  const T = RUN && RUN.tm; if (!T || T.pause != null) return;
  const left = T.end - Date.now();
  if ((T.ph === 'lead' || T.ph === 'swap' || (T.ph === 'work' && T.sec >= 10)) && left > 0 && left < 3200) {
    const s = Math.ceil(left / 1000);
    if (s !== T.lastBeep) { T.lastBeep = s; beep('tick'); }
  }
  if (left > 0) return;
  T.lastBeep = 0;
  let cue = '';
  // w tle telefon usypia zegar — nadrabiamy wszystkie fazy, które już minęły
  while (T.end - Date.now() <= 0) {
    if (T.ph === 'lead') { T.ph = 'work'; T.end += T.sec * 1000; cue = 'go'; }
    else if (T.ph === 'work' && T.side < T.sides) { T.ph = 'swap'; T.side++; T.end += 5000; cue = 'side'; }
    else if (T.ph === 'swap') { T.ph = 'work'; T.end += T.sec * 1000; cue = 'go'; }
    else { const { i, j, sec } = T; RUN.tm = null; saveRun(); beep('end'); haptic(); clearTimerUi(i); completeSet(i, j, sec); return; }
  }
  if (cue) { beep(cue); haptic(); }
  saveRun();
}
function clearTimerUi(i) { const pg = $(`.pg[data-i="${i}"]`); if (pg) { const s = $('.tslot', pg); if (s) s.innerHTML = ''; } }
function timerDone() {
  const T = RUN.tm; if (!T) return;
  let secs = T.sec;
  if (T.ph === 'work' && T.sides === 1) secs = Math.max(1, Math.round(T.sec - ((T.pause != null ? T.pause : T.end - Date.now()) / 1000)));
  if (T.ph === 'lead') secs = T.sec;
  RUN.tm = null; saveRun(); clearTimerUi(T.i);
  completeSet(T.i, T.j, secs);
}

// ---------- zegar ----------
function tick() {
  clearInterval(tickT);
  if (!RUN) return;
  const loop = () => {
    if (!RUN) { clearInterval(tickT); return; }
    const L = runLog(false), t0 = (L && L.st) || RUN.t0;
    const clk = hms(Date.now() - t0);
    const c = $('#r-clock'); if (c) c.textContent = clk;
    timerStep(); updTimer();
    const mini = $('#mini');
    if (RUN.rest) {
      const left = (RUN.rest.end - Date.now()) / 1000;
      const el = $('#rest');
      if (el) {
        $('#rest-v').textContent = mmss(Math.ceil(Math.max(0, left)));
        $('.fgc', el).setAttribute('stroke-dashoffset', (175.9 * (1 - clamp(left / RUN.rest.dur, 0, 1))).toFixed(1));
        if (left <= 3.2 && left > 0) { const s = Math.ceil(left); if (s !== RUN.rest.lb) { RUN.rest.lb = s; beep('tick'); } }
      }
      if (left <= 0) endRest(false);
    }
    if (mini && mini.classList.contains('on')) {
      $('#mini-t').textContent = (RUN.sid === 'ext' && ownDef(RUN.ds) ? ownDef(RUN.ds).title : TT[RUN.sid]) + ' · ' + EX(RUN.items[RUN.page].id).n;
      $('#mini-s').textContent = RUN.tm ? 'Stoper: ' + mmss(Math.ceil(((RUN.tm.pause != null ? RUN.tm.pause : RUN.tm.end - Date.now())) / 1000)) : RUN.rest ? 'Przerwa ' + mmss(Math.ceil(Math.max(0, (RUN.rest.end - Date.now()) / 1000))) + ' · ' + clk : 'W trakcie · ' + clk;
    }
  };
  loop();
  tickT = setInterval(loop, 250);
}
function updProg() {
  if (!RUN) return;
  const L = runLog(false);
  RUN.items.forEach((it, i) => {
    const seg = $(`.rprog i[data-i="${i}"]`); if (!seg) return;
    const rows = rowsOf(it), arr = (L && L.ex[it.id]) || [];
    const need = rows.filter((r) => !r.wu && !r.opt).length || 1;
    const done = rows.filter((r, j) => !r.wu && arr[j] && arr[j].k).length;
    seg.style.setProperty('--p', clamp(done / need, 0, 1));
    seg.classList.toggle('cur', i === RUN.page);
  });
}
function updNav() {
  if (!RUN) return;
  const nb = $('#r-next'); if (!nb) return;
  const last = RUN.page >= RUN.items.length - 1;
  nb.innerHTML = last ? icon('check') + '<span class="lbl">Zakończ trening</span>' : '<span class="lbl">Następne: ' + esc(EX(RUN.items[RUN.page + 1].id).n) + '</span>' + icon('chev');
  nb.dataset.r = last ? 'finish' : 'next';
}

// ---------- zakończenie ----------
async function finishRun() {
  if (!RUN) return;
  const L = runLog(false);
  const done = setsDone(L);
  if (!done) {
    const ok = await confirmDlg('Zamknąć trening?', 'Nie zapisano żadnej serii, więc trening nie trafi do historii.', 'Zamknij', true);
    if (!ok) return;
    if (L) delLog(runKey());
    save(); endRun(); return;
  }
  const left = RUN.items.reduce((a, it) => a + Math.max(0, nextTodo(RUN.items.indexOf(it)) >= 0 ? 1 : 0), 0);
  if (left) { const ok = await confirmDlg('Zakończyć trening?', `${left} ${pl(left, 'ćwiczenie ma', 'ćwiczenia mają', 'ćwiczeń ma')} niezrobione serie. Zapiszę to, co zrobione.`, 'Zakończ'); if (!ok) return; }
  L.fin = Date.now();
  if (!L.st) L.st = RUN.t0; focusLog(RUN.sid, RUN.ds);
  save();
  const k = runKey();
  endRun();
  showSummary(k, true);
}
function endRun() {
  RUN = null; saveRun(); clearInterval(tickT);
  runEl().classList.remove('on', 'resting'); setMini(false);
  document.documentElement.style.overflow = '';
  releaseWake(); refreshAll();
}
function showSummary(k, fresh) {
  const L = S.logs[k]; if (!L) return;
  const tone = TONE[L.s] || 'acc';
  const prs = [];
  Object.keys(L.ex).forEach((id) => L.ex[id].forEach((x) => { if (x && x.k && x.pr && EX(id)) prs.push([id, x]); }));
  let h = `<div class="fin-h" style="--c:var(--${tone})"><div class="medal">${icon(fresh ? 'trophy' : 'check')}</div><h3>${fresh ? 'Świetna robota!' : esc(logName(L))}</h3><p>${fresh ? esc(logName(L)) + " · " : ""}${dlong(L.d)}</p></div>`;
  const bare = L.q && !setsDone(L);
  if (bare) h += `<p class="lead" style="margin-top:14px;text-align:center">Trening zaliczony jednym stuknięciem, bez wpisywania serii. Liczy się w planie i w historii, ale nie zmienia rekordów ani ciężarów.</p>`;
  else h += `<div class="tiles" style="margin-top:16px"><div class="tile"><span>Czas</span><b class="num">${durMin(L)}<small>min</small></b></div><div class="tile"><span>Serie robocze</span><b class="num">${setsDone(L)}</b></div>` +
    `<div class="tile"><span>Objętość</span><b class="num">${fmt(volOf(L), 0)}<small>kg</small></b></div><div class="tile"><span>Rekordy</span><b class="num">${prs.length}</b></div></div>`;
  if (prs.length) h += `<div class="prl">${prs.map(([id, x]) => `<div>${icon('trophy')}<span style="flex:1">${esc(EX(id).n)}</span><b class="num">${esc(setStr(x, EX(id)))}</b></div>`).join('')}</div>`;
  h += focusAsk(k);
  if (!bare) h += `<h3 class="sec">Ćwiczenia</h3><div class="hist">` + Object.keys(L.ex).filter((id) => EX(id) && L.ex[id].some((x) => x && x.k)).map((id) => `<div class="h"><span>${esc(EX(id).n)}</span><b>${L.ex[id].filter((x) => x && x.k && !x.u).map((x) => setStr(x, EX(id))).join(', ') || 'rozgrzewka'}</b></div>`).join('') + '</div>';
  if (!bare) h += `<button type="button" class="btn sec2" data-act="sharelog" data-k="${esc(k)}" style="margin-top:16px">${icon('ext')}Udostępnij jako obraz</button>`;
  if (!fresh) h += `<button type="button" class="btn dang" data-act="dellog" data-k="${esc(k)}" style="margin-top:20px">${icon('trash')}Usuń ten trening z historii</button>`;
  openSheet(h, { title: fresh ? 'Podsumowanie' : 'Trening ' + dshort(L.d), tone, foot: fresh ? `<button type="button" class="btn pri" data-act="close" style="--c:var(--${tone})">Gotowe</button>` : '' });
}

// ---------- blokada wygaszania ----------
async function requestWake() { try { if (S.set.wake && 'wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) { wake = null; } }
function releaseWake() { try { if (wake) wake.release(); } catch (e) { } wake = null; }

// ---------- zdarzenia w trybie treningu ----------
function runClick(e) {
  const b = e.target.closest('[data-r]'); if (!b || !RUN) return;
  const r = b.dataset.r, i = b.dataset.i != null ? +b.dataset.i : RUN.page, j = b.dataset.j != null ? +b.dataset.j : 0;
  switch (r) {
    case 'min': minimizeRun(); break;
    case 'finish': finishRun(); break;
    case 'prev': goPage(RUN.page - 1); break;
    case 'next': goPage(RUN.page + 1); break;
    case 'ck': if (RUN.tm && RUN.tm.i === i && RUN.tm.j === j) timerDone(); else completeSet(i, j); break;
    case 'undo': completeSet(i, j); break;
    case 'tstart': startTimer(i, j); break;
    case 'tpause': { const T = RUN.tm; if (!T) break; if (T.pause != null) { T.end = Date.now() + T.pause; T.pause = null; } else T.pause = T.end - Date.now(); saveRun(); updTimer(); haptic(); break; }
    case 'tdone': timerDone(); break;
    case 'tcancel': { const T = RUN.tm; RUN.tm = null; saveRun(); if (T) { clearTimerUi(T.i); refreshSets(T.i); } break; }
    case 'add': { const it = RUN.items[i]; const n = rowsOf(it).length; storeSet(i, n, { k: 0 }); refreshSets(i); haptic(); break; }
    case 'rir': { const x = storeSet(i, j, { e: +b.dataset.v }); RUN.re = null; haptic(); refreshSets(i); break; }
    case 'rere': RUN.re = RUN.re ? null : [i, j]; refreshSets(i); haptic(); break;
    case 'fixyes': { const L = runLog(true); L.adj = L.adj || {}; L.adj[RUN.items[i].id] = +b.dataset.w; save(); haptic(); refreshSets(i); break; }
    case 'fixno': { const L = runLog(true); L.adn = L.adn || {}; L.adn[RUN.items[i].id] = j; save(); haptic(); refreshSets(i); break; }
    case 'info': openEx(b.dataset.id); break;
    case 'plates': runPlates(i); break;
    case 'swap': swapSheet(RUN.sid, b.dataset.slot); break;
    case 'r-': if (RUN.rest) { RUN.rest.end -= 15000; saveRun(); } break;
    case 'r+': if (RUN.rest) { RUN.rest.end += 15000; RUN.rest.dur += 15; saveRun(); } break;
    case 'rskip': endRest(true); break;
  }
}
function runInput(e) {
  const inp = e.target.closest('.set input'); if (!inp || !RUN) return;
  const i = +inp.closest('.sets').dataset.i, j = +inp.closest('.set').dataset.j, f = inp.dataset.f;
  const v = inp.value.replace(/[^\d.,]/g, '');
  if (v !== inp.value) inp.value = v;
  const it = RUN.items[i], L = runLog(false), x = L && L.ex[it.id] && L.ex[it.id][j];
  if (x && x.k && v.trim() === '') return;
  storeSet(i, j, { [f]: v.trim() === '' ? '' : num(v) });
}
function lastActivity(L, t0) {
  let t = (L && L.st) || t0 || 0;
  if (L) Object.values(L.ex).forEach((a) => a.forEach((x) => { if (x && x.t > t) t = x.t; }));
  return t;
}
const isStale = (ds, L, t0) => Date.now() - lastActivity(L, t0) > (ds < TODAY ? 3 : 12) * 3600e3;
function closeStale(ds, sid, t0) {
  const k = logKey(sid, ds), L = S.logs[k];
  localStorage.removeItem(RKEY);
  if (!L) return;
  if (setsDone(L)) { L.fin = lastActivity(L, t0); save(); toast('Zamknąłem niedokończony trening z ' + dshort(ds)); }
  else { delLog(k); save(); }
}
function restoreRun() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(RKEY) || 'null'); } catch (e) { o = null; }
  if (!o || !P.ses[o.sid] || !/^\d{4}-\d{2}-\d{2}$/.test(o.ds)) return;
  const L = S.logs[logKey(o.sid, o.ds)];
  if (L && L.fin) { localStorage.removeItem(RKEY); return; }
  if (isStale(o.ds, L, o.t0)) { closeStale(o.ds, o.sid, o.t0); refreshAll(); return; }
  RUN = { sid: o.sid, ds: o.ds, page: o.page || 0, rest: o.rest && o.rest.end > Date.now() ? o.rest : null, tm: o.tm || null, t0: o.t0 || Date.now() };
  if (RUN.tm && RUN.tm.pause == null && RUN.tm.end < Date.now() - 60000) RUN.tm = null;
  buildRun();
  if (RUN.rest) runEl().classList.add('resting');
  setMini(true);
  tick();
}

// ===== kalkulator talerzy: dokładne przeszukanie zestawu, a nie samo „największe najpierw” =====
const PLT = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5], PLC = { 25: '#E5484D', 20: '#3E7BFA', 15: '#F5C518', 10: '#30A46C', 5: '#E8EAEE', 2.5: '#C2453F', 1.25: '#9AA3B2', 0.5: '#6F7785' }, PLH = { 25: 1, 20: 1, 15: 0.88, 10: 0.74, 5: 0.54, 2.5: 0.44, 1.25: 0.36, 0.5: 0.3 };
const BARS = [[20, 'Olimpijski'], [15, 'Damski'], [10, 'Łamany lub krótki'], [0, 'Bez gryfu']];
const pltCfg = () => { const c = S.plt || {}, p = {}; PLT.forEach((k) => { const v = c.p && c.p[k]; p[k] = v == null ? (k === 0.5 ? 0 : 9) : clamp(Math.round(num(v)), 0, 9); }); return { bar: c.bar == null ? 20 : clamp(num(c.bar), 0, 60), p, b: c.b || {} }; };
const hasBar = (id) => { const e = EX(id); return e.t === 'kg' && /sztang|gryf|smith/i.test(e.eq) && !/landmine|T-sztang/i.test(e.eq + ' ' + e.n + ' ' + id); };
const barOf = (id) => { const c = pltCfg(); return id && c.b[id] != null ? clamp(num(c.b[id]), 0, 60) : id && /łaman|\bEZ\b/i.test(EX(id).eq) ? 10 : c.bar; };
// najbliższe możliwe ciężary: z dołu i z góry; p: liczba par każdego talerza (9 = bez limitu)
function plateSolve(total, bar, p) {
  const U = 4, side = (total - bar) / 2 * U, top = Math.max(0, Math.ceil(side)) + 25 * U, best = new Array(top + 1).fill(null); best[0] = { n: 0, a: [] };
  PLT.forEach((k) => { const u = k * U, m = Math.min(p[k] || 0, 9) === 9 ? Math.ceil(top / u) : p[k] || 0; if (!m) return; const src = best.slice(); for (let s = 0; s <= top; s++) if (src[s]) for (let c = 1; c <= m && s + c * u <= top; c++) { const t = s + c * u, n = src[s].n + c; if (!best[t] || n < best[t].n) best[t] = { n, a: src[s].a.concat(Array(c).fill(k)) }; } });
  let lo = -1, hi = -1; for (let s = Math.min(top, Math.floor(side + 1e-9)); s >= 0; s--) if (best[s]) { lo = s; break; } for (let s = Math.max(0, Math.ceil(side - 1e-9)); s <= top; s++) if (best[s]) { hi = s; break; }
  const mk = (s) => (s < 0 ? null : { w: bar + s * 2 / U, a: best[s].a }); if (total < bar) return { lo: mk(0), hi: mk(0), ok: false }; const L = mk(lo), H = mk(hi); return { lo: L, hi: H, ok: !!L && Math.abs(L.w - total) < 1e-6 };
}
function barSvg(a) { // jedna strona gryfu, talerze od środka
  let x = 74; const pl1 = a.map((k) => { const h = 118 * PLH[k], w = k >= 10 ? 17 : k >= 2.5 ? 12 : 9, r = `<rect x="${x}" y="${(70 - h / 2).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="4" fill="${PLC[k]}"/>`; x += w + 2.5; return r; }).join(''), W = Math.max(300, x + 60);
  return `<svg class="pbar" viewBox="0 0 ${W} 140" role="img" aria-label="${a.length ? 'Na stronę: ' + a.map((k) => fmt(k, 2)).join(', ') : 'Sam gryf'}"><rect x="0" y="66" width="66" height="8" rx="3" fill="#7B8494"/><rect x="62" y="57" width="10" height="26" rx="3" fill="#A7B0BF"/><rect x="72" y="62" width="${W - 76}" height="16" rx="4" fill="#5B6372"/>${pl1}</svg>`;
}
const plTxt = (a) => { const c = {}; a.forEach((k) => { c[k] = (c[k] || 0) + 1; }); return PLT.filter((k) => c[k]).map((k) => (c[k] > 1 ? c[k] + ' × ' : '') + fmt(k, 2)).join(' + ') || 'bez talerzy'; };
function plateSheet(id, w0, put) {
  const C = pltCfg(); let bar = barOf(id), w = w0 > 0 ? w0 : Math.max(bar, 60), set = 0; const wu = id && RUN ? 1 : 0;
  const sh = openSheet(`<div class="pw"><button type="button" class="icb press" data-pl="-" aria-label="Mniej o 2,5 kg">−</button><label><input class="num" id="pl-w" inputmode="decimal" aria-label="Ciężar całkowity w kg"><span>kg razem</span></label><button type="button" class="icb press" data-pl="+" aria-label="Więcej o 2,5 kg">+</button></div><div id="pl-r" aria-live="polite"></div><h4 class="fl">Gryf</h4><div class="chips" id="pl-b"></div><div id="pl-s"></div>`, { title: 'Talerze', full: false });
  const draw = (keep) => {
    const R = plateSolve(w, bar, C.p), X = R.ok ? R.lo : !R.lo ? R.hi : !R.hi ? R.lo : w - R.lo.w <= R.hi.w - w ? R.lo : R.hi; if (!keep) $('#pl-w', sh).value = fmt(w, 2);
    let h = barSvg(X.a) + `<div class="plr"><b>${plTxt(X.a)}</b><small>na każdą stronę · razem ${fmt(X.w, 2)} kg</small></div>`;
    if (w < bar) h += `<div class="vmsg warn">${icon('info')}<span>To mniej niż sam gryf (${fmt(bar)} kg). Wybierz lżejszy gryf albo hantle.</span></div>`; else if (!R.ok) h += `<div class="vmsg warn">${icon('info')}<span>Z tych talerzy nie złożysz ${fmt(w, 2)} kg. Najbliżej: ${[R.lo, R.hi].filter(Boolean).map((x) => fmt(x.w, 2) + ' kg').join(' albo ')}.</span></div>`;
    if (wu && w > bar) h += `<h4 class="fl">Serie wstępne</h4><div class="plwu">${[[0.5, 8], [0.75, 4]].map(([k, n]) => { const t = Math.max(bar, r25(w * k)), Q = plateSolve(t, bar, C.p), q = Q.lo || Q.hi; return `<div><b class="num">${fmt(q.w, 2)} kg × ${n}</b><small>${plTxt(q.a)}</small></div>`; }).join('')}</div>`;
    if (put && w >= bar) h += `<button type="button" class="btn pri" data-pl="put" data-w="${X.w}" style="margin-top:14px">Wpisz ${fmt(X.w, 2)} kg do serii</button>`; $('#pl-r', sh).innerHTML = h;
    $('#pl-b', sh).innerHTML = BARS.concat(BARS.some((b) => b[0] === bar) ? [] : [[bar, 'Własny']]).map(([v, n]) => `<button type="button" class="chip big${bar === v ? ' on' : ''}" data-pl="bar" data-v="${v}">${v ? fmt(v) + ' kg ' : ''}<small>${n}</small></button>`).join('') + `<button type="button" class="chip big" data-pl="cust">Inny…</button>`;
    $('#pl-s', sh).innerHTML = `<button type="button" class="btn ghost" data-pl="set">${set ? 'Ukryj talerze' : 'Jakie masz talerze?'}</button>` + (set ? `<p class="foot" style="margin-top:0">Ile par jest na siłowni. „Dużo” to bez limitu.</p><div class="list">${PLT.map((k) => `<div class="row"><i class="pld" style="background:${PLC[k]}"></i><span class="dt"><b>${fmt(k, 2)} kg</b></span><div class="stp"><button type="button" data-pl="p-" data-k="${k}" aria-label="Mniej par ${k} kg">−</button><span class="num">${C.p[k] === 9 ? 'dużo' : C.p[k]}</span><button type="button" data-pl="p+" data-k="${k}" aria-label="Więcej par ${k} kg">+</button></div></div>`).join('')}</div>` : ''); tidy($('#pl-r', sh)); };
  const keepC = () => { S.plt = C; save(); };
  sh.addEventListener('input', (e) => { if (e.target.id === 'pl-w') { w = clamp(num(e.target.value), 0, 600); draw(1); } });
  sh.addEventListener('focusin', (e) => { if (e.target.id === 'pl-w') setTimeout(() => e.target.select && e.target.select(), 0); });
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-pl]'); if (!b) return; const a = b.dataset.pl, k = b.dataset.k; haptic();
    if (a === '-' || a === '+') w = clamp(Math.round((w + (a === '+' ? 2.5 : -2.5)) * 100) / 100, 0, 600); else if (a === 'bar') { bar = +b.dataset.v; if (id) C.b[id] = bar; else C.bar = bar; keepC(); } else if (a === 'cust') { const s = openSheet(`<label class="fl" for="pl-cb">Waga gryfu w kg</label><input class="inp w" id="pl-cb" inputmode="decimal" placeholder="np. 8,5">`, { title: 'Własny gryf', foot: '<button type="button" class="btn pri" id="pl-co">Gotowe</button>' }); $('#pl-co', s).addEventListener('click', () => { const v = num($('#pl-cb', s).value); if (!(v >= 0 && v <= 60) || !$('#pl-cb', s).value.trim()) { toast('Wpisz wagę od 0 do 60 kg', 'warn'); return; } bar = Math.round(v * 2) / 2; if (id) C.b[id] = bar; else C.bar = bar; keepC(); closeSheet(); draw(); }); return; }
    else if (a === 'set') set = 1 - set; else if (a === 'p-' || a === 'p+') { C.p[k] = clamp(C.p[k] + (a === 'p+' ? 1 : -1), 0, 9); keepC(); } else if (a === 'put') { closeSheet(); put(+b.dataset.w); return; } draw(); });
  draw();
}
function runPlates(i) { // z trwającego treningu: ciężar najbliższej niezrobionej serii roboczej
  const it = RUN.items[i], L = runLog(false), arr = L && L.ex[it.id] || [], rows = rowsOf(it), js = rows.map((r, j) => j).filter((j) => !rows[j].wu && !(arr[j] && arr[j].k)), j0 = js[0] != null ? js[0] : rows.length - 1;
  plateSheet(it.id, rowVals(i, j0).w, js.length ? (w) => { js.forEach((j) => storeSet(i, j, { w })); refreshSets(i); toast('Wpisano ' + fmt(w, 2) + ' kg'); } : null);
}

// ===== karta Postępy =====
const GRP = { back: ['lats', 'traps', 'erect'], chest: ['chest'], shoulder: ['delt_f', 'delt_s', 'delt_r'], arms: ['biceps', 'triceps', 'forearm'], abs: ['abs', 'obliq'], legs: ['quads', 'hams', 'glutes', 'gmed', 'calves', 'adduct'] };
function plannedGroupSets() {
  const out = { back: 0, chest: 0, shoulder: 0, arms: 0, abs: 0, legs: 0 }, ph = phase();
  TRAIN.forEach((sid) => sessionItems(sid).forEach((it) => {
    if (it.blk !== 'main') return;
    const n = setPlan(it, ph).filter((r) => !r.wu && !r.opt).length, e = EX(it.id);
    Object.keys(GRP).forEach((g) => { if (e.p.some((m) => GRP[g].includes(m))) out[g] += n; });
  }));
  return out;
}
const EXTMAIN = new Set(P.ses.ext.main.concat(P.ses.domg.main).flatMap((sl) => P.slots[sl].o.map((o) => o[0])));
const isMain = (L, id) => (S.plan || !WHERE[id] || WHERE[id].base) && EX(id).m ? EX(id).m.b.includes('main') || EX(id).m.b.includes('mob') : isMain0(L, id);
const isMain0 = (L, id) => L.s === 'ext' || L.s === 'dom' ? EXTMAIN.has(id) || (!!WHERE[id] && WHERE[id].blk === 'main') : EXTMAIN.has(id) && !WHERE[id] ? true : !!WHERE[id] && WHERE[id].blk === 'main';
function groupSets(days) {
  const out = { back: 0, chest: 0, shoulder: 0, arms: 0, abs: 0, legs: 0 };
  Object.values(S.logs).forEach((L) => {
    if (!days.includes(L.d) || !L.ex) return;
    Object.keys(L.ex).forEach((id) => {
      const e = EX(id); if (!e || !isMain(L, id)) return;
      const n = L.ex[id].filter((x) => x && x.k && !x.u).length; if (!n) return;
      Object.keys(GRP).forEach((g) => { if (e.p.some((m) => GRP[g].includes(m))) out[g] += n; });
    });
  });
  return out;
}
function lineChart(pts, unit, tone) {
  if (pts.length < 2) return `<div class="empty" style="padding:24px 10px">${pts.length ? 'Dodaj kolejny pomiar, żeby zobaczyć wykres.' : 'Brak danych.'}</div>`;
  const W = 320, H = 150, pl0 = 30, pr = 8, pt = 12, pb = 22;
  const xs = pts.map((p) => +parseD(p[0])), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys), stp = [0.5, 1, 2, 5, 10, 20, 50].find((x) => (Math.ceil(hi / x + 0.2) - Math.floor(lo / x - 0.2)) <= 4) || 100;
  const y0 = Math.floor(lo / stp - 0.2) * stp, y1 = Math.ceil(hi / stp + 0.2) * stp, nt = Math.round((y1 - y0) / stp);
  const X = (x) => pl0 + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W - pl0 - pr), Y = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  let g = '';
  for (let k = 0; k <= nt; k++) { const v = y0 + stp * k; g += `<line class="gl" x1="${pl0}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="2" y="${(Y(v) + 3).toFixed(1)}">${fmt(v, 1)}</text>`; }
  g += `<text x="${pl0}" y="${H - 6}">${dshort(pts[0][0])}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end">${dshort(pts[pts.length - 1][0])}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" style="--c:var(--${tone || 'acc'})" aria-label="Wykres ${unit}"><defs><linearGradient id="chg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--${tone || 'acc'})" stop-opacity=".35"/><stop offset="1" stop-color="var(--${tone || 'acc'})" stop-opacity="0"/></linearGradient></defs>${g}<path class="ar" d="${d}L${X(xs[xs.length - 1]).toFixed(1)} ${H - pb}L${X(xs[0]).toFixed(1)} ${H - pb}Z"/><path class="ln" d="${d}"/>${pts.length <= 20 ? pts.map((p, i) => `<circle class="pt" cx="${X(xs[i]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3"/>`).join('') : ''}</svg>`;
}
function spark(vals) {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), W = 56, H = 24;
  const d = vals.map((v, i) => (i ? 'L' : 'M') + (i / (vals.length - 1) * (W - 4) + 2).toFixed(1) + ' ' + (H - 3 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * (H - 6)).toFixed(1)).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}"><path d="${d}"/></svg>`;
}
function bodyPts(field) { return Object.keys(S.body).filter((d) => S.body[d] && num(S.body[d][field])).sort().map((d) => [d, num(S.body[d][field])]); }
const latestBody = (f) => { const p = bodyPts(f); return p.length ? p[p.length - 1][1] : 0; };
function streak() {
  let n = 0, mon = monOf(parseD(TODAY));
  const cnt = (m) => { const ds = weekDates(m); return Object.values(S.logs).filter((L) => ds.includes(L.d) && isTrain(L.s) && isDone(L)).length; };
  const need = Math.max(1, Math.min(4, Object.values(S.tpl).filter(isTrain).length)); if (cnt(mon) < need) mon = addD(mon, -7);
  while (cnt(mon) >= need && n < 200) { n++; mon = addD(mon, -7); }
  return n;
}
// ---------- wskaźniki dopasowane do osoby ----------
const goalOf = () => (S.plan ? S.plan.ans.goal : 'reko');
function trendOf(f, days) { // nachylenie z pomiarów z ostatnich dni, na tydzień
  const from = ymd(addD(parseD(TODAY), -days)), p = bodyPts(f).filter((x) => x[0] >= from).map((x) => [+parseD(x[0]) / 864e5, x[1]]); if (p.length < 3 || p[p.length - 1][0] - p[0][0] < 10) return null;
  const mx = p.reduce((a, x) => a + x[0], 0) / p.length, my = p.reduce((a, x) => a + x[1], 0) / p.length, q = p.reduce((a, x) => a + (x[0] - mx) ** 2, 0); return p.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0) / q * 7;
}
function rateTxt(r, w) { // ocena tempa względem celu
  const g = goalOf(), pc = r / w * 100; if (isYouth()) return 'Waga w wieku dorastania zmienia się naturalnie. Patrz na siłę i samopoczucie.';
  if (g === 'redukcja') return pc < -1 ? 'Za szybko: powyżej 1% masy ciała tygodniowo tracisz też mięśnie.' : pc < -0.2 ? 'Dobre tempo redukcji.' : 'Waga prawie stoi. Jeśli potrwa to 2–3 tygodnie, odejmij ok. 150 kcal.';
  if (g === 'masa' || g === 'sila') return pc > 0.5 ? 'Trochę za szybko: część przyrostu to tłuszcz.' : pc > 0.05 ? 'Dobre tempo budowy.' : 'Waga nie rośnie. Jeśli zależy Ci na masie, dodaj ok. 150 kcal.';
  if (g === 'reko') return Math.abs(pc) <= 0.5 ? 'Przy rekompozycji waga może stać. Ważniejsze są pas i siła.' : pc < 0 ? 'Waga spada szybciej, niż trzeba przy rekompozycji.' : 'Waga rośnie szybciej, niż trzeba przy rekompozycji. Sprawdź pas.';
  return Math.abs(pc) <= 0.3 ? 'Waga stabilna.' : 'Waga się zmienia. Sprawdź, czy tego chcesz.';
}
function goalHtml() {
  const pts = bodyPts('w'), w = latestBody('w'), t = isYouth() ? 0 : num(S.prof.tw), r = trendOf('w', 42), g = goalOf(); let h = `<div class="card goalc"><div class="gh"><span class="chip c" style="--c:var(--acc)">${icon('target')}${g === 'reko' ? 'Rekompozycja' : GOALN[g]}</span>${w ? `<b class="num">${fmt(w, 1)}<small>kg</small></b>` : ''}</div>`;
  if (t && w) { const s0 = pts[0][1], all = t - s0, pr = Math.abs(all) < 0.3 ? 1 : clamp((w - s0) / all, 0, 1), left = Math.abs(t - w), hit = all >= 0 ? w >= t : w <= t; h += `<div class="gbar"><i style="width:${(pr * 100).toFixed(1)}%"></i></div><div class="bmil"><span>${fmt(s0, 1)} kg</span><span>${hit ? 'cel osiągnięty' : 'zostało ' + fmt(left, 1) + ' kg'}</span><span>${fmt(t, 1)} kg</span></div>`;
    if (!hit && r && Math.sign(r) === Math.sign(t - w) && Math.abs(r) > 0.04) { const wk = left / Math.abs(r); if (wk < 104) { const d = addD(parseD(TODAY), Math.round(wk * 7)); h += `<p class="foot" style="margin:10px 0 0">Przy obecnym tempie cel wypada ok. ${d.getDate()} ${MN[d.getMonth()]} ${d.getFullYear()}.</p>`; } } }
  if (r != null) h += `<p class="gt"><b class="num">${r > 0 ? '+' : ''}${fmt(r, 2)} kg/tydz.</b> ${rateTxt(r, w)}</p>`; else h += `<p class="foot" style="margin:10px 0 0">${pts.length ? 'Po trzech pomiarach z co najmniej 10 dni pokażę tempo zmian i ocenę względem celu.' : 'Zapisz wagę, a pokażę trend względem Twojego celu.'}</p>`;
  return h + (isYouth() ? '' : `<div class="inrow" style="margin-top:12px"><label for="tw-in" style="flex:1;color:var(--t2);font-size:14px">Waga docelowa</label><input class="inp" id="tw-in" style="flex:0 0 110px;height:42px" type="text" inputmode="decimal" placeholder="kg" value="${esc(S.prof.tw || '')}"></div>` + (goalOK() && !S.prof.hold && can3d ? `<button type="button" class="btn sec2 sm2" data-act="goalview" style="margin-top:12px;width:100%">${icon('user')}Zobacz sylwetkę przy celu</button>` : '')) + '</div>';
}
function adherence(weeks) { let pl0 = 0, dn = 0; for (let i = 1; i <= weeks * 7; i++) { const ds = ymd(addD(parseD(TODAY), -i)); if (ds < S.inst || ds < S.start) continue; const s = sesOn(ds), any = Object.values(S.logs).some((L) => L.d === ds && isTrain(L.s) && isDone(L)); if (isTrain(s)) pl0++; if (any) dn++; } return pl0 ? Math.min(1, dn / pl0) : null; }
const LIFTS = { hpress: 'Wyciskanie w poziomie', vpress: 'Wyciskanie nad głowę', squat: 'Przysiad', hinge: 'Martwy ciąg lub zawias', hpull: 'Wiosłowanie', vpull: 'Ściąganie drążka' };
function liftsHtml() { // szacowany maks względem masy ciała, bez porównywania z innymi
  if (isYouth()) return ''; const w = latestBody('w'), best = {}; if (!w) return '';
  Object.values(S.logs).forEach((L) => { for (const id in L.ex || {}) { const e = EX(id); if (!e || e.t !== 'kg' || !e.m || !LIFTS[e.m.pat] || !isMain(L, id)) continue; const v = Math.max(0, ...L.ex[id].filter((x) => x && x.k && !x.u && num(x.w)).map((x) => e1rm(x, 'kg'))) * (/hantl/i.test(e.eq) && !/hantel\b/i.test(e.eq) ? 2 : 1); if (!v) continue; const b = (best[e.m.pat] = best[e.m.pat] || {}), q = (b[id] = b[id] || { v: 0, f: 0, d: '9' }); if (v > q.v) q.v = v; if (L.d < q.d) { q.d = L.d; q.f = v; } } });
  const R = Object.keys(LIFTS).filter((k) => best[k]).map((k) => { const id = Object.keys(best[k]).sort((a, b) => best[k][b].v - best[k][a].v)[0], q = best[k][id]; return [k, id, q.v / w, q.f ? (q.v / q.f - 1) * 100 : 0]; }); if (!R.length) return '';
  return `<h3 class="sec">Siła względem masy ciała</h3><div class="list">` + R.map(([k, id, x, up]) => `<button type="button" class="pr press" data-act="ex" data-id="${id}" style="--c:var(--${EX(id).g})"><span class="dt"><b style="white-space:normal">${LIFTS[k]}</b><small>${esc(EX(id).n)}</small></span><span class="v">${fmt(x, 2)} × masa<small>${up >= 1 ? '+' + fmt(up, 0) + '% od pierwszego razu' : 'punkt startowy'}</small></span></button>`).join('') + `</div><p class="foot">Szacowany ciężar na jedno powtórzenie podzielony przez Twoją masę (${fmt(w, 1)} kg). Dla hantli liczę oba razem. Nie testuj maksimum.</p>`;
}
function insights(rec, gs, GT) { // najważniejsze wnioski, najwyżej 4
  const out = [], ad = adherence(4), st = streak(), wd = (dowOf(TODAY) + 6) % 7;
  if (ad != null && Object.keys(S.logs).length) out.push(ad >= 0.85 ? ['check', 'ok', `Regularność ${Math.round(ad * 100)}% w ostatnich 4 tygodniach. To najważniejszy czynnik postępu.`] : ad >= 0.5 ? ['info', 'acc', `Regularność ${Math.round(ad * 100)}% w ostatnich 4 tygodniach. Lepszy krótszy trening niż pominięty.`] : ['warn', 'warn', `Zrobione ${Math.round(ad * 100)}% planu z ostatnich 4 tygodni. ${S.plan ? 'W Profilu możesz zmniejszyć liczbę dni.' : 'Rozważ mniej dni w stałym układzie tygodnia.'}`]);
  const up = rec.filter((r) => r.series.length >= 3 && r.series[r.series.length - 1] >= Math.max(...r.series) && r.series[r.series.length - 1] > r.series[0] * 1.02)[0]; if (up) out.push(['trophy', 'ok', `${EX(up.id).n}: rekord na ostatnim treningu, +${fmt((up.series[up.series.length - 1] / up.series[0] - 1) * 100, 0)}% od początku.`]);
  const fl = rec.filter((r) => { const s = r.series; return EX(r.id).t === 'kg' && s.length >= 5 && Math.max(...s.slice(-4)) <= Math.max(...s.slice(0, -4)); })[0]; if (fl) out.push(['info', 'warn', `${EX(fl.id).n}: 4 treningi bez poprawy. Zmniejsz ciężar o 10% i odbuduj albo wybierz zamiennik.`]);
  if (wd >= 4) { const low = Object.keys(gs).filter((g) => GT[g] >= 4 && gs[g] < GT[g] * 0.5); if (low.length && low.length < 5) out.push(['info', 'acc', `W tym tygodniu mało serii: ${low.map((g) => GNAME[g].toLowerCase()).join(', ')}.`]); }
  const wa = bodyPts('waist'), dw = wa.length > 1 ? wa[wa.length - 1][1] - wa[0][1] : 0, wt = bodyPts('w'); if (wa.length > 1 && dw <= -1 && !isYouth()) out.push(['check', 'ok', `Pas mniejszy o ${fmt(-dw, 1)} cm od ${dshort(wa[0][0])}${wt.length > 1 && Math.abs(wt[wt.length - 1][1] - wt[0][1]) < 1 ? ', a waga stoi. Tak wygląda rekompozycja.' : '.'}`]);
  const lastB = bodyPts('waist').pop(); if (S.prof.av && (!lastB || (parseD(TODAY) - parseD(lastB[0])) / 864e5 > 28)) out.push(['body', 'acc', lastB ? 'Ostatni pomiar pasa ma ponad 4 tygodnie. Zmierz się, a awatar będzie aktualny.' : 'Zmierz pas i szyję. Awatar i szacunek tkanki tłuszczowej będą dokładniejsze.']);
  if (st >= 3) out.push(['flame', 'ok', `${st} ${pl(st, 'tydzień', 'tygodnie', 'tygodni')} z rzędu z pełnym planem.`]); return out.slice(0, 4);
}
function milesHtml(n) { const M = [1, 5, 10, 25, 50, 75, 100, 150, 200, 300, 500, 750, 1000], nx = M.find((x) => x > n), pv = M.filter((x) => x <= n).pop() || 0; if (!nx) return ''; return `<div class="card miles"><div class="inrow"><span class="badge xs" style="--c:var(--shoulder)">${icon('trophy')}</span><div style="flex:1;min-width:0"><b>Następny próg: ${nx}. trening</b><div class="gbar" style="margin:8px 0 0"><i style="width:${((n - pv) / (nx - pv) * 100).toFixed(0)}%;background:var(--shoulder)"></i></div></div><span class="num" style="color:var(--t2);font-weight:700">${n}/${nx}</span></div></div>`; }
function bodyHtml() {
  const F = [['w', 'Masa', 'kg'], ...Object.entries(MF).map(([k, m]) => [k, m[0], 'cm']), ...(isYouth() ? [] : [['bf', 'Tłuszcz', '%']])], rows = F.map(([k, n, u]) => [n, u, bodyPts(k)]).filter((x) => x[2].length), many = Object.keys(S.body).filter((d) => num((S.body[d] || {}).w) || num((S.body[d] || {}).waist)).length > 1;
  let h = `<h3 class="sec">Ciało</h3><div class="card"><div class="inrow"><input class="inp" id="bw-in" type="text" inputmode="decimal" placeholder="${latestBody('w') ? fmt(latestBody('w')) : 'np. 72,5'}" value="${(S.body[TODAY] || {}).w ? esc(fmt(num(S.body[TODAY].w))) : ''}" aria-label="Masa ciała dziś w kg"><span style="color:var(--t2);font-weight:600">kg</span><button type="button" class="btn sm pri" data-act="bwsave">Zapisz</button></div><div style="margin-top:12px">${lineChart(bodyPts('w').slice(-60), 'kg', 'abs')}</div>`;
  if (rows.length) h += `<div class="mtab">${rows.map(([n, u, p]) => { const a = p[0][1], z = p[p.length - 1][1], d = z - a; return `<div><span>${n}</span>${spark(p.slice(-12).map((x) => x[1]))}<b class="num">${fmt(z, 1)} ${u}</b><em class="num">${p.length > 1 ? (d > 0 ? '+' : d < 0 ? '−' : '±') + fmt(Math.abs(d), 1) : 'start'}</em></div>`; }).join('')}</div>`;
  h += `<div class="twob"><button type="button" class="btn sec2 sm2" data-act="meas">${icon('plus')}Pomiary</button>${many && S.prof.av && can3d ? `<button type="button" class="btn sec2 sm2" data-act="avtime">${icon('user')}Sylwetka</button>` : ''}</div>`;
  return h + `<p class="foot" style="margin:10px 0 0">Zmiana liczona od pierwszego pomiaru. Waż się rano, przed jedzeniem, i patrz na trend z 2–3 tygodni.</p></div>`;
}
let moreR = 0, moreH = 0;
const moreBtn = (k, n, lim, on) => (n > lim ? `<button type="button" class="row press more" data-act="more" data-k="${k}">${on ? 'Pokaż mniej' : 'Pokaż wszystkie (' + n + ')'}</button>` : '');
RENDER.prog = function () {
  const logs = Object.values(S.logs).filter((L) => isTrain(L.s) && isDone(L)), month = TODAY.slice(0, 7), ad = adherence(4);
  let h = lt(S.prof.name ? esc(S.prof.name) + ', tak Ci idzie' : 'Twoje wyniki', 'Postępy');
  // serie na partię
  const days = weekDates(monOf(parseD(TODAY))), gs = groupSets(days), GT = plannedGroupSets();
  let h2 = ''; const hh = h; h = '';
  h += `<div class="sech"><h3 class="sec">Serie w tym tygodniu</h3><span class="tick">plan</span></div><div class="card"><div class="bars">` + Object.keys(gs).map((g) => {
    const v = gs[g], t = GT[g] || 1, mx = Math.max(t * 1.25, v, 1);
    return `<div class="br" style="--c:var(--${g})"><span>${GNAME[g]}</span><i><b style="width:${(v / mx * 100).toFixed(1)}%"></b><u style="left:${(t / mx * 100).toFixed(1)}%"></u></i><em>${v}/${t}</em></div>`;
  }).join('') + `</div><p class="foot" style="margin:12px 0 0">Liczę serie robocze części głównej według mięśni głównych ćwiczenia. Kreska to liczba serii zaplanowana na ten tydzień (w fazie adaptacji i odciążenia jest ich mniej).</p></div>`;
  // serie tygodniowo
  const weeks = [];
  for (let w = 7; w >= 0; w--) { const m = addD(monOf(parseD(TODAY)), -7 * w), ds = weekDates(m); weeks.push([ymd(m), Object.values(S.logs).filter((L) => ds.includes(L.d)).reduce((a, L) => a + setsDone(L), 0)]); }
  const mxw = Math.max(1, ...weeks.map((w) => w[1]));
  h += `<h3 class="sec">Serie tygodniowo</h3><div class="card"><div style="display:flex;align-items:flex-end;gap:8px;height:120px">` + weeks.map(([m, v], i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end"><span class="num" style="font-size:11px;color:var(--t2);font-weight:700">${v || ''}</span><i style="display:block;width:100%;border-radius:7px;height:${Math.max(4, v / mxw * 86)}px;background:${i === 7 ? 'var(--acc)' : 'color-mix(in srgb,var(--acc) 35%,var(--s3))'}"></i><span style="font-size:10.5px;color:var(--t3);font-weight:600">${dshort(m)}</span></div>`).join('') + '</div></div>';
  // rekordy
  const ids = {};
  logs.forEach((L) => Object.keys(L.ex || {}).forEach((id) => { const e = EX(id); if (e && isMain(L, id) && (e.t === 'kg' || e.t === 'bw' || e.t === 'as')) ids[id] = 1; }));
  const rec = Object.keys(ids).map((id) => {
    const hist = exHist(id).slice().reverse();
    const series = hist.map((L) => Math.max(...L.ex[id].filter((x) => x && x.k && !x.u).map((x) => e1rm(x, EX(id).t))));
    let best = null; hist.forEach((L) => L.ex[id].forEach((x) => { if (x && x.k && !x.u && (!best || e1rm(x, EX(id).t) > e1rm(best, EX(id).t))) best = x; }));
    return { id, best, series, last: hist.length ? hist[hist.length - 1].d : '' };
  }).sort((a, b) => (a.last < b.last ? 1 : -1));
  h2 = h; h = hh; const IN = insights(rec, gs, GT);
  h += goalHtml(); if (IN.length) h += `<h3 class="sec">Co widać w danych</h3><div class="list">` + IN.map(([i, c, t]) => `<div class="row"><span class="badge xs" style="--c:var(--${c})">${icon(i)}</span><span class="dt"><small style="font-size:14.5px;color:var(--tx);line-height:1.45">${esc(t)}</small></span></div>`).join('') + '</div>';
  h += `<div class="tiles" style="margin-top:12px"><div class="tile"><span>Treningi</span><b class="num">${logs.length}</b><i>${logs.filter((L) => L.d.slice(0, 7) === month).length} w tym miesiącu</i></div><div class="tile"><span>Regularność</span><b class="num">${ad == null ? '–' : Math.round(ad * 100) + '<small>%</small>'}</b><i>planu z 4 tygodni</i></div>` +
    `<div class="tile"><span>Tygodnie z rzędu</span><b class="num">${streak()}</b><i>min. ${Math.max(1, Math.min(4, Object.values(S.tpl).filter(isTrain).length))} w tygodniu</i></div><div class="tile"><span>Objętość łącznie</span><b class="num">${fmt(logs.reduce((a, L) => a + volOf(L), 0) / 1000, 1)}<small>t</small></b><i>ciężar × powtórzenia</i></div></div>` + milesHtml(logs.length);
  h += recCardHtml() + bodyHtml() + liftsHtml() + h2;
  h += `<h3 class="sec">Rekordy</h3>` + (rec.length ? '<div class="list">' + rec.slice(0, moreR ? 60 : 5).map((r) => `<button type="button" class="pr press" data-act="ex" data-id="${r.id}" style="--c:var(--${EX(r.id).g})"><span class="dt"><b>${esc(EX(r.id).n)}</b><small>${r.series.length} ${pl(r.series.length, 'trening', 'treningi', 'treningów')}</small></span>${spark(r.series.slice(-10))}<span class="v">${esc(setStr(r.best, EX(r.id)))}${EX(r.id).t === 'kg' ? `<small>maks. ok. ${fmt(e1rm(r.best), 0)} kg</small>` : ''}</span></button>`).join('') + moreBtn('r', rec.length, 5, moreR) + '</div>' : `<div class="card empty">Rekordy pojawią się po pierwszych treningach.</div>`);
  // historia
  const all = Object.keys(S.logs).filter((k) => { const L = S.logs[k]; return (isTrain(L.s) || L.s === 'mob') && isDone(L); }).sort((a, b) => (S.logs[a].d < S.logs[b].d ? 1 : S.logs[a].d > S.logs[b].d ? -1 : num(S.logs[b].st) - num(S.logs[a].st)));
  h += `<h3 class="sec">Historia</h3>` + (all.length ? '<div class="list">' + all.slice(0, moreH ? 400 : 6).map((k) => { const L = S.logs[k]; return `<button type="button" class="row press" data-act="logview" data-k="${esc(k)}"><div class="badge xs" style="--c:var(--${TONE[L.s]})">${LET[L.s]}</div><span class="dt"><b>${esc(logName(L))} · ${dshort(L.d)}</b><small>${esc(logSummary(L))}${L.fin ? '' : ' · niezakończony'}</small></span>${icon('chev', 'chev')}</button>`; }).join('') + moreBtn('h', all.length, 6, moreH) + '</div>' : `<div class="card empty">Tu zobaczysz każdy zapisany trening.</div>`);
  $('#v-prog').innerHTML = h;
};

// ===== regeneracja mięśni: szacunek z zapisanych serii =====
// Seria główna = 1, pomocnicza = 0,5. Zmęczenie maleje o połowę co HL godzin (większe partie wolniej). 10 serii daje ok. 70% po 2 dniach i 85% po 3.
// To model orientacyjny, nie pomiar: dlatego można go poprawić własnym odczuciem.
const HLB = { chest: 24, lats: 24, erect: 26, quads: 25, hams: 26, glutes: 24, traps: 20, adduct: 22, delt_f: 20, delt_s: 18, delt_r: 18, biceps: 20, triceps: 20, gmed: 20, forearm: 15, calves: 15, abs: 15, obliq: 15, serr: 15, hipflex: 16, tib: 14 }, RC = 8;
function recMul() { const a = S.plan ? S.plan.ans : {}, age = num(S.prof.a) || num(a.age); return (age >= 60 ? 1.3 : age >= 45 ? 1.15 : 1) * (a.sleep === 'low' ? 1.15 : 1) * ((S.plan ? a.lvl : S.prof.lvl) === 'start' ? 1.1 : 1) * ((S.plan ? a.goal : S.prof.goal) === 'redukcja' ? 1.08 : 1); }
function recovery(now) {
  now = now || Date.now(); const F = {}, k = recMul(), from = now - 9 * 864e5, R = S.rec || {}; MORDER.forEach((m) => { F[m] = 0; });
  const add = (m, n, t) => { if (!(m in F) || t > now + 6e4) return; const r = R[m]; if (r && r.v === 0 && t <= r.t) return; F[m] += n * Math.pow(0.5, (now - Math.min(t, now)) / 36e5 / (HLB[m] * k)); };
  for (const key in S.logs) { const L = S.logs[key], d0 = parseD(L.d).getTime() + 18 * 36e5; if (d0 < from - 864e5 || !isDone(L)) continue; const put = (id, n, t) => { const e = EX(id); if (!e || e.t === 'cardio' || !e.p.length || !isMain(L, id)) return; e.p.forEach((m) => add(m, n, t)); e.s.forEach((m) => add(m, n / 2, t)); };
    if (setsDone(L)) { for (const id in L.ex) L.ex[id].forEach((x) => { if (x && x.k && !x.u) { const t = num(x.t) || num(L.fin) || num(L.st) || d0; put(id, 1, Math.abs(t - d0) > 2 * 864e5 ? d0 : t); } }); }
    else if (L.q && (isTrain(L.s))) { try { sessionItemsDry(L.s, L.d).forEach((it) => put(it.id, setPlan(it, phase(L.d)).filter((r) => !r.wu && !r.opt).length, Math.min(d0, now))); } catch (e) { } } }
  for (const m in R) if (R[m] && R[m].v === 1 && m in F) F[m] += 6 * Math.pow(0.5, (now - R[m].t) / 36e5 / (HLB[m] * k));
  const out = {}, lim = RC * Math.log(1 / 0.8); MORDER.forEach((m) => { const f = F[m], pc = Math.round(100 * Math.exp(-f / RC)); out[m] = { f, pc, h: f > lim ? Math.ceil(HLB[m] * k * Math.log2(f / lim)) : 0 }; }); return out;
}
const recCol = (p) => (p >= 80 ? 'var(--ok)' : p >= 55 ? 'var(--warn)' : 'var(--bad)'), recTxt = (h) => (!h ? 'gotowe' : h < 20 ? 'za ok. ' + h + ' h' : h < 36 ? 'za ok. dobę' : 'za ok. ' + Math.round(h / 24) + ' dni');
function recMapHtml(R, sel) { const v = (side, h) => `<svg viewBox="0 0 500 ${h}" aria-hidden="true"><path class="bs" d="${P.map.base[side]}"/>${Object.keys(P.map[side]).map((m) => `<path class="mu${sel === m ? ' sl' : ''}" data-rm="${m}" style="${R[m] ? `fill:color-mix(in srgb,${recCol(R[m].pc)} ${R[m].f < 0.05 ? 30 : 78}%,#2E333D)` : ''}" d="${P.map[side][m]}"/>`).join('')}</svg>`; return `<div class="mmap rmap"><figure>${v('front', 1000)}<figcaption>Przód</figcaption></figure><figure>${v('back', 1110)}<figcaption>Tył</figcaption></figure></div><div class="legend"><span><i style="background:var(--ok)"></i>gotowe</span><span><i style="background:var(--warn)"></i>prawie</span><span><i style="background:var(--bad)"></i>regenerują się</span></div>`; }
function recCardHtml() { const R = recovery(), L = MORDER.filter((m) => R[m].pc < 80).sort((a, b) => R[a].pc - R[b].pc); return `<h3 class="sec">Regeneracja mięśni</h3><button type="button" class="card press rcard" data-act="recov">${recMapHtml(R)}<p class="foot">${L.length ? 'Najbardziej zmęczone: ' + esc(musList(L.slice(0, 3))) + '.' : 'Wszystkie mięśnie są gotowe do treningu.'} Stuknij po szczegóły.</p></button>`; }
function recovSheet(sel) {
  const sh = openSheet('', { full: true, title: 'Regeneracja mięśni' });
  const draw = () => { const R = recovery(), r = sel && R[sel], a = S.rec && S.rec[sel]; const y = $('.sb', sh).scrollTop;
    $('.sb', sh).innerHTML = recMapHtml(R, sel) + (r ? `<div class="card rsel"><div class="inrow"><b style="flex:1">${cap1(MUS[sel])}</b><b class="num" style="color:${recCol(r.pc)}">${r.pc}%</b></div><p class="lead" style="margin:4px 0 12px">${r.h ? 'Będzie w pełni gotowy ' + recTxt(r.h) + '.' : 'Możesz trenować normalnie.'}${a && Date.now() - a.t < 3 * 864e5 ? ' Uwzględniam Twoją ocenę.' : ''}</p><div class="twob"><button type="button" class="btn sec2 sm2" data-rv="1">Nadal boli</button><button type="button" class="btn sec2 sm2" data-rv="0">Czuję się świeżo</button></div></div>` : `<p class="lead" style="margin-top:14px">Stuknij mięsień na sylwetce albo na liście, żeby poprawić ocenę według tego, jak się czujesz.</p>`) +
      `<div class="list" style="margin-top:14px">${MORDER.slice().sort((x, z) => R[x].pc - R[z].pc).map((m) => `<button type="button" class="row press rrow${sel === m ? ' on' : ''}" data-rm="${m}"><span class="dt"><b>${cap1(MUS[m])}</b><span class="rbar"><i style="width:${R[m].pc}%;background:${recCol(R[m].pc)}"></i></span></span><span class="num rp">${R[m].pc}%<small>${recTxt(R[m].h)}</small></span></button>`).join('')}</div><p class="foot">Szacunek na podstawie serii z ostatnich dni, wieku i snu, a nie pomiar. Ostry ból, obrzęk lub drętwienie to nie zakwasy, wtedy odpuść i skonsultuj się ze specjalistą.</p>`; $('.sb', sh).scrollTop = y; };
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-rm],[data-rv]'); if (!b) return; haptic(); if (b.dataset.rm) { if (!(MORDER.includes(b.dataset.rm))) return; const row = b.classList.contains('rrow'); sel = b.dataset.rm; draw(); if (row) $('.sb', sh).scrollTop = 0; } else { S.rec = S.rec || {}; S.rec[sel] = { t: Date.now(), v: +b.dataset.rv }; for (const m in S.rec) if (S.rec[m].t < Date.now() - 12 * 864e5) delete S.rec[m]; save(); draw(); refreshAll(); toast('Zapisano ocenę'); } });
  draw();
}
// na karcie Dziś: tylko gdy dzisiejszy trening trafia w wyraźnie zmęczone mięśnie
function recHintHtml(sid) {
  if (!isTrain(sid) || avoidOf(TODAY)) return ''; const L = S.logs[logKey(sid, TODAY)]; if (L && (L.fin || setsDone(L)) || RUN) return ''; const R = recovery(), n = {}, it = sessionItemsDry(sid, TODAY); it.forEach((x) => EX(x.id).p.forEach((m) => { n[m] = (n[m] || 0) + 1; }));
  const bad = Object.keys(n).filter((m) => n[m] >= 2 && R[m] && R[m].pc < 50).sort((a, b) => R[a].pc - R[b].pc); if (!bad.length) return '';
  return `<div class="note rhint">${icon('moon')}<div><b>${cap1(musList(bad.slice(0, 2)))}: jeszcze ${R[bad[0]].pc}% regeneracji</b>Możesz trenować lżej, pominąć te mięśnie albo zrobić dziś dzień wolny.<div class="twob"><button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${TODAY}" data-m="${bad.join(',')}">Omiń je dziś</button><button type="button" class="btn sec2 sm2" data-act="recov">Zobacz mapę</button></div></div></div>`;
}

// ===== karta Profil: BMI, ustawienia, odżywianie, dane =====
function bmiInfo(b) {
  if (b < 18.5) return ['Niedowaga', 'var(--back)'];
  if (b < 25) return ['Prawidłowa masa', 'var(--abs)'];
  if (b < 30) return ['Nadwaga', 'var(--shoulder)'];
  return ['Otyłość', 'var(--chest)'];
}
function bmiHtml() {
  const h = num(S.prof.h), w = latestBody('w');
  if (!h || !w) return `<p class="foot" style="margin:10px 0 0">Wpisz wzrost i zapisz masę ciała, a policzę BMI.</p>`;
  const b = w / Math.pow(h / 100, 2), [lab, col] = bmiInfo(b);
  const pos = clamp((b - 15) / (35 - 15), 0, 1) * 100;
  const lo = 18.5 * Math.pow(h / 100, 2), hi = 24.9 * Math.pow(h / 100, 2);
  return `<div class="bmiv" style="margin-top:14px"><b class="num">${fmt(b, 1)}</b><small>BMI</small><span style="color:${col}">${lab}</span></div><div class="bmi"><i style="left:${pos.toFixed(1)}%"></i></div><div class="bmil abs"><span style="left:17.5%">18,5</span><span style="left:50%">25</span><span style="left:75%">30</span></div>` +
    `<p class="foot" style="margin:10px 0 0">Prawidłowy zakres dla ${fmt(h, 0)} cm: ${fmt(lo, 1)}–${fmt(hi, 1)} kg. BMI nie odróżnia mięśni od tłuszczu, więc przy rekompozycji ważniejszy jest obwód pasa i siła na treningach.</p>`;
}
const tog = (k, lab, sub) => `<div class="row"><span class="dt"><b>${lab}</b><small>${sub}</small></span><button type="button" class="tog${S.set[k] ? ' on' : ''}" data-act="tog" data-k="${k}" role="switch" aria-checked="${!!S.set[k]}" aria-label="${esc(lab)}"></button></div>`;
let PROFV = null;
function profOff() { if (PROFV) { PROFV.destroy(); PROFV = null; } }
const GOALN = { masa: 'Budowa mięśni', redukcja: 'Redukcja', sila: 'Siła', zdrowie: 'Zdrowie i sprawność', kondycja: 'Kondycja' }, LVLN = { start: 'początek', mid: 'średnie', pro: 'duże' };
function avatarCardHtml() {
  const h = num(S.prof.h), w = lastM('w'), A = S.prof.av;
  if (!can3d) return '';
  if (!A || !h || !w) return `<div class="card avcta"><b>Stwórz swojego awatara</b><p class="lead">Postać o Twojej sylwetce, zbudowana ze wzrostu, wagi i obwodów. Pokaże Ci technikę każdego ćwiczenia. Twój plan się nie zmieni.</p>${S.prof.sex ? '' : `<label class="ol">Płeć (do budowy ciała)</label><div class="seg"><button type="button" data-act="psex" data-v="m">Mężczyzna</button><button type="button" data-act="psex" data-v="f">Kobieta</button></div>`}<button type="button" class="btn pri" data-act="avatar" style="margin-top:14px"${S.prof.sex ? '' : ' disabled'}>${icon('user')}Stwórz awatara</button></div>`;
  return `<div class="card avcard"><div class="avv" id="pf-av"></div><div id="pf-avi"></div><div class="twob"><button type="button" class="btn sec2 sm2" data-act="avatar">${icon('user')}Edytuj wygląd</button><button type="button" class="btn sec2 sm2" data-act="meas">${icon('plus')}Nowe pomiary</button></div><div class="row" style="padding:12px 0 0;min-height:0"><span class="dt"><b>Awatar w ćwiczeniach</b><small>Zamiast postaci standardowej</small></span><button type="button" class="tog${A.on ? ' on' : ''}" data-act="avon" role="switch" aria-checked="${!!A.on}" aria-label="Awatar w ćwiczeniach"></button></div></div>`;
}
function planCardHtml() {
  const a = S.plan && S.plan.ans, n = Object.values(S.tpl).filter(isTrain).length; let h = '<div class="list">';
  if (!a) h += `<div class="row"><span class="badge xs" style="--c:var(--ok)">${icon('check')}</span><span class="dt"><b>Stały plan: A, B, C, D i brzuch</b><small>${n} ${pl(n, 'trening', 'treningi', 'treningów')} w tygodniu. Zablokowany: aktualizacje i awatar nie zmieniają ćwiczeń</small></span></div>`;
  else if (S.plan.lib && libOf(S.plan.lib)) { const L = libOf(S.plan.lib); h += `<button type="button" class="row press" data-act="lib" data-id="${L.id}"><span class="badge xs" style="--c:var(--acc)">${icon('target')}</span><span class="dt"><b>${esc(L.n)} · ${n} ${pl(n, 'trening', 'treningi', 'treningów')} w tygodniu</b><small>Gotowy plan według metody: ${esc(L.by)}</small></span>${icon('chev', 'chev')}</button>`; }
  else h += `<button type="button" class="row press" data-act="planwhy"><span class="badge xs" style="--c:var(--acc)">${icon('target')}</span><span class="dt"><b>${GOALN[a.goal]} · ${n} ${pl(n, 'trening', 'treningi', 'treningów')} w tygodniu</b><small>${{ gym: 'Siłownia', home: 'Dom', both: 'Siłownia i dom' }[a.place]}, do ${a.min} min, doświadczenie ${LVLN[a.lvl]}. Zobacz, dlaczego tak</small></span>${icon('chev', 'chev')}</button>`;
  if (S.planBase) h += `<button type="button" class="row press" data-act="libback"><span class="dt"><b>Wróć do mojego planu</b><small>${S.planBase.plan ? 'Plan z wywiadu' : 'Stały plan A, B, C, D'}, zapisany bez zmian</small></span>${icon('chev', 'chev')}</button>`;
  h += `<button type="button" class="row press" data-act="libopen"><span class="dt"><b>Gotowe plany</b><small>${LIBP.length} planów według znanych metod</small></span>${icon('chev', 'chev')}</button>`;
  h += `<button type="button" class="row press" data-act="redo"><span class="dt"><b>${a ? 'Powtórz wywiad' : 'Ułóż inny plan z wywiadu'}</b><small>${a ? 'Zmieniły się cele, zdrowie albo sprzęt' : 'Opcjonalnie. Stały plan zostanie w zapasie'}</small></span>${icon('chev', 'chev')}</button>`;
  if (a) h += `<button type="button" class="row press" data-act="strict"><span class="dt"><b>Użyj stałego planu A, B, C, D</b><small>Gotowy układ bez wywiadu</small></span>${icon('chev', 'chev')}</button>`;
  if (S.planPrev && (S.planPrev.plan || a)) h += `<button type="button" class="row press" data-act="planback"><span class="dt"><b>Przywróć poprzedni plan</b><small>${S.planPrev.plan ? (S.planPrev.plan.lib && libOf(S.planPrev.plan.lib) ? 'Gotowy: ' + libOf(S.planPrev.plan.lib).n : GOALN[S.planPrev.plan.ans.goal]) + ', ' + dshort(S.planPrev.plan.made) : 'Stały plan A, B, C, D'}</small></span>${icon('chev', 'chev')}</button>`;
  const K = [...homeKit()]; return h + `<button type="button" class="row press" data-act="kit"><span class="dt"><b>Sprzęt w domu</b><small>${K.length ? K.map((k) => KITN[k]).join(', ') : 'Bez sprzętu, ćwiczenia z ciężarem ciała'}</small></span>${icon('chev', 'chev')}</button></div>`;
}
RENDER.prof = function () {
  profOff(); let h = lt(S.prof.name ? 'Twój profil' : 'Dane i ustawienia', S.prof.name ? esc(S.prof.name) : 'Profil');
  if (S.prof.hold) h += holdHtml();
  h += avatarCardHtml() + `<h3 class="sec">Twój plan</h3>` + planCardHtml() + `<h3 class="sec">Konto</h3>` + accCardHtml();
  h += `<h3 class="sec">O Tobie</h3><div class="card"><label for="p-name">Imię lub nick</label><input class="inp" id="p-name" type="text" maxlength="24" autocomplete="given-name" value="${esc(S.prof.name || '')}" placeholder="Jak masz na imię?">` +
    `<div class="pgrid" style="margin-top:12px"><div><label for="p-h">Wzrost (cm)</label><input class="inp" id="p-h" type="text" inputmode="decimal" value="${esc(S.prof.h)}" placeholder="cm"></div><div><label for="p-a">Wiek</label><input class="inp" id="p-a" type="text" inputmode="numeric" value="${esc(S.prof.a || '')}" placeholder="lat"></div></div><label class="ol">Płeć</label><div class="seg">${[['m', 'Mężczyzna'], ['f', 'Kobieta']].map(([v, n]) => `<button type="button" class="${S.prof.sex === v ? 'on' : ''}" data-act="psex" data-v="${v}">${n}</button>`).join('')}</div>` + (isYouth() ? '' : `<div id="bmi-box">${bmiHtml()}</div>`) + '</div>';
  if (!S.plan) h += fitHtml();
  h += `<h3 class="sec">Godziny i start</h3><div class="list"><div class="row"><span class="dt"><b>Początek programu</b><small>Od tej daty liczę bloki po 8 tygodni</small></span><input type="date" data-act="start-d" value="${S.start}"></div>` +
    `<div class="row"><span class="dt"><b>Godzina siłowni</b></span><input type="time" data-act="time" data-k="tg" value="${esc(S.set.tg)}"></div><div class="row"><span class="dt"><b>Godzina treningu w domu</b></span><input type="time" data-act="time" data-k="th" value="${esc(S.set.th)}"></div><button type="button" class="row press" data-act="remind"><span class="badge xs" style="--c:var(--acc)">${icon('clock')}</span><span class="dt"><b>Przypomnienia</b><small>${PS && PS.ep ? 'Włączone, ' + (LEADS[PS.lead] || '').toLowerCase() + (num(PS.lead) ? ' wcześniej' : '') : PUSH_LIVE ? 'Powiadomienie lub kalendarz' : 'Treningi z alarmem w kalendarzu'}</small></span>${icon('chev', 'chev')}</button></div>`;
  h += `<h3 class="sec">Tryb treningu</h3><div class="list">` + tog('rir', 'Pytaj o zapas powtórzeń', 'Jedno stuknięcie po serii, dokładniejszy ciężar następnym razem') + tog('auto', 'Automatyczna przerwa', 'Odliczanie startuje po odhaczeniu serii') + tog('lead', 'Odliczanie 3, 2, 1', 'Przed seriami na czas, żeby zdążyć się ustawić') +
    tog('sound', 'Dźwięki', 'Sygnał końca przerwy i stopera') + tog('wake', 'Ekran zawsze włączony', 'Telefon nie wygasa w trakcie treningu') + '</div>';
  h += `<h3 class="sec">Wiedza i narzędzia</h3><div class="list"><button type="button" class="row press" data-act="plates"><span class="badge xs" style="--c:var(--back)">${icon('gym')}</span><span class="dt"><b>Kalkulator talerzy</b><small>Co założyć na każdą stronę gryfu</small></span>${icon('chev', 'chev')}</button><button type="button" class="row press" data-act="diet"><span class="badge xs" style="--c:var(--chest)">${icon('food')}</span><span class="dt"><b>Odżywianie i regeneracja</b><small>Kalorie i białko policzone dla Ciebie</small></span>${icon('chev', 'chev')}</button>` +
    `<button type="button" class="row press" data-act="rules"><span class="badge xs" style="--c:var(--abs)">${icon('spine')}</span><span class="dt"><b>Zasady planu</b><small>Progresja, rozgrzewka, rozciąganie, postawa</small></span>${icon('chev', 'chev')}</button></div>`;
  h += `<h3 class="sec">Dane</h3><div class="list"><button type="button" class="row press" data-act="export"><span class="badge xs" style="--c:var(--back)">${icon('download')}</span><span class="dt"><b>Zapisz kopię zapasową</b><small>Plik z całą historią, planem i awatarem</small></span></button>` +
    `<label class="row press" style="cursor:pointer"><span class="badge xs" style="--c:var(--arms)">${icon('upload')}</span><span class="dt"><b>Wczytaj kopię</b><small>Zastępuje dane w tym telefonie</small></span><input type="file" accept="application/json,.json" id="imp" class="sr"></label>` +
    `<button type="button" class="row press" data-act="csv"><span class="badge xs" style="--c:var(--legs)">${icon('sync')}</span><span class="dt"><b>Import i eksport CSV</b><small>Historia z Hevy i Strong, arkusz z wynikami</small></span>${icon('chev', 'chev')}</button>` +
    `<button type="button" class="row press" data-act="hist"><span class="badge xs" style="--c:var(--abs)">${icon('clock')}</span><span class="dt"><b>Wcześniejsze wersje</b><small>Automatyczne kopie z ostatnich dni</small></span>${icon('chev', 'chev')}</button>` +
    `<button type="button" class="row press" data-act="wipe"><span class="badge xs" style="--c:var(--bad)">${icon('trash')}</span><span class="dt"><b style="color:var(--bad)">Usuń dane z telefonu</b><small>Historia, waga i ustawienia</small></span></button></div>`;
  h += `<p class="foot">Plan treningowy ${esc(P.v)}${window.E3 && E3.MODE ? ' · postać ' + E3.MODE + (E3.MODE !== 'HD' && E3.ERR ? ' (' + esc(E3.ERR) + ')' : '') : ''}. Postać i kształty ciała: MakeHuman (CC0). Mapa mięśni: react-body-highlighter (MIT, © 2020 GV79). Plan opiera się na publicznych wytycznych treningowych, ale nie zatwierdzał go lekarz ani fizjoterapeuta. Ma charakter edukacyjny i nie zastępuje ich porady.</p>`;
  $('#v-prof').innerHTML = h;
  const box = $('#pf-av'); if (!box || !XS._av) return; PROFV = avViewer(box); const V0 = PROFV, d = avData();
  E3.AV.set(d).then((sol) => { if (PROFV !== V0 || !sol) return; $('#pf-avi').innerHTML = avInfo(sol, d); V0._kick(true); if (!avOn()) { avPrev = 'x'; } else avPrev = avSig(); }).catch(() => { if (PROFV === V0) { box.innerHTML = '<p class="foot">Awatar jest niedostępny na tym urządzeniu.</p>'; } });
};
function dietCalc() { // Mifflin-St Jeor, płeć i wiek z profilu, kierunek z celu
  const h = num(S.prof.h) || 174, w = latestBody('w') || 72, a = Math.round(num(S.prof.a)) || 19, f = S.prof.sex === 'f', bmi = w / (h / 100) ** 2, youth = a < 18;
  const g = S.plan ? S.plan.ans.goal : 'reko', n = Object.values(S.tpl).filter(isTrain).length, job = S.plan ? S.plan.ans.job : 'sit';
  const bmr = 10 * w + 6.25 * h - 5 * a + (f ? -161 : 5), act = S.plan ? { sit: 1.4, walk: 1.55, hard: 1.7 }[job] : 1.456, dir = youth || bmi < 18.5 ? (bmi < 18.5 ? 1.08 : 1) : { reko: 0.9, masa: 1.08, sila: 1.05, redukcja: 0.85, zdrowie: 1, kondycja: 1 }[g] || 1;
  const ref = bmi > 28 ? 25 * (h / 100) ** 2 + 0.25 * (w - 25 * (h / 100) ** 2) : w, r5 = (x) => Math.round(x / 10) * 10, lo = f ? 1300 : 1600;
  return { h, w, a, n, g, youth, thin: bmi < 18.5, dir, gym: r5(Math.max(lo, bmr * (act + 0.129) * dir)), rest: r5(Math.max(lo, bmr * act * dir)), p: Math.round(ref * (youth ? 1.6 : g === 'zdrowie' || g === 'kondycja' ? 1.6 : S.plan ? 1.9 : 2.08) / 5) * 5, f: Math.round(ref * (S.plan ? 1 : 0.97) / 5) * 5 };
}
function dietSheet() {
  let mode = 'gym';
  const draw = () => {
    const D = dietCalc(), kc = mode === 'gym' ? D.gym : D.rest;
    const M = [['Białko', D.p, 4, 'var(--chest)'], ['Tłuszcze', D.f, 9, 'var(--shoulder)'], ['Węglowodany', Math.max(0, Math.round((kc - D.p * 4 - D.f * 9) / 4 / 5) * 5), 4, 'var(--back)']];
    const tot = M.reduce((a, m) => a + m[1] * m[2], 0), R = 52, C = 2 * Math.PI * R;
    let off = 0;
    const arcs = M.map((m) => { const len = m[1] * m[2] / tot * C; const s = `<circle cx="66" cy="66" r="${R}" stroke="${m[3]}" stroke-dasharray="${(len - 2).toFixed(1)} ${(C - len + 2).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`; off += len; return s; }).join('');
    return `<div class="donut"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R}" stroke="var(--s3)"/>${arcs}</svg><div class="mac"><div style="font:800 26px var(--round)">${fmt(tot, 0)}<span style="font:600 13px var(--font);color:var(--t2);margin-left:4px">kcal</span></div>${M.map((m) => `<div><i style="background:${m[3]}"></i><span>${m[0]}</span><b>${m[1]} g</b></div>`).join('')}</div></div>`;
  };
  const D0 = dietCalc();
  const dt = D0.youth ? 'W Twoim wieku organizm rośnie, więc nie liczę deficytu. To szacunek zapotrzebowania' : D0.thin ? 'Masa ciała jest poniżej normy, więc liczę niewielką nadwyżkę' : { reko: 'Rekompozycja to niewielki deficyt, ok. 10% poniżej zapotrzebowania, i dużo białka', masa: 'Przy budowie mięśni wystarczy nadwyżka ok. 8%. Większa daje głównie tłuszcz', sila: 'Do siły wystarczy mała nadwyżka, ok. 5%', redukcja: 'Redukcja: ok. 15% poniżej zapotrzebowania i dużo białka, żeby nie tracić mięśni', zdrowie: 'Tyle, ile potrzebujesz do utrzymania masy ciała', kondycja: 'Tyle, ile potrzebujesz do utrzymania masy ciała' }[D0.g];
  let h = `<p class="lead">${dt}. Liczę z profilu: ${fmt(D0.h, 0)} cm, ${fmt(D0.w, 1)} kg, ${D0.a} ${pl(D0.a, 'rok', 'lata', 'lat')}, ${D0.n} ${pl(D0.n, 'trening', 'treningi', 'treningów')} w tygodniu (wzór Mifflina-St Jeora). To punkt startowy z błędem nawet 10%, koryguj według wagi.</p>`;
  h += `<div class="card"><div class="seg" id="dseg"><button type="button" class="on" data-d="gym">Dzień siłowni</button><button type="button" data-d="rest">Pozostałe dni</button></div><div id="donut" style="margin-top:14px">${draw()}</div></div>`;
  h += `<div class="tiles" style="margin-top:12px"><div class="tile"><span>Białko</span><b class="num">${D0.p}<small>g</small></b><i>3–4 posiłki po ${Math.round(D0.p / 4 / 5) * 5}–${Math.round(D0.p / 3 / 5) * 5} g</i></div><div class="tile"><span>Kroki</span><b class="num">8–10<small>tys.</small></b><i>dziennie</i></div><div class="tile"><span>Woda</span><b class="num">2,5–3<small>l</small></b><i>więcej w dni treningowe</i></div><div class="tile"><span>Sen</span><b class="num">7–9<small>h</small></b><i>najważniejsza regeneracja</i></div></div>`;
  const kor = D0.youth ? [['Masa ciała', 'Nie odchudzaj się na własną rękę. Jeśli waga Cię martwi, porozmawiaj z lekarzem lub dietetykiem.'], ['Brak energii na treningach', 'Dołóż posiłek przed treningiem i sprawdź sen.']] : D0.g === 'masa' || D0.g === 'sila' || D0.thin ? [['Waga stoi przez 2 tygodnie', 'Dodaj ok. 150 kcal.'], ['Waga rośnie ponad 0,5% masy ciała tygodniowo', 'Odejmij ok. 150 kcal, bo przybywa głównie tłuszczu.']] : D0.g === 'redukcja' ? [['Waga stoi przez 2–3 tygodnie', 'Odejmij ok. 150 kcal albo dodaj 2000 kroków dziennie.'], ['Waga spada ponad 1% masy ciała tygodniowo', 'Dodaj 150–200 kcal, żeby chronić mięśnie.'], ['Siła wyraźnie spada', 'Dodaj kalorie w dni treningowe.']] : D0.g === 'reko' ? [['Waga rośnie ponad 0,25 kg/tydz.', 'albo rośnie pas: odejmij ok. 150 kcal.'], ['Waga spada ponad 0,5 kg/tydz.', 'albo spada siła: dodaj 150–200 kcal.'], ['Waga stoi, pas maleje', 'Nic nie zmieniaj, to jest rekompozycja.'], ['Pas stoi przez 3 tygodnie', 'Odejmij 150 kcal i dodaj 2000 kroków dziennie.']] : [['Waga odchodzi od celu', 'Skoryguj o ok. 150 kcal i sprawdź po 2 tygodniach.']];
  h += `<h3 class="sec">Kiedy korygować</h3><div class="list">` + kor.map(([a, b]) => `<div class="row"><span class="dt"><b>${a}</b><small>${b}</small></span></div>`).join('') + '</div>';
  h += `<h3 class="sec">Regeneracja</h3><div class="list"><div class="row"><span class="dt"><b>Spokojny basen lub spacer</b><small>Spokojnie, najlepiej na plecach. Odciąża kręgosłup.</small></span></div><div class="row"><span class="dt"><b>${D0.youth ? 'Suplementy' : 'Kreatyna (opcjonalnie)'}</b><small>${D0.youth ? 'Nie są potrzebne. Zwykłe jedzenie wystarczy.' : 'Jednowodna 3–5 g dziennie, najlepiej przebadany suplement na siłę i masę. Przy chorobach nerek zapytaj lekarza.'}</small></span></div></div>`;
  h += `<p class="foot">Plan ma charakter edukacyjny i nie zastępuje porady lekarza ani dietetyka.</p>`;
  const sh = openSheet(h, { full: true, title: 'Odżywianie i regeneracja' });
  $('#dseg', sh).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.d; $$('#dseg button', sh).forEach((x) => x.classList.toggle('on', x === b)); $('#donut', sh).innerHTML = draw(); haptic(); });
}
function rulesSheet() {
  const R = [['Progresja', 'Gdy we wszystkich seriach zrobisz górną granicę powtórzeń, następnym razem dodaj ciężar (2,5 kg w dużych ćwiczeniach, 1 kg w małych). Aplikacja podpowiada to sama przy każdym ćwiczeniu.'],
    ['Zapas powtórzeń', 'Kończ serię, gdy zostają Ci 1–3 powtórzenia w zapasie (zależnie od fazy). Technika ważniejsza niż ciężar.'],
    ['Fazy co 8 tygodni', 'Adaptacja (2 tyg.), budowa objętości (3 tyg.), intensyfikacja (2 tyg.) i odciążenie (1 tydz.). Potem od razu rusza następny blok: Baza, Masa, Siła, Detal i znowu Baza, bez końca.'],
    ['Rozgrzewka', P.blocks.warm.why], ['Rozciąganie przed', P.blocks.pre.why], ['Serie wstępne', P.blocks.main.why], ['Rozciąganie po', P.blocks.post.why],
    ['Lordoza bez bólu', 'Pracujemy nad kontrolą miednicy: napięty brzuch i pośladki, żebra w dół, bez przeprostu w lędźwiach przy wyciskaniach nad głowę i martwych ciągach. Rozciągamy zginacze bioder i przód uda. Każde ćwiczenie ma osobną wskazówkę „Przy lordozie”.'],
    ['Ból to sygnał stop', 'Lekki dyskomfort mięśni jest normalny. Ostry lub promieniujący ból w kręgosłupie oznacza koniec ćwiczenia i konsultację z fizjoterapeutą.']];
  R.push(['Na czym opiera się plan', 'Stanowisko ACSM z 2026 r. (ok. 10 serii na partię w tygodniu dla masy, 2–3 serie z większym ciężarem dla siły, każda duża partia co najmniej 2 razy w tygodniu) i zalecenia WHO (ćwiczenia wzmacniające co najmniej 2 dni w tygodniu). Dobór ćwiczeń i kolejność to propozycja aplikacji. Planu nie zatwierdzał lekarz ani fizjoterapeuta.'],
    ['Omijanie mięśni', 'Sprawdzam mięśnie główne, pomocnicze i rozciągane oraz pracę chwytu i podporu. Jeśli ćwiczenie obciąża zaznaczony mięsień, zamieniam je na inne. Mięśnie pracują razem, więc lekkie napięcie przy ustawianiu sprzętu nadal jest możliwe.']);
  openSheet('<div class="list">' + R.map(([a, b]) => `<div class="row" style="align-items:flex-start;padding:14px"><span class="dt"><b>${esc(a)}</b><small style="font-size:14px;line-height:1.5;margin-top:3px">${esc(b)}</small></span></div>`).join('') + '</div>', { full: true, title: 'Zasady planu' });
}
async function exportData() {
  const name = 'plan-treningowy-' + TODAY + '.json', txt = JSON.stringify(S, null, 1);
  try {
    const file = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      S.bk = Date.now(); save(); toast('Kopia zapisana'); return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const blob = new Blob([txt], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  S.bk = Date.now(); save(); toast('Kopia zapisana');
}
function importData(file) {
  const r = new FileReader();
  r.onload = async () => {
    let o = null;
    try { o = migrate(JSON.parse(r.result)); } catch (e) { o = null; }
    if (!o) { toast('To nie jest kopia tej aplikacji', 'warn'); return; }
    const ok = await confirmDlg('Wczytać kopię?', `Kopia zawiera ${Object.keys(o.logs).length} wpisów w historii. Obecne dane w tym telefonie zostaną zastąpione.`, 'Wczytaj', true);
    if (!ok) return;
    S = o; if (Object.keys(o.logs).length) S.prof.onb = 1; applyPlan(); save(); if (S.prof.onb && WZ) closeWizard(); avPrev = ' '; avRefresh(); refreshAll(); toast('Kopia wczytana');
  };
  r.readAsText(file);
}

async function histSheet() { // powrót do stanu z któregoś z ostatnich dni; obecny stan też zostaje w kopii
  let K = []; try { K = (await IDB.snaps()).reverse(); } catch (e) { } const V = []; for (const k of K) { try { const o = await IDB.kv('readonly', (st) => st.get(k)); if (o) V.push([k, o]); } catch (e) { } }
  const sh = openSheet((V.length ? `<p class="lead">Aplikacja sama odkłada kopię każdego dnia, w którym jej używasz.</p><div class="list">` + V.map(([k, o], i) => `<button type="button" class="row press" data-i="${i}"><span class="dt"><b>${k === 'snap:przed' ? 'Przed importem lub przywróceniem' : dlong(k.slice(5))}</b><small>${o.n} ${pl(o.n, 'wpis', 'wpisy', 'wpisów')} w historii</small></span>${icon('chev', 'chev')}</button>`).join('') + '</div>' : `<div class="empty">Pierwsza kopia pojawi się jutro.</div>`), { title: 'Wcześniejsze wersje' });
  sh.addEventListener('click', async (e) => { const b = e.target.closest('[data-i]'); if (!b) return; if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); return; } const [k, v] = V[+b.dataset.i], o = migrate(JSON.parse(v.txt)); if (!o || !(await confirmDlg('Przywrócić tę wersję?', 'Obecny stan zostanie zapisany na tej liście, więc możesz do niego wrócić.', 'Przywróć'))) return;
    try { await IDB.kv('readwrite', (st) => st.put({ at: Date.now(), v: P.v, n: Object.keys(S.logs).length, txt: JSON.stringify(S) }, 'snap:przed')); } catch (er) { toast('Nie udało się zabezpieczyć obecnego stanu', 'warn'); return; }
    S = o; delete S.del; applyPlan(); save(); avPrev = ' '; avRefresh(); closeAll(); refreshAll(); toast('Przywrócono'); });
}
const seg3 = (k, o, def) => `<div class="seg" style="margin:8px 0 0">${Object.entries(o).map(([v, n]) => `<button type="button" class="${(S.prof[k] || def) === v ? 'on' : ''}" data-act="pset" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
function fitHtml() {
  return `<h3 class="sec">Dopasuj do siebie</h3><div class="card fit"><label>Cel</label>${seg3('goal', { masa: 'Masa', sila: 'Siła', redukcja: 'Redukcja' }, 'masa')}` +
    `<label>Doświadczenie</label>${seg3('lvl', { start: 'Początek', mid: 'Średnie', pro: 'Duże' }, 'mid')}<label>Limit czasu treningu</label>${seg3('max', { 0: 'Brak', 45: '45', 60: '60', 75: '75 min' }, '0')}` +
    `<label>Trening brzucha</label>${seg3('abs', { home: 'W domu, mata', gym: 'Na siłowni' }, 'home')}</div><p class="foot">Cel zmienia zakresy powtórzeń i przerwy, doświadczenie liczbę serii, a limit czasu skraca trening od najmniej ważnych ćwiczeń.</p>`;
}

// ===== wywiad startowy: dane, awatar, zdrowie, preferencje, plan =====
const PARQ = { heart: 'Choroba serca, udar, bardzo wysokie ciśnienie albo zalecenie ćwiczeń tylko pod kontrolą lekarza', chest: 'Ból w klatce piersiowej w spoczynku lub przy wysiłku', faint: 'Omdlenia lub utrata równowagi z powodu zawrotów głowy w ostatnim roku', surg: 'Operacja, złamanie albo poważny uraz w ostatnich 6 miesiącach', radi: 'Ból promieniujący do ręki lub nogi, drętwienie albo osłabienie kończyny', preg: 'Ciąża albo poród w ostatnich 6 miesiącach', med: 'Inna choroba lub leki spoza listy na dole, które mogą wpływać na bezpieczeństwo ćwiczeń' };
const DORD = [1, 2, 3, 4, 5, 6, 0];
let WZ = null; // {i, D, el, viewer, ent}
const WDEF = () => ({ goal: 'masa', lvl: 'start', days: [1, 3, 5], min: 60, place: 'gym', homeDays: [], kit: [], pain: [], pnow: [], posture: [], prio: [], less: [], hate: [], like: [], ban: [], pace: 'mid', sleep: 'mid', stress: 'mid', job: 'sit', swim: 0, press: 0, quiet: 0, flags: [], none: 0, doc: 0, adult: 0, tw: '', prioM: [], cond: [], ag: {}, pi: {}, test: {}, eqL: [], reps: 'mix', look: '', hz: 24, sportD: 0, brk: 0, prot: 'mid' });
const steps = () => ['you', 'meas', 'ava', 'goal', 'exp', 'health', 'pain', 'when', ...(WZ.D.place === 'gym' ? [] : ['kit']), 'focus', 'taste', 'life', ...(goalOK() && !WZ.D.flags.includes('preg') ? ['vis'] : []), ...(clashes().length ? ['chk'] : []), 'sum'];
const needDoc = () => WZ.D.flags.length || WZ.D.pnow.some((k) => num(WZ.D.pi[k]) >= 3);
// odpowiedzi, które się wykluczają: [opis, przycisk, naprawa]
function clashes() {
  const D = WZ.D, w = lastM('w'), t = num(D.tw), n = D.days.length, m = num(D.min), out = [], add = (a, b, f) => out.push([a, b, f]);
  if (goalOK() && t && w) { if (D.goal === 'masa' && t < w - 0.5) add(`Cel to budowa mięśni, a waga docelowa (${fmt(t, 1)} kg) jest niższa od obecnej.`, 'Zmień cel na redukcję', () => { D.goal = 'redukcja'; }); if (D.goal === 'redukcja' && t > w + 0.5) add(`Cel to redukcja, a waga docelowa (${fmt(t, 1)} kg) jest wyższa od obecnej.`, 'Zmień cel na budowę mięśni', () => { D.goal = 'masa'; }); }
  if (goalOK() && D.goal === 'masa' && !t && bfOf(avData()) > (S.prof.sex === 'f' ? 36 : 27)) add('Przy obecnej ilości tkanki tłuszczowej więcej da najpierw redukcja z treningiem siłowym. Mięśnie na początku i tak rosną.', 'Zacznij od redukcji', () => { D.goal = 'redukcja'; });
  if (D.lvl === 'start' && n >= 5) add(`Zaczynasz i chcesz trenować ${n} razy w tygodniu. Na start 3 treningi dają podobny efekt i dużo mniejsze ryzyko przeciążenia.`, 'Zostaw 3 dni', () => { const d = D.days.map(Number).sort((a, b) => (a + 6) % 7 - (b + 6) % 7), k = [0, Math.floor((n - 1) / 2), n - 1].map((i) => d[i]); D.days = k; D.homeDays = D.homeDays.filter((x) => k.includes(x)); });
  if (n >= 4 && (D.sleep === 'low') && D.stress === 'high') add('Śpisz poniżej 6 godzin i masz dużo stresu, a planujesz dużo treningów. Ciało może nie nadążyć z regeneracją.', 'Skróć do 45 minut', () => { D.min = 45; });
  if (n === 1 && ['masa', 'sila'].includes(D.goal)) add('Jeden trening w tygodniu słabo buduje mięśnie i siłę. Drugi dzień daje największą różnicę ze wszystkich zmian.', 'Dodaj drugi dzień', () => { D.days = [D.days[0], (num(D.days[0]) + 3) % 7]; });
  if (m <= 30 && n <= 2 && D.goal === 'masa') add('Dwa krótkie treningi to za mało czasu na pełną objętość dla masy.', 'Wydłuż do 45 minut', () => { D.min = 45; });
  if (D.reps === 'heavy' && (D.lvl === 'start' || isYouth())) add('Małe liczby powtórzeń z dużym ciężarem zostawiam na później. Najpierw technika.', 'Rozumiem, zakres mieszany', () => { D.reps = 'mix'; });
  return out;
}
const wq = (t, s) => `<h2 class="wt">${t}</h2>${s ? `<p class="lead">${s}</p>` : ''}`;
const cg = (n, w) => (n > 1 && n <= 7 && w ? ' g' + n : ' fl'); // krótkie opcje w równych kolumnach
const short = (o) => { const N = Object.keys(o).length, m = Math.max(...Object.values(o).map((x) => String(x).length)); return m * N <= 30 && m <= 32 / N; };
const w1 = (k, o, cls) => `<div class="chips${cg(Object.keys(o).length, short(o))} ${cls || ''}">${Object.entries(o).map(([v, n]) => `<button type="button" class="chip big${String(WZ.D[k]) === v ? ' on' : ''}" data-w1="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
const wm = (k, o, dis) => `<div class="chips${k === 'days' ? ' g7' : ''}">${Object.entries(o).map(([v, n]) => `<button type="button" class="chip big${WZ.D[k].map(String).includes(v.trim()) ? ' on' : ''}" data-wm="${k}" data-v="${v}"${dis && dis.includes(v) ? ' disabled' : ''}>${n}</button>`).join('')}</div>`;
const wcard = (k, o) => Object.entries(o).map(([v, [n, s]]) => `<button type="button" class="opt${String(WZ.D[k]) === v ? ' on' : ''}" data-w1="${k}" data-v="${v}"><span class="dt"><b>${n}</b><small>${s}</small></span><span class="rad"></span></button>`).join('');
const wl = (t, s) => `<label class="ol wl">${t}${s ? `<small>${s}</small>` : ''}</label>`;
const wck = (k, v, n) => `<button type="button" class="opt chk${(k === 'flags' ? WZ.D.flags.includes(v) : WZ.D[k]) ? ' on' : ''}" data-wc="${k}" data-v="${v || ''}"><span class="rad"></span><span class="dt"><b>${n}</b></span></button>`;
const WSTEP = {
  you: () => wq('Poznajmy się', 'Z tych odpowiedzi powstanie Twój awatar i plan.') + wl('Imię lub nick') + `<input class="inp" data-wp="name" type="text" maxlength="24" autocomplete="given-name" value="${esc(S.prof.name || '')}" placeholder="Jak masz na imię?">` + wl('Płeć', 'do budowy ciała i wzorów') +
    `<div class="chips g2">${[['m', 'Mężczyzna'], ['f', 'Kobieta']].map(([v, n]) => `<button type="button" class="chip big${S.prof.sex === v ? ' on' : ''}" data-wsex="${v}">${n}</button>`).join('')}</div>` +
    `<div class="pgrid"><div>${wl('Wiek')}<input class="inp" data-wp="a" type="text" inputmode="numeric" value="${esc(S.prof.a || '')}" placeholder="lat"></div><div>${wl('Wzrost')}<input class="inp" data-wp="h" type="text" inputmode="decimal" value="${esc(S.prof.h || '')}" placeholder="cm"></div><div>${wl('Masa')}<input class="inp" data-wb="w" type="text" inputmode="decimal" value="${lastM('w') ? esc(fmt(lastM('w'))) : ''}" placeholder="kg"></div></div><div id="w-adult">${isYouth() ? wck('adult', '', 'Rodzic lub opiekun wie, że zaczynam trenować') : ''}</div>` + (WZ.redo ? '' : `<div class="walt"><button type="button" data-ws="code">Mam kod planu</button><label>Wczytaj kopię z pliku<input type="file" accept="application/json,.json" id="imp" class="sr"></label></div>` + (ACC ? `<p class="wacc">${esc(ACC.email || '')} · <button type="button" data-ws="out">Wyloguj</button></p>` : '')),
  meas: () => wq('Obwody ciała', 'Opcjonalne, ale to one sprawiają, że awatar naprawdę Cię przypomina. Najwięcej dają pas i szyja. Możesz dodać je później.') + Object.entries(MF).map(([k, m]) => `<div class="mf"><label>${m[0]}<small>${m[1]}</small></label><div class="inrow"><input class="inp" data-wb="${k}" type="text" inputmode="decimal" value="${lastM(k) ? esc(fmt(lastM(k))) : ''}" placeholder="–"><span>cm</span></div></div>`).join(''),
  ava: () => wq('Twój awatar', 'Powstał z Twoich danych. Dopasuj wygląd. Ta postać będzie pokazywać wszystkie ćwiczenia.') + '<div id="w-av"></div>',
  goal: () => wq('Co jest najważniejsze?') + wcard('goal', { masa: ['Budowa mięśni', 'Więcej masy mięśniowej i lepsza sylwetka'], redukcja: ['Redukcja', 'Mniej tkanki tłuszczowej, zachowane mięśnie'], sila: ['Siła', 'Większe ciężary w głównych bojach'], zdrowie: ['Zdrowie i sprawność', 'Plecy, stawy, postawa, energia na co dzień'], kondycja: ['Kondycja', 'Wydolność i siła w jednym'] }).replace('data-v="redukcja"', isYouth() || lastM('w') / (num(S.prof.h) / 100) ** 2 < 18.5 ? 'data-v="redukcja" disabled' : 'data-v="redukcja"'),
  exp: () => wq('Twoje doświadczenie', 'Im dokładniej, tym lepiej dobiorę trudność ćwiczeń.') + wcard('lvl', { start: ['Zaczynam', 'Do ok. 6 miesięcy regularnych treningów'], mid: ['Średnie', 'Znam technikę głównych ćwiczeń, ok. 6 miesięcy do 2–3 lat'], pro: ['Duże', 'Ponad 2–3 lata regularnie, pewna technika z dużym ciężarem'] }) + wl('Przerwa w treningach', 'ostatnio bez siłowni') + w1('brk', { 0: 'Brak', 4: 'Do 2 mies.', 12: 'Dłuższa' }) + wl('Inny sport w tygodniu', 'np. piłka, bieganie, rower') + w1('sportD', { 0: 'Nie', 2: '1–2 razy', 4: '3+ razy' }) + wl('Krótki test ruchu', 'opcjonalnie, sprawdź spokojnie i przerwij, jeśli boli') + Object.entries(TESTQ).map(([k, [n, q]]) => tst(k, n, q)).join('') + tst('pus', 'Pompki', 'Zrobisz 5 pompek na podłodze, w pełnym zakresie?') + tst('pul', 'Podciąganie', 'Podciągniesz się 3 razy bez pomocy?'),
  health: () => wq('Zdrowie', 'Zaznacz wszystko, co Cię dotyczy. To zwykłe pytania przed rozpoczęciem ćwiczeń. Odpowiedzi służą tylko do ułożenia planu.') + Object.entries(PARQ).filter(([k]) => k !== 'preg' || S.prof.sex === 'f').map(([k, n]) => wck('flags', k, n)).join('') + wck('none', '', '<span style="color:var(--ok)">Nic z powyższych</span>') + `<div id="w-doc">${docHtml()}</div>` + wl('Dopasuj plan do', 'choroby stabilne i pod kontrolą lekarza, jeśli dotyczą') + wm('cond', COND) + (WZ.D.cond.includes('htn') ? wck('flags', 'bp', 'Mimo leczenia ciśnienie bywa 160/90 lub wyższe') : ''),
  pain: () => wq('Wrażliwe miejsca', 'Ćwiczenia, które mocno je obciążają, znikną z planu, zamienników i rozgrzewki.') + wl('Boli mnie teraz', 'kilka ostatnich dni') + wm('pnow', PAIN) + wl('Wraca co jakiś czas albo po starym urazie') + wm('pain', PAIN) + painMore() + wl('Postawa', 'jeśli rozpoznał ją specjalista albo wyraźnie ją widzisz') + wm('posture', { lord: 'Pogłębiona lordoza lędźwiowa', kyph: 'Zaokrąglone plecy, wysunięte barki' }) + `<div class="note err" style="margin-top:16px">${icon('warn')}<div><b>Kiedy do specjalisty</b>Silny, narastający lub nocny ból, obrzęk, drętwienie albo ból promieniujący pokaż lekarzowi lub fizjoterapeucie przed treningiem.</div></div>`,
  when: () => wq('Kiedy i gdzie') + wl('Dni treningowe', 'najlepiej z przerwami, od 2 do 5 na początek') + wm('days', Object.fromEntries(DORD.map((d) => [' ' + d, DN[d]]))).replace(/data-v=" (\d)"/g, 'data-v="$1"') + wl('Czas jednego treningu', 'razem z rozgrzewką i rozciąganiem') + w1('min', { 30: '30 min', 45: '45 min', 60: '60 min', 75: '75 min', 90: '90 min' }) + wl('Miejsce') + w1('place', { gym: 'Siłownia', home: 'Dom', both: 'Jedno i drugie' }) + `<div id="w-hd">${hdHtml()}</div>` + wl('Basen', 'spokojne pływanie w dni wolne') + w1('swim', { 0: 'Nie', 1: '1 × tydz.', 2: '2 × tydz.' }),
  kit: () => wq('Sprzęt w domu', 'Zaznacz to, co masz. Bez sprzętu też się da: zostaną ćwiczenia z ciężarem ciała.') + wm('kit', KITN) + wl('Czy skoki i tupanie odpadają?', 'np. sąsiedzi pod Tobą') + w1('quiet', { 0: 'Mogę skakać', 1: 'Bez skoków' }),
  focus: () => wq('Na czym Ci zależy') + wl('Chcę mocniej rozwinąć', 'do 3 mięśni, stuknij na sylwetce lub liście') + musMap() + wm('prioM', Object.fromEntries(MM.map((m) => [m, cap1(MMN[m])]))) + wl('Może być mniej', 'zostanie minimum dla równowagi') + wm('less', PRNU(), uniq(WZ.D.prioM.map((m) => MGR[m]))),
  taste: () => wq('Twój styl treningu', 'Plan, który lubisz, łatwiej utrzymać.') + tasteCards() + wl('Unikaj', 'dobiorę coś innego') + wm('hate', HATE) + wl('Tempo treningu') + wcard('pace', { slow: ['Spokojne', 'Dłuższe przerwy, bez superserii'], mid: ['Normalne', 'Standardowe przerwy'], fast: ['Szybkie', 'Krótsze przerwy i ćwiczenia łączone w pary'] }) + wl('Najchętniej ćwiczę', 'opcjonalnie') + wm('eqL', { bb: 'Sztanga', db: 'Hantle', mach: 'Maszyny', cab: 'Wyciągi', kb: 'Kettlebell', bw: 'Ciężar ciała' }) + (isYouth() ? '' : wl('Powtórzenia') + w1('reps', { heavy: 'Ciężko, mało', mix: 'Mieszane', light: 'Lżej, dużo' })),
  life: () => wq('Regeneracja', 'Od niej zależy, ile serii Ci się opłaca.') + wl('Sen') + w1('sleep', { low: 'Poniżej 6 h', mid: '6–7 h', good: 'Powyżej 7 h' }) + wl('Stres') + w1('stress', { low: 'Mały', mid: 'Średni', high: 'Duży' }) + wl('Praca lub szkoła') + w1('job', { sit: 'Siedząca', walk: 'Dużo chodzę', hard: 'Fizyczna' }) + wl('Białko w diecie', 'mięso, ryby, nabiał, jaja, strączki') + w1('prot', { low: 'Rzadko', mid: 'Codziennie', good: 'Dużo' }),
  vis: () => wq('Zobacz swój cel', 'Wybierz kierunek, a model pokaże przewidywaną sylwetkę. Przesuń suwak czasu.') + visHtml(),
  chk: () => wq('Sprawdźmy to razem', 'Te odpowiedzi nie do końca do siebie pasują. Możesz poprawić jednym stuknięciem albo zostawić po swojemu.') + clashes().map(([t, b], i) => `<div class="note why">${icon('info')}<div>${esc(t)}<button type="button" class="btn sec2 sm2" data-wfix="${i}" style="margin-top:10px;width:100%">${b}</button></div></div>`).join(''),
  sum: () => sumHtml()
};
const PRNU = () => Object.fromEntries(Object.entries(PRN).map(([k, n]) => [k, n[0].toUpperCase() + n.slice(1)]));
const cap1 = (t) => t[0].toUpperCase() + t.slice(1);
const tst = (k, n, q) => `<div class="tst"><div><b>${n}</b><small>${q}</small></div><div class="chips">${[[1, 'Tak'], [0, 'Nie']].map(([v, t]) => `<button type="button" class="chip big${WZ.D.test[k] === v ? ' on' : ''}" data-wt="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
function painMore() { // siła bólu i ruchy, które go nasilają
  const D = WZ.D, L = uniq(D.pnow.concat(D.pain)); return L.map((k) => { const A = AGG[k] || {}, on = D.ag[k] || []; return `<div class="card pmore"><b>${esc(PAIN[k])}</b>` + (D.pnow.includes(k) ? `<small>Jak mocno teraz?</small><div class="chips g3">${[[1, 'Lekko'], [2, 'Średnio'], [3, 'Mocno']].map(([v, n]) => `<button type="button" class="chip big${num(D.pi[k]) === v ? ' on' : ''}" data-wpi="${k}" data-v="${v}">${n}</button>`).join('')}</div>` : '') + (Object.keys(A).length ? `<small>Co to nasila?</small><div class="chips">${Object.entries(A).map(([g, x]) => `<button type="button" class="chip big${on.includes(g) ? ' on' : ''}" data-wag="${k}" data-v="${g}">${x[0]}</button>`).join('')}</div>` : '') + '</div>'; }).join('') + (D.pnow.some((k) => num(D.pi[k]) >= 3) ? docHtml() : '');
}
function musMap() { const sel = WZ.D.prioM, v = (side, h) => `<svg viewBox="0 0 500 ${h}" aria-hidden="true"><path class="bs" d="${P.map.base[side]}"/>${Object.keys(P.map[side]).map((m) => `<path class="mu${sel.includes(m) ? ' p' : ''}${MM.includes(m) ? ' tap' : ''}" data-mm="${m}" d="${P.map[side][m]}"/>`).join('')}</svg>`; return `<div class="mmap mpick" style="--c:var(--acc)"><figure>${v('front', 1000)}</figure><figure>${v('back', 1110)}</figure></div>`; }
function tasteCards() { // po jednym ćwiczeniu na wzorzec ruchu, dobrane do odpowiedzi
  const D = WZ.D, a = normAns(wizAns()), home = D.place === 'home', kit = home ? new Set(a.kit) : GYMKIT; if (!WZ.tc) { WZ.tc = []; for (const r of ['squat', 'hpress', 'hpull', 'hinge', 'vpull', 'cflex']) { const L = rolePool(r, Object.assign({}, a, { like: [], ban: [] }), kit, home), x = L[0]; if (x && !WZ.tc.includes(x[1])) WZ.tc.push(x[1]); } }
  return wl('Co myślisz o tych ćwiczeniach?', 'opcjonalnie') + '<div class="list">' + WZ.tc.map((id) => `<div class="row tcard">${thumbHtml(id)}<span class="dt"><b>${esc(P.ex[id].n)}</b><span class="seg tseg">${[['like', 'Lubię'], ['', 'Obojętne'], ['ban', 'Nie chcę']].map(([v, n]) => `<button type="button" data-wx="${id}" data-v="${v}" class="${(D.like.includes(id) ? 'like' : D.ban.includes(id) ? 'ban' : '') === v ? 'on' : ''}">${n}</button>`).join('')}</span></span></div>`).join('') + '</div>';
}
function visHtml() { const D = WZ.D, q = goalQ(wizAns()), [lo, hi] = kgRange(q.h), hz = num(D.hz) || 24, a = Math.max(lo, Math.round(q.w * 0.7)), b = Math.min(hi, Math.round(q.w * 1.3)), L = isThin() ? ['big'] : Object.keys(LOOKS); return `<div class="chips lk">${L.map((k) => `<button type="button" class="chip big${D.look === k ? ' on' : ''}" data-wlook="${k}"><b>${LOOKS[k][0]}</b><small>${LOOKS[k][1]}</small></button>`).join('')}</div>` + `<label class="sld"><span>Waga docelowa <b class="num" id="w-twv">${num(D.tw) ? fmt(num(D.tw), 0) + ' kg' : 'brak'}</b></span><input type="range" id="w-tw" min="${Math.min(a, isThin() ? Math.ceil(q.w) : a)}" max="${Math.max(b, a + 1)}" step="1" value="${num(D.tw) || Math.round(q.w)}"></label><div class="chips g3" style="margin:4px 0 12px">${Object.entries(HZN).map(([v, n]) => `<button type="button" class="chip big${+v === hz ? ' on' : ''}" data-whz="${v}">${n}</button>`).join('')}</div><div id="w-gv">${goalViewHtml(hz)}</div>`; }
const isThin = () => lastM('w') / (num(S.prof.h) / 100) ** 2 < 18.5;
const docHtml = () => (needDoc() ? `<div class="note err" style="margin-top:12px">${icon('warn')}<div><b>Najpierw lekarz</b>Przy takiej odpowiedzi trening siłowy powinien najpierw zaakceptować lekarz. Ułożę plan, ale do tego czasu zostaną tylko dni ze spokojną mobilnością.</div></div>` + wck('doc', '', 'Mam już zgodę lekarza na trening siłowy') : '');
const hdHtml = () => (WZ.D.place === 'both' ? wl('Które dni w domu?') + `<div class="chips">${DORD.filter((d) => WZ.D.days.includes(d)).map((d) => `<button type="button" class="chip big${WZ.D.homeDays.includes(d) ? ' on' : ''}" data-wm="homeDays" data-v="${d}">${DN[d]}</button>`).join('')}</div>` : '');
function wizAns() { const D = WZ.D; return { sex: S.prof.sex, age: ageOf(), h: num(S.prof.h), w: lastM('w'), goal: D.goal === 'redukcja' && (isYouth() || lastM('w') / (num(S.prof.h) / 100) ** 2 < 18.5) ? 'zdrowie' : D.goal, lvl: D.lvl, days: D.days.map(Number), min: num(D.min), place: D.place, homeDays: D.homeDays.map(Number), kit: D.kit, pain: D.pain, pnow: D.pnow, posture: D.posture, prio: D.prio, less: D.less, like: D.like, ban: D.ban, hate: D.hate, pace: D.pace, sleep: D.sleep, stress: D.stress, job: D.job, swim: num(D.swim), press: D.cond.includes('htn') ? 1 : 0, prioM: D.prioM, cond: D.cond, ag: D.ag, pi: D.pi, test: D.test, eqL: D.eqL, reps: D.reps, look: D.look, hz: num(D.hz), sportD: num(D.sportD), brk: num(D.brk), prot: D.prot, tw: num(D.tw), quiet: num(D.quiet), seed: WZ.D.seed || 1 }; }
function sumHtml() {
  const p = (WZ.plan = makePlan(wizAns())), hold = needDoc() && !WZ.D.doc;
  let h = wq(S.prof.name ? `${esc(S.prof.name)}, to Twój plan` : 'Twój plan', `${p.ans.days.length} ${pl(p.ans.days.length, 'trening', 'treningi', 'treningów')} w tygodniu. Stuknij trening, żeby zobaczyć ćwiczenia.`);
  if (hold) h += `<div class="note err">${icon('warn')}<div><b>Plan czeka na zgodę lekarza</b>Do tego czasu w dni treningowe będzie spokojna mobilność.</div></div>`;
  h += '<div class="list" style="margin-top:12px">' + DORD.map((d) => { const s = p.tpl[d], x = p.ses[s]; if (!x) return `<div class="row"><span class="wdn">${DN[d]}</span><span class="dt"><b style="color:var(--t2)">${esc(TT[s])}</b></span></div>`;
    const ids = x.main.flat().map((sl) => p.slots[sl].o[0]);
    return `<details class="wses"><summary class="row"><span class="wdn">${DN[d]}</span><div class="badge xs" style="--c:var(--${x.tone})">${s}</div><span class="dt"><b>${esc(x.title)}</b><small>${ids.length} ${pl(ids.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ${x.kind === 'home' ? 'dom' : 'siłownia'}</small></span>${icon('chevD', 'chev')}</summary><ul>${ids.map((o) => `<li><b>${esc(P.ex[o[0]].n)}</b><span>${o[1]} × ${esc(rxLabel(o[2], P.ex[o[0]]))}</span></li>`).join('')}</ul></details>`; }).join('') + '</div>';
  if (p.miss.length) h += `<div class="note why">${icon('info')}<div><b>Mniej możliwości w domu</b>Przy zaznaczonym sprzęcie i wrażliwych miejscach niektóre partie mają mniej dopasowane ćwiczenia, więc trening jest krótszy lub korzysta z pokrewnych ruchów.${WZ.D.kit.includes('band') || WZ.D.kit.includes('db') ? '' : ' Gumy oporowe albo hantle dadzą dużo więcej możliwości.'}</div></div>`;
  h += auditHtml(p) + `<h3 class="sec">Dlaczego tak</h3>` + whyHtml(p) + `<button type="button" class="btn ghost" data-ws="reseed">${icon('swap')}Pokaż inny dobór ćwiczeń</button>` +
    `<p class="foot">Każde ćwiczenie ma dokładnie 6 zamienników, a każdy trening wersję na siłownię i do domu. Plan układa algorytm według publicznych wytycznych (m.in. ACSM i WHO). Nie zatwierdzał go fizjoterapeuta i nie zastępuje on badania.</p>`;
  return h;
}
const whyHtml = (p) => '<div class="list">' + p.why.map(([a, b]) => `<div class="row" style="align-items:flex-start"><span class="dt"><b>${esc(a)}</b><small style="line-height:1.5">${esc(b)}</small></span></div>`).join('') + '</div>';
// wynik kontroli i objętość na mięsień: te same liczby, na których pracuje algorytm
const FAILN = [[/dość pracy/, 'Mniej serii, niż byłoby najlepiej'], [/2 razy/, 'Partie ćwiczone raz w tygodniu'], [/mieści się/, 'Trening może się przedłużyć'], [/przeciążony/, 'Dużo pracy na jedną partię'], [/jednym treningu/, 'Dużo serii naraz'], [/regenerację/, 'Mało przerwy między dniami'], [/Równowaga/, 'Więcej pchania niż ciągnięcia'], [/Priorytety/, 'Priorytet dostaje mniej, niż chcesz']];
function auditHtml(p) {
  if (!p.audit) return ''; const ok = p.audit.filter((x) => x.ok), no = p.audit.filter((x) => !x.ok), W = p.W, mx = Math.max(...MM.map((m) => Math.max(p.mv[m], W[m])));
  let h = `<h3 class="sec">Kontrola planu</h3><div class="list"><details class="wses"><summary class="row"><span class="badge xs" style="--c:var(--ok)">${icon('check')}</span><span class="dt"><b>${ok.length} z ${p.audit.length} zasad spełnionych</b><small>Liczone od nowa na gotowym planie</small></span>${icon('chevD', 'chev')}</summary><ul class="aud">${ok.map((x) => `<li>${icon('check')}<b>${esc(x.n)}</b></li>`).join('')}</ul></details>` + no.map((x) => `<div class="row"><span class="badge xs" style="--c:var(--warn)">${icon('info')}</span><span class="dt"><b>${esc(FAILN.find(([r]) => r.test(x.n))?.[1] || x.n)}</b><small>${esc(x.d ? cap1(x.d) + '.' : '')}</small></span></div>`).join('');
  h += `<details class="wses"><summary class="row"><span class="badge xs" style="--c:var(--acc)">${icon('chart')}</span><span class="dt"><b>Serie na mięsień w tygodniu</b><small>Praca pośrednia liczy się za pół</small></span>${icon('chevD', 'chev')}</summary><div class="bars mvb">${MM.map((m) => `<div class="br" style="--c:var(--${{ chest: 'chest', shoulder: 'shoulder', back: 'back', arms: 'arms', abs: 'abs', legs: 'legs', glutes: 'legs' }[MGR[m]]})"><span>${cap1(MMN[m])}</span><i><b style="width:${(p.mv[m] / mx * 100).toFixed(1)}%"></b><u style="left:${(W[m] / mx * 100).toFixed(1)}%"></u></i><em>${fmt(p.mv[m], 1)}</em></div>`).join('')}<p class="foot">Kreska to cel dla Twoich odpowiedzi.</p></div></details></div>`;
  if (p.fit < 0.75) h += `<div class="note why">${icon('clock')}<div><b>Czas ogranicza efekt</b>W ${p.ans.days.length} × ${p.ans.min} min mieści się ok. ${Math.round(p.fit * 100)}% pełnej objętości dla Twojego celu. To nadal działa, ale dodatkowy dzień lub 15 minut dałyby więcej.</div></div>`;
  if (p.lim && p.lim.length) h += `<div class="note why">${icon('info')}<div><b>Mniej pracy przez ograniczenia</b>${cap1(p.lim.map((m) => MMN[m]).join(', '))}: przy zaznaczonym bólu, zdrowiu lub sprzęcie nie ma dość bezpiecznych ćwiczeń, więc ich nie wciskam.</div></div>`;
  return h;
}
function openWizard(o) {
  if (WZ) return; o = o || {}; closeAll(); const D = Object.assign(WDEF(), S.plan ? S.plan.ans : {}, S.wiz || {}); for (const k in WDEF()) if (Array.isArray(WDEF()[k]) && !Array.isArray(D[k])) D[k] = [];
  for (const k of ['ag', 'pi', 'test']) D[k] = Object.assign({}, D[k] || {}); D.cond = D.cond.slice(); if (num(D.press) && !D.cond.includes('htn')) D.cond.push('htn'); if (!D.prioM.length && D.prio.length) D.prioM = D.prio.flatMap((p) => MM.filter((m) => MGR[m] === p)).slice(0, 3); if (S.prof.tw) D.tw = S.prof.tw; D.none = D.none || 0; const el = document.createElement('div'); el.id = 'wiz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Wywiad');
  el.innerHTML = `<div class="wh"><button type="button" class="icb press" data-wn="-1" aria-label="Wstecz">${icon('chevL')}</button><div class="wp"><i></i></div><span class="wn num"></span><button type="button" class="icb press" data-wn="x" aria-label="Zamknij">${icon('x')}</button></div><div class="wb"></div><div class="wf"><button type="button" class="btn pri" data-wn="1"></button></div>`;
  document.body.appendChild(el); document.documentElement.classList.add('wzon'); WZ = { i: 0, D, el, redo: !!o.redo }; if (!o.redo && D.at) WZ.i = Math.max(0, steps().indexOf(D.at));
  el.addEventListener('click', wizClick); el.addEventListener('input', wizInput); wizDraw(); if (o.now) { el.style.transition = 'none'; el.classList.add('on'); } else requestAnimationFrame(() => el.classList.add('on'));
}
function closeWizard() { if (!WZ) return; const { el, ent } = WZ; if (ent && ent.viewer) ent.viewer.destroy(); WZ = null; document.documentElement.classList.remove('wzon'); el.classList.remove('on'); setTimeout(() => el.remove(), 320); avPrev = ''; avRefresh(); reviveViewer(); }
function wizDraw(keep) {
  const L = steps(), k = L[WZ.i], b = $('.wb', WZ.el), y = b.scrollTop; if (WZ.ent && WZ.ent.viewer) { WZ.ent.viewer.destroy(); WZ.ent = null; }
  b.innerHTML = `<div class="wi${keep ? '' : ' in'}">${WSTEP[k]()}</div>`; tidy(b); b.scrollTop = keep ? y : 0; $('.wp i', WZ.el).style.width = ((WZ.i + 1) / L.length * 100).toFixed(1) + '%';
  $('[data-wn="1"]', WZ.el).textContent = k === 'sum' ? (WZ.redo ? 'Zastąp mój plan' : 'Akceptuję plan') : k === 'meas' && !Object.keys(MF).some((m) => lastM(m)) ? 'Pomiń na razie' : 'Dalej';
  $('[data-wn="-1"]', WZ.el).classList.toggle('hide', !WZ.i); $('[data-wn="x"]', WZ.el).classList.toggle('hide', !WZ.redo); $('.wn', WZ.el).textContent = WZ.i + 1 + '/' + L.length;
  if (k === 'ava') { WZ.ent = {}; avCreator($('#w-av', WZ.el), WZ.ent, { meas: false }); }
  if (k === 'taste') hydrateThumbs(b); if (k === 'vis') { WZ.ent = {}; WZ.gu = goalMount($('#w-gv', WZ.el), WZ.ent, () => ({ q: goalQ(wizAns()), hz: num(WZ.D.hz) || 24 })); }
}
function wizCheck(k) { // braki w kroku; zwraca treść błędu
  const D = WZ.D, a = ageOf(), h = num(S.prof.h), w = lastM('w');
  if (k === 'you') { if (!S.prof.sex) return 'Wybierz płeć'; if (!a || a > 95) return 'Wpisz wiek'; if (a < 13) return 'Aplikacja jest dla osób od 13 lat'; if (h < 120 || h > 230) return 'Wpisz wzrost w cm, np. 178'; if (w < 25 || w > 300) return 'Wpisz masę ciała w kg, np. 76,5'; if (a < 18 && !D.adult) return 'Potrzebna jest wiedza rodzica lub opiekuna'; }
  if (k === 'meas') for (const m in MF) { const v = lastM(m); if (v && (v < MF[m][2] || v > MF[m][3])) return `${MF[m][0]}: wpisz wartość od ${MF[m][2]} do ${MF[m][3]} cm`; }
  if (k === 'vis' && D.tw && !isYouth()) { const t = num(D.tw), b = t / (h / 100) ** 2; if (b < 18.5 && t <= w || b > 40 && t >= w) return `Waga docelowa poza bezpiecznym zakresem. Dla ${fmt(h, 0)} cm to co najmniej ${fmt(18.5 * (h / 100) ** 2, 0)} kg`; }
  if (k === 'pain' && D.pnow.some((x) => !num(D.pi[x]))) return 'Zaznacz, jak mocno boli';
  if (k === 'health' && !D.flags.length && !D.none) return 'Zaznacz odpowiedź albo „Nic z powyższych”';
  if (k === 'when') { if (!D.days.length) return 'Wybierz co najmniej jeden dzień'; if (D.days.length > 6) return 'Zostaw co najmniej jeden dzień wolny'; if (D.place === 'both' && !D.homeDays.filter((d) => D.days.includes(d)).length) return 'Wybierz dni treningu w domu'; }
  return '';
}
const wizKeep = () => { S.wiz = WZ.D; save(); };
function wizClick(e) {
  const mp = e.target.closest('[data-mm]'); if (mp && WZ && MM.includes(mp.dataset.mm)) { const q = $(`[data-wm="prioM"][data-v="${mp.dataset.mm}"]`, WZ.el); if (q) q.click(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled || !WZ) return; const d = b.dataset, D = WZ.D;
  if (d.wn) { if (d.wn === 'x') { closeWizard(); refreshAll(); return; } const L = steps(), k = L[WZ.i]; if (d.wn === '1') { const er = wizCheck(k); if (er) { toast(er, 'warn'); return; } if (document.activeElement) document.activeElement.blur(); if (k === 'sum') { wizDone(); return; } WZ.i++; } else WZ.i = Math.max(0, WZ.i - 1); D.at = steps()[WZ.i]; haptic(); wizKeep(); wizDraw(); return; }
  if (d.ws === 'code') { codeSheet(); return; } if (d.ws === 'out') { accOut(); return; } if (d.ws === 'reseed') { D.seed = (D.seed || 1) + 1; wizKeep(); wizDraw(); toast('Nowy dobór ćwiczeń'); return; }
  if (d.wlook) { D.look = d.wlook; D.tw = D.look === 'same' ? '' : String(lookW(D.look, goalQ(wizAns()), num(D.hz) || 24)); $$('[data-wlook]', WZ.el).forEach((x) => x.classList.toggle('on', x === b)); $('#w-tw', WZ.el).value = num(D.tw) || Math.round(lastM('w')); $('#w-twv', WZ.el).textContent = num(D.tw) ? fmt(num(D.tw), 0) + ' kg' : 'brak'; haptic(); wizKeep(); WZ.gu(); return; }
  if (d.whz) { D.hz = num(d.whz); $$('[data-whz]', WZ.el).forEach((x) => x.classList.toggle('on', x === b)); haptic(); wizKeep(); WZ.gu(); return; }
  if (d.gt || d.gy) return;
  if (d.wfix) { const c = clashes()[+d.wfix]; if (c) c[2](); D.at = "sum"; haptic(); wizKeep(); const L = steps(); WZ.i = L.includes('chk') ? L.indexOf('chk') : L.indexOf('sum'); wizDraw(); toast('Poprawione'); return; }
  if (d.wt) { const v = +d.v; if (D.test[d.wt] === v) delete D.test[d.wt]; else D.test[d.wt] = v; }
  else if (d.wpi) D.pi[d.wpi] = +d.v;
  else if (d.wag) { const A = (D.ag[d.wag] = D.ag[d.wag] || []), i = A.indexOf(d.v); if (i >= 0) A.splice(i, 1); else A.push(d.v); }
  else if (d.wx) { D.like = D.like.filter((x) => x !== d.wx); D.ban = D.ban.filter((x) => x !== d.wx); if (d.v) D[d.v].push(d.wx); }
  else if (d.wsex) { S.prof.sex = d.wsex; if (S.prof.av) S.prof.av.style = d.wsex === 'f' ? 'bob2' : 'short'; }
  else if (d.w1) { D[d.w1] = /^(min|swim|press|quiet|brk|sportD)$/.test(d.w1) ? num(d.v) : d.v; if (d.w1 === 'place' && d.v === 'both') D.homeDays = D.homeDays.filter((x) => D.days.includes(x)); }
  else if (d.wm) { const v = /ays$/.test(d.wm) ? num(d.v) : d.v, A = D[d.wm], i = A.indexOf(v); if (i >= 0) A.splice(i, 1); else { A.push(v); if (d.wm === 'prio' && A.length > 2) A.shift(); } if (d.wm === 'prioM') { D.prio = []; if (A.length > 3) A.shift(); const G = D.prioM.map((m) => MGR[m]); D.less = D.less.filter((x) => !G.includes(x)); } if (d.wm === 'cond' && !D.cond.includes('htn')) D.flags = D.flags.filter((x) => x !== 'bp'); if (d.wm === 'pnow' && i >= 0) delete D.pi[v]; if (d.wm === 'days') D.homeDays = D.homeDays.filter((x) => D.days.includes(x)); }
  else if (d.wc) { if (d.wc === 'flags') { const i = D.flags.indexOf(d.v); if (i >= 0) D.flags.splice(i, 1); else D.flags.push(d.v); D.none = 0; if (!needDoc()) D.doc = 0; } else { D[d.wc] = D[d.wc] ? 0 : 1; if (d.wc === 'none') { D.flags = []; D.doc = 0; } } }
  else return;
  haptic(); wizKeep(); wizDraw(true);
}
function wizInput(e) {
  const t = e.target, d = t.dataset; if (!d || !WZ) return; if (t.id === 'w-tw') { WZ.D.tw = String(Math.abs(+t.value - lastM('w')) < 0.5 ? '' : t.value); WZ.D.look = ''; $$('[data-wlook]', WZ.el).forEach((x) => x.classList.remove('on')); $('#w-twv', WZ.el).textContent = WZ.D.tw ? fmt(num(WZ.D.tw), 0) + ' kg' : 'brak'; wizKeep(); WZ.gu(); return; }
  if (d.wp) { S.prof[d.wp] = d.wp === 'name' ? t.value.trim().slice(0, 24) : d.wp === 'a' ? t.value.replace(/\D/g, '') : t.value.replace(/[^\d.,]/g, ''); if (d.wp === 'a') $('#w-adult', WZ.el).innerHTML = isYouth() ? wck('adult', '', 'Rodzic lub opiekun wie, że zaczynam trenować') : ''; }
  else if (d.wb) { const v = num(t.value), o = Object.assign({}, S.body[TODAY]); if (v) o[d.wb] = v; else delete o[d.wb]; if (Object.keys(o).length) S.body[TODAY] = o; else delete S.body[TODAY]; if (d.wb !== 'w') $('[data-wn="1"]', WZ.el).textContent = Object.keys(MF).some((m) => lastM(m)) ? 'Dalej' : 'Pomiń na razie'; }
  else if (d.wd) WZ.D[d.wd] = t.value.replace(/[^\d.,]/g, ''); else return; wizKeep();
}
async function wizDone() {
  const p = WZ.plan, D = WZ.D; if (WZ.redo && !(await confirmDlg('Zastąpić plan?', 'Historia, rekordy i pomiary zostają. Do poprzedniego planu wrócisz jednym stuknięciem w Profilu.', 'Zastąp plan'))) return; if (!WZ) return;
  usePlan(p, needDoc() && !D.doc); Object.assign(S.prof, { onb: 1, tw: isYouth() ? '' : D.tw || '', goal: p.ans.goal, lvl: p.ans.lvl }); delete S.wiz; save(); closeWizard(); showTab('today'); toast('Plan gotowy');
}
function usePlan(p, hold) { // stary plan zostaje w schowku, historia bez zmian
  if (RUN) endRun(); S.planPrev = { plan: S.plan || null, tpl: S.tpl }; if (!S.plan) S.tpl0 = S.tpl; S.plan = p; S.tpl = Object.assign({}, p.tpl);
  if (hold) { S.prof.hold = 1; for (const d in S.tpl) if (p.ses[S.tpl[d]]) S.tpl[d] = 'mob'; } else delete S.prof.hold;
  for (const d in S.ovr) if (d >= TODAY) delete S.ovr[d]; delete S.undo; delete S.xd; S.avoid = {}; delete S.fbal; for (const d in S.focus || {}) if (d >= TODAY && !S.focus[d].own) delete S.focus[d]; const had = Object.keys(S.logs).length; S.start = had ? S.start : thisMonday(); if (!had) S.inst = TODAY; delete S.prof.lock; for (const k in S.swap) if (/\|g[A-F]h?_/.test(k)) delete S.swap[k]; applyPlan(); if (typeof planSeg !== 'undefined') gB = null;
}
async function strictPlan(ask) { // stały plan A, B, C, D i brzuch w domu, dokładnie jak w poprzednich wersjach
  if (ask && !(await confirmDlg('Wrócić do stałego planu?', 'Wróci plan A, B, C, D z brzuchem w domu. Historia zostaje, a plan z wywiadu możesz przywrócić.', 'Wróć'))) return false;
  if (RUN) endRun(); S.planPrev = { plan: S.plan || null, tpl: S.tpl }; delete S.plan; delete S.prof.hold; S.tpl = Object.assign({}, S.tpl0 || DEF_TPL); for (const d in S.ovr) if (d >= TODAY && !ALLS0.includes(S.ovr[d])) delete S.ovr[d]; S.avoid = {}; S.prof.lock = 1; applyPlan(); save(); return true;
}
const ALLS0 = ['A', 'B', 'C', 'D', 'dom', 'ext', 'mob', 'pool', 'off'];
async function planBack() { const o = S.planPrev; if (!o) return; if (!(await confirmDlg('Przywrócić poprzedni plan?', 'Obecny plan zostanie zapisany, więc zawsze możesz przełączyć z powrotem.', 'Przywróć'))) return; if (!o.plan) { const cur = { plan: S.plan, tpl: S.tpl }; await strictPlan(false); S.tpl = Object.assign({}, o.tpl); S.planPrev = cur; } else { S.planPrev = { plan: S.plan || null, tpl: S.tpl }; if (!S.plan) S.tpl0 = S.tpl; if (RUN) endRun(); S.plan = o.plan; S.tpl = o.tpl; for (const d in S.ovr) if (d >= TODAY) delete S.ovr[d]; S.avoid = {}; delete S.prof.lock; } applyPlan(); save(); refreshAll(); toast('Plan przywrócony'); }
const holdHtml = () => `<div class="note err" style="margin:0 0 12px">${icon('warn')}<div><b>Najpierw zgoda lekarza</b>Plan jest gotowy, ale odpowiedzi o zdrowiu wymagają konsultacji. Do tego czasu zostaje spokojna mobilność.<button type="button" class="btn sec2 sm2" data-act="unhold" style="margin-top:10px;width:100%">Mam zgodę lekarza</button></div></div>`;
async function unhold() { if (!(await confirmDlg('Lekarz zgodził się na trening?', 'Odblokuję treningi siłowe z Twojego planu. Zacznij lekko i przerwij, jeśli objawy wrócą.', 'Tak, mam zgodę'))) return; delete S.prof.hold; if (S.plan) S.tpl = Object.assign({}, S.plan.tpl); save(); refreshAll(); toast('Treningi odblokowane'); }
const CODES = { 'KAMIL-A4': 'strict' };
function codeSheet() {
  const sh = openSheet(`<p class="lead">Kod wczytuje gotowy plan bez wywiadu i blokuje go przed zmianą.</p><input class="inp" id="cd" type="text" autocapitalize="characters" autocomplete="off" maxlength="16" placeholder="np. ABCD-12">`, { title: 'Kod planu', foot: `<button type="button" class="btn pri" id="cd-ok">Wczytaj plan</button>` });
  $('#cd-ok', sh).addEventListener('click', async () => { if (CODES[$('#cd', sh).value.trim().toUpperCase()] !== 'strict') { toast('Nie znam takiego kodu', 'warn'); return; } await strictPlan(false); S.prof.onb = 1; delete S.wiz; save(); closeAll(); closeWizard(); showTab('prof'); toast('Stały plan wczytany'); });
}
// ---------- siłownia czy dom ----------
function placeSeg(sid, ds) { if (!canPlace(sid) || !ds) return ''; const v = placeOf(sid, ds); return `<div class="seg pls">${[['gym', 'Siłownia'], ['home', 'Dom']].map(([k, n]) => `<button type="button" class="${v === k ? 'on' : ''}" data-act="place" data-sid="${sid}" data-ds="${ds}" data-v="${k}">${n}</button>`).join('')}</div>`; }
function kitSheet() { const K = new Set(homeKit()); const sh = openSheet(`<p class="lead">Z tego układam domową wersję każdego treningu.</p><div class="chips">${Object.entries(KITN).map(([k, n]) => `<button type="button" class="chip big${K.has(k) ? ' on' : ''}" data-kit="${k}">${n}</button>`).join('')}</div>`, { title: 'Sprzęt w domu', foot: `<button type="button" class="btn pri" data-act="close">Gotowe</button>`, onClose: () => { const L = [...K]; if (S.plan) S.plan.ans.kit = L; S.prof.kit = L; applyPlan(); save(); refreshAll(); refreshPreview(); } }); sh.addEventListener('click', (e) => { const b = e.target.closest('[data-kit]'); if (!b) return; const k = b.dataset.kit; if (K.has(k)) K.delete(k); else K.add(k); b.classList.toggle('on', K.has(k)); haptic(); }); }

// ===== CSV: import z Hevy i Strong, eksport, kalendarz, obraz treningu =====
// [ćwiczenie|sprzęt] z angielskich aplikacji -> nasze id. Nieznane nazwy użytkownik przypisuje sam albo stają się jego własnym ćwiczeniem.
const NMAP = `bench press|barbell=bench_press;bench press|dumbbell=db_bench;bench press|smith machine=smith_bench;incline bench press|barbell=incline_bb;incline bench press|dumbbell=incline_press;incline bench press|smith machine=smith_incline;decline bench press|dumbbell=decline_db_press;bench press - close grip|barbell=x;floor press|dumbbell=floor_press;chest press|machine=chest_press_m;incline chest press|machine=incline_machine;chest fly|dumbbell=db_fly_flat;incline chest fly|dumbbell=incline_db_fly;cable crossover|=cable_fly;cable fly crossovers|=cable_fly;chest fly|cable=cable_fly;low cable fly crossovers|=fly_low;chest fly|machine=pec_deck;butterfly|pec deck=pec_deck;pec deck|machine=pec_deck;push up|=pushup;push up - knee|=pushup_knee;incline push up|=pushup_incline;decline push up|=decline_pushup;chest dip|=chest_dips;chest dip|assisted=dip_assist;triceps dip|=bar_dips;triceps dip|assisted=dip_assist;seated dip machine|=dips_m;
squat|barbell=squat_bb;back squat|barbell=squat_bb;front squat|barbell=front_squat;squat|smith machine=smith_squat;hack squat|machine=hack_squat;hack squat|=hack_squat;goblet squat|=goblet;goblet squat|kettlebell=goblet;goblet squat|dumbbell=goblet;leg press|machine=leg_press;leg press|=leg_press;leg press horizontal|machine=leg_press;bulgarian split squat|dumbbell=bulgarian_split;bulgarian split squat|=bulgarian_split;split squat|dumbbell=split_squat_db;split squat|barbell=split_squat_bb;walking lunge|dumbbell=walking_lunge;lunge|dumbbell=walking_lunge;reverse lunge|=reverse_lunge_bw;dumbbell step up|=step_up_db;leg extension|machine=leg_extension;lying leg curl|machine=leg_curl;seated leg curl|machine=leg_curl_seated;leg curl|machine=leg_curl;hip thrust|barbell=hip_thrust;hip thrust|=hip_thrust;hip thrust|machine=hip_thrust;glute bridge|=glute_bridge;hip abduction|machine=hip_abduction_m;hip abductor|machine=hip_abduction_m;hip adduction|machine=adductor_m;hip adductor|machine=adductor_m;glute kickback|cable=glute_kickback_cable;cable pull through|=cable_pullthrough;standing calf raise|=calf;standing calf raise|machine=calf;seated calf raise|=calf_seated;seated calf raise|machine=calf_seated;calf press|machine=calf_press;calf press on leg press|=calf_press;wall sit|=wall_sit;
deadlift|barbell=deadlift;sumo deadlift|barbell=sumo_deadlift;romanian deadlift|barbell=rdl_bb;romanian deadlift|dumbbell=db_rdl;single leg romanian deadlift|dumbbell=single_leg_rdl_db;back extension|hyperextension=back_ext;back extension|=back_ext;back extension|weighted hyperextension=back_ext;
bent over row|barbell=row_bb;bent over row|dumbbell=row_db_bent;dumbbell row|=row_1arm;row|dumbbell=row_1arm;single arm dumbbell row|=row_1arm;one arm row|dumbbell=row_1arm;t bar row|=tbar_row;meadows row|barbell=meadows_row;chest supported incline row|dumbbell=row_chest;seated cable row - v grip|cable=cable_row;seated cable row|cable=cable_row;seated row|cable=cable_row;seated cable row - bar wide grip|=row_wide;seated row|machine=machine_row;iso-lateral row|machine=hammer_row;inverted row|bodyweight=inv_row;inverted row|=inv_row;lat pulldown|cable=pulldown_wide;lat pulldown|machine=pulldown_wide;lat pulldown - close grip|cable=pulldown_v;reverse grip lat pulldown|cable=pulldown_under;single arm lat pulldown|=pulldown_1arm;straight arm lat pulldown|cable=pullover;rope straight arm pulldown|=pullover;pull up|=pullup;pull up|assisted=pullup_assist;pull up|band=pullup_band;chin up|=chinup;chin up|assisted=chinup_assist;pullover|dumbbell=db_pullover;pullover|machine=machine_pullover;shrug|barbell=shrug_bb;face pull|=face_pull;face pull|cable=face_pull;
overhead press|barbell=ohp_bb;standing military press|barbell=ohp_bb;seated overhead press|barbell=bb_seated_ohp;overhead press|dumbbell=ohp_db;shoulder press|dumbbell=ohp_db;seated overhead press|dumbbell=ohp_db;arnold press|dumbbell=arnold;overhead press|smith machine=smith_ohp;shoulder press|machine=ohp_machine;seated shoulder press|machine=ohp_machine;lateral raise|dumbbell=lateral_raise;lateral raise|cable=cable_lateral;single arm lateral raise|cable=cable_lateral;lateral raise|machine=lateral_machine;seated lateral raise|dumbbell=lateral_seated;rear delt reverse fly|machine=rear_delt;reverse fly|machine=rear_delt;landmine press|=landmine;
bicep curl|barbell=bb_curl;bicep curl|dumbbell=db_curl;bicep curl|cable=cable_curl;bicep curl|machine=machine_curl;ez bar biceps curl|=ezcurl;ez bar curl|=ezcurl;bicep curl|ez bar=ezcurl;hammer curl|dumbbell=hammer;hammer curl|cable=rope_hammer;cross body hammer curl|=cross_hammer;preacher curl|barbell=preacher;preacher curl|dumbbell=preacher_db;preacher curl|machine=preacher_m;incline curl|dumbbell=incline_curl;seated incline curl|dumbbell=incline_curl;concentration curl|=concentration_curl;concentration curl|dumbbell=concentration_curl;spider curl|dumbbell=spider_curl;reverse curl|barbell=reverse_curl;zottman curl|dumbbell=zottman;
triceps pushdown|=pushdown_bar;triceps pushdown|cable - straight bar=pushdown_bar;triceps pushdown|cable=pushdown_bar;triceps rope pushdown|=pushdown;single arm triceps pushdown|cable=pushdown_1arm;skullcrusher|barbell=skull;skullcrusher|dumbbell=skull_db;overhead triceps extension|cable=oh_tri;triceps extension|cable=oh_tri;triceps extension|dumbbell=oh_tri_db;triceps extension|machine=machine_tri_ext;triceps kickback|dumbbell=kickback_db;triceps kickback|cable=cable_kickback;
plank|=plank;side plank|=side_plank;cable crunch|=cable_crunch;crunch|machine=ab_machine;crunch|=crunch_chair;decline crunch|=decline_crunch;bicycle crunch|=bicycle_crunch;dead bug|=dead_bug;bird dog|=bird_dog;hanging knee raise|=hanging_knee;knee raise parallel bars|=captain_knee;knee raise|captain's chair=captain_knee;ab wheel|=ab_wheel;toe touch|=toe_touch_crunch;torso rotation|machine=rotary_torso_m`.split(/;\s*/).reduce((o, x) => { const [k, v] = x.trim().split('='); if (v && v !== 'x') o[k] = v; return o; }, {});
const ENOF = {}; for (const k in NMAP) if (!ENOF[NMAP[k]]) { const [n, q] = k.split('|'), c = (s) => s.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()); ENOF[NMAP[k]] = c(n) + (q ? ' (' + c(q) + ')' : ''); }
const enKey = (n) => { const m = /^(.*?)\s*(?:\(([^()]*)\))?\s*$/.exec(String(n).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()); return [m[1].replace(/\s*[–—]\s*/g, ' - ').replace(/push-up/g, 'push up').replace(/pull-up/g, 'pull up').replace(/chin-up/g, 'chin up').replace(/t-bar/g, 't bar').trim(), (m[2] || '').trim()]; };
function mapName(n) { const [a, q] = enKey(n); for (const k of [a + '|' + q, a.replace(/s$/, '') + '|' + q]) if (NMAP[k] && P.ex[NMAP[k]]) return NMAP[k]; const p = norm(n); return Object.keys(P.ex).find((id) => P.ex[id].own !== 2 && norm(P.ex[id].n) === p) || ''; }
function csvParse(txt) { // cudzysłowy, nowe linie w polach, przecinek albo średnik albo tabulator
  txt = txt.replace(/^\uFEFF/, ''); const l0 = txt.slice(0, (txt + '\n').indexOf('\n')).replace(/"[^"]*"/g, ''), sep = [',', ';', '\t'].map((s) => [l0.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1], out = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"' && !f) q = true; else if (c === sep) { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) out.push(row); row = []; } else f += c; }
  row.push(f); if (row.length > 1 || row[0]) out.push(row); return out;
}
const MEN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], MPL = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
function csvDate(s) {
  s = String(s).trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s), a = null; const hr = (h, ap) => (ap ? (+h % 12) + (/p/i.test(ap) ? 12 : 0) : +h || 0), mon = (x) => { const k = x.toLowerCase().slice(0, 3), i = MEN.indexOf(k); return i >= 0 ? i : MPL.indexOf(k); };
  if (m) a = [+m[1], +m[2] - 1, +m[3], +m[4] || 0, +m[5] || 0, +m[6] || 0]; else if ((m = /^(\d{1,2})\s+([a-ząćęłńóśźż]+)\.?,?\s+(\d{4})(?:,?\s+(\d{1,2}):(\d{2})\s*([ap]m)?)?/i.exec(s))) a = [+m[3], mon(m[2]), +m[1], hr(m[4], m[6]), +m[5] || 0, 0]; else if ((m = /^([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})(?:,?\s+(\d{1,2}):(\d{2})\s*([ap]m)?)?/i.exec(s))) a = [+m[3], mon(m[1]), +m[2], hr(m[4], m[6]), +m[5] || 0, 0];
  if (!a || a[1] < 0 || a[0] < 2000) return null; const d = new Date(...a); return isNaN(d) || d.getMonth() !== a[1] || d.getDate() !== a[2] || d > new Date(Date.now() + 864e5) ? null : d;
}
const csvDur = (s) => { let t = 0; String(s).replace(/(\d+)\s*(h|min|m|s)/gi, (_, n, u) => { t += n * ({ h: 3600, m: 60, min: 60, s: 1 }[u.toLowerCase()]); return ''; }); return t || num(s); };
function csvRead(txt, lb) { // -> { app, W: [{d: Date, n, dur, sets: [{e, w, r, s, u}]}], names, skip }
  const T = csvParse(txt); if (T.length < 2) return null; const H = T[0].map((x) => x.trim().toLowerCase().replace(/\s+/g, ' ')), ix = (...n) => { for (const x of n) { const i = H.indexOf(x); if (i >= 0) return i; } return -1; };
  const hv = ix('exercise_title') >= 0, C = hv ? { d: ix('start_time'), end: ix('end_time'), n: ix('title'), e: ix('exercise_title'), o: ix('set_type'), w: ix('weight_kg', 'weight_lbs', 'weight'), r: ix('reps'), s: ix('duration_seconds') } : { d: ix('date'), n: ix('workout name'), dur: ix('duration', 'duration (sec)', 'workout duration'), e: ix('exercise name'), o: ix('set order'), w: ix('weight', 'weight (kg)', 'weight (lbs)', 'weight (lb)'), r: ix('reps'), s: ix('seconds'), wu: ix('weight unit') };
  if (C.d < 0 || C.e < 0 || C.r < 0) return null; const hl = C.w >= 0 && /lb/.test(H[C.w]), W = new Map(); let skip = 0;
  T.slice(1).forEach((R) => { const g = (k) => (C[k] >= 0 && R[C[k]] != null ? R[C[k]].trim() : ''), e = cleanT(g('e'), 70), d = csvDate(g('d')), o = g('o').toLowerCase(); if (!e || !d || /rest|note/.test(o)) { if (e && !d) skip++; return; } const r = Math.round(num(g('r'))), s = Math.round(num(g('s'))), isLb = C.wu >= 0 && g('wu') ? /lb/i.test(g('wu')) : hl || lb, w0 = Math.abs(num(g('w'))), w = Math.round(w0 * (isLb ? 0.45359237 : 1) * 100) / 100; if (!(r > 0) && !(s > 0) || r > 1000 || s > 36000 || w > 1000) { skip++; return; }
    const k = d.getTime() + '|' + g('n'); if (!W.has(k)) { const E = hv ? csvDate(g('end')) : null; W.set(k, { d, n: cleanT(g('n'), 40), dur: hv ? (E ? (E - d) / 1000 : 0) : csvDur(g('dur')), sets: [] }); } W.get(k).sets.push({ e, w, r, s, u: o === 'warmup' || o === 'w' || /^w\d*$/.test(o) ? 1 : 0 }); });
  const names = {}; for (const x of W.values()) x.sets.forEach((s) => { const q = names[s.e] = names[s.e] || { n: 0, w: 0, r: 0 }; q.n++; if (s.w > 0) q.w = 1; if (s.r > 0) q.r = 1; }); return W.size ? { app: hv ? 'Hevy' : 'Strong', W: [...W.values()], names, skip, lbKnown: hl || hv || C.wu >= 0 } : null;
}
const GUESS = [[/curl/i, ['biceps']], [/tricep|pushdown|skull|dip/i, ['triceps']], [/leg curl|deadlift|rdl|hamstring/i, ['hams', 'glutes']], [/squat|lunge|leg press|leg ext|step/i, ['quads', 'glutes']], [/glute|hip/i, ['glutes']], [/calf/i, ['calves']], [/row|pull|chin|lat /i, ['lats']], [/shoulder|overhead|military|raise|delt/i, ['delt_s', 'delt_f']], [/bench|chest|fly|push/i, ['chest']], [/crunch|plank|ab |sit|core|leg raise/i, ['abs']], [/shrug/i, ['traps']]];
const guessM = (n) => { if (/leg curl/i.test(n)) return ['hams']; const g = GUESS.find(([r]) => r.test(n)); return g ? g[1] : []; };
function csvApply(D, map) { // zapis jest powtarzalny: ten sam plik drugi raz niczego nie dubluje
  S.cx = S.cx || {}; const id = {}, mk = []; for (const n in D.names) { if (map[n] === '-') continue; if (map[n] && P.ex[map[n]]) { id[n] = map[n]; continue; } const q = D.names[n], nid = newId('c_'), p = guessM(n); S.cx[nid] = cleanCx({ n, p, t: q.r ? (q.w ? 'kg' : 'bw') : 'time', eq: enKey(n)[1] ? cap1(enKey(n)[1]) : 'Z importu', u: Date.now() }); id[n] = nid; mk.push(nid); }
  let add = 0, dup = 0; D.W.forEach((w) => { const ds = ymd(w.d), k = ds + '|ext|i' + pad(w.d.getHours()) + pad(w.d.getMinutes()) + '-' + [...w.n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7); if (S.logs[k]) { dup++; return; } const ex = {}, t0 = w.d.getTime(), dur = clamp(w.dur, 0, 6 * 3600) || 0; w.sets.forEach((s, i) => { const e = id[s.e]; if (!e) return; const tm = P.ex[e] ? P.ex[e].t === 'time' || P.ex[e].t === 'cardio' : !s.r; const x = { w: s.w, r: tm ? s.s || s.r : s.r || s.s, k: 1, t: t0 + Math.round((dur || w.sets.length * 180) * 1000 * (i + 1) / w.sets.length) }; if (s.u) x.u = 1; (ex[e] = ex[e] || []).push(x); }); if (!Object.keys(ex).length) return; S.logs[k] = { d: ds, s: 'ext', ex, st: t0, fin: t0 + (dur || w.sets.length * 180) * 1000, nm: w.n || 'Trening ' + D.app, imp: D.app }; if (S.del) delete S.del[k]; add++; });
  applyPlan(); save(); return { add, dup, mk: mk.length };
}
function importCsv(txt) {
  let D = csvRead(txt, 0), lb = 0; if (!D) { toast('Nie rozpoznaję tego pliku. Wyeksportuj treningi z Hevy albo Strong po angielsku', 'warn'); return; }
  const map = {}; Object.keys(D.names).forEach((n) => { map[n] = mapName(n); }); const N = Object.keys(D.names).sort((a, b) => (map[a] ? 1 : 0) - (map[b] ? 1 : 0) || D.names[b].n - D.names[a].n);
  const sh = openSheet('', { full: true, title: 'Import z ' + D.app, foot: '<button type="button" class="btn pri" data-ic="go">Importuj</button>' });
  const draw = () => { const y = $('.sb', sh).scrollTop, un = N.filter((n) => !map[n]).length, ds = D.W.map((w) => ymd(w.d)).sort(), sets = D.W.reduce((a, w) => a + w.sets.length, 0); $('.sb', sh).innerHTML = `<div class="tiles"><div class="tile"><span>Treningi</span><b class="num">${D.W.length}</b><i>${dshort(ds[0])}.${ds[0].slice(0, 4)} – ${dshort(ds[ds.length - 1])}.${ds[ds.length - 1].slice(0, 4)}</i></div><div class="tile"><span>Serie</span><b class="num">${sets}</b><i>${N.length} ${pl(N.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</i></div></div>` +
      (D.lbKnown ? '' : `<h4 class="fl">Jednostka w pliku</h4><div class="seg">${[['0', 'kg'], ['1', 'funty']].map(([v, t]) => `<button type="button" class="${+v === lb ? 'on' : ''}" data-ic="lb" data-v="${v}">${t}</button>`).join('')}</div>`) + (D.skip ? `<div class="vmsg warn" style="margin-top:12px">${icon('info')}<span>${D.skip} ${pl(D.skip, 'wiersz', 'wiersze', 'wierszy')} bez powtórzeń i czasu albo z błędną datą pominę.</span></div>` : '') +
      `<h3 class="sec" style="font-size:16px">Dopasowanie ćwiczeń</h3><p class="lead">${un ? `${un} ${pl(un, 'nazwy', 'nazw', 'nazw')} nie znam. Dodam ${un === 1 ? 'ją' : 'je'} jako ${un === 1 ? 'Twoje własne ćwiczenie' : 'Twoje własne ćwiczenia'}. Możesz też stuknąć i wybrać odpowiednik.` : 'Wszystkie nazwy rozpoznane. Możesz je zmienić.'}</p><div class="list">${N.map((n, i) => `<button type="button" class="row press" data-ic="m" data-i="${i}"><span class="badge xs" style="--c:var(--${map[n] === '-' ? 'rest' : map[n] ? 'ok' : 'warn'})">${icon(map[n] === '-' ? 'x' : map[n] ? 'check' : 'plus')}</span><span class="dt"><b>${esc(n)}</b><small>${map[n] === '-' ? 'Pomijam' : map[n] ? esc(P.ex[map[n]].n) : 'Nowe własne ćwiczenie'} · ${D.names[n].n} ${pl(D.names[n].n, 'seria', 'serie', 'serii')}</small></span>${icon('chev', 'chev')}</button>`).join('')}</div>`; $('.sb', sh).scrollTop = y; tidy(sh); };
  sh.addEventListener('click', async (e) => { const b = e.target.closest('[data-ic]'); if (!b) return; haptic(); const a = b.dataset.ic; if (a === 'lb') { lb = +b.dataset.v; D = csvRead(txt, lb); draw(); } else if (a === 'm') { const n = N[+b.dataset.i]; pickEx('Odpowiednik: ' + esc(n), (id, x) => { map[n] = x === 'skip' ? '-' : x ? '' : id; draw(); }, { all: 1, extra: `<button type="button" class="btn sec2" data-pex="own" style="margin-top:12px">Dodaj jako własne</button><button type="button" class="btn ghost" data-pex="skip">Pomiń to ćwiczenie</button>` }); }
    else if (a === 'go') { if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); return; } if (b.disabled) return; b.disabled = true; try { await IDB.kv('readwrite', (st) => st.put({ at: Date.now(), v: P.v, n: Object.keys(S.logs).length, txt: JSON.stringify(S) }, 'snap:przed')); } catch (er) { } const r = csvApply(D, map); closeAll(); refreshAll(); openSheet(`<div class="fin-h" style="--c:var(--ok)"><div class="medal">${icon('check')}</div><h3>${r.add ? 'Zaimportowano' : 'Nic nowego'}</h3><p>${r.add} ${pl(r.add, 'trening', 'treningi', 'treningów')}${r.dup ? ` · ${r.dup} już było` : ''}${r.mk ? ` · ${r.mk} ${pl(r.mk, 'nowe ćwiczenie', 'nowe ćwiczenia', 'nowych ćwiczeń')}` : ''}</p></div><p class="lead" style="margin-top:16px">Rekordy i podpowiedzi ciężarów już z nich korzystają. Import cofniesz w Profilu: Wcześniejsze wersje, „Przed importem lub przywróceniem”.</p>`, { title: 'Import', foot: '<button type="button" class="btn pri" data-act="close">Gotowe</button>' }); } });
  draw();
}
const csvQ = (v) => { v = String(v == null ? '' : v); if (/^[=+@-]/.test(v) && !/^-?\d/.test(v)) v = "'" + v; return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function csvOut(en) { // układ kolumn jak w Strong, który czyta Hevy i większość innych aplikacji
  const R = [['Date', 'Workout Name', 'Duration', 'Exercise Name', 'Set Order', 'Weight', 'Reps', 'Distance', 'Seconds', 'Notes', 'Workout Notes', 'RPE']]; Object.values(S.logs).filter((L) => setsDone(L)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : num(a.st) - num(b.st))).forEach((L) => { const d = L.st && ymd(new Date(L.st)) === L.d ? new Date(L.st) : new Date(parseD(L.d).getTime() + 18 * 36e5), m = L.fin && L.st ? clamp(Math.round((L.fin - L.st) / 60000), 0, 600) : 0; for (const id in L.ex) { const e = EX(id); if (!e) continue; let j = 0; L.ex[id].forEach((x) => { if (!x || !x.k) return; const tm = e.t === 'time' || e.t === 'cardio'; R.push([`${L.d} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`, logName(L), m ? (m >= 60 ? Math.floor(m / 60) + 'h ' : '') + (m % 60) + 'm' : '', en ? ENOF[id] || (e.q ? cap1(e.q) : e.n) : e.n, x.u ? 'W' : ++j, num(x.w), tm ? 0 : num(x.r), 0, tm ? num(x.r) : 0, '', '', '']); }); } }); return R.map((r) => r.map(csvQ).join(',')).join('\r\n');
}
async function shareFile(blob, name, title) { const f = new File([blob], name, { type: blob.type }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return 1; } } catch (e) { if (e && e.name === 'AbortError') return 0; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return 1; }
function csvSheet() { const n = Object.values(S.logs).filter((L) => setsDone(L)).length, r = (a, v, ic, t, s) => `<button type="button" class="row press" data-act="${a}" data-v="${v}"><span class="badge xs" style="--c:var(--back)">${icon(ic)}</span><span class="dt"><b>${t}</b><small>${s}</small></span></button>`; openSheet(`<h3 class="sec" style="font-size:16px;margin-top:0">Przenieś historię do tej aplikacji</h3><p class="lead">W Hevy: Ustawienia, Export &amp; Import Data. W Strong: Settings, Export Strong Data. Zapisz plik CSV i wskaż go tutaj.</p><label class="btn pri" style="cursor:pointer">${icon('upload')}Wybierz plik CSV<input type="file" accept=".csv,text/csv,text/plain,text/comma-separated-values" id="impcsv" class="sr"></label><h3 class="sec" style="font-size:16px">Eksport</h3>` + (n ? `<div class="list">${r('csvout', '0', 'download', 'CSV po polsku', 'Do Excela, Numbers lub Arkuszy')}${r('csvout', '1', 'download', 'CSV dla Hevy i Strong', 'Angielskie nazwy tam, gdzie je znam')}</div>` : '<div class="empty">Eksport pojawi się po pierwszym zapisanym treningu.</div>'), { title: 'Import i eksport' }); }
// ---------- kalendarz: treningi z najbliższych tygodni jako plik .ics z przypomnieniem ----------
function icsText(weeks, lead) {
  const e2 = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n'), dt = (d) => ymd(d).replace(/-/g, '') + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00', fold = (l) => { const o = []; let c = '', b = 0; for (const ch of l) { const n = new TextEncoder().encode(ch).length; if (b + n > 73) { o.push(c); c = ' '; b = 1; } c += ch; b += n; } o.push(c); return o.join('\r\n'); }, L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trening//PL', 'CALSCALE:GREGORIAN'], st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  planned(weeks * 7).forEach((x) => { const a = new Date(x.t), b = new Date(x.t + estMin(x.s, x.d) * 6e4); L.push('BEGIN:VEVENT', 'UID:' + x.d + '-trening@kamil213752.github.io', 'DTSTAMP:' + st, 'DTSTART:' + dt(a), 'DTEND:' + dt(b), 'SUMMARY:' + e2(x.n), 'DESCRIPTION:' + e2(exCount(x.s, x.d) + ' ćwiczeń, ok. ' + estMin(x.s, x.d) + ' min')); if (lead >= 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e2(x.n), 'TRIGGER:-PT' + lead + 'M', 'END:VALARM'); L.push('END:VEVENT'); }); L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
}
function planned(days) { const out = []; for (let i = 0; i < days; i++) { const d = ymd(addD(parseD(TODAY), i)), L = [sesOn(d)]; if (S.xd === d && L[0] !== 'ext') L.push('ext'); L.forEach((s) => { if (!isTrain(s) || d < S.start || isDone(S.logs[logKey(s, d)]) || S.skip[d]) return; const [h, m] = (timeOf(s) || S.set.tg || '18:00').split(':').map(Number), t = parseD(d); t.setHours(h, m, 0, 0); if (t > Date.now()) out.push({ d, s, t: t.getTime(), n: s === 'ext' ? sesT(s, d) : TT[s] + ': ' + sesT(s, d).replace(TT[s] + ': ', '') }); }); } return out; }
// ---------- obraz z podsumowaniem do wysłania ----------
async function shareCard(k) {
  const L = S.logs[k], W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue('--' + n).trim() || '#4C7DFF', F = (w, s) => { g.font = `${w} ${s}px Inter, -apple-system, system-ui, sans-serif`; }, fit = (t, w) => { if (g.measureText(t).width <= w) return t; while (t.length > 2 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
  g.fillStyle = '#0D0F13'; g.fillRect(0, 0, W, H); const gr = g.createRadialGradient(120, 0, 0, 120, 0, 980); gr.addColorStop(0, v(TONE[L.s] || 'acc')); gr.addColorStop(1, 'rgba(13,15,19,0)'); g.globalAlpha = 0.6; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.fillStyle = '#fff'; F(600, 34); g.fillText(cap1(dlong(L.d)), 72, 120); F(800, 84); g.fillText(fit(logName(L), W - 144), 72, 216);
  const T = [[durMin(L), 'minut'], [setsDone(L), pl(setsDone(L), 'seria', 'serie', 'serii')], [fmt(volOf(L), 0), 'kg łącznie']]; T.forEach(([a, b], i) => { const x = 72 + i * 316; F(800, 72); g.fillStyle = '#fff'; g.fillText(fit(String(a), 296), x, 370); F(600, 30); g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText(b, x, 416); });
  let y = 560; const ids = Object.keys(L.ex).filter((id) => EX(id) && isMain(L, id) && L.ex[id].some((x) => x && x.k && !x.u)); ids.slice(0, 8).forEach((id) => { const e = EX(id), A = L.ex[id].filter((x) => x && x.k && !x.u), b = A.reduce((m, x) => (!m || e1rm(x, e.t) > e1rm(m, e.t) ? x : m), null), pr = A.some((x) => x.pr); g.fillStyle = v(e.g); g.beginPath(); g.arc(84, y - 12, 10, 0, 7); g.fill(); F(650, 34); g.fillStyle = '#fff'; const r = setStr(b, e) + (pr ? '  ★' : ''); F(700, 34); const rw = g.measureText(r).width; g.fillText(r, W - 72 - rw, y); F(600, 34); g.fillText(fit(e.n, W - 72 - rw - 40 - 116), 116, y); y += 78; }); if (ids.length > 8) { g.fillStyle = 'rgba(255,255,255,.6)'; F(600, 30); g.fillText(`i jeszcze ${ids.length - 8}`, 116, y); }
  if (ids.length <= 6 && window.Path2D) { const Mp = new Set(ids.flatMap((id) => EX(id).p)), Ms = new Set(ids.flatMap((id) => EX(id).s)), k = Math.min(0.42, (H - 130 - y) / 1110), x0 = W / 2 - 500 * k - 30; [['front', x0], ['back', W / 2 + 30]].forEach(([sd, x]) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#262A33'; g.fill(new Path2D(P.map.base[sd])); for (const m in P.map[sd]) { g.globalAlpha = Mp.has(m) ? 1 : Ms.has(m) ? 0.45 : 1; g.fillStyle = Mp.has(m) || Ms.has(m) ? v(TONE[L.s] || 'acc') : '#343A46'; g.fill(new Path2D(P.map[sd][m])); } g.restore(); }); }
  F(600, 28); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText('Plan treningowy', 72, H - 64); const bl = await new Promise((r) => c.toBlob(r, 'image/png')); await shareFile(bl, 'trening-' + L.d + '.png', logName(L)); return bl;
}

// ===== karta Ćwiczenia (biblioteka) =====
let libQ = '', libG = 'all', libB = 'all', libE = 'all', libN = 60;
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const LIBB = [['all', 'Wszystkie'], ['main', 'Część główna'], ['warm', 'Rozgrzewka'], ['pre', 'Przed'], ['post', 'Rozciąganie po']];
const LIBT = {}, LCOL = new Intl.Collator('pl');
function libList() {
  const q = norm(libQ.trim()).split(/\s+/).filter(Boolean);
  return Object.keys(P.ex).filter((id) => {
    const e = P.ex[id], w = WHERE[id];
    if (!w) return false;
    if (libG === 'own' ? !e.own : libG !== 'all' && e.g !== libG) return false;
    if (libB !== 'all' && w.blk !== libB) return false;
    if (libE !== 'all' && !eqIs(e, libE)) return false;
    if (q.length) { const T = LIBT[id] || (LIBT[id] = norm(e.n + ' ' + e.eq + ' ' + musList(e.p.concat(e.s, e.st)))); if (!q.every((w) => T.includes(w))) return false; }
    return true;
  }).sort((a, b) => (libQ || libG !== 'all' ? (P.rank[a] || 0) - (P.rank[b] || 0) : /^x_/.test(a) - /^x_/.test(b)) || LCOL.compare(P.ex[a].n, P.ex[b].n));
}
function libRows(ids) {
  return ids.map((id) => {
    const e = P.ex[id], w = WHERE[id];
    return `<div class="exr" data-act="ex" data-id="${id}" role="button" tabindex="0">${thumbHtml(id)}<span class="dt"><b>${esc(e.n)}</b><small>${e.own ? 'Własne · ' + esc(e.eq) : w ? esc(whereTxt(w)) + ' · ' + esc(P.blocks[w.blk].short.toLowerCase()) + (w.i ? ' · zamiennik' : '') : ''}</small></span>${icon('chev', 'chev')}</div>`;
  }).join('');
}
function drawLib() {
  const ids = libList(), box = $('#lib-res');
  if (!box) return;
  const add = `<button type="button" class="btn sec2" data-act="exnew" style="margin-top:14px">${icon('plus')}Dodaj własne ćwiczenie</button>`; if (!ids.length) { box.innerHTML = `<div class="empty">${libG === 'own' && !libQ ? 'Nie masz jeszcze własnych ćwiczeń.' : 'Nic nie znaleziono. Spróbuj innej nazwy, sprzętu albo mięśnia.'}</div>` + add; return; }
  let h = `<p class="foot" style="margin:10px 0 0">${ids.length} ${pl(ids.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</p>`;
  if (libG === 'all' && !libQ) {
    Object.keys(GNAME).forEach((g) => { const sub = ids.filter((id) => P.ex[id].g === g); if (sub.length) h += `<div class="lib-g"><h4>${GNAME[g]} · ${sub.length}</h4><div class="list">${libRows(sub.slice(0, 12))}</div>${sub.length > 12 ? `<button type="button" class="btn sec2" data-act="libg" data-k="${g}" data-top="1">Zobacz wszystkie (${sub.length})</button>` : ''}</div>`; });
  } else h += `<div class="list" style="margin-top:10px">${libRows(ids.slice(0, libN))}</div>${ids.length > libN ? `<button type="button" class="btn sec2" data-act="libmore">Pokaż kolejne (${ids.length - libN})</button>` : ''}`;
  box.innerHTML = h + (libG === 'own' || libQ ? add : '');
  hydrateThumbs(box);
}
RENDER.lib = function () {
  let h = lt(Object.keys(WHERE).length + ' ćwiczeń z animacją 3D i opisem', 'Ćwiczenia');
  h += `<label class="search">${icon('search')}<input type="search" id="lib-q" placeholder="Szukaj: nazwa, sprzęt, mięsień" value="${esc(libQ)}" autocomplete="off" enterkeyhint="search"></label>`;
  h += `<div class="hs" style="margin-top:12px">${[['all', 'Wszystkie'], ['own', 'Własne']].concat(Object.entries(GNAME)).map(([k, n]) => `<button type="button" class="chip${libG === k ? ' c' : ''}" style="--c:var(--${k === 'all' || k === 'own' ? 'acc' : k})" data-act="libg" data-k="${k}">${n}</button>`).join('')}</div>`;
  h += `<div class="hs" style="margin-top:8px">${LIBB.map(([k, n]) => `<button type="button" class="chip${libB === k ? ' c' : ''}" style="--c:var(--k-${k === 'all' ? 'main' : k})" data-act="libb" data-k="${k}">${n}</button>`).join('')}</div>`;
  h += `<div class="hs" style="margin-top:8px">${[['all', 'Każdy sprzęt']].concat(EQC).map(([k, n]) => `<button type="button" class="chip${libE === k ? ' c' : ''}" style="--c:var(--acc)" data-act="libe" data-k="${k}">${n}</button>`).join('')}</div>`;
  h += `<div id="lib-res"></div>`;
  $('#v-lib').innerHTML = h; chipView($('#v-lib'));
  drawLib();
};

// ===== konto: rejestracja, logowanie, wylogowanie, synchronizacja między urządzeniami (Supabase, REST) =====
const AKEY = 'plan8.acc', CL = window.CLOUD && window.CLOUD.url && window.CLOUD.key ? { url: String(window.CLOUD.url).replace(/\/+$/, ''), key: String(window.CLOUD.key) } : null;
let ACC = null; try { ACC = JSON.parse(localStorage.getItem(AKEY) || 'null'); } catch (e) { }
const accSave = () => { try { if (ACC) localStorage.setItem(AKEY, JSON.stringify(ACC)); else localStorage.removeItem(AKEY); } catch (e) { } };
class CErr extends Error { constructor(m, s, c) { super(m); this.status = s; this.code = c; } }
const CMSG = { invalid_credentials: 'Zły e-mail lub hasło', email_not_confirmed: 'Najpierw potwierdź adres linkiem z e-maila', user_already_exists: 'Konto z tym adresem już istnieje. Zaloguj się', email_exists: 'Konto z tym adresem już istnieje. Zaloguj się', weak_password: 'Hasło jest za słabe. Użyj co najmniej 8 znaków, liter i cyfr', over_email_send_rate_limit: 'Za dużo wiadomości w krótkim czasie. Spróbuj za godzinę', over_request_rate_limit: 'Za dużo prób. Odczekaj chwilę', email_address_not_authorized: 'Rejestracja z tego adresu nie jest jeszcze możliwa. Napisz do administratora aplikacji', email_address_invalid: 'Ten adres e-mail jest nieprawidłowy', validation_failed: 'Sprawdź adres e-mail i hasło', same_password: 'Nowe hasło musi być inne niż poprzednie', signup_disabled: 'Rejestracja jest wyłączona' };
async function creq(path, o, tok) {
  o = o || {}; let r; const ct = new AbortController(), tm = setTimeout(() => ct.abort(), 20000);
  try { r = await fetch(CL.url + path, { method: o.m || 'GET', cache: 'no-store', signal: ct.signal, headers: Object.assign({ apikey: CL.key, 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}, o.h || {}), body: o.b ? JSON.stringify(o.b) : undefined }); }
  catch (e) { throw new CErr('Brak połączenia z internetem', 0); } finally { clearTimeout(tm); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
  if (!r.ok) { const c = j && (j.error_code || j.code || j.error); throw new CErr(CMSG[c] || (r.status === 429 ? CMSG.over_request_rate_limit : r.status >= 500 ? 'Serwer chwilowo nie odpowiada' : 'Nie udało się. Spróbuj ponownie'), r.status, c); }
  return j;
}
const setSes = (j, keep) => { const u = j.user || {}; ACC = Object.assign(keep ? ACC || {} : { rev: 0, dirty: 1 }, { at: j.access_token, rt: j.refresh_token, exp: Date.now() + (num(j.expires_in) || 3600) * 1000, uid: u.id || (ACC && ACC.uid), email: u.email || (ACC && ACC.email) }); accSave(); };
let refP = null;
async function token() { // odświeżany po cichu; tylko odrzucenie przez serwer wylogowuje
  if (!ACC) throw new CErr('Zaloguj się', 401); if (ACC.exp - Date.now() > 60e3) return ACC.at;
  if (!refP) refP = creq('/auth/v1/token?grant_type=refresh_token', { m: 'POST', b: { refresh_token: ACC.rt } }).then((j) => setSes(j, true)).catch((e) => { if (e.status === 400 || e.status === 401 || e.status === 403) { ACC.lost = 1; accSave(); } throw e; }).finally(() => { refP = null; });
  await refP; return ACC.at;
}
// dane z dwóch urządzeń: treningi i pomiary się sumują, plan i ustawienia bierzemy z nowszej strony
function mergeStates(a, b) { // a: nowsza
  const r = Object.assign({}, b, a), rich = (L) => (L ? setsDone(L) * 10 + (L.fin ? 5 : 0) + (L.q ? 1 : 0) : -1); r.logs = Object.assign({}, b.logs); for (const k in a.logs) if (rich(a.logs[k]) >= rich(r.logs[k])) r.logs[k] = a.logs[k];
  r.body = Object.assign({}, b.body); for (const k in a.body) r.body[k] = Object.assign({}, r.body[k], a.body[k]); r.notes = Object.assign({}, b.notes, a.notes); if (b.start < r.start) r.start = b.start; if (b.inst < r.inst) r.inst = b.inst; for (const k in a.del || {}) if (!a.logs[k]) delete r.logs[k]; r.del = Object.assign({}, b.del, a.del); if ((r.prof || {}).onb) delete r.wiz; for (const k in r.logs) delete r.del[k]; for (const f of ['cx', 'ow']) if (a[f] || b[f]) { r[f] = Object.assign({}, b[f], a[f]); for (const k in b[f] || {}) if (a[f] && a[f][k] && num((b[f][k] || {}).u) > num(a[f][k].u)) r[f][k] = b[f][k]; } if (a.own || b.own) r.own = Object.assign({}, b.own, a.own); return r;
}
let cT = null, cW = 0, cBusy = false, applying = false;
function cloudDirty() { if (!CL || !ACC || applying || saveOff) return; if (!ACC.dirty) { ACC.dirty = 1; accSave(); } clearTimeout(cT); if (!cW) cW = Date.now(); cT = setTimeout(() => cloudSync().catch(() => { }), Math.max(500, Math.min(6000, cW + 30000 - Date.now()))); } // 6 s po ostatniej zmianie, najpóźniej po 30 s
function applyRemote(o) { applying = true; try { S = o; applyPlan(); save(); avPrev = ''; avRefresh(); if (!stack.length && !RUN) refreshAll(); } finally { applying = false; } }
async function cloudSync(force) { // pobierz, scal jeśli trzeba, wyślij z kontrolą wersji
  if (!CL || !ACC || cBusy) return false; if (ACC.lost) throw new CErr('Zaloguj się ponownie', 401); cBusy = true; cW = 0; clearTimeout(cT);
  try {
    if (ACC.n && !Object.keys(S.logs).length && !S.del) ACC.rev = 0; // telefon stracił historię: najpierw pobierz i scal, nigdy nie nadpisuj konta pustką
    for (let i = 0; i < 4; i++) {
      const t = await token(), uid = ACC.uid, want = { Prefer: 'return=representation' };
      const push = async (add) => { const snap = JSON.stringify(S), b = { user_id: uid, data: JSON.parse(snap), rev: ACC.rev + 1, updated_at: new Date().toISOString() }; let out; if (!add) out = await creq(`/rest/v1/states?user_id=eq.${uid}&rev=eq.${ACC.rev}&select=rev`, { m: 'PATCH', b, h: want }, t); else { try { out = await creq('/rest/v1/states?select=rev', { m: 'POST', b, h: want }, t); } catch (e) { if (e.status !== 409) throw e; } }
        if (!out || !out.length) return false; ACC.rev = b.rev; ACC.n = Object.keys(b.data.logs).length; ACC.dirty = JSON.stringify(S) === snap ? 0 : 1; return true; };
      if (!i && ACC.rev > 0 && (ACC.dirty || force) && (await push())) break; // zwykły zapis to jedno zapytanie
      const L = await creq(`/rest/v1/states?user_id=eq.${uid}&select=rev,data`, {}, t), row = L && L[0];
      if (row && row.rev !== ACC.rev) { const o = migrate(row.data); if (o) { if (RUN) return false; if (ACC.dirty && ACC.rev >= 0 && (Object.keys(S.logs).length || Object.keys(S.body).length || S.prof.onb)) { const first = !ACC.rev; applyRemote(migrate(first ? mergeStates(o, S) : mergeStates(S, o))); } else { applyRemote(o); ACC.dirty = 0; } } ACC.rev = row.rev; ACC.n = Object.keys(S.logs).length; accSave(); }
      if (!ACC.dirty && row && !force) break;
      if (await push(!row)) break; // pusta odpowiedź: ktoś zapisał w międzyczasie, powtarzam
    }
    ACC.sync = Date.now(); accSave(); return true;
  } finally { cBusy = false; if ($('#acc-st')) $('#acc-st').innerHTML = accLine(); }
}
const accLine = () => (!ACC ? '' : ACC.lost ? 'Sesja wygasła, zaloguj się ponownie' : ACC.sync ? (ACC.dirty ? 'Zmiany czekają na zapis' : `Zapisano ${ymd(new Date(ACC.sync)) === TODAY ? 'dziś' : dshort(ymd(new Date(ACC.sync)))}, ${new Date(ACC.sync).toTimeString().slice(0, 5)}`) : 'Jeszcze nie zsynchronizowano');
// ---------- karta konta w Profilu ----------
function accCardHtml() {
  const row = (act, ic, c, t, sub, x) => `<button type="button" class="row press" data-act="${act}"${x || ''}><span class="badge xs" style="--c:var(--${c})">${icon(ic)}</span><span class="dt"><b${c === 'bad' ? ' style="color:var(--bad)"' : ''}>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${icon('chev', 'chev')}</button>`;
  if (!CL) return `<div class="card"><p class="lead" style="margin:0">Dane są tylko w tym telefonie. Przed zmianą telefonu zapisz kopię zapasową.</p></div>`;
  if (!ACC) return `<div class="card acnew"><span class="badge s" style="--c:var(--acc)">${icon('user')}</span><b>Zabezpiecz swoje postępy</b><p class="lead">Plan, historia i awatar wrócą po zmianie telefonu.</p><button type="button" class="btn pri" data-act="acc" data-m="up">Załóż konto</button><button type="button" class="btn ghost" data-act="acc" data-m="in">Mam już konto</button></div>`;
  return `<div class="list"><div class="row achead"><span class="avi">${esc((S.prof.name || ACC.email || '?')[0].toUpperCase())}</span><span class="dt"><b>${esc(ACC.email || 'Konto')}</b><small id="acc-st"${ACC.lost ? ' style="color:var(--warn)"' : ''}>${accLine()}</small></span>${ACC.lost ? `<button type="button" class="btn sm pri" data-act="acc" data-m="in">Zaloguj</button>` : `<button type="button" class="icb press" data-act="accsync" aria-label="Synchronizuj teraz">${icon('sync')}</button>`}</div>${ACC.lost ? '' : row('acc', 'lock', 'acc', 'Zmień hasło', '', ' data-m="new"')}${row('accout', 'ext', 'rest', 'Wyloguj się', 'Dane zostaną na koncie')}${row('accdel', 'trash', 'bad', 'Usuń konto', '')}</div>`;
}
async function accOut() {
  if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); return; } if (!(await confirmDlg('Wylogować się?', 'Najpierw zapiszę wszystko na koncie, potem usunę dane z tego telefonu.', 'Wyloguj'))) return;
  if (!ACC.lost) { try { if (!(await cloudSync(true)) || ACC.dirty) throw new CErr('Dane nie zostały zapisane w chmurze'); } catch (e) { if (!(await confirmDlg('Nie zapisano ostatnich zmian', e.message + '. Jeśli wylogujesz się teraz, stracisz zmiany z tego telefonu od ostatniego zapisu.', 'Wyloguj mimo to', true))) return; } try { await creq('/auth/v1/logout?scope=local', { m: 'POST' }, ACC.at); } catch (e) { } }
  else if (ACC.dirty && !(await confirmDlg('Są niezapisane zmiany', 'Sesja wygasła. Zaloguj się ponownie, żeby je zapisać, albo wyloguj się i je strać.', 'Wyloguj mimo to', true))) return;
  await localWipe();
}
async function localWipe() { await pushOff(true); try { localStorage.removeItem(PKEY); } catch (e) { } ACC = null; accSave(); clearTimeout(cT); clearTimeout(idbT); saveOff = true; try { localStorage.removeItem(KEY); localStorage.removeItem(RKEY); localStorage.removeItem(KEY + '.ui'); } catch (er) { } clearTimeout(idbT); await IDB.clear(); location.reload(); }
async function accDel() {
  if (!(await confirmDlg('Usunąć konto?', 'Konto i wszystkie dane w chmurze znikną na zawsze. Dane w tym telefonie zostaną.', 'Usuń konto', true))) return;
  try { await creq('/rest/v1/rpc/delete_me', { m: 'POST', b: {} }, await token()); ACC = null; accSave(); S.prof.nacc = 1; save(); refreshAll(); toast('Konto usunięte'); } catch (e) { toast(e.message, 'warn'); }
}

// ===== pełnoekranowe logowanie: najpierw konto, potem wywiad i aplikacja =====
let AU = null; // {el, m, x, e, pw, poll}
const MKEY = KEY + '.mail', standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
const mailGet = () => { try { const o = JSON.parse(localStorage.getItem(MKEY) || 'null'); return o && Date.now() - o.at < 2 * 864e5 ? o.e : ''; } catch (e) { return ''; } };
const mailSet = (e) => { try { if (e) localStorage.setItem(MKEY, JSON.stringify({ e, at: Date.now() })); else localStorage.removeItem(MKEY); } catch (er) { } };
const hasData = () => !!(Object.keys(S.logs).length || S.prof.onb || S.wiz);
const aErr = '<p class="acerr" id="ac-err" role="alert"></p>', aHead = (t, s) => `<h1 class="at">${t}</h1>${s ? `<p class="as">${s}</p>` : ''}`;
const aMail = () => `<label class="al" for="ac-e">E-mail</label><input class="inp" id="ac-e" type="email" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email" enterkeyhint="next" placeholder="ty@poczta.pl" value="${esc(AU.e || '')}"${ACC && ACC.lost && AU.m === 'in' ? ' readonly' : ''}>`;
const aPass = (t, ac) => `<label class="al" for="ac-p">${t}</label><div class="apw"><input class="inp" id="ac-p" type="password" name="password" autocomplete="${ac}" enterkeyhint="go" placeholder="${ac === 'new-password' ? 'Co najmniej 8 znaków' : ''}"><button type="button" id="ac-s" aria-label="Pokaż hasło" aria-pressed="false">${icon('eye')}</button></div>`;
const aBtn = (t) => `<button type="submit" class="btn pri"><span>${t}</span></button>`;
const aIcon = (i, c) => `<div class="abig" style="--c:var(--${c || 'acc'})">${icon(i)}</div>`;
const AV = {
  hello: () => `<div class="ahero"><img src="hero.webp" alt=""></div><div class="abody"><h1 class="at">Trening ułożony pod Ciebie</h1><p class="as">Plan, technika w 3D i postępy w jednym miejscu.</p><button type="button" class="btn pri" data-au="up">Załóż konto</button><button type="button" class="btn sec2" data-au="in">Mam już konto</button></div>`,
  up: () => aHead('Załóż konto', hasData() ? 'Wszystko z tego telefonu trafi na Twoje konto.' : 'Potem kilka pytań i Twój plan będzie gotowy.') + aMail() + aPass('Hasło', 'new-password') +
    `<button type="button" class="achk" id="ac-ok" role="checkbox" aria-checked="false"><i>${icon('check')}</i><span>Zgadzam się na zapis moich danych na koncie, także pomiarów i odpowiedzi o zdrowiu</span></button><details class="adet"><summary>Gdzie są moje dane?</summary>W bazie Supabase w Unii Europejskiej. Widzisz je tylko Ty i administrator bazy. Konto z danymi usuniesz w każdej chwili w Profilu.</details>` + aErr + aBtn('Załóż konto') + `<p class="alt">Masz już konto? <button type="button" data-au="in">Zaloguj się</button></p>`,
  in: () => aHead(ACC && ACC.lost ? 'Zaloguj się ponownie' : 'Witaj z powrotem', ACC && ACC.lost ? 'Sesja wygasła. Dane w telefonie są bezpieczne.' : mailGet() ? 'Po potwierdzeniu adresu zaloguj się hasłem z rejestracji.' : 'Plan, historia i awatar wrócą od razu.') + aMail() + aPass('Hasło', 'current-password') + `<button type="button" class="afor" data-au="rst">Nie pamiętam hasła</button>` + aErr + aBtn('Zaloguj się') + (ACC && ACC.lost ? '' : `<p class="alt">Nie masz konta? <button type="button" data-au="up">Załóż konto</button></p>`),
  rst: () => aHead('Nie pamiętasz hasła?', 'Wyślę link do ustawienia nowego.') + aMail() + aErr + aBtn('Wyślij link'),
  new: () => aHead('Nowe hasło', 'Użyj hasła, którego nie masz nigdzie indziej.') + aPass('Nowe hasło', 'new-password') + aErr + aBtn('Zapisz hasło'),
  mail: () => `<div class="amid">${aIcon('mail')}${aHead('Sprawdź skrzynkę', `Otwórz link z wiadomości i wróć tutaj, a zaloguję Cię automatycznie.<br><b>${esc(AU.e)}</b>`)}<p class="await"><i class="spin"></i>Czekam na potwierdzenie</p></div>${aErr}<button type="button" class="btn sec2" data-au="resend" disabled><span>Wyślij ponownie</span></button><p class="alt">Nie ma wiadomości? Zajrzyj do spamu.<br><button type="button" data-au="up">Zmień adres</button></p>`,
  rstok: () => `<div class="amid">${aIcon('mail')}${aHead('Sprawdź skrzynkę', `Jeśli konto istnieje, link do zmiany hasła jest w drodze na<br><b>${esc(AU.e)}</b>`)}</div><button type="button" class="btn sec2" data-au="in">Wróć do logowania</button>`,
  ok: () => `<div class="amid">${aIcon('check', 'ok')}${aHead(AU.t || 'Adres potwierdzony', 'Wróć do aplikacji Trening na ekranie głównym. Możesz też zostać tutaj, w przeglądarce.')}</div><button type="button" class="btn pri" data-au="here">Kontynuuj tutaj</button>`,
  load: () => `<div class="amid"><i class="spin big"></i><p class="as">Pobieram Twoje dane</p></div>`,
  err: () => `<div class="amid">${aIcon('warn', 'warn')}${aHead('Nie udało się pobrać danych', esc(AU.t || ''))}</div><button type="button" class="btn pri" data-au="retry">Spróbuj ponownie</button><button type="button" class="btn ghost" data-au="logout">Wyloguj się</button>`
};
const ABACK = { up: 'hello', in: 'hello', rst: 'in', mail: 'up', rstok: 'in' };
function openAuth(m, o) {
  if (!CL) return; o = o || {};
  if (!AU) { const el = document.createElement('div'); el.id = 'auth'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Konto'); document.body.appendChild(el); document.documentElement.classList.add('auon'); AU = { el, x: !!o.x, e: (ACC && ACC.email) || mailGet() }; el.addEventListener('click', authClick); el.addEventListener('submit', authSubmit); el.addEventListener('input', () => { const p = $('#ac-err', AU.el); if (p) p.textContent = ''; $$('.inp.bad', AU.el).forEach((i) => i.classList.remove('bad')); }); if (o.x) requestAnimationFrame(() => el.classList.add('on')); else { el.style.transition = 'none'; el.classList.add('on'); void el.offsetWidth; el.style.transition = ''; } }
  if (o.t != null) AU.t = o.t; authDraw(m);
}
function authDraw(m) {
  const e = $('#ac-e', AU.el); if (e && !e.readOnly) AU.e = e.value.trim(); AU.m = m; pollOff(); const back = AU.x ? (m === 'rst' ? 'in' : '') : ABACK[m], form = /^(up|in|rst|new)$/.test(m);
  AU.el.className = 'on a-' + m + (AU.el.classList.contains('on') ? '' : ' in');
  AU.el.innerHTML = `<div class="ah">${back ? `<button type="button" class="icb press" data-au="${back}" aria-label="Wstecz">${icon('chevL')}</button>` : '<span></span>'}${AU.x && !/^(load|ok)$/.test(m) ? `<button type="button" class="icb press" data-au="x" aria-label="Zamknij">${icon('x')}</button>` : ''}</div><div class="asc">${form ? `<form class="aw" novalidate>${AV[m]()}</form>` : `<div class="aw">${AV[m]()}</div>`}</div>`;
  tidy(AU.el); if (m === 'mail') pollOn();
}
function closeAuth() { if (!AU) return; pollOff(); const { el } = AU; AU = null; document.documentElement.classList.remove('auon'); el.classList.remove('on'); setTimeout(() => el.remove(), 320); }
const authErr = (t, f) => { const p = $('#ac-err', AU.el); if (p) p.textContent = t; const i = f && $(f, AU.el); if (i) { i.classList.add('bad'); i.focus(); } };
const authBack = () => '?redirect_to=' + encodeURIComponent(location.origin + location.pathname);
async function authSubmit(ev) {
  ev.preventDefault(); const m = AU.m, ie = $('#ac-e', AU.el), ip = $('#ac-p', AU.el), e = ie ? ie.value.trim().toLowerCase() : '', p = ip ? ip.value : '', sb = $('[type=submit]', AU.el); if (sb.disabled) return;
  if (ie && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return authErr('Wpisz poprawny adres e-mail', '#ac-e');
  if (ip && !p) return authErr('Wpisz hasło', '#ac-p'); if ((m === 'up' || m === 'new') && p.length < 8) return authErr('Hasło musi mieć co najmniej 8 znaków', '#ac-p');
  if (m === 'up' && $('#ac-ok', AU.el).getAttribute('aria-checked') !== 'true') return authErr('Zaznacz zgodę na zapis danych');
  if (document.activeElement) document.activeElement.blur(); sb.disabled = true; sb.classList.add('busy'); AU.e = e || AU.e; const A = AU;
  try {
    if (m === 'rst') { await creq('/auth/v1/recover' + authBack(), { m: 'POST', b: { email: e } }); if (AU === A) authDraw('rstok'); return; }
    if (m === 'new') { await creq('/auth/v1/user', { m: 'PUT', b: { password: p } }, await token()); if (AU !== A) return; if (AU.rec && !standalone()) { AU.t = 'Hasło zmienione'; authDraw('ok'); } else { closeAuth(); toast('Hasło zmienione'); if (!S.prof.onb) enter(); } return; }
    const j = await creq(m === 'up' ? '/auth/v1/signup' + authBack() : '/auth/v1/token?grant_type=password', { m: 'POST', b: { email: e, password: p } }); if (AU !== A) return;
    if (!j.access_token) { if (j.identities && !j.identities.length) return authErr(CMSG.email_exists, '#ac-e'); mailSet(e); AU.pw = p; authDraw('mail'); return; }
    await signedIn(j, m);
  } catch (x) { if (AU !== A) return; if (x.code === 'email_not_confirmed') { AU.pw = p; mailSet(e); authDraw('mail'); return; } authErr(x.message, /user_already|email_ex|email_addr/.test(x.code) ? '#ac-e' : /credentials|weak|same_/.test(x.code) ? '#ac-p' : ''); }
  finally { sb.disabled = false; sb.classList.remove('busy'); }
}
async function signedIn(j, m) { const same = ACC && ACC.uid === (j.user || {}).id; setSes(j, same); if (same) delete ACC.lost; accSave(); mailSet(''); if (AU) AU.pw = ''; await enter(m === 'up' ? 'Konto założone' : 'Zalogowano'); }
async function enter(msg) { // po zalogowaniu: dane z konta, potem aplikacja albo wywiad
  const x = AU && AU.x; openAuth('load'); let er = null;
  for (let n = 0; n < 40 && cBusy; n++) await new Promise((r) => setTimeout(r, 250)); try { await cloudSync(); } catch (e) { er = e; }
  if (er && ACC && ACC.lost) { AU.x = false; authDraw('in'); return; }
  if (er && !S.prof.onb && !(ACC && ACC.sync)) { AU.t = er.message; authDraw('err'); return; } // bez danych z konta nie zaczynam wywiadu, żeby niczego nie nadpisać
  if (S.prof.onb) { if (WZ) closeWizard(); if (!x) showTab('today'); else refreshAll(); if (msg) toast(er ? 'Zalogowano. Dane pobiorę, gdy wróci sieć' : msg, er ? 'warn' : ''); } else if (!WZ) openWizard({ now: 1 });
  closeAuth();
}
async function authClick(ev) {
  const b = ev.target.closest('button'); if (!b || b.disabled || !AU) return;
  if (b.id === 'ac-s') { const i = $('#ac-p', AU.el), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.innerHTML = icon(v ? 'eyeoff' : 'eye'); b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Ukryj hasło' : 'Pokaż hasło'); return; }
  if (b.id === 'ac-ok') { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); haptic(); return; }
  const a = b.dataset.au; if (!a) return; haptic();
  if (a === 'x') closeAuth(); else if (a === 'here') { if (ACC) enter(); else closeAuth(); } else if (a === 'retry') enter(); else if (a === 'logout') { await localWipe(); }
  else if (a === 'resend') { b.disabled = true; try { await creq('/auth/v1/resend' + authBack(), { m: 'POST', b: { type: 'signup', email: AU.e } }); toast('Wysłano ponownie'); } catch (x) { if (AU) authErr(x.message); } if (AU) resendTimer(60); }
  else { if (a === 'hello' || a === 'up') mailSet(''); authDraw(a); }
}
// link z e-maila otwiera się często w Safari, a nie w aplikacji: pytam serwer, czy adres jest już potwierdzony
function pollOff() { if (!AU) return; clearInterval(AU.poll); clearInterval(AU.rs); AU.poll = AU.rs = 0; }
function resendTimer(n) { clearInterval(AU.rs); const A = AU, tick = () => { const b = AU === A && $('[data-au="resend"]', AU.el); if (!b) return clearInterval(A.rs); b.disabled = n > 0; b.firstElementChild.textContent = n > 0 ? `Wyślij ponownie za ${n} s` : 'Wyślij ponownie'; if (n-- <= 0) clearInterval(A.rs); }; tick(); A.rs = setInterval(tick, 1000); }
function pollOn() {
  resendTimer(60); const A = AU; let busy = false, n = 0; const ask = async () => { if (AU !== A || A.m !== 'mail' || busy || !A.pw || document.visibilityState !== 'visible' || n++ > 200) return; busy = true; try { const j = await creq('/auth/v1/token?grant_type=password', { m: 'POST', b: { email: A.e, password: A.pw } }); if (AU === A && A.m === 'mail') await signedIn(j, 'up'); } catch (e) { if (e.code && e.code !== 'email_not_confirmed' && e.status !== 429 && AU === A) authErr(e.message); } finally { busy = false; } };
  A.ask = ask; A.poll = setInterval(ask, 5000);
}
// ---------- pierwszy ekran po uruchomieniu ----------
function gate() {
  if (!CL) { if (!S.prof.onb) openWizard({ now: 1 }); return; }
  window.addEventListener('online', () => cloudSync().catch(() => { })); document.addEventListener('visibilitychange', () => { if (AU && AU.ask && document.visibilityState === 'visible') AU.ask(); if (ACC && !ACC.lost && S.prof.onb) { if (document.visibilityState === 'visible' || ACC.dirty) cloudSync().catch(() => { }); } });
  const q = new URLSearchParams(location.hash.slice(1)), at = q.get('access_token'), type = q.get('type'); if (at || q.get('error') || q.get('error_code')) history.replaceState(null, '', location.pathname);
  if (at) { openAuth('load'); creq('/auth/v1/user', {}, at).then((u) => { const same = ACC && ACC.uid === u.id; setSes({ access_token: at, refresh_token: q.get('refresh_token'), expires_in: q.get('expires_in'), user: u }, same); delete ACC.lost; accSave(); mailSet(''); if (type === 'recovery') { AU.rec = 1; authDraw('new'); } else if (standalone()) enter(); else authDraw('ok'); }).catch((e) => { closeAuth(); first(); toast(e.message, 'warn'); }); return; }
  first(); if (q.get('error') || q.get('error_code')) toast('Link wygasł albo był już użyty', 'warn');
}
function first() { // dotychczasowi użytkownicy wchodzą od razu; konto jest wymagane tylko od nowych
  if (S.prof.onb) { if (ACC && !ACC.lost) cloudSync().catch(() => { }); return; }
  if (ACC && !ACC.lost) enter(); else openAuth(ACC ? 'in' : mailGet() ? 'in' : 'hello');
}
const accNudge = () => (CL && !ACC && !S.prof.nacc && Object.keys(S.logs).length ? `<div class="nudge"><span class="badge xs" style="--c:var(--acc)">${icon('user')}</span><button type="button" class="dt" data-act="acc" data-m="up"><b>Zabezpiecz postępy</b><small>Załóż konto, a nic nie zginie z telefonem</small></button><button type="button" class="nx" data-act="nudgex" aria-label="Ukryj">${icon('x')}</button></div>` : '');

// ===== powiadomienia o treningu: telefon wysyła na konto listę najbliższych terminów, serwer wysyła je o czasie =====
const PUSH_LIVE = 0; // 1 po wdrożeniu cloud/powiadomienia.sql i funkcji przypomnij
const PKEY = 'plan8.push', PFN = '/functions/v1/przypomnij'; let PS = null; try { PS = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { }
const pSave = () => { try { if (PS) localStorage.setItem(PKEY, JSON.stringify(PS)); else localStorage.removeItem(PKEY); } catch (e) { } };
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), inPwa = () => navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const LEADS = { 0: 'O czasie', 15: '15 min', 30: '30 min', 60: '1 godz.', 120: '2 godz.' };
const pushItems = () => { const lead = PS ? num(PS.lead) : 30; return planned(28).map((x) => ({ at: new Date(x.t - lead * 6e4).toISOString(), k: x.d + '|' + x.s, t: x.n, b: `${lead ? 'Dziś o ' + new Date(x.t).toTimeString().slice(0, 5) : 'Czas zacząć'} · ${exCount(x.s, x.d)} ${pl(exCount(x.s, x.d), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${estMin(x.s, x.d)} min` })).filter((x) => Date.parse(x.at) > Date.now()).slice(0, 40); };
async function pushSync(force) { if (!PUSH_LIVE || !CL || !ACC || ACC.lost || !PS || !PS.ep) return false; const it = pushItems(), h = JSON.stringify(it); if (!force && PS.h === h && Date.now() - num(PS.at) < 3 * 864e5) return true; await creq('/rest/v1/rpc/push_save', { m: 'POST', b: { p_endpoint: PS.ep, p_key: PS.k, p_auth: PS.a, p_items: it } }, await token()); PS.h = h; PS.at = Date.now(); pSave(); return true; }
let pT = null; function pushDirty() { if (!PS || !PS.ep || !ACC) return; clearTimeout(pT); pT = setTimeout(() => { if (!RUN) pushSync().catch(() => { }); }, 9000); }
const unB = (s) => Uint8Array.from(atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pushOn() {
  if (await Notification.requestPermission() !== 'granted') throw new Error(isIOS ? 'Powiadomienia są zablokowane. Włącz je w Ustawieniach iPhone’a, w sekcji Powiadomienia' : 'Powiadomienia są zablokowane w ustawieniach przeglądarki');
  const reg = await navigator.serviceWorker.ready, K = await creq(PFN, {}, null); if (!K || !K.key) throw new Error('Serwer powiadomień nie odpowiada'); let s = await reg.pushManager.getSubscription(); if (s && PS && PS.vk && PS.vk !== K.key) { await s.unsubscribe(); s = null; } if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unB(K.key) });
  const j = s.toJSON(); PS = Object.assign({ lead: 30 }, PS, { ep: j.endpoint, k: j.keys.p256dh, a: j.keys.auth, vk: K.key }); pSave(); await pushSync(true);
}
async function pushOff(quiet) { const ep = PS && PS.ep; if (PS) { delete PS.ep; delete PS.h; pSave(); } try { if (ep && ACC && !ACC.lost) await creq('/rest/v1/rpc/push_off', { m: 'POST', b: { p_endpoint: ep } }, await token()); const r = pushCan() && await navigator.serviceWorker.getRegistration(), s = r && r.pushManager && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { if (!quiet) throw e; } }
function remSheet() {
  let lead = PS && PS.lead != null ? num(PS.lead) : 30, busy = 0; const sh = openSheet('', { title: 'Przypomnienia' });
  const draw = () => { const on = !!(PS && PS.ep), nx = planned(14)[0]; let why = ''; if (!CL || !ACC || ACC.lost) why = 'Powiadomienia wymagają zalogowania, bo wysyła je serwer.'; else if (isIOS && !inPwa()) why = 'Na iPhonie działają po dodaniu aplikacji do ekranu początkowego: Udostępnij, Do ekranu początkowego. Potem otwórz ją z ikony.'; else if (!pushCan()) why = 'Ta przeglądarka nie obsługuje powiadomień. Użyj kalendarza poniżej.';
    $('.sb', sh).innerHTML = `<h4 class="fl" style="margin-top:0">Ile wcześniej</h4><div class="chips">${Object.entries(LEADS).map(([v, t]) => `<button type="button" class="chip big${+v === lead ? ' on' : ''}" data-rs="lead" data-v="${v}">${t}</button>`).join('')}</div>` + (!PUSH_LIVE ? '' : `<h3 class="sec" style="font-size:16px">Powiadomienia</h3>`) + (!PUSH_LIVE ? '' : why ? `<div class="vmsg info">${icon('info')}<span>${why}</span></div>` : `<div class="list"><div class="row"><span class="dt"><b>Powiadomienie przed treningiem</b><small>${on ? (nx ? 'Następne: ' + DFULL[dowOf(nx.d)] + ', ' + new Date(nx.t - lead * 6e4).toTimeString().slice(0, 5) : 'Brak zaplanowanych treningów') : 'Przyjdzie także przy zamkniętej aplikacji'}</small></span><button type="button" class="tog${on ? ' on' : ''}" role="switch" aria-checked="${on}" aria-label="Powiadomienia" data-rs="tog"${busy ? ' disabled' : ''}></button></div></div>${on ? `<button type="button" class="btn sec2 sm2" data-rs="test" style="margin-top:10px">Wyślij próbne</button>` : ''}`) +
      `<h3 class="sec" style="font-size:16px">Kalendarz</h3><p class="lead">Treningi z 6 tygodni trafią do kalendarza w telefonie razem z alarmem. Po zmianie planu dodaj je ponownie, a stare usuń.</p><button type="button" class="btn sec2" data-rs="ics">${icon('cal')}Dodaj do kalendarza</button><p class="foot">Godziny ustawisz w Profilu, w części „Godziny i start”.</p>`; tidy(sh); };
  sh.addEventListener('click', async (e) => { const b = e.target.closest('[data-rs]'); if (!b || busy) return; const a = b.dataset.rs; haptic();
    if (a === 'lead') { lead = +b.dataset.v; if (PS || CL) { PS = Object.assign({}, PS, { lead }); pSave(); } draw(); pushSync().catch(() => { }); } else if (a === 'ics') { if (!planned(42).length) { toast('Brak zaplanowanych treningów', 'warn'); return; } await shareFile(new Blob([icsText(6, lead)], { type: 'text/calendar' }), 'treningi.ics', 'Treningi'); }
    else { busy = 1; draw(); try { if (a === 'tog') { if (PS && PS.ep) { await pushOff(); toast('Powiadomienia wyłączone'); } else { await pushOn(); toast('Powiadomienia włączone'); } } else if (a === 'test') { await creq('/rest/v1/rpc/push_test', { m: 'POST', b: { p_endpoint: PS.ep } }, await token()); toast('Próbne przyjdzie w ciągu kilku minut'); } } catch (x) { toast(x.message || 'Nie udało się', 'warn'); } busy = 0; if (document.body.contains(sh)) draw(); } });
  draw();
}

// ===== zdarzenia i start =====
async function onAct(b, e) {
  const a = b.dataset.act, d = b.dataset;
  switch (a) {
    case 'tab': closeAll(); showTab(d.t); break;
    case 'start': {
      let ds = d.ds || TODAY;
      const sid = d.sid;
      if (sid === 'mob' && ds > TODAY) ds = TODAY;
      if (isTrain(sid) && !(sid === 'ext' && ds === TODAY) && !RUN && !isDone(S.logs[logKey(sid, ds)])) {
        if (ds > TODAY) {
          const ok = await confirmDlg('Zrobić ten trening dziś?', `${TT[sid]} jest zaplanowany na ${DFULL[dowOf(ds)]}, ${dshort(ds)}. Przeniosę go na dziś, a plan tygodnia się przesunie.`, 'Przenieś na dziś');
          if (!ok) return;
          const same = monOf(parseD(ds)).getTime() === monOf(parseD(TODAY)).getTime();
          if (same) insertAt(TODAY, sid); else setOn(TODAY, sid);
          ds = TODAY; save(); refreshAll();
        } else if (ds === TODAY && sesOn(TODAY) !== sid) {
          const cur = sesOn(TODAY);
          const ok = await confirmDlg(`Zrobić dziś ${TT[sid]}?`, isTrain(cur) ? `Na dziś zaplanowany jest ${TT[cur]}. Zamienię kolejność w tym tygodniu.` : 'Dziś w planie nie ma treningu siłowego. Wstawię go na dziś i przesunę kolejne dni.', 'Tak, zaczynam');
          if (!ok) return;
          insertAt(TODAY, sid); save(); refreshAll();
        }
      }
      startRun(sid, ds);
      break;
    }
    case 'preview': openPreview(d.sid, d.ds || TODAY); break;
    case 'ex': openEx(d.id); break;
    case 'swap': swapSheet(d.sid, d.slot); break;
    case 'pick': pickSwap(d.sid, d.slot, d.id, d.ds); break;
    case 'why': { const w = b.closest('.blk').querySelector('.blkwhy'); w.classList.toggle('hide'); haptic(); break; }
    case 'day': daySheet(d.ds); break;
    case 'swapday': swapDays(d.a, d.b); save(); closeSheet(); refreshAll(); toast(`Zamieniono: ${DN[dowOf(d.a)]} ↔ ${DN[dowOf(d.b)]}`); break;
    case 'setday': {
      let dropped = null;
      if (d.s === sesOn(d.ds)) { closeSheet(); break; }
      if (isTrain(d.s)) dropped = insertAt(d.ds, d.s); else setOn(d.ds, d.s);
      save(); closeSheet(); refreshAll();
      toast(dropped ? `${TT[dropped]} wypada z tego tygodnia` : `${DN[dowOf(d.ds)]}: ${TT[d.s]}`, dropped ? 'warn' : '');
      break;
    }
    case 'exttoday': if (S.own && !S.logs[logKey('ext', TODAY)]) delete S.own[TODAY]; if (d.off) delete S.xd; else S.xd = TODAY; save(); haptic(); closeAll(); refreshAll(); window.scrollTo(0, 0); toast(d.off ? 'Usunięto z dzisiaj' : 'Trening dodany na dziś'); break;
    case 'avoid': bodySheet(d.ds || TODAY, d.m ? d.m.split(',') : null); break;
    case 'exnew': case 'exedit': case 'excopy': case 'owopen': case 'ownew': case 'owpaste': case 'owedit': case 'owfrom': case 'owcopy': case 'owgo': case 'owday': case 'owshare': case 'owdel': ownAct(a, d); break;
    case 'recov': recovSheet(); break;
    case 'plates': plateSheet(d.id || '', d.id ? suggest(d.id, '8–12').w : 0); break;
    case 'csv': csvSheet(); break;
    case 'csvout': shareFile(new Blob(['\uFEFF' + csvOut(+d.v)], { type: 'text/csv' }), (+d.v ? 'strong-' : 'treningi-') + TODAY + '.csv', 'Historia treningów'); break;
    case 'remind': remSheet(); break;
    case 'sharelog': shareCard(d.k).catch(() => toast('Nie udało się przygotować obrazu', 'warn')); break;
    case 'rest': restSheet(d.ds || TODAY); break;
    case 'restgo': {
      if (RUN && RUN.ds >= d.ds) { toast('Najpierw zakończ trwający trening', 'warn'); break; }
      if (d.k === 'shift') restShift(d.ds); else if (d.k === 'skip') restSkip(d.ds); else restBreak(d.ds, +d.n);
      save(); haptic(); closeAll(); refreshAll(); toast(d.k === 'shift' ? 'Dzień wolny, treningi przesunięte' : d.k === 'skip' ? 'Dzień wolny ustawiony' : 'Przerwa ustawiona: ' + d.n + ' dni'); break;
    }
    case 'planundo': if (undoPlan()) { closeAll(); refreshAll(); toast('Cofnięto zmianę planu'); } break;
    case 'gblock': gB = +d.b; RENDER.plan(); haptic(); break;
    case 'pset': S.prof[d.k] = d.v; if (d.k === 'abs') applyPlan(); save(); haptic(); b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (RUN) runRebuild(); break;
    case 'meas': measSheet(); break;
    case 'avatar': avatarSheet(); break;
    case 'avtime': avTimeSheet(); break;
    case 'goalview': goalSheet(); break;
    case 'psex': S.prof.sex = d.v; if (S.prof.av && /^(short|pony|bob2)$/.test(S.prof.av.style)) S.prof.av.style = d.v === 'f' ? 'bob2' : 'short'; save(); haptic(); avRefresh(); { const y = window.scrollY; RENDER.prof(); window.scrollTo(0, y); } break;
    case 'avon': S.prof.av.on = S.prof.av.on ? 0 : 1; save(); haptic(); avPrev = ' '; avRefresh(); RENDER.prof(); toast(S.prof.av.on ? 'Ćwiczenia pokazuje Twój awatar' : 'Ćwiczenia pokazuje postać standardowa'); break;
    case 'kit': kitSheet(); break;
    case 'planwhy': openSheet(whyHtml(S.plan) + auditHtml(S.plan) + `<p class="foot">Plan ułożony ${dshort(S.plan.made)}. Algorytm korzysta z publicznych wytycznych treningowych. Nie zatwierdzał go fizjoterapeuta.</p>`, { full: true, title: 'Dlaczego taki plan' }); break;
    case 'redo': if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); break; } if (!S.plan && !(await confirmDlg('Ułożyć nowy plan?', 'Twój stały plan nie zmieni się, dopóki nie zaakceptujesz nowego na końcu wywiadu. Potem też możesz do niego wrócić.', 'Zacznij wywiad'))) break; openWizard({ redo: 1 }); break;
    case 'strict': if (RUN) { toast('Najpierw zakończ trwający trening', 'warn'); break; } if (await strictPlan(true)) { refreshAll(); toast('Stały plan przywrócony'); } break;
    case 'planback': planBack(); break;
    case 'coach': coachAct(d.k); break;
    case 'focus': focusSheet(d.sid, d.ds || TODAY); break;
    case 'focfb': { const L = S.logs[d.k]; if (L && L.fo) { L.fo.fb = +d.v; save(); haptic(); const x = b.closest('.focr'); if (x) x.outerHTML = focusAsk(d.k); } break; }
    case 'abs': absSheet(d.id); break;
    case 'absgo': case 'absday': absUse(d.id, a); break;
    case 'lib': libSheet(d.id); break;
    case 'libf': LF = d.k; { const f = $('.lib-f'), x = f ? f.scrollLeft : 0; RENDER.plan(); const g = $('.lib-f'); if (g) g.scrollLeft = x; } haptic(); break;
    case 'libday': { const v = +d.d, i = LS.days.indexOf(v); if (i >= 0) LS.days.splice(i, 1); else LS.days.push(v); libDays(); haptic(); break; }
    case 'libuse': libUse(); break;
    case 'libback': baseBack(); break;
    case 'libopen': closeAll(); planSeg = 'lib'; showTab('plan'); break;
    case 'unhold': unhold(); break;
    case 'place': { const L = S.logs[logKey(d.sid, d.ds)]; if (placeOf(d.sid, d.ds) === d.v) break; if (L && setsDone(L) || RUN && RUN.sid === d.sid && RUN.ds === d.ds) { toast('Trening już trwa, miejsca nie da się zmienić', 'warn'); break; } setPlace(d.sid, d.ds, d.v); haptic(); refreshAll(); refreshPreview(); break; }
    case 'acc': closeAll(); openAuth(d.m, { x: 1 }); break;
    case 'accsync': cloudSync(true).then(() => toast('Zapisano w chmurze')).catch((x) => toast(x.message, 'warn')); break;
    case 'accout': accOut(); break;
    case 'accdel': accDel(); break;
    case 'more': if (d.k === 'r') moreR = 1 - moreR; else moreH = 1 - moreH; { const y = window.scrollY; RENDER.prog(); window.scrollTo(0, y); } break;
    case 'nudgex': S.prof.nacc = 1; save(); refreshAll(); break;
    case 'hist': histSheet(); break;
    case 'extday': extDaySheet(); break;
    case 'extset': { if (d.k) { const m = owBlock(d.ds); if (m && !RUN) { toast(m, 'warn'); break; } owSet(d.k, d.ds); } else if (S.own) delete S.own[d.ds]; } setOn(d.ds, 'ext'); save(); closeAll(); refreshAll(); toast('Dodano: ' + DFULL[dowOf(d.ds)] + ', ' + dshort(d.ds)); break;
    case 'resetday': delete S.ovr[d.ds]; if (S.own && !S.logs[logKey('ext', d.ds)]) delete S.own[d.ds]; save(); closeSheet(); refreshAll(); toast('Przywrócono domyślny dzień'); break;
    case 'skipday': S.skip[d.ds] = 1; save(); closeSheet(); refreshAll(); toast('Trening pominięty'); break;
    case 'dotoday': {
      setOn(d.ds, 'off');
      const dropped = insertAt(TODAY, d.sid);
      save(); refreshAll();
      toast(dropped ? `${TT[d.sid]} dziś, ${TT[dropped]} wypada z tygodnia` : `${TT[d.sid]} przeniesiony na dziś`);
      break;
    }
    case 'pool': {
      const L = getLog('pool', true, d.ds);
      L.fin = L.fin ? 0 : Date.now();
      if (!L.fin) delLog(logKey('pool', d.ds));
      save(); haptic(); closeAll(); refreshAll(); if (L.fin) toast('Basen zapisany');
      break;
    }
    case 'markdone': markDone(d.sid, d.ds); break;
    case 'unmark': unmark(d.sid, d.ds); break;
    case 'logview': showSummary(d.k, false); break;
    case 'dellog': {
      const ok = await confirmDlg('Usunąć trening?', 'Wszystkie serie z tego dnia znikną z historii i rekordów.', 'Usuń', true);
      if (!ok) return;
      delLog(d.k); save(); closeAll(); refreshAll(); toast('Trening usunięty');
      break;
    }
    case 'pseg': planSeg = d.k; RENDER.plan(); haptic(); break;
    case 'wprev': wOff = Math.max(-60, wOff - 1); RENDER.plan(); break;
    case 'wnext': wOff = Math.min(104, wOff + 1); RENDER.plan(); break;
    case 'simeq': SIM.eq = d.k; SIM.n = 12; drawSim(); haptic(); break;
    case 'simmore': SIM.n += 24; drawSim(); break;
    case 'libmore': libN += 60; drawLib(); break;
    case 'libe': libE = d.k; libN = 60; RENDER.lib(); break;
    case 'libg': libG = d.k; libN = 60; RENDER.lib(); if (d.top) window.scrollTo(0, 0); break;
    case 'libb': libB = d.k; libN = 60; RENDER.lib(); break;
    case 'tog': S.set[d.k] = S.set[d.k] ? 0 : 1; save(); b.classList.toggle('on', !!S.set[d.k]); b.setAttribute('aria-checked', !!S.set[d.k]); haptic(); break;
    case 'diet': dietSheet(); break;
    case 'rules': rulesSheet(); break;
    case 'export': exportData(); break;
    case 'wipe': {
      const ok = await confirmDlg('Usunąć wszystkie dane?', 'Historia treningów, waga i ustawienia znikną z tego telefonu.' + (ACC ? ' Kopia na koncie zostanie.' : '') + ' Tej operacji nie da się cofnąć.', 'Usuń wszystko', true);
      if (!ok) return;
      await localWipe();
      break;
    }
    case 'bwsave': {
      const v = num($('#bw-in').value);
      if (!v || v < 30 || v > 250) { toast('Wpisz masę w kg, np. 72,5', 'warn'); return; }
      S.body[TODAY] = Object.assign({}, S.body[TODAY], { w: v }); save(); haptic(); avRefresh(); RENDER.prog(); toast('Zapisano ' + fmt(v) + ' kg');
      break;
    }
    case 'video': openVideo(d.id); break;
    case 'mini': openRun(); break;
  }
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#run')) return;
  const b = e.target.closest('[data-act]');
  if (!b || b.dataset.act === 'close' || b.dataset.act === 'figplay' || b.dataset.act === 'figspd') return;
  onAct(b, e);
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('select[data-act="tpl"]')) { S.tpl[t.dataset.d] = t.value; save(); RENDER.plan(); toast('Zmieniono stały układ'); }
  else if (t.matches('input[data-act="start-d"]')) { if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) { S.start = t.value; save(); toast('Zmieniono początek programu'); } }
  else if (t.matches('input[data-act="time"]')) { if (/^\d{2}:\d{2}$/.test(t.value)) { S.set[t.dataset.k] = t.value; save(); } }
  else if (t.id === 'p-h') { avRefresh(); } else if (t.id === 'tw-in') { const v = num(t.value), h = num(S.prof.h) / 100; if (v && h && v / h / h < 18.5) { toast('To poniżej zdrowego zakresu dla Twojego wzrostu', 'warn'); t.value = S.prof.tw || ''; } else if (v && (v < 35 || v > 250)) { toast('Wpisz wagę w kg', 'warn'); } else { S.prof.tw = v || ''; save(); RENDER.prog(); } } else if (t.id === 'p-a') { avRefresh(); RENDER.prof(); }
  else if (t.id === 'impcsv' && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; if (f.size > 25e6) { toast('Plik jest za duży', 'warn'); return; } f.text().then((x) => { closeSheet(); importCsv(x); }).catch(() => toast('Nie udało się odczytać pliku', 'warn')); }
  else if (t.id === 'imp' && t.files && t.files[0]) { importData(t.files[0]); t.value = ''; }
});
let libT = null;
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'lib-q') { libQ = t.value; libN = 60; clearTimeout(libT); libT = setTimeout(drawLib, 120); }
  else if (t.id === 'p-h') { S.prof.h = t.value.replace(/[^\d.,]/g, ''); save(); if ($('#bmi-box')) $('#bmi-box').innerHTML = bmiHtml(); }
  else if (t.id === 'p-name' ) { S.prof.name = t.value.trim().slice(0, 24); save(); }
  else if (t.id === 'p-a') { S.prof.a = t.value.replace(/[^\d]/g, ''); save(); }
});

function broken() {
  $$('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-today'));
  $('#v-today').innerHTML = `<div class="card" style="margin-top:24px"><h3 style="margin:0 0 8px">Zapisane dane są uszkodzone</h3><p class="lead">Możesz pobrać ich kopię, a potem zacząć od nowa.</p><button type="button" class="btn sec2" data-act="export">Pobierz kopię danych</button><button type="button" class="btn dang" data-act="wipe" style="margin-top:10px">Usuń dane i uruchom od nowa</button></div>`;
}
function boot() {
  const run = $('#run');
  run.addEventListener('click', runClick);
  run.addEventListener('input', runInput);
  run.addEventListener('focusin', (e) => { const i = e.target.closest('.set input'); if (i) setTimeout(() => i.select && i.select(), 0); if (i) setTimeout(() => { if (document.activeElement === i) i.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }, 320); });
  applyPlan();
  let t = 'today';
  try { const u = JSON.parse(localStorage.getItem(KEY + '.ui') || 'null'); if (u && Date.now() - u.at < 20 * 60e3) t = u.t; } catch (e) { }
  try { showTab(t); }
  catch (e) { console.error(e); broken(); }
  if (!S.prof.onb && (Object.keys(S.logs).length || (!S.wiz && !ACC && ['body', 'ovr', 'swap'].some((k) => Object.keys(S[k]).length)))) { S.prof.onb = 1; save(); } // kto już korzystał, wchodzi od razu, bez zakładania konta
  try { restoreRun(); } catch (e) { console.error(e); localStorage.removeItem(RKEY); RUN = null; }
  // pusta pamięć podręczna: najpierw sprawdzam kopię w bazie telefonu, dopiero potem pokazuję pierwszy ekran
  const go = () => { try { gate(); } finally { const sp = $('#splash'); if (sp) requestAnimationFrame(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 450); }); } };
  if (!fresh) go(); else Promise.race([IDB.get(), new Promise((r) => setTimeout(() => r(null), 2500))]).then((txt) => { const o = txt && migrate(JSON.parse(txt)); if (o && (Object.keys(o.logs).length || Object.keys(o.body).length || o.prof.onb || o.plan || o.wiz)) { S = o; if (Object.keys(S.logs).length) S.prof.onb = 1; applyPlan(); save(); refreshAll(); if (S.prof.onb) toast('Przywrócono zapisane postępy'); } }).catch(() => { }).then(go);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const now = ymd(new Date());
    if (now !== TODAY) { TODAY = now; refreshAll(); }
    if (RUN && isStale(RUN.ds, S.logs[runKey()], RUN.t0)) { const o = RUN; endRun(); closeStale(o.ds, o.sid, o.t0); refreshAll(); }
    try { if (AC && AC.state !== 'running') AC.resume(); } catch (e) { }
    if (RUN && runEl().classList.contains('on')) requestWake();
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const had = !!navigator.serviceWorker.controller; let done = false; // nowa wersja: odśwież od razu, jeśli nic nie jest otwarte
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && !RUN && !stack.length && !WZ && !AU) { done = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
boot();

})();