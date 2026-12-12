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
  function adopt(rows) {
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
    savedChars = structuredClone(rows);
  }

  async function load() {
    await flushCharacterEdits();
    await queueCharWrite(async () => {
      const {disk, catalog} = await characterTransaction(['chars', storeKey], data =>
        ({disk:data.chars || [], catalog:data[storeKey] || C.empty()}));
      state = catalog;
      adopt(disk);
    });
  }

  async function commit(update) {
    await flushCharacterEdits();
    await queueCharWrite(async () => {
      const result = await characterTransaction(['chars', storeKey], (data, store, abort) => {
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
        store.put(disk, 'chars');
        store.put(catalog, storeKey);
        return {disk, catalog};
      });
      state = result.catalog;
      adopt(result.disk);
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

  function picker(world, role, helpers, location) {
    const entries = Object.entries(state.entries).sort((a, b) => a[1].values.name.localeCompare(b[1].values.name, 'ro'));
    const placement = world ? `<form id="cc-recruit" data-lw-form="catalog-recruit">
      ${helpers.select('Funcție', 'role', helpers.options(world.roles, role, 'Alege funcția'), 'required')}
      ${helpers.select('Secție', 'department', helpers.options(world.departments, location?.department, 'Fără secție'))}
      ${helpers.select('Loc de lucru', 'location', helpers.options(world.locations, location?.id), 'required')}
      <button>Repartizează selecția</button></form>` : '';
    return `<label>Caută personaje<input type="search" name="_catalogSearch"></label>${placement}
      <div class="cc-grid">${entries.map(([key, entry]) => {
        const char = C.linked(state, key, chars);
        const assigned = world?.members.some(member => member.catalogId === char?.id);
        return `<article data-cc-card><div class="cc-portrait">${image(entry.photo)}</div>
          <h3 data-cc-name>${h(entry.values.name)}${char && char.name !== entry.values.name ? ' · ' + h(char.name) : ''}</h3>
          <small>${h(key)}${entry.values.photoAgeManual ? ' · ' + entry.values.photoAgeManual + ' ani' : ''}</small>
          ${entry.variantOf ? '<small>Variantă a ' + h(entry.variantOf) + '</small>' : ''}
          ${entry.collection ? '<p class="lw-muted">' + h(entry.collection) + '</p>' : ''}
          ${entry.gallery?.length ? `<details class="cc-gallery"><summary>Galerie (${entry.gallery.length})</summary>
            ${entry.gallery.map(item => `<figure>${image(item.photo)}<figcaption>${h(item.role || item.name)}</figcaption></figure>`).join('')}</details>` : ''}
          ${entry.values.tag ? '<p>' + h(entry.values.tag) + '</p>' : ''}
          ${entry.values.persona ? '<details><summary>Fișa personajului</summary><p>' + h(entry.values.persona) + '</p></details>' : ''}
          ${char ? (world ? assigned ? '<p>Deja repartizat</p>' :
            `<label class="lw-check"><input type="checkbox" name="entry" form="cc-recruit" value="${h(key)}"> Selectează</label>` : '<p>Disponibil în Taifas</p>') :
            '<p>Necesită verificare</p>' + reviewName(key, entry)}</article>`;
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
    return `<h3>Catalog de personaje</h3>${versions.length ? '<p>' + versions.join(' / ') + '</p>' : ''}
      <label>Importă catalogul (inclusiv JSON V10/V11, max. 64 MiB)<input type="file" name="_catalogFile" accept=".json,.zip"></label>
      ${previewMarkup()}${picker(world, role, helpers, location)}`;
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
      }).catch(() => {});
    }
  }

  function recruit(world, data, W) {
    const keys = [...new Set(data.getAll('entry'))];
    if (!keys.length) throw Error('Selectează cel puțin un personaj.');
    const role = String(data.get('role') || ''), location = String(data.get('location') || '');
    const department = String(data.get('department') || '');
    if (!W.find(world.roles, role) || !W.find(world.locations, location) ||
      (department && !W.find(world.departments, department))) throw Error('Funcția sau locul de lucru nu mai este disponibil.');
    for (const key of keys) {
      const char = C.linked(state, key, chars);
      if (!char || world.members.some(member => member.catalogId === char.id)) {
        throw Error('Un personaj necesită verificare sau este deja repartizat.');
      }
      const row = {id:W.id(), catalogId:char.id, role, location, department, manager:'', profile:'',
        start:'08:00', end:'16:00', days:[1, 2, 3, 4, 5], breakLocation:'', breakAt:'12:00', breakLength:0};
      world.members.push(row);
      W.event(world, 'Personal', 'Repartizare în fabrică.', W.at(world), row.id);
    }
  }

  globalThis.TaifasCatalogUI = {load, stage, apply, review, markup, images, clearImages, clearPreview, recruit};
})();
