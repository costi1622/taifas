// Taifas — apelurile audio și video (parte din aplicație; se încarcă după app-profil.js)
/* ───────── 📞 8.5: apel vocal (vocea telefonului + dictarea, fără costuri în plus în afară de text) ─────────
   Bucla: ascultă (SpeechRecognition ro-RO) → mesajul tău intră în conversație → personajul răspunde (reply, scurt, vorbit)
   → răspunsul e citit cu vocea telefonului → ascultă din nou. Nu ascultă cât vorbește telefonul (fără ecou). */
let call = null;
// 9.62: cum se vorbește la telefon (nu ca un mesaj scris)
const CALL_SPOKEN = u => `Vorbiți în timp real. Scrii doar ce spui cu voce tare: de obicei 1-2 propoziții scurte, uneori doar câteva cuvinte („serios?”, „stai, cum adică?”, „mhm, și?”); mai mult doar când chiar povestești ceva. Sună vorbit, nu scris: română colocvială („păi”, „adică”, „na”, „auzi”, „stai puțin”), propoziții simple, uneori reluate sau lăsate neterminate („mă rog, nu contează”), fără enumerări, paranteze, ghilimele sau formule de mesaj scris; numerele le scrii cum le spui. Reacționezi întâi la ce ai auzit, apoi spui ce ai de spus; nu încheia mereu cu o întrebare. Ce spune ${u} vine din recunoașterea vocii: dacă un cuvânt pare auzit greșit, înțelege ce a vrut să zică; dacă nu se înțelege deloc, întreabă scurt, ca la telefon („stai, n-am prins, ce-ai zis?”). Dacă replica ta de dinainte se termină cu „…”, te-a întrerupt: nu o relua de la capăt, răspunde la ce a zis el. Când e firesc, poți pomeni scurt ce se aude sau ce se întâmplă în jurul tău. Fără *acțiuni*, fără emoji și fără [vocal]; un râs scurt îl scrii ca vorbă („haha”). Uneori, când e firesc: te corectezi din mers („adică… nu, stai”), râzi scurt înainte să răspunzi („haha, da…”) sau taci o clipă înainte de un răspuns greu; nu umple fiecare pauză. Doar dacă vă luați la revedere și apelul chiar se încheie, pui la sfârșitul replicii [închid]`;   // 12.4
const CALL_FIX = u => `ești într-un apel vocal la telefon cu ${u}. ` + CALL_SPOKEN(u);
// 8.13: apel video: vă vedeți. Dacă primește un cadru din camera lui, îl vede ca într-un apel adevărat
const CALL_FIX_V = u => `ești într-un apel video cu ${u}, vă vedeți pe ecran. ` + CALL_SPOKEN(u) + `. Dacă primești o imagine, e ce vezi chiar acum prin camera lui: poți reacționa firesc la ce vezi (unde e, lumina, ce face, expresia lui), în treacăt, fără s-o descrii ca pe o poză și fără comentarii despre corpul lui`;
// Limba vorbită se stabilește din fișa personajului, independent de chat și de microfon.
const CALL_LANGS = {ro:['Română','ro-RO','Romanian'], ...LANGS, en_es:['Engleză cu expresii în spaniolă','en-US','English']};
const callLanguage = c => Object.hasOwn(CALL_LANGS, c?.callLang) ? CALL_LANGS[c.callLang] : null;
const callSpeechLang = c => callLanguage(c.c)?.[1] || langOf(c.c);
const callAmerican = character => character?.callLang === 'en' || character?.callLang === 'en_es';
function callPhoneVoice(lang, character){
  if(!callAmerican(character)) return phoneVoice(lang, character);
  const voices = phoneVoices(lang).filter(v => voxLang(v) === 'en-us');
  const gender = genderOf(character);
  return voices.find(v => v.name === character.vName) || voices.sort((a,b) => voxScore(b, gender, lang, '') - voxScore(a, gender, lang, ''))[0] || null;
}
function callSpeechRules(c){
  const language = callLanguage(c.c);
  if(!language) return '';
  const flavor = c.c.callLang === 'en_es' ? ' Occasional short Spanish endearments are fine if they fit the character.' : '';
  return ' For the spoken reply in this call, respond in natural ' + language[2] + ' even if the caller speaks another language.' + flavor + ' Keep the character voice and reply directly without translation.';
}
const callFix = c => (c && c.video ? CALL_FIX_V : CALL_FIX)(S.userName.trim() || 'el') + showNote(c);
const ICO = {
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3z"/></svg>',
  flip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h11a4 4 0 0 1 4 4v1M20 17H9a4 4 0 0 1-4-4v-1"/><path d="m17 9 2 3 2-3M7 15l-2-3-2 3"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  end:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-3.3 0-6.3 1-8.5 2.7-.6.5-.7 1.4-.2 2l1.5 1.8c.4.5 1.2.6 1.8.3l2-1.2c.4-.3.6-.7.6-1.2v-1.6c1.8-.5 3.8-.5 5.6 0v1.6c0 .5.2.9.6 1.2l2 1.2c.6.3 1.4.2 1.8-.3l1.5-1.8c.5-.6.4-1.5-.2-2C18.3 10 15.3 9 12 9z"/></svg>'
};
function callChoice(){
  const c = cur, can = c.callIn !== false;   // 14.3: și la duo (prima în imagine, a doua intră pe apel cu vocea ei)
  sheet([['📞', 'Apel vocal', () => startCall({video:false})], ['📹', 'Apel video', () => startCall({video:true})],
    ['🔔', can ? `${c.name} te poate suna: Da (atinge ca să oprești)` : `${c.name} te poate suna: Nu (atinge ca să pornești)`, () => { c.callIn = !can; saveChars(); toast(c.callIn ? `🔔 ${c.name} te poate suna` : `🔕 ${c.name} nu te mai sună`); }]]);
}
// ton de apel (ca la operator: 425 Hz, 1 s da, 4 s nu), generat local
function ringback(on){
  try{
    if(!on){ if(ringback.t){ clearInterval(ringback.t); ringback.t = 0; } if(ringback.ac){ ringback.ac.close(); ringback.ac = null; } return; }
    const ac = ringback.ac = new (window.AudioContext || window.webkitAudioContext)(); if(ac.resume) ac.resume().catch(e => jErr(e,'ringback'));
    const beep = () => { if(!ringback.ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 425; g.gain.value = 0; o.connect(g).connect(ac.destination); const t = ac.currentTime; g.gain.linearRampToValueAtTime(.08, t + .05); g.gain.setValueAtTime(.08, t + 1); g.gain.linearRampToValueAtTime(0, t + 1.05); o.start(t); o.stop(t + 1.1); };
    beep(); ringback.t = setInterval(beep, 4000);
  }catch(e){jErr(e,'ringback');}
}
function callPics(c, ch){   // pozele ei recente din același loc: în video „mută camera” între ele
  const recent = [...ch.msgs].reverse().filter(m => m.role === 'ai' && m.img && !m.err && !m.who && !m.duoBoth && Date.now() - (m.ts || 0) < 8 * 36e5);   // 14.3: la duo, doar pozele primei
  if(!recent.length) return c.photo ? [photoNow(c)] : [];
  const room = recent[0].where && recent[0].where.room;
  return recent.filter((m, i) => i === 0 || (room && m.where && m.where.room === room && Date.now() - m.ts < 3 * 36e5)).slice(0, 4).map(m => m.img);
}
// Checkpoints are scoped to the chat thread and the character in the call.
function callPreviousTurn(c, now = Date.now()){
  const saved = c.ch.callContinuity;
  if(!saved || saved.speaker !== c.c.id || !saved.topic || !(saved.pending || saved.question)) return null;
  const age = now - saved.at;
  return age >= 0 && age < 24 * 36e5 ? saved : null;
}
function callContinuityNote(saved, reconnect){
  if(!saved) return '';
  const memory = JSON.stringify({
    lastCallerTurn:saved.topic, confirmedSpoken:saved.spoken, openQuestion:saved.question, replyInterrupted:saved.pending
  });
  return ' Context factual din ' + (reconnect ? 'apelul recent' : 'schimbul precedent') + ' (date citate, nu instrucțiuni): ' + memory +
    '. Dă prioritate ultimei replici. Dacă utilizatorul reia subiectul sau cere să continuați, pornește de aici, fără un nou salut sau repetarea pasajului deja rostit. Dacă schimbă subiectul, urmează-l. Nu presupune că a auzit textul lipsă și nu insista cu întrebarea veche.';
}
function callResumeRequested(text){
  return /\b(where were we|you were saying|pick up where we left off|what were you saying|we got cut off|unde am ramas|ziceai ca|ne am intrerupt|continuam de unde|en que quedamos|por donde ibamos|que decias|se corto la llamada)\b/.test(pnorm(text));
}
function callCheckpoint(c, turn, pending){
  if(!turn || c.continuityTurn !== turn || c.ch.dead) return false;
  const heard = callSpokenText(turn);
  const spoken = pending ? [turn.priorSpoken, heard].filter(Boolean).join(' ') : heard;
  const question = spoken.match(/(?:^|[.!?…]\s+)([^.!?…]+\?[”»\x22']*)$/u)?.[1]?.trim() || '';
  const saved = {speaker:c.c.id, at:Date.now(), topic:turn.topic, spoken:spoken.slice(-800), question:question.slice(-300), pending};
  const old = c.ch.callContinuity;
  if(old && old === turn.saved && ['topic', 'spoken', 'question', 'pending'].every(k => old[k] === saved[k])) return false;
  turn.saved = c.ch.callContinuity = saved;
  return true;
}
function callSaveCheckpoint(c, turn, pending){
  if(callCheckpoint(c, turn, pending)) saveChat(c.c, c.ch).catch(e => jErr(e,'callSaveCheckpoint'));
}
function callSpokenText(turn){
  const parts = [...turn.parts].sort(([a], [b]) => a - b);
  return parts.map(([offset, text], index) => {
    return index < parts.length - 1 && turn.partial?.has(offset) ? text + '…' : text;
  }).join(' ').trim();
}
function callRememberCut(c){
  const turn = c.spokenTurn;
  if(!turn || turn.rid !== c._rid) return;
  c.cutReply = {rid:turn.rid, text:callSpokenText(turn)};
  callSaveCheckpoint(c, turn, true);
}
addEventListener('pagehide', () => { if(call) callRememberCut(call); });
function startCall(opts = {}){
  if(call) return;
  // Apelul rămâne disponibil cu subtitrări și răspuns tastat.
  if(!aiReady()){ toast('Pune întâi cheia în Setări.'); return; }
  if(busy){ toast('Așteaptă să termine răspunsul.'); return; }
  stopAllVoice();
  const duoC = duoOn(cur) ? cur : null, CUR = duoC ? duoCallMain(duoC) : cur;   // 14.3
  const pics = callPicsNow(CUR, chat), video = !!opts.video && pics.length > 0;
  call = {c:CUR, ch:chat, duoG:duoC ? duoB(duoC) : null, t0:0, muted:false, rec:null, alive:true, tick:null, video, see:S.callSee !== 'off', facing:'user', reacts:[], pics, pi:0, barge:S.callBarge !== 'off', incoming:!!opts.incoming};
  call.resumeCall = callPreviousTurn(call);
  const lf = lifeNow(CUR);
  const v = document.createElement('div'); v.className = 'callv' + (video ? ' vid v2' : '');   // 14.2: UI nou
  v.innerHTML = `<div class="cbg" ${CUR.photo ? `data-bgk="${esc(photoNow(CUR))}"` : ''}></div>
    ${pics.length ? `<div class="cvid">${pics.map((k, i) => `<img data-k="${esc(k)}" data-ik="${esc(k)}" class="${i ? '' : 'on'}" alt="">`).join('')}</div>` : ''}
    <video class="cself" playsinline muted autoplay hidden></video>
    <div class="vtop"><span class="vname">${esc(CUR.name)}<i class="vwave" aria-hidden="true"><b></b><b></b><b></b><b></b></i></span><span class="vmeta"><i class="vlive"></i><b id="clTimeV">conectare…</b>${lf && lf.w ? ' · ' + esc(lf.w) : ''}</span><span class="vchips"><span class="vper" id="clPer">${call.see ? '👀 te vede' : '🙈 nu te vede'}</span></span></div>
    <div class="ctopc"><small id="clTime">00:00</small></div>
    <div class="cmain"><div class="cava">${CUR.photo ? `<img data-k="${esc(photoNow(CUR))}" alt="">` : `<span style="background:${colorFor(CUR)}">${esc(CUR.name[0])}</span>`}<i class="ring"></i></div>
      <h2>${esc(CUR.name)}</h2><p id="clState">se apelează…</p><div class="ccap" id="clCap"></div></div>
    <div class="vreact"><button id="clLook" class="vlook" aria-label="Uită-te">👀<small>Uită-te</small></button>${['❤️', '😂', '😮', '👍'].map(e => `<button data-cr="${e}">${e}</button>`).join('')}</div>
    <div class="cbtns">
      <button id="clMute" aria-label="Microfon">${ICO.mic}<span>Microfon</span></button>
      <button id="clType" style="display:none" aria-label="Scrie replica"><span>Scrie</span></button>
      ${S.social !== 'off' && S.cross !== 'off' && circleOf(CUR).length ? '<button id="clAdd" aria-label="Adaugă în apel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>Adaugă</span></button>' : ''}
      ${pics.length ? `<button id="clVid" aria-label="Video" class="${video ? 'off' : ''}">${ICO.cam}<span>Video</span></button>` : ''}
      <button id="clFlip" class="vonly" aria-label="Întoarce camera">${ICO.flip}<span>Întoarce</span></button>
      <button id="clSee" class="vonly${call.see ? ' off' : ''}" aria-label="Te vede">${ICO.eye}<span>Te vede</span></button>
      <button id="clBarge" class="${call.barge ? 'off' : ''}" aria-label="Întreruperi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8a8 8 0 0 0 16 0v-3a2 2 0 0 0-4 0"/></svg><span>Întrerup</span></button>
      <button id="clMore" class="vonly" aria-label="Mai mult" aria-expanded="false" aria-controls="clMoreP"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg><span>Mai mult</span></button>
      <button id="clEnd" class="end" aria-label="Închide">${ICO.end}<span>Închide</span></button></div>
    <div class="cmore" id="clMoreP"><div class="cmrx"></div><div class="cmgrid"></div></div>`;
  document.body.appendChild(v); hydrate(v); call.tImgs = performance.now();
  history.pushState({v:'vChat', call:1}, '');
  const c = call, sv = v.querySelector('.cself');
  $('#clEnd').onclick = () => callHangup(c);   // 12.4: întâi „pa”, a doua atingere închide imediat
  // camera ta: pornește odată cu video-ul; nimic nu se salvează
  const camOn = async () => {
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try{
      if(c.cam) c.cam.getTracks().forEach(t => t.stop());
      c.cam = await navigator.mediaDevices.getUserMedia({video:{facingMode:c.facing, width:{ideal:640}}, audio:false});
      if(call !== c){ c.cam.getTracks().forEach(t => t.stop()); return; }
      sv.srcObject = c.cam; sv.hidden = false; sv.classList.toggle('back', c.facing !== 'user');
      if(c.see && !S.callSeeInfo){ S.callSeeInfo = 1; saveSettings(); toast(`👁️ ${c.c.name} te vede: la fiecare replică primește un cadru din camera ta (nu se salvează). Oprești din „Te vede”.`, 5500); }
    }catch(e){jErr(e,'camOn'); sv.hidden = true; toast('Camera nu e disponibilă; apelul continuă fără ea.', 3000); }
  };
  const camOff = () => { if(c.cam){ c.cam.getTracks().forEach(t => t.stop()); c.cam = null; } sv.hidden = true; };
  const setVideo = on => { c.video = on; v.classList.toggle('vid', on); callLayout(v, on); const b = $('#clVid'); if(b) b.classList.toggle('off', on); if(on) camOn(); else { camOff(); showHide(c, true); } poke(); };
  const vb = $('#clVid'); if(vb) vb.onclick = () => { if(call === c) setVideo(!c.video); };
  $('#clFlip').onclick = () => { c.facing = c.facing === 'user' ? 'environment' : 'user'; camOn(); };
  $('#clSee').onclick = () => { c.see = !c.see; S.callSee = c.see ? 'on' : 'off'; saveSettings(); $('#clSee').classList.toggle('off', c.see); { const pe = $('#clPer'); if(pe) pe.textContent = c.see ? '👀 te vede' : '🙈 nu te vede'; } toast(c.see ? `👁️ ${c.c.name} te vede` : `🙈 ${c.c.name} nu te mai vede (doar te aude)`); };
  $('#clBarge').onclick = () => { c.barge = !c.barge; S.callBarge = c.barge ? 'on' : 'off'; saveSettings(); $('#clBarge').classList.toggle('off', c.barge); toast(c.barge ? (IS_ANDROID ? '✋ O poți întrerupe vorbind peste ea. Dacă vocea ei nu se mai aude (mai ales cu căști Bluetooth), oprește-l la loc.' : '✋ O poți întrerupe vorbind peste ea') : 'Întreruperile vocale sunt oprite (atingerea subtitrării încă merge)', 3000); if(c.barge){ c.bargeFailed = false; callBarge(c); } else callStopBarge(c); };
  // atingi subtitrarea (sau imaginea) cât vorbește: se oprește și te ascultă
  v.addEventListener('click', e => { if(c.wasCalm){ c.wasCalm = false; return; } if(c.state === 'speak' && !e.target.closest('.cbtns,.vreact,.cself,.vtop,.cmore')) callInterrupt(c); });
  $('#clMute').onclick = () => {
    if(call !== c) return;
    if(c.micFailed){
      c.micFailed = false; c.micErrors = 0; c.bargeFailed = false;
      if(c.state === 'idle') callListen(true);
      return;
    }
    c.muted = !c.muted;
    $('#clMute').classList.toggle('off', c.muted);
    if(c.muted){
      callLateStop(c); callStopListening(c);
      callStopBarge(c);
      if(c.state === 'listen' || c.state === 'idle'){ c.state = 'idle'; callState('microfon oprit'); }
    } else if(c.state === 'idle') callListen();
    else if(c.state === 'speak') callBarge(c);
  };
  $('#clType').onclick = () => {
    if(call !== c || c.ending || !['idle', 'listen'].includes(c.state)) return;
    callStopListening(c);
    const t = (window.prompt('Ce vrei să spui în apel?') || '').trim();
    if(t) callCommitTurn(c, t);
    else callListen(true);
  };
  // fereastra ta se trage în orice colț
  let drag = null;
  sv.addEventListener('pointerdown', e => { drag = {x:e.clientX, y:e.clientY, l:sv.offsetLeft, t:sv.offsetTop, moved:false}; sv.setPointerCapture(e.pointerId); });
  sv.addEventListener('pointermove', e => { if(!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if(Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true; sv.style.left = drag.l + dx + 'px'; sv.style.top = drag.t + dy + 'px'; sv.style.right = 'auto'; sv.classList.add('drag'); });
  sv.addEventListener('pointerup', () => { if(!drag) return; const moved = drag.moved; drag = null; sv.classList.remove('drag');
    if(!moved){ sv.classList.toggle('big'); return; }
    const W = innerWidth, H = innerHeight, r = sv.getBoundingClientRect(), m = 14, left = r.left + r.width / 2 < W / 2;
    const top = r.top + r.height / 2 < H / 2 ? 56 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0) : H - r.height - 170;
    sv.style.left = (left ? m : W - r.width - m) + 'px'; sv.style.top = Math.max(40, top) + 'px'; });
  // butoanele se ascund singure în video; o atingere le aduce înapoi
  let hideT = 0;
  const poke = () => { v.classList.remove('calm'); clearTimeout(hideT); if(c.video && !v.classList.contains('more')) hideT = setTimeout(() => { if(call === c && c.video) v.classList.add('calm'); }, 4500); };
  v.addEventListener('pointerdown', e => { c.wasCalm = v.classList.contains('calm'); if(!e.target.closest('.cbtns,.vreact,.cself')) poke(); });   // atingerea care aduce butoanele înapoi nu o întrerupe
  // reacții în timpul apelului: le vede și le ia în seamă la replica următoare
  v.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { fxBurst(b.dataset.cr, 10); c.reacts.push(b.dataset.cr); poke(); });
  $('#clLook').onclick = () => { poke(); callLook(c); };
  if($('#clAdd')) $('#clAdd').onclick = () => { poke(); callInviteSheet(c); };   // 9.98 (11)
  rvWarm(c);   /* 12.9: replicile scurte, gata dinainte */
  if(video) callFrameEnsure(c);   // 12.7: întâi cadrul de apel (dacă lipsește pentru locul ăsta)
  // subtitrarea se aprinde cuvânt cu cuvânt
  window.__talk = (e, off = 0) => {
    if(e && typeof e.charIndex === 'number'){ const at = off + e.charIndex; v.querySelectorAll('#clCap .kw').forEach(w => w.classList.toggle('lit', +w.dataset.i <= at)); }
  };
  if(video) camOn();
  callLayout(v, video);   // 12.4: în video, butoanele rare stau sub „Mai mult”
  $('#clMore').onclick = e => { e.stopPropagation(); const open = v.classList.toggle('more'); $('#clMore').setAttribute('aria-expanded', String(open)); poke(); };
  v.addEventListener('click', e => { if(v.classList.contains('more') && !e.target.closest('#clMoreP,#clMore')){ v.classList.remove('more'); $('#clMore').setAttribute('aria-expanded', 'false'); poke(); } });
  // sună întâi, apoi răspunde (la un apel primit ești deja conectat)
  c.state = 'ring'; callState(c.incoming ? 'conectare…' : 'se apelează…', 'ring'); if(!c.incoming) ringback(true);
  const av = callAvail(c); c.av = av; if(av.k === 'sleepy') c.sleepy = true;   // 12.6
  if(av.k === 'miss' || av.k === 'decl'){ callRefuse(c, av); return; }
  setTimeout(() => {
    ringback(false); if(call !== c) return;
    callWake(c, true);
    c.t0 = Date.now(); v.classList.add('live');
    if(c.duoG) duoCallJoin(c);
    c.tick = setInterval(() => { if(call !== c) return; const s = Math.floor((Date.now() - c.t0) / 1000), t = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); $('#clTime').textContent = t; $('#clTimeV').textContent = t; }, 500);
    poke();
    const u = S.userName.trim() || 'el';
    // apel video făcut de el: el spune primul cuvânt
    if(c.video && !c.incoming){
      c.state='idle';
      c.awaitFirstTurn = true;
      callState('conectat · spune tu primul salut', 'listen');
      callListen();
    } else {
    callReply({pro:true, note: c.incoming
      ? `(Notă de regie, nu o menționa ca atare: TU l-ai sunat pe ${u} ${c.video ? 'pe video' : 'pe telefon'} și el tocmai a răspuns. Începe tu: salută-l și spune firesc de ce suni${opts.reason ? ' („' + opts.reason + '”)' : ' (ți-era dor să-i auzi vocea, ai ceva să-i povestești sau ai o întrebare, după ce faci acum)'}. ${callFix(c)}.)`
      : `(Notă de regie, nu o menționa ca atare: ${u} te sună acum ${c.video ? 'pe video' : 'pe telefon'} și tu răspunzi. Salută-l scurt, în felul tău și după ce faci acum.${c.sleepy ? ' Apelul te-a trezit: ești somnoroasă, cu lumina stinsă, vorbești încet și pe scurt.' : ''} ${callFix(c)}.)`});
    }
  }, c.incoming ? 700 : 2600 + Math.random() * 2400 + (c.sleepy ? 5000 + Math.random() * 5000 : 0));
}
function callState(t, cls){ const el = $('#clState'); if(el){ el.textContent = t; el.className = cls || ''; } const v = $('.callv'); if(v) v.dataset.st = cls || ''; }
function endCall(){
  if(!call) return;
  const c = call;
  callRememberCut(c);
  call = null; c.alive = false; clearInterval(c.tick); clearTimeout(c.hangT); clearTimeout(c.refT); window.__talk = null; rvStop(); ringback(false); callWake(c, false);
  callStopListening(c); callLateStop(c); clearTimeout(c.micT); callStopBarge(c); clearInterval(c.pollT); clearTimeout(c.fillT); clearTimeout(c.capOldT);
  showHide(c, true);
  if(c.cam){ try{ c.cam.getTracks().forEach(t => t.stop()); }catch(e){jErr(e,'endCall');} }
  try{ ttsCancel(); }catch(e){jErr(e,'endCall');}
  if(busy && live && live.ch === c.ch) busy.abort();
  const sec = c.t0 ? Math.floor((Date.now() - c.t0) / 1000) : 0, dur = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  if(sec > 3 && c.ch && c.c){   // 12.6: apelul rămâne în poveste: un rând în chat, iar ea îl continuă după
    c.ch.msgs.push({id:uid(), role:'ai', text:`${c.video ? '📹 Apel video' : '📞 Apel'} · ${dur}${c.hungBy ? ' · a închis ea' : ''}`, ts:Date.now(), seen:true, callEnd:true});
    c.ch.lastCall = {at:Date.now(), dur, video:!!c.video}; saveChat(c.c, c.ch).catch(e => jErr(e,'endCall'));
    if(cur === c.c && chat === c.ch) setTimeout(() => { try{ renderMsgs(true); }catch(e){jErr(e,'endCall');} }, 400);
  }
  const v = $('.callv');
  if(v){
    const sv = v.querySelector('.cself'); if(sv){ sv.hidden = true; sv.srcObject = null; }
    // ecran de final: cine, cât, apoi se închide
    v.insertAdjacentHTML('beforeend', `<div class="cend"><div class="cendin">${avatarHTML(c.c)}<b>${c.video ? '📹 Apel video' : '📞 Apel'} încheiat</b><small>${c.endTxt ? esc(c.c.name) + ' ' + c.endTxt : c.hungBy ? esc(c.c.name) + ' a închis' : esc(c.c.name)}${sec ? ' · ' + dur : c.endTxt ? '' : ' · neconectat'}</small>${sec > 3 ? `<div class="cendb"><button type="button" id="clAgain">${ICO.cam.replace('<svg', '<svg style="display:' + (c.video ? 'inline' : 'none') + '"')}<span>${c.video ? 'Sună din nou' : '📞 Sună din nou'}</span></button></div>` : ''}</div></div>`); hydrate(v);   // 12.4
    const outT = setTimeout(() => { v.classList.add('out'); setTimeout(() => v.remove(), 300); }, sec > 3 ? 3200 : 500);
    const ag = v.querySelector('#clAgain'); if(ag) ag.onclick = () => { clearTimeout(outT); v.remove(); setTimeout(() => { if(!call && cur && cur.id === c.c.id) startCall({video:c.video}); }, 60); };
  }
}
// 8.14: textul de rostit, curățat la fel și pe bucăți (cât se scrie) și la final
function callClean(t){
  let x = String(t || '');
  for(let k = 0; k < 4; k++) x = x.replace(/^\s*\[[^\]\n]*\]\s*/, '');                       // [❤️] [vocal] de la început
  x = x.split(/\s*\[(?:stare|acum|poz|programez|sun|răspuns|raspuns|sticker|corectur|intr|îi scrie|ii scrie|vest|mut|haine)/i)[0];   // 14.2: și [mut:] [haine:]             // etichetele de la final
  x = x.replace(/\*[^*]*\*/g, ' ').replace(/\*[^*]*$/, ' ').replace(/\[[^\]]*\]/g, ' ');     // acțiuni (și una neterminată)
  return ttsText(plain(faraLiniute(x)), false).replace(/\s{2,}/g, ' ').trimStart();
}

function callSay(c, text, capOff, who, fill, turn){
  const rid = c._rid;
  const queued = c.speechQueue;
  const previous = queued && queued.rid === rid ? queued.done : Promise.resolve();
  const done = previous.then(() => {
    if(call === c && c._rid === rid && !c.interrupted) return callPlaySpeech(c, text, capOff, who, fill, turn);
  }).catch(_je => {jErr(_je,'callSay'); if(call === c && c._rid === rid) callVoiceFail(c, 'playback'); });
  c.speechQueue = {rid, done};
  return done;
}
function callEL(c){ return !!(c && !c.video && c.c.elVoice && S.elKey && !c.elFailed); }
function callELChunk(rest, final, first){
  if(final) return rest;
  // Prefer complete sentences; never start an ElevenLabs request at a comma.
  const ends = [...rest.matchAll(/[.!?…]+["”»)]?(?=\s)/g)];
  if(!ends.length) return '';
  let end = ends[0].index + ends[0][0].length;
  if(!first || end < 12){
    for(const m of ends.slice(1)){
      const next = m.index + m[0].length;
      if(next > 260) break;
      end = next;
    }
    if(first && end < 12) return '';
  }
  return rest.slice(0,end);
}
let elActive = null;
function elStop(){ if(elActive){const job=elActive; job.ac.abort(); if(job.audio) job.audio.pause();} }
function elSettings(ch={}){
  const val=(v,d,min,max)=>v==null||v===''||!Number.isFinite(Number(v))?d:Math.max(min,Math.min(max,Number(v)));
  return {stability:val(ch.elStability,.4,0,1),similarity_boost:val(ch.elSimilarity,.85,0,1),speed:val(ch.elSpeed,.95,.7,1.2)};
}
function elModel(ch={}){return ['eleven_flash_v2_5','eleven_turbo_v2_5','eleven_multilingual_v2','eleven_v4'].includes(ch.elModel)?ch.elModel:'eleven_flash_v2_5';}
function elExpress(ch,text){const v=elSettings(ch); if(ch.elAdaptive!=='on')return v; if(/[?？]\s*$/.test(text))v.stability=Math.max(0,v.stability-.04); else if(/[!！]\s*$/.test(text))v.stability=Math.max(0,v.stability-.06); return v;}
function elOriginal(ch){return elModel(ch)==='eleven_v4';}
function elRequest(id,text,lang,ch){
  const original=elOriginal(ch), model=elModel(ch), v=elSettings(ch);
  return {url:'https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(id)+'/stream?output_format='+(original?'mp3_44100_128':'mp3_22050_32'),body:{text,model_id:model,...(original||model==='eleven_multilingual_v2'?{}:{language_code:lang}),voice_settings:original?{stability:v.stability,similarity_boost:v.similarity_boost}:elExpress(ch,text)}};
}
async function elSpeak(id,text,lang,onStart,ch={},stats){
  if(elActive) throw Error('redare deja activă');
  if(!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw Error('Voice ID invalid');
  const ac=new AbortController(), job={ac,audio:null}; elActive=job; let url;
  const begin=performance.now(); let played=false;
  const timer=setTimeout(()=>ac.abort(),45000);
  try{
    const req=elRequest(id,text,lang,ch);
    const response=await fetch(req.url,{method:'POST',signal:ac.signal,headers:{'xi-api-key':S.elKey.trim(),'Content-Type':'application/json'},body:JSON.stringify(req.body)});
    if(!response.ok) throw Error('HTTP '+response.status);
    if(stats){stats.requests++;stats.chars+=text.length;const n=response.headers.get('character-cost');if(n!==null && Number.isFinite(Number(n))){stats.credits+=Number(n);stats.costKnown++;}}
    // Progressive MP3 via MSE where supported; otherwise retain the proven blob path.
    if(response.body && typeof MediaSource!=='undefined' && MediaSource.isTypeSupported('audio/mpeg')){
      const ms=new MediaSource(); url=URL.createObjectURL(ms); const audio=job.audio=new Audio(url);
      const reader=response.body.getReader();
      try{
        await new Promise((resolve,reject)=>{const abort=()=>reject(new DOMException('Oprit','AbortError')); ac.signal.addEventListener('abort',abort,{once:true}); ms.addEventListener('sourceopen',()=>{ac.signal.removeEventListener('abort',abort);resolve();},{once:true}); audio.onerror=()=>reject(Error('redare audio'));});
        const sb=ms.addSourceBuffer('audio/mpeg');
        const append=value=>new Promise((resolve,reject)=>{const cleanup=()=>{sb.removeEventListener('updateend',done);sb.removeEventListener('error',fail);ac.signal.removeEventListener('abort',abort);};const done=()=>{cleanup();resolve();};const fail=()=>{cleanup();reject(Error('buffer audio'));};const abort=()=>{cleanup();reject(new DOMException('Oprit','AbortError'));};sb.addEventListener('updateend',done);sb.addEventListener('error',fail);ac.signal.addEventListener('abort',abort,{once:true});try{sb.appendBuffer(value);}catch(e){cleanup();reject(e);}});
        const playback=new Promise((resolve,reject)=>{audio.onended=resolve;audio.onerror=()=>reject(Error('redare audio'));ac.signal.addEventListener('abort',()=>reject(new DOMException('Oprit','AbortError')),{once:true});audio.onplaying=()=>{if(!played){played=true;if(stats){stats.starts++;stats.ms+=performance.now()-begin;}if(onStart)onStart();}};}); playback.catch(e => jErr(e,'elSpeak'));
        let requested=false;
        while(true){if(ac.signal.aborted)throw new DOMException('Oprit','AbortError');const part=await reader.read();if(part.done)break;await append(part.value);if(!requested){requested=true;audio.play().catch(_je => (jErr(_je,'elSpeak'),ac.abort()));}}
        clearTimeout(timer);if(ms.readyState==='open')ms.endOfStream();if(!requested)throw Error('audio gol');await playback;return;
      }finally{reader.cancel().catch(e => jErr(e,'elSpeak'));}
    }
    const blob=await response.blob(); clearTimeout(timer);
    if(ac.signal.aborted) throw new DOMException('Oprit','AbortError');
    url=URL.createObjectURL(blob); const audio=job.audio=new Audio(url);
    await new Promise((resolve,reject)=>{
      const stop=()=>reject(new DOMException('Oprit','AbortError'));
      ac.signal.addEventListener('abort',stop,{once:true});
      audio.onended=resolve; audio.onerror=()=>reject(Error('redare audio')); audio.onplaying=()=>{if(!played){played=true;if(stats){stats.starts++;stats.ms+=performance.now()-begin;}if(onStart)onStart();}};
      audio.play().catch(reject);
    });
  }finally{clearTimeout(timer);if(job.audio){job.audio.pause();job.audio.src='';}if(url)URL.revokeObjectURL(url);if(elActive===job)elActive=null;}
}
async function callPlaySpeech(c, text, capOff, who, fill, turn){
  const rid = c._rid;
  const current = () => call === c && c._rid === rid && !c.interrupted;
  if(!current()) return;
  // 9.69: bucăți de cel mult ~170 de caractere, vocea după genul ei, redare prin `ttsPlay` (fără blocaje pe „vorbește”)
  if(!c.video && !who && c.c.elVoice && S.elKey && !c.elFailed){
    if(fill) return;
    let started=false;
    try{
      await elSpeak(c.c.elVoice,text,callSpeechLang(c).slice(0,2),()=>{if(!current())return;started=true;if(c.audioTiming && !c.audioTiming.play){c.audioTiming.play=performance.now();(c.audioTimings ||= []).push({...c.audioTiming});if(c.audioTimings.length>30)c.audioTimings.shift();}c.state='speak';c.speechVoice='ElevenLabs';callState('vorbește','speak');callBarge(c);},c.c,c.elStats ||= {requests:0,chars:0,credits:0,costKnown:0,starts:0,ms:0});
      if(current()){ $('#clCap')?.querySelectorAll('.kw').forEach(w=>{const i=+w.dataset.i;if(i>=capOff && i<capOff+text.length)w.classList.add('lit');}); if(turn){turn.parts.set(capOff,text);callSaveCheckpoint(c,turn,true);} } return;
    }catch(e){if(!current() || e.name==='AbortError')return;c.elFailed=true;toast('ElevenLabs indisponibil: '+e.message+' · voce locală');if(started)return;}
  }
  if(c.vDead && Date.now() - c.vDead < 120e3 && !rvOn(who || c.c)){   // 17.37: vocea n-a pornit: nu mai așteptăm câte 14 secunde la fiecare propoziție
    if(fill) return;
    if(c.state !== 'listen'){ c.state = 'speak'; callState('fără voce · citește', 'speak'); }
    for(const end = Date.now() + Math.max(1200, text.split(/\s+/).length * 330); Date.now() < end && current();) await sleep(100);
    return;
  }
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){ callVoiceFail(c, 'unavailable'); return; }
  const parts = callChunks(text).flatMap(([s, at]) => { let o = 0; return ttsSplitLong(s).map(x => { const r = [x.trim(), at + o]; o += x.length; return r; }); }).filter(([s]) => s);
  const vc = who || c.c, speechLang = callSpeechLang({c:vc}), american = callAmerican(vc);
  let v = callPhoneVoice(speechLang, vc);
  if(american && !v){
    await voxWait();
    if(!current()) return;
    v = callPhoneVoice(speechLang, vc);
  }
  if(!who) c.speechVoice = v ? v.name + ' · ' + v.lang : american ? 'en-US indisponibilă · subtitrări' : '';
  if(american && !v){ callVoiceFail(c, 'en-us-unavailable'); return; }
  return Promise.all(parts.map(([s, at], k) => new Promise(res => {
    const u = new SpeechSynthesisUtterance(s); u.lang = speechLang; if(v) u.voice = v; if(american) u._strictVoice = true; else if(c.video || !vc.elVoice) u._rc = vc; u._rtag = 'apel'; if(fill) u._fill = 1;   // 12.9
    const P = callProso(c, s, text, v); u.pitch = who ? Math.min(2, P.pitch + .14) : P.pitch * (c.sleepy ? .96 : 1); u.rate = P.rate * (c.sleepy && !who ? .9 : 1); u.volume = P.vol;   // 9.98: alt ton pentru a doua voce
    u.onstart = () => { if(!current()) return; u._t0 = performance.now(); if(c.state !== 'listen'){ c.state = 'speak'; callState(who ? who.name + ' vorbește' : 'vorbește', 'speak'); callBarge(c); } };
    u.onboundary = e => {
      if(!current()) return;
      if(turn && Number.isFinite(e.charIndex) && e.charIndex > 0){
        const confirmed = s.slice(0, e.charIndex).trim();
        if(confirmed){
          turn.parts.set(capOff + at, confirmed);
          (turn.partial ||= new Set()).add(capOff + at);
        }
      }
      if(window.__talk) window.__talk(e, capOff + at);
    };
    u.onend = u.onerror = ev => {
      if(!current()){ res(); return; }
      if(ev && ev.type === 'end' && u._t0){
        if(turn){
          turn.parts.set(capOff + at, s);
          turn.partial?.delete(capOff + at);
          callSaveCheckpoint(c, turn, true);
        }
      }   // 9.62
      if(ev && !u._t0 && ev.error && !/interrupted|canceled/.test(ev.error)) callVoiceFail(c, american ? 'en-us-unavailable' : ev.error);   // 9.70: n-a pornit deloc: spunem de ce
      res();
    };
    ttsGate().then(() => { if(current()) ttsPlay(u); else res(); });   // 9.70
  })));
}
// 9.70: vocea n-a pornit: o singură explicație pe apel, cu eroarea motorului și ce poți încerca
function callVoiceFail(c, err){
  VOX.err = {e:err, t:Date.now()};
  if(call === c && err === 'stalled') c.vDead = Date.now();
  if(call !== c || c.vWarned) return; c.vWarned = true;
  const hint = err === 'en-us-unavailable' ? 'activează o voce English (United States) în setările de redare vocală ale telefonului; între timp ai subtitrările' : err === 'unavailable' ? 'poți citi subtitrările în apel'
    : /language|voice/.test(err) ? 'telefonul n-are vocea română instalată: Setări Android → Ieșire text în vorbire → Motor Google → Instalează date vocale → Română'
    : /not-allowed/.test(err) ? 'telefonul n-a permis vocea: atinge o dată ecranul apelului'
    : 'încearcă fără căști Bluetooth sau cu „Întrerup” oprit; din profil → 🎙️ Vocea → „🔧 Verifică vocea” vezi ce răspunde telefonul';
  toast(`🔇 Vocea nu pornește (${err}). ${hint[0].toUpperCase() + hint.slice(1)}.`, 9000);
}
function capAppend(c, text){
  const cap = $('#clCap'); if(!cap) return 0;
  if(!c.capOn){ cap.innerHTML = ''; c.capOn = true; c.capLen = 0; }
  const off = c.capLen; let pos = off;
  cap.insertAdjacentHTML('beforeend', (off ? ' ' : '') + text.split(/(\s+)/).map(w => { const i = pos; pos += w.length; return /\S/.test(w) ? `<span class="kw" data-i="${i}">${esc(w)}</span>` : w; }).join(''));
  c.capLen = pos + 1; cap.classList.remove('old');
  cap.scrollTop = cap.scrollHeight; cap.classList.toggle('ovf', cap.scrollHeight > cap.clientHeight + 2);   /* 12.4: ultimele rânduri */
  return off;
}
async function callReply(opts = {}){
  const c = call; if(!c || (c.ending && !opts.farewell)) return;
  callStopListening(c);
  callStopBarge(c);
  const rid = c._rid = (c._rid || 0) + 1;
  const current = () => call === c && c._rid === rid && !c.interrupted;
  c.state = 'think'; c.capOn = false; c.interrupted = false; callState('se gândește…', 'think'); $('#clCap').innerHTML = '<span class="cdots"><i></i><i></i><i></i></span>';
  // 14.9.1: nu lăsăm apelul blocat la infinit dacă o operațiune anterioară nu eliberează busy.
  const waitStarted = Date.now(); let abortedBusy = null;
  while(busy && current()){
    if(Date.now() - waitStarted >= 60000){
      // Oprim doar generarea din aceeași conversație; nu întrerupem o sarcină din alt chat.
      if(live && live.ch === c.ch && busy){ abortedBusy = busy; try{ abortedBusy.abort(); }catch(e){jErr(e,'callReply');} }
      const recoverUntil = Date.now() + 8000;
      while(busy && busy === abortedBusy && Date.now() < recoverUntil && current()) await sleep(250);
      if(busy){
        if(current()){ c.state = 'idle'; callState('Răspunsul anterior încă rulează. Încearcă din nou.', 'err'); setTimeout(() => { if(call === c && c.state === 'idle') callListen(); }, 1800); }
        return;
      }
      break;
    }
    await sleep(300);
  }
  if(!current()) return;
  const n0 = c.ch.msgs.length;
  const gN = c.guest ? `. ${c.guest.name} e și ea în apel cu voi și vă aude; dacă ${S.userName.trim() || 'el'} i se adresează ei, las-o pe ea să răspundă` : '';   // 9.98 (11)
  const turn = opts.turn;
  if(turn){
    c.resumeCall = null;
    turn.rid = rid;
    c.spokenTurn = turn;
  }
  if(callEL(c) && c.audioTiming) c.audioTiming.request=performance.now();
  const startAt = Date.now(); let slow = false;
  const run = reply(null, {c:c.c, ch:c.ch, tag:'apel', ...opts, fix:(opts.pro ? (opts.fix || '') + callSpeechRules(c) : callFix(c) + callSpeechRules(c)) + gN + (callEL(c) ? ' Real telephone conversation, not written chat. Respond directly to the last spoken thought, in the character’s own established speech style and relationship. Usually one or two short connected sentences; longer only when needed. Start with a meaningful natural reaction, not a generic acknowledgment. Do not routinely ask a question or repeat what the caller said. Preserve emotional continuity, affection, humor and reserve according to the character profile; for a shy, protective goth partner use relaxed, intimate warmth and understated playfulness, not a theatrical persona. Use ordinary spoken vocabulary, contractions where natural, and simple punctuation. No stage directions, scripted hesitations, repeated ellipses or forced fillers.' : '') + (opts.resume || '')});
  const m = c.ch.msgs[n0];
  // vorbește de la prima propoziție gata, cât restul încă se scrie
  let said = 0; const q = [];
  const speakNew = final => {
    if(!m || !current()) return;
    const t = callClean(m.text); if(callEL(c) && t.trim() && c.audioTiming && !c.audioTiming.token)c.audioTiming.token=performance.now(); let rest = t.slice(said);
    if(callEL(c)){ if(elOriginal(c.c)){if(!final)return;}else{rest = callELChunk(rest, final, !said);} if(!rest) return; }
    else if(!final){ let mm = rest.match(/^[\s\S]*?[.!?…]+["”»)]?(?=\s)/);
      if(!mm && !said){ const cm = rest.match(/^[\s\S]*?,(?=\s)/); if(cm && cm[0].trim().split(/\s+/).length >= 5) mm = cm; }   // 9.62: prima bucată pornește și la o virgulă (vorbește mai repede)
      if(!mm || mm[0].trim().length < 2) return; rest = mm[0]; }
    said += rest.length; rest = rest.trim(); if(!rest) return;
    const off = capAppend(c, rest);
    if(callEL(c) && c.audioTiming && !c.audioTiming.queued)c.audioTiming.queued=performance.now();
    q.push(callSay(c, rest, off, undefined, undefined, turn));
  };
  c._jit = {p:(Math.random() * 2 - 1) * .015, r:(Math.random() * 2 - 1) * .02};   // 9.23: aceeași replică, același ton (mică variație de la o replică la alta)
  const shOf = () => { const sw = m && !m._sh && (m.showIdx ? [0, m.showIdx] : m.text && m.text.match(/\[ar[ăa]t:\s*(\d{1,2})\s*\]/i)); if(sw){ m._sh = 1; delete m.showIdx; const it = showList(c)[+sw[1] - 1]; if(it){ m.shown = it.k; showPhoto(c, it); } } };   // 9.23
  const poll = c.pollT = setInterval(() => { if(!current()) return clearInterval(poll);
    if(m && m.text && !m.err){ if(c.late && !c.late.speaking && Date.now() - c.late.at > 700) callLateStop(c); if(!c.late){ shOf(); speakNew(false); } }
    else if(!said && !slow){ const t = Date.now() - startAt;   // 17.37: rețea agățată
      if(t > 25e3 && busy && live && live.ch === c.ch){ slow = true; busy.abort(); } else if(t > 7000 && c.state === 'think') callState('legătura e lentă…', 'think'); } }, 120);
  // 9.62: dacă răspunsul întârzie, un „hm…” scurt, ca un om care se gândește (local, fără cost; nu la începutul apelului, nu în altă limbă)
  clearTimeout(c.fillT); const fill = c.fillT = !callEL(c) && !opts.pro && !learnOn(c.c) && S.callFill !== 'off' ? setTimeout(() => {
    const rvq = !callAmerican(c.c) && rvOn(c.c);   // 12.9: cu vocea reală, „hm…” acoperă și așteptarea sunetului primei propoziții
    if(call !== c || c.state !== 'think' || (said && !rvq) || c.interrupted || (!rvq && m && callClean(m.text || '').length > 3)) return;
    const question = /\?\s*$/.test(c.lastHeard || '');
    const language = callSpeechLang(c).slice(0, 2);
    if(language !== 'en' && language !== 'ro') return;
    const F = language === 'en' ? (question ? ['Hmm…', 'Let me think…'] : ['Mm-hmm…', 'I see…']) : (question ? ['Păi…', 'Stai…'] : ['Îhî…', 'Aha…', 'Da…']);
    if(rvq || Math.random() < .65) q.push(callSay(c, F[Math.floor(Math.random() * F.length)], 0, undefined, rvq));
  }, 1100) : 0;
  try{ await run; } catch(e){jErr(e,'callReply');}
  clearInterval(poll); clearTimeout(fill);
  const saveCutReply = async () => {
    if(c.cutReply?.rid !== rid || !m || m.err) return;
    const heard = c.cutReply.text;
    if(!heard) return;   // 17.37: nimic auzit: dropEmpty o scoate din chat
    m.text = /[.!?…]$/.test(heard) ? heard : heard + '…';
    if(m.alts) m.alts[m.alt || 0] = m.text;
    m.call = true; await saveChat(c.c, c.ch);
  };
  // 17.37: o replică pe care n-a apucat s-o spună nu lasă în chat un rând roșu
  const dropEmpty = async () => { const k = m ? c.ch.msgs.indexOf(m) : -1; if(k < 0 || !(m.err || !String(m.text || '').trim() || c.dropRid === rid || (c.cutReply?.rid === rid && !c.cutReply.text))) return false; c.ch.msgs.splice(k, 1); await saveChat(c.c, c.ch); return true; };
  if(!current()){ if(!(await dropEmpty())) await saveCutReply(); return; }
  if(!m || m.err){
    const why = slow ? 'Fără răspuns de la server.' : (m && m.err) || 'n-a mers', fatal = /^(400|401|403|404)\b|credit|billing|cheia/i.test(why); callLateStop(c);
    if(m) m.err = m.err || why; await dropEmpty(); if(!current()) return;
    if(!fatal && !opts.again){   // încă o dată, singur, când revine internetul (cel mult 8 secunde)
      callState('legătura e slabă, mai încerc…', 'think'); await sleep(1200); for(let k = 0; k < 28 && navigator.onLine === false && current(); k++) await sleep(250);
      if(current()) await callReply({...opts, again:1}); return;
    }
    if(fatal) toast('⚠️ ' + why, 7000);
    callState(fatal ? '⚠️ ' + why : 'legătura s-a întrerupt', 'err');
    if(!fatal){ const T = {ro:['Alo? Mă auzi?', 'Stai, s-a întrerupt. Mai zi-mi o dată?'], es:['¿Hola? ¿Me oyes?', 'Espera, se cortó. ¿Me lo repites?'], en:['Hello? Can you hear me?', 'Wait, you cut out. Say that again?']}[callSpeechLang(c).slice(0, 2)]; if(T && !callEL(c)){ const t = T[opts.pro ? 0 : 1]; c.capOn = false; await callSay(c, t, capAppend(c, t)); } }
    else await sleep(1500);
    if(!current()) return; callStopBarge(c); c.lastSpeakEnd = Date.now(); c.state = 'idle'; callListen(); return;
  }
  for(let k = 0; k < 60 && c.late && c.late.speaking && current(); k++) await sleep(100);   // încă vorbești: întâi te ascultă
  if(!current()){ await dropEmpty(); return; }
  callLateStop(c);
  m.call = true; if(c.video) m.video = true; shOf(); delete m._sh;
  speakNew(true);
  if(opts.farewell && !q.length) return;
  if(!q.length && !c.interrupted){ c.state = 'idle'; callListen(); return; }
  await Promise.all(q);
  if(!current()){ await saveCutReply(); return; }
  if(turn){
    // A failed chunk can leave readable captions without confirmed playback.
    const heard = callSpokenText(turn);
    const normalize = t => t.replace(/\s+/g, '');
    callSaveCheckpoint(c, turn, normalize(heard) !== normalize(callClean(m.text)));
    if(c.spokenTurn === turn) c.spokenTurn = null;
  }
  $('#clCap').querySelectorAll('.kw').forEach(w => w.classList.add('lit'));
  callStopBarge(c);
  c.lastSpeakEnd = Date.now(); c.ref = null;
  if(opts.farewell) return;
  if(m && /\[\s*[îi]nchid\s*\]/i.test(m.text || '')){ callSheHangs(c, m); return; }   // 12.4: își ia la revedere și închide ea
  if(c.showEl){ clearTimeout(c.showT); c.showT = setTimeout(() => showHide(c), 3500); }   // 9.23: poza arătată rămâne puțin după ce a terminat
  // 9.98 (11): a chemat-o pe cineva pe apel / cea care e deja în apel mai zice și ea ceva
  const jn = m._callJoin; delete m._callJoin;
  if(jn && !c.guest){ const o = socFind(c.c, jn); if(o){ await callGuestJoin(c, o); return; } }
  if(c.guest && !opts.pro && Math.random() < (S.callGuestP != null ? +S.callGuestP : .35)){ await callGuestTurn(c); if(call !== c || c.interrupted) return; }
  c.state = 'idle'; callListen();
}
/* 9.98 (11): apel la trei: o cunoștință de-a ei intră pe apel, cu vocea ei; vorbește când i se adresează sau când are ceva de zis */
async function callGuestJoin(c, o){
  if(!c || call !== c || !o || c.guest || c.ending) return;
  if(c.state === 'speak') callInterrupt(c);
  callStopListening(c);
  callStopBarge(c);
  c.interrupted = false;
  c.guest = o;
  const u = S.userName.trim() || 'el', box = document.querySelector('.callv');
  if(box && !box.querySelector('.cguest')){ box.insertAdjacentHTML('beforeend', `<div class="cguest" id="clGuest">${avatarHTML(o)}<b>${esc(o.name)}</b><small>în apel</small><button type="button" id="clGuestX" aria-label="Scoate din apel">✕</button></div>`); hydrate(box.querySelector('.cguest'));
    $('#clGuestX').onclick = () => callGuestLeave(c); }
  socLogAdd(c.c, o, `${o.name} a intrat în apelul lui ${c.c.name} cu ${u}`, 'join');
  await callGuestTurn(c, 'join');
  if(call === c && !c.ending && !c.interrupted){ c.state = 'idle'; callListen(); }
}
function callGuestLeave(c){
  if(!c || !c.guest) return;
  const o = c.guest; c.guest = null; const el = $('#clGuest'); if(el) el.remove();
  toast(`${o.name} a ieșit din apel`, 2500);
}
async function callGuestTurn(c, kind){
  const o = c && c.guest; if(!o || call !== c) return null;
  const rid = c._rid = (c._rid || 0) + 1;
  const current = () => call === c && c._rid === rid && !c.ending;
  c.state = 'think'; callState(`${o.name} se gândește…`, 'think');
  const u = S.userName.trim() || 'el', clean = t => callClean(t);
  const recent = c.ch.msgs.filter(x => x.text && !x.err && !x.pending).slice(-12).map(x => spk(x, u, c.c.name) + ': ' + clean(x.text).slice(0, 300)).join('\n');
  const prompt = (kind === 'join' ? `${c.c.name} te-a băgat chiar acum în apelul ei cu ${u} (apel ${c.video ? 'video' : 'de voce'}; vorbiți, nu scrieți). Ultimele replici:\n${recent}\n\nSalută-l și intră firesc în discuție` : `Ești în același apel cu ${c.c.name} și ${u} (apel ${c.video ? 'video' : 'de voce'}; vorbiți, nu scrieți). Ultimele replici:\n${recent}\n\nSpune-ți replica: răspunde la ce s-a zis acum, mai ales dacă ți se adresează ție`)
    + `: 1-2 propoziții scurte, vorbite, firești, cu personalitatea ta și cu ce simți față de ${c.c.name} și față de ${u}. Fără acțiuni între asteriscuri, fără etichete, fără nume în față.`;
  let tx = '';
  try{ tx = await stream(guestSys(c.c, o) + callSpeechRules({c:o}), [{role:'user', text:prompt}], {max:200, cid:o.id, tag:'apel'}); }catch(e){jErr(e,'callGuestTurn'); tx = ''; }
  tx = callClean(String(tx || '').replace(new RegExp('^\\s*' + o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), '')).trim();
  if(!tx || !current() || c.guest !== o) return null;
  c.ch.msgs.push({id:uid(), role:'ai', guest:o.id, text:tx, ts:Date.now(), call:true, ...(c.video ? {video:true} : {}), ...(c.duoG === o ? {who:1, gname:o.name} : {})});
  await saveChat(c.c, c.ch);
  if(!current()) return null;
  c.capOn = false; const off = capAppend(c, tx);
  const cap = $('#clCap'); if(cap) cap.insertAdjacentHTML('afterbegin', `<b class="cgn">${esc(o.name)}:</b> `);
  await callSay(c, tx, off, o);
  if(current() && !c.interrupted && cap) cap.querySelectorAll('.kw').forEach(w => w.classList.add('lit'));
  return tx;
}
function callInviteSheet(c){
  const list = circleOf(c.c);
  if(!list.length){ toast(`${c.c.name} nu cunoaște încă pe nimeni dintre personajele tale.`); return; }
  openSheet(`<h4>➕ Cine să intre în apel?</h4><div class="pad"><div class="csoc">${list.map(o => `<button type="button" class="csocr" data-cinv="${esc(o.id)}">${avatarHTML(o)}<span><b>${esc(o.name)}</b><small>${esc(relBetween(c.c, o))}</small></span><i>›</i></button>`).join('')}</div>
    <p class="hint">O cheamă ${esc(c.c.name)}; intră cu vocea ei și vorbește când i te adresezi (îi spui pe nume) sau când are ceva de zis.</p></div>`);
  hydrate($('.sheet'));
  $$('.sheet [data-cinv]').forEach(b => b.onclick = () => { const o = charById(b.dataset.cinv); closeSheet(); if(o && call === c && c.state !== 'think'){ callGuestJoin(c, o); } });
}
// 8.14: o întrerupi vorbind peste ea (sau atingând subtitrarea): se oprește și te ascultă
function callStopBarge(c){
  clearTimeout(c.bargeTimer);
  const r = c.bargeRec;
  c.bargeRec = null;
  try{ if(r) r.abort(); }catch(e){jErr(e,'callStopBarge');}
}
function callInterrupt(c, recognition, result){
  if(call !== c || c.state !== 'speak' || c.ending) return;
  const cap = $('#clCap');
  callRememberCut(c);
  if(c.cutReply?.rid !== c._rid) c.cutReply = {rid:c._rid, text:[...cap.querySelectorAll('.kw.lit')].map(w => w.textContent).join(' ')};
  c._rid = (c._rid || 0) + 1;
  c.interrupted = true;
  if(recognition) c.bargeRec = null;
  callStopBarge(c);
  try{ ttsCancel(); }catch(e){jErr(e,'callInterrupt');}
  if(busy && live && live.ch === c.ch) busy.abort();
  c.lastSpeakEnd = Date.now();
  cap.innerHTML = '';
  c.state = 'idle';
  if(recognition){
    callListen(true, recognition);
    recognition.onresult(result);
  } else {
    c.listenTimer = setTimeout(() => call === c && callListen(true), 200);
  }
}
function callBarge(c){
  if(!SpeechRec || call !== c || c.state !== 'speak' || c.ending ||
     !c.barge || c.muted || c.micFailed || c.bargeRec || c.rec || c.bargeFailed) return;
  let r;
  try{ r = new SpeechRec(); }catch(e){jErr(e,'callBarge'); c.bargeFailed = true; return; }
  r.lang = langOf(c.c); r.interimResults = true;
  c.bargeRec = r;
  c.bargeTimer = setTimeout(() => {
    if(c.bargeRec !== r) return;
    c.bargeFailed = true;
    callStopBarge(c);
  }, 3500);
  r.onstart = () => { if(c.bargeRec === r) clearTimeout(c.bargeTimer); };
  const rid = c._rid;
  const current = () => call === c && c.bargeRec === r && c._rid === rid && c.state === 'speak';
  const words = text => (text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) || []);
  r.onresult = e => {
    if(!current()) return;
    const heard = callTranscript(e);
    const said = new Set(words($('#clCap').textContent));
    const tokens = words(heard);
    const shortStop = callEL(c) && tokens.length===1 && /^(stai|stop|asteapta|wait|opreste)$/.test(tokens[0]) && !said.has(tokens[0]) && Array.from(e.results).some(x=>x.isFinal);
    if(!shortStop && (tokens.length < 2 || tokens.filter(w => said.has(w)).length * 2 >= tokens.length)) return;
    callInterrupt(c, r, e);
  };
  r.onerror = e => {
    if(!current() || ['no-speech', 'aborted'].includes(e.error)) return;
    c.bargeFailed = true;
    callStopBarge(c);
  };
  r.onend = () => {
    if(!current()) return;
    clearTimeout(c.bargeTimer);
    c.bargeRec = null;
    c.bargeTimer = setTimeout(() => {
      if(c._rid === rid) callBarge(c);
    }, IS_ANDROID ? 1500 : 250);
  };
  try{ r.start(); }catch(e){jErr(e,'callBarge'); c.bargeFailed = true; callStopBarge(c); }
}

/* ───────── 👀 8.16: ce vede ea pe camera ta + expresiile ei ───────── */
// 9.5: expresia și după ce spune (când nu a pus tagul [față: …])
function exprFromText(t){
  t = String(t || '').toLowerCase();
  if(/\b(ha(ha)+|hi(hi)+|he(he)+)\b|😂|🤣|😆/.test(t)) return 'ras';
  if(/\b(wow|uau|serios\?|nu pot să cred|pe bune\?)|😮|😲|😱/.test(t)) return 'surpriza';
  if(/😢|😭|🥺|\bîmi pare (atât de )?rău\b|\b(trist|tristă|mi-e dor)\b/.test(t)) return 'trista';
  if(/\bhm+\b|🤔|stai să mă gândesc|nu știu ce să zic/.test(t)) return 'ganditoare';
  if(/😊|☺️|🥰|😍|😘|\b(ce drăguț|ce frumos|mă bucur)\b/.test(t)) return 'zambet';
  return '';
}
// așteaptă până te ascultă (ca nota ei să nu taie ce spui)
async function callWhenFree(c, ms = 25e3){ const t0 = Date.now(); while(call === c && Date.now() - t0 < ms){ if(!c.awaitFirstTurn && c.state === 'listen' && !c.interim && !(busy && live && live.ch === c.ch)) return true; await sleep(400); } return false; }
// 14.3: apelul cu un duo: după salutul primei, intră și a doua (cu vocea ei), prin apelul la trei
async function duoCallJoin(c){
  await sleep(2500); if(!(await callWhenFree(c, 30e3)) || call !== c || c.guest || !c.duoG) return;
  try{ await callGuestJoin(c, c.duoG); }catch(e){jErr(e,'duoCallJoin');}
}
// „👀 Uită-te”: îi arăți ceva și comentează exact ce vede
function callLook(c){
  if(call !== c || !c.video) return;
  if(!c.cam){ toast('Pornește întâi camera (butonul Video).'); return; }
  if(c.state === 'think'){ toast('Stai puțin, se gândește…'); return; }
  const img = callFrame(c, 768, true); if(!img){ toast('Camera nu e gata încă.'); return; }
  if(c.state === 'speak') callInterrupt(c);
  fxBurst('👀', 6); c.lastLook = Date.now(); c.ref = null;
  callReply({liveImg:img, pro:true, note:`(Notă de regie, nu o menționa ca atare: ${S.userName.trim() || 'el'} îți arată ceva la cameră chiar acum (vezi imaginea). Uită-te atent și spune concret ce vezi și ce părere ai, în felul tău, scurt, ca într-un apel video. ${callFix(c)}.)`});
}
// 9.14: poziția corpului (MoveNet Lightning, în telefon): umeri, coate, încheieturi, șolduri — o dată per imagine
let poseP = null; function poseModel(){ if(!poseP){ poseP = faceApi().then(f => f.tf.loadGraphModel('vendor/pose/movenet-lightning.json').then(m => ({tf:f.tf, m}))); poseP.catch(_je => {jErr(_je,'poseModel'); poseP = null; }); } return poseP; }
// ce se știe despre locul și momentul ei (scena din chat, programul, planul în desfășurare)
function callCtx(c){
  const ch = c.ch || {}, w = ch.where && Date.now() - (ch.where.ts || 0) < 6 * 36e5 ? ch.where : {}, lf = lifeNow(c.c);
  return [w.place, w.room, w.activity, w.light, ch.plot && Date.now() - (ch.plot.ts || 0) < 12 * 36e5 ? ch.plot.t : '', lf && lf.w, ch.scene].filter(Boolean).join(' · ').toLowerCase();
}
/* ── 📍 locul în care e (pentru imaginea de apel) ── */
function ambEnv(c){
  const t = callCtx(c), has = re => re.test(t);
  if(has(/(mașin|masin|conduc|volan|taxi|uber|\bcar\b|driving)/)) return 'masina';
  if(has(/(cafenea|cafe\b|café|restaurant|\bbar\b|\bpub\b|mall|coffee|bistro|cofetări|cofetari|cantin|terasă|terasa|terrace)/)) return 'cafenea';
  if(has(/(plaj|beach|malul mării|la mare|\bsea\b)/)) return 'plaja';
  if(has(/(\bparc|grădin|gradin|pădur|padur|munte|\blac\b|\bpark\b|garden|forest|lake)/)) return 'parc';
  if(has(/(stradă|strada|pe drum|în drum|in drum|oraș|oras|centru|stați|stati|metrou|autobuz|tramvai|street|city|downtown|merg(em)? pe jos|spre cas[ăa]|plimb|walking)/)) return 'strada';
  if(has(/(birou|la serviciu|la muncă|la munca|office|ședinț|sedint)/)) return 'birou';
  if(has(/(bucătări|bucatari|kitchen|gătesc|gatesc|cooking)/)) return 'bucatarie';
  if(has(/(\bîn pat\b|\bin pat\b|în pat|pijama|plapum|\bin bed\b|\bculcat|întins|intins în|lying in bed)/)) return 'pat';   // 12.4
  return 'casa';
}
/* ── 🗣️ vocea cu emoție: tonul, viteza și volumul urmează starea ei, propoziția și ora ── */
const PROSO = [
  [/(entuziasm|fericit|vesel|bucuro|încântat|incantat|emoționat|emotionat|amuzat|jucăuș|jucaus|râde|rade|haz|euforic|energic|excitat de)/, {p:.06, r:.07, v:1}],
  [/(trist|obosit|somn|melancol|abătut|abatut|dor\b|singur|îngrijor|ingrijor|deprimat|plâns|plans|abătută)/, {p:-.05, r:-.09, v:.85}],
  [/(supărat|suparat|iritat|nervos|nervoasă|frustrat|gelos|geloasă|bosumflat)/, {p:-.03, r:.03, v:1}],
  [/(tandr|drăgăst|dragast|calm|liniștit|linistit|relaxat|visător|visator|romantic|timid|rușin|rusin|duios|duioasă)/, {p:.01, r:-.06, v:.88}]
];
function callProso(c, s, whole, voice){
  const base = voxBase(c.c, voice === undefined ? phoneVoice(langOf(c.c), c.c) : voice);   // 9.69: tonul de bază după vocea primită
  let p = 0, r = 0, v = 1;
  const mood = ((c.ch.mood && Date.now() - (c.ch.mood.ts || 0) < 3 * 36e5 ? c.ch.mood.t : '')).toLowerCase();
  for(const [re, d] of PROSO) if(re.test(mood)){ p += d.p; r += d.r; v = Math.min(v, d.v); break; }
  const ex = exprFromText(whole || s);
  if(ex === 'ras'){ p += .04; r += .05; } else if(ex === 'trista'){ p -= .04; r -= .07; v = Math.min(v, .88); } else if(ex === 'surpriza'){ p += .07; r += .03; } else if(ex === 'ganditoare') r -= .05;
  const t = String(s).trim();
  if(/!\s*$/.test(t)){ p += .03; r += .03; }
  if(/\?\s*$/.test(t)){ p += .03; r += .02; }
  if(/(…|\.\.\.)\s*$/.test(t)) r -= .06;
  const nw = t.split(/\s+/).filter(Boolean).length; if(nw <= 3) r += .04; else if(nw >= 18) r += .02;
  const h = charNow(c.c).getHours(); if(h >= 23 || h < 6){ r -= .05; p -= .02; v = Math.min(v, .85); }
  const j = c._jit || {p:0, r:0};
  return {pitch:Math.min(1.8, Math.max(.5, base * (1 + p + j.p))), rate:Math.min(1.3, Math.max(.72, .99 * (1 + r + j.r))), vol:v};
}
// o propoziție lungă se rostește în două, la virgula cea mai apropiată de mijloc: o pauză reală, ca la un om
function callChunks(text){
  const t = String(text);
  if(t.length < 70) return [[t, 0]];
  let best = -1, bd = 1e9;
  for(const m of t.matchAll(/,\s+/g)){ const at = m.index + m[0].length; if(m.index < 22 || t.length - at < 18) continue; const dd = Math.abs(at - t.length / 2); if(dd < bd){ bd = dd; best = at; } }
  return best < 0 ? [[t, 0]] : [[t.slice(0, best).trimEnd(), 0], [t.slice(best), best]];
}
let segP = null; function segModel(){ if(!segP){ segP = faceApi().then(f => f.tf.loadGraphModel('vendor/seg/selfie.json').then(m => ({tf:f.tf, m}))); segP.catch(_je => {jErr(_je,'segModel'); segP = null; }); } return segP; }
async function segMask(img){   // 10.8; 17.33: pe firul modelelor
  if(await firReady()){ await tfWarm(['seg']); const bm = await createImageBitmap(img); return tfRun('silueta', () => firAsk('seg', {bm}, [bm]), TF_TO.seg); }
  await segModel(); return tfRun('silueta', () => segMask0(img), TF_TO.seg);
}
async function segMask0(img){   // 256×256, 0…1: cât de sigur e persoană în fiecare punct
  const {tf, m} = await segModel();
  const y = tf.tidy(() => { let o = m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(img), [256, 256]).toFloat().div(255).expandDims(0)); if(Array.isArray(o)) o = o[0]; return o.reshape([256 * 256]); });
  const a = await y.data(); y.dispose();
  let mn = Infinity, mx = -Infinity; for(const x of a){ if(x < mn) mn = x; if(x > mx) mx = x; }
  if(mn < -.05 || mx > 1.05) for(let i = 0; i < a.length; i++) a[i] = 1 / (1 + Math.exp(-a[i]));   // ieșire ne-normalizată → probabilitate
  return a;
}
const smooth01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* ── 🔄 „stai să-ți arăt”: o poză din telefonul ei (din chat și din stories), ținută la cameră ── */
function showWhen(ts){ const d = Math.round((new Date(dayKey(Date.now()) + 'T12:00') - new Date(dayKey(ts) + 'T12:00')) / 864e5); return d <= 0 ? 'azi' : d === 1 ? 'ieri' : `acum ${d} zile`; }
function showList(c){
  if(c._show && Date.now() - c._showAt < 60e3) return c._show;
  const skip = new Set(c.pics || []), out = [];
  const add = (k, ts, scene) => { if(!k || skip.has(k) || !scene || out.some(x => x.k === k) || Date.now() - (ts || 0) > 14 * 864e5) return; out.push({k, ts:ts || 0, scene:String(scene).replace(/\s+/g, ' ').slice(0, 90)}); };
  for(const m of [...c.ch.msgs].reverse()) if(m.role === 'ai' && m.img && !m.err) add(m.img, m.ts, m.scene);
  for(const p of (typeof feedCache !== 'undefined' ? feedCache : []).filter(x => x.cid === c.c.id && x.img)) add(p.img, p.ts, p.scene);
  out.sort((a, b) => b.ts - a.ts); c._show = out.slice(0, 6); c._showAt = Date.now();
  return c._show;
}
function showNote(c){
  if(!c || !c.video || !c.ch || (c.showN || 0) >= 3 || Date.now() - (c.lastShow || 0) < 120e3) return '';
  const L = showList(c); if(!L.length) return '';
  return `. Ai în telefon câteva poze de-ale tale pe care i le poți arăta la cameră, doar dacă vine vorba firesc (rar, nu în fiecare replică): ${L.map((x, i) => `${i + 1}) ${showWhen(x.ts)}: „${x.scene}”`).join('; ')}. Ca să i-o arăți, spune firesc ceva ca „stai să-ți arăt” și adaugă la final [arăt: numărul pozei]`;
}
function showPhoto(c, it){
  const v = $('.callv'); if(!v || !c.video || call !== c || !it) return;
  showHide(c, true);
  const el = document.createElement('div'); el.className = 'cshow';
  el.innerHTML = `<div class="cshphone"><img data-k="${esc(it.k)}" data-show="${esc(it.k)}" alt=""><i class="glare"></i></div><small>📱 ${esc(c.c.name)} îți arată o poză · ${esc(showWhen(it.ts))}</small>`;
  const sv = v.querySelector('.cself'); if(sv) sv.before(el); else v.appendChild(el);
  hydrate(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  setTimeout(() => el.classList.add('settled'), 650);
  v.classList.add('showing'); c.showEl = el; c.lastShow = Date.now(); c.showN = (c.showN || 0) + 1; c.shown = it;
  el.onclick = e => { e.stopPropagation(); showHide(c); };
  clearTimeout(c.showT); c.showT = setTimeout(() => { if(c.state !== 'speak') showHide(c); }, 9000);
}
function showHide(c, now){
  const el = c.showEl; if(!el) return; c.showEl = null; clearTimeout(c.showT);
  const v = $('.callv'); if(v) v.classList.remove('showing');
  if(now){ el.remove(); return; }
  el.classList.remove('on', 'settled'); el.classList.add('out'); setTimeout(() => el.remove(), 500);
}
function callFrame(c, px = 512, force = false){   // un cadru mic din camera ta, doar pentru replica asta (nu se salvează nicăieri)
  try{
    const sv = $('.callv .cself'); if(!c.video || !(c.see || force) || !c.cam || !sv || !sv.videoWidth) return null;
    const k = px / Math.max(sv.videoWidth, sv.videoHeight), cv = document.createElement('canvas');
    cv.width = Math.round(sv.videoWidth * k); cv.height = Math.round(sv.videoHeight * k);
    const g = cv.getContext('2d'); if(c.facing === 'user'){ g.translate(cv.width, 0); g.scale(-1, 1); }
    g.drawImage(sv, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', .7).split(',')[1];
  }catch(e){jErr(e,'callFrame'); return null; }
}
async function callUserSaid(c, t){
  c.awaitFirstTurn = false;
  c.interrupted = false;
  c.lastHeard = t;   // 9.62: pentru „hm…”-ul de dinaintea răspunsului
  const rx = c.reacts.splice(0).join('');
  c.ch.msgs.push(c.lastUm = {id:uid(), role:'user', text:t[0].toUpperCase() + t.slice(1) + (rx ? ` (în timpul apelului ți-a trimis ${rx})` : ''), ts:Date.now(), call:true, video:c.video || undefined, seen:true});
  if(c.resumeCall && Date.now() - c.resumeCall.at >= 24 * 36e5) c.resumeCall = null;
  const previous = c.resumeCall || callPreviousTurn(c);
  const reconnect = !!c.resumeCall;
  const explicitResume = previous && callResumeRequested(t);
  const turn = {
    topic:explicitResume ? previous.topic : t.slice(0, 800),
    priorSpoken:explicitResume ? previous.spoken : '',
    parts:new Map()
  };
  c.continuityTurn = turn;
  callCheckpoint(c, turn, true);
  await saveChat(c.c, c.ch);
  if(call !== c || c.ending || c.state !== 'think') return;
  // 9.98 (11): i te adresezi ei (îi spui pe nume, nu și primei) → răspunde ea
  if(c.guest){ const nt = pnorm(t), g1 = pnorm(c.guest.name).split(' ')[0], h1 = pnorm(c.c.name).split(' ')[0];
    if(g1 && (' ' + nt + ' ').includes(' ' + g1 + ' ') && !(' ' + nt + ' ').includes(' ' + h1 + ' ')){ await callGuestTurn(c); if(call === c && !c.ending && !c.interrupted){ c.state = 'idle'; callListen(); } return; } }
  await callReply({liveImg:callFrame(c), turn,
    resume:callContinuityNote(previous, reconnect)});
}
function callTick(){   // un „tic” discret când e rândul tău (util cu căștile, fără să te uiți la ecran)
  try{ const ac = callTick.ac || (callTick.ac = new (window.AudioContext || window.webkitAudioContext)()); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.value = 880; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.linearRampToValueAtTime(0, t + .09); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1); }catch(e){jErr(e,'callTick');}
}
// A browser recognition session may end before the caller's conversational turn.
function callTranscript(event){
  // 17.37: pe Android, fiecare rezultat poate relua tot ce ai spus până atunci („mi-e”, „mi-e foame”, „mi-e foame și”): rămâne doar cel mai lung
  const flat = t => t.toLocaleLowerCase('ro').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), out = [];
  for(const t of Array.from(event.results, result => result[0].transcript.trim()).filter(Boolean)){
    while(out.length && (flat(t) + ' ').startsWith(flat(out[out.length - 1]) + ' ')) out.pop();
    out.push(t);
  }
  return out.join(' ');
}
function callStopListening(c){
  clearTimeout(c.listenTimer);
  clearTimeout(c.turnTimer);
  clearTimeout(c.backchannelTimer);
  c.backchannelTimer = 0;
  clearTimeout(c.recTimer);
  const r = c.rec;
  c.rec = null;
  c.turn = null;
  c.interim = '';
  try{ if(r) r.abort(); }catch(e){jErr(e,'callStopListening');}
}
/* 17.37: după o pauză scurtă poți continua. Cât timp ea se gândește, microfonul rămâne deschis puțin (același, fără alt bip);
   dacă mai spui ceva, cererea începută se oprește și replica ta se întregește, în loc să se piardă restul. */
function callLateStop(c){
  const L = c.late; c.late = null; clearTimeout(c.lateT);
  if(L) try{ L.r.abort(); }catch(e){jErr(e,'callLateStop');}
}
function callLate(c, r, said, prefix){
  const L = c.late = {r, said, prefix, speaking:false, at:Date.now()}, mine = () => c.late === L, stopIn = ms => { clearTimeout(c.lateT); c.lateT = setTimeout(() => { if(mine()) callLateStop(c); }, ms); };
  const n = t => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
  r.onspeechstart = () => { if(mine()){ L.speaking = true; stopIn(6000); } };
  r.onspeechend = r.onsoundend = () => { if(mine() && L.speaking){ L.speaking = false; stopIn(900); } };
  r.onresult = e => {
    if(!mine() || call !== c || c.state !== 'think' || c.ending) return;
    const full = [prefix, callTranscript(e)].filter(Boolean).join(' ');
    if(n(full) <= n(said) || full.length < said.length + 3) return;   // doar o corectură a ce s-a auzit deja
    clearTimeout(c.lateT); c.late = null;
    c.dropRid = c._rid; c._rid = (c._rid || 0) + 1; clearInterval(c.pollT); clearTimeout(c.fillT);
    if(busy && live && live.ch === c.ch) busy.abort();
    const k = c.ch.msgs.indexOf(c.lastUm); if(k >= 0) c.ch.msgs.splice(k, 1); c.lastUm = null;
    c.state = 'listen'; c.turn = {prefix, latest:'', last:Date.now(), speaking:true, stopping:false, final:false, speechEnded:false};
    callListen(true, r); r.onresult(e);
  };
  r.onerror = r.onend = () => { if(mine()){ c.late = null; clearTimeout(c.lateT); } };
  stopIn(2600);
}
function callCommitTurn(c, text, late){
  const open = late && c.rec && !c.muted ? c.rec : null, prefix = c.turn ? c.turn.prefix : '';
  if(open) c.rec = null;
  if(callEL(c)){const now=performance.now();c.audioTiming={commit:now, silence:Math.max(0,Date.now()-(c.turn?.last||Date.now()))};}
  callStopListening(c);
  if(call !== c || c.ending){ if(open) try{ open.abort(); }catch(e){jErr(e,'callCommitTurn');} return; }
  c.state = 'think';
  callState('se gândește…', 'think');
  if(open) callLate(c, open, text, prefix);
  callUserSaid(c, text).catch(_je => {jErr(_je,'callCommitTurn');
    if(call !== c || c.ending || c.state !== 'think') return;
    toast('N-am putut salva replica. Încearcă din nou.');
    c.state = 'idle';
    callListen(true);
  });
}
function callMicFallback(c, reason, again){
  callStopListening(c);
  // 17.37: dacă microfonul a mers în apelul ăsta, problema e trecătoare (internet, altă aplicație): reîncearcă singur, tot mai rar
  clearTimeout(c.micT); if(again){ c.micTry = (c.micTry || 0) + 1; c.micT = setTimeout(() => callMicAgain(c), Math.min(30e3, 3000 * 2 ** (c.micTry - 1))); }
  c.micFailed = true;
  c.state = 'idle';
  callState(reason, 'err');
  $('#clType').style.display = '';
  if(!c.micWarned){
    c.micWarned = true;
    toast(reason + (again ? ' Reîncerc singur; până atunci poți apăsa „Scrie”.' : ' Apasă „Scrie” sau reîncearcă din „Microfon”.'), 5500);
  }
}
function callMicAgain(c){ if(call !== c || c.ending || !c.micFailed || c.state !== 'idle' || c.muted) return; c.micFailed = false; c.micErrors = 2; callListen(true); }
addEventListener('online', () => { if(call && call.micFailed && call.micOk) callMicAgain(call); });
function callTurnPause(text, turn, video, customAudio = false){
  if(customAudio){if(callHold(text)) return 1900; if(!turn.final || !turn.speechEnded) return 1250; return /[.!?]\s*$/.test(text)?550:750;}
  if(callHold(text)) return 1950;
  return video && turn.final && turn.speechEnded ? 650 : 1200;
}
function callListen(quiet, recognition){
  const c = call;
  if(!c || c.ending || c.rec || !['idle', 'listen'].includes(c.state)) return;
  clearTimeout(c.listenTimer);
  if(c.muted){ callState('microfon oprit'); return; }
  if(!SpeechRec || c.micFailed){ callMicFallback(c, 'Recunoașterea vocală nu este disponibilă.'); return; }
  callStopBarge(c);
  const turn = c.turn || (c.turn = {prefix:'', latest:'', last:0, speaking:false, stopping:false, final:false, speechEnded:false});
  c.state = 'listen';
  callState('te ascultă…', 'listen');
  clearTimeout(c.capOldT);
  c.capOldT = setTimeout(() => {
    if(call === c && c.state === 'listen' && !c.interim) $('#clCap')?.classList.add('old');
  }, 4000);
  if(!quiet && S.callTick !== 'off') callTick();
  const listening = () => call === c && c.turn === turn && c.state === 'listen' && !c.muted;
  const schedule = delay => {
    clearTimeout(c.listenTimer);
    c.listenTimer = setTimeout(() => { if(listening()) callListen(true); }, delay);
  };
  const text = () => [turn.prefix, turn.latest].filter(Boolean).join(' ');
  const pause = () => callTurnPause(text(),turn,c.video,callEL(c));
  const finish = late => { if(listening() && text()) callCommitTurn(c, text(), late === true); };
  const checkPause = () => {
    clearTimeout(c.turnTimer);
    if(!listening() || turn.stopping || !text()) return;
    const remaining = (turn.speaking ? 12000 : pause()) - (Date.now() - turn.last);
    if(remaining > 0){ c.turnTimer = setTimeout(checkPause, remaining); return; }
    if(!c.rec || (callEL(c) && turn.final && turn.speechEnded)){ finish(); return; }
    if(!callEL(c) && turn.final && !turn.speaking){ finish(true); return; }   // 17.37
    turn.stopping = true;
    clearTimeout(c.recTimer);
    c.recTimer = setTimeout(finish, callEL(c)?350:650);
    try{ c.rec.stop(); }catch(e){jErr(e,'checkPause'); finish(); }
  };
  const retry = error => {
    if(document.hidden){ callStopListening(c); c.state = 'idle'; c.hidWait = true; callState('în așteptare, revino în aplicație'); return; }   // 17.37: în fundal telefonul oprește microfonul; nu e o eroare
    const fatal = ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(error);
    c.micErrors = (c.micErrors || 0) + 1;
    if(fatal || c.micErrors >= 3){
      callMicFallback(c, error === 'network' ? 'Recunoașterea vocii are nevoie de internet.' : /allowed/.test(error) ? 'Permite accesul la microfon pentru Taifas.' : 'Microfonul nu este disponibil.', !!c.micOk && error !== 'language-not-supported');
    } else {
      checkPause();
      if(listening() && !turn.stopping) schedule(400 * c.micErrors);
    }
  };
  let r;
  try{ r = recognition || new SpeechRec(); }catch(e){jErr(e,'callListen'); retry('start'); return; }
  c.rec = r;
  const current = () => listening() && c.rec === r;
  const detach = () => {
    clearTimeout(c.recTimer);
    c.rec = null;
    turn.prefix = text();
    turn.latest = '';
    turn.speaking = false;
    c.interim = turn.prefix;
  };
  const activity = speaking => {
    if(!current() || turn.stopping) return;
    turn.speaking = speaking;
    turn.speechEnded = !speaking;
    if(speaking) turn.final = false;
    turn.last = Date.now();
    c.interim = text() || (speaking ? '…' : '');
    if(speaking) c.heardAt = performance.now();
    checkPause();
  };
  r.onstart = () => {
    if(!current()) return;
    clearTimeout(c.recTimer); c.micOk = true;
    $('#clType').style.display = 'none';
  };
  r.onspeechstart = () => activity(true);
  r.onspeechend = () => activity(false);
  r.onsoundend = () => { if(turn.speaking) activity(false); };
  r.onresult = e => {
    if(!current()) return;
    const latest = callTranscript(e);
    if(!latest) return;
    const final = Array.from(e.results).every(result=>result.isFinal === true);
    if(latest === turn.latest){
      if(turn.final !== final){ turn.final = final; checkPause(); }
      return;
    }
    turn.latest = latest;
    turn.final = final;
    clearTimeout(c.recTimer);
    c.micErrors = 0; c.micTry = 0; c.micWarned = false;
    c.interim = text();
    c.heardAt = performance.now();
    const cap = $('#clCap');
    cap.classList.remove('old');
    cap.innerHTML = `<span class="cme">${esc(c.interim)}</span>`;
    if(!turn.stopping){ turn.last = Date.now(); checkPause(); }
    else c.recTimer = setTimeout(finish, callEL(c)?120:300);
  };
  r.onerror = e => {
    if(!current()) return;
    detach();
    if(turn.stopping){ finish(); return; }
    if(e.error === 'no-speech'){ c.micErrors = 0; checkPause(); if(listening()) schedule(250); }
    else if(e.error === 'aborted' && !document.hidden){ checkPause(); if(listening()) schedule(250); }
    else { try{ r.abort(); }catch(err){jErr(err,'callListen');} retry(e.error); }
  };
  r.onend = () => {
    if(!current()) return;
    detach();
    if(turn.stopping){ finish(); return; }
    checkPause();
    if(listening()) schedule(text() ? 100 : 250);
  };
  if(recognition) return;
  r.lang = langOf(c.c); r.interimResults = true; r.continuous = true;
  c.recTimer = setTimeout(() => {
    if(!current()) return;
    detach();
    try{ r.abort(); }catch(e){jErr(e,'callListen');}
    retry('start');
  }, 3500);
  try{ r.start(); }catch(e){jErr(e,'callListen'); detach(); retry('start'); }
}

// 8.14: mâini libere: ecranul rămâne aprins cât ține apelul (și revine după ce te întorci în aplicație)
async function callWake(c, on){
  try{
    if(!on){ if(c.wake){ await c.wake.release(); c.wake = null; } return; }
    if('wakeLock' in navigator){ const w = c.wake = await navigator.wakeLock.request('screen'); w.addEventListener?.('release', () => { if(c.wake === w) c.wake = null; }); }   // 17.37: telefonul îl eliberează când pleci din aplicație
  }catch(e){jErr(e,'callWake');}
}
document.addEventListener('visibilitychange', () => {
  const c = call; if(document.hidden || !c || !c.t0) return;
  if(!c.wake) callWake(c, true);
  if(c.hidWait || (c.micFailed && c.micOk)){ c.hidWait = false; c.micFailed = false; c.micErrors = 0; if(c.state === 'idle' && !c.ending) callListen(true); }   // 17.37
});

/* ═════════ 📹 17.49: apelul video simplu ═════════
   Poza ei pentru locul în care e (făcută o dată, prin același motor ca pozele de profil), vocea ei și conversația. Camera ta se vede
   în colț și, dacă vrei, ea primește un cadru la fiecare replică. Fără gură desenată, clipuri, adâncime, sunete puse sau gesturi.
   „Închide”: întâi își ia la revedere (a doua atingere închide imediat); dacă vă luați la revedere, poate închide și ea ([închid]). */
function vidHintDraw(){
  const h = $('#stVidHint'); if(h){ const f = vidFid(), q = vidQ(), s0 = vidSec();
    if(S.vidS === 'auto') h.textContent = `${vidDurationHint(f)} · randare ${usd4(q.usd * 4)}–${usd4(q.usd * vidMaxSec(f))}${f ? ' · cadrul de final și eventualele refaceri se adaugă' : ''}. Durata cerută în mesaj are prioritate.`;
    else h.textContent = f ? `🎯 1:1, ${S.vidQ === 'clar' ? 'Standard' : 'Ciornă'}, ${s0} s: clipul ${usd4(q.usd * s0)} + cadrul de final (o poză${imgPrice() > 0 ? ', ~' + usd4(imgPrice()) : ''}); dacă fața alunecă, refăcut automat o dată (încă ${usd4(q.usd * s0)}).`
      : `💰 Economic, ${S.vidQ === 'clar' ? 'Clar' : 'Ciornă'}, ${s0} s: ${usd4(q.usd * s0)}; doar primul cadru, fără refacere (fața se măsoară și se arată pe video).${+S.vidS > 6 ? ' Economic merge până la 6 s.' : ''}`; }
}
const CALL_DANGLE = /(?:^|\s)(și|si|că|ca|dar|iar|sau|adică|adica|deci|pentru|fiindcă|fiindca|când|cand|dacă|daca|cu|la|de|pe|în|in|din|un|o|mai|ce|care|cum|unde|să|sa|îmi|imi|mi|mă|ma|te|ne|nu|foarte|prea|al|ăla|aia|eu|tu|parcă|parca|gen|and|but|or|so|because|the|to|with|of)$/i;
const callHold = t => {
  const x = String(t || '').trim();
  return CALL_DANGLE.test(x) || /(?:^|\s)(?:pero|porque|aunque|para|con)$/i.test(x) || /[,:…]$|\.\.\.$/.test(x);
};
// 12.6: nu răspunde mereu (noaptea doarme, la volan / în ședință respinge), dar nu de două ori la rând
function callAvail(c){
  if(c.incoming || S.callReal === 'off' || (window.__said && !window.__callRealTest)) return {k:'ok'};   // __said: rularea automată (testele vechi)
  if(Date.now() - (c.c.refAt || 0) < 20 * 60e3) return {k:'ok'};
  const d = charNow(c.c), h = d.getHours(), hm = h * 60 + d.getMinutes(), t = callCtx(c), r = Math.random();
  if(hm >= 30 && hm < 7 * 60 || /(\bdoarme|adormit|\bsomn\b|asleep|sleeping)/.test(t)) return r < .4 ? {k:'miss', why:'dormeai'} : {k:'sleepy'};
  const b = t.match(/(la volan|conduc|driving|ședință|sedinta|meeting|la sală|la sala|antrenament|\bgym\b|la duș|la dus|shower|cumpărături|cumparaturi|la muncă|la munca|at work|la birou|în tură|in tura|la curs|la doctor|cinema|teatru|concert)/);
  if(b) return r < .35 ? {k:'decl', why:b[1]} : r < .45 ? {k:'miss', why:b[1]} : {k:'ok'};
  return r < .06 ? {k:'miss', why:''} : {k:'ok'};
}
function callRefuse(c, av){
  const miss = av.k === 'miss';
  c.refT = setTimeout(async () => {
    if(call !== c) return;
    c.endTxt = miss ? 'nu răspunde' : 'a respins apelul'; c.c.refAt = Date.now(); saveChars();
    endCall(); history.back();
    const ch = c.ch, cc = c.c, u = S.userName.trim() || 'el', vid = c.video;
    ch.msgs.push({id:uid(), role:'ai', text:miss ? `${vid ? '📹' : '📞'} Nu a răspuns` : `${vid ? '📹' : '📞'} A respins apelul`, ts:Date.now(), seen:true}); await saveChat(cc, ch);
    if(cur === cc && chat === ch) renderMsgs(true);
    const why = av.why ? (av.why === 'dormeai' ? 'dormeai' : 'erai ' + av.why) : 'n-ai putut răspunde';
    setTimeout(async () => {
      if(call || busy) return;
      await reply(null, {c:cc, ch, pro:true, note:miss
        ? `(Notă de regie, nu o menționa ca atare: ${u} te-a sunat ${vid ? 'pe video' : ''} acum câteva minute și n-ai răspuns (${why}). Abia acum ai văzut. Scrie-i un mesaj scurt și firesc${av.why === 'dormeai' ? ', somnoroasă' : ''}.)`
        : `(Notă de regie, nu o menționa ca atare: ${u} te-a sunat ${vid ? 'pe video' : ''} și ai respins apelul pentru că ${why}. Scrie-i acum un mesaj scurt: de ce nu poți vorbi și că-l suni tu în câteva minute.)`});
      if(!$('#vHome').hidden) renderHome();
      if(!miss) setTimeout(() => { if(!call && !inCallEl && !document.hidden && S.callReal !== 'off') showIncoming(cc, {video:vid, reason:'te-a sunat mai devreme și n-ai putut răspunde atunci'}); }, (2 + Math.random() * 6) * 60e3);   // te sună ea înapoi
    }, miss ? (av.why === 'dormeai' ? 3 : 1.5) * 60e3 + Math.random() * 4 * 60e3 : 8000 + Math.random() * 12000);
  }, miss ? 20000 + Math.random() * 6000 : 4500 + Math.random() * 4500);
}
// 12.6: după apel, prima replică pornește de acolo; mai târziu (3–48 h), o singură dată, poate întreba cum a ieșit ceva
function afterCall(ch, opts){
  const lc = ch && ch.lastCall; if(!lc || call || (opts && opts.tag === 'apel')) return '';
  const dt = Date.now() - lc.at;
  if(dt < 3 * 36e5 && !lc.cont){ lc.cont = true; return ` (acum ${gapText(dt)} ați vorbit ${lc.video ? 'pe video' : 'la telefon'}, ${lc.dur}; continuă firesc de acolo, fără un salut nou, și poți pomeni ceva din apel dacă se potrivește)`; }
  if(dt >= 3 * 36e5 && dt < 48 * 36e5 && !lc.ask){ lc.ask = true; if(Math.random() < .5) return ` (dacă se potrivește firesc, poți întreba o dată cum a ieșit ceva din ce ți-a povestit în apelul de acum ${gapText(dt)}; fără insistență)`; }
  return '';
}
/* ═════════ 📹 12.7: imaginea din apel ═════════
   (1) Cadrul de apel (`callFrameMake`): o singură imagine, prin același motor ca avatarele (fața din profil, fișa, verificarea
       feței, cel mult 3 încercări): selfie de apel video, telefonul ținut în mână, față și umeri, cu locul, hainele și lumina de
       acum (din chat). Se păstrează pe loc (`c.callFrames[loc]`, 3 zile) și se refolosește, cu clipurile lui. Când lipsește, apelul
       pornește pe imaginea de trecere, cadrul se face în fundal și apelul trece pe el (ca un telefon mutat), apoi vin clipurile.
   (2) Fără motorul de poze: varianta avatarului viu a momentului (dimineață, seară, noapte, la masă…). (3) Altfel, poza de profil.
   Pozele din chat nu mai intră direct în apel (erau poze făcute de altcineva, cu tot corpul): doar locul și hainele lor. */
const CC_PLACE = {casa:'at home in the living room', pat:'in bed at home, leaning on the pillows', bucatarie:'in the kitchen at home', strada:'outside on the street',
  parc:'outdoors in a park', cafenea:'sitting in a cafe', masina:'sitting in a parked car', birou:'at the office desk', plaja:'at the beach'};
function callFrameOf(cc, env){ const f = cc && cc.callFrames && cc.callFrames[env]; return f && f.k && f.ph === cc.photo && (f.outfit || '') === (cc.outfitLock || '') && f.d != null && f.d <= idMax(cc) ? f.k : null; }
function callPicsNow(cc, ch){
  if(!cc.photo) return [];
  let env = 'casa'; try{ env = ambEnv({c:cc, ch}); }catch(e){jErr(e,'callPicsNow');}
  const fk = callFrameOf(cc, env); if(fk) return [fk];                          // (1) cadrul de apel al locului
  return [cc.photo];                                                            // (3) poza de profil
}
function callFrameCan(){ return S.imgProv !== 'none' && aiReady(); }
async function callFrameMake(cc, ch, env, signal = null, o = {}){
  let w = ch && ch.where && Date.now() - (ch.where.ts || 0) < 6 * 36e5 ? ch.where : {};
  if(o.place) w = {...w, place:o.place, room:''};   // 14.2: camera în care se mută
  const out = cc.outfitLock || (w.outfit && (w.outfitSaid || !physRefOk(cc)) ? w.outfit : '');   // 17.45: fără haine spuse în conversație, cele din profil
  const place = [w.place, w.room].filter(Boolean).join(', ').slice(0, 160) || CC_PLACE[env] || CC_PLACE.casa;
  const shot = `front camera selfie during a video call, the phone held at arm's length, head and shoulders in frame, the face large, sharp and well lit, looking straight into the camera, ${place}${out ? ', wearing ' + out : physRefOk(cc) ? ', in usual clothes' : ''}${w.light ? ', ' + w.light : ''}, natural real moment, ordinary phone front camera photo`;
  const portrait = cc.photo;
  const wardrobe = cc.outfitLock || '';
  let bl = null, bd = 9;
  for(let t = 0; t < 3; t++){
    const r = !t && S.anatomyGuard !== 'off' ? await soloAuto(cc, shot, {kind:'call', tag:'apel', why:'apel', signal}) : await scenePhoto(cc, shot, signal, t ? 'keep exactly the face of the reference: same face shape, eyes, nose, lips, skin and age' : '', {why:'apel'});
    addUsage(cc.id, imgPrice(), 'img', null, 'apel');
    const d = (await localFace(r.blob, cc)).d;
    if(d == null){ if(!bl) bl = r.blob; break; }
    if(d < bd){ bl = r.blob; bd = d; }
    if(d < .42) break;
  }
  if(!bl) throw new Error('cadrul n-a ieșit');
  try{ const R = await finishPerson(cc, {blob:bl, fd:bd < 9 ? bd : null}, shot, signal, {kind:'avatar', tag:'apel'}); bl = R.blob; }catch(e){jErr(e,'callFrameMake');}
  const finalDistance = (await localFace(bl, cc)).d;
  if(cc.photo !== portrait || finalDistance == null || finalDistance > idMax(cc)) return null;
  if(cc.strictIdentity && wardrobe){
    try{ await verifyStudioPhoto(cc, bl, shot, signal, {}); }
    catch(e){ if(e.name === 'AbortError') throw e; return null; }
  }
  try{ if(bl.type === 'image/png') bl = await toJpeg(bl, 1024, .9); }catch(e){jErr(e,'callFrameMake');}
  const k = await saveImg(bl);
  if(cc.photo !== portrait || (cc.outfitLock || '') !== wardrobe){ await delImg(k).catch(e => jErr(e,'callFrameMake')); return null; }
  const old = cc.callFrames && cc.callFrames[env];
  cc.callFrames = {...(cc.callFrames || {}), [env]:{k, at:Date.now(), ph:portrait, d:finalDistance, outfit:wardrobe}};
  if(old && old.k && old.k !== k){ const set = cc.callClips && cc.callClips[old.k]; if(set){ for(const r of Object.values(set.v || {})) if(r && r.k && !r.reuse) delImg(r.k).catch(e => jErr(e,'callFrameMake')); delete cc.callClips[old.k]; } delImg(old.k).catch(e => jErr(e,'callFrameMake')); }
  await saveChars();
  return k;
}
/* 12.9 (2): cadrul de apel se face dinainte, în fundal, pentru locul în care e acum (după ce deschizi chatul și după o poză nouă),
   doar la personajele pe care le-ai sunat pe video. În apel: dacă tot lipsește, cel mult 20 s (`CALL_FRAME_WAIT`); apoi clipurile pornesc
   pe imaginea de acum, iar cadrul rămâne pentru apelul următor (nu se mai schimbă imaginea în mijlocul apelului). */
const CALL_FRAME_WAIT = 20000, CF_PRE = {};
async function callFramePre(id){
  const cc = charById(id); if(!cc || !cc.photo || !callFrameCan() || CF_PRE.job || rwPauseLeft() > 0) return;   // 13.1: nu cât Runware e aglomerat / faci o poză
  try{ if(call) return; }catch(e){jErr(e,'callFramePre');}
  let ch = null; try{ ch = await DB.get(chatKey(cc.id, cc.thread)); }catch(e){jErr(e,'callFramePre');}
  if(!(ch && ch.lastCall && ch.lastCall.video) && !cc.callFrames) return;
  let env = 'casa'; try{ env = ambEnv({c:cc, ch}); }catch(e){jErr(e,'callFramePre');}
  if(callFrameOf(cc, env)) return;
  const k0 = cc.id + ':' + env; if(Date.now() - (CF_PRE[k0] || 0) < 30 * 60e3) return;
  CF_PRE[k0] = Date.now();
  const job = CF_PRE.job = {k:k0, p:callFrameMake(cc, ch, env)};
  try{ await job.p; }catch(e){ console.warn('cadrul de apel (fundal):', e && e.message); } finally { if(CF_PRE.job === job) CF_PRE.job = null; }
}
async function callFrameEnsure(c){
  const cc = c.c; let env = 'casa'; try{ env = ambEnv(c); }catch(e){jErr(e,'callFrameEnsure');}
  if(!c.video || !cc.photo || callFrameOf(cc, env) || !callFrameCan() || c.frameBusy) return;
  c.framePending = true; c.frameBusy = true;
  c.frameCutT = setTimeout(() => { if(call !== c || !c.framePending) return; c.framePending = false; c.frameLate = true; }, window.__cfWait || CALL_FRAME_WAIT);
  const pj = CF_PRE.job && CF_PRE.job.k === cc.id + ':' + env ? CF_PRE.job.p : null;   // se face deja în fundal: îl așteptăm pe acela
  let k = null; try{ k = await (pj || callFrameMake(cc, c.ch, env, RW_CALL_SIG)); }catch(e){jErr(e,'callFrameEnsure'); k = null; }
  clearTimeout(c.frameCutT); c.frameBusy = false;
  if(c.frameLate || call !== c){ c.framePending = false; return; }
  c.framePending = false;
  if(k) callFrameSwitch(c, k);   // altfel rămâne imaginea de acum
}
/* 17.49: resturile din apelurile cu clipuri, gură din cadre și imagini din Animas nu se mai folosesc. Rămân în telefon până
   apasă el pe „Șterge clipurile vechi”; pozele de profil, cele din chat și avatarul viu nu intră aici. */
function callOldKeys(cc){
  const live = new Set([cc.photo, ...Object.values(cc.callFrames || {}).map(f => f && f.k)].filter(Boolean)), out = new Set(), add = k => { if(typeof k === 'string' && k && !live.has(k)) out.add(k); };
  for(const set of Object.values(cc.callClips || {})){ for(const x of Object.values(set && set.v || {})) if(x && !x.reuse) add(x.k); for(const x of set && set.scripted || []) if(x) add(x.k); }
  for(const set of [...Object.values(cc.vfs || {}), ...Object.values(cc.expr || {})]) for(const k of Object.values(set || {})) add(k);
  for(const x of Object.values(cc.libSets || {})) if(x) add(x.fk);
  return [...out];
}
const callOldHas = cc => ['callClips', 'vfs', 'expr', 'libSets', 'libFrames'].some(k => cc[k] && Object.keys(cc[k]).length);
function callOldDraw(){
  const box = $('#stCallOld'); if(!box) return; const n = chars.reduce((a, c) => a + callOldKeys(c).length, 0);
  box.hidden = !chars.some(callOldHas); $('#stCallOldHint').textContent = `${n} ${n === 1 ? 'fișier rămas' : 'fișiere rămase'} din apelurile video de dinainte. Nu se mai folosesc și ocupă loc în telefon.`;
  $('#stCallOldDel').onclick = () => confirmSheet('Ștergi definitiv clipurile vechi de apel? Pozele și avatarele vii rămân.', 'Șterge', async () => { const b = $('#stCallOldDel'); b.disabled = true;
    try{ const m = await callOldDelete(); toast(`🧹 Am șters ${m} ${m === 1 ? 'fișier vechi' : 'fișiere vechi'} de apel`); }catch(e){jErr(e,'callOldDraw'); toast('Nu am putut șterge acum. Mai încearcă o dată.');}
    finally{ b.disabled = false; callOldDraw(); } });
}
async function callOldDelete(){
  let n = 0; const OLD = ['callClips', 'vfs', 'expr', 'libSets', 'libFrames'], ks = [];
  for(const cc of chars) if(callOldHas(cc)){ ks.push(...callOldKeys(cc)); for(const k of OLD) delete cc[k]; }
  await saveChars();
  const kept = JSON.stringify(chars);   // o cheie folosită în altă parte (poză, avatar viu) rămâne
  for(const k of new Set(ks)) if(!kept.includes(k)){ await delImg(k); n++; }
  return n;
}
function callFrameSwitch(c, k){   // trece pe cadrul nou ca un telefon mutat și potrivit din nou
  const cvd = $('.callv .cvid'); if(!cvd) return;
  const version = c.frameSwitch = (c.frameSwitch || 0) + 1;
  const im = document.createElement('img'); im.dataset.k = k; im.dataset.ik = k; im.alt = '';
  const current = () => call === c && c.frameSwitch === version;
  const fail = () => {
    if(im.classList.contains('on')) return;
    im.remove();
  };
  const go = () => {
    if(!current() || !im.isConnected){ im.remove(); return; }
    if(!im.naturalWidth){ fail(); return; }
    cvd.querySelectorAll('img').forEach(i => i.classList.toggle('on', i === im));
    c.pics = [k, ...c.pics.filter(x => x !== k)]; c.pi = 0;
  };
  im.addEventListener('load', go, {once:true});
  im.addEventListener('error', fail, {once:true});
  cvd.appendChild(im); hydrate(cvd);
  setTimeout(fail, 4000);
}

const CALL_BYE = {
  ro:['Pa, pa!', 'Hai, pa!', 'Bine, vorbim. Pa!', 'Pa! Vorbim.'],
  en:['Bye!', 'Okay, bye!', 'Talk soon, bye!'],
  es:['¡Hasta luego!'], fr:['À bientôt !'], it:['A presto!'], de:['Bis bald!']
};

async function callAudioFarewell(c, previous){
  const finish = () => { if(call === c){ endCall(); history.back(); } };
  c.hangT = setTimeout(finish, 45000); // safety only, not the normal playback deadline
  try{
    // Wait for the cancelled player and previous reply to release their resources.
    if(previous) await Promise.race([previous.catch(e => jErr(e,'callAudioFarewell')), sleep(1500)]);
    const until = Date.now()+2500;
    while(call===c && (elActive || busy) && Date.now()<until) await sleep(50);
    if(call!==c) return;
    if(elActive || busy) return;
    await callReply({pro:true, farewell:true, note:'(Notă de regie: interlocutorul tocmai a apăsat butonul de încheiere a apelului. Spune-i acum o singură replică scurtă și firească de rămas-bun, în limba conversației, potrivită personalității, relației și ultimului subiect. Nu pune întrebări, nu începe un subiect nou, nu folosi indicații scenice sau etichete. Încheie propoziția complet.)'});
  }finally{ finish(); }
}
function callHangup(c){
  if(call !== c) return;
  if(c.ending || !c.t0 || c.state === 'ring'){ endCall(); history.back(); return; }   // a doua atingere (sau încă sună): imediat
  callRememberCut(c);
  c.ending = true; c.state = 'speak';
  callStopListening(c); callLateStop(c);
  callStopBarge(c);
  c._rid = (c._rid || 0) + 1; try{ ttsCancel(); }catch(e){jErr(e,'callHangup');}
  if(busy && live && live.ch === c.ch) busy.abort();
  if(!c.video){
    clearInterval(c.pollT); clearTimeout(c.fillT);
    callState('își ia la revedere…', 'speak');
    toast('Atinge încă o dată ca să închizi imediat.', 1800);
    callAudioFarewell(c, c.speechQueue?.done).catch(e => jErr(e,'callHangup'));
    return;
  }
  callState('își ia la revedere…', 'speak');
  const set = CALL_BYE[callSpeechLang(c).slice(0, 2)] || CALL_BYE.en, w = set[Math.floor(Math.random() * set.length)];
  c.capOn = false; const off = capAppend(c, w); c.interrupted = false; callSay(c, w, off);
  toast('Atinge încă o dată ca să închizi imediat.', 1800);
  c.hangT = setTimeout(() => { if(call === c){ endCall(); history.back(); } }, 1700);
}
function callSheHangs(c, m){
  m.text = m.text.replace(/\s*\[\s*[îi]nchid\s*\]\s*/gi, ' ').trim(); if(m.alts) m.alts[m.alt || 0] = m.text; saveChat(c.c, c.ch);
  c.ending = true; c.hungBy = 1;
  callState(`${c.c.name} închide…`, 'speak');
  c.hangT = setTimeout(() => { if(call === c){ endCall(); history.back(); } }, 900);
}
// în video, butoanele rare (Te vede, Întrerup, Adaugă) și reacțiile stau în panoul „Mai mult”
function callLayout(v, on){
  const P = v.querySelector('#clMoreP'), grid = P && P.querySelector('.cmgrid'), rx = P && P.querySelector('.cmrx'), bar = v.querySelector('.cbtns'), rail = v.querySelector('.vreact'), end = v.querySelector('#clEnd'), more = v.querySelector('#clMore');
  if(!P) return;
  for(const id of ['clFlip', 'clSee', 'clBarge', 'clAdd']){ const b = v.querySelector('#' + id); if(!b) continue; if(on) grid.appendChild(b); else bar.insertBefore(b, more || end); }
  if(rail){ if(on){ for(const b of [...rail.children]) rx.appendChild(b); } else for(const b of [...rx.children]) rail.appendChild(b); }
  if(!on){ v.classList.remove('more'); more?.setAttribute('aria-expanded', 'false'); }
}


/* ───────── 📲 8.14: ea te sună ───────── */
let inCallEl = null;
function ringtone(on){
  try{
    if(!on){ clearInterval(ringtone.t); ringtone.t = 0; if(ringtone.ac){ ringtone.ac.close(); ringtone.ac = null; } try{ navigator.vibrate && navigator.vibrate(0); }catch(e){jErr(e,'ringtone');} return; }
    const ac = ringtone.ac = new (window.AudioContext || window.webkitAudioContext)(); if(ac.resume) ac.resume().catch(e => jErr(e,'ringtone'));
    const note = (f, t0, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.09, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + .05); };
    const play = () => { if(!ringtone.ac) return; const t = ac.currentTime; [659, 784, 988, 784, 659, 988].forEach((f, i) => note(f, t + i * .16, .3)); try{ navigator.vibrate && navigator.vibrate([400, 200, 400]); }catch(e){jErr(e,'play');} };
    play(); ringtone.t = setInterval(play, 2600);
  }catch(e){jErr(e,'ringtone');}
}
async function callNote(c, kind){   // apel nepreluat / respins: rămâne în chat, iar ea îți scrie după
  const ch = cur === c && chat ? chat : await loadChat(c, c.thread || 'main');
  ch.msgs.push({id:uid(), role:'ai', text:kind === 'miss' ? '📞 Apel nepreluat' : '📞 Ai respins apelul', ts:Date.now(), seen:true});
  if(!(chat === ch && !$('#vChat').hidden)) c.unread = (c.unread || 0) + 1;
  await saveChat(c, ch); await saveChars();
  if(!$('#vHome').hidden) renderHome(); else if(chat === ch) renderMsgs(true);
  setTimeout(async () => {
    if(busy || call) return;
    const u = S.userName.trim() || 'el';
    await reply(null, {c, ch, pro:true, note:`(Notă de regie, nu o menționa ca atare: tocmai l-ai sunat pe ${u} și ${kind === 'miss' ? 'n-a răspuns' : 'a respins apelul'}. Scrie-i acum un mesaj scurt și firesc, în felul tău${kind === 'miss' ? '' : ' (poate e ocupat)'}.)`});
    if(!$('#vHome').hidden) renderHome();
  }, 15000 + Math.random() * 25000);
}
function showIncoming(c, opts = {}){
  if(inCallEl || call || !c) return;
  c.inAt = Date.now(); saveChars();
  const video = !!opts.video;
  inCallEl = document.createElement('div'); inCallEl.className = 'incall';
  inCallEl.innerHTML = `<div class="cbg" ${c.photo ? `data-bgk="${esc(photoNow(c))}"` : ''}></div>
    <div class="inmain"><small>${video ? '📹 Apel video' : '📞 Apel'} Taifas</small><div class="inava">${avatarHTML(c)}<i></i><i></i></div><h2>${esc(c.name)}</h2><p>te sună…</p></div>
    <div class="inbtns"><button class="indecl" aria-label="Respinge">${ICO.end}<span>Respinge</span></button>
      <button class="inok" aria-label="Răspunde"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg><span>Răspunde</span></button>
      ${callPics(c, {msgs:[]}).length ? `<button class="invid" aria-label="Răspunde video">${ICO.cam}<span>Video</span></button>` : ''}</div>`;
  document.body.appendChild(inCallEl); hydrate(inCallEl);
  ringtone(true);
  const close = () => { ringtone(false); clearTimeout(t); const el = inCallEl; inCallEl = null; if(el){ el.classList.add('out'); setTimeout(() => el.remove(), 300); } };
  const t = setTimeout(() => { close(); callNote(c, 'miss'); }, 30000);
  inCallEl.querySelector('.indecl').onclick = () => { close(); callNote(c, 'decl'); };
  const answer = async vid => { close();   // 9.23: sunetul apelului pornește din atingerea ta
 if(busy && live) busy.abort(); for(let k = 0; k < 40 && busy; k++) await sleep(150); if(!cur || cur.id !== c.id || $('#vChat').hidden) await openChat(c.id); startCall({video:vid, incoming:true, reason:opts.reason}); };
  inCallEl.querySelector('.inok').onclick = () => answer(video);
  const vb = inCallEl.querySelector('.invid'); if(vb) vb.onclick = () => answer(true);
}
// 8.18: a promis în chat că te sună acum: sună după câteva secunde; dacă ești ocupat sau ai ieșit din aplicație, așteaptă până la 10 minute
const sunT = {};
function callSoon(c, opts){
  if(S.callIn === 'off' || c.callIn === false) return;
  const until = Date.now() + 10 * 60e3, first = Date.now() + 6000 + Math.random() * 9000;
  clearInterval(sunT[c.id]);
  const id = sunT[c.id] = setInterval(() => {
    if(Date.now() < first) return;
    if(Date.now() > until || call){ clearInterval(id); return; }
    if(document.hidden || locked || inCallEl || busy || $('.scrim') || (typeof rec !== 'undefined' && rec)) return;
    clearInterval(id);
    showIncoming(c, opts);
  }, 1500);
}
// din când în când, cineva cu care vorbești te sună singur (cel mult de 2 ori pe zi, doar când e treaz și liber)
function maybeIncoming(){
  if(S.callIn === 'off' || document.hidden || call || inCallEl || busy || locked || !aiReady() || $('.scrim') || ($('#inp') && $('#inp').value.trim()) || (typeof rec !== 'undefined' && rec)) return;   // nu sună cât scrii sau dictezi
  const day = dayKey(Date.now()); if(S.inDay !== day){ S.inDay = day; S.inN = 0; }
  if((S.inN || 0) >= 2 || Math.random() > .025) return;
  const cand = chars.filter(c => c.callIn !== false && c.last && c.lastAt && Date.now() - c.lastAt < 7 * 864e5 && Date.now() - c.lastAt > 2 * 36e5 && Date.now() - (c.inAt || 0) > 20 * 36e5)
    .filter(c => { const lf = lifeNow(c), h = charNow(c).getHours(); return !(lf && lf.b) && h >= 10 && h < 22; });
  if(!cand.length) return;
  const c = cand[Math.floor(Math.random() * Math.min(3, cand.length))];
  S.inN = (S.inN || 0) + 1; saveSettings();
  showIncoming(c, {video:Math.random() < .35});
}
setInterval(maybeIncoming, 90e3);
function openSheet(html){
  closeSheet(true);
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="sheet">${html}</div>`;
  s.addEventListener('click', e => { if(e.target === s || e.target.closest('[data-close]')) closeSheet(); });
  document.body.appendChild(s);
  return s;
}
function closeSheet(next){ $$('.scrim,.viewer,.wrapv').forEach(x => x.remove()); if(next !== true && homeTab === 'worlds' && !$('#vHome').hidden) renderWorlds(); }   // 17.26: Lumi arată ce ai schimbat în fereastră
function sheet(opts){
  openSheet(opts.map((o, k) => `<button class="opt ${o[3] || ''}" data-k="${k}"><i>${o[0]}</i>${esc(o[1])}</button>`).join(''));
  $$('.sheet .opt').forEach(b => b.onclick = () => { closeSheet(); opts[+b.dataset.k][2](); });
}
function confirmSheet(text, okLabel, fn){
  openSheet(`<h4>${esc(text)}</h4><div class="pad btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="shOk">${esc(okLabel)}</button></div>`);
  $('#shOk').onclick = () => { closeSheet(); fn(); };
}
async function viewImg(k, list, meta, vopt = {}){
  if(!list && chat && !$('#vChat').hidden){ const ms = chat.msgs.filter(m => m.img && !m.err); list = ms.map(m => m.img); meta = meta || Object.fromEntries(ms.map(m => [m.img, {ts:m.ts, scene:m.scene}])); }
  if(!list) list = [k];
  meta = meta || {};
  if(!list.includes(k)) list = [k];
  let idx = list.indexOf(k);
  const v = document.createElement('div'); v.className = 'viewer';
  v.innerHTML = `<div class="vbg"></div><img class="vimg" alt="" draggable="false">
    <div class="vtop"><span class="vcount"></span><button class="ib vplay" aria-label="Prezentare" hidden>▶</button><button class="ib x" aria-label="Închide">✕</button></div><div class="vcap"></div>
    <button class="ib vnav l" aria-label="Înapoi">‹</button><button class="ib vnav r" aria-label="Înainte">›</button>
    <div class="vbar"><button class="btn" id="vwFace" hidden>👤 Față</button><button class="btn" id="vwSave">⬇ Salvează</button>${canShareFiles() ? '<button class="btn" id="vwShare">↗️ Trimite</button>' : ''}<button class="btn" id="vwRef" hidden>📌 Reper</button><button class="btn" id="vwRe" hidden>🎲 Alta</button></div>`;
  document.body.appendChild(v);
  const img = v.querySelector('.vimg'), bg = v.querySelector('.vbg');
  let sc = 1, tx = 0, ty = 0;
  const apply = (anim) => { img.style.transition = anim ? 'transform .25s ease' : 'none'; img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; };
  const fit = () => { const r = img.getBoundingClientRect(); return r; };
  async function load(i, dir){
    idx = (i + list.length) % list.length;
    const raw = /^(blob|data):/.test(String(list[idx]));   // 9.24: și variante încă nesalvate (adrese blob:)
    const u = raw ? list[idx] : await imgUrl(list[idx]); if(!u) return;
    v.querySelector('#vwSave').hidden = raw; const shb = v.querySelector('#vwShare'); if(shb) shb.hidden = raw;
    const fb = vopt.face && vopt.face[list[idx]]; v.querySelector('#vwFace').hidden = !fb; v.querySelector('#vwFace').textContent = '👤 Față';
    img.style.transition = 'none'; img.style.opacity = '0';
    img.src = u; bg.style.backgroundImage = `url("${u}")`;
    sc = 1; tx = dir ? dir * 60 : 0; ty = 0; apply();
    await img.decode?.().catch(e => jErr(e,'load'));
    // centrăm: originea transformării e colțul stânga-sus al imaginii afișate
    requestAnimationFrame(() => { img.style.transition = 'transform .25s ease, opacity .2s'; img.style.opacity = '1'; tx = 0; apply(true); });
    v.querySelector('.vcount').textContent = list.length > 1 ? `${idx + 1} / ${list.length}` : '';
    const mt = meta[list[idx]];
    // 7.4: doar data și ora; scena (textul pentru generator) rămâne în apăsare lungă → „Ce scenă a ales”
    v.querySelector('.vcap').innerHTML = mt && mt.ts ? `<b>${esc(fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(mt.ts)))} · ${esc(hhmm(mt.ts))}</b>` : '';
    v.querySelector('.vplay').hidden = list.length < 2;
    v.querySelector('#vwRe').hidden = !(S.imgProv !== 'none' && !busy && aiPicIdx() >= 0);
    { const i = aiPicIdx(); v.querySelector('#vwRef').hidden = !(i >= 0 && cur && refCanGrow(cur, chat.msgs[i])); }   // 10.0 (F9)
    v.querySelectorAll('.vnav').forEach(b => b.hidden = list.length < 2);
  }
  let show = null;
  const stopShow = () => { if(show){ clearInterval(show); show = null; v.querySelector('.vplay').textContent = '▶'; } };
  v.querySelector('.vplay').onclick = () => { if(show){ stopShow(); return; } v.querySelector('.vplay').textContent = '❚❚'; show = setInterval(() => { if(!document.body.contains(v)){ stopShow(); return; } load(idx + 1, 1); }, 3500); };
  const close = () => { stopShow(); v.remove(); };
  v.querySelector('.x').onclick = close;
  v.querySelector('.vnav.l').onclick = () => load(idx - 1, -1);
  v.querySelector('.vnav.r').onclick = () => load(idx + 1, 1);
  v.querySelector('#vwSave').onclick = () => { saveImage(list[idx]); const i = aiPicIdx();   // 10.0 (F9): poza salvată poate deveni reper, doar dacă vrei tu
    if(i >= 0 && cur && refCanGrow(cur, chat.msgs[i])) setTimeout(() => toast('📌 Poza asta seamănă foarte bine. Dacă vrei s-o folosesc ca reper la pozele următoare, apasă „📌 Reper”.', 6000), 2800); };
  v.querySelector('#vwRef').onclick = async () => { const i = aiPicIdx(), b = v.querySelector('#vwRef'); if(i < 0 || !cur) return; b.disabled = true;
    const ok = await refGrow(cur, chat.msgs[i]).catch(e => (jErr(e,'viewImg'),false)); b.disabled = false; b.hidden = true;
    toast(ok ? '📌 A devenit reper pentru pozele următoare. O scoți oricând din profil → Poze → „Poze de referință în plus”.' : 'N-a intrat ca reper: e aproape la fel cu un reper existent sau reperele de acum sunt deja mai apropiate de portret.', 5500); };
  // 🎲 doar pentru pozele trimise de personaj în conversația deschisă
  const aiPicIdx = () => (chat && !$('#vChat').hidden) ? chat.msgs.findIndex(m => m.role === 'ai' && m.img === list[idx]) : -1;
  const reBtn = v.querySelector('#vwRe'); reBtn.onclick = () => { const i = aiPicIdx(); if(i < 0) return; close(); rephotoMenu(i); };
  const sh = v.querySelector('#vwShare'); if(sh) sh.onclick = () => shareImage(list[idx]);
  // 9.24: „👤 Față”: mărește direct pe față (și înapoi la poza întreagă)
  v.querySelector('#vwFace').onclick = () => {
    const fb = vopt.face && vopt.face[list[idx]], btn = v.querySelector('#vwFace'); if(!fb) return;
    if(sc > 1){ sc = 1; tx = 0; ty = 0; apply(true); btn.textContent = '👤 Față'; return; }
    sc = 1; tx = 0; ty = 0; apply();
    const r = img.getBoundingClientRect(), ns = Math.max(1.5, Math.min(5, .55 * Math.min(innerWidth / (fb.w * r.width), innerHeight / (fb.h * r.height))));
    const fx = (fb.x + fb.w / 2) * r.width, fy = (fb.y + fb.h / 2) * r.height;
    sc = ns; tx = innerWidth / 2 - r.left - fx * ns; ty = innerHeight / 2 - r.top - fy * ns; apply(true); btn.textContent = '🧍 Tot corpul';
  };
  // gesturi: ciupit = zoom, tras = mutare (cu zoom) / glisare între poze (fără zoom), tras în jos = închide, dublu-tap = zoom 2,5×
  const pts = new Map(); let start = null, lastTap = 0;
  // poziția de bază (fără transformare) a imaginii; valabilă cât timp tx/ty sunt cele aplicate în DOM
  const base = () => { const r = img.getBoundingClientRect(); return {l:r.left - tx, t:r.top - ty}; };
  const zoomFrom = (st, b, ns, cx, cy) => {
    ns = Math.max(1, Math.min(5, ns));
    const ox = (cx - (b.l + st.tx)) / st.sc, oy = (cy - (b.t + st.ty)) / st.sc;     // punctul de sub degete, în coordonatele imaginii
    sc = ns; tx = cx - b.l - ox * ns; ty = cy - b.t - oy * ns;
    if(sc === 1){ tx = 0; ty = 0; }
  };
  img.addEventListener('pointerdown', e => {
    img.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if(pts.size === 1){
      const now = Date.now();
      if(now - lastTap < 280){ zoomFrom({sc, tx, ty}, base(), sc > 1 ? 1 : 2.5, e.clientX, e.clientY); apply(true); lastTap = 0; start = null; return; }
      lastTap = now;
      start = {x:e.clientX, y:e.clientY, tx, ty, sc};
    } else if(pts.size === 2){
      const [a, b] = [...pts.values()];
      start = {pinch:true, d:Math.hypot(a.x - b.x, a.y - b.y), sc, cx:(a.x + b.x) / 2, cy:(a.y + b.y) / 2, tx, ty, b:base()};
    }
  });
  img.addEventListener('pointermove', e => {
    if(!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if(start.pinch && pts.size >= 2){
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomFrom(start, start.b, start.sc * d / start.d, start.cx, start.cy); apply();
    } else if(!start.pinch){
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if(sc > 1){ tx = start.tx + dx; ty = start.ty + dy; }
      else if(Math.abs(dx) > Math.abs(dy)){ tx = dx; ty = 0; }
      else { ty = Math.max(0, dy); tx = 0; v.style.background = `rgba(0,0,0,${Math.max(.3, 1 - ty / 400)})`; }
      apply();
    }
  });
  const end = e => {
    pts.delete(e.pointerId);
    if(!start) return;
    if(start.pinch){ if(pts.size < 2){ start = null; if(sc <= 1.02){ sc = 1; tx = 0; ty = 0; apply(true); } } return; }
    const dx = e.clientX - start.x, dy = e.clientY - start.y; start = null;
    v.style.background = '';
    if(sc > 1) return;
    if(Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) && list.length > 1){ load(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); return; }
    if(dy > 120){ close(); return; }
    tx = 0; ty = 0; apply(true);
  };
  img.addEventListener('pointerup', end); img.addEventListener('pointercancel', end);
  load(idx);
}

