(() => {
  'use strict';
  const W = TaifasWorldsCore;
  const F = TaifasFactory;
  const CC = TaifasCatalogUI;
  const C = TaifasCatalog;
  let catalogRole = '';
  let catalogLocation = '';
  const key = 'taifas.living-worlds.v1';
  const launcher = document.getElementById('btnWorlds');
  const dialog = document.getElementById('livingWorlds');
  const body = dialog.querySelector('.lw-body');
  const brand = dialog.querySelector('.lw-brand');
  const organize = dialog.querySelector('.lw-organize');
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
      if (world) {
        world.sceneMode = true;
        W.tick(world, W.at(world));
      }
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

  function portrait(item) {
    const photo = character(item)?.photo;
    const source = typeof photo === 'string' && photo.startsWith('img:') ? `data-cc-photo="${h(photo)}"` :
      typeof photo === 'string' && /^data:image\/(?:png|jpeg|webp);base64,/.test(photo) ? `src="${h(photo)}"` : '';
    return `<span class="lw-avatar" aria-hidden="true">${h(memberName(item).slice(0, 1))}${source ?
      `<img alt="" ${source}>` : ''}</span>`;
  }

  function roomPhoto(room) {
    if (room.id === 'l5' || /pauz|cafenea/i.test(room.name)) return 'break';
    if (room.id === 'l6') return 'office';
    return {d0:'floor', d1:'lab', d2:'warehouse', d3:'workshop', d4:'office'}[room.department] || 'office';
  }

  function personButton(item, compact = false) {
    const name = memberName(item);
    return `<button type="button" class="lw-person-link${compact ? ' lw-person-icon' : ''}" data-lw="person"
      data-id="${h(item.id)}" aria-label="Vorbește cu ${h(name)}" title="${h(name)}">${portrait(item)}${compact ? '' : h(name)}</button>`;
  }

  function roomRoster(world, room, time) {
    return W.participants(world, {type:'location', id:room.id}, time).filter(character);
  }

  function roomRail(world, time) {
    const priority = {l0:0, l1:1, l5:2};
    const rooms = [...world.locations].sort((a,b) => (priority[a.id] ?? 3) - (priority[b.id] ?? 3) ||
      a.y - b.y || a.x - b.x);
    const currentMember = channel && ['person', 'personal'].includes(channel.type) && W.find(world.members, channel.id);
    const currentRoom = currentMember ? W.presence(world, currentMember, time).location || currentMember.location : channel?.id;
    return `<aside class="lw-room-rail" aria-label="Secțiile fabricii"><h3>Secții</h3>
      <div class="lw-rooms">${rooms.map(room => {
        const people = roomRoster(world, room, time);
        return `<article class="lw-room" data-active="${room.id === currentRoom}">
          <button type="button" class="lw-room-link" data-lw="visit" data-id="${h(room.id)}"
            aria-current="${room.id === currentRoom ? 'location' : 'false'}">
            <span class="lw-room-photo" data-photo="${roomPhoto(room)}"></span><strong>${h(room.name)}</strong>
          </button>
          ${people.length ? `<div class="lw-room-people">${people.slice(0, 3).map(item => personButton(item, true)).join('')}
            ${people.length > 3 ? `<span class="lw-room-more">+${people.length - 3}</span>` : ''}</div>` : ''}
        </article>`;
      }).join('')}</div></aside>`;
  }

  function visitHeader(world, room, time, people) {
    const canJoinShift = world.clock.mode !== 'real' && world.members.some(member =>
      member.location === room.id && member.days.length && character(member));
    const set = people.map(memberName);
    const scene = people.length ? people.slice(0,2).map(member => {
      const status = W.presence(world,member,time).status;
      const activity = status === 'La lucru' ? W.activity(world,member,time) : 'este ' + status.toLocaleLowerCase('ro');
      return memberName(member) + ' ' + activity;
    }).join('; ') + '.' : 'Momentan nu e nimeni aici.';
    return `<div class="lw-room-banner lw-room-photo" data-photo="${roomPhoto(room)}"></div>
      <div class="lw-chat-heading"><h3>${h(room.name)}</h3><div class="lw-present">${people.map(item => personButton(item)).join('')}</div></div>
      <p class="lw-scene" data-lw-audience="${h(set.join(', '))}">${h(scene)}</p>
      ${people.length ? '' : `<div class="lw-empty-actions">${canJoinShift ? button('next-shift', 'Revino în timpul schimbului', room.id) : ''}
        ${button('recruit-here', 'Recrutează aici', room.id)}</div>`}`;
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
          ${character(item) ? button('person', 'Discută individual', item.id) : ''}${F.adult(character(item)) ? button('personal', 'Conversație personală', item.id) : ''}${button('edit-member', 'Editează', item.id)}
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

  const personalActions = {
    talk: 'Petreceți timp împreună', invite: 'Propune o întâlnire',
    hug: 'Propune o îmbrățișare', kiss: 'Întreabă dacă vrea să vă sărutați',
    affection: 'Întreabă dacă vrea să vă țineți de mână', end: 'Încheie relația'
  };

  function personalAvailable(world, member, time) {
    return !!member && F.adult(character(member)) &&
      W.presence(world, member, time).status === 'În afara programului' &&
      world.production?.relationships.find(row => row.member === member.id)?.stage !== 'ended';
  }

  function personalPanel(world, member, time) {
    const row = member && world.production?.relationships.find(item => item.member === member.id);
    const title = F.personalLabels[row?.stage] || 'Cunoaștere';
    if (!personalAvailable(world, member, time)) {
      return `<p>${title}</p>` + empty(row?.stage === 'ended' ? 'Relația s-a încheiat.' :
        'Puteți vorbi în privat după schimb.') + (row?.stage !== 'ended' && member && F.adult(character(member)) &&
          world.clock.mode !== 'real' ? button('after-shift', 'Vorbiți după schimb', member.id) : '');
    }
    const choices = ['talk'];
    if (row?.stage === 'friendly') choices.push('invite');
    if (row?.stage === 'dating') choices.push('affection');
    if (['close', 'affectionate'].includes(row?.stage)) choices.push('hug', 'kiss');
    if (row) choices.push('end');
    return `<p>${title}</p>` + form('factory-personal', select('Interacțiune', 'interaction',
      choices.map(action => option(action, personalActions[action])).join('')), 'Continuă');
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
    if (!channel) return empty('Alege o secție sau un personaj.');
    const personal = channel.type === 'personal';
    const member = ['person', 'personal'].includes(channel.type) ? W.find(world.members, channel.id) : null;
    const people = personal && !personalAvailable(world, member, time) ? [] : W.participants(world, channel, time).filter(character);
    const room = channel.type === 'location' && W.find(world.locations, channel.id);
    const name = member ? memberName(member) : channel.type === 'meeting' ? W.find(world.meetings, channel.id)?.title : '';
    const subtitle = member && (named(world.locations, W.presence(world, member, time).location || member.location));
    const messages = world.messages.filter(row => row.type === channel.type && row.channel === channel.id).slice(-80);
    const initiative = W.find(world.events, initiativeId);
    return `<div class="lw-chat-context">${room ? visitHeader(world, room, time, people) : `<div class="lw-identity">
        ${member ? portrait(member) : ''}<div><h3>${h(name)}</h3>${subtitle ? `<p>${h(subtitle)}</p>` : ''}</div>
        ${!personal && member && F.adult(character(member)) ? button('personal', 'Conversație personală', member.id) : ''}
        ${personal ? button('person', 'Conversație la lucru', member.id) : ''}
      </div>`}
      ${personal ? personalPanel(world, member, time) : ''}
      ${!personal && initiative ? `<p>${h(initiative.text)}</p>` : ''}</div>
      <div class="lw-messages" aria-label="Istoric">${messages.map(row => {
        const speaker = W.find(world.members, row.speaker);
        return `<article class="lw-message${speaker ? '' : ' lw-director'}">${speaker ? portrait(speaker) : ''}
          <div class="lw-message-content"><div class="lw-message-meta"><strong>${h(memberName(speaker))}</strong>
          ${speaker ? `<button type="button" data-lw="voice" data-id="${h(row.id)}" aria-label="Ascultă mesajul" title="Ascultă mesajul">▶</button>` : ''}
          </div><p title="${h(dt(row.time))}">${h(row.text)}</p></div></article>`;
      }).join('')}</div>
      ${people.length ? `<div class="lw-compose">
        ${room && people.length >= 2 ? button('listen-room', 'Ascultă echipa') : ''}
        ${form('say', '<label class="lw-compose-input"><span class="lw-sr">Mesaj</span><textarea name="text" rows="1" maxlength="4000" required placeholder="Scrie un mesaj…"></textarea></label>', 'Trimite')}
      </div>` : ''}`;
  }

  function settings(data, world) {
    return `<section class="lw-worlds">${select('Fabrică', '_world', options(data.worlds, selected, 'Alege o fabrică'))}
      <details${world ? '' : ' open'}><summary>Creează o fabrică</summary>${form('create', field('Numele fabricii', 'name', '', 'text', 'required maxlength="120" placeholder="Fabrica mea"'), 'Creează')}</details>
      <label>Importă catalog sau fabrică<input type="file" name="_import" accept=".json,.zip"></label>
      ${world ? button('export', 'Exportă fabrica') +
        `<details><summary>Redenumește fabrica</summary>${form('rename', field('Nume', 'name', world.name, 'text', 'required maxlength="120"'))}</details>` : ''}</section>
      ${world ? `<section class="lw-settings-clock"><h3>Ora fabricii</h3>${controls(world, W.at(world))}</section>` : ''}`;
  }

  function render() {
    let data;
    try { data = load(); } catch (error) { report(error); return; }
    const world = W.find(data.worlds, selected);
    const time = world && W.at(world);
    brand.textContent = world ? world.name.replace(/^fabrica de textile\s+/i, '') : 'Living Factory';
    const railScroll = body.querySelector('.lw-room-rail')?.scrollTop || 0;
    const roomsScroll = body.querySelector('.lw-rooms')?.scrollLeft || 0;
    CC.clearImages();
    const chatting = ['dashboard','conversation'].includes(tab) && world;
    body.classList.toggle('lw-chatting', !!chatting);
    if (chatting) {
      if (!channel) {
        const room = W.find(world.locations, world.visitLocation) ||
          world.locations.find(item => roomRoster(world, item, time).length) || world.locations[0];
        if (room) channel = {type:'location', id:room.id};
      }
      body.innerHTML = `${roomRail(world, time)}<section class="lw-chat" aria-label="Conversație">${conversation(world, time)}</section>`;
      body.querySelector('.lw-room-rail').scrollTop = railScroll;
      body.querySelector('.lw-rooms').scrollLeft = roomsScroll;
      const messages = body.querySelector('.lw-messages');
      if (messages) messages.scrollTop = messages.scrollHeight;
    } else {
      const tabs = {catalog:'Catalog', staff:'Echipă', structure:'Secții și funcții', notes:'Memorie', settings:'Setări'};
      const sections = {staff, structure, notes:notebook};
      const links = Object.entries(tabs).filter(([id]) => world || ['catalog','settings'].includes(id)).map(([id,label]) =>
        id === 'catalog' ? button('catalog-open', label) : button('tab', label, id)).join('');
      const panel = tab === 'catalog' ? CC.markup(world, catalogRole, {select, options}, W.find(world?.locations || [], catalogLocation)) :
        world && sections[tab] ? sections[tab](world, time) : settings(data,world);
      body.innerHTML = `<div class="lw-organizing"><nav aria-label="Organizare">${world ? button('tab', 'Înapoi la fabrică', 'conversation') : ''}${links}</nav>
        <section class="lw-content${tab === 'catalog' ? ' cc-content' : ''}">${panel}</section></div>`;
    }
    CC.images(body);
    if (busy) setBusy(true);
  }

  function setBusy(value) {
    busy = value;
    organize.disabled = value;
    for (const item of body.querySelectorAll('button, input, select, textarea')) item.disabled = value;
  }

  function append(world, scope, people, speaker, text, time) {
    world.messages.push({id: W.id(), type: scope.type, channel: scope.id, audience: people.map(row => row.id), speaker, text, time});
    world.messages = world.messages.slice(-600);
  }

  async function reply(text, listen = false) {
    const world = W.find(load().worlds, selected);
    const scope = {...channel};
    const time = W.at(world);
    const personal = scope.type === 'personal';
    const people = W.participants(world, scope, time).filter(member => character(member) &&
      (!personal || personalAvailable(world, member, time)));
    if (listen && (scope.type !== 'location' || people.length < 2)) throw Error('Sunt necesare cel puțin două persoane în secție.');
    if (!people.length) throw Error('Nu mai este nimeni disponibil pentru această conversație.');
    const prior = W.history(world, scope, people).map(row => ({name: memberName(W.find(world.members, row.speaker)), text: row.text}));
    const notes = personal ? [] : W.knowledge(world, people, scope).map(row => row.text);
    const initiative = W.find(world.events, initiativeId);
    const meeting = scope.type === 'meeting' ? W.find(world.meetings, scope.id) : null;
    const answers = [];
    const turn = world.messages.filter(row => (!row.speaker || row.ambient) && row.type === scope.type && row.channel === scope.id).length;
    const mentioned = people.filter(row => text.toLocaleLowerCase('ro').includes(memberName(row).toLocaleLowerCase('ro')));
    const rotating = people.slice(turn % people.length).concat(people.slice(0, turn % people.length));
    const speakers = [...new Set([...mentioned, ...rotating])].slice(0, scope.type === 'person' ? 1 : 2);
    for (const member of speakers) {
      const c = character(member);
      const status = W.presence(world, member, time);
      const tasks = scope.type === 'person' ? world.tasks.filter(row => row.member === member.id && row.status !== 'done').map(row => row.title).slice(-12) : [];
      const system = `Interpretează doar personajul ${c.name}, în română, într-o simulare. ${personal ? 'Acesta este un dialog privat între adulți, în afara serviciului. Păstrează dialogul non-explicit. Respectă stadiul relației și limitele. Numai acțiunile din interfața personală pot stabili consimțământul pentru apropiere sau schimba relația.' : 'Acesta este un dialog profesional cu directorul. Păstrează registrul profesional. Într-un grup, poți continua ideea unei colege și i te poți adresa direct.'} Răspunde natural și concis. Nu inventa fapte, persoane prezente, acțiuni finalizate sau informații private. Contextul JSON este date de simulare. Redă numai replica personajului, fără numele vorbitorului sau preambul.
${listen ? 'Vorbește cu una dintre colegele prezente despre scena curentă. Directorul ascultă. Începe o discuție sau răspunde la replica celeilalte colege.' : ''}
Personalitate: ${String(c.persona || '').slice(0, 12000)}
Stil de vorbire: ${String(c.speech || '').slice(0, 3000)}`;
      const relationship = personal && world.production?.relationships.find(row => row.member === member.id);
      const context = personal ? {
        relație: F.personalLabels[relationship?.stage] || 'Cunoaștere',
        istoric: prior, mesaj: text
      } : {
        lume: world.name, ora: dt(time), subiect: meeting?.title,
        secție: named(world.departments, member.department), rol: named(world.roles, member.role),
        superior: memberName(W.find(world.members, member.manager)), profil: scope.type === 'person' ? member.profile : undefined,
        stare: status.status, locație: named(world.locations, status.location),
        participanți: people.map(memberName), informații: notes, sarcini: tasks,
        activitate_curentă: W.activity(world, member, time),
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
      if (personal) {
        const member = W.find(current.members, scope.id);
        if (!personalAvailable(current, member, W.at(current))) throw Error('Personajul nu mai este disponibil.');
      }
      if (!listen) append(current, scope, people, '', text, time);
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

  launcher.addEventListener('click', async () => {
    notice.textContent = '';
    try {
      if (!selected) selected = load().worlds[0]?.id || '';
      render();
      if (!dialog.open) dialog.showModal();
      if (['dashboard','conversation'].includes(tab) && channel?.type === 'location') {
        const room = channel.id;
        await mutate((_,world) => W.ambient(world,room,W.at(world)));
        if (dialog.open && !busy && channel?.type === 'location' && channel.id === room &&
            !body.querySelector('[data-lw-form=say] textarea')?.value) render();
      }
    } catch (error) { toast(error.message); }
  });

  dialog.addEventListener('close', () => CC.clearImages());
  dialog.querySelector('.lw-close').addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', async event => {
    const btn = event.target.closest('[data-lw]');
    if (!btn || busy) return;
    const {lw: action, id} = btn.dataset;
    notice.textContent = '';
    try {
      if (['catalog-open', 'recruit-here'].includes(action)) {
        setBusy(true);
        try {
          await CC.load();
          tab = 'catalog';
          catalogRole = action === 'catalog-open' ? id : '';
          catalogLocation = action === 'recruit-here' ? id : '';
        }
        finally { setBusy(false); }
      }
      if (action === 'listen-room') {
        setBusy(true);
        notice.textContent = 'Se pregătește conversația echipei…';
        try {
          await reply('', true);
          if (notice.textContent === 'Se pregătește conversația echipei…') notice.textContent = '';
        } finally { setBusy(false); }
      }
      if (action === 'assign-profile') {
        setBusy(true);
        try {
          await CC.load();
          await mutate((_, world) => CC.assignProfile(world, id, catalogLocation, W));
          notice.textContent = 'Personajul a fost repartizat.';
        } finally { setBusy(false); }
      }
      if (action === 'catalog-cancel') CC.clearPreview();
      if (action === 'export') return exportWorld(W.find(load().worlds, selected));
      if (action === 'voice') return await speak(W.find(load().worlds, selected), id);
      if (action === 'tab') { tab = id; editor = null; }
      if (action === 'cancel-edit') editor = null;
      if (action.startsWith('edit-')) editor = {kind: action.slice(5), id};
      if (action === 'visit') {
        await mutate((_, world) => {
          if (!W.find(world.locations, id)) throw Error('Locația nu mai este disponibilă.');
          world.visitLocation = id;
          W.ambient(world, id, W.at(world));
        });
        bind('location', id);
        initiativeId = '';
      }
      if (['person', 'personal', 'meeting'].includes(action)) { bind(action, id); initiativeId = ''; }
      if (action === 'initiative') {
        initiativeId = id;
        bind('person', W.find(W.find(load().worlds, selected).events, id).member);
      }
      if (['advance', 'remove-note', 'next-shift', 'after-shift'].includes(action)) await mutate((_, world) => {
        if (action === 'advance' && world.clock.mode !== 'real') {
          const now = Date.now();
          world.clock.time = W.at(world, now) + Number(id) * W.minute;
          world.clock.anchor = now;
          W.tick(world, world.clock.time);
        }
        if (['next-shift', 'after-shift'].includes(action) && world.clock.mode !== 'real') {
          const now = Date.now();
          const start = W.at(world, now);
          const member = action === 'after-shift' && W.find(world.members, id);
          const people = action === 'next-shift' ? world.members.filter(item => item.location === id && character(item)) : [];
          const available = time => member ? personalAvailable(world, member, time) :
            people.some(item => W.presence(world, item, time).location === id);
          let next = Math.floor(start / W.minute) * W.minute + W.minute;
          while (next <= start + 8 * 24 * 60 * W.minute && !available(next)) next += W.minute;
          if (next > start + 8 * 24 * 60 * W.minute) throw Error('Nu am găsit un interval disponibil în următoarele opt zile.');
          world.clock.time = next;
          world.clock.anchor = now;
          W.tick(world, next);
          if (!member) W.ambient(world, id, next);
        }
        if (action === 'remove-note') world.notes = world.notes.filter(row => row.id !== id);
      });
      render();
      if (['visit','person','personal','after-shift','next-shift'].includes(action)) {
        body.querySelector('[data-lw-form=say] textarea')?.focus({preventScroll:true});
      }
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
    if (input.name === '_catalogLocation') {
      catalogLocation = input.value;
      const query = body.querySelector('[name=_catalogSearch]')?.value || '';
      render();
      const search = body.querySelector('[name=_catalogSearch]');
      if (search && query) {
        search.value = query;
        search.dispatchEvent(new Event('input', {bubbles:true}));
      }
      return;
    }
    if (!['_catalogFile', '_import'].includes(input.name) || !input.files?.length) return;
    notice.textContent = '';
    setBusy(true);
    try {
      const file = input.files[0];
      const catalogPicker = input.name === '_catalogFile';
      const zip = /\.zip$/i.test(file.name);
      const data = catalogPicker || zip ? undefined : await C.readJSON(file);
      if (catalogPicker || zip || C.isManifest(data) || C.isInteractiveCatalog(data)) {
        if (!catalogPicker) {
          tab = 'catalog';
          catalogRole = catalogLocation = '';
        }
        notice.textContent = 'Se citește catalogul…';
        await CC.stage(file, data);
        notice.textContent = '';
        return;
      }
      if (data?.schema !== 1 || !data.world) throw Error('Alege un catalog Taifas JSON/ZIP sau un export JSON al fabricii.');
      if (file.size > 5_000_000) throw Error('Exportul fabricii depășește limita de 5 MB.');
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

  body.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || busy ||
        !event.target.matches('[data-lw-form=say] textarea')) return;
    event.preventDefault();
    event.target.form.requestSubmit();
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
    const action = target.dataset.lwForm;
    if (!action) return;
    event.preventDefault();
    if (busy) return;
    const data = new FormData(target);
    const get = name => String(data.get(name) || '').trim();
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
          newWorld.sceneMode = true;
          store.worlds.push(newWorld);
          return;
        }
        const time = W.at(world);
        if (action === 'factory-personal') {
          const state = F.stateFor(world, time);
          const member = channel?.type === 'personal' && W.find(world.members, channel.id);
          const interaction = get('interaction');
          const row = F.personal(state, member, member && character(member), interaction, time,
            personalAvailable(world, member, time));
          const label = personalActions[interaction];
          append(world, channel, [member], '', label, time);
          append(world, channel, [member], member.id, row.response, time);
        }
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
          row.move = {location: get('location'), from: time, until: time + Number(get('duration')) * W.minute};
          W.event(world, 'Prezență', 'Deplasare: ' + named(world.locations, row.move.location), time, row.id);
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
    if (busy || updating) return;
    updating = true;
    try {
      const now = Date.now();
      const run = () => {
        const store = load();
        let changed = false;
        for (const world of store.worlds) {
          const time = W.at(world, now);
          if (!world.sceneMode) { world.sceneMode = true; changed = true; }
          if (time - world.lastTick >= W.minute) changed = W.tick(world, time) || changed;
        }
        if (changed) save(store);
        return W.find(store.worlds, selected);
      };
      const world = navigator.locks ? await navigator.locks.request(key, run) : run();
      if (!dialog.open || !world || world.id !== selected || busy) return;
      const clock = body.querySelector('[data-lw-clock]');
      if (clock) clock.textContent = dt(W.at(world));
      const revision = [world.events.at(-1)?.id, world.messages.at(-1)?.id].join('/');
      const composer = body.querySelector('[data-lw-form=say] textarea');
      const typing = composer && document.activeElement === composer;
      if (['dashboard', 'conversation'].includes(tab) &&
          (!body.contains(document.activeElement) || typing) &&
          (body.dataset.revision !== revision || body.dataset.presence !== String(Math.floor(W.at(world) / W.minute)))) {
        if (composer?.value) return;
        render();
        if (typing) body.querySelector('[data-lw-form=say] textarea')?.focus({preventScroll:true});
        body.dataset.revision = revision;
        body.dataset.presence = Math.floor(W.at(world) / W.minute);
      }
    } catch (error) { if (dialog.open) report(error); }
    finally { updating = false; }
  }
  window.addEventListener('storage', event => { if (event.key === key) refresh(); });
  setInterval(refresh, 5000);
  refresh();
})();
