/* Taifas 17.51 — gesturile de pe o poză deschisă, la fel peste tot (conversație, album, profil, editor).
   Două degete: mărește în jurul degetelor și poza le urmează. Două atingeri: mărește în locul atins, apoi înapoi. Un deget: mută poza mărită,
   fără să iasă din ecran. Nemărită: la stânga sau la dreapta trece la alta, în jos închide. O atingere: ascunde sau arată butoanele. */
function pozaGest(stage, img, o = {}){
  const MAX = 6, TAP = 2.5, pts = new Map(); let sc = 1, tx = 0, ty = 0, st = null, tapT = 0, last = null, moved = false, vel = null;
  const put = ms => { img.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.7,.2,1)` : 'none'; img.style.transform = sc === 1 && !tx && !ty ? '' : `translate(${tx}px,${ty}px) scale(${sc})`; };
  const say = () => stage.classList.toggle('zoomed', sc > 1.01);
  // unde stă poza nemărită: elementul poate fi mai mare decât poza din el (object-fit: contain)
  const geo = () => { const S = stage.getBoundingClientRect(), W = img.offsetWidth, H = img.offsetHeight, k = img.naturalWidth ? Math.min(W / img.naturalWidth, H / img.naturalHeight) : 1, w = img.naturalWidth ? img.naturalWidth * k : W, h = img.naturalWidth ? img.naturalHeight * k : H;
    const P = img.offsetParent ? img.offsetParent.getBoundingClientRect() : S; return {S, l:P.left + img.offsetLeft, t:P.top + img.offsetTop, x:(W - w) / 2, y:(H - h) / 2, w, h}; };
  const hold = (g, s, x, y) => {   // poza mărită nu pleacă de pe ecran; dacă încape pe o direcție, stă la mijloc
    const one = (a, off, size, A, L) => { const n = size * s; if(n <= L) return A + (L - n) / 2 - a - off * s; return Math.min(A - a - off * s, Math.max(A + L - n - a - off * s, x0)); };
    let x0 = x; const nx = one(g.l, g.x, g.w, g.S.left, g.S.width); x0 = y; return [nx, one(g.t, g.y, g.h, g.S.top, g.S.height)]; };
  const at = (f, g, ns, cx, cy, nx = cx, ny = cy) => { const ox = (cx - g.l - f.tx) / f.sc, oy = (cy - g.t - f.ty) / f.sc; sc = ns; tx = nx - g.l - ox * ns; ty = ny - g.t - oy * ns; };   // punctul (cx, cy) ajunge sub (nx, ny)
  const settle = ms => { if(sc <= 1.02){ sc = 1; tx = ty = 0; } else { const g = geo(); if(sc > MAX) at({sc, tx, ty}, g, MAX, g.S.left + g.S.width / 2, g.S.top + g.S.height / 2); [tx, ty] = hold(g, sc, tx, ty); } put(ms); say(); };
  const reset = ms => { sc = 1; tx = ty = 0; put(ms || 0); say(); };
  const zoomAt = (ns, x, y) => { if(ns <= 1) return reset(260); const g = geo(); at({sc, tx, ty}, g, Math.min(MAX, ns), x, y); [tx, ty] = hold(g, sc, tx, ty); put(260); say(); };
  const begin = () => { const L = [...pts.values()]; if(!L.length){ st = null; return; } if(img.style.transition !== 'none'){ const m = new DOMMatrixReadOnly(getComputedStyle(img).transform); if(m.a){ sc = m.a; tx = m.e; ty = m.f; } put(0); }   // prinsă din mers
    const g = geo(); st = L.length > 1 ? {two:true, g, sc, tx, ty, d:Math.max(12, Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y)), cx:(L[0].x + L[1].x) / 2, cy:(L[0].y + L[1].y) / 2} : {g, sc, tx, ty, x:L[0].x, y:L[0].y}; };
  const mine = e => !e.target.closest('button,a,input,summary,details,video');
  stage.addEventListener('pointerdown', e => { if(!mine(e) || (e.pointerType === 'mouse' && e.button)) return; try{ stage.setPointerCapture(e.pointerId); }catch(x){ jErr(x, 'pozaGest'); }
    if(!pts.size){ moved = false; vel = null; } pts.set(e.pointerId, {x:e.clientX, y:e.clientY}); if(pts.size > 1) moved = true; begin(); });
  stage.addEventListener('pointermove', e => {
    if(!pts.has(e.pointerId) || !st) return; pts.set(e.pointerId, {x:e.clientX, y:e.clientY}); const L = [...pts.values()];
    if(st.two){ if(L.length < 2) return; const d = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y); let ns = st.sc * d / st.d; if(ns > MAX) ns = MAX + (ns - MAX) * .2; if(ns < 1) ns = 1 - (1 - ns) * .35; at(st, st.g, ns, st.cx, st.cy, (L[0].x + L[1].x) / 2, (L[0].y + L[1].y) / 2); put(0); return; }
    const dx = e.clientX - st.x, dy = e.clientY - st.y; if(!moved && Math.hypot(dx, dy) < 9) return; moved = true;
    if(sc > 1.01){ const x = st.tx + dx, y = st.ty + dy, [hx, hy] = hold(st.g, sc, x, y); tx = hx + (x - hx) * .3; ty = hy + (y - hy) * .3;   // la margine opune rezistență
      const n = performance.now(); vel = vel && n - vel.t < 80 ? {t:n, x:e.clientX, y:e.clientY, vx:.6 * (e.clientX - vel.x) / Math.max(1, n - vel.t) + .4 * vel.vx, vy:.6 * (e.clientY - vel.y) / Math.max(1, n - vel.t) + .4 * vel.vy} : {t:n, x:e.clientX, y:e.clientY, vx:0, vy:0}; }
    else { st.ax = st.ax || (Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'); if(st.ax === 'x'){ tx = o.onSwipe && (!o.can || o.can(dx < 0 ? 1 : -1)) ? dx : dx * .25; ty = 0; } else { tx = 0; ty = o.onClose ? Math.max(0, dy) : 0; stage.style.setProperty('--trag', String(Math.min(1, ty / 400))); } }
    put(0); });
  const up = e => {
    if(!pts.delete(e.pointerId)) return; if(pts.size){ begin(); return; }   // un deget ridicat din două: celălalt continuă să mute
    const s = st; st = null; stage.style.removeProperty('--trag'); if(!s) return; const off = e.type === 'pointercancel';
    if(!moved && !off){ const n = Date.now(), p = {x:e.clientX, y:e.clientY, n}; if(last && n - last.n < 320 && Math.hypot(p.x - last.x, p.y - last.y) < 45){ clearTimeout(tapT); last = null; zoomAt(sc > 1.01 ? 1 : TAP, p.x, p.y); if(o.onZoom) o.onZoom(sc); return; }
      last = p; clearTimeout(tapT); tapT = setTimeout(() => { if(stage.isConnected && o.onTap) o.onTap(); }, 330); return; }
    last = null; if(s.two || sc > 1.01){ if(!s.two && vel && performance.now() - vel.t < 60){ tx += vel.vx * 160; ty += vel.vy * 160; } settle(320); if(o.onZoom) o.onZoom(sc); return; }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if(!off && s.ax === 'x' && Math.abs(dx) > 60 && o.onSwipe && (!o.can || o.can(dx < 0 ? 1 : -1))){ o.onSwipe(dx < 0 ? 1 : -1); return; }
    if(!off && s.ax === 'y' && dy > 110 && o.onClose){ o.onClose(); return; } reset(260); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { if(!mine(e)) return; e.preventDefault(); const g = geo(), ns = Math.max(1, Math.min(MAX, sc * Math.exp(-e.deltaY * .0022))); at({sc, tx, ty}, g, ns, e.clientX, e.clientY); if(ns <= 1.01) reset(); else { [tx, ty] = hold(g, sc, tx, ty); put(0); say(); } }, {passive:false});
  if(window.ResizeObserver){ let w = 0, h = 0; const ro = new ResizeObserver(() => { if(!stage.isConnected){ ro.disconnect(); return; } if(w && (w !== stage.clientWidth || h !== stage.clientHeight)) reset(); w = stage.clientWidth; h = stage.clientHeight; }); ro.observe(stage); }
  return {reset, zoomAt, get sc(){ return sc; }, rect(b){ const g = geo(); return {x:g.l + tx + (g.x + b.x * g.w) * sc - g.S.left, y:g.t + ty + (g.y + b.y * g.h) * sc - g.S.top, w:b.w * g.w * sc, h:b.h * g.h * sc}; }, slide(d){ sc = 1; tx = d * 70; ty = 0; put(0); say(); requestAnimationFrame(() => requestAnimationFrame(() => { tx = 0; put(220); })); },
    toBox(b, part = .55){ reset(); const g = geo(), ns = Math.max(1.5, Math.min(MAX, part * Math.min(g.S.width / (b.w * g.w), g.S.height / (b.h * g.h)))); at({sc:1, tx:0, ty:0}, g, ns, g.l + g.x + (b.x + b.w / 2) * g.w, g.t + g.y + (b.y + b.h / 2) * g.h, g.S.left + g.S.width / 2, g.S.top + g.S.height / 2); [tx, ty] = hold(g, sc, tx, ty); put(260); say(); }};
}

/* ═════════ 17.52: „Compară”, „Repară” și „Alta”, direct sub poză ═════════
   Compară: poza de profil apare peste poza deschisă, cu fața la aceeași mărime și în același loc. Măsurat în telefon, fără cost.
   Repară: doar fața, doar părul, mâinile sau hainele; restul pozei rămâne. Alta: aceeași scenă sau alta, cu motivul spus.
   Rezultatul e o variantă nouă a pozei: cea veche rămâne în mesaj, la ‹ ›. */
const vzPerson = (c, m) => !duoOn(c) ? c : m && m.who != null ? duoChar(c, m.who) : null;
const vzDressed = m => (!m.requestedExposure || m.requestedExposure === 'clothed') && exposureMode(String(m.scene || '')) === 'clothed';
const vzMsg = it => it.m || (chat && (chat.tid || 'main') === it.tid ? chat.msgs.find(x => x.id === it.mid) : null) || null;
function vzCan(c, it){
  const m = vzMsg(it), p = vzPerson(c, m), ai = !!(it.mid && S.imgProv !== 'none' && !(m && m.vid)), solo = !(m && (m.together || m.duoBoth || m.people));
  return {cmp:!!(p && p.photo && it.key !== p.photo && (p.stil || 'photo') === 'photo'), alta:ai, rep:ai && rwReady() && !!p && !!p.photo && (p.stil || 'photo') === 'photo' && solo && (!m || vzDressed(m))};
}
function vzBar(c, it){ const k = vzCan(c, it), b = (on, a, t) => on ? `<button type="button" class="btn" ${a}>${t}</button>` : '';
  return `<div class="vzbar">${b(k.cmp, 'data-cmp aria-pressed="false"', 'Compară')}${b(k.rep, 'data-rep', 'Repară')}${b(k.alta, 'data-alta', 'Alta')}${b(true, 'data-media-save', 'Salvează')}${b(it.kept, 'data-kept-del', 'Șterge')}</div>`; }

/* ── compararea ── */
const vzFaces = new Map();   // cheia pozei | personaj → {b, d}
async function vzFace(c, key, own){
  const id = key + '|' + (own ? '' : c.id + '|' + c.photo); if(vzFaces.has(id)) return vzFaces.get(id);
  const blob = /^(blob|data):/.test(key) ? null : await DB.get(key); if(!blob) return null;
  const fs = await faceDescs(blob); if(!fs.length){ vzFaces.set(id, null); return null; }
  let f = fs.slice().sort((a, z) => z.a - a.a)[0], d = null;
  if(!own){ const ref = await refDescs(c).catch(e => (jErr(e, 'vzFace'), [])); if(ref.length){ const L = fs.map(x => ({x, d:Math.min(...ref.map(r => Math.min(fdist(x.d, r), x.fa ? fdist(x.fa, r) : 9)))})).sort((a, z) => a.d - z.d); if(L[0].d < 8){ f = L[0].x; d = L[0].d; } } }   // la două persoane, fața cea mai apropiată de personaj
  const r = {b:{x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}, d, W:f.W, H:f.H}; vzFaces.set(id, r); if(vzFaces.size > 120) vzFaces.delete(vzFaces.keys().next().value); return r;
}
function vzCompare(c, it, preview, Z){
  const btn = preview.querySelector('[data-cmp]'), stage = preview.querySelector('.mediaCanvas'); if(!btn) return;
  const p = vzPerson(c, vzMsg(it)); let on = false, want = false, at = 0, lay = null, tag = null, facts = null, busyF = null;
  const say = () => { if(!tag){ tag = document.createElement('p'); tag.className = 'vztag'; tag.setAttribute('role', 'status'); preview.appendChild(tag); } tag.textContent = busyF ? 'Caut fața…' : on ? 'Poza de profil' : facts && facts.a.d != null ? `Poza asta · ${idPct(facts.a.d)}% asemănare` : 'Poza asta'; };
  const get = () => facts ? Promise.resolve(facts) : busyF || (busyF = (async () => { const a = await vzFace(p, it.key), b = await vzFace(p, p.photo, true), u = b && await imgUrl(p.photo); return a && b && u ? {a, b, u} : null; })().finally(() => { busyF = null; }));
  const hide = () => { want = false; on = false; if(lay) lay.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Compară'; if(facts) say(); };
  const show = async () => {
    want = true; if(!facts){ const w = get(); say(); btn.disabled = false; let e0 = null; facts = await w.catch(e => { jErr(e, 'vzCompare'); e0 = e; return null; });
      if(!preview.contains(btn)) return; if(!facts){ want = false; if(tag){ tag.remove(); tag = null; } toast(e0 ? 'Nu am putut compara acum. Mai încearcă o dată.' : 'Nu găsesc o față clară în amândouă pozele.', 3500); return; } }
    if(!want){ say(); return; }
    if(Z.rect(facts.a.b).h < stage.clientHeight * .24) Z.toBox(facts.a.b, .5);
    const r = Z.rect(facts.a.b), k = r.h / (facts.b.b.h * facts.b.H);
    if(!lay){ lay = document.createElement('div'); lay.className = 'vzlay'; lay.innerHTML = '<img alt="Poza de profil" draggable="false">'; lay.firstChild.src = facts.u; stage.appendChild(lay); }
    Object.assign(lay.firstChild.style, {width:facts.b.W * k + 'px', height:facts.b.H * k + 'px', left:r.x + r.w / 2 - (facts.b.b.x + facts.b.b.w / 2) * facts.b.W * k + 'px', top:r.y + r.h / 2 - (facts.b.b.y + facts.b.b.h / 2) * facts.b.H * k + 'px'});
    on = true; void lay.offsetWidth; lay.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Poza asta'; say();
  };
  // ții apăsat = cât ții; o atingere scurtă = rămâne până atingi din nou
  let was = false;
  btn.addEventListener('pointerdown', e => { if(e.button) return; try{ btn.setPointerCapture(e.pointerId); }catch(x){ jErr(x, 'vzCompare'); } was = on; at = performance.now(); if(!on) show(); });
  const up = e => { if(!at) return; const long = performance.now() - at > 350; at = 0; if(was || long || e.type === 'pointercancel') hide(); };
  btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('click', e => { if(e.detail === 0){ if(on) hide(); else show(); } });   // din tastatură
  stage.addEventListener('pointerdown', e => { if(on){ hide(); e.stopImmediatePropagation(); } }, true);   // atingerea care închide comparația nu ascunde și butoanele
}

/* ── repararea: o variantă nouă a pozei, fără să se refacă scena ── */
const VZ_FIX = {
  face:{t:'Repar fața', go:async (c, b, sg, shot) => { const r = await retouchBest(c, b, sg, S.wkChat || 'ancorat', shot, 'retus'); if(!r) return {no:'Fața nu se vede destul de bine ca s-o repar.'};
    const pc = d => d == null ? null : idPct(d); if(!r.used) return {no:`Reparația nu a ieșit mai aproape de profil${pc(r.before) != null ? ` (rămâne ${pc(r.before)}%)` : ''}, așa că am păstrat poza.`, paid:1};
    return {blob:r.blob, d:r.d, paid:1, ok:r.before != null && r.d != null ? `Asemănarea feței: ${pc(r.before)}% → ${pc(r.d)}%` : 'Fața e refăcută după profil.'}; }},
  hair:{t:'Repar părul', go:async (c, b, sg, shot) => { const y = await facePass(c, b, sg, S.wkChat || 'ancorat', shot, 'retus', null, 'hair'); if(!y) return {no:'Capul nu se vede destul de bine ca să repar părul.'};
    const d0 = (await localFace(b, c)).d, d1 = (await localFace(y, c)).d; if(d0 != null && (d1 == null || d1 > d0 + .05)) return {no:'Părul nou schimba și fața, așa că am păstrat poza.', paid:1}; return {blob:y, d:d1, paid:1, ok:'Părul e refăcut după profil.'}; }},
  hands:{t:'Repar mâinile', go:async (c, b, sg, shot) => { const r = await editPhoto(c, b, 'correct only the hands: natural adult hands with exactly five fingers each, natural size, joints and nails, resting or holding the same objects in the same place', sg, ['natural hands with five fingers each'], shot);
    const bad = r.check && ((r.check.hands != null && r.check.hands < 6) || (r.check.asked != null && r.check.asked < 7)); return {blob:r.blob, d:r.fd, check:r.check, paid:r.retried ? 2 : 1, ok:bad ? 'Am refăcut mâinile, dar verificarea încă vede o problemă. Uită-te la ele.' : 'Mâinile sunt refăcute.'}; }}
};
async function photoFix(c0, ch, m, area){
  if(busy){ toast('Așteaptă să termine ' + (live ? live.c.name : '') + '.'); return false; }
  const F = VZ_FIX[area], c = vzPerson(c0, m); if(!F || !c || !vzDressed(m)) return false;
  if(!rwFor()){ toast('Ai atins plafonul de azi pentru Runware.', 3500); return false; }
  const base = await DB.get(m.img); if(!base){ toast('Nu găsesc poza.'); return false; }
  const src = m.img, ac = busy = new AbortController(); live = {c:c0, ch, photo:true, stage:{t:F.t + '…', p:40, pv:0}}; setBusyUI(chat === ch); let done = false;
  try{
    const r = await jobRun(`${F.t.toLowerCase()} din poza lui ${c.name}`, () => F.go(c, base, ac.signal, String(m.scene || ''))); if(ac.signal.aborted) throw new DOMException('Oprit', 'AbortError');
    for(let i = 0; i < (r.paid || 0); i++) addUsage(c0.id, imgPrice(), 'img', null, 'poze');
    if(!r.blob) toast(r.no, 4500);
    else { const k = await saveImg(r.blob); if(ch.dead || !ch.msgs.includes(m)){ await delImg(k); return false; }
      m.imgAlts = m.imgAlts || [src]; m.imgAlts.push(k); m.ia = m.imgAlts.length - 1; m.img = k; m.edits = (m.edits || []).concat({t:F.t.replace('Repar', 'reparat'), kind:'fix', ts:Date.now()}).slice(-10); delete m.isRef;
      if(r.d != null){ if(m.check) m.check = {...m.check, d:r.d, face:Math.round(idPct(r.d) / 10)}; if(m.gen) m.gen = {...m.gen, fd:r.d}; if(r.d <= idMax(c)) delete m.faceWarn; else m.faceWarn = idPct(r.d);
        if(Array.isArray(m.lookWarn)){ m.lookWarn = m.lookWarn.filter(x => !/^fața/.test(x) && !(area === 'hair' && /păr/.test(x))); if(!m.lookWarn.length) delete m.lookWarn; } }
      await thumbsOut([m]); await saveChat(c0, ch); done = true; toast(r.ok, 4500); }
  }catch(e){ if(e.name === 'AbortError') toast('Oprit. Poza a rămas cum era.'); else { jErr(e, 'photoFix'); toast(isImagePolicyError(e) ? 'Runware a refuzat cererea după regulile lui de conținut.' : 'Nu am putut repara: ' + String(e.message || e).slice(0, 140), 5000); } }
  finally{ if(busy === ac){ busy = null; live = null; } if(chat === ch){ setBusyUI(false); renderMsgs(); } else if(!busy && chat) setBusyUI(false); }
  return done;
}

/* ── butoanele, legate de poza deschisă ── */
function vzTools(c, root, ctx){
  // conversația pozei trebuie să fie deschisă dedesubt: acolo se scrie varianta nouă
  const here = async it => {
    const ok = () => cur && cur.id === c.id && chat && (chat.tid || 'main') === it.tid && !$('#vChat').hidden;
    if(!ok()){ closeAlbum(); await jumpTo(c.id, it.tid, it.mid); if(!ok()) return null; const m = chat.msgs.find(x => x.id === it.mid); if(!m){ toast('Mesajul cu poza asta nu mai există.'); return null; } if((m.imgAlts || []).includes(it.key)) vzPick(m, it.key); openMessageMedia(cur, chat, m, 'photo'); return {m, moved:true}; }
    const m = chat.msgs.find(x => x.id === it.mid); if(!m){ toast('Mesajul cu poza asta nu mai există.'); return null; } return {m}; };
  const run = async (it, m, start) => {   // lucrează cu poza la vedere; poți închide, rezultatul ajunge oricum în conversație
    const r0 = albumEl, ch = chat, before = m.img; if(m.img !== it.key && (m.imgAlts || []).includes(it.key)) vzPick(m, it.key);
    const src = m.img, w = document.createElement('div'); w.className = 'vzwork'; w.innerHTML = '<span class="spin"></span><span role="status"></span><button type="button" class="btn sm">Oprește</button>'; r0?.appendChild(w); r0?.classList.add('lucru');
    const t = setInterval(() => { const s = live && live.photo && live.stage ? String(live.stage.t).replace(/^[^\p{L}]+/u, '') : 'Se pregătește'; const x = w.children[1]; if(x.textContent !== s) x.textContent = s; }, 250); w.lastChild.onclick = () => { if(busy) busy.abort(); w.lastChild.disabled = true; };
    try{ await start(); }catch(e){ jErr(e, 'vzTools'); toast('Nu am reușit: ' + String(e.message || e).slice(0, 140), 4500); } finally{ clearInterval(t); w.remove(); r0?.classList.remove('lucru'); }
    if(m.img && m.img !== src && ch.msgs.includes(m)){ if(albumEl === r0 && r0 && r0.vzAdded) r0.vzAdded(m, src); else if(!(chat === ch && !$('#vChat').hidden)) toast('Varianta nouă e în conversație.', 3500); }
  };
  const cost = v => v > 0 ? `cam $${v < .01 ? v.toFixed(3) : v.toFixed(2)}` : '';
  const menu = (title, note, rows) => { openSheet(`<h4>${esc(title)}</h4><div class="vzmenu">${rows.map((r, i) => `<button type="button" class="opt" data-vz="${i}"><span><b>${esc(r[0])}</b>${r[1] ? `<small>${esc(r[1])}</small>` : ''}</span></button>`).join('')}<p class="hint">${esc(note)}</p></div>`); $$('[data-vz]').forEach(b => b.onclick = () => { closeSheet(); rows[+b.dataset.vz][2](); }); };
  const free = () => { if(!busy) return true; toast('Așteaptă să termine ' + (live ? live.c.name : '') + '.'); return false; };
  const repair = async it => {
    if(!free()) return; const h = await here(it); if(!h) return; const m = h.m, p = vzPerson(c, m), one = cost(rwPer()), fix = a => () => run(it, m, () => photoFix(cur, chat, m, a));
    menu('Ce repar în poză?', `Restul pozei rămâne la fel, iar varianta de acum se păstrează. O reparație costă ${one}.`, [['Fața', 'O apropie de poza de profil', fix('face')], ['Părul', 'Culoarea, lungimea și forma din profil', fix('hair')], ['Mâinile', 'Degete și poziție firești', fix('hands')], ['Hainele', 'Scrii ce să poarte', () => clothes(it, m, p)], ['Altceva', 'Deschide „Modifică poza”', () => { const i = chat.msgs.indexOf(m); if(m.img !== it.key && (m.imgAlts || []).includes(it.key)) vzPick(m, it.key); closeAlbum(); editPhotoSheet(i); }]]);
  };
  const clothes = (it, m, p) => {
    const own = p && physRefOk(p) && p.physRef.outfit && !p.outfitLock;
    openSheet(`<h4>Ce haine să poarte?</h4><div class="pad"><textarea id="vzHaine" rows="3" maxlength="300" placeholder="ex. pulover gri și blugi"></textarea><p class="hint">Restul pozei rămâne cât se poate la fel. Dacă schimbarea nu se vede, poza se face din nou în aceeași scenă.</p><div class="btns"><button type="button" class="btn pri" id="vzHGo">Schimbă hainele</button>${own ? '<button type="button" class="btn" id="vzHOwn">Ca în profil</button>' : ''}</div></div>`);
    const go = t => { if(t.length < 3){ toast('Scrie ce să poarte.'); return; } if(CR_MINOR.test(t)){ toast('Personajele din Taifas sunt adulte.'); return; } if(exposureMode(t) !== 'clothed'){ toast('Aici se schimbă doar hainele.'); return; } closeSheet(); run(it, m, () => askPhoto(false, m, 'edit', {edit:{ro:'poartă ' + t, kind:'edit', body:null, persist:false}})); };
    $('#vzHGo').onclick = () => go($('#vzHaine').value.trim()); if(own) $('#vzHOwn').onclick = () => go('exact hainele acestea: ' + String(p.physRef.outfit).slice(0, 260)); };
  const other = async it => {
    if(!free()) return; const h = await here(it); if(!h) return; const m = h.m, a = cost(S.rwPhoto && S.rwPhoto.avg || rwPer() * 3), same = k => () => run(it, m, () => { if(k) pfbAdd(cur, k); fidRej(cur, m, k); return askPhoto(false, m, 'same', {miss:k}); });
    menu('Ce să fie altfel?', `Poza se face din nou, ${a}. Varianta de acum se păstrează.`, [...(m.scene ? [['Fața nu seamănă', '', same('face')], ['Corpul nu seamănă', '', same('body')], ['Părul nu e la fel', '', same('hair')], ['Pare de altă vârstă', '', same('age')], ['Scena sau ce am cerut', '', same('scene')], ['Doar altă variantă', 'Aceeași scenă', same('')]] : []), ['Altă scenă', 'Altă poză, din conversația de acum', () => run(it, m, () => askPhoto(false, m, 'new'))]]);
  };
  return {repair, other};
}
function vzPick(m, key){ const i = m.imgAlts.indexOf(key); if(i < 0) return; m.ia = i; m.img = key; saveChat().catch(e => jErr(e, 'vzPick')); renderMsgs(); }
