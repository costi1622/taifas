// Taifas — setările, actualizarea, backup-ul, evenimentele și pornirea (parte din aplicație; se încarcă după app-editor.js)
/* ───────── SETĂRI ───────── */
const aiReady = () => hasKey('anthropic');
const FIELDS = {stElKey:'elKey', stKey:'key', stModel:'model', stUser:'userName', stAbout:'userAbout', stBday:'userBday',
  stRwKey:'rwKey'};
const SEGS = {stTalk:'talk', stCallReal:'callReal', stRwCap:'rwCap', stPair:'pair', stRegen:'regen3', stFx:'fx', stFeed:'feed', stStory:'story', stSky:'sky', stCtx:'ctxN', stVmsg:'vmsg', stJrn:'jrn', stTheme:'theme', stLen:'len', stFont:'font', stImg:'imgProv', stSugg:'sugg', stPro:'pro', stVoice:'voice', stSpont:'spont', stBkEvery:'bkEvery', stTypeReal:'typeReal', stPhotoModel:'photoModel', stPeople:'people', stChatMode:'chatMode', stRpStyle:'rpStyle', stPalette:'palette', stSmart:'smart', stLenAuto:'lenAuto', stPov:'pov', stShotPrev:'shotPrev'};
SEGS.stVoiceReal = 'voiceReal';   // 12.9
SEGS.stVid = 'vid'; SEGS.stVidQ = 'vidQ'; SEGS.stVidS = 'vidS';   // 13.5
SEGS.stThink = 'think'; SEGS.stCallIn = 'callIn'; SEGS.stCallSee = 'callSee'; SEGS.stCallBarge = 'callBarge';
SEGS.stVidFid = 'vidFid';   // 14.0   // 13.8: o singură alegere, pentru video-uri și apeluri
let setPanel = null, setPanelPushed = false;
/* 8.7: actualizare din aplicație. Codul vine oricum din rețea la pornire;
   asta prinde versiunile apărute cât aplicația a stat deschisă și forțează reîncărcarea curată. */
let updLast = 0, updBusy = false;
const verNum = v => String(v || '').split('.').reduce((n, x) => n * 1000 + (+x || 0), 0);
async function latestVer(){
  if(APK){ const v = await APK.versiuneNoua(); return verNum(v) > verNum(APP_VER) ? v : APP_VER; }   // 17.53: de pe pagina de GitHub, prin Site.java
  // 17.3: sursa unică e version.json (câțiva octeți), nu app.js (~2 MB) descărcat la fiecare verificare
  try{
    const r = await fetch('version.json?u=' + Date.now(), {cache: 'no-store'});
    if(r.ok){ const j = await r.json(); if(j && j.version) return String(j.version); }
  }catch(e){jErr(e,'latestVer');}
  const r = await fetch('app.js?u=' + Date.now(), {cache: 'no-store'});   // rezervă: instalări fără version.json
  if(!r.ok) throw new Error('HTTP ' + r.status);
  const m = (await r.text()).match(/const APP_VER = '([^']+)'/);
  return m ? m[1] : null;
}
/* 17.3: actualizare cu progres vizibil și fără pierderi. Se șterg DOAR cache-urile de fișiere ale aplicației
   (niciodată IndexedDB/localStorage). Dacă ceva eșuează, aplicația rămâne
   pe versiunea curentă și utilizatorul poate reîncerca. Un marcaj în sessionStorage oprește buclele de reîncărcare. */
// 17.24.1: modelele de recunoaștere (~45 MB) au cache-ul lor și nu se mai descarcă la fiecare versiune
const keepCache = k => /^taifas-modele-/.test(k);
function updProgress(t, p, err){
  let bar = $('#updBar');
  if(!bar){ bar = document.createElement('div'); bar.id = 'updBar'; document.body.appendChild(bar); }
  bar.classList.toggle('err', !!err);
  bar.innerHTML = `<span>${esc(t)}</span>` + (err ? '<button type="button">Reîncearcă</button>' : `<i class="updP" style="--p:${Math.round(p || 0)}%"></i>`);
  const b = bar.querySelector('button'); if(b) b.onclick = () => applyUpdate();
  requestAnimationFrame(() => bar.classList.add('on'));
}
const updReload = () => location.replace(location.pathname + '?upd=' + Date.now());
async function applyUpdate(target){
  if(updBusy) return; updBusy = true;
  if(APK){   // 17.53: se descarcă doar fișierele schimbate; aplicația Android nu se reinstalează
    updProgress('Se descarcă versiunea nouă…', 1);
    APK.actualizeaza(d => { if(d.er){ updBusy = false; updProgress('Actualizarea nu a reușit (' + d.er + '). Datele tale sunt neatinse.', 0, true); } else { updProgress(d.gata ? 'Se repornește…' : 'Se descarcă versiunea nouă… ' + d.p + '%', d.p); if(d.gata){ updBusy = false; try{ sessionStorage.setItem('taifasUpd', JSON.stringify({to:d.v || target, from:APP_VER, at:Date.now()})); }catch(e){jErr(e,'applyUpdate');} setTimeout(updReload, 400); } } });
    return;
  }
  try{
    if(!navigator.onLine) throw new Error('offline');
    updProgress('Se descarcă versiunea nouă…', 15);
    const v = target || await latestVer();
    if(!v) throw new Error('versiune necunoscută');
    try{ sessionStorage.setItem('taifasUpd', JSON.stringify({to:v, from:APP_VER, at:Date.now()})); }catch(e){jErr(e,'applyUpdate');}
    updProgress('Se pregătește Taifas ' + v + '…', 45);
    const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
    if(reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 6000))]).catch(e => jErr(e,'applyUpdate'));
    updProgress('Se curăță fișierele vechi (datele rămân)…', 75);
    if(window.caches) for(const k of await caches.keys()) if(!keepCache(k)) await caches.delete(k);
    updProgress('Se repornește…', 100);
    location.replace(location.pathname + '?upd=' + Date.now());
  }catch(e){
    updBusy = false;
    updProgress(e.message === 'offline' ? 'Actualizarea are nevoie de internet.' : 'Actualizarea nu a reușit. Datele tale sunt neatinse.', 0, true);
  }
}
/* 17.3: la pornire, HTML-ul, CSS-ul și JS-ul trebuie să fie din aceeași versiune. Dacă index.html (meta taifas-version)
   și app.js diferă, înseamnă că o parte vine dintr-un cache vechi: o singură reîncărcare curată, fără bucle. */
function versionGuard(){
  const htmlV = document.querySelector('meta[name="taifas-version"]')?.content || '';
  let last = null; try{ last = JSON.parse(sessionStorage.getItem('taifasUpd') || 'null'); }catch(e){jErr(e,'versionGuard');}
  window.TAIFAS_VERSION = {app:APP_VER, html:htmlV};
  if(htmlV && htmlV !== APP_VER){
    if(!last || last.guard !== APP_VER + '|' + htmlV){
      try{ sessionStorage.setItem('taifasUpd', JSON.stringify({guard:APP_VER + '|' + htmlV, at:Date.now()})); }catch(e){jErr(e,'versionGuard');}
      (async () => { try{ if(window.caches) for(const k of await caches.keys()) if(!keepCache(k)) await caches.delete(k); }catch(e){jErr(e,'versionGuard');} location.replace(location.pathname + '?upd=' + Date.now()); })();
      return false;
    }
    console.warn('Taifas: versiuni diferite după reîncărcare', window.TAIFAS_VERSION);
  }
  if(last && last.to && last.to !== APP_VER) setTimeout(() => toast('Actualizarea la ' + last.to + ' nu s-a aplicat complet. Încearcă din Setări → Caută actualizare.', 6000), 2000);
  try{ if(last && (!last.guard || htmlV === APP_VER)) sessionStorage.removeItem('taifasUpd'); }catch(e){jErr(e,'versionGuard');}
  return true;
}
async function checkUpdate(manual){
  if(!manual && (Date.now() - updLast < 30 * 60e3 || !navigator.onLine)) return;
  updLast = Date.now();
  const b = manual && $('#stUpd');
  if(b){ b.disabled = true; b.innerHTML = '<span class="spin"></span> Verific…'; }
  try{
    const v = await latestVer();
    if(v && v !== APP_VER){
      if(manual) return applyUpdate(v);
      let bar = $('#updBar');
      if(!bar){ bar = document.createElement('div'); bar.id = 'updBar'; document.body.appendChild(bar); }
      bar.innerHTML = `<span>✨ Taifas ${esc(v)} e gata</span><button>Actualizează</button>`;
      bar.querySelector('button').onclick = () => applyUpdate(v);
      requestAnimationFrame(() => bar.classList.add('on'));
    } else if(manual) toast('Ai ultima versiune (' + APP_VER + ') ✓');
  }catch(e){jErr(e,'checkUpdate'); if(manual) toast('Nu pot verifica acum — ești online?'); }
  finally{ if(b){ b.disabled = false; b.textContent = '⟳ Caută actualizare'; } }
}

function openSettings(){
  for(const [id, k] of Object.entries(FIELDS)) $('#' + id).value = S[k] ?? '';
  syncSegs();
  $('#stWelcome').hidden = aiReady();
  $('#stTestRes').textContent = '';
  $('#stVer').textContent = 'Taifas ' + APP_VER;
  costMini().catch(e => jErr(e,'openSettings'));   // 17.33: statistica pe personaje citește toate conversațiile; doar la „Consum”
  closeSetPanel(true);
  show('vSet');
  if(!aiReady()) openSetPanel('ai', false);
}
function openSetPanel(p, push = true){
  setPanel = p; setPanelPushed = push;
  $('#setList').hidden = true;
  $$('#vSet .panel').forEach(x => x.hidden = x.dataset.panel !== p);
  const el = $(`#vSet .panel[data-panel="${p}"]`);
  $('#stTitle').textContent = el ? el.dataset.title : 'Setări';
  $('#stScroll').scrollTop = 0;
  if(p === 'ai') drawModels();   // 17.32
  if(p === 'me') drawMe();
  if(p === 'data') drawBk();
  if(p === 'chat') drawVoice();   // 17.35
  if(p === 'jurnal' && window.TaifasJurnal) TaifasJurnal.draw($('#stJurBox')).catch(e => jErr(e,'openSetPanel'));   // 17.25
  if(p === 'lock') drawLock();
  if(p === 'push') drawPush();
  if(p === 'cost') renderCost();
  if(push) history.pushState({v:'vSet', p}, '');
}
function closeSetPanel(silent){
  setPanel = null;
  $$('#vSet .panel').forEach(x => x.hidden = true);
  $('#setList').hidden = false;
  $('#stTitle').textContent = 'Setări';
  if(!silent) renderSetSummary();
  else renderSetSummary();
}
function renderSetSummary(){
  const nm = S.userName.trim();
  $('#stMeAv').textContent = (nm || '?')[0].toUpperCase();
  $('#stMeName').textContent = nm || 'Tu';
  $('#stMeSub').innerHTML = aiReady() ? `<span style="color:var(--ok)">● conectat</span> · ${chars.length} ${chars.length === 1 ? 'personaj' : 'personaje'}` : '<span style="color:var(--err)">● lipsește cheia</span>';
  $('#sum_me').textContent = nm ? nm + (S.userAbout.trim() ? ' · ' + S.userAbout.trim() : '') : 'Cum să-ți spună personajele';
  $('#sum_chat').textContent = {scurt:'Scurte', mediu:'Medii', lung:'Lungi'}[S.len] + ' · ' + (S.chatMode === 'chat' ? 'chat pe telefon' : 'roleplay') + (S.typeReal === 'off' ? '' : ' · ritm real');   // 12.8
  { const sc = $('#sum_calls'); if(sc) sc.textContent = (S.callReal === 'off' ? 'Răspunde mereu' : 'Ca un om') + (S.callIn === 'off' ? ' · nu te sună ea' : ' · te sună și ea') + (S.callSee === 'off' ? '' : ' · te vede în video'); }
  { const rh = $('#rvHint'); if(rh) rh.textContent = S.voiceReal === 'off' ? 'Oprită: vorbește vocea telefonului.' : String(S.rwKey || '').trim() ? '✅ Merge: personajele feminine vorbesc cu voce reală.' : '⚠️ Lipsește cheia Runware din telefon (Claude și chei). Până atunci, vocea telefonului.'; }
  { const sv = $('#sum_voice'); if(sv) sv.textContent = (S.voiceReal !== 'off' && String(S.rwKey || '').trim() ? 'Voce reală · ' : '') + 'Citire ' + ({off:'oprită', tap:'la 🔊', auto:'automată'}[S.voice] || '') + ' · vocale ' + ({off:'niciodată', rar:'rar', des:'des'}[S.vmsg] || 'rar'); }
  { const sl = $('#sum_life'); if(sl) sl.textContent = [S.pro === 'on' ? 'Îți scrie prima' : '', S.story === 'on' ? 'stories' : '', S.feed !== 'off' ? 'statusuri' : '', S.social !== 'off' ? 'se cunosc între ele' : ''].filter(Boolean).join(' · ') || 'Liniște'; }
  $('#sum_lock').textContent = S.lock === 'bio' ? 'Amprentă + PIN' : S.lock === 'pin' ? 'PIN' : 'Oprită';
  $('#sum_push').textContent = S.pushOn ? 'Pornite' : 'Oprite';
  $('#sum_look').textContent = {auto:'Temă automată', dark:'Temă întunecată', light:'Temă luminoasă'}[S.theme] + ' · text ' + {15:'mic', 16:'normal', 18:'mare'}[S.font];
  renderDash();
}
/* ═════════ ⚙️ 9.22 Setări noi: bord de stare, verificare, mod rapid, căutare ═════════ */
const MODES = {
  eco:{ctxN:'20', regen3:'off', rwCap:'0.25'},
  bal:{ctxN:'30', regen3:'on', rwCap:'0.5'},
  max:{ctxN:'60', regen3:'on', rwCap:'1'}};   // 9.84: fidelitatea pozelor nu mai depinde de mod (e mereu la maxim)
const MODE_TXT = {
  eco:'Personajul primește ultimele 20 de mesaje · ↻ face o variantă · Runware max $0,25/zi (pozele rămân la fidelitate maximă).',
  bal:'Ultimele 30 de mesaje · ↻ cu 3 variante · Runware max $0,50/zi.',
  max:'Ultimele 60 de mesaje (personajul ține minte mai mult) · ↻ cu 3 variante · Runware max $1/zi.'};
const MODE_NAME = {eco:'🌱 Economic', bal:'⚖️ Echilibrat', max:'💎 Maxim'};
const modeNow = () => Object.keys(MODES).find(k => Object.entries(MODES[k]).every(([kk, v]) => String(S[kk]) === v)) || '';
function drawMode(){
  const m = modeNow();
  $$('#stMode button').forEach(b => b.classList.toggle('on', b.dataset.v === m));
  $('#stModeNow').textContent = m ? 'activ: ' + MODE_NAME[m] : 'personalizat'; $('#dMode').textContent = m ? MODE_NAME[m].split(' ')[1].toLowerCase() : 'personalizat';
  $('#stModeHint').textContent = m ? MODE_TXT[m] : 'Ai reglaje proprii. Alege un mod ca să le pui pe toate deodată (le poți schimba apoi una câte una).';
}
function applyMode(k){
  if(!MODES[k]) return;
  Object.assign(S, MODES[k]); saveSettings(); syncSegs();
  toast(MODE_NAME[k] + ' pornit', 2200);
}
function healthIssues(){
  const out = [];
  if(!hasKey('anthropic')) out.push({t:'🔑 Lipsește cheia Anthropic', p:'ai'});
  if(photosLack()) out.push({t:'📸 Pozele au nevoie de cheia Runware', p:'ai'});
  for(const w of ['a', 'r']) if(creditOut(w)) out.push({t:'💳 Creditul ' + CREDIT[w].nume + ' s-a terminat', p:'ai'});
  if(S.imgProv === 'runware' && rwReady() && rwCapLeft() < rwPer()) out.push({t:'⚡ Plafonul Runware de azi e atins: pozele revin mâine', p:'img'});
  if(bkTrouble()) out.push({t:'💾 Backup-ul automat s-a oprit', p:'data'}); else if(bkDue()) out.push({t:bkAutoOk() ? '💾 Copia din afara telefonului e mai veche de 30 de zile' : '💾 Ultimul backup e mai vechi de 7 zile', p:'data'});
  return out;
}
async function renderDash(){
  const ai = $('#dAi'); if(!ai) return;
  const key = hasKey('anthropic'), mdl = mdlName(S.model || DEF.model);
  ai.textContent = key ? mdl.charAt(0).toUpperCase() + mdl.slice(1) : 'fără cheie';
  ai.parentElement.className = 'stile ' + (key ? 'ok' : 'bad');
  const im = $('#dImg'), sub = $('#dImgSub');
  if(S.imgProv !== 'runware'){ im.textContent = 'Oprite'; sub.textContent = 'Poze'; im.parentElement.className = 'stile'; }
  else { const d = rwDay(); im.textContent = usd(d.usd) + ' azi'; sub.textContent = '⚡ Runware · ' + d.n + ' img'; im.parentElement.className = 'stile ok'; }
  const iss = healthIssues(), hb = $('#stHealth');
  hb.className = 'shealth' + (iss.length ? ' warn' : '');
  if(iss.length){ hb.dataset.p = iss[0].p; hb.innerHTML = `<span>${esc(iss[0].t)}${iss.length > 1 ? ` <small>(+${iss.length - 1})</small>` : ''}</span><em>Rezolvă ›</em>`; }
  else { delete hb.dataset.p; hb.innerHTML = '<span>✓ Totul e în regulă: Claude, pozele și backup-ul</span>'; }
  drawMode();
  try{
    const u = await DB.get('usage'), M = u && u.months && u.months[new Date().toISOString().slice(0, 7)];
    $('#dCost').textContent = usd(M ? M.txt + M.img + (M.voc || 0) : 0);
  }catch(e){jErr(e,'renderDash');}
}
// căutare: etichetele, titlurile și secțiunile pliate din toate panourile
const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let findIdx = null;
function findIndex(){
  if(findIdx) return findIdx;
  findIdx = [];
  for(const pn of $$('#vSet .panel')) for(const el of pn.querySelectorAll('label, h3, details > summary, .btns > .btn')){
    if(el.closest('#stLockBox, #stPushBox, #stJurBox, #stCost, #stStat')) continue;   // se redesenează
    const t = (el.matches('summary') ? el.childNodes[0].textContent : el.textContent).trim();
    if(t) findIdx.push({p:pn.dataset.panel, title:pn.dataset.title, el, t, f:fold(t)});
  }
  return findIdx;
}
// cel mai de sus element ascuns dintre setare și panou (o secțiune care apare doar după altă alegere), sau null
function hiddenTop(el, pn){ let top = null; for(let x = el; x && x !== pn; x = x.parentElement) if(x.hidden) top = x; return top; }
// ce alegere deschide secțiunea ascunsă: butoanele de dinaintea ei (sărind peste explicații)
function opener(top){ let x = top.previousElementSibling; while(x && (x.matches('p.hint, .hint, .status') || x.hidden)) x = x.previousElementSibling; return x; }
function runFind(q){
  const box = $('#stFindRes'); q = fold(q).trim();
  if(q.length < 2){ box.innerHTML = ''; return; }
  const words = q.split(/\s+/);
  const hits = findIndex().filter(x => words.every(w => x.f.includes(w))).slice(0, 8);
  box.innerHTML = hits.length ? hits.map(x => { const hid = hiddenTop(x.el, x.el.closest('.panel'));
    return `<button type="button" data-fi="${findIdx.indexOf(x)}">${esc(x.t.slice(0, 90))}<small>${esc(x.title)}${hid ? ' · apare după o altă alegere, îți arăt care' : ''}</small></button>`; }).join('') : '<p>Nicio setare cu „' + esc(q) + '”.</p>';
}
function goFind(i){
  const x = findIdx && findIdx[i]; if(!x) return;
  $('#stFind').value = ''; $('#stFindRes').innerHTML = '';
  openSetPanel(x.p);
  setTimeout(() => {
    for(let d = x.el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const hid = hiddenTop(x.el, x.el.closest('.panel'));
    let tgt = x.el.matches('label') && x.el.nextElementSibling && !x.el.nextElementSibling.matches('label, h3') ? x.el.nextElementSibling : x.el;
    if(hid){ tgt = opener(hid) || hid.parentElement; toast('„' + x.t.slice(0, 40) + '” apare după ce alegi aici.', 3200); }
    tgt.scrollIntoView({block:'center', behavior:'smooth'});
    tgt.classList.remove('sflash'); void tgt.offsetWidth; tgt.classList.add('sflash');
  }, 120);
}
/* 17.76: comutatoarele sunt tot .seg cu două butoane; se vede și se atinge doar cel neales, iar pentru cititorul de ecran e un comutator */
const swOn = e => { const b = e.querySelector('button.on'); return !!b && !['off', 'none'].includes(b.dataset.v); };
function swDraw(){
  for(const e of $$('#vSet .seg.sw')){ const on = swOn(e), nm = e.parentElement.querySelector('label').firstChild.textContent.trim(); e.classList.toggle('pe', on);
    for(const b of e.children){ b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.setAttribute('aria-label', nm); } }
}
function syncSegs(){
  for(const [id, k] of Object.entries(SEGS)) $$('#' + id + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === String(S[k])));
  for(const [id, g] of Object.entries(GROUP_SET)) $$('#' + id + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === g.get()));   // 17.18
  $$('#stBkAuto button').forEach(b => b.classList.toggle('on', b.dataset.v === String(S.bkAuto)));   // 17.34
  swDraw();
  vidHintDraw();   // 13.8
  callOldDraw();
  { const h = $('#stArcHint'); if(h) h.textContent = S.arc === 'off' ? 'Judecătorul vechi (face-api): mai blând, nu vede bine diferența dintre fețe care seamănă.' : fdModeNow() === 'a' ? `✅ ArcFace încărcat (${arcMs} ms). 100% = asemănare 0,65 sau peste; ținta retușului: ${ARC_TGT.toFixed(2).replace('.', ',')}.` : arcErr ? '⚠️ ArcFace n-a mers pe telefonul ăsta: ' + arcErr + '. Merge judecătorul vechi.' : 'Se încarcă la prima măsurătoare (~25 MB, o singură dată).'; }   // 14.0
  if(!$('#vSet').hidden) renderSetSummary();
  $$('#stImg button').forEach(b => b.classList.toggle('on', b.dataset.v === S.imgProv));
  drawImgNeed();   // 17.38
  $('#stChatWrap').hidden = $('#stTestDet').hidden = S.imgProv !== 'runware'; drawRw();
  document.documentElement.style.fontSize = (+S.font || 16) + 'px';
  applyTheme();
}
const mqLight = matchMedia('(prefers-color-scheme: light)');
function applyTheme(){
  const t = S.theme === 'light' || (S.theme !== 'dark' && mqLight.matches) ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  document.documentElement.dataset.palette = S.palette === 'petrol' ? 'petrol' : 'classic';
  const m = document.querySelector('meta[name=theme-color]'); if(m) m.content = S.palette === 'petrol' ? (t === 'light' ? '#f7f2e8' : '#102321') : (t === 'light' ? '#f7f4fa' : '#0e0c12');
}
mqLight.addEventListener?.('change', () => applyTheme());
async function testAI(){
  const r = $('#stTestRes'); r.className = 'status'; r.innerHTML = '<span class="spin"></span> Testez…';
  try{
    const t = await stream('Răspunzi foarte scurt.', [{role:'user', text:'Spune doar: Merge!'}], {max:20});
    r.className = 'status ok'; r.textContent = '✓ Conectat. Răspuns: ' + t.trim().slice(0, 60);
    $('#stWelcome').hidden = true;
  }catch(e){ r.className = 'status err'; r.textContent = '✗ ' + e.message; }
}
const confirm2 = t => new Promise(r => confirmSheet(t, 'Continuă', () => r(true)));   // 11.5: fereastra aplicației, nu cea a browserului
// cheile, adresele la care pleacă ele, seiful și blocarea (hash-ul PIN-ului s-ar sparge ușor dintr-un fișier)
const SECRET_SETTINGS = ['elKey', 'key', 'rwKey', 'prov', 'wkTok', 'wkBase', 'vault', 'vaultHas', 'lock', 'pinHash', 'pinSalt', 'pinLen', 'pinV', 'bioId'];
const REFERENCE_JOB_PREFIX = 'reference-job:';
function referenceBackupKeys(people){
  const keys = new Set();
  for(const person of (people || []).flatMap(c=>[c,c?.duo?.b])){
    if(!person?.photo) continue;
    for(const angle of Object.keys(SHEET_VIEWS)){
      keys.add(referenceJob(person,'face',angle));
      if(person.photoFull) keys.add(referenceJob(person,'face',angle,person.photoFull));
    }
    if(person.photoFull) for(const pose of Object.keys(BSHEET_VIEWS)) keys.add(referenceJob(person,'body',pose));
  }
  return keys;
}
function referenceBackupTask(record){
  if(typeof record?.taskUUID !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(record.taskUUID)) return {};
  return {taskUUID:record.taskUUID, numberResults:Math.max(1,Math.min(4,Number(record.numberResults) || 1)), at:Number.isFinite(record.at) ? record.at : undefined};
}
async function encodeReferenceBackup(record){
  const task = referenceBackupTask(record);
  const images = await Promise.all((Array.isArray(record?.images) ? record.images : []).filter(image=>image instanceof Blob && image.size)
    .map(async image=>({__blob:await blobToB64(image),type:image.type})));
  return images.length ? {...task,images} : task.taskUUID ? task : null;
}
function decodeReferenceBackup(record){
  const task = referenceBackupTask(record);
  if(!Array.isArray(record?.images)) return task.taskUUID ? task : null;
  const images = record.images.filter(image=>typeof image?.__blob === 'string' && typeof image.type === 'string' && /^image\//i.test(image.type))
    .map(image=>b64ToBlob(image.__blob,image.type)).filter(image=>image.size);
  return images.length ? {...task,images} : task.taskUUID ? task : null;
}
/* 17.7.2: backup ca arhivă ZIP (backup-zip.js). Înainte: un singur JSON cu toate pozele în base64; peste câteva sute de MB,
   JSON.stringify arunca „Invalid string length” în afara blocului try, deci butonul părea că nu face nimic.
   Acum: fiecare poză e un fișier separat, progres vizibil, orice eroare explicată, plus datele din Viața la Bloc
   și Fabrica Taifas (care stau în localStorage și nu intrau deloc în backup). */
const BK_LS = /^(taifas-community|taifas\.living-worlds)/;
let bkBusy = false;
async function exportAll(share){
  if(bkBusy){ toast('Backup-ul e deja în lucru…'); return; }
  if(!window.TaifasZip){ toast('Modulul de backup nu s-a încărcat. Reîncarcă aplicația și încearcă din nou.', 6000); return; }
  bkBusy = true;
  const prog = t => toast(t, 60000), tick = () => new Promise(r => setTimeout(r, 0));
  try{
    prog('Pregătesc backup-ul…');
    if(scPend){ const pending = scPend.pr; scFlush(); await pending; }
    const snapshot = await DB.snapshot(), w = TaifasZip.writer();
    let nb = 0, last = 0;
    /* 17.25: Chrome refuză uneori, câteva secunde, să citească o poză abia salvată. Înainte, prima astfel de poză oprea tot backup-ul.
       Acum se reîncearcă; dacă tot nu se citește, e sărită, iar la final spunem câte lipsesc. */
    let skipped = 0, waits = 0;
    const addBlob = async (_k, b, again) => {
      for(let t = 0; ; t++){
        try{ const n = 'b/' + nb; await w.add(n, b); nb++; return {__file:n, type:b.type || ''}; }
        catch(e){
          if(e.name !== 'NotReadableError' && e.name !== 'NotFoundError') throw e;
          jErr(e, 'exportAll');
          if(t >= 5 || waits >= 20){ skipped++; return null; }
          waits++; prog('O poză nu se poate citi încă. Mai încerc…'); await sleep(700 * (t + 1));
          if(again) b = await again().catch(_je => (jErr(_je, 'exportAll'), b)) || b;
        }
      }
    };
    const data = await bkRows(snapshot, addBlob, async (done, all) => { if(Date.now() - last > 350){ last = Date.now(); prog(`Backup: ${done} / ${all}…`); await tick(); } });
    const ls = bkLocal();
    prog('Închid arhiva…'); await tick();
    await w.add('data.json', JSON.stringify(data));
    await w.add('localstorage.json', JSON.stringify(ls));
    const date = new Date().toISOString();
    await w.add('manifest.json', JSON.stringify({app:'taifas2', format:2, v:APP_VER, date, keys:Object.keys(data).length, files:nb, skipped, local:Object.keys(ls)}));
    const blob = w.finish(), name = `Taifas-backup-${date.slice(0, 10)}.zip`;
    let sent = false;
    if(share){
      try{ const f = new File([blob], name, {type:'application/zip'});
        if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:'Backup Taifas'}); sent = true; } }
      catch(e){ if(e.name === 'AbortError'){ toast('Trimiterea a fost anulată. Backup-ul nu a fost salvat.', 4000); return; } }
      if(!sent) toast('Telefonul nu permite trimiterea directă; descarc backup-ul în schimb.', 3500);
    }
    if(!sent) download(blob, name);
    S.bkLast = Date.now(); delete S.bkSnooze; saveSettings();
    toast(`💾 Backup gata: ${(blob.size / 1048576).toFixed(1)} MB, ${nb} ${nb === 1 ? 'fișier' : 'fișiere'} media${Object.keys(ls).length ? ', cu Viața la Bloc și Fabrica' : ''}.` + (skipped ? ` ⚠️ ${skipped === 1 ? 'O poză nu s-a putut citi și lipsește' : skipped + ' poze nu s-au putut citi și lipsesc'} din el. Mai fă unul peste câteva minute și păstrează backup-ul vechi.` : ''), skipped ? 15000 : 5000);
    drawBk(); if(!$('#vHome').hidden) renderHome();
  }catch(error){
    console.error('Taifas backup:', error);
    toast('Backup-ul nu a reușit: ' + String(error?.message || error) + '. Datele tale sunt neatinse.', 8000);
  }finally{ bkBusy = false; }
}
function bkAgo(){ if(!S.bkLast) return 'niciodată'; const d = Math.floor((Date.now() - S.bkLast) / 864e5); return d < 1 ? 'azi' : d === 1 ? 'ieri' : `acum ${d} zile`; }
const mbTxt = b => b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB';
async function drawSpace(){
  const el = $('#stSpace'); if(!el) return;
  try{
    const e = await navigator.storage.estimate(), keep = await navigator.storage.persisted?.();
    const left = Math.max(0, (e.quota || 0) - (e.usage || 0));
    el.textContent = `${left < 200e6 ? '⚠️ ' : ''}Spațiu ocupat de Taifas: ${mbTxt(e.usage || 0)}; mai încap aproximativ ${mbTxt(left)}.` + (keep ? ' Datele sunt protejate: telefonul nu le șterge singur.' : ' Telefonul nu a confirmat protecția datelor; ține backup-ul la zi.');
  }catch(x){jErr(x,'drawSpace'); el.textContent = ''; }
}
function storageFull(){
  toast('⚠️ Memoria e plină: ultima modificare nu s-a salvat. Fă un backup și eliberează spațiu pe telefon (Setări → Backup).', 9000);
}
async function importAll(file){
  try{
    if(window.TaifasZip && await TaifasZip.isZip(file)) return await importZip(file);   // 17.7.2: arhiva nouă
    const j = JSON.parse(await file.text());
    if(!j || j.app !== 'taifas2' || !j.data || typeof j.data !== 'object' || Array.isArray(j.data) || !Object.keys(j.data).length) throw new Error('Nu e un backup Taifas 2 cu date.');
    const settings = j.data.settings ?? {};
    if(typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Setările din backup sunt invalide.');
    for(const key of ['chars', 'groups', 'feed']){
      if(Object.hasOwn(j.data, key) && !Array.isArray(j.data[key])) throw new Error('Structură invalidă în backup: ' + key);
    }
    const referenceKeys = referenceBackupKeys(j.data.chars);
    const decoded = Object.entries(j.data).filter(([key]) => key !== 'settings').flatMap(([key, value]) => {
      if(key.startsWith(REFERENCE_JOB_PREFIX)){
        const record = referenceKeys.has(key) ? decodeReferenceBackup(value) : null;
        return record ? [[key,record]] : [];
      }
      if(value && typeof value === 'object' && Object.hasOwn(value, '__blob')){
        if(typeof value.__blob !== 'string' || (value.type != null && typeof value.type !== 'string')) throw new Error('Fișier invalid în backup.');
        return [[key, b64ToBlob(value.__blob, value.type)]];
      }
      return [[key, value]];
    });
    restoreConfirm(j.date, decoded, settings, {});
  }catch(e){ jErr(e, 'importAll'); rstSay('Nu pot citi fișierul: ' + e.message + '.', 0, 0, true); }
}
const zipLazy = (r, n, type) => ({__lazy:true, r, n, type:type || '', size:r.size(n)});   // se citește abia după confirmare, în DB.replaceAll
async function importZip(file){
  rstSay('Deschid fișierul…');
  const r = await TaifasZip.reader(file);
  const man = JSON.parse(await r.text('manifest.json') || 'null');
  if(!man || man.app !== 'taifas2' || !r.has('data.json')) throw new Error('Arhiva nu e un backup Taifas.');
  rstSay('Citesc conversațiile…');
  const {decoded, settings} = await bkDecode(JSON.parse(await r.text('data.json')), async f => { if(!r.has(f.__file)) throw new Error('Lipsește un fișier din arhivă: ' + f.__file); return zipLazy(r, f.__file, f.type); });
  const ls = JSON.parse(await r.text('localstorage.json') || '{}');
  rstHide();
  restoreConfirm(man.date, decoded, settings, ls && typeof ls === 'object' ? ls : {});
}
/* 17.54: ecranul restaurării. Spune mereu unde a ajuns, ca o citire lungă să nu pară blocaj. */
function rstSay(t, n, all, err){
  let b = $('#rst'); if(!b){ b = document.createElement('div'); b.id = 'rst'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  const p = all ? Math.round(n / all * 100) : null;
  if(err || !b.querySelector('.rstT') || b.classList.contains('err')){ b.classList.toggle('err', !!err); b.innerHTML = `<div><h2>${err ? 'Restaurarea s-a oprit' : 'Restaurez backup-ul'}</h2><p class="rstT"></p><i class="rstP"><i></i></i>${err ? '<button type="button" class="btn pri">Închide</button>' : '<p class="hint">Ține aplicația deschisă până se termină.</p>'}</div>`; if(err) b.querySelector('button').onclick = rstHide; }
  b.querySelector('.rstT').textContent = t; const bar = b.querySelector('.rstP'); bar.hidden = p == null || !!err; bar.firstChild.style.width = (p || 0) + '%';
}
function rstHide(){ const b = $('#rst'); if(b) b.remove(); }
function restoreConfirm(date, decoded, settings, ls, note = ''){
  const restored = {...settings};
  for(const key of SECRET_SETTINGS) delete restored[key];
  const extra = Object.keys(ls).filter(k => BK_LS.test(k)), poze = decoded.filter(x => x[1] && x[1].__lazy).length, oct = decoded.reduce((a, x) => a + (x[1] && x[1].__lazy ? x[1].size : 0), 0), cine = (decoded.find(x => x[0] === 'chars') || [])[1];
  confirmSheet('Restaurezi backup-ul din ' + String(date || '').slice(0, 10) + '?' + (Array.isArray(cine) ? ` Are ${cine.length} ${cine.length === 1 ? 'personaj' : 'personaje'}${poze ? `, ${poze} ${poze === 1 ? 'fișier' : 'fișiere'} cu poze și clipuri (${mbTxt(oct)})` : ''}.` : '') + (chars.length ? ' Datele actuale se înlocuiesc (cheile tale rămân).' : '') + (extra.length ? ' Include Viața la Bloc și Fabrica.' : '') + note, 'Restaurează', async () => {
    const keep = Object.fromEntries(SECRET_SETTINGS.map(key => [key, S[key]]));
    try {
      const mine = []; for(const k of ['bk:dir', 'bk:state']){ const v = await DB.get(k); if(v) mine.push([k, v]); }   // 17.34: folderul ales și evidența lui rămân
      let last = 0; rstSay('Pregătesc…'); const wl = await navigator.wakeLock?.request('screen').catch(e => (jErr(e,'restoreConfirm'), null));
      const R = await jobRun('restaurarea', () => DB.replaceAll([...decoded, ...mine, ['settings', {...restored, ...keep}]], (n, all) => { const t = Date.now(); if(n === all || t - last > 120){ last = t; rstSay(n === all ? 'Pun totul la loc…' : `Poze și clipuri: ${n} din ${all}`, n, all); } })).finally(() => wl?.release?.().catch(e => jErr(e,'restoreConfirm')));
      if(R && R.bad) try{ sessionStorage.setItem('taifasRst', R.bad === 1 ? 'O poză era deteriorată în backup și lipsește.' : R.bad + ' poze erau deteriorate în backup și lipsesc.'); }catch(e){jErr(e,'restoreConfirm');}
    }
    catch(e){jErr(e,'restoreConfirm'); rstSay((e.name === 'QuotaExceededError' ? 'Nu mai e loc în telefon. Eliberează spațiu și încearcă din nou.' : 'Motiv: ' + String(e.message || e).slice(0, 160) + '.') + (chars.length ? ' Datele tale de acum sunt neatinse.' : ' Alege din nou fișierul: continuă de unde a rămas.'), 0, 0, true); return; }
    try{ for(const k of extra) localStorage.setItem(k, String(ls[k])); }catch(e){ toast('Viața la Bloc / Fabrica nu au putut fi restaurate: ' + e.message, 5000); }
    location.reload();
  });
}

/* ───────── evenimente ───────── */
const FIELD_SZ = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('field-sizing', 'content');   // 11.7
function autoSize(){ const t = $('#inp'); if(FIELD_SZ){ if(t.style.height) t.style.height = ''; return; } t.style.height = 'auto'; t.style.height = t.value ? Math.min(140, t.scrollHeight + 2) + 'px' : ''; }
function bind(){
  $$('[data-back]').forEach(b => b.onclick = back);
  $('#btnSettings').onclick = openSettings;
  $$('#nav [data-tab]').forEach(b => b.onclick = () => { if(homeTab === b.dataset.tab){ $('#homeScroll').scrollTo({top:0, behavior:'smooth'}); return; } homeTab = b.dataset.tab; renderHome(); $('#homeScroll').scrollTop = 0; const sc = $('#homeScroll'); sc.classList.remove('tabin'); void sc.offsetWidth; sc.classList.add('tabin'); });
  $('#obStart').onclick = () => obOpen(); $('#stGuide').onclick = () => { obOpen('chat'); };   // 17.38
  $('#obImport').onclick = bkImportAsk;   // 17.34
  if(APK){ $('#obImport').textContent = 'Adu tot din Chrome'; $('#obImpHint').textContent = 'În Taifas din Chrome: Setări → Backup → „Mută-te în aplicația Android”. Aici alegi fișierul făcut acolo.'; }   // 17.53
  { const b = $('#stMuta'); b.closest('.mutbox').hidden = !mutareOk(); b.onclick = mutareSheet; }
  $$('#stMode button').forEach(b => b.onclick = () => applyMode(b.dataset.v));
  $('#stFind').addEventListener('input', e => runFind(e.target.value));
  $('#stFindRes').addEventListener('click', e => { const b = e.target.closest('[data-fi]'); if(b) goFind(+b.dataset.fi); });
  $('#stTtsTest').onclick = () => voiceSample(chars[0] || {id:'test', name:'Taifas', look:'woman'}, $('#stTtsTest'));
  { const b1 = $('#stRvChars'), b2 = $('#stRvTest'); if(b1) b1.onclick = () => rvCharsSheet(); if(b2) b2.onclick = () => rvTest(b2); }   // 13.0
  // lista de conversații: glisare spre stânga = Fixează / Golește
  let rx = 0, ry = 0, rEl = null, rLock = null, rOpen = null;
  const closeRow = () => { if(rOpen){ rOpen.querySelector('.cfront').style.transform = ''; rOpen = null; } };
  $('#homeChats').addEventListener('touchstart', e => { const r = e.target.closest('.crow[data-c]'); rEl = r; rLock = null; if(!r) return; rx = e.touches[0].clientX; ry = e.touches[0].clientY; if(rOpen && rOpen !== r) closeRow(); }, {passive:true});
  $('#homeChats').addEventListener('touchmove', e => {
    if(!rEl) return; const dx = e.touches[0].clientX - rx, dy = e.touches[0].clientY - ry;
    if(rLock === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) rLock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if(rLock !== 'x') return;
    const base = rOpen === rEl ? -152 : 0;
    const f = rEl.querySelector('.cfront'); f.style.transition = 'none'; f.style.transform = `translateX(${Math.max(-170, Math.min(0, base + dx))}px)`;
  }, {passive:true});
  $('#homeChats').addEventListener('touchend', e => {
    if(!rEl) return; const r = rEl; rEl = null; const f = r.querySelector('.cfront'); f.style.transition = '';
    if(rLock !== 'x'){ return; }
    const dx = e.changedTouches[0].clientX - rx, base = rOpen === r ? -152 : 0;
    if(base + dx < -70){ f.style.transform = 'translateX(-152px)'; rOpen = r; } else { f.style.transform = ''; if(rOpen === r) rOpen = null; }
    r.dataset.swiped = '1'; setTimeout(() => delete r.dataset.swiped, 350);
  });
  $('#homeChats').addEventListener('click', async e => {
    const r = e.target.closest('.crow'); if(!r) return;
    const c = charById(r.dataset.c); if(!c) return;
    if(e.target.closest('[data-pin]')){ e.stopPropagation(); c.pinned = !c.pinned; await saveChars(); rOpen = null; renderHome(); toast(c.pinned ? '📌 Fixată sus' : 'Nu mai e fixată'); return; }
    if(e.target.closest('[data-clr]')){
      e.stopPropagation(); closeRow();
      confirmSheet(`Golești conversația curentă cu ${c.name}? Mesajele și pozele din ea dispar.`, 'Golește', async () => {
        const tid = c.thread || 'main', ch = await DB.get(chatKey(c.id, tid));
        if(busy && live && live.c === c && (live.ch.tid || 'main') === tid){ live.ch.dead = true; busy.abort(); }
        if(ch) for(const m of ch.msgs) await purgeMsg(m, c); await lgForget(c);
        const nc = newChat(); nc.tid = tid; nc.scene = ch?.scene || ''; if(c.greet) nc.msgs.push(greetMsg(c));
        c.unread = 0; await saveChat(c, nc); renderHome();
      });
      return;
    }
    if(r.dataset.swiped || rOpen === r){ e.stopPropagation(); closeRow(); }
  }, true);
  $('#vSet').addEventListener('click', e => { const r = e.target.closest('.swr'); if(r && !e.target.closest('.seg')) r.querySelector('.seg.sw button:not(.on)')?.click(); });   // 17.74
  $('#setList').addEventListener('click', e => { const r = e.target.closest('[data-p]'); if(r) openSetPanel(r.dataset.p); });
  $('#edSteps').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if(b) edGo(+b.dataset.s); });
  $('#edBack').onclick = () => edGo(edStep - 1);
  $('#edNext').onclick = () => { if(edStep === 2 && ed && !ed.source) studioSource('describe'); return edStep < 4 ? edGo(edStep + 1) : saveEditor(); };
  $('#edGreet').addEventListener('input', drawEdPreview);
  $('#edName').addEventListener('input', drawEdPreview);
  $('#vHome').addEventListener('click', e => {
    const tab = e.target.closest('[data-home-tab]');
    if(tab){ showHomeTab(tab.dataset.homeTab); return; }
    if(e.target.closest('[data-duonew]')){ duoSheet(null); return; }   // 14.3
    if(e.target.closest('#btnNew, [data-new]')){ if(!aiReady()) toast('Sfat: adaugă întâi cheia în Setări, ca poza să fie descrisă automat.', 3500); openEditor(null); return; }
    const profile = e.target.closest('[data-profile]');
    if(profile){ charProfile(profile.dataset.profile); return; }
    const o = e.target.closest('[data-open]'); if(o) openWithFly(o);
    const go = e.target.closest('[data-gopen]'); if(go){ openGroup(go.dataset.gopen); return; }   // 9.44
    const fx = e.target.closest('[data-fxhome]'); if(fx){ window.TaifasFabrica?.open(fx.dataset.fxhome); return; }   // 17.8
    if(e.target.closest('[data-gnew]')){ groupEditSheet(null); return; }
    if(e.target.closest('[data-lot]')){ TaifasLot.open(); return; }   // 17.26
    if(e.target.closest('[data-blocinv]')){ window.TaifasCommunity?.invites(); return; }
    const bl = e.target.closest('[data-bloc]'); if(bl){ window.TaifasCommunity?.openBloc(bl.dataset.bloc); return; }
    if(e.target.closest('[data-fxnew]')){ $('#btnWorlds').click(); return; }
  });
  $('#gComposer').onsubmit = e => { e.preventDefault(); if(gbusy && !$('#gInp').value.trim()){ gbusy.abort(); if(gSpect) gSpectStop(); return; } gSend(); };   // 9.48: cu text scris, mesajul intră la coadă; gol = oprește
  $('#gInp').addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches){ e.preventDefault(); $('#gComposer').requestSubmit(); } });
  $('#gInp').addEventListener('input', () => { const t = $('#gInp'); t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; gSendBtn(); });
  $('#gMenu').onclick = groupMenu; $('#gWho').onclick = () => groupEditSheet(grp);
  $('#gChips').onclick = e => { if(e.target.closest('[data-gspect]')){ gSpectStart(grp); return; } if(e.target.closest('[data-gspx]')){ if(gbusy) gbusy.abort(); gSpectStop(); return; } if(e.target.closest('[data-gsubj]')){ gSubjSheet(false); return; } if(e.target.closest('[data-gbomb]')){ gSubjSheet(true); return; } if(e.target.closest('[data-gpic]')){ if(gbusy || !grp) return; if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; } const t = '📸 Faceți o poză cu voi toate?'; gchat.msgs.push({id:uid(), role:'user', text:t, ts:Date.now()}); gSave(); renderGroup(true); gRespond(t, false, true); return; } const mi = e.target.closest('[data-gmei]'); if(mi){ const c = charById(mi.dataset.gmei); if(c) gMeEdit(grp, gchat, c); return; }   // 9.59: atingi indicatorul → îl ajustezi
    const b = e.target.closest('[data-gto]'); if(!b) return; const t = $('#gInp'); const n = b.dataset.gto; if(!(' ' + pnorm(t.value) + ' ').includes(' ' + pnorm(n) + ' ')) t.value = (n + ', ' + t.value).trim(); t.focus(); gSendBtn(); };   // 9.57: fără regex (numele cu „ă” la final se adăuga de fiecare dată)
  $('#gMsgs').onclick = e => { if(e.target.closest('[data-grel]')){ gRelSheet(); return; } const rgb = e.target.closest('[data-gregen]'); if(rgb && !gbusy){ gRegen(+rgb.dataset.gregen); return; } const b = e.target.closest('[data-gmore]'); if(b && !gbusy){ if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; } gRespond(null, true); return; } const im = e.target.closest('[data-gimg]'); if(im){ const m = gchat.msgs[+im.dataset.gimg]; if(m && m.img) viewImg(m.img, gchat.msgs.filter(x => x.img).map(x => x.img)); } };
  { let lpT = null; const gm = $('#gMsgs');   // 9.45: atingere lungă pe un mesaj din grup
    gm.addEventListener('pointerdown', e => { const w = e.target.closest('[data-gi]'); if(!w || e.target.closest('[data-gimg]')) return; lpT = setTimeout(() => { lpT = null; gMsgSheet(+w.dataset.gi); }, 480); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => gm.addEventListener(t, () => { clearTimeout(lpT); lpT = null; }));
    gm.addEventListener('contextmenu', e => { const w = e.target.closest('[data-gi]'); if(w){ e.preventDefault(); clearTimeout(lpT); gMsgSheet(+w.dataset.gi); } }); }
  $('#gRbX').onclick = () => { gReply = null; $('#gReplyBar').hidden = true; };
  // conversație
  $('#btnPolish').onclick = polishSheet;
  $('#btnPlus').onclick = () => plusMenu(openConversationPresets);
  $('#composer').onsubmit = e => { e.preventDefault(); if(busy && live && live.ch === chat) busy.abort(); else send(); };
  $('#inp').addEventListener('input', () => { autoSize(); updateComposer(); });
  $('#inp').addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches){ e.preventDefault(); $('#composer').requestSubmit(); } });
  $('#msgs').addEventListener('scroll', onMsgsScroll, {passive:true});   // 11.7: o dată pe cadru
  // apăsare lungă pe o poză din conversație → meniul ei (salvează, trimite, poză de profil)
  $('#msgs').addEventListener('contextmenu', e => { const w = e.target.closest('.mw'); if(!w || !e.target.closest('.pic')) return; e.preventDefault(); msgSheet(+w.dataset.i); });
  $('#fGal').onchange = e => { pickedImage(e.target.files[0]); e.target.value = ''; };
  $('#fCam').onchange = e => { pickedImage(e.target.files[0]); e.target.value = ''; };
  $('#chMenu').onclick = chatMenu;
  $('#chWho').onclick = () => charProfile(cur.id);
  $('#btnMic').onclick = toggleMic;
  $('#btnSearch').onclick = () => openSearch();
  $('#btnSugg').onclick = () => { if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; } if(busy){ toast('Așteaptă răspunsul.'); return; } suggest(); };
  $('#search').addEventListener('input', renderHome);
  // apăsare lungă pe card → profil
  let lpT = null, lpFired = false;
  $('#vHome').addEventListener('pointerdown', e => { const o = e.target.closest('[data-open]'); if(!o) return; lpFired = false; lpT = setTimeout(() => { lpFired = true; charProfile(o.dataset.open); }, 480); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $('#vHome').addEventListener(ev, () => clearTimeout(lpT)));
  $('#vHome').addEventListener('scroll', () => clearTimeout(lpT), true);
  $('#vHome').addEventListener('contextmenu', e => { if(e.target.closest('[data-open]')) e.preventDefault(); });
  document.addEventListener('contextmenu', e => { if(!(e.target.closest && e.target.closest('input,textarea,[contenteditable],code'))) e.preventDefault(); });   // 11.5: fără meniul browserului
  document.addEventListener('dragstart', e => { if(e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  $('#vHome').addEventListener('click', e => { if(lpFired){ e.stopImmediatePropagation(); lpFired = false; } }, true);
  // glisare: spre dreapta pe orice mesaj = răspunde la el; spre stânga pe ultimul răspuns = altă variantă
  let sx = 0, sy = 0, sEl = null, sLastAi = false, sLock = null;
  $('#msgs').addEventListener('touchstart', e => {
    const b = e.target.closest('.mw'); sEl = null; sLock = null; if(!b) return;
    const m = chat.msgs[+b.dataset.i]; if(!m || m.pending || m.pendingImg) return;
    sEl = b; sLastAi = !!b.querySelector('.under') && !!m.alts && !m.img && !busy;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, {passive:true});
  $('#msgs').addEventListener('touchmove', e => {
    if(!sEl) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if(sLock === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) sLock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if(sLock !== 'x') return;
    const lim = dx > 0 ? 80 : (sLastAi ? -80 : 0);
    sEl.querySelector('.m').style.transform = `translateX(${Math.max(Math.min(0, lim), Math.min(80, dx * .5))}px)`;
    if(dx > 0){ sEl.classList.add('swr'); sEl.style.setProperty('--swp', Math.min(1, dx / 70).toFixed(2));
      const rd = dx >= 70; if(rd && !sEl.classList.contains('ready') && navigator.vibrate) try{ navigator.vibrate(10); }catch(_){jErr(_,'bind');} sEl.classList.toggle('ready', rd); }
  }, {passive:true});
  $('#msgs').addEventListener('touchend', e => {
    if(!sEl) return; const el = sEl; sEl = null;
    const mm = el.querySelector('.m'); mm.style.transition = 'transform .22s cubic-bezier(.2,.8,.3,1)'; mm.style.transform = ''; setTimeout(() => { mm.style.transition = ''; }, 240);
    el.classList.remove('swr', 'ready'); el.style.removeProperty('--swp');
    if(sLock !== 'x') return;
    const dx = e.changedTouches[0].clientX - sx;
    if(Math.abs(dx) < 70) return;
    const i = +el.dataset.i, m = chat.msgs[i];
    if(dx > 0){ setReply(i, true); return; }
    if(!sLastAi) return;
    if((m.alt || 0) < m.alts.length - 1){ setAlt(m, (m.alt || 0) + 1); saveChat(); renderMsgs(); } else reply(m);
  });
  $('#rbX').onclick = clearReply;
  $('#jumpDown').onclick = () => { const box = $('#msgs'); box.scrollTo({top:box.scrollHeight, behavior:'smooth'}); jumpCount = 0; };
  { let rq = 0; $('#msgs').addEventListener('scroll', () => { markBusy(900); if(rq) return; rq = requestAnimationFrame(() => { rq = 0; dayFloatSync(true); }); }, {passive:true}); }
  setInterval(() => { if(cur && chat && !$('#vChat').hidden && !(busy && live && live.ch === chat)) $('#chTag').innerHTML = statusLine(); }, 60e3);
  let tapT = null, tapI = -1;
  $('#msgs').addEventListener('click', async e => {
    if(e.target.closest('[data-clip-pre]')){ const row = e.target.closest('.mw'); if(row) vidFull(clipPre.get(chat.msgs[Number(row.dataset.i)]?.id)); return; }   // 17.41
    const media = e.target.closest('[data-chat-media]');
    if(media){ const row = media.closest('.mw'); if(row) openMessageMedia(cur, chat, chat.msgs[Number(row.dataset.i)], media.dataset.chatMedia); return; }
    const v = e.target.closest('[data-view]');
    if(v){
      // dublu-tap pe poză = reacție; un tap = vizualizator
      const w0 = e.target.closest('.mw'), i0 = w0 ? +w0.dataset.i : -1;
      if(tapT && tapI === i0){ clearTimeout(tapT); tapT = null; reactPicker(i0); return; }
      clearTimeout(tapT); tapI = i0; const character = cur, thread = chat, message = chat?.msgs[i0];
      tapT = setTimeout(() => {
        tapT = null;
        if(thread !== chat) return;
        if(message?.role === 'ai' && message.img === v.dataset.view && !message.pendingImg && !message.err) openMessageMedia(character, thread, message, 'photo');
        else viewImg(v.dataset.view);
      }, 280);
      return;
    }
    if(e.target.closest('.hero')){ charProfile(cur.id); return; }
    const w = e.target.closest('.mw'); if(!w) return;
    const i = +w.dataset.i, m = chat.msgs[i];
    if(e.target.closest('[data-review-reeval]')){
      if(busy || !m?.reviewImg || m.errKind!=='local') return;
      const ch=chat,c=cur,btn=e.target.closest('[data-review-reeval]');
      if(m._reevaluating) return; m._reevaluating=true; btn.disabled=true;
      try{ const blob=await DB.get(m.reviewImg); if(!blob) throw Error('Fotografia nu mai este disponibilă.');
        const {composition,asked,faceOnly,requestedExposure}=m.photoDiagnostic || {};
        const bodyOptions = await chatBodyReferenceForReview(m.photoDiagnostic);
        const r=await checkPhoto(c,blob,m.reviewScene||'',undefined,false,asked || m.asked || [],{...bodyOptions,chatIdentity:true,composition,faceOnly,requestedExposure,usePortraitBody:chatBodyKey(c) === c.photo});
        m.photoDiagnostic={...m.photoDiagnostic,version:APP_VER,visualAttempts:r.visualAttempts,visualStatus:'evaluat din nou — verificare manuală',visualError:'',visualFace:r.face,visualScene:r.scene,visualBody:r.body,visualBust:r.bust,visualBodyVisibility:r.bodyVisibility,visualBustVisibility:r.bustVisibility,visualBodyEvidence:r.bodyEvidence,visualBustEvidence:r.bustEvidence,visualFix:r.fix,visualHands:r.hands,visualFraming:r.framing,visualLimbIntegrity:r.limbIntegrity,visualAnatomy:r.anatomy};
        m.err='Reevaluare finalizată: față '+r.face+'/10, scenă '+r.scene+'/10, încadrare '+r.framing+'/10. Fotografia rămâne nepublicată până la decizia manuală.';
        if(composition){
          Object.assign(m.photoDiagnostic,{personCount:r.personCount,fullBodyVisible:r.fullBodyVisible});
          if(r.personCount !== 1 || (composition === 'solo-full' && r.fullBodyVisible !== true)) m.err += ' Încadrarea individuală cerută nu a fost confirmată.';
        }
      }catch(err){m.photoDiagnostic={...m.photoDiagnostic,version:APP_VER,visualStatus:'reevaluare eșuată',visualError:String(err.message||err),visualAttempts:err.visualAttempts||[]}; m.err='Reevaluare eșuată: '+String(err.message||err);}
      finally{delete m._reevaluating;btn.disabled=false;await saveChat(c,ch);if(chat===ch)renderMsgs();} return;
    }
    if(e.target.closest('[data-review-accept],[data-review-delete]')){ if(!busy && m?.reviewImg && m.errKind==='local'){ const ch=chat,c=cur; const accept=!!e.target.closest('[data-review-accept]'); if(accept && !confirm('Publici manual fotografia? Identitatea nu a fost confirmată automat.')) return; const k=m.reviewImg; if(accept){ m.img=k; m.scene=m.reviewScene; m.manualIdentity=true; if(m.photoDiagnostic)m.photoDiagnostic.status='acceptată manual — identitate neconfirmată'; delete m.err; delete m.errKind; } else await delImg(k).catch(e => jErr(e,'bind')); delete m.reviewImg; delete m.reviewScene; await saveChat(c,ch); if(chat===ch) renderMsgs(); } return; }
    if(e.target.closest('[data-regen]')){ if(!busy){ if(m.eco && chat){ chat.ecoCool = Date.now(); } reply(m); } return; }   // 9.60: ai refăcut un răspuns Haiku → filtrul devine mai prudent aici   // 8.19: o singură variantă nouă; „🎰 +2” doar dacă mai vrei
    if(e.target.closest('[data-more3]')){ if(!busy) reply(m, {three:true, keep:true}); return; }
    { const rb = e.target.closest('[data-rate]'); if(rb){ rateMsg(i, +rb.dataset.rate); return; } }
    if(e.target.closest('[data-say]')){ say(m.text, m); return; }
    if(e.target.closest('[data-tr]')){ translateMsg(m); return; }
    if(e.target.closest('[data-vplay]')){ playVoice(m, e.target.closest('.bub')); return; }
    if(e.target.closest('[data-vtr]')){ const b = e.target.closest('.bub'); const t = b.querySelector('.vtxt'); t.hidden = !t.hidden; e.target.textContent = t.hidden ? 'Transcriere' : 'Ascunde transcrierea'; return; }
    if(e.target.closest('[data-cont]')){ if(!busy) reply(null, {cont:true}); return; }
    if(e.target.closest('[data-retry]')){ if(!busy) retry(i); return; }
    const ia = e.target.closest('[data-ia]');
    if(ia){ m.ia = Math.max(0, Math.min(m.imgAlts.length - 1, m.ia + +ia.dataset.ia)); m.img = m.imgAlts[m.ia]; saveChat(); renderMsgs(); return; }
    if(e.target.closest('[data-rephoto]')){ rephotoMenu(i); return; }
    if(e.target.closest('[data-vretry]')){ if(m.vidJob) recoverChatVideo(cur, chat, m); else vidMake(cur, chat, m, m.vidIdea || ''); return; }   // 17.39
    if(e.target.closest('[data-vedit]')){ editVideoSheet(cur, chat, m); return; }
    if(e.target.closest('[data-pedit]')){ editPhotoSheet(i); return; }   // 9.40
    const a = e.target.closest('[data-alt]');
    if(a){ setAlt(m, (m.alt || 0) + +a.dataset.alt); saveChat(); renderMsgs(); return; }
    const q = e.target.closest('[data-q]');
    if(q){ jumpTo(cur.id, chat.tid || 'main', q.dataset.q); return; }
    if(e.target.closest('.bub, .picbox')){
      if(tapT && tapI === i){ clearTimeout(tapT); tapT = null; reactPicker(i); return; }
      clearTimeout(tapT); tapI = i;
      tapT = setTimeout(() => { tapT = null; if(!e.target.closest('.picbox')) msgSheet(i); }, 280);
    }
  });
  // 9.78: strat simplificat pentru creare; păstrează aceleași câmpuri și salvarea existentă
  $('#edMode').onclick = () => { const adv = !$('#vEdit').classList.contains('ed-advanced'); edModeSet(adv); S.edAdv = adv ? 'on' : 'off'; saveSettings(); };   // 9.79: alegerea rămâne
  $('#edPersonalityPresets').onclick = e => {
    const b = e.target.closest('[data-persona]'); if(!b) return;
    const t = $('#edPersona'); let current = t.value.trim();
    // 9.79: o altă presetare o înlocuiește pe cea de dinainte (nu se adună una peste alta)
    if(ed && ed.preset){ current = current.replace('\n\nStil suplimentar: ' + ed.preset, '').replace(ed.preset, '').trim(); }
    t.value = !current ? b.dataset.persona : current.includes(b.dataset.persona) ? current : current + '\n\nStil suplimentar: ' + b.dataset.persona;
    if(ed) ed.preset = b.dataset.persona;
    $$('#edPersonalityPresets button').forEach(x => x.classList.toggle('on', x === b)); $('#edPresetStatus').textContent = 'Personalitatea a fost adăugată; poți edita textul la pasul „Cine e”.';
  };
  $('#edLookPresets').onclick = e => {
    const b = e.target.closest('[data-look]'); if(!b) return;
    $('#edStil').value = b.dataset.look; crStyleSync();
    // 9.79: stilul se alege doar ca stil (butoanele Foto / Anime / Ilustrație / 3D); descrierea aspectului rămâne a ta
    $$('#edLookPresets button').forEach(x => x.classList.toggle('on', x === b)); $('#edPresetStatus').textContent = 'Stilul a fost selectat; generatorul existent îl va folosi.';
  };
  $('#edQuickFill').onclick = () => {
    const missing = [];
    if(!$('#edPersona').value.trim()) { $('#edPersona').value = 'Este un personaj adult, cu personalitate distinctă, preferințe și limite proprii. Răspunde natural, rămâne consecvent în rol și ține cont de contextul conversației.'; missing.push('personalitate de bază'); }
    if(!$('#edGreet').value.trim()) { $('#edGreet').value = '*zâmbește și te privește cu căldură* Bună! Mă bucur să te văd. Cum îți merge ziua?'; missing.push('prima replică'); }
    if(!$('#edSpeech').value.trim()) { $('#edSpeech').value = 'natural, expresiv și adaptat contextului'; missing.push('stil de vorbire'); }
    $('#edPresetStatus').textContent = missing.length ? 'Am completat: ' + missing.join(', ') + '. Poți schimba fiecare câmp.' : 'Câmpurile esențiale sunt deja completate; nu am schimbat nimic.';
    if(missing.length) toast('✨ Completare rapidă gata');
  };
  // editor
  $('#edSource').onclick = e => {
    const button = e.target.closest('[data-studio]'); if(!button || !ed) return;
    if(button.dataset.studio === 'import'){ fisaOpen(); return; }
    studioSource(button.dataset.studio);
    if(ed.source === 'surprise') surpriseSheet();
    storeStudioDraft();
  };
  $('#vEdit').addEventListener('input', storeStudioDraft);
  $('#vEdit').addEventListener('change', storeStudioDraft);
  $('#edPrepareRefs').onchange = edIdCard;
  $('#edReferenceHistory').onclick = studioReferenceHistory;
  $('#edUploadBody').onclick = () => $('#edBodyFile').click();
  $('#edBodyFile').onchange = async e => {
    const file = e.target.files[0], E = ed; e.target.value = '';
    if(!file || !E) return;
    try{
      const body = await toJpeg(file,2048,.92);
      if(ed !== E) return;
      await edSelectBody(body,'separata',E);
    }catch(error){jErr(error,'bind'); if(ed === E) setEdStatus('Nu pot folosi poza întreagă.', 'err'); }
  };
  $('#edVoiceSample').onclick = studioVoice;
  $('#edUseBody').onclick = async () => {
    const E = ed; if(!E) return;
    const b = await edPhotoBlob().catch(e => (jErr(e,'bind'),null));
    if(ed !== E || !b){ toast('Alege întâi un portret care arată corpul întreg.'); return; }
    await edSelectBody(b,'aceeasi',E);
  };
  $('#edAnalyze').onclick = runDescribe;
  $('#edPhoto').onclick = () => $('#edFile').click();
  $('#edFile').onchange = e => { onPhotoPicked(e.target.files[0]); e.target.value = ''; };
  $('#edRedesc').onclick = runDescribe;
  $('#edCheck').onclick = runVerify;
  $('#edDraft').onclick = runDraft;
  $('#edGen').onclick = () => { if(!$('#edPrompt').value.trim() && $('#edAspect').value.trim()) $('#edPrompt').value = $('#edAspect').value.trim(); edGo(2); edFold('edFoldCreate'); setTimeout(() => $('#edCrea').scrollIntoView({block:'start', behavior:'smooth'}), 60); };   // 9.25: un singur loc pentru poză
  // 9.24–9.25: personajul din descriere (poza întreagă)
  const studioGenerate = n => {
    const frame = CR_FRAMES[ed.cr.frame], model = crModel(n,frame.size);
    const estimate = rwFor(model) ? ' Estimarea pentru variantele de bază este ' + usd4(rwPer() * n) + '. Verificările și corecțiile pot adăuga cost.' : '';
    confirmSheet((n === 1 ? 'Generezi o variantă.' : 'Generezi patru variante.') + estimate, 'Generează', () => crGenerate(n));
  };
  $('#edGen4').onclick = () => studioGenerate(4);
  $('#edGen1').onclick = () => studioGenerate(1);
  $('#edStop').onclick = crStop;
  $('#edEnrich').onclick = crEnrich;
  $('#edQuick').onclick = e => { const b = e.target.closest('[data-q]'); if(!b) return; const t = $('#edPrompt'); t.value = (t.value.trim() ? t.value.trimEnd() + (/[,.]$/.test(t.value.trim()) ? ' ' : ', ') : '') + b.dataset.q; t.focus(); t.setSelectionRange(t.value.length, t.value.length); };
  $('#edFrame').onclick = e => { const b = e.target.closest('[data-v]'); if(!b || !ed || !ed.cr) return; ed.cr.frame = b.dataset.v; crDrawFrame(); };
  $('#edStyle').onclick = e => { const b = e.target.closest('[data-v]'); if(!b) return; $('#edStil').value = b.dataset.v; crStyleSync(); };
  $('#edStil').addEventListener('change', crStyleSync);
  $('#edVars').onclick = e => { const ch = e.target.closest('[data-ch]'); if(ch){ crChoose(+ch.dataset.ch); return; } const im = e.target.closest('[data-cv]'); if(im) crView(+im.dataset.cv); };
  $('#edViewChosen').onclick = () => { if(ed && ed.cr && ed.cr.chosen >= 0) crView(ed.cr.chosen); };
  $('#edMore').onclick = crMore;
  $('#edAdjChips').innerHTML = adjChipsHTML(true);   // 9.86: corpul separat de restul
  $('#edAdjChips').onclick = e => { const b = e.target.closest('[data-adj]'); if(!b) return; const t = $('#edAdjTxt'); t.value = t.value.trim() ? t.value.trim() + ', ' + b.dataset.adj : b.dataset.adj; t.focus(); };
  $('#edAdjGo').onclick = crAdjust;
  $('#edOwnRead').onclick = () => crReadPhoto(false); $('#edOwnAdj').onclick = ownAdjust;   // 9.34

  $('#edFullView').onclick = () => { if(ed && ed.id) viewFull(charById(ed.id)); };
  $('#edPromptEn').addEventListener('input', () => { if(!ed || !ed.cr) return; ed.cr.manual = !!$('#edPromptEn').value.trim(); ed.cr.enFor = crKey(); });   // 9.26: îl poți scrie tu
  $('#edNameGen').onclick = runNames;
  $('#edSurprise').onclick = surpriseSheet;
  $('#edName').addEventListener('input', () => { $('#edTitle').textContent = $('#edName').value.trim() || 'Personaj nou'; $$('#edNames button').forEach(b => b.classList.toggle('on', b.textContent === $('#edName').value.trim())); });
  $('#edSave').onclick = saveEditor;
  $('#edDuo').onchange = () => { $('#edDuoBox').hidden = !$('#edDuo').checked; duoHintSync(); };   // 9.63
  $('#edDuoSplit').onclick = duoSplitDesc; $('#edDuoGo').onclick = () => { $('#edDuo').checked = true; $('#edDuoBox').hidden = false; duoHintSync(); duoSplitDesc(); };
  ['#edPersona', '#edAspect', '#edPrompt'].forEach(q => $(q) && $(q).addEventListener('input', duoHintSync));
  $('#edDel').onclick = () => deleteChar();
  $('#edAcc').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; ed.accent = b.dataset.a; drawLook(); });
  $$('#edBg button').forEach(b => b.onclick = () => { ed.bg = b.dataset.v; drawLook(); });
  $('#sceneBar').onclick = editScene;
  $('#stCostReset').onclick = () => confirmSheet('Resetezi contorul de consum?', 'Resetează', async () => { await DB.del('usage'); renderCost(); });
  // setări: salvare automată la orice schimbare
  for(const [id, k] of Object.entries(FIELDS)) $('#' + id).addEventListener('change', e => { S[k] = e.target.value.trim(); for(const [id2, k2] of Object.entries(FIELDS)) if(k2 === k && id2 !== id) $('#' + id2).value = S[k]; saveSettings(); renderSetSummary(); });
  for(const [id, g] of Object.entries(GROUP_SET)) $$('#' + id + ' button').forEach(b => b.onclick = () => { g.set(b.dataset.v); saveSettings(); syncSegs(); });   // 17.18
  for(const [id, k] of Object.entries(SEGS)) $$('#' + id + ' button').forEach(b => b.onclick = () => {
    let v = k === 'font' ? +b.dataset.v : b.dataset.v;
    S[k] = v; saveSettings(); syncSegs();   // 17.38
  });
  $('#stTest').onclick = () => { for(const [id, k] of Object.entries(FIELDS)) S[k] = $('#' + id).value.trim(); saveSettings(); testAI(); };
  $('#stExport').onclick = () => exportAll(false);
  $('#stVoiceTest').onclick = () => voiceTest().catch(e => { jErr(e,'voiceTest'); toast('Testul nu a pornit: ' + e.message, 5000); });   // 17.35
  $('#inp').addEventListener('input', () => { if(cur && chat) voiceEnsure(cur); });
  $('#stModelBtn').onclick = () => modelSheet(false); $('#stAuxBtn').onclick = () => modelSheet(true);   // 17.32
  $('#stLost').onclick = () => lostPhotosSheet().catch(e => { jErr(e,'lostPhotos'); toast('Căutarea nu a reușit: ' + e.message, 4000); });   // 17.30
  $('#stExportShare').onclick = () => exportAll(true);
  $$('#stBkAuto button').forEach(b => b.onclick = () => bkSetAuto(b.dataset.v).catch(e => { jErr(e,'bkSetAuto'); toast('Nu am putut porni backup-ul automat: ' + e.message, 5000); }));   // 17.34
  $('#stAutoNow').onclick = () => bkFix().catch(e => jErr(e,'bkFix')); $('#stAutoDir').onclick = async () => { if(await bkPickFolder()) bkRun('folder', true); };
  $('#stAutoAgain').onclick = () => bkAgain('dl'); $('#stOutAgain').onclick = () => bkAgain('out'); $('#stSend').onclick = () => bkSend().catch(e => jErr(e,'bkSend'));
  $('#btnHomeMore').onclick = () => sheet([
    ['🧬', 'Pregătește personajele', () => TaifasLot.open()],   // 17.26
    ['🖼️', 'Pozele de profil: care trebuie schimbate', () => setTimeout(() => pfSheet().catch(e => jErr(e,'pfSheet')), 60)],   // 17.48
    ['📣', 'Întreabă-le pe toate', () => bcastSheet()],
    ['◉', 'Noutăți', () => showHomeTab('feed')],
    ['📊', 'Taifas Wrapped', () => openWrapped()]
  ]);
  $('#chCall').onclick = () => callChoice();
  $('#stMePick').onclick = () => $('#fMe').click();
  $('#fMe').onchange = e => { setMePhoto(e.target.files[0]); e.target.value = ''; };
  $('#stMeDel').onclick = async () => { if(S.userPhoto) await delImg(S.userPhoto).catch(e => jErr(e,'bind')); S.userPhoto = ''; S.userPhys = ''; S.userBox = null; saveSettings(); drawMe(); };
  $('#stCardImp').onclick = () => $('#stCardFile').click();
  $('#stCardFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if(f) fisaFile(f); };
  $('#edJson').onclick = () => fisaOpen();
  $('#stRwTest').onclick = rwTest;
  $('#stImport').onclick = bkImportAsk;
  $('#stImpFile').onchange = e => { const f = [...e.target.files]; e.target.value = ''; importFiles(f); };
  $('#stWipe').onclick = () => confirmSheet('Ștergi TOATE personajele, conversațiile și setările?', 'Șterge tot', async () => { await DB.clear(); location.reload(); });
}

/* ───────── pornire ───────── */
// furnizorii sunt Anthropic (text) și Runware (poze, clipuri, voce). Setările vechi (alt furnizor de text,
//       fal.ai, Gemini, ElevenLabs) se mută pe echivalentul rămas, iar cheile lor se șterg din telefon.
function onlyOurProviders(){
  let ch = false;
  const set = (k, v) => { if(S[k] !== v){ S[k] = v; ch = true; } };
  set('prov', 'anthropic');
  // 17.48: fără Cloudflare. „worker” însemna „pozele pornite”; cheile rămân cele din telefon, iar ce ținea de Worker se șterge.
  if(!['none', 'runware'].includes(S.imgProv)) set('imgProv', ['worker'].includes(S.imgProv) ? 'runware' : 'none');
  if(!['ancorat'].includes(S.wkChat)) set('wkChat', 'ancorat');
  for(const k of ['wkBase', 'wkTok', 'wkModel', 'wkRef', 'vault', 'vaultHas', 'rw', 'imgRoute', 'cfFallback', 'cfPlan', 'cfCap', 'neurBy', 'neurWarnFree']) if(k in S){ delete S[k]; ch = true; }
  set('tts', 'tel');
  for(const k of ['oaBase', 'oaKey', 'oaModel', 'gemKey', 'gemModel', 'falKey', 'falModel', 'falSize', 'elModel', 'imgAlt', 'imgCost']) if(k in S){ delete S[k]; ch = true; }
  if(ch) saveSettings();
}
async function init(){
  if(!versionGuard()) return;   // 17.3: HTML/JS din versiuni diferite → o reîncărcare curată
  try{ await DB.open(); }catch(e){jErr(e,'init'); document.body.innerHTML = '<p class="empty">Browserul nu permite stocarea locală (IndexedDB). Ieși din modul privat.</p>'; return; }
  await imetaLoad();   // 9.13: dimensiunile pozelor și miniaturile
  setTimeout(() => { for(const c of chars) for(const k of [c.photo, ...Object.values(c.avs || {})]) thumbsFor(k); }, 4000);   // 9.15: miniaturile pozelor de profil, din timp
  const saved = await DB.get('settings');
  S = {...DEF, ...(saved || {})};
  if(S.smart === 'on') S.smart = 'echilibrat';   // 9.60: modelul inteligent devine amestecul reglabil
  if(saved) S.sv = saved.sv || 0;                     // setări vechi fără versiune: rulăm migrările
  if(saved && (S.sv || 0) < 25){ if(S.spont === 'off') S.spont = 'rar'; S.sv = 25; saveSettings(); }
  // 8.12: pozele din chat prioritizează fidelitatea identității, nu modelul eco.
  if((S.sv || 0) < 35){ if(!S.wkChat) S.wkChat = 'ancorat'; S.sv = 35; saveSettings(); }
  // 8.21: fața din poza de profil, pornită implicit acolo unde există cheia fal.ai
  if((S.sv || 0) < 37){ S.faceFix = 'on'; delete S.swap; delete S.swapModel; delete S.swapCost; S.sv = 37; saveSettings(); }
  // 8.25: potrivirea corpului oprită (strica hainele și fața); 3 variante pe poză
  if((S.sv || 0) < 38){ S.bodyFix = 'off'; S.bestOf = '3'; S.sv = 38; saveSettings(); }
  // 9.1: pe 9B implicit o singură variantă (fiecare în plus costă o poză 9B întreagă)
  if((S.sv || 0) < 39){ if(!S.bestOf9) S.bestOf9 = '1'; if(!S.autoModel) S.autoModel = 'chat'; S.sv = 39; saveSettings(); }
  // 9.39: activează potrivirea corporală condiționată; rulează doar când verificarea detectează o diferență.
  if((S.sv || 0) < 42){ S.bodyFix = 'on'; S.sv = 42; saveSettings(); }
  // 9.42: pozele din chat trec pe motorul „ca în creator” (o dată; motorul vechi se poate alege din Setări → Poze)
  if((S.sv || 0) < 43){ S.photoEngine = 'creator'; S.sv = 43; saveSettings(); }
  if((S.sv || 0) < 44){ if(S.cacheTtl === 'auto') S.cacheTtl = '1h'; S.sv = 44; saveSettings(); }
  setTimeout(() => { siteCheck().catch(e => jErr(e,'init')); }, 9000);   // 17.24.2
  setTimeout(() => { if(S.imgProv === 'runware' && arcOn()) arcLoad().then(() => { if(typeof syncSegs === 'function') syncSegs(); }).catch(e => jErr(e,'init')); }, 6000);   // 14.0: ArcFace, din timp
  // 9.70: pe Android, ascultarea pornită cât vorbește ea (întreruperi vocale, „îhî”) îi tăia vocea (focus audio / căști Bluetooth în mod apel); o dată, le oprim
  if((S.sv || 0) < 45){ if(IS_ANDROID){ S.callBarge = 'off'; } S.sv = 45; saveSettings(); }
  // 9.84: setările de creare și poze rămân doar cele care dau fidelitatea maximă (celelalte nu mai apar în Setări)
  if((S.sv || 0) < 46){ Object.assign(S, FIDEL_FIX); S.sv = 46; saveSettings(); }
  if((S.sv || 0) < 47){ S.sv = 47; saveSettings(); }   // 9.51: cache-ul de 5 min a dus la rescrieri complete după pauze de 5-60 min (mai scump decât economia)
  if(fixSettings()) saveSettings();   // 17.18
  if((S.sv || 0) < 49){ if(S.vid === 'on') S.vid = 'cerere'; S.sv = 49; saveSettings(); }   // 17.42: video-uri doar la cerere; „și când vrea ea” se poate reporni din Setări
  if(mdlMigrate()) saveSettings();   // 17.32
  onlyOurProviders();   // 9.19: la fiecare pornire (și după o restaurare dintr-un backup vechi)
  const rev0 = await DB.get(CHARS_REV) || '', rows0 = await DB.get('chars') || [];   // 17.33: întâi semnul
  chars = rows0.filter(c => c && c.id && c.name);
  charsKnown(rows0.length === chars.length ? rows0 : structuredClone(chars), rev0); if(rows0.length !== chars.length) charsRev = null; else chars = structuredClone(chars);
  for(const c of chars) if(c.referenceSetup === c.photo && sheetOn(c)) kitEnsure(c,{gen:true,toast:true});
  { let dch = false; for(const c of chars) if(duoFix(c)) dch = true; if(dch) saveChars(); }   // 14.3: al doilea personaj din duo devine personaj complet
  groups = (await DB.get('groups') || []).filter(g => g && g.id && Array.isArray(g.members));   // 9.44
  { let ch9 = false; for(const c of chars) if(!c.physUser && !c.physEn && (c.appZones || c.appEn) && crApplyPhys(c)) ch9 = true; if(ch9) saveChars(); }   // 9.30: personajele create în 9.24–9.29
  setTimeout(async () => { let ch2 = false; for(const c of chars) if(c.physAuto && c.physRoV !== 2 && crRoThin(c.physUser) && (c.appPrompt || c.appEn) && await crPhysRo(c)) ch2 = true; if(ch2) saveChars(); }, 4000);   // 9.32: româna subțire („corp: …”) se completează o dată
  if((S.sv || 0) < 34){
    if(['480x640', '576x768'].includes(S.wkSize)) S.wkSize = '768x1024';
    if((S.sv || 0) >= 30){ S.sv = 34; saveSettings(); }
  }
  if((S.sv || 0) < 30){ chars.forEach(c => { if(!c.bg || c.bg === 'poza') c.bg = 'clar'; }); await saveChars(); S.sv = 34; saveSettings(); }
  await loadFeed();
  await fixHaikuUsage();
  syncSegs();
  bind();
  const go = new URLSearchParams(location.search).get('go'), justUpd = /[?&]upd=/.test(location.search);   // 8.6: scurtăturile de pe iconiță
  history.replaceState({root:1}, '', location.pathname); history.pushState(null, '');
  renderHome();
  { const lot = () => { if(window.TaifasLot) TaifasLot.boot(); };   // 17.26: pregătirea întreruptă apare pe Acasă, în pauză
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lot, {once:true}); else lot(); }   // 17.49: la o pornire rapidă, pregatire.js încă nu era încărcat și coada nu mai apărea
  setTimeout(vidJobsResume, 6000);   // 17.39: clipurile întrerupte
  setTimeout(photoJobsResume, 3000);   // 17.30: pozele întrerupte de închiderea aplicației
  bkBoot();   // 17.34
  setTimeout(dmqKick, 2500);   // 17.11: mesajele private promise înainte să închizi aplicația ajung acum
  if(S.lock && S.lock !== 'off') showLock();   // întâi blocarea: scurtătura se deschide abia după deblocare
  if(!aiReady() && !chars.length) show('vWelcome', false);
  else if(!aiReady()) obOpen('chat', 'Personajele și conversațiile sunt aici. Mai trebuie cheile, care nu intră în backup.' + (APK ? ' Dacă le-ai copiat din Chrome, apasă „Lipește”.' : ''));
  else if(!aiReady()) openSettings();
  else if(go) whenUnlocked(() => runShortcut(go));
  // 8.4: ecranul modern revine; logo-ul stă exact unde îl lasă ecranul Android (centru, ~22% din lățime), deci trecerea nu se vede
  requestAnimationFrame(() => requestAnimationFrame(() => { const sp = $('#splash'); if(!sp) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 220); }));   // 11.7: imediat ce Acasă e gata (înainte: 1,3 s fix)
  navigator.storage?.persist?.().catch(e => jErr(e,'init'));
  if(APK){ APK.laGo = g => whenUnlocked(() => runShortcut(g)); const g = APK.goInAsteptare(); if(g) APK.laGo(g); if(S.pushOn) pushResched(); apkStart().catch(e => jErr(e,'init')); }   // 17.23: atingerea unei notificări; după o restaurare, orele se pun din nou în telefon
  setTimeout(() => prewDeliver().catch(e => jErr(e,'init')), 900); setTimeout(() => pushInit().catch(e => jErr(e,'init')), 8000);   // 17.48
  setTimeout(runDueSched, 1500);
  setInterval(runDueSched, 30e3);
  setTimeout(jrnSweep, 6000); setInterval(jrnSweep, 30 * 60e3);
  document.addEventListener('visibilitychange', () => { if(!document.hidden){ setTimeout(runDueSched, 800); setTimeout(jrnSweep, 4000); } });
  if('serviceWorker' in navigator && location.protocol === 'https:'){
    navigator.serviceWorker.register('sw.js?v=' + APP_VER).catch(e => jErr(e,'init'));   // 17.3: worker legat de versiune
    navigator.serviceWorker.addEventListener('message', e => { if(e.data && e.data.go) whenUnlocked(() => runShortcut(e.data.go)); });
  }
  setInterval(tickClocks, 30e3);
  setTimeout(laterPoll, 25e3); setInterval(() => { if(!document.hidden) laterPoll(); }, 3 * 60e3);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(laterPoll, 6e3); });
  setTimeout(proSweep, 10e3); setInterval(() => { if(!document.hidden) proSweep(); }, 20 * 60e3);
  setTimeout(fxSweep, 35e3); setInterval(() => { if(!document.hidden) fxSweep(); }, 20 * 60e3);   // 17.19
  setTimeout(socLifeSweep, 45e3); setInterval(() => { if(!document.hidden) socLifeSweep(); }, 60 * 60e3);   // 9.97
  setTimeout(plotSweep, 50e3); setInterval(() => { if(!document.hidden) plotSweep(); }, 3 * 36e5);   // 9.98 (10)
  // 9.47: grupurile trăiesc și când nu le deschizi
  setTimeout(gLifeSweep, 15e3); setInterval(gLifeSweep, 30 * 60e3);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(gLifeSweep, 5000); });
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(proSweep, 5e3); });
  setTimeout(lifeSweep, 15e3); setTimeout(() => storySweep(false), 30e3);
  setInterval(() => { if(!document.hidden){ lifeSweep(); storySweep(false); } }, 45 * 60e3);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(() => storySweep(false), 20e3); });
  $('#stUpd').onclick = () => checkUpdate(true);
  if($('#stSocMap')) $('#stSocMap').onclick = () => socMapSheet();   // 9.98 (12)
  setTimeout(() => checkUpdate(false), 8000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(() => checkUpdate(false), 3000); });
  try{ const t = sessionStorage.getItem('taifasRst'); if(t){ sessionStorage.removeItem('taifasRst'); setTimeout(() => toast('⚠️ ' + t, 8000), 2000); } }catch(e){jErr(e,'init');}
  if(justUpd) setTimeout(() => toast('Actualizat la ' + APP_VER + ' ✓'), 1500);
}
init();
