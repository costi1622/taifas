/* Taifas 17.56 — ce s-a vorbit și ce s-a întâmplat, legat între privat și grup.
   Cazul: le promiți tuturor un cadou în grup, unele îl primesc în privat, apoi în grup tot ele spun că n-au primit nimic.
   Cauza: Viața la Bloc nu citea deloc conversațiile private, iar nicăieri nu exista o evidență: cine ce a primit, cine ce știe.
   Acum există una singură (cheia „legaturi” din baza de date):
   LG.runs — ce ai pornit pentru tot grupul (un cadou, o rugăminte) și cum stă fiecare: primit / urmează / refuzat / nimic;
   LG.f    — pe personaj: ce s-a întâmplat între voi în privat; secretele nu ajung niciodată în grup;
   LG.p    — pe pereche: ce și-au spus între ele, doar ele două;
   LG.m    — pe personaj: de câte ori a adus vorba, de la ea, de ceai, dulciuri, somn, vreme…, ca să nu tot revină la ele.
   Citește modelul mic, doar conversațiile private schimbate de la ultima citire. Ce schimbi tu din ecranul „Cine ce știe” rămâne. */
let LG = {v:1, runs:[], f:{}, p:{}, m:{}, up:{}, gup:{}, seed:{}}, lgReady = null, lgT = 0;
const LG_S = {primit:'a primit', urmeaza:'urmează', refuzat:'nu vrea', nimic:'nu încă'};
function lgLoad(){ return lgReady ||= DB.get('legaturi').then(x => { if(x && x.v) LG = {...LG, ...x}; return LG; }).catch(e => { jErr(e, 'lgLoad'); lgReady = null; return LG; }); }
function lgSave(now){ clearTimeout(lgT); const go = () => lgLoad().then(() => DB.set('legaturi', LG)).catch(e => jErr(e, 'lgSave')); if(now) return go(); lgT = setTimeout(go, 1200); }
const lgOn = g => !!g && g.link !== false;
const lgNm = c => (window.gShort ? gShort(c) : c.name.split(' ')[0]);
const lgClean = (v, n) => faraLiniute(String(v || '')).replace(/[„”"]/g, '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '').slice(0, n);
const lgRoster = g => [...new Set([...(g.communityRoster || []), ...(g.members || [])])].map(charById).filter(Boolean);
const lgWhen = ts => dayKey(ts) === dayKey(Date.now()) ? 'azi, ' + new Date(ts).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}) : dayKey(ts) === dayKey(Date.now() - 864e5) ? 'ieri' : new Date(ts).toLocaleDateString('ro-RO', {day:'numeric', month:'long'});
const lgRuns = g => LG.runs.filter(r => r.gid === g.id && !r.off && Date.now() - (r.last || r.at) < 10 * 864e5).slice(-3);
const lgSt = (r, c) => (r.st[c.id] || {}).s || 'nimic';
function lgFact(c, t, x = {}){
  t = lgClean(t, 150); if(t.length < 6) return false; const L = LG.f[c.id] ||= [], key = firStems(firText({text:t})), same = L.find(f => { const b = new Set(firStems(firText({text:f.t}))); return pnorm(f.t) === pnorm(t) || (key.length >= 3 && b.size >= 3 && key.filter(s => b.has(s)).length / Math.min(key.length, b.size) >= .75); });
  if(same){ same.ts = x.ts || Date.now(); return false; }
  L.push({id:uid(), t, ts:x.ts || Date.now(), ...(x.sec ? {sec:1} : {})}); LG.f[c.id] = L.slice(-14); return true;
}
function lgSet(r, c, s, t, by){ const o = r.st[c.id]; if(!LG_S[s] || (o && o.by === 'tu' && by !== 'tu')) return; if(o && o.s === s && by !== 'tu') return; r.st[c.id] = {s, t:lgClean(t, 90), ts:Date.now(), ...(by ? {by} : {})}; r.last = Date.now(); }

/* Ai golit conversația cu ea: ce s-a întâmplat acolo nu mai contează nicăieri. */
async function lgForget(c){ await lgLoad(); delete LG.f[c.id]; delete LG.m[c.id]; delete c.grpNote; for(const r of LG.runs) if((r.st[c.id] || {}).by !== 'tu') delete r.st[c.id]; LG.up[c.id] = Date.now(); for(const k of Object.keys(LG.up)) if(k.endsWith('|' + c.id)) LG.up[k] = Date.now(); return lgSave(true); }

/* ── citirea ── */
async function lgSync(g){
  if(!lgOn(g) || !aiReady()) return 0; await lgLoad();
  const gc = grp === g && gchat ? gchat : (await DB.get('grp:' + g.id)) || {msgs:[]}, u = S.userName.trim() || 'utilizatorul', all = lgRoster(g); if(!all.length) return 0;
  motifSeed(g, gc);
  if(chars.length) for(const k of ['f', 'm', 'no']) for(const id of Object.keys(LG[k] || {})) if(!charById(id)) delete LG[k][id];
  // 1. ce ai spus tu în grup: ai pornit ceva pentru toți? ai spus cine a primit?
  const his = (gc.msgs || []).filter(m => m.role === 'user' && m.text && m.ts), from = LG.gup[g.id] || Date.now() - 2 * 864e5, fresh = his.filter(m => m.ts > from); let born = 0;
  if(fresh.some(m => LG_ALL.test(firText(m)) || lgRuns(g).some(r => lgAbout(r, m.text)))){
    const runs = lgRuns(g), nr = new Map(runs.map((r, i) => ['r' + (i + 1), r]));
    const j = await crAskJSON('Ții evidența unui grup de chat dintr-o poveste. Răspunzi DOAR cu JSON valid, în română.',
`Grupul „${g.name}”: ${u} și ${all.map(c => c.name).join(', ')}.
Ce a scris ${u} în grup (cele mai noi la final):
${his.slice(-14).map(m => `[${lgWhen(m.ts)}] ${plain(m.text).replace(/\s+/g, ' ').slice(0, 400)}`).join('\n')}
${runs.length ? 'Evidența de până acum:\n' + [...nr].map(([k, r]) => `${k}: ${r.t}${r.d ? ' (' + r.d + ')' : ''}`).join('\n') : 'Evidența e goală.'}
Notezi DOAR lucrurile pe care ${u} le-a pornit pentru toți sau pentru mai mulți și care se fac cu fiecare în parte: un cadou pentru fiecare, o rugăminte la care răspunde fiecare, o invitație. O întrebare obișnuită, o glumă sau un salut NU se notează. Un lucru deja în evidență își păstrează codul, chiar spus cu alte cuvinte.
JSON: {"runs":[{"id":"${runs.length ? 'codul din evidență sau ' : ''}n1, n2 pentru unul nou","t":"ce oferă sau cere, cu numele lucrului, max 12 cuvinte","d":"condițiile spuse de el (e gratis, cum se face, când), max 16 cuvinte sau gol","ok":"cum se spune că s-a făcut, la trecut, 2-4 cuvinte (ex. a primit cadoul)","gata":false}],"st":[{"id":"","name":"personaj despre care ${u} a spus limpede cum stă","s":"primit|urmeaza|refuzat|nimic"}]}`, 700).catch(e => { if(!e.refusal) throw e; jErr(e, 'lgSync'); return {}; });
    for(const x of (Array.isArray(j.runs) ? j.runs : []).slice(0, 4)){
      const t = lgClean(x && x.t, 110); let r = nr.get(String(x && x.id || '')); if(!t) continue;
      if(!r){ r = {id:uid(), gid:g.id, at:fresh[0].ts, st:{}}; LG.runs.push(r); nr.set(String(x.id || uid()), r); born++; }
      r.t = r.mine ? r.t : t; r.d = lgClean(x.d, 130) || r.d || ''; r.ok = lgClean(x.ok, 40) || r.ok || 'a primit'; r.last = Date.now(); if(x.gata === true) r.off = 1;
    }
    for(const x of Array.isArray(j.st) ? j.st : []){ const r = nr.get(String(x && x.id || '')), c = lgFind(all, x && x.name); if(r && c) lgSet(r, c, String(x.s || ''), 'a spus-o ' + u); }
    LG.runs = LG.runs.slice(-40);
  }
  if(his.length) LG.gup[g.id] = his[his.length - 1].ts;
  // 2. conversațiile private schimbate
  const runs = lgRuns(g), own = c => g.id + '|' + c.id, since = born ? Math.min(...runs.map(r => r.at)) - 36e5 : Infinity, todo = [];
  for(const c of all){
    const up = (runs.length ? LG.up[own(c)] ?? LG.up[c.id] : LG.up[c.id]) || Date.now() - 14 * 864e5; if((c.lastAt || 0) <= up && (c.lastAt || 0) < since) continue;
    const msgs = await gPrivRead(c); if(!msgs.length) continue; const lastTs = msgs[msgs.length - 1].ts || 0;
    if(lastTs <= up && lastTs < since) continue;
    const n0 = msgs.findIndex(m => (m.ts || 0) > Math.min(up, since)); todo.push({c, msgs:msgs.slice(Math.max(0, Math.min(n0 < 0 ? msgs.length : n0, msgs.length - 6) - 4)).slice(-24), lastTs});
    for(const m of msgs.slice(-20)) if(m.role === 'ai' && (m.ts || 0) > up) motifSee(c, m.text, m.ts);
  }
  const no = todo.filter(x => (LG.no || {})[x.c.id]), rest = todo.filter(x => !no.includes(x)), lots = no.map(x => [x]); for(let i = 0; i < rest.length; i += 6) lots.push(rest.slice(i, i + 6)); let n = 0;
  for(let i = 0; i < lots.length; i += 3) for(const r of await Promise.allSettled(lots.slice(i, i + 3).map(l => lgLot(g, all, l, runs, u)))) if(r.status === 'fulfilled') n += r.value; else jErr(r.reason, 'lgSync');
  await lgSave(true); if(n) await saveChars(); return n;
}
const lgFind = (L, n) => { const a = pnorm(n || ''), f = a.split(' ')[0]; if(!a) return null; const x = L.find(c => pnorm(c.name) === a); if(x) return x; const y = L.filter(c => pnorm(c.name).split(' ')[0] === f); return y.length === 1 ? y[0] : null; };
/* 17.58: o conversație pe care Claude nu vrea s-o citească le strica și pe celelalte cinci din lot, la fiecare rundă. Acum lotul se desface:
   ceilalți se citesc, iar ea e sărită până apare un mesaj nou și de atunci se citește separat. */
async function lgLot(g, all, lot, runs, u){
  try{ const n = await lgRead(g, all, lot, runs, u); if(lot.length === 1 && LG.no) delete LG.no[lot[0].c.id]; return n; }
  catch(e){
    if(!e.refusal) throw e;
    if(lot.length > 1){ let n = 0; for(const x of lot) n += await lgLot(g, all, [x], runs, u); return n; }
    const x = lot[0]; (LG.no ||= {})[x.c.id] = Date.now(); LG.up[x.c.id] = x.lastTs; if(runs.length) LG.up[g.id + '|' + x.c.id] = x.lastTs; return 0;
  }
}
async function lgRead(g, all, lot, runs, u){
  const j = await crAskJSON('Citești conversații private dintr-o poveste și notezi ce contează pentru un grup de chat. Răspunzi DOAR cu JSON valid, în română.',
`${u} are câte o conversație privată cu fiecare dintre aceste personaje. Ele sunt și împreună într-un grup de chat, „${g.name}”.
${runs.length ? `Ce a pornit ${u} pentru tot grupul:\n${runs.map((r, i) => `r${i + 1}: ${r.t}${r.d ? ' (' + r.d + ')' : ''}. „primit” înseamnă: ${r.ok}.`).join('\n')}\n` : ''}${lot.map(x => `### Conversația privată dintre ${x.c.name} și ${u} (ultimele mesaje)
${x.msgs.map(m => `[${lgWhen(m.ts || Date.now())}] ${spk(m, u, x.c.name)}: ${plain(m.text).replace(/\s+/g, ' ').slice(0, 300)}${m.gift ? ` [i-a dăruit: ${m.gift.n}]` : ''}`).join('\n')}`).join('\n\n')}
Pentru fiecare dintre: ${lot.map(x => x.c.name).join(', ')}, scrie:
- "mood": cum e acum cu ${u}, după conversația privată (max 12 cuvinte);
- "facts": lucruri care S-AU ÎNTÂMPLAT ori s-au stabilit între ei doi în privat (a primit ceva, i-a dat ceva, s-au văzut, o promisiune, un plan, o veste aflată), max 3, la trecut, cu nume, max 14 cuvinte fiecare. "secret":true dacă e intim sau confidențial (sentimente, corp, mărimi, sănătate, bani, o taină); altfel false. Nimic inventat; [] dacă nu e nimic;${runs.length ? `
- "lista": pentru fiecare cod de mai sus de care au vorbit în privat, cum stă ea: "primit" DOAR dacă din conversație reiese că s-a făcut deja (${u} i-a dat, iar ea a primit sau a mulțumit); "urmeaza" dacă au vorbit despre asta sau a trimis ce i s-a cerut, dar încă nu s-a făcut; "refuzat" dacă a zis nu. Ce n-au pomenit nu se scrie;` : ''}
- "others": ce i-a spus lui ${u} despre ceilalți din grup (max 2; altfel []);
- "carry": un singur lucru la care poate face aluzie firesc în grup, fără să-l dezvăluie (max 15 cuvinte, sau "");
- "secrets": ce NU trebuie să afle grupul (max 3, scurt; sau []).
JSON: {"chars":[{"name":"","mood":"","facts":[{"t":"","secret":false}],${runs.length ? '"lista":[{"id":"r1","s":"primit|urmeaza|refuzat","t":"după ce se vede, max 10 cuvinte"}],' : ''}"others":[{"name":"","t":""}],"carry":"","secrets":[]}]}`, 400 + lot.length * 330);
  let n = 0; const L = v => Array.isArray(v) ? v : [];
  for(const r of L(j.chars)){
    const c = lgFind(lot.map(x => x.c), r && r.name), x = c && lot.find(y => y.c === c); if(!x) continue;
    for(const f of L(r.facts).slice(0, 3)) lgFact(c, f && f.t, {sec:f && f.secret !== false, ts:x.lastTs});
    for(const s of L(r.lista)){ const run = runs[+String(s && s.id || '').replace(/\D/g, '') - 1]; if(run) lgSet(run, c, String(s.s || ''), s.t); }
    c.grpNote = {mood:lgClean(r.mood, 120), carry:lgClean(r.carry, 140), others:L(r.others).map(o => ({name:lgClean(o && o.name, 40), t:lgClean(o && o.t, 120)})).filter(o => o.name && o.t && all.some(z => z !== c && pnorm(z.name.split(' ')[0]) === pnorm(o.name.split(' ')[0]))).slice(0, 2), secrets:L(r.secrets).map(t => lgClean(t, 120)).filter(Boolean).slice(0, 3), at:Date.now(), upTo:x.lastTs};
    LG.up[c.id] = x.lastTs; if(runs.length) LG.up[g.id + '|' + c.id] = x.lastTs; n++;
  }
  return n;
}

/* ── ce primește grupul ── */
const LG_ALL = /\b(toat[ae]|tuturor|toti|fiecare\w*|oricine|cine|care|doamnelor|domnilor|fetelor|baietilor|vecinelor|vecinilor|dragilor|cadou\w*|va (?:dau|aduc|fac|rog|invit)|scrieti mi|trimiteti mi)\b/;
const LG_GEN = /\b(cadou\w*|primi\w*|dat|adus\w*|lista|rand(?:ul)?|ramas\w*|confirm\w*)\b/;
const lgKeys = r => firStems(firText({text:r.t + ' ' + r.ok})).filter(s => !['primit', 'fiecar', 'pentru', 'tuturo', 'privat'].includes(s));
const lgAbout = (r, text) => { const x = firText({text}); return LG_GEN.test(x) || lgKeys(r).some(s => x.includes(s)); };
function lgNote(g, gc, ms, x = {}){
  if(!lgOn(g)) return ''; const u = S.userName.trim() || 'utilizatorul', out = [], all = lgRoster(g), runs = lgRuns(g);
  for(const r of runs){
    const by = s => all.filter(c => lgSt(r, c) === s), nm = L => L.slice(0, 30).map(c => c.name).join(', '), done = by('primit'), soon = by('urmeaza'), no = by('refuzat'), none = by('nimic');
    out.push(`EVIDENȚA EXACTĂ pentru „${r.t}”, pornit de ${u}${r.d ? ` (${r.d})` : ''}:${done.length ? `\n- ${r.ok}, gata: ${nm(done)}` : ''}${soon.length ? `\n- au vorbit cu ${u} în privat, urmează: ${nm(soon)}` : ''}${no.length ? `\n- n-au vrut: ${nm(no)}` : ''}${none.length ? `\n- încă nimic: ${nm(none)}` : ''}`);
  }
  if(runs.length) out.push(`Nimeni nu contrazice evidența. Cine e la „gata” nu spune că n-a primit, nu mai cere și nu mai trimite nimic pentru asta; întrebat(ă), confirmă scurt. La „cine n-a primit?” răspund doar cei de la „urmează” și „încă nimic”. Condițiile spuse de ${u} sunt știute: nu le mai întreabă nimeni.`);
  const f = ms.flatMap(c => (LG.f[c.id] || []).filter(y => !y.sec && Date.now() - y.ts < 21 * 864e5).slice(-(ms.length > 6 ? 2 : 3)).map(y => `- ${c.name} (${lgWhen(y.ts)}): ${y.t}`)).slice(-18);
  if(f.length) out.push(`S-a întâmplat în privat cu ${u}; știe doar personajul de la începutul rândului. Se poartă după asta și n-o contrazice; o spune în grup doar dacă vine vorba, iar ceilalți n-au de unde s-o știe:\n${f.join('\n')}`);
  const pr = lgPairs(ms).slice(-8).map(y => `- ${y.a.name} și ${y.b.name} (${lgWhen(y.ts)}): ${y.t}`); if(pr.length) out.push(`Între ele, în privat; știu doar cele două:\n${pr.join('\n')}`);
  return out.join('\n');
}
function lgPairs(ms){
  const out = []; for(let i = 0; i < ms.length; i++) for(let k = i + 1; k < ms.length; k++){ const a = ms[i], b = ms[k], L = [...(LG.p[pairKey(a.id, b.id)] || []), ...socLogOf(a, b).filter(e => e.k !== 'plot')].filter(e => Date.now() - e.ts < 7 * 864e5).sort((x, y) => x.ts - y.ts).slice(-2); for(const e of L) out.push({a, b, t:e.t, ts:e.ts}); }
  return out.sort((x, y) => x.ts - y.ts);
}
/* Ce și-au spus două personaje doar între ele (scris de „cât ai lipsit” și de notele despre relații, fără cereri în plus). */
function lgTalk(ms, arr){
  let n = 0; for(const x of (Array.isArray(arr) ? arr : []).slice(0, 2)){ const a = lgFind(ms, x && x.a), b = lgFind(ms, x && x.b), t = lgClean(x && x.t, 190); if(!a || !b || a === b || t.length < 12) continue; const k = pairKey(a.id, b.id); LG.p[k] = [...(LG.p[k] || []), {t, ts:Date.now()}].slice(-4); n++; }
  if(n) lgSave(); return n;
}
const LG_TALK = u => `"privat":[{"a":"","b":"","t":"ce și-au scris doar ele două, separat de grup, despre ce s-a întâmplat: cine cui ce i-a spus, max 25 de cuvinte"}] (cel mult o pereche care chiar ar avea ceva de vorbit; [] dacă nu e cazul; fără vorbe puse în gura lui ${u})`;
/* Cine răspunde întâi când întrebi de lucrul pornit de tine: la „cine n-a primit?”, cei care chiar n-au primit. */
function lgPick(g, text){
  if(!lgOn(g) || !text) return []; const x = firText({text}), r = [...lgRuns(g)].reverse().find(r => lgAbout(r, text)); if(!r) return [];
  const all = lgRoster(g), by = s => all.filter(c => lgSt(r, c) === s), neg = /\b(nu (?:a|au|ati|mi|am)|n (?:a|au|ati)|ramas|lipse\w*|inca|cine mai|mai vrea)\b/.test(x), yes = /\b(?:au|ati|a) primit\b|\bconfirm/.test(x.replace(/\bn(?:u)? (?:a|au|ati)(?: mai)? primit\b/g, ' '));
  const A = [...by('urmeaza'), ...by('nimic')], B = by('primit'); return neg && yes ? [...A.slice(0, 4), ...B.slice(0, 3)] : yes ? B.slice(0, 6) : A.slice(0, 6);
}
/* O replică gata scrisă contrazice evidența? */
const LG_NU = /\b(?:(?:n|nu) (?:am|mi (?:ai|a)|ai)(?: mai| inca)* (?:primit|adus|dat|ajuns|luat)|(?:la|pe la) mine n ai (?:ajuns|trecut)|nu mi a (?:venit|ajuns)|(?:eu|mie) (?:inca )?nimic|m ai (?:uitat|sarit)|astept si eu|mai (?:sunt|raman) (?:si )?eu|(?:trimit|scriu|las) (?:imediat |si eu |acum )?(?:cifrele|masurile|marimea)|(?:cifrele|masurile|marimea) (?:mele )?(?:le |ti le )?(?:trimit|vin|ajung))\b/, LG_DA = /\b(?:(?:l |le |o |mi )?am (?:deja )?primit|mi (?:l|le|o) (?:ai|a) (?:adus|dat)|mi ai (?:adus|dat))\b/;
function lgSlip(g, gc, c, text){
  if(!lgOn(g)) return ''; const x = firText({text}), lu = [...(gc.msgs || [])].reverse().find(m => m.role === 'user' && m.text), n = lgNm(c);
  for(const r of lgRuns(g)){
    const s = lgSt(r, c), on = lgKeys(r).some(k => x.includes(k)) || (lu && Date.now() - lu.ts < 36e5 && lgAbout(r, lu.text)); if(!on) continue;
    if(s === 'primit' && LG_NU.test(x)) return `${n} ${r.ok} deja, deci nu spune că n-a primit și nu mai cere`;
    if(s === 'nimic' && LG_DA.test(x) && !LG_NU.test(x)) return `${n} n-a primit încă nimic, deci nu spune că a primit`;
  }
  return '';
}

/* ── ce știe personajul în privat despre grup ── */
const lgGc = new Map();
async function lgPriv(c, ch){
  await lgLoad(); const u = S.userName.trim() || 'el', out = [], now = Date.now();
  for(const g of groups.filter(g => lgOn(g) && (g.lastAt || 0) > now - 2 * 864e5 && lgRoster(g).includes(c)).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 2)){
    let gc = grp === g && gchat ? gchat : null; if(!gc){ const k = lgGc.get(g.id); if(k && k.at === g.lastAt) gc = k.gc; else { const x = (await DB.get('grp:' + g.id)) || {msgs:[]}; gc = {msgs:(x.msgs || []).slice(-60)}; lgGc.set(g.id, {at:g.lastAt, gc}); } }
    const L = (gc.msgs || []).filter(m => m.text && !m.err && m.role !== 'sys' && m.ts > now - 864e5), n1 = pnorm(c.name).split(' ')[0], his = L.filter(m => m.role === 'user').slice(-3), me = L.filter(m => m.cid === c.id).slice(-2), toMe = L.filter(m => m.role === 'ai' && m.cid !== c.id && firText(m).split(' ').includes(n1)).slice(-1);
    const rows = [...new Set([...his, ...me, ...toMe])].sort((a, b) => a.ts - b.ts).map(m => `[${lgWhen(m.ts)}] ${m.role === 'user' ? u : m.cid === c.id ? 'tu' : gName(m)}: „${plain(m.text).replace(/\s+/g, ' ').slice(0, 170)}”`);
    const st = lgRuns(g).map(r => { const s = lgSt(r, c); return `${u} a pornit în grup: ${r.t}${r.d ? ' (' + r.d + ')' : ''}. Tu: ${s === 'primit' ? r.ok + ' deja; nu mai cere și nu te purta ca și cum n-ai fi primit' : s === 'urmeaza' ? 'ați vorbit, urmează' : s === 'refuzat' ? 'ai zis că nu vrei' : 'încă nu'}.`; });
    if(rows.length || st.length) out.push(`În grupul „${g.name}”, unde sunteți amândoi, s-a scris:\n${rows.join('\n')}${st.length ? '\n' + st.join('\n') : ''}`);
  }
  const own = Object.entries(LG.p).filter(([k]) => k.split('|').includes(String(c.id))).flatMap(([k, L]) => { const o = charById(k.split('|').find(z => z !== String(c.id))); return o ? L.filter(e => now - e.ts < 4 * 864e5).map(e => ({o, ...e})) : []; }).sort((a, b) => a.ts - b.ts).slice(-2); if(own.length) out.push(`Ai vorbit separat: ${own.map(e => `cu ${e.o.name} (${lgWhen(e.ts)}): ${e.t}`).join('; ')}.`);
  const f = (LG.f[c.id] || []).filter(y => now - y.ts < 30 * 864e5).slice(-6); if(f.length) out.push(`S-a întâmplat între voi: ${f.map(y => `${y.t} (${lgWhen(y.ts)})`).join('; ')}.`);
  return out.length ? `(Ce știi deja, ca fundal; ții cont și nu contrazici, dar nu aduci vorba dacă nu se leagă:\n${out.join('\n')})` : '';
}

/* ── ticurile: ceai, dulciuri, somn, vreme… ── */
const MOTIF = [['ceaiul', /\b(?:ceai\w*|infuzi\w*|tei|musetel)\b/], ['cafeaua', /\b(?:cafe(?:a|aua|le\w*|lu\w*)|ibric\w*)\b/], ['cozonacul și prăjiturile', /\b(?:cozona\w*|prajitur\w*|placint\w*|gogos\w*|cornulet\w*|dulceat\w*|aluat\w*|blat\w*)\b/], ['ciorba și gătitul', /\b(?:ciorb\w*|sarmal\w*|zacusc\w*|muratur\w*|tochitur\w*|cratit\w*|oala|aragaz\w*)\b/],
  ['somnul și ora târzie', /\b(?:mi e somn|somnoroas\w*|obosit\w*|obosea\w*|miezul noptii|e tarziu|ora asta|(?:se|mi se) inchid ochii|ma culc|dormeam|casc)\b/], ['frigul, zăpada și gheața', /\b(?:ghea[tz]\w*|zapa\w*|ninsoa\w*|ninge\w*|ger(?:ul)?|frig\w*|sare pe|sarea|polei\w*|lapovit\w*|alunec\w*)\b/], ['florile', /\b(?:flori\w*|ghivec\w*|pervaz\w*|muscat\w*)\b/], ['pisica', /\b(?:pisic\w*|motan\w*|mieun\w*)\b/], ['curățenia', /\b(?:curateni\w*|dulap\w*|sertar\w*|praf\w*|matur\w*|fac ordine|sortez)\b/], ['croșetatul', /\b(?:croset\w*|tricot\w*|andrele\w*|mileu\w*|ghem\w*)\b/], ['rebusul și radioul', /\b(?:rebus\w*|integram\w*|radio\w*)\b/]];
const motifOf = t => { const x = firText({text:t}); return MOTIF.map((m, i) => m[1].test(x) ? i : -1).filter(i => i >= 0); };
function motifSee(c, text, ts = Date.now()){ if(!c) return; const M = LG.m[c.id] ||= {}; for(const i of motifOf(text)){ const L = M[i] ||= []; if(!L.includes(ts)) M[i] = [...L, ts].sort((a, b) => a - b).slice(-6); } }
function motifSeed(g, gc){ const from = LG.seed[g.id] || 0; let last = from; for(const m of (gc.msgs || []).slice(-160)) if(m.role === 'ai' && m.cid && m.text && m.ts > from){ const c = charById(m.cid); motifSee(c, m.text, m.ts); last = Math.max(last, m.ts); } LG.seed[g.id] = last; }
/* Ce e tocit acum la un personaj: de două ori în 36 de ore sau de trei ori în cinci zile. */
const motifTired = c => Object.entries(LG.m[c && c.id] || {}).filter(([, L]) => L.filter(t => Date.now() - t < 36 * 36e5).length >= 2 || L.filter(t => Date.now() - t < 5 * 864e5).length >= 3).map(([i]) => +i);
// ce ai adus tu în discuție e liber, la fel ce ține de întrebarea ta („ce ați mâncat?” → ciorba e un răspuns bun)
const MOTIF_Q = [[/\b(?:manc\w*|gat(?:it|esti|iti|im)\w*|meniu\w*|cin(?:a|ati)|pranz\w*|reteta\w*|foame|desert\w*|dulce)\b/, [0, 1, 2, 3]], [/\b(?:bei|beti|bem|baut|bautur\w*|sete)\b/, [0, 1]], [/\b(?:dorm\w*|treaz\w*|trezit\w*|noapte|culc\w*)\b/, [4]], [/\b(?:vreme\w*|afara|drum\w*|iarna)\b/, [5]], [/\b(?:gradin\w*|balcon\w*|plante\w*)\b/, [6]], [/\b(?:animal\w*|caine\w*)\b/, [7]], [/\b(?:ordine|treaba prin casa)\b/, [8]]];
const motifHis = L => new Set(L.filter(m => m.role === 'user' && m.text).slice(-3).flatMap(m => [...motifOf(m.text), ...MOTIF_Q.filter(q => q[0].test(firText(m))).flatMap(q => q[1])]));
function motifGroup(gc){ const n = new Map(); for(const m of (gc.msgs || []).filter(m => m.role === 'ai' && m.text && !m.err && Date.now() - m.ts < 864e5).slice(-14)) for(const i of motifOf(m.text)) n.set(i, (n.get(i) || 0) + 1); return [...n].filter(x => x[1] >= 2).map(x => x[0]); }
function motifNote(gc, ms){
  const free = motifHis(gc.msgs || []), all = motifGroup(gc).filter(i => !free.has(i)), nm = i => MOTIF[i][0], out = [];
  if(all.length) out.push(`Tot grupul a vorbit prea mult despre: ${all.map(nm).join(', ')}. Nu apar deloc acum, nici în treacăt.`);
  const own = ms.map(c => [c, motifTired(c).filter(i => !free.has(i) && !all.includes(i))]).filter(x => x[1].length); if(own.length) out.push(`Au tot revenit la același lucru, de data asta fără: ${own.map(([c, L]) => `${lgNm(c)}, ${L.map(nm).join(' și ')}`).join('; ')}.`);
  return out.join('\n');
}
/* Scoate propozițiile care aduc iar vorba de un lucru tocit; cea în care spune dacă a primit sau nu rămâne. Mesajul rămâne neatins dacă fără ele n-ar mai avea sens. */
function motifTrim(text, tired){
  if(!tired.length || !text) return {t:text, only:false}; const lgSays = s => { const x = firText({text:s}); return LG_NU.test(x) || LG_DA.test(x); }, S0 = String(text).match(/[^.!?…]+[.!?…]*["”)]*\s*/g) || [text], bad = s => motifOf(s).some(i => tired.includes(i)) && !lgSays(s), keep = S0.filter(s => !bad(s)); if(keep.length === S0.length) return {t:text, only:false};
  const t = keep.join('').trim(); return t.split(/\s+/).length >= 3 && t.length >= 12 && !/^(?:și|dar|iar|însă|că|așa că|deci)\b/i.test(t) ? {t, only:false} : {t:text, only:true};
}
const motifFor = (gc, c) => { const free = motifHis(gc.msgs || []); return [...new Set([...motifTired(c), ...motifGroup(gc)])].filter(i => !free.has(i)); };
/* În privat: o notă, iar la conversațiile de tip chat și tăierea, când a revenit la același lucru de trei ori fără să întrebi. */
function motifPriv(c, ch){ const free = motifHis((ch.msgs || []).filter(m => !m.err)); return motifTired(c).filter(i => !free.has(i)); }
const motifPrivNote = (c, ch) => { const L = motifPriv(c, ch); return L.length ? `(În ultimele zile ai tot adus vorba de ${L.map(i => MOTIF[i][0]).join(', ')}. Mesajul ăsta e fără ele, nici în treacăt; ai și altceva în viața ta.)` : ''; };

/* ── ecranul: cine ce știe ── */
async function lgSheet(g = grp){
  if(!g) return; await lgLoad(); const all = lgRoster(g), runs = lgRuns(g), u = S.userName.trim() || 'tine', chip = (r, i, c) => `<button type="button" class="lgc ${lgSt(r, c)}" data-lgs="${i}|${esc(c.id)}">${esc(lgNm(c))}<small>${LG_S[lgSt(r, c)]}</small></button>`;
  const facts = all.flatMap(c => (LG.f[c.id] || []).map(f => ({c, f}))).sort((a, b) => b.f.ts - a.f.ts).slice(0, 40), pairs = lgPairs(all).reverse().slice(0, 20);
  openSheet(`<h4>🔗 Cine ce știe</h4><div class="pad lgs">
    <label class="chk"><input type="checkbox" id="lgOn" ${lgOn(g) ? 'checked' : ''}> Ce se întâmplă în privat contează și în grup (secretele rămân între voi)</label>
    ${lgOn(g) ? `<h5>Pornite de tine pentru tot grupul</h5>${runs.map((r, i) => `<section class="lgr"><b>${esc(r.t)}</b>${r.d ? `<p class="hint">${esc(r.d)}</p>` : ''}<div class="lgcs">${all.map(c => chip(r, i, c)).join('')}</div><button type="button" class="btn" data-lgx="${i}">Încheie</button></section>`).join('') || '<p class="hint">Când le oferi sau le ceri tuturor ceva, aici vezi cum stă fiecare.</p>'}${runs.length ? '<p class="hint">Atinge un nume ca să schimbi ce scrie la el.</p>' : ''}
    <h5>Din conversațiile private</h5>${facts.map(({c, f}) => `<div class="lgf"><span><b>${esc(lgNm(c))}</b> · ${esc(f.t)}<small>${esc(lgWhen(f.ts))}${f.sec ? ', rămâne între voi' : ', știe doar ' + esc(lgNm(c))}</small></span><button type="button" data-lgk="${esc(c.id)}|${esc(f.id)}" aria-label="${f.sec ? 'Poate fi pomenit în grup' : 'Păstrează secret'}">${f.sec ? '🔒' : '🔓'}</button><button type="button" data-lgd="${esc(c.id)}|${esc(f.id)}" aria-label="Șterge">✕</button></div>`).join('') || '<p class="hint">Nimic notat încă.</p>'}
    <h5>Ce și-au spus între ele</h5>${pairs.map(e => `<div class="lgf"><span><b>${esc(lgNm(e.a))} și ${esc(lgNm(e.b))}</b> · ${esc(e.t)}<small>${esc(lgWhen(e.ts))}</small></span></div>`).join('') || '<p class="hint">Apare pe măsură ce vorbesc în grup și cât lipsești.</p>'}
    <div class="btns"><button class="btn pri" id="lgGo">Citește acum conversațiile private</button></div>` : ''}</div>`);
  const at = () => { const y = $('.sheet')?.scrollTop || 0; lgSheet(g).then(() => { const s = $('.sheet'); if(s) s.scrollTop = y; }); }, on = (k, f) => $$(`.sheet [${k}]`).forEach(b => b.onclick = async () => { f(...b.getAttribute(k).split('|')); await lgSave(true); at(); });
  $('#lgOn').onchange = async e => { g.link = e.target.checked; await saveGroups(); at(); };
  on('data-lgs', (i, id) => { const c = charById(id), o = ['nimic', 'urmeaza', 'primit', 'refuzat'], r = runs[+i]; if(c) lgSet(r, c, o[(o.indexOf(lgSt(r, c)) + 1) % 4], 'schimbat de tine', 'tu'); }); on('data-lgx', i => { runs[+i].off = 1; });
  on('data-lgk', (id, f) => { const x = (LG.f[id] || []).find(y => y.id === f); if(x){ if(x.sec) delete x.sec; else x.sec = 1; } }); on('data-lgd', (id, f) => { LG.f[id] = (LG.f[id] || []).filter(y => y.id !== f); });
  const go = $('#lgGo'); if(go) go.onclick = async () => { if(!aiReady()){ toast('Adaugă cheia în Setări.'); return; } go.disabled = true; go.textContent = 'Citesc…'; const t = {...LG.up}; for(const c of all){ delete LG.up[c.id]; delete LG.up[g.id + '|' + c.id]; } try{ await gPrivSync(g); }catch(e){ jErr(e, 'lgSheet'); LG.up = {...t, ...LG.up}; toast('Nu am putut citi: ' + (e.message || e), 4000); } if($('#lgGo')) at(); };
}
