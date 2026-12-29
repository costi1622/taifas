// Taifas — păstrarea conversațiilor și a pozelor (parte din aplicație; se încarcă după app.js)
/* 17.30. Trei feluri în care o poză putea dispărea din chat, și ce le oprește:
   (1) două copii ale aceleiași conversații: un lucru din fundal (rezumat, fapte, mesaj programat) ținea copia veche și, când termina,
       o salva peste cea nouă. Acum fiecare conversație are un singur obiect în memorie (chatLive);
   (2) a doua fereastră Taifas (aplicația + o filă): fiecare salvare poartă un semn (crv:<cheie>). Dacă semnul din bază nu e cel știut,
       cele două versiuni se îmbină mesaj cu mesaj, în aceeași tranzacție, în loc să se suprascrie;
   (3) aplicația închisă cât se face poza: cererea e notată (pj:<mesaj>), iar la redeschidere poza e luată de la Runware. */
const chatLive = new Map(), chatBase = new WeakMap();
const crvKey = key => 'crv:' + key;
const chatSeen = ch => new Map((ch.msgs || []).filter(m => m && m.id).map(m => [m.id, m.img || '']));
function chatHeld(key){ const r = chatLive.get(key), ch = r && r.deref(); return ch && !ch.dead ? ch : null; }
function chatTake(key, ch){ const old = chatHeld(key); if(old && old !== ch) old.dead = true; chatLive.set(key, new WeakRef(ch)); }
// ce e în bază intră în copia mea: mesajele noi de dincolo se adaugă, cele șterse dincolo pleacă, ale mele rămân
function chatMerge(ch, stored, seen){
  const there = new Map((stored.msgs || []).filter(m => m && m.id).map(m => [m.id, m]));
  const working = m => m.pending || m.pendingImg || m.vidPending;
  let changed = false;
  for(let i = ch.msgs.length - 1; i >= 0; i--){
    const m = ch.msgs[i]; if(!m.id || there.has(m.id) || !seen.has(m.id) || working(m)) continue;
    ch.msgs.splice(i, 1); cutAt(ch, i); changed = true;
  }
  const mine = new Map(ch.msgs.filter(m => m.id).map(m => [m.id, m]));
  let after = -1;
  for(const s of stored.msgs || []){
    if(!s || !s.id) continue;
    const m = mine.get(s.id);
    if(m){
      after = ch.msgs.indexOf(m);
      if(s.img && !m.img && !seen.get(s.id)){ Object.assign(m, s); delete m.err; delete m.errKind; changed = true; }   // poza a apărut dincolo
      else if(s.img && m.img && s.img !== m.img && s.img !== seen.get(s.id)){   // altă variantă făcută dincolo: rămân amândouă
        const have = m.imgAlts || [m.img]; m.imgAlts = [...have, ...[...(s.imgAlts || []), s.img].filter((k, i, a) => !have.includes(k) && a.indexOf(k) === i)]; m.ia = m.imgAlts.indexOf(m.img); changed = true;
      }
      continue;
    }
    if(seen.has(s.id)) continue;   // l-am șters eu
    let at = after + 1; while(at < ch.msgs.length && !there.has(ch.msgs[at].id) && (ch.msgs[at].ts || 0) <= (s.ts || 0)) at++;
    ch.msgs.splice(at, 0, s); cutAt(ch, at); after = at; changed = true;
  }
  return changed;
}
async function chatRead(key){
  let ch = chatHeld(key);
  if(ch){ await chatSync(key, ch); return ch; }
  const rev = await DB.get(crvKey(key)) || '', stored = await DB.get(key);   // întâi semnul: dacă se scrie între timp, urmează o îmbinare, nu o pierdere
  ch = chatHeld(key); if(ch) return ch;
  ch = stored || newChat(); if(!Array.isArray(ch.msgs)) ch.msgs = [];
  chatBase.set(ch, {rev, seen:chatSeen(ch)}); chatTake(key, ch);
  return ch;
}
async function chatSync(key, ch){
  const base = chatBase.get(ch); if(!base) return false;
  const rev = await DB.get(crvKey(key)) || ''; if(rev === base.rev) return false;
  const stored = await DB.get(key); if(!stored || chatBase.get(ch) !== base) return false;
  const changed = chatMerge(ch, stored, base.seen);
  chatBase.set(ch, {rev, seen:chatSeen(stored)});
  return changed;
}
function chatWrite(key, ch){
  if(DB.restoreTask) return DB.restoreTask.then(() => undefined, () => chatWrite(key, ch));
  if(!chatBase.has(ch)) chatTake(key, ch);   // conversație nouă sau golită: o înlocuiește pe cea veche
  return new Promise((resolve, reject) => {
    const rev = uid(), tx = DB.db.transaction('kv', 'readwrite'), store = tx.objectStore('kv');
    let failure = null, prior, wrote = false, merged = false;
    tx.oncomplete = () => { resolve(); if(merged) chatShow(ch); };
    tx.onabort = () => {
      if(wrote && chatBase.get(ch)?.rev === rev){ if(prior) chatBase.set(ch, prior); else chatBase.delete(ch); }
      reject(DB.quota(failure || tx.error) || new Error('Stocarea locală a anulat operațiunea.'));
    };
    const put = stored => {
      try{
        if(ch.dead) return;
        prior = chatBase.get(ch);
        if(stored && prior) merged = chatMerge(ch, stored, prior.seen);
        store.put(ch, key); store.put(rev, crvKey(key));
        wrote = true; chatBase.set(ch, {rev, seen:chatSeen(ch)});
      }catch(e){ failure = e; tx.abort(); }
    };
    const mark = store.get(crvKey(key));
    mark.onsuccess = () => {
      const base = chatBase.get(ch);
      if(!base || base.rev === (mark.result || '')) return put(null);
      const full = store.get(key); full.onsuccess = () => put(full.result);
    };
  });
}
async function chatDrop(key){ const ch = chatHeld(key); if(ch) ch.dead = true; chatLive.delete(key); await DB.del(key); await DB.del(crvKey(key)); }
function chatShow(ch){ if(chat === ch && !$('#vChat').hidden) renderMsgs(); }
document.addEventListener('visibilitychange', () => {
  if(document.hidden || !DB.db) return;
  const ch = chat, c = cur;
  if(c && ch && !ch.dead) chatSync(chatKey(c.id, ch.tid || 'main'), ch).then(x => { if(x) chatShow(ch); }).catch(e => jErr(e,'chatSync'));
  if(photoJobsLeft) setTimeout(photoJobsResume, 2500);
});

/* ───────── poza cerută rămâne notată până ajunge în chat ───────── */
let photoJob = null, photoJobsLeft = false, photoJobsRun = false;
const PJ_ASK = 'Poza s-a întrerupt: aplicația s-a închis cât se făcea.';
const PJ_FIND = PJ_ASK + ' O caut la Runware…';
function photoJobOpen(c, ch, m, signal, alt){
  const job = {key:'pj:' + m.id, signal, free:null, rec:{cid:c.id, tid:ch.tid || 'main', mid:m.id, at:Date.now(), alts:alt ? (m.imgAlts || [m.img]).length : 0, ok:false, tries:0}};
  photoJob = job;
  if(navigator.locks) navigator.locks.request(job.key, () => new Promise(r => { job.free = r; if(job.over) r(); })).catch(e => jErr(e,'photoJobOpen'));   // altă fereastră nu o reia cât se lucrează aici
  return job;
}
// doar pozele îmbrăcate se recuperează: pentru celelalte, verificările de după generare trebuie să ruleze până la capăt
function photoJobNote(job, meta, ok){ if(job){ job.rec.meta = meta; job.rec.ok = !!ok; } }
const photoJobFor = (task, signal, referenceJob) => !referenceJob && photoJob && signal && photoJob.signal === signal && photoJob.rec.ok && (task.width || 0) * (task.height || 0) >= 5e5 ? photoJob : null;
async function photoJobSent(job, task, direct){ if(!job) return; job.rec.task = {taskUUID:task.taskUUID, numberResults:task.numberResults || 1, direct}; await DB.set(job.key, job.rec).catch(e => jErr(e,'photoJobSent')); }
async function photoJobGot(job, blob){ if(!job || job.over) return; job.rec.img = blob; job.rec.paid = true; delete job.rec.task; await DB.set(job.key, job.rec).catch(e => jErr(e,'photoJobGot')); }
async function photoJobClose(job, keep){
  if(!job) return; if(photoJob === job) photoJob = null; job.over = true;
  if(!keep) await DB.del(job.key).catch(e => jErr(e,'photoJobClose'));
  if(job.free) job.free();
  if(keep){ photoJobsLeft = true; setTimeout(photoJobsResume, 12000); }
}
async function photoJobsResume(){
  if(photoJobsRun || !DB.db || DB.restoreTask) return; photoJobsRun = true; photoJobsLeft = false;
  try{
    for(const key of (await DB.keys()).filter(k => typeof k === 'string' && k.startsWith('pj:'))){
      const run = () => photoJobResume(key).catch(e => { jErr(e,'photoJobResume'); photoJobsLeft = true; });
      if(navigator.locks) await navigator.locks.request(key, {ifAvailable:true}, l => l ? run() : null); else await run();
    }
  }catch(e){jErr(e,'photoJobsResume');}
  finally{ photoJobsRun = false; }
}
async function photoJobResume(key){
  const rec = await DB.get(key), c = rec && charById(rec.cid);
  if(!c || !threadsOf(c).some(t => t.id === rec.tid)) return DB.del(key);
  const ch = await loadChat(c, rec.tid), m = ch.msgs.find(x => x.id === rec.mid);
  if(!m || (rec.alts ? (m.imgAlts || []).length > rec.alts : m.img)) return DB.del(key);   // șters de tine sau ajunsă deja în chat
  const say = async text => { if(m.img) return; m.err = text; await saveChat(c, ch); chatShow(ch); };
  let blob = null, cost = 0;
  if(rec.task && Date.now() - rec.at < 864e5){
    await say(PJ_FIND);
    try{
      const rows = await rwPoll(rec.task, null, [], rec.task.direct);
      blob = (await rwReadImages(rows, null))[0]; cost = rows.reduce((a, x) => a + (+x.cost || 0), 0);
    }catch(e){
      jErr(e,'photoJobResume'); rec.tries = (rec.tries || 0) + 1;
      if(!rec.img && !e.deliveryFailed && rec.tries < 3){ await DB.set(key, rec); photoJobsLeft = true; await say(PJ_ASK + ' Runware nu mi-a dat-o încă; mai încerc la următoarea deschidere.'); return; }
    }
  }
  blob = blob || rec.img || null;
  if(!blob){ await say(rec.task ? PJ_ASK + ' Runware nu o mai are; apasă „Reîncearcă”.' : PJ_ASK); return DB.del(key); }
  const k = await saveImg(blob), x = rec.meta || {};
  if(!ch.msgs.includes(m) || ch.dead){ await delImg(k); return DB.del(key); }
  if(rec.alts){ m.imgAlts = [...(m.imgAlts || [m.img]), k]; m.ia = m.imgAlts.length - 1; }
  m.img = k; delete m.err; delete m.errKind; delete m.pendingImg;
  for(const f of ['scene','where','people','who']) if(x[f] != null) m[f] = x[f];
  if(x.asked && x.asked.length) m.asked = x.asked; if(x.together) m.together = true; if(x.duoBoth) m.duoBoth = true;
  m.lookWarn = ['recuperată după închiderea aplicației, neverificată'];
  if(cost > 0 && cost < 1){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); m.rwCost = Math.round(cost * 1e5) / 1e5; }
  addUsage(c.id, imgPrice(), 'img');
  const open = chat === ch && !$('#vChat').hidden; if(!open) c.unread = (c.unread || 0) + 1;
  await saveChat(c, ch); await DB.del(key);
  if(open) renderMsgs(true); else if(!$('#vHome').hidden) renderHome();
  toast(`📷 Am recuperat poza de la ${c.name}`, 4000);
}

/* ───────── pozele care rămân în album ───────── */
// când refaci un răspuns mai vechi, mesajele de sub el pleacă, dar pozele lor rămân în album
function keepPics(c, msgs){
  const add = msgs.filter(m => m.role === 'ai' && m.img && !m.err).map(m => ({k:m.img, ts:m.ts || Date.now()}));
  if(add.length) c.keptPics = [...(c.keptPics || []), ...add];
  return add.length;
}
const albumPosts = c => feedCache.concat((c.keptPics || []).map(p => ({cid:c.id, img:p.k, ts:p.ts, kept:true})));
const picTime = k => { const t = parseInt(String(k).slice(4, 12), 36); return t > 15e11 && t <= Date.now() + 864e5 ? t : 0; };   // uid începe cu data
/* pozele din telefon la care nu mai duce niciun mesaj, personaj, status sau grup. Doar le arată: nimic nu se șterge de aici. */
async function lostPhotos(){
  await flushCharacterEdits().catch(e => jErr(e,'lostPhotos'));
  const keys = (await DB.keys()).filter(k => typeof k === 'string'), left = new Set(keys.filter(k => k.startsWith('img:')));
  const mark = v => { for(const k of JSON.stringify(v ?? '').match(/img:[a-z0-9]+/g) || []) left.delete(k); };
  for(const v of [chars, groups, feedCache, S, chat]) mark(v);
  for(const k of keys){
    if(/^(img:|th[a-z]:|aud:|crv:|rt:|bk:|vj:)/.test(k) || k === 'imeta') continue;
    const v = await DB.get(k).catch(e => (jErr(e,'lostPhotos'),null)); if(v && !(v instanceof Blob)) mark(v);
  }
  const out = [];
  for(const k of left){
    const b = await DB.get(k); if(!(b instanceof Blob) || b.size < 40e3 || !/^image\//.test(b.type || 'image/')) continue;
    let w = imeta[k]?.w, h = imeta[k]?.h;
    if(!w) try{ const bm = await createImageBitmap(b); w = bm.width; h = bm.height; bm.close(); }catch(e){ jErr(e,'lostPhotos'); continue; }
    if(Math.min(w, h) >= 500) out.push({k, ts:picTime(k)});
  }
  return out.sort((a, z) => z.ts - a.ts);
}
async function lostPhotosSheet(){
  toast('Caut poze rămase fără conversație…', 2500);
  const list = await lostPhotos();
  if(!list.length){ toast('Nu am găsit poze rămase fără conversație.', 3500); return; }
  const picked = new Set(), day = t => t ? new Date(t).toLocaleDateString('ro-RO', {day:'numeric', month:'short'}) : '';
  let shown = 0;
  openSheet(`<h4>Poze fără conversație (${list.length})</h4><div class="pad"><p class="hint" style="margin-top:0">Alege-le pe cele ale unui personaj, apoi pune-le în albumul lui. Pot apărea și imagini de lucru de la crearea personajelor.</p>
    <div class="lostGrid" id="lostG"></div><button class="btn sm" id="lostMore" hidden>Arată mai multe</button>
    <div class="btns"><button class="btn" data-close>Închide</button><button class="btn pri" id="lostOk" disabled>Alege poze</button></div></div>`);
  const grid = $('#lostG'), ok = $('#lostOk'), more = $('#lostMore');
  const draw = () => {
    grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + 30).map(p => `<button type="button" data-lost="${esc(p.k)}" aria-pressed="false" aria-label="Poză din ${esc(day(p.ts))}"><img data-k="${esc(p.k)}" data-t="g" alt=""><small>${esc(day(p.ts))}</small></button>`).join(''));
    shown += 30; more.hidden = shown >= list.length; hydrate(grid);
  };
  draw(); more.onclick = draw;
  grid.onclick = e => {
    const b = e.target.closest('[data-lost]'); if(!b) return; const k = b.dataset.lost;
    if(picked.has(k)) picked.delete(k); else picked.add(k);
    b.setAttribute('aria-pressed', String(picked.has(k))); ok.disabled = !picked.size;
    ok.textContent = picked.size ? `Pune în album (${picked.size})` : 'Alege poze';
  };
  ok.onclick = () => {
    const sel = list.filter(p => picked.has(p.k));
    sheet([...chars].sort((a, z) => a.name.localeCompare(z.name, 'ro')).map(c => ['👤', c.name, async () => {
      c.keptPics = [...(c.keptPics || []), ...sel.map(p => ({k:p.k, ts:p.ts || Date.now()}))]; await saveChars();
      toast(`${sel.length === 1 ? 'Poza e' : sel.length + ' poze sunt'} în albumul lui ${c.name}.`, 4500, () => openCharacterAlbum(c));
    }]));
  };
}

/* ───────── 17.33: conversații mai ușoare ─────────
   Fiecare poză ținea în conversație și miniaturile reperelor ei (diagnosticul), deci un chat cu multe poze avea mulți MB, copiați la
   fiecare mesaj. Miniaturile stau acum separat (rt:<mesaj>) și se citesc doar când deschizi „Detalii”. */
const thumbsOf = m => { const rw = m && m.photoDiagnostic && m.photoDiagnostic.runware, L = rw && rw.referenceManifest; return Array.isArray(L) && L.some(x => x && x.thumbnail) ? L : null; };
async function thumbsOut(msgs){
  const L = msgs.filter(m => m && m.id && thumbsOf(m)); if(!L.length || DB.restoreTask) return 0;
  try{
    await new Promise((res, rej) => { const tx = DB.db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); tx.oncomplete = res; tx.onabort = () => rej(tx.error || Error('miniaturi')); for(const m of L) st.put(Object.fromEntries(thumbsOf(m).filter(x => x.thumbnail).map(x => [x.index, x.thumbnail])), 'rt:' + m.id); });
  }catch(e){ jErr(e,'thumbsOut'); return 0; }   // fără loc: miniaturile rămân unde erau
  for(const m of L){ const d = m.photoDiagnostic, rw = d.runware; m.photoDiagnostic = {...d, runware:{...rw, thumbs:true, referenceManifest:rw.referenceManifest.map(({thumbnail, ...x}) => x)}}; }
  return L.length;
}
async function thumbsShow(imgs){ for(const el of imgs){ const id = el.dataset.rt; el.removeAttribute('data-rt'); const T = await DB.get('rt:' + id), u = T && T[el.dataset.ri]; if(/^data:image\/jpeg;base64,/.test(u || '')) el.src = u; } }
// o dată pe conversație, când telefonul e liber: miniaturile vechi se mută
function chatSlim(c, ch){ if(ch.slim) return; whenIdle(async () => { if(ch.dead || live && live.ch === ch) return; const n = await thumbsOut(ch.msgs); ch.slim = 1; if(n) await saveChat(c, ch); }, 6000); }
