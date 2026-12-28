(() => {
  'use strict';
  const C = TaifasCatalog;
  const storeKey = 'character-catalog:v1';
  const h = esc;
  const labels = {name:'Nume', tag:'Etichetă', persona:'Personalitate', aspect:'Aspect', speech:'Stil de vorbire',
    greet:'Salut', look:'Prompt vizual', photoAgeManual:'Vârstă'};
  let state = C.empty();
  let incoming = null;
  let preview = null;
  let urls = [];
  let paint = 0;

  // Adopt committed fields without replacing active character objects or overwriting pending local edits.
  function adopt(rows, rev) {
    const before = new Map(savedChars.map(c => [c.id, c]));
    const disk = new Map(rows.map(c => [c.id, c]));
    chars = chars.filter(c => !before.has(c.id) || disk.has(c.id));
    const local = new Map(chars.map(c => [c.id, c]));
    for (const row of rows) {
      const current = local.get(row.id);
      if (!current) {
        if (!before.has(row.id)) chars.push(structuredClone(row));
        continue;
      }
      const baseline = before.get(row.id) || {};
      for (const field of new Set([...Object.keys(baseline), ...Object.keys(row)])) {
        if (!C.equal(current[field], baseline[field])) continue;
        if (Object.hasOwn(row, field)) current[field] = structuredClone(row[field]);
        else delete current[field];
      }
    }
    charsKnown(rows, rev);   // 17.33
  }

  async function load() {
    await flushCharacterEdits();
    await queueCharWrite(async () => {
      const {disk, catalog, rev} = await characterTransaction(['chars', storeKey, CHARS_REV], data =>
        ({disk:data.chars || [], catalog:data[storeKey] || C.empty(), rev:data[CHARS_REV] || ''}));
      state = catalog;
      adopt(disk, rev);
    });
  }

  async function commit(update) {
    await flushCharacterEdits();
    await queueCharWrite(async () => {
      const rev = uid(), result = await characterTransaction(['chars', storeKey], (data, store, abort) => {
        const disk = data.chars || [], catalog = data[storeKey] || C.empty();
        const write = {
          photo: (key, blob) => {
            const request = store.getKey(key);
            request.onsuccess = () => { if (!request.result) store.put(blob, key); };
          },
          copyPhoto: (source, target) => {
            const blob = incoming?.photos.get(source);
            if (blob) { store.put(blob, target); return; }
            const request = store.get(source);
            request.onsuccess = () => {
              if (!(request.result instanceof Blob)) abort(Error('Fotografia din catalog lipsește.'));
              else store.put(request.result, target);
            };
          }
        };
        update(catalog, disk, write);
        store.put(disk, 'chars'); store.put(rev, CHARS_REV);   // 17.33
        store.put(catalog, storeKey);
        return {disk, catalog};
      });
      state = result.catalog;
      adopt(result.disk, rev);
    });
    if (!$('#vHome').hidden) renderHome();
  }

  function clearPreview() { incoming = preview = null; }
  async function stage(file, manifest) {
    clearPreview();
    await load();
    const candidate = await C.parse(file, manifest);
    const plan = C.plan(state, chars, candidate);
    incoming = candidate;
    preview = plan;
  }

  async function apply(data) {
    if (!incoming || !preview || preview.repeated) throw Error('Alege o revizie nouă de catalog.');
    const links = new Map([...data].filter(([key, value]) => key.startsWith('link:') && String(value).trim())
      .map(([key, value]) => [key.slice(5), String(value).trim()]));
    await commit((catalog, disk, write) =>
      C.apply(catalog, disk, incoming, preview, new Set(data.getAll('copy')), links, write));
    clearPreview();
  }

  async function review(data) {
    const key = String(data.get('entry') || '');
    await commit((catalog, disk, write) => C.review(catalog, disk, key, {
      existing:String(data.get('existing') || ''), name:String(data.get('name') || ''),
      persona:String(data.get('persona') || ''), confirmed:data.has('confirmed')
    }, write));
  }

  const image = key => key ? `<img data-cc-photo="${h(key)}" alt="" loading="lazy">` : '';
  const reviewName = (key, entry) => {
    const claimed = new Set(Object.values(state.entries).map(row => row.characterId));
    const candidates = chars.filter(c => !claimed.has(c.id));
    return `<details><summary>Verifică fișa</summary><form data-lw-form="catalog-review">
      <input type="hidden" name="entry" value="${h(key)}">
      <label>Reutilizează un personaj<select name="existing"><option value="">Creează un personaj după verificare</option>
      ${candidates.map(c => `<option value="${h(c.id)}">${h(c.name)} · ${h(c.id)}</option>`).join('')}</select></label>
      <label>Nume<input name="name" maxlength="120" value="${h(entry.values.name)}"></label>
      <label>Personalitate<textarea name="persona" maxlength="20000">${h(entry.values.persona)}</textarea></label>
      <label class="lw-check"><input type="checkbox" name="confirmed"> Am verificat fișa pentru un personaj nou</label>
      <button>Salvează fișa</button></form></details>`;
  };

  const roleRoutes = [
    {department:'d1', keyword:/\b(calitate|inspector|inspectoare|laborator|metrolog|mostre)\b/},
    {department:'d2', keyword:/depozit|gestionar|magazion|mercerie|logistic|aprovizion|expedit/},
    {department:'d3', keyword:/electron|electric|mentenant|mecanic|service|reparatii/},
    {department:'design', keyword:/proiectare|modelist|designer|tipare/},
    {department:'d0', keyword:/croitor|textil|cusat|tesut|confect|operator|asambl|productie/},
    {department:'d4', keyword:/arhiv|traducat|secretar|notar|audit|protocol|administr|dactil|contabil|juridic|resurse umane/}
  ];
  const designRoom = {department:'design', name:'Proiectare tehnică'};

  function placementFor(world, entry, char, preferred) {
    const title = String(char?.tag || entry.values.tag || '').trim();
    const plain = title.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const route = roleRoutes.find(row => row.keyword.test(plain))?.department;
    const available = route && world.locations.find(room => room.department === route);
    return {title:route ? title : '', location:preferred || available || (!preferred && route === 'design' ? designRoom : null)};
  }

  function picker(world, role, helpers, location) {
    const entries = Object.entries(state.entries).sort((a,b) => {
      const priority = Number(!!C.linked(state,b[0],chars)) - Number(!!C.linked(state,a[0],chars));
      return priority || a[1].values.name.localeCompare(b[1].values.name,'ro');
    });
    const placement = world ? `<details class="cc-bulk"><summary>Repartizare în grup</summary><form id="cc-recruit" data-lw-form="catalog-recruit">
      ${helpers.select('Funcție', 'role', helpers.options(world.roles, role, 'Alege funcția'), 'required')}
      ${helpers.select('Secție', 'department', helpers.options(world.departments, location?.department, 'Fără secție'))}
      ${helpers.select('Loc de lucru', 'location', helpers.options(world.locations, location?.id), 'required')}
      <button>Repartizează selecția</button></form></details>` : '';
    return `<div class="cc-tools"><label><span class="lw-sr">Caută personaje</span><input type="search" name="_catalogSearch" placeholder="Caută personaje"></label>
      ${world ? helpers.select('Secție pentru repartizare', '_catalogLocation', helpers.options(world.locations, location?.id, 'După fișa personajului')) : ''}
      ${placement}</div>
      <div class="cc-grid">${entries.map(([key,entry]) => {
        const char = C.linked(state,key,chars);
        const assigned = world?.members.find(member => member.catalogId === char?.id);
        const suggestion = world && char && placementFor(world,entry,char,location);
        const room = assigned ? world.locations.find(item => item.id === assigned.location) : suggestion?.location;
        const photo = typeof char?.photo === 'string' && char.photo.startsWith('img:') ? char.photo : entry.photo;
        return `<article data-cc-card><div class="cc-portrait">${photo ? image(photo) : h(entry.values.name.slice(0,1))}</div>
          <h3 data-cc-name>${h(char?.name || entry.values.name)}</h3>
          <small class="cc-key">${h(key)}${entry.values.photoAgeManual ? ' · ' + entry.values.photoAgeManual + ' ani' : ''}</small>
          ${room ? `<p>${h(room.name)}</p>` : ''}
          ${entry.values.tag ? `<p class="lw-muted">${h(entry.values.tag)}</p>` : ''}
          ${assigned ? `<button type="button" data-lw="person" data-id="${h(assigned.id)}">Vorbește</button>` :
            char && world ? `<button type="button" data-lw="assign-profile" data-id="${h(key)}">Repartizează</button>
              <label class="lw-check cc-bulk-choice"><input type="checkbox" name="entry" form="cc-recruit" value="${h(key)}"> Selectează</label>` :
            char ? '<p>Disponibil în Taifas</p>' : '<p>Necesită verificare</p>' + reviewName(key,entry)}
          ${entry.gallery?.length ? `<details class="cc-gallery"><summary>Galerie (${entry.gallery.length})</summary>
            ${entry.gallery.map(item => `<figure>${image(item.photo)}<figcaption>${h(item.role || item.name)}</figcaption></figure>`).join('')}</details>` : ''}
        </article>`;
      }).join('')}</div>${entries.length ? '' : '<p>Încarcă un catalog pentru a vedea personajele.</p>'}`;
  }

  function previewMarkup() {
    if (!preview) return '';
    if (preview.repeated) return '<p>Revizia este deja instalată.</p>';
    const counts = {new:0, update:0, same:0};
    for (const row of preview.rows) counts[row.kind]++;
    const claimed = new Set(Object.values(state.entries).map(row => row.characterId));
    const candidates = chars.filter(c => !claimed.has(c.id));
    return `<section class="cc-preview"><h3>Revizia ${incoming.revision} · ${h(incoming.id)}</h3>
      <p>${counts.new} noi · ${counts.update} actualizate · ${counts.same} neschimbate · ${preview.absent.length} absente și păstrate</p>
      <form data-lw-form="catalog-apply"><datalist id="cc-link-ids">${candidates.map(c => `<option value="${h(c.id)}">${h(c.name)}</option>`).join('')}</datalist>
      ${preview.rows.filter(row => row.kind !== 'same' || row.changes.length).map(row => `<details${row.changes.some(change => change.conflict) ? ' open' : ''}>
        <summary>${h(row.next.values.name)} · ${{new:'nou', update:'actualizare', same:'neschimbat'}[row.kind]}${row.review ? ' · verificare necesară' : ''}</summary>
        ${!row.characterId && candidates.length ? `<label>Asociază un personaj existent (ID opțional)<input name="link:${h(row.key)}" list="cc-link-ids"></label>` : ''}
        ${row.photoChanged && row.characterId ? '<p>Fotografia nouă va apărea în catalog. Portretul din profil se păstrează.</p>' : ''}
        ${row.next.photo ? `<div class="cc-preview-photo">${image(row.next.photo)}</div>` : ''}
        ${row.changes.map(change => change.conflict ?
          `<div><label class="lw-check"><input type="checkbox" name="copy" value="${h(row.key + '/' + change.field)}"> Aplică din catalog · ${h(labels[change.field])}</label>
          <p>În Taifas: ${h(change.local ?? '—')}</p><p>În catalog: ${h(change.value)}</p></div>` :
          `<p>${h(labels[change.field])} → ${h(change.value)}</p>`).join('')}</details>`).join('')}
      <button>Aplică revizia</button> <button type="button" data-lw="catalog-cancel">Renunță</button>
      </form></section>`;
  }

  function markup(world, role, helpers, location) {
    const versions = Object.entries(state.catalogs).map(([id, row]) => h(id.slice(1)) + ' · revizia ' + row.revision);
    return `<div class="cc-heading"><h3>Catalog de personaje</h3>
      <details class="cc-import"><summary>Importă catalog</summary>
      ${versions.length ? '<p>' + versions.join(' / ') + '</p>' : ''}
      <label>JSON sau ZIP, inclusiv V10/V11, max. 64 MiB<input type="file" name="_catalogFile" accept=".json,.zip"></label>
      </details></div>
      ${previewMarkup()}${picker(world, role, helpers, location)}`;
  }

  function profilePhotos(character) {
    const entry = Object.values(state.entries).find(row => row.characterId === character?.id);
    return [...new Set([...(entry?.gallery || []).map(photo => photo.photo), entry?.photo, character?.photo]
      .filter(key => typeof key === 'string' && /^(?:img|catalog-photo):[a-zA-Z0-9._-]+$/.test(key)))];
  }

  function clearImages() {
    paint++;
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
  }

  function images(root) {
    const version = paint;
    const groups = new Map();
    for (const img of root.querySelectorAll('[data-cc-photo]')) {
      const key = img.dataset.ccPhoto;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(img);
    }
    for (const [key, elements] of groups) {
      Promise.resolve(incoming?.photos.get(key) || DB.get(key)).then(blob => {
        if (version !== paint || !(blob instanceof Blob)) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        for (const img of elements) img.src = url;
      }).catch(e => jErr(e,'images'));
    }
  }

  function place(world, key, role, location, department, W) {
    const char = C.linked(state,key,chars);
    if (!char || world.members.some(member => member.catalogId === char.id)) {
      throw Error('Un personaj necesită verificare sau este deja repartizat.');
    }
    const breakRoom = W.find(world.locations,'l5');
    const row = {id:W.id(), catalogId:char.id, role, location, department, manager:'', profile:'',
      start:'08:00', end:'16:00', days:[1,2,3,4,5], breakLocation:breakRoom?.id || '', breakAt:'12:00', breakLength:breakRoom ? 30 : 0};
    world.members.push(row);
    W.event(world,'Personal','Repartizare în fabrică.',W.at(world),row.id);
  }

  function assignProfile(world,key,locationId,W) {
    if (!world) throw Error('Alege mai întâi o fabrică.');
    const entry = state.entries[key];
    const char = entry && C.linked(state,key,chars);
    if (!char) throw Error('Verifică fișa personajului înainte de repartizare.');
    const preferred = W.find(world.locations,locationId);
    if (locationId && !preferred) throw Error('Secția aleasă nu mai este disponibilă.');
    const plan = placementFor(world,entry,char,preferred);
    if (!plan.location) throw Error('Alege secția de repartizare din selectorul de deasupra catalogului.');
    let location = plan.location;
    if (location === designRoom) {
      let cell = 0;
      while (cell < 144 && world.locations.some(item => item.x === cell % 12 + 1 && item.y === Math.floor(cell / 12) + 1)) cell++;
      if (cell >= 144 || world.locations.length >= 100 || world.departments.length >= 100) throw Error('Nu mai este loc pentru o secție nouă.');
      if (!W.find(world.departments,designRoom.department)) world.departments.push({id:designRoom.department,name:designRoom.name});
      location = {id:W.id(),name:designRoom.name,department:designRoom.department,x:cell % 12 + 1,y:Math.floor(cell / 12) + 1};
      world.locations.push(location);
    }
    const title = plan.title && plan.title.length <= 120 ? plan.title : '';
    let role = world.roles.find(item => title && item.name.localeCompare(title,'ro',{sensitivity:'base'}) === 0);
    if (title && !role) {
      if (world.roles.length >= 100) throw Error('Alege o funcție existentă din repartizarea în grup.');
      role = {id:W.id(),name:title};
      world.roles.push(role);
    }
    place(world,key,role?.id || '',location.id,location.department,W);
  }

  function recruit(world,data,W) {
    const keys = [...new Set(data.getAll('entry'))];
    if (!keys.length) throw Error('Selectează cel puțin un personaj.');
    const role = String(data.get('role') || ''), location = String(data.get('location') || '');
    const department = String(data.get('department') || '');
    if (!W.find(world.roles,role) || !W.find(world.locations,location) ||
      (department && !W.find(world.departments,department))) throw Error('Funcția sau locul de lucru nu mai este disponibil.');
    for (const key of keys) place(world,key,role,location,department,W);
  }

  // Recruitment is independent of catalog revision installation: selected subsets do not replace the catalog.
  // 17.24: ce s-ar întâmpla cu fiecare fișă: personaj nou sau existent, cu prompt nou, identic sau diferit de cel din Taifas.
  const sameName = (list, e) => { const n = t => String(t || '').normalize('NFC').trim().toLocaleLowerCase('ro'); return list.filter(x => n(x.name) === n(e.values.name)); };
  function communityPreview(candidate) {
    return Object.fromEntries(candidate.entries.map(e => {
      const key = candidate.id + '/' + e.id, link = C.linked(state,key,chars), named = link ? [link] : sameName(chars,e);
      const c = named.length === 1 ? named[0] : null, has = candidate.prompts.has(e.id), text = e.values.persona || '';
      let prompt = has ? 'nou' : '';
      if (has && c) {
        const mine = String(c.persona || '').trim(), fromCatalog = c.promptSig === C.promptSig(c.persona) || (link && state.entries[key].applied?.persona === c.persona);
        prompt = mine === text ? 'identic' : !mine || fromCatalog || mine === String(c.tag || '').trim() ? 'actualizare' : 'modificat';
      }
      return [e.id, {exists:!!c, ready:named.length > 1 ? false : !!c || C.complete(e), prompt, size:has ? text.length : 0}];
    }));
  }

  async function communityImport(candidate, selected, replace = new Set()) {
    const result = [];
    await commit((catalog, disk, write) => {
      const chosen = candidate.entries.filter(e => selected.has(e.id));
      if (!chosen.length) throw Error('Selectează cel puțin o fișă.');
      const norm = n => String(n || '').normalize('NFC').trim().toLocaleLowerCase('ro');
      for (const e of chosen) {
        const key = candidate.id + '/' + e.id;
        let c = C.linked(catalog,key,disk), prompt = false;
        const has = !!candidate.prompts?.has(e.id), text = e.values.persona;
        if (!c) {
          const matches = disk.filter(x => norm(x.name) === norm(e.values.name));
          if (matches.length > 1) throw Error('Nume ambiguu: ' + e.values.name + '. Rezolvă asocierea în catalog.');
          if (matches.length === 1) c = matches[0];
          else {
            if (!C.complete(e)) throw Error('Fișă incompletă: ' + e.values.name + '. Verifică în catalog.');
            for (const k of [e.photo,...(e.gallery || []).map(x=>x.photo)]) if (candidate.photos.has(k)) write.photo(k,candidate.photos.get(k));
            if (!catalog.entries[key]) catalog.entries[key] = {...e, characterId:'', applied:{}};
            C.review(catalog,disk,key,{name:e.values.name,persona:e.values.persona,confirmed:true}, {
              ...write, copyPhoto:(source,target)=>{const b=candidate.photos.get(source); if(b) write.photo(target,b); else write.copyPhoto(source,target);}
            });
            c = C.linked(catalog,key,disk);
            if (c && has) { c.promptSig = C.promptSig(text); prompt = true; }
          }
        }
        if (!c) throw Error('Asociere imposibilă: '+e.values.name);
        if (has && replace.has(e.id) && c.persona !== text) {
          c.persona = text; c.promptSig = C.promptSig(text); prompt = true;
          const row = catalog.entries[key];
          if (row?.characterId === c.id) { row.values = {...row.values, persona:text}; row.applied = {...row.applied, persona:text}; }
        }
        result.push({id:String(c.id),name:c.name,prompt});
      }
    });
    return result;
  }
  globalThis.TaifasCatalogUI = {communityImport, communityPreview, load, stage, apply, review, markup, images, clearImages, clearPreview, recruit, assignProfile, profilePhotos};
})();
