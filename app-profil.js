// Taifas — consumul, profilul, duo, blocarea și notificările (parte din aplicație; se încarcă după app-mesaje.js)
/* ═════════ 📊 13.9 statistica: fidelitate + cost real, pe personaj ═════════
   Poze: jurnalul de fidelitate (ultimele 80 de poze cu ea, fără cele de test); fața = același procent ca peste tot, corpul la fel.
   Video-uri: verificarea pe cadre (13.8), din toate conversațiile ei. Apeluri: clipurile verificate din seturile păstrate (13.8).
   Costul real: poza din chat (media măsurată pe Runware), video-ul (costul păstrat pe fiecare), setul de apel (suma clipurilor). */
async function statOf(c){
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const F0 = (c.fid || []).filter(e => e.k !== 'etalon' && !e.rej), Fa = F0.filter(e => e.j === 'a'), F = Fa.length >= 3 ? Fa : F0, fp = F.filter(e => e.fd != null).map(e => idPct(e.fd)), bp = F.filter(e => e.bd != null).map(e => bodyPct(e.bd));
  const last = fp.slice(-10), prev = fp.slice(-20, -10);
  const ph = {j:F === Fa && Fa.length > 0, n:F.length, face:avg(fp), min:fp.length ? Math.min(...fp) : null, body:avg(bp), trend:last.length >= 5 && prev.length >= 5 ? avg(last) - avg(prev) : null};
  const V = [];
  try{ for(const t of threadsOf(c)){ const ch = await DB.get(chatKey(c.id, t.id)).catch(e => (jErr(e,'statOf'),null)); if(!ch || !Array.isArray(ch.msgs)) continue; for(const m of ch.msgs) if(m && m.vid && !m.err) V.push(m); } }catch(e){jErr(e,'statOf');}
  const vk = V.filter(m => m.vidChk && m.vidChk.face != null);
  const vd = {n:V.length, face:avg(vk.map(m => m.vidChk.face)), body:avg(vk.filter(m => m.vidChk.body != null).map(m => m.vidChk.body)), redo:V.filter(m => m.vidChk && m.vidChk.redo).length,
    warn:vk.filter(m => m.vidChk.ok === false).length, fid:V.filter(m => m.vidChk && m.vidChk.fid).length, cost:avg(V.filter(m => m.vidCost > 0).map(m => m.vidCost))};
  const sets = Object.values(c.callClips || {}), cl = sets.flatMap(x => Object.values(x.v || {}).filter(r => r && !r.reuse));
  const ck = cl.filter(r => r.chk && r.chk.face != null), full = sets.filter(x => Object.values(x.v || {}).filter(r => r && r.cost > 0).length >= 4);
  const ca = {sets:sets.length, n:cl.length, chk:ck.length, face:avg(ck.map(r => r.chk.face)), bad:cl.filter(r => r.bad).length, redo:cl.filter(r => r.redo).length,
    setCost:avg(full.map(x => Object.values(x.v || {}).reduce((a, r) => a + (r && r.cost > 0 && !r.reuse ? r.cost : 0), 0)))};
  return {ph, vd, ca};
}
async function statDraw(){
  const el = $('#stStat'); if(!el) return;
  const pc = v => v == null ? '—' : Math.round(v) + '%', P = S.rwPhoto;
  const rows = [];
  for(const c of chars){ if(c.stil && c.stil !== 'photo') continue; const st = await statOf(c); if(!st.ph.n && !st.vd.n && !st.ca.n) continue; rows.push([c, st]); }
  const all = rows.map(r => r[1]), vc = all.filter(x => x.vd.cost != null), sc = all.filter(x => x.ca.setCost != null);
  const head = `💵 Cost real: poza din chat ${P && P.n ? usd4(P.avg) + ` (media pe ${P.n})` : '—'} · video ${vc.length ? usd4(vc.reduce((a, x) => a + x.vd.cost, 0) / vc.length) : '—'} · set de apel ${sc.length ? usd(sc.reduce((a, x) => a + x.ca.setCost, 0) / sc.length) : '— (doar seturile din 13.9)'}`;
  el.innerHTML = `<h3 class="sh" style="margin-top:14px">📊 Statistică: fidelitate și cost real</h3><p class="hint">${head}</p>` + (rows.length ? rows.map(([c, s]) => `<div class="statc">
    <b>${esc(c.name)}</b>
    ${s.ph.n ? `<small>📷 Poze (${s.ph.n}${s.ph.j ? ', ArcFace' : ''}): 👤 ${pc(s.ph.face)} medie · cea mai slabă ${pc(s.ph.min)}${s.ph.body != null ? ' · 🧍 ' + pc(s.ph.body) : ''}${s.ph.trend != null ? ` · ultimele 10: ${s.ph.trend >= 0 ? '+' : '−'}${Math.abs(Math.round(s.ph.trend))} puncte` : ''}</small>` : ''}
    ${s.vd.n ? `<small>🎬 Video (${s.vd.n}${s.vd.fid ? ', ' + s.vd.fid + ' pe 1:1' : ''}): 👤 ${pc(s.vd.face)}${s.vd.body != null ? ' · 🧍 ' + pc(s.vd.body) : ''} · ${s.vd.redo} ${s.vd.redo === 1 ? 'refăcut' : 'refăcute'} · ${s.vd.warn} cu ⚠️${s.vd.cost != null ? ' · ' + usd4(s.vd.cost) + ' / video' : ''}</small>` : ''}
    ${s.ca.n ? `<small>📞 Apeluri (${s.ca.sets} ${s.ca.sets === 1 ? 'loc' : 'locuri'}, ${s.ca.n} clipuri): ${s.ca.chk ? `👤 ${pc(s.ca.face)} pe ${s.ca.chk} verificate · ${s.ca.redo} ${s.ca.redo === 1 ? 'refăcut' : 'refăcute'} · ${s.ca.bad} ${s.ca.bad === 1 ? 'nefolosit' : 'nefolosite'}` : 'clipuri de dinainte de 13.8, neverificate'}${s.ca.setCost != null ? ' · ' + usd(s.ca.setCost) + ' / loc' : ''}</small>` : ''}
  </div>`).join('') : '<p class="hint">Încă nu sunt poze, video-uri sau clipuri de apel măsurate.</p>');
}
async function costMini(){ const M = ((await DB.get('usage') || {}).months || {})[new Date().toISOString().slice(0, 7)] || {txt:0, img:0}; const el = $('#stCostMini'); if(el) el.textContent = 'Luna aceasta: ' + usd(M.txt + M.img + (M.voc || 0)); }
async function renderCost(){
  statDraw().catch(e => jErr(e,'renderCost'));   // 13.9
  const u = await DB.get('usage') || {months:{}, chars:{}};
  const mo = new Date().toISOString().slice(0, 7);
  const n0 = new Date(), d = new Date(Date.UTC(n0.getUTCFullYear(), n0.getUTCMonth() - 1, 1));
  const M = u.months[mo] || {txt:0, img:0, n:0}, P = u.months[d.toISOString().slice(0, 7)];
  const top = Object.entries(u.chars).map(([id, v]) => [charById(id), v]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const tot = X => X.txt + X.img + (X.voc || 0);
  if($('#stCostMini')) $('#stCostMini').textContent = 'Luna aceasta: ' + usd(tot(M));
  const totIn = (M.inp || 0) + (M.cw || 0) + (M.cr || 0), pc = totIn ? Math.round((M.cr || 0) / totIn * 100) : 0;
  $('#stCost').innerHTML = `<b>${usd(tot(M))}</b>luna aceasta · text ${usd(M.txt)} · poze ${usd(M.img)} (${M.n})${M.voc ? ` · voce ${usd(M.voc)} (${M.vn})` : ''}
    ${totIn ? `<div class="row2"><span>Context citit din cache</span><span>${pc}%</span></div><div class="row2"><span>Economisit prin cache</span><span style="color:var(--ok)">${usd(M.saved || 0)}</span></div><div class="row2"><span>Cost mediu pe mesaj</span><span>${usd(M.txt / Math.max(1, M.mcalls || M.calls || 1))}</span></div>` : ''}
    ${M.eco ? `<div class="row2"><span>⚡ Răspunsuri pe Haiku (amestec)</span><span>${M.eco} · ${Math.min(100, Math.round(M.eco / Math.max(1, (((M.tk || {}).chat || {}).n || 0) + (((M.tk || {}).grup || {}).n || 0)) * 100))}% · ${usd(M.ecoUsd || 0)}</span></div>` : ''}
    ${usageHTML(u, M)}
    ${(() => { const by = Object.entries(M.by || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); if(!by.length) return '';
      { const rest = tot(M) - by.reduce((a, x) => a + x[1], 0); if(rest > .05) by.push(['_rest', rest]); }   // 9.49: ce s-a cheltuit înainte de împărțirea pe categorii
      const mx = Math.max(...by.map(x => x[1]));
      const L = {chat:['💬', 'Conversații'], apel:['📞', 'Apeluri'], poze:['📷', 'Poze în chat'], stories:['📸', 'Stories'], statusuri:['📱', 'Statusuri'], voce:['🎙️', 'Voce'], fundal:['⚙️', 'Fundal (memorie, relație, planuri)'], jurnal:['📔', 'Jurnal'], profil:['🖼️', 'Portrete (verificări AI; și tot ce era aici înainte de 13.9)'], fisa:['🪪', 'Fișa de identitate'], avatar:['🎭', 'Avatar viu'], stickere:['😺', 'Stickere'], creare:['✏️', 'Creare și editare personaj'], look:['👗', 'Schimbare de look'], pozeai:['🧠', 'Poze: plan și verificare (AI)'], grup:['👥', 'Grupuri'], _rest:['•', 'Neîmpărțit (versiuni vechi, înainte de categorii)'], oameni:['👤', 'Oamenii din viața lor'], retus:['🪄', 'Retușuri']};
      const tk = M.tk || {}, kf = n => n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1).replace('.', ',') + 'k' : String(Math.round(n));
      const cp = k => { const T = tk[k]; if(!T || !T.n) return ''; const all = T.inp + T.cw + T.cr;
        const rw = k === 'chat' && M.rw ? Object.entries(M.rw).sort((a, b) => b[1] - a[1]) : [];
        const RW = {pauza:'pauză (cache-ul expirase)', fereastra:'fereastra s-a mutat', rezumat:'rezumat nou', prompt:'s-a refăcut fișa personajului', altele:'fără cauză clară', 'altele:poza':'o poză de-a ta mai veche a ieșit din vedere', 'altele:reactie':'reacție pusă pe un mesaj vechi', 'altele:mesaj':'un mesaj vechi s-a schimbat (editat, altă variantă)'};
        const rwd = k === 'chat' && (M.rwd || []).length ? `<br>Fără cauză clară (ultimele): ${M.rwd.slice(-4).map(d => (d.min != null ? d.min + ' min de la cache' : 'fără cache știut') + (d.ttl ? ' (' + d.ttl + ')' : '') + (d.eco ? ', ' + d.eco + ' pe Haiku înainte' : '')).join(' · ')}` : '';   // 9.80
        const rwl = rw.length ? `<br>Rescrieri complete ale istoricului: ${rw.map(([w, n]) => n + ' × ' + (RW[w] || w)).join(' · ')}${rwd}` : '';
        const UCL = {nou:'mesajul tău + notele', singur:'mesaje trimise de ea singură, fără cache', singurC:'mesaje trimise de ea singură, puse în cache', haiku:'răspunsuri pe Haiku'};
        const ucs = Object.entries(T.uc || {}).filter(x => x[1].n).sort((a, b) => b[1].inp - a[1].inp), ucAll = ucs.reduce((a, x) => a + x[1].inp, 0);
        const ucl = ucs.length && ucAll ? `<br>Intrare fără cache (din 9.95): ${ucs.map(([w, U]) => `${Math.round(U.inp / ucAll * 100)}% ${UCL[w] || w} (${U.n} apeluri, ~${kf(U.inp / U.n)} fiecare)`).join(' · ')}` : '';   // 9.95
        return `<div style="font-size:12px;color:var(--tx3);margin:-4px 0 8px 26px">${T.n} apeluri (din 9.0)${all ? ` · cache ${Math.round(T.cr / all * 100)}% · ~${kf(all / T.n)} intrare (${kf(T.cw / T.n)} scris în cache) · ~${kf(T.out / T.n)} ieșire pe apel` : ''}${rwl}${ucl}</div>`; };
      return `<div class="cbreak"><div class="cbh">Unde se duc banii luna asta</div>${by.map(([k, v]) => `<div class="cbr"><span>${(L[k] || ['•', k])[0]} ${esc((L[k] || ['', k])[1])}</span><div class="cbb"><i style="width:${Math.max(3, v / mx * 100)}%"></i></div><b>${usd(v)}</b></div>${cp(k)}`).join('')}</div>`; })()}
    ${P ? `<div class="row2"><span>Luna trecută</span><span>${usd(tot(P))}</span></div>` : ''}
    ${top.map(([c, v]) => `<div class="row2"><span>${esc(c.name)}</span><span>${usd(v)}</span></div>`).join('')}`;
}

/* poze: ＋ (cere de la personaj, galerie, cameră), salvare și partajare */
function openConversationPresets(){
  const root = openSheet($('#intimacyQuick').innerHTML);
  const dialog = root.querySelector('.sheet');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Apropiere, fotografii și scenă');
  root.querySelector('[data-close]').focus({preventScroll:true});
  root.addEventListener('click', e => {
    const button = e.target.closest('[data-intimacy]');
    if(!button) return;
    const input = $('#inp');
    input.value += (input.value.trim() ? '\n\n' : '') + button.dataset.intimacy;
    closeSheet();
    autoSize();
    updateComposer();
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end,end);
  });
}
function plusMenu(openPresets){
  if(busy && live && live.ch === chat){ toast('Așteaptă răspunsul.'); return; }
  const o = [];
  if(openPresets) o.push(['💬', 'Apropiere, fotografii și scenă', openPresets], ['◈', 'Editează scena', editScene]);
  if(S.imgProv !== 'none' && duoOn(cur)){ for(const k of [0, 1]) o.push(['📷', `Cere o poză de la ${duoNm(cur, k)}`, () => askPhoto(false, null, null, {who:k})]); o.push(['👯', `O poză cu ${duoNm(cur, 0)} și ${duoNm(cur, 1)} împreună`, () => askPhoto(false, null, null, {who:0, duoBoth:true})]); }   // 14.3
  else if(S.imgProv !== 'none') o.push(['📷', `Cere o poză de la ${cur.name}`, () => askPhoto()]);
  if(vidReady() && canRequestPhoto(cur) && !duoOn(cur)) o.push(['🎬', `Cere un video de la ${cur.name}`, vidSheet]);   // 13.5; 13.8: scenariile
  if(S.imgProv !== 'none' && cur.photo && !duoOn(cur)) o.push(['👫', S.userPhoto ? `Fă o poză împreună cu ${cur.name}` : 'Poză împreună (pune-ți întâi poza în Setări)', () => S.userPhoto ? askPhoto(false, null, null, {together:true}) : (openSettings(), openSetPanel('me'))]);
  o.push(['😺', 'Trimite un sticker', stickerSheet]);   // 12.3: și stickerele tale, oriunde
  o.push(['🎁', `Trimite-i un cadou lui ${cur.name}`, giftSheet]);
  o.push(['🖼️', 'Trimite o poză din galerie', () => $('#fGal').click()]);
  o.push(['📸', 'Fă o poză cu camera', () => $('#fCam').click()]);
  if(S.imgProv === 'none') o.push(['⚙️', 'Pornește pozele de la personaje (Setări)', openSettings]);
  sheet(o);
}
let pendingPic = null;
async function pickedImage(file){
  if(!file) return;
  let b;
  try{ b = await toJpeg(file, 1600, .88); }catch(e){jErr(e,'pickedImage'); toast('Nu pot citi poza.'); return; }
  pendingPic = b;
  const u = URL.createObjectURL(b);
  openSheet(`<h4>Trimite poza către ${esc(cur.name)}</h4><div class="pad">
    <img class="prev" src="${u}" alt="">
    <textarea id="shTxt" rows="2" placeholder="Scrie ceva (opțional)">${esc($('#inp').value.trim())}</textarea>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="shOk">Trimite</button></div></div>`);
  $('#shOk').onclick = async () => {
    if(busy){ toast('Așteaptă să termine răspunsul, apoi apasă din nou Trimite.'); return; }
    const cap = $('#shTxt').value.trim(); closeSheet();
    const k = await saveImg(pendingPic); pendingPic = null;
    $('#inp').value = ''; autoSize(); updateComposer();
    const um = {id:uid(), role:'user', text:cap, img:k, ts:Date.now()};
    if(replyTo){ um.reply = replyTo; clearReply(); }
    chat.msgs.push(um);
    await saveChat(); renderMsgs(true);
    reply();
  };
}
function picName(k, b){
  const ext = /png/.test(b.type) ? 'png' : /webp/.test(b.type) ? 'webp' : 'jpg';
  const who = (cur && cur.name || 'Taifas').replace(/[^\p{L}\p{N}]+/gu, '-');
  const d = new Date(), z = n => String(n).padStart(2, '0');
  return `Taifas-${who}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.${ext}`;
}
async function saveImage(k){
  const b = await DB.get(k); if(!b){ toast('Poza nu mai există.'); return; }
  download(b, picName(k, b));
  toast('Poza se salvează în Descărcări.');
}
function canShareFiles(){
  try{ return !!(navigator.canShare && navigator.canShare({files:[new File([new Blob(['x'], {type:'image/png'})], 'x.png', {type:'image/png'})]})); }catch(e){jErr(e,'canShareFiles'); return false; }
}
async function shareImage(k){
  const b = await DB.get(k); if(!b) return;
  const f = new File([b], picName(k, b), {type:b.type || 'image/jpeg'});
  try{ await navigator.share({files:[f]}); }catch(e){ if(e.name !== 'AbortError') saveImage(k); }
}

/* dictare vocală (recunoașterea vorbirii din browser, română) */
const SpeechRec0 = window.SpeechRecognition || window.webkitSpeechRecognition || null;
// 9.70: fiecare recunoaștere ține minte când a pornit / s-a oprit; pe Android vocea nu pornește cât microfonul e încă deschis
const REC = {on:0, endAt:0};
const SpeechRec = SpeechRec0 && class extends SpeechRec0 {
  start(){ super.start(); this._on = true; REC.on++; const fin = () => { if(this._on){ this._on = false; REC.on = Math.max(0, REC.on - 1); REC.endAt = performance.now(); } }; if(typeof this.addEventListener === 'function'){ this.addEventListener('end', fin); this.addEventListener('error', fin); } else setTimeout(fin, 15000); }
};
const MIC_SVG = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
let rec = null;
function toggleMic(){
  if(rec){ rec.stop(); return; }
  if(!SpeechRec){ toast('Browserul nu suportă dictarea.'); return; }
  try{ ttsCancel(); }catch(e){jErr(e,'toggleMic');}
  const r = new SpeechRec();
  r.lang = 'ro-RO'; r.interimResults = true; r.continuous = true;
  const base = $('#inp').value.trim();
  r.onresult = e => {
    let t = '';
    for(let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
    t = t.trim();
    if(t) t = t[0].toUpperCase() + t.slice(1);
    $('#inp').value = (base ? base + ' ' : '') + t; autoSize();
  };
  r.onerror = e => {
    if(e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Permite accesul la microfon pentru Taifas.', 3500);
    else if(e.error !== 'no-speech' && e.error !== 'aborted') toast('Dictarea s-a oprit: ' + e.error);
  };
  r.onend = () => { rec = null; $('#btnMic').classList.remove('rec'); $('#btnMic').innerHTML = MIC_SVG; updateComposer(); };
  rec = r;
  $('#btnMic').classList.add('rec'); $('#btnMic').innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>';
  try{ r.start(); }catch(e){jErr(e,'toggleMic'); r.onend(); toast('Nu pot porni microfonul.'); }
}

/* căutare în conversații */
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function snippet(text, q){
  const t = String(text).replace(/\s+/g, ' '), n = norm(t), k = n.indexOf(q);
  if(k < 0) return esc(t.slice(0, 160));
  const a = Math.max(0, k - 60), b = Math.min(t.length, k + q.length + 90);
  return (a ? '…' : '') + esc(t.slice(a, k)) + '<mark>' + esc(t.slice(k, k + q.length)) + '</mark>' + esc(t.slice(k + q.length, b)) + (b < t.length ? '…' : '');
}
async function searchAll(q, onlyId){
  const out = [];
  for(const c of chars){
    if(onlyId && c.id !== onlyId) continue;
    for(const t of threadsOf(c)){
      const ch = (live && live.c === c && (live.ch.tid || 'main') === t.id) ? live.ch : await DB.get(chatKey(c.id, t.id));
      if(!ch) continue;
      for(const m of ch.msgs) if(m.text && norm(m.text).includes(q)) out.push({c, t, m});
    }
  }
  return out.sort((a, b) => (b.m.ts || 0) - (a.m.ts || 0)).slice(0, 80);
}
function openSearch(onlyId){
  const who = onlyId ? charById(onlyId) : null;
  openSheet(`<h4>🔎 Caută ${who ? 'în conversațiile cu ' + esc(who.name) : 'în toate conversațiile'}</h4>
    <div class="srch"><input id="srIn" placeholder="cuvânt sau frază" autocomplete="off" enterkeyhint="search"></div>
    ${who ? '<div class="pad" style="margin:-2px 0 8px"><button class="btn sm" id="srAll">Caută peste tot</button></div>' : ''}
    <div id="srRes"><p>Scrie cel puțin 2 litere.</p></div>`);
  const inp = $('#srIn'); setTimeout(() => inp.focus(), 50);
  if(who) $('#srAll').onclick = () => { const v = inp.value; closeSheet(); openSearch(); $('#srIn').value = v; $('#srIn').dispatchEvent(new Event('input')); };
  let tm = null, seq = 0;
  inp.addEventListener('input', () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const q = norm(inp.value.trim()), my = ++seq, box = $('#srRes');
      if(!box) return;
      if(q.length < 2){ box.innerHTML = '<p>Scrie cel puțin 2 litere.</p>'; return; }
      box.innerHTML = '<p><span class="spin"></span></p>';
      const res = await searchAll(q, onlyId);
      if(my !== seq || !$('#srRes')) return;
      if(!res.length){ box.innerHTML = '<p>Nimic găsit.</p>'; return; }
      const u = S.userName.trim() || 'Tu';
      box.innerHTML = `<p style="margin-bottom:4px">${res.length}${res.length === 80 ? '+' : ''} rezultate</p>` + res.map((r, k) => `<button class="res" data-r="${k}">
        <div class="h">${avatarHTML(r.c)}<b>${esc(r.c.name)}</b>${threadsOf(r.c).length > 1 ? ' · ' + esc(r.t.title) : ''} · ${when(r.m.ts)}</div>
        <div class="t">${r.m.role === 'user' ? '<b>' + esc(u) + ':</b> ' : ''}${snippet(r.m.text, q)}</div></button>`).join('');
      hydrate(box);
      box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = res[+b.dataset.r]; closeSheet(); jumpTo(r.c.id, r.t.id, r.m.id); });
    }, 220);
  });
}
async function jumpTo(cid, tid, mid){
  const same = cur && cur.id === cid && chat && (chat.tid || 'main') === tid && !$('#vChat').hidden;
  if(!same) await openChat(cid, $('#vChat').hidden, tid);
  const i = chat.msgs.findIndex(m => m.id === mid); if(i < 0) return;
  if(msgFor === chat && i < msgStart){ msgStart = Math.max(0, i - 10); renderMsgs(false, true); }
  const el = $(`#msgs .mw[data-i="${i}"]`); if(!el) return;
  el.scrollIntoView({block:'center'});
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}

/* profilul personajului */
let profId = null;
/* 8.5: profilul pe file (Despre / Poze / Memorie) + etichete sub nume */
let profTab = 'profil';
function pfChips(c){
  const online = c.lastAt && Date.now() - c.lastAt < 10 * 60e3, lf = lifeNow(c), mood = c.moodNow && Date.now() - c.moodNow.ts < 12 * 36e5 ? c.moodNow.t : '';
  const ch = [online ? '<span class="on">● online</span>' : '', c.rel ? `<span>💞 ${esc(relOf(c).name)}</span>` : '', lf && lf.w ? `<span>${LIFE_E[lf.b]} ${esc(lf.w)}</span>` : '', mood ? `<span>${esc(mood)}</span>` : ''].filter(Boolean).join('');
  return ch ? `<div class="hchips pfchips">${ch}</div>` : '';
}
function profileSectionTab(section){
  if(section.dataset.profilePanel) return section.dataset.profilePanel;
  if(section.id === 'pfMixSec' || section.querySelector('#pfPics,#pfAv,#pfStk,#pfVName') || section.classList.contains('pfDuo')) return 'studio';
  if(section.querySelector('#pfPrefs,#pfMem,#pfJrn,#pfFacts,#pfRulesL')) return 'memorie';
  return 'profil';
}
function pfTabsInit(){
  const body = $('#pfBody'), tabs = $('#pfTabs');
  const sections = [...body.querySelectorAll(':scope > .pfSec')];
  const fold = (title, tab, selectors) => {
    const nodes = sections.filter(section => section.matches(selectors) || section.querySelector(selectors));
    if(!nodes.length) return;
    const group = document.createElement('details'), summary = document.createElement('summary');
    group.className = 'profileFold';
    group.dataset.profilePanel = tab;
    summary.textContent = title;
    group.append(summary);
    nodes[0].before(group);
    group.append(...nodes);
  };
  fold('Viață, locuri și legături', 'profil', '#pfCity,#pfLife,#pfAgenda,#pfSoc');
  fold('Detalii și reglaje', 'studio', '#pfPics');
  fold('Stări și stickere', 'studio', '#pfAv,#pfStk');
  fold('Setări avansate', 'studio', '#pfMixSec');
  fold('Fapte și preferințe', 'memorie', '#pfFacts,#pfPrefs');
  fold('Jurnal și amintiri', 'memorie', '#pfJrn,#pfMem');
  const panels = [...body.querySelectorAll(':scope > .pfSec,:scope > [data-profile-panel]')];
  for(const section of panels) section.dataset.profilePanel = profileSectionTab(section);
  const select = tab => {
    profTab = tab;
    tabs.querySelectorAll('[data-pt]').forEach(button => {
      const active = button.dataset.pt === tab;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    });
    panels.forEach(section => section.hidden = section.dataset.profilePanel !== tab);
  };
  tabs.onclick = e => {
    const button = e.target.closest('[data-pt]');
    if(!button || button.dataset.pt === profTab) return;
    select(button.dataset.pt);
    $('#pfScroll').scrollTop = 0;
  };
  if(!tabs.querySelector('[data-pt="' + profTab + '"]')) profTab = 'profil';
  select(profTab);
}
function profileReferenceStatus(c){
  return {
    face:!c.photo ? 'Lipsește portretul' : c.faceEmb?.k?.split('|')[1] === c.photo && c.faceEmb.d?.length ? 'Amprentă disponibilă' : 'Portret ales',
    body:!c.photoFull ? 'Lipsește reperul întreg' : !bodyTextOk(c) ? 'Reper ales · descriere indisponibilă' :
      c.bodyFull.source === 'local' ? 'Proporții măsurate local' : 'Descris din poza întreagă'
  };
}
function drawProfileReferenceStatus(c){
  if(profId !== c.id) return;
  const state = profileReferenceStatus(c);
  const face = $('#pfStudioFaceStatus'), body = $('#pfStudioBodyStatus');
  if(face) face.textContent = state.face;
  if(body) body.textContent = state.body;
}
/* 14.3: 👯 editorul de duo. Două feluri: personaje noi (câte o filă pentru fiecare: poza de profil, nume, pe scurt, personalitate,
   aspect, cum vorbește) sau două personaje de-ale tale (pozele, fișele și identitatea lor se refolosesc; chaturile lor rămân neatinse).
   Plus „Ele două”: relația, dinamica, cum se poartă cu tine, salutul. */
const DUO_DYN = ['una timidă, una îndrăzneață', 'se tachinează mereu', 'complice, își termină frazele', 'rivale prietenoase', 'una calmă, una haotică'];
function duoSheet(c){
  const ed0 = !!c, linked = c && duoLinked(c);
  const D = {mode:linked ? 'ex' : 'nou', tab:0, pick:[c && c.duo.aRef || null, c && c.duo.bRef || null], blob:[null, null], pics:[c && !linked ? c.photo || '' : '', c && !linked ? c.duo.b.photo || '' : '']};
  const P = k => { const x = c && !linked ? duoChar(c, k) || {} : {}; return {name:c && !linked ? duoNm(c, k) : '', tag:(k ? x.tag : c && c.duo.a && c.duo.a.tag) || '', persona:x.persona || '', aspect:x.aspect || '', speech:x.speech || ''}; };
  const F = [P(0), P(1)], d = c ? c.duo : {};
  const pickable = [...chars].filter(x => !duoOn(x) && x.id !== (c && c.id)).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  const tab = k => `<div class="dupanel" data-dp="${k}"${k ? ' hidden' : ''}>
      <div class="duphoto" data-dph="${k}">${D.pics[k] ? `<img data-k="${esc(D.pics[k])}" alt="">` : `<span>📷<b>Pune poza de profil</b><small>a personajului ${k + 1}</small></span>`}</div>
      <div class="btns"><button type="button" class="btn sm" data-dpup="${k}">📷 ${D.pics[k] ? 'Altă poză' : 'Urcă poza'}</button><button type="button" class="btn sm" data-dpread="${k}">🔎 Descrie din poză</button></div>
      <label>Nume</label><input data-df="name" data-k="${k}" maxlength="40" value="${esc(F[k].name)}" placeholder="${k ? 'ex. Maria' : 'ex. Ana'}">
      <label>Pe scurt</label><input data-df="tag" data-k="${k}" maxlength="120" value="${esc(F[k].tag)}" placeholder="o frază despre ea">
      <label>Personalitate și poveste</label><textarea data-df="persona" data-k="${k}" rows="5" placeholder="Cine e, ce-i place, cum se poartă">${esc(F[k].persona)}</textarea>
      <label>Cum arată</label><textarea data-df="aspect" data-k="${k}" rows="4" placeholder="Se completează din poză (🔎) sau scrii tu">${esc(F[k].aspect)}</textarea>
      <label>Cum vorbește</label><input data-df="speech" data-k="${k}" maxlength="200" value="${esc(F[k].speech)}" placeholder="ex. caldă, multe emoji / seacă, ironică">
    </div>`;
  const picker = k => `<div class="dulbl">Personajul ${k + 1}</div><div class="gpick dupick" data-dpk="${k}">${pickable.map(x => `<button type="button" class="gpk${D.pick[k] === x.id ? ' on' : ''}" data-dpc="${x.id}">${avatarHTML(x)}<span>${esc(x.name)}</span></button>`).join('') || '<p class="hint">N-ai încă personaje.</p>'}</div>`;
  openSheet(`<h4>👯 ${ed0 ? 'Duo-ul' : 'Duo nou'}</h4><div class="pad duosheet">
    <div class="seg" id="duMode"${ed0 ? ' hidden' : ''}><button type="button" data-v="nou" class="${D.mode === 'nou' ? 'on' : ''}">✨ Personaje noi</button><button type="button" data-v="ex" class="${D.mode === 'ex' ? 'on' : ''}">📂 Din personajele mele</button></div>
    <div id="duNew"${D.mode === 'nou' ? '' : ' hidden'}>
      <div class="dumaster"><div class="dulbl">📝 Prompt general</div><textarea id="duIdea" rows="6" placeholder="Descrie-le pe amândouă și ce e între ele: cine sunt, ce vârstă au, cum arată, cum vorbesc, ce relație au, cum se poartă cu tine. Din el se completează automat toate câmpurile (și salutul).">${esc(d.master || '')}</textarea>
        <div class="btns"><button type="button" class="btn pri sm" id="duIdeaGo">✨ Completează tot din prompt</button></div><small class="hint">Aspectul se ia din poze (dacă le-ai pus), restul din prompt. Câmpurile de mai jos le poți corecta; la salvare, dacă ai schimbat promptul, se completează singure.</small></div>
      <div class="dutabs" id="duTabs"><button type="button" data-t="0" class="on" style="--dc:${DUO_COL[0]}">${esc(F[0].name || 'Personajul 1')}</button><button type="button" data-t="1" style="--dc:${DUO_COL[1]}">${esc(F[1].name || 'Personajul 2')}</button></div>
      ${tab(0)}${tab(1)}
      <p class="hint">Vrei portretul generat cu AI? Creează-l întâi ca personaj (＋ Personaj nou), apoi alege-l la „Din personajele mele”.</p>
    </div>
    <div id="duEx"${D.mode === 'ex' ? '' : ' hidden'}>${picker(0)}${picker(1)}<p class="hint">Pozele, fișele, identitatea și vocile lor se refolosesc; chaturile lor separate rămân neatinse. Le schimbi din profilul fiecăreia.</p></div>
    <div class="dusec"><div class="dulbl">👯 Ele două</div>
      <label>Ce relație au între ele</label><input id="duRel" maxlength="160" value="${esc(d.rel || '')}" placeholder="ex. surori, colege de apartament, cele mai bune prietene">
      <label>Dinamica lor</label><div class="chipset" id="duDynC">${DUO_DYN.map(x => `<button type="button" data-dd="${esc(x)}">${esc(x)}</button>`).join('')}</div><input id="duDyn" maxlength="160" value="${esc(d.dyn || '')}" placeholder="sau scrie tu">
      <label>Cum se poartă cu tine</label><input id="duToU" maxlength="160" value="${esc(d.toU || '')}" placeholder="ex. amândouă flirtează, una mai pe față">
      <div class="lblrow"><label>Salutul (primul mesaj)</label><button type="button" class="btn sm" id="duGreetGo">✨ Scrie-l</button></div><textarea id="duGreet" rows="3" placeholder="Ana: Bună! …&#10;Maria: …">${esc(c && c.greet || '')}</textarea>
    </div>
    <div class="btns"><button type="button" class="btn pri" id="duSave">${ed0 ? 'Salvează' : '👯 Creează duo-ul'}</button></div></div>`);
  const sh = $('.sheet'); hydrate(sh);
  const val = (k, f) => (sh.querySelector(`[data-df="${f}"][data-k="${k}"]`) || {}).value || '';
  const setV = (k, f, v) => { const el = sh.querySelector(`[data-df="${f}"][data-k="${k}"]`); if(el) el.value = v; };
  const names = () => D.mode === 'ex' ? D.pick.map(id => (duoRef(id) || {}).name || '') : [val(0, 'name').trim(), val(1, 'name').trim()];
  const drawTabs = () => { const n = names(); $$('#duTabs [data-t]').forEach(b => { b.textContent = n[+b.dataset.t] || 'Personajul ' + (+b.dataset.t + 1); b.classList.toggle('on', +b.dataset.t === D.tab); }); $$('.sheet [data-dp]').forEach(p => p.hidden = +p.dataset.dp !== D.tab); };
  $('#duMode').onclick = e => { const b = e.target.closest('[data-v]'); if(!b) return; D.mode = b.dataset.v; $$('#duMode button').forEach(x => x.classList.toggle('on', x === b)); $('#duNew').hidden = D.mode !== 'nou'; $('#duEx').hidden = D.mode !== 'ex'; };
  $('#duTabs').onclick = e => { const b = e.target.closest('[data-t]'); if(!b) return; D.tab = +b.dataset.t; drawTabs(); };
  sh.querySelectorAll('[data-df="name"]').forEach(x => x.oninput = drawTabs);
  sh.querySelectorAll('[data-dpk]').forEach(box => box.onclick = e => { const b = e.target.closest('[data-dpc]'); if(!b) return; const k = +box.dataset.dpk, id = b.dataset.dpc;
    if(D.pick[1 - k] === id){ toast('Alege două personaje diferite.'); return; } D.pick[k] = D.pick[k] === id ? null : id; box.querySelectorAll('[data-dpc]').forEach(x => x.classList.toggle('on', x.dataset.dpc === D.pick[k])); });
  $('#duDynC').onclick = e => { const b = e.target.closest('[data-dd]'); if(b) $('#duDyn').value = b.dataset.dd; };
  // poza fiecăreia
  const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true; sh.appendChild(file); let fk = 0;
  const showPic = (k, blob) => { const box = sh.querySelector(`[data-dph="${k}"]`); box.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="">`; sh.querySelector(`[data-dpup="${k}"]`).textContent = '📷 Altă poză'; };
  sh.querySelectorAll('[data-dpup],[data-dph]').forEach(b => b.onclick = () => { fk = +(b.dataset.dpup ?? b.dataset.dph); file.click(); });
  file.onchange = async () => { const f = file.files && file.files[0]; file.value = ''; if(!f) return;
    try{ D.blob[fk] = await toJpeg(f, 1024, .9); showPic(fk, D.blob[fk]); if(!val(fk, 'aspect').trim() && aiReady()) readPic(fk); }catch(e){ toast('N-am putut citi poza: ' + (e.message || e)); } };
  const readPic = async k => {
    const blob = D.blob[k] || (D.pics[k] ? await DB.get(D.pics[k]).catch(e => (jErr(e,'readPic'),null)) : null); if(!blob){ toast('Pune întâi poza.'); return; }
    if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
    const b = sh.querySelector(`[data-dpread="${k}"]`); b.disabled = true; b.innerHTML = '<span class="spin"></span> Se uită…';
    try{ const r = await describePhoto(blob); if(r.aspect) setV(k, 'aspect', r.aspect); D.look = D.look || []; D.look[k] = r.look; if(r.names && r.names[0] && !val(k, 'name').trim()) setV(k, 'name', r.names[0]); drawTabs(); }
    catch(e){ toast('N-a mers: ' + (e.message || e)); } finally { b.disabled = false; b.textContent = '🔎 Descrie din poză'; }
  };
  sh.querySelectorAll('[data-dpread]').forEach(b => b.onclick = () => readPic(+b.dataset.dpread));
  // 14.4: promptul general → toate câmpurile (aspectul din poze, dacă există)
  const masterFill = async (quiet) => {
    const src = $('#duIdea').value.trim(); if(src.length < 12){ if(!quiet) toast('Scrie promptul în câteva cuvinte.'); return false; }
    if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(src)){ toast('Personajele trebuie să fie adulte.'); return false; }
    if(!aiReady()){ toast('Adaugă cheia în Setări.'); return false; }
    const b = $('#duIdeaGo'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Completez…';
    try{
      const ex = D.mode === 'ex', cl = v => faraLiniute(String(v || '')).trim();
      const ph = ex ? [null, null] : await Promise.all([0, 1].map(async k => { const bl = D.blob[k] || (D.pics[k] ? await DB.get(D.pics[k]).catch(e => (jErr(e,'masterFill'),null)) : null); if(!bl) return null; try{ const r = await describePhoto(bl); D.look = D.look || []; D.look[k] = r.look; return r.aspect || null; }catch(e){jErr(e,'masterFill'); return null; } }));
      const who = k => ex ? duoRef(D.pick[k]) : null;
      if(ex && (!who(0) || !who(1))) throw new Error('alege întâi amândouă personajele');
      const u = S.userName.trim() || 'utilizatorul';
      const j = await crAskJSON('Transformi un prompt general în fișele a două personaje de poveste, distincte. Răspunzi DOAR cu JSON valid, în română corectă, cu diacritice.',
`Promptul general al utilizatorului (${u}):
${src}
${ex ? `Personajele sunt deja făcute: ${who(0).name} (${String(who(0).persona || '').slice(0, 500)}) și ${who(1).name} (${String(who(1).persona || '').slice(0, 500)}). Scrie doar ce ține de ele două.` : `Scrie DOUĂ personaje adulte (21+), fiecare cu: "name", "tag" (o frază scurtă), "persona" (cine e, ce-i place, cum se poartă, relația cu ${u}, 3-6 propoziții), "aspect" (cum arată, 2-4 propoziții), "speech" (cum vorbește, scurt).${ph[0] || ph[1] ? ' Aspectul din poze (nu-l contrazice în persona): ' + [0, 1].map(k => ph[k] ? `personajul ${k + 1}: ${ph[k]}` : '').filter(Boolean).join('; ') + '.' : ''}`}
Plus "rel" (relația dintre ele, o propoziție), "dyn" (dinamica lor, scurt), "toU" (cum se poartă cu ${u}, scurt), "greet" (primul lor mesaj către ${u}: 2-4 replici scurte, fiecare pe rândul ei, începând cu numele și două puncte). Fără liniuțe de dialog.
JSON: {${ex ? '' : '"a":{"name":"","tag":"","persona":"","aspect":"","speech":""},"b":{"name":"","tag":"","persona":"","aspect":"","speech":""},'}"rel":"","dyn":"","toU":"","greet":""}`, 2200);
      if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(JSON.stringify(j))) throw new Error('personajele trebuie să fie adulte');
      if(!ex) [j.a || {}, j.b || {}].forEach((x, k) => { for(const f of ['name', 'tag', 'persona', 'aspect', 'speech']){ const v = f === 'aspect' && ph[k] ? ph[k] : cl(x[f]); if(v) setV(k, f, v.slice(0, f === 'name' ? 40 : f === 'tag' ? 120 : 2000)); } });
      if(cl(j.rel)) $('#duRel').value = cl(j.rel).slice(0, 160);
      if(cl(j.dyn)) $('#duDyn').value = cl(j.dyn).slice(0, 160);
      if(cl(j.toU)) $('#duToU').value = cl(j.toU).slice(0, 160);
      if(cl(j.greet)) $('#duGreet').value = cl(j.greet).slice(0, 1200);
      D.filled = src; drawTabs(); if(!quiet) toast('👯 Gata: toate câmpurile sunt completate din prompt'); return true;
    }catch(e){ toast('N-a mers: ' + (e.message || e), 4000); return false; } finally { b.disabled = false; b.textContent = '✨ Completează tot din prompt'; }
  };
  D.filled = (d.master || '').trim();
  $('#duIdeaGo').onclick = () => masterFill(false);
  const ideaOld = async () => {
    const src = $('#duIdea').value.trim(); if(src.length < 12){ toast('Scrie ideea în câteva cuvinte.'); return; }
    if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(src)){ toast('Personajele trebuie să fie adulte.'); return; }
    if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
    const b = $('#duIdeaGo'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Le scriu…';
    try{
      const j = await crAskJSON('Desparți o descriere în două personaje de poveste, distincte. Răspunzi DOAR cu JSON valid, în română.',
`Ideea utilizatorului (două personaje):\n${src}\nScrie DOUĂ personaje adulte (21+), fiecare cu: "name", "tag" (o frază scurtă), "persona" (cine e, ce-i place, cum se poartă, relația cu utilizatorul, 3-6 propoziții), "aspect" (cum arată, 2-4 propoziții), "speech" (cum vorbește, scurt). Plus "rel" (relația dintre ele, o propoziție), "dyn" (dinamica lor, scurt), "toU" (cum se poartă cu utilizatorul, scurt). Fără liniuțe de dialog.
JSON: {"a":{"name":"","tag":"","persona":"","aspect":"","speech":""},"b":{"name":"","tag":"","persona":"","aspect":"","speech":""},"rel":"","dyn":"","toU":""}`, 1600);
      const cl = v => faraLiniute(String(v || '')).trim();
      if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(JSON.stringify(j))) throw new Error('personajele trebuie să fie adulte');
      [j.a || {}, j.b || {}].forEach((x, k) => { for(const f of ['name', 'tag', 'persona', 'aspect', 'speech']) if(cl(x[f]) && !val(k, f).trim()) setV(k, f, cl(x[f]).slice(0, f === 'name' ? 40 : f === 'tag' ? 120 : 2000)); });
      if(cl(j.rel) && !$('#duRel').value.trim()) $('#duRel').value = cl(j.rel).slice(0, 160);
      if(cl(j.dyn) && !$('#duDyn').value.trim()) $('#duDyn').value = cl(j.dyn).slice(0, 160);
      if(cl(j.toU) && !$('#duToU').value.trim()) $('#duToU').value = cl(j.toU).slice(0, 160);
      drawTabs(); toast('👯 Gata: verifică și corectează ce vrei');
    }catch(e){ toast('N-a mers: ' + (e.message || e), 4000); } finally { b.disabled = false; b.textContent = '✨ Scrie fișele'; }
  };
  $('#duGreetGo').onclick = async () => {
    const n = names(); if(!n[0] || !n[1]){ toast('Pune întâi numele amândurora.'); return; }
    if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
    const b = $('#duGreetGo'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try{
      const u = S.userName.trim() || 'utilizatorul', who = k => D.mode === 'ex' ? duoRef(D.pick[k]) || {} : {persona:val(k, 'persona'), speech:val(k, 'speech')};
      const out = await stream('Scrii replici de personaje. Română corectă, cu diacritice, fără liniuțe de dialog.', [{role:'user', text:
`Două personaje îi scriu primul mesaj lui ${u}, în același chat.\n${n[0]}: ${String(who(0).persona || '').slice(0, 600)} Vorbește: ${who(0).speech || '-'}\n${n[1]}: ${String(who(1).persona || '').slice(0, 600)} Vorbește: ${who(1).speech || '-'}\nRelația lor: ${$('#duRel').value || '-'}. Dinamica: ${$('#duDyn').value || '-'}.\nScrie salutul: 2-4 replici scurte, fiecare pe rândul ei, începând cu numele și două puncte („${n[0]}: …”, „${n[1]}: …”). Doar replicile.`}], {max:300, aux:true, tag:'creare'});
      $('#duGreet').value = faraLiniute(out.trim()).slice(0, 1200);
    }catch(e){ toast('N-a mers: ' + (e.message || e)); } finally { b.disabled = false; b.textContent = '✨ Scrie-l'; }
  };
  $('#duSave').onclick = async () => {
    { const ms = $('#duIdea').value.trim(); if(ms.length >= 12 && ms !== D.filled && aiReady()){ if(!(await masterFill(true))) return; } }   // 14.4: promptul schimbat → câmpurile din el
    const n = names(); if(!n[0] || !n[1]){ toast(D.mode === 'ex' ? 'Alege amândouă personajele.' : 'Pune numele amândurora.'); return; }
    if(pnorm(n[0]) === pnorm(n[1])){ toast('Cele două personaje au nevoie de nume diferite.'); return; }
    const all = D.mode === 'nou' ? [0, 1].map(k => ['persona', 'aspect', 'tag'].map(f => val(k, f)).join(' ')).join(' ') : '';
    if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(all + ' ' + $('#duRel').value + ' ' + $('#duGreet').value)){ toast('Personajele trebuie să fie adulte.'); return; }
    const btn = $('#duSave'); btn.disabled = true;
    try{
      let x = c; const isNew = !x;
      if(isNew){ x = {id:uid(), created:Date.now(), stil:'photo', bg:'clar'}; }
      const rel = $('#duRel').value.trim(), dyn = $('#duDyn').value.trim(), toU = $('#duToU').value.trim(), greet = $('#duGreet').value.trim();
      if(D.mode === 'ex'){
        x.duo = {...(x.duo || {}), on:true, aRef:D.pick[0], bRef:D.pick[1], a:{name:n[0]}, b:{...((x.duo && x.duo.b) || {}), name:n[1]}, rel, dyn, toU};
        x.name = n[0] + ' & ' + n[1]; x.photo = x.photo || ''; x.tag = x.tag || rel;
      } else {
        const b0 = (x.duo && x.duo.b && !x.duo.bRef) ? x.duo.b : {id:x.id + '-b', created:Date.now(), stil:'photo', duoOf:x.id};
        if(D.blob[0]){ const old = x.photo; x.photo = await saveImg(D.blob[0]); if(old && old !== x.photo) await delPhotoIfUnused(x, old).catch(e => jErr(e,'duoSheet')); }
        if(D.blob[1]){ const old = b0.photo; b0.photo = await saveImg(D.blob[1]); if(old) await delImg(old).catch(e => jErr(e,'duoSheet')); }
        Object.assign(x, {aspect:val(0, 'aspect').trim(), persona:val(0, 'persona').trim(), speech:val(0, 'speech').trim(), tag:rel || val(0, 'tag').trim()});
        if(D.look && D.look[0]) x.look = D.look[0];
        Object.assign(b0, {name:n[1], aspect:val(1, 'aspect').trim(), persona:val(1, 'persona').trim(), speech:val(1, 'speech').trim(), tag:val(1, 'tag').trim()});
        if(D.look && D.look[1]) b0.look = D.look[1];
        x.duo = {on:true, a:{name:n[0], tag:val(0, 'tag').trim()}, b:b0, rel, dyn, toU}; x.name = n[0] + ' & ' + n[1];
      }
      x.greet = greet; x.duo.master = $('#duIdea').value.trim() || undefined;   // 14.4
      if(isNew) chars.push(x);
      duoFix(x); await saveChars(); closeSheet();
      if(D.mode === 'nou'){ for(const k of [0, 1]){ const pc = duoChar(x, k); if(pc) delete pc.kitGenAsk; } duoKits(x); }   // 14.4: pachetul întreg pentru fiecare   // pachetul de identitate al fiecăreia, în fundal
      renderHome();
      if(isNew){ openChat(x.id); toast(`👯 ${x.name}: ${D.mode === 'nou' ? 'fiecare cu fișa și poza ei' : 'din personajele tale'}`); }
      else if(!$('#vProf').hidden) charProfile(x.id, false);
    }catch(e){ toast('N-a mers: ' + (e.message || e)); btn.disabled = false; }
  };
}
/* 9.64: profilul pentru două personaje: câte o fișă pentru fiecare (cine e, cum arată, cum vorbește), relația lor, poza fiecăreia */
function duoCardsHTML(c){
  const f = k => { const x = duoChar(c, k) || {}; return {name:duoNm(c, k), persona:x.persona, aspect:x.aspect, speech:x.speech}; };   // 14.3
  const card = k => { const x = f(k);
    return `<div class="duocard d${k}" style="--dc:${DUO_COL[k]}">
      <div class="dctop"><span class="dcav">${duoOne(c, k, true)}</span><b>${esc(x.name || '?')}</b></div>
      ${x.persona ? `<p class="clamp3" data-dcm="${k}">${esc(x.persona)}</p><button type="button" class="more" data-dcmore="${k}" hidden>mai mult</button>` : '<p class="hint">Fără descriere încă.</p>'}
      ${x.aspect ? `<p class="dcl"><b>Cum arată</b> ${esc(x.aspect)}</p>` : ''}
      ${x.speech ? `<p class="dcl"><b>Cum vorbește</b> ${esc(x.speech)}</p>` : ''}
      <div class="btns dcb"><button type="button" class="btn sm" data-dcvox="${k}">🗣️ Vocea</button>${duoLinked(c) && (k ? c.duo.bRef : c.duo.aRef) ? `<button type="button" class="btn sm" data-dcopen="${k}">👤 Profilul ei</button>` : ''}${k && !c.duo.bRef ? `<button type="button" class="btn sm" data-dcpic>📷 ${c.duo.b.photo ? 'Altă poză' : 'Pune o poză'}</button>${c.duo.b.photo ? '<button type="button" class="btn sm" data-dcdel>✕ Scoate poza</button>' : ''}` : `<button type="button" class="btn sm" data-dcedit>📷 Poza ei (din ✏️)</button>`}</div>
    </div>`; };
  return `<div class="pfSec pfDuo"><h3><span>👯 Ele două</span><button type="button" class="btn sm" data-dcedit>✏️ Editează fișele</button></h3>${c.duo.rel ? `<p class="dcrel">${esc(c.duo.rel)}</p>` : ''}<div class="duocards">${card(0)}${card(1)}</div><input type="file" accept="image/*" id="dcFile" hidden></div>`;
}
function duoCardsWire(c){
  const body = $('#pfBody');
  requestAnimationFrame(() => body.querySelectorAll('[data-dcm]').forEach(p => { const b = body.querySelector(`[data-dcmore="${p.dataset.dcm}"]`); if(b && p.scrollHeight > p.clientHeight + 4){ b.hidden = false; b.onclick = () => { p.classList.remove('clamp3'); b.hidden = true; }; } }));
  body.querySelectorAll('[data-dcedit]').forEach(b => b.onclick = () => duoSheet(c));   // 14.3: editorul de duo
  body.querySelectorAll('[data-dcvox]').forEach(b => b.onclick = () => pickVoice(duoChar(c, +b.dataset.dcvox), () => charProfile(c.id, false)));
  body.querySelectorAll('[data-dcopen]').forEach(b => b.onclick = () => { const x = duoRef(+b.dataset.dcopen ? c.duo.bRef : c.duo.aRef); if(x) charProfile(x.id); });
  const pick = body.querySelector('[data-dcpic]'), file = $('#dcFile');
  if(pick) pick.onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files && file.files[0]; file.value = ''; if(!f) return;
    try{ const blob = await toJpeg(f, 1024, .9), old = c.duo.b.photo; c.duo.b.photo = await saveImg(blob); delete c.duo.b.kitGenAsk; await saveChars(); if(old) await delImg(old).catch(e => jErr(e,'duoCardsWire')); duoKits(c);   // 14.4
      toast('📷 Poza lui ' + c.duo.b.name + ' e pusă'); charProfile(c.id, false); renderHome(); }
    catch(e){ toast('N-am putut citi poza: ' + (e.message || e)); }
  };
  const del = body.querySelector('[data-dcdel]');
  if(del) del.onclick = () => confirmSheet('Scoți poza lui ' + c.duo.b.name + '?', 'Scoate', async () => { const old = c.duo.b.photo; delete c.duo.b.photo; await saveChars(); if(old) await delImg(old).catch(e => jErr(e,'duoCardsWire')); charProfile(c.id, false); renderHome(); });
}
// 9.66: câte din ultimele ei răspunsuri au mers pe Haiku
function pfMixStat(chats){
  const ai = chats.flatMap(ch => ch.msgs.filter(m => m.role === 'ai' && !m.err && m.text)).sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-50);
  if(!ai.length) return 'Încă nu a răspuns nimic.';
  const n = ai.filter(m => m.eco).length;
  return `Din ultimele ${ai.length} răspunsuri ale ei: ${n} pe Haiku (${Math.round(n / ai.length * 100)}%).`;
}
async function charProfile(id, push = true){
  const c = charById(id); if(!c) return;
  if(profId !== id){ duoPfK = 0; profTab = 'profil'; }
  profId = id; profAlt = new Set();
  const chats = await characterAlbumChats(c);
  if(profId !== id) return;
  const media = characterMedia(chats, albumPosts(c), id), featured = media[0];
  if(push) profTab = 'profil';
  const hasStory = storyLive().some(x => x.cid === id);
  const msgs = chats.reduce((n, ch) => n + ch.msgs.filter(m => !m.err && (m.text || m.img)).length, 0);
  let first = c.created || Date.now(); for(const ch of chats) for(const m of ch.msgs) if(m.ts && m.ts < first) first = m.ts;   // 11.7: fără lista întreagă desfăcută în argumente
  const days = Math.max(1, Math.ceil((Date.now() - first) / 864e5));
  const spent = ((await DB.get('usage') || {}).chars || {})[id] || 0;
  if(profId !== id) return;
  const u = S.userName.trim() || 'tine';
  const fromChat = !$('#vChat').hidden && cur && cur.id === id;
  $('#pfTopName').textContent = c.name;
  $('#pfBody').innerHTML = `
    <div class="profileOverview" data-profile-panel="profil">
    <div class="pfHero">${duoOn(c) ? `<div class="pfDuoHero">${[0, 1].map(k => `<div class="dh">${duoPic(c, k) ? `<img data-k="${esc(duoPic(c, k))}" data-view="${esc(duoPic(c, k))}" alt="">` : `<div class="ph" style="background:${k ? 'linear-gradient(135deg,#2f8fd8,#1c5a8c)' : colorFor(c)}">${esc(duoNm(c, k)[0])}</div>`}</div>`).join('')}</div>` : c.photo ? `<img data-k="${esc(c.photoFull || c.photo)}" data-view="${esc(c.photoFull || c.photo)}" alt="">` : `<div class="ph" style="background:${colorFor(c)}">${esc(c.name[0])}</div>`}</div>
      <div class="profileIntro"><h1>${esc(c.name)}</h1>${c.tag || c.persona ? `<p>${esc(c.tag || c.persona)}</p>` : ''}</div>
      <div class="profileActions"><button class="btn pri" id="pfChat">Conversație</button><button class="btn" id="pfCall">Apel</button></div>
    </div>
    <section class="pfSec" data-profile-panel="profil"><h3>Vârsta personajului · diagnostic 2</h3><p>Vârstă declarată (metadată, nu validare): <b id="pfAgeValue">${Number.isInteger(c.age) ? esc(c.age) + ' ani' : 'necompletată'}</b></p><button class="btn sm" id="pfAgeEdit">Editează vârsta declarată</button><p>Verificare textuală: ${declaredAdultCharacter(c) ? 'acceptată' : 'neconfirmată'} · Evaluare vizuală: ${looksYoung(c) ? 'semnal de risc' : c.ageLook?.k === c.photo && (c.ageLook?.a != null || c.ageLook?.ta != null) ? 'fără semnal de risc' : 'nedeterminată'}</p><small>Vârsta declarată nu înlocuiește verificările de siguranță.</small></section>
    <nav class="profileTabs" id="pfTabs" aria-label="Secțiunile fișei"><button data-pt="profil">Profil</button><button data-pt="album">Album</button><button data-pt="studio">Studio</button><button data-pt="memorie">Memorie</button></nav>
    ${featured ? `<button class="profileLatest" data-profile-panel="profil" id="pfLatest"><img data-k="${esc(featured.poster)}" data-t="m" alt=""><span><b>${featured.kind === 'video' ? 'Cel mai recent clip' : 'Cea mai recentă fotografie'}</b><small>${esc(when(featured.ts))}</small></span><span aria-hidden="true">›</span></button>` : ''}
    ${c.persona && !duoOn(c) ? `<details class="profileFold" data-profile-panel="profil"><summary>Povestea personajului</summary><div class="pfSec"><p>${esc(c.persona)}</p></div></details>` : ''}
    <section class="pfSec profileAlbumPanel" data-profile-panel="album">
      <div class="profileSectionHead"><h3>Fotografii și clipuri</h3><button class="btn sm" id="pfAlbum">Vezi tot albumul (${media.length})</button></div>
      ${media.length ? `<div class="profileAlbumTiles">${media.slice(0,48).map((item,i) => `<button data-pf-media="${i}" aria-label="${item.kind === 'video' ? 'Redă clipul' : 'Vezi fotografia'}"><img data-lk="${esc(item.poster)}" data-t="g" alt="">${item.kind === 'video' ? '<span aria-hidden="true">▶</span>' : ''}</button>`).join('')}</div>` : '<p>Fotografiile și clipurile apar aici după prima conversație cu imagini.</p>'}
      <button class="btn sm" id="pfMoments">Amintiri</button>
    </section>
    <section class="pfSec profileStudioPanel" data-profile-panel="studio">
      <div class="profileSectionHead"><h3>Repere de identitate</h3><button class="btn sm" id="pfStudioEdit">Editează</button></div>
      <div class="profileReferences">
        <button class="profileReference" id="pfReferencePortrait">${c.photo ? `<img data-lk="${esc(c.photo)}" data-t="m" alt="">` : '<div class="profileRefEmpty">＋</div>'}<b>Portret principal</b><small id="pfStudioFaceStatus"></small></button>
        <button class="profileReference" id="pfReferenceBody">${c.photoFull ? `<img data-lk="${esc(c.photoFull)}" data-t="m" alt="">` : '<div class="profileRefEmpty">＋</div>'}<b>Reper corp întreg</b><small id="pfStudioBodyStatus"></small></button>
      </div>
      <div class="studioMain" id="pfStudioMain"></div>
      <p class="profileWardrobe"><b>Ținută</b><span>${esc(c.outfitLock || 'Liberă')}</span></p>
      <p class="profileWardrobe"><b>Verificare strictă</b><span>${c.strictIdentity ? 'Activă' : 'Oprită'}</span></p>
    </section>
    ${duoOn(c) ? duoCardsHTML(c) : ''}
        ${c.aspect && !duoOn(c) ? `<div class="pfSec" data-profile-panel="studio"><h3>Cum arată</h3><p>${esc(c.aspect)}</p></div>` : ''}
    <div class="pfSec"><h3><span>💞 Relația voastră</span></h3><div class="relbox"><span class="lv" id="pfRelName"></span><small id="pfRelSub"></small><button class="btn sm" id="pfRelSet" style="margin-left:auto">Schimbă</button></div><div class="relbar"><i id="pfRelBar"></i></div><div id="pfBond" class="bond"></div></div>
    <div class="pfSec"><h3><span>📌 Regulile voastre</span><button class="btn sm" id="pfRules">Vezi / adaugă</button></h3><ul class="facts" id="pfRulesL"></ul></div>
    <div class="pfSec"><h3><span>👯 Oameni pe care îi cunoaște</span><button class="btn sm" id="pfSocMap">🕸️ Harta</button></h3><div id="pfSoc"></div></div>
    <div class="pfSec" id="pfPrefsSec"><h3>🎯 Ce a învățat din notele tale</h3><ul class="facts" id="pfPrefs"></ul></div>
    <div class="pfSec"><h3><span>📍 Orașul ${esc(c.name)}</span></h3><div class="cityrow"><input id="pfCity" placeholder="ex. Brașov" value="${esc(c.city || '')}" autocomplete="off"><button class="btn sm" id="pfCitySave">Salvează</button></div><p class="hint" id="pfWx">Vremea reală de acolo intră în conversații și în poze (Open-Meteo, gratuit).</p></div>
    <div class="pfSec"><h3><span>🗓️ Ziua ${esc(c.name)}</span></h3><div id="pfLife"></div></div>
    <div class="pfSec"><h3><span>🎂 Viața și planurile</span></h3><div id="pfAgenda"></div></div>
    <div class="pfSec"><h3><span>💝 Amintiri</span></h3><div id="pfMem"></div></div>
    <div class="pfSec"><h3><span>📷 Poze de la ${esc(c.name)}</span></h3><div id="pfPics"></div></div>
    <div class="pfSec"><h3><span>🖼️ Avatar viu</span></h3><div id="pfAv"></div></div>
    <div class="pfSec"><h3><span>😺 Stickere</span></h3><div id="pfStk"></div></div>
    <div class="pfSec" id="pfMixSec"><h3><span>⚡ Amestec de modele</span></h3>
      <div class="seg pfmix" id="pfMix">${[['', 'Ca în Setări (' + MIX_NAMES[mixGlobal()] + ')'], ['off', 'Doar principal'], ['putin', 'Puțin'], ['echilibrat', 'Echilibrat'], ['mult', 'Mult']].map(([v, l]) => `<button type="button" data-mx="${v}" class="${(c.mix || '') === v ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
      <p class="hint" id="pfMixStat">${esc(pfMixStat(chats))}</p>
      <p class="hint">Pentru conversațiile unde contează fiecare scenă: „Doar principal” sau „Echilibrat”. Pentru discuții ușoare, de zi cu zi: „Mult”. Emoția, sfaturile și cererile importante rămân pe modelul principal la orice nivel.</p></div>
    <div class="pfSec"><h3>🎙️ Vocea</h3><div class="pfVoice"><span id="pfVName">${esc(voiceLabel(c))}</span><button class="btn sm" id="pfVPlay">▶ Ascultă</button><button class="btn sm" id="pfVPick">Schimbă</button></div></div>
    <div class="pfSec"><h3><span>📔 Jurnal</span></h3><div id="pfJrn"></div>
      <div class="btns jbtn"><button class="btn sm" id="pfJrnToday">✍️ Scrie despre azi</button>${(c.journal || []).length > 3 ? '<button class="btn sm" id="pfJrnAll">Vezi tot</button>' : ''}</div></div>
    <div class="pfSec"><h3><span>🧠 Ce știe despre ${esc(u)} · <span id="pfFactN"></span></span></h3>
      <input id="pfFactQ" class="factq" placeholder="Caută în ce știe" autocomplete="off" hidden>
      <ul class="facts" id="pfFacts"></ul>
      <p class="hint">📌 = ține minte mereu. Ce adaugi tu se fixează singur. Celelalte nu se mai pierd: și le amintește când vine vorba de ele.</p>
      <div class="addfact"><input id="pfFactIn" placeholder="Adaugă ceva ce să știe"><button class="btn sm" id="pfFactAdd">＋</button><button class="btn sm" id="pfFactScan" title="Caută fapte noi în conversație">🔄</button></div>
      <button class="btn" id="pfEp" style="margin-top:10px">📖 Amintiri din conversație</button>
    </div>
`;
  const body = $('#pfBody');
  if(duoOn(c)) duoCardsWire(c);   // 9.64
  $('#pfMix').onclick = async e => { const b = e.target.closest('[data-mx]'); if(!b) return; const v = b.dataset.mx;   // 9.66
    if(v) c.mix = v; else delete c.mix; await saveChars(); $$('#pfMix button').forEach(x => x.classList.toggle('on', x === b));
    toast('⚡ ' + c.name + ': ' + (v ? MIX_NAMES[v] : 'ca în Setări (' + MIX_NAMES[mixGlobal()] + ')')); };
  hydrate(body);
  // 9.15: grila de poze se încarcă după ce s-a așezat profilul (nu în timpul glisării), din miniaturi
  afterShow(() => { body.querySelectorAll('img[data-lk]').forEach(i => { i.dataset.k = i.dataset.lk; i.removeAttribute('data-lk'); }); hydrate(body); });
  show('vProf', push);
  $('#pfScroll').scrollTop = 0;
  pfTabsInit();
  $('#pfAgeEdit').onclick = async () => { const raw = prompt('Vârsta declarată în ani (0–130). Lasă gol pentru a elimina valoarea.', Number.isInteger(c.age) ? String(c.age) : ''); if(raw === null) return; if(!raw.trim()) delete c.age; else { if(!/^\d{1,3}$/.test(raw.trim()) || Number(raw) > 130){ toast('Vârstă invalidă.'); return; } c.age = Number(raw); } await saveChars(); const el = $('#pfAgeValue'); if(el) el.textContent = Number.isInteger(c.age) ? c.age + ' ani' : 'necompletată'; };
  $('#pfChat').onclick = () => { if(fromChat) history.back(); else openChat(id); };
  $('#pfCall').onclick = async () => {
    await openChat(id, !fromChat);
    if(cur?.id === id && !$('#vChat').hidden) callChoice();
  };
  $('#pfAlbum').onclick = () => openCharacterAlbum(c);
  if(featured) $('#pfLatest').onclick = () => showCharacterAlbum(c, media, featured);
  body.onclick = e => {
    const tile = e.target.closest('[data-pf-media]');
    if(tile){ showCharacterAlbum(c,media,media[Number(tile.dataset.pfMedia)]); return; }
    const picture = e.target.closest('[data-view]');
    if(picture) viewImg(picture.dataset.view,[picture.dataset.view]);
  };
  let factAll = false, factQ = '';   // 17.22: listă cu fixare, căutare și „arată toate”
  const drawFacts = () => {
    const all = c.facts || [], live = all.filter(f => !f.off), gone = all.filter(f => f.off), q = norm(factQ.trim());
    const list = [...live.filter(f => f.pin), ...live.filter(f => !f.pin).reverse()].filter(f => !q || norm(f.t).includes(q)), shown = factAll || q ? list : list.slice(0, 12);
    $('#pfFactN').textContent = live.length; $('#pfFactQ').hidden = live.length <= 12;
    const ic = f => f.k === 'urm' ? '🗓️ ' : f.k === 'gluma' ? '😄 ' : f.k === 'lex' ? '💬 ' : '';
    const row = f => `<li class="${f.pin ? 'pin' : ''}"><button data-fp="${all.indexOf(f)}" aria-label="${f.pin ? 'Nu mai fixa' : 'Ține minte mereu'}" aria-pressed="${!!f.pin}">📌</button><span>${ic(f)}${esc(f.t)}</span><button data-fx="${all.indexOf(f)}" aria-label="Șterge">✕</button></li>`;
    $('#pfFacts').innerHTML = (shown.map(row).join('') || `<li><span style="color:var(--tx3)">${q ? 'Nimic găsit.' : 'Încă nimic. Se completează singur din conversații, la câteva mesaje.'}</span></li>`)
      + (list.length > shown.length ? `<li class="more"><button data-fall>Arată toate (${list.length})</button></li>` : '')
      + (gone.length && !q ? `<li class="more"><details><summary>Nu mai sunt valabile (${gone.length})</summary>${gone.slice(-40).reverse().map(f => `<div class="fold"><s>${esc(f.t)}</s>${f.by ? `<small>acum: ${esc(f.by)}</small>` : ''}<button data-fr="${all.indexOf(f)}">Pune la loc</button><button data-fx="${all.indexOf(f)}">Șterge</button></div>`).join('')}</details></li>` : '');
    const box = $('#pfFacts'), done = async () => { c.memV = (c.memV || 0) + 1; await saveChars(); drawFacts(); };   // memV: fișa trimisă se reface imediat
    box.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { c.facts.splice(+b.dataset.fx, 1); done(); });
    box.querySelectorAll('[data-fp]').forEach(b => b.onclick = async () => { const f = c.facts[+b.dataset.fp]; if(f.pin) delete f.pin; else f.pin = true; await saveChars(); drawFacts(); });
    box.querySelectorAll('[data-fr]').forEach(b => b.onclick = () => { const f = c.facts[+b.dataset.fr]; delete f.off; delete f.by; done(); });
    const m = box.querySelector('[data-fall]'); if(m) m.onclick = () => { factAll = true; drawFacts(); };
  };
  $('#pfFactQ').oninput = e => { factQ = e.target.value; drawFacts(); };
  drawFacts();
  const jHTML = list => list.map(j => `<div class="jentry"><b>${fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(j.day + 'T12:00'))}</b><p>${esc(j.text)}</p></div>`).join('');
  const drawJ = () => { const js = (c.journal || []).slice(0, 3); $('#pfJrn').innerHTML = js.length ? jHTML(js) : `<p style="color:var(--tx3);font-size:.88rem">Încă nicio pagină. ${esc(c.name)} scrie aici singur, a doua zi, despre fiecare zi în care ați vorbit (cel puțin 4 mesaje). Pentru azi, apasă „Scrie despre azi”.</p>`; };
  drawJ();
  $('#pfJrnToday').onclick = async () => {
    const b = $('#pfJrnToday'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Scrie…';
    try{ const t = await writeJournal(c, dayKey(Date.now()), true); if(!t) toast('N-am putut scrie pagina de azi (prea puține mesaje sau un răspuns nepotrivit). Mai încearcă.', 4000); drawJ(); }catch(e){ toast('N-a mers: ' + e.message, 3500); }
    b.disabled = false; b.textContent = '✍️ Scrie despre azi';
  };
  const ja = $('#pfJrnAll'); if(ja) ja.onclick = () => openSheet(`<h4>📔 Jurnal · ${esc(c.name)}</h4><div class="pad">${jHTML(c.journal || [])}</div>`);
  $('#pfFactAdd').onclick = async () => { const v = $('#pfFactIn').value.trim(); if(!v) return; window.TaifasMemory.add(c, [{t:v, pin:true}]); $('#pfFactIn').value = ''; await saveChars(); drawFacts(); };
  $('#pfEp').onclick = () => epSheet(c).catch(e => jErr(e,'epSheet'));   // 17.36
  $('#pfFactScan').onclick = async () => {
    const b = $('#pfFactScan'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    const ch = (chat && cur && cur.id === id) ? chat : await loadChat(c, c.thread || 'main');
    const n = await extractFacts(c, ch); drawFacts(); toast(n ? n + ' lucruri noi reținute.' : 'Nimic nou de reținut.');
    b.disabled = false; b.textContent = '🔄';
  };
  const drawRel = () => { const r = relOf(c), lk = c.rel && c.rel.lock; $('#pfRelName').textContent = r.name; $('#pfRelSub').textContent = `nivel ${r.lv} din ${RELS.length}` + (lk ? ' · 🔒 fixat' : r.next ? ` · ${r.pc}% până la „${r.next}”` : ''); $('#pfRelBar').style.width = (lk ? 100 : r.pc) + '%'; };
  relInit(c).then(drawRel); drawBond(c);
  $('#pfRelSet').onclick = () => relSheet(c, drawRel);
  // 9.74: regulile voastre și oamenii pe care îi cunoaște
  const drawRules = () => { const L = $('#pfRulesL'); if(L) L.innerHTML = (c.rules || []).map(r => `<li><span>📌 ${esc(r.t)}</span></li>`).join('') || '<li><span style="color:var(--tx3)">Nicio regulă. Spune-i în chat „de acum…” sau adaugă una aici.</span></li>'; };
  drawRules(); $('#pfRules').onclick = () => cRulesSheet(c, drawRules);
  if($('#pfSocMap')) $('#pfSocMap').onclick = () => socMapSheet();   // 9.98 (12)
  const drawSoc = () => { const box = $('#pfSoc'); if(!box) return; box.innerHTML = cSocHTML(c); hydrate(box); box.onclick = e => { const b = e.target.closest('[data-soc]'); if(b){ const o = charById(b.dataset.soc); if(o) cSocEdit(c, o, drawSoc); } }; };
  drawSoc();
  const drawPrefs = () => {
    const ps = c.prefs || [], lk = c.liked || [];
    $('#pfPrefs').innerHTML = ps.map((x, k) => `<li><span>${esc(x.t)}</span><button data-px="${k}" aria-label="Șterge">✕</button></li>`).join('')
      + lk.map((x, k) => `<li><span>👍 „${esc(x.length > 90 ? x.slice(0, 90) + '…' : x)}”</span><button data-lx="${k}" aria-label="Șterge">✕</button></li>`).join('')
      || `<li><span style="color:var(--tx3)">Încă nimic. Folosește 👍 / 👎 sub răspunsuri și ${esc(c.name)} învață ce-ți place.</span></li>`;
    $('#pfPrefs').querySelectorAll('[data-px]').forEach(b => b.onclick = async () => { c.prefs.splice(+b.dataset.px, 1); await saveChars(); drawPrefs(); });
    $('#pfPrefs').querySelectorAll('[data-lx]').forEach(b => b.onclick = async () => { c.liked.splice(+b.dataset.lx, 1); await saveChars(); drawPrefs(); });
  };
  drawPrefs();
  drawLife(c); drawAgenda(c); drawMem(c); drawPicsFor(c); drawAv(c); drawStk(c);   // 14.4
  drawProfileReferenceStatus(c);
  $('#pfStudioEdit').onclick = () => openEditor(id);
  $('#pfReferencePortrait').onclick = () => c.photo ? viewImg(c.photo,[c.photo]) : openEditor(id);
  $('#pfReferenceBody').onclick = () => c.photo || c.photoFull ? pfFullSheet(c) : openEditor(id);
  drawStudio();   // 17.25
  $('#pfMoments').onclick = () => openAlbum(c);
  const showWx = () => weatherOf(c).then(w => { const el = $('#pfWx'); if(el) el.textContent = w ? `Acum în ${w.city}: ${wxLine(w)}. Intră în conversații și în poze.` : (c.city ? 'Nu găsesc orașul ăsta. Încearcă alt nume.' : 'Vremea reală de acolo intră în conversații și în poze (Open-Meteo, gratuit).'); }).catch(_je => {jErr(_je,'showWx'); const el = $('#pfWx'); if(el) el.textContent = 'Nu pot citi vremea acum (internet?).'; });
  showWx();
  $('#pfCitySave').onclick = async () => { c.city = $('#pfCity').value.trim(); delete c.geo; delete wxMem[c.id]; await saveChars(); showWx(); toast(c.city ? '📍 ' + c.city : 'Oraș șters'); };
  $('#pfMoreTop').onclick = () => sheet([
    ...(hasStory ? [['◉', 'Vezi story-ul', () => openStories(id)]] : []),
    ['☆', c.fav ? 'Scoate din favorite' : 'Adaugă la favorite', async () => { c.fav = !c.fav; await saveChars(); toast(c.fav ? 'Adăugat la favorite' : 'Scos de la favorite'); }],
    ['🎁', 'Trimite un cadou', async () => { await openChat(id, !fromChat); if(cur?.id === id && !$('#vChat').hidden) giftSheet(); }],
    ['📱', 'Telefonul personajului', () => openPhone(c)],
    ['▤', 'Statistici', () => openSheet(`<h4>Statistici · ${esc(c.name)}</h4><div class="pad"><p>${msgs.toLocaleString('ro-RO')} mesaje · ${days} zile · ${media.length} elemente în album</p><p>Cost estimat ${usd(spent)}</p></div>`)],
    ['📤', 'Exportă cardul personajului', () => exportCard(c)],
    ['🧬', 'Duplică personajul', () => duplicateChar(c)],
    ['🗑️', 'Șterge personajul', () => deleteChar(c), 'dan']
  ]);
  $('#pfVPlay').onclick = () => voiceSample(c, $('#pfVPlay'));
  $('#pfVPick').onclick = () => pickVoice(c, () => { $('#pfVName').textContent = voiceLabel(c); });
  $('#pfEditTop').onclick = () => openEditor(id);
}

// target = mesajul-poză de refăcut; mode: 'same' (aceeași scenă, altă variantă) sau 'new' (altă scenă)
/* 17.13: planificarea pozei (apelul AI care descrie scena) pornește cât încă „scrie…”: imediat ce textul ei e gata și e clar
   că urmează o poză (i-ai cerut-o sau a promis-o). Când pornește poza, folosește planul gata făcut în loc să-l ceară abia atunci. */
let planPre = null;
function planPreKey(c, ch, spont, promised){
  const ms = ch.msgs.filter(x => !x.pendingImg), last = ms[ms.length - 1];
  return [c.id, ch.tid || 'main', ms.length, last && last.id, last && String(last.text || '').length, spont ? 1 : 0, promised || ''].join('|');
}
function planPrefetch(c, ch, spont, clip = null){
  try{
    if(!aiReady() || S.imgProv === 'none' || duoOn(c) || (spont && !canAutoPhoto(c)) || (!spont && !canRequestPhoto(c))) return;
    if(planPre) planPre.ac.abort();
    const promised = clip ? clip.frame : spont && ch.nextShot ? ch.nextShot.t : '', ac = new AbortController();
    const p = planShot(c, ch, {promised, exclude:null, signal:ac.signal, together:false, requestedExposure:chatPhotoExposure(ch, null), solo:!spont, clip}).catch(e => (jErr(e,'planPrefetch'),null));
    planPre = {key:planPreKey(c, ch, spont, clip ? JSON.stringify(clip) : promised), p, ac, at:Date.now(), t0:performance.now()};
  }catch(e){jErr(e,'planPrefetch'); planPre = null; }
}
function planTake(c, ch, spont, promised){
  const x = planPre;
  if(!x || Date.now() - x.at > 120e3 || x.key !== planPreKey(c, ch, spont, promised)) return null;
  planPre = null; return x;
}
async function askPhoto(spont, target, mode, opt = {}){ const pc = opt.dest?.c || cur; return jobRun(`poza de la ${(pc && (duoOn(pc) ? duoNm(pc, opt.who || 0) : pc.name)) || 'ea'}`, async () => (await askPhoto0(spont,target,mode,opt)) === true); }
async function askPhoto0(spont, target, mode, opt = {}){
  if(target?.vid){ editVideoSheet(cur, chat, target); return false; }
  if(busy){ if(!spont) toast('Așteaptă să termine ' + (live ? live.c.name : '') + '.'); return; }
  if(spont && !rwFor(S.wkChat || S.wkModel) && capLeft() < (neurPerPhoto(S.imgProv === 'worker' ? (S.wkChat || S.wkModel) : undefined) || 5000)) return;   // limita zilnică atinsă: fără poze spontane
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări.'); return; }
  // 17.3: destinația se fixează aici, la pornire (opt.dest = {c, ch} pentru o conversație care nu e deschisă).
  // Rezultatul ajunge mereu în conversația de origine, indiferent ce e deschis când termină Runware.
  const dest = opt.dest && opt.dest.c && opt.dest.ch ? opt.dest : {c:cur, ch:chat};
  if(opt.communityVisit && (!dest.c || !dest.ch || String(dest.c.id)!==String(opt.visitHost))) throw Error("Destinație privată invalidă; fotografia nu a fost pornită.");
  if(!dest.c || !dest.ch) return;
  const c0 = dest.c, ch = dest.ch, duo = duoOn(c0);   // 14.3: la duo, poza e a uneia (sau cu amândouă); conversația rămâne a duo-ului
  const who = duo ? (opt.who != null ? opt.who : target && target.who != null ? target.who : duoWho(c0, ch, null)) : null;
  const duoUm = duo && !target && opt.who == null ? [...ch.msgs].reverse().find(x => x.role === 'user' && x.text) : null;
  const duoBoth = duo && !!(opt.duoBoth || (target && target.duoBoth) || (!target && ch.nextShot && ch.nextShot.both && ch.nextShot.who === who) || (duoUm && DUO_BOTH.test(duoUm.text) && PHOTO_ASK.test(duoUm.text)));
  const c = duo ? duoChar(c0, who) : c0;
  if(duo && !c){ toast('Al doilea personaj nu mai există.'); return; }
  let m;
  if(target){ m = target; m.pendingImg = true; delete m.err; delete m.errKind; renderMsgs(); }
  else {
    m = {id:uid(), role:'ai', text:'', pendingImg:true, ts:Date.now(), ...(duo ? {who, ...(duoBoth ? {duoBoth:true} : {})} : {})};
    if(spont === true) m.spont = true;
    ch.sinceImg = 0;
    ch.msgs.push(m); if(chat === ch) renderMsgs(true);
  }
  busy = new AbortController(); live = {c:c0, ch, photo:true, stage:{t:'✨ Se pregătește', p:8, pv:0}}; setBusyUI(chat === ch);
  $('#sugg').innerHTML = '';
  const rw0 = rwDay().usd, rwN0 = rwDay().n, rwC0 = rwCallN;   // 13.3: cererile Runware ale pozei   // 9.37: cât a costat poza asta pe Runware (toate generările ei)
  const pT = setInterval(pTick, 120);
  const pj = photoJobOpen(c0, ch, m, busy.signal, !!(target && target.img)); let pjKeep = false;   // 17.30: poza e notată de la pornire
  saveChat(c0, ch).catch(e => jErr(e,'askPhoto0'));
  let reviewScene = '', published = false;
  try{
    const promised = opt.communityVisit ? 'A fully clothed candid photograph of the character in her apartment during the current visit' + (window.TaifasCommunity?.apartmentEn?.(opt.visitHost) ? ' (' + window.TaifasCommunity.apartmentEn(opt.visitHost) + ')' : '') + ', natural light, original proportions.' : !target && (spont || opt.useShot) && ch.nextShot ? ch.nextShot.t : '';      // descrierea scrisă chiar de personaj când a trimis poza   // 13.8: sau scenariul video ales
    if(promised && !opt.communityVisit) delete ch.nextShot;
    let shot, where = null, asked = [], together = !!(opt.together || (target && target.together)) && !!S.userPhoto; let sceneOpt = {};   // 10.1
    const tm = {t0:performance.now(), s:{}};   // 9.86 (g): cronometrul pașilor
    let edited = null, editLog = null, peopleIn = null, remake = null, group = null;   // 17.31: cum se reface poza cu mai multe persoane și cine e în ea
    const pjNote = exp => photoJobNote(pj, {scene:shot, where, asked, together, duoBoth, who, people:peopleIn}, (exp || 'clothed') === 'clothed' && exposureMode(shot) === 'clothed');
    if(target && mode === 'edit' && opt.edit){   // 9.40: ✏️ Modifică poza
      const E = opt.edit, base = await DB.get(target.img); if(!base) throw new Error('Nu găsesc poza.');
      pstage(busy.signal, '✏️ Înțelege ce schimbi', 20);
      const tr = E.ro ? await editPlan(c, target.scene || '', E.ro, busy.signal) : {en:'', shot:target.scene || fallbackShot(c, ch, m) || 'selfie'};
      asked = tr.en ? [tr.en] : []; where = target.where || null; shot = tr.shot;
      let cx = c;
      if(E.body){   // 9.41: corpul de pe butoane, scris explicit (cu prioritate) și fără reperul de corp vechi, care l-ar întoarce
        const Zb = {body:E.body}, en2 = crBodyEn(Zb), ro2 = crBodyText(Zb);
        cx = {...c, physEn:physWithBody(c.physEn, en2, 'Body'), photoFull:undefined, bodySig:undefined, bodyFull:undefined};
        asked.push('body: ' + en2); shot = `${shot}. Body: ${en2}`;
        if(E.persist){ c.appZones = c.appZones || crEmptyZ(); c.appZones.body = {...E.body}; c.physEn = cx.physEn; c.physUser = physWithBody(c.physUser, ro2, 'corp'); await saveChars(); }
      }
      editLog = {t:E.ro || ('corp: ' + crBodyText({body:E.body || {}})), kind:E.kind, ts:Date.now()};
      pjNote(target.requestedExposure);
      if(E.kind !== 'scene' && tr.en){
        edited = await editPhoto(c, base, tr.en, busy.signal, asked, shot);
        const df = await imgDiff(base, edited.blob), miss = edited.check && edited.check.asked != null && edited.check.asked < 7;
        if((df != null && df < .06) || miss){ edited = null; editLog.kind = 'scene'; editLog.auto = true; pstage(busy.signal, '🎬 Editarea n-a schimbat destul, fac poza din nou', 55); }   // aproape aceeași poză   // 9.43: aproape aceeași poză SAU verificarea nu vede schimbarea → poză nouă
      }
      if(!edited){ const r = await makeScenePhoto(cx, shot, busy.signal, {together:false, asked}); edited = r; }
    }
    else if(target && mode === 'same' && target.scene){
      where = target.where || null; asked = target.asked || []; shot = exposureMode(target.scene) === 'clothed' && !asked.some(x => DRINK_ANY.test(x)) ? stripDrinks(target.scene) || target.scene : target.scene; sceneOpt = await sceneOptSame(c, target, opt); if(target.usualOutfit) sceneOpt.usualOutfit = true; pjNote(target.requestedExposure);
      if(duoBoth){
        peopleIn = target.people || {duo:true,self:true,names:[duoNm(c0, 1 - who)]};
        remake = fix => duoBothPhoto(c0, who, shot, busy.signal, asked, fix); group = [{name:c.name, c}, {name:duoNm(c0, 1 - who), c:duoChar(c0, 1 - who)}];
        edited = await remake('');
      } else if(target.people){
        const pp = await savedPhotoPerson(c, target.people.pid);
        if(!pp) throw Object.assign(new Error('Reperul celeilalte persoane nu mai este disponibil pentru aceeași scenă.'), {photoKind:'local'});
        peopleIn = target.people;
        remake = peopleIn.self ? fix => makeScenePhoto(c, shot, busy.signal, {together:true, partner:pp, asked, ...(fix ? {fixNote:fix} : {})}) : fix => otherPhoto(c, pp, shot, busy.signal, asked, fix);
        if(peopleIn.self) group = [{name:c.name, c}, {name:pp.name, blob:pp.blob, box:pp.box, key:'om:' + (pp.id || pp.name), hint:pp.desc}];
        edited = await remake('');
      } else if(target.together && !together){
        throw Object.assign(new Error('Pentru aceeași poză împreună, adaugă din nou fotografia ta de profil.'), {photoKind:'local'});
      }
    }
    else { const tS = performance.now();
      const pre = !target && !together && !duoBoth && !opt.communityVisit && (opt.clip || (!opt.useShot && !opt.mediaRequest)) ? planTake(c, ch, !!spont, opt.clip ? JSON.stringify(opt.clip) : promised) : null;   // 17.13
      let pl = pre ? await Promise.race([pre.p, new Promise((_, rej) => busy.signal.addEventListener('abort', () => rej(new DOMException('Oprit', 'AbortError')), {once:true}))]) : null;
      if(pl) tm.s.inainte = Math.max(0, tS - pre.t0);   // cât s-a planificat dinainte, în timp ce „scria”
      if(!pl) pl = await planShot(c, ch, {promised, exclude:m, signal:busy.signal, together, requestedExposure:chatPhotoExposure(ch, m),solo:!spont && !duoBoth, clip:opt.clip || null});
      if(opt.clip && pl.clip){   // 17.41: planul filmării vine odată cu cadrul de start
        if(pl.clip.wait && opt.clip.canWait){ if(opt.clip.again) delete ch.vidWant; else ch.vidWant = {t:opt.clip.request, ts:Date.now()}; throw Object.assign(new Error('Așteaptă răspunsul tău'), {name:'AbortError', cancelFrame:true}); }
        if(!pl.requestedExposure || pl.requestedExposure === 'clothed'){ m.vidPlan = pl.clip; opt = {...opt, mediaRequest:[opt.mediaRequest, ...(pl.clip.grab || pl.clip.need.length ? [`She is holding or using this object: ${[pl.clip.grab, ...pl.clip.need].filter(Boolean).join(', ')}`] : [])].filter(Boolean).join('. ')}; }
      }   // 17.15.2 tm.s.scena = performance.now() - tS;
      const standard = standardChatPhoto(c,pl.shot,{chatIdentity:!!(c.photo && !pl.together && !duoBoth && !pl.people?.length),requestedExposure:pl.requestedExposure});
      if(!standard){ const tC = performance.now(); pl = await framePreview(c, ch, m, pl, {spont, target, mode, promised, together, signal:busy.signal}); const dC = performance.now() - tC; if(dC > 300) tm.s.cadru = dC; }
      sceneOpt = await sceneOptOf(c, ch, m, pl, pl.together, standard);
      if(pl.composition) sceneOpt.composition = pl.composition; if(pl.usual) sceneOpt.usualOutfit = true;
      shot = pl.shot; where = pl.where; together = pl.together; asked = pl.asked || []; if(!pl.faceOnly && !isDetailPhoto(shot)) shot = giftDetail(c, shot, where);
      // 9.56: leagă cererea explicită de expunere din ultimele mesaje de fotografia generată, chiar dacă planificatorul a omis-o.
      const requestedExposure = pl.requestedExposure || 'clothed';
      if(pl.requestedExposure) sceneOpt.requestedExposure = requestedExposure;
      if(pl.requestedExposure === 'clothed') {
        if(!isDetailPhoto(shot)) shot = 'PRIORITY OUTFIT: fully clothed. Keep or restore clothing appropriate to the scene. Scene: ' + shot;
      } else if(requestedExposure === 'topless') {
        shot = `PRIORITY OUTFIT: clearly adult fictional character is topless, bare breasts uncovered, no shirt, bra or chest covering; lower-body clothing stays as described. Preserve body-reference bust size and natural proportions. Do not substitute a clothed image. Scene: ${shot}`;
        asked.push('topless, bare breasts visibly uncovered, no shirt or bra');
      } else if(requestedExposure === 'explicit') {
        shot = `PRIORITY OUTFIT: clearly adult fictional character is fully nude; visible external adult genital anatomy is requested, anatomically plausible and non-graphic, with no underwear or covering. This is not a sexual act. Preserve body-reference proportions and the exact requested scene, pose, framing and lighting. Generate only if the selected provider permits this content; never bypass a provider block. Scene: ${shot}`;
        asked.push('fully nude adult anatomy, external genital anatomy visible, non-graphic');
      } else if(requestedExposure === 'full') {
        shot = `PRIORITY OUTFIT: clearly adult fictional character is naturally nude in a non-explicit artistic image, no clothing or underwear; no sexual act. Preserve body-reference proportions. Scene: ${shot}`;
        asked.push('natural non-explicit artistic nudity');
      }
      pjNote(requestedExposure);
      // 14.3: amândouă în aceeași poză (doar scene obișnuite): cealaltă intră ca „partener”, cu poza și fața ei
      if(requestedExposure !== 'clothed' && (duoBoth || together || pl.people?.length)){
        throw Object.assign(new Error('Pentru acest tip de fotografie, cere un cadru solo cu personajul adult.'), {photoKind:'local'});
      }
      if(duoBoth && !together){
        const pp = duoChar(c0, 1 - who);   // 14.4: generarea cu reperele amândurora + verificarea fiecărei fețe
        if(pp && pp.photo && c.photo){ peopleIn = {names:[pp.name], self:true, pid:'duo:' + (pp.id || 1 - who), duo:true};
          remake = fix => duoBothPhoto(c0, who, shot, busy.signal, asked, fix); group = [{name:c.name, c}, {name:pp.name, c:pp}]; edited = await remake(''); }
        else throw Object.assign(new Error('Pentru un cadru cu două personaje, Taifas are nevoie de o poză de profil pentru fiecare.'), {photoKind:'local'});
      }
      // 9.43: o persoană din viața personajului (prietenă, soră, coleg…): aceeași persoană de fiecare dată, alta decât personajul
      else if(pl.people && pl.people.length && S.people !== 'off' && !together){
        const pp = await personFor(c, ch, pl.people[0], busy.signal);
        shot = pl.planned; peopleIn = {names:[pp.name], self:pl.self, pid:pp.id};
        remake = pl.self ? fix => makeScenePhoto(c, shot, busy.signal, {together:true, partner:pp, asked, ...(fix ? {fixNote:fix} : {})}) : fix => otherPhoto(c, pp, shot, busy.signal, asked, fix);
        if(pl.self) group = [{name:c.name, c}, {name:pp.name, blob:pp.blob, box:pp.box, key:'om:' + (pp.id || pp.name), hint:pp.desc}];
        edited = await remake('');
      }
    }
    // 9.92: motorul unic: generarea + garanția + finisarea (și pentru editări și pozele împreună)
    const chatIdentity = !!(c.photo && !together && !sceneOpt.partner && !duoBoth && !peopleIn && !edited);
    const plannedExposure = exposureMode(shot), exposure = sceneOpt.requestedExposure || plannedExposure;
    pjNote(exposure);
    const adultSolo = chatIdentity && plannedExposure !== 'explicit' && (exposure === 'topless' || exposure === 'full');
    if(chatIdentity && exposure === 'clothed'){ const pr = await physRefOf(c, busy.signal).catch(e => (jErr(e,'askPhoto0'),null)); if(!(pr && pr.v.bust) && !framingOf(shot).faceOnly) await bustRefOf(c, busy.signal).catch(e => (jErr(e,'askPhoto0'),null)); }   // 17.16/17.17: fizicul din referințe (o dată pe personaj)
    if(adultSolo){
      await ageLook(c).catch(e => jErr(e,'askPhoto0'));
      if(!clearlyAdultCharacter(c)) throw Object.assign(new Error((looksYoung(c) ? 'Pentru acest cadru, verificarea de siguranță nu a confirmat statutul de adult: în poza de profil personajul pare sub 18 ani. Consultă diagnosticul vârstei din Profil.' : 'Pentru acest cadru trebuie să știu că personajul e adult, dar profilul lui nu are vârsta. Scrie vârsta în Profil → Cum arată (de exemplu: 45 de ani) și cere poza din nou.')),{photoKind:'local'});
    }
    const publishDirect = !together && !sceneOpt.partner && !duoBoth && !peopleIn
      && (adultSolo || exposure === 'clothed' && plannedExposure === 'clothed');
    const verifyIdentity = !publishDirect && (chatIdentity || !!(c.strictIdentity && c.photo && !duoBoth && !peopleIn && !edited));
    const studioDiagnostic = {};
    const renderOpt = {together, asked, mediaRequest:opt.mediaRequest || (!spont ? photoAsk(ch,m) : ''), miss:opt.miss || '', tm, kind:together ? 'together' : 'chat', ...sceneOpt, spont:!!spont,
      verifyIdentity:verifyIdentity && !together && !sceneOpt.partner, sceneWardrobe:true,chatIdentity,publishDirect,usePortraitBody:chatBodyKey(c) === c.photo};
    if(together && !group && S.userPhoto) group = [{name:c.name, c}, {name:S.userName.trim() || 'the user', blob:await DB.get(S.userPhoto).catch(e => (jErr(e,'askPhoto0'),null)), box:S.userBox, key:S.userPhoto, hint:S.userPhys}];
    const finishOpt = {together, tm, kind:'edit', publishDirect,noChar:!!(peopleIn && (!peopleIn.self || peopleIn.duo))};
    const R = edited && remake && exposure === 'clothed' && plannedExposure === 'clothed'   // 17.31: și pozele cu două persoane trec prin verificare (cel mult o refacere)
        ? await anatomyGuard(async fix => finishPerson(c, fix ? await remake(fix) : edited, shot, busy.signal, finishOpt), {shot, people:group ? 2 : 1, signal:busy.signal, cid:c.id, tm, max:1, group, phys:{v:{}, props:drinkProps(photoCleanWords(shot))}})
      : edited ? await finishPerson(c, edited, shot, busy.signal, finishOpt)
      : (publishDirect || together || sceneOpt.partner || duoBoth || peopleIn) && (sceneOpt.requestedExposure || exposureMode(shot)) === 'clothed'
        ? await anatomyGuard(fix => renderPerson(c, shot, busy.signal, fix ? {...renderOpt, fixNote:fix} : renderOpt), {shot, people:together || sceneOpt.partner || duoBoth ? 2 : peopleIn ? 'more than one' : 1, signal:busy.signal, cid:c.id, tm, group, char:chatIdentity ? c : null, opt:renderOpt, phys:chatIdentity ? physCheck(c, framingOf(shot), shot, sceneOpt.usualOutfit) : {v:{}, props:drinkProps(photoCleanWords(shot))}})   // 17.12: garda de anatomie unde poarta obișnuită nu ajungea
        : await renderPerson(c,shot,busy.signal,renderOpt);
    const tVerify = performance.now();
    reviewScene = shot;
    const diagnosticBase = () => ({version:APP_VER,composition:sceneOpt.composition,asked,faceOnly:!!sceneOpt.faceOnly,requestedExposure:sceneOpt.requestedExposure,
      age:canonicalPhotoAge(c),ageSource:photoAgeSource(c),ageDelta:R.lk?.age??null,ageInfo:R.lk?.ageInfo??null,runware:rwImageMeta.get(R.blob)||R.runwareMeta||null,calls:rwCalls.filter(x=>x.i>rwC0).map(({i,...x})=>x)});
    if(!publishDirect && sceneOpt.composition && !chatIdentity) throw Object.assign(new Error('Poza a rămas nepublicată: lipsește portretul necesar verificării cadrului individual.'),{photoKind:'local',reviewBlob:R.blob,photoDiagnostic:{...diagnosticBase(),status:'nepublicată'}});
    if(R.bodyFar?.length) R.lookWarn = [...(R.lookWarn || []), ...R.bodyFar.map(k => k + ' diferit de profil')];   // 17.27
    if(R.groupFar?.length) R.lookWarn = [...(R.lookWarn || []), ...R.groupFar];   // 17.31
    if(group) groupLog({fds:R.fds || [{c, d:R.fd}], groupCmp:R.groupCmp}, 'chat');
    if(R.faceFar != null) R.lookWarn = [...(R.lookWarn || []), 'fața seamănă ' + R.faceFar + '%'];   // 17.28
    if(R.faceSoft?.length) R.lookWarn = [...(R.lookWarn || []), ...R.faceSoft];
    if(R.anatomyLog?.some(x => x.verdict === 'neverificată')) R.lookWarn = [...(R.lookWarn || []), 'poza n-a putut fi verificată'];
    if(R.anatomyLog?.some(x => x.noBody)) R.lookWarn = [...(R.lookWarn || []), 'corpul n-a putut fi comparat cu profilul'];
    let bodyNotice = '';
    if(verifyIdentity){
      try{
        bodyNotice = await verifyStudioPhoto(c,R.blob,shot,busy.signal,{...renderOpt,...(chatIdentity ? {chatBodyRef:R.chatBodyRef} : {}),diagnosticOut:studioDiagnostic,allowBodyUnknown:!chatIdentity,spontaneous:!!spont,compareBust:!together && !sceneOpt.partner && S.imgCheck !== 'off'});
      }catch(error){
        if(error.photoDiagnostic){ const base = diagnosticBase(); error.photoDiagnostic = {...base,...error.photoDiagnostic,runware:error.photoDiagnostic.runware||base.runware,status:'nepublicată'}; }
        throw error;
      }
    }
    if(publishDirect && R.chatBodyRef){
      const {k,pose,source} = R.chatBodyRef;
      Object.assign(studioDiagnostic,{chatBodyRef:{k,pose,source},reference:chatBodyRefLabel(R.chatBodyRef)});
    }
    const ageDiag = {...diagnosticBase(),...studioDiagnostic,anatomy:R.anatomyLog||null,physFail:chatIdentity&&!physRefOk(c)?evalFails.get(c.id)||'':'',status:publishDirect ? 'publicată direct' : 'acceptată automat',face:R.fd??null,faceLimit:idMax(c),body:verifyIdentity ? studioDiagnostic.body : (R.bd??null),bodyLimit:verifyIdentity ? studioDiagnostic.bodyLimit : bodyGate(c),reference:studioDiagnostic.reference || 'corp neverificat',visualStatus:publishDirect ? 'publicare directă' : studioDiagnostic.visualStatus && studioDiagnostic.visualStatus !== 'neapelat' ? studioDiagnostic.visualStatus : R.check ? 'evaluat anterior' : S.imgCheck === 'off' ? 'dezactivat' : !aiReady() ? 'API vizual Anthropic indisponibil' : 'neapelat pentru acest cadru'};
    if(!publishDirect && !together && !duoBoth && !peopleIn && c.photo && ageReviewNeeded(R)){
      ageDiag.status='nepublicată — vârstă aparentă';
      throw Object.assign(new Error('Poza a rămas nepublicată: vârsta aparentă diferă. Verifică manual fotografia.'),{photoKind:'local',photoDiagnostic:ageDiag,reviewBlob:R.blob});
    }
    if(!publishDirect && R.lk?.ageInfo?.reliable===false){ ageDiag.status='acceptată automat — estimare vârstă nesigură (avertisment)'; R.lookWarn=[...(R.lookWarn||[]),'estimare vârstă nesigură']; }
    if(verifyIdentity && studioDiagnostic.visualStatus !== 'evaluat') R.lookWarn=[...(R.lookWarn||[]),'verificare vizuală neconfirmată'];
    const qualityIssue = !publishDirect && !together && !duoBoth && !peopleIn && (sceneOpt.requestedExposure || exposureMode(shot)) === 'clothed' ? ordinaryQualityReview(R.check,shot,chatMediaRules(shot,[...asked,renderOpt.mediaRequest])) : '';
    if(qualityIssue){
      ageDiag.status='nepublicată — '+qualityIssue;
      throw Object.assign(new Error('Poza a rămas nepublicată: '+qualityIssue+'. Verifică manual fotografia.'),{photoKind:'local',photoDiagnostic:ageDiag,reviewBlob:R.blob});
    }
    m.photoDiagnostic=ageDiag;
    if(verifyIdentity) tm.s.verificare = performance.now() - tVerify;
    if(bodyNotice) R.lookWarn = [...(R.lookWarn || []),bodyNotice];
    let {prompt, blob, check, retried, bd, bodyWarn, faceWarn, gen:gdiag} = R; const fin = !!R.fin;
    if(gdiag){ gdiag.tm = {...tm.s, runware:rwCalls.filter(x => x.i > rwC0).reduce((a, x) => a + (x.ms || 0), 0), total:performance.now() - tm.t0}; gdiag.rwc = rwCalls.filter(x => x.i > rwC0).map(({i, ...x}) => x); if(gdiag.mdl === 'Klein 9B') gdiag.mdl = kleinLbl(); }   // 13.3: tot, inclusiv pașii de după (garanția, măsurarea, finisarea)
    if(busy.signal.aborted) throw busy.signal.reason || new DOMException('Oprit','AbortError');
    const k = await saveImg(blob);
    if(m.reviewImg){ await delImg(m.reviewImg).catch(e => jErr(e,'askPhoto0')); delete m.reviewImg; delete m.reviewScene; }
    clearInterval(pT); if(live && live.stage){ live.stage.t = '✅ Gata'; live.stage.pv = 100; const st = $('#msgs .picload .plst'); if(st) st.textContent = '✅ Gata'; pDraw(100); }
    if(target){
      if(!m.imgAlts && m.img) m.imgAlts = [m.img];
      // variantele rămân pe mesaj: le poți compara cu ‹ › și păstra pe cea mai bună (cel mult 5)
      m.imgAlts = m.imgAlts || (m.img ? [m.img] : []);
      m.imgAlts.push(k);
      m.ia = m.imgAlts.length - 1;
    }
    if(peopleIn) m.people = peopleIn; else if(!editLog) delete m.people;
    if(editLog){ m.edits = (m.edits || []).concat(editLog).slice(-10); if(editLog.auto) toast('✏️ Editarea pozei n-a schimbat destul, așa că am făcut-o din nou cu modificarea.', 4000); }   // 9.40
    m.img = k; m.prompt = prompt; m.scene = shot; if(where) m.where = where; if(asked.length) m.asked = asked; else delete m.asked; if(together) m.together = true; else delete m.together; if(check) m.check = check; else delete m.check;
    published = true;
    if(sceneOpt.usualOutfit) m.usualOutfit = true; else delete m.usualOutfit;
    if(sceneOpt.composition) m.photoComposition = sceneOpt.composition; else delete m.photoComposition;
    if(sceneOpt.requestedExposure) m.requestedExposure = sceneOpt.requestedExposure; else delete m.requestedExposure;
    addUsage(c0.id, imgPrice(), 'img'); if(duo){ m.who = who; if(duoBoth) m.duoBoth = true; else delete m.duoBoth; }
    if(R.duoF){ const F = R.duoF, pc = d => d == null ? null : idPct(d); m.duoId = [pc(F.dA), pc(F.dB)]; m.duoNm = R.duoNames; const lo = m.duoId.filter(x => x != null); if(F.n < 2) m.lookWarn = (m.lookWarn || []).concat('nu se văd amândouă fețele'); else if(lo.length && Math.min(...lo) < idPct(idMax(c))) R.faceWarn = Math.min(...lo); } else delete m.duoId;   // 14.4
    if(bd != null) m.bd = Math.round(bd * 1000) / 1000; else delete m.bd;
    if(bodyWarn != null) m.bodyWarn = bodyWarn; else delete m.bodyWarn;   // 9.85 (6)
    if(faceWarn != null) m.faceWarn = faceWarn; else delete m.faceWarn;   // 9.92 (3)
    if(R.lookWarn && R.lookWarn.length) m.lookWarn = R.lookWarn; else delete m.lookWarn; if(R.fidE) m.fidT = R.fidE.t; else delete m.fidT; delete m.isRef;   // 10.0
    if(gdiag){ gdiag.fin = fin; m.gen = gdiag; } else delete m.gen;   // 9.50
    { const day = rwDay(), sp = day.usd - rw0, gn = day.n - rwN0;
      if(sp > 0 && gn > 0){ m.rwCost = Math.round(sp * 1e5) / 1e5; m.rwGens = gn; const P = S.rwPhoto || {n:0, avg:0, gens:0}; P.avg = P.n ? P.avg * .8 + sp * .2 : sp; P.gens = P.n ? P.gens * .8 + gn * .2 : gn; P.n++; S.rwPhoto = P; saveSettings(); } }
    // 9.36: o poză foarte reușită devine reper; personajul fără poză întreagă primește una (o dată, în fundal)
    // 10.0 (F9): o poză reușită devine reper doar dacă o alegi tu („📌 Reper” în vizualizator), nu singură
    if(!publishDirect && !together && !c.referenceAutoOff && !c.kit?.gen) setTimeout(() => kitEnsure(c, {gen:true, toast:true, delay:0}), 1200);
    if(!publishDirect && !together && !duo) whenIdle(() => callFramePre(c.id), 20000, 240e3);   // 12.9: s-a mutat poate în alt loc   // 9.92: pachetul de identitate
    if(S.imgProv === 'worker') setTimeout(() => loadNeurons(lastImgProv !== 'runware'), 1500);   // 9.20: poza a mers pe Runware → fără avertismente Cloudflare
  }catch(e){
    const msg = e.message || '';
    const flag = e.photoKind === 'provider' || isImagePolicyError(e);
    const failure = flag ? 'Furnizorul de imagini a refuzat cererea conform regulilor sale de conținut.' : (msg || 'Eroare tehnică la generarea pozei.');
    if(target && m.img){ if(e.name !== 'AbortError') toast(failure, 4000); }   // poza veche rămâne
    else if(e.name === 'AbortError'){ m.err = 'Oprit.'; if(e.cancelFrame) m._drop = true; }   // 10.1: „Renunță” la cadrul propus: mesajul gol dispare
    else {
      pjKeep = !!(e.deliveryPending && pj.rec.task);   // 17.30: rezultatul poate apărea mai târziu
      const d = e.photoDiagnostic, fmt = n => Number.isFinite(n) ? n.toFixed(3) : '—';
      const visual = n => Number.isFinite(n) ? n + '/10' : '—';
      const details = d ? '\nDiagnostic foto ' + APP_VER + ' · ' + (d.spontaneous ? 'spontană' : 'la cerere')
        + ' · față ' + fmt(d.face) + ' (prag ' + fmt(d.faceLimit) + ')'
        + ' · corp ' + fmt(d.body) + ' (prag ' + fmt(d.bodyLimit) + ', ' + (d.reference || 'corp neverificat') + ')'
        + (d.runware ? ' · Runware '+d.runware.model+' · '+d.runware.refs+' repere · '+d.runware.w+'×'+d.runware.h : '')
        + (d.visualStatus ? ' · verificare vizuală: '+d.visualStatus : '')
        + (Object.hasOwn(d,'visualFace') ? ' · vizual: față ' + visual(d.visualFace) + ', corp ' + visual(d.visualBody) + ', bust ' + visual(d.visualBust) : ' · fără comparație vizuală') : '';
      m.err = failure + details + (pjKeep ? '\nO mai caut la Runware și o pun aici dacă a ieșit.' : '');
      if(d) m.photoDiagnostic={...d,version:APP_VER,status:d.status||'nepublicată'};
      if(!flag && e.reviewBlob && !m.img){ try{ const key=await saveImg(e.reviewBlob); if(m.reviewImg) await delImg(m.reviewImg).catch(e => jErr(e,'askPhoto0')); m.reviewImg=key; m.reviewScene=reviewScene; }catch(storageError){jErr(storageError,'askPhoto0'); m.err += '\nPrevizualizarea nu a putut fi salvată.'; } }
      if(flag) m.errKind = 'flag'; else if(e.photoKind) m.errKind = e.photoKind;
    }
  }
  clearInterval(pT);
  delete m.pendingImg; busy = null; live = null;
  if(m._drop){ delete m._drop; const di = ch.msgs.indexOf(m); if(di >= 0 && !m.img) ch.msgs.splice(di, 1); }
  if(!m.err && !(chat === ch && !$('#vChat').hidden)) c0.unread = (c0.unread || 0) + 1;
  await thumbsOut([m]);   // 17.33
  try{ await saveChat(c0, ch); }finally{ await photoJobClose(pj, pjKeep); }
  if(!$('#vHome').hidden) renderHome();
  if(chat === ch){ setBusyUI(false); renderMsgs(true); if(!m.err && navigator.vibrate) try{ navigator.vibrate(12); }catch(e){jErr(e,'askPhoto0');} }
  else if(!busy && chat) setBusyUI(false);
  return published;
}

// memorie lungă: partea veche a conversației se strânge într-un rezumat
// 9.80 (2): rezumatul de după pauză: tot ce e mai vechi de ultimele 12 mesaje intră în rezumat (Haiku), o singură dată pe pauză
const CTX_KEEP = 12;
async function compactAfterPause(c, ch, idx){
  const upTo = idx - CTX_KEEP, from = ch.sumUpTo || 0;
  if(upTo - from < 8 || !aiReady()) return false;           // prea puțin de rezumat: nu merită
  const u = S.userName.trim() || 'utilizatorul';
  const part = ch.msgs.slice(from, upTo).filter(m => (m.text || m.img) && !m.err && m.role !== 'sys').map(m => spk(m, u, c.name) + ': ' + (m.img && !m.text ? '[poză]' : plain(m.text).slice(0, 600))).join('\n');
  if(!part.trim()) return false;
  const s = await stream('Rezumi conversații. Scrii în română, concis, la persoana a III-a.', [{role:'user', text:
`Rezumatul de până acum:\n${ch.summary || '(niciunul)'}\n\nMesaje noi:\n${part.slice(-24000)}\n\nScrie rezumatul actualizat, cel mult 260 de cuvinte: ce s-a întâmplat, fapte importante despre ${u}, promisiuni și planuri, scena sau subiectul la care ați rămas, cum a evoluat relația dintre ${c.name} și ${u}, felul în care vorbiți unul cu altul.`}], {max:800, cid:c.id, aux:true, tag:'fundal'});
  if(!s || !s.trim() || ch.dead) return false;
  ch.summary = s.trim(); ch.sumUpTo = upTo; delete ch.sumNext; delete ch.sumNextTo; ch.compactAt = Date.now();
  await chatWrite(chatKey(c.id, ch.tid), ch);
  return true;
}
async function summarizeIfNeeded(c, ch){
  const N = ch.msgs.length, from = ch.sumUpTo || 0;
  // 9.3: rezumatul stă la începutul istoricului; fiecare rezumat nou rescrie tot istoricul în cache la 2×.
  //      Se reface din 40 în 40 de mesaje (era 30), cu „to” aliniat la 40, ca să cadă odată cu mutarea ferestrei.
  //      Rezumatul nou se pregătește din timp (ch.sumNext) și intră în istoric abia când fereastra se mută (contextUpTo),
  //      ca rezumatul și fereastra să producă o singură rescriere, nu două.
  if(N - from < 60 || ch._sumBusy || ch.dead || ch.sumNext) return;
  ch._sumBusy = true;
  const to = Math.ceil((from + 1) / 40) * 40;
  const u = S.userName || 'utilizatorul';
  const part = ch.msgs.slice(from, to).filter(m => m.text).map(m => spk(m, u, c.name) + ': ' + m.text).join('\n');
  try{
    const s = await stream('Rezumi conversații. Scrii în română, concis, la persoana a III-a.', [{role:'user', text:
      `Rezumatul de până acum:\n${ch.summary || '(niciunul)'}\n\nMesaje noi:\n${part}\n\nScrie rezumatul actualizat, cel mult 220 de cuvinte: ce s-a întâmplat, fapte importante despre ${u}, promisiuni, cum a evoluat relația dintre ${c.name} și ${u}.`}], {max:700, cid:c.id, aux:true});
    delete ch._sumBusy;
    if(s.trim() && !ch.dead && charById(c.id)){ ch.sumNext = s.trim(); ch.sumNextTo = to; await chatWrite(chatKey(c.id, ch.tid), ch); }
  }catch(e){jErr(e,'summarizeIfNeeded'); /* reîncearcă la mesajul următor */ }
  delete ch._sumBusy;
}

/* acțiuni pe mesaj */
function msgSheet(i){
  const m = chat.msgs[i]; if(!m || m.pending || m.pendingImg) return;
  const me = m.role === 'user';
  const opts = [];
  if(!m.err) opts.push(['↩️', 'Răspunde la mesaj', () => setReply(i)]);
  if(!m.err) opts.push(['❤️', m.react ? 'Schimbă reacția' : 'Reacționează', () => setTimeout(() => reactPicker(i), 50)]);
  if((m.mem || []).length) opts.push(['🧠', 'Ce și-a amintit', () => setTimeout(() => openSheet(`<h4>🧠 Ce și-a amintit</h4><div class="pad"><ul class="facts">${m.mem.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul><p class="hint">Amintirile pe care aplicația i le-a pus la îndemână pentru răspunsul ăsta. Poate să nu le fi folosit pe toate.</p></div>`), 60)]);   // 17.22
  if(m.text && me && !m.err) opts.push(['📌', 'Ține minte asta', async () => { const c = cur, t = plain(stripMood(m.text)).replace(/\s+/g, ' ').trim().slice(0, 220); if(!t) return; window.TaifasMemory.add(c, [{t:`${S.userName.trim() || 'El'} ți-a spus: „${t}”`, pin:true}]); await saveChars(); toast(`📌 ${c.name} ține minte asta mereu.`); }]);
  if(m.text) opts.push(['📋', 'Copiază', () => { navigator.clipboard?.writeText(m.text); toast('Copiat'); }]);
  if(m.text && !me) opts.push(['🔊', 'Citește cu voce', () => say(m.text, m)]);
  if(m.text && !me && learnOn(cur)) opts.push(['🔤', m.tr ? (m.trOn ? 'Ascunde traducerea' : 'Arată traducerea') : 'Tradu în română', () => translateMsg(m)]);
  if(m.text && !busy) opts.push(['✏️', me ? 'Editează și retrimite' : 'Editează', () => editMsg(i)]);
  if(m.img && !m.vid && !me && !busy && S.imgProv !== 'none') opts.push(['✏️', 'Modifică poza', () => setTimeout(() => editPhotoSheet(i), 50)]);   // 9.40
  if(m.img && !m.vid && !me && !busy && S.imgProv !== 'none'){ opts.push(['🎲', 'Altă variantă (aceeași scenă)…', () => setTimeout(() => rejectSheet(m), 60)]); opts.push(['🔄', 'Altă poză (altă scenă)', () => askPhoto(false, m, 'new')]); }
  if(m.img && m.scene && !me) opts.push(['📝', 'Ce scenă a ales', () => openSheet(`<h4>Scena pozei</h4><div class="pad">${m.where ? `<p class="wline">📍 ${esc([m.where.room && m.where.room !== 'other' ? (ROOM_RO[m.where.room] || m.where.room) : m.where.place, m.where.position].filter(Boolean).join(' · '))}${m.where.outfit ? '<br>👗 ' + esc(m.where.outfit) : ''}</p>` : ''}${m.asked && m.asked.length ? `<p class="wline">🙋 Ai cerut: ${esc(m.asked.join(' · '))}</p>` : ''}${m.people ? `<p class="wline">👥 În poză: ${esc(m.people.names.join(', '))}${m.people.self ? ' și ' + esc(cur.name) : ' (fără ' + esc(cur.name) + ')'}</p>` : ''}${(m.edits || []).length ? `<p class="wline">✏️ Modificări: ${esc(m.edits.map(x => x.t).join(' → '))}</p>` : ''}<p style="color:var(--tx2);line-height:1.5">${esc(m.scene)}</p>${m.check ? `<p class="hint">Verificare: ${m.check.d !== undefined ? '🧬 ' + (m.check.d != null ? idPct(m.check.d) + '% · ' + idLabel(m.check.d) : 'fața nu se vede') : 'seamănă ' + m.check.face + '/10'} · scena ${m.check.scene ?? '?'}/10 · încadrarea ${m.check.framing ?? '?'}/10${m.check.hair != null ? ' · părul ' + m.check.hair + '/10' : ''}${m.check.marks != null ? ' · semnele ' + m.check.marks + '/10' : ''}${m.check.body != null ? ' · corpul ' + m.check.body + '/10' : ''}${m.check.asked != null ? ' · ce ai cerut ' + m.check.asked + '/10' + (m.check.missing ? ' (lipsea: ' + esc(m.check.missing.join(', ')) + ')' : '') : ''}${m.check.expr != null ? ' · expresia ' + m.check.expr + '/10' : ''}${m.rwCost ? '<br>💵 Runware: ' + usd4(m.rwCost) + ' (' + m.rwGens + ' ' + (m.rwGens === 1 ? 'generare' : 'generări') + ')' : ''}${m.bd != null ? '<br>🧍 silueta (telefon): ' + Math.max(0, Math.round(100 - m.bd * 250)) + '% față de poza întreagă' : ''}${m.cands && m.cands.length > 1 ? '<br>🎯 aleasă din ' + m.cands.length + ': ' + m.cands.map(d => d == null ? '?' : idPct(d) + '%').join(' · ') : ''}</p>` : ''}${m.gen ? genDiagHTML(m) : ''}</div>`)]);
  if(m.vidJob && !me && !m.vidPending) opts.push(['🎬', 'Recuperează video-ul din Runware', () => recoverChatVideo(cur, chat, m)]);
  else if(m.img && !me && !busy && vidReady() && !m.vidPending) opts.push(['🎬', m.vid ? 'Refă video-ul' : 'Animează (video scurt)', () => vidMake(cur, chat, m, '')]);   // 13.5
  if(m.vid && !busy && !m.vidPending && !m.vidJob) opts.push(['✏️', 'Modifică video-ul', () => setTimeout(() => editVideoSheet(cur, chat, m), 50)]);
  if((m.vidAlts || []).length && !m.vidPending) opts.push(['🔁', m.vidAlts.length === 1 ? 'Celălalt clip' : `Celelalte clipuri (${m.vidAlts.length})`, () => clipSwap(cur, chat, m).catch(e => jErr(e,'clipSwap'))]);   // 17.39
  if(m.vid && m.vidChk) opts.push(['🔎', 'Cum a ieșit video-ul', () => setTimeout(() => clipInfoSheet(m), 60)]);   // 13.8 (2)
  if(m.vid) opts.push(['💾', 'Salvează video-ul în telefon', () => vidSave(m.vid)]);
  if(m.img) opts.push(['💾', 'Salvează poza în telefon', () => saveImage(m.img)]);
  if(m.img && canShareFiles()) opts.push(['↗️', 'Trimite poza în altă aplicație', () => shareImage(m.img)]);
  if(m.img && !me) opts.push(['🖼️', 'Fă-o poză de profil', async () => {
    const c = cur, b = await DB.get(m.img); if(!b) return;
    if(viProtected(c,c.photo)){toast('Deblochează identitatea înainte de schimbarea portretului.');return;}
    const old = c.photo; c.photo = await saveImg(b); await saveChars(); await delPhotoIfUnused(c, old);   // copie proprie: poza din chat rămâne
    toast('Poză de profil schimbată'); openChat(c.id, false); }]);
  if(!busy) opts.push(['🗑️', 'Șterge mesajul', async () => { const c = cur; chat.msgs.splice(i, 1); cutAt(chat, i); await purgeMsg(m, c); await saveChat(); renderMsgs(); }, 'dan']);
  if(!busy && i < chat.msgs.length - 1) opts.push(['⤺', 'Șterge tot de aici în jos', async () => { const c = cur; const gone = chat.msgs.splice(i); cutAt(chat, i); for(const x of gone) await purgeMsg(x, c); await saveChat(); renderMsgs(); }, 'dan']);
  sheet(opts);
}
/* ───────── 9.40: ✏️ Modifică poza (ca la Botify) ─────────
   Pe orice poză primită: scrii ce schimbi (ținuta, locul, poziția, expresia, părul, încadrarea, lumina…). Două feluri:
   „✂️ Doar ce scriu”: poza de acum e editată (imaginea 1) cu fața personajului ca reper (imaginea 2); se schimbă doar ce ceri.
   „🎬 Poză nouă cu schimbarea”: descrierea scenei e rescrisă cu schimbarea și poza se face din nou, prin motorul de identitate.
   Rezultatul intră ca variantă nouă a pozei (‹ ›); fața e măsurată în telefon (retuș dacă s-a îndepărtat), iar verificarea
   punctează dacă schimbarea cerută se vede (altfel încă o încercare). Regulile de siguranță ale aplicației rămân aceleași. */
const PE_CHIPS = [['👗 Ținuta', 'poartă '], ['📍 Locul', 'să fie în '], ['🧍 Poziția', 'poziția: '], ['😊 Expresia', 'expresia: '], ['💇 Părul', 'părul: '], ['📸 Încadrarea', 'încadrarea: '], ['🌅 Lumina', 'lumina: ']];
/* 9.41: „Modifică poza” refăcut. În 9.40, „✂️ Doar ce scriu” cerea generatorului să editeze poza păstrând tot „exact”, iar FLUX.2 klein
   întorcea des practic aceeași poză (ca la „Ajustează” în 9.29). Acum: (1) scrii liber ce schimbi și/sau folosești opțiunile din creator
   (ținută, păr, siluetă, bust, înălțime + butoanele de corp); (2) poza se face din nou prin motorul de identitate, cu scena rescrisă
   cu schimbarea și cu corpul nou scris explicit; (3) „Păstrează compoziția” încearcă întâi editarea pozei de acum, iar dacă telefonul
   vede că n-a ieșit aproape nimic diferit (`imgDiff`), trece singur pe poza nouă; (4) corpul schimbat poate rămâne și pentru personaj. */
const bodyOf = c => { const z = c && c.appZones && c.appZones.body ? c.appZones.body : {}; return {...crEmptyZ().body, ...z}; };
const bodySame = (a, b) => Object.keys({...a, ...b}).every(k => String(a[k] || '') === String(b[k] || ''));
async function editPhotoSheet(i){
  const m = chat.msgs[i]; if(!m || !m.img || m.role !== 'ai' || busy) return;
  if(m.vid) return editVideoSheet(cur, chat, m);
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări.'); return; }
  const c = cur, b0 = await DB.get(m.img).catch(e => (jErr(e,'editPhotoSheet'),null)), url = b0 ? URL.createObjectURL(b0) : '';
  const B0 = bodyOf(c), Z = {zones:{}, body:{...B0}};
  openSheet(`<h4>✏️ Modifică poza</h4><div class="pad">
    <div class="pedit">${url ? `<img src="${url}" alt="">` : ''}<div>
      <textarea id="peTxt" rows="3" maxlength="400" placeholder="Scrie liber ce schimbi: ex. rochie roșie scurtă și cercei mari, zâmbește, pe balcon la apus, de aproape"></textarea></div></div>
    <label style="margin-top:8px">Tipul fotografiei</label>
    <div class="chipset" id="peExposure">
      <button type="button" data-exposure="clothed">👗 Îmbrăcată</button>
      <button type="button" data-exposure="topless">🔝 Topless</button>
      <button type="button" data-exposure="artistic-nude">🧍 Nuditate artistică</button>
      <button type="button" data-exposure="explicit-nude">🔞 Nuditate anatomică (adulți)</button>
      <button type="button" data-exposure="intimate">❤️ Poziție intimă</button>
    </div>
    <small style="display:block;color:var(--tx3);margin:4px 0 8px">Selectarea adaugă instrucțiuni clare la regenerare. Rezultatul depinde de modelul și furnizorul de imagini.</small>
    <div class="chipset" id="peChips">${PE_CHIPS.map(([l, q]) => `<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join('')}</div>
    <div class="chipset adj" id="peAdj">${adjChipsHTML(false)}</div>
    <details class="crzones" id="peBodyW"><summary>🧍 Corpul <small id="peBodySum">siluetă, trunchi, partea de jos, piele</small></summary><div id="peBody"></div></details>
    <label class="chk" id="peKeepW"><input type="checkbox" id="peKeep" checked> Păstrează compoziția pozei (același loc, cadru și poziție, dacă se poate)</label>
    <label class="chk" id="pePersistW" hidden><input type="checkbox" id="pePersist"> 🧍 Corpul nou rămâne pentru ${esc(c.name)} (și în pozele următoare)</label>
    ${(m.edits || []).length ? `<div class="chipset" id="peLast"><small style="width:100%;color:var(--tx3)">Ultimele modificări:</small>${m.edits.slice(-3).reverse().map(x => `<button type="button" data-l="${esc(x.t)}">↺ ${esc(x.t.slice(0, 40))}</button>`).join('')}</div>` : ''}
    <div class="btns"><button class="btn pri" id="peGo">✏️ Modifică</button></div></div>`);
  const sync = () => {   // 9.86: editorul de corp pe grupuri, cu ce schimbi
    const n = bodyChanges(B0, Z.body).length, ch = n > 0; $('#pePersistW').hidden = !ch;
    $('#peBodySum').textContent = ch ? `✏️ ${n} ${n === 1 ? 'schimbare' : 'schimbări'}` : 'siluetă, trunchi, partea de jos, piele';
    $('#peKeepW').style.opacity = ch ? '.5' : ''; $('#peKeep').disabled = ch;   // corp schimbat: poza se face din nou
  };
  const drawB = bodyEdBind($('#peBody'), Z.body, B0, sync, 'peH');
  drawB(); sync();
  $('#peExposure').onclick = e => {
    const bt = e.target.closest('[data-exposure]'); if(!bt) return;
    $('#peExposure').querySelectorAll('[data-exposure]').forEach(x => x.classList.toggle('on', x === bt));
    const instructions = {
      clothed: 'Keep the character fully clothed in an ordinary outfit; no nudity.',
      topless: 'The clearly adult fictional character is topless: bare breasts uncovered, no shirt or bra; keep lower-body clothing exactly as described. Preserve the body reference proportions and bust size.',
      'artistic-nude': 'The clearly adult fictional character is naturally nude in a non-explicit artistic image; no sexual act. Preserve the body reference proportions and bust size. Use only if allowed by the selected image provider.',
      'explicit-nude': 'The fictional character is clearly an adult (18+), fully nude, with visible external genital anatomy; anatomically plausible and non-graphic, no sexual act. Preserve identity, body proportions, pose and scene. Generate only if the selected image provider explicitly permits this content; do not bypass provider moderation.',
      intimate: 'The clearly adult fictional character is in a consensual, sensual intimate pose (for example close embrace, kissing, cuddling or reclining close); keep it non-graphic and use only within the selected image provider’s rules.'
    };
    const t = $('#peTxt'); t.value = (t.value.trim() ? t.value.trim() + '; ' : '') + instructions[bt.dataset.exposure];
    t.focus();
  };
  $('#peChips').onclick = e => { const bt = e.target.closest('[data-q]'); if(!bt) return; const t = $('#peTxt'); t.value = (t.value.trim() ? t.value.trim() + '; ' : '') + bt.dataset.q; t.focus(); };
  $('#peAdj').onclick = e => {
    const bt = e.target.closest('[data-adj]'); if(!bt) return; const v = bt.dataset.adj, op = CR_ADJ_OPS.find(x => x[0] === v);
    if(op){ op[1](Z); $('#peBodyW').open = true; drawB(); sync(); toast('🧍 ' + bt.textContent.trim() + ': schimbat la Corpul', 1800); return; }   // corpul: pe butoane, exact
    const t = $('#peTxt'); t.value = (t.value.trim() ? t.value.trim() + '; ' : '') + v; bt.classList.add('on');
  };
  if($('#peLast')) $('#peLast').onclick = e => { const bt = e.target.closest('[data-l]'); if(bt) $('#peTxt').value = bt.dataset.l; };
  $('#peGo').onclick = () => {
    const ro = $('#peTxt').value.trim().replace(/[;:\s]+$/, ''), bodyCh = !bodySame(Z.body, B0);
    if(ro.length < 3 && !bodyCh){ toast('Scrie ce schimbi sau alege o opțiune.'); return; }
    if(CR_MINOR.test(ro)){ toast('Personajele din Taifas sunt adulte.'); return; }
    const E = {ro, kind: bodyCh || !$('#peKeep').checked ? 'scene' : 'edit', body: bodyCh ? {...Z.body} : null, persist: bodyCh && $('#pePersist').checked};
    closeSheet(); if(url) URL.revokeObjectURL(url);
    askPhoto(false, m, 'edit', {edit:E});
  };
}
// cât de diferite sunt două poze (0 = identice; ~0,02 = aproape la fel; 0,08+ = schimbare clară), măsurat pe 48×64, în telefon
async function imgDiff(a, b){
  const px = async bl => { const u = URL.createObjectURL(bl); try{ const im = await loadImgEl(u), cv = document.createElement('canvas'); cv.width = 48; cv.height = 64; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 48, 64); return g.getImageData(0, 0, 48, 64).data; } finally { URL.revokeObjectURL(u); } };
  try{ const x = await px(a), y = await px(b); let d = 0; for(let i = 0; i < x.length; i += 4) d += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]); return d / (x.length / 4 * 3 * 255); }
  catch(e){jErr(e,'imgDiff'); return null; }
}
// corpul nou, scris peste „Cum arată” (EN pentru generator, RO pentru profil)
const physWithBody = (txt, line, lead) => { const t = String(txt || '').replace(new RegExp('(^|[.;]\\s*)' + lead + ':[^.;]*[.;]?\\s*', 'i'), '$1').trim(); return (lead + ': ' + line + (t ? (lead === 'Body' ? '. ' : '; ') + t : '')).slice(0, 700); };
// cererea (română) → instrucțiunea în engleză + descrierea scenei rescrisă cu schimbarea
async function editPlan(c, scene, ro, signal){
  try{
    const j = await crAskJSON('You turn photo-change requests into English for an image generator. Answer with JSON only.',
`Current photo description: "${String(scene || '(not available)').slice(0, 900)}"
The user wants this change (Romanian): "${ro}"
Return JSON: {"en":"the change as one short, precise English instruction, keeping every detail the user gave (colors, items, place, pose, expression)","shot":"the full photo description rewritten with the change applied and everything else kept the same, 50-90 words"}`, 700);
    const en = String(j.en || '').trim(), shot = String(j.shot || '').trim();
    if(en) return {en:en.slice(0, 400), shot:(shot || [scene, en].filter(Boolean).join('. ')).slice(0, 1200)};
  }catch(e){ if(e.name === 'AbortError') throw e; }
  return {en:ro, shot:[scene, ro].filter(Boolean).join('. ')};
}
async function imgSize(blob){
  const u = URL.createObjectURL(blob);
  try{ const im = await loadImgEl(u), k = 1024 / Math.max(im.naturalWidth, im.naturalHeight), r = v => Math.max(256, Math.round(v * k / 16) * 16); return r(im.naturalWidth) + 'x' + r(im.naturalHeight); }
  catch(e){jErr(e,'imgSize'); return S.wkSize || '768x1024'; } finally { URL.revokeObjectURL(u); }
}
async function editPhoto(c, base, en, signal, asked, shot){
  pstage(signal, '✏️ Modifică poza', 40);
  let R = null; try{ R = c.photo ? await idRefs(c) : null; }catch(e){jErr(e,'editPhoto');}
  const st = c.stil || 'photo', size = await imgSize(base), model = S.wkChat || 'ancorat';
  const dressed = st === 'photo' && exposureMode(shot) === 'clothed' && exposureMode(en) === 'clothed';   // 17.45: pozele îmbrăcate spun și ce rămâne la fel, corpul întâi
  const rest = how => dressed ? `Everything the change does not mention stays exactly ${how}: the body with the same width and proportions next to the head, the clothes, the pose, the place, the light and the camera angle.` : 'Keep the same place and camera angle where possible.';
  const rest0 = dressed ? 'Keep the same person (same face and identity). ' + rest('the same') : 'Keep the same person (same face and identity) and, where possible, the same place and camera angle.';
  const mk = fix => {
    const p2 = `${stilLead(st)}Edit image 1. Required change, clearly visible in the result: ${en}.${fix ? ' Make sure: ' + fix + '.' : ''} Image 2 shows the face of this same person: keep that face and identity (face shape, eyes, nose, lips, skin, age). ${rest('as in image 1')} ${STIL_TAG[st]}`;
    const p1 = `${stilLead(st)}Edit this photo. Required change, clearly visible in the result: ${en}.${fix ? ' Make sure: ' + fix + '.' : ''} ${rest0} ${STIL_TAG[st]}`;
    return {p2, p1};
  };
  const gen = async fix => {
    if(useF3()){   // 9.43: FLUX 3 e făcut pentru editări: țintă + stare finală + ce rămâne neschimbat (după ghidul lor)
      const p3 = `${stilLead(st)}Change only this in image 1: ${en}.${fix ? ' Make sure: ' + fix + '.' : ''} Keep her face exactly as in image 2 (face shape, eyes, nose, lips, skin tone and texture), and keep everything else in image 1 unchanged: her body and proportions, the other clothes, the room, the pose, the framing and the lighting. ${STIL_TAG[st]}`;
      return {prompt:p3, blob:await f3Image(p3, [base, R && R.face], size, signal)};
    }
    const {p2, p1} = mk(fix); return {prompt:p2, blob:await genImage(p2, base, signal, R && R.face, {model, force:{two:!!(R && R.face), px:1024}, px1:1024, size, p1, why:'editare'})}; };
  const polish = async x => {   // fața: dacă s-a îndepărtat de personaj, retușul obișnuit (doar dacă iese mai aproape)
    if(!c.photo || st !== 'photo' || useF3()) return x;
    const lf = await localFace(x.blob, c); x.fd = lf.d;
    if(lf.d != null && lf.d > ID_MAX){ try{ const r = await retouchBest(c, x.blob, signal, model, shot, 'retus'); if(r && r.used){ x.blob = r.blob; x.fd = r.d; } }catch(e){ if(e.name === 'AbortError') throw e; } }
    return x;
  };
  let a = await polish(await gen(''));
  if(dressed && c.photo && !physChangeAsked(en).has('build')) try{   // 17.45: modificarea n-are voie să lățească corpul
    const s0 = await frameSig(base), q = s0 ? frameRatio(await frameSig(a.blob), s0) : null;
    if(q > 1.1){ const y = await polish(await gen('the figure is as narrow as in image 1 next to the head: the same shoulders, arms, ribcage and waist')), q2 = frameRatio(await frameSig(y.blob), s0); if(q2 != null && q2 < q - .03 && (y.fd == null || a.fd == null || y.fd <= a.fd + .05)) a = y; }
  }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'editPhoto'); }
  if(S.imgCheck === 'off' || !aiReady()) return a;
  try{ a.check = await checkPhoto(c, a.blob, shot, signal, false, asked); }catch(e){ if(e.name === 'AbortError') throw e; return a; }
  if(!(a.check && a.check.asked != null && a.check.asked < 7)) return a;
  let b; try{ b = await polish(await gen((a.check.missing || []).join(', ') || en)); b.check = await checkPhoto(c, b.blob, shot, signal, false, asked); }catch(e){ if(e.name === 'AbortError') throw e; return a; }
  const sc = x => x && x.check ? (x.check.asked ?? 5) * 2 + (x.check.face ?? 5) + (x.check.body ?? 6) * .6 : 0;
  const best = sc(b) > sc(a) ? b : a; best.retried = true; return best;
}
/* ───────── 9.43: 👥 oamenii din viața personajului ─────────
   Când ceri o poză cu cineva despre care vorbește personajul (sora, o prietenă, un coleg), planificatorul o spune („people”, „self”).
   Persoana primește o fișă a ei (c.people): aspect inventat o dată, coerent cu ce s-a spus în conversație și CLAR diferit de
   personaj, plus un portret făcut o dată, care devine reperul ei; data viitoare e aceeași persoană. Dacă e un alt personaj din
   aplicație (după nume), se folosește poza lui. Telefonul verifică să nu semene cu personajul (altfel o reface). Doar adulți,
   îmbrăcați, poze obișnuite. Fișele se văd și se șterg din profil (👥). */
const pnormRaw = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const pnormMemo = new Map();   // 17.9: același text se normalizează o singură dată (funcție pură; se apela de sute de ori la fiecare replică)
const pnorm = x => { const k = String(x || ''); let v = pnormMemo.get(k); if(v === undefined){ v = pnormRaw(k); if(k.length < 4000){ if(pnormMemo.size > 3000) pnormMemo.clear(); pnormMemo.set(k, v); } } return v; };
async function savedPhotoPerson(c, pid){
  if(!pid || typeof pid !== 'string') return null;
  const app = pid.startsWith('app:') ? charById(pid.slice(4)) : null;
  const rec = app ? null : (c.people || []).find(x => x.id === pid);
  const key = app?.photo || rec?.img;
  if(!key) return null;
  const blob = await DB.get(key).catch(e => (jErr(e,'savedPhotoPerson'),null));
  if(!blob) return null;
  const id = app ? await identityOf(app).catch(e => (jErr(e,'savedPhotoPerson'),null)) : null;
  return {id:pid, name:app?.name || rec?.name || rec?.relation, blob, box:app ? (id && !id.none ? id : null) : rec.box || null, desc:app ? app.physEn || app.look || '' : rec.desc};
}
async function personFor(c, ch, p, signal){
  const nm = pnorm(p.name), rl = pnorm(p.relation);
  const app = nm && chars.find(x => x.id !== c.id && pnorm(x.name) === nm && x.photo);
  if(app){ const b = await DB.get(app.photo).catch(e => (jErr(e,'personFor'),null)); if(b){ let box = null; try{ const id2 = await identityOf(app); box = id2 && !id2.none ? id2 : null; }catch(e){jErr(e,'personFor');} return {id:'app:' + app.id, name:app.name, blob:b, box, desc:app.physEn || app.look || ''}; } }
  c.people = c.people || [];
  let rec = c.people.find(x => (nm && pnorm(x.name) === nm) || (!nm && rl && pnorm(x.relation) === rl) || (nm && rl && !x.name && pnorm(x.relation) === rl));
  if(rec && rec.img){ const b = await DB.get(rec.img).catch(e => (jErr(e,'personFor'),null)); if(b){ if(nm && !rec.name){ rec.name = p.name; saveChars(); } return {id:rec.id, name:rec.name || rec.relation, blob:b, box:rec.box || null, desc:rec.desc}; } }
  if(CR_MINOR.test(p.relation + ' ' + p.look + ' ' + p.name)) throw new Error('Nu fac poze cu minori.');
  pstage(signal, '👥 Își amintește cum arată ' + (p.name || p.relation || 'persoana'), 30);
  const u = S.userName.trim() || 'utilizatorul', recent = ch.msgs.filter(x => x.text && !x.err).slice(-30).map(x => spk(x, u, c.name) + ': ' + plain(x.text).slice(0, 300)).join('\n');
  let j = {};
  try{ j = await crAskJSON('You design the look of a secondary person in a story, for an image generator. Answer with JSON only.',
`Main character: ${c.name}. Her/his look (the new person must look CLEARLY DIFFERENT: different face shape, different hair color or texture, different features): ${(c.physEn || c.look || '').slice(0, 500)}
The person to design: ${p.name || '(no name)'}${p.relation ? ', ' + p.relation : ''}. What the conversation says about their look: ${p.look || 'nothing'}.
Conversation (Romanian):
${recent.slice(-3000)}
Keep everything the conversation says; invent the rest, plausible for the relation and the character's world. The person must be an adult (18+); if the conversation clearly says it is a child, set "age" to that age.
JSON: {"name":"the name (or a fitting Romanian first name if none)","gender":"woman|man","age":30,"look":"English, 40-70 words: apparent age, face shape, eyes, nose, lips, skin tone, hair (color, length, texture, style), build and height, usual clothing style","ro":"the same in Romanian, max 30 words"}`, 700); }
  catch(e){ if(e.name === 'AbortError') throw e; }
  const age = Math.round(+j.age || 30);
  if(age < 18 || CR_MINOR.test(String(j.look || '') + ' ' + String(j.ro || ''))) throw new Error('Nu fac poze cu minori.');
  const name = String(p.name || j.name || p.relation || 'persoana').trim().slice(0, 40);
  const desc = faraLiniute(String(j.look || p.look || `an adult ${j.gender || 'person'}`).trim()).slice(0, 600);
  pstage(signal, '👥 Îi face portretul lui ' + name + ' (o singură dată)', 45);
  const pp = `Head and shoulders portrait photo of ${name}, ${desc}. Clearly an adult. Looking at the camera, natural relaxed expression, plain softly lit indoor background, real unedited smartphone photo, natural skin texture. ${STIL_TAG[c.stil || 'photo']}`;
  const gen1 = async extra => useF3() ? await f3Image(pp + extra, [], '768x1024', signal, 'quiet') : await genImage(pp + extra, null, signal, null, {model:S.wkChat || 'ancorat', size:'768x1024', quiet:true, why:'oameni'});
  let b = await gen1(''); addUsage(c.id, imgPrice(), 'img', null, 'oameni');
  const tooClose = async bl => { const d = (await localFace(bl, c)).d; return d != null && d < .5; };
  if(await tooClose(b)){ b = await gen1(` This person must look clearly different from ${c.name}: a different face shape, different eyes and nose, different hair.`); addUsage(c.id, imgPrice(), 'img', null, 'oameni'); }
  try{ if(b.type === 'image/png') b = await toJpeg(b, 1024, .9); }catch(e){jErr(e,'personFor');}
  let box = null; try{ const fs = await faceDescs(b); if(fs.length){ const f = fs.sort((x, y) => y.a - x.a)[0]; box = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}; } }catch(e){jErr(e,'personFor');}
  const img = await saveImg(b);
  if(rec){ rec.img = img; rec.desc = desc; rec.box = box; if(j.ro) rec.ro = faraLiniute(String(j.ro)).slice(0, 220); }
  else { rec = {id:uid(), name, relation:p.relation || '', desc, ro:faraLiniute(String(j.ro || '')).slice(0, 220), img, box, ts:Date.now()}; c.people.push(rec); }
  while(c.people.length > 12){ const old = c.people.shift(); if(old.img) delImg(old.img).catch(e => jErr(e,'personFor')); }
  await saveChars();
  return {id:rec.id, name:rec.name, blob:b, box, desc};
}
// poza doar cu cealaltă persoană (fără personaj): portretul ei e reperul feței; verificare că nu seamănă cu personajul
async function otherPhoto(c, pp, shot, signal, asked, fixNote = ''){
  const st = c.stil || 'photo', fr = framingOf(shot), face = await cropFace(pp.blob, pp.box || null);
  const prompt = `${stilLead(st)}${asked && asked.length ? `REQUESTED, must be clearly visible: ${asked.join('; ')}. ` : ''}${stilFrame(st, fr.p)}. ${requestScene(shot)}. The reference image is a close-up of ${pp.name}'s face: keep exactly this face and identity. ${pp.name}: ${pp.desc}. This photo shows ${pp.name}, not ${c.name}. An adult, fully clothed, ordinary everyday photo. ${st === 'photo' ? REQUEST_STYLE : STIL_TAG[st]}`;
  const gen = async extra => useF3() ? await f3Image(prompt + extra, [face], S.wkSize, signal) : await genImage(prompt + extra, face, signal, null, {model:S.wkChat || 'ancorat', force:{two:false, px:512}, p1:prompt + extra, why:'oameni'});
  let blob = await gen(fixNote ? ' Most important: ' + fixNote : '');
  const d = (await localFace(blob, c)).d;
  if(d != null && d < .45){ pstage(signal, '👥 Semăna cu ' + c.name + ', o reface', 80); blob = await gen(` ${pp.name} looks clearly different from ${c.name}.`); addUsage(c.id, imgPrice(), 'img', null, 'oameni'); }
  return {prompt, blob};
}
function drawPeople(c, box){
  const list = c.people || []; if(!list.length || !box) return;
  box.insertAdjacentHTML('beforeend', `<div class="refbox"><b>👥 Oamenii din viața lui ${esc(c.name)}</b><small>Aspectul lor e inventat o dată, din conversație, și rămâne același în poze. Le poți refăcea portretul sau îi poți șterge.</small>
    <div class="ppl">${list.map(x => `<div class="pplr" data-pid="${esc(x.id)}"><img data-k="${esc(x.img || '')}" data-t="s" alt=""><div><b>${esc(x.name || x.relation)}</b><small>${esc([x.relation, x.ro].filter(Boolean).join(' · '))}</small></div><button type="button" class="btn sm" data-pre="${esc(x.id)}">↻</button><button type="button" class="btn sm" data-pdel="${esc(x.id)}">✕</button></div>`).join('')}</div></div>`);
  const el = box.lastElementChild; hydrate(el);
  el.onclick = async e => {
    const del = e.target.closest('[data-pdel]'), re = e.target.closest('[data-pre]'); if(!del && !re) return;
    const id = (del || re).dataset[del ? 'pdel' : 'pre'], i = c.people.findIndex(x => x.id === id); if(i < 0) return;
    const x = c.people[i];
    if(del){ c.people.splice(i, 1); if(x.img) delImg(x.img).catch(e => jErr(e,'drawPeople')); await saveChars(); el.remove(); drawPeople(c, box); return; }
    if(x.img) delImg(x.img).catch(e => jErr(e,'drawPeople')); delete x.img; re.disabled = true; re.innerHTML = '<span class="spin"></span>';
    try{ await personFor(c, chat || {msgs:[]}, {name:x.name, relation:x.relation, look:''}, null); toast('↻ Portret nou pentru ' + (x.name || x.relation)); }catch(err){ toast(err.message, 3500); }
    el.remove(); drawPeople(c, box);
  };
}
function rephotoMenu(i){
  const m = chat.msgs[i]; if(!m || busy) return;
  if(m.vid) return editVideoSheet(cur, chat, m);
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări.'); return; }
  sheet([['✏️', 'Modifică poza (scrii ce schimbi)', () => setTimeout(() => editPhotoSheet(i), 50)], ['🎲', 'Altă variantă, aceeași scenă…', () => setTimeout(() => rejectSheet(m), 60)], ['🔄', 'Altă poză, altă scenă', () => askPhoto(false, m, 'new')]]);
}
// trecerea între alternative: fiecare își păstrează felul ei (vocal / tăiat)
function setAlt(m, k){
  m.alt = Math.max(0, Math.min(m.alts.length - 1, k)); m.text = m.alts[m.alt]; delete m.err;
  const a = (m.am || {})[m.alt];
  if(a){ if(a.voice) m.voice = true; else delete m.voice; if(a.cut) m.cut = a.cut; else delete m.cut; }
  if(m.role === 'ai'){ if(a && a.re) m.reply = a.re; else delete m.reply; }   // 9.31: citatul ține de varianta aleasă
}
function retry(i){
  const m = chat.msgs[i];
  if(m.alts && m.alts.length > 1){ m.alts.pop(); setAlt(m, m.alts.length - 1); reply(m); return; }
  const wasPhoto = !m.alts, note = m.note, cont = m.cont;
  chat.msgs.splice(i, 1);
  wasPhoto ? askPhoto() : reply(null, cont ? {cont:true} : note ? {pro:true, note} : {});
}
function editMsg(i){
  const m = chat.msgs[i];
  openSheet(`<h4>Editează mesajul</h4><div class="pad"><textarea id="shTxt">${esc(m.text)}</textarea>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="shOk">${m.role === 'user' ? 'Retrimite' : 'Salvează'}</button></div></div>`);
  $('#shOk').onclick = async () => {
    const t = $('#shTxt').value.trim(); if(!t) return;
    closeSheet();
    if(m.role === 'user'){ m.text = t; const c = cur, ch = chat, gone = ch.msgs.splice(i + 1); cutAt(ch, i); const kept = keepPics(c, gone); await saveChat(c, ch); for(const x of gone) await purgeMsg(x, c); if(kept) toast(`${kept === 1 ? 'Poza de mai jos a rămas' : kept + ' poze de mai jos au rămas'} în album.`, 3500); renderMsgs(true); reply(); }
    else {
      if(t !== m.text){ DB.del(ttsKey(m)).catch(e => jErr(e,'editMsg')); if(m.vmeta) delete m.vmeta[m.alt || 0]; }   // vocea veche nu mai corespunde
      m.text = t; if(m.alts) m.alts[m.alt || 0] = t; await saveChat(); renderMsgs();
    }
  };
}
function chatMenu(){
  const n = threadsOf(cur).length;
  sheet([
    ['🔎', 'Caută în conversație', () => openSearch(cur.id)],
    ['🧵', n > 1 ? `Conversații (${n})` : 'Conversații', threadsSheet],
    modeOf(chat) === 'chat' ? ['🎭', 'Treci pe roleplay (*acțiuni*, scenă împreună)', toggleMode] : ['💬', 'Treci pe chat pe telefon (doar mesaje)', toggleMode],
    ['⏰', (() => { const k = (cur.sched || []).filter(x => x.tid === (chat.tid || 'main')).length; return k ? `Mesaje programate (${k})` : 'Mesaje programate'; })(), schedSheet],
    ['▦', 'Album foto și video', () => openCharacterAlbum(cur)],
    ['📱', `Telefonul lui ${cur.name}`, () => openPhone(cur)],
    ['📌', 'Regulile voastre' + ((cur.rules || []).length ? ' · ' + cur.rules.length : ''), () => setTimeout(() => cRulesSheet(cur), 60)],   // 9.74
    ...(duoOn(cur) ? [] : [['🗣️', 'Cum vorbește', () => setTimeout(() => voiceSheet(cur), 60)]]),   // 17.35
    ['🌍', learnOn(cur) ? `Învață ${LANGS[cur.learn.lang][0].toLowerCase()} (pornit)` : 'Învață o limbă', () => learnSheet(cur)],
    ['👤', 'Profil, memorie și editare', () => charProfile(cur.id)],
    ['⋯', 'Mai mult', moreMenu],
  ]);
}
function moreMenu(){
  sheet([
    ['⬇', 'Exportă conversația (.txt)', exportTxt],
    ['🧹', 'Golește conversația asta', () => confirmSheet('Golești conversația curentă cu ' + cur.name + '? Mesajele și pozele din ea dispar.', 'Golește', async () => {
      if(busy && live && live.ch === chat) busy.abort();
      chat.dead = true;
      for(const m of chat.msgs) await purgeMsg(m, cur);
      const tid = chat.tid, scene = chat.scene;
      chat = newChat(); chat.tid = tid; chat.scene = scene; if(cur.greet) chat.msgs.push(greetMsg(cur));
      await saveChat(); renderMsgs(true);
    }), 'dan'],
    ['🗑️', 'Șterge personajul ' + cur.name, () => deleteChar(cur), 'dan'],
  ]);
}
function exportTxt(){
  const u = S.userName || 'Eu';
  const txt = (chat.summary ? 'REZUMAT: ' + chat.summary + '\n\n' : '') +
    chat.msgs.filter(m => m.text).map(m => spk(m, u, cur.name) + ': ' + m.text).join('\n\n');
  download(new Blob([txt], {type:'text/plain'}), `Taifas-${cur.name}-${new Date().toISOString().slice(0, 10)}.txt`);
}
function download(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* ───────── sheet (meniu de jos) ───────── */
/* ───────── 📣 7.9: întreabă-le pe toate ─────────
   Mesajul tău ajunge în conversația fiecărui personaj ales, ca un mesaj obișnuit; fiecare răspunde în felul lui și
   marchează ascuns [răspuns: da/poate/nu]. Rezultatele (ultima trimitere) stau în DB `bcast`. */
let bcastLast = null, bcastRun = false;
const VERD = {da:['✅', 'Da'], poate:['🤔', 'Poate'], nu:['❌', 'Nu'], '?':['💬', 'A răspuns']};
async function bcastSheet(fresh){
  if(!bcastLast) bcastLast = await DB.get('bcast');
  if(!fresh && bcastLast && (bcastRun || Date.now() - bcastLast.ts < 24 * 36e5)) return bcastResults();
  if(!aiReady()){ toast('Pune întâi cheia în Setări.'); return; }
  const list = [...chars].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  if(!list.length){ toast('Creează întâi un personaj.'); return; }
  const sel = new Set(list.map(c => c.id));
  openSheet(`<h4>📣 Întreabă-le pe toate</h4><div class="pad">
    <p>Scrie o dată. Mesajul ajunge în conversația fiecărui personaj ales, ca un mesaj de-al tău, iar fiecare îți răspunde în felul lui. Vezi apoi cine e dispus.</p>
    <textarea id="bcTx" rows="3" placeholder="ex. Cine vine diseară la o cafea în centru?"></textarea>
    <div class="bcpick">${list.map(c => `<button class="on" data-bc="${c.id}">${avatarHTML(c)}<span>${esc(c.name)}</span></button>`).join('')}</div>
    <p class="hint" id="bcN"></p>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="bcGo">Trimite</button></div></div>`);
  hydrate(document.querySelector('.sheet'));
  const upd = () => { $('#bcN').textContent = `${sel.size} ${sel.size === 1 ? 'personaj' : 'personaje'} · un răspuns de la fiecare, pe rând (costă cât ${sel.size} mesaje obișnuite)`; $('#bcGo').disabled = !sel.size; };
  $$('.bcpick [data-bc]').forEach(b => b.onclick = () => { const id = b.dataset.bc; sel.has(id) ? sel.delete(id) : sel.add(id); b.classList.toggle('on', sel.has(id)); upd(); });
  upd(); setTimeout(() => $('#bcTx') && $('#bcTx').focus(), 250);
  $('#bcGo').onclick = () => { const t = $('#bcTx').value.trim(); if(!t){ $('#bcTx').focus(); return; } runBcast(t, [...sel]); };
}
function bcastResults(){
  const r = bcastLast; if(!r) return;
  const ord = {da:0, poate:1, '?':2, nu:3};
  const items = bcastRun ? r.items : [...r.items].sort((a, b) => (ord[a.v] ?? 4) - (ord[b.v] ?? 4));
  const n = k => r.items.filter(x => x.v === k).length;
  const html = `<h4>📣 „${esc(r.text.length > 60 ? r.text.slice(0, 60) + '…' : r.text)}”</h4><div class="pad">
    <p class="bcsum">${bcastRun ? '<span class="spin"></span> Răspund pe rând…' : `✅ ${n('da')} · 🤔 ${n('poate')} · ❌ ${n('nu')}${n('?') ? ' · 💬 ' + n('?') : ''}`}</p>
    <div class="bclist">${items.map(x => { const c = charById(x.cid); if(!c) return ''; const v = VERD[x.v] || null;
      return `<button class="bcrow ${x.v || x.st}" data-bcopen="${c.id}">${avatarHTML(c)}<span class="bct"><b>${esc(c.name)}${v ? `<em>${v[0]} ${v[1]}</em>` : x.st === 'run' ? '<em><span class="spin"></span> scrie…</em>' : x.st === 'err' ? '<em>⚠️ eroare</em>' : '<em>în așteptare</em>'}</b><small>${esc(x.t || x.err || '')}</small></span></button>`; }).join('')}</div>
    <div class="btns">${bcastRun ? '' : '<button class="btn" id="bcNew">📣 Mesaj nou</button>'}<button class="btn" data-close>Închide</button></div></div>`;
  const sh = document.querySelector('.scrim .sheet.bcsheet');
  if(sh){ sh.innerHTML = html; } else { openSheet(html); document.querySelector('.scrim .sheet').classList.add('bcsheet'); }
  const root = document.querySelector('.scrim .sheet.bcsheet'); hydrate(root);
  root.querySelectorAll('[data-bcopen]').forEach(b => b.onclick = () => { if(bcastRun) return toast('Așteaptă să termine toate.'); closeSheet(); openChat(b.dataset.bcopen); });
  const nw = $('#bcNew'); if(nw) nw.onclick = () => bcastSheet(true);
}
async function runBcast(text, ids){
  if(bcastRun) return;
  bcastRun = true;
  bcastLast = {id:uid(), text, ts:Date.now(), items:ids.map(cid => ({cid, st:'wait'}))};
  closeSheet(); bcastResults();
  const u = S.userName.trim() || 'el';
  const note = `răspunde sincer, ca tine: după cine ești, cum vă știți, ce faci acum și ce simți, poți accepta, ezita sau refuza. La final, pe un rând separat, adaugă exact una dintre: [răspuns: da], [răspuns: poate], [răspuns: nu], după cât de dispus(ă) ești la ce ți-a scris ${u}`;
  for(const it of bcastLast.items){
    const c = charById(it.cid); if(!c){ it.st = 'err'; continue; }
    try{
      while(busy) await sleep(400);
      const tid = c.thread || 'main', open = cur === c && chat && (chat.tid || 'main') === tid;
      const ch = open ? chat : await loadChat(c, tid);
      if(!ch.msgs.length && c.greet) ch.msgs.push(greetMsg(c));
      ch.msgs.push({id:uid(), role:'user', text, ts:Date.now(), bc:bcastLast.id});
      await saveChat(c, ch);
      it.st = 'run'; bcastResults();
      await reply(null, {c, ch, fix:note});
      const m = [...ch.msgs].reverse().find(x => x.role === 'ai' && !x.sticker && !x.img);
      if(!m || m.err){ it.st = 'err'; it.err = m ? m.err : 'fără răspuns'; }
      else { it.st = 'ok'; it.v = m.verdict || '?'; it.t = m.text; it.mid = m.id; }
    }catch(e){ it.st = 'err'; it.err = e.message; }
    await DB.set('bcast', bcastLast); bcastResults();
  }
  bcastRun = false; await DB.set('bcast', bcastLast); bcastResults();
  if(!$('#vHome').hidden) renderHome();
}
/* ───────── 🔒 8.6: blocare cu PIN sau amprentă ─────────
   Ecran de blocare la pornire și după mai mult de 1 minut în fundal. PIN-ul se ține doar ca hash (SHA-256 cu sare);
   amprenta = WebAuthn cu autentificatorul telefonului (verificare locală). Datele din telefon nu sunt criptate: e o blocare de ecran. */
let locked = false, lockWaiters = [], hiddenAt = 0, pinTries = 0, pinWaitUntil = 0;
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), ch => ch.charCodeAt(0));
async function pinHash(pin, salt, v = 2){
  if(v < 2) return b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)));   // format vechi (până la 8.19)
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return b64u(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:new TextEncoder().encode('taifas:' + salt), iterations:210000}, k, 256));
}
function whenUnlocked(fn){ if(locked) lockWaiters.push(fn); else fn(); }
function runShortcut(go){
  const byLast = [...chars].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  if(go === 'last' && byLast[0]) openChat(byLast[0].id);
  else if(go === 'fav'){ const f = byLast.find(c => c.fav) || byLast[0]; if(f) openChat(f.id); }
  else if(go === 'bcast') bcastSheet(true);
  else if(go === 'new') openEditor(null);
  else if(go === 'chats'){ homeTab = 'chats'; renderHome(); }
  else if(go === 'set'){ openSettings(); openSetPanel('ai'); }
  else if(go.startsWith('c:') && charById(go.slice(2))) openChat(go.slice(2));
}
function showLock(){
  if(locked || !S.lock || S.lock === 'off' || !S.pinHash) return;
  locked = true;
  const v = document.createElement('div'); v.id = 'lockv';
  v.innerHTML = `<img src="icon-512-maskable.png" alt=""><h2>Taifas</h2><p id="lkMsg">Introdu PIN-ul</p><div class="lkdots" id="lkDots">${'<i></i>'.repeat(S.pinLen || 4)}</div>
    <div class="lkpad">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="bio" ${S.lock === 'bio' && S.bioId ? '' : 'style="visibility:hidden"'} aria-label="Amprentă"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 11v3M8.5 7.5A5 5 0 0 1 17 11v1.5M7 11v1a8 8 0 0 0 1.5 5M17 15.5a8 8 0 0 1-1 2.5M12 4a8 8 0 0 0-7.6 5.5M19.6 9.5A8 8 0 0 0 16 5M10 11a2 2 0 0 1 4 0v2a10 10 0 0 1-1.4 5"/></svg></button><button data-k="0">0</button><button data-k="del" aria-label="Șterge">⌫</button></div>`;
  document.body.appendChild(v);
  let pin = '';
  const dots = () => $$('#lkDots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
  const tryPin = async () => {
    pinWaitUntil = Math.max(pinWaitUntil, S.pinWait || 0);
    if(Date.now() < pinWaitUntil){ $('#lkMsg').textContent = 'Prea multe încercări. Așteaptă ' + Math.ceil((pinWaitUntil - Date.now()) / 1000) + ' s.'; pin = ''; dots(); return; }
    if(await pinHash(pin, S.pinSalt, S.pinV || 1) === S.pinHash){ pinTries = 0; if(S.pinFails){ S.pinFails = 0; S.pinWait = 0; saveSettings(); } if((S.pinV || 1) < 2){ S.pinSalt = b64u(crypto.getRandomValues(new Uint8Array(16))); S.pinHash = await pinHash(pin, S.pinSalt, 2); S.pinV = 2; saveSettings(); } unlock(); return; }
    pinTries++; if(pinTries >= 5){ S.pinFails = (S.pinFails || 0) + 1; pinWaitUntil = S.pinWait = Date.now() + 30e3 * Math.pow(2, Math.min(6, S.pinFails - 1)); pinTries = 0; saveSettings(); }
    $('#lkDots').classList.add('bad'); setTimeout(() => $('#lkDots') && $('#lkDots').classList.remove('bad'), 450);
    $('#lkMsg').textContent = 'PIN greșit'; pin = ''; dots();
  };
  v.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if(k === 'bio') return bioUnlock();
    if(k === 'del'){ pin = pin.slice(0, -1); dots(); return; }
    if(pin.length >= (S.pinLen || 4)) return;
    pin += k; dots(); if(pin.length === (S.pinLen || 4)) setTimeout(tryPin, 120);
  });
  if(S.lock === 'bio' && S.bioId) setTimeout(bioUnlock, 450);
}
async function bioUnlock(){
  try{
    await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)), allowCredentials:[{type:'public-key', id:unb64u(S.bioId)}], userVerification:'required', timeout:60000}});
    unlock();
  }catch(e){jErr(e,'bioUnlock'); const m = $('#lkMsg'); if(m) m.textContent = 'Amprenta n-a mers. Folosește PIN-ul.'; }
}
function unlock(){
  locked = false;
  const v = $('#lockv'); if(v){ v.classList.add('out'); setTimeout(() => v.remove(), 250); }
  const w = lockWaiters; lockWaiters = []; w.forEach(f => { try{ f(); }catch(e){jErr(e,'unlock');} });
}
document.addEventListener('visibilitychange', () => {
  if(document.hidden) hiddenAt = Date.now();
  else if(S.lock && S.lock !== 'off' && hiddenAt && Date.now() - hiddenAt > 60e3) showLock();
});
// Setări → Confidențialitate
function drawLock(){
  const box = $('#stLockBox'); if(!box) return;
  const on = S.lock && S.lock !== 'off';
  box.innerHTML = `<div class="seg" id="stLockSeg"><button data-v="off" class="${!on ? 'on' : ''}">Oprită</button><button data-v="pin" class="${S.lock === 'pin' ? 'on' : ''}">PIN</button><button data-v="bio" class="${S.lock === 'bio' ? 'on' : ''}">Amprentă + PIN</button></div>
    <p class="hint">${on ? 'Taifas se blochează la pornire și când revii după mai mult de un minut. ' + (S.lock === 'bio' ? 'Deblochezi cu amprenta (sau fața) telefonului; PIN-ul rămâne ca rezervă.' : 'Deblochezi cu PIN-ul.') : 'Oprită: aplicația se deschide direct.'} Blocarea ascunde conversațiile de alții; datele din telefon nu sunt criptate. Dacă uiți PIN-ul, singura cale e ștergerea datelor aplicației, deci ține un backup.</p>
    ${on ? '<div class="btns"><button class="btn sm" id="stPinChange">🔢 Schimbă PIN-ul</button></div>' : ''}`;
  box.querySelectorAll('#stLockSeg [data-v]').forEach(b => b.onclick = async () => {
    const v = b.dataset.v;
    if(v === 'off'){ S.lock = 'off'; saveSettings(); drawLock(); return; }
    if(!S.pinHash){ const ok = await setPinFlow(); if(!ok) return; }
    if(v === 'bio'){ const ok = await bioRegister(); if(!ok) return; }
    S.lock = v; saveSettings(); drawLock(); toast(v === 'bio' ? '🔒 Blocare cu amprentă pornită' : '🔒 Blocare cu PIN pornită');
  });
  const ch = $('#stPinChange'); if(ch) ch.onclick = () => setPinFlow();
}
function pinSheet(title){
  return new Promise(res => {
    let pin = '';
    openSheet(`<h4>${esc(title)}</h4><div class="pad lkin"><div class="lkdots" id="psDots">${'<i></i>'.repeat(4)}</div>
      <div class="lkpad sm">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-p="${n}">${n}</button>`).join('')}<button data-p="x" class="x">Renunță</button><button data-p="0">0</button><button data-p="del">⌫</button></div></div>`);
    const dots = () => $$('#psDots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    $$('.sheet [data-p]').forEach(b => b.onclick = () => {
      const k = b.dataset.p;
      if(k === 'x'){ closeSheet(); res(null); return; }
      if(k === 'del'){ pin = pin.slice(0, -1); dots(); return; }
      if(pin.length >= 4) return; pin += k; dots();
      if(pin.length === 4) setTimeout(() => { closeSheet(); res(pin); }, 150);
    });
  });
}
async function setPinFlow(){
  const a = await pinSheet('Alege un PIN de 4 cifre'); if(!a) return false;
  const b = await pinSheet('Scrie PIN-ul încă o dată'); if(!b) return false;
  if(a !== b){ toast('PIN-urile nu se potrivesc. Mai încearcă.'); return false; }
  S.pinSalt = b64u(crypto.getRandomValues(new Uint8Array(16))); S.pinHash = await pinHash(a, S.pinSalt, 2); S.pinV = 2; S.pinLen = 4; saveSettings();
  toast('🔢 PIN salvat'); return true;
}
async function bioRegister(){
  if(!window.PublicKeyCredential){ toast('Telefonul nu oferă amprentă pentru aplicații web.'); return false; }
  try{
    const ok = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); if(!ok){ toast('Nu găsesc amprenta telefonului (setează-o în Android).', 3500); return false; }
    const cred = await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)), rp:{name:'Taifas', id:location.hostname},
      user:{id:crypto.getRandomValues(new Uint8Array(16)), name:'taifas', displayName:'Taifas'}, pubKeyCredParams:[{type:'public-key', alg:-7}, {type:'public-key', alg:-257}],
      authenticatorSelection:{authenticatorAttachment:'platform', userVerification:'required', residentKey:'discouraged'}, timeout:60000}});
    S.bioId = b64u(cred.rawId); saveSettings(); return true;
  }catch(e){ toast('Amprenta n-a fost înregistrată: ' + (e.message || e.name), 3500); return false; }
}
/* ───────── 🔔 8.6: notificări adevărate (Web Push prin Worker-ul tău v7) ─────────
   Worker-ul ține doar ora + titlul notificării; la ora respectivă (Cron, la fiecare minut) trimite o notificare goală, iar
   service worker-ul își ia titlul de la /v1/push/pending și o afișează. Atingi notificarea → se deschide conversația, iar
   mesajul se scrie atunci (cu cheia ta), datat la ora promisă. Nu se afișează nimic dacă aplicația e deschisă pe ecran. */
const APK = window.TAIFAS_APK || null;   // 17.23: aplicația Android; notificările se programează direct în telefon, fără Worker
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function wkFetch(path, opt = {}){
  const r = await fetch(wkUrl() + path, {...opt, headers:{...(opt.body ? {'content-type':'application/json'} : {}), ...(S.wkTok ? {authorization:'Bearer ' + S.wkTok.trim()} : {})}});
  if(!r.ok) throw new Error(await errText(r));
  return r.json();
}
async function pushCfgToSW(){
  if(!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.ready; const sw = reg.active || navigator.serviceWorker.controller;
  if(sw) sw.postMessage({cfg:{wk:wkUrl(), tok:S.wkTok ? S.wkTok.trim() : ''}});
}
async function pushEnable(){
  if(APK){ if(!await APK.notifCere()) throw new Error('Notificările nu sunt permise. Permite-le din setările telefonului pentru Taifas.'); S.pushOn = true; saveSettings(); pushResched(); return; }
  if(!pushOk()) throw new Error('Telefonul nu permite notificări pentru Taifas. Deschide Taifas din aplicația instalată și permite notificările din setările telefonului.');
  if(!S.wkBase) throw new Error('Pune întâi adresa Worker-ului în Setări → Poze.');
  const perm = await Notification.requestPermission(); if(perm !== 'granted') throw new Error('Notificările nu sunt permise. Permite-le din setările telefonului pentru Taifas.');
  const {key} = await wkFetch('/push/key');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if(sub){ const k = sub.options && sub.options.applicationServerKey ? b64u(sub.options.applicationServerKey) : key; if(k !== key){ await sub.unsubscribe(); sub = null; } }
  if(!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:unb64u(key)});
  await wkFetch('/push/sub', {method:'POST', body:JSON.stringify({sub:sub.toJSON()})});
  await pushCfgToSW();
  S.pushOn = true; saveSettings(); pushResched();
}
function pushResched(){ for(const c of chars) for(const x of c.sched || []) if(x.at > Date.now()) pushAt('s:' + x.id, x.at, c.name, '💬 Ți-a scris un mesaj', 'c:' + c.id); }
function pushAt(id, at, title, body, go){
  if(APK){ if(S.pushOn) APK.notifPune(id, at, title, body, go); return; }
  if(!S.pushOn || !S.wkBase) return;
  wkFetch('/push/at', {method:'POST', body:safeJSON({id, at, title, body, url:'./?go=' + encodeURIComponent(go || 'last')})}).catch(e => console.warn('push', e.message));
}
function pushCancel(id){ if(APK){ APK.notifScoate(id); return; } if(S.pushOn && S.wkBase) wkFetch('/push/at?id=' + encodeURIComponent(id), {method:'DELETE'}).catch(e => jErr(e,'pushCancel')); }
// „îți scrie primul” după PRO_H ore de liniște: notificarea se reprogramează după fiecare mesaj din conversație
function pushPro(c, ch){   // 8.17.1: urmează treptele (8h/24h/72h); după ultima treaptă nu mai sună degeaba
  if(S.pro !== 'on' || !c) return;
  const st = ch ? proState(ch) : {due:Date.now() + PRO_H * 36e5};
  if(st) pushAt('p:' + c.id, Math.max(st.due, Date.now()) + 60e3, c.name, '💬 Ți-a scris', 'c:' + c.id); else pushCancel('p:' + c.id);
}
function drawPush(){
  const box = $('#stPushBox'); if(!box) return;
  if(APK){
    const ok = S.pushOn && APK.notifPermis();
    box.innerHTML = `<p class="hint" style="margin-top:0">Telefonul sună ca la WhatsApp când îți scrie un personaj: mesajele promise (⏰) și „îți scrie primul” după ${PRO_H} ore de liniște, chiar cu aplicația închisă. Orele stau doar în telefon, fără Worker. Textul se scrie când deschizi notificarea.</p>
      <div class="btns">${ok ? '<button class="btn sm" id="stPushTest">🔔 Trimite o notificare de test</button><button class="btn sm dan" id="stPushOff">Oprește</button>' : '<button class="btn pri" id="stPushOn">🔔 Pornește notificările</button>'}</div><div class="status" id="stPushRes"></div>`;
    const say = (c, t) => { const r = $('#stPushRes'); r.className = 'status ' + c; r.textContent = t; };
    const on = $('#stPushOn'); if(on) on.onclick = async () => { try{ await pushEnable(); drawPush(); say('ok', '✓ Pornite. Trimite o notificare de test.'); }catch(e){ say('err', '✗ ' + e.message); } };
    const te = $('#stPushTest'); if(te) te.onclick = () => { APK.notifAcum('Taifas', '🔔 Notificările merg'); say('ok', '✓ Trimisă. Ar trebui să apară sus, în bara telefonului.'); };
    const off = $('#stPushOff'); if(off) off.onclick = () => { S.pushOn = false; saveSettings(); APK.notifScoateTot(); drawPush(); };
    return;
  }
  box.innerHTML = `<p class="hint" style="margin-top:0">Telefonul sună ca la WhatsApp când îți scrie un personaj: mesajele promise (⏰) și „îți scrie primul” după ${PRO_H} ore de liniște, chiar cu aplicația închisă. Merg prin Worker-ul tău Cloudflare (v7), fără cost în plus; el ține minte doar ora și numele personajului, iar textul se scrie când deschizi notificarea.</p>
    <div class="btns">${S.pushOn ? '<button class="btn sm" id="stPushTest">🔔 Trimite o notificare de test</button><button class="btn sm dan" id="stPushOff">Oprește</button>' : '<button class="btn pri" id="stPushOn">🔔 Pornește notificările</button>'}</div>
    <div class="status" id="stPushRes"></div>
    <details style="margin-top:12px"><summary>Ce trebuie făcut o dată în Cloudflare</summary><ol class="hint" style="padding-left:18px;line-height:1.55">
      <li>Urcă <b>cloudflare-worker-simplu.js</b> (v7) din arhivă.</li>
      <li>Storage &amp; Databases → <b>KV</b> → Create, nume <b>taifas</b>.</li>
      <li>Worker-ul tău → Settings → <b>Bindings</b> → Add → KV namespace: variabila <b>KV</b>, alegi <b>taifas</b>.</li>
      <li>Worker-ul tău → Settings → <b>Triggers</b> → Cron Triggers → Add: <b>* * * * *</b> (la fiecare minut).</li>
      <li>Aici: „Pornește notificările”, apoi „Trimite o notificare de test”.</li></ol></details>`;
  const res = $('#stPushRes');
  const on = $('#stPushOn'); if(on) on.onclick = async () => { res.className = 'status'; res.innerHTML = '<span class="spin"></span> Pornesc…'; try{ await pushEnable(); drawPush(); $('#stPushRes').className = 'status ok'; $('#stPushRes').textContent = '✓ Pornite. Trimite o notificare de test.'; }catch(e){ res.className = 'status err'; res.textContent = '✗ ' + e.message; } };
  const te = $('#stPushTest'); if(te) te.onclick = async () => { res.className = 'status'; res.innerHTML = '<span class="spin"></span> Trimit…'; try{
      const reg = await navigator.serviceWorker.getRegistration(); if(reg) await reg.update().catch(e => jErr(e,'drawPush'));
      await pushCfgToSW(); const r = await wkFetch('/push/test', {method:'POST', body:'{}'});
      const sub = reg && await reg.pushManager.getSubscription();
      const diag = ` · permisiune: ${Notification.permission} · abonament: ${sub ? 'da' : 'NU'}`;
      if(r.push !== 201 && r.push !== 200){ res.className = 'status err'; res.textContent = '✗ Serviciul de notificări a răspuns: ' + r.push + diag + '. Apasă Oprește, apoi Pornește din nou.'; return; }
      res.className = 'status ok'; res.textContent = '✓ Trimisă (' + r.push + ')' + diag + '. Notificarea de test ar trebui să apară în câteva secunde, chiar cu aplicația deschisă. Dacă nu apare, problema e la permisiunile telefonului.';
    }catch(e){ res.className = 'status err'; res.textContent = '✗ ' + e.message; } };
  const off = $('#stPushOff'); if(off) off.onclick = async () => { try{ const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if(sub) await sub.unsubscribe(); }catch(e){jErr(e,'drawPush');} S.pushOn = false; saveSettings(); drawPush(); };
}
/* ───────── 🌦️ 8.6: vremea reală din orașul personajului (Open-Meteo, gratuit, fără cheie) ───────── */
const WX = {0:['senin','clear sky'],1:['mai mult senin','mostly clear'],2:['parțial înnorat','partly cloudy'],3:['înnorat','overcast'],45:['ceață','fog'],48:['ceață cu chiciură','freezing fog'],51:['burniță ușoară','light drizzle'],53:['burniță','drizzle'],55:['burniță deasă','heavy drizzle'],56:['burniță înghețată','freezing drizzle'],57:['burniță înghețată','freezing drizzle'],61:['ploaie ușoară','light rain'],63:['ploaie','rain'],65:['ploaie torențială','heavy rain'],66:['ploaie înghețată','freezing rain'],67:['ploaie înghețată','freezing rain'],71:['ninsoare ușoară','light snow'],73:['ninsoare','snow'],75:['ninsoare abundentă','heavy snow'],77:['fulgi mărunți','snow grains'],80:['averse ușoare','light showers'],81:['averse','showers'],82:['averse puternice','heavy showers'],85:['averse de zăpadă','snow showers'],86:['averse de zăpadă','heavy snow showers'],95:['furtună','thunderstorm'],96:['furtună cu grindină','thunderstorm with hail'],99:['furtună cu grindină','thunderstorm with hail']};
const wxMem = {};
async function weatherOf(c){
  if(!c || !c.city || !c.city.trim()) return null;
  const city = c.city.trim(), hit = wxMem[c.id];
  if(hit && hit.city === city && Date.now() - hit.ts < 30 * 60e3) return hit.w;
  if(!c.geo || c.geo.q !== city){
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ro&name=' + encodeURIComponent(city));
    const g = (await r.json()).results?.[0]; if(!g) return null;
    c.geo = {q:city, lat:g.latitude, lon:g.longitude, name:g.name}; saveChars();
  }
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.geo.lat}&longitude=${c.geo.lon}&current=temperature_2m,weather_code,is_day,wind_speed_10m&daily=sunrise,sunset&forecast_days=1&timezone=auto`);
  const jj = await r.json(), cu = jj.current; if(!cu) return null;
  if(typeof jj.utc_offset_seconds === 'number' && c.geo.off !== jj.utc_offset_seconds){ c.geo.off = jj.utc_offset_seconds; saveChars(); }   // 8.10: fusul orar al personajului
  const hm = x => { const m = String(x || '').match(/T(\d{2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  const d = WX[cu.weather_code] || ['vreme schimbătoare', 'changeable weather'], code = cu.weather_code;
  const w = {t:Math.round(cu.temperature_2m), ro:d[0], en:d[1], day:!!cu.is_day, wind:Math.round(cu.wind_speed_10m || 0), city:c.geo.name, code, sr:hm(jj.daily?.sunrise?.[0]), ss:hm(jj.daily?.sunset?.[0]),
    fx:[61,63,65,66,67,80,81,82,95,96,99,51,53,55,56,57].includes(code) ? 'rain' : [71,73,75,77,85,86].includes(code) ? 'snow' : ''};
  wxMem[c.id] = {city, ts:Date.now(), w};
  return w;
}
const wxLine = w => w ? `${w.t}°C, ${w.ro}${w.wind >= 30 ? ', vânt puternic' : ''}` : '';
