// Taifas — Studio: avatarul viu, reperele din profil, starea și butonul lor, video (parte din aplicație; se încarcă după app-conversatie.js)
/* ───────── 🖼️ avatar viu ───────── */
/* 👫 8.1: poza ta + pozele împreună */
async function drawMe(){
  const box = $('#stMeImg'); if(!box) return;
  const u = S.userPhoto ? await imgUrl(S.userPhoto) : '';
  box.innerHTML = u ? `<img src="${u}" alt="">` : '🙂';
  $('#stMeDel').hidden = !S.userPhoto;
  $('#stMePick').textContent = S.userPhoto ? '📷 Schimbă poza' : '📷 Alege poza';
  $('#stMeInfo').innerHTML = S.userPhoto ? (S.userPhys ? 'Trăsături citite: <i>' + esc(S.userPhys) + '</i>' : meReading ? '<span class="spin"></span> Se citesc trăsăturile…' : `⚠️ N-am putut citi trăsăturile${meErr ? ' (' + esc(meErr) + ')' : ''}. <button class="btn sm" id="stMeRe" type="button">↻ Încearcă din nou</button>`) + '<br>În chat: ＋ → „👫 Fă o poză împreună”, sau cere-o în conversație.' : 'O poză clară, cu fața ta, din față. Rămâne doar în telefon și intră în backup.';
  const re = $('#stMeRe'); if(re) re.onclick = () => rereadMe();
  if(S.userPhoto && !S.userPhys && !meReading && !meErr && aiReady()) setTimeout(() => rereadMe(), 300);   // rămasă necitită de la o versiune veche: o citim acum
}
async function setMePhoto(file){
  if(!file) return;
  try{
    const b = await toJpeg(file, 1280, .9), old = S.userPhoto;
    S.userPhoto = await saveImg(b); S.userPhys = ''; saveSettings();
    if(old) delImg(old).catch(e => jErr(e,'setMePhoto'));
    drawMe();
    await rereadMe(b);
  }catch(e){ toast('Nu pot citi poza: ' + e.message, 3500); }
}
// 8.10.1: citirea trăsăturilor nu mai rămâne agățată: arată eroarea și se poate relua
let meReading = false;
async function rereadMe(b){
  if(meReading) return; meReading = true; meErr = ''; drawMe();
  try{
    b = b || await DB.get(S.userPhoto); if(!b) throw new Error('poza lipsește');
    if(!aiReady()) throw new Error('pune întâi cheia AI în Setări');
    S.userPhys = await readPhys(b, true); saveSettings();
    if(!S.userPhys) throw new Error('AI-ul n-a descris poza');
  }catch(e){ meErr = e.message || 'eroare'; }
  meReading = false; drawMe();
}
let meErr = '';
// trăsăturile permanente ale persoanei din poză (fără haine), pentru prompt; o singură dată per poză
async function readPhys(blob, strict){
  if(!aiReady()) return '';
  try{
    const out = await stream('You analyse reference photos for an image generator. Answer with JSON only.', [{role:'user', image:await blobToB64(await toJpeg(blob, 1024, .85)), text:
      'Find the main person\'s face (forehead to chin, ear to ear) as fractions 0-1 of the image width/height, top-left origin, and describe ONLY the permanent physical traits of that person, in English, comma-separated, max 55 words: apparent age, skin tone, face shape, eye color, eyebrows, nose, lips, hair (exact color, length, texture, style), facial hair, glasses if worn, body build. NO clothing, NO background, NO pose, NO expression. JSON: {"x":0.0,"y":0.0,"w":0.0,"h":0.0,"physique":"..."}'}], {max:350, aux:true});
    const j = parseJSON(out), n = k => Math.min(1, Math.max(0, +j[k] || 0));
    S.userBox = n('w') > .02 && n('h') > .02 ? {x:n('x'), y:n('y'), w:n('w'), h:n('h')} : null;
    return String(j.physique || '').trim().slice(0, 500);
  }catch(e){ if(strict) throw e; return ''; }
}
// o singură imagine de referință cu amândoi: stânga personajul, dreapta tu (merge și pe Worker-ele care nu acceptă 2 repere)
async function pairRef(a, b, ba, bb){
  // 8.3: 512×512 (cât primește Cloudflare); fiecare jumătate (256×512) e decupată în jurul feței: cap și umeri, mari
  const W = 512, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
  const draw = async (blob, x, bx) => {
    const u = URL.createObjectURL(blob);
    try{ const im = await loadImgEl(u), IW = im.naturalWidth, IH = im.naturalHeight;
      let sh = bx ? Math.min(IH, bx.h * IH * 3.2) : IH * .6, sw = sh / 2;
      if(sw > IW){ sw = IW; sh = sw * 2; }
      const cx = bx ? (bx.x + bx.w / 2) * IW : IW / 2, top = bx ? bx.y * IH - bx.h * IH * .5 : 0;
      const sx = Math.min(Math.max(0, cx - sw / 2), IW - sw), sy = Math.min(Math.max(0, top), Math.max(0, IH - sh));
      g.drawImage(im, sx, sy, sw, sh, x, 0, W / 2, H); }
    finally{ URL.revokeObjectURL(u); }
  };
  await draw(a, 0, ba); await draw(b, W / 2, bb);
  return await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
}
function togetherFraming(shot){
  const t = String(shot || '').toLowerCase();
  if(/mirror/.test(t)) return 'Mirror selfie of the two of them together, both bodies visible in the mirror, one of them holding the phone';
  if(/propped|timer|tripod/.test(t)) return 'Photo of the two of them together taken with the phone propped up on a timer, both fully visible, the place around clearly visible';
  if(/close[- ]?up/.test(t)) return 'Close selfie of the two of them, faces side by side, taken at arm\'s length';
  return 'Selfie of the two of them together taken at arm\'s length by one of them, both faces and upper bodies clearly visible, the place visible behind';
}
/* 🖼️ 8.5: poze de referință în plus (alte unghiuri ale aceleiași persoane), cel mult 2 */
async function drawRefs(c, box){
  const refs = c.refs || [];
  box.insertAdjacentHTML('beforeend', `<div class="refbox"><b>🧩 Poze de referință în plus</b><small>1–2 poze în plus, din alte unghiuri (profil, zâmbind, altă lumină). Ajută pozele din chat să păstreze fața. Doar cu Worker v6. Aici apar și pozele din chat pe care le faci tu repere („📌 Reper” pe o poză foarte reușită).</small>
    <div class="refgrid">${refs.map((k, i) => `<figure><img data-k="${esc(k)}" alt=""><button data-rfx="${i}" aria-label="Scoate">✕</button></figure>`).join('')}${refs.length < 2 ? '<button class="refadd" id="pfRefAdd">＋</button>' : ''}</div>
    <input type="file" id="pfRefFile" accept="image/*" hidden></div>`);
  hydrate(box);
  const add = $('#pfRefAdd'); if(add) add.onclick = () => $('#pfRefFile').click();
  $('#pfRefFile').onchange = async e => { const f = e.target.files[0]; if(!f) return;
    try{ const k = await saveImg(await toJpeg(f, 1280, .9)); c.refs = (c.refs || []).concat(k).slice(0, 2); await saveChars(); drawPics(c); toast('🧩 Poză de referință adăugată'); }catch(er){jErr(er,'drawRefs'); toast('Nu pot citi poza.'); } };
  box.querySelectorAll('[data-rfx]').forEach(b => b.onclick = async () => { const k = c.refs.splice(+b.dataset.rfx, 1)[0]; if(c.refBoxes) delete c.refBoxes[k]; await delImg(k).catch(e => jErr(e,'drawRefs')); await saveChars(); drawPics(c); });
  drawSheet(c, box);
}
function refreshIdentitySheet(c){
  if(!profIs(c) || $('#vProf').hidden || charById(c.id) !== c) return;
  const kit = $('#pfKit'), sheet = $('#pfSheet'), box = kit?.parentElement;
  if(box && sheet?.parentElement === box){ kit.remove(); sheet.remove(); drawSheet(c,box); }
}
function openReferenceImport(c){
  if(!referenceImportOn(c)) return;
  const key = kitKey(c), bv = bodyVer(c);
  const valid = () => charById(c.id) === c && kitKey(c) === key && bodyVer(c) === bv && referenceImportOn(c);
  const panel = openSheet(`<h4>Importă fotografii din Runware</h4><div class="pad refimport">
    <label for="referenceImportFiles">Fotografii descărcate din Runware</label>
    <input id="referenceImportFiles" type="file" accept="image/*" multiple aria-describedby="referenceImportHint">
    <small id="referenceImportHint">Verifică pozițiile propuse sau alege-le manual. Fotografiile sunt verificate local, fără generări noi.</small>
    <small data-import-status role="status" aria-live="polite"></small>
    <ul data-import-rows></ul>
    <div class="btns"><button type="button" class="btn" data-close>Închide</button><button type="button" class="btn pri" data-import-save disabled>Confirmă importul</button></div></div>`);
  const file = panel.querySelector('#referenceImportFiles'), status = panel.querySelector('[data-import-status]');
  const gallery = panel.querySelector('[data-import-rows]'), save = panel.querySelector('[data-import-save]');
  let rows = [], working = false;
  const update = (message = '') => {
    const slots = referenceImportSlots(c), plan = referenceImportPlan(rows,slots);
    const stale = !valid() || plan.unavailable.size;
    save.disabled = working || stale || !!plan.duplicates.size || !plan.selected.size;
    for(const select of gallery.querySelectorAll('select')){
      const duplicate = plan.duplicates.has(select.value);
      const unavailable = plan.unavailable.has(select.value);
      select.setAttribute('aria-invalid',String(duplicate || unavailable));
      select.disabled = working;
    }
    status.textContent = !valid() ? 'Reperele personajului s-au schimbat. Redeschide importul.' : plan.duplicates.size ? 'Alege o singură fotografie pentru fiecare poziție.'
      : plan.unavailable.size ? 'Unele poziții sunt deja completate. Actualizează alegerea.' : message || (rows.length ? `${plan.selected.size} fotografii alocate din ${rows.length}.` : '');
    return plan;
  };
  const render = () => {
    const slots = referenceImportSlots(c);
    gallery.innerHTML = rows.map((row,i) => `<li>${row.preview ? `<img src="${esc(row.preview)}" alt="" width="64" height="78">` : ''}<div>
      <div class="refimport-name">${esc(row.file.name)}</div>
      ${row.saved || row.error ? '' : `<select data-import-index="${i}" aria-label="Poziție pentru ${esc(row.file.name)}">
        <option value="">Lasă fotografia deoparte</option>
        ${row.slot && !slots.some(s=>s.id === row.slot) ? `<option value="${esc(row.slot)}" selected>Poziție deja completată</option>` : ''}
        ${slots.map(s=>`<option value="${esc(s.id)}"${s.id === row.slot ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
      </select>`}
      <small>${esc(row.error || row.result || row.source || '')}</small></div></li>`).join('');
    update();
  };
  gallery.onchange = e => {
    const select = e.target.closest('[data-import-index]');
    if(!select || working) return;
    const row = rows[Number(select.dataset.importIndex)];
    row.slot = select.value;
    row.result = '';
    render();
    gallery.querySelector(`[data-import-index="${select.dataset.importIndex}"]`)?.focus();
  };
  file.onchange = async () => {
    const files = [...file.files];
    if(!files.length || working) return;
    working = true; file.disabled = true; rows = []; render();
    const slots = referenceImportSlots(c);
    try{
      for(const [i,image] of files.entries()){
        if(!panel.isConnected || !valid()) break;
        status.textContent = `Analizez fotografia ${i + 1} din ${files.length}…`;
        try{ rows.push({file:image,...await inspectReferenceImport(image,slots)}); }
        catch(e){jErr(e,'openReferenceImport'); rows.push({file:image,error:'Imaginea nu poate fi citită.'}); }
      }
      suggestReferenceImport(rows,slots);
    }finally{ working = false; file.disabled = false; file.value = ''; if(panel.isConnected) render(); }
  };
  save.onclick = async () => {
    if(working || !valid()) return;
    const plan = update();
    if(save.disabled) return;
    if(sheetBusy || kitBusy.has(c.id) || DB.restoreTask){
      update('Fișa este ocupată. Poți confirma după ce se termină operațiunea curentă.'); return;
    }
    working = true; file.disabled = true; kitBusy.add(c.id); update('Verific fotografiile alocate…');
    let saved = 0, message = '';
    try{
      const labels = new Map(referenceImportSlots(c).map(slot=>[slot.id,slot.label]));
      const results = await saveReferenceImport(c,plan,valid,row=>{ status.textContent = 'Verific ' + row.file.name + '…'; });
      for(const [id,row] of plan.selected){
        const result = results.get(id);
        if(!result) continue;
        row.saved = result.status === 'salvat' || result.status === 'salvat ca rezervă';
        if(row.saved) saved++;
        row.result = (labels.get(id) ? labels.get(id) + ' · ' : '') + result.status + (result.score == null ? '' : ' · ' + result.score + '%');
      }
      message = `Salvate ${saved} din ${plan.selected.size} fotografii verificate.`;
    }catch(e){ message = String(e.message || e); }
    finally{
      working = false; file.disabled = false; kitBusy.delete(c.id);
      if(saved) refreshIdentitySheet(c);
      if(panel.isConnected){ render(); update(message); }
    }
  };
}
// 9.83 (2) + (8): fișa de identitate și ce ai respins la poze
function drawSheet(c, box){
  if(!c.photo || (c.stil || 'photo') !== 'photo') return;
  const v = sheetOf(c), bv = bsheetOf(c), P = pfbGet(c), rej = PFB_KEYS.filter(k => P[k] >= .5).map(k => `${PFB_RO[k]} ×${Math.round(P[k] * 10) / 10}`);
  const rescore = v.length && (v.some(faceSheetHasBetterVariant) || (c.sheet.rv !== PROFD_V && c.sheet.rv !== 'a' + PROFD_V));
  const gaps = referenceGaps(c), incomplete = gaps.face.length + gaps.body.length > 0, canRecover = referenceImportOn(c);
  const canRebuild = manualFaceSheetOn(c), wideG = wideMore(c), wideN = wideG.face.length + wideG.body.length;   // 17.29
  const bodyNeedsCheck = canRecover && !looksYoung(c) && bv.some(row=>!row.poseV && bodySheetExpectedPosture(row.pose));
  const K = kitState(c), kb = kitBusy.has(c.id);
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfKit"><b>🧬 Pachetul de identitate ${K.ok ? '<span class="kok">✅ complet</span>' : `<span class="kno">${kb ? '⏳ se completează' : '⚠️ ' + K.miss.length + ' de completat'}</span>`}</b><small>Tot ce folosește aplicația ca să-l reproducă la fel în orice poză (chat, grup, stories, avatare). Se reface singur când schimbi o poză.</small>
    <ul class="kitl">${K.items.map(x => `<li class="${x.ok ? 'ok' : x.warn ? 'warn' : 'no'}"><span>${x.ok ? '✅' : x.warn ? '⚠️' : '⏳'} ${esc(x.l)}</span><small>${esc(x.v || '')}</small></li>`).join('')}</ul>
    <small style="margin-top:8px">Verificare vârstă · declarație textuală: ${declaredAdultCharacter(c) ? 'acceptată' : 'neconfirmată'} · evaluare vizuală: ${looksYoung(c) ? 'semnal de risc' : c.ageLook && c.ageLook.k === c.photo && (c.ageLook.a != null || c.ageLook.ta != null) ? 'fără semnal de risc' : 'nedeterminată'}${c.ageLook && c.ageLook.k === c.photo && c.ageLook.a != null ? ' · estimare: ' + esc(c.ageLook.a) + ' ani' : ''}. Estimarea nu constituie dovadă a vârstei.${!looksYoung(c) ? ' <button class="btn sm" id="pfAgeRe" type="button">↻ Măsoară din nou</button>' : ''}</small>
    ${looksYoung(c) ? `<small style="margin-top:8px;color:#ffb020">🔒 Nu pare clar adult(ă) după poză${c.ageLook && c.ageLook.a != null ? ` (vârsta estimată: ${c.ageLook.a} de ani, din ${c.ageLook.n} ${c.ageLook.n === 1 ? 'poză' : 'poze'}${c.ageLook.ta != null ? '; după descrierea pozei: ~' + c.ageLook.ta : ''})` : ''}: fișa corpului, schimbările de corp și conținutul intim sunt oprite pentru acest personaj. Măsurarea se reface singură când are mai multe poze ale feței (după „Completează”). <button class="btn sm" id="pfAgeRe" type="button">↻ Măsoară din nou</button></small>` : ''}
    ${sheetDropOf(c).size && S.imgProv !== 'none' ? `<small style="margin-top:6px">✂️ Scoase din fișă, pentru că rămâneau sub prag: ${[...sheetDropOf(c)].map(a => SHEET_RO[a] || a).join(', ')}. <button class="btn sm" id="pfDropRe" type="button">↺ Mai încearcă</button></small>` : ''}</div>`);
  { const ar = box.querySelector('#pfAgeRe'); if(ar) ar.onclick = async () => { ar.disabled = true; ar.innerHTML = '<span class="spin"></span> Măsor…'; delete c.ageLook; try{ await identityOf(c); }catch(e){jErr(e,'drawSheet');} await ageLook(c).catch(e => jErr(e,'drawSheet')); const el = $('#pfKit'); if(el){ const sh = $('#pfSheet'); el.remove(); if(sh) sh.remove(); drawSheet(c, box); } toast(looksYoung(c) ? '🔒 Evaluarea vizuală semnalează un risc.' : 'Evaluare terminată. Consultă statutul din pachetul de identitate.', 3500); }; }   // 11.8
  { const dr = box.querySelector('#pfDropRe'); if(dr) dr.onclick = async () => { const a = [...sheetDropOf(c)]; delete c.sheetDrop; if(c.sheetWeakTry) for(const x of a) delete c.sheetWeakTry.a[x]; await saveChars(); dr.disabled = true; dr.innerHTML = '<span class="spin"></span>'; await sheetGen(c, false, null, {only:a,redo:true,coverage:true,retry:true}).catch(e => (jErr(e,'drawSheet'),false)); const el = $('#pfKit'); if(el){ const sh = $('#pfSheet'); el.remove(); if(sh) sh.remove(); drawSheet(c, box); } }; }   // 12.2
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfSheet"><b>🧩 Fișa de identitate</b><small>${wantFace(c).length} unghiuri ale aceleiași fețe, generate din portret și verificate pe dispozitiv. Scorul facial estimează asemănarea pe o scară de 100. Pragul este ${FACE_SHEET_MIN_SCORE} de puncte. Unghiurile care contrazic clar cererea rămân inactive. La fiecare poză se folosesc cele potrivite scenei: trei-sferturi, profil, zâmbet, selfie de sus, lumina caldă de seară, ziua afară; și în pozele cu mai multe persoane. ${S.idSheet === 'off' ? 'Oprită din Setări → Poze.' : v.length ? 'Atinge ✕ pentru a reface doar acel unghi. Reperul actual rămâne dacă alternativa nu trece verificarea. Refacerea verifică asemănarea și unghiul.' : 'Fișa se poate pregăti după salvarea personajului. Folosește opțiunile de mai jos pentru pozițiile lipsă.'}</small>
    ${v.length ? `<div class="shgrid">${v.map(x => `<figure><img data-k="${esc(x.k)}" data-sk="${esc(x.k)}" data-t="g" alt="">${manualFaceSheetOn(c) ? `<button type="button" class="shx" data-shx="${esc(x.ang)}" aria-label="Nu seamănă: refă unghiul">✕</button>` : ''}${x.weak && !x.wrongAngle && faceSheetScorePass(x.d) && sheetOn(c) ? `<button type="button" class="shok" data-sok="${esc(x.ang)}" aria-label="E bună: folosește-l">✓</button>` : ''}<figcaption>${esc(SHEET_RO[x.ang] || x.ang)}<br>${!faceSheetActive(x) ? '⚠️ ' : x.okU ? '✓ ' : ''}${(x.bv || 0) !== bodyVer(c) ? '🔄 ' : ''}${Number.isFinite(x.d) && x.d !== 9 ? '👤 ' + idPct(x.d) + '/100' : 'Nemăsurat'}${x.wrongAngle ? ' · Unghi diferit' : ''}</figcaption></figure>`).join('')}</div>` : ''}
    ${bv.length ? `<small style="margin-top:6px">🧍 Fișa de corp · poziția și măsurarea siluetei se verifică separat.</small><div class="shgrid">${bv.map(x => `<figure><img data-k="${esc(x.k)}" data-sk="${esc(x.k)}" data-t="g" alt="">${sheetOn(c) ? `<button type="button" class="shx" data-bsx="${esc(x.pose)}" aria-label="Nu seamănă: refă poziția">✕</button>` : ''}${x.weak && !x.wrongPose && sheetOn(c) ? `<button type="button" class="shok" data-bok="${esc(x.pose)}" aria-label="E bună: folosește-o">✓</button>` : ''}<figcaption>${esc(BSHEET_RO[x.pose] || x.pose)}<br>${x.weak ? '⚠️ ' : x.okU ? '✓ ' : ''}${(x.bv || 0) !== bodyVer(c) ? '🔄 ' : ''}${x.bd != null && !BSHEET_NOBODY.has(x.pose) ? 'Siluetă ' + bodyPct(x.bd) + '/100' : BSHEET_NOBODY.has(x.pose) ? 'Unghi fără scor de siluetă' : 'Siluetă nemăsurată'}${x.wrongPose ? ' · Poziție diferită' : ''}</figcaption></figure>`).join('')}</div>` : c.photoFull && S.idSheet !== 'off' ? '<small style="margin-top:6px">🧍 Fișa de corp folosește poza întreagă ca reper principal.</small>' : ''}
    ${v.some(x => !faceSheetActive(x)) || bv.some(x => x.weak) ? `<small style="margin-top:6px">⚠️ = reper de verificat. Când unghiul sau poziția diferă, cardul indică motivul. ✓ = folosește-l, ✕ = refă-l.</small>` : ''}
    ${(() => { const st = sheetStale(c).length + bsheetStale(c).length + (closeStale(c) ? 1 : 0); return st ? `<small style="margin-top:6px">🔄 ${st} ${st === 1 ? 'reper e făcut' : 'repere sunt făcute'} pentru corpul de dinainte: se refac la „Completează reperele”, iar până atunci rămân cele vechi.</small>` : ''; })()}
    ${v.length || bv.length ? '<div class="btns" style="margin-top:6px"><button class="btn sm" id="pfSheetSave" type="button">⬇ Salvează toate pozele din fișă</button></div>' : ''}
    ${sheetOn(c) && c.photoFull && !looksYoung(c) ? '<div class="btns"><button class="btn sm" id="pfBodyRev" type="button">🧍 Adaptează reperele la corpul de acum</button></div>' : ''}
    ${incomplete || bodyNeedsCheck || canRebuild ? `<div class="btns">
      ${canRebuild ? '<button type="button" class="btn sm" id="pfSheetRebuild">Refă toată fișa</button>' : ''}
      ${canRecover ? '<button type="button" class="btn sm" id="pfSheetRecover">Recuperează fără generare</button>' : ''}
      ${incomplete && canRecover ? '<button type="button" class="btn sm" id="pfSheetImport">Importă fotografii din Runware</button>' : ''}</div>` : ''}
    ${wideN && !incomplete && canRecover ? `<div class="btns"><button type="button" class="btn sm" id="pfWide">➕ Unghiuri suplimentare</button></div><small>Fișa esențială ajunge pentru pozele din chat. Cele ${wideN} în plus ajută mai ales la lumină de seară, la soare și la poziții rare.</small>` : ''}
    ${canRecover ? '<small id="pfSheetStatus" role="status" aria-live="polite"></small>' : ''}
    ${rej.length ? `<small style="margin-top:8px">🎲 Ai respins la poze: ${esc(rej.join(', '))}. Pozele noi pun accent pe asta (scade singur în 2 săptămâni). <button class="btn sm" id="pfPfbX" type="button">Uită</button></small>` : ''}</div>`);
  const el = box.lastElementChild; hydrate(el);
  // 9.93: pozele din fișă se văd mari (cu ⬇ Salvează) și se pot salva toate
  const sk = [...v, ...bv].map(x => x.k);
  el.querySelectorAll('.shgrid img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => viewImg(im.dataset.k || im.getAttribute('data-k') || im.dataset.sk, sk); });
  // 14.0 (4): ✓ „E bună”: unghiul / poziția ⚠️ se folosește, iar măsurătoarea nu-l mai pune înapoi pe ⚠️
  el.querySelectorAll('[data-sok],[data-bok]').forEach(bt => bt.onclick = async e => {
    e.stopPropagation(); const fa = bt.dataset.sok, po = bt.dataset.bok;
    const x = fa ? (c.sheet && c.sheet.v || []).find(y => y.ang === fa) : (c.bsheet && c.bsheet.v || []).find(y => y.pose === po);
    if(!x || x.wrongAngle || x.wrongPose || (fa && !faceSheetScorePass(x.d))) return; delete x.weak; x.okU = Date.now(); if(fa) delete c.refSet; await saveChars();
    toast(fa ? `✓ „${SHEET_RO[fa] || fa}” se folosește la poze.` : `✓ Poziția „${BSHEET_RO[po] || po}” se folosește la poze.`, 2500);
    el.remove(); const kk = $('#pfKit'); if(kk) kk.remove(); drawSheet(c, box); });
  // 9.99 (5): ✕ pe un unghi: se reface doar el
  el.querySelectorAll('[data-shx]').forEach(bt => bt.onclick = async e => {
    e.stopPropagation(); if(sheetBusy){ toast('Fișa se face deja, așteaptă puțin.'); return; }
    if(!sheetOn(c) && !rwFor('ancorat')){ toast('Verifică accesul sau plafonul Runware din Setări → Poze.'); return; }
    const ang = bt.dataset.shx; bt.disabled = true; bt.innerHTML = '<span class="spin"></span>'; redoInfo = null;
    toast(`🧩 Verific „${SHEET_RO[ang] || ang}”. Această apăsare poate porni o variantă nouă.`,3000);
    const ok = await sheetReject(c, ang).catch(e => (jErr(e,'drawSheet'),false)), ri = redoInfo, x2 = sheetOf(c).find(y => y.ang === ang);
    const name = SHEET_RO[ang] || ang;
    const oldScore = Number.isFinite(ri?.old) ? ' (' + idPct(ri.old) + '/100)' : '';
    const bestScore = Number.isFinite(ri?.best) ? idPct(ri.best) : null;
    const reason = !ri ? 'Verifică dacă portretul principal este accesibil și măsurabil.'
      : !ri.n ? ri.reason || 'Generatorul nu a întors imagini.'
      : ri.rejection ? (ri.rejection === 'unghi diferit' ? 'Imaginea arată un alt unghi.' : 'Imaginea conține mai multe fețe.')
      : bestScore == null ? 'Aplicația nu a putut măsura fața din imagini.'
      : bestScore < FACE_SHEET_MIN_SCORE ? `Cel mai bun candidat a obținut ${bestScore}/100. Pragul este ${FACE_SHEET_MIN_SCORE}/100.`
      : `Cel mai bun candidat a obținut ${bestScore}/100. Reperul existent are un scor de asemănare mai bun.`;
    toast(ok ? `🧩 „${name}” e refăcut cu ${idPct(x2.d)}/100.` : `„${name}”${oldScore} rămâne în fișă. ${reason}`, 8500);
    el.remove(); const kk = $('#pfKit'); if(kk) kk.remove(); drawSheet(c, box); });
  // 11.2: ✕ pe o poziție de corp: se reface doar ea; cea veche rămâne dacă nu iese una nouă
  el.querySelectorAll('[data-bsx]').forEach(bt => bt.onclick = async e => {
    e.stopPropagation(); if(sheetBusy){ toast('Fișa se face deja, așteaptă puțin.'); return; }
    const pose = bt.dataset.bsx; bt.disabled = true; bt.innerHTML = '<span class="spin"></span>'; redoInfo = null;
    toast(`🧍 Verific „${BSHEET_RO[pose] || pose}”. Această apăsare poate porni o variantă nouă.`,3000);
    const ok = await bsheetReject(c, pose), ri = redoInfo;
    toast(ok ? `🧍 Poziția „${BSHEET_RO[pose] || pose}” e refăcută` : `Poziția „${BSHEET_RO[pose] || pose}” rămâne în fișă. ${ri?.reason || 'Candidatul nu a trecut verificarea.'}`,5000);
    el.remove(); const kk = $('#pfKit'); if(kk) kk.remove(); drawSheet(c, box); });
  // 11.2 (4): reperele după corpul de acum
  const ab = el.querySelector('#pfBodyRev'); if(ab) ab.onclick = () => {
    const n = Math.ceil((wantFace(c).length + wantBody(c).length) * 1.2) + 2, per = imgPrice ? imgPrice() : 0;
    confirmSheet(`Refac reperele (fișa feței, portretul de aproape, fișa de corp) după corpul de acum al lui ${c.name}? ~${n} poze${per ? ', cam ' + usd(n * per) : ''}. Cele vechi rămân până iese fiecare nouă. Dacă poza întreagă nu arată încă noul corp, fă întâi „Alt corp”.`, 'Refă reperele', async () => {
      bodyRevBump(c, crBodyEn({body:bodyOf(c)}), ''); await saveChars(); toast('🧍 Reperele se refac după corpul de acum, în fundal.', 3500);
      kitBuild(c, {gen:true, toast:true}).catch(e => jErr(e,'drawSheet')); el.remove(); const kk = $('#pfKit'); if(kk) kk.remove(); drawSheet(c, box); }); };
  const sa = el.querySelector('#pfSheetSave'); if(sa) sa.onclick = async () => { for(const k of sk){ await saveImage(k); await sleep(400); } };
  const rebuildButton = el.querySelector('#pfSheetRebuild'), recovery = el.querySelector('#pfSheetRecover'), importButton = el.querySelector('#pfSheetImport');
  if(importButton) importButton.onclick = () => openReferenceImport(c);
  const complete = async (recoverOnly,rebuild = false) => {
    const state = el.querySelector('#pfSheetStatus');
    const progress = text=>{ state.textContent = text; studioRun.set(c.id, text); drawStudio(); };   // 17.25: și în cardul Studio
    if(sheetBusy || kitBusy.has(c.id) || studioRun.has(c.id)){ state.textContent = 'O fișă se pregătește deja. Poți continua după ce se termină.'; toast(state.textContent, 3500); return; }
    const buttons = [rebuildButton,recovery,importButton].filter(Boolean);
    for(const button of buttons) button.disabled = true;
    const bar = document.createElement('progress');
    bar.max = 100; bar.value = 0;
    bar.setAttribute('aria-label','Progresul verificării fișei');
    state.before(bar);
    progress(recoverOnly ? 'Caut fotografiile salvate și cererile Runware existente…' : 'Pregătesc cererile pentru fișă…');
    const faceReport = {}, bodyReport = {}, failures = [], key = kitKey(c), bv = bodyVer(c), before = c.sheet, beforeBody = c.bsheet, missingBefore = referenceGaps(c);
    const valid = () => charById(c.id) === c && kitKey(c) === key && bodyVer(c) === bv;
    const signal = new AbortController().signal;
    try{
      const onProgress = (checked,total,label) => {
        bar.value = total ? Math.floor(100 * checked / total) : 0;
        progress(`${label} · ${checked}/${total} verificate · ${bar.value}%`);
      };
      if(!await kitBuildSheets(c,{force:!recoverOnly,fresh:!recoverOnly,rebuild,recoverOnly,onlyTargets:recoverOnly || rebuild ? null : gaps,faceReport,bodyReport,failures,signal,onProgress},()=>{},valid)) failures.push('Completarea s-a întrerupt. Reperele salvate sunt în profil.');
      if(valid() && aiReady() && c.sheet !== before && sheetOf(c).length){ progress('Recitesc trăsăturile după reperele noi…'); await passportMulti(c); }   // 17.25.1
    }catch(e){ failures.push(String(e.message || e)); }
    finally{ bar.remove(); for(const button of buttons) button.disabled = false; studioRun.delete(c.id); }
    const remaining = valid() ? referenceGaps(c) : missingBefore;
    const savedFaces = rebuild ? Object.values(faceReport).filter(x=>x.status === 'salvat').length : missingBefore.face.filter(angle=>!remaining.face.includes(angle)).length;
    const savedBodies = rebuild ? Object.values(bodyReport).filter(x=>x.status === 'salvat').length : missingBefore.body.filter(pose=>!remaining.body.includes(pose)).length;
    const reserves = Object.values(bodyReport).filter(x=>x.status === 'salvat ca rezervă').length;
    const results = [...Object.values(faceReport),...Object.values(bodyReport)];
    const missing = results.filter(x=>x.status === 'fără cerere recuperabilă').length;
    const rejected = results.filter(x=>x.received && x.status !== 'salvat' && x.status !== 'salvat ca rezervă').length;
    const message = !results.length && failures.length ? failures[0] :
      `${rebuild ? 'Salvate la refacere' : 'Activate acum'}: ${savedFaces} repere de față · ${savedBodies} repere de corp.${reserves ? ` Rezerve de corp: ${reserves}.` : ''}` +
      (rejected ? ` Imagini verificate fără reper nou: ${rejected}.` : '') +
      (missing ? ` Pentru ${missing} poziții nu există fotografii sau cereri înregistrate. Pozele disponibile în Runware pot fi importate în lot.` : '');
    if(!recoverOnly && (remaining.face.length || remaining.body.length)) { if(failures.length) whySet(c, failures[0]); else kitWhy.delete(c.id); }   // motivul fiecărui unghi e în listă
    toast(message,6500); drawStudio();
    if(!recoverOnly && !rebuild && valid() && !remaining.face.length && !remaining.body.length) fidGo(c).catch(e => jErr(e,'complete'));   // 17.25: restul (trăsăturile pe toate pozele, descrierea) fără altă apăsare
    if(!el.isConnected) return;
    if(savedFaces || savedBodies || reserves || c.sheet !== before || c.bsheet !== beforeBody){
      el.remove(); const kk = box.querySelector('#pfKit'); if(kk) kk.remove(); drawSheet(c,box);
    }
    const panel = box.querySelector('#pfSheet'); if(!panel) return;
    const rowStatus = panel.querySelector('#pfSheetStatus'); if(!rowStatus) return;
    rowStatus.textContent = message;
    panel.querySelector('[data-sheet-result]')?.remove();
    const details = document.createElement('details'); details.open = true; details.dataset.sheetResult = '';
    const summary = document.createElement('summary'); summary.textContent = 'Rezultat pe unghi și poziție'; details.append(summary);
    const list = document.createElement('ul');
    for(const [report,labels] of [[faceReport,SHEET_RO],[bodyReport,BSHEET_RO]]) for(const [slot,result] of Object.entries(report)){
      const li = document.createElement('li');
      li.textContent = (labels[slot] || slot) + ' · ' + (result.received ? 'imagine disponibilă · ' : '') + result.status + (result.score == null ? '' :
        ' · ' + result.score + '/100' + (labels === SHEET_RO && result.status === 'sub prag' ? ' (minim ' + FACE_SHEET_MIN_SCORE + '/100)' : '')) + (result.source ? ' · ' + result.source : '');
      list.append(li);
    }
    for(const note of failures){ const li = document.createElement('li'); li.textContent = note; list.append(li); }
    details.append(list); rowStatus.after(details);
  };
  if(incomplete && manualFaceSheetOn(c)) studioSheet.set(c.id, () => confirmSheet('Completez unghiurile și pozițiile lipsă. Reiau cererile în așteptare și pot porni maximum ' + (gaps.face.length + gaps.body.length) + ' imagini noi.','Completează',()=>complete(false)));
  else studioSheet.delete(c.id);
  if(rebuildButton) rebuildButton.onclick = () => {
    const count = wantFace(c).length + wantBody(c).length;
    confirmSheet('Refac fișa folosind portretul și poza de corp existente. Pot porni maximum ' + count + ' imagini noi, în limita plafonului. Fiecare reper existent rămâne până când o fotografie îl poate înlocui.','Refă toată fișa',()=>complete(false,true));
  };
  if(recovery) recovery.onclick = () => complete(true);
  const wideB = el.querySelector('#pfWide'); if(wideB) wideB.onclick = () => { const per = imgPrice ? imgPrice() : 0;   // 17.29
    confirmSheet(`Adaug ${wideN} repere în fișa lui ${c.name}: ${[wideG.face.length ? plural(wideG.face.length, 'unghi al feței', 'unghiuri ale feței') : '', wideG.body.length ? plural(wideG.body.length, 'poziție de corp', 'poziții de corp') : ''].filter(Boolean).join(' și ')}. Cam ${Math.ceil(wideN * 1.2)} poze${per ? ', în jur de ' + usd(Math.ceil(wideN * 1.2) * per) : ''}.`, 'Adaugă', async () => { c.sheetWide = c.photo; await saveChars(); drawStudio(); fidGo(c).catch(e => jErr(e,'drawSheet')); }); };
  if(rescore && !sheetBusy && !kb){
    const status = el.querySelector('#pfSheetStatus'), text = 'Recalculez scorurile din pozele salvate…';
    if(status) status.textContent = text;
    sheetRemeasure(c).then(changed=>{
      if(changed && el.isConnected && !rebuildButton?.disabled && !recovery?.disabled) refreshIdentitySheet(c);
    }).catch(e => jErr(e,'drawSheet')).finally(()=>{ if(status?.textContent === text) status.textContent = ''; });
  }
  const x = el.querySelector('#pfPfbX'); if(x) x.onclick = async () => { delete c.pfb; await saveChars(); el.remove(); const kk = $('#pfKit'); if(kk) kk.remove(); drawSheet(c, box); };
  fidHead(c);   // 10.2
}
/* 🏠 7.0: casa personajului: camerele descrise o dată și refolosite în poze */
function drawHome(c, box){
  const rooms = Object.entries(c.home || {});
  box.insertAdjacentHTML('beforeend', `<div class="homebox"><b>🏠 Casa · ${esc(c.name)}</b><small>${rooms.length ? 'Camerele apar la fel în fiecare poză.' : 'Camerele se descriu singure la prima poză din fiecare; le poți scrie și tu.'}</small>
    ${rooms.length ? `<ul>${rooms.map(([k, v]) => `<li><b>${esc(ROOM_RO[k] || k)}</b> ${esc(v)}</li>`).join('')}</ul>` : ''}
    <button class="btn sm" id="pfHomeEd">✏️ ${rooms.length ? 'Editează' : 'Descrie camerele'}</button></div>`);
  $('#pfHomeEd').onclick = () => {
    const txt = rooms.map(([k, v]) => (ROOM_RO[k] || k) + ': ' + v).join('\n');
    openSheet(`<h4>🏠 Casa · ${esc(c.name)}</h4><div class="pad"><p>Câte o cameră pe rând: <b>Cameră: descriere</b>. Descrierea merge direct la generator, deci e mai bine în engleză (culori, mobilă, fereastră, podea).</p><textarea id="homeTx" rows="9" placeholder="Dormitor: small bedroom, turquoise curtains, grey bedspread, white wardrobe, warm bedside lamp&#10;Bucătărie: …">${esc(txt)}</textarea>
      <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="homeSave">Salvează</button></div></div>`);
    $('#homeSave').onclick = async () => {
      const h = {};
      for(const ln of $('#homeTx').value.split('\n')){ const mm = ln.match(/^\s*([^:]{2,30}):\s*(.{3,320})$/); if(mm){ const k = mm[1].trim().toLowerCase(); h[ROOM_KEY[k] || k] = mm[2].trim(); } }
      c.home = h; await saveChars(); closeSheet(); drawPics(c); toast('🏠 Salvat');
    };
  };
}
/* 📷 6.5: personajul îți trimite poze în conversație (și cu poză de profil urcată) */
// 8.9.2: ce scrii tu despre cum arată (corp, înălțime, piele, păr) are prioritate la fiecare poză
function drawBodyNote(c, box){
  const fbx = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null, auto = fbx && fbx.phys ? fbx.phys : '';
  const mk = fbx && fbx.mode !== 'full' && !(marksPosOf(c) || []).length ? [...(fbx.glasses ? ['👓 ' + fbx.glasses] : []), ...(fbx.marks || [])] : [];   // în modul detaliat sunt deja în text
  box.insertAdjacentHTML('beforeend', `<div class="refbox bodyn"><b>🧍 Cum arată, pentru poze</b>
    <small class="fidclamp">${auto ? 'Citit automat din portret (atinge ca să vezi tot): <i>' + esc(auto) + '</i>' : 'Se citește automat din poza de profil la prima poză.'}</small>
    ${mk.length ? `<small style="margin-top:6px">Semne care rămân mereu la locul lor: <i>${mk.map(esc).join(' · ')}</i></small>` : ''}
    <small style="margin-top:6px">${c.physAuto && c.physUser ? '🧍 Completat din creator (corpul exact ca la creare). ' : ''}Dacă ceva nu iese cum trebuie (siluetă, înălțime, piele, păr, semne), scrie aici în română. Are prioritate față de ce citește aplicația.</small>
    <textarea id="pfBody2" rows="4" maxlength="700" placeholder="ex. 1,58 m, siluetă plinuță cu șolduri late, piele bronzată, păr negru drept până la mijlocul spatelui, aluniță pe obrazul stâng">${esc(c.physUser || '')}</textarea>
    <div class="btns"><button class="btn sm pri" id="pfBodySave">Salvează</button>${c.appPrompt || c.appZones || c.appEn ? '<button class="btn sm" id="pfBodyCr">🧍 Din creator</button>' : ''}</div></div>`);
  // 9.32: reface textul din ce ai ales la creare (dacă l-ai scris tu între timp, îl înlocuiește doar la cererea ta)
  if($('#pfBodyCr')) $('#pfBodyCr').onclick = async () => {
    const b = $('#pfBodyCr'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    c.physAuto = true; delete c.physRoV;
    if(crApplyPhys(c)){ if(crRoThin(c.physUser)) await Promise.race([crPhysRo(c), sleep(15000)]); await saveChars(); $('#pfBody2').value = c.physUser || ''; toast('✓ Completat din creator'); }
    else toast('N-am găsit descrierea din creator.', 3000);
    b.disabled = false; b.textContent = '🧍 Din creator';
  };
  $('#pfBodySave').onclick = async () => {
    const t = $('#pfBody2').value.trim(), b = $('#pfBodySave'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try{
      c.physUser = t; c.physEn = ''; c.physAuto = false;   // 9.30: scris de tine: nu mai e suprascris din creator
      if(t) c.physEn = aiReady() ? faraLiniute((await stream('You translate physical descriptions for an image generator. Answer with the English translation only.', [{role:'user', text:'Translate to concise, neutral English (comma-separated traits, keep every detail, no additions):\n' + t}], {max:250, aux:true, cid:c.id})).trim()).slice(0, 500) : t;
      await saveChars(); toast('✓ Salvat: se folosește la următoarele poze');
    }catch(e){ toast('N-am putut salva: ' + e.message, 3500); }
    b.disabled = false; b.textContent = 'Salvează';
  };
  const re = $('#pfBodyRe'); if(re) re.onclick = async () => { re.disabled = true; re.innerHTML = '<span class="spin"></span> Citesc…'; try{ await identityOf(c, true); }catch(e){jErr(e,'drawBodyNote');} drawPics(c); };
}
/* 14.4: la duo, profilul arată identitatea uneia odată (comutatorul de deasupra); actualizările din fundal o recunosc */
let profAlt = new Set(), duoPfK = 0;
const profIs = c => !!c && (profId === c.id || profAlt.has(c.id));
function drawPicsFor(c){
  const old = $('#pfDuoId');
  if(!duoOn(c)){ profAlt = new Set(); if(old) old.remove(); drawPics(c); return; }
  const k = duoPfK, pc = duoChar(c, k) || duoChar(c, 0); profAlt = new Set([pc.id]);
  const box = $('#pfPics'); if(!box) return;
  let sw = old; if(!sw){ sw = document.createElement('div'); sw.id = 'pfDuoId'; sw.className = 'duoidsw'; box.parentNode.insertBefore(sw, box); }
  sw.innerHTML = `<span>🧬 Identitatea pentru pozele din chat</span><div>${[0, 1].map(i => `<button type="button" data-dik="${i}" class="${i === k ? 'on' : ''}" style="--dc:${DUO_COL[i]}">${duoAv1(c, i)}${esc(duoNm(c, i).split(' ')[0])}</button>`).join('')}</div><small>Fiecare are fața, corpul, reperele și fișa ei. Pozele cu amândouă le folosesc pe ale amândurora.</small>`;
  hydrate(sw); sw.onclick = e => { const b = e.target.closest('[data-dik]'); if(!b) return; duoPfK = +b.dataset.dik; drawPicsFor(c); };
  drawPics(pc);
}
function drawPics(c){
  drawStudio();
  drawProfileReferenceStatus(c);
  const box = $('#pfPics'); if(!box) return;
  const why = S.imgProv === 'none' ? 'Pozele sunt oprite în Setări → Poze; pornește-le acolo.' : !c.photo ? 'Are nevoie de o poză de profil (după ea se păstrează fața).' : '';   // 11.5: fără comutator, pornite la toate
  box.innerHTML = `<p class="hint" style="margin-top:0">${why ? why + ' ' : ''}${esc(c.name)} îți poate trimite poze în chat: când vrea, când i-o ceri, plus cele spontane (Setări → Poze) și cele din statusuri. Fața vine din poza de profil.</p>`;
  drawPeople(c, box);   // 9.43
  drawFidCard(c, box);   // 10.2: tot ce ține de fidelitate, într-un singur card
  drawHome(c, box);
}
/* ═════════ 🎯 10.2 fidelitatea, într-un singur loc ═════════
   (1) Profil → Poze: un singur card „🎯 Fidelitatea”: sus cifrele și ce mai e de făcut, cu un singur buton; dedesubt trei părți
       care se deschid la atingere: 📷 Reperele (fața, poze în plus, pachetul și fișa), ✍️ Descrierea (ce a citit aplicația, ce ai
       scris tu, verificarea cu pozele, trăsăturile și semnele, culorile măsurate), 📊 Rezultatele (statistica și setul-etalon).
       Dispar dublurile: pașaportul se arată o singură dată, semnele o singură dată, „Recitește poza” și „Caută din nou” sunt un buton.
   (2) Set-etalon: hainele vin din poza ei (citite o dată), nu mai sunt impuse (tricou, blugi); nicio scenă „făcută de altcineva”
       (apărea a doua persoană); fiecare scenă cere explicit să fie singură în cadru. */
let fidOpen = {};
function drawFidCard(c, box){
  const photo = (c.stil || 'photo') === 'photo';
  const sec = (k, t, id) => `<div class="fids${fidOpen[k] ? ' open' : ''}" data-fs="${k}"><button type="button" class="fidt"><span>${t}</span><em id="pfFs_${k}"></em><i>⌄</i></button><div class="fidb" id="${id}"></div></div>`;
  box.insertAdjacentHTML('beforeend', `<div class="fidc" id="pfFid"><div class="fidh" id="pfFidH"></div>
    ${sec('ref', '📷 Reperele', 'pfFidRef')}${sec('desc', '✍️ Descrierea', 'pfFidDesc')}${c.photo && photo ? sec('rez', '📊 Rezultatele', 'pfFidRez') : ''}</div>`);
  const R = $('#pfFidRef'), D = $('#pfFidDesc'), Z = $('#pfFidRez');
  if(c.photo && S.imgProv === 'worker'){ drawFaceRef(c, R); drawCloseRef(c, R); drawDetail(c, R); drawCons(c, R); }   // 10.5
  drawVisualIdentity(c, R);
  drawRefs(c, R);          // + pachetul de identitate și fișa (drawSheet)
  drawBodyNote(c, D);
  if(c.photo && photo){ drawAudit(c, D); drawStats(c, Z); drawIdTest(c, Z); }   // 13.7: 🧪 testul de identitate   // 12.2: setul-etalon e scos   // 11.3 (E1): setul verifică fișa, deci stă lângă ea
  $$('#pfFidDesc .fidclamp').forEach(e => e.onclick = () => e.classList.toggle('all'));
  $$('#pfFid .fidt').forEach(b => b.onclick = () => { const s = b.parentNode; s.classList.toggle('open'); fidOpen[s.dataset.fs] = s.classList.contains('open'); });
  fidHead(c);
}
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
function fidHead(c){
  const h = $('#pfFidH'); if(!h || !profIs(c)) return;
  const photo = (c.stil || 'photo') === 'photo', K = c.photo && photo ? kitState(c) : null, kb = kitBusy.has(c.id);
  const a = auditOf(c), fresh = auditFresh(c), open = auditOpen(c), s = statsOf(c), et = etalonOf(c), last = et[et.length - 1], must = mustOf(c), sc = idScore(c), rl = realScore(c);   // 11.6 (F6); 17.31
  const chip = (t, v, w) => v == null ? '' : `<span class="fidchip${w ? ' w' : ''}">${t} <b>${v}${typeof v === 'number' ? '%' : ''}</b></span>`;
  h.innerHTML = `<b>🎯 Fidelitatea · ${esc(c.name)}</b>${rl && rl.n != null ? `<div class="idbig" id="pfReal"><b>${rl.n}</b><span>/100 · nota din pozele reale<small>ultimele ${plural(rl.all, 'poză', 'poze')}: ${rl.parts.map(p => esc(p.l) + ' ' + p.v + '%').join(' · ')}</small></span></div>` : rl ? `<p class="hint" id="pfReal">Nota din pozele reale apare după încă ${plural(rl.left, 'poză', 'poze')}.</p>` : ''}
    ${sc ? `<div class="idbig sub"><b>${sc.n}</b><span>/100 · nota reperelor<small>${sc.low.length ? 'Cele mai mari scăderi: ' + sc.low.map(p => esc(p.l) + ' −' + p.lost.toFixed(1) + ' p').join(', ') : 'totul e în regulă'}</small></span></div>` : ''}
    ${sc ? '<details class="hint"><summary>Din ce se calculează nota</summary><p>Nota reperelor spune cât de bine e pregătit personajul; nota din pozele reale spune cum ies pozele. Un unghi fără procent poate conta ca reper dacă este acceptat. Un profil complet poate avea sub 100.</p><ul>' + sc.parts.map(p => '<li>' + esc(p.l) + ' · ' + Math.round(p.v * 100) + '% · −' + p.lost.toFixed(1) + ' p</li>').join('') + '</ul></details>' : ''}
    <div class="fidchips">${chip('👤 fața', s.face, s.face != null && s.face < 70)}${chip('🧍 corpul', s.body, s.body != null && s.body < 70)}${chip('🎨 culori', s.look, s.look != null && s.look < 70)}${s.n ? `<span class="fidchip dim">din ${plural(s.n, 'poză', 'poze')}</span>` : '<span class="fidchip dim">cifrele apar de la prima poză</span>'}</div>
    ${c.photo && photo ? '<div class="btns"><button class="btn sm" id="pfLook">🎛️ Reglează aspectul</button></div>' : ''}`;
  const st = (k, t) => { const e = $('#pfFs_' + k); if(e) e.textContent = t; };
  st('ref', !c.photo ? 'fără poză de profil' : !K ? '' : K.ok ? '✅ complete' : kb ? '⏳ se completează' : '⚠️ ' + K.miss.length + ' lipsă');
  st('desc', !c.photo || !photo ? '' : !a ? 'neverificată' : !fresh ? '⚠️ de reverificat' : open.length ? '⚠️ ' + plural(open.length, 'contradicție', 'contradicții') : '✅ verificată' + (must.length ? ' · ' + must.length + ' obligatorii' : ''));
  st('rez', [s.face != null ? '👤 ' + s.face + '%' : '', last && last.score != null ? '🎯 ' + last.score : ''].filter(Boolean).join(' · ') || 'încă nimic');
  const lk = $('#pfLook'); if(lk) lk.onclick = () => lookTune(c);   // 11.6 (F5)
  drawStudio();
}
/* ═════════ 17.25 STUDIO: o singură stare, un singur buton ═════════
   Înainte: „Completează și verifică” (în două locuri), „Completează acum”, „Completează reperele lipsă” și „Repară” făceau părți din
   aceeași treabă. Acum studioState spune ce urmează, iar butonul din Studio face exact pasul acela. Verificările, pragurile și
   generarea sunt neschimbate: se cheamă aceleași funcții (fidGo, idRepair, completarea unghiurilor din drawSheet). */
const studioRun = new Map();     // id → ce se face acum (text), pentru cardul din Studio
const studioTried = new Set();   // personajele la care completarea obișnuită a rulat deja în sesiunea asta
const studioSheet = new Map();   // id → completarea unghiurilor lipsă, cu confirmare și raport (o pune drawSheet)
const STUDIO_SHEETS = new Set(['fisa', 'fisaCorp', 'pasaport2', 'corpNou']);
let studioPoll = 0;
const studioChar = () => { const c = charById(profId); return c && duoOn(c) ? duoChar(c, duoPfK) || duoChar(c, 0) : c; };
// tot ce lipsește a fost deja generat și respins la verificare (altă apăsare ar costa, fără rezultat sigur)
function studioSpent(c, K = kitState(c), gaps = referenceGaps(c)){
  const v = sheetWhyOf(c), ids = [...gaps.face.map(x => 'face:' + x), ...gaps.body.map(x => 'body:' + x)];
  return ids.length > 0 && K.items.filter(x => K.miss.includes(x.l)).every(x => STUDIO_SHEETS.has(x.k)) && ids.every(id => v[id] && v[id].n > 0);
}
function studioState(c){
  const photo = (c.stil || 'photo') === 'photo', off = S.imgProv === 'none';
  if(!c.photo) return {k:'lipsa', t:'Lipsește portretul', d:'Alege o poză de profil. După ea se păstrează fața în toate pozele.', b:'Alege portretul', go:() => openEditor(profId)};
  if(studioRun.has(c.id) || kitBusy.has(c.id)) return {k:'lucru', t:'Se pregătesc reperele', d:studioRun.get(c.id) || (refProg.n ? `${refProg.i} din ${refProg.n} verificate` : 'Merge în fundal. Poți folosi aplicația între timp.')};
  const K = kitState(c), left = K.items.filter(x => K.miss.includes(x.l)), gaps = photo ? referenceGaps(c) : {face:[], body:[]}, nGaps = gaps.face.length + gaps.body.length;
  const sheets = nGaps && studioSheet.get(c.id), whyV = photo && nGaps ? sheetWhyOf(c) : {};
  const slots = [...gaps.face.map(x => ['face:' + x, SHEET_RO[x] || x]), ...gaps.body.map(x => ['body:' + x, 'corp, ' + (BSHEET_RO[x] || x)])];
  // 17.25.1: motivul pe unghi; tot ce lipsește a fost încercat și respins → „gata de folosit”, nu „lipsă” (o apăsare în plus costă)
  const why = slots.filter(([id]) => whyV[id]).map(([id, l]) => { const x = whyV[id]; return `${l[0].toUpperCase() + l.slice(1)}: ${x.s === 'sub prag' && x.sc != null ? `${x.sc} din 100, minim ${FACE_SHEET_MIN_SCORE}` : x.s === 'respins la verificare' ? 'nu s-a potrivit cu reperul de corp' : x.s === 'plafon' ? 'limita zilnică de poze' : x.s}`; });
  const spent = nGaps > 0 && studioSpent(c, K, gaps);
  if(!off && left.length && !spent){
    const names = left.map(x => x.l.replace(/^\S+\s/, '') + (x.k === 'fisa' ? ` (${plural(gaps.face.length, 'unghi', 'unghiuri')})` : x.k === 'fisaCorp' ? ` (${plural(gaps.body.length, 'poziție', 'poziții')})` : ''));
    return {k:'lipsa', t:left.length === 1 ? 'Mai lipsește un reper' : `Mai lipsesc ${left.length} repere`, d:names.join(', ') + '.', l:why, b:'Completează reperele',
      go:() => sheets && studioTried.has(c.id) && left.every(x => STUDIO_SHEETS.has(x.k)) ? sheets() : fidGo(c)};
  }
  const a = photo ? auditOf(c) : null, open = photo ? auditOpen(c) : [];
  if(photo && aiReady() && (!a || !auditFresh(c))) return {k:'pas', t:a ? 'Descrierea sau pozele s-au schimbat' : 'Reperele sunt gata', d:'Mai rămâne să compar descrierea scrisă cu pozele.', b:'Verifică descrierea', go:() => fidGo(c)};
  if(open.length) return {k:'pas', t:plural(open.length, 'contradicție', 'contradicții') + ' între text și poze', d:'Alegi tu, la fiecare, dacă are dreptate textul sau poza.', b:'Rezolvă contradicțiile', go:() => auditSheet(c)};
  if(off) return {k:'pas', t:'Pozele sunt oprite', d:'Pornește-le din Setări → Poze ca să se poată folosi reperele.'};
  if(spent){ const good = wantFace(c).filter(a => !sheetDropOf(c).has(a)).length - gaps.face.length + wantBody(c).length - gaps.body.length;
    return {k:'bun', t:'Gata de folosit', d:`Pozele se fac după ${plural(good, 'reper verificat', 'repere verificate')}. ${nGaps === 1 ? 'Unul nu a trecut verificarea și nu se folosește' : nGaps + ' nu au trecut verificarea și nu se folosesc'}:`, l:why, b:'Mai încearcă', sec:true, go:() => sheets ? sheets() : fidGo(c)}; }
  const sc = idScore(c);
  if(sc && sc.n < 90 && photo && (nGaps || sheetDropOf(c).size)) return {k:'bun', t:'Reperele de bază sunt gata', d:nGaps ? `${plural(nGaps, 'unghi sau poziție se mai poate', 'unghiuri și poziții se mai pot')} îmbunătăți.` : 'Unele unghiuri au fost scoase pentru că semănau prea puțin.', b:'Îmbunătățește reperele', go:() => idRepair(c)};
  return {k:'bun', t:'Totul e gata', d:'Reperele sunt complete' + (a ? ', iar descrierea se potrivește cu pozele.' : '.')};
}
function drawStudio(){
  const el = $('#pfStudioMain'), c = studioChar(); if(!el || !c) return;
  const st = studioState(c), sc = c.photo ? idScore(c) : null, why = st.k === 'lipsa' && c.photo ? kitWhy.get(c.id) : '', rl = realScore(c), big = rl && rl.n != null ? {n:rl.n, t:'în poze'} : sc ? {n:sc.n, t:'repere'} : null;   // 17.31
  const sig = JSON.stringify([c.id, st.k, st.t, st.d, st.b, st.l, big, why]);
  if(el.dataset.sig !== sig){
    el.dataset.sig = sig; el.dataset.k = st.k;
    el.innerHTML = `<div class="studioTop"><div role="status" aria-live="polite"><b>${st.k === 'lucru' ? '<span class="spin"></span> ' : ''}${esc(st.t)}</b><p>${esc(st.d)}</p>${st.l && st.l.length ? `<ul class="studioList">${st.l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>${big ? `<span class="studioScore" aria-label="${big.t === 'repere' ? 'Nota reperelor' : 'Nota din pozele reale'}: ${big.n} din 100"><b>${big.n}</b><small>${big.t}</small></span>` : ''}</div>
      ${why ? `<p class="studioWhy" id="pfKitWhy"><b>De ce n-a mers:</b> ${esc(why)}</p>` : ''}
      ${st.b ? `<button class="btn${st.sec ? '' : ' pri'}" id="pfVerifyStudio">${esc(st.b)}</button>` : ''}`;
  }
  const b = $('#pfVerifyStudio'); if(b) b.onclick = () => { if(!studioRun.has(c.id)) st.go(); };
  clearTimeout(studioPoll);
  if(st.k === 'lucru' && !$('#vProf').hidden) studioPoll = setTimeout(drawStudio, 1500);   // fundalul nu anunță fiecare pas
}
// butonul de sus: completează reperele (dacă lipsește ceva), măsoară reperul în telefon, verifică descrierea cu pozele
/* 17.24.1: de ce nu se pot face reperele, spus pe nume și păstrat pe ecran. Fără fața din portret nu se poate verifica nicio poză,
   deci nu se mai pornesc generări care ar costa degeaba. */
const kitWhy = new Map();
const whySet = (c, t) => { kitWhy.set(c.id, t); jErr(new Error(t), 'repere'); };   // 17.25: motivul ajunge și în jurnal
/* 17.24.2: fișiere care lipsesc de pe site (404), nu din cauza internetului. O încărcare incompletă pe GitHub lasă aplicația să
   pornească, dar fără recunoașterea feței. HEAD trece pe lângă service worker, deci răspunsul e al site-ului. */
const SITE_FILES = ['vendor/face-api/face-api.js', 'vendor/face-api/tfjs-backend-wasm-simd.wasm',
  ...['tiny_face_detector_model', 'face_landmark_68_model', 'face_recognition_model', 'ssd_mobilenetv1_model', 'age_gender_model'].flatMap(m => [`vendor/face-api/model/${m}.bin`, `vendor/face-api/model/${m}-weights_manifest.json`]),
  'vendor/arc/w600k_mbf.onnx.0', 'vendor/arc/w600k_mbf.onnx.1', 'vendor/arc/w600k_mbf.onnx.2', 'vendor/ort/ort.wasm.min.js', 'vendor/ort/ort-wasm-simd-threaded.mjs',
  'vendor/ort/ort-wasm-simd-threaded.wasm.0', 'vendor/ort/ort-wasm-simd-threaded.wasm.1', 'vendor/ort/ort-wasm-simd-threaded.wasm.2',
  'vendor/pose/movenet-lightning.json', 'vendor/pose/movenet-lightning.bin', 'vendor/seg/selfie.json', 'vendor/seg/selfie.bin', 'vendor/sr/x2/model.json', 'vendor/sr/x2/group1-shard1of1.bin',
  'native.js', 'jurnal.js', 'pregatire.js', 'factory-life.js', 'fir-fata.js', 'img/fabrica-hale.jpg'];
async function siteMissing(){
  if(APK || !navigator.onLine) return [];
  const x = await Promise.all(SITE_FILES.map(async f => { try{ return (await fetch(f, {method:'HEAD', cache:'no-store'})).status === 404 ? f : ''; }catch(e){jErr(e,'siteMissing'); return ''; } }));
  return x.filter(Boolean);
}
function siteMissTxt(m){
  const d = [...new Set(m.map(f => f.startsWith('vendor/') ? 'folderul „vendor”' : f.startsWith('img/') ? 'folderul „img”' : f))];
  return 'Pe site lipsesc fișiere ale aplicației: ' + d.join(', ') + ' (' + m.length + (m.length === 1 ? ' fișier' : ' fișiere') + '). Încarcă-le în repository.';
}
async function siteCheck(){ const m = await siteMissing(); if(m.length) toast('⚠️ ' + siteMissTxt(m), 9000); return m; }
async function faceWhy(c){
  const d = await refDescs(c).catch(e => (jErr(e,'faceWhy'),[])); if(d.length) return '';
  if(!await DB.get(c.photo).catch(e => (jErr(e,'faceWhy'),null))) return 'Poza de profil lipsește din telefon. Pune-o din nou din editor.';
  try{ await tfWarm(['ssd']); }catch(e){ const m = (await siteMissing()).filter(f => f.startsWith('vendor/face-api/')); if(m.length) return siteMissTxt(m); return 'Modelele de recunoaștere a feței nu s-au descărcat (' + String(e && e.message || e).slice(0, 90) + '). Verifică internetul și apasă din nou.'; }
  if(tfStalled) return 'Recunoașterea feței din telefon s-a blocat. Închide complet Taifas, redeschide-l și apasă din nou.';
  try{ const fs = await faceDescs(await DB.get(c.photo)); if(fs.length){ delete c.faceEmb; return (await refDescs(c)).length ? '' : 'Amprenta feței nu s-a putut calcula. Apasă din nou.'; } }
  catch(e){ return 'Fața nu s-a putut măsura (' + String(e && e.message || e).slice(0, 90) + '). Apasă din nou.'; }
  return 'Nu găsesc o față clară în poza de profil. Alege un portret din față, cu fața mare și bine luminată.';
}
function genWhy(since){
  if(S.rwLastErr && S.rwLastErr.at >= since) return 'Runware: ' + S.rwLastErr.msg;
  if(S.rw === 'on' && rwReady() && rwCapLeft() < rwPer()) return 'Limita zilnică Runware s-a atins (Setări → Poze).';
  return autoFullWhy.at >= since ? autoFullWhy.t : '';
}
// 17.26: o.quiet = pregătirea la grămadă: aceiași pași, fără mesaje și ferestre; întoarce ce s-a întâmplat
async function fidGo(c, o = {}){
  if(studioRun.has(c.id)) return {busy:true};
  const toast = o.quiet ? () => {} : window.toast, res = {face:'', gen:'', err:'', audit:0};
  const K = kitState(c), photo = (c.stil || 'photo') === 'photo';
  if(K.ok && auditFresh(c) && auditOpen(c).length){ res.audit = auditOpen(c).length; if(!o.quiet) auditSheet(c); return res; }
  const say = t => { studioRun.set(c.id, t); drawStudio(); };
  const t0 = Date.now(); kitWhy.delete(c.id); say('Pregătesc verificarea…');
  try{
    if(photo && c.photo){
      say('Măsor fața din portret…');
      const why = await faceWhy(c);
      if(why){ res.face = why; whySet(c, why); if(profIs(c)) drawPics(c); toast(why, 8000); return res; }
    }
    if(photo && c.photoFull && (!c.bodySig?.v || c.bodySig.k !== c.photoFull)){
      say('Măsor din nou poza întreagă…');
      await refBodySig(c,true).catch(e => (jErr(e,'fidGo'),null));
    }
    if(K.items.some(x => x.k === 'corptext' && !x.ok)){
      say('Citesc corpul din poze…');
      await readBody(c).catch(e => (jErr(e,'fidGo'),false));
    }
    const remaining = kitState(c);
    if(remaining.items.some(x => x.k !== 'corptext' && remaining.miss.includes(x.l)) && S.imgProv !== 'none'){
      if(kitBusy.has(c.id)) for(let i = 0; i < 240 && kitBusy.has(c.id); i++) await sleep(500);
      say('Completez reperele…');
      await kitBuild(c, {gen:true, force:true, toast:false, onStep:k => { if(k) say((K.items.find(x => x.k === k) || {l:k}).l.replace(/^\S+\s/, '') + (refProg.n && (k === 'fisa' || k === 'fisaCorp') ? ` · ${refProg.i} din ${refProg.n}` : '')); }}).catch(e => jErr(e,'fidGo'));
      studioTried.add(c.id);
    }
    if(photo && aiReady() && c.faceBox?.multi && c.faceBox.multi !== passKey(c) && sheetOf(c).length){ say('Recitesc trăsăturile după reperele noi…'); await passportMulti(c).catch(e => jErr(e,'fidGo')); }   // 17.25.1
    if(photo && c.photo){ say('Măsor portretul…'); try{ await lookRefOf(c); }catch(e){jErr(e,'fidGo');} }
    let r = null;
    if(photo && c.photo && aiReady() && !auditFresh(c)){
      say('Compar descrierea cu pozele…');
      try{ r = await auditRun(c); }catch(e){jErr(e,'fidGo');
        if(profIs(c)) drawPics(c);
        toast('Verificarea AI a descrierii nu s-a terminat. Reperele deja măsurate au rămas disponibile.',5500);
        res.err = 'Descrierea nu s-a putut compara cu pozele.'; return res;
      }
    }
    const K2 = kitState(c), left = K2.items.filter(x => !x.ok && !x.warn), gw = left.some(x => x.k !== 'corptext') ? genWhy(t0) : '';
    if(gw){ whySet(c, gw); res.gen = gw; }
    if(photo && auditFresh(c)) res.audit = auditOpen(c).length;
    if(o.quiet){ if(profIs(c)) drawPics(c); return res; }
    if(profIs(c)) drawPics(c);
    if(r && r.n) auditSheet(c);
    else toast(left.length === 1 && left[0].k === 'corptext' ? 'Corpul nu a putut fi descris din acest reper. Verifică cheia Claude și dacă poza întreagă arată clar silueta.' : left.length ? (gw ? gw.replace(/[.\s]*$/, '. ') : '') + (K2.miss.length ? (K2.miss.length === 1 ? 'Mai lipsește un reper' : `Mai lipsesc ${K2.miss.length} repere`) + '. Vezi în Studio.' : 'Reperele de bază sunt gata.') : '✅ Reperele sunt complete și descrierea se potrivește cu pozele.', 5500);
  }catch(e){ res.err = String(e.message || 'Verificarea s-a oprit neașteptat.'); whySet(c, res.err); toast(e.message || 'N-a mers.', 4000); if(profIs(c)) drawPics(c); }
  finally{ studioRun.delete(c.id); if(profIs(c)) drawStudio(); }
  return res;
}
// fața decupată din portret (al doilea reper) + un singur buton care recitește tot portretul: trăsăturile, părul, semnele și locul feței
function drawFaceRef(c, box){
  const fb = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null;
  box.insertAdjacentHTML('beforeend', `<div class="faceref"><div class="fimg" id="pfFace">${fb ? '<span class="spin"></span>' : '?'}</div><div><b>Fața, decupată din portret</b><small>${fb ? (fb.none ? '⚠️ Nu am găsit fața; folosesc partea de sus a pozei. Apasă „Recitește portretul”.' : (closeOf(c) ? '✅ Fața găsită; după ea se măsoară pozele. La generator pleacă portretul de aproape (mai jos).' : '✅ Fața găsită. Se trimite la fiecare poză, lângă textul din „✍️ Descrierea”.')) : 'Se citește la prima poză.'}</small><button class="btn sm" id="pfFaceRe">${fb ? '↻ Recitește portretul' : '🔍 Citește acum'}</button></div></div>`);
  const show = async force => { const el = $('#pfFace'); if(!el) return; el.innerHTML = '<span class="spin"></span>';
    try{
      if(force){ const bt = $('#pfFaceRe'); if(bt){ bt.disabled = true; bt.innerHTML = '<span class="spin"></span> Citesc portretul…'; }
        delete c.faceLoc; await profFaceBox(c, await DB.get(c.photo)); try{ await identityOf(c, true); }catch(e){jErr(e,'show');} }
      const b = await faceRef(c, force); if(!profIs(c)) return; const u = URL.createObjectURL(b); el.innerHTML = `<img src="${u}" alt="">`; if(force){ drawPics(c); toast('↻ Portretul e recitit: fața, părul, trăsăturile și semnele.', 3500); } }
    catch(e){ el.textContent = '!'; toast('N-am putut citi fața: ' + e.message, 3500); } };
  if(fb) show(false);
  $('#pfFaceRe').onclick = () => show(true);
}
/* ── (2) set-etalon: hainele ei ── */
const ETALON_OUT0 = 'the same clothes as in the profile photo';
async function outfitOf(c){
  const k = c.photoFull || c.photo; if(!k) return ETALON_OUT0;
  if(physRefOk(c) && String(c.physRef.outfit || '').length > 8) return c.physRef.outfit;   // 17.29: citită deja la măsurare
  if(c.outfitRef && c.outfitRef.k === k && c.outfitRef.t) return c.outfitRef.t;
  if(!aiReady()) return ETALON_OUT0;
  try{
    const b = await DB.get(k); if(!b) return ETALON_OUT0;
    const out = await stream('You describe clothing for an image generator. Answer with the description only.', [{role:'user', image:await blobToB64(await toJpeg(b, 768, .85)), text:
      'Describe only the clothes the main person wears in this photo: each garment with its exact color, pattern, material and fit, in English, max 30 words, comma-separated. If the legs are not visible, end with plain trousers or a skirt that match the style. No jewelry, no body, no pose, no background.'}], {max:120, aux:true, cid:c.id, tag:'etalon'});
    const t = faraLiniute(String(out || '').replace(/["\n]/g, ' ').replace(/\s+/g, ' ').trim()).replace(/[.\s]+$/, '').slice(0, 220);
    if(t.length > 8 && !/^[{[]/.test(t)){ c.outfitRef = {k, t}; await saveChars(); return t; }
  }catch(e){jErr(e,'outfitOf');}
  return ETALON_OUT0;
}
const etalonShot = (tpl, o) => tpl.replace('{o}', o);
function drawAv(c){
  const box = $('#pfAv'); if(!box) return;
  const can = S.imgProv !== 'none' && c.photo, n = AV_V.length;   // 11.6 (S1): pentru toate personajele cu poză de profil
  if(!can && !c.avs){ box.innerHTML = `<p style="color:var(--tx3);font-size:.88rem;margin:0">Disponibil pentru personajele cu poză de profil${S.imgProv === 'none' ? ', cu pozele pornite' : ''}: poza lui mică se schimbă după momentul zilei și dispoziție.</p>`; return; }
  const now = c.avLive ? avKeyNow(c) : '', has = k => !!(c.avs && c.avs[k]), miss = c.avs ? AV_V.filter(v => !has(v[0])).length : n;
  const nCan = AV_V.filter(v => has(v[0])).length, nClip = AV_V.filter(v => avClipOf(c, v[0])).length, rwOk = S.rw === 'on' && S.imgProv === 'worker' && rwReady(), fx = fxOn();
  const q = S.avClipQ === 'rapid' ? 'rapid' : 'clar';
  box.innerHTML = `<div class="avgrid">${AV_V.map(v => `<figure class="${now === v[0] ? 'now' : ''}"${has(v[0]) ? ` data-view="${esc(c.avs[v[0]])}"` : ''}>${has(v[0]) ? `<img${fx ? ` class="avl" style="animation-delay:${avDelay(c.id + v[0])}"` : ''} data-k="${esc(c.avs[v[0]])}" data-t="g" alt="">${avClipHTML(c, v[0])}` : '<div class="ph">·</div>'}${avClipOf(c, v[0]) ? '<i class="avcl">🎬</i>' : ''}<figcaption>${v[1]}</figcaption></figure>`).join('')}</div>
    <div class="btns jbtn">${can ? `<button class="btn sm" id="avGen">${!c.avs ? `✨ Generează cele ${n} variante` : miss ? `✨ Adaugă ${miss === 1 ? 'varianta nouă' : `cele ${miss} variante noi`}` : '✨ Refă variantele'}</button>` : ''}${c.avs ? `<button class="btn sm" id="avOn">${c.avLive ? '⏸ Oprește' : '▶ Pornește'}</button>` : ''}${can && c.avs && miss ? '<button class="btn sm" id="avGenAll">Refă toate</button>' : ''}</div>
    <p class="hint" style="margin-top:6px">${c.avs ? (c.avLive ? 'Pornit: poza mică se mișcă ușor și se schimbă singură (dimineața, ziua, la masă, seara, noaptea; vesel, pensiv sau afectuos după dispoziție).' : 'Oprit: rămâne poza de profil.') : `${n} poze generate o singură dată (~${neurPerPhoto() ? Math.round(neurPerPhoto() * n) + ' neuroni' : 'câțiva cenți'}).`}</p>
    ${can && nCan ? `<div class="avclipbox"><div class="avclh"><b>🎬 Clipuri video</b><small>${nClip} din ${nCan}</small></div>
      <p class="hint">Din fiecare variantă, un clip de ${AV_CLIP_S} s în care respiră, clipește și mișcă ușor capul. Făcut o singură dată pe Runware, apoi redat în buclă, fără sunet, doar cât se vede pe ecran. ~${usd(avClipPer())} pe clip.</p>
      <div class="btns jbtn"><button class="btn sm" id="avClipGo"${avClipBusy ? ' disabled' : ''}>${avClipBusy === c.id ? '<span class="spin"></span> în lucru' : nClip >= nCan ? '🎬 Refă clipurile' : nClip ? `🎬 Fă restul (${nCan - nClip})` : `🎬 Fă clipurile (${nCan})`}</button>
        <select id="avClipQ" class="sm" aria-label="Calitatea clipurilor"><option value="clar"${q === 'clar' ? ' selected' : ''}>Clare · ${usd(AV_CLIP_Q.clar.usd * AV_CLIP_S)}</option><option value="rapid"${q === 'rapid' ? ' selected' : ''}>Ciornă · ${usd(AV_CLIP_Q.rapid.usd * AV_CLIP_S)}</option></select></div>
      ${c.avClipWk && !rwDirect() ? '<p class="hint">⚠️ Worker-ul (seiful cheilor) lasă să treacă spre Runware doar poze, nu și clipuri. Merg dacă pui cheia Runware direct în telefon (Setări → Poze) sau după o actualizare a Worker-ului.</p>' : !rwOk ? '<p class="hint">Clipurile se fac pe Runware: pornește-l în Setări → Poze.</p>' : ''}</div>` : ''}`;
  hydrate(box);
  box.onclick = e => { const v = e.target.closest('[data-view]'); if(v) viewImg(v.dataset.view, Object.values(c.avs || {})); };
  const on = $('#avOn'); if(on) on.onclick = async () => { c.avLive = !c.avLive; await saveChars(); avRefresh(c); toast(c.avLive ? '🖼️ Avatarul viu e pornit' : 'Avatarul viu e oprit'); };
  const g = $('#avGen'); if(g) g.onclick = () => genAvatars(c, !miss);
  const ga = $('#avGenAll'); if(ga) ga.onclick = () => genAvatars(c, true);
  const cg = $('#avClipGo'); if(cg) cg.onclick = () => avClipsGen(c, nClip >= nCan);
  const cq = $('#avClipQ'); if(cq) cq.onchange = () => { S.avClipQ = cq.value; saveSettings(); drawAv(c); };
}
const avatarBuilds = new Set();
async function genAvatars(c, all = true){ return jobRun(`avatarele vii ale lui ${c.name}`, () => genAvatars0(c, all)); }   // 13.4
async function genAvatars0(c, all = true){
  if(busy){ toast('Așteaptă să termine răspunsul.'); return; }
  if(avatarBuilds.has(c.id)){ toast('Stările acestui personaj se generează deja.'); return; }
  avatarBuilds.add(c.id);
  try{ await genAvatarStates(c,all); }finally{ avatarBuilds.delete(c.id); }
}
async function genAvatarStates(c, all){
  const todo = AV_V.filter(v => all || !(c.avs && c.avs[v[0]])), tot = todo.length;   // 12.3: doar cele noi, dacă le ai pe celelalte
  const b = $('#avGen'); if(b){ b.disabled = true; b.innerHTML = `<span class="spin"></span> 0/${tot}`; }
  const photo = c.photo; if(!photo || !(await DB.get(photo))){ toast('Nu găsesc poza de profil.'); if(b){ b.disabled = false; b.textContent = '✨ Generează variantele'; } return; }
  // 9.30: avatarele trec prin același motor ca pozele din chat (scenePhoto: fața decupată + poza de profil + unghiurile + fișa
  //       „Cum arată, pentru poze”, poză de telefon reală, fără înfrumusețare); fiecare e măsurată în telefon față de personaj
  //       și se păstrează cea mai apropiată din cel mult 3 încercări (se oprește la prima sub 0,42)
  const avs = {...(c.avs || {})}; let ok = 0; const rw0 = rwDay().usd;
  const wardrobe = c.outfitLock || '';
  let stopped = false;
  const current = () => c.photo === photo && (c.outfitLock || '') === wardrobe;
  const concurrency = rwFor(sceneModel()) && rwCapLeft() >= 6 * rwPer() ? 2 : 1;
  await pool(todo, concurrency, async ([k, , desc]) => {
    if(stopped || !current()) return;
    try{
      const shot = `close-up selfie, head and shoulders, the face large and sharp, ${desc}, natural real moment, looking at the camera`;
      let bl = null, bd = 9;
      for(let t = 0; t < 3 && !stopped && current(); t++){
        const r = await scenePhoto(c, shot, null, t ? 'keep exactly the face of the reference: same face shape, eyes, nose, lips, skin and age' : '', {why:'profil'});
        addUsage(c.id, imgPrice(), 'img', null, 'avatar');
        const d = (await localFace(r.blob, c)).d;
        if(d == null){ if(!bl){ bl = r.blob; } break; }
        if(d < bd){ bl = r.blob; bd = d; }
        if(d < .42) break;
      }
      if(!bl || !current()) return;
      try{ const R = await finishPerson(c, {blob:bl, fd:bd < 9 ? bd : null}, shot, null, {kind:'avatar', tag:'avatar'}); bl = R.blob; }catch(e){jErr(e,'genAvatarStates');}   // 9.92: garanția + finisarea
      try{ if(bl.type === 'image/png') bl = await toJpeg(bl, 1024, .9); }catch(e){jErr(e,'genAvatarStates');}
      if(!current()) return;
      if(c.strictIdentity) await verifyStudioPhoto(c, bl, shot, null, {});
      if(!current()) return;
      const next = await saveImg(bl);
      if(!current()){ delImg(next).catch(e => jErr(e,'genAvatarStates')); return; }
      const old = avs[k]; avs[k] = next; if(old) delImg(old).catch(e => jErr(e,'genAvatarStates'));
      if(c.avClips && c.avClips[k]){ const oc = c.avClips[k], cc = {...c.avClips}; delete cc[k]; c.avClips = cc; if(oc.k) delImg(oc.k).catch(e => jErr(e,'genAvatarStates')); }   // 12.3: clipul era al pozei vechi
      ok++;
      c.avs = {...avs}; await saveChars();
      if(b && document.body.contains(b)) b.innerHTML = `<span class="spin"></span> ${ok}/${tot}`;
    }catch(e){ toast('O variantă n-a mers: ' + e.message, 3500); if(e.cap || isImagePolicyError(e)) stopped = true; }
  });
  const spent = rwDay().usd - rw0;   // 9.37
  if(ok && current()){ c.avLive = true; await saveChars(); toast(`🖼️ ${ok} variante gata. Avatarul viu e pornit.${spent > 0 ? ' Cost Runware: ' + usd4(spent) + '.' : ''}`, 4500); }
  avRefresh(c);
}
// 9.26: după avatarele vii (sau pornit/oprit): profilul întreg, Acasă și antetul chatului arată imediat poza de acum
function avRefresh(c){
  if(profIs(c) && !$('#vProf').hidden) charProfile(profId, false); else if(profIs(c)) drawAv(c);
  if(!$('#vHome').hidden) renderHome();
  if(cur === c && $('#chAv')){ $('#chAv').outerHTML = avatarHTML(cur, 'av" id="chAv'); const bg = $('#chatBg'); if(bg && cur.photo && ['clar', 'poza'].includes(cur.bg || 'clar')) bg.dataset.bgk = photoNow(cur); hydrate(document); }
}

/* ───────── 🎬 12.3: avatarul viu se mișcă ─────────
   Local (gratuit, mereu, dacă animațiile sunt pornite): poza „respiră” (o mișcare lentă de cameră) și apare lin; varianta se schimbă
   singură când se schimbă momentul zilei sau dispoziția, fără să redeschizi ceva (verificare o dată pe minut).
   Clipuri AI (opțional, Runware P-Video, `prunaai:p-video@0`): din fiecare variantă, un clip de 4 s (respiră, clipește, mișcă ușor
   capul), făcut o singură dată; se redă în buclă, fără sunet, doar cât se vede (cel mult 4 deodată). */
const AV_CLIP_MDL = 'prunaai:p-video@0', AV_CLIP_S = 4;
const AV_CLIP_Q = {clar:{draft:false, usd:.02}, rapid:{draft:true, usd:.005}};   // $ pe secundă de clip (Runware, 720p; ciorna e mai mică)
const avClipPer = () => (AV_CLIP_Q[S.avClipQ] || AV_CLIP_Q.clar).usd * AV_CLIP_S;
const AV_MOTION = {vesel:'laughing softly and naturally', trist:'pensive, breathing slowly, glancing slightly away and back', drag:'a warm tender look, a soft smile slowly appearing', masa:'relaxed, a small natural movement at the table'};
const avClipOf = (c, k) => { const x = c && c.avClips && c.avClips[k]; return x && (x.k || x.url) && c.avs && x.src === c.avs[k] ? x : null; };
function avDelay(id){ let h = 0; for(const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0; return -(Math.abs(h) % 10000) / 1000 + 's'; }
function avClipHTML(c, k){ const x = avClipOf(c, k); if(!x || !fxOn()) return ''; return `<video class="avclip" ${x.k ? `data-vk="${esc(x.k)}"` : `data-vu="${esc(x.url)}"`} muted loop playsinline preload="metadata" aria-hidden="true"></video>`; }
let avIO = null; const avPlaying = new Set(), avSeen = new Set();
async function avVideos(root){
  for(const v of root.querySelectorAll('video.avclip[data-vk], video.avclip[data-vu]')){
    const u = v.dataset.vk ? await imgUrl(v.dataset.vk) : v.dataset.vu; v.removeAttribute('data-vk'); v.removeAttribute('data-vu'); if(!u) continue;
    v.muted = true; v.src = u; v.addEventListener('playing', () => v.classList.add('on'), {once:true}); v.addEventListener('error', () => v.remove(), {once:true});
    if(!('IntersectionObserver' in window)){ v.play().catch(e => jErr(e,'avVideos')); continue; }
    if(!avIO) avIO = new IntersectionObserver(es => { for(const e of es){ const x = e.target;
      if(e.isIntersecting && e.intersectionRatio >= .5 && !document.hidden){ if(avPlaying.size >= 4){ const o = avPlaying.values().next().value; o.pause(); avPlaying.delete(o); } x.play().then(() => avPlaying.add(x)).catch(e => jErr(e,'avVideos')); }
      else { x.pause(); avPlaying.delete(x); } } }, {threshold:[0, .5]});
    avIO.observe(v); avSeen.add(v);
  }
}
document.addEventListener('visibilitychange', () => { if(document.hidden) for(const v of avPlaying) v.pause(); else for(const v of avPlaying) v.play().catch(e => jErr(e,'pornire')); });
// Runware, sarcină asincronă (video): trimite, apoi întreabă la câteva secunde până e gata
async function rwVideo(task, signal, resume = false, lookupOnly = false){
  const direct = rwDirect(), url = direct ? RW_URL : wkUrl() + '/proxy/runware/v1', auth = 'Bearer ' + (direct ? S.rwKey : S.wkTok).trim();
  const post = async body => {
    let r, d = null;
    try{ r = await fetch(url, {method:'POST', signal, headers:{'content-type':'application/json', authorization:auth}, body:JSON.stringify(body)}); }
    catch(e){ if(e.name === 'AbortError') throw e; throw new Error('Runware nu răspunde (rețea).'); }
    try{ d = await r.json(); }catch(e){jErr(e,'post');}
    const errs = d && (d.errors || (d.error ? [d.error] : null));
    if(!r.ok || (errs && errs.length && !(d && Array.isArray(d.data) && d.data.length))){
      const e0 = errs && errs[0], m = String(typeof e0 === 'string' ? e0 : (e0 && (e0.message || e0.code)) || ('HTTP ' + r.status));
      if(!direct && /imageInference|seif/i.test(m)){ const er = new Error('Worker-ul (seiful cheilor) lasă spre Runware doar poze, nu și clipuri.'); er.wk = true; throw er; }
      const error = new Error('Runware: ' + m.slice(0, 200) + (/credit|balance|insufficient/i.test(m) ? ' (reîncarcă creditul în contul Runware).' : '.'));
      if(body[0]?.taskType === 'videoInference' && [400,401,403,422].includes(r.status)) error.videoTerminal = true;
      throw error;
    }
    return d || {};
  };
  const match = d => (d?.data || []).find(x => x && x.taskUUID === task.taskUUID);
  const initial = resume ? null : match(await post([task]));
  if(initial?.videoURL) return initial;
  let act = 0, lastT = performance.now(), netE = 0;   // 13.5: timpul cât telefonul ține aplicația pe pauză nu se numără
  for(let i = 0; ; i++){
    if(i || !resume) await naps(i ? 4000 : 8000, signal); if(signal && signal.aborted) throw new DOMException('oprit', 'AbortError');
    { const nt = performance.now(); act += Math.min(nt - lastT, 10e3); lastT = nt; }
    let d;
    try{ d = await post([{taskType:'getResponse', taskUUID:task.taskUUID}]); netE = 0; }
    catch(e){ if(e.name === 'AbortError' || !/rețea/.test(e.message) || ++netE > 40) throw e; continue; }
    const x = match(d);
    if(x && (x.videoURL || x.videoUrl || x.mediaURL || x.outputURL)) return x;
    if(x?.status === 'error' || x?.status === 'failed'){ const error = new Error('Runware: clipul n-a putut fi făcut.'); error.videoTerminal = true; throw error; }
    if(lookupOnly) return null;
    if(act > 300e3) throw new Error('Runware: clipul durează prea mult (peste 5 minute).');
  }
}
/* ═════════ 🎬 13.5: video de la personaje ═════════
   Poza se face prin aceeași cale ca pozele din chat (fișa, fidelitatea), apoi devine clip pe Runware (P-Video, din prima imagine).
   Mișcarea: ce scrie ea în [video: cadru | mișcare] (sau o mișcare de zi cu zi, dacă nu scrie), plus mișcarea vie de fond: respiră,
   clipește, expresia se schimbă, părul și hainele se mișcă, mici gesturi, telefonul ținut în mână. Cost: ciornă $0,005/s, clar $0,02/s. */
const VID_Q = {clar:{draft:false, usd:.02}, rapid:{draft:true, usd:.005}};
/* 13.8: Fidelitate 1:1 = P-Video-2 (prețurile Runware: 720p standard $0,025/s, ciornă $0,015/s), cu primul și ultimul cadru date;
   Economic = P-Video ca până acum (doar primul cadru, 4–6 s). */
const VID_P2 = 'prunaai:p-video@2', VID_P2Q = {clar:{draft:false, usd:.025}, rapid:{draft:true, usd:.015}};
const vidFid = () => S.vidFid !== 'eco';
const vidQ = (fid = vidFid()) => (fid ? VID_P2Q : VID_Q)[S.vidQ === 'clar' ? 'clar' : 'rapid'];
const vidMaxSec = fid => fid ? 8 : 6;
function vidRequestedSec(text){
  const words = {patru:4,cinci:5,șase:6,sase:6,șapte:7,sapte:7,opt:8,nouă:9,noua:9,zece:10};
  const match = String(text || '').toLowerCase().match(/(?:^|[^\p{L}\p{N}.,-])(\d{1,3}|patru|cinci|[șs]ase|[șs]apte|opt|nou[ăa]|zece)\s*(?:secunde?|seconds?|sec\.?|s)(?![\p{L}\p{N}])/u);
  return match ? words[match[1]] ?? Number(match[1]) : null;
}
function vidSec(fid = vidFid(), {requested, motion, spont, previous} = {}){
  const clamp = sec => Math.min(vidMaxSec(fid), Math.max(4, sec));
  if(Number.isFinite(requested) && !spont) return clamp(requested);
  if(Number.isFinite(previous) && previous > 0) return clamp(previous);
  if(S.vidS !== 'auto') return clamp(+S.vidS || 5);
  const scene = String(motion || '').trim().toLowerCase();
  const beats = scene ? scene.split(/(?:[,;]|\b(?:and then|then|after that|apoi|după care)\b)/u).filter(part => part.trim()).length : 0;
  const auto = beats >= 3 ? 8 : beats === 2 ? 6 : 4;
  return clamp(spont ? Math.min(6, auto) : auto);
}
const vidCost = (fid = vidFid(), sec = vidSec(fid)) => vidQ(fid).usd * sec;
const vidDurationHint = (fid = vidFid()) => S.vidS === 'auto' ? `Auto · 4–${vidMaxSec(fid)} s` : `${vidSec(fid)} s`;
// sarcina video: o imagine = primul cadru; două = primul și ultimul (doar P-Video-2)
async function vidTask(model, prompt, sec, frames, q){
  const img = async b => 'data:image/jpeg;base64,' + await b64C(await toJpeg(b, 1024, .9));
  const fi = model === VID_P2 ? await Promise.all(frames.map(async (b, i) => ({image:await img(b), frame:i ? 'last' : 'first'}))) : [await img(frames[0])];
  const t = {taskType:'videoInference', taskUUID:crypto.randomUUID(), model, positivePrompt:String(prompt).slice(0, 2000), duration:sec, fps:24, numberResults:1, outputType:'URL', outputFormat:'MP4', outputQuality:85,
    includeCost:true, deliveryMethod:'async', inputs:{frameImages:fi}, settings:{audio:false, draft:q.draft, promptUpsampling:false}};
  if(model === VID_P2) t.resolution = '720p';
  return t;
}
async function vidFetch(u){
  for(let k = 0; k < 4; k++){ try{ const r = await fetch(u); if(r.ok){ let v = await r.blob(); if(v.size >= 1000) return /^video\//.test(v.type) ? v : new Blob([v], {type:'video/mp4'}); } }catch(e){jErr(e,'vidFetch');} await sleep(2500); }
  return null;
}
/* 13.8 (2): verificarea clipului. 8 cadre egal depărtate; pe fiecare, distanța feței față de portret (aceeași măsură ca la poze) și,
   dacă există poza de corp și corpul se vede, silueta. Referința e chiar cadrul de start, măsurat la aceeași rezoluție ca video-ul.
   Nu trece dacă: media feței scade cu peste 8 puncte față de start SAU al doilea cel mai slab cadru scade cu peste 18 puncte (un
   singur cadru prins în mișcare nu contează) SAU corpul scade în medie cu peste 10 puncte. Sub 3 cadre cu fața văzută: nu se judecă. */
const VCHK = {mean:8, min2:18, body:10, frames:8, arcMin:64};   // 14.0: cu ArcFace și un prag absolut (64% ≈ asemănare 0,45)
async function vidFrames(blob, n = VCHK.frames){
  const u = URL.createObjectURL(blob), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = u;
  try{
    await new Promise((res, rej) => { v.addEventListener('loadeddata', res, {once:true}); v.addEventListener('error', () => rej(new Error('video')), {once:true}); setTimeout(() => rej(new Error('timeout')), 15000); });
    const D = v.duration; if(!(D > 0) || !v.videoWidth) return [];
    const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; const g = cv.getContext('2d'), out = [];
    for(let i = 0; i < n; i++){
      const t = Math.min(D - .04, D * (i + .5) / n);
      await new Promise(res => { const tm = setTimeout(res, 4000); v.addEventListener('seeked', () => { clearTimeout(tm); res(); }, {once:true}); v.currentTime = t; });
      g.drawImage(v, 0, 0, cv.width, cv.height); const b = await toBlob(cv, .92); if(b) out.push({t, blob:b});
    }
    return out;
  } finally { URL.revokeObjectURL(u); try{ v.removeAttribute('src'); v.load(); }catch(e){jErr(e,'vidFrames');} }
}
function videoChestContour(start, frames){
  const widths = sig => sig && [sig.w?.[1],sig.w?.[3],sig.sw].every(v => Number.isFinite(v) && v > 0);
  if(!start?.clearChest || !widths(start) || Math.abs(start.yaw) > .12) return {seen:0};
  const comparable = frames.filter(f => f?.clearChest && widths(f) && Math.abs(f.yaw - start.yaw) <= .08 && f.sit === start.sit && Math.abs(f.sw / start.sw - 1) <= .12);
  const ratio = sig => sig.w[1] / sig.w[3];
  const changes = comparable.map(f => (ratio(f) / ratio(start)-1)*100).sort((a,b)=>a-b);
  return {seen:changes.length, change:changes.length >= 3 ? Math.round(changes[Math.floor(changes.length/2)]) : null};
}
async function vidCheck(c, blob, start, chestReview = false){
  const fr = await vidFrames(blob).catch(e => (jErr(e,'vidCheck'),[])); if(fr.length < 4) return null;
  const rbs = c.photoFull ? await refBodySigs(c).catch(e => (jErr(e,'vidCheck'),[])) : [];
  const F = [], B = [], torso = [];
  let chestStart = null;
  for(const f of fr){ const d = (await localFace(f.blob, c)).d; if(d != null) F.push(idPct(d));
    const sig = rbs.length || chestReview ? await measuredBody(f.blob).catch(e => (jErr(e,'vidCheck'),null)) : null;
    if(chestReview) torso.push(sig);
    if(rbs.length){ const b = await bodyMatch(c, sig, rbs).catch(e => (jErr(e,'vidCheck'),null)); if(b != null) B.push(bodyPct(b)); } }
  let s0 = null, b0 = null;
  if(start){ const sj = await toJpeg(start, 1280, .92); const d0 = (await localFace(sj, c)).d; s0 = d0 != null ? idPct(d0) : null;
    if(chestReview || rbs.length) chestStart = await bodySig(sj).catch(e => (jErr(e,'vidCheck'),null));
    if(rbs.length){ const x = await bodyMatch(c, chestStart, rbs).catch(e => (jErr(e,'vidCheck'),null)); b0 = x != null ? bodyPct(x) : null; } }
  const av = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null, so = [...F].sort((a, b) => a - b);
  const r = {n:fr.length, seen:F.length, seenBody:B.length, face:av(F), min:so.length ? so[0] : null, min2:so.length > 1 ? so[1] : so[0] ?? null, body:av(B), s0, b0};

  if(chestReview) r.chestContour = videoChestContour(chestStart, torso);
  const why = [];
  if(F.length >= 3 && s0 != null && r.face < s0 - VCHK.mean) why.push(`fața ${r.face}% în medie (startul ${s0}%)`);
  if(F.length >= 3 && s0 != null && r.min2 < s0 - VCHK.min2) why.push(`un moment cu fața la ${r.min2}%`);
  if(F.length >= 3 && fdModeNow() === 'a' && r.face < VCHK.arcMin && !why.length) why.push(`fața ${r.face}% în medie (sub ${VCHK.arcMin}%)`);   // 14.0
  r.j = fdModeNow();
  if(b0 != null && r.body != null && B.length >= 3 && r.body < b0 - VCHK.body) why.push(`corpul ${r.body}% (startul ${b0}%)`);
  r.ok = why.length ? false : F.length >= 3 && (b0 == null || B.length >= 3) ? true : null;
  if(why.length) r.why = why.join(', ');
  else if(r.ok === null) r.why = F.length < 3 ? 'fața se vede în prea puține cadre' : 'corpul se vede în prea puține cadre';
  return r;
}
function vidImproved(next, previous){
  if(!next || next.ok == null) return false;
  if(!previous || previous.ok == null) return next.ok === true;
  if(previous.ok && !next.ok) return false;
  if(previous.face != null && (next.face == null || next.face < previous.face - 2)) return false;
  if(previous.body != null && (next.body == null || next.body < previous.body - 2)) return false;
  return next.ok !== previous.ok ? next.ok : (next.face ?? 0) + (next.body ?? 0) > (previous.face ?? 0) + (previous.body ?? 0);
}
/* 14.0 (5): corectura feței pe clip: P-Video-Replace înlocuiește persoana din clip după repere și păstrează mișcarea, lumina și
   fundalul. Reperele: cadrul de start (hainele și locul din clip, fața deja retușată), fața din portret, unghiul-ancoră din fișă. */
const VID_REP = 'prunaai:p-video@replace', VID_REP_USD = .03;   // Pruna: $0,03/s la 720p (pe Runware, costul real vine în răspuns)
async function vidReplace(c, u, start, sec, signal, submit = null){
  const prof = await DB.get(c.photo).catch(e => (jErr(e,'vidReplace'),null)), crs = closeOf(c), crb = crs && !refOut(c, crs.img) ? await DB.get(crs.img).catch(e => (jErr(e,'vidReplace'),null)) : null;
  const face = crb || (prof ? await cropFace(prof, await profFaceBox(c, prof).catch(e => (jErr(e,'vidReplace'),null))) : null);
  const refs = [start, face]; { const an = idAnchorOf(c); if(an){ const ab = await refCropUp(an.k, an.box).catch(e => (jErr(e,'vidReplace'),null)); if(ab) refs.push(ab); } }
  const img = async b => 'data:image/jpeg;base64,' + await b64C(await toJpeg(b, 1024, .9));
  const task = {taskType:'videoInference', taskUUID:crypto.randomUUID(), model:VID_REP, deliveryMethod:'async', includeCost:true,
    inputs:{video:u, referenceImages:await Promise.all(refs.filter(Boolean).slice(0, 3).map(img))}, resolution:'720p',
    positivePrompt:'Replace the person in the video with the person from the reference images: exactly her face (reference images 2 and 3), her hair and her body; keep the clothes, the place, the light, the camera and all the motion of the video. One single person.'};
  const x = await (submit ? submit(task) : rwVideo(task, signal));
  const u2 = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u2) throw new Error('Runware n-a întors clipul corectat.');
  const cost = +x.cost > 0 ? +x.cost : VID_REP_USD * sec;
  if(!submit && cost < 5){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); }
  return {u:u2, cost};
}
/* 13.8 (1): cadrul de final. Din poza de start + fața ei (portretul de aproape, dacă există): aceeași scenă câteva secunde mai
   târziu, la capătul mișcării. Fața se măsoară; peste prag trece prin retușul obișnuit. Dacă tot e mai departe de portret decât
   startul (cu peste 0,05), nu se folosește: clipul pornește doar din primul cadru. */
function chatVideoPrompt(motion, sec, anchoredEnd, rules){
  const hands = rules || chatMediaRules('', '').text;
  return `A realistic candid phone video, ${sec} seconds. ${anchoredEnd ? 'Match the supplied first and last frames through continuous physical movement in one shot.' : 'Begin exactly at the supplied first frame and continue in one shot.'}
Action: ${motion}. ${hands} If a supplied first frame already contains an unrequested handheld object, set it down naturally at the start without making it vanish.
Start the action through gradual physical movement from the first pose. Every frame shows one coherent image, with one person, one face and one instance of each object. No dissolve, crossfade, ghost image, double exposure or sudden jump.
Keep each object and garment consistent in shape, material, color and size. Follow the requested handling. If an object leaves view, show the movement that takes it out of frame or a natural occlusion. No disappearance, substitution or unrequested gestures.
Preserve the same face, hair, body proportions and visible torso silhouette through the motion. ${BUST_FIDELITY} Keep the same clothes, scene, lighting and framing unless the requested action requires a change. Natural blinking, breathing and realistic physics. No cuts, text or other people.`;
}
async function vidEndFrame(c, start, mv, signal, rules = ''){
  const prof = await DB.get(c.photo).catch(e => (jErr(e,'vidEndFrame'),null)); if(!prof) return null;
  const crs = closeOf(c), crb = crs && !refOut(c, crs.img) ? await DB.get(crs.img).catch(e => (jErr(e,'vidEndFrame'),null)) : null;
  const pf = crb || await cropFace(prof, await profFaceBox(c, prof).catch(e => (jErr(e,'vidEndFrame'),null)));
  const prompt = `Image 1 is a candid phone photo of a person. Create the photo of the same moment a few seconds later, at the end of this movement: ${mv}. Keep the same place, background, clothes, light, colors, camera position, framing and distance as image 1; only the pose, hands, head and expression change naturally as that movement ends. Preserve the same visible body proportions and garment fit. ${BUST_FIDELITY} ${rules} Keep each object and garment the same item, with the same shape, materials and colors. Place it where the requested action would leave it; nothing disappears unless it would be out of frame or naturally occluded. Image 2 is the same person's face: keep exactly this face (face shape, eyes, nose, lips, skin), the same hair and the same body. Realistic photo, no text, no other people.`;
  const blob = await genImage(prompt, start, signal, pf, {model:'ancorat', force:{two:true}, size:await imgSize(start), quiet:true, why:'video'});
  addUsage(c.id, imgPrice(), 'img', null, 'video');
  const s0 = (await localFace(start, c)).d; let r = {blob, fd:(await localFace(blob, c)).d};
  if(r.fd != null && r.fd > fRet()){ try{ r = await finishPerson(c, r, mv, signal, {noLog:true}); }catch(e){ if(e.name === 'AbortError') throw e; } }
  r.fd = (await localFace(r.blob, c)).d;
  if(r.fd == null || r.fd > idMax(c) || (s0 != null && r.fd > s0 + .05)) return {blob:null, fd:r.fd, s0, why:'fața din cadrul de final nu a putut fi confirmată'};
  if(c.photoFull){
    const measure = async b => bodyMatch(c, await bodySig(b).catch(e => (jErr(e,'measure'),null))).catch(e => (jErr(e,'measure'),null));
    const b0 = await measure(start);
    if(b0 != null){
      const bd = await measure(r.blob);
      if(bd == null || bd > bodyGate(c) || bd > b0 + .03) return {blob:null, fd:r.fd, s0, why:'corpul din cadrul de final nu a putut fi confirmat'};
    }
  }
  return {blob:r.blob, fd:r.fd, s0};
}
const vidReady = () => S.vid !== 'off' && S.imgProv === 'worker' && S.rw === 'on' && rwDirect();
const VID_ASK = /(?<!\p{L})(video(clip)?(ul|uri)?|filmule[țt]\p{L}*|clip(ul|uleț)?|filmeaz[ăa](-?te)?|filmat|să\s+te\s+văd\s+mișc)(?!\p{L})/iu;
const vidAsked = t => VID_ASK.test(String(t || '')) && !/\b(apel|sun[aăi]?|să\s+te\s+sun|pe\s+video|video\s*call)\b/i.test(String(t || ''));
const VID_GENERIC = ['she looks into the camera, smiles warmly, tilts her head and brushes a strand of hair back with her hand',
  'she laughs softly, glances away and back at the camera, then relaxes her shoulders and smiles',
  'she waves at the camera with a playful smile, then rests her chin on her hand',
  'she adjusts her position, runs a hand through her hair, looks at the camera and gives a small wink',
  'she sways gently as if to music she hears, smiling and moving her head to the rhythm'];
function vidRule(c, u){
  if(!vidReady() || !canRequestPhoto(c) || duoOn(c)) return '';
  return `- Poți trimite și un VIDEO scurt (${S.vidS === 'auto' ? `4–${vidMaxSec(vidFid())} secunde, în funcție de acțiune` : vidSec() + ' secunde'}, fără sunet, filmat cu telefonul) ${S.vid === 'on' ? `când ${u} îți cere unul sau când vrei tu să-i arăți ceva în mișcare (cum dansezi, cum îți bei cafeaua, cum te aranjezi, un salut)` : `doar când ${u} îți cere unul`}. Atunci încheie mesajul cu acțiunea *îți trimite un video* și, pe rândul următor, scrie în engleză: [video: cadrul de început descris ca o poză (framing, where you are, your position, what you wear, light) | ce faci, mișcări firești și continue, 1–3 acțiuni legate după complexitatea cererii]. Nu trimite în același mesaj și poză, și video.\n`;
}
const videoChats = new Map();
async function runChatVideo(c, ch, m, fn){
  if(m.vidPending) return;
  const key = chatKey(c.id, ch.tid);
  if(videoChats.has(key)) return toast('Așteaptă clipul în lucru pentru această conversație.');
  videoChats.set(key, ch);
  m.vidPending = Date.now(); delete m.vidErr;
  try{
    await saveChat(c, ch); if(chat === ch) renderMsgs();
    return await jobRun(`video-ul de la ${c.name}`, async () => {
      try{ return await fn(); }
      catch(e){
        if(e.videoTerminal) delete m.vidJob;
        m.vidErr = String(e.message || e).slice(0, 160);
        toast('🎬 ' + m.vidErr, 5000); return false;
      }
    });
  }finally{
    delete m.vidPending; delete m.vidStage;
    try{ await saveChat(c, ch); }finally{ videoChats.delete(key); if(chat === ch) renderMsgs(); }
  }
}
async function submitChatVideo(c, ch, m, task, details){
  m.vidJob = {id:task.taskUUID, ...details};
  await saveChat(c, ch);
  return rwVideo(task, null);
}
function videoCost(c, x, estimate){
  const cost = Number.isFinite(+x.cost) && x.cost != null && +x.cost >= 0 ? +x.cost : estimate;
  if(cost > 0 && cost < 5){
    const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings();
    addUsage(c.id, cost, 'img', null, 'video');
  }
  return cost;
}
async function storeChatVideo(c, ch, m, result, check, motion, cost){
  const old = m.vid;
  if(old && (!result.v || check?.ok !== true || (m.vidChk?.ok === true && !vidImproved(check, m.vidChk)))){
    delete m.vidJob;
    m.vidErr = 'Clipul anterior a fost păstrat. Varianta nouă nu a putut fi confirmată ca îmbunătățire.';
    toast(m.vidErr, 5000);
    return false;
  }
  if(ch.dead || !ch.msgs.includes(m)) return false;
  m.vid = result.v ? await saveImg(result.v) : 'u:' + result.u;
  if(result.v) delete m.vidUrl; else m.vidUrl = result.u;
  m.vidPoster = m.vidPoster || m.img;
  if(m.vidJob?.request != null) m.vidRequest = m.vidJob.request;
  m.vidMv = motion; m.vidSec = m.vidJob?.sec ?? m.vidSec; m.vidChk = check; m.vidCost = Math.round(cost * 1e5) / 1e5;
  delete m.vidJob;
  await saveChat(c, ch);
  if(old && old !== m.vid && !old.startsWith('u:')) delImg(old).catch(e => jErr(e,'storeChatVideo'));
  return true;
}
async function recoverChatVideo(c, ch, m){
  if(!m.vidJob || !rwDirect()) return toast('Recuperarea necesită cheia Runware în Taifas.');
  return runChatVideo(c, ch, m, async () => {
    const j = m.vidJob;
    m.vidStage = 'recuperare'; if(chat === ch) renderMsgs();
    const x = j.result || await rwVideo({taskUUID:j.id}, null, true, true);
    if(!x){ m.vidErr = 'Clipul nu este disponibil încă în Runware. Încearcă din nou mai târziu.'; toast(m.vidErr); return false; }
    const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL;
    if(!u) throw new Error('Runware nu a întors fișierul video.');
    const cost = await recordChatVideoCost(c, ch, m, x, j.estimate);
    const v = await vidFetch(u);
    if(!v) throw new Error('Clipul există în Runware, dar descărcarea nu a reușit. Poți încerca din nou.');
    const start = j.start || await DB.get(m.vidPoster || m.img).catch(e => (jErr(e,'recoverChatVideo'),null));
    const k = await vidCheck(c, v, start, true).catch(e => (jErr(e,'recoverChatVideo'),null));
    return storeChatVideo(c, ch, m, {u,v}, {...k, fid:j.fid, end:j.end, none:k ? 0 : 1}, j.motion, (j.spent || 0) + cost);
  });
}
async function recordChatVideoCost(c, ch, m, x, estimate){
  const j = m.vidJob;
  if(j.cost != null) return j.cost;
  j.result = {videoURL:x.videoURL || x.videoUrl || x.mediaURL || x.outputURL};
  j.cost = videoCost(c, x, estimate);
  await saveChat(c, ch);
  return j.cost;
}
async function askVideo(spont, o = {}){
  const c = cur, ch = chat; if(!c || !ch) return;
  if(!vidReady()){ toast('🎬 Video-urile se fac pe Runware, cu cheia în telefon (Setări → Claude și chei).', 4500); return askPhoto(spont); }
  const nv = ch.nextVid || {}; delete ch.nextVid;
  const fid = vidFid(), q = vidQ(fid);
  const requested = vidRequestedSec(o.request);
  const sec = vidSec(fid, {requested, motion:nv.motion || o.request, spont});
  if(rwCapLeft() < q.usd * sec) return toast('Plafonul Runware nu acoperă clipul ales.', 5000);
  if(!spont) vidQuote(sec, q, requested);
  const n0 = ch.msgs.length;
  await askPhoto(spont, undefined, undefined, {useShot:!!o.useShot, mediaRequest:o.request || ''});   // 13.8: scenariul ales
  const m = ch.msgs.slice(n0).reverse().find(x => x.role === 'ai' && x.img && !x.err && !x.pendingImg);
  if(m) await vidMake(c, ch, m, nv.motion || '', {fid, q, sec, quoted:true, request:o.request || ''});
}
function vidQuote(sec, q, requested){
  const limit = requested != null && requested !== sec ? `Ai cerut ${requested} s. Modul ales permite ${sec} s pentru cererea asta. ` : '';
  toast(limit + `🎬 ${sec} s · estimare pentru randarea video ~${usd(q.usd * sec)}`, 5000);
}
function editVideoSheet(c, ch, m){
  if(!m?.vid || !m.img || busy || m.vidPending) return;
  if(m.vidJob) return recoverChatVideo(c, ch, m);
  if(!vidReady()) return toast('Pentru modificarea video-ului, activează Runware în Setări.');
  openSheet(`<h4>Modifică video-ul</h4><div class="pad">
    <label for="veMotion">Ce mișcare vrei în clip?</label>
    <textarea id="veMotion" rows="3" maxlength="400">${esc(m.vidMv || '')}</textarea>
    <p class="hint">Taifas generează o variantă din fotografia de start. Clipul actual rămâne dacă varianta nu trece verificarea.</p>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="veGenerate">Generează varianta</button></div>
  </div>`);
  $('#veGenerate').onclick = () => {
    const motion = $('#veMotion').value.trim();
    if(!motion) return toast('Descrie mișcarea dorită.');
    if(chat !== ch || busy || !ch.msgs.includes(m)) return closeSheet();
    closeSheet();
    vidMake(c, ch, m, motion, {request:motion});
  };
}
async function vidMake(c, ch, m, motion, options = {}){
  if(!vidReady()){ toast('🎬 Video-urile se fac pe Runware, cu cheia în telefon (Setări → Claude și chei).', 4500); return; }
  if(m.vidPending) return;
  if(m.vidJob) return recoverChatVideo(c, ch, m);
  const fid = options.fid ?? vidFid(), q = options.q || vidQ(fid);
  const sec = options.sec ?? vidSec(fid, {motion, previous:m.vidSec});
  if(rwCapLeft() < q.usd * sec){ toast('Plafonul Runware de azi e atins: video-ul, mâine (sau mărește plafonul în Setări → Poze).', 5000); return; }
  if(!options.quoted) vidQuote(sec, q);
  const rules = chatMediaRules(m.scene || motion, options.request ?? m.vidRequest ?? (m.vid ? '' : motion)).text;
  if(fid) return vidMake2(c, ch, m, motion, q, sec, rules, options.request);   // 13.8: Fidelitate 1:1
  return runChatVideo(c, ch, m, async () => {
    const b = await DB.get(m.vidPoster || m.img).catch(e => (jErr(e,'vidMake'),null)); if(!b) throw new Error('Poza de start nu mai există.');
      const mv = String(motion || '').trim().replace(/[.\s]+$/, '') || VID_GENERIC[Math.floor(Math.random() * VID_GENERIC.length)];
      const prompt = chatVideoPrompt(mv, sec, false, rules);
      const task = {taskType:'videoInference', taskUUID:crypto.randomUUID(), model:AV_CLIP_MDL, positivePrompt:prompt, duration:sec, fps:24, numberResults:1, outputType:'URL', outputFormat:'MP4', outputQuality:85,
        includeCost:true, deliveryMethod:'async', inputs:{frameImages:['data:image/jpeg;base64,' + await b64C(await toJpeg(b, 1024, .9))]}, settings:{audio:false, draft:q.draft, promptUpsampling:false}};
      const x = await submitChatVideo(c, ch, m, task, {estimate:q.usd * sec, motion:mv, fid:0, sec, request:options.request});
      const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors video-ul.');
      const cost = await recordChatVideoCost(c, ch, m, x, q.usd * sec);
      const v = await vidFetch(u);
      if(!v) throw new Error('Descărcarea clipului a eșuat. Folosește Recuperează video-ul.');
      const k = await vidCheck(c, v, b, true).catch(e => (jErr(e,'vidMake'),null));
      return storeChatVideo(c, ch, m, {u,v}, {...k, fid:0, none:k ? 0 : 1}, mv, cost);
  });
}
// 13.8 (1)(2): Fidelitate 1:1 — cadrul de final, P-Video-2 cu primul și ultimul cadru, verificarea pe 8 cadre, o refacere
async function vidMake2(c, ch, m, motion, q, sec, rules, request){
  return runChatVideo(c, ch, m, async () => {
    let b = await DB.get(m.vidPoster || m.img).catch(e => (jErr(e,'vidMake2'),null)); if(!b) throw new Error('Poza de start nu mai există.');
    m.vidStage = 'cadrul de final'; if(chat === ch) renderMsgs();
    const ac = new AbortController(); let spent = 0;
      const mv = String(motion || '').trim().replace(/[.\s]+$/, '') || VID_GENERIC[Math.floor(Math.random() * VID_GENERIC.length)];
      const d0 = rwDay().usd;
      // Retușul de start e doar pentru clip și trebuie să păstreze silueta măsurabilă.
      try{ const f0 = (await localFace(b, c)).d;
        if(f0 != null && f0 > fRet() && fdModeNow() === 'a'){ m.vidStage = 'fața din poza de start'; if(chat === ch) renderMsgs();
          if(fixBudget()){
            const R = await retouchBest(c, b, ac.signal, 'ancorat', mv, 'video');
            if(R) addUsage(c.id, imgPrice(), 'img', null, 'video');
            if(R?.used){
              const measure = async image => bodyMatch(c, await bodySig(image).catch(e => (jErr(e,'measure'),null))).catch(e => (jErr(e,'measure'),null));
              const b0 = c.photoFull ? await measure(b) : null;
              const bd = b0 == null ? null : await measure(R.blob);
              if(b0 == null || (bd != null && bd <= b0 + .02 && (b0 > bodyGate(c) || bd <= bodyGate(c)))){
                b = R.blob; m.vidStart = {from:arcSim(f0), to:arcSim(R.d)};
              }
            }
          }
        }
      }catch(e){ if(e.name === 'AbortError') throw e; }
      let end = null; try{ end = await vidEndFrame(c, b, mv, ac.signal, rules); }catch(e){ if(e.name === 'AbortError') throw e; end = {blob:null, why:String(e.message || e).slice(0, 120)}; }
      spent += Math.max(0, rwDay().usd - d0);
      const two = !!(end && end.blob);
      const prompt = chatVideoPrompt(mv, sec, two, rules);
      const one = async () => {
        m.vidStage = 'clipul'; if(chat === ch) renderMsgs();
        const task = await vidTask(VID_P2, prompt, sec, two ? [b, end.blob] : [b], q);
        const x = await submitChatVideo(c, ch, m, task, {estimate:q.usd * sec, motion:mv, fid:1, end:two, spent, sec, request, start:m.vidStart ? b : undefined});
        const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors video-ul.');
        spent += await recordChatVideoCost(c, ch, m, x, q.usd * sec);
        const v = await vidFetch(u);
        m.vidStage = 'verificarea'; if(chat === ch) renderMsgs();
        const k = v ? await vidCheck(c, v, b, true).catch(e => (jErr(e,'one'),null)) : null;
        return {u, v, k};
      };
      let r = await one(), redo = 0;
      if(r.k?.ok === false && rwCapLeft() >= q.usd * sec){
        m.vidStage = 'refacerea (fața a alunecat)'; if(chat === ch) renderMsgs();
        const before = m.vidJob;
        try{ const r2 = await one(); redo = 1; if(vidImproved(r2.k, r.k)) r = r2; }
        catch(e){ if(!e.videoTerminal && m.vidJob !== before) throw e; m.vidJob = before; redo = 1; }
      }
      let rep = 0, repErr = '';
      if(r.k?.ok === false && S.vidRep !== 'off' && rwCapLeft() >= VID_REP_USD * sec){   // 14.0 (5): corectura feței
        m.vidStage = 'corectura feței'; if(chat === ch) renderMsgs();
        const before = m.vidJob;
        try{
          const x = await vidReplace(c, r.u, b, sec, null, async task => {
            const result = await submitChatVideo(c, ch, m, task, {estimate:VID_REP_USD * sec, motion:mv, fid:1, end:two, spent, start:m.vidStart ? b : undefined});
            spent += await recordChatVideoCost(c, ch, m, result, VID_REP_USD * sec);
            return result;
          });
          const v2 = await vidFetch(x.u), k2 = v2 ? await vidCheck(c, v2, b, true).catch(e => (jErr(e,'vidMake2'),null)) : null;
          rep = 1; if(v2 && vidImproved(k2, r.k)){ r = {u:x.u, v:v2, k:k2}; rep = 2; }
        }catch(e){
          if(e.name === 'AbortError' || (!e.videoTerminal && m.vidJob !== before)) throw e;
          m.vidJob = before;
          repErr = String(e.message || e).slice(0, 140);
        }
      }
      if(!r.v) throw new Error('Descărcarea clipului a eșuat. Folosește Recuperează video-ul.');
      const check = {...r.k, fid:1, end:two, redo, rep, none:r.k ? 0 : 1};
      if(repErr) check.repErr = repErr;
      if(m.vidStart){ check.st = m.vidStart; delete m.vidStart; }
      if(!two && end?.why) check.endWhy = end.why;
      return storeChatVideo(c, ch, m, r, check, mv, spent);
  });
}
// 13.8 (2): ce arată video-ul pe el: fața (și corpul), cu ⚠️ dacă n-a trecut nici după refacere
function vidBadge(m){
  const k = m.vidChk; if(!k || k.ok == null || k.face == null) return '🎬 Neverificat';
  return `🎬 ${k.ok === false ? '⚠️ ' : ''}👤${k.face}%${k.body != null ? ' 🧍' + k.body + '%' : ''}`;
}
function vidInfo(m){
  const k = m.vidChk; if(!k) return '';
  const L = [k.fid ? `🎯 Fidelitate verificată: ${k.end ? 'cadrul de start și cel de final, din motorul de identitate' : 'doar cadrul de start' + (k.endWhy ? ' (' + k.endWhy + ')' : '')}` : '💰 Economic: doar cadrul de start'];
  if(k.face != null) L.push(`👤 Fața: ${k.face}% în medie, cel mai slab moment ${k.min}%${k.s0 != null ? `; poza de start ${k.s0}%` : ''} (${k.seen} din ${k.n} cadre cu fața văzută)`);
  if(k.body != null && (k.seenBody == null || k.seenBody >= 3)) L.push(`🧍 Corpul: ${k.body}%${k.b0 != null ? `; poza de start ${k.b0}%` : ''}`);
  else L.push('🧍 Corpul: neverificat pe suficiente cadre.');
  if(k.chestContour){
    const {seen,change} = k.chestContour;
    L.push(change == null ? 'Bust: contur imposibil de comparat în suficiente cadre.' : `Bust: schimbare de contur 2D față de start ${change > 0 ? '+' : ''}${change}% (${seen} cadre comparabile). Volumul și proiecția nu se măsoară din acest scor.`);
  }
  if(k.none) L.push('Verificarea nu a produs un rezultat pentru acest clip.');
  else if(k.why) L.push((k.ok === false ? '⚠️ ' : 'ℹ️ ') + k.why[0].toUpperCase() + k.why.slice(1));
  if(k.st) L.push(`✨ Poza de start retușată întâi: ArcFace ${k.st.from} → ${k.st.to}.`);
  if(k.redo) L.push('🔁 Refăcut automat o dată; a rămas varianta mai apropiată.');
  if(k.rep === 2) L.push('🧬 Fața corectată pe tot clipul (P-Video-Replace).'); else if(k.rep === 1) L.push('🧬 Corectura feței (P-Video-Replace) n-a ieșit mai aproape: a rămas clipul de dinainte.');
  if(k.repErr) L.push('🧬 Corectura n-a mers: ' + k.repErr);
  if(k.j === 'a') L.push('🆔 Judecător: ArcFace (100% = asemănare 0,65 sau peste).');
  if(m.vidSec) L.push(`⏱️ ${m.vidSec} s cerute`);
  if(m.vidCost) L.push(`💲 ${usd4(m.vidCost)}`);
  return L.join('\n');
}
/* 13.8 (3): 🎬 scenarii de zi cu zi. Cadrul (poza de start) + mișcarea; hainele și restul le pune motorul de identitate. */
const VID_SCN = [
  ['💃', 'Dans', 'full-body shot in her living room, standing, casual clothes, warm daylight', 'dancing casually to music she hears, moving her shoulders and arms to the rhythm, turning around once and smiling at the camera'],
  ['☕', 'Cafea', 'waist-up shot, sitting at a cafe table by the window, with a cup of coffee on the table', 'looking up, smiling and nodding to the camera with empty hands'],
  ['🍳', 'Gătit', 'medium shot in her kitchen, standing at the counter while cooking', 'stirring a pot, tasting from a wooden spoon, nodding happily and looking at the camera'],
  ['🪞', 'Oglindă', 'mirror selfie in her bedroom, full body, phone in hand, casual outfit', 'fixing her hair in the mirror, turning slightly to check her outfit, smiling at the phone'],
  ['🌳', 'Parc', 'medium shot walking on a path in a green park on a sunny day', 'walking along the path, looking around at the trees, turning to the camera and waving'],
  ['🏖️', 'Plajă', "standing at the water's edge on a beach, summer dress, sunny day", 'the breeze moving her hair, walking slowly along the shore, laughing and looking at the camera'],
  ['🏋️', 'Sală', 'medium shot at the gym, athletic wear, holding a pair of dumbbells', 'finishing a set with the dumbbells, putting them down, catching her breath and smiling at the camera'],
  ['🌃', 'Ieșire în oraș', 'medium shot on a city street in the evening, dressed up, warm street lights', 'walking towards the camera under the city lights, turning around once and laughing'],
  ['💼', 'Birou', 'waist-up at her desk in a bright office, laptop open', 'typing on the laptop, stretching her arms, looking at the camera and smiling tiredly'],
  ['📖', 'Carte', 'curled up on the couch at home with a book, cozy sweater, soft lamp light', 'turning a page, looking up from the book at the camera and smiling'],
  ['🌧️', 'Fereastră, ploaie', 'by the window on a rainy day, hands relaxed and empty', 'watching the rain, drawing on the foggy glass with a finger, turning to the camera and smiling'],
  ['🚗', 'Mașină', "sitting in the driver's seat of a parked car, daytime, seatbelt on", 'adjusting the mirror, putting on sunglasses, looking at the camera and laughing']];
function vidSheet(){
  const c = cur; if(!c || !chat) return;
  const est = `${vidFid() ? '🎯 Fidelitate verificată' : '💰 Economic'} · ${vidDurationHint()}${S.vidS === 'auto' ? '' : ' · ~' + usd(vidCost())}${vidFid() ? ' + cadrul de final' : ''}`;
  openSheet(`<h4>🎬 Video de la ${esc(c.name)}<small style="display:block;font-weight:400;opacity:.75">${esc(est)}</small></h4>
    <div class="vscn">${VID_SCN.map((x, i) => `<button class="opt" data-i="${i}"><i>${x[0]}</i>${esc(x[1])}</button>`).join('')}</div>
    <button class="opt" id="vsOwn"><i>✍️</i>Scrie tu scenariul</button><button class="opt" id="vsFree"><i>✨</i>Las-o pe ea să aleagă</button>`);
  $$('.sheet .vscn .opt').forEach(b => b.onclick = () => { closeSheet(); const x = VID_SCN[+b.dataset.i]; vidGo(x[2], x[3]); });
  $('#vsFree').onclick = () => { closeSheet(); chat.nextVid = {mid:'', motion:''}; askVideo(false); };
  $('#vsOwn').onclick = () => { closeSheet(); vidOwn(); };
}
function vidGo(frame, motion, request){ if(!chat) return; chat.nextShot = {t:frame, mid:''}; chat.nextVid = {mid:'', motion}; askVideo(false, {useShot:true, request}); }
function vidOwn(){
  openSheet(`<h4>✍️ Scenariul tău</h4><div class="pad"><textarea id="vsTxt" rows="3" maxlength="400" placeholder="Unde e, ce face în cele câteva secunde: ex. în bucătărie, face o cafea, se întoarce spre tine și râde"></textarea>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="vsOk">🎬 Filmează</button></div></div>`);
  $('#vsOk').onclick = async () => { const ro = $('#vsTxt').value.trim(); if(ro.length < 4){ toast('Scrie pe scurt ce face.'); return; } closeSheet(); toast('🎬 Pregătesc scenariul…'); const active = chat; const p = await vidPlan(cur, ro); if(chat === active) vidGo(p.frame, p.motion, ro); };
}
// scenariul scris de tine → cadrul de start și mișcarea, în engleză, mișcări de zi cu zi
async function vidPlan(c, ro){
  if(aiReady()) try{
    const j = await crAskJSON('You turn short Romanian video ideas into English for a video generator. Everyday, natural, non-explicit motion only. Answer with JSON only.',
`Idea (Romanian): "${ro}"
Return JSON: {"frame":"the first frame described as a photo: framing (selfie / waist-up / full body), where she is, her position, what she wears, light; 25-50 words","motion":"what she does in the few seconds, 2-3 connected natural actions, 15-35 words"}`, 500);
    const f = String(j.frame || '').trim(), mv = String(j.motion || '').trim();
    if(f && mv) return {frame:f.slice(0, 600), motion:mv.slice(0, 400)};
  }catch(e){jErr(e,'vidPlan');}
  return {frame:ro, motion:ro};
}
const vidUrls = new Map(); let vidIO = null;
async function vidHydrate(root = document){
  if(!vidIO && 'IntersectionObserver' in window) vidIO = new IntersectionObserver(es => { for(const e of es){ const v = e.target; if(e.isIntersecting && e.intersectionRatio >= .5) v.play().catch(e => jErr(e,'vidHydrate')); else v.pause(); } }, {threshold:[0, .5, 1]});
  for(const v of root.querySelectorAll('video.pvid[data-vk]')){
    const k = v.dataset.vk; v.removeAttribute('data-vk');
    let u = vidUrls.get(k); if(!u){ if(/^u:/.test(k)) u = k.slice(2); else { const b = await DB.get(k).catch(e => (jErr(e,'vidHydrate'),null)); if(!b) continue; u = URL.createObjectURL(b); } vidUrls.set(k, u); }
    v.muted = true; v.src = u; v.dataset.v = k;
    v.addEventListener('loadeddata', () => v.classList.add('on'), {once:true});
    v.addEventListener('click', e => { e.stopPropagation(); vidFull(k); });
    if(vidIO) vidIO.observe(v); else v.play().catch(e => jErr(e,'vidHydrate'));
  }
}
function vidFull(k){
  const u = vidUrls.get(k); if(!u) return;
  const o = document.createElement('div'); o.className = 'vfull';
  o.innerHTML = `<video src="${u}" autoplay loop muted playsinline></video><button type="button" class="vfx" aria-label="Închide">✕</button><button type="button" class="vfs">💾 Salvează</button>`;
  const close = () => { o.remove(); }; o.querySelector('.vfx').onclick = close; o.querySelector('video').onclick = close;
  o.querySelector('.vfs').onclick = e => { e.stopPropagation(); vidSave(k); };
  document.body.appendChild(o);
}
async function vidSave(k){
  let b = /^u:/.test(k) ? await fetch(k.slice(2)).then(r => r.ok ? r.blob() : null).catch(e => (jErr(e,'vidSave'),null)) : await DB.get(k).catch(e => (jErr(e,'vidSave'),null));
  if(!b){ toast(/^u:/.test(k) ? 'Video-ul e doar la Runware și nu se poate descărca acum.' : 'Video-ul nu mai există.'); return; }
  download(b, `Taifas-${String((cur && cur.name) || 'video').replace(/[^\p{L}\p{N}]+/gu, '-')}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.mp4`);
  toast('Video-ul se salvează în Descărcări.');
}
async function avClipOne(c, k, signal){
  const src = c.avs && c.avs[k]; if(!src) return false;
  const b = await DB.get(src); if(!b) return false;
  const q = AV_CLIP_Q[S.avClipQ] || AV_CLIP_Q.clar;
  const prompt = `The same person as in the image, a natural live-photo moment: breathing gently, blinking naturally, a slight natural head movement${AV_MOTION[k] ? ', ' + AV_MOTION[k] : ''}. Static camera, the same framing, light, clothes and background; keep the face exactly the same. No talking, no text.`;
  const task = {taskType:'videoInference', taskUUID:crypto.randomUUID(), model:AV_CLIP_MDL, positivePrompt:prompt, duration:AV_CLIP_S, fps:24, numberResults:1, outputType:'URL', outputFormat:'MP4', outputQuality:85,
    includeCost:true, deliveryMethod:'async', inputs:{frameImages:['data:image/jpeg;base64,' + await b64C(await toJpeg(b, 1024, .9))]}, settings:{audio:false, draft:q.draft, promptUpsampling:false}};
  const x = await rwVideo(task, signal);
  const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors clipul.');
  const cost = +x.cost > 0 ? +x.cost : q.usd * AV_CLIP_S;
  if(cost < 5){ const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; day.n++; saveSettings(); addUsage(c.id, cost, 'img', null, 'avatar'); }
  let clip = {src, url:u, at:Date.now()};
  try{ const r = await fetch(u); if(r.ok){ let v = await r.blob(); if(v.size > 1000){ if(!/^video\//.test(v.type)) v = new Blob([v], {type:'video/mp4'}); clip = {src, k:await saveImg(v), at:Date.now()}; } } }catch(e){jErr(e,'avClipOne');}   // în telefon (merge și fără rețea); altfel rămâne adresa
  if(c.avs[k] !== src){ if(clip.k) delImg(clip.k).catch(e => jErr(e,'avClipOne')); return false; }   // varianta s-a refăcut între timp
  const old = c.avClips && c.avClips[k]; c.avClips = {...(c.avClips || {}), [k]:clip}; if(old && old.k) delImg(old.k).catch(e => jErr(e,'avClipOne'));
  delete c.avClipWk; await saveChars(); return true;
}
let avClipBusy = null;
async function avClipsGen(c, all){
  if(avClipBusy){ toast('Se fac deja clipurile' + (charById(avClipBusy) ? ' pentru ' + charById(avClipBusy).name : '') + '.'); return; }
  if(!(S.rw === 'on' && S.imgProv === 'worker' && rwReady())){ toast('Clipurile se fac pe Runware: pornește-l în Setări → Poze.', 4500); return; }
  const ks = AV_V.map(v => v[0]).filter(k => c.avs && c.avs[k] && (all || !avClipOf(c, k)));
  if(!ks.length){ toast('Toate clipurile sunt gata.'); return; }
  avClipBusy = c.id; let ok = 0; const d0 = rwDay().usd;
  const btn = () => $('#avClipGo');
  try{
    for(const k of ks){
      if(rwCapLeft() < avClipPer()){ toast('Plafonul Runware de azi e atins: restul clipurilor, mâine (sau mărește plafonul în Setări).', 5000); break; }
      if(btn()){ btn().disabled = true; btn().innerHTML = `<span class="spin"></span> ${ok}/${ks.length}`; }
      try{ if(await avClipOne(c, k)) ok++; }
      catch(e){ if(e.wk){ c.avClipWk = 1; await saveChars(); toast('🎬 ' + e.message, 6000); break; } toast('Un clip n-a mers: ' + e.message, 4000); if(/credit|balance/i.test(e.message)) break; }
    }
  } finally { avClipBusy = null; }
  const spent = rwDay().usd - d0;
  if(ok) toast(`🎬 ${ok} ${ok === 1 ? 'clip gata' : 'clipuri gata'}${spent > 0 ? ' · ' + usd(spent) : ''}.`, 4500);
  avRefresh(c);
}
// varianta de acum se schimbă singură (momentul zilei, dispoziția), fără să redeschizi ceva
const avLast = new Map();
function avTick(){
  if(document.hidden) return;
  for(const c of chars){ if(!c.avLive || !c.avs) continue; const k = avKeyNow(c); if(avLast.has(c.id) && avLast.get(c.id) !== k) avSoft(c); avLast.set(c.id, k); }
  for(const v of [...avSeen]) if(!v.isConnected){ avSeen.delete(v); avPlaying.delete(v); if(avIO) avIO.unobserve(v); }
}
function avSoft(c){
  if(!$('#vHome').hidden) renderHome();
  if(profIs(c) && !$('#vProf').hidden) drawAv(c);
  if(cur === c && $('#chAv')){ $('#chAv').outerHTML = avatarHTML(cur, 'av" id="chAv'); hydrate(document); }
}
setInterval(avTick, 60e3);

