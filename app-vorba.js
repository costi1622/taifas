/* Taifas 17.68 — vorba dată.
   Cazul: „îți scriu când ajung”, „mă duc să văd și revin”, „îl întreb și-ți zic”, iar apoi nimic, sau altă discuție, ca și cum n-ar fi existat.
   Cauzele: (1) o promisiune se ținea minte doar dacă modelul adăuga eticheta [programez: ora]; fără oră exactă, niciodată; (2) la ora ei, promisiunea
   se ștergea înainte să fie scrisă: fără internet sau fără credit, se pierdea; (3) după 45 de minute firul se socotea încheiat, iar la revenire
   personajul primea îndemnuri să povestească altceva; (4) în grup, doar „îți scriu în privat” avea urmare, și aceea în câteva secunde, chiar dacă zicea „diseară”.
   Acum: promisiunile se citesc din mesaj, în telefon, fără cost: cine, ce, pe când. Cele de scris, sunat, revenit, aflat și trimis se întâmplă la vremea lor;
   restul (ce are de făcut, ce ai zis tu că faci) rămân notate până se lămuresc. */
const VB_MAX = 24, VB_MSG = new Set(['scrie', 'suna', 'revin', 'afla', 'trimite']);
const vbN = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‐-―−]/g, '-').replace(/[’`´]/g, "'");
const VB_NR = {un:1, o:1, una:1, doi:2, doua:2, trei:3, patru:4, cinci:5, sase:6, sapte:7, opt:8, noua:9, zece:10, unsprezece:11, doisprezece:12, douasprezece:12, cincisprezece:15, douazeci:20, treizeci:30};
const VB_NW = '(\\d{1,3}|' + Object.keys(VB_NR).join('|') + ')', vbNr = x => /^\d/.test(x) ? +x : VB_NR[x];
const VB_ZI = ['duminica', 'luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata'];
const vbH = t => { let h = 7; for(const ch of String(t)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
/* Când? → {at, fix} sau null. s = propoziția, fără diacritice. */
function vbCand(s, now, c){
  const M = 6e4, d = new Date(now), set = (zile, h, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + zile); x.setHours(h, m, 0, 0); return x.getTime(); }, jit = (vbH(s) % 11) * M;
  let m;
  if(/\b(?:intr-?o? ?jumatate de ora|(?:in|peste) (?:o )?jumatate de ora|o jumatate de ora)\b/.test(s)) return {at:now + 30 * M, fix:false};
  if(/\bsfert de ora\b/.test(s)) return {at:now + 15 * M, fix:false};
  if(m = s.match(new RegExp('\\b(?:in|peste|dupa|intr-?)? ?' + VB_NW + ' (?:de )?(minut\\w*|min|ore|ora|zile|saptaman\\w*)\\b'))){ const n = vbNr(m[1]), u = m[2]; if(n > 0 && !/\bde (?:\d+ )?(?:ore|zile|ani)\b/.test(s.slice(0, m.index + 3))) return {at:now + n * (/^min/.test(u) ? 1 : /^or/.test(u) ? 60 : /^zi/.test(u) ? 1440 : 10080) * M, fix:false}; }
  if(/\b(?:in )?cateva minute\b/.test(s)) return {at:now + (6 + vbH(s) % 5) * M, fix:false};
  if(/\b(?:in )?cateva ore\b/.test(s)) return {at:now + 180 * M + jit, fix:false};
  // ziua
  let zi = null; if(/\bpoimaine\b/.test(s)) zi = 2; else if(/\bmaine\b/.test(s)) zi = 1; else if(/\b(?:azi|astazi|diseara|deseara|asta[- ]seara|dupa-?\s?amiaza asta)\b/.test(s)) zi = 0;
  else if(/\b(?:in|la) (?:weekend|sfarsitul? (?:de )?saptaman\w*)\b/.test(s)) zi = (6 - d.getDay() + 7) % 7 || 7;
  else if(m = s.match(/(\S+ )?\b(duminica|luni|marti|miercuri|joi|vineri|sambata)\b/)){ if(!(m[2] === 'luni' && /^(?:\d+|doua|trei|patru|cateva|multe|sase|de) $/.test(m[1] || ''))) zi = (VB_ZI.indexOf(m[2]) - d.getDay() + 7) % 7 || 7; }
  const seara = /\b(?:di|de)?seara\b|\bnoapte\b/.test(s), pm = /\bdupa-?\s?amiaz/.test(s), dim = /\bdimineat/.test(s), pr = /\bpranz/.test(s);
  // ora
  if((m = s.match(/\b(?:pe )?(?:la|dupa|ora|pana la|in jur de|spre) (?:ora )?(\d{1,2})(?:[:.](\d{2}))?\b(?! ?(?:lei|minut|ore|ani|km|la suta|%|zile))/)) || (m = s.match(/\b(?:la|ora) (?:ora )?(una|doua|trei|patru|cinci|sase|sapte|opt|noua|zece|unsprezece|douasprezece|doisprezece)\b(?! (?:zile|ore|minute|femei|case|magazine|persoane|prieten))()/))){
    let h = vbNr(m[1]), mi = +(m[2] || 0); const rest = s.slice(m.index + m[0].length, m.index + m[0].length + 18);
    if(/^ (?:si jumatate|jumate|si jumate)/.test(rest)) mi = 30; else if(/^ si un sfert/.test(rest)) mi = 15; else if(/^ fara un sfert/.test(rest)){ h--; mi = 45; }
    if(h >= 0 && h < 24 && mi < 60){ if(h < 12 && (seara && h >= 5 || pm && h <= 7)) h += 12; let at = set(zi || 0, h, mi);
      if(zi == null && at <= now + M){ const q = h < 12 ? set(0, h + 12, mi) : 0; at = q > now + M ? q : set(1, h, mi); } else if(zi === 0 && at <= now && h < 12) at = set(0, h + 12, mi);
      return at > now ? {at, fix:true} : null; }
  }
  const wake = at => c && typeof prewWake === 'function' ? prewWake(c, at) : at;
  if(zi != null && zi > 0) return {at:wake(set(zi, seara ? 20 : pm ? 16 : pr ? 13 : dim ? 8 : 10, 25) + jit), fix:false};
  if(seara && zi === 0) return {at:d.getHours() >= 19 ? now + 80 * M + jit : set(0, 20, 5) + jit, fix:false};
  if(/\bcand ma trezesc\b/.test(s) || dim && d.getHours() >= 11) return {at:wake(set(d.getHours() < 5 ? 0 : 1, 8, 20) + jit), fix:false};
  if(/\binainte (?:de culcare|sa ma culc|de somn)\b/.test(s)) return {at:Math.max(set(0, 22, 20), now + 30 * M) + jit, fix:false};
  if(pr && d.getHours() < 12) return {at:set(0, 13) + jit, fix:false};
  if(pm && d.getHours() < 15) return {at:set(0, 16) + jit, fix:false};
  if(seara && d.getHours() < 19) return {at:set(0, 20) + jit, fix:false};
  if(/\b(?:dupa|cand|cum|imediat ce|indata ce)\b.{0,30}\b(?:munca|serviciu|servici|program|tura|sedinta|birou|atelier|magazin|cursuri|curs|scoala)\b/.test(s)){ const lf = c && lifeNow(c, now); if(lf && lf.b === 1){ for(let i = 1; i < 40; i++){ const q = lifeNow(c, now + i * 15 * M); if(!q || q.w !== lf.w) return {at:now + i * 15 * M + jit, fix:false}; } } return {at:now + 120 * M + jit, fix:false}; }
  if(/\b(?:cand|cum|dupa ce|imediat ce|indata ce|pana) (?:ma )?(?:ajung|intorc)\b/.test(s)) return {at:now + 45 * M + jit, fix:false};
  if(/\b(?:dupa (?:dus|masa|cina|baie|film)|dupa ce (?:mananc|fac dus|spal)|cand ies din (?:dus|baie|cada))\b/.test(s)) return {at:now + 35 * M + jit, fix:false};
  if(/\b(?:cand|cum|dupa ce|imediat ce|indata ce) (?:termin|scap|apuc|pot|am (?:timp|o clipa)|ies|aflu|vad|stiu|gasesc|prind)\b/.test(s)) return {at:now + 75 * M + jit, fix:false};
  if(/\b(?:mai tarziu|mai incolo|mai spre seara|pe urma)\b/.test(s)) return {at:now + 120 * M + jit, fix:false};
  if(/\b(?:imediat|acusi|intr-o clipa|o clipa|o secunda|o clipita|acum vin|numaidecat|repede)\b/.test(s)) return {at:now + (4 + vbH(s) % 4) * M, fix:false};
  return null;
}
/* Ce promite un mesaj? Doar la persoana întâi, hotărât: fără „dacă”, „poate”, negații sau întrebări. */
const VB_TIE = "(?:iti|-ti|ti|te|va|v)(?:[ -]|(?<=-ti) ?)";
const VB_SA = /\b(?:o sa|am sa|voi|promit|sigur)\b/, VB_ZIC = /\b(?:zic|spun|povestesc|explic|raspund)\b/;
const VB_RE0 = {
  afla:new RegExp("\\b(?:ma uit|verific|caut|aflu|vad|intreb|sun|vorbesc|ma interesez|ma gandesc|cercetez|trec pe la|citesc|incerc|fac rost)\\b.{0,70}?\\b(?:si|apoi|dupa|pe urma)\\b.{0,14}?(?:iti|-ti|ti|te|va) ?(?:mai )?(?:zic|spun|anunt|scriu|povestesc|dau (?:de stire|semn|un semn|mesaj|un mesaj))\\b"),
  suna:/(?:\bte|\bva|\bv-oi|\bte-oi) (?:mai )?(?:sun|suna|apelez)\b|\b(?:iti|ti|-ti) ?(?:dau|voi da) (?:un )?(?:telefon|apel)\b/,
  scrie:/(?:\biti|-ti|\bti|\bva) ?(?:mai )?(?:scriu|las (?:un )?mesaj|dau (?:un )?(?:mesaj|semn|sms|de stire)|zic|spun|povestesc|explic|raspund)\b|\b(?:te|va) (?:mai )?(?:caut|anunt)\b|\b(?:voi|o sa|am sa) (?:te |iti |ti )?(?:scriu|anunt|caut)\b/,
  trimite:/(?:\biti|-ti|\bti|\bva) ?(?:mai )?(?:trimit|arat|pun|fac|aduc|dau)\b/,
  revin:/\b(?:revin|ma intorc|vin inapoi|ma reintorc)\b(?! (?:acasa|de la|din|in (?!\d|o |cateva|cinci|zece|doua|trei|jumatate|cinci|cincisprezece|douazeci|un )|la munca|la tine|pe |cu trenul|cu masina|maine acasa))/,
  pauza:/\b(?:stai|asteapta|da-mi|doar) (?:putin|un pic|nitel|o clipa|o secunda|un minut|doua minute|cinci minute|2 minute|5 minute)\b.{0,10}\b(?:ca|si|sa)\b.{0,6}\b(?:ma duc|vad|iau|deschid|sun|pun|caut|verific|inchid|opresc|merg|raspund)\b/,
  face:/\b(?:merg|ma duc|plec|fac|gatesc|vorbesc|ma vad|ma intalnesc|termin|incep|iau|cumpar|vin|trec|ajung|duc|spal|coc|repar|cos|platesc|rezolv|intreb|caut|aduc|pregatesc|dau examen|am (?:o |un )?(?:programare|sedinta|interviu|examen|nunta|botez|intalnire|analize|control|zbor|tren))\b/
};
const VB_NU = /(?<!\b(?:vad|uit|verific|intreb|aflu|stiu|interesez|intreb pe \w+|zic|spun) )\bdaca\b|\b(?:poate|parca|probabil|as putea|as vrea|vedem|trebuia|voiam|vroiam|era sa|obicei|mereu|intotdeauna|niciodata|oricum nu|n-apuc|n-am|ziceam|mi-ai|ai zis|ai spus|ai promis)\b/;
function vbSpus(text, now = Date.now(), c = null, o = {}){
  const raw = stripMood(stripReact(String(text || ''))).replace(/\[[^\]\n]*\]/g, ' ').replace(/\*[^*\n]*\*/g, '. ').replace(/„[^”]*”/g, ' '), out = [];
  for(const sen of raw.split(/(?<=[.!?…;])\s+|\n+/)){
    const t = sen.replace(/\s+/g, ' ').trim(), s = vbN(t).replace(/\b(?:noapte buna|seara buna|buna (?:seara|dimineata|ziua)|somn usor)\b/g, ' ').replace(/\s+/g, ' ').trim(); if(s.length < 6 || s.length > 400 || /\?\s*$/.test(t)) continue;
    const k = ['afla', 'suna', 'revin', 'pauza', 'scrie', 'trimite'].find(q => VB_RE0[q].test(s)), w = vbCand(s, now, c), sa = VB_SA.test(s);
    if(VB_NU.test(s)) continue;
    const hit = k && s.match(VB_RE0[k]), neg = hit && /\b(?:nu|nici|n)[ -]*(?:o sa[ -]*|am sa[ -]*|voi )?(?:mai )?(?:iti|ti|te|va)?[ -]*$/.test(s.slice(0, hit.index)) || hit && /\bnu\b/.test(hit[0]);
    let kind = '', at = 0;
    if(hit && !neg){
      const ales = () => !!w || /\b(?:mai tarziu|dupa)\b/.test(s);
      if(k === 'afla'){ kind = k; at = w ? w.at : now + (25 + vbH(s) % 20) * 6e4; }
      else if(k === 'revin' || k === 'pauza'){ if(k === 'pauza' || !/\brevin la\b/.test(s)){ kind = 'revin'; at = w ? w.at : now + (7 + vbH(s) % 6) * 6e4; } }
      else if(k === 'suna'){ if(!/\b(?:acum|imediat)\b/.test(s) && (w || sa || /\beu\b/.test(s))){ kind = k; at = w ? w.at : now + 180 * 6e4; } }
      else if(k === 'scrie'){ if(VB_ZIC.test(hit[0]) ? ales() : w || sa || /\beu\b|\bvorbim\b/.test(s)){ if(!(/\b(?:acum|sincer|drept|cinstit)\b/.test(s) && !w)){ kind = k; at = w ? w.at : now + 180 * 6e4; } } }
      else if(k === 'trimite'){ if(/\b(?:trimit|arat)\b/.test(hit[0]) ? ales() || sa && !/\b(?:acum|imediat)\b/.test(s) && !/\bpoz|\bfoto|\bselfie/.test(s) : false){ kind = k; at = w ? w.at : now + 120 * 6e4; } }
    }
    if(!kind && VB_RE0.face.test(s) && (w && w.at - now > 20 * 6e4 || sa) && !/\bnu (?:mai )?(?:merg|ma duc|plec|fac|vin|trec|ajung|am)\b/.test(s)){ kind = 'face'; at = w ? w.at : 0; }
    if(!kind || out.some(x => x.k === kind)) continue;
    out.push({k:kind, t:t.length > 170 ? t.slice(0, 167).replace(/\s+\S*$/, '') + '…' : t, at:Math.round(at), fix:!!(w && w.fix), ...(kind === 'trimite' && /\bpoz|\bfoto|\bselfie/.test(s) ? {poza:1} : {})});
  }
  return out.slice(0, o.max || 3);
}
/* 17.69: planurile de amândoi: „Ne vedem sâmbătă?” – „Da, la 5, la cofetărie.” Întrebarea unuia și „da”-ul celuilalt fac un plan. */
const VB_NOI = /\b(?:ne (?:vedem|intalnim|uitam|plimbam)|mergem|iesim|plecam|mancam|gatim|facem|bem|sarbatorim|vii (?:la mine|pe la mine)|vin la tine|trec pe la tine|te iau de|te astept)\b/, VB_DA = /^(?:da\b|sigur|bine|ok\b|okay|perfect|desigur|cu drag|hai\b|abia astept|super|de acord|normal|clar|cum sa nu|asa facem|batem palma|mi se pare bine)/;
function vbPlan(prev, m, c){
  if(!prev || prev.role === m.role || (m.ts || 0) - (prev.ts || 0) > 12 * 36e5) return null;
  const a = vbN(stripMood(stripReact(prev.text)).replace(/\*[^*\n]*\*/g, ' ')), b = vbN(stripMood(stripReact(m.text)).replace(/\*[^*\n]*\*/g, ' ')).trim(); if(!VB_DA.test(b) || a.length > 500) return null;
  const sen = a.split(/(?<=[.!?])\s+/).find(s => VB_NOI.test(s) && !/\b(?:n-o sa|nu (?:mai )?(?:ne|mergem|iesim|plecam|vin|vii)|daca|ai vrea|ar fi)\b/.test(s)); if(!sen) return null;
  const w = vbCand(sen, m.ts || Date.now(), null), w2 = vbCand(b.slice(0, 120), m.ts || Date.now(), null); if(!w && !w2) return null;
  let at = (w || w2).at; if(w && w2 && w2.fix && !w.fix){ const d = new Date(w.at), h = new Date(w2.at), cand = [h.getHours(), h.getHours() + 12].filter(x => x < 24 && x >= 8); d.setHours(cand.find(x => x >= 12) ?? cand[0] ?? h.getHours(), h.getMinutes(), 0, 0); at = d.getTime(); }
  if(at - (m.ts || Date.now()) < 30 * 6e4) return null;
  const clip = t => plain(stripMood(stripReact(t))).replace(/\s+/g, ' ').trim().slice(0, 90); return {k:'plan', at, t:`${clip(prev.text)} – ${clip(m.text)}`};
}
/* ── carnetul unei conversații private: ch.vb ── */
const vbLit = t => vbN(t).replace(/[^a-z0-9]+/g, '');
const vbOpen = ch => (ch && ch.vb || []).filter(e => !e.s);
const vbSame = (a, b) => { const x = new Set(vbN(a).split(/[^a-z0-9]+/).filter(w => w.length > 3)), y = vbN(b).split(/[^a-z0-9]+/).filter(w => w.length > 3); return y.length > 0 && y.filter(w => x.has(w)).length / Math.max(1, Math.min(x.size, y.length)) >= .6; };
function vbClose(c, ch, e, s){
  e.s = s; e.done = Date.now(); if(e.sid && c){ c.sched = (c.sched || []).filter(x => x.id !== e.sid); pushCancel('s:' + e.sid); if(prewL) prewL = prewL.filter(w => w.sched !== e.sid); }
}
/* Citește ce e nou în conversație; se poate apela oricând. Întoarce câte promisiuni noi a găsit. */
function vbScan(c, ch){
  if(!c || !ch || !ch.msgs) return 0; const now = Date.now(), L = ch.msgs.filter(m => !m.err && !m.pending && !m.guest && m.text && (m.role === 'ai' || m.role === 'user')); ch.vb = ch.vb || [];
  // mesajul șters sau rescris altfel își ia promisiunea cu el
  for(const e of ch.vb) if(!e.s && e.mid){ const m = ch.msgs.find(x => x.id === e.mid); if(!m || e.k !== 'plan' && !m.pending && !vbLit(m.text).includes(vbLit(e.t).slice(0, 24))){ vbClose(c, ch, e, 'șters'); e.rm = 1; } }
  ch.vb = ch.vb.filter(e => !e.rm);
  const from = ch.vbAt || now - 864e5; let n = 0, soft = (c.sched || []).filter(x => x.vb).length;
  for(const m of L.slice(-14)){
    const key = m.id + '|' + String(m.text).length; if((m.ts || 0) < from || (ch.vbK || []).includes(key)) continue; ch.vbK = [...(ch.vbK || []), key].slice(-24);
    if(ch.vb.some(e => e.mid === m.id)) continue;
    const w = m.role === 'ai' ? 'ea' : 'el', ts = m.ts || now, pl = vbPlan(L[L.indexOf(m) - 1], m, c);
    if(pl){ for(const e of vbOpen(ch)) if(e.k === 'plan' && vbSame(e.t, pl.t)) e.s = 'mutat'; ch.vb.push({id:uid(), w:'noi', k:'plan', t:pl.t, at:pl.at, made:ts, mid:m.id}); n++; continue; }
    if(w === 'el' && /\b(?:nu (?:imi |ma )?mai (?:scrie|suna|cauta)|nu mai e nevoie|nu-mi mai (?:scrie|trimite))\b/.test(vbN(m.text))) for(const e of vbOpen(ch)) if(e.w === 'ea' && VB_MSG.has(e.k)) vbClose(c, ch, e, 'căzut');
    for(const p of vbSpus(m.text, ts, w === 'ea' ? c : null, {max:2})){
      if(m.sched && !p.fix && p.k !== 'face') continue;   // un mesaj promis nu naște singur altul, la nesfârșit
      const old = vbOpen(ch).find(e => e.w === w && (e.k === p.k && (p.k === 'revin' || p.k === 'suna' || vbSame(e.t, p.t)))); if(old){ if(old.sid) vbClose(c, ch, old, 'mutat'); else old.s = 'mutat'; }
      const e = {id:uid(), w, k:p.k, t:p.t, at:p.at, made:ts, mid:m.id, ...(p.poza ? {poza:1} : {})}; ch.vb.push(e); n++;
      if(w !== 'ea' || !VB_MSG.has(p.k) || p.at < now - 6e4) continue;
      const has = (c.sched || []).find(x => x.tid === (ch.tid || 'main') && !x.via && (Math.abs(x.made - ts) < 2 * 6e4 || Math.abs(x.at - p.at) < 5 * 6e4));   // a pus chiar el ora, cu eticheta
      if(has){ e.sid = has.id; e.at = has.at; has.vb = e.id; has.k = has.k || p.k; continue; }
      if(soft >= 6) continue; soft++;
      e.sid = uid(); c.sched = [...(c.sched || []), {id:e.sid, tid:ch.tid || 'main', at:p.at, note:p.t, made:ts, vb:e.id, k:p.k, ...(p.poza ? {poza:1} : {})}].sort((a, b) => a.at - b.at); pushAt('s:' + e.sid, p.at, c.name, '💬 Ți-a scris un mesaj', 'c:' + c.id);
    }
  }
  ch.vbAt = Math.max(from, now - 864e5);
  for(const e of vbOpen(ch)) if(now - Math.max(e.at || 0, e.made) > (e.k === 'face' || e.k === 'plan' ? 2 : 4) * 864e5 || (e.n || 0) >= 5) e.s = 'vechi';
  ch.vb = ch.vb.filter(e => !e.s || now - (e.done || e.made) < 3 * 864e5).slice(-VB_MAX); return n;
}
const VB_TAG = /\s*\[vorba\s*(\d{1,2})\s*:\s*([^\]\n]{2,60})\]/gi;
function vbTags(c, ch, full){   // ce spune modelul că s-a lămurit
  for(const m of String(full || '').matchAll(VB_TAG)){ const e = (ch.vb || []).find(x => x.id === (ch.vbNr || [])[m[1] - 1]); if(!e || e.s) continue; const t = vbN(m[2]);
    if(/amanat/.test(t)){ const w = (/\d{1,2}[:.]\d{2}/.test(t) && parseSched(m[2].replace(/^\s*am[âa]nat[ăa]?\s*/i, ''))) || vbCand(t, Date.now(), c); if(w){ e.at = w.at; const x = e.sid && (c.sched || []).find(y => y.id === e.sid); if(x){ x.at = w.at; pushAt('s:' + x.id, w.at, c.name, '💬 Ți-a scris un mesaj', 'c:' + c.id); } } }
    else if(/tinut|lamurit|gata|facut/.test(t)) vbClose(c, ch, e, 'ținut'); else if(/cazut|renunt|anulat/.test(t)) vbClose(c, ch, e, 'căzut'); }
}
const vbAcum = ms => ms < 90e3 ? 'chiar acum' : ms < 36e5 ? 'acum ' + Math.round(ms / 6e4) + ' min' : 'acum ' + gapText(ms);
const vbStare = (e, now) => !e.at ? '' : e.at > now ? `pentru ${whenText(e.at)}` : e.k === 'plan' ? 'ora a trecut; dacă nu ați trăit-o aici, întreabă ce s-a întâmplat, nu inventa cum a fost' : e.k === 'face' ? 'momentul a trecut' : 'e momentul';
/* Nota din coada mesajului: doar ce nu se mai vede în ultimele mesaje sau a ajuns la scadență. */
function vbNote(c, ch, idx, o = {}){
  const now = Date.now(), u = S.userName.trim() || 'el', L = ch.msgs.slice(0, idx ?? ch.msgs.length).filter(m => !m.err && !m.pending && m.text), near = new Set(L.slice(-5).map(m => m.id));
  const all = vbOpen(ch).filter(e => !e.now && (!near.has(e.mid) || e.at && e.at <= now || now - e.made > FIR_GAP)).sort((a, b) => (a.at && a.at <= now ? 0 : 1) - (b.at && b.at <= now ? 0 : 1) || b.made - a.made).slice(0, 4);
  ch.vbNr = all.map(e => e.id); if(!all.length) return ''; if(!o.dry) for(const e of all) if(e.at && e.at <= now) e.n = (e.n || 0) + 1;
  return `(Vorba dată, rămasă deschisă: ${all.map((e, i) => { const st = vbStare(e, now); return `${i + 1}. ${e.w === 'noi' ? 'v-ați înțeles amândoi' : e.w === 'ea' ? 'tu' : u}, ${vbAcum(now - e.made)}: „${e.t}”${st ? ' (' + st + ')' : ''}`; }).join(' ')} S-a spus și rămâne adevărat. Ce ai promis tu și e momentul: faci acum sau spui cinstit că n-ai apucat. Ce trebuia să se fi întâmplat deja are urmări: se știe cum a ieșit. Ce a zis ${u} că face: ții cont, îl întrebi cum a fost când se potrivește. Ce e pentru mai târziu rămâne pentru atunci; nu o lua înainte și nu o repeta. Când una s-a lămurit, adaugă la final, pe rând separat, [vorba NR: ținută] sau [vorba NR: căzută], iar dacă o muți, [vorba NR: amânată ZIUA HH:MM].)`;
}
/* După o pauză: de unde ați rămas. Înainte se spunea doar cât a trecut. */
function vbPauza(c, ch, idx, o = {}){
  const L = ch.msgs.slice(0, idx ?? ch.msgs.length).filter(m => !m.err && !m.pending && !m.guest && m.text && (m.role === 'ai' || m.role === 'user')), now = Date.now(); let k = L.length - 1;
  if(!o.pro && L[k] && L[k].role === 'user') while(k >= 0 && L[k].role === 'user' && now - L[k].ts < FIR_GAP) k--;
  if(k < 1 || now - L[k].ts < FIR_GAP || now - L[k].ts > 10 * 864e5) return '';
  const u = S.userName.trim() || 'el', clip = m => plain(stripMood(stripReact(m.text))).replace(/\s+/g, ' ').trim().slice(0, 150), two = L.slice(Math.max(0, k - 1), k + 1); if(two.some(m => FIR_PA.test(firText(m)))) return '';
  const q = two[1].role === 'ai' && /\?\s*$/.test(clip(two[1])) ? ' Întrebarea ta a rămas fără răspuns.' : two[1].role === 'user' ? ` Ultimul cuvânt a fost al lui ${u}.` : '';
  return `(De unde ați rămas, acum ${gapText(now - two[1].ts)}: ${two.map(m => `${m.role === 'user' ? u : 'tu'}: „${clip(m)}”`).join(' ')}${q} Discuția aceea a existat: ${o.pro ? 'pornești de la ea' : `dacă ${u} nu aduce altceva, o continui; dacă aduce, îl urmezi`}, fără să sari singur la un subiect fără legătură.)`;
}
const vbHot = ch => vbOpen(ch).some(e => e.at && e.at <= Date.now());
/* Modelul neagă ceva ce a promis? */
function vbNeaga(ch, x){ const e = vbOpen(ch).filter(e => e.w === 'ea').pop(); return e && /\b(?:n am (?:zis|spus|promis)|nu (?:ti |iti )?am (?:zis|spus|promis)|cand am (?:zis|spus|promis)|nu mi amintesc sa fi (?:zis|spus))\b/.test(x) ? `chiar tu ai spus: „${e.t}”; nu nega, ține-te de ea` : ''; }

/* ── la vremea ei ── */
const vbSuna = x => x.k ? x.k === 'suna' : /\b(sun|apel|telefon|video)/i.test(x.note || '');
function vbRegie(c, x, ch, o = {}){   // ce are de făcut personajul când se împlinește promisiunea
  const u = S.userName.trim() || 'utilizatorul', hm = fmtD({hour:'2-digit', minute:'2-digit'}, new Date(x.at)), said = x.note ? `„${x.note}”` : '', late = Date.now() - x.at > 40 * 6e4 && !o.before && ch && ch.msgs.some(m => m.role === 'user' && m.ts > x.at);
  const core = x.k === 'revin' ? `i-ai spus lui ${u}: ${said}, și acum te-ai întors. Spune în câteva cuvinte ce ai făcut, apoi reia de unde rămăseserăți, la ce ți-a scris el ultima dată.`
    : x.k === 'afla' ? `i-ai spus lui ${u}: ${said}. Acum știi: spune-i concret ce ai aflat (un rezultat firesc, cu amănunte, care se potrivește cu ce știți amândoi), nu amâna din nou.`
    : x.k === 'trimite' ? `i-ai spus lui ${u}: ${said}. Trimite acum: scrie chiar conținutul în mesaj (rețeta, adresa, lista), nu doar că îl trimiți.${/\bpoz|\bfoto|\bselfie/.test(vbN(x.note)) ? ' Dacă era vorba de o poză și ai eticheta pentru poze, folosește-o; altfel spune cinstit de ce nu poți acum.' : ''}`
    : vbSuna(x) ? `i-ai promis lui ${u} că îl suni: ${said}. Ai încercat și n-a răspuns; scrie-i asta scurt și spune-i de ce îl căutai.`
    : `e ora ${hm}, momentul la care i-ai promis lui ${u} că îi scrii${said ? ' (' + said + ')' : ''}. Scrie-i acum mesajul promis, despre ce ați vorbit atunci.`;
  const e = ch && (ch.vb || []).find(y => y.id === x.vb), deja = e && e.n ? ' Dacă i-ai spus deja între timp, nu o lua de la capăt: doar o urmare scurtă.' : '';
  return core + deja + (late ? ` Între timp a trecut ora (${hm}) și ați mai vorbit: recunoști scurt întârzierea și te ții de cuvânt.` : '') + ' Se leagă de discuția voastră; nu începe altă poveste.';
}
/* Ce facem cu o promisiune ajunsă la vreme: 'da' | 'amân' | 'gata' */
function vbLaVreme(c, x, ch){
  const e = x.vb && ch && (ch.vb || []).find(y => y.id === x.vb); if(x.vb && (!e || e.s)) return 'gata';
  const L = ch ? ch.msgs.filter(m => !m.err && !m.pending && (m.text || m.img)) : [], last = L[L.length - 1], now = Date.now();
  if(x.k === 'revin' && L.some(m => m.role === 'ai' && m.id !== (e && e.mid) && m.ts > (x.made || 0) + 2e4)){ if(e) vbClose(c, ch, e, 'ținut'); return 'gata'; }   // ați vorbit mai departe: s-a întors deja
  if(chat === ch && !$('#vChat').hidden && !document.hidden && last && now - last.ts < 75e3 && (x.amn || 0) < 4) return 'amân';   // tocmai vorbiți: nu te întrerupe; intră în răspunsul lui sau după
  return 'da';
}
const VB_IAR = [2, 8, 25, 60, 180, 360];   // minute până la altă încercare, când n-a mers (fără internet, fără credit)
async function vbTrimite(c, x, ch, run){   // promisiunea se șterge abia după ce mesajul chiar există
  x.try = (x.try || 0) + 1; const at0 = x.at0 = x.at0 || x.at; x.at = Date.now() + VB_IAR[Math.min(x.try - 1, VB_IAR.length - 1)] * 6e4; await saveChars(); const n0 = ch.msgs.length, e = (ch.vb || []).find(y => y.id === x.vb);
  if(e) e.now = 1; await run(at0); if(e) delete e.now; const m = ch.msgs[ch.msgs.length - 1], ok = ch.msgs.length > n0 && m && m.role === 'ai' && !m.err && !m.pending;
  const gone = () => { c.sched = (c.sched || []).filter(y => y.id !== x.id); };
  if(ok || (m && m.err === 'Oprit.') || x.try > VB_IAR.length){ gone(); if(e && ok) vbClose(c, ch, e, 'ținut'); else if(e) e.s = 'vechi'; }
  if(!ok && m && m.err && ch.msgs.length > n0){ ch.msgs.pop(); if(chat === ch) renderMsgs(); }   // fără bulă de eroare: se încearcă din nou singur
  await saveChat(c, ch); await saveChars(); return ok;
}
function vbLista(c, ch){   // în „⏰ Mesaje programate”
  const L = vbOpen(ch).filter(e => !e.sid || !(c.sched || []).some(x => x.id === e.sid)); if(!L.length) return ''; const u = S.userName.trim() || 'Tu';
  return `<label style="margin-top:14px">Spuse și încă deschise</label><ul class="facts">${L.slice(-8).map(e => `<li><span><b>${esc(e.w === 'noi' ? 'Amândoi' : e.w === 'ea' ? c.name.split(' ')[0] : u)}</b> · ${esc(e.t)}${e.at ? ' · ' + esc(whenText(e.at)) : ''}</span><button data-vx="${e.id}" aria-label="Scoate">✕</button></li>`).join('')}</ul>`;
}

/* ── în grup ──  gc.vb: cine a promis ce; gc.vbQ: cine are de revenit cu ceva */
function vbGrup(g, gc, ms){
  if(!gc || !gc.msgs) return; const now = Date.now(); gc.vb = (gc.vb || []).filter(e => gc.msgs.some(m => m.id === e.mid));
  for(const m of gc.msgs.slice(-16)){
    if(!m.ts || m.err || m.pending || !m.text || m.role !== 'ai' && m.role !== 'user' || now - m.ts > 36 * 36e5 || (gc.vbK || []).includes(m.id)) continue; gc.vbK = [...(gc.vbK || []), m.id].slice(-40);
    const c = m.role === 'ai' ? charById(m.cid) : null; if(m.role === 'ai' && !c) continue;
    for(const p of vbSpus(m.text, m.ts, c, {max:1})){ const who = c ? c.id : 'el', old = gc.vb.find(e => !e.s && e.who === who && e.k === p.k && (p.k === 'revin' || vbSame(e.t, p.t))); if(old) old.s = 'mutat'; if(c && gDmClaim(m.text)) continue;   // mesajul privat are coada lui
      gc.vb.push({id:uid(), who, k:p.k, t:p.t, at:p.at, made:m.ts, mid:m.id}); }
  }
  for(const e of gc.vb) if(!e.s && (now - Math.max(e.at || 0, e.made) > 36 * 36e5 || (e.n || 0) >= 5)) e.s = 'vechi';
  gc.vb = gc.vb.filter(e => !e.s || now - e.made < 864e5).slice(-VB_MAX);
}
function vbGrupNote(gc, skip){
  const now = Date.now(), near = new Set((gc.msgs || []).filter(m => m.role !== 'sys').slice(-4).map(m => m.id)), u = S.userName.trim() || 'utilizatorul';
  const L = (gc.vb || []).filter(e => !e.s && e.id !== skip && (!near.has(e.mid) || e.at && e.at <= now)).sort((a, b) => b.made - a.made).slice(0, 6); gc.vbNr = L.map(e => e.id); if(!L.length) return '';
  for(const e of L) if(e.at && e.at <= now) e.n = (e.n || 0) + 1;
  return `Vorba dată, încă deschisă: ${L.map((e, i) => { const st = vbStare(e, now); return `${i + 1}. ${e.who === 'el' ? u : (charById(e.who) || {name:'?'}).name}, ${vbAcum(now - e.made)}: „${e.t}”${st ? ' (' + st + ')' : ''}`; }).join(' ')} Toți au auzit. Cine a promis și i-a venit vremea face sau spune de ce n-a făcut; ce trebuia să se fi întâmplat are urmări. Ce e pentru mai târziu nu se întâmplă acum.`;
}
function vbGrupGata(gc, nr){ for(const n of [].concat(nr || [])){ const e = (gc.vb || []).find(x => x.id === (gc.vbNr || [])[n - 1]); if(e && !e.s) e.s = 'ținut'; } }
/* Cineva a zis în grup „revin”, „aflu și vă zic”: revine singur, cât ești în grup. */
let vbGT = 0;
async function vbGrupTick(){
  const g = grp, gc = gchat; if(!g || !gc || gbusy || gSpect || g.evId || !gViewing(g) || locked || call || !aiReady() || Date.now() - vbGT < 45e3) return;
  const now = Date.now(), last = [...gc.msgs].reverse().find(m => m.role !== 'sys'); if(!last || now - last.ts < 40e3) return;
  vbGrup(g, gc); const e = (gc.vb || []).find(e => !e.s && e.who !== 'el' && ['revin', 'afla', 'scrie', 'trimite'].includes(e.k) && e.at && e.at <= now && now - e.at < 12 * 36e5); if(!e) return;
  const c = charById(e.who); if(!c){ e.s = 'vechi'; return; }
  if(gc.msgs.some(m => m.cid === c.id && m.ts > e.made + 2e4 && m.id !== e.mid) && e.k === 'revin'){ e.s = 'ținut'; return; }
  const d = dayKey(now); if(gc.vbZi && gc.vbZi.d === d && gc.vbZi.n >= 10) return; gc.vbZi = {d, n:(gc.vbZi && gc.vbZi.d === d ? gc.vbZi.n : 0) + 1}; vbGT = now;
  if(!gMembers(g).includes(c)){ if(!g.communityRoster) { e.s = 'vechi'; return; } g.members = [c.id, ...g.members.slice(0, Math.max(1, g.members.length - 1))]; }
  const n0 = gc.msgs.length; await gRespond('', true, false, {vorba:{id:e.id, cid:c.id, k:e.k, t:e.t}}); if(gc.msgs.slice(n0).some(m => m.cid === c.id && !m.err)) e.s = 'ținut'; else e.n = (e.n || 0) + 1; await gSave(g, gc);
}
const vbGrupAsk = (v, u) => { const n = (charById(v.cid) || {name:''}).name; return `${n} a spus mai devreme în grup: „${v.t}”. Acum ${v.k === 'revin' ? 's-a întors' : v.k === 'trimite' ? 'trimite ce a promis (chiar conținutul, scris)' : 'a aflat'}. Primul mesaj e de la ${n}: ${v.k === 'revin' ? 'spune scurt ce a făcut și reia de unde rămăsese discuția' : 'spune concret ce a ieșit, cu un amănunt'}; apoi cel mult doi oameni reacționează la asta. Fără alt subiect și fără să-i cereți ceva lui ${u}.`; };
setInterval(() => vbGrupTick().catch(e => jErr(e, 'vbGrupTick')), 20e3);
