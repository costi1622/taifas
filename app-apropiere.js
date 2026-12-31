/* ═════════ 17.62: 💗 cât țin la tine, pentru tot blocul sau grupul, dintr-un foc ═════════
   Până acum se seta om cu om, în trei locuri diferite: relația din privat (c.rel + c.bond), grupul (gc.me) și blocul (relations["id>user"]).
   Aici e o singură scară cu 7 trepte și o singură fereastră: o atmosferă pentru tot blocul, „toți la fel”, un text scris de tine, propunerea după fișe
   sau câte o atingere pe rând. Nimic nu se scrie până la „Salvează”; atunci intră peste tot deodată. Ce ai fixat cu 🔒 nu e atins de butoanele pentru toți. */
const AP = [
  {e:'🧊', n:'Nu te place', care:10, help:8, ten:40, rel:0, k:'Rivalitate'},
  {e:'👋', n:'Abia vă știți', care:25, help:25, ten:0, rel:0, k:'Vecini'},
  {e:'🙂', n:'Cunoștință', care:38, help:36, ten:0, rel:1, k:'Vecini'},
  {e:'😊', n:'Prieten', care:52, help:52, ten:0, rel:2, k:'Prietenie'},
  {e:'💛', n:'Apropiat', care:66, help:66, ten:0, rel:3, k:'Prietenie'},
  {e:'💗', n:'Foarte apropiat', care:80, help:80, ten:0, rel:4, k:'Prietenie'},
  {e:'💞', n:'De nedespărțit', care:93, help:92, ten:0, rel:5, k:'Prietenie'}];
const AP_MOOD = [['nou', '📦 Abia te-ai mutat', [2, 62, 28, 8, 0, 0, 0]], ['obis', '🏘️ Obișnuit', [6, 22, 36, 24, 9, 3, 0]], ['cald', '🤗 Apropiat', [2, 6, 20, 34, 24, 11, 3]], ['mixt', '🎲 Amestecat', [9, 20, 24, 20, 14, 9, 4]]];
const apLevel = care => AP.reduce((b, x, i) => Math.abs(x.care - care) < Math.abs(AP[b].care - care) ? i : b, 0);
// nivelul relației așa cum e în grupul ăsta (când ai ales „doar aici”, privatul rămâne cum era)
const relIn = (gc, c) => { const m = gc && gc.me && gc.me[c.id]; return m && m.only && AP[m.lv] ? {name:RELS[AP[m.lv].rel][1], how:RELS[AP[m.lv].rel][2]} : relOf(c); };
// fiecare treaptă primește partea ei; cei cu care ai vorbit mai mult ajung mai sus, restul la întâmplare
function apSpread(ids, w, rank = () => 0, rnd = Math.random){
  const n = ids.length, sum = w.reduce((a, x) => a + x, 0), raw = w.map(x => x / sum * n), q = raw.map(Math.floor); let left = n - q.reduce((a, x) => a + x, 0);
  for(const i of raw.map((x, i) => [x - q[i], i]).sort((a, b) => b[0] - a[0]).map(x => x[1])){ if(!left) break; q[i]++; left--; }
  const L = ids.map(id => [id, rank(id), rnd()]).sort((a, b) => a[1] - b[1] || a[2] - b[2]), out = {}; let k = 0;
  q.forEach((m, lv) => { for(let i = 0; i < m; i++) out[L[k++][0]] = lv; }); return out;
}

/* ── ce scrii tu, în cuvinte: întâi pe loc, fără AI ── */
const AP_WORDS = [
  [0, /\b(?:nu ma (?:suport|plac|inghit|poate|agre|iubes)\w*|nu m-?a (?:placut|suportat)|ma uras\w*|ma detest\w*|dusman\w*|cert(?:at|ata|ati|ate)|suparat\w*|rec[ei]|rai cu mine)\b/],
  [6, /\b(?:de nedespartit|cel mai bun prieten|cea mai buna priet\w*|cei mai buni|cele mai bune|ma ador\w*|ma iubes\w*|enorm|ca famili\w*)\b/],
  [5, /\b(?:foarte (?:apropiat\w*|mult|buni|bune|bun|buna)|tin\w* mult)\b/],
  [4, /\b(?:apropiat\w*|tin\w* la mine|incredere)\b/],
  [1, /\b(?:abia (?:ne|m|l|o|ii|le)\w*|nu ne (?:stim|cunoastem)|nu ma (?:stiu|stie|cunosc|cunoaste)|necunoscut\w*|strain\w*)\b/],
  [3, /\b(?:prieten\w*|amic\w*|ma plac\w*|simpatiz\w*)\b/],
  [2, /\b(?:cunostint\w*|cunoscut\w*|vecini|vecin[ae]?|neutr\w*|asa si asa|ok|normal\w*)\b/]];
const apNorm = t => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[„”"]/g, ' ');
const AP_STOP = new Set(['nea', 'tanti', 'doamna', 'domnul', 'dna', 'dl', 'madam', 'fam', 'familia', 'bloc', 'vecin', 'vecina']);
function apParse(text, people){
  const set = {}, dup = [], names = people.map(p => ({id:p.id, w:apNorm(p.name).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !AP_STOP.has(x))})); let rest = null, carry = [], lost = 0;
  for(const raw of apNorm(text).split(/[,;.\n]+|\s(?:iar|dar|insa)\s/)){
    let s = ' ' + raw.replace(/\s+/g, ' ').trim() + ' '; if(!s.trim()) continue; const all = /\b(?:restul|ceilalti|celelalte|toti|toate|toata lumea|tot blocul)\b/.test(s), hit = []; let bare = s;
    for(const part of s.split(/\s(?:si|cu|plus|\+|&)\s/)){
      const toks = part.split(/[^a-z0-9]+/).filter(Boolean), m = names.map(n => ({n, k:n.w.filter(x => toks.includes(x)).length})).filter(x => x.k), top = Math.max(0, ...m.map(x => x.k)), best = m.filter(x => x.k === top);
      if(best.length > 1) dup.push(best.length); for(const b of best){ hit.push(b.n.id); for(const w of b.n.w) bare = bare.replace(new RegExp('\\b' + w + '\\b', 'g'), ' '); }
    }
    const lv = (AP_WORDS.find(([, r]) => r.test(bare)) || [null])[0], who = carry.concat(hit); carry = [];
    if(lv == null){ if(hit.length && !all) carry = who; else lost++; continue; }
    if(all) rest = lv; if(who.length) for(const id of who) set[id] = lv; else if(!all) lost++;
  }
  return {set, rest, dup:dup.length, lost:lost + (carry.length ? 1 : 0)};
}
const apScale = () => AP.map((x, i) => `${i} = ${x.n.toLowerCase()}`).join(', ');
// AI-ul: din textul tău (când nu e limpede) sau din fișele lor
async function apAsk(people, text, signal){
  const u = S.userName.trim() || 'utilizatorul', out = {};
  for(let i = 0; i < people.length; i += 40){
    const lot = people.slice(i, i + 40), meta = {};
    const r = await stream('Stabilești de la ce apropiere pornesc niște personaje fictive față de utilizator, într-un joc de rol cu vecini și prieteni. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Utilizatorul: ${u}. Scara: ${apScale()}.
${text ? `Ce a scris ${u} (are prioritate; „restul” = toți cei nenumiți): «${text.slice(0, 1500)}»\nÎntoarce doar personajele despre care textul spune ceva, direct sau prin „restul”.` : `Alege pentru fiecare după fișă. Dacă fișa spune ce relație are cu ${u}, folosește exact asta. Altfel, după fire: sociabil sau cald = 2 sau 3, retras = 1, morocănos sau certăreț = 0 sau 1. Treptele 5 și 6 doar dacă fișa o spune.`}
Personaje:
${lot.map((p, k) => `${k + 1}. ${p.name}${p.apt ? ' (ap. ' + p.apt + ')' : ''}${text ? '' : ': ' + String(p.c.persona || p.c.tag || '').replace(/\s+/g, ' ').slice(0, 420)}`).join('\n')}
JSON: {"set":{"numărul":treapta}}`}], {max:900, aux:true, tag:'fundal', signal, meta});
    if(meta.stop === 'refusal') throw new Error('AI-ul n-a vrut să răspundă. Alege din butoane.');
    const j = parseJSON(r), s = j && (j.set || j); for(const [k, v] of Object.entries(s || {})){ const p = lot[+k - 1], lv = Math.round(+v); if(p && lv >= 0 && lv < AP.length) out[p.id] = lv; }
  }
  return out;
}

/* ── scrierea, peste tot deodată ── */
// map = {id: treaptă}; o = {priv: și în privat, lock: rămân fixe, gid: grupul de aici, bloc: blocul de aici}
async function apApply(map, o){
  const ids = Object.keys(map).filter(charById), now = Date.now(), C = window.TaifasCommunity; if(!ids.length) return 0;
  const val = (lv, old = {}) => ({care:AP[lv].care, help:AP[lv].help, why:lv === old.lv ? old.why || '' : '', lv, lock:!!o.lock, ...(o.priv ? {} : {only:true}), at:now});
  if(o.priv) for(const id of ids){
    const c = charById(id), x = AP[map[id]], b = c.bond || {};
    c.rel = {...(c.rel || {}), p:relOf(c).lv === x.rel + 1 && c.rel ? c.rel.p : RELS[x.rel][0], day:(c.rel || {}).day || dayKey(now), dp:(c.rel || {}).dp || 0, lock:!!o.lock};
    c.bond = {...b, trust:x.care, warm:x.care, tension:x.ten, help:x.help, why:x.ten ? b.why || '' : '', lock:!!o.lock, at:now};
  }
  const has = g => ids.filter(id => (g.communityRoster || []).includes(id) || (g.members || []).includes(id)), here = g => g.id === o.gid || (o.bloc && g.communityKey && C && C.groupBloc(g) === o.bloc);
  for(const g of [...groups]){
    const L = has(g); if(!L.length || (!o.priv && !here(g))) continue;
    const gc = g === grp && gchat ? gchat : await DB.get('grp:' + g.id); if(!gc) continue;
    gc.me = gc.me || {}; for(const id of L) gc.me[id] = val(map[id], gc.me[id]);
    if(g === grp && gc === gchat) await gSave(g, gc); else await DB.set('grp:' + g.id, gc);
  }
  if(C && C.setUser) C.setUser(Object.fromEntries(ids.map(id => [id, {...AP[map[id]], me:val(map[id])}])), o.priv ? null : o.bloc || (groups.find(g => g.id === o.gid && g.communityKey) ? C.groupBloc(groups.find(g => g.id === o.gid)) : ''));
  if(o.priv) await saveChars();
  return ids.length;
}

/* ── fereastra ── */
// o = {gid} sau {bloc}
async function apSheet(o = {}){
  const C = window.TaifasCommunity, g = o.gid ? groups.find(x => x.id === o.gid) : null, bloc = o.bloc || (g && g.communityKey && C ? C.groupBloc(g) : ''), info = bloc && C ? C.people(bloc) : null;
  const g0 = g || (bloc ? groups.find(x => x.communityKey && C.groupBloc(x) === bloc) : null), gc = !g0 ? null : g0 === grp && gchat ? gchat : await DB.get('grp:' + g0.id);
  const apt = new Map((info ? info.list : []).map(p => [p.id, p])), ids = [...new Set((g ? lgRoster(g).map(c => c.id) : []).concat(info ? info.list.map(p => p.id) : []))];
  const P = ids.map(charById).filter(Boolean).map(c => { const m = gc && gc.me && gc.me[c.id] || (apt.get(c.id) || {}).me || gMeOf(null, c); return {id:c.id, c, name:c.name, apt:(apt.get(c.id) || {}).apt || '', was:apLevel(m.care), lock:!!m.lock}; });
  if(!P.length){ toast('Nu e niciun personaj aici.'); return; }
  P.sort((a, b) => (parseInt(a.apt, 10) || 1e6) - (parseInt(b.apt, 10) || 1e6) || a.name.localeCompare(b.name, 'ro'));
  const D = {}, pick = new Set(), lvOf = p => D[p.id] ?? p.was; let ac = null;
  openSheet(`<h4>💗 Cât țin la tine</h4><div class="pad aps">
    <p class="hint">${esc(g ? g.name : info ? info.name : '')} · ${P.length === 1 ? 'un personaj' : P.length + (P.length > 19 ? ' de' : '') + ' personaje'}. Alegi pentru toți, apoi schimbi pe cine vrei.</p>
    <label>Atmosfera, dintr-o atingere</label><div class="chipset" id="apMood">${AP_MOOD.map(x => `<button type="button" data-m="${x[0]}">${x[1]}</button>`).join('')}</div>
    <label>Sau toți la fel</label><div class="apall" id="apAll">${AP.map((x, i) => `<button type="button" data-l="${i}"><i>${x.e}</i>${x.n}</button>`).join('')}</div>
    <label for="apTxt">Sau scrie pe scurt</label><textarea id="apTxt" rows="2" maxlength="1500" placeholder="Maria și Ioana foarte apropiate, nea Vasile nu mă suportă, restul cunoștințe"></textarea>
    <div class="btns"><button class="btn" id="apDoc">📖 După fișele lor</button><button class="btn" id="apTxtGo">Aplică textul</button></div>
    <div class="aphead"><input id="apQ" type="search" placeholder="Caută un nume" aria-label="Caută un nume"><small id="apSel"></small></div>
    <div class="aplist" id="apList">${P.map(p => `<div class="aprow" data-id="${esc(p.id)}" data-n="${esc(apNorm(p.name))}"><button type="button" class="apwho" aria-pressed="false">${avatarHTML(p.c)}<span><b>${esc(p.name)}</b><small></small></span></button><div class="apseg" role="group" aria-label="${esc(p.name)}">${AP.map((x, i) => `<button type="button" data-v="${i}" aria-label="${x.n}" title="${x.n}">${x.e}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="apfoot"><label class="chk"><input type="checkbox" id="apPriv" checked> Și în conversațiile private</label><label class="chk"><input type="checkbox" id="apLock"> 🔒 Rămân așa, nu se schimbă singuri</label>
      <div class="btns"><button class="btn" id="apUndo" disabled>↩ Renunță</button><button class="btn pri" id="apGo" disabled>Salvează</button></div></div></div>`);
  const root = $('.sheet'), rows = new Map([...root.querySelectorAll('.aprow')].map(r => [r.dataset.id, r]));
  const paint = list => {
    for(const p of list || P){ const r = rows.get(p.id), lv = lvOf(p); r.classList.toggle('ch', D[p.id] != null && D[p.id] !== p.was); r.classList.toggle('sel', pick.has(p.id)); r.querySelector('.apwho').setAttribute('aria-pressed', pick.has(p.id)); r.querySelector('small').textContent = [p.lock ? '🔒' : '', AP[lv].n, p.apt ? 'ap. ' + p.apt : ''].filter(Boolean).join(' · '); r.querySelectorAll('[data-v]').forEach((b, i) => { b.classList.toggle('on', i === lv); b.setAttribute('aria-pressed', i === lv); }); }
    const n = P.filter(p => D[p.id] != null && D[p.id] !== p.was).length, lk = P.filter(p => p.lock).length;
    $('#apGo').disabled = !Object.keys(D).length; $('#apGo').textContent = n ? 'Salvează · ' + n : 'Salvează'; $('#apUndo').disabled = !Object.keys(D).length;
    $('#apSel').textContent = pick.size ? pick.size + ' aleși: butoanele de sus îi schimbă doar pe ei' : 'Atinge un nume ca să alegi doar câțiva' + (lk ? ` · ${lk} cu 🔒 rămân neatinși` : '');
  };
  const targets = () => pick.size ? P.filter(p => pick.has(p.id)) : P.filter(p => !p.lock);
  const put = (m, msg) => { const L = targets().filter(p => m[p.id] != null); if(!L.length){ toast('Nimeni de schimbat.'); return 0; } for(const p of L) D[p.id] = m[p.id]; paint(); if(msg) toast(msg, 3200); return L.length; };
  $('#apMood').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; const x = AP_MOOD.find(y => y[0] === b.dataset.m); put(apSpread(targets().map(p => p.id), x[2], id => (charById(id).rel || {}).p || 0), 'Împărțiți. Mai atinge o dată pentru altă împărțire.'); };
  $('#apAll').onclick = e => { const b = e.target.closest('[data-l]'); if(b) put(Object.fromEntries(P.map(p => [p.id, +b.dataset.l]))); };
  $('#apQ').oninput = e => { const q = apNorm(e.target.value).trim(); for(const r of rows.values()) r.hidden = !!q && !r.dataset.n.includes(q); };
  $('#apList').onclick = e => { const r = e.target.closest('.aprow'); if(!r) return; const p = P.find(x => x.id === r.dataset.id), v = e.target.closest('[data-v]'); if(v) D[p.id] = +v.dataset.v; else if(e.target.closest('.apwho')){ if(pick.has(p.id)) pick.delete(p.id); else pick.add(p.id); } else return; paint([p]); };
  $('#apLock').onchange = () => paint([]); $('#apUndo').onclick = () => { for(const k of Object.keys(D)) delete D[k]; paint(); };
  const ai = async (btn, text) => {
    if(!aiReady()){ toast('Adaugă cheia Claude în Setări.'); return; } const lbl = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Citesc…'; ac = new AbortController();
    try{ const m = await apAsk(targets(), text, ac.signal); if(btn.isConnected){ if(Object.keys(m).length) put(m, 'Gata. Verifică lista, apoi salvează.'); else toast('N-am înțeles pe cine. Scrie numele și cât ține la tine.', 4000); } }
    catch(x){ if(x.name !== 'AbortError'){ jErr(x, 'apAsk'); toast('Nu a reușit: ' + String(x.message || x).slice(0, 160), 4500); } }
    finally{ if(btn.isConnected){ btn.disabled = false; btn.textContent = lbl; } }
  };
  $('#apDoc').onclick = e => ai(e.currentTarget, '');
  $('#apTxtGo').onclick = e => { const t = $('#apTxt').value.trim(), btn = e.currentTarget; if(!t){ $('#apTxt').focus(); return; }
    const r = apParse(t, P); if(r.lost || (!Object.keys(r.set).length && r.rest == null)) return ai(btn, t);   // ceva nu e limpede: întreabă AI-ul
    const m = {}; for(const p of P){ if(r.set[p.id] != null) m[p.id] = r.set[p.id]; else if(r.rest != null) m[p.id] = r.rest; }
    const named = P.filter(p => r.set[p.id] != null); for(const p of named) D[p.id] = r.set[p.id];   // numiți de tine: și cei fixați
    if(!put(m, r.dup ? 'Gata. Unele nume se potrivesc la mai mulți: verifică lista.' : 'Gata. Verifică lista, apoi salvează.')) paint(); };
  $('#apGo').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spin"></span> Salvez…';
    try{ const lock = $('#apLock').checked, n = await apApply({...D}, {priv:$('#apPriv').checked, lock, gid:g ? g.id : '', bloc}); closeSheet(); if(grp && !$('#vGroup').hidden) renderGroup(); toast(`💗 Salvat pentru ${n === 1 ? 'un personaj' : n + (n > 19 ? ' de' : '') + ' personaje'}${lock ? ', fixat 🔒' : ''}.`, 3000); }
    catch(x){ jErr(x, 'apApply'); toast('Nu s-a putut salva: ' + String(x.message || x).slice(0, 160), 5000); if(b.isConnected){ b.disabled = false; b.textContent = 'Salvează'; } } };
  paint(); hydrate(root);
}
