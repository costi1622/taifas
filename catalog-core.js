(() => {
  'use strict';
  const MB = 1024 * 1024;
  const maxFile = 64 * MB;
  const decoder = new TextDecoder('utf-8', {fatal:true});
  const fields = Object.freeze({name:120, tag:200, persona:20000, aspect:12000, speech:3000, greet:4000, look:4000});
  const own = (row, key) => Object.hasOwn(row, key);
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(value);
  const check = (condition, message) => { if (!condition) throw Error(message); };
  const pathOK = path => /^photos\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(path);
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const normalizeName = name => String(name || '').normalize('NFC').trim().toLocaleLowerCase('ro');
  const empty = () => ({catalogs:{}, entries:{}});
  // 17.13.1: vârsta poate veni ca număr (46), text ("46", "46 ani", "46 de ani") sau zecimal (46.0); goală = fără vârstă
  const ageOf = value => {
    if (value == null) return null;
    if (typeof value === 'number') return Number.isFinite(value) && Number.isInteger(Math.round(value * 1000) / 1000) ? value : NaN;
    if (typeof value !== 'string') return NaN;
    const text = value.normalize('NFC').trim();
    if (!text) return null;
    const match = text.match(/^~?\s*(\d{1,3})(?:[.,]0+)?\s*(?:(?:de\s+)?ani|yo|y)?\.?$/i);
    return match ? Number(match[1]) : NaN;
  };

  const crcTable = Uint32Array.from({length:256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  async function unpack(bytes) {
    const view = new DataView(bytes.buffer);
    const u16 = at => view.getUint16(at, true);
    const u32 = at => view.getUint32(at, true);
    const bad = 'Arhivă ZIP invalidă sau incompatibilă.';
    let end = bytes.length - 22;
    while (end >= Math.max(0, bytes.length - 65557) &&
      (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
    check(end >= Math.max(0, bytes.length - 65557), bad);
    const count = u16(end + 10);
    const start = u32(end + 16);
    check(!u16(end + 4) && !u16(end + 6) && u16(end + 8) === count &&
      count > 0 && count <= 1001 && start + u32(end + 12) === end, bad);
    const members = new Map();
    const ranges = [];
    let pos = start;
    let total = 0;
    for (let i = 0; i < count; i++) {
      check(pos + 46 <= end && u32(pos) === 0x02014b50, bad);
      const flags = u16(pos + 8), method = u16(pos + 10), crc = u32(pos + 16);
      const packed = u32(pos + 20), size = u32(pos + 24), nameLen = u16(pos + 28);
      const local = u32(pos + 42), next = pos + 46 + nameLen + u16(pos + 30) + u16(pos + 32);
      check(next <= end && !(flags & ~0x808) && [0, 8].includes(method) && !u16(pos + 34), bad);
      const path = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      check((path === 'manifest.json' || pathOK(path)) && !members.has(path), bad);
      total += size;
      check(size > 0 && size <= (path === 'manifest.json' ? 8 : 10) * MB && total <= maxFile, 'Arhiva depășește limita de import.');
      check(local + 30 <= start && u32(local) === 0x04034b50 && u16(local + 6) === flags &&
        u16(local + 8) === method && u16(local + 26) === nameLen, bad);
      const dataAt = local + 30 + nameLen + u16(local + 28);
      check(dataAt + packed <= start && decoder.decode(bytes.subarray(local + 30, local + 30 + nameLen)) === path &&
        (method !== 0 || packed === size), bad);
      if (!(flags & 8)) check(u32(local + 14) === crc && u32(local + 18) === packed && u32(local + 22) === size, bad);
      ranges.push([local, dataAt + packed]);
      members.set(path, {method, size, crc, dataAt, packed});
      pos = next;
    }
    ranges.sort((a, b) => a[0] - b[0]);
    check(pos === end && members.has('manifest.json') && ranges.every((r, i) => !i || ranges[i - 1][1] <= r[0]), bad);
    return {
      paths: members.keys(),
      async read(path) {
        const member = members.get(path);
        check(member, 'Fișierul lipsește din arhivă: ' + path);
        const {method, size, crc, dataAt, packed} = member;
        let result = bytes.subarray(dataAt, dataAt + packed);
        if (method === 8) {
          check(typeof DecompressionStream === 'function', 'Browserul nu poate decomprima ZIP. Încearcă JSON sau un ZIP fără compresie.');
          const reader = new Blob([result]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
          result = new Uint8Array(size);
          let offset = 0;
          try {
            for (;;) {
              const {done, value} = await reader.read();
              if (done) break;
              check(offset + value.length <= size, bad);
              result.set(value, offset);
              offset += value.length;
            }
            check(offset === size, bad);
          } catch (error) {
            await reader.cancel().catch(() => {});
            throw error;
          }
        }
        let hash = 0xffffffff;
        for (const byte of result) hash = crcTable[(hash ^ byte) & 255] ^ (hash >>> 8);
        check(((hash ^ 0xffffffff) >>> 0) === crc, 'Fișier ZIP deteriorat: ' + path);
        return result;
      }
    };
  }

  async function digest(bytes) {
    check(globalThis.crypto?.subtle, 'Deschide Taifas prin HTTPS sau localhost pentru import.');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
  }

  async function photoOf(value, zip) {
    check(typeof value === 'string', 'Fotografie invalidă.');
    let bytes, mime;
    if (zip) {
      check(pathOK(value), 'Cale de fotografie invalidă: ' + value);
      bytes = await zip.read(value);
      mime = /\.png$/i.test(value) ? 'image/png' : /\.webp$/i.test(value) ? 'image/webp' : 'image/jpeg';
    } else {
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
      check(match && match[2].length <= Math.ceil(10 * MB / 3) * 4, 'Fotografia trebuie să fie JPEG, PNG sau WebP încorporat.');
      mime = match[1];
      if (Uint8Array.fromBase64) {
        bytes = Uint8Array.fromBase64(match[2]);
      } else {
        const decoded = atob(match[2]);
        bytes = new Uint8Array(decoded.length);
        for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
      }
    }
    const header = [...bytes.subarray(0, 12)];
    const signature = mime === 'image/png' ? header.slice(0, 8).join() === '137,80,78,71,13,10,26,10' :
      mime === 'image/jpeg' ? header.slice(0, 3).join() === '255,216,255' :
      String.fromCharCode(...header.slice(0, 4)) === 'RIFF' && String.fromCharCode(...header.slice(8)) === 'WEBP';
    check(bytes.length <= 10 * MB && signature, 'Datele fotografiei nu corespund formatului declarat.');
    const blob = new Blob([bytes], {type:mime});
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      check(image.naturalWidth * image.naturalHeight <= 40_000_000, 'Fotografia depășește 40 megapixeli.');
    } finally { URL.revokeObjectURL(url); }
    return {key:'catalog-photo:' + await digest(bytes), blob};
  }

  const decodeJSON = text => JSON.parse(text.replace(/^\uFEFF/, ''));
  const checkUploadSize = file => check(file.size > 0 && file.size <= maxFile, 'Alege un fișier de maximum 64 MiB.');
  async function readJSON(file) {
    checkUploadSize(file);
    return decodeJSON(await file.text());
  }
  const isManifest = value => object(value) && value.format === 'taifas-character-catalog';

  const isInteractiveCatalog = value => object(value) && Number.isSafeInteger(Number(value.version)) && Number(value.version) >= 10 && Array.isArray(value.characters);

  // 17.24: promptul master al fiecărui personaj, din exportul tău. Un câmp numit doar „prompt” nu e folosit: poate fi un prompt de imagine.
  const PROMPT_KEYS = ['masterprompt', 'characterprompt', 'promptmaster', 'mastercharacterprompt', 'charactermasterprompt', 'promptcaracter', 'promptpersonaj'];
  const flatKey = key => key.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
  const promptKeys = row => Object.keys(row).filter(key => PROMPT_KEYS.includes(flatKey(key)) && row[key] != null && row[key] !== '');
  const cutTag = text => typeof text !== 'string' || text.length <= fields.tag ? text : text.slice(0, fields.tag - 1).replace(/\s+\S*$/, '') + '…';
  function promptOf(row) {
    const who = String(row.name || row.id), keys = promptKeys(row);
    if (!keys.length) return '';
    check(keys.length === 1 || keys.every(key => row[key] === row[keys[0]]), 'Două prompturi master diferite la ' + who + ' (' + keys.join(', ') + '). Păstrează unul.');
    const value = row[keys[0]];
    check(typeof value === 'string', 'Promptul master de la ' + who + ' trebuie să fie text.');
    const text = value.trim().replace(/\{\{\s*char\s*\}\}/gi, () => String(row.name || '').trim()).replace(/\{\{\s*user\s*\}\}/gi, 'utilizatorul');
    check(text.length <= fields.persona, 'Promptul master de la ' + who + ' are ' + text.length + ' de caractere. Maximum: ' + fields.persona + '.');
    return text;
  }
  function promptInfo(data) {
    const ids = new Set(), ignored = new Set();
    for (const row of data.characters) {
      if (promptOf(row)) ids.add(row.id);
      for (const key of Object.keys(row)) if (/prompt/i.test(key) && !PROMPT_KEYS.includes(flatKey(key)) && typeof row[key] === 'string' && row[key].trim()) ignored.add(key);
    }
    return {ids, ignored:[...ignored]};
  }
  const promptSig = text => { let n = 5381; for (const ch of String(text || '')) n = (n * 33 ^ ch.codePointAt(0)) >>> 0; return n.toString(36) + ':' + String(text || '').length; };

  function fromInteractiveCatalog(data) {
    check(data.characters.length <= 1000, 'Catalogul de catalog interactiv depășește 1.000 de fișe.');
    const characters = data.characters.map(row => {
      check(object(row) && ['Aprobat', 'De făcut'].includes(row.status), 'Fișă de catalog interactiv cu stare incompatibilă.');
      const character = {id:row.id, name:row.name, status:row.status === 'Aprobat' ? 'ready' : 'draft'};
      if (row.desc != null) Object.assign(character, {tag:cutTag(row.desc), persona:row.desc});
      const prompt = promptOf(row);
      if (prompt) character.persona = prompt;
      if (prompt && typeof row.desc === 'string' && row.desc.length > fields.tag) {
        const full = prompt + '\n\nDescriere din catalog: ' + row.desc.trim();
        if (full.length <= fields.persona) character.persona = full;
      }
      if (row.age != null) character.age = row.age;
      if (row.img) character.photo = row.img;
      if (row.collection != null) character.collection = row.collection;
      if (row.variantOf != null) character.variantOf = row.variantOf;
      if (row.proposedFields != null) character.proposedFields = row.proposedFields;
      if (row.gallery != null) character.gallery = row.gallery;
      return character;
    });
    return {format:'taifas-character-catalog', schemaVersion:1, catalogId:'taifas-catalog-interactiv',
      revision:Number(data.version), characters};
  }

  async function parse(file, json) {
    checkUploadSize(file);
    const isZip = /\.zip$/i.test(file.name);
    check(isZip || /\.json$/i.test(file.name), 'Alege un catalog JSON sau ZIP Taifas.');
    const zip = isZip ? await unpack(new Uint8Array(await file.arrayBuffer())) : null;
    const source = zip ? decodeJSON(decoder.decode(await zip.read('manifest.json'))) : json ?? await readJSON(file);
    const legacy = !zip && isInteractiveCatalog(source);
    const manifest = legacy ? fromInteractiveCatalog(source) : source;
    const metadata = legacy ? ['collection', 'gallery', 'variantOf', 'proposedFields'] : [];
    check(isManifest(manifest) && manifest.schemaVersion === 1 &&
      identifier(manifest.catalogId) && Number.isSafeInteger(manifest.revision) && manifest.revision > 0 &&
      Array.isArray(manifest.characters) && manifest.characters.length <= 1000, 'Manifest de catalog invalid. Exportul trebuie să conțină formatul Taifas sau version și characters.');
    const entries = [];
    const photos = new Map(), paths = new Map(), ids = new Set();
    for (const raw of manifest.characters) {
      check(object(raw) && identifier(raw.id) && !ids.has(raw.id), 'ID de personaj invalid sau duplicat.');
      ids.add(raw.id);
      check(Object.keys(raw).every(key => ['id', 'status', 'photo', 'age', 'elVoice', ...metadata].includes(key) || own(fields, key)),
        'Câmp necunoscut la ' + raw.id + '.');
      const status = raw.status ?? 'ready';
      check(['ready', 'draft'].includes(status), 'Stare necunoscută la ' + raw.id + '.');
      const values = {};
      for (const [field, limit] of Object.entries(fields)) {
        if (!own(raw, field)) continue;
        check(typeof raw[field] === 'string' && raw[field].length <= limit, 'Câmp invalid: ' + field + ' (' + raw.id + ').');
        values[field] = raw[field].trim();
      }
      check(values.name, 'Numele lipsește la ' + raw.id + '.');
      if (own(raw, 'age')) {
        const age = ageOf(raw.age);
        if (age !== null) {
          check(Number.isInteger(age) && age >= 1 && age <= 130, 'Vârstă invalidă la ' + raw.id + ' (' + String(JSON.stringify(raw.age)).slice(0, 30) + '). Scrie vârsta ca număr, de exemplu 46.');
          values.photoAgeManual = age;
        }
      }
      if (own(raw, 'elVoice')) check(typeof raw.elVoice === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(raw.elVoice), 'ID vocal invalid.');
      let photo = '';
      if (own(raw, 'photo')) {
        if (zip && paths.has(raw.photo)) photo = paths.get(raw.photo);
        else {
          const image = await photoOf(raw.photo, zip);
          photo = image.key;
          photos.set(photo, image.blob);
          if (zip) paths.set(raw.photo, photo);
        }
      }
      const entry = {id:raw.id, status, values, photo, voice:raw.elVoice || ''};
      if (own(raw, 'collection')) {
        check(typeof raw.collection === 'string' && raw.collection.length <= 200, 'Colecție de catalog interactiv invalidă la ' + raw.id + '.');
        entry.collection = raw.collection;
      }
      if (own(raw, 'variantOf')) {
        check(identifier(raw.variantOf), 'ID de variantă invalid la ' + raw.id + '.');
        entry.variantOf = raw.variantOf;
      }
      if (own(raw, 'proposedFields')) {
        check(Array.isArray(raw.proposedFields) && raw.proposedFields.length <= 20 &&
          raw.proposedFields.every(field => typeof field === 'string' && field.length <= 120),
          'Câmpuri propuse invalide la ' + raw.id + '.');
        entry.proposedFields = raw.proposedFields;
      }
      if (own(raw, 'gallery')) {
        check(Array.isArray(raw.gallery) && raw.gallery.length <= 100, 'Galerie de catalog interactiv invalidă la ' + raw.id + '.');
        entry.gallery = [];
        const galleryIds = new Set();
        for (const item of raw.gallery) {
          check(object(item) && identifier(item.id) && !galleryIds.has(item.id) &&
            typeof item.name === 'string' && item.name.length <= 200 &&
            typeof item.role === 'string' && item.role.length <= 200, 'Fotografie de galerie incompatibilă la ' + raw.id + '.');
          galleryIds.add(item.id);
          const image = await photoOf(item.img, null);
          photos.set(image.key, image.blob);
          entry.gallery.push({id:item.id, name:item.name, role:item.role, photo:image.key});
        }
      }
      entries.push(entry);
    }
    if (zip) for (const path of zip.paths) check(path === 'manifest.json' || paths.has(path), 'Fișier nespecificat în manifest: ' + path);
    entries.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const prompts = legacy ? promptInfo(source) : {ids:new Set(), ignored:[]};
    return {id:manifest.catalogId, revision:manifest.revision, entries, photos, prompts:prompts.ids, ignoredPrompts:prompts.ignored,
      fingerprint:await digest(new TextEncoder().encode(JSON.stringify(entries)))};
  }

  const complete = entry => entry.status === 'ready' && !!entry.values.persona && !!entry.photo;
  const keyOf = (catalogId, id) => catalogId + '/' + id;
  const linked = (state, key, chars) => chars.find(c => c.id === state.entries[key]?.characterId);

  function plan(state, chars, incoming) {
    const version = state.catalogs['/' + incoming.id];
    check(!version || incoming.revision >= version.revision, 'Această revizie este mai veche decât catalogul instalat.');
    check(!version || incoming.revision !== version.revision || version.fingerprint === incoming.fingerprint,
      'Această revizie există deja cu alte date. Mărește numărul de revizie.');
    if (version?.revision === incoming.revision) return {rows:[], absent:[], repeated:true};
    const names = new Map();
    for (const char of chars) {
      const name = normalizeName(char.name);
      if (!names.has(name)) names.set(name, []);
      names.get(name).push(char.id);
    }
    const incomingNames = new Map();
    for (const entry of incoming.entries) {
      const name = normalizeName(entry.values.name);
      incomingNames.set(name, (incomingNames.get(name) || 0) + 1);
    }
    const rows = incoming.entries.map(entry => {
      const key = keyOf(incoming.id, entry.id);
      const previous = state.entries[key];
      const char = linked(state, key, chars);
      const changes = [];
      const next = {...entry, photo:entry.photo || previous?.photo || '', voice:entry.voice || previous?.voice || '',
        values:{...previous?.values, ...entry.values}};
      for (const field of ['collection', 'gallery', 'variantOf', 'proposedFields']) {
        if (!own(next, field) && previous && own(previous, field)) next[field] = previous[field];
      }
      if (char) for (const [field, value] of Object.entries(entry.values)) {
        if (equal(previous.values[field], value) || equal(char[field], value)) continue;
        const clean = own(previous.applied, field) && equal(char[field], previous.applied[field]);
        changes.push({field, value, local:char[field], conflict:!clean || !complete(next)});
      }
      const matches = char ? [] : names.get(normalizeName(entry.values.name)) || [];
      return {key, next, changes, matches, characterId:char?.id || '', kind:!previous ? 'new' :
        ['id', 'status', 'values', 'photo', 'voice', 'collection', 'gallery', 'variantOf', 'proposedFields'].every(field => equal(previous[field], next[field])) ? 'same' : 'update',
        photoChanged:!!previous && previous.photo !== next.photo,
        review:!char && (!complete(next) || matches.length > 0 || !!previous || incomingNames.get(normalizeName(entry.values.name)) > 1)};
    });
    const incomingKeys = new Set(rows.map(row => row.key));
    const absent = Object.keys(state.entries).filter(key => key.startsWith(incoming.id + '/') && !incomingKeys.has(key));
    return {rows, absent, repeated:false};
  }

  function materialize(entry, chars, write) {
    const id = uid();
    const photo = entry.photo ? 'img:' + uid() : '';
    if (photo) write.copyPhoto(entry.photo, photo);
    chars.push({id, ...entry.values, photo, elVoice:entry.voice, stil:'photo', created:Date.now(), referenceAutoOff:true});
    entry.characterId = id;
    entry.applied = {...entry.values};
  }

  function apply(state, chars, incoming, preview, useCatalog, links, write) {
    const current = plan(state, chars, incoming);
    check(equal(current, preview), 'Catalogul sau personajele s-au schimbat. Încarcă fișierul din nou pentru previzualizare.');
    if (current.repeated) return;
    for (const [key, blob] of incoming.photos) write.photo(key, blob);
    const claimed = new Set(Object.values(state.entries).map(row => row.characterId));
    for (const row of current.rows) {
      const old = state.entries[row.key];
      const entry = {...row.next, characterId:old?.characterId || '', applied:{...old?.applied}};
      const char = linked(state, row.key, chars);
      if (char) {
        for (const change of row.changes) {
          if (change.conflict && !useCatalog.has(row.key + '/' + change.field)) continue;
          char[change.field] = change.value;
          entry.applied[change.field] = change.value;
        }
      } else if (links.has(row.key)) {
        const id = links.get(row.key);
        check(chars.some(c => c.id === id) && !claimed.has(id), 'Asociere invalidă sau repetată: ' + id);
        claimed.add(id);
        entry.characterId = id;
        entry.applied = {};
      } else if (row.kind === 'new' && !row.review) {
        materialize(entry, chars, write);
      }
      state.entries[row.key] = entry;
    }
    state.catalogs['/' + incoming.id] = {revision:incoming.revision, fingerprint:incoming.fingerprint};
  }

  function review(state, chars, key, {existing, name, persona, confirmed}, write) {
    const entry = state.entries[key];
    check(entry && !linked(state, key, chars), 'Această fișă a fost deja rezolvată.');
    if (existing) {
      const char = chars.find(c => c.id === existing);
      check(char && !Object.values(state.entries).some(row => row.characterId === existing), 'Personajul nu mai este disponibil pentru asociere.');
      entry.characterId = char.id;
      entry.applied = {};
    } else {
      name = (name || '').trim();
      persona = (persona || '').trim();
      check(confirmed && name && name.length <= fields.name && persona && persona.length <= fields.persona,
        'Verifică numele și personalitatea și confirmă fișa înainte de a crea personajul.');
      materialize({...entry, values:{...entry.values, name, persona}}, chars, write);
      entry.characterId = chars.at(-1).id;
      entry.applied = {...entry.values};
      if (name !== entry.values.name) delete entry.applied.name;
      if (persona !== entry.values.persona) delete entry.applied.persona;
    }
  }

  globalThis.TaifasCatalog = {parse, readJSON, isManifest, isInteractiveCatalog, empty, plan, apply, review, linked, complete, equal, promptSig};
})();
