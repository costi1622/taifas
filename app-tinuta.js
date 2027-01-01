/* ═════════ 17.60: poza arată hainele pe care personajul a spus că le poartă ═════════
   Patru locuri în care se pierdeau:
   · planul pozei se face cât ea încă „scrie”, iar mesajul ei, neterminat pe ecran, era lăsat pe dinafară;
   · când cereai tu poza, descrierea scrisă de personaj ([poză: …], cu haine cu tot) se arunca, iar scena se planifica separat;
   · reperul de corp e îmbrăcat: hainele lui treceau peste cele din text (pulover de zi peste pantaloni de pijama);
   · la recepție se căutau doar defecte de haine, nu dacă sunt hainele spuse.
   Acum: descrierea ei ajunge la planificator, hainele pleacă ca listă completă, se verifică și, dacă nu se potrivesc, se schimbă pe poza ieșită.
   Se aplică la haine obișnuite. Lenjeria și costumele de baie rămân pe drumul de dinainte, fără listă și fără schimbat de haine. */
const WEAR_SKIP = /\b(?:bra|bras|bralettes?|lingerie|underwear|undies|undergarments?|panty|panties|knickers|thongs?|g-?string|briefs|boxers?|corsets?|bustiers?|negligees?|babydoll|garters?|garter belt|bikinis?|swimsuits?|swimwear|bathing suit|see-?through|sheer|transparent|sutien\w*|chilot\w*|lenjeri\w*|desuur\w*|corset\w*|jartier\w*|bikini\w*|costum(?:ul)? de baie|transparent\w*|dezbrac\w*|undress\w*)\b/i;
const wearNorm = t => String(t || '').normalize('NFD').replace(/\p{M}/gu, '');
const wearPlain = t => { const x = wearNorm(t).trim(); return x.length > 3 && !WEAR_SKIP.test(x) && exposureMode(x) === 'clothed'; };
const WEAR_RO = /\b(?:port|poart\w*|imbrac\w*|rochi\w*|bluz\w*|tricou\w*|maio\w*|maieu\w*|camas\w*|fust\w*|pantalon\w*|blug\w*|geac\w*|pulover\w*|costum\w*|halat\w*|capot\w*|pijama\w*|palton\w*|sacou\w*|cardigan\w*|vest\w*|sort\w*|colant\w*|sosete\w*|ciorap\w*|papuc\w*|esarf\w*|fular\w*|basma\w*|caciul\w*|trening\w*|hanorac\w*|treisferturi)\b/i;
const lastSaid = ch => [...((ch && ch.msgs) || [])].reverse().find(x => x.role === 'ai' && x.text && !x.pendingImg && !x.err) || null;
// planul se face cât mesajul ei încă „se scrie”: textul e gata, deci intră și el în conversația pe care o vede planificatorul
const freshSaid = (ch, x) => !!(x && x.pending && x.text && x === lastSaid(ch) && x === ch.msgs[ch.msgs.length - 1] && !WEAR_SKIP.test(wearNorm(x.text)) && exposureMode(x.text) === 'clothed');
// descrierea scrisă de personaj în ultimul lui mesaj; la o cerere a ta intră doar dacă e chiar a acelui mesaj și despre haine obișnuite
function saidShot(ch, spont){
  const n = ch && ch.nextShot; if(!n || !n.t) return ''; if(spont) return n.t;
  const last = lastSaid(ch); return last && n.mid === last.id && wearPlain(n.t) ? n.t : '';
}
// ce a spus în ultimul mesaj, dacă vorbește despre haine (obișnuite)
function saidWear(ch){ const m = lastSaid(ch), t = m ? plain(stripMood(m.text)).slice(0, 700) : ''; return t && WEAR_RO.test(wearNorm(t)) && wearPlain(t) ? t : ''; }
const wearList = t => { const x = String(t || '').replace(/["\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:she|he)\s+(?:wears|is wearing)\s+/i, '').replace(/[.\s]+$/, ''); return /^(?:none|no|empty|nothing|n\/?a|unknown|same|-)?$/i.test(x) || !CLOTHES_ANY.test(x) || !wearPlain(x) ? '' : idCut(x, 260); };
const CLOTHES_ANY = /\b(?:dress|gown|blouse|shirt|t-?shirt|tee|top|sweater|jumper|pullover|cardigan|hoodie|sweatshirt|coat|jacket|blazer|vest|skirt|trousers|pants|jeans|shorts|leggings|tights|robe|housecoat|pyjamas?|pajamas?|nightgown|nightdress|suit|uniform|apron|overalls|tracksuit|socks|slippers|shoes|boots|sandals|scarf|headscarf|hat|tank|camisole)\b/i;
const wearOf = (c, opt) => opt && opt.wear && !(c && c.outfitLock && !(opt.asked || []).some(x => CLOTHES_SAID.test(x))) ? opt.wear : '';
const wearLine = (w, W, body) => ` ${upFirst(W.she)} wear${W.s} exactly this, head to toe: ${w}.${body ? ' These replace all the clothes of image 2.' : ''}`;

/* ── la recepție ── */
const CLOTH_SAID = 'haine altfel decât a spus';
const wearAsk = w => `The main person was described as wearing exactly this: "${w}". Report "worn": "same" when the visible garments are the described ones, "different" when a described garment that should be in view is missing or is another garment, or when a garment that is not described is worn; "unsure" otherwise. Ignore small differences of shade and anything outside the frame. "wornIs": when different, what is wrong, in Romanian, max 8 words. This does not change the anatomy verdict.\n`;
const wearSoft = j => String(j && j.worn || '').trim().toLowerCase() === 'different' ? CLOTH_SAID + (String(j.wornIs || '').trim() ? ': ' + faraLiniute(String(j.wornIs).trim()).replace(/[.\s]+$/, '').slice(0, 60) : '') : '';
// hainele se schimbă pe poza ieșită: fața, locul, lumina și poziția erau bune și rămân
async function clothRepair(c, r, signal, w){
  const blob = r && r.blob ? r.blob : r; if(!w || !(rwFor('ancorat') || useF3())) return null;
  const id = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null, W = personWords(c, id);
  const text = `Edit image 1: change only the clothes. The ${W.noun} now wears exactly this, head to toe: ${w}. These garments take the place of all the clothes in the photo and fit the same figure, just as wide and full next to the head. Everything else stays as in image 1: the face, glasses, hair, expression, pose, hands, room, framing and light. One photorealistic smartphone photo.`;
  const size = await exactSize(blob), px = Math.max(...String(size || '768x1024').split('x').map(Number));
  const out = await genImage(text, blob, signal, null, {model:'ancorat', force:{two:false, px}, one:blob, p1:text, size, quiet:true, why:'haine'});
  addUsage(c.id, imgPrice(), 'img', null, 'poze');
  const [a, b] = [(await localFace(blob, c)).d, (await localFace(out, c)).d];
  if(a != null && (b == null || b > a + .04)) return null;
  return r && r.blob ? {...r, blob:out, fd:b ?? r.fd, bd:undefined, clothFixed:true, runwareMeta:rwImageMeta.get(out) || null} : out;
}

/* ═════════ 17.63: vorbele și poza spun același lucru ═════════ */
// planificatorul numea alte haine, dar lăsa „outfit_change” gol, iar hainele din profil câștigau peste ele
const GARM = [['rochie', /\b(?:dress|gown|sundress)\b/i], ['fusta', /\bskirt\b/i], ['pantaloni', /\b(?:trousers|pants|jeans|leggings|slacks|sweatpants)\b/i], ['scurti', /\bshorts\b/i], ['casa', /\b(?:robe|housecoat|pyjamas?|pajamas?|nightgown|nightdress)\b/i], ['bluza', /\b(?:blouse|shirt)\b/i], ['tricou', /\b(?:t-?shirt|tee|tank|top|camisole)\b/i], ['pulover', /\b(?:sweater|jumper|pullover|sweatshirt|hoodie|turtleneck)\b/i], ['cardigan', /\bcardigan\b/i], ['haina', /\b(?:coat|jacket|blazer)\b/i], ['trening', /\btracksuit\b/i], ['costum', /\b(?:suit|uniform|overalls)\b/i], ['sort', /\bapron\b/i]];
const garmOf = t => { const x = String(t || '').replace(/\bt-?shirts?\b/gi, 'tee').replace(/\bdress (?=shirt|shoes|pants|trousers)/gi, ''); return GARM.filter(([, r]) => r.test(x)).map(([k]) => k); };
const wearOther = (w, usual) => { const a = garmOf(wearList(w)), b = new Set(garmOf(usual)); return !!a.length && !!b.size && a.some(k => !b.has(k)); };
// ce haine se văd de fapt în poză: le citește evaluatorul, la aceeași verificare; nu cere și nu schimbă nimic
const GARM_ASK = 'Also report "garments": the clothes the main person visibly wears in the photo, in Romanian, top to bottom, with colours, max 14 words. This does not change the anatomy verdict.\n';
const garmRead = j => { const t = faraLiniute(String(j && j.garments || '').replace(/["\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()).replace(/[.\s]+$/, '').slice(0, 140); return t.length > 3 && !/^(?:none|unsure|nimic|necunoscut)\b/i.test(t) ? t : ''; };
const GARM_TOP = /\b(?:pulover\w*|bluz\w*|camas\w*|tricou\w*|rochi\w*|cardigan\w*|hanorac\w*|halat\w*|jachet\w*|sacou\w*|palton\w*|pijama\w*|maiou\w*|geac\w*)\b/i;
/* Lenjeria nu se cere și nu se schimbă de aici. Dacă personajul a anunțat-o, iar poza a ieșit îmbrăcată, poza o spune singură. */
const saidLess = t => { const x = wearNorm(plain(stripMood(String(t || '')))); return WEAR_SKIP.test(x) || exposureMode(x) !== 'clothed'; };
function garmGap(ch, m, garm){
  if(!garm || !GARM_TOP.test(wearNorm(garm)) || WEAR_SKIP.test(wearNorm(garm))) return '';
  const i = ch.msgs.indexOf(m), said = (i < 0 ? ch.msgs : ch.msgs.slice(0, i)).filter(x => x.role === 'ai' && x.text && !x.err).pop();
  return said && saidLess(said.text) ? 'în poză: ' + garm + ', nu ca în mesaj' : '';
}
// personajul află ce se vede în poza lui, ca să nu vorbească despre alte haine
const garmNote = m => m && m.garm ? `(în poza pe care mi-ai trimis-o porți: ${m.garm}) ` : '';
const WEAR_PROMISE = ' Hainele din mesaj sunt cele din poză: spune doar ce porți cu adevărat acolo. Dacă ți se cere lenjerie sau costum de baie, nu anunța în mesaj că apari așa, poza poate ieși îmbrăcată.';

/* ── culoarea părului, măsurată în telefon ──
   În lumină caldă, motorul deschidea părul (la o persoană cu păr aproape negru ieșea șaten), iar evaluatorul punea diferența pe seama luminii.
   Se compară cât de închis e părul față de pielea aceleiași fețe, deci lumina camerei nu contează. */
const HAIR_HID = /\b(?:hat|cap|beanie|headscarf|head scarf|hood|helmet|towel|bandana|turban|wig|backlit|backlight|silhouette)\b/i, HAIR_GAP = .2;
async function hairTone(blob){
  const f = (await faceDescs(blob)).sort((a, b) => b.a - a.a)[0], lm = f && f.lm; if(!lm || lm.length < 68) return null;
  const u = URL.createObjectURL(blob);
  try{
    const im = await loadImgEl(u), W = im.naturalWidth, H = im.naturalHeight, q = W / (f.W || W), P = lm.map(p => [p[0] * q, p[1] * q]);
    const ey = (P[36][1] + P[45][1]) / 2, ex = (P[36][0] + P[45][0]) / 2, fw = Math.abs(P[16][0] - P[0][0]), ec = P[8][1] - ey, by = Math.min(...P.slice(17, 27).map(p => p[1])); if(!(fw > 36) || !(ec > 20)) return null;
    const mask = await segMask(im), cv = document.createElement('canvas'), k = Math.min(1, 900 / Math.max(W, H)); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0, cv.width, cv.height); const D = g.getImageData(0, 0, cv.width, cv.height).data;
    const px = (x0, y0, x1, y1) => { const out = [], s = Math.max(1, fw * .02); for(let y = y0; y < y1; y += s) for(let x = x0; x < x1; x += s){ if(x < 0 || y < 0 || x >= W || y >= H) continue; if(mask[Math.min(255, Math.round(y / H * 255)) * 256 + Math.min(255, Math.round(x / W * 255))] < .6) continue; const i = (Math.min(cv.height - 1, Math.round(y * k)) * cv.width + Math.min(cv.width - 1, Math.round(x * k))) * 4; out.push(.299 * D[i] + .587 * D[i + 1] + .114 * D[i + 2]); } return out.sort((a, b) => a - b); };
    const at = (a, p) => a.length >= 12 ? a[Math.floor(a.length * p)] : null;
    const skin = at(px(ex - fw * .28, ey + ec * .18, ex + fw * .28, ey + ec * .48), .5); if(!(skin > 60)) return null;
    /* 17.70: părul = ce e în conturul persoanei, în jurul capului, în afara feței. Înainte se măsurau trei dreptunghiuri fixe: la părul lins ele
       cădeau pe perete (0,80 la o brunetă cu părul la 0,25), iar poza se refăcea pe bani pentru „alt păr”. Marginea conturului nu intră. */
    const x0 = Math.min(P[0][0], P[16][0]), x1 = Math.max(P[0][0], P[16][0]), cx = (x0 + x1) / 2, rx = Math.max(x1 - x0, ec * 1.25) / 2, N = 256, M = (x, y) => { const X = Math.round(x / W * (N - 1)), Y = Math.round(y / H * (N - 1)); return X >= 0 && Y >= 0 && X < N && Y < N ? mask[Y * N + X] : 0; }, ex1 = W / N * 1.6, ey1 = H / N * 1.6;
    const cy = by + (P[8][1] - by) * .42, ry = P[8][1] - cy, hair = [], sk = skin, st = Math.max(1, fw * .025);   // elipsa feței, cu frunte
    for(let y = Math.max(0, by - ec * 1.5); y < ey + ec * .35; y += st) for(let x = Math.max(0, cx - rx * 2.1); x < Math.min(W, cx + rx * 2.1); x += st){
      if(((x - cx) / (rx * 1.12)) ** 2 + ((y - cy) / (ry * (y < cy ? 1.42 : 1.15))) ** 2 < 1) continue;
      if(M(x, y) < .8 || M(x - ex1, y) < .6 || M(x + ex1, y) < .6 || M(x, y - ey1) < .6) continue;
      const i = (Math.min(cv.height - 1, Math.round(y * k)) * cv.width + Math.min(cv.width - 1, Math.round(x * k))) * 4; hair.push(.299 * D[i] + .587 * D[i + 1] + .114 * D[i + 2]); }
    if(hair.length < 30) return null; hair.sort((a, b) => a - b); return Math.round(hair[Math.floor(hair.length * .3)] / sk * 100) / 100;
  } finally { URL.revokeObjectURL(u); }
}
async function hairRefOf(c){
  if(c.hairRef && c.hairRef.k === c.photo && c.hairRef.v === 2) return c.hairRef.s;
  const b = c.photo ? await DB.get(c.photo) : null; if(!b) return null; const s = await hairTone(b); c.hairRef = {k:c.photo, v:2, s}; saveChars(); return s;
}
// + = mai deschis decât în profil, − = mai închis; null = nu se poate măsura
async function hairGap(c, blob, shot){
  if(!c || !c.photo || (c.stil || 'photo') !== 'photo' || faceHidden(shot) || HAIR_HID.test(String(shot || '')) || LOOK_DYE.test(String(shot || '')) || photoHairAllowsMoisture(shot)) return null;
  try{ const a = await hairRefOf(c); if(a == null) return null; const b = await hairTone(blob); return b == null ? null : Math.round((b - a) * 100) / 100; }catch(e){ jErr(e, 'hairGap'); return null; }
}
const hairDark = c => c && c.hairRef && c.hairRef.k === c.photo && c.hairRef.s != null && c.hairRef.s < .42;
const hairFix = q => q == null || Math.abs(q) < HAIR_GAP ? '' : `The hair is clearly ${q > 0 ? 'darker' : 'lighter'} than in the previous attempt, the same shade as in image 1, in this light too.`;
// părul greșit se corectează pe poza ieșită; hainele, locul și poziția rămân
async function hairRepair(c, r, head, signal, q){
  const blob = r && r.blob ? r.blob : r; if(!head || !(rwFor('ancorat') || useF3())) return null;
  const id = c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null, W = personWords(c, id), en = infHairEn(c);
  const text = `Edit image 1: give the ${W.noun} exactly the hair colour from image 2, the same person${en ? ': ' + en.replace(/[.\s]+$/, '') : ''}. The hair becomes clearly ${q > 0 ? 'darker' : 'lighter'}, from the roots to the tips. Everything else stays as in image 1: the hairstyle, face, age, expression, body, clothes, pose, hands, room, framing and light. One photorealistic smartphone photo.`;
  const size = await exactSize(blob), px = Math.max(...String(size || '768x1024').split('x').map(Number));
  const out = await genImage(text, blob, signal, head, {model:'ancorat', force:{two:true}, size, px1:px, px2:768, quiet:true, why:'păr'});
  addUsage(c.id, imgPrice(), 'img', null, 'poze');
  const [a, b] = [(await localFace(blob, c)).d, (await localFace(out, c)).d];
  if(a != null && (b == null || b > a + .04)) return null;
  return r && r.blob ? {...r, blob:out, fd:b ?? r.fd, bd:undefined, hairFixed:true, runwareMeta:rwImageMeta.get(out) || null} : out;
}
