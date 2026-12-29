/* Taifas 17.39 — clipurile din chat: regia, generarea, verificarea mișcării, variantele și reluarea.
   Înainte: mișcarea era scrisă fără să se știe cum arată cadrul de start, iar cererea avea ~1.600 de caractere, mai ales interdicții,
   dintre care una („ține mâinile goale”) contrazicea mișcări ca „amestecă în oală”. O cerere fără etichetă primea o mișcare la întâmplare.
   Acum: Claude vede cadrul de start și scrie mișcarea exact pentru el (clipDirect); cererea e scurtă și spune ce SE VEDE (clipPrompt);
   clipul gata e verificat și ca mișcare: stă pe loc, sare, mâini sau obiecte greșite, acțiune nefăcută (clipQuality) → o refacere, cu motivul.
   Pragurile de față și corp (VCHK, vidCheck, vidImproved) sunt neschimbate. Pozele care nu sunt îmbrăcate merg pe drumul de dinainte, neatins. */
function clipClothed(m, idea){ const e = m.photoDiagnostic?.requestedExposure; return (!e || e === 'clothed') && exposureMode(String(m.scene || '')) === 'clothed' && exposureMode(String(idea || '')) === 'clothed'; }
const clipOne = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* Regizorul. Întoarce {action, end, camera, objects, sec, ro} sau null (fără AI: rămâne mișcarea scrisă). */
async function clipDirect(c, start, idea, m, o = {}){
  if(!aiReady()) return null;
  const mode = chatMediaRules(m.scene || '', '').mirror ? 'a mirror selfie: the phone she films with is visible in her hand in the mirror and stays there' : photoCameraMode(m.scene || '') === 'direct' ? 'a selfie: one of her arms holds the phone just outside the frame and stays there, so only the other hand is free' : 'filmed by a phone held or propped by someone else, outside the frame';
  const j = await evalJSON('You direct very short, realistic phone videos. You see the exact first frame. Everyday, non-explicit movement only. Answer with JSON only.', [{role:'user', images:[await blobToB64(await toJpeg(start, 896, .86))], text:
`The image is the first frame of a ${o.fixed ? o.sec : '4 to ' + o.max}-second video of ${c.name}. It is ${mode}.
What should happen (may be in Romanian): "${clipOne(idea, 500) || 'nothing specific was asked: choose one small, natural moment that fits this frame and mood'}"${o.said ? `\nWhat she wrote just before: "${clipOne(o.said, 260)}"` : ''}

Plan ONE continuous take that really starts from this pose:
- one main action that fulfils the request, then one small reaction (a look, a smile). It must fit the time at natural, unhurried speed.
- use only what is visible. If the request needs something that is not in the frame, choose the closest action that works without it. If she already holds something, say what she does with it.
- say where each visible hand starts, what it touches and where it ends. Weight, contact and balance must be believable.
- her face stays visible and mostly toward the camera; at most a gentle turn of the head. If she is asked to spin or walk, keep it partial and slow.
- add one secondary movement (hair, fabric, steam, light, background).
- describe only what IS seen, in the present tense, with concrete verbs. No "no", "without", "avoid".
JSON: {"action":"45-75 English words","end":"the pose in the very last moment, 15-30 English words, same place and framing","camera":"how the phone moves, at most 10 English words","objects":["what she touches or holds, visible in the frame"],"sec":${o.fixed ? o.sec : '4 for a glance or smile, 5-6 for one action, up to ' + o.max + ' for two'},"ro":"mișcarea pe românește, cel mult 14 cuvinte"}`}], {max:900, cid:c.id, aux:true, tag:'pozeai'}, x => x && String(x.action || '').trim().length > 20);
  const sec = Math.round(+j.sec);
  return {action:clipOne(j.action, 700).replace(/[.\s]+$/, ''), end:clipOne(j.end, 320).replace(/[.\s]+$/, ''), camera:clipOne(j.camera, 120).replace(/[.\s]+$/, ''), objects:(Array.isArray(j.objects) ? j.objects : []).map(x => clipOne(x, 40)).filter(Boolean).slice(0, 4), sec:sec >= 4 ? sec : 0, ro:clipOne(j.ro, 140)};
}
function clipPrompt(d, sec, two, fix){
  return [`Candid phone video, one continuous ${sec}-second take, real everyday moment.`, `${d.action}.`, two && d.end ? `By the end: ${d.end}.` : '', d.camera ? `Camera: ${d.camera}.` : 'Camera: steady handheld phone.', fix ? `Clearly visible: ${fix}.` : '',
    `She stays the same person as in the first frame from start to finish: same face, hair, body proportions and clothes${d.objects.length ? `; the ${d.objects.join(', ')} ${d.objects.length > 1 ? 'keep' : 'keeps'} the same shape and color` : ''}. Same place and light. Natural speed, real weight and contact, soft blinking and breathing.`].filter(Boolean).join(' ');
}
/* ── verificarea mișcării: întâi pe telefon (gratuit), apoi 6 cadre văzute de modelul din fundal ── */
const CLIPQ = {still:1.6, jump:24, times:5, same:.02};   // sub `same` cadrele sunt identice la virgulă: telefonul n-a decodat clipul, nu e o dovadă că stă pe loc
async function clipSamples(blob, n = 13){
  const u = URL.createObjectURL(blob), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  try{
    await new Promise((res, rej) => { v.addEventListener('loadeddata', res, {once:true}); v.addEventListener('error', () => rej(new Error('clipul nu se poate citi')), {once:true}); setTimeout(() => rej(new Error('clipul se încarcă prea greu')), 15000); });
    const D = v.duration, w = v.videoWidth, h = v.videoHeight; if(!(D > 0) || !w) return null;
    const cut = document.createElement('canvas'), k = Math.min(1, 420 / h); cut.width = Math.round(w * k); cut.height = Math.round(h * k); const g = cut.getContext('2d', {willReadFrequently:true}), mini = document.createElement('canvas'); mini.width = 36; mini.height = Math.max(8, Math.round(36 * h / w)); const mg = mini.getContext('2d', {willReadFrequently:true});
    const cols = 3, sheet = document.createElement('canvas'); sheet.width = cut.width * cols; sheet.height = cut.height * 2; const sg = sheet.getContext('2d'), pick = [0, 1, 2, 3, 4, 5].map(i => Math.round(i * (n - 1) / 5)), luma = []; let late = 0;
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
`Six moments of one ${Math.round(s.sec)}-second phone video, in order: top row left to right, then bottom row. Intended: "${d.action.slice(0, 500)}".
Mark "bad" only for a DEFINITE defect visible at this size: a third arm or hand, a hand attached to nobody, clearly melted or doubled fingers; an object or garment that appears, vanishes or changes into something else; a face or body that deforms; a second person nobody asked for; a double image; the place changing suddenly.
Motion blur, cropping, a hand leaving the frame and small differences in pose are fine. If unsure, answer "ok".${mo.jump ? ' A sudden change between two moments was measured: look for it.' : ''}
Also say whether the intended main action is really seen: "yes", "partly" or "no".
JSON: {"verdict":"ok|bad","done":"yes|partly|no","issue":"defectul în română, cel mult 8 cuvinte, sau gol","fix":"one short English sentence saying what should be seen instead, or empty"}`}], {max:700, signal, cid:c.id, aux:true, tag:'pozeai'}, x => x && /^(ok|bad)$/i.test(String(x.verdict || '').trim()));
    r.done = /^(yes|partly|no)$/i.test(j.done) ? String(j.done).toLowerCase() : ''; const bad = /^bad$/i.test(String(j.verdict).trim());
    if(bad || r.done === 'no'){ r.bad = true; r.issue = clipOne(j.issue, 90) || (bad ? 'defect în imagine' : 'mișcarea cerută nu se vede'); r.fix = clipOne(j.fix, 200).replace(/[.\s]+$/, ''); }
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
const clipStage = (ch, m, t) => { m.vidStage = t; if(chat === ch) renderMsgs(); };
async function vidMake(c, ch, m, motion, options = {}){
  if(!vidReady()){ toast('🎬 Video-urile se fac pe Runware, cu cheia în telefon (Setări → Claude și chei).', 4500); return; }
  if(m.vidPending) return;
  if(m.vidJob) return recoverChatVideo(c, ch, m);
  const fid = options.fid ?? vidFid(), q = options.q || vidQ(fid), again = !!m.vid;
  const idea = String(options.request || motion || (again ? m.vidIdea || m.vidRo || m.vidMv : '') || '').trim();
  const asked = vidRequestedSec(options.request), fixed = asked != null || S.vidS !== 'auto';
  let sec = options.sec ?? vidSec(fid, {requested:asked, motion:motion || idea, previous:fixed ? undefined : m.vidSec, spont:options.spont});
  if(rwCapLeft() < q.usd * (fixed ? sec : 4)){ toast('Plafonul Runware de azi e atins: video-ul, mâine (sau mărește plafonul în Setări → Poze).', 5000); return; }
  const rules = chatMediaRules(m.scene || motion, options.request ?? m.vidRequest ?? (m.vid ? '' : motion)).text;
  return runChatVideo(c, ch, m, async () => {
    let b = await DB.get(m.vidPoster || m.img).catch(e => (jErr(e, 'vidMake'), null)); if(!b) throw new Error('Poza de start nu mai există.');
    const ac = new AbortController(), d0 = rwDay().usd; let spent = 0, d = null;
    if(clipClothed(m, idea)){
      clipStage(ch, m, 'regia');
      d = await clipDirect(c, b, idea, m, {sec, fixed, max:vidMaxSec(fid), said:m.text ? plain(stripMood(m.text)) : ''}).catch(e => { if(e.name === 'AbortError') throw e; jErr(e, 'clipDirect'); return null; });
      if(d && !fixed && d.sec) sec = Math.min(vidMaxSec(fid), Math.max(4, options.spont ? Math.min(6, d.sec) : d.sec));
    }
    while(!fixed && sec > 4 && rwCapLeft() < q.usd * sec) sec--;
    if(rwCapLeft() < q.usd * sec) throw new Error('Plafonul Runware nu acoperă clipul ales.');
    if(!options.spont) vidQuote(sec, q, asked);
    const mv = d ? d.action : (idea || VID_GENERIC[Math.floor(Math.random() * VID_GENERIC.length)]).replace(/[.\s]+$/, '');
    let end = null;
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
      try{ end = await vidEndFrame(c, b, d ? d.end || d.action : mv, ac.signal, d ? (d.objects.length ? `She may touch or hold only what image 1 already shows: ${d.objects.join(', ')}.` : 'Her hands are empty.') : rules); }
      catch(e){ if(e.name === 'AbortError') throw e; end = {blob:null, why:String(e.message || e).slice(0, 120)}; }
      spent += Math.max(0, rwDay().usd - d0);
    }
    const two = !!(end && end.blob);
    const one = async fix => {
      clipStage(ch, m, fix ? 'refacerea' : 'clipul');
      const prompt = d ? clipPrompt(d, sec, two, fix) : chatVideoPrompt(mv, sec, two, rules); m.vidP = prompt.slice(0, 1200);
      const task = await vidTask(fid ? VID_P2 : AV_CLIP_MDL, prompt, sec, two ? [b, end.blob] : [b], q);
      const x = await submitChatVideo(c, ch, m, task, {estimate:q.usd * sec, motion:mv, fid:fid ? 1 : 0, end:two, spent, sec, request:options.request, idea, dir:d || undefined, start:m.vidStart ? b : undefined});
      const u = x.videoURL || x.videoUrl || x.mediaURL || x.outputURL; if(!u) throw new Error('Runware n-a întors video-ul.');
      spent += await recordChatVideoCost(c, ch, m, x, q.usd * sec);
      const v = await vidFetch(u); clipStage(ch, m, 'verificarea');
      const k = v ? await vidCheck(c, v, b, true).catch(e => (jErr(e, 'vidMake'), null)) : null, qk = v && d ? await clipQuality(c, v, d, ac.signal) : null;
      return {u, v, k, q:qk};
    };
    let r = await one(), redo = 0, why = '';
    if((r.k?.ok === false || r.q?.bad) && rwCapLeft() >= q.usd * sec){
      const before = m.vidJob; why = r.q?.bad ? r.q.issue : r.k.why;
      try{ const r2 = await one(r.q?.bad ? r.q.fix || 'the described action, clearly' : 'her face, turned to the camera and unchanged'); redo = 1; if(clipBetter(r2, r)) r = r2; }
      catch(e){ if(e.name === 'AbortError' || (!e.videoTerminal && m.vidJob !== before)) throw e; m.vidJob = before; redo = 1; }
    }
    let rep = 0, repErr = '';
    if(fid && r.k?.ok === false && S.vidRep !== 'off' && rwCapLeft() >= VID_REP_USD * sec){   // 14.0 (5): corectura feței
      clipStage(ch, m, 'corectura feței'); const before = m.vidJob;
      try{
        const x = await vidReplace(c, r.u, b, sec, null, async task => {
          const result = await submitChatVideo(c, ch, m, task, {estimate:VID_REP_USD * sec, motion:mv, fid:1, end:two, spent, sec, request:options.request, idea, dir:d || undefined, start:m.vidStart ? b : undefined});
          spent += await recordChatVideoCost(c, ch, m, result, VID_REP_USD * sec); return result; });
        const v2 = await vidFetch(x.u), k2 = v2 ? await vidCheck(c, v2, b, true).catch(e => (jErr(e, 'vidMake'), null)) : null;
        rep = 1; if(v2 && vidImproved(k2, r.k)){ r = {u:x.u, v:v2, k:k2, q:r.q}; rep = 2; }
      }catch(e){ if(e.name === 'AbortError' || (!e.videoTerminal && m.vidJob !== before)) throw e; m.vidJob = before; repErr = String(e.message || e).slice(0, 140); }
    }
    if(!r.v) throw new Error('Descărcarea clipului a eșuat. Folosește Recuperează video-ul.');
    const check = {...r.k, fid:fid ? 1 : 0, end:two, redo, rep, none:r.k ? 0 : 1, ...(r.q ? {q:r.q} : {}), ...(why ? {redoWhy:why} : {}), ...(repErr ? {repErr} : {}), ...(!two && end?.why ? {endWhy:end.why} : {})};
    if(m.vidStart){ check.st = m.vidStart; delete m.vidStart; }
    return storeChatVideo(c, ch, m, r, check, mv, spent);
  });
}
/* ── păstrarea: un clip plătit nu se aruncă; cel vechi rămâne ca variantă ── */
const clipNow = m => ({k:m.vid, mv:m.vidMv, ro:m.vidRo, idea:m.vidIdea, sec:m.vidSec, chk:m.vidChk, cost:m.vidCost, p:m.vidP});
function clipPut(m, x){ m.vid = x.k; for(const [a, b] of [['vidMv', 'mv'], ['vidRo', 'ro'], ['vidIdea', 'idea'], ['vidSec', 'sec'], ['vidChk', 'chk'], ['vidCost', 'cost'], ['vidP', 'p']]) if(x[b] == null) delete m[a]; else m[a] = x[b]; }
async function storeChatVideo(c, ch, m, result, check, motion, cost){
  if(ch.dead || !ch.msgs.includes(m)) return false;
  const j = m.vidJob || {}, old = m.vid ? clipNow(m) : null, key = result.v ? await saveImg(result.v) : 'u:' + result.u;
  const neu = {k:key, mv:motion, ro:j.dir?.ro, idea:j.idea, sec:j.sec ?? m.vidSec, chk:check, cost:Math.round(cost * 1e5) / 1e5, p:m.vidP};
  if(old && old.p === neu.p) delete old.p;
  if(result.v) delete m.vidUrl; else m.vidUrl = result.u;
  m.vidPoster = m.vidPoster || m.img; if(j.request) m.vidRequest = j.request;
  const poor = check?.ok === false || check?.q?.bad, keepOld = old && poor && !(old.chk?.ok === false || old.chk?.q?.bad);
  clipPut(m, keepOld ? old : neu); delete m.vidJob;
  if(old){ m.vidAlts = [...(m.vidAlts || []), keepOld ? neu : old]; while(m.vidAlts.length > 4){ const x = m.vidAlts.shift(); if(x.k && !/^u:/.test(x.k)) delImg(x.k).catch(e => jErr(e, 'storeChatVideo')); } }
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
  if(!m.vidJob || !rwDirect()) return auto ? false : toast('Recuperarea necesită cheia Runware în Taifas.');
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
  if(clipResuming || !DB.db || DB.restoreTask || !rwDirect() || document.hidden) return; clipResuming = true;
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
  const nv = ch.nextVid || {}; delete ch.nextVid; const fid = vidFid(), q = vidQ(fid);
  if(rwCapLeft() < q.usd * 4) return toast('Plafonul Runware nu acoperă un clip azi.', 5000);
  const n0 = ch.msgs.length;
  await askPhoto(spont, undefined, undefined, {useShot:!!o.useShot, mediaRequest:[o.request, o.props ? `She is holding or using this object: ${o.props}` : ''].filter(Boolean).join('. ')});   // 13.8: scenariul ales; 17.39: și obiectele de care are nevoie mișcarea
  const m = ch.msgs.slice(n0).reverse().find(x => x.role === 'ai' && x.img && !x.err && !x.pendingImg);
  if(m) await vidMake(c, ch, m, nv.motion || '', {fid, q, spont, request:o.request || ''});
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
function clipInfoSheet(m){
  openSheet(`<h4>🔎 Video-ul</h4><div class="pad"><p style="white-space:pre-line;margin:0">${esc(vidInfo(m))}</p><div class="btns"><button class="btn" id="viCopy">Copiază pentru raport</button></div></div>`);
  $('#viCopy').onclick = () => navigator.clipboard?.writeText(`CLIP ${APP_VER}\nCerut: ${m.vidIdea || '(nimic anume)'}\nRegia: ${m.vidRo || ''}\n${vidInfo(m)}\n\nTrimis la Runware: ${m.vidP || '(clip mai vechi)'}`).then(() => toast('Raport copiat.'), e => { jErr(e, 'clipInfoSheet'); toast('Nu s-a putut copia.'); });
}
const clipNote = m => !m.vidErr || m.vidPending || m.vid ? '' : `<button type="button" class="vnote" data-vretry>🎬 ${esc(m.vidErr)} <b>${m.vidJob ? 'Recuperează' : 'Mai încearcă'} ›</b></button>`;
