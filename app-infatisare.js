/* Taifas 17.57 — cum arată personajul: știe și el, și reperele sunt puse la probă lângă poza de profil.
   Până acum: (1) personajul știa cum arată doar din textul scris în fișă, nu din poză; în grup nu știa nimeni;
   (2) un reper intra în fișă doar după față: unul cu părul drept la o femeie cu păr creț trecea; la fel poza din chat.
   Acum:
   – c.infat: înfățișarea citită din poza de profil, o dată pe poză; ajunge la personaj (privat, grup, apel) și la cererile de poze;
   – refExam: fiecare reper e pus lângă profil: păr, ochi, ten, vârstă, ochelari, față, corp, claritate; cel greșit nu se folosește și se
     reface o dată cu corecția scrisă;
   – pairPick: la pozele din chat se cer două variante odată și rămâne cea mai apropiată, măsurată în telefon.
   Corpul se descrie doar la personajele clar adulte (aceeași verificare ca la poze). */
const INF_V = 1, infKey = c => [c.photo || '', bodySeenOf(c) === 'full' ? '' : c.photoFull || ''].join('|');
const infOk = c => !!(c && c.infat && c.infat.v === INF_V && c.infat.k === infKey(c) && c.infat.t);
const INF_RO = {bust:['', 'mic', 'mediu', 'mare', 'foarte mare', 'extrem de mare'], hips:['', 'înguste', 'destul de înguste', 'obișnuite', 'late', 'foarte late'], build:['', 'foarte slabă', 'suplă', 'obișnuită', 'plină', 'grasă, corpolentă']};
const infGrown = c => !looksYoung(c) && clearlyAdultCharacter(c);
const infFace = c => c && c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null;
// părul, cu cuvintele cererii de poză (din înfățișare, altfel din trăsăturile citite la profil)
function infHairEn(c){
  if(infOk(c) && c.infat.en && c.infat.en.hair) return c.infat.en.hair; const m = String(infFace(c) && infFace(c).phys || '').match(/(?:^|; )hair: ([^;]+)/); return m ? m[1].trim().slice(0, 200) : '';
}
const infJobs = new Map(), infMiss = new Map();
async function infRead(c, force){
  if(!c || !c.photo) return null; if(!force && infOk(c)) return c.infat; if(!aiReady()) return null; if(infJobs.has(c.id)) return infJobs.get(c.id);
  const key = infKey(c), job = (async () => {
    const full = await DB.get(c.photo); if(!full) return null; if(!infFace(c)) await identityOf(c).catch(e => jErr(e, 'infRead')); await ageLook(c).catch(e => jErr(e, 'infRead'));
    const grown = infGrown(c), P = grown && physRefOk(c) ? c.physRef : null, fb = infFace(c), age = requestAge(c, fb), images = [await blobToB64(await toJpeg(full, 1280, .88))];
    const fc = await cropFace(full, await profFaceBox(c, full).catch(e => (jErr(e, 'infRead'), null))).catch(e => (jErr(e, 'infRead'), null)); if(fc) images.push(await blobToB64(await toJpeg(fc, 768, .9)));
    const body = grown && c.photoFull && c.photoFull !== c.photo && bodySeenOf(c) !== 'full' ? await DB.get(c.photoFull).catch(e => (jErr(e, 'infRead'), null)) : null; if(body) images.push(await blobToB64(await toJpeg(body, 1024, .86)));
    const lv = P ? ['bust', 'hips', 'build'].filter(k => P.v[k]).map(k => ({bust:'bust ', hips:'șolduri ', build:'siluetă '}[k]) + INF_RO[k][P.v[k]]).join(', ') : '';
    const ask = grown => evalJSON('Descrii exact cum arată un personaj de ficțiune din poza lui de profil, ca să știe și el cum arată. Constați, nu înfrumusețezi și nu jignești. Răspunzi DOAR cu JSON valid.', [{role:'user', images:grown || !body ? images : images.slice(0, -1), text:
`Imaginea 1 e poza de profil a personajului ${c.name}.${fc ? ' Imaginea 2 e fața din aceeași poză, mărită.' : ''}${body && grown ? ` Imaginea ${images.length} e poza lui întreagă, pentru corp.` : ''}${age ? ` Vârsta din fișă: ${String(age).replace(/\D+.*/, '')} ani.` : ''}${fb && fb.phys ? `\nCitit deja din poză, în engleză: ${fb.phys.slice(0, 900)}${(fb.marks || []).length ? '; marks: ' + fb.marks.join('; ') : ''}${fb.glasses ? '; glasses: ' + fb.glasses : ''}` : ''}${lv && grown ? `\nMăsurat deja, nu contrazice: ${lv}.` : ''}
Scrie în română, cu diacritice, propoziții scurte la persoana a doua („ai”, „ești”, „pari”), doar ce se vede:
- "par": culoarea, firele albe, lungimea, dacă e drept, ondulat, creț sau foarte creț, volumul, cum îl porți;
- "fata": forma feței, ochii (culoare, formă), sprâncenele, nasul, buzele, tenul, ridurile sau pistruii;
- "varsta": ce vârstă pari și din ce se vede;${grown ? `
- "corp": înălțimea aparentă, silueta, umerii, bustul (mic, mediu, mare, foarte mare), talia, burta, șoldurile, brațele, picioarele. Direct și neutru, fără nimic sexual;` : ''}
- "semne": alunițe, cicatrici, tatuaje, piercing, gropițe, cu locul lor ("" dacă nu sunt);
- "ochelari": cum sunt ("" dacă nu porți);
- "haine": hainele din poză, pe scurt; așa te îmbraci de obicei;
- "stii": 2-3 lucruri practice pe care un om care arată așa le știe despre el din viața de zi cu zi (cum își prinde sau își vopsește părul, ce haine îi vin bine${grown ? ' sau greu, ce simte la mers, la spate, la scări' : ''}, cum îl văd ceilalți), fără dramatism;
- "scurt": totul într-o singură descriere la persoana a treia, max 24 de cuvinte${grown ? '' : ', fără corp'};
- "en": în engleză, pentru verificarea pozelor: "hair" (exact color, length, texture straight/wavy/curly/coily, volume, parting, fringe), "eyes" (color, shape), "skin" (tone).
JSON: {"par":"","fata":"","varsta":"",${grown ? '"corp":"",' : ''}"semne":"","ochelari":"","haine":"","stii":["",""],"scurt":"","en":{"hair":"","eyes":"","skin":""}}`}], {max:1600, cid:c.id, aux:true, tag:'profil'}, x => x && String(x.par || x.fata || '').trim().length > 5);
    let grownT = grown; const j = await ask(grown).catch(e => { if(!e.refusal || !grown) throw e; grownT = false; return ask(false); });   // 17.58: la refuz se citesc doar părul, fața, vârsta și hainele
    if(!c.photo || infKey(c) !== key) return null; const s = (x, n) => faraLiniute(String(x || '')).replace(/\s+/g, ' ').trim().slice(0, n), row = (l, x) => x ? `${l}: ${x.replace(/[.;,\s]+$/, '')}.` : '', st = (Array.isArray(j.stii) ? j.stii : [j.stii]).map(x => s(x, 160).replace(/[.;\s]+$/, '')).filter(Boolean).slice(0, 3);
    const t = [row('Părul', s(j.par, 320)), row('Fața', s(j.fata, 420)), row('Vârsta', s(j.varsta, 200)), grownT ? row('Corpul', s(j.corp, 420)) : lv ? row('Corpul', lv) : '', row('Semne', s(j.semne, 240)), row('Ochelari', s(j.ochelari, 120)), row('Haine', s(j.haine, 240)), row('Din viața de zi cu zi', st.join('; '))].filter(Boolean).join('\n');
    c.infat = {v:INF_V, k:key, t, s:s(j.scurt, 200).replace(/[.\s]+$/, ''), en:{hair:s(j.en && j.en.hair, 200), eyes:s(j.en && j.en.eyes, 80), skin:s(j.en && j.en.skin, 80)}, at:Date.now()}; await saveChars(); return c.infat;
  })().catch(e => { infMiss.set(c.id + key, Date.now()); if(e.refusal){ c.infNo = {k:key, at:Date.now()}; saveChars(); } throw e; }).finally(() => infJobs.delete(c.id));
  infJobs.set(c.id, job); return job;
}
/* În fundal, unul câte unul: la deschiderea conversației și, în grup, pentru cei din rundă. */
let infLine = Promise.resolve();
function infEnsure(c){
  if(!c) return; if(duoOn(c)){ infEnsure(duoA0(c) === c ? {...c, duo:null, __real:c} : duoA0(c)); infEnsure(duoB(c)); return; } const x = c.__real || c;
  if(!x.photo || infOk(x) || x.infNo && x.infNo.k === infKey(x) && Date.now() - x.infNo.at < PHYS_NO || !aiReady() || (typeof call !== 'undefined' && call) || Date.now() - (infMiss.get(x.id + infKey(x)) || 0) < 6 * 36e5 || infJobs.has(x.id)) return;
  infMiss.set(x.id + infKey(x), Date.now()); infLine = infLine.then(() => infRead(x)).catch(e => jErr(e, 'infEnsure'));
}
/* Textul pentru personaj. Fără înfățișarea citită rămân trăsăturile din profil, cum le știe aplicația deja. */
function infText(c){
  if(infOk(c)) return c.infat.t; const fb = infFace(c), P = infGrown(c) && physRefOk(c) ? c.physRef : null; if(!fb || !fb.phys) return ''; const phys = infGrown(c) ? fb.phys : fb.phys.replace(/;?\s*body: [^;]+/, '');
  return `Citit din poză, în engleză: ${phys}${(fb.marks || []).length ? '; semne: ' + fb.marks.join('; ') : ''}${fb.glasses ? '; ochelari: ' + fb.glasses : ''}${P ? ['bust', 'hips', 'build'].filter(k => P.v[k]).map(k => '; ' + ({bust:'bust ', hips:'șolduri ', build:'siluetă '}[k]) + INF_RO[k][P.v[k]]).join('') : ''}.`;
}
function infBlock(c, u){
  const t = infText(c), own = String(c.aspect || '').trim(); if(!t) return own ? `## Cum arăți\nAceasta e înfățișarea ta exactă. Când te descrii sau descrii ce porți, rămâi fidel ei.\n${own}` : '';
  return `## Cum arăți
Așa ești în poza ta de profil, pe care ${u} o vede. E corpul tău, cu el trăiești.
${t}${own ? `\nScris în fișă: ${own.slice(0, 1200)}${infOk(c) && !c.infat.own ? '\nUnde fișa se bate cap în cap cu poza, contează poza.' : ''}` : ''}
- Știi cum arăți, ca orice om care se vede zilnic în oglindă. Când vine vorba de înfățișare, haine, vârstă, un compliment, o poză, o întâlnire sau ce poți face cu corpul tău, răspunzi după cum arăți cu adevărat, cu părerea ta despre asta: mândrie, umor, jenă sau împăcare, după firea ta.
- Nu te prezinți altfel decât ești: nici mai ${age40(c) ? 'tânăr(ă)' : 'în vârstă'}, nici cu alt păr, nici cu alt corp. Dacă ${u} remarcă ceva care chiar se vede, știi despre ce vorbește; dacă spune ceva ce nu se potrivește, îl corectezi firesc.
- Nu te descrii din senin și nu aduci vorba de înfățișare dacă nu se leagă.`;
}
const age40 = c => { const a = parseInt(requestAge(c, infFace(c)) || (c.physRef && c.physRef.age) || 0, 10); return a >= 40; };
const infShort = c => infOk(c) && c.infat.s ? c.infat.s : '';
/* „Cum arată”: ce știe despre el, corectat de tine. */
function infSheet(c){
  const x = infOk(c) ? c.infat : null;
  openSheet(`<h4>🪞 Cum știe că arată ${esc(c.name)}</h4><div class="pad infs"><p class="hint">${x ? 'Citit din poza de profil. Personajul ține cont de asta în conversații, iar pozele se verifică după ea. Poți corecta.' : 'Se citește singur din poza de profil când îi scrii. Îl poți citi și acum.'}</p>
    <textarea id="infT" rows="${x ? 8 : 5}" maxlength="2600" aria-label="Cum arată" placeholder="Părul, fața, vârsta, corpul, hainele…">${esc(x ? x.t : '')}</textarea>
    <label for="infS">Pe scurt, cum îl văd ceilalți din grup</label><input id="infS" maxlength="200" value="${esc(x ? x.s : '')}">
    <div id="infBody">${bodyOwnHTML(c)}</div>
    <div class="btns"><button class="btn" id="infGo" ${c.photo ? '' : 'disabled'}>${x ? 'Citește din nou poza' : 'Citește poza'}</button><button class="btn pri" id="infOkB">Salvează</button></div></div>`);
  $('#infGo').onclick = async e => { const b = e.currentTarget; if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; } b.disabled = true; b.textContent = 'Citesc poza…'; const old = c.infat; try{ const r = await infRead(c, true); if(!r) throw new Error('poza de profil nu se poate citi'); if(b.isConnected){ closeSheet(); infSheet(c); } }catch(x2){ jErr(x2, 'infSheet'); c.infat = old; toast('Nu a reușit: ' + String(x2.message || x2).slice(0, 160), 5000); if(b.isConnected){ b.disabled = false; b.textContent = 'Reîncearcă'; } } };
  $('#infOkB').onclick = async () => { bodyOwnSave(c, $('#infBody')); const t = $('#infT').value.trim(), s = $('#infS').value.replace(/\s+/g, ' ').trim(); if(!t) delete c.infat; else c.infat = {v:INF_V, k:infKey(c), t, s, en:(c.infat && c.infat.en) || {}, at:Date.now(), own:true}; await saveChars(); closeSheet(); toast('✓ Știe de la mesajul următor.', 2600); };
}

/* ═════════ examenul reperelor ═════════ */
const EX_TRIES = 2;   // un unghi se reface de cel mult atâtea ori din cauza examenului
/* 17.70: examinatorul dă o părere, telefonul măsoară. Caz real: șase repere cu aceeași coadă împletită, aceeași nuanță (măsurat: 20–25°, luminozitate
   0,23–0,28) și fața la 84–100 din 100; patru au fost scoase pentru „alt păr, altă vârstă”, două identice au trecut. Acum:
   – altă coafură, altă textură, fire albe apărute: contează, ca înainte;
   – altă nuanță: doar dacă o arată și măsurătoarea (hairGap);
   – altă vârstă: de la 15 ani diferență; între 9 și 15, doar dacă o confirmă și vârsta măsurată în telefon.
   Ce nu se confirmă rămâne o notă pe reper, care se folosește. */
const EX_V = 2;
async function exAge(c, blob){   // cu câți ani pare mai în vârstă decât în profil, măsurat în telefon; null = nu se poate
  try{ const f = firW ? null : await faceApi(), ref = c.ageLook && c.ageLook.k === c.photo && Number.isFinite(c.ageLook.a) ? c.ageLook.a : await ageOne(f, await DB.get(c.photo), false), a = await ageOne(f, blob, false); return a == null || ref == null ? null : a - ref; }catch(e){ jErr(e, 'exAge'); return null; }
}
async function exWeigh(c, r){   // → {bad, soft}
  const bad = r.bad.slice(), soft = []; if(r.kind !== 'face') return {bad, soft};
  if(r.shade && !bad.includes(EX_SAY.hair)){ const g = await hairGap(c, r.b, ''); if(g != null && Math.abs(g) >= HAIR_GAP) bad.unshift(EX_SAY.hair); else soft.push('nuanța părului, puțin'); }
  if(r.years != null){ const y = Math.abs(r.years), turn = /^(?:down|low|side2?)$/.test(r.slot) ? 4 : 0;   // capul plecat și profilul adâncesc ridurile
    if(y >= 15 + turn) bad.push(EX_SAY.age); else if(y >= 9 + turn){ const d = await exAge(c, r.b); if(d != null && Math.abs(d) >= 5 && Math.sign(d) === Math.sign(r.years)) bad.push(EX_SAY.age); else soft.push(r.years > 0 ? 'pare puțin mai în vârstă' : 'pare puțin mai tânără'); } }
  return {bad, soft};
}
/* Reperele scoase de regula veche se judecă din nou: o întrebare pentru toate, nicio imagine nouă. */
function exAgain(c){
  let n = 0; for(const x of sheetOf(c)) if(x.exBad && x.exV !== EX_V && !x.okU){ delete x.exBad; delete x.ex; delete x.exSw; delete x.exBad2; n++; const m = c.refEx && c.refEx.v; if(m) delete m['face:' + x.ang]; }
  if(n) delete c.refSet; return n;
}
const exMap = c => { const k = kitKey(c) + '|' + bodyVer(c); if(!c.refEx || c.refEx.k !== k) c.refEx = {k, v:{}}; return c.refEx.v; };
const exFix = (c, kind, slot) => { const x = c && c.refEx && c.refEx.k === kitKey(c) + '|' + bodyVer(c) ? c.refEx.v[kind + ':' + slot] : null; return x && x.fix ? ' Most important, the previous attempt got this wrong: ' + x.fix : ''; };
const exHair = c => { const h = infHairEn(c); return h ? ` The hair is exactly this: ${h.replace(/[.\s]+$/, '')}.` : ''; };
const EX_SAY = {hair:'alt păr', skin:'alt ten', eyes:'alți ochi', age:'altă vârstă', glasses:'ochelari diferiți', face:'altă față', marks:'semne diferite', bust:'alt bust', build:'altă siluetă', hips:'alte șolduri'};
async function exGrid(blobs, w, h){   // reperele, numerotate, pe o singură imagine
  const n = blobs.length, cols = n <= 2 ? n : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), cv = document.createElement('canvas'); cv.width = cols * w; cv.height = rows * h; const g = cv.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, cv.width, cv.height);
  for(let i = 0; i < n; i++){ const u = URL.createObjectURL(blobs[i]); try{ const im = await loadImgEl(u), s = Math.min(w / im.naturalWidth, h / im.naturalHeight), x = i % cols * w, y = Math.floor(i / cols) * h, dw = im.naturalWidth * s, dh = im.naturalHeight * s; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.fillStyle = '#000'; g.fillRect(x, y, 54, 54); g.fillStyle = '#fff'; g.font = 'bold 38px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(String(i + 1), x + 27, y + 29); } finally { URL.revokeObjectURL(u); } }
  return new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
}
async function exAsk(c, kind, list, signal){
  const base = await DB.get(kind === 'face' ? c.photo : (['hips', 'full'].includes(bodySeenOf(c)) || !c.photoFull ? c.photo : c.photoFull)); if(!base) return null;
  const head = kind === 'face' ? await canonicalSceneHead(c, base, null, {k:'mid'}, 0, true).catch(e => (jErr(e, 'exAsk'), base)) : base;
  const images = [await blobToB64(await toJpeg(head || base, 1024, .9)), await blobToB64(await exGrid(list.map(x => x.b), kind === 'face' ? 480 : 400, 640))], hair = infHairEn(c);
  const j = await evalJSON('You compare generated reference pictures of a person with the real one, for an image pipeline that must keep her or him identical. Be precise and fair. Answer with JSON only.', [{role:'user', images, text:
`Image 1 is the REAL person${kind === 'face' ? '' : ' (body reference)'}. Image 2 is a sheet with ${list.length} numbered generated ${kind === 'face' ? 'portraits' : 'full-body pictures'} that must show the same person: ${list.map((x, i) => `${i + 1} = ${kind === 'face' ? SHEET_VIEWS[x.slot] || x.slot : BSHEET_VIEWS[x.slot] || x.slot}`).join('; ')}.${hair ? ` Her or his hair, as described from the real photo: ${hair}.` : ''}
Compare every number with image 1. Pose, head angle, expression, background and light are SUPPOSED to differ and never count; warm or dim light is not another skin or hair colour. Report a difference only when it is definite and a friend would notice it.
For each number give:
"hair": "same", "shade" (the same hair and hairstyle, only its colour looks lighter, darker or redder) or "different" (another length, texture or hairstyle, clearly more or less grey, fringe added or missing; hair falling differently because the head is turned is "same"); "skin": "same" or "different" (tone, clearly smoothed or more wrinkled skin counts under age); "eyes": "same" or "different" colour or shape, "hidden" if not visible; "age": the apparent age of this picture in years, as a number (a serious face, a lowered head or side light deepens lines without adding years); "glasses": "same" or "different" (added, missing or another frame); "face": "same" or "different" person${kind === 'face' ? '' : `; "bust", "build", "hips": "same", "smaller"/"slimmer"/"narrower", "larger"/"heavier"/"wider", or "hidden", relative to the head size and under the clothes`};
"flaw": a real defect in Romanian, max 8 words (blurred face, distorted eyes or teeth, extra limb, cropped body), "" if none;
"fix": if anything differs, one short English instruction that names the exact correct look from image 1 (e.g. "the hair is tightly curly, dark brown with grey at the temples, chin-length"), "" if nothing differs.
Judge all the numbers by the same measure: if several show the same hair, they get the same answer.
JSON: {"age1":apparent age of the person in image 1, as a number,"items":[{"n":1,"hair":"","skin":"","eyes":"","age":0,"glasses":"","face":""${kind === 'face' ? '' : ',"bust":"","build":"","hips":""'},"flaw":"","fix":""}]}`}], {max:500 + list.length * 160, signal, cid:c.id, aux:true, tag:'profil'}, x => x && Array.isArray(x.items) && x.items.length > 0);
  const yn = x => String(x || '').trim().toLowerCase();
  return list.map((x, i) => { const r = j.items.find(y => Math.round(+(y && y.n)) === i + 1); if(!r) return null; const bad = ['hair', 'skin', 'eyes', 'glasses', 'face'].filter(k => yn(r[k]) === 'different'); const a0 = parseFloat(j.age1), a1 = parseFloat(r.age), years = a0 >= 18 && a1 >= 1 && a1 < 110 ? Math.round(a1 - a0) : null; if(/young|old/.test(yn(r.age)) || kind !== 'face' && years != null && Math.abs(years) >= 15) bad.push('age'); if(kind !== 'face') for(const k of CMP_KEYS) if(CMP_LEVEL(r[k])) bad.push(k);
    const flaw = faraLiniute(String(r.flaw || '').trim()).slice(0, 60), real = flaw.length > 3 && !/^(?:none|no|ok|nu|niciun|fara|fără)\b/i.test(flaw); return {...x, shade:yn(r.hair) === 'shade', years, bad:bad.map(k => EX_SAY[k]).concat(real ? [flaw] : []), fix:String(r.fix || '').replace(/\s+/g, ' ').trim().slice(0, 220)}; }).filter(Boolean);
}
const exRows = c => [...sheetOf(c).filter(x => !x.okU).map(x => ({kind:'face', slot:x.ang, row:x})), ...bsheetOf(c).filter(x => !x.okU && x.pose !== 'fit').map(x => ({kind:'body', slot:x.pose, row:x}))].filter(x => x.row.k && x.row.ex !== x.row.k && (x.kind === 'face' ? faceSheetActive(x.row) : !x.row.weak) && (x.row.bv || 0) === bodyVer(c));
/* Pune la probă reperele neverificate; cele greșite nu se mai folosesc. → {n, bad:[{kind,slot}]} */
async function refExamOnce(c, o = {}){
  const todo = exRows(c), bad = []; let n = 0; if(!todo.length || !aiReady()) return {n, bad}; const key = kitKey(c), map = exMap(c);
  for(const kind of ['face', 'body']){ const all = []; for(const x of todo.filter(x => x.kind === kind)){ const b = await DB.get(x.row.k).catch(e => (jErr(e, 'refExam'), null)); if(!b) continue; if(kind === 'face' && x.row.box){ x.sh = await pfSharp(b, x.row.box).catch(e => (jErr(e, 'refExam'), 1)); } all.push({...x, b}); }
    for(let i = 0; i < all.length; i += 6){
      const lot = all.slice(i, i + 6), res = await exAsk(c, kind, lot, o.signal).catch(e => { if(!e.refusal) throw e; jErr(e, 'refExam'); for(const x of lot) x.row.ex = x.row.k; return null; }); if(!res) continue; if(kitKey(c) !== key) return {n, bad};
      for(const r of res){ if(r.sh < PF_SHARP * .5) r.bad.push('neclar'); const row = r.row, id = kind + ':' + r.slot; row.ex = row.k; row.exV = EX_V; n++; { const w = await exWeigh(c, r); r.bad = w.bad; if(w.soft.length) row.exSoft = w.soft.join(', ').slice(0, 80); else delete row.exSoft; }
        if(!r.bad.length){ delete row.exBad; if(map[id]) delete map[id].fix; continue; }
        if(kind === 'face' && faceSheetAlternateActive(row) && !row.exSw){ Object.assign(row, {k:row.k2, d:row.d2, box:row.box2, k2:row.k, d2:row.d, box2:row.box, exBad2:1, exSw:1}); r.again = true; continue; }   // varianta a doua a unghiului, dacă există, intră în locul ei
        const was = map[id] || {n:0}; map[id] = {n:was.n + 1, fix:r.fix || was.fix || '', why:r.bad.join(', ')}; row.exBad = r.bad.join(', ').slice(0, 80); if(kind === 'body') row.weak = true; bad.push({kind, slot:r.slot, n:was.n + 1});
      }
      delete c.refSet; await saveChars();
    } }
  return {n, bad};
}
async function refExam(c, o = {}){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo' || S.imgCheck === 'off' || !aiReady()) return {n:0, bad:0, redone:0};
  const out = {n:0, bad:0, redone:0}, valid = o.valid || (() => true); if(!infOk(c)) await infRead(c).catch(e => jErr(e, 'refExam'));
  for(let r = 0; r < 8 && valid(); r++){   // 17.67: fiecare unghi vine cu două variante, deci și a doua trece prin examen
    const x = await refExamOnce(c, o); out.n += x.n; if(!exRows(c).length && !x.bad.length) break;
    const again = o.redo ? x.bad.filter(y => y.n < EX_TRIES + 1) : []; if(!again.length){ if(exRows(c).length && x.n) continue; break; }
    for(const kind of ['face', 'body']){ const only = again.filter(y => y.kind === kind).map(y => y.slot); if(!only.length || !valid()) continue; for(let i = 0; i < 240 && sheetBusy && valid(); i++) await sleep(500);
      const ok = await (kind === 'face' ? sheetGen : bsheetGen)(c, false, null, {only, redo:true, replace:true, ...(kind === 'face' ? {strictFaceRedo:true} : {}), coverage:true, retry:true, prepared:true, signal:o.signal || new AbortController().signal}).catch(e => { if(stopPhotoRetry(e)) throw e; jErr(e, 'refExam'); return false; }); if(ok) out.redone += only.length; }
  }
  out.bad = sheetOf(c).filter(y => y.exBad).length + bsheetOf(c).filter(y => y.exBad).length; return out;
}

/* ═════════ poza din chat ═════════ */
/* Două variante din aceeași cerere; rămâne cea mai apropiată de profil: fața, apoi culorile părului, ochilor și tenului, apoi lățimea corpului. */
const pairOn = c => S.pair !== 'off' && rwCapLeft() >= rwPer() * 4 && (c.stil || 'photo') === 'photo';
async function pairPick(c, blobs, shot, ref, signal){
  const figP = framingOf(shot).k === 'close' || framingOf(shot).faceOnly || exposureMode(shot) !== 'clothed' || physChangeAsked(shot).size ? null : pairFigure(c, blobs, ref, signal); if(figP) figP.catch(e => jErr(e, 'pairPick'));   // 17.59: și silueta, pusă lângă reper
  const rows = []; for(const b of blobs){ const d = faceHidden(shot) ? null : (await localFace(b, c).catch(e => (jErr(e, 'pairPick'), {d:null}))).d, lk = await lookOf(c, b, shot), w = await frameOf(c, b); rows.push({b, d, s:(d ?? .62) + Math.min(.12, lk && lk.pen || 0) + (w > 1 ? Math.min(.15, (w - 1) * .4) : 0)}); }
  const fig = figP ? await figP : null; rows.forEach((r, i) => { r.n = i; r.s += figPen(fig, i); });
  rows.sort((a, b) => a.s - b.s); return {n:rows[0].n, fig, blob:rows[0].b, fd:rows[0].d, all:rows.map(r => r.d == null ? null : idPct(r.d))};
}
/* La recepție: părul, ochii, tenul și semnele, lângă fața din profil. Vântul, un coc sau o căciulă nu sunt greșeli. */
const LOOK_FIX = {hair:c => `The hair is exactly the hair from image 1${infHairEn(c) ? ': ' + infHairEn(c).replace(/[.\s]+$/, '') : ''}.`, eyes:c => `The eyes have exactly the colour and shape from image 1${c.infat && c.infat.en && c.infat.en.eyes ? ': ' + c.infat.en.eyes : ''}.`, skin:c => `The skin tone is exactly the one from image 1${c.infat && c.infat.en && c.infat.en.skin ? ': ' + c.infat.en.skin : ''}.`};
async function guardLook(c, shot){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo' || faceHidden(shot)) return null;
  try{ const b = await DB.get(c.photo); if(!b) return null; return {img:await canonicalSceneHead(c, b, null, {k:'mid'}, 0, true) || b, hair:infHairEn(c)}; }catch(e){ jErr(e, 'guardLook'); return null; }
}
const lookAsk = (L, n) => `Image ${n} is the same person's real head, for "look" only. Compare the main person in image 1 with it, ignoring pose, expression, make-up and light: "hair": "same" or "different" (colour, grey, straight / wavy / curly / coily texture, length), "hidden" when covered, wet, too small or tied so that it cannot be judged; a bun, ponytail or wind is not a difference${L.hair ? `; the real hair: ${L.hair}` : ''}; "eyes": "same", "different" colour, or "hidden"; "skin": "same" or "different" tone. Only definite differences a friend would notice. This does not change the anatomy verdict.\n`;
const LOOK_SOFT = {hair:'păr diferit de profil', eyes:'ochi diferiți de profil', skin:'ten diferit de profil'};
const lookSoft = (j, shot) => { const yn = x => String(x || '').trim().toLowerCase(), dye = LOOK_DYE.test(String(shot || '')) || photoHairAllowsMoisture(shot); return j && j.look ? Object.keys(LOOK_SOFT).filter(k => yn(j.look[k]) === 'different' && !(k === 'hair' && dye)).map(k => LOOK_SOFT[k]) : []; };
