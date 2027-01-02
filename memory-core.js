/* 17.22 — memoria care nu uită. Totul se calculează pe telefon: fără rețea, fără cost.
   - faptele nu se mai pierd după 40: cele fixate și cele recente stau în fișă, restul se caută când se potrivesc;
   - un fapt nou îl poate înlocui pe cel vechi (rămâne vizibil în profil, dar personajul nu-l mai folosește);
   - mesajele vechi, ieșite din fereastră, se caută după ce discutați acum. */
(function (root) {
  'use strict';
  const DAY = 864e5, MAX = 1000, IN_SHEET = 80;   // 17.78: 80 (era 40): ce e în fișă înțelege modelul singur, oricum ai spune-o; căutarea de pe telefon rămâne pentru rest
  const plain = t => String(t || '').replace(/\[[^\]\n]{1,300}\]/g, ' ').replace(/[*_~`]/g, ' ');
  const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const STOP = new Set(('a ai al ale am ar are as asa asta aia asemenea atat atata atunci au avea avem aveti azi bine ca cam cand care cat cate catre ce cea cei cele cel ceva chiar cine cineva cu cum da daca dar de deci decat deja din dintre doar dupa e ea ei el ele era eram esti este eu face faci fac facut fi fie fiecare fiind foarte fost fara ii il imi in inca insa isi iti la le li lor lui ma mai mi mie mine mea mei meu mele multa mult multe multi ne nici nimic niste noi nostru nostri noua nu numai o oare ok ori orice pai pana parca pe pentru poate pot poti prea prin putin sa sai se si sunt suntem spre stiu stii sta stau tau ta tale tai te ti tie tine toata toate tot toti totusi trebuie tu un una unde unei unii unor unu unui unul va vad vai vor voi vreau vrei vrea vreo vrut zic zici zis spus spui spune spun merge merg mers hai hei buna salut ciao noapte dimineata seara ziua zi maine ieri acum aici acolo apoi atent bun buni frumos drag draga iubire haha hahaha mersi multumesc please ador iubesc gandesc crezi cred simt simti inteleg gata lucru lucruri om oameni data ani an ora ore minute saptamana luna fel parte loc iar asupra despre langa intre sub peste totdeauna mereu niciodata uneori deseori poftim serios sigur desigur poate probabil exact cumva undeva altfel altceva alt alta alti alte aceea acela acel acea acest aceasta acesta aceste acestea astea aceia aveam aveai avut fusese voiam voiai aminteste amintesti mai-tii stiai stii tii minte zisesem plac place placea placut placuta prefer vorbesti vorbesc vorbim vorbeste vazut vede tare super misto haha ok').split(/\s+/));
  // cuvinte diferite pentru același lucru (după ce li se taie terminația)
  const GROUPS = [['serviciu','job','munca','lucrez','lucreaza','birou','slujba','firma','angajat','angajare'], ['sef','sefa','manager','director'], ['masina','auto','automobil'], ['mama','mami','maica','mamei','maicai'], ['tata','tati','taica','tatal','tatalui','tatei','taicu'], ['frate','fratele','fratelui','frati','fratii','fratior'], ['sora','surioara','surori','sorei','surorii','surorile','sor','sormea','soramea'],
    ['caine','catel','cainele','catelus','catea'], ['pisica','motan','pisic','mata'], ['casa','apartament','locuinta','garsoniera'], ['vacanta','concediu'], ['doctor','medic','spital','clinica'], ['copil','copii','copilul','baiat','baiatul','baiatului','baietel','fiu','fiul','fiului','fetita','fiica','fiicei'], ['prieten','amic','prietena'],
    ['nevasta','sotie','sotia'], ['sot','barbat'], ['mancare','mananc','pranz','cina'], ['film','seriale','serial'], ['carte','carti','citesc','roman'], ['muzica','melodie','cantec','piesa'], ['nascut','aniversare','nastere'], ['examen','test','sesiune'], ['interviu','angajare'], ['oras','localitate'], ['bani','salariu']];
  const SUF = ['iasca','ului','elor','ilor','iile','ului','iesc','eaza','easca','este','esc','ând','and','ile','ele','iei','ul','ii','ea','ia','ie','ei','le','lor','lui','uri','at','it','ut','a','e','i','u'];
  const stem = w => { if (/\d/.test(w) || w.length < 4) return w; for (const s of SUF) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length); return w; };
  const SYN = new Map(), SYNW = new Map(); GROUPS.forEach((g, i) => g.forEach(w => { if (!SYNW.has(w)) SYNW.set(w, '#' + i); if (!SYN.has(stem(w))) SYN.set(stem(w), '#' + i); }));
  // 17.78: „băiatul” → „băiat” → același grup cu „băiat” (înainte, tăiat o dată, „băiatul” și „băiat” dădeau rădăcini diferite)
  const canon = w => { if (SYNW.has(w)) return SYNW.get(w); const s = stem(w); return SYNW.get(s) || SYN.get(s) || s; };
  const tokens = t => { const out = []; for (const w of fold(plain(t)).match(/[\p{L}\p{N}]+/gu) || []) { if (STOP.has(w) || (w.length < 3 && !/\d/.test(w))) continue; const s = stem(w); if (!STOP.has(s) || /\d/.test(s)) out.push(canon(w)); } return out; };
  /* 17.78: același lucru spus cu alte vorbe („n-am dormit” – „insomnii”). Ajută doar la căutare, cu greutate mai mică decât cuvântul însuși. */
  const FIELD = [['muzica', /^(?:muzic|jazz|rock|cant(?:a|e|ec)|pian|chitar|orga$|vioar|concert|melodi|acordeon|exersez)/], ['somn', /^(?:dorm(?!itor)|insomni|somn|adorm|treaz|trezesc|trezeste|trezit)/], ['porc', /^(?:porc|sunc|bacon|slanin|carnat|jambon|ceafa|sorici)/], ['nuci', /^(?:nuc[ai]|nucilor|alune|alunel|arahid|migdal|fistic|caju)/], ['alergie', /^(?:alergi[ceai]|umflat|mancarim|urticari|antihistamin)/],
    ['inaltime', /^(?:inaltim|inalt$|inalta$|turn|acoperis|schela|telecabin|telescaun|prapasti|parasut)/], ['picior', /^(?:picior|genunch|glezn|schiop|menisc|scari(?:le)?$)/], ['fumat', /^(?:tigar|tigari|fumat|fumez|fumeaza|fumator|nicotin)/], ['furtuna', /^(?:tuna$|tunet|fulger|furtun|vijeli|traznet)/], ['pescuit', /^(?:pescui|undit|crap$|somn?ul$|pescar)/],
    ['masina', /^(?:masin|trafic|sofez|sofer|conduc$|conduce$|volan|parcar|benzin|motorin|dacia|duster|logan)/], ['fosta', /^(?:divort|fosta|fostul|despartit|nevast|sotie|sotia|casatori)/], ['locuinta', /^(?:locui|apartament|garsonier|adresa|cartier|chirie|mutat$|mutam$|etaj)/], ['ochi', /^(?:ochelar|miop|lentil|oftalmolog|dioptri)/], ['bautura', /^(?:cafea|cafele|ceai|cafein|espresso)/], ['dulce', /^(?:prajitur|dulciuri|ciocolat|inghetat|tort)/],
    ['alcool', /^(?:bere|berea|vinul$|palinc|tuic|whisk|alcool|beat$|mahmur)/], ['boala', /^(?:diabet|tensiune|boal|bolnav|medicament|pastil|tratament|racit|gripa|febra|operat|operati)/], ['sport', /^(?:fotbal|meci|antrenament|tenis|inot|sala$|alerg$|alergat|maraton|biciclet)/], ['mare', /^(?:marea$|plaj|litoral|vama$|mangalia|constanta$)/], ['munte', /^(?:munt|cabana|drumeti|schi$|partie|brasov|sinaia)/],
    ['bani', /^(?:bani|salari|datori|imprumut|credit|rata$|rate$|economis|facturi)/], ['carte', /^(?:cart[ei]$|cartea|cartile|citesc|citit$|citeste|roman(?:e|ul)?$|libr[ae]r)/], ['film', /^(?:film|serial|cinema)/], ['gradina', /^(?:gradin|rosii|flori|trandafir|plantez|rasad)/], ['examen', /^(?:examen|sesiune|bacul|licenta|nota$|restant)/], ['moarte', /^(?:murit|moart|decedat|inmormant|cimitir|parastas|vaduv)/], ['copii', /^(?:copi[li]|bebe|gradinit|scoala$|scolar)/]];
  const fields = t => { const out = new Set(); for (const w of fold(plain(t)).match(/[a-z]+/g) || []) if (w.length > 3) for (const [k, re] of FIELD) if (re.test(w)) out.add('~' + k); return [...out]; };
  const key = t => fold(plain(t)).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const neg = t => /\b(?:nu|n|fara|niciodata|nici)\b/.test(key(t));
  const same = (a, b) => { if (key(a) === key(b)) return true; if (neg(a) !== neg(b)) return false; const x = new Set(tokens(a)), y = new Set(tokens(b)); if (x.size < 3 || y.size < 3) return false;
    // cifrele diferite înseamnă fapte diferite (ora 8 / ora 9)
    const num = s => [...s].filter(w => /^\d/.test(w)).sort().join(); if (num(x) !== num(y)) return false; let n = 0; for (const w of x) if (y.has(w)) n++; return n / (x.size + y.size - n) >= .85; };
  const live = f => !!f && !!f.t && !f.off;
  /* 17.78: timpul faptelor. f.at = ziua în care urmează (sau până când ține starea), la prânz. Fără f.at: un plan ține 21 de zile, o stare 10.
     Înainte, un plan pentru peste două luni se pierdea după 21 de zile, iar „e răcit” rămânea adevărat pentru totdeauna. */
  const upcomingOld = (f, now) => f.k === 'urm' ? (f.at ? now - f.at > 14 * DAY : now - (f.ts || 0) > 21 * DAY) : f.k === 'acum' ? (f.at ? now - f.at > DAY : now - (f.ts || 0) > 10 * DAY) : false;
  const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'], ZILE = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
  const day = (ts, now, wd) => { const d = new Date(ts); return (wd ? ZILE[d.getDay()] + ', ' : '') + d.getDate() + ' ' + LUNI[d.getMonth()] + (d.getFullYear() !== new Date(now).getFullYear() ? ' ' + d.getFullYear() : ''); };
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const REL = /\b(?:azi|astazi|maine|poimaine|ieri|alaltaieri|diseara|aseara|deseara|acum|momentan|recent|curand|(?:saptamana|luna|vara|iarna|toamna|primavara) (?:viitoare|asta|trecuta|aceasta)|anul (?:viitor|asta|trecut)|weekendul? (?:asta|viitor|trecut)|(?:peste|in) (?:o |un |\w+ )(?:zile?|saptaman[ai]|luni|luna|ora|ore))\b/, WDAY = /\b(?:luni|marti|miercuri|joi|vineri|sambata|duminica)\b/;
  const STATE = /\b(?:este|e|s-?a simtit|se simte) (?:\w+ )?(?:racit|raceala|bolnav|obosit|epuizat|suparat|trist|stresat|nervos|ingrijorat|plecat|ocupat|in (?:vacanta|concediu|spital|delegatie))[a]?\b/;
  // ce se adaugă după un fapt ca să nu fie înțeles greșit peste câteva zile
  function when(f, now = Date.now()) {
    if (f.k === 'urm') return f.at ? (sameDay(f.at, now) ? `e azi, ${day(f.at, now)}` : f.at > now ? `urmează, ${day(f.at, now, 1)}` : `trebuia să fie ${day(f.at, now, 1)}; nu știi cum a ieșit`) : `urma să i se întâmple${f.ts ? '; spus pe ' + day(f.ts, now) : ''}`;
    if (f.k === 'acum') return `așa era pe ${day(f.ts || now, now)}${f.at && f.at > now ? ', până pe ' + day(f.at, now) : ''}`;
    if (!f.k && f.ts && !f.pin && now - f.ts > 3 * DAY && STATE.test(fold(f.t))) return `așa era pe ${day(f.ts, now)}`;   // notat înainte să existe „acum”
    return f.ts && !f.pin && REL.test(fold(f.t)) && !sameDay(f.ts, now) ? `spus pe ${day(f.ts, now)}` : '';
  }
  // lucrurile de bază despre om: stau în fișă oricât de vechi ar fi
  const VITAL = /\b(?:se numeste|il cheama|o cheama|numele (?:lui|real)|are \d+ (?:de )?ani|nascut|(?:ziua|data) (?:lui |de )*nastere|locuieste|s-?a mutat|sta (?:in|la|cu)|lucreaza|angajat|meseri\w+|profesi\w+|(?:este|e) (?:\w+ )?(?:inginer|medic|profesor|sofer|programator|contabil|avocat|pensionar|student|elev|mecanic|electrician|bucatar|manager)\w*|casatorit|divortat|vaduv|logodit|sot[ui]\w*|sotie|sotia|iubit[a]?|partener\w*|copi[li]\w*|fiul?|fiica|baiat\w*|fetit\w*|fata lui|mama|tata\w*|parinti\w*|frate\w*|sor[ai]\w*|surori\w*|bunic\w*|nepo[tt]\w*|alergi[ce]\w*|diabet\w*|sufera|boala|operat|medicament\w*|vegetarian|vegan|nu mananca|nu bea|caine\w*|catel\w*|pisic\w*|motan\w*|a murit|(?:cel mai bun|cea mai buna) prieten\w*)\b/;
  const vital = f => !f.k && (!!f.v || VITAL.test(key(f.t)));

  /* adaugă fapte: fără dubluri, fără pierderi. it.old = textul faptului pe care îl înlocuiește. Întoarce câte au intrat. */
  function add(c, items, now = Date.now()) {
    const list = c.facts = Array.isArray(c.facts) ? c.facts : []; let n = 0;
    for (const it of items) {
      const t = String(it && it.t || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!t) continue;
      const w = it.w != null ? it.w : null, twin = list.find(f => live(f) && (f.w != null ? f.w : null) === w && same(f.t, t));
      if (twin) { if (it.pin) twin.pin = true; if (it.at && twin.k === 'urm') twin.at = it.at; if (twin.k === 'acum') twin.ts = Math.max(twin.ts || 0, it.ts || now); continue; }
      const f = {t, ts: it.ts || now, ...(it.at ? {at: it.at} : {}), ...(it.v ? {v: 1} : {}), ...(it.k ? {k: it.k} : {}), ...(w != null ? {w} : {}), ...(it.src ? {src: it.src} : {}), ...(it.g ? {g: String(it.g).replace(/\s+/g, ' ').trim().slice(0, 160)} : {}), ...(it.pin ? {pin: true} : {})};
      if (it.old) {   // 17.78: și un plan, o stare sau ce a spus ea despre ea se pot schimba; fel cu fel
        const fel = k => !k || k === 'urm' || k === 'acum' ? 'el' : k, o = list.find(x => live(x) && !x.pin && fel(x.k) === fel(it.k) && fel(it.k) !== 'gluma' && fel(it.k) !== 'lex' && (x.w != null ? x.w : null) === w && same(x.t, it.old));   // ce ai fixat tu nu se înlocuiește singur
        if (o) { o.off = now; o.by = t; if (!o.k) f.rep = o.t; if (o.v) f.v = 1; }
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

  /* ce stă mereu în fișă: ce ai fixat, lucrurile de bază despre tine (oricât de vechi), planurile și stările de acum, apoi cele mai recente 80 (ordinea din listă, ca textul să fie stabil) */
  const VITALS = 24;
  function sheet(c, now = Date.now(), max = IN_SHEET) {
    const all = (c.facts || []).filter(f => live(f) && f.k !== 'lex' && f.k !== 'ea' && (f.pin || !upcomingOld(f, now))), pins = all.filter(f => f.pin).slice(-max * 2);
    const free = all.filter(f => !f.pin), rest = free.slice(-Math.max(0, max - pins.length) || free.length), recent = pins.length >= max ? [] : rest, base = free.filter(f => vital(f) && !recent.includes(f)).slice(-VITALS), open = free.filter(f => f.k === 'urm' || f.k === 'acum').slice(-16), pick = new Set([...pins, ...base, ...open, ...recent]);
    return all.filter(f => pick.has(f));
  }
  // 17.78: ce a povestit personajul despre el însuși, ca să nu se contrazică peste o lună
  const own = (c, n = 16) => (c.facts || []).filter(f => live(f) && f.k === 'ea').slice(-n);
  const top = (c, n) => { const a = (c.facts || []).filter(f => live(f) && f.k !== 'ea' && (f.pin || !upcomingOld(f, Date.now()))), p = a.filter(f => f.pin).slice(-Math.ceil(n / 2)); return [...p, ...a.filter(f => !f.pin).slice(-(n - p.length))]; };

  function idf(docs) { const df = new Map(); for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) || 0) + 1); return w => Math.log(1 + (docs.length + .5) / ((df.get(w) || 0) + .5)); }
  /* cele mai potrivite documente pentru întrebare; q = Map(cuvânt → greutate) */
  function rank(docs, q, opt = {}) {
    if (!docs.length || !q.size) return [];
    const f = idf(docs), avg = docs.reduce((s, d) => s + d.length, 0) / docs.length || 1, out = [];
    docs.forEach((d, i) => { if (!d.length) return; let s = 0, hit = 0; const tf = new Map(); for (const w of d) if (q.has(w)) tf.set(w, (tf.get(w) || 0) + 1);
      for (const [w, n] of tf) { s += f(w) * q.get(w) * (n * 2.2) / (n + 1.2 * (.4 + .6 * d.length / avg)); if (q.get(w) >= .6) hit++; }
      if (s > 0 && hit) out.push({i, s, hit}); });
    return out.sort((a, b) => b.s - a.s || b.i - a.i).slice(0, opt.max || 5);
  }
  /* 17.78: „și ea ce zice?” nu are niciun cuvânt de căutat: atunci contează despre ce vorbeați cu un mesaj înainte. */
  const PRON = /\b(?:ea|el|ei|ele|lui|lor|asta|aia|acolo|atunci|despre (?:asta|ea|el))\b/;
  function query(now, before = []) {
    const q = new Map(), nt = tokens(now), lean = nt.length <= 1 && (PRON.test(key(now)) || /\?\s*$/.test(String(now || ''))), put = (w, n) => q.set(w, Math.max(q.get(w) || 0, n));
    before.forEach((t, i) => { const near = lean && i >= before.length - 2; for (const w of tokens(t)) put(w, near ? .7 : .35); }); for (const w of fields(now)) put(w, .65); for (const w of nt) put(w, 1); return q; }
  const ASKS = /\b(?:mai (?:stii|tii|tineti) minte|(?:iti|ti) (?:mai )?(?:amintesti|aduci aminte)|ti-?am (?:mai )?(?:zis|spus|povestit|scris)|mi-?ai (?:mai )?(?:zis|spus|povestit|promis|scris)|(?:cand|unde|ce|cum|cine) (?:ti-?am|mi-?ai|am (?:zis|vorbit|fost)|ziceam|spuneam|se numea|o chema|il chema)|cum (?:se numeste|o cheama|il cheama|ma cheama)|ultima oara|data trecuta|mai stii|ai uitat|cum se numea|ai retinut|ce (?:mai )?stii (?:tu )?despre|stii (?:tu )?(?:cum|unde|cand|cine|cat\w*) |unde (?:stau|locuiesc|lucrez|am (?:stat|lucrat|invatat)|m-?am nascut)|cat[ie] \w+ (?:am|are|au) (?:eu|\w+ (?:meu|mea|mei|mele))|ce (?:varsta|alergi\w+|meserie|masina) (?:am|are|conduc)|cand (?:e|este|a fost) (?:ziua|aniversarea|nunta)|la ce ora ma)\b/;
  const asks = t => ASKS.test(fold(t).replace(/[„”"!?.,]/g, ' ').replace(/\s+/g, ' '));

  /* faptele care nu sunt în fișă, dar se leagă de ce discutați. 17.78: nu orice cuvânt comun ajunge: trebuie unul rar sau două. */
  const fdoc = f => [...tokens(f.t), ...fields(f.t), ...(f.g ? [...tokens(f.g), ...fields(f.g)] : [])];
  function facts(c, now, before, inPrompt, max = 4) {
    const all = (c.facts || []).filter(f => live(f) && f.k !== 'lex' && f.k !== 'acum' && !inPrompt(f.t)); if (!all.length) return [];
    const q = query(now, before), docs = all.map(fdoc), asked = asks(now), df = new Map(); for (const d of docs) for (const w of new Set(d)) if (q.has(w)) df.set(w, (df.get(w) || 0) + 1);
    const rare = w => df.get(w) <= Math.max(3, docs.length * .05);
    const hits = rank(docs, q, {max: 12}).filter(h => { const u = new Set(docs[h.i]), m = [...q].filter(([w, n]) => n >= .6 && u.has(w)).map(x => x[0]); return asked || m.length >= 2 || m.some(rare); });
    return hits.filter(h => h.s >= hits[0].s * (asked ? .3 : .45)).slice(0, max).map(h => all[h.i]);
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

  const api = {MAX, IN_SHEET, when, day, vital, own, fields, past: upcomingOld, tokens, stem, same, live, add, sheet, top, rank, query, asks, facts, cards, episodes, plain};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasMemory = api;
})(typeof window !== 'undefined' ? window : globalThis);
