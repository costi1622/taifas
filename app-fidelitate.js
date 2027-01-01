// Taifas — fidelitatea: repere, fișa de identitate, măsurarea feței și a corpului, verificări (parte din aplicație; se încarcă după app-poze.js)
/* ═════════ 🧩 9.83 fidelitate: fișa de identitate, schițe, proporții, reparare țintită, respingere cu motiv ═════════
   (2) FIȘA DE IDENTITATE: din poza de profil se fac o dată 4 unghiuri ale aceleiași fețe (trei-sferturi stânga și dreapta,
       profil, zâmbet), fiecare verificată în telefon că e aceeași față. La fiecare poză, generatorul și retușul primesc cele
       2 unghiuri potrivite scenei (profil când se uită în altă parte, zâmbetul când râde). Reperele puse de tine au prioritate. */
// 9.84: valorile fixe pentru fidelitate (alegerile vechi, mai slabe, au ieșit din Setări și din creator)
const FIDEL_FIX = {wkChat:'ancorat', idBoost:'on', idSheet:'on', drafts:'on', localFix:'on', photoEngine:'creator', imgCheck:'on', autoRefs:'on', autoFull:'on', crHands:'on'};
/* 17.18: reglajele de fidelitate și de realism nu mai au buton (nici nu pot rămâne oprite dintr-o versiune veche sau un backup):
   se pun la fiecare pornire pe varianta cea mai bună. Codul le citește ca înainte. */
const FIXED_SET = {...FIDEL_FIX, anatomyGuard:'on', faceFix:'on', bodyFix:'on', bestOf:'3', autoModel:'chat', poseCheck:'on', photoFlow:'bounded', arc:'on', faceMarks:'off',
  bodyWeak:'on', sceneRef:'on', vidRep:'on',
  callFill:'on', cacheTtl:'1h', ctxCompact:'on', aux:'on'};
const DEAD_SET = ['callTalk', 'callLib', 'callGest', 'callHand', 'callLife', 'callLight', 'callCam', 'callDepth', 'callBg', 'callSprites', 'callFace', 'callPre', 'callMoves', 'callOutfit', 'callClips', 'callMirror', 'callAmb', 'callBack', 'callPres', 'sprDay', 'handCheck', 'callGlitch', 'crAngles', 'imgCost', 'kvBad', 'kvBadWhy'];
// setările unite: un buton = mai multe chei vechi
const SOC_KEYS = ['social', 'cross', 'socLife', 'news', 'plans'];
const GROUP_SET = {
  stSocMode:{get:() => S.social === 'off' ? 'off' : S.socPics === 'off' ? 'on' : 'pics', set:v => { for(const k of SOC_KEYS) S[k] = v === 'off' ? 'off' : 'on'; S.socPics = v === 'pics' ? 'on' : 'off'; }}
};
function fixSettings(){
  let ch = false; const put = (k, v) => { if(S[k] !== v){ S[k] = v; ch = true; } };
  for(const [k, v] of Object.entries(FIXED_SET)) put(k, v);
  if(S.photoModel === 'kleinkv') put('photoModel', 'klein');
  for(const k of DEAD_SET) if(k in S){ delete S[k]; ch = true; }
  if((S.sv || 0) < 48){ for(const g of Object.values(GROUP_SET)) g.set(g.get()); S.vidFid = 'max'; S.sv = 48; ch = true; }
  return ch;
}
const SHEET_VIEWS = {
  l34:'a three-quarter view: the head turned about 40 degrees to the person\'s left, eyes towards the camera, the same relaxed expression as in image 1',
  r34:'a three-quarter view: the head turned about 40 degrees to the person\'s right, eyes towards the camera, the same relaxed expression as in image 1',
  side:'an almost side view: the head turned about 70 degrees to the person\'s right, the whole nose line and the near eye clearly visible, looking straight ahead',   // 17.66: la 90° fața nu se mai poate măsura, iar în poze nimeni nu stă așa
  smile:'a straight front view, smiling widely and naturally with teeth showing, eyes towards the camera',
  // 9.99 (3): unde fața deviază cel mai des: selfie-ul ținut de sus, lumina caldă de seară, soarele de afară
  high:'a typical phone selfie angle: the camera held slightly above eye level, looking down at the face, eyes looking up into the camera',
  warm:'a relaxed front view in a cozy room in the evening, lit by warm lamp light from one side, eyes towards the camera',
  sun:'a front view outdoors in bright natural daylight, soft sunlight on the face, eyes towards the camera',
  // 11.0 (A1): unghiurile care lipseau
  down:'a front view with the chin slightly lowered, looking down at a phone held at chest height, the eyes lowered, a calm relaxed face, the whole face still clearly visible',
  low:'a low camera angle: the camera slightly below the chin, looking up at the face, eyes towards the camera',
  serious:'a straight front view with a calm, serious, neutral expression, mouth closed, eyes towards the camera',
  // 12.2: în locul lui „profil stânga” și „râs” (ieșeau de obicei sub prag): unghiuri din față și ¾, care țin fața bine
  l34s:'a three-quarter view: the head turned about 30 degrees to the person\'s left, a soft natural smile, eyes towards the camera',
  r34s:'a three-quarter view: the head turned about 30 degrees to the person\'s right, a soft natural smile, eyes towards the camera',
  window:'a straight front view next to a window, soft daylight falling on the face from one side, a calm relaxed expression, eyes towards the camera',
  indoor:'a straight front view indoors in even neutral daylight, a slight natural smile, eyes towards the camera',
  close:'a tight close-up of the face from the front filling most of the frame, a relaxed neutral expression, eyes towards the camera',
  tilt:'a front view with the head slightly tilted to one side, a gentle smile, eyes towards the camera'};
const SHEET_RO = {l34:'¾ stânga', r34:'¾ dreapta', side:'profil', smile:'zâmbet', high:'selfie de sus', warm:'seara, lumină caldă', sun:'afară, ziua', down:'privire în jos', low:'de jos', side2:'profil stânga', serious:'serioasă', laugh:'râs', l34s:'¾ stânga, zâmbet', r34s:'¾ dreapta, zâmbet', window:'la fereastră', indoor:'în casă, ziua', close:'prim-plan', tilt:'cap înclinat'};
const SHEET_LIT = {warm:1, sun:1, window:1};
// 12.2: testele vechi (scrise pe setul de 12 unghiuri) îl pot reface cu sheetLegacy(); aplicația folosește setul nou
const SHEET_OLD2 = {side2:'a side profile view: the head turned 90 degrees to the person\'s left, looking straight ahead', laugh:'a straight front view, laughing openly with the mouth open and the eyes slightly squinting, eyes towards the camera'};
const SHEET_NEW = ['l34s', 'r34s', 'window', 'indoor', 'close', 'tilt'], SHEET_ALL = {...SHEET_VIEWS, ...SHEET_OLD2};
function sheetLegacy(){ try{ localStorage.setItem('taifas-sheet12', '1'); }catch(e){jErr(e,'sheetLegacy');} const order = ['l34', 'r34', 'side', 'smile', 'high', 'warm', 'sun', 'down', 'low', 'side2', 'serious', 'laugh']; for(const k of Object.keys(SHEET_VIEWS)) delete SHEET_VIEWS[k]; for(const k of order) SHEET_VIEWS[k] = SHEET_ALL[k]; }
try{ if(localStorage.getItem('taifas-sheet12') === '1') sheetLegacy(); }catch(e){jErr(e,'pornire');}   // unghiurile cu lumina scenei (restul: lumină uniformă, fundal simplu)
// 9.99 (2): un unghi intră în fișă doar dacă e chiar aceeași față: până la 3 încercări, rămâne cea mai apropiată, sub 0,42
//           (înainte: prima sub 0,50, adică exact pragul „altă față”; un unghi la 0,49 devenea reper pentru toate pozele)
const REFERENCE_REDO_MAX = 3;
function redoReferenceAccept(candidate, previous, comparable, metric){
  if(!candidate || candidate.weak && previous && !previous.weak) return false;
  if(!previous || !comparable || previous.weak && !candidate.weak) return true;
  return previous[metric] == null || candidate[metric] != null && candidate[metric] <= previous[metric];
}
function redoReferenceBatch(spent){
  return Math.min(spent === 0 ? 1 : 2, REFERENCE_REDO_MAX - spent);
}
function referenceCapacity(model){
  return rwFor(model) ? Math.floor(rwCapLeft() / rwPer()) : 0;
}
async function referenceSheetCapacity(model){ return referenceCapacity(model); }
let redoInfo = null;   // 11.5: ce a ieșit la ultimul ✕ (pentru mesaj)
// 12.2: unghiurile scoase din fișa unui personaj (pentru aceeași poză și același corp) + curățenia unghiurilor vechi
const sheetDropOf = c => new Set(c && c.sheetDrop && c.sheetDrop.k === c.photo && (c.sheetDrop.bv || 0) === bodyVer(c) ? c.sheetDrop.a || [] : []);
async function sheetTidy(c){   // unghiurile care nu mai sunt în fișă (profil stânga, râs): se șterg cu pozele lor
  if(!c || !c.sheet || !Array.isArray(c.sheet.v)) return; const out = c.sheet.v.filter(e => !SHEET_VIEWS[e.ang]); if(!out.length) return;
  c.sheet.v = c.sheet.v.filter(e => SHEET_VIEWS[e.ang]); for(const e of out) for(const k of [e.k, e.k2]) if(k) delImg(k).catch(e => jErr(e,'sheetTidy')); await saveChars();
}
const REF_FACE_SIZE = '1024x1360', REF_BODY_SIZE = '1024x1536';   // 17.57: repere mai clare (înainte 768×1024 și 832×1248)
const SHEET_MAX = .42, SHEET_GOOD = .32, SHEET_TRIES = 4;
const sheetMaxOf = (c, ang) => (ang === 'side' || ang === 'side2' ? .52 : ang === 'down' || ang === 'low' || ang === 'laugh' ? .46 : 0) ||   // 11.4: și râsul (gura deschisă, ochii mijiți)
  Math.max(.3, SHEET_MAX - .04 * Math.min(3, ((c && c.sheetRej) || {})[ang] || 0));   // 10.9: din profil, fața e departe de cea din față prin natura ei (lipsea mereu)   // (5) unghiul respins de tine: mai strict
const sheetOn = c => S.idSheet !== 'off' && S.imgProv === 'runware' && rwReady() && !!c && !!c.photo && (c.stil || 'photo') === 'photo';
const referenceImportOn = c => S.idSheet !== 'off' && !!c?.photo && (c.stil || 'photo') === 'photo';
const manualFaceSheetOn = c => sheetOn(c);
const sheetOf = c => c && c.sheet && c.sheet.k === c.photo ? (c.sheet.v || []).filter(x => SHEET_VIEWS[x.ang]) : [];   // 12.2: doar unghiurile de acum
const FACE_SHEET_MIN_SCORE = 83;
/* 17.66: pragul ține cont de cât e întors capul față de portret. Măsurat pe filmări cu persoane reale care își rotesc capul: aceeași persoană,
   din față, stă sub 0,30; întoarsă mult, între 0,37 și 0,55. Cu un singur prag (0,44) jumătate din profilurile corecte picau, oricât s-ar fi
   refăcut. Două persoane diferite care seamănă sunt de la 0,62 în sus, deci limita se oprește la 0,55. Peste ea rămâne și examenul de lângă portret. */
const FACE_STRICT = .4435;
function faceTurnLimit(dy, ang){
  const t = Number.isFinite(dy) ? Math.max(0, Math.min(1, (Math.abs(dy) - .2) / .4)) : 0;
  return Math.min(.55, FACE_STRICT + t * .1065 + (ang === 'down' || ang === 'low' ? .05 : 0));
}
const sheetLimit = (x, second) => faceTurnLimit(second ? x.dy2 : x.dy, x.ang);
const sheetPct = (d, lim = FACE_STRICT) => idPct(Math.max(0, d - (lim - FACE_STRICT)));   // scorul afișat: 83 = limita unghiului
const FACE_USER_MAX = .6;   // ✓ al tău: cel mult atât
function faceSheetScorePass(distance, lim = FACE_STRICT){
  return Number.isFinite(distance) && sheetPct(distance, lim) >= FACE_SHEET_MIN_SCORE;
}
function faceSheetActive(reference){
  return !reference.weak && !reference.wrongAngle && !(reference.exBad && !reference.okU) && (reference.okU ? Number.isFinite(reference.d) && reference.d <= FACE_USER_MAX : faceSheetScorePass(reference.d, sheetLimit(reference)));   // 17.57: exBad = pus lângă profil, nu e aceeași înfățișare
}
function faceSheetAlternateActive(reference){
  return !!reference.k2 && !reference.wrongAngle2 && !reference.exBad2 && faceSheetScorePass(reference.d2, sheetLimit(reference, true));
}
function faceSheetHasBetterVariant(reference){
  return !reference.okU && (reference.wrongAngle || !faceSheetScorePass(reference.d, sheetLimit(reference))) && faceSheetAlternateActive(reference);
}
function faceSheetWrongAngle(angle,face){
  const yaw = face?.lm ? yawOfLm(face.lm) : null;
  if(!Number.isFinite(yaw)) return false;
  const turn = Math.abs(yaw);
  if(angle === 'side' || angle === 'side2') return turn < .26;
  if(/^[lr]34s?$/.test(angle)) return turn < .09;
  return ['smile','serious','warm','sun','window','indoor'].includes(angle) && turn >= .46;
}
function faceSheetDistance(face, portrait){
  for(const candidate of [face.d,face.fa]){
    const original = candidate?.length && portrait.find(d=>d?.length === candidate.length);
    if(original) return fdist(candidate,original);
  }
  return null;
}
let sheetBusy = null;
/* 17.67: fața care pleacă la generator. La personajele cu poza de profil din cap până-n picioare, fața are 100–150 px: generatorul primea un decupaj
   mic, neclar, și inventa restul. Reperele semănau între ele, dar nu cu portretul (măsurat pe un caz real: 0,40–0,45 între ele, 0,57–0,60 față de portret).
   bigFace = decupajul mărit în telefon până la 1024 px; „portretul clar” din closeGen vine ca a doua imagine, cu detaliile.
   Eticheta pozelor din chat („pori vizibili, mici imperfecțiuni”) adăuga riduri și pete; la repere e una neutră. */
const SHEET_TAG = 'Real unedited photograph, natural even light, true-to-life colors, sharp focus on the eyes. The skin is exactly as even and as clear as in image 1, and the person looks exactly as old as in image 1. No text, no watermark.';
const HD_FACE = 300;   // px: sub atât, fața din portret e prea mică pentru generator
const bigFaceMem = new Map();
async function bigFace(blob, key){
  if(!blob) return blob; if(key && bigFaceMem.has(key)) return bigFaceMem.get(key);
  const size = async b => { const u = URL.createObjectURL(b); try{ const im = await loadImgEl(u); return {im, n:Math.max(im.naturalWidth, im.naturalHeight)}; } finally { URL.revokeObjectURL(u); } };
  const job = (async () => {
    let out = blob;
    try{
      let s = await size(out); if(s.n >= 1000) return out;
      for(let i = 0, t0 = performance.now(); i < 2 && s.n < 700 && S.sr !== 'off' && performance.now() - t0 < 6000 * (1 - i) + 4000 * i; i++){ let live = true; const up = await Promise.race([srUpscale(out, () => live), sleep(25000).then(() => null)]).catch(e => (jErr(e,'bigFace'),null)); live = false; if(!up) break; out = up; s = await size(out); }
      if(s.n < 1000){ const k = 1024 / s.n, cv = document.createElement('canvas'); cv.width = Math.round(s.im.naturalWidth * k); cv.height = Math.round(s.im.naturalHeight * k); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s.im, 0, 0, cv.width, cv.height); out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .94)) || out; }
    }catch(e){jErr(e,'bigFace');}
    return out;
  })();
  if(key){ bigFaceMem.set(key, job); if(bigFaceMem.size > 3) bigFaceMem.delete(bigFaceMem.keys().next().value); }
  return job;
}
const faceRefinePrompt = () => `Edit image 1: keep the pose, head angle, expression, framing, hair, clothes, light and background of image 1 exactly as they are. Change only the face so it is exactly the face of the person in image 2: the same face shape, eyes, eyebrows, nose, lips, jawline, skin and age.${referenceEyeArea('image 2')} Photorealistic, natural, seamless. ${photoHairInstruction('')}${SHEET_TAG.replace(/image 1/g, 'image 2')}`;
const faceAgainNote = (ang, n) => ang === 'side' ? ' The turn of the head is clear and unmistakable, and both the nose line and the near eye stay visible.' : /^[lr]34s?$/.test(ang) ? ' The head is clearly turned, with both eyes visible.' : n > 1 ? ' One single person, one face, sharp and well lit.' : '';
/* câte poze noi primește un reper: 3 la fiecare apăsare a ta; când se face singur, 3 cu totul */
const REF_FRESH = 3, refTryOf = c => { const k = kitKey(c) + '|' + bodyVer(c); return c.refTry && c.refTry.k === k ? c.refTry : (c.refTry = {k, v:{}}); };
const refBudget = (c, id, o) => o.retry || o.force ? o.redo && !o.replace ? 1 : REF_FRESH : Math.max(0, REF_FRESH - (refTryOf(c).v[id] || 0));
const refSpend = (c, id, n) => { const v = refTryOf(c).v; v[id] = (v[id] || 0) + n; };
function refreshExistingReference(force, options, reference, version){
  return !!(force && !options.redo && reference?.k && !reference.weak && (reference.bv || 0) === version);
}
function manualFaceReferencePrompt(angle){
  const view = angle === 'l34' || angle === 'r34' ? 'Keep both eyes visible in the requested three-quarter view.' : angle === 'side' || angle === 'side2' ? 'Turn the head far to the side in the requested direction, the far eye only just visible.' : '';
  return ' ' + (view ? view + ' ' : '') + 'Preserve the reference hairline and the marks that are clearly visible in image 1.';
}
function referenceEyeArea(image){
  return ` Copy the eyes and the area around them exactly as shown in ${image}. Keep the area clear wherever it is clear in ${image}.`;
}
async function sheetGen(c, force, onStep, o = {}){
  const report = o.report;
  const localImport = !!o.imports;
  const status = o.onStatus || (()=>{});
  const stopped = reason=>{ status(reason); return false; };
  const manualRedo = o.redo && o.strictFaceRedo;
  const explicit = manualRedo || (force && report);
  if(!(localImport || o.recoverOnly ? referenceImportOn(c) : explicit ? manualFaceSheetOn(c) : sheetOn(c))) return stopped('Fișa nu poate porni. Verifică portretul și setările pentru fișa de identitate.');
  if(sheetBusy) return stopped('O altă fișă se pregătește deja. Încearcă din nou după ce se termină.');
  if(!o.coverage && !rwFor('ancorat')) return stopped('Runware nu e gata sau nu mai are plafon pentru o imagine.');
  status('Verific reperele existente…');
  if(!o.redo && !o.prepared){ await sheetTidy(c).catch(e => jErr(e,'sheetGen')); await sheetRemeasure(c).catch(e => jErr(e,'sheetGen')); }
  if(sheetBusy) return stopped('O altă fișă a pornit între timp. Încearcă din nou după ce se termină.');
  const all = wantFace(c), have = sheetOf(c);
  // 9.99: forțat = toată fișa; altfel doar unghiurile care lipsesc (fișele vechi primesc unghiurile noi); o.only = doar acelea
  const gaps = all.filter(a => !have.some(x => x.ang === a && faceSheetActive(x) && (x.bv || 0) === bodyVer(c)));
  const fill = !!(!o.coverage && force && report && gaps.length);
  const want = o.only ? o.only.filter(a => SHEET_VIEWS[a]) : force ? (report && gaps.length ? gaps : all.slice()) : all.filter(a => { const h = have.find(x => x.ang === a); return !h || !faceSheetActive(h) || !faceSheetAlternateActive(h) || (h.bv || 0) !== bodyVer(c); });
  if(!want.length) return stopped('Nu sunt unghiuri de procesat.');
  prioSort(want, SHEET_PRIO);   // 11.1 (V6)
  if(fill){
    const essentials = ['l34','r34','side','side2','smile'];
    want.sort((a,b)=>(essentials.includes(a) ? essentials.indexOf(a) : essentials.length) - (essentials.includes(b) ? essentials.indexOf(b) : essentials.length));
  }
  const tried = (t) => t && t.k === c.photo && (t.set || '') === SHEET_SET() && (t.bv || 0) === bodyVer(c) && Date.now() - t.at < 7 * 864e5;   // 11.0: unghiurile noi se încearcă o dată, chiar dacă fișa veche s-a completat de curând
  if(!force && !o.only && (have.length ? tried(c.sheetFill) : tried(c.sheetTry))) return false;
  // 12.1: un unghi ⚠️ se reîncearcă singur de cel mult 2 ori (pentru aceeași poză și același corp); apoi doar la ✕ / „🛠️ Repară”
  if(!force && !o.only){ const wt = c.sheetWeakTry && c.sheetWeakTry.k === c.photo && (c.sheetWeakTry.bv || 0) === bodyVer(c) ? c.sheetWeakTry : (c.sheetWeakTry = {k:c.photo, bv:bodyVer(c), a:{}});
    const drop = sheetDropOf(c);
    for(let i = want.length - 1; i >= 0; i--){ const a = want[i]; if(drop.has(a)){ want.splice(i, 1); continue; } const h = have.find(x => x.ang === a);
      if(h && !faceSheetActive(h) && (h.bv || 0) === bodyVer(c)){ if((wt.a[a] || 0) >= 2) want.splice(i, 1); else wt.a[a] = (wt.a[a] || 0) + 1; } }
    if(!want.length){ await saveChars(); return false; } }
  const mdl = rwFor('ancorat') ? 'ancorat' : (S.wkChat || 'ancorat');
  const hasRunware = rwFor(mdl);
  if(!o.coverage && explicit && !hasRunware){
    const reason = rwReady() ? 'Plafonul Runware nu mai acoperă o imagine.' : 'Runware nu este configurat. Verifică Setări → Poze.';
    if(report) for(const angle of want) report[angle] = {status:reason};
    return stopped(reason);
  }
  const capacity = () => o.coverage ? referenceSheetCapacity(mdl,REF_FACE_SIZE) : hasRunware ? Math.floor(rwCapLeft() / rwPer()) : referenceCapacity(mdl);
  const provider = !o.coverage ? {rw:true} : {};
  let sl = false; if(!o.coverage){ const afford = referenceCapacity(mdl);   // 11.0: cât permite plafonul de azi
    while(want.length && (fill ? want.length : o.redo ? 1 : Math.max(4, want.length * 2)) > afford){
      const angle = want.pop(); sl = true;
      if(report) report[angle] = {status:'plafon'};
    } }
  if(!want.length) return stopped('Plafonul de imagini nu permite completarea acum.');
  const k0 = c.photo; sheetBusy = c.id; keepAwake(true); if(!o.redo && !o.coverage){ const at = sl ? Date.now() - 7 * 864e5 + 3600e3 : Date.now(); c.sheetTry = {k:k0, at, set:SHEET_SET(), bv:bodyVer(c)}; c.sheetFill = {k:k0, at, set:SHEET_SET(), bv:bodyVer(c)}; }
  try{
    status('Citesc și măsor portretul principal…');
    const canonicalOnly = o.coverage && !localImport;
    const usePrimaryCrop = manualRedo || fill || canonicalOnly;
    const crs = usePrimaryCrop || localImport ? null : closeOf(c);
    const [base, ref, savedClose] = await Promise.all([DB.get(k0), profDesc(c).catch(e => (jErr(e,'sheetGen'),null)), crs ? DB.get(crs.img).catch(e => (jErr(e,'sheetGen'),null)) : null]);
    if(!base || !ref){
      if(report) for(const angle of want) report[angle] = {status:'portret indisponibil sau nemăsurabil'};
      return stopped('Portretul nu a putut fi citit sau fața nu a putut fi măsurată.');
    }
    const pyaw = yawOfLm(((await faceDescs(base).catch(e => (jErr(e,'sheetGen'),[]))).sort((x,y)=>y.a-x.a)[0] || {}).lm);   // 17.66: portretul poate fi și el puțin întors
    const portraitHead = usePrimaryCrop && !o.recoverOnly ? await canonicalSceneHead(c,base,null,{k:'mid'},0,true).catch(e => (jErr(e,'sheetGen'),null)) : null;
    const headBig = portraitHead && portraitHead !== base ? await bigFace(portraitHead, k0) : null;   // 17.67
    const hdRow = closeOf(c), hd = usePrimaryCrop && !o.recoverOnly && hdRow && hdRow.hd && !refOut(c, hdRow.img) ? await DB.get(hdRow.img).catch(e => (jErr(e,'sheetGen'),null)) : null;
    const cr = usePrimaryCrop ? hd || (canonicalOnly ? null : headBig) : savedClose;
    const primary = headBig && (canonicalOnly || hd) ? headBig : base;
    let portraitFallback;
    status('Portret verificat. Trimit unghiurile la generator…');
    const out = [], rejects = [], retry = new Map(), bvNow = bodyVer(c);
    let doneN = 0, noRes = 0; refProg.lbl = 'fața'; refProg.i = 0; refProg.n = want.length;
    const one = async (ang,recover = false) => {
      if(c.photo !== k0 || bodyVer(c) !== bvNow) return;
      if(fill && capacity() < 1){
        if(report && !report[ang]) report[ang] = {status:'plafon'};
        return;
      }
      const vw = SHEET_VIEWS[ang], mxN = sheetMaxOf(null, ang);
      const manual = usePrimaryCrop;
      const mx = manual ? mxN : sheetMaxOf(c,ang);
      if(recover) status('Mai încerc unghiul ' + (SHEET_RO[ang] || ang) + '…');
      else if(onStep) onStep(ang,doneN);
      const p = `Edit this exact photo: the same person, photographed from ${vw}. Head and shoulders, ${SHEET_LIT[ang] ? 'softly blurred background' : 'plain softly blurred background, even soft light'}. Keep the exact same face and identity, hairstyle, skin and age, and the same clothes.${bodyHint(c)}${manual ? manualFaceReferencePrompt(ang) : ''}${exHair(c)}${referenceEyeArea('image 1')} ${photoHairInstruction('')}${SHEET_LIT[ang] ? SHEET_TAG.replace('natural even light, ', '') : SHEET_TAG}${exFix(c, 'face', ang)}`;
      const p2 = cr ? p + ' Image 1 is the primary portrait. Image 2 is a sharper close-up of the same face: take the exact shape of the eyes, eyebrows, nose, lips and jaw from it. Image 1 determines the area around the eyes.' : p;
      const cands = [], h0 = have.find(y => y.ang === ang), needTwo = !(h0 && h0.k && !force);
      const previousPass = recover ? retry.get(ang) : null;
      let stop = false, gotAny = !!previousPass?.gotAny, bestAny = previousPass?.bestAny || null, rf = 0, generationError = '';
      let wrongAngle = false, comparableAngle = false, multipleFaces = false;
      const RF = o.redo || fill ? 1 : 2;
      const idImg = hd || headBig || base;
      const refresh = refreshExistingReference(force, o, h0, bodyVer(c)) && h0.d != null && h0.d < mx && c.sheet?.rv === profdV();
      const fresh = {n:0, max:o.coverage && !localImport && !o.recoverOnly ? refBudget(c, 'face:' + ang, o) : 0};   // 17.66
      const TR = o.coverage ? 1 : fill ? (recover ? 2 : 1) : o.redo ? REFERENCE_REDO_MAX : refresh ? 1 : SHEET_TRIES;
      const comparable = c.sheet?.rv === profdV() && (h0?.bv || 0) === bodyVer(c);
      const journaled = o.coverage && !localImport;
      const settings = {model:mdl, size:REF_FACE_SIZE, force:cr ? {two:true} : {two:false, px:1024}, px1:1024, px2:1024, p1:p, quiet:true, why:'profil', signal:o.signal,...provider};
      let charged = true, jobs = [], source;
      for(let t = 0; t < TR && !stop; ){
        const count = fill ? Math.min(1,capacity()) : o.redo ? Math.min(redoReferenceBatch(t),capacity()) : Math.min(2, TR - t);
        if(!journaled && count <= 0) break;
        let bs;
        try{
          if(localImport){ const b = o.imports.get(ang); bs = b ? [b] : []; charged = false; }
          else if(journaled){
            const local = ang === 'close' ? async()=>{
              const crop = await canonicalSceneHead(c,base,null,{k:'close',p:'Head and shoulders portrait'},0,true).catch(e => (jErr(e,'one'),null));
              const faces = crop ? await faceDescs(crop).catch(e => (jErr(e,'one'),[])) : [], f = faces[0];
              return faces.length === 1 && f.box.h / f.H >= .32 ? {image:crop,source:'din portretul original'} : null;
            } : null;
            const result = await referenceImages(c,'face',ang,[p2,primary,cr,settings],{...o,capacity,local,count:2});   // 17.67: două variante, rămâne cea mai apropiată
            bs = result.images; jobs = result.jobs || []; source = result.source; charged = result.fresh; generationError = result.reason || ''; if(charged && bs.length) fresh.n++;
          }
          else bs = await genMany(p2,primary,cr,settings,count);
        }
        catch(e){ generationError = String(e.message || e).slice(0,180); if(journaled || o.redo || fill || t) break; t++; continue; }
        t += Math.max(1, bs.length);
        for(const b of bs) await take(b);
        /* 17.66: un unghi respins primea o singură încercare, iar „Completează reperele” verifica iar aceeași poză. Acum se cere una nouă:
           fața refăcută după portret pe poza aproape bună, sau unghiul de la capăt. */
        const weakBest = () => cands.length && Math.max(...cands.map(x => sheetPct(x.d, faceTurnLimit(x.dy, ang)))) < 90;   // 17.67: trecut, dar sub 90: încă o încercare
        while(journaled && (!cands.length || fresh.n && fresh.n < 2 && weakBest()) && fresh.n < fresh.max && (bs.length || generationError === 'încercat deja') && !(o.signal && o.signal.aborted)){
          if(await capacity() < 1){ generationError = 'plafon'; break; }
          if(jobs.length && !cands.length) await finishReferenceJobs(jobs, 'respins');
          const near = bestAny && bestAny.over < .12 && !bestAny.fixed && sheetRefineOn(), pr = near ? faceRefinePrompt() : p2 + faceAgainNote(ang, fresh.n), src = near ? bestAny.b : primary, two = near ? idImg : cr; if(near) bestAny.fixed = true;
          let r; try{ r = await referenceImages(c, 'face', ang, [pr, src, two, near ? {...settings, force:{two:true}, p1:pr} : settings], {...o, capacity, local:null, retry:true, replace:true, count:2}); }catch(e){ generationError = String(e.message || e).slice(0, 180); break; }
          bs = r.images; jobs = r.jobs || []; charged = r.fresh; generationError = r.reason || ''; if(!bs.length) break; fresh.n++; for(const b of bs) await take(b, near);
        }
        if(fresh.n) refSpend(c, 'face:' + ang, fresh.n);
        const okN = cands.filter(x => x.d != null && x.strict).length, good = cands.filter(x => x.d != null && x.strict && x.d <= SHEET_GOOD).length;
        if(fill ? cands.length > 0 : o.redo ? cands.some(x => x.strict && redoReferenceAccept(x,h0,comparable,'d')) : good >= 2 || (good >= 1 && okN >= (needTwo ? 2 : 1))) stop = true;
        // 11.9: niciunul destul de asemănător → a doua trecere: același cadru (unghi, păr, haine, lumină), doar fața refăcută după portret
        while(!localImport && !journaled && !refresh && !stop && (!fill || recover) && (!(o.redo || fill) || t < TR && capacity() > 0) && rf < RF && bestAny && sheetRefineOn() && !cands.some(x => x.d != null && x.strict)){
          rf++;
          const pr = faceRefinePrompt();
          let rbs = []; try{ rbs = await genMany(pr, bestAny.b, idImg, {model:mdl, size:REF_FACE_SIZE, force:{two:true}, px1:1024, px2:768, p1:pr, quiet:true, why:'profil', signal:o.signal,...provider}, o.redo || fill ? 1 : 2); }catch(e){jErr(e,'one'); if(o.redo || fill) stop = true; break; }
          if(o.redo || fill) t += Math.max(1, rbs.length);
          for(const b of rbs) await take(b,true);
          const okR = cands.filter(x => x.d != null && x.strict).length, goodR = cands.filter(x => x.d != null && x.strict && x.d <= SHEET_GOOD).length;
          if(o.redo ? cands.some(x => x.strict && redoReferenceAccept(x,h0,comparable,'d')) : goodR >= 2 || (goodR >= 1 && okR >= (needTwo ? 2 : 1)) || (okR >= 1 && !needTwo)) stop = true;
        }
      }
      async function take(b, refined){   // d = distanța; dy = cât e întors față de portret
          if(charged) addUsage(c.id, imgPrice(), 'img', null, 'fisa');
          try{ if(!localImport && b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'take');}
          gotAny = true; const fs = await faceDescs(b).catch(e => (jErr(e,'take'),[]));
          if(fs.length > 1){ multipleFaces = true; return; }
          if(fs.length && faceSheetWrongAngle(ang,fs[0])){ wrongAngle = true; return; }
          if(fs.length) comparableAngle = true;
          const compare = references => fs.map(f=>({f,d:faceSheetDistance(f,references)})).filter(x=>x.d != null).sort((x,y)=>x.d-y.d)[0];
          let best = compare([ref]);
          if(!best && fs.length){
            portraitFallback ||= faceDescs(base).then(faces=>faces.sort((x,y)=>y.a-x.a)[0] || {}).catch(_je => (jErr(_je,'take'),({})));
            const f = await portraitFallback;
            best = compare([f.d,f.fa]);
          }
          if(!best) return;
          const d = Math.round(best.d * 1000) / 1000, y = yawOfLm(best.f.lm), dy = Number.isFinite(y) && Number.isFinite(pyaw) ? Math.round(Math.abs(y - pyaw) * 100) / 100 : null, lim = faceTurnLimit(dy, ang), over = d - lim;
          if(!bestAny || over < bestAny.over) bestAny = {b, d, dy, lim, over, fixed:!!(refined && journaled), box:{x:best.f.box.x / best.f.W, y:best.f.box.y / best.f.H, w:best.f.box.w / best.f.W, h:best.f.box.h / best.f.H}};
          if(faceSheetScorePass(d, lim) && (manual || best.d < Math.max(mxN, lim))) cands.push({strict:manual || best.d < Math.max(mx, dy > .3 ? lim : 0), b, d, dy, box:{x:best.f.box.x / best.f.W, y:best.f.box.y / best.f.H, w:best.f.box.w / best.f.W, h:best.f.box.h / best.f.H}, ...(refined ? {rf:true} : {})});
      }
      const strict = cands.filter(x => x.strict);
      const use = o.redo && !o.replace ? strict.filter(x => redoReferenceAccept(x,h0,comparable,'d')) : strict.length ? strict : cands;
      const rejection = !comparableAngle && wrongAngle ? 'unghi diferit' : !comparableAngle && multipleFaces ? 'mai multe fețe detectate' : '';
      if(use.length) out.push({ang,cands:use,jobs});
      else if(journaled && bestAny && bestAny.d <= FACE_USER_MAX && (!(h0 && h0.k) || h0.weak && !h0.okU && !h0.wrongAngle && bestAny.over < h0.d - sheetLimit(h0) - .005)) rejects.push({ang, x:bestAny, jobs});   // 17.66: rămâne în fișă cu ⚠️, ca s-o vezi și să hotărăști tu
      else if(!gotAny && !h0) noRes++;
      if(fill && !recover && gotAny && !use.length) retry.set(ang,{bestAny,gotAny});
      if(report) report[ang] = {status:use.length ? 'verificat, încă nesalvat' : !gotAny ? (h0?.wrongAngle && generationError === 'fără cerere recuperabilă' ? 'unghi diferit în reperul salvat' : generationError || 'fără imagini') : rejection || (bestAny ? 'sub prag' : 'față nemăsurabilă'),received:gotAny,score:bestAny ? sheetPct(bestAny.d, bestAny.lim) : null, ...(source ? {source} : {})};
      if(o.redo) redoInfo = {ang,best:bestAny?.d ?? null,dy:bestAny?.dy ?? null,old:h0?.d ?? null,n:gotAny,reason:generationError,rejection};
      if(!recover){ doneN++; refProg.i = doneN; }
    };
    if(o.coverage){ for(const ang of want){ await one(ang); o.onChecked?.(ang); } }
    else if(fill){
      for(const ang of want) await one(ang);
      for(const ang of retry.keys()) await one(ang,true);
    }else await pool(want,sheetPar(),one);
    if(c.photo !== k0 || !charById(c.id)) return false;   // ai schimbat poza de profil între timp
    if(!o.coverage && noRes && c.sheetFill){ c.sheetFill.at = Date.now() - 7 * 864e5 + 3600e3; if(c.sheetTry) c.sheetTry.at = c.sheetFill.at; }
    // 10.9 + 11.0: din cele vechi și cele noi rămân cele mai apropiate două (un unghi vechi nu se pierde dacă cel nou e mai slab)
    status(out.length ? 'Salvez unghiurile acceptate…' : 'Niciun unghi nou nu a trecut verificarea.');
    let changed = false; const redo = !!o.redo;
    for(const o of out){
      if(c.photo !== k0 || !charById(c.id) || bodyVer(c) !== bvNow) break;
      const previous = c.sheet, v = sheetOf(c).slice();
      const h = v.find(y => y.ang === o.ang), pool = [];
      const excl = !!h && (redo || (h.bv || 0) !== bvNow);   // 11.2: respins de tine / făcut pentru alt corp: nu mai concurează (dar rămâne dacă nu iese nimic nou)
      if(h && !excl){ if(h.k && faceSheetActive(h)) pool.push({k:h.k, d:h.d, dy:h.dy, box:h.box}); if(faceSheetAlternateActive(h)) pool.push({k:h.k2, d:h.d2, dy:h.dy2, box:h.box2}); }
      for(const x of o.cands) pool.push(x);
      pool.sort((a, b) => (a.d ?? 9) - (b.d ?? 9));
      const top = pool.slice(0, 2), drop = h ? [h.k,h.k2].filter(k=>k && !top.some(x=>x.k === k)) : [];
      if(top.every(x=>x.k)){
        if(report) report[o.ang].status = 'reperul anterior a avut scor mai bun';
        if(o.jobs.length) await finishReferenceJobs(o.jobs,'reperul anterior a avut scor mai bun');
        continue;
      }
      const created = [];
      let next;
      try{
        for(const x of top) if(!x.k){ x.k = await saveImg(x.b); created.push(x.k); }
        if(c.photo !== k0 || !charById(c.id) || bodyVer(c) !== bvNow || c.sheet !== previous) throw Error('Fișa s-a schimbat în timpul refacerii.');
        const e = {ang:o.ang,k:top[0].k,d:top[0].d,dy:top[0].dy ?? null,box:top[0].box,bv:bvNow};
        if(top[1]){ e.k2 = top[1].k; e.d2 = top[1].d; e.dy2 = top[1].dy ?? null; e.box2 = top[1].box; }
        if(h) v.splice(v.indexOf(h),1,e); else v.push(e);
        v.sort((a,b)=>all.indexOf(a.ang)-all.indexOf(b.ang));
        next = {k:k0,v,at:Date.now(),rv:profdV()};
        c.sheet = next;
        await saveChars();
      }catch(error){
        if(next && c.sheet === next) c.sheet = previous;
        await Promise.allSettled(created.map(k=>delImg(k)));
        if(!report) throw error;
        report[o.ang].status = 'eroare de salvare';
        continue;
      }
      changed = true;
      if(o.jobs.length) await finishReferenceJobs(o.jobs,'salvat');
      if(report) report[o.ang].status = 'salvat';
      for(const k of drop) delImg(k).catch(e => jErr(e,'sheetGen'));
    }
    for(const r of rejects){   // cele respinse: vizibile, nefolosite până le accepți
      if(c.photo !== k0 || !charById(c.id) || bodyVer(c) !== bvNow) break; const was = sheetOf(c).find(x => x.ang === r.ang); if(was && (!was.weak || was.okU)) continue;   // 17.67: o respinsă mai bună ia locul celei vechi
      const k = await saveImg(r.x.b), previous = c.sheet, v = [...sheetOf(c).filter(x => x !== was), {ang:r.ang, k, d:r.x.d, dy:r.x.dy, box:r.x.box, bv:bvNow, weak:true}].sort((a, b) => all.indexOf(a.ang) - all.indexOf(b.ang));
      c.sheet = {k:k0, v, at:Date.now(), rv:profdV()}; try{ await saveChars(); }catch(e){ c.sheet = previous; await delImg(k).catch(x => jErr(x,'sheetGen')); jErr(e,'sheetGen'); continue; }
      if(was) for(const x of [was.k, was.k2]) if(x) delImg(x).catch(e => jErr(e,'sheetGen'));
      if(r.jobs.length) await finishReferenceJobs(r.jobs, 'sub prag');
    }
    return changed;
  } finally { sheetBusy = null; keepAwake(false); refProg.n = 0; }
}
// 9.99 (5): un unghi care nu-ți place: îl scoți, se reface doar el (mai strict), și ține minte că l-ai respins
async function sheetReject(c, ang, onStep){
  if(!manualFaceSheetOn(c)) return false;
  const v = sheetOf(c), x = v.find(y => y.ang === ang); if(!x && !sheetDropOf(c).has(ang)) return false;   // 12.2: și un unghi scos
  const ok = await sheetGen(c, false, onStep, {only:[ang],redo:true,replace:true,strictFaceRedo:true,coverage:true,retry:true,signal:new AbortController().signal}).catch(e => (jErr(e,'sheetReject'),false));
  if(ok && c.sheetDrop?.a?.includes(ang)){
    c.sheetDrop.a = c.sheetDrop.a.filter(a => a !== ang);
    await saveChars();
  }
  return ok;
}
const WIDE_SMILE = /\b(laugh\w*|grin\w*|teeth|(?:big|wide|broad|bright|beaming|open) smil\w*|smil\w* (?:widely|broadly|brightly))\b/i;
// cele mai potrivite unghiuri pentru scena cerută
function sheetPick(c, shot, n = 2){
  const v = sheetOf(c).filter(x => faceSheetActive(x) && !refOut(c, x.k)); if(!v.length || n <= 0) return [];
  const t = String(shot || '').toLowerCase(), sc = {l34:1, r34:.9, smile:.8, high:.7, warm:.5, sun:.5, side:.3, down:.4, low:.3, side2:.3, serious:.5, laugh:.4, l34s:.95, r34s:.85, close:.9, indoor:.6, window:.55, tilt:.5};   // 12.2
  // 9.99 (3): selfie-ul ținut de sus; lumina scenei (seara / lumânări / bar → caldă; afară / plajă / soare → zi)
  if(/\bselfie\b|from above|high angle|looking up at the camera/.test(t) && !/\bmirror\b/.test(t)) sc.high = 1.6;   // 17.28: în oglindă camera e la nivelul ochilor
  /* 17.66: contează cum e întors capul, nu ce lumină e: în 20 de scene obișnuite, ¾ nu era ales niciodată, iar „seara”, „la soare” și „în casă”,
     tot fețe din față, luau locul. Lumina o spune scena. Reperele de lumină rămân ca a doua față, când nu cere scena alt unghi. */
  if(/\b(evening|night|lamp|candle\w*|bar|pub|restaurant|dinner|cozy|bedroom|warm (light|glow)|dim)\b/.test(t)) sc.warm = 1.5;
  if(/\b(outdoors?|outside|sun\w*|beach|park|garden|street|daylight|hike|hiking|terrace|balcony|mountain\w*|sea|lake)\b/.test(t)) sc.sun = 1.5;
  if(/\b(profile|side view|from the side|in profile|looking (away|out|to the side|sideways|out of the window)|turned away|over (her|his|the) shoulder)\b/.test(t)){ sc.side = /\bleft\b/.test(t) ? 2.9 : 3; sc.side2 = /\bleft\b/.test(t) ? 3 : 2.9; }
  const wide = WIDE_SMILE.test(t); if(wide || /\b(smil\w*)\b/.test(t)){ sc.smile = wide ? 2.6 : 1.7; sc.l34s = 2; sc.r34s = 1.9; }   // „zâmbet relaxat” nu e râs cu dinții la vedere
  if(/\b(close-?up|portrait|face fills)\b/.test(t)) sc.close = 2.2;
  if(/\b(window|living room|kitchen|home|indoors?|apartment|office)\b/.test(t) && !/\b(evening|night|lamp|candle)/.test(t)){ sc.indoor = 1.5; sc.window = 1.5; }   // 12.2
  if(/\b(looking down|reading|texting|scrolling|at (her|his) phone)\b/.test(t)) sc.down = 2.2;   // 11.0 (A1)
  if(/\b(from below|low angle|low-angle)\b/.test(t)) sc.low = 2.2;
  if(/\b(serious|neutral expression|thoughtful|pensive|sad|tired|focused)\b/.test(t)) sc.serious = 2;
  if(/\blaugh\w*/.test(t)) sc.laugh = 2.8;
  const turn = /\bmirror\b/.test(t) ? 2.4 : /\b(three[- ]quarter|3\/4|half[- ]turned|turned (?:slightly|a little|towards?|to)|glanc\w*|talking to|looking at (?!the (?:camera|viewer|phone|screen)|her phone|his phone|camera))\b/.test(t) ? 2.1 : /\bselfie\b/.test(t) ? 0 : 1.65;   // în oglindă capul e mereu întors; la o poză făcută de altcineva, de obicei puțin
  if(turn){ const h = [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 2; sc.l34 = turn - (h ? .05 : 0); sc.r34 = turn - (h ? 0 : .05);   // stânga sau dreapta, după scenă: altfel cel din dreapta n-ar fi ales niciodată
    const py = c.refSet && c.refSet.portrait === c.photo && Array.isArray(c.refSet.e) ? (c.refSet.e.find(x => x.kind === 'portret') || {}).yaw : null;
    if(Number.isFinite(py) && Math.abs(py) > .15){ const o = v.find(x => x.ang === 'l34' && c.refSet.e.some(e => e.key === x.k && Number.isFinite(e.yaw) && Math.sign(e.yaw) !== Math.sign(py))) ? 'l34' : 'r34'; sc[o] += .3; } }   // partea pe care portretul n-o arată
  if(/\bleft\b/.test(t)) sc.l34 += .4; if(/\bright\b/.test(t)) sc.r34 += .4;
  return v.slice().sort((a, b) => (sc[b.ang] || 0) - (sc[a.ang] || 0)).slice(0, n).map(x => ({...x, sc:sc[x.ang] || 0}));   // 10.6 (B): cât se potrivește scenei
}
// reperele 3 și 4 (fețe decupate): ale tale întâi, apoi fișa (după scenă), apoi unghiurile automate
// 16.0.6.4 — explicit visual reference approval; legacy references remain compatible.
const VI_ROLES = {front:'Frontal',three:'Trei sferturi',side:'Profil lateral',body:'Corp întreg',other:'Alt unghi'};
function viProfile(c){ return c.visualIdentity ||= {v:1, locked:false, refs:[], permanent:'', variable:''}; }
function viSceneRole(shot){
  const t=String(shot||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/\b(side|side view|profile|lateral|din profil|from the side|looking away)\b/.test(t)) return 'side';
  if(/\b(three[- ]quarter|3\/4|trei sferturi|oblique|45 degrees)\b/.test(t)) return 'three';
  return 'front';
}
function viApproved(c, shot){
  const role=viSceneRole(shot), order=role==='side'?['side','three','front','other']:role==='three'?['three','front','side','other']:['front','three','side','other'];
  const seen=new Set([c.photo,c.photoFull]);
  return (c.visualIdentity?.refs || []).filter(r=>r.approved && r.key && order.includes(r.role) && (r.role===role || r.role==='front' || r.role==='three') && !seen.has(r.key) && (seen.add(r.key),true)).sort((a,b)=>order.indexOf(a.role)-order.indexOf(b.role));
}
function viBodyKeys(c){return [...new Set([c.photoFull,...(c.visualIdentity?.refs||[]).filter(r=>r.approved&&r.role==='body').map(r=>r.key)].filter(Boolean))];}
async function viBodyFallback(c){for(const k of viBodyKeys(c)){const b=await DB.get(k).catch(e => (jErr(e,'viBodyFallback'),null));if(b)return {k,b};}return null;}
function viProtected(c,key){ return !!key && !!c.visualIdentity?.locked && (key === c.visualIdentity.portrait || key === c.visualIdentity.body || (c.visualIdentity.refs || []).some(r=>r.approved && r.key===key)); }
function viLock(c,on){ const p=viProfile(c); if(on && !c.photo) return false; p.locked=!!on; if(on){p.portrait=c.photo;p.body=c.photoFull || null;} return true; }
function viAdd(c,key,role){ const p=viProfile(c); if(!key || !Object.hasOwn(VI_ROLES,role) || p.refs.length>=12 || p.refs.some(r=>r.key===key)) return false; p.refs.push({key,role,approved:false}); return true; }
function viNote(c){ return c.visualIdentity?.permanent ? ' Permanent identity traits: '+c.visualIdentity.permanent+'.' : ''; }
const CHAT_IDENTITY_SOURCES = 'The primary portrait defines the face, apparent age, skin and hair. The body reference defines visible build and proportions. Apply written permanent traits where supported by those references. The current request controls setting, pose and expression, including any outfit it explicitly requests.';
function chatIdentitySpec(c){
  return {permanent:String(c.visualIdentity?.permanent || '').trim(),must:mustOf(c).filter(trait=>trait.src !== 'auto')};
}
function chatIdentityText(c, id, o = {}){
  const {permanent,must} = chatIdentitySpec(c);
  const traits = [...new Set([permanent,...must.map(trait=>trait.en)].filter(Boolean))];
  return ' ' + CHAT_IDENTITY_SOURCES + (traits.length ? ' Permanent identity traits: ' + traits.join('; ') + '.' : '') + chatPassport(c, id, o);
}
/* 17.15: „pașaportul” citit din poza de profil (corpul, ochelarii, părul) ajunge și în pozele din chat. Până acum pozele din chat
   foloseau doar profilul vizual completat de mână (de obicei gol), iar corpul venea numai din imaginea de referință, care la
   încadrările apropiate nici nu se trimitea: bustul și silueta ieșeau „medii”, ochelarii lipseau. */
function chatPassport(c, id, o = {}){
  if(!c || (o.exposure && o.exposure !== 'clothed')) return '';
  const parts = [], B = bodySrc(c, id), body = B.t || (B.src === 'tu' || B.src === 'creator' ? String(c.physEn || '') : '');
  const hair = canonicalHair(c, id);
  if(hair) parts.push('hair exactly as in the portrait (same color, length, volume and texture; only the styling may follow the scene): ' + idCut(hair, 200));
  if(!o.noGlasses && id && !id.none && id.glasses) parts.push('always wears ' + idCut(id.glasses, 100) + ', the same frames as in the portrait, never without them');
  if(!o.noGlasses && eyewearOf(c, id, o.shot) === 'nu') parts.push(BARE_EYES);
  if(body && !o.faceOnly) parts.push('body exactly as in the references, not slimmed, shrunk or averaged: ' + idCut(body, 320));
  return parts.length ? ' From the profile photo: ' + parts.join('; ') + '.' : '';
}
async function saveVisualProfile(c,next){
  const previous = c.visualIdentity;
  c.visualIdentity = next;
  try{ await saveChars(); }
  catch(error){ if(c.visualIdentity === next) c.visualIdentity = previous; throw error; }
}
function drawVisualIdentity(c,box){
  const p=viProfile(c);
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="viCore"><b>🔒 Visual Identity Studio</b><small>Protejează reperele aprobate. Nu garantează reproducerea identică de către model.</small><label><input id="viLock" type="checkbox" ${p.locked?'checked':''}> Protejează portretul și corpul actual</label><div class="refgrid">${p.refs.map((r,i)=>`<figure><img data-k="${esc(r.key)}" alt=""><figcaption>${esc(VI_ROLES[r.role]||r.role)} · ${r.approved?'Aprobat':'În așteptare'}</figcaption><button class="btn sm" data-viapprove="${i}">${r.approved?'Retrage':'Aprobă'}</button><button class="btn sm" data-viremove="${i}" ${p.locked&&r.approved?'disabled':''}>Șterge</button></figure>`).join('')}</div><select id="viRole">${Object.entries(VI_ROLES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><input id="viFile" type="file" accept="image/*"><small>Maximum 12 repere; Runware: reperele aprobate sunt selectate după unghiul scenei, în limita locurilor disponibile (maximum două suplimentare).</small><label>Trăsături permanente (preferabil engleză)<textarea id="viPermanent" maxlength="700">${esc(p.permanent)}</textarea></label><label>Elemente variabile / notițe de scenă<textarea id="viVariable" maxlength="700">${esc(p.variable)}</textarea></label><button class="btn pri" id="viSave">Salvează profilul vizual</button></div>`);
  const root=box.querySelector('#viCore'); hydrate(root);
  let saving = false;
  const update = async fn=>{
    if(saving || !root.isConnected) return;
    saving = true;
    try{ await fn(structuredClone(viProfile(c))); }
    catch(error){ toast('Profilul vizual nu a putut fi salvat: ' + String(error.message || error),5000); }
    finally{ saving = false; if(root.isConnected) root.querySelector('#viLock').checked = !!c.visualIdentity?.locked; }
  };
  root.querySelector('#viLock').onchange=e=>update(async next=>{
    const state = {...c,visualIdentity:next};
    if(!viLock(state,e.target.checked)){ toast('Adaugă întâi un portret.'); return; }
    await saveVisualProfile(c,next);
    if(root.isConnected) drawPics(c);
  });
  root.querySelector('#viSave').onclick=()=>update(async next=>{
    next.permanent = root.querySelector('#viPermanent').value.trim();
    next.variable = root.querySelector('#viVariable').value.trim();
    await saveVisualProfile(c,next);
    toast('Profil vizual salvat');
  });
  root.querySelector('#viFile').onchange=e=>update(async next=>{
    const f = e.target.files[0], role = root.querySelector('#viRole').value;
    if(!f || next.refs.length >= 12) return;
    const key = await saveImg(await toJpeg(f,2048,.94));
    try{
      if(!root.isConnected || !viAdd({...c,visualIdentity:next},key,role)){ await delImg(key); return; }
      await saveVisualProfile(c,next);
    }catch(error){ await delImg(key).catch(e => jErr(e,'drawVisualIdentity')); throw error; }
    if(root.isConnected) drawPics(c);
  });
  root.querySelectorAll('[data-viapprove]').forEach(b=>b.onclick=()=>update(async next=>{
    const r = next.refs[+b.dataset.viapprove];
    if(!r) return;
    if(next.locked && r.approved){ toast('Deblochează întâi identitatea.'); return; }
    r.approved = !r.approved;
    await saveVisualProfile(c,next);
    if(root.isConnected) drawPics(c);
  }));
  root.querySelectorAll('[data-viremove]').forEach(b=>b.onclick=()=>update(async next=>{
    const index = +b.dataset.viremove, r = next.refs[index];
    if(!r || viProtected(c,r.key)) return;
    next.refs.splice(index,1);
    await saveVisualProfile(c,next);
    await delImg(r.key).catch(e => jErr(e,'drawVisualIdentity'));
    if(root.isConnected) drawPics(c);
  }));
}
async function extraRefs(c, shot, noBox){
  const user = (c.refs || []).length && !c.refsAuto ? c.refs.slice(0, 2) : [], list = viApproved(c, shot).slice(0,2).map(r=>({k:r.key,box:(c.refBoxes || {})[r.key],ang:r.role}));
  for(const k of user) if(list.length<2 && !list.some(x=>x.k===k)) list.push({k,box:(c.refBoxes || {})[k]});
  for(const s of (list.length < 2 ? sheetPick(c, shot, 2 - list.length) : [])) if(!list.some(x=>x.k===s.k)) list.push({k:s.k, box:s.box, ang:s.ang});
  if(c.refsAuto && list.length < 2) for(const k of await extraFaceKeys(c)){
    if(list.length < 2 && !list.some(x=>x.k === k)) list.push({k,box:(c.refBoxes || {})[k]});
  }
  const out = [];
  for(const x of list.slice(0, 2)){
    const b = await DB.get(x.k).catch(e => (jErr(e,'extraRefs'),null)); if(!b) continue;
    let rb = x.box; if(rb === undefined && noBox) rb = null; if(rb === undefined){ rb = (rwFor('ancorat') ? await viLocalBox(b) : null) || await faceBoxOf(b); c.refBoxes = c.refBoxes || {}; c.refBoxes[x.k] = rb; saveChars(); }
    const f = await cropFace(b, rb); f.ang = x.ang || ''; out.push(f);
  }
  return out;
}
/* (8) RESPINGERE CU MOTIV: la 🎲 spui ce n-a mers. Poza nouă primește corectura, iar personajul ține minte (scade la jumătate
       în 14 zile): ce respingi des primește mai multă greutate la alegerea variantelor și praguri mai stricte. */
const PFB_KEYS = ['face', 'body', 'hair', 'age', 'scene'];
const PFB_RO = {face:'fața', body:'corpul', hair:'părul', age:'vârsta', scene:'scena'};
function pfbGet(c){
  const p = c && c.pfb; if(!p) return {face:0, body:0, hair:0, age:0, scene:0};
  const f = Math.pow(.5, (Date.now() - (p.at || 0)) / (14 * 864e5)), o = {};
  for(const k of PFB_KEYS) o[k] = Math.round((p[k] || 0) * f * 100) / 100;
  return o;
}
function pfbAdd(c, k){
  if(!c || !PFB_KEYS.includes(k)) return;
  const o = pfbGet(c); o[k] = Math.min(6, o[k] + 1); c.pfb = {...o, at:Date.now()}; saveChars();
}
const pfbW = (c, k) => 1 + .2 * Math.min(3, pfbGet(c)[k] || 0);   // greutatea la alegerea variantei
const idMax = c => ID_MAX - .03 * Math.min(2, pfbGet(c).face);        // „altă față” mai strict când respingi des fața
const bodyMax = c => (bodyTol(c) ?? .14) - .02 * Math.min(3, pfbGet(c).body);   // 9.89 (c): calibrat pe personaj         // silueta (9.85: măsurătoarea mai fină, prag mai strict): refacere mai devreme când respingi des corpul
function pfbCorr(c, id, miss, opt = {}){
  const hairT = opt.chatIdentity ? null : canonicalHair(c,id), P = pfbGet(c), out = [];
  const L = {
    face:'the face must be exactly the face of the reference: the same facial geometry, eyes, eyebrows, nose, lips, jaw and skin; not a more generic or prettier face',
    body:`the body must match the reference exactly${!opt.chatIdentity && bodyOnly(c, id) ? ': ' + bodyOnly(c, id) : ''}`,
    hair:`the hair must match the reference exactly${hairT ? ': ' + hairT : ' (color, length, texture, parting)'}`,
    age:'the same apparent age as in the reference, not older and not younger',
    scene:'follow the requested scene, place, pose and clothing exactly'};
  if(miss && L[miss]) out.push(L[miss]);
  for(const k of PFB_KEYS) if(k !== miss && P[k] >= 1.5 && k !== 'scene') out.push(L[k]);   // ce respingi des, la fiecare poză
  return out.join('; ').slice(0, 600);
}
function rejectSheet(m){
  if(!m || busy) return;
  const go = k => { if(k) pfbAdd(cur, k); fidRej(cur, m, k); askPhoto(false, m, 'same', {miss:k || ''}); };
  sheet([['👤', 'Fața nu seamănă', () => go('face')], ['🧍', 'Corpul nu seamănă', () => go('body')], ['💇', 'Părul nu e al ei', () => go('hair')],
    ['🎂', 'Pare mai mare sau mai mică', () => go('age')], ['🎬', 'Scena sau ce am cerut', () => go('scene')], ['🎲', 'Doar altă variantă', () => go('')]]);
}
/* (3) SCHIȚE: în loc de 3 poze mari, 4 schițe mai mici (576×768, ~55% din preț fiecare), telefonul o alege pe cea mai apropiată
       (fața, silueta, cât respectă cererea), apoi doar ea e refăcută la mărimea întreagă, fără să schimbe nimic. */
const draftsOn = (c, opt = {}) => S.drafts !== 'off' && idBoostOn(c, opt) && S.imgProv === 'runware' && rwFor(sceneModel(opt)) && !useF3() && !opt.together && !opt.partner && (c.stil || 'photo') === 'photo';
function draftSize(){ const [w, h] = String(S.wkSize || '768x1024').split('x').map(Number); const k = Math.sqrt(.44e6 / ((w || 768) * (h || 1024))); return k >= 1 ? S.wkSize || '768x1024' : Math.round(w * k / 16) * 16 + 'x' + Math.round(h * k / 16) * 16; }
async function draftFinal(c, x, shot, signal, opt = {}){
  pstage(signal, '🖼️ Face poza aleasă la mărime întreagă', 94);
  const p = `Recreate image 1 at full resolution as the final photo: exactly the same picture, with identical composition, framing, pose, face, expression, hair, clothing, body, background and light. Only add natural fine detail and sharpness; change nothing. ${NO_BEAUTY} ${STIL_TAG[c.stil || 'photo']}`;
  try{
    const b = await genImage(p, x.blob, signal, null, {model:sceneModel(opt), size:finalSize(), force:{two:false, px:1024}, p1:p, quiet:true, why:'schite'});   // 9.88: ~1,8 MP
    addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze');
    const fd = (await localFace(b, c)).d;
    if(x.fd != null && (fd == null || fd > x.fd + .03 || (x.fd <= idMax(c) && fd > idMax(c)))){
      return {...x, drafted:true, draftOnly:true, finalDrift:fd == null ? null : Math.round(fd * 1000) / 1000};
    }
    const compareBody = (opt.chatIdentity ? opt.chatBodyRef : c.photoFull) && !opt.together && !opt.partner && framingOf(shot).k !== 'close';
    const bd = !compareBody ? null : opt.chatIdentity
      ? await bodyMatch(c, await measuredBody(b).catch(e => (jErr(e,'draftFinal'),null)), await photoBodySigs(c,opt).catch(e => (jErr(e,'draftFinal'),[])), true).catch(e => (jErr(e,'draftFinal'),null))
      : await bodyMatch(c, await bodySig(b).catch(e => (jErr(e,'draftFinal'),null))).catch(e => (jErr(e,'draftFinal'),null));
    if(compareBody && x.bd != null && (bd == null || bd > x.bd + .03 || (x.bd <= bodyGate(c) && bd > bodyGate(c)))){
      return {...x, drafted:true, draftOnly:true};
    }
    return {...x, blob:b, fd, bd, lk:undefined, ps:undefined, np:undefined, adh:undefined, draftFd:x.fd, drafted:true};
  }catch(e){ if(e.name === 'AbortError') throw e; return {...x, drafted:true, draftOnly:true}; }   // rămâne schița (mai mică), nu pierzi poza
}
/* (5) REPARARE ȚINTITĂ: dacă scena e bună și doar fața sau părul nu se potrivesc, se refac numai acolo (decupat, refăcut după
       portret, lipit la loc cu margini estompate), nu toată poza. Rămâne doar dacă verificarea iese mai bună. */
const localFixOn = (c, opt = {}) => S.localFix !== 'off' && S.imgProv === 'runware' && rwReady() && !!c.photo && !opt.together && !opt.partner && (c.stil || 'photo') === 'photo';
const fixBudget = () => rwFor('ancorat');
/* ═════════ 🧍 9.85 corpul la fel în toate pozele ═════════
   (1) la orice poză în care se vede corpul, generatorul primește și o poză cu tot corpul (întreagă sau din fișa de corp)
   (2) FIȘA DE CORP: o dată, din poza întreagă: ¾, profil, așezată; verificate prin măsurare; alese după scenă
   (3) conturul măsurat în 7 puncte pe trunchi, raportat la lungimea trunchiului, + picioare, așezat / în picioare, cât e întoarsă
   (4) la alegerea variantei, corpul cântărește cât fața   (5) reparare doar a corpului, păstrată doar dacă măsurătoarea se apropie
   (6) garanție: peste prag se reface o dată; dacă tot nu trece, poza vine cu „⚠️ corpul seamănă X%” */
/* ═════════ 🧿 10.5 reperele, întărite ═════════
   (R1) Amprenta feței din toate unghiurile: o poză se compara doar cu portretul (din față) și cu 1–2 poze în plus, așa că o față
        din profil sau din ¾ ieșea „mai puțin ea” chiar când era ea. Acum se compară și cu unghiurile verificate din fișă și cu
        portretul de aproape, dar doar cu cele întoarse cel puțin la fel de aproape de cum e capul în poză, cu o mică marjă (sunt
        generate) și cu cel mult 0,12 mai bine decât față de portret.
   (R2) Portretul de aproape: făcut o dată din portret (cap și umeri, din față, lumină uniformă, același păr, aceiași ochelari),
        cel mai apropiat din cel mult 4 încercări, păstrat doar dacă fața iese la cel puțin ~98% față de portret. Devine reperul de față
        trimis la toate pozele (în locul decupajului din portret). Nu se face când fața e deja mare în portret.
   (R3) Reperele comparate între ele: fiecare reper (poze în plus, portretul de aproape, unghiurile din fișă) față de portret și față
        de celelalte. Ce e departe de portret sau diferit de restul nu mai e folosit nici la poze, nici la măsurare; unghiurile din
        fișă scoase așa se refac singure la „Completează reperele”.
   (R4) Fișa de corp mai completă: pe lângă ¾, profil și așezată, din spate și întinsă; poziția lipsă se adaugă fără să le refacă
        pe celelalte; fiecare poziție are 3 încercări și e verificată pe siluetă unde se poate. */
const CLOSE_MAX = .36, CLOSE_GOOD = .30, CLOSE_TRIES = 4, CONS_MAX = .42, CONS_MED = .46, ANG_GAIN = .12;
const closeOf = c => c && c.closeRef && c.closeRef.k === c.photo && c.closeRef.img && !c.closeRef.off ? c.closeRef : null;
const closeNeeded = c => !(c && c.faceBox && c.faceBox.k === c.photo && !c.faceBox.none && c.faceBox.h >= .3);   // fața e deja mare în portret
// 17.67: fața mică în portret → „portret clar”, făcut o dată; automat o încercare, la apăsarea ta cel mult 3
const closeHdWant = (c, again) => { const x = closeOf(c); return !!(x && x.crop && !x.big && (x.hdN || 0) < (again ? 3 : 1)); };
async function closeGen(c, force, again){
  if(!sheetOn(c) || sheetBusy) return false;
  if(!closeNeeded(c) && !force){ if(!(c.closeRef && c.closeRef.k === c.photo)){ c.closeRef = {k:c.photo, skip:true, at:Date.now()}; await saveChars(); } return false; }
  const stale = closeStale(c);   // 11.2: făcut pentru corpul de dinainte
  if(!force && !stale && !closeHdWant(c, again) && (closeOf(c) || (c.closeRef && c.closeRef.k === c.photo && (c.closeRef.off || c.closeRef.skip)))) return false;
  if(!force && !again && c.closeTry && c.closeTry.k === c.photo && (c.closeTry.bv || 0) === bodyVer(c) && Date.now() - c.closeTry.at < 7 * 864e5) return false;
  const mdl = rwFor('ancorat') ? 'ancorat' : (S.wkChat || 'ancorat');
  const affordable = referenceCapacity(mdl);
  const tries = Math.max(0, Math.min(CLOSE_TRIES, affordable));
  const k0 = c.photo, bv = bodyVer(c);
  sheetBusy = c.id; keepAwake(true);
  try{
    const base = await DB.get(k0), ref = base ? await profDesc(c).catch(e => (jErr(e,'closeGen'),null)) : null; if(!base || !ref) return false;
    const crop = async () => {
      const faces = await faceDescs(base).catch(e => (jErr(e,'crop'),[]));
      const f = faces.slice().sort((a,b) => b.a - a.a)[0];
      if(!f) return null;
      const b = await cropFace(base, {x:f.box.x/f.W,y:f.box.y/f.H,w:f.box.w/f.W,h:f.box.h/f.H}).catch(e => (jErr(e,'crop'),null));
      const found = b ? await faceDescs(b).catch(e => (jErr(e,'crop'),[])) : [];
      const d = Math.min(...found.map(x=>faceSheetDistance(x,[ref,f.d,f.fa])).filter(Number.isFinite));
      return d <= CLOSE_MAX ? {b,d:Math.round(d * 1000)/1000,crop:true} : null;
    };
    const oldN = closeOf(c)?.hdN || 0, px = await (async () => { const f = (await faceDescs(base).catch(e => (jErr(e,'closeGen'),[]))).sort((a,b) => b.a - a.a)[0], im = f ? await createImageBitmap(base) : null; if(!im) return 0; const h = f.box.h / f.H * im.height; im.close(); return h; })();
    const small = px > 0 && px < HD_FACE, head = small && tries ? await bigFace(await canonicalSceneHead(c, base, null, {k:'mid'}, 0, true).catch(e => (jErr(e,'closeGen'),null)), k0) : null;
    let keep = force ? null : await crop(); const plain = keep; if(head) keep = null;
    if(c.photo !== k0 || bodyVer(c) !== bv || !charById(c.id)) return false;
    if(!keep && tries){
      const before = c.closeTry, attempt = {k:k0,at:Date.now(),bv};
      c.closeTry = attempt;
      try{ await saveChars(); }
      catch(e){ if(c.closeTry === attempt) c.closeTry = before; throw e; }
      const p = head ? `Restore this exact photo at high resolution: the same person, the same pose, head angle, gaze, expression, framing, hair, clothes and light, nothing moved and nothing changed. Only make it sharp: clear eyes, eyebrows, nose, lips and individual hair strands, each with exactly the shape, size and position it has in image 1. Keep exactly the same face and identity.${referenceEyeArea('image 1')} ${SHEET_TAG}` : `Edit this exact photo: the same person in a close-up portrait, head and shoulders filling the frame, straight front view, eyes towards the camera, relaxed natural expression with the mouth closed, even soft daylight on the face, plain softly blurred background. Keep exactly the same face and identity, the same skin with its texture, freckles and marks, the same age, the same hair (the same color, length, curls, volume and parting, all of it visible) and the same clothes.${referenceEyeArea('image 1')}${bodyHint(c)} Sharp focus on the face, natural skin texture, no retouching. ${STIL_TAG.photo}`;
      for(let t = 0, stop = false; t < tries && !stop; ){   // 11.1 (V1): câte două pe cerere
        let bs; try{ bs = await genMany(p, head || base, null, {model:mdl, size:head ? '1024x1024' : REF_FACE_SIZE, force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'}, Math.min(2, tries - t)); }catch(e){ if(stopPhotoRetry(e)) throw e; break; }
        t += Math.max(1, bs.length);
        for(let b of bs){
          addUsage(c.id, imgPrice(), 'img', null, 'fisa');
          try{ if(b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'closeGen');}
          const fs = await faceDescs(b).catch(e => (jErr(e,'closeGen'),[])); if(!fs.length) continue;
          const f = fs.map(x => ({x, d:fdist(x.d, ref)})).sort((a, z) => a.d - z.d)[0];
          let lk = null; try{ lk = await lookOf(c, b, 'close-up portrait, head and shoulders'); }catch(e){jErr(e,'closeGen');}
          const sc = f.d + (lk ? Math.min(.15, lk.pen || 0) : 0);
          if(!keep || sc < keep.sc) keep = {b, d:Math.round(f.d * 1000) / 1000, sc, h:f.x.box.h / f.x.H, ...(head ? {hd:true} : {})};
          if(keep.d <= (head ? .2 : CLOSE_GOOD) && keep.sc - keep.d < .02) stop = true;
        }
        if(c.photo !== k0 || !charById(c.id)) return false;
      }
    }
    if(head && (!keep || keep.d > CLOSE_MAX)){ const z = plain || await crop(); if(z) keep = {...z, b:await bigFace(z.b)}; }   // nu a ieșit destul de fidel: rămâne decupajul, mărit
    if(force && (!keep || keep.d > CLOSE_MAX)) keep = await crop() || keep;
    if(!keep && !tries) return false;
    if(c.photo !== k0 || !charById(c.id)) return false;
    if(bodyVer(c) !== bv) return false;
    const old = c.closeRef;
    if(!keep || keep.d > CLOSE_MAX){
      if(closeOf(c)) return false;
      const failed = {k:k0,fail:true,best:keep?.d ?? null,at:Date.now()};
      c.closeRef = failed;
      try{ await saveChars(); }catch(e){ if(c.closeRef === failed) c.closeRef = old; throw e; }
      return false;
    }
    const img = await saveImg(keep.b);
    if(c.photo !== k0 || bodyVer(c) !== bv || c.closeRef !== old || !charById(c.id)){ await delImg(img).catch(e => jErr(e,'closeGen')); return false; }
    const next = {k:k0,img,d:keep.d,at:Date.now(),bv,crop:!!keep.crop,...(keep.hd ? {hd:true} : !keep.crop ? {} : small ? {hdN:oldN + (head ? 1 : 0)} : {big:true})};
    c.closeRef = next;
    try{ await saveChars(); }
    catch(e){ if(c.closeRef === next) c.closeRef = old; await delImg(img).catch(e => jErr(e,'closeGen')); throw e; }
    if(old?.img && old.img !== img) delImg(old.img).catch(e => jErr(e,'closeGen'));
    headCache.clear();
    return true;
  } finally { sheetBusy = null; keepAwake(false); refProg.n = 0; }
}
/* ── (R1, R3) toate reperele, cu amprenta, unghiul capului și locul în grup ── */
const REF_SET_V = 5;
const currentRefSet = c => c?.refSet?.v === REF_SET_V && c.refSet.portrait === c.photo && Array.isArray(c.refSet.e) ? c.refSet : null;
const refOut = (c,key) => !!currentRefSet(c)?.e.some(x=>x.key === key && x.out);
const yawOfLm = lm => { try{ return lm ? geoOf(lm)?.yaw ?? null : null; }catch(e){jErr(e,'yawOfLm'); return null; } };
let refSetBusy = new Map();
async function refSet(c){
  if(!c || !c.photo) return null;
  const portrait = c.photo, sheet = c.sheet, cr = closeOf(c), items = [{key:portrait, kind:'portret'}, ...(c.refs || []).slice(0, 2).map(k => ({key:k, kind:'ref'})), ...(cr ? [{key:cr.img, kind:'aproape'}] : []), ...sheetOf(c).filter(faceSheetActive).flatMap(x => [x.k && {key:x.k, kind:'unghi', ang:x.ang, ...(x.okU ? {okU:1} : {})}, faceSheetAlternateActive(x) && {key:x.k2, kind:'unghi', ang:x.ang, alt:1}].filter(Boolean))];   // 14.0: ✓ al tău
  const k = (c.refsAuto ? 'auto90:' : '') + items.map(x => x.key).join('|');
  const mode = await fdMode(), cached = currentRefSet(c);
  if(cached?.k === k && cached.mode === mode) return cached;
  const job = JSON.stringify([c.id,k,mode]);
  if(refSetBusy.has(job)) return refSetBusy.get(job);
  const p = (async () => {
    const measured = [];
    for(const it of items){
      const b = await DB.get(it.key).catch(e => (jErr(e,'refSet'),null));
      const fs = b ? await faceDescs(b).catch(e => (jErr(e,'refSet'),[])) : [];
      const f = fs.sort((x, y) => y.a - x.a)[0];
      measured.push({it,f});
    }
    const anchor = measured[0].f;
    if(!anchor?.d) return null;
    // Keep every comparison in the same model. ArcFace also supplies a face-api descriptor.
    const useFaceApi = anchor?.fa && measured.some(({f})=>f?.d && f.d.length !== anchor.d.length && f.d.length === anchor.fa.length);
    const length = (useFaceApi ? anchor.fa : anchor?.d)?.length;
    const e = measured.map(({it,f})=>{
      const d = f && [f.d,f.fa].find(v=>v?.length && v.length === length);
      return {...it,d:d?.every(Number.isFinite) ? d.map(v=>Math.round(v*1e4)/1e4) : null,yaw:yawOfLm(f?.lm)};
    });
    const P = e.find(x => x.kind === 'portret' && x.d);
    if(P) for(const x of e) if(x !== P && x.d) x.dp = Math.round(fdist(x.d, P.d) * 1000) / 1000;
    if(P) for(const x of e){
      if(x === P || !x.d) continue;
      // mediana față de reperele rămase aproape de portret (cele deja departe nu trag nici ele în jos pe altele)
      const ds = e.filter(y => y !== x && y.d && (y === P || y.dp <= CONS_MAX)).map(y => fdist(x.d, y.d)).sort((a, z) => a - z), med = ds.length ? ds[Math.floor(ds.length / 2)] : null;
      x.med = med == null ? null : Math.round(med * 1000) / 1000;
      if(x.kind === 'unghi' && (x.ang === 'side' || x.ang === 'side2' || (x.yaw != null && Math.abs(x.yaw) > .3))) continue;   // 10.7: profilul e departe de fața din față prin natura lui
      if(x.okU) continue;   // 14.0: ✓ al tău: nu se mai reface
      const lim = x.kind === 'unghi' ? faceTurnLimit(x.yaw != null && P.yaw != null ? x.yaw - P.yaw : null, x.ang) : CONS_MAX;   // 17.66: aceeași limită ca în fișă; înainte, un unghi putea fi „activ” în fișă și scos aici, pe tăcute
      if(x.dp > lim) x.out = 'departe de portret';
      else if(ds.length >= 3 && med > CONS_MED && x.dp > CLOSE_MAX) x.out = 'diferit de celelalte repere';
    }
    if(c.refsAuto) for(const x of e){
      if(x.kind === 'ref' && !faceSheetScorePass(x.dp)) x.out = `asemănare sub ${FACE_SHEET_MIN_SCORE}% sau nemăsurabilă`;
    }
    // 11.0 (A3): fața medie a reperelor din față, cu scara calibrată pe portret (distanța de la ea + diferența medie față de portret)
    let cen = null, off = 0;
    { const fr = e.filter(x => x.d && !x.out && (x.kind !== 'unghi' || (x.yaw != null && Math.abs(x.yaw) <= .3)));
      if(P && fr.length >= 4){ const L = P.d.length; cen = new Array(L).fill(0); for(const x of fr) for(let i = 0; i < L; i++) cen[i] += x.d[i] / fr.length;
        const ot = fr.filter(x => x !== P); off = Math.max(0, ot.reduce((t, x) => t + fdist(x.d, P.d) - fdist(x.d, cen), 0) / ot.length);
        cen = cen.map(v => Math.round(v * 1e4) / 1e4); off = Math.round(off * 1000) / 1000; } }
    if(c.photo !== portrait || c.sheet !== sheet) return null;
    c.refSet = {k,v:REF_SET_V,portrait,mode:fdModeNow(),e,cen,off,at:Date.now()}; saveChars();
    return c.refSet;
  })();
  refSetBusy.set(job,p);
  try{ return await p; } finally { refSetBusy.delete(job); }
}
// (R1) distanța unei fețe: față de portret (ca înainte) și față de unghiul cel mai potrivit cu capul din poză
function angDist(rs, g, dP){
  if(!rs || !rs.e || S.refAng === 'off') return {d:dP};
  const P = rs.e.find(x => x.kind === 'portret' && x.d), yg = yawOfLm(g.lm);
  let best = {d:dP};
  for(const x of rs.e){
    if(x.out || !x.d || (x.kind !== 'unghi' && x.kind !== 'aproape')) continue;
    if(yg != null && x.yaw != null && P && P.yaw != null && Math.abs(yg - x.yaw) > Math.abs(yg - P.yaw) + .03) continue;   // doar un reper întors cel puțin la fel de aproape ca portretul
    const dd = Math.max(fdist(g.d, x.d) + (x.kind === 'aproape' ? .01 : .02), dP - ANG_GAIN);
    if(dd < best.d) best = {d:dd, via:x.kind === 'aproape' ? 'portretul de aproape' : 'unghiul ' + (SHEET_RO[x.ang] || x.ang)};
  }
  return best;
}
/* ── UI ── */
function drawCloseRef(c, box){
  if(!sheetOn(c)) return;
  const cr = c.closeRef && c.closeRef.k === c.photo ? c.closeRef : null, busy = sheetBusy === c.id;
  let txt, btn = '';
  if(cr && cr.img && !cr.off){ txt = (cr.hd ? 'Făcut clar din portret, unde fața e mică; după el se fac unghiurile. ' : cr.crop ? cr.hdN ? 'Decupaj din portret, mărit: varianta clară n-a ieșit destul de fidelă. ' : 'Decupaj verificat din portretul original. ' : '') + `✅ E reperul de față trimis la toate pozele${cr.d != null ? ' · fața ' + idPct(cr.d) + '% față de portret' : ''}.`; btn = '<button class="btn sm" data-cl="re">↻ Refă</button><button class="btn sm" data-cl="off">✕ Nu-l folosi</button>'; }
  else if(cr && cr.img && cr.off){ txt = 'Oprit de tine: la poze pleacă decupajul din portret.'; btn = '<button class="btn sm" data-cl="on">✓ Folosește-l</button><button class="btn sm" data-cl="re">↻ Refă</button>'; }
  else if(cr && cr.skip){ txt = 'Nu e nevoie: fața e destul de mare în portret.'; btn = '<button class="btn sm" data-cl="re">🔍 Fă-l oricum</button>'; }
  else if(cr && cr.fail){ txt = `N-a ieșit destul de fidel${cr.best != null ? ' (cel mai bun: ' + idPct(cr.best) + '%)' : ''}; la poze pleacă decupajul din portret.`; btn = '<button class="btn sm" data-cl="re">↻ Încearcă din nou</button>'; }
  else { txt = 'Lipsește. Se face o dată din portret (2–4 poze), apoi e reperul de față la toate pozele.'; btn = '<button class="btn sm pri" data-cl="re">🔍 Fă-l acum</button>'; }
  box.insertAdjacentHTML('beforeend', `<div class="faceref" id="pfClose"><div class="fimg">${cr && cr.img ? `<img data-k="${esc(cr.img)}" data-fk="${esc(cr.img)}" alt="">` : '🔍'}</div><div><b>Portretul de aproape</b><small>${busy ? '<span class="spin"></span> Se lucrează la repere…' : esc(txt)}</small><div class="btns">${busy ? '' : btn}</div></div></div>`);
  const el = $('#pfClose'); hydrate(el);
  const im = el.querySelector('img'); if(im) im.onclick = () => viewImg(im.dataset.fk, [im.dataset.fk]);
  el.querySelectorAll('[data-cl]').forEach(b => b.onclick = async () => {
    const a = b.dataset.cl;
    if(a === 'off' || a === 'on'){ c.closeRef.off = a === 'off'; await saveChars(); headCache.clear(); fidRedraw(c, 'pfClose', drawCloseRef); return; }
    b.disabled = true; b.innerHTML = '<span class="spin"></span> Fac portretul…';
    for(let i = 0; i < 240 && sheetBusy; i++) await sleep(500);
    let ok = false;
    try{ ok = await closeGen(c, true); }
    catch(error){ if(profIs(c)) drawPics(c); toast(error.message || 'Portretul nu s-a putut genera.',4000); return; }
    if(profIs(c)) drawPics(c);
    toast(ok ? '🔍 Portretul de aproape e gata și se folosește la toate pozele.' : '🔍 N-a ieșit destul de fidel; rămâne decupajul din portret.', 3500);
  });
}
const REF_KIND_RO = {ref:'poză în plus', aproape:'portretul de aproape', unghi:'unghi din fișă'};
function drawCons(c, box){
  if(!c.photo) return;
  const rs = currentRefSet(c), e = rs ? rs.e.filter(x=>x.kind !== 'portret') : [];
  const out = e.filter(x => x.out), ok = e.filter(x => !x.out && x.dp != null), nf = e.filter(x => x.d === null);
  const name = x => x.kind === 'unghi' ? (SHEET_RO[x.ang] || x.ang) : REF_KIND_RO[x.kind];
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfCons"><b>🤝 Reperele, comparate între ele</b><small>Fiecare reper față de portret și față de celelalte. Ce iese din grup nu mai e folosit nici la poze, nici la măsurare.</small>
    ${!rs ? '<p class="hint"><span class="spin"></span> Se compară în telefon…</p>' : `
    ${out.length ? `<ul class="kitl">${out.map(x => `<li class="warn"><span>⚠️ ${esc(name(x))}</span><small>${esc(x.out)}${Number.isFinite(x.dp) ? ` (${idPct(x.dp)}% față de portret)` : ''}: nefolosit${x.kind === 'unghi' ? '; se reface la „Completează reperele”' : ''}</small></li>`).join('')}</ul>` : ''}
    <div class="fswl">${ok.map(x => `<span class="fsw">✅ ${esc(name(x))} ${idPct(x.dp)}%</span>`).join('')}${nf.map(x => `<span class="fsw">· ${esc(name(x))}: fața nu se măsoară</span>`).join('')}</div>
    ${!e.length ? '<p class="hint">Deocamdată doar portretul. Reperele apar după fișă și după portretul de aproape.</p>' : ''}`}</div>`);
  if(!rs){ const el = $('#pfCons'), go = () => refSet(c).then(result => { if(result) fidRedraw(c,'pfCons',drawCons); }).catch(e => jErr(e,'go'));
    if('IntersectionObserver' in window){ const io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ io.disconnect(); go(); } }); io.observe(el); } else go(); }
}
// (R3) unghiurile din fișă ieșite din grup: scoase și refăcute (o dată pe set de repere)
/* 13.6 (3): unghiurile ⚠️ (sub prag) nu intră în poze, dar rămâneau așa; acum se refac singure, cel mult 4 o dată, fiecare cel mult
   o dată pe săptămână (dacă iese tot slab, rămâne ⚠️ și se reîncearcă peste o săptămână) */
const BSHEET_VIEWS = {'34':'from a three-quarter angle, full body from head to feet, standing naturally', side:'in side view (profile), full body from head to feet, standing naturally', sit:'sitting on a simple chair and facing the camera, the whole body visible from head to feet',
  back:'from behind, full body from head to feet, standing naturally with the back to the camera, the head turned slightly to one side',   // 10.5 (R4)
  lie:'lying on one side on a simple sofa, propped up on one elbow, facing the camera, the whole body visible from head to feet'};
Object.assign(BSHEET_VIEWS, {   // 11.0 (B1–B3)
  waist:'from the waist up in a straight front view, facing the camera, arms relaxed at the sides, the whole torso and shoulders visible',
  waist34:'from the waist up in a three-quarter view, the body turned about 40 degrees, the whole torso and shoulders visible',
  front:'in a straight front view, full body from head to feet, standing upright, arms relaxed at the sides',
  walk:'walking towards the camera, full body from head to feet, a natural stride',
  lean:'leaning with one shoulder against a plain wall, full body from head to feet, relaxed',
  bend:'leaning slightly forward with the hands resting on the knees, facing the camera, full body from head to feet',
  fit:'in a straight front view, full body from head to feet, standing upright, arms slightly away from the body'});
const BSHEET_RO = {'34':'¾', side:'profil', sit:'așezată', back:'din spate', lie:'întinsă', waist:'talie în sus', waist34:'talie în sus ¾', front:'din față', walk:'mergând', lean:'sprijinită', bend:'aplecată', fit:'haine mulate', full:'poza întreagă'};
const BSHEET_NOBODY = new Set(['side', 'lie', 'waist', 'waist34', 'bend']);   // silueta lor nu se compară cu cea în picioare
const BSHEET_TOL = {fit:.2, walk:.15, lean:.15, '34':.16};   // 11.2: la ¾ silueta se scurtează firesc   // hainele mulate / mersul schimbă puțin silueta măsurată
const BSHEET_CLOTH = {fit:'wearing a plain fitted grey tank top and black full-length leggings instead of the original clothes (the clothes are the only change), so the true body shape and proportions are clearly visible'};
const bsheetOf = c => c && c.photoFull && c.bsheet && c.bsheet.k === c.photoFull ? c.bsheet.v || [] : [];
const bsheetMiss = c => wantBody(c).filter(p => !bsheetOf(c).some(x => x.pose === p));
const bsheetTried = (c, pose) => { const t = c.bsheetTry; if(!t || t.k !== c.photoFull) return false; const at = t.p ? t.p[pose] : ((t.n || '').split(',').includes(pose) ? t.at : 0); return !!at && Date.now() - at < 7 * 864e5 && at > (c.bodyRev ? c.bodyRev.at || 0 : 0); };   // 11.2: încercările de dinaintea corpului nou nu contează
// 10.5 (R4): forțat = toată fișa; altfel doar pozițiile lipsă (cele bune rămân); 3 încercări pe poziție, rămâne cea mai apropiată ca siluetă
async function bsheetGen(c, force, onStep, o = {}){
  const report = o.report;
  const localImport = !!o.imports;
  if(!(localImport || o.recoverOnly ? referenceImportOn(c) : sheetOn(c)) || !c.photoFull || sheetBusy || looksYoung(c)) return false;   // 9.94 (D)
  const all = wantBody(c), have = bsheetOf(c), want = (o.only ? o.only.filter(x => BSHEET_VIEWS[x]) : force ? all.slice() : [...new Set([...bsheetMiss(c), ...bsheetStale(c)])].filter(x => !bsheetTried(c, x)));   // 11.2: ✕ pe o poziție; pozițiile făcute pentru alt corp   // 10.7: pe poziție
  if(!want.length) return false;
  prioSort(want, BSHEET_PRIO);   // 11.1 (V6)
  const mdl = rwFor('ancorat') ? 'ancorat' : (S.wkChat || 'ancorat');
  let sl = false; if(!o.coverage){ const afford = referenceCapacity(mdl);   // 11.0: cât permite plafonul de azi
    while(want.length && (o.redo ? 1 : want.length * 2 + 1) > afford){ want.pop(); sl = true; } }
  if(!want.length) return false;   // nu consumă ultima parte din plafon
  const k0 = c.photoFull, portrait = c.photo, bv = bodyVer(c);
  sheetBusy = c.id; keepAwake(true);
  try{
    if(!o.redo && !o.coverage){
      const oldTry = c.bsheetTry;
      const pp = oldTry?.k === k0 ? {...oldTry.p} : {};
      for(const x of want) pp[x] = Date.now();
      const attempt = {k:k0,at:Date.now(),n:want.join(','),p:pp};
      c.bsheetTry = attempt;
      try{ await saveChars(); }
      catch(e){ if(c.bsheetTry === attempt) c.bsheetTry = oldTry; throw e; }
    }
    const base = await DB.get(k0);
    if(!base){ if(report) for(const pose of want) report[pose] = {status:'poza întreagă nu poate fi citită'}; return false; }
    const crs = localImport || o.coverage ? null : closeOf(c);
    const [ref, cr] = await Promise.all([refBodySig(c).catch(e => (jErr(e,'bsheetGen'),null)),
      !localImport && o.coverage && !o.recoverOnly && portrait && portrait !== k0
        ? DB.get(portrait).then(b=>b ? canonicalSceneHead(c,b,null,{k:'mid'},0,true) : null).catch(e => (jErr(e,'bsheetGen'),null))
        : crs ? DB.get(crs.img).catch(e => (jErr(e,'bsheetGen'),null)) : null]);
    const out = [];
    let doneN = 0, originalPose; refProg.lbl = 'corpul'; refProg.i = 0; refProg.n = want.length;
    const one = async pose => {   // 11.1 (V1, V2)
      if(c.photoFull !== k0 || c.photo !== portrait || bodyVer(c) !== bv) return;
      const vw = BSHEET_VIEWS[pose];
      if(onStep) onStep(pose, doneN);
      const scene = `Edit this exact photo: the same person photographed ${vw}. Keep exactly the same person: the same face, the same body (build, weight and proportions), ${BSHEET_CLOTH[pose] ? 'the same hairstyle; ' + BSHEET_CLOTH[pose] : 'the same clothes and hairstyle'}. Plain neutral background, even soft light.${exHair(c)} ${STIL_TAG.photo}${exFix(c, 'body', pose)}`;
      const p = scene + referenceEyeArea('image 1');
      const p2 = cr ? scene + ' Take the face and hair from portrait image 2, and the body proportions and clothes from image 1.' + referenceEyeArea('portrait image 2') : p;
      const noFace = pose === 'side' || pose === 'back', noBody = BSHEET_NOBODY.has(pose), tol = BSHEET_TOL[pose] || BODY_SHEET_OK;   // 11.0
      const previous = have.find(x => x.pose === pose);
      const comparable = (previous?.bv || 0) === bodyVer(c);
      const refresh = refreshExistingReference(force, o, previous, bodyVer(c)) && (noBody || previous.bd != null && previous.bd <= tol);
      const journaled = o.coverage && !localImport;
      const settings = {model:mdl, size:REF_BODY_SIZE, force:cr ? {two:true} : {two:false, px:1024}, px1:1024, px2:768, p1:p, quiet:true, why:'profil', signal:o.signal};
      let keep = null, loose = null, weak = null, stop = false, reason = '', gotAny = false, measured = false, wrongPose = false, comparablePose = false, jobs = [], source;
      const fresh = {n:0, max:o.coverage && !localImport && !o.recoverOnly ? refBudget(c, 'body:' + pose, o) : 0};   // 17.66
      const BT = o.coverage ? 1 : o.redo ? REFERENCE_REDO_MAX : refresh ? 1 : 3;
      for(let t = 0; t < BT && !stop; ){
        const count = o.redo ? Math.min(redoReferenceBatch(t),referenceCapacity(mdl)) : t === 0 ? Math.min(BT, o.firstPass ? 1 : 2) : BT - t;
        if(!journaled && count <= 0) break;
        let bs, charged = true;
        try{
          if(localImport){ const b = o.imports.get(pose); bs = b ? [b] : []; charged = false; }
          else if(journaled){
            const local = pose === 'front' || pose === 'sit' ? async()=>{
              originalPose ||= referenceBodyPose(base).catch(e => (jErr(e,'one'),''));
              return await originalPose === 'body:' + pose ? {image:base,source:'din poza de corp aprobată'} : null;
            } : null;
            const result = await referenceImages(c,'body',pose,[p2,base,cr,settings],{...o,capacity:()=>referenceSheetCapacity(mdl,settings.size),local});
            bs = result.images; jobs = result.jobs || []; source = result.source; charged = result.fresh; reason = result.reason || ''; if(charged && bs.length) fresh.n++;
          }
          else bs = await genMany(p2,base,cr,settings,count);
        }catch(e){ reason = String(e.message || e); if(journaled || o.redo || t) break; t++; continue; }
        t += Math.max(1, bs.length);
        for(;;){ for(let b of bs){
          gotAny = true;
          if(charged) addUsage(c.id, imgPrice(), 'img', null, 'fisa');
          try{ if(!localImport && b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'one');}
          if(await bodySheetWrongPosture(pose,b)){ wrongPose = true; continue; }
          comparablePose = true;
          const [{d:fd}, sig] = await Promise.all([localFace(b,c).catch(_je => (jErr(_je,'one'),({d:null}))), noBody ? null : measuredBody(b).catch(e => (jErr(e,'one'),null))]);
          const bd = sig && ref ? bodyDist2(sig, ref) : null;
          if(fd != null) measured = true;
          const faceOk = fd == null ? noFace : fd < .55, bodyOk = noBody || (bd != null && bd <= tol);
          if(faceOk && !noBody && (!weak || (bd ?? 9) < (weak.bd ?? 9))) weak = {pose, b, bd:bd == null ? null : Math.round(bd * 1000) / 1000, sig, sc:9, weak:true};   // 11.2: ultima rezervă
          if(faceOk && !noBody && bd != null && bd <= BODY_SHEET_LOOSE && (!loose || bd < loose.bd)) loose = {pose, b, bd:Math.round(bd * 1000) / 1000, sig, sc:bd};   // 10.9: rezerva, dacă poziția lipsește cu totul
          if(!faceOk || !bodyOk){
            reason = !faceOk ? (fd == null ? 'față nemăsurabilă' : 'fața diferă de referință') : bd == null ? 'siluetă nemăsurabilă' : `silueta depășește toleranța (${bd.toFixed(3)} / ${tol.toFixed(3)})`;
            continue;
          }
          const sc = (bd ?? .06) + (fd ?? .4) * .2;
          const candidate = {pose, b, bd:bd == null ? null : Math.round(bd * 1000) / 1000, sig, sc};
          if(o.redo && !o.replace && !redoReferenceAccept(candidate,previous,comparable,'bd')){ reason = 'Reperul salvat are scorul de siluetă mai bun.'; continue; }
          if(!keep || sc < keep.sc) keep = candidate;
          if(o.redo || noBody || (bd != null && bd <= tol * .6)) stop = true;   // destul de aproape: nu mai plătește alte încercări
        }
          // 17.66: o poziție respinsă se cere din nou, nu se verifică iar aceeași poză
          if(!journaled || keep || fresh.n >= fresh.max || !(bs.length || reason === 'încercat deja') || o.signal && o.signal.aborted) break; if(referenceCapacity(mdl) < 1){ reason = 'plafon'; break; }
          if(jobs.length) await finishReferenceJobs(jobs, 'respins'); let r; try{ r = await referenceImages(c, 'body', pose, [p2 + (wrongPose && !comparablePose ? ' The position is unmistakable: ' + vw + '.' : ''), base, cr, settings], {...o, capacity:() => referenceSheetCapacity(mdl, settings.size), local:null, retry:true, replace:true}); }catch(e){ reason = String(e.message || e); break; }
          bs = r.images; jobs = r.jobs || []; charged = r.fresh; if(!bs.length){ reason = r.reason || reason; break; } fresh.n++; }
        if(fresh.n) refSpend(c, 'body:' + pose, fresh.n);
      }
      if(!o.redo && !keep && loose && (!previous || previous.weak)) keep = loose;
      if(!o.redo && !keep && weak && !have.some(x => x.pose === pose)) keep = weak;
      if(!comparablePose && wrongPose) reason = 'poziție diferită';
      if(!gotAny && previous?.wrongPose && reason === 'fără cerere recuperabilă') reason = 'poziție diferită în reperul salvat';
      { const h0 = have.find(x => x.pose === pose); if(!keep && o.redo && !o.replace && h0 && h0.weak){ const nb = loose || weak; if(nb && (h0.bd == null || (nb.bd != null && nb.bd < h0.bd))) keep = {...nb, weak:true}; } if(o.redo) redoInfo = {pose,best:keep?.bd ?? null,old:h0?.bd ?? null,reason}; }
      if(keep && noBody) keep.bd = null;   // întinsă / profil: silueta nu se compară (afișa 0%)
      if(keep) out.push({...keep,jobs});
      if(report) report[pose] = {status:keep ? 'verificat, încă nesalvat' : reason || (gotAny ? measured ? 'respins la verificare' : 'față nemăsurabilă' : 'fără imagini'),received:gotAny, ...(source ? {source} : {})};
      doneN++; refProg.i = doneN;
    };
    if(o.coverage){ for(const pose of want){ await one(pose); o.onChecked?.(pose); } }
    else await pool(want, sheetPar(), one);
    if(c.photoFull !== k0 || c.photo !== portrait || bodyVer(c) !== bv || !charById(c.id)) return false;
    // 10.9: o poziție veche rămâne până iese una nouă mai bună (înainte, „Refă fișa” le scotea pe toate)
    for(let i = out.length - 1; i >= 0; i--){ const x = out[i], h = have.find(y => y.pose === x.pose); if(h && ((x.weak && !h.weak) || (x.weak && h.weak && h.bd != null && x.bd != null && x.bd >= h.bd) || (!o.redo && (h.bv || 0) === bodyVer(c) && !h.weak && h.bd != null && x.bd != null && x.bd > h.bd))){
      out.splice(i,1);
      if(report) report[x.pose].status = 'reperul anterior a trecut mai bine verificarea';
      if(x.jobs.length) await finishReferenceJobs(x.jobs,'reperul anterior a trecut mai bine verificarea');
    } }
    if(!out.length) return false;
    let saved = 0, saveError;
    for(const candidate of out){
      const previous = c.bsheet, rows = bsheetOf(c), old = rows.find(x=>x.pose === candidate.pose);
      let key, next;
      try{
        key = await saveImg(candidate.b);
        if(c.photoFull !== k0 || c.photo !== portrait || bodyVer(c) !== bv || !charById(c.id) || c.bsheet !== previous) throw Error('Reperul de corp s-a schimbat în timpul refacerii.');
        const v = rows.filter(x=>x !== old);
        v.push({pose:candidate.pose,k:key,bd:candidate.bd,sig:candidate.sig,bv,poseV:1,...(candidate.weak ? {weak:true} : {})});
        v.sort((a,b)=>all.indexOf(a.pose)-all.indexOf(b.pose));
        next = {k:k0,v,at:Date.now()};
        c.bsheet = next;
        await saveChars();
      }catch(error){
        if(next && c.bsheet === next) c.bsheet = previous;
        if(key) await delImg(key).catch(e => jErr(e,'bsheetGen'));
        saveError = error;
        if(report) report[candidate.pose].status = 'eroare de salvare';
        continue;
      }
      saved++;
      if(candidate.jobs.length) await finishReferenceJobs(candidate.jobs,candidate.weak ? 'salvat ca rezervă' : 'salvat');
      if(report) report[candidate.pose].status = candidate.weak ? 'salvat ca rezervă' : 'salvat';
      if(old?.k && old.k !== key) delImg(old.k).catch(e => jErr(e,'bsheetGen'));
    }
    if(saveError) throw Error((saved ? 'Poziții de corp salvate: ' + saved + '. ' : '') + 'Salvarea fișei de corp a întâmpinat o eroare: ' + saveError.message);
    return saved > 0;
  } finally { sheetBusy = null; keepAwake(false); refProg.n = 0; }
}
const BODY_SHEET_STANDING = new Set(['34','side','back','front','walk','lean','fit']);
function bodySheetExpectedPosture(pose){
  return pose === 'sit' ? 'sitting' : pose === 'lie' ? 'lying' : BODY_SHEET_STANDING.has(pose) ? 'standing' : null;
}
async function bodySheetWrongPosture(pose,blob){
  const expected = bodySheetExpectedPosture(pose);
  if(!expected) return false;
  const observed = (await postureOf(blob).catch(e => (jErr(e,'bodySheetWrongPosture'),null)))?.k;
  return !!observed && observed !== expected;
}
async function recheckBodySheet(c){
  const sheet = c.bsheet, portrait = c.photo, body = c.photoFull, version = bodyVer(c);
  if(!sheet || sheet.k !== body || looksYoung(c) || !sheet.v?.some(row=>!row.poseV && bodySheetExpectedPosture(row.pose))) return false;
  const snapshot = sheet.v.map(row=>({...row})), rows = [];
  for(const row of snapshot){
    if(!row.poseV && bodySheetExpectedPosture(row.pose)){
      const b = await DB.get(row.k);
      if(b && await bodySheetWrongPosture(row.pose,b)) Object.assign(row,{wrongPose:true,weak:true});
      row.poseV = 1;
    }
    rows.push(row);
  }
  if(c.bsheet !== sheet || c.photo !== portrait || c.photoFull !== body || bodyVer(c) !== version || sheet.v.length !== snapshot.length ||
    sheet.v.some((row,i)=>row.k !== snapshot[i].k || row.pose !== snapshot[i].pose || row.okU !== snapshot[i].okU)) return false;
  const next = {...sheet,v:rows};
  c.bsheet = next;
  try{ await saveChars(); }
  catch(error){ if(c.bsheet === next) c.bsheet = sheet; throw error; }
  return true;
}
// poza de corp potrivită scenei: așezată, din profil, ¾ sau poza întreagă (toată silueta, încadrată fără tăieturi)
function bodyPoseOf(shot){
  const t = String(shot || '').toLowerCase();
  if(/\b(lying|lies|laying|reclining|stretched out|on (her|his) (back|side|stomach|belly))\b/.test(t)) return 'lie';   // 10.5 (R4)
  if(/\b(from behind|back view|seen from the back|from the back|back to the camera|walking away)\b/.test(t)) return 'back';
  if(/\bselfie\b/.test(t) && !/\b(mirror|full[- ]body|full[- ]length|head to (toe|feet))\b/.test(t)) return /\b(three-quarter|turned)\b/.test(t) ? 'waist34' : 'waist';   // 11.0 (B1): selfie = de la talie în sus
  if(/\b(leggings|yoga|gym|workout|tank top|athletic|fitted|tight)\b/.test(t)) return 'fit';   // 11.0 (B3)
  if(/\b(walking|walks|strolling)\b/.test(t)) return 'walk';   // 11.0 (B2)
  if(/\bleaning (against|on) (a |the )?(wall|door|counter|railing|car|doorframe)\b/.test(t)) return 'lean';
  if(/\b(bending|bent over|leaning forward)\b/.test(t)) return 'bend';
  if(/\b(sitting|seated|sits|sat|on the (couch|sofa|chair|bed|bench|floor|stool|armchair)|at the (table|desk|bar))\b/.test(t)) return 'sit';
  if(/\b(side view|in profile|from the side)\b/.test(t)) return 'side';
  if(/\b(three-quarter|mirror)\b/.test(t)) return '34';
  return 'full';
}
/* 13.6 (1): în reperele de corp capul e estompat (MoveNet găsește nasul, ochii, urechile), ca generatorul să nu ia fața de acolo:
   poza întreagă poate avea altă față decât portretul, iar amestecul se vedea în pozele de corp. */
const HH_CACHE = new Map();
async function headHide(blob, key){
  if(!blob) return blob; if(key && HH_CACHE.has(key)) return HH_CACHE.get(key);
  let out = blob; const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, kp = await crPose(im);
    const ok = i => kp && kp[i] && kp[i][2] >= .25, hs = [0, 1, 2, 3, 4].filter(ok);
    if(hs.length >= 2){
      const cx = hs.reduce((a, i) => a + kp[i][0], 0) / hs.length, cy = hs.reduce((a, i) => a + kp[i][1], 0) / hs.length;
      let r = 0; for(const i of hs) for(const j of hs) r = Math.max(r, Math.hypot(kp[i][0] - kp[j][0], kp[i][1] - kp[j][1]));
      const sh = ok(5) && ok(6) ? Math.hypot(kp[5][0] - kp[6][0], kp[5][1] - kp[6][1]) : 0;
      r = Math.max(r, sh * .4, Math.min(W, H) * .035);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      g.save(); g.beginPath(); g.ellipse(cx, cy - r * .3, r * 1.2, r * 1.6, 0, 0, Math.PI * 2); g.clip();
      g.filter = `blur(${Math.max(8, Math.round(r * .55))}px)`; g.drawImage(im, 0, 0); g.drawImage(cv, 0, 0); g.restore(); g.filter = 'none';
      out = await new Promise(res => cv.toBlob(res, 'image/jpeg', .92)) || blob;
    }
  }catch(e){jErr(e,'headHide'); out = blob; } finally { URL.revokeObjectURL(u); }
  if(key){ HH_CACHE.set(key, out); if(HH_CACHE.size > 40) HH_CACHE.delete(HH_CACHE.keys().next().value); }
  return out;
}
function chatBodyKey(c){
  return c.photo && c.chatBodyPortrait === c.photo ? c.photo : c.photoFull || '';
}
async function chatBodyReference(c, opt){
  if(Object.hasOwn(opt,'chatBodyRef')) return opt.chatBodyRef;
  if(!opt.usePortraitBody){
    const ref = await viBodyFallback(c);
    return ref ? {...ref,pose:'full',source:ref.k === c.photoFull ? 'full' : 'approved'} : null;
  }
  const k = c.photo, b = k ? await DB.get(k).catch(e => (jErr(e,'chatBodyReference'),null)) : null;
  return b ? {k,b,pose:'full',source:'portrait'} : null;
}
const legacyBodyInputChecks = new Map();
async function chatBodyInputCheck(c, ref){
  if(c.bodyInputCheck && c.bodyInputCheck.k === ref.k) return c.bodyInputCheck;
  if(!legacyBodyInputChecks.has(ref.k)){
    legacyBodyInputChecks.set(ref.k, bodyInPhoto(ref.b));
    if(legacyBodyInputChecks.size > 24) legacyBodyInputChecks.delete(legacyBodyInputChecks.keys().next().value);
  }
  return legacyBodyInputChecks.get(ref.k);
}
function chatBodyFrame(shot,opt){
  return opt.composition === 'solo-full' ? 'full' : opt.faceOnly ? 'close' : framingOf(shot).k;
}
function chatBodyPoses(shot,opt,frame){
  const pose = bodyPoseOf(shot), posture = opt.posture || postureFromText(shot);
  if(posture === 'sitting') return ['sit'];
  if(posture === 'lying') return ['lie'];
  if(posture === 'kneeling') return [];
  if(pose === 'walk') return ['walk','front'];
  if(pose === 'full') return posture === 'standing' || frame === 'full' ? ['front','34','walk','lean'] : [];   // 17.58: orice reper în picioare e bun, nu doar cel din față
  if(frame === 'full' && (pose === 'waist' || pose === 'waist34')) return [pose === 'waist34' ? '34' : 'front'];
  return [pose];
}
async function selectChatBodyReference(c,shot,opt){
  if((opt.requestedExposure || exposureMode(shot)) !== 'clothed' || (c.stil || 'photo') !== 'photo') return chatBodyReference(c,opt);
  const frame = chatBodyFrame(shot,opt);
  if(!opt.faceOnly && !framingOf(shot).faceOnly && !(c.chatBodyPortrait === c.photo) && profileBodyWins(c,frame)){   // 17.27: poza de profil e reperul principal al corpului
    const b = await DB.get(c.photo).catch(e => (jErr(e,'selectChatBodyReference'),null));
    if(b) return {k:c.photo,b,pose:'full',source:'profile'};
  }
  if(frame === 'close') return null;
  if(opt.usePortraitBody || looksYoung(c)) return chatBodyReference(c,opt);
  const rows = bsheetOf(c).filter(r => r.k && !r.weak && r.approved !== false && (r.bv || 0) === bodyVer(c));
  if(rows.length){
    for(const pose of chatBodyPoses(shot,opt,frame)){
      const row = rows.find(r => r.pose === pose);
      if(!row) continue;
      const b = await DB.get(row.k).catch(e => (jErr(e,'selectChatBodyReference'),null));
      if(!b || !bsheetOf(c).includes(row) || (row.bv || 0) !== bodyVer(c)) continue;
      const ref = {k:row.k,b,pose,source:'sheet'};
      const check = await chatBodyInputCheck(c,ref);
      if(frame === 'full' && check.body && !check.full) continue;
      if(check.pose === 'sitting' && !['sit','waist','waist34'].includes(pose)) continue;
      if(pose === 'sit' && check.pose && check.pose !== 'sitting') continue;
      if(bsheetOf(c).includes(row) && (row.bv || 0) === bodyVer(c)) return ref;
    }
  }
  return chatBodyReference(c,opt);
}
async function chatBodyReferenceForReview(d){
  if(!d || !Object.hasOwn(d,'chatBodyRef')) return {};
  if(!d.chatBodyRef) return {chatBodyRef:null};
  const b = await DB.get(d.chatBodyRef.k).catch(e => (jErr(e,'chatBodyReferenceForReview'),null));
  if(!b) throw Error('Reperul de corp al acestei fotografii nu mai este disponibil.');
  return {chatBodyRef:{...d.chatBodyRef,b}};
}
function chatBodyRefLabel(ref){
  if(!ref) return 'fără reper de corp';
  if(ref.seated) return 'reper așezat, doar pentru proporții';
  if(ref.source === 'sheet') return 'fișa de corp · ' + (BSHEET_RO[ref.pose] || ref.pose);
  if(ref.source === 'portrait') return 'portret';
  if(ref.source === 'profile') return 'poza de profil (reperul principal)';
  return ref.source === 'approved' ? 'reper de corp aprobat' : 'poza întreagă';
}
/* 17.58: singurul reper de corp e așezat, iar cadrul cere personajul în picioare. Înainte, poza se oprea și te trimitea să cauți altă fotografie.
   Acum se face pe loc reperul „din față”, în picioare (o singură încercare pe poza asta), cu verificările lui obișnuite. Dacă nu iese, poza se
   face cu reperul așezat, folosit doar pentru proporții (cererea spune deja să nu-i copieze poziția). Doar la pozele îmbrăcate. */
async function standingBody(c, shot, signal, opt){
  const clothed = (opt.requestedExposure || exposureMode(shot)) === 'clothed' && (c.stil || 'photo') === 'photo', standing = (opt.posture || postureFromText(shot)) === 'standing', ref = opt.chatBodyRef;
  if(!clothed || !standing || !ref || ref.source === 'profile' || chatBodyFrame(shot,opt) !== 'full' || looksYoung(c)) return opt;
  const check = c.bodyInputCheck?.k === ref.k ? c.bodyInputCheck : await chatBodyInputCheck(c,ref); if(check?.pose !== 'sitting' || check.body && !check.full) return opt;
  const key = kitKey(c) + '|' + bodyVer(c);
  if(c.standTry !== key && c.photoFull && sheetOn(c) && !sheetBusy && !opt.usePortraitBody){
    c.standTry = key; pstage(signal, '🧍 Pregătesc reperul în picioare', 12);
    try{
      if(await bsheetGen(c, false, null, {only:['front'],redo:true,replace:true,coverage:true,retry:true,signal})){ const next = await selectChatBodyReference(c,shot,opt); if(next && next.source === 'sheet') return {...opt,chatBodyRef:next}; }
    }catch(e){ if(stopPhotoRetry(e)){ delete c.standTry; throw e; } jErr(e,'standingBody'); }
  }
  return {...opt,chatBodyRef:{...ref,seated:true}};
}
async function requireChatBodyReference(c, shot, opt){
  if(chatBodyFrame(shot,opt) !== 'full' || opt.chatBodyRef?.source === 'profile') return;
  const fail = message => Object.assign(new Error(message), {photoKind:'local'});
  const addBody = 'Adaugă în fișa personajului o fotografie din cap până la pantofi.';
  const ref = await chatBodyReference(c, opt);
  if(!ref) throw fail('Lipsește reperul de corp pentru acest cadru. ' + addBody);
  const standing = (opt.posture || postureFromText(shot)) === 'standing';
  let check = c.bodyInputCheck?.k === ref.k ? c.bodyInputCheck : null;
  if(!check && (standing || opt.usePortraitBody || ref.source === 'sheet')) check = await chatBodyInputCheck(c,ref);
  if(check?.body && !check.full) throw fail('Reperul nu confirmă corpul întreg. ' + addBody);
  if(standing && check?.pose === 'sitting' && !opt.chatBodyRef?.seated) throw fail('Reperul de corp este așezat. Pentru acest cadru, adaugă în fișa personajului o poză din cap până la pantofi, în picioare.');
}
async function bodyRefFor(c, shot, opt = {}){
  const primary = opt.sceneWardrobe ? chatBodyKey(c) : c.photoFull;
  if(looksYoung(c)) return null;
  const dressed = (opt.requestedExposure || exposureMode(shot)) === 'clothed' && (c.stil || 'photo') === 'photo';
  if(dressed && (opt.chatIdentity ? opt.chatBodyRef?.source === 'profile' || !Object.hasOwn(opt,'chatBodyRef') && profileBodyWins(c,framingOf(shot).k) : profileBodyWins(c,framingOf(shot).k))){ const p = await profileBodyRef(c); if(p) return p; }   // 17.27
  if(opt.chatIdentity){
    const ref = await chatBodyReference(c,opt);
    if(ref && dressed){ const raw = await bodyOnNeutral(ref.b,'n:'+ref.k); return {blob:await headHide(raw,'hn:'+ref.k),raw,pose:ref.pose || 'full',full2:null}; }
    return ref ? {blob:await headHide(await wholeRef(ref.b),'chat-body:'+ref.k),pose:ref.pose || 'full',full2:null} : null;
  }
  if(!primary && rwFor('ancorat')){const r=await viBodyFallback(c);if(r)return {blob:await headHide(await wholeRef(r.b),'vi-body:'+r.k),pose:'full',full2:null};}
  if(!primary) return null;
  if(opt.sceneWardrobe && (primary === c.photo || c.fullOwn)){
    const original = await DB.get(primary).catch(e => (jErr(e,'bodyRefFor'),null));
    if(original) return {blob:await headHide(await wholeRef(original), 'chat-body:' + primary), pose:'full', full2:null};
    if(primary === c.photo) return null;
  }   // 9.94 (D)
  const want = bodyPoseOf(shot), bs = bsheetOf(c).filter(x => x.pose === want && !x.wrongPose && !x.exBad), pick = want === 'full' ? null : bs.find(x => !x.weak) || (S.bodyWeak !== 'off' ? bs[0] : null);   // 14.0 (4): ⚠️ la corp = măsurătoare între poziții diferite, nu un corp greșit
  let k = pick ? pick.k : c.photoFull, b = await DB.get(k).catch(e => (jErr(e,'bodyRefFor'),null));
  if(!b && k !== c.photoFull){ k = c.photoFull; b = await DB.get(k).catch(e => (jErr(e,'bodyRefFor'),null)); }
  if(!b && rwFor('ancorat')){const r=await viBodyFallback(c);if(r)return {blob:await headHide(await wholeRef(r.b),'vi-body:'+r.k),pose:'full',full2:null};}
  if(!b) return null;
  let full2 = null; if(pick && k === pick.k){ const fb = await DB.get(c.photoFull).catch(e => (jErr(e,'bodyRefFor'),null)); if(fb) full2 = (await personCrop(fb, c.photoFull)) || await wholeRef(fb); }   // 9.89 (b): și poza întreagă, pentru proporții
  return {blob:await headHide((await personCrop(b, k)) || await wholeRef(b), 'hb:' + k), pose:pick && k === pick.k ? pick.pose : 'full', full2:full2 ? await headHide(full2, 'hf:' + c.photoFull) : null};   // 9.86: decupat pe siluetă; 13.6: capul estompat
}
const BODY_SHEET_OK = .12, BODY_SHEET_LOOSE = .16;   // 10.9: rezerva, doar când poziția ar lipsi
// distanța siluetelor (9.85): se compară doar ce e comparabil; null = nu se poate spune
function bodyDist2(a, b){
  if(!a || !b) return null;
  if(!a.w || !b.w) return bodyDist(a, b);
  let t = 0, n = 0; const ds = []; const add = (x, y, wg, fl = .2) => { if(!(x > 0) || !(y > 0) || !wg) return; const d = Math.abs(x - y) / Math.max(fl, y); t += d * wg; n += wg; if(wg >= .5) ds.push(d); };
  const same = !!a.sit === !!b.sit && Math.abs((a.yaw || 0) - (b.yaw || 0)) < .25;
  if(same){ a.w.forEach((x, i) => add(x, b.w[i], i >= 5 && (a.sit || b.sit) ? 0 : 1)); add(a.sw, b.sw, .6); if(a.hd && b.hd) add(a.hd, b.hd, .3, .15); }
  else { add(a.w[2], b.w[2], .4); add(a.w[3], b.w[3], .4); }   // alt unghi: doar talia, cu greutate mică
  if(!a.sit && !b.sit) add(a.leg, b.leg, .8);
  if(!n) return null;
  const top = ds.sort((x, y) => y - x).slice(0, 2), tp = top.length ? top.reduce((m, x) => m + x, 0) / top.length : 0;
  return .6 * t / n + .4 * tp;   // media + cele mai mari 2 diferențe: o talie sau niște picioare diferite nu se mai pierd în medie
}
async function refBodySigs(c){
  const full = await refBodySig(c);
  const out = full ? [{pose:'full', sig:full}] : [];
  for(const x of bsheetOf(c).filter(x => !x.weak && !['waist', 'waist34', 'bend'].includes(x.pose))){   // 11.0: talia în sus / aplecată nu sunt siluete întregi
    if(x.sigMeasure !== 2 || (x.sig === null && x.sigV !== APP_VER)){ const b = await DB.get(x.k).catch(e => (jErr(e,'refBodySigs'),null)); x.sig = b ? await bodySig(b).catch(e => (jErr(e,'refBodySigs'),null)) : null; x.sigV = APP_VER; x.sigMeasure = 2; saveChars(); }   // 10.3
    if(x.sig) out.push({pose:x.pose, sig:x.sig});
  }
  return out;
}
// cea mai apropiată referință cu același fel de poză (în picioare / așezată, din față / întoarsă)
async function photoBodySigs(c, opt = {}){
  if(opt.chatIdentity){
    const reference = await chatBodyReference(c,opt);
    const sig = reference && !reference.seated ? await measuredBody(reference.b) : null;
    return sig ? [{pose:reference.pose || 'full',sig}] : [];
  }
  if(!opt.usePortraitBody) return refBodySigs(c);
  const key = c.photo, blob = key ? await DB.get(key).catch(e => (jErr(e,'photoBodySigs'),null)) : null;
  const sig = blob ? await measuredBody(blob) : null;
  return sig && c.photo === key ? [{pose:'full',sig}] : [];
}
async function bodyMatch(c, sig, refs, comparableOnly = false){
  refs = refs || await refBodySigs(c); if(!sig || !refs.length) return null;
  let best = null; for(const r of refs){
    if(comparableOnly && (!sig.w || !r.sig?.w || !!sig.sit !== !!r.sig.sit || Math.abs((sig.yaw || 0) - (r.sig.yaw || 0)) >= .25)) continue;
    const d = bodyDist2(sig, r.sig); if(d != null && (best == null || d < best)) best = d; }
  return best;
}
const bodyGate = c => bodyMax(c) + .05;   // (6) garanția: peste asta, poza se reface o dată
const bodyPct = d => d == null ? null : Math.max(0, Math.round(100 - d * 250));
/* ═════════ 9.86 ═════════
   VITEZA: (a) schițele într-o singură cerere Runware (reperele urcă o dată, nu de 4 ori); (b) JPG în loc de PNG (de ~5 ori mai puțin de
   descărcat); (c) verificarea cu Claude se sare când fața, corpul și scena sunt deja măsurate ca bune; (d) compararea scenei între schițe
   doar când contează; (e) retușul feței doar când fața chiar e departe; (f) modelele din telefon se încarcă din timp, la deschiderea
   conversației; (g) cronometru pe fiecare pas, în „🔍 De ce arată așa”.
   CORPUL: reperul de corp decupat pe siluetă (corpul ocupă tot reperul, nu un sfert din el), la 768 px; dacă în nicio schiță corpul
   nu trece, încă o tură de schițe cu corectura de corp, înainte de poza mare. */
const tmOn = opt => opt && opt.tm && opt.tm.s;
function tmAdd(opt, k, t0){ if(tmOn(opt)) opt.tm.s[k] = (opt.tm.s[k] || 0) + (performance.now() - t0); }   // ms
const FACE_RET = .36, FACE_RET2 = .38;
// 13.7 (3): retușul pornește mai devreme (0,33; a doua trecere 0,35). opt.idLeg = pragurile din 13.6, pentru 🧪 testul de identitate
const ARC_TGT = .62;   // 14.0: ținta ArcFace (asemănare); distanța = 1 − asemănare
const fRet = (opt = {}) => opt.idLeg ? FACE_RET : fdModeNow() === 'a' ? 1 - ARC_TGT : .33, fRet2 = (opt = {}) => opt.idLeg ? FACE_RET2 : fdModeNow() === 'a' ? 1 - ARC_TGT : .35;   // 10.9: a doua trecere de retuș (sub 0,38 ≈ 95%)   // retușul feței: doar peste pragul ăsta (9.94: 0,36, mai strict)
// reperul de corp: doar persoana (după segmentare), cu o margine mică, centrată pe pătrat; în memorie, pe poză
const bodyCropCache = new Map();
async function personCrop(blob, key){
  if(key && bodyCropCache.has(key)) return bodyCropCache.get(key);
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, m = await segMask(im);
    let x0 = 256, y0 = 256, x1 = -1, y1 = -1;
    for(let y = 0; y < 256; y++) for(let x = 0; x < 256; x++) if(m[y * 256 + x] >= .5){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
    if(x1 < 0 || (x1 - x0) * (y1 - y0) < 256 * 256 * .03) return null;   // nicio persoană clară
    const px = (x1 - x0) * .06 + 2, py = (y1 - y0) * .04 + 2;
    const bx = Math.max(0, (x0 - px) / 256 * W), by = Math.max(0, (y0 - py) / 256 * H), bw = Math.min(W, (x1 + px) / 256 * W) - bx, bh = Math.min(H, (y1 + py) / 256 * H) - by;
    const K = 768, s = K / Math.max(bw, bh), cv = document.createElement('canvas'); cv.width = cv.height = K;
    const g = cv.getContext('2d'); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, K, K);
    g.drawImage(im, bx, by, bw, bh, (K - bw * s) / 2, (K - bh * s) / 2, bw * s, bh * s);
    const out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
    if(key){ bodyCropCache.set(key, out); if(bodyCropCache.size > 12) bodyCropCache.delete(bodyCropCache.keys().next().value); }
    return out;
  }catch(e){jErr(e,'personCrop'); return null; } finally { URL.revokeObjectURL(u); }
}
// (f) la deschiderea conversației: modelele din telefon și măsurătorile personajului, din timp (o dată)
const warmDone = new Set();   // 9.89: și calibrarea corpului (bodyNoise)
function photoWarm(c){
  if(!c || !c.photo || S.imgProv !== 'runware' || warmDone.has(c.id + '|' + c.photo)) return;
  warmDone.add(c.id + '|' + c.photo);
  const go = async () => { if(typeof call !== 'undefined' && call){ warmDone.delete(c.id + '|' + c.photo); return; }   // nu în timpul unui apel (încarcă telefonul)
    try{ await tfWarm(['pose', 'seg']); await refDescs(c); if(!(c.bodySig && c.bodySig.v3 && !c.bodySig.v)) await refBodySigs(c); await bodyNoise(c); }catch(e){jErr(e,'go');} };   // 10.3: o măsurare ratată se reîncearcă la poză, nu la deschiderea conversației
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => go(), {timeout:5000});
}
/* (3) editorul de corp, același în creator și în „Modifică poza”: pe grupuri, cu ‹ › pe fiecare rând, și ce schimbi, înainte să aplici */
const BODY_GROUPS = [['📏', 'Siluetă', ['build', 'figure', 'tone', 'shoulders', 'arms', 'hands', 'neck', 'posture']], ['👕', 'Trunchi', ['bust', 'bustShape', 'torsoLen', 'waist', 'belly', 'back']],
  ['👖', 'Partea de jos', ['hips', 'glutes', 'legsLen', 'legs', 'thighs', 'calves']], ['🎨', 'Pielea', ['skin']]];   // 12.2: formă, mâini, spate, coapse, gambe
const hTxt = h => (h / 100).toFixed(2).replace('.', ',') + ' m';
// schimbările de corp, în engleză, pentru generator: doar ce s-a schimbat (valoarea nouă)
function bodyChangesEn(A, B){
  const out = []; if((+A.h || 0) !== (+B.h || 0) && +B.h) out.push(`${+B.h} cm tall${+A.h ? (+B.h > +A.h ? ' (taller than before)' : ' (shorter than before)') : ''}`);
  for(const [k] of CR_BODY) if(String(A[k] || '') !== String(B[k] || '') && B[k] && CR_BODY_EN[k] && CR_BODY_EN[k][B[k]]) out.push(CR_BODY_EN[k][B[k]]);
  return out.join(', ');
}
function bodyChanges(A, B){
  const out = []; if((+A.h || 0) !== (+B.h || 0)) out.push(`înălțime ${+A.h ? hTxt(+A.h) : '—'} → ${+B.h ? hTxt(+B.h) : '—'}`);
  for(const [k, l] of CR_BODY) if(String(A[k] || '') !== String(B[k] || '')) out.push(`${l.toLowerCase()}: ${A[k] || '—'} → ${B[k] || '—'}`);
  return out;
}
function bodyEdHTML(B, B0, open, hid, sel){
  const h = +B.h || 0, hch = !!B0 && (+B0.h || 0) !== h, chg = B0 ? bodyChanges(B0, B) : [];
  const row = k => { const d = CR_BODY.find(x => x[0] === k); if(!d) return ''; const v = B[k] || '', ch = !!B0 && String(B0[k] || '') !== String(v), op = sel === k;
    return `<div class="bedrow${ch ? ' ch' : ''}${op ? ' op' : ''}"><span class="bedl">${esc(d[1])}</span><div class="bedc"><button type="button" class="bedst" data-bstep="-1" data-bk="${k}" aria-label="înapoi">‹</button><button type="button" class="bedval${v ? ' set' : ''}" data-bopen="${k}">${esc(v || '—')}</button><button type="button" class="bedst" data-bstep="1" data-bk="${k}" aria-label="înainte">›</button></div>
      <div class="bedopt crch" data-bk="${k}"${op ? '' : ' hidden'}>${d[2].map(x => `<button type="button" class="${v === x ? 'on' : ''}" data-bv="${esc(x)}">${esc(x)}</button>`).join('')}${v ? '<button type="button" class="bedclr" data-bclr="' + k + '">✕ oricare</button>' : ''}</div></div>`; };
  return `<div class="bed">${B0 ? `<div class="bedsum">${chg.length ? '✏️ <b>Schimbi:</b> ' + esc(chg.join(' · ')) + ' <button type="button" class="btn sm" data-breset>↺ Ca înainte</button>' : 'Corpul ei de acum. Atinge o valoare ca să vezi toate variantele; ‹ › trec la vecina.'}</div>` : '<div class="bedsum">Atinge o valoare ca să vezi toate variantele; ‹ › trec la vecina.</div>'}
    ${BODY_GROUPS.map(([e, l, ks], gi) => { const n = ks.filter(k => B[k]).length + (gi === 0 && h ? 1 : 0), nc = B0 ? ks.filter(k => String(B0[k] || '') !== String(B[k] || '')).length + (gi === 0 && hch ? 1 : 0) : 0;
      return `<details class="bedg"${!open || open[gi] !== false ? ' open' : ''}><summary>${e} ${esc(l)} <small>${n ? n + (n === 1 ? ' aleasă' : ' alese') : 'nimic ales'}${nc ? ' · <b>' + nc + (nc === 1 ? ' schimbare' : ' schimbări') + '</b>' : ''}</small></summary>
        ${gi === 0 ? `<div class="bedrow${hch ? ' ch' : ''}${sel === 'h' ? ' op' : ''}"><span class="bedl">Înălțime</span><div class="bedc"><button type="button" class="bedst" data-hstep="-2" aria-label="mai scundă">‹</button><button type="button" class="bedval${h ? ' set' : ''}" data-bopen="h" data-bhv>${h ? hTxt(h) : '—'}</button><button type="button" class="bedst" data-hstep="2" aria-label="mai înaltă">›</button></div>
          <div class="bedopt bedh"${sel === 'h' ? '' : ' hidden'}><input type="range"${hid ? ` id="${hid}"` : ''} data-bh min="145" max="195" step="1" value="${h || 168}">${h ? '<button type="button" class="bedclr" data-hx>✕ oricare</button>' : ''}</div></div>` : ''}
        ${ks.map(row).join('')}</details>`; }).join('')}</div>`;
}
// B se schimbă pe loc; întoarce redraw() (grupurile deschise și rândul deschis rămân)
function bodyEdBind(box, B, B0, onChange, hid){
  let sel = '';
  const redraw = () => { const open = [...box.querySelectorAll('.bedg')].map(d => d.open); box.innerHTML = bodyEdHTML(B, B0, open.length ? open : null, hid, sel); };
  const done = () => { redraw(); if(onChange) onChange(); };
  box.onclick = e => {
    if(e.target.closest('[data-breset]')){ for(const k of Object.keys(B)) delete B[k]; Object.assign(B, B0); done(); return; }
    if(e.target.closest('[data-hx]')){ B.h = 0; done(); return; }
    const cl = e.target.closest('[data-bclr]'); if(cl){ B[cl.dataset.bclr] = ''; done(); return; }
    const op = e.target.closest('[data-bopen]'); if(op){ sel = sel === op.dataset.bopen ? '' : op.dataset.bopen; redraw(); return; }
    const hs = e.target.closest('[data-hstep]'); if(hs){ B.h = Math.max(145, Math.min(195, (+B.h || 168) + +hs.dataset.hstep)); done(); return; }
    const st = e.target.closest('[data-bstep]'); if(st){ const k = st.dataset.bk, o = CR_BODY.find(x => x[0] === k)[2], i = o.indexOf(B[k]), d = +st.dataset.bstep;
      B[k] = o[i < 0 ? (d > 0 ? 0 : o.length - 1) : Math.max(0, Math.min(o.length - 1, i + d))]; done(); return; }
    const bt = e.target.closest('[data-bv]'); if(!bt) return; const k = bt.parentElement.dataset.bk; B[k] = B[k] === bt.dataset.bv ? '' : bt.dataset.bv; sel = ''; done();
  };
  box.oninput = e => { if(e.target.matches('[data-bh]')){ B.h = +e.target.value; const v = box.querySelector('[data-bhv]'); if(v) v.textContent = hTxt(B.h); } };
  box.onchange = e => { if(e.target.matches('[data-bh]')){ sel = 'h'; done(); } };
  return redraw;
}
// ajustările rapide: corpul (pe treptele de mai sus) separat de restul (ținută, păr, loc…)
const adjIsBody = v => CR_ADJ_OPS.some(o => o[0] === v);
const adjChipsHTML = (bodyToo = true) => `${bodyToo ? `<div class="adjgrp"><small>🧍 Corp</small>${CR_ADJ.filter(([, v]) => adjIsBody(v)).map(([l, v]) => `<button type="button" data-adj="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : ''}<div class="adjgrp"><small>🎨 Restul</small>${CR_ADJ.filter(([, v]) => !adjIsBody(v)).map(([l, v]) => `<button type="button" data-adj="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
/* ═════════ 9.87 calitatea pozelor, fără cost în plus ═════════
   (2) FINISARE pe telefon: balans de alb și expunere corectate ușor, claritate fină (mai mult pe față), granulație fină de senzor
   (3) MĂRIRE 2× pe telefon când deschizi poza mare (ESRGAN slim, 888 KB, MIT, prin TensorFlow-ul deja inclus); se ține minte
   (4) ALEGEREA după claritate: dintre schițe, cea neclară pierde puncte   (5) descrierea de realism mai precisă (cameră de telefon) */
async function photoFinish(blob){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight; if(!W || !H) return blob;
    let face = null; try{ const fs = await faceDescs(blob); if(fs.length) face = fs.sort((a, b) => b.a - a.a)[0].box; }catch(e){jErr(e,'photoFinish');}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0);
    const bc = document.createElement('canvas'); bc.width = W; bc.height = H; const gb = bc.getContext('2d', {willReadFrequently:true}); gb.filter = 'blur(1.2px)'; gb.drawImage(im, 0, 0);
    const A = g.getImageData(0, 0, W, H), d = A.data, B = gb.getImageData(0, 0, W, H).data, n = W * H;
    const hist = new Uint32Array(256); let mR = 0, mG = 0, mB = 0;
    for(let i = 0; i < d.length; i += 4){ mR += d[i]; mG += d[i + 1]; mB += d[i + 2]; hist[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++; }
    mR /= n; mG /= n; mB /= n; const mY = (mR + mG + mB) / 3;
    const pct = p => { let s = 0; for(let v = 0; v < 256; v++){ s += hist[v]; if(s >= n * p) return v; } return 255; };
    let lo = pct(.005), hi = pct(.995); if(hi - lo < 100){ lo = 0; hi = 255; }
    const wbk = x => Math.max(.94, Math.min(1.06, 1 + (mY / Math.max(1, x) - 1) * .3));   // balans de alb: doar o treime din drum, cel mult ±6%
    const gR = wbk(mR), gG = wbk(mG), gB = wbk(mB), ex = .35, span = 255 / Math.max(1, hi - lo);
    const fx = face ? face.x + face.w / 2 : -1, fy = face ? face.y + face.h / 2 : -1, frx = face ? face.w * .9 : 1, fry = face ? face.h * 1.1 : 1;
    const grain = 2.0;   // 9.88: aceeași granulație fină la orice rezoluție
    for(let y = 0, i = 0; y < H; y++){
      for(let x = 0; x < W; x++, i += 4){
        let amt = .16; if(face){ const q = ((x - fx) / frx) ** 2 + ((y - fy) / fry) ** 2; if(q < 1) amt += .24 * (1 - q); }
        const nz = (Math.random() + Math.random() - 1) * grain;
        for(let c = 0; c < 3; c++){
          let v = d[i + c] + (d[i + c] - B[i + c]) * amt;                 // claritate fină (mai mult pe față)
          v = v * (c === 0 ? gR : c === 1 ? gG : gB);                     // balans de alb
          v = v + ((v - lo) * span - v) * ex;                             // expunere: întinde ușor tonurile
          d[i + c] = v + nz;                                              // granulație de senzor
        }
      }
    }
    g.putImageData(A, 0, 0);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .93));
  }catch(e){jErr(e,'photoFinish'); return blob; } finally { URL.revokeObjectURL(u); }
}
// (4) claritatea: varianța Laplacianului pe zona centrală, la 384 px (mai mare = mai clară)
async function sharpOf(blob){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), k = 384 / Math.max(im.naturalWidth, im.naturalHeight), W = Math.round(im.naturalWidth * k), H = Math.round(im.naturalHeight * k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
    for(let i = 0, j = 0; i < d.length; i += 4, j++) L[j] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    let s = 0, s2 = 0, m = 0; const x0 = Math.round(W * .15), x1 = Math.round(W * .85), y0 = Math.round(H * .1), y1 = Math.round(H * .9);
    for(let y = y0; y < y1; y++) for(let x = x0; x < x1; x++){ const j = y * W + x, v = 4 * L[j] - L[j - 1] - L[j + 1] - L[j - W] - L[j + W]; s += v; s2 += v * v; m++; }
    return m ? Math.round((s2 / m - (s / m) ** 2) * 10) / 10 : null;
  }catch(e){jErr(e,'sharpOf'); return null; } finally { URL.revokeObjectURL(u); }
}
const sharpPen = (x, mx) => x.sh != null && mx > 0 ? (1 - Math.min(1, x.sh / mx)) * .06 : 0;
// (3) mărirea 2×: pe bucăți de 128 px (cu margine), ca să încapă în memoria telefonului
let srP = null;
function srModel(){ if(!srP){ srP = faceApi().then(f => f.tf.loadLayersModel('vendor/sr/x2/model.json').then(m => ({tf:f.tf, m}))); srP.catch(_je => {jErr(_je,'srModel'); srP = null; }); } return srP; }
async function srUpscale(blob, alive = () => true, onProg){
  const u = URL.createObjectURL(blob); let im;
  try{ im = await loadImgEl(u); } finally { URL.revokeObjectURL(u); }
  const W = im.naturalWidth, H = im.naturalHeight; if(Math.max(W, H) > 1400) return null;   // deja mare
  const fir = await firReady(); if(fir) await tfWarm(['sr']); const {tf, m} = fir ? {} : await srModel();   // 10.6: modelul, doar când chiar trebuie mărită
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(im, 0, 0);
  const out = document.createElement('canvas'); out.width = W * 2; out.height = H * 2; const go = out.getContext('2d');
  const src = fir ? null : tf.browser.fromPixels(cv), P = 128, pad = 8,   // 10.8: înapoi la 128 (256 încărca prea mult placa video)
      // 10.6: bucăți mai mari pe placa video (de 4× mai puține treceri)
    tiles = Math.ceil(W / P) * Math.ceil(H / P); let done = 0;
  try{
    for(let y = 0; y < H; y += P) for(let x = 0; x < W; x += P){
      if(!alive()) return null;
      const x0 = Math.max(0, x - pad), y0 = Math.max(0, y - pad), x1 = Math.min(W, x + P + pad), y1 = Math.min(H, y + P + pad);
      const px = await tfRun('mărirea', async () => { if(fir) return firAsk('sr', {px:cv.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0)}); const t = tf.tidy(() => m.predict(src.slice([y0, x0, 0], [y1 - y0, x1 - x0, 3]).toFloat().expandDims(0)).squeeze().clipByValue(0, 255).toInt());
        try{ return await tf.browser.toPixels(t); } finally { t.dispose(); } }, TF_TO.tile);   // 10.8: pe rând cu celelalte, cu limită de timp
      const id = new ImageData(px, (x1 - x0) * 2, (y1 - y0) * 2);
      go.putImageData(id, x0 * 2, y0 * 2, (x - x0) * 2, (y - y0) * 2, Math.min(P, W - x) * 2, Math.min(P, H - y) * 2);
      done++; if(onProg) onProg(done / tiles);
      await new Promise(r => setTimeout(r, 0));   // telefonul rămâne fluid
    }
  } finally { if(src) src.dispose(); }
  return await new Promise(r => out.toBlob(r, 'image/jpeg', .92));
}
/* ═════════ 9.88 ═════════
   (1) REZOLUȚIA: poza finală din chat la ~1,8 MP (1152×1536 în loc de 768×1024): la zoom nu se mai văd pixelii; repararea corpului
       și retușul păstrează mărimea pozei; finisarea, mai blândă la rezoluția mare.
   (2) EDITORUL DE CORP: un rând curat pe opțiune (‹ valoare ›); atingi valoarea → toate variantele, dedesubt, pe toată lățimea.
   (3) CREAREA: poza ta cu tot corpul devine chiar modelul de corp (exact, nu generat); poza ta doar cu fața → „🧍 Adaugă și o poză
       cu tot corpul”; cartonașul „🧬 Identitatea” arată ce s-a pregătit pentru pozele din chat. */
function finalSize(){ const [w, h] = String(S.wkSize || '768x1024').split('x').map(Number), k = Math.sqrt(1.77e6 / ((w || 768) * (h || 1024))); return k <= 1 ? S.wkSize || '768x1024' : Math.round(w * k / 16) * 16 + 'x' + Math.round(h * k / 16) * 16; }
async function exactSize(blob){
  const u = URL.createObjectURL(blob);
  try{ const im = await loadImgEl(u), k = Math.min(1, 1536 / Math.max(im.naturalWidth, im.naturalHeight)), r = v => Math.max(256, Math.round(v * k / 16) * 16); return r(im.naturalWidth) + 'x' + r(im.naturalHeight); }
  catch(e){jErr(e,'exactSize'); return S.wkSize || '768x1024'; } finally { URL.revokeObjectURL(u); }
}
// (3) se vede corpul în poză? (umeri + șolduri + genunchi; „întreg” = și gleznele)
const bodyInputCache = new WeakMap();
function bodyInPhoto(blob){
  if(!bodyInputCache.has(blob)) bodyInputCache.set(blob, inspectBodyInput(blob));
  return bodyInputCache.get(blob);
}
async function inspectBodyInput(blob){
  const read = async image => {
    const u = URL.createObjectURL(image);
    try{
      const im = await loadImgEl(u), kp = await crPose(im), W = im.naturalWidth, H = im.naturalHeight;
      const ok = i => posePointVisible(kp, i, W, H);
      const body = [5, 6, 11, 12].every(ok) && [13, 14].some(ok);
      const full = body && [15, 16].some(ok);
      const pose = full && [13, 14, 15, 16].every(ok) ? postureFromKp(kp, W, H)?.k || null : null;
      return {body, full, pose};
    }catch(e){jErr(e,'read'); return {body:false, full:false, pose:null}; }
    finally{ URL.revokeObjectURL(u); }
  };
  const original = await read(blob);
  if(original.full) return original;
  const cropped = await personCrop(blob).catch(e => (jErr(e,'inspectBodyInput'),null));
  if(!cropped || cropped === blob) return original;
  const retry = await read(cropped);
  return retry.full || (!original.body && retry.body) ? retry : original;
}
async function confirmBodyReference(blob){
  if((await bodyInPhoto(blob)).body) return true;
  return new Promise(resolve => {
    const root = openSheet('<h4>Telefonul nu a putut măsura corpul din poză</h4><div class="pad"><p>Dacă fotografia arată personajul corect, o poți păstra ca reper vizual.</p><div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" data-keep-body>Folosește poza</button></div></div>');
    root.querySelector('[data-keep-body]').onclick = () => { resolve(root.isConnected ? 'visual' : false); closeSheet(); };
    const observer = new MutationObserver(() => { if(!root.isConnected){ observer.disconnect(); resolve(false); } });
    observer.observe(document.body,{childList:true});
  });
}
async function edUseAsBody(blob, why){
  const E = ed; if(!E) return false;
  const portrait = E.photoBlob, previous = E.fullBlob;
  const analysis = bodyInPhoto(blob);
  let box = null; try{ const fs = await faceDescs(blob); if(fs.length){ const f = fs.sort((a, b) => b.a - a.a)[0]; box = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}; } }catch(e){jErr(e,'edUseAsBody');}
  const check = await analysis;
  if(ed !== E || E.photoBlob !== portrait || E.fullBlob !== previous) return false;
  E.fullBlob = blob; E.fullBox = box; E.fullTouched = true; E.bodyFull = null; E.ownBody = why;
  E.fullInput = {blob, check};
  edIdCard();
  if(edStep === 4) drawStudioReview();
  return true;
}
async function edSelectBody(blob, why, E){
  const portrait = E.photoBlob, previous = E.fullBlob;
  const check = await bodyInPhoto(blob);
  const current = () => ed === E && E.photoBlob === portrait && E.fullBlob === previous;
  if(!current() || (why === 'aceeasi' && portrait && portrait !== blob)) return;
  if(why === 'aceeasi' && !check.full){
    setEdStatus('Folosește această poză pentru față. Pentru corp, adaugă o fotografie din cap până la pantofi.', 'err');
    return;
  }
  if(!await confirmBodyReference(blob) || !current()) return;
  if(await edUseAsBody(blob, why)){
    storeStudioDraft();
    setEdStatus('Reper de corp selectat. ' + bodyInputLabel(check), 'ok');
  }
}
function bodyInputLabel(check){
  if(!check) return 'Reper de corp disponibil.';
  if(check.pose === 'sitting') return 'Corp întreg, poziție așezată. Pentru cadre în picioare sau în mers, adaugă o fotografie în picioare.';
  if(check.pose === 'standing') return 'Corp întreg, poziție în picioare.';
  if(check.full) return 'Corp întreg în cadru. Poziția nu a fost confirmată.';
  if(check.body) return 'Încadrarea completă nu a putut fi confirmată. Adaugă o fotografie din cap până la pantofi.';
  return 'Reper vizual. Corpul nu a putut fi măsurat local.';
}
function edIdCard(){
  const el = $('#edIdCard'); if(!el || !ed) return;
  const E = ed, photo = E.photoBlob, has = !!(photo || E.photoKey), own = ownMode(), c = E.id ? charById(E.id) : null;
  const same = $('#edUseBody');
  if(same) same.hidden = !has || (!!photo && (photo === E.fullBlob || (own && !E.fullBlob)));
  if(!has || S.imgProv === 'none'){ el.hidden = true; if(same && has) same.hidden = false; return; }
  const savedBody = !E.fullTouched && !!c?.photoFull;
  const check = E.fullBlob && E.fullInput?.blob === E.fullBlob ? E.fullInput.check
    : savedBody && c.bodyInputCheck?.k === c.photoFull ? c.bodyInputCheck : null;
  const body = E.fullBlob || savedBody ? bodyInputLabel(check)
    : own ? 'Adaugă o poză din cap până la pantofi pentru cadrele de corp întreg.' : 'Disponibil după ce alegi o variantă de corp.';
  el.hidden = false;
  el.innerHTML = `<b>🧬 Identitatea pentru pozele din chat</b>
    <div>👤 Fața: ✅ din ${own ? 'poza ta' : 'poza aleasă'}</div><div>🧍 Corpul: ${body}</div>
    <div>🧩 Fișa (${FACE_CORE.length} unghiuri ale feței; corpul, doar dacă nu se vede în poza ta): ${preKitLine()}</div>${ed.photoChk && photoChkLine(ed.photoChk) ? `<div>📷 Poza: ${photoChkLine(ed.photoChk)}</div>` : ''}
    ${own && photo && !E.fullBlob ? '<p class="hint" data-ed-body-input aria-live="polite" hidden></p>' : ''}`;
  const inputStatus = el.querySelector('[data-ed-body-input]');
  if(inputStatus){
    bodyInPhoto(photo).then(result => {
      if(ed !== E || E.photoBlob !== photo || !inputStatus.isConnected) return;
      if(result.body){ inputStatus.textContent = bodyInputLabel(result); inputStatus.hidden = false; }
      if(same) same.hidden = !result.full;
    }).catch(e => jErr(e,'edIdCard'));
  }
}
/* ═════════ 9.89 ═════════
   (1) PROFIL → „🧍 Poza întreagă”: o vezi, o refaci din portret, o refaci cu alt corp (editorul de corp) sau urci poza ta întreagă;
       la orice schimbare, măsurătorile și fișa de corp se refac singure.
   (2) CORPUL MAI EXACT: (a) proporțiile măsurate în poza întreagă (umeri / talie / șolduri, lungimea picioarelor) intră în cuvinte
       la fiecare poză; (b) generatorul primește două repere de corp când scena cere altă poziție (poziția potrivită + poza întreagă);
       (c) pragul de corp se calibrează pe personaj: cât de stabilă e măsurătoarea pe poza lui de referință. */
function bodyRatios(sig){
  if(!sig || !sig.w || sig.sit || Math.abs(sig.yaw || 0) > .2) return null;
  const sh = sig.w[0], waist = Math.min(sig.w[2] || 9, sig.w[3] || 9), hip = Math.max(sig.w[5] || 0, sig.w[6] || 0);
  if(!(sh > 0) || !(hip > 0) || !(waist < 9)) return null;
  return {sh:Math.round(sh / hip * 100) / 100, wh:Math.round(waist / hip * 100) / 100, leg:sig.leg || null};
}
function bodyRatioText(sig){
  const r = bodyRatios(sig); if(!r) return '';
  const p = [];
  p.push(r.sh < .92 ? 'hips visibly wider than the shoulders' : r.sh > 1.08 ? 'shoulders visibly wider than the hips' : 'shoulders and hips about the same width');
  p.push(r.wh < .72 ? 'a very defined narrow waist compared with the hips' : r.wh < .8 ? 'a clearly defined waist' : r.wh < .88 ? 'a slightly defined waist' : 'a straight waist with little definition');
  if(r.leg) p.push(r.leg > 1.8 ? 'long legs relative to the torso' : r.leg < 1.45 ? 'short legs relative to the torso' : 'average leg length relative to the torso');
  return 'Measured body proportions of this exact person (keep them): ' + p.join(', ') + '.';
}
const BODY_RO = {'hips visibly wider than the shoulders':'șolduri mai late decât umerii', 'shoulders visibly wider than the hips':'umeri mai lați decât șoldurile', 'shoulders and hips about the same width':'umeri și șolduri cam la fel de late',
  'a very defined narrow waist compared with the hips':'talie foarte marcată', 'a clearly defined waist':'talie marcată', 'a slightly defined waist':'talie ușor marcată', 'a straight waist with little definition':'talie dreaptă',
  'long legs relative to the torso':'picioare lungi', 'short legs relative to the torso':'picioare scurte', 'average leg length relative to the torso':'picioare de lungime medie'};
const bodyRatioRo = sig => { const t = bodyRatioText(sig); if(!t) return ''; return t.replace(/^.*?: /, '').replace(/\.$/, '').split(', ').map(x => BODY_RO[x] || x).join(', '); };
// (c) cât de stabilă e măsurătoarea pe poza de referință a personajului (oglindită și puțin micșorată): prag mai strict când e stabilă
async function bodyNoise(c){
  if(!c.photoFull) return null;
  if(c.bodyNoise && c.bodyNoise.k === c.photoFull && (c.bodyNoise.d != null || !(c.bodySig && c.bodySig.v))) return c.bodyNoise.d;   // 10.4: calculat cât silueta nu se putea măsura: se reface
  const b = await DB.get(c.photoFull).catch(e => (jErr(e,'bodyNoise'),null)); if(!b) return null;
  let d = null;
  try{ const u = URL.createObjectURL(b), im = await loadImgEl(u); URL.revokeObjectURL(u);
    const cv = document.createElement('canvas'), k = .9; cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); const g = cv.getContext('2d'); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, cv.width, cv.height);
    const b2 = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)), a = await refBodySig(c), z = await bodySig(b2); d = a && z ? bodyDist2(z, a) : null; }catch(e){jErr(e,'bodyNoise');}
  c.bodyNoise = {k:c.photoFull, d:d == null ? null : Math.round(d * 1000) / 1000}; saveChars(); return c.bodyNoise.d;
}
const bodyTol = c => { const n = c && c.bodyNoise && c.bodyNoise.k === c.photoFull ? c.bodyNoise.d : null; return n == null ? null : Math.max(.09, Math.min(.16, .08 + n * 2.5)); };
// (1) profilul: poza întreagă
async function pfFullSheet(c){
  if(!c) return;
  const has = !!c.photoFull, ratio = '', portraitBody = !!c.photo && chatBodyKey(c) === c.photo;   // 14.6
  openSheet(`<h4>🧍 Poza întreagă a lui ${esc(c.name)}</h4><div class="pad">
    ${has ? `<div class="pffull"><img data-k="${esc(c.photoFull)}" alt=""><div><small>Aceasta este poza întreagă salvată. Mai jos alegi dacă pentru chat preferi corpul vizibil din portret.</small><small style="margin-top:6px" id="pffRatio" hidden></small></div></div>` : '<p class="hint">Nu are încă o poză întreagă: corpul din pozele din chat e completat aproximativ.</p>'}
    <div class="pfopts">
      ${c.photo ? '<button class="btn" id="pffPortraitBody">' + (portraitBody ? 'Folosește poza întreagă pentru corp în chat' : 'Folosește corpul din poza de profil în chat') + '</button><small>Alege portretul când silueta dorită se vede în el. Corpul vizibil din acel cadru devine reperul principal.</small>' : ''}
      ${has ? '<button class="btn" id="pffView">👁️ Vezi mare</button>' : ''}
      <button class="btn" id="pffRe">↻ ${has ? 'Refă' : 'Fă'} din portret <small>2 variante, aceeași față</small></button>
      <button class="btn" id="pffBody">🧍 ${has ? 'Refă' : 'Fă'} cu alt corp <small>alegi pe grupuri ce schimbi</small></button>
      <button class="btn" id="pffUp">📷 Urcă poza ta întreagă <small>corp exact, nu generat</small></button>
      <input type="file" id="pffFile" accept="image/*" hidden>
    </div></div>`);
  hydrate($('.sheet'));
  if(has) refBodySig(c).then(sig => { const r = bodyRatioRo(sig), el = $('#pffRatio'); if(r && el){ el.innerHTML = `📐 Proporții măsurate: <b>${esc(r)}</b>`; el.hidden = false; } }).catch(e => jErr(e,'pfFullSheet'));   // 14.6
  const portrait = $('#pffPortraitBody');
  if(portrait) portrait.onclick = async () => {
    if(portraitBody) delete c.chatBodyPortrait;
    else c.chatBodyPortrait = c.photo;
    await saveChars(); closeSheet();
    toast(portraitBody ? 'Chatul folosește poza întreagă, dacă este disponibilă.' : 'Chatul folosește corpul vizibil din poza de profil.');
  };
  const v = $('#pffView'); if(v) v.onclick = () => { closeSheet(); viewFull(c); };
  $('#pffRe').onclick = () => { closeSheet(); setTimeout(() => pfMakeFull(c), 60); };
  $('#pffBody').onclick = () => { closeSheet(); setTimeout(() => pfBodySheet(c), 60); };
  $('#pffUp').onclick = () => $('#pffFile').click();
  $('#pffFile').onchange = async e => {
    const f = e.target.files[0]; if(!f) return; let bl; try{ bl = await toJpeg(f, 2048, .92); }catch(er){jErr(er,'pfFullSheet'); toast('Nu pot citi poza.'); return; }
    const accepted = await confirmBodyReference(bl); if(!accepted) return;
    let box = null; try{ const fs = await faceDescs(bl); if(fs.length){ const x = fs.sort((a, b) => b.a - a.a)[0]; box = {x:x.box.x / x.W, y:x.box.y / x.H, w:x.box.w / x.W, h:x.box.h / x.H}; } }catch(er){jErr(er,'pfFullSheet');}
    try{ if(!await saveFull(c,{blob:bl,chk:{box},keepPrevious:true,ownBody:true,bodyInput:await bodyInPhoto(bl)})) return; }
    catch(error){ toast('Reperul de corp nu a putut fi salvat: ' + error.message,5500); return; }
    closeSheet();
    if(accepted === 'visual'){
      toast('Poza a fost salvată ca reper vizual. Silueta nu a putut fi măsurată.',4000);
      if(profIs(c)) charProfile(profId,false);
    }else{ toast('Reperul de corp a fost salvat. Fișa se pregătește în fundal.',3500); pfAfterFull(c); }
  };
}
function pfAfterFull(c){
  if(profIs(c)) charProfile(profId, false);
  kitEnsure(c,{gen:true,toast:true});
}
// „Refă cu alt corp”: editorul de corp → 2 variante noi din portret, cu corpul ales; corpul ales rămâne pentru personaj
async function pfBodySheet(c){
  if(!c || !c.photo) return;
  if(looksYoung(c)){ toast('Personajul nu pare clar adult: schimbările de corp sunt oprite pentru el.', 4000); return; }   // 9.94 (D)
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări → Poze.'); return; }
  const B0 = bodyOf(c), B = {...B0};
  openSheet(`<h4>🧍 Alt corp pentru ${esc(c.name)}</h4><div class="pad"><div id="pfbEd"></div>
    <div class="btns"><button class="btn" id="pfbX">Renunță</button><button class="btn pri" id="pfbGo" disabled>🧍 Fă poza întreagă</button></div></div>`);
  const sync = () => { const n = bodyChanges(B0, B).length, b = $('#pfbGo'); if(b){ b.disabled = !n; b.textContent = n ? `🧍 Fă poza întreagă (${n} ${n === 1 ? 'schimbare' : 'schimbări'})` : '🧍 Fă poza întreagă'; } };
  bodyEdBind($('#pfbEd'), B, B0, sync, 'pfbH')(); sync();
  $('#pfbX').onclick = closeSheet;
  $('#pfbGo').onclick = async () => {
    const Zb = {body:B}, en = crBodyEn(Zb), ro = crBodyText(Zb);
    const cx = {...c, physEn:physWithBody(c.physEn, en, 'Body'), photoFull:undefined, bodySig:undefined, bodyFull:undefined, appZones:{...(c.appZones || crEmptyZ()), body:{...B}}};
    closeSheet(); setTimeout(() => pfMakeFull(c, {cx, change:bodyChangesEn(B0, B), persist:{body:{...B}, physEn:cx.physEn, ro}}), 60);
  };
}
/* ═════════ 9.92 FUNDAȚIA FIDELITĂȚII ═════════
   (1) MOTORUL UNIC: orice imagine cu personajul (chat, editări, împreună cu tine, stories, statusuri, grup, avatare) trece prin
       renderPerson = generare (makeScenePhoto: repere, schițe, măsurare, reparare, verificare) + finishPerson (garanția + finisarea).
   (2) PACHETUL DE IDENTITATE: tot ce definește personajul (pașaport, amprenta feței, poza întreagă, fișa feței, fișa corpului,
       silueta măsurată, pragul calibrat) se construiește o dată, se reface singur când schimbi o poză și are o stare clară în profil.
   (3) GARANȚIA UNIFORMĂ: aceleași praguri peste tot; fața prea departe → retuș (păstrat doar dacă iese mai aproape); corpul peste prag →
       reparare / refacere (în motor); ce rămâne sub prag primește „⚠️ seamănă X%”. */
const KIT_V = 2;   // 9.99: unghiurile noi + pașaportul verificat pe toate pozele
const kitKey = c => [c.photo || '', c.photoFull || ''].join('|');
const bodyTextOk = c => !!(c && c.bodyFull && c.photoFull && c.bodyFull.k === c.photoFull && c.bodyFull.t);   // 13.6 (2)
const bodyTextJobs = new Map();
// 17.29: corpul se citește o dată (physRefOf: măsuri, ținută, vârstă, cât corp se vede); descrierea veche rămâne doar când măsurarea nu merge
async function readBody(c){
  if(!c || !c.photo || looksYoung(c) || (c.stil || 'photo') !== 'photo') return false;
  if(await physRefOf(c).catch(e => (jErr(e,'readBody'),null))) return true;
  return ensureBodyText(c);
}
function ensureBodyText(c){
  if(!c?.photoFull || bodyTextOk(c) || looksYoung(c)) return Promise.resolve(false);
  const portrait = c.photo, key = c.photoFull, jobKey = c.id + '|' + portrait + '|' + key;
  if(bodyTextJobs.has(jobKey)) return bodyTextJobs.get(jobKey);
  const job = (async () => {
    const blob = await DB.get(key).catch(e => (jErr(e,'ensureBodyText'),null));
    if(!blob) return false;
    const described = aiReady() ? await crBodyRead(blob,c.id).catch(e => (jErr(e,'ensureBodyText'),'')) : '';
    const text = described || bodyRatioText(await refBodySig(c).catch(e => (jErr(e,'ensureBodyText'),null)));
    if(!text || c.photo !== portrait || c.photoFull !== key) return false;
    c.bodyFull = {k:key,t:text,source:described ? 'vision' : 'local'};
    await saveChars();
    return true;
  })().finally(() => bodyTextJobs.delete(jobKey));
  bodyTextJobs.set(jobKey,job);
  return job;
}
function kitState(c){
  if(!c || !c.photo) return {ok:false, items:[], miss:['portretul']};
  const photo = (c.stil || 'photo') === 'photo', fb = c.faceBox && c.faceBox.k === c.photo, items = [], miss = [];
  const add = (k, l, ok, v, need = true, warn = false) => { items.push({k, l, ok, v, need, warn}); if(!ok && need && !warn) miss.push(l); };   // 9.93: warn = încercat, nu se poate (motivul în v)
  add('portret', '👤 Portretul', true, 'poza de profil');
  add('pasaport', '🪪 Trăsăturile citite (față, păr, corp, semne)', !!(fb && c.faceBox.phys !== undefined), fb ? 'citite' : 'se citesc la prima poză');
  const checkedRefs = currentRefSet(c);
  add('amprenta', '🧬 Amprenta feței', !!(c.faceEmb && c.faceEmb.d && c.faceEmb.d.length), c.faceEmb && c.faceEmb.d && c.faceEmb.d.length ? c.faceEmb.d.length + ' fețe de referință' + (checkedRefs ? ' + ' + checkedRefs.e.filter(x => (x.kind === 'unghi' || x.kind === 'aproape') && x.d && !x.out).length + ' pe unghiuri' : '') : 'se măsoară în telefon');
  if(photo){
    if(c.photoFull && !looksYoung(c)) add('corptext', '📝 Corpul citit din poze', physRefOk(c) || bodyTextOk(c), physRefOk(c) ? 'măsurat din profil' : bodyTextOk(c) ? (c.bodyFull.source === 'local' ? 'proporții măsurate local' : 'descris din poza întreagă') : 'opțională pentru poze: reperul vizual este folosit direct', false, !physRefOk(c) && !bodyTextOk(c));
    add('intreaga', '🧍 Poza întreagă (modelul de corp)', !!c.photoFull, c.photoFull ? (c.fullOwn ? 'poza ta (exactă)' : 'generată din portret') : 'lipsește: corpul ar fi aproximativ');
    const gaps = referenceGaps(c), kf = c.photoFull || '';
    const nV = wantFace(c).filter(a => !sheetDropOf(c).has(a)).length, nDrop = sheetDropOf(c).size, sv = nV - gaps.face.length;
    add('fisa', '🧩 Fișa feței', !gaps.face.length, `${sv} din ${nV} unghiuri active (scor ≥${FACE_SHEET_MIN_SCORE}/100)` + (nDrop ? ` · ${nDrop} ${nDrop === 1 ? 'scos' : 'scoase'}` : ''),sheetOn(c));
    if(sheetOn(c)){ const cr = c.closeRef && c.closeRef.k === c.photo ? c.closeRef : null;   // 10.5 (R2)
      add('aproape', '🔍 Portretul de aproape', (!!cr && (!!cr.img || !!cr.skip || !!cr.fail)) || !!(c.closeTry && c.closeTry.k === c.photo && Date.now() - c.closeTry.at < 7 * 864e5), cr ? (cr.img ? (cr.off ? 'oprit de tine' : 'fața ' + idPct(cr.d) + '% · reperul de față la poze') : cr.skip ? 'nu e nevoie (fața e mare în portret)' : cr.fail ? 'n-a ieșit destul de fidel: rămâne decupajul din portret' : '') : 'se face după fișă', sv > 0, !!cr && !!cr.fail && !cr.img); }
    { const o = checkedRefs ? checkedRefs.e.filter(x => x.out).length : 0;   // 10.5 (R3)
      add('consens', '🤝 Reperele se potrivesc între ele', true, checkedRefs ? (o ? o + (o === 1 ? ' a ieșit din grup și nu e folosit' : ' au ieșit din grup și nu sunt folosite') : 'toate în grup') : 'se compară în telefon', false, o > 0); }
    if(c.bodyRev && sheetOn(c)){ const st = sheetStale(c).length + bsheetStale(c).length + (closeStale(c) ? 1 : 0);   // 11.2 (4)
      add('corpNou', '🔄 Reperele, după corpul nou', !st, st ? st + (st === 1 ? ' reper de refăcut' : ' repere de refăcut') + ' (până atunci rămân cele vechi)' : 'toate făcute pentru corpul de acum'); }
    { const L = [...sheetOf(c), ...bsheetOf(c)], ex = L.filter(x => x.ex === x.k).length, out = L.filter(x => x.exBad).length;   // 17.57
      add('oglinda', '🪞 Știe cum arată', infOk(c), infOk(c) ? c.infat.s || 'citit din poza de profil' : 'se citește din poza de profil', false);
      { const K = bodyKnown(c), T = BODY_KEYS.filter(k => K[k] && !(k === 'bust' && personWords(c).noun === 'man')).map(k => BODY_SIZE_RO[k][0].toLowerCase() + ' ' + BODY_SIZE_RO[k][1][K[k]]); if(bodyAdult(c)) add('marimi', '📏 Mărimile corpului', !!K.build, T.length ? T.join(' · ') : 'nu se știu: alege-le din ⋯ → „Cum știe că arată”', false, !K.build); }   // 17.59
      if(L.length) add('examen', '🔎 Reperele, puse lângă profil', ex === L.length, `${ex} din ${L.length} verificate` + (out ? ` · ${out} ${out === 1 ? 'scos' : 'scoase'}` : ''), false, out > 0); }
    { const fbm = fb && c.faceBox.multi; add('pasaport2', '🪪 Trăsăturile verificate pe toate pozele', !!fbm && c.faceBox.multi === passKey(c), fbm ? (c.faceBox.multi === passKey(c) ? 'din ' + (c.faceBox.multiN || 2) + ' poze' : 'se recitesc după pozele noi') : 'după fișă', sv > 0, !!fbm && c.faceBox.multi !== passKey(c)); }   // 17.25.1: citite, dar dinaintea unui reper nou = de reîmprospătat, nu lipsă (înainte, un reper în plus scădea nota)   // 9.99 (4)
    if(looksYoung(c)) add('fisaCorp', '🧍 Fișa corpului', false, 'oprită: nu pare clar adult(ă)', false, true); else
    { const nB = wantBody(c).length;
      add('fisaCorp', '🧍 Fișa corpului', !!c.photoFull && !gaps.body.length, !c.photoFull ? 'are nevoie de poza întreagă' : nB ? `${nB - gaps.body.length} din ${nB} poziții active` : 'nu e nevoie: corpul se vede în poza ta', !!c.photoFull && sheetOn(c)); }
    const measured = c.bodySig && c.bodySig.v3 && c.bodySig.k === kf, sig = measured ? c.bodySig.v : null;
    add('silueta', '📐 Silueta măsurată', !c.photoFull || !!sig, sig ? (bodyRatioRo(sig) || 'măsurată') : measured ? 'nu se poate măsura: ' + (c.bodySig.why || 'în poza întreagă nu se văd clar umerii, șoldurile și genunchii') + ' (se reîncearcă la următoarea poză)' : c.photoFull ? 'se măsoară în telefon' : '—', !!c.photoFull, measured && !sig);
    const tol = bodyTol(c), calib = c.bodyNoise && c.bodyNoise.k === kf;
{ const lr = c.lookRef && c.lookRef.k === lookKey(c) ? c.lookRef : null;   // 10.0
      add('culori', '🎨 Culorile și proporțiile feței, măsurate', !!lr && !lr.none, lr ? (lr.none ? 'fața nu se poate măsura în portret' : [lr.hair ? 'păr' : '', lr.eye ? 'ochi' : '', 'ten', lr.geo && lr.geo.length ? 'proporții' : '', lr.age != null ? 'vârstă aparentă' : ''].filter(Boolean).join(', ') + (lr.n > 1 ? ' · calibrat pe ' + lr.n + ' poze' : '')) : 'se măsoară în telefon', false, !!lr && !!lr.none); }
    add('prag', '🎚️ Pragul de corp, calibrat', !c.photoFull || tol != null, tol != null ? tol.toFixed(2).replace('.', ',') + (tol < .14 ? ' (mai strict: măsurătoare stabilă)' : '') : calib ? 'fără siluetă măsurată: se folosește pragul obișnuit (0,14)' : c.photoFull ? 'se calibrează' : '—', !!c.photoFull, calib && tol == null);
  }
  return {ok:!miss.length, items, miss, fresh:!!(c.kit && c.kit.v === KIT_V && c.kit.k === kitKey(c))};
}
const kitBusy = new Set();
// construiește ce lipsește; gen = și ce costă (poza întreagă, fișele), nu doar măsurătorile gratuite din telefon
/* 13.4: treburile lungi: la revenire „▶️ Continui …”, la final „✅ Gata cât ai lipsit: …” */
const JOBS = new Map(), JOBS_DONE = []; let jobSeq = 0, hidAt = 0;
async function jobRun(label, fn){
  const id = ++jobSeq, j = {label, hid:false, away:false}; JOBS.set(id, j);
  try{
    const result = await fn();
    if(result !== false){
      if(j.hid && document.hidden) JOBS_DONE.push(label);
      else if(j.away) toast(`✅ Gata cât ai lipsit: ${label}.`,4500);
    }
    return result;
  }finally{ JOBS.delete(id); }
}
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ hidAt = Date.now(); for(const j of JOBS.values()) j.hid = true; return; }
  const away = hidAt ? Date.now() - hidAt : 0; hidAt = 0;
  const run = []; for(const j of JOBS.values()) if(j.hid){ j.hid = false; if(away >= 15e3){ j.away = true; run.push(j.label); } }
  const done = JOBS_DONE.splice(0);
  if(done.length || run.length) toast([done.length ? '✅ Gata cât ai lipsit: ' + done.join(', ') : '', run.length ? '▶️ Continui: ' + run.join(', ') + (rwReady() ? ' (Runware a lucrat mai departe)' : '') : ''].filter(Boolean).join(' · '), 5500);
});
async function kitBuild(c, o = {}){ return o.gen && c && c.photo && !kitBusy.has(c.id) ? jobRun(`pachetul de identitate al lui ${c.name}`, () => kitBuild0(c, o)) : kitBuild0(c, o); }
const KIT_FACE_FIRST = ['l34','r34','smile','high'];
const KIT_BODY_FIRST = ['waist','waist34','34','sit'];
/* 17.29: fișa esențială. Verificarea pozelor din chat a arătat ce se folosește: unghiul potrivit scenei (sau ancora), portretul de aproape și
   un singur reper de corp. Un personaj nou primește deci 6 unghiuri ale feței, iar pozițiile de corp doar când nu există o poză reală cu
   corpul lui. Ce are deja un personaj rămâne și se folosește; „Unghiuri suplimentare” din Studio cere fișa completă. */
/* 17.66: șase, nu zece. „Serioasă”, „seara”, „la soare” și „în casă” (adăugate în 17.57) sunt tot fața din față, aproape o copie a portretului: nu arată
   generatorului nimic nou și luau locul unghiurilor care arată. Cele deja făcute rămân și se folosesc ca a doua față. */
const FACE_CORE = ['high','l34','r34','smile','side','down'], BODY_CORE = ['waist','34','sit','front','side'], BODY_CORE_HIPS = ['34','sit'];
const sheetWide = c => !!(c && c.sheetWide && c.sheetWide === c.photo);
// cât corp se vede în poza de profil (citit o dată la măsurare); poza întreagă pusă de tine sau copiată din profil arată tot
const bodySeenOf = c => c && c.fullOwn && c.photoFull ? 'full' : c && c.bodySeen && c.bodySeen.k === c.photo ? c.bodySeen.v : c && physRefOk(c) ? c.physRef.seen || '' : '';
function wantFace(c){
  if(sheetWide(c) || !FACE_CORE.every(a => SHEET_VIEWS[a])) return Object.keys(SHEET_VIEWS);
  const have = new Set(sheetOf(c).filter(faceSheetActive).map(x => x.ang)); return Object.keys(SHEET_VIEWS).filter(a => FACE_CORE.includes(a) || have.has(a));
}
function wantBody(c){
  if(!c.photoFull || looksYoung(c)) return []; if(sheetWide(c)) return Object.keys(BSHEET_VIEWS);
  const have = new Set(bsheetOf(c).filter(x => !x.weak).map(x => x.pose)), seen = bodySeenOf(c), core = seen === 'full' ? [] : seen === 'hips' ? BODY_CORE_HIPS : BODY_CORE;
  return Object.keys(BSHEET_VIEWS).filter(p => core.includes(p) || have.has(p));
}
// ce s-ar adăuga la „Unghiuri suplimentare”
function wideMore(c){
  if(sheetWide(c)) return {face:[], body:[]}; const f = new Set([...wantFace(c), ...sheetDropOf(c)]), b = new Set(wantBody(c));
  return {face:Object.keys(SHEET_VIEWS).filter(a => !f.has(a)), body:c.photoFull && !looksYoung(c) ? Object.keys(BSHEET_VIEWS).filter(p => !b.has(p)) : []};
}
function referenceGaps(c){
  const bv = bodyVer(c), removed = sheetDropOf(c);
  const faces = sheetOf(c), bodies = bsheetOf(c);
  const face = wantFace(c).filter(angle => !removed.has(angle) && !faces.some(x => x.ang === angle && faceSheetActive(x) && (x.bv || 0) === bv));
  const body = wantBody(c).filter(pose => !bodies.some(x => x.pose === pose && !x.weak && (x.bv || 0) === bv));
  return {face,body};
}
function referenceImportSlots(c){
  const gaps = referenceGaps(c);
  return [['face',gaps.face,SHEET_RO,'Față'],['body',gaps.body,BSHEET_RO,'Corp']].flatMap(([kind,keys,labels,title]) =>
    keys.map(key => ({id:kind + ':' + key,kind,key,label:title + ' · ' + (labels[key] || key),name:labels[key] || key})));
}
function referenceImportName(name, slots){
  const normalize = s => s.toLowerCase().replace(/¾|3[ /_-]4/g,' trei sferturi ').normalize('NFD')
    .replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  const stem = ' ' + normalize(name.replace(/\.[^.]+$/,'')) + ' ';
  const matches = slots.map(slot => {
    const tag = slot.kind === 'face' ? /\b(face|fata)\b/ : /\b(body|corp)\b/;
    const differentKind = slot.kind === 'face' ? /\b(body|corp)\b/ : /\b(face|fata)\b/;
    const label = normalize(slot.name);
    const score = differentKind.test(stem) ? 0
      : (tag.test(stem) && stem.includes(' ' + slot.key + ' ')) || stem === ' ' + slot.key + ' ' ? 100
      : stem.includes(' ' + label + ' ') ? label.length + (tag.test(stem) ? 50 : 0) : 0;
    return {slot,score};
  }).filter(x=>x.score).sort((a,b)=>b.score - a.score);
  return matches.length && matches[0].score !== matches[1]?.score ? matches[0].slot.id : '';
}
function referenceImportFace(face){
  const lm = face?.lm, geo = geoOf(lm);
  if(!geo) return '';
  const [left,right] = [lm[48],lm[54]], eyeline = Math.atan2(lm[45][1] - lm[36][1],lm[45][0] - lm[36][0]);
  const smile = geo.r[3] > .8 && (lm[57][1] - (left[1] + right[1]) / 2) > (right[0] - left[0]) * .12;
  if(Math.abs(geo.yaw) >= .46) return geo.yaw < 0 ? 'face:side' : 'face:side2';
  if(Math.abs(geo.yaw) >= .16) return 'face:' + (geo.yaw < 0 ? 'r34' : 'l34') + (smile ? 's' : '');
  if(Math.abs(eyeline) > .16) return 'face:tilt';
  if(smile) return 'face:smile';
  if(face.box.h / face.H >= .43) return 'face:close';
  return !geo.open ? 'face:serious' : '';
}
function referenceImportBody(points, width, height, face){
  const visible = i => posePointVisible(points,i,width,height);
  if(![5,6,11,12].every(visible)) return '';
  const avg = (a,b) => [(points[a][0] + points[b][0]) / 2,(points[a][1] + points[b][1]) / 2];
  const sh = avg(5,6), hip = avg(11,12), dx = hip[0] - sh[0], dy = hip[1] - sh[1];
  const torso = Math.hypot(dx,dy), shoulders = Math.hypot(points[5][0] - points[6][0],points[5][1] - points[6][1]);
  if(torso < height * .08 || shoulders < width * .035) return '';
  const turned = yawOfLm(face?.lm), knees = visible(13) && visible(14), ankles = visible(15) && visible(16);
  if(knees && ankles){
    if(Math.abs(dx) > Math.abs(dy) * 1.6) return 'body:lie';
    if(Math.abs(avg(13,14)[1] - hip[1]) < torso * .5) return 'body:sit';
    if(turned == null) return '';
    if(Math.abs(turned) >= .46) return 'body:side';
    if(Math.abs(turned) >= .16) return 'body:34';
    return Math.abs(points[15][0] - points[16][0]) > shoulders * .85 ? 'body:walk' : 'body:front';
  }
  if(!visible(13) && !visible(14) && !ankles && turned != null && Math.abs(turned) < .46) return Math.abs(turned) >= .16 ? 'body:waist34' : 'body:waist';
  return '';
}
async function referenceBodyPose(image){
  const url = URL.createObjectURL(image);
  try{
    const im = await loadImgEl(url);
    const faces = await faceDescs(image);
    if(faces.length !== 1) return '';
    return referenceImportBody(await crPose(im),im.naturalWidth,im.naturalHeight,faces[0]);
  }finally{ URL.revokeObjectURL(url); }
}
async function inspectReferenceImport(file, slots){
  const url = URL.createObjectURL(file);
  try{
    const im = await loadImgEl(url), W = im.naturalWidth, H = im.naturalHeight;
    if(!W || !H) throw Error('Imaginea nu poate fi citită.');
    const canvas = document.createElement('canvas'), scale = Math.min(104 / W,120 / H,1);
    canvas.width = Math.max(1,Math.round(W * scale)); canvas.height = Math.max(1,Math.round(H * scale));
    canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
    const preview = canvas.toDataURL('image/jpeg',.78);
    const named = referenceImportName(file.name,slots);
    if(named) return {preview,suggested:named,named:true,source:'Sugestie din numele fișierului'};
    const faces = await faceDescs(file).catch(e => (jErr(e,'inspectReferenceImport'),[]));
    if(faces.length > 1) return {preview,source:'Mai multe fețe detectate. Verifică fotografia.'};
    const face = faces[0];
    const body = slots.some(s=>s.kind === 'body') && (!face || face.box.h / face.H < .29)
      ? referenceImportBody(await crPose(im).catch(e => (jErr(e,'inspectReferenceImport'),null)),W,H,face) : '';
    const suggested = body || (face && face.box.h / face.H >= .17 ? referenceImportFace(face) : '');
    return {preview,suggested,source:suggested ? 'Sugestie din fotografie' : 'Alege poziția manual'};
  }finally{ URL.revokeObjectURL(url); }
}
function suggestReferenceImport(rows, slots){
  const free = new Set(slots.map(s=>s.id));
  for(const row of rows.filter(r=>r.named).concat(rows.filter(r=>!r.named))){
    if(free.delete(row.suggested)) row.slot = row.suggested;
    else if(row.suggested) row.source = 'Poziția estimată este deja ocupată sau alocată. Alege manual.';
  }
}
function referenceImportPlan(rows, slots){
  const available = new Set(slots.map(s=>s.id)), selected = new Map(), duplicates = new Set(), unavailable = new Set();
  for(const row of rows){
    if(!row.slot || row.saved || row.error) continue;
    if(!available.has(row.slot)) unavailable.add(row.slot);
    else if(selected.has(row.slot)) duplicates.add(row.slot);
    else selected.set(row.slot,row);
  }
  return {selected,duplicates,unavailable};
}
async function saveReferenceImport(c, plan, valid, onStep = () => {}){
  if(plan.duplicates.size || plan.unavailable.size) throw Error('Verifică alocările înainte de import.');
  const results = new Map();
  for(const [kind,verify] of [['face',sheetGen],['body',bsheetGen]]){
    const imports = new Map(), report = {};
    for(const [id,row] of plan.selected){
      if(!id.startsWith(kind + ':')) continue;
      imports.set(id.split(':')[1],row.file);
    }
    if(!imports.size) continue;
    const free = new Set(referenceImportSlots(c).map(s=>s.id));
    for(const key of imports.keys()) if(!free.has(kind + ':' + key)){
      results.set(kind + ':' + key,{status:'Poziția este deja completată.'}); imports.delete(key);
    }
    if(!imports.size) continue;
    let failure = '';
    if(!valid()) failure = 'Personajul s-a schimbat înainte de salvare.';
    else try{
      await verify(c,false,key=>onStep(plan.selected.get(kind + ':' + key)),{only:[...imports.keys()],imports,coverage:true,prepared:true,report,onStatus:msg=>{failure = msg;}});
    }catch(e){ failure = String(e.message || e); }
    for(const key of imports.keys()) results.set(kind + ':' + key,report[key] || {status:failure || 'Verificarea nu s-a terminat.'});
  }
  return results;
}
/* 17.25.1: de ce nu a trecut un unghi sau o poziție: rămâne la personaj până iese sau se schimbă pozele, ca Studio să poată spune motivul.
   n = de câte ori a venit o imagine și a fost respinsă (plafonul sau internetul nu se numără drept încercare). */
const sheetWhyKey = c => kitKey(c) + '|' + bodyVer(c) + '|r3';   // r2 = regulile din 17.66, r3 = fața mare din 17.67: ce s-a respins înainte se încearcă din nou
function sheetWhyOf(c){
  const v = {}, bv = bodyVer(c);   // reperele salvate, dar nefolosite (⚠️), au deja motivul pe ele
  for(const x of sheetOf(c)) if((x.bv || 0) === bv && !faceSheetActive(x)) v['face:' + x.ang] = x.exBad ? {s:x.exBad, n:1} : x.wrongAngle ? {s:'unghi diferit', n:1} : Number.isFinite(x.d) && x.d !== 9 && !faceSheetScorePass(x.d, sheetLimit(x)) ? {s:'sub prag', sc:sheetPct(x.d, sheetLimit(x)), n:1} : {s:'de verificat', n:1};
  for(const x of bsheetOf(c)) if((x.bv || 0) === bv && x.weak) v['body:' + x.pose] = {s:x.exBad ? x.exBad : x.wrongPose ? 'poziție diferită' : 'respins la verificare', n:1};
  return c.sheetWhy && c.sheetWhy.k === sheetWhyKey(c) ? {...v, ...c.sheetWhy.v, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x.sc != null).map(([id, x]) => [id, {...x, n:Math.max(x.n, c.sheetWhy.v[id]?.n || 0)}]))} : v;   // 17.67: scorul de pe rând, nu „sub prag” fără cifră
}
function sheetWhyNote(c, kind, report){
  const v = {...sheetWhyOf(c)}, gaps = referenceGaps(c)[kind]; let ch = false;
  for(const id of Object.keys(v)) if(id.startsWith(kind + ':') && !gaps.includes(id.slice(kind.length + 1))){ delete v[id]; ch = true; }
  for(const [slot, x] of Object.entries(report || {})){
    if(!gaps.includes(slot) || !x || /recuperabil/.test(x.status || '')) continue;
    const id = kind + ':' + slot, n = (v[id] ? v[id].n : 0) + (x.received ? 1 : 0);
    v[id] = {s:String(x.status || '').slice(0, 120), n, ...(Number.isFinite(x.score) ? {sc:x.score} : {})}; ch = true;
  }
  if(ch) c.sheetWhy = {k:sheetWhyKey(c), v};
  return ch;
}
async function kitBuildSheets(c, o, step, valid){
  if(!o.recoverOnly) exAgain(c);   // 17.70: întâi se judecă din nou ce există, abia apoi se plătește altceva
  const wait = async () => {
    for(let i = 0; i < 240 && sheetBusy && valid(); i++) await sleep(500);
    return !sheetBusy && valid();
  };
  if(!await wait()) return false;
  await sheetTidy(c).catch(e => jErr(e,'kitBuildSheets'));
  await sheetRemeasure(c).catch(e => jErr(e,'kitBuildSheets'));
  if(o.recoverOnly && valid()) await recheckBodySheet(c).catch(e=>o.failures?.push(String(e.message || e)));
  if(!valid()) return false;
  const targets = o.rebuild ? {face:wantFace(c),body:wantBody(c)} : referenceGaps(c);
  if(o.onlyTargets) for(const kind of ['face','body']) targets[kind] = targets[kind].filter(slot=>o.onlyTargets[kind].includes(slot));
  const total = targets.face.length + targets.body.length;
  let checked = 0;
  o.onProgress?.(checked,total,'Pregătesc fișa');
  const batches = [
    ['face', targets.face.filter(x=>KIT_FACE_FIRST.includes(x))], ['body', targets.body.filter(x=>KIT_BODY_FIRST.includes(x))],
    ['face', targets.face.filter(x=>!KIT_FACE_FIRST.includes(x))], ['body', targets.body.filter(x=>!KIT_BODY_FIRST.includes(x))]
  ];
  for(const [kind,only] of batches){
    if(!only.length) continue;
    if(!await wait()) return false;
    const face = kind === 'face', stage = face ? 'fisa' : 'fisaCorp';
    step(stage);
    const report = face ? (o.faceReport || {}) : (o.bodyReport || {});
    const generate = face ? sheetGen : bsheetGen;
    try{
      await generate(c,false,(slot,n)=>{ step(stage); o.onSlot?.(kind,slot,n); o.onProgress?.(checked,total,'Verific ' + ((face ? SHEET_RO : BSHEET_RO)[slot] || slot)); },{
        only,coverage:true,prepared:true,recoverOnly:!!o.recoverOnly,retry:!!o.force,force:!!o.force,redo:!!o.rebuild,replace:!o.recoverOnly && !!(o.fresh || o.rebuild),report,signal:o.signal,
        onChecked:()=>{ checked++; o.onProgress?.(checked,total,'Verific și salvez rezultatele'); }
      });
      if(face && o.rebuild && valid() && c.sheetDrop?.a?.some(angle=>report[angle]?.status === 'salvat')){
        c.sheetDrop.a = c.sheetDrop.a.filter(angle=>report[angle]?.status !== 'salvat');
        await saveChars();
      }
    }catch(e){
      for(const slot of only) if(!report[slot]) report[slot] = {status:String(e.message || e)};
      if(o.failures) o.failures.push(String(e.message || e));
    }
    if(valid() && sheetWhyNote(c, kind, Object.fromEntries(only.filter(x => report[x]).map(x => [x, report[x]])))) await saveChars();
  }
  if(valid() && !o.recoverOnly && !o.imports){   // 17.57: fiecare reper, pus lângă poza de profil; cele greșite se refac cu corecția
    step('examen'); o.onProgress?.(checked,total,'Pun reperele lângă poza de profil');
    await refExam(c, {redo:true, valid, signal:o.signal}).catch(e => { jErr(e,'kitBuildSheets'); o.failures?.push(String(e.message || e)); });
  }
  return valid();
}
async function kitBuild0(c, o = {}){
  if(!c || !c.photo || kitBusy.has(c.id) || S.imgProv === 'none') return false;
  if(typeof call !== 'undefined' && call && !o.force){ setTimeout(() => kitEnsure(c, o), 60e3); return false; }   // nu în timpul unui apel: telefonul are nevoie de el
  kitBusy.add(c.id); const portrait = c.photo; let k0 = kitKey(c); const step = o.onStep || (() => {}); if(o.gen) keepAwake(true);   // 11.1 (V4)
  try{
    if(aiReady()) step('pasaport');
    const passport = aiReady() ? identityOf(c).catch(e => (jErr(e,'kitBuild0'),null)) : null;
    const originalBody = c.photoFull;
    // întâi pașaportul și vârsta din poză (verificarea de vârstă), abia apoi măsurarea corpului
    step('amprenta');
    await Promise.all([passport, refDescs(c).catch(e => jErr(e,'kitBuild0'))]);
    try{ await ageLook(c); }catch(e){jErr(e,'kitBuild0');}   // 9.94 (D)
    if(aiReady()){ step('corptext'); await readBody(c).catch(e => (jErr(e,'kitBuild0'),false)); }   // 17.29: la fișă, nu la prima poză; tot de aici se știe dacă trebuie poziții de corp
    step('verificare'); try{ await refMigrate(c); }catch(e){jErr(e,'kitBuild0');}   // 11.0 (C4)
    if((c.stil || 'photo') === 'photo'){
      if(o.gen){
        // 9.93: dacă o fișă se face deja în fundal, așteaptă-o (înainte: butonul nu făcea nimic, pentru că locul era ocupat)
        for(let i = 0; i < 240 && sheetBusy; i++) await sleep(500);
        if(c.photo !== portrait) return false;
        if(!c.photoFull){ step('intreaga'); if(o.force) delete c.autoFullTried; await autoFull(c).catch(e => jErr(e,'kitBuild0')); }
        if(c.photo !== portrait) return false;
        if(c.photoFull !== originalBody && aiReady()) await readBody(c).catch(e => (jErr(e,'kitBuild0'),false));
        k0 = kitKey(c);
        const bv = bodyVer(c);
        const valid = () => charById(c.id) === c && kitKey(c) === k0 && bodyVer(c) === bv;
        step('aproape'); await closeGen(c, !!o.force && !closeOf(c) && !c.closeRef?.off, !!o.force).catch(e => (jErr(e,'kitBuild0'),false));
        if(!valid()) return false;
        if(!infOk(c)){ step('oglinda'); await infRead(c).catch(e => (jErr(e,'kitBuild0'),null)); }   // 17.57: înfățișarea, înaintea reperelor (părul intră în cereri)
        if(!await kitBuildSheets(c, o, step, valid)) return false;
        if(!valid()) return false;
        step('detalii'); try{ await detailGen(c); }catch(e){jErr(e,'kitBuild0');}
        for(let i = 0; i < 240 && sheetBusy && valid(); i++) await sleep(500);
        if(!valid()) return false;
        step('consens'); await refSet(c).catch(e => (jErr(e,'kitBuild0'),null));
        if(aiReady()){ step('pasaport2'); try{ await passportMulti(c); }catch(e){jErr(e,'kitBuild0');} }   // 9.99 (4)
      }
      if(!o.gen && sheetOn(c) && c.refRules !== kitKey(c) + '|3'){   // 17.66: pozele plătite deja și respinse de regula veche se judecă din nou, fără nicio generare
        const again = exAgain(c), g = referenceGaps(c), bv = bodyVer(c), k = kitKey(c), valid = () => charById(c.id) === c && kitKey(c) === k && bodyVer(c) === bv;
        if((g.face.length || g.body.length) && valid()){ await kitBuildSheets(c, {recoverOnly:true, failures:[]}, step, valid).catch(e => jErr(e,'kitBuild0')); if(valid()) await refExam(c, {valid}).catch(e => jErr(e,'kitBuild0')); }
        else if(again && valid()) await refExam(c, {valid}).catch(e => jErr(e,'kitBuild0'));   // 17.70
        if(valid()){ c.refRules = k + '|3'; delete c.refSet; }
      }
      if(!o.gen){ step('detalii'); try{ await detailGen(c); }catch(e){jErr(e,'kitBuild0');} }   // 11.0 (A2): fără cost
      const look = o.gen ? lookRefOf(c).catch(e => (jErr(e,'kitBuild0'),null)) : null;
      step('silueta'); try{ await refBodySigs(c); }catch(e){jErr(e,'kitBuild0');}
      step('prag'); try{ await bodyNoise(c); }catch(e){jErr(e,'kitBuild0');}
      if(o.gen){ step('culori'); await look; }   // 10.0: culorile și proporțiile feței, calibrate pe tot pachetul (ultimul pas: nu ține în loc ce costă); altfel se măsoară la prima poză
    }
    if(kitKey(c) === k0){ c.kit = {v:KIT_V, k:k0, at:Date.now(), gen:!!o.gen || !!(c.kit && c.kit.gen && c.kit.k === k0)};
      if(o.gen && c.referenceSetup === portrait) delete c.referenceSetup;
      await saveChars(); }
    if(false){ /* 12.2: setul-etalon e scos */ const sg = refsSig(c); if(c.etalonAsk !== sg){ c.etalonAsk = sg; await saveChars(); if(o.toast) toast(`🎯 Reperele lui ${c.name} s-au schimbat. Când vrei, verifică-le: profil → Poze → Reperele → „Verifică fișa”.`, 5000); } }   // 11.3 (E2): o singură dată pe set de repere
    const gaps = o.gen ? referenceGaps(c) : null;
    if(o.toast && gaps && sheetOn(c)) toast(`${c.name}: ${wantFace(c).filter(a => !sheetDropOf(c).has(a)).length - gaps.face.length} unghiuri faciale active${wantBody(c).length ? ' · ' + (wantBody(c).length - gaps.body.length) + ' poziții de corp active' : ''}.`,5000);
    return !gaps || !(gaps.face.length || gaps.body.length || !c.photoFull && !looksYoung(c));
  } finally { kitBusy.delete(c.id); step(''); if(o.gen){ keepAwake(false); refreshIdentitySheet(c); } }
}
// dacă pachetul e vechi sau incomplet: se completează în fundal (Runware îl lasă după pozele tale)
const kitRan = new Map();
// 14.4: la duo, fiecare își are pachetul ei; partea cu fișele generate se cere o singură dată (ca la crearea unui personaj)
function duoKits(c){
  [0, 1].forEach(k => { const pc = duoChar(c, k); if(!pc || !pc.photo) return;
    const gen = !(pc.kit && pc.kit.gen) && !pc.kitGenAsk && S.imgProv === 'runware';
    if(gen){ pc.kitGenAsk = Date.now(); saveChars(); }
    kitEnsure(pc, {delay:k * 9000, ...(gen ? {gen:true} : {})}); });
}
function kitEnsure(c, o = {}){
  if(!c || !c.photo || S.imgProv === 'none') return;
  const st = kitState(c), fresh = st.fresh && (!o.gen || (c.kit && c.kit.gen));
  if(fresh && st.ok && !o.force) return;
  if(!o.force){ const r = kitRan.get(c.id), k = kitKey(c) + '|' + (o.gen ? 1 : 0); if(r && r.k === k && Date.now() - r.at < 30 * 60e3) return; kitRan.set(c.id, {k, at:Date.now()}); }   // 10.7: fără bucle
  const go = () => { if(idtJob && !o.force){ setTimeout(go, 60e3); return; }   // 13.7: nu în timpul testului de identitate (costul se măsoară pe total)
    const target = c.__duoA ? c : charById(c.id);
    if(!target) return;
    const w = o.force ? 0 : rwPauseLeft(); if(w > 0 || kitBusy.has(target.id)){ setTimeout(go, w > 0 ? Math.min(w, 5 * 60e3) + 500 : 1000); return; }
    kitBuild(target, o).catch(e => jErr(e,'go')); };   // 14.3: personajul 1 dintr-un duo, cu numele lui
  setTimeout(go, o.delay ?? 1500);
}
// (3) garanția + finisarea, după orice generare cu personajul
function faceRepairThreshold(c, opt){
  return opt.verifyIdentity ? Math.min(fRet(opt), idMax(c)) : fRet(opt);
}
async function finishPerson(c, r, shot, signal, opt = {}){
  if(!r || !r.blob) return r;
  r.runwareMeta = rwImageMeta.get(r.blob) || r.runwareMeta || null;
  if(opt.publishDirect) return r;
  const photo = (c.stil || 'photo') === 'photo', tm = opt.tm, t0 = performance.now(), m0 = tm && tm.s ? tm.s.masurare || 0 : 0, f0 = tm && tm.s ? tm.s.finisare || 0 : 0;
  if(photo && !opt.noChar && S.imgProv === 'runware'){
    if(r.fd === undefined || opt.together){ try{ r.fd = (await localFace(r.blob, c)).d; }catch(e){jErr(e,'finishPerson');} }   // împreună: fața ei, dintre cele două
    // fața prea departe → retuș cu același model, păstrat doar dacă telefonul măsoară că s-a apropiat
    if(r.fd != null && r.fd > faceRepairThreshold(c, opt) && !r.retouched && !r.retTried && !r.bounded && fixBudget()){   // 13.7 (3)   // o singură dată: nu repetă un retuș deja încercat

      pstage(signal, '✨ Garanția: potrivește fața', 96);
      try{ const x = await retouchBest(c, r.blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus');
        if(x){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); if(x.used){ r.blob = x.blob; r.fd = x.d; r.bd = undefined; delete r.check; r.retouched = true; r.garRet = true; } } }catch(e){ if(stopPhotoRetry(e)) throw e; }
    }
    // 10.9: a doua trecere, o singură dată: fața tot peste prag după un retuș (al motorului sau al garanției)
    const late = () => tm && tm.t0 && performance.now() - tm.t0 > 90e3;   // 14.0: trecerile în plus nu țin poza mai mult de 90 s
    if(r.fd != null && r.fd > fRet2(opt) && (r.retouched || (r.retTried && !opt.idLeg)) && !r.ret2 && !r.bounded && fixBudget() && !late()){   // 13.7 (3): și când primul retuș n-a apropiat fața
      r.ret2 = true; pstage(signal, '✨ Garanția: încă o trecere pe față', 97);
      try{ const x = await retouchBest(c, r.blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus');
        if(x){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); if(x.used){ r.blob = x.blob; r.fd = x.d; r.bd = undefined; delete r.check; } } }catch(e){ if(e.name === 'AbortError') throw e; }
    }
    // 14.0 (2): a treia trecere, doar cu ArcFace, cât fața e sub țintă
    if(r.fd != null && r.fd > fRet2(opt) && r.ret2 && !r.ret3 && !r.bounded && !opt.idLeg && fdModeNow() === 'a' && fixBudget() && !late()){
      r.ret3 = true; pstage(signal, '✨ Garanția: ultima trecere pe față', 98);
      try{ const x = await retouchBest(c, r.blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus');
        if(x){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); if(x.used){ r.blob = x.blob; r.fd = x.d; } } }catch(e){ if(e.name === 'AbortError') throw e; }
    }
    if(r.bd === undefined && !opt.together && (opt.chatIdentity ? opt.chatBodyRef : c.photoFull) && framingOf(shot).k !== 'close'){ try{ r.bd = await bodyMatch(c, await measuredBody(r.blob).catch(e => (jErr(e,'finishPerson'),null)), await photoBodySigs(c,opt).catch(e => (jErr(e,'finishPerson'),[])), opt.chatIdentity); }catch(e){jErr(e,'finishPerson');} }
    r.faceWarn = r.fd != null && r.fd > idMax(c) ? idPct(r.fd) : null;
    r.bodyWarn = r.bd != null && r.bd > bodyGate(c) && !opt.together ? bodyPct(r.bd) : null;
  }
  try{ if(r.blob.type === 'image/png') r.blob = inheritPhotoMeta(r.blob, await toJpeg(r.blob, 2048, .92)); }catch(e){jErr(e,'finishPerson');}
  if(photo && !opt.noChar && !opt.together && S.imgProv === 'runware'){ const sk = await skinLock(c, r.blob).catch(e => (jErr(e,'finishPerson'),null)); if(sk){ r.blob = inheritPhotoMeta(r.blob, sk); r.skin = true; if(r.gen) r.gen.skin = true; } }   // 9.94 (C): tenul din portret
  if(photo && S.imgProv === 'runware' && lookOn(c, opt)){ const tL = performance.now();   // 10.0: culorile, proporțiile feței, vârsta aparentă și părul, pe poza finală
    try{ r.lk = await lookOf(c, r.blob, shot, opt); }catch(e){jErr(e,'finishPerson');} if(tm && tm.s) tm.s.masurare = (tm.s.masurare || 0) + performance.now() - tL;
    // 13.6 (5): vârsta aparentă la ±8 ani de portret → un retuș pe vârsta din portret; păstrat doar dacă e mai aproape și fața nu pierde
    if(!r.bounded && r.lk && r.lk.age != null && Math.abs(r.lk.age) >= 8 && !r.ageTried && rwReady() && fixBudget()){ r.ageTried = true;
      try{ const y = await facePass(c, r.blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus', null, 'face', 'The face must have exactly the same apparent age as the person in image 2: the same skin smoothness, the same fine lines and no more, the same firmness of the cheeks, jaw and neck.');
        if(y){ const lk2 = await lookOf(c, y, shot, opt), fd2 = (await localFace(y, c)).d;
          if(lk2 && lk2.age != null && Math.abs(lk2.age) <= Math.abs(r.lk.age) - 3 && (fd2 == null || r.fd == null || fd2 <= r.fd + .02)){ r.blob = y; r.lk = lk2; r.bd = undefined; delete r.check; r.fd = fd2; r.ageFix = true; addUsage(c.id, imgPrice(), 'img', null, 'retus'); } } }
      catch(e){ if(e.name === 'AbortError') throw e; } }
    const lb = lookBadOf(r.lk); r.lookWarn = lb ? lb.map(k => LOOK_RO[k]) : null; }
  r.runwareMeta = rwImageMeta.get(r.blob) || r.runwareMeta || null;
  if(photo && S.photoFinish !== 'off' && !opt.noFinish){ const tF = performance.now(); const f2 = await photoFinish(r.blob); if(f2 && f2 !== r.blob){ r.blob = inheritPhotoMeta(r.blob, f2); r.fin = true; } if(tm && tm.s) tm.s.finisare = (tm.s.finisare || 0) + performance.now() - tF; }
  if(photo && !opt.noChar && S.imgProv === 'runware' && opt.kind !== 'edit'){   // 10.1 (S8): poziția, și când n-au fost schițe
    try{ if(r.ps === undefined) r.ps = await poseOfDraft(c, r, shot, opt); }catch(e){jErr(e,'finishPerson');}
    if(r.ps && r.ps.bad) r.lookWarn = (r.lookWarn || []).concat('poziția');
    if(crowdOn(shot, opt) && !opt.noChar){ r.np = await extraPeople(r.blob); if(r.np > 0){ r.lookWarn = (r.lookWarn || []).concat('încă o persoană în poză'); if(r.gen) r.gen.np = r.np; } } }   // 10.4
  if(r.gen){ if(r.ps && (r.ps.k || r.ps.hw)) r.gen.pose = {k:r.ps.k, want:r.ps.want, bad:r.ps.bad, hw:r.ps.hw, hbad:r.ps.hbad}; if(opt.pov) r.gen.pov = true; if(r.sref) r.gen.sref = true;
    r.gen.fin = !!r.fin; r.gen.fwarn = r.faceWarn ?? null; r.gen.bwarn = r.bodyWarn ?? null; r.gen.garRet = !!r.garRet; r.gen.kind = opt.kind || 'chat'; if(r.fd != null) r.gen.fd = Math.round(r.fd * 1000) / 1000; r.gen.lk = lookLite(r.lk); if(r.check && r.check.must) r.gen.must = {n:r.check.must.filter(x => x != null).length, miss:(r.check.mustMiss || []).map(x => x.en)}; }
  if(photo && S.imgProv === 'runware' && !opt.noLog) r.fidE = fidLog(c, r, opt);   // 10.0 (F11)
  if(tm && tm.s) tm.s.garantie = (tm.s.garantie || 0) + performance.now() - t0 - ((tm.s.masurare || 0) - m0) - ((tm.s.finisare || 0) - f0);   // 13.3: fără măsurare și finisare (au rândul lor)
  return r;
}
async function renderPerson(c, shot, signal, opt = {}){
  if(opt.kind === 'chat' && opt.chatIdentity){
    if(!Object.hasOwn(opt,'chatBodyRef')) opt = {...opt,chatBodyRef:await selectChatBodyReference(c,shot,opt)};
    opt = await standingBody(c, shot, signal, opt);
    await requireChatBodyReference(c, shot, opt);
    if(signal?.aborted) throw signal.reason || new DOMException('Oprit', 'AbortError');
  }
  const r = await makeScenePhoto(c, shot, signal, opt);
  const result = await finishPerson(c, r, shot, signal, opt);
  if(result && Object.hasOwn(opt,'chatBodyRef')) result.chatBodyRef = opt.chatBodyRef;
  if(result && opt.logKind) result.logKind = opt.logKind;   // 17.45
  return result;
}
const warnLine = m => { const a = [m.duoId && m.duoNm ? m.duoNm.map((n, i) => m.duoId[i] != null ? `${n.split(' ')[0]} ${m.duoId[i]}%` : '').filter(Boolean).join(' · ') : m.faceWarn != null ? 'fața ' + m.faceWarn + '%' : '', m.bodyWarn != null ? 'corpul ' + m.bodyWarn + '%' : ''].filter(Boolean), l = Array.isArray(m.lookWarn) ? m.lookWarn : [];   // 10.0: și ce diferă la măsurătoarea de culori și proporții
  return a.length || l.length ? `⚠️ ${[a.length ? 'seamănă: ' + a.join(' · ') : '', l.length ? 'diferă: ' + l.join(', ') : ''].filter(Boolean).join(' · ')} · 🎲 Altă poză → spune ce n-a mers` : ''; };
/* ═════════ 9.94 ═════════
   (A) „Completează acum”: fișa corpului se face și când silueta pozei întregi nu se poate măsura (verificată atunci doar după față);
       silueta se măsoară pe persoana decupată (umerii, șoldurile, genunchii se găsesc mult mai sigur).
   (B) Fața, al doilea reper: poziția feței o dă detectorul din telefon (precis), nu estimarea din text; „Caută din nou” chiar caută.
   (C) Fidelitate: retuș de la 0,36 (nu 0,40); tenul blocat pe tenul din portret (pe telefon); mâinile verificate; corpul mai stabil.
   (D) Vârsta după aspect: personajele care nu par clar adulte nu primesc funcțiile de corp și nici conținut intim. */
const AGE_MIN = 19;
const AGE_V = 3;
function ageLookYoung(detected, apparent, minorText, declaredAdult){
  if(minorText || (apparent != null && apparent < 18) || (detected != null && detected < 18)) return true;
  const borderline = (apparent != null && apparent < AGE_MIN) || (detected != null && detected < AGE_MIN);
  return borderline && !(declaredAdult || (apparent != null && apparent >= 25));
}
async function ageOne(f, b, flip){
  if(await firReady()){ await tfWarm(['age']); const a = await tfRun('vârsta', () => firAsk('age', {blob:b, flip:!!flip}), TF_TO.age); if(a != null) return a; await ssdLoad(); return tfRun('vârsta', () => firAsk('age', {blob:b, flip:!!flip, big:true}), TF_TO.age); }
  const u = URL.createObjectURL(b);
  try{ let im = await loadImgEl(u);
    if(flip){ const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); im = cv; }
    const r = await tfRun('vârsta', async () => { let r = await f.detectSingleFace(im, new f.TinyFaceDetectorOptions({inputSize:608, scoreThreshold:.4})).withAgeAndGender();
      return r; }, TF_TO.age) || await (async () => { await ssdLoad(); return tfRun('vârsta', () => f.detectSingleFace(im, new f.SsdMobilenetv1Options({minConfidence:.35})).withAgeAndGender(), TF_TO.age); })();
    return r ? r.age : null; } finally { URL.revokeObjectURL(u); }
}
// 17.61: două cereri deodată pentru același personaj = o singură măsurare
const ageJobs = new Map();
function ageLook(c, again){
  if(!c || !c.photo || again) return ageLook0(c, again); const k = c.id + '|' + c.photo; if(ageJobs.has(k)) return ageJobs.get(k);
  const p = ageLook0(c).finally(() => ageJobs.delete(k)); ageJobs.set(k, p); return p;
}
async function ageLook0(c, again){
  if(!c || !c.photo) return null; const ep = tfEpoch;
  const front = sheetOf(c).filter(x => faceSheetActive(x) && x.d <= FACE_STRICT && ['l34', 'r34', 'smile', 'serious', 'warm', 'sun'].includes(x.ang)).slice(0, 4), cr = (x => x && !x.hd ? x : null)(closeOf(c));   // 17.67: vârsta nu se măsoară pe portretul refăcut
  const portrait = c.photo;
  const srcKey = [portrait, cr ? cr.img : '', c.photoFull || '', front.map(x => x.k).join(','), declaredAdultCharacter(c)].join('|');
  if(c.ageLook && c.ageLook.k === c.photo && c.ageLook.v === AGE_V && c.ageLook.src === srcKey) return c.ageLook;
  const ages = [];
  try{ await tfWarm(['age']); const f = firW ? null : await faceApi();
    const list = [[c.photo, false], [c.photo, true]]; if(cr) list.push([cr.img, false]); if(c.photoFull) list.push([c.photoFull, false]); for(const x of front) list.push([x.k, false]);
    for(const [k, flip] of list){ const b = await DB.get(k).catch(e => (jErr(e,'ageLook'),null)); if(!b) continue; try{ const a = await ageOne(f, b, flip); if(a != null && Number.isFinite(a)) ages.push(a); }catch(e){jErr(e,'ageLook');} }
  }catch(e){jErr(e,'ageLook');}
  if(ep !== tfEpoch && !again) return ageLook(c, true);   // 17.24.1: motorul a repornit la mijloc: vârsta se măsoară din nou, întreagă
  ages.sort((x, y) => x - y);
  const med = ages.length ? (ages.length % 2 ? ages[(ages.length - 1) / 2] : (ages[ages.length / 2 - 1] + ages[ages.length / 2]) / 2) : null, a = med == null ? null : Math.round(med);
  const ph = String((c.faceBox && c.faceBox.k === c.photo && c.faceBox.phys) || '').toLowerCase();
  const minorText = /\b(teen|teenage|teenager|adolescent|schoolgirl|schoolboy|young girl|young boy|child|kid|minor|underage)\b/.test(ph);
  const m = ph.match(/\b(?:aged?|around|about|apparent age[: ]*(?:early|mid|late)?[- ]?)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*years?\b|\b(\d{2})s\b/);
  const ta = m ? +(m[1] || (m[3] ? Math.floor((+m[2] + +m[3]) / 2) : m[4])) : null;
  const young = ageLookYoung(a, ta, minorText, declaredAdultCharacter(c));
  if(c.photo !== portrait) return null;
  c.ageLook = {k:portrait, v:AGE_V, src:srcKey, a, n:ages.length, all:ages.map(x => Math.round(x)), ta, young, at:Date.now()}; saveChars();
  return c.ageLook;
}
const looksYoung = c => !!(c && c.ageLook && c.ageLook.k === c.photo && c.ageLook.young);
// (C) tenul: culoarea pielii din portret (obraji) față de cea din poza nouă; pielea din poza nouă se aduce spre ea (cel mult 60%)
async function skinRef(c){
  if(c.skinRef && c.skinRef.k === c.photo) return c.skinRef.v;
  const b = await DB.get(c.photo).catch(e => (jErr(e,'skinRef'),null)); if(!b) return null;
  const v = await skinOf(b); c.skinRef = {k:c.photo, v}; saveChars(); return v;
}
async function skinOf(blob){
  try{ const fs = await faceDescs(blob); if(!fs.length) return null; const f = fs.sort((a, b) => b.a - a.a)[0], B = f.box;
    const u = URL.createObjectURL(blob); try{ const im = await loadImgEl(u), cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0);
      const s = [0, 0, 0]; let n = 0; for(const [fx, fy] of [[.28, .62], [.72, .62], [.5, .32]]){ const d = g.getImageData(Math.round(B.x + B.w * fx - B.w * .06), Math.round(B.y + B.h * fy - B.h * .05), Math.max(2, Math.round(B.w * .12)), Math.max(2, Math.round(B.h * .1))).data;
        for(let i = 0; i < d.length; i += 4){ s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } }
      return n ? s.map(x => Math.round(x / n)) : null; } finally { URL.revokeObjectURL(u); } }catch(e){jErr(e,'skinOf'); return null; }
}
async function skinLock(c, blob){
  const ref = await skinRef(c).catch(e => (jErr(e,'skinLock'),null)), cur = ref ? await skinOf(blob) : null; if(!ref || !cur) return null;
  const dl = ref.map((v, i) => v - cur[i]), mag = Math.hypot(...dl); if(mag < 8 || mag > 90) return null;   // deja la fel / prea diferit (altă lumină): nu atinge
  const u = URL.createObjectURL(blob);
  try{ const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0);
    const mask = await segMask(im).catch(e => (jErr(e,'skinLock'),null)), A = g.getImageData(0, 0, W, H), d = A.data, k = .6;
    for(let y = 0, i = 0; y < H; y++) for(let x = 0; x < W; x++, i += 4){
      if(mask && mask[Math.min(255, (y * 256 / H) | 0) * 256 + Math.min(255, (x * 256 / W) | 0)] < .5) continue;   // doar persoana
      const e = Math.hypot(d[i] - cur[0], d[i + 1] - cur[1], d[i + 2] - cur[2]); if(e > 70) continue;           // doar ce are culoare de piele
      const w = k * (1 - e / 70); d[i] += dl[0] * w; d[i + 1] += dl[1] * w; d[i + 2] += dl[2] * w; }
    g.putImageData(A, 0, 0); return await new Promise(r => cv.toBlob(r, 'image/jpeg', .94));
  }catch(e){jErr(e,'skinLock'); return null; } finally { URL.revokeObjectURL(u); }
}
/* ═════════ 🎯 10.0 fidelitate măsurată: personajul exact cum e descris ═════════
   Până acum telefonul măsura fața (amprenta) și silueta. Acum măsoară și:
   (F1) CULORILE: părul și ochii față de ten (așa lumina scenei se anulează în mare parte) și tenul, comparate cu portretul;
   (F2) GEOMETRIA FEȚEI: proporții din cele 68 de puncte (ochi, nas, gură, maxilar, bărbie), comparate cu portretul și cu
        unghiurile din fișă care au aceeași întoarcere a capului: prinde „seamănă, dar nu e ea”;
   (F3) VÂRSTA APARENTĂ: același model ca la protecția de vârstă, calibrat pe portret: schițele vizibil mai tinere sau mai mature pierd;
   (F4) PĂRUL: cât coboară sub bărbie (în „înălțimi de față”), cu precizie medie (hainele de culoarea părului se exclud).
   Totul intră în alegerea schiței, în „🔍 De ce arată așa”, în avertismentul de sub poză și în statistica personajului.
   Toleranțele se calibrează singure pe pachetul de identitate (portret, poza întreagă, unghiurile din fișă). Cost: zero. */
const LOOK_V = 2;
const LOOK_TOL = {hair:16, eye:16, skin:16, hl:.6, geo:.09};   // implicite; se calibrează pe personaj între 75% și 150% din ele
const LOOK_RO = {hair:'culoarea părului', eye:'culoarea ochilor', skin:'tenul', geo:'proporțiile feței', hl:'lungimea părului', age:'vârsta aparentă'};
function rgb2lab(r, g, b){
  const f = v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  const t = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const x = t((R * .4124 + G * .3576 + B * .1805) / .95047), y = t(R * .2126 + G * .7152 + B * .0722), z = t((R * .0193 + G * .1192 + B * .9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const labD = (a, b, wl = 1) => Math.hypot((a[0] - b[0]) * wl, a[1] - b[1], a[2] - b[2]);
const labSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const r1 = x => Math.round(x * 10) / 10, r3n = x => Math.round(x * 1000) / 1000;
const medianOf = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
// media culorii unui set de puncte Lab, fără cele îndepărtate de mediană (umbre, reflexii, fire rătăcite)
function labCore(list, far = 22){
  if(!list.length) return null;
  const m = [0, 1, 2].map(i => medianOf(list.map(p => p[i]))), s = [0, 0, 0]; let n = 0;
  for(const p of list) if(labD(p, m) <= far){ s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; n++; }
  return n ? s.map(v => r1(v / n)) : m.map(r1);
}
// proporțiile feței din cele 68 de puncte; yaw = cât e întors capul (0 = din față), open = gura deschisă (bărbia coboară)
function geoOf(lm){
  if(!lm || lm.length < 68) return null;
  const d = (i, j) => Math.hypot(lm[i][0] - lm[j][0], lm[i][1] - lm[j][1]);
  const cen = (a, b) => { let x = 0, y = 0; for(let i = a; i <= b; i++){ x += lm[i][0]; y += lm[i][1]; } return [x / (b - a + 1), y / (b - a + 1)]; };
  const eL = cen(36, 41), eR = cen(42, 47), io = Math.hypot(eL[0] - eR[0], eL[1] - eR[1]), fw = d(0, 16), nose = d(27, 33);
  if(!(io > 4 && fw > 8 && nose > 3)) return null;
  const yaw = ((lm[30][0] - lm[0][0]) - (lm[16][0] - lm[30][0])) / Math.max(1, lm[16][0] - lm[0][0]);
  const browY = (cen(17, 21)[1] + cen(22, 26)[1]) / 2, eyeY = (eL[1] + eR[1]) / 2;
  const open = d(62, 66) / nose > .16;
  const r = [io / fw, (d(36, 39) + d(42, 45)) / 2 / io, d(31, 35) / io, d(48, 54) / io, d(4, 12) / fw, d(6, 10) / fw,
    nose / io, d(57, 8) / nose, d(33, 51) / nose, Math.abs(eyeY - browY) / nose, d(33, 8) / nose].map(r3n);
  return {yaw:r3n(yaw), open, r};
}
const GEO_W = [1, .7, 1, .4, 1, .8, .8, .9, .7, .4, .9];
function geoDist(a, b){
  if(!a || !b || !a.r || !b.r) return null;
  const dy = Math.abs((a.yaw || 0) - (b.yaw || 0)); if(dy >= .15) return null;   // alt unghi: nu se poate compara
  let t = 0, n = 0; const ds = [];
  for(let i = 0; i < GEO_W.length; i++){
    if(!(a.r[i] > 0) || !(b.r[i] > 0)) continue;
    if(i === 6 && (dy >= .08 || Math.abs(a.yaw) > .14)) continue;       // nas / distanța dintre ochi: ține doar din față
    if((i === 7 || i === 10) && (a.open || b.open)) continue;           // bărbia: nu când gura e deschisă
    const d = Math.abs(a.r[i] - b.r[i]) / b.r[i] * GEO_W[i]; t += d; n += GEO_W[i]; ds.push(d);
  }
  if(n < 3) return null;
  ds.sort((x, y) => y - x);   // ca la siluetă: media + cele mai mari 2 diferențe (un maxilar sau un nas diferit nu se pierde în medie)
  return t / n * .5 + (ds[0] + (ds[1] ?? ds[0])) / 2 * .5;
}
// tot ce se poate măsura dintr-o poză despre cum arată: ten, păr (culoare și lungime), ochi, proporțiile feței, vârsta aparentă
async function lookSig(blob, c, o = {}){
  let fs = []; try{ fs = await faceDescs(blob); }catch(e){jErr(e,'lookSig'); return null; }
  if(!fs || !fs.length) return null;
  let f = null;
  if(c && fs.length > 1){ try{ const ref = await refDescs(c); if(ref.length){ const sc = fs.map(x => ({x, d:Math.min(...ref.map(r => fdist(x.d, r)))})).filter(s => Number.isFinite(s.d)).sort((a, b) => a.d - b.d); if(sc.length) f = sc[0].x; } }catch(e){jErr(e,'lookSig');} }
  f = f || fs.slice().sort((a, b) => b.a - a.a)[0];
  if(!f.box) return null;
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W0 = im.naturalWidth, H0 = im.naturalHeight, k = Math.min(1, 1024 / Math.max(W0, H0)), W = Math.max(8, Math.round(W0 * k)), H = Math.max(8, Math.round(H0 * k));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0, W, H);
    const D = g.getImageData(0, 0, W, H).data;
    const lab = (x, y) => { x = Math.round(x); y = Math.round(y); if(x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4; return rgb2lab(D[i], D[i + 1], D[i + 2]); };
    const lm = Array.isArray(f.lm) && f.lm.length >= 68 ? f.lm.map(p => [p[0] * k, p[1] * k]) : null;
    const B = {x:f.box.x * k, y:f.box.y * k, w:f.box.w * k, h:f.box.h * k};
    const my = (a, b) => { let s = 0; for(let i = a; i <= b; i++) s += lm[i][1]; return s / (b - a + 1); };
    const F = lm ? {l:Math.min(lm[0][0], lm[16][0]), r:Math.max(lm[0][0], lm[16][0]), brow:my(17, 26), chin:lm[8][1]} : {l:B.x, r:B.x + B.w, brow:B.y + B.h * .28, chin:B.y + B.h};
    F.w = F.r - F.l; F.h = F.chin - F.brow; F.cx = (F.l + F.r) / 2;
    if(!(F.w > 12 && F.h > 10)) return null;
    const geo = lm ? geoOf(lm) : null, yaw = geo ? geo.yaw : 0;
    // TENUL: obrajii și bărbia (obrazul îndepărtat se sare când capul e întors)
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const spots = lm ? [yaw < -.2 ? null : lerp(lm[2], lm[30], .4), yaw > .2 ? null : lerp(lm[14], lm[30], .4), lerp(lm[8], lm[57], .5)].filter(Boolean)
      : [[B.x + B.w * .28, B.y + B.h * .62], [B.x + B.w * .72, B.y + B.h * .62], [B.x + B.w * .5, B.y + B.h * .32]];
    const sp = [], rad = Math.max(2, Math.round(F.w * .06));
    for(const [sx, sy] of spots) for(let y = -rad; y <= rad; y += Math.max(1, rad >> 2)) for(let x = -rad; x <= rad; x += Math.max(1, rad >> 2)){ const p = lab(sx + x, sy + y); if(p) sp.push(p); }
    const skin = labCore(sp, 16); if(!skin) return null;
    const out = {v:LOOK_V, skin, fw:Math.round(F.w / k), geo};
    // PĂRUL: culoarea de deasupra frunții și de pe lângă față (doar ce e persoană și nu e piele), apoi cât coboară sub bărbie
    let mask = null; if(!o.noHair){ try{ mask = await segMask(im); }catch(e){jErr(e,'lookSig'); mask = null; } }
    if(mask){
      const at = (x, y) => mask[Math.max(0, Math.min(255, Math.round(y / H * 255))) * 256 + Math.max(0, Math.min(255, Math.round(x / W * 255)))];
      const st = Math.max(1, Math.round(F.w / 56)), hp = [];
      for(let y = F.brow - F.h; y <= F.brow - F.h * .15; y += st) for(let x = F.cx - F.w * .7; x <= F.cx + F.w * .7; x += st){
        const p = lab(x, y); if(!p || at(x, y) < .6) continue;
        if(y > F.brow - F.h * .5 && Math.abs(x - F.cx) < F.w * .45 && labD(p, skin) < 13) continue;   // fruntea
        hp.push(p); }
      for(const [x0, x1] of [[F.l - F.w * .42, F.l - F.w * .04], [F.r + F.w * .04, F.r + F.w * .42]])
        for(let y = F.brow - F.h * .3; y <= F.brow + F.h * .55; y += st) for(let x = x0; x <= x1; x += st){ const p = lab(x, y); if(p && at(x, y) >= .6 && labD(p, skin) >= 10) hp.push(p); }
      if(hp.length >= 60){
        const hair = labCore(hp, 22); out.hair = hair; out.hairN = hp.length;
        if(labD(hair, skin) >= 14){   // păr de culoarea pielii: nu se pot despărți, lungimea rămâne nemăsurată
          const like = (x, y) => { const p = lab(x, y); return !!p && at(x, y) >= .5 && labD(p, hair, .6) < 20 && labD(p, skin) >= 9; };
          const dy = Math.max(1, F.h / 20), yMax = Math.min(H - 1, F.chin + F.h * 3.2), xs = Math.max(1, Math.round(F.w / 40));
          let yEnd = null, gap = 0, solid = 0, solidAt = null, amb = false, cut = false, y = F.brow;
          for(; y <= yMax; y += dy){
            let hs = 0, ns = 0, hc = 0, nc = 0;
            for(let x = F.l - F.w * .75; x <= F.r + F.w * .75; x += xs){
              const side = x < F.l + F.w * .05 || x > F.r - F.w * .05, cen = x > F.l + F.w * .25 && x < F.r - F.w * .25;
              if(!side && !(cen && y > F.chin + F.h * .25)) continue;
              const h = like(x, y); if(side){ ns++; if(h) hs++; } else { nc++; if(h) hc++; }
            }
            const fs2 = ns ? hs / ns : 0, fc = nc ? hc / nc : 0;
            if(y > F.chin + F.h * .4 && fs2 >= .6 && fc >= .6){ if(!solid) solidAt = y; if(++solid >= 3){ amb = true; break; } } else solid = 0;   // bloc plin sub bărbie: haine de culoarea părului
            if(fs2 >= .12){ yEnd = y; gap = 0; } else if(++gap > 3) break;
          }
          if(amb && solidAt != null) yEnd = Math.min(yEnd ?? solidAt, solidAt - dy);
          if(!amb && y > yMax && yMax >= H - 2 && yEnd != null && yEnd >= H - 1 - dy * 4) cut = true;   // părul iese din cadru: lungimea e „cel puțin”
          if(yEnd != null){ const hl = Math.max(-.6, Math.min(3.2, (yEnd - F.chin) / F.h));
            if(!(amb && hl > .3 && hl < 1.3)){ out.hl = Math.round(hl * 100) / 100; if(cut) out.hlCut = true; } }   // hainele încep exact unde s-ar termina părul: nesigur
        }
      }
    }
    // OCHII: irisul = partea mai închisă din interiorul conturului ochiului, fără pupilă și gene (cele mai închise) și fără reflexii
    if(lm && !o.noEyes){
      const ep = [];
      for(const [a, far] of [[36, yaw > .25], [42, yaw < -.25]]){
        if(far) continue;
        const pts = lm.slice(a, a + 6), ew = Math.hypot(pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]) / k; if(ew < 14) continue;   // prea mic ca să aibă culoare
        const cx = pts.reduce((s, p) => s + p[0], 0) / 6 / k, cy = pts.reduce((s, p) => s + p[1], 0) / 6 / k, side = ew * 1.25, N = 40;
        const ec = document.createElement('canvas'); ec.width = ec.height = N; const eg = ec.getContext('2d', {willReadFrequently:true});
        eg.drawImage(im, cx - side / 2, cy - side / 2, side, side, 0, 0, N, N);
        const ed = eg.getImageData(0, 0, N, N).data, poly = pts.map(p => [(p[0] / k - cx + side / 2) / side * N, (p[1] / k - cy + side / 2) / side * N]);
        const inside = (x, y) => { let c2 = false; for(let i = 0, j = 5; i < 6; j = i++){ const [xi, yi] = poly[i], [xj, yj] = poly[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c2 = !c2; } return c2; };
        const px = []; for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) if(inside(x + .5, y + .5)){ const i = (y * N + x) * 4; px.push(rgb2lab(ed[i], ed[i + 1], ed[i + 2])); }
        if(px.length < 30) continue;
        px.sort((p, q) => p[0] - q[0]); const dark = px.slice(0, Math.round(px.length * .5)), iris = dark.slice(Math.round(dark.length * .35));
        if(iris.length >= 8) ep.push(...iris);
      }
      if(ep.length >= 16) out.eye = labCore(ep, 18);
    }
    // VÂRSTA APARENTĂ (aceeași rețea ca la protecția de vârstă)
    if(!o.noAge){ try{ await tfWarm(['age']); const fa = firW ? null : await faceApi();
      const m = Math.max(B.w, B.h) * .2, x0 = Math.max(0, B.x - m), y0 = Math.max(0, B.y - m), w = Math.min(W - x0, B.w + m * 2), h = Math.min(H - y0, B.h + m * 2);
      const fc = document.createElement('canvas'); fc.width = Math.max(8, Math.round(w)); fc.height = Math.max(8, Math.round(h)); fc.getContext('2d').drawImage(cv, x0, y0, w, h, 0, 0, fc.width, fc.height);
      const r = firW ? {age:await tfRun('vârsta', () => firAsk('ageFace', {px:fc.getContext('2d').getImageData(0, 0, fc.width, fc.height)}), TF_TO.age)} : await fa.nets.ageGenderNet.predictAgeAndGender(fc); if(r && Number.isFinite(r.age)) out.age = r1(r.age); }catch(e){jErr(e,'lookSig');} }
    return out;
  }catch(e){jErr(e,'lookSig'); return null; } finally { URL.revokeObjectURL(u); }
}
// reperul personajului: portretul (+ poza întreagă și unghiurile din fișă, pentru geometrie pe unghiuri și pentru toleranțe)
const lookKey = c => [c.photo || '', c.photoFull || '', (c.sheet && c.sheet.k === c.photo && c.sheet.at) || 0, LOOK_V].join('|');
const lookInflight = new Map();
function lookRefOf(c, force){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo') return Promise.resolve(null);
  const k = lookKey(c);
  if(!force && c.lookRef && c.lookRef.k === k) return Promise.resolve(c.lookRef.none ? null : c.lookRef);
  if(lookInflight.has(c.id + k)) return lookInflight.get(c.id + k);
  const p = (async () => {
    const pb = await DB.get(c.photo).catch(e => (jErr(e,'lookRefOf'),null)), P = pb ? await lookSig(pb, c) : null;
    if(!P){ if(lookKey(c) === k){ c.lookRef = {k, none:true, at:Date.now()}; saveChars(); } return null; }
    const others = [];
    if(c.photoFull){ const b = await DB.get(c.photoFull).catch(e => (jErr(e,'lookRefOf'),null)); const s = b ? await lookSig(b, c) : null; if(s) others.push({src:'full', s}); }
    for(const x of sheetOf(c)){ if(!faceSheetActive(x)) continue; const b = await DB.get(x.k).catch(e => (jErr(e,'lookRefOf'),null)); const s = b ? await lookSig(b, c) : null; if(s) others.push({src:x.ang, s}); }
    const ref = {k, at:Date.now(), skin:P.skin, hair:P.hair ? labSub(P.hair, P.skin).map(r1) : null, hairAbs:P.hair || null, eye:P.eye ? labSub(P.eye, P.skin).map(r1) : null, geo:[], n:1 + others.length};
    if(P.geo) ref.geo.push(P.geo);
    for(const x of others) if(x.s.geo && x.s.fw >= 70) ref.geo.push(x.s.geo);
    // lungimea părului: portretul, dacă părul se termină în cadru; altfel poza întreagă; altfel „cel puțin”
    const fl = others.find(x => x.src === 'full' && x.s.hl != null && !x.s.hlCut);
    if(P.hl != null && !P.hlCut) ref.hl = P.hl; else if(fl) ref.hl = fl.s.hl; else if(P.hl != null){ ref.hl = P.hl; ref.hlCut = true; }
    const ages = [P.age, ...others.filter(x => x.src !== 'full' && x.src !== 'side').map(x => x.s.age)].filter(a => a != null);
    ref.age = ages.length ? r1(medianOf(ages)) : (c.ageLook && c.ageLook.k === c.photo ? c.ageLook.a : null);
    // toleranțele: cât variază măsurătorile între pozele despre care știm sigur că sunt ea
    const seen = {hair:[], eye:[], skin:[], geo:[], hl:[]};
    for(const x of others){ const q = lookRaw(x.s, {...ref, geo:P.geo ? [P.geo] : []}, ''); for(const m of Object.keys(seen)) if(q[m] != null) seen[m].push(q[m]); }
    ref.tol = {}; ref.cal = {};
    for(const m of Object.keys(seen)){ const v = seen[m].sort((a, b) => a - b), top = v.length >= 4 ? v[v.length - 2] : v[v.length - 1];
      ref.tol[m] = top == null ? LOOK_TOL[m] : Math.round(Math.max(LOOK_TOL[m] * .75, Math.min(LOOK_TOL[m] * 1.5, top * 1.2)) * 1000) / 1000; ref.cal[m] = v.length; }
    if(lookKey(c) === k && charById(c.id)){ c.lookRef = ref; await saveChars(); }
    return ref;
  })().catch(e => (jErr(e,'lookRefOf'),null)).finally(() => lookInflight.delete(c.id + k));
  lookInflight.set(c.id + k, p); return p;
}
// ce schimbă scena în mod legitim (și deci nu se compară)
const LOOK_HAT = /\b(hat|cap|beanie|hood|hoodie up|helmet|towel on (her|his) head|headscarf|scarf over|veil|wig)\b/i;
const LOOK_HAIRUP = /\b(ponytail|pony tail|bun|updo|up-do|braids?|braided|pigtails|hair (is )?(tied|up|pulled back|clipped|pinned|in a)|tied back|pulled back)\b/i;
const LOOK_WET = /\b(wet hair|damp hair|in the shower|showering|swimming|in the pool|in the sea|soaked|rain-soaked)\b/i;
const LOOK_DYE = /\b(dyed|hair colou?r|highlights|bleached|new hair)\b/i;
const LOOK_EYEOFF = /\b(sunglasses|eyes closed|closed eyes|asleep|sleeping|winking|blindfold)\b/i;
const LOOK_LIGHT = /\b(warm (?:lamp ?)?light|lamp ?light|lamplight|warm glow|dim(?:ly lit| light)|evening light|fireplace|neon|candle ?light|candles|red light|blue light|purple light|pink light|colou?red light|disco|club lights?|stage lights?|fire ?light|campfire|sunset|golden hour|dusk|night ?club|string lights|tv light|screen light)\b/i;   // lumină colorată: tenul și părul nu se mai pot compara cinstit
// distanțele brute (fără praguri)
function lookRaw(sig, ref, shot){
  const t = String(shot || ''), o = {};
  if(!sig || !ref) return o;
  const lit = LOOK_LIGHT.test(t);
  if(sig.skin && ref.skin && !lit) o.skin = r1(labD(sig.skin, ref.skin, .5));
  if(sig.hair && ref.hair && !LOOK_HAT.test(t) && !LOOK_WET.test(t) && !LOOK_DYE.test(t)) o.hair = r1(labD(labSub(sig.hair, sig.skin), ref.hair, .7));
  if(sig.eye && ref.eye && !LOOK_EYEOFF.test(t)) o.eye = r1(labD(labSub(sig.eye, sig.skin), ref.eye, .5));
  if(sig.hl != null && ref.hl != null && !LOOK_HAT.test(t) && !LOOK_HAIRUP.test(t)){
    const d = sig.hl - ref.hl;
    if(sig.hlCut && ref.hlCut) ; else if(sig.hlCut){ if(d > 0) o.hl = Math.round(d * 100) / 100; } else if(ref.hlCut){ if(d < 0) o.hl = Math.round(-d * 100) / 100; } else o.hl = Math.round(Math.abs(d) * 100) / 100;
    if(o.hl != null) o.hlDir = d > 0 ? 1 : -1;
  }
  if(sig.geo && ref.geo && ref.geo.length){ let best = null; for(const g of ref.geo){ const d = geoDist(sig.geo, g); if(d != null && (best == null || d < best)) best = d; } if(best != null) o.geo = r3n(best); }
  if(sig.age != null && ref.age != null) o.age = r1(sig.age - ref.age);
  return o;
}
// distanțele + cât pierde poza la alegere (pen) + ce e clar în afara toleranței (bad)
function lookCmp(sig, ref, shot, c){
  if(!sig || !ref) return null;
  const q = lookRaw(sig, ref, shot), ageInfo=ageEstimateInfo(sig,ref,c); q.age=ageInfo.delta; q.ageInfo=ageInfo; const T = {...LOOK_TOL, ...(ref.tol || {})}, bad = [];
  const ex = (d, t) => d == null ? 0 : Math.max(0, Math.min(1.5, (d - t) / t));
  const wH = c ? pfbW(c, 'hair') : 1, wA = c ? pfbW(c, 'age') : 1, wF = c ? pfbW(c, 'face') : 1;
  let pen = .05 * ex(q.hair, T.hair) * wH + .03 * ex(q.eye, T.eye) + .03 * ex(q.skin, T.skin) + .03 * ex(q.hl, T.hl) * wH;
  if(q.geo != null) pen += Math.min(.12, .8 * Math.max(0, q.geo - T.geo * .6)) * wF;
  if(q.age != null){ const a = q.age; pen += (a < -6 ? Math.min(.12, (-a - 6) * .02) : a > 6 ? Math.min(.06, (a - 6) * .012) : 0) * wA; }   // mai tânără decât reperul: pierde dublu
  if(q.hair != null && q.hair > T.hair * 2) bad.push('hair');
  if(q.eye != null && q.eye > T.eye * 2.2) bad.push('eye');
  if(q.skin != null && q.skin > T.skin * 2.2) bad.push('skin');
  if(q.geo != null && q.geo > T.geo * 1.8) bad.push('geo');
  if(q.hl != null && q.hl > Math.max(1, T.hl * 2)) bad.push('hl');
  if(q.age != null && (q.age <= -9 || q.age >= 12)) bad.push('age');
  return {...q, pen:r3n(pen), bad};
}
const lookOn = (c, opt = {}) => !!c && !!c.photo && (c.stil || 'photo') === 'photo' && !opt.together && !opt.partner && !opt.noChar;
async function lookOf(c, blob, shot, opt = {}){
  if(!lookOn(c, opt) || !blob) return null;
  try{ const ref = await lookRefOf(c); if(!ref) return null; const sig = await lookSig(blob, c); return sig ? lookCmp(sig, ref, shot, c) : null; }catch(e){jErr(e,'lookOf'); return null; }
}
const lookPen = x => x && x.lk && x.lk.pen ? x.lk.pen : 0;
const lookBadOf = lk => lk && lk.bad && lk.bad.length ? lk.bad : null;
/* 10.4: încă o persoană în poză (generatorul o adaugă uneori, mai ales la „telefon sprijinit”): se numără fețele în telefon
   (aceeași detectare ca la măsurarea feței, deja făcută); o față de cel puțin 45% din mărimea celei principale = încă o persoană.
   Nu la pozele împreună / cu alte persoane și nu la oglindă (reflexia e tot ea). */
const crowdOn = (shot, opt = {}) => !opt.together && !opt.partner && !opt.people && !/\bmirror\b/i.test(String(shot || ''));
async function extraPeople(blob){
  try{ const fs = await faceDescs(blob); if(fs.length < 2) return 0;
    const h = f => f && f.box ? f.box.h : 0, mx = Math.max(...fs.map(h)); return fs.filter(f => h(f) >= mx * .45).length - 1; }
  catch(e){jErr(e,'extraPeople'); return 0; }
}
const crowdPen = x => x && x.np > 0 ? .35 : 0;
const lookLite = lk => lk ? {h:lk.hair ?? null, e:lk.eye ?? null, s:lk.skin ?? null, g:lk.geo ?? null, l:lk.hl ?? null, a:lk.age ?? null, p:lk.pen, bad:lk.bad && lk.bad.length ? lk.bad : undefined} : null;
// nota culorilor și proporțiilor, 0-100 (pentru etalon și statistică)
const lookPct = lk => lk == null ? null : Math.round(100 * (1 - Math.min(1, (lk.p ?? lk.pen ?? 0) / .2)));
function lookLineRo(L, c){
  if(!L) return '';
  const T = {...LOOK_TOL, ...((c && c.lookRef && c.lookRef.tol) || {})}, ok = (d, t) => d == null ? null : d <= t ? '✅' : d <= t * 2 ? '➖' : '⚠️', p = [];
  const add = (k, d, t, txt) => { const s = ok(d, t); if(s) p.push(`${s} ${txt}`); };
  add('hair', L.h, T.hair, 'părul (culoare)'); add('eye', L.e, T.eye, 'ochii'); add('skin', L.s, T.skin, 'tenul'); add('geo', L.g, T.geo, 'proporțiile feței'); add('hl', L.l, T.hl, 'lungimea părului');
  if(L.a != null) p.push(`${Math.abs(L.a) <= 6 ? '✅' : Math.abs(L.a) < 10 ? '➖' : '⚠️'} vârsta aparentă ${L.a > 0 ? '+' : ''}${String(Math.round(L.a))} ani`);
  return p.join(' · ');
}
/* ───── 10.0 (F5, F6, F7): descrierea față de poze ─────
   (F5) AUDIT: un singur apel pe personaj: ce ai scris (Aspect, „Cum arată, pentru poze”, descrierea din creator) se confruntă cu
        portretul și cu poza întreagă. La fiecare contradicție alegi tu cine are dreptate: poza (textul se corectează) sau textul
        (trăsătura devine obligatorie și trece peste reper).
   (F6) TRĂSĂTURI OBLIGATORII: o listă scurtă de puncte verificabile cu da / nu. Verificarea pozei răspunde punct cu punct, doar
        pentru ce se vede; ce pică se repară țintit (fața, părul) sau intră în corectura pozei următoare.
   (F7) SEMNE CU POZIȚIE: alunițe, tatuaje, piercinguri, fiecare cu zona și un decupaj din reper; ajung la generator și la
        verificare doar când zona e în cadru. Le poți scoate pe cele greșite. */
const hashS = s => { let h = 5381; s = String(s); for(let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const AUD_FIELDS = {aspect:{p:'aspect', l:'Aspect'}, phys:{p:'physUser', l:'Cum arată, pentru poze'}, creator:{p:'appPrompt', l:'Descrierea din creator'}};
const auditKey = c => hashS(['body-audit-2', c.photo || '', c.photoFull || '', chatBodyKey(c), ...Object.values(AUD_FIELDS).map(f => c[f.p] || '')].join('\u0001'));
const auditOf = c => c && c.audit ? c.audit : null;
const auditFresh = c => !!(c && c.audit && c.audit.k === auditKey(c));
const auditOpen = c => auditFresh(c) ? (c.audit.v || []).filter(x => !x.st) : [];
const MUST_MAX = 8, MUST_ZONES = ['eyes', 'face', 'hair', 'skin', 'body', 'marks', 'glasses', 'hands'];
// cele automate (citite din poze) țin doar cât pozele sunt aceleași; cele puse de tine rămân
const mustOf = c => c && c.must && Array.isArray(c.must.v) ? c.must.v.filter(x => x && x.en && !x.off && (x.src !== 'auto' || c.must.k === marksKey(c))).slice(0, MUST_MAX) : [];
const mustOver = c => mustOf(c).filter(x => x.over).map(x => x.en);
const MARK_ZONES = ['face', 'neck', 'chest', 'shoulder', 'arm', 'hand', 'belly', 'back', 'hip', 'leg', 'foot'];
const MARK_ZONE_RO = {face:'față', neck:'gât', chest:'piept', shoulder:'umăr', arm:'braț', hand:'mână', belly:'abdomen', back:'spate', hip:'șold', leg:'picior', foot:'laba piciorului'};
const MARK_IN = {close:['face', 'neck'], mid:['face', 'neck', 'chest', 'shoulder', 'arm', 'hand', 'belly', 'hip'], full:['face', 'neck', 'chest', 'shoulder', 'arm', 'hand', 'belly', 'hip', 'leg', 'foot']};
const marksKey = c => (c.photo || '') + '|' + (c.photoFull || '');
const marksPosOf = c => c && c.marksPos && c.marksPos.k === marksKey(c) && Array.isArray(c.marksPos.v) ? c.marksPos.v : null;
// semnele pentru o scenă: doar cele din zonele care intră în cadru (fără scenă: toate). Fără audit: lista din pașaport, ca înainte.
function marksFor(c, id, shot){
  const mp = marksPosOf(c);
  if(!mp || !mp.length) return id && Array.isArray(id.marks) ? id.marks : [];
  const live = mp.filter(m => !m.off && m.en);
  if(!shot) return live.map(m => m.en).slice(0, 10);
  const fr = framingOf(shot).k, t = cleanPhotoScene(shot).toLowerCase(), back = /\b(from behind|from the back|back view|rear view|seen from behind|(her|his) back to the camera)\b/.test(t);
  return live.filter(m => m.zone === 'back' ? back : (MARK_IN[fr] || MARK_IN.full).includes(m.zone)).map(m => m.en).slice(0, 8);
}
function bodyAuditEvidence(conflict, description, bodyImage){
  return conflict.visible === true && Number(conflict.img) === bodyImage && !!conflict.quote && description.includes(conflict.quote);
}
async function auditRun(c, signal){
  if(!c || !c.photo) throw new Error('Personajul nu are poză de profil.');
  if(!aiReady()) throw new Error('Pune cheia Anthropic în Setări.');
  const k0 = auditKey(c), portrait = c.photo, whole = c.photoFull;
  const pb = await DB.get(portrait), fb = whole ? await DB.get(whole).catch(e => (jErr(e,'auditRun'),null)) : null; if(!pb) throw new Error('Nu găsesc poza de profil.');
  const images = [await blobToB64(await toJpeg(pb, 1280, .88))]; if(fb) images.push(await blobToB64(await toJpeg(fb, 1280, .88)));
  const texts = Object.entries(AUD_FIELDS).map(([k, f]) => `[${k}] ${String(c[f.p] || '').trim().slice(0, 1400) || '(empty)'}`).join('\n');
  const meta = {};
  const bodyImage = fb && chatBodyKey(c) !== portrait ? 2 : 1;
  const out = await stream('You audit a character sheet against its reference photos for an image generator. Be precise and literal. Answer with JSON only.', [{role:'user', images, text:
`Image 1 is the character's portrait${fb ? '; image 2 is the same character\'s full-body photo' : ''}. Below are the written descriptions (Romanian). Compare ONLY permanent physical traits: apparent age, face shape, eye color and shape, eyebrows, nose, lips, skin tone, freckles, moles, scars, tattoos, piercings, glasses, hair color, hair length, hair texture, fringe, height impression, build, bust, waist, hips, legs. IGNORE clothing, jewelry, makeup, expression, pose, background, light and personality. For body traits, use image ${bodyImage} as the authoritative reference. Only report a conflict if that specific proportion is plainly visible there and genuinely contradicts a literal statement. Omit apparent differences caused by crop, pose, perspective or clothing. Never infer precise measurements. For body conflicts include "visible":true and "img":${bodyImage}.

TEXTS:
${texts}

Return JSON only, with three lists:
1. "conflicts": every place where a text clearly CONTRADICTS what is visible in the photos (not things that are merely missing or not visible). For each: "field" (aspect | phys | creator), "trait" (Romanian, 1-3 words, e.g. "culoarea ochilor"), "text" (what the text says, Romanian, short), "photo" (what the photo shows, Romanian, short), "quote" (the EXACT contiguous words copied from that text which state the wrong trait, as short as possible), "fix" (the replacement for the quote, same language and grammar, stating what the photo shows), "en" (what the TEXT says, a short English phrase for an image generator, e.g. "green eyes"), "zone" (eyes | face | hair | skin | body | marks | glasses). Empty list if there are none.
2. "traits": up to ${MUST_MAX} permanent traits that define this person and that a stranger could check in a photo with yes or no, the most distinctive first, taken from the PHOTOS (eye color, hair color and length, fringe or no fringe, glasses or none, skin tone, a visible mole, build...). For each: "ro" (Romanian, max 6 words), "en" (English, max 8 words), "zone" (eyes | face | hair | skin | body | marks | glasses).
3. "marks": every PERMANENT mark you can see (moles, beauty marks, scars, birthmarks, tattoos, piercings, freckle patches). For each: "ro" (Romanian, with the exact place; left/right = the PERSON'S left/right), "en" (the same in English), "zone" (face | neck | chest | shoulder | arm | hand | belly | back | hip | leg | foot), "img" (1 or 2: the image where it is seen best), "x" and "y" (its center as fractions 0-1 of that image, origin top-left). Empty list if there are none.
JSON: {"conflicts":[],"traits":[],"marks":[]}`}], {max:1500, signal, cid:c.id, tag:'profil', meta});
  if(meta.stop && meta.stop !== 'end_turn') throw new Error('Răspunsul a venit tăiat. Încearcă din nou.');
  const j = parseJSON(out); if(!j || typeof j !== 'object') throw new Error('Răspuns neașteptat de la AI. Încearcă din nou.');
  const S1 = (x, n) => faraLiniute(String(x || '').trim()).slice(0, n), E1 = (x, n) => String(x || '').trim().replace(/\s+/g, ' ').slice(0, n);
  const conflicts = (Array.isArray(j.conflicts) ? j.conflicts : []).map(x => ({id:uid(), field:AUD_FIELDS[x && x.field] ? x.field : '', trait:S1(x && x.trait, 40), text:S1(x && x.text, 120), photo:S1(x && x.photo, 120),
    quote:String(x && x.quote || '').trim().slice(0, 200), fix:String(x && x.fix || '').trim().slice(0, 200), en:E1(x && x.en, 80), zone:MUST_ZONES.includes(x && x.zone) ? x.zone : 'face', visible:x?.visible, img:x?.img, st:''})).filter(x => x.field && x.trait && x.photo && (x.zone !== 'body' || bodyAuditEvidence(x,String(c[AUD_FIELDS[x.field].p] || ''),bodyImage))).slice(0, 10);
  const traits = (Array.isArray(j.traits) ? j.traits : []).map(x => ({id:uid(), ro:S1(x && x.ro, 60), en:E1(x && x.en, 80), zone:MUST_ZONES.includes(x && x.zone) ? x.zone : 'face', src:'auto'})).filter(x => x.ro && x.en).slice(0, MUST_MAX);
  const marks = (Array.isArray(j.marks) ? j.marks : []).map(x => ({id:uid(), ro:S1(x && x.ro, 110), en:E1(x && x.en, 140), zone:MARK_ZONES.includes(x && x.zone) ? x.zone : 'face', img:+(x && x.img) === 2 && fb ? 2 : 1,
    x:Math.max(0, Math.min(1, +(x && x.x) || 0)), y:Math.max(0, Math.min(1, +(x && x.y) || 0))})).filter(x => x.ro && x.en.length > 3).slice(0, 10);
  if(auditKey(c) !== k0 || !charById(c.id)) throw new Error('Descrierea sau pozele s-au schimbat între timp. Încearcă din nou.');
  // decupajele semnelor (ca să vezi despre ce e vorba și să le scoți pe cele greșite)
  const old = marksPosOf(c) || (c.marksPos && c.marksPos.v) || [], offEn = old.filter(m => m.off).map(m => m.en.toLowerCase());
  for(const m of marks){ try{ m.crop = await saveImg(await markCrop(m.img === 2 ? fb : pb, m.x, m.y)); }catch(e){jErr(e,'auditRun');} if(offEn.includes(m.en.toLowerCase())) m.off = true; }
  for(const m of old) if(m.crop) delImg(m.crop).catch(e => jErr(e,'auditRun'));
  c.marksPos = {k:marksKey(c), v:marks, at:Date.now()};
  // trăsăturile: cele puse de tine (sau alese „textul are dreptate”) rămân; cele automate se înlocuiesc
  const mine = ((c.must && c.must.v) || []).filter(x => x && x.src !== 'auto'), seen = new Set(mine.map(x => x.en.toLowerCase()));
  c.must = {k:marksKey(c), v:[...mine, ...traits.filter(x => !seen.has(x.en.toLowerCase()))].slice(0, MUST_MAX), at:Date.now()};
  c.audit = {k:k0, at:Date.now(), v:conflicts, n:conflicts.length, img:fb ? 2 : 1};
  await saveChars();
  return c.audit;
}
async function markCrop(blob, x, y){
  const u = URL.createObjectURL(blob);
  try{ const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, side = Math.max(48, Math.min(W, H) * .24), sx = Math.max(0, Math.min(W - side, x * W - side / 2)), sy = Math.max(0, Math.min(H - side, y * H - side / 2));
    const cv = document.createElement('canvas'); cv.width = cv.height = 224; cv.getContext('2d').drawImage(im, sx, sy, side, side, 0, 0, 224, 224);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .86));
  } finally { URL.revokeObjectURL(u); }
}
// traducerea lui „Cum arată, pentru poze” (aceeași ca la Salvează)
async function physTranslate(c, t){
  return aiReady() ? faraLiniute((await stream('You translate physical descriptions for an image generator. Answer with the English translation only.', [{role:'user', text:'Translate to concise, neutral English (comma-separated traits, keep every detail, no additions):\n' + t}], {max:250, aux:true, cid:c.id})).trim()).slice(0, 500) : t;
}
// rezolvarea unei contradicții: 'photo' = poza are dreptate (textul se corectează), 'text' = textul are dreptate (devine obligatoriu), 'skip'
async function auditResolve(c, id, how){
  const a = auditOf(c), x = a && (a.v || []).find(y => y.id === id); if(!x) return {ok:false};
  let note = '';
  if(how === 'photo'){
    const f = AUD_FIELDS[x.field], cur = String(c[f.p] || '');
    if(x.quote && x.fix && cur.includes(x.quote)){
      c[f.p] = cur.replace(x.quote, x.fix);
      if(x.field === 'phys'){ c.physAuto = false; try{ c.physEn = await physTranslate(c, c.physUser); }catch(e){jErr(e,'auditResolve'); note = 'Textul în română e corectat; traducerea pentru generator se reface la următorul „Salvează” din „Cum arată, pentru poze”.'; } }
      x.st = 'photo';
    } else { x.st = 'manual'; note = `N-am găsit exact cuvintele în „${f.l}”. Corectează acolo de mână: ${x.trait} → ${x.photo}.`; }
  } else if(how === 'text'){
    const v = ((c.must && c.must.v) || []).filter(m => !(m.over && m.zone === x.zone && m.cf === x.trait));
    v.unshift({id:uid(), ro:`${x.trait}: ${x.text}`.slice(0, 80), en:x.en || x.text, zone:x.zone, src:'text', over:true, cf:x.trait});
    c.must = {k:(c.must && c.must.k) || marksKey(c), v:v.slice(0, MUST_MAX), at:Date.now()}; x.st = 'text';
    note = `„${x.text}” e acum trăsătură obligatorie și trece peste poza de reper. Poza de profil arată altceva, deci pozele o pot contrazice uneori: cel mai sigur e să refaci și portretul.`;
  } else x.st = 'skip';
  a.k = auditKey(c); a.n = (a.v || []).filter(y => !y.st).length;
  await saveChars();
  return {ok:true, note};
}
const mustZoneGuess = t => { t = String(t).toLowerCase(); return /\b(ochi|eyes?)\b/.test(t) ? 'eyes' : /\b(p[ăa]r|breton|hair|fringe|bangs)\b/.test(t) ? 'hair' : /\b(ochelari|glasses)\b/.test(t) ? 'glasses' : /\b(aluni[țt]|tatuaj|cicatric|piercing|pistrui|mole|tattoo|scar|freckle)/.test(t) ? 'marks' : /\b(ten|piele|skin)\b/.test(t) ? 'skin' : /\b(m[âa]ini|unghii|hands?|nails?)\b/.test(t) ? 'hands' : /\b(corp|siluet|bust|talie|[șs]olduri|picioare|[îi]n[ăa]l[țt]|body|build|waist|hips|legs|tall|short)/.test(t) ? 'body' : 'face'; };
async function mustAdd(c, ro){
  ro = faraLiniute(String(ro || '').trim()).slice(0, 80); if(!ro) return false;
  const cur = (c.must && c.must.v) || []; if(cur.filter(x => !x.off).length >= MUST_MAX) throw new Error(`Cel mult ${MUST_MAX} trăsături: scoate una întâi.`);
  let en = ro;
  if(aiReady()) en = String(await stream('You translate one physical trait for an image generator. Answer with the short English phrase only.', [{role:'user', text:ro}], {max:60, aux:true, cid:c.id})).trim().replace(/^["'\s]+|["'.\s]+$/g, '').slice(0, 80) || ro;
  c.must = {k:(c.must && c.must.k) || marksKey(c), v:[{id:uid(), ro, en, zone:mustZoneGuess(ro + ' ' + en), src:'tu'}, ...cur].slice(0, MUST_MAX + 4), at:Date.now()}; await saveChars(); return true;
}
// ce trăsături obligatorii au picat des în ultimele poze (intră în corectură de la prima încercare)
function mustWeak(c){
  const log = (c && c.fid) || [], cnt = {};
  for(const e of log.slice(-12)) for(const t of e.mm || []) cnt[t] = (cnt[t] || 0) + 1;
  const live = new Set(mustOf(c).map(x => x.en));
  return Object.keys(cnt).filter(t => cnt[t] >= 2 && live.has(t));
}
const mustCorr = c => { const w = [...new Set([...mustOver(c), ...mustWeak(c)])]; return w.length ? 'must be exactly: ' + w.join('; ') : ''; };
/* ───── 10.0 (F9, F10, F11): repere din chat cu acordul tău, set-etalon, statistica fidelității ───── */
// (F11) jurnalul de fidelitate al personajului: fiecare poză făcută cu el lasă o linie (cel mult 80), fără nicio cerere în plus
const FID_MAX = 80;
function fidLog(c, r, opt = {}){
  if(!c || !r || opt.together || opt.noChar || (c.stil || 'photo') !== 'photo') return null;
  const e = {t:Date.now(), k:opt.kind || 'chat', fd:r.fd != null ? r3n(r.fd) : null, bd:r.bd != null ? r3n(r.bd) : null, ...(fdModeNow() === 'a' ? {j:'a'} : {})};   // 14.0: judecătorul
  if(r.faceWarn != null) e.fw = r.faceWarn; if(r.bodyWarn != null) e.bw = r.bodyWarn;
  const L = lookLite(r.lk); if(L) e.lk = L;
  if(r.check && r.check.mustMiss && r.check.mustMiss.length) e.mm = r.check.mustMiss.map(x => x.en).slice(0, 6);
  if(r.check && r.check.must) e.mn = r.check.must.filter(x => x != null).length;
  c.fid = (c.fid || []).concat(e).slice(-FID_MAX); saveChars();
  return e;
}
function fidRej(c, m, k){ const e = c && m && m.fidT ? (c.fid || []).find(x => x.t === m.fidT) : null; if(e){ e.rej = k || 'alta'; saveChars(); } }
// pozele făcute înainte de 10.0: ce s-a păstrat pe mesaje (fața, corpul, avertismentele) intră o dată în jurnal
async function fidBackfill(c){
  if(!c || c.fidBF) return 0;
  const add = [];
  try{ for(const t of threadsOf(c)){ const ch = await DB.get(chatKey(c.id, t.id)); if(!ch || !Array.isArray(ch.msgs)) continue;
    for(const m of ch.msgs){ if(!m || !m.img || m.err || m.role !== 'ai' || m.together || m.people || !m.gen || m.gen.fd == null || m.fidT) continue;
      const e = {t:m.ts || 0, k:m.gen.kind || 'chat', fd:m.gen.fd, bd:m.bd != null ? m.bd : null, old:1}; if(m.faceWarn != null) e.fw = m.faceWarn; if(m.bodyWarn != null) e.bw = m.bodyWarn; add.push(e); } } }catch(e){jErr(e,'fidBackfill');}
  c.fid = add.concat(c.fid || []).sort((a, b) => a.t - b.t).slice(-FID_MAX); c.fidBF = 1; await saveChars();
  return add.length;
}
function statsOf(c){
  const all = ((c && c.fid) || []).filter(e => e.k !== 'etalon'), avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null;
  const F = all.filter(e => e.fd != null).map(e => idPct(e.fd)), B = all.filter(e => e.bd != null).map(e => bodyPct(e.bd)), L = all.filter(e => e.lk).map(e => lookPct(e.lk));
  const warn = all.filter(e => e.fw != null || e.bw != null || (e.lk && e.lk.bad)).length;
  const cnt = {}, rej = {}, mm = {}; let nl = 0, nm = 0;
  for(const e of all){ if(e.lk){ nl++; for(const k of e.lk.bad || []) cnt[k] = (cnt[k] || 0) + 1; } if(e.rej) rej[e.rej] = (rej[e.rej] || 0) + 1; if(e.mn){ nm++; } for(const t of e.mm || []) mm[t] = (mm[t] || 0) + 1; }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const s = {n:all.length, face:avg(F), body:avg(B), look:avg(L), nf:F.length, nb:B.length, nl, nm, warn, warnPct:all.length ? Math.round(100 * warn / all.length) : null,
    face10:F.length >= 14 ? avg(F.slice(-10)) : null, facePrev:F.length >= 14 ? avg(F.slice(0, -10).slice(-10)) : null, issues:top(cnt), rej:top(rej), must:top(mm), hints:[]};
  if(s.n < 5) s.hints.push('Sunt puține poze măsurate: cifrele devin de încredere după 5-10 poze.');
  else {
    if(s.face != null && s.face < 72) s.hints.push('Fața iese departe de portret în medie: portretul e reperul slab. Ajută un portret clar, din față, cu lumină uniformă, cu fața mare în cadru; apoi „↻ Refă fișa”.');
    if(s.body != null && s.body < 70) s.hints.push(c.photoFull ? (c.fullOwn ? 'Corpul iese des altfel decât în poza întreagă: verifică dacă în ea se văd clar umerii, șoldurile și genunchii, din față, în picioare.' : 'Corpul iese des altfel: poza întreagă e generată din portret. O poză întreagă urcată de tine dă corpul exact.') : 'Nu există poză întreagă, deci corpul e aproximat din text: „🧍 Fă-i poza întreagă”.');
    if(!sheetOf(c).length && sheetOn(c)) s.hints.push('Fișa feței lipsește: „🧩 Fă fișa acum”.');
    const i0 = s.issues[0]; if(i0 && s.nl >= 5 && i0[1] / s.nl >= .25) s.hints.push(`${LOOK_RO[i0[0]][0].toUpperCase() + LOOK_RO[i0[0]].slice(1)} diferă des (${i0[1]} din ${s.nl} poze): rulează „🔎 Verifică descrierea cu pozele” și, dacă textul e corect, pune trăsătura la „obligatorii”.`);
    if(s.warnPct != null && s.warnPct <= 10 && (s.face == null || s.face >= 80)) s.hints.push('Reperele acestui personaj sunt bune: pozele ies constant aproape de el.');
  }
  return s;
}
// (F9) o poză din chat poate deveni reper doar dacă o alegi tu și doar dacă e foarte aproape de portret (fața) și de poza întreagă (corpul)
const GROW_FD = .30;
function refCanGrow(c, m){
  if(!c || !m || !m.img || m.role !== 'ai' || m.together || m.people || m.isRef || !m.gen || m.gen.fd == null || (c.stil || 'photo') !== 'photo') return false;
  if((c.refs || []).length && !c.refsAuto) return false;   // reperele puse de tine rămân
  return m.gen.fd <= GROW_FD && (m.bd == null || m.bd <= bodyMax(c)) && m.faceWarn == null && m.bodyWarn == null && !(m.lookWarn && m.lookWarn.length);
}
async function refGrow(c, m){
  if(!refCanGrow(c, m)) return false;
  const b = await DB.get(m.img).catch(e => (jErr(e,'refGrow'),null)); if(!b) return false;
  const ok = await maybeGoodRef(c, b, {max:GROW_FD, consent:true});
  if(ok){ m.isRef = 1; if(chat && chat.msgs.includes(m)) await saveChat(); }
  return ok;
}
// (F10) set-etalon: 6 scene fixe, îmbrăcate, de zi cu zi; aceleași de fiecare dată, ca cifrele să se poată compara
const ETALON = [   // 10.2: {o} = hainele din poza ei, citite o dată; telefonul sprijinit în loc de „făcută de altcineva” (apărea a doua persoană)
  ['selfie', 'Selfie de aproape', 'close-up selfie at home in the living room, wearing {o}, relaxed friendly smile, soft daylight from a window, nobody else in the photo'],
  ['full', 'Corp întreg', 'full-body photo taken with the phone propped up on a shelf with the self-timer, standing in the living room at home, wearing {o}, arms relaxed, daylight from a window, the whole body visible from head to feet, nobody else in the photo'],
  ['sit', 'Așezată', 'sitting on the couch at home, wearing {o}, photo taken with the phone propped up on a shelf with the self-timer, the whole body visible, afternoon light, nobody else in the photo'],
  ['side', 'Din profil', 'full-body photo taken with the phone propped up with the self-timer, side view, in profile, standing by the window at home, wearing {o}, daylight, nobody else in the photo'],
  ['sun', 'Afară, ziua', 'selfie outdoors on a sunny terrace in bright daylight, wearing {o}, medium shot from the head to the waist, smiling at the camera, nobody else in the photo'],
  ['warm', 'Seara, lumină caldă', 'selfie at home in the evening, warm lamp light, wearing {o}, medium shot from the head to the waist, looking at the camera, nobody else in the photo']];
const ETALON_KEEP = 4;
let etalonJob = null;
const etalonOf = c => c && Array.isArray(c.etalon) ? c.etalon : [];
function etalonScore(row){
  if(!row || row.err) return null;
  if(row.np > 0) return 20;   // 10.4: altcineva în poză: scena a ieșit greșit, oricât ar semăna ea
  const f = row.fd != null ? idPct(row.fd) : null, b = row.bd != null ? bodyPct(row.bd) : null, l = lookPct(row.lk);
  let t = 0, n = 0; for(const [v, w] of [[f, .5], [b, .3], [l, .2]]) if(v != null){ t += v * w; n += w; }
  return n ? Math.round(t / n) : null;
}
async function etalonGo(c, onStep = () => {}){
  if(etalonJob) throw new Error('Setul rulează deja.');
  if(!c || !c.photo || S.imgProv !== 'runware') throw new Error('Setul-etalon are nevoie de poze pornite și de o poză de profil.');
  if(busy) throw new Error('Așteaptă să se termine poza din conversație.');
  if(typeof call !== 'undefined' && call) throw new Error('Nu în timpul unui apel.');
  const ac = new AbortController(), run = {id:uid(), at:Date.now(), ver:APP_VER, mdl:'', rows:[]}, rw0 = rwDay().usd;
  etalonJob = {cid:c.id, ac, i:0};
  try{
    try{ await lookRefOf(c); }catch(e){jErr(e,'etalonGo');}
    const outfit = await outfitOf(c); run.set = 2; run.outfit = outfit; run.sig = refsSig(c);   // 10.2; 11.3 (E2)
    for(let i = 0; i < ETALON.length; i++){
      const [key, , tpl] = ETALON[i], shot = etalonShot(tpl, outfit); etalonJob.i = i; onStep(i, key);
      const row = {k:key}, t0 = performance.now();
      try{
        const r = await renderPerson(c, shot, ac.signal, {kind:'etalon', tag:'etalon', tm:{t0, s:{}}});
        addUsage(c.id, imgPrice(), 'img', null, 'etalon');
        row.img = await saveImg(r.blob); row.fd = r.fd != null ? r3n(r.fd) : null; row.bd = r.bd != null ? r3n(r.bd) : null; row.lk = lookLite(r.lk);
        if(r.np > 0) row.np = r.np; if(r.faceWarn != null) row.fw = r.faceWarn; if(r.bodyWarn != null) row.bw = r.bodyWarn; if(r.gen && r.gen.mdl) run.mdl = r.gen.mdl;
      }catch(e){ if(e.name === 'AbortError'){ run.part = true; break; } row.err = String(e.message || e).slice(0, 160); }
      row.ms = Math.round(performance.now() - t0); row.s = etalonScore(row); run.rows.push(row);
    }
    etalonStats(run);   // 11.2
    run.usd = Math.round((rwDay().usd - rw0) * 1e4) / 1e4;
    if(run.rows.length && charById(c.id)){
      const prev = etalonOf(c), all = prev.filter(r => r.set === 2).concat(run), drop = prev.filter(r => r.set !== 2).concat(all.slice(0, Math.max(0, all.length - ETALON_KEEP)));   // 10.2: rulările cu scenele vechi nu se mai compară
      c.etalon = all.slice(-ETALON_KEEP); await saveChars();
      for(const d of drop) for(const x of d.rows || []) if(x.img) delImg(x.img).catch(e => jErr(e,'etalonGo'));
    } else for(const x of run.rows) if(x.img) delImg(x.img).catch(e => jErr(e,'etalonGo'));
    return run;
  } finally { etalonJob = null; }
}
function etalonStop(){ if(etalonJob) etalonJob.ac.abort(); }
async function etalonClear(c){ for(const r of etalonOf(c)) for(const x of r.rows || []) if(x.img) await delImg(x.img).catch(e => jErr(e,'etalonClear')); delete c.etalon; await saveChars(); }
// tot ce ține 10.0 pe personaj în poze proprii (la ștergerea personajului)
function fidImgKeys(c){ const k = []; for(const r of idtOf(c)) for(const x of r.rows || []) if(x.img) k.push(x.img);   // 13.7
  for(const r of etalonOf(c)) for(const x of r.rows || []) if(x.img) k.push(x.img); for(const m of (c.marksPos && c.marksPos.v) || []) if(m.crop) k.push(m.crop); return k; }

/* ───── 10.0: profilul → Poze: descrierea față de poze, trăsături obligatorii, semne, măsurători, statistică, etalon ───── */
function lab2css(L){
  if(!L) return 'transparent';
  const fy = (L[0] + 16) / 116, fx = L[1] / 500 + fy, fz = fy - L[2] / 200, t = v => v ** 3 > .008856 ? v ** 3 : (v - 16 / 116) / 7.787;
  const X = t(fx) * .95047, Y = t(fy), Z = t(fz) * 1.08883;
  const lin = [X * 3.2406 + Y * -1.5372 + Z * -.4986, X * -.9689 + Y * 1.8758 + Z * .0415, X * .0557 + Y * -.204 + Z * 1.057];
  return 'rgb(' + lin.map(v => Math.round(255 * Math.max(0, Math.min(1, v > .0031308 ? 1.055 * Math.pow(v, 1 / 2.4) - .055 : 12.92 * v)))).join(',') + ')';
}
const hlRo = (hl, cut) => hl == null ? '' : (cut ? 'cel puțin ' : '') + (hl < -.2 ? 'scurt, deasupra bărbiei' : hl < .25 ? 'până la bărbie' : hl < .8 ? 'până la umeri' : hl < 1.6 ? 'trecut de umeri' : 'lung, spre mijlocul spatelui');
const fidRedraw = (c, id, fn) => { const el = $('#' + id); if(!el || !profIs(c)) return; const box = el.parentNode, nx = el.nextSibling; el.remove(); const tmp = document.createElement('div'); fn(c, tmp); while(tmp.firstChild) box.insertBefore(tmp.firstChild, nx); fidHead(c); };
function drawAudit(c, box){
  const a = auditOf(c), fresh = auditFresh(c), open = auditOpen(c), must = mustOf(c), marks = marksPosOf(c) || [], R = c.lookRef && c.lookRef.k === lookKey(c) && !c.lookRef.none ? c.lookRef : null;
  const st = !a ? 'Încă neverificat.' : !fresh ? '⚠️ Descrierea sau pozele s-au schimbat de la ultima verificare.' : open.length ? `⚠️ ${open.length} ${open.length === 1 ? 'contradicție' : 'contradicții'} de rezolvat.` : '✅ Descrierea și pozele spun același lucru.';
  const sw = (L, t) => L ? `<span class="fsw"><i style="background:${lab2css(L)}"></i>${esc(t)}</span>` : '';
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfAudit"><b>🔎 Descrierea față de poze</b>
    <small>Generatorul primește și textul, și pozele de reper. Dacă se contrazic (în text „ochi verzi”, în poză căprui), face o medie și personajul iese altfel de la o poză la alta. Verificarea compară tot ce ai scris cu portretul${c.photoFull ? ' și cu poza întreagă' : ''}, iar tu alegi cine are dreptate. Un singur apel AI pe personaj.</small>
    <small style="margin-top:0">${st}</small>
    <div class="btns"><button class="btn sm ${!a || !fresh ? 'pri' : ''}" id="pfAudGo">🔎 ${a ? 'Verifică din nou' : 'Verifică descrierea cu pozele'}</button>${open.length ? `<button class="btn sm pri" id="pfAudSee">Vezi ${open.length === 1 ? 'contradicția' : 'contradicțiile'}</button>` : ''}</div>
    <small style="margin-top:12px"><b>✅ Trăsături obligatorii</b> (${must.length}/${MUST_MAX}): verificate la fiecare poză, punct cu punct, doar când se văd în cadru. Ce pică se repară sau intră în corectura pozei următoare.</small>
    <div class="mustl">${must.map(x => `<span class="mchip${x.over ? ' over' : ''}" title="${esc(x.en)}">${x.over ? '✍️ ' : ''}${esc(x.ro)}<button type="button" data-mx="${esc(x.id)}" aria-label="Scoate">✕</button></span>`).join('')}${must.length < MUST_MAX ? '<button type="button" class="mchip add" id="pfMustAdd">＋ Adaugă</button>' : ''}</div>
    ${must.some(x => x.over) ? '<small style="margin-top:6px">✍️ = ai ales textul în locul pozei: trăsătura trece peste reper.</small>' : ''}
    ${marks.length ? `<small style="margin-top:12px"><b>📍 Semne cu poziție</b>: ajung la generator și la verificare doar când zona lor e în cadru. Atinge ✕ pe un semn care nu există.</small>
    <div class="shgrid">${marks.map(m => `<figure class="${m.off ? 'moff' : ''}">${m.crop ? `<img data-k="${esc(m.crop)}" data-fk="${esc(m.crop)}" data-t="g" alt="">` : '<div class="mnoimg">📍</div>'}<button type="button" class="shx" data-mkx="${esc(m.id)}" aria-label="${m.off ? 'Pune la loc' : 'Nu are semnul ăsta'}">${m.off ? '↺' : '✕'}</button><figcaption>${esc(m.ro)}<br>${esc(MARK_ZONE_RO[m.zone] || m.zone)}${m.off ? ' · scos' : ''}</figcaption></figure>`).join('')}</div>` : ''}
    <small style="margin-top:12px"><b>🎨 Măsurat în telefon</b> din portret${R && R.n > 1 ? ` și încă ${R.n - 1} ${R.n - 1 === 1 ? 'poză' : 'poze'} din pachet` : ''}, comparat la fiecare schiță și la poza finală:</small>
    <div class="fswl" id="pfLookRef">${R ? [sw(R.skin, 'ten'), sw(R.hairAbs, 'păr'), sw(R.eye ? [R.eye[0] + R.skin[0], R.eye[1] + R.skin[1], R.eye[2] + R.skin[2]] : null, 'ochi'), R.hl != null ? `<span class="fsw">💇 ${esc(hlRo(R.hl, R.hlCut))}</span>` : '', R.age != null ? `<span class="fsw">🎂 pare ~${Math.round(R.age)} ani</span>` : '', R.geo && R.geo.length ? `<span class="fsw">📐 proporțiile feței din ${R.geo.length} ${R.geo.length === 1 ? 'unghi' : 'unghiuri'}</span>` : ''].join('') || '<span class="fsw">fața nu s-a putut măsura în portret</span>' : '<span class="fsw"><span class="spin"></span> se măsoară…</span>'}</div>
    ${R && !R.eye ? '<small style="margin-top:6px">Culoarea ochilor nu se poate măsura în portret (ochii sunt prea mici sau acoperiți): rămâne verificată doar de AI, prin trăsăturile obligatorii.</small>' : ''}</div>`);
  const el = box.lastElementChild; hydrate(el);
  const re = () => fidRedraw(c, 'pfAudit', drawAudit);
  // reperul se măsoară când panoul chiar ajunge pe ecran (nu la deschiderea profilului: detectarea feței ține telefonul ocupat câteva secunde)
  if(!R && !(c.lookRef && c.lookRef.k === lookKey(c))){ const go = () => lookRefOf(c).then(() => re()).catch(e => jErr(e,'go'));
    if('IntersectionObserver' in window){ const io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ io.disconnect(); go(); } }); io.observe(el); } else go(); }
  el.querySelector('#pfAudGo').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spin"></span> Compar…';
    try{ const r = await auditRun(c); re(); if(r.n) auditSheet(c); else toast('✅ Nicio contradicție între descriere și poze.', 3500); }catch(er){ toast(er.message || 'N-a mers.', 4000); b.disabled = false; b.textContent = '🔎 Verifică din nou'; } };
  const see = el.querySelector('#pfAudSee'); if(see) see.onclick = () => auditSheet(c);
  el.querySelectorAll('[data-mx]').forEach(b => b.onclick = async () => { c.must.v = c.must.v.filter(x => x.id !== b.dataset.mx); await saveChars(); re(); });
  const ad = el.querySelector('#pfMustAdd'); if(ad) ad.onclick = () => {
    openSheet(`<h4>✅ Trăsătură obligatorie</h4><div class="pad"><p>Scrie un singur lucru care se poate verifica într-o poză cu da sau nu.</p><input id="mustTx" maxlength="80" placeholder="ex. ochi verzi · păr negru până la umeri · fără breton · aluniță pe obrazul stâng">
      <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="mustOk">Adaugă</button></div></div>`);
    $('#mustOk').onclick = async () => { const t = $('#mustTx').value, b = $('#mustOk'); if(!t.trim()) return; b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      try{ await mustAdd(c, t); closeSheet(); re(); toast('✅ Adăugată: se verifică de la următoarea poză'); }catch(er){ toast(er.message || 'N-a mers.', 3500); b.disabled = false; b.textContent = 'Adaugă'; } };
  };
  el.querySelectorAll('[data-mkx]').forEach(b => b.onclick = async e => { e.stopPropagation(); const m = c.marksPos.v.find(x => x.id === b.dataset.mkx); if(!m) return; m.off = !m.off; await saveChars(); re(); toast(m.off ? 'Semnul nu mai e cerut în poze.' : 'Semnul e din nou cerut în poze.'); });
  el.querySelectorAll('.shgrid img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => viewImg(im.dataset.fk, marks.filter(m => m.crop).map(m => m.crop)); });   // 10.2: data-k dispare după încărcare
}
function auditSheet(c){
  const open = auditOpen(c);
  if(!open.length){ closeSheet(); toast('✅ Toate contradicțiile sunt rezolvate.'); fidRedraw(c, 'pfAudit', drawAudit); return; }
  openSheet(`<h4>🔎 Textul și poza se contrazic (${open.length})</h4><div class="pad audl">${open.map(x => `<div class="audi" data-id="${esc(x.id)}"><b>${esc(x.trait)}</b>
      <p>✍️ În „${esc(AUD_FIELDS[x.field].l)}”: <i>${esc(x.text || x.quote)}</i><br>📷 În poză: <i>${esc(x.photo)}</i></p>
      <div class="btns"><button class="btn sm pri" data-how="photo">📷 Poza are dreptate</button><button class="btn sm" data-how="text">✍️ Textul are dreptate</button><button class="btn sm" data-how="skip">Lasă așa</button></div></div>`).join('')}
    <p class="hint">„Poza are dreptate” corectează textul. „Textul are dreptate” face din el o trăsătură obligatorie, care trece peste poza de reper.</p></div>`);
  $$('.sheet .audi [data-how]').forEach(b => b.onclick = async () => { const row = b.closest('.audi'); row.querySelectorAll('button').forEach(z => z.disabled = true);
    const r = await auditResolve(c, row.dataset.id, b.dataset.how).catch(_je => (jErr(_je,'auditSheet'),({ok:false})));
    if(r.note) toast(r.note, 6500);
    if(profIs(c) && $('#pfBody2')) $('#pfBody2').value = c.physUser || '';
    auditSheet(c); if(!auditOpen(c).length) fidRedraw(c, 'pfAudit', drawAudit); });
}
function drawStats(c, box){
  const s = statsOf(c), pc = v => v == null ? '—' : v + '%';
  const tr = s.face10 != null && s.facePrev != null ? (s.face10 > s.facePrev + 2 ? ` · ultimele 10: ${s.face10}% ↗` : s.face10 < s.facePrev - 2 ? ` · ultimele 10: ${s.face10}% ↘` : ` · ultimele 10: ${s.face10}%`) : '';
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfStats"><b>📊 Fidelitatea pozelor</b>
    <small>${s.n ? `Din ultimele ${s.n} poze cu ${esc(c.name)} (chat, stories, grup), măsurate în telefon față de reperele lui.` : 'Se completează singură, de la prima poză. Nu costă nimic.'}</small>
    ${s.n ? `<ul class="kitl">
      <li class="ok"><span>👤 Fața față de portret: <b>${pc(s.face)}</b>${tr}</span><small>${s.nf} poze în care fața s-a putut măsura</small></li>
      <li class="ok"><span>🧍 Corpul față de poza întreagă: <b>${pc(s.body)}</b></span><small>${s.nb ? s.nb + ' poze cu corpul în cadru' : 'încă nicio poză cu corpul măsurat'}</small></li>
      ${s.nl ? `<li class="ok"><span>🎨 Culorile și proporțiile: <b>${pc(s.look)}</b></span><small>${s.issues.length ? 'diferă cel mai des: ' + s.issues.slice(0, 3).map(([k, n]) => `${LOOK_RO[k]} (${n} din ${s.nl})`).join(', ') : 'nimic în afara toleranței, în ' + s.nl + ' poze'}</small></li>` : ''}
      <li class="${s.warnPct > 25 ? 'warn' : 'ok'}"><span>⚠️ Poze cu avertisment: <b>${pc(s.warnPct)}</b></span><small>${s.warn} din ${s.n}</small></li>
      ${s.must.length ? `<li class="warn"><span>✅ Trăsături obligatorii picate</span><small>${s.must.slice(0, 4).map(([t, n]) => `${esc(t)} ×${n}`).join(' · ')}</small></li>` : ''}
      ${s.rej.length ? `<li class="ok"><span>🎲 Ai respins</span><small>${s.rej.map(([k, n]) => `${esc(PFB_RO[k] || 'altă variantă')} ×${n}`).join(' · ')}</small></li>` : ''}</ul>` : ''}
    ${s.hints.map(h => `<small style="margin-top:8px">💡 ${esc(h)}</small>`).join('')}
    <div class="btns" style="margin-top:8px"><button class="btn sm" id="pfStatsAll">📊 Toate personajele</button></div></div>`);
  const el = box.lastElementChild;
  el.querySelector('#pfStatsAll').onclick = () => statsAllSheet();
  if(!c.fidBF) fidBackfill(c).then(n => { if(n) fidRedraw(c, 'pfStats', drawStats); }).catch(e => jErr(e,'drawStats'));
}
function statsAllSheet(){
  const rows = chars.filter(c => c.photo && (c.stil || 'photo') === 'photo').map(c => ({c, s:statsOf(c)})).filter(x => x.s.n).sort((a, b) => (a.s.face ?? 101) - (b.s.face ?? 101));
  openSheet(`<h4>📊 Fidelitatea pozelor, pe personaje</h4><div class="pad">${rows.length ? `<p class="hint">Cele mai slabe sus: acolo merită îmbunătățite reperele.</p><table class="ftab"><tr><th>Personaj</th><th>👤</th><th>🧍</th><th>🎨</th><th>⚠️</th><th>poze</th></tr>${rows.map(({c, s}) => `<tr><td>${esc(c.name)}</td><td>${s.face ?? '—'}</td><td>${s.body ?? '—'}</td><td>${s.look ?? '—'}</td><td>${s.warnPct ?? '—'}%</td><td>${s.n}</td></tr>`).join('')}</table>
    <p class="hint">👤 fața față de portret · 🧍 corpul față de poza întreagă · 🎨 culori și proporții · ⚠️ poze cu avertisment. Cifrele sunt procente.</p>` : '<p>Încă nu există poze măsurate. Statistica se strânge singură, de la prima poză. Pozele vechi intră când deschizi profilul → Poze al fiecărui personaj.</p>'}
    <div id="rAllBox" class="refbox" style="margin-top:10px">${refsAllHTML()}</div>
    <div class="btns"><button class="btn" data-close>Închide</button></div></div>`);
  refsAllWire();
}
let refsAllT = 0;
function refsAllWire(){   // 11.0 (C1)
  const b = $('#rAllBox'); if(!b) return; b.innerHTML = refsAllHTML();
  const go = b.querySelector('#rAllGo'), st = b.querySelector('#rAllStop');
  if(go) go.onclick = () => { refsAllRun(() => refsAllWire()).catch(e => jErr(e,'refsAllWire')); refsAllWire(); };
  if(st) st.onclick = () => { if(refsAll) refsAll.stop = true; st.disabled = true; st.textContent = 'Se oprește după personajul ăsta…'; };
  const gp = b.querySelector('#rAllGpu'); if(gp) gp.onclick = () => { try{ localStorage.removeItem('taifas-tfbe'); }catch(e){jErr(e,'refsAllWire');} toast('Închide și redeschide aplicația: recunoașterea încearcă placa video.', 5000); };
  clearTimeout(refsAllT); if(refsAll) refsAllT = setTimeout(refsAllWire, 1500);   // progresul se actualizează singur
}
function drawEtalon(c, box){
  if(S.imgProv !== 'runware') return;
  const runs = etalonOf(c).slice(-3), last = runs[runs.length - 1], me = etalonJob && etalonJob.cid === c.id, P = S.rwPhoto, est = P && P.n >= 3 && P.avg > 0 ? ` La media ta de acum (${usd(P.avg)} pe poză), cam ${usd(P.avg * ETALON.length)}.` : '';
  const cell = x => !x ? '—' : x.err ? '✕' : `<b>${x.s ?? '—'}${x.np > 0 ? ' 👥' : ''}</b><small>${x.fd != null ? '👤' + idPct(x.fd) : ''}${x.bd != null ? ' 🧍' + bodyPct(x.bd) : ''}${x.lk ? ' 🎨' + lookPct(x.lk) : ''}</small>`;
  const day = t => fmtD({day:'numeric', month:'short'}, new Date(t));
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfEtalon"><b>🎯 Verifică fișa · set-etalon</b>${runs.length ? (etalonFresh(c) ? '<small style="margin-top:2px">✅ Nota e la zi: reperele nu s-au schimbat de la ultima rulare.</small>' : '<small style="margin-top:2px">🔄 Reperele s-au schimbat de la ultima rulare: rulează setul ca să vezi nota lor.</small>') : ''}
    <small>6 scene fixe, aceleași de fiecare dată (selfie, corp întreg, așezată, din profil, afară, seara), cu hainele din poza ei${c.outfitRef && c.outfitRef.t ? ': <i>' + esc(c.outfitRef.t) + '</i>' : ' (le citește la prima rulare)'}.${runs.some(r => r.set !== 2) ? ' Rulările de dinainte de 10.2 aveau alte scene și dispar la prima rulare nouă.' : ''} Fiecare poză e notată automat (fața 50%, corpul 30%, culorile și proporțiile 20%). Rulezi setul înainte și după o schimbare (alt portret, altă fișă, alt model din Setări → Poze) și compari cifrele, nu impresiile. Costă cât 6 poze din chat.${est}</small>
    ${runs.length ? `<table class="ftab et"><tr><th></th>${runs.map(r => `<th>${esc(day(r.at))}<small>${esc(r.mdl || '')} · ${esc(r.ver || '')}</small></th>`).join('')}</tr>
      ${ETALON.map(([k, l]) => `<tr><td>${esc(l)}</td>${runs.map(r => `<td>${cell((r.rows || []).find(x => x.k === k))}</td>`).join('')}</tr>`).join('')}
      <tr class="tot"><td>Nota setului</td>${runs.map(r => `<td><b>${r.score ?? '—'}</b><small>👤${r.face ?? '—'} 🧍${r.body ?? '—'} 🎨${r.look ?? '—'}${r.usd ? ' · ' + usd(r.usd) : ''}${r.part ? ' · oprit' : ''}</small></td>`).join('')}</tr></table>
      <div class="shgrid">${(last.rows || []).filter(x => x.img).map(x => `<figure><img data-k="${esc(x.img)}" data-fk="${esc(x.img)}" data-t="g" alt="">${me ? '' : `<button type="button" class="shx" data-etr="${esc(x.k)}" aria-label="Refă poza asta">↻</button>${etalonRefOk(x) ? `<button type="button" class="btn sm etref" data-etref="${esc(x.k)}">📌 Fă-o reper</button>` : x.isRef ? '<small class="etref">📌 reper</small>' : ''}`}<figcaption>${esc((ETALON.find(e => e[0] === x.k) || [])[1] || x.k)}<br>${x.s ?? '—'}</figcaption></figure>`).join('')}</div>
      ${(last.rows || []).some(x => x.err) ? `<small>✕ = poza n-a ieșit: ${esc((last.rows.find(x => x.err) || {}).err || '')}</small>` : ''}` : ''}
    <div class="btns"><button class="btn sm${me || !etalonFresh(c) ? ' pri' : ''}" id="pfEtGo">${me ? '⏹ Oprește' : etalonFresh(c) ? '▶ Rulează oricum (6 poze)' : '▶ Rulează setul (6 poze)'}</button>${runs.length && !me ? '<button class="btn sm" id="pfEtX">🗑 Șterge rulările</button>' : ''}</div>
    <small id="pfEtSt" style="margin-top:6px">${me ? `<span class="spin"></span> Poza ${etalonJob.i + 1} din ${ETALON.length}…` : ''}</small></div>`);
  const el = box.lastElementChild; hydrate(el);
  const imgs = last ? (last.rows || []).filter(x => x.img).map(x => x.img) : [];
  el.querySelectorAll('.shgrid img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => viewImg(im.dataset.fk, imgs); });
  el.querySelectorAll('[data-etref]').forEach(bt => bt.onclick = async e => {   // 11.3 (E3)
    e.stopPropagation(); const k = bt.dataset.etref, nm = (ETALON.find(x => x[0] === k) || [])[1] || k; bt.disabled = true; bt.innerHTML = '<span class="spin"></span>';
    const r = await etalonToRef(c, k).catch(er => ({ok:false, why:er.message}));
    toast(r.ok ? `📌 „${nm}” a devenit reper: ${r.done.join(' și ')}.` : `„${nm}” n-a intrat ca reper: ${r.why}.`, 4500);
    if(profIs(c)) drawPics(c); });
  el.querySelectorAll('[data-etr]').forEach(bt => bt.onclick = async e => {   // 11.2: o singură poză din set, refăcută
    e.stopPropagation(); if(etalonJob){ toast('Setul rulează deja.'); return; }
    const k = bt.dataset.etr, nm = (ETALON.find(x => x[0] === k) || [])[1] || k; bt.disabled = true; bt.innerHTML = '<span class="spin"></span>';
    const s0 = $('#pfEtSt'); if(s0) s0.innerHTML = `<span class="spin"></span> Refac „${esc(nm)}”…`;
    try{ const row = await etalonRedo(c, k); if(row) toast(row.err ? `„${nm}” n-a ieșit: ${row.err}` : `🎯 „${nm}” refăcută: ${row.s ?? '—'}. Nota setului: ${(etalonOf(c).slice(-1)[0] || {}).score ?? '—'}`, 4500); }
    catch(er){ toast(er.message || 'N-a mers.', 3500); }
    fidRedraw(c, 'pfEtalon', drawEtalon); fidRedraw(c, 'pfStats', drawStats); });   // 10.2: pozele negre din set-etalon
  const re = () => fidRedraw(c, 'pfEtalon', drawEtalon);
  el.querySelector('#pfEtGo').onclick = async () => {
    if(etalonJob){ if(etalonJob.cid === c.id){ etalonStop(); toast('Se oprește după poza în lucru…'); } else toast('Setul rulează deja pentru alt personaj.'); return; }
    if(etalonFresh(c) && !el.dataset.sure){ confirmSheet('Reperele nu s-au schimbat de la ultima rulare, deci nota e la zi. Rulezi oricum (6 poze)?', 'Rulează', () => { el.dataset.sure = '1'; el.querySelector('#pfEtGo').click(); }); return; }   // 11.3 (E2)
    const p = etalonGo(c, (i, key) => { const s = $('#pfEtSt'); if(s && profIs(c)) s.innerHTML = `<span class="spin"></span> Poza ${i + 1} din ${ETALON.length}: ${esc((ETALON[i] || [])[1] || key)}…`; });
    re();
    try{ const r = await p; toast(r.part ? 'Set oprit: am păstrat ce s-a făcut.' : `🎯 Set gata: nota ${r.score ?? '—'}${r.usd ? ' · ' + usd(r.usd) : ''}`, 4500); }catch(e){ toast(e.message || 'Setul n-a mers.', 4000); }
    re(); fidRedraw(c, 'pfStats', drawStats);
  };
  const x = el.querySelector('#pfEtX'); if(x) x.onclick = () => confirmSheet('Ștergi toate rulările setului-etalon și pozele lor?', 'Șterge', async () => { await etalonClear(c); re(); });
}
/* ═════════ 🧪 13.7 testul de identitate ═════════
   4 scene fixe, îmbrăcate, de zi cu zi (din setul-etalon: selfie, afară, corp întreg, așezată), cu hainele din poza ei. „Comparație”:
   fiecare scenă de două ori, o dată ca în 13.6 (4 schițe, retuș de la 0,36, fără ancoră) și o dată cu 13.7; ordinea alternează.
   Pe fiecare poză: fața (procent + distanța față de portret; procentul se oprește la 100%, distanța nu), corpul, timpul, costul
   Runware (cât a crescut costul zilei în timpul pozei) și câte schițe / retușuri. Rămân ultimele 3 rulări. */
const IDT = [['selfie', 'Selfie de aproape'], ['sun', 'Afară, ziua'], ['full', 'Corp întreg'], ['sit', 'Așezată']];
const IDT_KEEP = 3, IDT_V = {old:'13.6', new:'13.7'};
let idtJob = null;
const idtOf = c => c && Array.isArray(c.idTest) ? c.idTest : [];
function idtStats(run){
  for(const v of ['old', 'new']){
    const R = run.rows.filter(x => x.v === v && !x.err); if(!R.length){ delete run[v]; continue; }
    const av = f => { const a = R.map(f).filter(x => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
    run[v] = {n:R.length, fd:av(x => x.fd), face:av(x => x.fd != null ? idPct(x.fd) : null), body:av(x => x.bd != null ? bodyPct(x.bd) : null), ms:av(x => x.ms), usd:av(x => x.usd)};
  }
}
async function idtGo(c, ab, onStep = () => {}){
  if(idtJob) throw new Error('Testul rulează deja.');
  if(!c || !c.photo || S.imgProv !== 'runware') throw new Error('Testul are nevoie de poze pornite și de o poză de profil.');
  if(busy) throw new Error('Așteaptă să se termine poza din conversație.');
  if(typeof call !== 'undefined' && call) throw new Error('Nu în timpul unui apel.');
  if(kitBusy.has(c.id) || sheetBusy) throw new Error('Pachetul de identitate se face acum: pornește testul după ce e gata.');
  return await jobRun(`testul de identitate al lui ${c.name}`, () => idtGo0(c, ab, onStep));
}
async function idtGo0(c, ab, onStep){
  const plan = []; IDT.forEach(([k], i) => { for(const v of ab ? (i % 2 ? ['new', 'old'] : ['old', 'new']) : ['new']) plan.push([k, v]); });
  await fdMode(); const ac = new AbortController(), run = {id:uid(), at:Date.now(), ver:APP_VER, j:fdModeNow(), ab:!!ab, mdl:rwKlein() === RW_KV ? 'Klein 9B KV' : 'Klein 9B', rows:[]};
  idtJob = {cid:c.id, ac, i:0, n:plan.length}; keepAwake(true);
  try{
    try{ await lookRefOf(c); }catch(e){jErr(e,'idtGo0');}
    const outfit = await outfitOf(c);
    for(let i = 0; i < plan.length; i++){
      const [k, v] = plan[i], E = ETALON.find(x => x[0] === k), shot = etalonShot(E[2], outfit); idtJob.i = i; onStep(i, k, v);
      const row = {k, v}, t0 = performance.now(), u0 = rwDay().usd;
      try{
        const r = await renderPerson(c, shot, ac.signal, {kind:'etalon', tag:'test', idLeg:v === 'old', tm:{t0, s:{}}});
        addUsage(c.id, imgPrice(), 'img', null, 'test');
        row.img = await saveImg(r.blob); row.fd = r.fd != null ? r3n(r.fd) : null; row.bd = r.bd != null ? r3n(r.bd) : null;
        row.dr = r.drafts || 0; row.rt = [r.retTried || r.retouched || r.garRet, r.ret2].filter(Boolean).length; if(r.np > 0) row.np = r.np;
      }catch(e){ if(e.name === 'AbortError'){ run.part = true; break; } row.err = String(e.message || e).slice(0, 160); }
      row.ms = Math.round(performance.now() - t0); row.usd = Math.round(Math.max(0, rwDay().usd - u0) * 1e5) / 1e5; run.rows.push(row);
    }
    idtStats(run);
    if(run.rows.some(x => x.img) && charById(c.id)){
      const all = idtOf(c).concat(run), drop = all.slice(0, Math.max(0, all.length - IDT_KEEP));
      c.idTest = all.slice(-IDT_KEEP); await saveChars();
      for(const d of drop) for(const x of d.rows || []) if(x.img) delImg(x.img).catch(e => jErr(e,'idtGo0'));
    } else for(const x of run.rows) if(x.img) delImg(x.img).catch(e => jErr(e,'idtGo0'));
    return run;
  } finally { idtJob = null; keepAwake(false); }
}
// toate comparațiile păstrate, pe perechi (aceeași scenă, aceeași rulare): cât se schimbă de la 13.6 la 13.7
function idtPairs(c){
  const P = [];
  for(const r of idtOf(c).filter(r => r.ab)) for(const [k] of IDT){ const a = r.rows.find(x => x.k === k && x.v === 'old' && !x.err), b = r.rows.find(x => x.k === k && x.v === 'new' && !x.err); if(a && b) P.push({a, b}); }
  if(!P.length) return null;
  const av = f => { const v = P.map(f).filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  return {n:P.length, fd:av(p => p.a.fd != null && p.b.fd != null ? p.b.fd - p.a.fd : null), body:av(p => p.a.bd != null && p.b.bd != null ? bodyPct(p.b.bd) - bodyPct(p.a.bd) : null),
    ms:av(p => p.b.ms - p.a.ms), usd:av(p => p.b.usd - p.a.usd), win:P.filter(p => p.a.fd != null && p.b.fd != null && p.b.fd < p.a.fd).length, cmp:P.filter(p => p.a.fd != null && p.b.fd != null).length};
}
const idtS = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
const idtD = d => d == null ? '—' : d.toFixed(3).replace('.', ',');
function drawIdTest(c, box){
  if(S.imgProv !== 'runware') return;
  const runs = idtOf(c), last = runs[runs.length - 1], me = idtJob && idtJob.cid === c.id, P = S.rwPhoto, pr = idtPairs(c);
  const est = n => P && P.n >= 3 && P.avg > 0 ? ` · cam ${usd(P.avg * n)} la media ta de acum` : '';
  const cell = x => !x ? '<td>—</td>' : x.err ? `<td>✕</td>` : `<td><b>👤${x.fd != null ? idPct(x.fd) + '%' : '—'}${x.bd != null ? ' 🧍' + bodyPct(x.bd) + '%' : ''}${x.np > 0 ? ' 👥' : ''}</b><small>dist. ${idtD(x.fd)}</small><small>${idtS(x.ms)} · ${usd4(x.usd)}</small><small>✏️${x.dr || 1}${x.rt ? ' ✨' + x.rt : ''}</small></td>`;
  const tot = s => !s ? '<td>—</td>' : `<td><b>👤${Math.round(s.face)}%${s.body != null ? ' 🧍' + Math.round(s.body) + '%' : ''}</b><small>dist. ${idtD(s.fd)}</small><small>${idtS(s.ms)} · ${usd4(s.usd)}/poză</small></td>`;
  const vs = last ? (last.ab ? ['old', 'new'] : ['new']) : [];
  const sg = (v, f, u) => (v > 0 ? '+' : v < 0 ? '−' : '±') + f(Math.abs(v)) + (u || '');
  box.insertAdjacentHTML('beforeend', `<div class="refbox" id="pfIdTest"><b>🧪 Test de identitate</b>
    <small style="margin-top:2px">4 scene fixe, aceleași de fiecare dată (selfie, afară, corp întreg, așezată), cu hainele din poza ei. <b>Comparație</b>: fiecare scenă e făcută o dată ca în 13.6 (4 schițe, retuș de la 98%, fără ancoră) și o dată cu 13.7 (pe KV 6 schițe, retuș mai devreme, ancora de identitate). <b>Distanța</b> feței față de portret: mai mică = mai aproape (procentul se oprește la 100%, distanța nu). Costul e cel Runware al pozei. 4 perechi sunt puține: o concluzie sigură cere 2–3 rulări (se adună mai jos).</small>
    ${last ? `<table class="ftab et"><tr><th>${esc(fmtD({day:'numeric', month:'short'}, new Date(last.at)))}<small>${esc(last.mdl || '')}${last.j === 'a' ? ' · ArcFace' : ' · judecător vechi'}${last.part ? ' · oprit' : ''}</small></th>${vs.map(v => `<th>${IDT_V[v]}</th>`).join('')}</tr>
      ${IDT.map(([k, l]) => `<tr><td>${esc(l)}</td>${vs.map(v => cell(last.rows.find(x => x.k === k && x.v === v))).join('')}</tr>`).join('')}
      <tr class="tot"><td>Media</td>${vs.map(v => tot(last[v])).join('')}</tr></table>
      ${pr && pr.cmp ? `<small style="margin-top:6px">📈 <b>13.7 față de 13.6</b>, pe ${pr.n} ${pr.n === 1 ? 'pereche' : 'perechi'} din ${runs.filter(r => r.ab).length} ${runs.filter(r => r.ab).length === 1 ? 'rulare' : 'rulări'}: fața ${pr.fd != null ? sg(pr.fd, idtD) + ' distanță (' + (pr.fd < 0 ? 'mai aproape' : pr.fd > 0 ? 'mai departe' : 'la fel') + ')' : '—'} · mai aproape în ${pr.win} din ${pr.cmp}${pr.body != null ? ' · corpul ' + sg(Math.round(pr.body), x => x, ' puncte') : ''} · timp ${sg(pr.ms, idtS)} · cost ${sg(pr.usd, usd4)} pe poză</small>` : ''}
      <div class="shgrid">${last.rows.filter(x => x.img).sort((a, b) => IDT.findIndex(y => y[0] === a.k) - IDT.findIndex(y => y[0] === b.k) || (a.v === 'old' ? -1 : 1)).map(x => `<figure><img data-k="${esc(x.img)}" data-fk="${esc(x.img)}" data-t="g" alt=""><figcaption>${esc(IDT_V[x.v])} · ${esc((IDT.find(y => y[0] === x.k) || [])[1] || x.k)}</figcaption></figure>`).join('')}</div>
      ${last.rows.some(x => x.err) ? `<small>✕ = poza n-a ieșit: ${esc((last.rows.find(x => x.err) || {}).err || '')}</small>` : ''}` : ''}
    <div class="btns"><button class="btn sm pri" id="pfIdtAb">${me ? '⏹ Oprește' : '⚖️ Comparație (8 poze)'}</button>${me ? '' : '<button class="btn sm" id="pfIdtNow">▶ Doar 13.7 (4 poze)</button>'}${runs.length && !me ? '<button class="btn sm" id="pfIdtX">🗑 Șterge</button>' : ''}</div>
    ${!me && est(8) ? `<small style="margin-top:4px">💲 Comparația${est(8)}; doar 13.7${est(4)}.</small>` : ''}
    <small id="pfIdtSt" style="margin-top:6px">${me ? `<span class="spin"></span> Poza ${idtJob.i + 1} din ${idtJob.n}…` : ''}</small></div>`);
  const el = box.lastElementChild; hydrate(el);
  const imgs = [...el.querySelectorAll(".shgrid img")].map(im => im.dataset.fk);
  el.querySelectorAll('.shgrid img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => viewImg(im.dataset.fk, imgs); });
  const re = () => fidRedraw(c, 'pfIdTest', drawIdTest);
  const start = async ab => {
    let p; try{ p = idtGo(c, ab, (i, k, v) => { const s = $('#pfIdtSt'); if(s && profIs(c)) s.innerHTML = `<span class="spin"></span> Poza ${i + 1} din ${ab ? 8 : 4}: ${esc((IDT.find(y => y[0] === k) || [])[1] || k)}${ab ? ' (' + IDT_V[v] + ')' : ''}…`; }); }catch(e){ toast(e.message, 3500); return; }
    re();
    try{ const r = await p; const n = r.new, o = r.old; toast(r.part ? 'Test oprit: am păstrat ce s-a făcut.' : `🧪 Gata: 13.7 👤${n ? Math.round(n.face) + '% (dist. ' + idtD(n.fd) + ')' : '—'}${o ? ' · 13.6 👤' + Math.round(o.face) + '% (dist. ' + idtD(o.fd) + ')' : ''}`, 6000); }
    catch(e){ toast(e.message || 'Testul n-a mers.', 4000); }
    re();
  };
  el.querySelector('#pfIdtAb').onclick = () => { if(idtJob){ if(idtJob.cid === c.id){ idtJob.ac.abort(); toast('Se oprește după poza în lucru…'); } else toast('Testul rulează pentru alt personaj.'); return; } start(true); };
  const nw = el.querySelector('#pfIdtNow'); if(nw) nw.onclick = () => { if(idtJob){ toast('Testul rulează deja.'); return; } start(false); };
  const x = el.querySelector('#pfIdtX'); if(x) x.onclick = () => confirmSheet('Ștergi toate rulările testului de identitate și pozele lor?', 'Șterge', async () => { for(const r of idtOf(c)) for(const y of r.rows || []) if(y.img) await delImg(y.img).catch(e => jErr(e,'drawIdTest')); delete c.idTest; await saveChars(); re(); });
  if(me) setTimeout(() => { if($('#pfIdTest') && idtJob && idtJob.cid === c.id) re(); }, 4000);   // progresul, cât stai pe profil
}
/* ═════════ 🧬 8.21 identitate fixă ═════════
   1. PAȘAPORT: fața, părul, corpul, semnele (alunițe, tatuaje, piercinguri) și ochelarii, citite o dată din poza de profil.
   2. FAȚA: scena se generează (ieftin, eco), apoi fața din poza de profil e pusă peste ea (fal.ai, schimb de față).
   3. VERIFICARE ÎN TELEFON: recunoaștere facială locală (face-api, MIT) compară fața din poză cu poza de profil. Gratuit.
   4. VERIFICARE SCENĂ: Haiku vede doar poza nouă + pașaportul scris: scenă, încadrare, păr, semne.
   5. Dacă ceva nu ține, se reface O dată și rămâne varianta mai bună. */
// 10.8: motorul din telefon (TensorFlow) lucrează pe rând, cu limită de timp. Dacă un pas nu se termină (placa video blocată),
// pașii următori nu mai așteaptă: primesc imediat eroare, iar la pornirea următoare motorul merge pe procesor (WebAssembly).
/* 17.24.1: dacă placa video se blochează, motorul repornește o dată pe procesor, în aceeași sesiune (înainte: toate măsurătorile
   eșuau până la repornirea aplicației). tfEpoch separă cererile vechi, rămase pe motorul blocat, de cele noi. */
let tfQ = Promise.resolve(), tfStalled = false, tfEpoch = 0, tfForce = '';
/* 17.46: limita se numără doar cât aplicația chiar rulează. Înainte, un telefon blocat sau o altă aplicație deschisă în timpul unei măsurări
   treceau drept „motor blocat”, iar toate măsurătorile cădeau până la repornire. */
function tfClock(ms, end){
  const step = Math.min(1000, Math.max(50, ms / 4)); let left = ms, last = Date.now();
  const t = setInterval(() => { const now = Date.now(), d = now - last; last = now; if(document.hidden || d > step * 3 + 1000) return; left -= d; if(left <= 0){ clearInterval(t); end(); } }, step);
  return () => clearInterval(t);
}
let tfPause = false;   // oprit doar pentru câteva secunde, pornește singur
let tfStallN = 0;   // de câte ori s-a oprit în sesiunea asta: pe fir separat, primele trei opriri se repară singure
const TF_TO = {face:45000, tile:20000, pose:30000, seg:30000, age:45000};
/* 17.61: măsurările de fundal (la prima deschidere a unui personaj, ~12 la rând) țineau placa video ocupată tocmai când derulai. Acum, cât atingi
   ecranul, așteaptă (cel mult 6 s fiecare) și lasă o pauză între ele. O poză în lucru, un apel sau un grup care răspunde nu se încetinesc. */
let tfFree = 0; const tfHurry = () => !!(busy || call || gbusy || document.hidden || window.__tfHurry);
async function tfGentle(){
  if(tfHurry()) return; const t0 = Date.now();
  while(Date.now() - lastInput < 900 && Date.now() - t0 < 6000 && !tfHurry()) await sleep(150);
  const w = 180 - (Date.now() - tfFree); if(w > 0 && !tfHurry()) await sleep(w);
}
function tfRun(what, fn, ms){
  if(tfStalled) return Promise.reject(new Error('motorul din telefon nu răspunde'));
  const ep = tfEpoch;
  const run = tfQ.then(tfGentle).then(() => new Promise((res, rej) => {
    if(ep !== tfEpoch) return rej(new Error('motorul din telefon a repornit'));
    if(tfStalled) return rej(new Error('motorul din telefon nu răspunde'));
    let done = false; const stop = tfClock(ms || 30000, () => { if(done) return; done = true; tfStall(what); rej(new Error('fără răspuns: ' + what)); });
    Promise.resolve().then(fn).then(v => { if(done) return; done = true; stop(); res(v); }, e => { if(done) return; done = true; stop(); rej(e); });
  }));
  tfQ = run.catch(e => jErr(e,'tfRun')).then(() => { tfFree = Date.now(); });
  return run;
}
function tfStall(what){
  if(tfStalled) return;
  if(tfBeNow !== 'wasm' && tfBeNow !== 'cpu' && !tfForce){
    tfForce = 'wasm'; tfEpoch++; if(firW){ firStop('placa video nu mai răspunde'); if(!arcOff) arcP = null; }   // 17.33: firul blocat se închide cu totul
    try{ localStorage.setItem('taifas-tfbe', JSON.stringify({be:'wasm', at:Date.now(), what})); }catch(e){jErr(e,'tfStall');}
    // modelele încărcate pe placa video nu se mai pot citi de acolo: se încarcă din nou, pe procesor
    if(window.faceapi) try{ for(const n of Object.values(window.faceapi.nets)) if(n && n.isLoaded) try{ n.dispose(false); }catch(e){jErr(e,'tfStall');} }catch(e){jErr(e,'tfStall');}
    faP = poseP = segP = srP = null;
    try{ toast('Placa video nu mai răspunde. Continui pe procesor, mai lent.', 5000); }catch(e){jErr(e,'tfStall');}
    return;
  }
  const own = !!firW; tfStalled = true; if(firW) firStop('motorul din telefon nu răspunde');
  if(own && tfStallN++ < 3){   // 17.46: firul vechi e închis, deci unul nou poate porni; până acum rămânea oprit până la repornirea aplicației
    if(!arcOff) arcP = null; tfForce = 'wasm'; tfEpoch++;
    tfPause = true; setTimeout(() => { tfStalled = tfPause = false; }, window.__tfWait || 20e3 * tfStallN); return;
  }
  try{ localStorage.setItem('taifas-tfbe', JSON.stringify({be:'wasm', at:Date.now(), what})); }catch(e){jErr(e,'tfStall');}
  try{ toast('⚠️ Recunoașterea din telefon s-a blocat (placa video nu mai răspunde). Închide și redeschide aplicația: de acum merge pe procesor.', 8000); }catch(e){jErr(e,'tfStall');}
}
const tfOrder = () => { if(tfForce) return [tfForce, 'cpu']; try{ const x = JSON.parse(localStorage.getItem('taifas-tfbe') || 'null'); if(x && x.be === 'wasm' && Date.now() - x.at < 864e5) return ['wasm', 'webgl', 'cpu']; }catch(e){jErr(e,'tfOrder');} return ['webgl', 'wasm', 'cpu']; };
const FA = 'vendor/face-api/';
/* ═════════ 17.33: modelele pe un fir separat ═════════
   Fața, poziția, silueta și vârsta blocau ecranul 0,3–2 s la fiecare măsurare (la deschiderea unui chat, la fiecare poză). Acum le face
   fir-fata.js, un Worker: ecranul rămâne liber. Coada și limitele de timp (tfRun) rămân aici; la blocaj, firul se închide și repornește pe
   procesor. Dacă telefonul nu poate porni firul, totul merge ca înainte, pe firul ecranului. */
let firW = null, firP = null, firN = 0, firOff = false; const firWait = new Map(), firHas = new Set();   // firHas = modelele deja încărcate în fir
const firOn = () => !firOff && !window.__faraFir && typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
function firStop(why){ const w = firW; firW = firP = null; if(w) w.terminate(); for(const x of firWait.values()) x.rej(new Error(why)); firWait.clear(); firHas.clear(); }
function firAsk(op, data, move){ return new Promise((res, rej) => { if(!firW) return rej(new Error('firul modelelor e oprit')); const id = ++firN; firWait.set(id, {res, rej}); firW.postMessage({id, op, data}, move || []); }); }
// true = firul e gata; false = se lucrează pe firul ecranului
function firReady(){
  if(!firOn()) return Promise.resolve(false); if(firP) return firP;
  firP = (async () => {
    try{
      firW = new Worker('fir-fata.js?v=' + APP_VER);
      firW.onmessage = e => { const x = firWait.get(e.data.id); if(!x) return; firWait.delete(e.data.id); if(e.data.err != null) x.rej(new Error(e.data.err)); else x.res(e.data.v); };
      firW.onerror = e => { e.preventDefault?.(); firStop('firul modelelor a căzut: ' + (e.message || 'fișierul nu s-a încărcat')); };
      const r = await firAsk('start', {order:tfOrder()}); tfBeNow = r.be; return true;
    }catch(e){ jErr(e,'firReady'); firStop('firul nu a pornit'); firOff = true; arcP = null; return false; }
  })();
  return firP;
}
// modelele, încărcate din timp; numele: ssd, age, seg, pose, sr
async function tfWarm(names = []){
  if(await firReady()){   // ce e deja încărcat nu mai trece prin fir: un fir blocat ar ține cererea la nesfârșit
    const need = names.filter(n => !firHas.has(n)); if(!need.length) return true; let t;
    try{ await Promise.race([firAsk('load', {names:need}), new Promise((_, rej) => { t = setTimeout(() => rej(new Error('modelele nu s-au descărcat')), 180e3); })]); need.forEach(n => firHas.add(n)); return true; } finally { clearTimeout(t); }
  }
  const f = await faceApi(); for(const n of names) await (n === 'ssd' ? ssdLoad() : n === 'age' ? (f.nets.ageGenderNet.isLoaded || f.nets.ageGenderNet.loadFromUri(FA + 'model')) : n === 'seg' ? segModel() : n === 'pose' ? poseModel() : srModel());
}
let faP = null;
function faceApi(){
  if(faP) return faP;
  faP = new Promise((res, rej) => {
    const go = async () => {
      try{
        const f = window.faceapi; if(!f) throw new Error('biblioteca nu s-a încărcat');
        // placa video (webgl) → WebAssembly (fișierele .wasm stau lângă bibliotecă) → procesor
        try{ if(f.tf.setWasmPaths) f.tf.setWasmPaths(new URL(FA, location.href).href); }catch(e){jErr(e,'go');}
        let be = '';
        for(const x of tfOrder()){ try{ if(await f.tf.setBackend(x)){ await f.tf.ready(); be = x; tfBeNow = x; break; } }catch(e){jErr(e,'go');} }
        if(!be) throw new Error('niciun motor de calcul disponibil');
        await Promise.all([f.nets.tinyFaceDetector.loadFromUri(FA + 'model'), f.nets.faceLandmark68Net.loadFromUri(FA + 'model'), f.nets.faceRecognitionNet.loadFromUri(FA + 'model')]);
        res(f);
      }catch(e){ rej(e); }
    };
    if(window.faceapi) return go();
    const sc = document.createElement('script'); sc.src = FA + 'face-api.js'; sc.onload = go; sc.onerror = () => rej(new Error('nu pot încărca recunoașterea feței'));
    document.head.appendChild(sc);
  });
  faP.catch(_je => {jErr(_je,'faceApi'); faP = null; });
  return faP;
}
// toate fețele dintr-o poză: descriptor (128 de numere) + cât din poză ocupă
// 10.0: rezultatul se ține pe poză (aceeași poză e măsurată de mai multe ori: față, culori, proporții) și include cele 68 de puncte
const fdCache = new WeakMap();
/* ═════════ 🆔 14.0 ArcFace: judecătorul feței ═════════
   Fața găsită de face-api (cu cele 68 de puncte) se aliniază ca la ArcFace (ochii, vârful nasului, colțurile gurii → șablonul
   112×112) și trece prin w600k_mbf (ONNX Runtime Web, un fir). Amprenta: 512 numere, normalizată. Se descarcă o singură dată (~25 MB). */
const ARC_DIR = 'vendor/arc/', ORT_DIR = 'vendor/ort/';
let arcP = null, arcOff = false, arcErr = '', arcMs = null;
const ARC_PARTS = {wasm:{n:3, size:11246032}, onnx:{n:3, size:13616099}};   // 14.1
async function arcParts(base, P){
  const bufs = await Promise.all(Array.from({length:P.n}, async (_, i) => { const r = await fetch(base + '.' + i); if(!r.ok) throw new Error(base.split('/').pop() + '.' + i + ' lipsește (' + r.status + ')'); return new Uint8Array(await r.arrayBuffer()); }));
  const out = new Uint8Array(bufs.reduce((a, b) => a + b.length, 0)); let o = 0; for(const b of bufs){ out.set(b, o); o += b.length; }
  if(out.length !== P.size) try{ for(const k of await caches.keys()) if(/^taifas-modele-/.test(k)){ const c = await caches.open(k); for(let i = 0; i < P.n; i++) await c.delete(new URL(base + '.' + i, location.href).href); } }catch(e){jErr(e,'arcParts');}   // o copie greșită nu rămâne în telefon
  if(out.length !== P.size) throw new Error(base.split('/').pop() + ': ' + out.length + ' octeți în loc de ' + P.size + ' (o bucată lipsește sau e veche)');
  return out;
}
const arcOn = () => S.arc !== 'off' && !arcOff && !(navigator.webdriver && !window.__arcTest);   // testele automate vechi rulează cu judecătorul vechi (window.__arcTest = ArcFace și acolo)
function arcScript(){ return window.ort ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = ORT_DIR + 'ort.wasm.min.js'; sc.onload = res; sc.onerror = () => rej(new Error('ONNX Runtime nu s-a încărcat')); document.head.appendChild(sc); }); }
function arcLoad(){
  if(arcP) return arcP;
  arcP = (async () => {
    if(await firReady()){ arcMs = (await firAsk('arc', {parts:ARC_PARTS})).ms; return null; }   // 17.33
    const t0 = performance.now(); await arcScript();
    ort.env.wasm.wasmPaths = new URL(ORT_DIR, location.href).href; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
    // 14.1: fișierele mari vin în bucăți de cel mult 5 MB (GitHub nu primește din browser fișiere peste 25 MB), lipite aici la loc
    const [wasm, model] = await Promise.all([arcParts(ORT_DIR + 'ort-wasm-simd-threaded.wasm', ARC_PARTS.wasm), arcParts(ARC_DIR + 'w600k_mbf.onnx', ARC_PARTS.onnx)]);
    ort.env.wasm.wasmBinary = wasm.buffer;
    const ses = await ort.InferenceSession.create(model, {executionProviders:['wasm'], graphOptimizationLevel:'all'});
    arcMs = Math.round(performance.now() - t0); return ses;
  })();
  arcP.catch(e => { arcOff = true; arcErr = String(e && e.message || e).slice(0, 160); });
  return arcP;
}
// modul judecătorului ('a' = ArcFace, 'f' = face-api), aflat după încercarea de încărcare
async function fdMode(){ if(!arcOn()) return 'f'; try{ await arcLoad(); return 'a'; }catch(e){jErr(e,'fdMode'); return 'f'; } }
const fdModeNow = () => arcOn() && arcP && arcMs != null ? 'a' : 'f';
const ARC_T = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
function arc5(lm){ const m = (a, b) => { let x = 0, y = 0; for(let i = a; i <= b; i++){ x += lm[i][0]; y += lm[i][1]; } return [x / (b - a + 1), y / (b - a + 1)]; }; return [m(36, 41), m(42, 47), lm[30], lm[48], lm[54]]; }
function simT(src, dst){   // transformarea de asemănare (rotație + scară + mutare), cele mai mici pătrate
  const n = src.length; let mx = 0, my = 0, ux = 0, uy = 0;
  for(let i = 0; i < n; i++){ mx += src[i][0]; my += src[i][1]; ux += dst[i][0]; uy += dst[i][1]; } mx /= n; my /= n; ux /= n; uy /= n;
  let A = 0, B = 0, D = 0;
  for(let i = 0; i < n; i++){ const px = src[i][0] - mx, py = src[i][1] - my, qx = dst[i][0] - ux, qy = dst[i][1] - uy; A += px * qx + py * qy; B += px * qy - py * qx; D += px * px + py * py; }
  const a = A / (D || 1), b = B / (D || 1); return {a, b, tx:ux - (a * mx - b * my), ty:uy - (b * mx + a * my)};
}
async function arcEmb(im, lm){
  const ses = await arcLoad(), t = simT(arc5(lm), ARC_T);
  const cv = document.createElement('canvas'); cv.width = cv.height = 112; const g = cv.getContext('2d', {willReadFrequently:true});
  g.fillStyle = '#000'; g.fillRect(0, 0, 112, 112); g.imageSmoothingQuality = 'high'; g.setTransform(t.a, t.b, -t.b, t.a, t.tx, t.ty); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, 112, 112).data, N = 112 * 112, x = new Float32Array(3 * N);
  for(let i = 0; i < N; i++){ x[i] = (px[i * 4] - 127.5) / 127.5; x[N + i] = (px[i * 4 + 1] - 127.5) / 127.5; x[2 * N + i] = (px[i * 4 + 2] - 127.5) / 127.5; }
  const out = await ses.run({[ses.inputNames[0]]:new ort.Tensor('float32', x, [1, 3, 112, 112])}), e = out[ses.outputNames[0]].data;
  let n = 0; for(const v of e) n += v * v; n = Math.sqrt(n) || 1;
  return Array.from(e, v => Math.round(v / n * 1e4) / 1e4);
}
// asemănarea ArcFace (0..1) dintr-o distanță din aplicație (în modul ArcFace, distanța = 1 − asemănarea)
const arcSim = d => d == null ? null : Math.round((1 - d) * 100) / 100;
async function faceDescs(blob){
  if(!(blob instanceof Blob)) return faceDescs0(blob);
  const mode = await fdMode();
  let cached = fdCache.get(blob);
  if(cached?.mode !== mode){
    cached = {mode,pending:fdPersist(blob,mode)};
    fdCache.set(blob,cached);
    const entry = cached;
    const drop = () => { if(fdCache.get(blob) === entry) fdCache.delete(blob); };
    entry.pending.then(r=>{ if(!r.length || (r[0].j === 'a' ? 'a' : 'f') !== mode) drop(); },drop);
  }
  return (await cached.pending).map(x => ({...x}));
}
const TF_NEED = {need:'ssd'};   // 17.24.1: detectorul mare se descarcă în afara limitei de timp (pe semnal slab trecea drept „motor blocat”)
async function ssdLoad(){ if(await firReady()) return tfWarm(['ssd']); const f = await faceApi(); if(!f.nets.ssdMobilenetv1.isLoaded) await f.nets.ssdMobilenetv1.loadFromUri(FA + 'model'); return f; }
async function faceDescs0(blob){
  const go = async () => { if(!await firReady()) await faceApi(); await fdMode();
    let r = await tfRun('fața', () => faceDescs0x(blob), TF_TO.face);
    if(r === TF_NEED){ await ssdLoad(); r = await tfRun('fața', () => faceDescs0x(blob), TF_TO.face); }
    return r; };
  const ep = tfEpoch;
  try{ return await go(); }catch(e){ if(ep !== tfEpoch && !tfStalled) return go(); throw e; }
}   // modelele se încarcă în afara limitei de timp   // 10.8
async function faceDescs0x(blob){
  if(firW){
    const mode = arcOn() && arcP && arcMs != null, r = await firAsk('face', {blob, arc:mode}); if(r.need) return TF_NEED;
    if(r.arcErr){ arcOff = true; arcErr = 'amprenta n-a mers: ' + r.arcErr; } return r.out;
  }
  const f = await faceApi(), u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), area = im.naturalWidth * im.naturalHeight;
    let r = await f.detectAllFaces(im, new f.TinyFaceDetectorOptions({inputSize:608, scoreThreshold:.4})).withFaceLandmarks().withFaceDescriptors();
    if(r.length && arcOn() && Math.max(...r.map(x => x.detection.box.area)) / area < .06){   // 14.0: detectorul mic pierde uneori fața mare (găsește doar una mică, din spate): încă o căutare cu cel mare
      if(!f.nets.ssdMobilenetv1.isLoaded) return TF_NEED;
      const r2 = await f.detectAllFaces(im, new f.SsdMobilenetv1Options({minConfidence:.35})).withFaceLandmarks().withFaceDescriptors();
      const iou = (a, b) => { const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.width, b.x + b.width), y2 = Math.min(a.y + a.height, b.y + b.height), i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a.area + b.area - i || 1); };
      for(const y of r2) if(!r.some(x => iou(x.detection.box, y.detection.box) > .3)) r.push(y);
    }
    if(!r.length){   // fețe mici (poze cu tot corpul): detectorul mare, încărcat doar la nevoie
      if(!f.nets.ssdMobilenetv1.isLoaded) return TF_NEED;
      r = await f.detectAllFaces(im, new f.SsdMobilenetv1Options({minConfidence:.35})).withFaceLandmarks().withFaceDescriptors();
    }
    const B = x => x.detection.box;
    const out = r.map(x => ({d:Array.from(x.descriptor), a:B(x).area / area, box:{x:B(x).x, y:B(x).y, w:B(x).width, h:B(x).height}, W:im.naturalWidth, H:im.naturalHeight,
      lm:x.landmarks && x.landmarks.positions ? x.landmarks.positions.map(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]) : null}));
    // 14.0: amprenta ArcFace înlocuiește descriptorul face-api (păstrat în .fa); toate fețele din poză, sau niciuna
    if(out.length && await fdMode() === 'a'){ try{ for(const f of out){ if(!f.lm) throw new Error('fără puncte'); f.fa = f.d; f.d = await arcEmb(im, f.lm); f.j = 'a'; } }
      catch(e){ for(const f of out){ if(f.fa){ f.d = f.fa; delete f.fa; } delete f.j; } arcOff = true; arcErr = 'amprenta n-a mers: ' + String(e && e.message || e).slice(0, 100); } }
    return out;
  } finally { URL.revokeObjectURL(u); }
}
// fața de referință: poza de profil + pozele de referință în plus (o dată, ținută pe personaj)
async function extraFaceKeys(c){
  const keys = (c.refs || []).slice(0,2);
  if(!c.refsAuto || !keys.length) return keys.filter(k=>!refOut(c,k));
  const measured = await refSet(c).catch(e => (jErr(e,'extraFaceKeys'),null));
  return keys.filter(key=>{
    const r = measured?.e.find(x=>x.key === key);
    return r && !r.out && faceSheetScorePass(r.dp);
  });
}
async function refDescs(c){
  if(!c.photo) return [];
  const k = [await fdMode(), ...new Set([c.photo, ...await extraFaceKeys(c), ...viApproved(c,'').map(r=>r.key)])].join('|');
  if(c.faceEmb?.v === 2 && c.faceEmb.k === k && c.faceEmb.d.length) return c.faceEmb.d;
  const d = [];
  for(const key of k.split('|').slice(1)){
    const b = await DB.get(key).catch(e => (jErr(e,'refDescs'),null)); if(!b) continue;
    const fs = await faceDescs(b).catch(e => (jErr(e,'refDescs'),[]));
    const f = fs.sort((x, y) => y.a - x.a)[0];
    if(f){ for(const v of [f.d,f.fa].filter(Boolean)) d.push(v.map(x => Math.round(x * 1e4) / 1e4)); }
  }
  c.faceEmb = {k, d, v:2}; saveChars();
  return d;
}
// 14.0: amprentele ArcFace (512) → 1 − asemănarea (cosinus); cele vechi (128) → distanța obișnuită; amestecate → departe
const fdist = (a, b) => { if(!a || !b || a.length !== b.length) return 9;
  if(a.length > 200){ let d = 0, na = 0, nb = 0; for(let i = 0; i < a.length; i++){ d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return 1 - d / (Math.sqrt(na * nb) || 1); }
  return Math.sqrt(a.reduce((t, v, i) => t + (v - b[i]) ** 2, 0)); };
// distanța dintre fața din poză și fața personajului: sub ~0,5 = aceeași persoană (null = n-am putut măsura)
async function idDistance(c, blob){
  const ref = await refDescs(c); if(!ref.length) return null;
  const got = await faceDescs(blob); if(!got.length) return {d:null, n:0};
  let rs = null; if(S.refAng !== 'off' && !(got[0] && got[0].j === 'a')){ try{ rs = await refSet(c); }catch(e){jErr(e,'idDistance');} }   // 10.5 (R1): și unghiurile verificate   // 14.0: cu ArcFace, doar portretul
  let best = null, via = null;
  for(const g of got){
    for(const descriptor of [g.d,g.fa].filter(Boolean)){
      const compatible = ref.filter(r => r.length === descriptor.length);
      if(!compatible.length) continue;
      const direct = Math.min(...compatible.map(r => fdist(descriptor,r)));
      const angle = descriptor === g.d && rs ? angDist(rs,g,direct) : {d:direct,via:null};
      if(Number.isFinite(angle.d) && (best == null || angle.d < best)){ best = angle.d; via = angle.via || null; }
      // Prefer the active model whenever it has a comparable reference.
      break;
    }
  }
  return {d:best == null ? null : Math.round(best * 1000) / 1000, n:got.length, via, j:got[0]?.j || 'f'};
}
const ID_MAX = .5;
const idPct = d => Math.round(100 * Math.max(0, Math.min(1, (.9 - d) / .55)));
const idLabel = d => d == null ? 'fața nu se vede' : d <= .4 ? 'aceeași persoană, sigur' : d <= ID_MAX ? 'aceeași persoană' : d <= .6 ? 'seamănă, dar nu sigur' : 'altă față';

/* 8.22: retușul feței (fără alte servicii).
   Telefonul găsește fața în poza nouă, o decupează (512×512), iar FLUX.2 klein primește decupajul + fața din poza de profil
   și redesenează DOAR fața: aceeași poziție a capului, expresie, privire și lumină. Telefonul o lipește la loc pe o elipsă
   cu margini estompate și culori potrivite cu restul pozei; părul, hainele și fundalul rămân cele generate. */
const toBlob = (cv, q = .93) => new Promise(r => cv.toBlob(r, 'image/jpeg', q));
// 10.9: reperele de față întoarse cel mai aproape de cum e întoarsă fața din poză (doar cele mai apropiate decât portretul din față)
async function yawRefs(c, face, n = 2){
  let rs = null; try{ rs = await refSet(c); }catch(e){jErr(e,'yawRefs');} if(!rs || !rs.e || !face) return [];
  const yg = yawOfLm(face.lm); if(yg == null) return [];
  const P = rs.e.find(x => x.kind === 'portret'), dP = P && P.yaw != null ? Math.abs(P.yaw - yg) : 9;
  const cand = rs.e.filter(x => !x.out && x.d && x.yaw != null && (x.kind === 'unghi' || x.kind === 'ref' || x.kind === 'aproape')).map(x => ({x, dy:Math.abs(x.yaw - yg)})).filter(o => o.dy <= dP + .03).sort((a, b) => a.dy - b.dy);
  const out = [];
  for(const {x} of cand){
    if(out.length >= n) break;
    if(x.kind === 'aproape') continue;   // portretul de aproape e deja reperul principal
    const box = x.kind === 'unghi' ? (sheetOf(c).find(s => s.k === x.key) || {}).box : (c.refBoxes || {})[x.key];
    const img = await refCropUp(x.key, box || null).catch(e => (jErr(e,'yawRefs'),null)); if(img) out.push(img);
  }
  return out;
}
/* 14.4: poza cu amândouă din duo.
   Repere: fața fiecăreia (portretul de aproape sau decupajul din poza de profil) + poza întreagă a fiecăreia (corpul, proporțiile, părul),
   plus descrierea fizică a fiecăreia. Două variante (când e Runware), se păstrează cea în care cea mai slabă față seamănă cel mai bine;
   fiecare față din poză se potrivește cu persoana ei (cea mai bună împerechere), apoi retuș țintit pe fața care e sub țintă (cel mult
   2 treceri pe persoană, păstrat doar dacă fața ei se apropie și a celeilalte nu se strică). */
const facePickFor = new WeakMap();
async function duoFaceOf(c){
  const prof = c.photo ? await DB.get(c.photo).catch(e => (jErr(e,'duoFaceOf'),null)) : null; if(!prof) return null;
  const crs = closeOf(c), crb = crs && !refOut(c, crs.img) ? await DB.get(crs.img).catch(e => (jErr(e,'duoFaceOf'),null)) : null; if(crb) return crb;
  let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'duoFaceOf');}
  return await cropFace(prof, await profFaceBox(c, prof).catch(e => (jErr(e,'duoFaceOf'),null)) || (id && !id.none ? id : null));
}
/* 17.45: fața pentru pozele cu mai mulți: aceeași ca la pozele singure (decupaj din poza de profil, pe fond neutru, mărit dacă e mic).
   Înainte pleca portretul generat din fișă sau un decupaj cu tot cu decor. */
async function togetherFace(c, shot){
  const prof = c.photo ? await DB.get(c.photo).catch(e => (jErr(e,'togetherFace'),null)) : null; if(!prof) return null;
  if((c.stil || 'photo') !== 'photo' || exposureMode(shot) !== 'clothed') return duoFaceOf(c);
  let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'togetherFace');}
  const fr = framingOf('full body, standing');
  try{ return await sceneFace(await canonicalSceneHead(c, prof, id, fr, 0, true), [c.photo, fr.k, false, 0].join('|'), c.photo) || await duoFaceOf(c); }catch(e){ jErr(e,'togetherFace'); return duoFaceOf(c); }
}
async function duoFaces(blob, A, B){
  const faces = (await faceDescs(blob).catch(e => (jErr(e,'duoFaces'),[]))).filter(f => f && f.d && f.box).sort((a, b) => (b.box.w * b.box.h) - (a.box.w * a.box.h)).slice(0, 2);
  const [ra, rb] = await Promise.all([refDescs(A).catch(e => (jErr(e,'duoFaces'),[])), refDescs(B).catch(e => (jErr(e,'duoFaces'),[]))]);
  const dd = (f, R) => f && R.length ? Math.min(...R.map(r => fdist(f.d, r))) : null;
  if(!faces.length) return {n:0, dA:null, dB:null};
  if(faces.length === 1){ const a = dd(faces[0], ra), b = dd(faces[0], rb); return a != null && (b == null || a <= b) ? {n:1, dA:a, boxA:faces[0].box, dB:null} : {n:1, dA:null, dB:b, boxB:faces[0].box}; }
  const [f0, f1] = faces, s1 = [dd(f0, ra), dd(f1, rb)], s2 = [dd(f1, ra), dd(f0, rb)], sum = x => (x[0] ?? 9) + (x[1] ?? 9);
  return sum(s1) <= sum(s2) ? {n:2, dA:s1[0], dB:s1[1], boxA:f0.box, boxB:f1.box} : {n:2, dA:s2[0], dB:s2[1], boxA:f1.box, boxB:f0.box};
}
const duoWorst = F => F && F.n === 2 && F.dA != null && F.dB != null ? Math.max(F.dA, F.dB) : 9;
async function duoBothPhoto(c0, who, shot, signal, asked, fixNote = ''){
  const A = duoChar(c0, who), B = duoChar(c0, 1 - who);
  let idA = null, idB = null; try{ [idA, idB] = await Promise.all([identityOf(A).catch(e => (jErr(e,'duoBothPhoto'),null)), identityOf(B).catch(e => (jErr(e,'duoBothPhoto'),null))]); }catch(e){jErr(e,'duoBothPhoto');}
  const [fA, fB] = await Promise.all([togetherFace(A, shot), togetherFace(B, shot)]);
  const bodyOf = async c => (c.photoFull && await DB.get(c.photoFull).catch(e => (jErr(e,'bodyOf'),null))) || await DB.get(c.photo).catch(e => (jErr(e,'bodyOf'),null));
  const [gA, gB] = [await groupBody({c:A}, shot), await groupBody({c:B}, shot)], [bA, bB] = [gA || await bodyOf(A), gB || await bodyOf(B)];   // 17.31: corpul real, decupat, fără cap
  if(!fA || !fB) throw new Error('lipsește poza de profil a uneia dintre ele');
  const nA = A.name, nB = B.name, pA = personBrief(A, idA, shot), pB = personBrief(B, idB, shot); shot = requestScene(shot);
  const usual = !!(bA && bB) && !c0.outfitLock && exposureMode(shot) === 'clothed' && (USUAL_SAID.test(shot) || !CLOTHES_SAID.test(shot));   // 17.45: fără haine cerute = hainele fiecăreia din poza ei
  const prompt = `${togetherFraming(shot)}. ${shot}. Exactly two people in this photo, ${nA} and ${nB}, together in the scene described above. Follow the requested mood and composition. Respect the stated ages and keep both characters clothed.
Image 1 is a close-up of ${nA}'s face; image 2 is a close-up of ${nB}'s face; image 3 shows ${nA}'s ${gA ? 'real body, head hidden on purpose' : 'whole appearance'}; image 4 shows ${nB}'s ${gB ? 'real body, head hidden on purpose' : 'whole appearance'}. Each keeps her or his own real proportions from there: bust, waist, hips, build and shoulders.
${nA}: ${pA || 'exactly as in images 1 and 3'}.
${nB}: ${pB || 'exactly as in images 2 and 4'}.
They are two different people: keep each one's face, facial features, skin tone, hair and body type exactly as in her own references; do not blend, average or swap their features. One single continuous photograph of the two of them. ${MULTI_ANATOMY}${fixNote ? ' Most important: ' + fixNote : ''} ${usual ? `${nA} wears exactly the clothes from image 3 and ${nB} exactly the clothes from image 4: the same garments, sleeve length, colors and patterns. The location, poses and light come only from the scene description.` : 'The location, clothing, poses and light come only from the scene description.'} ${REQUEST_STYLE}`;
  const one = async () => {
    if(useF3()) return await f3Image(prompt, [fA, fB, bA, bB].filter(Boolean), S.wkSize, signal, 'quiet');
    return await genImage(prompt, fA, signal, fB, {model:'ancorat', force:{two:true}, px1:768, px2:768, pxX:1024, extra:[bA, bB].filter(Boolean), quiet:true, why:'duo'});
  };
  pstage(signal, '📸 Face poza cu amândouă', 92);
  const n = rwReady() && fixBudget() ? 2 : 1;
  const set = await Promise.allSettled(Array.from({length:n}, one)), outs = set.filter(x => x.status === 'fulfilled' && x.value).map(x => x.value);
  if(!outs.length) throw (set.find(x => x.status === 'rejected') || {}).reason || new Error('n-a ieșit poza');
  if(n > 1) addUsage(c0.id, imgPrice() * (n - 1), 'img');
  let best = null;
  for(const b of outs){ const F = await duoFaces(b, A, B); if(!best || duoWorst(F) < duoWorst(best.F)) best = {blob:b, F}; }
  let {blob, F} = best; const t0 = performance.now(), tgt = fRet({}), passes = {A:0, B:0};
  for(let round = 0; round < 4 && performance.now() - t0 < 100e3; round++){
    const cand = [['A', A, F.dA, F.boxA, 'dB'], ['B', B, F.dB, F.boxB, 'dA']].filter(x => x[2] != null && x[2] > tgt && x[3] && passes[x[0]] < 2).sort((a, b) => b[2] - a[2])[0];
    if(!cand || !fixBudget()) break;
    const [key, P, d0, box, other] = cand; passes[key]++;
    pstage(signal, `✨ Potrivește fața lui ${P.name}`, 96);
    try{
      facePickFor.set(blob, [box.x + box.w / 2, box.y + box.h / 2]);
      const y = await facePass(P, blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus');
      addUsage(c0.id, imgPrice(), 'img', null, 'retus');
      if(y){ const F2 = await duoFaces(y, A, B), d1 = key === 'A' ? F2.dA : F2.dB, o0 = F[other], o1 = F2[other];
        if(F2.n === 2 && d1 != null && d1 < d0 - .01 && (o0 == null || o1 == null || o1 <= o0 + .03)){ blob = y; F = F2; } }
    }catch(e){ if(e.name === 'AbortError') throw e; }
  }
  return {blob, prompt, duoF:F, duoNames:[nA, nB], fds:[{c:A, d:F.dA}, {c:B, d:F.dB}]};
}
async function facePass(c, blob, signal, model = 'eco', shot = '', why = 'retus', src = null, area = 'face', extra0 = ''){   // 13.6: extra0 = o cerință în plus (vârsta)   // 9.83 (5): area = 'hair' → doar părul   // 9.35: `src` = altă poză de bază (editor: varianta aleasă)
  const u = URL.createObjectURL(blob); let im;
  try{ im = await loadImgEl(u); } finally { URL.revokeObjectURL(u); }
  const faces = await faceDescs(blob); if(!faces.length) return null;          // fața nu se vede (de spate, prea mică): poza rămâne așa
  const ref = src ? (src.refD || []) : await refDescs(c).catch(e => (jErr(e,'facePass'),[]));
  const ov = facePickFor.get(blob), cen = b => [b.x + b.w / 2, b.y + b.h / 2];   // 14.4: la poza cu amândouă, fața cui se retușează e aleasă dinainte
  const pick = ov ? faces.slice().sort((a, b) => Math.hypot(cen(a.box)[0] - ov[0], cen(a.box)[1] - ov[1]) - Math.hypot(cen(b.box)[0] - ov[0], cen(b.box)[1] - ov[1]))[0] : ref.length ? faces.map(f => ({f, d:Math.min(...ref.map(r => fdist(f.d, r)))})).sort((a, b) => a.d - b.d)[0].f : faces.sort((a, b) => b.a - a.a)[0];
  const W = im.naturalWidth, H = im.naturalHeight, bx = pick.box;
  if(bx.w < 14 || bx.h < 14) return null;
  const hair = area === 'hair', side = Math.min(W, H, Math.max(bx.w, bx.h) * (hair ? 3.2 : 2.1)), cx = bx.x + bx.w / 2, cy = bx.y + bx.h * (hair ? .32 : .46);
  const small = side < 300;   // 9.36: fața mică în cadru (poză întreagă): retușul lucrează pe 768 px, iar fața iese clară; 9.88: fața mare (poze la rezoluție mare) pe 1024
  const x0 = Math.min(Math.max(0, cx - side / 2), W - side), y0 = Math.min(Math.max(0, cy - side / 2), H - side), K = small ? 768 : side > 700 ? 1024 : 512, k = K / side;
  const cv0 = document.createElement('canvas'); cv0.width = cv0.height = K; cv0.getContext('2d').drawImage(im, x0, y0, side, side, 0, 0, K, K);
  const crop = await toBlob(cv0, .95);
  // fața personajului (+ unghiurile în plus din profil), ca repere
  const prof = src ? src.prof : await DB.get(c.photo); if(!prof) return null;
  let id = null; if(!src) try{ id = await identityOf(c); }catch(e){jErr(e,'facePass');}
  const hx = b => !hair || !b ? b : {x:Math.max(0, b.x - b.w * .65), y:Math.max(0, b.y - b.h * .6), w:Math.min(1, b.w * 2.3), h:Math.min(1, b.h * 2.4)};   // părul: tot capul
  const crs = !src && !hair ? closeOf(c) : null, crb = crs && !refOut(c, crs.img) ? await DB.get(crs.img).catch(e => (jErr(e,'facePass'),null)) : null;   // 10.9: portretul de aproape (fața la rezoluție mare)
  const pface = src ? await cropFace(prof, hx(src.box || null)) : crb || await cropFace(prof, hx(await profFaceBox(c, prof) || (id && !id.none ? id : null)));
  let extra = [], xk = [];
  if(!src && !hair){ try{ extra = await yawRefs(c, pick, 1); }catch(e){jErr(e,'facePass');} if(!extra.length) extra = (await extraRefs(c, shot, true)).slice(0, 1); xk = extra.map(() => 'ang');   // 10.9: unghiul întors ca fața din poză
    const dt = detailOf(c); if(dt){ const w = /\b(smil\w*|laugh\w*|grin\w*|teeth)\b/i.test(shot) && dt.mouth ? 'mouth' : 'eyes'; const b = dt[w] ? await DB.get(dt[w]).catch(e => (jErr(e,'facePass'),null)) : null; if(b){ extra.push(b); xk.push(w); } } }   // 11.0 (A2): ochii (sau gura, la zâmbet)
  if(hair && !src){ const dt = detailOf(c), b = dt && dt.hair ? await DB.get(dt.hair).catch(e => (jErr(e,'facePass'),null)) : null; if(b){ extra.push(b); xk.push('hair'); } }   // 11.0 (A2): părul de aproape
  const xTxt = xk.length && xk.some(k => k !== 'hair') ? ' (' + xk.map((k, i) => `image ${i + 3} ${k === 'ang' ? 'shows the same face from another angle' : k === 'eyes' ? 'is a close-up of the same eyes and eyebrows' : 'is a close-up of the same mouth and lips'}`).join('; ') + ')' : '';
  const faceMarks = id && id.marks ? id.marks.filter(m => /face|cheek|lip|nose|eye|brow|forehead|chin|jaw|temple|ear|mole|freckle|dimple/i.test(m)) : [];
  const hairT = canonicalHair(c,id);
  const prompt = hair ? `Edit image 1. Change ONLY the hair of the person in image 1 so that it matches the hair of the person in image 2 exactly${hairT ? ': ' + hairT : ': the same color, length, texture, volume, parting and hairline'}.${xk.includes('hair') ? ' Image 3 is a close-up of the same hair: match its texture, curl pattern and color exactly.' : ''} Keep the face, facial features, expression, head position and angle, skin, clothing, background, light and photo grain of image 1 exactly as they are. One seamless, photorealistic, unretouched phone photo.` : `Edit image 1. Replace ONLY the face of the person in image 1 with the exact face of the person in image 2${xTxt}: the same individual, with identical facial geometry, eye shape and spacing, eye color, eyebrows, nose, lips, jaw and chin, skin tone and skin texture${faceMarks.length ? ', and these marks in exactly the same place: ' + faceMarks.join('; ') : ''}${id && id.glasses ? ', wearing ' + id.glasses : ''}. ${extra0 ? extra0 + ' ' : ''}Keep everything else from image 1 exactly as it is: head position and angle, gaze direction, facial expression, the light direction and color on the face, hair, background, framing${small ? '' : ', sharpness'} and photo grain.${small ? ' Image 1 is an enlarged low-resolution crop: render the face crisp and detailed, with natural photo sharpness, taking the fine facial details from image 2.' : ''} One seamless, photorealistic, unretouched phone photo.`;
  const ed = await genImage(prompt, crop, signal, pface, {model, force:{two:true}, size:K + 'x' + K, extra, quiet:true, why});
  const ue = URL.createObjectURL(ed); let ei;
  try{ ei = await loadImgEl(ue); } finally { URL.revokeObjectURL(ue); }
  // culorile retușului se aliniază cu ale decupajului original (media și contrastul pe fiecare canal), ca lipitura să nu se vadă
  const cv1 = document.createElement('canvas'); cv1.width = cv1.height = K; const g1 = cv1.getContext('2d'); g1.drawImage(ei, 0, 0, K, K);
  const A = cv0.getContext('2d').getImageData(0, 0, K, K), Bd = g1.getImageData(0, 0, K, K), st = d => { const m = [0, 0, 0], v = [0, 0, 0], n = d.length / 4;
    for(let i = 0; i < d.length; i += 4) for(let ch = 0; ch < 3; ch++) m[ch] += d[i + ch]; for(let ch = 0; ch < 3; ch++) m[ch] /= n;
    for(let i = 0; i < d.length; i += 4) for(let ch = 0; ch < 3; ch++) v[ch] += (d[i + ch] - m[ch]) ** 2; return {m, s:v.map(x => Math.sqrt(x / n) || 1)}; };
  const sa = st(A.data), sb = st(Bd.data);
  if(!hair) for(let i = 0; i < Bd.data.length; i += 4) for(let ch = 0; ch < 3; ch++){ const v = Bd.data[i + ch], t = (v - sb.m[ch]) / sb.s[ch] * sa.s[ch] + sa.m[ch]; Bd.data[i + ch] = Math.max(0, Math.min(255, v + (t - v) * .7)); }   // 9.83: la păr culoarea nouă e chiar ce trebuia schimbat
  g1.putImageData(Bd, 0, 0);
  // doar fața: elipsă în jurul ei, cu margine estompată
  g1.globalCompositeOperation = 'destination-in';
  const fx = (bx.x + bx.w / 2 - x0) * k, fy = (bx.y + bx.h * .52 - y0) * k, rx = bx.w * k * .6, ry = bx.h * k * .74;
  const ell = (X, Y, RX, RY, a0) => { g1.save(); g1.translate(X, Y); g1.scale(1, RY / RX);
    const gr = g1.createRadialGradient(0, 0, RX * a0, 0, 0, RX); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g1.fillStyle = gr; g1.fillRect(-RX * 1.2, -RX * 1.2, RX * 2.4, RX * 2.4); g1.restore(); };
  if(!hair) ell(fx, fy, rx, ry, .64);
  else { ell((bx.x + bx.w / 2 - x0) * k, (bx.y + bx.h * .4 - y0) * k, bx.w * k * 1.35, bx.h * k * 1.5, .62);   // capul cu părul
    g1.globalCompositeOperation = 'destination-out'; ell(fx, fy, rx * .92, ry * .92, .55); }   // fața rămâne exact cea din poză
  const out = document.createElement('canvas'); out.width = W; out.height = H; const go = out.getContext('2d');
  go.drawImage(im, 0, 0); go.imageSmoothingQuality = 'high'; go.drawImage(cv1, 0, 0, K, K, x0, y0, side, side);
  const result = inheritPhotoMeta(blob, await toBlob(out, .93));
  const edit = rwImageMeta.get(ed), base = rwImageMeta.get(result);
  if(edit && base) rwImageMeta.set(result,{...base,edits:[...(base.edits||[]),edit.taskUUID]});
  return result;
}
// poziția exactă a feței în poza de profil, găsită de detectorul din telefon (o dată per poză)
async function profFaceBox(c, prof){
  if(c.faceLoc && c.faceLoc.k === c.photo) return c.faceLoc.b;
  let b = null;
  try{ const f = (await faceDescs(prof)).sort((x, y) => y.a - x.a)[0]; if(f) b = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}; }catch(e){jErr(e,'profFaceBox'); return null; }
  c.faceLoc = {k:c.photo, b}; saveChars();
  return b;
}
/* 8.24: potrivirea corpului. Generatorul tinde spre un corp „standard” (mai slab, bust mai mic) oricât de bun e reperul.
   După scenă, FLUX.2 klein editează poza întreagă: schimbă DOAR forma corpului după poza de profil (greutate, bust, umeri, brațe,
   talie, șolduri), păstrând fața, hainele (aceleași, așezate pe corpul acesta), poziția, camera și lumina. */
const bodyText = (c, id) => {
  if(c) return bodyOnly(c, id);   // 9.50: o singură sursă pentru corp
  const m = String(id && id.phys || '').match(/(?:^|; )body: ([^;]+)/);
  const full = c && c.bodyFull && c.photoFull && c.bodyFull.k === c.photoFull ? c.bodyFull.t : '';
  return [m ? m[1] : '', full, c && c.physEn || ''].filter(Boolean).join('; ');
};
// Potrivirea corpului e un pas separat, declanșat doar când verificarea găsește o diferență reală.
const bodyFixOn = (c, shot, opt = {}, id) => S.photoEngine === 'id' && S.bodyFix !== 'off' && S.imgProv === 'runware' && rwReady() && !!c.photo && !opt.together && (c.stil || 'photo') === 'photo' && (!!bodyText(c, id) || !!c.photoFull) && framingOf(shot).k !== 'close';
async function bodyPass(c, blob, signal, shot, size, opt = {}){   // 9.88: size = mărimea pozei (nu scade rezoluția)
  const prof = c.photo ? await DB.get(c.photo) : null; if(!prof) return null;
  let bodyRef, bt = '';
  if(opt.chatIdentity){
    bodyRef = (await bodyRefFor(c,shot,opt))?.blob;
    if(!bodyRef) return null;
  } else {
    let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'bodyPass');}
    bt = bodyText(c,id); if(!bt && !c.photoFull) return null;
    let bodySource = prof;
    if(c.photoFull){
      const fb = await DB.get(c.photoFull).catch(e => (jErr(e,'bodyPass'),null));
      if(fb){ bodySource = fb; try{ bodyRef = await fullBodyRef(fb, c.fullBox); }catch(e){jErr(e,'bodyPass');} }
    }
    if(!bodyRef) bodyRef = await wholeRef(bodySource);
  }
  const exposure = exposureMode(shot);
  const clothing = exposure === 'explicit'
    ? 'Preserve the exact adult nude state in image 1, including visible external genital anatomy if present; do not add clothes, underwear, lingerie, towels or objects covering the body. Keep it non-graphic and not a sexual act.'
    : exposure === 'full'
    ? 'Preserve the exact nude state in image 1: do not add clothes, underwear, lingerie, towels or objects covering the body; keep it natural, non-explicit artistic nudity.'
    : exposure === 'topless'
      ? 'Preserve the exact topless state in image 1: keep the breasts uncovered, with no shirt or bra; preserve the lower-body clothing exactly and do not turn the image into full nudity.'
      : 'Preserve the exact clothing state and outfit in image 1; do not change garments, colors, coverage or accessories.';
  const prompt = `Edit image 1. Change ONLY the person's body proportions to match the same person's body in image 2${bt ? ': ' + bt : ''}. Match the same build, weight, shoulders, arms, bust size and volume, waist, belly, hips, thighs and legs. ${BUST_FIDELITY} In particular, never slim down, reduce the bust, enlarge unrelated features or idealize the body. ${clothing} Keep everything else in image 1 unchanged: face and identity, hair, expression, pose, hands, room, background, camera angle, framing, lighting and photo grain. The second image is a BODY reference only; take no clothing, pose, background or camera details from it. One seamless, photorealistic, unretouched phone photo.`
  return await genImage(prompt, blob, signal, bodyRef, {model:'eco', force:{two:true}, size:size || S.wkSize || '768x1024', px1:Math.max(...String(size || S.wkSize || '768x1024').split('x').map(Number)), quiet:true, why:'corp'});
}
/* 9.35: poza întreagă și variantele din creator ieșeau des cu „altă față” (fața e mică în cadru și generatorul o redesenează).
   Acum, la o variantă care nu seamănă destul, fața e pusă din nou după poza de bază (același retuș ca la pozele din chat),
   de cel mult 2 ori, și rămâne doar dacă telefonul măsoară că s-a apropiat. src: {c} (personaj salvat) sau {prof, box, refD}. */
const FACE_OK = .45;
async function fixFace(v, src, signal, onStep){
  if(!v || v.st !== 'ok' || !v.blob || !src || !(src.refD && src.refD.length)) return false;
  if(v.sameD != null && v.sameD < FACE_OK) return false;
  const model = rwFor('ancorat') || S.wkChat === 'ancorat' ? 'ancorat' : 'eco';
  const dist = async b => { const fs = await faceDescs(b).catch(e => (jErr(e,'dist'),[])); return fs.length ? Math.min(...fs.map(f => Math.min(...src.refD.map(r => fdist(f.d, r))))) : 9; };
  let best = v.blob, bd = v.sameD != null ? v.sameD : await dist(v.blob);
  for(let k = 0; k < 2 && bd >= FACE_OK; k++){
    if(onStep) onStep(k);
    let y = null;
    try{ y = await facePass(src.c, best, signal, model, '', 'retus', src.prof ? src : null); }catch(e){ if(e.name === 'AbortError') throw e; break; }
    if(!y) break;
    addUsage((src.c && src.c.id) || (ed && ed.id) || null, imgPrice(), 'img', null, 'creare');
    const d = await dist(y);
    if(d < bd - .01){ best = y; bd = d; }
  }
  if(best === v.blob) return false;
  try{ if(best.type === 'image/png') best = await toJpeg(best, 2048, .92); }catch(e){jErr(e,'fixFace');}
  v.blob = best; v.url = URL.createObjectURL(best); v.fixed = true;
  v.chk = await crCheck(v); v.sameD = bd;
  return true;
}
/* 13.6 (4): persoana decupată după punctele sigure, mărită (cel puțin 512 px) și rotită cu trunchiul vertical (umeri sus, șolduri jos):
   așa se poate măsura și când e mică în poză, aplecată sau întinsă. Se folosește doar când măsurarea obișnuită n-a mers. */
async function bodyNormBlob(im, kp){
  try{
    const ok = i => kp && kp[i] && kp[i][2] >= .3; if(![5, 6, 11, 12].every(ok)) return null;
    const sx = (kp[5][0] + kp[6][0]) / 2, sy = (kp[5][1] + kp[6][1]) / 2, hx = (kp[11][0] + kp[12][0]) / 2, hy = (kp[11][1] + kp[12][1]) / 2;
    const ang = Math.atan2(hx - sx, hy - sy), pts = kp.filter(q => q[2] >= .3);
    let x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])), y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
    const pad = Math.max(x1 - x0, y1 - y0) * .3; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const D = Math.hypot(x1 - x0, y1 - y0); if(D < 20) return null;
    const K = Math.round(Math.min(1024, Math.max(512, D * 1.5))), sc = K / D;
    const cv = document.createElement('canvas'); cv.width = cv.height = K; const g = cv.getContext('2d');
    g.translate(K / 2, K / 2); g.rotate(ang);
    g.save(); g.filter = 'blur(24px)'; g.scale(sc * 1.6, sc * 1.6); g.drawImage(im, -(x0 + x1) / 2, -(y0 + y1) / 2); g.restore(); g.filter = 'none';   // fundalul: aceeași cameră, estompată (nu negru)
    g.scale(sc, sc); g.drawImage(im, -(x0 + x1) / 2, -(y0 + y1) / 2);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  }catch(e){jErr(e,'bodyNormBlob'); return null; }
}
/* ───────── 9.36: identitatea pe tot: corp, păr, semne ─────────
   (2) Silueta măsurată în telefon (gratuit): umerii și șoldurile din detectorul de poziție (MoveNet) + conturul persoanei
       (segmentarea MediaPipe), lățimea la piept, talie și șolduri raportată la umeri; se compară cu poza întreagă. */
const bodyMeasurementJobs = new WeakMap();
async function measuredBody(blob){
  let pending = bodyMeasurementJobs.get(blob);
  if(!pending){
    pending = bodySig(blob);
    bodyMeasurementJobs.set(blob,pending);
    pending.then(value => { if(!value) bodyMeasurementJobs.delete(blob); }, () => bodyMeasurementJobs.delete(blob));
  }
  return pending;
}
async function bodySig(blob0, nn = false){
  const blob = (await personCrop(blob0).catch(e => (jErr(e,'bodySig'),null))) || blob0;   // 9.94 (A); 13.6 (4): nn = deja îndreptată (nu se mai îndreaptă o dată): pe persoana decupată (umerii, șoldurile, genunchii se găsesc mai sigur)
  const first = await measureBodyContour(blob,nn);
  return first || (blob !== blob0 ? await measureBodyContour(blob0,nn) : null);
}
function posePointVisible(points, i, width, height){
  const p = points?.[i];
  return !!p && p[2] >= .3 && p[0] >= 0 && p[0] < width && p[1] >= 0 && p[1] < height;
}
async function measureBodyContour(blob, nn){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight;
    const kp = await crPose(im); if(!kp){ bodySigWhy = 'nu am găsit persoana în poză'; return null; }
    const ok = i => posePointVisible(kp, i, W, H);
    if(![5, 6, 11, 12].every(ok)){ bodySigWhy = 'umerii sau șoldurile nu se văd clar'; return null; }
    if(!nn && Math.abs(Math.atan2((kp[11][0] + kp[12][0] - kp[5][0] - kp[6][0]) / 2, (kp[11][1] + kp[12][1] - kp[5][1] - kp[6][1]) / 2)) > .3){ const b2 = await bodyNormBlob(im, kp); if(b2) return await bodySig(b2, true); }   // 13.6 (4): trunchiul înclinat peste ~17° → îndreptat   // fără umeri și șolduri vizibile nu se poate măsura
    const S2 = Math.hypot(kp[5][0] - kp[6][0], kp[5][1] - kp[6][1]); if(S2 < W * .04){ if(!nn){ const b2 = await bodyNormBlob(im, kp); if(b2) return await bodySig(b2, true); } bodySigWhy = 'persoana e prea mică în poză'; return null; }
    const mask = await segMask(im), at = (x, y) => { const mx = Math.max(0, Math.min(255, Math.round(x / W * 255))), my = Math.max(0, Math.min(255, Math.round(y / H * 255))); return mask[my * 256 + mx]; };
    const shY = (kp[5][1] + kp[6][1]) / 2, hpY = (kp[11][1] + kp[12][1]) / 2, len = hpY - shY; if(len < H * .05){ if(!nn){ const b2 = await bodyNormBlob(im, kp); if(b2) return await bodySig(b2, true); } bodySigWhy = 'persoana e prea mică sau prea înclinată în poză'; return null; }
    const cxAt = t => ((kp[5][0] + kp[6][0]) / 2) * (1 - t) + ((kp[11][0] + kp[12][0]) / 2) * t;
    const width = t => { const y = shY + len * t, cx = cxAt(t), step = Math.max(1, W / 256); let l = cx, r = cx;
      if(at(cx, y) < .5) return 0;
      while(l > 0 && at(l - step, y) >= .5) l -= step; while(r < W - 1 && at(r + step, y) >= .5) r += step; return (r - l) / S2; };
    const stableWidth = t => {
      const rows = [t - .025, t, t + .025].map(y => {
        const pixelY = shY + len * y;
        return pixelY >= 0 && pixelY < H ? width(y) : 0;
      }).sort((a,b) => a - b);
      return rows[1];
    };
    const sig = [.3, .62, 1.02].map(stableWidth);
    const hd = ok(3) && ok(4) ? Math.round(Math.hypot(kp[3][0] - kp[4][0], kp[3][1] - kp[4][1]) / S2 * 1000) / 1000 : null;   // 9.83 (4): lățimea capului (urechi) față de umeri
    if(!sig.every(x => x > .3 && x < 4)){ bodySigWhy = 'conturul corpului nu s-a putut citi (' + sig.map(x => x.toFixed(2)).join(' / ') + ')'; return null; }
    // 9.85 (3): conturul în 7 puncte, raportat la lungimea trunchiului (nu la umeri, care se îngustează când se întoarce)
    const r3 = x => Math.round(x * 1000) / 1000, w = [.15, .3, .45, .62, .8, 1.02, 1.15].map(t => r3(stableWidth(t) * S2 / len));
    const knY = ok(13) && ok(14) ? (kp[13][1] + kp[14][1]) / 2 : null, anY = ok(15) && ok(16) ? (kp[15][1] + kp[16][1]) / 2 : null;
    const sit = knY != null && knY - hpY < len * .55;   // genunchii aproape de nivelul șoldurilor: stă jos
    const leg = !sit && anY != null && anY > hpY ? r3((anY - hpY) / len) : null;
    const yaw = ok(0) ? r3((kp[0][0] - (kp[5][0] + kp[6][0]) / 2) / S2) : 0;
    const clearChest = [7,8,9,10].every(ok) && [7,8,9,10].every(i => {
      const y = (kp[i][1] - shY) / len;
      return y < .06 || y > .58 || Math.abs(kp[i][0] - cxAt(y)) > S2 * .7;
    });
    return {s:sig.map(r3), len:r3(len / S2), hd, w, leg, sit, yaw, sw:r3(S2 / len), clearChest};
  }catch(e){ bodySigWhy = 'eroare la măsurare: ' + String(e && e.message || e).slice(0, 80); return null; } finally { URL.revokeObjectURL(u); }
}
async function refBodySig(c, force = false){
  const k = c.photoFull || (c.photo ? 'p:' + c.photo : '');   // 9.83 (4): fără poză întreagă, poza de profil, dacă se văd umerii și șoldurile
  if(!k) return null;
  if(!force && c.bodySig && c.bodySig.k === k && c.bodySig.measure === 2 && (c.bodySig.v || (c.bodySig.ver === APP_VER && Date.now() - (c.bodySig.at || 0) < 6 * 36e5))) return c.bodySig.v;
  const b = await DB.get(c.photoFull || c.photo).catch(e => (jErr(e,'refBodySig'),null)); if(!b) return null;
  bodySigWhy = ''; const v = await bodySig(b);
  if((c.photoFull || (c.photo ? 'p:' + c.photo : '')) !== k) return null;
  c.bodySig = {k, v, v2:true, v3:true, measure:2, ver:APP_VER, at:Date.now(), why:v ? undefined : bodySigWhy || undefined}; saveChars(); return v;
}
// distanța siluetelor: diferența relativă medie (0 = identic; ~0,1 = puțin diferit; 0,25+ = alt corp)
// 9.83 (4): + lungimea trunchiului și lățimea capului față de umeri (cântărite mai puțin: depind de poză și de unghi)
const bodyDist = (a, b) => { if(!a || !b) return null; let t = a.s.reduce((m, x, i) => m + Math.abs(x - b.s[i]) / Math.max(.3, b.s[i]), 0), n = a.s.length;
  if(a.len && b.len){ t += Math.abs(a.len - b.len) / Math.max(.3, b.len) * .4; n += .4; }
  if(a.hd && b.hd){ t += Math.abs(a.hd - b.hd) / Math.max(.15, b.hd) * .35; n += .35; }
  return t / n; };
// (5) pozele din chat cu fața „sigur aceeași” (măsurată față de poza de profil ORIGINALĂ, nu față de alte repere) intră printre
//     repere în locul unghiurilor automate mai puțin asemănătoare; reperele puse de tine nu se ating. Cel mult 2 (atâtea încap).
const GOOD_REF = .38;
/* 11.9: amprenta feței din portret = media a trei măsurători ale aceleiași fețe: poza, oglinda ei și fața decupată și mărită la
   640 px. O singură măsurătoare pe o față mică sau luminată ciudat „sare” ușor, iar atunci tot ce se compară cu ea (fișa, portretul
   de aproape, pozele din chat) iese mai departe decât e. Se calculează o dată pe portret și se ține minte (c.profD). */
const PROFD_V = 5, profDMem = new Map(), profDPend = new Map(); const profdV = () => fdModeNow() === 'a' ? 'a' + PROFD_V : PROFD_V;
const sheetRefineOn = () => { try{ return localStorage.getItem('taifas-norefine') !== '1'; }catch(e){jErr(e,'sheetRefineOn'); return true; } };   // testele vechi (care numără generările) o opresc
async function profDesc0(key){ const b = key ? await DB.get(key).catch(e => (jErr(e,'profDesc0'),null)) : null; if(!b) return null; const fs = await faceDescs(b).catch(e => (jErr(e,'profDesc0'),[])); return fs.length ? fs.sort((x, y) => y.a - x.a)[0].d : null; }
async function profDesc(c){   // 12.0: din nou o singură măsurătoare a pozei de profil (media din 11.9 muta „centrul” feței și lăsa să treacă repere mai slabe)
  const k0 = c && c.photo; if(!k0) return null;
  const mode = await fdMode(), k = mode + '|' + k0;
  if(profDMem.has(k)) return profDMem.get(k);
  if(profDPend.has(k)) return profDPend.get(k);
  const pr = profDesc0(k0).then(d => { if(d) profDMem.set((d.length === 512 ? 'a' : 'f') + '|' + k0, d); if(c.photo === k0 && c.profD) delete c.profD; return d; }).finally(() => profDPend.delete(k));
  profDPend.set(k, pr); return pr;
}
const sheetMeasurements = new WeakMap();
async function sheetRemeasure(c){
  const sheet = c?.sheet, key = c?.photo;
  if(!sheet?.v?.length || sheet.k !== key) return false;
  const pending = sheetMeasurements.get(sheet);
  if(pending) return pending;
  const run = (async()=>{
    await fdMode();
    const version = profdV();
    if(c.photo !== key || c.sheet !== sheet || (sheet.rv === version && !sheet.v.some(faceSheetHasBetterVariant) && !sheet.v.some(x => x.dy === undefined))) return false;
    const portrait = await DB.get(key).then(b=>b ? faceDescs(b) : []).then(faces=>faces.sort((x,y)=>y.a-x.a)[0]).catch(e => (jErr(e,'sheetRemeasure'),null));
    if(!portrait?.d) return false;
    const descriptors = [portrait.d,portrait.fa], pyaw = yawOfLm(portrait.lm);
    const before = sheet.v.map(e=>({...e}));
    const rows = [];
    for(const old of before){
      if(c.photo !== key || c.sheet !== sheet) return false;
      const e = {...old};
      for(const [kk,dk,ak,yk] of [['k','d','wrongAngle','dy'],['k2','d2','wrongAngle2','dy2']]){
        if(!e[kk]) continue;
        const b = await DB.get(e[kk]);
        const fs = b ? await faceDescs(b) : [];
        const nd = fs.length === 1 ? faceSheetDistance(fs[0],descriptors) : null;
        e[dk] = Number.isFinite(nd) ? Math.max(0,Math.round(nd*1000)/1000) : null;
        { const y = fs.length === 1 ? yawOfLm(fs[0].lm) : null; e[yk] = Number.isFinite(y) && Number.isFinite(pyaw) ? Math.round(Math.abs(y - pyaw) * 100) / 100 : null; }   // 17.66
        if(fs.length === 1 && faceSheetWrongAngle(e.ang,fs[0])) e[ak] = true; else delete e[ak];
      }
      if(faceSheetHasBetterVariant(e)){
        [e.k,e.k2] = [e.k2,e.k]; [e.d,e.d2] = [e.d2,e.d]; [e.dy,e.dy2] = [e.dy2,e.dy]; [e.box,e.box2] = [e.box2,e.box];
        if(e.wrongAngle) e.wrongAngle2 = true; else delete e.wrongAngle2;
        delete e.wrongAngle;
      }
      if(e.wrongAngle) e.weak = true;
      else if(!e.okU){ if(faceSheetScorePass(e.d, sheetLimit(e))) delete e.weak; else e.weak = true; }
      rows.push(e);
    }
    if(c.photo !== key || c.sheet !== sheet || sheet.v.length !== before.length || before.some((old,i)=>
      ['ang','k','k2','d','d2','bv','weak','okU','wrongAngle','wrongAngle2'].some(field=>sheet.v[i][field] !== old[field]))) return false;
    const next = {...sheet,v:rows,rv:profdV()}, oldRefs = c.refSet;
    c.sheet = next; delete c.refSet;
    try{ await saveChars(); }
    catch(error){ if(c.sheet === next){ c.sheet = sheet; if(!c.refSet && oldRefs) c.refSet = oldRefs; } throw error; }
    return true;
  })();
  sheetMeasurements.set(sheet,run);
  try{ return await run; }finally{ sheetMeasurements.delete(sheet); }
}
async function maybeGoodRef(c, blob, o = {}){   // 10.0 (F9): o.consent = aleasă de tine; o.max = pragul feței (0,30 din chat)
  const GOOD_REF = o.max ?? .38;
  if((S.autoRefs === 'off' && !o.consent) || !c || !c.photo || !blob) return false;
  if((c.refs || []).length && !c.refsAuto) return false;    // repere puse de tine: rămân
  const pd = await profDesc(c); if(!pd) return false;
  const fs = await faceDescs(blob).catch(e => (jErr(e,'maybeGoodRef'),[])); if(!fs.length) return false;
  const f = fs.map(x => ({x, d:fdist(x.d, pd)})).sort((a, b) => a.d - b.d)[0]; if(f.d > GOOD_REF || f.x.box.w < 60) return false;
  c.refD = c.refD || {};
  const pool = [];
  for(const k of c.refs || []){ let d = c.refD[k], dsc = null;
    const b = await DB.get(k).catch(e => (jErr(e,'maybeGoodRef'),null)); if(!b) continue;
    const r = await faceDescs(b).catch(e => (jErr(e,'maybeGoodRef'),[])); if(r.length){ dsc = r.sort((x, y) => y.a - x.a)[0].d; if(d == null) d = fdist(dsc, pd); }
    pool.push({k, d:d == null ? .6 : d, dsc}); }
  if(pool.some(q => q.dsc && fdist(q.dsc, f.x.d) < .18)) return false;   // aproape la fel cu un reper existent: nu aduce un unghi nou
  if(pool.length >= 2){ const worst = pool.sort((a, b) => b.d - a.d)[0]; if(worst.d <= f.d + .02) return false;
    c.refs.splice(c.refs.indexOf(worst.k), 1); delete c.refD[worst.k]; if(c.refBoxes) delete c.refBoxes[worst.k]; await delImg(worst.k).catch(e => jErr(e,'maybeGoodRef')); }
  const k = await saveImg(blob);
  c.refs = (c.refs || []).concat(k); c.refsAuto = true; c.refD[k] = Math.round(f.d * 1000) / 1000;
  c.refBoxes = c.refBoxes || {}; c.refBoxes[k] = {x:f.x.box.x / f.x.W, y:f.x.box.y / f.x.H, w:f.x.box.w / f.x.W, h:f.x.box.h / f.x.H};
  delete c.faceEmb; await saveChars(); return true;
}
// (6) personajele fără poză întreagă primesc una, o dată, în fundal, după o poză din chat (reperul de corp din 9.32)
async function fullVariants(c, base, signal, draw = () => {}, n = 2, o = {}){   // 9.90: o.change = schimbarea de corp cerută, scrisă explicit
  let ref = null; try{ const fs = await faceDescs(base); if(fs.length) ref = fs.sort((a, b) => b.a - a.a)[0].d; }catch(e){jErr(e,'fullVariants');}
  const id = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null;
  const body = bodyOnly(c, id);   // 9.50
  const outfit = c.appZones && c.appZones.zones && c.appZones.zones.tinuta ? '' : 'the same clothes as in the photo, completed naturally down to the shoes';
  const p = `Edit this photo into a full-body photo of the same person. ${CR_FRAMES.full.p}. Keep exactly the same face and identity, hairstyle, skin and age.${o.change ? ' REQUESTED BODY CHANGE, the purpose of this photo: make the body clearly and visibly ' + o.change + ', with natural realistic proportions; do not keep the previous body where it differs.' : ''}${body ? ' Body: ' + body + '.' : ''} ${outfit ? 'Outfit: ' + outfit + '.' : ''} Natural relaxed standing pose in a fitting everyday place. ${CR_HANDS} ${STIL_TAG[c.stil || 'photo']}`;
  const model = crModel(n, CR_FRAMES.full.size);
  const vars = Array.from({length:n}, () => ({id:uid(), st:'gen', frame:'full', kind:'nou'})); draw(vars);
  await Promise.allSettled(vars.map(async v => {
    try{
      let b = await genImage(p, base, signal, null, {model, size:CR_FRAMES.full.size, force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'});
      addUsage(c.id, imgPrice(), 'img', null, 'fisa');
      try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'fullVariants');}
      v.blob = b; v.url = URL.createObjectURL(b); v.st = 'ok'; draw(vars);
      v.chk = await crCheck(v); if(v.chk.d && ref) v.sameD = fdist(v.chk.d, ref); draw(vars);
      if(ref && (v.sameD == null || v.sameD >= FACE_OK)){ v.fixing = true; draw(vars); try{ await fixFace(v, {c, refD:[ref]}, signal); } finally { v.fixing = false; draw(vars); } }   // 9.35
    }catch(e){ v.st = 'err'; v.err = e.name === 'AbortError' ? 'oprit' : e.message; draw(vars); }
  }));
  return vars;
}
async function saveFull(c,v,prepare){
  if(viProtected(c,c.photoFull)){ toast('Deblochează identitatea pentru a schimba corpul.'); return false; }
  const read = physRefOk(c), old = c.photoFull, portrait = c.photo, key = await saveImg(v.blob);
  try{
    if(c.photo !== portrait || c.photoFull !== old || viProtected(c,old) || !charById(c.id)) throw Error('Identitatea s-a schimbat înainte de salvare.');
    const baseline = structuredClone(c), draft = structuredClone(baseline);
    draft.photoFull = key; draft.fullBox = v.chk?.box || null;
    delete draft.bodyFull; delete draft.bodySig; delete draft.fullOwn; delete draft.bsheetTry; delete draft.bodyInputCheck;
    if(v.ownBody) draft.fullOwn = true;
    if(v.bodyInput) draft.bodyInputCheck = {...v.bodyInput,k:key};
    if(old && v.keepPrevious) keepStudioReference(draft,'body',old);
    if(prepare) prepare(draft);
    await persistEditorCharacter(c,draft,baseline,false);
  }catch(error){ await delImg(key).catch(e => jErr(e,'saveFull')); throw error; }
  if(old && !v.keepPrevious) delImg(old).catch(e => jErr(e,'saveFull'));
  if(v.copyOf && v.copyOf === c.photo && read){ c.physRef.k = physRefKey(c); if(c.bustRef) c.bustRef.k = bustRefKey(c); await saveChars(); }   // 17.29: aceeași poză, deci aceeași măsurare
  else readBody(c).catch(e => (jErr(e,'saveFull'),false));
  return true;
}
let autoFullBusy = false; const autoFullWhy = {at:0, t:''};   // 17.24.1: de ce n-a ieșit poza întreagă
async function autoFull(c){
  if(S.autoFull === 'off' || autoFullBusy || !c || !c.photo || c.photoFull || S.imgProv === 'none' || (c.stil && c.stil !== 'photo')) return false;
  const portrait = c.photo;
  autoFullBusy = true;
  try{
    const base = await DB.get(portrait); if(!base) return false;
    const bodyInput = await bodyInPhoto(base);
    if(bodyInput.full && bodyInput.pose){
      const faces = await faceDescs(base).catch(e => (jErr(e,'autoFull'),[]));
      if(faces.length === 1 && charById(c.id) && c.photo === portrait && !c.photoFull){
        const {box,W,H} = faces[0];
        return await saveFull(c,{blob:base,ownBody:true,copyOf:portrait,bodyInput,chk:{box:{x:box.x/W,y:box.y/H,w:box.w/W,h:box.h/H}}});
      }
    }
    if(c.photo !== portrait || c.photoFull || !charById(c.id) || c.autoFullTried) return false;
    if(!rwFor() || rwCapLeft() < rwPer() * 3) return false;
    const previous = c.autoFullTried, attempt = Date.now();
    c.autoFullTried = attempt;
    try{ await saveChars(); }
    catch(e){ if(c.autoFullTried === attempt) c.autoFullTried = previous; throw e; }
    const tried = await fullVariants(c, base, null), vars = tried.filter(v => v.st === 'ok' && v.chk && v.chk.faces === 1);
    if(!vars.length) Object.assign(autoFullWhy, {at:Date.now(), t:String((tried.find(v => v.err) || {}).err || 'Pozele întregi generate nu au o singură față clară').slice(0, 160) + '.'});
    const pick = vars.filter(v => v.sameD != null && v.sameD < .5 && !(v.chk.miss || []).some(m => /picior|tăiat/.test(m))).sort((a, b) => a.sameD - b.sameD)[0];
    if(vars.length && !pick) Object.assign(autoFullWhy, {at:Date.now(), t:'Pozele întregi generate nu au semănat destul cu portretul sau au ieșit tăiate. Apasă din nou pentru alte variante.'});
    if(pick && charById(c.id) && c.photo === portrait && !c.photoFull && await saveFull(c,pick)){ if(!preKitOf(c)) toast(`🧍 ${c.name} are acum și o poză întreagă (model pentru corp în pozele din chat). O vezi în profil.`, 4500); return true; }
  }catch(e){jErr(e,'autoFull');} finally { autoFullBusy = false; }
  return false;
}
// 8.23: retușul rămâne doar dacă telefonul măsoară că fața a ieșit mai aproape de poza de profil
async function retouchBest(c, blob, signal, model, shot, why){
  const y = await facePass(c, blob, signal, model, shot, why); if(!y) return null;
  const d0 = (await localFace(blob, c)).d, d1 = (await localFace(y, c)).d;
  const better = d1 != null && (d0 == null || d1 < d0 - .01);
  return {blob: better ? y : blob, used: better, d: better ? d1 : d0, before: d0, after: d1};
}
// doar fața, fără Haiku (gratuit): pentru a doua încercare de retuș
async function localFace(blob, c){ let m = null; try{ m = await idDistance(c, blob); }catch(e){jErr(e,'localFace');} return m && m.d != null ? {d:m.d, face:Math.round(idPct(m.d) / 10)} : {d:null, face:null}; }
// verificarea: fața în telefon (gratuit) + scena, părul și semnele prin Haiku (doar poza nouă, ~jumătate din costul vechi)
function visualScore(value){
  if(value == null || typeof value === 'boolean' || (typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  const n=Number(value); return Number.isFinite(n) && n>=0 && n<=10 ? Math.round(n) : null;
}
function parseVisualResult(out){
  if(refusedText(out)) throw Object.assign(new Error('Evaluatorul a refuzat să compare poza'),{refusal:true});
  const text=String(out||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  const raw=jsonBest(jsonPieces(text).map(jsonTry)); if(!raw){ const e=new Error('JSON vizual invalid sau absent'); jErr(e,'parseVisualResult'); throw e; }   // 17.46: ce scrie modelul după obiect nu mai strică răspunsul; unul tăiat se cere din nou
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('JSON vizual: obiect obligatoriu');
  const j=raw.scores && typeof raw.scores==='object' ? {...raw,...raw.scores} : raw;
  if(['face','scene','framing'].some(k=>visualScore(j[k])==null)) throw new Error('JSON vizual: scoruri obligatorii lipsă');
  if(!['ok','bad','unknown'].includes(j.limbIntegrity)||!Object.hasOwn(j,'hands')) throw new Error('JSON vizual: câmpuri anatomice lipsă');
  return j;
}
/* 17.46: la o poză îmbrăcată, dacă evaluatorul refuză comparația între persoane, i se cere doar ce se vede în poza nouă (scena, mâinile, ce ai cerut);
   fața o măsoară telefonul. O poză pe care o refuză și așa rămâne neverificată. */
async function sceneCheck(c, blob, shot, signal, asked){
  const f = await localFace(blob, c); if(f.face == null) return null;
  try{
    const j = await evalJSON('You check a generated photo against its scene description. Answer with JSON only.', [{role:'user', images:[await blobToB64(await toJpeg(blob, 768, .85))], text:
`Scene: "${cleanPhotoScene(shot, {asked})}". Score 0-10: "scene" (place, activity, clothing and pose match), "framing" (the camera framing matches), "hands" (natural, five fingers; null if hidden).${asked && asked.length ? ' "asked": how well these details are visible: ' + asked.join('; ') + '; list the ones not visible in "missing".' : ''} "limbIntegrity": "bad" for extra or disconnected limbs, "ok" for coherent anatomy, "unknown" if hidden. "fix": one short English correction, or "".
JSON: {"scene":0,"framing":0,"hands":null,${asked && asked.length ? '"asked":0,"missing":[],' : ''}"limbIntegrity":"unknown","fix":""}`}], {max:600, signal, cid:c.id, aux:true, tag:'pozeai'}, j => visualScore(j?.scene) != null && visualScore(j?.framing) != null);
    return {face:f.face, scene:visualScore(j.scene), framing:visualScore(j.framing), hands:visualScore(j.hands), body:null, hair:null, skin:null, limbIntegrity:['ok','bad'].includes(j.limbIntegrity) ? j.limbIntegrity : 'unknown', fix:String(j.fix || '').slice(0, 300),
      ...(asked && asked.length ? {asked:visualScore(j.asked), missing:(Array.isArray(j.missing) ? j.missing : []).map(x => String(x).slice(0, 80)).slice(0, 6)} : {}), partial:true};
  }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'sceneCheck'); return null; }
}
async function checkPhoto(c, blob, shot, signal, together, asked, opt = {}){
  const attempts=[];
  for(let i=0;i<2;i++){
    const meta={};
    try{ const result=await checkPhotoOnce(c,blob,shot,signal,together,asked,{...opt,visualRetry:i===1,visualMeta:meta}); return {...result,visualAttempts:[...attempts,meta]}; }
    catch(e){
      if(e.name==='AbortError') throw e;
      attempts.push({...meta,error:String(e.message||e).slice(0,160)});
      if(e.refusal){ jErr(e,'checkPhoto'); const s=!together && !opt.chatIdentity && !opt.composition && exposureMode(shot)==='clothed' ? await sceneCheck(c,blob,shot,signal,asked) : null; if(s) return s; e.visualAttempts=attempts; throw e; }   // 17.46: a doua întrebare la fel primea același refuz, plătit
      if(i===1 || !/json|răspuns|max_tokens|thinking|model|overloaded|529/i.test(String(e.message))){ e.visualAttempts=attempts; throw e; }
    }
  }
}
async function checkPhotoOnce(c, blob, shot, signal, together, asked, opt = {}){
  pstage(signal, '🔍 Se uită dacă a ieșit bine', 97);
  if(!c.photo) throw new Error('Lipsește portretul de referință.');
  if(!aiReady()) throw new Error('API vizual Anthropic indisponibil.');
  const [full, body] = await Promise.all([DB.get(c.photo), together ? null : opt.chatIdentity
    ? chatBodyReference(c,opt).then(ref=>ref?.b) : !opt.usePortraitBody && c.photoFull && DB.get(c.photoFull).catch(e => (jErr(e,'checkPhotoOnce'),null))]);
  const fb = !together && !opt.chatIdentity && opt.usePortraitBody ? full : body;
  if(!full) throw new Error('Portretul nu poate fi citit.');
  const [id, imgs] = await Promise.all([
    identityOf(c).catch(e => (jErr(e,'checkPhotoOnce'),null)),
    Promise.all([full, blob, fb].filter(Boolean).map(async image => blobToB64(await toJpeg(image, 768, .85))))
  ]);
  const marks = opt.chatIdentity ? ['distinguishing marks directly visible in the reference images'] : id && !id.none ? marksFor(c, id, shot).slice(0, 6) : [];
  const identity = opt.chatIdentity ? chatIdentitySpec(c) : null;
  const must = together ? [] : identity ? identity.must : mustOf(c);
  const permanent = identity?.permanent || '';
  const identityAudit = identity ? ' ' + CHAT_IDENTITY_SOURCES + (must.length ? ' Return must as an ordered array of true for a visible match, false for a visible mismatch supported by the references, or null for hidden traits or traits contradicted by a reference: ' + JSON.stringify(must.map(trait=>trait.en)) + '.' : '') : '';
  const dryHairAudit = opt.chatIdentity && !photoHairAllowsMoisture(shot);
  const hairAudit = dryHairAudit ? ' Return hairLooksWet as true only if the visible hair looks clearly wet, gelled or slick with clumped strands, false if naturally dry, or null if hair is hidden or cannot be judged. A braid, ordinary shine or backlight alone is insufficient evidence.' : '';
  const compositionAudit = opt.composition ? ' Count distinct visible people in image 2, including partly visible people, counting the same person and their reflection only once. Return personCount as a nonnegative integer or null if uncertain. For the main person, return fullBodyVisible as true only if the entire body from head through both feet is visible without cropping, false if not, or null if uncertain.' : '';
  const permanentAudit = permanent ? ` Compare these permanent identity traits: ${JSON.stringify(permanent)}. Include "permanentMatch": false for any clearly visible mismatch, true if all assessable traits match, or null when none can be assessed. Treat hidden traits and traits contradicted by a reference as unassessable.` : '';
  const bodyAudit = opt.chatIdentity && !together && (opt.requestedExposure || exposureMode(shot)) === 'clothed'
    && chatBodyFrame(shot,opt) !== 'close';
  const assessment = bodyAudit ? ` Assess body and bust visibility separately before judging identity. Return "bodyVisibility"${fb ? ' and "bustVisibility"' : ''}, each one of comparable, clothing, pose, framing, uncertain. Return "bodyEvidence"${fb ? ' and "bustEvidence"' : ''} as short descriptions of which visible landmarks can be compared or what prevents it. A fitted garment can leave valid landmarks visible. A looser garment, layered fabric or drape alone is not evidence that the underlying body changed. Only use comparable when the relevant landmarks are discernible in both images despite the clothes, position and perspective. Include "body"${fb ? ' and "bust"' : ''} scores from 0 to 10 only for comparable regions. Return null for each score with a visibility other than comparable. Do not prescribe a body correction for unassessable regions.` : '';
  const meta=opt.visualMeta||{};
  const anatomyRequired = !together && !opt.partner && (opt.requestedExposure || exposureMode(shot)) === 'clothed';
  const anatomyPrompt = anatomyRequired ? `Independent anatomy audit of image 2 only. Camera mode: ${photoCameraMode(shot)}. Count visible arms (including partial camera arm), hands, phones and hands holding non-camera objects. Trace every hand to its arm; count disconnected hands too. A direct selfie has no visible phone and at most one object-holding hand. Do not let aesthetic quality override anatomy. A forbidden prop or wrong framing is request noncompliance, not a camera conflict. One camera arm and one object-holding hand are physically compatible. Report anatomy: {"arms":null,"hands":null,"visiblePhones":null,"objectHands":null,"extraLimbs":null,"cameraConflict":null,"evidence":""}. Counts are integers or null if uncertain; flags true/false/null. Evidence briefly describes actual visible geometry. For a tight facial portrait with no visible limbs, report arms:0, hands:0, extraLimbs:false if no extra limbs are visible; do not invent hidden anatomy.` : '';
  const compact = `Compare image 2 with reference image 1${fb?' and body reference image 3':''}. Requested scene: ${cleanPhotoScene(shot,{asked})}. Required framing: ${framingOf(cleanPhotoScene(shot,{asked})).p}. Score face, scene, framing from 0 to 10. Check camera viewpoint, visible phone, mirror, extra arms and hands. Optional scores may be null. Judge requested pose and objects as part of scene. ${asked?.length ? `Also score asked (0–10); absence requirements pass when forbidden items are absent. List only unmet requested details: ${asked.join("; ")}. Include asked and missing keys.` : ""} Return only JSON: {"face":0,"scene":0,"framing":0,"body":null,"hair":null,"hands":null,"limbIntegrity":"unknown","fix":""}. Use bad for definite extra limbs, ok for coherent anatomy, unknown if obscured.`;
  const out = await stream(opt.visualRetry ? 'Return one complete JSON object only. No markdown. Required numeric keys: face, scene, framing. Use null for unknown optional scores.' : 'You are a strict photo checker. Answer with JSON only.', [{role:'user', images:imgs, text:(opt.visualRetry ? compact :
`${fb ? 'Image 3 is the same character\'s full-body reference: it defines the exact body (build, weight, bust, waist, belly, hips, arms, legs). ' : ''}Image 1 is the character's profile reference. Image 2 must depict that exact same individual in this scene: "${cleanPhotoScene(shot,{asked})}". Required framing: ${framingOf(cleanPhotoScene(shot,{asked})).p}. Identity is more important than artistic variation. Compare facial geometry, eye spacing, nose, lips, jaw, skin tone, hairline and hairstyle; if the body is visible in both images, also compare overall build and proportions. Do not penalize legitimate changes in clothing, pose, expression, lighting, camera angle or location when those follow the scene description.${together ? ' Image 2 must show exactly two people together in one natural photo (not a collage or split screen); score the character from image 1 for identity.' : ''}
Score strictly from 0 to 10:
- "face": is this unmistakably the same person, not merely a similar-looking person? 10 = strong match, 5 = noticeable identity drift, 0 = different person.
- "scene": does the generated photo match the requested place, activity, clothing and pose?
- "framing": does the camera framing match the requested selfie / mirror / full-body / close-up view?
- "body": is the body in image 2 the same body as in ${fb ? 'image 3' : 'image 1'} (build, weight, bust size, waist, hips, proportions)? Ignore clothing and pose. Use null if too little of the body is visible in either image, or if pose, perspective, crop or clothing makes the proportions unreliable to compare. Do not count changes due to those factors as body differences.
${fb ? '- "bust": compare visible bust volume and projection relative to shoulders and waist in images 2 and 3. Score 0–10 for fidelity, with 5 or less only for a clear size difference. Use null if pose, crop or loose clothing prevents comparison.\n' : ''}- "hair": same hair color, length and texture as image 1 (a different hairstyle is fine only if the scene asks for it)? null if the hair is not visible.
- "limbIntegrity": trace each visible arm to its shoulder and each hand to its arm. Count limbs per person, accounting for cropping and reflections. A direct handheld selfie with an extended camera arm and two hands holding a cup is impossible. Return "bad" for definite extra or disconnected limbs, "ok" for coherent anatomy, "unknown" if obscured. Do not infer missing limbs from cropping. If no limbs are visible in a tight facial portrait, return ok for visible anatomy and null for hands; do not infer hidden defects.
- "hands": are the visible hands natural and anatomically correct (five fingers each, no extra, missing or fused fingers)? null if no hand is visible.
- "skin": same skin tone and skin texture as image 1, ignoring the light of the scene? null if too little skin is visible.${marks.length ? `
- "marks": are these permanent marks visible in the right place when that area is visible: ${marks.join('; ')}? null if none of those areas is visible.` : ''}${asked && asked.length ? `
- "asked": the user explicitly asked for these details: ${asked.map(a => '"' + a + '"').join(', ')}. 10 = every requirement is satisfied, 0 = none; absence requirements are satisfied when forbidden items are absent, not visible; judge angle, expression and crop separately; list the ones that are missing or wrong in "missing".` : ''}${must.length ? `
- "must": this character's mandatory traits, numbered: ${must.map((x, i) => (i + 1) + '. ' + x.en).join('; ')}. Give a list with one answer per trait, in order: true = clearly matches in image 2; false = that part is visible in image 2 and it does NOT match; null = that part is not visible or too small to judge. Judge each one on its own, strictly, ignoring the light of the scene.` : ''}
"fix": if face is below 8 or scene below 6 or framing below 5 or body below 7 or hair below 6${marks.length ? ' or marks below 6' : ''}${asked && asked.length ? ' or asked below 8' : ''}, give ONE short concrete English correction prioritizing identity first (face, then body: say exactly what differs, e.g. "fuller bust and wider hips as in the reference"), then hair${asked && asked.length ? ', then the missing requested details' : ''}, then scene; otherwise "".
JSON: {"face":0,"scene":0,"framing":0,"body":0,${fb ? '"bust":null,' : ''}"hair":0,"hands":0,"limbIntegrity":"unknown","skin":0,${marks.length ? '"marks":0,' : ''}${asked && asked.length ? '"asked":0,"missing":[],' : ''}${must.length ? '"must":[' + must.map(() => 'null').join(',') + '],' : ''}"fix":""}`) + "\n" + anatomyPrompt + permanentAudit + compositionAudit + identityAudit + hairAudit + assessment}], {max:opt.visualRetry ? 4096 : 2048, signal, cid:c.id, aux:!opt.visualRetry, meta, tag:'pozeai'});
  meta.textLength=String(out||'').length;
  if(meta.stop==='max_tokens') throw new Error('Evaluator: max_tokens — răspuns incomplet');
  const j = parseVisualResult(out), n = k => visualScore(j[k]);
  if(n('face') == null || n('scene') == null || n('framing') == null) throw new Error('Răspuns vizual fără scoruri obligatorii valide.');
  const r = {face:n('face'), scene:n('scene'), framing:n('framing'), fix:String(j.fix || '').slice(0, 300)};
  if(dryHairAudit){
    if(![true,false,null].includes(j.hairLooksWet)) throw new Error('Răspuns vizual fără verificarea aspectului părului.');
    r.hairLooksWet = j.hairLooksWet;
  }
  if(opt.composition){
    r.personCount = Number.isInteger(j.personCount) && j.personCount >= 0 ? j.personCount : null;
    r.fullBodyVisible = typeof j.fullBodyVisible === 'boolean' ? j.fullBodyVisible : null;
  }
  if(permanent){
    if(![true,false,null].includes(j.permanentMatch)) throw new Error('Răspuns vizual fără verificarea trăsăturilor permanente.');
    r.permanentMatch = j.permanentMatch;
  }
  const nn = n;
  if(anatomyRequired){
    const a=j.anatomy;
    if(!a || !['arms','hands','visiblePhones','objectHands'].every(k=>Object.hasOwn(a,k)&&(a[k]===null || Number.isInteger(a[k])&&a[k]>=0)) || !['extraLimbs','cameraConflict'].every(k=>Object.hasOwn(a,k)&&[true,false,null].includes(a[k]))) throw new Error('JSON vizual: audit anatomic incomplet');
    r.anatomy={...a,evidence:String(a.evidence||'').slice(0,240)};
  }
  r.limbIntegrity = ['ok','bad','unknown'].includes(j.limbIntegrity) ? j.limbIntegrity : 'unknown';
  r.body = nn('body'); r.hair = nn('hair'); r.hands = nn('hands'); r.skin = nn('skin'); if(marks.length) r.marks = nn('marks'); if(fb){ r.bodyRef = 'intreaga'; r.bust = nn('bust'); }
  if(bodyAudit){
    for(const part of fb ? ['body','bust'] : ['body']){
      const field = part + 'Visibility', evidence = part + 'Evidence';
      if(!['comparable','clothing','pose','framing','uncertain'].includes(j[field])) throw Error('JSON vizual: vizibilitatea corpului nu a fost evaluată complet.');
      r[field] = j[field] === 'comparable' && r[part] == null ? 'uncertain' : j[field];
      r[evidence] = typeof j[evidence] === 'string' ? j[evidence].trim().slice(0,240) : '';
      if(r[field] !== 'comparable') r[part] = null;
    }
  }
  if(must.length && Array.isArray(j.must)){ r.must = must.map((x, i) => j.must[i] === true || j.must[i] === 'true' ? true : j.must[i] === false || j.must[i] === 'false' ? false : null);
    const miss = must.filter((x, i) => r.must[i] === false).map(x => ({en:x.en, zone:x.zone}));
    if(miss.length){ r.mustMiss = miss; r.fix = ('Must be exactly: ' + miss.map(x => x.en).join('; ') + '. ' + r.fix).slice(0, 300); } }
  if(r.hands != null && r.hands < 6 && !/hand/i.test(r.fix)) r.fix = ('Natural correct hands with five fingers each. ' + r.fix).slice(0, 300);   // 9.94 (C)
  if(asked && asked.length){ r.asked = j.asked == null ? null : n('asked'); const miss = (Array.isArray(j.missing) ? j.missing : []).map(x => String(x).slice(0, 80)).filter(Boolean).slice(0, 6);
    if(miss.length){ r.missing = miss; if(!/as requested|requested/i.test(r.fix)) r.fix = ('Show exactly as requested: ' + miss.join(', ') + '. ' + r.fix).slice(0, 300); } }   // 9.33
  return r;
}
// 9.7: o refacere costă cât o poză nouă; pe 9B se reface doar ce e clar greșit (pe Eco, ieftin, rămân pragurile de dinainte)
/* 8.25: cea mai bună din N. Asemănarea variază mult de la o generare la alta (74–87% pe același model), deci se fac
   N variante în paralel, telefonul le măsoară gratuit fața și o păstrează pe cea mai apropiată de poza de profil.
   Doar ea trece mai departe (retuș, verificare Haiku). N scade singur dacă plafonul zilnic nu ajunge. */
function bestN(c, opt = {}){
  if(S.imgProv !== 'runware' || !c.photo || opt.together || useF3()) return 1;   // 9.43: FLUX 3 ține identitatea din prima (și costă cât ~10 klein)
  const mdl = sceneModel(opt);
  let n = Math.max(1, Math.min(3, +(mdl === 'eco' ? S.bestOf : S.bestOf9 || '1') || 1));
  while(n > 1 && rwCapLeft() < rwPer() * n) n--;   // limita e plafonul zilnic în $
  return n;
}
// 13.7 (2): pe Klein 9B KV schițele sunt ieftine și rapide: 6 în loc de 4 (dacă plafonul zilei ajunge pentru ~4 poze)
const kvMore = (n, opt = {}) => !opt.idLeg && S.draftsKv !== 'off' && n >= 3 && rwKlein() === RW_KV && rwCapLeft() >= rwPer() * 4;
async function bestScene(c, shot, signal, corr, opt = {}){
  let n = opt.n || bestN(c, opt);
  const dr = !opt.bounded && n >= 2 && draftsOn(c, opt); if(dr) n = kvMore(n, opt) ? 6 : Math.min(4, n + 1);   // 13.7 (2): pe KV, 6   // 9.83 (3): schițe mai mici, una în plus
  if(n < 2) return await scenePhoto(c, shot, signal, corr, opt);
  const o2 = dr ? {...opt, size:draftSize()} : opt;
  if(dr) pstage(signal, `✏️ Face ${n} schițe`, 90);
  const tG = performance.now();
  const batch = async (cr, m) => {   // 9.86: toate schițele într-o singură cerere Runware; ce lipsește, în paralel, ca înainte
    let rs = null;
    if(dr && S.photoEngine !== 'id' && !opt.partner){
      try{ const parts = m > 4 ? [4, m - 4] : [m];   // 13.7 (2): Runware dă cel mult 4 pe cerere: 6 = două cereri în paralel
        const got = await Promise.allSettled(parts.map((q, j) => scenePhoto(c, shot, signal, cr, {...o2, multi:q, ...(j ? {why:'variante'} : {})})));
        const abx = got.find(g => g.status === 'rejected' && stopPhotoRetry(g.reason)); if(abx) throw abx.reason;
        const okp = got.filter(g => g.status === 'fulfilled').map(g => g.value); if(!okp.length) throw got[0].reason;
        rs = okp.flatMap(r0 => (r0.blobs || [r0.blob]).map(b => ({status:'fulfilled', value:{...r0, blob:b, blobs:undefined}}))).slice(0, m);
        if(rs.length < m) rs = rs.concat(await Promise.allSettled(Array.from({length:m - rs.length}, () => scenePhoto(c, shot, signal, cr, {...o2, why:'variante'})))); }
      catch(e){ if(stopPhotoRetry(e)) throw e; rs = null; } }
    return rs || await Promise.allSettled(Array.from({length:Math.min(m, 4)}, (_, k) => scenePhoto(c, shot, signal, cr, {...o2, ...(k ? {why:'variante'} : {}), ...(opt.bounded && !opt.partner && !opt.together && framingOf(shot).k==='close' && (opt.requestedExposure || exposureMode(shot))==='clothed' ? {faceRefVariant:k%2} : {})})));
  };
  const rs = await batch(corr, n);
  tmAdd(opt, dr ? 'schite' : 'variante', tG);
  const ab = rs.find(r => r.status === 'rejected' && stopPhotoRetry(r.reason)); if(ab) throw ab.reason;
  const ok = rs.filter(r => r.status === 'fulfilled').map(r => r.value);
  if(!ok.length) throw rs[0].reason;
  pstage(signal, '🎯 Alege poza cea mai reușită', 93);
  const tP = performance.now();
  await Promise.all(ok.map(async x => { x.fd = (await localFace(x.blob, c)).d; x.sh = await sharpOf(x.blob); x.lk = await lookOf(c, x.blob, shot, opt); x.ps = await poseOfDraft(c, x, shot, opt); x.np = crowdOn(shot, opt) ? await extraPeople(x.blob) : 0; }));   // 13.3: toate schițele deodată   // 9.87 (4): și claritatea   // 10.4: și câte persoane   // 10.0: și culorile, proporțiile feței, vârsta aparentă
  // 9.36: și silueta (piept, talie, șolduri) față de poza întreagă, măsurată în telefon; fața rămâne criteriul principal
  const rbs = framingOf(shot).k !== 'close' ? await photoBodySigs(c,opt).catch(e => (jErr(e,'bestScene'),[])) : [];
  const rb = rbs.length > 0; if(rb) await Promise.all(ok.map(async x => { x.bd = await bodyMatch(c, await measuredBody(x.blob).catch(e => (jErr(e,'bestScene'),null)), rbs, opt.chatIdentity); }));   // 13.3   // 9.85: față de poza de corp cu aceeași poziție
  // 9.42: cu motorul „ca în creator”, contează și cât respectă cererea (altfel câștiga varianta care copia poza de profil)
  // 9.86 (d): cât respectă cererea se întreabă doar dacă ai cerut detalii sau dacă primele două sunt aproape (altfel e clar cine câștigă)
  const shMax = () => Math.max(0, ...ok.map(x => x.sh || 0));
  const pre = x => (x.fd ?? .9) * pfbW(c, 'face') + (x.bd != null ? Math.min(.5, x.bd) : (rb ? .08 : 0)) * pfbW(c, 'body') + sharpPen(x, shMax()) + lookPen(x) + posePen(x) + crowdPen(x);
  const ord = ok.map(pre).sort((a, b) => a - b), close2 = ord.length > 1 && ord[1] - ord[0] < .06;
  if(S.photoEngine !== 'id' && ok.length > 1 && aiReady() && S.imgCheck !== 'off' && ((opt.asked && opt.asked.length) || close2)){ const sc = await adhScores(c, ok, shot, opt.asked, signal); if(sc) ok.forEach((x, k) => x.adh = sc[k]); }
  // 9.86 (corp): dacă în nicio schiță corpul nu trece, încă o tură, cu corectura de corp, înainte de poza mare (o dată)
  if(dr && rb && !opt.bodyRound && ok.every(x => x.bd != null && x.bd > bodyGate(c)) && rwCapLeft() >= rwPer() * n){
    pstage(signal, '🧍 Corpul nu seamănă în nicio schiță, încă o tură', 92);
    try{ let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'bestScene');}
      const rs2 = await batch([corr, `the body must match the full-body reference exactly: ${bodyOnly(c, id) || 'the same build and proportions'}`].filter(Boolean).join('; '), n);
      const ab2 = rs2.find(r => r.status === 'rejected' && stopPhotoRetry(r.reason)); if(ab2) throw ab2.reason;
      const ok2 = rs2.filter(r => r.status === 'fulfilled').map(r => r.value);
      for(const x of ok2){ x.fd = (await localFace(x.blob, c)).d; x.sh = await sharpOf(x.blob); x.bd = await bodyMatch(c, await measuredBody(x.blob).catch(e => (jErr(e,'bestScene'),null)), rbs, opt.chatIdentity); x.lk = await lookOf(c, x.blob, shot, opt); x.ps = await poseOfDraft(c, x, shot, opt); x.np = crowdOn(shot, opt) ? await extraPeople(x.blob) : 0; x.round2 = true; }
      ok.push(...ok2); opt.bodyRound = true;
    }catch(e){ if(stopPhotoRetry(e)) throw e; } }
  const tot = x => (x.fd ?? .9) * pfbW(c, 'face') + (x.bd != null ? Math.min(.5, x.bd) : (rb ? .08 : 0)) * pfbW(c, 'body') + sharpPen(x, shMax()) + lookPen(x) + posePen(x) + crowdPen(x) - (x.adh != null ? x.adh * .03 * pfbW(c, 'scene') : 0);   // 9.85 (4): corpul cântărește cât fața   // 9.83 (8): ce respingi des cântărește mai mult
  ok.sort((a, b) => (opt.bounded ? identityRank(c, a, !!rb) - identityRank(c, b, !!rb) : 0) || (opt.bounded && !rb && framingOf(shot).k==='close' && (opt.requestedExposure || exposureMode(shot))==='clothed' ? (a.fd ?? Infinity) - (b.fd ?? Infinity) : 0) || tot(a) - tot(b));
  if(ok.length > 1) addUsage(c.id, imgPrice() * (ok.length - 1), 'img', null, opt.tag || 'poze');   // prima e numărată de cine a cerut poza
  let best = ok[0]; best.cands = ok.map(x => x.fd); best.shCands = ok.map(x => x.sh); if(rb) best.bodyCands = ok.map(x => x.bd); if(ok.some(x => x.adh != null)) best.adhCands = ok.map(x => x.adh); if(ok.some(x => x.lk)) best.lkCands = ok.map(x => x.lk ? x.lk.pen : null); if(ok.some(x => x.ps)) best.psCands = ok.map(x => x.ps ? x.ps.pen : null);   // 10.1
  tmAdd(opt, 'alegere', tP);
  if(dr){ const tF = performance.now(); best = await draftFinal(c, best, shot, signal, opt); best.drafts = ok.length; tmAdd(opt, 'final', tF); }
  return best;
}
// generează, retușează fața, verifică; dacă e cazul, încă un retuș (9B) sau o refacere completă; păstrează varianta mai bună
/* ═════════ 🎯 9.21 identitate maximă pe Runware ═════════
   Un generator redesenează fața la fiecare poză, deci 1:1 perfect nu există; ce se poate: (1) 3 variante în paralel, telefonul
   măsoară fața fiecăreia (face-api, gratuit) și o păstrează pe cea mai apropiată de poza de profil; (2) dacă și aceea e „altă față”
   (distanță > 0,5), încă o tură de 3; (3) retușul feței cu ACELAȘI model (9B pe Runware): doar fața e redesenată după poza de profil
   și lipită la loc; rămâne numai dacă telefonul măsoară că e mai aproape. Doar pentru pozele din chat (nu stories/statusuri). */
const idBoostOn = (c, opt = {}) => S.idBoost !== 'off' && S.imgProv === 'runware' && !!c.photo && !opt.together && !isAuto(opt)
  && (c.stil || 'photo') === 'photo' && rwFor(sceneModel(opt));
async function idBoost(c, shot, signal, corr, opt = {}){
  const n = Math.max(1, Math.min(3, Math.floor(rwCapLeft() / rwPer())));
  let best = await bestScene(c, shot, signal, corr, {...opt, n});
  if(best.fd != null && best.fd > idMax(c) && rwCapLeft() >= rwPer() * n){
    pstage(signal, '🎯 Nu seamănă destul, mai încearcă', 93);
    try{
      const b2 = await bestScene(c, shot, signal, corr, {...opt, n, why:'variante'});
      addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze');
      if(b2.fd != null && b2.fd < best.fd) best = b2;
    }catch(e){ if(stopPhotoRetry(e)) throw e; }
  }
  if(rwFor('ancorat') && rwCapLeft() >= rwPer() && (best.fd == null || best.fd > fRet(opt))){   // 13.7 (3)   // 9.86 (e): fața deja foarte apropiată → fără retuș
    pstage(signal, '✨ Potrivește fața după poza de profil', 95); const tR = performance.now(); best.retTried = true;
    try{
      const r = await retouchBest(c, best.blob, signal, 'ancorat', shot, 'retus');
      if(r){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); if(r.used){ best.blob = r.blob; best.fd = r.d; best.bd = undefined; delete best.check; best.retouched = true; } }
    }catch(e){ if(stopPhotoRetry(e)) throw e; }
    tmAdd(opt, 'retus', tR);
  }
  return best;
}
async function makeScenePhoto(c, shot, signal, opt = {}){
  if(opt.publishDirect) return makeScenePhoto0(c,shot,signal,opt);
  photoWarm(c);   // 10.6 (C): modelele din telefon se încarcă în timp ce se generează poza (nu la deschiderea chatului)
  if(lookOn(c, opt) && S.imgProv === 'runware') lookRefOf(c).catch(e => jErr(e,'makeScenePhoto'));   // 10.0
  const portrait = c.photo, bodyKey = c.photoFull;
  const refDistance = async () => {
    if(!portrait || !bodyKey || opt.usePortraitBody) return null;
    const key = 'face-v2|' + portrait + '|' + bodyKey;
    if(c.pfDist?.k === key) return c.pfDist.d;
    const body = await DB.get(bodyKey).catch(e => (jErr(e,'refDistance'),null));
    const d = body ? (await localFace(body, c)).d : null;
    if(c.photo !== portrait || c.photoFull !== bodyKey) return null;
    c.pfDist = {k:key,d}; saveChars();
    return d;
  };
  const [r, referenceDistance] = await Promise.all([makeScenePhoto0(c, shot, signal, opt), refDistance().catch(e => (jErr(e,'makeScenePhoto'),null))]);
  if(opt.kind === 'chat' && !opt.together && !opt.partner && referenceDistance != null && referenceDistance > idMax(c))
    toast('Fața din poza întreagă pare diferită de portret. Verifică reperele personajului.', 5000);
  if(r.bd != null && r.bd > bodyGate(c) && !opt.together && !opt.partner) r.bodyWarn = bodyPct(r.bd);   // 9.85 (6)
  // 9.50: ce a primit generatorul și cât seamănă, pentru „Ce scenă a ales” (de ce arată diferit)
  try{
    let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'makeScenePhoto');}
    const T = idText(c, id, shot);
    if(r.fd === undefined && !opt.together && !opt.partner) r.fd = (await localFace(r.blob, c)).d;
    r.gen = {eng:r.engine || (S.photoEngine === 'id' ? 'id' : 'creator'), mdl:useF3() ? 'FLUX 3' : 'Klein 9B', refs:r.refs || (S.photoEngine === 'id' ? 'față + corp + unghiuri' : 'față'),
      src:T.src, look:T.t.slice(0, 600), fd:r.fd != null ? Math.round(r.fd * 1000) / 1000 : null, ret:!!r.retouched, bfix:!!r.bodyRetry,
      sheet:sheetPick(c, shot).map(s => SHEET_RO[s.ang]), bwarn:r.bodyWarn ?? null, flow:r.bounded ? 'direct' : 'legacy', fast:!!r.fast, tm:tmOn(opt) ? {...opt.tm.s} : null, dr:r.drafts || 0, dfd:r.draftFd != null ? Math.round(r.draftFd * 1000) / 1000 : null, fix:r.fixed || [], miss:opt.miss || '', corr:r.corr0 ? r.corr0.slice(0, 300) : ''};   // 9.83
    // portretul și poza întreagă: aceeași persoană? (chatul ia fața din portret)
    if(referenceDistance != null) r.gen.pf = Math.round(referenceDistance * 1000) / 1000;
  }catch(e){jErr(e,'makeScenePhoto');}
  return r;
}
const BODY_VISIBILITY_RO = {comparable:'comparabil',clothing:'ascuns de ținută',pose:'poziție sau perspectivă',framing:'în afara cadrului',uncertain:'vizibilitate insuficientă'};
function bodyVisibilityNotice(checked){
  const reason = key => checked?.[key] && checked[key] !== 'comparable' ? BODY_VISIBILITY_RO[checked[key]] : '';
  const body = reason('bodyVisibility'), bust = reason('bustVisibility');
  if(body) return 'Proporțiile corpului nu se pot evalua vizual (' + body + ').';
  if(bust) return 'Proporțiile bustului nu se pot evalua vizual (' + bust + ').';
  return '';
}
async function verifyStudioPhoto(c, blob, shot, signal, opt){
  const diagnostic = {runware:typeof rwImageMeta !== 'undefined' ? rwImageMeta.get(blob) : null,visualStatus:S.imgCheck === 'off' ? 'dezactivat' : 'neapelat'};
  const failure = message => Object.assign(new Error(message), {photoKind:'local',photoDiagnostic:diagnostic, reviewBlob:blob});
  const frame = opt.chatIdentity ? chatBodyFrame(shot,opt) : framingOf(shot).k;
  const ref = opt.chatIdentity && frame !== 'close' ? await chatBodyReference(c,opt) : null;
  if(opt.chatIdentity){
    opt = {...opt,chatBodyRef:ref};
    diagnostic.chatBodyRef = ref ? {k:ref.k,pose:ref.pose,source:ref.source} : null;
  }
  const hasBody = opt.chatIdentity ? !!ref : !!(opt.usePortraitBody ? c.photo : c.photoFull);
  const bodyVisible = !opt.together && hasBody && frame !== 'close';
  if(opt.chatIdentity && frame === 'full' && !hasBody) throw failure('Poza a rămas nepublicată: pentru un cadru de corp întreg lipsește un reper de corp.');
  if(opt.chatIdentity && S.imgCheck === 'off') throw failure('Poza a rămas nepublicată: verificarea vizuală a identității este dezactivată.');
  const [faceResult, body] = await Promise.all([
    localFace(blob,c),
    bodyVisible ? Promise.all([photoBodySigs(c,opt), measuredBody(blob)]).then(([refs,sig]) => bodyMatch(c,sig,refs,true)).catch(e => (jErr(e,'verifyStudioPhoto'),null)) : null
  ]);
  const face = faceResult.d;
  const faceLimit = idMax(c);
  Object.assign(diagnostic,{face,faceLimit,body,bodyLimit:bodyVisible && body != null ? bodyGate(c) : null,reference:!bodyVisible ? 'fără comparație corp' : opt.chatIdentity ? chatBodyRefLabel(ref) : opt.usePortraitBody ? 'portret' : 'poza întreagă / fișa de corp',spontaneous:!!opt.spontaneous});
  const faceMismatch = face != null && face > faceLimit;
  const borderlineFace = faceMismatch && opt.sceneWardrobe && (viSceneRole(shot) !== 'front' || face - faceLimit <= .10);
  const hardFace = faceMismatch && (!borderlineFace || S.imgCheck === 'off');
  const rejectFace = () => { throw failure('Poza a rămas nepublicată: fața diferă de portretul de referință. Poți reîncerca într-un cadru cu fața clar vizibilă.'); };
  const bodyUnknown = bodyVisible && body == null;
  const limit = diagnostic.bodyLimit;
  const bodyMismatch = bodyVisible && body != null && body > limit;
  const borderlineBody = bodyMismatch && opt.sceneWardrobe && body - limit <= .06 && S.imgCheck !== 'off';
  const hardBody = bodyMismatch && !borderlineBody;
  const dressedShot = identityOutfit(c,shot,opt), fixed = dressedShot !== shot;
  const compareBust = opt.compareBust && bodyVisible;
  const ordinary = !opt.together && !opt.partner && (opt.requestedExposure || exposureMode(shot)) === 'clothed';
  if(S.imgCheck !== 'off' && (opt.chatIdentity || ordinary || face == null || borderlineFace || bodyUnknown || borderlineBody || fixed || compareBust)){
    const checked = await checkPhoto(c,blob,dressedShot,signal,!!opt.together,[...(opt.asked||[]), ...(fixed ? ['The visible parts of this fixed outfit match: ' + c.outfitLock] : [])],opt).catch(error => {
      if(error.name === 'AbortError') throw error;
      diagnostic.visualStatus = !aiReady() ? 'API vizual indisponibil' : /credit|balance|payment/i.test(String(error.message)) ? 'credit API vizual insuficient' : /json|răspuns/i.test(String(error.message)) ? 'răspuns vizual invalid' : 'eroare API vizual / procesare';
      diagnostic.visualError = String(error.message || error).slice(0,240);
      diagnostic.visualAttempts=error.visualAttempts||[];
      return null;
    });
    if(checked){ diagnostic.visualStatus = 'evaluat'; diagnostic.visualAttempts=checked.visualAttempts||[]; } else if(diagnostic.visualStatus === 'neapelat') diagnostic.visualStatus = 'răspuns fără rezultat';
    diagnostic.visualFace = checked?.face ?? null;
    diagnostic.visualScene = checked?.scene ?? null;
    diagnostic.visualBody = checked?.body ?? null;
    diagnostic.visualBust = checked?.bust ?? null;
    diagnostic.visualBodyVisibility = checked?.bodyVisibility ?? null;
    diagnostic.visualBustVisibility = checked?.bustVisibility ?? null;
    diagnostic.visualBodyEvidence = checked?.bodyEvidence || '';
    diagnostic.visualBustEvidence = checked?.bustEvidence || '';
    diagnostic.visualLimbIntegrity = checked?.limbIntegrity ?? 'unknown';
    diagnostic.visualAnatomy = checked?.anatomy ?? null;
    diagnostic.visualHands = checked?.hands ?? null;
    diagnostic.visualFraming = checked?.framing ?? null;
    diagnostic.visualAsked = checked?.asked ?? null;
    diagnostic.visualMissing = checked?.missing ?? [];
    diagnostic.visualFix = checked?.fix ?? '';
    const visibilityNotice = opt.chatIdentity && frame !== 'close' ? bodyVisibilityNotice(checked) : '';
    if(opt.chatIdentity){
      diagnostic.permanentMatch = checked?.permanentMatch ?? null;
      if(!checked) throw failure('Poza a rămas nepublicată: evaluatorul vizual nu a putut verifica identitatea.');
      if(opt.composition){
        diagnostic.personCount = checked.personCount; diagnostic.fullBodyVisible = checked.fullBodyVisible;
        if(checked.personCount !== 1 || (opt.composition === 'solo-full' && checked.fullBodyVisible !== true)) throw failure('Poza a rămas nepublicată: încadrarea individuală cerută nu a fost confirmată.');
      }
      diagnostic.hairLooksWet = checked.hairLooksWet ?? null;
      if(checked.hairLooksWet === true && !photoHairAllowsMoisture(shot)) throw failure('Poza a rămas nepublicată: părul pare ud, iar scena nu cere acest lucru.');
      if(checked.face < 8) rejectFace();
      if(checked.permanentMatch === false || checked.mustMiss?.length || [checked.hair,checked.skin,checked.marks].some(score => score != null && score < 6)) throw failure('Poza a rămas nepublicată: trăsăturile vizibile diferă de fișa de identitate.');
      if(frame !== 'close' && ((checked.body != null && checked.body < 8) || (checked.bust != null && checked.bust <= 5))) throw failure('Poza a rămas nepublicată: proporțiile vizibile diferă de reperul de corp.');
      if(frame === 'mid' && !hasBody && checked.body == null) throw failure('Poza a rămas nepublicată: proporțiile vizibile nu s-au putut confirma față de portret.');
    }
    if(!checked && ordinary) throw failure('Poza a rămas nepublicată: evaluatorul vizual indisponibil'+(hardFace?' și distanța facială depășește pragul':'')+'. Reevaluează fotografia fără regenerare.');
    if(hardFace) rejectFace();
    if(hardBody) throw failure(visibilityNotice
      ? 'Poza a rămas nepublicată: conturul măsurat diferă de reper. ' + visibilityNotice
      : 'Poza a rămas nepublicată: diferență clară la măsurarea proporțiilor față de reperul de corp.');
    const quality = ordinary ? ordinaryQualityReview(checked,shot) : '';
    if(ordinary && !checked) throw failure('Poza a rămas nepublicată: evaluatorul vizual nu a putut verifica fotografia. Verifică manual fotografia.');
    if(quality) throw failure('Poza a rămas nepublicată: '+quality+'. Verifică manual fotografia.');
    if((face == null || borderlineFace) && (!(checked?.face >= 9) || (faceMismatch && face - faceLimit > .10))) throw failure('Poza a rămas nepublicată: fața nu s-a putut confirma față de portret. Încearcă un cadru cu fața clar vizibilă sau un portret mai apropiat.');
    if(borderlineBody && (!(checked?.body >= 9) || (checked.bust != null && checked.bust < 8))) throw failure(checked?.body == null
      ? 'Poza a rămas nepublicată: măsurătoarea corpului a depășit puțin limita, iar comparația vizuală nu a putut confirma proporțiile. Încearcă un cadru mai apropiat ca poziție de reper.'
      : 'Poza a rămas nepublicată: comparația vizuală nu confirmă proporțiile reperului de corp.');
    if(bodyUnknown && checked?.body == null && !opt.allowBodyUnknown) throw failure('Poza a rămas nepublicată: corpul nu se poate verifica. ' + (visibilityNotice || 'Cere un cadru cu silueta clar vizibilă.'));
    if(bodyVisible && (face == null || bodyUnknown || fixed) && checked?.body != null && checked.body < 8) throw failure('Poza a rămas nepublicată: proporțiile vizibile diferă de reperul de corp.');
    if(fixed && (checked?.asked == null || checked.asked < 8)) throw failure('Poza a rămas nepublicată: ținuta fixă nu a trecut verificarea.');
    if(visibilityNotice){ if(opt.diagnosticOut) Object.assign(opt.diagnosticOut,diagnostic); return visibilityNotice; }
    if(checked?.bust != null && checked.bust <= 5) return 'Volumul bustului diferă vizibil de reperul de corp.';
    if(bodyUnknown && checked?.body == null){ if(opt.diagnosticOut) Object.assign(opt.diagnosticOut,diagnostic); return 'Corpul nu a putut fi verificat în acest cadru.'; }
  }
  if(hardFace) rejectFace();
  if(hardBody) throw failure('Poza a rămas nepublicată: diferență clară la măsurarea proporțiilor față de reperul de corp.');
  if(S.imgCheck === 'off' && (face == null || (bodyUnknown && !opt.allowBodyUnknown) || fixed)) throw failure('Poza a rămas nepublicată: verificarea necesară este dezactivată.');
  if(opt.diagnosticOut) Object.assign(opt.diagnosticOut,diagnostic);
}
function identityRank(c, result, bodyExpected){
  const face = result.fd == null ? 1 : result.fd > idMax(c) ? 3 : 0;
  const body = !bodyExpected ? 0 : result.bd == null ? 1 : result.bd > bodyGate(c) ? 3 : 0;
  return face + body;
}
async function boundedScene(c, shot, signal, opt){
  const standard = opt.publishDirect || standardChatPhoto(c,shot,opt);
  const mode = {...opt, bounded:true, n:standard ? 1 : Math.min(2, bestN(c, opt))};
  const reference = opt.miss ? await identityOf(c).catch(e => (jErr(e,'boundedScene'),null)) : null;
  const corrections = [opt.fixNote || '', pfbCorr(c, reference, opt.miss, opt), opt.chatIdentity ? '' : mustCorr(c)].filter(Boolean).join('; ').slice(0, 900);
  const result = await bestScene(c, shot, signal, corrections || null, mode);
  result.bounded = true;
  if(opt.publishDirect) return result;
  result.fd ??= (await localFace(result.blob, c)).d;
  const measureBody = async blob => bodyMatch(c, await measuredBody(blob).catch(e => (jErr(e,'measureBody'),null)), await photoBodySigs(c,opt).catch(e => (jErr(e,'measureBody'),[])), opt.chatIdentity).catch(e => (jErr(e,'measureBody'),null));
  if((opt.chatIdentity ? opt.chatBodyRef : c.photoFull) && framingOf(shot).k !== 'close' && result.bd == null) result.bd = await measureBody(result.blob);
  if(standard) return result;
  const fixFace = result.fd != null && result.fd > idMax(c);
  const fixBody = !opt.usePortraitBody && result.bd != null && result.bd > bodyGate(c);
  if(!fixBudget() || (!fixFace && !fixBody)) return result;
  try{
    const corrected = fixFace
      ? await retouchBest(c, result.blob, signal, 'ancorat', shot, 'retus')
      : opt.usePortraitBody ? null : await bodyPass(c, result.blob, signal, shot, await exactSize(result.blob), opt);
    if(!corrected) return result;
    addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze');
    if(fixFace && !corrected.used) return result;
    const blob = fixFace ? corrected.blob : corrected;
    const fd = fixFace ? corrected.d : (await localFace(blob, c)).d;
    const bd = result.bd != null ? await measureBody(blob) : result.bd;
    if(result.fd != null && (fd == null || fd > result.fd + (fixFace ? 0 : .02) || (result.fd <= idMax(c) && fd > idMax(c)))) return result;
    if(result.bd != null && (bd == null || (fixFace ? bd > result.bd + .02 || (result.bd <= bodyGate(c) && bd > bodyGate(c)) : bd >= result.bd - .03))) return result;
    return {...result, blob, fd, bd, check:undefined, lk:undefined, ps:undefined, np:undefined, adh:undefined, fixed:[fixFace ? 'față' : 'corp']};
  }catch(e){ if(stopPhotoRetry(e)) throw e; return result; }
}
async function makeScenePhoto0(c, shot, signal, opt = {}){
  shot=cleanPhotoScene(shot,opt);
  try{ await ageLook(c); }catch(e){jErr(e,'makeScenePhoto0');}   // 9.94 (D)
  if([opt.requestedExposure, exposureMode(shot)].some(mode => mode && mode !== 'clothed') && !clearlyAdultCharacter(c)) throw new Error((looksYoung(c) ? 'Pentru acest cadru, verificarea de siguranță nu a confirmat statutul de adult: în poza de profil personajul pare sub 18 ani. Consultă diagnosticul vârstei din Profil.' : 'Pentru acest cadru trebuie să știu că personajul e adult, dar profilul lui nu are vârsta. Scrie vârsta în Profil → Cum arată (de exemplu: 45 de ani) și cere poza din nou.'));
  if(looksYoung(c) && (exposureMode(shot) !== 'clothed' || /lingerie|underwear|bikini|thong|swimsuit|bra\b|panties|sexy|seductive|sensual|provocative|lenjerie|chilo[țt]i|sutien|costum de baie|tanga|sexi|seduc[ăa]t|senzual|provocat/i.test(String(shot || '')))) throw new Error('Personajul nu pare clar adult, așa că pozele de felul ăsta sunt oprite pentru el.');
  if(opt.publishDirect) return boundedScene(c,shot,signal,opt);
  if(S.photoFlow === 'bounded' && opt.kind === 'chat' && !isAuto(opt) && !opt.together && !opt.partner
    && (!opt.spont || standardChatPhoto(c,shot,opt)) && idBoostOn(c, opt) && !useF3()) return boundedScene(c, shot, signal, opt);
  const boost = idBoostOn(c, opt) && !useF3();
  const gen0 = (corr, o) => boost ? idBoost(c, shot, signal, corr, o) : scenePhoto(c, shot, signal, corr, o);
  // 9.50: o singură variantă: silueta se măsoară în telefon față de poza întreagă; dacă e alt corp, încă o încercare (o dată)
  const gen = async (corr, o) => {
    const x = await gen0(corr, o);
    if(x.bd !== undefined || o.together || o.partner || framingOf(shot).k === 'close' || (c.stil || 'photo') !== 'photo') return x;
    const refs = await photoBodySigs(c,o).catch(e => (jErr(e,'gen'),[])); if(!refs.length) return x;
    x.bd = await bodyMatch(c, await measuredBody(x.blob).catch(e => (jErr(e,'gen'),null)), refs, o.chatIdentity);
    if(x.bd == null || x.bd <= bodyMax(c) || corr === 'body' || localFixOn(c, o) || o.usePortraitBody || (!rwFor() && !useF3())) return x;   // 9.85: cu repararea țintită, corpul se repară întâi local
    try{
      pstage(signal, '🧍 Corpul nu seamănă cu poza întreagă, mai încearcă', 94);
      let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'gen');}
      const y = await gen0(`the body must match exactly: ${(!o.chatIdentity && bodyOnly(c, id)) || 'the same build as the full-body reference'}`, o);
      addUsage(c.id, imgPrice(), 'img', null, o.tag || 'poze');
      y.bd = await bodyMatch(c, await measuredBody(y.blob).catch(e => (jErr(e,'gen'),null)), refs, o.chatIdentity);
      const fx = x.fd ?? (await localFace(x.blob, c)).d, fy = y.fd ?? (await localFace(y.blob, c)).d;
      if(y.bd != null && y.bd < x.bd - .03 && (fy == null || fx == null || fy <= fx + .05)){ y.fd = fy; y.bodyRetry = true; return y; }
      x.fd = fx;
    }catch(e){ if(stopPhotoRetry(e)) throw e; }
    return x;
  };
  // 9.83 (8): ce ai spus că n-a mers (și ce respingi des la personajul ăsta) intră ca o corectură de la prima încercare
  let id0 = null; const P0 = pfbGet(c); if(opt.miss || PFB_KEYS.some(k => P0[k] >= 1.5)) try{ id0 = await identityOf(c); }catch(e){jErr(e,'makeScenePhoto0');}
  const corr0 = [opt.fixNote || '', ...(opt.together || opt.partner ? [] : [pfbCorr(c, id0, opt.miss, opt), opt.chatIdentity ? '' : mustCorr(c)])].filter(Boolean).join('; ').slice(0, 900);   // 17.12: + corecția de anatomie   // 10.0 (F6): ce ai ales peste poză și ce pică des
  let a = await gen(corr0 || null, opt);
  if(corr0) a.corr0 = corr0;
  if(a.lk === undefined && lookOn(c, opt)) a.lk = await lookOf(c, a.blob, shot, opt);   // 10.0: și la o singură variantă
  if(S.imgCheck === 'off' || !aiReady()) return a;
  // 9.86 (c): fața, corpul și scena deja măsurate ca bune → fără verificarea cu Claude (câteva secunde mai repede)
  const P1 = pfbGet(c), adhTop = a.adhCands ? Math.max(...a.adhCands.filter(x => x != null)) : null;
  if(!opt.together && !opt.partner && !opt.miss && !(opt.asked && opt.asked.length) && !PFB_KEYS.some(k => P1[k] >= 1.5)
    && a.fd != null && a.fd <= FACE_RET && (framingOf(shot).k === 'close' || (a.bd != null && a.bd <= bodyMax(c) * .8)) && (a.adh == null || a.adh >= 7) && (adhTop == null || adhTop >= 7) && !lookBadOf(a.lk) && !mustOf(c).length){ a.fast = true; return a; }   // 10.0: cu trăsături obligatorii sau culori în afara toleranței, verificarea rămâne
  const tC = performance.now();
  try{ a.check = await checkPhoto(c, a.blob, shot, signal, opt.together, opt.asked, opt); }catch(e){ if(stopPhotoRetry(e)) throw e; return a; }
  tmAdd(opt, 'verificare', tC);
  // 9.39: dacă verificarea vede o nepotrivire de corp, încearcă o editare localizată după referința corporală.
  // Se păstrează editarea numai dacă scorul general nu scade și fața/scena rămân stabile.
  if(a.check && a.check.body != null && a.check.body < 7){
    let id = null; try{ id = await identityOf(c); }catch(e){jErr(e,'makeScenePhoto0');}
    if(bodyFixOn(c, shot, opt, id)){
      try{
        pstage(signal, '🧍 Potrivește proporțiile corpului', 94);
        const fixed = opt.usePortraitBody ? null : await bodyPass(c, a.blob, signal, shot, undefined, opt);
        if(fixed){
          addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze');
          const fc = await checkPhoto(c, fixed, shot, signal, opt.together, opt.asked, opt).catch(e => { if(stopPhotoRetry(e)) throw e; return null; });
          const quality = x => !x ? 0 : x.face * 2 + x.scene + x.framing * .5 + (x.asked ?? 6) * 1.2 + (x.body ?? 6) * 1.5 + (x.hair ?? 6) * .7 + (x.marks ?? 6) * .5;
          if(fc && fc.body != null && fc.body > a.check.body && fc.face >= a.check.face - 1 && fc.scene >= a.check.scene - 1 && quality(fc) >= quality(a.check) - .5){
            a = {...a, blob:fixed, check:fc, bodyCorrected:true};
          }
        }
      }catch(e){ if(stopPhotoRetry(e)) throw e; console.warn('Potrivirea corpului nu a reușit:', e); }
    }
  }
  // 9.83 (5): scena e bună și doar fața / părul nu se potrivesc → se repară numai acolo, nu toată poza
  if(a.check && localFixOn(c, opt)){
    const ck = a.check, sceneOk = ck.scene >= 6 && ck.framing >= 5 && (ck.asked == null || ck.asked >= 8);
    const mz = (ck.mustMiss || []).map(x => x.zone);   // 10.0 (F6): o trăsătură obligatorie picată se repară tot țintit (măsurătoarea din telefon singură nu pornește reparații plătite)
    const needF = ck.face < 8 || mz.includes('eyes') || mz.includes('face'), needH = (ck.hair != null && ck.hair < 6) || mz.includes('hair'), needB = a.bd != null && a.bd > bodyMax(c) && framingOf(shot).k !== 'close' && !looksYoung(c);   // 9.85 (5); 9.94 (D)
    if(sceneOk && (needF || needH || needB)){
      let blob = a.blob; const done = [], model = rwFor('ancorat') ? 'ancorat' : 'eco', tX = performance.now();
      try{
        if(needF && fixBudget()){ a.retTried = true; pstage(signal, '✨ Repară doar fața', 95); const r = await retouchBest(c, blob, signal, model, shot, 'retus'); if(r){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); if(r.used){ blob = r.blob; done.push('față'); } } }
        if(needH && fixBudget()){ pstage(signal, '💇 Repară doar părul', 95); const y = await facePass(c, blob, signal, model, shot, 'retus', null, 'hair'); if(y){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); blob = y; done.push('păr'); } }
        let bd1 = a.bd;
        if(needB && fixBudget()){ pstage(signal, '🧍 Potrivește doar corpul după poza întreagă', 95);
          const y = opt.usePortraitBody ? null : await bodyPass(c, blob, signal, shot, await exactSize(blob), opt);
          if(y){ addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze');
            const b2 = await bodyMatch(c, await measuredBody(y).catch(e => (jErr(e,'makeScenePhoto0'),null)), opt.chatIdentity ? await photoBodySigs(c,opt) : null, opt.chatIdentity), f0 = (await localFace(blob, c)).d, f1 = (await localFace(y, c)).d;
            if(b2 != null && b2 < a.bd - .03 && (f0 == null || f1 == null || f1 <= f0 + .03)){ blob = y; bd1 = b2; done.push('corp'); } } }   // rămâne doar dacă măsurătoarea se apropie și fața nu se strică
        if(done.length){
          const fc = await checkPhoto(c, blob, shot, signal, opt.together, opt.asked, opt).catch(e => { if(stopPhotoRetry(e)) throw e; return null; });
          const q = x => x.face * 2 + x.scene + x.framing * .5 + (x.asked ?? 6) * 1.2 + (x.body ?? 6) + (x.hair ?? 6) * .9 + (x.marks ?? 6) * .5 - (x.mustMiss ? x.mustMiss.length * 2 : 0);   // 10.0 (F6)
          const onlyBody = done.length === 1 && done[0] === 'corp';   // corpul e deja confirmat prin măsurare
          if(fc && (q(fc) > q(ck) || (onlyBody && fc.face >= ck.face - 1)) && fc.scene >= ck.scene - 1){ a = {...a, blob, check:fc, fixed:done, bd:bd1}; if(done.includes('față')){ a.retouched = true; a.fd = (await localFace(blob, c)).d; } }
        }
      }catch(e){ if(stopPhotoRetry(e)) throw e; console.warn('Repararea țintită n-a mers:', e); }
      tmAdd(opt, 'reparare', tX);
    }
  }
  const bodyBad = y => y && y.bd != null && y.bd > bodyGate(c);   // 9.85 (6): garanția de corp, măsurată în telefon
  const bad = x => x && ((opt.chatIdentity && x.hairLooksWet === true) || (!opt.together && !opt.partner && exposureMode(shot)==='clothed' && !!anatomyIssue(x,shot)) || x.face < 8 || x.scene < 6 || x.framing < 5 || (x.asked != null && x.asked < 8) || (x.body != null && x.body < 7 && !(a.fixed && a.fixed.includes('corp') && a.bd != null && a.bd <= bodyMax(c))) || (x.hair != null && x.hair < 6) || (x.marks != null && x.marks < 6) || (x.hands != null && x.hands < 5) || (x.mustMiss && x.mustMiss.length > 0) || bodyBad(a));   // 9.85: corpul reparat și confirmat prin măsurare nu mai cere poză nouă   // 9.39: corectare corp înainte de refacerea scenei
  if(!bad(a.check) || !rwFor()) return a;
  let b;
  try{ b = await gen([opt.chatIdentity && a.check.hairLooksWet === true ? 'Restore naturally dry hair as in the portrait, with the same hairstyle and color.' : '',(!opt.together && !opt.partner && exposureMode(shot)==='clothed' && anatomyIssue(a.check,shot) ? 'Correct the camera geometry and visible limbs; '+(a.check.anatomy?.evidence||'') : a.check.fix) || (bodyBad(a) ? '' : 'follow the scene and keep the face of the reference'), bodyBad(a) ? 'the body must be exactly the body of the full-body reference: the same build, weight and proportions' : '', corr0].filter(Boolean).join('; '), opt); addUsage(c.id, imgPrice(), 'img', null, opt.tag || 'poze'); }
  catch(e){ if(stopPhotoRetry(e)) throw e; return a; }
  try{ b.check = await checkPhoto(c, b.blob, shot, signal, opt.together, opt.asked, opt); }catch(e){ if(stopPhotoRetry(e)) throw e; }
  if(b.lk === undefined && lookOn(c, opt)) b.lk = await lookOf(c, b.blob, shot, opt);
  const sc = x => x ? x.face * 2 + x.scene + x.framing * .5 + (x.asked != null ? x.asked * 1.5 : 0) + (x.body ?? 6) * 1.2 + (x.hair ?? 6) * .7 + (x.marks ?? 6) * .5 - (x.mustMiss ? x.mustMiss.length * 2 : 0) : 0;   // 9.36: „nu se vede” = neutru, nu 0
  const sc2 = x => sc(x.check) - (x.bd != null ? Math.min(.5, x.bd) * 20 : 0) - lookPen(x) * 20 - (opt.chatIdentity && x.check?.hairLooksWet === true ? 4 : 0);   // 9.85: și corpul măsurat
  const audit = !opt.together && !opt.partner && exposureMode(shot)==='clothed';
  const good = x => !!x.check && !anatomyIssue(x.check,shot);
  const best = b.check && (audit && good(a)!==good(b) ? good(b) : sc2(b)>sc2(a)) ? b : a;
  best.retried = true;
  if(corr0) best.corr0 = corr0;
  return best;
}
function isImagePolicyError(e){
  const m = String(e && e.message || e || '').toLowerCase();
  return /(?:\b3030\b|image_other|nsfw|not safe for work|content.?policy|safety filter|safety.?check|moderation|sexual content|explicit content|prohibited content|content blocked|prompt blocked|unsafe prompt|nudity is not allowed|violat(?:es|ion) (?:the )?(?:policy|guidelines)|flagged as)/i.test(m);
}
function stopPhotoRetry(error){
  return error?.name === 'AbortError' || error?.photoKind === 'provider' || error?.cap === true || isImagePolicyError(error);
}
async function genImage(prompt, ref, signal, ref2, opt = {}){
  if(!opt.quiet){
    if(live && live.stage && live.stage.p >= 95 && busy && busy.signal === signal){ live.stage.pv = 50; }   // a doua încercare: bara coboară la jumătate
    pstage(signal, live && live.stage && live.stage.p >= 95 ? '🔁 Nu-i place, mai face una' : '📸 Face poza', 92);
  }
  if(S.imgProv !== 'runware') throw new Error('Pozele sunt oprite. Pornește-le din Setări.');
  if(!rwReady()) throw Object.assign(new Error('Lipsește cheia Runware. Pune-o în Setări → Claude și chei.'), {cap:true});
  if(rwCapLeft() < rwPer()) throw Object.assign(new Error(`Ai atins plafonul zilnic Runware (${usd(rwDay().usd)} azi). Pozele revin mâine, sau mărește plafonul din Setări → Poze.`), {cap:true});
  const model = opt.model || S.wkChat || 'ancorat';
  try{ return await rwImage(prompt, ref, ref2, opt, signal, model); }
  catch(e){
    if(e.name === 'AbortError' || opt.rw || opt.referenceJob || e.deliveryPending) throw e;
    if(isImagePolicyError(e)) throw Object.assign(new Error('Furnizorul Runware a blocat cererea din cauza regulilor de conținut. Modifică solicitarea sau verifică politica modelului.'), {photoKind:'provider'});
    rwFailed(e); throw e;
  }
}

/* ═════════ ⚡ 9.18 Runware ═════════
   Toate pozele: FLUX.2 klein 9B (runware:400@2), cu reperele (fața + poza de profil + până la 2 unghiuri), fără accelerare.
   Cheia stă în telefon; costul real al fiecărei poze se citește din răspuns (includeCost); plafon zilnic în $.
   17.48: Cloudflare (Worker, neuroni, seif, notificări) a ieșit complet din aplicație. */
const RW_KL = 'runware:400@2', RW_KV = 'runware:400@6', RW_URL = 'https://api.runware.ai/v1';
// 11.6 (K1): FLUX.2 klein 9B KV = același model 9B, cu reperele calculate o dată și ținute în memorie între pași (până la ~2,5× mai repede
// cu repere, același preț). Revine singur la klein 9B (o săptămână) dacă Runware refuză modelul; „Klein 9B clasic” din Setări îl alege mereu.
// 12.0: implicit din nou klein 9B clasic (toată fidelitatea din 9.x–11.5 e reglată pe el); KV doar dacă îl alegi tu („kleinkv”)
const rwKlein = () => S.photoModel === 'kleinkv' && !(S.kvBad && Date.now() - S.kvBad < 7 * 864e5) ? RW_KV : RW_KL;
const usd4 = v => '$' + (+v || 0).toFixed(4);   // costurile Runware sunt fracțiuni de cent
const RW_CAP = {'0.25':.25, '0.5':.5, '1':1, none:Infinity};
let rwToastT = 0;
const rwReady = () => !!String(S.rwKey || '').trim();
function rwDay(){ const d = new Date().toISOString().slice(0, 10); if(!S.rwBy || S.rwBy.d !== d) S.rwBy = {d, usd:0, n:0}; return S.rwBy; }
const rwPer = () => S.rwAvg > 0 ? S.rwAvg : .004;                       // estimare până la primele poze reale
const rwCapLeft = () => (RW_CAP[S.rwCap] ?? .5) - rwDay().usd;
const rwFor = () => S.imgProv === 'runware' && rwReady() && rwCapLeft() >= rwPer();
function rwFailed(e){ if(Date.now() - rwToastT > 5 * 60e3 && !isCredit(e)){ rwToastT = Date.now(); toast('⚡ ' + String(e.message).slice(0, 180), 6000); } }
function rwSize(size){ return String(size || S.wkSize || '768x1024').split('x').map(v => Math.min(2048, Math.max(128, Math.round((parseInt(v, 10) || 1024) / 16) * 16))); }
async function runwareInputImages(ref, ref2, opt){
  // 2 repere = fața (image) + poza de profil (image_1) + unghiurile; reper unic = poza de profil
  const two = opt.force ? !!opt.force.two && !!ref : !!(ref && ref2), refs = [];
  if(two){ refs.push(await toJpegC(ref, opt.px1 || 512, .92)); if(ref2) refs.push(await toJpegC(ref2, opt.px2 || 512, .92)); for(const x of (opt.extra || []).slice(0, 2)) refs.push(await toJpegC(x, opt.pxX || 768, .94)); }
  else { const one = opt.one || (ref2 || ref); if(one) refs.push(await toJpegC(one, (opt.force && opt.force.px) || 1024, .92)); }
  return {two,refs};
}
async function rwImage(prompt, ref, ref2, opt, signal, model){
  const {two,refs} = await runwareInputImages(ref,ref2,opt);
  const p = two ? prompt : (opt.p1 || prompt.replace(/,? ?image 2 is a close-up of the same face\. ?/i, ' '));
  const [w, h] = rwSize(opt.size);
  const blob = await rwRun(p, refs, w, h, signal, rwKlein(), opt.multi || 1, undefined, opt.referenceJob);
  return blob;
}
/* 9.43: 💎 FLUX 3 Image pe Runware (bfl:flux@3-image): model mare, făcut pentru editare și pentru a păstra aceeași persoană din
   imagini de referință (până la 10). Fără seed, pași sau CFG; doar mărimile din tabelul lor (aici treapta 0.75K, ~$0,041/poză);
   „grounding” (căutare pe web înainte de generare) oprit. Se folosește când alegi „💎 FLUX 3” în Setări → Poze → ⚡ Runware. */
const RW_F3 = 'bfl:flux@3-image';
const F3_SIZES = [[1168, 496], [1088, 544], [1024, 576], [944, 624], [912, 656], [880, 672], [864, 688], [768, 768], [688, 864], [672, 880], [656, 912], [624, 944], [576, 1024], [544, 1088], [496, 1168]];
function f3Size(size){ const [w, h] = String(size || '768x1024').split('x').map(Number), r = (w || 3) / (h || 4); return F3_SIZES.slice().sort((a, b) => Math.abs(Math.log(a[0] / a[1] / r)) - Math.abs(Math.log(b[0] / b[1] / r)))[0]; }
if(S.photoModel === 'klein2') S.photoModel = 'klein';   // 12.0: „clasic” e acum implicitul
const useF3 = () => S.photoModel === 'flux3' && S.imgProv === 'runware' && rwReady() && rwCapLeft() >= .05;
async function f3Image(prompt, refs, size, signal, why){
  if(!rwReady()) throw new Error('Lipsește cheia Runware. Pune-o în Setări → Claude și chei.');
  if(rwCapLeft() < .05){ const e = new Error(`Ai atins plafonul zilnic Runware (${usd(rwDay().usd)} azi). Mărește-l din Setări → Poze sau revino mâine.`); e.cap = true; throw e; }
  if(why !== 'quiet') pstage(signal, '💎 Face poza (FLUX 3)', 92);
  const [w, h] = f3Size(size), jp = [];
  for(const b of (refs || []).filter(Boolean).slice(0, 10)) jp.push(await toJpeg(b, 1024, .92));
  const blob = await rwRun(prompt, jp, w, h, signal, RW_F3);
  return blob;
}
// 9.90: Runware supraîncărcat / pauză de rețea → încă 2 încercări (după 2 s și 5 s), cu altă cerere; restul erorilor, imediat
const RW_TO = {ms:150000};
const RW_TRANSIENT = /temporarily unavailable|high demand|overload|try again|timed? ?out|timeout|HTTP 5\d\d|HTTP 429|rate.?limit|nu răspunde|gateway|serviceOverloaded|inferenceRateLimitExceeded/i;
/* 9.91: Runware recomandă 2–4 cereri simultane și așteptarea cerută de ei (retryAfter), cu puțin decalaj aleator.
   Aplicația trimitea multe deodată (schițele + fișele + poza întreagă din fundal), iar coada modelului le respingea.
   Acum: cel mult 2 cereri Runware în același timp; ce rulează în fundal (fișe, poza întreagă automată, cadre pentru apel)
   așteaptă cât timp faci o poză tu; la „aglomerat” se așteaptă cât cere Runware (+ decalaj), de cel mult 4 ori. */
const RW_MAX = 2; let rwActive = 0, rwFg = 0, rwBg = 0; const rwWait = new Set();
// 14.0 (6): ce s-a întâmplat de fapt
function rwWhy(e){
  const m = String((e && e.message) || e || '') + ' ' + ((e && e.code) || '');
  if(/HTTP 429|rate.?limit|inferenceRateLimitExceeded/i.test(m)) return {t:'Runware: prea multe cereri deodată', busy:true};
  if(/high demand|overload|serviceOverloaded|temporarily unavailable|HTTP 5\d\d|gateway/i.test(m)) return {t:'Runware e aglomerat', busy:true};
  if(/timp depășit|timed? ?out|timeout/i.test(m)) return {t:'Runware n-a răspuns la timp', busy:false};
  if(/rețea|nu răspunde|Failed to fetch|NetworkError/i.test(m)) return {t:'Rețeaua a căzut', busy:false};
  return {t:'Eroare Runware: ' + m.replace(/^Runware:\s*/, '').trim().slice(0, 70), busy:false};
}
/* 12.9 (3), refăcut în 13.1: cererile Runware se comportă ca în 12.8 (cele fără „signal” așteaptă doar cât rulează o poză de-a ta).
   Pauza (20 s după ultima ta poză, tot apelul, 15 min după un „aglomerat”) se aplică doar lucrului pornit AUTOMAT, la intrare:
   trusa/fișele din fundal (`kitEnsure`) și cadrul de apel dinainte (`callFramePre`). Ce se face pentru apelul în curs are `RW_CALL_SIG`. */
const RW_CALL_SIG = new AbortController().signal, RW_BUSY_PAUSE = 15 * 60e3; let rwFgEnd = 0;
// cât mai trebuie să aștepte lucrul automat (ms; 0 = poate porni)
function rwPauseLeft(){
  if(window.__rwHoldOff) return 0;
  let ms = rwFg > 0 ? 20e3 : Math.max(0, 20e3 - (Date.now() - rwFgEnd));
  try{ if(call) ms = Math.max(ms, 60e3); }catch(e){jErr(e,'rwPauseLeft');}
  if(S.rwBusyAt) ms = Math.max(ms, RW_BUSY_PAUSE - (Date.now() - S.rwBusyAt));
  return Math.max(0, ms);
}
const rwBgHold = () => rwFg > 0;   // ca în 12.8
const rwWake = () => { for(const wake of [...rwWait]) wake(); };
const rwSlot = async (fg,signal) => {
  const checkAbort = () => { if(signal?.aborted) throw new DOMException('Oprit','AbortError'); };
  checkAbort();
  while(rwActive >= (fg ? RW_MAX + (rwBg > 0 ? 1 : 0) : RW_MAX) || (!fg && rwBgHold())){
    await new Promise(resolve=>{
      const wake = () => {
        rwWait.delete(wake);
        signal?.removeEventListener('abort',wake);
        resolve();
      };
      rwWait.add(wake);
      signal?.addEventListener('abort',wake,{once:true});
    });
    checkAbort();
  }
  rwActive++; if(!fg) rwBg++;
};
const rwFree = fg => { rwActive = Math.max(0,rwActive - 1); if(!fg) rwBg = Math.max(0,rwBg - 1); rwWake(); };
async function rwRun(...a){
  const signal = a[4], fg = !!signal;   // cu signal = ceva ce aștepți tu; fără = lucru din fundal
  if(fg) rwFg++;
  try{
    for(let t = 0; ; t++){
      await rwSlot(fg,signal); let held = true;
      try{
        if(signal?.aborted) throw new DOMException('Oprit','AbortError');
        return await rwRun1(...a);
      }
      catch(e){
        if(a[7] != null || a[8] || e.deliveryPending || e.deliveryFailed || e.name === 'AbortError' || t >= 3 || !RW_TRANSIENT.test(String(e.message || '') + ' ' + (e.code || ''))) throw e;
        const ms = Math.min(15000, (e.retryAfter ? e.retryAfter * 1000 : [2000, 4000, 7000][t] || 7000) + Math.random() * 900);
        const why = rwWhy(e);   // 14.0 (6): motivul real (înainte: „aglomerat” la orice)
        S.rwLastErr = {at:Date.now(), why:why.t, msg:String(e.message || e).slice(0, 160)}; saveSettings();
        if(why.busy){ rwStats.busy++; S.rwBusyAt = Date.now(); }   // pauza de 15 min a lucrului automat: doar la aglomerare adevărată
        if(live && live.stage && busy && busy.signal === signal) pstage(signal, `⏳ ${why.t}, reîncerc în ${Math.round(ms / 1000)} s (${t + 2}/4)`, live.stage.p || 90);
        held = false; rwFree(fg); await naps(ms, signal);
      } finally { if(held) rwFree(fg); }
    }
  } finally { if(fg){ rwFg = Math.max(0, rwFg - 1); rwFgEnd = Date.now(); rwWake(); } }
}
const rwImageMeta = new WeakMap();
function inheritPhotoMeta(source, target){
  if(!target) return source;
  const meta = rwImageMeta.get(source);
  if(meta && !rwImageMeta.has(target)) rwImageMeta.set(target,meta);
  return target;
}
const rwStats = {busy:0}; let rwLastMdl = '', rwCallN = 0; const rwCalls = [];
const RW_IMAGE_RESULT = x => x && (x.imageBase64Data || x.imageDataURI || x.imageURL);
function rwResultRows(rows,task){
  return (Array.isArray(rows) ? rows : []).filter(x => x && (!x.taskUUID || x.taskUUID === task.taskUUID));
}
function rwPending(task, message){
  return Object.assign(new Error(message), {taskUUID:task.taskUUID,deliveryPending:true});
}
async function rwReadImages(rows,signal){
  const blobs = [];
  for(const x of rows){
    if(x.imageBase64Data || x.imageDataURI){ blobs.push(b64ToBlob(x.imageBase64Data || String(x.imageDataURI).split(',')[1], 'image/jpeg')); continue; }
    const r = await fetch(x.imageURL,{signal});
    if(!r.ok) throw Error('Runware: imaginea nu a putut fi descărcată (HTTP ' + r.status + ').');
    blobs.push(await r.blob());
  }
  return blobs;
}
/* 13.4: rezultatul unei cereri „async”: întreabă Runware (getResponse) până e gata. Timpul în care telefonul a ținut aplicația
   pe pauză nu se numără (cel mult 5 s pe pas); o întrerupere a rețelei doar amână întrebarea, nu retrimite (și nu replătește) poza. */
const RW_POLL_MAX = 240e3;
async function rwPoll(task, signal, initial = [], once = false){
  const want = task.numberResults || 1, hdr = {'content-type':'application/json', authorization:'Bearer ' + String(S.rwKey).trim()};
  const url = RW_URL;
  const images = new Map();
  const collect = rows => { for(const x of rows.filter(RW_IMAGE_RESULT)) images.set(x.imageUUID || x.imageURL || x.imageDataURI || x.imageBase64Data,x); };
  collect(initial);
  let wait = Math.max(800, Math.min(4000, ((S.rwLast && S.rwLast.ms) || 3000) * .55)), active = 0, last = performance.now(), net = 0;
  const stop = () => { if(signal && signal.aborted) throw new DOMException('Oprit', 'AbortError'); };
  for(;;){
    if(!once) await naps(wait, signal);
    stop(); wait = document.hidden ? 1500 : 700;
    const now = performance.now(); active += Math.min(now - last, 5000); last = now;
    if(active > RW_POLL_MAX) break;
    let d = null;
    try{
      const tac = new AbortController(), tt = setTimeout(() => tac.abort(), 20000), on = () => tac.abort();
      if(signal) signal.addEventListener('abort', on, {once:true});
      try{ const r = await fetch(url, {method:'POST', signal:tac.signal, headers:hdr, body:JSON.stringify([{taskType:'getResponse', taskUUID:task.taskUUID}])});
        if(!r.ok && r.status !== 400) throw Error('HTTP ' + r.status);
        d = await r.json(); }
      finally{ clearTimeout(tt); if(signal) signal.removeEventListener('abort', on); }
    }catch(e){ stop(); if(e.deliveryPending) throw e; if(once || ++net > 60) break; wait = 2000; continue; }
    net = 0;
    const rows = rwResultRows(d?.data,task);
    collect(rows);
    const errors = rwResultRows(d?.errors || (d?.error ? [d.error] : []),task).concat(rows.filter(x => x.status === 'error'));
    if(images.size >= want) return [...images.values()];
    if(errors.length && !rows.some(x => x.status === 'processing')){
      if(images.size) return [...images.values()];
      const e = errors[0];
      const m = typeof e === 'string' ? e : e.message || e.code || 'eroare fără imagine';
      if(e.status === 'error' && e.taskUUID === task.taskUUID && !/not.?found|unknown|invalid|no.?task/i.test(String(e.code || '') + ' ' + m)) throw Object.assign(Error('Runware: ' + String(m).slice(0,200)),{taskUUID:task.taskUUID,deliveryFailed:true});
      throw rwPending(task,'Runware: ' + String(m).slice(0,200));
    }
    if(once) break;
  }
  if(images.size) return [...images.values()];
  throw rwPending(task,'Imaginea este încă indisponibilă. Verifică din nou rezultatul aceleiași cereri.');
}
const rwReferenceDetails = new WeakMap();
async function measureRunwareReference(b){
  let sha256 = null;
  try{
    const digest = await crypto.subtle.digest('SHA-256', await b.arrayBuffer());
    sha256 = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  }catch(e){jErr(e,'measureRunwareReference');}
  let thumbnail = null;
  try{
    const t = await toJpeg(b, 160, .65);
    if(t) thumbnail = 'data:image/jpeg;base64,' + await b64C(t);
  }catch(e){jErr(e,'measureRunwareReference');}
  let width = null, height = null;
  try{
    const im = await createImageBitmap(b);
    width = im.width; height = im.height; im.close();
  }catch(e){jErr(e,'measureRunwareReference');}
  return {bytes:b.size, width, height, sha256, thumbnail};
}
async function rwReferenceManifest(refs){
  return Promise.all(refs.map(async (b, i) => {
    // Cache by encoded Blob, with the request-specific position added separately.
    let details = rwReferenceDetails.get(b);
    if(!details){
      details = measureRunwareReference(b);
      rwReferenceDetails.set(b, details);
      const retry = () => rwReferenceDetails.delete(b);
      details.then(d => { if(!d.sha256 || !d.thumbnail || !d.width || !d.height) retry(); }, retry);
    }
    return {index:i + 1, ...await details};
  }));
}
/* 17.46: Runware primește repere cu laturile între 128 și 2048. Un cap mic decupat (când mărirea din telefon n-a răspuns) sau un corp
   îngust ieșeau sub 128 și toată cererea era refuzată: poza, retușul sau clipul se pierdeau. Reperul mic se mărește; cel foarte îngust
   primește margini în culoarea fondului lui. Unul bun pleacă neatins. */
const RW_REF_MIN = 128, RW_REF_MAX = 2048, rwFitMemo = new WeakMap();
async function rwRefFit0(b){
  const u = URL.createObjectURL(b);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, lo = Math.min(W, H), hi = Math.max(W, H);
    if(lo >= RW_REF_MIN && hi <= RW_REF_MAX) return b;
    let k = hi > RW_REF_MAX ? RW_REF_MAX / hi : Math.max(1, Math.min(256 / lo, 1024 / hi));
    const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), cv = document.createElement('canvas'), pad = v => v < RW_REF_MIN ? 256 : v;
    cv.width = pad(w); cv.height = pad(h); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, 1, 1, 0, 0, 1, 1); const [r, v, a] = g.getImageData(0, 0, 1, 1).data; g.fillStyle = `rgb(${r},${v},${a})`; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(im, Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), w, h);
    return await new Promise((res, rej) => cv.toBlob(x => x ? res(x) : rej(new Error('reperul nu s-a putut pregăti')), 'image/jpeg', .94));
  } finally { URL.revokeObjectURL(u); }
}
function rwRefFit(b){ let p = rwFitMemo.get(b); if(!p){ p = rwRefFit0(b).catch(e => { jErr(e,'rwRefFit'); rwFitMemo.delete(b); return b; }); rwFitMemo.set(b, p); } return p; }
async function rwRun1(prompt, refs, w, h, signal, mdl = rwKlein(), n = 1, fixedSeed, referenceJob, claimReference = false){
  refs = await Promise.all(refs.map(rwRefFit));
  const f3 = mdl === RW_F3;
  const task = f3 ? {taskType:'imageInference', taskUUID:crypto.randomUUID(), model:RW_F3, positivePrompt:String(prompt).slice(0, 30000),
      width:w, height:h, numberResults:1, outputType:'base64Data', outputFormat:'JPG', includeCost:true, settings:{grounding:false}}
    : {taskType:'imageInference', taskUUID:crypto.randomUUID(), model:mdl, positivePrompt:String(prompt).slice(0, 10000),
    width:w, height:h, numberResults:Math.max(1, Math.min(4, n || 1)), outputType:'base64Data', outputFormat:'JPG', outputQuality:94, includeCost:true, acceleration:'none',
    seed:fixedSeed ?? Math.floor(Math.random() * 4294967295)};   // 9.86: JPG (de ~5 ori mai puțin de descărcat); n rezultate într-o singură cerere
  if(!window.__rwSync) task.deliveryMethod = 'async';   // 13.4: Runware o face mai departe și când telefonul pune aplicația pe pauză
  if(refs.length) task.inputs = {referenceImages: await Promise.all(refs.slice(0, f3 ? 10 : 4).map(async b => 'data:image/jpeg;base64,' + await b64C(b)))};
  const referenceManifest = await rwReferenceManifest(refs.slice(0,f3 ? 10 : 4));
  if(referenceJob){
    if(DB.restoreTask) throw Error('Așteaptă terminarea restaurării înainte de a porni generarea.');
    const record = {taskUUID:task.taskUUID,numberResults:task.numberResults,at:Date.now()};
    if(claimReference) await DB._req('readwrite', store => store.add(record,referenceJob));
    else await DB.set(referenceJob,record);
  }
  const pjob = photoJobFor(task, signal, referenceJob); await photoJobSent(pjob, task);   // 17.30
  const t0 = performance.now();
  const tac = new AbortController(), tT = setTimeout(() => tac.abort(), RW_TO.ms), onAb = () => tac.abort();   // 10.8: limită de timp
  if(signal){ if(signal.aborted) tac.abort(); else signal.addEventListener('abort', onAb, {once:true}); }
  const late = () => tac.signal.aborted && !(signal && signal.aborted);
  let r, d = null;
  try{
    try{ r = await fetch(RW_URL, {method:'POST', signal:tac.signal, headers:{'content-type':'application/json', authorization:'Bearer ' + S.rwKey.trim()}, body:safeJSON([task])}); }
    catch(e){ if(e.name === 'AbortError' && !late()) throw e; throw rwPending(task,'Conexiunea Runware s-a întrerupt. Cererea poate fi încă în lucru.'); }
    try{ d = await r.json(); }catch(e){jErr(e,'rwRun1');}
    if(late()) throw rwPending(task,'Runware a depășit timpul de răspuns. Cererea poate fi încă în lucru.');
  } finally { clearTimeout(tT); if(signal) signal.removeEventListener('abort', onAb); }
  const errs = d && (d.errors || (d.error ? [d.error] : null));
  const rows = rwResultRows(d?.data,task);
  const initial = rows.filter(RW_IMAGE_RESULT);
  const processing = rows.some(x => x.status === 'processing');
  if(!initial.length && !processing && (!r.ok || errs?.length || !Array.isArray(d?.data))){
    if(r.status >= 500 || r.ok && !errs?.length) throw rwPending(task,'Runware a răspuns incomplet. Cererea poate fi încă în lucru.');
    if(referenceJob) await DB.set(referenceJob,{done:true,reason:'Runware a refuzat cererea'});
    const e0 = errs && errs[0], m = typeof e0 === 'string' ? e0 : (e0 && (e0.message || e0.code)) || ('HTTP ' + r.status);
    const er = new Error('Runware: ' + String(m).slice(0, 200) + (/credit|balance|insufficient/i.test(m) ? ' (reîncarcă creditul în contul Runware).' : '.'));
    // 9.91: cât cere Runware să așteptăm (retryAfter în corp sau Retry-After în antet), la coada modelului plină
    const ra = +((e0 && typeof e0 === 'object' && e0.retryAfter) || r.headers.get('retry-after') || 0); if(ra > 0) er.retryAfter = Math.min(30, ra);
    if(fixedSeed == null && mdl === RW_KV && [400, 404, 422].includes(r.status) && /\bmodel\b|\bAIR\b|air ?id|unsupported model|not (found|available)/i.test(String(m))){ S.kvBad = Date.now(); S.kvBadWhy = String(m).slice(0, 90); saveSettings(); return await rwRun1(prompt, refs, w, h, signal, RW_KL, n, undefined, referenceJob); }
    er.code = e0 && typeof e0 === 'object' ? e0.code || '' : ''; er.status = r.status; creditHit('r', er); throw er;
  }
  let its = initial;
  if((processing || task.deliveryMethod === 'async') && its.length < task.numberResults){
    try{ its = await rwPoll(task,signal,initial); }
    catch(e){ if(referenceJob && e.deliveryFailed) await DB.set(referenceJob,{done:true,reason:e.message}); throw e; }
  }
  if(!its.length) throw rwPending(task,'Runware nu a întors imaginea în răspunsul inițial.');
  let blobs;
  try{ blobs = await rwReadImages(its,signal); }
  catch(e){ if(e.name === 'AbortError') throw e; throw rwPending(task,String(e.message || e)); }
  if(referenceJob) await DB.set(referenceJob,{taskUUID:task.taskUUID,numberResults:task.numberResults,images:blobs});
  await photoJobGot(pjob, blobs[0]);
  const cost = its.reduce((a, x) => a + (+x.cost || 0), 0) / its.length;   // pe imagine
  if(cost >= 0 && cost < 1){
    const day = rwDay(); day.usd = Math.round((day.usd + cost * its.length) * 1e6) / 1e6; day.n += its.length;
    if(!f3) S.rwAvg = S.rwAvg > 0 ? S.rwAvg * .8 + cost * .2 : cost;   // media ultimelor poze klein (pentru estimări și Consum)
    else S.f3Avg = S.f3Avg > 0 ? S.f3Avg * .8 + cost * .2 : cost;
    S.rwLast = {usd:cost, ms:Math.round(performance.now() - t0), w, h, refs:refs.length}; saveSettings();
  }
  creditBack('r'); rwLastMdl = mdl;   // 13.3: fiecare cerere, cu timpul ei
  rwCalls.push({i:++rwCallN, ms:Math.round(performance.now() - t0), mdl, w, h, n:its.length, refs:refs.length, taskUUID:task.taskUUID, lane:signal?'foreground':'background'}); if(rwCalls.length > 60) rwCalls.shift();
  for(const b of blobs) rwImageMeta.set(b,{taskUUID:task.taskUUID,model:mdl,refs:task.inputs?.referenceImages?.length || 0,w,h,referenceManifest,prompt:task.positivePrompt,params:{seed:task.seed,numberResults:task.numberResults,outputFormat:task.outputFormat,outputQuality:task.outputQuality,settings:task.settings,acceleration:task.acceleration}});
  return n > 1 ? blobs : blobs[0];
}
/* 13.3: ce rămâne din total după pașii numiți (salvare, pregătirea reperelor, raportul pozei) */
const TM_KEYS = ['scena', 'cadru', 'schite', 'variante', 'alegere', 'final', 'retus', 'verificare', 'reparare', 'garantie', 'masurare', 'finisare'];
function tmRest(t){ if(!t || !t.total) return ''; const gen = ['schite', 'variante', 'final', 'retus', 'reparare'].some(k => t[k] > 50), r = t.total - TM_KEYS.reduce((a, k) => a + (t[k] > 50 ? t[k] : 0), 0) - (t.anatomie > 50 ? t.anatomie : 0) - (!gen && t.runware > 50 ? t.runware : 0); return r > 1000 ? ` · altele ${(r / 1000).toFixed(1).replace('.', ',')} s` : ''; }
// 13.3: modelul real al ultimei poze și starea KV
const kvOff = () => !!(S.kvBad && Date.now() - S.kvBad < 7 * 864e5);
const kvWhy = () => kvOff() ? `Runware a refuzat KV pe ${new Date(S.kvBad).toLocaleDateString('ro-RO')}${S.kvBadWhy ? ` („${S.kvBadWhy}”)` : ''}; revine singur pe ${new Date(S.kvBad + 7 * 864e5).toLocaleDateString('ro-RO')}` : '';
const kleinLbl = () => rwLastMdl === RW_KV ? 'Klein 9B KV' : S.photoModel === 'kleinkv' ? `Klein 9B clasic (în loc de KV: ${kvWhy() || 'KV indisponibil'})` : 'Klein 9B';
function kvDraw(){
  const e = $('#stKvSt'); if(!e) return;
  if(S.photoModel !== 'kleinkv'){ e.hidden = true; return; }
  e.hidden = false;
  e.innerHTML = kvOff() ? `⚠️ Merge pe Klein 9B clasic: ${esc(kvWhy())}. <button type="button" class="btn sm" id="stKvRe">Încearcă KV din nou</button>` : `✅ KV activ${rwLastMdl === RW_KV && S.rwLast ? ` · ultima cerere: ${(S.rwLast.ms / 1000).toFixed(1).replace('.', ',')} s` : ''}`;
  const b = $('#stKvRe'); if(b) b.onclick = () => { delete S.kvBad; delete S.kvBadWhy; saveSettings(); kvDraw(); toast('Următoarea poză încearcă din nou KV.', 2200); };
}
function drawRw(){
  kvDraw();   // 13.3
  const day = rwDay(), cap = RW_CAP[S.rwCap] ?? .5, pc = Number.isFinite(cap) ? Math.min(100, day.usd / cap * 100) : 0, el = $('#stRwDay'); if(!el) return;
  el.innerHTML = `Azi: <b>${usd(day.usd)}</b> · ${day.n} ${day.n === 1 ? 'imagine' : 'imagini'}${Number.isFinite(cap) ? ' · plafon $' + cap.toFixed(2).replace('.', ',') + `<div class="bar"><i style="width:${pc}%"></i></div>` : ' · fără plafon'}`
    + (S.rwPhoto && S.rwPhoto.n ? `<div style="margin-top:6px;font-size:12px;color:var(--tx3)">O poză din chat te costă în medie ${usd4(S.rwPhoto.avg)} (~${S.rwPhoto.gens.toFixed(1).replace('.', ',')} generări, din ${S.rwPhoto.n} poze).</div>` : '')
    + (S.rwLast ? `<div style="margin-top:6px;font-size:12px;color:var(--tx3)">Ultima: ${usd4(S.rwLast.usd)} · ${(S.rwLast.ms / 1000).toFixed(1).replace('.', ',')} s · ${S.rwLast.w}×${S.rwLast.h} · ${S.rwLast.refs} repere</div>` : '');
}
async function rwTest(){
  for(const [id, k] of Object.entries(FIELDS)) S[k] = $('#' + id).value.trim(); saveSettings();
  const r = $('#stRwRes'); r.className = 'status'; r.innerHTML = '<span class="spin"></span> Generez o poză de test pe Runware…';
  try{
    if(!rwReady()) throw new Error('Pune cheia Runware în Setări → Claude și chei.');
    const b = await rwRun('a cup of coffee on a wooden table by a window, morning light, real smartphone photo', [], 512, 512, null);
    r.className = 'status ok';
    r.innerHTML = `✓ Runware merge${S.rwLast ? ` · ${usd4(S.rwLast.usd)} · ${(S.rwLast.ms / 1000).toFixed(1).replace('.', ',')} s` : ''}.<br><img src="${URL.createObjectURL(b)}" style="width:140px;border-radius:12px;margin-top:8px" alt="">`;
    drawRw();
  }catch(e){ r.className = 'status err'; r.textContent = '✗ ' + e.message; }
}

