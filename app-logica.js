/* Taifas 17.47 — firul discuției private.
   Cazul: „te mai țin două minute, apoi te las să dormi”, iar ea spune iar și iar că trebuie să doarmă, că are o programare.
   Cauza era în aplicație: la FIECARE mesaj primea nota „dormeai, te-a trezit mesajul”, starea „somnoroasă” (reînnoită singură),
   scena „mă culc › …, continuă cu pasul următor” și lista cu ce urmează, „le pomenești firesc”.
   Acum: (1) ce știe deja despre ziua ei se spune o dată pe discuție; (2) ce a anunțat deja e notat ca spus, la fel ce v-ați înțeles;
   (3) înainte de mesaj scrie un rând ascuns: ce vrei, ce a spus deja, ce răspunde; (4) dacă tot se repetă, mesajul se rescrie o dată, înainte să apară.
   Notele merg în coada mesajului tău, deci istoricul rămâne în cache. */
const FIR_GAP = 45 * 60e3;   // o pauză mai lungă începe altă discuție
function firRun(ch, idx = ch.msgs.length){
  const L = ch.msgs.slice(0, idx).filter(m => m.ts && !m.err && !m.pending && !m.guest && (m.role === 'user' || m.role === 'ai'));
  let k = L.length - 1; while(k > 0 && L[k].ts - L[k - 1].ts < FIR_GAP) k--;
  return L.slice(Math.max(0, k));
}
const firText = m => pnorm(plain(stripMood(stripReact(String(m && m.text || ''))))).replace(/[^a-z0-9]+/g, ' ').trim();
// anunțurile despre sine care obosesc dacă se repetă
const FIR_TEME = [
  {k:'somn', ro:'că ți-e somn, că e târziu sau că te culci', mood:/somn|obosi|adorm|epuiz|culc/,
    re:/\b(ma (?:duc|bag|intind|retrag)\b.{0,24}\b(?:culc\w*|somn|pat)|(?:pregatesc|gata|merg|du) (?:de|la) (?:culcare|somn)|ma culc|(?:sa|as) (?:dorm|adorm|ma culc|ma odihnesc)|mi e (?:asa |tare |cam )?somn|(?:se|mi se) inchid ochii|pic de somn|somnoroas\w*|adormit\w*|noapte buna|somn usor|obosit\w*|epuizat\w*|e tarziu|(?:trebuie|vreau) (?:sa )?(?:somn|odihna))\b/},
  {k:'plec', ro:'că trebuie să pleci sau că ai o programare ori o treabă', mood:/grabi/,
    re:/\b(trebuie sa (?:plec|fug|ies|inchid|ajung|te las|ma (?:trezesc|scol))|ma grabesc|pe fuga|intarzii|programar\w*|am (?:o )?(?:intalnire|sedinta|treaba|programare)|ma asteapta|plec (?:acum|imediat|la)|vorbim mai tarziu|te las acum)\b/}
];
const FIR_STOP = new Set('acesta aceasta aceea acolo acuma acum adica alta altceva alte altfel apoi aproape asta astea astazi atunci avea avem bine buna cand care ceva chiar cineva cred cumva daca deja deloc despre dintre doar dupa este faci facut fara foarte iara inca inainte intotdeauna intre lasa lucru lucruri macar mereu mult multa nici niciodata nimic oare oricum parca pentru poate prea putin sunt singur spune spui stai stiu tocmai toata toate totul trebuie undeva unde vreau zici zilele'.split(' '));
const firStems = t => [...new Set(t.split(' ').filter(w => w.length >= 5 && !FIR_STOP.has(w)).map(w => w.slice(0, 6)))];
const FIR_PACT = /\b(te mai tin|nu te (?:mai )?tin mult|mai stai (?:putin|un pic|nitel|cu mine)|inca (?:putin|un pic|cateva|doua|2|cinci|5|zece|10)\b|(?:doua|2|cinci|5|zece|10) minute|apoi te las|dupa (?:aia|aceea) te las|si te las sa|te las sa (?:dormi|te culci|pleci))\b/;
const FIR_PA = /\b(noapte buna|somn usor|vise placute|hai pa|pa pa|pup|vorbim maine|te las (?:sa dormi|sa te culci|acum)|ma culc si eu)\b/;
/* Ce s-a spus deja în discuția asta. */
function firState(c, ch, idx = ch.msgs.length){
  const run = firRun(ch, idx), mine = run.filter(m => m.role === 'ai' && m.text), his = run.filter(m => m.role === 'user' && m.text), last = his.length ? firText(his[his.length - 1]) : '';
  const T = mine.slice(-14).map(firText), said = [];
  for(const t of FIR_TEME){ const n = T.filter(x => t.re.test(x)).length; if(n) said.push({k:t.k, ro:t.ro, n, re:t.re, asked:t.re.test(last)}); }
  for(const e of (c && !c.evOff && c.ev || []).filter(e => Math.abs(new Date(e.d + 'T12:00').getTime() - Date.now()) < 8 * 864e5)){   // lucruri din agenda ei pe care ți le-a spus deja
    const w = firStems(pnorm(e.t).replace(/[^a-z0-9]+/g, ' ')); if(!w.length) continue; const need = Math.min(2, w.length), hit = x => w.filter(s => x.includes(s)).length >= need, n = T.filter(hit).length;
    if(n) said.push({k:'ev', ro:`de „${e.t}”`, n, hit, asked:w.some(s => last.includes(s))});
  }
  const near = his.slice(-3).map(firText).join(' '), cnt = new Map(); for(const x of T.slice(-5)) for(const s of firStems(x)) cnt.set(s, (cnt.get(s) || 0) + 1);
  const nm = firStems(pnorm([S.userName, c && c.name].join(' ')).replace(/[^a-z0-9]+/g, ' '));
  const tot = [...cnt].filter(([s, n]) => n >= 3 && !near.includes(s) && !nm.includes(s)).slice(0, 3).map(([s]) => (mine.slice(-5).map(m => plain(stripMood(m.text))).join(' ').match(/[\p{L}]+/gu) || []).find(w => pnorm(w).startsWith(s)) || s);
  const pact = [...his].reverse().find(m => FIR_PACT.test(firText(m)));
  return {run, mine, his, last, said, tot, pact, bye:FIR_PA.test(last)};
}
const firHot = (c, ch, idx) => { const f = firState(c, ch, idx); return !!(f.pact || f.said.length || f.tot.length); };
/* Nota de la sfârșitul mesajului tău. */
function firNote(c, ch, idx, opts = {}){
  if(opts.pro || opts.sched) { const f = firState(c, ch, idx), d = f.said.filter(x => x.n); return d.length ? `(Firul discuției: i-ai spus deja ${d.map(x => x.ro).slice(0, 2).join(' și ')}; nu relua.)` : ''; }
  const f = firState(c, ch, idx), u = S.userName.trim() || 'el', out = [];
  if(f.bye) out.push(`${u} își ia la revedere: răspunde scurt și încheie, fără subiect nou`);
  else {
    const d = f.said.filter(x => !x.asked);
    if(d.length) out.push(`i-ai spus deja ${d.slice(0, 3).map(x => x.ro + (x.n > 1 ? ` (de ${x.n} ori)` : '')).join(' și ')}; știe. Nu mai aduci vorba de asta până nu te întreabă el sau nu vă luați la revedere`);
    if(f.pact) out.push(`v-ați înțeles: „${plain(f.pact.text).replace(/\s+/g, ' ').trim().slice(0, 160)}”. Rămâne valabil: acum stai de vorbă cu el, nu-i amintești că trebuie să se termine`);
    if(f.tot.length) out.push(`tot revii la „${f.tot.join('”, „')}”, deși el vorbește despre altceva; lasă subiectul`);
  }
  return out.length ? `(Firul discuției: ${out.join('. ')}.)` : '';
}
/* Programul zilei, o dată pe discuție; după aceea rămâne fundal. */
function firLife(c, ch, lf){
  if(!lf) return ''; const r = firRun(ch), talked = r.some(m => m.role === 'ai'), same = talked && ch.lfW === lf.w; ch.lfW = lf.w;
  if(lf.b === 2) return talked ? ' (la ora asta dormi de obicei, dar acum ești treaz(ă) și stați de vorbă; nu mai anunța asta)' : ' (după programul tău dormeai; te-a trezit mesajul)';
  if(same) return ` (în fundal, la tine: ${lf.w}; a aflat deja, nu mai anunța)`;
  return ` (după programul tău, acum ești: ${lf.w}${lf.b === 1 ? '; ești ocupat(ă), deci răspunzi mai scurt, ca din pauză' : ''})`;
}
function firPlot(c, ch){
  if(!ch || !ch.plot || Date.now() - (ch.plot.ts || 0) >= 12 * 36e5) return ''; const u = S.userName.trim() || 'el', t = ch.plot.t, leave = FIR_TEME.some(x => x.re.test(firText({text:t})) || x.mood.test(pnorm(t)));
  if(leave && firState(c, ch).said.length) return '';   // și-a luat deja la revedere o dată, iar el încă scrie: scena aceea nu mai împinge discuția
  if(modeOf(ch) === 'chat') return ` (la tine, acum: „${t}”. E fundal: pornești de la ce îți scrie ${u})`;
  return ` (scena în desfășurare: „${t}”. Continuă de unde ați rămas, cu pasul următor, mic și firesc, fără să sari peste etape; dacă ${u} a schimbat planul sau subiectul, urmează-l)`;
}
function firMood(c, ch){
  const md = ch.mood; if(!md || !md.t) return ''; const p = pnorm(md.t), s = firState(c, ch).said;
  if(FIR_TEME.some(x => x.mood.test(p) && s.some(y => y.k === x.k))) return '';
  return ` (starea ta la ultimul mesaj: ${md.t}${Date.now() - md.ts > 3 * 36e5 ? ', acum ' + gapText(Date.now() - md.ts) : ''})`;
}
/* Rândul ascuns dinaintea mesajului. */
const gandAsk = opts => { const u = S.userName.trim() || 'el'; return `(Întâi scrie un singur rând, pe care aplicația îl ascunde: [gând: ${opts.pro || opts.sched || opts.cont ? `unde ați rămas; ce i-ai spus deja și nu repeți; ce aduci nou` : `ce vrea ${u} de la tine acum; ce i-ai spus deja și nu repeți; ce îi răspunzi`}], cel mult 30 de cuvinte. Apoi, pe rândul următor, mesajul: se leagă de ce ți-a scris ultima dată.)`; };
function firCut(t, done){   // → {g:gândul, t:mesajul}; cât timp gândul nu e încheiat, mesajul e gol (nu apare pe ecran)
  const s = String(t || ''), h = s.match(/^[\s(*]*\[\s*g[âaă]nd(?:ul)?\s*:\s*/i);
  if(!h){ const x = s.trimStart(); return !done && x.length < 8 && /^[(*]*\[?\s*(?:g[âaă]?n?d?u?l?)?\s*$/i.test(x) ? {g:'', t:''} : {g:'', t:s}; }
  const b = s.slice(h[0].length), e = b.indexOf(']'), nl = b.indexOf('\n');
  if(e >= 0 && e < 900) return {g:b.slice(0, e).replace(/\s+/g, ' ').trim(), t:b.slice(e + 1).replace(/^[\s)*]+(?=\S)/, m => /\*$/.test(m) ? '*' : '').replace(/^\s+$/, '')};
  if(done || b.length > 1200) return nl >= 0 ? {g:b.slice(0, nl).trim(), t:b.slice(nl + 1).trimStart()} : {g:b.trim(), t:''};
  return {g:'', t:''};
}
/* Mesajul gata scris: repetă un anunț deja făcut sau unul dintre ultimele lui mesaje? */
function firSlip(c, ch, idx, text){
  const f = firState(c, ch, idx), x = firText({text}); if(x.length < 12 || f.bye) return '';
  const th = f.said.find(t => !t.asked && (t.n >= 2 || f.pact) && (t.hit ? t.hit(x) : t.re.test(x))); if(th) return `i-ai spus deja ${th.ro}`;
  const a = firStems(x); if(a.length >= 4) for(const m of f.mine.slice(-6)){ const b = new Set(firStems(firText(m))); if(b.size >= 4 && a.filter(s => b.has(s)).length / Math.min(a.length, b.size) >= .75) return `ai mai scris aproape același lucru: „${plain(stripMood(m.text)).replace(/\s+/g, ' ').slice(0, 90)}”`; }
  return '';
}
/* Raportul unei conversații private: ultimele mesaje, ce a gândit și ce note a primit. Se copiază pe telefon, nu pleacă nicăieri. */
function firReport(){
  if(!chat || !cur) return ''; const h = t => new Date(t).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}), u = S.userName.trim() || 'Eu';
  const L = chat.msgs.filter(m => !m.err && (m.text || m.img)).slice(-24).map(m => `[${h(m.ts)}] ${m.role === 'user' ? u : cur.name}${m.pro ? ' (din proprie inițiativă)' : ''}: ${plain(m.text || '[poză]')}`
    + (m.fir ? `\n   ↳ ${m.eco ? 'model mic' : 'model principal'}${m.fir.g ? ' · gând: ' + m.fir.g : ''}${m.fir.n ? ' · notă: ' + m.fir.n : ''}${m.fir.r ? ' · rescris: ' + m.fir.r : ''}` : ''));
  const txt = `CONVERSAȚIE ${APP_VER} · ${cur.name} · fel de a vorbi: ${S.talk || 'nou'} · ${modeOf(chat)}\n` + L.join('\n');
  (navigator.clipboard?.writeText(txt) || Promise.reject(new Error('fără clipboard'))).then(() => toast('Raport copiat.', 2500), e => { jErr(e, 'firReport'); toast('Nu s-a putut copia.'); });
  return txt;
}
