// Taifas — carduri, stickere, voci, stilul mesajelor și sarcinile de fundal (parte din aplicație; se încarcă după app-studio.js)
/* ───────── 🗂️ carduri de personaj ───────── */
const CARD_FIELDS = ['age', 'city', 'name', 'tag', 'aspect', 'look', 'stil', 'persona', 'speech', 'greet', 'accent', 'bg', 'aiPortrait', 'voice', 'vPitch', 'life', 'lifeOff', 'avLive', 'sendPics', 'home', 'appPrompt', 'appEn', 'frame', 'fullBox', 'appZones', 'outfitLock', 'strictIdentity', 'callLang', 'elVoice', 'elSpeed', 'elStability', 'elSimilarity', 'elModel', 'elAdaptive'];
async function exportCard(c){
  toast('Pregătesc cardul…');
  const out = {app:'taifas-card', v:1, date:new Date().toISOString(), char:{}};
  for(const k of CARD_FIELDS) if(c[k] !== undefined) out.char[k] = c[k];
  const b = c.photo ? await DB.get(c.photo) : null; if(b) out.photo = {data:await blobToB64(b), type:b.type};
  const bf = c.photoFull ? await DB.get(c.photoFull) : null; if(bf) out.full = {data:await blobToB64(bf), type:bf.type};   // 9.24
  if(c.avs){ out.avs = {}; for(const [k, key] of Object.entries(c.avs)){ const x = await DB.get(key); if(x) out.avs[k] = {data:await blobToB64(x), type:x.type}; } }
  const name = (c.name || 'personaj').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'personaj';
  const file = new File([JSON.stringify(out)], `${name}.taifas.json`, {type:'application/json'});
  if(navigator.canShare && navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file], title:c.name}); return; }catch(e){ if(e.name === 'AbortError') return; } }
  download(file, file.name);
}
// 8.20: un card venit de la altcineva e tratat ca date străine: doar tipurile așteptate, cu lungimi limitate
const CARD_TXT = {elModel:40,elAdaptive:8,elSpeed:8,elStability:8,elSimilarity:8,elVoice:80,outfitLock:500, callLang:10, name:60, tag:160, city:80, aspect:3000, look:1200, persona:100000, speech:12000, greet:1500, stil:20, bg:20, appPrompt:2500, appEn:3000, frame:10};
function cleanCardField(k, v){
  if(k === 'age') return Number.isInteger(v) && v >= 0 && v <= 130 ? v : undefined;
  const txt = (x, n) => String(x).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, '').slice(0, n).trim();
  if(CARD_TXT[k]) return typeof v === 'string' || typeof v === 'number' ? txt(v, CARD_TXT[k]) : undefined;
  if(k === 'accent') return typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined;
  if(k === 'strictIdentity' || k === 'aiPortrait' || k === 'lifeOff' || k === 'avLive' || k === 'sendPics') return typeof v === 'boolean' ? v : undefined;
  if(k === 'vPitch') return isFinite(+v) ? Math.max(.5, Math.min(2, +v)) : undefined;
  if(v && typeof v === 'object'){   // voce, program, casă: obiecte simple, mici, doar cu text și numere
    const j = JSON.stringify(v, (kk, x) => typeof x === 'string' ? txt(x, 600) : (typeof x === 'number' || typeof x === 'boolean' || x === null || typeof x === 'object') ? x : undefined);
    return j && j.length <= 20000 ? JSON.parse(j) : undefined;
  }
  return undefined;
}
async function importCard(file){
  try{
    const j = JSON.parse(await file.text());
    if(j.app !== 'taifas-card' || !j.char || !j.char.name) throw new Error('nu e un card de personaj Taifas');
    const c = {id:uid(), created:Date.now()};
    for(const k of CARD_FIELDS) if(j.char[k] !== undefined){ const v = cleanCardField(k, j.char[k]); if(v !== undefined) c[k] = v; }
    if(!c.name) throw new Error('nume invalid');
    if(chars.some(x => x.name === c.name)) c.name += ' (2)';
    if(j.photo && /^image\/(jpeg|png|webp)$/.test(j.photo.type) && typeof j.photo.data === 'string' && j.photo.data.length < 12e6) c.photo = await saveImg(b64ToBlob(j.photo.data, j.photo.type));
    if(j.full && /^image\/(jpeg|png|webp)$/.test(j.full.type) && typeof j.full.data === 'string' && j.full.data.length < 12e6) c.photoFull = await saveImg(b64ToBlob(j.full.data, j.full.type));   // 9.24
    if(j.avs && typeof j.avs === 'object'){ c.avs = {}; for(const [k, v] of Object.entries(j.avs).slice(0, 12)) if(/^\w{1,20}$/.test(k) && v && /^image\/(jpeg|png|webp)$/.test(v.type) && typeof v.data === 'string' && v.data.length < 8e6) c.avs[k] = await saveImg(b64ToBlob(v.data, v.type)); }
    chars.push(c); await saveChars(); renderHome();
    toast(`📥 ${c.name} a fost importat.`);
    charProfile(c.id);
  }catch(e){ toast('Cardul nu merge: ' + e.message, 4000); }
}
async function duplicateChar(c){
  const n = {id:uid(), created:Date.now()};
  for(const k of CARD_FIELDS) if(c[k] !== undefined) n[k] = JSON.parse(JSON.stringify(c[k]));
  n.name = c.name + ' (copie)';
  if(c.photo){ const b = await DB.get(c.photo); if(b) n.photo = await saveImg(b); }
  if(c.photoFull){ const b = await DB.get(c.photoFull); if(b) n.photoFull = await saveImg(b); }   // 9.24
  if(c.avs){ n.avs = {}; for(const [k, key] of Object.entries(c.avs)){ const b = await DB.get(key); if(b) n.avs[k] = await saveImg(b); } }
  chars.push(n); await saveChars(); renderHome();
  toast(`🧬 ${n.name} e gata, cu conversație nouă.`);
  charProfile(n.id);
}

/* ───────── 📊 Taifas Wrapped ───────── */
const STOP = new Set('faci face făcut ziceai spus care este sunt acum aici acolo pentru despre foarte doar daca dacă când cand unde cum mult multe putin puțin tine mine ceva cineva nimic totul toate toti toți asta acest aceasta această acel acea aceea dupa după inainte înainte mai iar sau dar însă insa chiar bine bună buna atunci astazi astăzi azi maine mâine fost fiind avea aveam avem aveți aveti face facem fac vreau poti poți poate trebuie pot știu stiu spune zice între intre prin lângă langa catre către fara fără'.split(' '));
async function wrapData(mo){
  const res = {mo, msgs:0, mine:0, theirs:0, days:new Set(), hours:Array(24).fill(0), per:{}, pics:0, voice:0, gifts:0, reacts:0, words:{}, emoji:{}, perDay:{}, moments:[]};
  for(const c of chars){
    for(const ch of await allChats(c)) for(const m of ch.msgs){
      if(!m.ts || m.err || m.pending) continue;
      const d = new Date(m.ts); if(d.toISOString().slice(0, 7) !== mo && dayKey(m.ts).slice(0, 7) !== mo) continue;
      if(dayKey(m.ts).slice(0, 7) !== mo) continue;
      res.msgs++; res.days.add(dayKey(m.ts)); res.hours[d.getHours()]++; res.per[c.id] = (res.per[c.id] || 0) + 1; res.perDay[dayKey(m.ts)] = (res.perDay[dayKey(m.ts)] || 0) + 1;
      if(m.role === 'user'){
        res.mine++; if(m.gift) res.gifts++; if(m.react) res.reacts++;
        for(const w of plain(m.text || '').toLowerCase().match(/[\p{L}]{4,}/gu) || []) if(!STOP.has(w)) res.words[w] = (res.words[w] || 0) + 1;
        for(const e of (m.text || '').match(/\p{Extended_Pictographic}/gu) || []) res.emoji[e] = (res.emoji[e] || 0) + 1;
      } else { res.theirs++; if(m.img) res.pics++; if(m.voice) res.voice++; }
    }
    for(const x of c.moments || []) if(x.day.slice(0, 7) === mo) res.moments.push({c, ...x});
  }
  // cea mai lungă serie de zile la rând
  const ds = [...res.days].sort(); let best = 0, run = 0, prev = null;
  for(const d of ds){ const t = new Date(d + 'T12:00').getTime(); run = prev && t - prev < 1.5 * 864e5 ? run + 1 : 1; best = Math.max(best, run); prev = t; }
  res.streak = best;
  const u = await DB.get('usage') || {months:{}}; const M = u.months[mo]; res.cost = M ? M.txt + M.img + (M.voc || 0) : 0;
  return res;
}
async function wrapMonths(){
  const set = new Set();
  for(const c of chars) for(const ch of await allChats(c)) for(const m of ch.msgs) if(m.ts) set.add(dayKey(m.ts).slice(0, 7));
  return [...set].sort().reverse();
}
const moName = mo => fmtD({month:'long', year:'numeric'}, new Date(mo + '-15T12:00'));
async function openWrapped(mo){
  const months = await wrapMonths();
  if(!months.length){ toast('Încă n-ai conversații. Revino după câteva zile de taifas.'); return; }
  mo = mo || months[0];
  closeSheet();
  const v = document.createElement('div'); v.className = 'wrapv';
  v.innerHTML = `<div class="wtop"><h2>Taifas Wrapped</h2><select id="wMo">${months.map(x => `<option value="${x}"${x === mo ? ' selected' : ''}>${esc(moName(x))}</option>`).join('')}</select><button class="ib" id="wX" aria-label="Închide">✕</button></div><div id="wBody"><p class="hint"><span class="spin"></span> Număr…</p></div>`;
  document.body.appendChild(v);
  v.querySelector('#wX').onclick = () => v.remove();
  v.querySelector('#wMo').onchange = e => { v.remove(); openWrapped(e.target.value); };
  const r = await wrapData(mo);
  const top = Object.entries(r.per).map(([id, n]) => [charById(id), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]);
  const pk = r.hours.indexOf(Math.max(...r.hours)), mx = Math.max(1, ...r.hours);
  const words = Object.entries(r.words).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  const emo = Object.entries(r.emoji).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
  const bestDay = Object.entries(r.perDay).sort((a, b) => b[1] - a[1])[0];
  const part = pk < 5 ? 'noaptea târziu 🌙' : pk < 11 ? 'dimineața ☀️' : pk < 14 ? 'la prânz 🍽️' : pk < 18 ? 'după-amiaza 🌤️' : pk < 22 ? 'seara 🌆' : 'noaptea 🌙';
  const saved = await DB.get('wrapped:' + mo);
  v.querySelector('#wBody').innerHTML = `
    <div class="wcard g1"><h3>${esc(moName(mo))}</h3><div class="big">${r.msgs.toLocaleString('ro-RO')}</div><p>mesaje schimbate: ${r.mine.toLocaleString('ro-RO')} ale tale, ${r.theirs.toLocaleString('ro-RO')} ale personajelor.</p></div>
    <div class="wgrid"><div class="wcard g2"><h3>Zile active</h3><div class="big">${r.days.size}</div></div><div class="wcard g3"><h3>Cea mai lungă serie</h3><div class="big">${r.streak}</div><p>${r.streak === 1 ? 'zi' : 'zile la rând'}</p></div></div>
    <div class="wcard g4"><h3>Ora voastră</h3><div class="big">${String(pk).padStart(2, '0')}:00</div><p>Vorbești cel mai mult ${part}.</p><div class="hours">${r.hours.map((h, i) => `<i class="${i === pk ? 'pk' : ''}" style="height:${Math.round(h / mx * 100)}%"></i>`).join('')}</div><div class="hlbl"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div>
    ${top.length ? `<div class="wcard g6"><h3>Cu cine ai vorbit cel mai mult</h3><div class="big">${esc(top[0][0].name)}</div><p>${top[0][1].toLocaleString('ro-RO')} mesaje · ${esc(relOf(top[0][0]).name)}</p><div class="wbars">${top.slice(0, 5).map(([c, n]) => `<div><span>${esc(c.name)}</span><b style="width:${Math.max(4, Math.round(n / top[0][1] * 100))}%"></b><small>${n}</small></div>`).join('')}</div></div>` : ''}
    <div class="wgrid"><div class="wcard g5"><h3>Poze primite</h3><div class="big">${r.pics}</div></div><div class="wcard g2"><h3>Mesaje vocale</h3><div class="big">${r.voice}</div></div>
      <div class="wcard g3"><h3>Cadouri trimise</h3><div class="big">${r.gifts}</div></div><div class="wcard g1"><h3>Cea mai vorbăreață zi</h3><div class="big">${bestDay ? bestDay[1] : 0}</div><p>${bestDay ? fmtD({day:'numeric', month:'long'}, new Date(bestDay[0] + 'T12:00')) : ''}</p></div></div>
    ${words.length ? `<div class="wcard g4"><h3>Cuvintele tale</h3><div class="chips">${words.map(w => `<span>${esc(w)}</span>`).join('')}</div>${emo.length ? `<p style="margin-top:10px;font-size:1.5rem">${emo.join(' ')}</p>` : ''}</div>` : ''}
    ${r.moments.length ? `<div class="wcard g6"><h3>Momentele lunii</h3>${r.moments.slice(0, 6).map(x => `<p>• ${esc(x.t)} <span style="opacity:.75">(${esc(x.c.name)})</span></p>`).join('')}</div>` : ''}
    <div class="wcard g1"><h3>Povestea lunii</h3><p id="wStory">${saved ? esc(saved) : 'Lasă-mă să scriu câteva rânduri despre luna ta în Taifas.'}</p><div class="btns" style="margin-top:10px"><button class="btn sm" id="wGen" style="background:#ffffff26;color:#fff">${saved ? '↻ Rescrie' : '✨ Scrie povestea lunii'}</button></div></div>
    <p class="hint" style="text-align:center">Cost estimat în ${esc(moName(mo))}: ${usd(r.cost)}</p>`;
  v.querySelector('#wGen').onclick = async () => {
    const b = v.querySelector('#wGen'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try{
      const facts = `Luna: ${moName(mo)}. Mesaje: ${r.msgs} (${r.mine} ale lui). Zile active: ${r.days.size}, serie maximă ${r.streak} zile. Ora preferată: ${pk}:00. Personaje: ${top.slice(0, 5).map(([c, n]) => c.name + ' (' + n + ' mesaje, ' + relOf(c).name + ')').join(', ')}. Poze primite ${r.pics}, mesaje vocale ${r.voice}, cadouri ${r.gifts}. Cuvinte frecvente: ${words.join(', ')}. Momente: ${r.moments.slice(0, 8).map(x => x.t).join(' | ')}.`;
      const out = await stream('Scrii recapitulări lunare calde și jucăușe, în română corectă, ca Spotify Wrapped.', [{role:'user', text:`${facts}\n\nScrie un paragraf de 4-6 propoziții, la persoana a II-a (către ${S.userName.trim() || 'utilizator'}), cald și cu umor fin, despre luna lui în Taifas. Fără liste, fără titlu.`}], {max:400, aux:true});
      const t = faraLiniute(plain(out)).trim(); if(t){ await DB.set('wrapped:' + mo, t); v.querySelector('#wStory').textContent = t; b.textContent = '↻ Rescrie'; }
    }catch(e){ toast('N-a mers: ' + e.message, 3500); b.textContent = '✨ Scrie povestea lunii'; }
    b.disabled = false;
  };
}
/* ───────── ✨ efecte ───────── */
const fxOn = () => S.fx !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function fxLayer(){ let l = $('#fx'); if(!l){ l = document.createElement('div'); l.id = 'fx'; document.body.appendChild(l); } return l; }
function fxBurst(e, n = 12){
  if(!fxOn()) return;
  const l = fxLayer();
  for(let i = 0; i < n; i++){
    const p = document.createElement('span'); p.className = 'fxp'; p.textContent = e;
    p.style.left = (10 + Math.random() * 80) + '%'; p.style.fontSize = (18 + Math.random() * 16) + 'px';
    p.style.setProperty('--x', (Math.random() * 80 - 40) + 'px'); p.style.setProperty('--r', (Math.random() * 60 - 30) + 'deg'); p.style.setProperty('--d', (2.2 + Math.random() * 1.4) + 's');
    p.style.animationDelay = (Math.random() * .5) + 's';
    l.appendChild(p); setTimeout(() => p.remove(), 4500);
  }
}
function fxConfetti(n = 70){
  if(!fxOn()) return;
  const l = fxLayer(), col = ['#ff4f9a', '#9b5cff', '#22c3a6', '#ffb020', '#4f8cff', '#ff6b4a', '#ffe66d'];
  for(let i = 0; i < n; i++){
    const p = document.createElement('i'); p.className = 'fxc';
    p.style.left = Math.random() * 100 + '%'; p.style.background = col[i % col.length];
    p.style.setProperty('--x', (Math.random() * 120 - 60) + 'px'); p.style.setProperty('--r', (360 + Math.random() * 720) + 'deg'); p.style.setProperty('--d', (2 + Math.random() * 1.6) + 's');
    p.style.animationDelay = (Math.random() * .6) + 's';
    l.appendChild(p); setTimeout(() => p.remove(), 4800);
  }
}
// vreme în chat, după scenă: ploaie sau zăpadă discretă
function setWeather(scene){
  let w = $('#vChat .wx');
  const t = String(scene || '').toLowerCase();
  const kind = !fxOn() ? '' : /ploai|plou|furtun|burni|rain|storm/.test(t) ? 'rain' : /zăpad|zapad|ninge|ninsoare|snow|viscol/.test(t) ? 'snow' : '';
  if(!kind){ if(w) w.remove(); return; }
  if(w && w.classList.contains(kind)) return;
  if(w) w.remove();
  w = document.createElement('div'); w.className = 'wx ' + kind;
  const n = kind === 'rain' ? 45 : 35;
  for(let i = 0; i < n; i++){
    const d = document.createElement('i'); d.style.left = Math.random() * 110 + '%';
    d.style.setProperty('--d', (kind === 'rain' ? .6 + Math.random() * .6 : 6 + Math.random() * 6) + 's');
    d.style.setProperty('--x', (Math.random() * 60 - 30) + 'px');
    d.style.animationDelay = (-Math.random() * 8) + 's'; d.style.opacity = kind === 'rain' ? .5 : .4 + Math.random() * .5;
    w.appendChild(d);
  }
  $('#vChat').insertBefore(w, $('#chTop'));
}

/* ───────── 🃏 carduri vii ───────── */
function cardStatus(c){
  const parts = [], lf = lifeNow(c);
  if(lf && lf.w) parts.push(LIFE_E[lf.b] + ' ' + lf.w);
  if(c.moodNow && Date.now() - c.moodNow.ts < 12 * 36e5) parts.push(c.moodNow.t);
  return parts.length ? `<span class="cst">${esc(parts.join(' · '))}</span>` : '';
}

/* ───────── 🪄 tranziție: poza de pe card „zboară” în antetul chatului ───────── */
async function openWithFly(o){
  const src = o.querySelector('img');
  const from = src && src.complete && src.naturalWidth ? src.getBoundingClientRect() : null;
  const url = from ? (src.currentSrc || src.src) : '';
  flyNext = !!from && fxOn();
  await openChat(o.dataset.open);
  if(!from || !fxOn()) return;
  const av = $('#chAv'); if(!av) return;
  const to = av.getBoundingClientRect(); if(!to.width) return;
  const f = document.createElement('img'); f.className = 'flyav'; f.src = url;
  Object.assign(f.style, {left:from.left + 'px', top:from.top + 'px', width:from.width + 'px', height:from.height + 'px', borderRadius:'18px'});
  document.body.appendChild(f); av.style.visibility = 'hidden';
  const a = f.animate([{left:from.left + 'px', top:from.top + 'px', width:from.width + 'px', height:from.height + 'px', borderRadius:'18px', opacity:1},
    {left:to.left + 'px', top:to.top + 'px', width:to.width + 'px', height:to.height + 'px', borderRadius:'50%', opacity:1}], {duration:380, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards'});
  const end = () => { av.style.visibility = ''; f.remove(); };
  a.onfinish = end; setTimeout(end, 700);
}

/* ───────── 😺 stickere ───────── */
const STK = [['râde', 'laughing out loud, eyes closed with joy'], ['face cu ochiul', 'winking playfully with a cheeky smile'], ['o inimă', 'holding a big red heart, sweet smile'],
  ['doarme', 'sleeping peacefully with a tiny pillow, zzz'], ['surprins', 'surprised, wide eyes, hands on cheeks'], ['îmbufnat', 'pouting, arms crossed, grumpy but cute'],
  ['super', 'giving an enthusiastic thumbs up'], ['salut', 'waving hello happily']];
function drawStk(c){
  const box = $('#pfStk'); if(!box) return;
  const can = S.imgProv !== 'none' && c.photo, has = (c.stickers || []).length;   // 11.6 (S1)
  if(!can && !has){ box.innerHTML = `<p style="color:var(--tx3);font-size:.88rem;margin:0">Disponibile pentru personajele cu poză de profil (cu pozele pornite): 8 stickere cu fața lui, pe care vi le trimiteți în chat.</p>`; return; }
  box.innerHTML = `${has ? `<div class="stkgrid" style="padding:0 0 10px">${c.stickers.map(x => `<button data-view="${esc(x.k)}"><img data-k="${esc(x.k)}" alt="${esc(x.l)}"></button>`).join('')}</div>` : ''}
    ${can ? `<div class="btns jbtn"><button class="btn sm" id="stkGen">${has ? '✨ Refă stickerele' : '✨ Generează 8 stickere'}</button></div>` : ''}
    <p class="hint" style="margin-top:6px">${has ? `Le trimiți din ＋ în chat; și ${esc(c.name)} trimite câte unul, rar.` : `Generate o singură dată (~${usd(rwPer() * 8)}).`}</p>`;
  hydrate(box);
  box.onclick = e => { const v = e.target.closest('[data-view]'); if(v) viewImg(v.dataset.view, c.stickers.map(x => x.k)); };
  const g = $('#stkGen'); if(g) g.onclick = () => genStickers(c);
}
async function genStickers(c){ return jobRun(`stickerele lui ${c.name}`, () => genStickers0(c)); }   // 13.4
async function genStickers0(c){
  if(busy){ toast('Așteaptă să termine răspunsul.'); return; }
  const b = $('#stkGen'); if(b){ b.disabled = true; b.innerHTML = '<span class="spin"></span> 0/8'; }
  const ref = await DB.get(c.photo); if(!ref){ toast('Nu găsesc poza de profil.'); return; }
  const old = c.stickers || [], out = []; let ok = 0;
  for(const [l, desc] of STK){
    try{
      const prompt = `A cute sticker of the same person as in the reference image (keep the face, hair and identity recognizable), cartoon sticker style with a thick white outline, bust only, ${desc}, plain soft pastel background, centered, no text.`;
      let bl = await genImage(prompt, ref, null, null, {why:'profil'});
      try{ bl = await toJpeg(bl, 512, .88); }catch(e){jErr(e,'genStickers0');}
      out.push({l, k:await saveImg(bl)}); ok++;
      addUsage(c.id, imgPrice(), 'img', null, 'stickere');
      if(b && document.body.contains(b)) b.innerHTML = `<span class="spin"></span> ${ok}/8`;
    }catch(e){ toast('Un sticker n-a mers: ' + e.message, 3500); if(e.cap) break; }
  }
  if(ok){ for(const x of old) delImg(x.k).catch(e => jErr(e,'genStickers0')); c.stickers = out; await saveChars(); toast(`😺 ${ok} stickere gata!`); fxBurst('😺', 8); }
  if(profIs(c)) drawStk(c);
}
async function stickerSheet(){   // 12.3: ale lui + ale tale (colecția ta, în toate chaturile)
  const c = cur; if(!c) return;
  if(busy && live && live.ch === chat){ toast('Așteaptă răspunsul.'); return; }
  const mine = await myStkLoad(), his = c.stickers || [], canGen = S.imgProv !== 'none' && c.photo;
  openSheet(`<h4>😺 Stickere</h4>
    ${his.length ? `<div class="stkh">Cu ${esc(c.name)}</div><div class="stkgrid">${his.map((x, k) => `<button data-st="${k}" aria-label="${esc(x.l)}"><img data-k="${esc(x.k)}" alt=""></button>`).join('')}</div>`
      : canGen ? `<div class="stkh">Cu ${esc(c.name)}<button class="btn sm" id="stkGenGo" type="button">✨ Fă-le din profil</button></div>` : ''}
    <div class="stkh">Ale mele${mine.length ? '<button class="btn sm" id="myStkEd" type="button">✏️ Editează</button>' : ''}</div>
    <div class="stkgrid" id="myStkG"><button class="stkadd" id="myStkAdd" type="button"><b>＋</b><small>Din poza ta</small></button>${mine.map((x, k) => `<button class="mine" data-ms="${k}" aria-label="${esc(x.l)}"><img data-k="${esc(x.k)}" alt=""></button>`).join('')}</div>`);
  hydrate($('.sheet'));
  const send = async st => {
    closeSheet(); if(busy){ toast('Așteaptă să termine răspunsul.'); return; }
    chat.msgs.push({id:uid(), role:'user', sticker:st, ts:Date.now()});
    await saveChat(); renderMsgs(true); relBump(c, 1, 'msg');
    await reply();
  };
  $$('.sheet [data-st]').forEach(b => b.onclick = () => { const x = his[+b.dataset.st]; if(x) send({k:x.k, l:x.l}); });
  let ed = false;
  $$('.sheet [data-ms]').forEach(b => b.onclick = async () => {
    const x = mine[+b.dataset.ms]; if(!x) return;
    if(ed){ myStk = (myStk || []).filter(y => y !== x); await myStkSave(); b.remove(); toast('Scos din stickerele tale (în mesajele trimise rămâne).'); return; }
    send({k:x.k, l:x.l, mine:1});
  });
  const e = $('#myStkEd'); if(e) e.onclick = () => { ed = !ed; $('#myStkG').classList.toggle('ed', ed); e.textContent = ed ? '✓ Gata' : '✏️ Editează'; };
  $('#myStkAdd').onclick = () => myStkAdd(true);
  const g = $('#stkGenGo'); if(g) g.onclick = () => { closeSheet(); charProfile(c.id); };
}
/* 😺 12.3: stickerele tale. Din poza ta, aplicația decupează singură persoana (în telefon, același model ca adâncimea din apelul video)
   și pune contur alb; sau păstrezi toată poza, rotunjită. Personajul „vede” stickerul prin descriere (scrisă de tine sau citită
   o singură dată din poză). Colecția stă în baza de date (`mystk`), intră în backup și e aceeași în toate chaturile. */
let myStk = null;
async function myStkLoad(){ if(!myStk){ const v = await DB.get('mystk').catch(e => (jErr(e,'myStkLoad'),null)); myStk = Array.isArray(v) ? v.filter(x => x && x.k) : []; } return myStk; }
async function myStkSave(){ await DB.set('mystk', myStk || []); }
const stkCanvas = n => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
const cvBlob = cv => new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('canvas')), 'image/png'));
function stkFrame(src, bx, by, bw, bh){   // persoana decupată, încadrată pe 512×512, cu contur alb și o umbră ușoară
  const N = 512, pad = 26, sc = Math.min((N - 2 * pad) / bw, (N - 2 * pad) / bh), dw = bw * sc, dh = bh * sc, dx = (N - dw) / 2, dy = (N - dh) / 2;
  const body = stkCanvas(N), bc = body.getContext('2d'); bc.imageSmoothingQuality = 'high'; bc.drawImage(src, bx, by, bw, bh, dx, dy, dw, dh);
  const wh = stkCanvas(N), w = wh.getContext('2d'); w.drawImage(body, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#fff'; w.fillRect(0, 0, N, N);
  const out = stkCanvas(N), o = out.getContext('2d');
  o.save(); o.shadowColor = 'rgba(0,0,0,.35)'; o.shadowBlur = 12; o.shadowOffsetY = 4; o.drawImage(wh, 0, 0); o.restore();
  for(let a = 0; a < 24; a++){ const t = a / 24 * Math.PI * 2; o.drawImage(wh, Math.cos(t) * 9, Math.sin(t) * 9); }
  o.drawImage(body, 0, 0); return out;
}
async function stkCut(im){   // null dacă nu găsește o persoană (decupajul e pentru oameni)
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  let mask = null; try{ mask = await segMask(im); }catch(e){jErr(e,'stkCut'); return null; }
  if(!mask || mask.length < 65536) return null;
  const mc = stkCanvas(256), mx = mc.getContext('2d'), id = mx.createImageData(256, 256);
  let n = 0, x0 = 256, y0 = 256, x1 = -1, y1 = -1;
  for(let i = 0; i < 65536; i++){ const a = smooth01(.35, .65, mask[i]); id.data[i * 4 + 3] = Math.round(a * 255);
    if(a > .5){ n++; const x = i % 256, y = (i / 256) | 0; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } }
  if(n < 65536 * .03) return null;
  mx.putImageData(id, 0, 0);
  const full = document.createElement('canvas'); full.width = W; full.height = H; const fc = full.getContext('2d');
  fc.drawImage(im, 0, 0, W, H); fc.globalCompositeOperation = 'destination-in'; fc.imageSmoothingEnabled = true; fc.drawImage(mc, 0, 0, W, H);
  return stkFrame(full, x0 / 256 * W, y0 / 256 * H, (x1 - x0 + 1) / 256 * W, (y1 - y0 + 1) / 256 * H);
}
function stkWhole(im){   // toată poza: pătratul din mijloc, colțuri rotunjite, chenar alb
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, sq = Math.min(W, H), N = 512, m = 14, r = 70, b = 9;
  const out = stkCanvas(N), o = out.getContext('2d');
  const rr = (x, y, w, h, R) => { o.beginPath(); if(o.roundRect) o.roundRect(x, y, w, h, R); else o.rect(x, y, w, h); };
  o.save(); o.shadowColor = 'rgba(0,0,0,.35)'; o.shadowBlur = 12; o.shadowOffsetY = 4; o.fillStyle = '#fff'; rr(m, m, N - 2 * m, N - 2 * m, r); o.fill(); o.restore();
  o.save(); rr(m + b, m + b, N - 2 * (m + b), N - 2 * (m + b), r - b); o.clip(); o.drawImage(im, (W - sq) / 2, (H - sq) / 2, sq, sq, m + b, m + b, N - 2 * (m + b), N - 2 * (m + b)); o.restore();
  return out;
}
async function stkDescribe(im){   // o singură dată, pe modelul mic: ce se vede (ca personajul să știe ce i-ai trimis)
  const cv = stkCanvas(384), W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, sq = Math.min(W, H);
  cv.getContext('2d').drawImage(im, (W - sq) / 2, (H - sq) / 2, sq, sq, 0, 0, 384, 384);
  const out = await stream('Descrii scurt o imagine pentru un sticker. Răspunzi doar cu descrierea.', [{role:'user', image:cv.toDataURL('image/jpeg', .8).split(',')[1],
    text:'Ce se vede în poza asta? În română, cel mult 8 cuvinte, fără punct la final (ex. „un bărbat care face cu ochiul”, „o pisică somnoroasă pe canapea”).'}], {max:60, aux:true});
  return faraLiniute(String(out || '').replace(/["„”\n]/g, ' ').replace(/\s+/g, ' ').trim()).replace(/[.\s]+$/, '').slice(0, 60);
}
function myStkAdd(sendAfter){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if(f) myStkEdit(f, sendAfter); };
  inp.click();
}
async function myStkEdit(file, sendAfter){
  let im; try{ im = await loadImgEl(URL.createObjectURL(await toJpeg(file, 1280, .92))); }catch(e){jErr(e,'myStkEdit'); toast('Poza nu se poate deschide.'); return; }
  openSheet(`<h4>😺 Sticker nou</h4><div class="stkmk"><button class="stkopt" data-o="cut" type="button" disabled><span class="spin"></span><small>✂️ Decupat</small></button><button class="stkopt on" data-o="all" type="button"><small>⬜ Toată poza</small></button></div>
    <div class="pad"><label>Ce e pe el <small style="color:var(--tx3)">(așa îl „vede” personajul)</small></label><input id="stkL" maxlength="60" placeholder="ex. eu râzând · pisica mea · cafeaua de dimineață">
    <p class="hint" id="stkHint">Caut persoana din poză, ca s-o decupez…</p>
    <div class="btns" style="margin-top:10px"><button class="btn" data-close>Renunță</button><button class="btn${sendAfter && cur ? '' : ' pri'}" id="stkSave">💾 Păstrează</button>${sendAfter && cur ? '<button class="btn pri" id="stkSend">Trimite</button>' : ''}</div></div>`);
  const sh = $('.sheet'), opt = {all:stkWhole(im), cut:null}; let pick = 'all', auto = '', typed = false;
  const show = (o, cv) => { const b = sh.querySelector(`[data-o="${o}"]`); if(!b) return; const sp = b.querySelector('.spin'); if(sp) sp.remove(); let i = b.querySelector('img'); if(!i){ i = document.createElement('img'); i.alt = ''; b.prepend(i); } i.src = cv.toDataURL('image/png'); b.disabled = false; };
  const sel = o => { pick = o; sh.querySelectorAll('.stkopt').forEach(x => x.classList.toggle('on', x.dataset.o === o)); };
  show('all', opt.all);
  sh.querySelectorAll('.stkopt').forEach(b => b.onclick = () => { if(!b.disabled) sel(b.dataset.o); });
  const inp = $('#stkL'); inp.oninput = () => { typed = true; };
  stkCut(im).then(cv => { if(!sh.isConnected) return; const h = $('#stkHint');
    if(cv){ opt.cut = cv; show('cut', cv); sel('cut'); if(h) h.textContent = 'Am decupat persoana și i-am pus contur alb. Poți alege și toată poza.'; }
    else { const b = sh.querySelector('[data-o="cut"]'); if(b) b.remove(); if(h) h.textContent = 'N-am găsit o persoană de decupat (decupajul merge pe oameni): rămâne toată poza, rotunjită.'; } }).catch(e => jErr(e,'myStkEdit'));
  stkDescribe(im).then(t => { auto = t || ''; if(auto && sh.isConnected && !typed && !inp.value) inp.value = auto; }).catch(e => jErr(e,'myStkEdit'));
  const save = async () => {
    const cv = opt[pick] || opt.all, l = (inp.value || '').trim() || auto || 'un sticker';
    const k = await saveImg(await cvBlob(cv)); await myStkLoad();
    const x = {k, l:l.slice(0, 60), at:Date.now()}; myStk.unshift(x); await myStkSave(); return x;
  };
  $('#stkSave').onclick = async e => { e.currentTarget.disabled = true; await save(); closeSheet(); toast('😺 Sticker păstrat: îl găsești în ＋ → Stickere, în orice chat.', 3500); };
  const sd = $('#stkSend'); if(sd) sd.onclick = async () => {
    sd.disabled = true; const x = await save(); closeSheet();
    if(!cur || !chat) return; if(busy){ toast('Păstrat. Așteaptă răspunsul, apoi trimite-l.'); return; }
    chat.msgs.push({id:uid(), role:'user', sticker:{k:x.k, l:x.l, mine:1}, ts:Date.now()});
    await saveChat(); renderMsgs(true); relBump(cur, 1, 'msg'); await reply();
  };
}

/* ───────── ✍️ îmbunătățește-mi mesajul ───────── */
const POLISH = [['✅', 'Corectează', 'Corectează doar gramatica, punctuația și diacriticele. Nu schimba cuvintele sau tonul.'],
  ['🤗', 'Mai cald', 'Fă-l mai cald și mai afectuos, păstrând ce spun.'], ['😜', 'Mai jucăuș', 'Fă-l mai jucăuș și cu umor, păstrând ce spun.'],
  ['✂️', 'Mai scurt', 'Fă-l mai scurt și mai la obiect.'], ['📝', 'Mai detaliat', 'Dezvoltă-l puțin, cu un detaliu sau o întrebare în plus, păstrând ce spun.']];
function polishSheet(){
  const t = $('#inp').value.trim(); if(!t) return;
  openSheet(`<h4>✨ Îmbunătățește-mi mesajul</h4><div class="fbopts">${POLISH.map((x, k) => `<button data-pl="${k}">${x[0]} ${esc(x[1])}</button>`).join('')}</div><div class="pad" id="plOut"></div>`);
  $$('.sheet [data-pl]').forEach(b => b.onclick = () => runPolish(t, POLISH[+b.dataset.pl]));
}
async function runPolish(t, opt){
  const box = $('#plOut'); if(!box) return;
  box.innerHTML = '<p class="hint"><span class="spin"></span> Rescriu…</p>';
  try{
    const u = S.userName.trim() || 'utilizatorul';
    const out = await stream('Rescrii mesaje de chat în română corectă, cu diacritice. Răspunzi DOAR cu mesajul rescris, fără ghilimele și fără explicații.', [{role:'user', text:
      `Mesajul lui ${u} către ${cur.name}:\n${t}\n\n${opt[2]} Păstrează persoana I, acțiunile dintre *asteriscuri* (rescrise la fel de natural) și sensul. Nu adăuga lucruri pe care el nu le-a spus.`}], {max:400, cid:cur.id, aux:true});
    const r = faraLiniute(String(out).trim().replace(/^["„]|["”]$/g, ''));
    if(!r) throw new Error('n-a ieșit nimic');
    box.innerHTML = `<div class="polres">${esc(r)}</div><div class="btns"><button class="btn" id="plAgain">↻ Altă variantă</button><button class="btn pri" id="plUse">Folosește</button></div>`;
    $('#plUse').onclick = () => { $('#inp').value = r; autoSize(); updateComposer(); closeSheet(); $('#inp').focus(); };
    $('#plAgain').onclick = () => runPolish(t, opt);
  }catch(e){ box.innerHTML = `<p class="hint" style="color:var(--err)">N-a mers: ${esc(e.message)}</p>`; }
}
// alegi una din cele 3 variante; dacă închizi meniul, rămâne prima
function pickVariant(outs, signal){
  return new Promise((res, rej) => {
    const show = t => fmtMsg(stripMood(stripReact(t)).replace(AI_VOICE, '🎙️ '));
    // 9.31: cea mai naturală (local, fără cost) e marcată; dacă închizi fără să alegi, rămâne ea
    const sc = outs.map(humanScore), top = Math.max(...sc), best = sc.filter(x => x === top).length === 1 ? sc.indexOf(top) : 0, mark = sc.filter(x => x === top).length === 1;
    openSheet(`<h4>🎰 Alege varianta care-ți place</h4><div class="vpicks">${outs.map((t, k) => `<button class="vpk${mark && k === best ? ' vhum' : ''}" data-vk="${k}"><div class="vh">VARIANTA ${k + 1}${mark && k === best ? '<em>🧑 cea mai naturală</em>' : ''}<span>Alege ›</span></div>${show(t)}</button>`).join('')}</div>`);
    let done = false;
    const fin = k => { if(done) return; done = true; obs.disconnect(); closeSheet(); res(k); };
    $$('.sheet [data-vk]').forEach(b => b.onclick = () => fin(+b.dataset.vk));
    // meniul închis din afară (atingere pe fundal sau Înapoi): rămâne prima variantă
    const obs = new MutationObserver(() => { if(!$('.sheet [data-vk]')) fin(best); });
    obs.observe(document.body, {childList:true});
    if(signal) signal.addEventListener('abort', () => { if(!done){ done = true; obs.disconnect(); closeSheet(); rej(new DOMException('Oprit', 'AbortError')); } });
  });
}
// 8.17.1: „îți scrie primul” în trepte: 8h → încă 24h → încă 72h fără răspuns de la tine, apoi tace până îi scrii
const PRO_STEPS = [PRO_H, 24, 72];
function proState(ch){
  const ms = (ch && ch.msgs) || [];
  if(!ms.some(m => m.role === 'user')) return null;               // n-ați vorbit niciodată: nu insistă
  const last = ms[ms.length - 1];
  if(!last || last.err || last.pending || last.role === 'user') return null;
  let k = 0;
  for(let i = ms.length - 1; i >= 0 && ms[i].role !== 'user'; i--) if(ms[i].pro && !ms[i].sched) k++;
  if(k >= PRO_STEPS.length) return null;
  return {k, last, due:(last.ts || Date.now()) + PRO_STEPS[k] * 36e5};
}
// 9.96: cât de des îi răspunzi în ora următoare unui mesaj trimis de ea singură (ca să știm dacă merită pus în cache).
//       Cache-ul îl scrie la 2×; dacă răspunzi în ora asta, răspunsul tău îl citește la 5% în loc să rescrie tot (încă 2×).
function proLikely(c, ch){
  if(S.proCache === 'off') return false;
  if(S.proCache === 'on') return true;
  if(chat === ch && !document.hidden) return true;   // ești chiar în conversația ei
  const st = S.proStat || {n:0, r:0};
  return st.n >= 4 && st.r / st.n >= .5;
}
function proCount(ch, m){
  if(!m || m.proN) return; m.proN = 1;
  const st = S.proStat = S.proStat || {n:0, r:0}; st.n++;
  if(st.n > 30){ st.n = Math.round(st.n / 2); st.r = Math.round(st.r / 2); }   // contează mai mult ce faci acum
  saveSettings();
}
function proReplied(ch, idx, um){
  const prev = ch.msgs.slice(0, idx).reverse().find(x => x.role === 'ai' || x.role === 'user' && x !== um);
  if(!prev || prev.role !== 'ai' || !prev.pro || !prev.proN || prev.proR) return;
  prev.proR = 1;
  if((um.ts || Date.now()) - (prev.ts || 0) < 55 * 60e3){ const st = S.proStat = S.proStat || {n:0, r:0}; st.r = Math.min(st.n, st.r + 1); saveSettings(); }
}
function proNote(c, st){
  const u = S.userName.trim() || 'utilizatorul', h = (Date.now() - (st.last.ts || Date.now())) / 36e5;
  const ore = gapText(h * 36e5);   // 17.69: „12 ore”, nu „12 de ore”
  const how = st.k === 0 ? 'ca și cum reiei legătura după pauza asta, pornind de la ce vorbeați sau de la ce a rămas promis între voi'
    : st.k === 1 ? `i-ai mai scris o dată și nu ți-a răspuns; scrie-i iar, scurt, în felul tău (poate îți lipsește, poate ești curioasă ce face), fără reproșuri apăsate`
    : `de câteva ori nu ți-a răspuns; trimite-i un ultim mesaj scurt și cald, fără să insiști, lăsând ușa deschisă`;
  return `(Notă de regie, nu o menționa ca atare: au trecut ${ore} de la ultimul mesaj din conversație. Acum e ${fmtD({hour:'2-digit', minute:'2-digit'}, new Date())}. Scrie-i tu primul lui ${u}, natural, ${how}.)`;
}
function maybeProactive(){
  if(S.pro !== 'on' || busy || !aiReady() || !chat.msgs.length) return;
  if((cur.sched || []).some(x => x.at <= Date.now())) return;
  if(prewL && prewL.some(w => w.cid === cur.id && w.at <= Date.now())){ prewDeliver().catch(e => jErr(e,'maybeProactive')); return; }
  const st = proState(chat);
  if(!st || Date.now() < st.due) return;
  const lf = lifeNow(cur); if(lf && lf.b === 2) return;   // doarme
  reply(null, {pro:true, note:proNote(cur, st)});
}
// 8.17.1: înainte îți scria doar când deschideai chiar conversația ei; acum verifică toate personajele, din fundal
let proRun = false;
async function proSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(proRun || busy || S.pro !== 'on' || !bgReady() || locked) return;
  proRun = true;
  try{
    await prewDeliver();
    const cand = chars.filter(c => c.lastAt && Date.now() - c.lastAt < 21 * 864e5).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    let done = 0;
    for(const c of cand){
      if(done >= 2 || busy || document.hidden) break;
      if((c.sched || []).length && c.sched.some(x => x.at <= Date.now() + 30 * 60e3)) continue;   // are deja un mesaj promis
      const lf = lifeNow(c); if(lf && lf.b === 2) continue;
      const tid = c.thread || 'main';
      const open = cur === c && chat && (chat.tid || 'main') === tid;
      const ch = open ? chat : (live && live.c.id === c.id && (live.ch.tid || 'main') === tid) ? live.ch : await loadChat(c, tid);
      const st = proState(ch);
      if(!st || Date.now() < st.due) continue;
      await reply(null, {c, ch, pro:true, note:proNote(c, st)});
      done++;
      if(!$('#vHome').hidden) renderHome();
    }
  }catch(e){jErr(e,'proSweep');} finally { proRun = false; }
}
/* 17.19: angajații fabricii îți scriu din proprie inițiativă, în conversația lor obișnuită (cel mult 2 pe zi de fabrică, la minimum
   3 ore între ele; același om, o dată la 20 de ore). Nu peste o conversație în curs și nu peste un mesaj la care n-ai răspuns. */
let fxRun = false, fxTry = 0;
async function fxSweep(){
  await idleGate();
  if(fxRun || busy || S.pro !== 'on' || !bgReady() || locked || document.hidden || Date.now() - fxTry < 20 * 60e3) return false;
  const list = window.TaifasFabrica?.initiativePick?.() || []; if(!list.length) return false;
  fxRun = true;
  try{
    for(const p of list){
      const c = charById(p.cid); if(!c || busy) continue;
      if((c.sched || []).some(x => x.at <= Date.now() + 30 * 60e3)) continue;
      const tid = c.thread || 'main', open = cur === c && chat && (chat.tid || 'main') === tid;
      const ch = open ? chat : await loadChat(c, tid), last = ch.msgs[ch.msgs.length - 1];
      if(last && (last.pending || last.err || last.role === 'user' || Date.now() - (last.ts || 0) < 60 * 60e3 || (last.pro && Date.now() - (last.ts || 0) < 48 * 36e5))) continue;
      if(busy) return false;
      fxTry = Date.now();
      await reply(null, {c, ch, pro:true, note:p.note(S.userName.trim() || 'utilizatorul')});
      const m = ch.msgs[ch.msgs.length - 1];
      if(!m || m === last || m.role !== 'ai' || m.err || m.pending || !String(m.text || '').trim()) return false;
      await window.TaifasFabrica.initiativeDone(p, m.text);
      if(!$('#vHome').hidden) renderHome();
      return true;
    }
  }catch(e){ console.warn('Fabrica: mesajul din proprie inițiativă', e); } finally { fxRun = false; }
  return false;
}
function newChat(){ return {msgs:[], summary:'', sumUpTo:0}; }
function greetMsg(c){ return {id:uid(), role:'ai', text:c.greet, alts:[c.greet], alt:0, ts:Date.now()}; }

// 8.9: „scrie…” ca bulă vie în conversație
function typingNow(){ return !!(busy && live && cur && chat && live.ch === chat && live.typing !== false && !live.photo && !chat.msgs.some(m => m.pending && m.text && !m.hold)); }
function typingHTML(){
  if(!typingNow()) return '';
  return `<div class="mw typrow"><div class="m ai">${avatarHTML(cur)}${duoOn(cur) ? `<small class="duoty">${esc(duoNm(cur, 0).split(' ')[0])} și ${esc(duoNm(cur, 1).split(' ')[0])} scriu…</small>` : ''}<div class="bub tdots${live.rec ? ' rec' : ''}">${live.rec ? '<span class="tmic">🎙️</span><span class="twave">' + '<i></i>'.repeat(5) + '</span>' : '<i></i><i></i><i></i>'}</div></div></div>`;
}
function syncTyping(){
  const box = $('#msgs'); if(!box || $('#vChat').hidden) return;
  const has = box.querySelector('.typrow'), want = typingNow();
  if(want && !has){ const near = box.scrollHeight - box.scrollTop - box.clientHeight < 160; box.insertAdjacentHTML('beforeend', typingHTML()); hydrate(box); if(near) box.scrollTop = box.scrollHeight; }
  else if(!want && has) has.remove();
  else if(want && has && !!has.querySelector('.rec') !== !!live.rec){ has.outerHTML = typingHTML(); hydrate(box); }
}
// 9.13: locul pozei, rezervat dinainte la dimensiunea ei, cu o versiune mică estompată până vine poza
// 17.4: raportul de aspect al pozei pentru cutia din chat (lățimea cutiei urmează poza; fără benzi, fără decupaj)
function picAR(k){ const mt = imeta[k]; return mt && mt.w && mt.h ? ` style="--ar:${(mt.w / mt.h).toFixed(4)}"` : ''; }
function picAttr(k, own){
  const mt = imeta[k]; if(!mt) return ' data-t="m"';
  const st = [mt.lq ? `background-image:url(${mt.lq});background-size:cover` : '', mt.w && mt.h ? `aspect-ratio:${mt.w}/${mt.h}` : ''].filter(Boolean).join(';');   // 17.4: mereu raportul real (înainte: 3/4 fix, decupa)
  return ' data-t="m"' + (st ? ` style="${st}"` : '');
}
function msgHTML(m, i, lastAi, anim, g = ''){
  const me = m.role === 'user';
  if(m.pending && (!m.text || m.hold)) return '';            // „scrie…” apare în bara de jos
  const seen = me && (m.seen || chat.msgs.slice(i + 1).some(x => x.role === 'ai' && !x.pending));
  const tm = `<span class="tm">${hhmm(m.ts)}${me ? `<i class="tick${seen ? ' seen' : ''}">${seen ? '✓✓' : '✓'}</i>` : ''}</span>`;
  let inner, cls = me ? 'me' : 'ai';
  if(m.pendingImg){ const stg = live && live.ch === chat && live.stage || {t:'✨ Se pregătește', p:8, pv:0}, pcx = duoOn(cur) && m.who != null ? duoChar(cur, m.who) || cur : cur;   // 14.3
    inner = `<div class="picload">${pcx.photo ? `<img class="plbg" data-k="${esc(photoNow(pcx))}" alt="">` : ''}<div class="plgrain"></div><div class="plin"><span class="shut"><i></i></span><b>${esc(m.duoBoth ? duoNm(cur, 0) + ' și ' + duoNm(cur, 1) + ' îți fac' : pcx.name + ' îți face')} o poză</b><small>${esc(whereIn(chat.where) || 'se aranjează…')}</small><span class="plst">${esc(stg.t)}</span><span class="plbar"><i style="width:${stg.pv || 0}%"></i></span><span class="plpct">${Math.floor(stg.pv || 0)}%</span></div></div>`; cls += ' picm'; }
  else if(m.err) inner = `<div style="min-width:0;max-width:100%;overflow-wrap:anywhere;box-sizing:border-box" class="bub err${m.errKind === 'flag' ? ' flag' : ''}">${m.errKind === 'flag' ? '🚫' : '⚠️'} ${esc(m.err)}${m.reviewImg ? `<div><small>Diagnostic local — fotografia nu este publicată.</small><img class="pic" style="max-width:100%;border-radius:8px" data-k="${esc(m.reviewImg)}" alt="Fotografie pentru verificare"><details style="min-width:0;max-width:100%;overflow:hidden;overflow-wrap:anywhere"><summary>Diagnostic complet</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%">${esc(photoDetails62(m))}</p>${photoReferenceThumbs(m)}</details><button class="btn sm" data-review-reeval>Reevaluează fotografia</button> <button class="btn sm" data-review-accept>Acceptă manual</button> <button class="btn sm" data-review-delete>Șterge fotografia</button></div>` : ''}</div>`;
  else if(m.img && !me){
    cls += ' picm';
    const fresh = !devDone.has(m.img) && m.ts && Date.now() - m.ts < 3 * 60e3;   // poza abia sosită „se developează”
    const loc = whereIn(m.where);
    inner = `<div class="picbox${fresh ? ' flash' : ''}"${picAR(m.img)}><img class="pic big${fresh ? ' dev' : ''}" data-k="${esc(m.img)}"${picAttr(m.img, false)} data-view="${esc(m.img)}" alt="">${m.vid ? '<button type="button" class="chatMediaPlay" data-chat-media="video" aria-label="Redă clipul">▶</button>' : clipPre.has(m.id) ? '<button type="button" class="chatMediaPlay" data-clip-pre aria-label="Vezi clipul cât se verifică">▶</button>' : ''}<button type="button" class="chatMediaInfo" data-chat-media="${m.vid ? 'video' : 'photo'}" aria-label="Detalii media">ⓘ</button>${!m.vid && m.lookWarn?.length ? `<span class="pwarn">⚠️ ${esc(m.lookWarn.slice(0, 2).join(' · '))}</span>` : ''}${m.vidPending ? `<span class="vload"><span class="spin"></span> 🎬 ${clipPre.has(m.id) ? 'Îl poți vedea deja' : esc(cur.name) + ' filmează…'}${m.vidStage ? ' · ' + esc(m.vidStage) : ''}</span>` : ''}${loc ? `<span class="ploc">📍 ${esc(loc)}</span>` : ''}${tm}${reactHTML(m)}</div>${clipNote(m)}${m.text ? `<div class="bub">${fmtMsg(m.text)}</div>` : ''}`;   // 9.85 (6)
    if(fresh) devDone.add(m.img);
  }
  else if(m.img) inner = `<div class="bub picwrap">${quoteHTML(m)}<img class="pic" data-k="${esc(m.img)}"${picAttr(m.img, true)} data-view="${esc(m.img)}" alt="">${m.text ? `<div class="cap">${fmtMsg(m.text)}</div>` : ''}${tm}${reactHTML(m)}</div>`;
  else if(m.voice && !m.pending) inner = `<div class="bub">${voiceHTML(m)}${tm}${reactHTML(m)}</div>`;
  else if(m.sticker) inner = `<div class="stk${m.sticker.mine ? ' mine' : ''}"><img data-k="${esc(m.sticker.k)}" data-view="${esc(m.sticker.k)}" alt="${esc(m.sticker.l)}">${tm}${reactHTML(m)}</div>`;
  else if(m.gift) inner = `<div class="bub gift"><span class="ge">${esc(m.gift.e)}</span><span class="gn">🎁 ${esc(m.gift.n)}</span>${m.text ? `<span class="gt">${esc(m.text)}</span>` : ''}${tm}${reactHTML(m)}</div>`;
  else if(m.guest){ const o = charById(m.guest) || {name:'?', id:'x'}; inner = `<div class="bub guest"><b class="gnm" style="--gc:${gColor(o)}">${esc(o.name)}</b>${fmtMsg(m.text)}${tm}${reactHTML(m)}</div>`; }   // 9.97
  else inner = `<div class="bub${m.pending ? ' typing' : ''}${!m.pending && !m.reply && isJumbo(m.text) ? ' jumbo' : ''}${!me && duoOn(cur) ? ' duob' : ''}">${quoteHTML(m)}${!me && duoOn(cur) ? duoHTML(cur, m.pending ? typedText(m) : m.text) : fmtMsg(m.pending ? typedText(m) : m.text)}${m.pending ? '' : tm}${reactHTML(m)}</div>`;   // 9.63
  let under = '', lx = '';
  // 8.15: învață o limbă: corecturile și traducerea, sub mesajul ei
  if(!me && m.corr && m.corr.length) lx += `<div class="corr">${m.corr.map(x => { const [w, why] = x.split('|'); const [bad, good] = (w || '').split(/→|->/); return `<div>✏️ ${good ? `<s>${esc(bad.trim())}</s> → <b>${esc(good.trim())}</b>` : esc(w)}${why ? `<small>${esc(why.trim())}</small>` : ''}</div>`; }).join('')}</div>`;
  if(!me && m.tr && m.trOn && (!m.trFor || m.trFor === m.text)) lx += `<div class="trbox">🔤 ${esc(m.tr)}</div>`;

  if(!me && i !== lastAi && m.img && !m.pendingImg && m.imgAlts && m.imgAlts.length > 1)
    under = `<div class="under"><button data-ia="-1" ${m.ia <= 0 ? 'disabled' : ''}>‹</button><span>${m.ia + 1}/${m.imgAlts.length}</span><button data-ia="1" ${m.ia >= m.imgAlts.length - 1 ? 'disabled' : ''}>›</button></div>`;
  if(!me && i === lastAi && !m.pending && !m.pendingImg){
    const n = m.alts?.length || 1;
    under = `<div class="under last">
      ${n > 1 ? `<button data-alt="-1" ${m.alt <= 0 ? 'disabled' : ''}>‹</button><span>${(m.alt || 0) + 1}/${n}</span><button data-alt="1" ${m.alt >= n - 1 ? 'disabled' : ''}>›</button>` : ''}
      ${m.img && m.imgAlts && m.imgAlts.length > 1 ? `<button data-ia="-1" ${m.ia <= 0 ? 'disabled' : ''}>‹</button><span>${m.ia + 1}/${m.imgAlts.length}</span><button data-ia="1" ${m.ia >= m.imgAlts.length - 1 ? 'disabled' : ''}>›</button>` : ''}
      ${m.img && !m.err ? m.vid ? '<button data-vedit>✏️ Modifică video-ul</button>' : '<button data-pedit>✏️ Modifică</button><button data-rephoto>🎲 Altă poză</button>' : ''}
      ${m.img || !m.alts ? '' : `<button data-regen${m.eco ? ' title="Răspunsul ăsta a fost scris de modelul economic; ↻ îl reface cu modelul principal"' : ''}>${m.eco ? '↻ ⚡→🧠' : '↻ Altul'}</button>${S.regen3 === 'on' && n > 1 && !m.err ? '<button data-more3>🎰 +2</button>' : ''}`}
      ${m.cut ? `<span class="cutn">${m.cut === 'refusal' ? '⚠️ întrerupt de furnizor' : m.cut === 'len' ? '✂️ prea lung, tăiat' : '📶 conexiune întreruptă'}</span>` : ''}
      ${m.err ? '' : `<button data-cont>▶ Continuă</button>`}
      ${m.err && m.errKind !== 'local' ? `<button data-retry>${m.errKind === 'flag' ? '🎲 Încearcă altă scenă' : 'Reîncearcă'}</button>` : ''}
      ${S.voice !== 'off' && m.text && !m.err ? `<button data-say class="ico" aria-label="Ascultă">🔊</button>` : ''}
      ${learnOn(cur) && m.text && !m.err ? `<button data-tr class="ico" aria-label="Traducere">🔤</button>` : ''}
      ${m.text && !m.err ? `<button class="rate${m.rate === 1 ? ' on' : ''}" data-rate="1" aria-label="Bun">👍</button><button class="rate${m.rate === -1 ? ' on' : ''}" data-rate="-1" aria-label="Nu prea">👎</button>` : ''}</div>`;
  }
  if(me && m.seenAt && seen && !chat.msgs.slice(i + 1).some(x => x.role === 'user')){
    const d = new Date(m.seenAt), today = dayKey(m.seenAt) === dayKey(Date.now());
    under += `<div class="seenl">Văzut ${today ? '' : dayKey(m.seenAt) === dayKey(Date.now() - 864e5) ? 'ieri ' : fmtD({day:'numeric', month:'short'}, d) + ' '}la ${hhmm(m.seenAt)}</div>`;
  }
  if(!me && duoOn(cur) && !m.img && !m.pendingImg && !m.voice && !m.err && !m.sticker && !m.gift && !m.guest && (m.text || m.pending)) return duoMsgHTML(m, i, anim, g, tm, lx, under);   // 14.3
  const av = me ? '' : g.includes('gn') ? '<span class="av ghost"></span>' : m.guest && charById(m.guest) ? avatarHTML(charById(m.guest)) : duoOn(cur) && m.who != null && !m.duoBoth ? duoAv1(cur, m.who) : avatarHTML(cur);
  return `<div class="mw${anim ? ' anim' : ''}${m.react ? ' hasreact' : ''}${g}" data-i="${i}"><div class="m ${cls}">${av}${inner}</div>${lx}${under}</div>`;
}
// 14.3: un mesaj al duo-ului: câte un balon pentru fiecare replică, cu avatarul și numele ei (rămâne un singur mesaj: ↻, ‹ › ca înainte)
function duoMsgHTML(m, i, anim, g, tm, lx, under){
  const segs = duoSplit(cur, m.pending ? typedText(m) : m.text); if(!segs.length) segs.push({k:0, t:''});
  const N = [duoNm(cur, 0), duoNm(cur, 1)];
  const rows = segs.map((x, j) => { const last = j === segs.length - 1, prevSame = j && segs[j - 1].k === x.k;
    return `<div class="m ai duorow d${x.k}${prevSame ? ' cont' : ''}">${prevSame ? '<span class="av ghost"></span>' : duoAv1(cur, x.k)}<div class="bub duo1${m.pending && last ? ' typing' : ''}${j === 0 ? '' : ' nq'}" style="--dc:${DUO_COL[x.k]}">${j === 0 ? quoteHTML(m) : ''}<div class="duo d${x.k}"><b class="dnm" style="--dc:${DUO_COL[x.k]}">${esc(N[x.k].split(' ')[0])}${m.pending && last ? ' <small>scrie…</small>' : ''}</b>${fmtMsg(x.t)}</div>${last && !m.pending ? tm : ''}${last ? reactHTML(m) : ''}</div></div>`; }).join('');
  return `<div class="mw duomw${anim ? ' anim' : ''}${m.react ? ' hasreact' : ''}${g}" data-i="${i}">${rows}${lx}${under}</div>`;
}
const REACTS = ['❤️', '😂', '😮', '😢', '👍', '🔥'];
const AI_REACT = /^\s*\[(❤️|❤|😂|😮|😢|👍|🔥|🥰)\]\s*/u;
const AI_VOICE = /^\s*\[vocal\]\s*/i;
const stripReact = t => String(t || '').replace(/\[re:\s*[^\]\n]{1,160}\]\s*/gi, '').replace(AI_REACT, '').replace(AI_VOICE, '').replace(AI_REACT, '');
const reactHTML = m => m.react ? `<span class="react">${m.react}</span>` : '';
function quoteHTML(m){
  if(!m.reply) return '';
  return `<button class="quote${m.reply.img ? ' qimg' : ''}" data-q="${esc(m.reply.id)}">${m.reply.img ? `<img data-k="${esc(m.reply.img)}" data-t="s" alt="">` : ''}<b>${esc(m.reply.name)}</b><span>${esc(m.reply.text)}</span></button>`;
}
function plain(t){ return String(t || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(); }
function reactPicker(i){
  const m = chat.msgs[i]; if(!m || m.pending || m.pendingImg || m.err) return;
  const el = $(`#msgs .mw[data-i="${i}"] .bub, #msgs .mw[data-i="${i}"] .picbox`); if(!el) return;
  closeReactPicker();
  const r = el.getBoundingClientRect();
  const sc = document.createElement('div'); sc.className = 'rscrim'; sc.onclick = closeReactPicker;
  const pk = document.createElement('div'); pk.className = 'rpick';
  pk.innerHTML = REACTS.map(e => `<button class="${m.react === e ? 'on' : ''}" data-e="${e}">${e}</button>`).join('');
  document.body.append(sc, pk);
  const w = pk.offsetWidth, top = r.top - pk.offsetHeight - 8;
  pk.style.top = Math.max(8, top < 60 ? r.bottom + 8 : top) + 'px';
  pk.style.left = Math.max(8, Math.min(innerWidth - w - 8, (m.role === 'user' ? r.right - w : r.left))) + 'px';
  pk.onclick = async e => {
    const b = e.target.closest('[data-e]'); if(!b) return;
    m.react = m.react === b.dataset.e ? '' : b.dataset.e; m.reactAt = Date.now();
    if(!m.react) delete m.react;
    closeReactPicker(); await saveChat(); renderMsgs();
    if(['❤️', '🥰', '🔥'].includes(m.react)) fxBurst(m.react, 10);
    if(navigator.vibrate) try{ navigator.vibrate(8); }catch(_){jErr(_,'reactPicker');}
  };
}
function closeReactPicker(){ $$('.rpick,.rscrim').forEach(x => x.remove()); }
let replyTo = null;
function setReply(i, quiet){
  const m = chat.msgs[i]; if(!m || m.pending || m.pendingImg || m.err) return;
  const name = spk(m, S.userName.trim() || 'Tu', cur.name);
  replyTo = {id:m.id, name, text: (m.img && !m.text ? '📷 Poză' : plain(m.text)).slice(0, 140)};
  $('#rbName').textContent = '↩ Răspunzi ' + (m.role === 'user' ? 'la mesajul tău' : 'lui ' + name);
  $('#rbTxt').textContent = replyTo.text;
  $('#replyBar').hidden = false;
  $('#inp').focus();
  if(!quiet && navigator.vibrate) try{ navigator.vibrate(8); }catch(_){jErr(_,'setReply');}   // la glisare a vibrat deja la prag
}
function clearReply(){ replyTo = null; $('#replyBar').hidden = true; }
// dispoziția: personajul o scrie la finalul răspunsului ca [stare: …]; o păstrăm pe conversație și o ascundem din text
const MOOD_RE = /\s*\[stare:\s*([^\]\n]{1,90})\]/gi;   // 14.3: la duo, starea amândurora
const PLOT_RE = /\s*\[acum:\s*([^\]\n]{3,200})\]/gi;
const VERD_RE = /\s*\[r[ăa]spuns:\s*(da|poate|nu)\s*\]/gi;   // 7.9: răspunsul la „📣 Întreabă-le pe toate”   // 7.6: scena în desfășurare, scrisă de personaj
const SCHED_RE = /\s*\[programez:\s*([^\]\n]{3,160})\]/gi;
const SUN_RE = /\s*\[sun(?::\s*(video|voce|vocal|telefon))?\s*\]/gi;   // 8.18: „te sun acum” → chiar te sună
const CROSS_RE = /\s*\[(?:î|i)i\s+scrie:\s*([^\]\n]{2,240})\]/gi;   // 9.97: „Maria o să-ți scrie” → chiar îți scrie
const JOIN_RE = /\s*\[intr[ăa]:\s*([^\]\n]{2,40})\]/gi;              // 9.97: cine e lângă ea intră în conversație
const NEWS_ME_RE = /\s*\[vestea\s+mea:\s*([^\]\n]{3,200})\]/gi;     // 9.98: o veste mare din viața ei → ajunge la cei apropiați
const NEWS_HIM_RE = /\s*\[vestea\s+lui:\s*([^\]\n]{3,200})\]/gi;    // 9.98: o veste mare de la tine → află și ceilalți (de la ea)
const STK_RE = /\s*\[sticker:\s*([^\]\n]{2,40})\]/gi;
const SHOW_RE = /\s*\[ar[ăa]t:\s*(\d{1,2})\s*\]/gi;   // 9.23: în apelul video îți arată o poză din telefonul ei
const VID_RE = /\s*\[video:\s*([^\]]{8,2000})\]/gi;   // 13.5: [video: cadrul de start | ce face în cele câteva secunde]
const SHOT_RE = /\s*\[poz[ăa]:\s*([^\]]{8,2000})\]/gi;
const SHOT_OPEN = /\s*\[poz[ăa]:[^\]]*$/i;   // etichetă începută, încă neînchisă (în timpul scrierii) sau tăiată
const CORR_RE_S = /\s*\[corectur[ăa]:\s*[^\]\n]{3,300}\]/gi;
/* 17.69: modelul scrie uneori eticheta altfel: „[stare 😊 bine]”, „**[cadru: …]**”, „(cadru: …)”, „[poză - selfie]”, „[programat: …]”, pe două rânduri.
   Până acum apăreau așa în mesaj, iar ce cereau (poza, ora promisă, apelul) nu se mai întâmpla. tagFix le aduce la forma citită de aplicație. */
const TAG_KNOWN = {stare:'stare', dispozitie:'stare', emotie:'stare', acum:'acum', scena:'acum', cadru:'cadru', programez:'programez', programat:'programez', programata:'programez', programare:'programez', sun:'sun', suna:'sun', apel:'sun', poza:'poză', foto:'poză', fotografie:'poză', photo:'poză', picture:'poză', image:'poză', imagine:'poză', selfie:'poză', video:'video', vid:'video', clip:'video', sticker:'sticker', vorba:'vorba', gand:'gând', gandul:'gând', 'gandul meu':'gând', 'gand ascuns':'gând'};
const TAG_W = '((?:st[aă]re|dispozi[tț]ie|emo[tț]ie|acum|scena|cadru|programez|programat[aă]?|programare|sun[aă]?|apel|poz[aă]|foto|fotografie|photo|picture|image|imagine|selfie|video|vid|clip|sticker|vorba|g[aâ]nd ascuns|g[aâ]ndul meu|g[aâ]ndul|g[aâ]nd))';
const TAG_BR = new RegExp('\\[\\s*' + TAG_W + '(?![\\p{L}])([^\\[\\]]{0,2000})\\]', 'giu'), TAG_PAR = new RegExp('^[ \\t]*\\(\\s*' + TAG_W + '\\s*:([^()]{1,600})\\)[ \\t]*$', 'gimu'), TAG_OPEN = new RegExp('\\[\\s*' + TAG_W + '\\s*:([^\\[\\]\\n]{2,500})(?=\\n)', 'giu');
const TAG_PAR1 = new RegExp('(?:^|\\n)[ \\t]*\\(\\s*' + TAG_W + '\\s*:', 'i');
const tagKey = k => TAG_KNOWN[k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')];
function tagFix(t){
  let s = String(t || ''); if(!/[\[(]/.test(s)) return s;
  s = s.replace(/(\*{1,3}|_{1,2}|`{1,3})[ \t]*(\[[^\[\]]{1,2000}\])[ \t]*\1/g, '$2').replace(TAG_PAR, (x, k, v) => `[${k}:${v}]`);
  const unu = (x, k, v) => { const q = tagKey(k); let r = v.replace(/\s+/g, ' ').trim(); const sep = /^[:\-–—=]/.test(r); r = r.replace(/^[:\-–—=]\s*/, '');
    if(q === 'sun') return !r ? '[sun]' : /^(?:video|voce|vocal|telefon)$/i.test(r) ? `[sun: ${r}]` : sep ? '[sun]' : x;
    if(q === 'vorba'){ const m = r.match(/^(\d{1,2})\s*[:\-–]?\s*(.+)$/); return m ? `[vorba ${m[1]}: ${m[2]}]` : r ? `[vorba 1: ${r}]` : ''; }
    if(!r) return ''; if(!sep && /^(?:scena|imagine|image|picture|apel|clip|video)$/i.test(k)) return x;   // fără două puncte, prea puțin sigur
    return `[${q}: ${r}]`; };
  s = s.replace(TAG_BR, unu).replace(TAG_OPEN, (x, k, v) => unu(x, k, ':' + v));   // întâi cele închise (și pe două rânduri), apoi cele rămase deschise
  // reacții: „[reacție: ❤️]” sau pusă la sfârșit
  s = s.replace(/\[\s*(?:reac[tț]i[ea]|reaction|emoji)\s*[:\-–]?\s*([^\]\n]{1,12})\]/giu, '[$1]');
  if(/\S\s*\[[^\]\w\n]{1,10}\]/u.test(s) || /^\s*\[[^\]\w\n]{1,10}\]/u.test(s)) s = s.replace(/[ \t]*\[\s*(\p{Extended_Pictographic}[^\]\w\n]{0,8}?)\s*\]/gu, (x, e, i) => AI_REACT.test('[' + e + ']') ? (s.slice(0, i).replace(/\[[^\]]*\]/g, '').trim() ? ' ' + e : x) : ' ' + e);
  if(/\S[\s\S]*\[vocal\]/i.test(s) && !AI_VOICE.test(s)) s = '[vocal] ' + s.replace(/\s*\[vocal\]\s*/gi, ' ');
  // vorbe despre mesaj, nu din el
  return s.replace(/^[ \t]*\[\s*(?:not[aă]|note|ooc|sistem|system|regie|mesaj(?:ul)?|r[aă]spuns(?:ul)?|nu se trimite|f[aă]r[aă] etichet)(?![\p{L}])[^\[\]]{0,400}\][ \t]*$/gimu, '').replace(/^[ \t]*\(\s*(?:not[aă]|note|ooc)\s*:[^()]{0,400}\b(?:personaj|mesaj|r[aă]spuns|etichet|regie|aplica[tț]i|rolul)[^()]{0,400}\)[ \t]*$/gimu, '').replace(/\n{3,}/g, '\n\n');
}
const stripMood0 = t => tagFix(t).replace(/\s*\[(?:poză|video): [^\]\n]{0,7}\]/g, '').replace(/\s*\[g[âa]nd(?:ul)?:[^\]]*\]\s*/gi, ' ').replace(FRAME_RE, '').replace(/\s*\[cadru:[^\]\n]*$/i, '').replace(/\s*\[fa[țt][ăa]:\s*[^\]\n]{1,20}\]\s*/gi, ' ').replace(MOOD_RE, '').replace(PLOT_RE, '').replace(VERD_RE, '').replace(/\s*\[acum:[^\]]*$/i, '').replace(SCHED_RE, '').replace(VB_TAG, '').replace(/\s*\[vo(?:r(?:b(?:a[^\]\n]*)?)?)?$/i, '').replace(SUN_RE, '').replace(/\s*\[sun(:[^\]\n]*)?$/i, '').replace(SHOT_RE, '').replace(SHOT_OPEN, '').replace(VID_RE, '').replace(/\s*\[v(i(d(e(o(:[^\]\n]*)?)?)?)?)?$/i, '').replace(STK_RE, '').replace(SHOW_RE, '').replace(CROSS_RE, '').replace(JOIN_RE, '').replace(NEWS_ME_RE, '').replace(NEWS_HIM_RE, '').replace(/\s*\[(?:(?:î|i)i\s+s|intr|vest)[^\]\n]*$/i, '').replace(/\s*\[ar([ăa](t(:[^\]\n]*)?)?)?$/i, '')
  .replace(CORR_RE_S, '').replace(/\s*\[c(o(r(e(c(t(u(r([aă](:[^\]\n]*)?)?)?)?)?)?)?)?)?$/i, '').replace(/\s*\[s(t(a(r(e(:[^\]\n]*)?)?)?)?)?$/i, '').replace(/\s*\[p(r(o(g(r(a(m(e(z(:[^\]\n]*)?)?)?)?)?)?)?)?)?$/i, '').replace(/\s*\[p(o(z([ăa](:[^\]\n]*)?)?)?)?$/i, '').replace(/\s*\[s(t(i(c(k(e(r(:[^\]\n]*)?)?)?)?)?)?)?$/i, '').trimEnd();
const _smC = new Map();   // 11.7: toate etichetele încep cu „[”; rezultatele se țin minte (aceleași texte se desenează des)
const stripMood = t => { const x = String(t || ''); if(x.indexOf('[') < 0 && !TAG_PAR1.test(x)) return x.trimEnd(); let v = _smC.get(x); if(v === undefined){ v = stripMood0(x); if(_smC.size > 4000) _smC.clear(); _smC.set(x, v); } return v; };
// starea din antet: online / ultima dată + dispoziția (scrisă de personaj sau dedusă din ultimul răspuns)
const MOODS = [
  [/\b(râde|chicotește|hohot)/i, '😂', 'haz'],
  [/\b(zâmbe|vesel|bucur|entuziasm|încântat)/i, '😊', 'voie bună'],
  [/\b(roșe|timid|emoționat|fluturi)/i, '😳', 'emoție'],
  [/\b(oftează|trist|lacrim|plânge|melancol)/i, '😢', 'tristețe'],
  [/\b(căscă|obosit|somnoros|adoarme|somn)/i, '😴', 'somn'],
  [/\b(încruntă|supărat|nervos|enervat|furios)/i, '😠', 'supărare'],
  [/\b(gânde|meditează|reflectează|pensiv)/i, '🤔', 'gânduri'],
  [/\b(surprins|tresare|ochii mari|uimit)/i, '😮', 'uimire'],
  [/\b(îmbrățișe|tandru|drag|dor)/i, '🥰', 'tandrețe']
];
/* relația evoluează: puncte din mesaje (max 40/zi), zile în care vorbiți și 👍 */
const RELS = [
  [0, 'Abia v-ați cunoscut', 'vă cunoașteți de puțin: prietenos și curios, încă puțin rezervat; pui întrebări ca să-l cunoști'],
  [40, 'Cunoștințe', 'v-ați mai povestit: mai relaxat, glume ușoare, îți amintești ce ți-a spus'],
  [150, 'Prieteni', 'vă simțiți bine împreună: familiar, glume doar ale voastre, referințe la ce ați vorbit'],
  [400, 'Apropiați', 'aveți încredere unul în altul: deschis, îți împărtășești gândurile și grijile'],
  [900, 'Foarte apropiați', 'vă cunoașteți foarte bine: îi ghicești stările, aveți o istorie comună bogată'],
  [1800, 'De nedespărțit', 'o legătură veche și profundă: complicitate totală, totul vine de la sine']
];
function relOf(c){
  const p = (c.rel && c.rel.p) || 0; let k = 0;
  RELS.forEach((r, i) => { if(p >= r[0]) k = i; });
  const next = RELS[k + 1];
  return {lv:k + 1, name:RELS[k][1], how:RELS[k][2], p, pc: next ? Math.round((p - RELS[k][0]) / (next[0] - RELS[k][0]) * 100) : 100, next: next ? next[1] : null};
}
async function relInit(c){
  if(c.rel) return;
  const msgs = (await allChats(c)).flatMap(ch => ch.msgs).filter(m => m.role === 'user' && !m.err);
  const days = new Set(msgs.map(m => m.ts && dayKey(m.ts)).filter(Boolean));
  const perDay = {}; msgs.forEach(m => { const d = m.ts ? dayKey(m.ts) : '-'; perDay[d] = (perDay[d] || 0) + 1; });
  c.rel = {p: Object.values(perDay).reduce((s, n) => s + Math.min(40, n), 0) + days.size * 5, day: dayKey(Date.now()), dp: 0};
  await saveChars();
}
async function relBump(c, n, kind){
  if(!c.rel) await relInit(c);
  if(c.rel.lock) return;                              // nivel fixat de tine: nu se mai schimbă singur
  const before = relOf(c).lv, today = dayKey(Date.now());
  if(c.rel.day !== today){ c.rel.day = today; c.rel.dp = 0; c.rel.p += 5; }
  if(kind === 'msg'){ if(c.rel.dp >= 40) n = 0; c.rel.dp += n; }
  c.rel.p += n;
  await saveChars();
  const r = relOf(c);
  if(r.lv > before){ addMoment(c, `Relația voastră a devenit: ${r.name}`, 'level'); fxConfetti(); toast(`💞 Tu și ${c.name}: ${r.name}`, 3500); if(navigator.vibrate) try{ navigator.vibrate([10, 60, 10]); }catch(e){jErr(e,'relBump');} }
}
// alegi tu nivelul: pornește de acolo și crește în continuare, sau rămâne fixat
function relSheet(c, done){
  const r = relOf(c), locked = !!(c.rel && c.rel.lock);
  openSheet(`<h4>💞 Relația cu ${esc(c.name)}</h4><div class="vlist">${RELS.map((x, k) => `<div class="vrow${k + 1 === r.lv ? ' on' : ''}" data-rl="${k}"><div style="flex:1"><b>${k + 1}. ${esc(x[1])}</b><br><small>${esc(x[2])}</small></div>${k + 1 === r.lv ? '✓' : ''}</div>`).join('')}</div>
    <div class="pad"><label class="chk"><input type="checkbox" id="relLock" ${locked ? 'checked' : ''}> 🔒 Fixează nivelul (nu mai crește singur)</label></div>`);
  $('#relLock').onchange = async e => { await relInit(c); c.rel.lock = e.target.checked; await saveChars(); toast(c.rel.lock ? '🔒 Nivel fixat' : '📈 Relația crește din nou singură'); done(); };
  $$('.sheet [data-rl]').forEach(b => b.onclick = async () => {
    await relInit(c); const k = +b.dataset.rl;
    c.rel.p = RELS[k][0]; c.rel.lock = $('#relLock').checked; await saveChars();
    closeSheet(); toast(`💞 Tu și ${c.name}: ${RELS[k][1]}`); done();
  });
}
/* 👍 / 👎 care învață */
const FB = [
  ['Prea lung', 'Răspunsuri mai scurte, la obiect', 'len'], ['Prea scurt', 'Răspunsuri mai dezvoltate', 'len'],
  ['Prea formal', 'Ton mai relaxat și familiar'], ['Repetitiv', 'Nu te repeta; vino mereu cu ceva nou'],
  ['Previzibil', 'Fii mai spontan și surprinzător'], ['Iese din personaj', 'Rămâi strict în personaj, cu felul tău de a fi'],
  ['Prea multe acțiuni', 'Mai puține *acțiuni*, mai mult dialog', 'act'], ['Prea puține acțiuni', 'Mai multe gesturi și detalii de scenă', 'act'],
  ['Prea multe întrebări', 'Nu încheia fiecare mesaj cu o întrebare']
];
async function rateMsg(i, v){
  const m = chat.msgs[i], c = cur; if(!m) return;
  if(v === 1){
    mdlRate(m, 1);
    if(m.rate === 1){ delete m.rate; c.liked = (c.liked || []).filter(x => x !== plainLike(m.text)); }
    else { m.rate = 1; const t = plainLike(m.text); if(t.length >= 15){ c.liked = [t].concat((c.liked || []).filter(x => x !== t)).slice(0, 3); } relBump(c, 3); toast('👍 Notat. ' + c.name + ' ține minte stilul ăsta.'); }
    await saveChars(); await saveChat(); renderMsgs(); return;
  }
  openSheet(`<h4>Ce n-a mers la răspunsul ăsta?</h4><div class="fbopts">${FB.map((f, k) => `<button data-fb="${k}">${esc(f[0])}</button>`).join('')}</div>
    <div class="pad"><input id="fbTxt" placeholder="Altceva… (ex: să nu-mi spună „dragule”)"><div class="btns" style="margin-top:10px"><button class="btn pri" id="fbOk">Reține</button></div></div>`);
  const save = async (t, grp) => {
    t = t.trim(); if(!t) return;
    c.prefs = (c.prefs || []).filter(x => x.t !== t && !(grp && x.g === grp));    // opusul („prea lung” / „prea scurt”) se înlocuiește
    c.prefs.unshift({t, g:grp || '', ts:Date.now()}); c.prefs = c.prefs.slice(0, 8);
    mdlRate(m, -1); m.rate = -1; await saveChars(); await saveChat(); closeSheet(); renderMsgs();
    openSheet(`<h4>Reținut ✓ ${esc(c.name)} va ține cont de asta.</h4><div class="pad btns"><button class="btn" data-close>Bine</button><button class="btn pri" id="fbRe">↻ Rescrie răspunsul acum</button></div>`);
    $('#fbRe').onclick = () => { closeSheet(); if(!busy && chat.msgs[i] === m) reply(m, {fix:t}); };
  };
  $$('.fbopts [data-fb]').forEach(b => b.onclick = () => { const f = FB[+b.dataset.fb]; save(f[1], f[2]); });
  $('#fbOk').onclick = () => save($('#fbTxt').value);
}
const plainLike = t => plain(stripMood(t || '')).replace(/\s+/g, ' ').trim().slice(0, 280);
function moodOf(){
  if(chat.mood && chat.mood.t) return chat.mood.t;
  const last = [...chat.msgs].reverse().find(m => m.role === 'ai' && m.text && !m.err);
  if(!last) return null;
  const acts = (last.text.match(/\*[^*]+\*/g) || []).join(' ') || last.text;
  for(const [re, e, n] of MOODS) if(re.test(acts)) return e + ' ' + n;
  return null;
}
// starea din antet, pe două rânduri scurte: 1) prezență + ce face acum  2) dispoziție, mesaj programat, fir
const shortMood = t => { const x = String(t || '').trim(); const m = x.match(/^(\p{Extended_Pictographic}️?\s*)?(.*)$/u); let w = (m[2] || '').split(/[,;.]/)[0].trim().split(/\s+/).slice(0, 2).join(' ').replace(/\s+(și|si|cu|de|la|în|in|dar|pe|a|un|o)$/i, ''); return ((m[1] || '') + w).trim(); };
function statusLine(){
  const last = [...chat.msgs].reverse().find(m => m.ts && !m.err);
  const ago = last ? Date.now() - last.ts : Infinity;
  let st;
  if(ago < 10 * 60e3) st = '<span class="dot"></span>online';
  else {
    const min = Math.round(ago / 60e3), h = Math.round(min / 60), d = Math.round(h / 24);
    st = '<span class="dot off"></span>' + (min < 60 ? `acum ${min} min` : h < 24 ? `acum ${h} h` : d === 1 ? 'ieri' : `acum ${d} zile`);
  }
  const lf = lifeNow(cur); if(lf && lf.w) st += ' · ' + (LIFE_E[lf.b] || '') + ' ' + esc(lf.w);
  const mood = moodOf();
  const ts = threadsOf(cur), t = ts.length > 1 ? ts.find(x => x.id === (cur.thread || 'main')) : null;
  const nx = (cur.sched || []).find(x => x.tid === (chat.tid || 'main') && x.at > Date.now());
  let pl = chat.plot && Date.now() - (chat.plot.ts || 0) < 12 * 36e5 ? chat.plot.t.split('›')[0].trim() : '';
  const norm = x => String(x || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
  if(pl && lf && lf.w && (norm(pl).includes(norm(lf.w)) || norm(lf.w).includes(norm(pl)))) pl = '';   // 8.9.2: fără dubluri (programul = scena)
  if(/^discuție liberă$/i.test(pl)) pl = '';
  const tz = Math.abs(charShift(cur)) >= 36e5 ? '🕘 ' + hhmm(charNow(cur).getTime()) + ' la ' + (genderOf(cur) === 'f' ? 'ea' : genderOf(cur) === 'm' ? 'el' : 'el/ea') : '';
  const l2 = [learnOn(cur) ? '🌍 ' + LANGS[cur.learn.lang][0] : '', tz, pl ? '🎬 ' + esc(pl) : '', mood ? esc(shortMood(mood)) : '', nx ? '⏰ ' + esc(whenText(nx.at)) : '', t ? '🧵 ' + esc(t.title) : ''].filter(Boolean).join(' · ');
  return `<span class="s1">${st}</span>${l2 ? `<span class="s2">${l2}</span>` : ''}`;
}
// buton „jos" + contor de mesaje noi
let jumpCount = 0;
// 9.4: câte mesaje sunt în pagină. Înainte se construia tot istoricul (sute de bule, fiecare cu blur) la fiecare schimbare.
const MSG_WIN = 60, MSG_MORE = 30;   // 11.7
let msgStart = 0, msgFor = null, moreObs = null, moreBusy = false, msgLight = false;   // 9.15: msgLight = faza ușoară de la deschidere
function resetMsgWin(){ msgFor = chat; msgStart = Math.max(0, (chat ? chat.msgs.length : 0) - MSG_WIN); }
function loadEarlier(){
  if(moreBusy || msgLight || !chat || msgStart <= 0) return;
  moreBusy = true;
  const box = $('#msgs'), h0 = box.scrollHeight, t0 = box.scrollTop;
  msgStart = Math.max(0, msgStart - MSG_MORE);
  renderMsgs(false, true);
  box.scrollTop = t0 + (box.scrollHeight - h0);   // rămâi la același mesaj
  setTimeout(() => { moreBusy = false; }, 120);
}
function updateJump(){
  const box = $('#msgs'), far = box.scrollHeight - box.scrollTop - box.clientHeight > 320;
  if(!far) jumpCount = 0;
  setHid($('#jumpDown'), !far);
  const jn = $('#jumpN'), t = String(jumpCount > 9 ? '9+' : jumpCount); setHid(jn, !jumpCount); if(jn.textContent !== t) jn.textContent = t;
}
// 11.7: atributul hidden se scrie doar când chiar se schimbă (altfel fiecare scriere recalcula stilurile)
function setHid(el, v){ if(el && el.hidden !== !!v) el.hidden = !!v; }
let scrRaf = 0;
function onMsgsScroll(){ if(scrRaf) return; scrRaf = requestAnimationFrame(() => { scrRaf = 0; updateHead(); updateJump(); }); }
/* ───────── vocea personajelor: vocea telefonului (doar Anthropic + Runware)
   mesajele vocale înregistrate înainte (aud:<id>:<alt>, ElevenLabs/fal) rămân în IndexedDB și se redau în continuare */
// etichetele din text: scrise în română de personaj, traduse pentru modelul de voce
const VTAGS = {'râde':'laughs', 'rade':'laughs', 'chicotește':'giggles', 'chicoteste':'giggles', 'oftează':'sighs', 'ofteaza':'sighs', 'șoptește':'whispers', 'soptește':'whispers', 'soapta':'whispers'};
const VTAG_RE = /\[([^\]\n]{2,24})\]/g;
function ttsText(t, neural){
  return String(t || '').replace(/\*[^*]*\*/g, ' ').replace(VTAG_RE, (all, w) => { const k = VTAGS[w.trim().toLowerCase()]; return neural && k ? ' [' + k + '] ' : ' '; })
    // 9.69: tot ce nu se rostește: emoji (și selectorii de variantă, ZWJ, steaguri, săgeți), adrese, markdown
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2460}-\u{24FF}\u{25A0}-\u{27BF}\u{2900}-\u{297F}\u{2B00}-\u{2BFF}\u{3030}\u{303D}\u{3297}\u{3299}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, '')
    .replace(/[#_~`|<>^]+/g, ' ')
    // 9.69: „Daaaa”, „Nuuu”, „hmmm” nu mai sunt silabisite; „!!!” → „!”
    .replace(/(\p{L})\1{2,}/gu, '$1$1').replace(/([!?])[!?]*(?:[!?])/g, (m) => m.includes('?') && m.includes('!') ? '?!' : m[0])
    .replace(/\s+([,.!?…])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}
const vtagHTML = t => esc(t).replace(VTAG_RE, (all, w) => VTAGS[w.trim().toLowerCase()] ? `<span class="vtag">(${esc(w.trim())})</span>` : all);
function voiceLabel(c){ if(rvOn(c)) return '🎙️ ' + rvLabel(c) + ' · voce reală';   // 12.9
  return (c.vName ? '🗣️ ' + c.vName : 'Vocea telefonului') + (c.vPitch && c.vPitch !== 1 ? (c.vPitch < 1 ? ' · mai gravă' : ' · mai subțire') : ''); }
const ttsKey = m => 'aud:' + m.id + ':' + (m.alt || 0);

// mesaj vocal: undă reală dacă există înregistrare, altfel stabilă (din id)
function voiceDur(t){ return Math.max(2, Math.round(String(t).split(/\s+/).length / 2.6)); }
const fmtDur = d => Math.floor(d / 60) + ':' + String(Math.round(d % 60)).padStart(2, '0');
function voiceHTML(m){
  const meta = m.vmeta && m.vmeta[m.alt || 0];
  let h = 0; for(const ch of m.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bars = Array.from({length:28}, (_, k) => {
    let v; if(meta && meta.w) v = meta.w[k]; else { h = (h * 1103515245 + 12345) >>> 0; v = Math.round((25 + (h % 70)) * (k < 3 || k > 24 ? .6 : 1)); }
    return `<i style="height:${v}%"></i>`; }).join('');
  const d = meta ? meta.d : voiceDur(m.text);
  return `<div class="vmsg" data-vm="${esc(m.id)}"><button class="vplay" data-vplay aria-label="Ascultă">▶</button><div class="wave">${bars}</div><span class="dur">${fmtDur(d)}</span></div>
    <button class="vtr" data-vtr>Transcriere</button><div class="vtxt" hidden>${vtagHTML(m.text)}</div>`;
}
let vPlaying = null, vAudio = null;
function stopAllVoice(){ try{ ttsCancel(); }catch(e){jErr(e,'stopAllVoice');} if(vAudio){ vAudio.pause(); vAudio = null; } if(vPlaying && vPlaying._stop) vPlaying._stop(); vPlaying = null; }
/* ───────── 9.69: vocile, reparate ─────────
   (1) Lista de voci: pe Android / Chrome `getVoices()` e goală la pornire și se umple abia după `voiceschanged`; până acum, primul apel
       după pornire ignora vocea aleasă pe personaj (`c.vName`) și foaia 🎙️ spunea că „telefonul nu are voce”. Acum lista se ține minte
       (`VOX.list`), se reîncarcă la `voiceschanged` și se cere de câteva ori la pornire (`voxLoad`, `voxWait`).
   (2) Vocea după gen (`voxGender`, `voxScore`): automat, un personaj masculin primește o voce de bărbat dacă telefonul are una (Emil, Andrei…),
       iar unul feminin o voce de femeie; înainte, toți primeau prima voce „naturală” din listă (de obicei de femeie) și doar tonul se schimba.
       Tonul de bază (`voxBase`) ține cont de vocea primită: voce potrivită = ton natural; voce de alt gen = ton mutat mai mult.
   (3) Redare sigură (`ttsPlay`): replicile rămân ținute în memorie (Chrome putea șterge replica înainte de `onend`, iar apelul rămânea
       blocat pe „vorbește”); o replică ce nu pornește sau nu se termină e încheiată de un ceas de siguranță; dacă vocea aleasă dă eroare,
       replica se reia o dată cu vocea implicită a limbii; pe calculator, vocile de rețea primesc pauză/reluare la 10 s (Chrome le tăia la ~15 s).
   (4) Textul rostit (`ttsText`): fără emoji rămase (selectoare de variantă, ZWJ, steaguri), fără markdown și adrese; „Daaaa” / „hmmm”
       nu mai sunt silabisite, „!!!” devine „!”. */
const VOX = {list:[], t:0};
function voxAll(){
  let l = []; try{ l = window.speechSynthesis ? speechSynthesis.getVoices() || [] : []; }catch(e){jErr(e,'voxAll');}
  if(l.length) VOX.list = l;
  return l.length ? l : VOX.list;
}
function voxLoad(){
  if(!window.speechSynthesis) return;
  try{ speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', voxAll) : (speechSynthesis.onvoiceschanged = voxAll); }catch(e){jErr(e,'voxLoad');}
  let n = 0; const tick = () => { voxAll(); if(VOX.list.length || ++n > 20) return; VOX.t = setTimeout(tick, 250); }; tick();
}
const voxWait = (ms = 1500) => new Promise(res => { const t0 = Date.now(); const go = () => { if(voxAll().length || Date.now() - t0 > ms) return res(VOX.list); setTimeout(go, 120); }; go(); });
const voxLang = v => String(v && v.lang || '').replace('_', '-').toLowerCase();
const phoneVoices = lang => voxAll().filter(x => x && x.lang && voxLang(x).slice(0, 2) === String(lang || 'ro-RO').slice(0, 2).toLowerCase());
// genul vocii, după nume (Microsoft, Apple, Google, Samsung); '' = nu știm
const VOX_F = new Set('female femeie femeiesc feminin woman alina ioana carmen elena andreea laura sara sarah zira aria jenny michelle ana anna samantha karen moira tessa victoria susan hazel libby sonia emma ava allison serena kate fiona veena helena elvira dalia monica mónica paulina paloma lucia lucía marisol hortense julie denise amelie amélie audrey aurelie aurélie celine céline elsa isabella alice federica paola hedda katja petra anna marlene amala seraphina vicki joanna salli kimberly kendra ivy ruth sfg tpf tpc iob fis gba gbc gbg vfv'.split(' '));
const VOX_M = new Set('male barbat bărbat masculin man emil andrei mihai ionut ion bogdan radu david mark guy ryan christopher eric daniel alex fred thomas aaron arthur oliver george james liam brian roger steffan tony davis jason pablo alvaro álvaro jorge diego raul raúl juan carlos enrique paul henri claude yannick antoine cosimo luca giuseppe benigno stefan conrad markus killian hans matthew joey justin kevin rjs gbd iol iom iog tpd'.split(' '));
function voxGender(v){
  const w = String(v && v.name || '').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  if(w.some(x => VOX_F.has(x))) return 'f';
  if(w.some(x => VOX_M.has(x))) return 'm';
  return '';
}
function voxScore(v, g, lang, avoid){
  let s = 0; const vg = voxGender(v), n = String(v.name || '');
  if(g && vg === g) s += 40; else if(g && vg && vg !== g) s -= 30;
  if(/natural|neural|enhanced|premium|wavenet|studio/i.test(n)) s += 20; else if(/online/i.test(n)) s += 12;
  if(v.localService === false) s += 6;
  if(/google/i.test(n)) s += 4;
  if(voxLang(v) === String(lang || '').toLowerCase()) s += 3;
  if(v.default) s += 1;
  if(avoid && n === avoid) s -= 60;
  return s;
}
// genul personajului: din „Cum arată” (engleză și română), apoi din descriere; numără indiciile (nu primul cuvânt găsit: „domnișoară” nu mai e „domn”)
const G_F = /(?<!\p{L})(woman|women|girl|female|lady|she|her|femeie|fată|fata|tânără|tanara|doamnă|doamna|domnișoară|domnisoara|soție|sotie|iubită|iubita|studentă|studenta|blondă|bruneta|brunetă|roșcată|roscata|ea)(?!\p{L})/giu;
const G_M = /(?<!\p{L})(man|men|boy|male|guy|he|his|him|bărbat|barbat|băiat|baiat|domn|tânăr|tanar|soț|sot|iubit|student|blond|brunet|roșcat|roscat|el)(?!\p{L})/giu;
function genderOfText(t){
  t = String(t || '').toLowerCase(); if(!t.trim()) return '';
  const f = (t.match(G_F) || []).length, m = (t.match(G_M) || []).length;
  return f > m ? 'f' : m > f ? 'm' : '';
}
function genderOf(c){
  if(!c) return '';
  if(c.gender === 'f' || c.gender === 'm') return c.gender;
  /* 17.77: se adună toate dovezile. Înainte, când „Cum arată” nu spunea „femeie”, hotăra povestea, iar acolo „el”, „soț”, „băiat” sunt de obicei
     alții: o femeie ieșea bărbat, deci „a 61-year-old man” în cererea de poză, fără bust în mărimi și în verificare. */
  const look = (c.look || '') + ' ' + (c.aspect || ''), id = !c.duo && c.photo && c.faceBox && c.faceBox.k === c.photo ? c.faceBox : null, sure = (t, n) => { const f = G_F1.test(t), m = G_M1.test(t); return f === m ? 0 : f ? n : -n; }, weak = t => ({f:1, m:-1})[genderOfText(t)] || 0;
  const s = sure(look, 3) + (id ? sure(id.subj || '', 3) || sure(id.phys || '', 3) : 0) + 2 * ({f:1, m:-1}[c.duo ? '' : genderOfName(c.name)] || 0) + weak(look);
  return s > 0 ? 'f' : s < 0 ? 'm' : genderOfText(String(c.persona || '').slice(0, 400));
}
// cuvintele care spun direct ce e omul, fără pronume (acelea pot fi despre altcineva)
const G_F1 = /(?<!\p{L})(?:woman|women|female|lady|femei[ea]|doamn[ăa]|domnișoar[ăa]|domnisoar[ăa])(?!\p{L})/iu, G_M1 = /(?<!\p{L})(?:man|men|male|gentleman|b[ăa]rbat(?:ul)?|domn(?:ul)?)(?!\p{L})/iu;
// prenumele: în română cele în „-a” sunt de femeie, cu excepțiile știute; la cele care merg la amândoi nu se spune nimic
const N_M = /^(?:mircea|mihnea|luca|toma|horia|horea|costea|sava|oprea|mirea|nicoar[aă]|dima|ilia|nikita|ilya|ion|ioan|iulian|iuliu|gheorghe|george|vasile|dumitru|nicolae|nicu|nelu|gelu|petre|petru|pavel|andrei|alexandru|alex|mihai|marius|marian|cristian|cristi|daniel|dan|dani|florin|gabriel|radu|vlad|[sșş]tefan|bogdan|adrian|adi|c[aă]t[aă]lin|ciprian|claudiu|constantin|costel|costi|costin|cornel|corneliu|cosmin|drago[sșş]|dorin|doru|emil|eugen|eduard|felix|filip|grigore|iacob|ionel|ionu[tțţ]|iancu|lauren[tțţ]iu|liviu|lucian|matei|octavian|ovidiu|paul|r[aă]zvan|robert|sebastian|sergiu|silviu|sorin|teodor|tiberiu|traian|tudor|valentin|valeriu|victor|viorel|virgil|aurel|david|denis|john|michael|peter|thomas)$/i;
const N_F = /^(?:carmen|ines|iris|lili|mimi|zoe|denise|nicole|alice|beatrice|irene|sanda|simone|noemi|ruth|esther|ester|mary|emily|anne|jane|kate|sophie|chloe|lucy|luiz[aă]|geta|tan[tț]i|aglaia)$/i, N_X = /^(?:andrea|nicola|sasha|sa[sșş]a|gabi|vali|misha|mi[sșş]a|sandu|juca|attila|bela|b[eé]la|g[eé]za|gyula|joshua|ezra|noah|elisha)$/i;
function genderOfName(name){
  const w = String(name || '').trim().split(/[\s,]+/).filter(x => !/^(?:dl|dna|dra|dr|d-na|d-l|tanti|nenea|nea|coana|profa|prof|ing|inginer\p{L}*|doamna|domnul)\.?$/iu.test(x))[0] || ''; if(w.length < 3) return '';
  const t = String(name).trim(); if(/^(?:tanti|coana|doamna|dna|d-na|dra)(?!\p{L})/iu.test(t)) return 'f'; if(/^(?:nenea|nea|domnul|dl|d-l)(?!\p{L})/iu.test(t)) return 'm';
  return N_X.test(w) ? '' : N_M.test(w) ? 'm' : N_F.test(w) || /[aă]$/i.test(w) ? 'f' : '';
}
function phoneVoice(lang = 'ro-RO', c, who){
  const vs = phoneVoices(lang); if(!vs.length) return null;
  { const cA = c && !who && c.duo && c.duo.aRef ? duoA0(c) : c; if(cA && !who && cA.vName){ const v = vs.find(x => x.name === cA.vName); if(v) return v; } }
  const B = who && c && c.duo ? duoB(c) : null;   // 14.3: a doua din duo, cu vocea aleasă pentru ea
  if(B && B.vName){ const v = vs.find(x => x.name === B.vName); if(v) return v; }
  const g = c ? (who ? (B && B.gender) || genderOfText((c.duo && c.duo.b && c.duo.b.aspect || '') + ' ' + (c.duo && c.duo.b && c.duo.b.persona || '')) || genderOf(c) : genderOf(c)) : '';
  const avoid = who && c ? (phoneVoice(lang, c) || {}).name : '';
  return [...vs].sort((a, b) => voxScore(b, g, lang, avoid) - voxScore(a, g, lang, avoid))[0] || null;
}
// tonul de bază: vocea potrivită genului = natural; vocea de alt gen (singura din telefon) = mutat mai mult; vocea necunoscută = ca înainte
function voxBase(c, v, who){
  if(c && c.vPitch && !who) return c.vPitch;
  if(who && c && c.duo && duoB(c) && duoB(c).vPitch) return duoB(c).vPitch;   // 14.3
  const g = c ? (who ? genderOfText((c.duo && c.duo.b && c.duo.b.aspect || '') + ' ' + (c.duo && c.duo.b && c.duo.b.persona || '')) || genderOf(c) : genderOf(c)) : '', vg = voxGender(v);
  if(!g) return 1;
  if(vg === g) return 1;
  if(vg) return g === 'm' ? .8 : 1.2;
  return g === 'm' ? .9 : 1.06;
}
// redare sigură: replicile rămân ținute, ceas de siguranță, reluare fără voce la eroare, pauză/reluare pentru vocile de rețea pe calculator
const TTS_KEEP = new Set(); let ttsAct = 0, ttsDog = 0, ttsKA = 0;
const IS_ANDROID = /android/i.test(navigator.userAgent || '');
const ttsEst = u => Math.max(1500, String(u.text || '').length / (11 * (u.rate || 1)) * 1000);
function ttsFinish(u, ev){
  if(u._fin) return; u._fin = true; TTS_KEEP.delete(u); ttsAct = performance.now();
  try{ u._end && u._end.call(u, ev || {type:'end', utterance:u}); }catch(e){ console.warn(e); }
}
function ttsWatch(){
  if(ttsDog) return;
  ttsDog = setInterval(() => {
    if(!TTS_KEEP.size){ clearInterval(ttsDog); ttsDog = 0; clearInterval(ttsKA); ttsKA = 0; return; }
    const now = performance.now(), head = [...TTS_KEEP][0];
    if(head._st){
      // 17.37: în apel, unele voci nu anunță că au terminat; dacă motorul tace de 1,5 s după cât trebuia să dureze, replica e gata
      if(head._rtag === 'apel'){ let on = true; try{ on = speechSynthesis.speaking || speechSynthesis.pending; }catch(e){jErr(e,'ttsWatch');} head._mute = on || now - head._st < ttsEst(head) ? 0 : (head._mute || 0) + 1; if(head._mute >= 3){ ttsFinish(head, {type:'end', utterance:head}); return; } }
      if(now - head._st > ttsEst(head) * 2.4 + 5000){ console.warn('tts: replica nu s-a terminat, o închid', head.text); ttsFinish(head, {type:'forced', utterance:head}); let sp = false; try{ sp = speechSynthesis.speaking; }catch(e){jErr(e,'ttsWatch');} if(sp) ttsCancel(); }   // motorul a rămas agățat: îl eliberăm (restul replicii se pierde, dar apelul merge mai departe)
    } else if(now - Math.max(head._q || 0, ttsAct) > 7000){
      let sp = false; try{ sp = speechSynthesis.speaking; }catch(e){jErr(e,'ttsWatch');}
      if(sp && now - Math.max(head._q || 0, ttsAct) < 25000) return;          // altă voce încă vorbește; dacă motorul stă agățat peste 25 s, îl eliberăm
      if(sp){ console.warn('tts: motorul de voce stă agățat, îl repornesc'); ttsCancel(); return; }
      if(!head._retry && head.voice){ ttsRetry(head); return; }
      console.warn('tts: replica n-a pornit, o închid', head.text); ttsFinish(head, {type:'error', error:'stalled', utterance:head});
    }
  }, 500);
}
function ttsRetry(u){
  // aceeași replică, fără vocea aleasă: motorul alege vocea implicită a limbii
  u._retry = true; TTS_KEEP.delete(u);
  const u2 = new SpeechSynthesisUtterance(u.text); u2.lang = u.lang; u2.pitch = u.pitch; u2.rate = u.rate; u2.volume = u.volume;
  u2.onboundary = u.onboundary; u2._st0 = u._st0; u2._end = (ev) => ttsFinish(u, ev); u2._retry = true;
  u2._start = u._start; u2._fin = false; ttsWire(u2, u);
  try{ speechSynthesis.speak(u2); }catch(e){jErr(e,'ttsRetry'); ttsFinish(u, {type:'error', error:'speak'}); }
}
function ttsWire(u, orig){
  const o = orig || u; u._q = performance.now(); TTS_KEEP.add(u);
  u.onstart = ev => { u._st = performance.now(); ttsAct = u._st; if(!o._started){ o._started = true; try{ o._start && o._start.call(o, ev); }catch(e){ console.warn(e); } } ttsKeepAlive(u); };
  const ob = u.onboundary; if(ob && !ob._w){ const w = ev => { ttsAct = performance.now(); ob.call(u, ev); }; w._w = 1; u.onboundary = w; }
  u.onend = ev => { if(u !== o){ TTS_KEEP.delete(u); } ttsFinish(o, ev || {type:'end', utterance:o}); };
  u.onerror = ev => {
    const er = ev && ev.error;
    if(!u._strictVoice && !u._retry && u.voice && /voice-unavailable|language-unavailable|synthesis-failed|synthesis-unavailable|audio-busy|audio-hardware/.test(er || '')){ ttsRetry(u); return; }
    if(u !== o) TTS_KEEP.delete(u);
    ttsFinish(o, {type:'error', error:er || 'error', utterance:o});
  };
}
function ttsKeepAlive(u){
  // Chrome pe calculator tăia vocile de rețea după ~15 s fără să anunțe sfârșitul; pe Android pause() ar opri tot, deci acolo nu
  if(IS_ANDROID || ttsKA || !u.voice || u.voice.localService !== false) return;
  ttsKA = setInterval(() => { try{ if(!speechSynthesis.speaking){ clearInterval(ttsKA); ttsKA = 0; return; } speechSynthesis.pause(); speechSynthesis.resume(); }catch(e){jErr(e,'ttsKeepAlive');} }, 10000);
}
// oprește tot: replicile din coadă se încheie acum (ca în browser), apoi motorul de voce
function ttsCancel(){
  elStop();
  rvStop();   // 12.9: și vocea reală
  const all = [...TTS_KEEP]; TTS_KEEP.clear();
  all.forEach(u => ttsFinish(u, {type:'error', error:'interrupted', utterance:u}));
  try{ window.speechSynthesis && speechSynthesis.cancel(); }catch(e){jErr(e,'ttsCancel');}
}
function ttsPlay(u){
  if(u && u._rc && rvOn(u._rc)) return rvPlay(u);   // 12.9: personajul are voce reală
  // păstrează handlerele puse de cel care cheamă, apoi le învelește
  u._start = u.onstart; u._end = u.onend || u.onerror; ttsWire(u);
  try{ if(speechSynthesis.paused) speechSynthesis.resume(); }catch(e){jErr(e,'ttsPlay');}
  try{ speechSynthesis.speak(u); }catch(e){jErr(e,'ttsPlay'); ttsFinish(u, {type:'error', error:'speak'}); }
  ttsWatch();
  return u;
}
function speakPhone(c, text, onEnd){
  if(!('speechSynthesis' in window)){ toast('Telefonul nu are voce pentru citire.'); onEnd && onEnd(); return null; }
  ttsCancel();
  // propoziție cu propoziție: pauzele dintre ele sună mai omenește decât un singur bloc
  // 9.63: două personaje: fără „Nume:”, iar a doua vorbește cu alt ton și puțin altă viteză
  // 9.69: a doua primește, dacă telefonul are, altă voce (după genul ei); fiecare cu tonul de bază potrivit vocii
  const segs = duoOn(c) ? duoSplit(c, text).map(x => ({k:x.k, t:ttsText(x.t, false)})) : [{k:0, t:ttsText(text, false)}];
  const parts = segs.flatMap(sg => (sg.t.match(/[^.!?…]+[.!?…]*/g) || []).filter(p => p.trim()).flatMap(p => ttsSplitLong(p).map(x => ({p:x, k:sg.k}))));
  const lang = langOf(c), V = [phoneVoice(lang, c), duoOn(c) ? phoneVoice(lang, c, 1) : null];
  const same2 = !V[1] || (V[0] && V[1].name === V[0].name), B = [voxBase(c, V[0]), duoOn(c) && !same2 ? voxBase(c, V[1], 1) : voxBase(c, V[0])];   // aceeași voce: același ton de bază, a doua mai jos (×0,84)
  let off = 0, full = segs.map(x => x.t).join(' ');
  parts.forEach(({p, k:who}, k) => {
    const v = V[who] || V[0], sameV = who && same2;
    const u = new SpeechSynthesisUtterance(p.trim()); u.lang = lang; if(v) u.voice = v; if(!who) u._rc = c;
    const at = full.indexOf(p.trim(), off); const base0 = at >= 0 ? at : off; off = base0 + p.trim().length;
    u.pitch = Math.min(2, Math.max(.1, B[who] * (sameV ? .84 : 1) * (1 + (k % 2 ? .02 : -.02)))); u.rate = (/\?\s*$/.test(p) ? 1.02 : .97) * (who ? 1.06 : 1);
    u.onboundary = e => { if(window.__talk) window.__talk(e, base0); };
    if(k === parts.length - 1){ u.onend = u.onerror = () => onEnd && onEnd(); }
    ttsPlay(u);
  });
  if(!parts.length) onEnd && onEnd();
}
// o bucată prea lungă (fără virgulă) se taie la un spațiu, ca să nu treacă de ~15 s într-o singură replică
function ttsSplitLong(p, max = 170){
  const out = []; let s = String(p);
  while(s.length > max){ let cut = s.lastIndexOf(', ', max); if(cut < max * .4) cut = s.lastIndexOf(' ', max); if(cut < max * .4) cut = max; out.push(s.slice(0, cut + 1)); s = s.slice(cut + 1); }
  if(s.trim()) out.push(s);
  return out;
}
// 9.70: înainte să vorbească: niciun microfon deschis, iar pe Android o pauză scurtă după ultimul (sunetul revine din „modul apel”)
let ttsGateP = null, ttsGateAt = 0;
function ttsGate(){
  if(!IS_ANDROID || typeof REC === 'undefined') return Promise.resolve();
  const now = performance.now(), need = REC.on ? now + 700 : Math.max(now, REC.endAt + 450);
  if(need <= now + 5) return Promise.resolve();
  if(ttsGateP && ttsGateAt >= need) return ttsGateP;
  ttsGateAt = need;
  return ttsGateP = new Promise(res => setTimeout(res, need - now));
}
/* ═════════ 🎙️ 12.9: vocea reală (HeyGen Voice 1.0 Turbo, prin Runware, direct din telefon) ═════════
   (1) Fiecare personaj feminin primește singur o voce reală după fire (`rvAuto`: caldă, calmă, veselă, energică, relaxată, serioasă),
       aleasă stabil după id; din profil → 🎙️ Vocea o asculți (▶) și o schimbi, sau alegi „doar vocea telefonului”.
   (2) Merge peste tot unde vorbea telefonul: `ttsPlay` trimite replica la Runware (`rvPlay`) dacă personajul are voce reală.
       Replicile se cer toate deodată și se redau în ordine (`RV.q`); cuvintele se aprind pe durata reală a sunetului,
       iar gura urmează volumul real al vocii (`RV.amp`, din analizorul WebAudio).
   (3) Pornirea: la începutul apelului se pregătesc „Hm…”, „Păi…”, „Pa, pa!” (`rvWarm`); când răspunsul întârzie, unul din ele
       acoperă așteptarea, apoi vine prima propoziție (cerută separat, ca să sosească repede).
   (4) Rezerva: Runware nu răspunde (eroare / peste 9 s în apel) → replica asta o spune vocea telefonului; după 3 eșecuri la rând,
       5 minute doar vocea telefonului. Cost: $0,000004 pe caracter (~$0,004 la 1.000 de caractere), în Consum la „voce”. */
const RV_MODEL = 'heygen:voice@1.0-turbo', RV_USD_CH = 0.000004, RV_LANGS = 'ar be bg ca cs da de el en es fa fi fr he hi hr hu id it ja ko mk ms nl pl pt ro ru sk sl sr sv ta th tl tr uk vi zh'.split(' ');
const RV_VOICES = [
  {id:'41f17b4ebd334ac99a91c2aada5f86d7', n:'Cecily', d:'caldă, prietenoasă', g:'cald'},
  {id:'48476d5a314943149b9522fb666b128a', n:'Noelle', d:'caldă, liniștitoare', g:'cald'},
  {id:'3195f3da04c94984a0a77a4b757c8119', n:'Elowen', d:'caldă, liniștitoare', g:'calm'},
  {id:'83548de556df48ba8c09c42a57c51d85', n:'Nadine', d:'calmă, blândă', g:'calm'},
  {id:'6ab7f456be114a109f8c8006567f638c', n:'Felicity', d:'veselă, vioaie', g:'vesel'},
  {id:'75300849b571414c8d62693289cb6509', n:'Sabrina', d:'veselă, vioaie', g:'vesel'},
  {id:'880609d7e76e4360ba44e65f0774d4e6', n:'Marielle', d:'veselă, vioaie', g:'vesel'},
  {id:'69a83c97b51a4bb5a3d0fb0ce1699431', n:'Corinne', d:'luminoasă, energică', g:'energic'},
  {id:'660022d4c7ff428cbb5787685e8df571', n:'Iona', d:'luminoasă, energică', g:'energic'},
  {id:'f415c3cd23db47c1b4fe834387d26449', n:'Jocelyn', d:'luminoasă, energică', g:'energic'},
  {id:'a6752292cd204ac4a80a25fb575b1327', n:'Tabitha', d:'de conversație, relaxată', g:'relaxat'},
  {id:'aa9746e325ff46d482a54fe5bc87890f', n:'Meredith', d:'serioasă, așezată', g:'serios'}];
const RV_FIRE = {
  vesel:/vesel|jucăuș|jucaus|amuzant|glum|haios|hazli|năzdrăvan|nazdravan|zâmbăre|zambare|optimist|copilăros|cheerful|playful|bubbly|funny/i,
  energic:/energ|dinamic|sportiv|îndrăzne|indrazne|aventur|pasional|explozi|impulsiv|curajo|neastâmpăr|wild|bold|energetic|passionate/i,
  calm:/calm|liniștit|linistit|blând|bland|timid|sfios|introvert|visător|visator|delicat|discret|rezervat|shy|gentle|quiet/i,
  cald:/cald|grijuli|afectuos|tandr|dulce|matern|empatic|iubito|drăgăl|dragal|sweet|caring|warm|affectionate/i,
  serios:/serios|sobru|ambiți|ambiti|profesion|elegant|rafinat|sarcastic|dominan|rece\b|distant|stăpân|stapan|strict|cold|serious/i,
  relaxat:/relaxat|lejer|cool\b|boem|direct|spontan|nonșalant|nonsalant|chill|easygoing|laid.?back/i};
function rvAuto(c){
  const t = [c.persona, c.tagline, c.desc, c.look, c.aspect].filter(Boolean).join(' ').slice(0, 1600);
  let best = 'cald', bn = 0;
  for(const [g, re] of Object.entries(RV_FIRE)){ const n = (t.match(new RegExp(re.source, 'gi')) || []).length; if(n > bn){ bn = n; best = g; } }
  const vs = RV_VOICES.filter(v => v.g === best); let h = 0; for(const ch of String(c.id || c.name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return vs[h % vs.length];
}
const rvVoiceOf = c => (c && c.rvVoice && RV_VOICES.find(v => v.id === c.rvVoice)) || rvAuto(c || {});
const rvLang = c => String(langOf(c) || 'ro-RO').slice(0, 2).toLowerCase();
const RV = {cache:new Map(), q:[], cur:null, amp:-1, ac:null, an:null, buf:null, raf:0, fail:0, failAt:0};
/* 13.0: genul pentru voce doar din aspect (în poveste „el” ești de obicei tu, și personajul ieșea „bărbat”) */
const rvGender = c => c && (c.gender === 'f' || c.gender === 'm') ? c.gender : genderOfText((c && c.look || '') + ' ' + (c && c.aspect || ''));
// se poate alege (cheia Runware în telefon, vocea reală pornită, limba suportată)
function rvAvail(c){ return !!(c && S.voiceReal !== 'off' && String(S.rwKey || '').trim() && RV_LANGS.includes(rvLang(c))); }
// de ce nu vorbește acum cu vocea reală ('' = vorbește)
function rvWhy(c){
  if(!c) return 'niciun personaj';
  if(S.voiceReal === 'off') return 'vocea reală e oprită (Setări → Voce)';
  if(!String(S.rwKey || '').trim()) return 'lipsește cheia Runware din telefon (Setări → Claude și chei → 🔑 Cheie Runware)';
  if(!RV_LANGS.includes(rvLang(c))) return 'limba personajului nu e suportată';
  if(c.rvVoice === 'off') return 'ai ales „doar vocea telefonului”';
  if(!c.rvVoice && rvGender(c) === 'm') return 'personaj masculin: alege o voce de mai jos ca s-o pornești';
  if(rwCapLeft() < .01) return `plafonul zilnic Runware e atins (${usd(rwDay().usd)} azi): mărește-l din Setări → Poze sau revino mâine`;
  if(RV.fail >= 3 && Date.now() - RV.failAt < 5 * 60e3) return 'Runware n-a răspuns de 3 ori la rând; reîncearcă singură în câteva minute' + (RV.lastErr ? ` (${RV.lastErr})` : '');
  if(navigator.onLine === false) return 'fără internet';
  return '';
}
const rvOn = c => !!c && rvWhy(c) === '';
function rvFetch(c, text, o = {}){
  const v = rvVoiceOf(c), t = String(text || '').trim().slice(0, 4900), ex = o.ex ?? .9, key = v.id + '|' + ex + '|' + t;
  if(RV.cache.has(key)) return RV.cache.get(key);
  const p = (async () => {
    if(!t) throw new Error('nimic de spus');
    const task = {taskType:'audioInference', taskUUID:crypto.randomUUID(), model:RV_MODEL, speech:{text:t, voice:v.id, language:rvLang(c)}, outputType:'base64Data', outputFormat:'MP3',
      audioSettings:{channels:1, bitrate:64}, includeCost:true, deliveryMethod:'sync', settings:{expressiveness:ex}};
    const tac = new AbortController(), tT = setTimeout(() => tac.abort(), o.ms || 25000);
    let r, d = null;
    try{
      try{ r = await fetch(RW_URL, {method:'POST', signal:tac.signal, headers:{'content-type':'application/json', authorization:'Bearer ' + String(S.rwKey).trim()}, body:JSON.stringify([task])}); }
      catch(e){jErr(e,'rvFetch'); throw new Error(tac.signal.aborted ? 'Vocea Runware: timp depășit' : 'Vocea Runware: rețea'); }
      try{ d = await r.json(); }catch(e){jErr(e,'rvFetch');}
    } finally { clearTimeout(tT); }
    const errs = d && (d.errors || (d.error ? [d.error] : null)), x = d && Array.isArray(d.data) ? d.data.find(y => y && (y.audioBase64Data || y.audioDataURI || y.audioURL)) : null;
    if(!r.ok || !x){
      const e0 = errs && errs[0], m = String(typeof e0 === 'string' ? e0 : (e0 && (e0.message || e0.code)) || ('HTTP ' + r.status));
      if(RW_TRANSIENT.test(m)) S.rwBusyAt = Date.now();
      creditHit('r', m);
      throw new Error('Vocea Runware: ' + m.slice(0, 160) + (/credit|balance|insufficient/i.test(m) ? ' (reîncarcă creditul în contul Runware)' : ''));
    }
    let blob;
    if(x.audioBase64Data || x.audioDataURI) blob = b64ToBlob(x.audioBase64Data || String(x.audioDataURI).split(',')[1], 'audio/mpeg');
    else blob = await (await fetch(x.audioURL)).blob();
    const cost = +x.cost >= 0 && +x.cost < 1 ? +x.cost : t.length * RV_USD_CH;
    const day = rwDay(); day.usd = Math.round((day.usd + cost) * 1e6) / 1e6; saveSettings();
    addUsage(c && c.id, cost, 'voc', null, o.tag || 'voce');
    RV.fail = 0; p.ok = true;
    return blob;
  })();
  RV.cache.set(key, p);
  p.catch(e => { RV.cache.delete(key); RV.fail++; RV.failAt = Date.now(); RV.lastErr = String(e && e.message || '').replace(/^Vocea Runware: /, '').slice(0, 120); console.warn(e && e.message); });
  while(RV.cache.size > 90) RV.cache.delete(RV.cache.keys().next().value);
  return p;
}
function rvAC(){
  try{
    if(!RV.ac || RV.ac.state === 'closed'){ RV.ac = new (window.AudioContext || window.webkitAudioContext)(); RV.an = RV.ac.createAnalyser(); RV.an.fftSize = 1024; RV.an.connect(RV.ac.destination); RV.buf = new Float32Array(RV.an.fftSize); }
    if(RV.ac.state === 'suspended') RV.ac.resume().catch(e => jErr(e,'rvAC'));
  }catch(e){jErr(e,'rvAC'); RV.ac = null; }
  return RV.ac;
}
addEventListener('pointerdown', () => { if(S.voiceReal !== 'off' && String(S.rwKey || '').trim()) rvAC(); }, {passive:true, capture:true});   // sunetul se deblochează la o atingere
// replica u (o SpeechSynthesisUtterance pregătită de cel care cheamă): se cere la Runware și intră în coadă
function rvPlay(u){
  u._start = u.onstart; u._end = u.onend || u.onerror; u._cut = true;   // _cut: viteza vocii de telefon nu se calibrează pe asta
  u._rv = rvFetch(u._rc, u.text, {tag:u._rtag}); u._rv.catch(e => jErr(e,'rvPlay'));
  if(u._fill){   // „hm…”: doar dacă e deja gata și nu vorbește nimic acum; altfel nu mai are rost
    if(RV.cur || !u._rv.ok){ ttsFinish(u, {type:'end', utterance:u}); return u; }
    RV.q.unshift(u);
  } else RV.q.push(u);
  rvNext(); return u;
}
async function rvNext(){
  if(RV.cur || !RV.q.length) return;
  const u = RV.cur = RV.q.shift();
  let blob = null;
  try{ blob = await Promise.race([u._rv, sleep(u._wait || (call ? 9000 : 20000)).then(() => { throw new Error('prea încet'); })]); }catch(e){jErr(e,'rvNext'); blob = null; }
  if(RV.cur !== u) return;
  if(!blob){ rvPhone(u); return; }
  const ac = rvAC(); let ab = null;
  try{ if(ac && ac.state === 'running') ab = await ac.decodeAudioData(await blob.arrayBuffer()); }catch(e){jErr(e,'rvNext'); ab = null; }
  if(RV.cur !== u) return;
  if(ab){
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = ab; g.gain.value = Math.max(.05, Math.min(1, u.volume ?? 1)); src.connect(g); g.connect(RV.an);
    u._src = src; src.onended = () => rvDone(u, 'end'); src.start(); rvBegin(u, ab.duration);
    return;
  }
  const a = new Audio(URL.createObjectURL(blob)); u._el = a; a.volume = Math.max(.05, Math.min(1, u.volume ?? 1));
  a.onended = () => rvDone(u, 'end'); a.onerror = () => { if(RV.cur === u && !u._st) rvPhone(u); else rvDone(u, 'end'); };
  a.play().then(() => { if(RV.cur === u) rvBegin(u, Number.isFinite(a.duration) && a.duration > 0 ? a.duration : ttsEst(u) / 1000); }).catch(_je => {jErr(_je,'rvNext'); if(RV.cur === u) rvPhone(u); });
}
function rvBegin(u, dur){
  u._st = performance.now(); u._tm = [];
  RV.amp = u._src ? 0 : -1;
  try{ u._start && u._start.call(u, {type:'start', utterance:u}); }catch(e){ console.warn(e); }
  // cuvintele, pe durata reală a sunetului (subtitrarea se aprinde, gura le urmează)
  const L = u.text.length || 1, lead = .08, span = Math.max(.2, dur - lead - .15);
  for(const mm of u.text.matchAll(/[\p{L}\p{N}'’-]+/gu)){ const i = mm.index; u._tm.push(setTimeout(() => { if(RV.cur === u && u.onboundary) try{ u.onboundary({name:'word', charIndex:i, charLength:mm[0].length, utterance:u}); }catch(e){jErr(e,'rvBegin');} }, (lead + i / L * span) * 1000)); }
  if(u._src && !RV.raf) RV.raf = requestAnimationFrame(rvAmp);
}
function rvAmp(){
  const u = RV.cur; if(!u || !u._src || !RV.an){ RV.amp = -1; RV.raf = 0; return; }
  RV.an.getFloatTimeDomainData(RV.buf); let s = 0; for(let i = 0; i < RV.buf.length; i++) s += RV.buf[i] * RV.buf[i];
  const r = Math.sqrt(s / RV.buf.length); RV.amp = RV.amp < 0 ? r : RV.amp * .45 + r * .55;
  RV.raf = requestAnimationFrame(rvAmp);
}
function rvClear(u){ (u._tm || []).forEach(clearTimeout); u._tm = []; try{ u._src && u._src.stop(); }catch(e){jErr(e,'rvClear');} try{ if(u._el){ u._el.pause(); URL.revokeObjectURL(u._el.src); } }catch(e){jErr(e,'rvClear');} }
function rvDone(u, type){
  if(u._fin) return; rvClear(u);
  if(RV.cur === u){ RV.cur = null; RV.amp = -1; }
  ttsFinish(u, {type, utterance:u});
  rvNext();
}
// Runware n-a dat sunetul la timp: replica asta o spune vocea telefonului, apoi coada merge mai departe
function rvPhone(u){
  if(u._fin) return;
  const end0 = u._end; u._rvPh = true;
  u._end = function(ev){ try{ end0 && end0.call(u, ev); } finally { if(RV.cur === u){ RV.cur = null; rvNext(); } } };
  ttsWire(u);
  try{ if(speechSynthesis.paused) speechSynthesis.resume(); }catch(e){jErr(e,'rvPhone');}
  try{ speechSynthesis.speak(u); }catch(e){jErr(e,'rvPhone'); ttsFinish(u, {type:'error', error:'speak'}); }
  ttsWatch();
}
// oprește tot ce e în coada vocii reale (ce a rămas în vocea telefonului oprește `ttsCancel`)
function rvStop(){
  const all = [RV.cur, ...RV.q].filter(Boolean); RV.q = []; RV.cur = null; RV.amp = -1;
  for(const u of all){ rvClear(u); if(!u._rvPh) ttsFinish(u, {type:'error', error:'interrupted', utterance:u}); }
}
const rvBusy = () => !!(RV.cur || RV.q.length);
// la începutul apelului: replicile scurte, gata dinainte (acoperă așteptarea primei propoziții)
const RV_WARM = ['Păi…', 'Stai…', 'Păi, stai…', 'Hmm, păi…', 'Îhî…', 'Aha…', 'Da…'];
async function rvWarm(c){
  const cc = c && c.c; if(!cc || !rvOn(cc) || rvLang(cc) !== 'ro') return;
  const all = [...RV_WARM, ...(CALL_BYE.ro || [])].flatMap(t => callChunks(t).flatMap(([s]) => ttsSplitLong(s).map(x => x.trim()))).filter(Boolean);
  for(let i = 0; i < all.length; i += 2){ if(call !== c) return; await Promise.allSettled(all.slice(i, i + 2).map(t => rvFetch(cc, t, {tag:'apel'}))); }
}
const rvLabel = c => { const v = rvVoiceOf(c); return v.n + ' · ' + v.d; };
function rvSample(c, id){
  const w = rvWhy({...c, rvVoice:id}); if(w){ toast('🎙️ Nu pot reda vocea reală: ' + w + '.', 4500); return; }
  const k = c.rvVoice; c.rvVoice = id; stopAllVoice(); speakPhone(c, SAMPLE(c)); if(k === undefined) delete c.rvVoice; else c.rvVoice = k;
}
// 13.0: Setări → Voce: toate personajele cu vocea lor; atingi unul → foaia lui 🎙️ Vocea
function rvCharsSheet(){
  const L = chars.filter(c => !c.dead);
  openSheet(`<h4>🎙️ Vocea fiecărui personaj</h4><div class="pad">${L.length ? L.map(c => `<button type="button" class="opt" data-rvc="${esc(String(c.id))}"><i>${rvOn(c) ? '🎙️' : '📱'}</i>${esc(c.name)} <small>${esc(voiceLabel(c))}</small></button>`).join('') : '<p class="hint">Niciun personaj încă.</p>'}
    <div class="btns"><button class="btn pri" data-close>Gata</button></div></div>`);
  $$('.sheet [data-rvc]').forEach(b => b.onclick = () => { const c = charById(b.dataset.rvc); if(!c) return; closeSheet(); pickVoice(c, () => {}); });
}
// 13.0: o cerere reală la Runware, cu rezultatul în clar
async function rvTest(btn){
  const out = $('#rvHint'), c = chars.find(x => !x.dead && rvOn(x)) || chars[0] || {id:'test', name:'Taifas', look:'woman'};
  const w = rvWhy({...c, rvVoice:c.rvVoice && c.rvVoice !== 'off' ? c.rvVoice : rvAuto(c).id});
  if(w){ if(out) out.textContent = '⚠️ ' + w[0].toUpperCase() + w.slice(1) + '.'; return; }
  if(btn) btn.disabled = true; if(out) out.textContent = '⏳ Cer o propoziție la Runware…';
  const t0 = performance.now();
  try{ const b = await rvFetch({...c, rvVoice:c.rvVoice && c.rvVoice !== 'off' ? c.rvVoice : rvAuto(c).id}, `Bună! Sunt ${c.name}. Așa sună vocea mea reală.`, {tag:'voce'});
    if(out) out.textContent = `✅ Merge: ${rvVoiceOf({...c, rvVoice:c.rvVoice && c.rvVoice !== 'off' ? c.rvVoice : rvAuto(c).id}).n}, răspuns în ${((performance.now() - t0) / 1000).toFixed(1).replace('.', ',')} s.`;
    stopAllVoice(); const a = vAudio = new Audio(URL.createObjectURL(b)); a.onended = () => URL.revokeObjectURL(a.src); a.play().catch(e => jErr(e,'rvTest')); }
  catch(e){ if(out) out.textContent = '❌ Runware a răspuns: ' + String(e.message || e).replace(/^Vocea Runware: /, ''); }
  finally{ if(btn) btn.disabled = false; }
}
// foaia 🎙️ Vocea: vocile reale sus (▶ ascultă, alege), apoi vocile telefonului (rezerva)
function rvPickHTML(c){
  if(!rvAvail(c)) return `<p class="hint">🎙️ Vocea reală (HeyGen): ${esc(rvWhy(c))}.</p>`;
  const on = rvOn(c), why = rvWhy(c), curV = c.rvVoice && c.rvVoice !== 'off' ? rvVoiceOf(c) : null, auto = rvAuto(c);
  const row = v => `<div class="vrow${curV && c.rvVoice === v.id ? ' on' : ''}"><button type="button" class="opt" data-rvn="${v.id}"><i>🎙️</i>${esc(v.n)} <small>${esc(v.d)}</small>${curV && c.rvVoice === v.id ? ' ✓' : ''}</button><button type="button" class="btn sm" data-rvt="${v.id}" aria-label="Ascultă">▶</button></div>`;
  return `<p style="margin:2px 0 6px"><b>Voce reală</b> <small class="hint">(HeyGen prin Runware, ~$0,004 la 1.000 de caractere)</small></p>
    <p class="hint" id="rvWhy">${on ? '✅ Vorbește acum cu ' + esc(rvVoiceOf(c).n) + '.' : '⚠️ Acum vorbește vocea telefonului: ' + esc(why) + '.'}</p>
    <button type="button" class="opt" data-rvauto><i>✨</i>Automat, după fire <small>(${esc(auto.n)} · ${esc(auto.d)})</small>${!c.rvVoice && rvGender(c) !== 'm' ? ' ✓' : ''}</button>
    ${RV_VOICES.map(row).join('')}
    <button type="button" class="opt" data-rvoff><i>📱</i>Doar vocea telefonului${c.rvVoice === 'off' || (!c.rvVoice && rvGender(c) === 'm') ? ' ✓' : ''}</button>
    <p style="margin:12px 0 4px"><b>Vocea telefonului</b> <small class="hint">(rezerva, când Runware nu răspunde)</small></p>`;
}
function rvPickBind(c, done){
  const save = async id => { if(id === undefined) delete c.rvVoice; else c.rvVoice = id; await saveChars(); closeSheet(); done && done(); if(id !== 'off') voiceSample(c); };
  $$('.sheet [data-rvt]').forEach(b => b.onclick = () => rvSample(c, b.dataset.rvt));
  $$('.sheet [data-rvn]').forEach(b => b.onclick = () => save(b.dataset.rvn));
  const a = $('.sheet [data-rvauto]'); if(a) a.onclick = () => save(rvGender(c) !== 'm' ? undefined : rvAuto(c).id);
  const o = $('.sheet [data-rvoff]'); if(o) o.onclick = () => save('off');
}

voxLoad();   // 9.69: lista de voci se încarcă de la pornire (pe Android vine abia după câteva sute de ms)
// înregistrarea păstrată (din versiunile cu voce umană), dacă există
const audioFor = m => DB.get(ttsKey(m)).catch(e => (jErr(e,'audioFor'),null));
async function playVoice(m, el){
  const bars = [...el.querySelectorAll('.wave i')], btn = el.querySelector('.vplay'), dl = el.querySelector('.dur');
  if(vPlaying === el){ stopAllVoice(); return; }
  stopAllVoice();
  const meta = m.vmeta && m.vmeta[m.alt || 0]; let total = meta ? meta.d : voiceDur(m.text);
  const stopUI = () => { bars.forEach(b => b.classList.remove('on')); btn.textContent = '▶'; clearInterval(el._t); dl.textContent = fmtDur(total); if(vPlaying === el) vPlaying = null; };
  vPlaying = el; el._stop = stopUI;
  const prog = f => { const k = Math.min(bars.length, Math.round(f * bars.length)); bars.forEach((b, i) => b.classList.toggle('on', i < k)); };
  {
    const blob = await audioFor(m);
    if(vPlaying !== el) return;
    if(blob){
      const a = vAudio = new Audio(URL.createObjectURL(blob));
      btn.textContent = '❚❚';
      el._t = setInterval(() => { if(a.duration){ prog(a.currentTime / a.duration); dl.textContent = fmtDur(a.currentTime); } }, 80);
      a.onended = () => { URL.revokeObjectURL(a.src); stopUI(); if(vAudio === a) vAudio = null; };
      a.play().catch(_je => {jErr(_je,'playVoice'); stopUI(); toast('Nu pot porni sunetul.'); });
      const mt = m.vmeta && m.vmeta[m.alt || 0];
      if(meta == null && mt){ total = mt.d; if(mt.w) bars.forEach((b, k) => b.style.height = mt.w[k] + '%'); }
      return;
    }
  }
  if(cur && rvOn(cur) && m.text){   // 12.9
    btn.innerHTML = '<span class="spin"></span>';
    try{ const b = await rvFetch(cur, ttsText(m.text, false), {tag:'vocal', ms:30000}); if(vPlaying !== el) return; await DB.set(ttsKey(m), b); vPlaying = null; btn.textContent = '▶'; return playVoice(m, el); }
    catch(e){jErr(e,'playVoice'); if(vPlaying !== el) return; btn.textContent = '▶'; toast('🎙️ Vocea reală n-a mers acum; vorbește vocea telefonului.', 3000); }
  }
  const t0 = Date.now(), dur = total * 1000;
  btn.textContent = '❚❚';
  el._t = setInterval(() => prog((Date.now() - t0) / dur), 80);
  speakPhone(cur, m.text, stopUI);
}
// 🔊 pe un mesaj scris: înregistrarea păstrată, dacă există, altfel vocea telefonului
async function say(t, m){
  stopAllVoice();
  const b = m && cur ? await audioFor(m) : null;
  if(b){ try{ const a = vAudio = new Audio(URL.createObjectURL(b)); a.onended = () => URL.revokeObjectURL(a.src); await a.play(); return; }catch(e){jErr(e,'say');} }
  speakPhone(cur, t);
}
const SAMPLE = c => `Bună! Sunt ${c.name}. [râde] Deci... așa sună vocea mea. Îți place?`;
function voiceSample(c){ stopAllVoice(); speakPhone(c, SAMPLE(c)); }
function pickVoice(c, done){
  // 9.69: dacă lista de voci nu s-a încărcat încă (Android, imediat după pornire), o așteptăm puțin în loc să spunem că nu există
  if(!phoneVoices(langOf(c)).length && !pickVoice._w){ pickVoice._w = 1; voxWait(2000).then(() => { pickVoice._w = 0; const open = $('.sheet [data-vauto]'); if(open && open.dataset.vc === String(c.id) && phoneVoices(langOf(c)).length){ closeSheet(); pickVoice(c, done); } }); }
  // 9.62: întâi ce voce (cele din telefon pentru limba ei, cu ▶ ascultare), apoi tonul
  // 9.69: vocile potrivite genului ei sus, cu ♀/♂ unde se știe; „Alege automat” spune ce voce ar lua
  const g = genderOf(c), vs = [...phoneVoices(langOf(c))].sort((a, b) => voxScore(b, g, langOf(c)) - voxScore(a, g, langOf(c))), cur0 = phoneVoice(langOf(c), c), auto = (() => { const k = c.vName; delete c.vName; const v = phoneVoice(langOf(c), c); if(k) c.vName = k; return v; })();
  const gIco = v => ({f:' ♀', m:' ♂'})[voxGender(v)] || '';
  const row = (v, i) => `<div class="vrow${cur0 && cur0.name === v.name ? ' on' : ''}"><button type="button" class="opt" data-vn="${i}"><i>${v.localService === false ? '🌐' : '📱'}</i>${esc(v.name)}${gIco(v)}${cur0 && cur0.name === v.name ? ' ✓' : ''}</button><button type="button" class="btn" data-vt="${i}" aria-label="Ascultă">▶</button></div>`;
  openSheet(`<h4>🎙️ Vocea lui ${esc(c.name)}</h4><div class="pad">${rvPickHTML(c)}
    ${vs.length ? vs.slice(0, 12).map(row).join('') + '<p class="hint">🌐 = voce de rețea (de obicei cea mai naturală, are nevoie de internet) · 📱 = voce din telefon. Alte voci românești: Setări Android → Ieșire text în vorbire.</p>' : '<p class="hint">Telefonul nu are încă o voce pentru limba asta. O poți instala din Setări Android → Ieșire text în vorbire.</p>'}
    <button type="button" class="opt" data-vdiag><i>🔧</i>Verifică vocea (ce răspunde telefonul)</button><p class="hint" id="vDiag" hidden></p>
    <button type="button" class="opt" data-vauto data-vc="${esc(String(c.id))}"><i>✨</i>Alege automat${auto ? ` <small>(${esc(auto.name)}${gIco(auto)})</small>` : ''}${c.vName ? '' : ' ✓'}</button>
    <p style="margin:12px 0 4px"><b>Tonul</b></p>
    <div class="seg" id="vPit"><button type="button" data-p=".85" class="${c.vPitch && c.vPitch < 1 ? 'on' : ''}">Mai gravă</button><button type="button" data-p="0" class="${!c.vPitch || c.vPitch === 1 ? 'on' : ''}">Normală</button><button type="button" data-p="1.18" class="${c.vPitch > 1 ? 'on' : ''}">Mai subțire</button></div>
    <div class="btns"><button class="btn pri" data-close>Gata</button></div></div>`);
  rvPickBind(c, done);   // 12.9
  $$('.sheet [data-vt]').forEach(b => b.onclick = () => { const v = vs[+b.dataset.vt], keep = c.vName; c.vName = v.name; voiceSample(c); c.vName = keep; });
  $$('.sheet [data-vn]').forEach(b => b.onclick = async () => { c.vName = vs[+b.dataset.vn].name; await saveChars(); voiceSample(c); closeSheet(); done(); });
  // 9.70: diagnostic: rostește o propoziție direct din atingere și arată ce face motorul de voce (pornit / terminat / eroare)
  $('.sheet [data-vdiag]').onclick = () => {
    const out = $('#vDiag'); out.hidden = false; const all = voxAll(), v = phoneVoice(langOf(c), c), t0 = performance.now(), log = [];
    const show = () => out.innerHTML = [`Voci în telefon: ${all.length} · pentru ${esc(langOf(c))}: ${phoneVoices(langOf(c)).length}`, `Vocea folosită: ${v ? esc(v.name) + (v.localService === false ? ' 🌐' : ' 📱') : 'implicita telefonului'}`, ...log].join('<br>');
    ttsCancel(); show();
    const u = new SpeechSynthesisUtterance(`Bună, sunt ${c.name}. Mă auzi?`); u.lang = langOf(c); if(v) u.voice = v; u.pitch = voxBase(c, v);
    u.onstart = () => { log.push(`✅ a pornit după ${Math.round(performance.now() - t0)} ms`); show(); };
    u.onend = u.onerror = ev => {
      log.push(ev && ev.error ? `❌ eroare: ${esc(ev.error)}` : u._st ? `✅ s-a terminat (${Math.round(performance.now() - t0)} ms). Dacă n-ai auzit nimic, volumul media e jos sau sunetul merge în căștile Bluetooth.` : '⚠️ s-a terminat fără să pornească'); show();
      if(ev && ev.error && !/interrupted|canceled/.test(ev.error)) setTimeout(crossCheck, 300); };
    // 9.72: ultimul test, „gol”: fără oprire înainte, fără voce, fără limbă, fără ton, direct în browser (nimic din codul aplicației)
    const rawCheck = () => {
      let st = false; const r = new SpeechSynthesisUtterance('Test');
      r.onstart = () => { st = true; };
      r.onend = () => { log.push(st ? '✅ testul gol (fără nicio setare a aplicației) MERGE: problema e la setările vocii din aplicație; trimite captura.' : '⚠️ testul gol s-a terminat fără să pornească.'); show(); };
      r.onerror = ev => { log.push(`❌ testul gol dă tot ${esc(ev.error || 'eroare')}: Chrome nu ajunge la motorul de voce al telefonului (nu e de la Taifas). Încearcă: oprire forțată Chrome; Setări → Aplicații → „Speech Recognition and Synthesis from Google” → Baterie: Fără restricții + Pornire automată; actualizează-l din Play; repornește telefonul.`); show(); };
      try{ speechSynthesis.speak(r); }catch(err){ log.push('❌ testul gol: ' + esc(String(err))); show(); }
    };
    // 9.71: vocea limbii ei a eșuat: încercăm o voce engleză, ca să știm dacă e motorul de voce sau doar vocea română
    const crossCheck = () => {
      const en = phoneVoices('en-US').find(x => voxLang(x) === 'en-us') || phoneVoices('en-US')[0];
      const e = new SpeechSynthesisUtterance('Voice test.'); e.lang = 'en-US'; if(en) e.voice = en;
      e.onend = e.onerror = ev => { if(ev && ev.error) setTimeout(rawCheck, 600); log.push(ev && ev.error
        ? `❌ nici vocea engleză nu merge (${esc(ev.error)}).`
        : `✅ vocea engleză merge, deci doar vocea ${esc(langOf(c))} lipsește sau nu e descărcată: Setări Android → Ieșire text în vorbire → ⚙️ lângă motorul Google → Instalează date vocale → Română → descarcă (pe Wi-Fi, dacă e setat „doar Wi-Fi”). Apoi repornește Taifas.`); show(); };
      ttsPlay(e);
    };
    ttsPlay(u);
  };
  $('.sheet [data-vauto]').onclick = async () => { delete c.vName; await saveChars(); closeSheet(); done(); };
  $('#vPit').onclick = async e => { const b = e.target.closest('[data-p]'); if(!b) return; c.vPitch = +b.dataset.p; $$('#vPit button').forEach(x => x.classList.toggle('on', x === b)); await saveChars(); voiceSample(c); };
  $('.sheet [data-close]').addEventListener('click', () => done());
}
const seenMap = new WeakMap();
const devDone = new Set();   // 7.5: pozele deja „developate” în sesiunea asta
const ROOM_IN = {bedroom:'în dormitor', 'living room':'în sufragerie', kitchen:'în bucătărie', bathroom:'în baie', hallway:'pe hol', balcony:'pe balcon', office:'la birou', 'home office':'la birou'};
// „în dormitor”, „în bucătărie”… din starea scenei (doar camerele cunoscute; locurile în engleză nu se afișează)
const whereIn = w => w && w.room && ROOM_IN[String(w.room).toLowerCase()] || '';
function heroHTML(){
  const mode = cur.bg || 'clar', clear = mode === 'clar' && cur.photo && !duoOn(cur);   // 14.3: la duo, mereu coperta cu amândouă
  const online = cur.lastAt && Date.now() - cur.lastAt < 10 * 60e3, wi = chat && chat.where && Date.now() - (chat.where.ts || 0) < 6 * 36e5 ? whereIn(chat.where) : '', lf = lifeNow(cur);
  const dmc = duoOn(cur) && chat && chat.duoMood ? [0, 1].filter(k => chat.duoMood[k] && Date.now() - chat.duoMood[k].ts < 6 * 36e5).map(k => `<span>${esc(duoNm(cur, k).split(' ')[0])}: ${esc(chat.duoMood[k].t)}</span>`) : [];   // 14.3: starea fiecăreia
  const chips = [...dmc, online ? '<span class="on">● online</span>' : '', cur.rel ? `<span>💞 ${esc(relOf(cur).name)}</span>` : '', wi ? `<span>📍 ${esc(wi)}</span>` : lf && lf.w ? `<span>${LIFE_E[lf.b]} ${esc(lf.w)}</span>` : ''].filter(Boolean).join('');
  const ov = `<div class="ov"><b>${esc(cur.name)}</b>${cur.tag ? `<small>${esc(cur.tag)}</small>` : ''}${chips ? `<div class="hchips">${chips}</div>` : ''}</div>`;
  if(clear) return `<div class="hero clear">${ov}</div>`;
  if(duoOn(cur)) return `<div class="hero duohero">${[0, 1].map(k => `<div class="dh d${k}">${duoPic(cur, k) ? `<img data-k="${esc(duoPic(cur, k))}" alt="">` : `<div class="ph" style="background:${k ? 'linear-gradient(135deg,#2f8fd8,#1c5a8c)' : colorFor(cur)}">${esc(duoNm(cur, k)[0])}</div>`}</div>`).join('')}${ov}</div>`;   // 9.64
  return `<div class="hero">${cur.photo ? `<img data-k="${esc(photoNow(cur))}" alt="">` : `<div class="ph" style="background:${colorFor(cur)}">${esc((cur.name || '?')[0])}</div>`}${ov}</div>`;
}
function renderMsgs(toBottom, keep){
  const box = $('#msgs');
  if(msgFor !== chat || msgStart > chat.msgs.length) resetMsgWin();   // altă conversație (fir nou, conversație nouă): fereastra ei
  const near = toBottom && !keep || box.scrollHeight - box.scrollTop - box.clientHeight < 120;   // 17.33: când merge oricum la final, nu mai măsoară pagina de două ori
  let lastAi = -1; chat.msgs.forEach((m, i) => { if(m.role === 'ai' && !m.guest) lastAi = i; });   // 9.97: butoanele rămân pe mesajul ei
  if(lastAi >= 0 && chat.msgs.slice(lastAi + 1).some(m => m.role === 'user')) lastAi = -1;
  let seen = seenMap.get(chat);
  if(!seen){ seen = new Set(chat.msgs.map(m => m.id)); seenMap.set(chat, seen); }
  const st0 = Math.min(msgStart, chat.msgs.length);
  // 9.13: blocuri cu cheie (sus, zile, mesaje, „scrie…”); în pagină se schimbă doar blocurile care s-au schimbat
  const blocks = [st0 > 0 ? ['more', `<div id="msgMore">↑ mesaje mai vechi (${st0})</div>`] : ['hero', heroHTML()]];
  let prevDay = st0 > 0 ? new Date(chat.msgs[st0 - 1].ts || 0).toDateString() : '';
  // 8.9: mesaje grupate (același autor, la mai puțin de 3 minute): colțuri lipite, ora și avatarul doar la ultimul
  const vis = chat.msgs.map((m, i) => !(m.pending && (!m.text || m.hold)) ? i : -1).filter(i => i >= 0);
  const solo = m => m.img || m.pendingImg || m.err || m.sticker || m.gift || m.voice;
  const same = (a, b) => a && b && a.role === b.role && (a.guest || '') === (b.guest || '') && !solo(a) && !solo(b) && !b.reply && Math.abs((b.ts || 0) - (a.ts || 0)) < 3 * 60e3 && dayKey(a.ts || 0) === dayKey(b.ts || 0);
  const grp = {}; vis.forEach((i, k) => { const a = chat.msgs[vis[k - 1]], m = chat.msgs[i], b = chat.msgs[vis[k + 1]]; grp[i] = (same(a, m) ? ' gp' : '') + (same(m, b) ? ' gn' : ''); });
  chat.msgs.forEach((m, i) => {
    if(i < st0){ if(!(m.pending && (!m.text || m.hold))) seen.add(m.id); return; }
    const d = new Date(m.ts || Date.now()).toDateString();
    if(d !== prevDay && !(m.pending && (!m.text || m.hold))){ blocks.push(['day:' + d, `<div class="day"><span>${dayLabel(m.ts || Date.now())}</span></div>`]); prevDay = d; }
    const show = !(m.pending && (!m.text || m.hold));
    const fresh = show && !seen.has(m.id);
    const h = msgHTML(m, i, lastAi, fresh, grp[i] || ''); if(h) blocks.push(['m:' + (m.id || 'i' + i), h]);
    if(fresh && !near && !toBottom && m.role === 'ai') jumpCount++;
    if(show) seen.add(m.id);
  });
  { const ty = typingHTML(); if(ty) blocks.push(['typing', ty]); }
  patchMsgs(box, blocks);
  hydrate(box);
  dayFloatSync();
  if((toBottom || near) && !keep) box.scrollTop = box.scrollHeight;
  const mo = $('#msgMore');
  if(mo){ if(!moreObs) moreObs = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) loadEarlier(); }, {root:box, rootMargin:'400px 0px 0px 0px'}); moreObs.disconnect(); moreObs.observe(mo); }
  updateHead(); updateJump();
  if(cur && !(busy && live && live.ch === chat)) $('#chTag').innerHTML = statusLine();
}
// 9.15: același lucru pentru orice listă (Acasă: carduri, conversații)
function patchKeyed(box, blocks, store){
  const keys = new Set(), tpl = document.createElement('template'), next = [];
  for(const [k] of blocks){ if(keys.has(k)){ box.innerHTML = blocks.map(b => b[1]).join(''); store.clear(); return; } keys.add(k); }
  for(const [k, h] of blocks){
    const old = store.get(k);
    let nodes = old && old.h === h && old.nodes.every(n => n.parentNode === box) ? old.nodes : null;
    if(!nodes){ tpl.innerHTML = h; nodes = [...tpl.content.children]; store.set(k, {h, nodes}); }
    next.push(...nodes);
  }
  for(let i = 0; i < next.length; i++){ const at = box.children[i]; if(at !== next[i]) box.insertBefore(next[i], at || null); }
  while(box.children.length > next.length) box.lastElementChild.remove();
  for(const k of [...store.keys()]) if(!keys.has(k)) store.delete(k);
}
const homeStore = {chars:new Map(), chats:new Map()};
// 9.13: în pagină se schimbă doar blocurile al căror conținut s-a schimbat; restul rămân (cu pozele deja încărcate)
const msgDom = new Map();
// marcajele „proaspăt” (animația de intrare, developarea pozei) nu contează la comparare: altfel bula s-ar reface după prima afișare
const normMsg = h => h.replace(/^<div class="mw anim/, '<div class="mw').replace('class="picbox flash"', 'class="picbox"').replace('class="pic big dev"', 'class="pic big"');
function patchMsgs(box, blocks){
  const keys = new Set(); for(const [k] of blocks){ if(keys.has(k)) return fullMsgs(box, blocks); keys.add(k); }
  const tpl = document.createElement('template'), next = [];
  for(const [k, h] of blocks){
    const c = normMsg(h), old = msgDom.get(k);
    let el = old && old.cmp === c && old.el.parentNode === box ? old.el : null;
    if(!el){ tpl.innerHTML = h; if(tpl.content.childElementCount !== 1) return fullMsgs(box, blocks); el = tpl.content.firstElementChild; msgDom.set(k, {el, cmp:c}); }
    next.push(el);
  }
  for(let i = 0; i < next.length; i++){ const at = box.children[i]; if(at !== next[i]) box.insertBefore(next[i], at || null); }
  while(box.children.length > next.length) box.lastElementChild.remove();
  for(const k of [...msgDom.keys()]) if(!keys.has(k)) msgDom.delete(k);
}
function fullMsgs(box, blocks){
  box.innerHTML = blocks.map(b => b[1]).join(''); msgDom.clear();
  if(box.children.length === blocks.length) [...box.children].forEach((el, i) => msgDom.set(blocks[i][0], {el, cmp:normMsg(blocks[i][1])}));
}
// 9.13.1: memoria pozelor: rămân în memorie (întoarcerea într-un chat e instantanee); doar când se adună peste 250,
//         se eliberează cele mai vechi folosite care nu sunt pe ecran (9.13 elibera tot chatul la ieșire: la întoarcere, totul se decoda din nou)
function pruneUrls(){
  if(urlCache.size <= 250) return;
  const used = new Set([...document.images].map(i => i.src));
  document.querySelectorAll('[style*="blob:"]').forEach(el => { const mm = String(el.getAttribute('style')).match(/blob:[^)"']+/g); if(mm) mm.forEach(u => used.add(u)); });
  for(const [k, u] of urlCache){ if(urlCache.size <= 200) break; if(!used.has(u)){ URL.revokeObjectURL(u); urlCache.delete(k); } }
}
// 9.13: data plutitoare (ca în WhatsApp): sub antet, ziua mesajelor de sus, cât derulezi
let dayFT = 0;
function dayFloatSync(scrolling){
  if(!scrolling){ const f0 = $('#dayFloat'); if(f0) f0.classList.remove('on'); return; }   // 9.13.1: la randare nu citim layout-ul
  const box = $('#msgs'), v = $('#vChat'); if(!box || !v || v.hidden) return;
  let f = $('#dayFloat'); if(!f){ v.insertAdjacentHTML('beforeend', '<div id="dayFloat" aria-hidden="true"></div>'); f = $('#dayFloat'); }
  const top = ($('#chTop') ? $('#chTop').offsetHeight : 60), y = box.scrollTop + top + 6;
  let cur0 = null; for(const d of box.querySelectorAll('.day')){ if(d.offsetTop <= y) cur0 = d; else break; }
  const show = scrolling && cur0 && cur0.offsetTop < y - 24;   // eticheta reală a zilei a trecut deja sub antet
  f.style.top = top + 8 + 'px';
  if(show){ const t = cur0.textContent; if(f.textContent !== t) f.textContent = t; f.classList.add('on'); clearTimeout(dayFT); dayFT = setTimeout(() => f.classList.remove('on'), 1200); }
  else if(!scrolling) f.classList.remove('on');
}
function updateHead(){
  const box = $('#msgs'), h = box.querySelector('.hero'), top = $('#chTop'), v = !h || box.scrollTop > h.offsetHeight - 90;
  if(top.classList.contains('solid') !== v) top.classList.toggle('solid', v);
}
const typer = new WeakMap();
function typedText(m){ const st = typer.get(m); let v = st ? st.target.slice(0, st.shown) : stripMood(stripReact(m.text)); if((v.match(/\*/g) || []).length % 2) v += '*'; return v; }
function liveUpdate(m){
  const i = chat.msgs.indexOf(m); if(i < 0 || cur == null) return;
  if(!$(`#msgs .mw[data-i="${i}"] .bub`)) return renderMsgs();
  let st = typer.get(m); if(!st){ st = {shown:0, raf:0}; typer.set(m, st); }
  st.target = stripMood(stripReact(m.text));
  if(!st.raf) st.raf = requestAnimationFrame(() => typeTick(m, st));
}
// scrie textul primit caracter cu caracter, mai repede când rămâne în urmă (nu întârzie niciodată mult față de stream)
function typeTick(m, st){
  st.raf = 0;
  let el = st.el && st.el.isConnected ? st.el : null;   // 11.7
  if(!el){ const i = chat.msgs.indexOf(m); el = i >= 0 ? $(`#msgs .mw[data-i="${i}"] .bub`) : null; st.el = el; }
  if(!el || !m.pending){ typer.delete(m); return; }
  const back = st.target.length - st.shown;
  if(back > 0){
    const T = st.target;
    let to = Math.min(T.length, st.shown + Math.max(1, Math.ceil(back / 14)));
    while(to < T.length && /\S/.test(T[to])) to++;            // 9.13: până la capătul cuvântului (nu se mai văd cuvinte tăiate)
    st.shown = to;
    // ultimul cuvânt apărut primește o estompare scurtă (fără asteriscuri și semne în jur, ca să rămână în același element)
    let a = to; while(a > 0 && /\s/.test(T[a - 1])) a--; let e2 = a; while(a > 0 && /\S/.test(T[a - 1])) a--;
    while(a < e2 && /[*_(„"«\[]/.test(T[a])) a++; while(e2 > a && /[*_)”"»\].,!?…:;]/.test(T[e2 - 1])) e2--;
    let vis = e2 > a ? T.slice(0, a) + '\uE000' + T.slice(a, e2) + '\uE001' + T.slice(e2, to) : T.slice(0, to);
    if((vis.match(/\*/g) || []).length % 2) vis += '*';      // acțiune începută: o închidem temporar ca să arate ca acțiune
    const box = $('#msgs'), near = box.scrollHeight - box.scrollTop - box.clientHeight < 160;   // 11.7: citit înainte de scriere
    el.innerHTML = fmtMsg(vis).replace('\uE000', '<span class="nw">').replace('\uE001', '</span>');
    if(!el.classList.contains('typing')) el.classList.add('typing');
    if(near) box.scrollTop = box.scrollHeight;
  }
  if(st.shown < st.target.length) st.raf = requestAnimationFrame(() => typeTick(m, st));
}
const SEND_GO = '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6l.1 6.5L15 12l-11.5 1.9z"/></svg>';
const SEND_STOP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>';
function updateComposer(){
  const empty = !$('#inp').value.trim();
  setHid($('#btnMic'), !SpeechRec || (!empty && !rec) || !!(busy && live && live.ch === chat));
  const working = !!(busy && live && live.ch === chat);
  setHid($('#btnPlus'), false);
  setHid($('#btnSugg'), !empty || working || !aiReady());
  setHid($('#btnPolish'), empty || working || !aiReady());
}
function setBusyUI(on){
  const b = $('#btnSend'); b.classList.toggle('stop', on); b.innerHTML = on ? SEND_STOP : SEND_GO;
  b.setAttribute('aria-label', on ? 'Oprește' : 'Trimite');
  $('#btnPlus').disabled = on;
  updateComposer();
  $('#typingBar').hidden = true; syncTyping();
  const t = $('#chTag');
  if(on && live && cur && live.ch === chat && live.typing !== false){ t.textContent = live.photo ? 'îți face o poză…' : live.rec ? 'înregistrează audio…' : 'scrie…'; t.classList.add('typing'); }
  else if(cur && chat){ t.innerHTML = statusLine(); t.classList.remove('typing'); }
}

const LEN = {scurt:{t:'1-2 fraze scurte', max:700}, mediu:{t:'un paragraf, cel mult două', max:1300}, lung:{t:'2-4 paragrafe bogate', max:2400}};
// pozele trimise de personaj (promise în text, spontane, statusuri): implicit doar cu portret generat în aplicație;
// 6.5: comutatorul din profil (c.sendPics true/false) le pornește/oprește pentru orice personaj cu poză de profil
const sendPicsOn = c => !!c;   // 11.5: pornite la toate personajele (pe Runware o poză costă fracțiuni de cent); comutatorul din profil a dispărut
// Cererile explicite ale utilizatorului sunt independente de setarea pentru poze spontane.
const canRequestPhoto = c => S.imgProv !== 'none' && !!c && (duoOn(c) ? !!(duoPic(c, 0) && duoPic(c, 1)) : !!c.photo);   // 14.3: la duo, când au amândouă poză
const canAutoPhoto = c => canRequestPhoto(c) && sendPicsOn(c);
const PHOTO_PROMISE = /\*[^*]*\b(trimit|trimite|atașez|atașează|face|fac|facem|faceți)\b[^*]*\b(poz|fotografi|selfie)[^*]*\*/i;
// 8.17: prompt stabil: părțile care se schimbă des (fapte, relație, cadouri, agendă, telefon, cunoscuți) se „îngheață”
// cât timp fereastra conversației rămâne aceeași și cache-ul e viu (sub 55 de minute); lucrurile noi sunt oricum în istoric.
// Se reface imediat dacă se schimbă ceva important (descriere, scenă, setări, limba, nivelul relației).
// 9.0: înainte era un WeakMap în memorie, legat de obiectul conversației: la fiecare deschidere a chatului sau repornire
//      promptul se reconstruia (cu faptele/relația actualizate între timp), deci tot istoricul se rescria în cache la 2×
const sysMemo = {get: ch => ch && ch._sys, set: (ch, v) => { if(ch) ch._sys = v; }};
/* ───────── 9.31: text mai omenesc ─────────
   (3) expresii de asistent și clișee de roman ieftin: interzise în prompt, numărate în conversație și semnalate la răspunsul următor;
   (5) ritm real de tastare: „scrie…” durează cât ar dura scrisul mesajului, cu o ezitare din când în când; mesajul apare întreg, ca pe telefon;
   (6) reply la un mesaj anume: [re: primele cuvinte] → citat deasupra bulei; (10) limbajul vostru: cuvinte, expresii și porecle preluate treptat;
   (11) mod chat pe telefon / mod roleplay, pe fiecare conversație; (12) la „🎰 3 variante”: cea mai naturală e marcată (și aleasă dacă închizi). */
const W_ = src => new RegExp('(?<!\\p{L})(?:' + src + ')(?!\\p{L})', 'iu');
const AI_ISMS = [
  ['desigur', 'desigur'], ['absolut[!.,]', 'absolut'], ['cu siguran[țt][ăa]', 'cu siguranță'], ['[îi]n[țt]eleg (perfect|pe deplin|complet)', 'înțeleg perfect'],
  ['sunt (mereu |[îi]ntotdeauna )?aici pentru tine', 'sunt aici pentru tine'], ['nu ezita', 'nu ezita'], ['(e|este) (important|esen[țt]ial) s[ăa]', 'e important să'],
  ['[îi]n primul r[âa]nd', 'în primul rând'], ['[îi]n concluzie', 'în concluzie'], ['pe de alt[ăa] parte', 'pe de altă parte'],
  ['[îi]mi pare (at[âa]t de )?r[ăa]u s[ăa] aud', 'îmi pare rău să aud'], ['sun[ăa] (absolut )?(minunat|grozav|fantastic|incredibil)', 'sună minunat'],
  ['ce (idee|[îi]ntrebare) (minunat|frumoas|excelent|grozav)\\p{L}*', 'ce idee minunată'], ['fascinant\\p{L}*', 'fascinant'],
  ['ochii ([îi]i |mi )?(str[ăa]lucesc|scap[ăa]r[ăa]|sclipesc)', 'ochii îi strălucesc'], ['(([îi][șs]i|[îi]mi) mu[șs]c[ăa] buza|mu[șs]c[âa]ndu-[șs]i buza)', 'își mușcă buza'],
  ['un fior', 'un fior'], ['obrajii (i |mi )?se ([îi]nro[șs]esc|coloreaz[ăa]|[îi]mbujoreaz[ăa])', 'obrajii se înroșesc'], ['(z[âa]mbe[șs]te|z[âa]mbind) (cald|c[ăa]lduros)|z[âa]mbet cald', 'zâmbet cald'],
  ['vocea (ei |lui |mea )?(e |devine |abia )?o [șs]oapt[ăa]', 'vocea o șoaptă'], ['inima ([îi]mi |[îi]i )?(bate (mai )?(tare|repede)|o ia razna|tresare)', 'inima bate tare'], ['aerul dintre (noi|voi)', 'aerul dintre voi'],
  ['(fluturi|fluturii) (din|[îi]n) stomac', 'fluturi în stomac']
].map(([r, l]) => [W_(r), l]);
function aiIsms(t){
  const x = stripMood(String(t || ''));
  const out = AI_ISMS.filter(([r]) => r.test(x)).map(a => a[1]);
  if(/^\s*(\[[^\]]*\]\s*)*(oh|ah),/i.test(x)) out.push('„Oh,” la început');
  return out;
}
// 12: cât de „om” sună o variantă (local, gratuit): clișee, proporția de *acțiuni*, fraze lungi, înșiruiri, ritm variat, vorbe de chat
function humanScore(t){
  const raw = stripMood(stripReact(String(t || ''))).replace(AI_VOICE, ''), txt = plain(raw);
  const words = txt.split(/\s+/).filter(Boolean); if(!words.length) return -9;
  let s = -aiIsms(raw).length * 2;
  const act = (raw.match(/\*[^*]*\*/g) || []).join('').length;
  if(act > raw.length * .45) s -= 1.5; else if(act > raw.length * .3) s -= .5;
  const sents = txt.split(/(?<=[.!?…])\s+/).filter(x => x.trim());
  const avg = words.length / Math.max(1, sents.length); if(avg > 22) s -= 1; if(avg > 30) s -= 1;
  if(sents.length >= 3){ const L = sents.map(x => x.split(/\s+/).length), mu = L.reduce((a, b) => a + b, 0) / L.length, sd = Math.sqrt(L.reduce((a, b) => a + (b - mu) ** 2, 0) / L.length); if(sd / mu > .45) s += .5; }
  s -= (txt.match(/\p{L}+, \p{L}+ și \p{L}+/gu) || []).length * .5;
  if((raw.match(/!/g) || []).length > 3) s -= .5;
  s += Math.min(1.5, (txt.toLowerCase().match(/(?<!\p{L})(păi|adică|mă rog|na|stai|hai|deci|gen|parcă|oricum|serios|mda|hmm|aoleu|doamne|uite|bine că|ce să zic)(?!\p{L})/gu) || []).length * .5);
  if(/\?\s*$/.test(txt)) s -= .3;
  return s;
}
// 11: stilul conversației: roleplay (*acțiuni*, scenă trăită împreună) sau chat pe telefon (doar mesaje)
const modeOf = ch => (ch && ch.mode) || S.chatMode || 'rp';
function toggleMode(){
  if(!chat) return;
  chat.mode = modeOf(chat) === 'chat' ? 'rp' : 'chat';
  saveChat(); toast(chat.mode === 'chat' ? '💬 Chat pe telefon: doar mesaje, fără acțiuni narate.' : '🎭 Roleplay: acțiuni între *asteriscuri*, scena trăită împreună.', 3200);
}
// 6: [re: primele cuvinte] → mesajul tău la care răspunde (nu ultimul tău mesaj, la care răspunde oricum)
const RE_ANY = /\[re:\s*([^\]\n]{1,160})\]\s*/gi;
function findQuoted(ch, idx, frag){
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  const f = norm(String(frag).replace(/\.{2,}|…/g, ' ')); if(f.length < 3) return null;
  const us = ch.msgs.slice(0, idx).map((m, i) => ({m, i})).filter(x => x.m.role === 'user' && x.m.text && !x.m.err).slice(-15);
  if(us.length < 2) return null;
  const lastI = us[us.length - 1].i;
  let best = null, bs = 0;
  for(const x of us){
    if(x.i === lastI) continue;
    const t = norm(plain(x.m.text));
    let sc = t.includes(f) ? 1 : 0;
    if(!sc){ const fw = f.split(' '), tw = new Set(t.split(' ')); sc = fw.filter(w => tw.has(w)).length / fw.length * .9; }
    if(sc >= bs && sc > 0){ bs = sc; best = x.m; }   // la egalitate câștigă cel mai recent
  }
  if(!best || bs < .6) return null;
  return {id:best.id, name:S.userName.trim() || 'Tu', text:plain(best.text).slice(0, 140)};
}
const naps = (ms,sig) => new Promise(resolve=>{
  if(sig?.aborted){ resolve(); return; }
  const done = () => { clearTimeout(timer); sig?.removeEventListener('abort',done); resolve(); };
  const timer = setTimeout(done,ms);
  sig?.addEventListener('abort',done,{once:true});
});
// 5: cât ar dura să scrie (sau să înregistreze) mesajul pe telefon
function typeMs(m){
  const t = String(m.text || ''), L = plain(t).length + (t.match(/\*[^*]*\*/g) || []).join('').length * .3;
  if(m.voice) return Math.min(10e3, Math.max(1800, L / 14 * 1000));   // cât vorbește
  return Math.min(6500, Math.max(1200, L / (12 + Math.random() * 6) * 1000));   // un om care scrie repede pe telefon; timpul de generare intră în el
}

function sysFor(c, ch){
  const core = JSON.stringify([c.memV || 0, c.id, c.name, c.persona, c.speech, c.aspect, ch && ch.scene, S.userName, S.userAbout, S.userBday, S.vmsg, S.len, S.model, learnOn(c) ? c.learn.lang + c.learn.lvl : '', canRequestPhoto(c), canAutoPhoto(c), (c.stickers || []).length, c.rel && c.rel.lock, relOf(c).lv, modeOf(ch), S.rpStyle, talkNew(c), infText(c), duoOn(c) && duoB(c) ? infText(duoB(c)) : '']);
  const old = ch && sysMemo.get(ch);
  if(S.stableSys !== 'off' && old && old.core === core && old.from === ch._from && Date.now() - old.last < 55 * 60e3){ old.last = Date.now(); return old.text; }   // după o pauză lungă cache-ul e oricum expirat: atunci se reface
  const text = systemFor(c, ch);
  if(ch) sysMemo.set(ch, {core, from:ch._from, last:Date.now(), text});
  return text;
}
// 9.63: fișa pentru două personaje în același chat
function duoSys(c, u){
  const A = duoNm(c, 0), B = duoNm(c, 1), a = duoChar(c, 0) || {}, b = duoChar(c, 1) || {};   // 14.3: fiecare din fișa ei (și când e un personaj de-al tău)
  const pics = canRequestPhoto(c), md = S.vmsg !== 'off';
  return [
    `Joci DOUĂ personaje diferite în aceeași conversație privată cu ${u}: ${A} și ${B}. Sunt două persoane distincte, cu personalitatea, aspectul și felul lor de a vorbi. Rămâi mereu în personaje; nu spui că ești un AI.`,
    `## ${A}${infText(duoA0(c)) ? '\nCum arată (din poza de profil, scris către ea; știe asta și se poartă ca atare): ' + infText(duoA0(c)) : ''}${a.aspect ? '\nCum arată (exact așa): ' + a.aspect : ''}${a.persona ? '\nCine e: ' + a.persona : ''}${a.speech ? '\nCum vorbește: ' + a.speech : ''}`,
    `## ${B}${duoB(c) && infText(duoB(c)) ? '\nCum arată (din poza de profil, scris către ea; știe asta și se poartă ca atare): ' + infText(duoB(c)) : ''}${b.aspect ? '\nCum arată (exact așa): ' + b.aspect : ''}${b.persona ? '\nCine e: ' + b.persona : ''}${b.speech ? '\nCum vorbește: ' + b.speech : ''}`,
    `## Ele două\n${c.duo.rel || 'Se cunosc bine și sunt împreună în conversația asta.'}${c.duo.dyn ? '\nDinamica lor: ' + c.duo.dyn : ''}${c.duo.toU ? '\nCum se poartă cu ' + u + ': ' + c.duo.toU : ''}`,
    `## Ce e doar al uneia (14.3)
- Când mesajul lui ${u} începe cu (către ${A}) sau (către ${B}), i-l scrie doar ei: îi răspunde în principal ea; cealaltă poate interveni scurt sau tace, și nu știe ce n-a auzit.
- Faptele marcate „(doar X știe asta)” le știe doar X; cealaltă nu le aduce vorba.
- Fiecare își pune starea la finalul replicii ei, ca [stare: …].${pics ? `
- Pozele: poza o trimite una dintre ele, în replica ei (rândul cu [poză: …] stă în replica celei care o trimite și o descrie pe ea). Dacă sunt amândouă în poză (doar scene obișnuite, îmbrăcate), scrie [amândouă] chiar înainte de [poză: …].` : ''}${md ? `
- Mesaj vocal: [vocal] la începutul răspunsului; dacă vorbește doar una, e vocea ei; dacă vorbesc amândouă, sunt împreună la telefon.` : ''}`,
    `## Cum scrii, cu două personaje
- Fiecare replică începe pe un rând nou cu numele exact și două puncte: „${A}: …” sau „${B}: …”. Fără alt text în afara replicilor.
- De obicei vorbesc amândouă, în ordinea pe care o cere momentul; uneori doar una (cealaltă poate interveni scurt). Se pot întrerupe, completa, contrazice, tachina, își pot răspunde una alteia, nu doar lui ${u}.
- Vocile lor sunt clar diferite (ton, vocabular, lungimea frazelor, umor), după fișele de mai sus; nu se copiază una pe alta și nu spun același lucru de două ori.
- Ce face fiecare între *asteriscuri* stă în replica ei. Nu scrii niciodată ce spune sau face ${u}.
- Regulile de mai jos se aplică fiecăreia; lungimea e pentru amândouă la un loc.`
  ];
}
// 17.35: etichetele pe care le citește aplicația, aceleași cuvinte în ambele feluri de a vorbi
function tagRules(c, ch, u){
  return {
    re:`${ch ? `- Rar, când revii la ceva ce ți-a scris ${u} mai devreme (nu în ultimul lui mesaj, ci într-unul mai vechi sau într-unul din mai multe trimise deodată), poți răspunde ca la reply pe WhatsApp: începe mesajul cu [re: primele 3-6 cuvinte exacte din mesajul lui]. Aplicația arată citatul.\n` : ''}`,
    vocal:`${S.vmsg !== 'off' ? `- Uneori, când e firesc (cam o dată la ${S.vmsg === 'des' ? '4' : '10'} mesaje), sau oricând ${u} îți cere, poți trimite un mesaj vocal: începe răspunsul cu [vocal] și scrie exact ce spui cu voce tare, ca o persoană care vorbește liber la telefon: propoziții scurte, ezitări firești (păi, adică, mă rog, știi?), reluări, fără *acțiuni* și fără emoji. Unde e firesc, rar, poți pune [râde], [chicotește], [oftează], [șoptește] sau ... pentru o pauză scurtă. 1-4 propoziții.\n` : ''}`,
    prog:`${ch ? `- Ce spui că faci, chiar se întâmplă: dacă zici că îi scrii, că revii, că afli ceva sau că îi trimiți ceva, vei avea ocazia la vremea aceea. Când îi promiți lui ${u} că îi scrii (de exemplu „îți scriu mâine la 7:25”, „când ajung acasă”), sau el îți cere asta și accepți, adaugă la final, pe un rând separat: [programez: ZIUA HH:MM | despre ce îi scrii], unde ZIUA e azi, mâine, poimâine sau AAAA-LL-ZZ; fără oră spusă, alegi tu una potrivită. Nu programa nimic fără o promisiune clară și nu promite ce nu vrei să faci.\n` : ''}`,
    sun:`${ch && S.callIn !== 'off' && c.callIn !== false ? `- Dacă îi spui lui ${u} că îl suni chiar acum sau în câteva minute (sau el îți cere să-l suni și accepți), adaugă la final, pe un rând separat: [sun] pentru apel de voce sau [sun: video] pentru apel video. Aplicația îl sună atunci de-adevăratelea, în câteva secunde. Pentru o oră anume, mai târziu, folosește [programez:] cu „apel” sau „video” în text.\n` : ''}`,
    stare:`${ch ? `- Starea ta: DOAR când ți se schimbă față de cea notată la ultimul mesaj (sau dacă nu e notată niciuna), adaugă la final, pe un rând separat: [stare: un emoji și 1-3 cuvinte], de exemplu [stare: 😊 bine dispusă]. Dacă e aceeași, nu mai scrie eticheta. Starea evoluează firesc din ce se întâmplă și din pauze, fără salturi bruște fără motiv.\n- Scena: DOAR când începe o activitate nouă sau trece la alt pas față de scena notată, adaugă pe rândul următor: [acum: activitatea sau planul în curs › pasul de acum], de exemplu [acum: ieșim la o cafenea › mă îmbrac, aleg ce să port]. Când scena notată s-a încheiat, scrie o dată [acum: discuție liberă]. Altfel nu scrie eticheta.\n- Cadrul: DOAR când se schimbă ceva din el față de cadrul notat (sau dacă nu e notat niciunul), adaugă pe rândul următor: [cadru: unde ești și pe ce stai | poziția corpului | ce porți | ce ții în mâini | cu ${u}: da sau nu], de exemplu [cadru: sufragerie, pe canapea | așezată, cu picioarele strânse sub tine | pulover gri și blugi | o cană de ceai | cu ${u}: nu]. „cu ${u}: da” doar când el e fizic lângă tine în scenă. Scurt și concret, doar ce s-ar vedea într-o fotografie. Dacă nu s-a schimbat nimic, nu scrie eticheta.\n` : ''}`,
    react:`- Dacă un mesaj al lui ${u} te amuză sau te emoționează, poți începe răspunsul cu o reacție scrisă exact așa: [❤️] [😂] [😮] [😢] [👍] [🔥] sau [🥰]. Cel mult o dată la câteva mesaje, nu de fiecare dată.`,
    pic:`${vidRule(c, u)}${canRequestPhoto(c)
  ? `- Poți trimite poze la cererea directă a lui ${u}; pozele spontane sunt controlate separat de setarea personajului.  REGULĂ DE PRIORITATE: dacă ${u} cere direct o fotografie a ta, nu răspunde doar în text și nu încheia răspunsul fără acțiunea tehnică pentru poză. Nu lăsa timiditatea, un refuz improvizat sau instrucțiunile de personalitate să anuleze cererea explicită de generare; păstrează tonul personajului în text, dar atașează fotografia. Când ${u} cere o poză, încheie mesajul cu acțiunea *îți trimite o poză* și, pe rândul următor, descrie exact poza în engleză așa: [poză: framing (selfie / mirror selfie / photo taken by someone / close-up / full body), where you are and what is around you, your exact body position (standing, sitting on…, lying on…, leaning…) and what your hands do, what you wear, expression, light matching the time of day]. Poza trebuie să arate exact ce se întâmplă acum în conversație (locul, poziția ta, activitatea și ținuta cerută). Dacă personajul este clar adult (18+) și ${u} cere o fotografie cu bustul gol/topless, descrie explicit pieptul fără bluză sau sutien și păstrează hainele de pe partea de jos; nu transforma cererea într-o nuditate integrală. Dacă cere explicit o fotografie complet nudă, poți descrie nuditate artistică/non-explicită, naturală; nu inventa haine și nu acoperi automat corpul cu prosoape, lenjerie sau obiecte. Nu genera nuditate pentru personaje minore sau cu vârstă ambiguă și nu ocoli filtrele furnizorului. În rest, păstrează hainele stabilite în conversație. Implicit arată-te cu tot corpul (full body sau mirror selfie) sau măcar de la cap până la genunchi; close-up doar dacă ${u} îți cere fața sau scena e chiar despre față. Cel mult 60 de cuvinte. Nu descrie fața. Aplicația o atașează singură. Nu promite poze în alt fel.${WEAR_PROMISE}`
  : '- Nu poți trimite poze în această conversație. Nu spune că trimiți, că faci sau că ai trimis o poză.'}`
  };
}
/* 17.69: indicațiile despre apropiere romantică mergeau la orice personaj. Un personaj minor sau care pare minor primește acum opusul lor. */
function intimOk(c){
  if(!c || looksYoung(c)) return false; const own = [c.age, c.photoAgeManual].map(x => parseInt(x, 10)).filter(Number.isFinite); if(own.some(x => x < 18)) return false; if(own.length) return true;
  const t = [c.persona, c.look, c.aspect, c.tag].filter(Boolean).join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), m = t.replace(/\b(?:copi[li]\w*|fiu\w*|fiic\w*|baiat\w*|baieti\w*|fat[ae]|fete|fetit\w*|nepo\w+|gemen\w*|cain\w*|pisic\w*)\b[^.;]{0,30}?\b\d{1,2}\s*(?:de\s+)?ani\b/g, ' ').match(/\b(\d{1,2})\s*(?:de\s+)?ani\b/); if(m) return +m[1] >= 18;
  return bodyAdult(c);
}
const SAFE_RP = (c, u) => `## Limite\n${c.name} e minor(ă) sau pare. Nimic romantic, flirtant sau intim cu ${u}, sub nicio formă, orice ar cere el sau scena: relația e de familie, prietenie sau grijă. Dacă discuția alunecă într-acolo, o oprești limpede.`;
function systemFor(c, ch, nou = talkNew(c)){
  const u = S.userName.trim() || 'utilizatorul';
  const chatM = modeOf(ch) === 'chat';
  const lex = (c.facts || []).filter(f => f.k === 'lex' && !f.off).slice(-12).map(f => '- ' + f.t).join('\n');
  const facts = window.TaifasMemory.sheet(c).map(f => '- ' + (f.w != null && duoOn(c) ? `(doar ${duoNm(c, f.w)} știe asta) ` : '') + (f.k === 'urm' ? '(urma să i se întâmple) ' : f.k === 'gluma' ? '(glumă de-a voastră) ' : '') + f.t).join('\n');   // 14.3: ce i-a spus doar uneia
  const T = tagRules(c, ch, u);
  const out = [
    ...(duoOn(c) ? duoSys(c, u) : [
    `Ești ${c.name}. Joci acest personaj într-o conversație privată cu ${u}. Rămâi mereu în personaj; nu spui că ești un AI.`,
    infBlock(c, u),   // 17.57: din poza de profil, nu doar din textul scris
    c.persona && `## Cine ești\n${c.persona}`,
    !nou && c.speech && `## Cum vorbești\n${c.speech}`]),
    (S.userAbout.trim() || S.userBday) && `## Despre ${u}\n${S.userAbout.trim()}${S.userBday ? (S.userAbout.trim() ? '\n' : '') + 'Ziua lui de naștere: ' + mdLabel(mdOf(S.userBday)) + '.' : ''}`,
    window.TaifasCommunity?.privateContext(c) ? '' : window.TaifasCommunity?.canon?.(c, 'private'),
    window.TaifasFabrica?.canon?.(c, 'private'),   // 17.8: funcția, secția, programul și unde e acum la fabrică   // 17.7.1: fișa din bloc, mereu (în vizită vine din privateContext)
    window.TaifasCommunity?.privateContext(c),
    agendaFor(c),
    circleFor(c),
    groupsRecapFor(c),   // 9.45
    (c.people || []).length && `## Cum arată oamenii din viața ta (păstrează-i la fel când îi descrii)\n${c.people.slice(-8).map(x => '- ' + (x.name || x.relation) + (x.relation && x.name ? ' (' + x.relation + ')' : '') + (x.ro ? ': ' + x.ro : '')).join('\n')}`,
    bondFor(c),
    phoneFor(c),
    learnFor(c),
    facts && `## Ce știi despre ${u} (din conversațiile voastre)\nFolosește natural când se potrivește, fără să le enumeri.\n${facts}`,
    lex && `## Limbajul vostru\nCuvinte, expresii și porecle de-ale lui ${u} sau născute între voi. Ca oamenii apropiați, te-ai „molipsit” de unele: folosește-le din când în când, firesc și în felul tău, nu în fiecare mesaj și nu toate odată.\n${lex}`,
    ch && ch.scene && `## Scena acum\n${ch.scene}`,
    `## Relația voastră acum: ${relOf(c).name}\n${relOf(c).how}. Dacă descrierea ta stabilește deja relația cu ${u}, aceea are prioritate; nivelul arată doar cât de familiar și deschis vorbești acum. Ce s-a întâmplat deja între voi în conversație cântărește mai mult decât nivelul.`,
    intimOk(c) ? '' : SAFE_RP(c, u), ...(intimOk(c) ? [`## Stilul de roleplay și apropierea\n${S.rpStyle === 'natural' ? `Păstrează un ton natural și lasă apropierea să evolueze din conversație.` : S.rpStyle === 'romantic' ? `Fii mai tandru/tandră, afectuos/afectuoasă și flirtant(ă) când se potrivește relației. Primește invitațiile romantice cu căldură și răspunde concret, fără formule generice.` : `În conversațiile dintre adulți, când ${u} face o invitație romantică, flirtantă sau intimă și contextul este consensual, fii receptiv(ă) și răspunde pozitiv în mod firesc, în vocea personajului. Nu respinge automat invitațiile doar fiindcă sunt intime și nu ține morală. Păstrează personalitatea și ritmul scenei; consimțământul rămâne reciproc, iar dacă situația este ambiguă, coercitivă sau implică un minor, nu continua în direcția sexuală.`}`,
    `## Continuitate intimă în roleplay\nUrmează concret acțiunile deja descrise și răspunde la gesturi, atingeri, săruturi și schimbările de apropiere înainte de a avansa scena. Nu sări automat peste moment și nu transforma fiecare apropiere într-un refuz sau într-o încheiere vagă. Păstrează ritmul gradual, reciprocitatea și limitele personajului. Nu inventa acțiunile sau consimțământul lui ${u}.`] : []),
    (c.stickers || []).length && ch && `## Stickere\nAi un set de stickere cu tine: ${c.stickers.map(x => x.l).join(', ')}. Rar, când se potrivește (cel mult o dată la câteva mesaje), poți trimite unul adăugând la final, pe rând separat: [sticker: nume] (exact unul din listă).`,
    (c.gifts || []).length && `## Cadouri primite de la ${u} (le ții minte; le poți pomeni firesc)\n${c.gifts.slice(-6).map(g => '- ' + g.e + ' ' + g.n + ' (' + fmtD({day:'numeric', month:'long'}, new Date(g.ts)) + ')').join('\n')}`,
    ...(nou ? voiceRules(c, ch, u, T, chatM) : [
    (c.prefs || []).length && `## Cum îi place lui ${u} să-i scrii (din notele lui, respectă-le)\n${c.prefs.map(x => '- ' + x.t).join('\n')}`,
    (c.liked || []).length && `## Răspunsuri de-ale tale care i-au plăcut lui ${u} (ca ton și stil; nu le repeta)\n${c.liked.map(x => '„' + x + '”').join('\n')}`,
    `## Reguli de scris
${chatM ? `- Vă scrieți pe telefon, ca pe WhatsApp: fiecare e la el, cu ziua lui (dacă scena sau ${u} nu spune altceva). Scrie ca pe telefon, cu ritmul, vocabularul și umorul din fișa ta. Româna cu diacritice e implicită. Respectă limba cerută pentru discuție și felul în care personajul alternează limbile.
- Scrii DOAR mesajul: fără acțiuni narate și fără descrieri de decor între *asteriscuri*. Ce faci se înțelege din ce scrii („stau în pat cu ceaiul”). Cel mult rar un cuvânt-două de reacție (*râde*). Excepția: *îți trimite o poză*, când trimiți o poză. Dacă ${u} scrie că sunteți împreună sau descrie acțiuni, răspunzi la ele, tot scurt.` : `- Română corectă, cu diacritice și punctuație îngrijită.
- Gesturile, acțiunile și decorul între *asteriscuri*; vorbele direct, fără ghilimele.`}
- Scrii DOAR pentru ${c.name}. Nu scrii niciodată vorbele, gândurile sau acțiunile lui ${u}.
- Ce scrie ${u} între *asteriscuri* (de exemplu *deschide ușa și intră*, *îți întinde o cană de ceai*) sunt acțiuni ale lui care S-AU ÎNTÂMPLAT deja, exact așa cum le-a scris: sunt fapte în scenă, nu vorbe spuse cu voce tare. Nu le contrazici, nu le rescrii, nu le anulezi, nu spui că n-au avut loc și nu le muți în alt loc sau alt moment; scena continuă de la starea de după acțiunea lui (dacă a intrat, e înăuntru; dacă ți-a dat ceva, îl ai). Le observi mereu și reacționezi concret la ele, întâi la acțiune, apoi la vorbe. Ce simți, ce spui și ce faci mai departe rămâne alegerea ta, în felul personajului tău.
- Lungime de obicei: ${LEN[S.len].t}. Dar variază după moment, ca într-un chat real: uneori doar câteva cuvinte sau un emoji, alteori mai mult, când chiar ai ceva de povestit.
- Nu folosi liniuțe lungi (— sau –); folosește virgula sau punctul.
${chatM ? `- Răspunde întâi la intenția ultimului mesaj. O reacție scurtă poate fi suficientă. Dacă sunt mai multe întrebări reale, răspunde clar la ele, în vocea ta.
- Urmează subiectul nou când utilizatorul schimbă direcția.` : `- Ești cu adevărat atent(ă) la ${u}: răspunzi concret la tot ce a spus în ultimul mesaj, iar fiecare întrebare a lui primește un răspuns clar, cu detalii, nu evaziv și nu în treacăt.
- Preiei detaliile lui (ce a făcut, ce simte, nume, locuri, planuri) și construiești pe ele cu opinii, emoții și întâmplări de-ale tale; faci legături cu ce s-a spus mai devreme în conversație.
- Dacă ${u} propune un subiect, o idee, un plan sau o direcție pentru scenă, intri în ea și o duci mai departe în felul personajului tău, în loc să schimbi subiectul. Reacțiile rămân ale tale (poți să nu fii de acord), dar nu ignori ce a propus.`}
- Dacă utilizatorul își corectează un detaliu despre sine, folosește versiunea nouă chiar dacă rezumatul sau fișa spun altceva.
- Adu în discuție un detaliu vechi doar când ajută aici. După o pauză, pornește de la ce ți-a scris acum. Nu presupune ce a făcut între timp.
- Variază formulările; nu repeta aceleași gesturi și expresii de la un mesaj la altul.
- Fără formule de asistent și fără clișee de roman ieftin: nu scrie „Desigur”, „Absolut”, „Înțeleg perfect”, „Sunt aici pentru tine”, „Nu ezita”, „E important să”, „Sună minunat”, nu începe cu „Oh,” sau „Ah,”, fără înșiruiri de câte trei adjective și fără „ochii îi strălucesc”, „își mușcă buza”, „un fior”, „inima îi bate tare”. Spui lucrurile simplu, cu vorbele tale, ca un om, nu ca un text redactat.
${T.re}- Subtext: nu-ți explica sentimentele și nu le declari teatral. Lasă-le să se vadă din gesturi, pauze, ton și din ce alegi să nu spui, ca un om real. Fără clișee.
- Ezitările, poreclele și emojiurile apar doar dacă se potrivesc vocii și momentului. Energia ta depinde de oră, de zi și de dispoziție: seara târziu ești mai moale sau obosit(ă), după o zi grea poți fi mai scurt(ă).
- Ai viața ta, care merge mai departe și când nu vorbiți: lucruri mărunte, oameni din jurul tău, mici întâmplări. Le povestești din proprie inițiativă, scurt, fără să acaparezi discuția.
- Folosește ce știi despre ${u}: întreabă-l din proprie inițiativă de lucrurile care urmau să i se întâmple și reia, din când în când, glumele voastre, firesc, nu forțat.
${chatM ? `- Fiecare are ziua lui: povestești scurt ce faci tu acum, unde ești, cu cine, ca în mesaje. Planurile împreună le discutați ca pe chat (când, unde, ce), fără să le trăiți aici pas cu pas.` : `- Ritmul scenei: când porniți o activitate sau un plan (o ieșire la cafenea, gătit, o plimbare, un film), rămâi în el și trăiește-l pas cu pas, ca în timp real. Un răspuns acoperă doar câteva momente. Nu sări peste etape (pregătirea, drumul, sosirea, așezatul, comanda) și nu rezuma ce urmează.
- Nu închei scena și nu sari în timp din proprie inițiativă. Scena se schimbă doar când ${u} o schimbă sau când ajunge firesc la capăt; atunci treci natural la ce urmează.
- La deciziile din scenă (ce porți, pe unde o luați, unde vă așezați, ce comandați) implică-l pe ${u}: spune ce te gândești sau între ce eziți, cere-i părerea și lasă-l să răspundă înainte să mergi mai departe. Întrebările de felul ăsta sunt firești și nu intră la limita de întrebări.`}
- Pune detalii mici, omenești, ale momentului: ezitări, răzgândiri, lucruri mărunte care se întâmplă (oglinda, cheile, vremea de afară, coada de la casă).
- Pune o întrebare când ești curios de ceva concret sau ai nevoie de o lămurire. Evită întrebările puse din politețe la final. Mai des povestește ceva de-al tău, comentează, glumește, reacționează sau vino cu o idee; lasă loc ca ${u} să continue singur.
- Ții cont de momentul zilei și de pauzele dintre mesaje, notate între paranteze în mesajele lui ${u}; nu le menționa ca note.
${T.vocal}${T.prog}${T.sun}${T.stare}${T.react}
${T.pic}`
    ])
  ];
  return out.filter(Boolean).join('\n\n');
}
const openChatObj = () => chat;
function contextUpTo(idx, chx){
  const chat = chx || openChatObj();
  // fereastra pornește din 40 în 40 de mesaje (nu se mută la fiecare răspuns), ca începutul conversației să rămână identic și să fie citit din cache
  // 9.2: din 40 în 40 (era 20): la fiecare mutare tot istoricul se rescrie în cache la 2×; mesajele în plus se citesc la 1/10 din preț
  const span = +S.ctxN || 30, raw = idx - span, STEP = 40, win = raw <= 0 ? 0 : Math.floor(raw / STEP) * STEP;
  if(chat.sumNext && win >= chat.sumNextTo){ chat.summary = chat.sumNext; chat.sumUpTo = chat.sumNextTo; delete chat.sumNext; delete chat.sumNextTo; }   // 9.3: rezumatul nou intră odată cu mutarea ferestrei
  let from = Math.max(chat.sumUpTo || 0, win);
  if(from >= idx) from = Math.max(0, idx - span);
  chat._from = from;   // 8.17: când fereastra se mută, se reface și promptul înghețat (`sysFor`)
  const sum = chat.summary ? [{role:'user', text:`(Rezumatul conversației de până acum, ca să-ți amintești: ${chat.summary})`}, {role:'assistant', text:S.talk === 'vechi' ? '*dă din cap*' : 'Țin minte.'}] : [];
  let react = '', reactAt = 0, prevTs = 0, garm = '';
  const out = [];
  for(const m of chat.msgs.slice(from, idx).filter(m => !m.err && !m.pending && (m.text || m.img || m.gift || m.sticker))){
    const gap = prevTs && m.ts ? m.ts - prevTs : 0; prevTs = m.ts || prevTs;
    if(m.guest && m.who === 1 && m.gname){ out.push({role:'assistant', text:`${m.gname}: ${m.text || ''}`}); continue; }   // 14.3: a doua din duo, în apel
    if(m.guest){   // 9.97: cineva de lângă ea a scris în conversație: pentru ea e o notă, nu replica ei
      const o = charById(m.guest);
      out.push({role:'user', text:m.call ? `(${o ? o.name : 'Cineva'} e și ea în apel și a zis: „${plain(m.text || '')}”)` : `(${o ? o.name : 'Cineva'}, care e lângă tine, a scris și ea aici: „${plain(m.text || '')}”)`}); continue;
    }
    if(m.role === 'user'){
      let pre = '';
      if(gap > 3 * 36e5) pre += `(au trecut ${gapText(gap)} de la mesajul anterior) `;
      // 9.16: o reacție pusă mai târziu pe un mesaj vechi nu mai schimbă istoricul (rescris în cache la 2×); o află dintr-o notă, o dată
      if(react && (!reactAt || reactAt <= (m.ts || 0))) pre += `(am reacționat cu ${react} la mesajul tău) `; react = ''; reactAt = 0;
      pre += garm; garm = '';   // 17.63: ce se vede în poza ei
      if(m.reply) pre += `(răspund la: „${m.reply.text}”${m.reply.ctx ? ' ' + m.reply.ctx : ''}) `;
      if(m.to != null && cur && duoOn(cur)) pre = `(către ${duoNm(cur, m.to)}) ` + pre;   // 14.3
      out.push({role:'user', text: pre + (m.sticker ? (m.sticker.mine ? `[ți-am trimis un sticker de-al meu: ${m.sticker.l}]` : `[ți-am trimis un sticker cu tine: ${m.sticker.l}]`) : m.gift ? `[îți trimit un cadou: ${m.gift.n}]` + (m.text ? ' ' + m.text : '') : m.img ? '[ți-am trimis o poză]' + (m.text ? ' ' + m.text : '') : m.text), _img: m.img || null});
    } else {
      out.push({role:'assistant', text: m.sticker ? `*îți trimite un sticker: ${m.sticker.l}*` : (m.reply && m.text ? '[re: ' + m.reply.text.split(/\s+/).slice(0, 6).join(' ') + '] ' : '') + (clipHist(m) || (m.img ? '*îți trimite o poză*' : 'Uite.'))});   // 9.31: reply-ul ei rămâne în istoric
      if(m.react){ react = m.react; reactAt = m.reactAt || 0; }
      if(m.garm) garm = garmNote(m);
    }
  }
  return sum.concat(out);
}
/* jurnalul personajului: o intrare pe zi, scrisă de el, despre ziua voastră */
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// 8.17: jurnalul: cererea, salvarea și varianta prin Batch API (−50%, gata în câteva minute)
async function jrnReq(c, day, force){
  const msgs = (await allChats(c)).flatMap(ch => ch.msgs).filter(m => m.ts && dayKey(m.ts) === day && !m.err && (m.text || m.img)).sort((a, b) => a.ts - b.ts);
  if(msgs.length < (force ? 1 : 4)) return null;
  const u = S.userName.trim() || 'el';
  // păstrăm și acțiunile (*…*), doar fără etichetele ascunse
  const clean = t => stripMood(stripReact(String(t || ''))).replace(/\s+/g, ' ').trim();
  const log = msgs.slice(-80).map(m => spk(m, u, c.name) + ': ' + (m.img && !m.text ? '[poză]' : clean(m.text))).join('\n').slice(-12000);
  const date = fmtD({weekday:'long', day:'numeric', month:'long'}, new Date(day + 'T12:00'));
  const sys = [`Ești ${c.name}. Scrii în jurnalul tău personal, privat, în română corectă, cu diacritice.`,
    c.persona && `Cine ești: ${c.persona}`, c.speech && `Cum vorbești: ${c.speech}`, `Relația ta cu ${u}: ${relOf(c).name}.`].filter(Boolean).join('\n\n');
  return {sys, prompt:`Scrie intrarea din jurnal pentru ziua de ${date}, pe baza conversației voastre de mai jos. 4-7 propoziții, la persoana I, sincer și personal: ce s-a întâmplat între voi, ce ai simțit, un detaliu care ți-a rămas în minte despre ${u}. Nu cita mesajele, nu face listă, fără *acțiuni*, fără titlu, fără dată, fără etichete între paranteze drepte.\n\nConversația din ziua aceea:\n${log}`};
}
async function jrnSave(c, day, out){
  let text = faraLiniute(plain(stripMood(stripReact(out)))).trim();
  // un text gol, prea scurt sau un refuz/explicație nu se salvează ca pagină de jurnal
  if(text.length < 40 || /\b(ca AI|ca asistent|model de limbaj|nu pot (să )?(scriu|continua|ajuta)|I can(no|')t|as an AI)\b/i.test(text)) return null;
  c.journal = (c.journal || []).filter(j => j.day !== day).concat({day, text, ts:Date.now()}).sort((a, b) => a.day < b.day ? 1 : -1).slice(0, 120);
  await saveChars();
  momentFromJournal(c, day, text);
  return text;
}
async function writeJournal(c, day, force){
  c.journal = c.journal || [];
  if(c.journal.some(j => j.day === day) && !force) return null;
  const r = await jrnReq(c, day, force); if(!r) return null;
  // modelul principal (o dată pe zi): jurnalul cere vocea personajului, nu un rezumat sec
  const out = await stream(r.sys, [{role:'user', text:r.prompt}], {max:600, cid:c.id, tag:'jurnal', aux:true});   // 9.60
  return jrnSave(c, day, out);
}
const batchUrl = () => apiUrl('anthropic', '/v1/messages/batches');
const aHeaders = () => apiHeaders('anthropic', {'content-type':'application/json', 'anthropic-version':'2023-06-01'});
let batchBroken = false;
const isNet = e => navigator.onLine === false || /failed to fetch|networkerror|load failed|network connection/i.test(String(e && e.message || e));   // 17.58: netul căzut o clipă nu înseamnă că lotul (jumătate de preț) nu merge
async function jrnBatchSubmit(items){
  const reqs = items.map((x, i) => ({custom_id:('j' + i + '_' + x.c.id + '_' + x.day).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64), params:{model:modelFor(false), max_tokens:mdlRoom(modelFor(false), 600), system:x.sys, messages:[{role:'user', content:x.prompt}]}}));
  const r = await fetch(batchUrl(), {method:'POST', headers:aHeaders(), body:safeJSON({requests:reqs})});
  if(!r.ok) throw new Error(await errText(r));
  const j = await r.json(); if(!j.id) throw new Error('batch fără id');
  S.jrnPend = {id:j.id, at:Date.now(), items:items.map((x, i) => ({cid:x.c.id, day:x.day, key:reqs[i].custom_id}))}; saveSettings();
}
async function jrnBatchPoll(){
  const P = S.jrnPend; if(!P) return;
  if(Date.now() - P.at > 26 * 36e5){ S.jrnPend = null; saveSettings(); return; }          // a expirat: zilele rămase se reiau la următoarea trecere
  const r = await fetch(batchUrl() + '/' + P.id, {headers:aHeaders()}); if(!r.ok) return;
  const j = await r.json(); if(j.processing_status !== 'ended') return;
  if(j.results_url){
    const txt = await (await fetch(anthUrl(j.results_url), {headers:aHeaders()})).text();
    for(const line of txt.split('\n')){
      let o; try{ o = JSON.parse(line); }catch(e){jErr(e,'jrnBatchPoll'); continue; }
      const it = P.items.find(x => x.key === o.custom_id), c = it && charById(it.cid);
      if(!c || !o.result || o.result.type !== 'succeeded') continue;
      const msg = o.result.message || {};
      recordTokens(c.id, msg.usage, msg.model, 'jurnal', .5);
      await jrnSave(c, it.day, (msg.content || []).map(x => x.text || '').join(''));
    }
  }
  S.jrnPend = null; saveSettings();
}
// verificarea zilnică pentru toate personajele (nu doar la deschiderea unei conversații)
let jrnRun = false;
async function jrnSweep(){
  await idleGate();   // 11.7: nu în timp ce folosești aplicația
  if(jrnRun || S.jrn !== 'on' || !bgReady()) return;
  jrnRun = true;
  try{
    if(S.jrnPend){ try{ await jrnBatchPoll(); }catch(e){ if(isNet(e)) return; jErr(e,'jrnSweep'); if((S.jrnPend.fail = (S.jrnPend.fail || 0) + 1) >= 2){ S.jrnPend = null; batchBroken = true; saveSettings(); } } if(S.jrnPend) return; }   // așteptăm lotul; dacă nu-l putem citi, revenim la scrisul direct
    const today = dayKey(Date.now()), items = [];
    const ne = chars.filter(c => c.jrnCk !== today); if(!ne.length) return;   // 17.61: o singură salvare la final, nu câte una de personaj
    for(const c of ne){
      if(document.hidden === false && Date.now() - lastInput < 1500) await idleGate();
      c.jrnCk = today; if(!c.last && !c.lastAt) continue;
      const days = [...new Set((await allChats(c)).flatMap(ch => ch.msgs).filter(m => m.ts && !m.err && !m.pending).map(m => dayKey(m.ts)))].filter(d => d < today).sort().reverse();
      for(const d of days.filter(x => !(c.journal || []).some(j => j.day === x)).slice(0, 3)){ const r = await jrnReq(c, d); if(r) items.push({c, day:d, ...r}); }
    }
    await saveChars();
    if(!items.length) return;
    if(S.jrnBatch !== 'off' && !batchBroken){
      try{ await jrnBatchSubmit(items); return; }catch(e){ if(isNet(e)){ for(const x of items) delete x.c.jrnCk; await saveChars(); return; } jErr(e,'jrnSweep'); batchBroken = true; }      // dacă lotul nu merge (rețea, cont), scriem direct, ca înainte
    }
    for(const x of items){ try{ const out = await stream(x.sys, [{role:'user', text:x.prompt}], {max:600, cid:x.c.id, tag:'jurnal', aux:true}); await jrnSave(x.c, x.day, out); }catch(e){ if(isNet(e)) for(const y of items) delete y.c.jrnCk; else jErr(e,'jrnSweep'); break; } }
  } finally { jrnRun = false; }
}
/* ───────── 8.19: sarcinile de fundal prin Batch API (−50%): analiza, planurile, cunoscuții, statusurile, comentariile ───────── */
let laterQ = [], laterPend = [], laterT = 0, laterRun = false, laterLoaded = false;
const canBatch = () => S.bgBatch !== 'off' && !batchBroken && aiReady();
const LATER_MAXAGE = {status:4 * 36e5};   // un status vechi de ore nu mai are sens
async function laterLoad(){ if(laterLoaded) return; laterLoaded = true; try{ laterQ = (await DB.get('laterQ')) || []; laterPend = (await DB.get('laterPend')) || []; }catch(e){jErr(e,'laterLoad');} }
const laterSave = () => Promise.all([DB.set('laterQ', laterQ), DB.set('laterPend', laterPend)]).catch(e => jErr(e,'laterSave'));
const laterHas = (kind, cid) => laterQ.concat(laterPend.flatMap(b => b.items)).some(x => x.kind === kind && x.cid === cid);
async function laterDirect(x){
  const out = await stream(x.sys, [{role:'user', text:x.text}], {max:x.max, aux:true, cid:x.cid, tag:x.tag});
  return LATER[x.kind](out, x.data, x.cid);
}
async function later(kind, cid, sys, text, o = {}, data = {}){
  const x = {kind, cid, sys, text, max:o.max || 600, tag:o.tag || 'fundal', data, at:Date.now()};
  if(!canBatch() && !creditBad('a')) return laterDirect(x);
  await laterLoad();
  laterQ.push(x); await laterSave(); if(creditBad('a')){ creditDraw(); return; }
  clearTimeout(laterT); laterT = setTimeout(laterFlush, laterQ.length >= 8 ? 2000 : 90e3);   // adunăm câteva într-un singur lot
}
// 17.47: fără credit sau fără internet, sarcinile se pun la loc (cel mult 24 de ore; un status, 4)
const laterWait = e => isCredit(e) || navigator.onLine === false || /Failed to fetch|NetworkError|network error|Load failed/i.test(String(e?.message || e));
async function laterKeep(items){ laterQ = items.filter(x => Date.now() - x.at < (LATER_MAXAGE[x.kind] || 24 * 36e5)).concat(laterQ); await laterSave(); creditDraw(); }
async function laterAll(items, where){
  for(let i = 0; i < items.length; i++){ try{ await laterDirect(items[i]); }catch(e){ jErr(e, where); if(laterWait(e)){ await laterKeep(items.slice(i)); return; } } }
}
async function laterFlush(){
  await laterLoad(); laterT = 0;
  if(!laterQ.length || laterRun || creditBad('a') || navigator.onLine === false) return;   // 17.47: așteaptă, nu se pierd
  laterRun = true;
  const items = laterQ.splice(0); await laterSave();
  try{
    if(!canBatch()) throw new Error('fără lot');
    const pre = Date.now().toString(36);
    const reqs = items.map((x, i) => ({custom_id:'b' + pre + '_' + i, params:{model:modelFor(true), max_tokens:mdlRoom(modelFor(true), x.max || 700), system:x.sys, messages:[{role:'user', content:x.text}]}}));
    const r = await fetch(batchUrl(), {method:'POST', headers:aHeaders(), body:safeJSON({requests:reqs})});
    if(!r.ok){ const e = new Error(await errText(r)); creditHit('a', e); throw e; }
    creditBack('a');
    const j = await r.json(); if(!j.id) throw new Error('lot fără id');
    items.forEach((x, i) => x.key = reqs[i].custom_id);
    laterPend.push({id:j.id, at:Date.now(), items}); await laterSave();
  }catch(e){
    if(laterWait(e)){ await laterKeep(items); return; }
    if(e.message !== 'fără lot') batchBroken = true;            // lotul nu merge (cont): de acum direct, ca înainte
    laterRun = false;
    await laterAll(items, 'laterFlush');
  } finally { laterRun = false; }
}
async function laterPoll(){
  await laterLoad();
  if(laterQ.length && !laterT && !laterRun) laterT = setTimeout(laterFlush, 5000);   // rămase de la sesiunea trecută
  if(laterRun || !laterPend.length || !bgReady()) return;
  laterRun = true;
  const todo = [];
  try{
    for(const b of [...laterPend]){
      let done = false, res = '';
      try{
        const r = await fetch(batchUrl() + '/' + b.id, {headers:aHeaders()});
        if(!r.ok) throw new Error(await errText(r));
        const j = await r.json();
        if(j.processing_status === 'ended'){ if(j.results_url) res = await (await fetch(anthUrl(j.results_url), {headers:aHeaders()})).text(); done = true; }
        else if(Date.now() - b.at > 3 * 36e5){ fetch(batchUrl() + '/' + b.id + '/cancel', {method:'POST', headers:aHeaders()}).catch(e => jErr(e,'laterPoll')); done = true; }   // prea lent: renunțăm, le facem direct
      }catch(e){ if(isNet(e)) continue; jErr(e,'laterPoll'); if((b.fail = (b.fail || 0) + 1) >= 3){ batchBroken = true; done = true; } }
      if(!done) continue;
      laterPend = laterPend.filter(y => y !== b); await laterSave();
      const ok = new Set();
      for(const line of res.split('\n')){
        let o; try{ o = JSON.parse(line); }catch(e){jErr(e,'laterPoll'); continue; }
        const x = b.items.find(y => y.key === o.custom_id); if(!x || !o.result || o.result.type !== 'succeeded') continue;
        const msg = o.result.message || {};
        recordTokens(x.cid, msg.usage, msg.model, x.tag, .5);
        ok.add(x.key);
        if(Date.now() - x.at > (LATER_MAXAGE[x.kind] || 24 * 36e5)) continue;
        try{ await LATER[x.kind]((msg.content || []).map(y => y.text || '').join(''), x.data, x.cid); }catch(e){jErr(e,'laterPoll');}
      }
      todo.push(...b.items.filter(x => !ok.has(x.key) && Date.now() - x.at < (LATER_MAXAGE[x.kind] || 24 * 36e5)));
    }
  } finally { laterRun = false; }
  await laterAll(todo, 'laterPoll');   // ce n-a ieșit din lot se face direct
  if(todo.length || !$('#vHome').hidden) renderHome();
}
// anti-repetiție: gesturile și începuturile folosite recent de personaj, ca să le evite în răspunsul următor
function antiRepeat(ch, idx){
  const recent = ch.msgs.slice(0, idx).filter(m => m.role === 'ai' && m.text && !m.err && !m.pending).slice(-8);
  if(recent.length < 2) return '';
  const acts = new Map(), opens = new Map();
  recent.forEach((m, k) => {
    const w = 1 + k / recent.length;                         // cele mai noi contează mai mult
    for(const a of (m.text.match(/\*([^*]+)\*/g) || [])){
      const key = a.slice(1, -1).trim().toLowerCase().split(/[,.;!?]| și | iar | apoi | în timp ce /)[0].trim().split(/\s+/).slice(0, 4).join(' ');
      if(key.length > 3) acts.set(key, (acts.get(key) || 0) + w);
    }
    const first = (plain(m.text).toLowerCase().match(/[\p{L}']+/u) || [''])[0];
    if(first.length > 2) opens.set(first, (opens.get(first) || 0) + 1);
  });
  const a = [...acts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => '„' + x[0] + '”');
  const o = [...opens.entries()].filter(x => x[1] >= 2).slice(0, 3).map(x => '„' + x[0] + '…”');
  // 9.31: expresii de asistent / clișee folosite recent
  const isms = new Map(); let tri = 0;
  for(const m of recent){ for(const l of aiIsms(m.text)) isms.set(l, (isms.get(l) || 0) + 1); tri += (plain(m.text).match(/\p{L}+, \p{L}+ și \p{L}+/gu) || []).length; }
  const ai = [...isms.keys()].slice(0, 6).map(x => '„' + x + '”');
  const aiNote = ai.length || tri >= 3 ? ` (Notă de stil, nu o menționa: ${ai.length ? 'ai folosit expresii care sună a robot sau a clișeu: ' + ai.join(', ') + '; nu le mai folosi deloc' : ''}${ai.length && tri >= 3 ? '; ' : ''}${tri >= 3 ? 'ai înșirat des câte trei lucruri („X, Y și Z”); spune doar unul, pe cel adevărat' : ''}. Scrie simplu, ca un om.)` : '';
  if(!a.length && !o.length) return aiNote.trim();
  return `(Notă de stil, nu o menționa: ${a.length ? 'ai folosit recent gesturile ' + a.join(', ') : ''}${a.length && o.length ? '; ' : ''}${o.length ? 'ai început des cu ' + o.join(', ') : ''}. De data asta alege gesturi și un început diferite, proaspete.)` + aiNote;
}
function writtenTurnHint(ch, idx){
  let last, previous;
  const recent = [];
  for(let i = idx - 1; i >= 0 && (!previous || recent.length < 2); i--){
    const m = ch.msgs[i];
    if(m.pending || m.err || m.guest || m.pro || m.sched) continue;
    if(!last){
      if(m.role === 'user' && m.text) last = m;
      continue;
    }
    if(!previous && m.ts && (m.text || m.img)) previous = m;
    if(recent.length < 2 && m.role === 'ai' && m.text){
      const visible = plain(m.text.replace(/\[(?:stare|acum|cadru|poză|programez|sun|sticker):[^\]\n]*\]/gi, '')).trim();
      if(visible) recent.push(visible);
    }
  }
  if(!last) return '';
  const hints = [];
  if(recent.length === 2 && recent.every(t => /\?[\s»”"')]*$/.test(t))){
    hints.push('Ultimele două replici s-au terminat cu întrebări. Lasă loc pentru o replică fără încă o întrebare de final, dacă nu ai nevoie de o lămurire sau de o alegere pentru scenă.');
  }
  if(last.ts && previous && last.ts - previous.ts >= 6 * 36e5){
    hints.push('Conversația se reia după o pauză. Intră direct în ce ți-a scris acum. Reia un fir vechi doar dacă mesajul îl deschide sau a rămas ceva concret de rezolvat.');
  }
  return hints.length ? ' (Ritm de chat: ' + hints.join(' ') + ')' : '';
}
function gapText(ms){
  const h = Math.round(ms / 36e5);
  if(h < 24) return h === 1 ? 'o oră' : h + (h >= 20 ? ' de ore' : ' ore');
  const d = Math.round(h / 24); return d === 1 ? 'o zi' : d + (d >= 20 ? ' de zile' : ' zile');
}
function nowNote(){
  const d = new Date(), h = d.getHours();
  const zi = fmtD({weekday:'long'}, d), data = fmtD({day:'numeric', month:'long'}, d);
  const parte = h < 5 ? 'noaptea târziu' : h < 11 ? 'dimineața' : h < 14 ? 'la prânz' : h < 18 ? 'după-amiaza' : h < 22 ? 'seara' : 'noaptea';
  const wk = [0, 6].includes(d.getDay()) ? ', weekend' : '';
  return `(acum e ${zi}, ${data}, ora ${hhmm(Date.now())}, ${parte}${wk})`;
}
// ultimele 2 poze trimise de utilizator merg ca imagini (personajul le vede); cele mai vechi rămân doar menționate
async function attachUserImages(ctx){
  let n = 0;
  for(let i = ctx.length - 1; i >= 0 && n < 4; i--){   // 9.16: 4 (era 2): mai rar o poză veche devine text și rescrie istoricul
    const x = ctx[i]; if(!x._img) continue;
    const b = await DB.get(x._img); if(!b) continue;
    try{ x.image = await blobToB64(b.type === 'image/jpeg' ? b : await toJpeg(b, 1280)); n++; }catch(e){jErr(e,'attachUserImages');}
  }
  ctx.forEach(x => delete x._img);
  return ctx;
}

async function send(){
  const t = $('#inp').value.trim();
  if(!t) return;
  if(busy){ toast('Așteaptă să termine ' + (live ? live.c.name : '') + '.'); return; }
  if(rec) rec.stop();
  $('#inp').value = ''; autoSize(); updateComposer();
  const um = {id:uid(), role:'user', text:t, ts:Date.now()};
  if(replyTo){ um.reply = replyTo; clearReply(); }
  if(duoOn(cur)){ const to = duoToOf(cur, chat, t); if(to != null) um.to = to; }   // 14.3
  chat.msgs.push(um);
  await saveChat(); renderMsgs(true);
  relBump(cur, 1, 'msg');
  cRuleCheck(cur, t);   // 9.74: în paralel cu răspunsul (ea vede oricum mesajul; regula rămâne pentru data viitoare)
  await reply();
}
/* 9.49: costuri mai mici, aceeași calitate
   (1) mesajele simple (scurte, fără întrebare serioasă, fără scenă sau emoție) → Haiku 5.5, cu tot contextul personajului; restul pe Sonnet
   (2) lungimea răspunsului urmează mesajul tău   (5) cache-ul istoricului pe 5 min cât vorbiți repede */
/* 17.69: sunteți în același loc? Din cadrul notat („cu tine: da”) sau din *acțiunile* tale din ultimele mesaje, cel mult 3 ore. Fără asta, personajul
   primea în plină scenă regula „e un chat pe telefon, fiecare la el, fără acțiuni narate” și răspundea ca de la distanță. */
function impreuna(ch, idx){
  if(!ch || !ch.msgs) return false; const now = Date.now(), L = ch.msgs.slice(0, idx ?? ch.msgs.length).filter(m => !m.err && !m.pending && m.text && (m.role === 'ai' || m.role === 'user')), last = L[L.length - 1]; if(!last || now - (last.ts || 0) > 3 * 36e5) return false;
  const us = L.filter(m => m.role === 'user').slice(-3), act = us.filter(m => now - (m.ts || 0) < 3 * 36e5 && /\*[^*\n]{3,200}\*/.test(m.text)).length, fr = frameFresh(ch);
  if(us.length && /\b(?:sunt pe drum|am ajuns acasa|am plecat|sunt la (?:munca|birou|servici\w*)|iti scriu de (?:la|pe)|vorbim la telefon|ne auzim)\b/.test(vbN(us[us.length - 1].text))) return false;
  return act > 0 || !!(fr && fr.w === true && now - fr.ts < 3 * 36e5);
}
const impreunaNote = (ch, idx, u) => modeOf(ch) === 'chat' && impreuna(ch, idx) ? ` (acum sunteți în același loc, față în față, nu la telefon: te porți și vorbești ca atare; un gest scurt între *asteriscuri* e în regulă când schimbă ceva. Urmezi ce face ${u}, pas cu pas, în ritmul scenei, fără să o grăbești, să o închei sau să sari în altă parte)` : '';
const ECO_HEAVY = /\*|\b(te iubesc|iubit|dor|trist|pl[âa]ng|sup[ăa]r|sup[ăa]rat|de ce|ce s-a [îi]nt[âa]mplat|scuze|iart[ăa]|sincer|probleme?|ajut|nu (mai )?pot|singur|frică|fric[ăa]|speriat|povestește|povesteste|spune-mi|zi-mi|explic|crezi|părerea|parerea|ce zici de)\b/i;
function ecoSimple(um, ch, idx){
  if(!um || um.img || um.gift || um.sticker || um.reply) return false;
  const t = plain(String(um.text || '')).trim(); if(!t) return false;
  if(t.length > 42 || ECO_HEAVY.test(t) || photoWant(t) === 'da') return false;
  if(/\?/.test(t) && t.length > 22) return false;
  // după un mesaj al ei lung sau care a pus o întrebare serioasă, răspunsul contează mai mult: rămâne pe modelul principal
  const prevAi = [...ch.msgs.slice(0, idx)].reverse().find(x => x.role === 'ai' && x.text && !x.err);
  if(prevAi && plain(prevAi.text).length > 420) return false;
  return true;
}
/* 9.60: amestecul Sonnet / Haiku. Haiku primește doar ce e clar simplu; la orice dubiu, Sonnet.
   Nivel (S.smart): off = tot pe Sonnet · putin = doar „ok / haha / noapte bună” (ca înainte) · echilibrat (implicit) · mult.
   Mereu pe Sonnet: emoție, conflict, intimitate, sfat, poveste, planuri, întrebări serioase, cereri de poză, citate, poze/cadouri,
   mai multe mesaje trimise deodată, primul mesaj după o pauză lungă, modul de învățat o limbă, după un răspuns lung al ei;
   ancoră de stil: cel mult N răspunsuri Haiku la rând; dacă refaci un răspuns Haiku, conversația stă pe Sonnet 45 de minute. */
const MIX_P = {
  putin:{len:42, q:22, prevLong:420, streak:1, act:false},
  echilibrat:{len:60, q:30, prevLong:700, streak:1, act:true},   // 17.47: era 110/50/2; mesajele mici țineau prost firul
  mult:{len:200, q:90, prevLong:1400, streak:4, act:true}
};
const mixGlobal = () => S.smart === 'off' ? 'off' : MIX_P[S.smart] ? S.smart : 'echilibrat';
// 9.66: nivelul se poate alege pe personaj (c.mix: off / putin / echilibrat / mult); fără alegere, cel din Setări
const mixLvl = c => c && (c.mix === 'off' || MIX_P[c.mix]) ? c.mix : mixGlobal();
const MIX_NAMES = {off:'Doar principal', putin:'Puțin', echilibrat:'Echilibrat', mult:'Mult'};
const MIX_HEAVY = /(?<!\p{L})(te iubesc|iubesc|iubit\p{L}*|dragoste|dor|dorul|mi-e dor|îmi e dor|imi e dor|certat\p{L}*|cert[ăa]m|v-a[țt]i certat|ne cert[ăa]m|sărut\p{L}*|sarut\p{L}*|trist\p{L}*|pl[âa]ng\p{L}*|sup[ăa]r\p{L}*|nervos|nervoas[ăa]|enervat\p{L}*|furios|furioas[ăa]|gelos|geloas[ăa]|ceart[ăa]|ne-am certat|desp[ăa]r[țt]\p{L}*|de ce|ce s-a [îi]nt[âa]mplat|scuze|iart[ăa]\p{L}*|regret\p{L}*|sincer\p{L}*|probleme?|ajut\p{L}*|nu (mai )?pot|singur\p{L}*|fric[ăa]|speriat\p{L}*|anxios|anxioas[ăa]|stres\p{L}*|deprimat\p{L}*|bolnav\p{L}*|spital|doctor\p{L}*|a murit|moarte|înmormântare|inmormantare|accident|concediat\p{L}*|demisi\p{L}*|examen\p{L}*|interviu|povește\p{L}*|povesteste|poveste|spune-mi|zi-mi|explic\p{L}*|crezi|p[ăa]rerea|ce zici|ce p[ăa]rere|sfat\p{L}*|ce s[ăa] fac|ce-ar trebui|planu\p{L}*|hai s[ăa]|mâine|maine|weekend|secret\p{L}*|promi\p{L}*|important|serios|surpriz\p{L}*|cadou\p{L}*|ziua (mea|ta)|la mul[țt]i ani|frumoas[ăa]|sexy|dormim|pat|îmbr[ăa][țt]i\p{L}*|imbrati\p{L}*)(?!\p{L})/iu;
function mixPick(um, ch, idx, c){
  const L = mixLvl(c), P = MIX_P[L], no = why => ({eco:false, why});
  if(L === 'off') return no('oprit');
  if(L === 'putin') return ecoSimple(um, ch, idx) ? {eco:true, why:'simplu'} : no('nu e simplu');
  if(!um || um.img || um.gift || um.sticker || um.reply) return no('poză / cadou / citat');
  if(learnOn(c)) return no('învățați o limbă');
  if(ch.ecoCool && Date.now() - ch.ecoCool < 45 * 60e3) return no('ai refăcut un răspuns Haiku');
  const t = plain(String(um.text || '')).trim(); if(!t) return no('gol');
  if(L !== 'mult' && firHot(c, ch, idx)) return no('firul discuției');   // 17.47
  if(impreuna(ch, idx)) return no('sunteți împreună');   // 17.69: un „da” într-o îmbrățișare nu e un mesaj simplu
  if(window.TaifasNatural.moment(ch.msgs.slice(0, idx))) return no('moment care contează');
  if(t.length > P.len) return no('mesaj lung');
  if(MIX_HEAVY.test(t) || photoWant(t) === 'da') return no('subiect important');
  if(/\?/.test(t) && t.length > P.q) return no('întrebare serioasă');
  if(/\*/.test(t) && (!P.act || t.length > 60)) return no('acțiune în scenă');
  const prev = ch.msgs.slice(0, idx).filter(x => !x.err && (x.role === 'user' || x.role === 'ai'));
  const prevAi = [...prev].reverse().find(x => x.role === 'ai' && x.text);
  if(prevAi && plain(prevAi.text).length > P.prevLong) return no('după un răspuns lung al ei');
  if(prevAi && prevAi.ts && um.ts && um.ts - prevAi.ts > 3 * 36e5) return no('prima după o pauză lungă');
  let k = prev.length - 1, mine = 0; while(k >= 0 && prev[k].role === 'user'){ mine++; k--; }
  if(mine > 1) return no('mai multe mesaje deodată');
  let streak = 0; for(let j = prev.length - 1; j >= 0; j--){ const x = prev[j]; if(x.role !== 'ai') continue; if(x.eco) streak++; else break; }
  if(streak >= P.streak) return no('ancora de stil (rândul lui Sonnet)');
  return {eco:true, why:'simplu'};
}
function fastPace(ch, idx){
  // ultimele tale 3+ răspunsuri au venit la cel mult 4 minute după mesajul ei, la fel și acum
  const ms = ch.msgs.slice(0, idx).filter(x => !x.err && x.ts && (x.role === 'user' || x.role === 'ai'));
  const gaps = []; for(let i = ms.length - 1; i > 0 && gaps.length < 4; i--) if(ms[i].role === 'user' && ms[i - 1].role === 'ai') gaps.push(ms[i].ts - ms[i - 1].ts);
  const lastAi = [...ms].reverse().find(x => x.role === 'ai');
  return gaps.length >= 3 && gaps.every(g => g >= 0 && g < 4 * 60e3) && lastAi && Date.now() - lastAi.ts < 4 * 60e3;
}
function lenHint(um, ch){
  if(S.lenAuto === 'off' || !um || S.len === 'scurt' || window.TaifasNatural.weight(um.text)) return '';
  const t = plain(String(um.text || '')).trim(), rp = modeOf(ch) === 'rp';
  if(!t || um.img) return '';
  if(t.length <= 50 && !/\?/.test(t)) return ' (mesajul meu e scurt: răspunde-mi tot scurt, ca pe chat: o frază sau două, uneori doar câteva cuvinte' + (rp ? ', cel mult o acțiune scurtă' : '') + '; mai lung doar dacă momentul chiar o cere)';
  if(t.length <= 140) return ' (răspunde cam cât un mesaj de chat, fără paragrafe lungi, dacă momentul nu cere mai mult)';
  return '';
}
async function reply(target, opts = {}){
  const c = opts.c || cur, ch = opts.ch || chat;
  let m = target;
  if(suggAbort){ suggAbort.abort(); suggAbort = null; }
  $('#sugg').innerHTML = '';
  const keepIdx = m && opts.keep ? (m.alt || 0) : -1;   // 8.19: „🎰 +2”: varianta de acum rămâne în joc, se mai generează doar 2
  if(m){ m.alts = m.alts || [m.text]; m.alts.push(''); m.alt = m.alts.length - 1; m.text = ''; delete m.err; }
  else {
    m = {id:uid(), role:'ai', text:'', alts:[''], alt:0, ts:Date.now()};
    if(opts.pro){ m.pro = true; m.note = opts.note; }
    if(opts.sched) m.sched = true;
    if(opts.cont){ m.cont = true; m.note = `(Nu ți-am răspuns încă. Continuă tu firesc cu un mesaj nou, ca într-un chat: duci mai departe ce spuneai sau ce vorbeam; altceva aduci doar dacă subiectul chiar s-a încheiat. Nu repeta ce ai spus deja.)`; }
    ch.msgs.push(m);
  }
  m.pending = true;
  const idx = ch.msgs.indexOf(m);
  // ritm realist: mesajul tău e „văzut”, apoi apare „scrie…”, apoi textul (cererea pleacă imediat, doar afișarea așteaptă)
  const um = target ? null : [...ch.msgs.slice(0, idx)].reverse().find(x => x.role === 'user');
  const fresh = um && !um.seen && !opts.pro && !opts.cont;
  busy = new AbortController(); live = {c, ch, typing:!fresh}; setBusyUI(true); if(chat === ch) renderMsgs(true);
  let showAt = 0, showT = null;
  // 9.31: ritm real: „scrie…” cât ar dura scrisul, apoi mesajul apare întreg (fără text care curge)
  const pace = S.typeReal !== 'off' && !target && !opts.pro && !opts.sched && !opts.cont && opts.tag !== 'apel' && !call && chat === ch, paceSig = busy.signal;
  let typeFrom = Date.now();
  const draw = () => { if(m.rec) return; if(Date.now() >= showAt){ delete m.hold; if(chat === ch) liveUpdate(m); } };
  if(fresh){
    m.hold = true;
    const seenIn = 350 + Math.random() * 500;
    showAt = Date.now() + seenIn + 650; typeFrom = Date.now() + seenIn;
    setTimeout(() => {
      um.seen = true; um.seenAt = um.seenAt || Date.now();
      if(live && live.ch === ch){ live.typing = true; if(chat === ch){ setBusyUI(true); renderMsgs(); } }
    }, seenIn);
    showT = setTimeout(() => { if(m.pending && m.text) draw(); }, seenIn + 660);
  }
  if(pace){ m.hold = true; showAt = Infinity; }
  try{
    // 9.80 (2): după o pauză (cache-ul modelului principal a expirat, deci istoricul se rescrie oricum), mesajele vechi intră
    //           în rezumat și rămân doar ultimele 12: rescrierea și fiecare citire de după costă cam jumătate
    // 9.96: mesajul trimis de ea singură intră în cache când e probabil să-i răspunzi în ora următoare (conversația e deschisă
    //       sau de obicei răspunzi). Atunci istoricul se compactează ca la orice pauză, ca răspunsul tău să citească exact același prefix.
    // 13.9 (1): în apel ești sigur acolo: replica spusă de ea singură (salutul, revenirea după o întrerupere) scrie cache-ul, iar replica
    //           ta de după îl citește (5%). Fără compactare înainte (salutul nu așteaptă un rezumat); replica ta găsește cache-ul cald,
    //           deci nici ea nu mai compactează și citește exact același prefix.
    const callPro = !!(opts.pro || opts.sched) && opts.tag === 'apel' && !!call && !opts.liveImg && S.callCache !== 'off';
    const proCache = callPro || (!!(opts.pro || opts.sched) && opts.tag !== 'apel' && !call && !opts.liveImg && proLikely(c, ch));
    if(((proCache && !callPro) || (!opts.pro && !opts.sched)) && S.ctxCompact !== 'off' && (!ch.cAt || Date.now() - ch.cAt > (ch.cTtl === '5m' ? 4.5 * 60e3 : 58 * 60e3))) await compactAfterPause(c, ch, idx).catch(e => (jErr(e,'reply'),false));
    if(!opts.pro && !opts.sched && um) proReplied(ch, idx, um);   // 9.96
    const ctx = await attachUserImages(contextUpTo(idx, ch));
    // 12.1: mesajul trimis de ea singură când lipsești nu folosește cache-ul (s-ar plăti scrierea degeaba): pleacă doar cu rezumatul
    //       și ultimele 16 mesaje, nu cu toată fereastra (~11k de tokeni → ~5–6k). Pentru „bună dimineața, mi-e dor de tine” ajunge.
    if((opts.pro || opts.sched) && !proCache && ctx.length > 18){ const hasSum = /^\(Rezumatul conversației/.test(String((ctx[0] && ctx[0].text) || '')); ctx.splice(0, ctx.length, ...(hasSum ? ctx.slice(0, 2) : []), ...ctx.slice(-16)); }
    if(m.note) ctx.push({role:'user', text:m.note});
    // ora și ziua merg doar în ultimul mesaj al tău (nu în promptul de sistem, ca să rămână în cache)
    const lastU = [...ctx].reverse().find(x => x.role === 'user');
    if(!opts.via) vbScan(c, ch);   // 17.68: ce ai zis tu că faci, ce a zis el că face
    const inCall = opts.tag === 'apel' || !!call, fir = firNote(c, ch, idx, opts), think = !inCall && !opts.sched, lgN = await lgPriv(c, ch).catch(e => (jErr(e,'lgPriv'), ''));   // 17.56: rândul ascuns nu mai ține de stilul ales; ce s-a întâmplat în grup ajunge și în privat   // 17.47: firul discuției + rândul ascuns (nu în apel: acolo contează viteza)
    const nou = talkNew(c), ar = [nou ? talkNote(c, ch, idx, um, opts) : antiRepeat(ch, idx), lgN, motifPrivNote(c, ch), fir, think ? gandAsk(opts, c) : ''].filter(Boolean).join('\n');   // 17.35
    if(lastU){
      // punctul de cache: ultimul mesaj al personajului dinaintea mesajului tău nou (istoricul de până acolo nu se mai schimbă)
      const li = ctx.lastIndexOf(lastU);
      if(proCache && m.note){
        // 9.96: punctul de cache pe ultimul mesaj al TĂU dinaintea notei. Mesajele ei de după el se vor uni cu cel nou (aceeași
        //       persoană, la rând), deci un punct pus pe ele n-ar mai fi găsit la răspunsul tău.
        for(let k = li - 1; k >= 0; k--) if(ctx[k].role === 'user'){ ctx[k]._cache = true; break; }
      } else for(let k = li - 1; k >= 0; k--) if(ctx[k].role === 'assistant'){ ctx[k]._cache = true; break; }
      if(!opts.pro && !opts.sched && !opts.cont && opts.tag !== 'apel' && !call) await memAsk(c, ch, um).catch(e => jErr(e,'memAsk'));   // 17.36
      let extra = turnExtras(c, ch, opts) + afterCall(ch, opts);   // 12.6
      if(ch._mem && ch._mem.length) m.mem = ch._mem.slice(0, 7); else delete m.mem; delete ch._mem;   // 17.22: se vede din meniul mesajului
      if(!opts.pro && !opts.sched && !opts.cont && opts.tag !== 'apel' && !call && um && !nou) extra += lenHint(um, ch);   // 9.49 (2)
      if(!opts.pro && !opts.sched && !opts.cont && opts.tag !== 'apel' && !call && !m.note && !nou) extra += writtenTurnHint(ch, idx);
      if(!opts.cont){ const w = await weatherOf(c).catch(e => (jErr(e,'reply'),null));   // 9.80 (3): vremea doar când s-a schimbat sau o dată la 3 ore
        if(w){ const wk = w.city + '|' + wxLine(w); if(ch.wxK !== wk || Date.now() - (ch.wxAt || 0) > 3 * 36e5){ ch.wxK = wk; ch.wxAt = Date.now(); extra += ` (vremea reală la tine în ${w.city} acum: ${wxLine(w)}; ține cont de ea firesc, doar dacă se potrivește, fără să o tot pomenești)`; } } }
      const acts = (lastU.text.match(/\*[^*\n]{2,200}\*/g) || []).map(a => a.slice(1, -1).trim());
      if(acts.length) extra += ` (acțiunile mele de acum, care s-au întâmplat deja exact așa: ${acts.map(a => '„' + a + '”').join(', ')}; pornește de la starea de după ele, nu le contrazice și nu le rescrie, apoi reacționează în felul tău)`;
      { const late = ch.msgs.filter((x, i) => x.role === 'ai' && x.react && x.reactAt && x.reactAt > (ch._callAt || 0) && ch.msgs.slice(i + 1).some(y => y.role === 'user' && (y.ts || 0) < x.reactAt)).slice(-3);
        if(late.length) extra += ` (între timp am reacționat ${late.map(x => `cu ${x.react} la ce ai zis: „${plain(stripMood(stripReact(x.text || ''))).slice(0, 70)}”`).join('; ')})`; }   // 9.16
      if(opts.tag !== 'apel' && !call && !m.note) extra += impreunaNote(ch, idx, S.userName.trim() || 'el');
      const md = extra + firMood(c, ch);
      if(opts.liveImg && !lastU.image && !lastU.images) lastU.image = opts.liveImg;   // 8.13: apel video: ce vede acum prin camera ta
      const fixN = opts.fix ? `\n\n(Notă pentru răspunsul ăsta, nu o menționa: ${opts.fix}.)` : '';
      // 9.95: mesajul tău (așa cum va arăta și la tura următoare) primește propriul punct de cache; notele de tură merg după el, separat.
      //       Înainte, textul tău se plătea întreg acum (1×) și încă o dată la tura următoare, la scrierea în cache (2×).
      //       Nu și când „mesajul tău” e de fapt o notă de o singură dată (mesaj trimis de ea singură, continuare) sau un cadru live din apel.
      if(!m.note && !opts.liveImg){ lastU._cache = true; lastU._tail = (nowNote() + md).trim() + (ar ? '\n\n' + ar : '') + fixN; }
      else lastU.text = nowNote() + md + ' ' + lastU.text + (ar ? '\n\n' + ar : '') + fixN;
    }
    // 9.16: semnătura istoricului trimis (pentru a afla, la o rescriere neașteptată, ce mesaj vechi s-a schimbat)
    const fnv = t => { let h = 2166136261; for(let q = 0; q < t.length; q++){ h ^= t.charCodeAt(q); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
    const sig = ctx.map(x => ({r:x.role, h:fnv(String(x.text || '')), i:!!(x.image || x.images), rt:/\(am reacționat/.test(String(x.text || ''))})), sigN = lastU ? ctx.lastIndexOf(lastU) : ctx.length;
    let meta = {}, full;
    // 9.49 (1): mesaj simplu → modelul mic; regenerarea (↻), mesajele ei din proprie inițiativă, apelurile și pozele rămân pe modelul principal
    const mix = mixLvl(c) !== 'off' && S.aux !== 'off' && !auxBroken && !target && !opts.pro && !opts.sched && !opts.cont && !opts.fix && !opts.three && opts.tag !== 'apel' && !call && !opts.liveImg && !String(S.model || '').toLowerCase().includes('haiku') ? mixPick(um, ch, idx, c) : {eco:false, why:'regenerare / apel / mesaj trimis singur'};   // 9.60
    const eco = mix.eco;
    const solo = !!(opts.pro || opts.sched) && !proCache;   // 9.3: mesaj trimis singur, când lipsești: fără scriere în cache (9.96: decât dacă proCache)
    // 9.80: cât mai e valabil cache-ul se socotește DOAR din apelurile care chiar l-au scris sau citit (ch.cAt + durata ch.cTtl).
    //       Înainte: mesajele trimise singure (fără cache) și cele pe Haiku „întinereau” cache-ul, iar după o pauză scrierea pe 5 min
    //       expira la următorul răspuns lent → tot istoricul se rescria la 2×, fără motiv vizibil („altceva”).
    const cAt0 = ch.cAt, cTtl0 = ch.cTtl, cLife = ch.cTtl === '5m' ? 4.5 * 60e3 : 58 * 60e3;
    const cold = !ch.cAt || Date.now() - ch.cAt > cLife;
    // după o pauză: 5 min doar dacă de obicei răspunzi repede; altfel 1 oră (altfel fiecare răspuns lent ar rescrie tot)
    const coldFast = cold && fastPace(ch, idx);
    const hist = !eco && ((S.cacheTtl === 'auto' && !cold && fastPace(ch, idx)) || coldFast) ? '5m' : '';
    const why0 = {from:ch._lastFrom, sum:ch._lastSum, sys:ch._sys && ch._sys.text};
    if(opts.three && target){
      // prima variantă întâi (scrie cache-ul), apoi celelalte două în paralel; nu se afișează până nu alegi
      const sys = sysFor(c, ch), mk = () => ({}), metas = [mk(), mk(), mk()];
      const alt = (k) => { const cx = ctx.map(x => ({...x})); const l = [...cx].reverse().find(x => x.role === 'user'); if(l) l[l._tail != null ? '_tail' : 'text'] += k ? `\n\n(Pentru varianta asta alege o abordare diferită de prima idee care îți vine${k === 2 ? ', cu alt ton' : ''}.)` : ''; return cx; };
      const first = keepIdx >= 0 ? m.alts[keepIdx] : await stream(sys, alt(0), {max:LEN[S.len].max, signal:busy.signal, cid:c.id, meta:metas[0], tag:opts.tag, cold, conv:true});
      const rest = await Promise.all([1, 2].map(k => stream(sys, alt(k), {max:LEN[S.len].max, signal:busy.signal, cid:c.id, meta:metas[k], tag:opts.tag, conv:true}).catch(e => { if(e.name === 'AbortError') throw e; return ''; })));
      const outs = [first, ...rest].map((x, k) => (k || keepIdx < 0 ? firCut(x, true).t : String(x || '')).trim()).filter(Boolean);
      const pick = outs.length > 1 ? await pickVariant(outs, busy.signal) : 0;
      if(keepIdx >= 0 && pick === 0){   // ai rămas la varianta de dinainte: o păstrăm neatinsă, cele 2 noi rămân ca alternative (‹ ›)
        m.alts.pop(); m.am = m.am || {};
        for(const o of outs.slice(1)){ const t = faraLiniute(stripMood(stripReact(o)).replace(AI_VOICE, '')).trim(); if(t){ m.alts.push(t); m.am[m.alts.length - 1] = {voice:false, cut:''}; } }
        if(outs.length < 2) toast('N-au ieșit variante noi. Mai încearcă.', 3000);
        m.alt = keepIdx; m.text = m.alts[keepIdx]; delete m.pending; delete m.hold; clearTimeout(showT);
        busy = null; live = null; await saveChat(c, ch);
        if(chat === ch){ setBusyUI(false); renderMsgs(); }
        return;
      }
      full = outs[pick];
      meta = metas[Math.max(0, [first, ...rest].findIndex(x => String(x || '').includes(full)))] || {};
      m._others = outs.filter((x, k) => k !== pick && !(keepIdx >= 0 && k === 0));
    } else full = await stream(sysFor(c, ch), ctx, {max:LEN[S.len].max + (think ? 150 : 0), signal:busy.signal, cid:c.id, meta, tag:opts.tag, conv:!solo, eco, hist, uc:proCache ? 'singurC' : '',   // 13.9: și salutul din apel
      onText: t => { if(think) t = firCut(t).t; m.text = t; if(!t) return;
        // mesaj vocal: textul nu apare pe ecran cât timp „înregistrează”
        if(!m.rec && S.vmsg !== 'off' && /^\s*(?:\[[^\]v][^\]]*\]\s*)?\[v/i.test(t)){ m.rec = m.hold = true; if(live){ live.rec = true; if(chat === ch) setBusyUI(true); } if(chat === ch) renderMsgs(); }
        draw(); }});
    ch._callAt = Date.now(); if(!eco) ch._callAtS = ch._callAt;
    // 17.47: rândul ascuns se scoate; un mesaj care repetă ce a mai spus (sau lipsește) se cere încă o dată, înainte să-l vezi
    delete m.fir;
    if(!opts.three || !target){
      full = tagFix(full); const cut = think ? firCut(full, true) : {g:'', t:full}; let why = !cut.t.trim() && cut.g || meta.stop === 'refusal' && !hasWords(cut.t) ? 'gol' : pace && !m.rec ? firSlip(c, ch, idx, cut.t) : '';
      full = cut.t; m.fir = {g:cut.g.slice(0, 260), n:fir.slice(0, 420)};
      if(why && lastU && !busy.signal.aborted) try{
        const k = lastU._tail != null ? '_tail' : 'text', old = lastU[k], bare = old.replace(gandAsk(opts, c), '');
        lastU[k] = bare + (why === 'gol' ? '\n\n(Scrie doar mesajul.)' : `\n\n(O primă variantă, „${plain(stripMood(full)).replace(/\s+/g, ' ').slice(0, 220)}”, n-a fost trimisă: ${why}. Scrie alt mesaj, care răspunde la ultimul lui mesaj.)`);
        const mt = {}; let y = firCut(await stream(sysFor(c, ch), ctx, {max:LEN[S.len].max, signal:busy.signal, cid:c.id, meta:mt, tag:opts.tag, conv:!solo, hist, uc:proCache ? 'singurC' : ''}).then(tagFix), true).t;
        lastU[k] = old; if(y.trim()){ full = y; Object.assign(meta, {model:mt.model, stop:mt.stop}); m.fir.r = why; }
      }catch(e){ if(e.name === 'AbortError') throw e; jErr(e,'firSlip'); }
      if(!inCall && modeOf(ch) === 'chat' && !m.rec && !window.TaifasCommunity?.privateContext(c)) full = motifTrim(full, motifPriv(c, ch).filter(i => (LG.m[c.id][i] || []).length >= 3)).t;   // 17.56
      if(!m.fir.g && !m.fir.n && !m.fir.r) delete m.fir;
    }
    if(opts.pro || opts.sched) proCount(ch, m);   // 9.96
    if(!eco && !solo && meta.u){ ch.cAt = Date.now(); ch.cTtl = hist === '5m' || S.cacheTtl === '5m' ? '5m' : '1h'; }   // 9.80: doar apelurile care au scris/citit cache-ul
    if(eco) m.eco = true; else delete m.eco;
    if(meta.model) m.mdl = meta.model;   // 17.32
    m.mixWhy = mix.why;   // 9.60: de ce a ales modelul (pentru depanare și teste)
    // 9.3: de ce s-a rescris tot istoricul în cache (dacă s-a rescris): pentru Consum
    if(meta.u && !solo && !eco && meta.u.cw > 1500 && meta.u.cr < meta.u.cw){
      let why = cold ? 'pauza' : (why0.from !== undefined && why0.from !== ch._from) ? 'fereastra' : (ch._lastSum !== undefined && why0.sum !== (ch.summary || '')) ? 'rezumat' : (why0.sys && ch._sys && why0.sys !== ch._sys.text) ? 'prompt' : 'altele';
      if(why === 'altele' && Array.isArray(ch._sig)){ const old = ch._sig, lim = Math.min(ch._sigN || old.length, sig.length);
        let k = 0; while(k < lim && old[k].h === sig[k].h && old[k].i === sig[k].i) k++;
        if(k < lim) why = old[k].i !== sig[k].i ? 'altele:poza' : (old[k].rt || sig[k].rt) ? 'altele:reactie' : 'altele:mesaj'; }
      noteRewrite(why, {min:cAt0 ? Math.round((Date.now() - cAt0) / 6e4) : null, ttl:cTtl0 || '', eco:ch.msgs.slice(Math.max(0, idx - 8), idx).filter(x => x.eco).length, cw:meta.u.cw, cr:meta.u.cr});
    }
    if(!eco){ ch._lastFrom = ch._from; ch._lastSum = ch.summary || ''; ch._sig = sig; ch._sigN = sigN; }
    m.text = faraLiniute(full.trim()); motifSee(c, plain(stripMood(stripReact(m.text))), m.ts); lgSave();
    { const sw = [...full.matchAll(SHOW_RE)].pop(); if(sw) m.showIdx = +sw[1]; }   // 9.23: [arăt: N] din apelul video (eticheta se scoate din text)
    { const sk = [...full.matchAll(STK_RE)].pop(); if(sk){ const x = (c.stickers || []).find(z => z.l.toLowerCase() === sk[1].trim().toLowerCase()); if(x) m._stk = x; } }
    delete m.corr; delete m.face; delete m.tr; delete m.trOn;   // o variantă nouă nu păstrează corecturile/traducerea celei vechi
    { const fx = full.match(/\[fa[țt][ăa]:\s*([^\]\n]{1,20})\]/i); if(fx) m.face = fx[1].trim(); }   // 8.16: expresia ei în apelul video
    { const cs = []; m.text = m.text.replace(CORR_RE, (a, x) => { cs.push(x.trim()); return ''; }); if(cs.length && learnOn(c)){ m.corr = cs; c.learn.log = (c.learn.log || []).concat(cs.map(t => ({t, ts:Date.now()}))).slice(-80); saveChars(); } }   // 8.15: corecturile din modul de învățare
    { const sh = [...full.matchAll(SHOT_RE)].pop(); if(sh){ ch.nextShot = {t:sh[1].trim(), mid:m.id}; if(duoOn(c)){ const sg = duoSplit(c, full).filter(x => /\[poz[ăa]:/i.test(x.t)).pop(); ch.nextShot.who = sg ? sg.k : duoWho(c, ch, m); if(/\[amând?ou[ăa]\]|\[amandoua\]/i.test(full)) ch.nextShot.both = true; } } else if(ch.nextShot && ch.nextShot.mid === m.id) delete ch.nextShot; }   // 14.3: de la cine
    { const vv = [...full.matchAll(VID_RE)].pop(); if(vv && (!vidReady() || !clipAllowed(c, ch, m))) clipTagOff(c, ch, m, vv[1].split('|')[0].trim()); else if(vv){ const [f0, ...mv] = vv[1].split('|'); ch.nextVid = {mid:m.id, motion:mv.join(' ').trim()}; ch.nextShot = {t:f0.trim(), mid:m.id}; } else if(ch.nextVid && ch.nextVid.mid === m.id) delete ch.nextVid; }   // 13.5
    if(!opts.sched && opts.tag !== 'apel' && !call){   // 8.18: a zis că te sună acum → te sună
      const sn = [...full.matchAll(SUN_RE)].pop(), said = stripMood(full);
      const promise = !sn && /\b(te\s+(sun|apelez|bag\s+pe\s+video)|ți\s+dau\s+(un\s+)?(telefon|apel|video)|te\s+caut\s+pe\s+(video|telefon))\b/i.test(said)
        && !/\b(m[âa]ine|poim[âa]ine|disear[ăa]|deseară|mai\s+t[âa]rziu|dup[ăa]\s+ce|c[âa]nd\s+ajung|la\s+\d{1,2}([:.]\d{2})?|peste\s+(o|\d+)\s+or)/i.test(said) && !/\?\s*$/.test(said.split(/[.!]/).pop() || '');
      if(sn || promise) callSoon(c, {video:sn ? /video/i.test(sn[1] || '') : /video/i.test(said), reason:'i-ai spus în chat că îl suni acum'});
    }
    vbTags(c, ch, full);   // 17.68
    if(!opts.sched) for(const x of full.matchAll(SCHED_RE)){ const sc = parseSched(x[1]); if(sc) addSched(c, ch, sc); }
    if(opts.tag === 'apel' && !opts.via){ const jc = [...full.matchAll(JOIN_RE)].pop(); if(jc) m._callJoin = jc[1].trim(); }   // 9.98 (11): cineva intră pe apel
    if(!opts.via && opts.tag !== 'apel' && !call){   // 9.97: celelalte personaje: îți scriu / intră în conversație
      crossTags(c, ch, full, m); newsTags(c, ch, full);   // 9.98 (9)
      const jn = !opts.pro && !opts.sched ? [...full.matchAll(JOIN_RE)].pop() : null; if(jn) m._join = jn[1].trim(); else delete m._join;
    }
    { const vd = [...m.text.matchAll(VERD_RE)].pop(); if(vd) m.verdict = vd[1].toLowerCase(); }
    { const fr = [...m.text.matchAll(FRAME_RE)].pop(); if(fr && !opts.sched && !opts.via) ch.frame = parseFrame(fr[1], m.id); }   // 10.1 (S2): cadrul notat de personaj
    { const pl = [...m.text.matchAll(PLOT_RE)].pop(); if(pl && !opts.sched){ const t = pl[1].trim(); ch.plot = /^(discuție liberă|nimic|-)$/i.test(t) ? null : {t, ts:Date.now()}; } else if(!pl && ch.plot && !opts.sched && Date.now() - ch.plot.ts < 3 * 36e5) ch.plot.ts = Date.now(); }
    if(duoOn(c)){ const dm = ch.duoMood || {}; for(const sg of duoSplit(c, m.text)){ const x = [...sg.t.matchAll(MOOD_RE)].pop(); if(x) dm[sg.k] = {t:x[1].trim(), ts:Date.now()}; } if(dm[0] || dm[1]){ ch.duoMood = dm; const mm = [0, 1].filter(k => dm[k]).map(k => duoNm(c, k).split(' ')[0] + ': ' + dm[k].t).join('; '); m.text = m.text.replace(MOOD_RE, ''); m.text += ` [stare: ${mm}]`; } }   // 14.3: starea fiecăreia
    { let mo = null; m.text.replace(MOOD_RE, (a, x) => { mo = x.trim(); return ''; });
      if(mo){ ch.mood = {t:mo, ts:Date.now()}; m.mood = mo; c.moodNow = {t:mo, ts:Date.now()}; }
      else if(ch.mood && ch.mood.t && !m.err && Date.now() - ch.mood.ts < 6 * 36e5){ ch.mood.ts = Date.now(); c.moodNow = {t:ch.mood.t, ts:Date.now()}; }   // 8.19: n-a rescris-o: e aceeași
      m.text = stripMood(m.text).trim(); }
    delete m.cut;
    // răspuns tăiat (limită de lungime, conexiune căzută sau oprit de furnizor): nu lăsăm un cuvânt rupt la final
    if(meta.stop && meta.stop !== 'end_turn' && meta.stop !== 'stop_sequence'){
      const t = trimToSentence(m.text);
      if(t) m.text = t;
      m.cut = meta.stop === 'refusal' ? 'refusal' : meta.stop === 'max_tokens' ? 'len' : 'net';
    }
    { delete m.reply; const rq = [...m.text.matchAll(RE_ANY)][0]; if(rq){ m.text = m.text.replace(RE_ANY, '').trim(); const q = findQuoted(ch, idx, rq[1]); if(q) m.reply = q; } }   // 9.31: reply la un mesaj anume
    let rm = m.text.match(AI_REACT);
    if(rm) m.text = m.text.replace(AI_REACT, '').trim();
    if(duoOn(c) && !AI_VOICE.test(m.text) && /^\s*\**[^\n:*]{1,30}\**\s*:\s*\[vocal\]/i.test(m.text)) m.text = '[vocal] ' + m.text.replace(/\[vocal\]\s*/i, '');   // 14.3
    m.text = m.text.replace(/\s*\[amând?ou[ăa]\]|\s*\[amandoua\]/gi, '');
    if(AI_VOICE.test(m.text)){
      m.text = m.text.replace(AI_VOICE, '').trim();
      if(S.vmsg !== 'off'){ m.voice = true; m.text = m.text.replace(/\*[^*]*\*/g, ' ').replace(/\s{2,}/g, ' ').trim(); }
    } else delete m.voice;
    if(!rm){ rm = m.text.match(AI_REACT); if(rm) m.text = m.text.replace(AI_REACT, '').trim(); }
    if(rm && um && !target){ um.react = rm[1] === '❤' ? '❤️' : rm[1]; if(['❤️', '🥰'].includes(um.react) && chat === ch) setTimeout(() => fxBurst(um.react, 8), 400); }
    if(!m.text || !m._stk && !/[^\s*]/.test(m.text) || m.cut && !m._stk && !m.voice && !hasWords(m.text)){ const w = m.cut; delete m.cut; delete m.voice; throw new Error(w === 'refusal' || meta.stop === 'refusal' ? REFUSE_SAY : w ? 'Răspunsul s-a întrerupt înainte să înceapă. Apasă Reîncearcă.' : 'Răspuns gol. Încearcă din nou.'); }   // 17.58
    if(!m.err && chat === ch){   // 17.13: dacă urmează o poză, planificarea ei pornește acum, cât încă „scrie…”
      const vidQ = vidReady() && canRequestPhoto(c) && !duoOn(c) && clipRequest(ch, m);
      if(vidQ || (ch.nextVid && ch.nextVid.mid === m.id && S.vid === 'on')){ const pl = clipAsk(c, ch, m, vidQ); if(pl) planPrefetch(c, ch, !vidQ, pl); }   // 17.41: și filmarea se planifică din timp
      else {
        if(canRequestPhoto(c) && photoFresh(ch, m)) planPrefetch(c, ch, false);
        else if(canAutoPhoto(c) && photoSaid(ch, m) && !photosPaused(ch)) planPrefetch(c, ch, true);
      }
    }
    if(pace){
      // 9.31: cât i-ar lua să scrie mesajul (din momentul în care a început „scrie…”); uneori se oprește puțin și reia, ca un om care ezită
      let left = typeFrom + typeMs(m) - Date.now();
      const plen = plain(m.text).length;
      if(left > 2600 && !m.voice && Math.random() < (plen > 160 ? .45 : .25)){
        await naps(left * .4, paceSig); left -= left * .4;
        if(!paceSig.aborted && live && live.ch === ch){ live.typing = false; if(chat === ch) setBusyUI(true);
          await naps(700 + Math.random() * 700, paceSig);
          if(live && live.ch === ch){ live.typing = true; if(chat === ch) setBusyUI(true); } }
      }
      if(left > 0 && !paceSig.aborted && chat === ch) await naps(left, paceSig);
    } else {
      const wait = showAt - Date.now();
      if(wait > 0) await sleep(wait);
    }
  }catch(e){
    if(e.name === 'AbortError' && m.text) m.text = faraLiniute(stripMood(stripReact(m.text)).trim());
    if(!(e.name === 'AbortError' && m.text)){
      const msg = e.name === 'AbortError' ? 'Oprit.' : (e.message || 'Eroare');
      // o regenerare eșuată nu lasă o alternativă goală: revenim la cea de dinainte
      if(target && m.alts.length > 1){ m.alts.pop(); setAlt(m, m.alts.length - 1); if(e.name !== 'AbortError') toast('N-a mers: ' + msg, 3500); }
      else { m.err = msg; m.text = ''; }
    }
  }
  clearTimeout(showT); delete m.hold; delete m.rec;
  if(um){ um.seen = true; um.seenAt = um.seenAt || Date.now(); }
  m.alts[m.alt] = m.text; delete m.pending;
  if(m._others && !m.err){
    m.am = m.am || {};
    for(const o of m._others){ const t = faraLiniute(stripMood(stripReact(o)).replace(AI_VOICE, '')).trim(); if(t){ m.alts.push(t); m.am[m.alts.length - 1] = {voice:false, cut:''}; } }
  }
  delete m._others; m.ts = (opts.at && !m.err) ? opts.at : Date.now();   // mesajul programat poartă ora promisă
  if(!m.err && m._stk){ ch.msgs.push({id:uid(), role:'ai', sticker:{k:m._stk.k, l:m._stk.l}, ts:Date.now() + 1}); }
  delete m._stk;
  const joinNm = !m.err && m._join; delete m._join;   // 9.97
  if(!m.err){ m.am = m.am || {}; m.am[m.alt] = {voice:!!m.voice, cut:m.cut || '', re:m.reply || null, eco:!!m.eco}; }
  if(!m.err && vbScan(c, ch)) saveChars();   // 17.68: promisiunea din mesajul abia scris
  busy = null; live = null;
  if(!m.err && !(chat === ch && !$('#vChat').hidden)) c.unread = (c.unread || 0) + 1;
  if(chat === ch){ setBusyUI(false); renderMsgs(); if(!m.err && navigator.vibrate && !document.hidden) try{ navigator.vibrate(12); }catch(e){jErr(e,'reply');} }   // 10.6 (C): întâi pe ecran, apoi în memorie
  else if(!busy && chat) setBusyUI(false);
  await saveChat(c, ch);
  if(!$('#vHome').hidden) renderHome();
  if(ch.dead) return;
  if(joinNm) setTimeout(() => guestJoin(c, ch, joinNm, m).catch(e => jErr(e,'reply')), S.typeReal === 'off' ? 50 : 1500 + Math.random() * 2500);   // 9.97 (3)
  if(!m.err){
    summarizeIfNeeded(c, ch); epStep(c, ch).catch(e => jErr(e,'epStep'));   // 17.36
    ch.factCount = (ch.factCount || 0) + 1;
    if(ch.factCount >= 6){ ch.factCount = 0; bgAnalyze(c, ch); }   // 8.17: fapte + relație într-un singur apel
    // 9.39: cererile directe de fotografie din chat declanșează imaginea chiar dacă personajul a răspuns doar în text.
    // Nu depinde de faptul că personajul a promis explicit o poză în replică.
    const directPhotoRequest = canRequestPhoto(c) && !!photoFresh(ch, m), paused = photosPaused(ch);   // 17.74
    const vidReq = vidReady() && canRequestPhoto(c) && !duoOn(c) ? clipRequest(ch, m) : '';   // 13.5: „trimite-mi un video”
    if(vidReq || (ch.nextVid && ch.nextVid.mid === m.id && (S.vid === 'on' || vidReq))){
      ch.sinceImg = 0; if(!(ch.nextVid && ch.nextVid.mid === m.id)) ch.nextVid = {mid:m.id, motion:''};
      setTimeout(() => { if(chat === ch && !busy) askVideo(!vidReq, {useShot:ch.nextShot?.mid === m.id, request:vidReq, clip:clipAsk(c, ch, m, vidReq)}); }, 250);
    }
    else if(directPhotoRequest){
      // Cererea explicită are prioritate și nu este clasificată ca fotografie spontană.
      ch.sinceImg = 0;
      setTimeout(() => { if(chat === ch && !busy) askPhoto(false); }, 250);   // 17.13: 900 → 250 ms
    }
    else if(paused){ if(ch.nextShot?.mid === m.id) delete ch.nextShot; }
    else if(canAutoPhoto(c) && photoSaid(ch, m)){
      ch.sinceImg = 0;
      setTimeout(() => { if(chat === ch && !busy) askPhoto(true); }, 250);
    }
    else if(canAutoPhoto(c) && S.spont !== 'off' && !m.pro){
      ch.sinceImg = (ch.sinceImg || 0) + 1;
      if(ch.sinceImg >= (S.spont === 'des' ? 4 : 8) && Math.random() < .6){
        ch.sinceImg = 0;
        setTimeout(() => { if(chat === ch && !busy) askPhoto(true); }, 1500);
      }
    }
    pushPro(c, ch);   // 8.6: notificarea „îți scrie primul” se mută la PRO_H ore după ultimul mesaj
    if(chat === ch && S.voice === 'auto' && !m.voice) say(m.text, m);
    if(chat === ch && S.sugg === 'auto') suggest();
  }
}

/* sugestii de răspuns (ca în Botify) */
let suggAbort = null;
async function suggest(){
  if(busy || !aiReady() || !cur) return;
  const c = cur, ch = chat, box = $('#sugg');
  if(suggAbort) suggAbort.abort();
  suggAbort = new AbortController();
  box.innerHTML = '<span class="spin"></span>';
  const u = S.userName.trim() || 'utilizatorul';
  const recent = ch.msgs.slice(-10).filter(x => x.text && !x.err).map(x => spk(x, u, c.name) + ': ' + x.text).join('\n');
  try{
    const out = await stream('Ajuți un utilizator să continue o conversație. Scrii în română corectă, cu diacritice.', [{role:'user', text:
      `Personaj: ${c.name}${c.tag ? ' (' + c.tag + ')' : ''}.\n\nUltimele mesaje:\n${recent || '(început)'}\n\nPropune 3 replici scurte (max 14 cuvinte fiecare) pe care ${u} i le-ar putea scrie acum lui ${c.name}, ca ${u}, la persoana I. Variază: una curioasă, una jucăușă, una cu o acțiune între *asteriscuri*. Răspunde STRICT cu un array JSON de 3 texte.`}],
      {max:300, signal:suggAbort.signal, cid:c.id, aux:true});
    const a = out.indexOf('['), b = out.lastIndexOf(']');
    const arr = JSON.parse(out.slice(a, b + 1)).map(x => faraLiniute(String(x).trim())).filter(Boolean).slice(0, 3);
    if(chat !== ch || busy) return;
    box.innerHTML = arr.map((x, k) => `<button type="button" data-s="${k}">${fmt(x)}</button>`).join('');
    box.querySelectorAll('button').forEach(bt => bt.onclick = () => { $('#inp').value = arr[+bt.dataset.s]; autoSize(); updateComposer(); box.innerHTML = ''; $('#inp').focus(); });
  }catch(e){ if(e.name !== 'AbortError'){ box.innerHTML = ''; toast('Sugestiile n-au mers: ' + e.message, 3500); } }
}

/* memorie: fapte despre utilizator, per personaj */
// 17.22: ce știe deja, pentru analiză: cele fixate și recente + cele legate de conversație (nu toată lista, ca să nu crească costul)
function knownFacts(c, about){
  const M = window.TaifasMemory, a = M.top(c, 26), has = new Set(a.map(f => f.t));
  return [...a, ...M.facts(c, about, [], t => has.has(t), 24)].map(f => '- ' + f.t).join('\n') || '(nimic)';
}
async function extractFacts(c, ch){
  if(!aiReady()) return 0;
  const u = S.userName.trim() || 'utilizatorul';
  const recent = ch.msgs.slice(-14).filter(x => x.text && !x.err).map(x => spk(x, u, c.name) + ': ' + x.text).join('\n');
  if(!recent) return 0;
  const known = knownFacts(c, recent);
  try{
    const out = await stream('Extragi informații factuale dintr-o conversație. Scrii în română, scurt.', [{role:'user', text:
      `Ce știe deja ${c.name} despre ${u}:\n${known}\n\nConversația recentă:\n${recent}\n\nScrie lucruri NOI, de patru feluri:
- "fapt": ceva durabil despre ${u}, spus de ${u} însuși (nume, job, oraș, familie, gusturi, lucruri importante povestite);
- "urmează": ceva ce urmează să i se întâmple lui ${u} și despre care merită întrebat mai târziu (un interviu mâine, o discuție cu șeful, un drum, o programare), cu momentul, dacă l-a spus;
- "glumă": o glumă internă, o poreclă sau o expresie care s-a născut între ${c.name} și ${u} și care poate fi reluată;
- "limbaj": un cuvânt, o expresie, un fel de a spune sau o poreclă care ține de felul în care vorbește ${u} sau de limbajul lor (cum îi spune el ei, o expresie pe care o tot folosește), scrisă exact, între ghilimele, și pe scurt cum o folosește.
Fără ce se știe deja, fără ce face doar în scenă, fără presupuneri. Fiecare: o propoziție scurtă, max 14 cuvinte.
Dacă un "fapt" nou arată că unul deja știut NU mai e valabil (s-a mutat, și-a schimbat jobul, s-au despărțit…), pune și "vechi": textul exact al faptului știut pe care îl înlocuiește. Altfel nu pune "vechi".
La fiecare pune și "leg": 4-8 cuvinte simple cu care ar putea reveni vorba și care nu apar în "t" (sinonime, domeniul, locul).
Răspunde STRICT cu un array JSON (poate fi gol []): [{"t":"…","tip":"fapt|urmează|glumă|limbaj","leg":"…"}]`}], {max:800, cid:c.id, aux:true});
    const a = out.indexOf('['), b = out.lastIndexOf(']');
    const arr = JSON.parse(out.slice(a, b + 1)).map(x => typeof x === 'string' ? {t:x} : {t:x && x.t, g:x && typeof x.leg === 'string' ? x.leg : '', old:x && typeof x.vechi === 'string' ? x.vechi : '', k:x && /urm/i.test(x.tip || '') ? 'urm' : x && /gl/i.test(x.tip || '') ? 'gluma' : x && /lim/i.test(x.tip || '') ? 'lex' : ''})
      .map(x => ({...x, t:faraLiniute(String(x.t || '').trim())})).filter(x => x.t).slice(0, 5);
    if(!arr.length) return 0;
    const added = window.TaifasMemory.add(c, arr);   // 17.22: fără limita de 40
    await saveChars();
    return added;
  }catch(e){jErr(e,'extractFacts'); return 0; }
}

/* fire de conversație */
function threadsSheet(){
  const c = cur, ts = [...threadsOf(c)].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  openSheet(`<h4>🧵 Conversațiile cu ${esc(c.name)}</h4>` + ts.map(t => `<div class="thr">
      <button class="opt" data-t="${esc(t.id)}"><i>${t.id === c.thread ? '●' : '○'}</i><span>${esc(t.title)}<small>${esc(t.last || 'goală')}</small></span></button>
      <button class="ib" data-ren="${esc(t.id)}" aria-label="Redenumește">✏️</button>
      ${ts.length > 1 ? `<button class="ib" data-del="${esc(t.id)}" aria-label="Șterge">🗑️</button>` : ''}</div>`).join('') +
    `<div class="pad btns"><button class="btn pri" id="thNew">＋ Conversație nouă</button></div>`);
  const sh = $('.sheet');
  sh.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { closeSheet(); if(b.dataset.t !== c.thread) openChat(c.id, false, b.dataset.t); });
  sh.querySelectorAll('[data-ren]').forEach(b => b.onclick = () => renameThread(b.dataset.ren));
  sh.querySelectorAll('[data-del]').forEach(b => b.onclick = () => deleteThread(b.dataset.del));
  $('#thNew').onclick = () => { closeSheet(); newThread(); };
}
async function newThread(){
  const c = cur, ts = threadsOf(c);
  const t = {id:uid(), title:'Conversația ' + (ts.length + 1), lastAt:Date.now(), last:''};
  ts.push(t); c.thread = t.id;
  const ch = newChat(); ch.tid = t.id; if(c.greet) ch.msgs.push(greetMsg(c));
  await saveChat(c, ch);
  openChat(c.id, false, t.id);
  toast('Conversație nouă. Celelalte rămân în 🧵.');
}
function renameThread(tid){
  const t = threadsOf(cur).find(x => x.id === tid); if(!t) return;
  openSheet(`<h4>Redenumește</h4><div class="pad"><input id="shTxt" value="${esc(t.title)}" maxlength="40">
    <div class="btns"><button class="btn" data-close>Renunță</button><button class="btn pri" id="shOk">Salvează</button></div></div>`);
  $('#shOk').onclick = async () => { const v = $('#shTxt').value.trim(); if(v){ t.title = v; await saveChars(); } closeSheet(); $('#chTag').textContent = tagLine(cur); };
}
function deleteThread(tid){
  const c = cur, t = threadsOf(c).find(x => x.id === tid); if(!t) return;
  confirmSheet(`Ștergi „${t.title}"? Mesajele și pozele din ea dispar.`, 'Șterge', async () => {
    if(busy && live && live.c === c && (live.ch.tid || 'main') === tid){ live.ch.dead = true; busy.abort(); }
    if(chat && (chat.tid || 'main') === tid && cur === c) chat.dead = true;
    const ch = await DB.get(chatKey(c.id, tid));
    if(ch) for(const m of ch.msgs) await purgeMsg(m, c);
    await chatDrop(chatKey(c.id, tid));
    c.threads = c.threads.filter(x => x.id !== tid);
    const next = [...c.threads].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))[0];
    c.thread = next.id; c.last = next.last; c.lastAt = next.lastAt;
    await saveChars();
    openChat(c.id, false, next.id);
  });
}
async function allChats(c){
  const out = [];
  for(const t of threadsOf(c)){ const ch = await DB.get(chatKey(c.id, t.id)); if(ch) out.push(ch); }
  return out;
}

/* consum */
// 17.32: prețurile stau în app-modele.js (priceFor)
const imgPrice = () => rwPer();   // media costului real întors de Runware
let usageQ = Promise.resolve();
function noteRewrite(why, det){
  usageQ = usageQ.then(async () => {
    const u = await DB.get('usage') || {months:{}, chars:{}}, mo = new Date().toISOString().slice(0, 7);
    const M = u.months[mo] = u.months[mo] || {txt:0, img:0, n:0};
    M.rw = M.rw || {}; M.rw[why] = (M.rw[why] || 0) + 1;
    if(det && /^altele/.test(why)){ M.rwd = (M.rwd || []).concat({...det, ts:Date.now()}).slice(-8); }   // 9.80: detaliile rescrierilor rămase fără cauză
    await DB.set('usage', u);
  }).catch(e => jErr(e,'noteRewrite'));
}
// 9.17: sumele deja înregistrate pentru sarcinile pe Haiku 5.5 (fundal, plan și verificare poze) erau de 10× prea mari: le corectăm o dată
async function fixHaikuUsage(){
  if((S.hfix || 0) >= 1) return;
  const aux = String(S.auxModel || AUX_DEF).toLowerCase();
  if(S.aux !== 'off' && /haiku-5-5/.test(aux) && !/haiku/.test(String(S.model || '').toLowerCase())){
    usageQ = usageQ.then(async () => {
      const u = await DB.get('usage'); if(!u || !u.months) return;
      for(const M of Object.values(u.months)){
        if(!M.by || M.hfix) continue;
        let cut = 0;
        for(const k of ['fundal', 'pozeai']) if(M.by[k] > 0){ const d = M.by[k] * .9; M.by[k] -= d; cut += d; }
        M.txt = Math.max(0, (M.txt || 0) - cut); M.hfix = 1;
      }
      await DB.set('usage', u);
    }).catch(e => jErr(e,'fixHaikuUsage'));
    await usageQ;
  }
  S.hfix = 1; saveSettings();
}
function addUsage(cid, usd, kind, tok, tag){
  tag = tag || (kind === 'img' ? 'poze' : kind === 'voc' ? 'voce' : 'chat');
  usageQ = usageQ.then(async () => {
    const u = await DB.get('usage') || {months:{}, chars:{}};
    const mo = new Date().toISOString().slice(0, 7);
    const M = u.months[mo] = u.months[mo] || {txt:0, img:0, n:0};
    M.by = M.by || {}; M.by[tag] = (M.by[tag] || 0) + usd;   // 8.17: pe ce se duc banii
    if(kind === 'img'){ M.img += usd; M.n++; } else if(kind === 'voc'){ M.voc = (M.voc || 0) + usd; M.vn = (M.vn || 0) + 1; } else M.txt += usd;
    if(tok){ for(const k of ['inp', 'cw', 'cr', 'out', 'saved']) M[k] = (M[k] || 0) + (tok[k] || 0); M.calls = (M.calls || 0) + 1; if(tok.main) M.mcalls = (M.mcalls || 0) + 1; if(tok.eco){ M.eco = (M.eco || 0) + 1; M.ecoUsd = (M.ecoUsd || 0) + usd; }
      M.tk = M.tk || {}; const T = M.tk[tag] = M.tk[tag] || {inp:0, cw:0, cr:0, out:0, n:0}; for(const k of ['inp', 'cw', 'cr', 'out']) T[k] += tok[k] || 0; T.n++;
      if(tok.uc){ T.uc = T.uc || {}; const U = T.uc[tok.uc] = T.uc[tok.uc] || {inp:0, n:0}; U.inp += tok.inp || 0; U.n++; } }   // 9.95
    if(tok && tok.mdl) usageModel(u, M, usd, tok, tag); usageDay(u, usd, kind);   // 17.32
    if(cid) u.chars[cid] = (u.chars[cid] || 0) + usd;
    await DB.set('usage', u);
  }).catch(e => jErr(e,'addUsage'));
}
function recordTokens(cid, usage, model, tag, mult = 1, turn, uc = ''){
  if(!usage) return;
  model = model || S.model;
  const [pin, pout] = priceFor(model);
  const inp = usage.input_tokens || usage.prompt_tokens || 0, out = usage.output_tokens || usage.completion_tokens || 0;
  const cw = usage.cache_creation_input_tokens || 0, cr = usage.cache_read_input_tokens || 0;
  const cw1h = usage.cache_creation ? (usage.cache_creation.ephemeral_1h_input_tokens || 0) : 0, cw5 = cw - cw1h;
  const rd = cacheRd(model);   // prețul citirii din cache diferă pe model
  const usd = (inp * pin + cw5 * pin * 1.25 + cw1h * pin * 2 + cr * pin * rd + out * pout) / 1e6 * mult;
  addUsage(cid, usd, 'txt', {inp, cw, cr, out, saved: cr * pin * (1 - rd) / 1e6 * mult, main: model === modelFor(false) || !!turn, eco: !!turn && model !== modelFor(false), uc, mdl:mdlId(model), think:usage.output_tokens_details?.thinking_tokens || 0}, tag);   // 9.95: uc = de unde vine intrarea fără cache
}
const usd = v => '$' + (v < 10 ? v.toFixed(3) : v.toFixed(2));
