// Taifas — creatorul și editorul de personaje (parte din aplicație; se încarcă după app-apel.js)
/* ═════════ 🧍 9.24–9.25: personajul din descriere: poza întreagă, din cap până-n picioare ═════════
   9.25 (rafinat): (1) descriere liberă + zone în română, editabile (vârstă și gen, față, păr, corp, mâini și detalii, ținută,
   încălțăminte, poziție, loc, lumină), cu „✨ Îmbogățește pe zone”; corpul are selectori (înălțime, constituție, umeri, bust
   mărime și formă, talie, abdomen, șolduri, fese, picioare, brațe, ten) + text liber; (2) zonele se traduc o dată în prompt
   englez (doar afișat), refăcut doar când se schimbă ceva; (3) 4 variante, verificate în telefon (față, corp în cadru) și de
   Claude (mâini, degete, picioare: pornit implicit); „⏹ Oprește”; (4) după „Alege”: portretul de profil din poza întreagă,
   2 unghiuri automat (se poate opri), descrierea recitită; „🪄 Ajustează” și „🔁 Mai multe ca asta”, cu aceeași persoană.
   Poza întreagă stă separat (`c.photoFull`); `c.photo` rămâne portretul folosit de avatar, carduri, apel și pozele din chat.
   Motorul de poze din chat nu se schimbă. */
const CR_FRAMES = {
  full:{l:'🧍 Corp întreg', size:'832x1248', p:'Full-body photo: the whole person is visible from the top of the head down to the feet, both feet and shoes completely inside the frame with a little floor visible below them, both arms and both hands visible, vertical 2:3 framing, nothing cropped'},
  '34':{l:'Trei sferturi', size:'832x1248', p:'Three-quarter shot from the top of the head down to just below the knees, both arms and both hands visible, vertical framing'},
  portrait:{l:'Portret', size:'768x1024', p:'Head and shoulders portrait, the face large and sharp, looking at the camera'}};
const CR_HANDS = 'Natural, anatomically correct hands with exactly five fingers each, relaxed and clearly visible.';
const CR_MINOR = /\b([1-9]|1[0-7])\s*(de\s*)?ani\b|\b([1-9]|1[0-7])\s*(years?|yo)\b|\b(copil|copilă|copii|fetiț|băiețel|baietel|adolescent|minor[ăa]?\b|elev[ăa]? de liceu|liceană|liceana|școlăriț|scolarit|teen|child|kid\b|underage)/i;
// zonele descrierii (română); „corp” are și selectorii de mai jos
const CR_ZONES = [['gen', 'Vârstă și gen', 'ex. femeie, 28 de ani'], ['fata', 'Față', 'formă, ochi, sprâncene, nas, buze, ten, pistrui, alunițe, machiaj'], ['par', 'Păr', 'culoare, lungime, textură, coafură, breton'],
  ['corp', 'Corp: alte detalii', 'orice altceva despre corp'], ['maini', 'Mâini și detalii', 'unghii, inele, brățări, tatuaje și piercinguri (cu locul), ochelari'], ['tinuta', 'Ținută', 'haine, culori, accesorii'],
  ['incaltaminte', 'Încălțăminte', 'ex. sandale albe'], ['poza', 'Poziție', 'ex. în picioare, relaxată, o mână în buzunar'], ['loc', 'Loc', 'ex. o terasă la apus'], ['lumina', 'Lumină', 'ex. lumină caldă de apus']];
const CR_ZONE_PRESETS = {
  fata:['Machiaj natural','Machiaj retro','Smokey eyes','Ruj vișiniu','Pistrui vizibili','Privire directă, expresie jucăușă'],
  par:['Bob ondulat','Ondulații lejere','Coc relaxat','Bucle definite','Împletituri','Păr lung, dat pe un umăr'],
  maini:['Manichiură nude','Unghii vișinii','Inele minimaliste','Brățări discrete'],
  tinuta:['Costum croit','Rochie de seară','Rochie de satin','Rochie cu spatele gol','Top corset cu blazer','Lenjerie elegantă, pentru un personaj adult','Boudoir adult, halat de mătase'],
  incaltaminte:['Botine','Sandale cu barete','Pantofi cu toc','Balerini','Pantofi sport'],
  poza:['Portret peste umăr','În picioare, greutatea pe un picior','Așezat, postura relaxată','Sprijinit de un perete','Contact vizual, zâmbet discret'],
  loc:['Atelier foto','Cafenea retro','Balcon la apus','Interior cu perdele translucide'],
  lumina:['Fereastră laterală','Clarobscur de studio','Lumină caldă, difuză','Lumină de contur','Neon discret']
};
const CR_BODY = [['build', 'Constituție', ['slabă', 'suplă', 'atletică', 'medie', 'curbilinie', 'plinuță', 'plină', 'musculoasă']], ['figure', 'Forma corpului', ['clepsidră', 'pară', 'măr', 'dreptunghi', 'triunghi inversat']], ['tone', 'Tonus', ['moale', 'normal', 'tonifiat', 'definit']], ['shoulders', 'Umeri', ['înguști', 'medii', 'lați']],
  ['neck', 'Gât', ['scurt', 'mediu', 'lung']], ['posture', 'Postură', ['dreaptă', 'relaxată']], ['torsoLen', 'Trunchi: lungime', ['scurt', 'mediu', 'lung']],
  ['bust', 'Bust / piept: mărime', ['plat', 'mic', 'mediu', 'plin', 'mare', 'foarte mare']], ['bustShape', 'Bust: formă', ['rotund', 'natural, în formă de lacrimă', 'ridicat, ferm', 'ușor lăsat', 'depărtat', 'apropiat']],
  ['waist', 'Talie', ['foarte îngustă', 'îngustă', 'medie', 'lată']], ['belly', 'Abdomen', ['plat', 'tonifiat', 'ușor rotunjit', 'rotunjit']], ['back', 'Spate', ['drept', 'ușor arcuit', 'arcuit']], ['hips', 'Șolduri', ['înguste', 'medii', 'late', 'foarte late']],
  ['glutes', 'Fese', ['mici', 'medii', 'rotunde', 'pline']], ['legsLen', 'Picioare: lungime', ['lungi', 'medii', 'scurte']], ['legs', 'Picioare: formă', ['subțiri', 'tonifiate', 'pline', 'musculoase']], ['thighs', 'Coapse', ['subțiri', 'medii', 'pline', 'musculoase']], ['calves', 'Gambe', ['subțiri', 'medii', 'pline', 'musculoase']],
  ['arms', 'Brațe', ['subțiri', 'tonifiate', 'pline', 'musculoase']], ['hands', 'Mâini', ['mici, delicate', 'medii', 'mari']], ['skin', 'Tenul corpului', ['foarte deschis', 'deschis', 'măsliniu', 'bronzat', 'închis']]];
const CR_BODY_LBL = {figure:'formă', back:'spate', thighs:'coapse', calves:'gambe', hands:'mâini', tone:'tonus', neck:'gât', posture:'postură', torsoLen:'trunchi', build:'constituție', shoulders:'umeri', bust:'bust', bustShape:'formă bust', waist:'talie', belly:'abdomen', hips:'șolduri', glutes:'fese', legsLen:'picioare', legs:'picioare', arms:'brațe', skin:'ten'};
const CR_ADJ = [['👗 Altă ținută', 'altă ținută'], ['💇 Alt păr', 'altă coafură'], ['🪶 Mai suplă', 'corp mai suplu, cu proporții firești'], ['🍑 Mai plinuță', 'corp mai plin, cu proporții firești'], ['🏋️ Mai atletică', 'corp mai atletic, tonifiat'],
  ['⬆️ Bust mai mare', 'bust mai mare, natural'], ['⬇️ Bust mai mic', 'bust mai mic, natural'], ['📏 Mai înaltă', 'mai înaltă, cu proporții firești'], ['🕺 Altă poziție', 'altă poziție a corpului, la fel de naturală'], ['🏙️ Alt loc', 'alt loc în fundal'], ['😊 Zâmbet', 'un zâmbet cald, natural']];
const crModel = () => S.imgProv === 'runware' ? 'ancorat' : undefined;
const crStil = () => $('#edStil').value || 'photo';
// poza întreagă a unui personaj salvat, pe tot ecranul (cu „Față”); apoi portretul de profil
function viewFull(c){ if(!c || !c.photoFull) return; viewImg(c.photoFull, [c.photoFull, c.photo].filter(Boolean), null, {face:c.fullBox ? {[c.photoFull]:c.fullBox} : {}}); }
/* ── corpul: selectori + text ── */
function crBodyText(Z){
  const b = (Z && Z.body) || {}, p = [];
  if(+b.h) p.push(`înălțime ${(+b.h / 100).toFixed(2).replace('.', ',')} m`);
  for(const [k] of CR_BODY) if(b[k]) p.push(`${CR_BODY_LBL[k]} ${b[k]}`);
  const free = String((Z && Z.zones && Z.zones.corp) || '').trim(); if(free) p.push(free);
  return p.join('; ');
}
function crDrawBody(){   // 9.86: editorul de corp pe grupuri (același ca în „Modifică poza”)
  const box = $('#edBody'); if(!box || !ed || !ed.cr) return;
  bodyEdBind(box, ed.cr.z.body, null, crZoneChanged, 'edBodyH')();
}
function crBodyEvents(){}   // 9.86: evenimentele le leagă bodyEdBind
/* ── zonele ── */
const crEmptyZ = () => ({zones:Object.fromEntries(CR_ZONES.map(([k]) => [k, ''])), body:{h:0, ...Object.fromEntries(CR_BODY.map(([k]) => [k, '']))}});
const crHasZ = Z => !!Z && (Object.values(Z.zones).some(v => String(v).trim()) || Object.entries(Z.body).some(([k, v]) => k === 'h' ? +v : v));
function crDrawZones(){
  const box = $('#edZones'); if(!box || !ed || !ed.cr) return;
  box.innerHTML = CR_ZONES.map(([k, l, ph]) => k === 'corp'
    ? `<div class="crz body"><label>🧍 Corp</label><div id="edBody"></div><textarea data-z="corp" rows="2" placeholder="${esc(ph)}">${esc(ed.cr.z.zones.corp || '')}</textarea></div>`
    : `<div class="crz"><label>${esc(l)}</label>${CR_ZONE_PRESETS[k] ? `<select data-zone-preset="${k}" aria-label="Idei pentru ${esc(l)}"><option value="">Adaugă o idee</option>${CR_ZONE_PRESETS[k].map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select>` : ''}<textarea data-z="${k}" rows="${k === 'fata' || k === 'tinuta' ? 2 : 1}" placeholder="${esc(ph)}">${esc(ed.cr.z.zones[k] || '')}</textarea></div>`).join('');
  crDrawBody(); crBodyEvents();
  box.oninput = e => { const k = e.target.dataset && e.target.dataset.z; if(!k || !ed || !ed.cr) return; ed.cr.z.zones[k] = e.target.value; crZoneChanged(); };
  box.onchange = e => {
    const select = e.target.closest('[data-zone-preset]');
    if(!select?.value || !ed?.cr) return;
    const key = select.dataset.zonePreset, input = box.querySelector('[data-z="' + key + '"]');
    if(!input) return;
    input.value = [input.value.trim(),select.value].filter(Boolean).join(', ');
    ed.cr.z.zones[key] = input.value;
    select.value = '';
    crZoneChanged();
    storeStudioDraft();
  };
}
function crZoneChanged(){ if(ed && ed.cr) $('#edZoneHint').textContent = crHasZ(ed.cr.z) ? 'Se generează după zone. Schimbă orice zonă și apasă din nou „Generează”.' : ''; }
// 9.26: cereri JSON robuste pentru creator: dacă AI-ul răspunde fără JSON, se mai cere o dată, mai strict; un refuz e spus clar
async function crAskJSON(sys, text, max){
  let last = '';
  for(let k = 0; k < 2; k++){
    const meta = {};
    const out = await stream(sys, [{role:'user', text:k ? text + '\n\nIMPORTANT: răspunde DOAR cu obiectul JSON cerut, care începe cu { și se termină cu }, fără niciun alt text.' : text}], {max:k ? Math.round(max * 1.5) : max, aux:true, meta});
    if(meta.stop === 'refusal') throw Object.assign(new Error('AI-ul n-a vrut să prelucreze descrierea. Reformulează mai neutru și mai încearcă.'), {refusal:true});
    last = out;
    if(String(out).includes('{')){ try{ return parseJSON(out); }catch(e){ if(k) throw e; } }
  }
  throw new Error(/\b(nu pot|nu voi|can.?t|cannot|won.?t|unable)\b/i.test(last) ? 'AI-ul n-a vrut să prelucreze descrierea. Reformulează mai neutru și mai încearcă.' : 'AI-ul n-a răspuns cum trebuie de două ori. Mai încearcă.');
}
// JSON-ul de zone → zonele și butoanele de corp (doar valori exacte din liste)
function crZFrom(j){
  const Z = crEmptyZ();
  for(const [k] of CR_ZONES) Z.zones[k] = faraLiniute(String((j.zones || {})[k] || '').trim()).slice(0, 400);
  const jb = j.body || {};
  for(const [k, , opts] of CR_BODY){ const v = String(jb[k] || '').trim(); Z.body[k] = opts.includes(v) ? v : ''; }
  const h = Math.round(+jb.h || 0); Z.body.h = h >= 140 && h <= 205 ? Math.min(195, Math.max(145, h)) : 0;
  return Z;
}
// descrierea liberă → zone (română) + alegerile pentru corp; cu „îmbogățește”, completează și ce lipsește
async function crZones(ro, rich){
  const j = await crAskJSON('Organizezi descrieri de personaje pe zone, în română corectă. Răspunzi DOAR cu JSON valid.',
`Descrierea scrisă de utilizator:
"""${ro.slice(0, 2500)}"""
Împarte-o pe zone, păstrând EXACT tot ce a scris (nu contrazice nimic). ${rich ? 'Apoi completează zonele goale și adaugă detalii concrete, firești și coerente cu ce a scris (fără să schimbi ce a scris), ca descrierea să fie completă.' : 'Unde nu a scris nimic, lasă zona goală.'}
Personajul e întotdeauna adult (cel puțin 21 de ani).
Zone (text scurt, fiecare cel mult 35 de cuvinte): ${CR_ZONES.map(([k, l]) => `"${k}" = ${l}`).join('; ')}.
Pentru corp alege, dacă reiese din descriere${rich ? ' sau dacă ai completat' : ''}, câte o valoare EXACT din listele: ${CR_BODY.map(([k, l, o]) => `"${k}" (${l}): ${o.join(' | ')}`).join('; ')}; "h" = înălțimea în centimetri (0 dacă nu se știe). Ce nu intră în liste merge în zona "corp".
JSON: {"zones":{${CR_ZONES.map(([k]) => `"${k}":""`).join(',')}},"body":{"h":0${CR_BODY.map(([k]) => `,"${k}":""`).join('')}},"names":["3 prenume potrivite"]}`, 1800);
  const Z = crZFrom(j);
  if(!crHasZ(Z)) throw new Error('n-am putut înțelege descrierea; mai încearcă');
  return {Z, names:(Array.isArray(j.names) ? j.names : []).map(x => String(x).trim()).filter(x => x && x.length < 30).slice(0, 3)};
}
// 9.26: corpul ales pe butoane intră în prompt EXACT (fără traducere AI, care putea înmuia sau pierde detalii) și chiar după subiect
const CR_BODY_EN = {
  build:{'slabă':'very slim thin build', 'suplă':'slender build', 'atletică':'athletic toned build', 'medie':'average build', 'curbilinie':'curvy hourglass figure', 'plinuță':'soft chubby full-figured build', 'plină':'plus-size full-figured build', 'musculoasă':'muscular build'},
  shoulders:{'înguști':'narrow shoulders', 'medii':'average shoulders', 'lați':'broad shoulders'},
  figure:{'clepsidră':'hourglass body shape (bust and hips balanced, clearly defined waist)', 'pară':'pear-shaped body (hips wider than the shoulders)', 'măr':'apple-shaped body (fuller around the middle)', 'dreptunghi':'straight rectangular body shape (little waist definition)', 'triunghi inversat':'inverted-triangle body shape (shoulders wider than the hips)'},
  back:{'drept':'straight back', 'ușor arcuit':'a slight natural curve in the lower back', 'arcuit':'a pronounced curve in the lower back'},
  thighs:{'subțiri':'slim thighs', 'medii':'average thighs', 'pline':'full thick thighs', 'musculoase':'muscular thighs'},
  calves:{'subțiri':'slim calves', 'medii':'average calves', 'pline':'full calves', 'musculoase':'muscular calves'},
  hands:{'mici, delicate':'small delicate hands with slender fingers', 'medii':'average hands', 'mari':'large hands'},
  tone:{'moale':'soft body with little muscle definition', 'normal':'normal muscle tone', 'tonifiat':'toned body', 'definit':'clearly defined muscles'},
  neck:{'scurt':'short neck', 'mediu':'average neck', 'lung':'long slender neck'}, posture:{'dreaptă':'upright straight posture', 'relaxată':'relaxed natural posture'},
  torsoLen:{'scurt':'short torso', 'mediu':'average torso length', 'lung':'long torso'},
  bust:{'plat':'flat chest', 'mic':'small bust', 'mediu':'medium bust', 'plin':'full bust', 'mare':'large bust', 'foarte mare':'very large bust'},
  bustShape:{'rotund':'round bust shape', 'natural, în formă de lacrimă':'natural teardrop-shaped bust', 'ridicat, ferm':'high firm bust', 'ușor lăsat':'naturally slightly sagging bust', 'depărtat':'wide-set bust', 'apropiat':'close-set bust'},
  waist:{'foarte îngustă':'very narrow waist', 'îngustă':'narrow waist', 'medie':'average waist', 'lată':'wide waist'},
  belly:{'plat':'flat stomach', 'tonifiat':'toned stomach', 'ușor rotunjit':'slightly soft rounded belly', 'rotunjit':'rounded belly'},
  hips:{'înguste':'narrow hips', 'medii':'average hips', 'late':'wide hips', 'foarte late':'very wide hips'},
  glutes:{'mici':'small buttocks', 'medii':'average buttocks', 'rotunde':'round buttocks', 'pline':'full buttocks'},
  legsLen:{'lungi':'long legs', 'medii':'average-length legs', 'scurte':'short legs'},
  legs:{'subțiri':'slim legs', 'tonifiate':'toned legs', 'pline':'full thighs and legs', 'musculoase':'muscular legs'},
  arms:{'subțiri':'slim arms', 'tonifiate':'toned arms', 'pline':'soft full arms', 'musculoase':'muscular arms'},
  skin:{'foarte deschis':'very fair skin', 'deschis':'fair skin', 'măsliniu':'olive skin', 'bronzat':'tanned skin', 'închis':'dark skin'}};
function crBodyEn(Z){
  const b = (Z && Z.body) || {}, p = [];
  if(+b.h) p.push(`${+b.h} cm tall${+b.h < 158 ? ' (petite)' : +b.h > 178 ? ' (tall)' : ''}`);
  for(const [k] of CR_BODY) if(b[k] && CR_BODY_EN[k] && CR_BODY_EN[k][b[k]]) p.push(CR_BODY_EN[k][b[k]]);
  return p.join(', ');
}
// 9.26: fețe diferite între variante: unde nu ai descris fața, fiecare variantă primește alte trăsături (altfel generatorul
// cade pe aceeași față „generică” la fiecare generare); ce ai scris tu despre față rămâne neatins
const CR_FACEMIX = [
  [/(oval|rotund|pătrat|patrat|alungit|inimă|inima|formă|forma)\s*(a\s*)?(feței|fetei|față|fata)?|față (ovală|rotundă|pătrată|alungită)|fata (ovala|rotunda|patrata)/i, ['an oval face', 'a heart-shaped face', 'a round soft face', 'a square face with a defined jaw', 'a long narrow face', 'a diamond-shaped face with high cheekbones']],
  [/ochi/i, ['almond-shaped eyes', 'large round eyes', 'slightly hooded eyes', 'upturned cat-like eyes', 'deep-set eyes', 'wide-set eyes']],
  [/\bnas/i, ['a small straight nose', 'a button nose', 'a slightly aquiline nose', 'a wide soft nose', 'a long straight nose', 'a nose with a slight bump']],
  [/buz/i, ['full lips', 'thin lips', 'a wide mouth', 'cupid\'s-bow lips', 'a small mouth with a full lower lip']],
  [/(pistrui|aluni|gropi|sprâncen|sprancen|pomeți|pometi)/i, ['high cheekbones', 'soft rounded cheeks', 'light freckles across the nose', 'a small beauty mark', 'thick natural eyebrows', 'dimples when smiling', 'a slightly crooked smile']]];
function crFaceMix(Z){
  const txt = [$('#edPrompt').value, Z && Z.zones && Z.zones.fata].join(' '), out = [];
  for(const [re, opts] of CR_FACEMIX) if(!re.test(txt)) out.push(opts[Math.floor(Math.random() * opts.length)]);
  return out.length ? `Distinctive facial features: ${out.join(', ')}. A unique, real-looking individual, not a generic model face.` : '';
}
// zonele (sau, fără zone, descrierea liberă) → descrierea în engleză; corpul ales pe butoane se adaugă exact
async function crEnFrom(Z, ro){
  const zon = Object.entries(Z.zones).filter(([, v]) => String(v).trim());
  const notes = zon.length ? zon.map(([k, v]) => `${k}: ${v}`).join('\n') : `free description: ${String(ro || '').slice(0, 2500)}`;
  const j = await crAskJSON('You translate character appearance notes into a precise English prompt for a photo generator. Answer with JSON only.',
`Notes (Romanian):
${notes}
Translate faithfully into concise, neutral English, keeping every detail. The person is always a clearly adult person (21 or older). Leave a field empty if the notes say nothing about it.
JSON: {"subject":"gender and apparent age, skin tone","face":"","hair":"","body":"","hands":"","outfit":"","shoes":"","pose":"","place":"","light":""}`, 900);
  const P = {}; for(const k of ['subject', 'face', 'hair', 'body', 'hands', 'outfit', 'shoes', 'pose', 'place', 'light']) P[k] = String(j[k] || '').trim().replace(/[.\s]+$/, '');
  if(!P.subject && !P.face && !P.body && !P.hair) throw new Error('n-am putut pregăti promptul; mai încearcă');
  return P;
}
// 9.29: compunerea promptului din părțile traduse + corpul exact de pe butoane (fără altă cerere la AI când se schimbă doar corpul)
function crCompose(P, Z){
  const f = k => P[k] || '', be = crBodyEn(Z), body = [be, f('body')].filter(Boolean).join(', ');
  return [f('subject') && `${f('subject')}.`, body && `Body: ${body}.`, f('face') && `Face: ${f('face')}.`, f('hair') && `Hair: ${f('hair')}.`, f('hands') && `Hands: ${f('hands')}.`,
    f('outfit') && `Outfit: ${f('outfit')}.`, f('shoes') && `Shoes: ${f('shoes')}.`, `Pose: ${f('pose') || 'natural relaxed standing pose'}.`, f('place') && `Setting: ${f('place')}.`, f('light') && `Light: ${f('light')}.`].filter(Boolean).join(' ');
}
const crTextKey = () => JSON.stringify([$('#edPrompt').value.trim(), ed.cr.z.zones]);
const crAllText = () => [$('#edPrompt').value, ...Object.values(ed.cr.z.zones)].join(' ');
const crKey = () => JSON.stringify([$('#edPrompt').value.trim(), ed.cr.z]);
const crPrompt = (en, frame, mix) => `${stilLead(crStil())}${stilFrame(crStil(), CR_FRAMES[frame].p)}. ${en}${mix ? ' ' + (STIL_LEAD[crStil()] ? mix.replace('real-looking ', '') : mix) : ''} ${frame === 'portrait' ? '' : CR_HANDS + ' '}${STIL_TAG[crStil()]}`;
function crInit(c){
  const Z = c && c.appZones && c.appZones.zones ? {zones:{...crEmptyZ().zones, ...c.appZones.zones}, body:{...crEmptyZ().body, ...c.appZones.body}} : crEmptyZ();
  ed.cr = {frame:(c && c.frame) || 'full', vars:[], chosen:-1, run:0, busy:false, z:Z, en:(c && c.appEn) || '', enFor:'', manual:false, parts:null, partsFor:''};
  $('#edPrompt').value = (c && c.appPrompt) || ''; $('#edPromptEn').value = ed.cr.en;
  if(c && c.appEn){ ed.cr.enFor = crKey(); ed.cr.manual = !!c.appEnManual; }
  $('#edZonesWrap').open = crHasZ(Z);
  crDrawFrame(); crStyleSync(); crDrawZones(); crZoneChanged(); crRender(); crBusyUI(false);
  $('#edCrea').hidden = S.imgProv === 'none'; $('#edCreaOff').hidden = S.imgProv !== 'none';
  $('#edFullNow').hidden = !(c && c.photoFull); $('#edAngleView').innerHTML = '';
}
function crDrawFrame(){ $$('#edFrame button').forEach(b => b.classList.toggle('on', b.dataset.v === ed.cr.frame)); }
function crStyleSync(){ const v = crStil(); $$('#edStyle button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); $$('#edLookPresets button').forEach(b => b.classList.toggle('on', b.dataset.look === v)); }   // 9.79: și presetările de sus
function crBusyUI(on){ $('#edGen1').hidden = $('#edGen4').hidden = !!on; $('#edStop').hidden = !on; $('#edEnrich').disabled = !!on; const g = $('#edAdjGo'); if(g) g.disabled = !!on; const m = $('#edMore'); if(m) m.disabled = !!on; }
// rulare cu „⏹ Oprește”: un AbortController pe tot lotul
async function crRun(label, fn){
  const E = ed, R = ed && ed.cr; if(!R || R.busy) return;
  R.busy = true; R.ac = new AbortController(); crBusyUI(true);
  try{ await fn(E, R, R.ac.signal); }
  catch(e){ if(ed === E) setEdStatus(e.name === 'AbortError' ? '⏹ Oprit.' : label + ' n-a mers: ' + esc(e.message), e.name === 'AbortError' ? '' : 'err'); }
  finally{ if(ed === E){ const stopped = R.ac && R.ac.signal.aborted; R.busy = false; R.ac = null; const chosen = R.vars[R.chosen]; R.vars = R.vars.filter(v => !v.stopped); if(R.chosen >= 0) R.chosen = chosen?.keep && R.vars.includes(chosen) ? R.vars.indexOf(chosen) : R.vars.findIndex(v => v.keep); crBusyUI(false); crRender(); if(stopped) setEdStatus('⏹ Oprit. Variantele neterminate n-au mai fost generate.'); } }
}
function crStop(){ const R = ed && ed.cr; if(R && R.ac){ R.ac.abort(); R.vars.forEach(v => { if(v.st === 'gen') v.stopped = true; }); setEdStatus('⏹ Opresc…'); } }
function crGuard(){
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări → Poze.'); return false; }
  if(!aiReady()){ toast('Adaugă cheia Anthropic în Setări.'); return false; }
  if(CR_MINOR.test(crAllText())){ setEdStatus('Personajele din Taifas sunt adulte. Scrie o vârstă de cel puțin 18 ani.', 'err'); return false; }
  return true;
}
// „✨ Îmbogățește pe zone”
function crEnrich(){
  const ro = $('#edPrompt').value.trim();
  if(ro.length < 4){ toast('Scrie întâi câteva cuvinte despre cum arată.'); $('#edPrompt').focus(); return; }
  if(!crGuard()) return;
  crRun('Îmbogățirea', async (E, R) => {
    setEdStatus('<span class="spin"></span> Scriu descrierea completă, pe zone…');
    const t = await crZones(ro, true); if(ed !== E) return;
    R.z = t.Z; crDrawZones(); crZoneChanged(); $('#edZonesWrap').open = true;
    if(!$('#edName').value.trim() && t.names.length){ $('#edName').value = t.names[0]; $('#edTitle').textContent = t.names[0]; drawNames(t.names); }
    if(CR_MINOR.test(crAllText())){ setEdStatus('Personajele din Taifas sunt adulte. Corectează vârsta.', 'err'); return; }
    setEdStatus('✓ Descrierea e pe zone. Corectează orice (și corpul), apoi „Generează”.', 'ok');
  });
}
function crGenerate(count = 4){
  const n = count === 1 ? 1 : 4;
  if(!crGuard()) return;
  const ro = $('#edPrompt').value.trim(), manual = ed.cr.manual && $('#edPromptEn').value.trim();
  if(!crHasZ(ed.cr.z) && ro.length < 8 && !manual){ toast('Scrie întâi cum arată (câteva detalii) sau completează zonele.'); $('#edPrompt').focus(); return; }
  crRun('Generarea', async (E, R, signal) => {
    // 9.26: promptul englez scris de tine se folosește exact; se reface doar dacă schimbi descrierea sau zonele după ce l-ai scris
    const key = crKey();
    if(R.manual && key !== R.enFor){ R.manual = false; toast('Ai schimbat descrierea: promptul în engleză s-a refăcut din ea.', 3500); }
    if(R.manual) R.en = $('#edPromptEn').value.trim();
    else if(key !== R.enFor || !R.en){
      // 9.29: textul (descriere, zone) se traduce doar când se schimbă; corpul se recompune local
      const tk = crTextKey();
      if(!R.parts || R.partsFor !== tk){ setEdStatus('<span class="spin"></span> Pregătesc promptul…'); R.parts = await crEnFrom(R.z, ro); R.partsFor = tk; if(ed !== E) return; }
      R.en = crCompose(R.parts, R.z); R.enFor = key; $('#edPromptEn').value = R.en;
    }
    if(CR_MINOR.test(R.en)){ setEdStatus('Personajele din Taifas sunt adulte. Corectează vârsta.', 'err'); return; }
    const frame = R.frame, FR = CR_FRAMES[frame], model = crModel(n, FR.size), run = ++R.run;
    for(const v of R.vars) if(!v.keep && v.url) URL.revokeObjectURL(v.url);
    R.vars = R.vars.filter(v => v.keep);
    const fresh = Array.from({length:n}, () => ({id:uid(), st:'gen', frame, prompt:crPrompt(R.en, frame, R.manual ? '' : crFaceMix(R.z)), kind:'nou'}));
    R.vars = fresh.concat(R.vars); R.chosen = R.vars.findIndex(v => v.keep); crRender();
    setEdStatus(`<span class="spin"></span> Generez ${n === 1 ? 'o variantă' : '4 variante'} (${model === 'ancorat' ? 'Fidel · 9B' : 'Eco'})…`);
    await Promise.allSettled(fresh.map(v => crMake(E, run, v, () => genImage(v.prompt, null, signal, null, {model, size:FR.size, quiet:true, why:'profil'}))));
    if(signal.aborted) return;
    await crAfterBatch(E, fresh);
  });
}
// o variantă: generează, păstrează, verifică
async function crMake(E, run, v, gen){
  try{
    let b = await gen();
    try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'crMake');}
    addUsage(E.id, imgPrice(), 'img', null, 'creare');
    if(ed !== E || E.cr.run !== run || v.stopped || E.cr.ac?.signal.aborted) return;
    v.blob = b; v.url = URL.createObjectURL(b); v.st = 'ok'; crRender();
    const check = await crCheck(v);
    if(ed !== E || E.cr.run !== run) return;
    v.chk = check; v.note = crNote(v); crRender();
  }catch(e){ v.st = 'err'; v.err = e.name === 'AbortError' ? 'oprit' : e.message; if(e.name === 'AbortError') v.stopped = true; if(ed === E) crRender(); }
}
async function crAfterBatch(E, list){
  const R = E.cr, ok = list.filter(v => v.st === 'ok');
  if(!ok.length){ setEdStatus('Nicio variantă n-a ieșit: ' + esc((list.find(v => v.err) || {}).err || 'eroare'), 'err'); return; }
  if(S.crHands !== 'off' && aiReady()) await crHands(E, ok);
  if(ed !== E) return;
  // 9.28: recomandarea = cea mai apropiată de descriere (nota lui Claude cântărește cel mai mult), apoi verificările din telefon;
  //       la egalitate nu se mai alege implicit prima (stânga sus): fără ⭐ dacă nu e una clar mai bună
  ok.forEach(v => v.note = crNote(v));   // 11.6 (F3): nota 0–100
  const sorted = ok.slice().sort((x, y) => (y.note ?? -1) - (x.note ?? -1) || ((y.chk && y.chk.match) || 0) - ((x.chk && x.chk.match) || 0));
  R.vars.forEach(v => v.best = false);
  const best = sorted[0], sec = sorted[1];
  const tie = !!(best && sec && (sec.note ?? -1) === (best.note ?? -1) && ((sec.chk && sec.chk.match) || 0) === ((best.chk && best.chk.match) || 0));   // 14.6
  if(best && best.note != null && !tie) best.best = true;
  crRender();
  setEdStatus(`✓ ${ok.length} ${ok.length === 1 ? 'variantă gata' : 'variante gata'}${best && best.best ? `. ⭐ = nota cea mai bună (${best.note}/100)` : ''}. Alege varianta pe care vrei să o folosești.`, 'ok');

}
// verificarea din telefon (fără cost): o singură persoană, fața clară, corpul în cadru după încadrarea cerută
async function crCheck(v){
  const out = {faces:0, box:null, d:null, miss:[], score:0};
  try{
    const fs = await faceDescs(v.blob);
    out.faces = fs.length;
    if(fs.length){ const f = fs.sort((a, b) => b.a - a.a)[0]; out.box = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}; out.d = f.d; out.fw = f.box.w; }
  }catch(e){jErr(e,'crCheck'); out.faceErr = true; }
  if(!out.faceErr){
    if(!out.faces) out.miss.push('fața nu se vede clar'); else { out.score += 3; if(out.faces > 1) out.miss.push('mai multe persoane'); else out.score += 1; }
    if(out.box && out.box.y < .004) out.miss.push('capul e tăiat sus');
  }
  if(v.frame !== 'portrait'){
    try{
      const im = await loadImgEl(v.url), kp = await crPose(im), H = im.naturalHeight, W = im.naturalWidth;
      if(kp){
        const vis = i => kp[i] && kp[i][2] >= .3 && kp[i][1] < H * .985 && kp[i][1] > 0 && kp[i][0] > 0 && kp[i][0] < W;
        const wr = [9, 10].filter(vis).length, kn = [13, 14].filter(vis).length, an = [15, 16].filter(vis).length;
        out.pose = {wr, kn, an};
        out.score += wr + kn * .5;
        if(wr < 2) out.miss.push(wr ? 'o mână nu se vede' : 'mâinile nu se văd');
        if(v.frame === 'full'){ out.score += an * 1.5; if(an < 2) out.miss.push(an ? 'un picior e tăiat' : 'fără picioare'); }
        else if(kn < 2) out.miss.push('tăiată deasupra genunchilor');
      }
    }catch(e){jErr(e,'crCheck'); out.poseErr = true; }
  }
  return out;
}
// MoveNet pe poza încadrată într-un pătrat (fără deformare): coordonatele se întorc în pixelii pozei
async function crPose(im){ await tfWarm(['pose']); return tfRun('poziția', () => crPose0(im), TF_TO.pose); }   // 10.8; 17.33
async function crPose0(im){
  const {tf, m} = firW ? {} : await poseModel(), W = im.naturalWidth, H = im.naturalHeight, Sq = Math.max(W, H), ox = (Sq - W) / 2, oy = (Sq - H) / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = 384; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 384, 384);
  g.drawImage(im, ox * 384 / Sq, oy * 384 / Sq, W * 384 / Sq, H * 384 / Sq);
  let a; if(firW) a = await firAsk('pose', {px:g.getImageData(0, 0, 384, 384)});
  else { const kp = tf.tidy(() => m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(cv), [192, 192]).toInt().expandDims(0))); a = (await kp.array())[0][0]; kp.dispose(); }
  return a.map(([y, x, sc]) => [x * Sq - ox, y * Sq - oy, sc]);
}
// Claude se uită la mâini, degete și picioare (o singură cerere pentru tot lotul; pornit implicit)
async function crHands(E, list){
  try{
    setEdStatus('<span class="spin"></span> Compar variantele cu descrierea și verific mâinile…');
    const imgs = []; for(const v of list) imgs.push(await blobToB64(await toJpeg(v.blob, 768, .85)));
    // 9.28: și cât de bine se potrivește fiecare variantă cu ce ai cerut (aceeași cerere, fără cost în plus)
    const R = E.cr, ro = $('#edPrompt').value.trim(), want = (list[0] && list[0].want) || '';
    const desc = [ro && 'User description (Romanian): ' + ro.slice(0, 1200), R && crHasZ(R.z) ? 'Details by zone (Romanian): ' + Object.entries(R.z.zones).filter(([, x]) => String(x).trim()).map(([k, x]) => k + ': ' + x).join('; ') + (crBodyText(R.z) ? '; corp: ' + crBodyText(R.z) : '') : '', R && R.en ? 'Prompt (English): ' + R.en.slice(0, 1500) : '', want && 'Requested change for these variants: ' + want].filter(Boolean).join('\n');
    const j = await stream('You inspect generated photos: how well each matches the requested description, and anatomy errors. Be strict and discriminating: the scores must reflect real differences between the images. Answer with JSON only.', [{role:'user', images:imgs, text:
`There are ${imgs.length} images, in order.
${desc || '(no description)'}
For each image: "match" = 0-10, how faithfully it matches the description (age, gender, face, hair color and style, body type and proportions, outfit, shoes, place, light; the requested change if any); "miss" = the most important thing that differs from the description, max 8 words, in Romanian ("" if nothing); then check the hands and fingers (count, shape, fused or extra fingers) and the feet.
JSON array, one item per image, in order: [{"match":0,"miss":"","hands":"ok|bad|hidden","feet":"ok|bad|hidden"}]`}], {max:700, aux:true, cid:E.id});
    const a = j.indexOf('['), b = j.lastIndexOf(']'), arr = JSON.parse(j.slice(a, b + 1));
    list.forEach((v, i) => { const x = arr[i] || {}; if(!v.chk) return; v.chk.hands = x.hands;
      const m = Math.round(+x.match); if(Number.isFinite(m) && m >= 0 && m <= 10) v.chk.match = m;
      v.chk.missDesc = faraLiniute(String(x.miss || x.note || '').trim()).slice(0, 70);
      if(x.hands === 'bad'){ v.chk.miss.push('mâini greșite'); v.chk.score -= 3; } else if(x.hands === 'ok') v.chk.score += 1;
      if(x.feet === 'bad'){ v.chk.miss.push('picioare greșite'); v.chk.score -= 2; } });
  }catch(e){jErr(e,'crHands'); /* dacă nu merge, rămân verificările din telefon */ }

}
function crBadge(v){
  if(v.st === 'gen') return '<span class="crb wait"><span class="spin"></span></span>';
  if(v.st === 'err') return `<span class="crb bad">⚠️ ${esc((v.err || 'eroare').slice(0, 40))}</span>`;
  const k = v.chk; if(!k) return '<span class="crb wait">verific…</span>';
  const same = v.fixing ? '<span class="crb">✨ potrivesc fața…</span>' : v.sameD != null ? (v.sameD < .5 ? `<span class="crb ok">👤 aceeași față${v.fixed ? ' ✨' : ''}</span>` : '<span class="crb bad">👤 altă față</span>') : '';
  const mt = k.match != null ? `<span class="crb ${k.match >= 8 ? 'ok' : k.match <= 5 ? 'bad' : ''}" title="${esc(k.missDesc || '')}">🎯 ${k.match}/10${k.missDesc && k.match < 9 ? ' · ' + esc(k.missDesc) : ''}</span>` : '';   // 9.28: cât se potrivește cu descrierea
  return (v.best ? '<span class="crb star">⭐ recomandată</span>' : '') + (v.note != null ? `<span class="crb ${v.note >= 80 ? 'ok' : v.note < 55 ? 'bad' : ''}">📊 ${v.note}/100</span>` : '') + mt + (k.miss.length ? `<span class="crb bad">⚠️ ${esc(k.miss.slice(0, 2).join(', '))}</span>` : `<span class="crb ok">✓ ${v.frame === 'full' ? 'corp întreg' : v.frame === '34' ? 'trei sferturi' : 'portret'}</span>`) + same;

}
const CR_KIND = {aj:'🪄', mai:'🔁', own:'📷 Poza ta'};
function crRender(){
  const box = $('#edVars'); if(!box || !ed || !ed.cr) return;
  const R = ed.cr;
  box.innerHTML = R.vars.map((v, i) => `<figure class="crv${i === R.chosen ? ' on' : ''}${v.st === 'ok' ? '' : ' ' + v.st}" data-i="${i}">
      ${v.url ? `<img src="${v.url}" alt="" data-cv="${i}">` : '<div class="crph"></div>'}
      <figcaption>${CR_KIND[v.kind] ? `<span class="crb">${CR_KIND[v.kind]}</span>` : ''}${crBadge(v)}</figcaption>
      ${v.st === 'ok' && !v.fixing ? `<button type="button" class="btn sm${i === R.chosen ? ' pri' : ''}" data-ch="${i}">${i === R.chosen ? '✓ Aleasă' : 'Alege'}</button>` : ''}</figure>`).join('');
  $('#edChosen').hidden = R.chosen < 0 || !R.vars[R.chosen] || R.vars[R.chosen].st !== 'ok';
}
function crView(i){
  const R = ed.cr, list = R.vars.filter(v => v.url), v = R.vars[i]; if(!v || !v.url) return;
  const face = {}; for(const x of list) if(x.chk && x.chk.box) face[x.url] = x.chk.box;
  viewImg(v.url, list.map(x => x.url), null, {face});
}
/* ───────── 9.34: 📷 personajele cu poza ta (urcată, nu generată) ─────────
   (1) „🔎 Citește poza pe zone”: poza ta e citită pe zonele creatorului și pe butoanele de corp (doar ce se vede), le corectezi;
       la salvare intră în „Cum arată, pentru poze” (corpul întâi) și în pozele din chat, ca la creator. Se face singur la urcare.
   (2) „🪄 Ajustează corpul pe poza ta”: poza ta devine varianta aleasă din creator (📷), iar „Ajustează” face variante cu fața ta
       și corpul schimbat. Varianta aleasă devine poza întreagă (reperul de corp din 9.32); poza ta rămâne poza de profil. */
const ownMode = () => !!(ed && (ed.photoBlob ? !ed.aiPortrait : (ed.photoKey && !(charById(ed.id) || {}).aiPortrait)));
function ownSync(){
  const box = $('#edOwn'); if(!box || !ed) return; setTimeout(edIdCard, 0);
  const on = ownMode(); box.hidden = !on;
  $('#edOwnAdj').hidden = S.imgProv === 'none';
  const zw = $('#edZonesWrap');
  if(on && zw.parentElement.id !== 'edOwnSlot') $('#edOwnSlot').appendChild(zw);
  else if(!on && zw.parentElement.id === 'edOwnSlot') $('#edZoneHint').before(zw);
}
// 16.0.7.14: strict, visibility-aware photo analysis; no partial JSON repair.
function crPhotoParse(out, meta){
  if(meta.stop === 'refusal') throw new Error('AI-ul n-a vrut să descrie poza asta.');
  if(meta.stop === 'max_tokens') throw new Error('Răspunsul analizei a fost trunchiat.');
  const j = JSON.parse(String(out).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  if(!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('Analiză JSON invalidă.');
  return j;
}
const crPhotoNorm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function crPhotoFields(j, keys){
  const values = {}, missing = [], hidden = [];
  for(const [group,k,opts] of keys){
    const x = j[group]?.[k], id = group+'.'+k;
    if(x === null){ hidden.push(id); continue; }
    if(typeof x !== 'string' || !x.trim()){ missing.push(id); continue; }
    if(opts){ const v = opts.find(o => crPhotoNorm(o) === crPhotoNorm(x)); if(!v){ missing.push(id); continue; } values[id] = v; }
    else values[id] = faraLiniute(x.trim()).slice(0,400);
  }
  return {values,missing,hidden};
}
async function crReadPhoto(auto){
  if(!ed || !ed.cr || ed.cr.photoReading) return;
  if(!aiReady()){ if(!auto) toast('Adaugă cheia în Setări.'); return; }
  const E = ed, R = E.cr, source = E.photoBlob, sourceKey = E.photoKey;
  const current = () => ed === E && E.cr === R && E.photoBlob === source && E.photoKey === sourceKey;
  const btn = $('#edOwnRead'); R.photoReading = true; btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> Citesc poza…';
  try{
    const b = await edPhotoBlob(); if(!b || !current()) return;
    const image = await blobToB64(await toJpeg(b, 1600, .90));
    const keys = [...CR_ZONES.map(([k])=>['zones',k]), ...CR_BODY.map(([k,,opts])=>['body',k,opts])];
    const details = {gen:'gen și vârstă aparentă, fără certitudine',fata:'formă, ochi, sprâncene, nas, buze, expresie',par:'culoare, lungime, textură, coafură',corp:'constituție, proporții vizibile, brațe, piele și semne distinctive',maini:'mâini, degete, unghii, bijuterii, semne vizibile',tinuta:'fiecare articol vizibil, culoare, croială, material aparent, accesorii',incaltaminte:'tip, culoare, detalii vizibile; picioare desculțe dacă se văd',poza:'orientare, postură, poziția brațelor și picioarelor vizibile',loc:'fundal și obiecte vizibile',lumina:'direcție, intensitate și culoare aparentă'};
    const ask = async (wanted, retry) => {
      const schema = {zones:{},body:{}};
      const instructions = wanted.map(([g,k,opts])=>{schema[g][k]=null; return `${g}.${k}: ${opts ? opts.join(' | ') : details[k]}`;}).join('\n');
      const meta = {};
      const out = await stream('Descrii obiectiv fotografii, în română. Răspunzi exclusiv cu JSON valid. Nu inventa trăsături ascunse.', [{role:'user',image,text:`Analizează întreaga fotografie, inclusiv partea de jos și marginile. Descrie neutru doar ce este vizibil. Persoana este adultă. ${retry?'Verifică atent câmpurile omise anterior.':''}
Returnează fiecare cheie cerută. Pentru text folosește detalii concrete, maximum 35 de cuvinte. Pentru selectori folosește exact o opțiune din listă. Folosește null numai când informația nu este vizibilă sau nu poate fi stabilită din fotografie. Nu deduce anatomia ascunsă de haine. Nu estima înălțimea numerică fără scară.
${instructions}
Structură JSON obligatorie: ${JSON.stringify(schema)}`}], {max:retry?2200:3000,aux:true,cid:E.id,meta});
      return crPhotoFields(crPhotoParse(out,meta),wanted);
    };
    setEdStatus('<span class="spin"></span> Analizez toate zonele fotografiei…');
    let result;
    try{ result = await ask(keys,false); }catch(e){ if(/refuz|n-a vrut/i.test(e.message) || e.name==='AbortError') throw e; result={values:{},missing:keys.map(([g,k])=>g+'.'+k),hidden:[]}; }
    if(!current()) return;
    if(result.missing.length){
      setEdStatus('<span class="spin"></span> Verific zonele omise…');
      try{ const second = await ask(keys.filter(([g,k])=>result.missing.includes(g+'.'+k)),true); result={values:{...result.values,...second.values},missing:second.missing,hidden:[...result.hidden,...second.hidden]}; }
      catch(e){ if(/refuz|n-a vrut/i.test(e.message) || e.name==='AbortError') throw e; }
    }
    if(!current()) return;
    const count = Object.keys(result.values).length;
    if(!count) throw new Error('Nu am obținut câmpuri utilizabile; datele existente au fost păstrate.');
    const Z = {zones:{...R.z.zones},body:{...R.z.body}};
    for(const [id,v] of Object.entries(result.values)){ const [g,k]=id.split('.'); Z[g][k]=v; }
    R.z = Z; R.parts = null; R.partsFor = ''; if(!R.manual){ R.en = ''; R.enFor = ''; }
    crDrawZones(); crZoneChanged(); $('#edZonesWrap').open = true; storeStudioDraft();
    setEdStatus(`${result.missing.length?'⚠ Analiză parțială':'✓ Analiză terminată'}: ${count}/${keys.length} câmpuri citite, ${result.hidden.length} nevizibile sau incerte, ${result.missing.length} omise. Câmpurile fără rezultat au fost păstrate. Înălțimea se completează manual.`,result.missing.length?'':'ok');
  }catch(e){ if(e.name !== 'AbortError' && current()) setEdStatus('Citirea pozei pe zone n-a mers: ' + esc(e.message), 'err'); }
  finally{ R.photoReading = false; if(btn.isConnected && ed === E){ btn.disabled = false; btn.textContent = '🔎 Citește poza pe zone'; } }
}
async function ownAdjust(){
  if(!ed || !ed.cr || ed.cr.busy) return;
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări → Poze.'); return; }
  const E = ed, R = E.cr; let v = R.vars.find(x => x.own);
  if(!v){
    const b = await edPhotoBlob(); if(!b || ed !== E) return;
    v = {id:uid(), own:true, st:'ok', frame:R.frame === 'portrait' ? 'full' : R.frame, kind:'own', blob:b, url:URL.createObjectURL(b)};
    v.chk = await crCheck({...v, frame:'portrait'});   // poza ta: doar fața, fără verificarea de poziție
    R.vars.unshift(v);
  }
  R.vars.forEach(x => x.keep = x === v); R.chosen = R.vars.indexOf(v); crRender();
  if(!crHasZ(R.z)) await crReadPhoto(true);
  if(ed !== E) return;
  edFold('edFoldCreate'); $('#edChosen').hidden = false; $('#edAdjTxt').focus({preventScroll:true});
  setTimeout(() => $('#edChosen').scrollIntoView({block:'start', behavior:'smooth'}), 60);
  setEdStatus('🪄 Alege ce schimbi la corp (de ex. 🍑 Mai plinuță, bust mai mare) și apasă Aplică. Fața rămâne a ta; varianta aleasă devine poza întreagă, iar poza ta rămâne poza de profil.', 'ok');
}
// alegerea: poza întreagă rămâne așa; poza de profil devine un portret al aceleiași persoane; apoi unghiurile (automat)
async function crChoose(i){
  const R = ed && ed.cr, v = R && R.vars[i]; if(!v || v.st !== 'ok' || R.busy) return;
  if(v.own){ R.vars.forEach(x => x.keep = x === v); R.chosen = i; crRender(); return; }   // 9.34: poza ta, ca bază pentru ajustări
  const own = ownMode() && R.vars.some(x => x.own) && v.frame !== 'portrait';
  let done = false;
  await crRun('Alegerea', async (E, R2) => {
    R2.vars.forEach(x => x.keep = false); v.keep = true; R2.chosen = R2.vars.indexOf(v); crRender();
    if(own){   // 9.34: poza ta rămâne poza de profil; varianta ajustată devine poza întreagă (reperul de corp)
      E.fullBlob = v.blob; E.fullBox = v.chk && v.chk.box; E.fullTouched = true; E.bodyFull = null; E.ownBody = ''; edIdCard();
      setEdStatus('✓ Aleasă ca poză întreagă. Poza ta rămâne poza de profil; corpul din pozele din chat vine din varianta asta.', 'ok');
      done = true; return;
    }
    if(v.frame === 'portrait'){ E.photoBlob = v.blob; E.fullBlob = null; E.fullBox = null; }
    else {
      setEdStatus('<span class="spin"></span> Fac poza de profil (portretul) din poza întreagă…');
      const p = {blob:await crCropPortrait(v.blob, v.chk?.box || null), how:'crop'}; if(ed !== E) return;
      E.photoBlob = p.blob; E.fullBlob = v.blob; E.fullBox = v.chk && v.chk.box;
      setEdStatus(p.how === 'gen' ? '✓ Aleasă. Portretul pentru profil e făcut din ea (aceeași față).' : '✓ Aleasă. Portretul pentru profil e decupat din ea.', 'ok');
    }
    E.aiPortrait = true; E.fullTouched = true; E.angles = null; E.bodyFull = null; E.ownBody = ''; $('#edAngleView').innerHTML = '';
    await renderEdPhoto(); edIdCard();
    
    done = true;
  });
  if(done && ed){ storeStudioDraft(); edPairDraw(); }   // 11.6 (F1, F3)
}
async function crPortraitFrom(E, v){
  const p = `${stilLead(crStil())}Edit this exact photo into a close-up portrait of the same person: head and shoulders, the face large and sharp in the frame, looking at the camera, natural expression. Keep the same face and identity, the same hairstyle, skin, makeup, clothes and the same place and light. ${STIL_TAG[crStil()]}`;
  const model = crModel(2, '768x1024'), signal = E.cr && E.cr.ac ? E.cr.ac.signal : null;
  for(let k = 0; k < 2; k++){
    try{
      let b = await genImage(p, v.blob, signal, null, {model, size:'768x1024', force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'});
      addUsage(E.id, imgPrice(), 'img', null, 'creare');
      try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'crPortraitFrom');}
      if(!v.chk || !v.chk.d) return {blob:b, how:'gen'};            // fără față măsurabilă în poza întreagă: nu avem cu ce compara
      const fs = await faceDescs(b);
      const d = fs.length ? Math.min(...fs.map(f => fdist(f.d, v.chk.d))) : 9;
      if(d < .55) return {blob:b, how:'gen', d};
    }catch(e){ if(e.name === 'AbortError') throw e; }
  }
  return {blob:await crCropPortrait(v.blob, v.chk && v.chk.box), how:'crop'};
}
// decupaj 3:4 de la cap la piept, din poza întreagă (rezerva gratuită)
async function crCropPortrait(blob, box){
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight;
    let cw, cx, top;
    if(box){ const fw = box.w * W, fh = box.h * H; cw = Math.min(W, Math.max(fw * 3.4, W * .3)); cx = (box.x + box.w / 2) * W; top = box.y * H - fh * .9; }
    else { cw = W * .62; cx = W / 2; top = H * .02; }
    let ch = cw * 4 / 3; if(ch > H){ ch = H; cw = ch * 3 / 4; }
    const x = Math.min(Math.max(0, cx - cw / 2), W - cw), y = Math.min(Math.max(0, top), H - ch);
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 1024;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, cw, ch, 0, 0, 768, 1024);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  } finally { URL.revokeObjectURL(u); }
}
// corpul întreg, citit din poză (neutru, în engleză): intră în pozele din chat prin `physFull`
async function crBodyRead(blob, cid){
  const out = await stream('You describe bodies in reference photos for an image generator. Neutral, factual English. Answer with the description only.', [{role:'user', image:await blobToB64(await toJpeg(blob, 1280, .88)), text:'Describe this person\'s whole body exactly as it looks, comma-separated, max 60 words: apparent height (petite / average / tall), build, shoulders, arms, bust size and shape, waist, belly, hips, buttocks, legs and their proportions, hands and nails, skin tone on the body. No clothing, no background, no pose.'}], {max:260, aux:true, cid});
  return faraLiniute(out.trim()).slice(0, 500);
}
// textul se potrivește cu poza: Aspectul (română), descrierea pentru imagini și corpul întreg, citite din poza aleasă
async function crReadBack(E, v){
  if(!aiReady()) return;
  try{
    const d = await describePhoto(v.blob); if(ed !== E) return;
    if(d.aspect) $('#edAspect').value = d.aspect; if(d.look) $('#edLook').value = d.look;
    if(d.names.length && !$('#edName').value.trim()){ $('#edName').value = d.names[0]; $('#edTitle').textContent = d.names[0]; drawNames(d.names); }
    if(v.frame !== 'portrait'){ const t = await crBodyRead(v.blob, E.id); if(ed === E) E.bodyFull = t; }
  }catch(e){jErr(e,'crReadBack');}
}
// „🪄 Ajustează”: poza aleasă devine referința, se schimbă doar ce ceri
// 9.29: „🪄 Ajustează” refăcut. Înainte: „editează exact poza, totul rămâne la fel, schimbă doar…” cu poza întreagă ca reper,
//       iar modelul întorcea practic aceeași poză (mai ales la corp). Acum: (1) butoanele de corp schimbă chiar alegerile din zona Corp
//       (bustul urcă / coboară o treaptă, silueta, +6 cm); (2) variantele se generează din nou, cu FAȚA aleasă ca reper de identitate
//       (decupată, ca reperul să nu mai „țină” corpul vechi), iar corpul și schimbarea cerută sunt scrise explicit în prompt
const CR_STEP = (Z, k, d) => { const o = CR_BODY.find(x => x[0] === k)[2], i = o.indexOf(Z.body[k]); Z.body[k] = o[Math.max(0, Math.min(o.length - 1, (i < 0 ? (k === 'bust' ? 2 : 0) : i) + d))]; };
const CR_ADJ_OPS = [
  ['bust mai mare, natural', Z => CR_STEP(Z, 'bust', 1)], ['bust mai mic, natural', Z => CR_STEP(Z, 'bust', -1)],
  ['corp mai suplu, cu proporții firești', Z => { Z.body.build = Z.body.build === 'suplă' ? 'slabă' : 'suplă'; }],
  ['corp mai plin, cu proporții firești', Z => { Z.body.build = Z.body.build === 'plinuță' ? 'plină' : 'plinuță'; }],
  ['corp mai atletic, tonifiat', Z => { Z.body.build = 'atletică'; if(!Z.body.belly || /rotunjit/.test(Z.body.belly)) Z.body.belly = 'tonifiat'; }],
  ['mai înaltă, cu proporții firești', Z => { Z.body.h = Math.min(195, (+Z.body.h || 168) + 6); }]];
function crAdjust(){
  const R = ed && ed.cr, v = R && R.vars[R.chosen]; if(!v || v.st !== 'ok'){ toast('Alege întâi o variantă.'); return; }
  let ro = $('#edAdjTxt').value.trim(); if(!ro){ toast('Scrie sau alege ce schimbi.'); return; }
  if(CR_MINOR.test(ro)){ setEdStatus('Personajele din Taifas sunt adulte.', 'err'); return; }
  crRun('Ajustarea', async (E, R2, signal) => {
    setEdStatus('<span class="spin"></span> Pregătesc ajustarea…');
    // 1. schimbările de corp de pe butoane trec în zona Corp (se văd pe butoane și rămân pentru generările următoare)
    let bodyChanged = false;
    for(const [k, fn] of CR_ADJ_OPS) if(ro.includes(k)){ fn(R2.z); bodyChanged = true; ro = ro.split(k).join(' '); }
    ro = ro.replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
    if(bodyChanged){ crDrawBody(); crZoneChanged(); $('#edZonesWrap').open = true; }
    // 2. schimbarea scrisă (ținută, păr, poziție, loc…) se traduce
    const en = ro ? (await stream('You translate short photo-edit requests into English for an image generator. Answer with the English instruction only.', [{role:'user', text:'Translate faithfully, concise, neutral: ' + ro}], {max:120, aux:true, signal})).trim().replace(/^["“]|["”]$/g, '') : '';
    // 3. descrierea întreagă, cu corpul nou
    let desc;
    if(R2.manual) desc = $('#edPromptEn').value.trim() + (bodyChanged ? ` Body (this overrides the body above): ${crBodyEn(R2.z)}.` : '');
    else {
      if(!R2.parts){ R2.parts = await crEnFrom(R2.z, $('#edPrompt').value.trim()); R2.partsFor = crTextKey(); }
      desc = crCompose(R2.parts, R2.z); R2.en = desc; R2.enFor = crKey(); $('#edPromptEn').value = desc;
    }
    const keepHair = /(păr|par\b|coaf|breton|hair)/i.test(ro) ? '' : ', the same hairstyle and hair color';
    const FR = CR_FRAMES[v.frame];
    const p = `${stilLead(crStil())}The reference image is a close-up of a specific person's face: keep exactly this face and identity (face shape, eyes, nose, lips, skin tone and skin texture, age)${keepHair}. Create a NEW ${STIL_LEAD[crStil()] ? 'image' : 'photo'} of this same person. ${stilFrame(crStil(), FR.p)}. ${desc}${en ? ` Requested change, apply it clearly and visibly: ${en}.` : ''} The body, the outfit and the place must follow this description exactly, even where they differ from the reference. ${v.frame === 'portrait' ? '' : CR_HANDS + ' '}${STIL_TAG[crStil()]}`;
    // reperul: doar fața (decupată din varianta aleasă), ca generatorul să nu copieze corpul și ținuta vechi
    let face = null; try{ face = v.chk && v.chk.box ? await cropFace(v.blob, v.chk.box) : null; }catch(e){jErr(e,'crAdjust');}
    if(!face) face = await crCropPortrait(v.blob, v.chk && v.chk.box);
    await crFromChosen(E, R2, v, p, 2, 'aj', signal, bodyChanged ? 'Fac 2 variante cu corpul schimbat (aceeași față)…' : 'Fac 2 variante ajustate (aceeași față)…', $('#edAdjTxt').value.trim(), face);
  });
}
// „🔁 Mai multe ca asta”: încă 4 variante ale aceleiași persoane, cu mici diferențe de poziție și expresie
function crMore(){
  const R = ed && ed.cr, v = R && R.vars[R.chosen]; if(!v || v.st !== 'ok'){ toast('Alege întâi o variantă.'); return; }
  crRun('Variantele', async (E, R2, signal) => {
    const FR = CR_FRAMES[v.frame];
    const p = `${stilLead(crStil())}Edit this exact photo: the same person with an identical face, identity, hairstyle, body and outfit, in the same place and light, with a natural small variation: a slightly different pose, angle and expression. Keep the framing: ${FR.p}. ${v.frame === 'portrait' ? '' : CR_HANDS + ' '}${STIL_TAG[crStil()]}`;
    await crFromChosen(E, R2, v, p, 4, 'mai', signal, 'Fac încă 4 variante ca aceasta…');
  });
}
async function crFromChosen(E, R, v, p, n, kind, signal, msg, want, refBlob){
  const FR = CR_FRAMES[v.frame], model = crModel(n, FR.size), run = ++R.run;
  const fresh = Array.from({length:n}, () => ({id:uid(), st:'gen', frame:v.frame, prompt:p, kind, want:want || ''}));
  R.vars = fresh.concat(R.vars); R.chosen = R.vars.indexOf(v); crRender();
  setEdStatus('<span class="spin"></span> ' + msg);
  await Promise.allSettled(fresh.map(x => crMake(E, run, x, () => genImage(p, refBlob || v.blob, signal, null, {model, size:FR.size, force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'}))));
  if(ed !== E || signal.aborted) return;
  for(const x of fresh) if(x.chk && x.chk.d && v.chk && v.chk.d) x.sameD = fdist(x.chk.d, v.chk.d);
  // 9.35: variantele cu „altă față”: fața pusă din nou după varianta aleasă (sau poza ta)
  if(v.chk && v.chk.d){
    const bad = fresh.filter(x => x.st === 'ok' && (x.sameD == null || x.sameD >= FACE_OK));
    if(bad.length){
      setEdStatus(`<span class="spin"></span> Potrivesc fața la ${bad.length === 1 ? 'o variantă' : bad.length + ' variante'} (aceeași persoană)…`);
      const src = {prof:v.blob, box:v.chk.box, refD:[v.chk.d]};
      await Promise.allSettled(bad.map(async x => { x.fixing = true; crRender(); try{ await fixFace(x, src, signal); } finally { x.fixing = false; if(ed === E) crRender(); } }));
      if(ed !== E || signal.aborted) return;
    }
  }
  await crAfterBatch(E, fresh);
}
// fișa de personaj: încă 2 unghiuri ale aceleiași fețe → repere pentru pozele din chat (`c.refs`); automat după „Alege”
function crAngles(){
  crRun('Unghiurile', async (E, R, signal) => {
    const base = E.photoBlob || (E.photoKey ? await DB.get(E.photoKey) : null); if(!base) return;
    setEdStatus('<span class="spin"></span> Fac 2 unghiuri ale aceleiași fețe (repere pentru pozele din chat)…');
    let ref = null; try{ const fs = await faceDescs(base); if(fs.length) ref = fs.sort((a, b) => b.a - a.a)[0].d; }catch(e){jErr(e,'crAngles');}
    const st = STIL_TAG[crStil()], model = crModel(4, '768x1024');
    const views = ['a three-quarter view: the head turned about 40 degrees to the person\'s left, eyes towards the camera', 'a side profile view: the head turned 90 degrees to the person\'s right, looking straight ahead'];
    const outs = await Promise.all(views.map(async vw => {
      const p = `${stilLead(crStil())}Edit this exact photo: the same person, photographed from ${vw}. Head and shoulders, plain softly blurred background, even soft light. Keep the exact same face and identity, hairstyle, skin and age. ${st}`;
      for(let t = 0; t < 2; t++){
        try{
          let b = await genImage(p, base, signal, null, {model, size:'768x1024', force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'});
          addUsage(E.id, imgPrice(), 'img', null, 'creare');
          try{ if(b.type === 'image/png') b = await toJpeg(b, 1536, .9); }catch(e){jErr(e,'crAngles');}
          if(!ref) return b;
          const fs = await faceDescs(b); if(!fs.length) return b;   // din profil fața nu se poate măsura: o păstrăm
          if(Math.min(...fs.map(f => fdist(f.d, ref))) < .6) return b;
        }catch(e){ if(e.name === 'AbortError' || t) throw e; }
      }
      return null;
    }));
    if(ed !== E) return;
    const ok = outs.filter(Boolean);
    if(!ok.length){ setEdStatus('Unghiurile n-au ieșit cu aceeași față. Bifează din nou ca să mai încerc.', 'err'); return; }
    E.angles = ok;
    $('#edAngleView').innerHTML = ok.map(b => `<img src="${URL.createObjectURL(b)}" alt="">`).join('');
    setEdStatus(`✓ Gata: poza aleasă + ${ok.length} ${ok.length === 1 ? 'unghi' : 'unghiuri'} pentru pozele din chat. Apasă Continuă.`, 'ok');
  });
}
// ai poze generate și nesalvate: întreabă înainte să ieși din editor
const edDirty = () => !!(ed && ed.cr && (ed.cr.busy || ed.cr.vars.some(v => v.st === 'ok') || ed.angles));
// 9.30: din creator → „Cum arată, pentru poze” (`physUser` în română, `physEn` în engleză, cu prioritate în pozele din chat);
//       corpul întâi și cu cuvintele exacte de pe butoane (primele cuvinte din `physEn` ajung chiar la începutul promptului)
function crPhys(Z, en){
  const z = (Z && Z.zones) || {}, ro = [z.gen, z.fata && 'față: ' + z.fata, z.par && 'păr: ' + z.par, crBodyText(Z) && 'corp: ' + crBodyText(Z), z.maini && 'detalii: ' + z.maini].filter(x => x && String(x).trim()).join('; ');
  const lab = k => { const m = String(en || '').match(new RegExp('(?:^|\\.\\s)' + k + ':\\s*([^]*?)(?=\\.\\s+[A-Z][a-z]+:|\\.$|$)')); return m ? m[1].trim() : ''; };
  const subj = String(en || '').split(/\.\s/)[0];
  let body = lab('Body'); if(!body) body = crBodyEn(Z);
  const out = [body && 'Body: ' + body, subj && !/^(Body|Face|Hair|Hands|Outfit|Shoes|Pose|Setting|Light):/.test(subj) && subj, lab('Face') && 'Face: ' + lab('Face'), lab('Hair') && 'Hair: ' + lab('Hair'), lab('Hands') && 'Hands: ' + lab('Hands')].filter(Boolean).join('. ');
  return {ro:faraLiniute(ro).slice(0, 700), en:out.slice(0, 700)};
}
function crApplyPhys(c){
  if(!c || (c.physUser && !c.physAuto)) return false;   // ce ai scris tu în profil rămâne
  const Z = c.appZones, en = c.appEn || '';
  if(!Z && !en) return false;
  const P = crPhys(Z || crEmptyZ(), en); if(!P.en && !P.ro) return false;
  c.physUser = P.ro; c.physEn = P.en; c.physAuto = true; return true;
}
// 9.32: când ai descris personajul în text liber (fără zone), româna ieșea doar „corp: …”. Acum: aspectul fizic permanent
//       din descrierea ta (fără haine, loc, lumină, poză), plus exact alegerile de pe butoanele de corp.
const crRoThin = t => !/(față|păr)\s*:/i.test(String(t || '')) || String(t || '').length < 60;
async function crPhysRo(c, signal){
  if(!c || !c.physAuto || !aiReady()) return false;
  const src = [c.appPrompt, c.appZones && crBodyText(c.appZones) && 'corp: ' + crBodyText(c.appZones), !c.appPrompt && c.appEn].filter(Boolean).join('\n');
  if(!src.trim()) return false;
  let out = '';
  try{ out = await stream('Extragi aspectul fizic permanent al unui personaj. Răspunzi doar cu textul cerut, în română.', [{role:'user', text:
`Descrierea personajului:\n${src}\n\nScrie DOAR cum arată fizic, permanent, în română, ca listă separată cu „;”: vârsta și genul; față: …; păr: …; corp: …; semne: … (doar dacă există). Max 70 de cuvinte. Fără haine, încălțăminte, bijuterii, loc, lumină, poză sau expresie. La corp păstrează exact cuvintele din descriere (înălțime, constituție, bust, talie, șolduri etc.).`}], {max:260, aux:true, cid:c.id, signal}); }catch(e){jErr(e,'crPhysRo'); return false; }
  let ro = faraLiniute(String(out || '').replace(/^["„]|["”]$/g, '').replace(/\s+/g, ' ').trim());
  if(ro.length < 15) return false;
  const bt = c.appZones && crBodyText(c.appZones);
  if(bt && !ro.toLowerCase().includes(bt.toLowerCase().slice(0, 20))) ro += '; corp (alegerile tale): ' + bt;
  if(!c.physAuto) return false;   // între timp ai scris tu în profil
  c.physUser = ro.slice(0, 700); c.physRoV = 2; return true;
}
// la salvare: poza întreagă, corpul citit din ea, unghiurile, descrierea ta (liberă și pe zone)
async function crSave(c,E,adopt,writeImage,retire){
  const prompt = $('#edPrompt').value.trim(), promptEn = $('#edPromptEn').value.trim();
  if(E.readP) await Promise.race([E.readP, sleep(20000)]);
  if(ed !== E) throw Error('Editorul s-a schimbat înainte de salvare.');
  c.appPrompt = prompt; if(!c.appPrompt) delete c.appPrompt;
  if(E.cr){ c.frame = E.cr.frame; if(crHasZ(E.cr.z)) c.appZones = structuredClone(E.cr.z); else delete c.appZones;
    const en = E.cr.manual ? promptEn : E.cr.en; if(en) c.appEn = en; else delete c.appEn; if(E.cr.manual) c.appEnManual = true; else delete c.appEnManual; }
  if(E.fullTouched && !(adopt && (adopt.fullB || null) === (E.fullBlob || null))){
    const old = c.photoFull;
    if(E.fullBlob){ c.photoFull = await writeImage(E.fullBlob); c.fullBox = E.fullBox || null; if(E.ownBody) c.fullOwn = true; else delete c.fullOwn; }
    else { delete c.photoFull; delete c.fullBox; delete c.fullOwn; }
    if(old && old !== c.photoFull) keepStudioReference(c, 'body', old);
    if(c.photoFull && E.bodyFull) c.bodyFull = {k:c.photoFull, t:E.bodyFull}; else delete c.bodyFull;
  }
  else if(adopt && c.photoFull && E.bodyFull) c.bodyFull = {k:c.photoFull, t:E.bodyFull};
  if(E.fullTouched){
    if(c.photoFull && E.fullBlob && E.fullInput?.blob === E.fullBlob) c.bodyInputCheck = {...E.fullInput.check,k:c.photoFull};
    else if(c.bodyInputCheck?.k !== c.photoFull) delete c.bodyInputCheck;
  }
  if(crApplyPhys(c) && crRoThin(c.physUser)) await Promise.race([crPhysRo(c), sleep(15000)]);   // 9.30 + 9.32
  if(E.angles && E.angles.length && (!c.refs?.length || c.refsAuto)){
    for(const k of c.refs || []) retire.add(k);
    c.refs = []; for(const b of E.angles.slice(0, 2)) c.refs.push(await writeImage(b));
    c.refsAuto = true; c.refBoxes = {};
  }
}
/* ── 🧍 personajele existente: „Fă-i poza întreagă” din profil (din portretul actual, aceeași față; c.photo nu se schimbă) ── */
async function pfMakeFull(c, o = {}){   // 9.89: o.cx = personajul cu alt corp, o.persist = ce rămâne la alegere
  if(!c || !c.photo) return;
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări → Poze.'); return; }
  const base = await DB.get(c.photo); if(!base) return;
  const st = {vars:[], busy:true, ac:new AbortController()};
  openSheet(`<h4>🧍 Poza întreagă a lui ${esc(c.name)}</h4><div class="pad"><p class="hint" id="pmfMsg"><span class="spin"></span> Fac 2 variante din cap până-n picioare, cu aceeași față…</p><div class="crgrid" id="pmfGrid"></div>
    <div class="btns"><button class="btn" id="pmfX">Renunță</button></div></div>`);
  const sheet = $('.sheet'), grid = $('#pmfGrid'), msg = $('#pmfMsg');
  $('#pmfX').onclick = () => { st.ac.abort(); closeSheet(); };
  sheet.addEventListener('click', async e => {
    const pv = e.target.closest('[data-pv]'); if(pv){ const v = st.vars[+pv.dataset.pv], ok = st.vars.filter(x => x.st === 'ok'); const face = {}; for(const x of ok) if(x.chk && x.chk.box) face[x.url] = x.chk.box; viewImg(v.url, ok.map(x => x.url), null, {face}); return; }
    const pc = e.target.closest('[data-pc]'); if(!pc || st.saving) return; st.saving = true; st.ac.abort();
    const v = st.vars[+pc.dataset.pc]; pc.disabled = true; pc.innerHTML = '<span class="spin"></span>';
    try{
      const prepare = o.persist ? draft=>{
        bodyRevBump(draft,crBodyEn({body:o.persist.body}),o.change || '');
        draft.appZones = draft.appZones || crEmptyZ();
        draft.appZones.body = {...o.persist.body};
        draft.physEn = o.persist.physEn;
        if(o.persist.ro) draft.physUser = physWithBody(draft.physUser,o.persist.ro,'corp');
      } : null;
      if(await saveFull(c,v,prepare)){ closeSheet(); toast('🧍 Poza întreagă e salvată. Fișa de corp se reface în fundal.',3000); pfAfterFull(c); }
    }catch(error){ toast('Poza întreagă nu a putut fi salvată: ' + error.message,5500); }
    finally{ st.saving = false; if(pc.isConnected){ pc.disabled = false; pc.textContent = 'Alege'; } }
  });
  const draw = () => { if(!grid.isConnected) return; grid.innerHTML = st.vars.map((v, i) => `<figure class="crv${v.st === 'ok' ? '' : ' ' + v.st}">${v.url ? `<img src="${v.url}" alt="" data-pv="${i}">` : '<div class="crph"></div>'}<figcaption>${crBadge(v)}</figcaption>${v.st === 'ok' && !v.fixing ? `<button type="button" class="btn sm" data-pc="${i}">Alege</button>` : ''}</figure>`).join(''); };
  st.vars = await fullVariants(o.cx || c, base, st.ac.signal, vs => { st.vars = vs; draw(); }, 2, {change:o.change || ''});   // 9.36: același cod și pentru poza întreagă automată
  if(!grid.isConnected) return;
  const ok = st.vars.filter(v => v.st === 'ok');
  msg.textContent = ok.length ? 'Atinge una ca s-o vezi mare, apoi „Alege”. Poza de profil rămâne aceeași.' : 'N-a ieșit nicio variantă (serviciul de imagini a fost ocupat).';
  if(!ok.length){ const bx = $('#pmfX'); if(bx && !$('#pmfRe')){ bx.insertAdjacentHTML('afterend', '<button class="btn pri" id="pmfRe">↻ Încearcă din nou</button>'); $('#pmfRe').onclick = () => { closeSheet(); setTimeout(() => pfMakeFull(c, o), 60); }; } }   // 9.90
}

/* ═════════ 11.6 ═════════
   (F1) REPERELE ÎNCEP DIN CREATOR: la un personaj nou, după ce poza aleasă (sau urcată) rămâne neschimbată ~20 s (ori treci la
        pasul 2), pachetul de identitate pornește în fundal pe o ciornă (preKit): poza întreagă (dacă lipsește), portretul de aproape,
        detaliile, fișa feței, fișa corpului. La „Creează” ciorna devine personajul (aceeași poză, aceleași repere, nimic refăcut);
        dacă schimbi poza, ciorna veche se oprește și pozele ei se șterg; dacă ieși fără să salvezi, la fel.
   (F2) POZA URCATĂ SE VERIFICĂ: câte fețe, cât de mare e fața, rezoluția. Fața mică într-o poză cu tot corpul → portretul de profil
        se decupează din ea (pixeli reali, aceeași persoană) și poza rămâne modelul de corp; poza mică / fața sub ~200 px → mărire 2× +
        claritate în telefon („Detaliu 2×”), păstrată doar dacă fața măsurată rămâne aceeași.
   (F3) VARIANTELE DIN CUVINTE: fiecare primește o notă 0–100 (o singură persoană, fața clară și destul de mare, corpul în cadru,
        cât respectă descrierea, mâinile); cea mai bună e aleasă singură; după alegere vezi portretul și poza întreagă alături,
        cu cât de aceeași față sunt.
   (F5) „🎛️ REGLEAZĂ ASPECTUL”: părul, fața, ținuta de bază și corpul într-un singur loc; se refac portretul (dacă schimbi fața, părul
        sau ținuta), poza întreagă și apoi toate reperele, singure; vezi înainte/după și poți reveni la aspectul de dinainte.
   (F6) NOTA DE IDENTITATE 0–100: pachetul, fișele, pozele din chat, setul-etalon și descrierea, într-o singură notă, cu ce o trage
        în jos și „🛠️ Repară” (face doar ce lipsește sau a ieșit slab). */
var preKit = null; let preKitT = 0;
const preKitOf = c => preKit && preKit.c === c ? preKit : null;
const preKitKeys = P => [...new Set([...(P.keys || []), ...((JSON.stringify(P.c).match(/img:[a-z0-9]+/gi)) || [])])];
function preKitDrop(){
  clearTimeout(preKitT); const P = preKit; if(!P) return; preKit = null; P.dead = true;
  if(chars.includes(P.c)) return;
  const keys = preKitKeys(P); P.c.photo = null; P.c.photoFull = null;   // pașii în lucru se opresc singuri (fiecare verifică poza)
  Promise.resolve(P.p).catch(e => jErr(e,'preKitDrop')).finally(() => {
    const all = new Set([...keys,...preKitKeys(P)]);
    const saved = chars.map(c=>JSON.stringify(c));
    for(const k of all) if(!saved.some(c=>c.includes(JSON.stringify(k)))) delImg(k).catch(e => jErr(e,'preKitDrop'));
    try{
      const tracked = JSON.parse(localStorage.getItem('taifas-prekit') || '[]');
      if(!preKit && tracked[0] === P.keys?.[0]) localStorage.removeItem('taifas-prekit');
    }catch(e){jErr(e,'preKitDrop');}
  });
}
function preKitArm(ms = 20000){ clearTimeout(preKitT); if(ed && !ed.id) preKitT = setTimeout(preKitGo, ms); }
async function preKitGo(){
  if(!ed || ed.id || edSaving || ed.preKitPending || S.imgProv !== 'runware' || S.preKit === 'off' || $('#vEdit').hidden) return;
  if(($('#edStil').value || 'photo') !== 'photo' || ($('#edDuo') && $('#edDuo').checked)) return;
  const E = ed, pb = ed.photoBlob; if(!pb || (ed.cr && ed.cr.busy)) { if(pb) preKitArm(8000); return; }
  const full = E.fullBlob || null;
  if(preKit && preKit.blob === pb && preKit.fullB === full) return;
  if(preKit) preKitDrop();
  let k, fk;
  E.preKitPending = true;
  try{
    k = await saveImg(pb);
    fk = full ? await saveImg(full) : null;
  }catch(e){
    if(k) await delImg(k).catch(e => jErr(e,'preKitGo'));
    if(ed === E) setEdStatus('Reperele ciornei nu au putut fi pregătite în stocarea locală.','err');
    return;
  }finally{ delete E.preKitPending; }
  if(ed !== E || edSaving || E.photoBlob !== pb || (E.fullBlob || null) !== full){
    delImg(k).catch(e => jErr(e,'preKitGo')); if(fk) delImg(fk).catch(e => jErr(e,'preKitGo'));
    if(ed === E && !edSaving) preKitArm();
    return;
  }
  const c = {id:uid(), created:Date.now(), name:$('#edName').value.trim() || 'Personajul nou', photo:k, stil:'photo', aspect:$('#edAspect').value.trim(), aiPortrait:!!ed.aiPortrait};
  if(fk){ c.photoFull = fk; c.fullBox = ed.fullBox || null; if(ed.ownBody) c.fullOwn = true; }
  if(ed.cr && crHasZ(ed.cr.z)) c.appZones = JSON.parse(JSON.stringify(ed.cr.z));
  const P = preKit = {c, blob:pb, fullB:ed.fullBlob || null, keys:[k, fk].filter(Boolean), at:Date.now(), step:''};
  try{ localStorage.setItem('taifas-prekit', JSON.stringify(P.keys)); }catch(e){jErr(e,'preKitGo');}
  edIdCard();
  P.p = kitBuild(c, {onStep:st => { P.step = st; if(ed === E && !P.dead) edIdCard(); }}).catch(e => (jErr(e,'preKitGo'),false))
    .finally(() => { P.done = true; if(preKit === P){ try{ localStorage.setItem('taifas-prekit', JSON.stringify(preKitKeys(P))); }catch(e){jErr(e,'preKitGo');} } if(ed === E && !P.dead){ edIdCard(); edPairDraw(); } });
}
// la pornire: pozele unei ciorne rămase de la o închidere bruscă (aplicația închisă în creator) se șterg
setTimeout(async () => { let ks = []; try{ ks = JSON.parse(localStorage.getItem('taifas-prekit') || '[]'); }catch(e){jErr(e,'pornire');} if(!ks.length || preKit) return;
  for(const k of ks) if(!chars.some(c => JSON.stringify(c).includes(k))) await delImg(k).catch(e => jErr(e,'pornire')); try{ localStorage.removeItem('taifas-prekit'); }catch(e){jErr(e,'pornire');} }, 30000);
function preKitLine(){
  const P = ed && !ed.id && preKit && !preKit.dead && preKit.blob === ed.photoBlob ? preKit : null;
  if(!$('#edPrepareRefs').checked) return 'Generare automată oprită pentru acest personaj.';
  return P && !P.done ? 'Verific portretul. Generarea reperelor începe după salvare.' : 'Generarea reperelor începe după salvare.';
}

// (F2) verificarea pozei urcate
async function imgDims(b){ const u = URL.createObjectURL(b); try{ const im = await loadImgEl(u); return {W:im.naturalWidth, H:im.naturalHeight, im}; } finally { URL.revokeObjectURL(u); } }
async function cropNative(blob, box){   // ca crCropPortrait, dar la rezoluția pozei (fără să mărească pixelii)
  const {W, H, im} = await imgDims(blob);
  const fw = box.w * W, fh = box.h * H; let cw = Math.min(W, Math.max(fw * 3.4, W * .3)), ch = cw * 4 / 3; if(ch > H){ ch = H; cw = ch * 3 / 4; }
  const cx = (box.x + box.w / 2) * W, top = box.y * H - fh * .9, x = Math.min(Math.max(0, cx - cw / 2), W - cw), y = Math.min(Math.max(0, top), H - ch);
  const cv = document.createElement('canvas'); cv.width = Math.round(cw); cv.height = Math.round(ch); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, cw, ch, 0, 0, cv.width, cv.height);
  return await new Promise(r => cv.toBlob(r, 'image/jpeg', .95));
}
async function photoCheck(pb, full){
  const st = {faces:0}; let fs = []; try{ fs = await faceDescs(pb); }catch(e){jErr(e,'photoCheck'); st.err = true; return {st, out:pb}; }
  st.faces = fs.length; const d0 = await imgDims(pb).catch(e => (jErr(e,'photoCheck'),null)); if(d0){ st.W = d0.W; st.H = d0.H; }
  if(!fs.length) return {st, out:pb};
  const f = fs.sort((a, b) => b.a - a.a)[0], box = {x:f.box.x / f.W, y:f.box.y / f.H, w:f.box.w / f.W, h:f.box.h / f.H}; st.fw = Math.round(f.box.w);
  let out = pb;
  if(full && box.h < .2){   // fața mică într-o poză cu tot corpul: portretul se decupează din ea
    try{ const cr = await cropNative(pb, box); const fs2 = await faceDescs(cr); if(fs2.length){ out = cr; st.crop = true; } }catch(e){jErr(e,'photoCheck');}
  }
  return {st, out};
}
async function edPhotoCheck(){
  if(!ed || !ed.photoBlob || S.imgProv === 'none') return;
  const E = ed, pb = ed.photoBlob; setEdStatus('<span class="spin"></span> Verific poza (fața, claritatea, mărimea)…');
  const {st, out} = await photoCheck(pb, ed.fullBlob === pb);
  if(ed !== E || ed.photoBlob !== pb) return;
  E.photoChk = st;
  if(out !== pb){ ed.photoBlob = out; await renderEdPhoto(); }
  setEdStatus('');
}
function photoChkLine(st){
  if(!st) return '';
  if(st.err) return '';
  if(!st.faces) return '⚠️ nu găsesc clar o față: pentru fidelitate, urcă o poză cu fața bine vizibilă, din față';
  const a = [st.faces > 1 ? `⚠️ ${st.faces} fețe: folosesc fața cea mai mare; pentru fidelitate maximă, o poză cu o singură persoană` : '✅ o singură persoană'];
  if(st.crop) a.push('✂️ portretul e decupat din poza ta (pixeli reali), iar poza ta rămâne modelul de corp');
  else if(st.fw && st.fw < 160) a.push(`⚠️ fața e mică (${st.fw} px): o poză mai de aproape ar ține identitatea mai bine`);
  else if(st.fw) a.push(`✅ fața clară (${st.fw} px)`);
  return a.join(' · ');
}

// (F3) nota unei variante (0–100) și perechea portret / poză întreagă
function crNote(v){
  const k = v && v.chk; if(!k) return null; let s = 0;
  s += k.faces === 1 ? 30 : k.faces > 1 ? 8 : 0;
  s += Math.min(1, (k.fw || 0) / 200) * 15;
  if(k.pose){ const need = v.frame === 'portrait' ? 0 : 4, got = v.frame === 'full' ? k.pose.wr + k.pose.an : k.pose.wr + k.pose.kn; s += need ? 15 * Math.min(1, got / need) : 15; } else s += v.frame === 'portrait' ? 15 : 7;
  s += k.match != null ? k.match * 3 : 18;
  s += k.hands === 'ok' ? 10 : k.hands === 'bad' ? -10 : 5;
  s -= 6 * (k.miss || []).filter(m => !/mâini greșite/.test(m)).length;
  return Math.max(0, Math.min(100, Math.round(s)));
}
async function edPairDraw(){
  const el = $('#edPair'); if(!el || !ed) return;
  const E = ed, pb = ed.photoBlob, P = preKit && !preKit.dead && preKit.blob === pb ? preKit : null;
  let fb = ed.fullBlob || null; if(!fb && P && P.c.photoFull) fb = await DB.get(P.c.photoFull).catch(e => (jErr(e,'edPairDraw'),null));
  if(!pb || ed !== E){ el.innerHTML = ''; return; }
  let pct = null; if(fb && fb !== pb){ try{ const a = await faceDescs(pb), b = await faceDescs(fb); if(a.length && b.length) pct = idPct(fdist(a.sort((x, y) => y.a - x.a)[0].d, b.sort((x, y) => y.a - x.a)[0].d)); }catch(e){jErr(e,'edPairDraw');} }
  if(ed !== E) return;
  const u1 = URL.createObjectURL(pb), u2 = fb ? URL.createObjectURL(fb) : '';
  el.innerHTML = `<div class="edpair"><figure><img src="${u1}" alt=""><figcaption>👤 Portretul</figcaption></figure><figure>${u2 ? `<img src="${u2}" alt="">` : '<div class="crph"></div>'}<figcaption>🧍 Poza întreagă</figcaption></figure></div>
    <small>${fb === pb ? '🧍 Aceeași fotografie este folosită pentru față și corp.' : pct != null ? `👤 Aceeași față în amândouă: <b>${pct}%</b>${pct < 70 ? ' ⚠️ (poza întreagă se poate reface din profil, după salvare)' : ''}` : ''}</small>`;
}

// (F6) nota de identitate
function idScore(c){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo') return null;
  const parts = [], add = (k, l, v, w) => { if(v != null && Number.isFinite(v)) parts.push({k, l, v:Math.max(0, Math.min(1, v)), w}); };
  const required = kitState(c).items.filter(x => x.need !== false);
  add('kit', 'reperele de bază', required.length ? required.filter(x => x.ok || x.warn).length / required.length : 0, 25);
  const nV = Math.max(1, wantFace(c).filter(a => !sheetDropOf(c).has(a)).length), sv = sheetOf(c).filter(faceSheetActive), sd = sv.filter(x => x.d != null);   // 12.2
  add('fataRepere', 'acoperirea fișei feței', sv.length / nV, 10);
  if(sd.length) add('fata', 'asemănarea unghiurilor feței', sd.reduce((a,x) => a + sheetPct(x.d, sheetLimit(x)),0) / sd.length / 100, 10);
  if(wantBody(c).length){ const nB = wantBody(c).length, bv = bsheetOf(c).filter(x => !x.weak), bd = bv.filter(x => x.bd != null);
    add('corpRepere', 'acoperirea fișei corpului', bv.length / nB, 5);
    if(bd.length) add('corp', 'asemănarea siluetelor măsurabile', bd.reduce((a,x) => a + bodyPct(x.bd),0) / bd.length / 100, 5); }
  // 17.31: pozele reale au nota lor (realScore); aici rămân doar reperele
  const a = auditOf(c); add('desc', 'descrierea verificată cu pozele', !a ? 0 : !auditFresh(c) ? .5 : auditOpen(c).length ? .6 : 1, 5);
  const W = parts.reduce((x, p) => x + p.w, 0); if(!W) return null;
  const n = Math.round(100 * parts.reduce((x, p) => x + p.v * p.w, 0) / W);
  for(const p of parts) p.lost = (1 - p.v) * p.w * 100 / W;
  const low = parts.filter(p => p.lost >= .05).sort((x, y) => (x.v - 1) * x.w - (y.v - 1) * y.w).slice(0, 2);
  return {n, parts, low};
}
async function idRepair(c){
  if(!c) return;
  const g = referenceGaps(c), sheets = studioSheet.get(c.id);
  if((g.face.length || g.body.length) && sheets){ sheets(); return; }
  delete c.sheetFill; delete c.sheetTry; delete c.bsheetTry; delete c.closeTry; delete c.autoFullTried; delete c.sheetWeakTry; delete c.sheetDrop; kitRan.delete(c.id); await saveChars();   // 11.6: reîncearcă acum ce lipsește sau a ieșit slab (fără să aștepte 7 zile)
  await fidGo(c);
}

// (F5) Reglează aspectul
const LT_HAIR = ['păr mai lung', 'păr mai scurt', 'blond', 'șaten', 'brunet', 'roșcat', 'ondulat', 'drept', 'breton'];
const LT_FACE = ['machiaj natural', 'machiaj de seară', 'fără machiaj', 'pistrui', 'ochelari', 'fără ochelari'];
async function ltEn(ro){
  if(!ro) return '';
  if(!aiReady()) return ro;
  try{ return faraLiniute((await stream('You translate short appearance changes for an image generator. Answer with the English translation only.', [{role:'user', text:'Translate to concise, neutral English (keep every detail, no additions):\n' + ro}], {max:200, aux:true})).trim()).slice(0, 400); }catch(e){jErr(e,'ltEn'); return ro; }
}
function lookTune(c){
  if(!c || !c.photo) return;
  if(S.imgProv === 'none'){ toast('Pornește pozele din Setări → Poze.'); return; }
  if((c.stil || 'photo') !== 'photo'){ toast('Reglajul e pentru personajele fotorealiste.'); return; }
  const young = looksYoung(c), B0 = bodyOf(c), B = {...B0};
  const chips = (id, L) => `<div class="chipset adj" id="${id}">${L.map(x => `<button type="button" data-lt="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  const prev = c.lookPrev && Date.now() - c.lookPrev.at < 30 * 864e5;
  openSheet(`<h4>🎛️ Reglează aspectul lui ${esc(c.name)}</h4><div class="pad">
    <p class="hint">Alegi ce schimbi; se refac portretul (doar dacă schimbi părul, fața sau ținuta), poza întreagă și apoi toate reperele, singure. Vezi înainte și după și poți reveni.</p>
    <label>💇 Părul</label>${chips('ltHairC', LT_HAIR)}<input id="ltHair" maxlength="160" placeholder="ex. bob scurt, șaten deschis">
    <label style="margin-top:10px">👤 Fața</label>${chips('ltFaceC', LT_FACE)}<input id="ltFace" maxlength="160" placeholder="ex. sprâncene mai groase">
    <label style="margin-top:10px">👗 Ținuta de bază (cea din poze)</label><input id="ltOut" maxlength="160" placeholder="ex. blugi și pulover crem">
    ${young ? '' : '<label style="margin-top:10px">🧍 Corpul</label><div id="ltBody"></div>'}
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="ltGo" disabled>🎛️ Aplică</button></div>
    ${prev ? '<div class="btns"><button class="btn sm" id="ltBack" type="button">↩ Revino la aspectul de dinainte</button></div>' : ''}</div>`);
  const sync = () => { const n = ['#ltHair', '#ltFace', '#ltOut'].filter(s => $(s).value.trim()).length + (young ? 0 : bodyChanges(B0, B).length), b = $('#ltGo'); if(b){ b.disabled = !n; b.textContent = n ? `🎛️ Aplică (${n} ${n === 1 ? 'schimbare' : 'schimbări'})` : '🎛️ Aplică'; } };
  for(const [cid, iid] of [['#ltHairC', '#ltHair'], ['#ltFaceC', '#ltFace']]) $(cid).querySelectorAll('[data-lt]').forEach(b => b.onclick = () => {
    const inp = $(iid), t = b.dataset.lt, parts = inp.value.split(',').map(x => x.trim()).filter(Boolean), i = parts.indexOf(t);
    if(i >= 0) parts.splice(i, 1); else parts.push(t); inp.value = parts.join(', '); b.classList.toggle('on', i < 0); sync(); });
  ['#ltHair', '#ltFace', '#ltOut'].forEach(s => $(s).oninput = sync);
  if(!young) bodyEdBind($('#ltBody'), B, B0, sync, 'ltbH')();
  sync();
  const bk = $('#ltBack'); if(bk) bk.onclick = () => { closeSheet(); lookRevert(c); };
  $('#ltGo').onclick = () => {
    const ch = {hair:$('#ltHair').value.trim(), face:$('#ltFace').value.trim(), out:$('#ltOut').value.trim(), body:young ? null : (bodyChanges(B0, B).length ? {...B} : null)};
    closeSheet(); setTimeout(() => lookApply(c, ch, B0), 60);
  };
}
async function lookApply(c, ch, B0){
  const st = {ac:new AbortController(), por:null, vars:[]}, head = !!(ch.hair || ch.face || ch.out);
  openSheet(`<h4>🎛️ ${esc(c.name)}: înainte și după</h4><div class="pad"><p class="hint" id="ltMsg"><span class="spin"></span> Pregătesc schimbările…</p>
    <div class="ltcmp"><div><small>Înainte</small><div class="edpair"><figure><img data-k="${esc(c.photo)}" alt=""></figure>${c.photoFull ? `<figure><img data-k="${esc(c.photoFull)}" alt=""></figure>` : ''}</div></div>
    <div><small>După</small><div class="edpair" id="ltNewP"></div></div></div><div class="crgrid" id="ltGrid"></div>
    <div class="btns"><button class="btn" id="ltX">Renunță</button></div></div>`);
  hydrate($('.sheet'));
  const msg = $('#ltMsg'), grid = $('#ltGrid'), setMsg = t => { if(msg && msg.isConnected) msg.innerHTML = t; };
  $('#ltX').onclick = () => { st.ac.abort(); closeSheet(); };
  try{
    const ro = [ch.hair && 'păr: ' + ch.hair, ch.face && 'față: ' + ch.face, ch.out && 'ținută: ' + ch.out].filter(Boolean).join('; ');
    const en = head ? await ltEn(ro) : '';
    let base = await DB.get(c.photo); if(!base) throw new Error('Lipsește poza de profil.');
    if(head){
      setMsg('<span class="spin"></span> Fac portretul nou (aceeași persoană, doar cu schimbările tale)…');
      const ref = await profDesc(c).catch(e => (jErr(e,'lookApply'),null)), mdl = rwFor('ancorat') ? 'ancorat' : (S.wkChat || 'ancorat');
      const p = `Edit this exact photo: the same person, with exactly the same face and identity, skin, age, pose, framing, background and light. Change only this: ${en}. Make the change clearly visible; keep everything else exactly the same. ${STIL_TAG.photo}`;
      const bs = await genMany(p, base, null, {model:mdl, size:'768x1024', force:{two:false, px:1024}, p1:p, quiet:true, why:'profil'}, 2).catch(e => { throw e; });
      let best = null;
      for(let b of bs){ addUsage(c.id, imgPrice(), 'img', null, 'look'); try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'lookApply');}
        const fs = await faceDescs(b).catch(e => (jErr(e,'lookApply'),[])), d = fs.length && ref ? Math.min(...fs.map(f => fdist(f.d, ref))) : null;
        if(d != null && d < .5 && (!best || d < best.d)) best = {b, d}; }
      if(!best) throw new Error('portretul nou n-a ieșit cu aceeași față. Încearcă din nou sau schimbă mai puțin deodată.');
      st.por = best; base = best.b;
      const np = $('#ltNewP'); if(np){ np.innerHTML = `<figure><img src="${URL.createObjectURL(best.b)}" alt=""><figcaption>👤 ${idPct(best.d)}%</figcaption></figure>`; }
    }
    setMsg('<span class="spin"></span> Fac poza întreagă (2 variante)…');
    const bodyEn = ch.body ? crBodyEn({body:ch.body}) : '', cx = ch.body ? {...c, physEn:physWithBody(c.physEn, bodyEn, 'Body'), photoFull:undefined, bodySig:undefined, bodyFull:undefined, appZones:{...(c.appZones || crEmptyZ()), body:{...ch.body}}} : c;
    const draw = vs => { st.vars = vs; if(!grid.isConnected) return; grid.innerHTML = vs.map((v, i) => `<figure class="crv${v.st === 'ok' ? '' : ' ' + v.st}">${v.url ? `<img src="${v.url}" alt="" data-lv="${i}">` : '<div class="crph"></div>'}<figcaption>${crBadge(v)}</figcaption>${v.st === 'ok' && !v.fixing ? `<button type="button" class="btn sm pri" data-lk="${i}">✓ Păstrează</button>` : ''}</figure>`).join(''); };
    await fullVariants(cx, base, st.ac.signal, draw, 2, {change:ch.body ? bodyChangesEn(B0, ch.body) : ''});
    if(!grid.isConnected) return;
    const ok = st.vars.filter(v => v.st === 'ok');
    setMsg(ok.length ? 'Alege poza întreagă care îți place („✓ Păstrează”): portretul nou, poza întreagă și reperele se schimbă; poți reveni oricând din „🎛️ Reglează aspectul”.' : 'N-a ieșit nicio poză întreagă (serviciul de imagini a fost ocupat). Încearcă din nou.');
    grid.onclick = async e => {
      const pv = e.target.closest('[data-lv]'); if(pv){ const v = st.vars[+pv.dataset.lv]; viewImg(v.url, ok.map(x => x.url)); return; }
      const pk = e.target.closest('[data-lk]'); if(!pk || st.saving) return; st.saving = true; pk.disabled = true; pk.innerHTML = '<span class="spin"></span>';
      await lookKeep(c, st.por, st.vars[+pk.dataset.lk], ch, ro, en, bodyEn);
      closeSheet(); toast(`🎛️ ${c.name} are aspectul nou. Reperele se refac în fundal (cele vechi rămân până iese fiecare nou).`, 4500);
    };
  }catch(e){ if(e.name !== 'AbortError') setMsg('⚠️ ' + esc(e.message || 'N-a mers.')); }
}
async function lookKeep(c, por, full, ch, ro, en, bodyEn){
  if(c.visualIdentity?.locked) throw new Error('Deblochează identitatea înainte de schimbarea aspectului.');
  // aspectul de acum rămâne 30 de zile pentru „Revino”; un aspect și mai vechi se șterge
  const old = c.lookPrev; if(old){ for(const k of [old.photo, old.photoFull]) if(k && k !== c.photo && k !== c.photoFull) delImg(k).catch(e => jErr(e,'lookKeep')); }
  c.lookPrev = {at:Date.now(), photo:c.photo, photoFull:c.photoFull || null, fullBox:c.fullBox || null, physUser:c.physUser || '', physEn:c.physEn || '', appZones:c.appZones ? JSON.parse(JSON.stringify(c.appZones)) : null, fullOwn:!!c.fullOwn};
  if(por) c.photo = await saveImg(por.b);
  c.photoFull = await saveImg(full.blob); c.fullBox = full.chk && full.chk.box || null; delete c.bodyFull; delete c.bodySig; delete c.fullOwn; delete c.bsheetTry;
  if(ch.body){ c.appZones = c.appZones || crEmptyZ(); c.appZones.body = {...ch.body}; c.physEn = physWithBody(c.physEn, bodyEn, 'Body'); const rb = crBodyText({body:ch.body}); if(rb) c.physUser = physWithBody(c.physUser, rb, 'corp'); }
  if(ch.hair){ c.physUser = physWithBody(c.physUser, ch.hair, 'păr'); }
  if(ch.face){ c.physUser = physWithBody(c.physUser, ch.face, 'față'); }
  if(ch.out){ c.physUser = physWithBody(c.physUser, ch.out, 'ținută'); }
  if(en) c.physEn = physWithBody(c.physEn, en, 'Look');
  bodyRevBump(c, bodyEn || crBodyEn({body:bodyOf(c)}), [ch.body ? bodyChangesEn(c.lookPrev.appZones && c.lookPrev.appZones.body ? {...crEmptyZ().body, ...c.lookPrev.appZones.body} : crEmptyZ().body, ch.body) : '', en].filter(Boolean).join('; '));   // toate reperele sunt marcate „pentru aspectul de dinainte” și se refac
  delete c.kit; delete c.sheetFill; delete c.sheetTry; delete c.closeTry; kitRan.delete(c.id);
  await saveChars();
  if(aiReady()) (async () => { try{ const k = c.photoFull, b = await DB.get(k), t = await crBodyRead(b, c.id); if(c.photoFull === k){ c.bodyFull = {k, t}; await saveChars(); } }catch(e){jErr(e,'lookKeep');} })();
  if(profIs(c)) charProfile(profId, false);
  setTimeout(() => kitBuild(c, {gen:true, toast:true}).catch(e => jErr(e,'lookKeep')), 1500);
}
async function lookRevert(c){
  if(c.visualIdentity?.locked){toast('Deblochează identitatea înainte de restaurarea aspectului.');return;}
  const p = c.lookPrev; if(!p || !p.photo) return;
  confirmSheet(`Revii la aspectul de dinainte al lui ${c.name}? Reperele se refac pentru el, în fundal.`, '↩ Revino', async () => {
    const cur = {at:Date.now(), photo:c.photo, photoFull:c.photoFull || null, fullBox:c.fullBox || null, physUser:c.physUser || '', physEn:c.physEn || '', appZones:c.appZones ? JSON.parse(JSON.stringify(c.appZones)) : null, fullOwn:!!c.fullOwn};
    c.photo = p.photo; if(p.photoFull) c.photoFull = p.photoFull; else delete c.photoFull; c.fullBox = p.fullBox; c.physUser = p.physUser; c.physEn = p.physEn; if(p.appZones) c.appZones = p.appZones; else delete c.appZones; if(p.fullOwn) c.fullOwn = true; else delete c.fullOwn;
    delete c.bodyFull; delete c.bodySig; delete c.bsheetTry; delete c.kit; delete c.sheetFill; delete c.sheetTry; delete c.closeTry; kitRan.delete(c.id);
    c.lookPrev = cur; bodyRevBump(c, crBodyEn({body:bodyOf(c)}), 'back to the previous look'); await saveChars();
    toast(`↩ ${c.name} are din nou aspectul de dinainte. Reperele se refac în fundal.`, 3500);
    if(profIs(c)) charProfile(profId, false);
    setTimeout(() => kitBuild(c, {gen:true, toast:true}).catch(e => jErr(e,'lookRevert')), 1500);
  });
}

/* ───────── EDITOR ───────── */
let ed = null; // {id|null, photoBlob|null, photoKey}
function edModeSet(adv){ $('#vEdit').classList.toggle('ed-advanced', adv); $('#vEdit').classList.toggle('ed-simple', !adv); $('#edMode').textContent = adv ? '✨ Mod simplu' : '⚙️ Avansat'; $('#edMode').setAttribute('aria-pressed', String(adv)); }
const STUDIO_FIELDS = ['edAge','edElSpeed','edElStability','edElSimilarity','edElModel','edElAdaptive','edName','edTag','edAspect','edPersona','edLook','edStil','edSpeech','edGreet','edCallLang','edElVoice','edPrompt','edPromptEn','edOutfit','edDuoName','edDuoPersona','edDuoAspect','edDuoSpeech','edDuoRel'];
let studioDraftWrites = Promise.resolve();
// 17.76: o secțiune strânsă se deschide când ceva din ea cere atenția ta
const edFold = id => { const d = $('#' + id); d.hidden = false; d.open = true; };
function studioSource(source){
  ed.source = source;
  $('#edSource').hidden = source === 'edit';
  $('#edStudioWork').hidden = !source;
  $('#edStudioWork').classList.toggle('studio-upload', source === 'upload');
  $('#edNext').disabled = false; 
  $('#edCrea').classList.toggle('studio-source-hidden', source === 'upload' && !ownMode());
  $('#edFoldCreate').open = source === 'describe' || source === 'surprise'; $('#edFoldCreate').hidden = $('#edCrea').hidden || source === 'upload' && !ownMode();
  $('#edSource').querySelectorAll('[data-studio]').forEach(button => button.classList.toggle('on',button.dataset.studio === source));
}
function storeStudioDraft(){
  if(!ed || ed.id || ed.restoring || edSaving) return;
  const snapshot = {
    fields:Object.fromEntries(STUDIO_FIELDS.filter(id => $('#' + id)).map(id => [id,$('#' + id).value])),
    step:edStep, source:ed.source, photo:ed.photoBlob, full:ed.fullBlob, box:ed.fullBox,
    fullCheck:ed.fullBlob && ed.fullInput?.blob === ed.fullBlob ? ed.fullInput.check : null,
    ownBody:ed.ownBody, aiPortrait:ed.aiPortrait, fullTouched:ed.fullTouched, strict:$('#edStrict').checked,
    duo:$('#edDuo').checked, accent:ed.accent, bg:ed.bg, frame:ed.cr?.frame, prepare:$('#edPrepareRefs').checked,
    zones:ed.cr?.z ? JSON.parse(JSON.stringify(ed.cr.z)) : null, manual:!!ed.cr?.manual
  };
  studioDraftWrites = studioDraftWrites.catch(e => jErr(e,'storeStudioDraft')).then(() => DB.set('studio-draft',snapshot));
  studioDraftWrites.catch(_je => (jErr(_je,'storeStudioDraft'),setEdStatus('Ciorna nu a putut fi scrisă în stocarea locală.', 'err')));
}
function restoreStudioDraft(d){
  for(const id of STUDIO_FIELDS) if($('#' + id) && typeof d.fields?.[id] === 'string') $('#' + id).value = d.fields[id];
  Object.assign(ed,{photoBlob:d.photo instanceof Blob ? d.photo : null, fullBlob:d.full instanceof Blob ? d.full : null, fullBox:d.box,
    fullTouched:!!d.fullTouched, ownBody:d.ownBody, aiPortrait:!!d.aiPortrait, accent:d.accent || '', bg:d.bg || 'clar'});
  if(ed.fullBlob && d.fullCheck) ed.fullInput = {blob:ed.fullBlob,check:d.fullCheck};
  $('#edStrict').checked = d.strict !== false;
  $('#edPrepareRefs').checked = !!d.prepare;
  $('#edDuo').checked = !!d.duo; $('#edDuoBox').hidden = !d.duo;
  studioSource(['upload','describe','surprise'].includes(d.source) ? d.source : '');
  if(d.frame && CR_FRAMES[d.frame]) ed.cr.frame = d.frame;
  if(d.zones) ed.cr.z = d.zones;
  if(d.manual){ ed.cr.manual = true; ed.cr.enFor = crKey(); }
  crStyleSync(); drawLook(); renderEdPhoto(); edIdCard(); edGo(d.step || 1);
  setEdStatus('Ciornă reluată.');
}
function studioSuggestion(title, entries){
  const E = ed, fields = entries.filter(([,value]) => typeof value === 'string' && value.trim());
  if(!fields.length){ setEdStatus('Nu am primit o sugestie de aplicat.'); return; }
  setEdStatus('Sugestie gata pentru verificare.');
  confirmSheet(title + '\n' + fields.map(([id,value]) => {
    const label = document.querySelector('label[for="' + id + '"]')?.textContent.trim() || id;
    const old = $('#' + id).value.trim();
    return label + ': ' + (old && old !== value ? '„' + old + '” → ' : '') + '„' + value + '”';
  }).join('\n'), 'Aplică sugestia', () => {
    if(ed !== E) return;
    for(const [id,value] of fields) $('#' + id).value = value;
    crStyleSync(); drawEdPreview(); storeStudioDraft();
  });
  const titleNode = $('.sheet h4'); if(titleNode) titleNode.classList.add('studioSuggestionText');
}
function drawStudioReview(){
  const E = ed, name = $('#edName').value.trim() || 'Personaj fără nume';
  const source = $('#edPhoto img');
  const c = charById(E.id), savedBody = !E.fullTouched && !!c?.photoFull;
  const body = E.fullBlob || savedBody;
  const check = E.fullBlob && E.fullInput?.blob === E.fullBlob ? E.fullInput.check
    : savedBody && c.bodyInputCheck?.k === c.photoFull ? c.bodyInputCheck : null;
  const language = $('#edCallLang').selectedOptions[0]?.textContent || 'Automat';
  $('#edReview').innerHTML = `<div class="studioPreviewCard">${source?.src ? `<img src="${esc(source.src)}" alt="">` : '<div class="studioEmptyPortrait">Fără portret</div>'}<h3>${esc(name)}</h3><p>${esc($('#edTag').value)}</p></div>
    <div class="sec"><h3>În chat</h3><p>${esc($('#edGreet').value || 'Prima replică nu este setată.')}</p><h3>În apel</h3><p>${esc(language)}</p></div>
    <div class="sec"><h3>Pentru poze</h3><p>${E.photoBlob || E.photoKey ? 'Portret ales' : 'Portret lipsă'} · ${$('#edOutfit').value.trim() ? 'Aceleași haine mereu' : 'Haine după scenă'}</p><p>${body ? bodyInputLabel(check) : 'Fără poză cu tot corpul.'}</p></div>`;
}
async function studioVoice(){
  const id=$('#edElVoice').value.trim();
  if(id){ if(elActive) return; if(!S.elKey){toast('Configurează cheia ElevenLabs în Setări.');return;} try{await elSpeak(id,'Bună, iubi. Cum a fost ziua ta? Mi-a fost dor de tine.', 'ro',undefined,{elSpeed:$('#edElSpeed').value,elStability:$('#edElStability').value,elSimilarity:$('#edElSimilarity').value,elModel:$('#edElModel').value,elAdaptive:$('#edElAdaptive').value});}catch(e){if(e.name!=='AbortError')toast('ElevenLabs: '+e.message);} return; }
  const character = {...(charById(ed.id) || {}), callLang:$('#edCallLang').value, aspect:$('#edAspect').value, look:$('#edLook').value};
  if(!window.SpeechSynthesisUtterance || !window.speechSynthesis){ toast('Vocea nu este disponibilă pe acest dispozitiv.'); return; }
  const lang = callSpeechLang({c:character}), voice = callPhoneVoice(lang,character);
  if(callAmerican(character) && !voice){ toast('Activează o voce English (United States) în setările telefonului.'); return; }
  const samples = {en:'Hi, it’s good to see you.',es:'Hola, me alegra verte.',fr:'Bonjour, je suis ravi de te voir.',it:'Ciao, che bello vederti.',de:'Hallo, schön dich zu sehen.',ro:'Bună, mă bucur să te văd.'};
  const u = new SpeechSynthesisUtterance(samples[lang.slice(0,2)] || samples.ro);
  u.lang = lang; if(voice) u.voice = voice;
  if(callAmerican(character)) u._strictVoice = true; else u._rc = character;
  ttsCancel(); ttsPlay(u);
}
function studioReferenceHistory(){
  const E = ed, c = charById(E?.id);
  const history = c?.studioReferences || [];
  if(!history.length) return;
  const panel = openSheet(`<h4>Portrete de dinainte</h4><div class="crgrid pad">${history.map((ref,i) =>
    `<button type="button" class="crv" data-studio-ref="${i}"><img data-k="${esc(ref.key)}" data-t="m" alt=""><span>${ref.kind === 'portrait' ? 'Folosește ca portret' : 'Folosește pentru corp'}</span></button>`).join('')}</div><button type="button" class="btn" data-close>Închide</button>`);
  hydrate(panel);
  panel.onclick = async e => {
    const button = e.target.closest('[data-studio-ref]'); if(!button) return;
    const ref = history[Number(button.dataset.studioRef)];
    const image = ref && await DB.get(ref.key).catch(e => (jErr(e,'studioReferenceHistory'),null));
    if(ed !== E || !(image instanceof Blob)){ toast('Reperul nu mai este disponibil.'); return; }
    if(ref.kind === 'portrait') await onPhotoPicked(image);
    else await edUseAsBody(image,'separata');
    closeSheet();
  };
}
async function openEditor(id){
  try { await openEditorInit(id); } catch(error) {
    console.error('Character Creation:', error);
    toast('Editorul nu s-a putut deschide: ' + String(error.message || error), 7000);
  }
}
async function openEditorInit(id){
  preKitDrop();   // 11.6 (F1)
  const c = id ? charById(id) : null;
  edLeaveOK = false;
  ed = {id:c ? c.id : null, photoBlob:null, photoKey:c ? c.photo : null, fromChat:!$('#vChat').hidden || !$('#vProf').hidden};
  $('#edTitle').textContent = c ? c.name : 'Personaj nou';
  edModeSet(S.edAdv === 'on'); $('#edPresetStatus').textContent = 'Nu suprascrie câmpurile deja completate.';
  $('#edJson').hidden = !!c; $('#edStart').hidden = !!c; ed.preset = '';   // 9.79: „Creează rapid” doar la un personaj nou, în pasul 1 (derulează cu formularul)
  $$('#edPersonalityPresets button').forEach(b => b.classList.remove('on')); $$('#edLookPresets button').forEach(b => b.classList.toggle('on', (c?.stil || 'photo') === b.dataset.look));
  $('#edOutfit').value = c?.outfitLock || ''; $('#edStrict').checked = c ? !!c.strictIdentity : true;
  $('#edPrepareRefs').checked = !c && S.preKit !== 'off';
  const ageField = $('#edAge'); if(ageField) ageField.value = Number.isInteger(c?.age) ? String(c.age) : ''; $('#edName').value = c?.name || ''; $('#edTag').value = c?.tag || '';
  $('#edAspect').value = c?.aspect || ''; $('#edPersona').value = c?.persona || '';
  duoFill(c);   // 9.63
  $('#edCallLang').value = callLanguage(c) ? c.callLang : '';
  $('#edElVoice').value = c?.elVoice || '';
  const el=elSettings(c ?? {}); $('#edElSpeed').value=el.speed; $('#edElStability').value=el.stability; $('#edElSimilarity').value=el.similarity_boost; $('#edElModel').value=elModel(c ?? {}); $('#edElAdaptive').value=c?.elAdaptive==='on'?'on':'off';
  $('#edSpeech').value = c?.speech || ''; $('#edGreet').value = c?.greet || '';
  $('#edLook').value = c?.look || ''; $('#edStil').value = c?.stil || 'photo';
  ed.accent = c?.accent || ''; ed.bg = c?.bg || 'clar'; drawLook();
  $('#edDelWrap').hidden = !c;
  $('#edReferenceHistory').hidden = !c?.studioReferences?.length;
  $('#edNames').innerHTML = '';
  const E = ed; E.restoring = true;
  edGo(1);
  setEdStatus('');
  renderEdPhoto();
  crInit(c);
  show('vEdit');
  studioSource(c ? 'edit' : '');
  if(!c){
    await studioDraftWrites.catch(e => jErr(e,'openEditorInit'));
    const saved = await DB.get('studio-draft').catch(e => (jErr(e,'openEditorInit'),null));
    if(ed !== E) return;
    if(saved) { try { restoreStudioDraft(saved); } catch(error) { console.error('Studio draft:', error); setEdStatus('Ciorna nu a putut fi restaurată complet. Poți continua editarea.', 'err'); } }
  }
  E.restoring = false;
  $('#vEdit .scroll').scrollTop = 0;
}
let edStep = 1;
function edGo(n){
  edStep = Math.max(1, Math.min(4, n));

  $$('#vEdit .step').forEach(x => x.hidden = +x.dataset.step !== edStep);
  $$('#edSteps [data-s]').forEach(b => { const k = +b.dataset.s; b.classList.toggle('on', k === edStep); b.classList.toggle('done', k < edStep); });
  $('#edBack').style.visibility = edStep > 1 ? 'visible' : 'hidden';
  $('#edNext').textContent = edStep < 4 ? 'Continuă ›' : (ed && ed.id ? 'Salvează' : 'Creează personajul');
  $('#edSave').hidden = !(ed && ed.id);
  if(!$('#vEdit').hidden) $('#edScroll').scrollTop = 0;   // 17.76: pe un ecran încă ascuns, derularea cere așezarea lui și Chrome rămâne uneori cu tot ecranul înghețat
  if(edStep === 3) drawEdPreview();
  if(edStep === 4) drawStudioReview();
  storeStudioDraft();
}
async function drawEdPreview(){
  const box = $('#edPrev'); if(!box || !ed) return;
  const g = $('#edGreet').value.trim();
  if(!g){ box.innerHTML = '<div class="lbl">Previzualizare</div><div style="color:var(--tx3);font-size:.85rem;padding:0 4px">Scrie prima replică și o vezi aici, cum apare în conversație.</div>'; return; }
  let av = `<span class="av" style="background:${colorFor({id:ed.id || 'x'})}">${esc(($('#edName').value.trim() || '?')[0])}</span>`;
  const u = ed.photoBlob ? URL.createObjectURL(ed.photoBlob) : (ed.photoKey ? await imgUrl(ed.photoKey) : '');
  if(u) av = `<img class="av" src="${u}" alt="">`;
  box.innerHTML = `<div class="lbl">Previzualizare · ${esc($('#edName').value.trim() || 'Personaj')}</div><div class="m ai">${av}<div class="bub">${fmtMsg(g)}<span class="tm">${hhmm(Date.now())}</span></div></div>`;
}
function drawLook(){
  $('#edAcc').innerHTML = `<button type="button" data-a="" style="background:var(--grad)" class="${ed.accent ? '' : 'on'}" aria-label="Implicit"></button>` +
    ACCENTS.map(a => `<button type="button" data-a="${a}" style="background:${a}" class="${ed.accent === a ? 'on' : ''}"></button>`).join('');
  $$('#edBg button').forEach(b => b.classList.toggle('on', b.dataset.v === ed.bg));
}
async function renderEdPhoto(){
  const p = $('#edPhoto');
  let u = '';
  if(ed.photoBlob) u = URL.createObjectURL(ed.photoBlob);
  else if(ed.photoKey) u = await imgUrl(ed.photoKey);
  p.classList.toggle('has', !!u);
  p.innerHTML = u ? `<img src="${u}" alt=""><span class="chg">Schimbă poza</span>` : `<span><b>＋</b>Urcă o poză<br>sau generează una mai jos</span>`;
  $('#edRedesc').hidden = $('#edCheck').hidden = !u;
  $('#edNoPhotoHint').hidden = !!u;
  $('#edSurprise').hidden = !!u || !!(ed && ed.id);
  $('#edGenWrap').hidden = S.imgProv === 'none';
  $('#edGen').textContent = u ? '🎨 Altă poză din descriere' : '🎨 Fă-i poza din descriere';
  ownSync();
}
// 9.24: o poză de profil pusă altfel (urcată, portret din descriere, surpriză): poza întreagă și unghiurile nu mai sunt ale ei
function crReset(){ if(!ed) return; ed.fullTouched = true; ed.fullBlob = null; ed.fullBox = null; ed.bodyFull = null; ed.fullInput = null; ed.ownBody = ''; ed.angles = null; ed.readP = null; if(ed.cr){ ed.cr.chosen = -1; ed.cr.vars.forEach(v => v.keep = false); crRender(); } const av = $('#edAngleView'); if(av) av.innerHTML = ''; }
function setEdStatus(t, cls = ''){ const s = $('#edStatus'); s.className = 'status ' + cls; s.innerHTML = t; }
async function edPhotoBlob(){ return ed.photoBlob || (ed.photoKey ? await DB.get(ed.photoKey) : null); }
async function onPhotoPicked(file){
  const E = ed; if(!file || !E) return;
  let photo;
  try{ photo = await toJpeg(file, 2048, .92); }catch(e){jErr(e,'onPhotoPicked'); setEdStatus('Nu pot citi poza.', 'err'); return; }
  if(ed !== E) return;
  E.photoBlob = photo; E.aiPortrait = false; E.photoChk = null; crReset();
  await renderEdPhoto();
  if(ed !== E) return;
  studioSource(E.source || (E.id ? 'edit' : 'upload'));
  edIdCard(); edPairDraw(); storeStudioDraft();
}
async function runDescribe(){
  const E = ed; if(!E) return;
  const b = await edPhotoBlob(); if(!b || ed !== E) return;
  if(!aiReady()){ setEdStatus('Poza e pusă. Pentru descrierea automată, adaugă cheia în Setări.', 'err'); return; }
  setEdStatus('<span class="spin"></span> Analizez poza…');
  $('#edRedesc').disabled = true;
  try{
    const d = await describePhoto(b);
    if(ed !== E || $('#vEdit').hidden) return;
    studioSuggestion('Analiza portretului', [
      ['edAspect', d.aspect], ['edLook', d.look], ['edStil', d.stil],
      ['edOutfit', $('#edOutfit').value.trim() ? '' : d.outfit],
      ['edName', $('#edName').value.trim() ? '' : d.names[0]]
    ]);
  }catch(e){ setEdStatus('Descrierea a eșuat: ' + esc(e.message), 'err'); }
  $('#edRedesc').disabled = false;
}
function drawNames(list){
  const box = $('#edNames'), cur0 = $('#edName').value.trim();
  box.innerHTML = list.map(n => `<button type="button" class="${n === cur0 ? 'on' : ''}">${esc(n)}</button>`).join('');
  box.querySelectorAll('button').forEach(b => b.onclick = () => {
    $('#edName').value = b.textContent; $('#edTitle').textContent = b.textContent;
    box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawEdPreview();
  });
}
async function runNames(){
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  const btn = $('#edNameGen'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try{
    const ctx = [$('#edAspect').value.trim() && 'Aspect: ' + $('#edAspect').value.trim(), $('#edTag').value.trim() && 'Pe scurt: ' + $('#edTag').value.trim(),
      $('#edPersona').value.trim() && 'Personalitate: ' + $('#edPersona').value.trim().slice(0, 600)].filter(Boolean).join('\n') || '(nimic încă: propune nume variate, frumoase)';
    const out = await stream('Propui nume de personaje. Răspunzi doar cu JSON.', [{role:'user', text:
      `Propune 6 prenume pentru un personaj dintr-o aplicație de conversație, potrivite cu ce știm despre el:\n${ctx}\n\nVariază: românești, internaționale, unul mai neobișnuit. Fără nume de persoane celebre. Răspunde STRICT cu un array JSON de 6 texte.`}], {max:200, aux:true});
    const a = out.indexOf('['), b = out.lastIndexOf(']');
    const list = JSON.parse(out.slice(a, b + 1)).map(x => String(x).trim()).filter(x => x && x.length < 30).slice(0, 6);
    if(list.length){ drawNames(list); if(!$('#edName').value.trim()){ $('#edName').value = list[0]; drawNames(list); } }
  }catch(e){ toast('Numele n-au mers: ' + e.message, 3500); }
  btn.disabled = false; btn.textContent = '🎲 Alte nume';
}
const VIBES = [['romantic', '💞 Romantic'], ['aventura', '🧭 Aventură'], ['mister', '🕯️ Mister'], ['amuzant', '😄 Amuzant'], ['fantasy', '🐉 Fantasy'], ['sf', '🚀 SF'], ['cotidian', '☕ Din viața de zi cu zi'], ['oricare', '🎲 Orice']];
function surpriseSheet(){
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  let gen = 'oricare', vibe = 'oricare', stil = 'photo';
  openSheet(`<h4>🎲 Personaj surpriză</h4>
    <h5>Gen</h5><div class="chipset" id="spGen"><button data-v="femeie">Femeie</button><button data-v="bărbat">Bărbat</button><button data-v="oricare" class="on">Oricare</button></div>
    <h5>Atmosferă</h5><div class="chipset" id="spVibe">${VIBES.map(([v, l]) => `<button data-v="${v}" class="${v === 'oricare' ? 'on' : ''}">${l}</button>`).join('')}</div>
    <h5>Stil portret</h5><div class="chipset" id="spStil"><button data-v="photo" class="on">Foto realist</button><button data-v="anime">Anime</button><button data-v="illustration">Ilustrație</button><button data-v="3d">3D</button></div>
    <div class="pad btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="spGo">✨ Inventează</button></div>`);
  const pick = (id, set) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); set(b.dataset.v); });
  pick('#spGen', v => gen = v); pick('#spVibe', v => vibe = v); pick('#spStil', v => stil = v);
  $('#spGo').onclick = () => { closeSheet(); runSurprise(gen, vibe, stil); };
}
async function runSurprise(gen, vibe, stil){
  const E = ed;
  const vibeTxt = (VIBES.find(x => x[0] === vibe) || ['', ''])[1].replace(/^\S+\s/, '');
  setEdStatus('<span class="spin"></span> Inventez personajul…');
  $('#edSurprise').disabled = true;
  try{
    const out = await stream('Ești un scriitor de personaje memorabile. Scrii în română corectă, cu diacritice, fără liniuțe de dialog.', [{role:'user', text:
`Inventează un personaj original pentru o aplicație de conversație.
Gen: ${gen === 'oricare' ? 'alege tu' : gen}. Atmosferă: ${vibe === 'oricare' ? 'alege tu ceva surprinzător' : vibeTxt}.
Personajul e adult (peste 25 de ani), cu o meserie sau o ocupație concretă, un trecut, obiceiuri și o ciudățenie simpatică. Fără persoane reale sau celebre.
Răspunde STRICT cu JSON:
{"name":"prenume","nume":["încă 3 prenume alternative"],"tag":"o frază scurtă și atrăgătoare pentru card, max 90 de caractere","persona":"personalitate, trecut, ce-i place, cum se poartă, relația cu interlocutorul; 5-8 propoziții, la persoana a II-a (Ești…)","aspect":"înfățișarea, 4-6 propoziții: vârstă, față, ochi, păr, constituție, stil vestimentar","look":"same appearance in English as comma-separated tags for an image generator, max 60 words, face and hair first","speech":"stilul de vorbire în câteva cuvinte","greet":"prima replică, 1-3 propoziții, cu o acțiune între *asteriscuri*, care deschide o situație interesantă"}`}], {max:1500});
    if(ed !== E || $('#vEdit').hidden) return;
    const j = parseJSON(out);
    const t = k => faraLiniute(String(j[k] || '').trim());
    studioSuggestion('Personaj surpriză', [
      ['edName',t('name')], ['edTag',t('tag')], ['edPersona',t('persona')], ['edAspect',t('aspect')],
      ['edSpeech',t('speech')], ['edGreet',t('greet')], ['edLook',t('look')], ['edStil',stil], ['edPrompt',t('aspect')]
    ]);
  }catch(e){ setEdStatus('N-a mers: ' + esc(e.message), 'err'); }
  finally{ $('#edSurprise').disabled = false; }
}
async function runVerify(){
  const b = await edPhotoBlob(); if(!b){ toast('Urcă întâi o poză.'); return; }
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  const aspect = $('#edAspect').value.trim();
  if(!aspect){ runDescribe(); return; }
  const btn = $('#edCheck'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  setEdStatus('<span class="spin"></span> Compar descrierea cu poza…');
  try{
    const E = ed;
    const r = await verifyPhoto(b, aspect, $('#edLook').value.trim());
    if(ed !== E || $('#vEdit').hidden){ btn.disabled = false; btn.textContent = '🔍 Verifică'; return; }
    if(!r.fixes.length){ setEdStatus('✓ Descrierea se potrivește cu poza.', 'ok'); }
    else {
      setEdStatus(r.fixes.length + (r.fixes.length === 1 ? ' corectură propusă.' : ' corecturi propuse.'));
      openSheet(`<h4>🔍 Ce nu se potrivea cu poza</h4><ul class="fixes">${r.fixes.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <p style="margin-top:12px">Descrierea corectată:</p><p style="color:var(--tx)">${esc(r.aspect)}</p>
        <div class="pad btns"><button class="btn" data-close>Păstrez ce am</button><button class="btn pri" id="shOk">Aplică corecturile</button></div>`);
      $('#shOk').onclick = () => { $('#edAspect').value = r.aspect; $('#edLook').value = r.look; closeSheet(); setEdStatus('✓ Corecturi aplicate. Apasă Salvează.', 'ok'); };
    }
  }catch(e){ setEdStatus('Verificarea a eșuat: ' + esc(e.message), 'err'); }
  btn.disabled = false; btn.textContent = '🔍 Verifică';
}
async function runDraft(){
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  const E = ed;
  const btn = $('#edDraft'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try{
    const j = await draftCharacter({name:$('#edName').value.trim(), tag:$('#edTag').value.trim(), aspect:$('#edAspect').value.trim(), persona:$('#edPersona').value.trim()});
    if(ed !== E || $('#vEdit').hidden) return;
    studioSuggestion('Propunerea AI', [
      ['edPersona', j.persona], ['edName', j.name], ['edTag', j.tag],
      ['edSpeech', j.speech], ['edGreet', j.greet], ['edAspect', j.aspect === 'lasă gol' ? '' : j.aspect]
    ]);
  }catch(e){ toast('Nu a mers: ' + e.message, 4000); }
  finally{ btn.disabled = false; btn.textContent = '✨ Completează'; }
}
let edSaving = false;
function keepStudioReference(c, kind, key){
  const history = c.studioReferences ||= [];
  if(!history.some(item => item.kind === kind && item.key === key)) history.push({kind,key});
}
// 9.63: panoul „👯 Două personaje” din editor
const DUO_HINT = /(?<!\p{L})(două personaje|doua personaje|doi |două |doua |amândou|amandou|amândoi|amandoi|gemene|gemeni|surori|surorile|frați|frati|frații|fratii|colege de apartament|colegi de apartament|cuplu|prietene cele mai bune|cele mai bune prietene|el și ea|ea și el)(?!\p{L})/iu;
function duoFill(c){
  const on = duoOn(c) || !!(c && c.duo && c.duo.b && c.duo.on);
  $('#edDuo').checked = on; $('#edDuoBox').hidden = !on;
  const b = (c && c.duo && c.duo.b) || {};
  $('#edDuoName').value = b.name || ''; $('#edDuoPersona').value = b.persona || ''; $('#edDuoAspect').value = b.aspect || ''; $('#edDuoSpeech').value = b.speech || ''; $('#edDuoRel').value = (c && c.duo && c.duo.rel) || '';
  if(c && c.duo && c.duo.a && on) $('#edName').value = c.duo.a.name;
  duoHintSync();
}
function duoHintSync(){ const t = [$('#edPrompt') && $('#edPrompt').value, $('#edPersona').value, $('#edAspect').value].join(' '); $('#edDuoHint').hidden = $('#edDuo').checked || !DUO_HINT.test(t); }
function duoRead(){
  if(!$('#edDuo').checked) return null;
  const a = $('#edName').value.trim(), n = $('#edDuoName').value.trim();
  if(!n){ toast('Pune numele celui de-al doilea personaj.'); $('#edDuoName').focus(); return false; }
  if(pnorm(n) === pnorm(a)){ toast('Cele două personaje au nevoie de nume diferite.'); $('#edDuoName').focus(); return false; }
  const all = [$('#edPersona').value, $('#edDuoPersona').value, $('#edDuoAspect').value].join(' ');
  if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(all)){ toast('Personajele trebuie să fie adulte.'); return false; }
  return {on:true, a:{name:a}, b:{name:n, persona:$('#edDuoPersona').value.trim(), aspect:$('#edDuoAspect').value.trim(), speech:$('#edDuoSpeech').value.trim()}, rel:$('#edDuoRel').value.trim()};
}
async function duoSplitDesc(){
  const src = [$('#edPrompt') && $('#edPrompt').value.trim(), $('#edName').value.trim() && 'Nume: ' + $('#edName').value.trim(), $('#edPersona').value.trim(), $('#edAspect').value.trim()].filter(Boolean).join('\n');
  if(src.length < 20){ toast('Scrie întâi descrierea (cu cele două personaje), apoi apasă din nou.'); return; }
  if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test(src)){ toast('Personajele trebuie să fie adulte.'); return; }
  if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; }
  const b = $('#edDuoSplit'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Le despart…';
  try{
    const j = await crAskJSON('Desparți o descriere în două personaje de poveste, distincte. Răspunzi DOAR cu JSON valid, în română.',
`Descrierea scrisă de utilizator (conține două personaje):
${src}
Despart-o în DOUĂ personaje adulte (21+), fiecare cu: "name" (numele din descriere; dacă lipsește, unul potrivit), "persona" (cine e, ce-i place, cum se poartă, relația cu utilizatorul, 3-6 propoziții, fidel descrierii, completând firesc), "aspect" (cum arată, fără haine trecătoare: vârstă, față, păr, corp, semne; doar ce reiese din descriere, completat discret), "speech" (cum vorbește, 4-10 cuvinte, clar diferit de celălalt). Plus "rel": ce relație au ele două între ele (o propoziție). Nu amesteca trăsăturile unuia cu ale celuilalt.
JSON: {"a":{"name":"","persona":"","aspect":"","speech":""},"b":{"name":"","persona":"","aspect":"","speech":""},"rel":""}`, 1400);
    const A = j.a || {}, B = j.b || {}, cl = v => faraLiniute(String(v || '')).trim();
    if(!cl(A.name) || !cl(B.name)) throw new Error('n-am găsit două personaje în descriere');
    if(typeof CR_MINOR !== 'undefined' && CR_MINOR.test([A.persona, A.aspect, B.persona, B.aspect].join(' '))) throw new Error('personajele trebuie să fie adulte');
    $('#edName').value = cl(A.name).slice(0, 40); $('#edPersona').value = cl(A.persona); $('#edAspect').value = cl(A.aspect); if(!$('#edSpeech').value.trim()) $('#edSpeech').value = cl(A.speech).slice(0, 200);
    $('#edDuoName').value = cl(B.name).slice(0, 40); $('#edDuoPersona').value = cl(B.persona); $('#edDuoAspect').value = cl(B.aspect); $('#edDuoSpeech').value = cl(B.speech).slice(0, 200); $('#edDuoRel').value = cl(j.rel).slice(0, 160);
    $('#edDuo').checked = true; $('#edDuoBox').hidden = false; duoHintSync();
    toast('👯 ' + $('#edName').value + ' și ' + $('#edDuoName').value + ': verifică și corectează ce vrei');
  }catch(e){ toast('N-a mers: ' + (e.message || e), 4000); }
  finally{ b.disabled = false; b.textContent = '✨ Împarte descrierea în două personaje'; }
}
async function saveEditor(){
  if(edSaving || !ed) return;
  edSaving = true;
  try{ await saveEditorNow(); }
  catch(e){ toast('Salvarea a întâmpinat o eroare: ' + String(e.message || e),6500); }
  finally { edSaving = false; }
}
async function persistEditorCharacter(target, draft, baseline, isNew){
  const fields = [...new Set([...Object.keys(draft),...Object.keys(baseline)])]
    .filter(k=>JSON.stringify(draft[k]) !== JSON.stringify(baseline[k]));
  const previous = fields.map(k=>({k,had:Object.hasOwn(target,k),value:target[k]}));
  for(const k of fields){ if(Object.hasOwn(draft,k)) target[k] = draft[k]; else delete target[k]; }
  if(isNew) chars.push(target);
  try{ await saveChars(); }
  catch(error){
    if(isNew){ const index = chars.indexOf(target); if(index >= 0) chars.splice(index,1); }
    for(const {k,had,value} of previous){
      if(Object.hasOwn(target,k) !== Object.hasOwn(draft,k) || !Object.is(target[k],draft[k])) continue;
      if(had) target[k] = value; else delete target[k];
    }
    throw error;
  }
}
async function saveEditorNow(){
  let name = $('#edName').value.trim();
  if(!name){ edGo(1); toast('Pune un nume.'); $('#edName').focus(); return; }
  const ageField = $('#edAge'), ageRaw = ageField?.value.trim() || '';
  if(ageField?.validity.badInput || (ageRaw && (!/^\d{1,3}$/.test(ageRaw) || Number(ageRaw)>130))){ edGo(1); toast('Vârstă invalidă.'); $('#edAge').focus(); return; }
  const duo = duoRead(); if(duo === false) return;   // 9.63
  const E = ed, existing = E.id ? charById(E.id) : null;
  if(E.id && !existing) throw Error('Personajul nu mai există.');
  const isNew = !existing;
  const prepare = $('#edPrepareRefs').checked;
  const P = isNew && !duo && E.photoBlob && preKit && !preKit.dead && preKit.blob === E.photoBlob ? preKit : null;
  const target = existing || P?.c || {id:uid(),created:Date.now()};
  if((E.photoBlob && viProtected(target,target.photo)) || (E.fullTouched && viProtected(target,target.photoFull))){toast('Deblochează identitatea înainte de schimbarea portretului.');return;}
  const baseline = structuredClone(target), retire = new Set(), created = [];
  const writeImage = async blob=>{ const key = await saveImg(blob); created.push(key); return key; };
  let c = structuredClone(baseline);
  if(ageField) { if(ageRaw) c.age = Number(ageRaw); else delete c.age; }
  try{
    if(E.photoBlob && P) c.aiPortrait = !!E.aiPortrait;
    else if(E.photoBlob){ const old = c.photo; c.photo = await writeImage(E.photoBlob); if(old) keepStudioReference(c, 'portrait', old); c.aiPortrait = !!E.aiPortrait;
      // 9.26: avatarele vii și unghiurile făcute automat erau ale feței vechi: se scot (altfel avatarul și pozele din chat arătau altă persoană)
      if(old && c.avs){ for(const k of Object.values(c.avs)) retire.add(k); delete c.avs; c.avLive = false; }
      if(old && c.avClips){ for(const x of Object.values(c.avClips)) if(x && x.k) retire.add(x.k); delete c.avClips; }
      if(old && c.refsAuto && !E.angles?.length){ for(const k of c.refs || []) retire.add(k); c.refs = []; delete c.refsAuto; c.refBoxes = {}; }
      }   // 11.0 (C4): fișa feței veche nu se mai șterge: la completarea pachetului se compară cu portretul nou și rămân unghiurile care se potrivesc
    await crSave(c,E,P,writeImage,retire);
    if(ed !== E || (P && (preKit !== P || P.dead))) throw Error('Ciorna s-a schimbat înainte de salvare.');
    const editedAspect=$('#edAspect').value.trim();
    if(editedAspect!==String(c.aspect||'')){const a=photoAgeSource({aspect:editedAspect}); if(a.age!=null)c.photoAgeManual=a.age; else delete c.photoAgeManual;}
    Object.assign(c, {name, tag:$('#edTag').value.trim(), aspect:$('#edAspect').value.trim(), persona:$('#edPersona').value.trim(),
      outfitLock:$('#edOutfit').value.trim(), strictIdentity:$('#edStrict').checked, callLang:$('#edCallLang').value, elVoice:$('#edElVoice').value.trim(), elSpeed:$('#edElSpeed').value, elStability:$('#edElStability').value, elSimilarity:$('#edElSimilarity').value, elModel:$('#edElModel').value, elAdaptive:$('#edElAdaptive').value, speech:$('#edSpeech').value.trim(), greet:$('#edGreet').value.trim(), look:$('#edLook').value.trim(), stil:$('#edStil').value,
      accent:ed.accent || '', bg:ed.bg || 'clar'});
    if(duo){ const o = c.duo || {}; c.duo = {...o, ...duo, a:{...(o.a || {}), ...duo.a}, b:{...(o.b || {}), ...duo.b}}; duoFix(c); c.name = duo.a.name + ' & ' + duo.b.name; }
    else if(c.duo){ c.duo.on = false; }
    if(prepare && sheetOn(c)){ c.referenceSetup = c.photo; delete c.referenceAutoOff; }
    else if(isNew) c.referenceAutoOff = !prepare;
    await persistEditorCharacter(target,c,baseline,isNew);
  }catch(error){
    await Promise.allSettled(created.map(key=>delImg(key)));
    throw error;
  }
  c = target;
  if(P && preKit === P){ preKit = null; clearTimeout(preKitT); try{ localStorage.removeItem('taifas-prekit'); }catch(e){jErr(e,'saveEditorNow');} }
  else if(isNew && preKit && ed === E) preKitDrop();
  if(retire.size){
    const referenced = chars.map(character=>JSON.stringify(character));
    for(const key of retire) if(key && !referenced.some(character=>character.includes(JSON.stringify(key)))) delImg(key).catch(e => jErr(e,'saveEditorNow'));
  }
  if(duo){
    groups.forEach(g=>{ if(g.members.includes(c.id)) g.members = g.members.filter(x=>x !== c.id); });
    await saveGroups().catch(_je => (jErr(_je,'saveEditorNow'),toast('Personajul a fost salvat. Grupurile nu au putut fi actualizate.')));
  }
  // dacă salutul s-a schimbat și conversația are doar salutul, îl înlocuim
  if(!isNew && baseline.greet !== c.greet){
    try{
      const ch = await loadChat(c, c.thread || 'main');
      if(ch.msgs.length <= 1 && !ch.msgs.some(m => m.role === 'user' || m.img)){ ch.msgs = c.greet ? [greetMsg(c)] : []; await chatWrite(chatKey(c.id, c.thread), ch); }
    }catch(e){jErr(e,'saveEditorNow'); toast('Personajul a fost salvat. Salutul din conversație nu a putut fi actualizat.'); }
  }
  if(ed !== E) return;
  const fromChat = ed.fromChat; ed = null;
  if(isNew){ await studioDraftWrites.catch(e => jErr(e,'saveEditorNow')); await DB.del('studio-draft').catch(e => jErr(e,'saveEditorNow')); }
  if(prepare && c.referenceSetup === c.photo) kitEnsure(c,{gen:true,toast:true,delay:200});
  // 9.84: fidelitatea se pregătește de la creare: poza întreagă (dacă lipsește), apoi fișa de identitate, în fundal
   // 11.6 (F1)   // 9.92: pachetul de identitate (poza întreagă, fișele, măsurătorile), în fundal
  if(fromChat){ history.back(); return; }      // popstate redeschide conversația, actualizată
  history.replaceState({v:'vChat'}, '');
  openChat(c.id, false);
}
async function deleteChar(cc){
  const c = cc || (ed && charById(ed.id)); if(!c) return;
  confirmSheet(`Ștergi ${c.name} și toată conversația?`, 'Șterge', async () => {
    if(busy && live && live.c === c){ live.ch.dead = true; busy.abort(); }
    for(const t of threadsOf(c)){
      const ch = await DB.get(chatKey(c.id, t.id));
      if(ch) for(const m of ch.msgs) await purgeMsg(m, null);
      await chatDrop(chatKey(c.id, t.id));
    }
    await delImg(c.photo); for(const p of c.keptPics || []) await delImg(p.k).catch(e => jErr(e,'deleteChar'));   // 17.30
    if(c.duo && c.duo.b && c.duo.b.photo && !c.duo.bRef) await delImg(c.duo.b.photo).catch(e => jErr(e,'deleteChar'));   // 9.64; 14.3: nu poza unui personaj de-al tău
    for(const k of Object.values(c.avs || {})) await delImg(k).catch(e => jErr(e,'deleteChar'));
    for(const x of Object.values(c.avClips || {})) if(x && x.k) await delImg(x.k).catch(e => jErr(e,'deleteChar'));   // 12.3
    for(const x of c.stickers || []) await delImg(x.k).catch(e => jErr(e,'deleteChar'));
    for(const k of c.refs || []) await delImg(k).catch(e => jErr(e,'deleteChar'));
    for(const k of fidImgKeys(c)) await delImg(k).catch(e => jErr(e,'deleteChar'));   // 10.0: pozele setului-etalon și decupajele semnelor
    for(const x of [...((c.sheet && c.sheet.v) || []), ...((c.bsheet && c.bsheet.v) || [])]) await delImg(x.k).catch(e => jErr(e,'deleteChar'));   // 9.83 / 9.85
    if(c.photoFull) await delImg(c.photoFull).catch(e => jErr(e,'deleteChar'));   // 9.24
    for(const p of feedCache.filter(p => p.cid === c.id)) if(p.img) await delImg(p.img).catch(e => jErr(e,'deleteChar'));
    feedCache = feedCache.filter(p => p.cid !== c.id); await saveFeed();
    chars = chars.filter(x => x !== c); await saveChars();
    if(groups.some(g => g.members.includes(c.id))){ groups.forEach(g => g.members = g.members.filter(id => id !== c.id)); await saveGroups(); }   // 9.44
    ed = null; profId = null; closeSheet(); goHome(); toast('🗑️ ' + c.name + ' a fost șters.');   // Înapoi ulterior nu mai poate redeschide un personaj șters (popstate verifică charById)
  });
}

