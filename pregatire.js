/* Taifas 17.26 — pregătirea personajelor la grămadă.
   Ia personajele pe rând și cheamă exact pașii butonului din Studio (fidGo): aceleași verificări, praguri și prompturi.
   Coada stă în telefon (DB 'prep-lot'): pauză, continuare, reluare după ce aplicația s-a închis. După o închidere nu pornește
   singură, pentru că fiecare personaj costă. */
(() => {
  'use strict';
  const KEY = 'prep-lot', SAY = {rand:'așteaptă', lucru:'în lucru', gata:'gata', bun:'gata de folosit', partial:'incomplet', sarit:'sărit'};
  let lot = null, running = false, timer = 0, picked = null, cache = null;
  const busy = () => !!lot && (lot.st === 'mers' || lot.st === 'pauza');
  const save = () => DB.set(KEY, lot).catch(e => jErr(e, 'pregatire'));
  const left = () => lot ? lot.q.filter(x => x.s === 'rand' || x.s === 'lucru') : [];

  const nr = (n, a, b) => n === 1 ? '1 ' + a : n + (n % 100 >= 20 || n % 100 === 0 && n ? ' de ' : ' ') + b;

  /* ── cine are nevoie și cât costă ── */
  const fit = c => !!(c && c.photo && (c.stil || 'photo') === 'photo' && !duoOn(c));
  function need(c){
    if(!fit(c)) return null;
    const K = kitState(c); if(K.ok) return null;
    const g = referenceGaps(c); if(studioSpent(c, K, g)) return null;
    const body = c.photoFull ? g.body.length : looksYoung(c) || ['hips', 'full'].includes(bodySeenOf(c)) ? 0 : BODY_CORE.length;   // 17.29: dacă nu se știe încă, estimarea e cea mai mare
    return {id:c.id, miss:K.miss.length, fresh:!c.photoFull && !sheetOf(c).length, img:Math.ceil(((c.photoFull ? 0 : 2) + (closeOf(c) ? 0 : 2) + g.face.length + body) * 1.2)};
  }
  function needs(){
    const sig = chars.length + '|' + (lot ? lot.q.filter(x => x.s !== 'rand').length : 0);
    if(cache && cache.sig === sig && Date.now() - cache.at < 20e3) return cache.v;
    cache = {sig, at:Date.now(), v:[...chars].sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.lastAt || b.created || 0) - (a.lastAt || a.created || 0)).map(need).filter(Boolean)};
    return cache.v;
  }
  // ales din start: cât ajunge azi din plafon (favoritele și cele cu care vorbești întâi), nu toată biblioteca
  function today(){
    const all = needs(), cap = rw() ? rwCapLeft() : Infinity, out = new Set(); let sum = 0;
    for(const x of all){ sum += x.img * per(); if(out.size && (sum > cap || out.size >= 10)) break; out.add(x.id); }
    return out;
  }
  const rw = () => S.rw === 'on' && rwReady(), per = () => rw() ? rwPer() : 0, msPer = () => S.prepMs > 0 ? S.prepMs : 5000;
  const mins = ms => { const m = Math.max(1, Math.round(ms / 60e3)); return m < 60 ? 'cam ' + m + ' min' : 'cam ' + Math.floor(m / 60) + ' h' + (m % 60 >= 5 ? ' ' + m % 60 + ' min' : ''); };
  const money = v => v < .01 ? 'sub $0.01' : '$' + v.toFixed(2);

  /* ── motorul ── */
  function halt(why){ lot.st = 'pauza'; lot.why = why; }
  async function gate(){
    if(!navigator.onLine){ halt('Nu ai internet. Apasă „Continuă” când revine.'); return false; }
    if(S.imgProv === 'none'){ halt('Pozele sunt oprite din Setări → Poze.'); return false; }
    if(rw() && rwCapLeft() < .05){ halt('capped'); return false; }
    if(document.hidden) await untilVisible();
    while(call && lot && lot.st === 'mers') await sleep(3000);   // în timpul unui apel telefonul are nevoie de tot
    return !!lot && lot.st === 'mers';
  }
  async function run(){
    if(!lot) return; if(running){ lot.st = 'mers'; lot.why = ''; draw(); return; }   // pauza anulată înainte să se oprească
    running = true; lot.st = 'mers'; lot.why = ''; keepAwake(true); draw();
    let streak = 0, last = '';
    try{
      await save();
      while(lot && lot.st === 'mers'){
        const it = lot.q.find(x => x.s === 'rand'); if(!it) break;
        if(!await gate()) break;
        const c = charById(it.id);
        if(!fit(c)){ it.s = 'sarit'; it.why = 'Personajul nu mai are portret sau a fost șters.'; continue; }
        for(let i = 0; i < 600 && (studioRun.has(c.id) || kitBusy.has(c.id)) && lot && lot.st === 'mers'; i++) await sleep(1000);
        if(!lot || lot.st !== 'mers') break;
        const n = need(c); if(!n){ it.s = kitState(c).ok ? 'gata' : 'bun'; await save(); continue; }
        it.s = 'lucru'; it.why = ''; const mine = lot, u0 = rwDay().usd, n0 = rwDay().n, t0 = Date.now(); draw(); await save();
        const r = await fidGo(c, {quiet:true}) || {};
        const usd = Math.max(0, rwDay().usd - u0), img = Math.max(0, rwDay().n - n0), ms = Date.now() - t0;
        it.usd = (it.usd || 0) + usd; mine.usd = (mine.usd || 0) + usd; mine.img = (mine.img || 0) + img;
        if(img >= 5){ S.prepMs = Math.round(S.prepMs > 0 ? S.prepMs * .6 + ms / img * .4 : ms / img); saveSettings(); }
        if(!lot || lot !== mine) break;                       // oprit cu totul între timp
        const live = charById(it.id); if(!live){ it.s = 'sarit'; it.why = 'Personajul a fost șters.'; continue; }
        const K = kitState(live), capped = rw() && rwCapLeft() < .05;
        it.audit = r.audit || 0;
        if(r.busy){ it.s = 'rand'; await sleep(2000); continue; }
        if(tfPause){ it.s = 'rand'; await sleep(5000); continue; }   // 17.46: motorul repornește singur
        if(tfStalled){ it.s = 'rand'; halt('Recunoașterea feței s-a blocat. Închide complet Taifas, redeschide-l și apasă „Continuă”.'); }
        else if(r.face){ it.s = 'sarit'; it.why = r.face; }
        else if(K.ok) it.s = 'gata';
        else if(capped){ it.s = 'rand'; halt('capped'); }
        else if(studioSpent(live, K)) it.s = 'bun';
        else { it.s = 'partial'; it.why = r.gen || r.err || 'Mai lipsesc ' + K.miss.length + ' repere.'; }
        // aceeași eroare la trei personaje la rând: nu e de la ele
        const er = it.s === 'partial' ? r.gen || r.err : r.face && /descărcat|măsura|calcula/.test(r.face) ? r.face : '';
        if(er && er === last) streak++; else { streak = er ? 1 : 0; last = er; }
        if(streak >= 3 && lot.st === 'mers'){ lot.q.filter(x => x.why === er).forEach(x => { x.s = 'rand'; x.why = ''; }); halt('Trei personaje la rând s-au oprit din același motiv: ' + er); }
        cache = null; draw(); await save();
        if(lot && lot.st === 'mers') await idleGate(1200);     // între personaje, lasă telefonul să respire
      }
    }catch(e){ jErr(e, 'pregatire'); if(lot){ const w = lot.q.find(x => x.s === 'lucru'); if(w) w.s = 'rand'; halt('S-a oprit neașteptat: ' + String(e.message || e).slice(0, 120)); } }
    finally{ running = false; keepAwake(false); }
    if(!lot){ draw(true); return; }
    if(lot.st === 'mers' && left().length) return run();       // coada veche a fost oprită și ai pornit alta
    if(!left().length){
      lot.st = 'gata'; lot.end = Date.now(); const ok = lot.q.filter(x => x.s === 'gata' || x.s === 'bun').length;
      toast(`${ok === 1 ? 'Un personaj e pregătit' : nr(ok, '', 'personaje') + ' sunt pregătite'}${ok < lot.q.length ? ' din ' + lot.q.length + '. Vezi ce a rămas în Personaje.' : '.'}`, 5000);
    } else if(lot.why) toast('Pregătirea e în pauză. ' + whyText(), 6000);
    cache = null; await save(); draw(true);
  }
  function start(ids){
    if(busy()) return; ids = [...new Set(ids)]; if(!ids.length) return;
    lot = {v:1, at:Date.now(), st:'mers', why:'', usd:0, img:0, q:ids.map(id => ({id, s:'rand', img:(needs().find(x => x.id === id) || {}).img || 20}))};
    picked = null; run().catch(e => jErr(e, 'pregatire')); open();
  }
  function pause(){ if(lot && lot.st === 'mers'){ lot.st = 'pauza'; lot.why = ''; save(); draw(); } }
  async function stop(){ lot = null; cache = null; await DB.del(KEY).catch(e => jErr(e, 'pregatire')); draw(true); }
  async function boot(){
    try{ const x = await DB.get(KEY); if(!x || x.v !== 1 || !Array.isArray(x.q)) return;
      if(x.st === 'gata' && Date.now() - (x.end || 0) > 864e5){ await DB.del(KEY); return; }
      for(const i of x.q) if(i.s === 'lucru') i.s = 'rand';
      if(x.st === 'mers'){ x.st = 'pauza'; x.why = 'Aplicația s-a închis înainte să termine.'; }
      lot = x; draw(true);
    }catch(e){ jErr(e, 'pregatire'); }
  }
  const whyText = () => !lot ? '' : lot.why !== 'capped' ? lot.why : rwCapLeft() < .05 ? `Plafonul zilnic Runware (${money(RW_CAP[S.rwCap] ?? .5)}) s-a atins. Continui mâine sau îl mărești.` : 'Plafonul zilnic Runware se atinsese, dar acum ai din nou loc.';

  /* ── ce se vede ── */
  const nowText = () => { const w = lot && lot.q.find(x => x.s === 'lucru'), c = w && charById(w.id); return c ? c.name + ' · ' + (studioRun.get(c.id) || 'Pregătesc…') : 'Aștept…'; };
  const done = () => lot.q.length - left().length;
  function eta(){ const L = left(); return L.reduce((n, x) => n + (x.img || 20), 0) * msPer(); }
  // o bandă scurtă pe Acasă și în Personaje: ce merge acum sau, în Personaje, câte n-au repere
  function bar(tab){
    if(lot && lot.st === 'mers') return `<button class="lotbar run" data-lot><span class="spin"></span><span><b>Pregătesc personajele: ${done()} din ${lot.q.length}</b><small>${esc(nowText())}</small></span><i style="width:${Math.round(done() / lot.q.length * 100)}%"></i></button>`;
    if(lot && lot.st === 'pauza') return `<button class="lotbar" data-lot><span><b>Pregătirea e în pauză: ${done()} din ${lot.q.length}</b><small>${esc(whyText() || 'Continui când vrei.')}</small></span><em>›</em></button>`;
    if(tab !== 'chars' || S.imgProv === 'none') return '';
    const n = needs().length; if(!n) return '';
    return `<button class="lotbar" data-lot><span><b>${n === 1 ? 'Un personaj nu are' : nr(n, '', 'personaje') + ' nu au'} toate reperele</b><small>Pregătește-le deodată, ca pozele să le semene</small></span><em>›</em></button>`;
  }
  function draw(full){
    clearTimeout(timer);
    const box = document.querySelector('.sheet #lotBox'); if(box) view(box);
    if(!$('#vHome').hidden){ if(full) renderHome(); else for(const b of $$('#vHome .lotbar')){ const h = bar(homeTab); if(h){ const t = document.createElement('div'); t.innerHTML = h; b.replaceWith(t.firstChild); } } }
    if(lot && lot.st === 'mers' || running) timer = setTimeout(draw, 1500);
  }
  function open(ids){
    if(!busy() && lot && lot.st === 'gata' && ids){ lot = null; DB.del(KEY).catch(e => jErr(e, 'pregatire')); }
    if(!busy()) picked = ids ? new Set(needs().filter(x => ids.includes(x.id)).map(x => x.id)) : today();
    openSheet('<h4>Pregătește personajele</h4><div class="pad" id="lotBox"></div>'); view(document.querySelector('.sheet #lotBox'));
  }
  const face = c => `<span class="lotav">${c ? avatarHTML(c) : ''}</span>`;
  function view(box){ if(lot) viewRun(box); else viewPick(box); }
  function viewPick(box){
    const all = needs(); if(!picked) picked = today();
    if(!all.length){ box.innerHTML = '<p class="hint">Toate personajele cu portret au reperele făcute.</p>'; return; }
    box.innerHTML = `<p class="hint">Fac reperele de față și de corp, câte un personaj pe rând. Poți folosi aplicația între timp, dar ține-o deschisă. Dacă o închizi, continui de unde a rămas.</p>
      <div class="lotall"><b id="lotN"></b><button class="btn sm" id="lotAll">Toate</button><button class="btn sm" id="lotNone">Niciunul</button></div>
      <div class="lotlist">${all.map(x => { const c = charById(x.id); return `<label class="lotrow"><input type="checkbox" data-lotc="${esc(x.id)}" ${picked && picked.has(x.id) ? 'checked' : ''}>${face(c)}<span><b>${esc(c.name)}</b><small>${x.fresh ? 'Fără repere' : x.miss === 1 ? 'Mai lipsește un reper' : 'Mai lipsesc ' + x.miss + ' repere'}</small></span></label>`; }).join('')}</div>
      <div class="lotsum" id="lotSum"></div><button class="btn pri" id="lotGo"></button>`;
    hydrate(box);
    const q = id => box.querySelector('#' + id), upd = () => {
      const sel = all.filter(x => picked.has(x.id)), img = sel.reduce((n, x) => n + x.img, 0), usd = img * per(), cap = rwCapLeft();
      q('lotN').textContent = sel.length + ' din ' + all.length + ' alese';
      let fits = 0, sum = 0; for(const x of sel){ sum += x.img * per(); if(sum <= cap) fits++; else break; }
      q('lotSum').innerHTML = !sel.length ? '<p>Alege cel puțin un personaj.</p>' : `<p><b>Până la ${nr(img, 'imagine', 'imagini')}${per() ? ', aproximativ ' + money(usd) : ''}, ${mins(img * msPer())}.</b> E o estimare; se corectează pe parcurs.${aiReady() ? ' Se adaugă citirea trăsăturilor cu AI-ul de text.' : ' Fără cheia Claude, trăsăturile nu se citesc.'}</p>`
        + (rw() && Number.isFinite(cap) && usd > cap ? `<p class="lotcap">Azi mai ai ${money(Math.max(0, cap))} din plafonul Runware, deci ajunge pentru ${fits === 0 ? 'mai puțin de un personaj' : fits === 1 ? 'un personaj' : 'cam ' + nr(fits, '', 'personaje')}. Apoi intră în pauză și continui mâine.<button class="btn sm" id="lotCap">Schimbă plafonul</button></p>` : '');
      const b = q('lotGo'); b.disabled = !sel.length; b.textContent = sel.length === 1 ? 'Pregătește personajul' : `Pregătește ${nr(sel.length, 'personaj', 'personaje')}`;
      const k = q('lotCap'); if(k) k.onclick = capGo;
    };
    box.querySelectorAll('[data-lotc]').forEach(i => i.onchange = () => { i.checked ? picked.add(i.dataset.lotc) : picked.delete(i.dataset.lotc); upd(); });
    const set = on => { picked = new Set(on ? all.map(x => x.id) : []); box.querySelectorAll('[data-lotc]').forEach(i => i.checked = on); upd(); };
    q('lotAll').onclick = () => set(true); q('lotNone').onclick = () => set(false);
    q('lotGo').onclick = () => start(all.filter(x => picked.has(x.id)).map(x => x.id)); upd();
  }
  const capGo = () => { closeSheet(); openSettings(); openSetPanel('img'); setTimeout(() => { const e = $('#stRwCap'); if(e) e.scrollIntoView({block:'center'}); }, 400); };
  function viewRun(box){
    const st = lot.st, ending = st === 'pauza' && running;
    const head = st === 'gata' ? 'Am terminat' : st === 'mers' ? nowText() : ending ? 'Mă opresc după ' + nowText().split(' · ')[0] : 'În pauză';
    const cost = lot.img ? `${nr(lot.img, 'imagine', 'imagini')}${lot.usd ? ', ' + money(lot.usd) : ''}` : '';
    const sig = JSON.stringify([st, running, lot.why, lot.q.map(x => x.s)]);
    if(box.dataset.sig !== sig){
      box.dataset.sig = sig; const top = box.querySelector('.lotlist')?.scrollTop || 0;
      const act = st === 'mers' ? '<button class="btn" id="lotPause">Pauză</button>' : st === 'pauza' ? `<button class="btn pri" id="lotOn">Continuă</button><button class="btn" id="lotStop">Oprește de tot</button>` : '<button class="btn pri" id="lotEnd">Închide lista</button>';
      box.innerHTML = `<div class="lothead"><b role="status" id="lotNow"></b><small id="lotSub"></small><progress max="${lot.q.length}" value="${done()}"></progress></div>
        ${st === 'pauza' && lot.why ? `<p class="lotcap">${esc(whyText())}${lot.why === 'capped' ? '<button class="btn sm" id="lotCap">Schimbă plafonul</button>' : ''}</p>` : ''}
        <div class="btns">${act}</div>
        <div class="lotlist">${lot.q.map(x => { const c = charById(x.id); return `<button class="lotrow" data-lotp="${esc(x.id)}" data-s="${x.s}">${face(c)}<span><b>${esc(c ? c.name : 'Personaj șters')}</b><small>${esc((SAY[x.s] || x.s).replace(/^./, m => m.toUpperCase()) + (x.why ? '. ' + x.why : '') + (x.audit ? `. ${plural(x.audit, 'contradicție', 'contradicții')} între text și poze` : ''))}</small></span></button>`; }).join('')}</div>`;
      hydrate(box); box.querySelector('.lotlist').scrollTop = top;
      const on = (id, f) => { const b = box.querySelector('#' + id); if(b) b.onclick = f; };
      on('lotPause', pause); on('lotOn', () => run().catch(e => jErr(e, 'pregatire'))); on('lotCap', capGo); on('lotEnd', () => { closeSheet(); stop(); });
      on('lotStop', () => confirmSheet('Oprești pregătirea? Reperele făcute până acum rămân.', 'Oprește', stop));
      box.querySelectorAll('[data-lotp]').forEach(b => b.onclick = () => { if(charById(b.dataset.lotp)){ closeSheet(); charProfile(b.dataset.lotp); } });
    }
    box.querySelector('#lotNow').textContent = head;
    box.querySelector('#lotSub').textContent = [`${done()} din ${lot.q.length}`, cost, st === 'mers' && left().length ? 'mai durează ' + mins(eta()) : ''].filter(Boolean).join(' · ');
  }
  window.TaifasLot = {open, bar, needs, boot, start, pause, run, stop, get state(){ return lot; }, get running(){ return running; }};
})();
