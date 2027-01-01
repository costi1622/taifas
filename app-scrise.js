/* Taifas 17.48 — mesaje scrise din timp.
   Înainte: când suna ora, mesajul nu exista încă; se scria abia după ce deschideai aplicația, iar notificarea spunea doar „Ți-a scris un mesaj”.
   Acum: după ce închizi aplicația (sau stai un minut în altă parte), personajele care urmează să-ți scrie își scriu mesajul pentru ora lor.
   La oră: dacă aplicația e deschisă, apare în conversație; dacă nu, îl găsești deja acolo, cu ora lui, iar notificarea arată primele cuvinte.
   Dacă între timp i-ai scris tu, mesajul pregătit se aruncă: nu mai e adevărat.
   Totul stă în telefon. Notificarea: aplicația Android nativă o pune la minut; în aplicația instalată din Chrome, telefonul decide când verifică
   (Periodic Background Sync), deci poate veni cu întârziere. */
const PREW_MAX = 3, PREW_AHEAD = 26 * 36e5, PREW_HIDE = 60e3;
let prewL = null, prewBusy = false, prewT = 0;
const prewLoad = async () => prewL || (prewL = (await DB.get('prew')) || []);
const prewSave = () => DB.set('prew', prewL).catch(e => jErr(e, 'prewSave'));
const prewKey = ch => { const L = (ch.msgs || []).filter(m => !m.err && !m.pending); return L.length ? L[L.length - 1].id : ''; };
const prewClip = t => { const s = plain(String(t || '')).replace(/\s+/g, ' ').trim(); return s.length > 140 ? s.slice(0, 137).replace(/\s+\S*$/, '') + '…' : s; };
// dacă la ora aceea doarme, îi scrie când se trezește
function prewWake(c, at){ for(let i = 0; i < 24; i++){ const lf = lifeNow(c, at); if(!lf || lf.b !== 2) return at; at += 30 * 60e3; } return at; }
/* Cine urmează să scrie: întâi promisiunile, apoi „îți scrie primul”. */
async function prewDue(now = Date.now()){
  const out = [], seen = new Set();
  for(const c of chars) for(const x of c.sched || []) if(x.at > now + 2 * 60e3 && x.at < now + PREW_AHEAD && !x.via && !x.poza && !vbSuna(x)) out.push({id:'s:' + x.id, c, tid:x.tid || 'main', at:x.at, note:x.note || '', sched:x.id, x});
  for(const o of out) seen.add(o.c.id);
  if(S.pro === 'on') for(const c of chars.filter(c => !c.archived && c.lastAt && now - c.lastAt < 21 * 864e5 && !seen.has(c.id)).sort((a, b) => b.lastAt - a.lastAt).slice(0, 8)){
    const tid = c.thread || 'main', ch = cur === c && chat && (chat.tid || 'main') === tid ? chat : await DB.get(chatKey(c.id, tid)), st = ch && proState(ch); if(!st) continue;
    const at = prewWake(c, Math.max(st.due, now + 5 * 60e3)); if(at < now + PREW_AHEAD) out.push({id:'p:' + c.id, c, tid, at, st});
  }
  return out.sort((a, b) => (a.sched ? 0 : 1) - (b.sched ? 0 : 1) || a.at - b.at).slice(0, PREW_MAX);
}
async function prewWrite(o){
  const {c} = o, ch = cur === c && chat && (chat.tid || 'main') === o.tid ? chat : await loadChat(c, o.tid), key = prewKey(ch); if(!key) return null;
  const u = S.userName.trim() || 'utilizatorul', d = new Date(o.at), lf = lifeNow(c, o.at), when = `${fmtD({weekday:'long', day:'numeric', month:'long'}, d)}, ora ${fmtD({hour:'2-digit', minute:'2-digit'}, d)}`;
  const why = o.sched ? vbRegie(c, o.x, ch, {before:true}).replace(/\.$/, '') : proNote(c, o.st).replace(/^\([^:]*: au trecut [^.]*\. Acum e [^.]*\. /, '').replace(/\)$/, '');
  const ctx = contextUpTo(ch.msgs.length, ch).slice(-16).map(x => ({role:x.role, text:x.text})), n = [firNote(c, ch, ch.msgs.length, {pro:true}), await lgPriv(c, ch).catch(e => (jErr(e,'lgPriv'), '')), motifPrivNote(c, ch)].filter(Boolean).join('\n');
  ctx.push({role:'user', text:`(Notă de regie, nu o menționa: mesajul pleacă ${when}. ${lf ? `După programul tău, atunci ești: ${lf.w}. ` : ''}${why}. Scrie un singur mesaj scurt, ca pe telefon, din momentul acela, fără poze și fără etichete.)${n ? '\n' + n : ''}\n${gandAsk({pro:true})}`});
  const out = firCut(tagFix(await stream(systemFor(c, ch), ctx, {max:500, cid:c.id, tag:'fundal'})), true).t, text = faraLiniute(stripMood(stripReact(out)).replace(AI_VOICE, '').replace(/\[[^\]\n]*\]/g, '')).trim();
  return text.length > 1 ? {id:o.id, cid:c.id, tid:o.tid, at:o.at, key, text, name:c.name, body:prewClip(text), sched:o.sched || '', made:Date.now()} : null;
}
/* Pregătirea: doar cu notificările sau „îți scrie primul” pornite, fără să repete ce e deja pregătit pe aceeași conversație. */
async function prewPrepare(){
  if(prewBusy || busy || call || !bgReady() || DB.restoreTask) return 0; prewBusy = true; let n = 0;
  try{
    await prewLoad(); const due = await prewDue();
    for(const o of due){
      if(busy || !bgReady()) break;
      const old = prewL.find(x => x.id === o.id), ch = await DB.get(chatKey(o.c.id, o.tid)); if(!ch) continue;
      if(old && old.key === prewKey(ch) && Math.abs(old.at - o.at) < 40 * 60e3) continue;
      const w = await prewWrite(o).catch(e => (jErr(e, 'prewPrepare'), null)); if(!w) continue;
      prewL = prewL.filter(x => x.id !== o.id).concat(w); await prewSave(); n++; pushAt(w.id, w.at, w.name, w.body, 'c:' + w.cid);
    }
  } finally { prewBusy = false; }
  return n;
}
/* La ora lui, mesajul intră în conversație, fără altă cerere. */
async function prewDeliver(now = Date.now()){
  await prewLoad(); if(!prewL.length || busy || prewBusy) return 0; let n = 0, ch0 = false;
  for(const w of [...prewL]){
    const c = charById(w.cid), sc = w.sched && c && (c.sched || []).find(x => x.id === w.sched);
    if(!c || w.sched && !sc){ prewL = prewL.filter(x => x !== w); ch0 = true; pushCancel(w.id); continue; }   // personaj șters sau promisiune anulată
    if(w.at > now) continue;
    prewL = prewL.filter(x => x !== w); ch0 = true;
    const open = cur === c && chat && (chat.tid || 'main') === w.tid, ch = open ? chat : await loadChat(c, w.tid);
    if(prewKey(ch) !== w.key || now - w.at > 3 * 864e5) continue;   // ați mai vorbit între timp: nu mai e valabil (promisiunea o scrie drumul obișnuit)
    if(sc){ c.sched = c.sched.filter(x => x !== sc); const e = (ch.vb || []).find(y => y.id === sc.vb); if(e){ e.s = 'ținut'; e.done = now; } }
    ch.msgs.push({id:uid(), role:'ai', text:w.text, alts:[w.text], alt:0, ts:w.at, pro:true, ...(sc ? {sched:true} : {})});
    if(!(open && !$('#vChat').hidden)) c.unread = (c.unread || 0) + 1;
    await saveChat(c, ch); if(open) renderMsgs(true); n++;
  }
  if(ch0) await prewSave(); if(n && !$('#vHome').hidden) renderHome();
  return n;
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(prewT);
  if(document.hidden) prewT = setTimeout(() => { if(document.hidden) prewPrepare().catch(e => jErr(e, 'prewPrepare')); }, window.__prewMs ?? (APK ? 8e3 : PREW_HIDE));   // în aplicația Android, mai repede (vezi lucruSpate)
  else prewDeliver().catch(e => jErr(e, 'prewDeliver'));
});

/* ── notificările ── */
const APK = window.TAIFAS_APK || null;   // aplicația Android nativă: notificările se programează direct în telefon, la minut
const pushOk = () => 'serviceWorker' in navigator && 'Notification' in window;
const pushReg = () => navigator.serviceWorker.ready;
async function pushPeriodic(){   // → 'da' | 'nu' (browserul sau telefonul nu permite verificarea din fundal)
  try{ const r = await pushReg(); if(!r.periodicSync) return 'nu'; const p = await navigator.permissions.query({name:'periodic-background-sync'}); if(p.state !== 'granted') return 'nu'; await r.periodicSync.register('taifas-mesaje', {minInterval:60 * 60e3}); return 'da'; }
  catch(e){ jErr(e, 'pushPeriodic'); return 'nu'; }
}
async function pushEnable(){
  if(APK){ if(!await APK.notifCere()) throw new Error('Notificările nu sunt permise. Permite-le din setările telefonului pentru Taifas.'); }
  else {
    if(!pushOk()) throw new Error('Telefonul nu permite notificări pentru Taifas. Deschide Taifas din aplicația instalată.');
    if(await Notification.requestPermission() !== 'granted') throw new Error('Notificările nu sunt permise. Permite-le din setările telefonului pentru Taifas.');
    await pushPeriodic();
  }
  S.pushOn = true; saveSettings(); pushResched();
}
async function pushStop(){
  S.pushOn = false; saveSettings(); if(APK){ APK.notifScoateTot(); return; }
  try{ const r = await pushReg(); if(r.periodicSync) await r.periodicSync.unregister('taifas-mesaje'); }catch(e){ jErr(e, 'pushStop'); }
}
function pushResched(){
  if(!APK) return;
  for(const c of chars) for(const x of c.sched || []) if(x.at > Date.now()) pushAt('s:' + x.id, x.at, c.name, '💬 Ți-a scris un mesaj', 'c:' + c.id);
  prewLoad().then(L => L.forEach(w => { if(w.at > Date.now()) pushAt(w.id, w.at, w.name, w.body, 'c:' + w.cid); })).catch(e => jErr(e, 'pushResched'));
}
function pushAt(id, at, title, body, go){
  if(!APK || !S.pushOn) return; const ascuns = S.lock && S.lock !== 'off';   // cu blocarea pornită, conținutul nu apare pe ecranul blocat
  APK.notifPune(id, at, title, ascuns ? '💬 Ți-a scris un mesaj' : body, go); if(/^c:/.test(go)) apkPoza(charById(go.slice(2))).catch(e => jErr(e, 'pushAt')); }   // în Chrome, service worker-ul citește singur mesajele pregătite
function pushCancel(id){ if(APK) APK.notifScoate(id); }
function pushPro(c, ch){   // urmează treptele (8h/24h/72h); după ultima nu mai sună degeaba
  if(!APK || S.pro !== 'on' || !c) return; const st = ch ? proState(ch) : {due:Date.now() + PRO_H * 36e5};
  if(st) pushAt('p:' + c.id, Math.max(st.due, Date.now()) + 60e3, c.name, '💬 Ți-a scris', 'c:' + c.id); else pushCancel('p:' + c.id);
}
async function pushInit(){   // la pornire: abonamentul vechi, prin Cloudflare, se închide o dată
  if(APK || !pushOk()) return; const r = await pushReg(); const sub = r.pushManager && await r.pushManager.getSubscription(); if(sub) await sub.unsubscribe();
  await caches.delete('taifas-cfg'); if(S.pushOn && Notification.permission === 'granted') await pushPeriodic();
}
async function drawPush(){
  const box = $('#stPushBox'); if(!box) return; const on = S.pushOn && (APK ? APK.notifPermis() : pushOk() && Notification.permission === 'granted'), per = on && !APK ? await pushPeriodic() : '';
  box.innerHTML = `<p class="hint" style="margin-top:0">Când un personaj ți-a promis că îți scrie sau n-ați mai vorbit de ${PRO_H} ore, își scrie mesajul din timp, după ce închizi aplicația. Notificarea arată primele cuvinte, iar mesajul te așteaptă în conversație.</p>
    <div class="btns">${on ? '<button class="btn sm" id="stPushTest">🔔 Trimite o notificare de test</button><button class="btn sm dan" id="stPushOff">Oprește</button>' : '<button class="btn pri" id="stPushOn">🔔 Pornește notificările</button>'}</div><div class="status" id="stPushRes"></div>
    ${APK ? '<p class="hint">Sună la ora mesajului, chiar cu aplicația închisă.</p>' : `<p class="hint">${on && per === 'nu' ? '⚠️ Telefonul nu lasă aplicația să verifice din fundal, deci notificările apar doar cât Taifas mai e deschis în spate. Mesajele te așteaptă oricum în conversație. Ajută să deschizi Taifas din iconița instalată, nu din Chrome.' : 'Ora notificării o alege telefonul: poate veni și cu câteva ore mai târziu, mai ales dacă deschizi rar aplicația. Mesajul are ora lui adevărată.'}</p>`}`;
  const say = (c, t) => { const r = $('#stPushRes'); r.className = 'status ' + c; r.textContent = t; }, b = (id, f) => { const x = $('#' + id); if(x) x.onclick = f; };
  b('stPushOn', async () => { try{ await pushEnable(); await drawPush(); say('ok', '✓ Pornite.'); }catch(e){ say('err', '✗ ' + e.message); } });
  b('stPushTest', async () => { try{ if(APK) APK.notifAcum('Taifas', '🔔 Notificările merg'); else await (await pushReg()).showNotification('Taifas', {body:'🔔 Notificările merg', icon:'icon-512-maskable.png', badge:'icon-192.png', tag:'test'}); say('ok', '✓ Trimisă. Ar trebui să apară sus, în bara telefonului.'); }catch(e){ say('err', '✗ ' + e.message); } });
  b('stPushOff', async () => { await pushStop(); drawPush(); });
}
