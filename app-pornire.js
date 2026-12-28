/* Taifas 17.38 — prima pornire, pas cu pas: numele, cheia pentru conversații, cheia pentru poze (opțională), primul personaj.
   Fiecare cheie se verifică pe loc, printr-o cerere adevărată, iar refuzul e explicat pe românește, cu ce ai de făcut.
   Același drum apare și după o restaurare pe un telefon nou, fiindcă nicio cheie nu intră în backup. */
const OB = {
  anth:{url:'https://console.anthropic.com/settings/keys', host:'console.anthropic.com'},
  rw:{url:'https://my.runware.ai/keys', host:'runware.ai'}};
let obStep = '', obBusy = false, obPic = '';
const obKeyClean = t => String(t || '').replace(/[\s"'„”“]+/g, '');
const obSteps = () => ['nume', 'chat', 'poze'];
const photosDirect = () => { S.imgProv = 'worker'; S.rw = 'on'; if(!String(S.wkBase || '').trim()) S.imgRoute = 'rw'; };
/* Fără Worker, drumul „mixt” ar trimite o parte din poze la o adresă care nu există. Cu cheia Runware în telefon, merg toate pe Runware. */
function photoRouteFix(){ if(S.imgProv === 'worker' && !String(S.wkBase || '').trim() && rwDirect() && (S.rw !== 'on' || S.imgRoute !== 'rw')){ S.rw = 'on'; S.imgRoute = 'rw'; return true; } return false; }
const photosLack = () => S.imgProv === 'worker' && !String(S.wkBase || '').trim() && !rwDirect();
function obWhy(e, who){
  const m = String(e && e.message || e), anth = who === 'chat', at = anth ? 'console.anthropic.com' : 'runware.ai';
  if(/^401\b|invalid.*api.?key|x-api-key|authentication|unauthori[sz]ed|Cheie greșită|invalidApiKey/i.test(m)) return `Cheia nu e bună. Copiaz-o din nou, întreagă, din ${at}.${anth ? ' Începe cu „sk-ant-”.' : ''}`;
  if(/credit|billing|balance|insufficient|payment/i.test(m)) return `Cheia e bună, dar contul nu are credit. Adaugă câțiva dolari în ${at}, apoi încearcă din nou.`;
  if(/Failed to fetch|NetworkError|network|offline|fără internet|Load failed/i.test(m) || navigator.onLine === false) return 'Nu ajung la server. Verifică internetul și încearcă din nou.';
  if(/^(429|529|5\d\d)\b|overloaded|rate/i.test(m)) return 'Serverul lor e ocupat acum. Mai încearcă într-un minut; cheia rămâne scrisă aici.';
  return 'Nu a mers: ' + m;
}
function obOpen(step, note){ obStep = step || (S.userName.trim() ? 'chat' : 'nume'); show('vWelcome', false); obDraw(note); }
function obBack(){   // Înapoi pe telefon: pasul dinainte, nu ieșirea din pornire
  if($('#vWelcome').hidden || !obStep) return false;
  if(obBusy) return true;
  const i = obSteps().indexOf(obStep); if(obStep === 'gata') return false;
  obStep = i > 0 ? obSteps()[i - 1] : ''; obDraw(); return true;
}
function obDraw(note){
  const box = $('#obBox'), intro = $('#obIntro'); intro.hidden = !!obStep; box.hidden = !obStep; if(!obStep) return;
  const i = obSteps().indexOf(obStep), head = t => `<div class="obTop">${i >= 0 ? `<button type="button" class="ib" id="obPrev" aria-label="Înapoi">‹</button><span class="obDots" role="img" aria-label="Pasul ${i + 1} din 3">${obSteps().map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div><h2 id="obH" tabindex="-1">${t}</h2>`;
  const keyBox = (id, val, ph) => `<div class="obKey"><input id="${id}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ph}" value="${esc(val || '')}" aria-label="Cheia"><button type="button" class="btn sm" id="obPaste">Lipește</button></div><div class="status" id="obRes" role="status"></div>`;
  if(obStep === 'nume') box.innerHTML = head('Cum să-ți spună personajele?') + `
    <input id="obName" placeholder="Prenumele tău" autocomplete="given-name" maxlength="40" value="${esc(S.userName)}" aria-labelledby="obH">
    <button type="button" class="btn pri obBtn" id="obNext">Continuă</button><button type="button" class="obLink" id="obSkip">Sari peste</button>`;
  else if(obStep === 'chat') box.innerHTML = head('Cheia pentru conversații') + `
    ${note ? `<p class="obNote">${esc(note)}</p>` : ''}
    <ol class="obHow"><li>Intră pe <a href="${OB.anth.url}" target="_blank" rel="noopener">${OB.anth.host}</a> și fă-ți cont.</li><li>Adaugă puțin credit, de exemplu 5 $.</li><li>Fă o cheie nouă (Create Key), copiaz-o și lipește-o aici.</li></ol>
    ${keyBox('obKeyIn', S.key, 'sk-ant-…')}
    <button type="button" class="btn pri obBtn" id="obNext">Verifică și continuă</button>
    <p class="hint">Cheia rămâne doar în telefon. Ce scrii ajunge la Anthropic, care face răspunsurile, și plătești direct la ei, după cât vorbești.</p>
    <button type="button" class="obLink" id="obVault">Am cheile într-un Worker</button>`;
  else if(obStep === 'poze') box.innerHTML = head('Vrei și poze de la personaje?') + `
    <ol class="obHow"><li>Intră pe <a href="${OB.rw.url}" target="_blank" rel="noopener">${OB.rw.host}</a> și fă-ți cont.</li><li>Adaugă credit și fă o cheie API.</li><li>Copiaz-o și lipește-o aici.</li></ol>
    ${keyBox('obKeyIn', S.rwKey, 'cheia Runware')}
    <button type="button" class="btn pri obBtn" id="obNext">Verifică și pornește pozele</button>
    <button type="button" class="btn obBtn" id="obSkip">Mai târziu</button>
    <p class="hint">Verificarea face o poză mică, de probă: sub un cent. Aceeași cheie pornește și clipurile, și vocea reală. O poți adăuga oricând din Setări.</p>`;
  else{
    const ph = S.imgProv === 'worker' && !photosLack(), nm = S.userName.trim();
    box.innerHTML = head(nm ? `Gata, ${esc(nm)}!` : 'Gata!') + (obPic ? `<img class="obPic" src="${obPic}" alt="Poza de probă">` : '') + `
    <ul class="obList"><li><i>✅</i><span><b>Conversațiile merg</b>, cu ${esc(mdlName(S.model || DEF.model))}</span></li>
      <li><i>${ph ? '✅' : '➖'}</i><span>${ph ? `<b>Pozele merg</b>${S.rwCap && S.rwCap !== 'none' ? `, cel mult $${String(S.rwCap).replace('.', ',')} pe zi` : ''}` : '<b>Pozele sunt oprite</b>; le pornești din Setări → Poze'}</span></li></ul>
    ${chars.length ? '<button type="button" class="btn pri obBtn" id="obGo">Intră în Taifas</button>' : '<button type="button" class="btn pri obBtn" id="obMake">Fă primul personaj</button><button type="button" class="btn obBtn" id="obGo">Intră în Taifas</button>'}`;
  }
  const on = (id, f) => { const b = $('#' + id); if(b) b.onclick = f; };
  on('obPrev', () => obBack());
  on('obPaste', async () => { try{ const t = obKeyClean(await navigator.clipboard.readText()); if(!t) return toast('Nu e nimic copiat.'); $('#obKeyIn').value = t; $('#obNext').focus(); }catch(e){ jErr(e, 'obPaste'); $('#obKeyIn').focus(); toast('Ține apăsat în căsuță și alege „Lipește”.', 3500); } });
  on('obVault', () => { obStep = ''; openSettings(); openSetPanel('ai', false); const m = $('#stMoreAi'); if(m) m.open = true; const v = $('#stVaultDet'); if(v){ v.open = true; v.scrollIntoView({block:'center'}); } });
  on('obGo', obEnd); on('obMake', () => { obEnd(); openEditor(); });
  on('obSkip', () => { obStep = obStep === 'nume' ? 'chat' : 'gata'; obDraw(); });
  on('obNext', obStep === 'nume' ? async () => { S.userName = $('#obName').value.trim(); await saveSettings(); obStep = 'chat'; obDraw(); } : () => obCheck(obStep));
  const inp = $('#obName') || $('#obKeyIn'); if(inp) inp.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); $('#obNext').click(); } };
  $('.ob').scrollTop = 0; $('#obH').focus({preventScroll:true});
}
async function obCheck(step){
  if(obBusy) return; const v = obKeyClean($('#obKeyIn').value), r = $('#obRes'), b = $('#obNext'), say = (t, c) => { if(r.isConnected){ r.className = 'status ' + (c || ''); r.innerHTML = t; } };
  if(!v) return say('Lipește întâi cheia.', 'err');
  if(step === 'chat' && !/^sk-ant-/.test(v)) return say('Asta nu pare o cheie Anthropic: ele încep cu „sk-ant-”.', 'err');
  if(step === 'poze' && /^sk-ant-/.test(v)) return say('Asta e cheia Anthropic. Aici e nevoie de cea Runware.', 'err');
  const old = {...S}, t0 = b.textContent; obBusy = true; b.disabled = true; say('<span class="spin"></span> ' + (step === 'chat' ? 'Verific cheia…' : 'Fac poza de probă…'));
  try{
    if(step === 'chat'){ S.key = v; S.vault = 'off'; await stream('Răspunzi foarte scurt.', [{role:'user', text:'Spune doar: Merge!'}], {max:20}); }
    else{ S.rwKey = v; photosDirect(); const pic = await rwRun('a cup of coffee on a wooden table by a window, morning light, real smartphone photo', [], 512, 512, null); if(obPic) URL.revokeObjectURL(obPic); obPic = URL.createObjectURL(pic); }
    await saveSettings(); obStep = step === 'chat' ? (S.imgProv === 'worker' && !photosLack() ? 'gata' : 'poze') : 'gata'; obBusy = false; if(!$('#vWelcome').hidden) obDraw();
  }catch(e){ for(const k of ['key', 'vault', 'rwKey', 'imgProv', 'rw', 'imgRoute']) S[k] = old[k]; jErr(e, 'obCheck'); say(esc(obWhy(e, step)), 'err'); }
  finally{ obBusy = false; if(b.isConnected){ b.disabled = false; b.textContent = t0; } }
}
function obEnd(){ obStep = ''; if(obPic){ URL.revokeObjectURL(obPic); obPic = ''; } for(const [id, k] of Object.entries(FIELDS)) $('#' + id).value = S[k] ?? ''; syncSegs(); goHome(); }
/* Pozele pornite din setări: dacă lipsește cheia, spune ce trebuie, nu lăsa un comutator pornit care nu face nimic. */
function drawImgNeed(){ const el = $('#stImgNeed'); if(!el) return; el.hidden = !photosLack(); if(!el.hidden && !el.firstChild){ el.innerHTML = 'Ca să meargă, pozele au nevoie de o cheie Runware. <button type="button" class="btn sm pri" id="stImgKey">Pune cheia</button>'; $('#stImgKey').onclick = () => obOpen('poze'); } }
