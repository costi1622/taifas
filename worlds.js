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
  let profileId = '';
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
    return W.chatParticipants(world, {type:'location', id:room.id}, time).filter(character);
  }

  function roomRail(world, time) {
    const priority = {l0:0, l1:1, l5:2};
    const rooms = [...world.locations].sort((a,b) => (priority[a.id] ?? 3) - (priority[b.id] ?? 3) ||
      a.y - b.y || a.x - b.x);
    const currentMember = channel && ['person', 'personal'].includes(channel.type) && W.find(world.members, channel.id);
    const currentRoom = currentMember ? W.presence(world, currentMember, time).location || currentMember.location : channel?.id;
    const unread = [...new Set(world.messages.filter(row => row.story?.unread && row.channel !== currentMember?.id)
      .map(row => row.channel))].map(id => W.find(world.members,id)).filter(member => member && character(member));
    return `<aside class="lw-room-rail" aria-label="Secțiile fabricii"><h3>Secții</h3>
      ${unread.length ? `<div class="lw-inbox" aria-label="Mesaje noi">${unread.map(member =>
        button('person','Mesaj de la ' + memberName(member),member.id)).join('')}</div>` : ''}
      <div class="lw-crew-entry">${button('crew', 'Chat de grup · Toată echipa')}</div>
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
    const present = W.participants(world,{type:'location',id:room.id},time).filter(character);
    const scene = present.length ? present.slice(0,2).map(member => {
      const status = W.presence(world,member,time).status;
      const activity = status === 'La lucru' ? W.activity(world,member,time) : 'este ' + status.toLocaleLowerCase('ro');
      return memberName(member) + ' ' + activity;
    }).join('; ') + '.' : people.length ? 'În afara schimbului · poți scrie echipei.' : 'Secția încă nu are o echipă.';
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
        return `<article class="fx-punch"><span class="fx-stamp" data-s="${h(state.status)}">${h(state.status)}</span><h3>${h(memberName(item))}</h3><p>${[named(world.roles, item.role), named(world.departments, item.department)].filter(x => x !== '—').map(h).join(' · ') || 'Fără funcție'} · superior: ${h(memberName(W.find(world.members, item.manager)))}</p>
          <p>${h((item.days || [1,2,3,4,5]).length)} zile · ${h(item.start || '08:00')}–${h(item.end || '16:00')}${state.location ? ' · ' + h(named(world.locations, state.location)) : ''}</p>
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

  const relationshipModes = {normal:'Normală',friends:'Prietenească',work:'Profesională',romantic:'Romantică'};
  const personalActions = {
    talk: 'Petreceți timp împreună', invite: 'Propune o întâlnire',
    hug: 'Propune o îmbrățișare', kiss: 'Întreabă dacă vrea să vă sărutați',
    affection: 'Întreabă dacă vrea să vă țineți de mână', end: 'Încheie relația'
  };

  function personalAvailable(world, member) {
    return !!member && F.adult(character(member)) &&
      world.production?.relationships.find(row => row.member === member.id)?.stage !== 'ended';
  }

  function personalPanel(world, member) {
    const row = member && world.production?.relationships.find(item => item.member === member.id);
    const title = F.personalLabels[row?.stage] || 'Cunoaștere';
    if (!personalAvailable(world, member)) {
      return `<p>${title}</p>` + empty(row?.stage === 'ended' ? 'Relația s-a încheiat.' :
        'Apropierea este disponibilă între personaje adulte.');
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

  function profileLink(member) {
    return `<button type="button" class="lw-profile-link" data-lw="profile" data-id="${h(member.id)}"
      aria-label="Vezi profilul: ${h(memberName(member))}">${portrait(member)}</button>`;
  }

  function messagePhoto(key, label = 'Fotografie din conversație') {
    return `<img class="lw-message-photo" data-cc-photo="${h(key)}" alt="${label}" loading="lazy">`;
  }

  function profilePanel(world, member) {
    const c = character(member);
    const adult = F.adult(c);
    const optionsMode = Object.entries(relationshipModes).filter(([id]) => adult || id !== 'romantic')
      .map(([id,label]) => option(id,label,relationshipMode(world,member))).join('');
    const level = member.chatCloseness ?? Math.max(0,relOf(c).lv - 1);
    const photos = CC.profilePhotos(c);
    return `<aside class="lw-profile-panel" aria-label="Profilul personajului">
      <div class="lw-profile-top">${portrait(member)}<div><h3>${h(c.name)}</h3>
      <p>${h([named(world.roles,member.role),named(world.locations,member.location),c.photoAgeManual ?
        c.photoAgeManual + ' ani' : ''].filter(value => value && value !== '—').join(' · '))}</p></div>
      ${button('close-profile','Închide profilul')}</div>
      ${c.tag ? `<p>${h(c.tag)}</p>` : ''}
      ${c.persona ? `<details><summary>Despre personaj</summary><p>${h(c.persona)}</p></details>` : ''}
      ${photos.length ? `<div class="lw-profile-gallery">${photos.slice(0,6).map(key => messagePhoto(key,'Fotografie din profil')).join('')}</div>` : ''}
      ${form('chat-relationship', `<input type="hidden" name="member" value="${h(member.id)}">` +
        select('Relația voastră','mode',optionsMode) + select('Cât de apropiați sunteți','closeness',
          RELS.map((row,i) => option(i,row[1],level)).join('')),'Salvează relația')}
      <div class="lw-profile-actions">${button('person','Deschide chatul',member.id)}${button('full-profile','Profil complet',member.id)}</div>
    </aside>`;
  }

  function relationshipMode(world, member) {
    const c = character(member);
    if (member.chatMode) return member.chatMode === 'romantic' && !F.adult(c) ? 'normal' : member.chatMode;
    const stage = world.production?.relationships.find(row => row.member === member.id)?.stage;
    return F.adult(c) && ['dating','close','affectionate'].includes(stage) ? 'romantic' : stage === 'friendly' ? 'friends' : 'normal';
  }

  const storyLabels = {arrival:'În secție',memory:'A revenit la discuție',hello:'Ți-a scris',offer:'Propunere'};
  const storyResponses = {open:'',accepted:'Acceptată',declined:'Refuzată'};

  function storyPreference(world,member) {
    const c = character(member);
    return c ? {mode:relationshipMode(world,member), adult:F.adult(c)} : null;
  }

  function offerChoices(row, member, world, time) {
    if (!member || row.story?.kind !== 'offer') return '';
    const status = storyResponses[row.story.state];
    if (status) return `<small class="lw-story-status">${status}</small>`;
    if (time < row.time || time - row.time >= 24 * 60 * W.minute || !F.adult(character(member)) ||
        relationshipMode(world,member) !== 'romantic') return '<small class="lw-story-status">Propunerea nu mai este activă</small>';
    return `<form class="lw-story-choice" data-lw-form="story-answer">
      <input type="hidden" name="message" value="${h(row.id)}">
      <button name="answer" value="accept">Da, mi-ar plăcea</button>
      <button name="answer" value="decline">Nu acum</button>
    </form>`;
  }

  function conversation(world,time) {
    if (!channel) return empty('Alege o secție sau un personaj.');
    const member = channel.type === 'person' && W.find(world.members,channel.id);
    const people = W.chatParticipants(world,channel,time).filter(character);
    const room = channel.type === 'location' && W.find(world.locations,channel.id);
    const name = member ? memberName(member) : channel.type === 'crew' ? 'Chat de grup · Toată echipa' :
      W.find(world.meetings,channel.id)?.title || '';
    const subtitle = member && named(world.locations,W.presence(world,member,time).location || member.location);
    const messages = W.channelMessages(world,channel).slice(-80);
    const initiative = W.find(world.events,initiativeId);
    return `<div class="lw-chat-context">${room ? visitHeader(world,room,time,people) : `<div class="lw-identity">
        ${member ? profileLink(member) : ''}<div><h3>${h(name)}</h3>${subtitle ? `<p>${h(subtitle)} · ${relationshipModes[relationshipMode(world,member)]}</p>` : ''}</div>
        ${member ? button('profile','Profil și relație',member.id) : ''}</div>`}
      ${!member && !room && people.length ? `<div class="lw-present">${people.map(item => personButton(item)).join('')}</div>` : ''}
      ${member && F.adult(character(member)) && relationshipMode(world,member) === 'romantic' ?
        `<details class="lw-affection"><summary>Apropiere</summary>${personalPanel(world,member)}</details>` : ''}
      ${initiative ? `<p>${h(initiative.text)}</p>` : ''}</div>
      <div class="lw-messages" aria-label="Istoric">${messages.map(row => {
        const speaker = W.find(world.members,row.speaker);
        return `<article class="lw-message${speaker ? '' : ' lw-director'}">${speaker && character(speaker) ? profileLink(speaker) : ''}
          <div class="lw-message-content"><div class="lw-message-meta"><strong>${h(memberName(speaker))}</strong>
          ${row.story ? '<span class="lw-story-label">' + storyLabels[row.story.kind] + '</span>' : ''}
          ${row.text && !row.ambient && !row.story && ['person','location'].includes(channel.type) ?
            `<button class="lw-remember" type="button" data-lw="remember" data-id="${h(row.id)}"
               aria-pressed="${!!row.remember}" aria-label="Păstrează firul discuției" title="Păstrează firul discuției">${row.remember ? '★' : '☆'}</button>` : ''}
          ${speaker && row.text ? `<button type="button" data-lw="voice" data-id="${h(row.id)}" aria-label="Ascultă mesajul" title="Ascultă mesajul">▶</button>` : ''}
          </div>${row.text ? `<p title="${h(dt(row.time))}">${h(row.text)}</p>` : ''}${row.photo ? messagePhoto(row.photo) : ''}${offerChoices(row,member,world,time)}</div></article>`;
      }).join('')}</div>
      ${people.length ? `<div class="lw-compose"><div class="lw-chat-tools">
        ${!member && people.length >= 2 ? button('listen-room','Ascultă echipa') : ''}
        ${member ? button('send-profile-photo','Cere o poză') : ''}
        ${member && S.imgProv && S.imgProv !== 'none' ? button('generate-profile-photo','Poză nouă') : ''}
        <label class="lw-upload"><input type="file" name="_chatPhoto" accept="image/jpeg,image/png,image/webp"><span>Trimite o poză</span></label></div>
        ${form('say', '<label class="lw-compose-input"><span class="lw-sr">Mesaj</span><textarea name="text" rows="1" maxlength="4000" required placeholder="Scrie un mesaj…"></textarea></label>', 'Trimite')}
      </div>` : empty(room ? 'Repartizează un personaj ca să pornești conversația secției.' : 'Adaugă personaje în echipă ca să pornești conversația.')}`;
  }

  function settings(data, world) {
    // 17.6: prima deschidere — un singur pas clar, nu un formular înghesuit
    if (!data.worlds.length) return `<section class="fx-start"><h3>Nicio fabrică încă</h3>
      <p>Dă-i un nume și o pornim: secțiile, locurile de muncă și ceasul fabricii vin gata făcute. Echipa o aduci apoi din catalogul Taifas.</p>
      ${form('create', field('Numele fabricii', 'name', '', 'text', 'required maxlength="120" placeholder="Fabrica de textile Acrano"'), 'Pornește fabrica')}
      <label class="fx-import">Ai deja o fabrică sau un catalog exportat?<input type="file" name="_import" accept=".json,.zip"></label></section>`;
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
    brand.textContent = world ? world.name.replace(/^fabrica de textile\s+/i, '') : 'Fabrică nouă';
    clockPlate(world, time);   // 17.6: ceasul fabricii din antet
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
      if (channel?.type === 'person' && W.channelMessages(world,channel).some(row => row.story?.unread)) {
        const id = channel.id;
        mutate((_,current) => { if (current?.id === world.id) W.markRead(current,id); }).catch(report);
      }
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
    const member = world && W.find(world.members, profileId);
    if (member && character(member)) body.insertAdjacentHTML('beforeend', profilePanel(world, member));
    CC.images(body);
    body.querySelectorAll('[data-lw=tab]').forEach(b => { if (!chatting && b.dataset.id === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });   // 17.6: tabul activ
    if (busy) setBusy(true);
  }

  /* 17.6: ceasul de pontaj din antet — ora fabricii (simulată sau reală) și ziua. */
  function clockPlate(world, time) {
    const el = dialog.querySelector('.fx-clock'); if (!el) return;
    if (!world || !Number.isFinite(time)) { el.textContent = ''; return; }
    const d = new Date(time);
    el.innerHTML = `${h(d.toLocaleTimeString('ro-RO', {hour: '2-digit', minute: '2-digit'}))}<small>${h(d.toLocaleDateString('ro-RO', {weekday: 'short'}))}</small>`;
  }

  function setBusy(value) {
    busy = value;
    organize.disabled = value;
    for (const item of body.querySelectorAll('button, input, select, textarea')) item.disabled = value;
  }

  function append(world, scope, people, speaker, text, time, photo) {
    world.messages.push({id: W.id(), type: scope.type, channel: scope.id, audience: people.map(row => row.id), speaker, text, time, ...(photo ? {photo} : {})});
    world.messages = world.messages.slice(-600);
  }

  function chatContext() {
    const world = W.find(load().worlds,selected);
    const scope = {...channel};
    if (!world || !scope.type) throw Error('Deschide o conversație.');
    const time = W.at(world);
    const people = W.chatParticipants(world,scope,time).filter(character);
    if (!people.length) throw Error('Adaugă cel puțin un personaj în conversație.');
    return {world,scope,time,people};
  }

  async function persistChat(context, appendMessages) {
    await mutate((_,world) => {
      if (world?.id !== context.world.id) throw Error('Fabrica selectată s-a schimbat.');
      appendMessages(world);
    });
  }

  async function libraryPhoto(world,scope,member) {
    const photos = CC.profilePhotos(character(member));
    const last = W.channelMessages(world,scope).findLast(row => row.speaker === member.id && row.photo)?.photo;
    const start = (photos.indexOf(last) + 1) % (photos.length || 1);
    for (const key of photos.slice(start).concat(photos.slice(0,start))) {
      if (await DB.get(key) instanceof Blob) return key;
    }
    return '';
  }

  async function saveChatPhoto(blob, context, speaker) {
    const key = 'img:factory-chat-' + W.id();
    await DB.set(key,blob);
    try {
      await persistChat(context, world => append(world,context.scope,context.people,speaker,'',W.at(world),key));
    } catch (error) {
      await DB.del(key).catch(() => {});
      throw error;
    }
  }

  async function uploadChatPhoto(file) {
    const context = chatContext();
    if (!/^image\/(?:jpeg|png|webp)$/.test(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
      throw Error('Alege o imagine JPEG, PNG sau WebP de maximum 10 MiB.');
    }
    const bitmap = await createImageBitmap(file);
    try {
      if (bitmap.width * bitmap.height > 40_000_000) throw Error('Imaginea depășește 40 megapixeli.');
    } finally { bitmap.close(); }
    await saveChatPhoto(file,context,'');
  }

  async function sharePhoto(generate) {
    const context = chatContext();
    if (context.scope.type !== 'person') throw Error('Deschide chatul individual pentru a cere o poză.');
    const [member] = context.people;
    const c = character(member);
    if (generate) {
      if (!S.imgProv || S.imgProv === 'none') throw Error('Configurează furnizorul de imagini din setările Taifas.');
      const result = await renderPerson(c,'Natural candid waist-up portrait at a textile factory, fully dressed in ordinary work clothes, relaxed expression, daylight.',
        AbortSignal.timeout(240000),{kind:'chat',sceneWardrobe:true,requestedExposure:'clothed'});
      if (!(result?.blob instanceof Blob)) throw Error('Furnizorul nu a returnat o fotografie.');
      await saveChatPhoto(result.blob,context,member.id);
      return;
    }
    await CC.load();
    const photo = await libraryPhoto(context.world,context.scope,member);
    if (!photo) throw Error('Personajul nu are încă fotografii în profil sau catalog.');
    await persistChat(context, world => append(world,context.scope,context.people,member.id,'',W.at(world),photo));
  }

  async function reply(text,listen = false) {
    const context = chatContext();
    const {world,scope,time,people} = context;
    const direct = scope.type === 'person';
    if (listen && (!['location','crew'].includes(scope.type) || people.length < 2)) {
      throw Error('Sunt necesare cel puțin două personaje pentru discuția de grup.');
    }
    const threads = W.conversationThreads(world,scope,people,time).map(row => row.text.slice(0,200));
    const prior = W.history(world,scope,people).map(row => ({
      nume:memberName(W.find(world.members,row.speaker)), text:row.text || (row.photo ? '[fotografie în chat]' : '')
    }));
    const notes = W.knowledge(world,people,scope).map(row => row.text);
    const turn = W.channelMessages(world,scope).filter(row => !row.speaker || row.ambient).length;
    const query = text.toLocaleLowerCase('ro');
    const mentioned = people.filter(row => query.includes(memberName(row).toLocaleLowerCase('ro')));
    const rotating = people.slice(turn % people.length).concat(people.slice(0,turn % people.length));
    const speakers = [...new Set([...mentioned,...rotating])].slice(0,direct ? 1 : 2);
    const asksPhoto = !listen && /(?:trimite|arată|vreau|ai|dă)[^.!?]{0,40}\b(?:o poză|o poza|o fotografie|un selfie)(?=$|[\s!?.,])/i.test(text);
    if (asksPhoto) await CC.load();
    const answers = [];
    for (const member of speakers) {
      const c = character(member);
      const status = W.presence(world,member,time);
      const mode = direct ? relationshipMode(world,member) : null;
      const closeness = member.chatCloseness == null ? relOf(c).how : RELS[member.chatCloseness][2];
      const adult = F.adult(c);
      const stage = direct && adult && world.production?.relationships.find(row => row.member === member.id)?.stage;
      const declinedAt = direct ? W.channelMessages(world,scope).findLast(row => row.story?.state === 'declined')?.time : null;
      const recentlyDeclined = declinedAt != null && time - declinedAt >= 0 && time - declinedAt < 72 * 60 * W.minute;
      const photo = asksPhoto ? await libraryPhoto(world,scope,member) : '';
      const system = `Ești ${c.name}. Scrie direct în română colocvială, în vocea personajului, ca într-un chat real. Răspunde concret la ce ți s-a spus, în câteva rânduri. Păstrează continuitatea și folosește detalii din context doar când sunt relevante. Poți relua un fir rămas deschis dacă se potrivește, fără să presupui că s-a întâmplat ceva între timp. Poți fi în dezacord sau refuza firesc un subiect. Evită formulele de serviciu repetate, rezumarea întrebării și întrebările puse din reflex. Nu inventa fapte, întâmplări sau informații private.
${direct ? 'Dialog individual. Poți trece firesc între muncă, viața de zi cu zi, umor și subiecte personale. Alege tonul potrivit relației indicate. Programul este context, nu o limitare a conversației. Relațiile romantice sunt între adulți, păstrează apropierea non-explicită și consimțământul reciproc.' :
        'Dialog de grup. Poți glumi, vorbi informal, continua ideea unei colege ori s-o contrazici cu tact și un motiv concret. Nu repeta părerea ei din politețe. Nu aduce în grup informații din conversațiile private.'}
${direct && !adult ? 'Personajul nu este confirmat adult. Păstrează dialogul la nivel de colegialitate, prietenie sau conversație normală.' : ''}
${listen ? 'Vorbește cu o colegă. Directorul ascultă, pornește de la situația de față sau răspunde replicii deja oferite.' : ''}
${photo ? 'Acestui mesaj îi este atașată o fotografie deja existentă. Poți să o prezinți firesc în replică.' : 'Nu pretinde că ai atașat sau generat o fotografie.'}
Personalitate: ${String(c.persona || '').slice(0,12000)}
Stil de vorbire: ${String(c.speech || '').slice(0,3000)}`;
      const payload = {
        fabrica:world.name, ora:dt(time), vârstă:c.photoAgeManual, rol:named(world.roles,member.role),
        secție:named(world.departments,member.department), stare:status.status,
        locație:named(world.locations,status.location || member.location),
        activitate_curentă:W.activity(world,member,time),
        participanți:people.map(memberName), informații:notes,
        profil:direct ? member.profile : undefined, relație:mode ? relationshipModes[mode] : undefined,
        familiaritate:direct ? closeness : undefined, apropiere:stage ? F.personalLabels[stage] : undefined,
        limită:recentlyDeclined ? 'Directorul a refuzat recent o invitație. Respectă ritmul și nu relansa tu aceeași propunere.' : undefined,
        istoric:prior, fire_de_reluat:threads, mesaj:text, replici:answers.map(row => ({nume:row.name,text:row.text}))
      };
      try {
        const result = await stream(system,[{role:'user',text:JSON.stringify(payload)}],
          {max:420,tag:'lumi',signal:AbortSignal.timeout(60000)});
        if (!result?.trim()) throw Error('Răspuns AI gol.');
        answers.push({id:member.id,name:c.name,text:result.trim().slice(0,4000),photo});
      } catch (error) {
        if (photo) answers.push({id:member.id,name:c.name,text:'',photo});
        if (!answers.length) throw error;
        report(error);
        break;
      }
    }
    await persistChat(context, current => {
      if (!listen) append(current,scope,people,'',text,time);
      for (const answer of answers) append(current,scope,people,answer.id,answer.text,time,answer.photo);
    });
    initiativeId = '';
  }

  const bind = (type,id) => {
    channel = {type:type === 'personal' ? 'person' : type,id};
    profileId = '';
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
        await mutate((_,world) => {
          const time = W.at(world);
          W.welcome(world,room,time);
          W.proactive(world,time,member => storyPreference(world,member));
        });
        if (dialog.open && !busy && channel?.type === 'location' && channel.id === room &&
            !body.querySelector('[data-lw-form=say] textarea')?.value) render();
      }
    } catch (error) { toast(error.message); }
  });

  dialog.addEventListener('close', () => { profileId = ''; CC.clearImages(); });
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
      if (action === 'crew') bind('crew','crew');
      if (action === 'remember') {
        await mutate((_,world) => {
          const message = channel && W.find(W.channelMessages(world,channel),id);
          if (!message?.text || message.story || message.ambient) throw Error('Mesajul nu mai este disponibil.');
          message.remember = !message.remember;
        });
      }
      if (action === 'profile') {
        await CC.load();
        profileId = id;
      }
      if (action === 'close-profile') profileId = '';
      if (action === 'full-profile') {
        const member = W.find(W.find(load().worlds,selected)?.members || [],id);
        const c = member && character(member);
        if (!c) throw Error('Profilul nu este disponibil.');
        dialog.close();
        await charProfile(c.id);
        return;
      }
      if (['send-profile-photo','generate-profile-photo'].includes(action)) {
        setBusy(true);
        notice.textContent = action === 'generate-profile-photo' ? 'Se generează fotografia…' : '';
        try {
          await sharePhoto(action === 'generate-profile-photo');
          notice.textContent = '';
        } finally { setBusy(false); }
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
          const time = W.at(world);
          W.welcome(world,id,time);
          W.proactive(world,time,member => storyPreference(world,member));
        });
        bind('location', id);
        initiativeId = '';
      }
      if (['person', 'personal', 'meeting'].includes(action)) { bind(action, id); initiativeId = ''; }
      if (action === 'initiative') {
        initiativeId = id;
        bind('person', W.find(W.find(load().worlds, selected).events, id).member);
      }
      if (['advance', 'remove-note', 'next-shift'].includes(action)) await mutate((_, world) => {
        if (action === 'advance' && world.clock.mode !== 'real') {
          const now = Date.now();
          world.clock.time = W.at(world, now) + Number(id) * W.minute;
          world.clock.anchor = now;
          W.tick(world, world.clock.time);
          W.proactive(world,world.clock.time,member => storyPreference(world,member));
        }
        if (action === 'next-shift' && world.clock.mode !== 'real') {
          const now = Date.now();
          const start = W.at(world, now);
          const people = world.members.filter(item => item.location === id && character(item));
          const available = time => people.some(item => W.presence(world, item, time).location === id);
          let next = Math.floor(start / W.minute) * W.minute + W.minute;
          while (next <= start + 8 * 24 * 60 * W.minute && !available(next)) next += W.minute;
          if (next > start + 8 * 24 * 60 * W.minute) throw Error('Nu am găsit un interval disponibil în următoarele opt zile.');
          world.clock.time = next;
          world.clock.anchor = now;
          W.tick(world, next);
          W.ambient(world, id, next);
        }
        if (action === 'remove-note') world.notes = world.notes.filter(row => row.id !== id);
      });
      render();
      if (['visit','crew','person','personal','next-shift'].includes(action)) {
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
    if (input.name === '_chatPhoto' && input.files?.length) {
      setBusy(true);
      try { await uploadChatPhoto(input.files[0]); }
      catch (error) { report(error); }
      finally { setBusy(false); render(); }
      return;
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
    const data = new FormData(target,event.submitter);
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
        if (action === 'chat-relationship') {
          const member = W.find(world.members,get('member'));
          const mode = get('mode');
          const closeness = Number(get('closeness'));
          if (!member || !Object.hasOwn(relationshipModes,mode) || !Number.isInteger(closeness) ||
              closeness < 0 || closeness >= RELS.length ||
              mode === 'romantic' && !F.adult(character(member))) throw Error('Alege o relație disponibilă.');
          member.chatMode = mode;
          member.chatCloseness = closeness;
          notice.textContent = 'Relația a fost salvată.';
        }
        if (action === 'story-answer') {
          const member = channel?.type === 'person' && W.find(world.members,channel.id);
          W.answerOffer(world,get('message'),member,member && character(member),get('answer'),time,
            member && relationshipMode(world,member));
        }
        if (action === 'factory-personal') {
          const state = F.stateFor(world, time);
          const member = channel?.type === 'person' && W.find(world.members, channel.id);
          const interaction = get('interaction');
          const row = F.personal(state, member, member && character(member), interaction, time,
            personalAvailable(world, member));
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
          else {
            W.tick(world,next);
            W.proactive(world,next,member => storyPreference(world,member));
          }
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
          if (time - world.lastTick >= W.minute) {
            changed = W.tick(world,time) || changed;
            if (dialog.open && world.id === selected) changed = !!W.proactive(world,time,
              member => storyPreference(world,member)) || changed;
          }
          if (dialog.open && world.id === selected && channel?.type === 'person' && tab === 'conversation') {
            changed = W.markRead(world,channel.id) || changed;
          }
        }
        if (changed) save(store);
        return W.find(store.worlds, selected);
      };
      const world = navigator.locks ? await navigator.locks.request(key, run) : run();
      if (!dialog.open || !world || world.id !== selected || busy) return;
      const clock = body.querySelector('[data-lw-clock]');
      if (clock) clock.textContent = dt(W.at(world));
      if (profileId) return;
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
