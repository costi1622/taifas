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
const callFix = c => (c && c.video ? CALL_FIX_V : CALL_FIX)(S.userName.trim() || 'el') + showNote(c) + callLiveRules(c) + (c && c.video && c.exprReady ? '. Începe fiecare replică cu expresia feței tale de acum, exact așa: [față: zâmbet], [față: râs], [față: surpriză], [față: gânditoare], [față: tristă] sau [față: neutră]' : '');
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
  // 9.23: contextul audio pornește acum (din atingere), ca sunetul camerei ei și respirațiile să poată suna mai târziu
  try{ const pre = window.__acPre; window.__acPre = null; call.ac = pre && pre.state !== 'closed' ? pre : new (window.AudioContext || window.webkitAudioContext)(); if(call.ac.resume) call.ac.resume().catch(e => jErr(e,'startCall')); }catch(e){jErr(e,'startCall'); call.ac = null; }
  const lf = lifeNow(CUR);
  const v = document.createElement('div'); v.className = 'callv' + (video ? ' vid v2' : '');   // 14.2: UI nou
  v.innerHTML = `<div class="cbg" ${CUR.photo ? `data-bgk="${esc(photoNow(CUR))}"` : ''}></div>
    ${pics.length ? `<div class="cvid">${pics.map((k, i) => `<img data-k="${esc(k)}" data-ik="${esc(k)}" class="${i ? '' : 'on'}" alt="">`).join('')}<i class="cgrain"></i></div>` : ''}
    <video class="cself" playsinline muted autoplay hidden></video>
    <div class="vtop"><span class="vname">${esc(CUR.name)}<i class="vwave" aria-hidden="true"><b></b><b></b><b></b><b></b></i></span><i class="vsig" aria-hidden="true"><b></b><b></b><b></b><b></b></i><span class="vmeta"><i class="vlive"></i><b id="clTimeV">conectare…</b>${lf && lf.w ? ' · ' + esc(lf.w) : ''}</span><span class="vchips"><span class="vloc" id="clLoc" hidden></span><span class="vper" id="clPer">${call.see ? '👀 te vede' : '🙈 nu te vede'}</span></span><span class="vlivec" id="clLive" hidden></span></div>
    <i class="cgest" id="clGest" aria-live="polite"></i>
    <div class="ctopc"><small id="clTime">00:00</small></div>
    <div class="cmain"><div class="cava">${CUR.photo ? `<img data-k="${esc(photoNow(CUR))}" alt="">` : `<span style="background:${colorFor(CUR)}">${esc(CUR.name[0])}</span>`}<i class="ring"></i></div>
      <h2>${esc(CUR.name)}</h2><p id="clState">se apelează…</p><div class="ccap" id="clCap"></div></div>
    <div class="vreact"><button id="clLook" class="vlook" aria-label="Uită-te">👀<small>Uită-te</small></button>${['❤️', '😂', '😮', '👍'].map(e => `<button data-cr="${e}">${e}</button>`).join('')}${pics.length && S.imgProv !== 'none' && !exprSetOf(CUR, pics[0]) ? '<button id="clExpr" aria-label="Expresii">🎭</button>' : ''}</div>
    <div class="cbtns">
      <button id="clMute" aria-label="Microfon">${ICO.mic}<span>Microfon</span></button>
      <button id="clType" style="display:none" aria-label="Scrie replica"><span>Scrie</span></button>
      ${S.social !== 'off' && S.cross !== 'off' && circleOf(CUR).length ? '<button id="clAdd" aria-label="Adaugă în apel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>Adaugă</span></button>' : ''}
      ${pics.length ? `<button id="clVid" aria-label="Video" class="${video ? 'off' : ''}">${ICO.cam}<span>Video</span></button>` : ''}
      <button id="clFlip" class="vonly" aria-label="Întoarce camera">${ICO.flip}<span>Întoarce</span></button>
      <button id="clSee" class="vonly${call.see ? ' off' : ''}" aria-label="Te vede">${ICO.eye}<span>Te vede</span></button>
      <button id="clBarge" class="${call.barge ? 'off' : ''}" aria-label="Întreruperi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8a8 8 0 0 0 16 0v-3a2 2 0 0 0-4 0"/></svg><span>Întrerup</span></button>
      <button id="clDiag" class="vonly" aria-label="Starea apelului"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v3.5M11 14h.01"/></svg><span>Stare</span></button>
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
  const setVideo = on => { c.video = on; v.classList.toggle('vid', on); callLayout(v, on); const b = $('#clVid'); if(b) b.classList.toggle('off', on); if(on){ camOn(); if(c.t0){ rigStart(c); ambStart(c); } } else { ambStop(c); camOff(); showHide(c, true); } poke(); };
  const vb = $('#clVid'); if(vb) vb.onclick = () => { if(call === c) setVideo(!c.video); };
  $('#clFlip').onclick = () => { c.facing = c.facing === 'user' ? 'environment' : 'user'; camOn(); };
  $('#clSee').onclick = () => { c.see = !c.see; S.callSee = c.see ? 'on' : 'off'; saveSettings(); $('#clSee').classList.toggle('off', c.see); { const pe = $('#clPer'); if(pe) pe.textContent = c.see ? '👀 te vede' : '🙈 nu te vede'; } toast(c.see ? `👁️ ${c.c.name} te vede` : `🙈 ${c.c.name} nu te mai vede (doar te aude)`); };
  { const d = $('#clDiag'); if(d) d.onclick = e => { e.stopPropagation(); callDiagShow(c); }; }   // 13.2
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
  v.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { fxBurst(b.dataset.cr, 10); c.reacts.push(b.dataset.cr); poke(); exprShow(c, b.dataset.cr === '😂' ? 'ras' : b.dataset.cr === '😮' ? 'surpriza' : 'zambet'); });
  $('#clLook').onclick = () => { poke(); callLook(c); };
  if($('#clAdd')) $('#clAdd').onclick = () => { poke(); callInviteSheet(c); };   // 9.98 (11)
  // 8.16: expresiile ei (generate o dată pentru imaginea de bază)
  c.expr0 = pics[0]; if(exprSetOf(c.c, c.expr0)) exprInject(c);
  if(pics.length) vfStart(c);   // 9.5: fața care vorbește
  rvWarm(c);   /* 12.9: replicile scurte, gata dinainte */
  if(video) callFrameEnsure(c);   // 12.7: întâi cadrul de apel (dacă lipsește pentru locul ăsta)
  if(video) setTimeout(() => ccEnsure(c), 50);   // 12.5: clipurile încep să se facă încă de când sună
  // 9.81: gura și clipitul din cadre reale, pregătite o dată pentru imaginea de bază (în fundal; apelul merge între timp)
  if(pics.length && video && S.callSprites !== 'off' && S.imgProv !== 'none') setTimeout(() => { if(call !== c) return; const k0 = pics[0]; if(c.c.vfs && c.c.vfs[k0]) return;
    sprGen(c.c, k0, () => { if(call !== c || !c.vf) return; const im = $('.callv .cvid img.on'); if(im && im.dataset.ik === k0) vfSwitch(c, im); toast('👄 Gura și clipitul ei sunt acum din cadre reale'); }); }, 8000);
  const eb = $('#clExpr'); if(eb) eb.onclick = () => { if(eb.disabled) return; eb.disabled = true; eb.innerHTML = '<span class="spin"></span>'; toast(`🎭 Generez 5 expresii pentru ${c.c.name} (5 poze, o singură dată pentru imaginea asta). Apelul continuă.`, 4500); exprGen(c.c, c.expr0).then(ok => { if(ok){ toast('🎭 Expresiile sunt gata: fața ei reacționează acum'); if(call === c) exprInject(c); } else if(eb.isConnected){ eb.disabled = false; eb.textContent = '🎭'; } }); };
  c.watchT = setInterval(() => callWatch(c), 2000);
  // „vorbește”: imaginea tresare pe cuvinte, iar subtitrarea se aprinde cuvânt cu cuvânt
  window.__talk = (e, off = 0) => {
    if(c.vf && c.vf.ready) vfWord(c, e);   // 9.5: gura se mișcă pe silabe
    else { const cv = v.querySelector('.cvid'); if(cv){ cv.classList.add('w'); clearTimeout(window.__talkT); window.__talkT = setTimeout(() => cv.classList.remove('w'), 110); } }
    if(e && typeof e.charIndex === 'number'){ const at = off + e.charIndex; v.querySelectorAll('#clCap .kw').forEach(w => w.classList.toggle('lit', +w.dataset.i <= at)); }
  };
  // „camera” ei trece încet între pozele din același loc
  if(pics.length > 1) c.picT = setInterval(() => { if(call !== c || c.state === 'speak') return; if(c.exprReady) return; const ims = v.querySelectorAll('.cvid img:not(.ex)'); cvCut(v.querySelector('.cvid')); ims[c.pi].classList.remove('on'); c.pi = (c.pi + 1) % ims.length; ims[c.pi].classList.add('on'); if(c.vf) vfSwitch(c, ims[c.pi]); }, 22000);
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
    // 9.23: sunetul camerei ei, lumina ei, telefonul în mâna ei, prezența ta
    litUpdate(c).then(() => { if(call === c) ambStart(c); }); c.litT = setInterval(() => litUpdate(c), 120e3);
    if(c.video) rigStart(c);
    presStart(c); gestStart(c); lifeStart(c); callLocDraw(c);   // 14.2
    if(c.duoG) duoCallJoin(c);
    callIntro(c); ccEnsure(c);   // 12.4
    callLifeArm(c);   // 12.6: uneori o întrerupe ceva
    c.tick = setInterval(() => { if(call !== c) return; const s = Math.floor((Date.now() - c.t0) / 1000), t = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); $('#clTime').textContent = t; $('#clTimeV').textContent = t; }, 500);
    poke();
    const u = S.userName.trim() || 'el';
    // 14.9.13: user-first on outgoing video calls; no generated intro.
    if(c.video && !c.incoming){
      c.state='idle';
      c.awaitFirstTurn = true;
      c.ccOpening='utilizatorul începe apelul video';
      callState('conectat · spune tu primul salut', 'listen');
      callListen();
    } else {
    callReply({pro:true, note: c.incoming
      ? `(Notă de regie, nu o menționa ca atare: TU l-ai sunat pe ${u} ${c.video ? 'pe video' : 'pe telefon'} și el tocmai a răspuns. Începe tu: salută-l și spune firesc de ce suni${opts.reason ? ' („' + opts.reason + '”)' : ' (ți-era dor să-i auzi vocea, ai ceva să-i povestești sau ai o întrebare, după ce faci acum)'}. ${callFix(c)}.)`
      : `(Notă de regie, nu o menționa ca atare: ${u} te sună acum ${c.video ? 'pe video' : 'pe telefon'} și tu răspunzi. Salută-l scurt, în felul tău și după ce faci acum.${c.sleepy ? ' Apelul te-a trezit: ești somnoroasă, cu lumina stinsă, vorbești încet și pe scurt.' : ''}${c.video && Math.random() < .35 ? ' Poți pomeni în treacăt că-ți potrivești telefonul („stai să mă pun bine”).' : ''} ${callFix(c)}.)`});
    }
  }, c.incoming ? 700 : 2600 + Math.random() * 2400 + (c.sleepy ? 5000 + Math.random() * 5000 : 0));
}
function callState(t, cls){ const el = $('#clState'); if(el){ el.textContent = t; el.className = cls || ''; } const v = $('.callv'); if(v) v.dataset.st = cls || ''; if(call) ambLevel(call, cls === 'listen' ? .7 : 1); }
function endCall(){
  if(!call) return;
  const c = call;
  callRememberCut(c);
  if(c.scriptStop) c.scriptStop();
  call = null; c.alive = false; clearInterval(c.tick); clearInterval(c.picT); clearInterval(c.ccT); clearTimeout(c.hangT); clearTimeout(c.lifeT); clearTimeout(c.refT); window.__talk = null; rvStop(); ringback(false); callWake(c, false); vfStop(c);
  callStopListening(c); callLateStop(c); clearTimeout(c.micT); callStopBarge(c); clearInterval(c.pollT); clearTimeout(c.fillT); clearTimeout(c.capOldT); clearInterval(c.watchT); clearTimeout(c.exT);
  // 9.23
  ambStop(c); clearInterval(c.litT); clearInterval(c.presT); clearInterval(c.gestT); clearTimeout(c.mlT); clearInterval(c.downT); showHide(c, true); if(c.rig){ cancelAnimationFrame(c.rig.raf); c.rig = null; }
  if(c.ac){ const ac = c.ac; setTimeout(() => { try{ ac.close(); }catch(e){jErr(e,'endCall');} }, 900); }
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
/* ═════════ 📹 14.2: apeluri video vii ═════════ */
const ENV_RO = {casa:'în sufragerie', pat:'în dormitor', bucatarie:'în bucătărie', strada:'afară, pe stradă', parc:'în parc', cafenea:'la cafenea', masina:'în mașină', birou:'la birou', plaja:'la plajă'};
const HOME_ENV = ['casa', 'pat', 'bucatarie'];
const MOVE_ENV = {sufragerie:'casa', living:'casa', 'camera de zi':'casa', casa:'casa', 'casă':'casa', dormitor:'pat', pat:'pat', 'bucătărie':'bucatarie', bucatarie:'bucatarie', kitchen:'bucatarie', bedroom:'pat', 'living room':'casa'};
const callEnv = c => { if(c && c.envOver) return c.envOver; try{ return ambEnv(c); }catch(e){jErr(e,'callEnv'); return 'casa'; } };
const liveOn = () => !callHarness() || !!window.__liveTest;   // testele vechi rulează ca înainte
function callLiveRules(c){
  if(!c || !c.video || !liveOn() || ccIsLib(c)) return '';   // 14.7: cu setul din Animas nu se mută și nu se schimbă (ar costa și ar ieși din set)
  const u = S.userName.trim() || 'el', env = callEnv(c), r = [];
  if(+S.callMoves > (c.moves || 0) && HOME_ENV.includes(env) && callFrameCan()) r.push(`ca într-un apel video real, poți (rar, cel mult ${+S.callMoves - (c.moves || 0) === 1 ? 'o dată' : 'de două ori'} în apelul ăsta) să te muți cu telefonul în mână în altă cameră a casei, când e firesc (te duci după ceva, faci ceva acolo) sau când ți-o cere ${u}: atunci încheie replica cu [mut: bucătărie], [mut: dormitor] sau [mut: sufragerie] (acum ești ${ENV_RO[env] || 'acasă'})`);
  if(+S.callOutfit > (c.outfits || 0) && callFrameCan()) r.push(`dacă e firesc (te pregătești de ieșit, ți-e frig sau cald, vii de la sport, mergi la plajă/piscină etc.) sau ți-o cere ${u}, poți să te schimbi de haine: spune că lași telefonul o clipă și încheie replica cu [haine: ținuta nouă, în engleză]; schimbatul nu se vede`);
  return r.length ? '. ' + r.join('. ') : '';
}
function callClean(t){
  let x = String(t || '');
  for(let k = 0; k < 4; k++) x = x.replace(/^\s*\[[^\]\n]*\]\s*/, '');                       // [❤️] [vocal] de la început
  x = x.split(/\s*\[(?:stare|acum|poz|programez|sun|răspuns|raspuns|sticker|corectur|intr|îi scrie|ii scrie|vest|mut|haine)/i)[0];   // 14.2: și [mut:] [haine:]             // etichetele de la final
  x = x.replace(/\*[^*]*\*/g, ' ').replace(/\*[^*]*$/, ' ').replace(/\[[^\]]*\]/g, ' ');     // acțiuni (și una neterminată)
  return ttsText(plain(faraLiniute(x)), false).replace(/\s{2,}/g, ' ').trimStart();
}
// o propoziție pusă la coadă în vocea telefonului; subtitrarea crește odată cu ea
// 9.23: vocea cu emoție (`callProso`): ton, viteză și volum după starea ei, propoziție și oră; frazele lungi în două bucăți, cu pauză reală
// 14.9.3: o replică fixă este permisă numai dacă textul vorbit coincide integral.
// Dacă lipsește clipul sau playerul eșuează, revenim la TTS-ul dinamic existent.
function ccScriptNorm(t){ return String(t || '').normalize('NFKC').toLocaleLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' '); }
function ccScriptMatch(c, text){
  if(!c || !c.video || !ccIsLib(c)) return null;
  const set=ccSet(c), norm=ccScriptNorm(text);
  if(!norm) return null;
  return (set && set.scripted || []).find(x => ccScriptNorm(x.text) === norm) || null;
}
// 14.9.12: conservative, local contextual selection for prerecorded greetings.
// Only a verified greeting clip may replace a short greeting response. This deliberately
// avoids fuzzy matching of arbitrary sentences, which could misrepresent the character.
function ccContextPick(c, heard){
  if(!c || !c.video || !ccIsLib(c) || c.guest || c.scriptStop || c._smartClipUsed || callAmerican(c.c)) return null;
  const set=ccSet(c), items=set && set.scripted || [];
  const msg=ccScriptNorm(heard);
  if(!msg || msg.length>145 || /\b(not|don't|stop|sad|upset|angry|help|emergency|hurt|problem|why|how|when|where)\b/.test(msg)) return null;
  const greeting=/\b(hi|hello|hey|good morning|good evening|missed you|miss you|nice to see you|glad to see you)\b/.test(msg)
    || /\b(buna|salut|neata|dor de tine|mi a fost dor)\b/.test(msg);
  if(!greeting) return null;
  return items.find(x=>{const t=ccScriptNorm(x.text);return /\b(hey|hello|hi)\b/.test(t) && /\b(happy to see you|good to see you|nice to see you)\b/.test(t) && x.k;}) || null;
}
async function ccContextReply(c, item){
  if(call!==c || !item || c.interrupted) return false;
  const rid = c._rid;
  c._smartClipUsed=true; // At most once per call, even if playback fails.
  c.capOn=false;
  const off=capAppend(c,item.text);
  try{ttsCancel();}catch(e){jErr(e,'ccContextReply');}
  const ok=await ccScriptPlay(c,item,item.text,off);
  if(call!==c || c._rid !== rid || c.interrupted) return true;
  if(!ok){c.ccSmartLast='salut contextual: clip indisponibil; răspuns dinamic';return false;}
  c.ccSmartLast='salut contextual: redare completă în apel';
  c.ch.msgs.push({id:uid(),role:'ai',text:item.text,ts:Date.now(),call:true,video:true,seen:true});
  await saveChat(c.c,c.ch).catch(e => jErr(e,'ccContextReply'));
  if(call !== c || c._rid !== rid) return true; const cap=$('#clCap');if(cap)cap.querySelectorAll('.kw').forEach(w=>w.classList.add('lit'));
  c.lastSpeakEnd=Date.now();c.state='idle';callListen();
  return true;
}
// 14.9.4: orice clip cu voce are limită de timp și fallback la TTS dinamic.
// Nu ținem un apel în așteptare dacă playerul nu trimite evenimentul ended.
// 14.9.10: media diagnostics shared by the call player and the isolated preview.
function ccMediaInfo(v){
  const e=v.error;
  return `ready=${v.readyState}, network=${v.networkState}, t=${Number(v.currentTime||0).toFixed(1)}s, duration=${Number.isFinite(v.duration)?v.duration.toFixed(1):'unknown'}, muted=${v.muted}, error=${e?(e.code+': '+(e.message||'media')):'none'}`;
}
async function ccScriptPlay(c, item, text, capOff){
  if(call !== c || c.interrupted || !c.video || !item || c.scriptStop) return false;
  let url;
  const rid = c._rid;
  try { url = await imgUrl(item.k); } catch(e) { c.ccErr='clip cu voce: citire IndexedDB eșuată: '+String(e.message||e); return false; }
  if(!url || call !== c || c._rid !== rid || c.interrupted){c.ccErr='clip cu voce: fișierul nu este disponibil în IndexedDB';return false;}
  const cvd=$('.callv .cvid'); if(!cvd) return false;
  const v=document.createElement('video');
  v.className='cclip scripted-voice'; v.playsInline=true; v.preload='auto'; v.muted=false;
  v.setAttribute('playsinline',''); v.src=url; v.dataset.kind='scripted';
  // The regular role scheduler must not replace the scripted player while it starts.
  const L=c.cl, old=L && L.cur && L.cur!==1 ? L.cur : null;
  let completed=false, cancelWait=null;
  const stop=()=>{
    if(cancelWait) cancelWait();
    try{v.pause();}catch(e){jErr(e,'stop');}
    v.remove();
    if(L && L.cur===v) L.cur=null;
    if(c.scriptStop===stop) c.scriptStop=null;
    if(old && old.isConnected && call===c && L && !L.cur){
      L.cur=old; old.classList.add('on'); old.play().catch(e => jErr(e,'stop'));
    }
    if(cvd && (!L || !L.cur)) cvd.classList.remove('clip-active');
    if(cvd) cvd.classList.remove('scripted-active');
  };
  try{
    cvd.insertBefore(v,cvd.querySelector('.cgrain'));
    c.scriptStop=stop;
    if(L) L.cur=v;
    v.classList.add('on'); cvd.classList.add('clip-active','scripted-active');
    if(old){try{old.pause();old.classList.remove('on');}catch(e){jErr(e,'ccScriptPlay');}}
    const result=await new Promise(resolve=>{
      let done=false, started=false, lastTime=0, lastAdvance=performance.now();
      const finish=(ok,why)=>{if(done)return;done=true;cleanup();if(!ok)c.ccErr='clip cu voce: '+why+' ('+ccMediaInfo(v)+')';resolve(ok);};
      const onStart=()=>{
        started=true;lastAdvance=performance.now();
        if(call === c && c._rid === rid){ c.state = 'speak'; callState('vorbește · video Animas', 'speak'); callBarge(c); }
      };
      const onProgress=()=>{if(v.currentTime>lastTime+.02){lastTime=v.currentTime;lastAdvance=performance.now();}};
      const onEnd=()=>finish(true,'ended');
      const onError=()=>finish(false,'eroare media');
      const cleanup=()=>{['playing','timeupdate'].forEach((name,i)=>v.removeEventListener(name,i?onProgress:onStart));v.removeEventListener('ended',onEnd);v.removeEventListener('error',onError);clearInterval(check);clearTimeout(timer);};
      cancelWait=()=>finish(false,'întrerupt');
      v.addEventListener('playing',onStart);v.addEventListener('timeupdate',onProgress);
      v.addEventListener('ended',onEnd);v.addEventListener('error',onError);
      const check=setInterval(()=>{
        if(call!==c || c._rid !== rid || c.interrupted || !v.isConnected) return finish(false,'apel întrerupt');
        if(!started && performance.now()-begin>6500) return finish(false,'nu a început redarea');
        if(started && !v.paused && performance.now()-lastAdvance>6500) return finish(false,'redarea nu avansează');
      },250);
      const begin=performance.now();
      const timer=setTimeout(()=>finish(false,'timeout redare'),45000);
      try{Promise.resolve(v.play()).catch(e=>finish(false,'play() refuzat: '+String(e.message||e)));}
      catch(e){finish(false,'play() a aruncat: '+String(e.message||e));}
    });
    completed=result;
    if(result) c.ccVoiceLast='redare completă · '+ccMediaInfo(v);
    return completed;
  }catch(e){c.ccErr='clip cu voce: '+String(e.message||e);return false;}
  finally{
    stop();
    if(call === c && c._rid === rid) callStopBarge(c);
  }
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
  // Prioritate doar pentru replici fixe identice; în orice alt caz rămâne vocea Taifas.
  if(!who && !fill && c.video && !c.scriptStop && !callAmerican(c.c)){
    const item=ccScriptMatch(c,text);
    if(item && await ccScriptPlay(c,item,text,capOff)){
      if(current() && turn){ turn.parts.set(capOff, text); callSaveCheckpoint(c, turn, true); }
      return;
    }
  }
  if(!current()) return;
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
    u.onstart = () => { if(!current()) return; u._t0 = performance.now(); if(!who) ccTalk(c, true); if(c.state !== 'listen'){ c.state = 'speak'; if(!who && c.video){ c.faceSpeech = u; vfUtter(c, u); } callState(who ? who.name + ' vorbește' : 'vorbește', 'speak'); callBarge(c); } };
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
      vfEndSpeech(c,u);
      if(!current()){ res(); return; }
      if(!who) ccTalk(c, false);   // 12.6
      if(ev && ev.type === 'end' && u._t0){
        vfCalib(u, performance.now() - u._t0);
        if(turn){
          turn.parts.set(capOff + at, s);
          turn.partial?.delete(capOff + at);
          callSaveCheckpoint(c, turn, true);
        }
      }   // 9.62
      if(ev && !u._t0 && ev.error && !/interrupted|canceled/.test(ev.error)) callVoiceFail(c, american ? 'en-us-unavailable' : ev.error);   // 9.70: n-a pornit deloc: spunem de ce
      if(call === c && c.holdNext && c.state === 'speak' && !c.interrupted){ c.holdNext = false; callInterrupt(c); }   // 9.23: ai ieșit din cadru: se oprește la capăt de propoziție
      else if(call === c && k < parts.length - 1 && /(…|\.\.\.)\s*$/.test(s)) callBreath(c, .6);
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
  // 14.9.12: choose a suitable prerecorded greeting before starting the streamed
  // LLM/TTS pipeline; never interrupt a generated sentence midway.
  if(!opts.pro && !opts.fix && (!opts.resume || opts.greetingClip) && c.lastHeard && c.ch.msgs.length && c.ch.msgs[c.ch.msgs.length-1].role==='user'){
    const clip=opts.greetingClip || ccContextPick(c,c.lastHeard);
    if(clip) callLateStop(c);
    if(clip && await ccContextReply(c,clip)) return;
    if(!current()) return;
    if(opts.turn) callSaveCheckpoint(c, opts.turn, true);
    c.state='think'; callState('se gândește…', 'think'); c.capOn=false; const cap=$('#clCap'); if(cap) cap.innerHTML='';
  }
  const n0 = c.ch.msgs.length;
  const pres = opts.pres ? `. Ce ai observat chiar acum la el în apel (reacționează firesc, doar dacă se potrivește, nu ca la o notă): ${opts.pres}` : '';   // 9.23
  const gN = c.guest ? `. ${c.guest.name} e și ea în apel cu voi și vă aude; dacă ${S.userName.trim() || 'el'} i se adresează ei, las-o pe ea să răspundă` : '';   // 9.98 (11)
  const turn = opts.turn;
  if(turn){
    c.resumeCall = null;
    turn.rid = rid;
    c.spokenTurn = turn;
  }
  if(callEL(c) && c.audioTiming) c.audioTiming.request=performance.now();
  const startAt = Date.now(); let slow = false;
  const run = reply(null, {c:c.c, ch:c.ch, tag:'apel', ...opts, fix:(opts.pro ? (opts.fix || '') + callSpeechRules(c) : callFix(c) + pres + callSpeechRules(c)) + gN + (callEL(c) ? ' Real telephone conversation, not written chat. Respond directly to the last spoken thought, in the character’s own established speech style and relationship. Usually one or two short connected sentences; longer only when needed. Start with a meaningful natural reaction, not a generic acknowledgment. Do not routinely ask a question or repeat what the caller said. Preserve emotional continuity, affection, humor and reserve according to the character profile; for a shy, protective goth partner use relaxed, intimate warmth and understated playfulness, not a theatrical persona. Use ordinary spoken vocabulary, contractions where natural, and simple punctuation. No stage directions, scripted hesitations, repeated ellipses or forced fillers.' : '') + (opts.resume || '')});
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
    if(!callEL(c) && !q.length && rest.split(/\s+/).length >= 7 && Math.random() < .45) callBreath(c);   // 9.23: o respirație înainte de o replică mai lungă
    q.push(callSay(c, rest, off, undefined, undefined, turn));
  };
  c._jit = {p:(Math.random() * 2 - 1) * .015, r:(Math.random() * 2 - 1) * .02};   // 9.23: aceeași replică, același ton (mică variație de la o replică la alta)
  const shOf = () => { const sw = m && !m._sh && (m.showIdx ? [0, m.showIdx] : m.text && m.text.match(/\[ar[ăa]t:\s*(\d{1,2})\s*\]/i)); if(sw){ m._sh = 1; delete m.showIdx; const it = showList(c)[+sw[1] - 1]; if(it){ m.shown = it.k; showPhoto(c, it); } } };   // 9.23
  const exOf = () => { shOf(); const x = m && (m.face ? [0, m.face] : m.text && m.text.match(/\[fa[țt][ăa]:\s*([^\]\n]{1,20})\]/i)); if(x && !m._ex){ m._ex = 1; c.face = x[1].trim(); exprShow(c, x[1].trim()); }
    else if(m && m.text && !m._ex && !m._exT){ const k = exprFromText(m.text); if(k){ m._exT = 1; c.face = k; exprShow(c, k); } } };   // 9.5: și după ce spune
  const poll = c.pollT = setInterval(() => { if(!current()) return clearInterval(poll);
    if(m && m.text && !m.err){ if(c.late && !c.late.speaking && Date.now() - c.late.at > 700) callLateStop(c); if(!c.late){ exOf(); speakNew(false); } }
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
  m.call = true; if(c.video) m.video = true; exOf(); delete m._ex; delete m._sh;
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
  if(m) callTags(c, m);   // 14.2: se mută / se schimbă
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
  if(call !== c || c.state !== 'speak' || c.ending || c.away) return;
  const cap = $('#clCap');
  callRememberCut(c);
  if(c.cutReply?.rid !== c._rid) c.cutReply = {rid:c._rid, text:[...cap.querySelectorAll('.kw.lit')].map(w => w.textContent).join(' ')};
  c._rid = (c._rid || 0) + 1;
  c.interrupted = true;
  if(recognition) c.bargeRec = null;
  callStopBarge(c);
  if(c.scriptStop) c.scriptStop();
  ccTalk(c, false);
  vfEndSpeech(c);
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
  if(!SpeechRec || call !== c || c.state !== 'speak' || c.ending || c.away ||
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
const EXPR = {zambet:['😊', 'a big warm genuine smile, eyes smiling'], ras:['😂', 'laughing out loud, eyes squinting with joy, head slightly tilted back'], surpriza:['😮', 'surprised and amazed, eyebrows raised, mouth slightly open'], ganditoare:['🤔', 'thoughtful, a slight smile, eyes looking a little to the side'], trista:['🥺', 'a little sad and touched, soft eyes, gentle pout']};
const EXPR_ALIAS = {zambet:'zambet', 'zâmbet':'zambet', ras:'ras', 'râs':'ras', surpriza:'surpriza', 'surpriză':'surpriza', ganditoare:'ganditoare', 'gânditoare':'ganditoare', 'gânditor':'ganditoare', ganditor:'ganditoare', trista:'trista', 'tristă':'trista', trist:'trista', neutra:'', 'neutră':'', neutru:''};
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
const exprSetOf = (c, k) => c && c.expr && c.expr[k] && Object.keys(c.expr[k]).length >= 3 ? c.expr[k] : null;
function lumaThumb(sv){
  const cv = lumaThumb.cv || (lumaThumb.cv = document.createElement('canvas')); cv.width = 32; cv.height = 24;
  const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(sv, 0, 0, 32, 24);
  const d = g.getImageData(0, 0, 32, 24).data, out = new Uint8Array(32 * 24);
  for(let i = 0; i < out.length; i++) out[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
  return out;
}
const lumaDiff = (a, b) => { let s = 0; for(let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
// cât taci, se uită la tine: dacă în cadru apare ceva nou (alt loc, un animal, un obiect arătat), comentează singură
async function callWatch(c){
  if(call !== c || c.awaitFirstTurn || !c.video || !c.see || !c.cam || c.state !== 'listen' || c.looking || c.interim) return;
  const sv = $('.callv .cself'); if(!sv || !sv.videoWidth) return;
  const th = lumaThumb(sv);
  if(!c.ref){ c.ref = th; return; }
  if(lumaDiff(th, c.ref) < (liveOn() ? 12 : 16)){ c.chg = 0; return; }   // 14.2: mai atentă
  if((c.chg = (c.chg || 0) + 1) < 2) return;                                   // schimbarea trebuie să țină ~4 s
  if(Date.now() - (c.lastLook || c.t0) < (liveOn() ? 20e3 : 30e3) || (c.looks || 0) >= (liveOn() ? 10 : 6) || Date.now() - (c.lastSpeakEnd || 0) < 8e3) return;
  c.looking = true; c.ref = th; c.chg = 0;
  const img = callFrame(c);
  try{
    if(!img) return;
    const j = parseJSON(await stream('Ești ochii unui personaj într-un apel video. Răspunzi DOAR cu JSON valid.', [{role:'user', image:img, text:
`Imaginea e ce se vede acum în camera lui. Înainte se vedea: ${c.lastSeen || 'nu știu'}.
Înainte făcea: ${c.lastDo || 'nu știu'}.
E ceva NOU și demn de remarcat de un prieten într-un apel video (a apărut un animal, cineva lângă el, un obiect pe care i-l arată, a schimbat locul sau camera, a început să mănânce, să bea ceva, s-a întins în pat, e pe drum, face ceva amuzant, s-a schimbat mult lumina)? Mici mișcări sau aceeași scenă nu contează.
JSON: {"nou":false,"ce":"ce se vede acum, 4-12 cuvinte, în română","face":"ce face el acum, 2-8 cuvinte, în română"}`}], {max:160, aux:true, cid:c.c.id, tag:'apel'}));
    c.lastSeen = String(j.ce || c.lastSeen || '').slice(0, 120); if(j.face) c.lastDo = String(j.face).slice(0, 80);   // 14.2: și ce face el
    if(!j.nou || call !== c || !c.see || c.state !== 'listen' || c.interim) return;   // 17.37: „Te vede” oprit între timp
    c.lastLook = Date.now(); c.looks = (c.looks || 0) + 1;
    callReply({liveImg:img, pro:true, note:`(Notă de regie, nu o menționa ca atare: în camera lui tocmai ai observat ceva nou: ${c.lastSeen}${c.lastDo ? '; el acum: ' + c.lastDo : ''}. Reacționează spontan și scurt, ca într-un apel video: o exclamație, o întrebare sau un comentariu firesc despre ce vezi. ${callFix(c)}.)`});
  }catch(e){jErr(e,'callWatch');} finally { c.looking = false; }
}
/* 14.2 (1): gesturile tale, din camera ta (MoveNet Lightning, în telefon, ~6 cadre/s; nimic nu pleacă din telefon).
   Capul: nasul față de mijlocul ochilor (în distanțe dintre ochi): sus-jos de 2 ori = „da”, stânga-dreapta de 2 ori = „nu”.
   Mâinile (încheietura față de umăr, în lățimi de umeri): sus și dintr-o parte în alta = faci cu mâna; ridicată peste nas, ținută =
   vrei să vorbești; întinsă lateral, ținută = arăți spre ceva. */
const GEST_HUD = {nod:'↕ ai dat din cap: da', shake:'↔ ai dat din cap: nu', wave:'👋 îi faci cu mâna', hand:'✋ vrei să vorbești', point:'👉 arăți spre ceva'};
const gestRevs = (v, h) => { let n = 0, dir = 0, ext = v[0]; for(const x of v){ if(dir >= 0 && x < ext - h){ if(dir > 0) n++; dir = -1; ext = x; } else if(dir <= 0 && x > ext + h){ if(dir < 0) n++; dir = 1; ext = x; } else if((dir > 0 && x > ext) || (dir < 0 && x < ext)) ext = x; } return n; };
const gestRange = v => v.length ? Math.max(...v) - Math.min(...v) : 0;
function gestStart(c){
  if(c.gestT || S.callGest === 'off' || !c.video || !liveOn()) return;
  c.gest = {buf:[], last:{}, n:{}, busy:false, err:0}; c.gestT = setInterval(() => gestTick(c), 170);
}
async function gestTick(c){
  const G = c.gest; if(call !== c){ clearInterval(c.gestT); return; }
  if(!G || G.busy || !c.video || !c.see || !c.cam || document.hidden || !c.t0 || c.facing !== 'user' || (c.pres && (!c.pres.here || c.pres.darkAt))) return;   // pe întuneric: nu
  const sv = $('.callv .cself'); if(!sv || !sv.videoWidth) return;
  G.busy = true;
  try{
    const {tf, m} = await poseModel(); if(call !== c) return;
    const kp = tf.tidy(() => m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(sv), [192, 192]).toInt().expandDims(0)));
    const a = (await kp.array())[0][0]; kp.dispose();
    gestFeed(c, a.map(([y, x, sc]) => [x, y, sc]), performance.now());
  }catch(e){jErr(e,'gestTick'); if(++G.err > 25){ clearInterval(c.gestT); c.gestT = null; } } finally { G.busy = false; }
}
// un cadru de puncte (x, y în 0..1, încredere), din imaginea camerei (neoglindită)
function gestFeed(c, K, t){
  const G = c.gest; if(!G) return null;
  const ok = i => K[i] && K[i][2] > .3, S0 = {t};
  if(ok(0) && ok(1) && ok(2)){ const ex = (K[1][0] + K[2][0]) / 2, ey = (K[1][1] + K[2][1]) / 2, ed = Math.hypot(K[1][0] - K[2][0], K[1][1] - K[2][1]) || 1e-3; S0.hx = (K[0][0] - ex) / ed; S0.hy = (K[0][1] - ey) / ed; }
  const sw = ok(5) && ok(6) ? Math.abs(K[5][0] - K[6][0]) : null;
  if(sw && sw > .05) for(const [w, sh, side] of [[9, 5, 'L'], [10, 6, 'R']]) if(ok(w) && ok(sh)) S0[side] = {x:(K[w][0] - K[sh][0]) / sw, y:(K[w][1] - K[sh][1]) / sw, n:ok(0) ? (K[w][1] - K[0][1]) / sw : null};
  G.buf.push(S0); while(G.buf.length && t - G.buf[0].t > 2200) G.buf.shift();
  const since = ms => G.buf.filter(x => t - x.t <= ms);
  let ev = null;
  { const H = since(1700).filter(x => x.hx != null), hx = H.map(x => x.hx), hy = H.map(x => x.hy);
    if(H.length >= 6){
      if(gestRange(hy) > .16 && gestRevs(hy, .055) >= 2 && gestRange(hx) < gestRange(hy) * .7) ev = {k:'nod'};
      else if(gestRange(hx) > .3 && gestRevs(hx, .1) >= 2 && gestRange(hy) < gestRange(hx) * .7) ev = {k:'shake'}; } }
  if(!ev) for(const side of ['L', 'R']){
    const W = since(2000).filter(x => x[side]), up = W.filter(x => x[side].y < -.2);
    if(W.length >= 6 && up.length >= W.length * .6 && gestRange(up.map(x => x[side].x)) > .35 && gestRevs(up.map(x => x[side].x), .12) >= 2){ ev = {k:'wave'}; break; }
    const R = since(800).filter(x => x[side]);
    if(R.length >= 4 && R.every(x => x[side].n != null && x[side].n < 0) && gestRange(R.map(x => x[side].x)) < .25){ ev = {k:'hand'}; break; }
    if(R.length >= 4 && R.every(x => Math.abs(x[side].x) > 1.1 && Math.abs(x[side].y) < .7)){ ev = {k:'point', dir:R[R.length - 1][side].x > 0 ? 'stânga lui' : 'dreapta lui'}; break; }   // imaginea e neoglindită: spre dreapta imaginii = stânga lui
  }
  if(!ev) return null;
  if(t - (G.last[ev.k] || -1e9) < 4000){ return null; }
  G.last[ev.k] = t; G.n[ev.k] = (G.n[ev.k] || 0) + 1; G.buf = [];
  gestOn(c, ev); return ev;
}
function gestOn(c, ev){
  if(call !== c) return;
  { const h = $('#clGest'); if(h){ h.textContent = GEST_HUD[ev.k] || ''; h.classList.add('on'); clearTimeout(c.gestHT); c.gestHT = setTimeout(() => h.classList.remove('on'), 1700); } }
  const u = S.userName.trim() || 'el', now = Date.now(), lastAi = [...c.ch.msgs].reverse().find(m => m.role === 'ai' && m.call);
  const asked = lastAi && /\?\s*$/.test(callClean(lastAi.text || '')) && now - (c.lastSpeakEnd || 0) < 25e3;
  const free = !c.awaitFirstTurn && c.state === 'listen' && !c.interim && !c.looking;
  if(ev.k === 'nod' || ev.k === 'shake'){
    const da = ev.k === 'nod';
    if(free && asked){ c.lastSpeakEnd = 0; callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: ${u} n-a spus nimic, dar a dat din cap că ${da ? 'DA' : 'NU'} la ce l-ai întrebat. Ia asta ca răspunsul lui și continuă firesc și scurt. ${callFix(c)}.)`}); }
    else presNote(c, ev.k, da ? 'a dat din cap aprobator' : 'a clătinat din cap că nu', 20e3);
    return;
  }
  if(ev.k === 'hand'){
    presNote(c, 'hand', 'a ridicat mâna: vrea să spună ceva', 30e3);
    if(c.state === 'speak') callInterrupt(c);
    return;
  }
  if(ev.k === 'wave'){
    if(free && now - (c.waveAt || 0) > 60e3){ c.waveAt = now; callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: ${u} îți face cu mâna în cameră. Fă-i și tu cu mâna și spune ceva scurt și cald, ca într-un apel video. ${callFix(c)}.)`}); }
    else presNote(c, 'wave', 'ți-a făcut cu mâna', 30e3);
    return;
  }
  if(ev.k === 'point'){
    if(!free || !c.see || now - (c.pointAt || 0) < 25e3) return; c.pointAt = now;
    const img = callFrame(c, 768, true); if(!img) return; c.lastLook = now; c.ref = null;
    callReply({liveImg:img, pro:true, note:`(Notă de regie, nu o menționa ca atare: ${u} arată cu mâna spre ceva, spre ${ev.dir} (vezi imaginea). Uită-te și întreabă-l scurt ce e acolo sau spune ce vezi, ca într-un apel video. ${callFix(c)}.)`});
  }
}
/* 14.2 (2): telefonul ținut în mână: din când în când îl mută în cealaltă mână, se așază, îl potrivește, îi alunecă puțin (pe telefon, gratuit) */
const ML_KINDS = ['hand', 'sit', 'adjust', 'slip'];
function lifeStart(c){ if(c.mlT || S.callHand === 'off' || !c.video || !liveOn()) return; const go = () => { c.mlT = setTimeout(() => { lifeMove(c); if(call === c) go(); }, 35e3 + Math.random() * 45e3); }; go(); }
function lifeMove(c, k){
  if(call !== c || !c.video || c.moving || c.dressing || !fxOn()) return null;
  if(!k && !['listen', 'speak'].includes(c.state)) return null;
  k = k || ML_KINDS[Math.floor(Math.random() * ML_KINDS.length)];
  const cvd = $('.callv .cvid'); if(!cvd) return null;
  cvd.classList.remove(...ML_KINDS.map(x => 'ml-' + x)); void cvd.offsetWidth; cvd.classList.add('ml-' + k);
  if(c.amb){ ambEvent(c, 'rustle'); if(k === 'slip') setTimeout(() => call === c && ambEvent(c, 'drop'), 260); }
  setTimeout(() => cvd.classList.remove('ml-' + k), 1600);
  return k;
}
// eticheta locului (sus, lângă nume)
function callLocDraw(c){ const el = $('#clLoc'); if(!el || !c.video) return; const e = callEnv(c); el.textContent = '📍 ' + (ENV_RO[e] || 'acasă'); el.hidden = false; }
function callChip2(c, t){ const el = $('#clLive'); if(!el) return; if(!t){ el.hidden = true; el.textContent = ''; return; } el.textContent = t; el.hidden = false; }
// după replica ei: [mut: …] / [haine: …]
function callTags(c, m){
  if(!c.video || !liveOn() || ccIsLib(c)) return;
  const t = String(m.text || ''), mv = t.match(/\[\s*mut:\s*([^\]\n]{2,40})\]/i), hn = t.match(/\[\s*haine:\s*([^\]\n]{2,200})\]/i);
  if(mv) callMove(c, mv[1]).catch(e => jErr(e,'callTags')); else if(hn) callOutfit(c, hn[1]).catch(e => jErr(e,'callTags'));
}
// așteaptă până te ascultă (ca nota ei să nu taie ce spui)
async function callWhenFree(c, ms = 25e3){ const t0 = Date.now(); while(call === c && Date.now() - t0 < ms){ if(!c.awaitFirstTurn && c.state === 'listen' && !c.interim && !(busy && live && live.ch === c.ch)) return true; await sleep(400); } return false; }
// un clip redat o singură dată peste imagine (drumul dintre camere)
function cvidPlayOnce(c, blob){
  return new Promise(res => { const cvd = $('.callv .cvid'); if(!cvd || call !== c) return res(false);
    const v = document.createElement('video'); v.className = 'cclip cmove'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.src = URL.createObjectURL(blob);
    const done = ok => { clearTimeout(tt); setTimeout(() => { v.remove(); URL.revokeObjectURL(v.src); }, 900); res(ok); };
    const tt = setTimeout(() => done(true), 12000);
    v.addEventListener('ended', () => done(true), {once:true}); v.addEventListener('error', () => done(false), {once:true});
    cvd.insertBefore(v, cvd.querySelector('.cgrain')); v.play().then(() => v.classList.add('on')).catch(_je => (jErr(_je,'cvidPlayOnce'),done(false))); });
}
async function callMove(c, raw){
  const key = String(raw || '').trim().toLowerCase().replace(/[.!]+$/, ''), env = MOVE_ENV[key] || MOVE_ENV[key.replace(/^(în|in)\s+/, '')];
  const env0 = callEnv(c);
  if(!env || env === env0 || !HOME_ENV.includes(env0) || !c.video || (c.moves || 0) >= +S.callMoves || !callFrameCan() || c.moving || c.dressing) return false;
  c.moving = true; c.moves = (c.moves || 0) + 1; const cvd = $('.callv .cvid');
  try{
    callChip2(c, `🚶 merge ${ENV_RO[env]} cu telefonul în mână…`); if(cvd) cvd.classList.add('walk'); if(c.amb){ ambEvent(c, 'rustle'); c.downT = setInterval(() => call === c && ambEvent(c, 'rustle'), 1400); }
    const fromK = c.pics[0], from = await DB.get(fromK).catch(e => (jErr(e,'callMove'),null));
    const chest = setTimeout(() => { if(cvd && call === c){ cvd.classList.remove('walk'); cvd.classList.add('chest'); callChip2(c, `📱 ține telefonul la piept, merge ${ENV_RO[env]}…`); } }, 6000);
    let k = callFrameOf(c.c, env); if(!k) k = await callFrameMake(c.c, c.ch, env, RW_CALL_SIG, {place:CC_PLACE[env]});
    const to = await DB.get(k).catch(e => (jErr(e,'callMove'),null));
    let moved = false;
    if(from && to && vidReady()){
      try{ const q = VID_P2Q.rapid, sec = 5;
        const x = await rwVideo(await vidTask(VID_P2, `A real phone front-camera video call: the same person walks with the phone in her hand from the ${CC_PLACE[env0] || 'room'} to the ${CC_PLACE[env] || 'next room'}, the camera moving with her steps, glancing at the screen and smiling, then settles in the new place. The first and last frames are given; keep exactly the same face, hair, body and clothes; natural handheld motion, one continuous shot, no text.`, sec, [from, to], q), RW_CALL_SIG);
        const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL, cost = +x.cost > 0 ? +x.cost : q.usd * sec;
        if(cost < 5){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); addUsage(c.c.id, cost, 'img', null, 'apel'); }
        const v = u ? await vidFetch(u) : null; clearTimeout(chest); if(cvd) cvd.classList.remove('walk', 'chest');
        if(v && call === c) moved = await cvidPlayOnce(c, v);
      }catch(e){ c.moveErr = String(e.message || e).slice(0, 120); }
    }
    clearTimeout(chest); if(cvd) cvd.classList.remove('walk', 'chest');
    if(call !== c) return false;
    c.envOver = env; c.ccOnly = new Set(['vorb', 'asc', 'activ']); callFrameSwitch(c, k); callLocDraw(c); callChip2(c, '');
    c.ch.where = {...(c.ch.where || {}), room:ENV_RO[env].replace(/^în\s+/, ''), place:'', ts:Date.now()}; saveChat(c.c, c.ch);
    if(await callWhenFree(c)) callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: tocmai ai ajuns cu telefonul ${ENV_RO[env]}${moved ? '' : ' (drumul nu s-a văzut, ai ținut telefonul la piept)'}. Spune scurt și firesc ce faci acum acolo. ${callFix(c)}.)`});
    return true;
  }catch(e){ c.moveErr = String(e.message || e).slice(0, 120); callChip2(c, ''); return false; }
  finally{ c.moving = false; clearInterval(c.downT); if(cvd) cvd.classList.remove('walk', 'chest'); }
}
// hainele noi; schimbatul nu se vede (telefonul e lăsat jos)
const OUTFIT_SAFE = 'a casual everyday outfit: jeans and a soft knit sweater';
function callDown(c, on){
  const v = $('.callv'); if(!v) return; let el = v.querySelector('.cdown');
  if(!on){ if(el){ el.classList.remove('on'); setTimeout(() => el.remove(), 600); } clearInterval(c.downT); return; }
  if(!el){ el = document.createElement('div'); el.className = 'cdown'; el.innerHTML = '<i class="lamp"></i><b>📱 A lăsat telefonul jos</b><small>se schimbă, revine imediat</small>'; v.appendChild(el); }
  requestAnimationFrame(() => el.classList.add('on'));
  if(c.amb){ clearInterval(c.downT); c.downT = setInterval(() => { if(call === c && Math.random() < .7) ambEvent(c, 'rustle'); }, 1800); }
}
async function callOutfit(c, raw){
  if(!c.video || (c.outfits || 0) >= +S.callOutfit || c.moving || c.dressing || !callFrameCan()) return false;
  let out = String(raw || '').trim().replace(/[.]+$/, '').slice(0, 140); if(!out) out = OUTFIT_SAFE;
  c.dressing = true; c.outfits = (c.outfits || 0) + 1; const t0 = Date.now();
  callDown(c, true);
  try{
    const fromK = c.pics[0], from = await DB.get(fromK).catch(e => (jErr(e,'callOutfit'),null)); if(!from) throw new Error('fără cadru');
    const prof = await DB.get(c.c.photo).catch(e => (jErr(e,'callOutfit'),null)), crs = closeOf(c.c), crb = crs && !refOut(c.c, crs.img) ? await DB.get(crs.img).catch(e => (jErr(e,'callOutfit'),null)) : null;
    const pf = crb || (prof ? await cropFace(prof, await profFaceBox(c.c, prof).catch(e => (jErr(e,'callOutfit'),null))) : null);
    const prompt = `Edit image 1: the same person in the same place, with the same framing, camera angle and light of a phone front-camera video call; she is now wearing ${out}. Keep exactly the same face (image 2), hair, expression style and body: the same width and proportions of shoulders, arms, bust and waist next to the head as in image 1; realistic photo, no text, no other people.`;
    const size = await imgSize(from), dress = async more => { const b = await genImage(prompt + more, from, null, pf, {model:'ancorat', force:{two:true}, size, px1:1024, px2:768, quiet:true, why:'apel'}); addUsage(c.c.id, imgPrice(), 'img', null, 'apel'); return b; };
    let bl = await dress('');
    try{   // 17.45: hainele noi n-au voie să lățească corpul față de cadrul din apel
      const s0 = await frameSig(from), q = s0 ? frameRatio(await frameSig(bl), s0) : null;
      if(q > FRAME_WIDE && call === c){ const b2 = await dress(' The figure is as narrow as in image 1 next to the head: the same shoulders, arms, ribcage and waist.'), q2 = frameRatio(await frameSig(b2), s0); if(q2 != null && q2 < q - .03) bl = b2; }
    }catch(e){jErr(e,'callOutfit');}
    try{ const R = await finishPerson(c.c, {blob:bl, fd:(await localFace(bl, c.c)).d}, 'video call selfie', null, {kind:'avatar', tag:'apel'}); bl = R.blob; }catch(e){jErr(e,'callOutfit');}
    try{ if(bl.type === 'image/png') bl = await toJpeg(bl, 1024, .9); }catch(e){jErr(e,'callOutfit');}
    const k = await saveImg(bl), env = callEnv(c);
    c.c.callFrames = {...(c.c.callFrames || {}), [env]:{k, at:Date.now(), outfit:out, ph:c.c.photo}}; await saveChars();
    c.ch.where = {...(c.ch.where || {}), outfit:out, ts:Date.now()}; saveChat(c.c, c.ch);
    const wait = 9000 - (Date.now() - t0); if(wait > 0) await sleep(wait);
    if(call !== c) return false;
    callDown(c, false); c.ccOnly = new Set(['vorb', 'asc']); callFrameSwitch(c, k);
    if(await callWhenFree(c)) callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: te-ai schimbat și ai luat telefonul înapoi; acum porți ${out}. Spune scurt și firesc, poate îl întrebi cum îți stă. ${callFix(c)}.)`});
    return true;
  }catch(e){ c.dressErr = String(e.message || e).slice(0, 120); callDown(c, false);
    if(call === c && await callWhenFree(c)) callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: ai luat telefonul înapoi, până la urmă nu te-ai mai schimbat. Spune ceva scurt și firesc. ${callFix(c)}.)`});
    return false; }
  finally{ c.dressing = false; }
}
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
// expresiile ei, generate o singură dată pentru imaginea de bază a apelului
async function exprGen(c, baseK){
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări.'); return false; }
  const base = await DB.get(baseK); if(!base) return false;
  c.expr = c.expr || {}; const set = c.expr[baseK] = c.expr[baseK] || {};
  // 9.5: pe modelul ales la „Fidelitatea feței” (9B ține fața), toate deodată, fiecare verificată în telefon că e aceeași față
  const nine = S.imgProv === 'worker' && S.wkChat === 'ancorat' && (rwFor('ancorat') || !Number.isFinite(capLeft()) || capLeft() >= 5 * (neurPerPhoto('ancorat') || 1455) + ECO_RESERVE);
  const model = nine ? 'ancorat' : (S.imgProv === 'worker' ? 'eco' : undefined), per = neurPerPhoto(model) || 5000;   // 9.6: Eco dacă 9B nu încape în limita zilei
  let todo = Object.entries(EXPR).filter(([k]) => !set[k]);
  if(S.imgProv === 'worker' && !(nine && rwFor('ancorat'))){ const fit = Math.floor(capLeft() / per); if(fit < todo.length){ todo = todo.slice(0, Math.max(0, fit)); if(!todo.length){ toast('Limita zilnică de poze a fost atinsă; continui mâine.', 3500); return false; } } }
  let ref = null; try{ const f = (await faceDescs(base)).sort((a, b) => b.a - a.a)[0]; if(f) ref = f.d; }catch(e){jErr(e,'exprGen');}
  const same = async b => { if(!ref) return 0; try{ const fs = await faceDescs(b); return fs.length ? Math.min(...fs.map(f => fdist(f.d, ref))) : 1; }catch(e){jErr(e,'same'); return 0; } };
  const one = async ([k, [, en]]) => {
    const p = `Edit this exact photo: the same person, the same face and identity, the same clothes, the same pose, background, framing and light. Change ONLY the facial expression to: ${en}. Keep the real skin texture. Photorealistic, natural, no other changes.`;
    let b = await genImage(p, base, RW_CALL_SIG, null, {force:{two:false, px:768}, model, quiet:true, why:'expresii'}), d = await same(b); addUsage(c.id, imgPrice(), 'img', null, 'apel');
    if(d > .45 && (S.imgProv !== 'worker' || capLeft() >= per)){   // fața a alunecat: încă o încercare, rămâne cea mai apropiată
      try{ const b2 = await genImage(p, base, RW_CALL_SIG, null, {force:{two:false, px:768}, model, quiet:true, why:'expresii'}), d2 = await same(b2); addUsage(c.id, imgPrice(), 'img', null, 'apel'); if(d2 < d){ b = b2; d = d2; } }catch(e){jErr(e,'one');}
    }
    try{ if(b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'one');}
    set[k] = await saveImg(b); await saveChars();
    if(call && call.c === c) exprInject(call);
  };
  const rs = await Promise.allSettled(todo.map(one));
  const bad = rs.find(r => r.status === 'rejected'); if(bad) toast('Unele expresii n-au ieșit: ' + bad.reason.message, 3500);
  return rs.some(r => r.status === 'fulfilled');
}
function exprInject(c){   // adaugă în apel imaginile cu expresii deja gata
  const set = c.expr0 && exprSetOf(c.c, c.expr0); const cv = $('.callv .cvid'); if(!set || !cv) return;
  for(const [k, key] of Object.entries(set)) if(!cv.querySelector(`img[data-ex="${k}"]`)) cv.insertAdjacentHTML('afterbegin', `<img class="ex" data-ex="${k}" data-k="${esc(key)}" alt="">`);
  hydrate(cv); c.exprReady = true; clearInterval(c.picT);
  const b = $('#clExpr'); if(b) b.remove();
}
function exprShow(c, k){
  if(k && EXPR_ALIAS[String(k).toLowerCase()] === 'ras') ccPlay(c, 'ras', true);   // 12.4: mișcarea reală de râs
  const cv = $('.callv .cvid'); if(!cv || !c.exprReady) return;
  k = EXPR_ALIAS[String(k || '').toLowerCase()] ?? '';
  const target = k && cv.querySelector(`img[data-ex="${k}"]`) || cv.querySelector('img:not(.ex)');
  if(!target || target.classList.contains('on')) return;
  cvCut(cv); cv.querySelectorAll('img').forEach(i => i.classList.toggle('on', i === target));   // 12.5: tăietură scurtă, nu două fețe una peste alta
  if(c.vf) vfSwitch(c, target);   // 9.5: și fața cu expresie vorbește
  if(c.vf && k === 'ras') c.vf.laughT = performance.now();   // 9.81
  clearTimeout(c.exT); if(k) c.exT = setTimeout(() => { if(call === c && c.state !== 'speak') exprShow(c, ''); }, 9000);
}
/* ═════════ 🗣️ 9.5: fața care vorbește, în telefon (fără alt serviciu, fără cost) ═════════
   Pe imaginea din apel, face-api găsește 68 de puncte ale feței. Peste imagine se desenează (WebGL) o rețea de triunghiuri
   prinsă de ele; mișcând punctele, se mișcă doar fața: gura se deschide pe silabe (cu interiorul gurii desenat separat),
   ochii clipesc, capul se mișcă ușor, sprâncenele se ridică la întrebări. Restul pozei rămâne neatins. */
function vfDelaunay(P){   // Bowyer–Watson; P = [[x,y],…] → triunghiuri [i,j,k]
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const [x, y] of P){ x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const d = Math.max(x1 - x0, y1 - y0) * 20, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, n = P.length;
  const Q = P.concat([[mx - d, my - d], [mx, my + d], [mx + d, my - d]]);
  const circ = (a, b, c) => { const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if(Math.abs(D) < 1e-9) return {x:0, y:0, r:Infinity};
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D;
    const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D;
    return {x:ux, y:uy, r:(ax - ux) ** 2 + (ay - uy) ** 2}; };
  let T = [{v:[n, n + 1, n + 2], c:circ(n, n + 1, n + 2)}];
  for(let i = 0; i < n; i++){
    const [px, py] = Q[i], bad = [], good = [];
    for(const t of T) ((px - t.c.x) ** 2 + (py - t.c.y) ** 2 < t.c.r ? bad : good).push(t);
    const E = new Map();
    for(const t of bad) for(let k = 0; k < 3; k++){ const a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? a + ',' + b : b + ',' + a; E.set(key, E.has(key) ? null : [a, b]); }
    T = good;
    for(const e of E.values()) if(e) T.push({v:[e[0], e[1], i], c:circ(e[0], e[1], i)});
  }
  return T.filter(t => t.v.every(k => k < n)).map(t => t.v);
}
const VF_VS = 'attribute vec2 p;attribute vec2 t;attribute vec2 uA;attribute vec2 uO;attribute vec2 uE;attribute vec2 uB;attribute vec2 mk;uniform vec2 s;varying vec2 v;varying vec2 vA;varying vec2 vO;varying vec2 vE;varying vec2 vB;varying vec2 vm;void main(){v=t;vA=uA;vO=uO;vE=uE;vB=uB;vm=mk;gl_Position=vec4(p.x/s.x*2.0-1.0,1.0-p.y/s.y*2.0,0.0,1.0);}';
// 9.23: + adâncime (paralaxă: harta `dm`, deplasarea `par`, pornită cu `pd`) + lumina ei reală (câștig pe culori `gn`, saturație `sat`, luminozitate `fl`)
// 9.81: + cadrele reale (gura a / o / e și ochii închiși: texturile sA…sB, amestecate pe zone prin `mk`, cu greutățile `sw`)
//       + camera de telefon (obiectiv larg de aproape `lens`, focusul care caută `bl`, pixeli la semnal slab `px`)
//       + fundal viu doar în spatele ei (după harta de adâncime): legănat `bgv.x`, umbre de ploaie `bgv.y`, umbră / faruri care trec `bgv.z`, lumină printre frunze `bgv.w`
const VF_FS = 'precision mediump float;varying vec2 v;varying vec2 vA;varying vec2 vO;varying vec2 vE;varying vec2 vB;varying vec2 vm;uniform sampler2D x;uniform sampler2D dm;uniform sampler2D sA;uniform sampler2D sO;uniform sampler2D sE;uniform sampler2D sB;uniform vec4 col;uniform float m;uniform float ex;uniform vec2 par;uniform float pd;uniform vec3 gn;uniform float sat;uniform float fl;uniform vec4 sw;uniform vec3 lens;uniform float asp;uniform float bl;uniform float px;uniform float tm;uniform vec4 bgv;uniform float bgs;'
  + 'float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}'
  + 'void main(){vec2 uv=v;if(lens.z>0.0){vec2 o=uv-lens.xy;vec2 d=o;d.x*=asp;float r2=dot(d,d);uv=lens.xy+o*(1.0-lens.z*exp(-r2*5.0));}'
  + 'float dd=texture2D(dm,v).r;if(pd>0.5){uv=uv+par*(dd-0.35);}float bgm=pd>0.5?smoothstep(0.42,0.26,dd):0.0;'
  + 'if(bgv.x>0.0){uv.x+=bgm*bgv.x*0.004*sin(uv.y*16.0+tm*1.1)*sin(tm*0.37+uv.y*3.0);}uv=clamp(uv,0.001,0.999);if(px>0.0){uv=(floor(uv/px)+0.5)*px;}'
  + 'vec4 c=texture2D(x,uv);if(bl>0.0){c=(c*2.0+texture2D(x,uv+vec2(bl,0.0))+texture2D(x,uv-vec2(bl,0.0))+texture2D(x,uv+vec2(0.0,bl))+texture2D(x,uv-vec2(0.0,bl)))/6.0;}'
  + 'float a=sw.x*vm.x;if(a>0.002){c=mix(c,texture2D(sA,vA),a);}a=sw.y*vm.x;if(a>0.002){c=mix(c,texture2D(sO,vO),a);}a=sw.z*vm.x;if(a>0.002){c=mix(c,texture2D(sE,vE),a);}a=sw.w*vm.y;if(a>0.002){c=mix(c,texture2D(sB,vB),a);}'
  + 'vec3 r=c.rgb*ex*gn;if(bgm>0.0){if(bgv.y>0.0){float n=hs(floor(vec2(v.x*90.0,v.y*14.0-tm*3.0)));r*=1.0-bgm*bgv.y*0.12*step(0.9,n);}'
  + 'if(bgv.z>-0.5){float k=exp(-pow((v.x-bgv.z)*3.0,2.0));r*=1.0+bgm*k*0.22*bgs;}'
  + 'if(bgv.w>0.0){float n2=sin(v.x*23.0+tm*0.9)*sin(v.y*19.0-tm*0.7)+sin((v.x+v.y)*31.0+tm*1.3)*0.5;r*=1.0+bgm*bgv.w*0.06*n2;}}'
  + 'float l=dot(r,vec3(0.299,0.587,0.114));r=mix(vec3(l),r,sat)*fl;gl_FragColor=m>0.5?col:vec4(r,c.a);}';
function vfGL(cv){
  const gl = cv.getContext('webgl', {premultipliedAlpha:false, antialias:true, preserveDrawingBuffer:false}); if(!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VF_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, VF_FS)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('webgl link');
  gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), A = n => gl.getAttribLocation(pr, n);
  const o = {gl, pr, aP:A('p'), aT:A('t'), aS:[A('uA'), A('uO'), A('uE'), A('uB')], aM:A('mk'), uS:U('s'), uC:U('col'), uM:U('m'), uE:U('ex'),
    uX:U('x'), uD:U('dm'), uPar:U('par'), uPd:U('pd'), uGn:U('gn'), uSat:U('sat'), uFl:U('fl'), uSw:U('sw'), uLens:U('lens'), uAsp:U('asp'), uBl:U('bl'), uPx:U('px'), uTm:U('tm'), uBg:U('bgv'), uBgs:U('bgs'),
    bP:gl.createBuffer(), bT:gl.createBuffer(), bS:[0, 1, 2, 3].map(() => gl.createBuffer()), bM:gl.createBuffer(), tex:gl.createTexture(), dtex:gl.createTexture(), stex:[0, 1, 2, 3].map(() => gl.createTexture())};
  // 9.23: textura 0 = poza, textura 1 = harta de adâncime (la început un pixel gri, paralaxa oprită); culorile neutre
  gl.uniform1i(o.uX, 0); gl.uniform1i(o.uD, 1); gl.uniform3f(o.uGn, 1, 1, 1); gl.uniform1f(o.uSat, 1); gl.uniform1f(o.uFl, 1); gl.uniform1f(o.uPd, 0); gl.uniform2f(o.uPar, 0, 0);
  gl.uniform4f(o.uSw, 0, 0, 0, 0); gl.uniform3f(o.uLens, .5, .5, 0); gl.uniform1f(o.uAsp, 1); gl.uniform1f(o.uBl, 0); gl.uniform1f(o.uPx, 0); gl.uniform1f(o.uTm, 0); gl.uniform4f(o.uBg, 0, 0, -1, 0); gl.uniform1f(o.uBgs, 0);
  const par = () => { for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.dtex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([90])); par();
  // 9.81: texturile 2–5 = cadrele reale (gura a / o / e, ochii închiși); la început un pixel, nefolosite
  o.stex.forEach((tx, k) => { gl.activeTexture(gl.TEXTURE2 + k); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); par(); gl.uniform1i(U(['sA', 'sO', 'sE', 'sB'][k]), 2 + k); });
  gl.activeTexture(gl.TEXTURE0);
  return o;
}
// punctele feței pe o imagine (o dată per imagine; ținute în memorie pentru apel)
const vfCache = new Map();
/* 13.2: dacă detectorul rapid nu găsește fața (ochelari, unghi, lumină), încearcă detectorul mare, apoi pe cel sensibil, apoi o
   estimează din ochii și nasul găsite de MoveNet (`vfLmFromPose`, după o față medie de 68 de puncte). `L.how` spune care a mers. */
async function vfLandmarks(img){
  const key = img.currentSrc || img.src; if(vfCache.has(key)) return vfCache.get(key);
  const f = await faceApi(), big = rs => rs.sort((a, b) => b.detection.box.area - a.detection.box.area)[0];
  let r = big(await f.detectAllFaces(img, new f.TinyFaceDetectorOptions({inputSize:608, scoreThreshold:.4})).withFaceLandmarks()), how = r ? 'detector rapid' : '';
  if(!r){ if(!f.nets.ssdMobilenetv1.isLoaded) await f.nets.ssdMobilenetv1.loadFromUri(FA + 'model'); r = big(await f.detectAllFaces(img, new f.SsdMobilenetv1Options({minConfidence:.3})).withFaceLandmarks()); if(r) how = 'detector mare'; }
  if(!r){ r = big(await f.detectAllFaces(img, new f.TinyFaceDetectorOptions({inputSize:416, scoreThreshold:.2})).withFaceLandmarks()); if(r) how = 'detector sensibil'; }
  let out = r ? r.landmarks.positions.map(p => [p.x, p.y]) : null;
  if(!out){ let kp = null; try{ kp = await vfPose(img); }catch(e){jErr(e,'vfLandmarks');} out = vfLmFromPose(kp); if(out) how = 'estimată din ochi'; }
  if(out) out.how = how;
  vfCache.set(key, out); return out;
}
const VF_TPL = [[-1.137,0.07],[-1.097,0.383],[-1.048,0.688],[-0.994,0.952],[-0.891,1.246],[-0.747,1.469],[-0.577,1.626],[-0.348,1.79],[0.0,1.882],[0.336,1.794],[0.542,1.647],[0.705,1.495],[0.846,1.246],[0.957,0.96],[1.007,0.683],[1.059,0.39],[1.078,0.084],[-0.902,-0.253],[-0.777,-0.375],[-0.601,-0.414],[-0.431,-0.403],[-0.283,-0.351],[0.306,-0.341],[0.449,-0.393],[0.606,-0.417],[0.79,-0.378],[0.906,-0.27],[-0.011,0.024],[-0.011,0.246],[-0.011,0.46],[-0.025,0.647],[-0.195,0.789],[-0.113,0.816],[-0.013,0.837],[0.085,0.805],[0.173,0.79],[-0.682,-0.013],[-0.583,-0.061],[-0.437,-0.061],[-0.309,0.014],[-0.418,0.07],[-0.57,0.052],[0.298,0.017],[0.437,-0.069],[0.591,-0.068],[0.677,0.002],[0.575,0.067],[0.423,0.049],[-0.404,1.175],[-0.261,1.124],[-0.102,1.083],[-0.018,1.101],[0.07,1.077],[0.242,1.141],[0.408,1.186],[0.254,1.262],[0.128,1.307],[-0.001,1.317],[-0.12,1.312],[-0.252,1.27],[-0.378,1.178],[-0.138,1.173],[-0.011,1.179],[0.109,1.185],[0.366,1.181],[0.109,1.185],[-0.003,1.189],[-0.114,1.184]];   // 13.2: fața medie (68 de puncte), față de mijlocul ochilor, în distanțe dintre ochi
function vfLmFromPose(kp){
  if(!kp) return null; const e1 = kp[1], e2 = kp[2];
  if(!e1 || !e2 || e1[2] < .3 || e2[2] < .3) return null;
  const [a, b] = e1[0] < e2[0] ? [e1, e2] : [e2, e1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if(d < 8) return null;
  const ca = dx / d, sa = dy / d, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return VF_TPL.map(([x, y]) => [mx + (x * ca - y * sa) * d, my + (x * sa + y * ca) * d]);
}
// 9.14: poziția corpului (MoveNet Lightning, în telefon): umeri, coate, încheieturi, șolduri — o dată per imagine
let poseP = null; const poseCache = new Map();
function poseModel(){ if(!poseP){ poseP = faceApi().then(f => f.tf.loadGraphModel('vendor/pose/movenet-lightning.json').then(m => ({tf:f.tf, m}))); poseP.catch(_je => {jErr(_je,'poseModel'); poseP = null; }); } return poseP; }
async function vfPose(img){
  const key = img.currentSrc || img.src; if(poseCache.has(key)) return poseCache.get(key);
  let out = null;
  try{
    const {tf, m} = await poseModel(), W = img.naturalWidth, H = img.naturalHeight;
    const kp = tf.tidy(() => m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(img), [192, 192]).toInt().expandDims(0)));
    const a = (await kp.array())[0][0]; kp.dispose();
    out = a.map(([y, x, sc]) => [x * W, y * H, sc]);
  }catch(e){jErr(e,'vfPose'); out = null; }
  poseCache.set(key, out); return out;
}
// silabele unui cuvânt (grupuri de vocale) → câte deschideri de gură
const vfSyl = w => Math.max(1, (String(w).toLowerCase().match(/[aeiouăâîyàáèéìíòóùúöü]+/g) || []).length);
// 9.9: formele buzelor după litere (româna se scrie cum se pronunță): deschidere, lățime, buze lipite
const VF_VIS = (ch, nx) => {
  if('a'.includes(ch)) return {o:.95, w:1.03, v:1};
  if('ăâî'.includes(ch)) return {o:.45, w:1, v:1};
  if('e'.includes(ch)) return {o:.5, w:1.09, v:1};
  if('iy'.includes(ch)) return {o:.28, w:1.14, v:1};
  if('oó'.includes(ch)) return {o:.62, w:.84, v:1};
  if('uú'.includes(ch)) return {o:.34, w:.78, v:1};
  if('mbp'.includes(ch)) return {o:0, w:.98, p:1};
  if('fv'.includes(ch)) return {o:.1, w:1.02, f:1};
  if('sșzțj'.includes(ch) || (ch === 'c' || ch === 'g') && /[ei]/.test(nx || '')) return {o:.16, w:1.08};
  if('lntdr'.includes(ch)) return {o:.3, w:1};
  return {o:.24, w:1};
};
const VF_LAUGH = /^(ha(ha)+h?|hi(hi)+|he(he)+|hah+a+|=\)+)$/i;
const VF_WARM = /\b(drag|dragă|iubire|iubitule|iubito|frumos|frumoasă|mulțumesc|bine|super|minunat|haha|hihi|pupic|pup|te iubesc|dor|bucur|perfect)\b|❤|😊|🥰|😍|😘|☺/i;
/* 9.62: gura după textul rostit, nu după un sinus generic. Multe voci (Google pe Android) nu anunță cuvintele (`onboundary`),
   iar gura „vorbea” la întâmplare. Acum, la începutul fiecărei propoziții, `vfUtter` așază literele pe o cronologie, cu viteza
   vocii tale măsurată la fiecare propoziție (`vCps`, caractere pe secundă); pauze la virgulă și la punct, buzele lipite la m/b/p.
   Dacă vocea anunță totuși cuvintele, cronologia se retrage și gura urmează anunțurile (mai precis). */
const vfCps = u => { const k = (u && u.voice && u.voice.name) || 'implicit'; return (S.vCps && S.vCps[k]) || 14.5; };
function vfUtter(c, u){
  const V = c.vf; if(!V || !V.ready || !u || !u.text) return;
  const now = performance.now(), rate = u.rate || 1, cps = vfCps(u) * rate, id = u._id = (u._id || Math.random());
  let t = now + 40; const re = /([\p{L}\p{N}'’-]+)|([,;:])|([.!?…]+)/gu; let mm;
  while((mm = re.exec(u.text))){
    if(mm[1]){
      const w = mm[1], L = [...w.toLowerCase()].filter(ch => /\p{L}/u.test(ch)); if(!L.length) continue;
      const dur = Math.min(1100, Math.max(130, w.length / cps * 1000)), wt = L.map(ch => /[aeiouăâîyóú]/.test(ch) ? 1 : .55), tot = wt.reduce((a, b) => a + b, 0) || 1;
      const t0 = t; L.forEach((ch, k) => { const d = dur * wt[k] / tot, v = VF_VIS(ch, L[k + 1]); V.kf.push({t:t + d * .5, ...v, a:.8 + Math.random() * .3, src:id}); t += d; });
      if(VF_WARM.test(w)) V.kf.push({t:t0, o:V.kf[V.kf.length - 1].o, w:1, smile:1, src:id});
      if(VF_LAUGH.test(w)) V.kf.push({t:t0, o:V.kf[V.kf.length - 1].o, w:1, laugh:1, smile:1, src:id});   // 9.81: râde cu umerii
      t += 1000 / cps * .6;   // spațiul dintre cuvinte
    } else if(mm[2]){ V.kf.push({t:t + 50, o:0, w:1, rest:1, src:id}); t += 170 / rate; }
    else { V.kf.push({t:t + 50, o:0, w:1, rest:1, src:id, end:/\?/.test(mm[3]) ? 'q' : 'p'}); t += 330 / rate; }
  }
  V.kf.push({t:t + 60, o:0, w:1, rest:1, src:id});
  V.lastWord = now;
}
function vfCalib(u, ms){   // cât a durat de fapt propoziția → viteza vocii, pentru data viitoare
  if(!u || !u.text || ms < 500 || u.text.length < 14 || u._cut) return;
  const k = (u.voice && u.voice.name) || 'implicit', meas = u.text.length / (ms / 1000) / (u.rate || 1);
  if(!(meas > 5 && meas < 40)) return;
  S.vCps = S.vCps || {}; S.vCps[k] = S.vCps[k] ? S.vCps[k] * .7 + meas * .3 : meas;
  clearTimeout(vfCalib.t); vfCalib.t = setTimeout(saveSettings, 4000);
}
function vfWord(c, e){
  const V = c.vf; if(!V || !V.ready) return;
  if(c.faceSpeech !== e?.utterance || !c.faceSpeech) return;
  const u = e && e.utterance, txt = u ? u.text : '', i = e && typeof e.charIndex === 'number' ? e.charIndex : -1;
  if(u && u._id && !u._bnd){ u._bnd = true; const now0 = performance.now(); V.kf = V.kf.filter(x => x.src !== u._id || x.t <= now0); }   // 9.62: vocea anunță cuvintele: renunțăm la cronologie
  let w = ''; if(txt && i >= 0){ const m = txt.slice(i).match(/^[\p{L}\p{N}'’-]+/u); w = m ? m[0] : ''; }
  if(!w) return;
  const now = performance.now(); V.lastWord = now;
  const rate = (u && u.rate) || 1, n = vfSyl(w), dur = Math.min(950, Math.max(150, n * 170 / rate));
  // litere → cadre-cheie, vocalele țin mai mult decât consoanele
  const L = [...w.toLowerCase()].filter(ch => /\p{L}/u.test(ch)), wt = L.map(ch => /[aeiouăâîyóú]/.test(ch) ? 1 : .55), tot = wt.reduce((a, b) => a + b, 0) || 1;
  let t = now;
  L.forEach((ch, k) => { const d = dur * wt[k] / tot, v = VF_VIS(ch, L[k + 1]); V.kf.push({t:t + d * .5, ...v, a:.8 + Math.random() * .3}); t += d; });
  V.kf.push({t:t + 70, o:0, w:1, rest:1});
  const after = txt.slice(i + w.length, i + w.length + 3);
  if(/^[.!…]/.test(after)) V.nods.push({t:t + 40, a:1});                                     // încuviințează la final de propoziție
  else if(w.length >= 7 && Math.random() < .35) V.nods.push({t:now + dur * .4, a:.5});         // și pe cuvinte apăsate, din când în când
  if(/^\?/.test(after) || /\?/.test(txt.slice(i, i + w.length + 2))){ V.brow = now; V.tiltT = now; }
  if(VF_WARM.test(w)) V.smileT = now;
  if(VF_LAUGH.test(w)) V.laughT = now;   // 9.81
  if(/^[.!?…]/.test(after) || VF_WARM.test(w)){ V.lensUntil = now + 1300 + Math.random() * 900; V.sacAt = now; }   // 9.23: îți spune asta în ochi
}
function vfFraming(w, h, width, height, face){
  const scale = Math.max(width / w, height / h, Math.min(height * .24, width * .36) / face.height);
  const dw = w * scale, dh = h * scale;
  return {width:dw, height:dh,
    left:Math.max(width - dw, Math.min(0, width * .5 - face.x * scale)),
    top:Math.max(height - dh, Math.min(0, height * .32 - face.y * scale))};
}
function vfApplyFraming(V){
  const {img, w, h, face} = V.frame;
  const parent = V.cv.parentElement;
  if(!parent || !parent.clientWidth || !parent.clientHeight) return;
  const box = vfFraming(w, h, parent.clientWidth, parent.clientHeight, face);
  for(const layer of [img, V.cv]){
    for(const [key, value] of Object.entries(box)) layer.style[key] = value + 'px';
    layer.style.objectFit = 'fill';
    layer.style.transformOrigin = (face.x / w * 100) + '% ' + (face.y / h * 100) + '%';
  }
}
async function vfSwitch(c, img){
  const V = c.vf; if(!V || !img) return;
  V.ready = false; V.cv.classList.remove('on');
  const tok = V.tok = (V.tok || 0) + 1;
  try{
    if(!img.complete || !img.naturalWidth) await new Promise((res, rej) => { img.addEventListener('load', res, {once:true}); img.addEventListener('error', rej, {once:true}); });
    V.why = 'caut fața în imagine…';
    let L = null;
    try{ L = await vfLandmarks(img); }
    catch(e){ V.why = 'detectorul de față a dat eroare: ' + String(e && e.message || e).slice(0, 120); if((V.retry = (V.retry || 0) + 1) <= 3) setTimeout(() => { if(call === c && c.vf === V && V.tok === tok) vfSwitch(c, img); }, 4000); return; }   // 13.2
    if(tok !== V.tok || call !== c) return;
    const W0 = img.naturalWidth, H0 = img.naturalHeight;
    if(!L || (L[16][0] - L[0][0]) < W0 * .06){ V.why = L ? 'fața e prea mică în imagine' : 'nu găsesc fața în imagine (nici ochii)'; return; }   // fără față sau prea mică: rămâne imaginea simplă
    V.how = L.how || '';
    V.frame = {img, w:W0, h:H0, face:{x:(L[36][0] + L[45][0]) / 2,
      y:(L[36][1] + L[45][1]) / 2, height:Math.max(1, L[8][1] - (L[19][1] + L[24][1]) / 2)}};
    vfApplyFraming(V);
    const k = Math.min(1, 1024 / Math.max(W0, H0)), W = Math.round(W0 * k), H = Math.round(H0 * k);
    V.cv.width = W; V.cv.height = H;
    const pts = L.map(([x, y]) => [x * k, y * k]);
    const avg = ids => [ids.reduce((a, i) => a + pts[i][0], 0) / ids.length, ids.reduce((a, i) => a + pts[i][1], 0) / ids.length];
    const cx = (pts[0][0] + pts[16][0]) / 2, cy = (pts[19][1] + pts[8][1]) / 2, fw = pts[16][0] - pts[0][0], fh = pts[8][1] - Math.min(pts[19][1], pts[24][1]);
    const clamp = ([x, y]) => [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];
    // centrul ochilor (pupilele se mută prin textura de aici), frunte, inel în jurul feței, umeri și piept (respirația), marginile pozei
    const eyes = [avg([36, 37, 38, 39, 40, 41]), avg([42, 43, 44, 45, 46, 47])];
    const brow = [17, 19, 21, 22, 24, 26].map(i => [pts[i][0], pts[i][1] - fh * .38]);
    const ring = []; for(let a = 0; a < 16; a++){ const t = a / 16 * Math.PI * 2; ring.push(clamp([cx + Math.cos(t) * fw * .95, cy + Math.sin(t) * fh * 1.05])); }
    // 9.14: corpul: umeri, gât, piept, brațe, coate, încheieturi, șolduri (din poziție, doar ce se vede sigur); altfel estimat după față
    const torso = [], role = [];
    const near = q => [...pts, ...torso].some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 8);
    const add = (q, r) => { if(!q || q[1] > H - 3 || q[1] < 0 || q[0] < 0 || q[0] > W) return; const c2 = clamp(q); if(near(c2)) return; torso.push(c2); role.push(r); };
    let kp = null; try{ kp = await vfPose(img); }catch(e){jErr(e,'vfSwitch');} if(tok !== V.tok || call !== c) return;
    const K = i => kp && kp[i] && kp[i][2] >= .3 ? [kp[i][0] * k, kp[i][1] * k] : null;
    const shL = K(5) || [cx + fw * .95, pts[8][1] + fh * .75], shR = K(6) || [cx - fw * .95, pts[8][1] + fh * .75];
    add([(shL[0] + shR[0]) / 2, Math.min(shL[1], shR[1]) - fh * .12], 'neck');
    add(shL, 'sh'); add(shR, 'sh');
    add([(shL[0] + shR[0]) / 2, (shL[1] + shR[1]) / 2 + fh * .6], 'chest');
    add([(shL[0] + shR[0]) / 2, (shL[1] + shR[1]) / 2 + fh * 1.25], 'chest');
    for(const [s0, e0, w0] of [[shL, K(7), K(9)], [shR, K(8), K(10)]]){
      if(e0){ add([(s0[0] + e0[0]) / 2, (s0[1] + e0[1]) / 2], 'arm'); add(e0, 'elb'); } else add([s0[0] + (s0 === shL ? 1 : -1) * fw * .1, s0[1] + fh * .85], 'arm');
      if(w0) add(w0, 'wri');
    }
    const hL = K(11), hR = K(12); if(hL) add(hL, 'hip'); if(hR) add(hR, 'hip');
    const hipC = hL && hR ? [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2] : [(shL[0] + shR[0]) / 2, Math.min(H * 1.15, (shL[1] + shR[1]) / 2 + fh * 3)];
    const edge = []; for(let a = 0; a <= 4; a++){ edge.push([W * a / 4, 0], [W * a / 4, H]); if(a && a < 4){ edge.push([0, H * a / 4], [W, H * a / 4]); } }
    const all = pts.concat(eyes, brow, ring, torso, edge);
    const nE = 68, nF = 68 + 2 + brow.length, nR = ring.length, nT = torso.length;
    const tris = vfDelaunay(all);
    const g = V.g, gl = g.gl;
    gl.bindTexture(gl.TEXTURE_2D, g.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const ew = Math.hypot(pts[39][0] - pts[36][0], pts[39][1] - pts[36][1]);
    Object.assign(V, {W, H, base:all, nE, nF, nR, nT, tris, idx:new Uint16Array(tris.flat()), uv0:new Float32Array(all.flatMap(([x, y]) => [x / W, y / H])), fw, fh, cx, cy, ew,
      mc:[(pts[48][0] + pts[54][0]) / 2, (pts[48][1] + pts[54][1]) / 2], gap0:Math.max(0, pts[66][1] - pts[62][1]),
      piv:[pts[8][0], pts[8][1] + fh * .35], role, hipC, img, ready:true, dOn:false, peek:null, lean:0, shrug:0, ex:1, exT:1, exAt:0, gw:0, kf:[], nods:[], open:0, wid:1, press:0, smile:0, gx:0, gy:0, gtx:0, gty:0, sacAt:0,
      blinkAt:performance.now() + 1500 + Math.random() * 2500});
    V.uv = new Float32Array(V.uv0);
    // 9.81: adâncimea fiecărui punct al feței (capul se întoarce puțin, ca în 3D: nasul iese în față) și zonele cadrelor reale
    const nAll = all.length, z = new Float32Array(nAll), mk = new Float32Array(nAll * 2);
    for(let i = 0; i < nF; i++){ const [x, y] = all[i], ex0 = (x - cx) / (fw * .55), ey0 = (y - cy) / (fh * .7); let zz = Math.sqrt(Math.max(0, 1 - ex0 * ex0 - ey0 * ey0)) * .6;
      if(i >= 27 && i <= 35) zz += i === 30 || i === 33 ? .55 : .4; else if(i >= 48 && i <= 67) zz += .2; else if((i >= 36 && i <= 47) || i === 68 || i === 69) zz -= .05; else if(i >= 17 && i <= 26 || i >= 70) zz += .08; else if(i <= 16) zz = Math.max(.05, zz * .5);
      z[i] = zz; }
    for(let i = 0; i < 70; i++){
      mk[i * 2] = i >= 48 && i <= 67 ? 1 : i >= 31 && i <= 35 ? .55 : i >= 4 && i <= 12 ? .85 : (i === 2 || i === 3 || i === 13 || i === 14) ? .35 : 0;
      mk[i * 2 + 1] = (i >= 36 && i <= 47) || i === 68 || i === 69 ? 1 : i >= 17 && i <= 26 ? .45 : i >= 27 && i <= 29 ? .3 : 0; }
    V.z = z; V.mk = mk; V.spr = null; V.pts0 = pts;
    gl.bindBuffer(gl.ARRAY_BUFFER, g.bM); gl.bufferData(gl.ARRAY_BUFFER, mk, gl.STATIC_DRAW);
    for(const b of g.bS){ gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, V.uv0, gl.STATIC_DRAW); }
    gl.viewport(0, 0, W, H);
    V.ib = V.ib || gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, V.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, V.idx, gl.STATIC_DRAW);
    vfDraw(c, performance.now());
    V.cv.classList.add('on'); V.why = '';
    vfDepth(c, tok, img, {W, H, cx, cy, fw, fh, shL, shR});   // 9.23: harta de adâncime (în fundal, o dată per imagine)
    vfSprLoad(c, tok, img, pts, all).catch(e => console.warn('cadrele reale', e.message));   // 9.81: gura și clipitul din cadre reale, dacă există
  }catch(e){ console.warn('fața care vorbește', e.message); V.why = 'eroare la fața care vorbește: ' + String(e && e.message || e).slice(0, 120); }
}
/* ═════════ 👄 9.81: cadrele reale ale feței (gura a / o / e, ochii închiși) ═════════
   O dată pe imagine (Runware, ~4 editări): aceeași poză, schimbat DOAR gura sau ochii. În apel, fiecare cadru se aliniază pe față
   (o transformare din ochi, nas și marginile feței), iar rețeaua de puncte face trecerea: punctele gurii / ochilor se mută spre forma
   din cadrul real, iar culorile se amestecă doar pe zona aceea. Așa gura deschisă și ochii închiși sunt reali, nu desenați. */
const SPR_KEYS = ['A', 'O', 'E', 'B'];
const SPR_STABLE = [0, 16, 27, 28, 29, 30, 31, 35, 36, 39, 42, 45];
function simFit(src, dst){   // transformarea asemenea (rotație + scară + mutare) care duce src peste dst, cele mai mici pătrate
  const n = src.length; let sx = 0, sy = 0, dx = 0, dy = 0; for(let i = 0; i < n; i++){ sx += src[i][0]; sy += src[i][1]; dx += dst[i][0]; dy += dst[i][1]; }
  sx /= n; sy /= n; dx /= n; dy /= n; let a = 0, b = 0, q = 0;
  for(let i = 0; i < n; i++){ const x = src[i][0] - sx, y = src[i][1] - sy, u = dst[i][0] - dx, v = dst[i][1] - dy; a += x * u + y * v; b += x * v - y * u; q += x * x + y * y; }
  const c = a / (q || 1), s2 = b / (q || 1), tx = dx - (c * sx - s2 * sy), ty = dy - (s2 * sx + c * sy), k2 = c * c + s2 * s2 || 1;
  return {f:([x, y]) => [c * x - s2 * y + tx, s2 * x + c * y + ty], inv:([x, y]) => { const X = x - tx, Y = y - ty; return [(c * X + s2 * Y) / k2, (-s2 * X + c * Y) / k2]; }};
}
async function vfSprLoad(c, tok, img, pts, all){
  const V = c.vf; if(!V || S.callSprites === 'off') return;
  const key = img.dataset && (img.dataset.ik || img.dataset.k), set = key && c.c.vfs && c.c.vfs[key]; if(!set) return;
  const g = V.g, gl = g.gl, out = {};
  const specs = /ochelari|glasses|eyeglasses|spectacles/i.test([c.c.look, c.c.idSheet && c.c.idSheet.t, c.c.persona].filter(Boolean).join(' ').slice(0, 4000));   // 12.5
  for(const [k, K] of SPR_KEYS.entries()){
    const dbk = set[K]; if(!dbk) continue;
    if(K === 'B' && specs) continue;   // 12.5: clipitul din alt cadru, peste ochelari, dădea ochelari dubli
    const b = await DB.get(dbk).catch(e => (jErr(e,'vfSprLoad'),null)); if(!b) continue;
    const u = URL.createObjectURL(b), im = await loadImgEl(u);
    const L = await vfLandmarks(im); if(!c.vf || tok !== c.vf.tok){ URL.revokeObjectURL(u); return; }
    if(!L){ URL.revokeObjectURL(u); continue; }
    const T = simFit(SPR_STABLE.map(i => L[i]), SPR_STABLE.map(i => pts[i]));
    const err = SPR_STABLE.reduce((m, i) => { const q = T.f(L[i]); return m + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]); }, 0) / SPR_STABLE.length;
    if(err > V.fw * (K === 'B' ? .022 : .035)){ URL.revokeObjectURL(u); continue; }   // nealiniat (alt unghi, altă față): cadrul nu se folosește (12.5: prag mai strict, era .06)
    const Ws = im.naturalWidth, Hs = im.naturalHeight, d = [], uv = new Float32Array(all.length * 2);
    for(let i = 0; i < 68; i++){ const q = T.f(L[i]); d.push([q[0] - pts[i][0], q[1] - pts[i][1]]); }
    const avgD = ids => [ids.reduce((a, i) => a + d[i][0], 0) / ids.length, ids.reduce((a, i) => a + d[i][1], 0) / ids.length];
    d.push(avgD([36, 37, 38, 39, 40, 41]), avgD([42, 43, 44, 45, 46, 47]));
    for(let j = 0; j < all.length; j++){ const q = j < 68 ? L[j] : j < 70 ? T.inv([all[j][0] + d[j][0], all[j][1] + d[j][1]]) : T.inv(all[j]); uv[j * 2] = q[0] / Ws; uv[j * 2 + 1] = q[1] / Hs; }
    gl.activeTexture(gl.TEXTURE2 + k); gl.bindTexture(gl.TEXTURE_2D, g.stex[k]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.bS[k]); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    out[K] = {d, err:Math.round(err * 10) / 10}; URL.revokeObjectURL(u);
  }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex);
  if(c.vf && tok === c.vf.tok && Object.keys(out).length){ V.spr = out; V.sw = [0, 0, 0, 0]; }
}
// generarea cadrelor (o dată pe imagine; cel mult 3 imagini noi pe zi); la fel ca expresiile, verificate în telefon să fie aceeași față
const SPR_ASK = {A:'the mouth open wide as when saying a long "aaa", jaw dropped naturally, upper teeth and the dark inside of the mouth visible',
  O:'the lips rounded and pushed slightly forward as when saying "ooo", mouth a little open in a small round shape',
  E:'the mouth open and stretched wide as when saying "eee", upper and lower teeth slightly visible',
  B:'both eyes gently closed, as in the middle of a blink, eyelids relaxed, the face otherwise unchanged'};
let sprBusy = false;
async function sprGen(ch, baseK, onDone){
  if(sprBusy || !ch || !baseK || S.callSprites === 'off' || S.imgProv === 'none') return false;
  ch.vfs = ch.vfs || {}; if(ch.vfs[baseK] && SPR_KEYS.every(k => ch.vfs[baseK][k])) return false;
  const d = dayKey(Date.now()); S.sprDay = S.sprDay && S.sprDay.d === d ? S.sprDay : {d, n:0}; if(S.sprDay.n >= 3) return false;
  const base = await DB.get(baseK).catch(e => (jErr(e,'sprGen'),null)); if(!base) return false;
  sprBusy = true; S.sprDay.n++; saveSettings();
  try{
    let ref = null; try{ const f = (await faceDescs(base)).sort((a, b) => b.a - a.a)[0]; if(f) ref = f.d; }catch(e){jErr(e,'sprGen');}
    const same = async b => { if(!ref) return 0; try{ const fs = await faceDescs(b); return fs.length ? Math.min(...fs.map(f => fdist(f.d, ref))) : 1; }catch(e){jErr(e,'same'); return 0; } };
    const set = ch.vfs[baseK] = ch.vfs[baseK] || {};
    await Promise.allSettled(SPR_KEYS.filter(k => !set[k]).map(async k => {
      const p = `Edit this exact photo: the same person, the same face and identity, the same head position, angle and size in the frame, the same clothes, pose, background, framing and light. Change ONLY this: ${SPR_ASK[k]}. Everything else stays exactly as it is. Photorealistic, the real skin texture.`;
      let b = await genImage(p, base, RW_CALL_SIG, null, {force:{two:false, px:768}, model:S.wkChat || 'ancorat', quiet:true, why:'gura'}), dd = await same(b); addUsage(ch.id, imgPrice(), 'img', null, 'apel');
      if(dd > .45){ try{ const b2 = await genImage(p, base, RW_CALL_SIG, null, {force:{two:false, px:768}, model:S.wkChat || 'ancorat', quiet:true, why:'gura'}), d2 = await same(b2); addUsage(ch.id, imgPrice(), 'img', null, 'apel'); if(d2 < dd){ b = b2; dd = d2; } }catch(e){jErr(e,'sprGen');} }
      if(dd > .5) return;   // altă față: nu-l păstrăm
      try{ if(b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'sprGen');}
      set[k] = await saveImg(b);
    }));
    // cel mult 3 imagini de bază cu cadre (cele mai vechi se șterg)
    const ks = Object.keys(ch.vfs); while(ks.length > 3){ const old = ks.shift(); for(const v of Object.values(ch.vfs[old] || {})) delImg(v).catch(e => jErr(e,'sprGen')); delete ch.vfs[old]; }
    await saveChars();
    const ok = Object.keys(set).length >= 2; if(ok && onDone) onDone();
    return ok;
  }catch(e){jErr(e,'sprGen'); return false; } finally { sprBusy = false; }
}
function vfEndSpeech(c, utterance){
  if(utterance && c.faceSpeech !== utterance) return;
  c.faceSpeech = null;
  if(c.vf) c.vf.kf = [];
}
function vfAudioMouth(c, open, width, press){
  const u = c.faceSpeech;
  if(c.state !== 'speak' || !u) return [0,1,0];
  if(RV.cur !== u || !u._src || RV.amp < 0) return [open,width,press];
  const a = Math.min(1,Math.max(0,(RV.amp - .008) / .102));
  if(!a) return [0,1,1];
  return [Math.max(open * (.45 + .65 * a), a * .5 * (1 - press)),width,press];
}
function vfDraw(c, now){
  const V = c.vf; if(!V || !V.ready) return;
  const g = V.g, gl = g.gl, B = V.base, P = B.map(p => p.slice()), st = c.state, s = st === 'speak', fh = V.fh, fw = V.fw;
  const ease = (cur, tgt, up, dn) => cur + (tgt - cur) * (tgt > cur ? up : dn);
  const heard = c.heardAt && now - c.heardAt < 900;
  const tS = now / 1000, br0 = Math.sin(tS * Math.PI * 2 / 4.2);
  const LIFE = S.callLife !== 'off', BH = LIFE ? vfBehave(c, V, now, st) : null;   // 9.81: ce face între replici
  // 13.2: fără „semnal slab” (pixelii mari și înghețarea arătau ca o eroare)
  // ── gura: cadrele-cheie ale literelor; fără cuvinte de la voce, un vorbit generic cât vorbește
  V.kf = V.kf.filter(x => now < x.t + 400);
  for(const x of V.kf) if(!x.done && x.src && x.t <= now){ x.done = 1; if(x.smile) V.smileT = now; if(x.laugh) V.laughT = now; if(x.end){ V.nods.push({t:now, a:x.end === 'q' ? .4 : .9}); if(x.end === 'q'){ V.brow = now; V.tiltT = now; } else { V.lensUntil = now + 1200 + Math.random() * 800; V.sacAt = now; } } }   // 9.62
  let tO = 0, tW = 1, tP = 0;
  const prev = [...V.kf].reverse().find(x => x.t <= now), next = V.kf.find(x => x.t > now);
  if(prev && next && next.t - prev.t < 400){ const f = (now - prev.t) / (next.t - prev.t), m = f * f * (3 - 2 * f);
    tO = (prev.o * (prev.a || 1)) * (1 - m) + (next.o * (next.a || 1)) * m; tW = prev.w * (1 - m) + next.w * m; tP = (prev.p ? 1 - m : 0) + (next.p ? m : 0); }
  else if(next && next.t - now < 120){ tO = next.o * (next.a || 1) * (1 - (next.t - now) / 120); tW = 1 + (next.w - 1) * (1 - (next.t - now) / 120); tP = next.p ? 1 - (next.t - now) / 120 : 0; }
  if(s && c.faceSpeech && !V.kf.length && now - (V.lastWord || 0) > 450){ const t = now / 1000; tO = Math.max(0, .55 * Math.sin(t * 11.3) * Math.sin(t * 3.1 + 1) + .15 * Math.sin(t * 23)); tW = 1 + .06 * Math.sin(t * 4.7); }
  [tO,tW,tP] = vfAudioMouth(c,tO,tW,tP);
  if(BH){ if(BH.open > tO){ tO = BH.open; tW = .92; } if(BH.press > tP) tP = BH.press; }   // 9.81: căscat, buze strânse când se gândește
  V.open = ease(V.open, tO, .6, .42); V.wid = ease(V.wid, tW, .45, .35); V.press = ease(V.press, tP, .6, .4);
  // 9.81: cadrele reale ale gurii: deschiderea se împarte între „a” (larg), „o” (rotunjit) și „e” (întins), după forma literei
  const SP = V.spr && S.callSprites !== 'off' ? V.spr : null, spM = !!(SP && (SP.A || SP.O || SP.E));
  V.sw = V.sw || [0, 0, 0, 0];
  { const oo = Math.min(1, Math.max(0, V.open)); let wA = 0, wO = 0, wE = 0;
    if(spM && oo > .01){ const fO = SP.O ? Math.min(1, Math.max(0, (1 - V.wid) / .12)) : 0, fE = SP.E ? Math.min(1, Math.max(0, (V.wid - 1) / .07)) * (1 - fO) : 0;
      wO = oo * fO; wE = oo * fE; wA = Math.max(0, oo - wO - wE); if(!SP.A){ if(SP.E) wE += wA; else wO += wA; wA = 0; } }
    V.sw[0] = wA; V.sw[1] = wO; V.sw[2] = wE; V.sw[3] = 0; }
  // ── zâmbetul: la cuvinte calde, și ușor cât te ascultă
  const smT = Math.max(V.smileT ? Math.max(0, 1 - (now - V.smileT) / 2200) : 0, st === 'listen' ? (heard ? .45 : .25) : 0);
  V.smile = ease(V.smile, smT, .08, .04);
  const o = spM ? 0 : Math.max(0, V.open), mv = (i, dx, dy) => { P[i][0] += dx; P[i][1] += dy; };   // 9.81: cu cadre reale, gura nu se mai desenează
  const L0 = [60, 67, 66, 65, 64].map(i => B[i].slice());   // buza de jos (interior) înainte să coboare maxilarul
  // lățimea buzelor (rotunjit / întins) în jurul centrului gurii
  if(!spM && Math.abs(V.wid - 1) > .005) for(let i = 48; i <= 67; i++) P[i][0] = V.mc[0] + (P[i][0] - V.mc[0]) * V.wid;
  // buze lipite (m, b, p): golul din poză se închide
  if(V.press > .02 && V.gap0 > 1){ const h = V.gap0 * .5 * V.press; [61, 62, 63].forEach(i => mv(i, 0, h)); [65, 66, 67].forEach(i => mv(i, 0, -h)); mv(51, 0, h * .4); mv(57, 0, -h * .4); }
  if(spM){ for(const [sp, w] of [[SP.A, V.sw[0]], [SP.O, V.sw[1]], [SP.E, V.sw[2]]]){ if(!sp || w < .005) continue;
    for(let i = 0; i < 70; i++){ const m2 = Math.min(1, V.mk[i * 2] * 1.25); if(m2) mv(i, sp.d[i][0] * w * m2, sp.d[i][1] * w * m2); } } }
  if(o > .01){
    const jaw = o * fh * .085;
    [[55, .8], [56, .95], [57, 1], [58, .95], [59, .8], [64, .55], [65, .95], [66, 1], [67, .95], [60, .55]].forEach(([i, f]) => mv(i, 0, jaw * f));
    [[6, .5], [7, .78], [8, .9], [9, .78], [10, .5], [5, .25], [11, .25]].forEach(([i, f]) => mv(i, 0, jaw * f * .9));
    const lift = V.gap0 < fh * .02 ? .32 : .12; [[61, .8], [62, 1], [63, .8]].forEach(([i, f]) => mv(i, 0, -jaw * lift * f)); [[50, .5], [51, .6], [52, .5]].forEach(([i, f]) => mv(i, 0, -jaw * (lift - .08) * f));
    mv(48, fw * .006 * o, jaw * .25); mv(54, -fw * .006 * o, jaw * .25);
  }
  if(LIFE && V.smile > .01){ const sm = V.smile;   // 9.81: zâmbet adevărat: urcă și obrajii, ochii se strâng puțin
    mv(36, 0, -fh * .004 * sm); mv(45, 0, -fh * .004 * sm); [2, 3].forEach(i => mv(i, -fw * .003 * sm, -fh * .007 * sm)); [13, 14].forEach(i => mv(i, fw * .003 * sm, -fh * .007 * sm)); mv(31, -fw * .002 * sm, -fh * .004 * sm); mv(35, fw * .002 * sm, -fh * .004 * sm); }
  if(LIFE){ const inh = Math.max(0, br0) * (BH && BH.sigh ? 2.2 : 1) * (s ? .4 : 1); mv(31, -fw * .004 * inh, 0); mv(35, fw * .004 * inh, 0);   // nările, la respirație
    if(st === 'think'){ mv(48, 0, fh * .005); mv(54, 0, fh * .005); }                                       // colțurile gurii coboară puțin când se gândește
    if(BH && BH.swallow) [7, 8, 9].forEach(i => mv(i, 0, -fh * .006 * BH.swallow));                         // înghite
    if(BH && BH.squint){ [37, 38, 43, 44].forEach(i => mv(i, 0, fh * .01 * BH.squint)); [40, 41, 46, 47].forEach(i => mv(i, 0, -fh * .006 * BH.squint)); } }
  if(V.smile > .01){ const sm = V.smile; mv(48, -fw * .012 * sm, -fh * .02 * sm); mv(54, fw * .012 * sm, -fh * .02 * sm); [49, 59].forEach(i => mv(i, -fw * .005 * sm, -fh * .01 * sm)); [53, 55].forEach(i => mv(i, fw * .005 * sm, -fh * .01 * sm)); [41, 40, 46, 47].forEach(i => mv(i, 0, -fh * .006 * sm)); }
  // ── clipit (uneori de două ori)
  if(now > V.blinkAt){ V.blinkT = now; V.blinkAt = now + (Math.random() < .15 ? 260 : 2400 + Math.random() * 3600); }
  const bp = V.blinkT ? (now - V.blinkT) / 150 : 2, bl = bp < 1 ? Math.sin(Math.PI * bp) : 0;
  const spB = SP && SP.B;   // 9.81: clipitul din cadrul real cu ochii închiși
  if(spB){ V.sw[3] = bl; if(bl > 0) for(let i = 0; i < 70; i++){ const m2 = V.mk[i * 2 + 1]; if(m2) mv(i, spB.d[i][0] * bl * m2, spB.d[i][1] * bl * m2); } }
  else if(bl > 0) [[37, 41], [38, 40], [43, 47], [44, 46]].forEach(([u, d]) => { mv(u, (B[d][0] - B[u][0]) * bl * .95, (B[d][1] - B[u][1]) * bl * 1.02); });
  if(V.gy > .02) [37, 38, 43, 44].forEach(i => mv(i, 0, fh * .009 * Math.min(1, V.gy / .4)));   // 9.23: privind spre ecran, pleoapele coboară puțin
  // ── sprâncenele: la întrebări și când se gândește
  const br = Math.max(V.brow ? Math.max(0, 1 - Math.abs((now - V.brow) / 500 - .6)) : 0, st === 'think' ? .45 : 0);
  if(br > 0){ const sd = LIFE ? (Math.floor((V.brow || 0) / 997) % 2 ? 1 : -1) : 0;   // 9.81: o sprânceană urcă puțin mai mult decât cealaltă
    for(let i = 17; i <= 26; i++) mv(i, 0, -fh * .045 * br * (sd ? ((i <= 21) === (sd > 0) ? 1 : .7) : 1)); }
  // ── privirea: salturi mici și fixări; la cameră când vorbește, sus-lateral când se gândește, spre tine când asculți
  if(now > V.sacAt){
    const r = (a) => (Math.random() * 2 - 1) * a;
    if(st === 'think'){ V.gtx = V.thinkSide = V.thinkSide || (Math.random() < .5 ? -.7 : .7); V.gty = -.55 + r(.1); V.sacAt = now + 700 + Math.random() * 900; }
    else if(V.search){ V.thinkSide = 0; V.gtx = r(.75); V.gty = .05 + r(.25); V.sacAt = now + 500 + Math.random() * 700; }   // 9.23: nu te mai vede: te caută din priviri
    else {   // 9.23: ca într-un apel adevărat se uită la ecran (puțin sub cameră); în obiectiv doar când spune ceva important
      V.thinkSide = 0; const lens = now < (V.lensUntil || 0), sy = lens ? 0 : (s ? .26 : .34);
      V.gtx = r(lens ? .06 : (s ? .16 : .3)); V.gty = sy + r(lens ? .04 : (s ? .08 : .12));
      V.sacAt = now + (lens ? 500 : (s ? 900 : 1300)) + Math.random() * (s ? 1400 : 2600);
      if(!s && !lens && Math.random() < .12){ V.lensUntil = now + 900 + Math.random() * 900; V.sacAt = now; }
    }
  }
  if(V.peek && now < V.peek.until){ V.gtx = V.peek.dir * .8; V.gty = .08; }   // 9.23: te uiți în altă parte → se uită și ea într-acolo
  if(BH && BH.gx != null){ V.gtx = BH.gx; V.gty = BH.gy; }   // 9.81: se uită într-o parte / în jos
  V.gx = ease(V.gx, V.gtx, .5, .5); V.gy = ease(V.gy, V.gty, .5, .5);
  // 9.81: capul se întoarce puțin, ca în 3D (nasul iese în față, obrazul din spate se strânge); ochii rămân pe tine
  { const yT = (BH ? BH.yaw : 0) + (LIFE ? Math.sin(tS * .43) * .014 + (s ? Math.sin(tS * 1.7 + 1) * .01 : 0) : 0), pT = (BH ? BH.pit : 0) + (LIFE ? Math.sin(tS * .31 + 1) * .008 : 0);
    V.yaw = ease(V.yaw || 0, yT, .07, .07); V.pit = ease(V.pit || 0, pT, .07, .07); }
  if(LIFE && Math.abs(V.yaw) + Math.abs(V.pit) > .0004){ const sy = Math.sin(V.yaw), cy2 = 1 - Math.cos(V.yaw), sp = Math.sin(V.pit), cp2 = 1 - Math.cos(V.pit);
    for(let i = 0; i < V.nF; i++){ const zz = V.z[i]; P[i][0] += zz * fw * .5 * sy - (P[i][0] - V.cx) * cy2; P[i][1] += zz * fh * .5 * sp - (P[i][1] - V.cy) * cp2; }
    for(let i = V.nF; i < V.nF + V.nR; i++){ P[i][0] += .04 * fw * sy; P[i][1] += .04 * fh * sp; }
    for(const q of L0){ q[0] += V.z[62] * fw * .5 * sy; q[1] += V.z[62] * fh * .5 * sp; } }
  // ── capul: legănat ușor, încuviințări pe fraze, înclinat la întrebări, mici încuviințări cât asculți
  if(st === 'listen' && !c.video && heard && (!V.lnod || now - V.lnod > 2600 + Math.random() * 1500)){ V.lnod = now; V.nods.push({t:now, a:.55}); }
  V.nods = V.nods.filter(x => now < x.t + 450);
  let nod = 0; for(const x of V.nods){ const ph = (now - x.t) / 420; if(ph > 0 && ph < 1) nod = Math.max(nod, x.a * Math.sin(Math.PI * ph)); }
  const tilt = V.tiltT ? Math.max(0, 1 - Math.abs((now - V.tiltT) / 900 - .5) * 2) : 0;
  const t = now / 1000, breath = Math.sin(t * Math.PI * 2 / 4.2);
  const ang = (Math.sin(t * .7) * .9 + Math.sin(t * 1.9 + 2) * .35 + (s ? Math.sin(t * 3.3) * .4 : 0) + tilt * 2.4 * (V.tiltDir || (V.tiltDir = Math.random() < .5 ? -1 : 1))) * Math.PI / 180;
  const dx = Math.sin(t * .5 + 1) * fw * .008, dy = Math.sin(t * .83) * fh * .006 + (s ? -o * fh * .01 : 0) + nod * fh * .022 + breath * fh * .003 + (BH && BH.shake ? BH.shake * Math.sin(tS * 31) * fh * .006 : 0);   // 9.81: râde cu tot capul
  const rot = (i, f) => { const [px, py] = V.piv, x = P[i][0] - px, y = P[i][1] - py, ca = Math.cos(ang * f), sa = Math.sin(ang * f); P[i][0] = px + x * ca - y * sa + dx * f; P[i][1] = py + x * sa + y * ca + dy * f; };
  for(let i = 0; i < V.nF; i++) rot(i, 1);
  for(let i = V.nF; i < V.nF + V.nR; i++) rot(i, .45);
  { const [px, py] = V.piv, ca = Math.cos(ang), sa = Math.sin(ang); for(const q of L0){ const x = q[0] - px, y = q[1] - py; q[0] = px + x * ca - y * sa + dx; q[1] = py + x * sa + y * ca + dy; } }
  // ── 9.14: corpul. Se apleacă spre cameră când te ascultă, se lasă pe spate când râde sau se gândește, ridică din umeri la întrebări,
  //    respiră în umeri și piept, mâinile vizibile se mișcă puțin cât vorbește; capul rămâne pe umeri (se mișcă odată cu trunchiul)
  const laugh = V.smile > .45 || (V.img && V.img.dataset && V.img.dataset.ex === 'ras');
  const leanT = st === 'listen' ? (heard ? .85 : .4) : st === 'think' ? -.35 : laugh ? -.6 : s ? .2 + .15 * Math.sin(t * .9) : 0;
  V.lean = ease(V.lean, leanT, .025, .025);
  if((V.tiltT && now - V.tiltT < 40) || (st === 'think' && V.lastSt !== 'think')) V.shrugT = now;
  V.lastSt = st;
  const shg = V.shrugT ? Math.max(0, Math.sin(Math.PI * Math.min(1, (now - V.shrugT) / 650))) * (now - V.shrugT < 650 ? 1 : 0) : 0;
  V.gw = ease(V.gw, s ? o : 0, .2, .08);
  const bAng = ang * .3 + Math.sin(t * .37 + 2) * .004, sc = 1 + V.lean * .022, [hx, hy] = V.hipC;
  const body = (q, f) => { const x = q[0] - hx, y = q[1] - hy, ca = Math.cos(bAng * f), sa = Math.sin(bAng * f), z = 1 + (sc - 1) * f;
    q[0] = hx + (x * ca - y * sa) * z; q[1] = hy + (x * sa + y * ca) * z + V.lean * fh * .03 * f; };
  for(let i = 0; i < V.nF; i++) body(P[i], 1);
  for(let i = V.nF; i < V.nF + V.nR; i++) body(P[i], .7);
  for(const q of L0) body(q, 1);
  for(let i = V.nF + V.nR, k = 0; k < V.nT; i++, k++){
    const r = V.role[k], f = r === 'hip' ? .15 : 1; body(P[i], f);
    const up = r === 'sh' ? 1 : r === 'neck' ? .6 : r === 'arm' ? .8 : r === 'elb' ? .6 : r === 'wri' ? .45 : 0;
    P[i][1] -= shg * fh * .04 * up;                                                    // ridică din umeri
    P[i][1] -= breath * fh * (r === 'chest' ? .011 : r === 'sh' || r === 'neck' ? .007 : r === 'arm' ? .005 : 0) * (BH && BH.sigh ? 1 + BH.sigh * 2.2 : 1);   // respirația (9.81: și oftatul)
    if(BH && BH.shake) P[i][1] += BH.shake * Math.sin(tS * 31 + .5) * fh * .005 * up;   // 9.81: umerii, când râde
    if(BH && BH.swallow && r === 'neck') P[i][1] -= BH.swallow * fh * .02;
    if(r === 'wri' || r === 'elb'){ const m2 = r === 'wri' ? 1 : .5; P[i][0] += Math.sin(t * 2.3 + k) * fh * .012 * V.gw * m2; P[i][1] += Math.sin(t * 3.1 + k * 2) * fh * .01 * V.gw * m2; }   // mâinile, cât vorbește
  }
  // expunerea automată a camerei: mici ajustări lente (și puțin mai luminos când se apleacă spre cameră)
  if(now > V.exAt){ V.exT = .975 + Math.random() * .05; V.exAt = now + 2200 + Math.random() * 2600; }
  V.ex = ease(V.ex, V.exT + V.lean * .012, .02, .02);
  // pupilele: textura din centrul ochiului se mută puțin (conturul ochiului rămâne)
  const gxe = V.gx - (LIFE && !(BH && BH.gx != null) ? (V.yaw || 0) * 5 : 0), gye = V.gy - (LIFE && !(BH && BH.gy != null) ? (V.pit || 0) * 5 : 0);   // 9.81: capul se întoarce, ochii rămân pe tine
  const ux = gxe * V.ew * .14 / V.W, uy = gye * V.ew * .1 / V.H;
  for(const e of [68, 69]){ V.uv[e * 2] = V.uv0[e * 2] - ux; V.uv[e * 2 + 1] = V.uv0[e * 2 + 1] - uy; }
  // ── desen: imaginea deformată
  gl.useProgram(g.pr); gl.uniform2f(g.uS, V.W, V.H); gl.uniform1f(g.uM, 0); gl.uniform1f(g.uE, V.ex || 1);
  { // 9.23: paralaxa (aproape se mișcă mai mult decât departe) și lumina ei reală
    const R = c.rig, dr = V.dOn && R && S.callDepth !== 'off' ? Math.min(1, (now - (V.dAt || now)) / 1500) : 0;
    const pk = (v) => Math.max(-.03, Math.min(.03, -v / 100 * 4 * dr));   // ~1% între ea și fundal la mâna obișnuită, cel mult 3% în mers
    gl.uniform1f(g.uPd, dr > 0 ? 1 : 0); gl.uniform2f(g.uPar, dr ? pk(R.x) : 0, dr ? pk(R.y) : 0);
    const Lt = S.callLight !== 'off' ? litStep(c, now) : null;
    gl.uniform3f(g.uGn, ...(Lt ? Lt.gn : [1, 1, 1])); gl.uniform1f(g.uSat, Lt ? Lt.sat : 1); gl.uniform1f(g.uFl, Lt ? Lt.fl : 1);
    // 9.81: camera de telefon: obiectivul larg umflă puțin fața (mai mult când își apropie telefonul), focusul caută o clipă, pixeli la semnal slab
    const CAM = S.callCam !== 'off', GL2 = c.glitch && now < c.glitch.pixUntil ? c.glitch : null;
    gl.uniform3f(g.uLens, V.cx / V.W, V.cy / V.H, CAM ? .012 + (R ? Math.max(0, R.zoom) / .055 * .05 : 0) : 0); gl.uniform1f(g.uAsp, V.W / V.H);
    if(R){ if(R.t0 !== V.rT0){ if(V.rT0 !== undefined) V.focT = now; V.rT0 = R.t0; } if(R.zoomUntil !== V.rZ){ if(V.rZ !== undefined && R.zoomUntil > now) V.focT = now; V.rZ = R.zoomUntil; } }
    const fd = V.focT ? now - V.focT : 1e9; gl.uniform1f(g.uBl, CAM && fd < 900 ? Math.abs(Math.sin(fd / 900 * Math.PI * 2)) * (1 - fd / 900) * 4 / V.W : 0);
    gl.uniform1f(g.uPx, GL2 && now > GL2.freezeUntil ? 1 / 46 : 0);
    gl.uniform4f(g.uSw, ...V.sw.map(x => Math.min(1, x)));
    // 9.81: fundalul viu, doar în spatele ei (harta de adâncime din segmentare)
    const BG = S.callBg !== 'off' && V.dOn && V.dSeg ? c.bgfx : null; gl.uniform1f(g.uTm, (now / 1000) % 1000);
    let sw2 = -1; if(BG && BG.sweep){ if(!V.swAt) V.swAt = now + 20e3 + Math.random() * 40e3; const k3 = (now - V.swAt) / 1800; if(k3 > 1) V.swAt = now + 35e3 + Math.random() * 55e3; else if(k3 >= 0) sw2 = -.3 + k3 * 1.6; }
    gl.uniform4f(g.uBg, BG ? BG.sway : 0, BG ? BG.rain : 0, sw2, BG ? BG.dapple : 0); gl.uniform1f(g.uBgs, BG && BG.night ? 1 : -1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, g.bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P.flat()), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(g.aP); gl.vertexAttribPointer(g.aP, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, g.bT); gl.bufferData(gl.ARRAY_BUFFER, V.uv, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(g.aT); gl.vertexAttribPointer(g.aT, 2, gl.FLOAT, false, 0, 0);
  for(let k = 0; k < 4; k++){ const a = g.aS[k]; if(a < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, g.bS[k]); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }   // 9.81
  if(g.aM >= 0){ gl.bindBuffer(gl.ARRAY_BUFFER, g.bM); gl.enableVertexAttribArray(g.aM); gl.vertexAttribPointer(g.aM, 2, gl.FLOAT, false, 0, 0); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, V.ib);
  gl.disable(gl.BLEND); gl.drawElements(gl.TRIANGLES, V.idx.length, gl.UNSIGNED_SHORT, 0);
  // interiorul gurii: doar golul nou (între buza de jos de dinainte și cea coborâtă); dinții de sus rămân cei din poză
  if(o > .06){
    const low = [60, 67, 66, 65, 64].map(i => P[i]);
    if(V.gap0 < fh * .02) [60, 61, 62, 63, 64].forEach((i, k) => { L0[k] = P[i].slice(); });
    const gap = P[66][1] - L0[2][1];
    if(gap > 1.5){
      const fan = [];
      for(let k = 0; k < 4; k++){ const a = L0[k], b = L0[k + 1], c2 = low[k], d2 = low[k + 1]; fan.push(a[0], a[1], b[0], b[1], d2[0], d2[1], a[0], a[1], d2[0], d2[1], c2[0], c2[1]); }
      // cavitatea în două straturi: marginea mai deschisă (se topește în buze), interiorul mai închis
      const mid = L0.map((q, k) => [(q[0] + low[k][0]) / 2, (q[1] + low[k][1]) / 2]), inset = [];
      for(let k = 0; k < 4; k++){ const sh = (p, m2, f) => [m2[0] + (p[0] - m2[0]) * f, m2[1] + (p[1] - m2[1]) * f];
        const a = sh(L0[k], mid[k], .55), b = sh(L0[k + 1], mid[k + 1], .55), c2 = sh(low[k], mid[k], .55), d2 = sh(low[k + 1], mid[k + 1], .55);
        inset.push(a[0], a[1], b[0], b[1], d2[0], d2[1], a[0], a[1], d2[0], d2[1], c2[0], c2[1]); }
      // gura era închisă în poză: o urmă de dinți sus, subțiată spre colțuri și discretă
      const closed = V.gap0 < fh * .02, th = Math.min(gap * .28, fh * .026), teeth = [];
      if(closed){ const T = [L0[1], L0[2], L0[3]], hs = [th * .45, th, th * .45];
        for(let k = 0; k < 2; k++){ const a = T[k], b = T[k + 1]; teeth.push(a[0], a[1], b[0], b[1], b[0], b[1] + hs[k + 1], a[0], a[1], b[0], b[1] + hs[k + 1], a[0], a[1] + hs[k]); } }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(g.uM, 1); gl.disableVertexAttribArray(g.aT);
      for(const a of g.aS) if(a >= 0) gl.disableVertexAttribArray(a); if(g.aM >= 0) gl.disableVertexAttribArray(g.aM);
      const al = Math.min(1, (o - .06) * 3), draw = (arr, r, gg, bb, aa) => { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(g.aP, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(g.uC, r, gg, bb, aa); gl.drawArrays(gl.TRIANGLES, 0, arr.length / 2); };
      gl.bindBuffer(gl.ARRAY_BUFFER, g.bP);
      draw(fan, .34, .12, .12, .78 * al);
      if(inset.length) draw(inset, .17, .05, .06, .7 * al);
      if(teeth.length) draw(teeth, .86, .82, .77, .3 * al);
      gl.enableVertexAttribArray(g.aT);
    }
  }
}
/* 9.81: între replici face ce face un om la telefon: se uită într-o parte, în jos (când gătește / lucrează), oftează,
   înghite, își strânge buzele când se gândește, cască noaptea; după programul, locul și starea ei. Totul se oprește cât vorbești. */
function vfBehCtx(c){
  const t = callCtx(c), h = charNow(c.c).getHours(), mood = String(c.ch && c.ch.mood && c.ch.mood.t || '');
  return {busy:/(gătesc|gatesc|gătește|gateste|bucătări|bucatari|cooking|lucrez|lucrează|birou|laptop|calculator|studiez|învăț|invat|working|office)/.test(t), night:h >= 23 || h < 6, sad:/(trist|obosit|supărat|suparat|melancol|abătut|abatut|tired|sad)/i.test(mood)};
}
function vfBehave(c, V, now, st){
  const B = V.beh || (V.beh = {k:'', next:now + 5000 + Math.random() * 6000, ctx:vfBehCtx(c), ctxAt:now, yawns:0});
  if(now - B.ctxAt > 60e3){ B.ctx = vfBehCtx(c); B.ctxAt = now; }
  const quiet = (st === 'listen' || st === 'idle' || st === 'think') && !(c.turn?.speaking || c.interim || (c.heardAt && now - c.heardAt < 4200)) && !V.search;
  if(B.k && !quiet && B.k !== 'swallow'){ B.k = ''; B.next = now + 6000 + Math.random() * 8000; }
  if(B.k && now > B.t0 + B.dur){ B.k = ''; B.next = now + (B.ctx.busy ? 6000 : 9000) + Math.random() * 12000; }
  if(!B.k && quiet && now > B.next){
    const X = B.ctx, opts = [];
    if(st === 'think') opts.push(['press', 3], ['glance', 2]);
    else { opts.push(['glance', 4], ['swallow', 1.5], ['sigh', X.sad ? 3 : .8], ['down', X.busy ? 4 : 1]); if(X.night && B.yawns < 2) opts.push(['yawn', 1.2]); }
    let q = Math.random() * opts.reduce((a, o) => a + o[1], 0), k = opts[0][0]; for(const [n, w] of opts){ if((q -= w) <= 0){ k = n; break; } }
    B.k = k; B.t0 = now; B.dir = Math.random() < .5 ? -1 : 1;
    B.dur = {glance:1400 + Math.random() * 1400, down:1800 + Math.random() * 2200, sigh:2400, yawn:2800, swallow:650, press:1100}[k];
    if(k === 'yawn') B.yawns++;
  }
  const ph = B.k ? Math.min(1, (now - B.t0) / B.dur) : 0, env = B.k ? Math.sin(Math.PI * ph) : 0, hold = B.k ? Math.min(1, Math.min(ph, 1 - ph) * 5) : 0;
  const o = {k:B.k, yaw:0, pit:0, gx:null, gy:null, open:0, press:0, sigh:0, shake:0, swallow:0, squint:0};
  if(B.k === 'glance'){ o.yaw = B.dir * .085 * hold; o.gx = B.dir * .95; o.gy = .02; }
  else if(B.k === 'down'){ o.pit = .06 * hold; o.gx = B.dir * .15; o.gy = .9; }
  else if(B.k === 'sigh'){ o.sigh = env; o.pit = .015 * env; }
  else if(B.k === 'yawn'){ o.open = .95 * Math.pow(env, .7); o.pit = -.05 * env; o.squint = env; }
  else if(B.k === 'swallow') o.swallow = env;
  else if(B.k === 'press') o.press = .55 * hold;
  if(V.laughT && now - V.laughT < 1000) o.shake = 1 - (now - V.laughT) / 1000;
  return o;
}
// 9.81: „📶 Conexiune slabă”, ca în aplicațiile de apel, cât ține sughițul semnalului
function netFlash(c){
  const v = $('.callv'); if(!v || call !== c) return;
  let el = v.querySelector('.cnet'); if(!el){ el = document.createElement('div'); el.className = 'cnet'; el.textContent = '📶 Conexiune slabă'; v.appendChild(el); }
  el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1900);
  v.classList.add('weak'); clearTimeout(v._wk); v._wk = setTimeout(() => v.classList.remove('weak'), 2600);   // 12.4
}
function vfStart(c){
  if(S.callFace === 'off'){ c.vfWhy = 'fața care vorbește e oprită (Setări → Apeluri)'; return; }   // 13.2: motivul, în 🔎 Starea apelului
  if(c.vf) return;
  const cvd = $('.callv .cvid'); if(!cvd) return;
  const cv = document.createElement('canvas'); cv.className = 'cface';
  cv.style.animationDelay = -((performance.now() - (c.tImgs || performance.now())) / 1000) + 's';   // în pas cu pozele de dedesubt
  let g; try{ g = vfGL(cv); }catch(e){jErr(e,'vfStart'); g = null; }
  if(!g){ c.vfWhy = 'telefonul n-a pornit WebGL: rămâne imaginea simplă, fără gură'; return; }   // fără WebGL: rămâne imaginea simplă
  cvd.insertBefore(cv, cvd.querySelector('.cgrain')); cvd.classList.add('vf');
  const V = c.vf = {cv, g, q:[], open:0, ready:false};
  V.resize = new ResizeObserver(() => { if(V.frame) vfApplyFraming(V); });
  V.resize.observe(cvd);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if(c.vf) c.vf.ready = false; });
  let last = 0;
  const loop = now => {
    if(call !== c || !c.vf){ return; }
    c.vf.raf = requestAnimationFrame(loop);
    if(!c.video || document.hidden || now - last < 30) return;   // ~30 de cadre pe secundă, doar când se vede
    if(c.cl && c.cl.cur && c.cl.cur.classList.contains('on') && !c.cl.cur.classList.contains('out')) return;   // 12.4: un clip real e deasupra
    if(c.glitch && now < c.glitch.freezeUntil) return;          // 9.81: semnal slab: imaginea rămâne înghețată o clipă
    last = now; vfDraw(c, now);
  };
  c.vf.raf = requestAnimationFrame(loop);
  vfSwitch(c, cvd.querySelector('img.on'));
}
function vfStop(c){ if(!c || !c.vf) return; cancelAnimationFrame(c.vf.raf); c.vf.resize.disconnect(); try{ const x = c.vf.g.gl.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); }catch(e){jErr(e,'vfStop');} c.vf = null; }
/* ═════════ 🎬 9.23: apelul video realist, tot în telefon, fără niciun cost ═════════
   Sunetul camerei ei (WebAudio), vocea cu emoție, „îhî / da” cât vorbești, adâncime 3D (segmentarea persoanei în telefon),
   lumina ei reală (ora, apusul, norii), telefonul ținut în mână / sprijinit / în mers, „stai să-ți arăt” (o poză din telefonul ei),
   prezența ta (ieși din cadru, te uiți în altă parte, întuneric, distanța) și privirea ca într-un apel adevărat. */
// ce se știe despre locul și momentul ei (scena din chat, programul, planul în desfășurare)
function callCtx(c){
  const ch = c.ch || {}, w = ch.where && Date.now() - (ch.where.ts || 0) < 6 * 36e5 ? ch.where : {}, lf = lifeNow(c.c);
  return [w.place, w.room, w.activity, w.light, ch.plot && Date.now() - (ch.plot.ts || 0) < 12 * 36e5 ? ch.plot.t : '', lf && lf.w, ch.scene].filter(Boolean).join(' · ').toLowerCase();
}
/* ── 🎧 sunetul camerei ei ── */
function ambEnv(c){
  if(c && c.envOver) return c.envOver;   // 14.2: s-a mutat în altă cameră în timpul apelului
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
// nivelul de bază al fiecărui strat (amplitudine), calibrat în test-apel.py (OfflineAudioContext, RMS)
const AMB_LVL = {room:.06, hum:.004, traffic:.07, babble:.09, car:.3, road:.07, wind:.09, sea:.2, rain:.03, rainOut:.12, leaves:.025};
function ambBuild(ac, dest, env, w, night){
  const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = nb.getChannelData(0);
  for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const nodes = [];
  const src = () => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.start(0, Math.random() * 3.5); nodes.push(s); return s; };
  const filt = (type, f, q = .7) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const lfo = (param, f, depth) => { const o = ac.createOscillator(); o.frequency.value = f; const g = gain(depth); o.connect(g).connect(param); o.start(); nodes.push(o); };
  const out = gain(1); out.connect(dest);
  const layer = (lvl, ...fs) => { const g = gain(lvl); let n = src(); for(const f of fs){ n.connect(f); n = f; } n.connect(g).connect(out); return g; };
  // liniștea camerei (zgomot grav, peste tot)
  layer(AMB_LVL.room * (env === 'pat' ? .5 : env === 'casa' && night ? .7 : 1), filt('lowpass', 200), filt('lowpass', 260));
  if(['casa', 'bucatarie', 'birou'].includes(env)){
    // frigiderul / ventilația: un zumzet foarte discret
    if(env !== 'casa' || Math.random() < .4){ for(const [f, a] of [[50, 1], [100, .5], [150, .2]]){ const o = ac.createOscillator(); o.frequency.value = f; const g = gain(AMB_LVL.hum * a); o.connect(g).connect(out); o.start(); nodes.push(o); } }
    // traficul de afară, prin geam (ziua mai mult)
    const tg = layer(AMB_LVL.traffic * (night ? .06 : .14), filt('bandpass', 420, .5), filt('lowpass', 900)); lfo(tg.gain, .06, AMB_LVL.traffic * .05);
  }
  if(env === 'strada'){ const tg = layer(AMB_LVL.traffic, filt('bandpass', 520, .45)); lfo(tg.gain, .07, AMB_LVL.traffic * .35); }
  if(env === 'cafenea') for(let k = 0; k < 4; k++){   // vorbele celorlalți: benzi de zgomot modulate pe ritmul silabelor
    const g = layer(AMB_LVL.babble, filt('bandpass', 380 + Math.random() * 1400, 1.3)); g.gain.value = AMB_LVL.babble * .6; lfo(g.gain, 2.6 + Math.random() * 3.5, AMB_LVL.babble * .45);
  }
  if(env === 'masina'){ layer(AMB_LVL.car, filt('lowpass', 130)); layer(AMB_LVL.road, filt('bandpass', 850, .5)); const o = ac.createOscillator(); o.frequency.value = 38 + Math.random() * 8; const g = gain(.012); o.connect(g).connect(out); o.start(); nodes.push(o); }
  if(env === 'parc') layer(AMB_LVL.leaves, filt('bandpass', 2500, .4));   // aerul de afară, frunzele
  if(env === 'plaja'){ const g = layer(AMB_LVL.sea, filt('lowpass', 650)); g.gain.value = AMB_LVL.sea * .55; lfo(g.gain, .085, AMB_LVL.sea * .45); }
  const outside = ['strada', 'parc', 'plaja'].includes(env);
  if(outside && (env === 'plaja' || (w && w.wind >= 18))){ const f = filt('lowpass', 500), g = layer(AMB_LVL.wind, f); lfo(f.frequency, .11, 260); lfo(g.gain, .07, AMB_LVL.wind * .5); }
  if(w && w.fx === 'rain') layer(outside ? AMB_LVL.rainOut : AMB_LVL.rain, filt('highpass', 1700), filt('lowpass', 7000));
  return {out, nodes, nb};
}
// sunete scurte, la întâmplare: mașini care trec, cești, păsări, picături, tastatură
function ambEvent(c, kind){
  const A = c.amb, ac = c.ac; if(!A || !ac || ac.state === 'closed') return;
  const t = ac.currentTime, g = ac.createGain(); g.connect(A.master); g.gain.value = 0;
  const noise = (dur, type, f, q = .8) => { const s = ac.createBufferSource(); s.buffer = A.nb; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(g); s.start(t, Math.random() * 3); s.stop(t + dur); return fl; };
  const tone = (f, at, dur) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t + at); o.stop(t + at + dur); return o; };
  if(kind === 'car'){ const fl = noise(5, 'bandpass', 260, .7); fl.frequency.linearRampToValueAtTime(820, t + 2.2); fl.frequency.linearRampToValueAtTime(300, t + 4.6); const pk = A.env === 'strada' ? .05 : .012; g.gain.linearRampToValueAtTime(pk, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 4.8); }
  else if(kind === 'clink'){ const f = 2600 + Math.random() * 1600; tone(f, 0, .5); tone(f * 1.51, 0, .35); g.gain.setValueAtTime(.006, t); g.gain.exponentialRampToValueAtTime(.0001, t + .45); }
  else if(kind === 'bird'){ const n = 2 + Math.floor(Math.random() * 4); for(let k = 0; k < n; k++){ const o = tone(3200, k * .16, .1); o.frequency.setValueAtTime(3000 + Math.random() * 600, t + k * .16); o.frequency.linearRampToValueAtTime(4300 + Math.random() * 900, t + k * .16 + .05); o.frequency.linearRampToValueAtTime(3300, t + k * .16 + .1); } g.gain.setValueAtTime(.0035, t); g.gain.setValueAtTime(.0035, t + n * .16); g.gain.linearRampToValueAtTime(0, t + n * .16 + .05); }
  else if(kind === 'keys'){ const n = 3 + Math.floor(Math.random() * 10); for(let k = 0; k < n; k++){ const at = t + k * (.09 + Math.random() * .12); g.gain.setValueAtTime(.02, at); g.gain.exponentialRampToValueAtTime(.0001, at + .025); } noise(n * .25, 'highpass', 1800); }
  else if(kind === 'rustle'){ const fl = noise(.5, 'bandpass', 1500 + Math.random() * 900, .6); fl.frequency.linearRampToValueAtTime(900, t + .45); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + .08); g.gain.linearRampToValueAtTime(.008, t + .25); g.gain.linearRampToValueAtTime(0, t + .5); }   // 12.4: telefonul mișcat, pătura
  else if(kind === 'sizzle'){ const fl = noise(5, 'highpass', 3200, .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.009, t + .6); g.gain.setValueAtTime(.009, t + 3.6); g.gain.linearRampToValueAtTime(0, t + 5); for(let k = 0; k < 14; k++){ const at = t + .3 + Math.random() * 4.4; g.gain.setValueAtTime(.016, at); g.gain.setValueAtTime(.009, at + .015); } fl.Q.value = .4; }   // 12.4: ceva sfârâie pe aragaz
  else if(kind === 'knock'){ noise(1, 'lowpass', 190, .7); [0, .21, .45].forEach(at => { g.gain.setValueAtTime(.06, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + .09); }); }   // 12.6: ușa
  else if(kind === 'ping'){ tone(1320, 0, .2); tone(1760, .15, .3); g.gain.setValueAtTime(.011, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5); }   // notificare
  else if(kind === 'whistle'){ const o = tone(1800, 0, 2.8); o.frequency.linearRampToValueAtTime(2300, t + 2.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.007, t + 1); g.gain.setValueAtTime(.007, t + 2.3); g.gain.linearRampToValueAtTime(0, t + 2.8); }   // ceainicul
  else if(kind === 'horn'){ const a = tone(410, 0, .5), b = tone(520, 0, .5); a.type = b.type = 'square'; g.gain.setValueAtTime(.004, t); g.gain.setValueAtTime(.004, t + .45); g.gain.linearRampToValueAtTime(0, t + .5); }   // claxon
  else if(kind === 'drop'){ noise(.03, 'highpass', 2600); g.gain.setValueAtTime(.012, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03); }
  setTimeout(() => { try{ g.disconnect(); }catch(e){jErr(e,'ambEvent');} }, 6000);
}
function ambStart(c){
  if(!c.video || S.callAmb === 'off' || !c.ac || c.amb) return;
  try{
    const ac = c.ac; if(ac.state === 'suspended' && ac.resume) ac.resume().catch(e => jErr(e,'ambStart'));
    const env = ambEnv(c), hit = wxMem[c.c.id], w = hit && hit.w, h = charNow(c.c).getHours(), night = h >= 22 || h < 6;
    const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    const B = ambBuild(ac, master, env, w, night);
    master.gain.setValueAtTime(0, ac.currentTime); master.gain.linearRampToValueAtTime(1, ac.currentTime + 2.5);
    c.amb = {env, master, nodes:B.nodes, nb:B.nb, timers:[], lvl:1};
    const every = (kind, a, b) => { const go = () => { if(call !== c || !c.amb) return; ambEvent(c, kind); c.amb.timers.push(setTimeout(go, a + Math.random() * (b - a))); }; c.amb.timers.push(setTimeout(go, a * .5 + Math.random() * (b - a))); };
    if(env === 'strada') every('car', 6e3, 20e3); else if(['casa', 'bucatarie', 'birou'].includes(env) && !night) every('car', 25e3, 70e3);
    if(env === 'cafenea') every('clink', 5e3, 16e3);
    if((env === 'parc' || (env === 'casa' && !night && Math.random() < .3)) && !(w && w.fx)) every('bird', 4e3, 14e3);
    if(env === 'birou') every('keys', 6e3, 22e3);
    if(env === 'bucatarie'){ every('clink', 9e3, 28e3); if(!night) every('sizzle', 18e3, 48e3); }   // 12.4
    if(env === 'pat') every('rustle', 14e3, 40e3);
    if(w && w.fx === 'rain' && !['strada', 'parc', 'plaja'].includes(env)) every('drop', 120, 900);
  }catch(e){jErr(e,'ambStart'); c.amb = null; }
}
function ambLevel(c, v){ const A = c && c.amb; if(!A || A.lvl === v || !c.ac) return; A.lvl = v; try{ A.master.gain.cancelScheduledValues(c.ac.currentTime); A.master.gain.setTargetAtTime(v, c.ac.currentTime, .4); }catch(e){jErr(e,'ambLevel');} }
function ambStop(c){
  const A = c.amb; if(!A) return; c.amb = null;
  A.timers.forEach(clearTimeout);
  try{ A.master.gain.cancelScheduledValues(c.ac.currentTime); A.master.gain.setTargetAtTime(0, c.ac.currentTime, .15); }catch(e){jErr(e,'ambStop');}
  setTimeout(() => { A.nodes.forEach(n => { try{ n.stop(); }catch(e){jErr(e,'ambStop');} }); }, 700);
}
// o respirație scurtă (înainte de o replică lungă, după „…”)
function callBreath(c, amp = 1){
  const ac = c.ac, A = c.amb; if(!c.video || !ac || ac.state === 'closed' || S.callAmb === 'off') return;
  try{
    let nb = A && A.nb; if(!nb){ nb = c._bnb || (c._bnb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)); const d = nb.getChannelData(0); if(!d[1]) for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = nb; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .7; f2.type = 'lowpass'; f2.frequency.value = 3800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * amp, t + .14); g.gain.linearRampToValueAtTime(.1 * amp, t + .26); g.gain.linearRampToValueAtTime(0, t + .4);
    f.frequency.linearRampToValueAtTime(1700, t + .35);
    s.connect(f).connect(f2).connect(g).connect(ac.destination); s.start(t, Math.random() * .5); s.stop(t + .45);
  }catch(e){jErr(e,'callBreath');}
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
  const mood = ((c.ch.mood && Date.now() - (c.ch.mood.ts || 0) < 3 * 36e5 ? c.ch.mood.t : '') + ' ' + (c.face || '')).toLowerCase();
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
/* ── 💬 „îhî”, „da”, „aha” cât vorbești tu (în pauzele scurte; nu intră în ce ai spus) ── */
const BC_WORDS = {ro:[['îhî', 'da', 'aha', 'da, da', 'îhî', 'așa'], ['îhî', 'înțeleg', 'vai']], en:[['uh-huh', 'yeah', 'right', 'mm-hm'], ['I see', 'oh no']], es:[['ajá', 'sí', 'claro'], ['vaya', 'entiendo']], fr:[['oui', 'ah oui', "d'accord"], ['oh', 'je vois']], it:[['sì', 'certo', 'ah'], ['capisco', 'oh no']], de:[['ja', 'genau', 'aha'], ['oh nein', 'verstehe']]};
// One silent acknowledgment per video turn, with a cooldown between turns.
function callVisualAck(c, turn, text, now = performance.now()){
  if(call !== c || !c.video || c.blackout || c.ending || c.muted || c.away || c.scriptStop ||
     c.state !== 'listen' || c.turn !== turn || turn.speaking || turn.stopping || turn.ack ||
     S.callBack === 'off' || document.hidden || text.trim().split(/\s+/).length < 5 ||
     (c.visualAckAt != null && now - c.visualAckAt < 8500)) return;
  const warm = /\b(thanks|thank you|love that|wonderful|great news|gracias|me alegra|mulțumesc|mă bucur|minunat|super)\b/iu.test(text) &&
    !/\b(not|never|nu|sad|sorry|trist|tristă|lo siento)\b/iu.test(text);
  const L = c.cl, current = L?.cur, role = current?.dataset?.kind;
  const nods = ['nod', 'agree', 'asc'];
  const smiles = warm ? ['smile', 'smile2'] : [];
  const acknowledged = smiles.concat(nods);
  if(ccIsLib(c) && L && acknowledged.includes(role) && !current.paused && !current.ended){
    turn.ack = true; c.visualAckAt = now; return;
  }
  if(ccIsLib(c) && L && role !== 'bye' && role !== 'scripted' &&
     now >= (L.hold || 0) && (!current || now - L.lastAny >= 1400)){
    const kind = acknowledged.find(k => ccHasClip(L, k) &&
      (L.last[k] == null || now - L.last[k] >= 12000));
    if(kind && ccPlay(c, kind, true)){
      turn.ack = true; c.visualAckAt = now;
      L.listenReaction = L.cur;
      L.listenReactionUntil = now + 1250;
      return;
    }
  }
  const V = c.vf;
  if(current || !V?.ready) return;
  V.nods.push({t:now + 60, a:.55});
  V.lnod = now;
  if(warm) V.smileT = now;
  turn.ack = true; c.visualAckAt = now;
}
function bcMaybe(c, txt, lastT){
  if(callEL(c) || S.callBack === 'off' || !txt || call !== c || c.state !== 'listen' || c.muted || !lastT) return;
  if(IS_ANDROID && S.callBack !== 'force') return;   // 9.70: pe Android vocea peste microfonul deschis nu se aude și poate opri ascultarea
  const now = Date.now(), gap = now - lastT;
  if(gap < 330){ c.bcPause = false; return; }
  if(gap > 650 || c.bcPause) return;
  c.bcPause = true;                                                            // o singură decizie pe pauză
  const words = txt.split(/\s+/).filter(Boolean).length;
  if(words - (c.bcWords || 0) < 6 || now - (c.bcAt || 0) < 5500 || now - (c.bcStart || now) < 2200 || Math.random() > .55) return;
  const sad = /(trist|greu|obosit|nasol|\brău\b|plâng|dor\b|bolnav|singur|sad|tired|hard|bad)/i.test(txt);
  const speechLang = callSpeechLang(c);
  const set = BC_WORDS[speechLang.slice(0, 2)] || BC_WORDS.ro, pool = set[sad ? 1 : 0], w = pool[Math.floor(Math.random() * pool.length)];
  c.bcAt = now; c.bcWords = words;
  // În video, semnalul de ascultare rămâne vizual, fără ecou în microfon.
  if(!c.video) try{
    (c.bcSaid = c.bcSaid || []).push(w);
    const u = new SpeechSynthesisUtterance(w); u.lang = speechLang; const vv = callPhoneVoice(speechLang, c.c); if(callAmerican(c.c) && !vv) return; if(vv) u.voice = vv; u._strictVoice = callAmerican(c.c);
    const P = callProso(c, w, txt, vv); u.pitch = P.pitch; u.rate = Math.min(1.25, P.rate * 1.05); u.volume = .55;
    ttsPlay(u);
  }catch(e){jErr(e,'bcMaybe');}
  const V = c.vf; if(V && V.ready){ V.nods.push({t:performance.now() + 60, a:.85}); if(!sad) V.smileT = performance.now(); }
}
// ce a spus ea („îhî”) poate fi auzit de microfon: îl scoatem din ce ai spus tu (doar cuvintele rostite de ea, ultima apariție)
function bcClean(c, t){
  const said = (c.bcSaid || []).splice(0); if(!said.length) return t;
  const norm = x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let out = t;
  for(const w of said){
    const parts = norm(w).split(/[\s,]+/).filter(Boolean); if(!parts.length) continue;
    const toks = out.split(/(\s+)/), nt = toks.map(x => norm(x).replace(/[^\p{L}\p{N}'-]/gu, ''));
    for(let i = toks.length - 1; i >= 0; i--){
      if(nt[i] !== parts[0]) continue;
      let k = i, ok = true; const idx = [i];
      for(let q = 1; q < parts.length; q++){ k += 2; if(nt[k] !== parts[q]){ ok = false; break; } idx.push(k); }
      if(!ok) continue;
      idx.forEach(z => toks[z] = ''); out = toks.join('').replace(/\s{2,}/g, ' ').replace(/^[\s,.]+/, '').trim(); break;
    }
  }
  return out || t;
}
/* ── 🪟 adâncime 3D: persoana (segmentată în telefon) e aproape, fundalul departe; mișcarea telefonului le mișcă diferit ── */
let segP = null; const depthCache = new Map();
function segModel(){ if(!segP){ segP = faceApi().then(f => f.tf.loadGraphModel('vendor/seg/selfie.json').then(m => ({tf:f.tf, m}))); segP.catch(_je => {jErr(_je,'segModel'); segP = null; }); } return segP; }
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
// fără model: silueta aproximată din față și umeri
function geoMask(x, y, G){
  const hx = (x - G.cx) / (G.fw * .62), hy = (y - G.cy) / (G.fh * .9), head = 1 - smooth01(.8, 1.15, Math.hypot(hx, hy));
  const top = Math.min(G.shL[1], G.shR[1]) - G.fh * .15, l = Math.min(G.shL[0], G.shR[0]) - G.fw * .2, r = Math.max(G.shL[0], G.shR[0]) + G.fw * .2;
  const neck = y > G.cy && Math.abs(x - G.cx) < G.fw * .35 ? 1 : 0;
  const torso = y < top ? 0 : (1 - smooth01(0, G.fw * .25, l - x)) * (1 - smooth01(0, G.fw * .25, x - r)) * smooth01(top - G.fh * .1, top + G.fh * .1, y);
  return Math.max(head, torso, neck);
}
function blurF(a, W, H, rad){
  const t = new Float32Array(a.length);
  for(let j = 0; j < H; j++) for(let i = 0; i < W; i++){ let s = 0, n = 0; for(let k = -rad; k <= rad; k++){ const ii = i + k; if(ii >= 0 && ii < W){ s += a[j * W + ii]; n++; } } t[j * W + i] = s / n; }
  for(let i = 0; i < W; i++) for(let j = 0; j < H; j++){ let s = 0, n = 0; for(let k = -rad; k <= rad; k++){ const jj = j + k; if(jj >= 0 && jj < H){ s += t[jj * W + i]; n++; } } a[j * W + i] = s / n; }
}
function depthMap(mask, G){
  const DW = 128, DH = Math.max(32, Math.min(256, Math.round(128 * G.H / G.W))), out = new Float32Array(DW * DH);
  for(let j = 0; j < DH; j++) for(let i = 0; i < DW; i++){
    const u = (i + .5) / DW, v = (j + .5) / DH, x = u * G.W, y = v * G.H;
    let p;
    if(mask){ const fx = Math.min(254.999, Math.max(0, u * 256 - .5)), fy = Math.min(254.999, Math.max(0, v * 256 - .5)), x0 = fx | 0, y0 = fy | 0, dx = fx - x0, dy = fy - y0;
      p = mask[y0 * 256 + x0] * (1 - dx) * (1 - dy) + mask[y0 * 256 + x0 + 1] * dx * (1 - dy) + mask[(y0 + 1) * 256 + x0] * (1 - dx) * dy + mask[(y0 + 1) * 256 + x0 + 1] * dx * dy; }
    else p = geoMask(x, y, G);
    let d = (.12 + .22 * v) * (1 - p) + .72 * p;                                  // fundalul: jos (masa, podeaua) e mai aproape
    const ex = (x - G.cx) / (G.fw * .62), ey = (y - G.cy) / (G.fh * .8), r2 = ex * ex + ey * ey;
    if(r2 < 1) d += .2 * (1 - r2) * Math.max(p, .5);                             // fața iese puțin în față (nasul cel mai aproape)
    out[j * DW + i] = Math.min(1, d);
  }
  blurF(out, DW, DH, 2); blurF(out, DW, DH, 2);
  const u8 = new Uint8Array(DW * DH); for(let i = 0; i < u8.length; i++) u8[i] = Math.round(out[i] * 255);
  return {DW, DH, u8, seg:!!mask};
}
async function vfDepth(c, tok, img, G){
  const V = c.vf; if(!V || S.callDepth === 'off') return;
  const key = img.currentSrc || img.src;
  let d = depthCache.get(key);
  if(!d){
    let mask = null; try{ mask = await segMask(img); }catch(e){jErr(e,'vfDepth'); mask = null; }
    if(!c.vf || tok !== c.vf.tok || call !== c) return;
    d = depthMap(mask, G); depthCache.set(key, d);
  }
  if(!c.vf || tok !== c.vf.tok) return;
  const gl = V.g.gl;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, V.g.dtex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, d.DW, d.DH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d.u8);
  gl.activeTexture(gl.TEXTURE0);
  V.dOn = true; V.dAt = performance.now(); V.dSeg = d.seg;
}
/* ── 📱 telefonul în mâna ei: ținut în mână, sprijinit de ceva, în mers; uneori îl apropie ── */
const RIG_WALK = /(merg\b|mergem|plimb|pe drum|în drum|in drum|pe stradă|pe strada|spre casă|spre casa|walking|on the way)/;
function rigPose(st, t, R){
  if(st === 'sprijinit') return {x:.05 * Math.sin(t * .21), y:.04 * Math.sin(t * .17 + 1), r:R.tilt + .03 * Math.sin(t * .13), s:1.1};
  const tr = .05 * Math.sin(t * 7.3) + .035 * Math.sin(t * 11.1 + 1);           // tremurul mâinii
  const P = {x:.45 * Math.sin(t * .31 + R.ph) + .22 * Math.sin(t * .73 + 1.3) + .08 * Math.sin(t * 1.9 + 2) + tr, y:.38 * Math.sin(t * .27 + 2) + .18 * Math.sin(t * .81) + .07 * Math.sin(t * 2.3 + 1) + tr * .8,
    r:.22 * Math.sin(t * .29 + .5) + .08 * Math.sin(t * 1.1), s:1.07};
  if(st === 'mers'){ const f = 1.85, b = Math.abs(Math.sin(t * Math.PI * f)); P.y += .9 * b - .45; P.x += .55 * Math.sin(t * Math.PI * f / 2); P.r += .5 * Math.sin(t * Math.PI * f / 2 + .4); P.s = 1.09; }
  return P;
}
function rigStart(c){
  const cvd = $('.callv .cvid'); if(!cvd || c.rig) return;
  const now = performance.now(), red = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;
  const lf = lifeNow(c.c), walk = RIG_WALK.test(callCtx(c)) && !(lf && lf.b === 2);
  c.rig = {st:walk ? 'mers' : 'mana', t0:now, next:now + (walk ? 25e3 : 45e3) + Math.random() * 60e3, tilt:0, zoom:0, zoomUntil:0, nextZoom:now + 30e3 + Math.random() * 40e3, red, ph:Math.random() * 6, x:0, y:0, r:0, s:1.07, cvd};
  cvd.classList.add('rig');
  const loop = t => { if(call !== c || !c.rig) return; c.rig.raf = requestAnimationFrame(loop); if(document.hidden || !c.video || t - (c.rig.last || 0) < 30) return; c.rig.last = t; rigStep(c, t); };
  c.rig.raf = requestAnimationFrame(loop);
}
function rigStep(c, now){
  if(c.glitch && now < c.glitch.freezeUntil) return;   // 9.81: imaginea înghețată nu se mai mișcă nici ea
  const R = c.rig, t = now / 1000;
  if(now > R.next){
    R.from = {x:R.x, y:R.y, r:R.r, s:R.s}; R.t0 = now;
    R.st = R.st === 'mana' ? (Math.random() < .55 ? 'sprijinit' : 'mana') : 'mana';
    if(c.amb) ambEvent(c, 'rustle');   // 12.4: se aude când își mută telefonul
    if(R.st === 'sprijinit') R.tilt = (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .7);
    R.next = now + (R.st === 'sprijinit' ? 60e3 + Math.random() * 120e3 : 45e3 + Math.random() * 90e3);
  }
  let P = rigPose(R.st, t, R);
  const k = Math.min(1, (now - R.t0) / 1400);
  if(R.from && k < 1){ const e = k * k * (3 - 2 * k); P = {x:R.from.x + (P.x - R.from.x) * e, y:R.from.y + (P.y - R.from.y) * e + Math.sin(Math.PI * k) * (R.st === 'sprijinit' ? 1.4 : -.9), r:R.from.r + (P.r - R.from.r) * e, s:R.from.s + (P.s - R.from.s) * e}; }
  if(R.st !== 'mers' && now > R.nextZoom){ R.zoomUntil = now + 6e3 + Math.random() * 7e3; R.nextZoom = now + 35e3 + Math.random() * 50e3; }
  R.zoom += ((now < R.zoomUntil ? .055 : 0) - R.zoom) * .03;                    // își apropie telefonul de față
  R.x = P.x * R.red; R.y = P.y * R.red; R.r = P.r * R.red; R.s = P.s + R.zoom;
  R.cvd.style.setProperty('--rig', `translate(${R.x.toFixed(3)}%,${R.y.toFixed(3)}%) rotate(${R.r.toFixed(3)}deg) scale(${R.s.toFixed(4)})`);
  if(c.showEl) c.showEl.style.setProperty('--rig2', `translate(${(R.x * 1.8).toFixed(3)}%,${(R.y * 1.8).toFixed(3)}%) rotate(${(-2.5 + R.r * 2.5).toFixed(3)}deg)`);
}
/* ── 💡 lumina ei reală: ora ei, răsăritul / apusul și norii din orașul ei, lampa seara, lumina ecranului ── */
async function litUpdate(c){
  let w = null; try{ w = await weatherOf(c.c); }catch(e){jErr(e,'litUpdate');}
  if(call !== c) return;
  const d = charNow(c.c), m = d.getHours() * 60 + d.getMinutes(), sr = w && w.sr != null ? w.sr : 420, ss = w && w.ss != null ? w.ss : 1140;
  const txt = callCtx(c), out = /(afar[ăa]|strad|\bparc|plaj|munte|pădur|padur|grădin|gradin|terasă|terasa|outside|street|\bpark\b|beach|garden|terrace)/.test(txt);
  const cloudy = !!(w && [3, 45, 48].includes(w.code)), wet = !!(w && w.fx);
  let gn, sat, fl, kind;
  if(m > sr + 45 && m < ss - 45){ kind = 'zi'; if(wet){ gn = [.95, .98, 1.04]; sat = .88; fl = out ? .93 : .95; } else if(cloudy){ gn = [.97, .99, 1.03]; sat = .92; fl = .97; } else { gn = [1.015, 1, .985]; sat = 1.03; fl = 1.01; } }
  else if(Math.abs(m - ss) <= 45 || Math.abs(m - sr) <= 45){ kind = 'auriu'; gn = cloudy || wet ? [1.03, 1, .95] : [1.07, 1, .88]; sat = cloudy || wet ? .95 : 1.06; fl = .99; }
  else { kind = 'noapte'; gn = out ? [.94, .97, 1.06] : [1.05, .99, .87]; sat = .93; fl = d.getHours() < 6 || d.getHours() >= 23 ? .9 : .94; }
  const screen = /(film|serial|netflix|televizor|\btv\b|youtube|laptop|calculator|gaming|movie|series|watching)/.test(txt);
  c.lit = {cur:(c.lit && c.lit.cur) || {gn:[1, 1, 1], sat:1, fl:1}, tgn:gn, tsat:sat, tfl:fl, kind, screen, f:1, fT:1, fB:1, fAt:0};
  // 9.81: fundalul viu (după loc, vreme, oră) și granulația camerei (noaptea mai multă, ca la un telefon pe întuneric)
  const park = /(\bparc|pădur|padur|grădin|gradin|terasă|terasa|\bpark\b|garden|forest)/.test(txt);
  c.bgfx = {sway:out ? ((w && w.wind > 12) || park ? .9 : .4) : 0, rain:wet ? (out ? .5 : .9) : 0, dapple:out && kind === 'zi' && park && !cloudy && !wet ? .8 : 0, sweep:!out, night:kind === 'noapte'};
  if(c.sleepy){ c.lit.tgn = [1.07, .96, .8]; c.lit.tsat = .8; c.lit.tfl = .6; c.lit.kind = 'noapte'; c.bgfx.night = true; }   // 12.6: lumina stinsă, doar ecranul telefonului
  const cvd = $('.callv .cvid'); if(cvd) cvd.style.setProperty('--gr', c.sleepy ? .26 : kind === 'noapte' ? .17 : kind === 'auriu' ? .12 : .08);
}
function litStep(c, now){
  const L = c.lit; if(!L) return null;
  const C = L.cur, k = .02;
  C.gn = C.gn.map((v, i) => v + (L.tgn[i] - v) * k); C.sat += (L.tsat - C.sat) * k; C.fl += (L.tfl - C.fl) * k;
  let f = 1, b = 1;
  if(L.screen){   // pâlpâirea ecranului (televizor, laptop), mai vizibilă seara
    const amp = L.kind === 'noapte' ? 1 : .4;
    if(now > L.fAt){ L.fT = 1 + (Math.random() * .1 - .06) * amp; L.fB = 1 + (Math.random() < .5 ? .035 : -.01) * amp; L.fAt = now + 250 + Math.random() * 1100; }
    L.f += (L.fT - L.f) * .25; f = L.f; b = L.fB;
  }
  return {gn:[C.gn[0], C.gn[1], C.gn[2] * b], sat:C.sat, fl:C.fl * f};
}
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
/* ── 👁️ prezența ta (local, din camera ta; nimic nu pleacă nicăieri): ieși din cadru, te uiți în altă parte, întuneric, distanță ── */
const PRES_ASK = ['Alo? Mai ești acolo?', 'Hei, unde ai dispărut?', 'Ești acolo? Nu te mai văd.', 'Mă auzi? Unde ai plecat?'];
function presStart(c){ if(c.presT) return; c.pres = {here:true, awayAt:0, lookAt:0, darkAt:0, nearAt:0, farAt:0, asked:0, askN:0, notes:[], told:{}}; c.presT = setInterval(() => presTick(c), 1100); }
function presNote(c, k, t, every){ const P = c.pres, now = Date.now(); if(P.told[k] && now - P.told[k] < every) return; P.told[k] = now; P.notes = P.notes.filter(n => n.k !== k).concat({k, t}); }
function presTake(c){ const P = c.pres; if(!P || !P.notes.length) return ''; const t = P.notes.map(n => n.t).join('; '); P.notes = []; return t; }
async function presTick(c){
  if(call !== c || c.presBusy || S.callPres === 'off' || !c.video || !c.see || !c.cam || c.facing !== 'user' || document.hidden || !c.t0) return;
  const sv = $('.callv .cself'); if(!sv || !sv.videoWidth) return;
  c.presBusy = true;
  try{
    const f = await faceApi(); if(call !== c) return;
    const th = lumaThumb(sv); let lum = 0; for(const x of th) lum += x; lum /= th.length;
    // 9.81: expresia ta (zâmbet, râs, surpriză, tristețe), cu modelul mic de expresii (330 KB, în telefon)
    if(S.callMirror !== 'off' && !f.nets.faceExpressionNet.isLoaded && !presExprFail){ try{ await f.nets.faceExpressionNet.loadFromUri(FA + 'model'); }catch(e){jErr(e,'presTick'); presExprFail = true; } }
    const withEx = S.callMirror !== 'off' && f.nets.faceExpressionNet.isLoaded;
    let q0 = f.detectAllFaces(sv, new f.TinyFaceDetectorOptions({inputSize:224, scoreThreshold:.45})).withFaceLandmarks(); if(withEx) q0 = q0.withFaceExpressions();
    const r = (await q0).sort((a, b) => b.detection.box.area - a.detection.box.area)[0];
    if(call !== c) return;
    if(r && r.expressions) presMirror(c, r);
    const now = Date.now(), P = c.pres, V = c.vf;
    if(lum < 38){ P.darkAt = P.darkAt || now; if(now - P.darkAt > 4000) presNote(c, 'dark', 'la el e foarte întuneric, abia îl vezi', 120e3); } else P.darkAt = 0;
    if(!r){
      if(lum < 38 || !P.seen) return;                                           // pe întuneric nu se vede fața, dar el e acolo; și doar după ce te-a văzut o dată
      if(P.here){ P.here = false; P.awayAt = now; }
      const away = now - P.awayAt;
      if(V) V.search = away > 2500;
      if(away > 5000 && c.state === 'speak' && !P.held){ P.held = true; c.holdNext = true; }   // termină propoziția și te așteaptă
      if(!c.awaitFirstTurn && away > 15e3 && !P.asked && P.askN < 3 && c.state === 'listen' && !c.interim && langOf(c.c) === 'ro-RO') presAsk(c);
      return;
    }
    P.seen = true;
    if(!P.here){
      const away = now - P.awayAt; P.here = true; P.held = false; if(V) V.search = false;
      if(away > 6000){ presNote(c, 'back', `a ieșit din cadru și a revenit după vreo ${Math.round(away / 1000)} de secunde${P.asked ? ' (îl întrebaseși dacă mai e acolo)' : ''}`, 0); if(V){ V.smileT = performance.now(); V.lensUntil = performance.now() + 1800; V.sacAt = 0; } }
      P.asked = 0;
    }
    const L = r.landmarks.positions, fw = Math.max(1, L[16].x - L[0].x), yaw = (L[30].x - (L[0].x + L[16].x) / 2) / (fw / 2);
    const eyeY = (L[36].y + L[45].y) / 2, pitch = (L[30].y - eyeY) / Math.max(1, L[8].y - eyeY);
    if(Math.abs(yaw) > .42 || pitch > .62){
      P.lookAt = P.lookAt || now;
      if(now - P.lookAt > 4000) presNote(c, 'look', Math.abs(yaw) <= .42 ? 'se uită în jos de câteva secunde, nu la tine' : 'se uită în altă parte de câteva secunde', 60e3);
      if(V && now - P.lookAt > 1200 && !(P.peekAt > P.lookAt)){ P.peekAt = now; V.peek = {dir:yaw > 0 ? -1 : 1, until:performance.now() + 1100}; }   // se uită și ea într-acolo
    } else P.lookAt = 0;
    const ar = r.detection.box.width / sv.videoWidth;
    if(ar > .5){ P.nearAt = P.nearAt || now; if(now - P.nearAt > 3000) presNote(c, 'near', 'și-a apropiat mult fața de cameră', 90e3); } else P.nearAt = 0;
    if(ar < .11){ P.farAt = P.farAt || now; if(now - P.farAt > 3000) presNote(c, 'far', 's-a îndepărtat de cameră, îl vezi mic, de departe', 90e3); } else P.farAt = 0;
  }catch(e){jErr(e,'presTick');} finally { c.presBusy = false; }
}
// 9.81: te oglindește: zâmbește când zâmbești, râde cu tine, se miră odată cu tine; tristețea ta o observă și o spune AI-ului
let presExprFail = false;
function presMirror(c, r){
  const V = c.vf, E = r.expressions, P = c.pres, now = performance.now(), L = r.landmarks.positions;
  const open = (L[66].y - L[62].y) / Math.max(1, L[8].y - L[27].y);
  if(E.happy > .7){ P.hapAt = P.hapAt || Date.now();
    if(V && (!V.mirAt || now - V.mirAt > 4000)){ V.mirAt = now; V.smileT = now; if(E.happy > .85 && open > .08) V.laughT = now; }
    if(Date.now() - P.hapAt > 2500) presNote(c, 'smile', open > .08 ? 'râde' : 'zâmbește larg', 90e3); } else P.hapAt = 0;
  if(E.surprised > .6 && V && (!V.surAt || now - V.surAt > 5000)){ V.surAt = now; V.brow = now; }
  if(E.sad > .55){ P.sadAt = P.sadAt || Date.now(); if(Date.now() - P.sadAt > 3500) presNote(c, 'sad', 'pare trist sau îngândurat', 150e3); } else P.sadAt = 0;
}
// nu te mai vede de ~15 s: te strigă (local, fără apel la AI); află și ea la replica următoare
function presAsk(c){
  const P = c.pres; P.asked = Date.now(); P.askN++;
  const q = PRES_ASK[Math.floor(Math.random() * PRES_ASK.length)];
  callStopListening(c);
  c.state = 'speak'; callState('vorbește', 'speak');
  const off = (c.capOn = false, capAppend(c, q));
  presNote(c, 'ask', `nu-l mai vedeai în cadru și l-ai întrebat: „${q}”`, 0);
  c.interrupted = false;
  const rid = c._rid;
  callSay(c, q, off).then(() => {
    if(call !== c || c._rid !== rid) return;
    c.state = 'idle'; callListen(true);
  });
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
  t = bcClean(c, t); if(!t){ c.state = 'idle'; callListen(true); return; }   // 9.23: „îhî”-ul ei, auzit de microfon, nu intră în ce ai spus
  c.awaitFirstTurn = false;
  c.interrupted = false;
  c.lastHeard = t;   // 9.62: pentru „hm…”-ul de dinaintea răspunsului
  const rx = c.reacts.splice(0).join('');
  c.ch.msgs.push(c.lastUm = {id:uid(), role:'user', text:t[0].toUpperCase() + t.slice(1) + (rx ? ` (în timpul apelului ți-a trimis ${rx})` : ''), ts:Date.now(), call:true, video:c.video || undefined, seen:true});
  if(c.resumeCall && Date.now() - c.resumeCall.at >= 24 * 36e5) c.resumeCall = null;
  const previous = c.resumeCall || callPreviousTurn(c);
  const reconnect = !!c.resumeCall;
  const explicitResume = previous && callResumeRequested(t);
  const greetingClip = !explicitResume && ccContextPick(c, t);
  const turn = {
    topic:explicitResume ? previous.topic : t.slice(0, 800),
    priorSpoken:explicitResume ? previous.spoken : '',
    parts:new Map()
  };
  c.continuityTurn = turn;
  if(!greetingClip) callCheckpoint(c, turn, true);
  await saveChat(c.c, c.ch);
  if(call !== c || c.ending || c.state !== 'think') return;
  // 9.98 (11): i te adresezi ei (îi spui pe nume, nu și primei) → răspunde ea
  if(c.guest){ const nt = pnorm(t), g1 = pnorm(c.guest.name).split(' ')[0], h1 = pnorm(c.c.name).split(' ')[0];
    if(g1 && (' ' + nt + ' ').includes(' ' + g1 + ' ') && !(' ' + nt + ' ').includes(' ' + h1 + ' ')){ await callGuestTurn(c); if(call === c && !c.ending && !c.interrupted){ c.state = 'idle'; callListen(); } return; } }
  await callReply({liveImg:callFrame(c), pres:presTake(c), turn, greetingClip,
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
  if(!c || c.ending || c.away || c.rec || !['idle', 'listen'].includes(c.state)) return;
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
  if(!turn.last){ c.bcStart = 0; c.bcWords = 0; c.bcPause = false; }
  const listening = () => call === c && c.turn === turn && c.state === 'listen' && !c.muted;
  const schedule = delay => {
    clearTimeout(c.listenTimer);
    c.listenTimer = setTimeout(() => { if(listening()) callListen(true); }, delay);
  };
  const text = () => [turn.prefix, turn.latest].filter(Boolean).join(' ');
  const pause = () => callTurnPause(text(),turn,c.video,callEL(c));
  const backchannel = () => {
    clearTimeout(c.backchannelTimer);
    c.backchannelTimer = 0;
    c.bcPause = false;
    if(!turn.speaking && text()) c.backchannelTimer = setTimeout(() => {
      c.backchannelTimer = 0;
      if(!listening() || turn.speaking || turn.stopping) return;
      if(c.video) callVisualAck(c, turn, text());
      else bcMaybe(c, text(), turn.last);
    }, 470);
  };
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
    backchannel();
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
    c.bcStart = c.bcStart || Date.now();
    c.interim = text();
    c.heardAt = performance.now();
    const cap = $('#clCap');
    cap.classList.remove('old');
    cap.innerHTML = `<span class="cme">${esc(c.interim)}</span>`;
    if(!turn.stopping){ turn.last = Date.now(); backchannel(); checkPause(); }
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
    if(c.video && !c.backchannelTimer) backchannel();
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

/* ═════════ 🎬 12.4: apelul video uman ═════════
   (1) Mișcare reală: pentru imaginea din apel se fac o singură dată 6 clipuri scurte pe Runware (P-Video, 4 s, fără sunet):
       te ascultă (dă ușor din cap), ce face acum (scena ei), se gândește, râde, se uită într-o parte, „pa” cu mâna.
       Fiecare clip pornește exact din imaginea apelului, așa că intră fără salt; cât vorbește ea rămâne fața din telefon
       (gura după litere), cu trecere lină. Se păstrează pentru ultimele 3 imagini ale fiecărui personaj.
   (4) Răspunde ca un om: telefonul e ridicat și se potrivește, apoi mișcarea ei. „Închide”: întâi își ia la revedere
       (a doua atingere închide imediat); dacă vă luați la revedere, poate închide și ea ([închid]).
   (2) Fraza neterminată („…și”, „că…”, „dar…”): mai ascultă până la 1,75 s în loc de 0,85 s. */
const CC_KINDS = ['vorb', 'asc', 'activ', 'vorb2', 'gand', 'ras', 'priv', 'bye'];   // 12.5: + „vorbește” (2), primul de făcut
const CC_TXT = {
  vorb:'talking to the camera in a relaxed conversation, the mouth moving naturally as when speaking, small natural head movements, eyebrows and expressions changing with the words, blinking naturally',
  vorb2:'telling something with feeling, the mouth moving naturally as when speaking, a small smile coming and going, slight nods and head tilts, blinking naturally',
  asc:'listening attentively to the other person, nodding slightly two or three times with a small warm smile, blinking naturally, mouth closed',
  gand:'thinking for a moment, eyes glancing up and to the side, lips pressed together, then looking back at the camera',
  ras:'laughing naturally at something funny, the laugh softening into a smile, then looking back at the camera',
  priv:'glancing away to the side for a second as if something caught their attention, then looking back at the camera with a small smile',
  bye:'smiling and waving goodbye at the camera with one hand, then reaching towards the screen to end the call'};
const CC_ENV = {casa:'relaxing at home, shifting slightly into a comfortable position, glancing at the camera', pat:'lying comfortably in bed, head on the pillow, relaxed, glancing at the camera',
  bucatarie:'in the kitchen, busy with something for a moment, then glancing back at the camera', strada:'walking outside, the phone moving slightly with the steps, glancing at the camera',
  parc:'outdoors, a light breeze moving the hair, glancing at the camera', cafenea:'sitting in a cafe, taking a small sip from a cup, then looking at the camera',
  masina:'sitting in a parked car, relaxed, glancing at the camera', birou:'at a desk, glancing at the screen, then back at the camera', plaja:'at the beach, a breeze moving the hair, squinting a little in the light, glancing at the camera'};
/* 14.5: felul ei de a se mișca, scris o dată din fișa ei (personalitate, cum vorbește, aspect): energia, gesturile, obiceiurile,
   cum râde, cum ascultă, cum vorbește din corp. Intră în clipurile noi; clipurile făcute deja rămân. */
const MOTION_V = 1, MOTION_P = new WeakMap();   // promisiunea în lucru nu stă pe personaj (nu se poate salva)
async function motionOf(cc){
  if(!cc || !aiReady()) return null;
  if(cc.motion && cc.motion.v === MOTION_V) return cc.motion;
  if(MOTION_P.has(cc)) return MOTION_P.get(cc);
  const p = (async () => {
    const j = await crAskJSON('You describe how a fictional adult character naturally moves on a casual everyday phone video call. Neutral, everyday body language only. Answer ONLY with valid JSON, in English.',
`Character: ${cc.name}\nPersonality: ${String(cc.persona || '').slice(0, 900)}\nHow she/he talks: ${String(cc.speech || '').slice(0, 300)}\nLooks: ${String(cc.aspect || '').slice(0, 400)}\nDescribe, briefly and concretely, how this person moves on a casual video call (everyday, fully dressed, nothing suggestive): "move" (overall energy and posture, 6-14 words), "talk" (body language while talking, 6-14 words), "listen" (while listening, 6-14 words), "laugh" (how she/he laughs, 6-12 words), "habits" (2-3 small personal habits, e.g. tucking hair behind the ear, 3-8 words each).\nJSON: {"move":"","talk":"","listen":"","laugh":"","habits":["",""]}`, 500);
    const cl = v => String(v || '').replace(/[\n"]/g, ' ').trim().slice(0, 120);
    const m = {v:MOTION_V, move:cl(j.move), talk:cl(j.talk), listen:cl(j.listen), laugh:cl(j.laugh), habits:(Array.isArray(j.habits) ? j.habits : []).map(cl).filter(Boolean).slice(0, 3), at:Date.now()};
    if(!m.move && !m.talk) throw new Error('gol');
    cc.motion = m; saveChars(); return m;
  })();
  MOTION_P.set(cc, p); try{ return await p; }catch(e){jErr(e,'motionOf'); return null; } finally { MOTION_P.delete(cc); }
}
function ccMotionTxt(cc, kind){
  const m = cc && cc.motion; if(!m) return '';
  const part = /^vorb/.test(kind) ? m.talk : kind === 'asc' ? m.listen : kind === 'ras' ? m.laugh : '';
  const hb = (m.habits || [])[{activ:0, gand:1, priv:2, vorb2:0}[kind] ?? 9];
  return [m.move ? ` Her/his own way of moving: ${m.move}.` : '', part ? ` ${part.replace(/\.$/, '')}.` : '', hb ? ` At one moment, ${hb.replace(/\.$/, '')}.` : ''].join('');
}
// 14.5 (2a): clipurile de bază se fac dinainte, în fundal, o singură dată pe loc (doar la personajele sunate pe video)
const CC_PRE = {run:{}}, CC_BASE = ['vorb', 'asc', 'activ'];
async function ccPrebuild(cc, env, k0){
  if(!cc || !k0 || S.callPre === 'off' || S.callClips === 'off' || ccWhyNot(cc) || (callHarness() && !window.__liveTest)) return;
  try{ if(call) return; }catch(e){jErr(e,'ccPrebuild');}
  cc.callClips = cc.callClips || {};
  if(cc.callClips[k0] && cc.callClips[k0].lib) return;   // 14.7: setul din Animas nu se completează pe Runware
  const set = cc.callClips[k0] = cc.callClips[k0] || {at:Date.now(), env, v:{}}; set.v = set.v || {};
  const run = CC_PRE.run[k0] = CC_PRE.run[k0] || new Set();
  const todo = CC_BASE.filter(k => (!set.v[k] || set.v[k].draft) && !run.has(k)); if(!todo.length) return;
  await motionOf(cc).catch(e => (jErr(e,'ccPrebuild'),null));
  await Promise.all(todo.map(async kind => {
    try{ if(call) return; }catch(e){jErr(e,'ccPrebuild');}
    if(rwCapLeft() < ccPer(kind) * 2) return;
    run.add(kind);
    try{ const r = await rwClip(cc, k0, ccPrompt(kind, env, cc), undefined, CC_LITE.has(kind), kind);
      if(r){ set.v[kind] = r; set.at = Date.now(); await saveChars(); try{ if(call && call.c && call.c.id === cc.id && call.pics && call.pics[0] === k0) ccSwap(call, kind, r); }catch(e){jErr(e,'ccPrebuild');} } }
    catch(e){ console.warn('clipul dinainte:', e && e.message); } finally { run.delete(kind); }
  }));
  ccPrune(cc); saveChars();
}
// înlocuiește în apel o ciornă cu clipul clar (după ce se termină, dacă rulează acum)
function ccSwap(c, kind, r){
  if(call !== c || !r || r.bad) return;
  const L = c.cl, v = L && L.els[kind];
  if(v && v !== 1){ if(L.cur === v){ setTimeout(() => ccSwap(c, kind, r), 1500); return; } v.remove(); delete L.els[kind]; }
  else if(v === 1){ setTimeout(() => ccSwap(c, kind, r), 1500); return; }
  ccAdd(c, kind, r);
}
// 13.8: prețurile exacte, după alegeri
function vidHintDraw(){
  libHintDraw();   // 14.7
  const h = $('#stVidHint'); if(h){ const f = vidFid(), q = vidQ(), s0 = vidSec();
    if(S.vidS === 'auto') h.textContent = `${vidDurationHint(f)} · randare ${usd4(q.usd * 4)}–${usd4(q.usd * vidMaxSec(f))}${f ? ' · cadrul de final și eventualele refaceri se adaugă' : ''}. Durata cerută în mesaj are prioritate.`;
    else h.textContent = f ? `🎯 1:1, ${S.vidQ === 'clar' ? 'Standard' : 'Ciornă'}, ${s0} s: clipul ${usd4(q.usd * s0)} + cadrul de final (o poză${imgPrice() > 0 ? ', ~' + usd4(imgPrice()) : ''}); dacă fața alunecă, refăcut automat o dată (încă ${usd4(q.usd * s0)}).`
      : `💰 Economic, ${S.vidQ === 'clar' ? 'Clar' : 'Ciornă'}, ${s0} s: ${usd4(q.usd * s0)}; doar primul cadru, fără refacere (fața se măsoară și se arată pe video).${+S.vidS > 6 ? ' Economic merge până la 6 s.' : ''}`; }
  const g = $('#stCcHint'); if(g){ const all = ccCost(CC_KINDS);
    g.textContent = vidFid() ? `🎯 1:1: 8 clipuri × ${AV_CLIP_S} s pe P-Video-2, fiecare începe și se termină pe imaginea de apel: ~${usd(all)} pe loc, o singură dată; un clip refăcut costă încă o dată cât el.`
      : `💰 Economic: 8 clipuri × ${AV_CLIP_S} s pe P-Video, doar din primul cadru: ~${usd(all)} pe loc, o singură dată.`; }
}
const ccPrompt = (kind, env, cc) => `A front-facing phone video call, handheld phone camera. The same person as in the image, ${kind === 'activ' ? (CC_ENV[env] || CC_ENV.casa) : CC_TXT[kind]}.${ccMotionTxt(cc, kind)} Natural, subtle, realistic motion, like a real person on a real phone call. Keep the face, hair, clothes, framing, light and background exactly the same. ${/^vorb/.test(kind) ? 'No text.' : 'No talking, no text.'}`;
const CALL_DANGLE = /(?:^|\s)(și|si|că|ca|dar|iar|sau|adică|adica|deci|pentru|fiindcă|fiindca|când|cand|dacă|daca|cu|la|de|pe|în|in|din|un|o|mai|ce|care|cum|unde|să|sa|îmi|imi|mi|mă|ma|te|ne|nu|foarte|prea|al|ăla|aia|eu|tu|parcă|parca|gen|and|but|or|so|because|the|to|with|of)$/i;
const callHold = t => {
  const x = String(t || '').trim();
  return CALL_DANGLE.test(x) || /(?:^|\s)(?:pero|porque|aunque|para|con)$/i.test(x) || /[,:…]$|\.\.\.$/.test(x);
};
// un clip din imaginea `srcK` (în baza de date), salvat în telefon; costul intră la Runware
/* 13.8 (5)(6): pe Fidelitate 1:1, clipul de apel e P-Video-2 cu aceeași imagine de apel ca prim și ultim cadru (bucla se închide pe
   ea; „la revedere” doar cu primul cadru, fiindcă se termină altfel). Apoi verificarea pe 8 cadre; nu trece → refăcut o dată;
   nici atunci → nu se folosește (rămâne fața din telefon), marcat ca să nu se mai plătească la fiecare apel. */
const ccQ = lite => VID_P2Q[lite || S.avClipQ === 'rapid' ? 'rapid' : 'clar'];
const ccPer = kind => vidFid() ? ccQ(CC_LITE.has(kind)).usd * AV_CLIP_S : (S.avClipQ === 'rapid' || CC_LITE.has(kind) ? AV_CLIP_Q.rapid.usd : AV_CLIP_Q.clar.usd) * AV_CLIP_S;
async function rwClip2(cc, srcK, prompt, signal, lite, kind){
  const b = await DB.get(srcK); if(!b) return null;
  const q = ccQ(lite), loop = kind !== 'bye';
  const pr = prompt + (loop ? ' The clip starts and ends on exactly the same frame (both given), so it loops seamlessly; the face stays exactly the same in every frame.' : ' The face stays exactly the same in every frame.');
  let spent = 0;   // 13.9: costul clipului (cu refacerea), pentru 📊 Statistică
  const one = async () => {
    const x = await rwVideo(await vidTask(VID_P2, pr, AV_CLIP_S, loop ? [b, b] : [b], q), signal);
    const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors clipul.');
    const cost = +x.cost > 0 ? +x.cost : q.usd * AV_CLIP_S;
    if(cost < 5){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); addUsage(cc.id, cost, 'img', null, 'apel'); spent += cost; }
    const v = await vidFetch(u), k = v ? await vidCheck(cc, v, b).catch(e => (jErr(e,'one'),null)) : null;
    return {u, v, k};
  };
  let r = await one(), redo = 0;
  if(r.k?.ok === false && rwCapLeft() >= q.usd * AV_CLIP_S){ try{ const r2 = await one(); redo = 1; if(vidImproved(r2.k, r.k)) r = r2; }catch(e){ if(e.name === 'AbortError') throw e; redo = 1; } }
  if(r.k?.ok === false && S.vidRep !== 'off' && rwCapLeft() >= VID_REP_USD * AV_CLIP_S){   // 14.0 (5): corectura feței, înainte să fie lăsat deoparte
    try{ const x = await vidReplace(cc, r.u, b, AV_CLIP_S, signal); spent += x.cost; addUsage(cc.id, x.cost, 'img', null, 'apel'); const v2 = await vidFetch(x.u), k2 = v2 ? await vidCheck(cc, v2, b).catch(e => (jErr(e,'rwClip2'),null)) : null;
      if(v2 && vidImproved(k2, r.k)) r = {u:x.u, v:v2, k:k2, rep:1}; }catch(e){ if(e.name === 'AbortError') throw e; } }
  const chk = r.k ? {face:r.k.face, min2:r.k.min2, s0:r.k.s0, body:r.k.body, ok:r.k.ok, why:r.k.why || '', j:r.k.j, ...(r.rep ? {rep:1} : {})} : null;
  const cost = Math.round(spent * 1e5) / 1e5;
  if(chk?.ok !== true) return {bad:1, at:Date.now(), chk, redo, p2:1, cost};
  if(r.v) return {k:await saveImg(r.v), at:Date.now(), chk, redo, p2:1, cost};
  return {url:r.u, at:Date.now(), chk, redo, p2:1, cost};
}
async function rwClip(cc, srcK, prompt, signal, lite, kind = ''){
  if(vidFid()) return rwClip2(cc, srcK, prompt, signal, lite, kind);   // 13.8
  const b = await DB.get(srcK); if(!b) return null;
  const q0 = AV_CLIP_Q[S.avClipQ] || AV_CLIP_Q.clar, q = lite ? AV_CLIP_Q.rapid : q0;   // 12.6: „lite” = ciornă (clipurile scurte, puțin văzute)
  const task = {taskType:'videoInference', taskUUID:crypto.randomUUID(), model:AV_CLIP_MDL, positivePrompt:prompt, duration:AV_CLIP_S, fps:24, numberResults:1, outputType:'URL', outputFormat:'MP4', outputQuality:85,
    includeCost:true, deliveryMethod:'async', inputs:{frameImages:['data:image/jpeg;base64,' + await b64C(await toJpeg(b, 1024, .9))]}, settings:{audio:false, draft:q.draft, promptUpsampling:false}};
  const x = await rwVideo(task, signal);
  const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors clipul.');
  const cost = +x.cost > 0 ? +x.cost : q.usd * AV_CLIP_S;
  if(cost < 5){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); addUsage(cc.id, cost, 'img', null, 'apel'); }
  try{ const r = await fetch(u); if(r.ok){ let v = await r.blob(); if(v.size > 1000){ if(!/^video\//.test(v.type)) v = new Blob([v], {type:'video/mp4'}); return {k:await saveImg(v), at:Date.now(), cost}; } } }catch(e){jErr(e,'rwClip');}
  return {url:u, at:Date.now(), cost};   // 13.9: costul, pentru 📊 Statistică
}
const CC_LITE = new Set(['gand', 'ras', 'priv', 'bye']);   // 12.6: se văd puțin: ciornă (~$0,02), restul la calitatea aleasă
const ccCost = ks => ks.reduce((a, k) => a + ccPer(k), 0);   // 13.8: după fidelitate
// 12.6: clipurile sunt ale locului: dacă imaginea de acum n-are set, dar există unul din același loc (ultimele 7 zile), apelul pornește de pe el
function ccPlacePics(ch, chat0, pics){
  if(!pics.length || S.callClips === 'off' || !ch.callClips || ch.callClips[pics[0]]) return pics;
  let env = ''; try{ env = ambEnv({c:ch, ch:chat0}); }catch(e){jErr(e,'ccPlacePics'); return pics; }
  const best = Object.entries(ch.callClips).filter(([, x]) => x && x.env === env && Date.now() - (x.at || 0) < 7 * 864e5 && Object.values(x.v || {}).filter(r => r && !r.bad).length >= 4).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
  return best ? [best[0], ...pics.filter(k => k !== best[0])] : pics;
}
// 12.6: ritmul vorbirii: între propoziții clipul „vorbește” se oprește o clipă, apoi merge odată cu vocea
function ccTalk(c, on){
  const L = c && c.cl; if(!L || call !== c) return;
  L.talkOn = on; clearTimeout(L.tt);
  const v = L.cur; if(!v || !/^vorb/.test(v.dataset.kind || '')) return;
  if(ccIsLib(c)){ if(v.paused) v.play().catch(e => jErr(e,'ccTalk')); return; }   // 14.8: cu setul din Animas, clipul curge continuu (pauzele dintre propoziții îl făceau sacadat)
  if(on){ if(v.paused) v.play().catch(e => jErr(e,'ccTalk')); }
  else L.tt = setTimeout(() => { if(!L.talkOn && L.cur === v && c.state === 'speak') try{ v.pause(); }catch(e){jErr(e,'ccTalk');} }, 160);
}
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
// 12.6: viața ei intră în apel: o dată pe apel (uneori), o întrerupe ceva din jur, apoi revine
const CALL_INT = {casa:[['a sunat cineva la ușă', 'knock'], ['ți-a venit un mesaj și ai aruncat o privire', 'ping']], bucatarie:[['a început să fluiere ceainicul', 'whistle'], ['a dat în foc ceva pe aragaz', 'sizzle']],
  pat:[['ți-a vibrat telefonul de la o notificare', 'ping'], ['ai auzit un zgomot în casă', 'knock']], strada:[['ai traversat și te-ai uitat după mașini', 'horn'], ['te-a întrebat cineva ceva pe stradă', 'rustle']],
  parc:[['a trecut un câine pe lângă tine', 'rustle'], ['te-a întrebat cineva ceva', 'rustle']], cafenea:[['a venit ospătarul la masă', 'clink'], ['ți-a adus cineva comanda', 'clink']],
  masina:[['ai lăsat pe cineva să treacă și a claxonat cineva', 'horn'], ['ți-a venit un mesaj', 'ping']], birou:[['te-a întrebat un coleg ceva', 'rustle'], ['ți-a scris șefa', 'ping']],
  plaja:[['a bătut vântul și ți-a luat prosopul', 'rustle'], ['a trecut un vânzător', 'rustle']]};
function callLifeArm(c){ if(S.callReal === 'off' || c.lifeT || Math.random() > .35) return; c.lifeT = setTimeout(() => callLifeTry(c), 45e3 + Math.random() * 120e3); }
function callLifeTry(c, tries = 0){
  if(call !== c || c.ending) return;
  if(c.awaitFirstTurn || c.state !== 'listen' || c.interim || busy || c.away || (c.lastSpeakEnd && Date.now() - c.lastSpeakEnd < 1500)){ if(tries < 25) c.lifeT = setTimeout(() => callLifeTry(c, tries + 1), 4000); return; }
  const env = ambEnv(c), opts = CALL_INT[env] || CALL_INT.casa, [what, snd] = opts[Math.floor(Math.random() * opts.length)], u = S.userName.trim() || 'el';
  c.away = true; c.lifeWhat = what; c.state = 'away';
  callStopListening(c);
  c.interrupted = false;
  if(c.amb && snd) ambEvent(c, snd);
  setTimeout(() => {
    if(call !== c) return;
    if(c.video) ccPlay(c, 'priv', true);
    const pauses = {ro:['Stai o secundă…','O clipă…'], en:['Hold on a sec…','One moment…'], es:['Un momento…'], fr:['Un instant…'], it:['Un attimo…'], de:['Einen Moment…']};
    const set = pauses[callSpeechLang(c).slice(0, 2)] || pauses.ro;
    const w = set[Math.floor(Math.random() * set.length)];
    c.capOn = false; const off = capAppend(c, w);
    Promise.resolve(callSay(c, w, off)).then(() => {
      if(call !== c) return;
      c.state = 'away'; callState('o clipă…', 'think');
      setTimeout(() => { if(call !== c) return; c.away = false;
        callReply({pro:true, note:`(Notă de regie, nu o menționa ca atare: în apel ai fost întreruptă câteva secunde: ${what}. Revino acum la ${u}: spune foarte scurt și firesc ce a fost, scuză-te dacă e cazul și reia de unde ați rămas.)`}); }, 3500 + Math.random() * 3500);
    });
  }, 700);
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
const CALL_FRAME_DAYS = 3;
const callHarness = () => !!(window.__said && !window.__callFrameTest);   // rularea automată a testelor vechi: ca înainte
function callFrameOf(cc, env){ { const L = libFrameOf(cc, env); if(L && !cc.outfitLock) return L; } const f = cc && cc.callFrames && cc.callFrames[env]; return f && f.k && f.ph === cc.photo && (f.outfit || '') === (cc.outfitLock || '') && f.d != null && f.d <= idMax(cc) ? f.k : null; }
function callPicsNow(cc, ch){
  if(callHarness()) return ccPlacePics(cc, ch, callPics(cc, ch));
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
  const cc = charById(id); if(!cc || !cc.photo || !callFrameCan() || S.callClips === 'off' || CF_PRE.job || rwPauseLeft() > 0) return;   // 13.1: nu cât Runware e aglomerat / faci o poză
  try{ if(call) return; }catch(e){jErr(e,'callFramePre');}
  let ch = null; try{ ch = await DB.get(chatKey(cc.id, cc.thread)); }catch(e){jErr(e,'callFramePre');}
  if(!(ch && ch.lastCall && ch.lastCall.video) && !cc.callFrames) return;
  let env = 'casa'; try{ env = ambEnv({c:cc, ch}); }catch(e){jErr(e,'callFramePre');}
  { const fk = callFrameOf(cc, env); if(fk){ ccPrebuild(cc, env, fk); return; } }   // 14.5: are deja imaginea locului: clipurile de bază, dinainte
  const k0 = cc.id + ':' + env; if(Date.now() - (CF_PRE[k0] || 0) < 30 * 60e3) return;
  CF_PRE[k0] = Date.now();
  const job = CF_PRE.job = {k:k0, p:callFrameMake(cc, ch, env)};
  let fk = null; try{ fk = await job.p; }catch(e){ console.warn('cadrul de apel (fundal):', e && e.message); } finally { if(CF_PRE.job === job) CF_PRE.job = null; }
  if(fk) ccPrebuild(cc, env, fk);   // 14.5
}
async function callFrameEnsure(c){
  if(callHarness() && !window.__callFrameTest) return;
  const cc = c.c; let env = 'casa'; try{ env = ambEnv(c); }catch(e){jErr(e,'callFrameEnsure');}
  if(!c.video || !cc.photo || callFrameOf(cc, env) || !callFrameCan() || c.frameBusy) return;
  c.framePending = true; c.frameBusy = true;
  setTimeout(() => { if(call === c && c.framePending) ccChip(c, '📹 Pregătesc imaginea de apel pentru locul ăsta…'); }, 2500);
  c.frameCutT = setTimeout(() => { if(call !== c || !c.framePending) return; c.framePending = false; c.frameLate = true; ccChip(c, '📹 Imaginea de apel va fi gata data viitoare; acum pornesc pe imaginea asta', 4500); c.ccOn = false; ccEnsure(c); }, window.__cfWait || CALL_FRAME_WAIT);
  const pj = CF_PRE.job && CF_PRE.job.k === cc.id + ':' + env ? CF_PRE.job.p : null;   // se face deja în fundal: îl așteptăm pe acela
  let k = null; try{ k = await (pj || callFrameMake(cc, c.ch, env, RW_CALL_SIG)); }catch(e){jErr(e,'callFrameEnsure'); k = null; }
  clearTimeout(c.frameCutT); c.frameBusy = false;
  if(c.frameLate || call !== c){ c.framePending = false; return; }
  c.framePending = false;
  if(!k){ ccChip(c, ''); c.ccOn = false; ccEnsure(c); return; }   // n-a mers: rămâne imaginea de acum
  ccChip(c, '', 0); callFrameSwitch(c, k);
}
function callFrameSwitch(c, k){   // trece pe cadrul nou ca un telefon mutat și potrivit din nou
  const cvd = $('.callv .cvid'); if(!cvd) return;
  const version = c.frameSwitch = (c.frameSwitch || 0) + 1;
  const im = document.createElement('img'); im.dataset.k = k; im.dataset.ik = k; im.alt = '';
  const current = () => call === c && c.frameSwitch === version;
  const fail = () => {
    if(im.classList.contains('on')) return;
    im.remove();
    if(current()){ c.ccOn = false; ccEnsure(c); }
  };
  const go = () => {
    if(!current() || !im.isConnected){ im.remove(); return; }
    if(!im.naturalWidth){ fail(); return; }
    if(c.cl){ for(const v of Object.values(c.cl.els)) if(v && v !== 1 && v.remove) v.remove(); c.cl = null; }
    clearInterval(c.ccT); c.ccT = null; c.ccOn = false;
    cvd.classList.remove('clip-active');
    if(fxOn()){ cvd.classList.add('intro'); setTimeout(() => cvd.classList.remove('intro'), 1700); }
    if(c.amb) ambEvent(c, 'rustle');
    cvd.querySelectorAll('img').forEach(i => i.classList.toggle('on', i === im));
    c.pics = [k, ...c.pics.filter(x => x !== k)]; c.pi = 0;
    if(c.vf) vfSwitch(c, im);
    ccEnsure(c);
  };
  im.addEventListener('load', go, {once:true});
  im.addEventListener('error', fail, {once:true});
  cvd.insertBefore(im, cvd.querySelector('.cgrain')); hydrate(cvd);
  setTimeout(fail, 4000);
}
const ccSet = c => c && c.c && c.c.callClips && c.pics && c.pics[0] ? c.c.callClips[c.pics[0]] : null;
function ccPrune(cc){   // 14.5: păstrează seturile imaginilor de apel ale locurilor ei + ultimele 3 în plus
  const keep = new Set([...Object.values(cc.callFrames || {}), ...Object.values(cc.libFrames || {})].map(f => f && f.k).filter(Boolean));   // 14.7: + imaginile din Animas
  const all = Object.entries(cc.callClips || {}).filter(([k]) => !keep.has(k)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  for(const [k, set] of all.slice(3)){ for(const r of Object.values(set.v || {})) if(r && r.k && !r.reuse) delImg(r.k).catch(e => jErr(e,'ccPrune')); delete cc.callClips[k]; }
}
function ccChip(c, txt, ms){   // 12.5: o etichetă mică sub nume: ce se pregătește / de ce nu
  const v = $('.callv'); if(!v || call !== c) return;
  let el = v.querySelector('.ccprog'); if(!txt){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.className = 'ccprog'; v.appendChild(el); }
  el.textContent = txt; clearTimeout(el._t); if(ms) el._t = setTimeout(() => el.remove(), ms);
}
function ccWhyNot(cc){
  if(S.imgProv !== 'worker' || S.rw !== 'on') return 'Runware e oprit (Setări → Poze)';
  if(!rwReady()) return 'lipsește cheia Runware (Setări → Poze)';
  if(!rwDirect()) return 'cheia Runware nu e în telefon: prin Worker merg doar poze (Setări → Claude și chei)';
  return '';
}
/* ═════════ 📚 14.7: clipurile de apel din Animas ═════════
   Animas (aceeași adresă, costi1622.github.io → aceeași bază a telefonului) face „seturi pentru apel”: o imagine de apel + clipuri pe
   roluri (vorbește, ascultă, ce face, se gândește, râde, privește în altă parte, la revedere), fiecare verificat în Animas (haine de zi cu zi,
   mișcare obișnuită). Taifas le citește doar (nu scrie nimic în baza Animas; dacă baza nu există, crearea ei e anulată), le copiază la el
   și le folosește în apelurile video ale personajului (după id-ul din Taifas, păstrat de Animas la import): imaginea setului devine imaginea
   de apel a locului (sau a tuturor locurilor), clipurile intră exact ca cele făcute aici. Cu set din Animas, în apel nu se face nimic pe Runware
   (nici clipurile lipsă, nici mutarea, nici schimbatul hainelor). „📚 Din Animas: Nu” (Setări → Apeluri) revine la imaginile și clipurile de aici. */
const LIB_V = 1;
// Biblioteca Animas 1.8: 30 roluri; primele 8 rămân compatibile cu Animas 1.7.x.
const CC_LIB_KINDS = ['vorb','asc','activ','vorb2','gand','ras','priv','bye','smile','smile2','nod','agree','curious','surprised','concern','think2','listen2','lookdown','lookup','left','right','hair','sip','phone','stretch','shift','wave','greet','calm','attentive'];
const CC_LIB_TALK = ['vorb','vorb2'];
const CC_LIB_LISTEN = ['asc','nod','agree','listen2','attentive'];
const CC_LIB_THINK = ['gand','think2','curious','lookdown','lookup','concern'];
const CC_LIB_IDLE = ['activ','smile','smile2','priv','left','right','calm','shift','hair','sip','phone','stretch','surprised','ras','listen2','attentive'];
function libOpen(){
  return new Promise(async res => {
    try{ if(indexedDB.databases){ const L = await indexedDB.databases(); if(!L.some(d => d.name === 'animas')) return res(null); } }catch(e){jErr(e,'libOpen');}
    let r; try{ r = indexedDB.open('animas'); }catch(e){jErr(e,'libOpen'); return res(null); }
    r.onupgradeneeded = () => { try{ r.transaction.abort(); }catch(e){jErr(e,'libOpen');} };
    r.onsuccess = () => { const db = r.result; if(!db.objectStoreNames.contains('kv')){ db.close(); return res(null); } res(db); };
    r.onerror = () => res(null); r.onblocked = () => res(null);
  });
}
const libGet = (db, k) => new Promise(res => { try{ const q = db.transaction('kv', 'readonly').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }catch(e){jErr(e,'libGet'); res(null); } });
const ccIsLib = c => { const set = ccSet(c); return !!(set && set.lib); };
function libFrameOf(cc, env){
  if(S.callLib === 'off' || !cc || !cc.libFrames) return null;
  const f = cc.libFrames[env] || cc.libFrames['*'];
  return f && f.k && (!f.ph || f.ph === cc.photo) && cc.callClips && cc.callClips[f.k] && cc.callClips[f.k].lib ? f.k : null;
}
function libDrop(cc, sid){
  const r = cc.libSets && cc.libSets[sid]; if(!r) return;
  const set = cc.callClips && cc.callClips[r.fk];
  if(set){ for(const x of Object.values(set.v || {})) if(x && x.k) delImg(x.k).catch(e => jErr(e,'libDrop')); for(const x of (set.scripted || [])) if(x && x.k) delImg(x.k).catch(e => jErr(e,'libDrop')); delete cc.callClips[r.fk]; }
  if(r.fk) delImg(r.fk).catch(e => jErr(e,'libDrop'));
  for(const [e, f] of Object.entries(cc.libFrames || {})) if(f && f.sid === sid) delete cc.libFrames[e];
  delete cc.libSets[sid];
}
let LIB_RUN = null;
function libSync(){
  if(LIB_RUN) return LIB_RUN;
  LIB_RUN = libSync0().finally(() => { LIB_RUN = null; });
  return LIB_RUN;
}
async function libSync0(){
  try{ if(call) return {n:0, busy:1}; }catch(e){jErr(e,'libSync0');}   // nu în mijlocul unui apel
  const all = chars.flatMap(c => [c, c.duo && c.duo.b].filter(x => x && x.id));
  const db = await libOpen();
  let sets = [];
  if(db){ const v = await libGet(db, 'callsets'); sets = Array.isArray(v) ? v.filter(s => s && s.v === LIB_V && s.id && s.tid && s.frame) : []; }
  let changed = false, n = 0, clipsA = null;
  try{
    for(const cc of all){
      const mine = sets.filter(s => s.tid === cc.id), have = cc.libSets || {};
      if(db) for(const sid of Object.keys(have)) if(!mine.some(s => s.id === sid)){ libDrop(cc, sid); changed = true; }   // șters în Animas
      for(const s of mine){
        if(have[s.id] && have[s.id].upd === s.upd && have[s.id].voiceImport === 2 && have[s.id].voiceSig === (clipsA || (clipsA = (await libGet(db, 'clips')) || [])).filter(x => x && x.charId === s.charId && x.start === s.frame && x.callStudio && x.callStudio.mode === 'scripted').map(x => x.id).sort().join('|')){ n++; continue; }
        const fb = await libGet(db, s.frame); if(!(fb instanceof Blob)) continue;
        clipsA = clipsA || (await libGet(db, 'clips')) || [];
        // 14.9.3: clipurile cu dialog fix sunt separate de rolurile reutilizabile.
        // Niciun clip cu voce nu intră în selecția aleatoare de mișcări.
        const scripted = [];
        for(const cl of clipsA){
          if(!cl || !cl.vid || !cl.callStudio || cl.callStudio.mode !== 'scripted' || cl.charId !== s.charId) continue;
          if(cl.start !== s.frame || !cl.callStudio.dialogue || !CC_LIB_TALK.includes(cl.callStudio.role)) continue;
          let blob = await libGet(db, cl.vid);
          if(!(blob instanceof Blob) || blob.size < 1000) continue;
          if(!/^video\//.test(blob.type)) blob = new Blob([blob], {type:'video/mp4'});
          scripted.push({k:await saveImg(blob), text:cl.callStudio.dialogue, role:cl.callStudio.role, id:cl.id, lang:/[ăâîșț]/i.test(cl.callStudio.dialogue)?'ro':'en'});
        }
        const v = {};
        for(const kind of CC_LIB_KINDS){
          const id = s.clips && s.clips[kind], ok = id && s.chk && s.chk[id] && s.chk[id].ok;
          const cl = ok && clipsA.find(x => x && x.id === id); if(!cl || !cl.vid || (cl.callStudio && cl.callStudio.mode === 'scripted')) continue;
          let vb = await libGet(db, cl.vid); if(!(vb instanceof Blob) || vb.size < 1000) continue;
          if(!/^video\//.test(vb.type)) vb = new Blob([vb], {type:'video/mp4'});
          const meta = s.roles && s.roles[kind] || {};
          v[kind] = {k:await saveImg(vb), at:Date.now(), lib:1, reuse:1, group:meta.group || (['vorb','vorb2'].includes(kind) ? 'talk' : ['asc'].includes(kind) ? 'listen' : ['gand'].includes(kind) ? 'think' : kind === 'bye' ? 'bye' : 'idle'), loop:meta.loop !== false, transition:meta.transition || 'soft', studioMode:(s.roleConfig && s.roleConfig[kind] && s.roleConfig[kind].mode) || 'reusable', studioDialogue:(s.roleConfig && s.roleConfig[kind] && s.roleConfig[kind].dialogue) || ''};
        }
        if(!Object.keys(v).length && !scripted.length) continue;
        if(have[s.id]) libDrop(cc, s.id);
        const fk = await saveImg(fb), envs = s.place === 'toate' ? ['*'] : [s.place || 'casa'];
        cc.callClips = cc.callClips || {}; cc.libFrames = cc.libFrames || {}; cc.libSets = cc.libSets || {};
        cc.callClips[fk] = {at:Date.now(), env:envs[0] === '*' ? 'casa' : envs[0], v, scripted, lib:s.id};
        for(const e of envs) cc.libFrames[e] = {k:fk, sid:s.id, ph:cc.photo || ''};
        const chks = Object.values(s.chk || {});
        const in_bikini = chks.some(x => x && x.in_bikini === true);
        const outfit_desc = (chks.find(x => x && x.outfit_desc) || {}).outfit_desc || '';
        cc.libSets[s.id] = {upd:s.upd, fk, envs, n:Object.keys(v).length, place:s.place || 'casa', in_bikini, outfit_desc, at:Date.now(), voiceImport:2, voiceSig:scripted.map(x=>x.id).sort().join('|')};
        changed = true; n++;
      }
    }
  } finally { try{ db && db.close(); }catch(e){jErr(e,'libSync0');} }
  if(changed){ await saveChars(); libHintDraw(); }
  return {n, changed};
}
// 14.9.5: diagnostic și previzualizare manuală a replicilor fixe, independent de dialogul generat.
async function libVoiceInspect(){
  // Open immediately: the user must never be left with an inert-looking button.
  openSheet(`<h3>🎙 Clipuri cu voce din Animas</h3><p id="libVoiceStatus">Verific biblioteca locală…</p><div id="libVoiceResults"></div><button type="button" data-close>Închide</button>`);
  const status=document.getElementById('libVoiceStatus'), out=document.getElementById('libVoiceResults');
  const show=t=>{if(status&&status.isConnected)status.textContent=t;};
  try{
    const db=await Promise.race([libOpen(),new Promise((_,rej)=>setTimeout(()=>rej(Error('Baza Animas nu răspunde în 8 secunde')),8000))]);
    if(!db){show('Nu găsesc baza Animas pe această origine web. Ambele aplicații trebuie să fie instalate pe aceeași origine (protocol + domeniu + port).');return;}
    let sets=[],clips=[];
    try{sets=await libGet(db,'callsets')||[];clips=await libGet(db,'clips')||[];}finally{db.close();}
    const voice=clips.filter(x=>x&&x.vid&&x.callStudio&&x.callStudio.mode==='scripted');
    const names=chars.flatMap(c=>[c,c.duo&&c.duo.b].filter(Boolean));
    show(`Animas: ${sets.length} seturi, ${clips.length} videoclipuri, ${voice.length} cu replică fixă. Taifas: ${names.length} personaje.`);
    if(!voice.length){out.textContent='Nu există clipuri cu metadate de replică fixă în baza Animas. Verifică dacă videoclipul final (lip-sync), nu doar originalul, a păstrat callStudio.';return;}
    const ul=document.createElement('div');out.appendChild(ul);
    for(const x of voice){
      const set=sets.find(z=>z&&z.charId===x.charId&&z.frame===x.start);
      const target=set&&names.find(c=>c.id===set.tid);
      const row=document.createElement('p');
      row.textContent=`${x.callStudio.role||'?'} · ${String(x.callStudio.dialogue||'').slice(0,100)} · ${target?target.name:'neasociat cu Taifas'}${set?'':' · imaginea de start diferă de set'}`;
      ul.appendChild(row);
    }
    const btn=document.createElement('button');btn.type='button';btn.className='btn';btn.textContent='Importă / actualizează biblioteca';out.appendChild(btn);
    btn.onclick=async()=>{
      btn.disabled=true;show('Import în curs…');
      try{
        const result=await Promise.race([libSync(),new Promise((_,rej)=>setTimeout(()=>rej(Error('Importul durează peste 45 secunde. Verifică spațiul disponibil și consola.')),45000))]);
        const entries=names.flatMap(c=>Object.values(c.callClips||{}).filter(z=>z&&z.lib).flatMap(z=>(z.scripted||[]).map(clip=>({character:c.name,clip}))));
        show(`Import încheiat: ${entries.length} replici fixe în Taifas${result&&result.busy?' (apel activ — încearcă după închidere)':''}.`);
        const player=document.createElement('div');out.appendChild(player);
        for(const e of entries){
          const test=document.createElement('button');test.type='button';test.className='btn sm';test.textContent=`▶ ${e.character}: ${e.clip.text.slice(0,55)}`;player.appendChild(test);
          test.onclick=async()=>{try{const url=await imgUrl(e.clip.k);if(!url)throw Error('Fișierul video nu a fost găsit');player.querySelectorAll('video').forEach(v=>v.remove());const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.style.width='100%';v.src=url;test.after(v);await v.play();}catch(err){show('Redarea a eșuat: '+err.message);}};
        }
      }catch(err){show('Importul a eșuat: '+(err.message||err));}finally{btn.disabled=false;}
    };
  }catch(e){show('Verificarea a eșuat: '+(e.message||e));}
}

function libHintDraw(){
  const h = $('#stLibHint'); if(!h) return;
  const L = chars.flatMap(c => [c, c.duo && c.duo.b].filter(x => x && x.id)).flatMap(c => Object.values(c.libSets || {}).map(r => `${c.name}: ${r.place === 'toate' ? 'toate locurile' : ENV_RO_LIB[r.place] || r.place}, ${r.n}/${CC_LIB_KINDS.length} clipuri`));
  h.textContent = S.callLib === 'off' ? 'Oprit: apelurile folosesc imaginile și clipurile făcute aici.'
    : L.length ? '📚 Seturi din Animas: ' + L.join(' · ') + '. În apelurile cu ele: fără cost Runware.' : 'Niciun set de apel din Animas încă (Animas → 📞 Apel). Se preiau singure când revii în Taifas.';
}
const ENV_RO_LIB = {casa:'acasă', pat:'în pat', bucatarie:'bucătărie', strada:'pe stradă', parc:'în parc', cafenea:'cafenea', masina:'în mașină', birou:'la birou', plaja:'la plajă'};
/* ═════════ 🎬 14.8: apelul cu setul din Animas, fără goluri ═════════
   Înainte: între clipuri se vedea imaginea statică (pauze aleatoare de 4,5–12 s), „vorbește” se oprea între propoziții, iar „ce face”,
   „privește”, „se gândește” rulau rar (măsurat într-un apel simulat de 33 s: 41% din timp imagine statică, 4 căderi pe ea).
   Acum, cu setul din Animas: mereu rulează un clip, ales după starea apelului (vorbește / te ascultă / se gândește / liniște);
   la final, următorul clip potrivit intră lin peste el (vezi ccPlay); la schimbarea stării, trecerea se face imediat. */
const CC_IDLE = ['activ', 'asc', 'priv', 'activ', 'gand'];
const CC_LISTEN_GLANCES = ['priv', 'left', 'right'];
const ccHasClip = (L, k) => !!(L && L.els[k] && L.els[k] !== 1);
function ccLibOn(c){ const L = c && c.cl; return !!(L && ccIsLib(c) && [...CC_LIB_IDLE, ...CC_LIB_LISTEN, ...CC_LIB_THINK].some(k => ccHasClip(L, k))); }
function ccLibWant(c){
  // Hibrid: când personajul rostește textul curent, clipurile cu gură generică se ascund și rămâne gura procedurală, temporizată pe cuvintele reale.
  if(c.state === 'speak') return S.callTalk === 'face' || S.callTalk === 'hybrid' ? [] : CC_LIB_TALK;
  if(ccPresencePhase(c) === 'active-listen'){
    const attentive = ['listen2', 'attentive', 'asc'];
    return attentive.some(k => ccHasClip(c.cl, k)) ? attentive : CC_LIB_LISTEN;
  }
  if(c.state === 'think') return CC_LIB_THINK.concat(CC_LIB_LISTEN);
  const quiet = c.heardAt == null || performance.now() - c.heardAt >= 4200;
  const calm = ['activ', 'calm', 'shift', 'listen2', 'attentive', 'asc', 'hair', 'sip', 'phone', 'stretch'];
  return quiet ? calm.concat(CC_LISTEN_GLANCES) : calm;
}
/* 14.9.15 — Natural Presence: un singur coordonator pentru stările vizuale.
   Nu schimbă motorul audio, Smart Voice Video sau culorile. Respectă blocarea
   clipului scripted din ccPlay, iar la ascultare evită alternanțele nervoase. */
function ccPresencePhase(c){
  if(c.state === 'speak') return 'speak';
  if(c.state === 'think') return 'think';
  if(c.state === 'listen' && (c.turn?.speaking || c.interim)) return 'active-listen';
  return 'calm-listen';
}
function ccLibPick(c, want){
  const L = c.cl; let ks = [...new Set(want)].filter(k => ccHasClip(L, k));
  if(!ks.length && c.state !== 'speak'){
    const fallback = CC_LIB_LISTEN.concat('calm', 'activ', 'shift');
    ks = [...new Set(fallback)].filter(k => ccHasClip(L, k));
  }
  if(!ks.length) return null;
  const cur = L.cur && L.cur !== 1 ? L.cur.dataset.kind : '';
  const now = performance.now(), last = L.last || {}, phase = ccPresencePhase(c);
  const weights = ks.map(k => {
    const age = last[k] == null ? Infinity : now - last[k];
    let w = k === cur ? 0.05 : age < 6500 ? 0.08 : age < 16000 ? 0.35 : 1;
    if(phase === 'calm-listen' && (k === 'asc' || k === 'activ')) w *= 1.5;
    if(phase === 'active-listen' && k === 'asc') w *= 2;
    if(phase === 'think' && k === 'gand') w *= 2;
    if(CC_LISTEN_GLANCES.includes(k)) w *= 0.35;
    return w;
  });
  const total = weights.reduce((a,b) => a+b,0);
  let roll = Math.random()*total;
  for(let i=0;i<ks.length;i++){roll-=weights[i];if(roll<=0)return ks[i];}
  return ks[ks.length-1];
}
function ccLibNext(c){
  if(!c || !c.cl || c.scriptStop) return;
  const k=ccLibPick(c,ccLibWant(c));
  if(k) ccPlay(c,k,true); else if(c.cl.cur) ccOff(c,c.cl.cur);
}
function ccRunLib(c){
  const L=c.cl; if(c.ending || c.scriptStop || !L) return;
  const now=performance.now(), phase=ccPresencePhase(c);
  const cur=L.cur && L.cur !== 1 ? L.cur.dataset.kind : '';
  if(cur === 'bye' || cur === 'scripted') return;
  if(phase !== 'speak' && L.cur && L.cur === L.listenReaction && now < L.listenReactionUntil && !L.cur.ended) return;
  if(L.presencePhase !== phase){
    L.presencePhase=phase; L.presenceAt=now;
    // Reacțiile scurte pot termina înaintea următoarei tranziții.
    if(phase === 'calm-listen' || phase === 'active-listen') L.presenceHoldUntil=now+850;
    else L.presenceHoldUntil=now;
  }
  const want=ccLibWant(c);
  if(phase === 'speak' && !want.length){if(L.cur)ccOff(c,L.cur,true);return;}
  if(cur && want.includes(cur)) return;
  const clipHold = phase === 'active-listen' && CC_LISTEN_GLANCES.includes(cur) ? 0 : L.hold || 0;
  if(cur && phase !== 'speak' && now < Math.max(clipHold, L.presenceHoldUntil || 0)) return;
  const k=ccLibPick(c,want);
  if(k && k !== cur) ccPlay(c,k,true);
}
async function ccEnsure(c){
  if(call !== c || !c.video || S.callClips === 'off' || c.ccOn || c.framePending) return;
  c.ccOn = 1;
  const cc = c.c, k0 = c.pics && c.pics[0]; if(!k0) return;
  cc.callClips = cc.callClips || {};
  const set = cc.callClips[k0] = cc.callClips[k0] || {at:Date.now(), env:ambEnv(c), v:{}}; set.at = Date.now(); set.v = set.v || {};
  const av = Object.entries(cc.avs || {}).find(([, v]) => v === k0);   // e chiar o variantă a avatarului viu: clipul ei e „ce face acum”
  if(av && !set.v.activ){ const ac = avClipOf(cc, av[0]); if(ac) set.v.activ = {...ac, reuse:1}; }
  ccLoad(c);
  if(set.lib){ c.ccWhy = ''; return; }   // 14.7: clipurile din Animas: nimic pe Runware în apel
  const why = ccWhyNot(cc), prof = S.callClips === 'profil' && !av && k0 !== cc.photo;
  const fast = liveOn(), pre = CC_PRE.run[k0] || new Set();   // 14.5
  const todo = CC_KINDS.filter(k => (!set.v[k] || (fast && set.v[k].draft)) && !pre.has(k) && (!c.ccOnly || c.ccOnly.has(k)));   // 14.2: camera nouă / hainele noi: doar clipurile de bază
  c.ccWhy = prof ? '„Mișcare reală” e pusă doar pentru poza de profil (Setări → Apeluri)' : why || '';   // 13.2
  if(!todo.length || prof) return;
  if(why){ setTimeout(() => ccChip(c, '🎬 Fără mișcare reală: ' + why, 9000), 3200); return; }   // 12.5: spus clar, pe ecranul apelului
  // 14.5: lipsesc „vorbește” și „ascultă”: întâi câte o ciornă rapidă (vie în ~1 minut), apoi clipurile clare le înlocuiesc singure
  const quick = fast && S.callPre !== 'off' ? ['vorb', 'asc'].filter(k => todo.includes(k) && !set.v[k]) : [];
  const jobs = [...quick.map(kind => ({kind, draft:true})), ...todo.map(kind => ({kind}))];
  toast(`🎬 Pregătesc mișcarea ei reală pentru locul ăsta: ${todo.length} ${todo.length === 1 ? 'clip' : 'clipuri'}, ~${usd(ccCost(todo) + quick.length * ccQ(true).usd * AV_CLIP_S)}, o singură dată (rămân pentru apelurile următoare). Apelul merge între timp.`, 5500);
  if(fast) await Promise.race([motionOf(cc).catch(e => (jErr(e,'ccEnsure'),null)), sleep(4000)]);
  const real = () => CC_KINDS.filter(k => set.v[k] && !set.v[k].draft).length;
  const prog = () => { c.ccMaking = real() < CC_KINDS.length; ccChip(c, `🎬 Mișcarea ei reală · ${real()}/${CC_KINDS.length}${CC_KINDS.some(k => set.v[k] && set.v[k].draft) ? ' · ciornă pe loc' : ''}`); };
  prog();
  let i = 0, stop = false;
  const work = async () => {
    while(!stop && call === c && i < jobs.length){
      const {kind, draft} = jobs[i++];
      if(!draft && rwCapLeft() < ccPer(kind) * (vidFid() ? 2 : 1)){ if(!stop) toast('Plafonul Runware de azi e atins: restul mișcării, data viitoare.', 4500); stop = true; break; }   // 13.8: cu loc și pentru o refacere
      if(draft && (set.v[kind] || rwCapLeft() < ccQ(true).usd * AV_CLIP_S * 2)) continue;
      try{ const r = await rwClip(cc, k0, ccPrompt(kind, set.env, cc), undefined, draft || CC_LITE.has(kind), kind);
        if(r && draft){ if(!r.bad && (!set.v[kind] || set.v[kind].draft)){ set.v[kind] = {...r, draft:1}; await saveChars(); if(call === c){ ccAdd(c, kind, set.v[kind]); prog(); } } continue; }
        if(r){ const was = set.v[kind]; set.v[kind] = r; if(r.bad && was && was.draft && !was.bad) set.v[kind] = {...was, keep:1}; if(r.bad) c.ccBad = (c.ccBad || 0) + 1; await saveChars(); if(call === c){ if(was && was.draft && !r.bad) ccSwap(c, kind, r); else ccAdd(c, kind, set.v[kind]); prog(); } } }
      catch(e){ if(e.wk){ cc.avClipWk = 1; saveChars(); if(!stop) toast('🎬 ' + e.message + ' Pune cheia Runware direct în telefon (Setări → Poze).', 6500); stop = true; }
        else if(/credit|balance/i.test(e.message)){ if(!stop) toast(e.message, 5000); stop = true; }
        c.ccErr = String(e && e.message || e).slice(0, 160); }   // 13.2
    }
  };
  await Promise.all(Array.from({length:fast ? Math.min(4, jobs.length) : 2}, work)); c.ccMaking = false;   // 14.5: 4 deodată (Runware recomandă 2-4)
  const done = real();
  ccChip(c, done >= CC_KINDS.length ? '🎬 Mișcarea ei reală e gata' + (c.ccBad ? ` (${c.ccBad} ${c.ccBad === 1 ? 'clip n-a' : 'clipuri n-au'} trecut verificarea feței: acolo rămâne fața din telefon)` : '') : '', c.ccBad ? 6000 : 2500);
  ccPrune(cc); saveChars();
}
function ccLoad(c){ const set = ccSet(c); if(!set) return; for(const [k, r] of Object.entries(set.v || {})) ccAdd(c, k, r); }
async function ccAdd(c, kind, r){
  if(call !== c || !r || r.bad) return;   // 13.8 (6): clipul care n-a trecut verificarea nu se folosește
  if(!c.cl) c.cl = {els:{}, cur:null, last:{}, lastAny:performance.now(), gap:0};
  if(c.cl.els[kind]) return;
  const cvd = $('.callv .cvid'); if(!cvd) return;
  c.cl.els[kind] = 1;
  const u = r.k ? await imgUrl(r.k) : r.url; if(!u || call !== c){ delete c.cl.els[kind]; return; }
  const v = document.createElement('video'); v.className = 'cclip'; v.muted = true; v.playsInline = true; v.preload = 'metadata';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.dataset.kind = kind; v.src = u;
  v.addEventListener('error', () => {
    if(c.cl && c.cl.els[kind] === v){
      if(c.cl.cur === v || c.cl.visible === v) ccOff(c, v, true);
      delete c.cl.els[kind];
    }
    v.remove();
  }, {once:true});
  v.addEventListener('ended', () => {   // 12.5: cât vorbește, clipurile „vorbește” se continuă unul pe altul
    if(call === c && c.cl && c.cl.cur === v && kind !== 'bye' && ccLibOn(c)){ ccLibNext(c); return; }   // 14.8: mișcare continuă
    if(call === c && c.state === 'speak' && /^vorb/.test(kind) && S.callTalk !== 'face' && S.callTalk !== 'hybrid' && c.cl.cur === v){ const o = kind === 'vorb' ? 'vorb2' : 'vorb', ov = c.cl.els[o]; if(ccPlay(c, ov && ov !== 1 ? o : kind, true)) return; }
    ccOff(c, v); });
  cvd.insertBefore(v, cvd.querySelector('.cgrain'));
  c.cl.els[kind] = v;
  ccRun(c);
}
function ccPlay(c, kind, force){
  const L = c && c.cl, v = L && L.els[kind]; if(!v || v === 1 || !c.video || document.hidden || call !== c || !c.t0) return false;
  if(c.state === 'speak' && kind !== 'bye' && !/^vorb/.test(kind)) return false;
  if(c.ending && kind !== 'bye') return false;
  if(L.cur && L.cur.dataset && L.cur.dataset.kind === 'scripted') return false; // Nu suprascrie replica cu voce în curs
  if(L.cur && !force) return false;
  if(L.cur === v && !v.ended && !v.paused) return true; // 14.9.4: nu reporni același clip deja activ
  /* 14.8: trecere lină: clipul vechi rămâne vizibil până când cel nou are primul cadru pe ecran; cel nou intră deasupra (ultimul în
     pagină, înainte de granulație), apoi cel vechi se stinge sub el. Înainte, cel vechi se stingea imediat → se vedea imaginea statică. */
  const old = L.cur && L.cur !== v && L.cur.classList.contains('on') ? L.cur : L.visible || null;
  const cvd = v.parentNode;
  if(old){ const gr = cvd && cvd.querySelector('.cgrain'); if(cvd && v.nextSibling !== gr) try{ cvd.insertBefore(v, gr); }catch(e){jErr(e,'ccPlay');} }
  try{ v.currentTime = 0; }catch(e){jErr(e,'ccPlay');}
  v.classList.remove('out', 'fast'); L.cur = v; L.last[kind] = performance.now(); L.lastAny = performance.now();
  if(force && (kind === 'ras' || kind === 'priv')) L.hold = performance.now() + 2600;   // o reacție se vede până la capăt
  const transition = L.transition = (L.transition || 0) + 1;
  const current = () => call === c && c.cl === L && L.cur === v && L.transition === transition;
  const show = () => {
    if(!current() || L.visible === v) return;
    L.visible = v;
    v.classList.add('on');
    if(cvd) cvd.classList.add('clip-active');
    if(old && old !== v) setTimeout(() => { if(L.cur !== old && L.visible !== old) ccOff(c, old, true); }, 300);
  };
  const fail = () => {
    if(!current() || L.visible === v) return;
    L.cur = old && old.classList.contains('on') ? old : null;
    c.ccErr = `clipul „${kind}” n-a afișat un cadru`;
    try{ v.pause(); }catch(e){jErr(e,'fail');}
    if(!L.cur && cvd) cvd.classList.remove('clip-active');
  };
  const ready = () => {
    if(!current()) return;
    if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(show);
    else if(v.readyState >= 2) show();
    else v.addEventListener('loadeddata', show, {once:true});
    setTimeout(() => { if(v.readyState >= 2 && !v.paused && v.currentTime > 0) show(); else fail(); }, 1200);
  };
  let p; try{p=v.play();}catch(e){p=Promise.reject(e);}
  if(p && p.then) p.then(ready).catch(fail);
  else ready();
  return true; // Cerere acceptată; confirmarea redării este asincronă.
}
function ccOff(c, v, fast){
  const L = c && c.cl; if(!L || !v || v === 1) return;
  const wasCurrent = L.cur === v, cvd = v.parentNode;
  if(L.visible === v) L.visible = null;
  v.classList.toggle('fast', !!fast); v.classList.add('out'); v.classList.remove('on'); if(wasCurrent) L.cur = null; L.lastAny = performance.now();
  setTimeout(() => { if(!v.classList.contains('on')) try{ v.pause(); }catch(e){jErr(e,'ccOff');} if(wasCurrent && cvd && (!L.cur || L.cur === 1)) cvd.classList.remove('clip-active'); }, 420);
}
// când ce rulează: cât vorbești tu, dă din cap; cât se gândește, se gândește; în liniște, ce face ea; cât vorbește ea, fața din telefon
function ccRun(c){
  if(c.ccT) return;
  c.ccT = setInterval(() => {
    if(call !== c){ clearInterval(c.ccT); return; }
    const L = c.cl; if(!L || !c.video || !c.t0) return;
    { const v0 = L.cur, t1 = performance.now();   // 13.2: un clip blocat (nu mai avansează) sau care n-a pornit nu ține imaginea înghețată
      if(v0 && v0 !== 1 && v0.dataset.kind !== 'scripted' && v0.classList.contains('on')){
        if(v0 !== L.wv || v0.currentTime !== L.wt){ L.wv = v0; L.wt = v0.currentTime; L.wAt = t1; }
        else if(t1 - L.wAt > (v0.paused && c.state === 'speak' ? 2500 : 1600)){ ccOff(c, v0, true); L.wv = null; L.stalls = (L.stalls || 0) + 1; if(!(v0.paused && c.state === 'speak')) c.ccErr = `clipul „${v0.dataset.kind}” s-a blocat la redare; a revenit fața care vorbește`; return; }
      } else if(v0 && v0 !== 1 && v0.dataset.kind !== 'scripted' && t1 - (L.lastAny || 0) > 4000){ ccOff(c, v0, true); c.ccErr = `clipul „${v0.dataset.kind}” n-a pornit`; return; } }
    if(c.lit && c.lit.tgn){ const L0 = c.lit, C = L0.cur; C.gn = C.gn.map((x, i) => x + (L0.tgn[i] - x) * .12); C.sat += (L0.tsat - C.sat) * .12; C.fl += (L0.tfl - C.fl) * .12; }   /* lumina se apropie de ținta ei și cât rulează un clip */
    const LC = c.lit && c.lit.cur, cvd = L.cv || (L.cv = $('.callv .cvid')); if(LC && cvd){ const warm = Math.max(0, LC.gn[0] - LC.gn[2]); cvd.style.setProperty('--cf', 'none'); } // 14.9.14: keep original Animas clip colors
    if(c.scriptStop) return;
    if(ccLibOn(c)){ ccRunLib(c); return; }   // 14.8: setul din Animas: mereu un clip, schimbat după ce se întâmplă
    const now = performance.now(), since = k => now - (L.last[k] || 0), quiet = now - (L.lastAny || 0), has = k => L.els[k] && L.els[k] !== 1;
    if(c.state === 'speak'){
      if(S.callTalk !== 'face' && S.callTalk !== 'hybrid' && (has('vorb') || has('vorb2'))){ if(!L.cur || !/^vorb|^bye/.test(L.cur.dataset.kind)){ const k = has('vorb') && (L.lastTalk !== 'vorb' || !has('vorb2')) ? 'vorb' : 'vorb2'; L.lastTalk = k; ccPlay(c, k, true); } return; }   // 12.5
      if(L.cur && L.cur.dataset.kind !== 'bye') ccOff(c, L.cur, true); return; }
    if(L.cur && /^vorb/.test(L.cur.dataset.kind)){ ccOff(c, L.cur); return; }   // a terminat de vorbit
    if(L.cur || c.ending) return;
    if(c.state === 'listen' && c.interim && now - (c.heardAt || 0) < 1500){ if(has('asc') && since('asc') > 3800 && quiet > 700) ccPlay(c, 'asc'); return; }
    if(c.state === 'think'){ if(has('gand') && since('gand') > 15000 && quiet > 500) ccPlay(c, 'gand'); return; }
    if(!L.gap) L.gap = 4500 + Math.random() * 7500;
    if(quiet > L.gap){ L.gap = 0; const pool = ['activ', 'activ', 'activ', 'priv', 'asc', 'gand'].filter(k => has(k) && since(k) > 11000); if(pool.length) ccPlay(c, pool[Math.floor(Math.random() * pool.length)]); }
  }, 350);
}
// începutul: telefonul e ridicat și se potrivește; apoi ce face ea
function callIntro(c){
  const cvd = $('.callv .cvid'); if(!cvd || !c.video) return;
  if(fxOn()){ cvd.classList.add('intro'); setTimeout(() => cvd.classList.remove('intro'), 1700); }
  if(c.amb) ambEvent(c, 'rustle'); else setTimeout(() => { if(call === c && c.amb) ambEvent(c, 'rustle'); }, 900);
  setTimeout(() => { if(call === c && c.state !== 'speak') ccPlay(c, 'activ'); }, 1500);
}
const CALL_BYE = {
  ro:['Pa, pa!', 'Hai, pa!', 'Bine, vorbim. Pa!', 'Pa! Vorbim.'],
  en:['Bye!', 'Okay, bye!', 'Talk soon, bye!'],
  es:['¡Hasta luego!'], fr:['À bientôt !'], it:['A presto!'], de:['Bis bald!']
};
/* 13.2: 🔎 Starea apelului — ce se vede și de ce, ca să nu ghicim: imaginea, fața și gura, clipurile, vocea, Runware */
function callDiag(c){
  const cc = c.c, V = c.vf, L = c.cl, out = [], k0 = c.pics && c.pics[0];
  let env = '?'; try{ env = ambEnv(c); }catch(e){jErr(e,'callDiag');}
  out.push(['🖼️ Imaginea', !c.video ? 'apel doar audio' : k0 && cc.callClips && cc.callClips[k0] && cc.callClips[k0].lib ? `imaginea de apel din Animas („${env}”)` : c.framePending ? `se pregătește imaginea de apel pentru „${env}”` : k0 && callFrameOf(cc, env) === k0 ? `imaginea de apel pentru „${env}”` : `poza de profil sau din chat${c.frameLate ? ' (imaginea de apel va fi gata data viitoare)' : ''}`]);
  const clipOn = !!(L && L.cur && L.cur !== 1 && L.cur.classList.contains('on'));
  out.push(['👄 Fața și gura', !c.video ? '—' : c.vfWhy || (!V ? 'nepornită încă' : V.ready ? `găsită (${V.how || 'detector'}) · ${V.spr ? 'gura din cadre reale' : 'gura desenată'} · acum se vede ${clipOn ? 'un clip' : 'fața care vorbește'}` : (V.why || 'caut fața…'))]);
  out.push(['🔄 Sincronizare', S.callTalk === 'hybrid' ? 'hibridă: clipuri Animas pentru reacții/activități; fața Taifas cu gura temporizată pe text în timpul replicilor' : S.callTalk === 'face' ? 'fața din telefon pe text' : 'clipuri preînregistrate pentru vorbire']);
  const set = cc.callClips && k0 ? cc.callClips[k0] : null, kinds = set && set.lib ? CC_LIB_KINDS : CC_KINDS, n = set && set.v ? kinds.filter(k => set.v[k] && !set.v[k].bad).length : 0, nb = set && set.v ? kinds.filter(k => set.v[k] && set.v[k].bad).length : 0;   // 13.8
  let cl = !c.video ? '—' : S.callClips === 'off' ? 'oprite (Setări → Apeluri)' : c.framePending ? 'așteaptă imaginea de apel' : c.ccWhy || `${n}/${kinds.length} gata${set && set.lib ? ' · 📚 din Animas, fără cost' : ''}${c.ccMaking ? ', se fac acum' : ''}`;
  if(clipOn) cl += ` · rulează „${L.cur.dataset.kind}”${L.cur.paused ? ' (pe pauză)' : ''}`;
  if(c.ccErr) cl += ` · ultima problemă: ${c.ccErr}`;
  if(set && set.lib) cl += ` · ${((set.scripted || []).length)} replici cu voce fixă importate`;
  if(c.ccVoiceLast) cl += ` · ultima replică video: ${c.ccVoiceLast}`;
  out.push(['🎬 Clipurile', cl]);
  const w = rvWhy(cc);
  if(c.ccOpening) out.push(['🎤 Inițiativa apelului', c.ccOpening]);
  out.push(['🌐 Limba apelului', callLanguage(c.c)?.[0] || 'limba personajului']);
  if(c.speechVoice) out.push(['🎙️ Voce folosită', c.speechVoice]);
  if(c.audioTimings?.length){const a=c.audioTimings;const avg=(x,y)=>{const v=a.filter(t=>Number.isFinite(t[x])&&Number.isFinite(t[y]));return v.length?Math.round(v.reduce((n,t)=>n+t[y]-t[x],0)/v.length)+' ms':'—';};out.push(['Latență audio · '+a.length+' replici',`pauză detectată ${Math.round(a.reduce((n,t)=>n+t.silence,0)/a.length)} ms · pregătire ${avg('commit','request')} · Claude până la text ${avg('request','token')} · fragment ${avg('token','queued')} · coadă/TTS ${avg('queued','play')} · total după confirmare ${avg('commit','play')}`]);}
  if(c.elStats){const s=c.elStats;out.push(['ElevenLabs · apel',`${s.requests} cereri acceptate · ${s.chars} caractere · ${s.costKnown===s.requests?s.credits+' credite raportate':'credite indisponibile integral'} · ${s.starts?Math.round(s.ms/s.starts)+' ms până la redare (medie)':'fără redare'}`]);}
  out.push(['🎙️ Vocea', (w ? 'a telefonului: ' + w : 'reală · ' + rvLabel(cc) + (RV.cur ? ' · vorbește' : RV.q.length ? ` · ${RV.q.length} în coadă` : '')) + (RV.lastErr ? ` · ultima eroare: ${RV.lastErr}` : '')]);
  const busyMin = S.rwBusyAt ? Math.round((Date.now() - S.rwBusyAt) / 60e3) : null;
  if(S.rwLastErr && Date.now() - S.rwLastErr.at < 864e5) out.push(['⚠️ Ultima eroare Runware', `${S.rwLastErr.why} (${new Date(S.rwLastErr.at).toTimeString().slice(0, 5)}): ${S.rwLastErr.msg}`]);   // 14.0
  out.push(['🆔 Judecătorul feței', fdModeNow() === 'a' ? `ArcFace (încărcat în ${arcMs} ms)` : arcErr ? 'vechi (face-api): ArcFace n-a mers: ' + arcErr : S.arc === 'off' ? 'vechi (face-api), ales din Setări' : 'ArcFace se încarcă']);
  out.push(['⚡ Runware', `${String(S.rwKey || '').trim() ? 'cheia în telefon' : 'fără cheie în telefon'} · azi ${usd(rwDay().usd)}${busyMin != null && busyMin < 15 ? ` · „aglomerat” acum ${busyMin} min` : ''}`]);
  return out;
}
// 14.9.10: isolated, user-gesture media preview. No role scheduler or TTS involved.
function callDiagShow(c){
  const root=$('.callv'); if(!root || call!==c)return;
  let el=root.querySelector('.cdiag');root.classList.remove('more');
  if(el){el.remove();clearInterval(c.dgT);return;}
  el=document.createElement('div');el.className='cdiag';el.addEventListener('click',e=>e.stopPropagation());root.appendChild(el);
  let preview=null, busy=false;
  const close=()=>{if(preview){preview.pause();preview.remove();preview=null;}el.remove();clearInterval(c.dgT);};
  const draw=()=>{
    if(call!==c || !el.isConnected){clearInterval(c.dgT);return;}
    if(busy)return; // never replace the active video element during playback
    const set=ccSet(c), scripted=(set&&set.scripted||[]);
    el.innerHTML=`<h4>🔎 Starea apelului</h4>${callDiag(c).map(([a,b])=>`<p><b>${esc(a)}</b><br>${esc(b)}</p>`).join('')}${scripted.length?'<div class="btns"><button class="btn sm pri" data-script-call>▶ Redă în apel cu voce</button><button class="btn sm" data-script-test>🔍 Încarcă clipul cu voce</button></div><p data-script-status>Verifică fișierul separat de apel; apoi apasă Redă.</p><div data-script-preview></div>':''}<div class="btns"><button class="btn sm" data-dgc>Copiază</button><button class="btn sm pri" data-dgx>Închide</button></div>`;
    const direct=el.querySelector('[data-script-call]');
    if(direct)direct.onclick=async()=>{
      if(call !== c || c.ending || !['idle', 'listen'].includes(c.state) || c.interim){
        toast('Încearcă din nou când apelul este în pauză.', 2500); return;
      }
      const item=scripted[0];
      close();
      callStopListening(c);
      callStopBarge(c);
      c.interrupted = false;
      const rid = c._rid = (c._rid || 0) + 1;
      c.state = 'think';
      c.capOn = false;
      const off = capAppend(c, item.text);
      c.ccVoiceLast='pornire cerută din apel';
      const ok=await ccScriptPlay(c,item,item.text,off);
      if(call === c && c._rid === rid){
        c.state = 'idle'; callListen(true);
        c.ccVoiceLast=ok?'redare completă în apel':'eșec în apel: '+(c.ccErr||'fără confirmare');
        toast(ok?'🎬 Replica originală s-a redat în apel.':'🎬 Replica video nu a pornit. Verifică Starea apelului.',4500); }
    };
    const test=el.querySelector('[data-script-test]');
    if(test)test.onclick=async()=>{
      if(busy)return;
      busy=true;test.disabled=true;
      const status=el.querySelector('[data-script-status]'),slot=el.querySelector('[data-script-preview]');
      status.textContent='Verific stocarea locală…';
      try{
        const item=scripted[0],blob=await DB.get(item.k);
        if(!(blob instanceof Blob)||blob.size<1000)throw Error('Fișier lipsă sau gol în IndexedDB');
        const url=await imgUrl(item.k);if(!url)throw Error('Nu pot obține adresa media');
        const v=document.createElement('video');preview=v;
        v.controls=true;v.playsInline=true;v.preload='auto';v.muted=false;v.src=url;
        v.style.cssText='display:block;width:100%;max-height:42vh;background:#000;border-radius:10px;margin:8px 0;';
        const btn=document.createElement('button');btn.className='btn sm pri';btn.textContent='▶ Redă clipul original cu sunet';
        const info=()=>`${Math.round(blob.size/1024)} KB · ${blob.type||'tip necunoscut'} · ${ccMediaInfo(v)}`;
        const update=msg=>{if(status.isConnected)status.textContent=msg+' · '+info();};
        v.addEventListener('loadedmetadata',()=>update('Metadate încărcate'));
        v.addEventListener('playing',()=>update('Redare pornită'));
        v.addEventListener('timeupdate',()=>{if(v.currentTime>0&&!v.paused)update('Redare în curs');});
        v.addEventListener('ended',()=>update('Redare completă'));
        v.addEventListener('error',()=>update('EROARE media'));
        btn.onclick=()=>{v.muted=false;v.play().then(()=>update('play() acceptat')).catch(e=>update('play() refuzat: '+String(e.message||e)));};
        slot.append(v,btn);
        update('Fișier găsit. Apasă Redă pentru testul cu sunet');
        v.load();
      }catch(e){status.textContent='EȘEC: '+String(e.message||e);c.ccErr='test clip voce: '+String(e.message||e);}
      finally{test.disabled=false;busy=true;}
    };
    el.querySelector('[data-dgx]').onclick=close;
    el.querySelector('[data-dgc]').onclick=()=>{
      const t=`Taifas ${APP_VER} · ${c.c.name} · ${new Date().toLocaleString('ro-RO')}\n`+callDiag(c).map(([a,b])=>`${a}: ${b}`).join('\n')+'\n'+(el.querySelector('[data-script-status]')?.textContent||'');
      (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Diagnostic copiat.',2200)).catch(_je => (jErr(_je,'draw'),toast('Nu pot copia aici.',1800)));
    };
  };
  draw();c.dgT=setInterval(draw,1000);
}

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
  if(c.scriptStop) c.scriptStop();
  c._rid = (c._rid || 0) + 1; try{ ttsCancel(); }catch(e){jErr(e,'callHangup');}
  if(busy && live && live.ch === c.ch) busy.abort();
  if(!c.video){
    clearInterval(c.pollT); clearTimeout(c.fillT); clearTimeout(c.lifeT);
    callState('își ia la revedere…', 'speak');
    toast('Atinge încă o dată ca să închizi imediat.', 1800);
    callAudioFarewell(c, c.speechQueue?.done).catch(e => jErr(e,'callHangup'));
    return;
  }
  const clip = c.video && ccPlay(c, 'bye', true);
  callState('își ia la revedere…', 'speak');
  const set = CALL_BYE[callSpeechLang(c).slice(0, 2)] || CALL_BYE.en, w = set[Math.floor(Math.random() * set.length)];
  c.capOn = false; const off = capAppend(c, w); c.interrupted = false; callSay(c, w, off);
  toast('Atinge încă o dată ca să închizi imediat.', 1800);
  c.hangT = setTimeout(() => { if(call === c){ endCall(); history.back(); } }, clip ? 2700 : 1700);
}
function callSheHangs(c, m){
  m.text = m.text.replace(/\s*\[\s*[îi]nchid\s*\]\s*/gi, ' ').trim(); if(m.alts) m.alts[m.alt || 0] = m.text; saveChat(c.c, c.ch);
  c.ending = true; c.hungBy = 1;
  const clip = c.video && ccPlay(c, 'bye', true);
  callState(`${c.c.name} închide…`, 'speak');
  c.hangT = setTimeout(() => { if(call === c){ endCall(); history.back(); } }, clip ? 2500 : 900);
}
// în video, butoanele rare (Te vede, Întrerup, Adaugă) și reacțiile stau în panoul „Mai mult”
function callLayout(v, on){
  const P = v.querySelector('#clMoreP'), grid = P && P.querySelector('.cmgrid'), rx = P && P.querySelector('.cmrx'), bar = v.querySelector('.cbtns'), rail = v.querySelector('.vreact'), end = v.querySelector('#clEnd'), more = v.querySelector('#clMore');
  if(!P) return;
  for(const id of ['clFlip', 'clSee', 'clBarge', 'clAdd', 'clDiag']){ const b = v.querySelector('#' + id); if(!b) continue; if(on) grid.appendChild(b); else bar.insertBefore(b, more || end); }
  if(rail){ if(on){ for(const b of [...rail.children]) rx.appendChild(b); } else for(const b of [...rx.children]) rail.appendChild(b); }
  if(!on){ v.classList.remove('more'); more?.setAttribute('aria-expanded', 'false'); }
}

function cvCut(cv){ if(!cv) return; cv.classList.add('cut'); clearTimeout(cv._cut); cv._cut = setTimeout(() => cv.classList.remove('cut'), 260); }   // 12.5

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
  const answer = async vid => { try{ window.__acPre = new (window.AudioContext || window.webkitAudioContext)(); window.__acPre.resume().catch(e => jErr(e,'answer')); }catch(e){jErr(e,'answer');} close();   // 9.23: sunetul apelului pornește din atingerea ta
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

