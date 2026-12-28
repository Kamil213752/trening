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
const ALLS = ['A', 'B', 'C', 'D', 'dom', 'ext', 'mob', 'pool', 'off'];
const TT = { dom: 'Brzuch w domu', A: 'Trening A', B: 'Trening B', C: 'Trening C', D: 'Trening D', pool: 'Basen', off: 'Wolne', mob: 'Postawa i mobilność', ext: 'Trening dodatkowy' };
const LET = { dom: 'Br', A: 'A', B: 'B', C: 'C', D: 'D', pool: '≈', off: '–', mob: 'P', ext: '+' };
const TONE = { dom: 'abs', A: 'back', B: 'chest', C: 'arms', D: 'shoulder', pool: 'rest', off: 'rest', mob: 'legs', ext: 'acc' };
const SUB = { pool: 'Spokojnie, najlepiej na plecach · 30–45 min', off: 'Regeneracja: sen, kroki, białko' };
const DEF_TPL = { 1: 'dom', 2: 'C', 3: 'pool', 4: 'D', 5: 'pool', 6: 'A', 0: 'B' };
const GNAME = { back: 'Plecy', chest: 'Klatka', shoulder: 'Barki', arms: 'Ręce', abs: 'Brzuch', legs: 'Nogi' };
const MUS = { chest: 'klatka piersiowa', delt_f: 'przedni akton barku', delt_s: 'boczny akton barku', delt_r: 'tylny akton barku', traps: 'czworoboczny', lats: 'najszerszy grzbietu',
  erect: 'prostowniki grzbietu', biceps: 'biceps', triceps: 'triceps', forearm: 'przedramiona', abs: 'prosty brzucha', obliq: 'skośne brzucha', serr: 'zębaty przedni',
  hipflex: 'zginacze bioder', glutes: 'pośladki', gmed: 'pośladek średni', quads: 'czworogłowe uda', hams: 'tył uda', adduct: 'przywodziciele', calves: 'łydki', tib: 'przód goleni', neck: 'szyja' };
const BLK = ['warm', 'pre', 'main', 'post'];
const BICON = { warm: 'flame', pre: 'spark', main: 'gym', post: 'moon' };

// ---------- zapis: localStorage + kopia w IndexedDB ----------
const SET0 = { auto: 1, sound: 1, hint: 0, lead: 1, wake: 1, tg: '18:00', th: '20:30' };
const thisMonday = () => ymd(monOf(parseD(TODAY)));
const blank = () => ({ v: 2, start: thisMonday(), inst: TODAY, tpl: Object.assign({}, DEF_TPL), ovr: {}, skip: {}, swap: {}, logs: {}, body: {}, prof: { h: '' }, notes: {}, avoid: {}, set: Object.assign({}, SET0), bk: 0 });
function migrate(o) {
  if (!o || typeof o !== 'object' || !o.v) return null;
  const r = Object.assign(blank(), o);
  r.v = 2;
  r.tpl = Object.assign({}, DEF_TPL, o.tpl || {});
  ['ovr', 'skip', 'swap', 'logs', 'body', 'notes', 'avoid'].forEach((k) => { if (!r[k] || typeof r[k] !== 'object') r[k] = {}; });
  r.prof = Object.assign({ h: '' }, o.prof || {});
  r.set = Object.assign({}, SET0, o.set || {});
  const isDs = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  if (!isDs(r.start)) r.start = thisMonday();
  if (!isDs(r.inst) || !o.inst) r.inst = r.start;
  for (const k in r.tpl) if (!ALLS.includes(r.tpl[k])) r.tpl[k] = DEF_TPL[k];
  for (const k in r.ovr) if (!ALLS.includes(r.ovr[k])) delete r.ovr[k];
  const logs = {}; // uszkodzone wpisy historii są odrzucane zamiast wywracać aplikację
  for (const k in r.logs) {
    const L = r.logs[k];
    if (!L || typeof L !== 'object' || !isDs(L.d) || !ALLS.includes(L.s)) continue;
    if (!L.ex || typeof L.ex !== 'object') L.ex = {};
    for (const id in L.ex) if (!Array.isArray(L.ex[id])) delete L.ex[id];
    logs[k] = L;
  }
  r.logs = logs;
  for (const k in r.body) if (!r.body[k] || typeof r.body[k] !== 'object') delete r.body[k];
  for (const k in r.swap) { const sl = k.split('|')[1]; if (!P.slots[sl] || !P.slots[sl].o.some((x) => x[0] === r.swap[k])) delete r.swap[k]; }
  return r;
}
const IDB = {
  db: null,
  open() { return new Promise((res, rej) => { try { const q = indexedDB.open('plan8', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); },
  async put(v) { try { const db = this.db || (this.db = await this.open()); await new Promise((res) => { const tx = db.transaction('kv', 'readwrite'); tx.oncomplete = tx.onerror = tx.onabort = () => res(); tx.objectStore('kv').put(v, 'state'); }); } catch (e) { } },
  async get() { try { const db = this.db || (this.db = await this.open()); return await new Promise((res) => { const r = db.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); } catch (e) { return null; } }
};
let S = null;
try { S = migrate(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { S = null; }
const fresh = !S;
if (!S) S = blank();
let idbT = null, saveWarned = false, saveOff = false;
function save() {
  if (saveOff) return;
  const txt = JSON.stringify(S);
  try { localStorage.setItem(KEY, txt); } catch (e) { if (!saveWarned) { toast('Nie udało się zapisać danych w telefonie', 'warn'); saveWarned = true; } }
  clearTimeout(idbT);
  idbT = setTimeout(() => IDB.put(txt), 400);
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
const timeOf = (s) => s === 'dom' ? S.set.th : GYM.includes(s) || s === 'ext' ? S.set.tg : '';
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
  for (let i = 0; i < seq.length - 1; i++) {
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
  const w = weekNo(ds || TODAY);
  if (!w) return { w: 0, wc: 0, block: 1, name: 'Przed startem', f: 1, rir: '', desc: 'Program zaczyna się ' + dshort(S.start) + '.' };
  const wc = ((w - 1) % 8) + 1, block = Math.floor((w - 1) / 8) + 1;
  if (wc <= 2) return { w, wc, block, cyc: cycOf(block), name: 'Adaptacja', f: 0.65, rir: '3–4', desc: 'Rób ok. 2/3 serii (pozostałe są opcjonalne), zostaw 3–4 powtórzenia w zapasie i dobierz ciężary startowe.' };
  if (wc <= 5) return { w, wc, block, cyc: cycOf(block), name: 'Budowa objętości', f: 1, rir: '2–3', desc: 'Wszystkie serie, zapas 2–3 powtórzeń. Gdy zrobisz górną granicę powtórzeń we wszystkich seriach, dodaj ciężar.' };
  if (wc <= 7) return { w, wc, block, cyc: cycOf(block), name: 'Intensyfikacja', f: 1, rir: '1–2', desc: 'Najwyższe ciężary w bloku, zapas 1–2, w izolacjach ostatnia seria do 0–1.' };
  return { w, wc, block, cyc: cycOf(block), name: 'Odciążenie', f: 0.5, rir: '3–4', desc: 'Ok. połowa serii i lżejsze ciężary. Ciało nadrabia regenerację przed kolejnym blokiem.' };
}

// ---------- program: sloty, ćwiczenia, dawki ----------
const EX = (id) => P.ex[id];
const swKey = (sid, slot) => sid + '|' + slot;
const optOf = (slot, id) => P.slots[slot].o.find((o) => o[0] === id) || P.slots[slot].o[0];
function actualOf(sid, slot, ds) { const a = S.swap[swKey(sid, slot)]; const sl = P.slots[slot]; return a && sl.o.some((o) => o[0] === a) ? a : defOpt(sid, slot, ds); }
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
  const ses = P.ses[sid]; let out = [];
  if (!ses) return out;
  ds = ds || (RUN && RUN.sid === sid ? RUN.ds : TODAY);
  let g = 0;
  BLK.forEach((b) => (ses[b] || []).forEach((it) => {
    if (Array.isArray(it)) { g++; it.forEach((slot, i) => out.push({ blk: b, slot, ss: g, ssi: i, ssn: it.length })); }
    else out.push({ blk: b, slot: it, ss: 0 });
  }));
  out.forEach((it) => { it.id = actualOf(sid, it.slot, ds); it.o = optOf(it.slot, it.id); it.rest = P.slots[it.slot].rest; it.ramp = !!P.slots[it.slot].ramp; });
  const seen = new Set(); out = out.filter((it) => !seen.has(it.id) && seen.add(it.id)); // ta sama pozycja nie może wystąpić dwa razy
  out = applyAvoid(sid, ds, out);
  out.forEach((it) => tune(it, ds));
  return trimTime(out, sid);
}
// plan serii dla pozycji: rozgrzewkowe + robocze (+ opcjonalne wg fazy)
function setPlan(it, ph) {
  const e = EX(it.id), n = it.o[1];
  const req = it.blk === 'main' ? Math.max(1, Math.round(n * (ph || phase()).f * (LVF[S.prof.lvl] || 1))) : n;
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
  if (!S.logs[k] && create) S.logs[k] = { d: d || TODAY, s: sid, ex: {} };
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
  let best = null;
  for (const k in S.logs) {
    if (k === skipKey) continue;
    const L = S.logs[k], a = L.ex && L.ex[id];
    if (!a || !a.some((x) => x && x.k && !x.u)) continue;
    if (!best || L.d > best.d || (L.d === best.d && (L.st || 0) > (best.st || 0))) best = L;
  }
  return best ? { d: best.d, sets: best.ex[id].filter((x) => x && x.k && !x.u) } : null;
}
const r25 = (w) => Math.round(w / 2.5) * 2.5;
// podpowiedź ciężaru na dziś
function suggest(id, rx, skipKey) {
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
if (window.E3) E3.BODY_Q = '?v=' + P.h3;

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
            r.onsuccess = () => { if (r.result !== P.h3) { st.clear(); st.put(P.h3, 'ver'); } res(db); };
            r.onerror = () => res(db);
          } catch (e) { res(db); }
        };
        q.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  return stillDB;
}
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
  if (RUNV && RUN && runEl().classList.contains('on')) runFigure();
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
function applyVariant() { P.ses.dom = S.prof.abs === 'gym' ? GYMABS : HOME; TT.dom = S.prof.abs === 'gym' ? 'Brzuch na siłowni' : 'Brzuch w domu'; }
const rankOf = (id) => (P.rank && P.rank[id] != null ? P.rank[id] : 1);
const isGymSes = (sid) => sid !== 'mob' && !(sid === 'dom' && P.ses.dom === HOME);
// ćwiczenie domyślne: w kolejnych blokach izolacje zmieniają się na inne popularne warianty
function defOpt(sid, slot, ds) {
  const sl = P.slots[slot], b = phase(ds).block || 1;
  if (b < 2 || sl.ramp || !isGymSes(sid) || !(P.ses[sid].main || []).some((x) => [].concat(x).includes(slot))) return sl.o[0][0];
  const taken = new Set((P.ses[sid].main || []).flat().filter((x) => x !== slot).map((x) => P.slots[x].o[0][0]));
  const L = sl.o.filter((o, i) => i === 0 || (rankOf(o[0]) === 0 && !taken.has(o[0]))).slice(0, 3);
  return L[(b - 1) % L.length][0];
}
function shiftRx(rx, d) { if (!d || rx[0] === 't') return rx; const r = parseRx(rx); if (r.time) return rx; const lo = Math.max(4, r.lo + d), hi = Math.max(lo + 1, r.hi + d); return r.lo === r.hi ? String(Math.max(4, r.lo + d)) : lo + '–' + hi; }
function tune(it, ds) { // dawka wg celu i bloku
  if (it.blk !== 'main') return it;
  const e = EX(it.id), c = cycOf(phase(ds).block), g = S.prof.goal || 'masa'; let [id, n, rx] = it.o, rest = it.rest;
  if (e.t === 'kg' || e.t === 'as') {
    const strong = it.ramp, d = (strong ? (c.ramp || 0) + (g === 'sila' ? -2 : 0) : (c.reps || 0));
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
function poolFor(sid) { // zbiór ćwiczeń zastępczych: ta sama lokalizacja, popularny sprzęt
  const gym = isGymSes(sid), k = gym ? 'g' : 'h'; if (poolCache[k]) return poolCache[k];
  const out = {}; (gym ? ['A', 'B', 'C', 'D', 'ext'] : ['dom', 'mob']).forEach((s) => (s === 'dom' ? HOME.main.flat() : mainIds(s)).forEach((sl) => P.slots[sl].o.forEach((o) => { if (!out[o[0]] && (!gym || rankOf(o[0]) < 2)) out[o[0]] = { o, slot: sl }; })));
  if (gym) GYMABS.main.flat().forEach((sl) => P.slots[sl].o.forEach((o) => { if (!out[o[0]] && rankOf(o[0]) < 2) out[o[0]] = { o, slot: sl }; }));
  return (poolCache[k] = out);
}
function candidates(sid, slot, ds, m, used, count) {
  const src = P.slots[slot], pool = poolFor(sid), next = sesOn(ymd(addD(parseD(ds), 1)));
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
    const free = P.slots[it.slot].o.map((o) => o[0]).filter((id) => !used.has(id) && !hits(id, m) && (it.blk !== 'main' || !isGymSes(sid) || rankOf(id) < 2));
    if (it.blk === 'main') pick = free.find((id) => EX(id).p.some((x) => EX(it.id).p.includes(x))) || candidates(sid, it.slot, ds, m, used, count)[0] || null;
    else {
      pick = free[0] || null;
      if (!pick) for (const s of ['A', 'B', 'C', 'D', 'ext', 'dom']) { const c = (P.ses[s][it.blk] || []).flat().flatMap((sl) => P.slots[sl].o).map((o) => o[0]).find((id) => !used.has(id) && !hits(id, m) && EX(id).t === EX(it.id).t); if (c) { pick = c; break; } }
    }
    map[it.slot] = pick || '-';
    if (pick) { used.add(pick); if (it.blk === 'main') EX(pick).p.forEach((x) => { count[x] = (count[x] || 0) + 1; }); }
  });
  return map;
}
function doseFor(id, slot) { // seria i zakres ćwiczenia spoza slotu
  const own = P.slots[slot].o.find((o) => o[0] === id); if (own) return own;
  for (const sl in P.slots) { const o = P.slots[sl].o.find((x) => x[0] === id); if (o) return [id, clamp(o[1], 2, 4), o[2]]; }
  return [id, 3, EX(id).t === 'time' ? 't30' : '10–12'];
}
function setAvoid(ds, m) {
  if (!m.length) delete S.avoid[ds]; else S.avoid[ds] = { m: m.slice(), map: {} };
  for (const k in S.avoid) if (k < ymd(addD(parseD(TODAY), -30))) delete S.avoid[k];
  save(); if (RUN && RUN.ds === ds) runRebuild();
}
function applyAvoid(sid, ds, items) {
  const A = avoidOf(ds); if (!A) return items;
  if (!A.map) A.map = {};
  const v = isGymSes(sid) ? sid : sid + '-h';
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
  const lim = num(S.prof.max); if (!lim || !isTrain(sid)) return items;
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
  dragClose(ent);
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
  scrollPos[curTab] = window.scrollY;
  curTab = t;
  $$('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + t));
  $$('.tabbar button').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  RENDER[t]();
  window.scrollTo(0, keep ? scrollPos[t] || 0 : 0);
  watchTitle();
  try { localStorage.setItem(KEY + '.ui', JSON.stringify({ t, at: Date.now() })); } catch (e) { }
}
let titleIO = null;
function watchTitle() {
  const v = $('#v-' + curTab), big = v && $('.big', v), nav = $('#nav');
  $('b', nav).textContent = big ? big.textContent : '';
  if (titleIO) titleIO.disconnect();
  if (!big || !('IntersectionObserver' in window)) return;
  titleIO = new IntersectionObserver(([en]) => nav.classList.toggle('on', !en.isIntersecting), { rootMargin: `-${44 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--st')) || 0)}px 0px 0px 0px` });
  titleIO.observe(big);
}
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
    const ses = P.ses[sid], L = S.logs[logKey(sid, ds)];
    const done = L && L.fin, prog = L && !L.fin && setsDone(L) > 0;
    const tm = timeOf(sid);
    let h = `<div class="hero" style="--c:var(--${tone})"><div class="top"><div class="badge" style="--c:var(--${tone})">${LET[sid]}</div><div style="min-width:0">` +
      `<p class="k">${today ? 'Dziś' : esc(DFULL[dowOf(ds)])}${tm ? ' · ' + tm : ''}</p><h2>${esc(ses.title)}</h2></div></div>`;
    h += `<div class="meta"><span>${icon('clock')}ok. ${estMin(sid, ds)} min</span><span>${icon('gym')}${exCount(sid, ds)} ${pl(exCount(sid, ds), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</span>${sid !== 'mob' ? `<span>${icon('flame')}${esc(phase(ds).name)}</span>` : ''}</div>`;
    if (done) {
      h += `<div class="meta" style="color:var(--ok);font-weight:650"><span>${icon('check')}Ukończony · ${esc(logSummary(L))}</span></div>`;
      h += `<button type="button" class="btn sec2" data-act="logview" data-k="${logKey(sid, ds)}" style="margin-top:14px">Podsumowanie treningu</button>`;
      if (L.q) h += `<button type="button" class="btn ghost" data-act="unmark" data-sid="${sid}" data-ds="${ds}">Cofnij zaliczenie</button>`;
    } else {
      if (prog) { const pd = setsDone(L), pt = Math.max(pd, plannedSets(sid, ds)); h += `<div class="prog"><i style="width:${Math.round(pd / pt * 100)}%"></i></div>`; }
      h += `<button type="button" class="btn pri" data-act="start" data-sid="${sid}" data-ds="${ds}">${icon('play')}${prog ? 'Kontynuuj trening' : 'Rozpocznij trening'}</button>`;
      h += `<button type="button" class="btn ghost" data-act="preview" data-sid="${sid}" data-ds="${ds}">Zobacz plan treningu</button>`;
      if (ds <= TODAY) h += markBtn(sid, ds);
      if (sid !== 'mob') h += avoidLine(ds) + `<div class="twob"><button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${ds}">${icon('body')}Omiń mięśnie</button><button type="button" class="btn sec2 sm2" data-act="rest" data-ds="${ds}">${icon('moon')}Dzień wolny</button></div>`;
    }
    return h + '</div>';
  }
  const L = S.logs[logKey('pool', ds)], pdone = L && L.fin;
  let h = `<div class="hero rest"><div class="top"><div class="badge" style="--c:var(--rest)">${sid === 'pool' ? '≈' : '–'}</div><div><p class="k">${today ? 'Dziś' : esc(DFULL[dowOf(ds)])}</p><h2>${sid === 'pool' ? 'Basen' : 'Dzień wolny'}</h2></div></div>`;
  h += `<p class="meta" style="display:block">${esc(SUB[sid] || '')}</p>`;
  if (sid === 'pool') h += `<button type="button" class="btn ${pdone ? 'sec2' : 'pri'}" data-act="pool" data-ds="${ds}" style="--c:var(--abs)">${icon('check')}${pdone ? 'Basen zaliczony' : 'Oznacz basen jako zrobiony'}</button>`;
  const mL = S.logs[logKey('mob', ds)];
  h += `<button type="button" class="btn ${sid === 'pool' ? 'ghost' : 'pri'}" data-act="${mL && mL.fin ? 'logview' : 'start'}" data-sid="mob" data-ds="${ds}" data-k="${logKey('mob', ds)}" style="--c:var(--legs)">${mL && mL.fin ? 'Mobilność zrobiona · ' + esc(logSummary(mL)) : 'Postawa i mobilność · ok. ' + estMin('mob') + ' min'}</button>`;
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
    if (isTrain(s)) return `<div class="list" style="margin-top:12px"><button type="button" class="row press" data-act="preview" data-sid="${s}" data-ds="${ds}"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><span class="dt"><b>${i === 1 ? 'Jutro' : esc(DFULL[dowOf(ds)][0].toUpperCase() + DFULL[dowOf(ds)].slice(1))} · ${esc(TT[s])}</b><small>${esc(P.ses[s].title)} · ${timeOf(s)}</small></span>${icon('chev', 'chev')}</button></div>`;
  }
  return '';
}
RENDER.today = function () {
  const sid = sesOn(TODAY);
  let h = lt(dlong(TODAY), S.prof.name ? 'Cześć, ' + esc(S.prof.name) : 'Dziś', `<button type="button" class="icb press" data-act="tab" data-t="prof" aria-label="Profil">${icon('user')}</button>`);
  // trening dodatkowy ustawiony na dziś: osobna karta na górze, trening z planu zostaje pod nią
  const xt = S.xd === TODAY && sid !== 'ext';
  if (xt) { h += heroHtml(TODAY, 'ext'); if (!S.logs[logKey('ext', TODAY)]) h += `<button type="button" class="btn ghost" data-act="exttoday" data-off="1">Usuń z dzisiaj</button>`; h += `<h3 class="sec">W planie na dziś</h3>`; }
  h += heroHtml(TODAY, sid);
  if (!xt && sid !== 'ext' && !S.logs[logKey('ext', TODAY)]) h += `<button type="button" class="btn sec2" data-act="exttoday" style="margin-top:12px">+ Dodaj na dziś: plecy, brzuch i nogi</button>`;
  h += missedHtml();
  h += `<div class="sech"><h3 class="sec">Ten tydzień</h3><button type="button" class="tbtn" data-act="tab" data-t="plan">Edytuj plan</button></div>`;
  h += weekStripHtml() + phaseHtml(phase());
  if (sid !== 'ext' && !xt) h += `<h3 class="sec">Dodatkowy trening</h3>` + extCardHtml();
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
function weekListHtml(mon) {
  return '<div class="list">' + weekDates(mon).map((ds) => {
    const s = sesOn(ds), d = parseD(ds), st = dayStatus(ds), ovr = has(S.ovr, ds);
    const sub = isTrain(s) || s === 'mob' ? esc(P.ses[s].title) + (timeOf(s) ? ' · ' + timeOf(s) : '') : esc(SUB[s] || '');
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
  return '<div class="sescards">' + ['A', 'B', 'C', 'D', 'dom', 'mob'].map((s) => `<button type="button" class="sescard press" data-act="preview" data-sid="${s}" style="--c:var(--${TONE[s]})"><div class="badge s" style="--c:var(--${TONE[s]})">${LET[s]}</div><b>${esc(P.ses[s].title)}</b><small>${exCount(s)} ${pl(exCount(s), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${estMin(s)} min</small></button>`).join('') + '</div>';
}
// trening dodatkowy: karta i wybór dnia (nic nie trafia do planu samo)
function extCardHtml() {
  const L = S.logs[logKey('ext', TODAY)], fin = L && L.fin, prog = L && !fin && setsDone(L) > 0;
  const plan = Object.keys(S.ovr).filter((d) => d >= TODAY && S.ovr[d] === 'ext').sort()[0];
  const sub = fin ? 'Dziś zrobiony' : prog ? 'W trakcie' : plan ? (plan === TODAY ? 'W planie na dziś' : 'W planie: ' + DFULL[dowOf(plan)] + ', ' + dshort(plan)) : `Oszczędza ręce · ${exCount('ext')} ${pl(exCount('ext'), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} · ok. ${estMin('ext')} min`;
  return `<div class="list"><button type="button" class="row press" data-act="preview" data-sid="ext" data-ds="${TODAY}"><div class="badge s" style="--c:var(--acc)">+</div><span class="dt"><b>${esc(P.ses.ext.title)}</b><small>${sub}</small></span>${icon('chev', 'chev')}</button></div>`;
}
function extDaySheet() {
  const days = [...Array(14)].map((_, i) => ymd(addD(parseD(TODAY), i))).filter((d) => isRest(sesOn(d)) && !isDone(S.logs[logKey(sesOn(d), d)]));
  openSheet(`<p class="lead">Wybierz dzień bez treningu. Pozostałe treningi zostaną na swoich miejscach.</p>` + (days.length ? '<div class="list">' + days.map((d) => `<button type="button" class="row press" data-act="extset" data-ds="${d}"><div class="badge xs" style="--c:var(--rest)">${LET[sesOn(d)]}</div><span class="dt"><b>${d === TODAY ? 'Dziś' : esc(DFULL[dowOf(d)][0].toUpperCase() + DFULL[dowOf(d)].slice(1)) + ', ' + dshort(d)}</b><small>Zamiast: ${esc(TT[sesOn(d)])}</small></span>${icon('chev', 'chev')}</button>`).join('') + '</div>' : '<div class="empty">Brak wolnych dni w najbliższych 2 tygodniach.</div>') + `<p class="foot">Aby cofnąć, stuknij ten dzień w Planie i wybierz „Przywróć domyślny”.</p>`, { title: 'Dodaj do planu' });
}
RENDER.plan = function () {
  const mon = addD(monOf(parseD(TODAY)), wOff * 7), days = weekDates(mon);
  let h = lt('Blok ' + phase(days[0]).block + ' · tydzień ' + (phase(days[0]).wc || '–') + ' · ' + esc(phase(days[0]).name), 'Plan');
  h += `<div class="seg" role="tablist">${[['week', 'Tydzień'], ['g8', 'Rok'], ['ses', 'Treningi']].map(([k, n]) => `<button type="button" class="${planSeg === k ? 'on' : ''}" data-act="pseg" data-k="${k}">${n}</button>`).join('')}</div>`;
  if (planSeg === 'week') {
    const lab = wOff === 0 ? 'Ten tydzień' : wOff === 1 ? 'Przyszły tydzień' : wOff === -1 ? 'Poprzedni tydzień' : dshort(days[0]) + ' – ' + dshort(days[6]);
    h += `<div class="wnav" style="margin-top:16px"><button type="button" data-act="wprev" aria-label="Poprzedni tydzień">${icon('chevL')}</button><span>${lab} · ${dshort(days[0])}–${dshort(days[6])}</span><button type="button" data-act="wnext" aria-label="Następny tydzień">${icon('chev')}</button></div>`;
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
  } else {
    h += `<div style="margin-top:16px">${sesCardsHtml()}</div><h3 class="sec">Dodatkowy trening</h3>` + extCardHtml();
    h += `<p class="foot">Każdy trening ma rozgrzewkę, rozciąganie w ruchu przed częścią główną i rozciąganie statyczne na koniec. Każde ćwiczenie ma co najmniej 6 zamienników.</p>`;
  }
  $('#v-plan').innerHTML = h;
};
function daySheet(ds) {
  const s = sesOn(ds), d = parseD(ds), st = dayStatus(ds);
  let h = `<div class="inrow" style="margin-bottom:12px"><div class="badge" style="--c:var(--${TONE[s]})">${LET[s]}</div><div style="flex:1;min-width:0"><b style="display:block;font-size:17px">${esc(TT[s])}</b><small style="color:var(--t2)">${isTrain(s) || s === 'mob' ? esc(P.ses[s].title) : esc(SUB[s] || '')}</small></div>${st[1] ? `<span class="chip">${st[1]}</span>` : ''}</div>`;
  if (isTrain(s) || s === 'mob') h += `<button type="button" class="btn pri" data-act="preview" data-sid="${s}" data-ds="${ds}" style="--c:var(--${TONE[s]})">Otwórz trening</button>` + (ds > TODAY ? '' : st[0] !== 'ok' || !(S.logs[logKey(s, ds)] || {}).fin ? markBtn(s, ds) : S.logs[logKey(s, ds)].q ? `<button type="button" class="btn sec2" data-act="unmark" data-sid="${s}" data-ds="${ds}" style="margin-top:8px">Cofnij zaliczenie</button>` : '');
  else if (s === 'pool') h += `<button type="button" class="btn sec2" data-act="pool" data-ds="${ds}">${S.logs[logKey('pool', ds)] && S.logs[logKey('pool', ds)].fin ? 'Cofnij: basen zaliczony' : 'Oznacz basen jako zrobiony'}</button>`;
  if (ds >= TODAY && st[0] !== 'ok') h += (isTrain(s) ? avoidLine(ds) : '') + `<div class="twob">${isTrain(s) ? `<button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${ds}">${icon('body')}Omiń mięśnie</button>` : ''}<button type="button" class="btn sec2 sm2" data-act="rest" data-ds="${ds}">${icon('moon')}Dzień wolny</button></div>`;
  h += `<h3 class="sec" style="font-size:16px;margin-top:20px">Zamień z innym dniem</h3><div class="list">` + weekDates(monOf(d)).filter((x) => x !== ds).map((x) => {
    const o = sesOn(x);
    return `<button type="button" class="row press" data-act="swapday" data-a="${ds}" data-b="${x}"><span class="dd" style="width:34px;text-align:center;font-weight:700;color:var(--t3);font-size:13px">${DN[dowOf(x)]}</span><div class="badge xs" style="--c:var(--${TONE[o]})">${LET[o]}</div><span class="dt"><b>${esc(TT[o])}</b><small>${dshort(x)}</small></span>${icon('swap', 'chev')}</button>`;
  }).join('') + '</div>';
  h += `<h3 class="sec" style="font-size:16px">Wstaw w ten dzień</h3><p class="foot" style="margin:-4px 4px 8px">Wybrany trening trafi na ten dzień, a kolejne przesuną się do najbliższego dnia odpoczynku.</p><div class="chips">` +
    ALLS.map((o) => `<button type="button" class="chip${o === s ? ' c' : ''}" style="--c:var(--${TONE[o]})" data-act="setday" data-ds="${ds}" data-s="${o}">${esc(TT[o])}</button>`).join('') + '</div>';
  if (has(S.ovr, ds)) h += `<button type="button" class="btn ghost" data-act="resetday" data-ds="${ds}" style="margin-top:12px">Przywróć domyślny (${esc(TT[S.tpl[dowOf(ds)]])})</button>`;
  if (st[0] === 'miss') h += `<button type="button" class="btn ghost" data-act="skipday" data-ds="${ds}">Pomiń ten trening</button>`;
  openSheet(h, { title: DFULL[d.getDay()][0].toUpperCase() + DFULL[d.getDay()].slice(1) + ', ' + d.getDate() + ' ' + MN[d.getMonth()] });
}

// ===== podgląd treningu i zamienniki =====
function doseLine(it) {
  const e = EX(it.id), n = it.o[1];
  let s = (e.t === 'cardio' ? '' : n + ' × ') + rxLabel(it.o[2], e);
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
  const ses = P.ses[sid], tone = TONE[sid], ph = phase(ds || TODAY);
  let h = `<div class="inrow" style="gap:14px;margin:2px 0 10px"><div class="badge" style="--c:var(--${tone})">${LET[sid]}</div><div style="flex:1;min-width:0"><b style="display:block;font-size:19px;line-height:1.25;font-weight:750">${esc(ses.title)}</b><small style="color:var(--t2);font-size:13.5px">ok. ${estMin(sid, ds)} min · ${exCount(sid, ds)} ${pl(exCount(sid, ds), 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')} w części głównej</small></div></div>`;
  h += `<p class="lead" style="margin-bottom:6px">${esc(ses.note)}</p>`;
  if (sid !== 'mob' && ph.w) h += `<div class="chips" style="margin:8px 0 4px"><span class="chip c" style="--c:var(--acc)">${icon('flame')}Tydzień ${ph.wc} · ${esc(ph.name)}</span>${ph.rir ? `<span class="chip">Zapas ${ph.rir} powt.</span>` : ''}</div>`;
  if (sid !== 'mob') h += avoidLine(ds) + `<button type="button" class="btn sec2 sm2" data-act="avoid" data-ds="${ds}" style="margin:8px 0 4px">${icon('body')}Omiń zmęczone mięśnie</button>`;
  return h + blocksHtml(sid, ds) + `<p class="foot">Stuknij ćwiczenie, żeby zobaczyć technikę, mięśnie i film. Przycisk ${'⇄'} otwiera zamienniki.</p>`;
}
// zaliczenie całego treningu jednym stuknięciem (bez wpisywania serii)
const markBtn = (sid, ds) => `<button type="button" class="btn sec2" data-act="markdone" data-sid="${sid}" data-ds="${ds}" style="margin-top:8px">${icon('check')}Zalicz cały trening</button>`;
function markDone(sid, ds) {
  const L = getLog(sid, true, ds); L.fin = Date.now(); L.q = 1; if (L.st && ds !== TODAY) L.fin = lastActivity(L, L.st);
  if (RUN && RUN.sid === sid && RUN.ds === ds) endRun();
  save(); haptic(); closeAll(); refreshAll(); toast(TT[sid] + ' zaliczony');
}
function unmark(sid, ds) {
  const k = logKey(sid, ds), L = S.logs[k]; if (!L) return;
  if (setsDone(L)) { L.fin = 0; delete L.q; } else delete S.logs[k];
  save(); haptic(); closeAll(); refreshAll(); toast('Cofnięto zaliczenie');
}
let prevSheet = null;
function openPreview(sid, ds) {
  ds = ds || TODAY;
  const canStart = isTrain(sid) || sid === 'mob';
  const L = S.logs[logKey(sid, ds)];
  let foot = canStart ? (L && L.fin ? `<button type="button" class="btn sec2" data-act="logview" data-k="${logKey(sid, ds)}">Podsumowanie treningu</button>` : `<button type="button" class="btn pri" data-act="start" data-sid="${sid}" data-ds="${ds}" style="--c:var(--${TONE[sid]})">${icon('play')}${L && setsDone(L) ? 'Kontynuuj trening' : 'Rozpocznij trening'}</button>` + (ds <= TODAY ? markBtn(sid, ds) : '')) : '';
  if (sid === 'ext' && !(L && (L.fin || setsDone(L))) && sesOn(ds) !== 'ext') foot += `<button type="button" class="btn ghost" data-act="extday">Dodaj do planu na wybrany dzień</button>`;
  const sh = openSheet(previewBody(sid, ds), { full: true, title: TT[sid] + (ds !== TODAY ? ' · ' + dshort(ds) : ''), tone: TONE[sid], foot, onClose: () => { prevSheet = null; } });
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
  let h = `<p class="lead">${A ? 'Pokazuję tylko ćwiczenia, które omijają: ' + esc(musList(A.m)) + '.' : 'Inne ćwiczenia na te same mięśnie. Najpierw popularne maszyny, sztanga i hantle, niżej wersje na macie i z rzadszym sprzętem.'} Stuknij miniaturę, aby wybrać.</p>`;
  if (locked) h += `<div class="vmsg warn" style="margin-bottom:8px">${icon('warn')}<span>W tym treningu masz już zapisane serie tego ćwiczenia. Po zamianie zostaną w historii, a kolejne serie zapiszesz w nowym ćwiczeniu.</span></div>`;
  let cut = 0; const main = defOpt(sid, slot, ds);
  h += list.map(([id, n, rx], i) => {
    const e = EX(id), lo = rankOf(id) === 2 && !cut && i > 0 && it && it.blk === 'main'; if (lo) cut = 1;
    return (lo ? '<h4 class="optsep">Mata, gumy i rzadszy sprzęt</h4>' : '') + `<div class="opt${id === cur ? ' on' : ''}" role="button" tabindex="0" aria-pressed="${id === cur}" data-act="pick" data-sid="${sid}" data-slot="${slot}" data-id="${id}" data-ds="${ds}" style="--c:var(--${e.g})">${thumbHtml(id)}<span class="dt"><b>${esc(e.n)}</b><small>${id === main ? 'Podstawowe · ' : ''}${esc(e.eq)} · ${e.t === 'cardio' ? '' : n + ' × '}${esc(rxLabel(rx, e))}</small></span><button type="button" class="sw" data-act="ex" data-id="${id}" aria-label="Animacja i technika">${icon('info')}</button></div>`;
  }).join('');
  h += `<p class="foot">${A ? 'Ten wybór dotyczy tylko tego dnia.' : 'Wybór zapamiętuję dla tego treningu. Możesz go zmienić w każdej chwili.'}</p>`;
  openSheet(h, { title: 'Zamień ćwiczenie', onClose: after });
}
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
function bodySheet(ds) {
  const sel = new Set((avoidOf(ds) || { m: [] }).m); let V3 = null;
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

// ===== szczegóły ćwiczenia, film =====
const WHERE = {};
['domg', 'ext', 'A', 'B', 'C', 'D', 'dom', 'mob'].forEach((sid) => BLK.forEach((b) => (P.ses[sid][b] || []).forEach((it) => [].concat(it).forEach((slot) => P.slots[slot].o.forEach(([id], i) => { WHERE[id] = { sid: sid === 'domg' ? 'dom' : sid, slot, blk: b, i }; })))));
const TLAB = { kg: 'Z obciążeniem', bw: 'Masa ciała', as: 'Z asystą (kg wsparcia)', time: 'Na czas', cardio: 'Cardio' };
function exHist(id) {
  return Object.values(S.logs).filter((L) => L.ex && L.ex[id] && L.ex[id].some((x) => x && x.k && !x.u)).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.st || 0) - (a.st || 0)));
}
function openEx(id) {
  const e = EX(id), w = WHERE[id];
  let h = XS[id] ? figHtml(id, 'big') : '';
  h += `<div class="xd-h"><span class="chip c" style="--c:var(--${e.g})">${esc(GNAME[e.g])}</span><span class="chip">${esc(e.eq)}</span><span class="chip">${esc(TLAB[e.t])}</span>${e.sd ? '<span class="chip">Na każdą stronę</span>' : ''}</div>`;
  if (w) h += `<p class="foot" style="margin:6px 2px 0">W planie: <b style="color:var(--t2)">${esc(TT[w.sid])}</b> · ${esc(P.blocks[w.blk].name.toLowerCase())}${w.i ? ' · zamiennik ' + w.i : ''}</p>`;
  if (e.why) h += `<div class="note why">${icon('target')}<div><b>Po co</b>${esc(e.why)}</div></div>`;
  h += `<h3 class="sec">Mięśnie</h3>${mapHtml(e)}<div class="musl">` +
    (e.p.length ? `<div><span>Główne</span><span>${esc(musList(e.p))}</span></div>` : '') +
    (e.s.length ? `<div><span>Pomocnicze</span><span>${esc(musList(e.s))}</span></div>` : '') +
    (e.st.length ? `<div><span>Rozciągane</span><span>${esc(musList(e.st))}</span></div>` : '') + '</div>';
  h += `<h3 class="sec">Jak wykonać</h3><ol class="steps">${e.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;
  if (e.err) h += `<div class="note err">${icon('warn')}<div><b>Najczęstszy błąd</b>${esc(e.err)}</div></div>`;
  if (e.lord) h += `<div class="note lord">${icon('spine')}<div><b>Przy lordozie</b>${esc(e.lord)}</div></div>`;
  if (e.v) h += `<h3 class="sec">Film instruktażowy</h3><button type="button" class="vid press" data-act="video" data-id="${id}"><span class="vt" style="background-image:url('https://i.ytimg.com/vi/${e.v}/mqdefault.jpg')"></span><span class="dt"><b>${esc(e.vt || e.n)}</b><small>${esc(e.vc || 'YouTube')}</small></span>${icon('chev', 'chev')}</button>`;
  const hist = exHist(id);
  if (hist.length) {
    const best = hist.reduce((b, L) => { L.ex[id].forEach((x) => { if (x && x.k && !x.u && (!b || e1rm(x, e.t) > e1rm(b, e.t))) b = x; }); return b; }, null);
    h += `<h3 class="sec">Historia</h3>`;
    if (best && (e.t === 'kg' || e.t === 'as' || e.t === 'bw')) h += `<div class="note why" style="margin:0 0 10px">${icon('trophy')}<div><b>Najlepsza seria</b>${esc(setStr(best, e))}${e.t === 'kg' && num(best.w) ? ' · szacowany maks. ' + fmt(e1rm(best), 0) + ' kg' : ''}</div></div>`;
    h += '<div class="hist">' + hist.slice(0, 6).map((L) => `<div class="h"><span>${dshort(L.d)} · ${esc(TT[L.s] || '')}</span><b>${L.ex[id].filter((x) => x && x.k && !x.u).map((x) => setStr(x, e)).join(', ')}</b></div>`).join('') + '</div>';
  }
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

// ===== tryb treningu =====
let RUN = null, tickT = null, wake = null, pageIO = null;
const RKEY = KEY + '.run';
const runEl = () => $('#run');
function saveRun() { try { if (RUN) localStorage.setItem(RKEY, JSON.stringify({ sid: RUN.sid, ds: RUN.ds, page: RUN.page, rest: RUN.rest, tm: RUN.tm, t0: RUN.t0 })); else localStorage.removeItem(RKEY); } catch (e) { } }
const runLog = (create) => getLog(RUN.sid, create, RUN.ds);
const runKey = () => logKey(RUN.sid, RUN.ds);
function rowsOf(it) {
  const plan = setPlan(it, RUN.ph), L = runLog(false), arr = L && L.ex[it.id] || [];
  const rows = plan.slice();
  for (let j = plan.length; j < arr.length; j++) rows.push({ wu: 0, opt: 0, n: j - plan.filter((r) => r.wu).length + 1, extra: 1 });
  return rows;
}
function startRun(sid, ds) {
  ds = ds || TODAY;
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
  r.innerHTML = `<div class="rt"><button type="button" class="icb press" data-r="min" aria-label="Zminimalizuj trening">${icon('chevD')}</button><div class="tt"><b>${esc(P.ses[RUN.sid].title.startsWith(TT[RUN.sid]) ? P.ses[RUN.sid].title : TT[RUN.sid] + ' · ' + P.ses[RUN.sid].title)}</b><small id="r-clock" class="num">0:00</small></div><button type="button" class="fin press" data-r="finish">Zakończ</button></div>` +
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
  const sg = suggest(it.id, it.o[2], runKey());
  if (!sg.last) return `<div class="hint">${icon('info')}<span>${e.t === 'kg' ? `Pierwszy raz: dobierz ciężar, z którym zrobisz <b>${r.time ? r.sec + ' s' : r.hi + ' powt.'}</b> z zapasem ${RUN.ph.rir || '2–3'} powt.` : e.t === 'as' ? 'Dobierz wsparcie tak, żeby zrobić górny zakres powtórzeń z zapasem.' : `Cel: ${esc(rxLabel(it.o[2], e))} w każdej serii, z pełną kontrolą.`}</span></div>`;
  const last = sg.last.sets.map((x) => setStr(x, e)).join(', ');
  let tip = '';
  if (sg.back) tip = ` Po ${sg.back} dniach przerwy zacznij lżej: <b>${fmt(sg.w)} kg</b>.`;
  else if (e.t === 'kg' && sg.w) tip = sg.up ? ` Dziś spróbuj <b>${fmt(sg.w)} kg</b> — ostatnio zrobione górne zakresy.` : ` Zostań przy <b>${fmt(sg.w)} kg</b> i dobij do ${r.hi} powt.`;
  if (e.t === 'as' && sg.up) tip = ` Zmniejsz wsparcie do <b>${fmt(sg.w)} kg</b>.`;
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
  if (it.blk === 'main' && RUN.ph.rir) rxs.push(`<span>zapas <b>${RUN.ph.rir}</b></span>`);
  h += `<div class="rx">${rxs.join('')}</div>`;
  h += hintHtml(it);
  h += `<div class="tslot"></div>`;
  h += setsHtml(i);
  pg.innerHTML = h;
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
  const sg = it.blk === 'main' ? suggest(it.id, it.o[2], runKey()) : { w: 0, reps: r.time ? r.sec : r.lo };
  const hasW = e.t === 'kg' || e.t === 'as';
  const c3 = !hasW;
  let h = `<div class="sets${c3 ? ' c3' : ''}" data-i="${i}"><div class="hd"><span>Seria</span>${hasW ? `<span>${e.t === 'as' ? 'Wsparcie kg' : 'kg'}</span>` : ''}<span>${r.time ? 'Czas' + (e.sd ? ' / str.' : '') : 'Powt.' + (e.sd ? ' / str.' : '')}</span><span>✓</span></div>`;
  rows.forEach((row, j) => {
    const x = arr[j] || {}, done = !!x.k;
    const pw = row.wu ? (sg.w ? r25(sg.w * row.pct) : '') : (sg.w || '');
    const pr = row.wu ? row.reps : (r.time ? r.sec : sg.reps || r.lo);
    const lab = row.wu ? `W${j + 1}<small>wstęp</small>` : `${row.n}${row.opt ? '<small>opcja</small>' : ''}`;
    h += `<div class="set${done ? ' done' : ''}${row.wu ? ' wu' : ''}${row.opt && !done ? ' opt' : ''}" data-j="${j}"><span class="sn">${lab}</span>`;
    if (hasW) h += `<input type="text" inputmode="decimal" data-f="w" placeholder="${pw === '' ? '–' : fmt(pw)}" value="${x.w != null && x.w !== '' ? esc(fmt(num(x.w))) : ''}" aria-label="Ciężar, seria ${j + 1}">`;
    if (r.time) h += `<button type="button" class="tbtn2" data-r="tstart" data-i="${i}" data-j="${j}">${done ? mmss(num(x.r)) : icon('play') + mmss(pr)}</button>`;
    else h += `<input type="text" inputmode="numeric" data-f="r" placeholder="${pr}" value="${x.r != null && x.r !== '' ? esc(num(x.r)) : ''}" aria-label="Powtórzenia, seria ${j + 1}">`;
    h += `<button type="button" class="ck" data-r="ck" data-i="${i}" data-j="${j}" aria-label="${done ? 'Cofnij serię' : 'Seria zrobiona'}">${icon('check')}</button></div>`;
  });
  return h + `<button type="button" class="addset" data-r="add" data-i="${i}">${icon('plus')}Dodaj serię</button></div>`;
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
    cur.k = 0; delete cur.pr; save(); refreshSets(i); updProg(); haptic(); return;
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
      $('#mini-t').textContent = TT[RUN.sid] + ' · ' + EX(RUN.items[RUN.page].id).n;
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
    if (L) delete S.logs[runKey()];
    save(); endRun(); return;
  }
  const left = RUN.items.reduce((a, it) => a + Math.max(0, nextTodo(RUN.items.indexOf(it)) >= 0 ? 1 : 0), 0);
  if (left) { const ok = await confirmDlg('Zakończyć trening?', `${left} ${pl(left, 'ćwiczenie ma', 'ćwiczenia mają', 'ćwiczeń ma')} niezrobione serie. Zapiszę to, co zrobione.`, 'Zakończ'); if (!ok) return; }
  L.fin = Date.now();
  if (!L.st) L.st = RUN.t0;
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
  let h = `<div class="fin-h" style="--c:var(--${tone})"><div class="medal">${icon(fresh ? 'trophy' : 'check')}</div><h3>${fresh ? 'Świetna robota!' : esc(TT[L.s])}</h3><p>${esc(TT[L.s])} · ${dlong(L.d)}</p></div>`;
  const bare = L.q && !setsDone(L);
  if (bare) h += `<p class="lead" style="margin-top:14px;text-align:center">Trening zaliczony jednym stuknięciem, bez wpisywania serii. Liczy się w planie i w historii, ale nie zmienia rekordów ani ciężarów.</p>`;
  else h += `<div class="tiles" style="margin-top:16px"><div class="tile"><span>Czas</span><b class="num">${durMin(L)}<small>min</small></b></div><div class="tile"><span>Serie robocze</span><b class="num">${setsDone(L)}</b></div>` +
    `<div class="tile"><span>Objętość</span><b class="num">${fmt(volOf(L), 0)}<small>kg</small></b></div><div class="tile"><span>Rekordy</span><b class="num">${prs.length}</b></div></div>`;
  if (prs.length) h += `<div class="prl">${prs.map(([id, x]) => `<div>${icon('trophy')}<span style="flex:1">${esc(EX(id).n)}</span><b class="num">${esc(setStr(x, EX(id)))}</b></div>`).join('')}</div>`;
  if (!bare) h += `<h3 class="sec">Ćwiczenia</h3><div class="hist">` + Object.keys(L.ex).filter((id) => EX(id) && L.ex[id].some((x) => x && x.k)).map((id) => `<div class="h"><span>${esc(EX(id).n)}</span><b>${L.ex[id].filter((x) => x && x.k && !x.u).map((x) => setStr(x, EX(id))).join(', ') || 'rozgrzewka'}</b></div>`).join('') + '</div>';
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
    case 'info': openEx(b.dataset.id); break;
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
  else { delete S.logs[k]; save(); }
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
const isMain = (L, id) => L.s === 'ext' || L.s === 'dom' ? EXTMAIN.has(id) || (!!WHERE[id] && WHERE[id].blk === 'main') : EXTMAIN.has(id) && !WHERE[id] ? true : !!WHERE[id] && WHERE[id].blk === 'main';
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
  const x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys), pad2 = Math.max(0.5, (hi - lo) * 0.15);
  const y0 = lo - pad2, y1 = hi + pad2;
  const X = (x) => pl0 + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W - pl0 - pr), Y = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  let g = '';
  for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3; g += `<line class="gl" x1="${pl0}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="2" y="${(Y(v) + 3).toFixed(1)}">${fmt(v, 1)}</text>`; }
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
  if (cnt(mon) < 4) mon = addD(mon, -7);
  while (cnt(mon) >= 4 && n < 200) { n++; mon = addD(mon, -7); }
  return n;
}
RENDER.prog = function () {
  const logs = Object.values(S.logs).filter((L) => isTrain(L.s) && isDone(L));
  const month = TODAY.slice(0, 7);
  let h = lt('Twoje wyniki', 'Postępy');
  h += `<div class="tiles"><div class="tile"><span>Treningi</span><b class="num">${logs.length}</b><i>od początku</i></div><div class="tile"><span>W tym miesiącu</span><b class="num">${logs.filter((L) => L.d.slice(0, 7) === month).length}</b><i>treningów</i></div>` +
    `<div class="tile"><span>Tygodnie z rzędu</span><b class="num">${streak()}</b><i>min. 4 treningi</i></div><div class="tile"><span>Objętość łącznie</span><b class="num">${fmt(logs.reduce((a, L) => a + volOf(L), 0) / 1000, 1)}<small>t</small></b><i>ciężar × powtórzenia</i></div></div>`;
  // serie na partię
  const days = weekDates(monOf(parseD(TODAY))), gs = groupSets(days), GT = plannedGroupSets();
  h += `<div class="sech"><h3 class="sec">Serie w tym tygodniu</h3><span class="foot" style="margin:0">cel ▏</span></div><div class="card"><div class="bars">` + Object.keys(gs).map((g) => {
    const v = gs[g], t = GT[g] || 1, mx = Math.max(t * 1.25, v, 1);
    return `<div class="br" style="--c:var(--${g})"><span>${GNAME[g]}</span><i><b style="width:${(v / mx * 100).toFixed(1)}%"></b><u style="left:${(t / mx * 100).toFixed(1)}%"></u></i><em>${v}/${t}</em></div>`;
  }).join('') + `</div><p class="foot" style="margin:12px 0 0">Liczę serie robocze części głównej według mięśni głównych ćwiczenia. Kreska to liczba serii zaplanowana na ten tydzień (w fazie adaptacji i odciążenia jest ich mniej).</p></div>`;
  // serie tygodniowo
  const weeks = [];
  for (let w = 7; w >= 0; w--) { const m = addD(monOf(parseD(TODAY)), -7 * w), ds = weekDates(m); weeks.push([ymd(m), Object.values(S.logs).filter((L) => ds.includes(L.d)).reduce((a, L) => a + setsDone(L), 0)]); }
  const mxw = Math.max(1, ...weeks.map((w) => w[1]));
  h += `<h3 class="sec">Serie tygodniowo</h3><div class="card"><div style="display:flex;align-items:flex-end;gap:8px;height:120px">` + weeks.map(([m, v], i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end"><span class="num" style="font-size:11px;color:var(--t2);font-weight:700">${v || ''}</span><i style="display:block;width:100%;border-radius:7px;height:${Math.max(4, v / mxw * 86)}px;background:${i === 7 ? 'var(--acc)' : 'color-mix(in srgb,var(--acc) 35%,var(--s3))'}"></i><span style="font-size:10.5px;color:var(--t3);font-weight:600">${dshort(m)}</span></div>`).join('') + '</div></div>';
  // masa ciała
  const bw = S.body[TODAY] || {};
  h += `<h3 class="sec">Masa ciała</h3><div class="card"><div class="inrow"><input class="inp" id="bw-in" type="text" inputmode="decimal" placeholder="${latestBody('w') ? fmt(latestBody('w')) : 'np. 72,5'}" value="${bw.w ? esc(fmt(num(bw.w))) : ''}" aria-label="Masa ciała dziś w kg"><span style="color:var(--t2);font-weight:600">kg</span><button type="button" class="btn sm pri" data-act="bwsave">Zapisz</button></div>` +
    `<div style="margin-top:12px">${lineChart(bodyPts('w').slice(-60), 'kg', 'abs')}</div><p class="foot" style="margin:6px 0 0">Waż się rano, po toalecie, przed jedzeniem. Patrz na trend z 2–3 tygodni, nie na pojedyncze dni.</p></div>`;
  // rekordy
  const ids = {};
  logs.forEach((L) => Object.keys(L.ex || {}).forEach((id) => { const e = EX(id); if (e && isMain(L, id) && (e.t === 'kg' || e.t === 'bw' || e.t === 'as')) ids[id] = 1; }));
  const rec = Object.keys(ids).map((id) => {
    const hist = exHist(id).slice().reverse();
    const series = hist.map((L) => Math.max(...L.ex[id].filter((x) => x && x.k && !x.u).map((x) => e1rm(x, EX(id).t))));
    let best = null; hist.forEach((L) => L.ex[id].forEach((x) => { if (x && x.k && !x.u && (!best || e1rm(x, EX(id).t) > e1rm(best, EX(id).t))) best = x; }));
    return { id, best, series, last: hist.length ? hist[hist.length - 1].d : '' };
  }).sort((a, b) => (a.last < b.last ? 1 : -1));
  h += `<h3 class="sec">Rekordy</h3>` + (rec.length ? '<div class="list">' + rec.slice(0, 12).map((r) => `<button type="button" class="pr press" data-act="ex" data-id="${r.id}" style="--c:var(--${EX(r.id).g})"><span class="dt"><b>${esc(EX(r.id).n)}</b><small>${r.series.length} ${pl(r.series.length, 'trening', 'treningi', 'treningów')}</small></span>${spark(r.series.slice(-10))}<span class="v">${esc(setStr(r.best, EX(r.id)))}${EX(r.id).t === 'kg' ? `<small>maks. ok. ${fmt(e1rm(r.best), 0)} kg</small>` : ''}</span></button>`).join('') + '</div>' : `<div class="card empty">Rekordy pojawią się po pierwszych treningach.</div>`);
  // historia
  const all = Object.keys(S.logs).filter((k) => { const L = S.logs[k]; return (isTrain(L.s) || L.s === 'mob') && isDone(L); }).sort((a, b) => (S.logs[a].d < S.logs[b].d ? 1 : -1));
  h += `<h3 class="sec">Historia</h3>` + (all.length ? '<div class="list">' + all.slice(0, 40).map((k) => { const L = S.logs[k]; return `<button type="button" class="row press" data-act="logview" data-k="${esc(k)}"><div class="badge xs" style="--c:var(--${TONE[L.s]})">${LET[L.s]}</div><span class="dt"><b>${esc(TT[L.s])} · ${dshort(L.d)}</b><small>${esc(logSummary(L))}${L.fin ? '' : ' · niezakończony'}</small></span>${icon('chev', 'chev')}</button>`; }).join('') + '</div>' : `<div class="card empty">Tu zobaczysz każdy zapisany trening.</div>`);
  $('#v-prog').innerHTML = h;
};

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
  return `<div class="bmiv" style="margin-top:14px"><b class="num">${fmt(b, 1)}</b><span style="color:${col}">${lab}</span></div><div class="bmi"><i style="left:${pos.toFixed(1)}%"></i></div><div class="bmil"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>35</span></div>` +
    `<p class="foot" style="margin:10px 0 0">Prawidłowy zakres dla ${fmt(h, 0)} cm: ${fmt(lo, 1)}–${fmt(hi, 1)} kg. BMI nie odróżnia mięśni od tłuszczu, więc przy rekompozycji ważniejszy jest obwód pasa i siła na treningach.</p>`;
}
const tog = (k, lab, sub) => `<div class="row"><span class="dt"><b>${lab}</b><small>${sub}</small></span><button type="button" class="tog${S.set[k] ? ' on' : ''}" data-act="tog" data-k="${k}" role="switch" aria-checked="${!!S.set[k]}" aria-label="${esc(lab)}"></button></div>`;
RENDER.prof = function () {
  let h = lt('Ustawienia i dane', S.prof.name ? esc(S.prof.name) : 'Profil');
  h += `<div class="card"><label for="p-name">Imię lub nick</label><input class="inp" id="p-name" type="text" maxlength="24" autocomplete="given-name" value="${esc(S.prof.name || '')}" placeholder="Jak masz na imię?"></div>` + fitHtml();
  h += `<div class="card"><div class="pgrid"><div><label for="p-h">Wzrost</label><div class="inrow"><input class="inp" id="p-h" type="text" inputmode="decimal" value="${esc(S.prof.h)}" placeholder="174"><span style="color:var(--t2);font-weight:600">cm</span></div></div>` +
    `<div><label for="p-a">Wiek</label><div class="inrow"><input class="inp" id="p-a" type="text" inputmode="numeric" value="${esc(S.prof.a || '')}" placeholder="19"></div></div>` +
    `<div><label for="p-w">Masa ciała</label><div class="inrow"><input class="inp" id="p-w" type="text" inputmode="decimal" value="${latestBody('w') ? esc(fmt(latestBody('w'))) : ''}" placeholder="72"><span style="color:var(--t2);font-weight:600">kg</span></div></div></div><div id="bmi-box">${bmiHtml()}</div></div>`;
  h += `<h3 class="sec">Plan</h3><div class="list"><div class="row"><span class="dt"><b>Początek programu</b><small>Od tej daty liczę bloki po 8 tygodni</small></span><input type="date" data-act="start-d" value="${S.start}"></div>` +
    `<div class="row"><span class="dt"><b>Godzina siłowni</b><small>Treningi A, B, C, D</small></span><input type="time" data-act="time" data-k="tg" value="${esc(S.set.tg)}"></div>` +
    `<div class="row"><span class="dt"><b>Godzina treningu w domu</b><small>Brzuch bez sprzętu</small></span><input type="time" data-act="time" data-k="th" value="${esc(S.set.th)}"></div></div>`;
  h += `<h3 class="sec">Tryb treningu</h3><div class="list">` + tog('auto', 'Automatyczna przerwa', 'Odliczanie startuje po odhaczeniu serii') + tog('lead', 'Odliczanie 3, 2, 1', 'Przed seriami na czas, żeby zdążyć się ustawić') +
    tog('sound', 'Dźwięki', 'Sygnał końca przerwy i stopera') + tog('wake', 'Ekran zawsze włączony', 'Telefon nie wygasa w trakcie treningu') + '</div>';
  h += `<h3 class="sec">Wiedza</h3><div class="list"><button type="button" class="row press" data-act="diet"><span class="badge xs" style="--c:var(--chest)">${icon('food')}</span><span class="dt"><b>Odżywianie i regeneracja</b><small>Kalorie, białko, sen, kiedy korygować</small></span>${icon('chev', 'chev')}</button>` +
    `<button type="button" class="row press" data-act="rules"><span class="badge xs" style="--c:var(--abs)">${icon('spine')}</span><span class="dt"><b>Zasady planu i lordoza</b><small>Jak działa progresja, rozgrzewka i rozciąganie</small></span>${icon('chev', 'chev')}</button></div>`;
  h += `<h3 class="sec">Dane</h3><div class="list"><button type="button" class="row press" data-act="export"><span class="badge xs" style="--c:var(--back)">${icon('download')}</span><span class="dt"><b>Zapisz kopię zapasową</b><small>Plik z całą historią i ustawieniami</small></span></button>` +
    `<label class="row press" style="cursor:pointer"><span class="badge xs" style="--c:var(--arms)">${icon('upload')}</span><span class="dt"><b>Wczytaj kopię</b><small>Zastępuje dane w tym telefonie</small></span><input type="file" accept="application/json,.json" id="imp" class="sr"></label>` +
    `<button type="button" class="row press" data-act="wipe"><span class="badge xs" style="--c:var(--bad)">${icon('trash')}</span><span class="dt"><b style="color:var(--bad)">Usuń wszystkie dane</b><small>Historia, waga i ustawienia znikną z tego telefonu</small></span></button></div>`;
  h += `<p class="foot">Dane są zapisane tylko w tym telefonie (pamięć aplikacji z kopią w IndexedDB). Każda osoba, która otworzy aplikację na swoim telefonie, ma własne, oddzielne dane.</p>`;
  h += `<p class="foot">Plan treningowy ${esc(P.v)}${window.E3 && E3.MODE ? ' · postać ' + E3.MODE + (E3.MODE !== 'HD' && E3.ERR ? ' (' + esc(E3.ERR) + ')' : '') : ''} · animacje i opisy przygotowane do tego planu. Mapa mięśni na podstawie react-body-highlighter (MIT, © 2020 GV79). Plan jest ułożony na podstawie publicznych wytycznych treningowych, ale nie był zatwierdzony przez lekarza ani fizjoterapeutę. Ma charakter edukacyjny i nie zastępuje ich porady.</p>`;
  $('#v-prof').innerHTML = h;
};
function dietCalc() {
  const h = num(S.prof.h) || 174, w = latestBody('w') || 72, a = Math.round(num(S.prof.a)) || 19;
  const bmr = 10 * w + 6.25 * h - 5 * a + 5;
  const r5 = (x) => Math.round(x / 10) * 10;
  return { h, w, a, gym: r5(bmr * 1.585 * 0.9), rest: r5(bmr * 1.456 * 0.9), p: Math.round(w * 2.08 / 5) * 5, f: Math.round(w * 0.97 / 5) * 5 };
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
  let h = `<p class="lead">Rekompozycja to niewielki deficyt, ok. 10% poniżej zapotrzebowania, i dużo białka. Liczę z Twojego profilu: ${fmt(D0.h, 0)} cm, ${fmt(D0.w, 1)} kg, ${D0.a} lat (wzór Mifflina-St Jeora, 4 treningi siłowe + basen). Jeśli przez 3 tygodnie waga i pas się nie zmieniają, skoryguj według listy niżej.</p>`;
  h += `<div class="card"><div class="seg" id="dseg"><button type="button" class="on" data-d="gym">Dzień siłowni</button><button type="button" data-d="rest">Pozostałe dni</button></div><div id="donut" style="margin-top:14px">${draw()}</div></div>`;
  h += `<div class="tiles" style="margin-top:12px"><div class="tile"><span>Białko</span><b class="num">${D0.p}<small>g</small></b><i>3–4 posiłki po ${Math.round(D0.p / 4 / 5) * 5}–${Math.round(D0.p / 3 / 5) * 5} g</i></div><div class="tile"><span>Kroki</span><b class="num">8–10<small>tys.</small></b><i>dziennie</i></div><div class="tile"><span>Woda</span><b class="num">2,5–3<small>l</small></b><i>więcej w dni treningowe</i></div><div class="tile"><span>Sen</span><b class="num">7–9<small>h</small></b><i>najważniejsza regeneracja</i></div></div>`;
  h += `<h3 class="sec">Kiedy korygować</h3><div class="list">` + [['Waga rośnie ponad 0,25 kg/tydz.', 'albo rośnie pas: odejmij ok. 150 kcal.'], ['Waga spada ponad 0,5 kg/tydz.', 'albo spada siła: dodaj 150–200 kcal.'], ['Waga stoi, pas maleje', 'Nic nie zmieniaj, to jest rekompozycja.'], ['Pas stoi przez 3 tygodnie', 'Odejmij 150 kcal i dodaj 2000 kroków dziennie.']].map(([a, b]) => `<div class="row"><span class="dt"><b>${a}</b><small>${b}</small></span></div>`).join('') + '</div>';
  h += `<h3 class="sec">Regeneracja</h3><div class="list"><div class="row"><span class="dt"><b>Basen 2 razy w tygodniu</b><small>Spokojnie, najlepiej na plecach. Odciąża kręgosłup.</small></span></div><div class="row"><span class="dt"><b>Kreatyna (opcjonalnie)</b><small>Jednowodna 3–5 g dziennie, najlepiej przebadany suplement na siłę i masę.</small></span></div></div>`;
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
    S = o; applyVariant(); save(); refreshAll(); toast('Kopia wczytana');
  };
  r.readAsText(file);
}

const seg3 = (k, o, def) => `<div class="seg" style="margin:8px 0 0">${Object.entries(o).map(([v, n]) => `<button type="button" class="${(S.prof[k] || def) === v ? 'on' : ''}" data-act="pset" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
function fitHtml() {
  return `<h3 class="sec">Dopasuj do siebie</h3><div class="card fit"><label>Cel</label>${seg3('goal', { masa: 'Masa', sila: 'Siła', redukcja: 'Redukcja' }, 'masa')}` +
    `<label>Doświadczenie</label>${seg3('lvl', { start: 'Początek', mid: 'Średnie', pro: 'Duże' }, 'mid')}<label>Limit czasu treningu</label>${seg3('max', { 0: 'Brak', 45: '45', 60: '60', 75: '75 min' }, '0')}` +
    `<label>Trening brzucha</label>${seg3('abs', { home: 'W domu, mata', gym: 'Na siłowni' }, 'home')}</div><p class="foot">Cel zmienia zakresy powtórzeń i przerwy, doświadczenie liczbę serii, a limit czasu skraca trening od najmniej ważnych ćwiczeń.</p>`;
}
function onboard() {
  if (S.prof.onb || stack.length || RUN) return;
  openSheet(`<p class="lead">Ustaw aplikację pod siebie. Wszystko zmienisz później w Profilu.</p><label class="ol" for="o-name">Imię lub nick</label><input class="inp" id="o-name" type="text" maxlength="24" autocomplete="given-name" value="${esc(S.prof.name || '')}" placeholder="Jak masz na imię?">${fitHtml()}`, { title: 'Poznajmy się', foot: `<button type="button" class="btn pri" data-act="onbdone">Gotowe</button>`, onClose: () => { S.prof.onb = 1; save(); refreshAll(); } });
}
function onbDone() { S.prof.onb = 1; save(); closeAll(); refreshAll(); }

// ===== karta Ćwiczenia (biblioteka) =====
let libQ = '', libG = 'all', libB = 'all';
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const LIBB = [['all', 'Wszystkie'], ['main', 'Część główna'], ['warm', 'Rozgrzewka'], ['pre', 'Przed'], ['post', 'Rozciąganie po']];
function libList() {
  const q = norm(libQ.trim());
  return Object.keys(P.ex).filter((id) => {
    const e = P.ex[id], w = WHERE[id];
    if (!w) return false;
    if (libG !== 'all' && e.g !== libG) return false;
    if (libB !== 'all' && w.blk !== libB) return false;
    if (q && !norm(e.n + ' ' + e.eq + ' ' + musList(e.p.concat(e.s, e.st))).includes(q)) return false;
    return true;
  }).sort((a, b) => P.ex[a].n.localeCompare(P.ex[b].n, 'pl'));
}
function libRows(ids) {
  return ids.map((id) => {
    const e = P.ex[id], w = WHERE[id];
    return `<div class="exr" data-act="ex" data-id="${id}" role="button" tabindex="0">${thumbHtml(id)}<span class="dt"><b>${esc(e.n)}</b><small>${w ? esc(TT[w.sid]) + ' · ' + esc(P.blocks[w.blk].short.toLowerCase()) + (w.i ? ' · zamiennik' : '') : ''}</small></span>${icon('chev', 'chev')}</div>`;
  }).join('');
}
function drawLib() {
  const ids = libList(), box = $('#lib-res');
  if (!box) return;
  if (!ids.length) { box.innerHTML = `<div class="empty">Nic nie znaleziono. Spróbuj innej nazwy, sprzętu albo mięśnia.</div>`; return; }
  let h = `<p class="foot" style="margin:14px 4px 0">${ids.length} ${pl(ids.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</p>`;
  if (libG === 'all' && !libQ) {
    Object.keys(GNAME).forEach((g) => { const sub = ids.filter((id) => P.ex[id].g === g); if (sub.length) h += `<div class="lib-g"><h4>${GNAME[g]} · ${sub.length}</h4><div class="list">${libRows(sub)}</div></div>`; });
  } else h += `<div class="list" style="margin-top:10px">${libRows(ids)}</div>`;
  box.innerHTML = h;
  hydrateThumbs(box);
}
RENDER.lib = function () {
  let h = lt(Object.keys(WHERE).length + ' ćwiczeń z animacją 3D i filmem', 'Ćwiczenia');
  h += `<label class="search">${icon('search')}<input type="search" id="lib-q" placeholder="Szukaj: nazwa, sprzęt, mięsień" value="${esc(libQ)}" autocomplete="off" enterkeyhint="search"></label>`;
  h += `<div class="hs" style="margin-top:12px">${[['all', 'Wszystkie']].concat(Object.entries(GNAME)).map(([k, n]) => `<button type="button" class="chip${libG === k ? ' c' : ''}" style="--c:var(--${k === 'all' ? 'acc' : k})" data-act="libg" data-k="${k}">${n}</button>`).join('')}</div>`;
  h += `<div class="hs" style="margin-top:8px">${LIBB.map(([k, n]) => `<button type="button" class="chip${libB === k ? ' c' : ''}" style="--c:var(--k-${k === 'all' ? 'main' : k})" data-act="libb" data-k="${k}">${n}</button>`).join('')}</div>`;
  h += `<div id="lib-res"></div>`;
  $('#v-lib').innerHTML = h;
  drawLib();
};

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
    case 'exttoday': if (d.off) delete S.xd; else S.xd = TODAY; save(); haptic(); closeAll(); refreshAll(); window.scrollTo(0, 0); toast(d.off ? 'Usunięto z dzisiaj' : 'Trening dodany na dziś'); break;
    case 'avoid': bodySheet(d.ds || TODAY); break;
    case 'rest': restSheet(d.ds || TODAY); break;
    case 'restgo': {
      if (RUN && RUN.ds >= d.ds) { toast('Najpierw zakończ trwający trening', 'warn'); break; }
      if (d.k === 'shift') restShift(d.ds); else if (d.k === 'skip') restSkip(d.ds); else restBreak(d.ds, +d.n);
      save(); haptic(); closeAll(); refreshAll(); toast(d.k === 'shift' ? 'Dzień wolny, treningi przesunięte' : d.k === 'skip' ? 'Dzień wolny ustawiony' : 'Przerwa ustawiona: ' + d.n + ' dni'); break;
    }
    case 'planundo': if (undoPlan()) { closeAll(); refreshAll(); toast('Cofnięto zmianę planu'); } break;
    case 'gblock': gB = +d.b; RENDER.plan(); haptic(); break;
    case 'pset': S.prof[d.k] = d.v; if (d.k === 'abs') applyVariant(); save(); haptic(); b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (RUN) runRebuild(); break;
    case 'onbdone': onbDone(); break;
    case 'extday': extDaySheet(); break;
    case 'extset': setOn(d.ds, 'ext'); save(); closeAll(); refreshAll(); toast('Dodano: ' + DFULL[dowOf(d.ds)] + ', ' + dshort(d.ds)); break;
    case 'resetday': delete S.ovr[d.ds]; save(); closeSheet(); refreshAll(); toast('Przywrócono domyślny dzień'); break;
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
      if (!L.fin) delete S.logs[logKey('pool', d.ds)];
      save(); haptic(); closeAll(); refreshAll(); if (L.fin) toast('Basen zapisany');
      break;
    }
    case 'markdone': markDone(d.sid, d.ds); break;
    case 'unmark': unmark(d.sid, d.ds); break;
    case 'logview': showSummary(d.k, false); break;
    case 'dellog': {
      const ok = await confirmDlg('Usunąć trening?', 'Wszystkie serie z tego dnia znikną z historii i rekordów.', 'Usuń', true);
      if (!ok) return;
      delete S.logs[d.k]; save(); closeAll(); refreshAll(); toast('Trening usunięty');
      break;
    }
    case 'pseg': planSeg = d.k; RENDER.plan(); haptic(); break;
    case 'wprev': wOff = Math.max(-60, wOff - 1); RENDER.plan(); break;
    case 'wnext': wOff = Math.min(104, wOff + 1); RENDER.plan(); break;
    case 'libg': libG = d.k; RENDER.lib(); break;
    case 'libb': libB = d.k; RENDER.lib(); break;
    case 'tog': S.set[d.k] = S.set[d.k] ? 0 : 1; save(); b.classList.toggle('on', !!S.set[d.k]); b.setAttribute('aria-checked', !!S.set[d.k]); haptic(); break;
    case 'diet': dietSheet(); break;
    case 'rules': rulesSheet(); break;
    case 'export': exportData(); break;
    case 'wipe': {
      const ok = await confirmDlg('Usunąć wszystkie dane?', 'Historia treningów, waga i ustawienia znikną z tego telefonu. Tej operacji nie da się cofnąć.', 'Usuń wszystko', true);
      if (!ok) return;
      try { localStorage.removeItem(KEY); localStorage.removeItem(RKEY); localStorage.removeItem(KEY + '.ui'); } catch (er) { }
      await IDB.put(JSON.stringify(blank()));
      location.reload();
      break;
    }
    case 'bwsave': {
      const v = num($('#bw-in').value);
      if (!v || v < 30 || v > 250) { toast('Wpisz masę w kg, np. 72,5', 'warn'); return; }
      S.body[TODAY] = Object.assign({}, S.body[TODAY], { w: v }); save(); haptic(); RENDER.prog(); toast('Zapisano ' + fmt(v) + ' kg');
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
  else if (t.id === 'p-w') { const v = num(t.value); if (v >= 30 && v <= 250) { S.body[TODAY] = Object.assign({}, S.body[TODAY], { w: v }); save(); $('#bmi-box').innerHTML = bmiHtml(); toast('Zapisano masę ciała'); } }
  else if (t.id === 'imp' && t.files && t.files[0]) { importData(t.files[0]); t.value = ''; }
});
let libT = null;
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'lib-q') { libQ = t.value; clearTimeout(libT); libT = setTimeout(drawLib, 120); }
  else if (t.id === 'p-h') { S.prof.h = t.value.replace(/[^\d.,]/g, ''); save(); $('#bmi-box').innerHTML = bmiHtml(); }
  else if (t.id === 'p-name' || t.id === 'o-name') { S.prof.name = t.value.trim().slice(0, 24); save(); }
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
  applyVariant();
  let t = 'today';
  try { const u = JSON.parse(localStorage.getItem(KEY + '.ui') || 'null'); if (u && Date.now() - u.at < 20 * 60e3) t = u.t; } catch (e) { }
  try { showTab(t); }
  catch (e) { console.error(e); broken(); }
  finally { const sp = $('#splash'); if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 450); } }
  if (!S.prof.onb) setTimeout(onboard, 700);
  try { restoreRun(); } catch (e) { console.error(e); localStorage.removeItem(RKEY); RUN = null; }
  if (fresh) IDB.get().then((txt) => { const o = txt && migrate(JSON.parse(txt)); if (o && Object.keys(o.logs).length) { S = o; applyVariant(); save(); refreshAll(); toast('Przywrócono zapisane postępy'); } }).catch(() => { });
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
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && !RUN && !stack.length) { done = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
boot();

})();