/* Taifas — Natural Conversation Engine (17.5)
   Funcții pure, fără rețea: profilul de stil al unui personaj, ghidajul anti-repetiție calculat din replicile lui reale,
   lungimea țintă a replicii, relevanța fiecărui personaj pentru momentul curent, curățarea contextului de câmpuri goale
   și post-procesarea minimă (emoji interzise de profil, tăcerea voită).
   Se folosește în grupurile Viața la Bloc (app.js: gTurn, gSharedSys, gDirector, gRespond). Testabil în Node (tests/natural.test.mjs). */
(function(root){
  'use strict';
  const EMOJI = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍(?:\p{Extended_Pictographic}))*/gu;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const words = s => norm(s).replace(/[^a-z0-9ăâîșț\s]/g, ' ').split(/\s+/).filter(w => w.length > 3);
  const STOP = new Set('acum asta este sunt care pentru doar foarte cand unde mult mai bine fost avea face facut acolo aici dupa inca toate toti tuturor nimic ceva cineva voastra noastra eram esti suntem vreau poate trebuie ziua seara buna'.split(' '));

  /* Profilul de stil, citit din „Cum vorbește” (speech) și fișă. Nu inventează nimic: unde fișa tace, rămâne null. */
  function style(c){
    const sp = norm([c && c.speech, c && c.speechStyle].filter(Boolean).join(' ')), all = norm([c && c.speech, c && c.persona, c && c.tag].filter(Boolean).join(' '));
    const own = String((c && c.speech) || '').match(EMOJI) || [];
    let emoji = null;
    if(/(fara|nu foloseste|nu pune|niciodata|zero)\s+(nici un |niciun |un )?emoji/.test(sp)) emoji = 'none';
    else if(/emoji\s+(des|mult|des\b)|multe emoji|plin de emoji/.test(sp)) emoji = 'often';
    else if(/(rar|uneori|ocazional)\s+(un\s+)?emoji|emoji\s+(rar|uneori)/.test(sp)) emoji = 'rare';
    else if(own.length) emoji = 'often';
    let verbosity = 'medium';
    if(/(scurt|sec\b|lapidar|concis|putine cuvinte|monosilab|repezit)/.test(sp)) verbosity = 'short';
    if(/(vorbeste mult|frazele lungi|fraze lungi|povesteste|guraliv|vorbaret|detaliat|pe larg)/.test(sp)) verbosity = 'long';
    const ageN = Number(c && c.age) || 0;
    return {emoji, emojiSet:[...new Set(own)].slice(0, 4), verbosity, age:ageN, formal:/(formal|politicos|dumneavoastra|conform|oficial)/.test(all)};
  }

  const endsQ = t => /\?\s*(\p{Extended_Pictographic}️?\s*)*$/u.test(String(t || '').trim());
  const hasEmoji = t => (String(t || '').match(EMOJI) || []).length > 0;

  /* Ghidaj calculat din ce a scris efectiv personajul (nu o instrucțiune generică „vorbește natural”). */
  function guard(c, msgs, userName){
    const u = String(userName || '').trim(), first = u.split(/\s+/)[0];
    const st = style(c), list = (msgs || []).filter(m => m && !m.err && m.role !== 'sys');
    const mine = list.filter(m => m.role === 'ai' && m.cid === c.id && m.text).slice(-6);
    const lastAi = list.filter(m => m.role === 'ai' && m.text).slice(-5);
    const out = [];
    const myQ = mine.slice(-3).filter(m => endsQ(m.text)).length;
    if(myQ >= 2) out.push(`Ultimele tale replici s-au terminat cu întrebare (${myQ} din ${Math.min(3, mine.length)}). Acum nu încheia cu întrebare.`);
    else if(lastAi.filter(m => endsQ(m.text)).length >= 3) out.push('Grupul a pus multe întrebări la rând. Tu poți doar să spui ce crezi, fără întrebare la final.');
    if(st.emoji === 'none') out.push('Profilul tău: fără emoji.');
    else if(st.emoji === 'rare' && mine.slice(-3).some(m => hasEmoji(m.text))) out.push('Ai folosit emoji de curând; profilul tău le folosește rar, deci acum fără.');
    else if(st.emoji === 'often' && st.emojiSet.length) out.push(`Dacă pui emoji, sunt ale tale: ${st.emojiSet.join(' ')}. Nu la fiecare replică.`);
    if(first && first.length > 1 && mine.slice(-3).filter(m => norm(m.text).includes(norm(first))).length >= 1) out.push(`L-ai strigat pe ${first} pe nume de curând; nu-l repeta acum.`);
    const greet = /^(buna|salut|seara buna|buna seara|neata|hello|hei)\b/;
    if(list.slice(-6).filter(m => m.role === 'ai' && greet.test(norm(m.text))).length) out.push('S-a salutat deja; nu mai saluta.');
    const starts = mine.slice(-3).map(m => norm(m.text).split(/\s+/).slice(0, 2).join(' ')).filter(Boolean);
    if(starts.length >= 2 && new Set(starts).size < starts.length) out.push(`Ai început la fel de mai multe ori („${starts[0]}…”); începe altfel.`);
    return out;
  }

  /* Lungimea țintă: depinde de felul de a vorbi al personajului, de cât de direct i s-a adresat și de puțin hazard.
     rnd ∈ [0,1) e injectat (teste deterministe). */
  function length(c, ctx, rnd){
    const st = style(c), r = typeof rnd === 'number' ? rnd : Math.random();
    let w = {micro:.18, short:.42, medium:.30, long:.10};
    if(st.verbosity === 'short') w = {micro:.32, short:.48, medium:.17, long:.03};
    if(st.verbosity === 'long') w = {micro:.06, short:.22, medium:.42, long:.30};
    if(ctx && ctx.addressed){ w.micro *= .4; w.medium *= 1.3; w.long *= 1.4; }
    if(ctx && ctx.question){ w.micro *= .5; }
    if(ctx && ctx.followup){ w.long *= .5; w.micro *= 1.4; }
    const sum = Object.values(w).reduce((a, b) => a + b, 0); let acc = 0, pick = 'short';
    for(const [k, v] of Object.entries(w)){ acc += v / sum; if(r < acc){ pick = k; break; } }
    const TXT = {micro:'foarte scurt: o reacție de 1-6 cuvinte', short:'scurt: o propoziție', medium:'2-3 propoziții', long:'mai pe larg: 3-5 propoziții, dacă ai ce spune'};
    return {k:pick, text:TXT[pick]};
  }

  /* Relevanța fiecărui personaj acum (pentru regizor și pentru fallback-ul local). Scoruri interne, cu motive. */
  function relevance(ms, msgs, text, opt){
    opt = opt || {};
    const list = (msgs || []).filter(m => m && !m.err && m.role !== 'sys'), last = list.slice(-12), t = norm(text);
    const tw = new Set(words(text).filter(w => !STOP.has(w)));
    const lastMsg = list[list.length - 1], lastSpeaker = lastMsg && lastMsg.role === 'ai' ? lastMsg.cid : null;
    const rows = (ms || []).map(c => {
      let s = 0; const why = [];
      const fn = norm(String(c.name || '').split(' ')[0]);
      if(fn && new RegExp('(^|[^a-z])' + fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(t)){ s += 60; why.push('i s-a adresat'); }
      const prof = new Set(words([c.tag, c.persona, c.speech].filter(Boolean).join(' ')).filter(w => !STOP.has(w)));
      const stem = w => w.replace(/[aeiouăâîy]+$/, ''), pst = new Set([...prof].map(stem).filter(x => x.length >= 3));
      const hit = [...tw].filter(w => prof.has(w) || pst.has(stem(w)) || [...prof].some(p => p.length > 5 && w.length > 5 && (p.startsWith(w.slice(0, 5)) || w.startsWith(p.slice(0, 5)))));
      if(hit.length){ s += Math.min(24, 9 * hit.length); why.push('subiect apropiat: ' + hit.slice(0, 2).join(', ')); }
      const spoke = last.filter(m => m.cid === c.id).length;
      if(spoke >= 3){ s -= 14; why.push('a vorbit mult'); } else if(!spoke){ s += 6; why.push('n-a mai vorbit'); }
      if(lastSpeaker === c.id){ s -= 18; why.push('tocmai a vorbit'); }
      const p = opt.presence && opt.presence[c.id];
      if(p && p.home === false){ s -= 8; why.push('plecat'); }
      if(opt.closeTo && lastSpeaker && opt.closeTo(c.id, lastSpeaker) > 0){ s += 6; why.push('apropiat de ultimul vorbitor'); }
      if(opt.care && Number.isFinite(opt.care[c.id])) s += (opt.care[c.id] - 50) / 10;
      return {c, score:Math.round(s), why};
    });
    return rows.sort((a, b) => b.score - a.score);
  }

  /* Fallback local (fără apel AI): cei adresați; altfel 1-2 cei mai relevanți, uneori niciunul în plus. */
  function pick(rows, rnd){
    const r = typeof rnd === 'number' ? rnd : Math.random();
    const addressed = rows.filter(x => x.why.includes('i s-a adresat'));
    if(addressed.length) return addressed.map(x => x.c);
    const top = rows.filter(x => x.score > -10);
    if(!top.length) return rows.slice(0, 1).map(x => x.c);
    return top.slice(0, r < .55 ? 1 : 2).map(x => x.c);
  }

  /* Curăță contextul de fragmente goale („Plans: [].”, „…: .”) care încarcă promptul fără informație. */
  function clean(text){
    if(!text) return text;
    let s = String(text);
    s = s.replace(/[^.!?\n]*:\s*\{\s*"events"\s*:\s*\[\s*\]\s*,\s*"locations"\s*:\s*\{\s*\}\s*\}\s*\.?\s*/g, '');   // tot obiectul gol, nu doar o parte
    s = s.replace(/[^.!?\n{}"]*:\s*(\[\s*\]|\{\s*\})\s*\.?\s*/g, '');
    s = s.replace(/[^.!?\n]*:\s*(none|niciuna|nimic)\.\s*/gi, '');
    s = s.replace(/[^.!?\n]*:\s*\.(?=\s|$)\s*/g, '');
    s = s.replace(/[^.!?\n]*:\s*,?\s*(?=\.\s|$)\.?\s*/g, '');
    return s.replace(/[ \t]{2,}/g, ' ').replace(/\s+\./g, '.').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* Indicațiile care împing personajele spre același tipar (invitații, activitate curentă, schimbare de subiect forțată)
     se scot din contextul grupurilor Viața la Bloc; restul contextului rămâne. */
  const PUSHY = [
    /Social initiative: when natural, offer a visit or shared task based on public memory and current availability\.\s*/g,
    /Check your own current activity and existing plans before offering or accepting; if busy, suggest another time\.\s*/g,
    /If a topic is exhausted, introduce a relevant different everyday topic\.\s*/g,
    /If a topic is exhausted, consider memories, news from the village, personal hopes or leisure, without inventing confirmed events\.\s*/g,
    /If appropriate, follow up on a relevant unresolved public plan; do not assume completion\.\s*/g,
    /Inițiază conversații firești despre viața la bloc, fără a presupune acordul altora\.\s*/g
  ];
  function calm(text){ let s = String(text || ''); for(const re of PUSHY) s = s.replace(re, ''); return clean(s); }

  /* Tăcere voită: personajul poate alege să nu scrie nimic. */
  const SILENT = /^\s*[\[(]?\s*(tace|tac|pas|nimic|silence|\.\.\.|…)\s*[\])]?\s*\.?\s*$/i;
  const silent = out => SILENT.test(String(out == null ? '' : out)) || !String(out == null ? '' : out).trim();

  /* Post-procesare minimă: doar ce contrazice explicit profilul (emoji la un personaj „fără emoji”). */
  function post(parts, c){
    const st = style(c);
    if(st.emoji !== 'none') return parts;
    return parts.map(p => String(p).replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim()).filter(Boolean);
  }

  /* Blocul care intră în rândul personajului (gTurn), în română, scurt. */
  function turnBlock(c, msgs, userName, ctx, rnd){
    const L = length(c, ctx, rnd), g = guard(c, msgs, userName);
    const lines = [`## Cum scrii acum`, `- Lungime: ${L.text}.`];
    if(!(ctx && ctx.addressed)) lines.push('- Nu ți s-a adresat direct: poți răspunde altcuiva din grup, poți continua ideea altei vecine, poți să nu fii de acord sau poți tăcea. Dacă n-ai nimic de spus, scrie doar [tace].');
    lines.push('- Întrebare la final doar dacă chiar vrei să afli ceva; de cele mai multe ori nu.');
    lines.push('- Activitatea ta de acum e doar fundal: o pomenești numai dacă e legată de subiect sau te întreabă cineva.');
    for(const x of g) lines.push('- ' + x);
    return {text:lines.join('\n'), length:L.k, guard:g};
  }

  const api = {style, guard, length, relevance, pick, clean, calm, silent, post, turnBlock, endsQ, hasEmoji};
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaifasNatural = api;
})(typeof window !== 'undefined' ? window : globalThis);
