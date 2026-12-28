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
/* Recitește o porție. Întoarce câte amintiri a scos; aruncă dacă cererea n-a mers (porția se reia data viitoare). */
async function epRead(c, ch, part, signal){
  const u = S.userName.trim() || 'utilizatorul', d = new Date(part[0].ts);
  const out = await stream('Faci fișe de amintiri dintr-o conversație. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Conversație între ${u} și ${c.name}, începută pe ${fmtD({day:'numeric', month:'long', year:'numeric'}, d)}:
${part.map((m, i) => `[${i + 1}] ${spk(m, u, c.name)}: ${plain(stripMood(stripReact(m.text))).replace(/\s+/g, ' ').trim().slice(0, 420)}`).join('\n')}

Scrie între 0 și 6 amintiri: întâmplări, povești, locuri, oameni, promisiuni, certuri, hotărâri sau glume pe care unul din ei le-ar putea pomeni peste câteva luni. Fără saluturi și vorbă goală, fără presupuneri.
La fiecare: "t" = ce s-a întâmplat sau s-a spus, cu cine și unde, concret, cel mult 24 de cuvinte; "g" = 8-12 cuvinte simple cu care ar putea reveni vorba și care NU apar în "t": sinonime, lucrul în general, locul, felul de eveniment, ce a simțit; "n" = numărul primului și al ultimului mesaj.
{"amintiri":[{"t":"…","g":"… … …","n":[1,4]}]}`}], {max:1100, cid:c.id, aux:true, tag:'fundal', signal});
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
  catch(e){ jErr(e, 'epStep'); epFail.set(ch, (epFail.get(ch) || 0) + 1); }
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
    const [a, b] = priceFor(S.auxModel || AUX_DEF), usd = (todo.reduce((k, m) => k + Math.min(420, m.text.length), 0) / 2.6 + n * 450) / 1e6 * a + n * 450 / 1e6 * b;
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
