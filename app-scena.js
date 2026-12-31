/* Taifas 17.44 — runda din grup, gândită o singură dată (Viața la Bloc, echipa fabricii; din 17.55, toate grupurile, cu firul din app-logica.js).
   Înainte: un regizor alegea cine vorbește, apoi fiecare personaj scria separat, fără să știe ce urmează să spună celelalte, cu ~10 blocuri de reguli
   (unele în engleză, unele opuse) și, dacă mesajul tău nu numea pe cineva, cu indicația „Nu ți s-a adresat direct: poți răspunde altcuiva”.
   Rezultatul: nu-ți răspundea nimeni, iar replicile își făceau ecou („ora fixă”, „dulapurile”).
   Acum: un singur apel vede conversația și scrie toată runda: ce s-a spus de fapt, cine îți răspunde, ce aduce nou fiecare mesaj.
   Dacă nu iese (JSON greșit, serviciu căzut), rămâne drumul vechi din app-grupuri.js. */
const gSceneOn = g => !!g && aiReady();   // 17.56: nu mai ține de felul de a vorbi ales pentru conversațiile private; din cauza lui, grupurile rămâneau pe drumul vechi
const SCENE_CAST = 10;
const SCENE_CORE = u => `- Pornești de la ultimul mesaj: ce a spus de fapt și ce așteaptă omul acela. Dacă l-a scris ${u}, primul mesaj îi răspunde LUI, la ce a spus (acceptă, se scuză, protestează, glumește, întreabă), nu altcuiva și nu despre altceva.
- Fiecare mesaj aduce ceva: un răspuns, o informație, o obiecție, o hotărâre, o glumă pe un lucru concret. Un mesaj care doar aprobă, repetă cu alte cuvinte sau comentează cuvintele celeilalte nu se scrie. Un singur mesaj bun e mai bine decât trei de umplutură.
- Se înțelege din prima, de cineva care citește doar ce e mai sus: oameni, locuri și lucruri concrete, legătura cu mesajul la care răspunde e clară. Fără maxime, fără metafore din meserie, fără vorbe cu tâlc.
- Când un subiect s-a lămurit, se încheie acolo. Nu-l reluați și nu vă felicitați că v-ați înțeles.
- Meseria și obiceiurile din fișă se simt în felul de a vorbi; nu apar ca temă la fiecare mesaj.
- Pe chat, oamenii nu încep fiecare mesaj cu numele celuilalt. Îl folosiți doar când altfel nu se știe cui i se vorbește.
- Fiecare vorbește altfel: după mesaj trebuie să se ghicească cine l-a scris. Lungimi diferite: unul de câteva cuvinte, altul de două-trei propoziții.
- Nu contraziceți ce s-a spus deja în conversație. Un om sau un lucru nou se lămurește în câteva cuvinte. Nu inventați promisiuni sau fapte ale lui ${u}.`;

function sceneCast(g, gc, ms, mentioned, first = []){   // la blocuri mari: cine contează acum
  if(ms.length <= SCENE_CAST) return ms;
  const spoke = new Set(gc.msgs.slice(-14).map(m => m.cid).filter(Boolean)), rows = natRank(g, gc, ms), rank = rows ? rows.map(r => r.c) : ms;
  return [...new Set([...mentioned, ...first, ...rank.filter(c => spoke.has(c.id)), ...rank])].slice(0, SCENE_CAST);
}
const sceneVoice = c => { const v = c.voce && voiceFit(c) ? c.voce : null; return v ? [v.r && 'Ritm: ' + v.r, v.v && 'Vorbe de-ale lui, rar: ' + v.v, v.n && 'N-ar scrie niciodată: ' + v.n].filter(Boolean).join('. ') : ''; };
const sceneWho = (c, g, long) => [`### ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}`, c.persona && `Cine e: ${briefOf(c, long)}`, c.speech && `Cum vorbește: ${String(c.speech).slice(0, 320)}`, sceneVoice(c).slice(0, 420), infShort(c) && `Cum arată: ${infShort(c)}.`, `Relația cu ${S.userName.trim() || 'utilizatorul'}: ${relOf(c).name}.`,
  g.communityKey && String(window.TaifasCommunity?.canon?.(c, 'group') || '').slice(0, 420), g.factoryKey && String(window.TaifasFabrica?.canon?.(c, 'group') || '').slice(0, 420)].filter(Boolean).join('\n');
function gSceneSys(g, gc, cast, all){
  const u = S.userName.trim() || 'utilizatorul', T = gTone(g), pairs = [];
  for(let a = 0; a < cast.length; a++) for(let b = a + 1; b < cast.length; b++){ const how = relBetween(cast[a], cast[b]); if(how) pairs.push(`- ${cast[a].name} și ${cast[b].name}: ${how}`); }
  return [`Scrii ce urmează într-un grup de chat pe telefon, în română, între ${u} (un om real) și ${liv(g) ? 'vecinii sau colegii lui, personaje de ficțiune, toți adulți' : 'personajele de mai jos (ficțiune)'}. Scrii doar mesajele personajelor, niciodată ale lui ${u}. Răspunzi DOAR cu JSON valid.`,
    `## Ce face o conversație să aibă sens\n${SCENE_CORE(u)}`,
    `## Cum arată mesajele\nRomână vorbită, cu diacritice, ca pe WhatsApp. Fără liniuțe lungi. Emoji doar la cine le folosește după fișă. Gesturi între *asteriscuri* aproape niciodată. Ce ține de discuțiile private cu ${u} nu se spune în grup.`,
    `## Grupul „${g.name}”${g.topic ? ' (' + g.topic + ')' : ''}${g.masterPrompt ? '\n' + String(g.masterPrompt).slice(0, 900) : ''}${T.sys ? '\nTon: ' + T.sys : ''}`,
    `## Personajele\nToți se văd unii pe alții în pozele de profil: fiecare știe cum arată și nu se prezintă altfel. Înfățișarea se pomenește doar când vine vorba.\n${cast.map(c => sceneWho(c, g, Math.round(Math.max(420, Math.min(2200, 5400 / cast.length))))).join('\n\n')}${all.length > cast.length ? `\n\nMai sunt în grup, dar acum nu scriu: ${all.filter(c => !cast.includes(c)).slice(0, 40).map(c => c.name).join(', ')}.` : ''}`,
    pairs.length && `## Cum se cunosc\n${pairs.slice(0, 45).join('\n')}`].filter(Boolean).join('\n\n');
}
/* Ce s-a tocit: cuvinte din ultimele replici ale personajelor, spuse de cel puțin trei ori, pe care tu nu le-ai adus acum. */
const sceneStem = w => w.replace(/(?:urilor|elor|ilor|urile|ului|ele|ile|uri|ul|ii|le|ei|ea|a|e|i|u)$/, '');
const sceneWords = t => new Set(pnorm(plain(t || '')).split(/\s+/).filter(w => w.length > 3 && !/^(?:care|ceva|asta|astea|acum|mine|tine|doar|spune|zice|face|facut|toate|toti|dupa|pentru|este|sunt|cand|unde|bine|foarte|macar|poate|trebuie|vreau|inca|chiar|daca|fara|aici|acolo|despre|avea|fost|numai|cumva|nimic|cineva)$/.test(w)).map(sceneStem).filter(w => w.length > 2));
function sceneWorn(gc, lastUser, names = []){
  const n = new Map(), raw = new Map(), skip = new Set([...sceneWords(lastUser), ...names.flatMap(x => pnorm(x).split(/\s+/)).map(sceneStem)]);
  for(const m of gc.msgs.filter(m => m.role === 'ai' && !m.err && m.text).slice(-10)){ for(const w of sceneWords(m.text)) if(!skip.has(w)) n.set(w, (n.get(w) || 0) + 1); for(const w of plain(m.text).split(/[\s,.!?;:„”"()]+/)) if(w.length > 3){ const k = sceneStem(pnorm(w)); if(!raw.has(k)) raw.set(k, w.toLowerCase()); } }
  return [...n].filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => ({k:x[0], w:raw.get(x[0]) || x[0]}));
}
function gSceneTurn(g, gc, cast, o){
  const u = S.userName.trim() || 'utilizatorul', gi = giSettings(g), x = o.x || {}, care = c => { const v = gMeOf(gc, c).care; return v >= 70 ? 'ține mult la ' + u : v >= 45 ? 'simpatie' : v >= 25 ? 'amabilitate, cu puțină rezervă' : 'răceală'; };
  const priv = cast.filter(c => c.grpNote && (c.grpNote.mood || c.grpNote.carry)).map(c => `- ${c.name}: ${[c.grpNote.mood, c.grpNote.carry].filter(Boolean).join('; ')}`), rels = gRelLines(gc, cast);
  const re = gc.msgs.slice(-8).filter(q => q.reacts && Object.keys(q.reacts).length).map(q => `„${plain(q.text || '[poză]').slice(0, 50)}” (${gName(q)}): ${Object.entries(q.reacts).map(([id, e]) => (id === 'me' ? u : (charById(id) || {}).name) + ' ' + e).join(', ')}`);
  const where = [g.communityKey && window.TaifasCommunity?.context?.(g, {quiet:true, no:t => motifOf(t).length > 0}), g.factoryKey && window.TaifasFabrica?.context?.(g)].filter(Boolean).join(' ').slice(0, 1100), names = o.mentioned.map(c => c.name).join(', '), max = o.n;
  const ask = o.only ? `Scrie UN SINGUR mesaj, de la ${o.only.name}, pentru momentul ăsta. ${u} a respins varianta: „${o.regen}”. Alt conținut sau alt unghi, nu o reformulare.`
    : o.user ? `${u} tocmai a scris în grup${o.toAll ? ', pentru toți' : names ? `, pentru ${names}` : ''}: „${plain(o.user).slice(0, 700)}”${x.bomb ? ' (e o veste mare: aproape toți reacționează)' : ''}\nScrie răspunsul grupului: ${names ? `${names} îi răspunde prima lui ${u}; ` : ''}${o.toAll ? `cel puțin doi oameni îi răspund lui ${u}, fiecare cu altceva; întâi cei despre care e vorba; ` : ''}cel mult ${max} mesaje, câte are nevoie momentul. Dacă ${u} cere cuiva sau tuturor să facă ceva acum (un joc, o rundă, „fiecare să…”), cei numiți chiar fac, fiecare rândul lui, chiar dacă trec de ${max}.`
    : `${u} doar citește. Scrie următoarele ${Math.max(1, max - 1)}-${max} mesaje dintre ele. Dacă ultimul schimb mai are ceva nelămurit, îl duc la capăt. Dacă s-a lămurit sau se învârte pe loc, cineva aduce un lucru concret și nou, din viața proprie sau din jur (o întâmplare de azi, o problemă practică, o veste), iar ceilalți reacționează la el. Nu-i cer nimic lui ${u}.`;
  return [`--- Acum: ${new Date().toLocaleString('ro-RO', {weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'})}.`,
    lgNote(g, gc, o.only ? [o.only] : cast), motifNote(gc, o.only ? [o.only] : cast),   // 17.56
    where && `Fundal (se pomenește doar dacă are legătură): ${where}`, `Față de ${u}: ${cast.map(c => c.name + ', ' + care(c)).join('; ')}.`, rels && `Între ele acum: ${rels}`, gc.dyn && `Dinamica: ${String(gc.dyn).slice(0, 500)}`,
    priv.length && `Doar se simte în ton, nu se spune (din discuțiile private cu ${u}):\n${priv.join('\n')}`, !o.only && groupFirNote(gc, cast, {f:o.fir}), gi.interaction < 40 && `Îi răspund mai ales lui ${u}, rar între ele.`, gi.initiative < 40 && 'Nu aduc subiecte noi de capul lor.',
    (gc.rules || []).length && `Reguli puse de ${u}, respectate mereu: ${gc.rules.map(r => r.t).join('; ')}`, gc.subj && `Subiectul nou cerut de ${u}: ${gc.subj}`, re.length && `Reacții recente: ${re.join(' | ')}`,
    o.worn.length && `Tocite, spuse deja de prea multe ori: ${o.worn.map(w => '„' + w.w + '”').join(', ')}. Nu le mai relua.`, o.fix && `ATENȚIE, varianta de dinainte a fost respinsă: ${o.fix}`,
    `\n## Cerința\n${ask}`,
    `JSON, în ordinea asta: {"sens":"ce a spus de fapt ultimul mesaj și ce se așteaptă acum, max 20 de cuvinte","messages":[{"name":"numele exact al personajului","to":"cui îi răspunde: ${u} sau numele altui personaj","adds":"ce aduce nou, max 8 cuvinte","re":"primele 3-6 cuvinte din mesajul vechi la care răspunde, doar dacă nu e ultimul; altfel gol","text":"mesajul"}],"reacts":[{"name":"","to":"autorul mesajului","emoji":"unul din ${G_REACT.join(' ')}"}],"dm":${o.user ? `null sau numele UNUI personaj care îi scrie apoi lui ${u} în privat (dacă el a cerut sau are ceva doar pentru el)` : 'null'}${o.user && g.lead !== false ? `,"rule":null sau o regulă de durată pusă acum de ${u} („de acum…”, „nu mai…”),"unrule":null sau regula pe care o scoate` : ''}${o.only ? '' : ',"fir":{"subiect":"despre ce se vorbește după mesajele tale, max 6 cuvinte","lamurit":"ce s-a stabilit deja și nu se mai reia, max 20 de cuvinte sau gol","deschis":"ce așteaptă încă răspuns și de la cine, max 15 cuvinte sau gol"}'}}`].filter(Boolean).join('\n');
}
/* Mesajele primite → cele care intră în grup. Întoarce și ce n-a mers, pentru o singură încercare în plus. */
function sceneLines(j, g, gc, cast, o){
  const u = S.userName.trim() || 'utilizatorul', un = pnorm(u).split(' ')[0], find = n => cast.find(c => pnorm(c.name) === pnorm(n)) || cast.find(c => pnorm(c.name).split(' ')[0] === pnorm(n).split(' ')[0]) || null;
  const toMe = t => { const n = pnorm(t); return !!n && (n.split(' ').includes(un) || /^(?:utilizator\w*|user|tu|el)$/.test(n)); }, wornIn = t => { const w = sceneWords(t); return o.worn.filter(x => w.has(x.k)).length; };
  let lines = (Array.isArray(j?.messages) ? j.messages : []).map(m => ({c:find(m && m.name), text:String(m && m.text || '').trim(), re:clipOne(m && m.re, 80), toMe:toMe(m && m.to), adds:clipOne(m && m.adds, 80), min:Math.max(1, +(m && m.min) || 1), pro:String(m && m.pro || '')})).filter(l => l.c && l.text && (!o.only || l.c === o.only)).slice(0, o.only ? 1 : o.cap || 10);
  if(!lines.length) return {lines, why:'n-ai scris niciun mesaj de la personajele din listă.'};
  const prev = gc.msgs.filter(m => m.role !== 'sys' && !m.err && m.text).slice(-10).map(m => m.text), seen = [...prev], keep = [], slips = [], allW = t => new Set(pnorm(plain(t)).split(/\s+/).filter(Boolean));   // cu tot cu cuvintele mici: aceeași frază, nu același subiect
  const round = new Set();
  for(const l of lines){ const sl = o.only ? '' : groupSlip(o.fir, l.c, l.text, o) || lgSlip(g, gc, l.c, l.text); if(sl){ slips.push(sl); continue; }
    const free = motifHis(gc.msgs || []), tired = [...new Set([...motifFor(gc, l.c), ...[...round].filter(i => !free.has(i))])], tr = motifTrim(l.text, tired); l.text = tr.t;   // 17.56: ceaiul, cozonacul, gheața de pe scări
    if(tr.only && !o.only && lines.length > 1){ slips.push(`${lgNm(l.c)} a revenit la ${motifOf(l.text).filter(i => tired.includes(i)).map(i => MOTIF[i][0]).join(' și ')}`); continue; }
    for(const i of motifOf(l.text)) round.add(i);
    const w = allW(l.text), same = seen.some(t => { const q = allW(t); if(w.size < 5 || q.size < 5) return pnorm(t) === pnorm(l.text); let n = 0; for(const a of w) if(q.has(a)) n++; return n / w.size >= .7 && n / q.size >= .5; }); if(same || (!l.toMe && wornIn(l.text) >= 2)) continue; keep.push(l); seen.push(l.text); }
  const echo = lines.length - keep.length; let why = '';
  if(!keep.length) why = (slips.length ? slips.slice(0, 2).join('; ') + '. ' : 'toate mesajele repetau ce s-a spus deja. ') + 'Scrie altceva, concret.';
  else if(slips.length) o.slip = slips[0];
  lines = keep.length ? keep : lines.slice(0, 1);
  if(o.user && !o.only){
    const k = lines.findIndex(l => l.toMe); if(k > 0) lines.unshift(lines.splice(k, 1)[0]);
    if(k < 0) why = `${u} a scris ultimul și nimeni nu i-a răspuns. Primul mesaj îi răspunde lui, la ce a spus.`;
  }
  // numele celui de dinainte, la începutul fiecărui mesaj, sună a scenetă
  let before = o.user ? un : pnorm(gName([...gc.msgs].reverse().find(m => m.role !== 'sys' && !m.err) || {}) || '').split(' ')[0];
  for(const l of lines){ const m = l.text.match(/^([\p{L}-]{3,}),\s+(?=\S)/u); if(m && before && (pnorm(m[1]) === before || pnorm(m[1]) === before.replace(/a$/, 'o'))){ const t = l.text.slice(m[0].length); if(t.length > 8) l.text = t[0].toLocaleUpperCase('ro') + t.slice(1); } before = pnorm(l.c.name).split(' ')[0]; }
  return {lines, why, echo};
}
async function gScene(g, gc, ms, o = {}){
  const x = o.x || {}, mentioned = (o.mentioned || []).filter(c => ms.includes(c)), all = gMembers(g), first = o.only ? [] : lgPick(g, o.user).filter(c => ms.includes(c)), cast0 = (setTimeout(() => ms.slice(0, 8).filter(c => !infOk(c)).slice(0, 3).forEach(infEnsure), 4000), 0), cast = sceneCast(g, gc, o.only && !ms.includes(o.only) ? [...ms, o.only] : ms, o.only ? [o.only, ...mentioned] : mentioned, first), T = gTone(g), last = [...gc.msgs].reverse().find(m => m.role !== 'sys' && !m.err);
  const user = o.user || (o.only && last && last.role === 'user' ? last.text : ''), n = o.only ? 1 : first.length > 1 && user ? Math.min(6, Math.max(T.max, first.length)) : o.n || (user ? x.bomb ? 5 : o.toAll ? Math.max(3, Math.min(5, T.max + 1)) : T.max : 4);
  const q = {...o, mentioned, user, n, worn:sceneWorn(gc, user, all.map(c => c.name)), x, fir:groupFir(gc, cast)}, sys = gSceneSys(g, gc, cast, all), hist = gTranscript(gc);
  let best = null, long = false;   // 17.58: un răspuns tăiat la lungime se cere din nou cu mai mult loc
  for(let i = 0; i < (o.session ? 1 : 2); i++){
    const meta = {}, out = await stream(sys, [{role:'user', parts:[...hist, gSceneTurn(g, gc, cast, q)], _cacheAt:hist.length - 1}], {max:long ? 3600 : x.task || user ? 2000 : 1500, signal:o.signal, cid:(o.only || cast[0]).id, tag:'grup', conv:true, cold:true, eco:false, meta, groupSession:o.session});
    let j = null; long = meta.stop === 'max_tokens'; try{ j = parseJSON(out); }catch(e){ if(i || o.session || !long) jErr(e, 'gScene'); } const r = j ? sceneLines(j, g, gc, cast, q) : {lines:[], why:long ? 'răspunsul a fost prea lung și s-a tăiat. Scrie replici mai scurte.' : 'n-ai răspuns cu JSON valid.'};
    if(r.lines.length && (!best || !r.why)) best = {...r, j, meta}; if(r.lines.length && !r.why) break; q.fix = r.why;
  }
  if(!best) return null;
  const find = v => cast.find(c => pnorm(c.name) === pnorm(v) || pnorm(c.name).split(' ')[0] === pnorm(String(v || '')).split(' ')[0]), j = best.j;
  if(user && g.lead !== false && !o.only) gRuleApply(gc, j.rule, j.unrule);
  if(!o.only){ const F = j.fir && typeof j.fir === 'object' && !best.echo ? j.fir : null, s = v => clipOne(v, 170).replace(/[.\s]+$/, ''); if(F && last && (F.subiect || F.lamurit || F.deschis)) gc.fir = {s:s(F.subiect), l:s(F.lamurit), d:s(F.deschis), at:Date.now(), after:last.id}; else delete gc.fir; }
  const reacts = (Array.isArray(j.reacts) ? j.reacts : []).map(r => ({c:find(r && r.name), do:'react', emoji:G_REACT.find(e => e.replace(/\uFE0F/g, '') === String(r && r.emoji || '').replace(/\uFE0F/g, '')), to:String(r && r.to || '')})).filter(r => r.c && r.emoji && !best.lines.some(l => l.c === r.c)).slice(0, 4);
  return {lines:best.lines, acts:[...best.lines.map(l => ({c:l.c, do:'reply', line:l})), ...reacts], dm:user && j.dm ? find(j.dm) : null, photo:null, sens:clipOne(j.sens, 200), why:best.why || q.slip || '', echo:best.echo || 0, meta:best.meta};
}
/* Raportul: ultimele replici și ce a înțeles aplicația la fiecare rundă. Se copiază pe telefon, nu pleacă nicăieri. */
function sceneReport(){
  const gc = gchat, h = t => new Date(t).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit', second:'2-digit'}); if(!gc) return;
  const via = {scena:'scenă', director:'drumul vechi', 'local-diversity':'local', checkpoint:'reluare'}, m = gc.msgs.filter(x => x.role !== 'sys' && x.text && !x.err).slice(-24).map(x => ({ts:x.ts || 0, t:`[${h(x.ts)}] ${gName(x)}: ${plain(x.text)}`})), l = (gc.scLog || []).map(x => ({ts:x.ts, t:`   ↳ ${via[x.via] || x.via}${x.sens ? ' · înțeles: ' + x.sens : ''}${x.adds.length ? ' · aduc: ' + x.adds.join(' | ') : ''}${x.fir ? ' · fir: ' + x.fir : ''}${x.why ? ' · respins: ' + x.why : ''}`}));
  const from = m.length ? m[0].ts : 0, txt = `GRUP ${APP_VER} · ${grp.name}\n` + lgRuns(grp).map(r => `evidență · ${r.t}: ${Object.entries(r.st).map(([id, x]) => `${(charById(id) || {}).name || '?'} ${LG_S[x.s]}`).join(', ') || 'încă nimeni'}\n`).join('') + [...m, ...l.filter(x => x.ts >= from)].sort((a, b) => a.ts - b.ts).map(x => x.t).join('\n');
  const p = navigator.clipboard?.writeText(txt); (p || Promise.reject(new Error('fără clipboard'))).then(() => toast('Raport copiat.', 2500), e => { jErr(e, 'sceneReport'); toast('Nu s-a putut copia.'); });
  return txt;
}
