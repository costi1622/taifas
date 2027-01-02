// Taifas — cererea exactă către Runware pentru pozele îmbrăcate (parte din aplicație; se încarcă după app-fidelitate.js)
/* ═════════ 17.27 Cererea către Runware, scurtă și fără contradicții ═════════
   Capturile din 17.26 au arătat ce primea de fapt motorul la o poză simplă din chat: ~1.000 de cuvinte, vârsta scrisă în profil
   lipsea cu totul, un selfie cerea și „fără telefon”, și „exact un telefon în oglindă”, hainele din reper băteau scena, mâinile și
   brațele erau pomenite de peste zece ori, iar la prima încercare apăreau „corecții din încercarea anterioară”.
   Un model de imagine ia fiecare substantiv ca pe ceva de desenat; negațiile nu îl opresc, îl îndeamnă. De aceea aici:
     1. cine e: vârsta exactă, apoi trăsăturile măsurate din poza de profil;
     2. corpul: din poza de profil, când se vede în ea;
     3. scena, o singură dată, curățată de obiectele pe care nu le-a cerut nimeni;
     4. camera și mâinile, o singură frază, la afirmativ;
     5. stilul, pe scurt.
   Pozele de alt fel (stiluri desenate, detalii, cadrele neîmbrăcate) rămân pe drumul lor de dinainte. */

/* ── obiectele neinvitate ── */
const DRINK_NP = '(?:(?:coffee|tea|wine|beer|water|champagne|whisk(?:e)?y|juice|cocktail)[- ])?(?:cups?|mugs?|teacups?|tumblers?|wine ?glass(?:es)?|glass(?:es)?(?= of\\b)|coffees?|teas?|espresso|cappuccino|latte|wine|beers?|drinks?)(?:\\s+of\\s+(?:\\w+\\s+){0,2}?(?:coffee|tea|wine|water|beer|juice|milk|chocolate|champagne|whisk(?:e)?y|cappuccino|latte|espresso|drink|lemonade))?';
const DRINK_ANY = /\b(?:cups?|mugs?|teacups?|coffees?|espresso|cappuccino|latte|teas?|(?:wine ?)?glass(?:es)? of|wine ?glass(?:es)?|wine|beers?|drinks?|drinking|sipp?(?:s|ing)?)\b/i;
// cuvinte care aduc o cană în cadru fără să fie vorba de băutură
function photoCleanWords(text){
  return String(text || '')
    .replace(/\bcoffee[- ]tables?\b/gi, 'low table').replace(/\btea[- ]towels?\b/gi, 'kitchen towel').replace(/\btea[- ]lights?\b/gi, 'small candles')
    .replace(/\bcoffee[- ](?:shop|house)s?\b/gi, 'café').replace(/\b(?:coffee|tea)[- ](?:maker|machine|pot|kettle)s?\b/gi, 'kitchen appliance').replace(/\bteapots?\b/gi, 'kitchen pot')
    .replace(/\b(?:coffee|tea)[- ](?:colou?red|brown)\b/gi, 'brown').replace(/\bwine[- ](?:red|colou?red)\b/gi, 'burgundy').replace(/\btea[- ]length\b/gi, 'midi')
    .replace(/\b(?:drinking )?glass(?:es)? cabinets?\b/gi, 'cabinet');
}
function stripDrinks(text){
  const t = photoCleanWords(text); if(!DRINK_ANY.test(t)) return t;
  const det = '(?:(?:a|an|the|her|his|their|some|two|three|several|one|another)\\s+)?', adj = '(?:(?!of\\b|on\\b|in\\b|at\\b|with\\b|and\\b|by\\b|to\\b)[\\w-]+\\s+){0,3}?', np = det + adj + DRINK_NP;
  const inHand = '(?:\\s+(?:in|with|between)\\s+(?:(?:her|his|one|both|the|other|free|left|right)\\s+){1,3}hands?)?';
  const where = '(?:\\s+(?:(?:is|are|stands?|sits?|rests?|drying|standing|sitting|resting|steaming|placed|left|waiting)\\s+)?(?:on|beside|next to|near|in front of|by)\\s+(?:(?:her|his|the|a|it|them)\\b\\s*)?(?:[a-z-]+\\s+)?(?:table|counter|rack|desk|side|shelf|windowsill|nightstand|armrest|stove|floor|bench|sink|tray|her|him|it)\\b)?';
  const R = [
    new RegExp('(?:,?\\s*\\b(?:and|while|with)\\s+)?\\b(?:her|his|one|both|the other)\\s+(?:\\w+\\s+)?hands?\\s+(?:is |are )?(?:wrapped around|around|holding|holds?|cradling|resting on|reaching for|on)\\s+' + np, 'gi'),
    new RegExp('(?:,?\\s*\\b(?:and|while|with)\\s+)?\\b(?:holding|holds?|cradling|cradles|sipping|sips|sip|drinking|drinks|drink|enjoying|enjoys|having|clutching|raising|carrying|lifting|nursing|stirring|warming (?:her|his) hands (?:on|around))\\s+(?:from\\s+)?' + np + inHand, 'gi'),
    new RegExp('(?:,?\\s*\\b(?:and|with|beside|next to|near|behind|over)\\s+)?' + '\\b' + np + where, 'gi')];
  const parts = t.split(/(?<=[,;.])\s+/).map(p => {
    if(!DRINK_ANY.test(p)) return p;
    const end = (p.match(/[,;.]$/) || [''])[0]; let q = p.replace(/[,;.]$/, '');
    for(const re of R) q = q.replace(re, '');
    q = q.replace(/\s{2,}/g, ' ').replace(/\s+(?:and|with|while|of|on|in)\s*$/i, '').trim();
    return DRINK_ANY.test(q) || q.replace(/[^a-z]/gi, '').length < 4 ? '' : q + end;
  }).filter(Boolean);
  return parts.join(' ').replace(/\s+([,.;])/g, '$1').replace(/^[\s,;.]+/, '').replace(/[,;]\s*$/, '').trim();
}
/* Băutura rămâne doar dacă e pomenită ACUM (ultimele 4 mesaje) și nu e refuzată. Până la 17.26 se uita la 10 mesaje, cu un tipar atât
   de larg încât „vineri”, „vine”, „beretă” sau chiar „fără cană!” însemnau că s-a vorbit de băut, iar cana inventată rămânea. */
const DRINK_SAID = /(?<!\p{L})(?:cafea(?:ua)?|cafele(?:le)?|cafelu\p{L}*|espresso|cappuccino|latte|ceai(?:ul|uri|urile|ului)?|can[ăa]|c[ăa]ni(?:le)?|cea[șşs]c\p{L}+|ce[șşs]ti(?:le)?|pahar\p{L}*|(?:un|ni[șşs]te|de) vin|vinul(?:ui)?|vin (?:ro[șşs]u|alb|rose|fiert)|bere|berea|beri(?:le)?|limonad\p{L}+|suc(?:ul)?|ciocolat\p{L}+ cald\p{L}+|beau|bei|bea|bem|be[țţt]i|sorb\p{L}*|coffee|tea|cups?|mugs?|wine|beer|drink\p{L}*)(?!\p{L})/iu;
const DRINK_REFUSED = new RegExp('(?<!\\p{L})(?:f[ăa]r[ăa]|nicio|niciun|nu (?:mai )?(?:vreau|beau|bea|pune|ține|tine|am|e|apar[ăa])|scoate|las[ăa] jos|f[ăa]r[ăa] nicio|am b[ăa]ut|am terminat|no|without)(?!\\p{L})[^.!?\\n]{0,30}' + DRINK_SAID.source, 'iu');
const drinkSaid = t => { const s = String(t || '').normalize('NFC'); return DRINK_REFUSED.test(s) ? false : DRINK_SAID.test(s) ? true : null; };
function drinkWanted(ch, exclude){
  for(const m of (ch && ch.msgs || []).filter(m => m !== exclude && m.text && !m.err).slice(-4).reverse()){ const v = drinkSaid(m.text); if(v !== null) return v; }
  return false;
}
// scena așa cum pleacă spre motor: fără prefixele interne, fără cuvintele-capcană
function requestScene(shot, opt = {}, name = '', noun = 'she'){
  let t = cleanPhotoScene(String(shot || '').replace(/^PRIORITY OUTFIT: fully clothed\..*?Scene: /s, ''), opt);
  t = photoCleanWords(t).replace(/\bThe free hand is empty and relaxed\.?/gi, '').replace(/\bAs requested: /g, '');
  if(name.trim().length > 1) t = t.replace(new RegExp('(?<!\\p{L})' + name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\p{L})', 'gu'), 'the ' + noun);
  return t.replace(/\s+/g, ' ').replace(/\.{2,}/g, '.').replace(/\s+([,.;])/g, '$1').replace(/[.,;\s]+$/, '').trim();
}

/* ── vârsta ── */
// vârsta citită din poza de profil: întâi de evaluator (aceeași scară cu verificarea de după), apoi din pașaport
function profileSeenAge(c, id){
  if(physRefOk(c) && c.physRef.age >= 18) return c.physRef.age;
  id = id || (c && c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null);
  const t = String(id && (id.subj + ' ; ' + id.phys) || '').toLowerCase();
  let m = t.match(/\b(early|mid|late)?[- ]?(\d)0s\b/); if(m) return +m[2] * 10 + ({early:2, mid:5, late:8}[m[1]] ?? 5);
  m = t.match(/\b(?:aged?|about|around|approximately)\s+(\d{2})\b|\b(\d{2})[- ]years?[- ]old\b/); return m ? +(m[1] || m[2]) : null;
}
/* Vârsta scrisă de tine câștigă. O vârstă dedusă din descriere cedează doar când poza de profil arată clar altceva (peste 12 ani):
   altfel textul și imaginea trag în direcții opuse, iar rezultatul iese când prea tânăr, când prea bătrân. */
function requestAge(c, id){
  const said = canonicalPhotoAge(c), seen = profileSeenAge(c, id), manual = !!(c && (c.photoAgeManual || (c.physAuto === false && c.physUser)));
  if(said != null) return !manual && seen >= 25 && Math.abs(said - seen) > 12 ? seen : said;
  return seen >= 18 ? seen : null;
}
function personWords(c, id){
  let g = typeof genderOf === 'function' ? genderOf(c) : '';
  if(!g){ const m = String(id && id.subj || '').match(/\b(woman|man)\b/i); g = m ? (m[1].toLowerCase() === 'man' ? 'm' : 'f') : ''; }
  return g === 'f' ? {noun:'woman', her:'her', she:'she', is:'is', s:'s'} : g === 'm' ? {noun:'man', her:'his', she:'he', is:'is', s:'s'} : {noun:'person', her:"this person's", she:'this person', is:'is', s:'s'};   // fără „they”: pluralul poate aduce încă un om în cadru
}

/* ── persoana, în cuvinte puține ── */
const SKIN_SPOTS = /freckl|spot|blemish|acne|pimple|pockmark|redness|rosacea|scar|moles\b|uneven|texture|pores|lines|wrinkl/i;
// silueta în prima frază: motorul dă greutate mai ales primelor cuvinte
const LEAD = {build:['', 'very slim', 'slim', '', 'full-figured', 'heavy, plus-size'], hips:['', 'narrow hips', '', '', 'wide hips', 'very wide hips'], bust:['', 'a small bust', '', 'a large bust', 'a very large, heavy bust', 'an extremely large, heavy bust']};
function bodyLevels(c, id, scene){
  const K = bodyKnown(c, id), skip = physChangeAsked(scene), man = personWords(c, id).noun === 'man';   // 17.59
  return {build:skip.has('build') ? 0 : K.build, hips:skip.has('hips') ? 0 : K.hips, bust:skip.has('bust') || man ? 0 : K.bust};
}
function leadWords(c, id, scene, fr){
  if(!c || looksYoung(c) || fr && fr.faceOnly) return {adj:'', with:''};
  const L = bodyLevels(c, id, scene), w = [LEAD.bust[L.bust], fr && fr.k === 'close' ? '' : LEAD.hips[L.hips]].filter(Boolean).join(' and ');
  return {adj:LEAD.build[L.build], with:w ? ' with ' + w : ''};
}
const upFirst = t => t ? t[0].toUpperCase() + t.slice(1) : '';
function faceWords(c, id, scene){
  const P = physRefOk(c) ? c.physRef : null, skip = physChangeAsked(scene), out = [];
  if(P){
    const v = P.v, w = k => !skip.has(k) && v[k] ? PHYS[k].w[v[k]] : '';
    if(P.faceShape) out.push(P.faceShape.replace(/\s*face( shape)?$/i, '') + ' face shape');
    if(v.face && v.face !== 3) out.push(w('face'));
    if(P.eyes) out.push(P.eyes.replace(/\s*eyes$/i, '') + ' eyes');
    if(P.brows) out.push(P.brows.replace(/\s*(?:eye)?brows$/i, '') + ' eyebrows');
    out.push(w('nose'), w('lips'), w('skin'));
    const marks = String(P.marks || '').split(/[,;]/).map(x => x.trim()).filter(x => x && !SKIN_SPOTS.test(x)).join(', '); if(marks) out.push(marks);   // 17.27.1: petele, acneea și pistruii le dă imaginea; numite în text, ies îngroșate
  }
  return out.filter(Boolean).join(', ');
}
function bodyWords(c, id, scene, fr){
  if(!c || looksYoung(c) || fr && fr.faceOnly) return '';
  const P = bodyKnown(c, id, true), skip = physChangeAsked(scene), out = [];
  if(!skip.has('build') && P.build) out.push(PHYS.build.w[P.build]);
  if(!skip.has('hips') && P.hips && !(fr && fr.k === 'close')) out.push(PHYS.hips.w[P.hips]);
  const b = skip.has('bust') || personWords(c, id).noun === 'man' ? 0 : P.bust;
  if(b) out.push(BUST_WORDS[b] + (bustRefOk(c) && P.src.bust === 'măsurat' && c.bustRef.note ? ' (' + c.bustRef.note + ')' : ''));
  if(!P.build && !skip.has('build') && bodyAdult(c) && !Object.keys(bodyOwnOf(c)).length){ const t = writtenBody(c, id); if(t) out.push(idCut(t, 200)); }
  return out.join('; ');
}
// ce ai scris tu la „Cum arată” și trăsăturile obligatorii: au prioritate peste orice
function ownerWords(c){
  const {permanent, must} = chatIdentitySpec(c), out = [permanent, ...must.map(x => x.en)];
  if(c.physEn && c.physUser && c.physAuto !== true) out.push(canonicalAgeText(c, looksYoung(c) ? stripBodyEn(c.physEn) : String(c.physEn)));
  return idCut([...new Set(out.filter(Boolean).map(x => String(x).trim().replace(/[.;\s]+$/, '')))].join('; '), 300);
}
function eyewearWords(c, id, scene){
  const e = eyewearOf(c, id, scene);
  return e === 'nu' ? BARE_EYES : e === 'da' ? 'wearing the same glasses as in image 1 (' + idCut(id.glasses, 80) + ')' : '';
}
// o persoană într-o poză cu mai mulți: vârsta, fața, corpul, pe scurt
function personBrief(c, id, scene){
  const W = personWords(c, id), a = requestAge(c, id);
  return [`a ${a ? a + '-year-old ' : ''}${W.noun}`, faceWords(c, id, scene), eyewearWords(c, id, scene).replace(' as in image 1', ''), bodyWords(c, id, scene, null), ownerWords(c)].filter(Boolean).join('; ');
}

/* ── camera și mâinile ── */
const HANDS_SAID = /\bhands?\b|\bhold(?:s|ing)?\b|\bcarr(?:y|ies|ying)\b|\barms? (?:crossed|folded|around|raised|resting)\b|\b(?:cooking|stirring|writing|typing|knitting|reading|waving|gardening|washing|chopping|driving|playing|drinking|sipping)\b/i;
const HANDS_OUT = 'Both hands are outside the frame.';
function cameraWords(scene, fr, opt, W, fix){
  const mode = opt.pov || fr.pov ? 'pov' : photoCameraMode(scene), said = HANDS_SAID.test(scene), S1 = upFirst(W.she);
  const crop = opt.faceOnly || fr.faceOnly ? 'the face fills the frame, from the hairline to just below the chin' : fr.k === 'close' ? 'framed from the head to the upper chest' : fr.k === 'full' ? 'the whole body in frame, from head to shoes' : 'framed from the head to the thighs';
  const cam = {direct:`Arm's-length front-camera selfie, ${crop}.`, mirror:`Mirror selfie, ${crop}, one reflection.`, timer:`Photo from a phone standing on a shelf, ${crop}.`, pov:`Photo taken at eye level by the person facing ${{her:'her', his:'him'}[W.her] || 'this person'}, ${crop}.`, normal:`Eye-level photo, ${crop}.`}[mode];
  let hands;
  if(opt.faceOnly || fr.faceOnly || String(fix || '').includes(HANDS_OUT)) hands = HANDS_OUT;
  else if(mode === 'mirror') hands = `One hand holds the phone low, at waist height and slightly to the side; the whole face and the upper body are in plain view${said ? '' : '; the other hand hangs relaxed'}.`;
  else if(mode === 'direct') hands = fr.k === 'close' && !said ? HANDS_OUT : `One arm reaches toward the camera and leaves the frame at the edge${said ? '; only the other hand is in the picture' : `; ${W.her} other hand rests relaxed and empty`}.`;
  else if(said) hands = '';
  else hands = fr.k === 'close' ? HANDS_OUT : `${upFirst(W.her)} hands are empty and relaxed.`;
  return cam + (hands ? ' ' + hands : '') + (DRINK_ANY.test(scene) && !/\b(?:two|three|several|cups|mugs|glasses)\b/i.test(scene) ? ' There is a single drink in the whole photo.' : '');
}
const CLOTHES_SAID = /\b(?:wear(?:s|ing)?|dressed|dress|gown|blouse|shirt|t-shirt|tee|top|sweater|jumper|cardigan|hoodie|coat|jacket|skirt|trousers|pants|jeans|shorts|leggings|robe|pyjamas?|pajamas|nightgown|suit|uniform|apron|outfit|swimsuit|bikini)\b/i;
const REQUEST_STYLE = 'Candid unedited smartphone photo, natural skin, true-to-life colors, soft realistic light from the light sources of the place, sharp subject, ordinary real surroundings.';

// 17.27.3: o haină deschisă iese uneori ca două (mâneci dintr-una, fața din alta): se spune o dată că e una singură
function layerWords(scene){
  const m = String(scene || '').match(/\b(cardigan|jacket|coat|blazer|hoodie|sweater|jumper|robe|vest|waistcoat)\b/i); if(!m) return '';
  const g = m[1].toLowerCase(); return /vest|waistcoat/.test(g) ? ` The ${g} is sleeveless, with the sleeves of the garment under it in view.` : ` The ${g} is a single garment, its sleeves and front made of the same fabric in the same color, each sleeve with one cuff.`;
}
/* refs = {body:'full'|'upper'|'', angle:text, place:nr} — ce imagini pleacă împreună cu textul */
function buildRequest(c, id, shot, fr, opt = {}, refs = {}, fix = ''){
  const W = personWords(c, id), scene = requestScene(shot, opt, c.name, W.noun), age = requestAge(c, id), miss = askMissing(photoRequestDetails(opt.asked || []).filter(x => !/^exactly one person|^no visible|unobstructed face$/i.test(x)), scene);
  const face = faceWords(c, id, scene), body = bodyWords(c, id, scene, fr), own = ownerWords(c), lead = leadWords(c, id, scene, fr), eyes = eyewearWords(c, id, scene), S1 = upFirst(W.she);
  const looks = age ? ` ${S1} look${W.s} exactly ${age}, with the complexion ${age >= 45 ? 'and the natural lines ' : ''}seen in image 1.` : ` ${S1} ${W.is} exactly as old as in image 1.`;
  const hair = photoHairAllowsMoisture(scene) ? '' : ` The hair keeps the color, length, texture and volume from image 1${hairDark(c) ? ', just as dark, in warm or bright light too' : ''}.`;
  const marks = visibleMarks(c, id, scene, fr).filter(x => !own.includes(x));
  const usual = !!(opt.usualOutfit && refs.body && physRefOk(c) && c.physRef.outfit && !c.outfitLock);   // 17.43
  const worn = usual ? '' : wearOf(c, opt);   // 17.60
  const wear = worn ? wearLine(worn, W, !!refs.body) : usual ? ` ${S1} wear${W.s} exactly the clothes from image 2: ${idCut(c.physRef.outfit, 320)}. The same garments, sleeve length, colors and patterns.` : c.outfitLock && !(opt.asked || []).some(x => CLOTHES_SAID.test(x)) ? ` ${S1} wear${W.s} ${idCut(c.outfitLock, 220)}.` : CLOTHES_SAID.test(scene) || !refs.body ? '' : ` ${S1} wear${W.s} the clothes from image 2.`;
  const out = [
    `Photo of a ${[age ? age + '-year-old' : '', lead.adj].filter(Boolean).join(' ')} ${W.noun}${lead.with}, the same person as in image 1.`.replace(/ {2,}/g, ' '),
    refs.body ? `${upFirst(W.her)} body is the one in image 2, with the same build, head-to-shoulder ratio and proportions of shoulders, ${W.noun === 'man' ? 'chest' : 'bust'}, waist, hips, arms and legs${body ? ': ' + body : ''}. Clothes follow its outline and volume.${opt.chatBodyRef?.seated ? ` In image 2 ${W.she || 'the person'} is seated; only the build and the proportions come from it, not the position. In this photo ${W.she || 'the person'} stands upright on both feet, with straight legs.` : ''}` : body ? `Body: ${body}.` : '',
    `The face, skin tone and hair are identical to image 1.${looks}${hair}${wear || !CLOTHES_SAID.test(scene) ? '' : ' The outfit is the one in the scene.'}`,
    [face && 'Face: ' + face, eyes && upFirst(eyes)].filter(Boolean).join('. '),
    own && 'Always true: ' + own,
    marks.length ? `On ${W.her} skin, in plain view: ${marks.join('; ')}` : '',
    refs.angle || '',
    'Scene: ' + scene + (miss.length ? '. Clearly visible: ' + miss.join('; ') : '') + '.' + wear + layerWords(scene + ' ' + wear) + (refs.place ? srefText(refs.place) : ''),
    fix ? 'Most important: ' + fix : '',
    cameraWords(scene, fr, opt, W, fix),
    REQUEST_STYLE];
  return out.filter(Boolean).map(x => { const t = String(x).trim(); return /[.!?]$/.test(t) ? t : t + '.'; }).join(' ').replace(/\s+/g, ' ').replace(/\.\s*\.(?=\s|$)/g, '.').trim();
}

/* ── semnele permanente de pe corp ── */
/* 17.28: tatuajele, cicatricile și piercing-urile intră în cerere doar când locul lor chiar se vede: cadrul le prinde și haina nu le acoperă.
   Numite degeaba, motorul le desenează pe haine. Petele și pistruii de pe față rămân treaba reperului. */
function visibleMarks(c, id, scene, fr){
  if(!id || id.none || fr && fr.faceOnly) return [];
  const t = String(scene || '').toLowerCase(), swim = /\b(?:swimsuit|bikini|bathing suit)\b/.test(t), bareTop = swim || /\b(?:tank top|sleeveless|strapless|off[- ]the[- ]shoulder|camisole|halter|sundress|summer dress|crop top)\b/.test(t);
  const sleeves = !bareTop && /\b(?:long[- ]sleeved?|cardigan|sweater|jumper|pullover|hoodie|coat|jacket|blazer|robe|turtleneck|pyjamas?|pajamas)\b/.test(t), legs = /\b(?:trousers|pants|jeans|leggings|tights|stockings|long skirt|maxi|pyjamas?|pajamas|coat)\b/.test(t), k = fr ? fr.k : 'full';
  return marksFor(c, id, scene).filter(m => {
    const x = String(m).toLowerCase(), has = r => new RegExp('\\b(?:' + r + ')s?\\b').test(x);
    if(has('pierc\\w*|nose ring|nose stud')) return k !== 'full' || has('navel|belly') && swim;
    if(has('face|cheek|nose|forehead|chin|lip|eye|eyebrow|temple|jaw|tooth|teeth')) return false;
    if(has('neck|throat|nape|ear')) return !/\b(?:turtleneck|scarf)\b/.test(t);
    if(k === 'close') return has('shoulder|collarbone') && bareTop;
    if(has('hand|finger|wrist|knuckle')) return !/\bgloves?\b/.test(t);
    if(has('forearm|arm|elbow|biceps?')) return !sleeves;
    if(has('shoulder|collarbone')) return bareTop;
    if(has('leg|shin|calf|ankle|knee|foot|feet')) return k === 'full' && !legs;
    return swim;
  }).slice(0, 3);
}

/* ── fața: decupajul care pleacă la motor ── */
const sceneFaceCache = new Map();
/* 17.28: decupajul feței pleacă pe fond neutru (fără covorul, vitrina sau alți oameni din poza de profil) și, când fața e mică în poză,
   mărit o singură dată în telefon. Trăsăturile rămân cele din fotografia de profil, nu dintr-o imagine generată. */
async function sceneFace(head, key, photo){
  if(!head) return head; if(key && sceneFaceCache.has(key)) return sceneFaceCache.get(key);
  const store = photo ? thKey('h', photo) : '', slot = String(key || '').slice(String(photo || '').length) + '|m';   // m = mare, din 17.69
  const job = (async () => {
    let out = head, whole = true;
    try{
      const kept = store ? await DB.get(store).catch(e => (jErr(e,'sceneFace'),null)) : null; if(kept && kept[slot] && kept[slot].size) return kept[slot];
      let u = URL.createObjectURL(out), im; try{ im = await loadImgEl(u); } finally { URL.revokeObjectURL(u); }
      if(S.sr !== 'off' && Math.max(im.naturalWidth, im.naturalHeight) < 512){
        let live = true; const up = await Promise.race([srUpscale(out, () => live), sleep(8000).then(() => null)]).catch(e => (jErr(e,'sceneFace'),null)); live = false;   // 8 s cel mult; ce nu e gata se oprește, nu mai lucrează în fundal
        if(!up) whole = false;
        if(up){ out = up; u = URL.createObjectURL(out); try{ im = await loadImgEl(u); } finally { URL.revokeObjectURL(u); } }
      }
      /* 17.69: la personajele cu fața mică în poza de profil, reperul feței pleca la 358–435 px. Același motiv ca la reperele din 17.67: generatorul
         vede prea puțin și inventează. Pleacă la 1024 px; ce se vede clar vine din mărirea de mai sus și din portretul clar. */
      const big = Math.max(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.round(im.naturalWidth * big), H = Math.round(im.naturalHeight * big), N = 256, m = await segMask(im); let n = 0; for(let i = 0; i < N * N; i++) if(m[i] >= .5) n++;
      if(n > N * N * .15 && n < N * N * .97){
        const mk = document.createElement('canvas'); mk.width = mk.height = N; const mg = mk.getContext('2d'), d = mg.createImageData(N, N), R = 5;   // margine lată: părul creț nu se taie
        for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ let v = 0; for(let dy = -R; dy <= R; dy++) for(let dx = -R; dx <= R; dx++){ const yy = y + dy, xx = x + dx; if(yy >= 0 && yy < N && xx >= 0 && xx < N){ const q = m[yy * N + xx] * (1 - Math.hypot(dx, dy) / (R * 2.2)); if(q > v) v = q; } } d.data[(y * N + x) * 4 + 3] = Math.min(255, Math.max(0, (v - .15) / .35) * 255); }
        mg.putImageData(d, 0, 0);
        const p = document.createElement('canvas'); p.width = W; p.height = H; const pg = p.getContext('2d'); pg.imageSmoothingQuality = 'high'; pg.drawImage(mk, 0, 0, W, H); pg.globalCompositeOperation = 'source-in'; pg.drawImage(im, 0, 0, W, H);
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, W, H); g.drawImage(p, 0, 0);
        out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .95)) || out;
      } else if(big > 1.05){ const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .95)) || out; }
      if(store && whole) await DB.set(store, {...Object.fromEntries(Object.entries(await DB.get(store).catch(e => (jErr(e,'sceneFace'),null)) || {}).filter(x => x[0].endsWith('|m'))), [slot]:out});   // o singură dată pe poză de profil
    }catch(e){jErr(e,'sceneFace');}
    return out;
  })();
  if(key){ sceneFaceCache.set(key, job); if(sceneFaceCache.size > 24) sceneFaceCache.delete(sceneFaceCache.keys().next().value); }
  return job;
}
// 17.28: portretul de aproape din fișă, pentru detaliile feței, într-un loc de reper rămas liber
async function closeFaceRef(c){
  const x = closeOf(c); if(!x || refOut(c, x.img)) return null;
  const b = await DB.get(x.img).catch(e => (jErr(e,'closeFaceRef'),null)); if(!b) return null;
  return sceneFace(b, x.img + '|close', x.img);
}

/* ── corpul: poza de profil e reperul principal ── */
const BODY_SEEN = {none:0, bust:1, hips:2, full:3}, BODY_NEED = {close:1, mid:2, full:3};
/* Reperul „corp întreg” e o imagine generată: dacă a ieșit cu altă siluetă decât profilul, o transmitea tuturor pozelor.
   Poza de profil câștigă când arată destul din corp pentru cadrul cerut sau când reperul generat diferă de ea. */
function profileBodyWins(c, frame){
  if(!c || !c.photo || looksYoung(c) || !physRefOk(c)) return false;
  const P = c.physRef, seen = BODY_SEEN[P.seen] || 0; if(seen < 1) return false;
  if(c.photoFull === c.photo) return true;
  if(!c.photoFull) return frame !== 'full' || seen === 3;
  return P.far === true || seen === 3 || (!c.fullOwn && seen >= (BODY_NEED[frame] || 2));
}
const bodyRefCache = new Map();
/* Reperul de corp pleacă decupat pe persoană, pe fond neutru: decorul lui, găleata, cana de pe masă nu mai ajung în poza nouă. */
async function bodyOnNeutral(blob, key){
  if(!blob) return blob; if(key && bodyRefCache.has(key)) return bodyRefCache.get(key);
  let out = null; const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, N = 256, m = await segMask(im);
    let x0 = N, y0 = N, x1 = -1, y1 = -1, n = 0;
    for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) if(m[y * N + x] >= .5){ n++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
    if(n > N * N * .05 && n < N * N * .92){
      const px = (x1 - x0) * .06 + 3, py = (y1 - y0) * .04 + 3;
      const bx = Math.max(0, (x0 - px) / N * W), by = Math.max(0, (y0 - py) / N * H), bw = Math.min(W, (x1 + px) / N * W) - bx, bh = Math.min(H, (y1 + py) / N * H) - by;
      const s = Math.min(2, 1024 / Math.max(bw, bh)), cw = Math.max(64, Math.round(bw * s)), chh = Math.max(64, Math.round(bh * s));
      // masca, lărgită cu 2 puncte: marginea corpului nu se taie niciodată (o siluetă îngustată ar fi exact greșeala de evitat)
      const mk = document.createElement('canvas'); mk.width = mk.height = N; const mg = mk.getContext('2d'), d = mg.createImageData(N, N);
      for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ let v = 0; for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++){ const yy = y + dy, xx = x + dx; if(yy >= 0 && yy < N && xx >= 0 && xx < N && m[yy * N + xx] > v) v = m[yy * N + xx]; } d.data[(y * N + x) * 4 + 3] = v >= .5 ? 255 : v * 2 * 255; }
      mg.putImageData(d, 0, 0);
      const p = document.createElement('canvas'); p.width = cw; p.height = chh; const pg = p.getContext('2d');
      pg.drawImage(mk, bx / W * N, by / H * N, bw / W * N, bh / H * N, 0, 0, cw, chh); pg.globalCompositeOperation = 'source-in'; pg.drawImage(im, bx, by, bw, bh, 0, 0, cw, chh);
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; const g = cv.getContext('2d'); g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, cw, chh); g.drawImage(p, 0, 0);
      out = await new Promise(r => cv.toBlob(r, 'image/jpeg', .94));
    }
  }catch(e){jErr(e,'bodyOnNeutral');} finally { URL.revokeObjectURL(u); }
  out = out || await wholeRef(blob);
  if(key){ bodyRefCache.set(key, out); if(bodyRefCache.size > 24) bodyRefCache.delete(bodyRefCache.keys().next().value); }
  return out;
}
async function profileBodyRef(c){
  const b = c && c.photo ? await DB.get(c.photo).catch(e => (jErr(e,'profileBodyRef'),null)) : null;
  if(!b) return null; const raw = await bodyOnNeutral(b, 'n:' + c.photo);
  return {blob:await headHide(raw, 'hn:' + c.photo), raw, pose:'full', full2:null, profile:true};
}

/* ── întrebările cu imagini puse lui Claude ── */
/* 17.27.2: o măsurare sau o verificare căzută se vedea ca „totul e bine”. Acum: loc destul pentru răspuns, a doua încercare cu mai mult loc,
   a treia pe modelul principal; dacă tot nu merge, motivul exact ajunge în diagnosticul pozei. Un refuz nu se reia: cine întreabă scoate
   partea refuzată sau renunță. */
const evalFails = new Map();
async function evalJSON(sys, msgs, opts = {}, good = j => !!j && typeof j === 'object'){
  const tries = [];
  for(let i = 0; i < 3; i++){
    const meta = {}, o = {...opts, meta, max:i ? 6000 : Math.max(1500, opts.max || 0), ...(i === 2 ? {aux:false, tag:'pozeai'} : {})};
    try{
      const out = await stream(sys, msgs, o);
      if(meta.stop === 'refusal' || refusedText(out)) throw Object.assign(new Error('refuz'), {refusal:true});
      if(!String(out || '').trim()) throw new Error('răspuns gol' + (meta.stop ? ' (' + meta.stop + ')' : ''));
      const j = parseJSON(out); if(!good(j)) throw new Error('răspuns fără câmpurile cerute'); return j;
    }catch(e){
      if(e.name === 'AbortError') throw e;
      tries.push((meta.model || (o.aux ? modelFor(true) : S.model || '')) + ': ' + String(e.message || e).replace(/(?:sk-ant-|Bearer\s+)[\w.-]+/gi, '[ascuns]').slice(0, 160));
      if(e.refusal || geCredit(e) || /^40[13]\b/.test(String(e.message))) throw Object.assign(new Error(tries.join(' | ')), {why:tries.join(' | '), refusal:!!e.refusal});
    }
  }
  throw Object.assign(new Error(tries.join(' | ')), {why:tries.join(' | ')});
}
// fără măsurători, mărimile se citesc din descrierea scrisă a corpului (a ta, a creatorului sau din pașaport)
function writtenBody(c, id){
  const B = bodySrc(c, id); if(B.t) return B.t;
  const own = String(c && c.physEn || ''), m = own.match(EN_BODY_RE); if(m) return m[1].trim();
  if(BODY_WORDS.test(own)) return own.split(/(?<=[.;])\s+/).filter(x => BODY_WORDS.test(x)).join(' ');
  const p = String(id && id.phys || '').match(/(?:^|; )body: ([^;]+)/); return p && !/not visible/i.test(p[1]) ? p[1].trim() : '';
}
function levelsFromText(t){
  t = String(t || '').toLowerCase(); const out = {}, w = '[^,.;]{0,24}?';
  const big = n => t.match(new RegExp('((?:[a-z-]+[ ,]+){0,4})(?:' + n + ')\\b')), size = x => /extreme|huge|enormous|massive/.test(x) ? 5 : /very (?:large|big|full|heavy|wide|broad)|heavy/.test(x) ? 4 : /large|big|full|ample|generous|prominent|wide|broad/.test(x) ? 4 : /small|flat|narrow/.test(x) ? 1 : /medium|average|moderate/.test(x) ? 3 : 0;
  const b = big('bust|breasts?|chest'); if(b){ const s = size(b[1]); if(s) out.bust = s === 1 ? 1 : s === 3 ? 2 : s === 4 && !/very|heavy/.test(b[1]) ? 3 : s; }
  const h = big('hips?'); if(h){ const s = size(h[1]); if(s) out.hips = /very/.test(h[1]) && s === 4 ? 5 : s; }
  if(/obese|plus-size|heavyset|overweight|very heavy/.test(t)) out.build = 5; else if(/full-figured|curvy|plump|chubby|stocky|heavy build|heavy full/.test(t)) out.build = 4; else if(/very slim|petite slim|skinny|very thin/.test(t)) out.build = 1; else if(/slim|slender|thin build/.test(t)) out.build = 2; else if(/average build|medium build/.test(t)) out.build = 3;
  return out;
}

/* ── controlul la recepție ── */
// vârsta comparată: aceeași scară (evaluatorul a citit și poza de profil), deci eroarea lui se anulează
function ageTarget(c){
  if(!physRefOk(c) && canonicalPhotoAge(c) == null) return null;
  const said = requestAge(c), seen = physRefOk(c) && c.physRef.age >= 18 ? c.physRef.age : null;
  if(said == null && seen == null) return null;
  const at = seen != null && (said == null || Math.abs(said - seen) <= 12) ? seen : said;
  return {at, show:said ?? seen, tol:Math.max(7, Math.round(at * .2)) + (seen == null ? 3 : 0)};
}
/* 17.77: la masă, o ceașcă printre farfurii ține de loc: se oprește doar cea din mână, dacă n-a pomenit nimeni de băut. */
const MEAL_SAID = /\b(?:breakfast|brunch|lunch|dinner|supper|meal|eating)\b|(?<!\p{L})(?:mic(?:ul|ului)? dejun(?:ul|ului)?|pr[âa]nz(?:ul|ului)?|cin[ăa]|m[ăa]n[âa]nc\p{L}*|lua(?:m|ți|ti|u)? masa)(?!\p{L})/iu;
function drinkProps(scene, about = ''){
  const s = String(scene || ''), meal = MEAL_SAID.test(s + ' ; ' + about); if(meal) return DRINK_ANY.test(s) ? {} : {drinkHand:true}; if(/\b(?:bottle|can|glass|drinks?|bar counter|cheers|toast|bar|restaurant|café|cafe|party|cake)\b/i.test(s)) return {};
  return DRINK_ANY.test(s) ? /\b(?:two|three|several|cups|mugs|glasses)\b/i.test(s) ? {} : {drinkMax:1} : {drink:true};
}
const AGE_LOW = 'vârstă prea mică', AGE_HIGH = 'vârstă prea mare', CUP_MANY = 'mai multe căni sau pahare', HAND_EXTRA = 'o mână în plus';
/* 17.27.1: corpul se compară imagine lângă imagine (poza nouă + reperul de corp), nu cu o notă dată din memorie. */
const CMP_LEVEL = x => { const t = String(x || '').toLowerCase(); return /hidden|unclear|unsure|same|^$/.test(t) ? 0 : (/much/.test(t) ? 2 : 1) * (/small|slim|narrow/.test(t) ? -1 : 1); };
const CMP_KEYS = ['bust', 'build', 'hips'];
/* 17.28: fața din pozele din chat se măsoară pe telefon, gratuit, cu aceleași praguri ca până acum (idMax). Peste prag → retușul feței care
   exista deja, păstrat doar dacă telefonul măsoară că s-a apropiat; apoi, o dată, o poză nouă; la final, semn pe poză. */
const FACE_FIX = 'The face is exactly the face from image 1: the same eyes, eyebrows, nose, lips, jaw and hairline.';
const faceHidden = scene => /\b(?:from behind|from the back|back view|rear view|back to the camera|silhouette)\b/i.test(String(scene || ''));
async function guardFace(c, r, shot){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo' || faceHidden(shot)) return null;
  if(r && r.fd != null) return r.fd;
  return Promise.race([localFace(r && r.blob ? r.blob : r, c).then(x => x.d), sleep(25000).then(() => null)]).catch(e => (jErr(e,'guardFace'),null));
}
async function guardFaceFix(c, r, fd, shot, signal){
  if(!fixBudget()) return {r, fd};
  if(signal) pstage(signal, '✨ Potrivește fața cu profilul', 80);
  try{
    const y = await retouchBest(c, r && r.blob ? r.blob : r, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus');
    if(y) addUsage(c.id, imgPrice(), 'img', null, 'retus');
    if(y && y.used) return {r:r && r.blob ? {...r, blob:y.blob, fd:y.d, retouched:true, runwareMeta:rwImageMeta.get(r.blob) || r.runwareMeta || null} : y.blob, fd:y.d};
  }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'guardFaceFix'); }
  return {r, fd};
}
async function guardBodyRef(c, shot, opt = {}){
  if(!c || !c.photo || looksYoung(c) || (c.stil || 'photo') !== 'photo' || exposureMode(shot) !== 'clothed' || framingOf(shot).faceOnly || S.imgCheck === 'off' || !aiReady()) return null;
  try{ return (await bodyRefFor(c, shot, opt))?.blob || null; }catch(e){ jErr(e,'guardBodyRef'); return null; }
}
/* 17.42: silueta față de CAP. Măsurile de până acum raportau corpul la propriii umeri sau la propriul trunchi: când se lățea tot corpul,
   totul ieșea „la fel”. Măsurat pe clipuri reale: umeri / distanța dintre ochi 3,01–3,13 la un corp fidel și 3,75–3,96 la unul vizibil mai plin.
   Se măsoară în telefon, doar cu capul spre cameră, în poza de profil și în poza nouă; peste FRAME_WIDE (15%) corpul se corectează. */
const FRAME_WIDE = 1.15, FRAME_MUCH = 1.3;
/* 17.75: cu capul întors (selfie în oglindă, trei sferturi) nu se măsura nimic: din trei perechi reale profil/chat, niciuna. `turned` le măsoară și pe
   acelea: capul după ochi–bărbie, corpul doar după lățimea siluetei (umerii se scurtează când se întoarce și trunchiul). Verificat pe poze reale
   îngustate și lățite: 0,80 → 0,74–0,80; 1,25 → 1,22–1,28; aceeași persoană filmată: ±5%. */
async function frameSig(blob, turned){
  const f = (await faceDescs(blob)).sort((a, b) => b.a - a.a)[0], lm = f?.lm; if(!lm || lm.length < 68) return null;
  const ey = (lm[36][1] + lm[45][1]) / 2, ex = (lm[36][0] + lm[45][0]) / 2, io0 = Math.hypot(lm[45][0] - lm[36][0], lm[45][1] - lm[36][1]), ec0 = Math.hypot(lm[8][0] - ex, lm[8][1] - ey), yaw = yawOfLm(lm);
  if(!(io0 > 8) || yaw == null || !(turned && Math.abs(yaw) > .32 ? Math.abs(yaw) <= .95 && ec0 / io0 <= 2.2 && ec0 / io0 >= 1.2 : Math.abs(yaw) <= .32 && ec0 / io0 <= 1.6 && ec0 / io0 >= 1.15)) return null;   // cap întors sau aplecat: nu se poate compara
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, k = W / (f.W || W), kp = await crPose(im);
    if(!kp || ![5, 6].every(i => posePointVisible(kp, i, W, H))) return null;
    const t = Math.abs(yaw) > .32, F = (t ? ec0 : (io0 * 1.37 + ec0) / 2) * k, sw = Math.hypot(kp[5][0] - kp[6][0], kp[5][1] - kp[6][1]), sy = (kp[5][1] + kp[6][1]) / 2, cx = (kp[5][0] + kp[6][0]) / 2, st = Math.max(1, W / 256);
    const mask = await segMask(im), at = (x, y) => mask[Math.max(0, Math.min(255, Math.round(y / H * 255))) * 256 + Math.max(0, Math.min(255, Math.round(x / W * 255)))];
    const wide = h => { const y = sy + h * F; if(y >= H || at(cx, y) < .5) return null; let l = cx, r = cx; while(l > 0 && at(l - st, y) >= .5) l -= st; while(r < W - 1 && at(r + st, y) >= .5) r += st; return l <= st || r >= W - 1 - st ? null : (r - l) / F; };
    const up = [.3, .55, .8].map(wide).filter(x => x > 0).sort((a, b) => a - b);
    return {sh:Math.round(sw / F * 1000) / 1000, up:up.length ? Math.round(up[up.length >> 1] * 1000) / 1000 : null, ...(t ? {t:1} : {})};
  } finally { URL.revokeObjectURL(u); }
}
async function frameRef(c, turned){
  const R = c.frameRef, s0 = R && R.k === c.photo && R.v === 1 ? R.s : undefined, out = s => s && s.t && !turned ? null : s;
  if(s0 || s0 === null && R.all) return out(s0);
  const b = c.photo ? await DB.get(c.photo).catch(e => (jErr(e,'frameRef'),null)) : null; if(!b) return null;
  const s = await frameSig(b, true); c.frameRef = {k:c.photo, v:1, all:1, s}; saveChars(); return out(s);
}
// de câte ori e mai lat corpul decât în reper, la aceeași mărime a capului (1 = la fel)
function frameRatio(s, ref){
  if(!s || !ref) return null; if(s.t || ref.t) return s.up && ref.up ? Math.round(s.up / ref.up * 100) / 100 : null;
  const q = [s.sh / ref.sh]; if(s.up && ref.up) q.push(s.up / ref.up);
  return Math.round(q.reduce((a, x) => a + x, 0) / q.length * 100) / 100;
}
async function frameOf(c, blob){ try{ const ref = await frameRef(c); return ref ? frameRatio(await frameSig(blob), ref) : null; }catch(e){ jErr(e,'frameOf'); return null; } }
/* 17.75: {q, t}: q = de câte ori e mai lat corpul decât în profil; t = capul întors într-una din ele, deci marja e mai mare. */
async function frameMeet(c, blob){ try{ const ref = await frameRef(c, true); if(!ref) return null; const s = await frameSig(blob, true), q = frameRatio(s, ref); return q ? {q, t:!!(s.t || ref.t)} : null; }catch(e){ jErr(e,'frameMeet'); return null; } }
const BULKY = /\b(?:coats?|overcoat|jackets?|parka|puffer|blazer|robe|bathrobe|hoodie|poncho|cape|shawl|blanket|oversized|chunky|apron)\b/i;
/* Cât de greșit e corpul, după telefon: -2…2. O haină groasă lățește pe drept, iar fără ea corpul pare mai îngust. Îngustarea se ia în seamă
   mai greu dacă evaluatorul a văzut silueta și n-a spus nimic (`seen`). */
function frameJudge(c, m, o = {}){
  if(!m || !bodyAdult(c)) return 0; const now = BULKY.test([o.shot, o.wear].join(' ')), was = BULKY.test(String(c.physRef?.outfit || '')), w = m.t ? .03 : 0;
  if(m.q > (now && !was ? 1.35 : FRAME_WIDE + w)) return m.q > FRAME_MUCH + w ? 2 : 1;
  if(!(was && !now) && m.q < (o.seen ? .78 : .85) - w) return m.q < .7 ? -2 : -1;
  return 0;
}
const framePen = m => !m ? 0 : (m.t ? .7 : 1) * Math.min(.15, m.q > 1 ? (m.q - 1) * .4 : m.q < .95 ? (.95 - m.q) * .4 : 0);
const frameFix = q => q && q < .85 ? `The whole figure is ${Math.round((1 / q - 1) * 100)}% wider than in the previous attempt, with the head at the same size: the same full shoulders, upper arms, torso and waist as in image 2.` : q > FRAME_WIDE ? `The whole figure is ${Math.round((1 - 1 / q) * 100)}% narrower than in the previous attempt, with the head at the same size: narrower shoulders, slimmer upper arms, ribcage and waist, exactly as in image 2. Only the bust keeps its size from image 2.` : '';
function cmpFix(cmp){
  const say = {bust:['smaller', 'larger'], build:['slimmer', 'heavier'], hips:['narrower', 'wider']};
  if(cmp && cmp.bust < 0 && cmp.build > 0) return 'Only the bust is fuller, as in image 2; the shoulders, upper arms, ribcage and waist are clearly slimmer than in the previous attempt, as in image 2.';   // 17.43: „bust mai mare” și „mai suplă”, separat, se anulau
  return Object.keys(cmp || {}).filter(k => cmp[k]).map(k => `The ${k} must match image 2 exactly, clearly ${say[k][cmp[k] < 0 ? 1 : 0]} than in the previous attempt.`).join(' ');
}
/* Corpul greșit se îndreaptă chiar pe poza ieșită: fața, mâinile, hainele și camera erau bune și rămân. Se păstrează doar dacă fața nu
   se îndepărtează; evaluatorul o verifică apoi din nou, ca pe orice poză. */
async function bodyRepair(c, r, ref, shot, signal, cmp, wide){
  const blob = r && r.blob ? r.blob : r; if(!ref || !(rwFor('ancorat') || useF3())) return null;
  const id = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null, W = personWords(c, id), body = bodyWords(c, id, requestScene(shot), null), way = Object.keys(cmp || {}).filter(k => cmp[k]).map(k => k + (cmp[k] < 0 ? ' fuller' : ' reduced')).join(', ');
  const text = `Edit image 1: give the ${W.noun} the body from image 2, the same person's real figure${body ? ': ' + body : ''}.${way ? ` Compared with image 1: ${way}.` : ''}${wide > FRAME_WIDE ? ` The figure becomes about ${Math.round((1 - 1 / wide) * 100)}% narrower while the head stays exactly the same size: narrower shoulders, slimmer arms, ribcage and waist, as in image 2; the bust keeps its size from image 2.` : wide && wide < .85 ? ` The figure becomes about ${Math.round((1 / wide - 1) * 100)}% wider while the head stays exactly the same size: the same full shoulders, upper arms, torso and waist as in image 2.` : ''} The same clothes stay on, fitted around this figure. Everything else stays as in image 1: the face, glasses, hair, expression, pose, hands, colors of the clothes, room, framing and light. One photorealistic smartphone photo.`;
  const size = await exactSize(blob), px = Math.max(...String(size || '768x1024').split('x').map(Number));
  const out = await genImage(text, blob, signal, ref, {model:'ancorat', force:{two:true}, size, px1:px, px2:1024, quiet:true, why:'corp'});
  addUsage(c.id, imgPrice(), 'img', null, 'poze');
  const [a, b] = [(await localFace(blob, c)).d, (await localFace(out, c)).d];
  if(a != null && (b == null || b > a + .04)) return null;
  return r && r.blob ? {...r, blob:out, fd:b ?? r.fd, bd:undefined, bodyFixed:true, runwareMeta:rwImageMeta.get(out) || null} : out;
}
function propFix(k, ph){
  const a = ph && ph.props && ph.props.age;
  if(k === AGE_LOW && a) return `The face clearly shows ${a.show} years of age: the same fine lines, skin texture and jawline as in image 1.`;
  if(k === AGE_HIGH && a) return `The face shows ${a.show} years of age: the same smooth areas, skin firmness and hair color as in image 1.`;
  if(k === CUP_MANY) return 'There is a single drink in the whole photo; the surfaces around are clear.';
  return PROP_FIX[k] || '';
}

/* Cererea pleacă: aceeași pentru Klein și FLUX 3, cu aceleași repere, în aceeași ordine (1 = fața, 2 = corpul, 3 = încă un unghi al feței). */
async function sendRequest(c, shot, signal, fix, opt, id, fr, R){
  if(Object.hasOwn(opt, 'ownFix')) fix = opt.ownFix || '';
  const body = R.body ? R.body.blob : null, imgs = [R.face, body, R.ang].filter(Boolean), say = [];
  // ordinea: 1 fața, 2 corpul, 3 unghiul potrivit scenei, 4 portretul de aproape (sau decorul pozei dinainte, când scena continuă)
  if(R.ang) say.push(`Image ${imgs.length} is ${String(R.angTxt).split(':')[0].trim()}, for the same facial features.`);
  const place = R.sref && imgs.length < 4 ? imgs.length + 1 : 0;
  const near = !place && imgs.length < 4 && !/prim-plan|aproape/.test(R.angLbl || '') ? await closeFaceRef(c) : null;
  if(near){ imgs.push(near); say.push(`Image ${imgs.length} is a close-up of the same face, for its fine details.`); }
  if(R.body && !R.body.profile && R.body.pose) refUsed(c, 'body:' + R.body.pose);   // 17.66
  const angle = say.join(' ');
  const text = buildRequest(c, id, shot, fr, opt, {body:body ? (R.body.upper ? 'upper' : 'full') : '', angle, place}, fix);
  const alone = buildRequest(c, id, shot, fr, opt, {}, fix);   // varianta cu un singur reper (rezerva)
  if(place) imgs.push(R.sref);
  const refs = ['față', R.body && 'corp: ' + (R.body.profile ? 'poza de profil' : BSHEET_RO[R.body.pose]), R.ang && R.angLbl, near && 'portretul de aproape', place && 'decorul pozei dinainte'].filter(Boolean).join(' + ');
  if(useF3()){
    let blob = await f3Image(text, imgs, S.wkSize, signal), ret = false;
    if(!opt.publishDirect && rwReady()){
      const lf = await localFace(blob, c);
      if(lf.d != null && lf.d > FACE_OK){ try{ const r = await retouchBest(c, blob, signal, 'ancorat', shot, 'retus'); if(r && r.used){ blob = r.blob; ret = true; addUsage(c.id, imgPrice(), 'img', null, 'retus'); } }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'sendRequest'); } }
    }
    return {prompt:text, blob, engine:'flux3', refs, retouched:ret, sref:!!place};
  }
  const second = imgs[1] || null;
  const extra = imgs.slice(2);
  const o = {model:R.model, p1:alone, one:R.face, why:opt.why || 'chat', size:opt.size, px1:1024, px2:1024, multi:opt.multi || (opt.chatIdentity && pairOn(c) ? 2 : 0), extra, force:{two:!!second, px:1024}};
  /* 17.59: două feluri de a cere aceeași poză, alese după siluetă și față; după o corecție de corp, amândouă pornesc de la omul întreg */
  const pair = !opt.multi && !!opt.chatIdentity && pairOn(c), plan = second && !opt.multi && opt.chatIdentity && wholeOk(c, R, fr, opt) ? wayPlan(fix, pair) : null;
  if(plan && plan.includes('w')){
    const W = personWords(c, id), wt = wholeText(text, !(opt.usualOutfit && c.physRef && c.physRef.outfit) && (!!wearOf(c, opt) || CLOTHES_SAID.test(requestScene(shot, opt, c.name, W.noun))));
    const ask = way => genImage(way === 'w' ? wt : text, way === 'w' ? R.body.raw : R.face, signal, way === 'w' ? R.face : second, {...o, multi:0});
    const same = plan.length === 2 && plan[0] === plan[1], got = same ? (await (async () => { const x = await genImage(wt, R.body.raw, signal, R.face, {...o, multi:2}); return (Array.isArray(x) ? x : [x]).map(b => ({i:0, b})); })()) : await twoWays(plan.map(w => () => ask(w)));
    const p = got.length > 1 ? await pairPick(c, got.map(x => x.b), shot, body, signal) : {blob:got[0].b, all:null, n:0}, way = plan[got[p.n].i];
    if(got.length > 1){ addUsage(c.id, imgPrice(), 'img', null, 'poze'); if(!same && p.fig && p.fig.best >= 0) wayNote(way); }
    return {prompt:way === 'w' ? wt : text, blob:p.blob, fd:p.fd ?? undefined, ...(p.all ? {pair:p.all} : {}), engine:'creator', refs:way === 'w' ? 'omul întreg + ' + refs.replace(/ \+ corp: [^+]*(?= \+|$)/, '') : refs, sref:!!place};
  }
  let blob = await genImage(second ? text : alone, R.face, signal, second, o);
  if(Array.isArray(blob) && !opt.multi){ const p = await pairPick(c, blob, shot, body, signal); if(blob.length > 1) addUsage(c.id, imgPrice(), 'img', null, 'poze'); return {prompt:second ? text : alone, blob:p.blob, fd:p.fd ?? undefined, pair:p.all, engine:'creator', refs, sref:!!place}; }   // 17.57
  if(Array.isArray(blob)) return {prompt:text, blob:blob[0], blobs:blob, engine:'creator', refs, sref:!!place};
  let tried = false;
  if(!opt.bounded && !opt.publishDirect && !idBoostOn(c, opt)){
    const lf = await localFace(blob, c);
    if(lf.d != null && lf.d > .45){ tried = true; try{ const r = await retouchBest(c, blob, signal, R.model, shot, 'retus'); if(r && r.used){ blob = r.blob; addUsage(c.id, imgPrice(), 'img', null, 'retus'); } }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'sendRequest'); } }
  }
  return {prompt:second ? text : alone, blob, engine:'creator', refs, sref:!!place, retTried:tried};
}

/* ═════════ 17.31: mai multe persoane în aceeași poză ═════════
   Până acum pozele cu mai multe personaje primeau doar fețele (corpurile, doar la duo și cu tot cu decor). Acum fiecare persoană vine cu
   corpul ei real, decupat și fără cap; la recepție evaluatorul compară fiecare corp cu al lui, nu doar numără mâinile.
   Persoana = {name, c} (personaj) sau {name, blob, box, key, hint} (tu ori cineva din viața ei). */
async function groupBody(p, shot){
  const fr = framingOf(shot);
  if(exposureMode(shot) !== 'clothed' || fr.faceOnly || fr.k === 'close') return null;
  try{
    if(p.c) return !p.c.photo || looksYoung(p.c) || (p.c.stil || 'photo') !== 'photo' ? null : (await bodyRefFor(p.c, shot, {sceneWardrobe:true}))?.blob || null;
    if(!p.blob || !p.box || !(p.box.h > 0) || p.box.h > .3) return null;   // portret de aproape: corpul nu se vede
    return await headHide(await bodyOnNeutral(p.blob, 'n:' + p.key), 'hn:' + p.key);
  }catch(e){ jErr(e,'groupBody'); return null; }
}
// corpurile unul lângă altul, la aceeași înălțime, pe același fond neutru
async function bodyLineup(blobs){
  const urls = blobs.map(b => URL.createObjectURL(b));
  try{
    const ims = await Promise.all(urls.map(loadImgEl)), H = 1024, gap = 48, ws = ims.map(im => im.naturalWidth * H / im.naturalHeight);
    const W = ws.reduce((a, w) => a + w, 0) + gap * (ims.length + 1), s = Math.min(1, 1536 / W), cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    const g = cv.getContext('2d'); g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, cv.width, cv.height);
    let x = gap; ims.forEach((im, i) => { g.drawImage(im, x * s, 0, ws[i] * s, H * s); x += ws[i] + gap; });
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .93));
  } finally { urls.forEach(u => URL.revokeObjectURL(u)); }
}
/* locurile de reper: întâi fețele, apoi corpurile. Modelul obișnuit primește 4 imagini: la 2 persoane, fiecare corp are imaginea lui;
   la 3, corpurile stau pe o singură imagine; la 4, fețele ocupă tot și corpurile rămân descrise în cuvinte. */
async function groupLayout(names, faces, bodies, max = 4, usual = false){
  const imgs = faces.slice(0, max), free = max - imgs.length, has = bodies.map((b, i) => b ? i : -1).filter(i => i >= 0); let say = '';
  if(has.length && free > 0){
    if(has.length <= free){ say = has.map(i => { imgs.push(bodies[i]); return `Image ${imgs.length} shows ${names[i]}'s real body, head hidden on purpose.`; }).join(' '); }
    else { const L = await bodyLineup(has.map(i => bodies[i])); imgs.push(L); say = `Image ${imgs.length} shows the real bodies, heads hidden on purpose, from left to right: ${has.map(i => names[i]).join(', ')}.`; }
    say += ' Each person keeps her or his own real proportions from there: bust, waist, hips, build and shoulders, next to the head size. ' + (usual ? 'Each person wears exactly the clothes from her or his own body image. The poses come only from the scene.' : 'The clothes and poses come only from the scene.');
  }
  return {imgs, say, bodies:has.length && free > 0 ? has.length : 0};
}
function groupHint(p){
  if(!p.c) return idCut(p.hint || '', 160);
  const id = p.c.faceBox && p.c.faceBox.k === p.c.photo ? p.c.faceBox : null, a = requestAge(p.c, id);
  return idCut([`a ${a ? a + '-year-old ' : ''}${personWords(p.c, id).noun}`, faceWords(p.c, id, '')].filter(Boolean).join('; '), 200);
}
// ce primește evaluatorul: corpurile reale puse alături + după ce recunoaște pe fiecare
async function groupRefs(list, shot){
  if(!list || list.length < 2 || S.imgCheck === 'off' || !aiReady() || physChangeAsked(shot).size) return null;
  const out = []; for(const p of list){ const b = await groupBody(p, shot); if(b) out.push({name:p.name, hint:groupHint(p), b}); }
  if(!out.length) return null;
  try{ return {img:await bodyLineup(out.map(x => x.b)), list:out.map(({name, hint}) => ({name, hint}))}; }catch(e){ jErr(e,'groupRefs'); return null; }
}
const groupAsk = g => `Image 2 shows the real bodies of the people expected in the photo, heads hidden on purpose, from left to right: ${g.list.map(p => `${p.name} (${p.hint})`).join('; ')}. Recognise each of them in image 1 by face, hair and age. "bodies": one item per person from that list, comparing her or his body in image 1 with the real one, relative to the head size (heads in image 2 are hidden, but their size is visible), judging the shape under the clothes and allowing for pose and distance: for bust, build and hips say "same", "smaller"/"slimmer"/"narrower" or "larger"/"heavier"/"wider" for a difference you can clearly see, "much ..." for a big one, "hidden" when a garment, person, object or crop hides it. Generated group photos tend to give everyone the same figure: the slim ones get broader shoulders, arms and waist, the full ones get average. Look for both. This does not change the anatomy verdict.\n`;
function groupRead(g, j){
  const diff = [], seen = {}; if(!g || !Array.isArray(j?.bodies)) return {diff, seen};
  for(const b of j.bodies){ const p = g.list.find(x => pnorm(x.name) === pnorm(b?.name || '')); if(!p) continue;
    for(const k of CMP_KEYS){ const w = String(b[k] || '').trim().toLowerCase(); if(!w || /hidden|unclear|unsure/.test(w)) continue; const n = CMP_LEVEL(w); seen[p.name] = Math.max(seen[p.name] || 0, Math.abs(n)); if(n) diff.push({name:p.name, k, n}); } }
  return {diff, seen};
}
const groupFix = diff => diff.map(d => `${d.name}'s ${d.k} must match her or his own body image, clearly ${{bust:['larger', 'smaller'], build:['heavier', 'slimmer'], hips:['wider', 'narrower']}[d.k][d.n < 0 ? 0 : 1]} than in the previous attempt.`).join(' ');
// aceeași poză, pe trei porțiuni care se suprapun, fiecare mărită; pătratele fețelor revin la coordonatele pozei întregi
async function facesUpClose(blob){
  const u = URL.createObjectURL(blob), out = [];
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, side = Math.min(W, H, Math.max(W, H) * .5), wide = W >= H, n = 3;
    for(let i = 0; i < n; i++){
      const x = wide ? (W - side) * i / (n - 1) : 0, y = wide ? 0 : (H - side) * i / (n - 1), w = wide ? side : W, h = wide ? H : side, k = Math.min(2.5, 1216 / Math.max(w, h));
      const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext('2d').drawImage(im, x, y, w, h, 0, 0, cv.width, cv.height);
      for(const f of await faceDescs(await new Promise(r => cv.toBlob(r, 'image/jpeg', .94)))) if(f && f.d && f.box) out.push({...f, box:{x:x + f.box.x / k, y:y + f.box.y / k, w:f.box.w / k, h:f.box.h / k}});
    }
  } finally { URL.revokeObjectURL(u); }
  return out;
}
// fiecare față din poză, împerecheată cu persoana ei (cea mai bună potrivire întâi)
async function groupFaces(blob, people){
  const got = (await faceDescs(blob).catch(e => (jErr(e,'groupFaces'),[]))).filter(f => f && f.d && f.box);
  if(got.length < people.length) for(const f of await facesUpClose(blob).catch(e => (jErr(e,'groupFaces'),[]))){   // fețe mici în cadru larg
    const c = b => [b.x + b.w / 2, b.y + b.h / 2]; if(!got.some(g => { const [x, y] = c(g.box), [u, v] = c(f.box); return Math.hypot(x - u, y - v) < Math.max(g.box.w, f.box.w) * .6; })) got.push(f);
  }
  const refs = await Promise.all(people.map(c => refDescs(c).catch(e => (jErr(e,'groupFaces'),[]))));
  const pairs = []; got.forEach((f, i) => refs.forEach((R, k) => { const L = R.filter(r => r.length === f.d.length); if(L.length) pairs.push({i, k, d:Math.min(...L.map(r => fdist(f.d, r)))}); }));
  pairs.sort((a, b) => a.d - b.d); const out = people.map(() => null), used = new Set();
  for(const p of pairs) if(!out[p.k] && !used.has(p.i)){ out[p.k] = {d:p.d, box:got[p.i].box}; used.add(p.i); }
  return {n:got.length, f:out};
}
async function groupFaceFix(blob, people, shot, signal, pay){
  let F = await groupFaces(blob, people); const tried = new Set();
  for(let r = 0; r < 2 && fixBudget(); r++){
    const i = F.f.map((x, k) => ({x, k})).filter(o => o.x && o.x.d > FACE_RET && !tried.has(o.k)).sort((a, b) => b.x.d - a.x.d)[0]?.k; if(i == null) break;
    tried.add(i); if(signal) pstage(signal, `✨ Potrivește fața lui ${people[i].name}`, 90);
    try{
      const b = F.f[i].box; facePickFor.set(blob, [b.x + b.w / 2, b.y + b.h / 2]);
      const y = await facePass(people[i], blob, signal, rwFor('ancorat') ? 'ancorat' : 'eco', shot, 'retus'); if(!y) continue; pay();
      const G = await groupFaces(y, people);
      if(G.f[i] && G.f[i].d < F.f[i].d - .01 && F.f.every((x, k) => k === i || !x || G.f[k] && G.f[k].d <= x.d + .03)){ blob = y; F = G; }
    }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'groupFaceFix'); }
  }
  return {blob, F};
}
// poza cu mai multe personaje, cu verificare și cu măsurătorile puse în dreptul fiecăruia
async function checkedTogether(people, shot, signal, by, tag, o = {}){
  const list = people.filter(c => c.photo).map(c => ({name:c.name, c}));
  const r = await anatomyGuard(fix => photoTogether(people, shot, signal, by, tag, fix), {shot, people:people.length, signal, cid:by.id, group:list, ...o});
  r.warn = r.warn || {}; if(r.groupFar?.length) r.warn.lookWarn = r.groupFar;
  groupLog(r, tag); return r;
}

/* ── jurnalul pozelor reale ── */
// o linie pentru poza publicată; încercările aruncate nu rămân în statistică
function fidKeep(c, x, tried){
  if(!c || charById(c.id) !== c || !x || typeof x !== 'object' || x instanceof Blob) return;
  for(const y of tried) if(y && y.fidE && y.fidE !== x.fidE && c.fid) c.fid = c.fid.filter(e => e !== y.fidE);
  const e = x.fidE || fidLog(c, x, {kind:x.logKind || 'chat'}); if(!e) return; x.fidE = e;
  if(x.fd != null) e.fd = r3n(x.fd);
  if(x.bodyCmp != null) e.bc = x.bodyCmp; else delete e.bc;
  if(x.faceFar != null || x.bodyFar?.length || x.faceSoft?.length) e.w = 1; else delete e.w;
  saveChars();
}
function groupLog(r, kind = 'grup'){
  for(const {c, d} of r.fds || []){ if(!c || charById(c.id) !== c) continue; const bc = r.groupCmp?.[c.name]; if(d == null && bc == null) continue;
    const e = fidLog(c, {fd:d}, {kind}); if(e){ if(bc != null) e.bc = bc; if(d != null && d > idMax(c) || bc) e.w = 1; } }
}
/* nota din pozele reale: ultimele 30 de poze publicate. 60% fața, 25% corpul (comparat cu al lui), 15% câte au ieșit fără semn. */
const REAL_MIN = 3, REAL_LAST = 30;
function realScore(c){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo') return null;
  const all = (c.fid || []).filter(e => e.k !== 'etalon' && !e.rej && (e.fd != null || e.bc != null || e.bd != null)).slice(-REAL_LAST), arc = all.filter(e => e.j === 'a' && e.fd != null);
  const F = (arc.length >= REAL_MIN ? arc : all.filter(e => e.fd != null)).map(e => idPct(e.fd)), B = all.filter(e => e.bc != null || e.bd != null).map(e => e.bc != null ? [100, 65, 30][Math.min(2, e.bc)] : bodyPct(e.bd));
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length; if(F.length < REAL_MIN) return {n:null, left:REAL_MIN - F.length, all:all.length};
  const ok = all.filter(e => !e.w && e.fw == null && e.bw == null && !(e.lk && e.lk.bad)).length / all.length * 100;
  const P = [['fața', avg(F), 60, F.length], ...(B.length >= REAL_MIN ? [['corpul', avg(B), 25, B.length]] : []), ['poze fără semn', ok, 15, all.length]], W = P.reduce((a, p) => a + p[2], 0);
  return {n:Math.round(P.reduce((a, p) => a + p[1] * p[2], 0) / W), all:all.length, parts:P.map(([l, v, w, n]) => ({l, v:Math.round(v), w, n}))};
}
