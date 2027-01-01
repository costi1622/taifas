// Taifas — conversația și viața personajelor: ziua, amintiri, cadouri, stories, relații (parte din aplicație; se încarcă după app-grupuri.js)
/* ───────── CONVERSAȚIE ───────── */
async function openChat(id, push = true, tid, dir){
  whenIdle(() => { const cc = charById(id); if(cc && duoOn(cc)) duoKits(cc); else if(cc) kitEnsure(cc, {delay:0}); }, 5000);   // 14.4
  whenIdle(() => { const cc = charById(id); if(!cc || !duoOn(cc)) callFramePre(id); }, 15000, 180e3);   // 14.4: la duo nu (cadrul ar primi numele amândurora)   // 12.9: cadrul de apel, dinainte   // 9.92: partea gratuită a pachetului; 10.6 (C): doar când nu atingi ecranul, iar modelele de recunoaștere se încarcă abia când ceri o poză
  cur = charById(id); if(!cur) return;
  whenIdle(() => infEnsure(charById(id)), 9000);   // 17.57
  threadsOf(cur);
  tid = tid || cur.thread || 'main';
  if(!cur.threads.some(t => t.id === tid)) tid = cur.threads[0].id;
  cur.thread = tid;
  const prevChat = chat;
  chat = (live && live.c.id === id && (live.ch.tid || 'main') === tid) ? live.ch : await loadChat(cur, tid);
  if(prevChat && prevChat !== chat) idleJob(pruneUrls);   // 9.13.1: doar dacă s-au adunat foarte multe, și doar când telefonul e liber
  if(!chat.msgs.length && cur.greet) chat.msgs.push(greetMsg(cur));
  $('#chAv').outerHTML = avatarHTML(cur, 'av" id="chAv');
  $('#chName').textContent = cur.name;
  $('#chTag').innerHTML = statusLine();
  $('#chatBg').style.backgroundImage = ''; $('#chatBg').style.removeProperty('--portrait-ambient'); if($('#chatAmb')){ $('#chatAmb').style.removeProperty('--portrait-ambient'); delete $('#chatAmb').dataset.k; }
  if(cur.photo && !duoOn(cur) && ['clar', 'poza'].includes(cur.bg || 'clar')) $('#chatBg').dataset.bgk = cur.photoFull || photoNow(cur);
  applyLook(cur);
  renderScene();
  updateComposer(); duoToDraw();   // 14.3
  resetMsgWin(); markBusy(2200);   // 9.13.1: fără lucru de fundal cât se deschide
  const full0 = msgStart; msgStart = Math.max(msgStart, chat.msgs.length - 15); msgLight = msgStart > full0;   // 9.15: întâi doar ce încape pe ecran
  show('vChat', push, dir);
  if(cur.unread){ cur.unread = 0; saveChars(); }
  renderMsgs(true);
  hydrate($('#vChat'));
  window.TaifasCommunity?.visitUI(cur);
  // 9.15: după animație, restul ferestrei (până la 60 de mesaje) se adaugă deasupra; ce vezi rămâne pe loc
  if(msgStart > full0){ const ch0 = chat; afterShow(() => { msgLight = false; if(chat !== ch0 || $('#vChat').hidden || msgStart <= full0) return;
    const box = $('#msgs'), fromBottom = box.scrollHeight - box.scrollTop; msgStart = full0; renderMsgs(false, true); box.scrollTop = box.scrollHeight - fromBottom; }); }
  setBusyUI(!!(busy && live && live.ch === chat));
  $('#sugg').innerHTML = '';
  clearReply(); jumpCount = 0;
  if((cur.sched || []).some(x => x.at <= Date.now())) runDueSched(); else annCheck(cur).then(async done => { if(!done) done = await bdayCheck(cur); if(!done) maybeProactive(); });
  setTimeout(jrnSweep, 2500); chatSlim(cur, chat);   // 17.33
}
function tagLine(c){
  const ts = threadsOf(c);
  if(ts.length > 1){ const t = ts.find(x => x.id === (c.thread || 'main')); return '🧵 ' + (t ? t.title : ''); }
  return c.tag || '';
}
const ACCENTS = ['#ff4f9a', '#9b5cff', '#4f8cff', '#22c3a6', '#ffb020', '#ff6b4a', '#c08a5c', '#d8d0e0'];
function applyLook(c){
  const v = $('#vChat'), a = c.accent;
  if(a){
    v.style.setProperty('--acc', a);
    v.style.setProperty('--grad', `linear-gradient(135deg,${a},color-mix(in srgb,${a} 55%,#9b5cff))`);
    v.style.setProperty('--me', `color-mix(in srgb,${a} 30%,#1a1622)`);
  } else ['--acc', '--grad', '--me'].forEach(k => v.style.removeProperty(k));
  v.classList.toggle('bg-grad', c.bg === 'grad');
  v.classList.toggle('bg-clar', (c.bg || 'clar') === 'clar' && !!c.photo);
  v.classList.toggle('bg-none', c.bg === 'none');
}
// 8.10: cer viu: fundalul urmează ora și vremea reală din orașul personajului
function skyPhase(c, w){
  const d = charNow(c), m = d.getHours() * 60 + d.getMinutes(), sr = w && w.sr != null ? w.sr : 405, ss = w && w.ss != null ? w.ss : 1150;
  if(m < sr - 50 || m > ss + 55) return 'night';
  if(m < sr + 50) return 'dawn';
  if(m > ss) return 'dusk';
  if(m > ss - 75) return 'golden';
  return 'day';
}
function paintSky(c, w){
  const el = $('#chSky'); if(!el) return;
  if(S.sky === 'off' || !c){ el.hidden = true; return; }
  const code = w ? w.code : 1;
  const cond = [45, 48].includes(code) ? 'fog' : [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 ? 'rain' : code === 3 ? 'cloud' : code === 2 ? 'part' : 'clear';
  el.dataset.ph = skyPhase(c, w); el.dataset.cond = cond; el.hidden = false;
  const st = el.querySelector('.stars');
  if(!st.childElementCount) for(let i = 0; i < 3; i++){   // 17.61: trei grupuri de stele, nu 40 de straturi animate
    const b = document.createElement('b'); b.style.animationDelay = (-i * 1.2) + 's'; b.style.boxShadow = Array.from({length:13}, () => `${(Math.random() * 100).toFixed(1)}vw ${(Math.random() * 45).toFixed(1)}vh 0 ${(-Math.random() * .7).toFixed(1)}px #fff`).join(','); st.appendChild(b); }
}
function renderScene(){
  paintSky(cur, wxMem[cur.id] && wxMem[cur.id].w);
  weatherOf(cur).then(w => { if(cur && !$('#vChat').hidden){ paintSky(cur, w); if(!(busy && live && live.ch === chat)) $('#chTag').innerHTML = statusLine(); } }).catch(e => jErr(e,'renderScene'));
  setWeather(chat && chat.scene);
  if(!(chat && chat.scene)) weatherOf(cur).then(w => { if(w && w.fx && cur && !$('#vChat').hidden) setWeather(w.fx === 'rain' ? 'ploaie' : 'ninge'); }).catch(e => jErr(e,'renderScene'));
  const b = $('#sceneBar');
  b.hidden = !chat.scene;
  b.textContent = chat.scene ? '🎬 ' + chat.scene : '';
}
function editScene(){
  openSheet(`<h4>🎬 Scena</h4><p>Unde sunteți, când, ce se întâmplă. ${esc(cur.name)} ține cont de ea, iar pozele pornesc de aici.</p>
    <div class="pad"><textarea id="shTxt" placeholder="ex. Seara, într-o cafenea mică din centrul vechi, plouă afară.">${esc(chat.scene || '')}</textarea>
    <div class="btns"><button class="btn" id="shClr">Fără scenă</button><button class="btn pri" id="shOk">Aplică</button></div></div>`);
  const done = async t => { chat.scene = t; await saveChat(); renderScene(); closeSheet(); toast(t ? 'Scena e setată.' : 'Scena a fost scoasă.'); };
  $('#shOk').onclick = () => done($('#shTxt').value.trim());
  $('#shClr').onclick = () => done('');
}
const PRO_H = 8;
/* ⏰ mesaje programate: personajul promite că îți scrie la o oră; când o deschizi după ora aceea, mesajul e acolo, cu ora promisă */
function parseSched(raw){
  const [when, ...rest] = String(raw).split('|'), note = rest.join('|').trim();
  const w = when.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tm = w.match(/(\d{1,2})[:.](\d{2})/); if(!tm){ const q = vbCand(vbN(when), Date.now(), null); return q ? {at:q.at, note:note.slice(0, 160)} : null; }   // 17.68: și „peste 20 de minute”, „diseară”
  const hh = +tm[1], mi = +tm[2]; if(hh > 23 || mi > 59) return null;
  const d = new Date(); d.setSeconds(0, 0);
  const iso = w.match(/(\d{4})-(\d{2})-(\d{2})/);
  if(iso) d.setFullYear(+iso[1], +iso[2] - 1, +iso[3]);
  else if(/poimaine/.test(w)) d.setDate(d.getDate() + 2);
  else if(/maine/.test(w)) d.setDate(d.getDate() + 1);
  d.setHours(hh, mi, 0, 0);
  if(!iso && !/maine|azi/.test(w) && d.getTime() < Date.now()) d.setDate(d.getDate() + 1);   // doar ora: următoarea apariție
  const at = d.getTime();
  if(at < Date.now() - 60e3 || at > Date.now() + 14 * 864e5) return null;
  return {at, note: note.slice(0, 160)};
}
function addSched(c, ch, sc){
  c.sched = (c.sched || []).filter(x => Math.abs(x.at - sc.at) > 5 * 60e3 || x.tid !== (ch.tid || 'main'));
  const nid = uid();
  c.sched.push({id:nid, tid:ch.tid || 'main', at:sc.at, note:sc.note, made:Date.now()});
  c.sched.sort((a, b) => a.at - b.at);
  pushAt('s:' + nid, sc.at, c.name, '💬 Ți-a scris un mesaj', 'c:' + c.id);
  saveChars();
  toast(`⏰ ${c.name} îți scrie ${whenText(sc.at)}`, 3500);
}
function whenText(at){
  const d = new Date(at), t = fmtD({hour:'2-digit', minute:'2-digit'}, d);
  const k = dayKey(at), today = dayKey(Date.now()), tm = dayKey(Date.now() + 864e5);
  return (k === today ? 'azi' : k === tm ? 'mâine' : fmtD({weekday:'long', day:'numeric', month:'short'}, d)) + ' la ' + t;
}
let schedRun = false;
async function runDueSched(){
  if(schedRun || busy || !aiReady()) return;
  schedRun = true;
  try{
    await prewDeliver();   // 17.48: ce e scris din timp intră fără altă cerere
    for(const c of [...chars]){
      const due = (c.sched || []).filter(x => x.at <= Date.now());
      for(const x of due){
        if(busy) return;
        const own = !x.via, scoate = async () => { c.sched = (c.sched || []).filter(y => y !== x); await saveChars(); };
        if(!own || Date.now() - x.at > 3 * 864e5 || !threadsOf(c).some(t => t.id === x.tid)) await scoate();   // 17.68: o promisiune se scoate abia după ce s-a ținut
        if(Date.now() - x.at > 3 * 864e5) continue;                       // prea vechi: renunțăm
        if(!threadsOf(c).some(t => t.id === x.tid)) continue;
        if(own && x.poza && canAutoPhoto(c) && !(cur === c && chat && !$('#vChat').hidden) && Date.now() - x.at < 12 * 36e5) continue;   // poza promisă vine când ești în conversație
        if(own && !(x.try > 0) && vbSuna(x) && Date.now() - x.at < 10 * 60e3 && !document.hidden && !locked && !call && !inCallEl && c.callIn !== false){ await scoate(); const cs = cur === c && chat && (chat.tid || 'main') === x.tid ? chat : await loadChat(c, x.tid), ev = (cs.vb || []).find(y => y.id === x.vb); if(ev){ vbClose(c, cs, ev, 'ținut'); await saveChat(c, cs); } showIncoming(c, {video:/video/i.test(x.note), reason:x.note}); return; }   // 8.14: a promis că te sună: te sună
        const open = cur === c && chat && (chat.tid || 'main') === x.tid;
        const ch = open ? chat : await loadChat(c, x.tid);
        const u = S.userName.trim() || 'utilizatorul';
        const fr = x.via && charById(x.via.from);
        if(fr && x.via.kind === 'plot'){ await plotReveal(c, ch); if(!$('#vHome').hidden) renderHome(); continue; }   // 9.98 (10)
        if(fr && (x.via.kind === 'news' || x.via.kind === 'newsU')){   // 9.98 (9): a aflat vestea de la cealaltă
          const her = x.via.kind === 'news';
          await reply(null, {c, ch, pro:true, sched:true, via:x.via, note:`(Notă de regie, nu o menționa ca atare: ${her ? `${fr.name} (${relBetween(fr, c) || 'vă cunoașteți'}) ți-a spus vestea ei: ${x.via.t}. Scrie-i acum lui ${u} despre asta, în felul tău: te întrebi dacă știe și ce crede, spui ce simți tu (bucurie, grijă, poate o umbră de invidie sau de supărare, după cum e relația ta cu ${fr.name}).` : `Ai aflat de la ${fr.name} (${relBetween(fr, c) || 'vă cunoașteți'}) o veste mare despre ${u}: ${x.via.t}. Nu ți-a spus-o el direct. Scrie-i acum, în felul tău, după veste (bucurie, grijă, curiozitate); dacă sunteți apropiați, poți fi ușor înțepată că ai aflat de la altcineva, fără dramă. Dacă ți-a spus-o deja el în conversația voastră, doar reacționează la ce ai aflat în plus.`} Scrie din ce faci tu acum, firesc.)`});
          const lm = ch.msgs[ch.msgs.length - 1];
          if(lm && lm.role === 'ai' && !lm.err) socLogAdd(fr, c, `${c.name} i-a scris lui ${u} despre vestea ${her ? 'lui ' + fr.name : 'lui'}: „${plain(lm.text || '').slice(0, 110)}”`, 'news');
          if(!$('#vHome').hidden) renderHome();
          continue;
        }
        if(fr){   // 9.97: îi scrie pentru că i-a povestit cealaltă
          await reply(null, {c, ch, pro:true, sched:true, via:x.via, note:`(Notă de regie, nu o menționa ca atare: tocmai ai vorbit cu ${fr.name} (${relBetween(fr, c) || 'vă cunoașteți'}), care vorbește și ea cu ${u}. Ce ți-a povestit ea / de ce îi scrii acum: ${x.via.t || 'ți-a zis că ar fi bine să-i scrii'}.${x.via.said ? ` (Ce i-a spus ea lui ${u} despre asta: „${x.via.said}”.)` : ''} Scrie-i acum lui ${u}, în privat, firesc, în felul tău, din ce faci tu în momentul ăsta; e clar că ai aflat de la ${fr.name} și poți spune asta. Nu repeta cuvânt cu cuvânt ce a zis ea.)`});
          const lm = ch.msgs[ch.msgs.length - 1];
          if(lm && lm.role === 'ai' && !lm.err) socLogAdd(fr, c, `${c.name} i-a scris lui ${u} după ce a vorbit cu ${fr.name}: „${plain(lm.text || '').slice(0, 120)}”`, 'cross');
          if(!$('#vHome').hidden) renderHome();
          continue;
        }
        const lv = vbLaVreme(c, x, ch); if(lv === 'gata'){ await scoate(); await saveChat(c, ch); continue; }
        if(lv === 'amân'){ x.at = Date.now() + 80e3; x.amn = (x.amn || 0) + 1; await saveChars(); continue; }
        await vbTrimite(c, x, ch, at => reply(null, {c, ch, pro:true, sched:true, ...(ch.msgs.some(m => m.ts > at) ? {} : {at}), note:`(Notă de regie, nu o menționa ca atare: ${vbRegie(c, {...x, at}, ch)} Firesc, ca pe telefon, din ce faci tu în acest moment.)`}));
        if(!$('#vHome').hidden) renderHome();
      }
    }
  } finally { schedRun = false; }
}
function schedSheet(){
  const c = cur, list = (c.sched || []).filter(x => x.tid === (chat.tid || 'main'));
  const d = new Date(Date.now() + 864e5); d.setHours(7, 25, 0, 0);
  const def = new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  openSheet(`<h4>⏰ Mesaje programate de la ${esc(c.name)}</h4><div class="pad">
    ${list.length ? `<ul class="facts">${list.map(x => `<li><span><b>${esc(whenText(x.at))}</b>${x.note ? ' · ' + esc(x.note) : ''}</span><button data-sx="${x.id}" aria-label="Anulează">✕</button></li>`).join('')}</ul>` : `<p style="color:var(--tx3)">Nimic programat. Când ${esc(c.name)} îți promite că îți scrie, că revine sau că află ceva, apare aici singur.</p>`}${vbLista(c, chat)}
    <label style="margin-top:14px">Programează tu un mesaj</label>
    <input id="scAt" type="datetime-local" value="${def}">
    <input id="scNote" placeholder="Despre ce (opțional), ex: să-mi ureze bună dimineața" style="margin-top:8px">
    <div class="btns" style="margin-top:10px"><button class="btn pri" id="scAdd">Programează</button></div></div>`);
  $$('.sheet [data-vx]').forEach(b => b.onclick = async () => { const e = (chat.vb || []).find(x => x.id === b.dataset.vx); if(e) vbClose(c, chat, e, 'căzut'); await saveChat(); closeSheet(); toast('Scos.'); });
  $$('.sheet [data-sx]').forEach(b => b.onclick = async () => { const ev = (chat.vb || []).find(x => x.sid === b.dataset.sx); if(ev) ev.s = 'căzut'; c.sched = (c.sched || []).filter(x => x.id !== b.dataset.sx); pushCancel('s:' + b.dataset.sx); await saveChars(); closeSheet(); toast('Anulat.'); });
  $('#scAdd').onclick = async () => {
    const at = new Date($('#scAt').value).getTime();
    if(!at || at < Date.now()){ toast('Alege o oră din viitor.'); return; }
    addSched(c, chat, {at, note:$('#scNote').value.trim()}); closeSheet();
  };
}
/* ───────── 🗓️ ziua personajului ───────── */
const LIFE_E = {0:'☕', 1:'💼', 2:'😴'};
const tmin = t => { const [h, m] = String(t).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
// 8.10: ora locală a personajului (din orașul lui), ca programul, cerul și notele să meargă după ea
const charShift = c => c && c.geo && typeof c.geo.off === 'number' ? c.geo.off * 1000 + new Date().getTimezoneOffset() * 60000 : 0;
const charNow = c => new Date(Date.now() + charShift(c));
function charTimeNote(c){
  if(Math.abs(charShift(c)) < 36e5) return '';
  const d = charNow(c), h = d.getHours();
  return ` (la tine${c.geo && c.geo.name ? ', în ' + c.geo.name : ''}, e acum ${fmtD({weekday:'long'}, d)}, ora ${String(h).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}, ${h < 5 ? 'noaptea târziu' : h < 11 ? 'dimineața' : h < 14 ? 'la prânz' : h < 18 ? 'după-amiaza' : h < 22 ? 'seara' : 'noaptea'}; trăiești după ora ta, nu după a lui)`;
}
// 8.18: ceasul personajului pe Acasă, doar când fusul lui diferă de al tău
function clockTxt(c){
  const d = charNow(c), h = d.getHours();
  return (h >= 22 || h < 6 ? '🌙 ' : '🕒 ') + String(h).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function clockHTML(c, cls = 'clk', city = false){
  if(Math.abs(charShift(c)) < 30 * 60e3) return '';
  return `<span class="${cls}" data-clk="${c.id}"${city ? ' data-city="1"' : ''}>${esc(clockTxt(c) + (city && c.geo && c.geo.name ? ' · ' + c.geo.name : ''))}</span>`;
}
function tickClocks(){
  if(document.hidden || $('#vHome').hidden) return;
  $$('#vHome [data-clk]').forEach(el => { const c = charById(el.dataset.clk); if(c) el.textContent = clockTxt(c) + (el.dataset.city && c.geo && c.geo.name ? ' · ' + c.geo.name : ''); });
}
function lifeNow(c, ts = Date.now()){
  if(!c || !c.life || c.lifeOff) return null;
  const d = new Date(ts + charShift(c)), list = [0, 6].includes(d.getDay()) ? (c.life.we || c.life.wk) : c.life.wk;
  const n = d.getHours() * 60 + d.getMinutes();
  return (list || []).find(x => { const a = tmin(x.f), b = tmin(x.t); return a <= b ? (n >= a && n < b) : (n >= a || n < b); }) || null;
}
const lifeLines = list => (list || []).map(x => `${x.f}-${x.t} | ${x.w} | ${['liber', 'ocupat', 'doarme'][x.b] || 'liber'}`).join('\n');
function parseLife(txt){
  return String(txt || '').split('\n').map(l => { const m = l.match(/(\d{1,2}[:.]\d{2})\s*-\s*(\d{1,2}[:.]\d{2})\s*\|\s*([^|]+?)\s*(?:\|\s*(\S+))?\s*$/); if(!m) return null;
    const fx = t => t.replace('.', ':').padStart(5, '0'); return {f:fx(m[1]), t:fx(m[2]), w:m[3].trim().slice(0, 60), b:/doarm|somn/i.test(m[4] || '') ? 2 : /ocup/i.test(m[4] || '') ? 1 : 0}; }).filter(Boolean);
}
async function genLife(c){
  const out = await stream('Creezi rutine zilnice realiste pentru personaje. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Personaj: ${c.name}. ${c.tag ? 'Pe scurt: ' + c.tag + '. ' : ''}${c.persona ? 'Descriere: ' + c.persona.slice(0, 1200) : ''}
Scrie programul unei zile obișnuite de lucru și al unei zile de weekend pentru acest personaj, în română, acoperind toate cele 24 de ore, 6-10 intervale pe zi (inclusiv somnul). Fiecare interval: de la, până la (HH:MM), ce face (3-8 cuvinte, la persoana a III-a, fără nume, ex: „la cafeneaua de lângă birou”) și starea: liber, ocupat sau doarme.
Fără ghilimele în texte. JSON: {"lucru":[{"de":"07:00","pana":"08:00","ce":"…","stare":"liber"}],"weekend":[…]}`}], {max:2400, cid:c.id});
  const j = parseJSON(out);
  const conv = a => (Array.isArray(a) ? a : []).map(x => ({f:String(x.de || '').slice(0, 5), t:String(x.pana || '').slice(0, 5), w:String(x.ce || '').trim().slice(0, 60), b:/doarm|somn/i.test(x.stare) ? 2 : /ocup/i.test(x.stare) ? 1 : 0})).filter(x => /^\d{2}:\d{2}$/.test(x.f) && /^\d{2}:\d{2}$/.test(x.t) && x.w);
  const wk = conv(j.lucru), we = conv(j.weekend);
  if(wk.length < 3) throw new Error('Programul n-a ieșit bine. Mai încearcă.');
  c.life = {wk, we: we.length >= 3 ? we : wk}; delete c.lifeOff; await saveChars();
}
function drawLife(c){
  const box = $('#pfLife'); if(!box) return;
  if(!c.life){
    box.innerHTML = `<p style="color:var(--tx3);font-size:.88rem;margin:0 0 10px">${esc(c.name)} n-are încă un program al zilei. Cu el, știe ce face la fiecare oră (la muncă, acasă, doarme), iar sus în conversație apare ce face acum.</p><div class="btns"><button class="btn sm" id="lfGen">✨ Creează programul din descriere</button></div>`;
  } else {
    const now = lifeNow(c), d = new Date(), list = [0, 6].includes(d.getDay()) ? c.life.we : c.life.wk;
    box.innerHTML = `${c.lifeOff ? '<p class="lifenow" style="color:var(--tx3)">⏸ Programul e oprit.</p>' : now ? `<p class="lifenow">Acum: ${LIFE_E[now.b]} <b>${esc(now.w)}</b></p>` : ''}
      <div class="life">${(list || []).map(x => `<div class="lr${now === x ? ' now' : ''}"><time>${x.f} - ${x.t}</time><span>${LIFE_E[x.b]} ${esc(x.w)}</span></div>`).join('')}</div>
      <div class="btns jbtn"><button class="btn sm" id="lfEdit">✏️ Editează</button><button class="btn sm" id="lfGen">✨ Refă</button><button class="btn sm" id="lfOff">${c.lifeOff ? '▶ Pornește' : '⏸ Oprește'}</button></div>`;
    $('#lfOff').onclick = async () => { c.lifeOff = !c.lifeOff; await saveChars(); drawLife(c); };
    $('#lfEdit').onclick = () => {
      openSheet(`<h4>🗓️ Programul lui ${esc(c.name)}</h4><div class="pad"><p class="hint">Un rând pe interval: <b>07:00-09:00 | la muncă | ocupat</b> (stare: liber, ocupat sau doarme).</p>
        <label>Zi de lucru</label><textarea id="lfWk" rows="8">${esc(lifeLines(c.life.wk))}</textarea>
        <label style="margin-top:10px">Weekend</label><textarea id="lfWe" rows="8">${esc(lifeLines(c.life.we))}</textarea>
        <div class="btns" style="margin-top:10px"><button class="btn" data-close>Renunță</button><button class="btn pri" id="lfSave">Salvează</button></div></div>`);
      $('#lfSave').onclick = async () => { const wk = parseLife($('#lfWk').value), we = parseLife($('#lfWe').value); if(!wk.length){ toast('N-am înțeles niciun rând. Folosește formatul din exemplu.'); return; } c.life = {wk, we: we.length ? we : wk}; await saveChars(); closeSheet(); drawLife(c); };
    };
  }
  $('#lfGen').onclick = async () => { const b = $('#lfGen'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Creez…'; try{ await genLife(c); }catch(e){ toast(e.message, 3500); } drawLife(c); };
}

/* ───────── 💝 amintiri și aniversări ───────── */
function addMoment(c, t, kind, day = dayKey(Date.now())){
  c.moments = (c.moments || []).filter(x => !(x.day === day && x.t === t));
  c.moments.push({day, t, kind:kind || 'moment'}); c.moments.sort((a, b) => a.day < b.day ? 1 : -1); c.moments = c.moments.slice(0, 200);
  saveChars();
}
async function momentFromJournal(c, day, text){
  try{
    const out = (await stream('Extragi momente importante. Răspunzi scurt, în română.', [{role:'user', text:
      `Pagina de jurnal a lui ${c.name}:\n${text}\n\nScrie momentul cel mai memorabil al zilei într-o propoziție scurtă (max 14 cuvinte), la persoana a II-a plural, ca într-un album (ex: „Ați râs împreună de pățania cu pisica.”). Dacă ziua a fost banală, scrie doar: NIMIC`}], {max:80, cid:c.id, aux:true})).trim();
    const t = faraLiniute(plain(out)).replace(/^["„]|["”]$/g, '').trim();
    if(t && !/^nimic/i.test(t) && t.length > 8 && t.length < 160) addMoment(c, t, 'moment', day);
  }catch(e){jErr(e,'momentFromJournal');}
}
const ANN = [7, 30, 50, 100, 200, 365, 500, 730, 1000];
async function firstDay(c){
  if(c.first) return c.first;
  const ts = (await allChats(c)).flatMap(ch => ch.msgs.map(m => m.ts || 0)).filter(Boolean);
  c.first = ts.length ? Math.min(...ts) : (c.created || Date.now()); await saveChars(); return c.first;
}
const daysSince = ts => Math.round((new Date(dayKey(Date.now()) + 'T12:00') - new Date(dayKey(ts) + 'T12:00')) / 864e5);
async function annCheck(c){
  if(!c || busy) return false;
  const d = daysSince(await firstDay(c));
  if(!ANN.includes(d) || c.annDone === d) return false;
  if(!chat.msgs.some(m => m.role === 'user')) return false;
  c.annDone = d; await saveChars();
  const lbl = d === 365 ? 'un an' : d === 730 ? 'doi ani' : d + (d >= 20 ? ' de zile' : ' zile');
  addMoment(c, `🎉 ${lbl} de când vă știți`, 'ann');
  toast(`🎉 Azi se împlinesc ${lbl} cu ${c.name}!`, 4000); fxConfetti();
  if(S.pro !== 'on' || !aiReady()) return false;
  const u = S.userName.trim() || 'utilizatorul';
  reply(null, {pro:true, note:`(Notă de regie, nu o menționa ca atare: azi se împlinesc ${lbl} de când vorbiți tu și ${u}. Scrie-i tu primul și marchează asta în felul tău, cald și firesc, poate cu o amintire de-a voastră, fără să exagerezi.)`});
  return true;
}
/* 17.22: amintirile potrivite cu ce discutați acum: fapte care nu încap în fișă + mesaje vechi din conversația asta.
   Merg în nota turei (în afara cache-ului), deci nu rescriu istoricul. Se caută pe telefon, fără nicio cerere în plus. */
function memRecall(c, ch){
  const M = window.TaifasMemory, ms = ch.msgs || []; if(!M) return '';
  let i = ms.length - 1; while(i >= 0 && !(ms[i].role === 'user' && !ms[i].err)) i--;
  const lu = ms[i]; if(!lu || !lu.text) return '';
  const before = ms.slice(Math.max(0, i - 3), i).filter(m => m.text && !m.err).map(m => plain(stripMood(m.text)).slice(0, 300)), now = plain(lu.text).slice(0, 1200);
  const memo = sysMemo.get(ch), warm = memo && memo.from === ch._from && Date.now() - memo.last < 55 * 60e3 ? memo.text : '', sheet = new Set(M.sheet(c).map(f => f.t));
  const inPrompt = t => warm ? warm.includes(t) : sheet.has(t);
  // aflate sau schimbate de când e înghețată fișa: le știe din prima, nu după o oră
  const fresh = warm ? (c.facts || []).filter(f => M.live(f) && f.k !== 'lex' && sheet.has(f.t) && !warm.includes(f.t)).slice(-5) : [];
  // 17.36: ce i-am amintit deja de două ori în ultimele răspunsuri nu mai intră, dacă nu întrebi tu
  const pick = ch._pick && ch._pick.id === lu.id ? ch._pick : null; delete ch._pick;
  const asked = M.asks(now), said = new Map(); if(!asked) for(const m of ms.slice(-16)) for(const t of m.mem || []) said.set(t, (said.get(t) || 0) + 1);
  const dt = ts => ts ? fmtD({day:'numeric', month:'long', ...(new Date(ts).getFullYear() !== new Date().getFullYear() ? {year:'numeric'} : {})}, new Date(ts)) : 'mai demult', tired = t => (said.get(t) || 0) >= 2;
  const facts = [...fresh, ...[...(pick ? pick.facts : []), ...M.facts(c, now, before, t => inPrompt(t) || fresh.some(f => f.t === t) || tired(t), 4)].filter((f, k, a) => a.indexOf(f) === k).slice(0, 5)];
  const cards = [...(pick ? pick.cards : []), ...(pick && pick.cards.length ? [] : M.cards(epCards(ch), now, before).filter(x => !tired(dt(x.a) + ' · ' + x.t)))].slice(0, 4);
  const who = f => f.w != null && duoOn(c) ? `(doar ${duoNm(c, f.w)} știe asta) ` : '';
  const old = f => f.k === 'urm' && Date.now() - (f.ts || 0) > 21 * 864e5 ? ` (plan de acum ${gapText(Date.now() - f.ts)})` : '';
  const u = S.userName.trim() || 'utilizatorul', say = (m, n) => `${m.role === 'user' ? u : 'tu'}: „${plain(stripMood(stripReact(m.text))).replace(/\s+/g, ' ').trim().slice(0, n)}”`;
  const eps = M.episodes(ms, Math.min(ch._from || 0, i), now, before).filter(e => asked || !cards.some(x => ms[e.at].ts >= x.a && ms[e.at].ts <= x.b)).slice(0, cards.length ? 2 : 3).map(e => { const m = ms[e.at], nx = asked ? ms.slice(e.at + 1, e.at + 3).find(x => x.text && !x.err && x.role !== m.role && x.role !== 'sys') : null;
    return {d:dt(m.ts), t:say(m, 240) + (nx ? '; ' + say(nx, 160) : '')}; }).filter(e => !tired(e.d + ' · ' + e.t));
  ch._mem = [...facts.map(f => f.t), ...cards.map(x => dt(x.a) + ' · ' + x.t), ...eps.map(e => e.d + ' · ' + e.t)];
  let x = '';
  if(facts.length) x += ` (din ce știi despre ${u}: ${facts.map(f => who(f) + f.t + old(f) + (f.rep ? ` [nu mai e valabil: ${f.rep}]` : '')).join('; ')})`;
  if(cards.length) x += ` (din trecutul vostru: ${cards.map(x => dt(x.a) + ', ' + x.t).join(' | ')})`;
  if(eps.length) x += ` (îți amintești din conversațiile voastre mai vechi: ${eps.map(e => e.d + ', ' + e.t).join(' | ')})`;
  if(x) x += ' (folosește amintirile doar dacă se leagă firesc de ce spune acum; nu le enumera și nu spune că le-ai căutat)';
  if(asked) x += ` (te întreabă de ceva din trecut: răspunde după ce știi, după conversația de mai sus sau după amintiri; dacă nu apare nicăieri, recunoaște firesc că nu mai știi exact, nu inventa)`;
  return x;
}
// ce adaugă aplicația la mesajul tău (nu în promptul de sistem, ca să rămână în cache)
function turnExtras(c, ch, opts = {}){
  let x = '';
  const chat = ch;   // 7.8: conversația pentru care se scrie răspunsul (nu cea deschisă pe ecran)
  const freshTurn = !opts.pro && !opts.sched && !opts.cont;   // răspuns la un mesaj nou de-al tău
  x += cRulesNote(c);   // 9.74: regulile voastre, la fiecare tură
  delete ch._mem; if(freshTurn) try{ x += memRecall(c, ch); }catch(e){ console.warn('Memoria: căutarea', e); }   // 17.22
  const nou = talkNew(c);   // 17.35: stilul stă într-o singură notă (talkNote); aici rămân doar faptele
  // dacă ultimele răspunsuri s-au terminat toate cu întrebări, cerem explicit o pauză de la întrebări
  const ais = (chat && chat.msgs || []).filter(m => m.role === 'ai' && m.text && !m.err && !m.pending).slice(-3);
  const q = ais.filter(m => /\?\s*(\*[^*]*\*\s*)?$/.test(stripMood(m.text).trim())).length;
  if(!nou && ais.length >= 2 && q >= 2) x += ' (notă de stil: ultimele tale mesaje s-au încheiat cu întrebări; de data asta nu încheia cu o întrebare, spune ceva de-al tău, în afară de cazul în care trebuie să luați împreună o decizie din scenă)';
  // 7.7: după o pauză de peste 3 ore: întreabă de ce urma să i se întâmple + o întâmplare măruntă din ziua personajului
  const ms = (chat && chat.msgs || []).filter(m => !m.err && m.ts && !m.pending), li = ms.map(m => m.role).lastIndexOf('user');
  const gapNow = li > 0 ? ms[li].ts - ms[li - 1].ts : 0;
  const greu = freshTurn && /greu|ecou/.test(window.TaifasNatural.moment(ms));   // 17.69: la „a murit bunica” nu se amestecă noutăți, amintiri și aprecieri
  if(freshTurn && gapNow > 3 * 36e5 && !greu){
    const f = (c.facts || []).find(z => z.k === 'urm' && !z.asked && !z.off && Date.now() - (z.ts || 0) > 6 * 36e5 && Date.now() - (z.ts || 0) < 21 * 864e5 && !((vbCand(vbN(z.t), z.ts || 0, null) || {at:0}).at > Date.now()));   // 17.69: „sâmbătă are examen” nu se întreabă miercuri
    if(f){ f.asked = Date.now(); saveChars(); x += ` (îți amintești că urma să i se întâmple: „${f.t}”. Întreabă-l firesc cum a fost, dacă se potrivește cu ce-ți scrie acum)`; }
    if((!nou || Math.random() < .35) && !vbOpen(ch).length) x += ' (între timp, în ziua ta s-a întâmplat ceva mărunt, potrivit cu programul și viața ta; dacă se leagă, povestește-i scurt, din proprie inițiativă)';
  }
  // 7.7: lungime variabilă, ca într-un chat real
  const rnd = nou ? .5 : Math.random();
  if(rnd < .16 && !greu) x += ' (de data asta, dacă momentul o permite, răspunde foarte scurt, ca pe chat: câteva cuvinte, poate un emoji)';
  else if(rnd > .9) x += ' (de data asta, dacă ai ceva de spus, poți fi mai povestitor decât de obicei)';
  // 7.6: scena în desfășurare: personajul continuă de unde ați rămas, cu pasul următor mic
  x += firPlot(c, chat);
  { const fr = frameFresh(chat); if(fr) x += ` (cadrul notat: „${fr.t}”)`; }   // 10.1 (S2)
  // 6.7: întrebările din ultimul tău mesaj sunt numite explicit, ca personajul să nu le ocolească
  const lu = [...(chat && chat.msgs || [])].reverse().find(m => m.role === 'user' && m.text && !m.err);
  if(lu && freshTurn){ const qs = plain(lu.text).split(/(?<=[?])/).map(x => x.trim()).filter(x => x.endsWith('?') && x.length > 3).slice(-4);
    if(nou){ if(qs.length > 1) x += ` (${S.userName.trim() || 'el'} te-a întrebat mai multe: ${qs.map(q => '„' + q.slice(-160) + '”').join(' ')})`; }
    else if(qs.length) x += ` (${S.userName.trim() || 'el'} te-a întrebat: ${qs.map(q => '„' + q.slice(-160) + '”').join(' ')}; răspunde-i concret la ${qs.length > 1 ? 'fiecare' : 'ea'}, în felul tău)`; }
  if(!nou && modeOf(chat) === 'chat') x += ' (mod chat pe telefon: scrie doar mesajul, ca pe WhatsApp, fără acțiuni narate între asteriscuri)';   // 9.31
  x += charTimeNote(c);
  if(!opts.cont) x += giftExtras(c);
  const start = firRun(ch).filter(m => m.role === 'ai').length < 2;   // 17.47: știrile din viața ei intră la începutul discuției, nu în mijlocul subiectului tău
  if(start && !greu && !vbHot(ch)) x += socialExtras(c, opts);   // 17.68: întâi ce a rămas promis, apoi noutățile
  x += lifeExtras(c, opts, start) + (window.TaifasEv?.turnNote(c) || '');   // 17.64
  x += firLife(c, ch, lifeNow(c));   // 17.47: o dată pe discuție, nu la fiecare mesaj
  // „acum o săptămână / o lună / un an”: o amintire, o singură dată
  const ago = [[7, 'o săptămână'], [30, 'o lună'], [365, 'un an']];
  if(start && !greu) for(const [n, lbl] of ago){
    const day = dayKey(Date.now() - n * 864e5), mo = (c.moments || []).find(m => m.day === day && m.kind === 'moment' && !m.rc);
    if(mo){ mo.rc = 1; saveChars(); x += ` (acum ${lbl} ați trăit asta: „${mo.t}”. O poți aminti natural, doar dacă se potrivește.)`; break; }
  }
  const lk = !greu && feedCache.find(p => p.cid === c.id && p.liked && !p.likeNoted);
  if(lk){ lk.likeNoted = 1; saveFeed(); x += ` (${S.userName.trim() || 'el'} ți-a dat ❤️ la statusul „${lk.text.slice(0, 120)}”)`; }
  return x;
}
async function drawMem(c){
  const box = $('#pfMem'); if(!box) return;
  const f = await firstDay(c), d = daysSince(f), next = ANN.find(x => x > d);
  const nextDate = next ? fmtD({day:'numeric', month:'long'}, new Date(new Date(dayKey(f) + 'T12:00').getTime() + next * 864e5)) : '';
  const ms = c.moments || [], show = ms.slice(0, 8);
  const li = m => `<li>${esc(m.t)}<small>${fmtD({day:'numeric', month:'long', year:'numeric'}, new Date(m.day + 'T12:00'))}</small></li>`;
  box.innerHTML = `<button class="btn pri albtn" id="memAlbum">📖 Deschide albumul vostru</button><p class="annline">💞 <b>${d}</b> ${d === 1 ? 'zi' : 'zile'} împreună${next ? ` · următoarea aniversare: <b>${next === 365 ? 'un an' : next === 730 ? 'doi ani' : next + (next >= 20 ? ' de zile' : ' zile')}</b>, pe ${nextDate}` : ''}</p>
    ${show.length ? `<ul class="mems">${show.map(li).join('')}</ul>${ms.length > 8 ? '<div class="btns jbtn"><button class="btn sm" id="memAll">Vezi tot</button></div>' : ''}`
      : `<p style="color:var(--tx3);font-size:.88rem;margin:0">Albumul se umple singur: momentul fiecărei zile din jurnal, nivelurile relației, cadourile și aniversările.</p>`}`;
  $('#memAlbum').onclick = () => openAlbum(c);
  const all = $('#memAll'); if(all) all.onclick = () => openSheet(`<h4>💝 Amintiri cu ${esc(c.name)}</h4><div class="pad"><ul class="mems">${ms.map(li).join('')}</ul></div>`);
}

/* ───────── 🎁 cadouri ───────── */
const GIFTS = [['☕', 'o cafea'], ['🌹', 'trandafiri'], ['🍫', 'ciocolată'], ['📚', 'o carte'], ['🎬', 'bilete la film'], ['🍕', 'o pizza'], ['🧸', 'un ursuleț de pluș'], ['💐', 'un buchet de flori'], ['🎧', 'căști noi'], ['🍰', 'o prăjitură'], ['🌙', 'o seară în oraș'], ['✍️', 'altceva…']];
function giftSheet(){
  if(busy && live && live.ch === chat){ toast('Așteaptă răspunsul.'); return; }
  let pick = null;
  openSheet(`<h4>🎁 Un cadou pentru ${esc(cur.name)}</h4><div class="gifts">${GIFTS.map((g, k) => `<button data-g="${k}"><i>${g[0]}</i>${esc(g[1])}</button>`).join('')}</div>
    <div class="pad"><input id="gCustom" placeholder="Ce cadou? (ex: un colier, o plantă)" hidden maxlength="60"><textarea id="gNote" rows="2" placeholder="Un bilețel (opțional)" style="margin-top:8px"></textarea>
    <div class="btns" style="margin-top:10px"><button class="btn" data-close>Renunță</button><button class="btn pri" id="giftGo" disabled>Trimite</button></div></div>`);
  $$('.gifts [data-g]').forEach(b => b.onclick = () => { $$('.gifts button').forEach(x => x.classList.remove('on')); b.classList.add('on'); pick = GIFTS[+b.dataset.g]; $('#gCustom').hidden = pick[0] !== '✍️'; $('#giftGo').disabled = false; if(pick[0] === '✍️') $('#gCustom').focus(); });
  $('#giftGo').onclick = async () => {
    if(!pick) return;
    const n = pick[0] === '✍️' ? $('#gCustom').value.trim() : pick[1]; if(!n){ toast('Scrie ce cadou.'); return; }
    if(busy){ toast('Așteaptă să termine răspunsul.'); return; }
    const e = pick[0] === '✍️' ? '🎁' : pick[0], note = $('#gNote').value.trim(), c = cur;
    closeSheet();
    const um = {id:uid(), role:'user', text:note, gift:{e, n}, ts:Date.now()};
    chat.msgs.push(um);
    c.gifts = (c.gifts || []).concat({e, n, ts:Date.now()}).slice(-30); giftClassify(c, c.gifts[c.gifts.length - 1]);
    addMoment(c, `${e} I-ai dăruit ${n}`, 'gift'); lgLoad().then(() => { lgFact(c, `a primit de la ${S.userName.trim() || 'utilizator'} în dar: ${n}`); lgSave(); });   // 17.56
    fxBurst(e, 12);
    await saveChat(); renderMsgs(true);
    relBump(c, 5);
    await reply();
  };
}

/* ───────── 📱 statusuri (Noutăți) ───────── */
let feedCache = [], feedBusy = false; const feedTried = {};
async function loadFeed(){ feedCache = (await DB.get('feed')) || []; }
function saveFeed(){ feedCache = feedCache.filter(p => Date.now() - p.ts < 7 * 864e5 || p.keep).slice(0, 80); return DB.set('feed', feedCache).catch(e => jErr(e,'saveFeed')); }
function feedDot(){ const b = $('#btnHomeMore'); if(!b) return; const n = feedCache.some(p => !p.seen && charById(p.cid)); let d = b.querySelector('.ndot'); if(n && !d){ d = document.createElement('i'); d.className = 'ndot'; b.appendChild(d); } else if(!n && d) d.remove(); }
function renderFeed(){
  const box = $('#homeFeed');
  if(S.feed === 'off'){ box.innerHTML = `<div class="empty">Statusurile sunt oprite.<br><button class="btn sm" style="margin-top:12px" id="feedOnBtn">Pornește-le din Setări</button></div>`; $('#feedOnBtn').onclick = () => { openSettings(); openSetPanel('chat'); }; return; }
  const posts = feedCache.filter(p => charById(p.cid)).sort((a, b) => b.ts - a.ts);
  box.innerHTML = storyRowHTML() + `<div class="feedtop"><span>Ce fac personajele tale</span><button class="btn sm" id="feedRef">${feedBusy ? '<span class="spin"></span>' : '↻ Actualizează'}</button></div>`
    + (posts.length ? posts.map(p => { const c = charById(p.cid); return `<div class="post${p.seen ? '' : ' new'}" data-p="${p.id}">
      <div class="ph2">${avatarHTML(c)}<div><b>${esc(c.name)}</b><small>${p.story ? '📸 story · ' : ''}${when(p.ts)}${p.life ? ' · ' + esc(p.life) : ''}</small></div></div>
      <p>${esc(p.text)}</p>${p.img ? `<img class="pimg" data-k="${esc(p.img)}" data-view="${esc(p.img)}" alt="">` : ''}
      ${cmHTML(p) ? `<div class="pcms">${cmHTML(p)}</div>` : ''}
      <div class="pact"><button class="${p.liked ? 'on' : ''}" data-like>${p.liked ? '❤️' : '🤍'} Îmi place</button><button data-rep>💬 Răspunde</button></div></div>`; }).join('')
      : `<div class="empty">${feedBusy ? 'Personajele scriu primele statusuri…' : 'Încă nimic. Apasă „Actualizează” ca personajele cu care ai vorbit să posteze ce fac.'}</div>`);
  hydrate(box); bindStoryRow(box);
  $('#feedRef').onclick = () => feedRefresh(true);
  box.onclick = async e => {
    const v = e.target.closest('[data-view]'); if(v){ viewImg(v.dataset.view, [v.dataset.view]); return; }
    const pe = e.target.closest('.post'); if(!pe) return;
    const p = feedCache.find(x => x.id === pe.dataset.p); if(!p) return;
    if(e.target.closest('[data-like]')){ p.liked = !p.liked; if(p.liked){ delete p.likeNoted; relBump(charById(p.cid), 1); } await saveFeed(); renderFeed(); return; }
    if(e.target.closest('[data-rep]')){
      const c = charById(p.cid); await openChat(c.id);
      replyTo = {id:'st-' + p.id, name:c.name + ' · status', text:('📱 ' + p.text).slice(0, 140)};
      $('#rbName').textContent = '↩ Răspunzi la statusul lui ' + c.name; $('#rbTxt').textContent = replyTo.text; $('#replyBar').hidden = false; $('#inp').focus();
    }
  };
  // le marcăm văzute după ce le-ai avut pe ecran
  setTimeout(() => { let ch = false; feedCache.forEach(p => { if(!p.seen){ p.seen = 1; ch = true; } }); if(ch){ saveFeed(); feedDot(); } }, 2500);
  if(!feedBusy) feedRefresh(false);
}
// cel mult o postare la ~8 ore de personaj, doar pentru personajele cu care ai vorbit în ultimele 14 zile (max 4 odată)
async function feedRefresh(manual){
  if(feedBusy || S.feed === 'off' || !aiReady() || !manual && creditBad('a')) return;
  const h = new Date().getHours();
  const due = chars.filter(c => c.lastAt && Date.now() - c.lastAt < 14 * 864e5 && (manual || !(Date.now() - (feedTried[c.id] || 0) < 36e5)) && !laterHas('status', c.id))
    .filter(c => { const last = feedCache.filter(p => p.cid === c.id).sort((a, b) => b.ts - a.ts)[0]; return !last || Date.now() - last.ts > (manual ? 3 : 8) * 36e5; })
    .filter(c => { const lf = lifeNow(c); return manual || !(lf && lf.b === 2) && h >= 7; })
    .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 4);
  if(!due.length){ if(manual) toast('Nimic nou încă. Personajele postează cam de două ori pe zi.'); return; }
  feedBusy = true; if(homeTab === 'feed' && !$('#vHome').hidden) renderFeed();
  try{ for(const c of due){ feedTried[c.id] = Date.now(); try{ await makePost(c, !manual); }catch(e){ if(manual) toast(c.name + ': ' + e.message, 3500); } if(homeTab === 'feed' && !$('#vHome').hidden) renderFeed(); } }
  finally { feedBusy = false; if(homeTab === 'feed' && !$('#vHome').hidden) renderFeed(); feedDot(); }
}
async function makePost(c, bg){
  const u = S.userName.trim() || 'el', lf = lifeNow(c);
  const ch = await loadChat(c, c.thread || 'main');
  const recent = ch.msgs.filter(m => m.text && !m.err).slice(-6).map(m => spk(m, u, c.name) + ': ' + plain(stripMood(m.text)).slice(0, 200)).join('\n');
  const prev = feedCache.filter(p => p.cid === c.id).slice(-3).map(p => '- ' + p.text).join('\n');
  const wantPic = S.feed === 'poze' && canAutoPhoto(c);
  const SYS = `Ești ${c.name}. ${c.persona ? c.persona.slice(0, 900) : ''}`, TXT =
`${nowNote()}${charTimeNote(c)} ${lf ? '(După programul tău, acum: ' + lf.w + '.)' : ''}${(() => { const ev = (c.evOff ? [] : (c.ev || [])).find(e => e.d === dayKey(Date.now())) || evPast(c).find(e => daysSince(new Date(e.d + 'T12:00').getTime()) === 1); return ev ? ` (${evDayLabel(ev.d)} ai: ${ev.t}${ev.h ? ', la ' + ev.h : ''}; poți posta despre asta, dacă se potrivește cu ora)` : ''; })()}${charBdayToday(c) ? ' (Azi e ziua ta de naștere.)' : ''}
Postezi un status scurt pe rețeaua ta, ca pe Instagram sau WhatsApp: ce faci acum, ce gândești sau ce ți s-a întâmplat azi. 1-3 propoziții, la persoana I, natural, în română, poate cu un emoji. Nu te adresa direct lui ${u} și nu pomeni conversațiile voastre explicit (poate doar o aluzie subtilă).${prev ? '\nStatusurile tale recente (nu te repeta):\n' + prev : ''}${recent ? '\nCa să știi ce mai e nou, ultimele mesaje cu ' + u + ':\n' + recent : ''}
Răspunde STRICT cu JSON: {"text":"statusul"${wantPic ? ',"poza":"one English sentence: the photo attached to the status (framing, place, activity, ' + outfitAsk.replace(/"/g, "'") + ', light), no face description"' : ''}}`;
  const d = {wantPic, life:lf ? lf.w : ''};
  if(bg) return later('status', c.id, SYS, TXT, {max:350, tag:'statusuri'}, d);   // 8.19: din fundal, prin lot (−50%)
  return LATER.status(await stream(SYS, [{role:'user', text:TXT}], {max:350, cid:c.id, aux:true, tag:'statusuri'}), d, c.id);
}
LATER.status = async (out, d, cid) => {
  const c = charById(cid); if(!c) return;
  const wantPic = d.wantPic;
  const j = parseJSON(out);
  const text = faraLiniute(String(j.text || '').trim()).slice(0, 400);
  if(text.length < 5) throw new Error('statusul n-a ieșit');
  const p = {id:uid(), cid:c.id, ts:Date.now(), text, life:d.life || ''};
  if(wantPic && j.poza && rwFor()){
    try{
      const shot = String(j.poza).trim().replace(/[.\s]+$/, '');
      let {blob:b} = await soloAuto(c, shot, {tag:'statusuri', kind:'post', words:text, strict:true});   // 9.92: motorul unic
      try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'status');}
      p.img = await saveImg(b); p.scene = shot; addUsage(c.id, imgPrice(), 'img', null, 'statusuri');
    }catch(e){jErr(e,'status'); /* statusul pleacă și fără poză */ }
  }
  feedCache.push(p); await saveFeed();
  socialComments(p);
  if(homeTab === 'feed' && !$('#vHome').hidden) renderFeed(); feedDot();
};
/* ───────── 🎂 8.8: viața personajelor (agenda, zile de naștere) ───────── */
const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const mdOf = s => { const m = String(s || '').match(/(\d{1,2})-(\d{1,2})$/); return m ? m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0') : ''; };
const mdLabel = md => { const [m, d] = (md || '').split('-').map(Number); return m && d ? d + ' ' + LUNI[m - 1] : ''; };
const todayMd = () => dayKey(Date.now()).slice(5);
const userBdayToday = () => !!S.userBday && mdOf(S.userBday) === todayMd();
const charBdayToday = c => !!(c && c.bday) && c.bday === todayMd();
const evDayLabel = d => { const x = daysSince(new Date(d + 'T12:00').getTime()); return x === 0 ? 'azi' : x === 1 ? 'ieri' : x === -1 ? 'mâine' : x === -2 ? 'poimâine' : fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(d + 'T12:00')); };
const evFuture = c => (c.ev || []).filter(e => e.d >= dayKey(Date.now())).sort((a, b) => (a.d + (a.h || '')) < (b.d + (b.h || '')) ? -1 : 1);
const evPast = c => (c.ev || []).filter(e => e.d < dayKey(Date.now())).sort((a, b) => a.d < b.d ? 1 : -1);
function agendaFor(c){   // pentru promptul de sistem: date absolute, ca să nu se strice cache-ul la fiecare mesaj
  if(!c || c.evOff) return '';
  const fmtE = e => `- ${fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(e.d + 'T12:00'))}${e.h ? ', ' + e.h : ''}: ${e.t}`;
  const past = evPast(c).filter(e => daysSince(new Date(e.d + 'T12:00').getTime()) <= 10).slice(0, 4).reverse(), fut = evFuture(c).slice(0, 6);
  if(!c.bday && !past.length && !fut.length) return '';
  return `## Viața ta în zilele astea\n${c.bday ? 'Ziua ta de naștere: ' + mdLabel(c.bday) + '.\n' : ''}${past.length ? 'Ce ai avut deja:\n' + past.map(fmtE).join('\n') + '\n' : ''}${fut.length ? 'Ce urmează:\n' + fut.map(fmtE).join('\n') + '\n' : ''}Sunt lucruri reale din viața ta. Vorbești despre unul doar când se leagă de discuție sau când te întreabă; ce i-ai spus o dată știe, nu reiei. Nu le schimba datele, nu le înșira și nu le folosi ca motiv să închei discuția.`;
}
async function genEvents(c, bg){
  c.evTried = Date.now();
  const today = dayKey(Date.now()), zile = [];
  for(let i = 1; i <= 14; i++){ const d = new Date(Date.now() + i * 864e5); zile.push(dayKey(d.getTime()) + ' (' + fmtD({weekday:'long'}, d) + ')'); }
  const fut = evFuture(c).map(e => '- ' + e.d + ': ' + e.t).join('\n'), past = evPast(c).slice(0, 5).map(e => '- ' + e.d + ': ' + e.t).join('\n');
  const rut = c.life && !c.lifeOff ? (c.life.wk || []).map(x => x.f + '-' + x.t + ' ' + x.w).join('; ') : '';
  const SYS = 'Construiești viața unui personaj de poveste, realist și coerent. Răspunzi DOAR cu JSON valid.', TXT =
`Personaj: ${c.name}. ${c.tag ? 'Pe scurt: ' + c.tag + '. ' : ''}${c.city ? 'Locuiește în ' + c.city + '. ' : ''}${c.persona ? 'Descriere: ' + c.persona.slice(0, 1400) : ''}
${rut ? 'Programul obișnuit: ' + rut + '\n' : ''}Azi e ${today}. Zilele următoare: ${zile.join(', ')}.
${fut ? 'Are deja în plan (nu repeta):\n' + fut + '\n' : ''}${past ? 'A avut recent (poți continua firesc, cu urmări):\n' + past + '\n' : ''}
Scrie 3-5 lucruri care i se vor întâmpla în următoarele 14 zile, în română, cum ar avea un om real: mai ales lucruri mărunte (o cină cu o prietenă numită, dentistul, un concert, o ședință importantă, cumpărături pentru ceva anume, vizita părinților), cel mult unul mai mare (o excursie de weekend, un interviu, o petrecere). Potrivite cu cine e, cu jobul și orașul lui. Fiecare: ziua (AAAA-LL-ZZ, din lista de mai sus), ora (HH:MM sau gol), ce (5-14 cuvinte, concret, cu nume de oameni și locuri inventate, fără numele personajului).
${c.bday ? '' : 'Alege și ziua lui de naștere (LL-ZZ), potrivită cu descrierea dacă o pomenește, altfel una plauzibilă.\n'}Fără ghilimele în texte. JSON: {${c.bday ? '' : '"zi_nastere":"LL-ZZ",'}"evenimente":[{"zi":"AAAA-LL-ZZ","ora":"19:30","ce":"…","mare":false}]}`;
  const ok = zile.map(z => z.slice(0, 10));
  if(bg) return later('planuri', c.id, SYS, TXT, {max:900, tag:'fundal'}, {ok});   // 8.19: din fundal, prin lot
  return LATER.planuri(await stream(SYS, [{role:'user', text:TXT}], {max:900, cid:c.id, aux:true, tag:'fundal'}), {ok}, c.id);
}
LATER.planuri = async (out, d, cid) => {
  const c = charById(cid); if(!c) return;
  const j = parseJSON(out);
  if(!c.bday && /^\d{2}-\d{2}$/.test(String(j.zi_nastere || ''))) c.bday = j.zi_nastere;
  const ok = new Set(d.ok);
  const add = (Array.isArray(j.evenimente) ? j.evenimente : []).map(e => ({id:uid(), d:String(e.zi || '').slice(0, 10), h:/^\d{2}:\d{2}$/.test(String(e.ora || '')) ? e.ora : '', t:faraLiniute(String(e.ce || '').trim()).slice(0, 120), big:e.mare ? 1 : 0}))
    .filter(e => ok.has(e.d) && e.t.length > 4);
  if(!add.length) throw new Error('Planurile n-au ieșit. Mai încearcă.');
  c.ev = (c.ev || []).filter(e => daysSince(new Date(e.d + 'T12:00').getTime()) <= 30).concat(add).slice(-40);
  await saveChars();
}
let lifeSweepBusy = false;
async function lifeSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(lifeSweepBusy || !bgReady()) return;
  lifeSweepBusy = true;
  try{
    const due = chars.filter(c => !c.evOff && c.lastAt && Date.now() - c.lastAt < 14 * 864e5 && evFuture(c).filter(e => daysSince(new Date(e.d + 'T12:00').getTime()) < -1).length < 2 && Date.now() - (c.evTried || 0) > 20 * 36e5)
      .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 2);
    for(const c of due){ try{ await genEvents(c, true); }catch(e){jErr(e,'lifeSweep');} }
    if(S.social !== 'off') for(const c of chars.filter(x => x.lastAt && Date.now() - x.lastAt < 14 * 864e5).slice(0, 3)){ try{ await ensureCircle(c); }catch(e){jErr(e,'lifeSweep');} }
  } finally { lifeSweepBusy = false; }
}
// notele din mesajul tău, o singură dată fiecare (vezi turnExtras)
function lifeExtras(c, opts, start = true){
  if(!c) return '';
  let x = ''; const u = S.userName.trim() || 'el', yr = new Date().getFullYear(), today = dayKey(Date.now());
  if(userBdayToday() && c.ubd !== yr){ c.ubd = yr; x += ` (azi e ziua de naștere a lui ${u}! Dacă nu i-ai urat deja azi, începe cu o urare în felul tău, caldă și personală, nu de felicitare tipărită)`; }
  if(charBdayToday(c) && c.obd !== yr){ c.obd = yr; x += ` (azi e ziua TA de naștere; poți pomeni firesc ce faci de ziua ta sau cum te simți)`; }
  if(!c.evOff && start){
    const fresh = !opts.cont;
    const now = (c.ev || []).find(e => e.d === today && !e.pre);
    if(now && fresh){ now.pre = 1; x += ` (azi ai în plan: ${now.t}${now.h ? ', la ' + now.h : ''}; dacă se potrivește, pomenește-l firesc: emoții, pregătiri, sau cum a fost, dacă ora a trecut)`; }
    else {
      const was = evPast(c).find(e => !e.told && daysSince(new Date(e.d + 'T12:00').getTime()) <= 3);
      if(was && fresh){ was.told = 1; x += ` (${evDayLabel(was.d)} ai avut: ${was.t}. Încă nu i-ai povestit lui ${u}; când e momentul potrivit, povestește-i scurt cum a fost, cu 1-2 detalii concrete, coerente cu viața ta)`; }
    }
  }
  if(x) saveChars();
  return x;
}
async function bdayCheck(c){
  if(!c || busy) return false;
  const yr = new Date().getFullYear();
  if(charBdayToday(c) && c.bdShown !== yr){ c.bdShown = yr; await saveChars(); addMoment(c, `🎂 ${c.name} și-a serbat ziua`, 'ann'); toast(`🎂 ${c.name} își serbează azi ziua! Poate un cadou? 🎁`, 4500); fxConfetti(); }
  const lastM = chat.msgs[chat.msgs.length - 1];
  if(!userBdayToday() || c.ubd === yr || !chat.msgs.some(m => m.role === 'user') || (lastM && lastM.role === 'user') || S.pro !== 'on' || !aiReady()) return false;   // dacă tocmai i-ai scris, urarea vine în răspuns (lifeExtras)
  c.ubd = yr; await saveChars(); fxConfetti();
  const u = S.userName.trim() || 'utilizatorul';
  reply(null, {pro:true, note:`(Notă de regie, nu o menționa ca atare: azi e ziua de naștere a lui ${u}. Scrie-i tu primul și urează-i în felul tău, cald și personal, poate cu ceva ce știi despre el.)`});
  return true;
}
function drawAgenda(c){
  const box = $('#pfAgenda'); if(!box) return;
  const fut = evFuture(c), past = evPast(c).slice(0, 4);
  const li = (e, p) => `<li class="evi${e.big ? ' big' : ''}${p ? ' past' : ''}"><span><b>${esc(evDayLabel(e.d))}${e.h ? ' · ' + e.h : ''}</b>${esc(e.t)}</span><button class="x" data-evdel="${e.id}" aria-label="Șterge">✕</button></li>`;
  box.innerHTML = `<p class="bdline">🎂 Ziua de naștere: <b>${c.bday ? mdLabel(c.bday) : 'nestabilită'}</b> <button class="btn sm" id="evBday">${c.bday ? 'Schimbă' : 'Alege'}</button></p>
    ${c.evOff ? '<p class="lifenow" style="color:var(--tx3)">⏸ Agenda e oprită: nu-și mai face planuri noi.</p>' : ''}
    ${fut.length ? `<div class="evh">Ce urmează</div><ul class="evl">${fut.map(e => li(e)).join('')}</ul>` : `<p style="color:var(--tx3);font-size:.88rem;margin:6px 0">${esc(c.name)} n-are încă planuri. Cu agenda, are o viață care merge mai departe: îți spune ce urmează, are emoții înainte și îți povestește după.</p>`}
    ${past.length ? `<div class="evh">Ce a fost</div><ul class="evl">${past.map(e => li(e, 1)).join('')}</ul>` : ''}
    <div class="btns jbtn"><button class="btn sm" id="evAdd">＋ Adaugă</button><button class="btn sm" id="evGen">✨ Planuri noi</button><button class="btn sm" id="evOff">${c.evOff ? '▶ Pornește' : '⏸ Oprește'}</button></div>`;
  box.querySelectorAll('[data-evdel]').forEach(b => b.onclick = async () => { c.ev = (c.ev || []).filter(e => e.id !== b.dataset.evdel); await saveChars(); drawAgenda(c); });
  $('#evOff').onclick = async () => { c.evOff = !c.evOff; await saveChars(); drawAgenda(c); };
  $('#evGen').onclick = async () => { const b = $('#evGen'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Își face planuri…'; try{ await genEvents(c); }catch(e){ toast(e.message, 3500); } drawAgenda(c); };
  $('#evBday').onclick = () => {
    openSheet(`<h4>🎂 Ziua de naștere · ${esc(c.name)}</h4><div class="pad"><input type="date" id="evBd" value="${c.bday ? '2000-' + c.bday : ''}"><p class="hint">Anul nu contează. În ziua aceea primești o notă, iar personajul știe că e ziua lui.</p>
      <div class="btns" style="margin-top:10px"><button class="btn" data-close>Renunță</button><button class="btn pri" id="evBdOk">Salvează</button></div></div>`);
    $('#evBdOk').onclick = async () => { c.bday = mdOf($('#evBd').value); await saveChars(); closeSheet(); drawAgenda(c); };
  };
  $('#evAdd').onclick = () => {
    openSheet(`<h4>🗓️ Un plan pentru ${esc(c.name)}</h4><div class="pad"><label>Ce</label><input id="evT" maxlength="120" placeholder="ex. nunta verișoarei Ana, la Sinaia">
      <div class="cityrow" style="margin-top:8px"><input type="date" id="evD" value="${dayKey(Date.now() + 864e5)}"><input type="time" id="evH"></div>
      <p class="hint">Personajul îl ia ca pe un lucru din viața lui: îl pomenește înainte și îți povestește după.</p>
      <div class="btns" style="margin-top:10px"><button class="btn" data-close>Renunță</button><button class="btn pri" id="evOk">Adaugă</button></div></div>`);
    $('#evOk').onclick = async () => { const t = $('#evT').value.trim(), d = $('#evD').value; if(!t || !d){ toast('Scrie ce și alege ziua.'); return; } c.ev = (c.ev || []).concat({id:uid(), d, h:$('#evH').value || '', t:t.slice(0, 120), big:0}); await saveChars(); closeSheet(); drawAgenda(c); };
  };
}

/* ───────── 📸 8.8: stories (24 de ore) ───────── */
const storyLive = () => feedCache.filter(p => p.story && p.img && Date.now() - p.ts < 864e5 && charById(p.cid));
function storyRowHTML(){
  if(S.story === 'off') return '';
  const by = {}; for(const p of storyLive()) (by[p.cid] = by[p.cid] || []).push(p);
  const ids = Object.keys(by); if(!ids.length) return '';
  ids.sort((a, b) => (by[a].some(p => !p.sv) ? 0 : 1) - (by[b].some(p => !p.sv) ? 0 : 1) || Math.max(...by[b].map(p => p.ts)) - Math.max(...by[a].map(p => p.ts)));
  return `<div class="strow">${ids.map(id => { const c = charById(id), un = by[id].some(p => !p.sv);
    return `<button class="stc${un ? ' un' : ''}" data-story="${id}"><span class="str">${avatarHTML(c)}</span><small>${esc(c.name)}</small></button>`; }).join('')}</div>`;
}
function bindStoryRow(root){ root.querySelectorAll('[data-story]').forEach(b => b.onclick = e => { e.stopPropagation(); openStories(b.dataset.story); }); }
let stv = null;
function openStories(cid, custom){
  const all = custom || storyLive(), order = [...new Set(all.sort((a, b) => a.ts - b.ts).map(p => p.cid))];
  const un = order.filter(id => all.some(p => p.cid === id && !p.sv)), rest = order.filter(id => !un.includes(id));
  const q = custom ? [cid] : [cid, ...un.filter(id => id !== cid), ...rest.filter(id => id !== cid)];
  closeStories();
  const el = document.createElement('div'); el.id = 'storyV';
  el.innerHTML = `<div class="sbars"></div><div class="shead"></div><img class="simg" alt=""><div class="scap"></div><div class="stap l"></div><div class="stap r"></div>
    <div class="sfoot"><div class="sreact">${['❤️', '😂', '😮', '🔥'].map(e => `<button data-sr="${e}">${e}</button>`).join('')}</div><div class="sin"><input id="stInp" maxlength="500" autocomplete="off"><button id="stSend" aria-label="Trimite">➤</button></div></div>`;
  document.body.appendChild(el);
  stv = {el, q, ci:0, i:0, t0:0, el0:0, paused:false, raf:0, DUR:6000};
  const ps = () => (custom || storyLive()).filter(p => p.cid === stv.q[stv.ci]).sort((a, b) => a.ts - b.ts);
  const show = async () => {
    const list = ps(); if(!list.length) return next(1, true);
    const p = list[stv.i], c = charById(p.cid); p.sv = 1; p.seen = 1; saveFeed();
    el.querySelector('.sbars').innerHTML = list.map((_, k) => `<i><b style="width:${k < stv.i ? 100 : 0}%"></b></i>`).join('');
    el.querySelector('.shead').innerHTML = `${avatarHTML(c)}<span><b>${esc(c.name)}</b><small>${when(p.ts)}${p.life ? ' · ' + esc(p.life) : ''}</small></span><button class="x" data-sx aria-label="Închide">✕</button>`;
    el.querySelector('.scap').textContent = p.text || ''; el.querySelector('.scap').hidden = !p.text;
    let sc = el.querySelector('.scms'); if(!sc){ sc = document.createElement('div'); sc.className = 'scms'; el.appendChild(sc); }
    sc.innerHTML = cmHTML(p); hydrate(sc);
    $('#stInp').placeholder = 'Răspunde la story…';
    hydrate(el); const img = el.querySelector('.simg'); img.removeAttribute('src'); img.src = await imgUrl(p.img);
    stv.el0 = 0; stv.t0 = performance.now(); tick();
  };
  const tick = () => {
    cancelAnimationFrame(stv.raf);
    stv.raf = requestAnimationFrame(function f(now){
      if(!stv) return;
      if(stv.paused){ stv.t0 = now - stv.el0; stv.raf = requestAnimationFrame(f); return; }
      stv.el0 = now - stv.t0; const b = el.querySelectorAll('.sbars b')[stv.i]; if(b) b.style.width = Math.min(100, stv.el0 / stv.DUR * 100) + '%';
      if(stv.el0 >= stv.DUR) return next(1); stv.raf = requestAnimationFrame(f);
    });
  };
  const next = (d, skipChar) => {
    const list = ps();
    if(!skipChar && stv.i + d >= 0 && stv.i + d < list.length){ stv.i += d; return show(); }
    if(d < 0 && !skipChar && stv.i === 0 && stv.ci === 0){ stv.t0 = performance.now(); stv.el0 = 0; return; }
    stv.ci += d < 0 ? -1 : 1;
    if(stv.ci < 0 || stv.ci >= stv.q.length) return closeStories();
    stv.i = d < 0 ? Math.max(0, ps().length - 1) : 0; show();
  };
  let hold = 0, h0 = 0;
  el.querySelector('.stap.l').onclick = () => { if(Date.now() - h0 < 300) next(-1); };
  el.querySelector('.stap.r').onclick = () => { if(Date.now() - h0 < 300) next(1); };
  el.addEventListener('pointerdown', e => { if(e.target.closest('.sfoot,.shead')) return; h0 = Date.now(); hold = setTimeout(() => stv && (stv.paused = true), 220); });
  el.addEventListener('pointerup', () => { clearTimeout(hold); if(stv && stv.paused && document.activeElement !== $('#stInp')) setTimeout(() => stv && (stv.paused = false), 0); });
  let y0 = null; el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, {passive:true});
  el.addEventListener('touchend', e => { if(y0 !== null && e.changedTouches[0].clientY - y0 > 90 && !e.target.closest('.sfoot')) closeStories(); y0 = null; });
  el.addEventListener('click', e => { if(e.target.closest('[data-sx]')) closeStories(); });
  $('#stInp').onfocus = () => { stv.paused = true; }; $('#stInp').onblur = () => { setTimeout(() => { if(stv) stv.paused = false; }, 150); };
  const cur = () => ps()[stv.i];
  $('#stSend').onclick = () => { const t = $('#stInp').value.trim(); if(t) storyReply(cur(), t); };
  $('#stInp').onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); $('#stSend').click(); } };
  el.querySelectorAll('[data-sr]').forEach(b => b.onclick = () => { fxBurst(b.dataset.sr, 10); const p = cur(); setTimeout(() => storyReply(p, b.dataset.sr), 450); });
  show();
}
function closeStories(){ if(!stv) return; cancelAnimationFrame(stv.raf); stv.el.remove(); stv = null; feedDot(); if(!$('#vHome').hidden) renderHome(); const ab = $('#pfAvBtn'); if(ab && !$('#vProf').hidden && !storyLive().some(x => profId === x.cid && !x.sv)) ab.classList.remove('un'); }
async function storyReply(p, text){
  if(!p) return;
  const c = charById(p.cid); closeStories(); if(!c) return;
  await openChat(c.id);
  replyTo = {id:'st-' + p.id, name:c.name + ' · story', text:('📸 ' + (p.text || 'Story')).slice(0, 140), img:p.img, ctx:p.scene ? `(story-ul tău de ${when(p.ts)}; în poză: ${p.scene})` : '(story-ul tău)'};
  $('#rbName').textContent = '↩ Răspunzi la story · ' + c.name; $('#rbTxt').textContent = replyTo.text; $('#replyBar').hidden = false;
  $('#inp').value = text; autoSize(); updateComposer();
  if(!busy) send(); else toast('Mesajul te așteaptă în căsuță; trimite-l după ce termină ' + c.name + '.', 3500);
}
let storyBusy = false; const storyTried = {};
async function storySweep(manual){
  if(!manual) await idleGate();   // 11.7
  if(storyBusy || S.story === 'off' || !aiReady() || S.imgProv === 'none' || !manual && (creditBad('a') || creditBad('r'))) return;
  const due = chars.filter(c => { const h = charNow(c).getHours(); return manual || (h >= 9 && h < 23); }).filter(c => canAutoPhoto(c) && c.lastAt && Date.now() - c.lastAt < 7 * 864e5 && Date.now() - (storyTried[c.id] || 0) > 3 * 36e5)
    .filter(c => !feedCache.some(p => p.cid === c.id && p.story && Date.now() - p.ts < 20 * 36e5))
    .filter(c => { const st = feedCache.filter(p => p.cid === c.id && p.story).sort((a, b) => b.ts - a.ts).slice(0, 2); return !(st.length === 2 && st.every(p => !p.sv)); })   // 8.17: n-ai văzut ultimele 2? nu mai face altele până nu le vezi
    .filter(c => { const lf = lifeNow(c); return !(lf && lf.b === 2); })
    .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 3);
  if(!due.length){ if(manual) toast(chars.some(canAutoPhoto) ? 'Fiecare personaj postează cel mult un story pe zi.' : 'Stories au nevoie de poze: pornește „trimite poze” la personaj.'); return; }
  if(!rwFor()) return;
  storyBusy = true;
  const c = due[0]; storyTried[c.id] = Date.now();
  try{ await makeStory(c); if(!$('#vHome').hidden) renderHome(); feedDot(); }catch(e){ if(manual) toast(c.name + ': ' + e.message, 3500); }
  finally { storyBusy = false; }
}
async function makeStory(c){
  const u = S.userName.trim() || 'el', lf = lifeNow(c), today = dayKey(Date.now());
  const ev = (c.ev || []).find(e => e.d === today) || evPast(c).find(e => daysSince(new Date(e.d + 'T12:00').getTime()) === 1);
  let wx = null; try{ wx = await weatherOf(c); }catch(e){jErr(e,'makeStory');}
  const out = await stream(`Ești ${c.name}. ${c.persona ? c.persona.slice(0, 900) : ''}`, [{role:'user', text:
`${nowNote()}${charTimeNote(c)} ${lf ? '(După programul tău, acum: ' + lf.w + '.)' : ''}${ev ? ` (${evDayLabel(ev.d)} ai: ${ev.t}${ev.h ? ', la ' + ev.h : ''}.)` : ''}${wx ? ' (Vremea la tine: ' + wxLine(wx) + '.)' : ''}${charBdayToday(c) ? ' (Azi e ziua ta de naștere.)' : ''}
Postezi un story: o poză făcută chiar acum, din ce faci sau unde ești, ca pe Instagram. Alege un moment fotogenic și firesc din ziua ta${ev ? ' (poate legat de ce ai azi, dacă se potrivește cu ora)' : ''}. Textul de pe story e foarte scurt: 0-8 cuvinte, poate un emoji, în română, la persoana I, nu te adresezi lui ${u}.
Răspunde STRICT cu JSON: {"text":"textul de pe story (poate fi gol)","poza":"one English sentence: framing (selfie / mirror selfie / photo taken by a friend / scenery with you in it), exact place and what is around, your pose and what your hands do (empty hands unless the story is about an object; no cups or drinks unless the text is about them), ${outfitAsk.replace(/"/g, "'")}, light matching the time and weather; no face description"}`}], {max:300, cid:c.id, aux:true, tag:'stories'});
  const j = parseJSON(out), shot = giftDetail(c, String(j.poza || '').trim().replace(/[.\s]+$/, ''), null);
  if(shot.length < 10) throw new Error('story-ul n-a ieșit');
  let {blob:b} = await soloAuto(c, shot, {tag:'stories', kind:'story', words:String(j.text || ''), strict:true});   // 9.92: motorul unic
  try{ if(b.type === 'image/png') b = await toJpeg(b, 2048, .92); }catch(e){jErr(e,'makeStory');}
  const p = {id:uid(), cid:c.id, ts:Date.now(), text:faraLiniute(String(j.text || '').trim()).slice(0, 80), life:lf ? lf.w : '', img:await saveImg(b), scene:shot, story:1};
  addUsage(c.id, imgPrice(), 'img', null, 'stories');
  feedCache.push(p); await saveFeed();
  socialComments(p);
}
/* ───────── 📖 8.10: albumul vostru (cronologie ca un scrapbook) ───────── */
let albumEl = null;
function characterMedia(chats, posts, cid){
  const items = [];
  for(const thread of chats){
    for(const m of thread.msgs || []){
      if(m.role !== 'ai' || !m.img || m.err || m.pending || m.pendingImg) continue;
      const common = {poster:m.img, ts:m.ts || 0, tid:thread.tid || 'main', mid:m.id, m};
      items.push({...common, kind:'photo', key:m.img});
      for(const key of m.imgAlts || []) if(key && key !== m.img) items.push({...common, poster:key, kind:'photo', key, m:null});
      if(m.vid) items.push({...common, poster:m.vidPoster || m.img, kind:'video', key:m.vid});
    }
  }
  const chatPhotos = new Set(items.filter(it => it.kind === 'photo').map(it => it.key));
  for(const p of posts){
    if(p.cid === cid && p.img && !chatPhotos.has(p.img)) items.push({poster:p.img, key:p.img, kind:'photo', ts:p.ts || 0, ...(p.kept ? {kept:true} : {})});
  }
  items.sort((a,b) => b.ts - a.ts || Number(!!b.mid) - Number(!!a.mid) || Number(b.kind === 'video') - Number(a.kind === 'video'));
  const seen = new Set();
  return items.filter(item => {
    const key = item.kind + ':' + item.key;
    if(seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
async function characterAlbumChats(c){
  const known = threadsOf(c).map(t => chatKey(c.id, t.id)), base = chatKey(c.id, 'main');
  const stored = await DB.keys().catch(e => (jErr(e,'characterAlbumChats'),[]));
  const keys = new Set([...known, ...stored.filter(k => typeof k === 'string' && (k === base || k.startsWith(base + ':')))]);
  const rows = await Promise.all([...keys].map(async k => {
    const tid = k === base ? 'main' : k.slice(base.length + 1);
    const value = chat && cur?.id === c.id && (chat.tid || 'main') === tid ? chat : await DB.get(k).catch(e => (jErr(e,'characterAlbumChats'),null));
    return value ? {...value, tid} : null;
  }));
  return rows.filter(Boolean);
}
async function openCharacterAlbum(c){
  if(!c) return;
  showCharacterAlbum(c, characterMedia(await characterAlbumChats(c), albumPosts(c), c.id));
}
function openMessageMedia(c, ch, m, kind){
  if(!c || !ch || !m?.img) return;
  // 17.51: toate pozele conversației, în ordinea lor, ca să poți trece de la una la alta; Înapoi duce direct în conversație
  const items = characterMedia([{tid:ch.tid, msgs:ch.msgs || [m]}], [], c.id).reverse(), key = kind === 'video' ? m.vid : m.img;
  const item = items.find(x => x.kind === kind && x.key === key && x.mid === m.id) || items.find(x => x.kind === kind && x.key === key) || characterMedia([{tid:ch.tid, msgs:[m]}], [], c.id).find(x => x.kind === kind);
  if(item) showCharacterAlbum(c, items.includes(item) ? items : [item], item, true);
}
function showCharacterAlbum(c, items, initial, direct){
  closeAlbum();
  const root = document.createElement('div');
  albumEl = root;
  root.className = 'albumv mediaAlbum';
  root.innerHTML = `<header><button type="button" class="ib" data-alx aria-label="Închide albumul">‹</button><div><b>Album</b><small>${esc(c.name)}</small></div><button type="button" class="btn sm" data-moments>Amintiri</button></header>
    <nav aria-label="Tip de conținut"><button data-filter="all">Toate</button><button data-filter="photo">Fotografii</button><button data-filter="video">Clipuri</button></nav>
    <div class="mediaAlbumScroll"></div><section class="mediaPreview" hidden aria-label="Vizualizare media"></section>`;
  const grid = root.querySelector('.mediaAlbumScroll'), preview = root.querySelector('.mediaPreview');
  let selected = null, activeFilter = 'all';
  const render = (filter, append = false) => {
    activeFilter = filter;
    if(!append) grid.replaceChildren();
    grid.querySelector('[data-media-more]')?.remove();
    const matching = items.map((item, index) => ({item,index})).filter(({item}) => filter === 'all' || filter === item.kind);
    const offset = grid.querySelectorAll('[data-media]').length;
    const page = matching.slice(offset, offset + 48);
    root.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === filter)));
    grid.insertAdjacentHTML('beforeend', page.map(({item:it,index:i}) => `<button class="mediaTile" data-media="${i}" aria-label="${it.kind === 'video' ? 'Redă clipul' : 'Deschide fotografia'}">
      <img data-k="${esc(it.poster)}" data-t="g" alt="" loading="lazy">${it.kind === 'video' ? '<span aria-hidden="true">▶</span>' : ''}</button>`).join('') || (!offset ? '<p class="mediaEmpty">Aici vor apărea fotografiile și clipurile personajului.</p>' : ''));
    if(offset + page.length < matching.length) grid.insertAdjacentHTML('beforeend', '<button class="btn" data-media-more>Încarcă mai multe</button>');
    hydrate(grid);
  };
  const closePreview = () => { if(direct){ selected = null; closeAlbum(); return; } preview.hidden = true; preview.replaceChildren(); selected = null; };
  root.closePreview = () => { if(!selected || direct) return false; closePreview(); return true; };
  const near = (it, d) => { const L = items.filter(x => x.kind === 'photo'), i = L.indexOf(it); return i < 0 ? null : L[i + d] || null; };
  const showMedia = async (it, dir = 0) => {
    selected = it; const foto = it.kind === 'photo', L = foto ? items.filter(x => x.kind === 'photo') : [], clean = foto && dir && preview.classList.contains('curat');
    const heading = foto ? 'Fotografie' + (L.length > 1 ? `<small>${L.indexOf(it) + 1} din ${L.length}</small>` : '') : 'Clip';
    preview.classList.toggle('foto', foto); preview.classList.toggle('curat', !!clean);
    preview.innerHTML = `<header><button type="button" class="ib" data-prevback aria-label="${direct ? 'Înapoi la conversație' : 'Înapoi la album'}">‹</button><b>${heading}</b>${foto && it.mid && !direct ? '<button type="button" class="btn sm" data-origin>Vezi mesajul</button>' : ''}</header>
      <div class="mediaCanvas">${it.kind === 'video' ? '<video controls playsinline preload="metadata"></video>' : `<img data-k="${esc(it.key)}" alt="Fotografie">`}</div>
      <footer>${foto ? vzBar(c, it) : `${it.mid ? '<button type="button" class="btn" data-origin>Vezi mesajul</button>' : ''} <button type="button" class="btn" data-media-save>Salvează</button>`}
      ${it.m ? `<details><summary>Detalii</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%">${esc(it.kind === 'video' ? (vidInfo(it.m) || 'Fidelitate neverificată.') : [warnLine(it.m), photoDetails62(it.m), it.m.scene].filter(Boolean).join('\n') || 'Fără detalii de generare.')}</p>${photoReferenceThumbs(it.m)}</details>` : ''}</footer>`;
    preview.hidden = false;
    if(!dir) preview.querySelector('[data-prevback]').focus({preventScroll:true});
    if(foto){
      const stage = preview.querySelector('.mediaCanvas'), Z = pozaGest(stage, stage.querySelector('img'), {can:d => !!near(it, d), onSwipe:d => showMedia(near(it, d), d), onClose:closePreview, onTap:() => preview.classList.toggle('curat')});
      hydrate(preview); if(dir) Z.slide(dir); vzCompare(c, it, preview, Z);
      for(const d of [1, -1]){ const n = near(it, d); if(n) imgUrl(n.key).catch(e => jErr(e, 'showMedia')); }   // vecinele, gata de deschis
      return;
    }
    const video = preview.querySelector('video');
    const url = it.key.startsWith('u:') ? it.key.slice(2) : await imgUrl(it.key);
    if(selected !== it || !video.isConnected) return;
    if(url) video.src = url; else video.replaceWith(Object.assign(document.createElement('p'),{textContent:'Clipul nu mai este disponibil.'}));
  };
  const tools = vzTools(c, root);
  root.vzAdded = (m, src) => {   // 17.52: varianta nouă apare lângă cea din care a pornit
    const i = items.findIndex(x => x.kind === 'photo' && x.mid === m.id && x.key === src), old = items[i]; for(const x of items) if(x.mid === m.id && x.kind === 'photo') x.m = null;
    const it = {poster:m.img, key:m.img, kind:'photo', ts:m.ts || 0, tid:old?.tid || chat?.tid || 'main', mid:m.id, m}; items.splice(i < 0 ? items.length : direct ? i + 1 : i, 0, it); if(!direct) render(activeFilter);
    if(selected && selected.mid === m.id) showMedia(it, 1); };
  root.onclick = e => {
    const button = e.target.closest('button');
    if(!button) return;
    if(button.hasAttribute('data-alx')) closeAlbum();
    else if(button.hasAttribute('data-rep') && selected) tools.repair(selected).catch(x => jErr(x, 'repair'));
    else if(button.hasAttribute('data-alta') && selected) tools.other(selected).catch(x => jErr(x, 'other'));
    else if(button.hasAttribute('data-moments')) openAlbum(c);
    else if(button.dataset.filter) render(button.dataset.filter);
    else if(button.hasAttribute('data-media-more')) render(activeFilter, true);
    else if(button.hasAttribute('data-media')) showMedia(items[Number(button.dataset.media)]);
    else if(button.hasAttribute('data-prevback')) closePreview();
    else if(button.hasAttribute('data-media-save') && selected){
      if(selected.kind === 'video') vidSave(selected.key); else saveImage(selected.key);
    }else if(button.hasAttribute('data-kept-del') && selected?.kept){
      const k = selected.key;
      confirmSheet('Ștergi poza din album?', 'Șterge', async () => { c.keptPics = (c.keptPics || []).filter(p => p.k !== k); await saveChars(); await delPhotoIfUnused(c, k); openCharacterAlbum(c); });
    }else if(button.hasAttribute('data-origin') && selected?.mid){
      const {tid,mid} = selected; closeAlbum(); jumpTo(c.id, tid, mid);
    }
  };
  document.body.appendChild(root);
  render('all');
  if(initial) showMedia(initial);
}
async function openAlbum(c){
  if(!c) return;
  const chats = await allChats(c), days = {};
  const add = (day, it) => { (days[day] = days[day] || []).push(it); };
  const allM = chats.flatMap(ch => ch.msgs.filter(m => !m.err && !m.pending && m.ts));
  const first = allM.length ? Math.min(...allM.map(m => m.ts)) : (c.created || Date.now());
  const fm = allM.filter(m => m.text).sort((a, b) => a.ts - b.ts)[0];
  add(dayKey(first), {k:'start', ts:first, t:'Prima voastră conversație', q:fm ? plain(stripMood(fm.text)).slice(0, 120) : ''});
  for(const m of allM) if(m.img && m.role === 'ai') add(dayKey(m.ts), {k:'pic', ts:m.ts, img:m.img, loc:whereIn(m.where)});
  for(const p of feedCache.filter(p => p.cid === c.id)) add(dayKey(p.ts), p.img ? {k:'pic', ts:p.ts, img:p.img, loc:p.story ? '📸 story' : '📱 status', cap:p.text} : {k:'post', ts:p.ts, t:p.text});
  for(const mo of c.moments || []) add(mo.day, {k:mo.kind || 'moment', ts:new Date(mo.day + 'T12:00').getTime(), t:mo.t});
  for(const j of c.journal || []) add(j.day, {k:'jrn', ts:new Date(j.day + 'T20:00').getTime(), t:j.text});
  for(const g of c.gifts || []) if(!(c.moments || []).some(mo => mo.kind === 'gift' && mo.day === dayKey(g.ts))) add(dayKey(g.ts), {k:'gift', ts:g.ts, t:`${g.e} I-ai dăruit ${g.n}`});
  for(const e of evPast(c)) add(e.d, {k:'ev', ts:new Date(e.d + 'T12:00').getTime(), t:`🗓️ ${c.name}: ${e.t}`});
  const keys = Object.keys(days).sort((a, b) => a < b ? 1 : -1);
  const picsN = keys.reduce((n, d) => n + days[d].filter(x => x.k === 'pic').length, 0), momN = (c.moments || []).length, dz = daysSince(first);
  const rot = s => ((s.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % 7) - 3) * .9;
  let html = '', lastMonth = '';
  for(const d of keys){
    const mo = fmtD({month:'long', year:'numeric'}, new Date(d + 'T12:00'));
    if(mo !== lastMonth){ html += `<div class="almon">${esc(mo)}</div>`; lastMonth = mo; }
    const it = days[d].sort((a, b) => a.ts - b.ts), pics = it.filter(x => x.k === 'pic'), rest = it.filter(x => x.k !== 'pic');
    html += `<div class="alday"><div class="aldate"><b>${new Date(d + 'T12:00').getDate()}</b><small>${fmtD({weekday:'short'}, new Date(d + 'T12:00'))}</small></div><div class="albody">`;
    for(const x of rest){
      if(x.k === 'start') html += `<div class="alnote start"><b>💫 ${esc(x.t)}</b>${x.q ? `<q>${esc(x.q)}</q>` : ''}</div>`;
      else if(x.k === 'jrn') html += `<div class="alnote jrn"><b>📔 Din jurnalul lui ${esc(c.name)}</b><p>${esc(x.t.slice(0, 220))}${x.t.length > 220 ? '…' : ''}</p></div>`;
      else if(x.k === 'post') html += `<div class="alnote post">📱 ${esc(x.t)}</div>`;
      else html += `<div class="alnote ${esc(x.k)}">${esc(x.t)}</div>`;
    }
    if(pics.length) html += `<div class="alpics n${Math.min(pics.length, 4)}">${pics.slice(0, 6).map(x => `<figure style="--r:${rot(x.img)}deg" data-view="${esc(x.img)}"><img data-k="${esc(x.img)}" alt="" loading="lazy">${x.loc || x.cap ? `<figcaption>${esc(x.cap || x.loc)}</figcaption>` : ''}</figure>`).join('')}${pics.length > 6 ? `<span class="almore">+${pics.length - 6}</span>` : ''}</div>`;
    html += `</div></div>`;
  }
  closeAlbum();
  albumEl = document.createElement('div'); albumEl.className = 'albumv';
  albumEl.innerHTML = `<header><button class="ib" data-alx aria-label="Închide">✕</button><div><b>📖 Albumul vostru</b><small>${esc(c.name)} · ${dz} ${dz === 1 ? 'zi' : 'zile'} împreună · ${picsN} ${picsN === 1 ? 'poză' : 'poze'} · ${momN} ${momN === 1 ? 'moment' : 'momente'}</small></div></header>
    <div class="alscroll"><div class="alcover">${c.photo ? `<img data-k="${esc(c.photo)}" alt="">` : ''}<span><b>${esc(S.userName.trim() || 'Tu')} & ${esc(c.name)}</b><small>din ${fmtD({day:'numeric', month:'long', year:'numeric'}, new Date(first))}</small></span></div>${html}<div class="alend">— va urma —</div></div>`;
  document.body.appendChild(albumEl); hydrate(albumEl);
  const allPics = [...albumEl.querySelectorAll('[data-view]')].map(x => x.dataset.view);
  albumEl.onclick = e => { if(e.target.closest('[data-alx]')){ closeAlbum(); return; } const v = e.target.closest('[data-view]'); if(v) viewImg(v.dataset.view, allPics); };
}
function closeAlbum(){ if(!albumEl) return; const a = albumEl; albumEl = null; a.closePreview?.(); a.classList.add('out'); setTimeout(() => a.remove(), 250); }
/* ───────── 👯 8.10: personajele se cunosc între ele ───────── */
const pairKey = (a, b) => [a, b].sort().join('|');
const relBetween = (a, b) => (S.socRel || {})[pairKey(a.id, b.id)] || '';
function circleOf(c){
  if(S.social === 'off' || !c) return [];
  return chars.filter(o => o.id !== c.id && relBetween(c, o)).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 6);
}
async function ensureCircle(c){
  if(S.social === 'off' || !aiReady()) return;
  const others = chars.filter(o => o.id !== c.id && o.lastAt && Date.now() - o.lastAt < 30 * 864e5).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 6);
  const miss = others.filter(o => !relBetween(c, o)); if(!miss.length) return;
  if(Date.now() - (c.socTried || 0) < 20 * 36e5) return;
  c.socTried = Date.now();
  const d = o => `${o.name}${o.tag ? ' (' + o.tag + ')' : ''}${o.city ? ', locuiește în ' + o.city : ''}`;
  await later('cerc', c.id, 'Construiești legăturile dintre personajele unei povești, realist. Răspunzi DOAR cu JSON valid.',
`Personajul principal: ${d(c)}.${c.persona ? ' Pe scurt: ' + c.persona.slice(0, 400) : ''}
Alte personaje: ${miss.map(d).join('; ')}.
Pentru fiecare dintre ele, inventează cum se cunosc cu ${c.name}: 2-7 cuvinte, la plural, valabil în ambele sensuri (ex. „prietene din liceu”, „vecini de bloc”, „s-au cunoscut online, pe un grup de fotografie”, „foste colege de serviciu”). Plauzibil cu orașele lor (dacă sunt în țări diferite, s-au cunoscut online sau într-o călătorie). Fără relații romantice între ei. Fără ghilimele în texte.
JSON: {${miss.map(o => '"' + o.name.replace(/"/g, '') + '":"…"').join(',')}}`, {max:300, tag:'fundal'}, {miss:miss.map(o => o.id)});
}
LATER.cerc = async (out, d, cid) => {
  const c = charById(cid); if(!c) return;
  const miss = d.miss.map(charById).filter(Boolean);
  const j = parseJSON(out); S.socRel = S.socRel || {};
  for(const o of miss){ const t = faraLiniute(String(j[o.name] || '').trim()).slice(0, 80); if(t.length > 3) S.socRel[pairKey(c.id, o.id)] = t; }
  saveSettings();
}
function circleFor(c){   // pentru promptul de sistem (se schimbă rar, deci nu strică cache-ul)
  const list = circleOf(c); if(!list.length) return '';
  const u = S.userName.trim() || 'el';
  // 9.97: pentru fiecare, și ce s-a întâmplat recent între voi (văzut la fel de amândouă), ca să vorbească despre ele cu detalii reale
  const day = ts => fmtD({weekday:'short', day:'numeric', month:'short'}, new Date(ts));
  const lines = list.map(o => { const nw = socNowOf(c, o), lg = socLogOf(c, o).slice(-3);
    return `- ${o.name}${o.tag ? ' (' + o.tag + ')' : ''}: ${relBetween(c, o)}${nw ? '; acum: ' + nw.t + ' (' + G_RELN[String(nw.s)].toLowerCase() + ')' : ''}${lg.length ? '\n  Recent între voi: ' + lg.map(e => `(${day(e.ts)}) ${e.t}`).join(' · ') : ''}`; }).join('\n');
  const cross = S.cross !== 'off';
  return `## Oameni pe care îi cunoști
${lines}
${u} îi cunoaște și el. Sunt oameni reali din viața ta: când îi pomenești, vorbește despre ei cu detalii concrete (ce au făcut, ce ți-au zis, ce simți tu față de ei), cu părerile tale, glumele voastre, mici tachinări sau tensiuni, după cum e relația voastră. Ce scrie la „Recent între voi” chiar s-a întâmplat și ține minte la fel și cealaltă; nu-l contrazice și nu inventa evenimente mari în afara lui (detaliile mici, de zi cu zi, sunt în regulă). Îi pomenești când vine vorba sau când are sens, nu în fiecare mesaj. Nu știi ce vorbește ${u} cu ei între patru ochi, în afară de ce ți-au povestit ei (mai sus).${cross ? `
- Dacă îi spui lui ${u} că una dintre aceste persoane o să-i scrie (ai vorbit cu ea, i-ai povestit ceva, vrea să-l cunoască mai bine, are ceva să-i zică), ea chiar îi va scrie în privat: adaugă la final, pe un rând separat, [îi scrie: Nume | ce i-ai povestit tu ei sau de ce îi scrie | acum sau ZIUA HH:MM]. Doar dacă ai spus asta în mesaj și doar rar.
- Dacă una dintre ele e chiar lângă tine acum (sunteți împreună, după scenă și după ce i-ai spus lui ${u}) și e firesc să intervină (el o salută sau o întreabă ceva, ea vrea să zică ceva), adaugă la final, pe un rând separat, [intră: Nume]: ea scrie atunci singură un mesaj scurt în conversația voastră. Rar, doar când are sens.${S.news !== 'off' ? `
- Dacă în mesajul ăsta îi spui lui ${u} o veste mare din viața TA (un job nou, o despărțire, o mutare, o reușită sau o pierdere importantă), adaugă la final, pe un rând separat, [vestea mea: pe scurt]. Dacă EL tocmai ți-a spus o veste mare despre viața lui, adaugă [vestea lui: pe scurt]. Cei apropiați de tine vor afla de la tine, firesc. Doar pentru vești chiar mari.` : ''}` : ''}${plotFor(c)}`;
}
// 9.97: ce s-a întâmplat între două personaje: aceeași listă, văzută de amândouă
const socLogOf = (a, b) => (S.socLog || {})[pairKey(a.id, b.id)] || [];
function socLogAdd(a, b, t, k){
  if(!a || !b || a.id === b.id || !t) return;
  S.socLog = S.socLog || {}; const key = pairKey(a.id, b.id);
  S.socLog[key] = (S.socLog[key] || []).concat({ts:Date.now(), t:faraLiniute(String(t)).replace(/\s+/g, ' ').trim().slice(0, 240), ...(k ? {k} : {})}).slice(-8);
  saveSettings();
}
function socFind(c, name){
  const a = pnorm(name || ''), f = a.split(' ')[0]; if(!a) return null;
  const list = circleOf(c);
  return list.find(o => pnorm(o.name) === a) || list.find(o => pnorm(o.name).split(' ')[0] === f) || null;
}
const spk = (m, u, n) => m.role === 'user' ? u : m.guest ? ((charById(m.guest) || {}).name || n) : n;   // 9.97: cine a scris (și cine a intrat în conversație)
/* 9.97 (1): „Maria o să-ți scrie” → Maria chiar îți scrie, în chatul ei, știind ce i-a povestit cealaltă */
function crossTags(c, ch, full, m){
  if(S.social === 'off' || S.cross === 'off') return 0;
  const u = S.userName.trim() || 'el'; let n = 0;
  for(const x of String(full || '').matchAll(CROSS_RE)){
    const [nm, what = '', when = ''] = x[1].split('|').map(z => z.trim());
    const o = socFind(c, nm); if(!o) continue;
    if((o.sched || []).some(y => y.via && y.via.from === c.id && y.at > Date.now() - 2 * 60e3)) continue;   // e deja pe drum
    const d = dayKey(Date.now()); if(!S.crossDay || S.crossDay.d !== d) S.crossDay = {d, n:0};
    if(S.crossDay.n >= 4) continue;   // cel mult 4 pe zi
    S.crossDay.n++;
    let at = 0;
    if(when && !/^(acum|imediat|cur[âa]nd|acu[sș]|azi)$/i.test(when)){ const sc = parseSched(when); if(sc) at = sc.at; }
    if(!at) at = Date.now() + (S.typeReal === 'off' ? 3e3 : (90 + Math.random() * 210) * 1e3);   // ca un om: după un minut-două
    const said = plain(stripMood(stripReact(full))).replace(/\s+/g, ' ').trim().slice(0, 300);
    const nid = uid();
    o.sched = (o.sched || []).concat({id:nid, tid:o.thread || 'main', at, note:what.slice(0, 160), made:Date.now(), via:{from:c.id, t:what.slice(0, 200), said}}).sort((a, b) => a.at - b.at);
    pushAt('s:' + nid, at, o.name, '💬 Ți-a scris un mesaj', 'c:' + o.id);
    socLogAdd(c, o, `${c.name} a vorbit cu ${o.name} despre ${u}${what ? ': ' + what : ''}`, 'cross');
    if(m) m.cross = o.id;
    toast(at - Date.now() < 15 * 60e3 ? `💬 ${o.name} o să-ți scrie` : `⏰ ${o.name} îți scrie ${whenText(at)}`, 3500);
    n++;
  }
  if(n) saveChars();
  return n;
}
// 9.97 / 9.98: fișa scurtă a celei care intră (în chat sau pe apel): persona, relația cu prima, cu tine, ce știe despre tine
function guestSys(c, o){
  const u = S.userName.trim() || 'el', nw = socNowOf(c, o), lg = socLogOf(c, o).filter(e => e.k !== 'plot' || plotFor(o)).slice(-3).map(e => '- ' + e.t).join('\n');
  const facts = window.TaifasMemory.top(o, 8).map(f => '- ' + f.t).join('\n');
  return [`Ești ${o.name}. ${o.persona || ''}`.trim(), o.speech && `Cum vorbești: ${o.speech}`,
    `Pe ${c.name} o cunoști: ${relBetween(c, o) || 'vă cunoașteți bine'}${nw ? '; acum: ' + nw.t : ''}.`,
    `Relația ta cu ${u}: ${relOf(o).name}.`, facts && `Ce știi tu despre ${u}:\n${facts}`, lg && `Ce s-a întâmplat recent între tine și ${c.name}:\n${lg}`,
    plotFor(o).trim(),
    'Rămâi în personaj; nu spui că ești un AI. Scrii în română, natural, ca într-un chat, fără liniuțe de dialog.'].filter(Boolean).join('\n\n');
}
/* 9.97 (3): cine e lângă ea intră în conversația voastră, cu vocea, memoria și relațiile ei */
async function guestJoin(c, ch, name, after){
  if(S.social === 'off' || S.cross === 'off' || !aiReady()) return null;
  const o = socFind(c, name); if(!o || o.id === c.id) return null;
  const last = ch.msgs.filter(x => x.guest).pop();
  if(last && last.guest === o.id && Date.now() - (last.ts || 0) < 60e3) return null;   // tocmai a scris
  const u = S.userName.trim() || 'el', clean = t => plain(stripMood(stripReact(String(t || '')))).replace(/\s+/g, ' ').trim();
  const recent = ch.msgs.filter(x => x.text && !x.err && !x.pending).slice(-10).map(x => spk(x, u, c.name) + ': ' + clean(x.text).slice(0, 400)).join('\n');
  const sys = guestSys(c, o);
  const prompt = `Ești chiar acum lângă ${c.name}, care vorbește pe chat cu ${u}. Ultimele mesaje din conversația lor:\n${recent}\n\nIntri și tu în conversație, în același chat: scrie UN mesaj scurt (1-3 propoziții), în stilul tău, către ${u} sau către amândoi. Reacționează la ce s-a zis acum, cu personalitatea ta și cu ce simți față de ${c.name} și față de ${u}. Nu repeta ce a zis ${c.name}. Fără nume în față, fără etichete între paranteze pătrate.`;
  const out = await stream(sys, [{role:'user', text:prompt}], {max:300, cid:o.id, tag:'chat'});
  const tx = faraLiniute(clean(out).replace(/\[[^\]\n]{1,80}\]/g, '')).replace(new RegExp('^\\s*' + o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), '').trim();
  if(!tx || ch.dead) return null;
  const gm = {id:uid(), role:'ai', guest:o.id, text:tx, ts:Date.now()};
  const at = after ? ch.msgs.indexOf(after) : -1;
  let k = at >= 0 ? at + 1 : ch.msgs.length; while(k < ch.msgs.length && ch.msgs[k].guest) k++;
  ch.msgs.splice(k, 0, gm);
  socLogAdd(c, o, `${o.name} era cu ${c.name} și a intrat în conversația ei cu ${u}: „${tx.slice(0, 120)}”`, 'join');
  await saveChat(c, ch);
  if(chat === ch && !$('#vChat').hidden) renderMsgs(true);
  return gm;
}
/* 9.97 (2): viața dintre ele merge mai departe și fără tine: o dată pe zi, pentru perechile active, un mic episod
   (pe Haiku, prin lot), pe care îl știu apoi amândouă */
async function socLifeSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(S.social === 'off' || S.socLife === 'off' || !bgReady() || document.hidden) return 0;
  if(Date.now() - (S.socLifeAt || 0) < 2 * 36e5) return 0;
  S.socLifeAt = Date.now(); S.socTry = S.socTry || {};
  const act = chars.filter(c => c.lastAt && Date.now() - c.lastAt < 14 * 864e5);
  const pairs = [];
  for(let i = 0; i < act.length; i++) for(let j = i + 1; j < act.length; j++){
    const a = act[i], b = act[j], k = pairKey(a.id, b.id);
    if(!relBetween(a, b) || Date.now() - (S.socTry[k] || 0) < 20 * 36e5) continue;
    pairs.push([a, b, (a.lastAt || 0) + (b.lastAt || 0)]);
  }
  pairs.sort((x, y) => y[2] - x[2]);
  const u = S.userName.trim() || 'el';
  let n = 0;
  for(const [a, b] of pairs.slice(0, 2)){
    S.socTry[pairKey(a.id, b.id)] = Date.now();
    const nw = socNowOf(a, b), lg = socLogOf(a, b).slice(-4).map(e => '- ' + e.t).join('\n');
    const d = c => `${c.name}${c.tag ? ' (' + c.tag + ')' : ''}${c.city ? ', din ' + c.city : ''}: ${String(c.persona || '').slice(0, 350)}`;
    await later('soclife', a.id, 'Scrii viața de zi cu zi dintre două personaje ale unei povești, realist și concret. Răspunzi DOAR cu JSON valid.',
`${d(a)}
${d(b)}
Cum se cunosc: ${relBetween(a, b)}${nw ? '; relația acum: ' + nw.t : ''}.
${lg ? 'Ce s-a întâmplat recent între ele:\n' + lg + '\n' : ''}Scrie ce s-a mai întâmplat între ele în ultima zi: un episod mic, concret, de zi cu zi (s-au văzut, și-au scris, o glumă, o mică ceartă, un plan, un ajutor), potrivit cu relația și cu ce s-a întâmplat înainte. 1-2 propoziții, la trecut, la persoana a III-a, cu numele lor. Pe ${u} îl pot pomeni doar în treacăt (de exemplu că au vorbit despre el), fără să-i pună vorbe în gură.
"impreuna": true dacă în episod s-au văzut față în față. "poza": dacă s-au văzut, descrierea în engleză a unei poze obișnuite făcute cu telefonul atunci, cu amândouă (locul, cum stau, lumina; la haine scrii doar „in their usual clothes”, iar afară pe frig „in their usual clothes with coats over them”, dacă episodul nu cere altceva), 30-60 de cuvinte, fără fețe și trupuri; altfel "".
JSON: {"t":"…","impreuna":false,"poza":""}`, {max:420, tag:'fundal'}, {b:b.id});
    n++;
  }
  saveSettings();
  return n;
}
LATER.soclife = async (out, d, cid) => {
  const a = charById(cid), b = charById(d.b); if(!a || !b) return;
  const j = parseJSON(out), t = faraLiniute(String(j.t || j.ce || '')).trim();
  if(t.length > 10) socLogAdd(a, b, t, 'life');
  // 9.98 (8): din când în când, una dintre ele îți trimite chiar poza de atunci
  const pz = String(j.poza || '').trim();
  if(t.length > 10 && pz.length > 20 && (j.impreuna === true || j.impreuna === 'true') && socPicOk(a, b)){ const [x, y] = (a.lastAt || 0) >= (b.lastAt || 0) ? [a, b] : [b, a]; socPicSend(x, y, pz, t).catch(e => jErr(e,'soclife')); }
};
/* 9.98 (8): poze împreună din viața lor: rar (cel mult una la 2-3 zile), doar cu pozele pornite și cu portretele amândurora */
function socPicOk(a, b){
  return S.socPics !== 'off' && S.imgProv !== 'none' && !!(a && b && a.photo && b.photo) && Date.now() - (S.socPicAt || 0) > 2.5 * 864e5;
}
async function socPicSend(s, o, shot, t){
  S.socPicAt = Date.now(); saveSettings();
  const u = S.userName.trim() || 'el';
  let {blob} = await checkedTogether([s, o], shot + ', ordinary smartphone photo, natural light', null, s, 'poze', {max:1});   // 17.12
  try{ if(blob.type === 'image/png') blob = await toJpeg(blob, 2048, .92); }catch(e){jErr(e,'socPicSend');}
  const k = await saveImg(blob), tid = s.thread || 'main';
  const ch = cur === s && chat && (chat.tid || 'main') === tid ? chat : live && live.c && live.c.id === s.id && (live.ch.tid || 'main') === tid ? live.ch : await loadChat(s, tid);
  ch.msgs.push({id:uid(), role:'ai', img:k, text:'', scene:shot, people:[s.id, o.id], ts:Date.now(), life:true});
  if(!(chat === ch && !$('#vChat').hidden)) s.unread = (s.unread || 0) + 1;
  s.lastAt = Date.now(); s.last = '📷 Poză'; await saveChat(s, ch); await saveChars();
  socLogAdd(s, o, `${s.name} i-a trimis lui ${u} o poză cu ele două, din momentul ăsta: ${t.slice(0, 120)}`, 'pic');
  if(chat === ch && !$('#vChat').hidden) renderMsgs(true); else toast(`📷 ${s.name} ți-a trimis o poză cu ${o.name}`, 3500);
  if(!busy && aiReady()) await reply(null, {c:s, ch, pro:true, note:`(Notă de regie, nu o menționa ca atare: tocmai i-ai trimis lui ${u} o poză cu tine și ${o.name}, din momentul ăsta: ${t}. Scrie-i un mesaj scurt care însoțește poza, firesc, în felul tău, ca și cum i-o arăți.)`}).catch(e => jErr(e,'socPicSend'));
  if(!$('#vHome').hidden) renderHome();
  return ch;
}
/* 9.98 (12): harta tuturor relațiilor dintre personaje, cu istoria fiecărei perechi și ce și-au povestit despre tine */
const SOC_K = {life:'☕', cross:'💌', join:'👋', news:'🗞️', pic:'📷', plot:'🎁'};
const socVisible = e => e.k !== 'plot' || !plotOn();   // surpriza rămâne secretă până trece ziua ta
function socMapSheet(){
  const L = chars.filter(c => chars.some(o => o !== c && relBetween(c, o))).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 10);
  if(L.length < 2){ toast('Încă nu sunt legături între personaje. Le setezi din profilul fiecăruia (👯).', 3500); return; }
  const W = 320, H = 250, cx = W / 2, cy = H / 2, R = L.length > 3 ? 92 : 80;
  const pos = L.map((c, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / L.length; return {c, x:cx + R * Math.cos(a) * 1.18, y:cy + R * Math.sin(a)}; });
  const pairs = []; for(let a = 0; a < pos.length; a++) for(let b = a + 1; b < pos.length; b++){ const p = pos[a], q = pos[b]; if(relBetween(p.c, q.c) || socNowOf(p.c, q.c)) pairs.push([p, q, socNowOf(p.c, q.c)]); }
  const lines = pairs.map(([p, q, r]) => `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${r ? G_RELC[String(r.s)] : 'var(--tx3)'}" stroke-width="${r ? 2 + Math.abs(r.s) : 1.5}" ${r && r.s < 0 ? 'stroke-dasharray="6 5"' : ''} stroke-linecap="round"/>`).join('');
  const avs = pos.map(p => `<span class="grav" style="left:${p.x / W * 100}%;top:${p.y / H * 100}%">${avatarHTML(p.c)}<b>${esc(p.c.name.split(' ')[0])}</b></span>`).join('');
  const day = ts => fmtD({day:'numeric', month:'short'}, new Date(ts));
  const list = pairs.map(([p, q, r], i) => { const lg = socLogOf(p.c, q.c).filter(socVisible).slice(-1)[0];
    return `<button type="button" class="grrow grbtn" data-smp="${i}"><i style="background:${r ? G_RELC[String(r.s)] : 'var(--line)'}"></i><b>${esc(p.c.name)} ↔ ${esc(q.c.name)}</b><span>${esc(relBetween(p.c, q.c) || '')}${r ? ` · <em style="color:${G_RELC[String(r.s)]}">${esc(r.t)}</em>` : ''}${lg ? `<br><small>${SOC_K[lg.k] || '•'} ${esc(lg.t.slice(0, 70))}</small>` : ''}</span></button>`; }).join('');
  const about = Object.values(S.socLog || {}).flat().filter(e => ['cross', 'news', 'join', 'pic'].includes(e.k) && socVisible(e)).sort((a, b) => b.ts - a.ts).slice(0, 8);
  openSheet(`<h4>🕸️ Harta relațiilor</h4><div class="pad">
    <div class="grmap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>${avs}</div>
    <p style="margin:6px 0 2px"><b>Între ele</b> <small class="hint">atinge o pereche ca să vezi tot ce s-a întâmplat între ele</small></p>${list}
    ${about.length ? `<p style="margin:14px 0 2px"><b>Ce și-au povestit despre tine</b></p>${about.map(e => `<div class="grlog">${day(e.ts)} · ${SOC_K[e.k] || '•'} ${esc(e.t)}</div>`).join('')}` : ''}
    <p class="hint">☕ viața lor · 💌 și-au transmis · 🗞️ o veste · 👋 a intrat în conversație · 📷 o poză · 🎁 un plan pentru tine</p></div>`);
  hydrate($('.sheet'));
  $$('.sheet [data-smp]').forEach(b => b.onclick = () => { const [p, q] = pairs[+b.dataset.smp]; socPairSheet(p.c, q.c); });
}
function socPairSheet(a, b){
  const nw = socNowOf(a, b), lg = socLogOf(a, b).filter(socVisible).slice().reverse();
  const day = ts => fmtD({weekday:'short', day:'numeric', month:'short'}, new Date(ts));
  openSheet(`<h4>${esc(a.name)} ↔ ${esc(b.name)}</h4><div class="pad">
    <p style="margin:0 0 6px">${esc(relBetween(a, b) || 'se cunosc')}${nw ? ` · <b style="color:${G_RELC[String(nw.s)]}">${esc(nw.t)}</b> (${G_RELN[String(nw.s)].toLowerCase()})` : ''}</p>
    ${lg.length ? lg.map(e => `<div class="grlog">${day(e.ts)} · ${SOC_K[e.k] || '•'} ${esc(e.t)}</div>`).join('') : '<p class="hint">Încă nu s-a întâmplat nimic notat între ele.</p>'}
    <div class="btns"><button class="btn" id="spBack">‹ Harta</button><button class="btn pri" id="spEdit">✏️ Schimbă legătura</button></div></div>`);
  $('#spBack').onclick = () => socMapSheet();
  $('#spEdit').onclick = () => cSocEdit(a, b, () => socPairSheet(a, b));
}
/* 9.98 (9): o veste mare ajunge la cei apropiați: o află de la ea (sau, dacă e vestea ta, află de la ea), și cei mai apropiați îți scriu */
function newsTags(c, ch, full){
  if(S.social === 'off' || S.cross === 'off' || S.news === 'off') return 0;
  const found = [];
  for(const x of String(full || '').matchAll(NEWS_ME_RE)) found.push({mine:true, t:x[1].trim()});
  for(const x of String(full || '').matchAll(NEWS_HIM_RE)) found.push({mine:false, t:x[1].trim()});
  if(!found.length || Date.now() - (c.newsAt || 0) < 6 * 36e5) return 0;   // cel mult o veste la 6 ore de la aceeași
  const nw = found[0], u = S.userName.trim() || 'el', circle = circleOf(c);
  if(!circle.length) return 0;
  c.newsAt = Date.now();
  for(const o of circle) socLogAdd(c, o, nw.mine ? `${c.name} i-a spus lui ${o.name} vestea ei: ${nw.t}` : `${c.name} i-a povestit lui ${o.name} o veste de la ${u}: ${nw.t}`, 'news');
  const d = dayKey(Date.now()); if(!S.newsDay || S.newsDay.d !== d) S.newsDay = {d, n:0};
  const sc = o => (socNowOf(c, o) || {s:0}).s;
  const who = circle.filter(o => o.lastAt && !(o.sched || []).some(y => y.via && y.at > Date.now())).sort((a, b) => (sc(b) - sc(a)) || ((b.lastAt || 0) - (a.lastAt || 0))).slice(0, 2);
  let n = 0;
  for(const o of who){
    if(S.newsDay.n >= 3) break; S.newsDay.n++;
    const at = Date.now() + (S.typeReal === 'off' ? 3e3 + n * 1500 : (20 + Math.random() * 70 + n * 25) * 60e3);   // nu toate deodată, ca în viață
    const nid = uid();
    o.sched = (o.sched || []).concat({id:nid, tid:o.thread || 'main', at, note:nw.t.slice(0, 160), made:Date.now(), via:{from:c.id, t:nw.t.slice(0, 200), kind:nw.mine ? 'news' : 'newsU'}}).sort((a, b) => a.at - b.at);
    pushAt('s:' + nid, at, o.name, '💬 Ți-a scris un mesaj', 'c:' + o.id);
    n++;
  }
  saveChars();
  return n;
}
/* 9.98 (10): planuri comune pentru tine: cu câteva zile înainte de ziua ta, prietenele tale pun la cale o surpriză împreună */
function bdayNext(){
  const md = mdOf(S.userBday); if(!md) return null;
  const [mm, dd] = md.split('-').map(Number), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  let d = new Date(t0.getFullYear(), mm - 1, dd); if(d < t0) d = new Date(t0.getFullYear() + 1, mm - 1, dd);
  return d;
}
const plotOn = () => !!(S.plot && S.plot.roles && Date.now() < S.plot.at + 864e5);
function plotFor(c){
  if(!plotOn() || !c || !S.plot.roles[c.id]) return '';
  const P = S.plot, u = S.userName.trim() || 'el', others = Object.keys(P.roles).filter(id => id !== c.id).map(id => (charById(id) || {}).name).filter(Boolean).join(' și ');
  const date = fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(P.at)), org = P.org === c.id;
  return `\n\n## Un secret (nu i-l spui lui ${u})
Împreună cu ${others} pregătiți o surpriză pentru ziua lui, ${date}: ${P.idea}. Rolul tău: ${P.roles[c.id]}.
Până atunci nu-i dezvălui surpriza. ${org ? 'Poți scăpa cel mult un indiciu vag, o dată, ca să-l faci curios.' : 'Dacă bănuiește ceva sau te întreabă, te faci că nu știi nimic (dar se poate simți că ascunzi ceva).'} În ziua lui, ${org ? 'seara îi arăți tu surpriza' : (charById(P.org) || {name:'organizatoarea'}).name + ' îi arată surpriza seara; până atunci îi urezi firesc'}.`;
}
async function plotSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(S.plans === 'off' || S.social === 'off' || !bgReady() || document.hidden) return null;
  const bd = bdayNext(); if(!bd) return null;
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const days = Math.round((bd - t0) / 864e5), key = dayKey(bd.getTime());
  if(days < 1 || days > 4 || (S.plot && S.plot.key === key) || Date.now() - (S.plotTry || 0) < 6 * 36e5) return null;
  S.plotTry = Date.now(); saveSettings();
  const act = chars.filter(c => c.lastAt && Date.now() - c.lastAt < 21 * 864e5).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  let org = null, mem = [];
  for(const c of act){ const m = circleOf(c).filter(o => act.includes(o)).slice(0, 2); if(m.length){ org = c; mem = m; break; } }
  if(!org) return null;
  const people = [org, ...mem], u = S.userName.trim() || 'el';
  const j = await crAskJSON('Scrii planuri realiste pentru personajele unei povești de chat. Răspunzi DOAR cu JSON valid, în română.',
`${u} își serbează ziua pe ${fmtD({weekday:'long', day:'numeric', month:'long'}, bd)}.${S.userAbout ? ' Despre el: ' + S.userAbout.slice(0, 300) : ''}
Personajele care țin la el și se cunosc între ele:
${people.map(c => `- ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}: ${String(c.persona || '').slice(0, 250)}; relația cu ${u}: ${relOf(c).name}`).join('\n')}
Relațiile dintre ele: ${people.flatMap((a, i) => people.slice(i + 1).map(b => `${a.name} + ${b.name}: ${relBetween(a, b) || 'se cunosc'}`)).join('; ')}.
Plănuiesc împreună o surpriză pentru ziua lui, potrivită cu ele și cu o poveste de chat (un mesaj video comun, un cadou ales împreună, o poză împreună cu baloane, o mică petrecere la care îl invită, un playlist, o scrisoare scrisă de toate…). ${org.name} organizează.
JSON: {"idee":"surpriza, max 25 de cuvinte","dezvaluire":"cum i-o arată în ziua lui, prin chat, max 25 de cuvinte","roluri":{${people.map(c => '"' + c.name.replace(/"/g, '') + '":"rolul ei, max 15 cuvinte"').join(',')}}}`, 700).catch(e => (jErr(e,'plotSweep'),null));
  const idea = j && faraLiniute(String(j.idee || '')).trim();
  if(!idea) return null;
  const roles = {}; for(const c of people){ const r = j.roluri && (j.roluri[c.name] || j.roluri[c.name.split(' ')[0]]); roles[c.id] = faraLiniute(String(r || (c === org ? 'organizează surpriza' : 'ajută la surpriză'))).slice(0, 120); }
  const at = bd.getTime();
  S.plot = {key, at, idea:idea.slice(0, 220), reveal:faraLiniute(String(j.dezvaluire || '')).slice(0, 220), org:org.id, roles, made:Date.now()};
  for(let a = 0; a < people.length; a++) for(let b = a + 1; b < people.length; b++) socLogAdd(people[a], people[b], `Pregătesc împreună o surpriză pentru ziua lui ${u}: ${S.plot.idea}`, 'plot');
  const rv = new Date(at); rv.setHours(19, 0, 0, 0); const nid = uid();
  org.sched = (org.sched || []).concat({id:nid, tid:org.thread || 'main', at:rv.getTime(), note:'surpriza de ziua lui', made:Date.now(), via:{from:org.id, kind:'plot'}}).sort((a, b) => a.at - b.at);
  pushAt('s:' + nid, rv.getTime(), org.name, '🎁 Ți-a scris un mesaj', 'c:' + org.id);
  await saveChars(); saveSettings();
  return S.plot;
}
async function plotReveal(c, ch){
  const P = S.plot; if(!P) return;
  const u = S.userName.trim() || 'el', people = Object.keys(P.roles).map(charById).filter(Boolean), others = people.filter(o => o !== c).map(o => o.name).join(' și ');
  if(people.length > 1 && S.socPics !== 'off' && S.imgProv !== 'none' && people.every(o => o.photo)){
    try{ const bdShot = `${people.slice(0, 3).map(o => o.name).join(' and ')} together at home in the evening, smiling at the camera, holding balloons and a small birthday cake with candles, festive but casual, warm indoor light`; let {blob} = await checkedTogether(people.slice(0, 3), bdShot, null, c, 'poze', {max:1});   // 17.12
      try{ if(blob.type === 'image/png') blob = await toJpeg(blob, 2048, .92); }catch(e){jErr(e,'plotReveal');}
      ch.msgs.push({id:uid(), role:'ai', img:await saveImg(blob), text:'', scene:'surpriza de ziua lui', people:people.map(o => o.id), ts:Date.now(), life:true}); await saveChat(c, ch); }catch(e){jErr(e,'plotReveal');}
  }
  await reply(null, {c, ch, pro:true, sched:true, via:{from:c.id, kind:'plot'}, note:`(Notă de regie, nu o menționa ca atare: azi e ziua lui ${u}. Acum îi arăți surpriza pe care ați pregătit-o împreună cu ${others}: ${P.idea}. ${P.reveal || ''} Scrie-i mesajul, cald și viu, în felul tău; poți spune ce a făcut fiecare dintre voi.)`});
  for(let a = 0; a < people.length; a++) for(let b = a + 1; b < people.length; b++) socLogAdd(people[a], people[b], `I-au făcut împreună lui ${u} surpriza de ziua lui: ${P.idea}`, 'plot');
  P.done = Date.now(); saveSettings();
}
function socialExtras(c, opts){
  if(S.social === 'off' || opts.cont || Math.random() > .5) return '';
  const ids = new Set(circleOf(c).map(o => o.id)); if(!ids.size) return '';
  c.socSeen = c.socSeen || {};
  const p = feedCache.filter(x => ids.has(x.cid) && Date.now() - x.ts < 864e5 && !c.socSeen[x.id]).sort((a, b) => b.ts - a.ts)[0];
  if(!p) return '';
  c.socSeen[p.id] = 1; const ks = Object.keys(c.socSeen); if(ks.length > 60) delete c.socSeen[ks[0]]; saveChars();
  const o = charById(p.cid);
  return ` (${o.name}, cu care ești ${relBetween(c, o)}, a postat ${p.story ? 'un story' : 'un status'} ${when(p.ts)}: „${(p.text || (p.scene ? 'o poză' : '')).slice(0, 140)}”${p.scene ? ' (în poză: ' + p.scene.slice(0, 120) + ')' : ''}. Dacă se potrivește, îl poți pomeni scurt, în treacăt)`;
}
async function socialComments(p){
  if(S.social === 'off' || !aiReady()) return;
  const c = charById(p.cid); if(!c) return;
  const cand = circleOf(c).filter(o => o.lastAt && Date.now() - o.lastAt < 14 * 864e5).sort(() => Math.random() - .5).slice(0, 2);
  for(const [k, o] of cand.entries()){
    if(Math.random() > (k ? .4 : .75)) continue;
    try{
      if(!canBatch()) await sleep(1500 + Math.random() * 4000);
      await later('coment', o.id, `Ești ${o.name}. ${o.persona ? o.persona.slice(0, 600) : ''}`,
`${c.name} (${relBetween(c, o)}) a postat ${p.story ? 'un story' : 'un status'}: „${p.text || ''}”${p.scene ? ' (în poză: ' + p.scene.slice(0, 200) + ')' : ''}. Scrie un comentariu scurt sub postare, ca pe Instagram: 2-14 cuvinte, în română, în stilul tău, poate cu un emoji. Doar comentariul, fără ghilimele.`, {max:80, tag:'fundal'}, {pid:p.id});
    }catch(e){jErr(e,'socialComments');}
  }
}
LATER.coment = async (out, d, oid) => {
  const p = feedCache.find(x => x.id === d.pid); if(!p || !charById(oid)) return;
  const t = faraLiniute(plain(out)).replace(/^["„]|["”]$/g, '').trim().slice(0, 160);
  if(t.length < 2) return;
  p.cm = (p.cm || []).concat({cid:oid, t, ts:Date.now()}); await saveFeed();
  if(homeTab === 'feed' && !$('#vHome').hidden) renderFeed();
};
const cmHTML = p => (p.cm || []).filter(x => charById(x.cid)).map(x => `<div class="pcm">${avatarHTML(charById(x.cid))}<span><b>${esc(charById(x.cid).name)}</b> ${esc(x.t)}</span></div>`).join('');
/* ───────── 💞 8.15: relații care evoluează (încredere, apropiere, tensiune, momente-cheie) ───────── */
const ARC_E = {secret:'🤫', gluma:'😂', sprijin:'🤝', cearta:'⚡', impacare:'🕊️', incredere:'🔐', amintire:'💫', dor:'🌙', surpriza:'🎉'};
const bondOf = c => { const b0 = [25, 35, 50, 62, 75, 85][(relOf(c).lv || 1) - 1] || 30; return Object.assign({trust:b0, warm:b0, tension:0}, c.bond || {}); };   // pornește de la nivelul relației
const bondWord = (v, w) => v >= 80 ? w[3] : v >= 55 ? w[2] : v >= 30 ? w[1] : w[0];
function bondFor(c){   // pentru promptul de sistem
  const b = bondOf(c), u = S.userName.trim() || 'el';
  const arcs = (c.arcs || []).slice(-4).map(a => `- ${a.t} (${fmtD({day:'numeric', month:'long'}, new Date(a.ts))})`).join('\n');
  return `## Cum stați acum, tu și ${u}
(Dacă descrierea ta stabilește deja ce relație aveți, aceea are prioritate; asta arată doar nuanța de acum.)
Încredere: ${bondWord(b.trust, ['încă te ții în rezervă cu lucrurile personale', 'îi spui lucruri personale, dar nu chiar tot', 'ai încredere în el, îi spui și ce te frământă', 'ai încredere deplină; îi spui orice'])}. Apropiere: ${bondWord(b.warm, ['politicos, încă puțin distant', 'cald și prietenos', 'foarte cald, îți e drag', 'atașament profund, îți e dor de el când nu vorbiți'])}.${b.tension >= 45 && b.why ? `\nTensiune acum: ești puțin supărat(ă) sau rănit(ă) pentru că ${b.why}. Se simte discret (mai scurt, mai rece, o aluzie), fără scene. Dacă el își cere scuze sau lămurește, te înmoi treptat, nu brusc.` : ''}${arcs ? `\nMomente-cheie din relația voastră (le ții minte, le poți pomeni):\n${arcs}` : ''}${b.help != null ? `\nCât îl ajuți: ${gHelpWord(b.help)}.` : ''}${b.lock && b.why && b.tension < 45 ? `\nDe știut: ${b.why}.` : ''}`;
}
// 8.17: un singur job de fundal la 6 răspunsuri: fapte noi + cum a evoluat relația, dintr-o singură citire a conversației (Haiku)
function applyBond(c, j){
  const b = bondOf(c), cl = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+x || 0)));
  const nb = b.lock ? {...b} : {...b, trust:cl(b.trust + cl(j.trust, -15, 15), 0, 100), warm:cl(b.warm + cl(j.warm, -15, 15), 0, 100), tension:cl(b.tension + cl(j.tension, -40, 40), 0, 100)};   // 9.74: fixată de tine = cifrele nu se mișcă
  if(!b.lock) nb.why = nb.tension >= 25 ? String(j.why || b.why || '').trim().slice(0, 140) : '';
  const wasT = b.tension >= 45;
  c.bond = nb;
  const mo = j.moment && j.moment.t && ARC_E[j.moment.tip] ? {tip:j.moment.tip, t:faraLiniute(String(j.moment.t)).trim().slice(0, 160), ts:Date.now()} : (wasT && nb.tension < 25 ? {tip:'impacare', t:'V-ați lămurit și v-ați împăcat.', ts:Date.now()} : null);
  if(mo && !(c.arcs || []).some(a => a.t === mo.t)){
    c.arcs = (c.arcs || []).concat(mo).slice(-40);
    addMoment(c, `${ARC_E[mo.tip]} ${mo.t}`, 'arc');
    toast(`${ARC_E[mo.tip]} Moment-cheie cu ${c.name}: ${mo.t}`, 4500);
  }
}
async function bgAnalyze(c, ch){
  if(!aiReady()) return;
  const u = S.userName.trim() || 'utilizatorul';
  const last = ch.msgs.filter(m => (m.text || m.gift) && !m.err && !m.pending).slice(-14).map(m => spk(m, u, c.name) + ': ' + (m.to != null && duoOn(c) ? `(către ${duoNm(c, m.to)}) ` : '') + (m.gift ? `[i-a dăruit ${m.gift.n}] ` : '') + plain(stripMood(m.text || '')).slice(0, 300)).join('\n');
  if(!last) return;
  const b = bondOf(c), gap = (() => { const us = ch.msgs.filter(m => m.role === 'user' && m.ts); return us.length > 1 ? (us[us.length - 1].ts - us[us.length - 2].ts) / 864e5 : 0; })();
  const known = knownFacts(c, last);
  try{
    await later('analiza', c.id, 'Analizezi o conversație dintr-o poveste: ce informații noi apar și cum evoluează relația. Răspunzi DOAR cu JSON valid, în română.',
`Personaj: ${c.name}. Partenerul de discuție: ${u}.
Ce știe deja ${c.name} despre ${u}:
${known}
Relația acum (din perspectiva lui ${c.name}): încredere ${b.trust}/100, apropiere ${b.warm}/100, tensiune ${b.tension}/100${b.why ? ' (motiv: ' + b.why + ')' : ''}.${gap >= 3 ? ` Înainte de ultimele mesaje, ${u} a lipsit ${Math.round(gap)} zile.` : ''}
Momente-cheie deja notate: ${(c.arcs || []).slice(-6).map(a => a.t).join('; ') || 'niciunul'}.

Conversația recentă:
${last}

A) "fapte": lucruri NOI (nu cele știute), max 5, câte o propoziție de max 14 cuvinte, cu "tip":
- "fapt": ceva durabil despre ${u}, spus de ${u} însuși (nume, job, oraș, familie, gusturi, lucruri importante);
- "urmează": ceva ce urmează să i se întâmple lui ${u} și despre care merită întrebat mai târziu, cu momentul dacă l-a spus;
- "glumă": o glumă internă, o poreclă sau o expresie născută între ei;
- "limbaj": un cuvânt, o expresie, un fel de a spune sau o poreclă care ține de felul în care vorbește ${u} sau de limbajul lor (cum îi spune el ei, o expresie pe care o tot folosește), scrisă exact, între ghilimele, și pe scurt cum o folosește.
Fără ce face doar în scenă, fără presupuneri. Poate fi [].
La fiecare pune și "leg": 4-8 cuvinte simple cu care ar putea reveni vorba și care nu apar în "t" (sinonime, domeniul, locul).
Dacă un "fapt" nou arată că unul deja știut NU mai e valabil (s-a mutat, și-a schimbat jobul, s-au despărțit…), pune și "vechi": textul exact al faptului știut pe care îl înlocuiește. Altfel nu pune "vechi".${duoOn(c) ? `
La fiecare fapt pune și "cine": "${duoNm(c, 0)}" sau "${duoNm(c, 1)}" dacă ${u} i-a spus-o doar ei (mesajul lui începea cu „(către …)”), altfel "amândouă".` : ''}
B) "relatie": cum s-a schimbat, realist, cu pași mici (de obicei -3..+4): trust (crește când e sincer, ține minte, o susține; scade când minte, ignoră, își bate joc), warm (apropiere, afecțiune), tension (o mică supărare reală: nepoliticos, a uitat ceva important, a lipsit mult după o promisiune; scade când se lămuresc; nu inventa conflicte), why (motivul tensiunii sau gol), moment (doar dacă s-a întâmplat ACUM ceva memorabil și nou: secret, gluma, sprijin, cearta, impacare, incredere, amintire, dor, surpriza; altfel null; "t" = propoziție scurtă la persoana a II-a plural).
JSON: {"fapte":[{"t":"…","tip":"fapt","leg":"…"}],"relatie":{"trust":0,"warm":0,"tension":0,"why":"","moment":null}}`, {max:800, tag:'fundal'});
  }catch(e){jErr(e,'bgAnalyze');}
}
LATER.analiza = async (out, d, cid) => {   // 8.19: rezultatul analizei (direct sau din lot)
  const c = charById(cid); if(!c) return;
  try{
    const j = parseJSON(out);
    const wOf = x => { if(!duoOn(c) || !x || !x.cine) return null; const n = pnorm(x.cine); for(const k of [0, 1]) if(n && (n === pnorm(duoNm(c, k)) || n === pnorm(duoNm(c, k).split(' ')[0]))) return k; return null; };   // 14.3
    const arr = (Array.isArray(j.fapte) ? j.fapte : []).map(x => ({t:faraLiniute(String(x && x.t || '').trim()), g:x && typeof x.leg === 'string' ? x.leg : '', old:x && typeof x.vechi === 'string' ? x.vechi : '', w:wOf(x), k:x && /urm/i.test(x.tip || '') ? 'urm' : x && /gl/i.test(x.tip || '') ? 'gluma' : x && /lim/i.test(x.tip || '') ? 'lex' : ''}))
      .filter(x => x.t && !(c.facts || []).some(f => f.t === x.t)).slice(0, 5);
    if(arr.length) window.TaifasMemory.add(c, arr);
    if(j.relatie && typeof j.relatie === 'object') applyBond(c, j.relatie);
    await saveChars();
  }catch(e){jErr(e,'analiza');}
}
function drawBond(c){
  const box = $('#pfBond'); if(!box) return;
  const b = bondOf(c), bar = (lbl, v, cls) => `<div class="bdrow"><span>${lbl}</span><div class="bdbar ${cls}"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
  box.innerHTML = bar('🔐 Încredere', b.trust, 'tr') + bar('💗 Apropiere', b.warm, 'wm') + (b.help != null ? bar('🤝 Te ajută', b.help, 'wm') : '') + bar('⚡ Tensiune', b.tension, 'tn')
    + `<div class="bdedit"><small>${b.lock ? '🔒 fixată de tine' : 'se schimbă singură din conversații'}</small><button type="button" class="btn sm" id="pfBondEd">✏️ Ajustează</button></div>`
    + (b.tension >= 45 && b.why ? `<p class="bdwhy">E puțin supărat(ă): ${esc(b.why)}</p>` : '')
    + ((c.arcs || []).length ? `<div class="bdarcs">${c.arcs.slice(-6).reverse().map(a => `<div><i>${ARC_E[a.tip] || '💫'}</i><span>${esc(a.t)}<small>${fmtD({day:'numeric', month:'short'}, new Date(a.ts))}</small></span></div>`).join('')}</div>` : '<p class="hint" style="margin:8px 0 0">Momentele-cheie apar singure din conversații: primul secret, o glumă doar a voastră, o neînțelegere și împăcarea.</p>');
  const ed = $('#pfBondEd'); if(ed) ed.onclick = () => bondEdit(c, () => drawBond(c));   // 9.74
}

/* ───────── 📌 9.74: regulile și relațiile din grupuri, aduse în chatul cu un singur personaj ─────────
   (1) Regulile voastre (`c.rules = [{t, ts, by}]`, cel mult 10): spuse în chat („de acum…”, „nu mai…”, „mereu să…”) le prinde Haiku
       (`cRuleCheck`, doar dacă mesajul arată a regulă, în paralel cu răspunsul, fără întârziere) sau le scrii în 📌; intră în fiecare tură
       (după punctul de cache, ca în grup), deci și în apeluri.
   (2) Relația cu tine, ajustabilă și fixabilă (`bondEdit`): încredere, apropiere, tensiune cu motivul ei și, nou, 🤝 cât te ajută;
       🔒 fixat = analiza din fundal nu mai mișcă cifrele (momentele-cheie se notează în continuare); „↺ Lasă-le pe AI”.
       Ce setezi aici e și punctul de pornire în grupurile noi (`gMeOf`).
   (3) Oamenii pe care îi cunoaște (`cSocSheet`, `cSocEdit`): toate celelalte personaje, cum se cunosc (`S.socRel`, același ca în grupuri)
       și cum sunt acum (`S.socNow[k] = {t, s:-2..2}`), în promptul ei (`circleFor`) și ca relație de pornire în grupurile noi (`gKnow`). */
const C_RULE_MAX = 10;
const C_RULE_RE = /(?<!\p{L})(de acum|de-acum|de azi [îi]nainte|de ast[ăa]zi|[îi]ncep[âa]nd (de )?(acum|azi|de azi)|de fiecare dat[ăa]|ori de c[âa]te ori|niciodat[ăa]|mereu s[ăa]|[îi]ntotdeauna|regul[ăa]|regula|regulile|s[ăa] nu mai|nu mai (vreau|face|f[ăa]|zice|spune|scrie|folosi|folosește|pune|trimite|vorbi|vorbe[șs]ti|[îi]mi spune|[îi]mi zice)|anuleaz[ăa]|uit[ăa] (ce|regula)|po[țt]i s[ăa] (renun[țt]i|nu mai))(?!\p{L})/iu;
const cRuleNorm = v => faraLiniute(String(v || '')).replace(/[„”"«»]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
function cRuleApply(c, rule, unrule, by = 'chat'){
  if(!c) return {added:'', removed:''};
  const r = cRuleNorm(rule), ur = cRuleNorm(unrule); c.rules = c.rules || []; let added = '', removed = '';
  if(ur){ const k = c.rules.findIndex(x => pnorm(x.t).includes(pnorm(ur).slice(0, 24)) || pnorm(ur).includes(pnorm(x.t).slice(0, 24))); if(k >= 0) removed = c.rules.splice(k, 1)[0].t; }
  if(r && r.length > 3 && !c.rules.some(x => pnorm(x.t) === pnorm(r))){ c.rules.push({t:r, ts:Date.now(), by}); c.rules = c.rules.slice(-C_RULE_MAX); added = r; }
  return {added, removed};
}
async function cRuleCheck(c, text){
  if(!c || !aiReady() || !C_RULE_RE.test(String(text || ''))) return null;
  const u = S.userName.trim() || 'el', list = (c.rules || []).map(x => '- ' + x.t).join('\n') || '(niciuna)';
  try{
    const out = await stream('Recunoști reguli durabile puse într-o conversație. Răspunzi DOAR cu JSON valid, în română.', [{role:'user', text:
`Mesajul lui ${u} către ${c.name}, într-un chat: „${plain(String(text)).slice(0, 500)}”
Regulile lor de acum:
${list}

Stabilește ${u} prin mesajul ăsta o REGULĂ care să țină de acum înainte (cum să se poarte ${c.name}, cum să vorbească, cum să-i spună, ce să facă sau să nu mai facă mereu)? O cerere pentru acum (o poză, o întrebare, „spune-mi o glumă”) NU e regulă. Sau anulează una din regulile de acum?
- "rule": regula nouă, scurtă (cel mult 14 cuvinte), ca indicație pentru ${c.name}, la persoana a II-a (ex. Îi spui mereu iubire; Nu mai folosești emoji; Vorbiți doar în engleză); altfel "".
- "unrule": regula anulată, exact ca în listă; altfel "".
JSON: {"rule":"","unrule":""}`}], {max:160, aux:true, cid:c.id});
    const j = parseJSON(out) || {}, res = cRuleApply(c, j.rule, j.unrule, 'chat');
    if(res.added || res.removed){
      await saveChars();
      if(res.added) toast(`📌 Regulă nouă cu ${c.name}: ${res.added}`, 4500); else toast(`📌 Regula „${res.removed}” nu mai e`, 4000);
    }
    return res;
  }catch(e){jErr(e,'cRuleCheck'); return null; }
}
function cRulesNote(c){   // pentru fiecare tură (după punctul de cache, nu strică cache-ul)
  const rs = (c && c.rules || []).map(r => r.t); if(!rs.length) return '';
  const u = S.userName.trim() || 'el';
  return ` (regulile stabilite de ${u} cu tine, le respecți mereu, chiar dacă nu le mai pomenește: ${rs.join('; ')})`;
}
function cRulesSheet(c, done){
  if(!c) return;
  const list = () => (c.rules || []).map((r, k) => `<li><span>${esc(r.t)}</span><button type="button" data-rx="${k}" aria-label="Șterge">✕</button></li>`).join('') || '<li><span style="color:var(--tx3)">Nicio regulă încă. Le poți scrie aici sau direct în chat („de acum…”, „nu mai…”).</span></li>';
  openSheet(`<h4>📌 Regulile tale cu ${esc(c.name)}</h4><div class="pad">
    <ul class="facts" id="crRules">${list()}</ul>
    <div class="addfact"><input id="crRuleIn" maxlength="160" placeholder="ex. îmi spui mereu pe nume"><button class="btn sm" id="crRuleAdd">＋</button></div>
    <p class="hint">Cele spuse în chat („de acum…”, „nu mai…”, „mereu să…”) apar singure aici. Le respectă în chat și în apeluri; cel mult ${C_RULE_MAX}.</p></div>`);
  const redraw = () => { $('#crRules').innerHTML = list(); done && done(); };
  $('#crRules').onclick = async e => { const b = e.target.closest('[data-rx]'); if(!b) return; c.rules.splice(+b.dataset.rx, 1); await saveChars(); redraw(); };
  $('#crRuleAdd').onclick = async () => { const v = $('#crRuleIn').value.trim(); if(!v) return; cRuleApply(c, v, '', 'me'); $('#crRuleIn').value = ''; await saveChars(); redraw(); };
  $('#crRuleIn').onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); $('#crRuleAdd').click(); } };
}
// (2) relația cu tine, ajustabilă și fixabilă
const bondHelpOf = b => b.help != null ? b.help : gClamp(((b.warm + b.trust) / 2) - (b.tension || 0) / 2);
function bondEdit(c, done){
  const b = bondOf(c), hv0 = bondHelpOf(b);
  const row = (id, lbl, v) => `<div class="crrow"><span>${lbl}</span><input type="range" id="${id}" min="0" max="100" step="1" value="${v}"><b id="${id}v">${v}</b></div><p class="hint" id="${id}w"></p>`;
  openSheet(`<h4>💞 ${esc(c.name)} și tu, acum</h4><div class="pad">
    ${row('bdT', '🔐 Încredere', b.trust)}${row('bdW', '💗 Apropiere', b.warm)}${row('bdH', '🤝 Cât te ajută', hv0)}${row('bdX', '⚡ Tensiune', b.tension)}
    <label for="bdWhy">De ce (opțional; motivul supărării sau al relației, ea știe)</label><input id="bdWhy" maxlength="140" placeholder="ex. am uitat de ziua ei; m-a ajutat la mutare" value="${esc(b.why || '')}">
    <label class="chk" style="margin-top:12px"><input type="checkbox" id="bdLock" checked> 🔒 Fixată de mine (AI-ul nu mai mișcă cifrele; momentele-cheie se notează în continuare)</label>
    <div class="btns">${b.lock ? '<button class="btn" id="bdAuto">↺ Lasă-le pe AI</button>' : ''}<button class="btn pri" id="bdGo">Salvează</button></div></div>`);
  const W = {bdT:['încă se ține în rezervă cu lucrurile personale', 'îți spune lucruri personale, dar nu chiar tot', 'are încredere în tine, îți spune și ce o frământă', 'încredere deplină; îți spune orice'],
    bdW:['politicoasă, încă puțin distantă', 'caldă și prietenoasă', 'foarte caldă, îi ești drag', 'atașament profund, îi e dor de tine când nu vorbiți'],
    bdX:['nicio supărare', 'o umbră mică de supărare', 'e supărată pe tine; se simte (mai scurtă, mai rece)', 'foarte supărată; are nevoie de o lămurire sau de scuze']};
  const sync = () => {
    for(const id of ['bdT', 'bdW', 'bdH', 'bdX']){ const v = +$('#' + id).value; $('#' + id + 'v').textContent = v;
      $('#' + id + 'w').textContent = id === 'bdH' ? gHelpHint(v) : id === 'bdX' ? W.bdX[v >= 70 ? 3 : v >= 45 ? 2 : v >= 20 ? 1 : 0] : bondWord(v, W[id]); }
  };
  for(const id of ['bdT', 'bdW', 'bdH', 'bdX']) $('#' + id).oninput = sync; sync();
  $('#bdGo').onclick = async () => {
    const nb = {trust:gClamp($('#bdT').value), warm:gClamp($('#bdW').value), tension:gClamp($('#bdX').value), help:gClamp($('#bdH').value),
      why:faraLiniute($('#bdWhy').value).replace(/[„”"]/g, '').trim().slice(0, 140), lock:$('#bdLock').checked, at:Date.now()};
    c.bond = {...(c.bond || {}), ...nb}; await saveChars(); closeSheet(); done && done(); toast('💞 Salvat' + (nb.lock ? ' și fixat 🔒' : ''));
  };
  if($('#bdAuto')) $('#bdAuto').onclick = async () => { c.bond.lock = false; await saveChars(); closeSheet(); done && done(); toast('↺ AI-ul le poate schimba din nou'); };
}
// (3) oamenii pe care îi cunoaște
const socNowOf = (a, b) => (S.socNow || {})[pairKey(a.id, b.id)] || null;
function cSocList(c){ return chars.filter(o => o.id !== c.id).sort((a, b) => (!!relBetween(c, b) - !!relBetween(c, a)) || ((b.lastAt || 0) - (a.lastAt || 0))).slice(0, 14); }
function cSocHTML(c){
  const L = cSocList(c); if(!L.length) return '<p class="hint" style="margin:0">Când mai ai și alte personaje, aici apare cum se cunosc între ele.</p>';
  return `<div class="csoc">${L.map(o => { const how = relBetween(c, o), nw = socNowOf(c, o);
    return `<button type="button" class="csocr" data-soc="${esc(o.id)}">${avatarHTML(o)}<span><b>${esc(o.name)}</b><small>${how ? esc(how) : '<i>setează cum se cunosc</i>'}${nw ? ` · <em style="color:${G_RELC[String(nw.s)]}">${esc(nw.t)}</em>` : ''}</small></span><i>›</i></button>`; }).join('')}</div>`;
}
function cSocEdit(c, o, done){
  const k = pairKey(c.id, o.id), how = relBetween(c, o), nw = socNowOf(c, o); let sc = nw ? nw.s : 0;
  openSheet(`<h4>${esc(c.name)} ↔ ${esc(o.name)}</h4><div class="pad">
    <label for="csHow">Cum se cunosc (și în grupuri)</label><input id="csHow" maxlength="80" placeholder="ex. prietene din liceu, surori, colege de birou" value="${esc(how)}">
    <label for="csT" style="margin-top:10px">Cum sunt acum</label><input id="csT" maxlength="50" placeholder="ex. rivale, se tachinează, cele mai bune prietene" value="${esc(nw ? nw.t : '')}">
    <label style="margin-top:10px">Cât de apropiate</label>
    <div class="seg grseg" id="csS">${[-2, -1, 0, 1, 2].map(v => `<button type="button" data-v="${v}" class="${v === sc ? 'on' : ''}" style="--sc:${G_RELC[String(v)]}">${G_RELN[String(v)]}</button>`).join('')}</div>
    <p class="hint">${esc(c.name)} vorbește despre ${esc(o.name)} după asta, iar într-un grup nou cu amândouă pornesc de aici.</p>
    <div class="btns">${how || nw ? '<button class="btn" id="csDel">Șterge legătura</button>' : ''}<button class="btn pri" id="csGo">Salvează</button></div></div>`);
  $('#csS').onclick = e => { const x = e.target.closest('[data-v]'); if(!x) return; sc = +x.dataset.v; $$('#csS button').forEach(y => y.classList.toggle('on', y === x)); };
  $('#csGo').onclick = async () => {
    const h = faraLiniute($('#csHow').value).replace(/[„”"]/g, '').trim().slice(0, 80), t = faraLiniute($('#csT').value).replace(/[.„”"]/g, '').trim().slice(0, 50);
    S.socRel = S.socRel || {}; S.socNow = S.socNow || {};
    if(h) S.socRel[k] = h; else delete S.socRel[k];
    if(t || sc) S.socNow[k] = {t:t || G_RELN[String(sc)].toLowerCase(), s:sc, at:Date.now()}; else delete S.socNow[k];
    saveSettings(); closeSheet(); done && done(); toast('👯 Salvat');
  };
  if($('#csDel')) $('#csDel').onclick = () => { if(S.socRel) delete S.socRel[k]; if(S.socNow) delete S.socNow[k]; saveSettings(); closeSheet(); done && done(); toast('Legătura e ștearsă'); };
}

/* ───────── 🌍 8.15: mod „învață o limbă” ───────── */
const LANGS = {en:['Engleză', 'en-US', 'English'], es:['Spaniolă', 'es-ES', 'Spanish'], fr:['Franceză', 'fr-FR', 'French'], it:['Italiană', 'it-IT', 'Italian'], de:['Germană', 'de-DE', 'German']};
const LVLS = {a:['Începător', 'A1-A2: propoziții scurte și simple, vocabular de bază'], b:['Intermediar', 'B1-B2: limbaj natural de zi cu zi, expresii uzuale'], c:['Avansat', 'C1: limbaj bogat, idiomatic, nuanțat']};
const learnOn = c => !!(c && c.learn && c.learn.on && LANGS[c.learn.lang]);
const langOf = c => learnOn(c) ? LANGS[c.learn.lang][1] : 'ro-RO';
const CORR_RE = /\s*\[corectur[ăa]:\s*([^\]\n]{3,300})\]/gi;
function learnFor(c){
  if(!learnOn(c)) return '';
  const L = LANGS[c.learn.lang], lv = LVLS[c.learn.lvl || 'b'], u = S.userName.trim() || 'el';
  return `## Mod de învățare: ${L[2]}
${u} învață ${L[2].toLowerCase()} vorbind cu tine. Scrii DOAR în ${L[2]} (inclusiv *acțiunile*), la nivelul ${lv[1]}, rămânând în personaj; etichetele tehnice ([stare:], [acum:] etc.) rămân cum sunt. Dacă el scrie în română, îi răspunzi tot în ${L[2]}, firesc, poate cu un cuvânt-cheie tradus între paranteze.
Dacă în ultimul lui mesaj sunt greșeli în ${L[2]}, adaugă la final, câte una pe rând separat (cel mult 2, cele mai importante): [corectură: ce a scris → forma corectă | explicație scurtă în română]. Dacă nu are greșeli, nu adăuga nimic. Nu comenta greșelile în textul conversației.`;
}
function learnSheet(c){
  const l = c.learn || {lang:'en', lvl:'b', on:false};
  openSheet(`<h4>🌍 Învață o limbă cu ${esc(c.name)}</h4><div class="pad">
    <p class="hint">Vorbește cu tine doar în limba aleasă, te corectează discret sub mesaje, iar vocalele și apelurile sunt în limba aceea.</p>
    <label>Limba</label><div class="seg" id="lnLang">${Object.entries(LANGS).map(([k, v]) => `<button data-v="${k}" class="${l.lang === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
    <label style="margin-top:10px">Nivel</label><div class="seg" id="lnLvl">${Object.entries(LVLS).map(([k, v]) => `<button data-v="${k}" class="${(l.lvl || 'b') === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
    <div class="btns" style="margin-top:14px">${l.on ? '<button class="btn" id="lnOff">Oprește</button><button class="btn" id="lnSum">📝 Rezumatul lecției</button>' : ''}<button class="btn pri" id="lnOn">${l.on ? 'Salvează' : 'Pornește'}</button></div></div>`);
  const pick = id => $$('#' + id + ' button').forEach(b => b.onclick = () => { $$('#' + id + ' button').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
  pick('lnLang'); pick('lnLvl');
  $('#lnOn').onclick = async () => { c.learn = {...(c.learn || {}), lang:$('#lnLang .on').dataset.v, lvl:$('#lnLvl .on').dataset.v, on:true}; await saveChars(); closeSheet(); toast(`🌍 ${c.name} vorbește acum în ${LANGS[c.learn.lang][0].toLowerCase()}`); if(chat && cur === c) $('#chTag').innerHTML = statusLine(); };
  const off = $('#lnOff'); if(off) off.onclick = async () => { c.learn.on = false; await saveChars(); closeSheet(); toast('Modul de învățare e oprit'); };
  const sm = $('#lnSum'); if(sm) sm.onclick = () => learnSummary(c);
}
async function learnSummary(c){
  const all = (c.learn && c.learn.log || []).slice(-40);
  openSheet(`<h4>📝 Rezumatul lecției · ${esc(LANGS[c.learn.lang][0])}</h4><div class="pad" id="lnBox">${all.length ? '<span class="spin"></span> Analizez…' : 'Încă nicio corectură. Scrie-i în limba aleasă și apar aici.'}</div>`);
  if(!all.length) return;
  let sum = '';
  try{ sum = (await stream('Ești un profesor de limbi străine prietenos. Răspunzi în română, scurt.', [{role:'user', text:`Elevul învață ${LANGS[c.learn.lang][2]}. Corecturile din ultimele conversații:\n${all.map(x => '- ' + x.t).join('\n')}\n\nÎn 3-5 rânduri: tiparele de greșeli, la ce să fie atent și un sfat practic. Fără liste lungi.`}], {max:350, aux:true, cid:c.id})).trim(); }catch(e){jErr(e,'learnSummary');}
  const box = $('#lnBox'); if(!box) return;
  box.innerHTML = `${sum ? `<p class="lnsum">${esc(sum)}</p>` : ''}<div class="lnlist">${all.slice().reverse().map(x => `<div>✏️ ${esc(x.t)}<small>${fmtD({day:'numeric', month:'short'}, new Date(x.ts))}</small></div>`).join('')}</div>`;
}
async function translateMsg(m){
  if(m.tr && m.trFor === m.text){ m.trOn = !m.trOn; renderMsgs(); return; }
  toast('Traduc…', 1500);
  try{ m.tr = (await stream('Traduci exact în română, natural. Răspunzi doar cu traducerea.', [{role:'user', text:plain(stripMood(m.text))}], {max:500, aux:true, cid:cur && cur.id})).trim(); m.trFor = m.text; m.trOn = true; await saveChat(); renderMsgs(); }catch(e){ toast('N-am putut traduce: ' + e.message, 3000); }
}

/* ───────── 📱 8.15: telefonul personajului (galerie, muzică, notițe) ───────── */
async function genPhone(c){
  const u = S.userName.trim() || 'el';
  const facts = window.TaifasMemory.top(c, 10).map(f => f.t).join('; ');
  const ev = (c.ev || []).filter(e => e.d >= dayKey(Date.now())).slice(0, 3).map(e => e.d + ': ' + e.t).join('; ');
  const out = await stream('Creezi conținutul realist al telefonului unui personaj. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Personaj: ${c.name}. ${c.tag ? c.tag + '. ' : ''}${c.city ? 'Locuiește în ' + c.city + '. ' : ''}${c.persona ? c.persona.slice(0, 1200) : ''}
${ev ? 'Ce urmează în agenda lui: ' + ev + '\n' : ''}${facts ? 'Ce știe despre ' + u + ': ' + facts + '\n' : ''}
1. "songs": 12 piese reale (artist și titlu exact, piese existente), pe gustul lui, de genuri potrivite cu personalitatea și vârsta, eventual câteva românești dacă se potrivește.
2. "notes": 5 notițe din aplicația lui de Notes, scrise de el, în română, la persoana I, naturale și scurte (titlu + 1-6 rânduri): o listă de cumpărături, idei sau planuri legate de agenda lui, un citat sau un gând, ceva despre muncă sau hobby, și o notiță despre ${u} (lucruri pe care vrea să le țină minte despre el, drăguț, fără nimic intim).
3. "now": indexul piesei pe care o ascultă acum.
JSON: {"songs":[{"a":"artist","t":"titlu"}],"notes":[{"t":"titlu","b":"text"}],"now":0}`}], {max:1600, aux:true, cid:c.id});
  const j = parseJSON(out);
  const songs = (Array.isArray(j.songs) ? j.songs : []).map(x => ({a:String(x.a || '').slice(0, 60), t:String(x.t || '').slice(0, 80)})).filter(x => x.a && x.t).slice(0, 15);
  const notes = (Array.isArray(j.notes) ? j.notes : []).map(x => ({t:faraLiniute(String(x.t || '')).slice(0, 60), b:faraLiniute(String(x.b || '')).slice(0, 600), ts:Date.now() - Math.random() * 6 * 864e5})).filter(x => x.t);
  if(songs.length < 4) throw new Error('Telefonul n-a ieșit. Mai încearcă.');
  c.phone = {songs, notes, now:Math.max(0, Math.min(songs.length - 1, +j.now || 0)), day:dayKey(Date.now()), at:Date.now()};
  await saveChars();
}
function phoneNow(c){   // ce ascultă azi: se schimbă zilnic
  if(!c.phone || !c.phone.songs.length) return null;
  if(c.phone.day !== dayKey(Date.now())){ c.phone.day = dayKey(Date.now()); c.phone.now = Math.floor(Math.random() * c.phone.songs.length); saveChars(); }
  return c.phone.songs[c.phone.now];
}
function phoneFor(c){
  if(!c.phone) return '';
  const n = phoneNow(c);
  return `## Telefonul tău (${S.userName.trim() || 'el'} îl poate vedea în aplicație)\nPlaylistul tău: ${c.phone.songs.map(s => s.a + ' – ' + s.t).join('; ')}.${n ? ` Azi asculți des: ${n.a} – ${n.t}.` : ''}\nNotițele tale: ${c.phone.notes.map(x => '„' + x.t + '”').join(', ')}. Le pomenești doar dacă vine vorba.`.replace(/ – /g, ' - ');
}
async function openPhone(c){
  if(!c.phone){ toast('Îi deschid telefonul…', 2500); try{ await genPhone(c); }catch(e){ toast(e.message, 3500); return; } }
  const chats = await allChats(c);
  const pics = chats.flatMap(ch => ch.msgs.filter(m => m.img && m.role === 'ai').map(m => ({k:m.img, ts:m.ts}))).concat(feedCache.filter(p => p.cid === c.id && p.img).map(p => ({k:p.img, ts:p.ts}))).sort((a, b) => b.ts - a.ts);
  const now = charNow(c), np = phoneNow(c), lf = lifeNow(c);
  const nx = (c.ev || []).filter(e => e.d >= dayKey(Date.now())).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  const el = document.createElement('div'); el.className = 'phonev';
  el.innerHTML = `<div class="phframe"><div class="phwall">${c.photo ? `<img data-k="${esc(photoNow(c))}" alt="">` : ''}</div>
    <div class="phbar"><b>${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</b><span>📶 🔋</span></div>
    <div class="phscreen" data-p="home">
      <div class="phclock"><b>${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</b><small>${fmtD({weekday:'long', day:'numeric', month:'long'}, now)}</small></div>
      <div class="phnotes">${np ? `<div class="phn"><i>🎵</i><span><b>Acum ascultă</b>${esc(np.a)} – ${esc(np.t)}</span></div>` : ''}${nx ? `<div class="phn"><i>🗓️</i><span><b>Calendar</b>${esc(evDayLabel(nx.d))}${nx.h ? ', ' + nx.h : ''}: ${esc(nx.t)}</span></div>` : ''}${lf ? `<div class="phn"><i>${LIFE_E[lf.b]}</i><span><b>Acum</b>${esc(lf.w)}</span></div>` : ''}</div>
      <div class="phapps"><button data-ap="gal"><i style="background:linear-gradient(135deg,#ffb020,#ff4f9a)">🖼️</i><small>Galerie</small></button><button data-ap="mus"><i style="background:linear-gradient(135deg,#ff4f6a,#9b5cff)">🎵</i><small>Muzică</small></button><button data-ap="not"><i style="background:linear-gradient(135deg,#ffd84f,#ffb020)">📝</i><small>Notițe</small></button></div>
    </div></div><button class="phx" aria-label="Închide">✕</button><button class="phre" aria-label="Reîmprospătează">↻ Actualizează telefonul</button>`;
  document.body.appendChild(el); hydrate(el);
  const scr = el.querySelector('.phscreen'), home = scr.innerHTML;
  const head = t => `<div class="phhead"><button data-ap="home">‹</button><b>${t}</b></div>`;
  const app = k => {
    if(k === 'home'){ scr.innerHTML = home; scr.dataset.p = 'home'; }
    else if(k === 'gal') scr.innerHTML = head('Galerie') + (pics.length ? `<div class="phgal">${pics.map(p => `<img data-k="${esc(p.k)}" data-pv="${esc(p.k)}" alt="" loading="lazy">`).join('')}</div>` : '<p class="phempty">Încă nicio poză.</p>');
    else if(k === 'mus') scr.innerHTML = head('Muzică') + `<div class="phmus">${c.phone.songs.map((s, i) => `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.a + ' ' + s.t)}" target="_blank" rel="noopener" class="${np && np.t === s.t ? 'on' : ''}"><i>${np && np.t === s.t ? '▶' : i + 1}</i><span><b>${esc(s.t)}</b><small>${esc(s.a)}</small></span></a>`).join('')}</div>`;
    else if(k === 'not') scr.innerHTML = head('Notițe') + `<div class="phnot">${c.phone.notes.map(n => `<div><b>${esc(n.t)}</b><p>${esc(n.b)}</p><small>${fmtD({day:'numeric', month:'short'}, new Date(n.ts))}</small></div>`).join('')}</div>`;
    scr.dataset.p = k; hydrate(scr);
  };
  el.onclick = async e => {
    const a = e.target.closest('[data-ap]'); if(a){ app(a.dataset.ap); return; }
    const pv = e.target.closest('[data-pv]'); if(pv){ viewImg(pv.dataset.pv, pics.map(p => p.k)); return; }
    if(e.target.closest('.phx')){ closePhone(); return; }
    if(e.target.closest('.phre')){ const b = el.querySelector('.phre'); b.innerHTML = '<span class="spin"></span>'; try{ await genPhone(c); closePhone(); openPhone(c); }catch(er){ toast(er.message, 3000); b.textContent = '↻ Actualizează telefonul'; } }
  };
  phoneEl = el;
}
let phoneEl = null;
function closePhone(){ if(!phoneEl) return; const p = phoneEl; phoneEl = null; p.classList.add('out'); setTimeout(() => p.remove(), 250); }

/* ───────── 🎁 8.15: cadouri care rămân (apar în poze, le pomenește peste săptămâni) ───────── */
async function giftClassify(c, g){
  if(!aiReady()) return;
  try{
    const j = parseJSON(await stream('Clasifici cadouri pentru o poveste. Răspunzi DOAR cu JSON valid.', [{role:'user', text:
`Cadou: „${g.n}”. Ce fel de cadou e și cum se vede într-o fotografie?
kind: wear (bijuterie, haină, accesoriu purtat), place (obiect care stă în casă: flori, plantă, ursuleț, carte, cană, poză), food (se consumă repede), experience (bilete, o ieșire).
en: descrierea vizuală concretă în engleză, 4-12 cuvinte, cum apare în poză (ex. "a thin silver necklace with a small heart pendant", "a bouquet of red roses in a glass vase").
days: câte zile rămâne vizibil (wear/place durabile: 365; flori: 7; food: 2; experience: 0).
JSON: {"kind":"wear","en":"…","days":365}`}], {max:120, aux:true, cid:c.id}));
    Object.assign(g, {kind:['wear', 'place', 'food', 'experience'].includes(j.kind) ? j.kind : 'place', en:String(j.en || '').slice(0, 120), days:Math.max(0, Math.min(365, +j.days || 0))});
    await saveChars();
  }catch(e){jErr(e,'giftClassify');}
}
const giftsAlive = c => (c.gifts || []).filter(g => g.en && g.days && Date.now() - g.ts < g.days * 864e5);
function giftDetail(c, shot, where){   // detaliu în poză: poartă colierul / florile sunt pe masă (nu în fiecare poză)
  const alive = giftsAlive(c); if(!alive.length) return shot;
  const home = !!where && /home|bed|living|kitchen|bath|dormitor|sufragerie|bucat|acas/i.test((where.room || '') + ' ' + (where.place || '') + ' ' + (where.home ? 'home' : ''));
  const wear = alive.filter(g => g.kind === 'wear'), place = alive.filter(g => g.kind === 'place');
  const add = [];
  if(wear.length && Math.random() < .6){ const g = wear[Math.floor(Math.random() * wear.length)]; add.push(`she is wearing ${g.en} (a gift from him)`); }
  if(place.length && home && Math.random() < .5){ const g = place[Math.floor(Math.random() * place.length)]; const old = (Date.now() - g.ts) / 864e5; add.push(`visible nearby: ${g.en}${g.days <= 10 && old > g.days * .6 ? ', slightly wilted' : ''}`); }
  return add.length ? `${shot}. Small detail: ${add.join('; ')}` : shot;
}
function giftExtras(c){   // după o săptămână / o lună: o pomenește o singură dată
  for(const g of (c.gifts || []).slice().reverse()){
    const d = (Date.now() - g.ts) / 864e5, mark = d > 30 ? 30 : d > 7 ? 7 : 0;
    if(!mark || (g.rc || 0) >= mark || !g.kind || g.kind === 'food') continue;
    g.rc = mark; saveChars();
    return ` (acum ${mark === 30 ? 'o lună' : 'o săptămână'} ți-a dăruit ${g.n}${g.kind === 'wear' ? '; îl porți des' : g.kind === 'place' ? (g.days <= 10 ? '; florile s-au ofilit între timp, poate ai păstrat una' : '; e la tine acasă, la vedere') : '; a fost o amintire frumoasă'}. Dacă se potrivește, pomenește-l firesc, în treacăt)`;
  }
  return '';
}
