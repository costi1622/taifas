/* Taifas 17.48 — ce personaje au nevoie de o poză de profil mai bună.
   Fidelitatea pornește de la poza de profil: din ea se decupează fața, se citesc trăsăturile și se măsoară corpul. Aici se măsoară, doar în telefon
   și fără cost: fața găsită, mărimea ei în pixeli, claritatea, cât e întoarsă, câte persoane sunt, dacă se vede corpul.
   Rezultatul se ține minte pentru poza respectivă; o poză nouă se măsoară din nou. */
// pragurile: din poze adevărate cu tot corpul (fața 120–190 px, claritate 0,03–0,1); aceleași poze ușor mișcate coboară sub 0,003
const PF_FACE = 110, PF_FACE_BAD = 70, PF_SHARP = .01, PF_YAW = .45;
let pfMem = null;
async function pfSharp(blob, box){   // cât detaliu fin are fața
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, N = 160, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const s = Math.max(box.w * W, box.h * H), cx = (box.x + box.w / 2) * W, cy = (box.y + box.h / 2) * H, g = cv.getContext('2d', {willReadFrequently:true}); g.imageSmoothingQuality = 'high'; g.drawImage(im, cx - s / 2, cy - s / 2, s, s, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); let m = 0; for(let i = 0; i < N * N; i++){ L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; m += L[i]; } m /= N * N;
    let v = 0, e = 0, n = 0; for(let y = 1; y < N - 1; y++) for(let x = 1; x < N - 1; x++){ const i = y * N + x, l = 4 * L[i] - L[i - 1] - L[i + 1] - L[i - N] - L[i + N]; e += l * l; v += (L[i] - m) ** 2; n++; }
    return v ? e / v : 0;
  } finally { URL.revokeObjectURL(u); }
}
async function pfMeasure(c){
  const b = await DB.get(c.photo); if(!b) return {k:c.photo, none:true};
  const fs = (await faceDescs(b)).sort((a, z) => z.a - a.a), o = {k:c.photo, n:fs.filter(f => f.a > fs[0].a * .25).length, at:Date.now()}; if(!fs.length) return o;
  const f = fs[0], box = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}, dim = await imgDims(b);
  o.fw = Math.round(box.w * dim.W); o.fh = Math.round(box.h * 100) / 100; o.yaw = yawOfLm(f.lm); o.sh = Math.round(await pfSharp(b, box) * 1000) / 1000; return o;
}
/* → {lvl:3 rău | 2 slab | 1 doar corpul lipsește | 0 bun, why:[…]} */
function pfVerdict(c, o){
  if(!c.photo) return {lvl:3, why:['nu are poză de profil']};
  if(!o) return null; if(o.none) return {lvl:3, why:['poza de profil nu se mai găsește în telefon']};
  if(!o.n) return {lvl:3, why:['nu găsesc o față clară în poză']};
  const why = []; let lvl = 0; const add = (l, t) => { lvl = Math.max(lvl, l); why.push(t); };
  if(o.fw < PF_FACE_BAD) add(3, `fața e foarte mică (${o.fw} px)`); else if(o.fw < PF_FACE && !closeOf(c)) add(2, `fața e mică (${o.fw} px)`);   // cu portret de aproape făcut, mărimea nu mai contează
  if(o.fw >= PF_FACE_BAD && o.sh < PF_SHARP) add(o.sh < PF_SHARP / 2.5 ? 3 : 2, 'fața e neclară');
  if(o.n > 1) add(2, `sunt ${o.n} persoane în poză`);
  if(o.yaw != null && Math.abs(o.yaw) > PF_YAW) add(2, 'fața e întoarsă într-o parte');
  if(!c.photoFull && !['hips', 'full'].includes(bodySeenOf(c)) && (bodySeenOf(c) || o.fh > .2)) add(1, 'corpul nu se vede și nu are nici poză întreagă');
  return {lvl, why};
}
const pfWho = () => chars.filter(c => (c.stil || 'photo') === 'photo' && !duoOn(c) && !c.archived);
async function pfSheet(){
  openSheet('<h4>Pozele de profil</h4><div class="pad" id="pfList"><p class="hint">Se măsoară în telefon, fără cost.</p><div class="lothead"><b id="pfNow">Mă uit la poze…</b><progress id="pfBar" max="1" value="0"></progress></div></div>');
  const box = $('#pfList'), here = () => document.body.contains(box); pfMem = pfMem || (await DB.get('pfchk')) || {};
  const all = pfWho(), todo = all.filter(c => c.photo && pfMem[c.id]?.k !== c.photo); let i = 0, err = '';
  for(const c of todo){
    if(!here()) return; $('#pfNow').textContent = `${++i} din ${todo.length}: ${c.name}`; $('#pfBar').max = todo.length; $('#pfBar').value = i;
    if(tfPause) await sleep(3000); if(tfStalled){ err = 'Recunoașterea feței din telefon s-a oprit. Deschide lista din nou peste un minut; ce e măsurat rămâne.'; break; }
    try{ pfMem[c.id] = await pfMeasure(c); if(i % 8 === 0) await DB.set('pfchk', pfMem); }catch(e){ jErr(e, 'pfSheet'); }
  }
  for(const id of Object.keys(pfMem)) if(!charById(id)) delete pfMem[id];
  await DB.set('pfchk', pfMem).catch(e => jErr(e, 'pfSheet')); if(here()) pfDraw(box, all, err);
}
function pfDraw(box, all, err){
  const rows = all.map(c => ({c, v:pfVerdict(c, pfMem[c.id]?.k === c.photo ? pfMem[c.id] : null)})), bad = rows.filter(r => r.v && r.v.lvl).sort((a, b) => b.v.lvl - a.v.lvl || (b.c.lastAt || 0) - (a.c.lastAt || 0)), good = rows.filter(r => r.v && !r.v.lvl).length, unk = rows.filter(r => !r.v).length;
  const G = [[3, 'De schimbat întâi'], [2, 'Ar merge o poză mai bună'], [1, 'Fața e bună, lipsește corpul']];
  box.innerHTML = `${err ? `<p class="lotcap">${esc(err)}</p>` : ''}<p><b>${bad.length ? `${good} din ${all.length} au o poză bună` : 'Toate pozele de profil sunt bune'}</b></p>${bad.length ? '<p class="hint">Cea mai bună poză: o singură persoană, din față, lumină bună, fața mare și clară. Pentru corp, adaugă și o poză întreagă.</p>' : ''}
    <div class="lotlist pfl">${G.map(([l, t]) => { const L = bad.filter(r => r.v.lvl === l); return L.length ? `<div class="clabel">${t} (${L.length})</div>` + L.map(r => `<button class="lotrow" data-pf="${esc(r.c.id)}"><span class="lotav">${avatarHTML(r.c)}</span><span><b>${esc(r.c.name)}</b><small>${esc(r.v.why.join(', ').replace(/^./, m => m.toUpperCase()))}</small></span></button>`).join('') : ''; }).join('')}</div>
    ${unk ? `<p class="hint">${unk} nu s-au putut măsura.</p>` : ''}<button class="btn sm" id="pfAgain">Măsoară din nou</button>`;
  hydrate(box); box.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { closeSheet(); openEditor(b.dataset.pf); });
  $('#pfAgain').onclick = async () => { pfMem = {}; await DB.del('pfchk'); closeSheet(); setTimeout(pfSheet, 200); };
}
