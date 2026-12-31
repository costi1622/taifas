/* ═════════ 17.59: corpul din poza de profil, păstrat în pozele din chat ═════════
   Pornit de la trei perechi reale profil/chat. Ce s-a văzut:
   · fața și corpul plecau ca două decupaje; modelul le compunea de la zero și aluneca spre un corp obișnuit, mai ales în alte haine;
   · la un selfie în oglindă capul e întors, deci măsurarea din telefon nu se poate face; când Claude refuza partea cu bustul, corpul nu se mai
     compara deloc;
   · mărimile lipsă nu se cereau nimănui.
   Aici: mărimile corpului (alese de tine > măsurate > scrise), a doua variantă pornită de la omul întreg, alegerea după siluetă. */

/* ── mărimile ── */
const BODY_KEYS = ['build', 'hips', 'bust'];
const BODY_SIZE_RO = {build:['Constituția', ['', 'foarte slabă', 'suplă', 'medie', 'plinuță', 'foarte plină']], hips:['Șoldurile', ['', 'înguste', 'puțin înguste', 'medii', 'late', 'foarte late']], bust:['Bustul', ['', ...BUST_RO.slice(1)]]};
// mărimile și compararea siluetei sunt doar pentru adulți: vârsta declarată 18+; fără vârstă, nimic care să spună altceva
const MINOR_SAID = /\b(?:minor[ae]?|underage|copil[ae]?|copila|fetit[ae]|baiat|baietel|adolescent[ae]?|teen(?:ager)?|schoolgirl|schoolboy|high school|elev[ae]?|liceu|liceana|liceean[ae]?|clasa a|gimnaziu|(?:[0-9]|1[0-7])(?:\s+(?:de\s+)?ani|\s+years? old|[ -]year[ -]old))\b/;
const bodyAdult = c => !!c && !looksYoung(c) && (declaredAdultCharacter(c) || ![c.age, c.photoAgeManual].some(x => x != null && x !== '' && parseInt(x, 10) < 18) && !MINOR_SAID.test([c.persona, c.look, c.aspect, c.physEn, c.physUser].filter(Boolean).join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()));
const bodyOwnOf = c => c && c.bodyOwn && infGrown(c) ? c.bodyOwn : {};
// {build, hips, bust}: ce ai ales tu, apoi ce s-a măsurat, apoi ce scrie în descriere; 0 = nu se știe
function bodyKnown(c, id, noText){
  const no = !bodyAdult(c), own = bodyOwnOf(c), P = !no && physRefOk(c) ? c.physRef.v : {}, T = no || noText ? {} : levelsFromText(writtenBody(c, id)), out = {}, src = {};
  for(const k of BODY_KEYS){
    const m = no ? 0 : k === 'bust' && bustRefOk(c) ? c.bustRef.lvl : P[k];
    out[k] = own[k] || m || T[k] || 0; src[k] = own[k] ? 'ales de tine' : m ? 'măsurat' : T[k] ? 'din descriere' : '';
  }
  return Object.defineProperty(out, 'src', {value:src});
}
const bodyGap = c => (c.stil || 'photo') === 'photo' && !!c.photo && bodyAdult(c) && !bodyKnown(c).build;
function bodyOwnHTML(c){
  if(!infGrown(c)) return `<p class="hint" style="margin-top:14px">📏 Mărimile corpului se pot alege după ce completezi vârsta declarată (18+).</p>`;
  const own = bodyOwnOf(c), auto = bodyKnown({...c, bodyOwn:null}), man = personWords(c, infFace(c)).noun === 'man';
  return `<label style="margin-top:14px">📏 Corpul în poze</label><p class="hint">Folosit la fiecare poză îmbrăcată. „Automat” ia ce s-a măsurat din poza de profil.</p>` + BODY_KEYS.filter(k => !(man && k === 'bust')).map(k => `<div style="display:flex;align-items:center;gap:10px;margin:8px 0"><span style="flex:0 0 92px">${BODY_SIZE_RO[k][0]}</span><select data-body="${k}" aria-label="${BODY_SIZE_RO[k][0]}" style="flex:1;min-width:0"><option value="0">Automat: ${auto[k] ? BODY_SIZE_RO[k][1][auto[k]] : 'nu se știe, alege tu'}</option>${BODY_SIZE_RO[k][1].map((w, i) => i ? `<option value="${i}" ${own[k] === i ? 'selected' : ''}>${w}</option>` : '').join('')}</select></div>`).join('');
}
function bodyOwnSave(c, root){
  const L = [...root.querySelectorAll('[data-body]')]; if(!L.length) return;
  const o = {}; for(const x of L) if(+x.value) o[x.dataset.body] = +x.value;
  if(Object.keys(o).length) c.bodyOwn = o; else delete c.bodyOwn;
}

/* ── a doua variantă: omul întreg întâi ──
   Prima cerere are fața în imaginea 1 și corpul fără cap în imaginea 2. A doua pornește de la omul întreg, cu cap cu tot, și schimbă doar locul,
   poziția și hainele; fața de aproape vine a doua. Care iese mai fidelă se vede pe fiecare poză, nu se presupune. */
const WAY_N = 12, WAY_WIN = .75;
const swapRefs = t => String(t || '').replace(/\b(image) ([12])\b/gi, (m, w, n) => w + ' ' + (n === '1' ? 2 : 1));
const wholeOk = (c, R, fr, opt) => !!(bodyAdult(c) && R && R.body && R.body.raw && !R.body.upper && !(opt.chatBodyRef && opt.chatBodyRef.seated) && fr && fr.k !== 'close' && !fr.faceOnly);
// aceleași reguli ca la prima cerere: scurt, vârsta și silueta în prima frază, fără negații
function wholeText(text, dressed){
  return swapRefs(text).replace(/body is the one in image 1, with the same build, head-to-shoulder ratio and proportions of [^.:]*?(: [^.]*)?\. Clothes follow its outline and volume\./, (m, w) => `whole figure, from head to toe in image 1, stays exactly the same, just as large next to the head${w || ''}. The place, pose${dressed ? ', camera and clothes' : ' and camera'} are new.`);
}
const wayStat = () => { const s = S.wayStat && typeof S.wayStat === 'object' ? S.wayStat : {}; return {w:+s.w || 0, f:+s.f || 0}; };
// după 12 alegeri clare, dacă un fel câștigă de trei ori din patru, amândouă variantele se fac așa
function wayLead(){ const s = wayStat(), n = s.w + s.f; return n < WAY_N ? '' : s.w / n >= WAY_WIN ? 'w' : s.f / n >= WAY_WIN ? 'f' : ''; }
function wayNote(way){ const s = wayStat(); s[way]++; if(s.w + s.f > 60){ s.w = Math.round(s.w / 2); s.f = Math.round(s.f / 2); } S.wayStat = s; saveSettings(); }
const wayPlan = (fix, pair) => { const body = /\bimage 2\b/i.test(String(fix || '')), lead = wayLead(); return body ? (pair ? ['w', 'w'] : ['w']) : pair ? (lead ? [lead, lead] : ['f', 'w']) : [lead || 'f']; };

/* ── care variantă are silueta din profil ── */
const FIG_NO = 7 * 864e5, figNo = c => !!(c.figNo && c.figNo.k === (c.photo || '') && Date.now() - c.figNo.at < FIG_NO);
const FIG_LEVEL = w => { w = String(w || '').trim().toLowerCase(); return /slimmer|smaller|narrower/.test(w) ? (/much/.test(w) ? -2 : -1) : /heavier|larger|fuller|wider/.test(w) ? (/much/.test(w) ? 2 : 1) : 0; };
async function pairFigure(c, blobs, ref, signal){
  if(!ref || !blobs || blobs.length < 2 || S.imgCheck === 'off' || !aiReady() || !bodyAdult(c) || figNo(c)) return null;
  try{
    const images = []; for(const b of [ref, ...blobs]) images.push(await blobToB64(await toJpeg(b, 896, .88)));
    const j = await evalJSON('You compare the figure of a dressed adult in photos, for an image pipeline that must keep the person the same. Answer with JSON only.', [{role:'user', images, text:
`Image 1 is the real person (head hidden on purpose). Images 2 and 3 are two new photos of the same person in another place, maybe in other clothes. Compare the whole silhouette under the clothes, always relative to the head size and allowing for pose: how wide and how full the torso is, the waist, the hips, the arms.
For each photo: "same", "slimmer", "heavier", with "much" in front for a big difference. "closest": 2 or 3, the photo whose silhouette is nearer to image 1, or 0 when they are equally near.
JSON: {"photo2":"","photo3":"","closest":0}`}], {max:300, signal, cid:c.id, aux:true, tag:'pozeai'}, x => x && x.closest != null);
    const n = Math.round(+j.closest || 0), L = [FIG_LEVEL(j.photo2), FIG_LEVEL(j.photo3)];
    return {best:n === 2 ? 0 : n === 3 ? 1 : -1, L};
  }catch(e){ if(e.name === 'AbortError') throw e; jErr(e, 'pairFigure'); if(e.refusal){ c.figNo = {k:c.photo || '', at:Date.now()}; saveChars(); } return null; }
}
const figPen = (F, i) => !F ? 0 : Math.min(.14, Math.abs(F.L[i]) * .05) + (F.best >= 0 && F.best !== i ? .05 : 0);
// amândouă cererile pleacă odată; dacă una cade, rămâne cealaltă
async function twoWays(jobs){
  const r = await Promise.allSettled(jobs.map(f => f())), stop = r.find(x => x.status === 'rejected' && x.reason && x.reason.name === 'AbortError'); if(stop) throw stop.reason;
  const ok = r.map((x, i) => x.status === 'fulfilled' ? {i, b:Array.isArray(x.value) ? x.value[0] : x.value} : null).filter(x => x && x.b);
  if(!ok.length) throw r[0].reason || new Error('Poza nu a ieșit.');
  for(const x of r) if(x.status === 'rejected') jErr(x.reason, 'twoWays');
  return ok;
}
