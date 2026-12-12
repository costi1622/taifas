(() => {'use strict';
const KEY='taifas-community-v1';
function read(){try{return JSON.parse(localStorage.getItem(KEY))||{name:'Viața la Bloc',people:[],relations:{},events:[],chats:{group:[]}}}catch(e){throw Error('Datele blocului nu pot fi citite.')}}
function save(s){localStorage.setItem(KEY,JSON.stringify(s));}
const linked=(s)=>s.people.filter(p=>charById(String(p.catalog||p.id)));
const cid=p=>String(p.catalog||p.id);
let busy=false, staged=null;
async function importPreview(file){
  if(busy||!file)return;busy=true;
  try{staged=await TaifasCatalog.parse(file);panel();}catch(e){toast(e.message||'JSON invalid.');}finally{busy=false;}
}
async function recruitJSON(){
  if(busy||!staged)return;busy=true;
  try{
    const ids=new Set($$('.sheet [data-bimport]:checked').map(e=>e.value));
    const s=read();if(s.people.length+ids.size>400)throw Error('Selecția poate depăși 400 locatari.');
    const rows=await TaifasCatalogUI.communityImport(staged,ids);
    const fresh=read(), existing=new Set(fresh.people.map(cid));
    for(const c of rows)if(!existing.has(c.id)){fresh.people.push({id:c.id,catalog:c.id,name:c.name,role:'Vecin',apt:'',home:true,alone:false});existing.add(c.id);}
    if(fresh.people.length>400)throw Error('Limita de 400 locatari. Personajele rămân în bibliotecă.');
    save(fresh);staged=null;panel();toast('Import finalizat.');
  }catch(e){toast(e.message||'Import eșuat.');}finally{busy=false;}
}

async function room(s,ids,label,key){if(busy)return;busy=true;try{ids=[...new Set(ids)].filter(id=>charById(id));if(ids.length<2||ids.length>GROUP_MAX_MEMBERS)throw Error('Alege între 2 și '+GROUP_MAX_MEMBERS+' locatari.');let g=groups.find(g=>g.communityKey===key);if(!g){g={id:uid(),name:label,members:ids,communityKey:key,topic:'Viața cotidiană a vecinilor',masterPrompt:'Comunitate fictivă de vecini. Discuții cotidiene, ajutor reciproc și invitații consensuale între adulți. Nu divulga conversații private și nu inventa prezența fizică.',life:true,lead:false,tone:'normal',created:Date.now(),lastAt:Date.now()};await DB.set('grp:'+g.id,groupInitialChat(g));groups.push(g);try{await saveGroups()}catch(e){groups.splice(groups.indexOf(g),1);throw e;}}else if(JSON.stringify(g.members)!==JSON.stringify(ids)){const old=g.members;g.members=ids;try{await saveGroups()}catch(e){g.members=old;throw e;}}closeSheet();await openGroup(g.id);}catch(e){toast(e.message||'Nu s-a putut deschide grupul.')}finally{busy=false;}}
function panel(){let s;try{s=read()}catch(e){toast(e.message);return;}s.people=Array.isArray(s.people)?s.people:[];const ps=linked(s), existing=new Set(ps.map(cid));const rows=ps.map(p=>`<div class="srow"><div style="flex:1"><b>${esc(charById(cid(p)).name)}</b><small style="display:block">${esc(p.apt||'Apartament neatribuit')} · ${esc(p.role||'Vecin')}</small></div><button class="ib" data-bdm="${esc(cid(p))}" title="Chat individual">💬</button></div>`).join('');openSheet(`<h4>🏘️ ${esc(s.name||'Viața la Bloc')}</h4><div class="pad"><p>${ps.length} locatari conectați · ${s.people.length-ps.length} neasociați</p><p class="hint">Conversațiile folosesc chatul nativ Taifas. Alege până la ${GROUP_MAX_MEMBERS} locatari pentru fiecare grup.</p><label>Nume grup</label><input id="bcName" value="Viața la Bloc"><label>Participanți</label><div style="max-height:30vh;overflow:auto">${ps.map(p=>`<label style="display:block;padding:7px"><input type="checkbox" data-bmember value="${esc(cid(p))}"> ${esc(charById(cid(p)).name)} · ${esc(p.apt||'—')}</label>`).join('')||'Adaugă locatari mai jos.'}</div><button class="btn pri" id="bcOpen">Deschide conversația</button><h4>Grupurile blocului</h4>${groups.filter(g=>g.communityKey).map(g=>`<button class="opt" data-bgroup="${esc(g.id)}">👥 ${esc(g.name)}</button>`).join('')||'Niciun grup încă.'}<h4>Locatari</h4>${rows||'Niciun locatar conectat.'}<section style="padding:14px;border:1px solid #66516e;border-radius:16px;margin:14px 0"><h4>📦 Import din catalog</h4><p class="hint">Încarcă exportul JSON și selectează locatarii. Fișele existente sunt reutilizate.</p><input id="bcFile" type="file" accept=".json,application/json">${staged?`<p>${staged.entries.length} fișe detectate</p><button class="btn" id="bcAll">Selectează toate fișele complete</button><div style="max-height:35vh;overflow:auto">${staged.entries.map(e=>`<label style="display:block;padding:9px"><input type="checkbox" data-bimport value="${esc(e.id)}" ${TaifasCatalog.complete(e)?'checked':''}> ${esc(e.values.name)} · ${TaifasCatalog.complete(e)?'Completă':'Necesită verificare sau asociere'}</label>`).join('')}</div><button class="btn pri" id="bcImport">Importă selecția</button><button class="btn" id="bcCancel">Anulează</button>`:''}</section><h4>Adaugă din biblioteca Taifas</h4><div style="max-height:30vh;overflow:auto">${chars.filter(c=>!existing.has(String(c.id))).map(c=>`<label style="display:block;padding:7px"><input type="checkbox" data-badd value="${esc(c.id)}"> ${esc(c.name)}</label>`).join('')||'Toate personajele sunt deja adăugate.'}</div><button class="btn" id="bcAdd">Adaugă selectați</button><p class="hint">Datele vechi V4 sunt păstrate. Istoricul preview-ului nu este copiat automat în conversațiile native.</p><a href="community.html" target="_blank" rel="noopener">Configurare avansată V4 (legacy)</a></div>`);
$('#bcFile').onchange=e=>importPreview(e.target.files[0]);
if(staged){$('#bcImport').onclick=recruitJSON;$('#bcCancel').onclick=()=>{staged=null;panel()};$('#bcAll').onclick=()=>{$$('.sheet [data-bimport]').forEach(x=>x.checked=staged.entries.some(e=>e.id===x.value&&TaifasCatalog.complete(e)));};}
$('#bcOpen').onclick=()=>{const ids=$$('.sheet [data-bmember]:checked').map(e=>e.value);const label=$('#bcName').value.trim()||'Viața la Bloc';room(s,ids,label,'bloc:'+label.toLocaleLowerCase('ro'));};
$$('.sheet [data-bgroup]').forEach(b=>b.onclick=()=>{closeSheet();openGroup(b.dataset.bgroup)});$$('.sheet [data-bdm]').forEach(b=>b.onclick=()=>{closeSheet();openChat(b.dataset.bdm)});
$('#bcAdd').onclick=()=>{try{const ids=$$('.sheet [data-badd]:checked').map(e=>e.value);if(s.people.length+ids.length>400)throw Error('Maximum 400 locatari.');for(const id of ids){const c=charById(id);if(c&&!existing.has(id))s.people.push({id,catalog:id,name:c.name,role:'Vecin',apt:'',home:true,alone:false});}save(s);closeSheet();panel();}catch(e){toast(e.message);}};
}
 document.getElementById('btnCommunity').onclick=panel;document.getElementById('gCommunity').onclick=panel;
})();
