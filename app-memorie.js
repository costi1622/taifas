/* Taifas 17.36 — memoria după înțeles.
   Înainte, amintirile se găseau doar dacă foloseai aceleași cuvinte (sau unul din ~20 de grupuri de sinonime scrise de mână).
   Acum: (1) din mesajele care ies din conversația trimisă se fac „amintiri” scurte: ce s-a întâmplat + cuvintele cu care ar putea reveni vorba
   (ch.ep, modelul din fundal, câte 60 de mesaje o dată); (2) faptele noi primesc și ele cuvinte de legătură (f.g);
   (3) la o întrebare despre trecut („mai știi…?”), modelul din fundal alege din listă după înțeles, cu cel mult 4 secunde de așteptare.
   Căutarea obișnuită rămâne pe telefon, gratuită. Conversațiile vechi se recitesc doar la cererea ta (profil → amintiri), fiindcă asta costă. */
const EP_STEP = 60, EP_MIN = 30, EP_MAX = 800;
const epOk = m => m && m.ts && m.text && !m.err && !m.pending && !m.guest && (m.role === 'user' || m.role === 'ai');
const epSeen = (ch, t) => ((ch.ep || {}).r || []).some(r => t >= r[0] && t <= r[1]);
/* mesajele încă nerecitite, până la începutul ferestrei trimise; `all` = și cele dinainte de 17.36 */
function epTodo(ch, all){
  const end = Math.min(ch._from || Math.max(0, ch.msgs.length - 40), ch.msgs.length), out = [], since = all ? 0 : (ch.ep || {}).since || 0;
  for(let i = 0; i < end; i++){ const m = ch.msgs[i]; if(epOk(m) && m.ts >= since && !epSeen(ch, m.ts)) out.push(m); }
  return out;
}
function epCover(ch, part){
  const r = [...((ch.ep || {}).r || []), [Math.min(...part.map(m => m.ts)), Math.max(...part.map(m => m.ts))]].sort((a, b) => a[0] - b[0]), end = Math.min(ch._from || Math.max(0, ch.msgs.length - 40), ch.msgs.length), ts = ch.msgs.slice(0, end).filter(epOk).map(m => m.ts), out = [];
  for(const x of r){ const p = out[out.length - 1]; if(p && (x[0] <= p[1] || !ts.some(t => t > p[1] && t < x[0]))) p[1] = Math.max(p[1], x[1]); else out.push([...x]); }   // intervalele lipite devin unul
  ch.ep.r = out;
}
/* Recitește o porție. Întoarce câte amintiri a scos; aruncă dacă cererea n-a mers (porția se reia data viitoare).
   17.78: o porție pe care Claude n-o citește se împarte; se sare doar bucata refuzată. Înainte le bloca pe toate cele de după ea. */
async function epRead(c, ch, part, signal){
  const u = S.userName.trim() || 'utilizatorul', meta = {};
  const out = await stream('Faci fișe de amintiri dintr-o conversație. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Conversație între ${u} și ${c.name}:
${memLines(part, u, c.name, 800, 500)}

Scrie între 0 și 6 amintiri: întâmplări, povești, locuri, oameni, promisiuni, certuri, hotărâri sau glume pe care unul din ei le-ar putea pomeni peste câteva luni. Fără saluturi și vorbă goală, fără presupuneri.
Spune mereu limpede cine a făcut sau a spus: ${u} ori ${c.name}; „eu” e cel care scrie mesajul. Ce e glumă, ironie sau „dacă aș…” nu e întâmplare. Oamenii pomeniți apar cu numele și legătura („Ioana, sora lui ${u}”). Fără „azi”, „mâine”, „ieri”: pui data.
La fiecare: "t" = ce s-a întâmplat sau s-a spus, cu cine și unde, concret, cel mult 24 de cuvinte; "g" = 8-12 cuvinte simple cu care ar putea reveni vorba și care NU apar în "t": sinonime, lucrul în general, locul, felul de eveniment, ce a simțit; "n" = numărul primului și al ultimului mesaj.
{"amintiri":[{"t":"…","g":"… … …","n":[1,4]}]}`}], {max:1300, cid:c.id, aux:true, tag:'fundal', signal, meta});
  if(!String(out || '').trim() && meta.stop === 'refusal'){
    if(part.length > 12){ const h = Math.ceil(part.length / 2); return await epRead(c, ch, part.slice(0, h), signal) + await epRead(c, ch, part.slice(h), signal); }
    if(!ch.dead){ ch.ep = ch.ep || {}; epCover(ch, part); } return 0;
  }
  const j = parseJSON(out), list = (Array.isArray(j.amintiri) ? j.amintiri : []).slice(0, 6), at = n => part[Math.max(0, Math.min(part.length - 1, (parseInt(n, 10) || 1) - 1))].ts;
  if(ch.dead) return 0;
  ch.ep = ch.ep || {}; const have = ch.ep.c = ch.ep.c || []; let n = 0;
  for(const x of list){ const t = faraLiniute(String(x && x.t || '')).replace(/\s+/g, ' ').trim().slice(0, 260); if(t.length < 8 || have.some(h => window.TaifasMemory.same(h.t, t))) continue;
    const nn = Array.isArray(x.n) ? x.n : [1, part.length], a = at(nn[0]), b = at(nn[1] ?? nn[0]); have.push({t, g:String(Array.isArray(x.g) ? x.g.join(' ') : x.g || '').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180), a:Math.min(a, b), b:Math.max(a, b)}); n++; }
  have.sort((x, y) => x.a - y.a); if(have.length > EP_MAX) have.splice(0, have.length - EP_MAX);
  epCover(ch, part); return n;
}
const epBusy = new Set(), epFail = new WeakMap();
/* după un răspuns: o porție, doar din ce s-a scris de la 17.36 încoace */
async function epStep(c, ch){
  if(S.aux === 'off' || !aiReady() || ch.dead || epBusy.has(ch)) return;
  ch.ep = ch.ep || {}; if(!ch.ep.since) ch.ep.since = (ch.msgs[Math.max(0, (ch._from || ch.msgs.length) - 1)] || {}).ts || Date.now();
  const todo = epTodo(ch); if(todo.length < EP_MIN || (epFail.get(ch) || 0) >= 3) return;
  epBusy.add(ch); const part = todo.slice(0, EP_STEP);
  try{ await epRead(c, ch, part); epFail.delete(ch); if(!ch.dead && charById(c.id)) await chatWrite(chatKey(c.id, ch.tid), ch); }
  catch(e){ jErr(e, 'epStep'); const k = (epFail.get(ch) || 0) + 1; epFail.set(ch, k); if(k >= 2 && e instanceof SyntaxError && !ch.dead){ epCover(ch, part); epFail.delete(ch); } }   // 17.78: o porție pe care modelul n-o poate așeza nu le blochează pe următoarele
  finally{ epBusy.delete(ch); }
}
/* o amintire e bună cât timp mai există mesajele din care vine */
function epCards(ch){
  const list = (ch.ep || {}).c || []; if(!list.length) return [];
  const ts = ch.msgs.filter(epOk).map(m => m.ts), from = ch._from ? (ch.msgs[ch._from] || {}).ts || Infinity : Infinity;
  return list.filter(x => x.b < from && ts.some(t => t >= x.a && t <= x.b));
}
/* Întrebare despre trecut: alegerea după înțeles. Pune rezultatul în ch._pick; la întârziere sau eroare rămâne căutarea de pe telefon. */
async function memAsk(c, ch, um){
  delete ch._pick; const M = window.TaifasMemory, q = um && !um.img ? plain(um.text || '').trim() : ''; if(!q || !M.asks(q) || S.aux === 'off' || !aiReady()) return;
  const sheet = new Set(M.sheet(c).map(f => f.t)), cards = epCards(ch), facts = (c.facts || []).filter(f => M.live(f) && f.k !== 'lex' && !sheet.has(f.t));
  let all = [...cards.map(x => ({x, t:x.t, g:x.g, at:x.a})), ...facts.map(f => ({f, t:f.t, g:f.g, at:f.ts}))]; if(all.length < 2) return;
  if(all.length > 260){ const hit = new Set(M.rank(all.map(x => M.tokens(x.t + ' ' + (x.g || ''))), M.query(q), {max:60}).map(h => h.i)); let k = 200; all = all.filter((x, i) => hit.has(i) || i >= all.length - k); }
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000), i = ch.msgs.indexOf(um), u = S.userName.trim() || 'utilizatorul';
  try{
    const out = await stream('Alegi amintirile care răspund la o întrebare. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Ultimele replici:
${ch.msgs.slice(Math.max(0, i - 4), i).filter(epOk).map(m => spk(m, u, c.name) + ': ' + plain(stripMood(m.text)).slice(0, 200)).join('\n')}
Întrebarea lui ${u}: ${q.slice(0, 500)}

Amintiri:
${all.map((x, k) => `${k + 1}. (${x.at ? fmtD({month:'short', year:'numeric'}, new Date(x.at)) : 'demult'}) ${x.t}`).join('\n')}

{"alese":[numerele celor care chiar ajută la întrebare, cele mai potrivite întâi, cel mult 4; [] dacă niciuna]}`}], {max:200, cid:c.id, aux:true, tag:'fundal', signal:stop.signal});
    const nr = (parseJSON(out).alese || []).map(n => all[parseInt(n, 10) - 1]).filter(Boolean).slice(0, 4);
    ch._pick = {id:um.id, cards:nr.filter(x => x.x).map(x => x.x), facts:nr.filter(x => x.f).map(x => x.f)};
  }catch(e){ if(e.name !== 'AbortError') jErr(e, 'memAsk'); }
  finally{ clearTimeout(t); }
}

/* ═════════ 17.78: ce se notează din conversație ═════════
   Ce era greșit: (1) analiza citea doar ultimele 14 mesaje, la 6 răspunsuri: cine scrie câte 3 mesaje la rând pierdea aproape jumătate; (2) din
   fiecare mesaj se citeau 300 de litere; (3) o analiză picată sau refuzată pierdea tot ce fusese în ea; (4) „mâine are interviu” rămânea „mâine”,
   iar „e răcit” rămânea pentru totdeauna; (5) ce bănuia personajul putea ajunge scris ca fapt despre tine; (6) ce povestea personajul despre el
   însuși nu se nota nicăieri, așa că se contrazicea.
   Acum: ch.fAt = până unde s-a citit; fiecare mesaj se citește o dată, întreg; notele au dată, vin cu numărul mesajului din care ies, iar
   aplicația verifică în telefon cine l-a scris. Notele vechi au număr (K), deci se pot înlocui sau închide. */
const MEM_MAX = 40, MEM_CTX = 6;
const memOk = m => m && m.text && !m.err && !m.pending && (m.role === 'user' || m.role === 'ai') || m && m.gift;
function memLines(list, u, nm, nu = 1000, na = 500, num = true){
  const M = window.TaifasMemory; let d = '';
  return list.map((m, i) => { const ts = m.ts || Date.now(), z = M.day(ts, Date.now(), 1), head = z !== d ? `— ${z} —\n` : ''; d = z; const x = (m.gift ? `[i-a dăruit ${m.gift.n}] ` : '') + plain(stripMood(stripReact(m.text || ''))).replace(/\s+/g, ' ').trim(), n = m.role === 'user' ? nu : na;
    return head + (num ? `[${i + 1}] ` : '') + spk(m, u, nm) + ': ' + (x.length > n ? x.slice(0, Math.round(n * .7)) + ' […] ' + x.slice(-Math.round(n * .3)) : x); }).join('\n');
}
// mesajele necitite; ultimul răspuns al personajului așteaptă tura următoare (îl poți cere altfel)
function memNew(ch, all){
  const L = (ch.msgs || []).filter(memOk), from = ch.fAt || 0; let end = L.length; while(end > 0 && L[end - 1].role !== 'user') end--;
  let k = all || !from ? Math.max(0, end - MEM_MAX) : L.findIndex(m => (m.ts || 0) > from); if(k < 0) k = end;
  if(end - k > 120) k = end - 120;
  const part = L.slice(k, Math.min(end, k + MEM_MAX)); return {part, before:L.slice(Math.max(0, k - MEM_CTX), k), after:L.slice(k + part.length).slice(0, 2), more:end - k > MEM_MAX};
}
const MEM_HOT = /\b(?:ma cheama|numele meu|locuiesc|m-?am mutat|ma mut|lucrez (?:la|ca)|jobul|serviciul nou|m-?am (?:angajat|nascut|despartit|casatorit|logodit|operat|insurat|maritat)|(?:sora|fratele|mama|tatal|sotia|sotul|fiul|fiica|baiatul|fata|bunica|bunicul|cainele|pisica|iubita|iubitul|prietena|prietenul|sefa|seful) (?:mea|meu)|ziua mea|am \d+ (?:de )?ani|alergic|sunt (?:de profesie|inginer|medic|profesor|sofer|student|pensionar)|tine minte|sa (?:nu uiti|tii minte)|nu uita)\b/;
// e cazul să citească acum? la 6 răspunsuri, ca înainte; mai repede când ai spus ceva important sau ai scris mult
function memDue(c, ch){
  const n = ch.factCount || 0; if(n >= 6) return true; if(n < 2) return false;
  const {part} = memNew(ch), mine = part.filter(m => m.role === 'user' && m.text), t = mine.map(m => m.text).join(' ');
  return t.length > 2400 || part.length >= 24 || mine.some(m => MEM_HOT.test(norm(m.text)) || window.TaifasNatural.weight(m.text) === 'veste');
}
// ce știe deja, numerotat: cele fixate și recente, ce se leagă de discuție, planurile și stările deschise, ce a spus despre ea
function memKnown(c, about){
  const M = window.TaifasMemory, a = M.top(c, 26), has = new Set(a), add = L => L.forEach(f => { if(!has.has(f)){ has.add(f); a.push(f); } });
  add((c.facts || []).filter(f => M.live(f) && M.vital(f)).slice(-20)); add(M.facts(c, about, [], t => a.some(f => f.t === t), 24)); add((c.facts || []).filter(f => M.live(f) && (f.k === 'urm' || f.k === 'acum')).slice(-14)); add(M.own(c, 14)); return a.slice(0, 90);
}
const memKn = (L, u, nm) => L.map((f, i) => { const w = window.TaifasMemory.when(f); return `K${i + 1}. ${f.k === 'ea' ? `(${nm} despre sine) ` : f.k === 'gluma' ? '(glumă) ' : f.k === 'lex' ? '(limbaj) ' : ''}${f.t}${w ? ` (${w})` : ''}${f.pin ? ' (fixat)' : ''}`; }).join('\n') || '(nimic)';
const memAsks = (c, u, duo) => `"fapte": ce merită ținut minte din mesajele NUMEROTATE, cel mult 8, fiecare cu "tip":
- "fapt": ceva durabil despre ${u}, spus de ${u} însuși (nume, job, oraș, familie, gusturi, sănătate, trecut, lucruri importante povestite);
- "acum": ceva adevărat despre ${u} doar o vreme (e răcit, e plecat la mare, are mult de lucru zilele astea);
- "urmează": ceva ce urmează să i se întâmple lui ${u} și despre care merită întrebat mai târziu;
- "glumă": o glumă internă, o poreclă sau o expresie născută între ei;
- "limbaj": un cuvânt, o expresie sau o poreclă care ține de felul în care vorbește ${u} sau de limbajul lor, scrisă exact, între ghilimele, și pe scurt cum o folosește${duo ? '' : `;
- "despre ea/el": ceva concret ce ${c.name} a povestit despre viața, familia, trecutul sau gusturile sale și care trebuie să rămână la fel data viitoare`}.
Cum notezi:
- „eu” e cel care a scris mesajul. Ce întreabă, bănuiește sau spune ${c.name} despre ${u} nu e fapt până nu confirmă ${u}.
- Nu notezi: glume luate în serios, ironii, „dacă aș…”, întrebări, ce e între *asteriscuri* sau se petrece doar în scenă, politețuri, ce se știe deja cu aceleași vorbe.
- "t": o propoziție limpede și singură pe lume, cel mult 18 cuvinte: cine, ce, unde, cu numele și legătura („Ioana, sora lui ${u}”), nu „ea”, „acolo”, „asta”. Fără „azi”, „mâine”, „săptămâna viitoare”: data o pui separat.
- "n": numerele mesajelor din care reiese.
- "cand": "AAAA-LL-ZZ"; la "urmează", ziua în care se întâmplă; la "acum", până când ține, dacă a spus. Altfel gol.
- "leg": 4-8 cuvinte simple cu care ar putea reveni vorba și care nu apar în "t" (sinonime, domeniul, locul).
- "schimba": numărul notei K pe care asta o corectează, o înlocuiește (s-a mutat, și-a schimbat jobul, s-au despărțit) sau o completează cu un amănunt. Altfel gol.
"gata": numerele notelor K de felul „urmează” sau „acum” care s-au întâmplat, s-au anulat ori au trecut, după ce se spune în mesaje; [] dacă niciuna.`;
function memText(c, ch, x, u){
  const kn = memKnown(c, x.part.map(m => m.text || '').join(' ').slice(0, 4000));
  return {kn, text:`Azi e ${window.TaifasMemory.day(Date.now(), 0, 1)}.
Ce știe deja ${c.name} despre ${u}:
${memKn(kn, u, c.name)}
${x.before.length ? `\nMai devreme, deja citite (doar ca să înțelegi despre ce e vorba):\n${memLines(x.before, u, c.name, 240, 200, false)}\n` : ''}
Mesajele noi:
${x.part.length ? memLines(x.part.map(m => m.to != null && duoOn(c) ? {...m, text:`(către ${duoNm(c, m.to)}) ${m.text || ''}`} : m), u, c.name) : '(niciunul)'}
${x.after.length ? `\nCe a urmat (doar ca să înțelegi):\n${memLines(x.after, u, c.name, 240, 240, false)}\n` : ''}`};
}
const memData = (c, ch, x, kn) => ({tid:ch.tid || 'main', src:x.part.map(m => ({r:m.role === 'user' ? 'u' : 'a', ts:m.ts || Date.now(), x:plain(stripMood(m.text || '')).slice(0, 1000)})), ctx:[...x.before, ...x.after].map(m => plain(m.text || '').slice(0, 300)).join(' '), kn:kn.map(f => f.t)});
const MEM_TIP = t => { t = norm(t || ''); return /^urm/.test(t) ? 'urm' : /^gl/.test(t) ? 'gluma' : /^li/.test(t) ? 'lex' : /^acum|^stare/.test(t) ? 'acum' : /^despre/.test(t) ? 'ea' : ''; };
const memDay = s => { const m = String(s || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if(!m) return 0; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 ? d.getTime() : 0; };
/* Ce a venit de la model → ce intră în memorie. d = memData (lipsește la cererile făcute de versiunile dinainte). Întoarce câte au intrat. */
function memTake(c, j, d, wOf){
  const M = window.TaifasMemory, src = d && d.src || [], kn = d && d.kn || [], list = Array.isArray(j) ? j : Array.isArray(j.fapte) ? j.fapte : [], out = [], u = S.userName.trim() || 'utilizatorul', kNr = v => { const n = parseInt(String(v == null ? '' : v).replace(/\D/g, ''), 10); return n >= 1 && n <= kn.length ? kn[n - 1] : ''; };
  const YES = /^(?:da|dap|exact|asa e|corect|mhm|sigur|normal|evident|ihi|cam asa|chiar asa|ai ghicit)\b/, vazut = norm(src.map(s => s.x).join(' ') + ' ' + (d && d.ctx || '') + ' ' + kn.join(' ') + ' ' + u + ' ' + c.name + ' ' + (c.persona || '') + ' ' + (S.userAbout || '')), no = [];
  for(let x of list.slice(0, 8)){
    if(typeof x === 'string') x = {t:x}; if(!x) continue;
    const t = faraLiniute(String(x.t || '').replace(/\s+/g, ' ').trim()), k = MEM_TIP(x.tip); if(t.length < 4) continue;
    const nr = src.length && x.n != null ? (Array.isArray(x.n) ? x.n : [x.n]).map(n => parseInt(n, 10) - 1).filter(n => src[n]) : null, S1 = nr && nr.map(n => src[n]); let ts = 0;
    if(nr){
      ts = S1.length ? Math.max(...S1.map(s => s.ts)) : src[src.length - 1].ts; const al = S1.filter(s => s.r === 'u'), bare = s => s.x.replace(/\*[^*]*\*/g, ' ').trim();
      if(k === 'ea'){ if(S1.length && !S1.some(s => s.r === 'a')){ no.push('nu ' + c.name + ' a spus: ' + t); continue; } }
      else if(k !== 'gluma' && k !== 'lex' && S1.length){
        if(!al.length && !nr.some(n => [1, 2].some(q => src[n + q] && src[n + q].r === 'u' && YES.test(norm(src[n + q].x).trim())))){ no.push('nu ' + u + ' a spus: ' + t); continue; }
        if(al.length && al.every(s => !/[\p{L}]{2}/u.test(bare(s)))){ no.push('doar în scenă: ' + t); continue; }
      }
      // un nume care nu apare nicăieri în conversație e inventat
      const nume = (t.match(/(?<=\s)\p{Lu}[\p{Ll}]{2,}/gu) || []).map(w => norm(w).slice(0, 4)).filter(w => !LUNI_ZILE.test(w)); if(nume.some(w => !vazut.includes(w))){ no.push('nume neauzit: ' + t); continue; }
    }
    let at = k === 'urm' || k === 'acum' ? memDay(x.cand) : 0; if(!at && k === 'urm'){ const q = vbCand(vbN(t), ts || Date.now(), null); if(q && q.at) at = new Date(q.at).setHours(12, 0, 0, 0); }   // fără dată de la model: o citim din text, față de ziua mesajului
    const ok = at && (!ts || at > ts - 2 * 864e5 && at < ts + 800 * 864e5);
    out.push({t, k, ts, g:typeof x.leg === 'string' ? x.leg : '', old:kNr(x.schimba) || (typeof x.vechi === 'string' ? x.vechi : ''), w:wOf ? wOf(x) : null, ...(ok ? {at} : {})});
  }
  const now = Date.now(); let inchis = 0;
  for(const v of Array.isArray(j.gata) ? j.gata : []){ const t = kNr(v), f = t && (c.facts || []).find(f => M.live(f) && f.t === t && !f.pin && (f.k === 'urm' || f.k === 'acum')); if(f){ f.off = now; f.by = 's-a încheiat'; inchis++; } }
  const n = out.length ? M.add(c, out, now) : 0; if(inchis) c.memV = (c.memV || 0) + 1;
  c.memNo = no.length ? [...(c.memNo || []), ...no].slice(-12) : c.memNo; if(!c.memNo) delete c.memNo; return n;
}
const LUNI_ZILE = /^(?:ianu|febr|mart|apri|mai|iuni|iuli|augu|sept|octo|noie|dece|luni|mier|joi|vine|samb|dumi|crac|past|rusa)/;
// 🔄 din profil: recitește ultimele mesaje pe loc
async function extractFacts(c, ch){
  if(!aiReady()) return 0; const u = S.userName.trim() || 'utilizatorul', x = memNew(ch, true); if(!x.part.length) return 0;
  const go = async part => { const y = {...x, part}, T = memText(c, ch, y, u), meta = {}, out = await stream('Extragi informații factuale dintr-o conversație. Scrii în română, scurt. Răspunzi DOAR cu JSON valid.', [{role:'user', text:T.text + '\nScrie lucruri NOI.\n' + memAsks(c, u, duoOn(c)) + '\nJSON: {"fapte":[{"t":"…","tip":"fapt","n":[1],"cand":"","leg":"…","schimba":""}],"gata":[]}'}], {max:1400, cid:c.id, aux:true, meta});
    if(!String(out || '').trim()){ if(part.length <= 6) return 0; const h = Math.ceil(part.length / 2); return await go(part.slice(0, h)) + await go(part.slice(h)); }
    const a = out.indexOf('['), b = out.indexOf('{'); return memTake(c, a >= 0 && (b < 0 || a < b) ? JSON.parse(out.slice(a, out.lastIndexOf(']') + 1)) : parseJSON(out), memData(c, ch, y, T.kn)); };
  try{ const n = await go(x.part); ch.fAt = Math.max(ch.fAt || 0, x.part[x.part.length - 1].ts || 0); await saveChars(); return n; }catch(e){ jErr(e, 'extractFacts'); return 0; }
}

/* ── rezumatul ── 17.78: cu date, cu cine a spus ce, pe secțiuni; o bucată refuzată se sare, nu se mai cere și nu se mai plătește la fiecare răspuns;
   un rezumat tăiat la mijloc sau scurtat la câteva vorbe nu-l mai înlocuiește pe cel bun. */
async function sumPart(c, msgs, prev, words, tag, o = {}){   // o.ok = măcar o bucată a fost rezumată
  const u = S.userName.trim() || 'utilizatorul', meta = {}, L = msgs.filter(m => (m.text || m.img || m.gift) && !m.err && m.role !== 'sys').map(m => m.text || m.gift ? m : {...m, text:'[poză]'}); if(!L.length) return prev;
  const s = String(await stream('Rezumi conversații. Scrii în română, concis, la persoana a III-a.', [{role:'user', text:
`Rezumatul de până acum:\n${prev || '(niciunul)'}\n\nMesaje noi:\n${memLines(L, u, c.name, 900, 600, false).slice(-26000)}\n\nScrie rezumatul actualizat, cel mult ${words} de cuvinte, pe rânduri scurte:
Ce s-a întâmplat: pe scurt, în ordine, cu data la lucrurile importante.
Despre ${u}: fapte importante spuse de el.
Despre ${c.name}: ce a povestit despre sine.
Rămas deschis: promisiuni, planuri, ce așteaptă răspuns, scena sau subiectul la care au rămas.
Între ei: cum a evoluat relația dintre ${c.name} și ${u}, felul în care vorbesc unul cu altul.
Păstrează din rezumatul vechi tot ce încă contează, chiar dacă nu apare în mesajele noi. Cine a spus sau a făcut ceva trebuie să fie limpede. Scrie date, nu „mâine” sau „ieri”. Nimic presupus.`}], {max:Math.round(words * 4.2), cid:c.id, aux:true, ...(tag ? {tag} : {}), meta}) || '').trim();
  if(!s){ if(meta.stop !== 'refusal') return prev; if(L.length <= 10) return prev; const h = Math.ceil(L.length / 2); return sumPart(c, L.slice(h), await sumPart(c, L.slice(0, h), prev, words, tag, o), words, tag, o); }
  o.ok = true;
  const full = meta.stop === 'max_tokens' || meta.stop === 'length' ? (s.match(/^[\s\S]*[.!?”"](?=\s|$)/) || [s])[0] : s;
  return String(prev || '').length > 500 && full.length < prev.length * .4 ? (prev + '\n' + full).slice(-3200) : full;
}

/* ── profil: amintirile din conversație, cu ștergere, și recitirea celor vechi ── */
async function epSheet(c, done){
  const ch = (chat && cur && cur.id === c.id) ? chat : await loadChat(c, c.thread || 'main'), save = () => chatWrite(chatKey(c.id, ch.tid), ch);
  const s = openSheet(`<h4>📖 Amintiri cu ${esc(c.name)}</h4><div class="pad"><input id="epQ" class="factq" placeholder="Caută" autocomplete="off"><ul class="facts" id="epL"></ul><div id="epOld"></div></div>`), box = s.querySelector('#epL'); let run = null;
  const day = x => fmtD({day:'numeric', month:'short', year:'numeric'}, new Date(x.a));
  const draw = () => { const list = (ch.ep || {}).c || [], q = norm(s.querySelector('#epQ').value.trim()), show = [...list].reverse().filter(x => !q || norm(x.t + ' ' + x.g + ' ' + day(x)).includes(q));
    s.querySelector('#epQ').hidden = list.length < 8;
    box.innerHTML = show.slice(0, 120).map(x => `<li><span><small class="epd">${esc(day(x))}</small>${esc(x.t)}</span><button data-ex="${list.indexOf(x)}" aria-label="Șterge">✕</button></li>`).join('') || `<li><span style="color:var(--tx3)">${q ? 'Nimic găsit.' : 'Încă nimic. Se adună singure, pe măsură ce vorbiți.'}</span></li>`;
    box.querySelectorAll('[data-ex]').forEach(b => b.onclick = async () => { ch.ep.c.splice(+b.dataset.ex, 1); await save(); draw(); }); };
  const old = () => { const el = s.querySelector('#epOld'); if(!el) return; const todo = epTodo(ch, true), n = Math.ceil(todo.length / EP_STEP);
    if(run){ el.innerHTML = `<p class="hint">Recitesc… mai sunt ${todo.length} de mesaje.</p><button class="btn" id="epStop">Oprește</button>`; s.querySelector('#epStop').onclick = () => run && run.abort(); return; }
    if(todo.length < EP_MIN){ el.innerHTML = ''; return; }
    const [a, b] = priceFor(S.auxModel || AUX_DEF), usd = (todo.reduce((k, m) => k + Math.min(800, m.text.length), 0) / 2.6 + n * 620) / 1e6 * a + n * 450 / 1e6 * b;
    el.innerHTML = `<p class="hint">${todo.length} de mesaje mai vechi nu au încă amintiri. Recitirea lor: ${n === 1 ? 'o cerere' : n + ' cereri'} pe modelul din fundal, aproximativ ${usd < .01 ? 'sub 0,01' : usd.toFixed(2).replace('.', ',')} $.</p><button class="btn pri" id="epGo">Recitește conversația veche</button>`;
    s.querySelector('#epGo').onclick = async () => {
      if(!aiReady()) return toast('Lipsește cheia Anthropic.', 3500); if(epBusy.has(ch)) return toast('Se recitește deja.');
      run = new AbortController(); epBusy.add(ch); old(); let bad = 0;
      try{ for(;;){ const part = epTodo(ch, true).slice(0, EP_STEP); if(!part.length || run.signal.aborted || !s.isConnected || ch.dead) break;
        try{ await epRead(c, ch, part, run.signal); bad = 0; await save(); }catch(e){ if(e.name === 'AbortError') break; jErr(e, 'epSheet'); if(e instanceof SyntaxError || /neașteptat/.test(e.message)){ ch.ep = ch.ep || {}; epCover(ch, part); }   // o porție pe care modelul n-o poate citi nu le blochează pe celelalte
          else if(++bad >= 2){ toast('M-am oprit: ' + e.message, 5000); break; } }
        if(s.isConnected){ draw(); old(); } } }
      finally{ run = null; epBusy.delete(ch); if(s.isConnected){ draw(); old(); } if(done) done(); } }; };
  s.querySelector('#epQ').oninput = draw; draw(); old();
}
