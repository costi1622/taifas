/* 17.22 — memoria care nu uită. Totul se calculează pe telefon: fără rețea, fără cost.
   - faptele nu se mai pierd după 40: cele fixate și cele recente stau în fișă, restul se caută când se potrivesc;
   - un fapt nou îl poate înlocui pe cel vechi (rămâne vizibil în profil, dar personajul nu-l mai folosește);
   - mesajele vechi, ieșite din fereastră, se caută după ce discutați acum. */
(function (root) {
  'use strict';
  const DAY = 864e5, MAX = 1000, IN_SHEET = 40;
  const plain = t => String(t || '').replace(/\[[^\]\n]{1,300}\]/g, ' ').replace(/[*_~`]/g, ' ');
  const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const STOP = new Set(('a ai al ale am ar are as asa asta aia asemenea atat atata atunci au avea avem aveti azi bine ca cam cand care cat cate catre ce cea cei cele cel ceva chiar cine cineva cu cum da daca dar de deci decat deja din dintre doar dupa e ea ei el ele era eram esti este eu face faci fac facut fi fie fiecare fiind foarte fost fara ii il imi in inca insa isi iti la le li lor lui ma mai mi mie mine mea mei meu mele multa mult multe multi ne nici nimic niste noi nostru nostri noua nu numai o oare ok ori orice pai pana parca pe pentru poate pot poti prea prin putin sa sai se si sunt suntem spre stiu stii sta stau tau ta tale tai te ti tie tine toata toate tot toti totusi trebuie tu un una unde unei unii unor unu unui unul va vad vai vor voi vreau vrei vrea vreo vrut zic zici zis spus spui spune spun merge merg mers hai hei buna salut ciao noapte dimineata seara ziua zi maine ieri acum aici acolo apoi atent bun buni frumos drag draga iubire haha hahaha mersi multumesc please ador iubesc gandesc crezi cred simt simti inteleg gata lucru lucruri om oameni data ani an ora ore minute saptamana luna fel parte loc iar asupra despre langa intre sub peste totdeauna mereu niciodata uneori deseori poftim serios sigur desigur poate probabil exact cumva undeva altfel altceva alt alta alti alte aceea acela acel acea acest aceasta acesta aceste acestea astea aceia aveam aveai avut fusese voiam voiai aminteste amintesti mai-tii stiai stii tii minte zisesem').split(/\s+/));
  // cuvinte diferite pentru același lucru (după ce li se taie terminația)
  const GROUPS = [['serviciu','job','munca','lucrez','lucreaza','birou','slujba','firma','angajat','angajare'], ['sef','sefa','manager','director'], ['masina','auto','automobil'], ['mama','mami','maica'], ['tata','tati','taica'], ['frate','fratele'], ['sora','surioara','surori'],
    ['caine','catel','cainele','catelus','catea'], ['pisica','motan','pisic','mata'], ['casa','apartament','locuinta','garsoniera'], ['vacanta','concediu'], ['doctor','medic','spital','clinica'], ['copil','copii','baiat','fiu','fetita','fiica'], ['prieten','amic','prietena'],
    ['nevasta','sotie','sotia'], ['sot','barbat'], ['mancare','mananc','pranz','cina'], ['film','seriale','serial'], ['carte','carti','citesc','roman'], ['muzica','melodie','cantec','piesa'], ['nascut','aniversare','nastere'], ['examen','test','sesiune'], ['interviu','angajare'], ['oras','localitate'], ['bani','salariu']];
  const SUF = ['ului','elor','ilor','iile','ului','eaza','easca','este','esc','ând','and','ile','ele','iei','ul','ii','ea','ia','ie','ei','le','lor','lui','uri','at','it','ut','a','e','i','u'];
  const stem = w => { if (/\d/.test(w) || w.length < 4) return w; for (const s of SUF) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length); return w; };
  const SYN = new Map(); GROUPS.forEach((g, i) => g.forEach(w => { if (!SYN.has(stem(w))) SYN.set(stem(w), '#' + i); }));
  const tokens = t => { const out = []; for (const w of fold(plain(t)).match(/[\p{L}\p{N}]+/gu) || []) { if (STOP.has(w) || (w.length < 3 && !/\d/.test(w))) continue; const s = stem(w); if (!STOP.has(s) || /\d/.test(s)) out.push(SYN.get(s) || s); } return out; };
  const key = t => fold(plain(t)).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const neg = t => /\b(?:nu|n|fara|niciodata|nici)\b/.test(key(t));
  const same = (a, b) => { if (key(a) === key(b)) return true; if (neg(a) !== neg(b)) return false; const x = new Set(tokens(a)), y = new Set(tokens(b)); if (x.size < 3 || y.size < 3) return false;
    // cifrele diferite înseamnă fapte diferite (ora 8 / ora 9)
    const num = s => [...s].filter(w => /^\d/.test(w)).sort().join(); if (num(x) !== num(y)) return false; let n = 0; for (const w of x) if (y.has(w)) n++; return n / (x.size + y.size - n) >= .85; };
  const live = f => !!f && !!f.t && !f.off;
  const upcomingOld = (f, now) => f.k === 'urm' && now - (f.ts || 0) > 21 * DAY;   // „urma să i se întâmple”, dar a trecut demult

  /* adaugă fapte: fără dubluri, fără pierderi. it.old = textul faptului pe care îl înlocuiește. Întoarce câte au intrat. */
  function add(c, items, now = Date.now()) {
    const list = c.facts = Array.isArray(c.facts) ? c.facts : []; let n = 0;
    for (const it of items) {
      const t = String(it && it.t || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!t) continue;
      const w = it.w != null ? it.w : null, twin = list.find(f => live(f) && (f.w != null ? f.w : null) === w && same(f.t, t));
      if (twin) { if (it.pin) twin.pin = true; continue; }
      const f = {t, ts: now, ...(it.k ? {k: it.k} : {}), ...(w != null ? {w} : {}), ...(it.src ? {src: it.src} : {}), ...(it.g ? {g: String(it.g).replace(/\s+/g, ' ').trim().slice(0, 160)} : {}), ...(it.pin ? {pin: true} : {})};
      if (it.old && !it.k) {
        const o = list.find(x => live(x) && !x.pin && !x.k && (x.w != null ? x.w : null) === w && same(x.t, it.old));   // ce ai fixat tu nu se înlocuiește singur
        if (o) { o.off = now; o.by = t; f.rep = o.t; }
      }
      list.push(f); n++;
    }
    if (list.length > MAX) {   // plasă de siguranță: pleacă întâi înlocuitele, apoi planurile trecute; ce ai fixat, niciodată
      const rank = f => f.pin ? 9 : f.off ? 0 : upcomingOld(f, now) ? 1 : 2;
      const drop = new Set(list.map((f, i) => ({f, i})).sort((a, b) => rank(a.f) - rank(b.f) || (a.f.ts || 0) - (b.f.ts || 0)).slice(0, list.length - MAX).filter(x => !x.f.pin).map(x => x.f));
      c.facts = list.filter(f => !drop.has(f));
    }
    return n;
  }

  /* ce stă mereu în fișă: ce ai fixat, apoi cele mai recente, până la 40 (ordinea din listă, ca textul să fie stabil) */
  function sheet(c, now = Date.now(), max = IN_SHEET) {
    const all = (c.facts || []).filter(f => live(f) && f.k !== 'lex' && (f.pin || !upcomingOld(f, now))), pins = all.filter(f => f.pin).slice(-max * 2);
    const rest = all.filter(f => !f.pin).slice(-Math.max(0, max - pins.length) || all.length), pick = new Set([...pins, ...(pins.length >= max ? [] : rest)]);
    return all.filter(f => pick.has(f));
  }
  const top = (c, n) => { const a = (c.facts || []).filter(live), p = a.filter(f => f.pin).slice(-Math.ceil(n / 2)); return [...p, ...a.filter(f => !f.pin).slice(-(n - p.length))]; };

  function idf(docs) { const df = new Map(); for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) || 0) + 1); return w => Math.log(1 + (docs.length + .5) / ((df.get(w) || 0) + .5)); }
  /* cele mai potrivite documente pentru întrebare; q = Map(cuvânt → greutate) */
  function rank(docs, q, opt = {}) {
    if (!docs.length || !q.size) return [];
    const f = idf(docs), avg = docs.reduce((s, d) => s + d.length, 0) / docs.length || 1, out = [];
    docs.forEach((d, i) => { if (!d.length) return; let s = 0, hit = 0; const tf = new Map(); for (const w of d) if (q.has(w)) tf.set(w, (tf.get(w) || 0) + 1);
      for (const [w, n] of tf) { s += f(w) * q.get(w) * (n * 2.2) / (n + 1.2 * (.4 + .6 * d.length / avg)); if (q.get(w) >= 1) hit++; }
      if (s > 0 && hit) out.push({i, s, hit}); });
    return out.sort((a, b) => b.s - a.s || b.i - a.i).slice(0, opt.max || 5);
  }
  function query(now, before = []) { const q = new Map(); for (const t of before) for (const w of tokens(t)) q.set(w, Math.max(q.get(w) || 0, .35)); for (const w of tokens(now)) q.set(w, 1); return q; }
  const ASKS = /\b(?:mai (?:stii|tii|tineti) minte|(?:iti|ti) (?:mai )?(?:amintesti|aduci aminte)|ti-?am (?:mai )?(?:zis|spus|povestit|scris)|mi-?ai (?:mai )?(?:zis|spus|povestit|promis|scris)|(?:cand|unde|ce|cum|cine) (?:ti-?am|mi-?ai|am (?:zis|vorbit|fost)|ziceam|spuneam|se numea|o chema|il chema)|cum (?:se numeste|o cheama|il cheama|ma cheama)|ultima oara|data trecuta|mai stii|ai uitat|cum se numea)\b/;
  const asks = t => ASKS.test(fold(t).replace(/[„”"!?.,]/g, ' ').replace(/\s+/g, ' '));

  /* faptele care nu sunt în fișă, dar se leagă de ce discutați */
  function facts(c, now, before, inPrompt, max = 4) {
    const all = (c.facts || []).filter(f => live(f) && f.k !== 'lex' && !inPrompt(f.t)); if (!all.length) return [];
    const docs = all.map(f => f.g ? [...tokens(f.t), ...tokens(f.g)] : tokens(f.t)), hits = rank(docs, query(now, before), {max});
    return hits.map(h => all[h.i]);
  }

  const seen = new WeakMap();
  /* 17.36: amintirile scurte {t, g}: se caută și după cuvintele de legătură (g). Fără întrebare despre trecut, doar la o potrivire clară. */
  function cards(list, now, before, opt = {}) {
    const asked = asks(now), q = query(now, before), strong = new Set([...q].filter(x => x[1] >= 1).map(x => x[0])); if (!list.length || !strong.size) return [];
    const docs = list.map(x => { let t = seen.get(x); if (!t || t.x !== x.t + x.g) { t = {x: x.t + x.g, w: [...tokens(x.t), ...tokens(x.g || '')]}; seen.set(x, t); } return t.w; });
    const df = new Map(); for (const d of docs) for (const w of new Set(d)) if (strong.has(w)) df.set(w, (df.get(w) || 0) + 1);
    const rare = w => df.get(w) <= Math.max(2, docs.length * .04);
    const hits = rank(docs, q, {max: 12}).filter(h => { const u = new Set(docs[h.i]), m = [...strong].filter(w => u.has(w)); return asked ? m.some(rare) || m.length >= 2 : (m.length >= 2 && m.some(rare)) || (strong.size <= 3 && m.some(rare)); });
    return hits.slice(0, opt.max || (asked ? 3 : 1)).filter(h => h.s >= hits[0].s * .5).map(h => list[h.i]);
  }

  /* mesajele vechi (cele care nu mai sunt în conversația trimisă). Cuvintele fiecărui mesaj se calculează o singură dată. */
  function episodes(msgs, upTo, now, before, opt = {}) {
    if (upTo < 1) return [];
    const asked = asks(now), q = query(now, before), strong = [...q].filter(x => x[1] >= 1); if (!strong.length) return [];
    const rows = [], docs = [];
    for (let i = 0; i < Math.min(upTo, msgs.length); i++) { const m = msgs[i]; if (!m || !m.text || m.err || m.pending || (m.role !== 'user' && m.role !== 'ai') || m.guest) continue;
      let t = seen.get(m); if (!t || t.x !== m.text) { t = {x: m.text, w: tokens(m.text)}; seen.set(m, t); } if (t.w.length) { rows.push(i); docs.push(t.w); } }
    if (docs.length < 4) return asked ? rank(docs, q, {max: 1}).map(h => ({at: rows[h.i], s: h.s})) : [];
    const df = new Map(); for (const d of docs) for (const w of new Set(d)) if (q.has(w)) df.set(w, (df.get(w) || 0) + 1);
    // un cuvânt „rar” spune despre ce e vorba; unul pe care îl folosiți mereu, nu
    const rare = new Set(strong.map(x => x[0]).filter(w => df.get(w) && df.get(w) <= Math.max(3, docs.length * .03)));
    if (!rare.size) return [];
    const hits = rank(docs, q, {max: 24}).filter(h => { const u = new Set(docs[h.i]); let r = 0; for (const w of rare) if (u.has(w)) r++; return r >= 1 && (asked || r >= 2 || h.hit >= 2 || (rare.size <= 2 && strong.length <= 5)); });
    const out = []; for (const h of hits) { const at = rows[h.i]; if (out.some(o => Math.abs(o.at - at) < 5)) continue; out.push({at, s: h.s}); if (out.length >= (opt.max || (asked ? 3 : 2))) break; }
    return out.filter(o => o.s >= out[0].s * .45).sort((a, b) => a.at - b.at);
  }

  const api = {MAX, IN_SHEET, tokens, stem, same, live, add, sheet, top, rank, query, asks, facts, cards, episodes, plain};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasMemory = api;
})(typeof window !== 'undefined' ? window : globalThis);
