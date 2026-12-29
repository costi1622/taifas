/* Taifas 17.47 — creditul terminat (Anthropic / Runware).
   Înainte: fiecare sarcină din fundal încerca singură, primea „credit balance is too low” și se pierdea (37 într-o seară), iar tu nu vedeai nimic clar.
   Acum: prima eroare de credit oprește fundalul, pune un singur mesaj pe Acasă, iar sarcinile rămân la rând. Pornesc la „Am reîncărcat” sau singure, la prima cerere care merge. */
const CREDIT = {a:{nume:'Anthropic', ce:'Conversațiile și verificările sunt oprite', url:'https://console.anthropic.com/settings/billing'}, r:{nume:'Runware', ce:'Pozele, clipurile și vocea sunt oprite', url:'https://my.runware.ai/'}};
const CREDIT_PROBE = 30 * 60e3;   // după atât, fundalul are voie o încercare
const isCredit = e => geCredit(e) || /insufficient[^.]{0,40}(?:balance|credit|fund)|\b402\b/i.test(String(e?.message || e));
const creditOut = who => !!(S.creditOut && S.creditOut[who]);
const creditBad = who => creditOut(who) && Date.now() - S.creditOut[who].at < CREDIT_PROBE;
const bgReady = () => aiReady() && !creditBad('a');   // pentru tot ce face aplicația singură
function creditHit(who, e){
  if(!isCredit(e)) return false;
  const first = !creditOut(who); S.creditOut = {...(S.creditOut || {}), [who]:{at:Date.now(), from:first ? Date.now() : S.creditOut[who].from}}; saveSettings();
  if(first){ toast(`Creditul ${CREDIT[who].nume} s-a terminat. ${CREDIT[who].ce} până îl reîncarci.`, 7000); creditDraw(); }
  return true;
}
function creditBack(who){
  if(!creditOut(who)) return; const o = {...S.creditOut}; delete o[who]; S.creditOut = Object.keys(o).length ? o : null; saveSettings(); creditDraw();
  if(who === 'a' && laterQ.length){ clearTimeout(laterT); laterT = setTimeout(laterFlush, 1500); }
}
const creditDraw = () => { if(!$('#vHome').hidden) renderHome(); };
function creditBar(){
  return ['a', 'r'].filter(creditOut).map(w => { const n = w === 'a' ? laterQ.length : 0;
    return `<div class="bkslim cred"><span>💳</span><span class="bkt"><b>Creditul ${CREDIT[w].nume} s-a terminat</b><small>${CREDIT[w].ce}${n ? ` · ${n === 1 ? 'o sarcină așteaptă' : n + ' sarcini așteaptă'}` : ''}</small></span><a class="btn sm pri" href="${CREDIT[w].url}" target="_blank" rel="noopener">Reîncarcă</a><button class="btn sm" data-credit="${w}">Am reîncărcat</button></div>`; }).join('');
}
async function creditTap(who, btn){
  if(btn){ btn.disabled = true; btn.textContent = 'Verific…'; }
  try{
    if(who === 'a') await stream('Răspunzi foarte scurt.', [{role:'user', text:'Spune doar: da'}], {max:20, aux:true, tag:'fundal'});
    else await rwPing();
    creditBack(who); toast('✓ Merge din nou.', 2500);
  }catch(e){ if(!isCredit(e)) jErr(e, 'creditTap'); toast(isCredit(e) ? `Creditul ${CREDIT[who].nume} încă nu apare. După plată poate dura câteva minute.` : 'Nu s-a putut verifica: ' + e.message, 5000); creditDraw(); }
  finally{ if(btn){ btn.disabled = false; btn.textContent = 'Am reîncărcat'; } }
}
// cea mai mică cerere plătită la Runware (o imagine de 512×512, fracțiuni de cent)
const rwPing = () => rwRun1('a plain grey background', [], 512, 512, null);
