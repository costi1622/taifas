/* Taifas 17.39 — clipurile din chat: regia, generarea, verificarea mișcării, variantele și reluarea.
   Înainte: mișcarea era scrisă fără să se știe cum arată cadrul de start, iar cererea avea ~1.600 de caractere, mai ales interdicții,
   dintre care una („ține mâinile goale”) contrazicea mișcări ca „amestecă în oală”. O cerere fără etichetă primea o mișcare la întâmplare.
   Acum: Claude vede cadrul de start și scrie mișcarea exact pentru el (clipDirect); cererea e scurtă și spune ce SE VEDE (clipPrompt);
   clipul gata e verificat și ca mișcare: stă pe loc, sare, mâini sau obiecte greșite, acțiune nefăcută (clipQuality) → o refacere, cu motivul.
   Pragurile de față și corp (VCHK, vidCheck, vidImproved) sunt neschimbate. Pozele care nu sunt îmbrăcate merg pe drumul de dinainte, neatins. */
function clipClothed(m, idea){ const e = m.photoDiagnostic?.requestedExposure; return (!e || e === 'clothed') && exposureMode(String(m.scene || '')) === 'clothed' && exposureMode(String(idea || '')) === 'clothed'; }
const clipOne = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* ── 17.41: cererea ta și discuția hotărăsc clipul ÎNAINTE de poza de start ──
   Înainte, poza de start se făcea ca o poză obișnuită („unde e acum”, de obicei un selfie), iar cererea de video ajungea abia la regizor,
   care nu mai putea schimba cadrul: „dansează” pornea dintr-un selfie. Acum un singur apel citește conversația și întoarce ce trebuie
   să se vadă (must), mișcarea și cadrul din care se poate face. Cu `wait`, dacă ea a întrebat ce vrei să vezi, așteaptă răspunsul. */
function clipRequest(ch, m){
  const i = ch.msgs.indexOf(m), us = ch.msgs.slice(0, i < 0 ? undefined : i).reverse().filter(x => x.role === 'user' && x.text), um = us[0]; if(!um) return '';
  if(ch.msgs.slice(ch.msgs.indexOf(um) + 1, i < 0 ? undefined : i).some(x => x !== m && x.role === 'ai' && !x.pending)) return '';   // 17.42: la cererea asta a răspuns deja; un mesaj scris de ea mai târziu nu e o cerere nouă
  const vw = videoWant(um.text); if(vw === 'da' || vw === 'poate' && m && ch.nextVid?.mid === m.id) return um.text;   // 17.74
  if(vw === 'nu'){ delete ch.vidWant; return ''; }
  const w = ch.vidWant; if(!w) return '';
  if(us.filter(x => x.ts > w.ts).length > 2 || Date.now() - w.ts > 36e5 || !(um.ts > w.ts)){ delete ch.vidWant; return ''; }
  return `${w.t}\n(then, after being asked:) ${um.text}`;
}
/* 17.42: un clip vine doar când l-ai cerut. Cu „Și când vrea ea”, cel mult unul la 25 de mesaje și niciodată în locul unei poze cerute.
   Altfel eticheta [video:] a personajului (copiată din mesajele lui de dinainte) devine poză obișnuită. */
const VID_SAID = /\s*\*[^*\n]*(?:video|clip|filmule[țt])[^*\n]*\*/giu;
function clipAllowed(c, ch, m){
  if(clipRequest(ch, m)) return true;
  if(S.vid !== 'on' || photoAsk(ch, m)) return false;
  const i = ch.msgs.indexOf(m); return !ch.msgs.slice(0, i < 0 ? undefined : i).slice(-25).some(x => x.vid || x.vidPlan || x.vidErr);
}
function clipTagOff(c, ch, m, frame){
  const pic = !!photoAsk(ch, m) || canAutoPhoto(c); if(ch.nextVid && ch.nextVid.mid === m.id) delete ch.nextVid;
  if(pic) ch.nextShot = {t:frame, mid:m.id}; else if(ch.nextShot && ch.nextShot.mid === m.id) delete ch.nextShot;
  const bare = m.text.replace(VID_RE, '').replace(VID_SAID, '').trim();
  m.text = pic ? (bare + '\n*îți trimite o poză*').trim() : bare || m.text.replace(VID_RE, '').trim();
}
// în istoricul trimis personajului, clipurile vechi sunt o notă, nu o acțiune de copiat
const clipHist = m => (m.vid || m.vidPlan) && !m.text ? '(clipul pe care l-ai cerut a ajuns)' : String(m.text || '').replace(VID_SAID, '').trim();
function clipAsk(c, ch, m, request, o = {}){
  if(!aiReady()) return null;
  const nv = ch.nextVid || {}, tag = !!nv.motion, frame = o.frame ?? (ch.nextShot && (!m || ch.nextShot.mid === m.id) ? ch.nextShot.t : ''), motion = nv.motion || '';
  const ex = chatPhotoExposure(ch, null); if((ex && ex !== 'clothed') || [request, frame, motion].some(t => exposureMode(String(t || '')) !== 'clothed')) return null;
  const fid = vidFid(), asked = vidRequestedSec(request);
  return {request:clipOne(request, 900), motion:clipOne(motion, 400), frame:clipOne(frame, 600), max:vidMaxSec(fid), sec:asked != null || S.vidS !== 'auto' ? vidSec(fid, {requested:asked, motion}) : 0, canWait:!!request && !tag && !o.go, ...(ch.vidWant ? {again:true} : {})};
}
const clipPlanText = (c, u, p) => `
THIS PHOTO IS THE FIRST FRAME OF A SHORT VIDEO that ${c.name} films now and sends to ${u} (${p.sec ? p.sec : 'at most ' + p.max} seconds, one take, no sound). Plan the video first, then the first frame that makes it possible.
${p.request ? `${u.toUpperCase()}'S VIDEO REQUEST, verbatim, HIGHEST PRIORITY: «${p.request}»\n` : ''}${p.frame ? `Start scene already chosen (keep it, unless the request contradicts it): ${p.frame}\n` : ''}${p.motion ? `What she does, already chosen: ${p.motion}\n` : ''}V1. Read the request together with the messages it points to ("asta", "cum ziceai", "acum", something just agreed, promised or happening between them). The video shows exactly that: the same action, object, place, outfit and mood, nothing swapped for something easier. ${p.request ? '' : 'If nothing specific was asked, show what she is doing right now according to the latest messages.'}
V2. "must": what ${u} has to SEE in the video to say "yes, this is what I asked for". 1 to 4 checks, in the order they happen, each one visible from outside and possible in that time. Every concrete detail of the request is in "must" or in "need".
V3. The first frame is the moment just BEFORE the action begins. Everything needed is already in it and visible: enough of the body, the right place and outfit, the objects within reach. List these in "need" and write them in "shot". The object limits in rule 7 do not apply to what this video needs; add nothing else.
V4. Camera: "selfie" only when one free hand and the upper body are enough. For both hands, cooking, dancing, walking, showing an outfit or the whole body: "phone propped up with timer", the whole action area in the frame, both hands free. This replaces rule 4b for the camera.
V5. Fully clothed, everyday, non-explicit movement.${p.canWait && p.again ? `\nV6. "wait": true ONLY if ${u}'s latest message drops the video or moves on to something else. Otherwise false.` : p.canWait ? `\nV6. "wait": true ONLY if ${c.name}'s latest message clearly asks ${u} what to film, or clearly refuses or postpones. Otherwise false.` : ''}
`;
const CLIP_KEYS = p => `"clip":{${p.canWait ? '"wait":false,' : ''}"must":[{"en":"short check, visible in the video","ro":"același lucru în română, cel mult 8 cuvinte"}],"need":["object, garment or place the first frame must contain, max 4"],"grab":"the one object that must be lifted or carried in her hand, or empty","action":"45-75 English words, present tense: every check in order, which hand does what, contact with objects in steps, then a small reaction","end":"the pose in the last moment, 15-30 English words; if she lifted something it is still in her hand at chest height, unless she was asked to put it back; whole face visible","still":"what the other arm or hand does the whole time, max 16 English words","camera":"max 10 English words","sec":${p.sec || `4 to ${p.max}, enough for all the checks at natural speed`},"ro":"filmarea pe românește, cel mult 14 cuvinte"},\n `;
const clipMust = a => (Array.isArray(a) ? a : []).map(x => typeof x === 'string' ? {en:clipOne(x, 120), ro:clipOne(x, 90)} : {en:clipOne(x?.en, 120), ro:clipOne(x?.ro || x?.en, 90)}).filter(x => x.en).slice(0, 4);
const clipEnd1 = (t, n) => clipOne(t, n).replace(/[.\s]+$/, ''), clipGrab = t => clipOne(t, 40).replace(/^(none|empty|nothing|-)$/i, '');
function clipPlanOf(j, p){
  if(!j || typeof j !== 'object') return null; if(p.canWait && j.wait === true) return {wait:true, need:[], must:[]};
  const action = clipEnd1(j.action, 700); if(action.length < 20 || exposureMode(action) !== 'clothed') return null;
  const sec = Math.round(+j.sec), need = (Array.isArray(j.need) ? j.need : []).map(x => clipOne(x, 80)).filter(Boolean).slice(0, 4);
  return {action, end:clipEnd1(j.end, 320), still:clipEnd1(j.still, 160), camera:clipEnd1(j.camera, 120), grab:clipGrab(j.grab), need, objects:[clipGrab(j.grab)].filter(Boolean), must:clipMust(j.must), sec:p.sec || (sec >= 4 ? Math.min(p.max, sec) : 0), ro:clipOne(j.ro, 140), req:p.request};
}
/* Regizorul. Întoarce {action, end, camera, objects, sec, ro} sau null (fără AI: rămâne mișcarea scrisă). */
async function clipDirect(c, start, idea, m, o = {}){
  if(!aiReady()) return null;
  const mode = chatMediaRules(m.scene || '', '').mirror ? 'a mirror selfie: the phone she films with is visible in her hand in the mirror and stays there' : photoCameraMode(m.scene || '') === 'direct' ? 'a selfie: one of her arms holds the phone just outside the frame and stays there, so only the other hand is free' : 'filmed by a phone held or propped by someone else, outside the frame';
  const j = await evalJSON('You direct very short, realistic phone videos. You see the exact first frame. Everyday, non-explicit movement only. Answer with JSON only.', [{role:'user', images:[await blobToB64(await toJpeg(start, 896, .86))], text:
`The image is the first frame of a ${o.fixed ? o.sec : '4 to ' + o.max}-second video of ${c.name}. It is ${mode}.
What should happen (may be in Romanian): "${clipOne(idea, 500) || 'nothing specific was asked: choose one small, natural moment that fits this frame and mood'}"${o.said ? `\nWhat she wrote just before: "${clipOne(o.said, 260)}"` : ''}${o.plan ? `\nAlready planned: ${o.plan.action}. The last frame is already fixed: ${o.plan.end}.\nALL of these must be clearly seen, in this order: ${o.plan.must.map((x, i) => `${i + 1}) ${x.en}`).join(' ')}\nKeep this plan. Only adapt it to what the image really shows: which hand is free, where the objects are, how she sits or stands.` : ''}

Plan ONE continuous take that really starts from this pose:
- one main action that fulfils the request, then one small reaction (a look, a smile). It must fit the time at natural, unhurried speed.
- use only what is visible. If the request needs something that is not in the frame, choose the closest action that works without it. If she already holds something, say what she does with it.
- say where each visible hand starts, what it touches and where it ends. Name the working hand by its place in the picture ("the hand on the right side of the picture, next to the mug"), and pick the hand that is free and closest. Weight, contact and balance must be believable.
- if she picks something up, describe the contact in steps: fingers close around it, it leaves its place, it travels together with the hand. Finish with it STILL IN HER HAND at chest height, her face fully visible, because the last frame is given to the video model as a picture and must prove the action. Only if the request clearly asks her to put it back, do that.
- her face stays visible and mostly toward the camera; at most a gentle turn of the head. If she is asked to spin or walk, keep it partial and slow.
- add one secondary movement (hair, fabric, steam, light, background).
- describe only what IS seen, in the present tense, with concrete verbs. No "no", "without", "avoid".
JSON: {"action":"45-75 English words","end":"the pose in the very last moment, 15-30 English words, same place and framing","camera":"how the phone moves, at most 10 English words","objects":["what she touches or holds, visible in the frame"],"grab":"the one object that must be lifted or carried in her hand, or empty","still":"what the other arm or hand does the whole time, 6-16 English words (in a selfie: the arm at that side of the picture stays stretched toward the camera, holding the phone)","sec":${o.fixed ? o.sec : '4 for a glance or smile, 5-6 for one action, up to ' + o.max + ' for two'},"must":[{"en":"what has to be seen, 1 to 4 short checks in order","ro":"în română, cel mult 8 cuvinte"}],"ro":"mișcarea pe românește, cel mult 14 cuvinte"}`}], {max:1200, cid:c.id, aux:true, tag:'pozeai'}, x => x && String(x.action || '').trim().length > 20);
  const sec = Math.round(+j.sec);
  return {action:clipOne(j.action, 700).replace(/[.\s]+$/, ''), end:clipOne(j.end, 320).replace(/[.\s]+$/, ''), camera:clipOne(j.camera, 120).replace(/[.\s]+$/, ''), objects:(Array.isArray(j.objects) ? j.objects : []).map(x => clipOne(x, 40)).filter(Boolean).slice(0, 4), grab:clipOne(j.grab, 40).replace(/^(none|empty|nothing|-)$/i, ''), still:clipOne(j.still, 160).replace(/[.\s]+$/, ''), sec:sec >= 4 ? sec : 0, ro:clipOne(j.ro, 140), must:clipMust(j.must), ...(o.plan ? {must:o.plan.must.length ? o.plan.must : clipMust(j.must), end:o.plan.end || clipOne(j.end, 320), grab:o.plan.grab, ro:o.plan.ro || clipOne(j.ro, 140)} : {})};
}
function clipPrompt(d, sec, two, fix){
  return [`Candid phone video, one continuous ${sec}-second take, real everyday moment.`, `${d.action}.`, d.must?.length > 1 ? `Clearly seen, in this order: ${d.must.map(x => x.en).join('; ')}.` : '', d.grab ? `There is one ${d.grab}: it moves together with the hand that holds it, and its old place is empty while she holds it.` : '', d.still ? `All the time: ${d.still}.` : '', two && d.end ? `By the end: ${d.end}.` : '', d.camera ? `Camera: ${d.camera}.` : 'Camera: steady handheld phone.', fix ? `Clearly visible: ${fix}.` : '',
    `She stays the same person as in the first frame from start to finish: same face, hair, body proportions and clothes${d.objects.length ? `; the ${d.objects.join(', ')} ${d.objects.length > 1 ? 'keep' : 'keeps'} the same shape and color` : ''}. Same place and light. Natural speed, real weight and contact, soft blinking and breathing.`].filter(Boolean).join(' ');
}
/* ── verificarea mișcării: întâi pe telefon (gratuit), apoi 6 cadre văzute de modelul din fundal ── */
const CLIPQ = {still:1.6, jump:24, times:5, same:.02};   // sub `same` cadrele sunt identice la virgulă: telefonul n-a decodat clipul, nu e o dovadă că stă pe loc
async function clipSamples(blob, n = 15){
  const u = URL.createObjectURL(blob), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  try{
    await new Promise((res, rej) => { v.addEventListener('loadeddata', res, {once:true}); v.addEventListener('error', () => rej(new Error('clipul nu se poate citi')), {once:true}); setTimeout(() => rej(new Error('clipul se încarcă prea greu')), 15000); });
    const D = v.duration, w = v.videoWidth, h = v.videoHeight; if(!(D > 0) || !w) return null;
    const cut = document.createElement('canvas'), k = Math.min(1, 520 / h); cut.width = Math.round(w * k); cut.height = Math.round(h * k); const g = cut.getContext('2d', {willReadFrequently:true}), mini = document.createElement('canvas'); mini.width = 36; mini.height = Math.max(8, Math.round(36 * h / w)); const mg = mini.getContext('2d', {willReadFrequently:true});
    const cols = 4, sheet = document.createElement('canvas'); sheet.width = cut.width * cols; sheet.height = cut.height * 2; const sg = sheet.getContext('2d'), pick = [0, 1, 2, 3, 4, 5, 6, 7].map(i => Math.round(i * (n - 1) / 7)), luma = []; let late = 0;
    for(let i = 0; i < n; i++){
      const t = Math.min(D - .05, .02 + (D - .08) * i / (n - 1));
      await new Promise(res => { const tm = setTimeout(() => { late++; res(); }, 4000); v.addEventListener('seeked', () => { clearTimeout(tm); res(); }, {once:true}); v.currentTime = t; });
      g.drawImage(v, 0, 0, cut.width, cut.height); mg.drawImage(cut, 0, 0, mini.width, mini.height);
      const px = mg.getImageData(0, 0, mini.width, mini.height).data, a = new Float32Array(px.length / 4); for(let p = 0; p < a.length; p++) a[p] = px[p * 4] * .3 + px[p * 4 + 1] * .59 + px[p * 4 + 2] * .11; luma.push(a);
      const s = pick.indexOf(i); if(s >= 0) sg.drawImage(cut, (s % cols) * cut.width, Math.floor(s / cols) * cut.height);
    }
    return {luma, late, sheet:await toBlob(sheet, .86), sec:D};
  } finally { URL.revokeObjectURL(u); try{ v.removeAttribute('src'); v.load(); }catch(e){ jErr(e, 'clipSamples'); } }
}
function clipMotion(luma){
  const dif = (a, b) => { let s = 0; for(let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }, step = [], far = [], top = [];
  const peak = (a, b) => { const d = Array.from(a, (x, i) => Math.abs(x - b[i])).sort((x, y) => y - x), k = Math.max(1, Math.round(d.length * .06)); let s = 0; for(let i = 0; i < k; i++) s += d[i]; return s / k; };   // zona care se mișcă cel mai mult: un zâmbet înseamnă puțini pixeli dintr-un cadru
  for(let i = 1; i < luma.length; i++){ step.push(dif(luma[i], luma[i - 1])); far.push(dif(luma[i], luma[0])); top.push(peak(luma[i], luma[0])); }
  const s = [...step].sort((a, b) => a - b), med = s[s.length >> 1], max = s[s.length - 1];
  return {blind:Math.max(...far, max) < CLIPQ.same, amount:Math.round(Math.max(...far, max) * 10) / 10, peak:Math.round(Math.max(...top) * 10) / 10, still:Math.max(...top) < CLIPQ.still, jump:max > CLIPQ.jump && max > med * CLIPQ.times};
}
async function clipQuality(c, blob, d, signal){
  const s = await clipSamples(blob).catch(e => (jErr(e, 'clipQuality'), null)); if(!s) return null;
  const mo = clipMotion(s.luma), r = {amount:mo.amount};
  if(s.late || mo.blind) return null;   // cadre citite prea târziu: neverificat, nu „defect” (o refacere costă)
  if(mo.still) return {...r, bad:true, issue:'aproape nu se mișcă', fix:'clear movement from the first second'};
  if(mo.jump) r.jump = true;
  if(aiReady() && d) try{
    const j = await evalJSON('You check short generated videos for real defects. Be precise and fair. Answer with JSON only.', [{role:'user', images:[await blobToB64(s.sheet)], text:
`Eight moments of one ${Math.round(s.sec)}-second phone video, in order: top row left to right, then bottom row. Intended: "${d.action.slice(0, 500)}".
${d.grab ? `First, for each of the eight moments, look where the ${d.grab} is: "hand" (her fingers are closed around it and it is off its place), "place" (standing where it was) or "out" (not in the picture). A hand near her mouth or in the air while the ${d.grab} stands in its place is miming, not using it.
` : ''}Then say in a few words what each hand does in each moment, and only after that decide.
Mark "bad" only for a DEFINITE defect visible at this size: a third arm or hand, a hand attached to nobody, clearly melted or doubled fingers; an object or garment that appears, vanishes or changes into something else; a face or body that deforms; a second person nobody asked for; a double image; the place changing suddenly.
Motion blur, cropping, a hand leaving the frame and small differences in pose are fine. If unsure, answer "ok".${mo.jump ? ' A sudden change between two moments was measured: look for it.' : ''}
${d.must?.length ? `These had to be seen: ${d.must.map((x, i) => `${i + 1}) ${x.en}`).join(' ')}\nFor each one, in order: "yes", "partly" (or it could have happened between two moments), "no" (it clearly does not happen).
` : ''}Also say whether the intended main action is really seen: "yes", "partly" or "no".
JSON: {${d.grab ? `"where":["hand|place|out", ... eight values],` : ''}"hands":"what the hands do, moment by moment, at most 60 words","verdict":"ok|bad",${d.must?.length ? '"must":["yes|partly|no", ... one per check],' : ''}"done":"yes|partly|no","issue":"defectul în română, cel mult 8 cuvinte, sau gol","fix":"one short English sentence saying what should be seen instead, or empty"}`}], {max:1000, signal, cid:c.id, aux:true, tag:'pozeai'}, x => x && /^(ok|bad)$/i.test(String(x.verdict || '').trim()));
    r.done = /^(yes|partly|no)$/i.test(j.done) ? String(j.done).toLowerCase() : ''; const bad = /^bad$/i.test(String(j.verdict).trim());
    const w = d.grab && Array.isArray(j.where) ? j.where.map(x => String(x).toLowerCase().trim()) : null;
    if(w && w.length >= 4 && !w.includes('hand') && w.includes('place')){ r.done = 'no'; r.mime = 1; }   // socotit aici, nu lăsat la aprecierea modelului
    if(d.must?.length && Array.isArray(j.must)){
      r.must = d.must.map((x, i) => ({ro:x.ro, s:/^(yes|partly|no)$/i.test(j.must[i]) ? String(j.must[i]).toLowerCase() : ''}));
      const miss = d.must.filter((x, i) => r.must[i].s === 'no');
      if(miss.length){ r.done = miss.length === d.must.length ? 'no' : 'partly'; if(!bad){ r.bad = true; r.issue = 'nu se vede: ' + miss.map(x => x.ro).join(', ').slice(0, 90); r.fix = miss.map(x => x.en).join('; ').slice(0, 240); } }
      else if(r.done === 'no') r.done = 'partly';
    }
    if(bad || r.done === 'no' && !r.bad){ r.bad = true; r.issue = clipOne(j.issue, 90) || (bad ? 'defect în imagine' : 'mișcarea cerută nu se vede'); r.fix = clipOne(j.fix, 200).replace(/[.\s]+$/, ''); }
    if(r.mime){ r.issue = 'mimează: obiectul rămâne pe loc'; r.fix = `her fingers closed around the ${d.grab}, the ${d.grab} itself lifted off its place and carried by her hand`; }
    r.seen = 1;
  }catch(e){ if(e.name === 'AbortError') throw e; jErr(e, 'clipQuality'); }
  return r;
}
/* Care variantă rămâne: întâi identitatea, apoi defectele, apoi acțiunea, apoi scorul de față și corp. */
function clipBetter(n, p){
  const nk = n.k?.ok, pk = p.k?.ok, nb = !!n.q?.bad, pb = !!p.q?.bad, rk = {yes:2, partly:1, no:0};
  if(nk === false && pk !== false) return false;
  if(pk === false && nk === true) return !nb || pb;
  if(nb !== pb) return pb;
  if(vidImproved(n.k, p.k)) return true;
  return (rk[n.q?.done] ?? 1) > (rk[p.q?.done] ?? 1) && !vidImproved(p.k, n.k);
}
/* Cadrul de final e ancora mișcării: dacă obiectul e acolo în mâna ei, modelul video trebuie să-l ridice. Două încercări; costă mult mai puțin decât un clip refăcut. */
async function clipEnd(c, start, d, signal){
  const rules = d.grab ? `The ${d.grab} from image 1 is now in her hand, fingers closed around it, lifted; its old place is empty. Exactly one ${d.grab} in the picture.` : d.objects.length ? `She may touch or hold only what image 1 already shows: ${d.objects.join(', ')}.` : 'Her hands are empty.';
  let e = null;
  for(let i = 0; i < 2; i++){
    e = await vidEndFrame(c, start, (d.end || d.action) + (i ? '. Her head is held as in image 1, her whole face visible and evenly lit' : ''), signal, rules + (d.still ? ` ${d.still}.` : ''));
    if(!e || !e.blob){ if(i || !/fața/.test(e?.why || '')) return e; continue; }
    { const q = frameRatio(await frameSig(e.blob).catch(x => (jErr(x, 'clipEnd'), null)), await frameSig(start).catch(x => (jErr(x, 'clipEnd'), null))); if(q > 1.1){ e = {blob:null, why:'în cadrul de final corpul ieșea mai lat decât în poza de start'}; continue; } }   // 17.42
    if(!d.grab || !aiReady()) return e;
    const j = await evalJSON('You check one photo. Answer with JSON only.', [{role:'user', images:[await blobToB64(await toJpeg(e.blob, 800, .85))], text:`Is the ${d.grab} really held in her hand, fingers around it? How many of them are in the picture? Count her visible hands too.\nJSON: {"held":true|false,"count":number,"hands":number}`}], {max:200, signal, cid:c.id, aux:true, tag:'pozeai'}, x => x && typeof x.held === 'boolean').catch(x => { if(x.name === 'AbortError') throw x; jErr(x, 'clipEnd'); return null; });
    if(!j || (j.held && !(+j.count > 1) && !(+j.hands > 2))) return e;
    e = {blob:null, why:`în cadrul de final, obiectul nu era cum trebuie în mână`};
  }
  return e;
}
/* 17.41: clipul se vede imediat ce s-a descărcat; verificarea continuă în spate și îl înlocuiește doar dacă iese unul mai bun. */
const clipPre = new Map();
function clipShow(ch, m, blob){
  if(m.vid || !blob) return; const k = 'pre:' + m.id + ':' + Date.now(), u = URL.createObjectURL(blob); vidUrls.set(k, u); clipPre.set(m.id, k);
  setTimeout(() => { URL.revokeObjectURL(u); vidUrls.delete(k); }, 15 * 60e3); if(chat === ch) renderMsgs();
}
async function clipWidth(c, v, start){
  const s0 = await frameSig(start), ref = await frameRef(c), a = [], p = []; if(!s0 && !ref) return null;
  for(const f of await vidFrames(v)){ const s = await frameSig(f.blob).catch(e => (jErr(e, 'clipWidth'), null)); if(!s) continue; const x = frameRatio(s, s0), y = frameRatio(s, ref); if(x) a.push(x); if(y) p.push(y); }
  const mid = z => z.length >= 2 ? z.sort((x, y) => x - y)[z.length >> 1] : null, r = {start:mid(a), prof:mid(p)};
  return r.start || r.prof ? r : null;
}
const clipStage = (ch, m, t) => { m.vidStage = t; if(chat === ch) renderMsgs(); };
async function vidMake(c, ch, m, motion, options = {}){
  if(!vidReady()){ toast('🎬 Video-urile se fac pe Runware, cu cheia în telefon (Setări → Claude și chei).', 4500); return; }
  if(m.vidPending) return;
  if(m.vidJob) return recoverChatVideo(c, ch, m);
  const fid = options.fid ?? vidFid(), q = options.q || vidQ(fid), again = !!m.vid, plan = options.plan || (!options.request && (!motion || motion === m.vidIdea) && m.vidPlan) || null, T = {}, t0 = performance.now(), lap = (k, t) => { T[k] = Math.round(((T[k] || 0) + (performance.now() - t) / 1000) * 10) / 10; };
  const idea = String((plan ? plan.req || plan.ro : options.request) || motion || (again ? m.vidIdea || m.vidRo || m.vidMv : '') || '').trim();
  if(!plan) delete m.vidPlan;
  const asked = vidRequestedSec(options.request), fixed = asked != null || S.vidS !== 'auto';
  let sec = plan?.sec || options.sec || vidSec(fid, {requested:asked, motion:motion || idea, previous:fixed ? undefined : m.vidSec, spont:options.spont});
  if(rwCapLeft() < q.usd * (fixed ? sec : 4)){ toast('Plafonul Runware de azi e atins: video-ul, mâine (sau mărește plafonul în Setări → Poze).', 5000); return; }
  const rules = chatMediaRules(m.scene || motion, options.request ?? m.vidRequest ?? (m.vid ? '' : motion)).text;
  return runChatVideo(c, ch, m, async () => {
    let b = await DB.get(m.vidPoster || m.img).catch(e => (jErr(e, 'vidMake'), null)); if(!b) throw new Error('Poza de start nu mai există.');
    const ac = new AbortController(), d0 = rwDay().usd; let spent = 0, d = null, dir = null;
    if(clipClothed(m, idea)){
      clipStage(ch, m, 'regia');
      const td = performance.now(); dir = clipDirect(c, b, idea, m, {sec, fixed, max:vidMaxSec(fid), plan, said:m.text ? plain(stripMood(m.text)) : ''}).catch(e => { jErr(e, 'clipDirect'); return plan; }).then(x => { lap('regie', td); return x; });
      d = plan || await dir;   // cu planul gata, cadrul de final pornește deodată cu regia
      if(d && !fixed && d.sec) sec = Math.min(vidMaxSec(fid), Math.max(4, options.spont ? Math.min(6, d.sec) : d.sec));
    }
    while(!fixed && sec > 4 && rwCapLeft() < q.usd * sec) sec--;
    if(rwCapLeft() < q.usd * sec) throw new Error('Plafonul Runware nu acoperă clipul ales.');
    if(!options.spont) vidQuote(sec, q, asked);
    const mv = d ? d.action : (idea || VID_GENERIC[Math.floor(Math.random() * VID_GENERIC.length)]).replace(/[.\s]+$/, '');
    let end = null; const te = performance.now();
    if(fid){
      // Retușul de start e doar pentru clip și trebuie să păstreze silueta măsurabilă.
      try{ const f0 = (await localFace(b, c)).d;
        if(f0 != null && f0 > fRet() && fdModeNow() === 'a' && fixBudget()){
          clipStage(ch, m, 'fața din poza de start');
          const R = await retouchBest(c, b, ac.signal, 'ancorat', mv, 'video'); if(R) addUsage(c.id, imgPrice(), 'img', null, 'video');
          if(R?.used){
            const measure = async image => bodyMatch(c, await bodySig(image).catch(e => (jErr(e, 'measure'), null))).catch(e => (jErr(e, 'measure'), null));
            const b0 = c.photoFull ? await measure(b) : null, bd = b0 == null ? null : await measure(R.blob);
            if(b0 == null || (bd != null && bd <= b0 + .02 && (b0 > bodyGate(c) || bd <= bodyGate(c)))){ b = R.blob; m.vidStart = {from:arcSim(f0), to:arcSim(R.d)}; }
          }
        }
      }catch(e){ if(e.name === 'AbortError') throw e; jErr(e, 'vidMake'); }
      clipStage(ch, m, 'cadrul de final');
      const ec = new AbortController(), et = setTimeout(() => ec.abort(), d ? 70e3 : 300e3);   // un cadru de final blocat nu mai ține clipul pe loc
      try{ end = d ? await clipEnd(c, b, d, ec.signal) : await vidEndFrame(c, b, mv, ac.signal, rules); }
      catch(e){ if(e.name === 'AbortError' && !ec.signal.aborted) throw e; end = {blob:null, why:ec.signal.aborted ? 'cadrul de final a durat prea mult' : String(e.message || e).slice(0, 120)}; }
      clearTimeout(et); lap('cadrul de final', te);
      spent += Math.max(0, rwDay().usd - d0);
    }
    if(plan && dir) d = await dir || plan;
    const two = !!(end && end.blob);
    const one = async fix => {
      const tc = performance.now(); clipStage(ch, m, fix ? 'refacerea' : 'clipul');
      const prompt = d ? clipPrompt(d, sec, two, fix) : chatVideoPrompt(mv, sec, two, rules); m.vidP = prompt.slice(0, 1200);
      const task = await vidTask(fid ? VID_P2 : AV_CLIP_MDL, prompt, sec, two ? [b, end.blob] : [b], q);
      const x = await submitChatVideo(c, ch, m, task, {estimate:q.usd * sec, motion:mv, fid:fid ? 1 : 0, end:two, spent, sec, request:options.request, idea, dir:d || undefined, start:m.vidStart ? b : undefined});
      const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors video-ul.');
      spent += await recordChatVideoCost(c, ch, m, x, q.usd * sec);
      const v = await vidFetch(u); lap(fix ? 'refacerea' : 'clipul', tc); if(!fix){ T.pana = Math.round((performance.now() - t0) / 1000); clipShow(ch, m, v); } clipStage(ch, m, 'verificarea');
      const tk = performance.now(), [k, qk] = await Promise.all([v ? vidCheck(c, v, b, true).catch(e => (jErr(e, 'vidMake'), null)) : null, v && d ? clipQuality(c, v, d, ac.signal) : null]); lap('verificarea', tk);
      if(v && d && k){   // 17.42: și lățimea corpului, față de poza de start și de profil
        const w = await clipWidth(c, v, b).catch(e => (jErr(e, 'clipWidth'), null));
        if(w){ k.wide = w; if(w.start > FRAME_WIDE && qk && !qk.bad){ qk.bad = true; qk.issue = `corpul se lățește cu ${Math.round((w.start - 1) * 100)}% față de poza de start`; qk.fix = 'the same slim outline as in the first frame: shoulders, arms and waist keep exactly their width next to the head'; } }
      }
      return {u, v, k, q:qk};
    };
    const steps = [], note = (s, x) => steps.push([s, x.k?.face ?? null, x.q ? x.q.bad ? x.q.issue : x.q.done || 'ok' : null]);
    let r = await one(), redo = 0, why = ''; note('clipul', r);
    // 17.41: un singur leac pentru fiecare problemă: mișcarea greșită se refilmează; doar fața slabă merge direct la corectura feței (la obiecte în mână, tot refilmare)
    const faceFix = fid && S.vidRep !== 'off' && !(d && d.grab);
    if((r.q?.bad || (r.k?.ok === false && (!d || !faceFix))) && rwCapLeft() >= q.usd * sec){
      const before = m.vidJob; why = r.q?.bad ? r.q.issue : r.k.why;
      try{ const r2 = await one(r.q?.bad ? r.q.fix || 'the described action, clearly' : 'her face, turned to the camera and unchanged'); redo = 1; note('refacerea', r2); if(clipBetter(r2, r)) r = r2; }
      catch(e){ if(e.name === 'AbortError' || (!e.videoTerminal && m.vidJob !== before)) throw e; m.vidJob = before; redo = 1; }
    }
    let rep = 0, repErr = '', repWhy = '', prev = null;
    if(r.k?.ok === false && (d ? faceFix : fid && S.vidRep !== 'off') && rwCapLeft() >= VID_REP_USD * sec){   // 14.0 (5): corectura feței
      clipStage(ch, m, 'corectura feței'); const before = m.vidJob, tr = performance.now();
      try{
        const x = await vidReplace(c, r.u, b, sec, null, async task => {
          const result = await submitChatVideo(c, ch, m, task, {estimate:VID_REP_USD * sec, motion:mv, fid:1, end:two, spent, sec, request:options.request, idea, dir:d || undefined, start:m.vidStart ? b : undefined});
          spent += await recordChatVideoCost(c, ch, m, result, VID_REP_USD * sec); return result; });
        const v2 = await vidFetch(x.u), k2 = v2 ? await vidCheck(c, v2, b, true).catch(e => (jErr(e, 'vidMake'), null)) : null;
        rep = 1; if(v2 && !vidImproved(k2, r.k)) note('corectura feței', {k:k2});
        if(v2 && vidImproved(k2, r.k)){   // 17.40: corectura redesenează persoana; poate pierde obiectul din mână, deci se verifică din nou și mișcarea
          const q2 = d ? await clipQuality(c, v2, d, ac.signal) : null; note('corectura feței', {k:k2, q:q2});
          if(q2?.bad && !r.q?.bad){ rep = 3; repWhy = q2.issue; } else { prev = {v:r.v, chk:{...r.k, fid:1, end:two, redo, none:r.k ? 0 : 1, ...(r.q ? {q:r.q} : {})}}; r = {u:x.u, v:v2, k:k2, q:q2}; rep = 2; } }
      }catch(e){ if(e.name === 'AbortError' || (!e.videoTerminal && m.vidJob !== before)) throw e; m.vidJob = before; repErr = String(e.message || e).slice(0, 140); }
      lap('corectura feței', tr);
    }
    if(!r.v) throw new Error('Descărcarea clipului a eșuat. Folosește Recuperează video-ul.');
    const check = {...r.k, fid:fid ? 1 : 0, end:two, redo, rep, none:r.k ? 0 : 1, ...(r.q ? {q:r.q} : {}), ...(why ? {redoWhy:why} : {}), ...(repErr ? {repErr} : {}), ...(repWhy ? {repWhy} : {}), steps, tt:{...T, ...(m.gen?.tm?.total && !again ? {poza:Math.round(m.gen.tm.total / 1000)} : {}), total:Math.round((performance.now() - t0) / 1000)}, ...(!two && end?.why ? {endWhy:end.why} : {})};
    if(m.vidStart){ check.st = m.vidStart; delete m.vidStart; }
    return storeChatVideo(c, ch, m, r, check, mv, spent, prev);
  });
}
/* ── păstrarea: un clip plătit nu se aruncă; cel vechi rămâne ca variantă ── */
const clipNow = m => ({k:m.vid, mv:m.vidMv, ro:m.vidRo, idea:m.vidIdea, sec:m.vidSec, chk:m.vidChk, cost:m.vidCost, p:m.vidP});
function clipPut(m, x){ m.vid = x.k; for(const [a, b] of [['vidMv', 'mv'], ['vidRo', 'ro'], ['vidIdea', 'idea'], ['vidSec', 'sec'], ['vidChk', 'chk'], ['vidCost', 'cost'], ['vidP', 'p']]) if(x[b] == null) delete m[a]; else m[a] = x[b]; }
async function storeChatVideo(c, ch, m, result, check, motion, cost, prev){
  if(ch.dead || !ch.msgs.includes(m)) return false;
  const j = m.vidJob || {}, old = m.vid ? clipNow(m) : null, key = result.v ? await saveImg(result.v) : 'u:' + result.u;
  const neu = {k:key, mv:motion, ro:j.dir?.ro, idea:j.idea, sec:j.sec ?? m.vidSec, chk:check, cost:Math.round(cost * 1e5) / 1e5, p:m.vidP};
  if(old && old.p === neu.p) delete old.p;
  if(result.v) delete m.vidUrl; else m.vidUrl = result.u;
  m.vidPoster = m.vidPoster || m.img; if(j.request) m.vidRequest = j.request;
  const poor = check?.ok === false || check?.q?.bad, keepOld = old && poor && !(old.chk?.ok === false || old.chk?.q?.bad);
  clipPut(m, keepOld ? old : neu); delete m.vidJob; clipPre.delete(m.id);
  const more = [...(old ? [keepOld ? neu : old] : []), ...(prev?.v ? [{...neu, k:await saveImg(prev.v), chk:prev.chk, cost:null}] : [])];   // și clipul de dinaintea corecturii feței
  if(more.length){ m.vidAlts = [...(m.vidAlts || []), ...more]; while(m.vidAlts.length > 4){ const x = m.vidAlts.shift(); if(x.k && !/^u:/.test(x.k)) delImg(x.k).catch(e => jErr(e, 'storeChatVideo')); } }
  await saveChat(c, ch);
  if(keepOld) toast(`🎬 Varianta nouă are o problemă (${check.q?.issue || check.why || 'fața'}), așa că ai rămas pe cea veche. O găsești în meniul pozei → „Celălalt clip”.`, 6000);
  return true;
}
async function clipSwap(c, ch, m){ const a = m.vidAlts || []; if(!a.length || m.vidPending) return; const x = a.shift(); a.push(clipNow(m)); clipPut(m, x); m.vidAlts = a; await saveChat(c, ch); if(chat === ch) renderMsgs(); toast('🎬 Ăsta e celălalt clip.', 1800); }

/* ── trimiterea și reluarea: sarcina se notează înainte de așteptare (`vj:<mesaj>`), deci clipul revine și după ce închizi aplicația ── */
async function submitChatVideo(c, ch, m, task, details){
  m.vidJob = {id:task.taskUUID, ...details}; await saveChat(c, ch);
  await DB.set('vj:' + m.id, {cid:c.id, tid:ch.tid || 'main', mid:m.id, at:Date.now()}).catch(e => jErr(e, 'submitChatVideo'));
  return rwVideo(task, null);
}
async function recoverChatVideo(c, ch, m, auto){
  if(!m.vidJob || !rwReady()) return auto ? false : toast('Recuperarea necesită cheia Runware în Taifas.');
  return runChatVideo(c, ch, m, async () => {
    const j = m.vidJob; clipStage(ch, m, 'recuperare');
    const x = j.result || await rwVideo({taskUUID:j.id}, null, true, !auto);
    if(!x){ m.vidErr = 'Clipul nu este disponibil încă în Runware. Încearcă din nou mai târziu.'; toast(m.vidErr); return false; }
    const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware nu a întors fișierul video.');
    const cost = await recordChatVideoCost(c, ch, m, x, j.estimate), v = await vidFetch(u); if(!v) throw new Error('Clipul există în Runware, dar descărcarea nu a reușit. Poți încerca din nou.');
    clipStage(ch, m, 'verificarea');
    const start = j.start || await DB.get(m.vidPoster || m.img).catch(e => (jErr(e, 'recoverChatVideo'), null));
    const k = await vidCheck(c, v, start, true).catch(e => (jErr(e, 'recoverChatVideo'), null)), q = j.dir ? await clipQuality(c, v, j.dir).catch(e => (jErr(e, 'recoverChatVideo'), null)) : null;
    return storeChatVideo(c, ch, m, {u, v}, {...k, fid:j.fid, end:j.end, none:k ? 0 : 1, ...(q ? {q} : {})}, j.motion, (j.spent || 0) + cost);
  }, auto);
}
let clipResuming = false;
async function vidJobsResume(){
  if(clipResuming || !DB.db || DB.restoreTask || !rwReady() || document.hidden) return; clipResuming = true;
  const run = async key => {
    const r = await DB.get(key), c = r && charById(r.cid);
    if(!c || Date.now() - r.at > 864e5 || !threadsOf(c).some(t => t.id === r.tid)) return DB.del(key);
    const ch = await loadChat(c, r.tid), m = ch.msgs.find(x => x.id === r.mid); if(!m || !m.vidJob) return m && m.vidPending ? null : DB.del(key);
    if(!m.vidPending) await recoverChatVideo(c, ch, m, true);
  };
  try{ for(const key of (await DB.keys()).filter(k => typeof k === 'string' && k.startsWith('vj:'))){
    const go = () => run(key).catch(e => jErr(e, 'vidJobsResume'));
    if(navigator.locks) await navigator.locks.request(key, {ifAvailable:true}, l => l ? go() : null); else await go(); } }
  catch(e){ jErr(e, 'vidJobsResume'); } finally{ clipResuming = false; }
}
addEventListener('online', () => setTimeout(vidJobsResume, 1500));
document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(vidJobsResume, 1500); });

/* ── ce vezi ── */
async function askVideo(spont, o = {}){
  const c = cur, ch = chat; if(!c || !ch) return;
  if(!vidReady()){ toast('🎬 Video-urile se fac pe Runware, cu cheia în telefon (Setări → Claude și chei).', 4500); return askPhoto(spont); }
  const plan = o.clip !== undefined ? o.clip : clipAsk(c, ch, null, o.request || '', {go:true}), nv = ch.nextVid || {}; delete ch.nextVid; const want = ch.vidWant; if(o.request) delete ch.vidWant; const fid = vidFid(), q = vidQ(fid);
  if(rwCapLeft() < q.usd * 4) return toast('Plafonul Runware nu acoperă un clip azi.', 5000);
  const n0 = ch.msgs.length;
  await askPhoto(spont, undefined, undefined, {useShot:!!o.useShot, clip:plan, mediaRequest:[o.request, o.props ? `She is holding or using this object: ${o.props}` : ''].filter(Boolean).join('. ')});   // 13.8: scenariul ales; 17.39: și obiectele de care are nevoie mișcarea
  const m = ch.msgs.slice(n0).reverse().find(x => x.role === 'ai' && x.img && !x.err && !x.pendingImg);
  if(!m && ch.vidWant && ch.vidWant !== want && ch.vidWant.t) return toast('🎬 Filmează după ce îi răspunzi.', 3500);
  if(m) await vidMake(c, ch, m, nv.motion || '', {fid, q, spont, request:o.request || '', plan:m.vidPlan});
}
function editVideoSheet(c, ch, m){
  if(!m?.vid || !m.img || busy || m.vidPending) return;
  if(m.vidJob) return recoverChatVideo(c, ch, m);
  if(!vidReady()) return toast('Pentru modificarea video-ului, activează Runware în Setări.');
  openSheet(`<h4>Modifică video-ul</h4><div class="pad">
    <label for="veMotion">Ce vrei să facă?</label>
    <textarea id="veMotion" rows="3" maxlength="400" placeholder="ex. ia ceașca, soarbe încet și îmi face cu ochiul">${esc(m.vidIdea || m.vidRo || '')}</textarea>
    <p class="hint">Pornește din aceeași poză, deci poate folosi doar ce se vede în ea. Clipul de acum rămâne; treci de la unul la altul din meniul pozei.</p>
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="veGenerate">Filmează din nou</button></div>
  </div>`);
  $('#veGenerate').onclick = () => {
    const motion = $('#veMotion').value.trim(); if(!motion) return toast('Scrie ce să facă.');
    if(chat !== ch || busy || !ch.msgs.includes(m)) return closeSheet();
    closeSheet(); vidMake(c, ch, m, motion, {request:motion});
  };
}
const clipTimes = m => { const t = m.vidChk?.tt; if(!t) return ''; const {pana, total, ...x} = t; return `\nTimp: ${Object.entries(x).map(([k, v]) => `${k} ${v} s`).join(', ')}${pana ? `; l-ai putut vedea la ${pana} s după poză` : ''}; total ${total} s`; };
function clipInfoSheet(m){
  openSheet(`<h4>🔎 Video-ul</h4><div class="pad"><p style="white-space:pre-line;margin:0">${esc(vidInfo(m))}</p><div class="btns"><button class="btn" id="viCopy">Copiază pentru raport</button></div></div>`);
  $('#viCopy').onclick = () => navigator.clipboard?.writeText(`CLIP ${APP_VER}\nCerut: ${m.vidIdea || '(nimic anume)'}\nRegia: ${m.vidRo || ''}\n${vidInfo(m)}${m.vidChk?.steps?.length ? '\nPași: ' + m.vidChk.steps.map(x => `${x[0]}: fața ${x[1] ?? '?'}%, mișcarea ${x[2] ?? '?'}`).join(' → ') : ''}${clipTimes(m)}\n\nTrimis la Runware: ${m.vidP || '(clip mai vechi)'}`).then(() => toast('Raport copiat.'), e => { jErr(e, 'clipInfoSheet'); toast('Nu s-a putut copia.'); });
}
const clipNote = m => !m.vidErr || m.vidPending || m.vid ? '' : `<button type="button" class="vnote" data-vretry>🎬 ${esc(m.vidErr)} <b>${m.vidJob ? 'Recuperează' : 'Mai încearcă'} ›</b></button>`;
