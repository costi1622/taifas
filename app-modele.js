// Taifas — modelele de text: ce știe fiecare, cât costă, cât ai consumat (parte din aplicație; se încarcă după app-pastrare.js)
/* 17.32. Numele modelelor: din pachetul oficial Anthropic (22 dec. 2026). p = [$ intrare, $ ieșire] la 1M tokeni, rd = cât din prețul intrării
   costă citirea din cache. sure:false = preț pe care nu l-am putut confirma la data versiunii (se folosește cel al modelului dinainte, iar tu îl
   poți scrie pe cel real). lv = nivelul familiei, orientativ: nu e un test pe conversațiile tale. think = gândește mereu înainte de răspuns. */
const MODELS = {
  'claude-fable-5-2':{n:'Fable 5.2', lv:5, p:[8, 40], rd:.025, think:true, s:'Cel mai capabil și cel mai scump. Pentru povești lungi, cu multe fire; la mesaje de zi cu zi plătești mult pentru puțin în plus.'},
  'claude-opus-5-6':{n:'Opus 5.6', lv:4, p:[4, 20], rd:.05, sure:false, think:true, s:'Foarte bun la scene complexe, emoție și amănunte ținute minte. Gândește înainte să răspundă, deci e mai lent.'},
  'claude-sonnet-5-6':{n:'Sonnet 5.6', lv:3, p:[2, 10], rd:.05, sure:false, think:true, s:'Echilibrul bun dintre calitate și preț, varianta nouă. Gândește înainte să răspundă.'},
  'claude-opus-5-5':{n:'Opus 5.5', lv:4, p:[4, 20], rd:.05, s:'Scris mai nuanțat decât Sonnet, la preț dublu. Pentru personajele la care ții cel mai mult.'},
  'claude-sonnet-5-5':{n:'Sonnet 5.5', lv:3, p:[2, 10], rd:.05, s:'Echilibrul verificat dintre calitate și preț. Aplicația a fost reglată pe el.'},
  'claude-haiku-5-5':{n:'Haiku 5.5', lv:2, p:[.1, .5], rd:.1, s:'Cel mai rapid și cel mai ieftin. Bun la mesaje simple și la lucrul din fundal; mai plat la scene și emoție.'},
  'claude-sonnet-5':{n:'Sonnet 5', lv:3, old:true, p:[2, 10], rd:.1, s:'Generația dinainte; Sonnet 5.5 costă la fel sau mai puțin.'},
  'claude-opus-5':{n:'Opus 5', lv:4, old:true, p:[5, 25], rd:.1, s:'Generația dinainte; Opus 5.5 e mai ieftin.'}
};
const mdlId = m => String(m || '').trim().toLowerCase().replace(/-20\d{6}$/, '');
const mdlName = m => { const id = mdlId(m), L = (S.mdlList && S.mdlList.L || []).find(x => mdlId(x.id) === id); return MODELS[id]?.n || (L && String(L.name || '').replace(/^Claude\s+/i, '')) || id.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/-(\d+)$/, ' $1').replace(/^./, x => x.toUpperCase()); };
// prețul de listă; pentru un model pe care aplicația nu-l știe: prețul celui mai nou din aceeași familie, marcat ca estimare
function mdlInfo(model){
  const id = mdlId(model), K = MODELS[id]; if(K) return {...K, id, sure:K.sure !== false};
  const old = /opus-4-[5-9]/.test(id) ? [[5, 25], .1] : /sonnet-4/.test(id) ? [[3, 15], .1] : /haiku-4-5/.test(id) ? [[1, 5], .1] : /(?:fable|mythos)-5-1/.test(id) ? [[10, 50], .025] : /(?:fable|mythos)-5$/.test(id) ? [[10, 50], .1] : null;
  const fam = /fable|mythos/.test(id) ? 'claude-fable-5-2' : id.includes('opus') ? 'claude-opus-5-5' : id.includes('haiku') ? 'claude-haiku-5-5' : 'claude-sonnet-5-5', F = MODELS[fam];
  return {id, n:mdlName(id), lv:F.lv, p:old ? old[0] : F.p, rd:old ? old[1] : F.rd, sure:!!old, old:!!old, think:mdlThinks(id), s:old ? 'Generație mai veche.' : 'Model nou, pe care aplicația nu-l descrie încă.'};
}
const mdlCaps = model => { const x = (S.mdlList && S.mdlList.L || []).find(x => mdlId(x.id) === mdlId(model)); return x && x.caps || null; };
// gândește mereu = Anthropic spune că nu acceptă nici „disabled”, nici „between_tools”; fără listă, ce știm la data versiunii
function mdlThinks(model){
  const t = mdlCaps(model)?.thinking?.types; if(t && t.disabled && t.between_tools) return !t.disabled.supported && !t.between_tools.supported;
  const id = mdlId(model); return MODELS[id] ? !!MODELS[id].think : /(?:opus|sonnet)-5-[6-9]|fable|mythos/.test(id);
}
const mdlRoom = (model, max) => (thinkPad.has(model) || mdlThinks(model)) ? max + THINK_ROOM : max;
const mdlNo = {effort:new Set(), thinking:new Set()};   // ce a refuzat un model în sesiunea asta
function mdlPayload(payload, model){
  if(mdlThinks(model) && S.think !== 'std' && !mdlNo.effort.has(model) && mdlCaps(model)?.effort?.supported !== false) payload.output_config = {effort:'low'};
  if(mdlNo.thinking.has(model)) delete payload.thinking;
  return payload;
}
// un reglaj refuzat (400) se scoate și cererea pleacă o singură dată din nou
function mdlRefused(status, text, payload, model){
  if(status !== 400) return false;
  if(payload.output_config && /effort|output_config/i.test(text)){ mdlNo.effort.add(model); delete payload.output_config; return true; }
  if(payload.thinking && /thinking/i.test(text)){ mdlNo.thinking.add(model); delete payload.thinking; return true; }
  return false;
}
function priceFor(model){
  const own = (S.mdlPrice || {})[mdlId(model)];
  return own && own[0] >= 0 && own[1] >= 0 ? [own[0], own[1]] : mdlInfo(model).p.slice();
}
const cacheRd = model => mdlInfo(model).rd;
// prețul scris de tine înainte de 17.32 era pentru „modelul principal”, oricare ar fi fost el: rămâne la modelul de atunci
function mdlMigrate(){
  const a = parseFloat(String(S.pIn || '').replace(',', '.')), b = parseFloat(String(S.pOut || '').replace(',', '.')); if(isNaN(a) && isNaN(b)) return false;
  const p = priceFor(S.model); S.mdlPrice = {...(S.mdlPrice || {}), [mdlId(S.model)]:[isNaN(a) ? p[0] : a, isNaN(b) ? p[1] : b]}; delete S.pIn; delete S.pOut; return true;
}
/* lista de modele a contului tău, direct de la Anthropic (gratuit): prinde singură modelele noi și le ascunde pe cele retrase */
let mdlJob = null;
function modelsFetch(){
  if(mdlJob) return mdlJob; if(!aiReady()) return Promise.resolve(false);
  mdlJob = (async () => {
    const r = await fetch(apiUrl('anthropic', '/v1/models?limit=100'), {headers:apiHeaders('anthropic', {'anthropic-version':'2023-06-01'})});
    if(!r.ok) throw new Error(await errText(r));
    const j = await r.json(), L = (Array.isArray(j.data) ? j.data : []).filter(x => x && /^claude-/.test(x.id) && x.lifecycle !== 'retired');
    if(!L.length) throw new Error('listă goală');
    S.mdlList = {at:Date.now(), L:L.map(x => ({id:x.id, name:x.display_name || '', at:Date.parse(x.created_at) || 0, dep:x.lifecycle === 'deprecated', caps:x.capabilities ? {thinking:x.capabilities.thinking, effort:x.capabilities.effort, image:x.capabilities.image_input} : null}))};
    await saveSettings(); return true;
  })().catch(e => { jErr(e,'modelsFetch'); return false; }).finally(() => { mdlJob = null; });
  return mdlJob;
}
function modelRows(){
  const live = S.mdlList && S.mdlList.L || [], ids = new Set(Object.keys(MODELS).filter(k => !live.length || live.some(x => mdlId(x.id) === k)));
  for(const x of live) if(!x.dep) ids.add(mdlId(x.id));
  for(const m of [S.model || DEF.model, S.auxModel || AUX_DEF]) ids.add(mdlId(m));
  const ver = id => (id.match(/\d+/g) || []).slice(0, 2).reduce((a, x) => a * 100 + +x, 0) * (/-\d+-\d+$/.test(id) ? 1 : 100);
  return [...ids].map(id => ({...mdlInfo(id), at:live.find(x => mdlId(x.id) === id)?.at || 0})).map(x => ({...x, old:x.old || /^claude-[a-z]+-(?:4-\d|5|5-1)$/.test(x.id)})).sort((a, b) => Number(!!a.old) - Number(!!b.old) || b.lv - a.lv || ver(b.id) - ver(a.id));
}

/* ── cât ar costa la tine ── */
const mdlCost = (t, model) => { const [a, b] = priceFor(model), h = t.cwh ?? (S.cacheTtl === '5m' ? 0 : t.cw), rd = cacheRd(model); return ((t.inp || 0) * a + ((t.cw || 0) - h) * a * 1.25 + h * a * 2 + (t.cr || 0) * a * rd + (t.out || 0) * b) / 1e6; };
const TURN = ['chat', 'grup', 'apel'];
// tokenii tuturor replicilor (indiferent ce model le-a scris): luna asta; dacă sunt puține, luna trecută
async function turnTokens(){
  const u = await DB.get('usage') || {months:{}}, n0 = new Date(), mk = d => u.months[new Date(Date.UTC(n0.getUTCFullYear(), n0.getUTCMonth() - d, 1)).toISOString().slice(0, 7)];
  const sum = M => { const t = {inp:0, cw:0, cr:0, out:0, n:0}; for(const k of TURN){ const x = M && M.tk && M.tk[k]; if(x) for(const f of Object.keys(t)) t[f] += x[f] || 0; } return t; };
  const now = sum(mk(0)), prev = sum(mk(1)); return now.n >= 20 || !(prev.n >= 20) ? {...now, w:'luna asta'} : {...prev, w:'luna trecută'};
}
const usdRo = v => !v ? '$0' : '$' + (v < .01 ? v.toFixed(4) : v < 10 ? v.toFixed(2) : v.toFixed(0)).replace('.', ',');
const prRo = v => '$' + String(+(+v).toFixed(3)).replace('.', ',');
function modelCard(x, now, t, aux){
  const [a, b] = priceFor(x.id), own = (S.mdlPrice || {})[x.id], rate = (S.mdlRate || {})[x.id], est = t.n >= 5 && !aux ? mdlCost(t, x.id) : null, d = mdlId(aux ? AUX_DEF : 'claude-sonnet-5-5') === x.id;
  return `<div class="mdlc${now ? ' on' : ''}"><button type="button" class="mdlPick" data-mdl="${esc(x.id)}" aria-pressed="${now}">
    <span class="mdlt"><b>${esc(x.n)}</b>${now ? '<em>folosit acum</em>' : d ? '<em class="dim">recomandat</em>' : ''}<span class="mdlv" aria-label="Nivel ${x.lv} din 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= x.lv ? 'f' : ''}"></i>`).join('')}</span></span>
    <span class="mdls">${esc(x.s)}</span>
    <span class="mdlp">${prRo(a)} citit, ${prRo(b)} scris, la 1 milion de tokeni</span>
    ${est != null ? `<span class="mdle">La tine: cam <b>${usdRo(est / t.n)}</b> pe replică, <b>${usdRo(est)}</b> pentru ${esc(t.w)}${x.think ? ', plus gândirea' : ''}</span>` : ''}
    ${rate && (rate.up || rate.down) ? `<span class="mdle">Notele tale: 👍 ${rate.up || 0} 👎 ${rate.down || 0}</span>` : ''}</button>
    ${own || !x.sure ? `<button type="button" class="mdlx" data-price="${esc(x.id)}">${own ? 'Preț scris de tine. Schimbă' : 'Preț neconfirmat. Scrie-l pe cel real'}</button>` : ''}</div>`;
}
async function modelSheet(aux = false){
  if(aiReady() && !vaultOn() && Date.now() - (S.mdlList?.at || 0) > 864e5) modelsFetch().then(ok => { if(ok && $('#mdlL')) draw(); });
  const t = await turnTokens(), cur0 = () => mdlId(aux ? S.auxModel || AUX_DEF : S.model || DEF.model);
  openSheet(`<h4>${aux ? 'Modelul din fundal' : 'Modelul personajelor'}</h4><div class="pad"><p class="hint" style="margin-top:0">${aux ? 'Face rezumate, planuri și verificarea pozelor. Rulează des, deci prețul contează mai mult decât stilul.' : 'Scrie replicile care contează. Cele simple merg în continuare pe modelul din fundal, după „Amestec”.'}</p><div id="mdlL"></div>
    <p class="hint" id="mdlAt"></p><div class="btns"><button class="btn" data-close>Închide</button></div></div>`);
  const draw = () => {
    const L = modelRows(), c = cur0(), a = L.filter(x => !x.old || x.id === c).sort((x, y) => Number(y.id === c) - Number(x.id === c)), b = L.filter(x => x.old && x.id !== c), box = $('#mdlL'); if(!box) return;
    box.innerHTML = a.map(x => modelCard(x, x.id === c, t, aux)).join('') + (b.length ? `<details class="sadv"><summary>Modele mai vechi (${b.length})</summary>${b.map(x => modelCard(x, false, t, aux)).join('')}</details>` : '');
    $('#mdlAt').textContent = 'Punctele și descrierile sunt orientative, după familia modelului. ' + (S.mdlList ? 'Lista vine de la Anthropic, din ' + new Date(S.mdlList.at).toLocaleDateString('ro-RO', {day:'numeric', month:'long'}) + '.' : vaultOn() ? 'Cu cheile în Worker, lista e cea din aplicație.' : 'Lista din aplicație; se actualizează când ești conectat.');
    box.onclick = async e => {
      const p = e.target.closest('[data-price]'), m = e.target.closest('[data-mdl]');
      if(p) return priceSheet(p.dataset.price, () => modelSheet(aux));
      if(!m || m.dataset.mdl === cur0()) return m && closeSheet();
      const id = m.dataset.mdl, small = m.querySelector('.mdls'), was = small.innerHTML; box.querySelectorAll('button').forEach(x => x.disabled = true); small.innerHTML = '<span class="spin"></span> Verific dacă merge pe contul tău…';
      const bad = await modelTry(id);
      if(!$('#mdlL')) return;
      if(bad){ small.innerHTML = was; box.querySelectorAll('button').forEach(x => x.disabled = false); toast(`${mdlName(id)} nu merge pe contul tău: ${bad}`, 6000); return; }
      if(aux){ S.auxModel = id; auxBroken = false; } else S.model = id;
      await saveSettings(); closeSheet(); drawModels(); renderSetSummary(); toast(`${aux ? 'Fundalul merge' : 'Personajele scriu'} acum cu ${mdlName(id)}.`, 3500);
    };
  };
  draw();
}
// o cerere minimă (sub o sutime de cent): modelul există și contul are acces? Întoarce motivul refuzului sau ''
async function modelTry(id){
  if(!aiReady()) return '';
  try{
    const p = mdlPayload({model:id, max_tokens:16, messages:[{role:'user', content:'ok'}]}, id);
    for(let k = 0; k < 2; k++){
      const r = await fetch(apiUrl('anthropic', '/v1/messages'), {method:'POST', headers:apiHeaders('anthropic', {'content-type':'application/json', 'anthropic-version':'2023-06-01'}), body:safeJSON(p)});
      if(r.ok){ const j = await r.json().catch(e => (jErr(e,'modelTry'),null)); if(j && j.usage) recordTokens(null, j.usage, id, 'fundal'); return ''; }
      const t = await errText(r); if(k === 0 && mdlRefused(r.status, t, p, id)) continue;
      return [400, 403, 404].includes(r.status) ? t.slice(0, 160) : '';   // aglomerație sau server: alegerea rămâne
    }
  }catch(e){ jErr(e,'modelTry'); }
  return '';
}
function priceSheet(id, back){
  const [a, b] = priceFor(id);
  openSheet(`<h4>Prețul pentru ${esc(mdlName(id))}</h4><div class="pad"><p class="hint" style="margin-top:0">În dolari, la 1 milion de tokeni. Îl găsești pe pagina de prețuri Anthropic. Schimbă doar calculul din aplicație, nu ce plătești.</p>
    <label for="prA">Citit (intrare)</label><input id="prA" inputmode="decimal" value="${String(a).replace('.', ',')}"><label for="prB">Scris (ieșire)</label><input id="prB" inputmode="decimal" value="${String(b).replace('.', ',')}">
    <div class="btns">${(S.mdlPrice || {})[id] ? '<button class="btn" id="prX">Prețul automat</button>' : '<button class="btn" data-close>Renunță</button>'}<button class="btn pri" id="prOk">Salvează</button></div></div>`);
  const x = $('#prX'); if(x) x.onclick = async () => { const p = {...S.mdlPrice}; delete p[id]; S.mdlPrice = p; await saveSettings(); back(); };
  $('#prOk').onclick = async () => {
    const v = ['#prA', '#prB'].map(k => parseFloat($(k).value.replace(',', '.'))); if(v.some(n => !(n >= 0 && n < 1000))){ toast('Scrie două prețuri, de exemplu 4 și 20.', 3000); return; }
    S.mdlPrice = {...(S.mdlPrice || {}), [id]:v}; await saveSettings(); back();
  };
}
function drawModels(){
  const put = (id, m) => { const b = $(id); if(!b) return; const [x, y] = priceFor(m), i = mdlInfo(m); b.innerHTML = `<span><b>${esc(mdlName(m))}</b><small>${prRo(x)} citit, ${prRo(y)} scris${i.sure || (S.mdlPrice || {})[i.id] ? '' : ' (neconfirmat)'}</small></span><i aria-hidden="true">⌄</i>`; };
  put('#stModelBtn', S.model || DEF.model); put('#stAuxBtn', S.auxModel || AUX_DEF);
  const w = $('#stThinkWrap'); if(w) w.hidden = !mdlThinks(S.model || DEF.model); const h = $('#stModel'); if(h) h.value = S.model || '';
}

/* ── consumul pe modele și pe zile ── */
const dayLocal = d => { const x = new Date(Date.now() - d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
function usageModel(u, M, usd, tok, tag){
  const T = (M.md = M.md || {})[tok.mdl] = M.md[tok.mdl] || {usd:0, n:0, inp:0, cw:0, cr:0, out:0, think:0, turn:0};
  T.usd += usd; T.n++; T.think += tok.think || 0; if(TURN.includes(tag)) T.turn++; for(const k of ['inp', 'cw', 'cr', 'out']) T[k] += tok[k] || 0;
}
function usageDay(u, usd, kind){
  const D = u.days = u.days || {}, k = dayLocal(0), d = D[k] = D[k] || {txt:0, img:0, voc:0}; d[kind === 'img' ? 'img' : kind === 'voc' ? 'voc' : 'txt'] += usd;
  for(const x of Object.keys(D).sort().slice(0, -35)) delete D[x];
}
const tokRo = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' mil.' : n >= 1000 ? Math.round(n / 1000) + ' mii' : String(Math.round(n));
function usageHTML(u, M){
  const D = u.days || {}, L = Array.from({length:14}, (_, i) => dayLocal(13 - i)), all = k => { const d = D[k]; return d ? d.txt + d.img + d.voc : 0; }, mx = Math.max(...L.map(all));
  const md = Object.entries(M.md || {}).filter(x => x[1].n).sort((a, b) => b[1].usd - a[1].usd), top = md.length ? Math.max(...md.map(x => x[1].usd)) : 0;
  const days = mx > 0 ? `<div class="cbreak"><div class="cbh">Ultimele 14 zile</div><div class="udays" role="img" aria-label="Cost pe zi, ultimele 14 zile">${L.map(k => { const v = all(k), t = D[k] ? D[k].txt : 0; return `<span title="${k}: ${usdRo(v)}"><i style="height:${v ? Math.max(3, v / mx * 100) : 0}%"><b style="height:${v ? t / v * 100 : 0}%"></b></i></span>`; }).join('')}</div>
    <div class="uleg"><span><i class="t"></i>text</span><span><i class="p"></i>poze și voce</span></div><div class="row2"><span>Azi</span><span>${usdRo(all(dayLocal(0)))}</span></div><div class="row2"><span>Ieri</span><span>${usdRo(all(dayLocal(1)))}</span></div><div class="row2"><span>Ultimele 7 zile</span><span>${usdRo(L.slice(-7).reduce((a, k) => a + all(k), 0))}</span></div></div>` : '';
  const models = md.length ? `<div class="cbreak"><div class="cbh">Pe modele de text, luna asta</div>${md.map(([id, T]) => `<div class="cbr"><span>${esc(mdlName(id))}</span><div class="cbb"><i style="width:${Math.max(3, T.usd / (top || 1) * 100)}%"></i></div><b>${usdRo(T.usd)}</b></div>
    <div class="umd">${T.n} cereri, din care ${T.turn} replici. Citit ${tokRo(T.inp + T.cw + T.cr)}, scris ${tokRo(T.out)}${T.think ? `, din care gândire ${Math.round(T.think / Math.max(1, T.out) * 100)}%` : ''}.${mdlInfo(id).sure || (S.mdlPrice || {})[mdlId(id)] ? '' : ' Preț neconfirmat.'}</div>`).join('')}</div>` : '<p class="hint">Consumul pe modele se strânge de la versiunea 17.32 încoace.</p>';
  return days + models;
}
function mdlRate(m, v){   // notele tale, pe modelul care a scris replica
  if(!m.mdl) return; const R = S.mdlRate = S.mdlRate || {}, r = R[mdlId(m.mdl)] = R[mdlId(m.mdl)] || {up:0, down:0}, old = m.rate || 0;
  if(old === 1) r.up = Math.max(0, r.up - 1); if(old === -1) r.down = Math.max(0, r.down - 1); if(v === 1 && old !== 1) r.up++; if(v === -1) r.down++; saveSettings();
}
