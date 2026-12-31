/* ═════════ 17.61: poza arată momentul din conversație, ca în viața reală ═════════
   Planificatorul primea ultimele mesaje fără ore (o seară de ieri trecea drept „acum”), o lumină după ceas, nu după soare (la 17:30, în decembrie, „lumină
   de după-amiază”), și nimeni nu verifica la final dacă locul, poziția, activitatea sau obiectele sunt cele din dialog.
   Acum: orele și pauzele sunt scrise între mesaje, lumina vine din răsărit și apus, iar planificatorul scoate întâi faptele („facts”), fiecare cu
   vorbele din care vine. Faptele intră în descriere, pleacă la generator și se verifică pe poza ieșită; ce lipsește se cere din nou. */
const SUN_UP = [470, 440, 390, 395, 350, 330, 345, 380, 415, 450, 430, 465], SUN_DN = [1020, 1060, 1100, 1200, 1235, 1265, 1260, 1220, 1165, 1110, 1010, 995];   // minute, ~45° N, ora locală
const seasonEn = m => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][m];
function lightEn(d, w){   // w = vremea reală de acolo (zi/noapte, răsărit, apus), când se știe
  const t = d.getHours() * 60 + d.getMinutes(), day = w ? w.day : null, up = w && w.sr || SUN_UP[d.getMonth()], dn = w && w.ss || SUN_DN[d.getMonth()];
  if(day === false || (day !== true && (t < up - 25 || t > dn + 30))) return t < 300 ? 'late night, dark outside, only lamps on' : t < up ? 'early morning, still dark outside, lamps on' : t > 1290 || t < 300 ? 'night, dark outside, warm lamps on' : 'evening, already dark outside, warm lamps on';
  return t < up + 50 ? 'early morning, soft dawn light' : t < 660 ? 'morning daylight' : t < 840 ? 'midday daylight' : t < dn - 75 ? 'afternoon daylight' : t < dn + 5 ? 'late afternoon, low golden sun' : 'dusk, fading blue light outside, lamps on';
}
const nowEn = (d, w) => `${d.toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'long'})}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} (${lightEn(d, w)}; ${seasonEn(d.getMonth())})`;
const gapEn = ms => { const h = ms / 36e5; return h < 1 ? Math.round(ms / 6e4) + ' minutes' : h < 30 ? Math.round(h) + (Math.round(h) === 1 ? ' hour' : ' hours') : Math.round(h / 24) + (Math.round(h / 24) === 1 ? ' day' : ' days'); };
// mesajele, cu pauzele dintre ele: ce era valabil înainte de o pauză lungă nu mai e neapărat „acum”
function ctxTalk(list, say, now = Date.now()){
  const out = []; let last = 0;
  for(const m of list){ if(last && m.ts && m.ts - last > 45 * 6e4) out.push(`(… ${gapEn(m.ts - last)} later …)`); out.push(say(m)); if(m.ts) last = m.ts; }
  if(last && now - last > 45 * 6e4) out.push(`(… ${gapEn(now - last)} have passed since the last message; the photo is taken NOW …)`);
  return out.join('\n');
}
function ctxPast(c, ch){
  const s = String(ch && ch.summary || '').replace(/\s+/g, ' ').trim(), d = dayKey(Date.now()), ev = ((c && c.evOff) ? [] : (c && c.ev) || []).filter(e => e && e.d === d && e.t).slice(0, 3).map(e => String(e.t).slice(0, 90));
  return (s ? `Older part of the conversation, summarised (background only: people, places, objects she owns; it is not the present moment): ${s.slice(-900)}\n` : '') + (ev.length ? `In ${c.name}'s agenda for today: ${ev.join('; ')}.\n` : '');
}
const FACT_RULE = `0. FIRST fill "facts": every concrete thing the conversation establishes about THIS moment that a camera would record: the place and room, what she is on or next to, the body position, what she is doing, the objects she is holding or using, who is with her, light, weather, a detail she has just mentioned (wet hair, flour on the hands, a bandaged finger, a new curtain). 3 to 8 facts, each with the words it comes from. The latest message wins; whatever is over, only planned, wished for, joked about or told about another day is NOT a fact. When hours have passed since the last message, that activity is over: use the routine and the hour, keeping only what stays true. Then write "shot" so that every fact is visible in it. Everything must be possible in real life at this hour, in this season and in this room: dark windows after sunset, a coat outdoors in winter, a thing being used in the way people use it, only two hands.\n`;
const FACT_KEYS = `"facts":[{"k":"place | position | activity | object | people | light | weather | detail","v":"the visible fact in English, 2-10 words","ro":"același lucru în română, 2-6 cuvinte","said":"the words in the conversation it comes from"}],\n `;
// faptele folosibile: cu sursă, vizibile, obișnuite; hainele au drumul lor (app-tinuta.js)
function factsOf(j){
  const out = [], seen = new Set();
  for(const f of Array.isArray(j && j.facts) ? j.facts : []){
    if(!f || typeof f !== 'object') continue; const k = String(f.k || '').toLowerCase().split(/[^a-z]/)[0], v = String(f.v || '').replace(/["\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '').slice(0, 110), said = String(f.said || '').trim();
    if(v.length < 4 || said.length < 2 || /^(?:clothes|clothing|outfit|camera|mood|expression)$/.test(k) || /\b(?:selfie|camera|phone in hand|wear(?:s|ing)?)\b/i.test(v) || WEAR_SKIP.test(wearNorm(v)) || exposureMode(v) !== 'clothed') continue;
    const key = v.toLowerCase(); if(seen.has(key)) continue; seen.add(key);
    out.push({k, v, ro:faraLiniute(String(f.ro || '').replace(/[<>"]/g, '').trim()).slice(0, 60)}); if(out.length >= 7) break;
  }
  return out;
}
// un fapt care nu apare deloc în descriere se adaugă: planificatorul le mai uită când scrie frumos
function factsInto(shot, facts){ const miss = askMissing(facts.map(f => f.v), shot); return miss.length ? String(shot).replace(/[.\s]+$/, '') + '. ' + miss.map(upFirst).join('. ') : shot; }

/* ── pe poza ieșită ── */
const CTX_BAD = 'altfel decât în conversație';
const factAsk = L => `This photo should show the moment from a conversation. Facts: ${L.map((f, i) => `${i + 1}. ${f.v}`).join('; ')}. Report "facts": one answer per number, in order: "yes" when the photo shows it, "no" when the photo clearly shows something else or it should be in view and is missing, "hidden" when it is outside the frame or cannot be judged. Judge the meaning, not the wording. This does not change the anatomy verdict.\n`;
function factRead(L, j){ const a = Array.isArray(j && j.facts) ? j.facts : []; return L.map((f, i) => { const x = String(a[i] && a[i].answer || a[i] || '').trim().toLowerCase(); return {...f, ok:x.startsWith('yes') ? 1 : x.startsWith('no') ? 0 : null}; }); }
const factSoft = R => { const b = (R || []).filter(f => f.ok === 0); return b.length ? [CTX_BAD + ': ' + b.slice(0, 2).map(f => f.ro || f.v).join(', ')] : []; };
const factFix = R => { const b = (R || []).filter(f => f.ok === 0); return b.length ? `Clearly visible in this photo: ${b.map(f => f.v).join('; ')}.` : ''; };
const factLine = m => Array.isArray(m && m.facts) && m.facts.length ? 'Din conversație: ' + m.facts.map(f => (f.ok === 1 ? '✓ ' : f.ok === 0 ? '✗ ' : '· ') + (f.ro || f.v)).join(' · ') : '';
