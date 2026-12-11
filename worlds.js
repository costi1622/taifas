(() => {
  'use strict';
  const W = TaifasWorldsCore;
  const CC = TaifasCatalogUI;
  let catalogRole = '';
  const key = 'taifas.living-worlds.v1';
  const launcher = document.getElementById('btnWorlds');
  const dialog = document.getElementById('livingWorlds');
  const body = dialog.querySelector('.lw-body');
  const notice = dialog.querySelector('[role=status]');
  let selected = '';
  let tab = 'dashboard';
  let editor = null;
  let channel = null;
  let busy = false;
  let playing = false;
  let initiativeId = '';
  const h = esc;
  const dt = value => new Date(value).toLocaleString('ro-RO', {dateStyle: 'short', timeStyle: 'short'});
  const localInput = value => {
    const date = new Date(value);
    return new Date(value - date.getTimezoneOffset() * W.minute).toISOString().slice(0, 16);
  };
  const option = (value, label, active) => `<option value="${h(value)}"${value === active ? ' selected' : ''}>${h(label)}</option>`;
  const options = (rows, active, empty) => (empty == null ? '' : option('', empty, active)) +
    rows.map(row => option(row.id, row.name, active)).join('');
  const button = (action, label, id = '') => `<button type="button" data-lw="${action}" data-id="${h(id)}">${h(label)}</button>`;
  const form = (action, fields, label = 'Salvează') => `<form data-lw-form="${action}">${fields}<button>${label}</button></form>`;
  const field = (label, name, value = '', type = 'text', attrs = '') =>
    `<label>${label}<input name="${name}" type="${type}" value="${h(value)}" ${attrs}></label>`;
  const select = (label, name, choices, attrs = '') => `<label>${label}<select name="${name}" ${attrs}>${choices}</select></label>`;
  const area = (label, name, value = '', attrs = '') => `<label>${label}<textarea name="${name}" ${attrs}>${h(value)}</textarea></label>`;
  const empty = text => `<p class="lw-muted">${h(text)}</p>`;
  const catalog = () => chars.map(character => ({id: String(character.id), name: character.name}));
  const character = member => chars.find(row => String(row.id) === member.catalogId);
  const memberName = member => !member ? 'Director' : character(member)?.name || 'Personaj indisponibil';
  const roster = world => world.members.map(member => ({id: member.id, name: memberName(member)}));
  const named = (rows, id) => W.find(rows, id)?.name || '—';
  const byTime = rows => [...rows].sort((a, b) => b.time - a.time);

  function load() {
    const data = JSON.parse(localStorage.getItem(key) || '{"schema":1,"worlds":[]}');
    if (data.schema !== 1 || !Array.isArray(data.worlds)) throw Error('Stocarea Living Worlds nu poate fi citită.');
    return data;
  }

  function save(data) {
    try { localStorage.setItem(key, JSON.stringify(data)); }
    catch { throw Error('Lumea nu a fost salvată. Verifică spațiul disponibil în browser.'); }
  }

  function mutate(fn) {
    const run = () => {
      const data = load();
      const world = W.find(data.worlds, selected);
      fn(data, world);
      for (const row of data.worlds) W.validate(row);
      save(data);
    };
    return navigator.locks ? navigator.locks.request(key, run) : Promise.resolve().then(run);
  }

  function report(error) { notice.textContent = error.message || String(error); }

  function controls(world, time) {
    return `<section class="lw-clock"><strong data-lw-clock>${h(dt(time))}</strong>
      ${form('clock', select('Ceas', 'mode', ['manual', 'hybrid', 'real'].map((mode, i) =>
        option(mode, ['Manual', 'Hibrid', 'Timp real'][i], world.clock.mode)).join('')) +
        '<label class="lw-check"><input name="initiative" type="checkbox"' + (world.initiative ? ' checked' : '') + '> Inițiative locale</label>', 'Aplică')}
      ${world.clock.mode === 'real' ? '' : button('advance', '+15 min', '15') + button('advance', '+1 oră', '60')}
      <small>Manual avansează la comandă. Hibrid curge de la ora simulată și permite salturi. Timp real urmează ceasul dispozitivului.</small>
      ${world.clock.mode === 'real' ? '' : `<details><summary>Setează data și ora simulată</summary>
        ${form('set-time', field('Dată și oră', 'time', localInput(time), 'datetime-local', 'required'), 'Setează')}</details>`}
    </section>`;
  }

  function dashboard(world, time) {
    const active = world.members.filter(member => W.presence(world, member, time).location).length;
    const open = world.tasks.filter(task => task.status !== 'done').length;
    return `<div class="lw-stats">${[[world.members.length, 'Personal'], [active, 'Prezente'], [world.departments.length, 'Secții'], [open, 'Sarcini deschise']].map(([n, label]) =>
      `<div><strong>${n}</strong> ${label}</div>`).join('')}</div>
      <h3>Activitate recentă</h3>${byTime(world.events).slice(0, 40).map(row => {
        const member = W.find(world.members, row.member);
        const contact = row.kind === 'Inițiativă' && member && character(member);
        return `<article><small>${h(dt(row.time))} · ${h(row.kind)}</small><p>${member ? h(memberName(member)) + ' · ' : ''}${h(row.text)}</p>
        ${contact ? button('initiative', 'Discută', row.id) : ''}</article>`;
      }).join('') || empty('Activitatea apare aici pe măsură ce evoluează lumea.')}`;
  }

  function map(world, time) {
    const tiles = [...world.locations].sort((a, b) => a.y - b.y || a.x - b.x);
    return '<div class="lw-map">' + tiles.map(location => {
      const people = W.participants(world, {type: 'location', id: location.id}, time);
      return `<article style="grid-area:${location.y}/${location.x}"><h3>${h(location.name)}</h3>
        <small>${h(named(world.departments, location.department))} · ${people.length} prezente</small>
        <p>${h(people.map(memberName).join(', ') || 'Locație liberă')}</p>
        ${button('location', 'Deschide conversația', location.id)}</article>`;
    }).join('') + '</div>';
  }

  function staff(world, time) {
    const member = editor?.kind === 'member' ? W.find(world.members, editor.id) : null;
    const available = catalog().filter(row => !world.members.some(item => item.catalogId === row.id));
    const days = [1, 2, 3, 4, 5, 6, 0].map((day, i) => `<label class="lw-check"><input type="checkbox" name="day" value="${day}"${(member?.days || [1, 2, 3, 4, 5]).includes(day) ? ' checked' : ''}> ${['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'][i]}</label>`).join('');
    const fields = (member ? `<h3>${h(memberName(member))}</h3>` : select('Personaj din catalog', 'catalog', options(available), 'required')) +
      select('Secție', 'department', options(world.departments, member?.department, 'Fără secție')) +
      select('Funcție', 'role', options(world.roles, member?.role, 'Fără funcție')) +
      select('Superior direct', 'manager', options(roster(world).filter(row => row.id !== member?.id), member?.manager, 'Director')) +
      select('Loc de lucru', 'location', options(world.locations, member?.location), 'required') +
      field('Început schimb', 'start', member?.start || '08:00', 'time', 'required') +
      field('Sfârșit schimb', 'end', member?.end || '16:00', 'time', 'required') +
      `<fieldset><legend>Zile de lucru</legend>${days}</fieldset>` +
      select('Loc de pauză', 'breakLocation', options(world.locations, member ? member.breakLocation : 'l5', 'Fără pauză')) +
      field('Ora pauzei', 'breakAt', member?.breakAt || '12:00', 'time', 'required') +
      field('Durata pauzei (minute)', 'breakLength', member?.breakLength ?? 30, 'number', 'min="0" max="180" required') +
      area('Profil profesional', 'profile', member?.profile, 'maxlength="2000"');
    return button('catalog-open', 'Recrutează din catalog') + `<details${member || !world.members.length ? ' open' : ''}><summary>${member ? 'Editează repartizarea' : 'Repartizează din catalog'}</summary>
      ${member || available.length ? form('member', fields, member ? 'Salvează repartizarea' : 'Repartizează') : empty('Adaugă personaje în catalogul Taifas pentru a le repartiza aici.')}
      ${member ? button('cancel-edit', 'Renunță') : ''}</details>
      ${world.members.map(item => {
        const state = W.presence(world, item, time);
        return `<article><h3>${h(memberName(item))}</h3><p>${h(named(world.roles, item.role))} · ${h(named(world.departments, item.department))} · superior: ${h(memberName(W.find(world.members, item.manager)))}</p>
          <p>${h(state.status)} · ${h(named(world.locations, state.location))}</p>
          ${character(item) ? button('person', 'Discută individual', item.id) : ''}${button('edit-member', 'Editează', item.id)}
          <details><summary>Deplasează temporar</summary>${form('move', `<input type="hidden" name="member" value="${h(item.id)}">` +
          select('Locație', 'location', options(world.locations)) + field('Minute', 'duration', 30, 'number', 'min="1" max="480" required'), 'Mută')}</details>
        </article>`;
      }).join('')}`;
  }

  function structure(world) {
    return [['departments', 'Secții'], ['locations', 'Locații'], ['roles', 'Funcții']].map(([kind, label]) =>
      `<section><h3>${label}</h3>${world[kind].map(row => {
        if (editor?.kind !== kind || editor.id !== row.id) return `<article>${h(row.name)} ${button('edit-' + kind, 'Editează', row.id)} ${kind === 'roles' ? button('catalog-open', 'Recrutează', row.id) : ''}</article>`;
        return structureForm(world, kind, row) + button('cancel-edit', 'Renunță');
      }).join('')}<details><summary>Adaugă</summary>${structureForm(world, kind)}</details></section>`).join('');
  }

  function structureForm(world, kind, row) {
    const coords = 'required min="1" max="12"';
    return form('structure', `<input type="hidden" name="kind" value="${kind}"><input type="hidden" name="id" value="${h(row?.id || '')}">` +
      field('Nume', 'name', row?.name, 'text', 'required maxlength="120"') +
      (kind === 'locations' ? select('Secție', 'department', options(world.departments, row?.department, 'Spațiu comun')) +
        field('Coloană pe hartă', 'x', row?.x || 1, 'number', coords) + field('Rând pe hartă', 'y', row?.y || 1, 'number', coords) : ''));
  }

  function operations(world, time) {
    return `<details><summary>Planifică ședință</summary>${form('meeting',
      field('Subiect', 'title', '', 'text', 'maxlength="300" required') +
      select('Sala', 'location', options(world.locations, 'l6'), 'required') +
      select('Invitate', 'members', options(roster(world)), 'required multiple') +
      field('Început', 'start', localInput(time), 'datetime-local', 'required') +
      field('Durată (minute)', 'duration', 30, 'number', 'min="5" max="480" required'), 'Planifică')}</details>
      ${world.meetings.map(row => `<article><h3>${h(row.title)}</h3>
        <p>${h(dt(row.start))} – ${h(dt(row.end))} · ${h(named(world.locations, row.location))} · ${row.status === 'cancelled' ? 'Anulată' : time < row.start ? 'Planificată' : time < row.end ? 'În desfășurare' : 'Încheiată'}</p>
        <p>${h(row.members.map(id => memberName(W.find(world.members, id))).join(', '))}</p>
        ${button('meeting', 'Deschide ședința', row.id)}${row.status !== 'cancelled' && time < row.end ? button('cancel-meeting', 'Anulează', row.id) : ''}</article>`).join('')}
      <details><summary>Atribuie sarcină</summary>${form('task', field('Sarcină', 'title', '', 'text', 'maxlength="300" required') +
        select('Responsabil', 'member', options(roster(world)), 'required') +
        field('Termen', 'due', '', 'datetime-local'), 'Atribuie')}</details>
      ${world.tasks.map(row => `<article><h3>${h(row.title)}</h3><p>${h(memberName(W.find(world.members, row.member)))}${row.due ? ' · ' + h(dt(row.due)) : ''}</p>
        ${form('task-status', `<input type="hidden" name="id" value="${h(row.id)}">` + select('Stare', 'status',
          ['open', 'doing', 'done'].map((value, i) => option(value, ['Deschisă', 'În lucru', 'Finalizată'][i], row.status)).join('')), 'Actualizează')}</article>`).join('')}`;
  }

  function notebook(world) {
    return form('note', select('Vizibilitate', 'scope', options([
      {id: 'world', name: 'Toată lumea'}, {id: 'department', name: 'O secție'},
      {id: 'person', name: 'Privat, un personaj'}, {id: 'meeting', name: 'O ședință'}
    ])) + select('Pentru secție', 'department', options(world.departments, '', 'Alege secția')) +
      select('Pentru personaj', 'person', options(roster(world), '', 'Alege personajul')) +
      select('Pentru ședință', 'meeting', options(world.meetings.map(row => ({id: row.id, name: row.title})), '', 'Alege ședința')) +
      area('Informație sau memorie', 'text', '', 'maxlength="2000" required'), 'Adaugă') +
      [...world.notes].reverse().map(row => {
        const label = {world: 'Toată lumea', department: named(world.departments, row.target),
          person: 'Privat · ' + memberName(W.find(world.members, row.target)),
          meeting: W.find(world.meetings, row.target)?.title}[row.scope];
        return `<article><small>${h(label)}</small><p>${h(row.text)}</p>${button('remove-note', 'Șterge nota', row.id)}</article>`;
      }).join('');
  }

  function conversation(world, time) {
    if (!channel) return empty('Deschide o conversație din Personal, Hartă sau Operațiuni.');
    const people = W.participants(world, channel, time).filter(character);
    const name = channel.type === 'person' ? memberName(W.find(world.members, channel.id)) :
      channel.type === 'meeting' ? W.find(world.meetings, channel.id)?.title : named(world.locations, channel.id);
    const rows = world.messages.filter(row => row.type === channel.type && row.channel === channel.id).slice(-80);
    const initiative = W.find(world.events, initiativeId);
    return `<h3>${h(name)}</h3><p data-lw-audience>${h(people.map(memberName).join(', ') || 'Niciun participant activ')}</p>
      ${initiative ? `<p>${h(initiative.text)}</p>` : ''}
      <div class="lw-messages" aria-label="Istoric">${rows.map(row => `<article>
        <small>${h(memberName(W.find(world.members, row.speaker)))} · ${h(dt(row.time))}</small>
        <p>${h(row.text)}</p>${row.speaker ? button('voice', 'Ascultă', row.id) : ''}</article>`).join('')}</div>
      ${people.length ? form('say', area('Mesajul directorului', 'text', '', 'maxlength="4000" required'), 'Trimite cu AI') : ''}`;
  }

  function render() {
    let data;
    try { data = load(); } catch (error) { report(error); return; }
    const world = W.find(data.worlds, selected);
    CC.clearImages();
    body.innerHTML = `<section class="lw-worlds">${select('Lume', '_world', options(data.worlds, selected, 'Alege o lume'))}
      <details${data.worlds.length ? '' : ' open'}><summary>Creează o fabrică</summary>${form('create', field('Numele fabricii', 'name', 'Fabrica mea', 'text', 'required maxlength="120"'), 'Creează')}</details>
      <label>Importă lume JSON<input type="file" name="_import" accept=".json,application/json"></label>
      ${button('catalog-open', 'Catalog de personaje')}
      ${world ? button('export', 'Exportă lumea') +
        `<details><summary>Redenumește lumea</summary>${form('rename', field('Nume', 'name', world.name, 'text', 'required maxlength="120"'))}</details>` : ''}</section>`;
    if (tab === 'catalog') {
      body.insertAdjacentHTML('beforeend', '<section class="lw-content cc-content">' +
        (world ? button('tab', 'Înapoi la personal', 'staff') : '') + CC.markup(world, catalogRole, {select, options}) + '</section>');
      CC.images(body);
    } else if (world) {
      const time = W.at(world);
      const tabs = {dashboard: 'Panou', map: 'Hartă', staff: 'Personal', structure: 'Structură', operations: 'Operațiuni', notes: 'Memorie', conversation: 'Conversație'};
      const sections = {dashboard, map, staff, structure, operations, notes: notebook, conversation};
      body.insertAdjacentHTML('beforeend', controls(world, time) + '<nav aria-label="Living Worlds">' +
        Object.entries(tabs).map(([id, label]) => `<button type="button" data-lw="tab" data-id="${id}" aria-pressed="${tab === id}">${label}</button>`).join('') +
        '</nav><section class="lw-content">' + sections[tab](world, time) + '</section>');
      const messages = body.querySelector('.lw-messages');
      if (messages) messages.scrollTop = messages.scrollHeight;
    }
    if (busy) setBusy(true);
  }

  function setBusy(value) {
    busy = value;
    for (const item of body.querySelectorAll('button, input, select, textarea')) item.disabled = value;
  }

  function append(world, scope, people, speaker, text, time) {
    world.messages.push({id: W.id(), type: scope.type, channel: scope.id, audience: people.map(row => row.id), speaker, text, time});
    world.messages = world.messages.slice(-600);
  }

  async function reply(text) {
    const world = W.find(load().worlds, selected);
    const scope = {...channel};
    const time = W.at(world);
    const people = W.participants(world, scope, time).filter(character);
    if (!people.length) throw Error('Nu mai este nimeni disponibil pentru această conversație.');
    const prior = W.history(world, scope, people).map(row => ({name: memberName(W.find(world.members, row.speaker)), text: row.text}));
    const notes = W.knowledge(world, people, scope).map(row => row.text);
    const initiative = W.find(world.events, initiativeId);
    const meeting = scope.type === 'meeting' ? W.find(world.meetings, scope.id) : null;
    const answers = [];
    const turn = world.messages.filter(row => !row.speaker && row.type === scope.type && row.channel === scope.id).length;
    const mentioned = people.filter(row => text.toLocaleLowerCase('ro').includes(memberName(row).toLocaleLowerCase('ro')));
    const rotating = people.slice(turn % people.length).concat(people.slice(0, turn % people.length));
    const speakers = [...new Set([...mentioned, ...rotating])].slice(0, scope.type === 'person' ? 1 : 2);
    for (const member of speakers) {
      const c = character(member);
      const status = W.presence(world, member, time);
      const tasks = scope.type === 'person' ? world.tasks.filter(row => row.member === member.id && row.status !== 'done').map(row => row.title).slice(-12) : [];
      const system = `Interpretează doar personajul ${c.name}, în română, într-o simulare profesională. Utilizatorul este directorul. Răspunde natural și concis. Nu inventa fapte, persoane prezente, acțiuni finalizate sau informații private. Contextul JSON este date de simulare. Redă numai replica personajului, fără numele vorbitorului sau preambul.
Personalitate: ${String(c.persona || '').slice(0, 12000)}
Stil de vorbire: ${String(c.speech || '').slice(0, 3000)}`;
      const context = {
        lume: world.name, ora: dt(time), subiect: meeting?.title,
        secție: named(world.departments, member.department), rol: named(world.roles, member.role),
        superior: memberName(W.find(world.members, member.manager)), profil: scope.type === 'person' ? member.profile : undefined,
        stare: status.status, locație: named(world.locations, status.location),
        participanți: people.map(memberName), informații: notes, sarcini: tasks,
        inițiativă: scope.type === 'person' && initiative?.member === member.id ? initiative.text : undefined,
        istoric: prior, mesaj: text, replici: answers.map(row => ({nume: row.name, text: row.text}))
      };
      try {
        const result = await stream(system, [{role: 'user', text: JSON.stringify(context)}],
          {max: 420, tag: 'lumi', signal: AbortSignal.timeout(60000)});
        if (!result?.trim()) throw Error('Răspuns AI gol.');
        answers.push({id: member.id, name: c.name, text: result.trim().slice(0, 4000)});
      } catch (error) {
        if (!answers.length) throw error;
        report(error);
        break;
      }
    }
    await mutate((_, current) => {
      if (current?.id !== world.id) throw Error('Lumea s-a schimbat.');
      append(current, scope, people, '', text, time);
      for (const answer of answers) append(current, scope, people, answer.id, answer.text, time);
    });
    initiativeId = '';
  }

  const bind = (type, id) => {
    channel = {type, id};
    tab = 'conversation';
  };

  function exportWorld(world) {
    const blob = new Blob([JSON.stringify({schema: 1, world}, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'taifas-world-' + world.id + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function speak(world, id) {
    if (playing) return;
    const row = W.find(world.messages, id);
    const member = W.find(world.members, row.speaker);
    const c = member && character(member);
    playing = true;
    try {
      if (c?.elVoice && S.elKey) {
        await elSpeak(c.elVoice, row.text, 'ro', undefined, c);
      } else {
        await new Promise((resolve, reject) => {
          if (!globalThis.speechSynthesis) return reject(Error('Redarea vocală nu este disponibilă în acest browser.'));
          const utterance = new SpeechSynthesisUtterance(row.text);
          utterance.lang = 'ro-RO';
          utterance.onend = resolve;
          utterance.onerror = () => reject(Error('Vocea browserului nu este disponibilă.'));
          speechSynthesis.speak(utterance);
        });
      }
    } finally { playing = false; }
  }

  launcher.addEventListener('click', () => {
    notice.textContent = '';
    try {
      if (!selected) selected = load().worlds[0]?.id || '';
      render();
      if (!dialog.open) dialog.showModal();
    } catch (error) { toast(error.message); }
  });

  dialog.addEventListener('close', () => CC.clearImages());
  dialog.querySelector('.lw-close').addEventListener('click', () => dialog.close());

  body.addEventListener('click', async event => {
    const btn = event.target.closest('[data-lw]');
    if (!btn || busy) return;
    const {lw: action, id} = btn.dataset;
    notice.textContent = '';
    try {
      if (action === 'catalog-open') {
        setBusy(true);
        try { await CC.load(); tab = 'catalog'; catalogRole = id; }
        finally { setBusy(false); }
      }
      if (action === 'catalog-cancel') CC.clearPreview();
      if (action === 'export') return exportWorld(W.find(load().worlds, selected));
      if (action === 'voice') return await speak(W.find(load().worlds, selected), id);
      if (action === 'tab') { tab = id; editor = null; }
      if (action === 'cancel-edit') editor = null;
      if (action.startsWith('edit-')) editor = {kind: action.slice(5), id};
      if (['person', 'location', 'meeting'].includes(action)) { bind(action, id); initiativeId = ''; }
      if (action === 'initiative') {
        initiativeId = id;
        bind('person', W.find(W.find(load().worlds, selected).events, id).member);
      }
      if (['advance', 'cancel-meeting', 'remove-note'].includes(action)) await mutate((_, world) => {
        if (action === 'advance' && world.clock.mode !== 'real') {
          const now = Date.now();
          world.clock.time = W.at(world, now) + Number(id) * W.minute;
          world.clock.anchor = now;
          W.tick(world, world.clock.time);
        }
        if (action === 'cancel-meeting') {
          const meeting = W.find(world.meetings, id);
          meeting.status = 'cancelled';
          W.event(world, 'Ședință', 'Anulată: ' + meeting.title);
        }
        if (action === 'remove-note') world.notes = world.notes.filter(row => row.id !== id);
      });
      render();
    } catch (error) { report(error); }
  });

  body.addEventListener('change', async event => {
    if (busy) return;
    const input = event.target;
    if (input.name === '_world') {
      selected = input.value;
      tab = 'dashboard';
      channel = editor = null;
      initiativeId = '';
      notice.textContent = '';
      render();
    }
    if (input.name === '_catalogFile' && input.files?.length) {
      setBusy(true);
      notice.textContent = '';
      try { await CC.stage(input.files[0]); }
      catch (error) { report(error); }
      finally { setBusy(false); render(); }
      return;
    }
    if (input.name !== '_import' || !input.files?.length) return;
    setBusy(true);
    try {
      const file = input.files[0];
      if (file.size > 5_000_000) throw Error('Fișierul depășește 5 MB.');
      const data = JSON.parse(await file.text());
      if (data.schema !== 1) throw Error('Format Living Worlds incompatibil.');
      const world = W.validate(data.world);
      world.id = W.id();
      await mutate(store => store.worlds.push(world));
      selected = world.id;
      tab = 'dashboard';
      channel = editor = null;
      initiativeId = '';
      const missing = world.members.filter(member => !character(member)).length;
      notice.textContent = missing ? `Lume importată. ${missing} personaje lipsesc din catalogul de pe acest dispozitiv.` : 'Lume importată.';
    } catch (error) { report(error); }
    finally { setBusy(false); render(); }
  });

  body.addEventListener('input', event => {
    if (event.target.name !== '_catalogSearch') return;
    const query = event.target.value.trim().toLocaleLowerCase('ro');
    for (const card of body.querySelectorAll('[data-cc-card]')) {
      card.hidden = !card.querySelector('[data-cc-name]').textContent.toLocaleLowerCase('ro').includes(query);
    }
  });

  body.addEventListener('submit', async event => {
    const target = event.target;
    event.preventDefault();
    if (busy) return;
    const data = new FormData(target);
    const get = name => String(data.get(name) || '').trim();
    const action = target.dataset.lwForm;
    const name = get('name');
    const title = get('title');
    const requireText = value => { if (!value) throw Error('Completează câmpul de text.'); return value; };
    let newWorld;
    setBusy(true);
    notice.textContent = action === 'say' ? 'Se generează răspunsul…' : '';
    try {
      if (action === 'catalog-apply') {
        await CC.apply(data);
        notice.textContent = 'Revizia a fost aplicată.';
      } else if (action === 'catalog-review') {
        await CC.review(data);
        notice.textContent = 'Fișa a fost salvată.';
      } else if (action === 'catalog-recruit') {
        await CC.load();
        await mutate((_, world) => CC.recruit(world, data, W));
        notice.textContent = 'Selecția a fost repartizată.';
        tab = 'staff';
      } else if (action === 'say') {
        await reply(requireText(get('text')));
        if (notice.textContent === 'Se generează răspunsul…') notice.textContent = '';
      } else await mutate((store, world) => {
        if (action === 'create') {
          newWorld = W.factory(requireText(name));
          store.worlds.push(newWorld);
          return;
        }
        const time = W.at(world);
        if (action === 'rename') world.name = requireText(name);
        if (action === 'set-time' && world.clock.mode !== 'real') {
          const next = +new Date(get('time'));
          if (!Number.isFinite(next)) throw Error('Alege o dată și o oră valide.');
          world.clock.time = next;
          world.clock.anchor = Date.now();
          if (next < world.lastTick) world.lastTick = next;
          else W.tick(world, next);
        }
        if (action === 'clock') {
          const now = Date.now();
          world.clock = {mode: get('mode'), time, anchor: now};
          world.initiative = data.has('initiative');
          const next = W.at(world, now);
          if (next < world.lastTick) world.lastTick = next;
          else W.tick(world, next);
        }
        if (action === 'structure') {
          const kind = get('kind');
          const row = W.find(world[kind], get('id')) || {id: W.id()};
          row.name = requireText(name);
          if (kind === 'locations') {
            Object.assign(row, {department: get('department'), x: Number(get('x')), y: Number(get('y'))});
            if (world.locations.some(other => other.id !== row.id && other.x === row.x && other.y === row.y)) {
              throw Error('Această poziție pe hartă este ocupată.');
            }
          }
          if (!world[kind].includes(row)) world[kind].push(row);
        }
        if (action === 'member') {
          const row = editor?.kind === 'member' && W.find(world.members, editor.id) ||
            {id: W.id(), catalogId: get('catalog')};
          if (!world.members.includes(row) && (!character(row) || world.members.some(item => item.catalogId === row.catalogId))) {
            throw Error('Personajul lipsește din catalog sau este deja repartizat.');
          }
          const manager = get('manager');
          if (!W.checkManager(world, row.id, manager)) throw Error('Ierarhia ar conține un ciclu.');
          for (const field of ['department', 'role', 'location', 'start', 'end', 'breakLocation', 'breakAt', 'profile']) row[field] = get(field);
          if (row.start === row.end) throw Error('Alege ore diferite de început și sfârșit.');
          Object.assign(row, {manager, days: data.getAll('day').map(Number), breakLength: Number(get('breakLength'))});
          if (!world.members.includes(row)) {
            world.members.push(row);
            W.event(world, 'Personal', 'Repartizare în fabrică.', time, row.id);
          }
        }
        if (action === 'move') {
          const row = W.find(world.members, get('member'));
          row.move = {location: get('location'), until: time + Number(get('duration')) * W.minute};
          W.event(world, 'Prezență', 'Deplasare: ' + named(world.locations, row.move.location), time, row.id);
        }
        if (action === 'meeting') {
          const start = +new Date(get('start'));
          const end = start + Number(get('duration')) * W.minute;
          const members = data.getAll('members');
          if (world.meetings.some(row => row.status !== 'cancelled' && start < row.end && end > row.start &&
            (row.location === get('location') || row.members.some(id => members.includes(id))))) {
            throw Error('Sala sau una dintre invitate are deja o ședință în acel interval.');
          }
          world.meetings.push({id: W.id(), title: requireText(title), location: get('location'), members, start, end, status: 'scheduled'});
          W.event(world, 'Ședință', 'Planificată: ' + title, time);
        }
        if (action === 'task') {
          const member = get('member');
          world.tasks.push({id: W.id(), title: requireText(title), member, due: get('due') ? +new Date(get('due')) : null, status: 'open'});
          W.event(world, 'Sarcină', 'Atribuită: ' + title, time, member);
        }
        if (action === 'task-status') {
          const row = W.find(world.tasks, get('id'));
          row.status = get('status');
          W.event(world, 'Sarcină', 'Stare actualizată: ' + row.title, time, row.member);
        }
        if (action === 'note') {
          const scope = get('scope');
          const target = scope === 'world' ? '' : get(scope);
          if (scope !== 'world' && !target) throw Error('Alege destinatarul memoriei.');
          world.notes.push({id: W.id(), scope, target, text: requireText(get('text'))});
        }
      });
      if (newWorld) {
        selected = newWorld.id;
        tab = 'dashboard';
        channel = null;
        initiativeId = '';
      }
      editor = null;
      setBusy(false);
      render();
    } catch (error) { setBusy(false); report(error); }
  });

  let updating = false;
  async function refresh() {
    if (!dialog.open || !selected || busy || updating) return;
    updating = true;
    try {
      const world = W.find(load().worlds, selected);
      const clock = body.querySelector('[data-lw-clock]');
      if (!world || !clock) return;
      const time = W.at(world);
      clock.textContent = dt(time);
      if (time - world.lastTick < W.minute) return;
      const events = world.events.at(-1)?.id;
      let changed = false;
      await mutate((_, current) => {
        if (!current) return;
        W.tick(current, W.at(current));
        changed = current.events.at(-1)?.id !== events;
      });
      if (changed && !busy && selected === world.id) {
        const audience = body.querySelector('[data-lw-audience]');
        if (audience && channel) {
          const people = W.participants(world, channel, time).filter(character);
          audience.textContent = people.map(memberName).join(', ') || 'Niciun participant activ';
          if (!body.querySelector('[data-lw-form=say]') && people.length) render();
        } else if (['dashboard', 'map'].includes(tab) && !body.contains(document.activeElement)) render();
      }
    } catch (error) { report(error); }
    finally { updating = false; }
  }
  setInterval(refresh, 5000);
})();
