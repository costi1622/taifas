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
