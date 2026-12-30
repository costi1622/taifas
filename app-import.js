/* Taifas 17.50 — un singur personaj nou, din JSON.
   Aceeași creare ca la importul din Bloc (TaifasCatalogUI.communityImport), dar pentru o singură fișă și cu mai multe forme acceptate:
   catalogul tău (version + characters), un singur obiect, o listă, cardul Taifas, cardul „chara_card”. Se citește în telefon, fără AI.
   Nimic nu se pierde în tăcere: câmpurile necunoscute cu text intră la finalul fișei, iar ce nu se poate folosi se spune. */
const FISA_KEYS = {
  name:['name', 'nume', 'numecomplet', 'fullname', 'charname', 'charactername', 'displayname', 'numepersonaj'],
  age:['age', 'varsta', 'ani'],
  persona:['masterprompt', 'mastercharacterprompt', 'charactermasterprompt', 'characterprompt', 'promptmaster', 'promptcaracter', 'promptpersonaj', 'persona', 'fisacompleta'],
  tag:['tag', 'tagline', 'eticheta', 'pescurt', 'descrierescurta', 'shortdescription', 'subtitle', 'subtitlu'],
  aspect:['aspect', 'aspectfizic', 'appearance', 'physicalappearance', 'physicaldescription', 'infatisare', 'descrierefizica'],
  look:['look', 'visualprompt', 'imageprompt', 'photoprompt', 'promptimagine', 'promptvizual', 'promptpoza', 'promptfoto', 'appearanceprompt'],
  speech:['speech', 'speechstyle', 'speakingstyle', 'stilconversational', 'stildevorbire', 'stilvorbire', 'feluldeavorbi', 'conversationstyle'],
  greet:['greet', 'greeting', 'firstmes', 'firstmessage', 'primareplica', 'primulmesaj', 'salut', 'openingmessage'],
  outfitLock:['outfitlock', 'fixedoutfit', 'tinutafixa'],
  elVoice:['elvoice', 'elevenlabsvoice', 'elevenlabsvoiceid', 'voiceid'],
  photo:['photo', 'img', 'image', 'poza', 'foto', 'fotografie', 'avatar', 'portrait', 'portret', 'profilephoto', 'profileimage', 'profilepicture', 'picture', 'pozadeprofil', 'imagine'],
  desc:['desc', 'description', 'descriere']
};
const FISA_SKIP = new Set(['id', 'uid', 'status', 'version', 'versiune', 'schema', 'schemaversion', 'spec', 'specversion', 'format', 'app', 'date', 'created', 'createdat', 'updated', 'updatedat', 'revision', 'catalogid', 'collection', 'variantof', 'proposedfields', 'gallery', 'creator', 'characterversion', 'extensions', 'aiportrait', 'stil', 'accent', 'bg']);
const FISA_MAX = {name:40, tag:200, persona:100000, aspect:12000, look:4000, speech:3000, greet:4000, outfitLock:500};
const FISA_NAME = {persona:'Fișa personajului', greet:'Prima replică', speech:'Stilul de vorbire', aspect:'Aspectul', look:'Descrierea pentru poze', tag:'Descrierea scurtă', outfitLock:'Ținuta fixă', elVoice:'Vocea ElevenLabs'};
const fisaObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const fisaKey = k => String(k).normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
const fisaField = k => { const f = fisaKey(k); return Object.keys(FISA_KEYS).find(x => FISA_KEYS[x].includes(f)) || ''; };
const fisaLabel = k => { const t = String(k).replace(/([a-zăâîșț])([A-ZĂÂÎȘȚ])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

/* textul → obiect; ce vine dintr-un chat AI are des ``` în jur, rânduri rupte în ghilimele sau virgule în plus */
function fisaRead(text){
  const t = String(text || '').replace(/^\uFEFF/, '').trim(); if(!t) throw Error('Nu e niciun text de citit.');
  const strict = s => { try{ return JSON.parse(s); }catch(_){ return undefined; } };   // nereușita e normală: se încearcă altfel
  const clean = t.replace(/^[^{[]*```(?:json)?\s*/i, '').replace(/\s*```[^}\]]*$/, ''), a = clean.search(/[{[]/), body = a < 0 ? '' : clean.slice(a, Math.max(clean.lastIndexOf('}'), clean.lastIndexOf(']')) + 1);
  let j = strict(t) ?? strict(clean) ?? (body ? strict(body) : undefined), fixed = false;
  if(j === undefined && a >= 0){ j = strict(repairJSON(clean.slice(a))); fixed = j !== undefined; }
  if(j === undefined) throw Error(a < 0 ? 'Textul nu conține o fișă JSON.' : 'JSON-ul are o greșeală și nu îl pot citi. Verifică ghilimelele și virgulele sau exportă-l din nou.');
  return {j, fixed};
}
/* obiectul → fișele din el */
function fisaRows(j){
  if(Array.isArray(j)) return j.filter(fisaObj);
  if(!fisaObj(j)) return [];
  for(const k of ['characters', 'personaje', 'chars']) if(Array.isArray(j[k])) return j[k].filter(fisaObj);
  if(!Object.keys(j).some(k => fisaField(k) === 'name')) for(const k of ['character', 'personaj', 'char', 'data', 'fisa']) if(fisaObj(j[k])) return [j[k]];
  if(/^chara_card/.test(String(j.spec || '')) && fisaObj(j.data)) return [j.data];
  return [j];
}
const fisaFill = (t, name) => String(t).replace(/\{\{\s*char\s*\}\}/gi, () => name).replace(/\{\{\s*user\s*\}\}/gi, () => 'utilizatorul').trim();
function fisaText(v, deep = 0){   // orice valoare → text citibil
  if(v == null || v === '' || deep > 5) return ''; if(typeof v === 'boolean') return v ? 'da' : 'nu'; if(typeof v !== 'object') return String(v).trim();
  if(Array.isArray(v)){ const L = v.map(x => fisaText(x, deep + 1)).filter(Boolean); return v.some(x => x && typeof x === 'object') || L.some(x => x.length > 60) ? L.map(x => '- ' + x.replace(/\n/g, '\n  ')).join('\n') : L.join(', '); }
  return Object.entries(v).map(([k, x]) => { const t = fisaText(x, deep + 1); return t ? fisaLabel(k) + ':' + (t.includes('\n') ? '\n' : ' ') + t : ''; }).filter(Boolean).join('\n');
}
const fisaPicture = t => /\b(photo|photograph\w*|portrait of|bokeh|dslr|photoreal\w*|hyperreal\w*|\d{2,3}\s?mm|8k|fotografie realist\w*)\b/i.test(t);
/* o fișă brută → câmpurile Taifas; notes = ce trebuie să știe el */
function fisaMap(raw){
  const v = {}, notes = [], rest = [], used = new Map(); let photoRaw = null;
  const take = (k, x, deep) => {
    const f = fisaField(k); if(!f || x == null || x === '') return false;
    if(f === 'photo'){ if(photoRaw != null || (typeof x !== 'string' && !(fisaObj(x) && typeof (x.data || x.img || x.src || x.url) === 'string'))) return false; photoRaw = x; return true; }
    if(f === 'age'){ if(v.age != null || typeof x === 'object') return false; v.age = x; return true; }
    if(f === 'name' && (typeof x !== 'string' || deep && v.name)) return false;
    const t = fisaText(x); if(!t) return true;
    if(used.has(f)){ if(v[f] === t) return true; if(f === 'persona'){ rest.push([k, x]); return true; } return false; }
    used.set(f, k); v[f] = t; return true;
  };
  const top = Object.entries(raw).filter(([k]) => !FISA_SKIP.has(fisaKey(k)));
  // întâi câmpurile de la primul nivel, apoi cele din grupuri („identitate”: {nume, vârstă…})
  const left = top.filter(([k, x]) => fisaObj(x) && fisaField(k) !== 'photo' ? true : !take(k, x, 0));
  for(const [k, x] of left){
    if(fisaObj(x)){ const f = fisaField(k); if(f && f !== 'name' && f !== 'age' && f !== 'desc' && take(k, x, 0)) continue;
      const own = Object.entries(x).filter(([kk, y]) => !(['name', 'age', 'greet', 'speech', 'aspect', 'look', 'photo', 'tag'].includes(fisaField(kk)) && take(kk, y, 1))); if(own.length) rest.push([k, Object.fromEntries(own)]); }
    else rest.push([k, x]);
  }
  v.name = String(v.name || '').replace(/\s+/g, ' ').trim(); const name = v.name;
  // „prompt” simplu: descriere de imagine sau fișă, după cum sună
  const pi = rest.findIndex(([k, x]) => fisaKey(k) === 'prompt' && typeof x === 'string');
  if(pi >= 0){ const t = rest[pi][1].trim(), pic = fisaPicture(t); if(pic && !v.look){ v.look = t; rest.splice(pi, 1); } else if(!pic && !v.persona){ v.persona = t; rest.splice(pi, 1); } }
  // descrierea: scurtă = eticheta; lungă = în fișă (ca la importul din Bloc)
  if(v.desc){ const d = v.desc; if(!v.tag) v.tag = d.length <= FISA_MAX.tag ? d : d.slice(0, FISA_MAX.tag - 1).replace(/\s+\S*$/, '') + '…'; if(!v.persona && !rest.length) v.persona = d; else if(d.length > FISA_MAX.tag) rest.unshift(['Descriere', d]); delete v.desc; }
  const extra = rest.map(([k, x]) => { const t = fisaText(x); return t ? {k:fisaLabel(k), t:fisaLabel(k) + ':' + (t.includes('\n') ? '\n' : ' ') + t} : null; }).filter(Boolean);
  if(extra.length){ const add = extra.map(x => x.t).join('\n\n'), full = v.persona ? v.persona + '\n\nAlte detalii din fișă\n' + add : add;
    if(full.length <= FISA_MAX.persona) v.persona = full; else notes.push('Nu au mai încăput: ' + extra.map(x => x.k).join(', ') + '.'); }
  for(const [k, n] of Object.entries(FISA_MAX)) if(v[k]){ v[k] = fisaFill(v[k], name); if(k !== 'name' && k !== 'tag' && v[k].length > n){ notes.push(`${FISA_NAME[k]}: ${nrText(v[k].length)} de caractere, am păstrat primele ${nrText(n)}.`); v[k] = v[k].slice(0, n).trim(); } }
  if(v.name.length > FISA_MAX.name){ v.name = v.name.slice(0, FISA_MAX.name).trim(); notes.push('Numele era prea lung și l-am scurtat.'); }
  if(v.tag && v.tag.length > FISA_MAX.tag) v.tag = v.tag.slice(0, FISA_MAX.tag - 1).replace(/\s+\S*$/, '') + '…';
  if(v.elVoice && !/^[A-Za-z0-9_-]{1,100}$/.test(v.elVoice)){ notes.push('Vocea nu e un ID ElevenLabs, deci nu am pus-o.'); delete v.elVoice; }
  if(v.age != null){ const m = typeof v.age === 'number' && v.age % 1 === 0 ? [0, v.age] : String(v.age).trim().match(/^~?\s*(\d{1,3})(?:[.,]0+)?\s*(?:(?:de\s+)?ani|yo|y|years?(?: old)?)?\.?$/i), n = m ? +m[1] : NaN;
    if(n >= 1 && n <= 130) v.age = n; else { notes.push(`Vârsta „${String(typeof v.age === 'object' ? '' : v.age).slice(0, 30)}” nu e un număr. Scrie-o mai jos.`); delete v.age; } }
  return {v, notes, photoRaw, extra:extra.map(x => x.k)};
}
const nrText = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
async function fisaPhoto(x){   // → {blob} | {why}
  if(x == null) return {};
  const type0 = fisaObj(x) ? String(x.type || x.mime || '') : '', s = String(fisaObj(x) ? x.data || x.img || x.src || x.url : x).trim(); if(!s || s === 'none') return {};
  if(/^https?:/i.test(s)) return {why:'Poza din fișier e un link, nu o imagine. Alege poza din telefon.'};
  const m = /^data:(image\/[\w.+-]+);base64,([\s\S]+)$/i.exec(s), b64 = (m ? m[2] : s).replace(/\s+/g, ''); if(!m && (b64.length < 200 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64))) return {why:'Poza din fișier e doar un nume de fișier. Alege poza din telefon.'};
  try{ const raw = b64ToBlob(b64, m ? m[1] : /^image\//.test(type0) ? type0 : 'image/jpeg'), d = await imgDims(raw); if(!d || !d.W) throw Error('gol');
    return {blob:raw.size <= 6e6 && Math.max(d.W, d.H) <= 3000 && /jpe?g|png|webp/.test(raw.type) ? raw : await toJpeg(raw, 2048, .92)}; }
  catch(e){ jErr(e, 'fisaPhoto'); return {why:'Poza din fișier e stricată. Alege poza din telefon.'}; }
}

/* ── fereastra ── */
const FISA_MODEL = {nume:'', varsta:30, descriere:'o frază care apare pe card', masterPrompt:'Fișa completă: identitate, biografie, personalitate, relații, comportament.', stilDeVorbire:'accent, vocabular, ritm, ton', primaReplica:'primul mesaj pe care ți-l scrie', aspect:'păr, ochi, constituție, stil de îmbrăcare'};
let fisaNow = null;   // {rows, i, v, notes, extra, blob, dup, mode, fixed, file}
function fisaOpen(){
  fisaNow = null;
  openSheet(`<h4>Personaj din JSON</h4><div class="pad fisa" id="fisaBox">
    <p class="hint">Numele, vârsta, fișa, prima replică și poza se completează singure. Fără cost.</p>
    <button type="button" class="btn pri" id="fisaPick">Alege fișierul JSON</button><input type="file" id="fisaFile" accept=".json,.txt,application/json,text/plain" hidden>
    <label for="fisaPaste">Sau lipește textul</label><textarea id="fisaPaste" rows="6" spellcheck="false" placeholder='{"nume":"…", "varsta":30, "masterPrompt":"…"}'></textarea>
    <p class="fisa-err" id="fisaErr" role="alert" hidden></p>
    <div class="btns"><button type="button" class="btn" id="fisaGo" disabled>Citește textul</button><button type="button" class="btn sm" id="fisaModel">Copiază un model</button></div>
    <p class="hint">Merge și un catalog ca la Bloc: alegi personajul dorit din el.</p></div>`);
  $('#fisaPick').onclick = () => $('#fisaFile').click();
  $('#fisaFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if(f) fisaFile(f); };
  $('#fisaPaste').oninput = e => { $('#fisaGo').disabled = !e.target.value.trim(); $('#fisaErr').hidden = true; };
  $('#fisaGo').onclick = () => fisaTake($('#fisaPaste').value);
  $('#fisaModel').onclick = async () => { try{ await navigator.clipboard.writeText(JSON.stringify(FISA_MODEL, null, 2)); toast('Modelul e copiat. Îl completezi tu sau un AI, apoi îl lipești aici.', 4500); }catch(e){ jErr(e, 'fisaModel'); $('#fisaPaste').value = JSON.stringify(FISA_MODEL, null, 2); $('#fisaPaste').oninput({target:$('#fisaPaste')}); } };
}
// spre profil: din editor, Înapoi duce de unde ai venit, nu la o fișă goală
function fisaDone(id){ const inEd = !$('#vEdit').hidden; if(inEd){ edLeaveOK = true; history.replaceState({v:'vProf'}, ''); } charProfile(id, !inEd); }
function fisaErr(t){ const p = $('#fisaErr'); if(!p){ toast(t, 5000); return; } p.textContent = t; p.hidden = false; p.scrollIntoView({block:'nearest'}); }
async function fisaFile(file){
  if(file.size > 64 * 1024 * 1024){ fisaErr('Fișierul are peste 64 MB.'); return; }
  let t = ''; try{ t = await file.text(); }catch(e){ jErr(e, 'fisaFile'); fisaErr('Nu pot citi fișierul.'); return; }
  await fisaTake(t, file);
}
async function fisaTake(text, file){
  try{
    const {j, fixed} = fisaRead(text);
    if(fisaObj(j) && j.app === 'taifas-card'){ closeSheet(); await importCard(file || new File([JSON.stringify(j)], 'card.json')); return; }   // cardul Taifas are tot ce trebuie
    const rows = fisaRows(j).map(raw => ({raw, ...fisaMap(raw)})).filter(r => r.v.name);
    if(!rows.length) throw Error('Nu găsesc numele personajului. Pune un câmp „nume” sau „name”.');
    fisaNow = {rows, fixed, cat:fisaObj(j) && TaifasCatalog.isInteractiveCatalog(j) ? 'taifas-catalog-interactiv' : fisaObj(j) && TaifasCatalog.isManifest(j) && typeof j.catalogId === 'string' ? j.catalogId : ''};
    if(!$('#fisaBox')){ openSheet('<h4>Personaj din JSON</h4><div class="pad fisa" id="fisaBox"></div>'); }
    if(rows.length === 1) await fisaChoose(0); else fisaList();
  }catch(e){ fisaErr(e.message || 'Nu pot citi fișa.'); }
}
function fisaList(){
  const N = fisaNow, has = r => chars.some(c => fisaSame(c.name, r.v.name));
  $('#fisaBox').innerHTML = `<p>${N.rows.length} personaje în fișier. Pe care îl adaugi?</p><input id="fisaQ" type="search" placeholder="Caută după nume" ${N.rows.length < 9 ? 'hidden' : ''}>
    <div class="fisa-list">${N.rows.map((r, i) => `<button type="button" class="opt" data-fisa="${i}"><b>${esc(r.v.name)}</b><small>${esc([r.v.age ? r.v.age + ' ani' : '', r.v.tag || '', has(r) ? 'există deja' : ''].filter(Boolean).join(' · ').slice(0, 110))}</small></button>`).join('')}</div>
    <p class="hint">Ca să le iei pe toate deodată, folosește importul din Viața la Bloc → Locatari.</p>`;
  $('#fisaQ').oninput = e => { const q = pnorm(e.target.value); $$('[data-fisa]').forEach(b => b.hidden = !!q && !pnorm(b.textContent).includes(q)); };
  $$('[data-fisa]').forEach(b => b.onclick = () => fisaChoose(+b.dataset.fisa));
}
const fisaSame = (a, b) => { const n = t => String(t || '').normalize('NFC').trim().toLocaleLowerCase('ro'); return n(a) === n(b); };
async function fisaChoose(i){
  const N = fisaNow, r = N.rows[i]; if(!r) return;
  const p = await fisaPhoto(r.photoRaw); if(fisaNow !== N) return;
  const same = chars.filter(c => fisaSame(c.name, r.v.name));
  Object.assign(N, {i, v:{...r.v}, notes:[...r.notes, ...(p.why ? [p.why] : [])], extra:r.extra, blob:p.blob || null, dup:same.length === 1 ? same[0] : null, taken:same.length > 0, mode:same.length === 1 ? 'upd' : 'new'});
  if(N.fixed) N.notes.unshift('JSON-ul avea greșeli de scriere și l-am reparat. Verifică fișa înainte să adaugi.');
  fisaDraw();
}
let fisaUrl = '';
function fisaDraw(){
  const N = fisaNow, v = N.v, box = $('#fisaBox'); if(!box) return;
  if(fisaUrl) URL.revokeObjectURL(fisaUrl); fisaUrl = N.blob ? URL.createObjectURL(N.blob) : '';
  const upd = N.mode === 'upd' && N.dup, rows = ['persona', 'greet', 'speech', 'aspect', 'look', 'tag', 'outfitLock', 'elVoice'], miss = ['persona', 'greet', 'speech', 'aspect'].filter(k => !v[k]);
  const canRef = N.blob && S.imgProv === 'runware' && rwReady() && S.idSheet !== 'off';
  box.innerHTML = `<div class="fisa-head"><button type="button" class="fisa-ph" id="fisaPh" aria-label="${N.blob ? 'Schimbă poza' : 'Alege o poză'}">${N.blob ? `<img src="${fisaUrl}" alt="">` : '<span>Alege poza</span>'}</button>
      <div><label for="fisaNume">Nume</label><input id="fisaNume" maxlength="40" value="${esc(v.name)}"><label for="fisaAni">Vârstă</label><input id="fisaAni" type="number" inputmode="numeric" min="1" max="130" value="${v.age || ''}" placeholder="Ani"></div></div><input type="file" id="fisaPhF" accept="image/*" hidden>
    ${N.dup ? `<label>Ai deja un personaj cu numele ăsta</label><div class="seg" id="fisaMod"><button type="button" data-v="upd" class="${upd ? 'on' : ''}">Actualizează-l</button><button type="button" data-v="new" class="${upd ? '' : 'on'}">Fă unul nou</button></div>${upd ? '<p class="hint">Se înlocuiesc doar câmpurile de mai jos. Poza, conversațiile, amintirile și reperele rămân.</p>' : ''}` : ''}
    <div class="fisa-got">${rows.filter(k => v[k]).map(k => `<details><summary><b>${FISA_NAME[k]}</b><small>${nrText(v[k].length)} ${v[k].length === 1 ? 'caracter' : v[k].length % 100 >= 20 || v[k].length % 100 === 0 ? 'de caractere' : 'caractere'}</small></summary><p>${esc(v[k])}</p></details>`).join('')}</div>
    ${miss.length ? `<p class="hint">Lipsesc din fișier: ${esc(miss.map(k => FISA_NAME[k].toLowerCase()).join(', '))}. Le poți completa oricând din editor.</p>` : ''}
    ${N.extra.length ? `<p class="hint">Adăugate la finalul fișei: ${esc(N.extra.join(', '))}.</p>` : ''}
    ${N.notes.map(n => `<p class="fisa-note">${esc(n)}</p>`).join('')}
    ${!upd && canRef ? `<label class="chk"><input id="fisaRef" type="checkbox" ${S.preKit !== 'off' ? 'checked' : ''}> Pregătește și reperele, ca pozele să-i semene (circa $${Math.max(.01, rwPer() * 20).toFixed(2)} la Runware)</label>` : ''}
    <p class="fisa-err" id="fisaErr" role="alert" hidden></p>
    <div class="btns">${upd ? '<button type="button" class="btn pri" id="fisaAdd">Actualizează personajul</button>' : N.blob ? '<button type="button" class="btn pri" id="fisaAdd">Adaugă personajul</button><button type="button" class="btn" id="fisaEd">Deschide în editor</button>'
      : '<button type="button" class="btn pri" id="fisaPh2">Alege o poză din telefon</button><button type="button" class="btn" id="fisaEd">Fă-i portretul în editor</button>'}${N.rows.length > 1 ? '<button type="button" class="btn sm" id="fisaBack">Alt personaj</button>' : ''}</div>`;
  const keep = () => { v.name = $('#fisaNume').value.trim(); const a = $('#fisaAni').value.trim(); if(/^\d{1,3}$/.test(a) && +a >= 1 && +a <= 130) v.age = +a; else delete v.age; };
  $('#fisaNume').onchange = $('#fisaAni').onchange = keep;
  $('#fisaPh').onclick = () => $('#fisaPhF').click(); if($('#fisaPh2')) $('#fisaPh2').onclick = () => $('#fisaPhF').click();
  $('#fisaPhF').onchange = async e => { const f = e.target.files[0]; if(!f) return; keep(); try{ const b = await toJpeg(f, 2048, .92); if(fisaNow !== N) return; N.blob = b; N.notes = N.notes.filter(x => !x.startsWith('Poza din fișier')); fisaDraw(); }catch(x){ jErr(x, 'fisaDraw'); fisaErr('Nu pot citi poza asta. Alege alta.'); } };
  if($('#fisaMod')) $$('#fisaMod button').forEach(b => b.onclick = () => { keep(); N.mode = b.dataset.v; fisaDraw(); });
  if($('#fisaBack')) $('#fisaBack').onclick = fisaList;
  if($('#fisaEd')) $('#fisaEd').onclick = () => { keep(); fisaEditor(N); };
  if($('#fisaAdd')) $('#fisaAdd').onclick = async () => { keep(); if(!v.name){ fisaErr('Pune un nume.'); $('#fisaNume').focus(); return; } if($('#fisaAni').value.trim() && !v.age){ fisaErr('Vârsta trebuie să fie între 1 și 130.'); $('#fisaAni').focus(); return; }
    const b = $('#fisaAdd'), t = b.textContent; b.disabled = true; b.textContent = 'Se salvează…';
    try{ await (upd ? fisaUpdate(N) : fisaCreate(N, !!($('#fisaRef') && $('#fisaRef').checked))); }catch(e){ jErr(e, 'fisaAdd'); b.disabled = false; b.textContent = t; fisaErr('Nu l-am putut salva: ' + String(e.message || e)); } };
}
/* aceeași creare ca la Bloc: personajul și fișa din catalog intră deodată sau deloc */
async function fisaCreate(N, refs){
  const v = N.v, raw = N.rows[N.i].raw; let name = v.name; for(let k = 2; chars.some(c => fisaSame(c.name, name)); k++) name = v.name + ` (${k})`;
  const persona = v.persona || v.tag || `${v.name}${v.age ? ', ' + v.age + ' de ani' : ''}.`, ph = 'catalog-photo:' + uid(), own = typeof raw.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(raw.id) && N.cat && !N.taken;
  const values = {name, persona:persona.slice(0, 20000)}; for(const k of ['tag', 'aspect', 'speech', 'greet', 'look']) if(v[k]) values[k] = v[k]; if(v.age) values.photoAgeManual = v.age;
  const id = own ? raw.id : 'p-' + uid(), cand = {id:N.cat || 'personaj-json', entries:[{id, status:'ready', values, photo:ph, voice:v.elVoice || ''}], photos:new Map([[ph, N.blob]]), prompts:new Set(v.persona ? [id] : [])};
  const [r] = await TaifasCatalogUI.communityImport(cand, new Set([id])), c = r && charById(r.id); if(!c) throw Error('personajul nu apare în listă');
  c.persona = persona; if(v.persona) c.promptSig = TaifasCatalog.promptSig(persona); if(v.age) c.age = v.age; if(v.outfitLock) c.outfitLock = v.outfitLock; c.strictIdentity = true;
  if(refs && sheetOn(c)){ c.referenceSetup = c.photo; delete c.referenceAutoOff; }
  await saveChars(); fisaNow = null; closeSheet(); renderHome(); toast(`${c.name} e în Taifas.`);
  if(refs && c.referenceSetup === c.photo) kitEnsure(c, {gen:true, toast:true, delay:200});
  fisaDone(c.id); return c;
}
async function fisaUpdate(N){
  const c = N.dup && charById(N.dup.id), v = N.v; if(!c) throw Error('personajul nu mai există');
  const old = {}, next = {}; for(const k of ['name', 'persona', 'greet', 'speech', 'aspect', 'look', 'tag', 'outfitLock', 'elVoice']) if(v[k]) next[k] = v[k];
  if(v.age){ next.age = v.age; next.photoAgeManual = v.age; } if(v.persona) next.promptSig = TaifasCatalog.promptSig(v.persona);
  for(const k of Object.keys(next)){ old[k] = Object.hasOwn(c, k) ? c[k] : undefined; c[k] = next[k]; }
  try{ await saveChars(); }catch(e){ for(const k of Object.keys(old)) if(old[k] === undefined) delete c[k]; else c[k] = old[k]; throw e; }
  fisaNow = null; closeSheet(); renderHome(); toast(`Fișa lui ${c.name} e actualizată.`); fisaDone(c.id); return c;
}
/* fără poză sau pentru retuș: aceleași câmpuri, în editor */
async function fisaEditor(N){
  const v = N.v, draft = ed && !ed.id && !$('#vEdit').hidden ? {name:$('#edName').value.trim(), full:!!($('#edName').value.trim() || $('#edPersona').value.trim() || ed.photoBlob)} : null;
  await studioDraftWrites.catch(e => jErr(e, 'fisaEditor')); const saved = draft || await DB.get('studio-draft').then(d => d && {name:String(d.fields?.edName || '').trim(), full:!!(d.fields?.edName || d.fields?.edPersona || d.photo)}).catch(e => (jErr(e, 'fisaEditor'), null));
  const go = async () => {
    closeSheet(); if(ed && !ed.id) ed.restoring = true;   // ciorna veche nu se mai scrie peste cea nouă
    await DB.del('studio-draft').catch(e => jErr(e, 'fisaEditor')); await openEditor(null); if(!ed) return;
    for(const [id, k] of [['edName', 'name'], ['edAge', 'age'], ['edTag', 'tag'], ['edPersona', 'persona'], ['edAspect', 'aspect'], ['edLook', 'look'], ['edSpeech', 'speech'], ['edGreet', 'greet'], ['edOutfit', 'outfitLock'], ['edElVoice', 'elVoice']]) if(v[k] != null) $('#' + id).value = String(v[k]);
    if(N.blob) await onPhotoPicked(N.blob);
    else { edGo(2); studioSource('describe'); $('#edPrompt').value = [v.age ? v.age + ' ani' : '', v.aspect || v.look || ''].filter(Boolean).join(', ').slice(0, 2500); }
    fisaNow = null; storeStudioDraft(); setEdStatus(N.blob ? 'Fișa e completată din JSON. Verifică și salvează.' : 'Fișa e completată din JSON. Mai trebuie portretul.');
  };
  if(saved && saved.full) confirmSheet(`Înlocuiești ciorna ${saved.name ? '„' + saved.name + '”' : 'neterminată'} din editor?`, 'Înlocuiește', go); else await go();
}
