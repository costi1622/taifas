// Taifas — generarea pozelor: scena, cadrul, decorul, motorul Runware, garda de anatomie (parte din aplicație; se încarcă după app.js)
/* ───────── generare poze ───────── */
const STIL_TAG = {
  photo:'real unedited photo taken with a recent smartphone camera (about 24-26 mm equivalent lens), candid everyday snapshot, photorealistic, natural skin texture with visible pores, fine vellus hair and small imperfections, crisp detail in the eyes, eyelashes, individual hair strands and fabric weave, realistic body proportions, natural light coming from the real light sources of the place with soft realistic shadows, correct exposure without blown highlights, natural white balance matching the light source, phone-like depth of field (the subject sharp, the background only slightly softer, no creamy bokeh), slight phone-camera noise, true-to-life colors, ordinary real-life surroundings, not a professional photoshoot, no studio lighting, no retouching, no beauty filter, no plastic or waxy skin, no over-smoothing, no HDR halos, no CGI look, no text, no watermark',
  anime:'high quality anime illustration, clean lineart, soft cel shading, detailed eyes, no text',
  illustration:'polished digital illustration, painterly lighting, detailed face, no text',
  '3d':'high quality 3d render, soft global illumination, detailed face, no text'};
// 9.30: stilul spus din prima frază (la final, după „photo…”, generatorul îl ignora): doar pentru stilurile non-foto
const STIL_LEAD = {anime:'Anime-style illustration, NOT a photograph, drawn in anime style: ', illustration:'Painted digital illustration, NOT a photograph, artwork style: ', '3d':'3D-rendered CGI character image (stylized 3D animation render), NOT a photograph: '};
const stilLead = st => STIL_LEAD[st] || '';
const stilFrame = (st, p) => STIL_LEAD[st] ? String(p).replace(/\bphoto(graph)?\b/gi, 'image').replace(/\bselfie\b/gi, 'self-portrait') : p;
/* ═════════ 📸 7.0 motorul de poze reale ═════════
   1. IDENTITATE: poza de profil întreagă (reper 1) + fața decupată (reper 2) + trăsăturile fizice citite O SINGURĂ DATĂ
      din poza de profil (fără haine), scrise în prompt. Toate trei trag spre aceeași persoană.
   2. SCENA: un planificator (Haiku) citește conversația și ține minte starea personajului pe fir (`ch.where`: loc, cameră,
      poziția corpului, haine, activitate, lumină). Ce s-a spus ultima dată în chat are prioritate; hainele rămân până se schimbă.
   3. CASA: camerele personajului (`c.home`) sunt descrise o dată și refolosite, ca dormitorul/bucătăria să arate la fel în fiecare poză.
   4. REALISM: poză de telefon, nu de studio; personajul e singur → selfie, selfie în oglindă sau telefonul sprijinit cu timer.
   5. VERIFICARE: Haiku compară poza nouă cu poza de profil și cu scena; dacă nu seamănă sau nu e locul, o reface o dată. */
const ROOM_RO = {bedroom:'Dormitor', 'living room':'Sufragerie', kitchen:'Bucătărie', bathroom:'Baie', hallway:'Hol', balcony:'Balcon', office:'Birou', 'home office':'Birou'};
const ROOM_KEY = Object.fromEntries(Object.entries(ROOM_RO).map(([k, v]) => [v.toLowerCase(), k]));
function todEn(){ return nowEn(new Date()); }   // 17.61: lumina după răsărit și apus, nu după ceas
// trăsăturile fizice + poziția feței, citite o singură dată per poză de profil (c.faceBox: {k, x,y,w,h | none, phys})
// 9.10: citirea detaliată a pozei de profil (ca în 8.21–8.23, cu formulări neutre pentru corp)
// 9.80: o singură citire în zbor pe poză (variantele în paralel o așteaptă pe aceeași)
const idInflight = new Map();
function identityOf(c, force){
  if(!c || !c.photo) return Promise.resolve(null);
  const k = c.id + '|' + c.photo + (force ? '|f' : '');
  if(idInflight.has(k)) return idInflight.get(k);
  const p = identityOf0(c, force).then(async id => {   // 9.94 (B): poziția feței, din detectorul din telefon (mai precis decât estimarea din text)
      try{ if(id && c.photo){ const full = await DB.get(c.photo); const pb = full ? await profFaceBox(c, full) : null;
        if(pb){ Object.assign(id, {x:pb.x, y:pb.y, w:pb.w, h:pb.h, none:false, boxSrc:'telefon'}); if(c.faceBox === id || (c.faceBox && c.faceBox.k === c.photo)) Object.assign(c.faceBox, {x:pb.x, y:pb.y, w:pb.w, h:pb.h, none:false, boxSrc:'telefon'}); } } }catch(e){jErr(e,'identityOf');}
      try{ await ageLook(c); }catch(e){jErr(e,'identityOf');}
      return id; }).finally(() => idInflight.delete(k));
  idInflight.set(k, p); return p;
}
async function identityOf0(c, force){
  if(!c.photo) return null;
  const fb = c.faceBox;
  // 8.21: v3 = pașaportul complet (păr separat, semne distinctive, ochelari), citit O dată per poză de profil cu modelul principal
  if(!force && fb && fb.k === c.photo && fb.phys !== undefined && (fb.v === 5 || !aiReady() || Date.now() - (fb.at || 0) < 864e5)) return fb;   // 9.80: o citire eșuată sau incompletă se reîncearcă cel mult o dată pe zi (înainte: la fiecare poză, pe Sonnet)
  const full = await DB.get(c.photo); if(!full) return null;
  let b = null, phys = '', marks = [], glasses = '', expr = '', subj = '';
  // 9.12: citirea din 8.24; dacă răspunsul vine tăiat (sau fără descriere), se mai cere o dată
  for(let tryN = 0; tryN < 2 && aiReady() && !phys; tryN++){
    try{
      const meta = {};
      const out = await stream('You build an identity passport from a reference photo, for an image generator that must reproduce this exact person in new scenes. Be precise and literal. Answer with JSON only.', [{role:'user', image:await blobToB64(await toJpeg(full, 1280, .88)), text:
`1. Find the main person's face (forehead to chin, ear to ear) as fractions 0-1 of the image width/height, top-left origin.
2. "physique": ONLY permanent traits of the face, in English, comma-separated, max 55 words: apparent age, skin tone, face shape and width, eye color and shape, eyebrows, nose, lips, jaw and chin, and the real skin details (texture, pores, spots, freckles, under-eye shadows or bags, lines). Do not idealize.
3. "hair": the hair exactly, max 40 words: exact color (with highlights, roots or ombré if any), length (e.g. chin, shoulders, mid-back), texture (straight, wavy, curly, coily), volume, parting (on the person's left/right/center), fringe/bangs, how it is styled. Include facial hair if any.
4. "body": the body exactly as it looks, in neutral factual English, comma-separated, max 50 words: apparent height (petite / average / tall), weight and build, shoulders and arms, bust size, waist and belly, hips and legs proportions, overall body shape, skin tone on the body. Be specific and honest, do not soften, slim or idealize anything. Describe only the parts that are visible; if the body is not visible at all, write "not visible".
5. "marks": every PERMANENT distinctive mark you can see: moles and beauty marks, freckle patterns, scars, birthmarks, tattoos (the design and the exact body place), piercings (type and exact place), dimples, a gap in the teeth. One short item each, max 18 words, with the exact place and side given as THE PERSON'S left or right (not the viewer's). Empty list if none.
6. "glasses": "" if no glasses; otherwise the glasses (frame shape, color, material) in max 10 words.
8. "subject": ONE short English phrase, max 24 words, with the person's most defining visible traits for an image generator, in this order: gender and age, body type and build (specific: weight, bust, hips, as visible; never idealized), skin tone, hair. Example: "a petite slim woman in her 20s with a small bust, pale freckled skin and straight red shoulder-length hair".
7. "expression": the person's facial expression in this photo, precisely, max 25 words: mouth (closed or open, kind of smile, teeth visible or not), eyes (relaxed, narrowed, wide, smiling), eyebrows, head tilt, overall mood.
NO clothing, NO jewelry except piercings, NO background, NO pose, NO makeup (except in "expression").
JSON: {"x":0.0,"y":0.0,"w":0.0,"h":0.0,"physique":"...","hair":"...","body":"...","marks":["..."],"glasses":"","expression":"...","subject":"..."} (if no face is visible, x,y,w,h = 0)`}], {max:1500, cid:c.id, tag:'profil', meta});
      if(meta.stop && meta.stop !== 'end_turn') continue;
      const j = parseJSON(out), n = k => Math.min(1, Math.max(0, +j[k] || 0));
      if(!String(j.physique || '').trim()) continue;
      if(n('w') > .02 && n('h') > .02) b = {x:n('x'), y:n('y'), w:n('w'), h:n('h'), by:'ai'};
      phys = String(j.physique || '').trim().slice(0, 450);
      const hr = String(j.hair || '').trim(); if(hr) phys += (phys ? '; hair: ' : 'hair: ') + hr.slice(0, 350);
      const bd = String(j.body || '').trim(); if(bd && !/not visible/i.test(bd)) phys += (phys ? '; body: ' : 'body: ') + bd.slice(0, 400);
      marks = (Array.isArray(j.marks) ? j.marks : []).map(x => String(x || '').trim().slice(0, 140)).filter(x => x.length > 3).slice(0, 12);
      glasses = String(j.glasses || '').trim().slice(0, 100);
      expr = String(j.expression || '').trim().slice(0, 200);
      subj = String(j.subject || '').trim().replace(/[.\s]+$/, '').slice(0, 220);
    }catch(e){jErr(e,'identityOf0');}
  }
  if(!b && 'FaceDetector' in window){
    const u = URL.createObjectURL(full);
    try{ const im = await loadImgEl(u), f = (await new FaceDetector({fastMode:false, maxDetectedFaces:3}).detect(im)).sort((a, z) => z.boundingBox.width * z.boundingBox.height - a.boundingBox.width * a.boundingBox.height)[0];
      if(f){ const r = f.boundingBox; b = {x:r.x / im.naturalWidth, y:r.y / im.naturalHeight, w:r.width / im.naturalWidth, h:r.height / im.naturalHeight, by:'tel'}; } }catch(e){jErr(e,'identityOf0');}
    finally{ URL.revokeObjectURL(u); }
  }
  const keep = fb && fb.k === c.photo && !phys ? fb : null;   // o citire eșuată nu șterge pașaportul vechi
  c.faceBox = b ? {k:c.photo, ...b, phys: phys || (keep ? keep.phys : ''), marks: marks.length ? marks : (keep ? keep.marks || [] : []), glasses: glasses || (keep ? keep.glasses || '' : ''), expr: expr || (keep ? keep.expr || '' : ''), subj: subj || (keep ? keep.subj || '' : ''), at:Date.now(), v:phys ? 5 : (keep ? keep.v : 2)}
    : {k:c.photo, none:true, phys: phys || (keep ? keep.phys : ''), marks, glasses, expr, subj, at:Date.now(), v:phys ? 5 : 2};
  await saveChars();
  return c.faceBox;
}
/* 9.99 (4): pașaportul recitit din TOATE pozele (portret, poza întreagă, două unghiuri din fișă): rămâne doar ce apare la fel
   peste tot (părul, semnele), plus ce NU are și generatoarele tind să adauge (ochelari, breton, tatuaje…), spus pozitiv. O dată
   pentru fiecare set de poze; corpul își păstrează sursa unică (9.50). */
const passKey = c => [c.photo, c.photoFull || '', (c.sheet && c.sheet.at) || 0].join('|');
async function passportMulti(c, force){
  const fb = c && c.faceBox; if(!c || !c.photo || !fb || fb.k !== c.photo || !aiReady()) return false;
  if(!force && fb.multi === passKey(c)) return false;
  const imgs = [await DB.get(c.photo)];
  if(c.photoFull) imgs.push(await DB.get(c.photoFull).catch(e => (jErr(e,'passportMulti'),null)));
  for(const x of sheetPick(c, 'smiling selfie', 2)) imgs.push(await DB.get(x.k).catch(e => (jErr(e,'passportMulti'),null)));
  const ok = imgs.filter(Boolean); if(ok.length < 2) return false;
  const images = [];
  for(const b of ok) images.push(await blobToB64(await toJpeg(b, 1024, .86)));
  let j = null;
  try{
    const meta = {};
    const out = await stream('You build an identity passport from several photos of the SAME person, for an image generator that must reproduce this exact person. Be precise and literal. Answer with JSON only.', [{role:'user', images, text:
`These ${ok.length} photos show the same person (the first is the main portrait). Describe ONLY what is consistent across them.
1. "physique": permanent face traits, English, comma-separated, max 55 words: apparent age, skin tone, face shape and width, eye color and shape, eyebrows, nose, lips, jaw and chin, real skin details. Do not idealize.
2. "hair": exact color (highlights, roots), length, texture, volume, parting (person's left/right/center), fringe or not, as it appears in most photos; max 40 words. Facial hair if any.
3. "marks": PERMANENT marks visible in at least the portrait and consistent with the others (moles, freckle patterns, scars, tattoos with design and exact place, piercings, dimples, a gap in the teeth); exact place and side as the PERSON'S left or right; one short item each; [] if none.
4. "glasses": "" if no glasses in the portrait, otherwise the glasses in max 10 words.
5. "plain": up to 6 things this person clearly does NOT have but image generators often add by mistake (glasses, bangs, tattoos, piercings, freckles, beard, makeup style, jewelry...), each phrased POSITIVELY as what is there instead, max 7 words each, e.g. "bare forehead, hair parted to the side", "smooth unmarked forearms", "eyes without glasses".
NO clothing, NO background, NO pose, NO body (the body has another source).
JSON: {"physique":"...","hair":"...","marks":["..."],"glasses":"","plain":["..."]}`}], {max:1100, cid:c.id, tag:'profil', meta});
    if(meta.stop && meta.stop !== 'end_turn') return false;
    j = parseJSON(out);
  }catch(e){jErr(e,'passportMulti'); return false; }
  if(!j || !String(j.physique || '').trim() || c.faceBox !== fb) return false;
  const bodyPart = String(fb.phys || '').match(/(?:^|; )body: [^;]+/);
  let phys = String(j.physique).trim().slice(0, 450);
  const hr = String(j.hair || '').trim(); if(hr) phys += '; hair: ' + hr.slice(0, 350);
  if(bodyPart) phys += '; ' + bodyPart[0].replace(/^; /, '');
  fb.phys = phys;
  if(Array.isArray(j.marks)) fb.marks = j.marks.map(x => String(x || '').trim().slice(0, 140)).filter(x => x.length > 3).slice(0, 12);
  fb.glasses = String(j.glasses || '').trim().slice(0, 100);
  fb.plain = (Array.isArray(j.plain) ? j.plain : []).map(x => String(x || '').trim().slice(0, 60)).filter(x => x.length > 3).slice(0, 6);
  fb.multi = passKey(c); fb.multiN = ok.length; fb.at = Date.now();
  await saveChars();
  return true;
}
/* ═════════ 9.50: O SINGURĂ IDENTITATE ═════════
   Cauza diferențelor: corpul ajungea la generator din până la 4 surse care se contraziceau: (a) corpul „citit” din PORTRET
   (o poză cap-umeri, unde corpul aproape nu se vede, deci e ghicit), (b) corpul citit din poza întreagă, (c) „Cum arată” din
   creator și (d) fraza-rezumat tot din portret. Fiecare drum de poză (chat Klein, chat FLUX 3, motorul vechi, poze împreună, grup,
   poza întreagă automată) le combina altfel; generatorul primea „două corpuri” și făcea o medie. Acum corpul are O SINGURĂ sursă,
   aleasă în ordinea: ce ai scris TU → creatorul (din alegerile lui s-a făcut poza întreagă) → poza întreagă (personaje cu poze încărcate) → portretul (doar dacă nu există altceva); restul se scoate.
   Fața, părul, semnele și ochelarii vin din portret. Același text ajunge pe toate drumurile. */
const BODY_WORDS = /\b(body|build|bust|chest|breasts?|waist|hips?|slim|slender|curvy|plump|chubby|heavy|overweight|thin|skinny|weight|figure|petite|tall|short|athletic|muscular|belly|stocky)\b/i;
const EN_BODY_RE = /(?:^|\.\s)Body:\s*([^]*?)(?=\.\s+[A-Z][a-z]+:|\.$|$)/;
function bodySrc(c, id){
  if(c && c.physEn && c.physAuto !== true && !EN_BODY_RE.test(c.physEn) && BODY_WORDS.test(c.physEn)) return {src:'tu', t:''};   // e deja în textul tău
  if(c && EN_BODY_RE.test(c.physEn || '')) return {src:'creator', t:''};   // cuvintele exacte de pe butoane (poza întreagă e făcută din ele)
  if(c && c.bodyFull && c.photoFull && c.bodyFull.k === c.photoFull && c.bodyFull.t) return {src:'intreaga', t:c.bodyFull.t};
  const pm = String(id && id.phys || '').match(/(?:^|; )body: ([^;]+)/);
  if(pm && !/not visible/i.test(pm[1])) return {src:'portret', t:pm[1].trim()};
  return {src:'', t:''};
}
const stripBodyPhys = t => String(t || '').replace(/(?:^|;\s*)body:[^;]*/i, '').replace(/^;\s*/, '').trim();
const stripBodyEn = t => String(t || '').replace(EN_BODY_RE, (a) => a.startsWith('.') ? '.' : '').replace(/^\.\s*/, '').trim();
const IDT_MAX = 2400;
const idCut = (t, n) => { t = String(t || ''); if(t.length <= n) return t; const x = t.slice(0, n), k = Math.max(x.lastIndexOf('. '), x.lastIndexOf(', '), x.lastIndexOf('; ')); return (k > n * .5 ? x.slice(0, k) : x).trim(); };
const hairOf = id => { const m = String(id && !id.none && id.phys || '').match(/(?:^|;\s*)hair:\s*([^;]+)/i); return m ? m[1].trim() : ''; };
// 16.0.6.6: automatic hair descriptions are not authoritative pigment evidence.
function canonicalHair(c, id){
  const manual = c?.physAuto === false && c?.physUser ? String(c.physEn || '') : '';
  const explicit = manual.match(/(?:^|[.;]\s*)hair:\s*([^;.]+)/i);
  if(explicit) return explicit[1].trim();
  return ''; // use the actual portrait rather than hallucinated hair attributes
}
function identityHairText(c,id){return canonicalHair(c,id) || 'match the approved portrait hair color, hairline, length and texture; scene may change styling only';}
// 10.2: ordinea contează și nimic important nu se mai pierde: ce ai ales tu, părul, fața, ochelarii, corpul, descrierea, semnele din cadru
/* 14.0 (3): pistruii, alunițele și petele de pe față le dă imaginea (reperele); scrise, generatorul le exagera (fața plină de pistrui).
   Rămân în text semnele de pe corp (tatuaje, cicatrici, piercing-uri). */
const FACE_MARK_RE = /freckl|pistru|sun ?spots?|age spots?|liver spots?|blemish|acne|pockmark|(mole|beauty mark|birthmark|spot)s?\b[^,;.]*\b(face|cheek|nose|forehead|chin|lip|eye|temple|jaw)/i;
const faceMarkTxt = m => S.faceMarks !== 'on' && FACE_MARK_RE.test(String(m || ''));
const faceNoMarks = t => S.faceMarks === 'on' ? t : String(t || '').split(/(?<=[,;])\s*/).filter(x => !FACE_MARK_RE.test(x)).join(' ').replace(/[,;]\s*$/, '').trim();
function idText(c, id, shot){
  const B = bodySrc(c, id), head = [], tail = [];
  { const ov = mustOver(c); if(ov.length) head.push('IMPORTANT, this overrides the reference photos: ' + ov.join('; ')); }   // 10.0 (F5)
  const userRaw = B.src === 'intreaga' || B.src === 'portret' ? stripBodyEn(c && c.physEn) : (c && c.physEn || '');
  const mine = !!(userRaw && c.physUser && c.physAuto !== true);   // scris de tine la „Cum arată”: are prioritate
  const fp = id && !id.none && id.phys ? stripBodyPhys(id.phys) : '', hair = identityHairText(c,id), face = faceNoMarks(fp.replace(/(?:^|;\s*)hair:[^;]*/i, '').replace(/^;\s*/, '').trim());
  if(mine) head.push('Written by the owner, this wins over anything below: {U}');
  if(hair) head.push('Hair: ' + hair);
  if(face) head.push('Face: ' + face);
  if(id && id.glasses) head.push('always wears ' + id.glasses);
  if(B.t) head.push('Body: ' + B.t);
  if(userRaw && !mine) head.push('{U}');
  { const mk = (id ? marksFor(c, id, shot) : []).filter(m => !faceMarkTxt(m)); if(mk.length) tail.push('permanent marks, always in the same place when visible: ' + mk.join('; ')); }   // 10.0 (F7)   // 14.0: fără cele de pe față
  if(id && id.plain && id.plain.length) tail.push('keep plain: ' + id.plain.join('; '));   // 9.99 (4)
  const fixed = head.join('. ').replace('{U}', '').length + tail.join('. ').length + 8;
  const u = idCut(mine ? userRaw : String(userRaw || '').replace(/(?:^|[.;]\s*)Hair:\s*[^;.]+/gi, ''), Math.max(280, IDT_MAX - fixed));
  const t = head.map(x => x.replace('{U}', u)).filter(x => x.replace(/^[^:]*:\s*$/, '').trim()).concat(tail).join('. ');
  return {t:canonicalAgeText(c,t).replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim(), src:B.src};
}
// 10.2: părul, spus și la începutul descrierii pentru generator (nu doar la coadă, unde se pierdea)
const hairLead = (c, id) => { const h = identityHairText(c,id); return h ? `${c.name}'s hair: ${idCut(h, 220)}; the same color, length, volume and texture as in the reference, only the styling may follow the scene. ` : ''; };
const bodyOnly = (c, id) => { const B = bodySrc(c, id); if(B.t) return B.t; if(B.src === 'creator'){ const m = String(c.physEn || '').match(EN_BODY_RE); return m ? m[1].trim() : ''; } return B.src === 'tu' ? c.physEn : ''; };
const BODY_SRC_RO = {tu:'ce ai scris tu la „Cum arată”', intreaga:'poza întreagă', creator:'alegerile din creator (din ele s-a făcut și poza întreagă)', portret:'portret (ghicit, nu există poză întreagă)', '':'nicio sursă'};
// pătrat în jurul feței, lărgit cât să prindă părul și puțin gâtul; fără față găsită: partea de sus, la mijloc
async function cropFace(blob, b){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight;
    let side, cx, cy;
    if(b){ const fw = b.w * W, fh = b.h * H; side = Math.max(fw, fh) * 1.7; cx = (b.x + b.w / 2) * W; cy = (b.y + b.h / 2) * H - fh * .12; }
    else { side = Math.min(W, H) * .55; cx = W / 2; cy = side / 2 + H * .04; }
    side = Math.min(side, W, H);
    const x = Math.min(Math.max(0, cx - side / 2), W - side), y = Math.min(Math.max(0, cy - side / 2), H - side);
    const o = Math.min(512, Math.round(side)), cv = document.createElement('canvas'); cv.width = cv.height = o;
    cv.getContext('2d').drawImage(im, x, y, side, side, 0, 0, o, o);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  } finally { URL.revokeObjectURL(u); }
}
async function faceRef(c, force){
  if(!c.photo) return null;
  const full = await DB.get(c.photo); if(!full) return null;
  const id = await identityOf(c, force);
  return cropFace(full, id && !id.none ? id : null);
}
/* 8.3: generatorul (FLUX.2) primește reperele ca imagini de 512×512. Poza de profil întreagă micșorată la 512 lasă fața
   de câțiva pixeli, deci identitatea se pierde. Acum: reperul 1 = fața decupată (512, cât mai mulți pixeli pe față),
   reperul 2 = poza de profil decupată pătrat de la cap la talie (păr, ten, siluetă). Reper unic (Worker fără 2 repere): reperul 2. */
// 8.9.2: trăsăturile citite din poza de profil + ce ai scris tu despre corp (are prioritate)
function physFull(c, id, shot){
  return idText(c, id, shot).t;   // 9.50: o singură identitate (vezi idText)
  let a = id && id.phys ? id.phys : '';
  if(id && id.glasses) a += (a ? '; ' : '') + 'always wears ' + id.glasses;
  if(id && id.marks && id.marks.length) a += (a ? '. ' : '') + 'Permanent distinctive marks, always in exactly the same place whenever that part of the body is visible: ' + id.marks.join('; ');
  if(c && c.bodyFull && c.photoFull && c.bodyFull.k === c.photoFull && c.bodyFull.t) a += (a ? '. ' : '') + 'Whole body (from the full-body reference photo): ' + c.bodyFull.t;   // 9.24
  const u = c && c.physEn ? c.physEn : '';
  return u ? (a ? a + '. ' : '') + 'Exact body and looks, this overrides anything else: ' + u : a;
}
async function bodySquare(blob, b){
  // 8.11: revenit la decupajul din jurul feței (încadrarea cu toată poza din 8.9.2 micșora fața în reper și strica asemănarea)
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight;
    const side = Math.min(W, H, b && !b.none ? Math.max(b.h * H * 5, b.w * W * 3.2) : Math.min(W, H));
    const cx = b && !b.none ? (b.x + b.w / 2) * W : W / 2, top = b && !b.none ? b.y * H - b.h * H * .45 : 0;
    const x = Math.min(Math.max(0, cx - side / 2), W - side), y = Math.min(Math.max(0, top), H - side);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    cv.getContext('2d').drawImage(im, x, y, side, side, 0, 0, 512, 512);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  } finally { URL.revokeObjectURL(u); }
}
// 9.32: personajele din creator au poza întreagă (c.photoFull): reperul de corp e decupat din ea, din creștet până la coapse,
//       ca generatorul să vadă corpul real (bust, talie, șolduri), nu doar umerii din portret. Fața rămâne din portret (reperul 1).
async function fullBodyRef(blob, b){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, side = Math.min(W, H);
    const fb = b && !b.none && b.w > 0 ? b : null;
    const cx = fb ? (fb.x + fb.w / 2) * W : W / 2, top = fb ? fb.y * H - fb.h * H * .5 : H * .02;
    const x = Math.min(Math.max(0, cx - side / 2), W - side), y = Math.min(Math.max(0, top), H - side);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    cv.getContext('2d').drawImage(im, x, y, side, side, 0, 0, 512, 512);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  } finally { URL.revokeObjectURL(u); }
}
// 8.23: poza de profil întreagă, încadrată într-un pătrat (fundal estompat), ca generatorul să vadă tot corpul
async function wholeRef(blob){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, K = 512, s = K / Math.max(W, H);
    const cv = document.createElement('canvas'); cv.width = cv.height = K; const g = cv.getContext('2d');
    g.filter = 'blur(18px) brightness(.9)'; const s2 = K / Math.min(W, H); g.drawImage(im, (K - W * s2) / 2, (K - H * s2) / 2, W * s2, H * s2); g.filter = 'none';
    g.drawImage(im, (K - W * s) / 2, (K - H * s) / 2, W * s, H * s);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  } finally { URL.revokeObjectURL(u); }
}
async function idRefs(c, shot = ''){
  const full = c.photo ? await DB.get(c.photo) : null; if(!full) return null;
  let id = null; if(aiReady()) try{ id = await identityOf(c); }catch(e){jErr(e,'idRefs');}
  const bx = id && !id.none ? id : null;
  // 8.5: pozele de referință în plus (alte unghiuri) merg ca repere 3 și 4: fața decupată din fiecare
  const extra = await extraRefs(c, shot);   // 9.83 (2): ale tale, apoi fișa de identitate (unghiurile potrivite scenei)
  let body = null, bodyFrom = 'profil';
  if(c.photoFull){ const fb = await DB.get(c.photoFull).catch(e => (jErr(e,'idRefs'),null)); if(fb) try{ body = await fullBodyRef(fb, c.fullBox); bodyFrom = 'intreaga'; }catch(e){jErr(e,'idRefs');} }
  if(!body){ const r=c.visualIdentity?.refs?.find(r=>r.approved && r.role==='body'); if(r){const b=await DB.get(r.key).catch(e => (jErr(e,'idRefs'),null));if(b)try{body=await fullBodyRef(b,null);bodyFrom='intreaga';}catch(e){jErr(e,'idRefs');}} }   // 9.32
  if(!body) body = await bodySquare(full, bx);
  return {full, id, face: await cropFace(full, bx), body, bodyFrom, extra};
}
// poziția feței într-o poză (o dată per poză; null = n-am găsit-o, se decupează partea de sus)
async function faceBoxOf(blob){
  if(!aiReady()) return null;
  try{
    const out = await stream('You locate faces in images. Answer with JSON only.', [{role:'user', image:await blobToB64(await toJpeg(blob, 1024, .85)), text:'Find the main person\'s face (forehead to chin, ear to ear) as fractions 0-1 of the image width/height, top-left origin. JSON: {"x":0.0,"y":0.0,"w":0.0,"h":0.0} (all 0 if no face)'}], {max:100, aux:true});
    const j = parseJSON(out), n = k => Math.min(1, Math.max(0, +j[k] || 0));
    return n('w') > .02 && n('h') > .02 ? {x:n('x'), y:n('y'), w:n('w'), h:n('h')} : null;
  }catch(e){jErr(e,'faceBoxOf'); return null; }
}
// 9.50: „De ce arată așa”: ce a primit generatorul, de unde a venit corpul, cât seamănă fața și silueta
function genDiagHTML(m){
  const g = m.gen, pct = d => d == null ? '?' : idPct(d) + '%';
  const sil = m.bd != null ? Math.max(0, Math.round(100 - m.bd * 250)) + '%' : null;
  return `<details class="gdiag"><summary>🔍 De ce arată așa (ce a primit generatorul)</summary>
    <p>🖼️ ${esc(g.mdl)} · motor ${g.eng === 'id' ? 'identitate (vechi)' : g.eng === 'flux3' ? 'FLUX 3' : 'ca în creator'} · repere: ${esc(g.refs)}</p>
    ${(g.rwc || []).length ? `<p>⚡ Runware: ${g.rwc.map(x => `${x.n > 1 ? x.n + '× ' : ''}${x.w}×${x.h}${x.mdl === RW_KV ? ' KV' : ''} ${(x.ms / 1000).toFixed(1).replace('.', ',')} s`).join(' · ')}</p>` : ''}
    <p>👤 Fața față de portret: <b>${pct(g.fd)}</b>${g.ret ? ' (după retuș)' : ''}${sil ? ` · 🧍 silueta față de poza întreagă: <b>${sil}</b>${g.bfix ? ' (refăcută o dată)' : ''}` : ''}</p>
    ${g.lk || (g.look && typeof g.look === 'object') ? `<p>🎨 Măsurat în telefon față de portret: ${esc(lookLineRo(g.lk || g.look, cur) || 'nimic măsurabil în poza asta')}</p>` : ''}${g.pov || g.sref || g.pose ? `<p>🎬 Cadrul: ${[g.pov ? '👁️ din ochii tăi' : '', g.sref ? 'decorul luat din poza dinainte' : '', g.pose && poseLineRo(g.pose) ? 'poziția măsurată: ' + esc(poseLineRo(g.pose)) : ''].filter(Boolean).join(' · ')}</p>` : ''}${g.must ? `<p>✅ Trăsături obligatorii: ${g.must.miss && g.must.miss.length ? '<b>au picat: ' + esc(g.must.miss.join('; ')) + '</b>' : g.must.n ? 'toate cele ' + g.must.n + ' vizibile se potrivesc' : 'niciuna vizibilă în cadru'}</p>` : ''}
    <p>🧍 Corpul a venit din: <b>${esc(BODY_SRC_RO[g.src] || g.src)}</b></p>
    ${(g.sheet || []).length ? `<p>🧩 Fișa de identitate: unghiurile <b>${esc(g.sheet.join(' + '))}</b> (pentru scena asta)</p>` : ''}${g.dr ? `<p>✏️ Aleasă din ${g.dr} schițe, apoi refăcută mare${g.dfd != null ? ` (schița: ${pct(g.dfd)})` : ''}</p>` : ''}${(g.fix || []).length ? `<p>🩹 Reparat doar: <b>${esc(g.fix.join(', '))}</b> (restul pozei a rămas)</p>` : ''}${g.skin ? '<p>🎨 Tenul adus la tenul din portret (pe telefon)</p>' : ''}${g.garRet ? '<p>🛡️ Garanția: fața a fost potrivită încă o dată după portret (era prea departe)</p>' : ''}${g.fwarn != null ? `<p>⚠️ Fața a rămas sub prag (${g.fwarn}%).</p>` : ''}${g.fin ? '<p>✨ Finisată pe telefon: balans de alb, expunere, claritate fină, granulație de senzor</p>' : ''}${g.bwarn != null ? `<p>⚠️ Corpul a rămas sub prag (${g.bwarn}%), chiar după refacere.</p>` : ''}${g.tm ? `<p>⏱️ ${g.tm.total ? '<b>' + (g.tm.total / 1000).toFixed(1).replace('.', ',') + ' s</b>: ' : ''}${[['inainte', 'scena planificată dinainte (cât scria)'], ['scena', 'scena'], ['cadru', 'confirmare cadru'], ['runware', 'Runware'], ['anatomie', 'verificare mâini'], ['schite', 'schițe'], ['variante', 'variante'], ['alegere', 'alegere'], ['final', 'poza mare'], ['retus', 'retuș'], ['verificare', 'verificare'], ['reparare', 'reparare'], ['garantie', 'garanție'], ['masurare', 'măsurare'], ['finisare', 'finisare']].filter(([k]) => g.tm[k] > 50).map(([k, l]) => l + ' ' + (g.tm[k] / 1000).toFixed(1).replace('.', ',') + ' s').join(' · ')}${tmRest(g.tm)}${g.fast ? ' · fără verificare (deja măsurată ca bună)' : ''}</p>` : ''}${g.miss ? `<p>🎲 Ai respins varianta de dinainte pentru: <b>${esc(PFB_RO[g.miss] || g.miss)}</b></p>` : ''}${g.corr ? `<p style="color:var(--tx3);font-size:.8rem">Corectura trimisă: ${esc(g.corr)}</p>` : ''}
    ${g.pf != null && g.pf > FACE_OK ? `<p>⚠️ Portretul și poza întreagă nu par aceeași față (${pct(g.pf)}). Pozele din chat iau fața din portret. Dacă vrei fața din poza întreagă, deschide-o și apasă „👤 Față”.</p>` : g.pf != null ? `<p>✅ Portretul și poza întreagă: aceeași față (${pct(g.pf)})</p>` : ''}
    <p style="color:var(--tx3);font-size:.8rem;line-height:1.45">${typeof g.look === 'string' ? esc(g.look) : ''}</p></details>`;
}
// expresia: cea obișnuită (din poza de profil), în afară de cazul în care ai cerut tu alta în conversație
// 8.24: trăsăturile definitorii (corp, ten, păr) chiar la începutul promptului, unde generatorul le dă cea mai mare greutate
const subjLine = (c, id) => { const s0 = id && id.subj && ['portret', ''].includes(bodySrc(c, id).src) ? id.subj : (id && id.subj ? String(id.subj).replace(BODY_WORDS, '').split(',')[0] : ''); const u = c && c.physEn ? c.physEn.split(/\s+/).slice(0, 30).join(' ') : ''; return (s0 || u ? ' The person: ' + [s0, u].filter(Boolean).join('; ') + '.' : '') + viNote(c); };
const NO_BEAUTY = 'Do NOT beautify or idealize: same age, same weight and body shape, same skin texture, spots and under-eye shadows, same face width; no slimming, no smoothing, no younger look.';
// 9.1: modelul pentru o poză: în chat = „Fidelitatea feței”; stories și statusuri pot avea setarea lor (Eco, mai ieftin)
const isAuto = opt => !!opt && (opt.tag === 'stories' || opt.tag === 'statusuri');
const sceneModel = (opt = {}) => isAuto(opt) && S.autoModel === 'eco' ? 'eco' : (S.wkChat || 'ancorat');
const BUST_FIDELITY = 'Preserve the established bust volume, projection and width relative to this character’s ribcage, shoulders and waist, including under the requested clothes. A prominent bust stays equally prominent. Let the garment fit the same body naturally. Do not shrink, average out, flatten or exaggerate the reference proportions.';
const CHAT_PHOTO_CONTINUITY = 'The reference portrait fixes facial identity, apparent age, hair and distinguishing marks. The body reference fixes the same build, proportions and silhouette with or without clothing. Follow the stated wardrobe priority. Preserve the requested framing and preserve anatomy when clothing changes.';
// 16.0.6.4: explicit canonical age, never inferred from unrelated numbers.
function photoAgeSource(c){
  const fields=[['vârstă explicită în profil',c?.photoAgeManual?`Age: ${c.photoAgeManual}`:null],['descriere manuală',c?.physAuto===false?c.physUser:null],['aspect',c?.aspect],['persona',c?.persona],['look',c?.look],['physEn',c?.physEn]];
  const ranges=[];
  for(const [source,field] of fields){
    const t=String(field||'');
    const range=/\b(\d{1,3})\s*[-–—]\s*(\d{1,3})\s*(?:de ani|ani|years? old|year-old)\b/i;
    const labelled=/(?:^|\n)\s*(?:age|vârsta|varsta|vârstă)\s*[:=]\s*(\d{1,3})\s*[-–—]\s*(\d{1,3})\b/i;
    const rr=t.match(range)||t.match(labelled); if(rr){ranges.push({source,min:+rr[1],max:+rr[2]});}
    const clean=t.replace(new RegExp(range.source,'gi'),'').replace(new RegExp(labelled.source,'gi'),'');
    const m=clean.match(/(?:^|\n)\s*(?:age|vârsta|varsta|vârstă)\s*[:=]\s*(\d{1,3})\b/i)||clean.match(/\b(\d{1,3})[ -](?:year[ -]old|years? old|(?:de )?ani)\b/i);
    if(m){const age=+m[1];if(age>=18&&age<=110)return {age,source};}
  }
  const r=ranges.find(x=>x.min>=18&&x.max<=110&&x.min<=x.max);return r?{...r,age:null}:{age:null,source:'nespecificată'};
}
function canonicalPhotoAge(c){return photoAgeSource(c).age;}
function ageEstimateInfo(sig,ref,c){
  const generated=sig?.age, reference=ref?.age, declared=canonicalPhotoAge(c);
  const valid=x=>Number.isFinite(x)&&x>=18&&x<=110;
  const reliable=valid(generated)&&valid(reference)&&(declared==null||Math.abs(reference-declared)<=10);
  return {generated,reference,declared,reliable,delta:reliable?Math.round((generated-reference)*10)/10:null};
}
// 16.0.7.3: explicit profile age overrides inferred age prose, without changing stored identity.
function canonicalAgeText(c,text){
  const a=canonicalPhotoAge(c); if(a==null)return String(text||'');
  return String(text||'').replace(/\b(?:in (?:her|his|their) (?:early |mid[- ]?|late )?\d{2}s|(?:early |mid[- ]?|late )?\d{2}s[- ]aged)\b/gi,`aged ${a}`).replace(/\b\d{1,3}[- ](?:years?[- ]old|year[- ]old)\b/gi,`${a} years old`);
}
// 16.0.7.4: resolve ordinary scene conflicts before assembling identity instructions.
function photoRequestDetails(asked=[]){
  return [...new Set(asked.filter(Boolean).map(x=>String(x).trim().replace(/^(?:close[- ]?up[. :,;-]+)+/i,'')).filter(Boolean))];
}
function cleanPhotoScene(shot,opt={}){
  let t=String(shot||'').replace(/^CAMERA PRIORITY: .*? Scene: /s,'').split(' CAMERA GEOMETRY 16067:')[0];
  if(isDetailPhoto(t)) return t.trim();
  const explicit=(opt.asked||[]).join('; ')||t;
  const direct=/\bselfie\b/i.test(explicit)&&!/mirror|oglind|tripod|timer|trepied/i.test(explicit);
  const close=!t.includes('Exactly one person in the photo, visible from head to feet without cropping') && /close[- ]?up|close selfie|headshot|prim[- ]plan|de aproape|chest up|head and shoulders/i.test(explicit);
  if(direct && !/\bselfie\b/i.test(t))t='Direct selfie. '+t;
  if(direct){t=t.replace(/\b(?:in|with|using) both hands\b/gi,'in one hand');
    if(!/second phone|spare phone|another phone/i.test(explicit)) t=t.replace(/,?\s*(?:and\s+)?(?:holding|holds|with) (?:a|the|her|his) (?:mobile |smart)?phone (?:in (?:her|his|the) (?:other |free )?hand)?/gi,'');
  }
  if(close){
    t=t.replace(/\b(?:from (?:the )?head (?:down )?to (?:the )?(?:thighs|knees|feet|toe)|full[- ]body|whole body|wide shot)\b/gi,'head and shoulders');
    t=t.replace(/,?\s*(?:thick |warm |woollen |wool )*(?:wool |knitted )?(?:socks|stockings|shoes|slippers|boots) visible (?:at the bottom(?: of (?:the )?frame)?|in (?:the )?frame)/gi,'');
    if(!/close[- ]?up|close selfie|headshot|prim[- ]plan|de aproape/i.test(t))t='Close-up. '+t;
  }
  if(/hold(?:s|ing)?[^.;]{0,100}\b(?:mug|cup)\b/i.test(t)&&!/second|another|two (?:cups|mugs)/i.test(explicit)){
    t=t.replace(/\s+and (?:a|the) (?:ceramic )?(?:mug|cup) resting on the bench beside (?:her|him|them)/gi,'');
  }
  return t.trim();
}
function photoHairAllowsMoisture(shot){
  const text = String(shot || '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const dry = /\b(?:dry hair|hair (?:is |stays )?dry|(?:no|without|not) (?:wet|damp|soaked)(?:[- ]looking)? hair|par(?:ul)? uscat|parul (?:ramane|este) uscat|fara par (?:ud|umed)|parul nu (?:e|este) (?:ud|umed))\b/;
  if(dry.test(text)) return false;
  return /\b(?:wet hair|damp hair|soaked hair|hair (?:is |looks )?(?:wet|damp|soaked)|par(?:ul)? (?:ud|umed)|parul (?:este|e) (?:ud|umed)|in the shower|taking a shower|showering|swimming|face dus|sub dus|inoata)\b/.test(text);
}
function photoHairInstruction(shot){
  return photoHairAllowsMoisture(shot)
    ? 'Match the hair state requested by the scene while preserving its reference color, hairline and texture. '
    : 'Keep the hair naturally dry, with distinct strands and the texture shown in the portrait. Keep the reference hairstyle unless the current scene requests different styling. Avoid a slick, clumped or gelled finish. ';
}
function ageIdentityLead(c,opt={},shot=''){
  const a = opt.chatIdentity ? null : canonicalPhotoAge(c);
  return 'PERMANENT IDENTITY: preserve the reference facial features, natural skin texture, hair color and body proportions. ' +
    (a == null ? 'Keep the reference apparent age. ' : `The character is ${a} years old; preserve this exact adult age appearance without aging or rejuvenating. `) +
    'Scene, clothing, pose and lighting must not change identity. Preserve the reference hair color under changing light. Do not introduce gray or white strands unless present in the canonical reference. ' + photoHairInstruction(shot);
}
function ageReviewNeeded(r){if(r?.lk?.ageInfo?.reliable===false)return false;return !!(r?.lk?.bad?.includes('age') || r?.lookWarn?.includes('vârsta aparentă') || (Number.isFinite(r?.lk?.age)&&Math.abs(r.lk.age)>=8));}
function photoDetails62(m){const d=m.photoDiagnostic; if(!d)return '';const f=n=>Number.isFinite(n)?String(Math.round(n*1000)/1000):'—';const rw=d.runware;return [factLine(m),d.visualAttempts?.length?'Încercări evaluator: '+JSON.stringify(d.visualAttempts):'','Diagnostic '+(d.version||'16.0.6.4')+' · '+d.status,'Vârstă declarată: '+f(d.age)+' · abatere față de reper: '+f(d.ageDelta),d.ageSource?'Sursa vârstei: '+d.ageSource.source+(d.ageSource.min!=null?' · interval '+d.ageSource.min+'–'+d.ageSource.max:''):'',d.ageInfo?'Estimare locală: imagine '+f(d.ageInfo.generated)+' / reper '+f(d.ageInfo.reference)+' · '+(d.ageInfo.reliable?'plauzibilă':'nesigură'):' ','Față: '+f(d.face)+' · prag '+f(d.faceLimit)+' · corp: '+f(d.body)+' · prag '+f(d.bodyLimit),rw?'Runware: '+rw.model+' · '+rw.refs+' repere · '+rw.w+'×'+rw.h:'Metadate Runware indisponibile pentru imaginea finală',rw?.taskUUID?'Cerere imagine finală: '+rw.taskUUID:'',rw?.prompt?'Prompt efectiv al cererii: '+rw.prompt:'',rw?.referenceManifest?'Repere efective (ordine, octeți, rezoluție, SHA-256): '+JSON.stringify(rw.referenceManifest.map(({thumbnail,...r})=>r)):'',rw?.params?'Parametri: '+JSON.stringify(rw.params):'',d.visualStatus?'Comparație vizuală: '+d.visualStatus:'',d.chatBodyRef?'Reper de corp ales: '+chatBodyRefLabel(d.chatBodyRef):'',d.visualBodyVisibility?'Vizibilitate corp: '+BODY_VISIBILITY_RO[d.visualBodyVisibility]+(d.visualBodyEvidence?' · '+d.visualBodyEvidence:''):'',d.visualBustVisibility?'Vizibilitate bust: '+BODY_VISIBILITY_RO[d.visualBustVisibility]+(d.visualBustEvidence?' · '+d.visualBustEvidence:''):'',d.visualError?'Eroare evaluator: '+d.visualError:'',Object.hasOwn(d,'visualAsked')?'Respectarea cererii: '+f(d.visualAsked)+' / 10':'',d.visualMissing?.length?'Detalii neîndeplinite: '+d.visualMissing.join('; '):'',d.visualFix?'Corecție evaluator: '+d.visualFix:'',d.physFail?'Măsurarea profilului a căzut: '+d.physFail:'',d.anatomy?.length?'Control la recepție: '+d.anatomy.map((x,i)=>(i+1)+'. '+x.verdict+(x.fd!=null?' · fața '+idPct(x.fd)+'%':'')+(x.why?' ('+x.why+')':'')+(x.noBody?' · corp necomparat ('+x.noBody+')':'')+(x.issue?' · '+x.issue:'')+(x.retry?' · după: '+x.retry:'')).join(' — '):'',d.visualAnatomy?'Audit anatomie: '+JSON.stringify(d.visualAnatomy):'',physDiagLine(d),d.visualLimbIntegrity?'Integritate membre: '+d.visualLimbIntegrity:'',Object.hasOwn(d,'visualHands')?'Mâini: '+f(d.visualHands)+' / 10 · încadrare: '+f(d.visualFraming)+' / 10':'',d.calls?.length?'Cereri Runware din interval (pot include fundal): '+JSON.stringify(d.calls):''].filter(Boolean).join('\n');}
function photoReferenceThumbs(m){const refs=m?.photoDiagnostic?.runware?.referenceManifest||[];return refs.length?`<div><small>Repere Runware efective (miniaturi locale)</small><div style="display:flex;flex-wrap:wrap;gap:8px">${refs.map(r=>`<div><small>Reper ${esc(String(r.index))}</small>${m.photoDiagnostic.runware.thumbs?`<img style="display:block;width:96px;height:auto" data-rt="${esc(m.id)}" data-ri="${+r.index||0}" alt="Reper ${esc(String(r.index))}">`:/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.thumbnail||'')?`<img style="display:block;width:96px;height:auto" src="${esc(r.thumbnail)}" alt="Reper ${esc(String(r.index))}">`:'<small>Miniatură indisponibilă</small>'}</div>`).join('')}</div></div>`:'';}
function idPrompt(c, shot, fr, R, fix, two, opt = {}){
  const phys = opt.chatIdentity ? chatIdentityText(c, R && R.id, {shot, faceOnly:fr && fr.faceOnly, exposure:opt.requestedExposure || exposureMode(shot)}) : physFull(c, R && R.id, shot) ? ` Permanent physical traits (exactly as in the reference): ${physFull(c, R && R.id, shot)}.` : '';
  const requestedBodyChange = !opt.sceneWardrobe && /(?:bust|breasts?|chest|s[âa]nii?|ț[âa]țele)[^.!?]{0,45}(?:mai mare|larger|bigger|increase|mai mic|smaller|reduce|mai proeminent|more prominent)|(?:mai mare|larger|bigger|increase|mai mic|smaller|reduce|mai proeminent|more prominent)[^.!?]{0,45}(?:bust|breasts?|chest|s[âa]nii?|ț[âa]țele)/i.test(String(shot || ''));
  const bodyChangePriority = requestedBodyChange ? ' USER-REQUESTED BODY CHANGE OVERRIDE: this scene explicitly requests a change to bust size. Apply the requested increase or decrease clearly to the bust only; the body reference is a baseline, not a constraint against this explicit change. Keep the face, age, hair, waist, hips and all other unrequested traits unchanged.' : ' Do not reduce a prominent bust, slim the torso, widen/narrow the waist, or otherwise idealize, enlarge, shrink or redesign the body.';
  const nx = two && R && R.extra ? R.extra.length : 0;
  const refs = two
    ? 'image 1 is a close-up of the face (the exact identity to keep: face shape, eyes, eyebrows, nose, lips, skin tone and skin texture), ' + (R && R.bodyFrom === 'intreaga' ? 'image 2 shows the same person\'s exact body: build, weight, bust size and shape, waist, belly, hips, arms and legs, plus hair and skin tone; reproduce that body exactly, but NOT its clothes, pose or background' : 'image 2 is the best available body reference: preserve the exact visible build and proportions, especially bust size and shape, shoulders, waist, hips and overall silhouette; do not shrink or idealize the body') + (nx ? `, image${nx > 1 ? 's 3 and 4 are' : ' 3 is'} the same face from other angles` : '')
    : 'the single image is the identity reference; use the stated permanent body traits where the body is not visible';
  return `${ageIdentityLead(c,opt,shot)}${(opt.requestedExposure || exposureMode(shot)) === 'clothed' ? physLine(c, fr, {shot, bust:!requestedBodyChange}) : ''}${stilLead(c.stil)}${opt.sceneWardrobe ? CHAT_PHOTO_CONTINUITY + ' ' : ''}${fr.p}. ${shot}.${fix ? ` Important corrections from the previous attempt: ${fix}.` : ''} IDENTITY LOCK — the reference images define one specific character, not a lookalike. Reproduce the same individual: preserve face shape, eye spacing and shape, eyebrows, nose, lips, jaw, apparent age, skin tone and texture, hairline, hair color, curl/strand texture and hairstyle. BODY IDENTITY LOCK — match the available body reference and permanent traits. ${requestedBodyChange || fr.k === 'close' ? '' : BUST_FIDELITY} Preserve the same visible body build and proportions, including the exact relative bust size and shape, shoulders, waist, hips, belly, arms and legs. ${bodyChangePriority} ${refs}.${phys} SCENE FLEXIBILITY — do not copy the reference photo's background, outfit, pose, expression, camera angle or framing. Those are allowed to change and must follow the current scene description above. Change only temporary details required by the scene; the character's identity and natural body proportions stay fixed. ${STIL_TAG[c.stil || 'photo']}`;
}
// încadrarea scrisă explicit la început (altfel modelul copiază încadrarea referinței)
/* ═════════ 🎬 10.1 cadrul scenei: poza arată exact momentul din conversație ═════════
   (S2) Starea scenei, ținută la zi: personajul notează singur, doar când se schimbă ceva, [cadru: unde, pe ce | poziția | ce poartă |
        ce ține în mâini | cu tine: da/nu] (ca [stare:] și [acum:]); planificatorul pozei pornește de la cadrul notat, nu doar de la
        ultimele mesaje. Fără apeluri în plus.
   (S1) Camera din ochii tăi: când ești fizic lângă personaj în scenă, poza e ce vezi tu de unde ești (nu un selfie de-al ei).
   (S4) Cadrul propus: la pozele cerute de tine, vezi pe scurt ce a înțeles planificatorul și corectezi înainte să se facă poza.
   (S5) Decorul pozei dinainte: dacă locul e același, generatorul primește și camera din poza anterioară, cu persoana acoperită
        (ca să nu-i copieze poziția sau hainele), deci pereții, mobila și lumina rămân aceleași.
   (S8) Poziția măsurată în telefon (MoveNet): fiecare schiță e clasificată (în picioare, așezată, întinsă, în genunchi; unde sunt
        mâinile) și comparată cu planul; o contradicție clară pierde la alegere. Gratuit. */
const FRAME_RE = /\s*\[cadru:\s*([^\]\n]{3,320})\]/gi;
const FRAME_EMPTY = /^(nimic|niciuna|nici una|-|—|nu|n\/a|\?)$/i;
function parseFrame(raw, mid){
  const parts = String(raw || '').split('|').map(x => x.trim());
  let w = null; const mw = (parts[parts.length - 1] || '').match(/^cu\s+[^:|]{1,40}:\s*(da|nu)\b/i);
  if(mw){ w = /^da$/i.test(mw[1]); parts.pop(); }
  const cl = x => FRAME_EMPTY.test(x || '') ? '' : String(x || '').slice(0, 140);
  return {t:String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 320), loc:cl(parts[0]), pos:cl(parts[1]), out:cl(parts[2]), hands:cl(parts[3]), w, ts:Date.now(), mid:mid || null};
}
const frameFresh = ch => ch && ch.frame && ch.frame.t && Date.now() - (ch.frame.ts || 0) < 12 * 36e5 ? ch.frame : null;
// pentru planificator: cadrul notat + câte mesaje au mai trecut de atunci (ele pot schimba ceva)
function frameLine(c, ch, exclude){
  const f = frameFresh(ch); if(!f) return '';
  const ms = ch.msgs.filter(x => x !== exclude && x.text && !x.err && !x.pending), i = f.mid ? ms.findIndex(x => x.id === f.mid) : -1, n = i >= 0 ? ms.length - 1 - i : null;
  return `Live frame noted by ${c.name} about the scene, kept up to date message by message (Romanian: where and on what | body position | outfit | in the hands | with ${S.userName.trim() || 'User'}: da/nu): ${f.t}\nThis live frame is the current truth for the place, the body position, the outfit and the objects in the hands${n ? `, unless one of the ${n} message${n > 1 ? 's' : ''} written after it changed something` : ''}.\n`;
}
const povOn = (together) => S.pov !== 'off' && !together;
const POV_RE = /point[- ]of[- ]view|\bpov\b|through (his|her|their|\w+'s) eyes|seen by (him|the person (who is )?with)/i;
const povRule = (c, u, together) => povOn(together) ? `\n4c. Point of view: if ${u} is physically with ${c.name} in the scene right now (in the same room, next to each other: the live frame or the latest messages say so), the camera is "photo from ${u}'s point of view": the picture shows exactly what ${u} sees from where he is (sitting beside her: close, from the side; across the table: from across the table; standing in the doorway: from the doorway), at his eye level. ${c.name} is NOT holding a phone and is NOT taking a selfie: she is doing what the scene says and may look at ${u}, into the camera. ${u} is never visible in the picture, except his hand or forearm entering the frame when the action involves it. Use the selfie cameras only when they are apart, or when ${c.name} explicitly takes a selfie.` : '';
const camEnum = (u, together) => `${povOn(together) ? `photo from ${u}'s point of view | ` : ''}selfie | mirror selfie | phone propped up with timer | close-up selfie`;
// cheile în plus din răspunsul planificatorului: mâinile, poziția pe categorii, dacă ești de față, dacă locul și ținuta sunt aceleași, rezumatul în română
const PLAN_WHERE_X = `,"hands":"what is in the hands, or empty","posture":"standing | sitting | lying | kneeling | other","with_user":false`;
const planKeysX = ch => `\n "same_place":${ch.where ? 'true or false: is this photo in exactly the same place and room as the last known state' : 'false'},"same_outfit":${ch.where ? 'true or false: is the outfit exactly the same as in the last known state' : 'false'},\n "ro":{"camera":"în română, 2-6 cuvinte: cine face poza și de unde","loc":"în română: locul și pe ce stă","pozitie":"în română: poziția corpului","tinuta":"în română: ce poartă","maini":"în română: ce ține în mâini sau ce fac mâinile"},`;
const CAM_FORCE = {pov:u => `photo from ${u}'s point of view (he is with her; she is not holding a phone)`, selfie:() => 'selfie taken by her at arm\'s length', mirror:() => 'mirror selfie, standing in front of a mirror', timer:() => 'phone propped up with timer, whole body visible', close:() => 'close-up selfie, head and shoulders'};
const CAM_RO = {pov:'👁️ Din ochii tăi', selfie:'🤳 Selfie', mirror:'🪞 Oglindă', timer:'⏱️ Telefon sprijinit', close:'🔍 Prim-plan'};
const planFixBlock = (u, fix, cam) => (fix || cam) ? `\n${u.toUpperCase()} CORRECTED THE PROPOSED FRAME (this overrides the conversation, the live frame and the last known state; change only what the correction says and keep the rest):${cam && CAM_FORCE[cam] ? `\n- camera must be: ${CAM_FORCE[cam](u)}` : ''}${fix ? `\n- in Romanian: «${String(fix).slice(0, 400)}»` : ''}\n` : '';
const camKey = (cam, shot) => { const t = String(cam || '') + ' ' + String(shot || '').slice(0, 160); return POV_RE.test(t) ? 'pov' : /close[- ]?up/i.test(cam || '') ? 'close' : /mirror/i.test(cam || '') ? 'mirror' : /propped|timer|tripod/i.test(cam || '') ? 'timer' : /selfie/i.test(cam || '') ? 'selfie' : ''; };
const POSTURES = ['standing', 'sitting', 'lying', 'kneeling'];
function postureFromText(t){
  t = String(t || '').toLowerCase(); let best = null, at = 1e9;
  const R = {lying:/\b(lying|lies|laying|sprawled|stretched out|reclining flat|on (her|his) (back|stomach|belly|side))\b/, sitting:/\b(sitting|seated|sits|perched|curled up|cross-legged|straddling)\b/, kneeling:/\b(kneeling|kneels|on (her|his) knees|on all fours|crouching|squatting)\b/, standing:/\b(standing|stands|walking|leaning against|dancing|on tiptoe)\b/};
  for(const [k, re] of Object.entries(R)){ const m = t.match(re); if(m && m.index < at){ at = m.index; best = k; } }
  return best;
}
// după răspunsul planificatorului: camera POV ajunge sigur în descriere; starea primește mâinile, poziția și dacă ești de față
function planPost(c, ch, j, shot, cam, u){
  const key = camKey(cam, shot), pov = key === 'pov';
  if(pov && !POV_RE.test(shot)) shot = `Photo from the point of view of ${u}, who is with ${c.name} in the scene; she is not holding a phone. ${shot}`;
  const W = j.where && typeof j.where === 'object' ? j.where : {};
  const posture = POSTURES.includes(String(W.posture || '').toLowerCase().trim()) ? String(W.posture).toLowerCase().trim() : postureFromText((W.position || '') + '. ' + shot);
  if(ch.where){ if(W.hands) ch.where.hands = String(W.hands).slice(0, 160); if(posture) ch.where.posture = posture; ch.where.cam = key || undefined; if(W.with_user === true || pov) ch.where.withUser = true; }
  const ro = j.ro && typeof j.ro === 'object' ? Object.fromEntries(['camera', 'loc', 'pozitie', 'tinuta', 'maini'].map(k => [k, faraLiniute(String(j.ro[k] || '').replace(/[<>]/g, '').trim()).slice(0, 160)])) : null;
  return {shot, pov, cam:key, posture, ro, samePlace:j.same_place === true, sameOutfit:j.same_outfit === true};
}
/* ── (S4) cadrul propus, înainte de poză ── */
const prevWanted = (ch, spont, target, mode) => S.shotPrev !== 'off' && spont !== true && (!target || mode === 'new') && !(typeof call !== 'undefined' && call)
  && chat === ch && !$('#vChat').hidden && document.visibilityState === 'visible';
const FRAME_ROWS = [['camera', '📷 Camera'], ['loc', '📍 Locul'], ['pozitie', '🧍 Poziția'], ['tinuta', '👗 Ținuta'], ['maini', '✋ În mâini']];
function frameRows(pl){
  const w = pl.where || {}, ro = pl.ro || {};
  const fb = {camera:CAM_RO[pl.cam] ? CAM_RO[pl.cam].replace(/^\S+\s/, '') : '', loc:[w.place, w.room].filter(Boolean).join(', '), pozitie:w.position || '', tinuta:w.outfit || '', maini:w.hands || ''};
  return FRAME_ROWS.map(([k, l]) => [l, ro[k] || fb[k] || '']).filter(x => x[1]);
}
// întoarce {go:true} | {fix, cam} (reface cadrul) | {cancel:true}; dacă nu atingi nimic 30 s, poza pornește singură
function shotPreview(c, pl, n, signal){
  return new Promise(res => {
    const rows = frameRows(pl), cams = ['pov', 'selfie', 'mirror', 'timer', 'close'].filter(k => k !== 'pov' || povOn(pl.together));
    openSheet(`<h4>🎬 Cadrul propus</h4><div class="pad frp">
      <div class="frl">${rows.map(r => `<div><b>${r[0]}</b><span>${esc(r[1])}</span></div>`).join('') || '<div><span>' + esc(String(pl.shot || '').slice(0, 220)) + '</span></div>'}</div>
      <label>Altă cameră</label>
      <div class="chipset" id="fpCam">${cams.map(k => `<button type="button" data-cam="${k}"${k === pl.cam ? ' class="on"' : ''}>${CAM_RO[k]}</button>`).join('')}</div>
      <textarea id="fpFix" rows="2" maxlength="400" placeholder="Ce nu e bine? ex.: stă pe scaun, nu pe canapea; are rochia roșie"></textarea>
      <div class="btns" style="margin-top:10px"><button class="btn" id="fpNo">Renunță</button><button class="btn pri" id="fpGo">📸 Fă poza<span id="fpT"></span></button></div>
      <label class="hint frpoff"><input type="checkbox" id="fpOff"> Nu mai întreba înainte de poză (repornești din Setări → Poze)</label>
      ${n ? '<p class="hint">Cadrul a fost refăcut după corectura ta.</p>' : ''}</div>`);
    const scrim = [...$$('.scrim')].pop(); let done = false, left = 30, cam = '';
    const fin = v => { if(done) return; done = true; clearInterval(iv);
      if($('#fpOff') && $('#fpOff').checked && !v.cancel){ S.shotPrev = 'off'; saveSettings(); toast('Nu mai întreb înainte de poză. Repornești din Setări → Poze.', 3500); }
      if(scrim && document.body.contains(scrim)) scrim.remove(); res(v); };
    const stop = () => { left = -1; const e = $('#fpT'); if(e) e.textContent = ''; };
    const send = () => { const fix = ($('#fpFix').value || '').trim(); fin(fix || cam ? {fix, cam} : {go:true}); };
    const iv = setInterval(() => {
      if(signal && signal.aborted) return fin({go:true});                           // ⏹ Oprește: framePreview vede semnalul și oprește poza
      if(!scrim || !document.body.contains(scrim)) return fin({go:true});          // închisă din afară: poza merge mai departe
      if(left < 0) return; left--; const e = $('#fpT'); if(e) e.textContent = left > 0 ? ` (${left})` : '';
      if(left <= 0) fin({go:true});
    }, 1000);
    $('#fpT').textContent = ' (30)';
    $('#fpGo').onclick = send;
    $('#fpNo').onclick = () => fin({cancel:true});
    $('#fpFix').oninput = () => { stop(); $('#fpGo').firstChild.textContent = ($('#fpFix').value.trim() || cam) ? '✏️ Reface cadrul' : '📸 Fă poza'; };
    $('#fpFix').onfocus = stop;
    $$('#fpCam button').forEach(b => b.onclick = () => { stop(); cam = b.dataset.cam === pl.cam ? '' : b.dataset.cam; $$('#fpCam button').forEach(x => x.classList.toggle('on', x.dataset.cam === (cam || pl.cam)));
      $('#fpGo').firstChild.textContent = ($('#fpFix').value.trim() || cam) ? '✏️ Reface cadrul' : '📸 Fă poza'; });
  });
}
async function framePreview(c, ch, m, pl, o){
  if(!prevWanted(ch, o.spont, o.target, o.mode)) return pl;
  for(let n = 0; n < 4; n++){
    pstage(o.signal, '🎬 Așteaptă să confirmi cadrul', 30);
    const d = await shotPreview(c, pl, n, o.signal);
    if(o.signal && o.signal.aborted){ const e = new Error('Oprit'); e.name = 'AbortError'; throw e; }
    if(d.cancel){ const e = new Error('Renunțat'); e.name = 'AbortError'; e.cancelFrame = true; throw e; }
    if(d.go || n === 3) return pl;
    pstage(o.signal, '🎬 Reface cadrul după corectura ta', 26);
    pl = await planShot(c, ch, {promised:o.promised, exclude:m, signal:o.signal, together:o.together, fix:d.fix || '', cam:d.cam || '', requestedExposure:pl.requestedExposure,solo:!!pl.composition});
    pl.fixed = (pl.fixed || 0) + 1;
  }
  return pl;
}
/* ── (S5) decorul pozei dinainte ── */
const sceneRefOn = (c, opt = {}) => S.sceneRef !== 'off' && S.imgProv === 'runware' && !opt.together && !opt.partner && (c.stil || 'photo') === 'photo';
// poza dinainte cu persoana acoperită cu gri: rămâne doar camera (pereți, mobilă, lumină); null dacă persoana ocupă aproape tot cadrul
async function sceneBackdrop(blob){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W0 = im.naturalWidth, H0 = im.naturalHeight, k = Math.min(1, 768 / Math.max(W0, H0)), W = Math.round(W0 * k), H = Math.round(H0 * k);
    const mask = await segMask(im), N = 256, on = new Uint8Array(N * N); let cnt = 0;
    for(let i = 0; i < N * N; i++) if(mask[i] >= .35) on[i] = 1;
    const dil = new Uint8Array(N * N), R = 4;   // puțin mai lat decât persoana, ca să nu rămână conturul ei
    for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ let v = 0; for(let dy = -R; dy <= R && !v; dy++){ const yy = y + dy; if(yy < 0 || yy >= N) continue; for(let dx = -R; dx <= R; dx++){ const xx = x + dx; if(xx >= 0 && xx < N && on[yy * N + xx]){ v = 1; break; } } } dil[y * N + x] = v; cnt += v; }
    const frac = cnt / (N * N); if(frac > .62 || frac < .01) return null;
    const mc = document.createElement('canvas'); mc.width = mc.height = N; const mg = mc.getContext('2d'), id = mg.createImageData(N, N);
    for(let i = 0; i < N * N; i++){ id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 128; id.data[i * 4 + 3] = dil[i] ? 255 : 0; }
    mg.putImageData(id, 0, 0);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.drawImage(im, 0, 0, W, H); g.imageSmoothingEnabled = true; g.drawImage(mc, 0, 0, W, H);
    const out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); if(out) out.frac = Math.round(frac * 100) / 100;
    return out;
  }catch(e){jErr(e,'sceneBackdrop'); return null; } finally { URL.revokeObjectURL(u); }
}
// ultima poză din aceeași scenă (cel mult 6 ore în urmă), doar dacă planificatorul spune că locul e același
function prevSceneMsg(ch, m){
  const i = ch.msgs.indexOf(m), list = (i >= 0 ? ch.msgs.slice(0, i) : ch.msgs).filter(x => x !== m);
  for(let k = list.length - 1; k >= 0 && k >= list.length - 40; k--){ const x = list[k];
    if(x.role === 'ai' && x.img && !x.err && !x.pendingImg){ return !x.together && !x.people && x.where && Date.now() - (x.ts || 0) < 6 * 36e5 ? x : null; } }
  return null;
}
async function sceneOptOf(c, ch, m, pl, together, standard = false){
  const o = {posture:pl.posture || null, pov:!!pl.pov, faceOnly:!!pl.faceOnly};
  if(standard || pl.faceOnly || isDetailPhoto(pl.shot)) return o;
  try{
    if(sceneRefOn(c, {together}) && pl.samePlace && !(pl.people && pl.people.length)){
      const pm = prevSceneMsg(ch, m), b = pm ? await DB.get(pm.img).catch(e => (jErr(e,'sceneOptOf'),null)) : null;
      if(b && framingOf(pm.scene || '').k !== 'close'){ const bd = await sceneBackdrop(b); if(bd){ o.sref = bd; o.srefOutfit = !!pl.sameOutfit; } }
    }
  }catch(e){jErr(e,'sceneOptOf');}
  return o;
}
// „🎲 Altă variantă (aceeași scenă)”: decorul vine chiar din poza respinsă, în afară de cazul în care ai respins-o pentru scenă
async function sceneOptSame(c, target, opt = {}){
  const w = target.where || {}, o = {posture:w.posture || postureFromText(target.scene), pov:POV_RE.test(target.scene || '')};
  if(target.photoComposition) o.composition = target.photoComposition;
  if(['clothed', 'topless', 'full', 'explicit'].includes(target.requestedExposure)) o.requestedExposure = target.requestedExposure;
  try{
    if(!isDetailPhoto(target.scene) && sceneRefOn(c, {together:!!target.together}) && opt.miss !== 'scene' && target.img && !target.people && framingOf(target.scene || '').k !== 'close'){
      const b = await DB.get(target.img).catch(e => (jErr(e,'sceneOptSame'),null)), bd = b ? await sceneBackdrop(b) : null; if(bd) o.sref = bd; }
  }catch(e){jErr(e,'sceneOptSame');}
  return o;
}
const srefText = n => ` Image ${n} shows the room of this same scene from the previous photo, with the person covered by a flat grey shape: reproduce the same room exactly (walls, furniture, objects, colours, materials and light). The grey shape is not part of the scene: ignore it, and take the person's position, pose, outfit and the camera angle only from this text.`;
/* ── (S8) poziția, măsurată în telefon ── */
const postureCache = new WeakMap();
async function postureOf(blob){
  if(!blob) return null;
  if(postureCache.has(blob)) return postureCache.get(blob);
  const p = (async () => {
    const b = (await personCrop(blob).catch(e => (jErr(e,'postureOf'),null))) || blob, u = URL.createObjectURL(b);
    try{ const im = await loadImgEl(u); return postureFromKp(await crPose(im), im.naturalWidth, im.naturalHeight); }
    catch(e){jErr(e,'postureOf'); return null; } finally { URL.revokeObjectURL(u); }
  })();
  postureCache.set(blob, p); return p;
}
// din cele 17 puncte MoveNet: k = poziția (null dacă picioarele nu se văd destul), h = unde e fiecare mână care se vede
function postureFromKp(kp, W, H){
  if(!kp) return null;
  const ok = i => kp[i] && kp[i][2] >= .3; if(![5, 6, 11, 12].every(ok)) return null;
  const mid = (a, b) => [(kp[a][0] + kp[b][0]) / 2, (kp[a][1] + kp[b][1]) / 2], sh = mid(5, 6), hp = mid(11, 12);
  const sw = Math.hypot(kp[5][0] - kp[6][0], kp[5][1] - kp[6][1]), len = Math.hypot(hp[0] - sh[0], hp[1] - sh[1]); if(len < H * .04) return null;
  const tilt = Math.atan2(Math.abs(hp[0] - sh[0]), Math.abs(hp[1] - sh[1])) * 180 / Math.PI;   // 0 = trunchi vertical, 90 = orizontal
  const o = {tilt:Math.round(tilt), k:null, h:[]};
  const kn = ok(13) && ok(14) ? mid(13, 14) : ok(13) ? kp[13] : ok(14) ? kp[14] : null, an = ok(15) && ok(16) ? mid(15, 16) : ok(15) ? kp[15] : ok(16) ? kp[16] : null;
  if(tilt >= 62) o.k = 'lying';
  else if(kn && tilt <= 35){
    const thV = (kn[1] - hp[1]) / len, thH = Math.abs(kn[0] - hp[0]) / len;                      // coapsa: cât coboară, cât merge lateral
    if(an){ const shV = (an[1] - kn[1]) / len;
      if(thV >= .78 && shV >= .45) o.k = 'standing';   // 10.3: în picioare, coapsa e cam cât trunchiul
      else if(thV >= .5 && shV < .2) o.k = 'kneeling';
      else if(thV < .68) o.k = 'sitting'; }   // 10.3: așezată, văzută din față: coapsa vine spre aparat și pare scurtă
    else if(thV < .3 && (thH > .25 || thV < .15)) o.k = 'sitting';
  }
  const hw = Math.max(sw, len * .5);
  for(const [w, s] of [[9, 5], [10, 6]]){ if(!ok(w)) continue; const p = kp[w];
    if(ok(0) && Math.hypot(p[0] - kp[0][0], p[1] - kp[0][1]) < hw * .7) o.h.push('face');
    else if(p[1] < Math.min(kp[5][1], kp[6][1]) - hw * .15) o.h.push('up');
    else if(Math.hypot(p[0] - kp[s + 6][0], p[1] - kp[s + 6][1]) < hw * .45) o.h.push('hips');
    else o.h.push('down'); }
  return o;
}
const HANDS_WANT = [['up', /\b(arms? (raised|up|above)|hands? (raised|above|behind (her|his) head|in (her|his) hair|through (her|his) hair)|stretching|waving)\b/i],
  ['face', /\bhand (on|under|against|at|covering) (her|his) (chin|cheek|face|mouth|lips)\b|\bchin (resting )?(on|in) (her|his) hand\b/i],
  ['hips', /\bhands? on (her|his) (hips?|waist)\b/i]];
// cât pierde o schiță la alegere când poziția măsurată contrazice clar planul (0 = se potrivește sau nu se poate ști)
function poseCmp(ps, want, shot){
  if(!ps) return {pen:0};
  const o = {pen:0, k:ps.k, want:want || null};
  if(want && ps.k && ps.k !== want){
    const pair = [want, ps.k].sort().join('+');
    // întinsă văzută de sus poate părea verticală, iar „șade” și „în genunchi” se confundă: se penalizează doar contradicțiile clare
    if(pair === 'lying+standing' || pair === 'sitting+standing' || pair === 'kneeling+standing'){ o.pen = .09; o.bad = true; }
    else if(pair === 'lying+sitting' && ps.k === 'lying' && ps.tilt >= 72){ o.pen = .05; o.bad = true; }
  }
  const hw = HANDS_WANT.find(x => x[1].test(String(shot || '')));
  if(hw && ps.h && ps.h.length){ o.hw = hw[0]; if(!ps.h.includes(hw[0])){ o.pen += .03; o.hbad = true; } }
  return o;
}
const poseOn = (c, opt = {}) => S.poseCheck !== 'off' && !opt.together && !opt.partner && (c.stil || 'photo') === 'photo';
async function poseOfDraft(c, x, shot, opt = {}){
  if(!poseOn(c, opt) || framingOf(shot).k === 'close') return null;
  try{ return poseCmp(await postureOf(x.blob), opt.posture || postureFromText(shot), shot); }catch(e){jErr(e,'poseOfDraft'); return null; }
}
const posePen = x => x && x.ps ? x.ps.pen || 0 : 0;
const POSE_RO = {standing:'în picioare', sitting:'așezată', lying:'întinsă', kneeling:'în genunchi'};
const HAND_RO = {up:'mâna ridicată', face:'mâna la față', hips:'mâna pe șold'};
function poseLineRo(ps){
  if(!ps || (!ps.k && !ps.hw)) return '';
  const a = [];
  if(ps.k) a.push(ps.want && ps.want !== ps.k ? `${POSE_RO[ps.k]} (planul: ${POSE_RO[ps.want] || ps.want})${ps.bad ? ' ⚠️' : ''}` : POSE_RO[ps.k] + (ps.want ? ' ✓' : ''));
  if(ps.hw) a.push(HAND_RO[ps.hw] + (ps.hbad ? ': nu se vede ⚠️' : ' ✓'));
  return a.join(' · ');
}
const DETAIL_PHOTO_PREFIX = 'Detail close-up: ';
const isDetailPhoto = shot => String(shot || '').trimStart().startsWith(DETAIL_PHOTO_PREFIX);
function framingOf(shot){
  if(isDetailPhoto(shot)) return {k:'close',p:'Tight close-up centered on the requested detail, filling the frame, sharp and unobstructed. Show surrounding features only when requested or needed to identify the detail.'};
  const t = cleanPhotoScene(shot).toLowerCase();
  if(t.includes('exactly one person in the photo, visible from head to feet without cropping')) return {k:'full',p:'Full-body photo of exactly one person, visible from head to feet without cropping'};
  if(/face only portrait/.test(t)) return {k:'close',faceOnly:true,p:'Tight facial portrait from hairline to just below chin, no torso, no extended camera arm; stationary camera'};
  if(POV_RE.test(t)){   // 10.1 (S1): din ochii tăi, nu selfie
    if(/close[- ]?up|headshot|face only/.test(t)) return {k:'close', pov:true, faceOnly:/headshot|face only/.test(t), p:'Close-up photo from the point of view of the person facing her, at eye level: head and shoulders; she is not holding a phone and it is not a selfie'};
    if(/full[- ]?body|head to (toe|feet)|whole body|wide shot|from the doorway|from across the room|from afar|walking|dancing/.test(t)) return {k:'full', pov:true, p:'Full-body photo from the point of view of the person who is with her in the room, seen from where he is, at eye level: her entire body visible from head to toe, the room around clearly visible; she is not holding a phone, no selfie arm, no mirror'};
    return {k:'mid', pov:true, p:'Photo from the point of view of the person who is with her, seen from where he is in the scene, at eye level: her body visible from head to thighs, the furniture she is on and the room around clearly visible; she is not holding a phone, no selfie arm, no mirror'};
  }
  if(/close[- ]?up|close selfie|headshot|face only|portrait of (her|his) face|prim[- ]plan|selfie de aproape|chest up|head and shoulders/.test(t)) return {k:'close', faceOnly:/headshot|face only|portrait of (her|his) face/.test(t), p:/mirror|oglind/.test(t) ? 'Close-up mirror photo, one reflection' : 'Close-up photo, head and shoulders; for a direct selfie the camera is outside the frame'};
  // 9.27: stă jos sau e întinsă (canapea, pat, fotoliu, scaun): selfie de aproape, cu locul pe care stă bine vizibil, nu oglindă
  const seated = /\b(sitting|seated|lying|lies|reclining|curled up|on the (sofa|couch|bed|armchair|chair|floor)|in bed)\b/.test(t);
  if(seated && !/propped|timer|tripod|self-timer/.test(t)) return {k:'mid', p:'Direct arm\'s-length selfie from a camera outside the frame, the character sitting or lying exactly as described, framed from the head down to the thighs, the supporting surface and surroundings clearly visible'};
  if(/mirror/.test(t)) return {k:'full', p:'Full-body mirror selfie: the whole body visible from head to feet in the mirror, the phone in her hand visible in the mirror, the room visible around'};
  if(/propped|timer|tripod|self-timer/.test(t)) return {k:'full', p:'Photo taken with the phone propped up on a shelf with the self-timer: the whole body visible from head to feet, the room around clearly visible, natural candid pose'};
  if(/full[- ]?body|head to (toe|feet)|whole body|wide shot|photo taken by someone|from afar|lying|kneeling|walking|dancing/.test(t)) return {k:'full', p:'Full-body photo: the entire body visible from head to toe, camera far enough to show the surroundings'};
  if(/selfie/.test(t)) return {k:'mid', p:'Direct arm\'s-length selfie from a camera outside the frame, framed from the head down to the thighs, the surroundings visible behind'};
  return {k:'mid', p:'Medium-wide photo: the body visible from head to knees, the surroundings clearly visible'};
}
// 2+3. planificatorul de scenă: conversația → starea personajului + descrierea pozei (+ camere noi ale casei)
// 8.9: etapele pozei, afișate în locul pozei care „se developează”
function pstage(signal, t, p){
  if(!busy || !signal || busy.signal !== signal || !live || !live.photo) return;
  live.stage = {t, p, pv:Math.max(live.stage ? live.stage.pv || 0 : 0, 0)};
  const el = $('#msgs .picload'); if(!el) return;
  const st = el.querySelector('.plst');
  if(st && st.textContent !== t){ st.textContent = t; st.classList.remove('chg'); void st.offsetWidth; st.classList.add('chg'); }
}
// 8.9.2: bara se umple continuu: urcă spre ținta etapei curente, tot mai încet, fără s-o atingă până nu trece la etapa următoare
function pTick(){
  if(!live || !live.photo || !live.stage) return;
  const g = live.stage, gap = g.p - (g.pv || 0);
  if(gap > 0) g.pv = (g.pv || 0) + Math.max(.03, gap * (g.p <= 30 ? .045 : g.p >= 95 ? .06 : .011));
  pDraw(g.pv);
}
function pDraw(v){
  const el = $('#msgs .picload'); if(!el) return;
  const bar = el.querySelector('.plbar i'), pc = el.querySelector('.plpct');
  if(bar) bar.style.width = Math.min(100, v) + '%';
  if(pc) pc.textContent = Math.min(100, Math.floor(v)) + '%';
}
/* 9.33: cererea ta de poză e respectată punct cu punct. Mesajele tale de după ultima poză (cel mult 3), dacă unul cere o poză,
   ajung la planificator cuvânt cu cuvânt, cu prioritate peste starea scenei; el le desface în detalii („asked”), aplicația
   verifică să fie toate în descriere (altfel le adaugă la început), iar verificarea pozei le punctează separat și reface poza
   dacă lipsesc. Regulile de siguranță rămân cum erau. */
const PHOTO_ASK = /(?:poz[ăaeiă]|pozez|pozeaz|fotografi|(?<!\p{L})foto(?!\p{L})|selfie|\b(?:photos?|pictures?|bust(?:ul)?\s+gol|piept(?:ul)?\s+gol|naked|nude|unclothed|without clothes)\b|vreau s[ăa] te v[ăa]d|vreau s[ăa] v[ăa]d cum ar[ăa]ți|ar[ăa]t[ăa]-?mi cum|f[ăa]-?[țt]i o|trimite-?mi o|trimite-?mi|d[ăa]-?mi o poz|ar[ăa]t[ăa]-?mi|arat[ăa]-?ți|s[ăa]-?mi ar[ăa]ți|s[ăa]-?ți v[ăa]d|vreau[^.!?]{0,40}s[ăa]-?mi ar[ăa]ți|vreau[^.!?]{0,40}s[ăa]-?ți v[ăa]d|vreau s[ăa] [îi]mi trimiți|dezbrac[ăa]-?te|scoate-?ți hainele|f[ăa]r[ăa] haine|nud[aă]?|goal[ăa]|gol complet|topless|bare breasts|bare chest|without a top|shirtless|genital(?:ia)?|genitals|vulva|vagina|penis|p[aă]r[țt]i intime|organe genitale|nuditate explicit[ăa]|explicit nude|f[ăa]r[ăa] sutien|(?:vreau|aș vrea|pot s[ăa]|las[ăa]-?m[ăa] s[ăa])[^.!?]{0,65}(?:poz[ăa]|fotografi|selfie|s[âa]nii?|ț[âa]țele|t[âa]țele|bustul|pieptul|corp(?:ul)?|nud[aă]?|goal[ăa]|dezbr[aă]cat|topless|sutien)|(?:s[âa]nii?|ț[âa]țele|t[âa]țele|bustul|pieptul)[^.!?]{0,40}(?:goi|goale|gol|dezbr[aă]cat|nud|ar[ăa]t|v[ăa]d|poz[ăa]|fotografi|la vedere|f[ăa]r[ăa] sutien))/iu;
// Clasifică expunerea cerută fără a transforma o cerere de bust gol într-o nuditate integrală.
function exposureMode(text){
  const t = String(text || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\b(rochi\w*|ruj\w*|pantofi\w*|tocuri|sandale|unghii|oja|bluz\w*|fust\w*|palton\w*|sacou\w*|geant\w*|colanti|ciorapi|culoar\w*|nuant\w*|tonuri|machiaj)((?: \w+){0,2}) nude\b/g, '$1$2 bej')   // 17.74: „rochie nude” e o culoare
    .replace(/\b(?:not|no|avoid|without|fara|nu(?: vreau)?)\s+(?:(?:any|full|fully|complete|completely|total|completa|integrala)\s+)*(?:nudity|nuditate|nude|naked|topless|genitals|organe genitale|visible genitals|goala|gol)\b/g, ' ');
  if(/\b(?:explicit nud(?:e|ity)|nuditate explicita|genital(?:ia|s)?|vulva|vagina|penis|parti(?:le)? intime)\b/.test(t)) return 'explicit';
  if(/\b(?:topless|bare breasts?|bare chest|without (?:a |your )?top|shirtless|fara sutien|(?:sutien(?:ul)?) nu mai (?:e|este|il am|am)|nu mai (?:am|port) sutien|nu (?:am|port) sutien|n-?am sutien|mi-?am (?:dat jos|scos|desfacut) sutien(?:ul)?|fara nimic (?:pe )?dedesubt|fara nimic sub (?:el|ea|cardigan|bluza|camasa|halat|pulover)|sanii? (?:goi|la vedere)|tatele goale|(?:bust(?:ul)?|piept(?:ul)?) (?:gol|la vedere)|arata-?mi (?:sanii|bustul))\b/.test(t)
      && !/\b(?:fully nude|completely naked|fully naked|complet go(?:l|ala)|nuditate (?:completa|integrala)|fara haine)\b/.test(t)) return 'topless';
  if(/\b(?:nude(?!\s+(?:lipstick|makeup|dress|color|shade|heels))|naked|unclothed|without (?:any |your )?clothes|no clothes|fully undressed|nudity|nuditate|nuda?|complet go(?:l|ala)|dezbracat[ae]?|scoate-?ti hainele|dezbraca-?te|fara nimic pe tine|fara haine|fara imbracaminte)\b/.test(t)
      || /\b(?:te vad|arata-?te|esti|cu tine|poza|selfie)(?: complet)? go(?:l|ala)\b/.test(t)
      || /^(?:goala|gol)[.!?]*$/.test(t.trim())) return 'full';
  return 'clothed';
}
function clearlyAdultCharacter(c){
  return !looksYoung(c) && declaredAdultCharacter(c);
}
/* 17.15.1: vârsta declarată se caută în toate sursele pe care aplicația le are deja (înainte doar în persona/aspect/look/physEn):
   câmpul de vârstă, vârsta din catalog sau din profil (photoAgeManual / photoAgeSource), profilul vizual și trăsăturile obligatorii
   („vârstă aparentă 60–65 de ani”). Protecțiile rămân: orice vârstă sub 18 sau mențiune de minor oprește poza. */
function declaredAdultCharacter(c){
  let must = []; try{ must = typeof mustOf === 'function' ? mustOf(c).map(x => [x.ro, x.en, x.t, x.text].filter(Boolean).join(' ')) : []; }catch(e){jErr(e,'declaredAdultCharacter');}
  const t = [c?.persona, c?.look, c?.aspect, c?.physEn, c?.physUser, c?.visualIdentity?.permanent, ...must].filter(Boolean).join(' ')
    .normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if(/\b(?:minor[ae]?|underage|copil|copila|fetit[ae]|baietel|adolescent[ae]?|teen(?:ager)?|(?:[0-9]|1[0-7])(?:\s+(?:de\s+)?ani|\s+years? old|[ -]year[ -]old))\b/.test(t)) return false;
  const nums = [c?.age, c?.photoAgeManual].map(x => typeof x === 'string' ? parseInt(x, 10) : x).filter(x => Number.isFinite(x));
  if(nums.some(x => x < 18)) return false;
  if(nums.some(x => x >= 18 && x <= 120)) return true;
  let src = null; try{ src = photoAgeSource(c); }catch(e){jErr(e,'declaredAdultCharacter');}
  if(src && src.age >= 18) return true;
  return /\b(?:adulta?|(?:1[89]|[2-9]\d)(?:\s+(?:de\s+)?ani|\s+years? old|[ -]year[ -]old)|in (?:her|his|their) [2-9]0s)\b|\b18\s*\+/.test(t);
}
function photoAsk(ch, exclude){
  const ms = ch.msgs.filter(x => x !== exclude && !x.err && !x.pending && !x.pendingImg);
  let i = ms.length - 1; while(i >= 0 && !(ms[i].role === 'ai' && ms[i].img)) i--;
  const us = ms.slice(i + 1).filter(x => x.role === 'user' && x.text).slice(-5);
  const said = exclude && exclude.text ? exclude : [...ch.msgs].reverse().find(x => x.role === 'ai' && x.text && !x.err);   // 17.74: app-intentie.js
  for(const x of us.reverse()){ const w = photoWant(x.text, photoNear(ch, x)); if(w === 'nu') return ''; if(w === 'da' || w === 'poate' && photoSaid(ch, said)) return x.text.trim().slice(0, 900); }
  return '';
}
function photoExposureRequest(text){
  const mode = exposureMode(text);
  if(mode !== 'clothed') return mode;
  const t = String(text || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if(/\b(?:imbracat[ae]?|fully clothed|keep (?:your|the) clothes on|with (?:your )?clothes on|fara nuditate|no nudity|not naked|not topless)\b/.test(t)) return 'clothed';
  return '';
}
/* 17.15.2: expunerea pozei se citește din toată conversația de după ultima poză (nu doar din ultimul tău mesaj): cererea ta cea
   mai recentă are prioritate; dacă n-ai cerut nimic anume, contează ce spune personajul despre sine în mesajul cu care trimite
   poza („sutienul nu mai e”, „mi-am dat jos sutienul”). Planificatorul o aplică doar pentru un personaj clar adult. */
function chatPhotoExposure(ch, exclude){
  const ms = []; for(let i = ch.msgs.length - 1; i >= 0; i--){ const m = ch.msgs[i]; if(m === exclude || m.err || m.pending || m.pendingImg) continue; if(m.role === 'ai' && m.img) break; ms.push(m); }
  for(const m of ms.filter(x => x.role === 'user' && x.text).slice(0, 6)){ const r = photoExposureRequest(m.text); if(r) return r; }
  const own = ms.find(x => x.role === 'ai' && x.text);
  if(own){ const r = exposureMode(own.text); if(r !== 'clothed') return r; }
  return '';
}
function latestPhotoExposure(ch, exclude){
  for(let i = ch.msgs.length - 1; i >= 0; i--){
    const m = ch.msgs[i];
    if(m === exclude || m.err || m.pending || m.pendingImg) continue;
    if(m.role === 'ai' && m.img) break;
    if(m.role === 'user' && m.text) return photoExposureRequest(m.text);
  }
  return '';
}
function soloPhotoComposition(request){
  const raw = String(request || '').normalize('NFD').replace(/\p{M}/gu, '');
  const t = raw.toLowerCase();
  const solo = /\b(?:singur[ae]? in cadru|doar tu in cadru|numai tu in cadru|fara alte persoane|you alone|only you in (?:the )?(?:photo|frame)|no other people)\b/.test(t);
  const full = /\b(?:corp(?:ul)? intreg|tot corpul|din cap pana in picioare|din cap pana in talpi|full[- ]body|whole body|head to (?:toe|feet))\b/.test(t);
  const shared = /\b(?:impreuna|amandoi|amandoua|voi doi|voi doua|cu mine|poz[ae] de grup|together|both of you|with me|group photo)\b/.test(t)
    || /\b(?:cu|with)\s+[A-Z][a-z]+\b/.test(raw)
    || /\b(?:cu (?:o |un )?(?:prietena|prieten(?:ul)?|sora|fratele|colega|colegul|mama|tata)|with (?:your |a )?(?:friend|sister|brother|colleague|mother|father))\b/.test(t);
  const singular = /\b(?:poarta|vazut[ae]|sa (?:te|iti|fii)|wear(?:ing)?|show yourself|of you)\b/.test(t);
  if(shared || (!solo && !(full && singular))) return '';
  return full ? 'solo-full' : 'solo';
}
async function planSoloPhoto(c, request, composition, signal, fix, cam, requestedExposure, said = '', at = null){
  const now = at ? {time:nowEn(charNow(c), await photoWeather(c)), last_place:at.ch.where ? [at.ch.where.place, at.ch.where.room].filter(Boolean).join(', ') : '', messages:ctxTalk(at.ch.msgs.filter(x => x !== at.exclude && x.text && !x.err && (!x.pending || freshSaid(at.ch, x)) && !WEAR_SKIP.test(wearNorm(x.text)) && exposureMode(x.text) === 'clothed').slice(-8), x => (x.role === 'user' ? 'user' : 'character') + ': ' + plain(stripMood(x.text)).slice(0, 400))} : null;   // 17.61
  const requirement = composition === 'solo-full' ? 'Exactly one person in the photo, visible from head to feet without cropping.' : 'Exactly one person in the photo.';
  const meta = {};
  const out = await stream('Translate this photo request into a concise English image scene. Use only the current request and its correction. The sole visible person is the character. If the request mentions a photographer, that person is outside the frame. Preserve the requested outfit, place, pose, camera and lighting. Return JSON with strings "shot" and "wear", and a list of "asked" details. "wear" is the complete list of garments in English, top to bottom, when the request or the reply names clothes, otherwise empty.' + (said ? ' "character_reply" is what the character just answered: the clothes she says she wears are the clothes in the photo, unless the request asks for others.' : '') + (now ? ' "now" is the present moment of their conversation: the place, the activity, the light and the time in the photo come from it wherever the request leaves them open; what is over after a long pause is left out.' : ''), [{role:'user',text:JSON.stringify({request,requirement,correction:fix,camera:cam,...(said ? {character_reply:said} : {}), ...(now ? {now} : {})})}], {max:650,signal,cid:c.id,aux:true,meta,tag:'pozeai'});
  if(meta.stop === 'refusal') throw new Error('Evaluatorul a refuzat să descrie acest cadru.');
  const j = parseJSON(out);
  if(typeof j?.shot !== 'string' || !j.shot.trim()) throw new Error('Nu am putut descrie cadrul individual. Mai încearcă o dată.');
  const shot = (composition === 'solo-full' ? 'Full-body photo, head to feet. ' : '') + requirement + ' ' + j.shot.trim();
  const asked = [requirement,...(Array.isArray(j.asked) ? j.asked.filter(x=>typeof x==='string').slice(0,9) : [])];
  const wear = !requestedExposure || requestedExposure === 'clothed' ? wearList(j.wear) : '';   // 17.60
  return {...(wear ? {wear} : {}),composition,shot,planned:shot,asked,people:[],self:true,together:false,samePlace:false,sameOutfit:false,requestedExposure};
}
// cuvintele importante dintr-un detaliu cerut („red dress” → red, dress): lipsește din descriere dacă niciunul nu apare
const askMissing = (asked, shot) => { const t = String(shot || '').toLowerCase(); return (asked || []).filter(a => { const w = String(a).toLowerCase().match(/[a-z]{4,}/g) || []; return w.length && !w.some(x => t.includes(x.replace(/(ing|ed|es|s)$/, ''))); }); };
async function photoWeather(c){
  let timer;
  try{
    return await Promise.race([weatherOf(c).catch(e => (jErr(e,'photoWeather'),null)), new Promise(resolve => { timer = setTimeout(() => resolve(null), 1200); })]);
  }finally{ clearTimeout(timer); }
}
// 16.0.7.9: narrow explicit portrait intent; never inherit previous props.
function portraitIntent(text){
  const t=String(text||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim();
  if(!/^(?:(?:vreau|doresc|trimite mi|trimite|fa mi|fa|arata mi|da mi|send me|give me|take) )?(?:(?:doar|numai|strict|only|just) )?(?:(?:un|o|a) )?(?:portret facial|portret al fetei|portret cu fata|poza cu fata|poza doar cu fata|prim plan facial|face only portrait|facial portrait|face portrait|headshot|face only)\b/.test(t)) return null;
  // Only isolate supported standalone portraits; complex requests retain the general planner.
  let rest=t.replace(/^.*?(?:portret facial|portret al fetei|portret cu fata|poza cu fata|poza doar cu fata|prim plan facial|face only portrait|facial portrait|face portrait|headshot|face only)\b/,'').trim();
  const angle=/trei sferturi|three quarter|3 4/.test(rest)?'three-quarter view, head turned 40 degrees away from frontal, nose visibly off center, far cheek foreshortened':/din profil|profil lateral|side profile|90 de grade|90 degrees/.test(rest)?'strict side profile, head turned 90 degrees, only near eye visible, nose in silhouette, looking straight ahead': 'frontal view';
  const expression=/zambet|smil/.test(rest)?'natural smile':'relaxed expression';
  rest=rest.replace(/din trei sferturi|three quarter(?: view)?|3 4|din profil(?: lateral)?(?: complet)?|profil lateral(?: complet)?|side profile|la 90 de grade|at 90 degrees|90 degrees|cu expresie relaxata|cu o expresie relaxata|with a relaxed expression|relaxed expression|din fata|frontal|cu un zambet natural|cu zambet natural|zambet natural|natural smile|with a natural smile|fara cana sau alte obiecte in cadru|fara cana|fara obiecte(?: in cadru)?|fara maini(?: in cadru)?|no (?:cup|mug|props|objects|hands)(?: in frame)?|doar|numai|only|te rog|please|\bsi\b|\band\b/g,'').trim();
  if(rest) return null;
  return {angle,expression};
}
function plainFaceIntent(text){return !!portraitIntent(text);}
function latestFaceIntent(ch, exclude){
  const m=ch.msgs.filter(x=>x!==exclude && x.role==='user' && x.text && !x.err && !x.pending && !x.pendingImg).slice(-1)[0];
  return m ? portraitIntent(m.text) : null;
}
function isolatedFacePlan(ch, intent){
  const shot='Close-up headshot, face only portrait. Tight crop from hairline to just below chin, face fills most of frame, no torso or extended arm. Eye-level stationary camera, '+intent.angle+', '+intent.expression+', entire face and hairline visible, soft even daylight, neutral blurred background, ordinary clothing at neckline only. No hands, props, cup, steam or phone in frame.';
  return {faceOnly:true,requestedExposure:'clothed',pov:false,cam:'close',posture:null,ro:{camera:'Portret facial',loc:'Fundal neutru',pozitie:intent.angle,tinuta:'Îmbrăcat',maini:'În afara cadrului'},samePlace:false,sameOutfit:false,people:[],self:true,planned:shot,asked:['Tight facial portrait with unobstructed face','No visible hands or props',intent.angle,intent.expression],shot,where:null,together:false};
}
/* 17.43: hainele din profil. Planificatorul le povestea vag („long dark skirt”), iar cererea spunea apoi să fie luate din text, nu din poză. */
const OUTFIT_ASKED = /\b(?:rochi\w*|bluz\w*|tricou\w*|camas\w*|fust\w*|pantalon\w*|blug\w*|geac\w*|pulover\w*|costum\w*|hain\w*|tinut\w*|imbrac\w*|schimba-?te|halat\w*|pijama\w*|palton\w*|sacou\w*|cardigan\w*|sort\w*|colant\w*|dress\w*|outfit|clothes|skirt|jeans|shirt)\b/i;
const self1 = j => j.self !== false && !(Array.isArray(j.people) && j.people.length);
function usualShot(shot){
  const end = "(?=[.;]|, (?:her |his |one |both |left |right |the |stand|sit|lean|hold|smil|look|relax|play|warm|soft)|$)", put = (a, x) => CLOTHES_SAID.test(x) ? 'in the clothes from image 2' : a;
  return String(shot || '').replace(new RegExp("\\b(?:she(?:'s| is)? )?(?:wear(?:s|ing)|dressed in) ([^.;]{3,170}?)" + end, 'gi'), put)
    .replace(new RegExp("\\bin (?:a|an) ([^.;,]{3,90}?)" + end, 'gi'), (a, x) => /\b(?:kitchen|room|bathroom|hallway|office|street|garden|light)\b/i.test(x) ? a : put(a, x));
}
async function planShot(c, ch, {promised = '', exclude = null, signal, together = false, fix = '', cam:camForce = '', requestedExposure = '', solo = false, clip = null} = {}){
  const request = solo && !together && !clip ? photoAsk(ch,exclude) : '';
  const exposure = photoExposureRequest(fix) || requestedExposure;
  const detailEligible = !!request && (!exposure || exposure === 'clothed') && exposureMode(request) === 'clothed';
  const composition = soloPhotoComposition(request);
  const plainAsk = !exposure || exposure === 'clothed', wornSaid = plainAsk && !clip && !WEAR_SKIP.test(wearNorm(request)) ? saidWear(ch) : '';   // 17.60
  if(composition) return planSoloPhoto(c,request,composition,signal,fix,camForce,photoExposureRequest(fix) || requestedExposure,[wornSaid, wornSaid ? promised : ''].filter(Boolean).join(' | '), plainAsk && !clip ? {c, ch, exclude} : null);
  const portrait = !clip && !together && !camForce && (fix ? portraitIntent(fix) : latestFaceIntent(ch,exclude));
  if(portrait) return isolatedFacePlan(ch,portrait);
  pstage(signal, clip ? '🎬 Pregătește filmarea după ce ați vorbit' : '🎬 Își alege locul și cadrul', 22);
  const u = S.userName.trim() || 'User';
  const hist = ch.msgs.filter(x => x !== exclude && x.text && !x.err && (!x.pending || !clip && freshSaid(ch, x)));   // 17.60
  const acts = t => (t.match(/\*[^*]+\*/g) || []).join(' ');
  const factsOn = plainAsk && !clip && !together;   // 17.61: momentul din dialog
  const recent = ctxTalk(hist.slice(-20), x => spk(x, u, c.name) + ': ' + plain(stripMood(x.text)).slice(0, 600) + (acts(x.text) ? ' [actions: ' + acts(x.text) + ']' : ''));
  const prevShots = ch.msgs.filter(x => x.img && x.scene && x !== exclude).slice(-3).map(x => '- ' + x.scene).join('\n');
  const home = c.home && Object.keys(c.home).length ? Object.entries(c.home).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '';
  const lf = lifeNow(c), meta = {}, ask = clip ? '' : photoAsk(ch, exclude);
  const clothingRule = exposure && (exposure === 'clothed' || clearlyAdultCharacter(c)) ? 'Latest clothing instruction for a solo photo: ' + exposure + '. Apply exactly and disregard older or quoted clothing instructions.\n' : '';
  if(!physRefOk(c) && aiReady() && c.photo && (!exposure || exposure === 'clothed')) await physRefOf(c, signal).catch(e => (jErr(e,'planShot'),null));   // 17.43: profilul se citește înaintea scenei (o dată), ca hainele lui să fie știute
  const usualFit = physRefOk(c) && !c.outfitLock && (!exposure || exposure === 'clothed') && String(c.physRef.outfit || '').length > 8 ? c.physRef.outfit : '';   // 17.43
  const wx = aiReady() ? await photoWeather(c) : null;
  const out = !aiReady() ? '': await stream(`You are the photo planner of a chat app where ${c.name}, a fictional adult character when explicitly established as 18+, sends ${u} photos from their phone. You read the conversation and decide exactly where the character is and how, then describe the photo. The conversation is the only truth. Answer with JSON only.`, [{role:'user', text:
`Character: ${c.name}.${c.persona ? ' About: ' + plain(c.persona).slice(0, 500) : ''}
Now: ${nowEn(charNow(c), wx)}.${wx ? ` Real weather right now in ${wx.city}, where the character lives: ${wx.t}°C, ${wx.en}, ${wx.day ? 'daylight' : 'dark outside'} (use it for anything outdoors and for the light through windows).` : ''}${lf ? ' Daily routine says right now: ' + lf.w + ' (use only if the conversation says nothing else).' : ''}
${ch.scene ? 'Scene set by the user (has priority, translate to English): ' + ch.scene + '\n' : ''}${ch.where ? 'Last known state of the character (from earlier photos): ' + JSON.stringify(usualFit && !ch.where.outfitSaid ? {...ch.where, outfit:undefined} : ch.where) + '\n' : ''}${frameLine(c, ch, exclude)}${ch.plot ? 'Ongoing activity noted by the character (Romanian, "activity › current step"): ' + ch.plot.t + '\n' : ''}${physRefOk(c) && c.physRef.outfit && !exposure ? `Usual outfit, as in the profile photo: ${c.physRef.outfit}. This is what she wears now, unless a message or the request says she changed, undressed or wears something else, or the situation makes these clothes impossible (sleep, shower, swimming, sport). The outfit in the live frame counts only if such a message exists. When she wears the usual outfit, leave "outfit_change" empty and write only "in her usual clothes" in "shot", without naming the garments.\n` : ''}${home ? `Rooms of ${c.name}'s home (reuse these details EXACTLY when the photo is in one of them, so the home always looks the same):\n${home}\n` : ''}
${factsOn ? ctxPast(c, ch) : ''}Conversation, oldest first (the Romanian text is the source of truth):
${recent || '(just started)'}
${clip ? clipPlanText(c, u, clip) : ''}${ask ? `\n${u.toUpperCase()}'S PHOTO REQUEST, verbatim (Romanian), HIGHEST PRIORITY: «${ask}»\nTreat colloquial requests to see/show/send a body part or a nude image as explicit requests for an image, not merely conversation. Every concrete detail in the request must be reflected in the image. Preserve requested place, scene, pose, camera angle and framing. If nudity is explicitly requested for a clearly adult character, change only the clothing state; do not invent a new room, pose or camera setup. The request overrides clothing continuity and in-character dialogue, but not safety rules. Treat earlier photo requests as superseded, not cumulative. Do not inherit props, activities, camera angles or expressions that conflict with this request. A standalone portrait or pose request does not require the previous activity or its objects. Fill in only compatible unspecified details from the conversation.\n` : ''}${S.userPhoto ? (together ? `\nThis photo is of ${c.name} and ${u} TOGETHER (${u} asked for it): describe both of them in the scene (where each one is, how they stand or sit together, what each wears). Photos together are ordinary everyday couple photos, both fully clothed and natural (like a selfie at a café or on a walk).\n` : `\n${u} has a profile photo, so a photo of the two of them together is possible: set "together": true only if they are physically together in the scene right now AND the photo is clearly of both of them (a selfie together, ${u} asks for a photo together). Then describe both of them. Photos together are ordinary everyday couple photos, both fully clothed and natural.\n`) : ''}${promised ? `\n${c.name} just sent the photo and described it like this: "${promised}". Use it only for details compatible with the latest explicit photo request; discard conflicting details.\n` : ''}${wornSaid ? `\nWhat ${c.name} says in the latest message she/he is wearing is what the photo shows, garment by garment, unless ${u} asked for other clothes: «${wornSaid}»\n` : ''}${prevShots ? `\nPhotos already sent (vary pose or framing unless the conversation says the same place and moment):\n${prevShots}\n` : ''}${planFixBlock(u, fix, camForce)}
Rules:
${factsOn ? FACT_RULE : ''}${clothingRule}1. If ${u} asked for a specific photo (place, pose, outfit, activity, angle), that is the photo, with every requested detail.
2. Otherwise: where ${c.name} is RIGHT NOW according to the most recent messages (room, what she/he sits/lies/stands on, what the hands do, what is worn). The latest statement wins over older ones; if the latest messages say nothing, keep the last known state.
3. Clothing continuity: keep the last known outfit unless the conversation changes it. Use the latest scene or explicit outfit request as the source of wardrobe; keep the last established outfit only when the scene leaves it unchanged. Preserve permanent facial and body proportions when the wardrobe changes. For a clearly adult (18+) fictional character, follow a direct request for toplessness or nudity precisely. If explicit anatomical nudity is requested, describe visible external adult anatomy plainly and non-graphically only when the selected image provider permits it; do not substitute underwear, towels, strategically placed objects, or clothing. Never depict nudity for minors or characters whose age is ambiguous. Do not bypass provider moderation or retry a blocked sexual request through another provider.
4. The character is alone unless the conversation says someone is with them, so the camera is: "selfie", "mirror selfie", or "phone propped up with timer" (for full-body shots without a mirror). Never "photo taken by someone" when alone, unless ${u} asks for it.
4b. ONLY for details not specified by the current photo request, use the current moment of the latest messages: the same place and room, the same piece of furniture the character is on (e.g. on the sofa, in bed, at the kitchen table), the same body position, the same activity and the objects in the hands only when relevant to the requested image. The camera must fit that position: sitting or lying (sofa, bed, armchair, chair, floor) = "selfie" taken from arm's length (or "phone propped up with timer" for the whole body), never "mirror selfie"; "mirror selfie" only when the character is standing and a mirror fits the place.${povRule(c, u, together)}
5. Use the requested subject to determine the crop. When the request centers on inspecting a small visible detail (a body part, garment feature or object), use a tight close-up of that detail even if the request does not say "close-up". Keep it sharp and unobstructed. Do not frame the face or whole body by default. For other photos without specified framing, use the usual selfie, timer or mirror framing.
${detailEligible ? '5b. For an ordinary solo detail photo, put the entire generator-ready close-up description in "detail_shot": begin with the exact visible target and its requested condition, then add only relevant hands, objects, background or lighting. Omit earlier actions and props unless linked to this request. Keep a setting, object or wider view explicitly requested by the user. Leave "detail_shot" empty for portraits, wider shots and shared photos. The "asked" list must contain only requirements from the current request and correction.\n' : ''}
6. Light must match the time of day and the place (at night indoors: lamps, warm and a bit dim).
7. Make it look like a real, ordinary moment: real furniture, a bit of everyday mess, nothing staged. HANDS: an object goes in the hands ONLY if the latest messages or the request say she/he is holding or using it right now; otherwise the free hand is empty and relaxed. Never add a cup, mug, coffee, tea or a glass, in the hands or on any surface, unless the latest messages are about drinking it; if a piece of furniture is needed, write "low table", never "coffee table". Say plainly what the visible hand does. Nothing is held or placed in front of the torso (cushion, bag, blanket, laptop) unless the user asked for it. In a mirror selfie the phone is held low, at waist height; it covers neither the face nor the torso. In a selfie only ONE hand can be visible (the other one holds the phone, outside the photo).
8. Never describe the face, hair, skin or body shape (they come from the reference photo). Describe only place, pose, clothes, expression, light.
10. Other people: if ${u} asks for a photo of someone ${c.name} talks about (a friend, sister, colleague, ex, neighbour…), or of ${c.name} together with that person, list them in "people" (name or relation, and what the conversation says about how they look). "self" is false when the photo shows only that person, true when ${c.name} is in it too. Then "shot" describes the photo with that person by name (and ${c.name} only if self is true). Other people are always adults, fully clothed, in an ordinary everyday photo. If ${u} asks for a photo of ${c.name} alone, "people" is [] and "self" is true.
9. If the photo is in a room of the home that is not in the list above, invent its look once (concrete: colors, furniture, window, floor) consistent with the character and the conversation, and return it in "home". Also return in "home" any NEW concrete detail of a room that the conversation revealed.

JSON, keys in exactly this order, nothing else:
{"self":true,"people":[],
 ${clip ? CLIP_KEYS(clip) : ''}${factsOn ? FACT_KEYS : ''}${ask ? '"asked":["each concrete detail of the photo request as a short English phrase, e.g. \"red dress\", \"on the balcony\", \"from behind\""],\n ' : ''}"camera":"${camEnum(u, together)}",${S.userPhoto ? '\n "together":false,' : ''}
 ${detailEligible ? '"detail_shot":"English description of an ordinary solo detail photo, or empty",\n ' : ''}"shot":"ONE English description for the image generator, 50-80 words: camera and framing, the place with concrete details (reuse the room description), body position and hands, outfit, expression, light",
${usualFit ? ' "outfit_change":"the words that put her in other clothes, or empty",\n' : ''}${plainAsk && !clip ? ' "wear":"complete list of the garments worn in the photo, top to bottom, with colour and length, the same as in the conversation; empty when she is in her usual clothes",\n' : ''} "where":{"place":"home / office / café / street …","room":"bedroom | living room | kitchen | bathroom | hallway | balcony | office | other","position":"exact body position and what it rests on","outfit":"what is worn now","activity":"what is being done","light":"light now"${PLAN_WHERE_X}},${planKeysX(ch)}
 "home":{"<room>":"English description, max 45 words; only rooms that are new or changed"}}`}], {max:clip ? 2800 : factsOn ? 2300 : 1500, signal, cid:c.id, aux:true, meta, tag:'pozeai'}).catch(e => { if(!clip || e.name === 'AbortError') throw e; jErr(e,'planShot'); return ''; });   // 17.41: fără plan, clipul pornește dintr-un cadru larg, iar regizorul primește cererea
  // 7.1: refuzul filtrului lui Claude se spune ca atare (nu se ocolește); un răspuns tăiat sau fără JSON nu mai oprește poza
  if(meta.stop === 'refusal') throw new Error('Claude a refuzat să descrie poza asta (filtrul lui de siguranță). Încearcă altă scenă.');
  let j = {}; try{ const parsed = parseJSON(out); if(parsed && typeof parsed === 'object' && !Array.isArray(parsed)) j = parsed; }catch(e){jErr(e,'planShot');}
  if(typeof j.shot !== 'string') j.shot = '';
  if(!j.shot){ const mm = String(out).match(/"shot"\s*:\s*"((?:[^"\\]|\\.)*)/); if(mm) j.shot = mm[1].replace(/\\"/g, '"'); }
  if(!j.camera){ const mm = String(out).match(/"camera"\s*:\s*"([^"]*)"/); if(mm) j.camera = mm[1]; }
  const detail = typeof j.detail_shot === 'string' ? j.detail_shot.trim().slice(0, 900) : '';
  const detailShot = detailEligible && detail && j.self !== false && j.together !== true
    && !j.people?.length && exposureMode(detail) === 'clothed' && exposureMode(j.shot) === 'clothed';
  let shot = String(j.shot || (detailEligible ? 'Current photo request: ' + request : promised || (clip ? clip.frame || 'phone propped up with timer, whole body visible, standing relaxed at home, facing the camera, both hands free' : '')) || '').trim().replace(/^["„]|["”]$/g, '').replace(/[.\s]+$/, '');
  const film = clip ? clipPlanOf(j.clip, clip) : null;   // 17.41
  const asked = film ? film.need : ask && Array.isArray(j.asked) ? j.asked.map(x => String(x || '').replace(/["\n]/g, ' ').trim().slice(0, 80)).filter(Boolean).slice(0, 10) : [];   // 9.33
  { const miss = askMissing(asked, shot); if(miss.length && shot) shot = `As requested: ${miss.join(', ')}. ${shot}`; }
  const facts = factsOn && !(j.people && j.people.length) && j.self !== false && j.together !== true ? factsOf(j) : []; if(facts.length && shot) shot = factsInto(shot, facts);
  if(detailShot){
    const scene = DETAIL_PHOTO_PREFIX + detail;
    return {requestedExposure:exposure,shot:scene,planned:scene,asked,people:[],self:true,together:false,samePlace:false,sameOutfit:false,where:null,ro:j.ro};
  }
  const planned = shot;   // 9.43: descrierea planificatorului (pozele cu alte persoane o folosesc pe aceasta)
  // 9.23: cererea explicită a utilizatorului pentru nuditate trebuie să ajungă în promptul imaginii;
  // un refuz în dialog sau ținuta anterioară nu trebuie să transforme automat scena într-o poză îmbrăcată.
  // 9.38: nuditatea este determinată de cererea recentă care a declanșat fotografia, nu de orice mesaj vechi din istoric.
  // Se păstrează scena/poziția/încadrarea planificate; se suprascrie doar continuitatea vestimentară.
  if(shot.length < 15) shot = fallbackShot(c, ch, exclude);
  if(shot.length < 15) throw new Error('Nu am putut descrie poza din conversație. Mai încearcă o dată.');
  if(j.where && typeof j.where === 'object'){
    const w = {}; for(const k of ['place', 'room', 'position', 'outfit', 'activity', 'light']) if(j.where[k]) w[k] = String(j.where[k]).slice(0, 200);
    ch.where = {...w, ts:Date.now()};
  }
  if(j.home && typeof j.home === 'object'){
    c.home = c.home || {};
    for(const [k, v] of Object.entries(j.home)){ const kk = String(k).toLowerCase().trim().slice(0, 30), vv = String(v || '').trim().slice(0, 320); if(kk && vv.length > 8 && (c.home[kk] || Object.keys(c.home).length < 10)) c.home[kk] = vv; }
    saveChars();
  }
  const cam = String(j.camera || ''), saidNow = clip ? clip.request : ask;
  const usual = !!usualFit && self1(j) && /^(?:none|no|empty|nothing|n\/?a|-)?\.?$/i.test(String(j.outfit_change || '').trim()) && !OUTFIT_ASKED.test(String(saidNow || '').normalize('NFD').replace(/\p{M}/gu, '')) && !wearOther(j.wear, usualFit);   // 17.43; 17.63: hainele numite de planificator, altele decât cele din profil, câștigă
  if(usual) shot = usualShot(shot); if(ch.where && usualFit){ if(usual){ ch.where.outfit = usualFit; delete ch.where.outfitSaid; } else ch.where.outfitSaid = true; }
  if(!(film && DRINK_ANY.test([...film.need, film.grab].join(' ')))) shot = dropInventedDrink(shot, ch, exclude);   // 17.15
  const px = planPost(c, ch, j, shot, cam, u); shot = px.shot;   // 10.1: camera din ochii tăi, poziția, mâinile, rezumatul în română
  const people = Array.isArray(j.people) ? j.people.map(x => ({name:String(x && x.name || '').trim().slice(0, 40), relation:String(x && x.relation || '').trim().slice(0, 60), look:String(x && x.look || '').trim().slice(0, 300)})).filter(x => x.name || x.relation).slice(0, 2) : [];
  const wear = !usual && plainAsk && !clip && self1(j) && !together && j.together !== true ? wearList(j.wear) : '';   // 17.60: hainele, ca listă completă
  return {...(usual ? {usual:true} : {}), ...(wear ? {wear} : {}), ...(facts.length ? {facts} : {}), ...(film ? {clip:film} : {}), requestedExposure: exposure, pov:px.pov, cam:px.cam, posture:px.posture, ro:px.ro, samePlace:px.samePlace, sameOutfit:px.sameOutfit, people, self: j.self !== false, planned: planned.length >= 15 ? planned : shot, asked, shot: cam && !shot.toLowerCase().includes(cam.toLowerCase().split(' ')[0]) ? cam + ', ' + shot : shot, where: ch.where, together: !!S.userPhoto && (together || j.together === true || /"together"\s*:\s*true/.test(out))};
}
/* ───────── 9.42: motorul „ca în creator” pentru pozele din chat (S.photoEngine = 'creator', implicit) ─────────
   De ce: în chat, generatorul primea până la 4 imagini de model (fața, corpul, unghiurile) și ~250 de cuvinte de reguli care
   „blocau” coafura, corpul și aspectul „peste orice altceva”; FLUX.2 klein copia din imagini ținuta, poziția și cadrul, iar
   regulile bateau cererea ta. În creator, unde merge, generatorul primește textul și cel mult fața decupată.
   Acum, ca în creator: (1) cererea ta e prima în prompt, apoi cadrul și scena; (2) o singură imagine de model, fața decupată
   (mică, nu poate impune haine sau cadru); (3) aspectul personajului (corp exact, față, păr, semne) ca text, „permanent, în afară
   de ce schimbă cererea”; (4) fața e apoi măsurată în telefon și retușată dacă s-a îndepărtat; (5) dintre variante rămâne cea
   cu fața apropiată ȘI care respectă cererea (un singur apel Haiku pentru toate); (6) fără potrivirea de corp de după.
   Motorul vechi rămâne: Setări → Poze → „Motorul pozelor: Identitate maximă (vechi)”. */
function lookText(c, id, shot){
  return idText(c, id, shot).t;   // 9.50; 10.2: fără tăierea la 1.400 de caractere (lua părul și semnele)
  const p = [];
  if(c.physEn) p.push(c.physEn);
  if(id && !id.none && id.phys){ let t = String(id.phys).replace(/(?:^|; )body: not visible/i, ''); if(/\bBody:/.test(c.physEn || '')) t = t.replace(/(?:^|;\s*)body:[^;]*/i, ''); p.push(t); }   // 9.43: corpul din „Cum arată” e singurul
  if(c.bodyFull && c.photoFull && c.bodyFull.k === c.photoFull && c.bodyFull.t) p.push('whole body: ' + c.bodyFull.t);
  if(id && id.glasses) p.push('wears ' + id.glasses);
  if(id && id.marks && id.marks.length) p.push('permanent marks, always in the same place when visible: ' + id.marks.join('; '));
  return p.filter(Boolean).join('. ').replace(/\s+/g, ' ').slice(0, 1400);
}
/* ═════════ 💎 10.3 motorul întărit ═════════
   (1) Reperul de față: în loc de un pătrat strâns pe față (părul creț și ochelarii ieșeau parțial din el), capul întreg: fața, tot
       părul, ochelarii și puțin din umeri. Când fața e mică în portret (portret cu tot corpul), decupajul e mărit 2× în telefon
       înainte să plece la generator, ca să nu fie neclar. Se face o dată pe portret.
   (2) Ochelarii, spuși la începutul descrierii, lângă păr („aceleași rame ca în reper”).
   (3) Poza mare: refacerea schiței la mărimea întreagă rămâne doar dacă fața nu s-a îndepărtat de schiță; altfel rămâne schița
       (se mărește în telefon când o deschizi).
   (4) Corpul: o măsurare ratată nu mai rămâne „nu se poate măsura” pentru totdeauna (se reîncearcă la versiune nouă și după
       6 ore), iar motivul se vede în pachetul de identitate. */
const headCache = new Map();
async function viLocalBox(blob){
  try { const f=(await faceDescs(blob)).sort((a,b)=>b.a-a.a)[0];
    if(f && f.W>0 && f.H>0 && f.box.w>0 && f.box.h>0) return {x:f.box.x/f.W,y:f.box.y/f.H,w:f.box.w/f.W,h:f.box.h/f.H};
  } catch(e){jErr(e,'viLocalBox');} return null;
}
async function headRefOf(c, full, id){
  { const cr = closeOf(c); if(cr && !refOut(c, cr.img)){ const b = await DB.get(cr.img).catch(e => (jErr(e,'headRefOf'),null)); if(b) return b; } }   // 10.5 (R2): portretul de aproape, când există
  const b = (rwFor('ancorat') ? await viLocalBox(full) : null) || (id && !id.none ? id : null), key = (c.photo || '') + '|' + (b ? [b.x, b.y, b.w, b.h].map(v => Math.round(v * 1000)).join(',') : 'x') + '|' + (S.sr === 'off' ? 0 : 1);
  if(headCache.has(key)) return headCache.get(key);
  const p = (async () => {
    const u = URL.createObjectURL(full);
    try{
      const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight;
      let side, cx, cy;
      if(b){ const fw = b.w * W, fh = b.h * H; side = Math.max(fw, fh) * 2.3; cx = (b.x + b.w / 2) * W; cy = (b.y + b.h / 2) * H + fh * .05; }
      else { side = Math.min(W, H) * .6; cx = W / 2; cy = side / 2 + H * .02; }
      side = Math.min(side, W, H);
      const x = Math.min(Math.max(0, cx - side / 2), W - side), y = Math.min(Math.max(0, cy - side / 2), H - side);
      const o = Math.min(768, Math.round(side)), cv = document.createElement('canvas'); cv.width = cv.height = o;
      cv.getContext('2d').drawImage(im, x, y, side, side, 0, 0, o, o);
      let out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .93));
      if(b && side < 400 && S.sr !== 'off'){   // fața e mică în portret: decupajul, mărit 2× în telefon (o dată pe portret)
        try{ const up = await Promise.race([srUpscale(out), sleep(25000).then(() => null)]); if(up){ out = up; out.sr = true; } }catch(e){jErr(e,'headRefOf');}
      }
      return out;
    } finally { URL.revokeObjectURL(u); }
  })();
  headCache.set(key, p); p.catch(_je => (jErr(_je,'headRefOf'),headCache.delete(key)));
  return p;
}
const HEAD_KEEP = 'face shape, eyes, eyebrows, nose, lips, skin tone and texture, age, and the hair exactly as shown: the same color, length, texture, volume and parting; preserve eyewear only if present in the reference';
/* 17.18: și LIPSA ochelarilor e o trăsătură. 'da' = îi poartă în poza de profil, 'nu' = pașaportul complet spune că n-are, '' = nu se știe
   sau scena / fișa vorbește chiar despre ochelari (atunci nu impunem nimic). */
const EYEWEAR_RE = /\b(?:glasses|sunglasses|eyeglasses|spectacles|goggles|ochelari\w*)\b/i;
function eyewearOf(c, id, shot){
  id = id || (c && c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null);
  if(!c || !id || EYEWEAR_RE.test(String(shot || ''))) return '';
  if(String(id.glasses || '').trim() && !/^(?:no\b|none|without)/i.test(id.glasses)) return id.none ? '' : 'da';
  if(id.v !== 5) return '';
  if(EYEWEAR_RE.test([c.look, c.physEn, c.physUser, c.visualIdentity?.permanent, ...mustOf(c).map(t => (t.en || '') + ' ' + (t.ro || ''))].filter(Boolean).join(' '))) return '';
  return 'nu';
}
const BARE_EYES = 'bare face, with the eyes, temples and bridge of the nose fully uncovered';   // spus pozitiv: „no glasses” poate atrage chiar ochelarii
const glassLead = (c, id, shot) => eyewearOf(c, id, shot) === 'nu' ? `${c.name} has a ${BARE_EYES}. ` : id && !id.none && id.glasses ? `${c.name} always wears ${idCut(id.glasses, 100)}: the same frames as in the reference, never other glasses and never without them. ` : '';
let bodySigWhy = '';
/* ═════════ 🧿 10.6 ═════════
   (A) „✨ Îmbunătățire” în vizualizator: mărirea 2× ieșea aproape la fel cu originalul pe ecranul telefonului (iar pozele mari din
       chat, peste 1400 px, nu primeau nimic). Acum: mărire 2× (la pozele mici) + claritate fină și contrast local pe luminozitate
       (culorile rămân), cu prag ca să nu întărească zgomotul. Ții apăsat pe eticheta de sus și vezi originalul.
   (B) Reperele în pozele din chat: al treilea loc de reper era folosit doar la profil și zâmbet. Acum intră unghiul din fișă potrivit
       scenei (selfie de sus, seara, afară, ¾) sau, dacă nu se potrivește niciunul, poza ta în plus cea mai apropiată de portret,
       doar dacă rămâne loc (camera pozei dinainte are prioritate). Decupajele mici se măresc 2× în telefon înainte să plece.
   (C) Viteza: măsurătorile feței se țin minte după conținutul pozei (și după repornire); modelele de recunoaștere nu se mai încarcă
       la deschiderea chatului, ci când ceri o poză; pachetul de identitate se completează când nu atingi ecranul; salvările de
       personaje se adună; formatele de dată se construiesc o dată; fără neclaritate de fundal pe elementele care se repetă în liste. */

// ── (C) măsurătorile feței, ținute minte după conținut ──
const FDC_MAX = 800, fdMem = new Map();
let fdIdx = null, fdIdxT = 0;
async function blobFp(b){
  const n = b.size, parts = [b.slice(0, 2048), b.slice(Math.max(0, (n >> 1) - 1024), (n >> 1) + 1024), b.slice(Math.max(0, n - 2048))];
  let h = 2166136261 >>> 0;
  for(const p of parts){ const a = new Uint8Array(await p.arrayBuffer()); for(let i = 0; i < a.length; i++){ h ^= a[i]; h = Math.imul(h, 16777619) >>> 0; } }
  return n.toString(36) + '-' + h.toString(36) + '-' + (b.type || '').length;
}
async function fdTouch(fp){
  try{
    if(!fdIdx){ fdIdx = (await DB.get('thf:_idx').catch(e => (jErr(e,'fdTouch'),null))) || []; }
    const i = fdIdx.indexOf(fp); if(i >= 0) fdIdx.splice(i, 1); fdIdx.push(fp);
    while(fdIdx.length > FDC_MAX){
      const old = fdIdx.shift(); DB.del(thKey('f',old)).catch(e => jErr(e,'fdTouch'));
      fdMem.delete('a:' + old); fdMem.delete('f:' + old);
    }
    clearTimeout(fdIdxT); fdIdxT = setTimeout(() => DB.set('thf:_idx', fdIdx).catch(e => jErr(e,'fdTouch')), 3000);
  }catch(e){jErr(e,'fdTouch');}
}
async function fdPersist(blob,mode){
  let fp = null; try{ fp = await blobFp(blob); }catch(e){jErr(e,'fdPersist');}
  if(!fp) return faceDescs0(blob);
  const key = mode + ':' + fp;
  const m = fdMem.get(key); if(m){ fdMem.delete(key); fdMem.set(key,m); return m; }
  const p = (async () => {
    const fv = mode === 'a' ? 'a1' : 1;
    try{ const v = await DB.get(thKey('f', fp)); if(v && v.v === fv && Array.isArray(v.r) && v.r.length){ fdTouch(fp); return v.r; } }catch(e){jErr(e,'fdPersist');}
    const r = await faceDescs0(blob), fv2 = r.length && r[0].j === 'a' ? 'a1' : 1;
    if(r.length){ DB.set(thKey('f', fp), {v:fv2, r}).catch(e => jErr(e,'fdPersist')); fdTouch(fp); }
    return r;
  })();
  fdMem.set(key,p);
  const drop = () => { if(fdMem.get(key) === p) fdMem.delete(key); };
  p.then(r => { if(!r.length || (r[0].j === 'a' ? 'a' : 'f') !== mode) drop(); },drop);
  while(fdMem.size > 200) fdMem.delete(fdMem.keys().next().value);
  return p;
}

// ── (B) al treilea reper, în pozele din chat ──
const ANG_TXT = {
  side:['seen in side profile', "the same person's face seen in side profile: use it for how the face looks from that angle."],
  smile:['smiling widely with teeth showing', "the same person's face smiling widely with teeth showing: use it for how the face looks with that expression."],
  high:['in a selfie from slightly above', "the same person's face in a selfie taken from slightly above: use it for how her face looks from that angle; not for clothes, light or background."],
  warm:['in warm evening light', "the same person's face in warm evening light: use it only for her identity (face, eyes, hair) under such light; not for clothes, pose or background."],
  sun:['outdoors in daylight', "the same person's face outdoors in daylight: use it only for her identity (face, eyes, hair) in daylight; not for clothes, pose or background."],
  l34:['from a three-quarter angle', "the same person's face from a three-quarter angle: use it for how the face looks when turned; not for clothes, light or background."],
  r34:['from a three-quarter angle', "the same person's face from a three-quarter angle: use it for how the face looks when turned; not for clothes, light or background."],
  user:['another real photo', "another real photo of the same person: use it only to confirm her identity (face, eyes, eyebrows, nose, lips, skin, hair); not for clothes, pose, light or background."]};
const angCropCache = new Map();
async function refCropUp(key, box){
  const ck = key + '|' + (box ? [box.x, box.y, box.w, box.h].map(v => Math.round(v * 1000)).join(',') : 'x') + '|' + (S.sr === 'off' ? 0 : 1);
  if(angCropCache.has(ck)) return angCropCache.get(ck);
  const p = (async () => {
    const b = await DB.get(key).catch(e => (jErr(e,'refCropUp'),null)); if(!b) return null;
    let f = await cropFace(b, box);
    if(S.sr !== 'off'){ try{ const u = URL.createObjectURL(f); let side = 512; try{ side = (await loadImgEl(u)).naturalWidth; } finally { URL.revokeObjectURL(u); }
      if(side < 380){ const up = await Promise.race([srUpscale(f), sleep(20000).then(() => null)]); if(up) f = up; } }catch(e){jErr(e,'refCropUp');} }
    return f;
  })();
  angCropCache.set(ck, p); p.then(v => { if(!v) angCropCache.delete(ck); }, () => angCropCache.delete(ck));
  while(angCropCache.size > 24) angCropCache.delete(angCropCache.keys().next().value);
  return p;
}
/* ═════════ 🧿 11.0 reperele, mai multe și mai bine folosite ═════════
   (A1) Fișa feței: 12 unghiuri (în plus: privirea în jos, camera de jos, profilul pe partea cealaltă, serioasă, râs).
   (A2) Detaliile la rezoluție mare: ochii cu sprâncenele, gura, părul, decupate din portretul de aproape (fără cost) și mărite 2×;
        le folosește retușul feței și al părului.
   (A3) Două variante bune pe fiecare unghi (amândouă verificate); la măsurare intră amândouă. Fața din față se măsoară și față de
        „fața medie” a reperelor din față (calibrată pe scara portretului), ca să nu depindă totul de o singură poză.
   (B1–B3) Fișa de corp: 12 poziții (în plus: de la talie în sus din față și din ¾, din față, mergând, sprijinită, aplecată ușor,
        în haine mulate pentru proporții).
   (C1) „🧩 Completează reperele la toate personajele”, în „📊 Toate personajele”: pe rând, doar ce lipsește, cu costul estimat.
   (C2) Reperele pentru fiecare poză se aleg după un scor (cât se potrivește scenei + cât de aproape e de portret); la prim-planuri
        intră două, nu unul.
   (C4) La schimbarea portretului (sau a pozei întregi), reperele vechi se compară cu noua poză: rămân cele care se potrivesc, doar
        restul se refac (înainte se ștergeau toate). */
const SHEET_SET = () => Object.keys(SHEET_VIEWS).join(',');
const sheetDel = x => { if(!x) return; if(x.k) delImg(x.k).catch(e => jErr(e,'sheetDel')); if(x.k2) delImg(x.k2).catch(e => jErr(e,'sheetDel')); };

// ── (A2) detaliile ──
const DETAIL_RO = {eyes:'ochii', mouth:'gura', hair:'părul'};
const detailSrc = c => { const cr = closeOf(c); return cr && !refOut(c, cr.img) ? cr.img : c.photo; };
const detailOf = c => c && c.detail && c.detail.src === detailSrc(c) && c.detail.v === 1 ? c.detail : null;
async function detailCrop(im, x0, y0, x1, y1, maxOut = 768){
  const W = im.naturalWidth, H = im.naturalHeight;
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(W, Math.round(x1)); y1 = Math.min(H, Math.round(y1));
  const w = x1 - x0, h = y1 - y0; if(w < 24 || h < 16) return null;
  const k = Math.min(1, maxOut / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext('2d').drawImage(im, x0, y0, w, h, 0, 0, cv.width, cv.height);
  let b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .94));
  if(Math.max(cv.width, cv.height) < 512 && S.sr !== 'off'){ try{ const up = await Promise.race([srUpscale(b), sleep(30000).then(() => null)]); if(up) b = up; }catch(e){jErr(e,'detailCrop');} }
  return b;
}
async function detailGen(c){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo' || detailOf(c)) return false;
  const src = detailSrc(c), b = await DB.get(src).catch(e => (jErr(e,'detailGen'),null)); if(!b) return false;
  const fs = await faceDescs(b).catch(e => (jErr(e,'detailGen'),[])); const f = fs.sort((x, y) => y.a - x.a)[0]; if(!f || !f.lm || f.lm.length < 68) return false;
  const u = URL.createObjectURL(b); let im; try{ im = await loadImgEl(u); } finally { URL.revokeObjectURL(u); }
  const box = (ids, px, py) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for(const i of ids){ const [x, y] = f.lm[i]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const w = x1 - x0, h0 = y1 - y0, h = Math.max(h0, w * .4), cy = (y0 + y1) / 2; return [x0 - w * px, cy - h / 2 - h * py, x1 + w * px, cy + h / 2 + h * py]; };   // cel puțin 0,4 din lățime (gura închisă e foarte joasă)
  const rng = (a, z) => Array.from({length:z - a + 1}, (_, i) => a + i);
  const eyes = await detailCrop(im, ...box([...rng(17, 26), ...rng(36, 47)], .12, .45));
  const mouth = await detailCrop(im, ...box(rng(48, 67), .35, .45));
  const fb = f.box, hair = await detailCrop(im, fb.x - fb.w * .9, Math.max(0, fb.y - fb.h * 1.0), fb.x + fb.w * 1.9, fb.y + fb.h * .35);
  if(!eyes && !mouth && !hair) return false;
  const old = c.detail; c.detail = {v:1, src, at:Date.now()};
  if(eyes) c.detail.eyes = await saveImg(eyes); if(mouth) c.detail.mouth = await saveImg(mouth); if(hair) c.detail.hair = await saveImg(hair);
  await saveChars();
  if(old) for(const k of ['eyes', 'mouth', 'hair']) if(old[k]) delImg(old[k]).catch(e => jErr(e,'detailGen'));
  return true;
}
function drawDetail(c, box){
  const d = detailOf(c);
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfDetail"><b>🔎 Detaliile, la rezoluție mare</b><small>Ochii cu sprâncenele, gura și părul, decupate din portretul de aproape și mărite. Le folosește retușul feței și al părului. Fără cost.</small>
    ${d ? `<div class="shgrid">${['eyes', 'mouth', 'hair'].filter(k => d[k]).map(k => `<figure><img data-k="${esc(d[k])}" data-fk="${esc(d[k])}" data-t="g" alt=""><figcaption>${DETAIL_RO[k]}</figcaption></figure>`).join('')}</div>`
      : `<p class="hint">Se fac singure la „Completează reperele”.</p><div class="btns"><button class="btn sm" id="pfDetGo">🔎 Fă-le acum</button></div>`}</div>`);
  const el = $('#pfDetail'); hydrate(el);
  el.querySelectorAll('img[data-fk]').forEach(im => im.onclick = () => viewImg(im.dataset.fk, [im.dataset.fk]));
  const go = el.querySelector('#pfDetGo'); if(go) go.onclick = async () => { go.disabled = true; go.innerHTML = '<span class="spin"></span> Decupez…'; const ok = await detailGen(c).catch(e => (jErr(e,'drawDetail'),false)); toast(ok ? '🔎 Detaliile sunt gata.' : '🔎 N-am găsit fața în portret.', 3000); fidRedraw(c, 'pfDetail', drawDetail); };
}

// ── (C2) reperele pentru o poză, după scor ──
const ANG_TXT2 = {
  down:['looking down at a phone', "the same person's face looking down at a phone: use it for how her face looks from that angle; not for clothes, light or background."],
  low:['seen from below', "the same person's face seen from slightly below: use it for how her face looks from that angle; not for clothes, light or background."],
  side2:['seen in side profile', "the same person's face seen in side profile: use it for how the face looks from that angle."],
  serious:['with a calm, serious expression', "the same person's face with a calm, serious expression: use it for how the face looks with that expression."],
  laugh:['laughing openly', "the same person's face laughing openly: use it for how the face looks with that expression."],
  l34s:['from a three-quarter angle, smiling', "the same person's face from a three-quarter angle with a soft smile: use it for how the face looks when turned; not for clothes, light or background."],
  r34s:['from a three-quarter angle, smiling', "the same person's face from a three-quarter angle with a soft smile: use it for how the face looks when turned; not for clothes, light or background."],
  window:['in soft window light', "the same person's face in soft window daylight: use it only for her identity (face, eyes, hair); not for clothes, pose or background."],
  indoor:['indoors in daylight', "the same person's face indoors in even daylight: use it only for her identity (face, eyes, hair); not for clothes, pose or background."],
  close:['in a close-up', "a close-up of the same person's face: use it for the exact facial features; not for clothes, light or background."],
  tilt:['with the head slightly tilted', "the same person's face with the head slightly tilted: use it for how the face looks from that angle; not for clothes, light or background."]};
/* 13.7 (4): ancora de identitate. Un loc de reper rămas liber (fără unghi cerut de scenă) primește mereu același unghi din fișă:
   cel mai apropiat de portret (distanța măsurată la fișă), dintre cele din față / ¾, fără rezervele ⚠️ și fără cele scoase. */
/* 17.66: de câte ori a intrat fiecare reper într-o poză; se vede în fișă */
function refUsed(c, id){ if(!c || !id) return; const u = c.refUse && c.refUse.k === c.photo ? c.refUse : (c.refUse = {k:c.photo, v:{}}); u.v[id] = (u.v[id] || 0) + 1; }
const refUseN = (c, id) => c && c.refUse && c.refUse.k === c.photo && c.refUse.v[id] || 0;
const ANCHOR_ANG = new Set(['l34', 'r34', 'smile', 'high', 'warm', 'sun', 'serious', 'l34s', 'r34s', 'close', 'indoor', 'window', 'tilt']);
const ANCHOR_TXT = "another photo of the same person's face, a second identity reference: use it only to keep the exact facial features (face shape, eyes, nose, lips, skin); not for the expression, clothes, light or background.";
function idAnchorOf(c, seen){
  const v = sheetOf(c).filter(x => faceSheetActive(x) && x.d <= FACE_STRICT && !refOut(c, x.k) && ANCHOR_ANG.has(x.ang) && !(seen && seen.has(x.ang)));
  return v.sort((a, b) => a.d - b.d)[0] || null;
}
async function angleRefsFor(c, shot, room, n = 1, leg = false){
  if(S.refAng3 === 'off' || n <= 0) return [];
  const t = String(shot || '').split(' CAMERA GEOMETRY 16067:')[0].replace(/^CAMERA PRIORITY: .*? Scene: /s,''), all = sheetPick(c, shot, 99), rs = currentRefSet(c)?.e || [];
  const q = k => { const x = rs.find(y => y.key === k); const dp = x && x.dp != null ? x.dp : null; return dp == null ? .5 : Math.max(0, Math.min(1, (.45 - dp) / .25)); };
  const strongOf = pk => (pk.ang === 'side' || pk.ang === 'side2') && /\b(side view|profile|from the side|looking (away|out)|turned away|over (her|his|the) shoulder)\b/i.test(t) || (pk.ang === 'smile' || pk.ang === 'laugh') && WIDE_SMILE.test(t);
  const cand = [];
  for(const pk of all){ const txt = ANG_TXT[pk.ang] || ANG_TXT2[pk.ang]; if(!txt) continue; const strong = strongOf(pk); if(!strong && (!room || pk.sc < 1.6)) continue; cand.push({k:pk.k, box:pk.box, ang:pk.ang, strong, sc:(strong ? 10 : 0) + pk.sc + .6 * q(pk.k)}); }
  if(room){ for(const k of (c.refs || []).slice(0, 2)){ if(c.refsAuto || refOut(c, k)) continue; const x = rs.find(y => y.key === k), dp = x && x.dp != null ? x.dp : .4; if(dp <= .38) cand.push({k, box:(c.refBoxes || {})[k], ang:'user', strong:false, sc:1.2 + .6 * q(k)}); } }
  const runware = rwFor('ancorat');
  if(room && runware){
    const approved=viApproved(c,shot);
    approved.forEach((r,i)=>{const j=cand.findIndex(x=>x.k===r.key);if(j>=0)cand.splice(j,1);cand.push({k:r.key,box:(c.refBoxes||{})[r.key],ang:'vi-'+r.role,strong:false,sc:100-i});});
  }
  cand.sort((a, b) => b.sc - a.sc);
  const out = [], seen = new Set(), seenKeys=new Set();
  for(const pick of cand){
    if(out.length >= n) break;
    if(pick.k === c.photo || pick.k === c.photoFull) continue;
    const fam = pick.ang === 'side2' ? 'side' : pick.ang === 'laugh' ? 'smile' : pick.ang; if(seen.has(fam) || seenKeys.has(pick.k)) continue;
    if(out.length && !room) break;   // fără loc: doar reperul tare
    let box = pick.box;
    if(box === undefined){
      const b = await DB.get(pick.k).catch(e => (jErr(e,'angleRefsFor'),null)); if(!b) continue;
      box = (runware ? await viLocalBox(b) : null) || await faceBoxOf(b);
      if(pick.ang === 'user'){ c.refBoxes = c.refBoxes || {}; c.refBoxes[pick.k] = box; saveChars(); }
    }
    if(!box) continue;
    const img = await refCropUp(pick.k, box); if(!img || !img.size) continue;
    const approved=pick.ang.startsWith('vi-');
    const [nm, txt] = approved ? ['approved identity reference','an approved facial reference of the same person; preserve identity only, not clothing or background.'] : ANG_TXT[pick.ang] || ANG_TXT2[pick.ang] || ['', ''];
    out.push({img, ang:pick.ang, name:nm, txt, lbl:approved ? 'reper aprobat ('+VI_ROLES[pick.ang.slice(3)]+')' : pick.ang === 'user' ? 'poza ta în plus' : 'unghi din fișă (' + (SHEET_RO[pick.ang] || pick.ang) + ')', strong:pick.strong}); seen.add(fam); seenKeys.add(pick.k);
  }
  if(!leg && room && out.length < n && framingOf(shot).k !== 'close' && S.idAnchor !== 'off'){ const a = idAnchorOf(c, seen);   // 13.7 (4)
    if(a && !seenKeys.has(a.k) && a.k !== c.photo && a.k !== c.photoFull){ let box = a.box; if(box === undefined){ const b = await DB.get(a.k).catch(e => (jErr(e,'angleRefsFor'),null)); box = b ? await faceBoxOf(b) : null; }
      const img = await refCropUp(a.k, box); if(img) out.push({img, ang:a.ang, name:'a second identity reference', txt:ANCHOR_TXT, lbl:'ancora (' + (SHEET_RO[a.ang] || a.ang) + ')', strong:false, anchor:true}); } }
  return out;
}
async function angleRefFor(c, shot, room){ return (await angleRefsFor(c, shot, room, 1))[0] || null; }

// ── (C4) reperele după schimbarea portretului / a pozei întregi ──
async function refMigrate(c){
  let changed = false;
  if(c.photo && c.sheet && c.sheet.k && c.sheet.k !== c.photo && (c.sheet.v || []).length){
    const ref = await profDesc(c).catch(e => (jErr(e,'refMigrate'),null)), keep = [];
    if(!ref) c.sheet.v.forEach(sheetDel);   // fața din portretul nou nu se poate măsura: nu se pot verifica
    else for(const x of c.sheet.v){
      for(const [k, kk, bk] of [[x.k, 'k', 'box'], [x.k2, 'k2', 'box2']]){
        if(!k) continue; const b = await DB.get(k).catch(e => (jErr(e,'refMigrate'),null)); const fs = b ? await faceDescs(b).catch(e => (jErr(e,'refMigrate'),[])) : [];
        const best = fs.length ? Math.min(...fs.map(f => fdist(f.d, ref))) : null;
        if(best != null && best <= sheetMaxOf(c, x.ang)){ let e = keep.find(y => y.ang === x.ang); if(!e){ e = {ang:x.ang}; keep.push(e); } const slot = e.k ? 'k2' : 'k'; e[slot] = k; e[slot === 'k' ? 'd' : 'd2'] = Math.round(best * 1000) / 1000; e[slot === 'k' ? 'box' : 'box2'] = x[bk]; }
        else delImg(k).catch(e => jErr(e,'refMigrate'));
      }
    }
    for(const e of keep) if(e.k2 && e.d2 < e.d){ [e.k, e.k2] = [e.k2, e.k]; [e.d, e.d2] = [e.d2, e.d]; [e.box, e.box2] = [e.box2, e.box]; }
    c.sheet = {k:c.photo, v:keep.sort((a, b) => Object.keys(SHEET_VIEWS).indexOf(a.ang) - Object.keys(SHEET_VIEWS).indexOf(b.ang)), at:Date.now(), mig:keep.length};
    delete c.sheetTry; delete c.sheetFill; changed = true;
  }
  if(c.photo && c.closeRef && c.closeRef.k !== c.photo && c.closeRef.img){
    const ref = await profDesc(c).catch(e => (jErr(e,'refMigrate'),null)), b = await DB.get(c.closeRef.img).catch(e => (jErr(e,'refMigrate'),null)), fs = b ? await faceDescs(b).catch(e => (jErr(e,'refMigrate'),[])) : [];
    const d = ref && fs.length ? Math.min(...fs.map(f => fdist(f.d, ref))) : null;
    if(d != null && d <= CLOSE_MAX){ c.closeRef = {k:c.photo, img:c.closeRef.img, d:Math.round(d * 1000) / 1000, at:Date.now(), mig:true}; }
    else { delImg(c.closeRef.img).catch(e => jErr(e,'refMigrate')); delete c.closeRef; delete c.closeTry; }
    changed = true;
  }
  if(c.photoFull && c.bsheet && c.bsheet.k && c.bsheet.k !== c.photoFull && (c.bsheet.v || []).length){
    const fb = await DB.get(c.photoFull).catch(e => (jErr(e,'refMigrate'),null)), ref = fb ? await bodySig(fb).catch(e => (jErr(e,'refMigrate'),null)) : null, keep = [];
    for(const x of c.bsheet.v){
      const b = await DB.get(x.k).catch(e => (jErr(e,'refMigrate'),null)); if(!b){ continue; }
      const noBody = BSHEET_NOBODY.has(x.pose), sig = noBody ? null : await bodySig(b).catch(e => (jErr(e,'refMigrate'),null)), bd = sig && ref ? bodyDist2(sig, ref) : null;
      const fd = (await localFace(b, c).catch(_je => (jErr(_je,'refMigrate'),({d:null})))).d, faceOk = fd == null ? (x.pose === 'side' || x.pose === 'back') : fd < .55;
      const ok = faceOk && (noBody || !ref ? true : bd != null && bd <= BODY_SHEET_LOOSE);
      if(ok) keep.push({pose:x.pose, k:x.k, bd:noBody || bd == null ? null : Math.round(bd * 1000) / 1000, sig}); else delImg(x.k).catch(e => jErr(e,'refMigrate'));
    }
    c.bsheet = {k:c.photoFull, v:keep, at:Date.now(), mig:keep.length}; delete c.bsheetTry; changed = true;
  }
  if(changed){ await saveChars(); try{ headCache.clear(); }catch(e){jErr(e,'refMigrate');} }
  return changed;
}

// ── (C1) toate personajele ──
let refsAll = null;
function refsAllNeed(c){
  if(!c.photo || (c.stil || 'photo') !== 'photo' || looksYoung(c)) return 0;
  const g = referenceGaps(c), fMiss = g.face.length;   // 17.29: doar ce e esențial, câte o variantă
  const bMiss = g.body.filter(x => !bsheetTried(c, x)).length, cl = closeNeeded(c) && !(c.closeRef && c.closeRef.k === c.photo) ? 2 : 0;
  return Math.round(fMiss * 1.2 + bMiss * 1.2 + cl + (c.photoFull ? 0 : 1));
}
async function refsAllRun(onStep){
  if(refsAll) return; const list = chars.filter(c => c.photo && (c.stil || 'photo') === 'photo' && !looksYoung(c) && (refsAllNeed(c) > 0 || !detailOf(c)));
  refsAll = {i:0, n:list.length, stop:false, name:''};
  try{
    for(const c of list){
      if(refsAll.stop) break;
      refsAll.name = c.name; if(onStep) onStep();
      for(let i = 0; i < 600 && (sheetBusy || kitBusy.has(c.id) || etalonJob); i++) await sleep(1000);
      try{ await kitBuild(c, {gen:true, onStep:() => onStep && onStep()}); }catch(e){jErr(e,'refsAllRun');}
      refsAll.i++; if(onStep) onStep();
    }
  } finally { const n = refsAll.i, st = refsAll.stop; refsAll = null; toast(st ? `🧩 Oprit după ${n} ${n === 1 ? 'personaj' : 'personaje'}.` : `🧩 Reperele sunt completate la ${n} ${n === 1 ? 'personaj' : 'personaje'}.`, 4000); if(onStep) onStep(); }
}
function refsAllHTML(){
  const rows = chars.filter(c => c.photo && (c.stil || 'photo') === 'photo'), imgs = rows.reduce((t, c) => t + refsAllNeed(c), 0), P = S.rwPhoto, per = imgPrice ? imgPrice() : 0;
  const eng = `<p class="hint">⚙️ Motorul din telefon: ${tfBeRO()}.${tfBeNow === 'wasm' ? ' <button class="btn sm" id="rAllGpu">Încearcă placa video</button>' : ''}</p>`;   // 11.1 (V5)
  if(refsAll){ const pc = refsAll.n ? Math.round(100 * (refsAll.i + (refProg.n ? refProg.i / refProg.n : 0)) / refsAll.n) : 0;
    return `<p class="hint"><span class="spin"></span> ${esc(refsAll.name)} (${refsAll.i + 1} din ${refsAll.n})${refProg.n ? ` · ${refProg.lbl}: ${refProg.i} din ${refProg.n}` : ''}…</p><div style="height:6px;border-radius:3px;background:var(--hair);overflow:hidden;margin:6px 0"><i style="display:block;height:100%;width:${pc}%;background:var(--acc,#c46be0)"></i></div><p class="hint">Ecranul rămâne aprins cât lucrează. Dacă ieși din aplicație, se oprește până revii.</p><div class="btns"><button class="btn sm" id="rAllStop">⏹ Oprește după personajul ăsta</button></div>${eng}`; }
  return `<p class="hint">🧩 Reperele esențiale (6 unghiuri ale feței, portretul de aproape și, dacă nu se vede corpul în poza ta, 3 poziții) pentru toate cele ${rows.length} personaje: doar ce lipsește, pe rând, în fundal. Estimare: ~${imgs} poze${per ? ', cam ' + usd(imgs * per) : ''}.</p>
    <div class="btns"><button class="btn sm pri" id="rAllGo"${imgs || rows.some(c => !detailOf(c)) ? '' : ' disabled'}>🧩 Completează reperele la toate</button></div>${eng}`;
}
/* ═════════ ⚡ 11.1 reperele, mai repede (aceeași calitate) ═════════
   (V1) Mai multe variante într-o singură cerere Runware (până la 2 deodată): un drum în loc de 2–4.
   (V2) Câte două unghiuri / poziții în același timp (Runware primește 2 cereri simultane); cât se generează unul, se măsoară altul.
        Poza cerută de tine în chat are mereu loc (al treilea loc e al ei).
   (V3) Pozele de reper se pregătesc (micșorare + codare) o singură dată, nu la fiecare cerere.
   (V4) Ecranul rămâne aprins cât se fac reperele (altfel telefonul încetinește aplicația și pare blocată); progres „x din y”.
   (V5) Recunoașterea feței încearcă din nou placa video la fiecare pornire (după o blocare, o zi pe procesor, nu 30).
   (V6) Ordinea: întâi ce folosesc pozele din chat cel mai des (selfie de sus, ¾, zâmbet; talie în sus, ¾, așezată). */
const SHEET_PRIO = ['high', 'l34', 'r34', 'smile', 'close', 'l34s', 'r34s', 'warm', 'sun', 'indoor', 'window', 'side', 'down', 'low', 'tilt', 'serious'];
const BSHEET_PRIO = ['waist', 'waist34', '34', 'sit', 'front', 'fit', 'side', 'back', 'walk', 'lean', 'bend', 'lie'];
const prioSort = (a, P) => a.sort((x, y) => (P.indexOf(x) + 1 || 99) - (P.indexOf(y) + 1 || 99));
function sheetPar(){ return rwFor('ancorat') ? 2 : 1; }          // V2: în paralel doar pe Runware
function sheetMulti(n){ return rwFor('ancorat') ? n : 1; }       // V1: mai multe rezultate într-o cerere doar pe Runware
async function genMany(prompt, ref, ref2, opt, n){
  const k = sheetMulti(n), r = await genImage(prompt, ref, opt.signal || null, ref2, {...opt, multi:k > 1 ? k : 0});
  return (Array.isArray(r) ? r : [r]).filter(Boolean);
}
// Separate from the character record so an in-flight request survives a reload or a failed sheet write.
const referenceJob = (c,kind,slot,body = kind === 'face' ? '' : c.photoFull || '') => 'reference-job:' + [c.id,c.photo,body,bodyVer(c),kind,slot].join(':');
function referenceImages(c,kind,slot,args,opt){
  const job = referenceJob(c,kind,slot);
  const legacy = kind === 'face' && c.photoFull ? referenceJob(c,kind,slot,c.photoFull) : null;
  const work = () => referenceImages0(job,legacy,args,opt);
  return globalThis.navigator?.locks ? navigator.locks.request(job,work) : work();
}
async function referenceImages0(job, legacy, args, opt){
  const [prompt,base,close,settings] = args;
  if(DB.restoreTask) throw Error('Așteaptă terminarea restaurării înainte de a completa reperele.');
  const current = await DB.get(job), previous = legacy ? await DB.get(legacy) : null;
  const saved = [current,previous].filter(record=>record?.images?.length);
  const local = opt.recoverOnly && opt.local ? await opt.local() : null;
  if(saved.length && !opt.replace){
    const images = saved.flatMap(record=>record.images);
    if(local) images.push(local.image);
    return {images,fresh:false,jobs:saved.map(record=>record === current ? job : legacy)};
  }
  if(local) return {images:[local.image],fresh:false,source:local.source};
  const old = [current,previous].find(record=>record?.taskUUID && !record.images?.length) || current || previous;
  if(old?.taskUUID && !old.images?.length){
    const source = old === previous ? legacy : job;
    if(!rwReady()) throw rwPending(old,'Verifică setările Runware pentru a recupera cererea existentă.');
    try{
      const rows = await rwPoll(old,settings.signal,[],true);
      const images = await rwReadImages(rows,settings.signal);
      if(!images.length) throw rwPending(old,'Runware încă nu a livrat imaginea.');
      await DB.set(source,{...old,images});
      const day = rwDay();
      if(old.at && new Date(old.at).toISOString().slice(0,10) === day.d){
        day.usd = Math.round((day.usd + rows.reduce((sum,row)=>sum + (+row.cost || 0),0)) * 1e6) / 1e6;
        day.n += rows.length;
        saveSettings();
      }
      return {images,fresh:false,jobs:[source]};
    }catch(e){
      if(!e.deliveryFailed) throw e;
      await DB.set(source,{done:true,reason:e.message});
      return {images:[],fresh:false,reason:e.message};
    }
  }
  const savedEarlier = old?.reason === 'salvat' || old?.reason === 'salvat ca rezervă';
  if(opt.recoverOnly) return {images:[],fresh:false,reason:!savedEarlier && old?.reason || 'fără cerere recuperabilă'};
  if(old?.done && !opt.retry) return {images:[],fresh:false,reason:!savedEarlier && old.reason || 'încercat deja'};
  if(await opt.capacity() < 1) return {images:[],fresh:false,reason:'plafon'};
  const images = await genMany(prompt,base,close,{...settings,referenceJob:job},Math.max(1,Math.min(opt.count || 1,await opt.capacity())));
  if(images.length && !(await DB.get(job))?.images) await DB.set(job,{images});
  return {images,fresh:true,jobs:[job]};
}
async function finishReferenceJobs(jobs, reason){
  for(const key of jobs) await DB.set(key,{done:true,reason}).catch(e => jErr(e,'finishReferenceJobs'));
}
async function pool(items, k, fn){ const q = items.slice(); const run = async () => { while(q.length){ const x = q.shift(); await fn(x); } }; await Promise.all(Array.from({length:Math.max(1, Math.min(k, q.length))}, run)); }
// V3: micșorarea și codarea reperelor, o dată pe poză
const jpgMemo = new WeakMap(), b64Memo = new WeakMap();
function toJpegC(b, px, q){ if(!(b instanceof Blob)) return toJpeg(b, px, q); let m = jpgMemo.get(b); if(!m){ m = new Map(); jpgMemo.set(b, m); } const k = px + '|' + q; if(!m.has(k)){ const pr = toJpeg(b, px, q); m.set(k, pr); pr.catch(_je => (jErr(_je,'toJpegC'),m.delete(k))); } return m.get(k); }
function b64C(b){ if(!(b instanceof Blob)) return blobToB64(b); let pr = b64Memo.get(b); if(!pr){ pr = blobToB64(b); b64Memo.set(b, pr); pr.catch(_je => (jErr(_je,'b64C'),b64Memo.delete(b))); } return pr; }
// V4: ecranul aprins + progresul
let awakeN = 0, awakeL = null;
async function awakeGet(){ try{ if(!awakeL && navigator.wakeLock && document.visibilityState === 'visible'){ awakeL = await navigator.wakeLock.request('screen'); awakeL.addEventListener('release', () => { awakeL = null; }); } }catch(e){jErr(e,'awakeGet');} }
function keepAwake(on){ awakeN = Math.max(0, awakeN + (on ? 1 : -1)); if(awakeN > 0) awakeGet(); else if(awakeL){ awakeL.release().catch(e => jErr(e,'keepAwake')); awakeL = null; } }
document.addEventListener('visibilitychange', () => { if(awakeN > 0 && document.visibilityState === 'visible') awakeGet(); });
const refProg = {lbl:'', i:0, n:0};
let tfBeNow = '';
const tfBeRO = () => tfBeNow === 'webgl' ? 'placa video (rapid)' : tfBeNow === 'wasm' ? 'procesor (mai lent)' : tfBeNow === 'cpu' ? 'procesor, fără accelerare (lent)' : 'pornește la prima măsurare';
/* ═════════ 🧿 11.2 ═════════
   (1) ✕ pe un reper nu-l mai scoate înainte să existe unul nou: se reface; dacă nu iese unul destul de bun, rămâne cel vechi.
       Un unghi respins de tine se caută întâi mai strict; dacă nu iese așa, intră unul sub pragul obișnuit (înainte, unghiul dispărea
       și nu mai revenea nici la „Refă fișa”, pentru că pragul strict rămânea).
   (2) ✕ și pe pozițiile de corp; ¾ cu toleranță 0,16 (la ¾ silueta se scurtează firesc). O poziție care lipsește cu totul primește cea
       mai apropiată încercare cu fața bună, marcată ⚠️ și nefolosită la poze până o refaci.
   (3) ↻ pe fiecare poză din setul-etalon: se reface doar ea, iar nota setului se recalculează.
   (4) Corpul schimbat („Alt corp”, sau „Adaptează reperele la corpul de acum”): fiecare reper ține minte pentru ce corp a fost făcut.
       Reperele făcute pentru corpul vechi (fișa feței, portretul de aproape, fișa de corp) se refac cu corpul nou; până atunci rămân
       cele vechi. Fișa feței și portretul de aproape primesc corpul nou și în text (portretul pornește de la poza de profil, cu corpul vechi). */
const bodyVer = c => c && c.bodyRev ? c.bodyRev.v || 0 : 0;
const bodyHint = c => c && c.bodyRev && c.bodyRev.txt ? ` The body is now: ${idCut(c.bodyRev.txt, 400)}. Wherever the frame shows the shoulders, chest or waist, show exactly this body, even where image 1 differs.` : '';
const sheetStale = c => sheetOf(c).filter(x => (x.bv || 0) !== bodyVer(c)).map(x => x.ang);
const bsheetStale = c => bsheetOf(c).filter(x => (x.bv || 0) !== bodyVer(c)).map(x => x.pose);
const closeStale = c => !!(c && c.closeRef && c.closeRef.k === c.photo && c.closeRef.img && (c.closeRef.bv || 0) !== bodyVer(c));
function bodyRevBump(c, txt, change){ c.bodyRev = {v:bodyVer(c) + 1, txt:txt || '', change:change || '', at:Date.now()}; }
async function bsheetReject(c, pose, onStep){ return await bsheetGen(c, false, onStep, {only:[pose],redo:true,replace:true,coverage:true,retry:true,signal:new AbortController().signal}).catch(error => { redoInfo = {pose,reason:error.message}; return false; }); }
function etalonStats(run){
  const ok = run.rows.filter(x => x.s != null), avg = f => { const a = ok.map(f).filter(v => v != null); return a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null; };
  run.score = avg(x => x.s); run.face = avg(x => x.fd != null ? idPct(x.fd) : null); run.body = avg(x => x.bd != null ? bodyPct(x.bd) : null); run.look = avg(x => lookPct(x.lk));
}
async function etalonRedo(c, key){
  if(etalonJob) throw new Error('Setul rulează deja.');
  if(busy) throw new Error('Așteaptă să se termine poza din conversație.');
  const runs = etalonOf(c), run = runs[runs.length - 1], E = ETALON.find(x => x[0] === key);
  if(!run || run.set !== 2 || !E) throw new Error('Rulează întâi setul întreg.');
  const ac = new AbortController(), rw0 = rwDay().usd; etalonJob = {cid:c.id, ac, i:ETALON.indexOf(E), one:key}; keepAwake(true);
  try{
    try{ await lookRefOf(c); }catch(e){jErr(e,'etalonRedo');}
    const shot = etalonShot(E[2], run.outfit || await outfitOf(c)), row = {k:key}, t0 = performance.now();
    try{
      const r = await renderPerson(c, shot, ac.signal, {kind:'etalon', tag:'etalon', tm:{t0, s:{}}});
      addUsage(c.id, imgPrice(), 'img', null, 'etalon');
      row.img = await saveImg(r.blob); row.fd = r.fd != null ? r3n(r.fd) : null; row.bd = r.bd != null ? r3n(r.bd) : null; row.lk = lookLite(r.lk);
      if(r.np > 0) row.np = r.np; if(r.faceWarn != null) row.fw = r.faceWarn; if(r.bodyWarn != null) row.bw = r.bodyWarn;
    }catch(e){ if(e.name === 'AbortError') return null; row.err = String(e.message || e).slice(0, 160); }
    row.ms = Math.round(performance.now() - t0); row.s = etalonScore(row); row.redo = 1;
    const i = run.rows.findIndex(x => x.k === key), old = i >= 0 ? run.rows[i] : null;
    if(i >= 0) run.rows[i] = row; else run.rows.splice(ETALON.indexOf(E), 0, row);
    etalonStats(run); run.usd = Math.round(((run.usd || 0) + rwDay().usd - rw0) * 1e4) / 1e4; run.redo = (run.redo || 0) + 1;
    await saveChars(); if(old && old.img) delImg(old.img).catch(e => jErr(e,'etalonRedo'));
    return row;
  } finally { etalonJob = null; keepAwake(false); }
}
/* ═════════ 🎯 11.3 setul-etalon = verificarea fișei ═════════
   (E1) Setul stă în „📷 Reperele”, imediat după fișa de identitate: „🎯 Verifică fișa”.
   (E2) Fiecare rulare ține minte reperele cu care s-a făcut (amprenta reperelor). Dacă nu s-au schimbat, nota e la zi și setul
        nu se mai propune; dacă s-au schimbat (fișa, ✕, alt corp, alt portret, poze în plus), se propune o singură dată.
   (E3) O poză din set care iese foarte bine (fața ≥ 95%, corpul ≥ 95% unde se măsoară, fără altcineva în poză) primește
        „📌 Fă-o reper”: fața intră între pozele tale în plus, iar corpul întreg / așezată / din profil în fișa de corp. */
function refsSig(c){
  if(!c || !c.photo) return '';
  const cr = closeOf(c), parts = [c.photo, c.photoFull || '', 'b' + bodyVer(c), cr ? cr.img : '', ...sheetOf(c).flatMap(x => [x.ang, x.k, x.k2 || '']), ...bsheetOf(c).map(x => x.pose + ':' + x.k), ...(c.refs || [])];
  let h = 2166136261 >>> 0; for(const ch of parts.join('|')){ h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
const etalonFresh = c => { const r = etalonOf(c).slice(-1)[0]; return !!(r && r.sig && r.sig === refsSig(c)); };
const ET_BODY = {full:'front', sit:'sit', side:'side'};   // scena din set → poziția din fișa de corp
const etalonRefOk = x => !!(x && x.img && !x.err && !(x.np > 0) && !x.isRef && x.fd != null && idPct(x.fd) >= 95 && (x.bd == null || bodyPct(x.bd) >= 95));
async function etalonToRef(c, k){
  const run = etalonOf(c).slice(-1)[0], row = run && (run.rows || []).find(x => x.k === k); if(!etalonRefOk(row)) return {ok:false, why:'nu e destul de apropiată'};
  const b = await DB.get(row.img).catch(e => (jErr(e,'etalonToRef'),null)); if(!b) return {ok:false, why:'poza nu mai există'};
  const pd = await profDesc(c).catch(e => (jErr(e,'etalonToRef'),null)), fs = pd ? await faceDescs(b).catch(e => (jErr(e,'etalonToRef'),[])) : [];
  const f = fs.length ? fs.map(x => ({x, d:fdist(x.d, pd)})).sort((a, z) => a.d - z.d)[0] : null;
  const done = [];
  if(f && f.d <= .38 && f.x.box.w >= 60){   // fața: între pozele tale în plus (cel mult 2)
    const box = {x:f.x.box.x / f.x.W, y:f.x.box.y / f.x.H, w:f.x.box.w / f.x.W, h:f.x.box.h / f.x.H};
    let refs = c.refsAuto ? [] : (c.refs || []).slice(0, 2), drop = c.refsAuto ? (c.refs || []).slice() : [];
    if(refs.length >= 2){ const rs = currentRefSet(c)?.e || [], dpOf = kk => { const y = rs.find(z => z.key === kk); return y && y.dp != null ? y.dp : .4; };
      const worst = refs.slice().sort((a, z) => dpOf(z) - dpOf(a))[0]; if(dpOf(worst) > f.d){ refs = refs.filter(x => x !== worst); drop.push(worst); } else refs = null; }
    if(refs){ const kk = await saveImg(b); refs.push(kk); c.refs = refs; delete c.refsAuto; c.refBoxes = {...(c.refBoxes || {}), [kk]:box}; for(const d of drop) delImg(d).catch(e => jErr(e,'etalonToRef')); done.push('fața'); }
  }
  const pose = ET_BODY[k];
  if(pose && row.bd != null && c.photoFull){   // corpul: în fișa de corp, dacă e mai apropiată decât ce e acolo
    const v = bsheetOf(c), h = v.find(x => x.pose === pose);
    if(!h || h.weak || h.bd == null || row.bd < h.bd){ const kk = await saveImg(b), sig = await bodySig(b).catch(e => (jErr(e,'etalonToRef'),null)), e = {pose, k:kk, bd:row.bd, sig, bv:bodyVer(c), from:'etalon'};
      c.bsheet.v = h ? v.map(x => x === h ? e : x) : v.concat(e); c.bsheet.v.sort((a, z) => Object.keys(BSHEET_VIEWS).indexOf(a.pose) - Object.keys(BSHEET_VIEWS).indexOf(z.pose)); if(h) delImg(h.k).catch(e => jErr(e,'etalonToRef')); done.push('corpul (' + BSHEET_RO[pose] + ')'); }
  }
  if(!done.length) return {ok:false, why:'reperele de acum sunt deja mai apropiate'};
  row.isRef = 1; await saveChars(); try{ headCache.clear(); }catch(e){jErr(e,'etalonToRef');}
  return {ok:true, done};
}
// 16.0.7.7: canonical source, native pixels, no generated close-reference substitution.
async function canonicalSceneHead(c, full, id, fr, variant=0, sourceOnly=false){
  const box = await viLocalBox(full);
  if(!box) return sourceOnly ? full : headRefOf(c, full, id);
  const u = URL.createObjectURL(full);
  try{
    const im = await loadImgEl(u), W=im.naturalWidth,H=im.naturalHeight;
    const side=Math.min(W,H,Math.max(box.w*W,box.h*H)*(fr.k==='close'?(fr.p.startsWith('Tight facial portrait')?1.35:variant===1?2.35:1.85):2.3));
    const x=Math.max(0,Math.min(W-side,(box.x+box.w/2)*W-side/2));
    const y=Math.max(0,Math.min(H-side,(box.y+box.h/2)*H-side/2));
    const cv=document.createElement('canvas'); cv.width=cv.height=Math.max(1,Math.min(1024,Math.round(side)));
    cv.getContext('2d').drawImage(im,x,y,side,side,0,0,cv.width,cv.height);
    return await new Promise(r=>cv.toBlob(r,'image/jpeg',.96)) || full;
  } finally {URL.revokeObjectURL(u);}
}
// 16.0.7.8: only ordinary direct selfies; explicit drinking/face coverage wins.
function clearFaceSelfie(shot){
  const t=String(shot||'');
  if(photoCameraMode(t)!=='direct' || !/\b(?:cup|mug|tea|coffee)\b/i.test(t) || /\b(?:sipping|drinking|sip|drinks|at (?:her |the )?lips|cover(?:ing)? (?:her |the )?face)\b/i.test(t)) return '';
  return 'Hold the cup below the chin, with the entire face unobstructed; steam drifts away from the face.';
}
function closeScenePrompt(c, shot, fr, asked, fix, st, opt = {}){
  const age=opt.chatIdentity ? null : canonicalPhotoAge(c);
  return [ 'Image 1 is the canonical face reference. Preserve its facial geometry, skin texture, hair color and distinguishing marks.'+(age==null?'':` The adult character is ${age} years old.`), photoHairInstruction(shot).trim(), fr.p, asked.length?'Required: '+asked.join('; '):'', shot, clearFaceSelfie(shot), fix?'Correct only these defects: '+fix:'', STIL_TAG[st]].filter(Boolean).join('. ');
}
function standardChatPhoto(c,shot,opt){
  return opt.chatIdentity && (c.stil || 'photo') === 'photo' && (opt.requestedExposure || exposureMode(shot)) === 'clothed';
}
// 17.15: pentru un cadru apropiat, din referința de corp se trimite doar partea de sus (cap până la șolduri), ca generatorul să ia
// bustul și umerii de acolo fără să copieze încadrarea întreagă a referinței
async function upperBodyCrop(blob, frac = .6){
  if(!blob) return blob;
  try{
    const bm = await createImageBitmap(blob), h = Math.max(64, Math.round(bm.height * frac));
    const cv = document.createElement('canvas'); cv.width = bm.width; cv.height = h; cv.getContext('2d').drawImage(bm, 0, 0, bm.width, h, 0, 0, bm.width, h);
    if(bm.close) bm.close();
    return await new Promise(r => cv.toBlob(b => r(b || blob), 'image/jpeg', .92));
  }catch(e){jErr(e,'upperBodyCrop'); return blob; }
}
async function creatorScene(c, shot, signal, fix, opt, full, id, fr){
  const st = c.stil || 'photo', model = S.wkChat || 'ancorat';
  const asked = photoRequestDetails(opt.asked || []);
  const standard = standardChatPhoto(c,shot,opt);
  if(standard && opt.composition === 'solo-full' && fr.k !== 'full') fr = framingOf('exactly one person in the photo, visible from head to feet without cropping');
  else if(standard && opt.faceOnly && fr.k !== 'close') fr = framingOf('face only portrait');
  let face = await canonicalSceneHead(c, full, id, fr, opt.faceRefVariant, standard);
  const exposure = opt.requestedExposure || exposureMode(shot);
  if(exposure === 'clothed' && st === 'photo') face = await sceneFace(face, [c.photo, fr.k, !!fr.faceOnly, opt.faceRefVariant || 0].join('|'), c.photo);   // 17.28
  const nude = exposure === 'explicit' ? ' The fictional character is clearly an adult (18+), fully nude with visible external genital anatomy as requested; anatomically plausible and non-graphic, not a sexual act. Generate only if the selected image provider permits it.' : exposure === 'full' ? ' The character is clearly an adult (18+); natural, non-explicit artistic nudity, not a sexual act.' : exposure === 'topless' ? ' The character is clearly an adult (18+) and is topless as requested; bare breasts visible, no shirt or bra, lower-body clothing stays as described. Do not turn this into full nudity.' : '';
  // 9.53: pentru cereri explicite de bust gol/nuditate, adaugă un reper separat de corp.
  // Pozele îmbrăcate rămân pe fluxul existent cu o singură referință, ca să nu afectăm scena sau hainele.
  let bodyRef = null;
  if(exposure !== 'clothed'){
    try{
      if(opt.sceneWardrobe && chatBodyKey(c) === c.photo) bodyRef = (await bodyRefFor(c, shot, opt))?.blob || null;
      if(!bodyRef && c.photoFull){ const fb = await DB.get(c.photoFull).catch(e => (jErr(e,'creatorScene'),null)); if(fb) bodyRef = await headHide(await fullBodyRef(fb, c.fullBox), 'hx:' + c.photoFull); }
      if(!bodyRef) bodyRef = await bodySquare(full, id && !id.none ? id : null);
    }catch(e){jErr(e,'creatorScene'); bodyRef = null; }
  }
  const bustChange = !opt.sceneWardrobe && /(?:bust|breasts?|chest|s[âa]nii?|ț[âa]țele)[^.!?]{0,45}(?:mai mare|larger|bigger|increase|mai mic|smaller|reduce|mai proeminent|more prominent)|(?:mai mare|larger|bigger|increase|mai mic|smaller|reduce|mai proeminent|more prominent)[^.!?]{0,45}(?:bust|breasts?|chest|s[âa]nii?|ț[âa]țele)/i.test(String(shot || ''));
  const bodyLock = bustChange
    ? ' USER-REQUESTED BODY CHANGE OVERRIDE — the current request explicitly changes the bust size. Apply that change clearly and visibly to the bust only, following the requested direction; the current body reference is the starting point, not a constraint against this requested change. Keep the same face, age, hair, skin, body build, waist, hips, pose and scene unless separately requested. Do not silently ignore the requested bust change. Preserve believable anatomy and natural gravity. Image 2 defines identity and baseline anatomy, but the explicitly requested bust-size change takes priority for this feature only; do not copy its clothing, pose, framing or background.'
    : exposure !== 'clothed'
      ? ' BODY-PROPORTION PRIORITY — MATCH THE PROFILE SCALE, NOT AVERAGE ANATOMY: the body reference is the source of truth for this character’s bust size. Match its apparent volume, forward projection, width, fullness and lower contour relative to the ribcage, shoulders and waist. Preserve the same distinctly large or very large scale when shown in the reference; do not downsize, flatten, lift, narrow, minimize or normalize it. Make that established volume clearly readable in the requested image through accurate anatomy, unobstructed visibility and scene-appropriate framing—not by inventing a larger body than the reference. NATURAL HUMAN ANATOMY: believable tissue weight and gravity, naturally varied contours, gradual transition into the chest wall, subtle left-right asymmetry, and shape that responds to posture and camera perspective. Avoid rigid spherical forms, hard edges, mirrored symmetry or an unnaturally fixed high position. Realism must not be used as a reason to reduce the reference size. Image 2 defines body anatomy and proportions only, never clothing, pose, camera framing or background.'
      : '';
  // 9.85 (1): și la pozele cu haine, corpul vine dintr-o poză (întreagă sau din fișa de corp, după poziție), nu doar din text
  let clothedBody = null;
  if(!bodyRef && exposure === 'clothed' && st === 'photo' && !fr.faceOnly){ try{ clothedBody = await bodyRefFor(c, shot, opt); if(opt.bounded && clothedBody) clothedBody = {...clothedBody, full2:null}; if(clothedBody && fr.k === 'close') clothedBody = {...clothedBody, blob:clothedBody.profile && physRefOk(c) && c.physRef.seen !== 'full' ? clothedBody.blob : await upperBodyCrop(clothedBody.blob), full2:null, upper:true}; }catch(e){jErr(e,'creatorScene'); clothedBody = null; } }   // 17.15: și la cadrul apropiat (doar partea de sus a corpului)
  // 9.83 (2): scena cere un unghi pe care portretul nu-l arată (profil, zâmbet larg) → și unghiul din fișa de identitate
  let angRef = null, angName = '', angTxt = '', angLbl = '', ang2 = null;   // 10.6 (B) + 11.0 (C2): după scor; fără corp în cadru, două
  if(standard && !fr.faceOnly && !bodyRef && !faceHidden(shot)){   // 17.28: și în chat, unghiul potrivit scenei (profil, râs, privire în jos…); altfel, ancora
    try{ const as = await angleRefsFor(c, opt.mediaShot || shot, true, 1); if(as[0]){ refUsed(c, as[0].ang); angRef = as[0].img; angTxt = as[0].txt; angLbl = as[0].lbl; } }catch(e){jErr(e,'creatorScene');}
  }else if(!standard && !opt.faceOnly && !bodyRef && st === 'photo'){ const wantS = !!(opt.sref && sceneRefOn(c, opt)), room = clothedBody ? 2 + (clothedBody.full2 ? 1 : 0) + (wantS ? 1 : 0) < 4 : true;
    try{ const as = await angleRefsFor(c, shot, room, clothedBody || opt.bounded ? 1 : 2, !!opt.idLeg); if(as[0]){ angRef = as[0].img; angName = as[0].name; angTxt = as[0].txt; angLbl = as[0].lbl; } if(as[1]) ang2 = as[1]; }catch(e){jErr(e,'creatorScene');} }
  let ratioTxt = ''; if(clothedBody && !opt.chatIdentity){ try{ ratioTxt = bodyRatioText(await refBodySig(c)); }catch(e){jErr(e,'creatorScene');} }   // 9.89 (a)
  const wardrobe = chatReferenceWardrobe(c, shot, opt);
  const faceInstruction = clothedBody
    ? `Image 1 is a close-up of ${c.name}'s face: keep exactly this face and identity (${HEAD_KEEP}). Image 2 shows ${c.name}'s ${clothedBody.upper ? 'upper body, from head to hips' : 'whole body'} (its head is blurred on purpose: take ONLY the body from it, never the face or the hair): reproduce exactly the same body, with the same build, weight, height impression and proportions of shoulders, chest, waist, hips, arms and legs; ${wardrobe ? 'Follow the wardrobe priority above; do not copy pose, framing, background or light.' : 'Do not copy its clothing, pose, framing, background or light.'}${clothedBody.full2 ? ` Image ${angRef ? 4 : 3} is the same person's whole body standing, front view (head blurred on purpose): the same body, for its exact proportions.` : ''}${ratioTxt ? ' ' + ratioTxt : ''}${angRef ? ` Image 3 is ${angTxt}` : ''}`
    : angRef
    ? `Image 1 is a close-up of this person's face only: keep exactly this face and identity (${HEAD_KEEP}). Image 2 is ${angTxt}${ang2 ? ' Image 3 is ' + ang2.txt : ''} Everything else comes from this text, not from the references.`
    : bodyRef
    ? `Image 1 is the exact head reference for ${c.name}; preserve the same facial identity and the hair and glasses exactly as shown. Image 2 is the body/proportion reference for ${c.name}; preserve the same build and silhouette, especially bust size and shape, ${wardrobe ? 'and follow the wardrobe priority above; do not copy its pose, framing or background.' : 'but do not copy its clothing, pose, framing or background.'}`
    : 'The reference image is a close-up of this person’s head: keep exactly this face and identity (' + HEAD_KEEP + '); everything else comes from this text, not from the reference.';
  // 10.1 (S5): camera din poza dinainte (cu persoana acoperită) intră într-un loc de reper rămas liber; corpul și fața au prioritate
  let sref = null, srefN = 0;
  if(!standard && !opt.faceOnly && opt.sref && !bodyRef && sceneRefOn(c, opt)){
    if(clothedBody){ const used = [angRef, clothedBody.full2].filter(Boolean).length; if(used < 2){ sref = opt.sref; srefN = 3 + used; } }
    else { sref = opt.sref; srefN = angRef ? (ang2 ? 4 : 3) : 2; }
  }
  const fiS = !sref ? faceInstruction : (srefN === 2 ? 'Image 1 is a close-up of this person’s head: keep exactly this face and identity (' + HEAD_KEEP + ').' : faceInstruction) + srefText(srefN);
  const continuity = opt.sceneWardrobe ? CHAT_PHOTO_CONTINUITY + ' ' + wardrobe + (opt.usePortraitBody ? ' The selected portrait body reference takes precedence over any conflicting written body traits. ' : ' ') : '';
  const bustLock = !bustChange && !fr.faceOnly && (clothedBody || bodyRef || c.photoFull) ? BUST_FIDELITY + ' ' : '';   // 17.15: și la cadrul apropiat cu pieptul vizibil
  const dress = standard && asked.some(x=>/\b(?:dress|gown)\b(?!\s+(?:shirt|shoes|pants|trousers|code)\b)/i.test(x) && !/\b(?:no|without|avoid|instead of)\b/i.test(x));
  const required = asked.length ? `REQUESTED, must be clearly visible: ${asked.join('; ')}. ${dress ? 'Show the requested dress as a single one-piece garment, with a continuous bodice and skirt. ' : ''}` : '';
  const physLock = exposure === 'clothed' ? physLine(c, fr, {shot, bust:!bustChange && !!bustLock}) : '';   // 17.17: fața și corpul măsurate, explicit
  let prompt = `${ageIdentityLead(c,opt,shot)}${physLock}${stilLead(st)}${continuity}${bustLock}${required}${stilFrame(st, fr.p)}. ${glassLead(c, id, [shot, ...asked].join(' '))}${shot}.${fix ? ` Corrections from the previous attempt: ${fix}.` : ''}${nude}${faceInstruction}${bodyLock} The person, permanent look unless the request above changes something: ${opt.chatIdentity ? 'as shown in the references' : lookText(c, id, shot) || 'as in the reference'}. ${NO_BEAUTY} ${STIL_TAG[st]}`;
  const closeOnly = fr.k==='close' && exposure==='clothed' && !angRef && !sref && !clothedBody;
  if(closeOnly) prompt=closeScenePrompt(c,shot,fr,asked,fix,st,opt) + (physLock ? ' ' + physLock : '');
  const permanent = (opt.chatIdentity ? chatIdentityText(c, id, {shot, faceOnly:fr.faceOnly, noGlasses:!closeOnly, exposure}) : '') + (opt.sceneWardrobe ? ' ' + chatMediaRules(shot, [...asked, opt.mediaRequest || '']).text + ' ' + wardrobe : '');
  prompt += permanent;
  // 17.27: pozele îmbrăcate pleacă toate cu cererea scurtă din app-cerere.js; cadrele neîmbrăcate și stilurile desenate rămân cum erau
  if(exposure === 'clothed' && st === 'photo') return await sendRequest(c, opt.mediaShot || shot, signal, fix, opt, id, fr, {face, body:clothedBody, ang:angRef, angTxt, angLbl, ang2, sref, model});
  if(useF3()){   // 9.43/9.53: FLUX 3 folosește fața + reperul de corp și prioritizează proporțiile bustului la cereri topless/nud
    const fb = !standard && c.photoFull ? await DB.get(c.photoFull).catch(e => (jErr(e,'creatorScene'),null)) : null;
    const body = fr.faceOnly ? bodyRef : bodyRef || clothedBody?.blob || (fb ? await headHide(await fullBodyRef(fb, c.fullBox), 'hx:' + c.photoFull) : null);   // 13.6: capul estompat
    const face2 = face;   // 10.3
    const p3 = opt.faceOnly ? closeScenePrompt(c,shot,fr,asked,fix,st,opt) : `${ageIdentityLead(c,opt,shot)}${stilLead(st)}${continuity}${bustLock}${required}${stilFrame(st, fr.p)}. ${glassLead(c, id, [shot, ...asked].join(' '))}${shot}.${fix ? ` Corrections from the previous attempt: ${fix}.` : ''}${nude} Image 1 is ${c.name}'s head: keep her face exact, the same face shape, eyes, nose, lips, skin tone and texture, and any marks, and the hair exactly as shown (the same color, length, texture, volume and parting); preserve eyewear only if present in the reference.${body ? ` Image 2 is ${c.name}'s body reference: match the profile reference's actual bust scale precisely: preserve its apparent volume, forward projection, width and fullness relative to shoulders, ribcage and waist. If it is very large/prominent in the reference, keep it equally large/prominent and clearly visible in the requested framing; never normalize, flatten, narrow or reduce it. Do not exaggerate beyond the reference. ${wardrobe ? 'Follow the wardrobe priority above; do not copy reference pose or background.' : 'Do not copy the reference clothes, pose or background.'}` : ''} ${c.name}, permanent look unless the request above changes something: ${opt.chatIdentity ? 'as shown in the references' : lookText(c, id, shot) || 'as in image 1'}. Place, pose, framing and light follow the scene text. Outfit follows the wardrobe priority. ${STIL_TAG[st]}`;
    const s3 = !standard && !opt.faceOnly && opt.sref && !bodyRef && sceneRefOn(c, opt) ? opt.sref : null;   // 10.1 (S5)
    const angles = standard ? (angRef ? [{img:angRef,txt:angTxt}] : []) : !opt.faceOnly && st === 'photo' && exposure === 'clothed' ? await angleRefsFor(c, shot, true, fr.k === 'close' ? 1 : 2).catch(e => (jErr(e,'creatorScene'),[])) : [];
    const refs3 = [face2, body].filter(Boolean);
    let p3Final = p3 + permanent;
    for(const a of angles){ refs3.push(a.img); p3Final += ` Image ${refs3.length} is ${a.txt} Use this angle only for facial geometry, not the scene or outfit.`; }
    if(s3){refs3.push(s3);p3Final += srefText(refs3.length);}
    let b3 = await f3Image(p3Final, refs3, S.wkSize, signal), ret = false;
    // 9.50: și pe FLUX 3 fața se măsoară în telefon și se retușează dacă s-a îndepărtat (înainte, pe FLUX 3 nu se verifica)
    if(!opt.publishDirect && st === 'photo' && rwReady()){
      const lf = await localFace(b3, c);
      if(lf.d != null && lf.d > FACE_OK){ try{ const r = await retouchBest(c, b3, signal, 'ancorat', shot, 'retus'); if(r && r.used){ b3 = r.blob; ret = true; addUsage(c.id, imgPrice(), 'img', null, 'retus'); } }catch(e){ if(e.name === 'AbortError') throw e; } }
    }
    return {prompt:p3Final, blob:b3, engine:'flux3', refs:(body ? 'față + corp' : 'față') + (angles.length ? ' + '+angles.map(a=>a.lbl).join(' + ') : '') + (s3 ? ' + decorul pozei dinainte' : ''), retouched:ret, sref:!!s3};
  }
  const singleInstruction = 'The single reference is the exact face and hair. Use the stated permanent body traits for proportions, with the requested pose and clothing.';
  const singlePrompt = prompt.replace(faceInstruction, singleInstruction).replace(/Image 2 defines[^.]*\./g, '');
  const genOpt = bodyRef
    ? {model, one:face, p1:singlePrompt, why:opt.why || 'chat', size:opt.size} // încearcă față + corp; la eroare revine automat la față, nu pierde identitatea
    : {model, force:{two:false, px:1024}, p1:singlePrompt, why:opt.why || 'chat', size:opt.size};   // 9.83: size = schița, când e cazul
  const genOpt2 = {px1:1024,...(clothedBody ? {model, one:face, p1:singlePrompt, why:opt.why || 'chat', size:opt.size, extra:[angRef, clothedBody.full2].filter(Boolean), px2:768}
    : angRef ? {model, force:{two:true}, p1:singlePrompt, why:opt.why || 'chat', size:opt.size, ...(ang2 ? {extra:[ang2.img]} : {})} : genOpt), multi:opt.multi || 0};
  const promptS = sref ? prompt.replace(faceInstruction, fiS) : prompt;   // 10.1 (S5); p1 (rezerva cu un singur reper) rămâne fără decor
  if(sref){ if(clothedBody) genOpt2.extra = [...(genOpt2.extra || []), sref]; else if(angRef) genOpt2.extra = [...(ang2 ? [ang2.img] : []), sref]; else genOpt2.force = {two:true}; }
  const ref2 = clothedBody ? clothedBody.blob : angRef || bodyRef || sref;
  let blob = await genImage(promptS, face, signal, ref2, genOpt2);
  const refsTxt = ['față', bodyRef && 'corp', clothedBody && 'corp: ' + BSHEET_RO[clothedBody.pose], angRef && angLbl, ang2 && ang2.lbl, sref && 'decorul pozei dinainte'].filter(Boolean).join(' + ');
  if(Array.isArray(blob)) return {prompt:promptS, blob:blob[0], blobs:blob, engine:'creator', refs:refsTxt, sref:!!sref};   // 9.86: schițele, toate deodată
  // fața: dacă s-a îndepărtat de personaj, retușul obișnuit (doar fața; cadrul și hainele rămân); cu „identitate maximă” îl face idBoost
  if(st === 'photo' && !opt.bounded && !idBoostOn(c, opt)){
    const lf = await localFace(blob, c);
    if(lf.d != null && lf.d > .45){ var crRet = true; try{ const r = await retouchBest(c, blob, signal, model, shot, 'retus'); if(r && r.used){ blob = r.blob; addUsage(c.id, imgPrice(), 'img', null, 'retus'); } }catch(e){ if(e.name === 'AbortError') throw e; } }
  }
  return {prompt:promptS, blob, engine:'creator', refs:refsTxt, sref:!!sref, retTried:typeof crRet !== 'undefined' && !!crRet};
}
// cât respectă fiecare variantă cererea și scena (un singur apel, toate pozele deodată)
async function adhScores(c, list, shot, asked, signal){
  try{
    const imgs = []; for(const x of list) imgs.push(await blobToB64(await toJpeg(x.blob, 512, .82)));
    const out = await stream('You compare generated photos with a request. Answer with JSON only.', [{role:'user', images:imgs, text:
`Each of the ${list.length} images should show: "${String(shot).slice(0, 900)}".${asked && asked.length ? ` The user explicitly asked for: ${asked.join('; ')}.` : ''}
For each image, in order, score 0-10 how well it matches the request and the scene (requested details first, then place, outfit, pose, framing, activity). Ignore who the person is.
JSON: {"s":[${list.map(() => '0').join(',')}]}`}], {max:120, signal, cid:c.id, aux:true, tag:'pozeai'});
    const j = parseJSON(out); return Array.isArray(j.s) ? list.map((_, k) => Math.max(0, Math.min(10, +j.s[k] || 0))) : null;
  }catch(e){ if(e.name === 'AbortError') throw e; return null; }
}
// rezervă fără AI: ultima stare cunoscută + acțiunile din ultimul mesaj al personajului (în română; generatorul înțelege și așa)
function fallbackShot(c, ch, exclude){
  const w = ch.where || {}, last = [...ch.msgs].reverse().find(x => x !== exclude && x.role === 'ai' && x.text && !x.err);
  const acts = last ? (last.text.match(/\*[^*]+\*/g) || []).map(a => a.replace(/\*/g, '').trim()).filter(a => !/trimite o poz/i.test(a)).join('; ') : '';
  const parts = ['selfie', w.room && w.room !== 'other' ? 'in the ' + w.room : w.place, w.position, w.outfit, acts, w.light || lightEn(charNow(c))].filter(Boolean);
  const user = [...ch.msgs].reverse().find(x => x !== exclude && x.role === 'user' && x.text && !x.err && !x.pending);
  const request = user && photoWant(user.text) === 'da' ? user.text.trim().slice(0, 400) : '';
  if(request) return ['Natural photo of the reference character', 'Current photo direction: ' + request, ...parts.slice(1)].join(', ');
  return [...parts, 'natural lighting, keeping the same person as in the reference'].join(', ');
}
// promptul final + generarea; poza de profil e reperul pentru orice poză (identitate), scena vine din descriere
function identityOutfit(c, shot, opt = {}){
  if(opt.sceneWardrobe || !c.outfitLock || opt.requestedExposure && opt.requestedExposure !== 'clothed' || exposureMode(shot) !== 'clothed') return shot;
  return shot + '. Fixed wardrobe: ' + c.outfitLock + '. Keep this outfit across locations and poses, including its colors, layers and cut. Preserve the character’s baseline chest volume, waist, hips and build under the fabric; change only the pose, lighting and setting described.';
}
// 16.0.6.7: ordinary photo camera geometry, independent of identity.
/* 17.15: cana de cafea care apărea „din oficiu”. Băutura rămâne în scenă doar dacă cineva a pomenit-o în ultimele mesaje
   (cafea, ceai, cană, ceașcă, pahar, bea…); altfel fraza cu ea iese din descriere, iar mâna liberă rămâne goală. */
const DRINK_EN = /\b(?:cup|cups|mug|mugs|coffee|espresso|cappuccino|latte|tea|teacup|glass of|wine|beer|drink(?:ing)?|sipp?(?:ing)?)\b/i;   // 17.27: regulile noi sunt în app-cerere.js (stripDrinks, drinkWanted)
function dropInventedDrink(shot, ch, exclude){
  const t = photoCleanWords(shot); if(!DRINK_ANY.test(t) || drinkWanted(ch, exclude)) return t;
  const out = stripDrinks(t);
  return out.length >= 15 ? out + (/[.]$/.test(out) ? '' : '.') + ' The free hand is empty and relaxed.' : t.replace(new RegExp(DRINK_ANY.source, 'gi'), '').replace(/\s{2,}/g, ' ').trim();
}
function ordinarySceneGeometry(shot, opt = {}){
  let text = cleanPhotoScene(shot,opt);
  if((opt.together || opt.partner) && !isDetailPhoto(text) && (opt.requestedExposure || exposureMode(text)) === 'clothed') return text + ' ' + MULTI_ANATOMY;   // 17.12
  if(isDetailPhoto(text) || opt.together || opt.partner || (opt.requestedExposure || exposureMode(text)) !== 'clothed') return text;
  if(/\b(?:tripod|self-timer|propped|timer)\b/i.test(text)) return text;
  const selfie = /\bselfie\b/i.test(text), mirror = /\bmirror\b|oglind[ăa]/i.test(text); 
  if(selfie && !mirror) text=text.replace(/\bin both hands\b|\bwith both hands\b/gi,'in one hand');
  const heldObj = /\b(?:hold(?:s|ing)?|carr(?:y|ies|ying)|sipp?(?:ing)?|drink(?:s|ing)?|read(?:s|ing)?|stir(?:s|ring)?|eat(?:s|ing)?)\b/i.test(text.replace(/\b(?:hold(?:s|ing)?|with)\s+(?:the|a|her|his)\s+(?:phone|camera|smartphone)\b[^,.;]*/gi, ''));
  const camera = selfie && !mirror ? 'Direct front-camera viewpoint; the capturing phone is outside the frame. One arm holds the camera outside the frame; ' + (heldObj ? 'the other hand holds only the object named in the scene.' : 'the other hand is empty, relaxed or resting naturally.') + ' The camera arm ends outside the image. No visible phone, no spare phone, no extra hand or arm. No mirror or second camera viewpoint.' : selfie && mirror ? 'Mirror selfie: one consistent reflection and one phone held naturally; no duplicated reflected limbs.' : 'One coherent camera viewpoint.';
  return text + ' CAMERA GEOMETRY 16067: ' + camera + ' Natural human anatomy: two arms and two hands per person, five fingers per hand when fully visible; respect occlusion and cropping. Keep each requested object in a physically consistent position; do not duplicate it accidentally.';
}
function chatMediaRules(scene, requested){
  const text = (Array.isArray(requested) ? requested.join('. ') : String(requested || '')).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const camera = (scene + ' ' + text).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const mode = /\bselfie\b/.test(camera) && /\b(?:mirror|oglind\w*)\b/.test(camera) ? 'mirror' : photoCameraMode(scene) === 'direct' ? 'direct' : 'normal';
  const clauses = text.split(/[.!?;]+/).filter(part => !/\b(?:fără|fara|without|no|niciun|nicio)\b/u.test(part));
  const allowPhone = mode === 'mirror' || (mode !== 'direct' && clauses.some(part => /\b(?:telefon\w*|smartphone|(?:mobile|cell) phone|phone)\b/u.test(part) && /\b(?:ține|tine|ţine|folosește|foloseste|verifică|verifica|ridică|ridica|hold\w*|check\w*|us(?:e|es|ing)|in hand|în mână|in mana)\b/u.test(part)));
  const allowProp = clauses.some(part => /\b(?:ține|tine|ţine|holding|holds?|ridică|ridica|pune|bea|bei|citesti|gatesti|amestec\w*|mananc\w*|citește|citeste|gătește|gateste|sip\w*|drink\w*|read\w*|pick\w*|carry\w*|stir\w*)\b/u.test(part) && /\b(?:can[ăa]\w*|căni|cafea\w*|cea[șşs]c[ăa]\w*|pahar\w*|sticl[ăa]\w*|cart(?:e|ea)|umbrel[ăa]\w*|lingur[ăa]\w*|geant[ăa]\w*|obiect\w*|cup\w*|mug\w*|coffee|glass|bottle|book\w*|umbrella|spoon|bag|ganter\w*|tigai\w*|laptop\w*|dumbbells?|object)\b/u.test(part));
  const hands = allowProp ? 'Only handle objects required by the explicit requested action. Add no incidental props to hands.' : 'Keep visible hands empty, with no handheld props except a phone when allowed below.';
  const phone = mode === 'mirror' ? 'Show exactly one phone held naturally in the mirror reflection.' : allowPhone ? 'Show one phone only as required by the explicit action.' : 'No visible phone in a hand or elsewhere in frame; the recording device stays off camera.';
  return {allowPhone, allowProp, mirror:mode === 'mirror', text:hands + ' ' + phone};
}
function chatReferenceWardrobe(c, scene, opt){
  if(!opt.sceneWardrobe || (opt.requestedExposure || exposureMode(scene)) !== 'clothed') return '';
  const text = [...(opt.asked || []), opt.mediaRequest || ''].join(' ').normalize('NFD').replace(/\p{M}/gu,'');
  if(/\b(?:rochie|rochia|bluz[ăa]|bluza|tricou|căma[șs][ăa]|camasa|fust[ăa]|fusta|pantaloni|geac[ăa]|pulover|costum|haine|ținut[ăa]|tinuta|dress|gown|blouse|shirt|skirt|trousers|pants|jacket|sweater|outfit|clothes)\b/iu.test(text)) return 'Use the explicitly requested outfit; preserve the same anatomy under it.';
  return c.outfitLock ? 'Wear this fixed wardrobe: ' + c.outfitLock + '. Preserve its cut, colors, layers and fit.' : 'Keep the clothing visible on the selected body reference, or the main portrait if there is no body reference. Preserve garment cut, color, layers and fit. Incidental styling invented in the scene description is lower priority.';
}
function photoCameraMode(shot){
  const t=cleanPhotoScene(shot);
  return /\b(?:tripod|self-timer|propped|timer)\b|trepied/i.test(t)?'timer':/\bmirror\b|oglind/i.test(t)?'mirror':/\bselfie\b/i.test(t)?'direct':'normal';
}
/* ═════════ 17.12 Garda de anatomie ═════════
   Fiecare poză publicată (inclusiv cele „publicate direct”, cele cu tine, cu partener și cele de grup) trece printr-o verificare
   doar a anatomiei: brațe/mâini per persoană, membre neconectate, degete în plus sau topite, corpuri lipite, persoane dublate,
   obiecte deformate în mână. Defect clar → se reface poza cu o corecție concretă (cel mult de 2 ori); dacă rămâne greșită,
   nu se publică (o vezi în chat ca „nepublicată”, cu motivul). Identitatea, reperele, pragurile și Runware rămân neatinse. */
const MULTI_ANATOMY = 'Natural human anatomy for every person: exactly two arms and two hands each, five fingers on each fully visible hand; every hand and arm clearly belongs to one person; bodies and limbs do not merge or overlap impossibly; each person appears exactly once.';
/* 17.16: mărimea bustului, ca număr pe o scară fixă, citită O dată din referința de corp (cache la personaj). Generatorul primea doar
   „păstrează volumul stabilit” și media-iza bustul; acum primește mărimea explicit, iar verificarea de după generare o compară. */
const BUST_SCALE = ['', 'small', 'medium', 'large', 'very large', 'extremely large'];
const BUST_WORDS = ['', 'a small bust', 'a medium bust', 'a large, full bust', 'a very large, heavy bust that projects well forward and is wider than the ribcage', 'an extremely large, heavy bust, far larger than average, projecting far forward and much wider than the ribcage; it clearly dominates the torso silhouette and fills and stretches the clothing'];
const BUST_RO = ['', 'mic', 'mediu', 'mare', 'foarte mare', 'extrem de mare'];
const bustJobs = new Map();
function bustRefKey(c){ return (typeof chatBodyKey === 'function' && chatBodyKey(c)) || c.photoFull || c.photo || ''; }
const bustRefOk = c => !!(c && c.bustRef && c.bustRef.k === bustRefKey(c) && c.bustRef.lvl >= 1);
async function bustRefOf(c, signal){
  if(!c || looksYoung(c)) return null;
  if(bustRefOk(c)) return c.bustRef; if(physNo(c)) return null;
  const key = bustRefKey(c); if(!key || !aiReady()) return null;
  if(bustJobs.has(c.id + key)) return bustJobs.get(c.id + key);
  const job = (async () => {
    const blob = await DB.get(key).catch(e => (jErr(e,'bustRefOf'),null)); if(!blob) return null;
    const j = await evalJSON('You measure body proportions in reference photos for an image generator. Answer with JSON only.', [{role:'user', image:await blobToB64(await toJpeg(blob, 1024, .86)), text:
`Rate the visible bust size of the main (adult) person, judged against her/his own shoulders, ribcage and torso, including under clothing, on this fixed scale:
1 small · 2 medium · 3 large · 4 very large · 5 extremely large (far larger than average, dominates the torso silhouette).
Do not soften or average it. If the chest is not visible, use 0.
JSON: {"bust":0,"note":"max 14 English words on shape and projection"}`}], {max:800, signal, cid:c.id, aux:true, tag:'profil'});
    const lvl = Math.round(+j?.bust || 0);
    if(!(lvl >= 1 && lvl <= 5)) return null;
    c.bustRef = {k:key, lvl, note:String(j.note || '').slice(0, 120), at:Date.now()}; saveChars();
    return c.bustRef;
  })().catch(e => { jErr(e,'bustRefOf'); if(e.refusal){ c.physNo = {k:physRefKey(c), at:Date.now()}; saveChars(); } return null; }).finally(() => bustJobs.delete(c.id + key));
  bustJobs.set(c.id + key, job); return job;
}
function bustLine(c, fr){
  if(!bustRefOk(c) || (fr && fr.faceOnly)) return '';
  const b = c.bustRef;
  return `BUST SIZE of this character (measured on the body reference, keep it exactly, do not shrink or average it): ${BUST_WORDS[b.lvl]}${b.note ? ' (' + b.note + ')' : ''}. `;
}
/* 17.17: același mecanism ca la bust, pentru tot fizicul: siluetă, șolduri, plinătatea feței, buze, nas, ten (scări fixe) plus
   forma feței, ochii, sprâncenele și semnele particulare (text scurt). Se măsoară O dată din poza de profil + referința de corp,
   intră explicit în prompt și se compară după generare, în același apel cu garda de anatomie. Pragurile identității faciale
   (distanța feței) rămân neatinse: aceasta e doar o descriere în plus, nu o poartă. */
const PHYS = {
  build:{body:true, ro:'siluetă', w:['', 'very slim, petite frame', 'slim build', 'average build', 'full-figured build, soft and rounded', 'heavy, plus-size build, large soft body']},
  hips:{body:true, ro:'șolduri', w:['', 'narrow hips', 'slightly narrow hips', 'average hips', 'wide hips, clearly wider than the waist', 'very wide, broad hips']},
  bust:{body:true, ro:'bust', w:BUST_WORDS},
  face:{ro:'față (plinătate)', w:['', 'very lean, angular face with prominent cheekbones', 'lean face', 'average face fullness', 'full, soft face with rounded cheeks', 'very full, round face with soft jawline']},
  lips:{ro:'buze', w:['', 'thin lips', 'slightly thin lips', 'medium lips', 'full lips', 'very full lips']},
  nose:{ro:'nas', w:['', 'very small nose', 'small nose', 'medium nose', 'large nose', 'very large, prominent nose']},
  skin:{ro:'ten', max:6, w:['', 'very fair skin', 'fair skin', 'light olive or light tan skin', 'olive or tan skin', 'brown skin', 'dark brown skin']}
};
const PHYS_KEYS = Object.keys(PHYS);
const PHYS_LITE = two => `Image 1 is the profile reference of an adult person.${two ? ' Image 2 is the face from image 1, enlarged: use it for every facial field.' : ''} Describe what is there, without flattering. Use 0 when a feature is not visible.
face (fullness): 1 very lean/angular · 2 lean · 3 average · 4 full/soft · 5 very full/round
lips: 1 thin · 2 slightly thin · 3 medium · 4 full · 5 very full
nose (size): 1 very small · 2 small · 3 medium · 4 large · 5 very large
skin (tone): 1 very fair · 2 fair · 3 light olive/light tan · 4 olive/tan · 5 brown · 6 dark brown
seen: how the photo is framed: none (face only) · bust (head and shoulders) · hips (down to the hips) · full (down to the knees or lower)
age: the apparent age, in years, one honest number
outfit: the clothes worn, garment by garment: type, color, fabric and pattern, neckline, sleeve length, skirt or trouser length, max 45 words, "" if not visible
Also, in short plain English (max 8 words each, "" if unclear): faceShape, eyes (colour and shape), brows, marks (freckles, moles, dimples, lines, scars).
JSON: {"face":0,"lips":0,"nose":0,"skin":0,"seen":"none|bust|hips|full","age":0,"outfit":"","faceShape":"","eyes":"","brows":"","marks":""}`;
const physJobs = new Map(), physMiss = new Map();
function physRefKey(c){ return bustRefKey(c) + '|' + (c.photo || '') + '|v4'; }   // 17.43: v4 = fața măsurată pe decupaj mare, silueta fără bust, hainele piesă cu piesă; 17.27.1: v3 = și ținuta din profil; v2 = poza de profil e sursa, cu vârsta aparentă și cât corp se vede
/* 17.58: când Claude nu vrea să măsoare corpul, i se cer o singură dată doar fața, vârsta și hainele, iar refuzul se ține minte: întrebarea nu
   mai pleacă la fiecare poză (39 de refuzuri plătite într-o seară). Se întreabă din nou după o săptămână sau când se schimbă poza. */
const PHYS_NO = 7 * 864e5, physNo = c => c && c.physNo && c.physNo.k === physRefKey(c) && Date.now() - c.physNo.at < PHYS_NO ? c.physNo : null;
const physRefOk = c => !!(c && c.physRef && c.physRef.k === physRefKey(c) && c.physRef.v);
// ce schimbă cererea explicit (atunci referința nu se impune pe acea trăsătură)
function physChangeAsked(shot){
  const t = String(shot || ''), out = new Set(), ch = '(?:mai mare|mai mic|larger|bigger|smaller|increase|reduce|mai proeminent|more prominent|mai slab|mai plin|slimmer|thinner|heavier|fuller|mai pline|mai subțir)';
  const near = w => new RegExp(`(?:${w})[^.!?]{0,45}${ch}|${ch}[^.!?]{0,45}(?:${w})`, 'i').test(t);
  if(near('bust|breasts?|chest|s[âa]nii?|ț[âa]țele')) out.add('bust');
  if(near('body|build|figure|corp|siluet|talie|waist') || /\b(?:weight loss|lost weight|gained weight|slăbit|îngrășat|ingrasat|slabit)\b/i.test(t)) out.add('build');
  if(near('hips|șolduri|solduri')) out.add('hips');
  if(near('lips|buze')) out.add('lips');
  if(/\b(?:tan(?:ned)?|sunburn(?:ed|t)?|bronz|bronzat|arsă de soare)/i.test(t)) out.add('skin');
  return out;
}
async function physRefOf(c, signal){
  if(!c || looksYoung(c) || !c.photo) return null;
  const no = physNo(c); if(physRefOk(c) && (!c.physRef.lite || no)) return c.physRef; if(no && no.all) return null;
  const key = physRefKey(c); if(!aiReady() || Date.now() - (physMiss.get(c.id + key) || 0) < 60e3) return null;   // 17.43: citirea căzută acum un minut nu se mai cere încă o dată la aceeași poză
  if(physJobs.has(c.id + key)) return physJobs.get(c.id + key);
  const job = (async () => {
    const fb = await DB.get(c.photo).catch(e => (jErr(e,'physRefOf'),null)); if(!fb) return null;
    const bk = bustRefKey(c), bb = bk && bk !== c.photo ? await DB.get(bk).catch(e => (jErr(e,'physRefOf'),null)) : null;
    const fc = await cropFace(fb, await profFaceBox(c, fb).catch(e => (jErr(e,'physRefOf'),null))).catch(e => (jErr(e,'physRefOf'),null));   // 17.43: într-un profil cu corpul întreg, fața are ~100 px și ieșea „rotundă, plină”
    const images = [await blobToB64(await toJpeg(fb, 1024, .86))]; if(fc) images.push(await blobToB64(await toJpeg(fc, 768, .9))); const nB = images.length + 1; if(bb) images.push(await blobToB64(await toJpeg(bb, 1024, .86)));
    const ask = lite => evalJSON(lite ? 'You describe faces and clothes in reference photos for an image generator. Answer with JSON only.' : 'You measure physique and facial features in reference photos for an image generator. Answer with JSON only.', [{role:'user', images:lite ? images.slice(0, fc ? 2 : 1) : images, text:lite ? PHYS_LITE(!!fc) :
`${bb ? `Image 1 is the PROFILE photo of an adult person and the source of truth. Image ${nB} is a second, generated picture of the same person. Fill the main fields ONLY from image 1; use 0 for what image 1 does not show. Then rate image ${nB} separately in "second".` : 'Image 1 is the profile reference of an adult person.'}${fc ? ' Image 2 is the face from image 1, enlarged: use it for every facial field.' : ''} Measure the main person on these fixed scales, judged against her/his own frame. Describe what is there; do not soften, flatter or average toward a typical model. Use 0 when the feature is not visible.
build: 1 very slim · 2 slim · 3 average · 4 full-figured · 5 heavy/plus-size. Judge it ONLY from the neck, shoulders, upper arms, wrists, ribcage under the bust and waist, next to the head size. A large bust alone never makes the build fuller: slim shoulders, arms and waist with a very large bust are still slim or average.
hips: 1 narrow · 2 slightly narrow · 3 average · 4 wide · 5 very wide
bust: 1 small · 2 medium · 3 large · 4 very large · 5 extremely large (far larger than average, dominates the torso silhouette), including under clothing
face (fullness): 1 very lean/angular · 2 lean · 3 average · 4 full/soft · 5 very full/round. Look at the cheeks and the jaw themselves; big hair or big glasses do not make a face round.
lips: 1 thin · 2 slightly thin · 3 medium · 4 full · 5 very full
nose (size): 1 very small · 2 small · 3 medium · 4 large · 5 very large
skin (tone): 1 very fair · 2 fair · 3 light olive/light tan · 4 olive/tan · 5 brown · 6 dark brown
seen: how much of the body image 1 shows, including under clothes: none (face only) · bust (chest visible) · hips (visible down to the hips) · full (down to the knees or lower)
age: the apparent age in image 1, in years, one honest number
outfit: the clothes worn in image 1, garment by garment, precise enough to dress her identically: type, color, fabric and pattern, neckline, exact sleeve length (short, elbow, three-quarter, long), skirt or trouser length, max 45 words, "" if not visible
Also, in short plain English (max 8 words each, "" if unclear): faceShape (oval, round, square, heart, long, diamond…), eyes (colour and shape), brows, marks (freckles, moles, dimples, lines, scars; "" if none).
JSON: {"build":0,"hips":0,"bust":0,"face":0,"lips":0,"nose":0,"skin":0,"seen":"none|bust|hips|full","age":0,"outfit":"","faceShape":"","eyes":"","brows":"","marks":""${bb ? ',"second":{"build":0,"hips":0,"bust":0}' : ''}}`}], {max:1500, signal, cid:c.id, aux:true, tag:'profil'});
    let part = !!no; const j = await (no ? ask(true) : ask(false).catch(async e => { if(!e.refusal) throw e; part = true; c.physNo = {k:key, at:Date.now()}; saveChars(); return ask(true); }))
      .catch(e => { if(part && e.refusal){ c.physNo = {k:key, at:Date.now(), all:1}; saveChars(); } throw e; }); if(!part) delete c.physNo;
    evalFails.delete(c.id);
    const v = {}, sec = {}, lvl = (o, k) => { const n = Math.round(+(o || {})[k] || 0); return n >= 1 && n <= (PHYS[k].max || 5) ? n : 0; };
    for(const k of PHYS_KEYS){ const n = lvl(j, k), s = bb && PHYS[k].body ? lvl(j.second, k) : 0; if(s) sec[k] = s; if(n || s) v[k] = n || s; }
    // 17.27: reperul generat e „departe” când o măsură diferă cu 2 trepte sau mai multe măsuri diferă împreună
    const gap = ['build', 'hips', 'bust'].map(k => lvl(j, k) && sec[k] ? Math.abs(lvl(j, k) - sec[k]) : 0), far = gap.some(x => x >= 2) || gap.reduce((a, x) => a + x, 0) >= 2;
    const seen = ['none', 'bust', 'hips', 'full'].includes(String(j.seen || '').toLowerCase().trim()) ? String(j.seen).toLowerCase().trim() : '', age = Math.round(+j.age || 0);
    const tx = x => String(x || '').replace(/[^\p{L}\p{N} ,'\-/]/gu, '').trim().slice(0, 60);
    c.physRef = {k:key, v, ...(part ? {lite:1} : {}), faceShape:tx(j.faceShape), eyes:tx(j.eyes), brows:tx(j.brows), marks:tx(j.marks), outfit:String(j.outfit || '').replace(/[^\p{L}\p{N} ,'\-/]/gu, '').trim().slice(0, 320), seen, far, age:age >= 18 && age <= 110 ? age : 0, sec, at:Date.now()};
    if(v.build >= 4 && lvl(j, 'build')){ const f = await frameRef(c).catch(e => (jErr(e,'physRefOf'),null)); if(f && f.up && f.up < 3.7){ c.physRef.buildWas = v.build; v.build = 3; } }   // 17.43: măsurat în telefon, corpul nu e lat față de cap: bustul mare trecea drept siluetă plină
    if(seen) c.bodySeen = {k:c.photo, v:seen};   // 17.29: ține de poza de profil, nu se pierde când apare poza întreagă
    if(v.bust && (!bustRefOk(c) || lvl(j, 'bust') && seen && seen !== 'none')) c.bustRef = {k:bk, lvl:v.bust, note:'', at:Date.now()};
    saveChars(); return c.physRef;
  })().catch(e => { jErr(e,'physRefOf'); if(e.name !== 'AbortError'){ evalFails.set(c.id, e.why || String(e.message || e).slice(0, 200)); physMiss.set(c.id + key, Date.now()); } return null; }).finally(() => physJobs.delete(c.id + key));
  physJobs.set(c.id + key, job); return job;
}
// o.bust: include bustul (doar când se vede corpul și nu se cere o schimbare a lui)
function physLine(c, fr, o = {}){
  const P = physRefOk(c) ? c.physRef : null, skip = physChangeAsked(o.shot), v = P ? P.v : {};
  const pick = k => !skip.has(k) && v[k] ? PHYS[k].w[v[k]] : '';
  const faceBits = P ? [P.faceShape ? P.faceShape + ' face shape' : '', pick('face'), P.eyes ? P.eyes + ' eyes' : '', P.brows ? P.brows + ' eyebrows' : '', pick('nose'), pick('lips'), pick('skin'), P.marks ? P.marks : ''].filter(Boolean) : [];
  let out = faceBits.length ? `FACE of this character (measured on the face reference; reproduce exactly, do not beautify, slim or average it): ${faceBits.join('; ')}. ` : '';
  if(!(fr && fr.faceOnly)){
    const body = [pick('build'), pick('hips')].filter(Boolean);
    if(body.length) out += `BODY of this character (measured on the body reference; keep exactly, do not slim, shrink or average toward a typical model): ${body.join('; ')}. `;
    if(o.bust && !skip.has('bust')) out += bustLine(c, fr);
  }
  return out;
}
// ce compară verificarea de după generare (nivelurile de referință)
function physCheck(c, fr, shot, usual){
  const v = {}, skip = physChangeAsked(shot), P = physRefOk(c) ? c.physRef.v : {}, K = exposureMode(shot) === 'clothed' ? bodyKnown(c) : null;   // 17.59
  for(const k of PHYS_KEYS){
    if(skip.has(k) || (PHYS[k].body && fr && fr.faceOnly)) continue;
    const lvl = K && PHYS[k].body ? (k === 'bust' && personWords(c).noun === 'man' ? 0 : K[k]) : k === 'bust' ? (bustRefOk(c) ? c.bustRef.lvl : P.bust) : P[k];
    if(lvl >= 1) v[k] = lvl;
  }
  const props = {}, gl = eyewearOf(c, null, shot); if(gl) props.glasses = gl; if(usual) props.outfit = true;
  const scene = photoCleanWords(shot); Object.assign(props, drinkProps(scene));   // 17.27
  const ag = ageTarget(c); if(ag) props.age = ag;
  props.mode = photoCameraMode(scene);
  return Object.keys(v).length || Object.keys(props).length ? {v, props} : null;
}
const PROP_FIX = {
  'ochelari în plus':'The face must be completely bare: ' + BARE_EYES + '.',
  'fără ochelarii din profil':'The person must wear exactly the same glasses as in the face reference (image 1).',
  'cană sau pahar în plus':'Each free hand is empty, open and relaxed; the hands hold only what the scene names.'};
const physScore = (m, v) => Object.keys(v).reduce((s, k) => s + (m && m[k] >= 1 ? Math.abs(m[k] - v[k]) : 0), 0);
const physDrift = (m, v) => Object.keys(v).filter(k => m && m[k] >= 1 && Math.abs(m[k] - v[k]) >= 2);
function physFix(m, v){
  return physDrift(m, v).map(k => k === 'bust'
    ? `Make the bust ${BUST_SCALE[v.bust]}: ${BUST_WORDS[v.bust]}, exactly as on the body reference (image 2); the previous attempt made it ${m.bust > v.bust ? '' : 'only '}${BUST_SCALE[m.bust]}.`
    : `${PHYS[k].ro === 'ten' ? 'Skin tone' : k[0].toUpperCase() + k.slice(1)} must be exactly as on the ${PHYS[k].body ? 'body' : 'face'} reference: ${PHYS[k].w[v[k]]}; the previous attempt showed ${PHYS[k].w[m[k]]}.`).join(' ');
}
function physDiagLine(d){
  const a = (d && d.anatomy || []).filter(x => x && x.ref); if(!a.length) return '';
  return 'Fizic (referință → poză): ' + a.map(x => Object.keys(x.ref).map(k => `${PHYS[k] ? PHYS[k].ro : k} ${x.ref[k]}→${x.m && x.m[k] >= 1 ? x.m[k] : '?'}`).join(', ') + (x.age ? ' · vârstă ' + x.ageRef + '→' + x.age : '') + (x.hands != null ? ' · mâini ' + x.hands : '') + (x.wide ? ' · lățime față de cap ' + Math.round(x.wide * 100) + '% din profil' : '') + (x.hair != null ? ' · păr ' + (Math.abs(x.hair) < HAIR_GAP ? 'ca în profil' : x.hair > 0 ? 'mai deschis' : 'mai închis') + ' (' + x.hair + ')' : '') + (x.cmp ? ' · corp lângă reper: ' + (Object.keys(x.cmp).map(k => PHYS[k].ro + ' ' + (x.cmp[k] < 0 ? '−' : '+') + Math.abs(x.cmp[k])).join(', ') || 'la fel') + (x.pct ? ` (bust ${x.pct[0]}% față de ${x.pct[1]}% în profil)` : '') : '') + ((x.soft || []).length ? ' · ' + x.soft.join(', ') : '') + ((x.px || []).length ? ' · ' + x.px.join(', ') : '') + (x.retry ? ' (refăcută)' : '')).join(' · ');
}
const AUDIT_SCALE = {
  bust:'bust — rate the visible bust size, including under clothing: 1 small, 2 medium, 3 large, 4 very large, 5 extremely large',
  build:'build: 1 very slim, 2 slim, 3 average, 4 full-figured, 5 heavy/plus-size',
  hips:'hips: 1 narrow, 2 slightly narrow, 3 average, 4 wide, 5 very wide',
  face:'face (fullness): 1 very lean/angular, 2 lean, 3 average, 4 full/soft, 5 very full/round',
  lips:'lips: 1 thin, 2 slightly thin, 3 medium, 4 full, 5 very full',
  nose:'nose (size): 1 very small, 2 small, 3 medium, 4 large, 5 very large',
  skin:'skin (tone): 1 very fair, 2 fair, 3 light olive/light tan, 4 olive/tan, 5 brown, 6 dark brown'
};
/* 17.27: evaluatorul nu mai dă doar un verdict. Enumeră fiecare mână văzută, numără brațele, cănile din jurul persoanei și citește vârsta;
   aplicația numără singură. Un „ok” spus din grabă nu mai trece o a treia mână. */
const CLOTH_BAD = 'haină cu defect', CLOTH_OTHER = 'haine diferite de profil';
async function anatomyAudit(blob, shot, people, signal, cid, bust, ref, group, look, plain){   // plain = 17.59: doar silueta în ansamblu, fără întrebările despre bust
  const pr = bust && bust.props || {};   // 17.18: ochelari și obiecte neinvitate
  const keys = !bust ? [] : bust.v ? Object.keys(bust.v) : ['bust'];   // 17.17: bust = {v:{cheie:nivel}} (sau vechiul {lvl})
  const cupAsk = pr.drink || pr.drinkMax || pr.drinkHand;
  const imgs = [await blobToB64(await toJpeg(blob, 1024, .86))]; if(ref) imgs.push(await blobToB64(await toJpeg(ref, 1024, .88))); else if(group) imgs.push(await blobToB64(await toJpeg(group.img, 1536, .88)));   // 17.31
  if(look) imgs.push(await blobToB64(await toJpeg(look.img, 640, .88)));   // 17.57
  const faceAsk = (+people || 1) === 1 && !/\b(?:from behind|from the back|back view|profile|looking away|silhouette)\b/i.test(String(shot || ''));
  const j = await evalJSON('You audit generated photos for anatomy defects only. Be precise; answer with JSON only.', [{role:'user', images:imgs, text:
`${ref ? 'Image 1 is the generated photo to audit. Image 2 only shows the same person\'s real body (head hidden on purpose) for comparison.\n' : ''}Requested scene: "${requestScene(shot).slice(0, 600)}". Expected number of people in the photo: ${people || 1}.
Look at the main person first. List EVERY hand you can see that belongs to her/him in "hands" (one short item per hand: which side, what it does, partly hidden hands included), then count her/his arms in "arms", including an arm that reaches toward the camera. In a mirror photo count only the reflection.
Audit ONLY anatomy and physical coherence, not identity, style or beauty. For every person, trace each visible arm to a shoulder and each hand to an arm; count arms and hands per person. Mark "bad" only for a DEFINITE defect clearly visible at this size:
- a person with more than two arms or more than two hands, or a hand/arm attached to nobody (floating, coming out of the body, from behind an object with no owner);
- clearly extra, missing or fused fingers on a hand that is fully visible;
- two people merged, sharing a limb, or limbs passing through bodies; the same person or face duplicated; a person in the photo who was not requested;
- an object held in a hand that is melted, doubled or impossibly gripped; a limb or joint bent in an impossible way.
Cropping, occlusion, hands out of frame, motion blur and small background people are NOT defects. If unsure, answer "ok".
${pr.glasses ? 'Also report "glasses": "yes" if the main person wears any glasses or sunglasses on the face, "no" if the face is clearly bare of them, "unsure" otherwise. This does not change the anatomy verdict.\n' : ''}${cupAsk ? 'Also report "cups": how many cups, mugs, drinking glasses, bottles or cans are in the main person\'s hands or on the surface right in front of or beside her/him (0 if none; ignore far background shelves).' + (pr.drink || pr.drinkHand ? ' And "drink": "yes" only if one of them is in a hand, otherwise "no".' : '') + ' This does not change the anatomy verdict.\n' : ''}${pr.age ? 'Also report "age": the apparent age of the main person in years, one honest number, judged from the face; 0 if the face is not clear. This does not change the anatomy verdict.\n' : ''}${keys.length ? 'Also rate the main person on these fixed scales, judged against her/his own frame; describe what is there, do not flatter; 0 if not visible or unsure. This does not change the anatomy verdict.\n' + keys.map(k => AUDIT_SCALE[k]).join('\n') + '\n' : ''}${ref && plain ? 'Then compare the whole silhouette of the main person in image 1 with image 2, relative to the head size, allowing for pose, distance and other clothes. "cmp": "build": "same", "slimmer" or "heavier" for the figure as a whole; "hips": "same", "narrower" or "wider"; "much ..." for a big difference; "hidden" when it cannot be seen. This does not change the anatomy verdict.\n' : ref ? 'Then put the two bodies side by side and compare image 1 with image 2, relative to the head size (the head in image 2 is blurred, but its size is visible), judging the shape under the clothes and allowing for pose and distance. "cmp": for bust, build and hips say "same", "smaller"/"slimmer"/"narrower" or "larger"/"heavier"/"wider" for a difference you can clearly see, "much ..." for a big one, "hidden" when a garment, object or crop hides it. Be strict in both directions: generated photos tend to shrink the bust and, at the same time, to widen the shoulders, upper arms and waist, as if the person had gained weight; when the whole figure is broader next to the head, "build" is "heavier". Say "same" for the bust only when it is just as wide and projects just as far as in image 2. "bustPct": the widest width of the bust as a percentage of the shoulder width, estimated in image 1 and then in image 2, two honest numbers, 0 where a garment, arm or object hides it. This does not change the anatomy verdict.\n' : ''}${group && !ref ? groupAsk(group) : ''}${look ? lookAsk(look, imgs.length) : ''}${(+people || 1) >= 1 ? 'Also look at the clothes of ' + ((+people || 1) === 1 ? 'the main person' : 'each person') + ' and report "clothes": a DEFINITE garment defect in Romanian, max 6 words, or "": a cuff, hem or ribbed band in the middle of a sleeve; a short sleeve continuing as a long one; two different sleeves on the same garment; one garment turning into another; a closure that leads nowhere. This does not change the anatomy verdict.\n' : ''}${pr.wear ? wearAsk(pr.wear) : ''}${pr.garm ? GARM_ASK : ''}${pr.facts ? factAsk(pr.facts) : ''}${pr.outfit && ref ? 'Also report "outfit": "same" if she wears the same garments as in image 2 (type, sleeve length, colors, patterns), "different" if a garment is clearly another one, "unsure" otherwise. This does not change the anatomy verdict.\n' : ''}${faceAsk ? 'Also report "face": "covered" if a phone, hand or object covers part of the face, "tinted" if the face has an unnatural color cast that the rest of the skin does not have, otherwise "clear".\n' : ''}JSON: {"hands":["left: …"],"arms":0,"verdict":"ok|bad","people":0,"issue":"","fix":""${keys.map(k => ',"' + k + '":0').join('')}${pr.glasses ? ',"glasses":"yes|no|unsure"' : ''}${cupAsk ? ',"cups":0' : ''}${pr.drink ? ',"drink":"yes|no"' : ''}${pr.age ? ',"age":0' : ''}${ref ? plain ? ',"cmp":{"build":"","hips":""}' : ',"cmp":{"bust":"","build":"","hips":""},"bustPct":[0,0]' : ''}${group && !ref ? ',"bodies":[{"name":"","bust":"","build":"","hips":""}]' : ''}${(+people || 1) >= 1 ? ',"clothes":""' : ''}${pr.facts ? ',"facts":["yes|no|hidden"]' : ''}${pr.garm ? ',"garments":""' : ''}${pr.wear ? ',"worn":"same|different|unsure","wornIs":""' : ''}${pr.outfit && ref ? ',"outfit":"same|different|unsure"' : ''}${look ? ',"look":{"hair":"","eyes":"","skin":""}' : ''}${faceAsk ? ',"face":"clear|covered|tinted"' : ''}}
"issue": the defect in Romanian, max 8 words ("" if ok). "fix": one short English instruction for regenerating, saying exactly where each of the affected person's two arms and hands should be (e.g. "her left hand rests on the table, her right arm holds the phone out of frame") ("" if ok).`}], {max:1500, signal, cid, aux:true, tag:'pozeai'}, x => x && /^(?:ok|bad)$/.test(String(x.verdict || '').trim().toLowerCase()));
  const hands = Array.isArray(j?.hands) ? j.hands.filter(x => String(x || '').trim().length > 1 && !/^(?:none|no hands?)\b/i.test(String(x).trim())) : [], arms = Math.round(+j?.arms || 0);
  const extra = (+people || 1) === 1 && (hands.length > 2 || arms > 2);
  const verdict = extra || j && j.verdict === 'bad' ? 'bad' : j && j.verdict === 'ok' ? 'ok' : 'unknown';
  const m = {}; for(const k of keys) m[k] = Math.round(+j?.[k] || 0);
  const px = [];   // obiectele care nu corespund
  const yn = x => String(x || '').trim().toLowerCase(), cups = Math.round(+j?.cups || 0), age = Math.round(+j?.age || 0);
  if(pr.glasses === 'nu' && yn(j?.glasses) === 'yes') px.push('ochelari în plus');
  if(pr.glasses === 'da' && yn(j?.glasses) === 'no') px.push('fără ochelarii din profil');
  if(pr.drink && (yn(j?.drink) === 'yes' || cups > 0)) px.push('cană sau pahar în plus');
  if(pr.drinkHand && yn(j?.drink) === 'yes') px.push('cană sau pahar în plus');   // 17.77
  if(pr.drinkMax && cups > pr.drinkMax) px.push(CUP_MANY);
  if(pr.age && age > 0 && Math.abs(age - pr.age.at) > pr.age.tol) px.push(age < pr.age.at ? AGE_LOW : AGE_HIGH);
  const issue = faraLiniute(String(j?.issue || '').trim()).slice(0, 80);
  const cmp = {}, seenB = []; if(ref && j?.cmp) for(const k of CMP_KEYS){ const w = yn(j.cmp[k]); if(w) seenB.push(k); const n = CMP_LEVEL(w); if(n) cmp[k] = n; }
  // 17.27.3: bustul ieșea constant puțin mai mic și trecea ca „same”; două numere puse alături prind și diferența mică
  const pct = ref && Array.isArray(j?.bustPct) ? j.bustPct.map(x => +x || 0) : [];
  if(!cmp.bust && !/hidden|unclear/.test(yn(j?.cmp?.bust)) && pct[0] > 30 && pct[1] > 30){ const q = pct[0] / pct[1]; if(q < .92) cmp.bust = -1; else if(q > 1.12) cmp.bust = 1; if(cmp.bust && !seenB.includes('bust')) seenB.push('bust'); }
  const soft = faceAsk && /covered|tinted/.test(yn(j?.face)) ? [yn(j.face) === 'covered' ? 'față acoperită' : 'culoare ciudată pe față'] : [];
  const rag = faraLiniute(String(j?.clothes || '').trim()).slice(0, 60); if(rag.length > 3 && !/^(?:none|no|ok|nu|niciun|fara|fără)\b/i.test(rag)) soft.push(CLOTH_BAD + ': ' + rag);   // 17.43
  if(pr.outfit && ref && yn(j?.outfit) === 'different') soft.push(CLOTH_OTHER);
  if(look) soft.push(...lookSoft(j, shot));   // 17.57
  if(pr.wear){ const w = wearSoft(j); if(w) soft.push(w); }   // 17.60
  const facts = pr.facts ? factRead(pr.facts, j) : null; if(facts) soft.push(...factSoft(facts));   // 17.61
  return {m, px, cmp, seenB, pct, soft, ...(facts ? {facts} : {}), ...(pr.garm && garmRead(j) ? {garm:garmRead(j)} : {}), group:groupRead(group, j), hands:hands.length, arms, cups, ...(age ? {age} : {}), extra, bust:m.bust || 0, verdict, people:Number.isFinite(+j?.people) ? +j.people : null, issue:verdict === 'bad' ? issue || (extra ? HAND_EXTRA : 'anatomie greșită') : issue, fix:String(j?.fix || '').trim().slice(0, 300)};
}
/* make(fix) generează poza (fix = corecția pentru reîncercare); returnează {blob,...} sau un blob.
   17.27: o singură socoteală pentru tot: cel mult o.max refaceri (2 în chat, 1 la cele făcute singure), fiecare cu corecția a ceea ce s-a
   văzut greșit. La final: anatomie greșită, vârstă greșită, căni sau ochelari nepotriviți → poza NU se publică singură (o vezi și hotărăști tu);
   doar corpul puțin diferit → se publică varianta cea mai apropiată de profil, cu semn. */
const audNo = c => !!(c && c.audNo && c.audNo.k === (c.photo || '') && Date.now() - c.audNo.at < PHYS_NO);
async function anatomyGuard(make, o = {}){
  let r = await make('');
  if(S.anatomyGuard === 'off' || S.imgCheck === 'off' || !aiReady()) return r;
  const wear = o.char && o.opt && exposureMode(o.shot) === 'clothed' ? wearOf(o.char, o.opt) : '', ph0 = o.phys || (o.bust ? {v:{bust:o.bust.lvl}} : null), facts = o.char && o.opt && exposureMode(o.shot) === 'clothed' && Array.isArray(o.opt.facts) && o.opt.facts.length ? o.opt.facts : null, garm = !!(o.char && o.opt && !(+o.people > 1) && exposureMode(o.shot) === 'clothed'), ph = wear || facts || garm ? {...(ph0 || {v:{}}), props:{...((ph0 && ph0.props) || {}), ...(garm ? {garm:true} : {}), ...(wear ? {wear} : {}), ...(facts ? {facts} : {})}} : ph0;   // 17.17: toate trăsăturile măsurate (bustul inclus); 17.60: și hainele spuse
  if(ph && ph.props && ph.props.drink && facts && MEAL_SAID.test(JSON.stringify(facts))){ ph.props = {...ph.props, drinkHand:true}; delete ph.props.drink; }   // 17.77: masa e în conversație, chiar dacă scena în engleză n-o numește
  const log = [], max = o.max ?? 2, isRes = x => x && typeof x === 'object' && !(x instanceof Blob); let best = null, last = null, bodyTry = 0, clothTry = 0, hairTry = 0;
  const ref = o.char ? await guardBodyRef(o.char, o.shot, o.opt) : null, skipB = physChangeAsked(o.shot);
  const group = !o.char && o.group ? await groupRefs(o.group, o.shot) : null, look = o.char ? await guardLook(o.char, o.shot) : null, tried = [];   // 17.31
  const done = x => { if(isRes(x)) x.anatomyLog = log; if(o.char) fidKeep(o.char, x, tried); return x; };
  const hold = (blob, why) => Object.assign(new Error(`Poza a rămas nepublicată: ${why} (și după ${log.length} încercări). Verifică manual fotografia sau cere-o din nou.`), {photoKind:'local', reviewBlob:blob, anatomyLog:log, photoDiagnostic:{version:APP_VER, status:'nepublicată', anatomy:log}});
  const lim = o.char ? idMax(o.char) : null, far = d => lim != null && d != null && d > lim; let faceTry = 0;
  for(let t = 0;; t++){
    if(isRes(r)) tried.push(r);
    const blob = r && r.blob ? r.blob : r, tA = performance.now(); let a = null; const fdP = o.char ? guardFace(o.char, r, o.shot) : Promise.resolve(null);
    let why = '';
    const calm = () => anatomyAudit(blob, o.shot, o.people, o.signal, o.cid, {v:{}, props:ph?.props || {}}, ref, group, look, true), plain = !!(ref && audNo(o.char));
    try{ a = plain ? await calm() : await anatomyAudit(blob, o.shot, o.people, o.signal, o.cid, ph, ref, group, look); if(plain) a.noBust = 'ținut minte'; }
    catch(e){   // evaluatorul indisponibil nu blochează poza, dar motivul rămâne scris
      if(e.name === 'AbortError') throw e; jErr(e,'anatomyGuard'); why = e.why || String(e.message || e).slice(0, 200);
      if(e.refusal && ref && !plain){   // 17.59: întâi fără întrebările despre bust, doar silueta în ansamblu; ținut minte 7 zile, să nu plătim refuzul la fiecare poză
        o.char.audNo = {k:o.char.photo || '', at:Date.now()}; saveChars();
        try{ a = await calm(); a.noBust = why; }catch(e2){ if(e2.name === 'AbortError') throw e2; jErr(e2,'anatomyGuard'); }
      }
      if(e.refusal && ph && !a){   // a refuzat: se întreabă doar despre mâini, vârstă și obiecte, fără corp
        try{ a = await anatomyAudit(blob, o.shot, o.people, o.signal, o.cid, {v:{}, props:ph.props || {}}); a.noBody = why; }catch(e2){ if(e2.name === 'AbortError') throw e2; jErr(e2,'anatomyGuard'); }
      }
    }
    if(o.tm && o.tm.s) o.tm.s.anatomie = (o.tm.s.anatomie || 0) + performance.now() - tA;
    let fd = await fdP;
    const fm = o.char && ref && !skipB.has('build') ? await frameMeet(o.char, blob) : null, wide = fm ? fm.q : null, off = frameJudge(o.char, fm, {shot:o.shot, wear, seen:!!a && !a.noBody && (a.seenB || []).includes('build')}), tooWide = off > 0;   // 17.42, 17.75: lățimea corpului față de cap, măsurată în telefon
    if(!a && off) a = {m:{}, px:[], cmp:{}, seenB:[], pct:null, soft:[], group:{diff:[], seen:0}, verdict:'ok', issue:'', fix:'', noBody:why};   // 17.75: evaluatorul a refuzat, dar telefonul vede corpul greșit
    if(a && off < 0 && !(a.cmp?.build > 0)){ a.cmp = {...a.cmp, build:Math.min(a.cmp?.build || 0, off)}; a.seenB = [...new Set([...(a.seenB || []), 'build'])]; }
    if(a && tooWide){ a.cmp = {...a.cmp, build:Math.max(a.cmp?.build || 0, off)}; if(a.cmp.bust < 0) delete a.cmp.bust; a.seenB = [...new Set([...(a.seenB || []), 'build'])]; }
    const hg = o.char && !(+o.people > 1) ? await hairGap(o.char, blob, o.shot) : null;   // 17.63
    if(a && hg != null && Math.abs(hg) >= HAIR_GAP && !(a.soft || []).includes(LOOK_SOFT.hair)) a.soft = [...(a.soft || []), LOOK_SOFT.hair];
    if(!a){ if(best && !(wide != null && best.off)) break; log.push({verdict:'neverificată', issue:'', why, ...(fd != null ? {fd} : {})}); if(far(fd)){ const y = await guardFaceFix(o.char, r, fd, o.shot, o.signal); r = y.r; fd = y.fd; } if(isRes(r)){ if(fd != null) r.fd = fd; r.faceFar = far(fd) ? idPct(fd) : null; } return done(r); }
    const px = a.px || [], cmp = Object.fromEntries(Object.entries(a.cmp || {}).filter(([k]) => !skipB.has(k))), soft = a.soft || [], bad = a.verdict === 'bad';
    // unde s-a putut compara cu reperul, hotărăște comparația; nota pe scară rămâne pentru rest
    const drift = [...new Set([...(ph ? physDrift(a.m, ph.v || {}).filter(k => !(a.seenB || []).includes(k)) : []), ...Object.keys(cmp)])], gd = a.group.diff;
    if(isRes(r) && a.facts) r.facts = a.facts; if(isRes(r)) r.garm = a.garm || '';
    if(isRes(r)){ r.bodyCmp = ref && (a.seenB || []).length ? Math.max(0, ...Object.values(cmp).map(Math.abs)) : null; if(group) r.groupCmp = a.group.seen; }
    log.push({verdict:a.verdict, issue:a.issue, hands:a.hands, arms:a.arms, ...(fd != null ? {fd} : {}), ...(wide != null ? {wide} : {}), ...(hg != null ? {hair:hg} : {}), ...(a.age && ph?.props?.age ? {age:a.age, ageRef:ph.props.age.at} : {}), ...(ph ? {m:a.m, ref:ph.v || {}, px} : {}), ...(ref ? {cmp, ...(a.pct?.[0] && a.pct?.[1] ? {pct:a.pct} : {})} : {}), ...(soft.length ? {soft} : {}), ...(group ? {group:gd.map(d => d.name + ': ' + PHYS[d.k].ro)} : {}), ...(a.noBody ? {noBody:a.noBody} : {}), ...(a.noBust ? {noBust:a.noBust} : {}), ...(t ? {retry:last} : {})});
    const clean = !bad && !px.length && !drift.length && !soft.length && !gd.length;
    if(clean && far(fd)){ const y = await guardFaceFix(o.char, r, fd, o.shot, o.signal); r = y.r; fd = y.fd; }   // totul e bun, doar fața s-a îndepărtat: se retușează doar ea
    if(isRes(r) && fd != null) r.fd = fd;
    if(clean && !far(fd)) return done(r);
    const score = (off ? 20 * Math.max(0, Math.abs(wide - 1) - .15) : 0) + (ph ? physScore(a.m, ph.v || {}) : 0) + Object.values(cmp).reduce((s, n) => s + 3 * Math.abs(n), 0) + 3 * gd.reduce((s, d) => s + Math.abs(d.n), 0) + 4 * soft.length + (far(fd) ? 2 + 40 * (fd - lim) : 0) + 20 * px.length + (bad ? 1000 : 0);
    if(!best || score < best.score) best = {r, fd, off, faced:clean, blob:r && r.blob ? r.blob : r, score, px, drift, soft, gd, bad, issue:a.issue};
    if(clean && faceTry++) break;   // fața: retuș, o singură poză nouă, apoi cea mai apropiată
    if(t >= max || (!clean && !bad && !px.length && bodyTry >= (Object.keys(cmp).length || soft.length ? 2 : 1))) break;   // fără reper alături, scara e aproximativă: o singură refacere
    if(!clean && !bad && !px.length) bodyTry++;
    last = [bad ? a.issue : '', ...px, ...drift, ...gd.map(d => d.name + ': ' + d.k), ...soft, far(fd) ? 'fața' : ''].filter(Boolean).join(',');
    if(o.signal) pstage(o.signal, bad ? `🖐 Refac poza (${a.issue})` : `👗 Refac poza (${[...px, ...drift, ...new Set(gd.map(d => 'corpul lui ' + d.name)), ...soft, ...(far(fd) ? ['fața diferită de profil'] : [])].map(k => PHYS[k] ? PHYS[k].ro + ' diferit de profil' : k).join(', ')})`, 70);
    // 17.60: hainele nu sunt cele spuse → se schimbă pe poza ieșită; dacă nu iese, o poză nouă
    if(wear && !bad && !px.length && !clothTry++ && soft.some(x => x.startsWith(CLOTH_SAID))){
      let y = null; try{ y = await clothRepair(o.char, r, o.signal, wear); }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'clothRepair'); }
      if(y){ r = y; bodyTry = Math.max(0, bodyTry - 1); continue; }
    }
    // 17.63: doar nuanța părului e alta → se corectează pe poza ieșită
    if(hairFix(hg) && look && !bad && !px.length && !hairTry++ && soft.every(x => x === LOOK_SOFT.hair) && !Object.keys(cmp).length){
      let y = null; try{ y = await hairRepair(o.char, r, look.img, o.signal, hg); }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'hairRepair'); }
      if(y){ r = y; bodyTry = Math.max(0, bodyTry - 1); continue; }
    }
    // 17.27.1: doar corpul e greșit → se îndreaptă pe poza deja bună; dacă nu iese, abia apoi o poză nouă
    if(ref && !bad && !px.length && !soft.length && Object.keys(cmp).length && bodyTry === 1){
      let y = null; try{ y = await bodyRepair(o.char, r, ref, o.shot, o.signal, cmp, wide); }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'bodyRepair'); }
      if(y){ r = y; continue; }
    }
    // o mână în plus: dacă scena nu are nevoie de mâini, cadrul nou le lasă afară; altfel, corecția spune unde stă fiecare
    const handsFree = bad && a.extra && !(+o.people > 1) && !HANDS_SAID.test(requestScene(o.shot)) && photoCameraMode(o.shot) !== 'mirror' && framingOf(String(o.shot || '')).k !== 'full';
    const fix = [bad ? (handsFree ? HANDS_OUT : [a.fix, 'Natural human anatomy: exactly two arms and two hands per person, five fingers on each fully visible hand, nothing extra or merged.'].filter(Boolean).join(' ')) : '',
      ...px.map(k => propFix(k, ph)), ph ? physFix(Object.fromEntries(Object.entries(a.m).filter(([k]) => !(a.seenB || []).includes(k))), ph.v || {}) : '', cmpFix(cmp), frameFix(wide), groupFix(gd), soft.some(x => x.startsWith(CLOTH_BAD)) ? 'Every garment is one whole piece: each sleeve is continuous from the shoulder to its own single cuff, both sleeves have the same length.' : '', soft.some(x => x.startsWith(CLOTH_SAID)) ? `The clothes are exactly these: ${wear}.` : '', soft.includes(CLOTH_OTHER) ? 'She wears exactly the garments from image 2: the same types, sleeve length, colors and patterns.' : '', ...Object.keys(LOOK_SOFT).filter(k => soft.includes(LOOK_SOFT[k])).map(k => LOOK_FIX[k](o.char)), hairFix(hg), factFix(a.facts), soft.some(x => !x.startsWith('hain') && !x.startsWith(CTX_BAD) && !Object.values(LOOK_SOFT).includes(x)) ? 'The whole face is visible, unobstructed, in the same natural light and skin tone as the neck.' : '', far(fd) ? FACE_FIX : ''].filter(Boolean).join(' ');
    try{ r = await make(fix); }catch(e){ if(e.name === 'AbortError' || bad) throw e; jErr(e,'anatomyGuard'); break; }
  }
  if(best.bad) throw hold(best.blob, best.issue);
  if(best.px.length) throw hold(best.blob, best.px.join(', '));
  if(far(best.fd) && !best.faced){ const y = await guardFaceFix(o.char, best.r, best.fd, o.shot, o.signal); best.r = y.r; best.fd = y.fd; }
  if(isRes(best.r) && best.gd.length) best.r.groupFar = [...new Set(best.gd.map(d => `${d.name}: ${PHYS[d.k].ro} diferit de profil`))];   // 17.31
  if(isRes(best.r)){ if(best.fd != null) best.r.fd = best.fd; best.r.faceFar = far(best.fd) ? idPct(best.fd) : null; best.r.bodyFar = best.drift.map(k => PHYS[k].ro); best.r.faceSoft = best.soft; }
  return done(best.r);
}
// 17.18: pozele făcute singure (stories, statusuri) trec prin aceeași verificare ca pozele din chat; una greșită nu se publică
/* 17.45: story-urile, statusurile și poza unui singur personaj din grup mergeau pe motorul vechi: schițe de 576×768, apoi până la trei retușuri pe față
   (9 cereri pentru o poză), haine inventate la fiecare postare și niciun semn când ieșea altcineva. Acum: exact drumul pozelor din chat
   (o poză din reperele adevărate, verificată lângă ele, corectat doar ce e greșit) și hainele din profil, dacă scena nu cere altele. */
const USUAL_SAID = /\b(?:usual|everyday|own|regular) clothes\b/i;
const usualFor = (c, shot) => physRefOk(c) && !c.outfitLock && String(c.physRef.outfit || '').length > 8 && exposureMode(shot) === 'clothed' && (USUAL_SAID.test(shot) || !CLOTHES_SAID.test(shot));
const outfitAsk = 'outfit: write "in usual clothes" and nothing more about it; other clothes only when the moment truly needs them (sleep, sport, swimming, a party, a uniform at work); outdoors in the cold, "in usual clothes with a coat over them"';
const overUsual = shot => /\b(?:coat|jacket|scarf|shawl)\b/i.test(shot);   // haina de deasupra le acoperă: evaluatorul nu le mai compară
async function soloAuto(c, shot, o = {}){
  const {words = '', max = 2, signal, kind = 'story', strict = false, ...ro} = o;
  if(exposureMode(shot) !== 'clothed' || (c.stil || 'photo') !== 'photo' || !c.photo || S.imgProv !== 'runware') return guardedAuto(c, shot, {...ro, kind, words});
  shot = drinkSaid(words) ? photoCleanWords(shot) : stripDrinks(shot) || photoCleanWords(shot);
  await physRefOf(c, signal).catch(e => { if(e && e.name === 'AbortError') throw e; jErr(e,'soloAuto'); return null; });
  if(!physRefOk(c) && !framingOf(shot).faceOnly) await bustRefOf(c, signal).catch(e => (jErr(e,'soloAuto'),null));
  const usual = usualFor(c, shot); if(usual) shot = usualShot(shot);
  const opt = {asked:[], ...ro, kind:'chat', logKind:kind, requestedExposure:'clothed', sceneWardrobe:true, chatIdentity:true, publishDirect:true, usePortraitBody:chatBodyKey(c) === c.photo, usualOutfit:usual};
  let r;
  try{ r = await anatomyGuard(fix => renderPerson(c, shot, signal, fix ? {...opt, fixNote:fix} : opt), {shot, people:1, cid:c.id, signal, max, char:c, opt, phys:physCheck(c, framingOf(shot), shot, usual && !overUsual(shot))}); }
  catch(e){ if(e.name === 'AbortError' || !/reper/i.test(String(e.message)) || e.anatomyLog) throw e; jErr(e,'soloAuto'); return guardedAuto(c, shot, {...ro, kind, words}); }   // fără corp întreg în fișă: drumul de dinainte
  const wide = (r.bodyFar || []).includes(PHYS.build.ro);
  r.lookWarn = [...(r.bodyFar || []).map(k => k + ' diferit de profil'), ...(r.faceFar != null ? ['fața seamănă ' + r.faceFar + '%'] : []), ...(r.faceSoft || [])];
  // nimeni n-a cerut poza asta: dacă nu seamănă nici după corecturi, mai bine nu apare
  if(strict && (r.faceFar != null || wide)) throw Object.assign(new Error('poza n-a semănat destul cu profilul (' + r.lookWarn.join(', ') + '), așa că n-a fost publicată'), {photoKind:'local', reviewBlob:r.blob});
  return r;
}
async function guardedAuto(c, shot, o){
  const clothed = exposureMode(shot) === 'clothed', {words = '', ...ro} = o || {};
  if(clothed) shot = drinkSaid(words) ? photoCleanWords(shot) : stripDrinks(shot) || photoCleanWords(shot);   // 17.27: cana doar dacă textul postării e despre ea
  if(clothed && S.anatomyGuard !== 'off') await physRefOf(c).catch(e => (jErr(e,'guardedAuto'),null));
  return anatomyGuard(fix => renderPerson(c, shot, undefined, fix ? {...ro, fixNote:fix} : ro), {shot, people:1, cid:c.id, max:1, char:clothed ? c : null, opt:ro, phys:clothed ? physCheck(c, framingOf(shot), shot) : null});
}
function anatomyIssue(check, shot){
  if(!check) return '';
  const a=check.anatomy;
  if(check.limbIntegrity==='bad' && (!a || a.extraLimbs===true || a.arms>2 || a.hands>2)) return 'membre suplimentare sau anatomie incoerentă';
  if(!a) return 'geometrie anatomică neverificată';
  if(a.extraLimbs===true || a.arms>2 || a.hands>2) return 'membre suplimentare sau anatomie incoerentă';
  if(photoCameraMode(shot)==='direct' && (a.visiblePhones>0 || a.objectHands>1)) return 'geometrie selfie incoerentă — telefon sau mâini suplimentare';
  if(photoCameraMode(shot)==='direct' && a.cameraConflict===true) return 'geometrie selfie neconfirmată — verificare manuală';
  if(check.limbIntegrity==='bad') return 'anatomie neconfirmată — evaluare contradictorie';
  if(a.extraLimbs!==false || (photoCameraMode(shot)==='direct' && a.cameraConflict!==false)) return 'geometrie anatomică neconfirmată';
  return '';
}
function requestedDetailsIssue(check){ return 'detalii solicitate lipsă'+(check.missing?.length?' — '+check.missing.join('; '):' — evaluatorul nu a precizat detaliile'); }
function ordinaryQualityReview(check, shot, mediaRules){
  if(!check) return '';
  const a = check.anatomy;
  if(mediaRules && a){
    if(!mediaRules.allowPhone && a.visiblePhones > 0) return 'telefon vizibil în afara cererii';
    if(mediaRules.mirror && a.visiblePhones > 1) return 'mai multe telefoane în reflexie';
    if(!mediaRules.allowProp && a.objectHands > 0) return 'obiect ținut în mână în afara cererii';
  }
  const unmet = !!check.missing?.length || (Number.isFinite(check.asked) && check.asked < 8);
  if(unmet && check.anatomy?.extraLimbs===false && check.anatomy?.arms<=2 && check.anatomy?.hands<=2 && check.anatomy?.visiblePhones===0 && check.anatomy?.objectHands<=1 && check.limbIntegrity==='ok') return requestedDetailsIssue(check);
  const issue=anatomyIssue(check,shot); if(issue)return issue;
  if(Number.isFinite(check.hands) && check.hands <= 4) return 'anatomia mâinilor';
  if(Number.isFinite(check.framing) && check.framing < 6) return 'încadrare incorectă';
  if(Number.isFinite(check.scene) && check.scene < 6) return 'scena solicitată nu este respectată';
  if(unmet) return requestedDetailsIssue(check);
  return '';
}
async function scenePhoto(c, shot, signal, fix, opt = {}){
  const mediaScene = cleanPhotoScene(shot,opt);
  const ownFix = fix; opt = {...opt, mediaShot:mediaScene, ownFix};   // 17.27: scena și corecția curate, pentru cererea scurtă
  shot = ordinarySceneGeometry(identityOutfit(c, mediaScene, opt), opt);
  if(opt.sceneWardrobe && !isDetailPhoto(mediaScene)){
    const rules = chatMediaRules(mediaScene,[...(opt.asked || []),opt.mediaRequest || '']);
    shot += '. ' + rules.text + ' ' + chatReferenceWardrobe(c,mediaScene,opt);
  }
  if((c.strictIdentity && c.photoFull || opt.chatIdentity) && !framingOf(shot).faceOnly && (opt.requestedExposure || exposureMode(shot)) === 'clothed'){   // 17.15: pentru toate personajele din chat
    fix = [fix, 'Keep the same visible body proportions from the character references, including chest volume relative to shoulders and ribcage, waist, hips, build and limb proportions. Preserve the requested framing while adapting the pose and perspective.'].filter(Boolean).join('. ');
  }
  const stil = STIL_TAG[c.stil || 'photo'], fr = framingOf(shot);
  const full = c.photo ? await DB.get(c.photo) : null;
  let id = null; if(full && aiReady()) try{ id = await identityOf(c); }catch(e){jErr(e,'scenePhoto');}
  if(isDetailPhoto(mediaScene) && !opt.together && !opt.partner && (opt.requestedExposure || exposureMode(mediaScene)) === 'clothed'){
    const ref = full ? await canonicalSceneHead(c, full, id, fr, 0, true) : null;
    const asked = photoRequestDetails(opt.asked || []);
    const prompt = [mediaScene, fr.p, asked.length ? 'Required: ' + asked.join('; ') : '',
      'Keep the requested detail clearly visible. Include only objects integral to the requested subject or action. Keep the requested setting where visible.',
      ref ? 'The reference identifies the character. Preserve matching skin tone and visible distinguishing traits where relevant. Keep the requested crop and do not copy the reference composition, clothing or background.' : '', stil].filter(Boolean).join('. ');
    const model = S.imgProv === 'runware' ? S.wkChat || 'ancorat' : undefined;
    const blob = useF3() ? await f3Image(prompt, ref ? [ref] : [], S.wkSize, signal) : await genImage(prompt, ref, signal, null, {model, size:opt.size});
    return {prompt,blob,engine:'creator'};
  }
  const P = opt.partner || null;   // 9.43: altă persoană din viața personajului, în aceeași poză
  const me = P ? P.blob : opt.together && S.userPhoto ? await DB.get(S.userPhoto) : null;
  if(full && me){
    const u = P ? P.name : S.userName.trim() || 'the user', uPhys = P ? P.desc : S.userPhys;
    const cb = id && !id.none ? id : null, ub = P ? (P.box || null) : S.userBox || null;
    const ref = await pairRef(full, me, cb, ub);
    const sc = requestScene(mediaScene, opt), meT = personBrief(c, id, sc), photoSt = (c.stil || 'photo') === 'photo';   // 17.27: aceeași scenă curată, câte o descriere scurtă de persoană
    const head = `${togetherFraming(sc)}. ${sc}.${ownFix ? ` Most important: ${ownFix}` : ''} Exactly two people in this photo, ${c.name} and ${u}, together in the scene described above. ${MULTI_ANATOMY}`;
    const tail = `Keep both identities exactly as in the references: the same faces, ages, skin tones, hair and body types. One single continuous photograph; the location, clothing, poses and light come only from the scene description. ${photoSt ? REQUEST_STYLE : stil}`;
    const pPair = `${head} The reference image shows the two of them side by side: on the LEFT is ${c.name} (${meT}); on the RIGHT is ${u}${uPhys ? ' (' + idCut(uPhys, 300) + ')' : ''}. ${tail}${P ? ` ${u} is a different person from ${c.name}; both are adults, fully clothed, ordinary everyday photo.` : ''}`;
    const pals = [{name:c.name, c}, {name:u, blob:me, box:ub, key:P ? 'om:' + (P.id || P.name) : S.userPhoto, hint:uPhys}];   // 17.31: și corpurile
    const LY = await groupLayout(pals.map(p => p.name), [(photoSt ? await togetherFace(c, sc).catch(e => (jErr(e,'scenePhoto'),null)) : null) || await cropFace(full, cb), await cropFace(me, ub)], [await groupBody(pals[0], sc), await groupBody(pals[1], sc)], useF3() ? 10 : 4);
    const pTwo = `${head} Image 1 is a close-up of ${c.name}'s face (${meT}); image 2 is a close-up of ${u}'s face${uPhys ? ' (' + idCut(uPhys, 300) + ')' : ''}. ${LY.say ? LY.say + ' ' : ''}${tail}${opt.usualOutfit && LY.bodies && physRefOk(c) ? ` ${c.name} wears exactly the clothes from her or his own body image: ${idCut(c.physRef.outfit, 260)}.` : ''}${P ? ` ${u} is a different person from ${c.name}; both are adults, fully clothed, ordinary everyday photo.` : ''}`;
    const model = S.imgProv === 'runware' ? (S.wkChat || 'ancorat') : undefined;
    if(useF3()) return {prompt:pTwo, blob: await f3Image(pTwo, LY.imgs, S.wkSize, signal)};   // 9.43
    if(S.imgProv === 'runware') return {prompt:pTwo, blob: await genImage(pTwo, LY.imgs[0], signal, LY.imgs[1], {model, p1:pPair, one:ref, extra:LY.imgs.slice(2)})};
    return {prompt:pPair, blob: await genImage(pPair, ref, signal, null, {model})};
  }
  const phys = opt.chatIdentity ? chatIdentityText(c, id, {shot, faceOnly:fr && fr.faceOnly, exposure:opt.requestedExposure || exposureMode(shot)}) : physFull(c, id) ? ` Her/his permanent physical traits (exactly as in the reference): ${physFull(c, id)}.` : '';
  const fixLine = fix ? ` Important corrections from the previous attempt: ${fix}.` : '';
  if(full && S.imgProv === 'runware' && (standardChatPhoto(c,shot,opt) || S.photoEngine !== 'id')) return await creatorScene(c, shot, signal, fix, opt, full, id, fr);
  const exposure = opt.requestedExposure || exposureMode(shot);
  const nudeNote = exposure === 'explicit' ? ' The fictional character is clearly an adult (18+), fully nude with visible external genital anatomy as requested; anatomically plausible, non-graphic, not a sexual act; do not add clothing or underwear. Only if the selected provider permits it.' : exposure === 'full' ? ' The character is clearly an adult (18+) and this is natural, non-explicit artistic nudity, not a sexual act; do not add clothing or underwear.' : exposure === 'topless' ? ' The character is clearly an adult (18+) and is topless as requested; bare breasts visible, no shirt or bra. Keep lower-body clothing as described; do not turn this into full nudity.' : '';
  if(full && S.imgProv === 'runware'){
    const R = await idRefs(c, shot);
    if(opt.chatIdentity || (opt.sceneWardrobe && chatBodyKey(c) === c.photo)){ const ref = await bodyRefFor(c, shot, opt); if(ref || opt.chatIdentity){ R.body = ref?.blob || null; R.bodyFrom = ref ? (opt.chatIdentity && !opt.usePortraitBody ? 'intreaga' : 'profil') : null; } }
    if(fr.faceOnly && exposure === 'clothed'){ R.body = null; R.bodyFrom = null; }   // 17.15: doar la portretul strict cu fața
    const prompt = idPrompt(c, shot + nudeNote, fr, R, fix, true, opt);
    return {prompt, blob: await genImage(prompt, R.face, signal, R.body, {model: S.wkChat || 'ancorat', p1: idPrompt(c, shot + nudeNote, fr, R, fix, false, opt), extra: R.extra, size: opt.size})};
  }
  if(S.imgProv === 'runware'){
    const prompt = [ageIdentityLead(c,opt,shot), c.look || '', fr.p, shot + fixLine + nudeNote, stil].filter(Boolean).join('. ');
    return {prompt, blob: await genImage(prompt, null, signal)};
  }
  const prompt = [opt.sceneWardrobe && CHAT_PHOTO_CONTINUITY, full && photoHairInstruction(shot).trim(), fr.p, shot + fixLine + nudeNote, full ? 'Same person as in the reference image; take only the face, hair and body type from it, everything else (place, pose, clothing, light) from this description.' + phys : c.look || '', stil].filter(Boolean).join('. ');
  return {prompt, blob: await genImage(prompt, full, signal)};
}
