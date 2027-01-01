if(typeof jErr !== 'function') window.jErr = () => {};   // 17.25: jurnalul lipsește? aplicația merge la fel
window.__taifas = true;   // 8.20.1: semn pentru index.html că app.js s-a încărcat
const APP_VER = '17.74.0';

/* ───────── utilitare ───────── */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let toastT;
function toast(t, ms = 2600, onTap){ const el = $('#toast'); el.textContent = t; el.classList.toggle('tap', !!onTap); el.onclick = onTap ? () => { el.textContent = ''; el.classList.remove('tap'); onTap(); } : null; clearTimeout(toastT); toastT = setTimeout(() => { el.textContent = ''; el.classList.remove('tap'); el.onclick = null; }, ms); }

/* ───────── stocare: IndexedDB, un singur depozit cheie→valoare ───────── */
/* 17.61: fiecare salvare rescria toate personajele (la 91 de personaje, câțiva MB, cu ecranul blocat). Acum se scriu doar cele schimbate, în charsD
   {rev, rows}; lista întreagă se rescrie când s-au adunat peste CHARS_D_MAX sau când ieși din aplicație. charsD e valabil doar cu semnul lui
   (crv:chars): orice scriere întreagă, din orice loc sau fereastră, îl face de prisos. */
const CHARS_D = 'charsD', CHARS_D_MAX = 8;
function charsJoin(rows, D, rev){ return Array.isArray(rows) && D && D.rows && D.rev && D.rev === rev ? rows.map(c => c && Object.hasOwn(D.rows, c.id) ? D.rows[c.id] : c) : rows; }
const LATER = {};   // 8.19: ce face fiecare sarcină de fundal cu rezultatul ei (direct sau din lotul Batch)
const DB = {
  db: null,
  restoreTask: null,
  pf: new Map(),   // 11.7: citite din timp la pornire (o singură dată)
  open(){ return new Promise((res, rej) => {
    const r = indexedDB.open('taifas2', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { this.db = r.result; for(const k of ['crv:chars', 'imeta', 'settings', 'chars', 'groups', 'feed']) this.pf.set(k, k === 'chars' ? this._chars() : this._req('readonly', s => s.get(k))); res(); };
    r.onerror = () => rej(r.error);
  }); },
  // 17.18: memoria plină nu mai trece în tăcere
  quota(e){ if(e && e.name === 'QuotaExceededError' && Date.now() - (this.quotaAt || 0) > 60e3){ this.quotaAt = Date.now(); setTimeout(() => { try{ storageFull(); }catch(x){jErr(x,'quota');} }, 0); } return e; },
  _req(mode, fn){
    if(mode === 'readwrite' && this.restoreTask){
      return this.restoreTask.then(()=>undefined,()=>this._req(mode,fn));
    }
    return new Promise((resolve,reject)=>{
      const tx = this.db.transaction('kv',mode);
      let request; try{ request = fn(tx.objectStore('kv')); }catch(e){ throw this.quota(e); }
      tx.onabort = () => reject(this.quota(tx.error) || new Error('Stocarea locală a anulat operațiunea.'));
      request.onerror = () => reject(this.quota(request.error));
      if(mode === 'readonly') request.onsuccess = () => resolve(request.result);
      else tx.oncomplete = () => resolve(request.result);
    });
  },
  // 17.61: lista personajelor = lista întreagă + cele schimbate de la ultima scriere întreagă (charsD), citite împreună
  _chars(){ return new Promise((resolve, reject) => {
    const s = this.db.transaction('kv', 'readonly').objectStore('kv'), a = s.get('chars'), d = s.get(CHARS_D), r = s.get('crv:chars');
    r.onsuccess = () => resolve(charsJoin(a.result, d.result, r.result)); a.onerror = d.onerror = r.onerror = e => reject(e.target.error);
  }); },
  get(k){ if(this.pf.has(k)){ const p = this.pf.get(k); this.pf.delete(k); return p; } if(k === 'chars') return this._chars(); return this._req('readonly', s => s.get(k)); },
  set(k, v){ this.pf.delete(k); return this._req('readwrite', s => s.put(v, k)); },
  del(k){ return this._req('readwrite', s => s.delete(k)); },
  keys(){ return this._req('readonly', s => s.getAllKeys()); },
  snapshot(){ return new Promise((resolve,reject)=>{
    const tx = this.db.transaction('kv','readonly'), rows = [];
    const request = tx.objectStore('kv').openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if(cursor){ rows.push([cursor.key,cursor.value]); cursor.continue(); }
    };
    request.onerror = () => reject(request.error);
    tx.onabort = () => reject(tx.error || Error('Citirea backup-ului a fost anulată.'));
    tx.oncomplete = () => {   // 17.61: copia de siguranță primește o singură listă, cu tot cu ultimele schimbări
      const d = rows.findIndex(r => r[0] === CHARS_D), D = d < 0 ? null : rows.splice(d, 1)[0][1], c = rows.find(r => r[0] === 'chars');
      if(D && c) c[1] = charsJoin(c[1], D, (rows.find(r => r[0] === 'crv:chars') || [])[1]);
      resolve(rows);
    };
  }); },
  clear(){ return this._req('readwrite', s => s.clear()); },
  /* Înlocuiește toate datele. 17.54: pozele din arhivă vin ca trimiteri {__lazy, r, n, type} și se scriu pe rând, în bucăți, cu progres;
     abia apoi, într-o singură tranzacție, se schimbă personajele și conversațiile și se șterge ce nu mai e. Până atunci datele vechi rămân întregi.
     Dacă se întrerupe la prima restaurare, data viitoare continuă de unde a rămas. */
  replaceAll(rows, step = () => {}){
    if(this.restoreTask) return Promise.reject(Error('O restaurare este deja în curs.'));
    const tx = fn => new Promise((ok, nu) => { const t = this.db.transaction('kv', 'readwrite'); t.oncomplete = () => ok(); t.onabort = () => nu(this.quota(t.error) || Error('Restaurarea a fost anulată.')); try{ fn(t.objectStore('kv')); }catch(e){ try{ t.abort(); }catch(x){ jErr(x, 'replaceAll'); } nu(e); } });
    const read = fn => new Promise((ok, nu) => { const q = fn(this.db.transaction('kv', 'readonly').objectStore('kv')); q.onsuccess = () => ok(q.result); q.onerror = () => nu(q.error); });
    const task = (async () => {
      const keep = new Set(rows.map(r => r[0])), had = new Set(await read(s => s.getAllKeys())), gol = !((await read(s => s.get('chars'))) || []).length, fin = [], noi = []; let bad = 0;
      const byR = new Map(), want = [], pend = (l, put) => { want.push(l); const L = byR.get(l.r) || []; L.push({n:l.n, type:l.type, put}); byR.set(l.r, L); };
      for(const [k, v] of rows){
        if(v && v.__lazy){ if(had.has(k)){ const o = await read(s => s.get(k)); if(o instanceof Blob && o.size === v.size) continue; pend(v, b => { fin.push([k, b]); }); } else pend(v, b => [k, b]); }
        else if(v && Array.isArray(v.images) && v.images.some(x => x && x.__lazy)){ const im = v.images.slice(); fin.push([k, {...v, images:im}]); im.forEach((x, i) => { if(x && x.__lazy) pend(x, b => { im[i] = b; }); }); }
        else fin.push([k, v]);
      }
      const total = want.length; let n = 0, lot = [], oct = 0; step(0, total);
      const flush = async () => { if(!lot.length) return; const L = lot; lot = []; oct = 0; await tx(s => { for(const [k, b] of L) s.put(b, k); }); for(const [k] of L) noi.push(k); };
      try{
        for(const [r, L] of byR) await r.bulk(L, async (x, bytes) => { step(++n, total); if(!bytes){ bad++; return; } const p = x.put(new Blob([bytes], {type:x.type || ''})); if(p){ lot.push(p); oct += bytes.length; if(lot.length >= 40 || oct > 16e6) await flush(); } });
        await flush(); step(total, total);
        for(const f of fin) if(f[1] && Array.isArray(f[1].images)) f[1].images = f[1].images.filter(x => !(x && x.__lazy));
        await tx(s => { for(const k of had) if(!keep.has(k)) s.delete(k); for(const [k, v] of fin) s.put(v, k); });
      }catch(e){ if(!gol) await tx(s => { for(const k of noi) s.delete(k); }).catch(x => jErr(x, 'replaceAll')); throw e; }
      this.pf.clear(); return {bad, total};
    })();
    this.restoreTask = task;
    task.catch(_je => {jErr(_je,'replaceAll'); if(this.restoreTask === task) this.restoreTask = null; });
    return task;
  }
};

/* ───────── stare ───────── */
const DEF = {
  prov:'anthropic', key:'', elKey:'', model:'claude-sonnet-5-5', think:'low',
  userName:'', userAbout:'', len:'mediu', font:16,
  imgProv:'none',
  wkSize:'768x1024',
  bkAuto:'off', talk:'nou', sugg:'off', pro:'on', feed:'text', cross:'on', socLife:'on', news:'on', socPics:'on', plans:'on', smart:'echilibrat', idSheet:'on', drafts:'on', localFix:'on', callFill:'on', voiceReal:'on', vid:'cerere', vidQ:'rapid', vidS:'auto', vidFid:'max', arc:'on', vidRep:'on', callReal:'on', callIn:'on', callSee:'on', callBarge:'on', lenAuto:'on', cacheTtl:'1h', ctxCompact:'on', fx:'on', regen3:'on', pov:'on', shotPrev:'on', sceneRef:'on', poseCheck:'on', voice:'tap', tts:'tel', theme:'dark', palette:'classic', vmsg:'rar', jrn:'on', aux:'on', ctxN:'30',
  faceFix:'on', pair:'on', bodyFix:'on', bestOf:'3', autoModel:'chat', anatomyGuard:'on', crHands:'on', autoRefs:'on', autoFull:'on', photoEngine:'creator', photoFlow:'bounded', photoModel:'klein', people:'on', typeReal:'on', chatMode:'rp', rpStyle:'open', imgCheck:'on', story:'on', sky:'on', social:'on', userBday:'', lock:'off', pushOn:false, bkEvery:'week', bkLast:0, userPhoto:'', userPhys:'', userBox:null, wkChat:'ancorat', rwKey:'', rwCap:'0.5', rwAvg:0, idBoost:'on', spont:'rar', sv:34, pIn:'', pOut:''
};
let S = {...DEF};
let chars = [];            // [{id,name,tag,photo,aspect,look,stil,persona,speech,greet,created,lastAt,last}]
let cur = null;            // personajul deschis
let chat = null;           // {msgs:[], summary:'', sumUpTo:0}
let busy = null;           // AbortController când se generează ceva
let live = null;           // {c, ch}: conversația în care se generează acum

const saveSettings = () => DB.set('settings', S);
// 10.6 (C): salvările de personaje se adună (multe pe rând = o singură scriere, la 30 ms); la ieșirea din aplicație se scriu imediat
let scPend = null;
function saveChars(){ if(!scPend){ let res, rej; const pr = new Promise((a, b) => { res = a; rej = b; }); scPend = {pr, res, rej, t:setTimeout(scFlush, 30)}; } return scPend.pr; }
let charWrite = Promise.resolve();
let savedChars = [];
/* 17.33: salvarea personajelor. Înainte, orice salvare (și după fiecare mesaj) copia, compara ca text și rescria TOATE personajele.
   Acum se copiază doar personajele schimbate; dacă nu s-a schimbat nimic, nu se scrie; iar lista din bază se recitește doar când a
   scris-o altă fereastră (semnul crv:chars nu mai e al nostru). charDisk = ce știm că e în bază. */
const CHARS_REV = 'crv:chars';
let charDisk = [], charsRev = '', charDelta = null;   // charDelta = ce e acum în charsD; null = nu se știe, deci prima scriere e întreagă
function sameDeep(a, b){
  if(a === b) return true;
  if(typeof a !== 'object' || typeof b !== 'object' || !a || !b) return a !== a && b !== b;
  if(Array.isArray(a)){ if(!Array.isArray(b) || a.length !== b.length) return false; for(let i = 0; i < a.length; i++) if(!sameDeep(a[i], b[i])) return false; return true; }
  if(a.constructor !== Object || b.constructor !== Object) return false;   // Blob, Date…: se scriu de fiecare dată
  const ka = Object.keys(a); if(ka.length !== Object.keys(b).length) return false;
  for(const k of ka) if(!Object.hasOwn(b, k) || !sameDeep(a[k], b[k])) return false;
  return true;
}
function charsKnown(rows, rev){ charDelta = null; savedChars = structuredClone(rows); charDisk = rows; charsRev = rev; }
async function writeChars(full){
  if(DB.restoreTask) throw Error('O restaurare este în curs.');
  const before = new Map(savedChars.map(c => [c.id, c]));
  const local = chars.map(c => { const p = before.get(c.id); return p && sameDeep(p, c) ? p : structuredClone(c); });
  const has = new Set(local.map(c => c.id)), dirty = local.filter(c => before.get(c.id) !== c), gone = [...before.keys()].filter(id => !has.has(id));
  full = full === true && !!(charDelta && Object.keys(charDelta).length);
  if(!dirty.length && !gone.length && !full) return;
  const rev = uid(); let written = null, delta = null;
  await new Promise((resolve, reject) => {
    const tx = DB.db.transaction('kv', 'readwrite'), store = tx.objectStore('kv'); let failure = null;
    tx.oncomplete = resolve; tx.onabort = () => reject(DB.quota(failure || tx.error) || Error('Stocarea locală a anulat operațiunea.'));
    const put = (rows, ours) => {
      try{
        const current = new Map(rows.map(c => [c.id, c]));
        for(const id of gone) current.delete(id);
        for(const row of dirty){
          const prior = before.get(row.id), old = current.get(row.id);
          if(!prior){ if(!old) current.set(row.id, row); continue; }
          if(!old) continue;   // șters în altă fereastră
          const disk = {...old};
          for(const key of new Set([...Object.keys(prior), ...Object.keys(row)])){
            if(sameDeep(prior[key], row[key])) continue;
            if(Object.hasOwn(row, key)) disk[key] = row[key]; else delete disk[key];
          }
          current.set(row.id, disk);
        }
        written = [...current.values()];
        delta = ours && charDelta && !full && !gone.length && dirty.every(r => before.has(r.id) && current.has(r.id)) ? {...charDelta, ...Object.fromEntries(dirty.map(r => [r.id, current.get(r.id)]))} : null;
        if(delta && Object.keys(delta).length <= CHARS_D_MAX) store.put({rev, rows:delta}, CHARS_D);
        else { delta = {}; store.put(written, 'chars'); store.delete(CHARS_D); }
        store.put(rev, CHARS_REV);
      }catch(e){ failure = e; tx.abort(); }
    };
    const mark = store.get(CHARS_REV);
    mark.onsuccess = () => { if((mark.result || '') === charsRev) return put(charDisk, true); const all = store.get('chars'), D = store.get(CHARS_D); D.onsuccess = () => put(charsJoin(all.result, D.result, mark.result) || []); };
  });
  savedChars = local; charDisk = written; charsRev = rev; charDelta = delta;
}
function queueCharWrite(run){
  const next = charWrite.then(run);
  charWrite = next.catch(e => jErr(e,'queueCharWrite'));
  return next;
}
function characterTransaction(keys, update){
  return new Promise((resolve, reject) => {
    if(DB.restoreTask) throw Error('O restaurare este în curs.');
    const tx = DB.db.transaction('kv', 'readwrite');
    const store = tx.objectStore('kv');
    const data = {}; if(keys.includes('chars')) keys = [...new Set([...keys, CHARS_D, CHARS_REV])];   // 17.61
    let result, failure, remaining = keys.length;
    const abort = error => {
      failure = error;
      tx.abort();
    };
    tx.onabort = () => reject(failure || tx.error || Error('Stocarea locală a anulat operațiunea.'));
    tx.oncomplete = () => resolve(result);
    for(const key of keys){
      const request = store.get(key);
      request.onsuccess = () => {
        data[key] = request.result;
        if(--remaining) return;
        if(keys.includes(CHARS_D)) data.chars = charsJoin(data.chars, data[CHARS_D], data[CHARS_REV]);
        try{ result = update(data, store, abort); }
        catch(error){ abort(error); }
      };
    }
  });
}
function scFlush(){
  const pending = scPend;
  if(!pending) return charWrite;
  scPend = null;
  clearTimeout(pending.t);
  const saved = queueCharWrite(writeChars);
  saved.then(pending.res, pending.rej);
  return saved.catch(e => jErr(e,'scFlush'));
}
async function flushCharacterEdits(){
  const pending = scPend?.pr;
  await scFlush();
  await pending;
}
addEventListener('pagehide', () => { scFlush(); });
document.addEventListener('visibilitychange', () => { if(document.hidden) scFlush().then(() => document.hidden && !DB.restoreTask ? queueCharWrite(() => writeChars(true)) : null).catch(e => jErr(e,'charsFull')); });   // 17.61: lista întreagă se scrie când nu te uiți
// 10.6 (C): formatele de dată se construiesc o dată (toLocale…String le construia la fiecare apel)
const _dtf = new Map();
function dtf(o){ const k = JSON.stringify(o); let f = _dtf.get(k); if(!f){ f = new Intl.DateTimeFormat('ro-RO', o); _dtf.set(k, f); } return f; }
function fmtD(o, x){ try{ return dtf(o).format(x); }catch(e){jErr(e,'fmtD'); return 'Invalid Date'; } }
// 12.2: setul-etalon e scos: pozele rulărilor vechi se șterg o dată (cele trecute în repere au fost copiate, rămân)
setTimeout(() => whenIdle(async () => { if(S.etalonGone) return; for(const c of chars) if(etalonOf(c).length) await etalonClear(c).catch(e => jErr(e,'pornire')); S.etalonGone = 1; saveSettings(); }, 4000, 120e3), 60e3);
// 11.7: așteaptă până nu mai atingi ecranul ~2,5 s (cel mult un minut)
const idleGate = (q = 2500) => new Promise(r => whenIdle(r, q, 60e3));
// 10.6 (C): lucrul de fundal greu (măsurători) pornește doar după câteva secunde în care nu atingi ecranul
let lastInput = 0;
for(const e of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(e, () => { lastInput = Date.now(); }, {capture:true, passive:true});
function whenIdle(fn, quiet = 4000, maxWait = 90e3){
  const t0 = Date.now(), ric = window.requestIdleCallback || (f => setTimeout(f, 50));
  const tick = () => { const q = Date.now() - lastInput; if(q >= quiet || Date.now() - t0 > maxWait) ric(() => fn(), {timeout:2000}); else setTimeout(tick, Math.max(400, quiet - q)); };
  setTimeout(tick, quiet);
}
const charById = id => chars.find(c => c.id === id) || (preKit && !preKit.dead && preKit.c.id === id ? preKit.c : undefined) || duoInner(id);   // 14.3: și al doilea personaj dintr-un duo
const duoInner = id => { if(!id) return undefined; for(const c of chars) if(c.duo && c.duo.b && !c.duo.bRef && c.duo.b.id === id) return c.duo.b; return undefined; };   // 11.6 (F1): și ciorna din creator
// fire de conversație: firul „main" păstrează cheia veche chat:<id>, celelalte chat:<id>:<fir>
const chatKey = (cid, tid) => (!tid || tid === 'main') ? 'chat:' + cid : 'chat:' + cid + ':' + tid;
function threadsOf(c){ if(!c.threads || !c.threads.length) c.threads = [{id:'main', title:'Conversația 1', lastAt:c.lastAt || 0, last:c.last || ''}]; return c.threads; }
async function loadChat(c, tid){
  const active = videoChats.get(chatKey(c.id, tid)); if(active) return active;
  const ch = await chatRead(chatKey(c.id, tid)); ch.tid = tid;   // 17.30: un singur obiect pe conversație
  // dacă aplicația s-a închis în timpul unui răspuns, mesajul rămânea „scrie…” pentru totdeauna
  if(!(live && live.c === c && live.ch && (live.ch.tid || 'main') === tid))
    for(const m of ch.msgs){ emptyCut(m); if(m.vidPending){ delete m.vidPending; delete m.vidStage; m.vidErr = m.vidJob ? 'Clipul poate fi recuperat din Runware.' : 'Generarea s-a oprit înainte de etapa recuperabilă.'; } if(m.pending || m.pendingImg){ const pic = m.pendingImg; delete m.pending; delete m.pendingImg; delete m.hold; delete m.rec; if(!m.text && !m.img) m.err = pic ? PJ_ASK : 'Oprit.'; } }
  delete ch._sumBusy;
  return ch;
}
async function saveChat(c = cur, ch = chat){
  if(!c || !ch || ch.dead || !charById(c.id)) return;      // conversație golită/ștearsă sau personaj șters: nu o mai rescriem
  delete ch._sumBusy;
  const tid = ch.tid || 'main';
  await chatWrite(chatKey(c.id, tid), ch);   // 17.30
  if(ch.dead || !charById(c.id)) return;
  const last = [...ch.msgs].reverse().find(m => (m.text || m.img) && !m.err);
  const preview = last ? (last.img && !last.text ? '📷 Poză' : (last.role === 'user' ? 'Tu: ' : '') + last.text.replace(/\*/g, '').slice(0, 90)) : '';
  const t = threadsOf(c).find(x => x.id === tid);
  if(t){ t.last = preview; t.lastAt = last ? last.ts : t.lastAt; }
  if((c.thread || 'main') === tid){ c.last = preview; c.lastAt = last ? last.ts : c.lastAt; }
  await saveChars();
}

/* ───────── imagini ───────── */
const urlCache = new Map();
const urlPend = new Map();
async function imgUrl(k){
  if(!k) return '';
  if(urlCache.has(k)){ const u = urlCache.get(k); urlCache.delete(k); urlCache.set(k, u); return u; }   // 9.13.1: ordinea = ultima folosire
  if(urlPend.has(k)) return urlPend.get(k);   // 11.7
  const pr = (async () => { const b = await DB.get(k); if(!b) return ''; const u = URL.createObjectURL(b); urlCache.set(k, u); return u; })().finally(() => urlPend.delete(k));
  urlPend.set(k, pr); return pr;
}
async function saveImg(blob){ const k = 'img:' + uid(); await DB.set(k, blob); return k; }
/* 9.13: miniaturi. În bule și la avatare se decodează o poză pe măsura ecranului (~1.300 / 192 px), nu poza întreagă (de la cameră, 10+ MP);
   poza întreagă se deschide doar când o atingi. Pozele care sunt deja la mărimea ecranului (de ex. cele generate, 768×1024) rămân întregi. Miniaturile stau în baza de date cu prefixul thm:/ths: (nu intră în backup,
   se refac singure); dimensiunile și o versiune de ~24 px (pentru locul rezervat, estompat) stau în `imeta`. */
let imeta = {}, imetaT = 0;
// pozele din bule: cât are nevoie ecranul (bula are până la ~460 px; telefonul are 2–3 pixeli fizici pe pixel) → fără pierdere vizibilă
const TH = {m:Math.min(1440, Math.max(900, Math.round(460 * (window.devicePixelRatio || 2)))), s:192, g:400};   // 11.7: g = grilele
async function imetaLoad(){ try{ imeta = (await DB.get('imeta')) || {}; }catch(e){jErr(e,'imetaLoad'); imeta = {}; } }
function imetaSave(){ clearTimeout(imetaT); imetaT = setTimeout(() => { DB.set('imeta', imeta).catch(e => jErr(e,'imetaSave')); }, 1500); }
const thKey = (t, k) => 'th' + t + ':' + k;
const thBusy = new Set();
// 9.13.1: lucrul de fundal (miniaturi, eliberarea memoriei) se face doar când telefonul e liber: nu în timpul deschiderii unui chat
//         sau al derulării (în 9.13 se făcea chiar la deschidere, pentru fiecare poză, și încetinea animația)
let busyUntil = 0; const idleQ = []; let idleOn = false;
const markBusy = (ms = 1800) => { busyUntil = Math.max(busyUntil, performance.now() + ms); };
function idleJob(fn){ idleQ.push(fn); if(!idleOn){ idleOn = true; idleTick(); } }
function idleTick(){
  const go = d => {
    if(performance.now() < busyUntil || (d && d.timeRemaining && d.timeRemaining() < 8)){ setTimeout(idleTick, 400); return; }
    const fn = idleQ.shift(); if(!fn){ idleOn = false; return; }
    Promise.resolve().then(fn).catch(e => jErr(e,'go')).finally(() => setTimeout(idleTick, 120));
  };
  if('requestIdleCallback' in window) requestIdleCallback(go, {timeout:4000}); else setTimeout(go, 300);
}
// 9.15: și fără un <img> încărcat: dimensiunile vin din fișier (decodat în afara firului principal)
function thumbsFor(k){ if(k && !thBusy.has(k) && !(imeta[k] && imeta[k].m && imeta[k].s && imeta[k].lq)) makeThumbs(k, null); }
function makeThumbs(k, im){
  if(!k || thBusy.has(k) || (im && !im.naturalWidth)) return;
  let W = im ? im.naturalWidth : 0, H = im ? im.naturalHeight : 0; thBusy.add(k);
  idleJob(async () => {
    try{
      const blob = await DB.get(k); if(!blob) return;
      if(!W){ const bm = await createImageBitmap(blob); W = bm.width; H = bm.height; bm.close(); }
      const meta = imeta[k] = imeta[k] || {}; meta.w = W; meta.h = H;
      // redimensionare în afara firului principal; fără createImageBitmap, prin canvas (ca înainte)
      const shrink = async px => {
        const s = Math.min(1, px / Math.max(W, H)), w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
        let src = null; try{ src = await createImageBitmap(blob, {resizeWidth:w, resizeHeight:h, resizeQuality:'high'}); }catch(e){jErr(e,'shrink'); src = im; } if(!src) throw new Error('fără sursă');   // nu salvăm o miniatură goală
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(src, 0, 0, w, h); if(src.close) src.close(); return cv;
      };
      if(!meta.lq) meta.lq = (await shrink(24)).toDataURL('image/jpeg', .5);
      for(const [t, px] of Object.entries(TH)){
        if(meta[t]) continue;
        if(Math.max(W, H) <= px * 1.3){ meta[t] = 'same'; continue; }   // poza e deja mică
        const cv = await shrink(px), b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .86));   // 17.69: o micșorare eșuată (memorie) lăsa coada din fundal blocată până la repornire
        if(b){ await DB.set(thKey(t, k), b); meta[t] = 1; }
      }
      imetaSave();
    }catch(e){jErr(e,'makeThumbs');} finally { thBusy.delete(k); }
  });
}
/* 17.27.3: poza rotundă e centrată pe față. Înainte se lua mijlocul imaginii: la o poză de profil din cap până în picioare rămâneau bluza și
   fusta. Locul feței vine din ce a măsurat deja telefonul (faceLoc / faceBox), fără modele încărcate la pornire și fără cost; cât nu e
   cunoscut, se arată partea de sus a pozei. */
const FACE_ROUND = '.av,.duoav img,.fx-img,.bc-img,.bc-cimg';
function faceSpot(k){
  const c = (typeof chars !== 'undefined' ? chars : []).find(x => x && x.photo === k); if(!c) return null;
  const b = c.faceLoc && c.faceLoc.k === k && c.faceLoc.b || (c.faceBox && c.faceBox.k === k && !c.faceBox.none ? c.faceBox : null);
  return b && b.w > .01 && b.h > .01 && b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.02 && b.y + b.h <= 1.02 ? b : null;
}
const faceThBusy = new Map();
async function faceThumb(k, b){
  const sig = [b.x, b.y, b.w, b.h].map(v => Math.round(v * 200)).join(','), m = imeta[k];
  if(m && m.a === sig){ const u = await imgUrl(thKey('a', k)); if(u) return u; }   // lipsește după o restaurare: se reface
  if(faceThBusy.has(k)) return faceThBusy.get(k);
  const p = (async () => {
    const blob = await DB.get(k); if(!blob) return '';
    const bm = await createImageBitmap(blob), W = bm.width, H = bm.height, side = Math.min(W, H, Math.max(b.w * W, b.h * H) * 2.1);
    const x = Math.min(Math.max(0, (b.x + b.w / 2) * W - side / 2), W - side), y = Math.min(Math.max(0, (b.y + b.h * .48) * H - side / 2), H - side);
    const o = Math.max(64, Math.min(240, Math.round(side))), cv = document.createElement('canvas'); cv.width = cv.height = o;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bm, x, y, side, side, 0, 0, o, o); bm.close();
    const out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); if(!out) return '';
    const key = thKey('a', k), old = urlCache.get(key); if(old){ URL.revokeObjectURL(old); urlCache.delete(key); }
    await DB.set(key, out); (imeta[k] = imeta[k] || {}).a = sig; imetaSave(); return imgUrl(key);
  })().catch(e => (jErr(e,'faceThumb'),'')).finally(() => faceThBusy.delete(k));
  faceThBusy.set(k, p); return p;
}
async function delImg(k){ if(!k) return; DB.del(thKey('g', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('a', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('h', k)).catch(e => jErr(e,'delImg')); for(const x of [k, thKey('a', k), thKey('m', k), thKey('s', k), thKey('g', k)]){ const u = urlCache.get(x); if(u) URL.revokeObjectURL(u); urlCache.delete(x); }
  if(imeta[k]){ delete imeta[k]; imetaSave(); } await DB.del(k); DB.del(thKey('m', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('s', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('x', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('y', k)).catch(e => jErr(e,'delImg')); DB.del(thKey('z', k)).catch(e => jErr(e,'delImg')); }
// șterge tot ce ține de un mesaj: poza, variantele ei și înregistrările vocale (fără poza de profil)
async function purgeMsg(m, c){
  const kept = new Set((c && c.keptPics || []).map(p => p.k)); if(c && c.photo) kept.add(c.photo);   // 17.30: și pozele rămase în album
  for(const k of new Set([m.img, m.reviewImg, ...(m.imgAlts || [])])) if(k && !kept.has(k)) await delImg(k).catch(e => jErr(e,'purgeMsg'));
  for(let a = 0; a < Math.max(1, (m.alts || []).length); a++) DB.del('aud:' + m.id + ':' + a).catch(e => jErr(e,'purgeMsg'));
  for(const k of new Set([m.vid, ...(m.vidAlts || []).map(x => x.k)])) if(k && !/^u:/.test(k)) await delImg(k).catch(e => jErr(e,'purgeMsg'));   // 13.5, 17.39: și celelalte clipuri
  if(m.vidJob) DB.del('vj:' + m.id).catch(e => jErr(e,'purgeMsg'));
  if(m.photoDiagnostic?.runware?.thumbs) DB.del('rt:' + m.id).catch(e => jErr(e,'purgeMsg'));   // 17.33
}
// o poză veche de profil se șterge doar dacă nu mai apare în nicio conversație
async function delPhotoIfUnused(c, k){
  if(!k || (c.keptPics || []).some(p => p.k === k)) return;
  for(const ch of await allChats(c)) if(ch.msgs.some(m => m.img === k || (m.imgAlts || []).includes(k))) return;
  await delImg(k);
}
// când se șterg mesaje de dinaintea rezumatului, rezumatul nu mai e valabil
function cutAt(ch, i){ if((ch.sumUpTo || 0) > i){ ch.sumUpTo = 0; ch.summary = ''; } if((ch.sumNextTo || 0) > i){ delete ch.sumNext; delete ch.sumNextTo; } }
/* 17.4: poza din cadru e întreagă (contain). Când rămân benzi (pillar = laterale, letter = sus/jos),
   marginea pozei se topește gradual în ambient, cu o bandă de cel mult ~3% din poză. Recalculat la redimensionare. */
const fitFrames = new Set();
function frameFitNow(frame, img){
  if(!frame.isConnected || !img.naturalWidth){ return; }
  const fw = frame.clientWidth, fh = frame.clientHeight; if(!fw || !fh) return;
  const ir = img.naturalWidth / img.naturalHeight, fr = fw / fh;
  // img ocupă tot cadrul (object-fit:contain), deci masca trebuie să înceapă la marginea pozei afișate, nu a cadrului
  let fit = 'exact', off = 0, feather = 0;
  if(ir < fr * .985){ const pw = fh * ir; fit = 'pillar'; off = (fw - pw) / 2; feather = Math.min(36, Math.max(8, pw * .045)); }
  else if(ir > fr * 1.015){ const ph = fw / ir; fit = 'letter'; off = (fh - ph) / 2; feather = Math.min(36, Math.max(8, ph * .045)); }
  frame.dataset.fit = fit; frame.style.setProperty('--fa', Math.round(off) + 'px'); frame.style.setProperty('--fb', Math.round(off + feather) + 'px');
}
function frameFit(frame, img){
  const go = () => frameFitNow(frame, img);
  if(img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, {once:true});
  fitFrames.add([frame, img]);
}
addEventListener('resize', () => { for(const it of fitFrames){ if(!it[0].isConnected){ fitFrames.delete(it); continue; } frameFitNow(it[0], it[1]); } }, {passive:true});
/* 17.4: înălțimea reală a barei de sus din chat (header + scenă + vizită) → --chtop; poza de fundal începe sub ea */
(() => { const top = document.getElementById('chTop'), v = document.getElementById('vChat'); if(!top || !v || !('ResizeObserver' in window)) return;
  new ResizeObserver(() => { const h = Math.round(top.getBoundingClientRect().height); if(h) v.style.setProperty('--chtop', h + 'px'); }).observe(top); })();
/* 17.4: în grilele de poze (album, „Vezi tot albumul”) poza rămâne întreagă (contain), iar spațiul liber din pătrat
   primește un fundal ambiental din aceeași poză, în loc de benzi plate. */
document.addEventListener('load', e => { const i = e.target; if(!(i instanceof HTMLImageElement) || !i.currentSrc) return;
  const t = i.parentElement; if(t && t.matches('.profileAlbumTiles button, .mediaTile, .pfGal > *')) t.style.setProperty('--tile-amb', `url(${JSON.stringify(i.currentSrc)})`); }, true);
/* 17.61: fundalul estompat (blur de 30–38 px pe tot ecranul) se recalcula la fiecare cadru în care se mișca ceva deasupra lui. Acum se face o dată,
   ca o imagine mică, deja estompată și închisă la culoare; pe ecran arată la fel. */
const ambMade = new Map();
async function ambOf(k, u){
  if(!u) return ''; if(ambMade.has(k)) return ambMade.get(k);
  const job = (async () => {
    const im = await loadImgEl(u), W = 180, H = Math.max(60, Math.min(400, Math.round(W * im.naturalHeight / Math.max(1, im.naturalWidth)))), a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = 45; a.height = Math.round(H / 4); const g = a.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, a.width, a.height);
    b.width = W; b.height = H; const h = b.getContext('2d'); h.filter = 'blur(13px) saturate(1.15) brightness(.58)'; h.drawImage(a, -26, -26, W + 52, H + 52);
    const out = await new Promise(r => b.toBlob(r, 'image/jpeg', .82)); return out ? URL.createObjectURL(out) : u;
  })().catch(e => { jErr(e,'ambOf'); ambMade.delete(k); return u; });
  ambMade.set(k, job); if(ambMade.size > 24){ const [old, p] = ambMade.entries().next().value; ambMade.delete(old); p.then(x => { if(x !== u && x.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(x), 60e3); }); }
  return job;
}
async function hydrate(root = document){
  await pool([...root.querySelectorAll('img[data-k]')], 6, async el => {   // 11.7: în paralel
    const k = el.dataset.k, t = el.dataset.t; if(!k) return; let u = '';
    if(el.matches(FACE_ROUND) && !el.matches('.group-profile-photo')){ el.style.objectPosition = '50% 18%'; const b = faceSpot(k); if(b) u = await faceThumb(k, b); if(u){ el.src = u; el.decoding = 'async'; el.dataset.face = '1'; el.removeAttribute('data-k'); return; } }   // 17.27.3
    if(t && imeta[k] && imeta[k][t] === 1){ u = await imgUrl(thKey(t, k)); if(!u){ delete imeta[k][t]; imetaSave(); } }   // după o restaurare, miniaturile se refac
    if(!u) u = await imgUrl(k);
    if(u && el.classList.contains('plbg')){ el.src = await ambOf(k, u); el.removeAttribute('data-k'); return; }   // 17.61
    if(t && !(imeta[k] && imeta[k][t] && imeta[k].lq)) el.addEventListener('load', () => makeThumbs(k, el), {once:true});
    if(el.classList.contains('dev')){ el.onload = () => el.classList.add('go'); }
    el.decoding = 'async';   // 9.4: decodarea pozei nu mai blochează animațiile
    if(el.classList.contains('pic')) el.loading = 'lazy';
    if(el.classList.contains('big')) el.addEventListener('load', () => { const b = el.closest('.picbox'); if(b && el.naturalWidth && !b.style.getPropertyValue('--ar')){ b.style.setProperty('--ar', (el.naturalWidth / el.naturalHeight).toFixed(4)); el.style.aspectRatio = el.naturalWidth + '/' + el.naturalHeight; } }, {once:true});   // 17.4   // 9.13.1: pozele din chat din afara ecranului se încarcă doar când ajungi la ele
    if(u) { el.src = u; const frame=el.closest('.pfHero,.hero'); if(frame && !el.closest('.pfDuoHero')){ frame.style.setProperty('--portrait-ambient', `url(${JSON.stringify(u)})`); frameFit(frame, el); } } el.removeAttribute('data-k');
  });
  const rts = [...root.querySelectorAll('img[data-rt]')]; if(rts.length) thumbsShow(rts).catch(e => jErr(e,'hydrate'));   // 17.33
  await pool([...root.querySelectorAll('[data-bgk]')], 4, async el => {
    const k = el.dataset.bgk; if(!k) return; let u = '';
    if(imeta[k] && imeta[k].m === 1){ u = await imgUrl(thKey('m', k)); if(!u){ delete imeta[k].m; imetaSave(); } }   // 9.15: fundal din miniatură
    if(!u){ u = await imgUrl(k); if(!(imeta[k] && imeta[k].m)) thumbsFor(k); }
    el.style.backgroundImage = u ? `url("${u}")` : ''; if(el.id==='chatBg'){ const am = $('#chatAmb'); if(am){ am.dataset.k = k; am.style.setProperty('--portrait-ambient', 'none'); if(u) ambOf(k, u).then(x => { if(am.dataset.k === k) am.style.setProperty('--portrait-ambient', `url(${JSON.stringify(x)})`); }); } } el.removeAttribute('data-bgk');
  });
  if(root.querySelector && root.querySelector('video.avclip')) avVideos(root);   // 12.3
  if(root.querySelector && root.querySelector('video.pvid[data-vk]')) vidHydrate(root);   // 13.5
}
function loadImgEl(src){ return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function toJpeg(file, max = 1280, q = .9){
  const u = URL.createObjectURL(file);
  try{
    const im = await loadImgEl(u);
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', q));
  } finally { URL.revokeObjectURL(u); }
}
const blobToB64 = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.onerror = () => rej(f.error); f.readAsDataURL(b); });
function b64ToBlob(b64, type = 'image/png'){ const s = atob(b64); const a = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], {type}); }
// 🖼️ avatar viu: poza mică se schimbă după momentul zilei și dispoziție (doar dacă ai generat variantele)
const AV_V = [
  ['dim', '🌅 Dimineața', 'cozy morning at home right after waking up, holding a cup of coffee, soft morning window light, relaxed sleepy smile'],
  ['zi', '☀️ Ziua', 'casual daytime outfit, natural daylight, relaxed friendly smile'],
  ['masa', '🍳 La masă', 'at home in the kitchen, sitting at the table with a cup of coffee and a plate of food, warm homey daylight, relaxed natural smile'],   // 12.3
  ['seara', '🌆 Seara', 'evening, warm golden lamp light, cozy atmosphere, gentle smile'],
  ['noapte', '🌙 Noaptea', 'late night at home, comfortable sweater, dim warm bedside lamp, soft tired expression'],
  ['vesel', '😄 Vesel', 'laughing happily, bright cheerful light, joyful expression'],
  ['trist', '😔 Pensiv', 'thoughtful pensive expression, looking slightly away from the camera, soft muted light'],
  ['drag', '🥰 Afectuos', 'a warm affectionate tender look into the camera, soft gentle smile, cozy soft warm light']];   // 12.3
function avKeyNow(c){
  // 9.27: dispoziția de acum, oriunde (din chatul deschis sau, altfel, ultima știută a personajului, din ultimele 6 ore)
  const mo = (cur === c && chat && chat.mood && chat.mood.t ? chat.mood.t : c && c.moodNow && c.moodNow.t && Date.now() - (c.moodNow.ts || 0) < 6 * 36e5 ? c.moodNow.t : '').toLowerCase();
  if(c && c.avs && c.avs.drag && /afectuos|tandr|drăgăst|dragoste|îndrăgost|romantic|duios|duioas/.test(mo)) return 'drag';   // 12.3
  if(/trist|supărat|obosit|melancol|dor|îngrijor|nervos|abătut/.test(mo)) return 'trist';
  if(/vesel|fericit|râde|entuziasm|amuzat|bine dispus|încântat|jucăuș/.test(mo)) return 'vesel';
  const h = new Date().getHours();
  if(c && c.avs && c.avs.masa && (h >= 12 && h < 14 || h === 19)) return 'masa';   // 12.3: la prânz și la cină
  return h >= 5 && h < 11 ? 'dim' : h < 17 ? 'zi' : h < 22 ? 'seara' : 'noapte';
}
function photoNow(c){
  if(!c || !c.avLive || !c.avs) return c && c.photo;
  return c.avs[avKeyNow(c)] || c.photo;
}
function avatarHTML(c, cls = 'av'){
  if(duoOn(c)) return duoAvHTML(c, cls);   // 9.64: două cercuri, câte unul pentru fiecare
  if(c && c.photo) return `<img class="${cls}" data-k="${esc(photoNow(c))}"${cls === 'av' || cls.startsWith('av"') ? ' data-t="s"' : ''} alt="">`;
  return `<span class="${cls}" style="background:${colorFor(c)}">${esc((c?.name || '?')[0].toUpperCase())}</span>`;
}
/* 9.64: avatarul pentru două personaje: două cercuri suprapuse (poza fiecăreia, dacă are, altfel inițiala în culoarea ei din chat) */
const duoPic = (c, k) => { const x = duoChar(c, k); return x && x.photo ? (k ? x.photo : photoNow(x)) : ''; };   // 14.3
const duoNm = (c, k) => (k ? (duoB(c) || {}).name : c.duo.aRef ? (duoA(c) || {}).name : c.duo.a.name) || '?';
function duoOne(c, k, view){
  const src = duoPic(c, k);
  return src ? `<img data-k="${esc(src)}" data-t="s"${view ? ` data-view="${esc(src)}"` : ''} alt="">` : `<i style="background:${k ? 'linear-gradient(135deg,#2f8fd8,#1c5a8c)' : colorFor(c)}">${esc(duoNm(c, k)[0].toUpperCase())}</i>`;
}
// 9.64: fundalul cardurilor (Acasă) pentru două personaje: două jumătăți, câte una pentru fiecare
function duoHalves(c, cls = 'ph', t = 'm'){
  return `<div class="${cls} duofill">${[0, 1].map(k => `<div class="dh" style="background:${k ? 'linear-gradient(135deg,#2f8fd8,#1c5a8c)' : colorFor(c)}">${duoPic(c, k) ? `<img data-k="${esc(duoPic(c, k))}" data-t="${t}" alt="">` : `<span>${esc(duoNm(c, k)[0].toUpperCase())}</span>`}</div>`).join('')}</div>`;
}
function duoAvHTML(c, cls){ return `<span class="duoav ${cls}" title="${esc(c.name)}">${duoOne(c, 0)}${duoOne(c, 1)}</span>`; }
function colorFor(c){ let h = 0; for(const ch of (c?.id || 'x')) h = (h * 31 + ch.charCodeAt(0)) % 360; return `linear-gradient(135deg,hsl(${h} 55% 38%),hsl(${(h + 50) % 360} 55% 28%))`; }

/* ───────── text: formatare ───────── */
// liniuțele lungi folosite ca legătură → virgulă; cratima (-) rămâne neatinsă
function faraLiniute(t){
  return String(t)
    .replace(/^\s*[–—―]\s*/gm, '')
    .replace(/\s*[–—―]\s*/g, ', ')
    .replace(/,\s*([,.!?…])/g, '$1')
    .replace(/([.!?…])\s*,/g, '$1')
    .replace(/ {2,}/g, ' ');
}
/* 9.63: 👯 două personaje în același chat (fără grup). c.duo = {on, a:{name}, b:{name, persona, aspect, speech}, rel}.
   Personajul 1 = câmpurile obișnuite (persona, aspect, speech); c.name = „A & B” (cardul, antetul).
   Un singur răspuns AI le scrie pe amândouă, fiecare replică pe rândul ei: „A: …” / „B: …”; chatul le arată cu numele colorat. */
const duoOn = c => !!(c && c.duo && c.duo.on && c.duo.a && c.duo.b && c.duo.a.name && c.duo.b.name);
const DUO_COL = ['var(--acc)', '#4fc3f7'];
/* 14.3: cine e fiecare. Personajul 1 = câmpurile duo-ului (ca înainte) sau un personaj existent (c.duo.aRef); personajul 2 = c.duo.b
   (personaj complet, cu id, poză, pachet de identitate, voce) sau un personaj existent (c.duo.bRef). Pentru poze și apel, personajul 1
   se vede printr-o „lentilă” cu numele lui și fără duo (altfel pozele ar primi numele „Ana & Maria”). */
const duoRef = id => id ? chars.find(x => x.id === id) : null;
const duoA0 = c => (c && c.duo && duoRef(c.duo.aRef)) || c;
const duoB = c => (c && c.duo && duoRef(c.duo.bRef)) || (c && c.duo && c.duo.b) || null;
const duoLens = new WeakMap();
function duoA(c){
  if(!c || !c.duo || c.duo.aRef && duoRef(c.duo.aRef)) return duoA0(c);
  let L = duoLens.get(c);
  if(!L){ L = new Proxy(c, {get:(t, k) => k === 'name' ? (t.duo && t.duo.a && t.duo.a.name || t.name) : k === 'duo' ? undefined : k === '__duoA' ? true : t[k]}); duoLens.set(c, L); }
  return L;
}
const duoChar = (c, k) => k ? duoB(c) : duoA(c);
const duoLinked = c => !!(c && c.duo && (c.duo.aRef || c.duo.bRef));
const DUO_CHAT_K = new Set(['id', 'last', 'lastAt', 'unread', 'thread', 'threads', 'facts', 'sched', 'callIn', 'mix', 'rel']);
// apelul cu un duo: în imagine e personajul 1; conversația și memoria rămân ale duo-ului
function duoCallMain(c){
  const A = duoA0(c); if(A === c) return duoA(c);
  return new Proxy(A, {get:(t, k) => DUO_CHAT_K.has(k) ? c[k] : k === 'duo' ? undefined : t[k], set:(t, k, v) => { if(DUO_CHAT_K.has(k)) c[k] = v; else t[k] = v; return true; }});
}
// migrarea: al doilea personaj primește id (devine personaj complet); duo-ul din personaje existente își ține numele la zi
function duoFix(c){
  if(!c || !c.duo || !c.duo.b) return false;
  const d = c.duo, was = JSON.stringify(d);
  if(!d.bRef){ if(!d.b.id) d.b.id = c.id + '-b'; d.b.created = d.b.created || c.created || Date.now(); d.b.stil = d.b.stil || 'photo'; d.b.duoOf = c.id; }
  else { const B = duoRef(d.bRef); if(B) Object.assign(d.b, {name:B.name, persona:B.persona || '', aspect:B.aspect || '', speech:B.speech || '', photo:B.photo || ''}); }
  if(d.aRef){ const A = duoRef(d.aRef); if(A){ d.a = {name:A.name}; c.name = A.name + ' & ' + (duoB(c) || {}).name; } }
  return JSON.stringify(d) !== was;
}
// avatarul unuia singur
function duoAv1(c, k){ const src = duoPic(c, k), n = duoNm(c, k);
  return src ? `<img class="av" data-k="${esc(src)}" data-t="s" alt="">` : `<span class="av" style="background:${k ? 'linear-gradient(135deg,#2f8fd8,#1c5a8c)' : colorFor(c)}">${esc(n[0].toUpperCase())}</span>`; }
// „partenerul” din poză: celălalt personaj al duo-ului, cu poza și fața lui
async function duoPartner(c, k){
  const o = duoChar(c, k), b = o && o.photo ? await DB.get(o.photo).catch(e => (jErr(e,'duoPartner'),null)) : null; if(!b) return null;
  let box = null; try{ const id2 = await identityOf(o); box = id2 && !id2.none ? id2 : null; }catch(e){jErr(e,'duoPartner');}
  return {id:'duo:' + (o.id || k), name:duoNm(c, k), blob:b, box, desc:o.physEn || o.look || o.aspect || ''};
}
// cui îi vorbești: chipul de deasupra mesajului (rămâne până îl schimbi) sau „@Nume” la început
function duoToDraw(){
  const el = $('#duoTo'); if(!el) return;
  if(!cur || !duoOn(cur)){ el.hidden = true; el.innerHTML = ''; return; }
  const t = chat ? chat.duoTo : null;
  el.hidden = false;
  el.innerHTML = `<span>Către</span>${[null, 0, 1].map(k => `<button type="button" data-dto="${k == null ? '' : k}" class="${(t == null ? null : t) === k ? 'on' : ''}">${k == null ? '👯 Amândouă' : duoAv1(cur, k) + esc(duoNm(cur, k).split(' ')[0])}</button>`).join('')}`;
  hydrate(el);
  el.onclick = e => { const b = e.target.closest('[data-dto]'); if(!b || !chat) return; chat.duoTo = b.dataset.dto === '' ? null : +b.dataset.dto; saveChat(); duoToDraw(); };
}
function duoToOf(c, ch, t){
  const m = String(t || '').match(/^\s*@([\p{L}][\p{L}\-]{1,30})/u);
  if(m){ const w = pnorm(m[1]); for(const k of [0, 1]) if(pnorm(duoNm(c, k)).startsWith(w) || pnorm(duoNm(c, k).split(' ')[0]) === w) return k; }
  return ch && ch.duoTo != null ? ch.duoTo : null;
}
// o poză: de la cine (și dacă sunt amândouă în ea)
function duoWho(c, ch, m){
  if(ch && ch.nextShot && ch.nextShot.who != null) return ch.nextShot.who;
  const um = ch ? [...ch.msgs].reverse().find(x => x.role === 'user' && x.text) : null;
  if(um && um.to != null) return um.to;
  if(um){ const t = pnorm(um.text); for(const k of [1, 0]) if(t.includes(pnorm(duoNm(c, k).split(' ')[0]))) return k; }
  return 0;
}
const DUO_BOTH = /(amândou|amandou|amândoi|amandoi|împreună|impreuna|voi două|voi doua|voi doi|cu (ea|el|sora|prietena)|together)/i;
function duoSplit(c, text){
  const N = [c.duo.a.name, c.duo.b.name], esc2 = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const alt = N.flatMap((n, k) => [[n, k], [n.split(' ')[0], k]]).sort((x, y) => y[0].length - x[0].length);
  const re = new RegExp('^\\s*\\**\\s*(' + alt.map(x => esc2(x[0])).join('|') + ')\\s*\\**\\s*:\\s*', 'i');
  const out = []; let curK = 0;
  for(const line of String(text || '').split('\n')){
    const m = line.match(re);
    if(m){ const hit = alt.find(x => x[0].toLowerCase() === m[1].toLowerCase()); curK = hit ? hit[1] : curK; out.push({k:curK, t:line.slice(m[0].length)}); }
    else if(out.length) out[out.length - 1].t += '\n' + line;
    else if(line.trim()) out.push({k:0, t:line});
  }
  return out.map(x => ({k:x.k, t:x.t.replace(/^\n+|\n+$/g, '')})).filter(x => x.t.trim());
}
function duoHTML(c, text){
  const seg = duoSplit(c, text); if(!seg.length) return fmtMsg(text);
  const N = [c.duo.a.name, c.duo.b.name];
  return seg.map(x => `<div class="duo d${x.k}"><b class="dnm" style="--dc:${DUO_COL[x.k]}">${esc(N[x.k].split(' ')[0])}</b>${fmtMsg(x.t)}</div>`).join('');
}
function fmtMsg(t){
  const src = String(t || '').replace(/\*\*(.+?)\*\*/g, '\u0001$1\u0002').replace(/\.\.\./g, '…');
  const sayHTML = x => esc(x).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>')
    .replace(/(„[^”\n]{1,80}”|«[^»\n]{1,80}»)/g, '<span class="q">$1</span>');
  const paras = src.split(/\n\s*\n/);
  return paras.map(pa => {
    const parts = pa.split(/(\*[^*\n]+\*)/).filter(x => x.trim());
    const hasSay = parts.some(x => !/^\*[^*\n]+\*$/.test(x));
    const inner = parts.map(p => {
      if(/^\*[^*\n]+\*$/.test(p)){
        const a = p.slice(1, -1).trim();
        // gest scurt în mijlocul vorbelor: rămâne pe același rând; narațiunea lungă: bloc separat
        return `<span class="act${hasSay && a.length <= 38 && parts.length > 1 ? ' inl' : ''}">${esc(a)}</span>`;
      }
      const x = p.replace(/^\s+|\s+$/g, ''); return x ? `<span class="say">${sayHTML(x)}</span>` : '';
    });
    // gesturile scurte se lipesc de vorbele vecine
    let out = '', line = '';
    inner.forEach(h => { if(h.includes('act inl') || (line && h.startsWith('<span class="say"'))){ line += (line ? ' ' : '') + h.replace('class="say"', 'class="say" style="display:inline"'); } else { if(line){ out += `<span class="say">${line}</span>`; line = ''; } if(h.startsWith('<span class="say"')) line = h.replace('class="say"', 'class="say" style="display:inline"'); else out += h; } });
    if(line) out += `<span class="say">${line}</span>`;
    return paras.length > 1 ? `<span class="para">${out}</span>` : out;
  }).join('');
}
const isJumbo = t => { const x = String(t || '').trim(); return x.length <= 12 && /^(\p{Extended_Pictographic}|‍|️|\s)+$/u.test(x); };
const hhmm = ts => ts ? fmtD({hour:'2-digit', minute:'2-digit'}, new Date(ts)) : '';
function dayLabel(ts){
  const d = new Date(ts), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1);
  if(d.toDateString() === n.toDateString()) return 'Azi';
  if(d.toDateString() === y.toDateString()) return 'Ieri';
  return d.toLocaleDateString('ro-RO', {day:'numeric', month:'long', ...(d.getFullYear() !== n.getFullYear() ? {year:'numeric'} : {})});
}
function fmt(t){
  let h = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  h = h.replace(/\*([^*\n][^*]*?)\*/g, '<em class="act">$1</em>');
  return h;
}

/* ───────── furnizorul de text ───────── */
function provMsgs(msgs, ttl){
  const out = [];
  for(const m of msgs){
    const last = out[out.length - 1];
    if(last && last.role === m.role && !m.image && !last.image && !m.images && !last.images && !m.parts && !last.parts){ last.text += '\n\n' + m.text; if(m._cache) last._cache = true; if(m._tail) last._tail = m._tail; continue; }
    out.push({...m});
  }
  if(!out.length || out[0].role !== 'user') out.unshift({role:'user', text:'(Începe conversația.)'});
  // 9.46: modelele noi nu mai acceptă conversații care se termină cu mesajul personajului (prefill) → eroare 400.
  //       Când istoricul se oprește la un mesaj al ei (altă variantă, continuare, mesaj trimis singur), adăugăm un mic semnal de la tine.
  if(out[out.length - 1].role === 'assistant') out.push({role:'user', text:'(continuă tu, firesc, cu un mesaj nou; nu repeta ce ai scris deja)'});
  // punct de cache pe istoric: tot ce e până la mesajul marcat se citește din cache la ~10% din preț la răspunsul următor
  const cc = m => m._cache ? {cache_control:ttl === '1h' ? {type:'ephemeral', ttl:'1h'} : {type:'ephemeral'}} : {};
  const imgsOf = m => m.images || (m.image ? [m.image] : null);
  // 9.61: un mesaj din blocuri (transcrierea grupului): fiecare bloc separat, ca prefixul să fie găsit în cache de la un apel la altul
  const ccx = () => ({cache_control:ttl === '1h' ? {type:'ephemeral', ttl:'1h'} : {type:'ephemeral'}});
  // 9.95: notele de tură (ora, vremea, starea, anti-repetare…) stau într-un bloc separat, DUPĂ punctul de cache al mesajului tău:
  //       textul tău intră în cache acum și se citește la tura următoare, iar notele (care nu se mai trimit apoi) nu strică prefixul
  const tailB = m => m._tail ? [{type:'text', text:m._tail}] : [];
  return out.map(m => m.parts ? {role:m.role, content:m.parts.map((t, i) => ({type:'text', text:t, ...(i === m._cacheAt ? ccx() : {})}))} : ({role:m.role, content: imgsOf(m)
    ? [...imgsOf(m).map(d => ({type:'image', source:{type:'base64', media_type:'image/jpeg', data:d}})), {type:'text', text:m.text, ...cc(m)}, ...tailB(m)]
    : (m._cache || m._tail ? [{type:'text', text:m.text, ...cc(m)}, ...tailB(m)] : m.text)}));
}
async function errText(r){
  let t = r.statusText;
  try{ const j = await r.clone().json(); t = j.error?.message || j.message || JSON.stringify(j); }
  catch(e){ try{ const h = new URL(r.url).host; t = (t ? t + ', ' : '') + 'răspuns de la ' + h + (h === location.host ? ' (adresa e greșită: cererea a ajuns la aplicație, nu la serviciu)' : ''); }catch(_){jErr(_,'errText');} }
  if(r.status === 401) t = 'Cheie greșită (' + t + ')';
  return `${r.status}: ${t}`;
}
// trimite și primește bucată cu bucată; întoarce textul complet
// model mic pentru sarcinile de fundal (sugestii, memorie, rezumat, scenă foto, nume, jurnal)
const AUX_DEF = 'claude-haiku-5-5';
let auxBroken = false;
function modelFor(aux){
  if(aux && S.aux !== 'off' && !auxBroken) return (S.auxModel || AUX_DEF).trim();
  return S.model || DEF.model;
}
const API_HOST = {anthropic:'https://api.anthropic.com'};   // furnizorii sunt doar Anthropic (text) și Runware (poze, clipuri, voce)
const apiUrl = (svc, path) => API_HOST[svc] + path;
const apiHeaders = (svc, extra = {}) => ({...extra, 'x-api-key':S.key.trim(), 'anthropic-dangerous-direct-browser-access':'true'});
const hasKey = svc => !!String({anthropic:S.key}[svc] || '').trim();
function anthUrl(u){ try{ const x = new URL(u); if(x.host !== 'api.anthropic.com') throw 0; return apiUrl('anthropic', x.pathname); }catch(e){jErr(e,'anthUrl'); throw new Error('Adresă neașteptată de la Anthropic.'); } }
// 9.73: JSON sigur pentru API: un text tăiat la mijlocul unui emoji (jumătate de pereche surogat, ex. din .slice(0, n))
// ajungea ca „\ud83d” singur, iar Anthropic refuza toată cererea („400: … unexpected end of hex escape”). Orice jumătate rămasă devine „�”.
const wellFormed = t => typeof t.toWellFormed === 'function' ? t.toWellFormed() : t.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD');
const safeJSON = o => JSON.stringify(o, (k, v) => typeof v === 'string' ? wellFormed(v) : v);
/* 13.4: o cerere fără text afișat pe loc (pașaportul, trăsăturile, verificările), căzută pentru că telefonul a pus aplicația pe pauză,
   se reia singură când revii (de cel mult 2 ori) */
let bgEpoch = 0; document.addEventListener('visibilitychange', () => { if(document.hidden) bgEpoch++; });
const untilVisible = () => !document.hidden ? Promise.resolve() : new Promise(r => { const f = () => { if(!document.hidden){ document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); });
async function stream(sys, msgs, opts = {}){
  const ep = bgEpoch;
  for(let k = 0; ; k++){
    try{ return await stream0(sys, msgs, opts); }
    catch(e){
      const net = e && e.name !== 'AbortError' && /Failed to fetch|NetworkError|network|Load failed|terminated|ERR_/i.test(String(e.message || e));
      if(!opts.groupSession && k < 2 && net && !opts.onText && !(opts.signal && opts.signal.aborted) && (bgEpoch !== ep || document.hidden)){ await untilVisible(); await sleep(800); continue; }
      throw e;
    }
  }
}
/* 17.27.2: la modelele care „gândesc” înainte de răspuns, gândirea intră în aceeași limită (max_tokens). La cererile mici (100–400 de tokeni)
   limita se putea termina înaintea primului cuvânt: răspuns gol, iar verificarea sau măsurarea cădea pe tăcute. Dacă se întâmplă o dată,
   cererea se repetă cu loc destul și modelul primește de atunci loc în plus de la început (se plătește doar ce scrie, nu limita). */
const thinkPad = new Set(), THINK_ROOM = 3000;
async function stream0(sys, msgs, opts = {}){
  try{
    if(opts.groupSession) return await streamOnce(sys, msgs, opts);
    const meta = opts.meta || {}, room = o => ({...o, meta, max:mdlRoom(modelFor(o.aux || o.eco), o.max || 700)});   // 17.32: și pentru cele care gândesc mereu
    const out = await streamOnce(sys, msgs, room(opts)), thought = (meta.blocks || []).some(b => /thinking/.test(b));
    if(meta.stop !== 'max_tokens' || !thought && String(out).trim() || thinkPad.has(meta.model) || opts.onText && String(out).trim()) return out;
    thinkPad.add(meta.model); return await streamOnce(sys, msgs, room(opts));
  }
  catch(e){
    // dacă modelul mic nu e disponibil pe cont, revenim o dată la modelul principal
    if(!opts.groupSession && !geStopError(e) && (opts.aux || opts.eco) && !auxBroken && /model|not_found|404/i.test(e.message || '')){ auxBroken = true; return await streamOnce(sys, msgs, {...opts, aux:false, eco:false, model:null}); }
    throw e;
  }
}
// 14.15.3: estimated budget and provider-reported usage for Spectator.
function geCredit(e){ return /credit balance|insufficient (?:credit|funds)|credit insuficient|payment required/i.test(String(e?.message || e)); }
function geStopError(e){ return geCredit(e) || e?.code === 'GROUP_BUDGET'; }
function geCost(u, model){
  const [a,b]=priceFor(model), w=u.cache_creation_input_tokens||0, h=u.cache_creation?.ephemeral_1h_input_tokens||0, r=u.cache_read_input_tokens||0;
  const rd=cacheRd(model);
  return ((u.input_tokens||0)*a+(w-h)*a*1.25+h*a*2+r*a*rd+(u.output_tokens||0)*b)/1e6;
}
// Estimate text tokens from actual UTF-8 payload, not one token per byte.
function geEstimate(sys,msgs,max,model,cache=false){
  const [a,b]=priceFor(model);
  const bytes=new TextEncoder().encode(JSON.stringify([sys,msgs])).length;
  const tokens=Math.ceil(bytes/2.5)+256;
  const estimate=(tokens*a*(cache?1.25:1)+max*b)/1e6;
  return {model,tokens,max,estimate,cache};
}
function geReserve(s,sys,msgs,max,model,cache=false){
  const d=geEstimate(sys,msgs,max,model,cache); s.stats.next=d;
  d.remaining=Math.max(0,s.limit-s.spent);
  if(!Number.isFinite(d.estimate)||d.estimate<0||!Number.isFinite(s.spent)||s.spent<0||s.spent+d.estimate>s.limit){ const e=new Error('Buget estimat al sesiunii atins'); e.code='GROUP_BUDGET'; throw e; }
  return d.estimate;
}
function geSession(g,rounds,cp){
  return {g,id:cp?.sessionId||uid(),left:cp?Math.max(0,Math.min(rounds,Number(cp.left)||0)):rounds,limit:.25,spent:cp?Math.max(0,Number(cp.spent)||0):0,stats:{calls:0,inp:0,out:0,cw:0,cr:0,...(cp?.stats||{})},pending:cp?.pending||null};
}
function geNotice(gc,text){
  if(gc.msgs[gc.msgs.length-1]?.role==='sys' && gc.msgs[gc.msgs.length-1]?.text===text)return;
  gc.msgs.push({id:uid(),role:'sys',text,ts:Date.now()});
}
function gePause(g,gc,session,e){
  const reason=geCredit(e)?'Credit API insuficient':'Bugetul estimat al sesiunii a fost atins';
  if(session){ gc.giCheckpoint={left:session.left,spent:session.spent,stats:{...session.stats},sessionId:session.id,reason,ts:Date.now(),pending:session.pending||null}; session.reason=reason; gc.economyLast={...session.stats,spent:session.spent,left:session.left,reason,ts:Date.now()}; if(gSpect===session) gSpect=null; }
  geNotice(gc,'⏸ '+reason+'. Conversația este salvată. '+(geCredit(e)?'Alimentează creditul și reia sesiunea.':'Verifică estimarea în AI Economy Monitor sau pornește o sesiune nouă.'));
}
// 14.15.7: conservative budget fitting; no extra network calls.
function giStaticBlocks(sys,cache){
 const marker=sys.indexOf('\n\n## Profil activ:'), cut=marker>=0?marker:sys.indexOf('\n\n## '), cc=cache?{cache_control:{type:'ephemeral'}}:{};
 if(cut<0)return [{type:'text',text:sys,...cc}];
 return [{type:'text',text:sys.slice(0,cut),...cc},{type:'text',text:sys.slice(cut),...cc}];
}
function giBytes(v){return new TextEncoder().encode(JSON.stringify(v)).length;}
function giFitRequest(session,payload,model,max,cache,cid){
 const remaining=session.limit-session.spent;
 const candidates=[model]; const small=modelFor(true);
 if(S.aux!=='off'&&!auxBroken&&small!==model&&(!cid||mixLvl(charById(cid))!=='off'))candidates.push(small);
 for(const m of candidates)for(const n of [...new Set([max,Math.min(max,session.recovery?1600:1000)])]){
   if(geEstimate(payload.system,payload.messages,n,m,cache).estimate<=remaining)return {model:m,max:n};
 }
 return {model,max}; // reserve rejects without sending
}
function giMemory(gc){
 const all=giPersistent(gc), recent=gc.msgs.filter(m=>!m.err&&m.role!=='sys').slice(-8).map(m=>m.text).join(' '), words=geWords(recent);
 const ranked=all.events.map((text,i)=>({text,i,score:[...geWords(text)].filter(w=>words.has(w)).length}));
 return {locations:all.locations,events:ranked.sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,8).sort((a,b)=>a.i-b.i).map(x=>x.text)};
}
function giSpeaker(ms,gc,targets=[]){
 const recent=gc.msgs.filter(m=>m.role==='ai'&&!m.err).slice(-18), last=recent.at(-1)?.cid;
 return ms.filter(c=>c.id!==last).map(c=>({c,score:(targets.some(t=>t.id===c.id)?5:0)+(social172Pending(gc,c).some(p=>p.from===last)?3:0)-recent.filter(m=>m.cid===c.id).length*2})).sort((a,b)=>b.score-a.score)[0]?.c||ms[0];
}
function giLength(session){return session.recovery?2400:[1400,1600,1800,1600][Math.max(0,12-session.left)%4];}
function giCompleteParts(parts){
 return parts.map(t=>{const m=[...t.matchAll(/(?:[!?]|(?<!\.)\.(?!\.))[”"»)]*(?=\s|$)/g)];return m.length?t.slice(0,m.at(-1).index+m.at(-1)[0].length).trim():'';}).filter(Boolean);
}
function giThinking(payload){delete payload.thinking;} // retain provider compatibility
function giRecordResponse(session){const r=session.stats.response;if(r)session.stats.responseHistory=[...(session.stats.responseHistory||[]),{...r,ts:Date.now()}].slice(-40);}
function giBubbleParts(text){return String(text).split(/(?<![:/])\/\/(?![/])/).map(x=>x.trim()).filter(Boolean);}
function giProviderKind(e){const n=e?.http;return geCredit(e)||n===402?'credit':n===401||n===403?'autentificare':n===400||n===404||n===422?'compatibilitate / cerere invalidă':n===429?'limită furnizor':n>=500?'server furnizor':'transport / flux';}
function giProviderDiag(session,e,c,meta={}){const reason=giProviderKind(e);session.stats.response={speaker:c?.name||'Regizor',model:meta.model||session.stats.next?.model,max:meta.max||session.stats.next?.max,stop:'provider_error',chars:0,parts:0,reason,retry:session.recovery||0,http:e.http||null,detail:String(e.message||e).replace(/(?:sk-ant-|Bearer\s+)[\w.-]+/gi,'[redactat]').slice(0,600)};giRecordResponse(session);return reason;}

function giSnapshot(gc,s){gc.economyLast={...s.stats,spent:s.spent,left:s.left,sessionId:s.id,reason:s.reason||'',ts:Date.now()};}
function giAccount(s,usage,model,reservation,cid,ended,full){const a=s.stats;const complete=ended&&Number.isFinite(usage?.output_tokens)&&Number.isFinite(usage?.input_tokens);const cost=complete?geCost(usage,model):Math.max(reservation,usage?geCost(usage,model):0);s.spent+=cost;const key=cid?'personaj:'+cid:'regizor';a.breakdown={...a.breakdown};const row=a.breakdown[key]||{cost:0,calls:0};a.breakdown[key]={cost:row.cost+cost,calls:row.calls+1};a.calls++;if(!String(full||'').trim()){a.empty=(a.empty||0)+1;const k=cid?'characterEmpty':'directorEmpty';a[k]=(a[k]||0)+1;}if(!complete)a.uncertain=(a.uncertain||0)+1;for(const [k,v] of Object.entries({inp:usage?.input_tokens,out:usage?.output_tokens,cw:usage?.cache_creation_input_tokens,cr:usage?.cache_read_input_tokens}))a[k]=(a[k]||0)+(v||0);}

function giResponseSheet(){const stats=(gSpect && gSpect.g===grp?gSpect.stats:gchat?.economyLast)||{},r=stats.response;openSheet(`<h4>Ultimele răspunsuri</h4><div class="pad">${r?`<p>Personaj: ${esc(r.speaker)}</p><p>Stop: ${esc(r.stop)} · caractere: ${r.chars} · bule: ${r.parts}</p><p>Model: ${esc(r.model||"—")} · limită: ${r.max||"—"} · ieșire: ${r.output??"—"}</p><p>Blocuri: ${esc((r.blocks||[]).join(", ")||"—")}</p><p>${esc(r.reason)} · recuperare: ${r.retry}/1</p>${r.detail?`<p>HTTP: ${r.http||'—'}</p><p>${esc(r.detail)}</p>`:''}`:'<p>Nicio replică diagnosticată încă.</p>'}<h4>Regizor · diagnostic separat</h4>${(stats.directorHistory||[]).slice().reverse().map(v=>`<p>${esc(v.status)} · ${esc(v.stop)} · ${esc(v.model)} · ${v.output??'—'}/${v.max||'—'}<br>${esc(v.blocks.join(', '))}</p>`).join('')||'—'}<h4>Istoric diagnostic (maximum 40)</h4>${(stats.responseHistory||[]).slice().reverse().map(v=>`<p>${esc(v.speaker)} · ${esc(v.stop)} · ${esc(v.reason)}<br>${esc(v.model||'—')} · ${v.output??'—'}/${v.max??'—'} · ${v.chars||0} caractere · recuperare ${v.retry||0}<br>${esc((v.blocks||[]).join(', '))}</p>`).join('')||'—'}</div>`);}
function giContextSheet(){const t=(gSpect && gSpect.g===grp?gSpect.stats:gchat?.economyLast)||{},c=t.context;openSheet(`<h4>Ce s-a trimis la AI</h4><div class="pad">${c?`<p>Ultima cerere: ${esc(c.model)} · maximum ${c.max} tokeni ieșire</p><p>Prefix sistem: ${c.system} octeți · context dinamic: ${c.history} octeți</p><p>Blocuri statice: ${esc((c.blocks||[]).join(" / "))} octeți</p>`:'<p>Nu există încă o cerere de personaj în această sesiune.</p>'}<p>Cache citit: ${t.cr||0} · scris: ${t.cw||0}</p><p>Promptul master activ este păstrat integral; istoricul dinamic nu este marcat pentru cache în Spectator.</p></div>`);}
// 14.15.5 — local, group-scoped emotional state; no extra API calls.
const EM_BASE={joy:50,energy:65,concern:20,tension:15,warmth:65};
const EM_LABEL={joy:'Veselie',energy:'Energie',concern:'Grijă',tension:'Tensiune',warmth:'Căldură'};
// 14.15.6 — opt-in fictional world, deterministic local clock; no background requests.
const LW_PROFILES={stela:[65,60,45,10,95],florica:[80,80,30,15,85],marioara:[85,90,20,25,75],roxana:[60,65,35,25,90],lacramioara:[90,80,35,10,98]};
function lwKey(c){return pnorm(c?.name||'').split(/\s+/)[0];}
function lwBase(gc,id){const c=charById(id), a=LW_PROFILES[lwKey(c)], custom=gc.world?.profiles?.[id];return Object.fromEntries(Object.keys(EM_BASE).map((k,i)=>[k,Math.max(0,Math.min(100,Number(custom?.[k]??a?.[i]??EM_BASE[k]))||0)]));}
function lwHash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
const LW_ROUTINES={stela:['Cafea și găini','Pregătește mâncarea','Îngrijește grădina','Ascultă radioul'],florica:['Aranjează casa','Pregătește aluatul','Face cumpărături','Vorbește cu vecinele'],marioara:['Mătură curtea','Merge la magazin','Repară lucruri prin curte','Stă la taifas'],roxana:['Hrănește găinile','Ajută la spălat','Citește pe telefon','Se odihnește'],lacramioara:['Udă plantele','Aranjează camera','Pregătește o gustare','Își sună verișoara']};
// 14.16: deterministic personal schedules; dialogue evidence takes precedence.
const LIFE16_SLEEP={stela:[5,22],florica:[6,23],marioara:[6,22],roxana:[7,23],lacramioara:[7,23]};
// 14.16.2: local execution projection, never confirmation of real events.
const LIFE163_ACT={ 'pâine':[9,120,'Pregătește pâine'], 'tricotat':[15,60,'Tricotează'], 'murături':[10,120,'Pregătește murături'], 'gătit':[10,90,'Gătește'], 'rufe':[9,90,'Spală rufe'], 'cumpărături':[10,60,'Face cumpărături'], 'curățenie':[9,60,'Face curățenie'] };
function life163Reason(p,c){
 if(p.status!=='confirmat')return 'Planul nu este confirmat';
 if(!c||p.author!==c.name)return 'Autorul nu este un personaj eligibil';
 if(life164Actor(p)==='adresat altcuiva')return 'Executant neconfirmat: mesaj adresat altcuiva';
 if(!Number.isFinite(p.due)||!Number.isFinite(p.ts))return 'Lipsește data exactă';
 const cat=life81Category(p.text),t=pnorm(p.text),spec=LIFE163_ACT[cat];
 if(!spec)return 'Activitate încă nerecunoscută';
 if(/\b(daca|poate|nu|aman\w*|eventual)\b/.test(t))return 'Plan condițional sau negativ';
 const d=new Date(p.due);d.setHours(spec[0],0,0,0);
 if(p.ts>d.getTime()||(p.statusAt||0)>d.getTime())return 'Confirmare după ora implicită de început';
 return '';
}
function life162Window(p,c){
 if(life163Reason(p,c))return null;
 const cat=life81Category(p.text),spec=LIFE163_ACT[cat],d=new Date(p.due);d.setHours(spec[0],0,0,0);const start=d.getTime();
 return {id:p.id,category:cat,start,end:start+spec[1]*60000,author:c.name};
}
function life164Search(p,q){
 const n=pnorm(q); if(!n)return true;
 const t=pnorm([p.author,p.text,life81Category(p.text)].join(' '));
 const aliases={muraturi:'muratur murat castraveti gogonele varza saramura',tricotat:'tricot fular ochiuri andrele',paine:'pain framant aluat',rufe:'rufe spalat haine'};
 return n.split(' ').every(w=>t.includes(w)||Object.entries(aliases).some(([k,v])=>v.split(' ').concat(k).includes(w)&&v.split(' ').some(x=>t.includes(x))));
}
function life163Filter(rows,q='',author='',status='',day=''){
 return rows.filter(p=>life164Search(p,q)&&(!author||p.author===author)&&(!status||p.status===status)&&(!day||(Number.isFinite(p.due)&&[new Date(p.due).getFullYear(),String(new Date(p.due).getMonth()+1).padStart(2,'0'),String(new Date(p.due).getDate()).padStart(2,'0')].join('-')===day)));
}
function life164Actor(p){const t=pnorm(p.text);return /\b(te asteapta|sa te culci|sa speli|sa faci|sa vii)\b/.test(t)&&!/\b(io|eu|ma duc|ma scol|vreau|ajut)\b/.test(t)?'adresat altcuiva': 'autor posibil';}
function life164Progress(w,now){return Math.max(0,Math.min(100,Math.floor((now-w.start)/(w.end-w.start)*100)));}
// Explicitly linked confirmed plans; matching topic alone never establishes attendance.
function life165Pair(p,q){
 if(!p||!q||p.id===q.id||p.author===q.author||[p.author,q.author].includes('Tu'))return false;
 const a=life162Window(p,{name:p.author}),b=life162Window(q,{name:q.author});
 return !!(a&&b&&a.category===b.category&&a.start===b.start&&a.end===b.end);
}
function life165Links(gc){return (gc.life8?.sharedLinks||[]).filter(l=>{const ps=gc.life8.plans||[];return life165Pair(ps.find(p=>p.id===l.ids[0]),ps.find(p=>p.id===l.ids[1]));});}
function life165Link(gc,p,q){if(!life165Pair(p,q))return false;const a=life8State(gc);a.sharedLinks=a.sharedLinks||[];if(a.sharedLinks.some(l=>l.ids.includes(p.id)||l.ids.includes(q.id)))return false;a.sharedLinks.push({ids:[p.id,q.id],host:p.author});return true;}
function life165Shared(gc,v){const l=life165Links(gc).find(l=>l.ids.includes(v.id));if(!l)return v;const ps=l.ids.map(id=>gc.life8.plans.find(p=>p.id===id));
 // Reject a shared projection if either participant has another overlapping eligible plan.
 if(ps.some(p=>gc.life8.plans.some(q=>{if(l.ids.includes(q.id)||q.author!==p.author)return false;const w=life162Window(q,{name:q.author});return w&&w.start<v.end&&w.end>v.start;})))return v;
 return {...v,sharedId:l.ids.slice().sort().join('|'),participants:ps.map(p=>p.author),host:l.host};}
function life162Projection(gc,c,now){
 if(!gc.world?.enabled)return [];
 return (gc.life8?.plans||[]).map(p=>life162Window(p,c)).filter(Boolean).sort((a,b)=>a.start-b.start||String(a.id).localeCompare(String(b.id))).filter((v,i,all)=>!all.slice(0,i).some(x=>x.end>v.start)).map(v=>({...life165Shared(gc,v),state:now<v.start?'programat':now<v.end?'în desfășurare':'finalizat simulat',progress:Math.max(0,Math.min(100,Math.floor((now-v.start)/(v.end-v.start)*100)))}));
}
function life162Journal(gc,ms,now=Date.now()){
 if(!gc.world?.enabled)return [];
 const w=gc.world, old=w.executionJournal||[], fresh=ms.flatMap(c=>life162Projection(gc,c,now).filter(x=>x.state==='finalizat simulat'&&now-x.end<=7*86400000).map(x=>({...x,cid:c.id,ts:x.end})));
 const valid=new Set((gc.life8?.plans||[]).filter(p=>p.status==='confirmat'||p.status==='finalizat').map(p=>p.id));
 w.executionJournal=[...new Map([...old.filter(x=>valid.has(x.id)),...fresh].map(x=>[x.cid+'|'+x.id,x])).values()].sort((a,b)=>a.ts-b.ts).slice(-100);return w.executionJournal;
}
// 15.2: deterministic local variety; suggestions are not commitments.
function life152Routine(k,h,cold){
 const extra={stela:['Răsfoiește rețete','Ascultă muzică'],florica:['Notează idei de rețete','Ascultă radioul'],marioara:['Răsfoiește fotografii','Ascultă știrile'],roxana:['Citește o carte','Ascultă muzică'],lacramioara:['Răsfoiește fotografii','Citește o carte']};
 return h>=14&&h<20?(extra[k]||['Citește o carte','Ascultă muzică']):[];
}
function life152Goal(c,now){const d=new Date(now),k=lwKey(c),goals={stela:['Să organizeze rețetele','Să verifice proviziile'],florica:['Să încerce o rețetă','Să organizeze cămara'],marioara:['Să sorteze fotografiile','Să verifice lucrurile din casă'],roxana:['Să citească ceva nou','Să învețe o rețetă'],lacramioara:['Să încerce o rețetă','Să citească ceva nou']};const a=goals[k]||['Să își organizeze timpul','Să încerce ceva nou'];return a[lwHash(c.id+'|'+d.getFullYear()+'|'+d.getMonth()+'|'+Math.floor((d.getDate()-1)/7))%a.length];}
function life152Experiences(gc,c,now=Date.now()){if(!gc.world?.enabled)return [];return [...new Map((gc.world.executionJournal||[]).filter(e=>e.cid===c.id&&Number.isFinite(e.ts)&&e.ts<=now&&now-e.ts<=7*86400000).map(e=>[e.id,e])).values()].sort((a,b)=>b.ts-a.ts).slice(0,3);}
function life152Context(gc,c){if(!gc.world?.enabled)return '';return 'Optional simulated personal goal, not a promise: '+life152Goal(c,Date.now())+'. Own simulated plan outcomes, not confirmed dialogue facts: '+life152Experiences(gc,c).map(e=>e.category+' '+new Date(e.ts).toLocaleDateString('ro-RO')).join('; ')+'. Mention only when relevant, do not claim actual attendance or invent details.';}
function life152Html(gc,ms){if(!gc.world?.enabled)return '<h4>Viață autonomă</h4><p>Simulare dezactivată.</p>';return '<h4>Viață autonomă · obiective și experiențe</h4><p>Obiective orientative, nu promisiuni.</p>'+ms.map(c=>`<p><b>${esc(c.name)}</b><br>${esc(life152Goal(c,Date.now()))}<br>${life152Experiences(gc,c).map(e=>esc(e.category)+' · finalizat simulat · '+esc(new Date(e.ts).toLocaleDateString('ro-RO'))).join('<br>')||'Nicio experiență recentă în jurnal.'}</p>`).join('');}
function life16State(gc,c,now=Date.now()){
 const d=new Date(now),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),k=lwKey(c),h=d.getHours(),[wake,bed]=LIFE16_SLEEP[k]||[7,23];
 const recent=(gc.msgs||[]).filter(m=>m.role==='ai'&&!m.err&&m.cid===c.id&&m.ts<=now&&now-m.ts<8*3600000).slice().reverse();
 const sleep=/^(?:io |eu |acu |acum )?(?:ma duc la culcare|ma bag la somn|merg la culcare|ma culc)\b/, awake=/^(?:io |eu |acu |acum )?(?:m am trezit|m am sculat)\b/;
 const signal=recent.find(m=>sleep.test(pnorm(m.text))||awake.test(pnorm(m.text)));
 const night=h<wake||h>=bed, age=signal?now-signal.ts:Infinity;
 const override=signal&&(sleep.test(pnorm(signal.text))?(night||age<90*60000):age<30*60000);
 const asleep=override?sleep.test(pnorm(signal.text)):night;
 const home=k==='roxana'?'Gospodăria Floricăi':'Acasă';
 const routines=[...(LW_ROUTINES[k]||['Treburi în casă','Cumpărături','Timp personal','Relaxare']),...life152Routine(k,h,false)];
 const cold=d.getMonth()>=10||d.getMonth()<2, daylight=h>=8&&h<(cold?16:20);
 const allowed=routines.filter(x=>(!/(magazin|cumparaturi)/.test(pnorm(x))||h>=8&&h<19)&&(!/(curte|gradina|plante|gaini)/.test(pnorm(x))||daylight)&&(!/cafea/.test(pnorm(x))||h<10)&&(!cold||!/gradina/.test(pnorm(x))));
 const evening=allowed.filter(x=>!/magazin|cumparaturi|aluat|spalat/.test(pnorm(x)));
 const pool=h>=17?(evening.length?evening:['Treburi în casă','Relaxare']):(allowed.length?allowed:['Treburi în casă','Relaxare']);
 const start=Math.max(wake,Math.floor(h/2)*2), block=Math.floor(h/2);
 let activity=asleep?'Somn / odihnă':h>=12&&h<14?'Prânz și pauză':h>=20||h<wake?'Relaxare în casă':pool[(block+lwHash(day+c.id)%pool.length)%pool.length];
 const execution=!asleep?life162Projection(gc,c,now).find(x=>x.state==='în desfășurare'):null;
 if(execution)activity=LIFE163_ACT[execution.category][2];
 const shared=!asleep&&!execution?unp182Shared(gc,c,now):null;
 if(shared)activity="Activitate comună simulată: "+shared.category;
 const location=shared?"Loc comun neprecizat (simulare)":execution?.sharedId&&execution.category!=='cumpărături'?'Gospodăria '+execution.host+' (simulată)':/magazin|cumparaturi/.test(pnorm(activity))?'Magazin (simulat)':/curte|gradina|gainile/.test(pnorm(activity))?'Curte (simulată)':home;
 return {asleep,activity,location,wake,bed,execution,progress:execution?execution.progress:asleep?null:Math.min(99,Math.max(0,Math.floor(((h-start)*60+d.getMinutes())/120*100))),shared,source:override?'declarație recentă':'simulare',day};
}
function life161Eligible(gc,ms,now=Date.now()){return !gc.world?.enabled?ms:ms.filter(c=>!life16State(gc,c,now).asleep);}
function life16History(gc,c,now=Date.now(),ms=[c]){
 const out=[];for(let i=6;i>=0;i--){const t=now-i*3600000;const r=lwSnapshot(gc,ms,t).rows.find(v=>v.id===c.id);out.push({ts:t,activity:r.activity,source:r.personal.source});}return out;
}
function unp182Availability(personal,activity,seed){
 if(personal.asleep)return 15;
 if(personal.execution||personal.shared)return 35;
 const t=pnorm(activity);const base=/odihn|relax|timp personal|taifas/.test(t)?82:/magazin|cumpar|spal|aluat|mancar|gatit|curte|gradin/.test(t)?45:/telefon|suna|vorbeste|vizita/.test(t)?58:68;
 return Math.max(20,Math.min(95,base+(seed%11)-5));
}
function living15Window(p){return p.status==='acceptat'&&!p.conditional&&!p.group&&p.from&&p.to&&p.from!==p.to&&Number.isFinite(p.window?.start)&&Number.isFinite(p.window?.end)&&p.window.end>p.window.start;}
function living15Eligible(gc,p,now){
 if(!living15Window(p)||!gc.world?.enabled)return false;
 const members=(gc.living15?.members||[]), people=[p.from,p.to];
 if(members.length&&!people.every(id=>members.some(c=>c.id===id)))return false;
 return people.every(id=>{const c=members.find(c=>c.id===id);if(!c)return true;const h=new Date(now).getHours(),[wake,bed]=LIFE16_SLEEP[lwKey(c)]||[7,23];return h>=wake&&h<bed&&!life162Projection(gc,c,now).some(x=>x.start<=now&&x.end>now);})&&!(gc.social171?.items||[]).some(q=>q.id!==p.id&&living15Window(q)&&q.window.start<=now&&q.window.end>now&&people.some(id=>q.from===id||q.to===id));
}
function unp182Shared(gc,c,now){return (gc.social171?.items||[]).find(p=>living15Eligible(gc,p,now)&&p.window.start<=now&&p.window.end>now&&(p.from===c.id||p.to===c.id))||null;}
function living15Sync(gc,ms,now=Date.now()){
 if(!gc.world?.enabled)return [];
 const st=gc.living15||(gc.living15={journal:[]});st.members=ms.map(c=>({id:c.id,name:c.name}));
 const old=st.journal||[], fresh=[];
 for(const p of gc.social171?.items||[]){if(!living15Window(p)||!Number.isFinite(p.updated)||p.updated>p.window.start||p.window.end>now||now-p.window.end>7*86400000||!living15Eligible(gc,p,p.window.start)||!living15Eligible(gc,p,p.window.end-1))continue;
 if(ms.some(c=>(c.id===p.from||c.id===p.to)&&life162Projection(gc,c,now).some(x=>x.start<p.window.end&&x.end>p.window.start)))continue;
 fresh.push({id:p.id,from:p.from,to:p.to,category:p.category,ts:p.window.end,status:'interval încheiat simulat'});}
 st.journal=[...new Map([...old,...fresh].map(x=>[x.id,x])).values()].sort((a,b)=>a.ts-b.ts).slice(-100);return st.journal;
}
function lwSnapshot(gc,ms,now=Date.now()){
 const d=new Date(now),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),h=d.getHours(),slot=Math.floor(h/2),season=d.getMonth()===11||d.getMonth()<2?'iarnă':d.getMonth()<5?'primăvară':d.getMonth()<8?'vară':'toamnă';
 const rows=ms.map(c=>{const k=lwKey(c),n=lwHash(day+c.id+slot),home=k==='roxana'?'Gospodăria Floricăi':'Acasă', routine=LW_ROUTINES[k]||['Treburi în casă','Cumpărături','Timp personal','Relaxare'];const personal=life16State(gc,c,now);let activity=personal.activity;if(season==='iarnă'&&activity==='Îngrijește grădina')activity='Aranjează proviziile';return {id:c.id,name:c.name,activity,location:personal.location,confirmed:!!gc.giLocations?.[c.name],confirmedLocation:gc.giLocations?.[c.name]||null,availability:unp182Availability(personal,activity,n),seed:n,personal};});
 const events=[];if(h>=8&&h<21&&lwHash(day+slot+'event')%3===0){const r=rows[lwHash(day+slot+'actor')%Math.max(1,rows.length)];if(r&&!r.personal.asleep)events.push(r.name+': '+['se gândește să împrumute o carte','își amintește de o rețetă veche','are de ales o mică treabă pentru mâine'][lwHash(day+slot+'kind')%3]+' (idee simulată, neconfirmată)');}if(h>=14&&h<18&&slot===7+lwHash(day+'visit-slot')%2&&lwHash(day+'visit')%3===0){const a=rows.find(r=>lwKey(r)==='lacramioara'),b=rows.find(r=>lwKey(r)==='roxana');if(a&&b&&!a.confirmed&&!b.confirmed&&!a.personal.asleep&&!b.personal.asleep&&!a.personal.execution&&!b.personal.execution&&!a.personal.shared&&!b.personal.shared){a.location='Gospodăria Floricăi';a.activity='Vizită simulată la Roxana';a.personal={...a.personal,activity:a.activity,location:a.location};a.availability=unp182Availability(a.personal,a.activity,a.seed);events.push(a.name+' o vizitează pe '+b.name+' (simulare)');}}return {day,slot,season,rows,events};}
function lwTimeline(gc,ms,now=Date.now()){if(!gc.world?.enabled)return [];const w=gc.world, end=(()=>{const d=new Date(now);d.setHours(Math.floor(d.getHours()/2)*2,0,0,0);return d.getTime();})(),start=Math.max(end-83*7200000,Number(w.lastSlot)||end);const log=w.timeline||[];for(let t=start;t<=end;t+=7200000){if(log.some(e=>e.ts===t))continue;const a=lwSnapshot(gc,ms,t);log.push({ts:t,text:a.rows.map(r=>r.name+': '+r.activity).concat(a.events).join(' · ')});}w.lastSlot=end;w.timeline=log.slice(-84);life162Journal(gc,ms,now);return w.timeline;}
function lwTopics(gc){const recent=gc.msgs.filter(m=>m.role==='ai'&&!m.err).slice(-8),counts={};for(const m of recent)for(const w of geWords(m.text))if(!/^(care|ceva|asta|acum|mine|tine|drag|spune|numa|oleaca|faca|facut|toate|dupa|mai|pentru)/.test(w))counts[w]=(counts[w]||0)+1;return Object.keys(counts).filter(w=>counts[w]>=3).sort((a,b)=>counts[b]-counts[a]).slice(0,8);}
function lwContext(gc,ms){if(!gc.world?.enabled)return '';const w=lwSnapshot(gc,ms);lwTimeline(gc,ms);return 'Fictional local simulation, subordinate to explicit dialogue and confirmed locations; never assume user location or physical presence. '+w.rows.map(r=>r.name+': '+r.activity+', '+r.location+' ('+r.personal.source+')'+(r.confirmedLocation?', separately recorded location: '+r.confirmedLocation:'')).join('; ')+'. '+w.events.join('; ')+'; Recent simulated plan outcomes (not confirmed dialogue facts): '+JSON.stringify((gc.world.executionJournal||[]).slice(-5).map(x=>({author:x.author,category:x.category,participants:x.participants||[x.author],date:new Date(x.ts).toLocaleDateString('ro-RO')})))+'; sleeping or departing characters should not spontaneously resume without a plausible reason; allow natural farewells. Simulated progress is not proof of completed plans. Use sparingly, not as mandatory topic.';}
function lwSheet(){const g=grp,gc=gchat;if(!g||!gc)return;const ms=gMembers(g),w=lwSnapshot(gc,ms);openSheet(`<h4>Lumea simulată</h4><div class="pad"><p>${esc(w.day)} · ${esc(w.season)} · simulare fictivă locală</p><label><input type="checkbox" id="lwOn" ${gc.world?.enabled?'checked':''}> Activează lumea simulată</label>${w.rows.map(r=>`<p><b>${esc(r.name)}</b><br>${esc(r.activity)} · ${esc(r.location)} (simulată)${r.confirmedLocation?'<br>Locație memorată separat: '+esc(r.confirmedLocation):''}<br>Disponibilitate orientativă: ${r.availability}/100<div style="height:6px;background:#7773;border-radius:5px"><div style="height:6px;width:${r.availability}%;background:#b78ad5;border-radius:5px"></div></div></p>`).join('')}<p>${esc(w.events.join(' · ')||'Nicio vizită simulată acum.')}</p><h4>Cronologie personală (ultimele 6 ore, simulare)</h4>${ms.map(c=>`<details><summary>${esc(c.name)}</summary>${life16History(gc,c,Date.now(),ms).map(e=>`<p>${esc(new Date(e.ts).toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'}))} · ${esc(e.activity)} · ${esc(e.source)}</p>`).join('')}</details>`).join('')}<h4>Execuție planuri (simulare)</h4>${ms.flatMap(c=>life162Projection(gc,c,Date.now()).slice(-5)).map(x=>`<p>${esc(x.author)} · ${esc(x.category)} · ${esc(x.state)}${x.participants?' · împreună: '+esc(x.participants.join(', ')):''} · ${x.progress}% · ${esc(new Date(x.start).toLocaleString('ro-RO'))}</p>`).join('')||'Niciun plan eligibil confirmat.'}<h4>Jurnal personal de execuție</h4>${life162Journal(gc,ms).slice(-10).reverse().map(x=>`<p>${esc(x.author)} · ${esc(x.category)}${x.participants?' · împreună: '+esc(x.participants.join(', ')):''} · finalizat simulat · ${esc(new Date(x.ts).toLocaleString('ro-RO'))}</p>`).join('')||'—'}<h4>Jurnal simulat</h4>${lwTimeline(gc,ms).slice(-6).reverse().map(e=>`<p>${esc(new Date(e.ts).toLocaleString("ro-RO"))}<br>${esc(e.text)}<br><small>${esc(life81Category(e.text))} · importanță ${life81Importance(e.text)}</small></p>`).join('')||'—'}<button class="btn pri" id="lwSave">Salvează</button></div>`);$('#lwSave').onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;gc.world={...gc.world,enabled:$('#lwOn').checked};await gSave(g,gc);lwSheet();};}
function lwProfileSheet(){const g=grp,gc=gchat;if(!g||!gc)return;const ms=gMembers(g);openSheet(`<h4>Firea fiecăruia</h4><div class="pad">${ms.map((c,i)=>`<h4 style="padding-top:12px;border-top:1px solid #7774">${esc(c.name)}</h4>${Object.entries(lwBase(gc,c.id)).map(([k,v])=>`<p>${EM_LABEL[k]} <input type="range" min="0" max="100" id="lw-${i}-${k}" value="${v}" style="width:55%;accent-color:#b78ad5" oninput="this.nextElementSibling.textContent=this.value"><output>${v}</output></p>`).join('')}`).join('')}<button class="btn pri" id="lwProfilesSave">Salvează profilurile</button></div>`);$('#lwProfilesSave').onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;const profiles={};for(const [i,c] of ms.entries()){profiles[c.id]={};for(const k of Object.keys(EM_BASE)){const v=$(`#lw-${i}-${k}`).valueAsNumber;if(!Number.isFinite(v)||v<0||v>100){toast('Valori între 0 și 100.');return;}profiles[c.id][k]=Math.round(v);}}gc.world={...gc.world,profiles};await gSave(g,gc);emSheet();};}
function lwLocalDirector(g,gc,ms){const recent=gc.msgs.filter(m=>m.role==='ai'&&!m.err).slice(-8),last=recent.at(-1),speaker=ms.find(c=>c.id===last?.cid);if(!speaker)return null;const targets=gAddressTargets([last.text],speaker,ms,g).filter(c=>c.id!==speaker.id);if(targets.length!==1)return null;return {acts:[{c:targets[0],do:'reply'}],local:true};}
function emRead(gc,id,now=Date.now()){
  const old=gc.emotional?.states?.[id], elapsed=Math.max(0,now-(old?.ts||now)), factor=Math.pow(.5,elapsed/21600000);
  return Object.fromEntries(Object.entries(lwBase(gc,id)).map(([k,b])=>[k,Math.round(b+(Math.max(0,Math.min(100,Number(old?.[k]??b)||0))-b)*factor)]));
}
function emSignals(text){const t=pnorm(String(text||''));const d={};
  if(/\b(bucur|fericit|minunat|ras|rad|razi|haha|vesel|bravo|haz|glum)\w*/.test(t))d.joy=12;
  if(/\b(energie|odihnit|spor|chef)\w*/.test(t))d.energy=8;
  if(/\b(obosit|obosita|somn|epuizat)\w*/.test(t))d.energy=-15;
  if(/\b(grija|ingrijorat|bolnav|trist|necaz|problema)\w*/.test(t))d.concern=14;
  if(/\b(suparat|cearta|nervos|enervat)\w*/.test(t))d.tension=12;
  if(/\b(multumesc|drag|iubesc|dor|imbratis)\w*/.test(t))d.warmth=10;
  return d;
}
function emApply(gc,id,d,scale,now){const st=emRead(gc,id,now);for(const [k,v] of Object.entries(d))st[k]=Math.max(0,Math.min(100,Math.round(st[k]+v*scale)));gc.emotional.states[id]={...st,ts:now};}
// 14.15.8 — group-only episodic memory, no network requests.
function life8State(gc){return gc.life8||(gc.life8={episodes:[],plans:[],topics:{}});}
function life8Observe(gc,msg){
 if(!msg?.id||msg.err||!['ai','user'].includes(msg.role)||!msg.text)return;
 const a=life8State(gc), text=String(msg.text).slice(0,400), t=pnorm(text), ts=msg.ts||Date.now();
 if(a.episodes.some(e=>e.id===msg.id))return;
 a.episodes.push({id:msg.id,ts,author:msg.role==='user'?'Tu':msg.name,text});a.episodes=a.episodes.slice(-300);
 if(/\b(azi|astazi|maine|poimaine|saptamana viitoare|luni|marti|miercuri|joi|vineri|sambata|duminica)\b/.test(t)&&/\b(vreau|vin|merg|trec|fac|pregatesc|plec|ne vedem|hai|ajut)\w*/.test(t)){
 const d=new Date(ts);let due=null;if(/\b(poimaine|maine|azi|astazi)\b/.test(t)){d.setDate(d.getDate()+(/\bpoimaine\b/.test(t)?2:/\bmaine\b/.test(t)?1:0));d.setHours(0,0,0,0);due=d.getTime();}
 if(!a.plans.some(e=>e.id===msg.id))a.plans.push({id:msg.id,ts,due,author:msg.role==='user'?'Tu':msg.name,text,status:'propus'});a.plans=a.plans.slice(-100);}
 for(const w of geWords(text)){if(w.length<5||/^(pentru|acesta|aceasta|toate|foarte|spune|nimic|astazi|maine|dragul|draga)/.test(w))continue;const old=a.topics[w]||{n:0,ts};a.topics[w]={n:old.n+1,ts};}
 a.topics=Object.fromEntries(Object.entries(a.topics).sort((x,y)=>y[1].ts-x[1].ts).slice(0,500));
}
// Local semantic categories; source statements remain unchanged.
function life81Category(text){const t=pnorm(text);return /\b(pain\w*|framant\w*|aluat\w*)\b/.test(t)?'pâine':/\b(tricot\w*|fular\w*|ochiuri)\b/.test(t)?'tricotat':/\b(muratur\w*|mur[ae]z\w*)\b/.test(t)?'murături':/\b(rufe\w*|spalat\w*)\b/.test(t)?'rufe':/\b(cumpar\w*|magazin\w*)\b/.test(t)?'cumpărături':/\b(gat[ei]\w*|mancar\w*|ciorb\w*)\b/.test(t)?'gătit':/\b(curaten\w*|matur\w*)\b/.test(t)?'curățenie':/\b(vizit\w*|ne vedem|trec pe la)\b/.test(t)?'vizită':/\b(grij\w*|bolnav\w*|sanatat\w*)\b/.test(t)?'grijă':'general';}
function life81Importance(text){return (life81Category(text)!=='general'?2:0)+(/\b(maine|poimaine|promit|am terminat|am hotarat)\b/.test(pnorm(text))?2:0);}
function life81Unique(rows){const seen=new Set();return rows.filter(e=>{const k=(e.author||'')+'|'+pnorm(e.text).replace(/[^\p{L}\p{N}]+/gu,' ').trim();if(seen.has(k))return false;seen.add(k);return true;});}
// 14.15.9: derived shared event candidates, source evidence retained.
function life9Events(a){
 const groups=new Map();
 for(const p of a.plans||[]){
  if(!p.due||['anulat','finalizat'].includes(p.status))continue;
  const category=life81Category(p.text);if(category==='general')continue;
  const key=category+'|'+p.due;
  if(!groups.has(key))groups.set(key,{category,due:p.due,statements:[]});
  groups.get(key).statements.push({author:p.author,text:p.text,status:p.status,id:p.id});
 }
 return [...groups.values()].sort((a,b)=>a.due-b.due).map(e=>({...e,statements:life81Unique(e.statements).slice(-8)}));
}
function life9Agenda(a,now=Date.now()){
 const d=new Date(now);d.setHours(0,0,0,0);const start=d.getTime();d.setDate(d.getDate()+1);const end=d.getTime();
 return (a.plans||[]).filter(p=>p.due>=start&&p.due<end&&!['anulat','finalizat'].includes(p.status));
}
function life8Context(gc,now=Date.now(),speaker=null){
 const a=life8State(gc),recent=gc.msgs.filter(m=>!m.err&&m.role!=='sys').slice(-10),ids=new Set(recent.map(m=>m.id)),words=geWords(recent.map(m=>m.text).join(' '));
 const categories=new Set(recent.map(m=>life81Category(m.text)).filter(k=>k!=="general"));
 const episodes=speaker?deep151Recall(gc,speaker,now).map(({author,text})=>({author,text})):life81Unique(a.episodes.filter(e=>!ids.has(e.id)).slice().reverse()).map(e=>({...e,score:[...geWords(e.text)].filter(w=>words.has(w)).length+(categories.has(life81Category(e.text))?3:0)+life81Importance(e.text)*.25})).filter(e=>e.score>=2).sort((x,y)=>y.score-x.score||y.ts-x.ts).slice(0,3).map(({author,text})=>({author,text}));
 const plans=life81Unique(a.plans.filter(p=>!['finalizat','anulat'].includes(p.status))).sort((x,y)=>Number(y.due!==null&&y.due<=now)-Number(x.due!==null&&x.due<=now)||y.ts-x.ts).slice(0,4).map(p=>({author:p.author,text:p.text,status:p.status,due:p.due===null?null:new Date(p.due).toLocaleDateString('ro-RO')}));
 const topics=Object.entries(a.topics).filter(([w,v])=>v.n>=4&&now-v.ts<86400000).sort((x,y)=>y[1].n-x[1].n).slice(0,5).map(([w])=>w);
 const shared=life9Events(a).filter(e=>e.due>=now-86400000).slice(0,3).map(e=>({...e,statements:e.statements.slice(-3)}));
 return 'Related group plan candidates (same topic and date, not necessarily same event or confirmed participants): '+JSON.stringify(shared)+'. Group-only recalled statements (not verified facts): '+JSON.stringify(episodes)+'. Plans: '+JSON.stringify(plans)+'. Proposed plans are not commitments; never assume attendance or completion. Repeated words, avoid only if topic exhausted: '+topics.join(', ')+'.';
}
function life8Sheet(){const g=grp,gc=gchat;if(!g||!gc)return;const a=life8State(gc);openSheet(`<h4>Planuri și amintiri</h4><div class="pad"><p>Amintiri din grup, nu din conversații private. Planurile sunt propuneri până la confirmare. Categorii locale, fără cereri API.</p><div id="life164Tabs" style="display:flex;flex-wrap:wrap;gap:6px">${['Planuri','Amintiri','Jurnal','Testare'].map((v,i)=>`<button class="btn" data-life164-tab="${i}">${v}</button>`).join('')}</div><section id="life164Pane2" hidden><h4>Agendă azi (intenții, nu fapte)</h4>${life9Agenda(a).map(p=>`<p>${esc(p.author)} · ${esc(p.status)} · ${esc(p.text)}</p>`).join('')||'—'}<h4>Planuri asociate după temă și dată</h4>${life9Events(a).slice(0,10).map(e=>`<p><b>${esc(e.category)}</b> · ${esc(new Date(e.due).toLocaleDateString('ro-RO'))}<br>${e.statements.map(p=>esc(p.author+': '+p.text+' ('+p.status+')')).join('<br>')}</p>`).join('')||'—'}</section><section id="life164Pane0"><h4>Planuri (${a.plans.length})</h4><input id="life163Q" placeholder="Caută: murături, tricotat…"><label>Personaj <select id="life163Author"><option value="">Toți</option>${[...new Set(a.plans.map(p=>p.author||''))].map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><label>Statut <select id="life163Status"><option value="">Toate</option>${['propus','confirmat','finalizat','anulat'].map(v=>`<option>${v}</option>`).join('')}</select></label><label>Data planului (gol = toate datele) <input type="date" id="life163Day" style="width:100%;color-scheme:dark;background:transparent;color:inherit;padding:10px;border:1px solid #777;border-radius:10px"></label><button class="btn" id="life164Reset">Resetează filtrele</button><p id="life164Count"></p><div id="life163Rows"></div></section><section id="life164Pane1" hidden><h4>Amintiri recente (${a.episodes.length})</h4><label>Personaj <select id="life82Author"><option value="">Toți</option>${[...new Set(a.episodes.map(e=>e.author||''))].map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><label>Categorie <select id="life82Category"><option value="">Toate</option>${[...new Set(a.episodes.map(e=>life81Category(e.text)))].map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><div id="life82Rows"></div></section><section id="life164Pane3" hidden><h4>Testare locală</h4><p>Alege un plan eligibil din fila Planuri și apasă Test local. Simularea nu salvează date.</p></section></div>`);document.querySelectorAll("[data-life164-tab]").forEach(b=>b.onclick=()=>{for(let i=0;i<4;i++)$("#life164Pane"+i).hidden=i!==Number(b.dataset.life164Tab);});const draw=()=>{const author=$('#life82Author').value,cat=$('#life82Category').value;$('#life82Rows').innerHTML=life81Unique(a.episodes.slice().reverse()).reverse().filter(e=>(!author||e.author===author)&&(!cat||life81Category(e.text)===cat)).slice(-50).reverse().map(e=>`<p>${esc(new Date(e.ts).toLocaleString('ro-RO'))} · ${esc(e.author||'')} · ${esc(life81Category(e.text))} · importanță ${life81Importance(e.text)}<br>${esc(e.text)}</p>`).join('')||'—';};$('#life82Author').onchange=draw;$('#life82Category').onchange=draw;draw();const drawPlans=()=>{const rows=life163Filter(a.plans,$('#life163Q').value,$('#life163Author').value,$('#life163Status').value,$('#life163Day').value).slice().reverse();$('#life164Count').textContent=rows.length+' / '+a.plans.length+' rezultate';$('#life163Rows').innerHTML=rows.map(p=>{const c=gMembers(g).find(c=>c.name===p.author),reason=life163Reason(p,c),w=life162Window(p,c),shared=w&&life165Shared(gc,w);return `<p><b>${esc(p.author||'')}</b> · ${esc(p.status)}<br>${esc(p.text)}<br>${p.due?esc(new Date(p.due).toLocaleDateString('ro-RO')):'Fără dată'}<br><small>${esc(reason||('Eligibil · '+new Date(w.start).toLocaleString('ro-RO')))}${shared?.participants?' · împreună: '+esc(shared.participants.join(', ')):''}</small><br>${['confirmat','finalizat','anulat'].map(v=>`<button class="btn" data-life8-id="${esc(p.id)}" data-life8-status="${v}">${v}</button>`).join(' ')} ${w?`<button class="btn" data-life163-test="${esc(p.id)}">Test local</button> <button class="btn" data-life165-link="${esc(p.id)}">Leagă activitate comună</button>`:''}</p>`;}).join('')||'Niciun rezultat.';document.querySelectorAll('[data-life8-id]').forEach(b=>b.onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;const p=a.plans.find(x=>x.id===b.dataset.life8Id);if(p){p.status=b.dataset.life8Status;p.statusAt=Date.now();await gSave(g,gc);drawPlans();}});document.querySelectorAll('[data-life165-link]').forEach(b=>b.onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;const p=a.plans.find(x=>x.id===b.dataset.life165Link),members=gMembers(g).map(c=>c.name),qs=a.plans.filter(q=>members.includes(q.author)&&life165Pair(p,q));if(!qs.length){alert('Niciun alt plan confirmat compatibil.');return;}const choice=prompt('Alege participantul (număr):\n'+qs.map((q,i)=>(i+1)+'. '+q.author+' — '+q.text).join('\n'),'1');if(choice===null)return;const q=qs[Number(choice)-1];if(!q||!life165Link(gc,p,q)){alert('Plan incompatibil sau deja asociat.');return;}await gSave(g,gc);life8Sheet();});document.querySelectorAll('[data-life163-test]').forEach(b=>b.onclick=()=>{const p=a.plans.find(x=>x.id===b.dataset.life163Test),c=gMembers(g).find(c=>c.name===p?.author),w=p&&life162Window(p,c);if(w){const v=prompt('Minute de la început (0–'+Math.round((w.end-w.start)/60000)+')','30');if(v!==null&&v.trim()&&Number.isFinite(Number(v)))alert('Test fără salvare: '+w.category+' · progres '+life164Progress(w,w.start+Number(v)*60000)+'%');}});};for(const id of ['life163Q','life163Author','life163Status','life163Day'])$('#'+id).oninput=drawPlans;$('#life164Reset').onclick=()=>{for(const id of ['life163Q','life163Author','life163Status','life163Day'])$('#'+id).value='';drawPlans();};drawPlans();}

// 14.17.0: group-only directional social observations; never changes canon or locked relationships.
function social17Observe(gc,msg,ms,targets){
  if(msg.role!=='ai'||msg.err||!msg.id||!msg.text||!ms.some(c=>c.id===msg.cid))return;
  const state=gc.social17||(gc.social17={events:[]});
  const diag=state.diagnostics||(state.diagnostics=[]);
  if(diag.some(d=>d.id===msg.id)||state.events.some(e=>e.id===msg.id))return;
  const others=ms.filter(c=>c.id!==msg.cid), aliases=c=>{
    const n=pnorm(c.name).split(' ')[0];
    return [...new Set([n,n.endsWith('a')?n.slice(0,-1)+'o':n,...({roxana:['roxanico','roxi'],lacramioara:['lacri','lacramioaro'],marioara:['marioaro'],florica:['florico'],stela:['stelo']}[n]||[])])].filter(Boolean);
  };
  const found=new Map(); let current=null, ambiguous=false;
  const clauses=String(msg.text).split(/[.!?;\n]+/).filter(Boolean);
  for(const clause of clauses){
    let t=pnorm(clause); if(!t)continue;
    const addressed=others.filter(c=>aliases(c).some(n=>new RegExp('(?:^|,\\s*)(?:(?:mai|fa|tanti)\\s+)?'+n+'\\s*,','i').test(String(clause).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim())));
    if(addressed.length===1)current=addressed[0];
    else if(addressed.length>1){current=null;ambiguous=true;continue;}
    const fallback=[...new Set((targets||[]).map(c=>c.id))];
    const dest=current||(!ambiguous&&fallback.length===1?others.find(c=>c.id===fallback[0]):null);
    if(!dest)continue;
    const signals=[];
    if(/\b(multumesc|mersi|iti multumesc)\b/.test(t)&&!/\bnu (?:iti )?multumesc\b/.test(t))signals.push('multumire');
    if(/\b(te ajut|iti dau|ti dau|iti aduc|ti aduc|iti fac|iti tin|iti dau o mana|pot sa te ajut)\b/.test(t)&&!/\bnu (?:te ajut|iti dau|ti dau|iti aduc|ti aduc|pot sa te ajut)\b/.test(t))signals.push(/\b(daca|poate|as putea)\b/.test(t)?'oferta conditionata':'oferta de ajutor');
    if(/\b(imi pare rau|ai grija|sa nu ti|sa nu te)\b/.test(t))signals.push('grija');
    if(/\b(vino|hai pe la mine|te astept|treci pe la mine)\b/.test(t)&&!/\bnu (?:vino|te astept)\b/.test(t))signals.push('invitatie');
    if(signals.length)found.set(dest.id,[...new Set([...(found.get(dest.id)||[]),...signals])]);
  }
  for(const [to,signals] of found)state.events.push({id:msg.id,from:msg.cid,to,ts:msg.ts||Date.now(),signals});
  state.events=state.events.slice(-200);
  diag.push({id:msg.id,from:msg.cid,ts:msg.ts||Date.now(),result:found.size?'semnale: '+found.size: 'fara semnal atribuibil',clauses:clauses.length});
  state.diagnostics=diag.slice(-100);
}
function social17Edges(gc,ms){
  const events=gc.social17?.events||[];
  return ms.flatMap(a=>ms.filter(b=>b.id!==a.id).map(b=>{
    const ev=events.filter(e=>e.from===a.id&&e.to===b.id);
    return {from:a.id,to:b.id,count:ev.length,support:Math.min(100,50+ev.slice(-20).reduce((n,e)=>n+e.signals.filter(x=>x!=='oferta conditionata').length,0)),last:ev.at(-1)};
  }));
}
function social17Context(gc,c,ms){
  const rows=social17Edges(gc,ms).filter(e=>e.from===c.id&&e.count).slice(0,5);
  return 'Social continuity: respond sensitively to explicitly expressed feelings; do not assume feelings or consent, private knowledge, or completed favors. Canon and fixed relationships take priority. '+rows.map(e=>`${ms.find(m=>m.id===e.to).name}: recent public signals from you: ${e.last.signals.join(', ')}`).join('; ');
}
function social17Sheet(){
  if(!grp||!gchat)return;
  const ms=gMembers(grp), edges=social17Edges(gchat,ms), name=id=>ms.find(c=>c.id===id)?.name||'—';
  openSheet(`<h4>Cine pe cine sprijină</h4><div class="pad"><p>Semnale publice observate local; scor orientativ, nu schimbă relațiile fixate. 50 = fără semnale.</p>${edges.map(e=>`<p><b>${esc(name(e.from))} → ${esc(name(e.to))}</b><br>Sprijin: ${e.support}/100 · ${e.count} observații</p>`).join('')}<h4>Evenimente sociale recente</h4>${(gchat.social17?.events||[]).filter(e=>ms.some(c=>c.id===e.from)&&ms.some(c=>c.id===e.to)).slice(-20).reverse().map(e=>`<p>${esc(name(e.from))} → ${esc(name(e.to))}: ${esc(e.signals.join(', '))}</p>`).join('')||'Nicio observație încă.'}<h4>Diagnostic local (ultimele 100)</h4><p>Mesaje analizate: ${(gchat.social17?.diagnostics||[]).length}</p>${(gchat.social17?.diagnostics||[]).slice(-12).reverse().map(d=>`<p>${esc(name(d.from))}: ${esc(d.result)} · ${d.clauses} fragmente</p>`).join('')}</div>`);
}

// 14.17.1: public invitation lifecycle, no background generation.
function reliability156Agreement(gc,msg,ms,targets){
 const s=gc.social171;if(!s||msg.role!=='ai'||msg.err||!msg.id||s.seen?.includes(msg.id))return false;
 const now=msg.ts||Date.now(), actor=ms.find(c=>c.id===msg.cid);if(!actor)return false;
 const t=pnorm(msg.text);if(/\b(daca|poate|vedem|nu pot|nu mai|nu vin|nu ajung|nu stiu|as putea|nu promit)\b/.test(t))return false;
 const explicit=ms.filter(c=>c.id!==actor.id&&[pnorm(c.name).split(' ')[0],...({florica:['florico'],marioara:['marioaro'],stela:['stelo'],lacramioara:['lacri'],roxana:['roxanico']}[pnorm(c.name).split(' ')[0]]||[])].some(n=>new RegExp('(?:^| )'+n+'(?: |$)').test(t)));
 const ids=explicit.length?explicit.map(c=>c.id):[...new Set((targets||[]).map(c=>c.id))].filter(id=>id!==actor.id);if(ids.length!==1)return false;
 const other=ids[0], host=/\b(vino|te astept)\b/.test(t), guest=/\b(vin|ajung|trec)\b/.test(t);if(host===guest)return false;
 const days=[...new Set([...t.matchAll(/\b(poimaine|maine|azi|astazi)\b/g)].map(m=>m[1]==='astazi'?'azi':m[1]))];if(days.length>1)return false;
 const day=t.match(/\b(poimaine|maine|azi|astazi)\b/),d=new Date(now);d.setDate(d.getDate()+(day?.[1]==='poimaine'?2:day?.[1]==='maine'?1:0));d.setHours(0,0,0,0);
 const time=x=>pnorm(x).match(/\b(dupa amiaza|dimineata|pranz|amiaza|seara)\b/)?.[1]?.replace(/^amiaza$/,'pranz');
 const pool=s.items.filter(p=>!p.group&&!p.conditional&&now>=p.ts&&now-(p.updated||p.ts)<172800000&&((host&&p.kind==='intenție de vizită'&&p.status==='intenție')||(guest&&p.kind==='invitație'&&p.status==='propus'))&&p.from===other&&p.to===actor.id&&(!day||!Number.isFinite(p.due)||p.due===d.getTime())&&(!time(p.text)||!time(t)||time(p.text)===time(t)));
 const topics=integrated154Topics(msg.text), matches=pool.filter(p=>topics.includes(p.category));const candidates=matches.length?matches:pool.filter(p=>p.category==='vizită'||!topics.length);if(candidates.length!==1)return false;
 const p=candidates[0];if(!Number.isFinite(p.due)&&day)p.due=d.getTime();if(!time(p.text)&&time(t))p.text+=' · '+time(t);
 p.status='acceptat';p.updated=now;delete p.window;const check=unpConflict(gc,ms,p,now);if(check.state==='conflict')p.status='de reprogramat';else if(check.state==='clear')p.window={start:check.start,end:check.end,estimated:true};
 (s.journal||(s.journal=[])).push({id:p.id,status:p.status,ts:now,source:msg.id});s.journal=s.journal.slice(-200);(s.seen||(s.seen=[])).push(msg.id);s.seen=s.seen.slice(-300);(s.diagnostics||(s.diagnostics=[])).push({id:msg.id,author:actor.name,hits:1,reason:'acord reciproc: '+p.status});s.diagnostics=s.diagnostics.slice(-100);return true;
}
function autonomy155Negotiate(gc,msg,ms,targets){
 const s=gc.social171;if(!s||msg.role!=='ai'||msg.err||!msg.id||s.seen?.includes(msg.id))return false;
 const t=pnorm(msg.text), now=msg.ts||Date.now();
 if(/\b(daca|poate|nu stiu|as putea|vedem|nu promit)\b/.test(t))return false;
 const actor=ms.find(c=>c.id===msg.cid);if(!actor)return false;
 const others=ms.filter(c=>c.id!==actor.id), named=others.filter(c=>{const n=pnorm(c.name).split(' ')[0];const a=[n,n.endsWith('a')?n.slice(0,-1)+'o':n,...({lacramioara:['lacri'],stela:['stelo'],roxana:['roxanico']}[n]||[])];return a.some(x=>new RegExp('(?:^| )'+x+'(?: |$)').test(t));});
 const ids=named.length?named.map(c=>c.id):[...new Set((targets||[]).map(c=>c.id))].filter(id=>id!==actor.id);if(ids.length!==1)return false;
 const other=ids[0], topics=integrated154Topics(msg.text), cat=life81Category(msg.text), dateWord=t.match(/\b(poimaine|maine|azi|astazi)\b/), d=new Date(now);d.setDate(d.getDate()+(dateWord?.[1]==='poimaine'?2:dateWord?.[1]==='maine'?1:0));d.setHours(0,0,0,0);
 const candidates=s.items.filter(p=>!p.group&&!p.conditional&&['propus','acceptat','contrapropus','de reprogramat'].includes(p.status)&&((p.from===other&&p.to===actor.id)||(p.to===other&&p.from===actor.id))&&now>=p.ts&&now-(p.updated||p.ts)<172800000);
 const matching=candidates.filter(p=>p.category===cat||topics.includes(p.category));const pool=matching.length?matching:cat==='general'?candidates:[];if(pool.length!==1)return false;const p=pool[0];
 const cancel=/\b(anulam|nu mai vin|nu mai pot veni|nu mai ajung)\b/.test(t), accept=/\b(vin|ajung|accept|te astept|vino|de acord)\b/.test(t)&&!/\b(nu vin|nu pot|nu ajung)\b/.test(t);
 const counter=!!dateWord&&Number.isFinite(p.due)&&p.due!==d.getTime()&&accept;
 if(!cancel&&!counter&&!(p.status==='contrapropus'&&p.proposedBy!==actor.id&&accept))return false;
 if(cancel){p.status='anulat';delete p.window;}else if(counter){p.previousDue=p.due;p.due=d.getTime();p.status='contrapropus';p.proposedBy=actor.id;p.text=String(msg.text).slice(0,240);delete p.window;}else{p.status='acceptat';const check=unpConflict(gc,ms,p,now);if(check.state==='conflict')p.status='de reprogramat';else if(check.state==='clear')p.window={start:check.start,end:check.end,estimated:true};}
 p.updated=now;(s.journal||(s.journal=[])).push({id:p.id,status:p.status,ts:now,source:msg.id});s.journal=s.journal.slice(-200);(s.seen||(s.seen=[])).push(msg.id);s.seen=s.seen.slice(-300);(s.diagnostics||(s.diagnostics=[])).push({id:msg.id,author:actor.name,hits:1,reason:'negociere: '+p.status});s.diagnostics=s.diagnostics.slice(-100);return true;
}
function social171Observe(gc,msg,ms,targets){
 if(autonomy155Negotiate(gc,msg,ms,targets))return;
 if(reliability156Agreement(gc,msg,ms,targets))return;
 if(msg.role!=='ai'||msg.err||!msg.id||!msg.text||!ms.some(c=>c.id===msg.cid))return;
 const s=gc.social171||(gc.social171={items:[],seen:[],journal:[]});
 if(s.seen.includes(msg.id))return;s.seen.push(msg.id);s.seen=s.seen.slice(-300);
 const now=msg.ts||Date.now(), others=ms.filter(c=>c.id!==msg.cid), fallback=[...new Set((targets||[]).map(c=>c.id))].filter(id=>others.some(c=>c.id===id));
 const record=(p,status)=>{p.status=status;p.updated=now;s.journal.push({id:p.id,status,ts:now,source:msg.id});};
 const aliases=c=>{const n=pnorm(c.name).split(' ')[0];return [n,n.endsWith('a')?n.slice(0,-1)+'o':n,...({roxana:['roxanico','roxi'],lacramioara:['lacri','lacramioaro'],stela:['stelo']}[n]||[])];};
 let current=null, hits=0, reasons=[];
 for(const [i,raw] of String(msg.text).split(/[.!?;\n]+/).entries()){
  const t=pnorm(raw);if(!t)continue;
  const inviteTail=raw.match(/(?:^|[, ]+)\b(?:deci\s+)?(?:vino|veniti|veniți|treci pe la mine)\b[\s\S]*$/i)?.[0];
  const actionRaw=inviteTail||raw, action=pnorm(actionRaw);
  const mixedInvite=!!inviteTail&&/\b(ma duc|merg|trec)\b/.test(t.slice(0,Math.max(0,t.indexOf(action))));
  const addressed=others.filter(c=>aliases(c).some(n=>new RegExp('(?:^|,\\s*)(?:(?:mai|fa|tanti)\\s+)?'+n+'\\s*,','i').test(raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim())));
  if(addressed.length)current=addressed.map(c=>c.id);
  else if(/^(si tu|tu),?\s+(nepoata|nepoate|verisoara|puiule)\b/.test(t))current=[];
  const collective=/\b(fetelor|pe la voi|la voi toate|haideti|veniti)\b/.test(t);
  const explicit=addressed.length===1&&!/\b(fetelor|veniti|haideti|la voi toate)\b/.test(t);
  const groupTarget=collective&&!explicit&&!(current?.length===1&&!/\b(fetelor|veniti|haideti|la voi toate)\b/.test(t));
  const dest=groupTarget?others.map(c=>c.id):(current||fallback);
  const conditional=/\b(daca|poate|as putea|vedem|nu stiu)\b/.test(t);
  const pending=s.items.filter(p=>p.to===msg.cid&&p.status==='propus'&&now>=p.ts&&now-p.ts<172800000&&dest.length===1&&dest[0]===p.from&&(!p.kind||p.kind==='invitație'));
  if(pending.length===1&&!conditional){const p=pending[0];
   const stated=life81Category(raw), date=new Date(now);date.setDate(date.getDate()+(/\bpoimaine\b/.test(t)?2:/\bmaine\b/.test(t)?1:0));date.setHours(0,0,0,0);
   const compatible=(stated==='general'||p.category==='vizită'||stated===p.category)&&(!Number.isFinite(p.due)||! /\b(azi|astazi|maine|poimaine)\b/.test(t)||p.due===date.getTime());
   if(compatible&&/\b(nu pot veni|nu vin|nu pot sa vin|nu ajung|refuz)\b/.test(t)&&!/\b(nu vin cu mana goala|nu vin singura|nu vin degeaba)\b/.test(t)){record(p,'refuzat');hits++;continue;}
   else if(/\b(amanam|reprogramam|alta zi|mai bine poimaine)\b/.test(t)){record(p,'de reprogramat');hits++;continue;}
   else if(compatible&&!p.conditional&&/\b(maine vin (?:io |eu )?la|vin (?:io |eu )?maine la|accept invitatia|vin sigur|da vin|vin cu drag|sigur ca vin|vin negresit|vin la tine|trec pe la tine|vin maine|vin pe la pranz|ajung maine)\b/.test(t)&&!/\b(nu vin|nu ajung|nu pot|nu promit|nu stiu)\b/.test(t)){const check=typeof unpConflict==='function'?unpConflict(gc,ms,p,now):null;if(check?.state==='conflict'){record(p,'de reprogramat');reasons.push('conflict de agendă');}else {record(p,'acceptat');if(check?.state==='clear'&&check.start>=now)p.window={start:check.start,end:check.end,estimated:true};}hits++;continue;}
  }
  let kind=null;
  if(/\b(vino|veniti|hai pe la mine|treci pe la mine|te invit|hai sa facem impreuna|haideti sa)\b/.test(t))kind='invitație';
  else if(/\b(dau o fuga|trec pe la|vin pe la|ma duc pe la|trec si io|trec si eu)\b/.test(t))kind='intenție de vizită';
  else if(/\b(te ajut|va ajut|iti dau|ti dau|iti aduc|ti aduc|dau o mana)\b/.test(t))kind='ofertă de ajutor';
  if(!kind)continue;
  if(kind==='intenție de vizită'&&/\b(?:trec|merg|ma duc)(?: si (?:io|eu))? la magazin\b/.test(t)&&!/\b(?:trec|vin|ma duc) pe la\b/.test(t))continue;
  if(/\bnu (?:veni|veniti|te invit|te ajut|va ajut|iti dau|ti dau|trec|vin|dau o fuga)\b/.test(t)){reasons.push('negație');continue;}
  if(!dest.length||(!groupTarget&&dest.length!==1)){reasons.push('destinatar ambiguu');continue;}
  const category0=/\b(placint\w*|foile subtiri)\b/.test(mixedInvite?action:t)?'plăcinte':life81Category(mixedInvite?actionRaw:raw),category=kind==='intenție de vizită'?'vizită':category0==='general'?(kind==='ofertă de ajutor'?'ajutor':'vizită'):category0;
  const d=new Date(now);let due=null;if(/\b(azi|astazi|maine|poimaine)\b/.test(t)){d.setDate(d.getDate()+(/\bpoimaine\b/.test(t)?2:/\bmaine\b/.test(t)?1:0));d.setHours(0,0,0,0);due=d.getTime();}
  // Collective proposals stay unassigned: no invented individual acceptance or household.
  const to=groupTarget?null:dest[0], status=kind==='invitație'&&!groupTarget?'propus':'intenție';
  if(s.items.some(p=>p.from===msg.cid&&p.to===to&&(p.kind||'invitație')===kind&&p.category===category&&p.due===due&&['propus','intenție','acceptat','contrapropus','de reprogramat'].includes(p.status)&&!!p.conditional===conditional&&now-p.ts<172800000))continue;
  const p={id:msg.id+':'+i,from:msg.cid,to,group:groupTarget,kind,category,due,ts:now,text:raw.trim().slice(0,240),conditional};s.items.push(p);record(p,status);hits++;
 }
 const diag=s.diagnostics||(s.diagnostics=[]);diag.push({id:msg.id,author:ms.find(c=>c.id===msg.cid).name,hits,reason:reasons.join(', ')||(!hits?'fără inițiativă atribuibilă':'')});s.diagnostics=diag.slice(-100);
 s.items=s.items.slice(-100);s.journal=s.journal.slice(-200);
}
function social172Pending(gc,c,now=Date.now()){
 return (gc.social171?.items||[]).filter(p=>((p.to===c.id&&p.status==='propus')||(p.status==='contrapropus'&&p.proposedBy!==c.id&&(p.from===c.id||p.to===c.id)))&&now>=p.ts&&now-(p.updated||p.ts)<172800000);
}
function unp182TopicCategory(text){const t=pnorm(text),k=life81Category(text);if(k!=='general')return k;if(/\b(gaini|oua|dovleac|gutui|placint\w*|gospodar\w*|faina)\b/.test(t))return 'gospodărie';if(/\b(vreme|ploaie|frig|zapada)\b/.test(t))return 'vreme';if(/\b(amintir\w*|copilar\w*|odinioara)\b/.test(t))return 'amintiri';return 'general';}
function social172Topic(gc){
 const rows=(gc.msgs||[]).filter(m=>m.role==='ai'&&!m.err).slice(-8),counts={};
 for(const m of rows){const k=unp182TopicCategory(m.text);if(k!=='general')counts[k]=(counts[k]||0)+1;}
 return Object.entries(counts).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>=3)[0]?.[0]||'';
}
function social171Context(gc,c,ms){
 const now=Date.now(),name=id=>ms.find(m=>m.id===id)?.name||'—';
 const rows=(gc.social171?.items||[]).filter(p=>(p.from===c.id||p.to===c.id||p.group)&&ms.some(m=>m.id===p.from)&&(p.group||ms.some(m=>m.id===p.to))&&now-p.ts<172800000).slice(-4);
 const pending=social172Pending(gc,c,now).filter(p=>ms.some(m=>m.id===p.from));const topic=social172Topic(gc);
 return (pending.length?'Unanswered invitations addressed to you: '+pending.slice(-3).map(p=>name(p.from===c.id?p.to:p.from)+' / '+p.category+' / '+(p.due!=null?new Date(p.due).toLocaleDateString('ro-RO'):'date unspecified')).join('; ')+'. If relevant, explicitly name the inviter and answer in your own words; do not accept if unavailable. ': '')+(topic?'Repeated recent topic: '+topic+'. When naturally resolved, shift to a different relevant topic; do not abruptly interrupt. ':'')+'Social initiative: when natural, offer a visit or shared task based on public memory and current availability. Check your own current activity and existing plans before offering or accepting; if busy, suggest another time. If a topic is exhausted, introduce a relevant different everyday topic. Do not force invitations or speak for others. Explicitly accept, decline or suggest another day if addressed; an agreement is not execution. '+rows.map(p=>`${name(p.from)} → ${p.group?'group':name(p.to)}: ${p.kind||'invitation'} / ${p.category}, ${p.status}${p.conditional?' (conditional proposal)':''}${p.due!==null?' '+new Date(p.due).toLocaleDateString('ro-RO'):''}`).join('; ');
}
function social171Sheet(){if(!grp||!gchat)return;const ms=gMembers(grp),name=id=>ms.find(c=>c.id===id)?.name||'—',s=gchat.social171||{},now=Date.now();openSheet(`<h4>Invitațiile dintre ele</h4><div class="pad"><p>Propuneri publice, nu vizite efectuate. Acordul nu rezervă automat un interval.</p>${(s.items||[]).filter(p=>ms.some(c=>c.id===p.from)&&(p.group||ms.some(c=>c.id===p.to))).slice().reverse().map(p=>`<p><b>${esc(name(p.from))} → ${esc(p.group?"Grup (destinatar neprecizat)":name(p.to))}</b><br>${esc(p.kind||"invitație")} · ${esc(p.category)} · ${esc(p.status==='propus'&&now-p.ts>=172800000?'expirat':p.status)}${p.conditional?' · condiționat':''}<br>${esc(p.text)}<br>${Number.isFinite(p.due)?esc(new Date(p.due).toLocaleDateString('ro-RO')):'Fără dată'}${p.window&&Number.isFinite(p.window.start)&&Number.isFinite(p.window.end)?`<br>Interval orientativ: ${esc(new Date(p.window.start).toLocaleString('ro-RO'))} – ${esc(new Date(p.window.end).toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'}))}`:''}</p>`).join('')||'Nicio invitație încă.'}<h4>Jurnal social</h4>${(s.journal||[]).slice(-20).reverse().map(e=>`<p>${esc(new Date(e.ts).toLocaleString('ro-RO'))} · ${esc(e.status)}</p>`).join('')||'—'}<h4>Diagnostic inițiative</h4>${(s.diagnostics||[]).slice(-20).reverse().map(d=>`<p>${esc(d.author)} · ${d.hits} semnale · ${esc(d.reason)}</p>`).join('')||'—'}</div>`);}

function unpConflict(gc,ms,p,now=Date.now()){
 if(!gc.world?.enabled||!Number.isFinite(p.due))return {state:'unknown',reason:'fără interval verificabil'};
 const t=pnorm(p.text||'');let hour=/\b(dupa amiaza)\b/.test(t)?15:/\b(dimineata)\b/.test(t)?9:/\b(pranz|amiaza)\b/.test(t)?12:/\b(seara)\b/.test(t)?18:null;
 if(hour===null)return {state:'unknown',reason:'oră neprecizată'};
 const d=new Date(p.due);d.setHours(hour,0,0,0);const start=d.getTime(),end=start+3600000;
 if(start<now)return {state:'unknown',reason:'interval trecut'};
 const people=ms.filter(c=>c.id===p.from||c.id===p.to);if(people.length!==2)return {state:'unknown',reason:'destinatar neprecizat'};
 for(const c of people){if((gc.social171?.items||[]).some(q=>q.id!==p.id&&q.status==='acceptat'&&q.window&&(q.from===c.id||q.to===c.id)&&q.window.start<end&&q.window.end>start))return {state:'conflict',reason:c.name+' · angajament social existent',start,end};if(life16State(gc,c,start).asleep||life162Projection(gc,c,now).some(x=>x.start<end&&x.end>start))return {state:'conflict',reason:c.name+' · interval ocupat',start,end};}
 return {state:'clear',reason:'fără conflict detectat în interval orientativ',start,end};
}
function unpCommitments(gc,c,now=Date.now()){return (gc.social171?.items||[]).filter(p=>p.status==='acceptat'&&p.window&&Number.isFinite(p.window.start)&&Number.isFinite(p.window.end)&&p.window.end>now&&(p.from===c.id||p.to===c.id));}
function unpState(gc,ms,now=Date.now()){
 const world=gc.world?.enabled?lwSnapshot(gc,ms,now):null;
 return ms.map(c=>{const w=world?.rows.find(r=>r.id===c.id);return {id:c.id,name:c.name,activity:w?.activity||'necunoscut',availability:w?.availability??null,mood:emRead(gc,c.id,now),commitments:unpCommitments(gc,c,now),pending:social172Pending(gc,c,now).filter(p=>ms.some(m=>m.id===p.from)).map(p=>({from:ms.find(m=>m.id===(p.from===c.id?p.to:p.from))?.name||'—',category:p.category,check:unpConflict(gc,ms,p,now)}))};});
}
function unpContext(gc,c,ms){const row=unpState(gc,ms).find(r=>r.id===c.id);if(!row)return '';return social171Context(gc,c,ms)+' Recent elapsed simulated social slots (not proof of attendance): '+(gc.living15?.journal||[]).filter(e=>e.from===c.id||e.to===c.id).slice(-2).map(e=>e.category+' '+new Date(e.ts).toLocaleDateString('ro-RO')).join('; ')+'. Unified presence (local estimates, not facts): '+row.pending.slice(-2).map(p=>p.from+' / '+p.check.state).join('; ')+'. Upcoming agreed approximate slots: '+row.commitments.slice(0,3).map(p=>p.category+' '+new Date(p.window.start).toLocaleString('ro-RO')).join('; ')+'. If an invitation conflicts with a plan, suggest another time. Unknown schedule is not a confirmed reservation. Never invent agreement or physical presence. If a topic is exhausted, consider memories, news from the village, personal hopes or leisure, without inventing confirmed events.';}
function living15InspectorHtml(gc,members){const ms=[...new Map(members.map(c=>[c.id,c])).values()];return `<h4>Viața personajelor</h4><div class="pad"><p>Stare locală simulată; intervalele sunt orientative, nu rezervări.</p>${[...new Map(unpState(gc,ms).map(r=>[r.id,r])).values()].map(r=>`<p><b>${esc(r.name)}</b><br>${esc(r.activity)} · disponibilitate ${r.availability??'—'}<br>${esc(Object.entries(r.mood).map(([k,v])=>({joy:'Bucurie',energy:'Energie',concern:'Grijă',tension:'Tensiune',warmth:'Căldură'}[k]||k)+': '+v).join(' · '))}<br>Angajamente cu interval orientativ: ${r.commitments.length}${r.commitments.map(p=>`<br>${esc(p.category)} · ${esc(new Date(p.window.start).toLocaleString('ro-RO'))}`).join('')}<br>Invitații în așteptare: ${r.pending.length}${r.pending.map(p=>`<br>${esc(p.from)} · ${esc(p.category)} · ${esc(p.check.reason)}`).join('')}</p>`).join('')}<h4>Continuitate socială simulată</h4>${[...new Map((gc.living15?.journal||[]).map(e=>[e.id,e])).values()].slice(-8).reverse().map(e=>`<p>${esc(ms.find(c=>c.id===e.from)?.name||'—')} → ${esc(ms.find(c=>c.id===e.to)?.name||'—')} · ${esc(e.category)} · ${esc(e.status)} · ${esc(new Date(e.ts).toLocaleString('ro-RO'))}</p>`).join('')||'Niciun interval încheiat.'}<h4>Subiect repetat</h4><p>${esc(social172Topic(gc)||'—')}</p><h4>Memorie socială</h4><p>${(gc.social171?.items||[]).length} inițiative · ${(gc.social17?.events||[]).length} observații</p></div>`;}
// 15.1: derived, bounded group-only behavioral tendencies; no mutation of canon.
function deep151Profile(gc,c,now=Date.now()){
 const rows=(gc.social17?.events||[]).filter(e=>e.from===c.id&&Number.isFinite(e.ts)&&e.ts<=now&&now-e.ts<=30*86400000);
 const unique=[...new Map(rows.map(e=>[JSON.stringify([e.id,e.to]),e])).values()];
 const count=k=>unique.filter(e=>(e.signals||[]).includes(k)).length;
 const weight=k=>unique.reduce((n,e)=>n+((e.signals||[]).includes(k)?Math.pow(.5,(now-e.ts)/(14*86400000)):0),0);
 const bounded=k=>Math.min(8,Math.round(weight(k)));
 return {evidence:unique.length,gratitude:bounded('multumire'),support:bounded('oferta de ajutor'),care:bounded('grija'),initiative:bounded('invitatie'),conditional:count('oferta conditionata')};
}
function deep151Recall(gc,c,now=Date.now()){
 const recent=(gc.msgs||[]).filter(m=>!m.err&&m.role!=='sys').slice(-8),ids=new Set(recent.map(m=>m.id));
 const words=new Set([...geWords(recent.map(m=>m.text||'').join(' '))].filter(w=>w.length>=5));
 const categories=new Set(recent.map(m=>life81Category(m.text||'')).filter(k=>k!=='general'));
 return life81Unique((gc.life8?.episodes||[]).filter(e=>e.id&&!ids.has(e.id)&&e.ts<=now).slice().reverse()).map(e=>{const overlap=[...new Set(geWords(e.text))].filter(w=>words.has(w)).length,semantic=categories.has(life81Category(e.text))?2:0;return {...e, relevance:overlap+semantic,score:overlap+semantic+(e.author===c.name?.5:0)+Math.min(1,Object.keys(emSignals(e.text)).length*.25)};}).filter(e=>e.relevance>=2).sort((a,b)=>b.score-a.score||b.ts-a.ts).slice(0,3);
}
function deep151Context(gc,c){const p=deep151Profile(gc,c);return 'Public behavioral evidence, not fixed traits: '+(p.evidence>=3?`gratitude ${p.gratitude}, help ${p.support}, care ${p.care}, initiative ${p.initiative}. Use only subtle cues when supported by current dialogue.`:'insufficient evidence; preserve baseline.')+' Never override canon, boundaries or independent choices. If appropriate, follow up on a relevant unresolved public plan; do not assume completion.';}
function deep151Html(gc,ms){return '<h4>Evoluție personală · semnale publice</h4><p>Indicii locale, nu modificări ale personalității de bază. Fereastră 30 zile.</p>'+ms.map(c=>{const p=deep151Profile(gc,c);return `<p><b>${esc(c.name)}</b> · ${p.evidence} observații${p.evidence<3?' · dovezi insuficiente':''}<br>Mulțumire ${p.gratitude}/8 · Ajutor ${p.support}/8 · Grijă ${p.care}/8 · Inițiativă ${p.initiative}/8</p>`;}).join('');}
function human153Signals(gc,c){
 const rows=(gc.msgs||[]).filter(m=>!m.err&&['ai','user'].includes(m.role)&&typeof m.text==='string'&&m.text.trim()).slice(-12);
 const own=rows.filter(m=>m.role==='ai'&&m.cid===c.id), counts=new Map(), openings=new Map();
 for(const m of rows.filter(m=>m.role==='ai')){const k=unp182TopicCategory(m.text);if(k!=='general')counts.set(k,(counts.get(k)||0)+1);}
 for(const m of own){const k=pnorm(m.text).replace(/[^a-z0-9 ]/g,' ').trim().split(/\s+/).slice(0,4).join(' ');if(k.split(' ').length>=3)openings.set(k,(openings.get(k)||0)+1);}
 const last=rows.at(-1);return {topics:[...counts].filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>k),repeated:[...openings].filter(([,n])=>n>=2).map(([k])=>k).slice(0,3),own:own.length,question:!!last&&/\?\s*[»”"'\s]*$/.test(last.text),lastUser:last?.role==='user'};
}
function human153Context(gc,c,x={}){
 const p=human153Signals(gc,c);return ['Natural dialogue: follow the active persona and speech profile, vary length and rhythm, express emotion through wording rather than labels. Do not manufacture memories, private disclosures or shared presence.',p.question||x.followup||x.task||p.lastUser?'Address the current question or request before changing topic.':'If the exchange is resolved, a new angle or a relevant own experience is optional; no forced anecdote.',p.topics.length?'Recurring topics: '+p.topics.join(', ')+'. Avoid reopening resolved points.':'',p.repeated.length?'Avoid repeating your recent opening patterns: '+p.repeated.join('; '):'', 'Use only relevant supplied memories; distinguish simulated outcomes from confirmed dialogue facts.'].filter(Boolean).join(' ');
}
function human153Director(gc){const p=human153Signals(gc,{id:null});return 'Prefer speakers with a concrete reason to respond; others may read silently. Preserve explicit addressees and unanswered questions. '+(p.question||p.lastUser?'Resolve the current exchange first.':p.topics.length?'If resolved, allow a different topic rather than repeating '+p.topics.join(', ')+'.':'Allow a relevant new initiative only when natural.');}
function human153Html(gc,ms){return '<h4>Conversație naturală · diagnostic local</h4><p>Ultimele 12 mesaje eligibile; indicii euristice, nu evaluare AI.</p>'+ms.map(c=>{const p=human153Signals(gc,c);return `<p><b>${esc(c.name)}</b> · ${p.own} mesaje proprii<br>Deschideri repetate: ${p.repeated.length}<br>Subiecte recurente în grup: ${esc(p.topics.join(', ')||'—')}</p>`;}).join('');}
function integrated154Topics(text){const t=pnorm(text), out=new Set();const patterns={'pâine':/\b(pain\w*|pit[ae]\w*|aluat\w*|framant\w*|faina)\b/,'rufe':/\b(rufe\w*|spalat\w*|cearsaf\w*|lighean\w*)\b/,'tricotat':/\b(tricot\w*|ochiuri|ata rosie|fular\w*)\b/,'murături':/\b(muratur\w*|saramur\w*|gogonele)\b/,'gătit':/\b(placint\w*|ciorb\w*|retet\w*)\b/,'iarnă':/\b(lemne\w*|soba|focul|iarna)\b/,'animale':/\b(gaini\w*|oua|pasari)\b/,'vreme':/\b(ploaie|frig\w*|zapada|vreme)\b/,'lectură':/\b(carte\w*|citit\w*|citesc|romanul)\b/,'cumpărături':/\b(magazin\w*|cumpar\w*|piata)\b/,'grădină':/\b(gradin\w*|dovle\w*|gutui\w*)\b/};for(const [k,re] of Object.entries(patterns))if(re.test(t))out.add(k);const k=unp182TopicCategory(text);if(!out.size&&k!=='general')out.add(k);return [...out];}
function integrated154State(gc,c,now=Date.now()){const rows=(gc.msgs||[]).filter(m=>!m.err&&['ai','user'].includes(m.role)&&m.text).slice(-16),counts=new Map();for(const m of rows.slice(-10).filter(m=>m.role==='ai'))for(const k of integrated154Topics(m.text))counts.set(k,(counts.get(k)||0)+1);const cooldown=[...counts].filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]).map(([k])=>k);const recent=new Set(rows.slice(-8).flatMap(m=>integrated154Topics(m.text)));const experiences=c?life152Experiences(gc,c,now).filter(e=>!recent.has(e.category)&&!cooldown.includes(e.category)).slice(0,1):[];const last=rows.at(-1);return {cooldown,experiences,protect:last?.role==='user'||/\?/.test(last?.text||'')};}
function autonomy155Context(gc,c){const counts=new Map();for(const m of (gc.msgs||[]).filter(m=>m.role==='ai'&&!m.err).slice(-48))for(const k of integrated154Topics(m.text))counts.set(k,(counts.get(k)||0)+1);const saturated=[...counts].filter(([,n])=>n>=8).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k])=>k);return 'Across recent exchanges, avoid restarting saturated themes after resolution: '+(saturated.join(', ')||'none')+'. A changed date is a counterproposal, not agreement; wait for the other participant. Never invent past-year anecdotes, ingredients or outcomes as established memories. Treat simulation as fictional estimates; explicit dialogue takes priority. Do not repeat an agreed plan just to fill a turn. Prefer distinct interests from your own profile, or a new present-tense thought.';}
function integrated154Context(gc,c,x={}){const p=integrated154State(gc,c);if(p.protect||x.task||x.followup)return 'Answer the active request first; topic cooldown never overrides an open exchange.';return 'After resolving the current exchange, avoid restarting these saturated topics: '+(p.cooldown.join(', ')||'none')+'. Prefer a genuinely different everyday subject, not a paraphrase. Alternate concise reactions with fuller replies; preserve individual speech and independent choices. '+(p.experiences.length?'Optional own completed simulated experience: '+p.experiences[0].category+' on '+new Date(p.experiences[0].ts).toLocaleDateString('ro-RO')+'. Mention naturally if appropriate, without inventing details.':'No unused recent own experience selected; do not invent one.');}
function integrated154Html(gc,ms){const p=integrated154State(gc,null);return '<h4>Inteligență integrată · diagnostic local</h4><p>Teme în pauză orientativă: '+esc(p.cooldown.join(', ')||'—')+'</p><p>Prioritate dialog: '+(p.protect?'întrebare / utilizator':'tranziție permisă dacă dialogul s-a încheiat')+'</p>'+ms.map(c=>'<p><b>'+esc(c.name)+'</b> · experiență disponibilă: '+esc(integrated154State(gc,c).experiences.map(e=>e.category).join(', ')||'—')+'</p>').join('');}
function unpSheet(){if(!grp||!gchat)return;const ms=gMembers(grp);openSheet(living15InspectorHtml(gchat,ms).replace(/<\/div>$/,deep151Html(gchat,ms)+life152Html(gchat,ms)+human153Html(gchat,ms)+integrated154Html(gchat,ms)+"</div>"));}

function emObserve(gc,msg,ms,g){if(!msg||msg.err||!['user','ai'].includes(msg.role)||!msg.text)return;
  life8Observe(gc,msg);
  const e=gc.emotional||(gc.emotional={states:{},memory:[],candidates:[],seen:[]}); if(e.seen.includes(msg.id))return;
  e.seen.push(msg.id);e.seen=e.seen.slice(-150);const now=msg.ts||Date.now(),d=emSignals(msg.text);
  const speaker=ms.find(c=>c.id===msg.cid), targets=speaker?gAddressTargets([msg.text],speaker,ms,g):gMentioned(msg.text,ms,true);
  social17Observe(gc,msg,ms,targets);
  social171Observe(gc,msg,ms,targets);
  if(Object.keys(d).length){for(const c of ms){const scale=c===speaker?1:targets.includes(c)?0.65:msg.role==='user'&&!targets.length?.45:.2;emApply(gc,c.id,d,scale,now);}
    e.memory.push({id:msg.id,ts:now,author:msg.role==='user'?'Tu':msg.name,signals:Object.keys(d)});e.memory=e.memory.slice(-30);}
  if(/\b(maine|poimaine|luni|marti|miercuri|joi|vineri|sambata|duminica)\b/.test(pnorm(msg.text))&&/\b(vin|merg|trec|plec|ne vedem|intalnim|vizita)\w*/.test(pnorm(msg.text))){e.candidates.push({id:msg.id,ts:now,text:String(msg.text).slice(0,240)});e.candidates=e.candidates.slice(-20);}
}
function emContext(gc,ms){return 'Temporary local mood estimates (not facts or personality changes): '+ms.map(c=>c.name+': '+Object.entries(emRead(gc,c.id)).map(([k,v])=>k+' '+v).join(', ')).join('; ')+'. Use only as subtle tone cues and optional speaker relevance; direct addresses, autonomy and current dialogue take priority. Never mention scores.';}
function emSheet(){const g=grp,gc=gchat;if(!g||!gc)return;const e=gc.emotional||{};openSheet(`<h4>Starea emoțională</h4><div class="pad"><p>Estimări locale, nu emoții reale. Revenire la bază: timp de înjumătățire 6 ore.</p>${gMembers(g).map(c=>`<p><b>${esc(c.name)}</b><br>${Object.entries(emRead(gc,c.id)).map(([k,v])=>`<span>${EM_LABEL[k]}: ${v}/100</span><div style="height:5px;background:#7773;border-radius:5px;margin:4px 0"><div style="height:5px;width:${v}%;background:#b78ad5;border-radius:5px"></div></div>`).join(' · ')}</p>`).join('')}<h4>Semnale recente</h4>${(e.memory||[]).slice(-8).reverse().map(m=>`<p>${esc(m.author||'')}: ${esc(m.signals.map(k=>EM_LABEL[k]).join(', '))}</p>`).join('')||'—'}<h4>Planuri detectate (neconfirmate)</h4>${(e.candidates||[]).map((m,i)=>`<p>${esc(m.text)} <button class="btn" data-em-confirm="${i}">Confirmă ca plan</button></p>`).join('')||'—'}<button class="btn" id="emReset">Resetează stările emoționale</button></div>`);document.querySelectorAll('[data-em-confirm]').forEach(b=>b.onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;const i=Number(b.dataset.emConfirm),m=e.candidates[i];if(!m)return;gc.giEvents=[...(gc.giEvents||[]), 'PLAN: '+m.text].slice(-20);e.candidates.splice(i,1);await gSave(g,gc);emSheet();});$('#emReset').onclick=async()=>{if(gbusy||gSpect||grp!==g||gchat!==gc)return;if(gc.emotional)gc.emotional.states={};await gSave(g,gc);emSheet();};}

function giPersistent(gc){return {events:(gc.giEvents||[]).slice(-20),locations:gc.giLocations||{}};}
function giPersistentSheet(){const g=grp,gc=gchat;if(!g||!gc)return;const state=giPersistent(gc);openSheet(`<h4>Evenimente și locații</h4><div class="pad"><p>Evenimente confirmate sau planificate (unul pe rând; prefix FINALIZAT: pentru evenimente încheiate)</p><textarea id="giEvents" rows="6">${esc(state.events.join('\n'))}</textarea><p>Locații confirmate (nume: locație; una pe rând). Necunoscut dacă lipsește.</p><textarea id="giLoc" rows="6">${esc(Object.entries(state.locations).map(([k,v])=>({joy:'Bucurie',energy:'Energie',concern:'Grijă',tension:'Tensiune',warmth:'Căldură'}[k]||k)+': '+v).join('\n'))}</textarea><button class="btn pri" id="giSave">Salvează</button></div>`);$('#giSave').onclick=async()=>{gc.giEvents=$('#giEvents').value.split('\n').map(x=>x.trim().slice(0,300)).filter(Boolean).slice(-20);gc.giLocations=Object.fromEntries($('#giLoc').value.split('\n').filter(x=>x.includes(':')).slice(0,30).map(x=>[x.split(':')[0].trim().slice(0,80),x.slice(x.indexOf(':')+1).trim().slice(0,150)]));await gSave(g,gc);closeSheet();};}
function giInspector(){const gc=gchat;if(!gc)return;openSheet(`<h4>Cine a fost ales să vorbească</h4><div class="pad"><p>Ultima selecție: ${esc((gc.giTrace?.selected||[]).join(', ')||'—')}</p><p>Sursă: ${esc(gc.giTrace?.source||'—')}</p><p>Repetiție respinsă: ${esc(gc.giTrace?.duplicate||'—')}</p><p>Checkpoint: ${gc.giCheckpoint?gc.giCheckpoint.left+' intervenții rămase':'—'}</p><p>Evenimente: ${(gc.giEvents||[]).length}</p>${natInspectorHTML(gc)}</div>`);}
// 17.5: ce a cântărit motorul de conversație la ultima rundă (scoruri interne, nu apar niciodată în conversație)
function natInspectorHTML(gc){
  const t = gc.giTrace || {}, rs = t.reasons || [], turns = Object.values(t.turns || {});
  if(!rs.length && !turns.length) return '';
  return `<h4>Relevanță (ultima rundă)</h4>${rs.map(r => `<p><b>${esc(r.name)}</b> · ${r.score}${r.why && r.why.length ? ' · ' + esc(r.why.join(', ')) : ''}</p>`).join('')}`
    + (turns.length ? `<h4>Cum a scris fiecare</h4>${turns.map(x => `<p><b>${esc(x.name)}</b> · lungime: ${esc(x.length)}${x.addressed ? ' · i s-a adresat' : ''}${x.guard && x.guard.length ? '<br><small>' + x.guard.map(esc).join('<br>') + '</small>' : ''}</p>`).join('')}` : '')
    + ((t.silent || []).length ? `<p>Au ales să tacă: ${esc(t.silent.join(', '))}</p>` : '');
}
async function giCleanErrors(){const g=grp,gc=gchat;if(!gc||gbusy||gSpect)return;const n=gc.msgs.length;gc.msgs=gc.msgs.filter(m=>!(m.err&&geCredit(m.err)));await gSave(g,gc);if(grp===g)renderGroup();toast('Erori de credit eliminate: '+(n-gc.msgs.length));}
function geWords(t){return new Set(pnorm(String(t||'')).split(/\s+/).filter(w=>w.length>3));}
function geSimilarity(a,b){const x=geWords(a),y=geWords(b);return [...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size);}
function geDuplicate(t,gc){return geWords(t).size>=8 && gc.msgs.filter(m=>m.role==='ai'&&!m.err).slice(-8).some(m=>geSimilarity(t,m.text)>=.68);}
function geSheet(){const gc=gchat, a=gc?.economyLast||{}, live=gSpect?.g===grp?gSpect:null, t=live?.stats||a; openSheet(`<h4>Costul grupului</h4><div class="pad"><p>Buget estimat: $0.25 / sesiune</p><p>Cost raportat estimat: $${Number(live?.spent??a.spent??0).toFixed(4)}</p><p>Intrare: ${t.inp||0} · Ieșire: ${t.out||0}<br>Cache citit: ${t.cr||0} · Cache scris: ${t.cw||0}<br>Cereri procesate: ${t.calls||0} · încercate: ${t.attempted||0} · respinse HTTP: ${t.rejected||0}</p><p>Sesiune: ${esc(live?.id||a.sessionId||"anterioară")} · ${live?"activă":"salvată"}<br>Răspunsuri fără text: ${t.empty||0} · personaje: ${t.characterEmpty??'—'} · regizor: ${t.directorEmpty??'—'} · cost rezervat (usage incomplet): ${t.uncertain||0}</p><h4>Cost pe rol</h4>${Object.entries(t.breakdown||{}).map(([k,v])=>`<p>${esc(k.startsWith("personaj:")?(charById(k.slice('personaj:'.length))?.name||k):k)}: $${v.cost.toFixed(4)} · ${v.calls} cereri</p>`).join('')||'—'}<p>Ultima estimare: ${t.next? '$'+Number(t.next.estimate).toFixed(4)+' · '+esc(t.next.model)+' · '+t.next.tokens+' tokeni intrare · disponibil înainte: $'+Number(t.next.remaining).toFixed(4):'—'}</p><p>${esc(live?.reason||a.reason||'Tarifele sunt cele configurate în aplicație.')}</p><p>Cache prefix static la replici Spectator; regizor fără cache. Confirmare prin contoarele furnizorului. Context recent comprimat · protecție credit activă.</p></div>`);}
function visualThinking(model){return {type:/^claude-(?:sonnet|opus|haiku)-5-5(?:$|-)/i.test(String(model))?'between_tools':'disabled'};}
async function streamOnce(sys, msgs, {max = 700, signal, onText, cid, aux, meta, tag, cold, conv, eco, hist, uc, groupSession} = {}){
  let model = eco ? modelFor(true) : modelFor(aux);   // 9.49: eco = mesaj simplu → modelul mic, cu tot contextul personajului
  // 8.17: conversația rămâne în cache 1 oră (nu 5 minute): la pauze mai lungi istoricul se recitește la 5-10% din preț
  // 8.19: primul mesaj după o pauză (cache-ul a expirat oricum) scrie la 1,25× (5 min); de la al doilea trece pe 1 oră
  // 9.0: cache doar pentru conversații (conv); pașaportul, jurnalul, planificarea pozelor etc. se trimit o singură dată,
  //      iar scrierea în cache (2× pe 1 h, 1,25× pe 5 min) ar fi fost plătită degeaba
  const ttl = conv && !aux && !eco && !cold && S.cacheTtl !== '5m' ? '1h' : '';
  const httl = ttl && hist === '5m' ? '' : ttl;   // 9.49: cache inteligent: istoricul pe 5 min cât vorbiți repede (fișa rămâne pe 1 oră)
  if(!hasKey('anthropic')) throw new Error('Lipsește cheia Anthropic. Deschide Setări.');
  if(groupSession && mdlThinks(model)) max += 1500;   // 17.32: gândirea intră în aceeași limită
  const payload={model,max_tokens:max,stream:true,system:[{type:'text',text:sys,...(conv?{cache_control:ttl?{type:'ephemeral',ttl:'1h'}:{type:'ephemeral'}}:{})}],messages:provMsgs(conv?msgs:msgs.map(x=>x._cache||x._cacheAt!=null?{...x,_cache:false,_cacheAt:null}:x),httl)};
  if(groupSession && cid){
    payload.system=giStaticBlocks(sys,!!conv);
    const fit=giFitRequest(groupSession,payload,model,max,!!conv,cid);
    model=payload.model=fit.model; max=payload.max_tokens=fit.max;
    groupSession.stats.context={system:giBytes(payload.system),history:giBytes(payload.messages),blocks:payload.system.map(b=>giBytes(b.text)),model,max,cache:!!conv};
  }
  if(groupSession) giThinking(payload);
  if(tag==='pozeai' && !/^claude-haiku(?:-|$)/i.test(String(model)) && !mdlThinks(model)) payload.thinking=visualThinking(model);
  mdlPayload(payload, model);
  const reservation=groupSession?geReserve(groupSession,payload.system,payload.messages,max,model,!!conv):0;
  if(groupSession) groupSession.stats.attempted=(groupSession.stats.attempted||0)+1;
  const send = () => fetch(apiUrl('anthropic', '/v1/messages'), {method:'POST', signal, headers:apiHeaders('anthropic', {
        'content-type':'application/json', 'anthropic-version':'2023-06-01'}),
        body: safeJSON(payload)});
  let res; try{ res = await send(); if(res.status === 400 && mdlRefused(400, await errText(res), payload, model)) res = await send(); }catch(e){if(groupSession) giAccount(groupSession,null,model,reservation,cid,false,'');throw e;}
  if(!res.ok){ if(groupSession) groupSession.stats.rejected=(groupSession.stats.rejected||0)+1; let e=new Error(await errText(res));if(creditHit('a',e))e=new Error('Credit insuficient la Anthropic. Reîncarcă-l, apoi apasă Reîncearcă.');e.http=res.status;if(meta){meta.model=model;meta.max=max;}if(groupSession)giProviderDiag(groupSession,e,cid?charById(cid):null,meta);throw e; }
  creditBack('a');
  const rd = res.body.getReader(), dec = new TextDecoder();
  let buf = '', full = '', usage = null, stop = null, ended = false; const blocks=new Set();
  try{
  for(;;){
    let done, value;
    try{ ({done, value} = await rd.read()); }catch(e){ if(e.name === 'AbortError' || !full) throw e; break; }
    if(done){buf+=dec.decode()+"\n";}else buf += dec.decode(value, {stream:true});
    let i;
    while((i = buf.indexOf('\n')) >= 0){
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if(!line.startsWith('data:')) continue;
      const d = line.slice(5).trim(); if(!d || d === '[DONE]') continue;
      let j; try{ j = JSON.parse(d); }catch(e){jErr(e,'streamOnce'); continue; }
      if(j.type==='content_block_start') blocks.add(j.content_block?.type||'unknown');
      if(j.type==='content_block_delta') blocks.add(j.delta?.type||'unknown');
      let piece = '';
      if(j.type === 'content_block_delta' && j.delta?.text) piece = j.delta.text;
      else if(j.type === 'content_block_start' && j.content_block?.type === 'text') piece = j.content_block.text || '';
      else if(j.type === 'message_start' && j.message?.usage) usage = {...j.message.usage};
      else if(j.type === 'message_delta'){ if(j.usage) usage = Object.assign(usage || {}, j.usage); if(j.delta?.stop_reason) stop = j.delta.stop_reason; }
      else if(j.type === 'message_stop') ended = true;
      else if(j.type === 'error'){ const e = new Error(j.error?.message || 'eroare de la furnizor'); throw creditHit('a', e) ? new Error('Credit insuficient la Anthropic. Reîncarcă-l, apoi apasă Reîncearcă.') : e; }   // 17.58: și când se termină la mijlocul cererii
      if(piece){ full += piece; onText && onText(full); }
    }
    if(done) break;
  }
  } finally { if(groupSession) giAccount(groupSession,usage,model,reservation,cid,ended,full); { const tg = tag || (aux ? 'fundal' : 'chat');   // 9.96: defalcarea doar unde are sens (conversații, grupuri, apeluri)
      recordTokens(cid, usage, model, tg, 1, !aux, aux || !['chat', 'grup', 'apel'].includes(tg) ? '' : uc || (!conv ? 'singur' : eco ? 'haiku' : 'nou')); } if(meta){ meta.model=model; meta.max=max; meta.blocks=[...blocks]; meta.output=usage?.output_tokens??null; meta.stop = stop || (ended ? 'end_turn' : 'cut'); if(usage) meta.u = {cw:usage.cache_creation_input_tokens || 0, cr:usage.cache_read_input_tokens || 0}; } }
  return full;
}
// taie textul la ultima propoziție (sau acțiune) încheiată; dacă ar pierde prea mult, îl lasă cu „…”
function trimToSentence(t){
  t = String(t || '').trimEnd(); if(!t) return t;
  if(/[.!?…”"*)\]]$/.test(t)) return t;
  let best = -1; const re = /[.!?…](?=\s|$)|\*(?=\s|$)/g; let mm;
  while((mm = re.exec(t))) best = mm.index + 1;
  if(best > t.length * .45) return t.slice(0, best).trimEnd();
  return t.replace(/\s+\S*$/, '') + '…';
}
// 8.9.1: JSON tolerant: ghilimele neescapate în texte, rânduri noi, virgule în plus, răspuns tăiat la jumătate
function repairJSON(s){
  let out = '', inStr = false; const stack = [];
  for(let i = 0; i < s.length; i++){
    const ch = s[i];
    if(inStr){
      if(ch === '\\'){ out += ch + (s[i + 1] ?? ''); i++; continue; }
      if(ch === '"'){ let j = i + 1; while(j < s.length && /\s/.test(s[j])) j++; const nx = s[j]; if(nx === undefined || ',}]:'.includes(nx)){ inStr = false; out += ch; } else out += '\\"'; continue; }
      if(ch === '\n'){ out += '\\n'; continue; }
      if(ch === '\r' || ch === '\t'){ out += ' '; continue; }
      out += ch; continue;
    }
    if(ch === '"'){ inStr = true; out += ch; continue; }
    if(ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    else if(ch === '}' || ch === ']') stack.pop();
    out += ch;
  }
  if(inStr) out += '"';
  out = out.replace(/,\s*$/, '');
  while(stack.length) out += stack.pop();
  return out.replace(/,\s*([}\]])/g, '$1');
}
/* 17.46: răspunsul bun se pierdea când modelul mai scria ceva după el (o explicație, o a doua variantă). Acum se iau obiectele întregi din text;
   dintre ele, cel mai complet (la egalitate, ultimul: varianta corectată). Doar dacă nu iese nimic se repară textul. */
const jsonTry = t => { try{ const x = JSON.parse(t); return x && typeof x === 'object' && !Array.isArray(x) ? x : null; }catch(_){ return null; } };   // nereușita e normală aici: se încearcă altfel
function jsonPieces(s){
  const out = []; let from = -1, deep = 0, str = false;
  for(let i = 0; i < s.length; i++){ const ch = s[i];
    if(from < 0){ if(ch === '{'){ from = i; deep = 1; str = false; } continue; }
    if(str){ if(ch === '\\') i++; else if(ch === '"') str = false; continue; }
    if(ch === '"') str = true; else if(ch === '{') deep++; else if(ch === '}' && !--deep){ out.push(s.slice(from, i + 1)); from = -1; } }
  return out;
}
const jsonBest = L => L.filter(Boolean).reduce((a, x) => !a || Object.keys(x).length >= Object.keys(a).length ? x : a, null);
// refuz scris în cuvinte, fără niciun obiect: aceeași întrebare pusă iar primește același răspuns
const refusedText = t => { const s = String(t || '').trim(); return !s.includes('{') && /^(?:I(?:['’]m| am)? (?:can(?:['’]t|not)|won['’]t|not able|unable|sorry)|I(?:['’]m| am) (?:sorry|unable)|Sorry|Nu pot|Îmi pare rău)/i.test(s); };
function parseJSON(t){
  const s = String(t).replace(/```(?:json)?/gi, ''), a = s.indexOf('{');
  if(a < 0) throw new Error('Răspuns neașteptat de la AI.');
  const got = jsonPieces(s).map(jsonTry); if(got[0]) return jsonBest(got);
  let src = s.slice(a);
  for(let k = 0; k < 40 && src.length > 1; k++){
    const x = jsonTry(repairJSON(src)); if(x) return x;
    const cut = Math.max(src.lastIndexOf(','), src.lastIndexOf('{', src.length - 2), src.lastIndexOf('[', src.length - 2));   // renunțăm la ultimul element neterminat
    if(cut <= 0) break; src = src.slice(0, cut);
  }
  const late = jsonBest(got); if(late) return late;
  throw new Error('Răspunsul AI n-a ieșit complet. Mai încearcă.');
}

/* ───────── poză → descriere 1:1 ───────── */
const DESC_PROMPT = `Descrie persoana sau personajul din imagine cât mai fidel, 1:1, astfel încât cineva să-l poată recunoaște sau redesena exact.
Include, unde se vede: vârsta aparentă, forma feței, ochii (culoare, formă), sprâncenele, nasul, buzele, tenul, părul (culoare, lungime, textură, coafură), părul facial, constituția și înălțimea aparentă, semnele distinctive (alunițe, pistrui, tatuaje, piercinguri, ochelari), hainele și accesoriile, expresia și postura.
Descrie doar ce se vede, fără presupuneri despre personalitate. Nu inventa ce nu se vede.
Răspunde STRICT cu JSON, fără alt text:
{"aspect":"descrierea în română, la persoana a III-a, 5-8 propoziții naturale","look":"the same physical description in English as comma-separated tags for an image generator, max 70 words, face and hair first","outfit":"only visible clothing and accessories, colors, cut and materials, without extrapolating off frame; empty if no clothing is visible","stil":"photo|anime|illustration|3d","nume":["3 prenume diferite care s-ar potrivi cu înfățișarea și stilul persoanei; amestecă românești și internaționale"]}`;
async function describePhoto(blob){
  const b64 = await blobToB64(blob);
  const out = await stream('Ești un observator atent care descrie imagini cu precizie.', [{role:'user', text:DESC_PROMPT, image:b64}], {max:1200, aux:true, tag:'profil'});   // 9.80: pe Haiku (vede bine pozele, de ~20× mai ieftin)
  const j = parseJSON(out);
  return {aspect: faraLiniute(String(j.aspect || '').trim()), look: String(j.look || '').trim(), stil: ['photo','anime','illustration','3d'].includes(j.stil) ? j.stil : 'photo',
    outfit:typeof j.outfit === 'string' ? j.outfit.trim().slice(0,500) : '',
    names: (Array.isArray(j.nume) ? j.nume : []).map(x => String(x).trim()).filter(x => x && x.length < 30).slice(0, 3)};
}
async function verifyPhoto(blob, aspect, look){
  const b64 = await blobToB64(blob);
  const ask = `Mai jos e descrierea scrisă a persoanei din imagine. Compar-o cu imaginea, detaliu cu detaliu: vârstă, față, ochi, sprâncene, nas, buze, ten, păr (culoare, lungime, coafură), constituție, semne distinctive, haine, accesorii, expresie.
Corectează tot ce e greșit, adaugă ce se vede și lipsește, scoate ce nu se vede în imagine. Păstrează neschimbate formulările corecte.

DESCRIEREA (română):
${aspect || '(goală)'}

DESCRIEREA PENTRU IMAGINI (engleză):
${look || '(goală)'}

Răspunde STRICT cu JSON, fără alt text:
{"corecturi":["fiecare corectură, scurt: «era X, în poză e Y» sau «adăugat: …» sau «scos: …»"],"aspect":"descrierea completă corectată, în română, 5-8 propoziții","look":"the full corrected English tag description, max 70 words, face and hair first"}
Dacă descrierea se potrivește perfect, "corecturi" e o listă goală.`;
  for(let attempt = 0; attempt < 2; attempt++){
    const meta = {};
    const text = attempt ? ask + '\nReturnează doar un obiect JSON valid, cu cheile corecturi, aspect și look.' : ask;
    const out = await stream('Compară descrierea cu imaginea. Răspunde cu JSON.', [{role:'user',text,image:b64}], {max:1500,aux:true,tag:'profil',meta});
    if(meta.stop === 'refusal') throw new Error('Serviciul AI a refuzat analiza imaginii. Descrierea ta a rămas salvată în editor.');
    let j;
    try{ j = parseJSON(out); }catch(e){jErr(e,'verifyPhoto'); continue; }
    if(!j || !Array.isArray(j.corecturi) || typeof j.aspect !== 'string' || typeof j.look !== 'string') continue;
    return {fixes:j.corecturi.filter(x => typeof x === 'string').map(x => faraLiniute(x.trim())).filter(Boolean),
      aspect:faraLiniute(j.aspect.trim()) || aspect,look:j.look.trim() || look};
  }
  throw new Error('Serviciul AI nu a întors o comparație validă după două cereri. Poți păstra sau edita manual descrierea.');
}
async function draftCharacter(d){
  const ask = `Creez un personaj pentru o aplicație de conversație.
Nume: ${d.name || '(alege tu un nume potrivit)'}
Aspect: ${d.aspect || '(necunoscut)'}
Ce am scris deja despre el: ${d.persona || '(nimic, inventează ceva potrivit cu aspectul)'}
${d.tag ? 'Pe scurt: ' + d.tag : ''}

Păstrează tot ce am scris și dezvoltă natural. Răspunde STRICT cu JSON:
{"name":"…","aspect":"${d.aspect ? 'lasă gol' : 'înfățișarea unui adult (peste 25 de ani), 4-6 propoziții: vârstă, față, ochi, păr, constituție, stil vestimentar'}","tag":"o frază scurtă și atrăgătoare pentru card, max 90 de caractere","persona":"personalitate, trecut, ce-i place, cum se poartă, relația cu interlocutorul; 5-8 propoziții, la persoana a II-a (Ești…, Îți place…)","speech":"stilul de vorbire în câteva cuvinte","greet":"prima replică, 1-3 propoziții, cu o acțiune între *asteriscuri*"}`;
  const out = await stream('Ești un scriitor de personaje. Scrii în română corectă, cu diacritice, fără liniuțe de dialog.', [{role:'user', text:ask}], {max:1200});
  const j = parseJSON(out);
  for(const k of Object.keys(j)) j[k] = faraLiniute(String(j[k] || '').trim());
  return j;
}

