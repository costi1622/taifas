// Taifas — navigarea, ecranul Acasă și grupurile (parte din aplicație; se încarcă după app-fidelitate.js)
/* ───────── navigare ───────── */
const VIEWS = ['vHome', 'vChat', 'vEdit', 'vSet', 'vWelcome', 'vProf', 'vGroup', 'livingWorlds'];   // 17.8: Fabrica e un ecran Taifas
const liv = g => !!(g && (g.communityKey || g.factoryKey || g.evId));   // 17.64: și evenimentele din bloc
   // 17.8: grupuri „vii” (Viața la Bloc, echipa unei fabrici)
let flyNext = false, vtT = 0;
// 9.15: lucruri de făcut după ce ecranul nou s-a așezat (după glisare), ca să nu încarce animația
let viewTok = 0; const settleQ = [];
function afterShow(fn){ settleQ.push(fn); }
function viewSettled(tok){ if(tok !== viewTok) return; const q = settleQ.splice(0); q.forEach(fn => { try{ fn(); }catch(e){ console.warn(e); } }); }
function show(id, push = true, dir){
  const was = VIEWS.find(v => !$('#' + v).hidden);
  VIEWS.forEach(v => $('#' + v).hidden = v !== id);
  const el = $('#' + id);
  // 8.9: ecranul vechi rămâne vizibil cât timp alunecă (are deja `hidden`, deci logica îl vede închis)
  $$('.view').forEach(v => v.classList.remove('vin-f', 'vin-b', 'vin-z', 'vout-f', 'vout-b', 'vout-z', 'vprep-f', 'vprep-b', 'vprep-z', 'vhold')); clearTimeout(vtT);
  const tok = ++viewTok;
  if(was && was !== id && fxOn()){
    const d = flyNext ? 'z' : (dir || (push ? 'f' : (id === 'vHome' ? 'b' : 'f'))) === 'f' ? 'f' : 'b';
    const old = $('#' + was);
    // 9.15: ecranul nou se așază și se desenează întâi în afara vederii (cât construiește chatul, lista…), iar glisarea pornește
    //       abia după aceea: animația nu mai pierde cadre cu construirea ecranului
    el.classList.add('vprep-' + d); old.classList.add('vhold');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if(tok !== viewTok) return;
      el.classList.remove('vprep-' + d); old.classList.remove('vhold');
      el.classList.add('vin-' + d); old.classList.add('vout-' + d);
      vtT = setTimeout(() => { el.classList.remove('vin-' + d); old.classList.remove('vout-' + d); viewSettled(tok); }, 200);   // 17.33: 0,18 s
    }));
  } else setTimeout(() => viewSettled(tok), 0);
  flyNext = false;
  if(push && id !== 'vHome' && !(history.state && history.state.v === id)) history.pushState({v:id}, '');
}
let edLeaveOK = false;   // 9.25: ieșirea din editor cu poze nesalvate a fost confirmată
function back(){
  if(!$('#vSet').hidden && setPanel && !setPanelPushed){ closeSetPanel(); return; }
  if(!$('#vEdit').hidden && edDirty() && !edLeaveOK){ confirmSheet('Ai poze generate și nesalvate. Ieși fără să salvezi personajul?', 'Ieși', () => { if(ed && ed.cr && ed.cr.ac) ed.cr.ac.abort(); edLeaveOK = true; preKitDrop(); back(); }); return; }   // 9.25
  if(history.state && history.state.v) history.back(); else goHome();
}
window.addEventListener('popstate', () => {
  if(call){ endCall(); return; }   // 8.5: Înapoi închide apelul
  if(stv){ closeStories(); history.pushState(history.state, ''); return; }   // 8.8: Înapoi închide story-ul
  if(albumEl && !$('.viewer,.scrim')){ if(!albumEl.closePreview?.()) closeAlbum(); history.pushState(history.state, ''); return; }
  if(phoneEl && !$('.viewer')){ closePhone(); history.pushState(history.state, ''); return; }
  // intrarea-gardă de la pornire: Înapoi închide ce e deschis; abia pe Acasă, fără nimic deschis, iese din aplicație
  if(history.state && history.state.root){
    if(!$('.scrim,.viewer') && obBack()){ history.pushState(null, ''); return; }
    if($('.scrim,.viewer,.wrapv,.rscrim') || setPanel || $('#vHome').hidden){ closeSheet(); closeReactPicker(); if(setPanel) closeSetPanel(true); if($('#vHome').hidden) goHome(); history.pushState(null, ''); }
    else if(APK){ history.pushState(null, ''); APK.minimizeaza(); }   // 17.23: în APK, aplicația trece în fundal (ca WhatsApp)
    else history.back();
    return;
  }
  if(!$('.scrim,.viewer') && obBack()){ history.pushState(history.state, ''); return; }   // 17.38
  if($('.rscrim')){ closeReactPicker(); history.pushState(history.state, ''); return; }
  if($('.scrim,.viewer,.wrapv')){ closeSheet(); history.pushState(history.state, ''); return; }
  if(!$('#vSet').hidden && setPanel && !setPanelPushed){ closeSetPanel(); history.pushState({v:'vSet'}, ''); return; }
  // 9.25: ieși din editor cu poze generate și nesalvate: întâi întreabă
  if(!$('#vEdit').hidden && edDirty() && !edLeaveOK){ history.pushState(history.state, ''); confirmSheet('Ai poze generate și nesalvate. Ieși fără să salvezi personajul?', 'Ieși', () => { if(ed && ed.cr && ed.cr.ac) ed.cr.ac.abort(); edLeaveOK = true; preKitDrop(); history.back(); }); return; }
  edLeaveOK = false;
  const v = history.state && history.state.v;
  if(!$('#vSet').hidden && setPanel){ closeSetPanel(); return; }
  if(v === 'vProf' && profId && charById(profId)){ charProfile(profId, false); return; }
  if(v === 'vChat' && cur && charById(cur.id)) openChat(cur.id, false, undefined, 'b');
  else if(v === 'vGroup' && grp && groups.includes(grp)) openGroup(grp.id, false);   // 9.44
  else if(v === 'livingWorlds' && window.TaifasFabrica) window.TaifasFabrica.open(null, false);   // 17.8
  else goHome();
});
function goHome(){
  // 8.9: la întoarcere, avatarul din antet zboară înapoi în listă
  const av = !$('#vChat').hidden && cur ? $('#chAv') : null, cid = cur && cur.id;
  const from = av && av.getBoundingClientRect(), url = av && av.tagName === 'IMG' ? (av.currentSrc || av.src) : '';
  cur = null; chat = null; show('vHome', false); renderHome();
  if(!from || !url || !from.width || !fxOn()) return;
  requestAnimationFrame(() => {
    const t = [...$$('#vHome [data-open="' + cid + '"] img')].find(i => { if(i.closest('[hidden]')) return false; const r = i.getBoundingClientRect(); return r.width && r.width <= 140 && r.bottom > 60 && r.top < innerHeight - 90; });
    if(!t) return;
    const r0 = t.getBoundingClientRect(), vr = $('#vHome').getBoundingClientRect(), rad = getComputedStyle(t).borderRadius || '50%';
    const to = {left:r0.left - vr.left, top:r0.top - vr.top, width:r0.width, height:r0.height};   // poziția de după alunecare
    const f = document.createElement('img'); f.className = 'flyav'; f.src = url; document.body.appendChild(f); t.style.visibility = 'hidden';
    const a = f.animate([{left:from.left + 'px', top:from.top + 'px', width:from.width + 'px', height:from.height + 'px', borderRadius:'50%'},
      {left:to.left + 'px', top:to.top + 'px', width:to.width + 'px', height:to.height + 'px', borderRadius:rad}], {duration:360, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards'});
    const end = () => { t.style.visibility = ''; f.remove(); }; a.onfinish = end; setTimeout(end, 700);
  });
}

/* ───────── ACASĂ ───────── */
// 8.9: cardul mare „continuă” + „ce fac acum”
function homeHeroHTML(c){
  if(!c) return '';
  return `<button class="resumeCard" data-open="${esc(c.id)}">
    <span class="resumeAvatar">${avatarHTML(c)}</span>
    <span class="resumeCopy"><small>Reia conversația</small><b>${esc(c.name)}</b><span>${esc(c.last)}</span></span>
    <span class="resumeArrow" aria-hidden="true">›</span>
  </button>`;
}
let homeTab = 'chats';
function showHomeTab(tab){
  homeTab = tab;
  renderHome();
  $('#homeScroll').scrollTop = 0;
}
/* ═════════ 17.26 LUMI: Blocul, Fabrica și grupurile, într-un singur loc ═════════ */
function worldNews(){
  const out = [], inv = window.TaifasCommunity?.news?.() || 0;
  if(inv) out.push({k:'wn:bloc', a:'data-blocinv', t:'Viața la Bloc', d:inv === 1 ? 'O invitație îți așteaptă răspunsul' : inv + ' invitații îți așteaptă răspunsul'});
  for(const e of window.TaifasEv?.news() || []) out.push({k:'wn:ev:' + e.id, a:`data-evopen="${esc(e.id)}"`, t:e.t, d:e.d});   // 17.64
  for(const f of window.TaifasFabrica?.news?.() || []) if(f.decision) out.push({k:'wn:' + f.id, a:`data-fxhome="${esc(f.id)}"`, t:f.name, d:'Te așteaptă o decizie la fabrică'});
  return out;
}
function worldsDot(){
  const b = $('#nav [data-tab="worlds"]'); if(!b) return; const on = homeTab !== 'worlds' && worldNews().length > 0; let d = b.querySelector('.ndot');
  if(on && !d){ d = document.createElement('i'); d.className = 'ndot'; b.appendChild(d); b.setAttribute('aria-label', 'Lumi, ai noutăți'); } else if(!on && d){ d.remove(); b.removeAttribute('aria-label'); }
}
function renderWorlds(){
  const byTime = gs => [...gs].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).map(groupRowHTML).join('');
  const bl = window.TaifasCommunity?.worlds?.() || [], used = bl.filter(b => b.n);
  $('#hwBloc').innerHTML = (used.length ? used.map(b => `<button class="wcard" data-bloc="${esc(b.id)}"><span class="wfac" aria-hidden="true">${Array.from({length:12}, (_, i) => `<i${b.lit[i] ? ' class="on"' : ''}></i>`).join('')}</span>
      <span><b>${esc(b.name)}</b>${b.inv.length ? `<small class="wnews">${b.inv.length === 1 ? esc(b.inv[0]) + ' te-a invitat' : b.inv.length + ' invitații noi'}</small>` : ''}<small>${b.active ? `${b.home} acasă din ${b.n}` : b.n === 1 ? 'Un locatar' : b.n + ' locatari'}</small>${b.ev ? `<small>${esc(b.ev)}</small>` : ''}</span></button>`).join('')
    : '<button class="wempty" data-bloc><b>Blocul e gol</b>Adaugă primii vecini din personajele tale sau dintr-un fișier.</button>') + (window.TaifasEv?.homeHTML() || '') + byTime(groups.filter(g => g.communityKey));
  $('#hwBloc').querySelectorAll('[data-ev]').forEach(b => b.onclick = () => TaifasEv.open(b.dataset.ev));
  const fx = window.TaifasFabrica?.homeCards?.() || '';
  $('#hwFab').innerHTML = (fx ? `<div class="fx-homes">${fx}</div>` : '<button class="wempty" data-fxnew><b>Nicio fabrică încă</b>Fă o fabrică și angajează-ți personajele.</button>') + byTime(groups.filter(g => g.factoryKey));
  $('#btnWorlds').hidden = !fx;
  const own = groups.filter(g => !liv(g));
  $('#hwGrp').innerHTML = own.length ? byTime(own) : '<button class="wempty" data-gnew><b>Niciun grup încă</b>Vorbește cu mai multe personaje deodată.</button>';
  hydrate($('#homeWorlds'));
}
function renderHome(){
  $$('#nav [data-tab]').forEach(b => {
    const active = b.dataset.tab === homeTab;
    b.classList.toggle('on', active);
    if(active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#feedBack').hidden = homeTab !== 'feed';
  $('#homeTitle').textContent = homeTab === 'feed' ? 'Noutăți' : homeTab === 'chars' ? 'Personaje' : homeTab === 'worlds' ? 'Lumi' : 'Taifas';
  $('#homeChars').hidden = homeTab !== 'chars';
  $('#homeChats').hidden = homeTab !== 'chats';
  $('#homeFeed').hidden = homeTab !== 'feed';
  $('#homeWorlds').hidden = homeTab !== 'worlds';
  if(homeTab === 'worlds') renderWorlds();
  worldsDot();
  if(homeTab === 'feed') renderFeed();
  feedDot();
  const sorted = [...chars].sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.lastAt || b.created || 0) - (a.lastAt || a.created || 0));
  $('#searchWrap').hidden = homeTab !== 'chars' || !chars.length;
  if($('#searchWrap').hidden && homeTab === 'chars') $('#search').value = '';
  const q = $('#search').value.trim().toLowerCase();
  const shown = q ? sorted.filter(c => (c.name + ' ' + (c.tag || '')).toLowerCase().includes(q)) : sorted;
  const top = q || !chars.length ? '' : `<h2 class="homeSectionTitle">Personajele tale <span>${chars.length}</span></h2>`;
  const bk = q ? '' : creditBar() + bkBar();   // 17.34; 17.47: creditul
  // 9.15: doar cardurile schimbate se refac (înainte, la fiecare întoarcere pe Acasă se refăcea tot, cu pozele decodate din nou)
  patchKeyed($('#homeChars'), [['lot', !q && window.TaifasLot ? TaifasLot.bar('chars') : ''], ['top', top], ['empty', !chars.length ? `<button class="card empty" data-new><b>Niciun personaj încă</b>Apasă ＋ jos ca să creezi primul personaj, din poză sau din imaginație.</button>` : ''],
    ...shown.map(c => ['card:' + c.id, `<button class="card galleryCharacter" data-profile="${esc(c.id)}">
      <span class="galleryPortrait">${duoOn(c) ? duoHalves(c) : c.photo ? `<img data-k="${esc(c.photo)}" data-t="m" alt="">` : `<span class="galleryInitial" style="background:${colorFor(c)}">${esc(c.name[0] || '?')}</span>`}
      ${c.fav ? '<span class="galleryFavorite" aria-label="Favorit">★</span>' : ''}</span>
      <span class="galleryName"><b>${esc(c.name)}</b>${c.tag ? `<small>${esc(c.tag)}</small>` : ''}</span>
    </button>`]), ['new', chars.length && !q ? `<button class="card new" data-new><span>＋</span><em>Personaj nou</em></button>` : ''], ['duonew', chars.length && !q ? `<button class="card new duonew" data-duonew><span>👯</span><em>Duo nou</em></button>` : '']].filter(b => b[1]), homeStore.chars);
  const withChat = chars.filter(c => c.last).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  const pinned = withChat.filter(c => c.pinned), rest = withChat.filter(c => !c.pinned);
  const crow = c => {
    const online = c.lastAt && Date.now() - c.lastAt < 10 * 60e3, n = threadsOf(c).length;
    const prev = esc(c.last).replace(/^Tu: /, '<b style="font-weight:600;color:var(--tx3)">Tu:</b> ');
    return `<div class="crow" data-c="${c.id}">
      <div class="cact"><button data-pin>${c.pinned ? '📍' : '📌'}<span>${c.pinned ? 'Scoate' : 'Fixează'}</span></button><button data-clr>🧹<span>Golește</span></button></div>
      <button class="cfront${c.unread ? ' unr' : ''}" data-open="${c.id}">
        <span class="cav">${avatarHTML(c)}${online ? '<i class="on"></i>' : ''}</span>
        <span class="cmid"><span class="ctop"><b>${c.pinned ? '📌 ' : ''}${esc(c.name)}</b><time class="${c.unread ? 'new' : ''}">${when(c.lastAt)}</time></span>
        <span class="cbot"><small>${prev}</small>${n > 1 ? `<span class="thr">🧵 ${n}</span>` : ''}${c.unread ? `<span class="badge">${c.unread > 9 ? '9+' : c.unread}</span>` : ''}</span>${(() => { const lf = lifeNow(c), ck = clockHTML(c, 'nclk'); if(charBdayToday(c)) return `<span class="clife">${ck}🎂 Își serbează ziua azi</span>`; return lf && lf.w ? `<span class="clife">${ck}${LIFE_E[lf.b]} ${esc(lf.w)}</span>` : ck ? `<span class="clife">${clockHTML(c, 'nclk solo')}</span>` : ''; })()}</span>
      </button></div>`;
  };
  // 17.26: grupurile stau printre conversații, după ultimul mesaj; Blocul, Fabrica și lista grupurilor sunt în Lumi
  const grecent = groups.filter(g => g.last && g.lastAt).map(g => ({at:g.lastAt, row:['grp:' + g.id, groupRowHTML(g)]}));
  const recent = [...rest.map(c => ({at:c.lastAt || 0, row:['row:' + c.id, crow(c)]})), ...grecent].sort((a, b) => b.at - a.at).map(x => x.row);
  const wn = worldNews().map(n => [n.k, `<button class="wcard" ${n.a}><span><b>${esc(n.t)}</b><small class="wnews">${esc(n.d)}</small></span><span class="resumeArrow" aria-hidden="true">›</span></button>`]);
  const resume = withChat[0];
  patchKeyed($('#homeChats'), [['bk', bk], ['lot', window.TaifasLot ? TaifasLot.bar('chats') : ''], ['resume', homeHeroHTML(resume)],
    ...(wn.length ? [['wn', '<h2 class="homeSectionTitle">Te așteaptă</h2>'], ...wn] : []),
    ...(withChat.length || recent.length
    ? [...(pinned.length ? [['lp', '<div class="clabel">Fixate</div>'], ...pinned.map(c => ['row:' + c.id, crow(c)]), ...(recent.length ? [['lr', '<div class="clabel">Recente</div>']] : [])] : [['lr', '<h2 class="homeSectionTitle">Conversații recente</h2>']]), ...recent,
      ['hint', '<div class="hint" style="text-align:center;margin:14px 0">Glisează spre stânga pe o conversație ca s-o fixezi sau s-o golești.</div>']]
    : [['none', '<div class="homeEmpty"><h2>Începe o conversație</h2><p>Alege din catalog sau creează un personaj.</p><button class="btn pri" data-home-tab="chars">Vezi personajele</button></div>']]), ['stories', storyRowHTML()]].filter(b => b[1]), homeStore.chats);
  $$('[data-bk]').forEach(b => b.onclick = e => { e.stopPropagation(); bkBarTap(b.dataset.bk); });
  $$('[data-credit]').forEach(b => b.onclick = e => { e.stopPropagation(); creditTap(b.dataset.credit, b); });
  hydrate($('#vHome')); bindStoryRow($('#vHome'));
}
function when(ts){
  if(!ts) return '';
  const d = new Date(ts), n = new Date();
  if(d.toDateString() === n.toDateString()) return fmtD({hour:'2-digit', minute:'2-digit'}, d);
  return fmtD({day:'numeric', month:'short'}, d);
}

/* ───────── 9.44 / 9.45: 👥 GRUPURI ─────────
   O conversație cu 2-10 personaje deodată. 9.45: (1) ritm real: „X scrie…” cât ar dura, uneori două scriu deodată, mesaje în
   rafală (2-3 bule); (2) nu răspunde toată lumea: unele doar reacționează (❤️ 😂 👍 pe mesajul tău sau al alteia), altele tac;
   „văzut de …” sub mesajul tău; (3) răspuns la un mesaj anume, citat (și tu poți răspunde la un mesaj din grup); (4) dinamica
   grupului (roluri, cine cu cine, tensiuni, glume interne) ținută la zi și folosită de „regizor” și de fiecare personaj;
   (5) selfie de la una din ele, pe fața ei; (6) poză cu mai multe deodată (fețele tuturor ca repere); (7) grupul trăiește și fără
   tine: cât lipsești își scriu între ele, iar când revii ai mesajele noi și un rezumat; (8) bârfa în privat: una din ele îți scrie
   separat, în chatul ei; (9) ce se vorbește în grup intră în memoria fiecăreia (rezumatul grupului + fapte noi despre tine);
   (12) „💬 Răspunde-i în privat” pe un mesaj din grup. Datele: DB `groups` și `grp:<id>` ({msgs, dyn, recap, …}). */
let groups = [], grp = null, gchat = null, gbusy = null, gReply = null, gSpect = null;
// 9.48 (15): personalitatea grupului
const G_TONES = {
  normal:{e:'💬', n:'Firesc', dir:'natural everyday group chat', sys:'', life:'6-10', pace:1, max:3},
  calm:{e:'🌿', n:'Liniștit', dir:'calm and gentle: usually only ONE character replies, short and warm; more emoji reactions or just reading', sys:'Grupul e liniștit: mesaje calme, puține și blânde, fără agitație.', life:'4-6', pace:1.35, max:2},
  haos:{e:'🌪️', n:'Haotic', dir:'chaotic: 2-3 characters reply, they interrupt and tease each other, inside jokes, double-texting, many emoji reactions', sys:'Grupul e haotic: vă întrerupeți, glume interne, mesaje scurte și dese, emoji, entuziasm, uneori majuscule.', life:'9-12', pace:.6, max:3},
  romantic:{e:'💞', n:'Romantic', dir:'romantic: warm, affectionate and flirty toward the user; compliments, tender teasing, sweet hints; a little playful jealousy between characters for the user\'s attention; 1-3 replies, never crude', sys:'Grupul e romantic: tandrețe, flirt jucăuș și complimente pentru el, aluzii dulci, fiecare în stilul ei; puțină gelozie jucăușă între ele pentru atenția lui, fără răutate. Romantic, nu vulgar: în grup nimic explicit.', life:'6-9', pace:1.1, max:3},   // 9.67
  drama:{e:'🎭', n:'Dramatic', dir:'romantic-dramatic: big emotional reactions, strong opinions, small conflicts and reconciliations, gossip', sys:'Grupul e romantic-dramatic: emoții mari, opinii tari, mici tensiuni și împăcări, bârfă, ofuri.', life:'7-10', pace:1, max:3},
  munca:{e:'💼', n:'De muncă', dir:'work group: to the point, organized, polite, task-oriented, light humor; nothing intimate', sys:'E un grup de muncă: la obiect, organizat, politicos, cu umor discret; fără nimic intim.', life:'4-7', pace:.9, max:2}
};
const gTone = g => G_TONES[g && g.tone] || G_TONES.normal;
// 9.48 (5): relațiile dintre personaje în grup (gc.rel: {"id1|id2": {t, s:-2..2, at}})
const gRelOf = (gc, a, b) => gc && gc.rel ? gc.rel[pairKey(a.id, b.id)] || null : null;
const G_RELC = {'2':'#3ecf8e', '1':'#9be27a', '0':'#9aa0ad', '-1':'#f5a623', '-2':'#ff5c6c'};
const G_RELN = {'-2':'Ceartă', '-1':'Reci', '0':'Neutre', '1':'Apropiate', '2':'Foarte apropiate'};
/* 9.59: față de tine, în grupul ăsta: cât ține la tine (care) și cât e gata să te ajute (help), 0-100; gc.me[cid] = {care, help, why, lock, at}.
   Pornește de la relația din chatul privat (bondOf); AI-ul le mișcă puțin câte puțin, iar ce fixezi tu (lock) nu mai atinge. */
const gClamp = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
function gMeOf(gc, c){
  const m = gc && gc.me && gc.me[c.id]; if(m) return m;
  const b = bondOf(c), care = gClamp((b.warm + b.trust) / 2);
  return {care, help:b.help != null ? gClamp(b.help) : gClamp(care - (b.tension || 0) / 2), auto:true};   // 9.74: „cât te ajută” setat în privat
}
const gCareHint = v => v >= 80 ? 'Ține enorm la tine; ești printre cei mai importanți oameni pentru ea.' : v >= 60 ? 'Ține mult la tine; îi pasă sincer ce faci.' : v >= 40 ? 'Ține la tine ca la un prieten bun.' : v >= 20 ? 'Te place, dar cu rezervă.' : 'Nu prea îi pasă de tine; e rece și distantă.';
const gHelpHint = v => v >= 80 ? 'Face orice ca să te ajute; e primul om pe care te poți baza.' : v >= 60 ? 'Te ajută repede și concret, chiar dacă nu ceri.' : v >= 40 ? 'Te ajută când îi ceri, cu sfaturi și puțin timp.' : v >= 20 ? 'Ajută doar dacă o rogi direct și nu o costă mult.' : 'Nu-și bate capul să te ajute; mai degrabă evită.';
const gMeCol = v => v >= 80 ? '#ff4f9a' : v >= 60 ? '#3ecf8e' : v >= 40 ? '#9be27a' : v >= 20 ? '#f5a623' : '#ff5c6c';
const gCareWord = v => v >= 80 ? 'ții enorm la el; e printre cei mai importanți oameni pentru tine' : v >= 60 ? 'ții mult la el; îți pasă sincer ce face și cum se simte' : v >= 40 ? 'ții la el ca la un prieten bun' : v >= 20 ? 'îl placi moderat, cu rezervă; nu ești foarte atașată' : 'nu prea îți pasă de el; ești rece și distantă cu el';
const gHelpWord = v => v >= 80 ? 'faci orice ca să-l ajuți: ești primul om pe care se poate baza, sari cu ajutor concret chiar dacă te costă' : v >= 60 ? 'îl ajuți repede și concret când are nevoie (timp, idei, o mână de ajutor), chiar dacă nu te roagă' : v >= 40 ? 'îl ajuți când îți cere, cu sfaturi și puțin timp' : v >= 20 ? 'ajuți doar dacă te roagă direct și nu te costă mult; mai degrabă dai un sfat scurt' : 'nu-ți bați capul să-l ajuți; mai degrabă eviți sau schimbi subiectul';
const GROUP_MAX_MEMBERS = 10;
const saveGroups = () => DB.set('groups', groups);
const gMembers = g => (g && g.members || []).map(charById).filter(Boolean);
const G_REACT = ['❤️', '😂', '👍', '😮', '😢', '🔥', '🙄', '👏'];
const G_ALL = /(?<!\p{L})(toți|toti|toată lumea|toata lumea|voi toate|voi toți|voi toti|voi doi|voi două|voi doua|voi trei|amândoi|amandoi|amândouă|amandoua|fetelor|fetele mele|doamnelor|domnilor|cucoanelor|vecinelor|dragilor|dragele mele|băieților|baietilor|băieți|baieti|tuturor|oameni buni|grupule|grupul meu)(?!\p{L})/iu;   // 9.57: fără „voi” / „toate” / „grup” / „împreună” singure (ex. „voi veni”, „toate bune” nu înseamnă toată lumea)
function groupPhotoHTML(g){ return g?.photo ? `<img class="av group-profile-photo" data-k="${esc(g.photo)}" data-t="s" alt="">` : ''; }
function groupInitialChat(g){
  const text = String(g.firstMessage || '').trim(), c = gMembers(g).find(c=>c.id===g.firstSpeaker);
  const me = g.communityKey && window.TaifasCommunity?.seedMe ? TaifasCommunity.seedMe(g) : {};   // 17.62: ce ai setat în bloc înainte să existe conversația
  return {msgs:text && c ? [{id:uid(),role:'ai',cid:c.id,text,ts:Date.now(),groupIntro:true}] : [], ...(Object.keys(me).length ? {me} : {})};
}
function groupRowHTML(g){
  const ms = gMembers(g), last = g.last || 'Grup nou', un = g.unread || 0;
  return `<div class="crow"><button class="cfront${un ? ' unr' : ''}" data-gopen="${g.id}"><span class="cav gstack">${groupPhotoHTML(g) || ms.slice(0, 3).map(c => avatarHTML(c)).join('')}</span>
    <span class="cmid"><span class="ctop"><b>👥 ${esc(g.name)}</b><time class="${un ? 'new' : ''}">${when(g.lastAt)}</time></span><span class="cbot"><small>${esc(last)}</small>${un ? `<span class="badge">${un > 9 ? '9+' : un}</span>` : ''}</span></span></button></div>`;
}
const GI_DEFAULT = {initiative:85, interaction:95, emotion:90, spontaneity:85, realism:100, absence:65, reactions:75};
const GI_LABEL = {initiative:'Inițiativă', interaction:'Conversații între personaje', emotion:'Expresivitate', spontaneity:'Spontaneitate', realism:'Realism', absence:'Activitate în absență', reactions:'Reacții'};
function giSettings(g){ return Object.fromEntries(Object.entries(GI_DEFAULT).map(([k,v])=>[k, Number.isFinite(g?.intelligence?.[k]) ? Math.max(0,Math.min(100,g.intelligence[k])) : v])); }
function giPrompt(g){ return `Group canon (fictional shared information): ${window.TaifasCommunity?.context(g)||""}${window.TaifasFabrica?.context(g)||""} ${g.masterPrompt || '(none)'}\nBehavior settings (0–100, not probabilities): ${JSON.stringify(giSettings(g))}. Preserve individual autonomy, private information and established relationships. Do not invent shared events or physical presence. Address other members naturally; never speak for them.${g.communityKey ? `\nNatural neighborhood dialogue: follow each character’s own vocabulary, dialect and temperament. React to the actual preceding utterance, not a generic daily activity. Vary length; a brief acknowledgment or silence is valid. Do not routinely end with questions, emojis, offers of help or summaries. Do not repeat greetings or announce routine activities without relevance. Address neighbors by name only when natural; allow replies between neighbors rather than always addressing the user. Distinguish phone messages from confirmed face-to-face visits. Never invent attendance or private knowledge.` : ""}`; }
function giAliases(g,c){ return String(g?.aliases?.[c.id] || '').split(/[,;\n]/).map(pnorm).filter(Boolean); }
function groupEditSheet(g){
  const maxMembers = liv(g) ? 20 : GROUP_MAX_MEMBERS;
  const sel = new Set(g ? g.members : []);
  if(chars.length < 2){ toast('Ai nevoie de cel puțin 2 personaje ca să faci un grup.'); return; }
  openSheet(`<h4>${g ? '👥 Grupul' : '👥 Grup nou'}</h4><div class="pad">
    <div class="group-photo-editor"><div id="gePhotoPreview">${groupPhotoHTML(g) || '👥'}</div><div><label for="gePhoto">Fotografie de grup</label><input id="gePhoto" type="file" accept="image/*"><button type="button" class="btn" id="gePhotoRemove">Șterge fotografia</button>${g?.photo ? '<button type="button" class="btn" id="gePhotoView">Vezi fotografia</button>' : ''}</div></div>
    <label for="geName">Numele grupului</label><input id="geName" maxlength="40" placeholder="ex. Fetele, Colegii, Familia" value="${esc(g ? g.name : '')}">
    <label style="margin-top:10px">Cine e în grup (2-${maxMembers}) · <span id="geCount">${sel.size}/${maxMembers}</span></label>
    <div class="gpick">${[...chars].filter(c => !duoOn(c)).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).map(c => `<button type="button" class="gpk${sel.has(c.id) ? ' on' : ''}" data-gc="${c.id}">${avatarHTML(c)}<span>${esc(c.name)}</span></button>`).join('')}</div>
    <label for="geTopic" style="margin-top:10px">Despre ce e grupul (opțional)</label><input id="geTopic" maxlength="160" placeholder="ex. plănuim o ieșire la munte" value="${esc(g && g.topic || '')}">
    <label for="geFirstSpeaker">Autorul primei replici</label><select id="geFirstSpeaker"></select>
    <label for="geFirstMessage">Prima replică (opțional)</label><textarea id="geFirstMessage" rows="4" maxlength="4000">${esc(g?.firstMessage || '')}</textarea><p class="hint">Se afișează numai la crearea conversației, fără API. Editarea nu schimbă istoricul existent.</p>
    <label for="geMaster">Group Master Prompt</label><textarea id="geMaster" rows="8" maxlength="60000">${esc(g?.masterPrompt || '')}</textarea>
    <details><summary>Group Intelligence · Natural Plus</summary>${Object.entries(giSettings(g)).map(([k,v])=>`<label>${GI_LABEL[k]} <input type="number" min="0" max="100" id="gi_${k}" value="${v}"></label>`).join('')}
    <label>Apelative (separate prin virgulă)</label>${chars.filter(c=>!duoOn(c)).map((c,i)=>`<label>${esc(c.name)}<input data-gi-alias="${esc(c.id)}" value="${esc(g?.aliases?.[c.id] || '')}"></label>`).join('')}</details>
    <label style="margin-top:10px">Tonul grupului</label>
    <div class="seg gtone" id="geTone">${Object.entries(G_TONES).map(([k, t]) => `<button type="button" data-v="${k}" class="${(g && g.tone || 'normal') === k ? 'on' : ''}">${t.e} ${t.n}</button>`).join('')}</div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="geLife" ${!g || g.life !== false ? 'checked' : ''}> 🌙 Își scriu între ele și cât lipsești (când revii vezi ce au vorbit)</label>
    <label class="chk" style="margin-top:6px"><input type="checkbox" id="geLead" ${!g || g.lead !== false ? 'checked' : ''}> 👑 Tu conduci grupul: ce ceri se face aici, iar regulile tale rămân</label>
    <div class="btns"><button class="btn pri" id="geGo">${g ? 'Salvează' : 'Creează grupul'}</button></div></div>`);
  hydrate($('.sheet'));
  let photoBlob = null, removePhoto = false, photoBusy = false, saving = false;
  const speaker = $('#geFirstSpeaker');
  function syncSpeaker(preferred = speaker.value){
    speaker.innerHTML = '<option value="">Alege un membru</option>' + [...sel].map(id=>`<option value="${esc(id)}">${esc(charById(id)?.name || id)}</option>`).join('');
    if(sel.has(preferred)) speaker.value = preferred;
  }
  syncSpeaker(g?.firstSpeaker);
  $('#gePhoto').onchange = async e => {
    const f = e.target.files[0]; if(!f || photoBusy || saving) return;
    photoBusy = true; $('#geGo').disabled = true; $('#gePhotoRemove').disabled = true;
    try { if(f.size > 30*1024*1024) throw Error('Fișier prea mare'); const b = await toJpeg(f, 2048, .9); if(!b) throw Error('Imagine invalidă');
      photoBlob = b; removePhoto = false; const preview = $('#gePhotoPreview'); if(preview){preview.innerHTML = '<img class="av group-profile-photo" alt="">'; const im=preview.firstChild,u=URL.createObjectURL(b); im.onload=im.onerror=()=>URL.revokeObjectURL(u); im.src=u;}
    } catch(e){jErr(e,'groupEditSheet');toast('Fotografia nu a putut fi citită.');} finally {photoBusy=false; if($('#geGo')) $('#geGo').disabled=false; if($('#gePhotoRemove')) $('#gePhotoRemove').disabled=false;}
  };
  $('#gePhotoRemove').onclick = () => {if(saving || photoBusy)return; photoBlob=null; removePhoto=true; $('#gePhoto').value=''; $('#gePhotoPreview').textContent='👥';};
  if($('#gePhotoView')) $('#gePhotoView').onclick=()=>viewImg(g.photo,[g.photo]);
  let tone = g && g.tone || 'normal';
  $('#geTone').onclick = e => { const b = e.target.closest('[data-v]'); if(!b) return; tone = b.dataset.v; $$('#geTone button').forEach(x => x.classList.toggle('on', x === b)); };
  $('.gpick').onclick = e => { const b = e.target.closest('[data-gc]'); if(!b) return; const id = b.dataset.gc; if(sel.has(id)) sel.delete(id); else { if(sel.size >= maxMembers){ toast(`Cel mult ${maxMembers} personaje.`); return; } sel.add(id); } b.classList.toggle('on', sel.has(id)); $('#geCount').textContent = `${sel.size}/${maxMembers}`; syncSpeaker(); };
  $('#geGo').onclick = async () => {
    if(sel.size < 2){ toast('Alege cel puțin 2 personaje.'); return; }
    if(sel.size > maxMembers){ toast(`Cel mult ${maxMembers} personaje.`); return; }
    if(saving || photoBusy) return;
    const firstMessage = $('#geFirstMessage').value.trim(), firstSpeaker = speaker.value;
    if(firstMessage && !sel.has(firstSpeaker)){toast('Alege autorul primei replici.');return;}
    saving=true; $('#geGo').disabled=true;
    const oldPhoto=g?.photo || ''; let photo=removePhoto?'':oldPhoto;
    try { if(photoBlob) photo=await saveImg(photoBlob); } catch(e){jErr(e,'groupEditSheet');saving=false; $('#geGo').disabled=false;toast('Nu s-a putut salva fotografia.');return;}
    const ms = [...sel], name = $('#geName').value.trim() || ms.map(id => charById(id).name).join(', ');
    const gi = {photo,firstMessage,firstSpeaker,masterPrompt:$('#geMaster').value.trim(), intelligence:Object.fromEntries(Object.keys(GI_DEFAULT).map(k=>[k,Math.max(0,Math.min(100,Number($('#gi_'+k).value)||0))])), aliases:Object.fromEntries($$('.sheet [data-gi-alias]').filter(e=>sel.has(e.dataset.giAlias)).map(e=>[e.dataset.giAlias,e.value.trim()]))};
    try {
    if(g){ Object.assign(g,gi); const t0 = g.tone || 'normal'; g.members = ms; if(g.communityKey) g.communityRoster = [...new Set([...(g.communityRoster||[]), ...ms])]; g.name = name; g.topic = $('#geTopic').value.trim(); g.life = $('#geLife').checked; g.lead = $('#geLead').checked; g.tone = tone; await saveGroups(); if(oldPhoto && oldPhoto!==photo) await delImg(oldPhoto).catch(e => jErr(e,'groupEditSheet')); closeSheet();
      if(grp === g && t0 !== tone && gchat){ gchat.msgs.push({id:uid(), role:'sys', text:`${gTone(g).e} Tonul grupului: ${gTone(g).n}`, ts:Date.now()}); await gSave(); }
      if(grp === g){ renderGroup(); gKnow(g, gchat, true).catch(e => jErr(e,'groupEditSheet')); } renderHome(); return; }
    const ng = {...gi,id:uid(), name, members:ms, topic:$('#geTopic').value.trim(), life:$('#geLife').checked, lead:$('#geLead').checked, tone, created:Date.now(), lastAt:Date.now()};
    const initial=groupInitialChat(ng);
    if(initial.msgs.length) ng.last=charById(firstSpeaker).name+': '+plain(firstMessage).slice(0,80);
    await DB.set('grp:'+ng.id,initial); groups.push(ng); await saveGroups(); closeSheet(); openGroup(ng.id);
    } catch(e){jErr(e,'groupEditSheet');saving=false; if($('#geGo')) $('#geGo').disabled=false; toast('Salvarea grupului a eșuat. Verifică spațiul disponibil.');}
  };
}
async function openGroup(id, push = true){
  const g = groups.find(x => x.id === id); if(!g) return;
  if(g.communityKey){ window.TaifasCommunity?.enter?.(g); window.TaifasCommunity?.activate(g,"",null); }
  if(g.evId && window.TaifasEv?.evOf(g)){ if(g.blocId !== TaifasCommunity.active()) TaifasCommunity.switchTo(g.blocId); TaifasEv.activate(g, '', null); }   // 17.14: grupul unui alt bloc face blocul lui activ
  if(gSpect && gSpect.g !== g) gSpectStop(true);
  if(gbusy && gbusy.g && gbusy.g !== g) gbusy.abort();   // 9.48: alt grup: cel vechi se oprește (ce a apucat să scrie rămâne salvat în grupul lui)
  if(grp === g && gchat && gbusy) {}   // 9.48: același grup, încă răspund: păstrăm conversația din memorie (nu o recitim din DB)
  else gchat = (await DB.get('grp:' + id)) || {msgs:[]};
  if(!gchat.life8){for(const m of gchat.msgs.slice(-300))life8Observe(gchat,m);}
  if(gchat.world?.enabled){living15Sync(gchat,gMembers(g));lwTimeline(gchat,gMembers(g));}
  await DB.set('grp:' + id,gchat);
  grp = g; cur = null; chat = null; gReply = null; $('#gReplyBar').hidden = true;
  if(g.unread){ g.unread = 0; saveGroups(); }
  show('vGroup', push); renderGroup(true);   // 17.76: întâi se arată, apoi se umple și se derulează (ca la conversații); altfel Chrome putea îngheța ecranul
  if(gMembers(g).length < 2) setTimeout(() => toast('În grup a rămas ' + (gMembers(g).length ? 'un singur personaj' : 'niciun personaj') + '. Adaugă altele din 👥.', 4000), 400);   // 9.57: după ștergerea unui personaj
  if(push) history.replaceState({v:'vGroup', g:id}, '');
  const q = g.pendingQ; if(q && !gbusy){ delete g.pendingQ; saveGroups(); setTimeout(() => { if(grp === g && !gbusy) gRespond(q.text, false, false, {bomb:q.bomb}).catch(e => jErr(e,'openGroup')); }, 500); return; }   // 9.57: mesajul tău rămas fără răspuns
  gKnow(g, gchat).catch(e => jErr(e,'openGroup'));   // 9.58: cum se cunosc între ele
  gPrivSync(g).catch(e => jErr(e,'openGroup'));      // 9.61: ce s-a întâmplat între timp în privat
  gLife(g, {loud:true}).catch(e => jErr(e,'openGroup'));   // 9.45 (7): ce au vorbit cât ai lipsit
}
// 9.57: pozele din grup nu le folosește nimic altceva; la ștergere se curăță (fără cele puse ca poză de profil)
function gPurgeImgs(msgs){
  const used = new Set(); for(const c of [...chars, ...chars.filter(x => x.duo && x.duo.b && !x.duo.bRef).map(x => x.duo.b)]) for(const k of [c.photo, c.photoFull, ...(c.refs || []), ...((c.sheet && c.sheet.v) || []).map(x => x.k), ...((c.bsheet && c.bsheet.v) || []).map(x => x.k)]) if(k) used.add(k);
  for(const m of msgs || []) if(m && m.img && !used.has(m.img)) delImg(m.img).catch(e => jErr(e,'gPurgeImgs'));
}
const gSpeaker = m => m.role === 'ai' ? charById(m.cid) : null;
const gName = m => m.role === 'user' ? (S.userName.trim() || 'Tu') : (gSpeaker(m) || {}).name || m.name || '?';
function gColor(c){ let h = 0; for(const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 70% 72%)`; }
function gQuote(re){ return re ? `<span class="quote"><b>${esc(re.name)}</b><span>${esc(re.text)}</span></span>` : ''; }
function gReactsHTML(m){
  const r = m.reacts ? Object.entries(m.reacts) : []; if(!r.length) return '';
  const cnt = {}; for(const [, e] of r) cnt[e] = (cnt[e] || 0) + 1;
  const who = r.map(([id]) => id === 'me' ? 'tu' : (charById(id) || {}).name).filter(Boolean).join(', ');
  return `<span class="greacts" title="${esc(who)}">${Object.entries(cnt).map(([e, n]) => e + (n > 1 ? n : '')).join(' ')}</span>`;
}
// 17.10: bara blocului/fabricii — o linie compactă (loc, oră, cine e acolo); atingerea deschide panoul complet. Alegerea se ține minte.
const LB_KEY = 'taifas.livebar.open';
function lbIsOpen(){ try{ return localStorage.getItem(LB_KEY) === '1'; }catch(e){jErr(e,'lbIsOpen'); return false; } }
function lbWire(bar){
  bar.classList.toggle('lb-open', lbIsOpen());
  bar.onclick = e => {
    const t = e.target.closest('[data-lbline],[data-lbfold]'); if(!t) return;
    const open = !!t.closest('[data-lbline]'), box = $('#gMsgs'), end = box && box.scrollHeight - box.scrollTop - box.clientHeight < 200;
    try{ localStorage.setItem(LB_KEY, open ? '1' : '0'); }catch(err){jErr(err,'lbWire');}
    for(const b of [$('#bcLive'), $('#fxLive')]) if(b){ b.classList.toggle('lb-open', open); b.querySelector('[data-lbline]')?.setAttribute('aria-expanded', String(open)); }
    if(end) requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  };
}
function lbAvatars(cs, max = 5){ const list = cs.filter(Boolean); return list.slice(0, max).map(c => `<span class="lb-av">${avatarHTML(c)}</span>`).join('') + (list.length > max ? `<span class="lb-n">+${list.length - max}</span>` : ''); }
// 17.9: fereastra de mesaje a grupului (ca la conversațiile private): ultimele G_WIN, restul la derulare în sus
const G_WIN = 60, G_MORE = 40, gStore = new Map(); let gWinFor = null, gStart = 0, gOldObs = null, gMoreBusy = false;
function gLoadEarlier(){
  if(gMoreBusy || !gchat || gStart <= 0) return;
  gMoreBusy = true;
  const box = $('#gMsgs'), h0 = box.scrollHeight, t0 = box.scrollTop;
  gStart = Math.max(0, gStart - G_MORE);
  renderGroup(false, true);
  box.scrollTop = t0 + (box.scrollHeight - h0);   // rămâi la același mesaj
  setTimeout(() => { gMoreBusy = false; }, 120);
}
// 17.10: „văzut de” scurt în grupurile mari (primele 3 nume + câți mai sunt)
function gSeenText(seen){ const n = seen.map(id => (charById(id) || {}).name).filter(Boolean); return n.length > 4 ? n.slice(0, 3).join(', ') + ' și încă ' + (n.length - 3) : n.join(', '); }
function renderGroup(toEnd, keep){
  if(!grp) return;
  const ms = gMembers(grp);
  $('#gName').textContent = '👥 ' + grp.name;
  $('#gCommunity').hidden = !grp.communityKey;
  window.TaifasCommunity?.liveUI(grp);
  window.TaifasFabrica?.liveUI(grp);   // 17.8: bara fabricii
  window.TaifasEv?.liveUI(grp);   // 17.64: bara evenimentului
  const sp = gSpect && gSpect.g === grp;
  $('#gTag').textContent = gbusy && gbusy.typing && gbusy.typing.length ? gbusy.typing.map(c => c.name).join(' și ') + (gbusy.typing.length > 1 ? ' scriu…' : ' scrie…') : sp ? '👀 mod spectator · ' + ms.map(c => c.name).join(', ') : (grp.tone && grp.tone !== 'normal' ? gTone(grp).e + ' ' : '') + ms.map(c => c.name).join(', ') + (grp.topic ? ' · ' + grp.topic : '');
  if(liv(grp) && !sp && !(gbusy && gbusy.typing && gbusy.typing.length)) $('#gTag').textContent = '';   // 17.10: starea e deja în bara blocului/fabricii
  $('#gTag').classList.toggle('typing', !!(gbusy && gbusy.typing && gbusy.typing.length));
  $('#gAvs').innerHTML = groupPhotoHTML(grp) || ms.slice(0, 3).map(c => avatarHTML(c)).join('') + (ms.length > 3 ? `<span class="gextra" title="${esc(ms.slice(3).map(c=>c.name).join(', '))}">+${ms.length-3}</span>` : ''); hydrate($('#gAvs'));   // 9.45: bulinele din antet (nu se încărcau)
  const box = $('#gMsgs'), near = !toEnd && !keep && box.scrollHeight - box.scrollTop - box.clientHeight < 200;   // 17.9: la deschidere nu mai forțează o așezare a paginii
  const lastU = [...gchat.msgs].reverse().find(m => m.role === 'user');
  if(gWinFor !== gchat || gStart > gchat.msgs.length){ gWinFor = gchat; gStart = Math.max(0, gchat.msgs.length - G_WIN); gStore.clear(); box.textContent = ''; }   // 17.9: doar ultimele mesaje în pagină
  const one = (m, i) => {
    if(m.role === 'sys') return `<div class="gsys${m.rel ? ' grel' : ''}"${m.rel ? ' data-grel' : ''}>${esc(m.text)}</div>`;
    if(m.role === 'user'){
      const seen = m === lastU && m.seen && m.seen.length ? `<div class="gseen">văzut de ${esc(gSeenText(m.seen))}</div>` : '';
      return `<div class="mw" data-gi="${i}"><div class="m me"><div class="bub${m.bomb ? ' gbomb' : ''}">${m.bomb ? '<b class="gnm" style="--gc:#ffb020">💣 Bombă</b>' : ''}${gQuote(m.re)}${fmtMsg(m.text)}${gReactsHTML(m)}</div></div>${seen}</div>`;
    }
    const c = gSpeaker(m), nm = c ? c.name : (m.name || '?');
    const prev = gchat.msgs[i - 1], same = prev && prev.role === 'ai' && prev.cid === m.cid && !prev.img && !m.img;
    const body = m.img ? `<img class="pic" data-k="${esc(m.img)}" data-t="m" alt="" data-gimg="${i}">${m.faceWarn != null || m.bodyWarn != null ? `<div class="bwarn">⚠️ seamănă: ${esc([m.faceWarn != null ? 'fața ' + m.faceWarn + (String(m.faceWarn).includes('%') ? '' : '%') : '', m.bodyWarn != null ? 'corpul ' + m.bodyWarn + '%' : ''].filter(Boolean).join(' · '))}</div>` : ''}${m.text ? '<div class="cap">' + fmtMsg(m.text) + '</div>' : ''}` : (m.err ? esc(m.err) : fmtMsg(m.text));
    const rg = gbusy && gbusy.regen && i >= gbusy.regen[0] && i <= gbusy.regen[1];
    return `<div class="mw${same ? ' gp' : ''}${rg ? ' gregen' : ''}" data-gi="${i}"><div class="m ai">${c ? avatarHTML(c) : ''}<div class="bub${m.err ? ' err' : ''}${m.img ? ' picwrap' : ''}">${same ? '' : `<b class="gnm" style="--gc:${c ? gColor(c) : '#aaa'}">${esc(nm)}</b>`}${gQuote(m.re)}${body}${gReactsHTML(m)}</div></div></div>`;
  };
  const ty = gbusy && gbusy.typing && gbusy.typing.length ? `<div class="mw typrow"><div class="m ai">${avatarHTML(gbusy.typing[0])}<div class="bub tdots">${gbusy.photo ? '<span style="font-size:.85rem">📸 face o poză…</span>' : '<i></i><i></i><i></i>'}</div></div></div>` : '';
  const lastReal = [...gchat.msgs].reverse().find(m => m.role !== 'sys');   // 9.57: rândurile de sistem (🕸️, 👀) nu mai ascund butonul
  const lastI = lastReal ? gchat.msgs.lastIndexOf(lastReal) : -1, rk = !sp && lastI >= 0 ? gCanRegen(gchat, lastI) : null;   // 9.82
  const more = !gbusy && !sp && lastReal && lastReal.role === 'ai' ? `<div class="gmrow">${rk ? `<button class="gmore" data-gregen="${lastI}" title="Alt mesaj de la ${esc(gShort(rk.c, ms))}">↻ Alt mesaj · ${esc(gShort(rk.c, ms))}</button>` : ''}<button class="gmore" data-gmore title="Lasă-i să mai vorbească">▶ Mai vorbesc</button></div>` : '';
  if(gchat.msgs.length){   // 17.9: în pagină se schimbă doar mesajele care s-au schimbat (înainte: tot istoricul, la fiecare replică)
    const st = Math.min(gStart, gchat.msgs.length), blocks = st > 0 ? [['gmore', `<div id="gOlder" class="golder">↑ mesaje mai vechi (${st})</div>`]] : [];
    for(let i = st; i < gchat.msgs.length; i++) blocks.push(['g' + i, one(gchat.msgs[i], i)]);
    blocks.push(['gty', ty], ['gend', more]);
    patchKeyed(box, blocks, gStore);
    const go = $('#gOlder'); if(go){ if(!gOldObs) gOldObs = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) gLoadEarlier(); }, {root:box, rootMargin:'400px 0px 0px 0px'}); gOldObs.disconnect(); gOldObs.observe(go); }
  } else { gStore.clear(); box.innerHTML = `<div class="intro"><div class="gstack big">${groupPhotoHTML(grp) || ms.slice(0, 4).map(c => avatarHTML(c)).join('')}</div><b>${esc(grp.name)}</b><p>Scrie ceva pentru tot grupul. Ca să întrebi pe cineva anume, scrie-i numele (sau atinge-l mai jos). Ține apăsat pe un mesaj ca să-i răspunzi.</p></div>` + ty; }
  hydrate(box);
  if((toEnd || near) && !keep){ box.scrollTop = box.scrollHeight; requestAnimationFrame(() => box.scrollTop = box.scrollHeight); }
  $('#gChips').innerHTML = sp
    ? `<button type="button" class="on" data-gspx>⏹ Oprește (${gSpect.left} intervenții)</button><button type="button" data-gsubj>🎬 Subiect</button><button type="button" data-gbomb>💣 Bombă</button>`
    : grp.evId ? window.TaifasEv?.chips(grp) || '' : liv(grp) ? '' : '<button type="button" data-gspect>👀 Spectator</button>' + ms.map(c => { const m = gMeOf(gchat, c), sn = gShort(c, ms); return liv(grp) ? `<button type="button" class="bc-person-chip" data-gto="${esc(sn)}">${avatarHTML(c)}<span>${esc(sn)}</span></button>` : `<button type="button" data-gto="${esc(sn)}">@${esc(sn)} <small class="gmei" style="--mc:${gMeCol(m.care)}" data-gmei="${c.id}" title="cât ține la tine / cât te ajută">💗${m.care}·🤝${m.help}</small></button>`; }).join('') + (S.imgProv !== 'none' ? '<button type="button" data-gpic>📸 Poză cu voi</button>' : '');
  if(liv(grp)) hydrate($('#gChips'));
  gSendBtn();
}
// 9.48: salvează exact grupul dat (înainte salva „grupul deschis”, deci un răspuns întârziat putea ajunge în alt grup)
async function gSave(g = grp, gc = g === grp ? gchat : null){
  if(!g || !gc || gc.dead || !groups.includes(g)) return;
  if(gc.world?.enabled){living15Sync(gc,gMembers(g));lwTimeline(gc,gMembers(g));}
  const last = [...gc.msgs].reverse().find(m => (m.text || m.img) && !m.err && m.role !== 'sys');
  const preview = last ? (last.role === 'user' ? 'Tu: ' : gName(last) + ': ') + (last.img && !last.text ? '📷 Poză' : plain(last.text).slice(0,80)) : '';
  await DB.set('grp:' + g.id,gc);
  if(gc.dead || !groups.includes(g)) return;
  g.last = preview;
  if(Number.isFinite(last?.ts)) g.lastAt = last.ts;
  await saveGroups();
}
function gSendBtn(){ const b = $('#gSend'), st = !!gbusy && !$('#gInp').value.trim(); b.classList.toggle('stop', st); b.innerHTML = st ? SEND_STOP : SEND_GO; }
const gViewing = g => grp === g && !$('#vGroup').hidden && !document.hidden;
function groupMenu(){
  if(!grp) return;
  sheet([
    ...(grp.photo ? [['🖼️','Vezi fotografia grupului',()=>viewImg(grp.photo,[grp.photo])]] : []),
    ['👥', 'Editează grupul (membri, nume, ton: ' + gTone(grp).n + ')', () => setTimeout(() => groupEditSheet(grp), 60)],
    ['🕸️', 'Relațiile: între ele și față de tine', () => setTimeout(() => gRelSheet(), 60)],
    ['💗', 'Cât țin la tine, pentru toți dintr-odată', () => setTimeout(() => apSheet({gid:grp.id}), 60)],   // 17.62
    ['📌', 'Regulile grupului' + ((gchat && gchat.rules || []).length ? ' · ' + gchat.rules.length : ''), () => setTimeout(() => gRulesSheet(), 60)],   // 9.67
    ['🔗', 'Cine ce știe: din privat, din grup, între ele', () => setTimeout(() => lgSheet(), 60)],   // 17.56
    ['🧠', 'Memoria grupului', () => setTimeout(gMemMenu, 60)],
    gSpect && gSpect.g === grp ? ['⏹', 'Oprește modul spectator', () => gSpectStop()] : ['👀', 'Mod spectator (te uiți cum vorbesc între ele)', () => gSpectStart(grp)],
    ...(gchat && gchat.giCheckpoint && !gSpect ? [['▶', 'Reia sesiunea întreruptă', () => gSpectStart(grp, true)]] : []),   // 17.21: doar când există una
    ...(gchat && gchat.msgs.some(m => m.role === 'ai') ? [['📋', 'Discuția n-are sens? Copiază raportul', sceneReport]] : []),   // 17.44
    ['🔎', 'Diagnostic', () => setTimeout(gDiagMenu, 60)],
    ['🧹', 'Golește conversația grupului', () => confirmSheet('Golești conversația grupului?', 'Golește', async () => { gSpectStop(true); if(gbusy) gbusy.abort(); const old = gchat; old.dead = true; await lgLoad(); for(const r of LG.runs) if(r.gid === grp.id) r.off = 1; await lgSave(true); gchat = {msgs:[], lifeAt:Date.now(), rel:old.rel, dyn:old.dyn, lifeDay:old.lifeDay}; await gSave(); gPurgeImgs(old.msgs); renderGroup(true); }), 'dan'],
    ['🗑️', 'Șterge grupul', () => confirmSheet('Ștergi grupul „' + grp.name + '”? Personajele rămân.', 'Șterge', async () => { gSpectStop(true); if(gbusy) gbusy.abort(); if(gchat){ gchat.dead = true; gPurgeImgs(gchat.msgs); } await DB.del('grp:' + grp.id).catch(e => jErr(e,'groupMenu')); const groupPhoto=grp.photo; groups = groups.filter(x => x !== grp); await saveGroups(); if(groupPhoto) await delImg(groupPhoto).catch(e => jErr(e,'groupMenu')); grp = null; gchat = null; goHome(); }), 'dan'],
  ]);
}
/* 17.21: meniul ⋯ are doar ce folosești; ce ține minte grupul și ecranele tehnice stau în două submeniuri, cu nume pe înțeles */
function gSubMenu(title, note, rows){
  sheet([['‹', 'Înapoi la meniul grupului', () => setTimeout(groupMenu, 60)], ...rows.map(([e, n, fn]) => [e, n, () => setTimeout(fn, 60)])]);
  const sh = $('.sheet'); if(sh) sh.insertAdjacentHTML('afterbegin', `<h4>${esc(title)}</h4>${note ? `<p class="hint" style="margin:0 16px 8px">${esc(note)}</p>` : ''}`);
}
function gMemMenu(){
  if(!grp || !gchat) return;
  gSubMenu('🧠 Memoria grupului', '', [
    ['💬', 'Ce știe grupul: dinamica și ce s-a vorbit', gKnowSheet],
    ['📍', 'Evenimente și locații (le poți scrie tu)', giPersistentSheet],
    ['🗓️', 'Planuri și amintiri', life8Sheet],
    ['🤝', 'Invitațiile dintre ele', social171Sheet],
    ['🎚️', 'Firea fiecăruia (veselie, energie, grijă…)', lwProfileSheet]]);
}
function gDiagMenu(){
  if(!grp || !gchat) return;
  const errs = gchat.msgs.filter(m => m.err && geCredit(m.err)).length;
  gSubMenu('🔎 Diagnostic', 'Pentru verificări, când ceva pare în neregulă. Nu trebuie să schimbi nimic aici ca grupul să meargă.', [
    ...(errs ? [['🧹', 'Curăță erorile vechi de credit · ' + errs, giCleanErrors]] : []),
    ['💵', 'Costul grupului', geSheet],
    ['🗣️', 'Cine a fost ales să vorbească și de ce', giInspector],
    ['📨', 'Ultimele răspunsuri', giResponseSheet],
    ['📦', 'Ce s-a trimis la AI', giContextSheet],
    ['💗', 'Starea emoțională', emSheet],
    ['🕸️', 'Cine pe cine sprijină', social17Sheet],
    ['🧭', 'Viața personajelor', unpSheet],
    ['🌍', 'Lumea simulată (pornire și oprire)', lwSheet],
    ...(grp.communityKey && window.TaifasCommunity?.simInspector ? [['🏢', 'Viața din bloc', () => window.TaifasCommunity.simInspector()]] : [])]);
}
function gKnowSheet(){ openSheet(`<h4>🧠 ${esc(grp.name)}</h4><div class="pad"><p><b>Dinamica</b><br>${esc(gchat.dyn || 'Încă se formează, după câteva mesaje.')}</p><p><b>Ce s-a vorbit</b><br>${esc(gchat.recap || '—')}</p></div>`); }
// 9.82: „↻ Alt mesaj” în grup. Blocul = bulele trimise la rând de același personaj (o replică); se reface doar o replică din runda curentă (după ultimul tău mesaj)
function gBlock(gc, i){
  const m = gc && gc.msgs[i]; if(!m || m.role !== 'ai' || m.img || m.err || !m.text) return null;
  const ok = x => x && x.role === 'ai' && x.cid === m.cid && !x.img && !x.err && x.text;
  let a = i, b = i; while(ok(gc.msgs[a - 1])) a--; while(ok(gc.msgs[b + 1])) b++;
  return {a, b, c:charById(m.cid)};
}
function gCanRegen(gc, i){
  const k = gBlock(gc, i); if(!k || !k.c || gbusy || !grp || !gMembers(grp).includes(k.c)) return null;
  const lastU = gc.msgs.map(m => m.role).lastIndexOf('user'); return k.a > lastU ? k : null;
}
const gPrevOf = arr => arr.map(m => ({text:m.text, re:m.re || null, reacts:m.reacts || null, task:m.task, spect:m.spect, eco:m.eco}));
async function gRegen(i){
  const g = grp, gc = gchat, k = gCanRegen(gc, i); if(!k) return;
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  const c = k.c, ms = gMembers(g), old = gc.msgs.slice(k.a, k.b + 1), first = old[0];
  const ac = new AbortController(); gbusy = ac; ac.typing = [c]; ac.g = g; ac.regen = [k.a, k.b]; renderGroup();
  const sub = {...gc, msgs:gc.msgs.slice(0, k.a)}, x = {regen:old.map(m => m.text).join(' / ').slice(0, 600)};
  if(first.task) x.task = first.task; if(first.spect) x.spect = true;
  let parts = [], re = null;
  try{
    const sc = gSceneOn(g) ? await gScene(g, sub, ms, {only:c, regen:x.regen, x, signal:ac.signal}).catch(e => { if(e.name === 'AbortError') throw e; jErr(e, 'gRegen'); return null; }) : null;   // 17.44
    const meta = {}, out = sc ? (sc.lines[0].re ? `[re: ${sc.lines[0].re}] ` : '') + sc.lines[0].text : await stream(gSharedSys(g, sub), gContext(c, sub, x, g), {max:800, signal:ac.signal, cid:c.id, tag:'grup', conv:true, cold:true, eco:false, meta});   // pe modelul principal, ca la ↻ din conversația 1:1
    ({parts, re} = gParse(out, c, ms, sub, meta, k.a));
  }catch(e){ if(e.name !== 'AbortError') toast('N-a mers: ' + (e.message || e), 3500); }
  finally{ gbusy = null; }
  const at = gc.msgs.indexOf(first);
  if(parts.length && !gc.dead && at >= 0){
    const fresh = parts.map((t, p) => ({id:uid(), role:'ai', cid:c.id, name:c.name, text:t, ts:old[Math.min(p, old.length - 1)].ts || Date.now()}));
    if(re) fresh[0].re = re; if(first.task) fresh[0].task = first.task; if(first.spect) fresh[0].spect = true;
    fresh[0].prev = gPrevOf(old);   // varianta de dinainte, ca să poți reveni (reacțiile la ea rămân cu ea)
    gc.msgs.splice(at, old.length, ...fresh);
  }else if(!parts.length && !ac.signal.aborted && !gc.dead) toast('N-a ieșit nimic nou. Mai încearcă o dată.');
  await gSave(g, gc).catch(e => jErr(e,'gRegen')); if(grp === g) renderGroup();
  const ag = ac.again; if(ag && grp === ag.g && gchat === ag.gc && !ag.gc.dead) setTimeout(() => gRespond(ag.text, false, false, {bomb:ag.bomb}).catch(e => jErr(e,'gRegen')), 300);   // ai scris cât se refăcea: primești răspuns
}
function gUndoRegen(i){
  const gc = gchat, k = gBlock(gc, i); if(!k || gbusy) return; const first = gc.msgs[k.a]; if(!first.prev) return;
  const cur = gc.msgs.slice(k.a, k.b + 1);
  const back = first.prev.map((o, p) => { const m = {id:uid(), role:'ai', cid:first.cid, name:first.name, text:o.text, ts:(cur[Math.min(p, cur.length - 1)] || first).ts};
    if(o.re) m.re = o.re; if(o.reacts) m.reacts = o.reacts; if(o.task) m.task = o.task; if(o.spect) m.spect = true; if(o.eco) m.eco = true; return m; });
  back[0].prev = gPrevOf(cur);
  gc.msgs.splice(k.a, cur.length, ...back); gSave(); renderGroup();
}
// (12) + (3): atingere lungă pe un mesaj din grup
function gMsgSheet(i){
  const m = gchat && gchat.msgs[i]; if(!m || m.role === 'sys') return;
  const c = gSpeaker(m), opts = [];
  if(!m.err) opts.push(['↩️', 'Răspunde în grup (citat)', () => { gReply = {id:m.id, name:gName(m), text:(m.img && !m.text ? '📷 Poză' : plain(m.text)).slice(0, 140)}; $('#gRbName').textContent = '↩ Răspunzi ' + (m.role === 'user' ? 'la mesajul tău' : 'lui ' + gReply.name); $('#gRbTxt').textContent = gReply.text; $('#gReplyBar').hidden = false; $('#gInp').focus(); }]);
  if(c && !m.err) opts.push(['💬', 'Răspunde-i în privat lui ' + c.name, async () => {
    await openChat(c.id);
    replyTo = {id:'grp-' + m.id, name:c.name + ' · ' + grp.name, text:(m.img && !m.text ? '📷 Poză din grup' : plain(m.text)).slice(0, 140), ctx:`(mesajul tău din grupul „${grp.name}”)`};
    $('#rbName').textContent = '↩ Îi răspunzi în privat lui ' + c.name; $('#rbTxt').textContent = replyTo.text; $('#replyBar').hidden = false; $('#inp').focus(); }]);
  if(m.text) opts.push(['📋', 'Copiază', () => { navigator.clipboard?.writeText(m.text); toast('Copiat'); }]);
  { const k = gCanRegen(gchat, i); if(k) opts.push(['↻', 'Alt mesaj de la ' + k.c.name, () => gRegen(i)]); const kb = gBlock(gchat, i); if(kb && gchat.msgs[kb.a].prev && !gbusy) opts.push(['↩️', 'Înapoi la varianta de dinainte', () => gUndoRegen(i)]); }   // 9.82
  if(!m.err) opts.push(['❤️', 'Reacționează', () => setTimeout(() => sheet(G_REACT.map(e => [e, 'Reacționează cu ' + e, async () => { m.reacts = m.reacts || {}; m.reacts.me = e; await gSave(); renderGroup(); }])), 60)]);
  if(!gbusy) opts.push(['🗑️', 'Șterge mesajul', async () => { const k = gchat.msgs.findIndex(x => x.id === m.id); if(k < 0) return; gchat.msgs.splice(k, 1); await gSave(); gPurgeImgs([m]); renderGroup(); }, 'dan']);
  sheet(opts);
}
// cine e pomenit pe nume (prenumele, fără diacritice); „toți / voi / fetelor…” = toată lumea
// 9.79: numele scurt din grup: prenumele; dacă două au același prenume, și al doilea cuvânt („Ana Maria”), ca să nu se confunde
function gShort(c, ms){ const w = String(c.name || '').split(/\s+/), f = pnorm(w[0]); return (ms || []).some(o => o !== c && pnorm(String(o.name || '').split(/\s+/)[0]) === f) && w[1] ? w[0] + ' ' + w[1] : w[0]; }
function gMentioned(text, ms, namesOnly){
  if(!namesOnly && G_ALL.test(text)) return ms.slice();
  let t = ' ' + pnorm(text) + ' '; const hit = [];
  // numele mai lungi întâi („Ana Maria” înaintea lui „Ana”), iar locul găsit se șterge, ca „Ana Maria” să n-o strige și pe Ana
  for(const c of ms.slice().sort((a, b) => gShort(b, ms).length - gShort(a, ms).length)){
    const keys = [pnorm(gShort(c, ms)), pnorm(c.name), ...giAliases(grp,c)].filter(Boolean).sort((a,b)=>b.length-a.length); const k = keys.map(v=>' '+v+' ').find(v=>t.includes(v)) || ''; const i = k ? t.indexOf(k) : -1;
    if(i >= 0){ hit.push({c, i}); t = t.slice(0, i) + ' '.repeat(k.length) + t.slice(i + k.length); }
  }
  return hit.sort((a, b) => a.i - b.i).map(x => x.c);
}
// 14.15.1: direct address, including vocatives and imperatives without a question mark.
function gAddressTargets(parts, speaker, ms, g){
  const result = [];
  for(const part of parts){
    for(const clause of String(part).split(/[.!?;\n]+/)){
      const segments = clause.split(',');
      for(let i=0;i<segments.length;i++){
        const t = pnorm(segments[i]);
        for(const c of ms){
          if(c.id===speaker.id || result.includes(c)) continue;
          const first=pnorm(gShort(c,ms));
          const voc=first.endsWith('a') ? first.slice(0,-1)+'o' : first;
          const keys=[first,voc,...giAliases(g,c)].filter(Boolean);
          const hit=keys.some(key=>t===key || t==='fa '+key || t==='tanti '+key || ((i===0 || i>0) && (t.startsWith(key+' ') || t.startsWith('fa '+key+' ')) && /\b(zi|spune|vezi|vino|hai|auzi|stai|raspunde|uite|asculta|ce|cum|unde|cand|ai|esti|vii|poti|nu)\b/.test(t)));
          if(hit && (segments.length>1 || /[?]/.test(part) || /\b(zi|spune|vezi|vino|hai|auzi|stai|raspunde|uite|asculta)\b/.test(t))) result.push(c);
        }
      }
    }
  }
  return result;
}
function gFollowup(repl,k,targets,extra,limit){
  if(extra>=limit) return null;
  for(const c of targets){
    const pending=repl.findIndex((o,i)=>i>k && o.id===c.id);
    if(pending>=0){ const [next]=repl.splice(pending,1); repl.splice(k+1,0,next); return null; }
    if(repl.slice(0,k+1).filter(o=>o.id===c.id).length>=2) continue;
    repl.splice(k+1,0,c); return c;
  }
  return null;
}
const gLine = m => m.role === 'sys' || m.err ? '' : `${gName(m)}: ${m.re ? '(răspunde la ' + m.re.name + ': „' + m.re.text.slice(0, 60) + '”) ' : ''}${m.img ? '[poză] ' : ''}${plain(m.text || '').slice(0, 260)}`;
/* regizorul: cine răspunde, cine doar reacționează, cine tace; poza cerută; cine îți scrie în privat */
/* 17.5: relevanța locală a fiecărui personaj (adresare, subiect apropiat de fișă, cine a vorbit, prezență, apropiere).
   Intră ca indiciu în promptul regizorului și decide fallback-ul fără AI. Motivele rămân în gc.giTrace.reasons. */
function natRank(g, gc, ms){
  const N = window.TaifasNatural; if(!N) return null;
  const lastU = [...(gc.msgs || [])].reverse().find(m => m.role === 'user' && m.text);
  let presence = {}; if(g.communityKey) try{ const st = JSON.parse(localStorage.getItem('taifas-community-v1') || 'null'); for(const p of (st && st.people) || []) presence[String(p.catalog || p.id)] = {home:p.home !== false}; }catch(e){jErr(e,'natRank');}
  const care = {}; for(const c of ms){ try{ care[c.id] = gMeOf(gc, c).care; }catch(e){jErr(e,'natRank');} }
  const rows = N.relevance(ms, gc.msgs, lastU ? lastU.text : '', {presence, care, closeTo:(a, b) => { try{ const r = gRelOf(gc, charById(a), charById(b)); return r && r.s > 0 ? 1 : 0; }catch(e){jErr(e,'closeTo'); return 0; } }});
  (gc.giTrace ||= {}).reasons = rows.map(r => ({name:r.c.name, score:r.score, why:r.why}));
  return rows;
}
function natRankLine(g, gc, ms){
  const rows = natRank(g, gc, ms); if(!rows) return '';
  const top = rows.slice(0, 4).map(r => r.c.name + (r.why.length ? ' (' + r.why.join(', ') + ')' : '')).join('; ');
  return `Local relevance ranking (hint, not an order; anyone may still stay silent): ${top}. Prefer the addressed or most concerned; nobody has to reply just to take a turn.\n`;
}
async function gDirector(g, ms, more, mentioned, photoAsk, toAll, gc = gchat, x = {}){
  const u = S.userName.trim() || 'Utilizatorul', T = gTone(g), lead = g.lead !== false && !more && !x.spect;   // 9.67
  const recent = gc.msgs.filter(m=>m.role!=="sys"&&!m.err).slice(-14).map(gLine).filter(Boolean).join('\n');
  const rels = gRelLines(gc, ms);
  const dmMeta={};
  const recordDirector=(status)=>{if(!x.session)return;const a=x.session.stats;a.directorHistory=[...(a.directorHistory||[]),{status,stop:dmMeta.stop||'',model:dmMeta.model||'',output:dmMeta.output??null,max:dmMeta.max||0,blocks:dmMeta.blocks||[]}].slice(-40);};
  try{
    const out = await stream('You direct a realistic group chat between a user and several characters. Answer with JSON only.', [{role:'user', text:
`Group "${g.name}"${g.topic ? ' (' + g.topic + ')' : ''}. Characters: ${ms.map(c => c.name + (c.tag ? ' (' + c.tag + ')' : '')).join('; ')}.
${gc.dyn ? 'Group dynamic (Romanian): ' + gc.dyn + '\n' : ''}${rels ? 'Relationships between them (Romanian): ' + rels + '\n' : ''}Toward ${u}: ${gMeLines(gc, ms)}. Characters who care more answer ${u} more often and more warmly; when ${u} asks for help or has a problem, the ones with high "helps" reply first with concrete help, low ones may only react or stay silent.
Group tone: ${T.dir}.\n${giPrompt(g)}\n${gPresenceContext(gc)}\n${emContext(gc,ms)}
${x.spect?ms.map(c=>social172Pending(gc,c).length?c.name+": unanswered invitation; allow a natural reply if available.":"").filter(Boolean).join(" ")+ (social172Topic(gc)?" Repeated topic: "+social172Topic(gc)+"; allow natural transition.":""):""}
${(gc.rules || []).length ? 'Group rules set by ' + u + ' (Romanian), everyone follows them: ' + gc.rules.map(r => r.t).join('; ') + '\n' : ''}${lead ? `${u} LEADS this group. If ${u}'s last message asks the group or someone to DO something now (a task, a game, a round where each answers, a question for everyone, "each of you…", "Ana, sing…"), set "task" (Romanian, short and concrete: what exactly to do) and "who" ("all" or the names asked); everyone in "who" replies and does it, no refusing or dodging. If ${u} sets a standing rule for the group from now on ("from now on…", "no more…", "everyone always…"), set "rule" (Romanian, short). If ${u} cancels a rule, set "unrule" with that rule. Otherwise leave them null.\n` : ''}${gc.subj ? 'New topic set for the group (Romanian), they get into it naturally: ' + gc.subj + '\n' : ''}Recent messages:
${recent}
${human153Director(gc)}
${integrated154Context(gc,null)}
${autonomy155Context(gc,null)}
${x.spect ? 'The user is only watching silently now: the characters talk among themselves (answer each other, not the user); 1-' + T.max + ' replies.' : more ? 'The user wants the characters to keep talking among themselves now.' : 'The last message is from ' + u + '.'}${x.bomb ? ' The user just dropped big news: almost everyone reacts, most of them with text.' : ''}${mentioned.length ? ' The user addressed: ' + mentioned.map(c => c.name).join(', ') + ' (they reply first).' : ''}${toAll ? ' The user addressed everyone: most of them react (reply or emoji), but not necessarily all with text.' : ''}${photoAsk ? ' The user asked for a photo: decide who sends it ("photo": the names of who must be IN the photo, and "by": who sends it; a photo of several of them together is fine).' : ''}
${liv(g) && window.TaifasNatural ? natRankLine(g, gc, ms) : ''}Like a real group chat: usually 1-2 characters reply (at most ${T.max}; one may answer another character); others may only react with an emoji to a specific message, or just read it. Not everyone talks every time. Optionally one character may later write privately to ${u} about the group ("dm"), only when something juicy happened.
"dm": the name of ONE character who writes to the user privately (in their own private chat) right after this round: set it when the user asks someone to message them privately/directly (pick whoever would most plausibly do it), or when a character clearly has something to say only to the user; otherwise null. Whoever says in the group that they wrote or will write privately really does it.
JSON: {"actions":[{"name":"","do":"reply|react|seen","emoji":"","to":"author name of the message they react to"}],"photo":${photoAsk ? '{"names":[],"by":""}' : 'null'},"dm":null${lead ? ',"task":null,"who":"all","rule":null,"unrule":null' : ''}}`}], {groupSession:x.session, max:x.session?1400:lead ? 380 : 260, meta:dmMeta, aux:true, tag:'fundal'});
    if(!String(out||'').trim())throw new Error('director empty');
    const j = parseJSON(out), find = n => ms.find(x => pnorm(x.name) === pnorm(n) || pnorm(x.name.split(' ')[0]) === pnorm(String(n || '').split(' ')[0]));
    const acts = []; for(const a of Array.isArray(j.actions) ? j.actions : []){ const c = find(a && a.name); if(c && !acts.some(x => x.c === c)) acts.push({c, do:/react/.test(a.do) ? 'react' : /seen/.test(a.do) ? 'seen' : 'reply', emoji:G_REACT.find(e => e.replace(/\uFE0F/g, '') === String(a.emoji || '').replace(/\uFE0F/g, '')) || '❤️', to:String(a.to || '')}); }
    for(const c of mentioned.slice().reverse()){ const k = acts.findIndex(x => x.c === c); if(k >= 0) acts.splice(k, 1); acts.unshift({c, do:'reply'}); }
    // 9.67: ce a cerut liderul: toate cele numite (sau toate) răspund și fac asta, peste limita obișnuită de replici
    const task = lead && j.task && String(j.task).trim() ? faraLiniute(String(j.task)).trim().slice(0, 240) : '';
    let doers = [];
    if(task){ doers = /^(all|toate|toți|toti|everyone)$/i.test(String(j.who || 'all').trim()) || !j.who ? ms.slice() : (Array.isArray(j.who) ? j.who : String(j.who).split(/,|\bși\b|\band\b/)).map(n => find(String(n).trim())).filter(Boolean);
      if(!doers.length) doers = ms.slice();
      for(const c of doers.slice().reverse()){ const k = acts.findIndex(a => a.c === c); if(k >= 0) acts.splice(k, 1); acts.unshift({c, do:'reply'}); } }
    let n = 0; for(const a of acts) if(a.do === 'reply' && !doers.includes(a.c) && ++n > (x.bomb ? 3 : T.max)) a.do = 'seen';
    if(lead) gRuleApply(gc, j.rule, j.unrule);
    const ph = j.photo && typeof j.photo === 'object' ? {names:(Array.isArray(j.photo.names) ? j.photo.names : []).map(find).filter(Boolean).slice(0, 4), by:find(j.photo.by)} : null;
    if(acts.some(a => a.do === 'reply') || ph){recordDirector('decizie acceptată');return {acts, photo:ph, dm:find(j.dm), task, doers};}
  }catch(e){if(geStopError(e)||e.http){recordDirector('eroare furnizor');throw e;}}
  recordDirector('fallback local');
  if(x.spect&&!mentioned.length&&!toAll){const local=lwLocalDirector(g,gc,ms);if(local)return {...local,photo:null,dm:null};}
  const natRows = liv(g) && window.TaifasNatural ? natRank(g, gc, ms) : null;   // 17.5: fallback după relevanță, nu la întâmplare
  const pick = mentioned.length ? mentioned : toAll ? ms.slice(0, 3) : natRows ? window.TaifasNatural.pick(natRows) : ms.slice().sort(() => Math.random() - .5).slice(0, Math.random() < .5 ? 1 : 2);
  return {acts:pick.map(c => ({c, do:'reply'})).concat(ms.filter(c => !pick.includes(c)).map(c => ({c, do:'seen'}))), photo:null, dm:null};
}
/* 9.61: cache comun în grup. Înainte, fiecare personaj avea alt prompt de sistem și istoricul văzut altfel (mesajele lui ca „assistant”),
   iar reacțiile noi rescriau mesajele vechi, deci fiecare replică rescria tot în cache. Acum:
   (1) `gSharedSys`: un singur prompt pentru tot grupul (cine e fiecare, ce știe fiecare despre tine, cum se cunosc, tonul, regulile): la fel pentru toate;
   (2) `gTranscript`: conversația, la fel pentru toate, câte un bloc pe mesaj (fără reacții), cu punctul de cache la final;
   (3) `gTurn`: ce diferă de la una la alta (cine scrie acum, relațiile de acum, ce simte pentru tine, reacțiile recente, ce știe doar din privat),
   după punctul de cache, deci nu strică nimic. */
/* 9.67: regulile grupului (gc.rules = [{t, ts}]): puse de tine („de acum…”, „nimeni nu mai…”), prin regizor sau din meniu (📌);
   intră în rândul fiecărei personaje și în „cât ai lipsit”; cel mult 8. */
function gRuleApply(gc, rule, unrule){
  if(!gc) return;
  const cl = v => faraLiniute(String(v || '')).replace(/[„”"]/g, '').trim().slice(0, 160);
  const r = cl(rule), ur = cl(unrule); gc.rules = gc.rules || [];
  if(ur){ const k = gc.rules.findIndex(x => pnorm(x.t).includes(pnorm(ur).slice(0, 24)) || pnorm(ur).includes(pnorm(x.t).slice(0, 24))); if(k >= 0){ const old = gc.rules.splice(k, 1)[0]; gc.msgs.push({id:uid(), role:'sys', text:'📌 Regula „' + old.t + '” nu mai e', ts:Date.now()}); } }
  if(r && r.length > 3 && !gc.rules.some(x => pnorm(x.t) === pnorm(r))){ gc.rules.push({t:r, ts:Date.now()}); gc.rules = gc.rules.slice(-8); gc.msgs.push({id:uid(), role:'sys', text:'📌 Regulă nouă: ' + r, ts:Date.now()}); }
}
function gRulesSheet(){
  if(!grp || !gchat) return;
  const g = grp, gc = gchat, list = () => (gc.rules || []).map((r, k) => `<li><span>${esc(r.t)}</span><button type="button" data-rx="${k}" aria-label="Șterge">✕</button></li>`).join('') || '<li><span style="color:var(--tx3)">Nicio regulă încă. Le poți scrie aici sau direct în grup („de acum…”).</span></li>';
  openSheet(`<h4>📌 Regulile grupului</h4><div class="pad">
    <ul class="facts" id="grRules">${list()}</ul>
    <div class="addfact"><input id="grRuleIn" maxlength="160" placeholder="ex. de acum vorbim doar în engleză"><button class="btn sm" id="grRuleAdd">＋</button></div>
    <p class="hint">${g.lead !== false ? '👑 Tu conduci grupul: ce ceri în grup se face, iar regulile spuse acolo („de acum…”) apar singure aici.' : 'Pornește „👑 Tu conduci grupul” din 👥 ca regulile spuse în grup să apară singure aici.'}</p></div>`);
  const redraw = () => { $('#grRules').innerHTML = list(); };
  $('#grRules').onclick = async e => { const b = e.target.closest('[data-rx]'); if(!b) return; const old = gc.rules.splice(+b.dataset.rx, 1)[0]; if(old) gc.msgs.push({id:uid(), role:'sys', text:'📌 Regula „' + old.t + '” nu mai e', ts:Date.now()}); await gSave(g, gc); redraw(); if(grp === g) renderGroup(); };
  $('#grRuleAdd').onclick = async () => { const v = $('#grRuleIn').value.trim(); if(!v) return; gRuleApply(gc, v); $('#grRuleIn').value = ''; await gSave(g, gc); redraw(); if(grp === g) renderGroup(); };
}
/* 17.24: cu prompturi master lungi, instrucțiunile comune ar purta fișele tuturor la fiecare replică. Peste prag, acolo rămâne doar
   un rezumat, iar promptul întreg îl primește personajul care vorbește (gTurn). Sub prag, ca înainte. */
const G_CAST_MAX = 24000;
const gLongCast = g => gMembers(g).reduce((n, c) => n + String(c.persona || '').length, 0) > G_CAST_MAX;
// scurta descriere pentru regizor și viața grupului: un prompt importat începe des cu titluri, deci eticheta vine prima
const briefOf = (c, n) => (c.promptSig && c.tag ? c.tag + '. ' + String(c.persona || '') : String(c.persona || c.tag || '')).slice(0, n);
const PROMPT_IN_GROUP = 'Fișa spune cine ești și cum te porți. Aici ești într-un grup: regulile de format ale grupului de mai sus rămân valabile, iar detaliile din fișă nu le reciți.';
function gSharedSys(g, gc = gchat, speaker = null){
  const longCast = !speaker && gLongCast(g);
  const u = S.userName.trim() || 'utilizatorul', ms = gMembers(g), T = gTone(g);
  const pairs = []; for(let a = 0; a < ms.length; a++) for(let b = a + 1; b < ms.length; b++){ const how = relBetween(ms[a], ms[b]); const v=gc.giCloseness?.[pairKey(ms[a].id,ms[b].id)]; pairs.push(`- ${ms[a].name} și ${ms[b].name}: ${how ? 'se cunosc: ' + how : 'se cunosc din grupul ăsta'}${v!=null ? '; apropiere permanentă '+v+'/100' : ''}`); }
  return [
    `Scrii replici într-o conversație de grup pe telefon între ${u} și personajele: ${ms.map(c => c.name).join(', ')}. La fiecare cerere afli ce personaj ești acum; scrii DOAR replica acelui personaj, în stilul lui, și rămâi mereu în personaj. Nu spui că ești un AI.`,
    giPrompt(g),
    ...ms.map(c => { const facts = ''; 
      return [`## ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}${c.city ? ', din ' + c.city : ''}`, !speaker && c.persona && `Cine e: ${longCast ? briefOf(c, 500) : c.persona}`, !speaker && c.speech && `Cum vorbește: ${c.speech}`, !speaker && !c.aspect && infShort(c) && `Cum arată: ${infShort(c)}`, !speaker && c.aspect && `Cum arată: ${String(c.aspect).slice(0, 700)}`,
        `Relația cu ${u}: ${relIn(gc, c).name}. ${liv(g) ? String(relIn(gc, c).how || '').replace(/;?\s*pui întrebări[^.;]*/gi, '').trim() : relIn(gc, c).how}.`,
        g.communityKey && window.TaifasCommunity?.canon?.(c, 'group'), g.factoryKey && window.TaifasFabrica?.canon?.(c, 'group'), facts && `Ce știe ${c.name} despre ${u} (din conversațiile lor):\n${facts}`].filter(Boolean).join('\n'); }),
    `## Grupul „${g.name}”${g.topic ? ' (' + g.topic + ')' : ''}: cum se cunosc între ele\n${pairs.join('\n') || '-'}\nSe vorbesc ca oameni care se știu: pe nume (sau cum se alintă), știu cum e fiecare, fac aluzie la ce au trăit împreună; nu vă prezentați și nu vă întrebați lucruri pe care le-ați ști deja.`,
    T.sys && `## Tonul grupului\n${T.sys}`,
    `## Reguli în grup
- Scrii DOAR replica personajului cerut. Nu scrii ce spun ${u} sau ceilalți și nu începi cu numele personajului.
- E un chat de grup pe telefon: ${liv(g) ? 'viu, în română naturală; lungimea variază de la o vorbă la câteva propoziții, după personaj și moment' : 'scurt, viu, în română naturală'}, cu stilul personajului (nu seamănă cu ceilalți la vorbă). Poate să-i răspundă lui ${u} sau celorlalți${liv(g) ? '' : ', pe nume'}; poate fi de acord sau nu, glumi, tachina${liv(g) ? ', continua ideea altcuiva sau reacționa la poza altcuiva' : ', întreba'}. Nu repeta ce a zis altcineva.
- Dacă vrei să trimiți 2-3 mesaje scurte la rând, ca pe chat, separă-le cu un rând care conține doar //. De cele mai multe ori un singur mesaj.
- ${liv(g) ? 'Fiecare bulă' : 'Fiecare bulă are 1-3 propoziții și'} se termină cu propoziția încheiată; scrii doar replica personajului cerut, niciodată și replicile celorlalte.
- Când răspunzi la un mesaj mai vechi din grup (nu la ultimul), începe cu [re: primele 3-6 cuvinte exacte din mesajul acela].
- Acțiuni foarte rar și scurt între *asteriscuri*. Fără liniuțe lungi, fără formule de asistent.
- Ce a aflat un personaj doar din discuțiile private cu ${u} rămâne între ei: nu spune asta în grup și nu lasă să se înțeleagă; celelalte nu știu ce vorbește ${u} cu fiecare între patru ochi.
- Dacă ${u} îți cere o poză sau chiar se potrivește (rar), poți spune că trimiți una; aplicația o face.`
   ,speaker && `## Profil activ: ${speaker.name}\n${speaker.persona||''}\nCum vorbește: ${speaker.speech||''}\nCum arată: ${String(speaker.aspect||'').slice(0,700)}${speaker.promptSig?'\n'+PROMPT_IN_GROUP:''}`].filter(Boolean).join('\n\n');
}
const gLineT = m => m.role === 'sys' ? '— ' + m.text + ' —' : `${gName(m)}${m.bomb ? ' (veste mare)' : ''}: ${m.re ? '(răspunde la ' + m.re.name + ': „' + m.re.text.slice(0, 80) + '”) ' : ''}${m.img ? (m.scene ? '[poză: ' + String(m.scene).replace(/\s+/g, ' ').slice(0, 110) + '] ' : '[poză] ') : ''}${m.text || ''}`;   // 17.5: ceilalți știu ce e în poză, ca să poată reacționa la ea
// conversația grupului, la fel pentru toate personajele: câte un bloc pe mesaj; fereastra se mută din 20 în 20 (9.51)
function gTranscript(gc = gchat, compact=false){
  const valid=gc.msgs.filter(m=>!m.err&&(m.role!=="sys"||m.evn)&&(m.text||m.img));
  const n=valid.length, from=compact?Math.max(0,n-10):Math.floor(Math.max(0,n-20)/20)*20;   // 17.65: începutul se mută la 20 de mesaje, nu la 10 (fiecare mutare se plătește)
  const lines=valid.slice(from).map(gLineT);
  return ['Conversația din grup până acum (cele mai noi la final):', ...(lines.length ? lines : ['(grupul abia începe, încă nu a scris nimeni)'])];
}
// ce diferă pentru personajul care scrie acum (după punctul de cache)
function gTurn(c, g, gc = gchat, x = {}){
  const NAT = liv(g) && window.TaifasNatural, nc = t => NAT && typeof t === 'string' ? NAT.calm(t) : t;   // 17.5: Viața la Bloc
  const u = S.userName.trim() || 'utilizatorul', others = gMembers(g).filter(o => o.id !== c.id), m = gMeOf(gc, c), pn = c.grpNote;
  const rels = others.map(o => { const r = gRelOf(gc, c, o); return `- ${o.name}${r ? '. Acum: ' + r.t + '.' : ': nimic deosebit acum.'}`; }).join('\n');
  const recent = gc.msgs.slice(-8).filter(q => q.reacts && Object.keys(q.reacts).length).map(q => `„${plain(q.text || '[poză]').slice(0, 50)}” (${gName(q)}): ${Object.entries(q.reacts).map(([id, e]) => (id === 'me' ? u : (charById(id) || {}).name) + ' ' + e).join(', ')}`).join('\n');
  return [
    `--- Acum e rândul tău. Ești ${c.name}.`,
    !x.session && c.persona && gLongCast(g) && `## Fișa ta completă\n${c.persona}\n${PROMPT_IN_GROUP}`,
    
    nc(gPresenceContext(gc,!!x.session)),
    x.session && `Use ${giLength(x.session)<=320?"one concise natural message":"one or two natural messages"}. If the last exchange has resolved its question, introduce a different relevant topic from your own routine; do not force a topic change during an open question.`,
    x.spect && `Avoid exhausted topics and repeated wording: ${lwTopics(gc).join(", ")}. ${x.session?.recovery?"Choose a genuinely new angle or topic; do not paraphrase previous messages.":""}` ,
    nc(life8Context(gc,Date.now(),c)),
    nc(deep151Context(gc,c)),
    nc(life152Context(gc,c)),
    nc(human153Context(gc,c,x)),
    nc(integrated154Context(gc,c,x)),
    nc(autonomy155Context(gc,c)),
    nc(emContext(gc,[c])),
    nc(social17Context(gc,c,gMembers(g))),
    nc(unpContext(gc,c,gMembers(g))),
    nc(lwContext(gc,gMembers(g))),
    `## Tu și celelalte, acum\n${rels || '-'}`,
    `## Ce simți pentru ${u}, aici\n${gCareWord(m.care)} (${m.care}/100).${m.why ? ' De ce: ' + m.why + '.' : ''}\nCât îl ajuți: ${gHelpWord(m.help)} (${m.help}/100). Când ${u} cere ajutor sau are o problemă, asta decide cât de repede și cât de concret sari (sau nu). Arată asta prin fapte și ton, nu spunând cifrele.`,
    pn && (pn.mood || pn.carry || (pn.others || []).length || (pn.secrets || []).length) && `## Din discuțiile tale private cu ${u} (doar tu știi asta)\n${pn.mood ? 'Cum ești acum cu el: ' + pn.mood + '\n' : ''}${(pn.others || []).length ? 'Ce i-ai zis în privat despre celelalte: ' + pn.others.map(o => o.name + ': ' + o.t).join('; ') + '\n' : ''}${pn.carry ? 'Poți face aluzie firesc, fără să explici: ' + pn.carry + '\n' : ''}${(pn.secrets || []).length ? 'NU spui în grup și nu lași să se înțeleagă: ' + pn.secrets.join('; ') + '\n' : ''}Se simte în ton și în cum îi răspunzi (mai caldă, mai rece, complice), nu povestești conversația privată.`,
    gc && (gc.rules || []).length && `## Regulile grupului (stabilite de ${u}; le respecți mereu)\n${gc.rules.map(r => '- ' + r.t).join('\n')}`,   // 9.67
    x.task && `## Ce a cerut ${u} acum (el conduce grupul)\n${x.task}\nFă asta acum, în replica ta, concret și complet: nu doar promiți, nu comentezi și nu amâni. Dacă e un joc sau o rundă, joacă-ți rândul; dacă e o întrebare pentru toate, răspunde-i tu, cu răspunsul tău.`,
    gc && gc.dyn && `## Dinamica grupului acum\n${gc.dyn}`,
    gc && gc.subj && `## Subiectul nou din grup\n${gc.subj} (intrați în el firesc, fiecare cu părerea ei)`,
    recent && `## Reacții recente\n${recent}`,
    x.regen && `## Altă variantă\n${u} a cerut o altă replică în locul celei de mai jos. Scrie alta, pentru același moment din conversație: alt conținut sau alt unghi, nu o reformulare.\nVarianta respinsă: „${x.regen}”`,
    lgNote(g, gc, [c]) && `## Ce s-a întâmplat până acum\n${lgNote(g, gc, [c])}`, motifNote(gc, [c]) && `## Fără\n${motifNote(gc, [c])}`,   // 17.56
    groupFirNote(gc, [c]) && `## Firul discuției\n${groupFirNote(gc, [c])}`,   // 17.55
    x.followup && `## Continuare directă\n${x.followup} tocmai ți s-a adresat. Răspunde-i firesc la ultima replică, fără să repeți salutul sau ideile deja spuse.`,
    `Nu presupune prezența fizică împreună dacă scena nu o stabilește. Evită repetarea salutului și a ideilor celorlalte.`,
    x.spect && `## Acum\n${u} doar citește. Vorbiți între voi: răspunde-le celorlalte, pe nume; nu cere răspunsul lui ${u} și nu redirecționa conversația către el. Schimbă subiectul când se epuizează.`,
    NAT && natTurn(c, g, gc, x),
    `Scrie acum DOAR replica lui ${c.name}, fără „${c.name}:” în față. ${x.session?"Text simplu, fără JSON, fără explicații sau etichete de vorbitor.":""}`
  ].filter(Boolean).join('\n\n');
}
/* 17.5: blocul „Cum scrii acum” — lungimea țintă și ghidajul calculat din replicile reale ale personajului (conversation-core.js).
   Se păstrează în gc.giTrace.turns pentru inspectoare. */
function natTurn(c, g, gc, x = {}){
  const N = window.TaifasNatural; if(!N) return '';
  const lastU = [...(gc.msgs || [])].reverse().find(m => m.role === 'user' && m.text);
  const lastAny = [...(gc.msgs || [])].reverse().find(m => m.role !== 'sys' && !m.err && m.text);
  const addressed = !!(x.task || x.followup || (lastU && lastAny === lastU && gMentioned(lastU.text, gMembers(g), true).includes(c)));
  const toGroup = !addressed && !!lastU && lastAny === lastU && !x.spect;   // 17.44: ai scris în grup: ție ți se răspunde
  const b = N.turnBlock(c, gc.msgs, S.userName, {addressed, toGroup, question:!!(lastAny && N.endsQ(lastAny.text)), followup:!!x.followup});
  const life = [window.TaifasCommunity?.residentContext?.(c.id), g.factoryKey && window.TaifasFabrica?.staffContext?.(c.id, g)].filter(Boolean).join('\n- ');   // 17.7: starea proprie și ce simte pentru utilizator, fără fapte private
  const tr = gc.giTrace ||= {}; (tr.turns ||= {})[c.id] = {name:c.name, length:b.length, guard:b.guard, addressed, ts:Date.now()};
  return b.text + (life ? '\n- ' + life : '');
}
// ce primește un personaj, întreg (pentru teste și depanare)
function groupSystem(c, g, gc = gchat, x = {}){ return gSharedSys(g, gc) + '\n\n' + gTurn(c, g, gc, x); }
function gContext(c, gc = gchat, x = {}, g = grp){
  const parts = gTranscript(gc,!!x.session);
  if(x.session) return [{role:"user",parts:[...parts,gTurn(c,g,gc,x)]}];
  return [{role:'user', parts:[...parts, gTurn(c, g, gc, x)], _cacheAt:parts.length - 1}];
}
// (3) [re: …] → mesajul din grup citat
function gFindQuoted(frag, beforeIdx, gc = gchat){
  const norm = x => pnorm(x), f = norm(frag); if(f.length < 3) return null;
  const list = gc.msgs.slice(Math.max(0, beforeIdx - 20), beforeIdx).filter(m => m.text && m.role !== 'sys');
  let best = null, bs = 0;
  for(const m of list){ const t = norm(plain(m.text)); let sc = t.includes(f) ? 1 : 0; if(!sc){ const fw = f.split(' '), tw = new Set(t.split(' ')); sc = fw.filter(w => tw.has(w)).length / fw.length * .9; } if(sc >= bs && sc > 0){ bs = sc; best = m; } }
  return best && bs >= .6 ? {id:best.id, name:gName(best), text:plain(best.text).slice(0, 140)} : null;
}
async function gSend(bomb){
  const t = $('#gInp').value.trim(); if(!t || !grp) return;
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  if(gSpect){ if(gbusy) gbusy.abort(); gSpectStop(true); }
  $('#gInp').value = ''; $('#gInp').style.height = '';
  if(grp.evId) window.TaifasEv?.beforeSend(grp);
  const m = {id:uid(), role:'user', text:t, ts:Date.now()}; if(gReply){ m.re = gReply; gReply = null; $('#gReplyBar').hidden = true; }
  if(bomb) m.bomb = true;
  gchat.msgs.push(m); emObserve(gchat,m,gMembers(grp),grp); await gSave(); renderGroup(true);
  // 9.48: dacă încă scriu, mesajul tău intră la coadă și primește răspuns imediat după (înainte se pierdea)
  if(gbusy){ const prev=gbusy.again; gbusy.again = {text:prev && prev.g===grp ? prev.text+'\n'+t : t, bomb:!!bomb || !!prev?.bomb, g:grp, gc:gchat}; return; }
  await gRespond(t, false, false, {bomb:!!bomb});
}
const gWait = (ms, ac, g) => S.typeReal === 'off' ? Promise.resolve() : naps(ms * gTone(g || grp).pace, ac.signal);
async function gRespond(text, more, forcePhoto, x = {}){
  if(!grp || gbusy) return;
  const g = grp, gc = gchat; window.TaifasCommunity?.activate(g,text,gc); if(g.evId) window.TaifasEv?.activate(g, text, gc); const ms = gMembers(g); if(!ms.length){ toast('Grupul nu mai are personaje. Adaugă-le din meniul grupului (👥).', 4000); return; }
  if(gListenOnly(text)) x={...x,spect:true};
  if(text && !x.spect) vbGrup(g, gc, ms);   // 17.68
  const session=x.session; const budget=session?session.left:(x.spect?12:Infinity);
  const ac = new AbortController(); gbusy = ac; ac.typing = []; ac.g = g;
  if(gBusyP.know[g.id]){ ac.typing = ms.slice(0, 1); renderGroup(); await gBusyP.know[g.id].catch(e => jErr(e,'gRespond')); }   // 9.58: întâi află cum se cunosc
  await lgLoad(); if(!x.spect){ const prev = gBusyP.priv[g.id]; ac.typing = ms.slice(0, 1); renderGroup(); if(prev) await Promise.race([prev, sleep(25e3)]).catch(e => jErr(e,'gRespond')); await Promise.race([gPrivSync(g), sleep(25e3)]).catch(e => jErr(e,'gRespond')); }
  if(g.communityRoster && !g.evId && text && !x.spect){ const first = lgPick(g, text), rest = ms.filter(c => !first.includes(c)); if(first.some(c => !ms.includes(c))){ ms.splice(0, ms.length, ...first, ...rest.slice(0, Math.max(0, ms.length - first.length))); g.members = ms.map(c => c.id); } }   // 17.56: „cine n-a primit?”: intră în rundă cei care chiar n-au primit
   // 9.61: dacă tocmai ai vorbit cu una în privat (fără schimbări: doar o citire locală)
  const lastU = [...gc.msgs].reverse().find(m => m.role === 'user');
  const push = msg => { gc.msgs.push(msg); if(!gViewing(g) && msg.role === 'ai'){ g.unread = (g.unread || 0) + 1; } };   // 9.48: răspunsurile ajung în grupul lor, chiar dacă ai ieșit
  const photoAsk = forcePhoto || (!!text && S.imgProv !== 'none' && photoWant(text, gc.msgs.slice(-4, -1).some(m => m.img)) === 'da');
  try{
    const named = text ? gMentioned(text, ms, true) : [];   // 9.57: numele pomenite au prioritate față de „toți”
    const toAll = !!text && ((!named.length && G_ALL.test(text)) || !!x.bomb), mentioned = toAll ? [] : named;   // „fetelor”: pentru toate, dar nu e obligatoriu să răspundă toate
    const eligible=session&&!photoAsk?life161Eligible(gc,ms):ms;
    if(session&&!eligible.length){session.failure='toate personajele se odihnesc';session.fatal=true;session.pending=null;return;}
    const pending=session?.pending && eligible.find(c=>c.id===session.pending);
    const localPlan = session && !pending && !photoAsk && session.left % 4 !== 0 ? {acts:[{c:giSpeaker(eligible,gc,(lwLocalDirector(g,gc,eligible)?.acts||[]).map(a=>a.c)),do:'reply'}],local:true} : null;
    const recovery=session?.recovery && !pending ? eligible.filter(c=>c.id!==session.failedCid).sort((a,b)=>gc.msgs.slice(-12).filter(m=>m.cid===a.id).length-gc.msgs.slice(-12).filter(m=>m.cid===b.id).length)[0]:null;
    // 17.44: runda întreagă, gândită o singură dată (app-scena.js); drumul de dinainte rămâne pentru poze și când scena nu iese
    const scT0 = Date.now(); let scene = null;
    if(gSceneOn(g) && !photoAsk){
      const q = session && session.queue, li = gc.msgs[gc.msgs.length - 1];
      if(q && q.length && session.qAt === (li && li.id) && life161Eligible(gc, [q[0].c]).length) scene = {acts:[{c:q[0].c, do:'reply', line:q[0]}], lines:[q[0]], left:q.slice(1), dm:null, photo:null};
      else{ const top = natRank(g, gc, eligible); ac.typing = [mentioned[0] || (top && top[0].c) || eligible[0]]; if(grp === g) renderGroup();
        scene = await gScene(g, gc, eligible, {user:text && !x.spect ? text : '', toAll, mentioned, x, session, signal:ac.signal, n:session ? Math.min(4, session.left) : 0}).catch(e => { if(e.name === 'AbortError' || geStopError(e) || e.http) throw e; jErr(e, 'gScene'); return null; });
        if(scene && session){ scene.left = scene.lines.slice(1); scene.acts = scene.acts.filter(a => a.do !== 'reply' || a.line === scene.lines[0]); } }
    }
    if(!scene && x.vorba) x = {...x, task:vbGrupAsk(x.vorba, S.userName.trim() || 'utilizatorul')};   // 17.68
    const plan = scene || (x.vorba ? {acts:ms.filter(c => c.id === x.vorba.cid).map(c => ({c, do:'reply'}))} : recovery ? {acts:[{c:recovery,do:"reply"}]} : pending ? {acts:[{c:pending,do:"reply"}]} : localPlan || await gDirector(g, eligible, more, mentioned, photoAsk, toAll, gc, x));
    gc.giTrace={ts:Date.now(),selected:plan.acts.filter(a=>a.do==="reply").map(a=>a.c.name),source:scene?"scena":pending?"checkpoint":localPlan?"local-diversity":"director",reasons:gc.giTrace?.reasons,turns:{},silent:[], ...(scene && scene.sens ? {sens:scene.sens, adds:scene.lines.map(l => l.c.name + ': ' + l.adds), echo:scene.echo, retry:scene.why || ''} : {})};
    if(liv(g) || scene) gc.scLog = [...(gc.scLog || []), {ts:Date.now(), via:gc.giTrace.source, sens:scene && scene.sens || '', adds:scene && scene.sens != null ? scene.lines.map(l => l.c.name.split(' ')[0] + ': ' + l.adds) : [], why:scene && scene.why || '', fir:scene && gc.fir ? [gc.fir.s, gc.fir.d && 'deschis: ' + gc.fir.d].filter(Boolean).join('; ') : ''}].slice(-10);   // 17.5: motivele selecției rămân pentru inspector
    if(plan.task) x = {...x, task:plan.task};   // 9.67: ce a cerut liderul ajunge în rândul fiecăreia care o face
    if(gc.msgs.length && gc.msgs[gc.msgs.length - 1].role === 'sys' && /^📌/.test(gc.msgs[gc.msgs.length - 1].text)){ await gSave(g, gc); if(grp === g) renderGroup(); }   // regulă nouă / scoasă
    if(lastU && !more) lastU.seen = ms.map(c => c.id);   // (2) „văzut de …”
    // reacțiile vin repede, înaintea răspunsurilor
    for(const a of plan.acts.filter(x => x.do === 'react').slice(0,Math.ceil(ms.length*giSettings(g).reactions/100))){
      const to = pnorm(a.to), toF = to.split(' ')[0], isTo = m => { const n = pnorm(gName(m)); return !!to && (n === to || n.split(' ')[0] === toF || (m.role === 'user' && /^(tu|you|user|utilizatorul)$/.test(to))); };
      const tgt = [...gc.msgs].reverse().find(m => m.role !== 'sys' && !m.err && !(m.role === 'ai' && m.cid === a.c.id) && isTo(m)) || (more ? [...gc.msgs].reverse().find(m => m.role === 'ai' && m.cid !== a.c.id && !m.err) : lastU);   // 9.57: prenumele ajunge; nu reacționează la propriul mesaj
      if(tgt){ tgt.reacts = tgt.reacts || {}; tgt.reacts[a.c.id] = a.emoji; }
    }
    if(plan.acts.some(x => x.do === 'react')){ await gSave(g, gc); if(grp === g) renderGroup(); await gWait(500, ac, g); }
    const replA = plan.acts.filter(x => x.do === 'reply' && eligible.some(c=>c.id===x.c.id)), repl = replA.map(x => x.c);
    let photo = photoAsk ? (plan.photo && (plan.photo.names.length || plan.photo.by) ? plan.photo : null) : null;
    if(photoAsk && !photo){ const who = G_ALL.test(text || '') || forcePhoto ? ms.slice(0, 4) : (mentioned.length ? mentioned.slice(0, 1) : repl.slice(0, 1)); photo = {names:who, by:who[0]}; }
    if(photo && !photo.by) photo.by = photo.names[0] || repl[0] || ms[0];
    if(photo && !photo.names.length) photo.names = [photo.by];
    if(photo && photo.by && !repl.includes(photo.by)) repl.push(photo.by);
    let extraReplies=0; const followups=new Map();
    for(let k = 0; k < repl.length && k < budget; k++){
      const c = repl[k];
      if(session&&!photoAsk&&!life161Eligible(gc,[c]).length)continue;
      if(session && (gSpect!==session || session.left<=0 || document.hidden)) break;
      if(session){ session.pending=c.id; }
      if(ac.signal.aborted || gc.dead) break;
      ac.typing = [c]; if(grp === g) renderGroup();
      const line = scene ? replA[k].line : null, t0 = line && k === 0 && !(session && scene.sens == null) ? scT0 : Date.now(); let out = '';
      const eco = !line && (gEco(k, c, text, more, x, mentioned, photo, gc) || (!!session && !photoAsk && !x.task && !x.bomb && mixLvl(c)!=="off" && S.aux!=="off" && !auxBroken));   // 9.60: amestecul și în grup
      const meta = line ? {stop:'end_turn', ...(scene.meta || {})} : {};   // 9.65: aflăm dacă răspunsul s-a oprit la limită (înainte: mesajul tăiat intra în grup așa, chiar la jumătatea unui cuvânt)
      if(line) out = (line.re ? `[re: ${line.re}] ` : '') + line.text;
      const actualSys=line ? '' : gSharedSys(g,gc,session?c:null), actualMsgs=line ? [] : gContext(c,gc,{...x,followup:followups.get(k)},g);
      if(!line && !session && liv(g)){gc.economyLast ||= {};gc.economyLast.context={system:giBytes(actualSys),history:giBytes(actualMsgs),blocks:[giBytes(actualSys)],model:"model configurat",max:800,cache:true};}
      if(!line) try{ out = await stream(actualSys, actualMsgs, {max:session?giLength(session):800, signal:ac.signal, cid:c.id, tag:'grup', conv:true, cold:true, eco, meta, groupSession:session}); }   // 9.61: prompt și transcriere comune, cache comun   // 9.51: cache pe 5 min (fișa + istoricul grupului), citit la 5% din preț
      catch(e){ if(geStopError(e)){throw e;} if(e.name === 'AbortError') break; if(session){session.failure=giProviderDiag(session,e,c,meta);session.fatal=true;break;} push({id:uid(), role:'ai', cid:c.id, name:c.name, text:'', err:e.message || 'Eroare', ts:Date.now()}); break; }   // 9.57: și eroarea apare la necitite
      let {parts, re} = gParse(out, c, ms, gc, meta, gc.msgs.length);
      if((liv(g) || line) && window.TaifasNatural && !session){ if(window.TaifasNatural.silent(out) || !parts.length){ parts = []; ((gc.giTrace ||= {}).silent ||= []).push(c.name); } else parts = window.TaifasNatural.post(parts, c); }   // 17.5: tăcere voită; emoji scoase doar dacă profilul le interzice
      if(session && meta.stop && !["end_turn","stop_sequence"].includes(meta.stop)) parts=giCompleteParts(parts);
      if(session) session.pending=null;
      if(session){session.stats.response={speaker:c.name,model:meta.model,max:meta.max,blocks:meta.blocks,output:meta.output,stop:meta.stop||'necunoscut',chars:String(out||'').length,parts:parts.length,reason:!String(out||'').trim()?'răspuns gol':!parts.length?'parser fără text utilizabil':'text acceptat',retry:session.recovery||0};giRecordResponse(session);}
      if(!session && liv(g)){const t=gc.economyLast ||= {};t.response={speaker:c.name,model:meta.model||"model configurat",max:meta.max||800,stop:meta.stop||"necunoscut",chars:String(out||"").length,parts:parts.length,reason:parts.length?"text acceptat":"fără text",retry:0};t.responseHistory=[...(t.responseHistory||[]),{...t.response,ts:Date.now()}].slice(-40);}
      if(session && !parts.length){session.failure=session.stats.response.reason+' ('+session.stats.response.stop+')';session.failedCid=c.id;break;}
      if(x.spect && geDuplicate(parts.join(" "),gc)){gc.giTrace={...gc.giTrace,duplicate:c.name};if(session){session.failure="replică repetitivă";session.failedCid=c.id;}continue;}
      for(let p = 0; p < parts.length; p++){
        if(ac.signal.aborted || gc.dead) break;
        const waitMs = p ? Math.min(2600, 500 + parts[p].length * 45) : Math.max(0, typeMs({text:parts[p]}) - (Date.now() - t0));
        await gWait(waitMs, ac, g);
        if(gc.dead || ac.signal.aborted || (session && gSpect!==session)) break;
        const msg = {id:uid(), role:'ai', cid:c.id, name:c.name, text:parts[p], ts:Date.now()}; if(!g.evId) motifSee(c, msg.text, msg.ts); if(p === 0 && re) msg.re = re; if(p === 0 && x.task) msg.task = x.task; if(p === 0 && x.spect) msg.spect = true; if(session ? /haiku/i.test(session.stats.context?.model||'') : eco) msg.eco = true;
        if(session && p===0){session.left--;session.failure=null;} push(msg); emObserve(gc,msg,ms,g); await gSave(g, gc); if(grp === g) renderGroup();
        if(!x.spect && gDmPromise(g, c, parts[p], gUserLast(gc), line)) (ac.dmBy = ac.dmBy || new Set()).add(c.id);   // 17.11: orice formă („ți-am scris pe privat”, „îți dau mesaj”…) → mesajul chiar ajunge   // 9.58: „îți scriu în privat” → chiar îți scrie
        if(navigator.vibrate && !document.hidden) try{ navigator.vibrate(8); }catch(e){jErr(e,'gRespond');}
      }
      if(session && line){ session.queue = scene.left || []; session.qAt = (gc.msgs[gc.msgs.length - 1] || {}).id; }
      if(!line && !ac.signal.aborted && !gc.dead && !x.task && !photoAsk && giSettings(g).interaction >= 50){
        const targets=gAddressTargets(parts,c,ms,g).filter(o=>!session||photoAsk||life161Eligible(gc,[o]).length);
        if(session && targets.length>1){const next=giSpeaker(ms.filter(o=>o.id!==c.id),gc,targets);if(next&&targets.includes(next))targets.sort((a,b)=>Number(b.id===next.id)-Number(a.id===next.id));}
        const limit=Math.min(6,Math.ceil(giSettings(g).initiative*6/100));
        const added=gFollowup(repl,k,targets,extraReplies,limit);
        if(added) extraReplies++;
        if(targets.some(o=>o.id===repl[k+1]?.id)) followups.set(k+1,c.name);
      }
      ac.typing = [];
      if(photo && c === photo.by && g.communityKey && window.TaifasCommunity?.visitPhotoRedirect?.(photo)) photo = null;   // 17.3: poza din vizită pleacă doar în privat
      if(photo && c === photo.by && !ac.signal.aborted){ ac.typing = [c]; ac.photo = true; if(grp === g) renderGroup(); await gPhoto(g, photo, ac.signal, gc).catch(e => { if(e.name !== 'AbortError') gc.msgs.push({id:uid(), role:'ai', cid:c.id, text:'', err:'Poza n-a mers: ' + (e.message || 'eroare'), ts:Date.now()}); }); ac.photo = false; ac.typing = []; await gSave(g, gc); photo = null; }
      if(k + 1 < repl.length && k+1<budget) await gWait(650 + Math.random() * 1450, ac, g);
    }
    if(!ac.signal.aborted && !gc.dead){
      gc.dynN = (gc.dynN || 0) + 1;
      if(!x.spect && gc.dynN >= 4){ gc.dynN = 0; gDyn(g, gc).catch(e => jErr(e,'gRespond')); }   // (4) + (9) + 9.48 (5)
      const ask = gUserLast(gc), asked = DM_ASK.test(ask) && gc.msgs.slice(-12).some(m => m.role === 'user' && m.text && String(m.text).slice(0, 300) === ask);
      if(!x.spect && asked && !(ac.dmBy && ac.dmBy.size)){   // 17.11: i-ai cerut cuiva să-ți scrie în privat și niciunul n-a promis: unul chiar îți scrie
        const who = plan.dm || repl[0]; if(who) gDmQueue(g, who, {req:ask, due:Date.now() + (S.typeReal === 'off' ? 1500 : 8e3 + Math.random() * 12e3)});
      } else if(!x.spect && !(ac.dmBy && ac.dmBy.size) && (plan.dm || (Math.random() < .12 && repl.length >= 2))) setTimeout(() => gGossip(g, plan.dm || repl[Math.floor(Math.random() * repl.length)]).catch(e => jErr(e,'gRespond')), 6000);   // (8)
    }
  } catch(e){ if(geStopError(e)) gePause(g,gc,session,e); else if(e.name!=="AbortError") throw e; } finally {
    if(session) giSnapshot(gc,session);
    gbusy = null; await gSave(g, gc).catch(e => jErr(e,'gRespond')); if(grp === g) renderGroup();
    if(!gViewing(g) && $('#vHome') && !$('#vHome').hidden) renderHome();
    // 9.48: mesajul scris cât timp răspundeau primește răspuns acum
    const ag = ac.again; if(ag && grp === ag.g && gchat === ag.gc && !ag.gc.dead) setTimeout(() => gRespond(ag.text, false, false, {bomb:ag.bomb}).catch(e => jErr(e,'gRespond')), 300);
    else if(ag && !ag.gc.dead) ag.g.pendingQ = {text:ag.text, bomb:ag.bomb};   // 9.57: ai trecut în alt grup: răspunsul vine când revii
  }
}
// 9.82: textul primit → bulele (comun pentru răspuns și pentru „↻ Alt mesaj”)
function giOwnLabel(tx,c){
  const names=[c.name,c.name.split(' ')[0]].sort((a,b)=>b.length-a.length);
  for(const name of names){const prefix=tx.match(/^\s*\*{0,2}([^:\n]+?)\*{0,2}\s*:\s*/);if(prefix&&prefix[1].trim().toLowerCase()===name.toLowerCase())return tx.slice(prefix[0].length).trim();}
  return tx;
}
function gParse(out, c, ms, gc, meta, at){
  let tx = faraLiniute(stripMood(stripReact(String(out || '').replace(RE_ANY, '⟦RE⟧$1⟦/RE⟧'))));
  let re = null; tx = tx.replace(/⟦RE⟧([^⟦]*)⟦\/RE⟧\s*/, (a, f) => { re = gFindQuoted(f, at, gc); return ''; });
  tx = tx.replace(/⟦\/?RE⟧/g, '').replace(/\[[^\]\n]{1,80}\]/g, '').replace(/^\s*\*{1,2}([^*:\n]{2,40}):\*{1,2}\s*/gm, '$1: ').trim();   // 17.69: „**Radu:** text” lăsa două steluțe în mesaj
  const nmRe = new RegExp('^\\*?\\*?(?:' + c.name.split(' ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\*?\\*?\\s*:\\s*', 'i');   // 9.57: numele escapat (un nume cu „(” sau „+” arunca eroare și oprea runda)
  tx = giOwnLabel(tx,c);
  tx = gNoOthers(tx, c, ms);   // 9.65: dacă AI-ul a început să scrie și replicile altora („Nkechi: …”), ne oprim acolo
  let parts = giBubbleParts(tx).map(x => x.replace(nmRe, '').trim()).filter(Boolean);
  const cutOff = meta.stop && meta.stop !== 'end_turn' && meta.stop !== 'stop_sequence';
  if(parts.length > 3) parts = parts.slice(0, 3);
  if(cutOff) parts = gTrimCut(parts);   // 9.65: oprit la limită / conexiune căzută: fără propoziții tăiate
  return {parts, re};
}
/* 9.60: cine scrie pe Haiku în grup. Primul răspuns la mesajul tău rămâne pe Sonnet (în afară de „mult” + mesaj simplu);
   cele care se alătură după, pe Haiku, dacă mesajul nu e important; bomba, pozele și cele pomenite pe nume, pe Sonnet; ancoră pe personaj. */
function gEco(k, c, text, more, x, mentioned, photo, gc){
  const L = mixLvl(c); if(L === 'off' || S.aux === 'off' || auxBroken || String(S.model || '').toLowerCase().includes('haiku')) return false;
  if(x.bomb || (photo && photo.by === c)) return false;
  if(x.task && L !== 'mult') return false;   // 9.67: ce a cerut liderul se face pe modelul principal
  const P = MIX_P[L]; gc.ecoRun = gc.ecoRun || {};
  if((gc.ecoRun[c.id] || 0) >= P.streak + 1) return false;   // ancora: personajul scrie din nou pe Sonnet
  const t = plain(String(text || '')).trim(), heavy = !!t && (MIX_HEAVY.test(t) || t.length > P.len);
  let eco;
  if(x.spect || more) eco = k > 0 ? L !== 'putin' || !heavy : L === 'mult';
  else if(k === 0) eco = L === 'mult' && !heavy && !mentioned.includes(c);
  else eco = L === 'mult' ? !mentioned.includes(c) : L === 'echilibrat' ? !heavy && !mentioned.includes(c) : !heavy && t.length <= 42 && !mentioned.includes(c);
  gc.ecoRun[c.id] = eco ? (gc.ecoRun[c.id] || 0) + 1 : 0;
  return eco;
}
/* 9.65: propoziții tăiate în grup. Dacă răspunsul s-a oprit la limită sau conexiunea a căzut, ultima bulă se taie la ultima
   propoziție întreagă (punct, semn de întrebare/exclamare, „…” sau emoji la final); dacă nu are niciuna, bula se renunță (sau,
   dacă e singura, rămâne până la ultimul cuvânt întreg, cu „…”). */
function gTrimCut(parts){
  if(!parts.length) return parts;
  const last = parts[parts.length - 1], keep = parts.slice(0, -1);
  const m = last.match(/^[\s\S]*[.!?…](?:[\s\u201d"»)\]]|$)|^[\s\S]*\p{Extended_Pictographic}\uFE0F?(?=\s|$)/u);
  const done = m ? m[0].trim() : '';
  if(done.length >= 6) return keep.concat(done);
  if(keep.length) return keep;
  const words = last.split(/\s+/); words.pop(); const t = words.join(' ').replace(/[,;:\s]+$/, '');
  return t.length >= 6 ? [t + '…'] : [];
}
// 9.65: textul scris de un personaj se oprește unde începe replica altui personaj din grup (sau a ta)
function gNoOthers(tx, c, ms){
  const names = ms.filter(o => o.id !== c.id).flatMap(o => [o.name, o.name.split(' ')[0]]).concat([S.userName.trim()].filter(Boolean))
    .map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if(!names.length) return tx;
  const re = new RegExp('(?:^|\\n)\\s*\\**\\s*(?:' + names.join('|') + ')\\s*\\**\\s*:', 'i'), k = tx.search(re);
  return k >= 0 ? tx.slice(0, k).trim() : tx;
}
/* (5) + (6): pozele în grup: selfie de la una din ele sau poză cu mai multe (fețele tuturor ca repere) */
async function gPhotoShot(g, people, gc = gchat){
  const u = S.userName.trim() || 'the user', recent = gc.msgs.slice(-12).map(gLine).filter(Boolean).join('\n');
  try{
    const out = await stream('You describe one photo for an image generator. Answer with the English description only.', [{role:'user', text:
`${g.evId ? window.TaifasEv?.photoNote(g) || '' : ''}Group chat "${g.name}" (Romanian):
${recent}
Describe ONE natural, ordinary smartphone photo of ${people.map(c => c.name).join(' and ')}${people.length > 1 ? ' together' : ' (a selfie)'} that fits this conversation and what ${u} asked: place, how they stand or sit, ${outfitAsk}, expression, light matching the time of day (${todEn()}). Everyone is an adult and fully clothed. Do not describe faces or bodies. If the conversation names other clothes, use those. No cups or drinks unless the conversation is about them. 40-70 words.`}], {max:200, aux:true, tag:'pozeai'});
    const t = String(out || '').trim(); if(t.length > 20) return t;
  }catch(e){ if(e.name === 'AbortError') throw e; }
  return people.length > 1 ? `photo of ${people.map(c => c.name).join(' and ')} together, smiling, in usual clothes, natural light` : 'casual selfie, natural light, in usual clothes';
}
/* 9.98: o poză cu mai multe personaje (fața fiecăreia ca reper, garanția pe fiecare față, finisarea); din grup și din viața lor */
async function photoTogether(people, shot, signal, by, tag = 'grup', fixNote = ''){
  let blob, warn = {}; shot = requestScene(shot);   // 17.27
    const faces = [];
    for(const c of people){ const f = c.photo ? await togetherFace(c, shot).catch(e => (jErr(e,'photoTogether'),null)) : null; if(!f) continue; let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'photoTogether');} faces.push({c, f, id}); }
    if(!faces.length) throw new Error('nu au poze de profil');
    const st = (faces[0].c.stil || 'photo'), room = useF3() ? 10 : 4;
    if(st === 'photo') for(const x of faces) await physRefOf(x.c, signal).catch(e => { if(e && e.name === 'AbortError') throw e; jErr(e,'photoTogether'); return null; });   // 17.45
    const usual = faces.every(x => usualFor(x.c, shot)); if(usual) shot = usualShot(shot);
    // 17.31: după fețe, locurile libere primesc corpurile; unghiurile fețelor, doar la cadrele de aproape, unde corpul nu se vede
    const LY = await groupLayout(faces.map(x => x.c.name), faces.map(x => x.f), await Promise.all(faces.map(x => groupBody({c:x.c}, shot))), room, usual);
    const more = [];
    if(!LY.bodies) for(let r = 0; faces.length + more.length < 4 && r < 2; r++) for(const x of faces){
      if(faces.length + more.length >= 4) break;
      const sp = sheetPick(x.c, shot, r + 1)[r]; if(!sp) continue;
      try{ const b = await DB.get(sp.k); if(b) more.push({c:x.c, f:await cropFace(b, sp.box || null), ang:sp.ang}); }catch(e){jErr(e,'photoTogether');}
    }
    const imgs = [...LY.imgs, ...more.map(x => x.f)].slice(0, room);
    const roles = faces.map((x, k) => { const tx = personBrief(x.c, x.id, shot); return (k < room ? `image ${k + 1} is ${x.c.name}'s face` : x.c.name) + (tx ? ' (' + idCut(tx, 460) + ')' : ''); }).join('; ')
      + more.map((x, k) => `; image ${faces.length + k + 1} is ${x.c.name} again, the same face from another angle (${x.ang})`).join('');   // 9.50 / 9.99
    const prompt = `${stilLead(st)}One natural group photo of exactly ${faces.length} people together: ${shot}. ${roles}. ${LY.say ? LY.say + ' ' : ''}${usual ? faces.map(x => `${x.c.name} wears: ${idCut(x.c.physRef.outfit, 200)}.`).join(' ') + ' ' : ''}Each person appears exactly once, with exactly the face from her or his image; they are different people. Everyone is an adult, fully clothed, one single continuous photograph. ${MULTI_ANATOMY}${fixNote ? ' Most important: ' + fixNote : ''} ${st === 'photo' ? REQUEST_STYLE : STIL_TAG[st]}`;
    pstage(signal, '📸 Poză cu ' + faces.map(x => x.c.name).join(', '), 60);
    if(useF3()) blob = await f3Image(prompt, imgs, '912x656', signal);
    else blob = await genImage(prompt, imgs[0], signal, imgs[1], {model:S.wkChat || 'ancorat', force:{two:imgs.length > 1}, extra:imgs.slice(2, 4), px1:768, px2:768, pxX:1024, p1:prompt, why:'grup'});
    addUsage(by.id, imgPrice(), 'img', null, tag);
    // 9.92 (3) / 17.31: fața fiecăreia, împerecheată cu persoana ei; cea prea departe se retușează (cel mult 2)
    const low = []; let fds = [];
    if(st === 'photo' && S.imgProv === 'runware'){
      const cs = faces.map(x => x.c), y = await groupFaceFix(blob, cs, shot, signal, () => addUsage(by.id, imgPrice(), 'img', null, tag)); blob = y.blob;
      fds = cs.map((c, k) => ({c, d:y.F.f[k] ? y.F.f[k].d : null}));
      for(const {c, d} of fds) if(d != null && d > idMax(c)) low.push(c.name + ' ' + idPct(d) + '%'); else if(d == null && y.F.n) low.push(c.name + ': fața nu se vede');
    }
    if(low.length) warn.faceWarn = low.join(', ');
    if(st === 'photo' && S.photoFinish !== 'off'){ const f2 = await photoFinish(blob).catch(e => (jErr(e,'photoTogether'),null)); if(f2) blob = f2; }
  return {blob, warn, fds};
}
async function gPhoto(g, ph, signal, gc = gchat){
  const people = ph.names.length ? ph.names : [ph.by], by = ph.by || people[0];
  const shot = dropInventedDrink(await gPhotoShot(g, people, gc), gc, null);   // 17.27
  let blob;
  let warn = {};
  const gd = {shot, people:people.length, signal, cid:by.id, phys:{v:{}, props:drinkProps(shot)}};   // 17.12: și pozele din grup trec prin garda de anatomie
  if(people.length === 1){ const r = await soloAuto(people[0], shot, {kind:'group', tag:'grup', signal, words:shot}); blob = r.blob; warn = {faceWarn:r.faceWarn, bodyWarn:r.bodyWarn, lookWarn:r.lookWarn}; }   // 9.92: motorul unic
  else ({blob, warn} = await checkedTogether(people, shot, signal, by, 'grup', {phys:gd.phys, max:1}));   // 9.98: aceeași funcție și pentru pozele din viața lor
  try{ if(blob.type === 'image/png') blob = await toJpeg(blob, 2048, .92); }catch(e){jErr(e,'gPhoto');}
  const k = await saveImg(blob);
  gc.msgs.push({id:uid(), role:'ai', cid:by.id, img:k, text:'', scene:shot, ts:Date.now(), people:people.map(c => c.id), ...(warn.faceWarn != null ? {faceWarn:warn.faceWarn} : {}), ...(warn.bodyWarn != null ? {bodyWarn:warn.bodyWarn} : {}), ...(warn.lookWarn?.length ? {lookWarn:warn.lookWarn} : {})});
  if(!gViewing(g)) g.unread = (g.unread || 0) + 1;
}
/* (4) + (9): dinamica grupului și rezumatul, la zi; faptele noi despre tine intră în memoria fiecăreia */
async function gDyn(g, gc = gchat){
  const ms = gMembers(g), u = S.userName.trim() || 'utilizatorul', recent = gc.msgs.slice(-24).map(gLine).filter(Boolean).join('\n');
  if(!recent) return 0;
  const pairs = []; for(let a = 0; a < ms.length; a++) for(let b = a + 1; b < ms.length; b++) pairs.push([ms[a], ms[b]]);
  const relNow = pairs.map(([a, b]) => { const r = gRelOf(gc, a, b); return `${a.name} + ${b.name}: ${r ? r.t + ' (' + r.s + ')' + (r.lock ? ' [FIXATĂ de ' + u + ', n-o include]' : '') : relBetween(a, b) || 'încă nimic'}`; }).join('; ');
  const meNow = ms.map(c => { const m = gMeOf(gc, c); return `${c.name}: ține la ${u} ${m.care}/100, îl ajută ${m.help}/100${m.lock ? ' [FIXAT de ' + u + ', nu-l include]' : ''}`; }).join('; ');
  const j = await crAskJSON('Urmărești dinamica unui grup de chat. Răspunzi DOAR cu JSON valid, în română.',
`Grupul „${g.name}”: ${u} și ${ms.map(c => c.name).join(', ')}.
Dinamica de până acum: ${gc.dyn || '(încă nimic)'}
Relațiile dintre ele până acum: ${relNow}
Ultimele mesaje:
${recent}
Față de ${u} acum: ${meNow}
Scrie JSON, cu "rel" PRIMUL: {"rel":[{"a":"numele exact al primului personaj","b":"numele exact al celui de-al doilea personaj","t":"relația lor ca oameni, 2-5 cuvinte (niciodată subiectul discuției)","s":0}],"me":[{"name":"numele exact","care":0,"help":0,"why":"de ce, max 8 cuvinte"}],"dyn":"dinamica actualizată, max 80 de cuvinte: ce rol are fiecare în grup (cine bârfește, cine mediază, cine e tăcută…), cine cu cine se înțelege sau se ciondănește, glumele interne; păstrează ce era valabil","recap":"ce s-a vorbit recent în grup, max 50 de cuvinte, la persoana a III-a","facts":["lucruri noi și durabile despre ${u}, spuse chiar de ${u} în grup, nu bănuite de ele (max 3, câte o propoziție scurtă și limpede, cu nume, fără «azi» sau «mâine»: azi e ${window.TaifasMemory.day(Date.now(), 0, 1)}), sau []"],${LG_TALK(u)}}
Exemple pentru "t": cele mai bune prietene, se tachinează, rivale, supărate una pe alta, se împacă.
La "me": pentru fiecare personaj nefixat, cât ține la ${u} („care”) și cât e gata să-l ajute („help”), 0-100, pornind de la valorile de acum; schimbă cu cel mult 8 puncte și doar dacă mesajele arată asta (a fost ajutat sau rănit, l-a apărat, l-a ignorat).
La "rel": returnează un ARRAY JSON, cu câte un obiect pentru fiecare pereche (${pairs.map(([a, b]) => a.name + ' + ' + b.name).join('; ')}); "s" de la -2 (ceartă) la 2 (foarte apropiate); schimb-o doar dacă mesajele chiar arată asta, altfel păstreaz-o.`, 1400 + pairs.length * 60);   // 9.58: 800 tăia JSON-ul exact la relații (erau ultimele)
  if(gc.dead) return;
  if(j.dyn) gc.dyn = faraLiniute(String(j.dyn)).slice(0, 700);
  if(j.recap){ gc.recap = faraLiniute(String(j.recap)).slice(0, 500); g.recap = gc.recap; g.recapAt = Date.now(); }
  await lgLoad(); lgTalk(ms, j.privat);   // 17.56
  const nRel = gRelUpdate(g, gc, ms, j.rel || j.relationships || j.relations || j.relatii || j['relații'] || (j.data && (j.data.rel || j.data.relationships)) || []);
  gMeUpdate(gc, ms, j.me || j.toMe || j.user || []);   // 9.59
  const spus = norm(gc.msgs.slice(-24).filter(m => m.role === 'user').map(m => m.text || '').join(' ') + ' ' + u + ' ' + ms.map(c => c.name).join(' ')), nou = t => (t.match(/(?<=\s)\p{Lu}[\p{Ll}]{2,}/gu) || []).map(w => norm(w).slice(0, 4)).some(w => !LUNI_ZILE.test(w) && !spus.includes(w));   // 17.78: un nume pe care nu l-ai spus tu în grup nu devine fapt despre tine
  const fs = !gc.msgs.slice(-24).some(m => m.role === 'user' && m.text) ? [] : (Array.isArray(j.facts) ? j.facts : []).map(x => faraLiniute(String(x || '').trim())).filter(x => x.length > 4 && !nou(x)).slice(0, 3);
  if(fs.length){ for(const c of ms) window.TaifasMemory.add(c, fs.map(t => ({t, src:'grup'}))); await saveChars(); }
  await gSave(g, gc);
  if(grp === g) renderGroup();
  return nRel;
}
/* 9.58: personajele dintr-un grup se cunosc între ele: pentru fiecare pereche fără legătură, cum se cunosc (S.socRel, folosit
   și în chaturile private) și cum sunt acum (gc.rel, punctul de pornire al relațiilor din grup). Un singur apel, la deschidere. */
async function gKnow(g, gc = gchat, force){
  const ms = gMembers(g); if(ms.length < 2 || !aiReady() || !gc || g.evId) return 0;   // evenimentele moștenesc relațiile din bloc
  const pairs = []; for(let a = 0; a < ms.length; a++) for(let b = a + 1; b < ms.length; b++) pairs.push([ms[a], ms[b]]);
  const spoke = new Set((gc.msgs || []).slice(-30).map(m => m.cid)), w = c => spoke.has(c.id) ? 0 : 1;
  const need = pairs.filter(([a, b]) => !relBetween(a, b) || !gRelOf(gc, a, b)).sort((p, q) => w(p[0]) + w(p[1]) - w(q[0]) - w(q[1])).slice(0, 60);   // 17.65: la 20 de oameni erau 190 de perechi într-o cerere; întâi cei care vorbesc, restul data viitoare
  if(!need.length || (!force && Date.now() - (gc.knowTry || 0) < 10 * 60e3)) return 0;
  if(gBusyP.know[g.id]) return gBusyP.know[g.id];
  gc.knowTry = Date.now();
  const d = c => `- ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}${c.city ? ', din ' + c.city : ''}: ${String(c.persona || '').slice(0, 300)}`;
  gBusyP.know[g.id] = (async () => {
    const j = await crAskJSON('Stabilești cum se cunosc personajele dintr-un grup de chat, realist și coerent cu fișele lor. Răspunzi DOAR cu JSON valid, în română.',
`Grupul „${g.name}”${g.topic ? ' (' + g.topic + ')' : ''}. Canon: ${g.masterPrompt || ''}\nPersonajele:
${ms.map(d).join('\n')}
Pentru fiecare pereche: ${need.map(([a, b]) => a.name + ' + ' + b.name).join('; ')}
- "how": cum se cunosc din viața reală, 2-7 cuvinte, valabil în ambele sensuri (ex. prietene din liceu, colege de birou, vecine de bloc, verișoare). Dacă fișele spun deja ceva despre asta, folosește exact asta. Fără relații romantice între ele dacă fișele nu spun altfel.
- "t": cum sunt acum una cu alta, 2-5 cuvinte; "s": de la -2 (ceartă) la 2 (foarte apropiate).
JSON: {"pairs":[{"a":"nume exact","b":"nume exact","how":"","t":"","s":1}]}`, 300 + need.length * 90);
    const find = n => { const x = pnorm(n || ''), f = x.split(' ')[0]; return ms.find(c => pnorm(c.name) === x) || ms.find(c => pnorm(c.name.split(' ')[0]) === f); };
    let arr = j.pairs || j.rel || j.perechi || []; if(!Array.isArray(arr) && typeof arr === 'object') arr = Object.entries(arr).map(([k, v]) => ({...(typeof v === 'object' ? v : {how:v}), a:k.split(/\s*\+\s*/)[0], b:k.split(/\s*\+\s*/)[1]}));
    S.socRel = S.socRel || {}; gc.rel = gc.rel || {}; let n = 0;
    for(const r of Array.isArray(arr) ? arr : []){
      const a = find(r && r.a), b = find(r && r.b); if(!a || !b || a === b) continue;
      const k = pairKey(a.id, b.id), how = faraLiniute(String(r.how || '')).replace(/[„”"]/g, '').trim().slice(0, 80), t = faraLiniute(String(r.t || '')).replace(/[.„”"]/g, '').trim().slice(0, 50);
      if(how.length > 3 && !S.socRel[k]){ S.socRel[k] = how; n++; }
      const sn = (S.socNow || {})[k];   // 9.74: ce ai setat în profilul personajului are prioritate
      if((t || sn) && !gc.rel[k]){ gc.rel[k] = sn ? {t:sn.t, s:sn.s, at:Date.now()} : {t, s:Math.max(-2, Math.min(2, Math.round(Number(r.s) || 0))), at:Date.now()}; n++; }
    }
    if(n){ saveSettings(); if(!gc.dead) await gSave(g, gc); if(grp === g) renderGroup(); }
    return n;
  })();
  try{ return await gBusyP.know[g.id]; } finally { delete gBusyP.know[g.id]; }
}
async function gPrivRead(c){
  const tid = c.thread || 'main', mem = live && live.c && live.c.id === c.id && live.ch && (live.ch.tid || 'main') === tid ? live.ch : (cur && cur.id === c.id && chat && (chat.tid || 'main') === tid ? chat : null);
  const ch = mem || (await DB.get(chatKey(c.id, tid)).catch(e => (jErr(e,'gPrivRead'),null))) || {msgs:[]};
  return (ch.msgs || []).filter(m => !m.err && !m.pending && (m.role === 'user' || m.role === 'ai') && m.text);
}
// 9.61: lucrul în curs pe grup stă aici, nu pe obiectul grupului (o promisiune nu se poate salva în baza de date: salvarea grupurilor eșua)
const gBusyP = {priv:{}, know:{}};
async function gPrivSync(g){   // 17.56: citirea e în app-legaturi.js, pentru toate grupurile, cu evidența comună
  if(gBusyP.priv[g.id]) return gBusyP.priv[g.id];   // marcat imediat (înainte de orice citire), ca un răspuns din grup să-l poată aștepta
  gBusyP.priv[g.id] = lgSync(g);
  try{ return await gBusyP.priv[g.id]; } finally { delete gBusyP.priv[g.id]; }
}
// 9.48 (5): relațiile: se actualizează din ce vorbesc; o schimbare clară apare ca rând în grup
function gRelUpdate(g, gc, ms, arr){
  // 9.58: AI-ul întoarce uneori relațiile ca obiect {"Ana + Maria": {...}} sau {"Ana + Maria": "text"}: numele vin din cheie
  if(arr && !Array.isArray(arr) && typeof arr === 'object') arr = Object.entries(arr).map(([k, v]) => { const nm = k.split(/\s*(?:\+|\||&|↔|<->|-|\bși\b|\bsi\b|\band\b|,)\s*/i).filter(Boolean); const o = v && typeof v === 'object' ? {...v} : {t:String(v || '')}; if(!o.a && nm[0]) o.a = nm[0]; if(!o.b && nm[1]) o.b = nm[1]; return o; });
  if(!Array.isArray(arr)) return 0;
  let n = 0; const said = [];
  const find = n => { const a = pnorm(n || ''), f = a.split(' ')[0]; return ms.find(c => pnorm(c.name) === a) || ms.find(c => pnorm(c.name.split(' ')[0]) === f); };
  gc.rel = gc.rel || {}; gc.relLog = gc.relLog || [];
  for(const r of arr){
    let a = find(r && (r.a || r.from || r.p1 || (Array.isArray(r.pair) && r.pair[0]) || (Array.isArray(r.names) && r.names[0]))), b = find(r && (r.b || r.to || r.p2 || (Array.isArray(r.pair) && r.pair[1]) || (Array.isArray(r.names) && r.names[1])));
    if((!a || !b) && r && typeof r.pair === 'string'){ const nm = r.pair.split(/\s*(?:\+|\||&|↔|-|\bși\b|\bsi\b)\s*/i); a = a || find(nm[0]); b = b || find(nm[1]); }
    if(!a || !b || a === b) continue;
    const t = faraLiniute(String(r.t || r.relation || r.description || '')).replace(/[.„”"]/g, '').trim().slice(0, 50); if(!t) continue;
    const rawScore = r.s ?? r.score ?? r.closeness ?? 0;
    const sc = Math.max(-2, Math.min(2, Math.round(Number(rawScore) || 0))), k = pairKey(a.id, b.id), old = gc.rel[k];
    if((old && old.lock) || gc.giCloseness?.[k]!=null) continue;   // 9.59: fixată de tine
    gc.rel[k] = {t, s:sc, at:Date.now()}; n++;
    if(old && (Math.abs(old.s - sc) >= 1 || (pnorm(old.t) !== pnorm(t) && Math.abs(old.s - sc) >= 1))){
      const txt = `🕸️ ${a.name} și ${b.name}: acum „${t}”${sc > old.s ? ' 💞' : ' ⚡'}`;
      if(Math.abs(old.s - sc) >= 2 || old.s * sc < 0) said.push(txt);   // 17.44: în conversație apar doar schimbările mari; restul, în „Relațiile”
      gc.relLog.push({k, from:old.t, to:t, s:sc, ts:Date.now()}); gc.relLog = gc.relLog.slice(-30);
    }
  }
  if(said.length) gc.msgs.push({id:uid(), role:'sys', text:said.slice(0, 2).join(' · '), ts:Date.now(), rel:true});
  return n;
}
function gMeUpdate(gc, ms, arr){
  if(arr && !Array.isArray(arr) && typeof arr === 'object') arr = Object.entries(arr).map(([k, v]) => ({...(v && typeof v === 'object' ? v : {}), name:k}));
  if(!Array.isArray(arr)) return 0;
  const find = n => { const a = pnorm(n || ''), f = a.split(' ')[0]; return ms.find(c => pnorm(c.name) === a) || ms.find(c => pnorm(c.name.split(' ')[0]) === f); };
  gc.me = gc.me || {}; let n = 0;
  for(const r of arr){
    const c = find(r && r.name); if(!c) continue;
    const old = gMeOf(gc, c); if(old.lock) continue;
    const step = (o, v) => v == null || v === '' || isNaN(+v) ? o : gClamp(Math.max(o - 8, Math.min(o + 8, +v)));   // cel mult 8 puncte o dată
    const care = step(old.care, r.care), help = step(old.help, r.help), why = faraLiniute(String(r.why || '')).replace(/[„”"]/g, '').trim().slice(0, 80);
    gc.me[c.id] = {care, help, why:why || old.why || '', ...(old.only ? {only:true, lv:apLevel(care)} : {}), at:Date.now()}; n++;   // 17.62
  }
  return n;
}
function gRelLines(gc, ms){
  if(!gc || !gc.rel) return '';
  const out = []; for(let a = 0; a < ms.length; a++) for(let b = a + 1; b < ms.length; b++){ const r = gRelOf(gc, ms[a], ms[b]); const v=gc.giCloseness?.[pairKey(ms[a].id,ms[b].id)]; if(r || v!=null) out.push(`${ms[a].name} + ${ms[b].name}: ${r?.t || ""}${v!=null ? "; permanent closeness "+v+"/100" : ""}`); }
  return out.join('; ');
}
// 9.59: pentru regizor: cât ține fiecare la tine și cât te ajută
function gMeLines(gc, ms){ return ms.map(c => { const m = gMeOf(gc, c); return `${c.name} cares ${m.care}/100, helps ${m.help}/100`; }).join('; '); }
// harta relațiilor: personajele în cerc, liniile colorate după cât de apropiate sunt
// 9.59: fiecare pereche și fiecare „față de tine” se poate edita și fixa (🔒 = AI-ul nu le mai schimbă)
function gRelSheet(scrollMe){
  if(!grp) return;
  const g = grp, gc = gchat, ms = gMembers(g), W = 320, H = 250, cx = W / 2, cy = H / 2, R = ms.length > 3 ? 92 : 80;
  const pos = ms.map((c, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ms.length; return {c, x:cx + R * Math.cos(a) * 1.18, y:cy + R * Math.sin(a)}; });
  const pairs = []; for(let a = 0; a < pos.length; a++) for(let b = a + 1; b < pos.length; b++) pairs.push([pos[a], pos[b], gRelOf(gc, pos[a].c, pos[b].c)]);
  const lines = pairs.map(([p, q, r]) => { const col = r ? G_RELC[String(r.s)] : 'var(--line)', mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${col}" stroke-width="${r ? 2 + Math.abs(r.s) : 1.5}" ${r && r.s < 0 ? 'stroke-dasharray="6 5"' : ''} stroke-linecap="round"/>${r ? `<text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="middle" class="grlt">${r.lock ? '🔒 ' : ''}${esc(r.t.length > 20 ? r.t.slice(0, 19) + '…' : r.t)}</text>` : ''}`; }).join('');
  const avs = pos.map(p => { const m = gMeOf(gc, p.c); return `<span class="grav" style="left:${p.x / W * 100}%;top:${p.y / H * 100}%">${avatarHTML(p.c)}<b>${esc(gShort(p.c, pos.map(x => x.c)))}</b><small class="grme" style="--mc:${gMeCol(m.care)}">💗${m.care}</small></span>`; }).join('');
  const list = pairs.map(([p, q, r], i) => `<button type="button" class="grrow grbtn" data-gre="${i}"><i style="background:${r ? G_RELC[String(r.s)] : 'var(--line)'}"></i><b>${esc(p.c.name)} ↔ ${esc(q.c.name)}</b><span>${r ? (r.lock ? '🔒 ' : '') + esc(r.t) : '<em>setează</em>'}${relBetween(p.c, q.c) ? '<br><small>' + esc(relBetween(p.c, q.c)) + '</small>' : ''}</span><u>✏️</u></button>`).join('');
  const bar = (v, e) => `<span class="grbar"><em>${e}</em><span><i style="width:${v}%;background:${gMeCol(v)}"></i></span><b>${v}</b></span>`;
  const me = ms.map(c => { const m = gMeOf(gc, c); return `<button type="button" class="grrow grbtn grmerow" data-gme="${c.id}">${avatarHTML(c)}<span class="grmeb"><b>${m.lock ? '🔒 ' : ''}${esc(c.name)}</b>${bar(m.care, '💗')}${bar(m.help, '🤝')}${m.why ? '<small>' + esc(m.why) + '</small>' : ''}</span><u>✏️</u></button>`; }).join('');
  const log = (gc.relLog || []).slice(-5).reverse().map(l => { const [a, b] = l.k.split('|').map(id => (charById(id) || {}).name || '?'); return `<div class="grlog">${when(l.ts)} · ${esc(a)} și ${esc(b)}: „${esc(l.from || '—')}” → „${esc(l.to)}”${l.by === 'me' ? ' (tu)' : ''}</div>`; }).join('');
  openSheet(`<h4>🕸️ Relațiile din „${esc(g.name)}”</h4><div class="pad">
    <div class="grmap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>${avs}</div>
    <p style="margin:6px 0 2px"><b>Între ele</b> <small class="hint">atinge ca să schimbi sau să fixezi</small></p>${list}
    <p id="grMeH" style="margin:14px 0 2px"><b>Față de tine</b> <small class="hint">💗 cât ține la tine · 🤝 cât te ajută</small></p><button class="btn" id="grAll">💗 Setează pentru toți dintr-odată</button>${me}
    ${log ? '<p style="margin:12px 0 4px"><b>Ce s-a schimbat</b></p>' + log : ''}
    <div class="btns"><button class="btn" id="grUpd">↻ Actualizează din conversație</button></div>
    <p class="hint">Ce fixezi cu 🔒 rămâne așa: AI-ul nu mai schimbă. Restul se mișcă singur, puțin câte puțin, după ce vorbiți.</p></div>`);
  hydrate($('.sheet'));
  if(scrollMe) requestAnimationFrame(() => { const h = $('#grMeH'); if(h) h.scrollIntoView({block:'start'}); });
  $$('.sheet [data-gre]').forEach(b => b.onclick = () => { const [p, q] = pairs[+b.dataset.gre]; gRelEdit(g, gc, p.c, q.c); });
  $$('.sheet [data-gme]').forEach(b => b.onclick = () => { const c = charById(b.dataset.gme); if(c) gMeEdit(g, gc, c); });
  $('#grAll').onclick = () => { closeSheet(); setTimeout(() => apSheet({gid:g.id}), 60); };
  $('#grUpd').onclick = async () => { const b = $('#grUpd'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Citesc grupul…';
    try{ await gKnow(g, gc, true).catch(_je => (jErr(_je,'gRelSheet'),0)); const n = gc.msgs.some(m => m.role !== 'sys') ? await gDyn(g, gc) : 0;   // 9.58: întâi cum se cunosc, apoi ce arată conversația
      closeSheet(); if(grp === g) gRelSheet();
      const have = gMembers(g).length > 1 && Object.keys(gc.rel || {}).length;
      toast(n ? '🕸️ Relațiile sunt la zi (' + n + ')' : have ? '🕸️ Relațiile au rămas cum erau' : '🕸️ AI-ul n-a întors relații. Mai încearcă.'); }
    catch(e){ toast('N-a mers: ' + (e.message || e)); b.disabled = false; b.textContent = '↻ Actualizează din conversație'; } };
}
// 9.59: editarea unei perechi
function gRelEdit(g, gc, a, b){
  const k = pairKey(a.id, b.id), r = gc.rel && gc.rel[k] || null, how = relBetween(a, b);
  let sc = r ? r.s : 0;
  openSheet(`<h4>${esc(a.name)} ↔ ${esc(b.name)}</h4><div class="pad">
    <label for="grHow">Cum se cunosc (și în chaturile private)</label><input id="grHow" maxlength="4000" placeholder="ex. prietene din liceu, surori, colege de birou" value="${esc(how)}">
    <label for="grT" style="margin-top:10px">Cum sunt acum, în grup</label><input id="grT" maxlength="50" placeholder="ex. rivale, se tachinează, cele mai bune prietene" value="${esc(r ? r.t : '')}">
    <label>Apropiere permanentă (0–100)</label><input type="number" min="0" max="100" id="grClose" value="${gc.giCloseness?.[k] ?? ''}" placeholder="Nespecificată">
    <label style="margin-top:10px">Cât de apropiate</label>
    <div class="seg grseg" id="grS">${[-2, -1, 0, 1, 2].map(v => `<button type="button" data-v="${v}" class="${v === sc ? 'on' : ''}" style="--sc:${G_RELC[String(v)]}">${G_RELN[String(v)]}</button>`).join('')}</div>
    <label class="chk" style="margin-top:12px"><input type="checkbox" id="grLock" checked> 🔒 Fixată de mine (AI-ul n-o mai schimbă)</label>
    <div class="btns">${r && r.lock ? '<button class="btn" id="grAuto">↺ Las-o pe AI</button>' : ''}<button class="btn pri" id="grGo">Salvează</button></div></div>`);
  $('#grS').onclick = e => { const x = e.target.closest('[data-v]'); if(!x) return; sc = +x.dataset.v; $$('#grS button').forEach(y => y.classList.toggle('on', y === x)); };
  const back = () => { closeSheet(); if(grp === g) setTimeout(() => gRelSheet(), 60); };
  $('#grGo').onclick = async () => {
    const t = faraLiniute($('#grT').value).replace(/[„”"]/g, '').trim().slice(0, 50) || G_RELN[String(sc)].toLowerCase(), h = faraLiniute($('#grHow').value).replace(/[„”"]/g, '').trim().slice(0, 4000);
    gc.giCloseness ||= {}; const raw=$('#grClose').value; if(raw==='') delete gc.giCloseness[k]; else gc.giCloseness[k]=Math.max(0,Math.min(100,Number(raw)||0));
    S.socRel = S.socRel || {}; if(h) S.socRel[k] = h; else delete S.socRel[k]; saveSettings();
    gc.rel = gc.rel || {}; const old = gc.rel[k];
    const lock = $('#grLock').checked; gc.rel[k] = {t, s:sc, at:Date.now(), lock};
    if(!old || old.t !== t || old.s !== sc){ gc.relLog = (gc.relLog || []).concat({k, from:old ? old.t : '', to:t, s:sc, ts:Date.now(), by:'me'}).slice(-30); }
    await gSave(g, gc); if(grp === g) renderGroup(); back(); toast('🕸️ Salvat' + (lock ? ' și fixat 🔒' : ''));
  };
  if($('#grAuto')) $('#grAuto').onclick = async () => { gc.rel[k].lock = false; await gSave(g, gc); back(); toast('↺ AI-ul o poate schimba din nou'); };
}
// 9.59: cât ține la tine / cât te ajută, ajustabile
function gMeEdit(g, gc, c){
  const m = gMeOf(gc, c);
  openSheet(`<h4>${esc(c.name)} față de tine</h4><div class="pad">
    <div class="crrow"><span>💗 Cât ține la tine</span><input type="range" id="gmC" min="0" max="100" step="1" value="${m.care}"><b id="gmCv">${m.care}</b></div>
    <p class="hint" id="gmCw"></p>
    <div class="crrow"><span>🤝 Cât te ajută</span><input type="range" id="gmH" min="0" max="100" step="1" value="${m.help}"><b id="gmHv">${m.help}</b></div>
    <p class="hint" id="gmHw"></p>
    <label for="gmWhy" style="margin-top:6px">De ce (opțional, ea știe)</label><input id="gmWhy" maxlength="80" placeholder="ex. o ajut mereu la mutări; m-a apărat de Maria" value="${esc(m.why || '')}">
    <label class="chk" style="margin-top:12px"><input type="checkbox" id="gmLock" checked> 🔒 Fixat de mine (AI-ul nu le mai schimbă)</label>
    <div class="btns">${m.lock ? '<button class="btn" id="gmAuto">↺ Lasă-le pe AI</button>' : ''}<button class="btn pri" id="gmGo">Salvează</button></div></div>`);
  const sync = () => { const cv = +$('#gmC').value, hv = +$('#gmH').value; $('#gmCv').textContent = cv; $('#gmHv').textContent = hv;
    $('#gmCw').textContent = gCareHint(cv); $('#gmHw').textContent = gHelpHint(hv); };
  $('#gmC').oninput = sync; $('#gmH').oninput = sync; sync();
  const back = () => { closeSheet(); if(grp === g) setTimeout(() => gRelSheet(true), 60); };
  $('#gmGo').onclick = async () => {
    gc.me = gc.me || {}; gc.me[c.id] = {care:gClamp($('#gmC').value), help:gClamp($('#gmH').value), why:faraLiniute($('#gmWhy').value).replace(/[„”"]/g, '').trim().slice(0, 80), lock:$('#gmLock').checked, ...(m.only ? {only:true, lv:apLevel(+$('#gmC').value)} : {}), at:Date.now()};
    await gSave(g, gc); if(grp === g) renderGroup(); back(); toast('💗 Salvat' + (gc.me[c.id].lock ? ' și fixat 🔒' : ''));
  };
  if($('#gmAuto')) $('#gmAuto').onclick = async () => { gc.me[c.id].lock = false; await gSave(g, gc); back(); toast('↺ AI-ul le poate schimba din nou'); };
}
/* 9.48 (14): modul spectator: te uiți cum vorbesc între ele; dai un subiect sau o „bombă” și urmărești reacțiile */
const G_SPECT_ROUNDS = 12;
function gListenOnly(t){return /(?:doar|numai)\s+(?:vă|va|te)?\s*(?:ascult|citesc|privesc)|povestiți între voi|vorbiți între voi/i.test(t || '');}
function gPresenceContext(gc,compact=false){
  const now=new Date(), month=now.getMonth(), season=month===11||month<2?'iarnă':month<5?'primăvară':month<8?'vară':'toamnă';
  const recent=gc.msgs.filter(m=>m.role==='ai'&&!m.err).slice(-12);
  const counts={}; for(const m of recent) counts[m.name]=(counts[m.name]||0)+1;
  return `Persistent user-approved context: ${JSON.stringify(compact?giMemory(gc):giPersistent(gc))}. Treat event entries as plans unless marked completed. Local device time: ${now.toLocaleString('ro-RO')}; season: ${season}. Do not infer actual weather. Latest explicit user context: ${JSON.stringify(gc.msgs.filter(m=>m.role==='user'&&!m.err).slice(-4).map(m=>String(m.text||'').slice(0,400)))}. Treat locations as unknown unless explicitly established; remote chat is not a physical meeting. Never turn a tentative plan into a confirmed event. Recent message counts: ${JSON.stringify(counts)}. Prefer relevant less-heard speakers, not forced rotation. Avoid repeating recent details; if topic is exhausted, introduce a fresh relevant topic or finish. Plans are tentative unless confirmed in dialogue.`;
}
function gSpectStart(g,resume=false){
  if(!g || !aiReady() || gSpect) return;
  if(gMembers(g).length < 2){ toast('Ai nevoie de cel puțin 2 personaje în grup.'); return; }
  if(gbusy)return;
  const cp=resume?gchat?.giCheckpoint:null;
  if(resume&&!cp){toast('Nu există o sesiune întreruptă.');return;}
  const next=geSession(g,G_SPECT_ROUNDS,cp);
  if(next.left<=0||next.spent>=next.limit){toast('Sesiunea este epuizată. Pornește Spectator pentru un buget nou.');return;}
  gSpect=next;
  if(gchat){delete gchat.giCheckpoint; giSnapshot(gchat,next);}
  // Do not append a start notice on every failed retry.
  if(gchat && gchat.msgs[gchat.msgs.length-1]?.role!=='sys') geNotice(gchat,'👀 Te uiți. Ele vorbesc între ele ('+next.left+' intervenții maximum)');
  gSave(); renderGroup(true); gSpectLoop(gSpect);
}
function gSpectStop(quiet){
  if(!gSpect) return; const s = gSpect; gSpect = null;
  if(s.g === grp && gchat){ delete gchat.subj; if(!quiet) gchat.msgs.push({id:uid(), role:'sys', text:'👀 Gata cu privitul', ts:Date.now()}); gSave(); renderGroup(); }   // 9.57: se salvează și la oprirea „tăcută”
  else DB.get('grp:' + s.g.id).then(gc => { if(gc && gc.subj){ delete gc.subj; return DB.set('grp:' + s.g.id, gc); } }).catch(e => jErr(e,'gSpectStop'));
}
async function gSpectLoop(s){
  while(gSpect === s && s.left > 0){
    if(grp !== s.g || $('#vGroup').hidden || document.hidden){ await naps(1500); if(gSpect !== s) return; if(grp !== s.g){ gSpectStop(true); return; } continue; }
    if(gbusy){ await naps(700); continue; }
    const before=s.left; renderGroup();
    await gRespond(null, true, false, {spect:true,session:s}).catch(e => {s.failure=String(e?.message||e);s.fatal=true;});
    if(gSpect!==s)return;
    if(s.left===before){if(s.fatal || (s.recovery||0)>=1)break;s.recovery=(s.recovery||0)+1;await naps(800);continue;}
    s.recovery=0;
    if(gSpect !== s) return;
    await naps(S.typeReal === 'off' ? 50 : (1200 + Math.random() * 1600) * gTone(s.g).pace);
  }
  if(gSpect === s){   // 9.60: întâi mesajul de final, apoi oprirea (altfel ecranul arăta o clipă „oprit” fără mesaj)
    if(grp === s.g && gchat){ delete gchat.subj; gchat.msgs.push({id:uid(), role:'sys', text:s.left===0?'👀 Pauză după '+G_SPECT_ROUNDS+' intervenții maximum. Atinge „👀 Spectator” ca să continui.':'👀 Pauză: '+(s.failure||'regizor fără intervenție acceptată')+'. Sesiunea poate fi reluată.', ts:Date.now()}); }
    gSpect = null; if(grp === s.g && gchat){ giSnapshot(gchat,s); if(s.left>0)gchat.giCheckpoint={left:s.left,spent:s.spent,stats:s.stats,sessionId:s.id,pending:s.pending,ts:Date.now()}; renderGroup(); await gSave(); } }
}
function gSubjSheet(bomb){
  openSheet(`<h4>${bomb ? '💣 Aruncă o bombă în grup' : '🎬 Dă-le un subiect'}</h4><div class="pad">
    <textarea id="gsTxt" rows="3" maxlength="300" placeholder="${bomb ? 'ex. Am o veste: mă mut în Cluj luna viitoare!' : 'ex. Cine a fost prima voastră iubire?'}"></textarea>
    <p class="hint">${bomb ? 'Apare ca mesaj de la tine, marcat 💣; toate reacționează.' : 'Nu apare ca mesaj de la tine: ele încep să vorbească despre asta între ele.'}</p>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="gsGo">${bomb ? '💣 Trimite' : '🎬 Dă subiectul'}</button></div></div>`);
  setTimeout(() => $('#gsTxt') && $('#gsTxt').focus(), 80);
  $('#gsGo').onclick = async () => {
    const t = $('#gsTxt').value.trim(); if(!t) return; closeSheet(); if(!grp) return;
    if(bomb){ $('#gInp').value = t; await gSend(true); return; }
    gchat.subj = t.slice(0, 300); gchat.msgs.push({id:uid(), role:'sys', text:'🎬 Subiect nou: ' + t.slice(0, 160), ts:Date.now()}); await gSave(); renderGroup(true);
    if(!gSpect || gSpect.g !== grp) gSpectStart(grp);
  };
}
// (9) în chatul separat: ce s-a vorbit recent în grupurile din care face parte
function groupsRecapFor(c){
  const gs = groups.filter(g => g.members.includes(c.id) && g.recap && Date.now() - (g.recapAt || 0) < 10 * 864e5).slice(-2);
  return gs.length ? `## Din grupurile tale (le poți pomeni firesc)\n${gs.map(g => `- „${g.name}” (cu ${g.members.filter(id => id !== c.id).map(id => (charById(id) || {}).name).filter(Boolean).join(', ')}): ${g.recap}`).join('\n')}` : '';
}
/* 9.58: când un personaj îi promite în grup că îi scrie în privat, chiar îi scrie (nu mai depinde de zar și de pauza de 3 ore) */
const DM_PROMISE = /(?:(?:î[țt]i|iti|-[țt]i|te|v[ăa]|o s[ăa] (?:î[țt]i|iti|te))\s*(?:scriu|dau\s+(?:un\s+)?(?:mesaj|sms|dm|pm)|zic|spun|povestesc|explic|trimit|caut|sun)[^.!?\n]{0,40}?(?:(?:în|in|pe)\s+(?:privat|pm|dm|pv|inbox|mesaj privat)|separat|între\s+noi|intre\s+noi|între\s+patru\s+ochi|intre\s+patru\s+ochi|doar\s+ție|doar\s+tie))|(?:(?:în|in|pe)\s+(?:privat|pm|dm|pv|inbox)[^.!?\n]{0,30}?(?:î[țt]i|iti|-[țt]i|te)\s*(?:scriu|zic|spun|povestesc|explic|caut))|(?:(?:vorbim|discutăm|discutam|continuăm|continuam|povestim)\s+(?:în|in|pe)\s+(?:privat|pm|dm|pv|inbox))|(?:(?:check|verifică|verifica|uită-te|uita-te)\s+(?:dm|pm|privatul|inbox))/i;
const gDmPend = {};   // personaj → ora până la care o promisiune e deja în curs
/* 17.11: „ți-am scris pe privat”, „ți-am trimis/dat mesaj”, „uită-te în privat”, „o să-ți scriu”… → mesajul chiar ajunge.
   Înainte se prindea doar „îți scriu în privat” (viitor), iar mesajul aștepta într-un cronometru care se pierdea dacă ieșeai din aplicație. */
const DM_CH = /(?:(?:în|in|pe)\s+(?:privat|pm|dm|pv|inbox|messenger|whatsapp|mesaje?\s+privat[ea]?)|mesaj(?:ul)?\s+(?:privat|direct)|\bseparat\b|între\s+patru\s+ochi|intre\s+patru\s+ochi|privatul)/i;
const DM_SENT = /(?:[țt]i-am\s+(?:mai\s+)?(?:scris|trimis|dat|lăsat|lasat)|(?:^|[\s,.!?„"(])(?:î|i)?[țt]i\s+(?:mai\s+)?(?:scriu|trimit|dau|las)\b|[-–][țt]i\s+(?:mai\s+)?(?:scriu|trimit|dau|las)\b|uit[ăa]-te\s+(?:în|in|pe)\s+(?:privat|pm|dm|inbox)|verific[ăa]\s+(?:privatul|inboxul|mesajele))/i;
const DM_MSG = /\b(?:mesaj|mesajul|sms|un\s+rând|două\s+vorbe)\b/i;
function gDmClaim(text){
  const all = String(text || '');
  for(const sen of all.split(/(?<=[.!?\n;])/)){
    const mp = sen.match(DM_PROMISE), ms = sen.match(DM_SENT), m = mp && (!ms || mp.index <= ms.index) ? mp : ms;
    if(!m) continue;
    const pre = sen.slice(0, m.index + 3).split(/[,;:]/).pop();   // doar propoziția în care stă verbul
    if(/(?:^|[\s„"(])(?:nu|n-)/i.test(pre.slice(-16))) continue;    // „nu ți-am scris”, „n-o să-ți scriu”, „nu-ți scriu”
    if(m === mp || DM_CH.test(all) || DM_MSG.test(sen) || /uit[ăa]-te|verific[ăa]/i.test(m[0])) return true;
  }
  return false;
}
const DM_ASK = /(?:scrie(?:[țt]i)?-?mi|da(?:[țt]i)?-?mi|trimite(?:[țt]i)?-?mi|s[ăa]-mi\s+(?:scrie|scrieți|dea|dați|trimită|trimiteți))[^.!?]{0,30}(?:privat|pm|dm|inbox|mesaj|direct)|(?:mesaj|scri\w*)[^.!?]{0,20}(?:în|in|pe)\s+privat/i;
const gUserLast = gc => { const m = gc && [...gc.msgs].reverse().find(x => x.role === 'user'); return m ? String(m.text || '').slice(0, 300) : ''; };
const DMQ_KEY = 'taifas.dmq.v1';
function dmqLoad(){ try{ const q = JSON.parse(localStorage.getItem(DMQ_KEY) || '[]'); return Array.isArray(q) ? q.filter(x => Date.now() - Math.max(x.at || 0, x.due || 0) < 864e5) : []; }catch(e){jErr(e,'dmqLoad'); return []; } }
function dmqSave(q){ try{ localStorage.setItem(DMQ_KEY, JSON.stringify(q.slice(-40))); }catch(e){jErr(e,'dmqSave');} }
function gDmQueue(g, c, o = {}){
  const q = dmqLoad();
  if(q.some(x => x.cid === c.id && x.gid === g.id)) return true;   // îi scrie deja
  if(q.filter(x => x.gid === g.id).length >= 6) return false;      // plafon pe grup (cost)
  q.push({id:uid(), gid:g.id, cid:c.id, promise:o.promise || '', req:o.req || '', due:o.due || Date.now() + 2000, tries:0, at:Date.now()});
  dmqSave(q); dmqKick(); return true;
}
let dmqT = null, dmqBusy = false;
function dmqKick(){ clearTimeout(dmqT); const q = dmqLoad(); if(!q.length) return; dmqT = setTimeout(dmqRun, Math.max(400, Math.min(...q.map(x => x.due)) - Date.now())); }
async function dmqRun(){
  if(dmqBusy) return; dmqBusy = true;
  try{
    for(const it of dmqLoad().filter(x => x.due <= Date.now())){
      const g = groups.find(x => x.id === it.gid), c = charById(it.cid);
      let ok = false, err = '';
      if(!g || !c) ok = true;   // grupul sau personajul nu mai există: renunțăm
      else if(!aiReady()) err = 'AI-ul nu e configurat';
      else try{ ok = await gGossip(g, c, {promise:it.promise, req:it.req, force:true, late:it.due - it.at > 3 * 6e4}); }catch(e){ err = String(e && e.message || e).slice(0, 90); }
      const q = dmqLoad(), k = q.findIndex(x => x.id === it.id); if(k < 0) continue;
      if(ok) q.splice(k, 1);
      else if(++q[k].tries >= 4){ q.splice(k, 1); if(c) toast(`${c.name} voia să-ți scrie în privat, dar mesajul n-a putut fi trimis${err ? ': ' + err : ''}.`, 6000); }
      else q[k].due = Date.now() + [20e3, 90e3, 300e3][q[k].tries - 1];
      dmqSave(q);
    }
  } finally { dmqBusy = false; dmqKick(); }
}
addEventListener('online', () => dmqKick());
document.addEventListener('visibilitychange', () => { if(!document.hidden) dmqKick(); });
function gDmPromise(g, c, text, req = '', line = null){
  if(!g || !c || !text || !gDmClaim(text)) return false;
  // 17.68: „Nadia, îți scriu în privat” e pentru Nadia, nu pentru tine; „îți scriu diseară” vine diseară, nu peste 20 de secunde
  const un = pnorm(S.userName || '').split(' ')[0], alt = gMembers(g).filter(o => o !== c).some(o => { const n = pnorm(o.name).split(' ')[0]; return n && n !== un && new RegExp('^(?:\\S+ ){0,2}' + n.replace(/a$/, '[ao]') + '\\b').test(pnorm(String(text).split(/[,!:]/)[0])) && /[,!:]/.test(text); });
  if(alt && !(line && line.toMe) && !(un && pnorm(text).split(' ').includes(un))) return false;
  const cl = String(text).split(/(?<=[.!?\n;])/).find(s => gDmClaim(s)) || text, cd = vbCand(vbN(cl), Date.now(), c);
  if((gDmPend[c.id] || 0) > Date.now()) return true;
  gDmPend[c.id] = Date.now() + 10 * 60e3;
  if(cd && cd.at - Date.now() > 3 * 6e4) return gDmQueue(g, c, {promise:String(text).slice(0, 300), req, due:cd.at});
  const past = /[țt]i-am\s/i.test(text);   // „ți-am scris”: mesajul trebuie să fie deja acolo
  const wait = S.typeReal === 'off' ? 1500 : past ? 2500 + Math.random() * 3500 : 12e3 + Math.random() * 25e3;
  return gDmQueue(g, c, {promise:String(text).slice(0, 300), req, due:Date.now() + wait});
}
/* (8): bârfa în privat: una din ele îți scrie separat, în chatul ei */
async function gGossip(g, c, o = {}){
  const gm = {};   // 9.65: dacă mesajul privat s-a oprit la limită
  if(!c || !aiReady() || !charById(c.id) || !groups.includes(g)) return false;
  if(!o.promise && !o.force && Date.now() - (g.dmAt || 0) < 3 * 36e5) return false;
  g.dmAt = Date.now(); await saveGroups();
  const u = S.userName.trim() || 'utilizatorul', recent = (grp === g ? gchat : (await DB.get('grp:' + g.id)) || {msgs:[]}).msgs.slice(-14).map(gLine).filter(Boolean).join('\n');
  const pv = live && live.c && live.c.id === c.id && live.ch && (live.ch.tid || 'main') === (c.thread || 'main') ? live.ch : cur && cur.id === c.id && chat && (chat.tid || 'main') === (c.thread || 'main') ? chat : await loadChat(c, c.thread || 'main'), seen = (pv.msgs || []).filter(m => !m.err && !m.pending && m.text).slice(-6).map(m => `${m.role === 'user' ? u : c.name}: ${plain(stripMood(stripReact(m.text))).replace(/\s+/g, ' ').slice(0, 220)}`).join('\n'), pf = [firNote(c, pv, (pv.msgs || []).length, {pro:true}), await lgPriv(c, pv).catch(e => (jErr(e,'gGossip'), '')), motifPrivNote(c, pv)].filter(Boolean).join('\n');   // 17.55: știe și ce ați vorbit în privat
  const out = await stream(`Ești ${c.name}. ${c.persona || ''}\nCum vorbești: ${c.speech || 'natural'}. Rămâi în personaj; nu spui că ești un AI.`, [{role:'user', text:
`Ce s-a vorbit recent în grupul „${g.name}”:
${recent}
${seen ? `Ultimele voastre mesaje din PRIVAT (nu le relua și nu le contrazice):
${seen}
` : ''}${pf ? pf + '\n' : ''}${o.req ? `Ultimul lucru pe care ți l-a cerut ${u} în grup: „${o.req}”.\n` : ''}${o.promise ? `În grup ${o.late ? 'i-ai spus mai devreme' : 'tocmai i-ai spus'} lui ${u}: „${o.promise}”. Ține-te de cuvânt: acesta ESTE mesajul privat despre care ai vorbit acolo. Scrie-i acum în PRIVAT (nu în grup) ce aveai de spus separat, ca o continuare firească; dacă ți-a cerut ceva, răspunde-i la asta. 1-4 propoziții, în stilul tău, fără acțiuni lungi; nu repeta replica din grup și nu spune că i-ai scris deja.` : o.req ? `${u} a cerut în grup să-i scrie cineva în privat, iar tu ai ales să-i scrii. Scrie-i acum în PRIVAT (nu în grup) răspunsul tău la ce a cerut, ca o continuare firească a discuției. 1-3 propoziții, în stilul tău, fără acțiuni lungi.` : `Scrie-i acum lui ${u} în PRIVAT (nu în grup) un mesaj scurt despre ce s-a întâmplat în grup: o bârfă, o părere sinceră despre cineva, o glumă doar între voi doi. 1-2 propoziții, în stilul tău, fără acțiuni lungi.`}`}], {max:o.promise || o.req ? 500 : 320, cid:c.id, tag:'grup', aux:!o.promise && !o.req, meta:gm});   // 9.60: bârfa obișnuită pe Haiku
  let tx = faraLiniute(stripMood(stripReact(String(out || '')))).replace(/\[[^\]\n]{1,80}\]/g, '').trim();
  if(gm.stop && gm.stop !== 'end_turn' && gm.stop !== 'stop_sequence') tx = (gTrimCut([tx])[0] || '');   // 9.65
  if(!tx) return false;
  const tid = c.thread || 'main', key = chatKey(c.id, tid), msg = {id:uid(), role:'ai', text:tx, alts:[tx], alt:0, ts:Date.now(), pro:true, fromGroup:g.id};
  // 9.57: dacă chatul ei e în memorie (deschis sau încă scrie), mesajul intră acolo; altfel salvarea chatului deschis îl ștergea din DB
  const mem = live && live.c && live.c.id === c.id && live.ch && (live.ch.tid || 'main') === tid ? live.ch : (cur && cur.id === c.id && chat && (chat.tid || 'main') === tid ? chat : null);
  if(mem){ mem.msgs.push(msg); await saveChat(c, mem); if(mem === chat && !$('#vChat').hidden){ renderMsgs(true); return true; } }
  else { const ch = await loadChat(c, tid); ch.msgs.push(msg); await chatWrite(key, ch); }
  c.last = tx.replace(/\*/g, '').slice(0, 90); c.lastAt = Date.now(); c.unread = (c.unread || 0) + 1; await saveChars();
  toast(`💬 ${c.name} ți-a scris în privat · atinge ca să citești`, 6000, () => openChat(c.id)); if(!$('#vHome').hidden) renderHome();
  return true;
}
/* (7): grupul trăiește și fără tine: când revii după câteva ore, ce și-au scris între ele (un singur apel)
   9.47: rulează și din fundal (la pornire, la revenirea în aplicație, la 30 min), nu doar când deschizi grupul;
         grupul primește mesaje necitite pe ecranul principal; slotul se consumă doar dacă a reușit (la eroare reîncearcă după 20 min);
         pragul: 2 ore fără mesaje, cel mult 3 pe zi; și un grup nou, fără mesaje, prinde viață după 2 ore */
const G_LIFE_GAP = 2 * 36e5, G_LIFE_DAY = 3;
let gLifeRun = false;
function gLifeDue(g, gc){
  if(!g || g.evId || giSettings(g).absence === 0 || (g.life === false && !g.factoryKey) || S.groupLife === 'off' || gMembers(g).length < 2) return 0;   // 17.19: echipa fabricii vorbește și ea (se reglează din grup, ca la bloc)
  if(g.factoryKey && !((window.TaifasFabrica?.lifeInfo?.(g)?.ids.length || 0) > 1)) return 0;   // nimeni la lucru: liniște
  if(g.communityKey && window.TaifasCommunity?.isActive && !window.TaifasCommunity.isActive(g)) return 0;   // 17.14: trăiește doar blocul în care ești
  const msgs = (gc.msgs || []).filter(m => m.role !== 'sys' && !m.err && !m.pending), last = msgs[msgs.length - 1];
  const lastTs = last ? (last.ts || 0) : (g.created || 0); if(!lastTs) return 0;
  const gap = Date.now() - lastTs;
  if(gap < G_LIFE_GAP * (1+(100-giSettings(g).absence)/100) || Date.now() - (gc.lifeAt || 0) < G_LIFE_GAP || Date.now() - (gc.lifeTry || 0) < 20 * 60e3) return 0;
  const d = dayKey(Date.now()); if(gc.lifeDay && gc.lifeDay.d === d && gc.lifeDay.n >= Math.ceil(G_LIFE_DAY*giSettings(g).absence/100)) return 0;
  return gap;
}
async function gLife(g, opts = {}){
  if(!aiReady() || gLifeRun || locked) return 0;
  const open = grp === g && gchat;
  if(open && gbusy) return 0;
  const gc = open ? gchat : ((await DB.get('grp:' + g.id)) || {msgs:[]});
  const gap = gLifeDue(g, gc); if(!gap) return 0;
  gLifeRun = true; gc.lifeTry = Date.now();
  window.TaifasCommunity?.activate(g,"",gc);
  const fx = g.factoryKey ? window.TaifasFabrica?.lifeInfo?.(g) : null;   // 17.19
  const ms = fx ? gMembers(g).filter(c => fx.ids.includes(String(c.id))) : gMembers(g), u = S.userName.trim() || 'utilizatorul', ac = new AbortController(); ac.g = g;
  if(open){ gbusy = ac; ac.typing = ms.slice(0, 2); renderGroup(); }
  const msgs = gc.msgs.filter(m => m.role !== 'sys'), last = msgs[msgs.length - 1];
  const base = Math.max(last ? (last.ts || Date.now() - gap) : Date.now() - gap, fx ? Date.now() - Math.max(20, fx.mins) * 60e3 : 0), mins = Math.max(5, Math.round((Date.now() - base) / 60000) - 1);   // fabrica: doar din orele de program
  let n = 0; const fir = groupFir(gc, ms), fNote = [groupFirNote(gc, ms, {f:fir}), await lgLoad().then(() => lgNote(g, gc, ms)), motifNote(gc, ms)].filter(Boolean).join('\n');   // 17.55, 17.56
  try{
    const out = await stream('Scrii continuarea realistă a unui chat de grup între personaje. Răspunzi DOAR cu JSON valid, în română.', [{role:'user', text:
`Grupul „${g.name}”${g.topic ? ' (' + g.topic + ')' : ''}. Canon: ${g.masterPrompt || ''}\nPersonajele:
${ms.map(c => `- ${c.name}: ${briefOf(c, 220)}${c.speech ? ' Vorbește: ' + c.speech : ''}`).join('\n')}
${giPrompt(g)}\n${fx ? fx.note + '\n' : ''}${gc.dyn ? 'Dinamica grupului: ' + gc.dyn + '\n' : ''}${msgs.length ? 'Ultimele mesaje:\n' + gc.msgs.slice(-12).map(gLine).filter(Boolean).join('\n') : 'Grupul e nou, încă nu și-a scris nimeni.'}
${u} a lipsit ${gapText(gap)} (acum e ${new Date().toLocaleString('ro-RO', {weekday:'long', hour:'2-digit', minute:'2-digit'})}). Între timp personajele și-au scris între ele, fără ${u}: ${gTone(g).life} mesaje scurte, ca într-un grup real.${(gc.rules || []).length ? ' Regulile grupului, stabilite de ' + u + ', le respectă: ' + gc.rules.map(r => r.t).join('; ') + '.' : ''}${gTone(g).sys ? ' ' + gTone(g).sys : ''}${gRelLines(gc, ms) ? ' Relațiile dintre ele: ' + gRelLines(gc, ms) + '.' : ''} Vorbesc UNA CU ALTA, fiecare în stilul ei. E o conversație cu un subiect concret, cu început și sfârșit, nu replici separate.\n${SCENE_CORE(u)}\n${fNote}${(gc.lifeSum || []).length ? `\nÎn pauzele dinainte au vorbit deja despre: ${gc.lifeSum.join('; ')}. Acum e alt subiect sau o urmare cu ceva nou.` : ''}\nPoate o pomenesc pe ${u} sau îl strigă la final. Să participe cel puțin două. Nu scrie mesaje de la ${u}.
JSON: {"summary":"pe scurt, un rând: ce au vorbit cât ai lipsit","messages":[{"name":"","text":"","min":30}],${LG_TALK(u)}}  ("name" = exact unul dintre: ${ms.map(c => c.name).join(', ')}; "min" = câte minute după ultimul mesaj, crescător, între 1 și ${mins})`}], {max:1800, signal:ac.signal, cid:ms[0].id, tag:'grup', aux:true});   // 9.60: „cât ai lipsit” pe Haiku
    const j = parseJSON(out) || {};
    const arr = sceneLines(j, g, gc, ms, {mentioned:[], worn:sceneWorn(gc, '', ms.map(c => c.name)), fir, cap:12}).lines.map(x => ({...x, text:faraLiniute(stripMood(stripReact(x.text))).replace(/\[[^\]\n]{1,80}\]/g, '').trim()})).filter(x => x.text);   // 17.55: fără ecou și fără anunțuri repetate
    if(!arr.length) throw new Error('răspuns gol'); lgTalk(ms, j.privat);
    for(const e of gc.vb || []) if(!e.s && VB_MSG.has(e.k) && e.at && e.at <= Date.now() && arr.some(x => x.c.id === e.who)) e.s = 'ținut';   // 17.68: a primit nota, a vorbit cât ai lipsit
    const d = dayKey(Date.now());
    gc.lifeDay = {d, n:(gc.lifeDay && gc.lifeDay.d === d ? gc.lifeDay.n : 0) + 1}; gc.lifeAt = Date.now(); delete gc.lifeErr; delete gc.fir; if(j.summary) gc.lifeSum = [...(gc.lifeSum || []), faraLiniute(String(j.summary)).slice(0, 120)].slice(-4);
    gc.msgs.push({id:uid(), role:'sys', text:'🌙 Cât ai lipsit' + (j.summary ? ' · ' + faraLiniute(String(j.summary)).slice(0, 160) : ''), ts:base + 1});
    let prevT = base + 2;
    for(const x of arr){ const ts = Math.min(Date.now() - 60e3, Math.max(prevT + 1, base + x.min * 60e3)); prevT = ts; motifSee(x.c, x.text, ts); gc.msgs.push({id:uid(), role:'ai', cid:x.c.id, name:x.c.name, text:x.text, ts, away:true}); }
    gc.dynN = (gc.dynN || 0) + 2; n = arr.length;
    const lm = gc.msgs[gc.msgs.length - 1];
    g.lastAt = Date.now(); g.last = gName(lm) + ': ' + plain(lm.text).slice(0, 80);
    if(!(grp === g && !$('#vGroup').hidden)) g.unread = (g.unread || 0) + n;
    let tgt = gc;
    if(grp === g && gchat && gchat !== gc && !gchat.dead){   // ai deschis grupul cât se scria: unim în conversația deschisă (9.57: același obiect, ca răspunsurile în curs să nu scrie într-o copie)
      const have = new Set(gchat.msgs.map(m => m.id)); for(const m of gc.msgs) if(!have.has(m.id)) gchat.msgs.push(m);
      gchat.msgs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
      for(const k of ['lifeDay', 'lifeAt', 'lifeTry', 'lifeSum', 'dynN']) gchat[k] = gc[k]; delete gchat.lifeErr;
      tgt = gchat;
    }
    if(tgt.dead) return n;
    await DB.set('grp:' + g.id, tgt); await saveGroups();
    if(fx) window.TaifasFabrica.lifeDone(g, faraLiniute(String(j.summary || ''))).catch(e => jErr(e,'gLife'));   // în Registru
    toast(`🌙 ${n} mesaje noi în „${g.name}” cât ai lipsit`, 3500);
    if(!$('#vHome').hidden) renderHome();
    const prom = arr.find(x => gDmClaim(x.text));   // 9.58: o promisiune făcută cât ai lipsit se ține și ea
    if(prom) gDmPromise(g, prom.c, prom.text);
    else if(Math.random() < .5) setTimeout(() => gGossip(g, arr[Math.floor(Math.random() * arr.length)].c).catch(e => jErr(e,'gLife')), 8000);
  } catch(e){
    gc.lifeErr = String(e && e.message || e).slice(0, 160);
    // 9.57: dacă între timp ai deschis grupul (altă copie în memorie), salvăm copia deschisă; altfel mesajele tale noi se pierdeau
    if(grp === g && gchat && gchat !== gc){ if(!gchat.dead){ gchat.lifeTry = gc.lifeTry; gchat.lifeErr = gc.lifeErr; await DB.set('grp:' + g.id, gchat).catch(e => jErr(e,'gLife')); } }
    else if(!gc.dead) await DB.set('grp:' + g.id, gc).catch(e => jErr(e,'gLife'));
    if(opts.loud && e.name !== 'AbortError') toast('🌙 Grupul n-a putut „trăi” fără tine: ' + gc.lifeErr + ' (reîncerc în 20 min)', 5000);
  } finally { gLifeRun = false; if(open && gbusy === ac) gbusy = null; if(grp === g) renderGroup(true);
    const ag = ac.again; if(ag && grp === ag.g && gchat === ag.gc && !ag.gc.dead) setTimeout(() => gRespond(ag.text, false, false, {bomb:ag.bomb}).catch(e => jErr(e,'gLife')), 300); }
  return n;
}
/* 17.20: ce se întâmplă la fabrică ajunge în grupul echipei: o notă scurtă, apoi (dacă se poate) 1-3 replici scrise de AI */
async function fxTarget(g){ return grp === g && gchat ? gchat : (await DB.get('grp:' + g.id)) || {msgs:[]}; }
async function fxPut(g, msgs){
  if(!groups.includes(g)) return;
  const gc = await fxTarget(g); if(gc.dead) return;
  gc.msgs.push(...msgs);
  if(!gViewing(g)) g.unread = (g.unread || 0) + msgs.filter(m => m.role === 'ai').length;
  await gSave(g, gc); if(grp === g) renderGroup(true); if(!$('#vHome').hidden) renderHome();
}
async function fxPost(g, text){ await fxPut(g, [{id:uid(), role:'sys', text, ts:Date.now()}]); }
const FX_SCENES = 6;   // cel mult atâtea pe zi (cost)
async function fxScene(g, o){
  if(!aiReady() || locked || S.groupLife === 'off' || (grp === g && gbusy)) return null;
  const day = dayKey(Date.now()); if(g.fxDay && g.fxDay.d === day && g.fxDay.n >= FX_SCENES) return null;
  const ms = gMembers(g).filter(c => o.ids.includes(String(c.id))).slice(0, 4); if(!ms.length) return null;
  g.fxDay = {d:day, n:(g.fxDay && g.fxDay.d === day ? g.fxDay.n : 0) + 1};
  const gc0 = await fxTarget(g), u = S.userName.trim() || 'utilizatorul';
  const out = await stream('Scrii replicile unor colegi într-un chat de grup, despre ce se întâmplă acum la fabrică. Răspunzi DOAR cu JSON valid, în română.', [{role:'user', text:
`Personajele care scriu:
${ms.map(c => `- ${c.name}: ${briefOf(c, 260)}${c.speech ? ' Vorbește: ' + c.speech : ''}\n  ${window.TaifasFabrica?.staffContext?.(c.id, g) || ''}`).join('\n')}
${giPrompt(g)}
Ultimele mesaje:\n${gc0.msgs.slice(-8).map(gLine).filter(Boolean).join('\n') || '-'}
CE S-A ÎNTÂMPLAT: ${o.note}
Fiecare mesaj spune ceva diferit despre ce s-a întâmplat: ce face, ce știe, ce îl supără, ce propune. Nu repeta vestea cu alte cuvinte, nu aproba doar.
${groupFirNote(gc0, ms)}
Scrie ${ms.length === 1 ? 'un singur mesaj' : `între 1 și ${Math.min(o.max || 3, ms.length + 1)} mesaje`}, scurte (cel mult 2 propoziții), fiecare în stilul lui. Nu scrie mesaje de la ${u}.
JSON: {"messages":[{"name":"","text":""${o.choices ? `,"pro":"${o.choices.join('|')}"` : ''}}]}  ("name" = exact unul dintre: ${ms.map(c => c.name).join(', ')}${o.choices ? '; "pro" = varianta pe care o susține' : ''})`}], {max:700, cid:ms[0].id, tag:'grup', aux:true});
  const j = parseJSON(out) || {}, arr = sceneLines(j, g, gc0, ms, {mentioned:[], worn:[], cap:o.max || 3}).lines.map(x => ({...x, text:faraLiniute(stripMood(stripReact(x.text))).replace(/\[[^\]\n]{1,80}\]/g, '').trim()})).filter(x => x.text);
  if(!arr.length) return null;
  let ts = Date.now();
  await fxPut(g, arr.map(x => ({id:uid(), role:'ai', cid:x.c.id, name:x.c.name, text:x.text, ts:ts++})));
  const st = new Map(); if(o.choices) for(const x of arr) if(o.choices.includes(x.pro)) st.set(String(x.c.id), x.pro);
  return {stances:[...st].map(([cid, action]) => ({cid, action}))};
}
// invitație acceptată: personajul începe conversația, în chatul deschis cu el
function fxMeet(c, note){ if(busy || !aiReady() || cur !== c || !chat) return; reply(null, {pro:true, sched:true, note}).catch(e => jErr(e,'fxMeet')); }
// 9.47: din fundal, pentru toate grupurile (cel mult 2 pe tură, cele mai recente întâi)
async function gLifeSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(!groups.length || !bgReady() || locked || document.hidden || S.groupLife === 'off') return;
  let done = 0;
  for(const g of [...groups].filter(x => x.life !== false || x.factoryKey).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))){
    if(done >= 2 || document.hidden) break;
    if(grp === g && !$('#vGroup').hidden) continue;   // ești chiar în grup: nu „lipsești”
    if(await gLife(g).catch(_je => (jErr(_je,'gLifeSweep'),0))) done++;
  }
}

