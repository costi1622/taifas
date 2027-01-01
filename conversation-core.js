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
    if(ctx && ctx.toGroup) w.micro *= .4;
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
    if(ctx && ctx.toGroup) lines.push(`- ${String(userName || '').trim() || 'Omul'} tocmai a scris în grup: răspunde-i LUI, la ce a spus. Dacă i-au răspuns deja altele și n-ai nimic nou de adăugat, scrie doar [tace].`);
    else if(!(ctx && ctx.addressed)) lines.push('- Nu ți s-a adresat direct: poți răspunde altcuiva din grup, poți continua ideea altei vecine, poți să nu fii de acord sau poți tăcea. Dacă n-ai nimic de spus, scrie doar [tace].');
    lines.push('- Întrebare la final doar dacă chiar vrei să afli ceva; de cele mai multe ori nu.');
    lines.push('- Activitatea ta de acum e doar fundal: o pomenești numai dacă e legată de subiect sau te întreabă cineva.');
    for(const x of g) lines.push('- ' + x);
    return {text:lines.join('\n'), length:L.k, guard:g};
  }

  /* 17.35: conversația privată. O singură notă pe mesaj: lungimea potrivită acum și cel mult două tipare de evitat,
     luate din ce a scris de fapt personajul. o.last = ultimul tău mesaj (null: fără indicație de lungime). */
  const LENS = ['câteva cuvinte', 'una sau două propoziții', 'trei-patru propoziții', 'mai pe larg, cât ai de povestit'];
  const bucket = n => n <= 45 ? 0 : n <= 170 ? 1 : n <= 420 ? 2 : 3;
  const COMMON = new Set('care este sunt pentru doar foarte cand unde mult mult mai bine avea face asta acum aici dupa inca toate ceva cineva poate trebuie vreau spus spui zici stiu crezi daca cred parca cumva chiar'.split(' '));
  function phrases(list){   // expresii de 3-4 cuvinte spuse în mai multe mesaje
    const seen = new Map();
    list.forEach((t, k) => { const w = norm(t.replace(/\*[^*]*\*/g, ' . ')).replace(/[^a-z0-9.,!?\s-]/g, ' ').split(/\s+/), raw = t.replace(/\*[^*]*\*/g, ' . ').split(/\s+/), here = new Set();
      for(const n of [4, 3]) for(let i = 0; i + n <= w.length; i++){ const g = w.slice(i, i + n), c = g.map(x => x.replace(/[^a-z0-9-]/g, '')); if(g.slice(0, -1).some(x => /[.,!?]$/.test(x)) || c.some(x => !x) || c.filter(x => x.length > 3 && !COMMON.has(x)).length < 2) continue;
        const key = c.join(' '); if(here.has(key)) continue; here.add(key); const e = seen.get(key) || {n:0, t:raw.slice(i, i + n).join(' ').replace(/[.,!?…]+$/, '')}; e.n++; seen.set(key, e); } });
    const out = []; for(const [k, e] of [...seen].filter(x => x[1].n >= 2).sort((a, b) => b[1].n - a[1].n || b[0].length - a[0].length)) if(!out.some(o => o.k.includes(k) || k.includes(o.k))) out.push({k, t:e.t});
    return out.slice(0, 2).map(x => x.t);
  }
  /* 17.69: un mesaj scurt nu e mereu un mesaj mic. „A murit bunica.”, „Mi-e frică.”, „Mi-a fost dor de tine.” primeau indicația
     „lungime: câteva cuvinte” (86–100% din cazuri), fiindcă se număra doar câte litere are. */
  const W_GREU = /\b(?:a murit|au murit|moart[ea]|inmormantare\w*|spital|urgenta|ambulanta|accident|cancer|tumoare|operat\w*|operatie|diagnostic\w*|infarct|mi-?e (?:foarte |tare )?(?:frica|rau|greu|teama)|imi e (?:foarte |tare )?(?:frica|rau|greu)|plang|ma simt (?:foarte |asa de |atat de )?(?:singur[a]?|ingrozitor|groaznic|rau|prost|pierdut[a]?)|(?:am avut )?o zi (?:foarte |tare |asa de |atat de )?(?:grea|groaznica|oribila|proasta|cumplita)|am gresit tot|am picat (?:examenul|bacul|interviul)|am pierdut (?:jobul|postul|slujba|serviciul)|m-?au concediat|nu ma simt bine|(?:sunt|sunt asa de|atat de|foarte|prea) singur[a]?(?! (?:acasa|la|in|cu|care|pe))|trist[a]?|tristete|deprimat[a]?|disperat[a]?|panica|anxietate|nu mai (?:pot|suport|rezist)|m-?au dat afara|concediat[a]?|ne-?am (?:certat|despartit)|m-?a parasit|divort\w*|m-?a inselat|m-?ai (?:suparat|ranit|dezamagit|mintit|jignit)|suparat[a]?|dezamagit[a]?|ranit[a]?|ma doare|iarta-?ma|am pierdut(?:-o| sarcina| copilul| totul| pe (?:mama|tata|cineva)))\b/;
  const W_DRAG = /\b(?:(?:mi-?e|mi-?a fost|imi e|mi-?era|ce) (?:\w+ )?dor|te (?:\w+ )?iubesc|te ador|tin (?:\w+ )?la tine|mi-?ai lipsit|imi lipsesti|ma gandesc (?:\w+ )?la tine|m-?am gandit (?:\w+ )?la tine|(?:esti|ramai|stai) (?:\w+ )?(?:langa|cu) mine|sunt fericit\w* cu tine|te vreau (?:langa|aproape|in viata)|ma indragostesc|m-?am indragostit|inseamna mult pentru mine|te strang in brate|ma simt bine cu tine|am nevoie de tine)\b/;
  const W_VESTE = /\b(?:am luat (?:examenul|permisul|bacul|licenta|postul|jobul|concursul|interviul|promovarea|premiul|marirea|o marire|nota 10)|(?:mi-?am luat|imi iau|ne-?am luat|ne luam|am cumparat|mi-?am cumparat) (?:casa|o casa|apartament\w*|un apartament|masina|o masina)|mi-?au (?:marit salariul|aprobat creditul|dat (?:jobul|postul|promovarea))|am (?:reusit|castigat|promovat|nascut)|m-?au angajat|am fost (?:angajat|promovat|admis)\w*|ma (?:insor|marit|mut)|e(?:sti|ste)? (?:gravida|insarcinata)|sunt (?:gravida|insarcinata)|o sa (?:fiu|am) (?:tata|mama|un copil)|am primit (?:jobul|postul|casa|creditul)|ghici ce)\b/;
  const weight = t => { const s = norm(t).replace(/\s+/g, ' ').replace(/\b(?:nu (?:mai )?(?:sunt|esti|e|este|mi-?e|fi|te|ma)|nu-s|nu-mi e|fara) (?:\w+ )?\w+/g, ' '); return !s || s.length > 1200 ? '' : W_GREU.test(s) ? 'greu' : W_DRAG.test(s) ? 'drag' : W_VESTE.test(s) ? 'veste' : ''; };
  const W_SAY = {greu:'mesajul lui e greu: stai la el, răspunzi la ce simte sau la ce s-a întâmplat, fără sfat grăbit, fără glumă și fără să aduci vorba de tine', drag:'e un mesaj din suflet: răspunzi la ce simte, din ce e între voi, nu în treacăt', veste:'e o veste mare pentru el: te oprești la ea și te bucuri sau întrebi în felul tău', ecou:'momentul greu de mai sus nu s-a terminat: rămâi aproape, nu schimba vorba'};
  /* Ce fel de moment e: după ultimul tău mesaj; un „da” după o veste grea ține tot de ea (ultimele 3 mesaje ale tale, cel mult 2 ore). */
  function moment(msgs, now){
    const us = (msgs || []).filter(m => m && m.role === 'user' && m.text && !m.err).slice(-4), last = us.pop(); if(!last) return '';
    const k = weight(last.text); if(k) return k; if(String(last.text).length > 60) return '';
    return us.some(m => weight(m.text) === 'greu' && (!m.ts || (now || Date.now()) - m.ts < 72e5)) ? 'ecou' : '';
  }
  function privateNote(c, msgs, o){
    o = o || {}; const st = style(c), r = typeof o.rnd === 'number' ? o.rnd : Math.random(), mine = (msgs || []).filter(m => m && m.role === 'ai' && m.text && !m.err).map(m => String(m.text)).slice(-10), last3 = mine.slice(-3), notes = [], W = o.last == null ? '' : moment((msgs || []).some(m => m && m.role === 'user') ? msgs : [{role:'user', text:o.last}], o.now);
    const bare = t => t.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(), add = t => notes.push(t);
    let L = null, same = false;
    if(o.last != null){
      const t = String(o.last).trim(), ask = /\?/.test(t), tell = /\b(povest\w*|explic\w*|spune mi|zi mi|cum a fost|ce s a intamplat)\b/.test(norm(t).replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' '));
      L = tell ? 2 : t.length <= 30 && !ask ? 0 : t.length <= 140 ? 1 : 2;
      L += (st.verbosity === 'short' ? -1 : st.verbosity === 'long' ? 1 : 0) + (o.len === 'scurt' ? -1 : o.len === 'lung' ? 1 : 0);
      if(r < .15) L--; else if(r > .85) L++;
      const n = last3.map(x => bare(x).length); if(n.length === 3){ const avg = (n[0] + n[1] + n[2]) / 3; same = avg > 45 && n.every(x => Math.abs(x - avg) <= avg * .25); if(same && bucket(avg) === Math.max(0, Math.min(3, L))) L += r < .6 ? -1 : 1; }
      L = Math.max(W === 'greu' && o.len !== 'scurt' && st.verbosity !== 'short' ? 2 : W ? 1 : 0, tell || (t.match(/\?/g) || []).length > 1 ? 1 : 0, Math.min(o.len === 'scurt' ? 1 : 3, L));
    }
    if(last3.filter(t => endsQ(bare(t))).length >= 2) add('ai tot încheiat cu întrebări; acum fără, dacă nu chiar ai nevoie să afli ceva');
    const ph = phrases(mine); if(ph.length) add(`te-ai repetat: ${ph.map(x => '„' + x + '”').join(', ')}; spune altfel`);
    const isms = o.isms ? [...new Set(mine.slice(-6).flatMap(t => o.isms(t)))].slice(0, 3) : []; if(isms.length) add(`sună a clișeu: ${isms.map(x => /^„/.test(x) ? x : '„' + x + '”').join(', ')}`);
    if(!o.chat && last3.length === 3 && last3.every(t => /^\s*\*/.test(t))) add('ai început de fiecare dată cu un gest; acum începe cu vorba');
    const g = new Map(); for(const t of mine.slice(-8)) for(const a of t.match(/\*[^*]+\*/g) || []){ const k = a.slice(1, -1).trim().toLowerCase().split(/[,.;!?]| și | iar | apoi | în timp ce /)[0].trim().split(/\s+/).slice(0, 4).join(' '); if(k.length > 3) g.set(k, (g.get(k) || 0) + 1); }
    const gs = [...g].filter(x => x[1] >= 2).slice(0, 3).map(x => '„' + x[0] + '”'); if(gs.length) add('gesturi deja folosite: ' + gs.join(', '));
    const first = new Map(); for(const t of mine.slice(-6)){ const w = norm(bare(t)).match(/[a-z']+/); if(w && w[0].length > 1) first.set(w[0], (first.get(w[0]) || 0) + 1); }
    const op = [...first].find(x => x[1] >= 3); if(op) add(`ai început des cu „${op[0]}”`);
    const nm = norm(String(o.user || '').trim().split(/\s+/)[0]); if(nm.length > 1 && last3.filter(t => new RegExp('(^|[^a-z])' + nm.replace(/[^a-z]/g, '') + '([^a-z]|$)').test(norm(t))).length >= 2) add('l-ai strigat pe nume de curând');
    if(st.emoji === 'none' && last3.some(hasEmoji)) add('tu nu folosești emoji');
    if(same) add('ultimele mesaje au fost toate cam la fel de lungi');
    const keep = notes.slice(0, W ? 1 : 2), out = [...(L != null ? ['lungime: ' + LENS[L] + (W ? ', cât cere momentul' : '')] : []), ...(W ? [W_SAY[W]] : []), ...keep];
    return {text:out.length ? `(Ritm: ${out.join('. ')}.)` : '', len:L, notes:keep, all:notes, moment:W};
  }

  const api = {weight, moment, privateNote, phrases, style, guard, length, relevance, pick, clean, calm, silent, post, turnBlock, endsQ, hasEmoji};
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaifasNatural = api;
})(typeof window !== 'undefined' ? window : globalThis);
