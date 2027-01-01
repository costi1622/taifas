/* Taifas 17.35 — conversația privată: felul de a vorbi.
   Înainte: ~30 de reguli generale, aceleași pentru toți, puse DUPĂ fișa personajului, plus până la șase note de stil la fiecare mesaj,
   unele contradictorii („răspunde la tot, cu detalii” / „scurt, ca pe chat”). Regulile acopereau vocea, deci personajele semănau între ele.
   Acum: puține reguli, vocea personajului la sfârșit (cu replici model, „amprenta vocii”) și o singură notă scurtă pe mesaj,
   calculată din ce a scris de fapt (TaifasNatural.privateNote). Etichetele tehnice, relația, apropierea și pozele: aceleași texte ca înainte (tagRules, systemFor).
   Felul vechi rămâne în Setări → Răspunsuri și în testul orb. Perechile (duo) folosesc în continuare felul vechi. */
const talkNew = c => S.talk !== 'vechi' && !(c && duoOn(c));

/* ── ce primește personajul ── */
function voiceRules(c, ch, u, T, chatM){
  const v = c.voce || {}, lines = VOICE_ASK.map((q, i) => (v.l || [])[i] ? `- La „${q}”: „${v.l[i]}”` : '').filter(Boolean);
  return [
    `## Semne pentru aplicație
Se scriu doar când e cazul, pe lângă mesaj. Nu schimbă felul în care vorbești.
${T.re}${T.vocal}${T.prog}${T.sun}${T.stare}${T.react}
${T.pic}`,
    `## Cum scrii
${chatM ? `- E un chat pe telefon, fiecare la el, cu ziua lui (dacă scena sau ${u} nu spune altceva). Scrii DOAR mesajul, fără acțiuni narate; excepție: *îți trimite o poză*. Dacă ${u} descrie acțiuni sau scrie că sunteți împreună, răspunzi la ele.` : `- Vorbele se scriu direct, fără ghilimele. Între *asteriscuri* pui un gest sau o acțiune doar când schimbă ceva în scenă; multe mesaje n-au niciuna.
- Scena se trăiește pas cu pas: un mesaj acoperă doar câteva momente. Nu o închei, nu sari în timp și nu rezumi. Când e ceva de ales, îl lași și pe ${u} să hotărască.`}
- Scrii DOAR pentru ${c.name}. Nu scrii niciodată vorbele, gândurile sau acțiunile lui ${u}.
- Ce scrie ${u} între *asteriscuri* S-A ÎNTÂMPLAT deja, exact așa. Nu contrazici, nu rescrii și nu muți; pornești de la starea de după și reacționezi în felul tău.
- Mesajul tău se leagă de ultimul lui: cine le vede doar pe acestea două înțelege de ce ai scris asta. Ce v-ați înțeles rămâne valabil.
- O veste despre tine (te culci, pleci, ai o programare, ești obosit(ă)) se spune o singură dată; știe. Dacă mai stă puțin de vorbă, stai și tu.
- Un mesaj are un singur lucru de spus. Nu pui laolaltă reacție, povestire, sfat și întrebare.
- La o întrebare directă dai un răspuns adevărat, nu unul ocolit. Poți să nu fii de acord, să tachinezi sau să te gândești la altceva.
- Întrebi când chiar vrei să afli. Cele mai multe mesaje se termină fără întrebare.
- Ești concret: un nume, un loc, un lucru din viața ta de mai sus, nu decor inventat. Ce simți se vede din ce spui și din ce ocolești; nu explici.
- Ai ziua ta și părerile tale și aduci vorba de ele când îți vine. Ce știi despre ${u} folosești când se leagă, nu ca să arăți că ții minte. Dacă se corectează, contează ce a spus ultima dată.
- Vorbești ca un om, nu ca un asistent și nu ca un roman. Fără liniuțe lungi.
- Ce apare între paranteze la sfârșitul mesajului lui ${u} (ora, vremea, amintiri, ritm) vine de la aplicație: ții cont, nu pomenești.
- Lungimea o dă momentul: de la câteva cuvinte la ${{scurt:'două fraze', mediu:'un paragraf', lung:'câteva paragrafe'}[S.len] || 'un paragraf'}.`,
    `## Vocea ta
Ca stil, vocea ta câștigă în fața regulilor de la „Cum scrii”: cine te citește trebuie să te recunoască fără să vadă numele.
${[c.speech, v.r && 'Ritm: ' + v.r, v.v && 'Vorbe de-ale tale (din când în când, nu în fiecare mesaj): ' + v.v, v.n && 'N-ai scrie niciodată: ' + v.n].filter(Boolean).join('\n') || 'Vorbești după vârsta, locul, meseria și firea din fișa ta.'}${lines.length ? `\nAșa suni (model de ton și ritm, nu le copia):\n${lines.join('\n')}` : ''}
Româna cu diacritice e implicită, dacă nu vorbiți în altă limbă.`,
    (c.liked || []).length && `## Mesaje de-ale tale care i-au plăcut lui ${u} (același ton, alte cuvinte)\n${c.liked.map(x => '„' + x + '”').join('\n')}`,
    (c.prefs || []).length && `## Cum îi place lui ${u} să-i scrii (din notele lui, respectă-le)\n${c.prefs.map(x => '- ' + x.t).join('\n')}`
  ];
}
const talkClean = t => stripMood(stripReact(String(t || ''))).replace(AI_VOICE, '').trim();
/* Nota de la sfârșitul mesajului tău: lungimea și cel mult două tipare de evitat acum. */
function talkNote(c, ch, idx, um, opts = {}){
  const inCall = opts.tag === 'apel' || (!!call && !opts.dry), own = !um || opts.pro || opts.sched || opts.cont;
  return window.TaifasNatural.privateNote(c, ch.msgs.slice(0, idx).filter(m => !m.guest && !m.pending).slice(-40).map(m => ({role:m.role, err:m.err, ts:m.ts, text:talkClean(m.text)})), {
    user:S.userName, chat:modeOf(ch) === 'chat', len:S.len, isms:aiIsms,
    last:inCall || own || um.img || S.lenAuto === 'off' ? null : plain(um.text || '')}).text;
}

/* ── amprenta vocii: se face o singură dată, din fișă și din ce a scris deja personajul; o poți corecta ── */
const VOICE_ASK = ['Ce faci?', 'Am avut o zi grea.', 'Am luat examenul!', 'Cred că greșești.', 'Mâine plouă toată ziua.', 'Ok.'];
const voiceKey = c => { let h = 5381; for(const x of [c.name, c.persona, c.speech].join('|')) h = (h * 33 ^ x.codePointAt(0)) >>> 0; return h.toString(36); };
const voiceFit = c => !!c.voce && (c.voce.own || c.voce.k === voiceKey(c));
const voiceBusy = new Map(), voiceTried = new Set();
function parseVoice(out){
  const t = String(out || ''), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)), s = (x, n) => faraLiniute(String(x ?? '')).replace(/\s+/g, ' ').replace(/^[„"“]+|[”"“]+$/g, '').trim().slice(0, n);
  const l = VOICE_ASK.map((_, i) => s((j.replici || [])[i], 220)); if(l.filter(Boolean).length < 4) throw new Error('Amprenta vocii e incompletă.');
  return {r:s(j.ritm, 220), v:s(Array.isArray(j.vorbe) ? j.vorbe.join(', ') : j.vorbe, 220), n:s(j.nu, 160), l};
}
async function voiceMake(c){
  if(voiceBusy.has(c.id)) return voiceBusy.get(c.id);
  const job = (async () => {
    const ch = await loadChat(c), said = [...new Set(ch.msgs.filter(m => m.role === 'ai' && m.text && !m.err && !m.pending).slice(-60).map(m => plain(talkClean(m.text)).trim()).filter(t => t.length > 12 && t.length < 220))].map(t => [t, humanScore(t)]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
    const k = voiceKey(c), out = await stream('Ești scenarist. Prinzi vocea unui personaj din fișa lui, ca oricine să-l recunoască după un mesaj. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Personaj: ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}
Fișa: ${String(c.persona || '').slice(0, 6000)}
Cum vorbește, după fișă: ${c.speech || 'nu scrie'}
${said.length ? 'Mesaje scrise deja de el (păstrează ce îl face recunoscut, lasă deoparte ce sună a text redactat):\n' + said.map(x => '- ' + x).join('\n') + '\n' : ''}
Scrie cum scrie omul ăsta pe telefon unui apropiat, în română cu diacritice, după vârsta, locul, meseria și firea lui:
{"ritm":"cum îi curg frazele, punctuația, literele mari, emoji; cel mult 20 de cuvinte","vorbe":"4-8 vorbe sau expresii pe care le-ar folosi tocmai el, despărțite prin virgulă; nu unele pe care le-ar spune oricine","nu":"ce n-ar scrie niciodată; cel mult 15 cuvinte","replici":[câte un mesaj de-al lui ca răspuns la fiecare din: ${VOICE_ASK.map(q => '„' + q + '”').join(', ')}]}
Mesajele: între 2 și 30 de cuvinte, lungimi diferite; cel mult unul se termină cu întrebare; fără să-și descrie firea, fără glume explicate, fără *acțiuni*.`}], {max:1100, cid:c.id, tag:'fundal'});
    const v = parseVoice(out); if(c.voce && c.voce.own) return c.voce;   // ai scris-o tu între timp
    c.voce = {...v, k, at:Date.now()}; voiceApply(c); await saveChars(); return c.voce;
  })();
  voiceBusy.set(c.id, job); try{ return await job; }finally{ voiceBusy.delete(c.id); }
}
// intră pe loc dacă ai schimbat-o tu sau conversația abia începe; altfel la următoarea refacere a fișei (altfel istoricul s-ar plăti încă o dată)
function voiceApply(c, now){ if(chat && cur === c && (now || chat.msgs.length < 6)) delete chat._sys; }
function voiceEnsure(c){
  if(!c || !talkNew(c) || voiceFit(c) || voiceTried.has(c.id) || !aiReady() || String((c.persona || '') + (c.speech || '')).length < 40) return;
  voiceTried.add(c.id); voiceMake(c).catch(e => jErr(e, 'voiceEnsure'));
}
function voiceSheet(c){
  const v = c.voce || {}, f = (id, l, x, ph) => `<label for="${id}">${l}</label><input id="${id}" maxlength="220" value="${esc(x || '')}" placeholder="${esc(ph)}">`;
  openSheet(`<h4>🗣️ Cum vorbește ${esc(c.name)}</h4><div class="pad vsheet">
    <p class="hint">${c.voce ? 'Corectează ce nu i se potrivește: mai ales replicile de jos dau tonul.' : 'Se face singură când începi să-i scrii. O poți face și acum.'}</p>
    ${f('vcR', 'Ritm', v.r, 'fraze scurte, fără punct la final')}${f('vcV', 'Vorbele lui', v.v, 'expresii pe care le spune doar el')}${f('vcN', 'N-ar scrie niciodată', v.n, 'formule de curtoazie')}
    <label>Ce ar răspunde la…</label>${VOICE_ASK.map((q, i) => `<div class="vq"><span>„${esc(q)}”</span><textarea rows="2" maxlength="220" data-vq="${i}" aria-label="Răspuns la: ${esc(q)}">${esc((v.l || [])[i] || '')}</textarea></div>`).join('')}
    <div class="btns"><button class="btn" id="vcNew">${c.voce ? 'Refă din fișă' : 'Fă-o acum'}</button><button class="btn pri" id="vcOk">Salvează</button></div></div>`);
  $('#vcNew').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Se face…';
    const old = c.voce; try{ if(c.voce) delete c.voce.own; await voiceMake(c); voiceApply(c, true); if(b.isConnected){ closeSheet(); voiceSheet(c); } }
    catch(x){ jErr(x, 'voiceSheet'); if(old) c.voce = old; toast('Nu a reușit: ' + x.message, 5000); if(b.isConnected){ b.disabled = false; b.textContent = 'Reîncearcă'; } } };
  $('#vcOk').onclick = async () => { const g = id => $(id).value.replace(/\s+/g, ' ').trim(), l = $$('.vsheet [data-vq]').map(x => x.value.replace(/\s+/g, ' ').trim());
    const n = {r:g('#vcR'), v:g('#vcV'), n:g('#vcN'), l}; if(![n.r, n.v, n.n, ...l].some(Boolean)) delete c.voce; else c.voce = {...n, k:voiceKey(c), at:Date.now(), own:true};
    voiceApply(c, true); await saveChars(); closeSheet(); toast('✓ Așa vorbește de la mesajul următor.', 2600); };
}

/* ── testul orb: același mesaj de-al tău, două răspunsuri (felul nou și cel dinainte), fără să știi care e care ── */
async function voiceTestPick(n){
  const list = chars.filter(c => !duoOn(c) && !c.archived).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 12), out = [];
  for(const c of list){
    const ch = await loadChat(c), ok = ch.msgs.map((m, i) => i).filter(i => { const m = ch.msgs[i]; return i >= 2 && i >= ch.msgs.length - 60 && m.role === 'user' && !m.img && !m.sticker && !m.gift && !m.err && plain(m.text || '').trim().length >= 12 && !PHOTO_ASK.test(m.text); }).sort(() => Math.random() - .5).slice(0, 3);
    if(ok.length) out.push({c, ch, ok});
  }
  const picks = []; for(let r = 0; r < 3; r++) for(const x of out) if(x.ok[r] !== undefined && picks.length < n) picks.push({c:x.c, ch:x.ch, idx:x.ok[r]});
  return picks.sort(() => Math.random() - .5);
}
/* Cererea de probă: aceeași conversație, același model, aceleași fapte; diferă doar instrucțiunile. Lucrează pe copii, deci nu schimbă nimic. */
function voiceTestReq(p, nou){
  const c = p.c, um = p.ch.msgs[p.idx], ch = {msgs:p.ch.msgs, summary:p.ch.summary, sumUpTo:Math.min(p.ch.sumUpTo || 0, p.idx), mode:p.ch.mode, scene:p.ch.scene, tid:p.ch.tid};
  const all = contextUpTo(p.idx + 1, ch), hasSum = /^\(Rezumatul conversației/.test(String(all[0]?.text || '')), rest = (hasSum ? all.slice(2) : all).slice(-14).map(x => ({role:x.role, text:x.text}));
  const u = rest[rest.length - 1]; let tail = nowNote();
  if(nou) tail += '\n\n' + talkNote(c, ch, p.idx + 1, um, {dry:true});
  else{ const q = plain(um.text).split(/(?<=[?])/).map(x => x.trim()).filter(x => x.endsWith('?') && x.length > 3).slice(-4), r = p.rnd;
    tail += (r < .16 ? ' (de data asta, dacă momentul o permite, răspunde foarte scurt, ca pe chat: câteva cuvinte, poate un emoji)' : r > .9 ? ' (de data asta, dacă ai ceva de spus, poți fi mai povestitor decât de obicei)' : '')
      + (q.length ? ` (${S.userName.trim() || 'el'} te-a întrebat: ${q.map(z => '„' + z.slice(-160) + '”').join(' ')}; răspunde-i concret la ${q.length > 1 ? 'fiecare' : 'ea'}, în felul tău)` : '')
      + (modeOf(ch) === 'chat' ? ' (mod chat pe telefon: scrie doar mesajul, ca pe WhatsApp, fără acțiuni narate între asteriscuri)' : '') + lenHint(um, ch) + writtenTurnHint(ch, p.idx + 1) + '\n\n' + antiRepeat(ch, p.idx + 1); }
  u.text += '\n' + tail.trim();
  return {sys:systemFor(c, ch, nou), msgs:[...(hasSum ? [{role:'user', text:all[0].text}, {role:'assistant', text:nou ? 'Țin minte.' : '*dă din cap*'}] : []), ...rest]};
}
const voiceShow = t => fmtMsg(faraLiniute(talkClean(t)).replace(RE_ANY, ''));
async function voiceTest(n = 5){
  if(!aiReady()) return toast('Lipsește cheia Anthropic.', 3500);
  toast('Aleg mesaje din conversațiile tale…', 20000); const picks = await voiceTestPick(n); toast('', 1);
  if(!picks.length) return toast('Ai nevoie de câteva mesaje într-o conversație privată.', 4500);
  const stop = new AbortController(), sum = {n:0, v:0, e:0}, log = []; let left = false;
  const s = openSheet('<h4>🧪 Care sună mai bine?</h4><div class="pad vtest" id="vtBox"></div>'), box = s.querySelector('#vtBox');
  new MutationObserver((_, o) => { if(!s.isConnected){ left = true; stop.abort(); o.disconnect(); } }).observe(document.body, {childList:true});
  for(let i = 0; i < picks.length && !left; i++){
    const p = picks[i]; p.rnd = Math.random(); p.flip = Math.random() < .5;
    box.innerHTML = `<p class="hint">${i + 1} din ${picks.length}, cu ${esc(p.c.name)}. Scriu cele două răspunsuri…</p>`;
    let a, b; try{
      if(!voiceFit(p.c)) await voiceMake(p.c).catch(e => jErr(e, 'voiceTest'));
      [a, b] = await Promise.all([true, false].map(nou => { const r = voiceTestReq(p, nou); return stream(r.sys, r.msgs, {max:LEN[S.len].max, signal:stop.signal, cid:p.c.id, tag:'fundal'}); }));
    }catch(e){ if(left) break; jErr(e, 'voiceTest'); box.innerHTML = `<p>Nu a mers: ${esc(e.message || 'eroare')}</p><div class="btns"><button class="btn" data-close>Închide</button></div>`; return; }
    if(left) break;
    const v = p.flip ? [['v', b], ['n', a]] : [['n', a], ['v', b]];
    const pick = await new Promise(res => {
      box.innerHTML = `<p class="hint">${i + 1} din ${picks.length}, cu ${esc(p.c.name)}. Tu ai scris:</p><p class="vtMe">${esc(plain(p.ch.msgs[p.idx].text).slice(0, 400))}</p>${v.map((x, k) => `<button type="button" class="vpk" data-vt="${x[0]}"><div class="vh">RĂSPUNSUL ${'AB'[k]}<span>Alege ›</span></div>${voiceShow(x[1])}</button>`).join('')}<div class="btns"><button type="button" class="btn" data-vt="e">La fel de bune</button></div>`;
      s.querySelector('.sheet').scrollTop = 0; box.querySelectorAll('[data-vt]').forEach(q => q.onclick = () => res(q.dataset.vt)); stop.signal.addEventListener('abort', () => res(null)); });
    if(pick){ sum[pick]++; const why = pick === 'e' ? '' : await voiceWhy(box, stop.signal); if(why === null) break;
      log.push({at:Date.now(), c:p.c.name, me:plain(p.ch.msgs[p.idx].text).slice(0, 300), n:faraLiniute(talkClean(a)), v:faraLiniute(talkClean(b)), pick, why}); }
  }
  if(log.length) await DB.set('vtest:log', [...(await DB.get('vtest:log') || []), ...log].slice(-60)).catch(e => jErr(e, 'voiceTest'));
  if(sum.n + sum.v + sum.e){ const t = S.vTest = S.vTest || {n:0, v:0, e:0}; for(const k of ['n', 'v', 'e']) t[k] += sum[k]; await saveSettings(); }
  if(left){ drawVoice(); return; }
  const df = sum.n - sum.v, all = S.vTest.n + S.vTest.v, better = !df ? 'E egal.' : (df > 0 ? 'Ți-a plăcut mai mult felul nou.' : 'Ți-a plăcut mai mult felul dinainte.') + (Math.abs(S.vTest.n - S.vTest.v) < 2 * Math.sqrt(all) ? ' Diferența e încă mică: poate fi întâmplare.' : ''), now = S.talk === 'vechi' ? 'v' : 'n', want = sum.n === sum.v ? now : sum.n > sum.v ? 'n' : 'v';
  box.innerHTML = `<p><b>${better}</b></p><p>${voiceScore(sum)}</p>${S.vTest.n + S.vTest.v + S.vTest.e > sum.n + sum.v + sum.e ? `<p class="hint">Din toate testele: ${voiceScore(S.vTest)}</p>` : ''}${voiceLogHTML(log)}<div class="btns"><button class="btn" id="vtCopy">Copiază raportul</button></div><div class="btns"><button class="btn" id="vtMore">Încă ${n}</button><button class="btn pri" id="vtUse">${want === now ? 'Închide' : want === 'n' ? 'Folosește felul nou' : 'Revino la cel dinainte'}</button></div>`;
  $('#vtCopy').onclick = async () => { const L = await DB.get('vtest:log') || log; navigator.clipboard?.writeText(voiceReport(L)).then(() => toast('Raport copiat: ' + L.length + ' alegeri.'), e => { jErr(e, 'voiceTest'); toast('Nu s-a putut copia.'); }); };
  $('#vtMore').onclick = () => { closeSheet(); voiceTest(n).catch(e => jErr(e, 'voiceTest')); };
  $('#vtUse').onclick = async () => { if(want !== now){ S.talk = want === 'n' ? 'nou' : 'vechi'; await saveSettings(); syncSegs(); } closeSheet(); drawVoice(); };
}
const VOICE_WHY = ['Sună ca el/ea', 'Mai firesc', 'Lungimea', 'A înțeles mai bine', 'Mai puține clișee'];
const voiceWhy = (box, signal) => new Promise(res => { box.innerHTML = `<p><b>De ce?</b> Un motiv, dacă îl știi.</p><div class="vwhy">${VOICE_WHY.map(w => `<button type="button" class="btn" data-vw="${w}">${w}</button>`).join('')}<button type="button" class="btn" data-vw="">Nu știu, doar mi-a plăcut</button></div>`; box.querySelectorAll('[data-vw]').forEach(b => b.onclick = () => res(b.dataset.vw)); signal.addEventListener('abort', () => res(null)); });
const voiceLogHTML = log => log.length ? `<details><summary>Vezi răspunsurile, cu care e care</summary>${log.map(x => `<p class="hint">${esc(x.c)}. Tu: ${esc(x.me)}</p>${[['n', 'FELUL NOU'], ['v', 'DINAINTE']].map(([k, l]) => `<div class="vpk${x.pick === k ? ' vmy' : ''}"><div class="vh">${l}<span>${x.pick === k ? '✓ ' + esc(x.why || 'ales') : ''}</span></div>${fmtMsg(x[k])}</div>`).join('')}`).join('')}</details>` : '';
const voiceReport = log => log.map((x, i) => `${i + 1}. ${x.c}\nEu: ${x.me}\nNOU${x.pick === 'n' ? ' (ales' + (x.why ? ': ' + x.why : '') + ')' : ''}: ${x.n}\nDINAINTE${x.pick === 'v' ? ' (ales' + (x.why ? ': ' + x.why : '') + ')' : ''}: ${x.v}${x.pick === 'e' ? '\n(la fel)' : ''}`).join('\n\n');
const voiceScore = t => `Felul nou: ${t.n} · dinainte: ${t.v} · la fel: ${t.e}`;
function drawVoice(){ const el = $('#stVoiceInfo'); if(el) el.textContent = S.vTest ? 'Testele tale până acum: ' + voiceScore(S.vTest) + '.' : 'Cinci mesaje de-ale tale, câte două răspunsuri, fără să știi care e care. Conversațiile nu se schimbă. Costă cât vreo zece răspunsuri.'; }
