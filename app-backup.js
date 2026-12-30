/* Taifas 17.34 — backup automat, care salvează doar ce e nou.
   Înainte: un singur fel de backup, manual, care scria de fiecare dată toate pozele (sute de MB), deci se făcea rar.
   Acum fiecare salvare e un ZIP mic („bucată”): toate textele (comprimate) + doar pozele care nu sunt deja într-o bucată mai veche.
   O poză se recunoaște după cheie și mărime (`img:abc@123456`); pozele nu se rescriu niciodată sub aceeași cheie.
   Trei destinații, fiecare cu evidența ei (`bk:state` în baza de date):
     folder — un folder ales de tine (Chrome pe Android/calculator); zilnic, singur; bucățile de care nu mai e nevoie se șterg după 14 zile
     dl     — Descărcări, unde telefonul nu permite foldere; săptămânal, singur
     out    — trimitere cu un tap (Drive, e-mail): copia din afara telefonului
   La restaurare se aleg toate bucățile: textele vin din ziua aleasă, pozele din oricare bucată. Cheile API nu intră niciodată în fișiere. */
const BK_GAP = {folder:20 * 36e5, dl:7 * 864e5}, BK_CAP = {folder:120e6, dl:3.5e9, out:3.5e9}, BK_KEEP = 14 * 864e5, BK_MANY = 30;
const BK_NAME = /^Taifas-(?:auto|nou)-[\w-]+\.zip$/;
let bkSt = null, bkStT = null, bkNow = '';
const bkFolders = () => !APK && typeof window.showDirectoryPicker === 'function';
const bkSink = k => bkSt[k] = bkSt[k] || {pieces:[], at:0};
async function bkLoad(){ if(!bkSt) bkStT = bkStT || DB.get('bk:state').then(v => { bkSt = v && typeof v === 'object' ? v : {}; bkSt.tag = bkSt.tag || uid().slice(-4); }); await bkStT; return bkSt; }
const bkSave = () => DB.set('bk:state', bkSt);
const picId = (k, b) => k + '@' + b.size, picSize = id => +id.slice(id.lastIndexOf('@') + 1) || 0;
const bkTicks = () => { let t = performance.now(); return async () => { if(performance.now() - t > 12){ await new Promise(r => setTimeout(r, 0)); t = performance.now(); } }; };
/* Ce intră într-un backup, indiferent de fel. put(cheie, poză, reciteste) întoarce trimiterea scrisă în locul pozei, sau null dacă nu s-a putut. */
async function bkRows(snapshot, put, step){
  const data = Object.create(null), referenceKeys = referenceBackupKeys(snapshot.find(([key]) => key === 'chars')?.[1]);
  let done = 0;
  for(let [k, v] of snapshot){
    if(step) await step(++done, snapshot.length);
    if(k === 'studio-draft' || k === 'prep-lot' || /^(aud:|crv:|pj:|vj:|bk:|th[msxyzf]:)/.test(String(k))) continue;
    if(String(k).startsWith(REFERENCE_JOB_PREFIX)){
      if(!referenceKeys.has(k)) continue;
      const task = referenceBackupTask(v), imgs = (Array.isArray(v?.images) ? v.images : []).filter(x => x instanceof Blob && x.size), files = [];
      for(const [i, img] of imgs.entries()){ const f = await put(k + '#' + i, img); if(f) files.push(f); }
      if(files.length || task.taskUUID) data[k] = files.length ? {...task, images:files} : task;
      continue;
    }
    if(k === 'settings'){ v = {...v}; for(const x of SECRET_SETTINGS) delete v[x]; }
    if(k === 'chars') v = v.map(c => { if(!c.referenceSetup) return c; const copy = {...c, referenceAutoOff:true}; delete copy.referenceSetup; return copy; });
    if(v instanceof Blob){ const f = await put(k, v, () => DB.get(k)); if(f) data[k] = f; continue; }
    data[k] = v;
  }
  return data;
}
function bkLocal(){ const ls = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(BK_LS.test(k)) ls[k] = localStorage.getItem(k); } return ls; }
const bkHasGz = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

/* O bucată: textele de acum + pozele care lipsesc din destinație (cel mult `cap` octeți; restul rămâne pentru bucata următoare). */
async function bkPiece(sink, say){
  const st = bkSink(sink);
  if(scPend){ const pending = scPend.pr; scFlush(); await pending; }
  const snapshot = await DB.snapshot(), pics = new Map(), step = bkTicks();
  const data = await bkRows(snapshot, async (k, b, again) => { const id = picId(k, b); pics.set(id, {b, again}); return {__pic:id, type:b.type || ''}; }, step);
  const saved = new Set(); for(const p of st.pieces) for(const id of p.ids) saved.add(id);
  for(const id of bkMerge(sink, pics)) saved.delete(id);   // bucățile mici și vechi se adună într-una nouă
  const fresh = [...pics.keys()].filter(id => !saved.has(id)), w = TaifasZip.writer(), ids = [];
  let bytes = 0, skipped = 0, taken = 0;
  for(const id of fresh){
    if(taken && bytes + picSize(id) > BK_CAP[sink]) break;
    taken++; let {b, again} = pics.get(id);
    for(let t = 0; ; t++){
      try{ await w.add('p/' + encodeURIComponent(id), b); ids.push(id); bytes += b.size; break; }
      catch(e){
        if(e.name !== 'NotReadableError' && e.name !== 'NotFoundError') throw e;
        if(t >= 2){ jErr(e, 'bkPiece'); skipped++; break; }   // rămâne nesalvată, deci intră la rând data viitoare
        await sleep(500 * (t + 1)); if(again) b = await again().catch(x => (jErr(x, 'bkPiece'), b)) || b;
      }
    }
    if(say && fresh.length > 3) say(`${ids.length} / ${fresh.length} poze`);
    await step();
  }
  const parts = []; for(const k of Object.keys(data)){ parts.push((parts.length ? ',' : '{') + JSON.stringify(k) + ':' + (JSON.stringify(data[k]) ?? 'null')); await step(); } parts.push(parts.length ? '}' : '{}');
  let text = new Blob(parts), dn = 'data.json';
  if(bkHasGz()){ text = await new Response(text.stream().pipeThrough(new CompressionStream('gzip'))).blob(); dn = 'data.json.gz'; }
  await w.add(dn, text); await w.add('localstorage.json', JSON.stringify(bkLocal()));
  const now = new Date(), p2 = n => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}-${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}`;
  // numele e unic și când două bucăți se scriu în aceeași secundă: altfel a doua ar suprascrie-o pe prima
  let nr = String(now.getMilliseconds()).padStart(3, '0'); const nm = () => `Taifas-${sink === 'out' ? 'nou' : 'auto'}-${stamp}${nr}-${bkSt.tag}.zip`; while(st.pieces.some(x => x.n === nm())) nr = String(+nr + 1).padStart(3, '0');
  const left = fresh.length - taken;
  await w.add('manifest.json', JSON.stringify({app:'taifas2', format:3, v:APP_VER, date:now.toISOString(), chars:(data.chars || []).length, need:pics.size, files:ids.length, left, skipped}));
  const blob = w.finish();
  return {blob, name:nm(), ids, left, skipped, need:pics, at:now.getTime()};
}
async function bkCommit(sink, p){
  const st = bkSink(sink);
  st.pieces.push({n:p.name, at:p.at, bytes:p.blob.size, ids:p.ids, mine:true});
  st.at = p.at; st.left = p.left; st.need = p.need.size; delete st.err;
  await bkSave();
}
/* Unde stă fiecare poză: în cea mai nouă bucată care o conține. */
function bkLive(st, need){ const at = new Map(); for(const p of st.pieces) for(const id of p.ids) if(need.has(id)) at.set(id, p); const live = new Map(); for(const [id, p] of at){ if(!live.has(p)) live.set(p, []); live.get(p).push(id); } return live; }
function bkMerge(sink, need){
  if(sink !== 'folder') return [];
  const st = bkSink(sink), live = bkLive(st, need), old = st.pieces.slice(0, -5).filter(p => p.mine && live.has(p));
  if(old.length <= BK_MANY) return [];
  const sz = p => live.get(p).reduce((a, id) => a + picSize(id), 0), out = []; let sum = 0;
  for(const [p, b] of old.map(p => [p, sz(p)]).sort((a, b) => a[1] - b[1])){ if(sum + b > 80e6) break; sum += b; out.push(...live.get(p)); }
  return out;
}
/* Curățenie în folder: o bucată din care nu mai e nevoie de nicio poză se șterge abia după 14 zile, iar ultimele 5 rămân mereu.
   Așa, o conversație ștearsă din greșeală se poate recupera două săptămâni. Bucățile altui telefon nu se ating. */
async function bkPrune(dir, need){
  const st = bkSink('folder'), live = bkLive(st, need), now = Date.now(), gone = [];
  st.pieces.forEach((p, i) => { if(live.has(p)) delete p.dead; else{ p.dead = p.dead || now; if(p.mine && i < st.pieces.length - 5 && now - p.dead > BK_KEEP) gone.push(p); } });
  for(const p of gone){ try{ await dir.removeEntry(p.n); }catch(e){ if(e.name !== 'NotFoundError'){ jErr(e, 'bkPrune'); continue; } } st.pieces.splice(st.pieces.indexOf(p), 1); }
  await bkSave();
}
/* Evidența se compară cu ce e cu adevărat în folder: dacă ai șters sau mutat un fișier, pozele lui se salvează din nou. */
async function bkCheckFolder(dir){
  const st = bkSink('folder'), files = new Map();
  for await(const [n, h] of dir.entries()){
    if(h.kind !== 'file' || !n.startsWith('Taifas-auto-')) continue;
    const own = n.includes('-' + bkSt.tag + '.');
    if(n.endsWith('.crswap')){ if(!own) continue; await dir.removeEntry(n).catch(e => jErr(e, 'bkCheckFolder')); continue; }
    if(!BK_NAME.test(n)) continue;
    const f = await h.getFile();
    if(!f.size){ if(own) await dir.removeEntry(n).catch(e => jErr(e, 'bkCheckFolder')); continue; }   // scriere întreruptă
    files.set(n, f);
  }
  st.pieces = st.pieces.filter(p => files.get(p.n)?.size === p.bytes);
  const known = new Set(st.pieces.map(p => p.n));
  for(const [n, f] of files) if(!known.has(n)){
    try{ const r = await TaifasZip.reader(f), m = JSON.parse(await r.text('manifest.json') || 'null'); if(m?.app !== 'taifas2' || m.format !== 3) continue;
      st.pieces.push({n, at:Date.parse(m.date) || 0, bytes:f.size, ids:bkIds(r), mine:n.endsWith('-' + bkSt.tag + '.zip')}); }
    catch(e){ jErr(e, 'bkCheckFolder'); }
  }
  st.pieces.sort((a, b) => a.at - b.at);
}
const bkIds = r => r.names.filter(n => n.startsWith('p/')).map(n => decodeURIComponent(n.slice(2)));
async function bkToFolder(dir, p){
  const h = await dir.getFileHandle(p.name, {create:true});
  try{
    const w = await h.createWritable();
    try{ await w.write(p.blob); await w.close(); }catch(e){ await w.abort?.().catch(x => jErr(x, 'bkToFolder')); throw e; }
    const f = await h.getFile(), r = f.size === p.blob.size ? await TaifasZip.reader(f) : null, d = r && (r.has('data.json.gz') ? 'data.json.gz' : 'data.json');
    if(!r || !(await r.verify(d))) throw new Error('Fișierul scris în folder nu se citește corect.');
  }catch(e){ await dir.removeEntry(p.name).catch(x => jErr(x, 'bkToFolder')); throw e; }
}
function bkErrKind(e){
  if(e.name === 'NotAllowedError' || e.name === 'SecurityError') return {k:'perm', t:'Telefonul cere din nou accesul la folder.'};
  if(e.name === 'NotFoundError') return {k:'dir', t:'Folderul de backup nu mai există.'};
  if(e.name === 'QuotaExceededError') return {k:'full', t:'Nu mai e loc pe telefon pentru backup.'};
  return {k:'alt', t:'Backup-ul automat nu a reușit: ' + String(e.message || e)};
}
/* Rulează o salvare completă (una sau mai multe bucăți). Întoarce true dacă totul e salvat. ask = pornit de tine, deci poate cere accesul la folder. */
async function bkRun(sink, ask){
  await bkLoad();
  if(bkBusy){ if(ask) toast('Un backup e deja în lucru…'); return false; }
  bkBusy = true; const st = bkSink(sink); let files = 0, n = 0, bytes = 0;
  const say = t => { bkNow = t; const el = $('#stAutoInfo'); if(el) el.textContent = 'Salvez acum… ' + t; };
  const work = async () => {
    let dir = null;
    if(sink === 'folder'){
      dir = await DB.get('bk:dir'); if(!dir) throw Object.assign(new Error('Alege folderul.'), {name:'NotFoundError'});
      const q = {mode:'readwrite'}; let ok = dir.queryPermission ? await dir.queryPermission(q) : 'granted';
      if(ok !== 'granted' && ask) ok = await dir.requestPermission(q);
      if(ok !== 'granted') throw Object.assign(new Error('fără acces'), {name:'NotAllowedError'});
      await bkCheckFolder(dir);
    }
    for(;;){
      say(''); const p = await bkPiece(sink, say);
      if(dir) await bkToFolder(dir, p); else download(p.blob, p.name);
      await bkCommit(sink, p); files++; n += p.ids.length; bytes += p.blob.size;
      if(!p.left){ st.miss = p.skipped; if(dir) await bkPrune(dir, p.need); else await bkSave(); return; }
    }
  };
  try{
    const got = navigator.locks ? await navigator.locks.request('taifas-backup', {ifAvailable:true}, async l => { if(!l) return false; await work(); return true; }) : (await work(), true);
    if(!got){ if(ask) toast('Backup-ul rulează deja în altă fereastră Taifas.', 4000); return false; }
    if(ask) toast(`💾 Salvat: ${mbTxt2(bytes)}, ${n === 1 ? 'o poză nouă' : n + ' poze noi'}.`, 4500);
    return true;
  }catch(e){
    console.error('Taifas backup automat:', e); jErr(e, 'bkRun');
    st.err = {...bkErrKind(e), at:Date.now()}; await bkSave().catch(x => jErr(x, 'bkRun'));
    if(ask) toast(st.err.t, 6000);
    return false;
  }finally{ bkBusy = false; bkNow = ''; if(!$('#vSet').hidden) drawBk(); if(!$('#vHome').hidden) renderHome(); }
}
const mbTxt2 = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : b < 1e7 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : mbTxt(b);
/* Bătaia de fond: doar cu aplicația deschisă, deblocată și liberă. O pagină web nu poate salva când e închisă. */
async function bkTick(){
  const k = S.bkAuto; if(!BK_GAP[k] || document.hidden || locked || busy || call || bkBusy || !chars.length || DB.restoreTask) return;
  await bkLoad(); const st = bkSink(k), now = Date.now();
  if(st.err && now - st.err.at < 36e5) return;
  if(!st.err && !st.left && now - st.at < BK_GAP[k]) return;
  await bkRun(k, false);
}
function bkBoot(){ bkLoad().then(() => { if(!$('#vHome').hidden) renderHome(); }).catch(e => jErr(e, 'bkBoot')); setTimeout(bkTick, 30e3); setInterval(bkTick, 2 * 60e3); }

/* ── pornire, folder, trimitere ── */
async function bkPickFolder(){
  if(!bkFolders()){ toast('Browserul ăsta nu poate scrie într-un folder. Alege „Descărcări”.', 5000); return false; }
  let dir; try{ dir = await window.showDirectoryPicker({id:'taifas', mode:'readwrite'}); }
  catch(e){ if(e.name !== 'AbortError'){ jErr(e, 'bkPickFolder'); toast('Folderul nu s-a putut deschide: ' + e.message, 5000); } return false; }
  await bkLoad(); await DB.set('bk:dir', dir); bkSt.folder = {pieces:[], at:0, dir:dir.name}; await bkSave();
  return true;
}
async function bkSetAuto(v){
  if(v === 'folder' && !(await DB.get('bk:dir')) && !(await bkPickFolder())) return drawBk();
  S.bkAuto = v; delete S.bkSnooze; await saveSettings(); drawBk();
  if(v !== 'off' && chars.length) await bkRun(v, true);
}
/* Permite din nou / alege alt folder, după problema întâlnită. */
async function bkFix(){
  await bkLoad();
  if(S.bkAuto === 'folder' && (bkSink('folder').err?.k === 'dir' || !(await DB.get('bk:dir'))) && !(await bkPickFolder())) return;
  await bkRun(S.bkAuto, true);
}
async function bkSend(){
  if(bkBusy){ toast('Un backup e deja în lucru…'); return; }
  bkBusy = true; let p;
  try{ await bkLoad(); toast('Pregătesc ce e nou…', 60000); p = await bkPiece('out', t => toast('Pregătesc: ' + t, 60000)); toast('', 1); }
  catch(e){ jErr(e, 'bkSend'); toast('Pachetul nu s-a putut face: ' + String(e.message || e), 7000); return; }
  finally{ bkBusy = false; }
  const done = async () => { await bkCommit('out', p); S.bkLast = Date.now(); delete S.bkSnooze; saveSettings(); toast(p.left ? 'Trimis. Mai sunt poze: apasă încă o dată „Trimite ce e nou”.' : '✓ Copia din afara telefonului e la zi.', 5000); drawBk(); if(!$('#vHome').hidden) renderHome(); };
  const file = new File([p.blob], p.name, {type:'application/zip'}), can = !!navigator.canShare?.({files:[file]}), first = !bkSink('out').pieces.length;
  const save = why => {
    download(p.blob, p.name);
    openSheet(`<h4>Salvat în Descărcări</h4><div class="pad"><p class="hint">${esc(why)} Deschide aplicația Drive și urcă de acolo fișierul <b>${esc(p.name)}</b>. Apoi apasă „L-am urcat”, ca data viitoare să trimit doar ce e nou.</p><div class="btns"><button class="btn" data-close>Nu încă</button><button class="btn pri" id="bkUp">L-am urcat</button></div></div>`);
    $('#bkUp').onclick = () => { closeSheet(); done().catch(e => jErr(e, 'bkSend')); };
  };
  if(!can) return save('Telefonul nu poate trimite direct fișierul.');
  openSheet(`<h4>${first ? 'Prima copie: tot ce ai' : 'Doar ce e nou'}</h4><div class="pad"><p class="hint">${esc(mbTxt2(p.blob.size))}, ${p.ids.length === 1 ? 'o poză' : p.ids.length + ' poze'} și toate conversațiile.${first ? ' Următoarele vor fi mici.' : ' Păstrează și fișierele trimise înainte: la restaurare e nevoie de toate.'}</p><div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="bkGo">Trimite</button></div></div>`);
  $('#bkGo').onclick = async () => {
    try{ await navigator.share({files:[file], title:'Backup Taifas'}); closeSheet(); await done(); }
    catch(e){ closeSheet(); if(e.name === 'AbortError') toast('Trimiterea a fost anulată.', 3000); else{ jErr(e, 'bkSend'); save('Telefonul nu a acceptat trimiterea directă (' + mbTxt2(p.blob.size) + ').'); } }
  };
}
function bkAgain(k){ confirmSheet('Data viitoare intră din nou toate pozele, ca la prima copie. Fișierele de până acum rămân bune.', 'Ia-o de la capăt', async () => { await bkLoad(); bkSt[k] = {pieces:[], at:0}; await bkSave(); drawBk(); if(k !== 'out') bkRun(k, true); }); }

/* ── ce vezi ── */
const bkWhen = t => { const d = new Date(t), h = d.toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}), z = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return z <= 0 ? 'azi, ' + h : z === 1 ? 'ieri, ' + h : `acum ${z} zile`; };
// o nereușită trecătoare se reîncearcă în tăcere; se spune după câteva zile
const bkTrouble = () => { const st = bkSt && BK_GAP[S.bkAuto] && bkSt[S.bkAuto]; return st?.err && (st.err.k !== 'alt' || Date.now() - st.at > BK_GAP[S.bkAuto] + 3 * 864e5) ? st.err : null; };
const bkAutoOk = () => { const st = bkSt && BK_GAP[S.bkAuto] && bkSt[S.bkAuto]; return !!st && !st.err && Date.now() - st.at < BK_GAP[S.bkAuto] + 3 * 864e5; };
// amintirea de pe Acasă: 7 zile fără nicio copie; cu backup-ul automat în regulă, 30 de zile pentru copia din afara telefonului
const bkDue = () => S.bkEvery !== 'off' && chars.length && Date.now() - (S.bkLast || 0) > (bkAutoOk() ? 30 : 7) * 864e5 && Date.now() > (S.bkSnooze || 0);
function bkBar(){
  const bar = (b, s, btns) => `<div class="bkslim"><span>💾</span><span class="bkt"><b>${esc(b)}</b><small>${esc(s)}</small></span>${btns}<button class="bkx" data-bk="later" aria-label="Mai târziu">✕</button></div>`;
  const er = bkTrouble();
  if(er && Date.now() > (S.bkSnooze || 0)) return bar('Backup-ul automat s-a oprit', {perm:'Folderul cere acces', dir:'Folderul nu mai există', full:'Nu mai e loc'}[er.k] || er.t, `<button class="btn sm pri" data-bk="fix">${er.k === 'perm' ? 'Permite' : er.k === 'dir' ? 'Alege folder' : 'Reîncearcă'}</button>`);
  if(!bkDue()) return '';
  if(bkAutoOk()) return bar('Copie trimisă: ' + bkAgo(), 'Trimit doar ce e nou', '<button class="btn sm pri" data-bk="share">📤 Trimite</button>');
  return bar('Backup: ' + bkAgo(), 'Totul stă doar aici', '<button class="btn sm pri" data-bk="auto">Fă-l automat</button><button class="btn sm" data-bk="dl" aria-label="Salvează">⬇</button>');
}
function bkBarTap(k){
  if(k === 'later'){ S.bkSnooze = Date.now() + 2 * 864e5; saveSettings(); renderHome(); }
  else if(k === 'share') bkSend(); else if(k === 'dl') exportAll(false);
  else if(k === 'auto'){ openSettings(); openSetPanel('data'); } else bkFix().catch(e => jErr(e, 'bkFix'));
}
function drawBk(){
  const el = $('#stBkInfo'); if(!el) return;
  if(!bkSt){ bkLoad().then(drawBk).catch(e => jErr(e, 'drawBk')); return; }
  const k = BK_GAP[S.bkAuto] ? S.bkAuto : 'off', st = k === 'off' ? null : bkSink(k), out = bkSink('out');
  $$('#stBkAuto button').forEach(b => { b.classList.toggle('on', b.dataset.v === k); if(b.dataset.v === 'folder') b.hidden = !bkFolders() && k !== 'folder'; });
  $('#stAutoInfo').textContent = bkBusy && bkNow !== '' ? 'Salvez acum… ' + bkNow : !st ? (bkFolders() ? 'Alege unde se salvează. Pentru „Folder”, creează unul nou, de exemplu „Taifas backup”.' : 'Oprit.')
    : st.err ? '⚠️ ' + st.err.t : !st.at ? 'Încă nu s-a salvat nimic.'
    : `✓ Salvat ${bkWhen(st.at)}` + (st.left ? `; mai sunt ${st.left} poze, continuă singur.` : `: ${(st.need || 0) - (st.miss || 0)} poze și toate conversațiile` + (k === 'folder' ? `, ${st.pieces.length === 1 ? 'un fișier' : st.pieces.length + ' fișiere'} în „${st.dir || 'folder'}” (${mbTxt2(st.pieces.reduce((a, p) => a + p.bytes, 0))}).` : `, ${st.pieces.length === 1 ? 'un fișier' : st.pieces.length + ' fișiere'} în Descărcări.`) + (st.miss ? ` ${st.miss} nu s-au putut citi; mai încerc.` : ''));
  $('#stAutoHint').textContent = k === 'folder' ? 'O dată pe zi, cât timp aplicația e deschisă, doar ce e nou. Folderul e tot pe telefon: te apără dacă se șterg datele aplicației, nu și dacă pierzi telefonul.' : k === 'dl' ? 'O dată pe săptămână, cât timp aplicația e deschisă, doar ce e nou. Nu șterge fișierele „Taifas-auto”: la restaurare e nevoie de toate.' : '';
  $('#stAutoNow').hidden = k === 'off'; $('#stAutoNow').textContent = st?.err?.k === 'perm' ? 'Permite accesul' : 'Salvează acum';
  $('#stAutoDir').hidden = k !== 'folder'; $('#stAutoAgain').hidden = k !== 'dl' || !st.at;
  el.textContent = out.at ? `Ultima trimitere: ${bkWhen(out.at)}. Trimit doar ce e nou de atunci.` : 'Încă nu ai trimis nicio copie. Prima conține tot, următoarele doar ce e nou.';
  $('#stOutAgain').hidden = !out.at; $('#stFullInfo').textContent = 'Ultima copie făcută de tine: ' + bkAgo() + '.';
  drawSpace();
}

/* ── restaurare din mai multe fișiere ── */
function bkImportAsk(){
  if(!bkFolders()) return $('#stImpFile').click();
  sheet([['📁', 'Din folderul de backup', () => bkFromFolder().catch(e => { jErr(e, 'bkFromFolder'); toast('Folderul nu se poate citi: ' + e.message, 5000); })], ['📄', 'Alege fișierele', () => $('#stImpFile').click()]]);
}
async function bkFromFolder(){
  let dir = await DB.get('bk:dir');
  if(dir?.queryPermission && await dir.queryPermission({mode:'read'}) !== 'granted' && await dir.requestPermission({mode:'read'}) !== 'granted') dir = null;
  if(!dir){ try{ dir = await window.showDirectoryPicker({id:'taifas', mode:'read'}); }catch(e){ if(e.name === 'AbortError') return; throw e; } }
  const files = []; for await(const [n, h] of dir.entries()) if(h.kind === 'file' && /^Taifas-.*\.zip$/.test(n)) files.push(await h.getFile());
  if(!files.length){ toast('În folderul „' + dir.name + '” nu e niciun backup Taifas.', 5000); return; }
  await importFiles(files);
}
/* Un fișier ales, din oricare format: arhiva completă veche (2), bucată (3) sau JSON-ul de demult. */
async function importFiles(files){
  files = [...files]; if(!files.length) return;
  try{
    rstSay('Deschid fișierul…');
    const src = []; let bad = 0;
    for(const f of files){
      try{
        if(!(await TaifasZip.isZip(f))) throw new Error('nu e zip');
        const r = await TaifasZip.reader(f), man = JSON.parse(await r.text('manifest.json') || 'null');
        if(man?.app !== 'taifas2') throw new Error('nu e backup Taifas');
        src.push({f, r, man, at:Date.parse(man.date) || 0});
      }catch(e){ if(files.length === 1) return await importAll(f); bad++; jErr(e, 'importFiles'); }
    }
    if(src.length === 1 && src[0].man.format !== 3)return await importAll(src[0].f);
    if(!src.length) throw new Error('niciun fișier ales nu e un backup Taifas.');
    src.sort((a, b) => b.at - a.at);
    const where = new Map();   // id-ul pozei → de unde se citește
    for(const s of src){
      if(s.man.format === 3) for(const id of bkIds(s.r)){ if(!where.has(id)) where.set(id, [s.r, 'p/' + encodeURIComponent(id)]); }
      else{ s.data = bkOldRefs(JSON.parse(await s.r.text('data.json')), s.r, where); }
    }
    rstHide();
    if(bad) toast(bad === 1 ? 'Un fișier nu e backup Taifas și l-am sărit.' : bad + ' fișiere nu sunt backup Taifas și le-am sărit.', 5000);
    const go = s => bkRestore(s, where).catch(e => { jErr(e, 'bkRestore'); rstSay('Nu pot citi fișierul: ' + e.message + '.', 0, 0, true); });
    if(src.length === 1) return await go(src[0]);
    const day = s => new Date(s.at).toLocaleString('ro-RO', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});
    openSheet('<h4>Din ce moment restaurezi?</h4>' + src.slice(0, 20).map((s, i) => `<button class="opt" data-k="${i}"><i>${i ? '🕘' : '✓'}</i>${esc(day(s) + (i ? '' : ' (cel mai nou)') + (s.man.chars ? `, ${s.man.chars} personaje` : ''))}</button>`).join(''));
    $$('.sheet .opt').forEach(b => b.onclick = () => { closeSheet(); go(src[+b.dataset.k]); });
  }catch(e){ jErr(e, 'importFiles'); rstSay('Nu pot citi fișierul: ' + e.message + '.', 0, 0, true); }
}
function bkOldRefs(data, r, where){
  const ref = (k, f) => { const id = k + '@' + r.size(f.__file); if(r.has(f.__file) && !where.has(id)) where.set(id, [r, f.__file]); return {__pic:id, type:f.type || ''}; };
  for(const [k, v] of Object.entries(data)){
    if(typeof v?.__file === 'string') data[k] = ref(k, v);
    else if(k.startsWith(REFERENCE_JOB_PREFIX) && Array.isArray(v?.images)) data[k] = {...v, images:v.images.map((f, i) => ref(k + '#' + i, f))};
  }
  return data;
}
async function bkRestore(s, where){
  rstSay('Citesc conversațiile…');
  let data = s.data;
  if(!data){
    const gz = s.r.has('data.json.gz'), n = gz ? 'data.json.gz' : 'data.json';
    if(!(await s.r.verify(n))) throw new Error('fișierul din data aleasă e deteriorat. Alege altă dată.');
    if(gz && !bkHasGz()) throw new Error('browserul e prea vechi pentru acest backup. Actualizează Chrome.');
    data = JSON.parse(gz ? await new Response((await s.r.blob(n)).stream().pipeThrough(new DecompressionStream('gzip'))).text() : await s.r.text(n));
  }
  let miss = 0;
  const {decoded, settings} = await bkDecode(data, async (f, key) => {
    const at = where.get(f.__pic); if(at) return zipLazy(at[0], at[1], f.type);
    const here = key.startsWith('img:') ? await DB.get(key).catch(e => (jErr(e, 'bkRestore'), null)) : null;   // poza e încă în telefon
    if(here instanceof Blob && picId(key, here) === f.__pic) return here;
    miss++; return null;
  });
  const ls = JSON.parse(await s.r.text('localstorage.json') || '{}'); rstHide();
  restoreConfirm(s.man.date, decoded, settings, ls && typeof ls === 'object' ? ls : {}, miss ? ` ⚠️ ${miss === 1 ? 'O poză nu e' : miss + ' poze nu sunt'} în fișierele alese. Dacă mai ai fișiere „Taifas-auto” sau „Taifas-nou”, renunță și alege-le pe toate.` : '');
}
/* Verifică structura și pune pozele la loc. pic(trimitere, cheie) → Blob, sau null dacă lipsește. */
async function bkDecode(data, pic){
  if(!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Datele din backup sunt invalide.');
  for(const key of ['chars', 'groups', 'feed']) if(Object.hasOwn(data, key) && !Array.isArray(data[key])) throw new Error('Structură invalidă în backup: ' + key);
  const settings = data.settings ?? {};
  if(typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Setările din backup sunt invalide.');
  const referenceKeys = referenceBackupKeys(data.chars), decoded = [], isRef = f => f && typeof f === 'object' && (typeof f.__file === 'string' || typeof f.__pic === 'string');
  for(const [key, value] of Object.entries(data)){
    if(key === 'settings' || key.startsWith('bk:')) continue;
    if(key.startsWith(REFERENCE_JOB_PREFIX)){
      if(!referenceKeys.has(key)) continue;
      const task = referenceBackupTask(value), images = [];
      for(const f of Array.isArray(value?.images) ? value.images : []) if(isRef(f)){ const b = await pic(f, key); if(b) images.push(b); }
      if(images.length || task.taskUUID) decoded.push([key, images.length ? {...task, images} : task]);
      continue;
    }
    if(isRef(value)){ const b = await pic(value, key); if(b) decoded.push([key, b]); continue; }
    decoded.push([key, value]);
  }
  return {decoded, settings};
}
