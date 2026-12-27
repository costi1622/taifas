(() => {
  'use strict';
  const W = TaifasWorldsCore;
  const F = TaifasFactory;
  const FL = TaifasFactoryLife;   // 17.20
  const CC = TaifasCatalogUI;
  const C = TaifasCatalog;
  let catalogRole = '';
  let catalogLocation = '';
  const key = 'taifas.living-worlds.v1';
  const launcher = document.getElementById('btnWorlds');
  const dialog = document.getElementById('livingWorlds');   // 17.8: ecran nativ Taifas (section.view), nu fereastră modală
  const isOpen = () => !dialog.hidden;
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
    catch(_je){jErr(_je,'save'); throw Error('Lumea nu a fost salvată. Verifică spațiul disponibil în browser.'); }
  }

  function mutate(fn) {
    const run = () => {
      const data = load();
      const world = W.find(data.worlds, selected);
      if (world) {
        delete world.sceneMode;   // 17.19: replicile gata scrise din hale nu se mai adună pe ascuns; colegii vorbesc în grupul echipei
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
        '<label class="lw-check"><input name="initiative" type="checkbox"' + (world.initiative ? ' checked' : '') + '> Angajații îți scriu și din proprie inițiativă, în privat</label>', 'Aplică')}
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
    return `<p class="lw-muted">Ce scrii aici știu personajele când vorbesc. „Toată lumea”: și în grup, și în privat. „O secție” și „O ședință”: doar cei din ea. „Privat, un personaj”: doar în conversația ta cu el.</p>` +
      form('note', select('Vizibilitate', 'scope', options([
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
      body.classList.remove('lw-chatting');
      body.innerHTML = hallsBoard(world, time);   // 17.8: secțiile sunt locuri; conversațiile sunt în grupul echipei
    } else {
      const tabs = {catalog:'Catalog', staff:'Echipă', structure:'Secții și funcții', notes:'Memorie', settings:'Setări'};
      const sections = {staff, structure, notes:notebook};
      const links = Object.entries(tabs).filter(([id]) => world || ['catalog','settings'].includes(id)).map(([id,label]) =>
        id === 'catalog' ? button('catalog-open', label) : button('tab', label, id)).join('');
      const panel = tab === 'catalog' ? CC.markup(world, catalogRole, {select, options}, W.find(world?.locations || [], catalogLocation)) :
        world && sections[tab] ? sections[tab](world, time) : settings(data,world);
      body.innerHTML = `<div class="lw-organizing"><nav aria-label="Organizare">${world ? button('tab', 'Halele', 'conversation') : ''}${links}</nav>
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
      await DB.del(key).catch(e => jErr(e,'saveChatPhoto'));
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
      if (dialog.hidden) show('livingWorlds');
      if (false) {   // 17.8: hala nu mai are chat propriu; conversațiile sunt în grupul echipei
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

  new MutationObserver(() => { if (dialog.hidden) { profileId = ''; CC.clearImages(); } }).observe(dialog, {attributes:true, attributeFilter:['hidden']});

  dialog.addEventListener('click', async event => {
    if (event.target.closest('[data-fxopen]')) return prodSheet(selected);   // 17.20
    const quick = event.target.closest('.fx-prodcard [data-fxdo]'); if (quick) return fxDo(quick, selected);
    const btn = event.target.closest('[data-lw]');
    if (!btn || busy) return;
    const {lw: action, id} = btn.dataset;
    notice.textContent = '';
    try {
      if (['visit', 'crew', 'person', 'personal'].includes(action)) return await nativeAction(action, id);   // 17.8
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
          else W.tick(world,next);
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
          if (world.sceneMode) { delete world.sceneMode; changed = true; }   // 17.19
          if (time - world.lastTick >= W.minute) {
            changed = W.tick(world,time) || changed;
            if (chars.length) changed = FL.simulate(world,time,W,lifeName) || changed;   // 17.20   // 17.19: mesajele din proprie inițiativă vin în chatul personajului (initiativePick)
          }
          if (isOpen() && world.id === selected && channel?.type === 'person' && tab === 'conversation') {
            changed = W.markRead(world,channel.id) || changed;
          }
        }
        if (changed) save(store);
        return W.find(store.worlds, selected);
      };
      const world = navigator.locks ? await navigator.locks.request(key, run) : run();
      fxRefreshBar(); announce().catch(e => console.warn('Fabrica: vești', e));   // 17.20
      if (!isOpen() || !world || world.id !== selected || busy) return;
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
    } catch (error) { if (isOpen()) report(error); }
    finally { updating = false; }
  }

  /* ───────── 17.8: Fabrica integrată în Taifas, ca Viața la Bloc ─────────
     • ecran nativ (‹ înapoi, istoric), card pe Acasă;
     • echipa vorbește într-un grup Taifas normal (factoryKey = id-ul fabricii), cu bara fabricii deasupra;
     • secțiile sunt locuri: „Mergi în…” te mută între hale, iar grupul știe cine e fizic lângă tine;
     • conversațiile individuale sunt chaturile Taifas ale personajelor, care știu acum de fabrică (funcție, secție, program, unde sunt). */
  const shortName = world => world.name.replace(/^fabrica de textile\s+/i, '');
  const CHAR = item => character(item);
  function hallOf(world) { return W.find(world.locations, world.visitLocation) || world.locations.find(l => l.id === 'l0') || world.locations[0]; }
  function statusClass(st) { return st === 'La lucru' ? 'work' : st === 'În pauză' ? 'break' : st === 'În afara programului' ? 'off' : 'move'; }
  function hallsBoard(world, time) {
    const here = hallOf(world), team = world.members.filter(CHAR);
    const card = room => {
      const people = W.participants(world, {type:'location', id:room.id}, time).filter(CHAR);
      return `<article class="fx-hall${room.id === here?.id ? ' here' : ''}"><span class="lw-room-photo fx-room-photo" data-photo="${roomPhoto(room)}"></span>
        <div class="fx-hall-info"><strong>${h(room.name)}</strong><small>${people.length ? people.map(memberName).map(h).join(', ') : 'Nimeni acum'}</small></div>
        <button type="button" data-lw="visit" data-id="${h(room.id)}">${room.id === here?.id ? 'Ești aici · deschide grupul' : 'Intră în hală'}</button></article>`;
    };
    const rooms = [...world.locations].sort((a, b) => (a.id === here?.id ? -1 : b.id === here?.id ? 1 : 0));
    return `<section class="fx-board"><div class="fx-board-head"><div><h3>Halele</h3><p class="lw-muted">${team.length ? `${team.filter(m => W.presence(world, m, time).status === 'La lucru').length} la lucru din ${team.length} · ora fabricii ${h(new Date(time).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}))}` : 'Echipa e goală. Repartizează personaje din Organizare → Echipă.'}</p></div>
      ${team.length ? `<button type="button" class="fx-primary" data-lw="crew">Conversația echipei</button>` : `<button type="button" data-lw="tab" data-id="staff">Repartizează echipa</button>`}</div>
      ${team.length ? `<div class="fx-prodcard">${strips(world, time)}<div><b>Producție</b><small>${h(prodShort(world, time))}</small></div><button type="button" data-fxopen="prod">Deschide producția</button></div>` : ''}
      <div class="fx-halls">${rooms.map(card).join('')}</div></section>`;
  }
  async function nativeAction(action, id) {
    const world = W.find(load().worlds, selected); if (!world) throw Error('Alege o fabrică.');
    if (action === 'visit') return openTeam(world.id, id);
    if (action === 'crew') return openTeam(world.id, hallOf(world)?.id);
    const member = W.find(world.members, id), c = member && CHAR(member);
    if (!c) throw Error('Personajul nu mai există în catalogul Taifas.');
    await openChat(c.id);
  }
  async function moveTo(worldId, hallId) {
    const prev = selected; selected = worldId;
    try { await mutate((_, world) => { if (!W.find(world.locations, hallId)) throw Error('Hala nu mai există.'); world.visitLocation = hallId; }); }
    finally { if (prev && prev !== worldId) selected = prev; }
  }
  async function openTeam(worldId, hallId) {
    const world = W.find(load().worlds, worldId); if (!world) return toast('Fabrica nu mai există.');
    const ids = world.members.map(m => m.catalogId).filter(id => chars.some(c => String(c.id) === id)).slice(0, 20);
    if (!ids.length) return toast('Repartizează întâi personaje în echipă (Organizare → Echipă).');
    if (hallId) await moveTo(worldId, hallId);
    let g = groups.find(x => x.factoryKey === worldId);
    if (!g) {
      g = {id:uid(), name:'Echipa ' + shortName(world), members:ids, factoryKey:worldId, topic:'Colegii de la ' + world.name,
        masterPrompt:'Colegi de muncă într-o fabrică de textile fictivă. Vorbesc despre lucru, pauze și viața lor, ca între colegi reali. Utilizatorul este directorul fabricii.',
        life:false, lead:false, tone:'normal', created:Date.now(), lastAt:Date.now()};
      await DB.set('grp:' + g.id, groupInitialChat(g)); groups.push(g); await saveGroups();
    } else if (JSON.stringify(g.members) !== JSON.stringify(ids)) { g.members = ids; await saveGroups(); }
    await openGroup(g.id);
  }
  /* bara fabricii din grupul echipei */
  function fxSheet(html, kind) { const sc = openSheet(html), sh = sc.querySelector('.sheet'); sh.classList.add('fx-sheet'); if (kind) sh.dataset.fx = kind; return sh; }
  function crewCard(world, m, time, hall) {
    const c = CHAR(m), st = W.presence(world, m, time), here = st.location === hall?.id;
    return `<button class="fx-p ${statusClass(st.status)}${here ? ' here' : ''}" data-fxperson="${h(c.id)}" title="${h(c.name)} · ${h(st.status)}${st.location ? ' · ' + h(named(world.locations, st.location)) : ''}">
      <span class="fx-ph">${c.photo ? `<img class="fx-img" data-k="${h(photoNow(c))}" data-t="s" alt="">` : avatarHTML(c, 'fx-img')}<i class="fx-dot"></i>${c.unread ? `<b class="fx-new" aria-label="${c.unread} mesaje noi în privat">✉</b>` : ''}</span><span class="fx-nm">${h(String(c.name).split(' ')[0])}</span><small>${h(here ? 'aici' : st.status === 'La lucru' ? named(world.locations, st.location) : st.status)}</small></button>`;
  }
  function fxLiveUI(g) {
    const root = document.getElementById('vGroup'), bar = document.getElementById('fxLive'); if (!root || !bar) return;
    const on = !!g?.factoryKey; root.classList.toggle('factory-live', on); bar.hidden = !on; if (!on) return;
    const world = W.find(load().worlds, g.factoryKey);
    if (!world) { bar._h = ''; bar.innerHTML = '<p class="fx-gone">Fabrica acestui grup nu mai există.</p>'; return; }
    const time = W.at(world), hall = hallOf(world), team = world.members.filter(CHAR);
    const present = team.filter(m => W.presence(world, m, time).location === hall?.id), working = team.filter(m => W.presence(world, m, time).status === 'La lucru').length;
    bar.dataset.min = Math.floor(time / W.minute);
    const clock = new Date(time).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'});
    const line = `<button type="button" class="lb-line" data-lbline aria-expanded="${lbIsOpen()}" aria-label="Panoul fabricii"><span class="lb-txt"><b>${h(hall.name)}</b><small>${h(shortName(world))} · ${h(clock)} · ${present.length} aici · ${working} la lucru</small></span><span class="lb-avs">${lbAvatars(present.map(CHAR))}</span><span class="lb-chev" aria-hidden="true">▾</span></button>`;   // 17.10
    touchSeen(world.id);
    const html = line + strips(world, time) + `<div class="lb-full"><div class="fx-hero"><span class="lw-room-photo fx-room-photo" data-photo="${roomPhoto(hall)}" aria-hidden="true"></span><div class="fx-id"><span class="fx-plate">Fabrica Taifas · ${h(shortName(world))}</span><strong>${h(hall.name)}</strong><span class="fx-stat"><em>${present.length} în hală</em><em>${working} la lucru</em><time>${h(new Date(time).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}))}</time></span></div></div>
      <nav class="fx-nav" aria-label="Fabrica"><button data-fxa="halls">Mergi în…</button><button data-fxa="prod">Producție</button><button data-fxa="team">Echipa</button><button data-fxa="log">Registru</button><button data-fxa="org">Organizare</button></nav>
      <div class="fx-crew" role="list">${team.sort((a, b) => Number(W.presence(world, b, time).location === hall?.id) - Number(W.presence(world, a, time).location === hall?.id)).map(m => crewCard(world, m, time, hall)).join('')}</div><button type="button" class="lb-fold" data-lbfold>▴ Strânge</button></div>`;
    lbWire(bar);
    if (bar._h === html) return;   // 17.9: bara nu se reconstruiește (cu toate portretele) dacă nu s-a schimbat nimic
    bar._h = html; bar.innerHTML = html;
    hydrate(bar);
    bar.querySelectorAll('[data-fxperson]').forEach(b => b.onclick = () => openChat(b.dataset.fxperson));
    wireFx(bar, world.id);
    bar.querySelectorAll('[data-fxa]').forEach(b => b.onclick = () => ({halls:hallsSheet, prod:prodSheet, team:teamSheet, log:logSheet, org:() => openFactory(world.id)})[b.dataset.fxa](world.id));
  }
  function fxRefreshBar() {
    try { if (typeof grp === 'undefined' || !grp?.factoryKey || document.getElementById('vGroup').hidden) return; const bar = document.getElementById('fxLive'), world = W.find(load().worlds, grp.factoryKey);
      if (world && bar && bar.dataset.min !== String(Math.floor(W.at(world) / W.minute))) fxLiveUI(grp); } catch (e) {jErr(e,'fxRefreshBar');}
  }
  function hallsSheet(worldId) {
    const world = W.find(load().worlds, worldId), time = W.at(world), here = hallOf(world);
    fxSheet(`<h4>Mergi în…</h4><div class="pad fx-hallpick">${world.locations.map(room => { const ppl = W.participants(world, {type:'location', id:room.id}, time).filter(CHAR);
      return `<button class="fx-hallbtn${room.id === here?.id ? ' here' : ''}" data-fxhall="${h(room.id)}"><span class="lw-room-photo fx-room-photo" data-photo="${roomPhoto(room)}"></span><span><b>${h(room.name)}</b><small>${ppl.length ? ppl.map(memberName).map(h).join(', ') : 'Nimeni acum'}</small></span></button>`; }).join('')}</div>`, 'halls');
    document.querySelectorAll('[data-fxhall]').forEach(b => b.onclick = async () => { closeSheet(); await moveTo(worldId, b.dataset.fxhall); const room = W.find(world.locations, b.dataset.fxhall);
      if (typeof gchat !== 'undefined' && gchat && grp?.factoryKey === worldId) { gchat.msgs.push({id:uid(), role:'sys', text:'Ai intrat în ' + room.name + '.', ts:Date.now()}); await gSave(grp, gchat); }
      fxLiveUI(grp); if (typeof renderGroup === 'function') renderGroup(); });
  }
  function teamSheet(worldId) {
    const world = W.find(load().worlds, worldId), time = W.at(world);
    fxSheet(`<h4>Echipa ${h(shortName(world))}</h4><div class="pad">${world.members.filter(CHAR).map(m => { const st = W.presence(world, m, time), c = CHAR(m);
      return `<button class="fx-row ${statusClass(st.status)}" data-fxperson="${h(c.id)}">${c.photo ? `<img class="fx-img" data-k="${h(photoNow(c))}" data-t="s" alt="">` : avatarHTML(c, 'fx-img')}<span><b>${h(c.name)}</b><small>${[named(world.roles, m.role), named(world.departments, m.department)].filter(x => x !== '—').map(h).join(' · ') || 'Fără funcție'} · ${h(m.start)}–${h(m.end)}</small><small class="fx-st">${h(st.status)}${st.location ? ' · ' + h(named(world.locations, st.location)) : ''}</small>${lifeLine(world, m)}</span></button>`; }).join('') || '<p>Echipa e goală.</p>'}</div>`, 'team');
    hydrate(document.querySelector('.sheet')); document.querySelectorAll('.sheet [data-fxperson]').forEach(b => b.onclick = () => { closeSheet(); openChat(b.dataset.fxperson); });
  }
  function logSheet(worldId) {
    const world = W.find(load().worlds, worldId), old = world.messages.filter(m => m.text && m.type === 'location').slice(-40).reverse(),
      lost = world.messages.filter(m => m.text && m.type === 'person' && m.story && m.speaker).slice(-20).reverse();   // 17.19: scrise între 17.8 și 17.19 într-un chat care nu mai apărea
    fxSheet(`<h4>Registrul fabricii</h4><div class="pad"><ol class="fx-log">${world.events.filter(e => e.kind !== 'Prezență').slice(-40).reverse().map(e => `<li><time>${h(dt(e.time))}</time><span>${h(e.text)}</span></li>`).join('') || '<li><span>Nimic notat încă.</span></li>'}</ol>
      ${lost.length ? `<details><summary>Mesaje mai vechi care nu au ajuns la tine (${lost.length})</summary><ol class="fx-log">${lost.map(m => `<li><time>${h(dt(m.time))}</time><span><b>${h(memberName(W.find(world.members, m.speaker)))}:</b> ${h(m.text)}</span></li>`).join('')}</ol></details>` : ''}
      ${old.length ? `<details><summary>Conversațiile vechi din hale (${old.length})</summary><ol class="fx-log">${old.map(m => `<li><time>${h(dt(m.time))} · ${h(named(world.locations, m.channel))}</time><span><b>${h(m.speaker ? memberName(W.find(world.members, m.speaker)) : 'Director')}:</b> ${h(m.text)}</span></li>`).join('')}</ol></details>` : ''}</div>`, 'log');
  }
  function openFactory(worldId, push = true) {
    if (worldId) selected = worldId; if (!selected) selected = load().worlds[0]?.id || '';
    if (['conversation', 'dashboard'].includes(tab) === false && !selected) tab = 'settings';
    render(); if (dialog.hidden) show('livingWorlds', push);
  }
  /* contextul pentru AI */
  function worldOfGroup(g) { return g?.factoryKey ? W.find(load().worlds, g.factoryKey) : null; }
  function context(g) {
    const world = worldOfGroup(g); if (!world) return '';
    const time = W.at(world), hall = hallOf(world), team = world.members.filter(CHAR), d = new Date(time);
    const present = team.filter(m => W.presence(world, m, time).location === hall?.id), away = team.filter(m => !present.includes(m));
    return `Fabrica ${world.name} (fictivă). Utilizatorul este directorul fabricii. Ora fabricii: ${d.toLocaleString('ro-RO', {weekday:'long', hour:'2-digit', minute:'2-digit'})}. Utilizatorul se află acum în ${hall.name}. `
      + `Fizic în ${hall.name}: ${present.length ? present.map(m => memberName(m) + ' (' + W.activity(world, m, time) + ')').join(', ') : 'nimeni în afară de utilizator'}. `
      + (away.length ? `Nu sunt în ${hall.name} (scriu de la locul lor sau de pe telefon, nu sunt de față): ${away.map(m => { const st = W.presence(world, m, time); return memberName(m) + ' — ' + st.status.toLowerCase() + (st.location ? ', ' + named(world.locations, st.location) : ''); }).join('; ')}. ` : '')
      + (W.notesFor(world, null, 'group').length ? 'Ce știe toată fabrica (stabilit de director, adevărat): ' + W.notesFor(world, null, 'group').join(' | ') + '. ' : '')
      + prodContext(world, time)
      + 'Vorbiți ca între colegi de la aceeași fabrică; respectați funcțiile și ierarhia. Nu inventa prezența fizică a cuiva care nu e în hală.';
  }
  function memberOfChar(c) { for (const world of load().worlds) { const m = world.members.find(x => x.catalogId === String(c?.id)); if (m) return {world, m}; } return null; }
  function canon(c, scope) {
    const hit = memberOfChar(c); if (!hit) return '';
    const {world, m} = hit, time = W.at(world), st = W.presence(world, m, time), boss = W.find(world.members, m.manager);
    const days = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'], dd = (m.days || []).map(x => days[x]).join(', ');
    const role = [named(world.roles, m.role), named(world.departments, m.department)].filter(x => x !== '—');
    const lines = [`Lucrezi la ${world.name}${role.length ? ' ca ' + role[0].toLowerCase() + (role[1] ? ', în secția ' + role[1] : '') : ''}.`,
      `Șeful tău direct: ${boss ? memberName(boss) : 'directorul fabricii (utilizatorul)'}.`, `Program: ${dd || 'fără zile stabilite'}, ${m.start}–${m.end}, pauză la ${m.breakAt}.`];
    if (m.profile) lines.push('Profil profesional: ' + String(m.profile).slice(0, 400));
    if (scope === 'group') return `Fișa de la fabrică a lui ${c.name}: ` + lines.join(' ');
    // 17.19: notele — în grup, cele comune vin din context(); aici doar ce știe personajul care vorbește (secția, ședința; în privat și ce e doar despre el)
    const own = W.notesFor(world, m, scope), common = scope === 'private' ? W.notesFor(world, null, scope) : [];
    if (common.length) lines.push('Ce știe toată fabrica (adevărat): ' + common.join(' | ') + '.');
    if (own.length) lines.push((scope === 'private' ? 'Ce știi tu' : 'Ce știi tu, dar nu toți colegii din grup (nu o dezvălui fără motiv)') + ': ' + own.join(' | ') + '.');
    // 17.20: munca, starea, colegii și ce ține minte
    if (st.status === 'La lucru') lines.push(`Acum ${W.activity(world, m, time)}.`);
    const md = FL.moodText(world, m.id), bd = FL.bondsText(world, m.id, lifeName), mem = (world.life?.mem?.[m.id] || []).slice(-4);
    if (md) lines.push(`Cum te simți: ${md} (se simte în ton, nu o anunți).`);
    if (bd.length) lines.push('Cu colegii: ' + bd.join('; ') + '.');
    if (mem.length) lines.push('Ții minte: ' + mem.map(x => x.text).join(' '));
    const meet = scope === 'private' && FL.meeting(world, m.id, time);
    if (meet) lines.push(`Tu și directorul sunteți ACUM față în față, în ${named(world.locations, meet.location)} (${FL.INVITES[meet.kind].label.toLowerCase()}, l-ai invitat tu); vorbiți direct, nu prin mesaje.`);
    if (scope === 'private') lines.push(prodContext(world, time));
    lines.push(`Acum, la fabrică: ${st.status.toLowerCase()}${st.location ? ', în ' + named(world.locations, st.location) : ''}.`);
    return (scope === 'turn' ? 'Viața ta la fabrică (are prioritate față de fișă): ' : '## Viața ta la fabrică (stabilită de utilizator; are prioritate față de orice altă informație care o contrazice)\nUtilizatorul este directorul fabricii. ') + lines.join(' ');
  }
  // 17.26: ce așteaptă ceva de la tine, pentru Acasă și punctul de pe Lumi
  function news() {
    try { return load().worlds.map(world => { const wrote = (world.members || []).filter(m => CHAR(m)?.unread).map(m => String(CHAR(m).name).split(' ')[0]);
      return {id: world.id, name: shortName(world), decision: (world.production?.incidents || []).some(i => i.status === 'pending'), wrote}; }).filter(x => x.decision || x.wrote.length); } catch (e) { jErr(e,'news'); return []; }
  }
  function homeCards() {
    let data; try { data = load(); } catch (e) {jErr(e,'homeCards'); return ''; }
    return data.worlds.map(world => { let time = Date.now(), team = [], working = 0;
      try { time = W.at(world); team = (world.members || []).filter(CHAR); working = team.filter(m => W.presence(world, m, time).status === 'La lucru').length; } catch (e) {jErr(e,'homeCards'); /* fabrică incompletă: cardul rămâne, fără statistici */ }
      const wrote = team.filter(m => CHAR(m).unread);   // 17.19
      return `<button class="fx-home" data-fxhome="${h(world.id)}"><span class="lw-room-photo fx-room-photo" data-photo="floor"></span><span class="fx-home-t"><span class="fx-plate">Fabrica Taifas</span><b>${h(shortName(world))}</b>${(world.production?.incidents || []).some(i => i.status === 'pending') ? '<small class="fx-wrote">⚠ Te așteaptă o decizie</small>' : ''}${wrote.length ? `<small class="fx-wrote">✉ Ți-a scris ${h(wrote.map(m => String(CHAR(m).name).split(' ')[0]).slice(0, 3).join(', '))}</small>` : ''}<small>${team.length ? working + ' la lucru din ' + team.length : 'Fără echipă încă'} · ${h(new Date(time).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'}))}</small></span></button>`; }).join('');
  }
  /* ───────── 17.19: inițiativa angajaților și discuțiile dintre colegi ─────────
     Fabrica spune doar CINE, CÂND și DESPRE CE; mesajele le scrie motorul obișnuit Taifas (reply / gLife), în chaturile obișnuite. */
  const HOUR = 36e5, INI_GAP = 3 * HOUR, INI_MEMBER = 20 * HOUR, INI_DAY = 2;
  const atWork = st => st.status === 'La lucru' || st.status === 'În pauză';
  async function withWorld(id, fn) {
    const run = () => { const data = load(), world = W.find(data.worlds, id); if (!world) return; fn(world); W.validate(world); save(data); };
    return navigator.locks ? navigator.locks.request(key, run) : run();
  }
  const angles = [
    'o întrebare concretă de lucru sau o părere pe care o vrei de la el',
    'ceva mic și omenesc petrecut azi la lucru (o glumă, o nemulțumire, o reușită)',
    'dacă ați vorbit de curând, revii firesc la ceva rămas în aer din conversația voastră; altfel, îl întrebi ce mai face',
    'o idee sau o observație despre munca ta și ce ai vrea să schimbi'];
  function initiativePick(now = Date.now()) {
    let data; try { data = load(); } catch (e) {jErr(e,'initiativePick'); return []; }
    const out = [];
    for (const world of data.worlds) try {
      if (!world.initiative) continue;
      const ini = world.ini || {}, day = new Date(now).toDateString();
      if (now - (ini.at || 0) < INI_GAP || (ini.day === day && ini.n >= INI_DAY)) continue;
      const time = W.at(world, now);
      const free = world.members.filter(m => CHAR(m) && atWork(W.presence(world, m, time)) && now - (ini.by?.[m.id] || 0) >= INI_MEMBER)
        .sort((a, b) => (ini.by?.[a.id] || 0) - (ini.by?.[b.id] || 0) || a.id.localeCompare(b.id));
      for (const m of free) {
        const st = W.presence(world, m, time), near = world.members.filter(x => x !== m && CHAR(x) && W.presence(world, x, time).location === st.location).map(memberName);
        const task = world.tasks.find(t => t.member === m.id && t.status !== 'done');
        out.push({world:world.id, member:m.id, cid:String(CHAR(m).id), note:u => `(Notă de regie, nu o menționa ca atare: ești la fabrică, în ${named(world.locations, st.location)}, ora ${new Date(time).toLocaleTimeString('ro-RO', {hour:'2-digit', minute:'2-digit'})}, ${st.status === 'În pauză' ? 'în pauză' : W.activity(world, m, time)}${near.length ? '; lângă tine: ' + near.slice(0, 4).join(', ') : ''}. ${u}, directorul, nu e lângă tine.${task ? ` Ai de făcut: „${task.title}”.` : ''} Scrie-i tu, din proprie inițiativă, un mesaj scurt în privat (1-2 propoziții), în felul tău și potrivit cu relația voastră. Despre: ${angles[Math.abs((ini.n || 0) + new Date(now).getDate() + m.id.charCodeAt(m.id.length - 1)) % angles.length]}. Nu repeta ceva ce i-ai mai scris. ${prodContext(world, time)}Alte accidente, comenzi sau cifre nu inventa.)`});
      }
    } catch (e) { console.warn('Fabrica: inițiativa', e); }
    return out;
  }
  async function initiativeDone(pick, text) {
    await withWorld(pick.world, world => {
      const now = Date.now(), day = new Date(now).toDateString(), ini = world.ini || {};
      const by = Object.fromEntries(Object.entries({...ini.by, [pick.member]:now}).filter(([id, t]) => now - t < 3 * 24 * HOUR && W.find(world.members, id)));
      world.ini = {at:now, day, n:(ini.day === day ? ini.n || 0 : 0) + 1, by};
      W.event(world, 'Mesaj', memberName(W.find(world.members, pick.member)) + ' ți-a scris în privat.', W.at(world, now), pick.member);
    });
    if (typeof grp !== 'undefined' && grp?.factoryKey === pick.world) fxLiveUI(grp);
  }
  // cine poate vorbi acum în grup: cei aflați la lucru; de cât timp e lume la lucru (minute, cel mult 10 ore)
  function lifeInfo(g) {
    const world = worldOfGroup(g); if (!world) return null;
    const time = W.at(world), on = t => world.members.filter(m => CHAR(m) && atWork(W.presence(world, m, t)));
    const crew = on(time); let mins = 0;
    while (crew.length > 1 && mins < 600 && on(time - (mins + 15) * W.minute).length > 1) mins += 15;
    const halls = world.locations.map(l => ({l, ppl:crew.filter(m => W.presence(world, m, time).location === l.id)})).filter(x => x.ppl.length);
    return {ids:crew.map(m => String(CHAR(m).id)), mins, note:`Sunt colegi la ${world.name}, în timpul programului; directorul (utilizatorul) NU a fost cu ei în răstimpul acesta. Unde sunt: ${halls.map(x => x.l.name + ': ' + x.ppl.map(m => memberName(m) + ' (' + W.activity(world, m, time) + ')').join(', ')).join('; ')}. Scriu în grupul echipei despre ce fac concret acum, se ajută, se contrazic pe o soluție, glumesc, vorbesc și despre viața lor. Respectă funcțiile. ${prodContext(world, time)}${crewBonds(world, crew)}Alte accidente, comenzi sau cifre nu inventa și nu dezvălui nimic spus în privat.`};
  }
  async function lifeDone(g, summary) {
    if (!summary) return;
    await withWorld(g.factoryKey, world => W.event(world, 'Discuție', 'Colegii au vorbit între ei: ' + String(summary).slice(0, 300), W.at(world)));
  }
  /* ───────── 17.20: producția, deciziile și viața fabricii ───────── */
  const lifeName = m => { const c = CHAR(m); return c ? String(c.name).split(' ')[0] : ''; };
  const pending = world => (world.production?.incidents || []).filter(i => i.status === 'pending');
  const activeOrders = world => (world.production?.orders || []).filter(o => !o.doneAt);
  const dueText = (due, time) => { const d = Math.round((new Date(due).setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 864e5); return time > due ? 'termen depășit' : d === 0 ? 'termen azi' : d === 1 ? 'termen mâine' : 'termen ' + new Date(due).toLocaleDateString('ro-RO', {weekday:'long', day:'numeric', month:'short'}); };
  const CHOICES = {
    equipment: [['repair', 'Repară acum', 'Linia stă până termină mentenanța (circa 30 de minute de lucru).'], ['patch', 'Improvizați și continuați', 'Linia pornește imediat, dar utilajul cedează iar peste două loturi.']],
    quality: [['rework', 'Refaceți lotul', 'Se pierde timp, dar comanda rămâne întreagă.'], ['scrap', 'Casați lotul', 'Nu se pierde timp, dar comanda iese mai mică.']]};
  const orderOf = (world, inc) => { const lot = world.production.lots.find(l => l.id === inc.lot); return {lot, order:world.production.orders.find(o => o.id === lot?.order)}; };
  const choicesOf = inc => CHOICES[inc.kind].filter(x => !(inc.again && x[0] === 'patch'));
  const problem = (world, inc) => { const {lot, order} = orderOf(world, inc); return inc.kind === 'equipment' ? `${inc.again ? 'Utilajul improvizat a cedat din nou' : 'S-a oprit un utilaj'} la comanda „${order.title}”` : `Un lot de ${lot.quantity} bucăți din „${order.title}” nu a trecut controlul`; };
  function prodContext(world, time) {
    const s = world.production; if (!s) return '';
    const act = activeOrders(world), bits = act.slice(0, 3).map(o => { const p = F.progress(s, o), why = F.blocker(world, s, o, time, W); return `„${o.title}”, ${o.quantity} bucăți, ${p.pct}% gata${o.due ? ', ' + dueText(o.due, time) : ''}${why ? ' (' + why.toLowerCase() + ')' : ''}`; });
    const inc = pending(world).slice(0, 2).map(i => problem(world, i) + '; directorul are de ales: ' + choicesOf(i).map(x => x[1].toLowerCase()).join(' sau ') + ' (confirmă din butoanele de sus sau din Producție; dacă îți spune în chat ce vrea, îi amintești firesc să confirme acolo)');
    const last = s.decisions.slice(-2).filter(d => time - d.time < 48 * HOUR).map(d => FL.ACTIONS[d.action]);
    const done = s.orders.filter(o => o.doneAt && time - o.doneAt < 48 * HOUR).slice(-2).map(o => `„${o.title}”${o.due ? o.doneAt > o.due ? ', cu întârziere' : ', la timp' : ''}`);
    return (bits.length ? 'Comenzile în lucru (reale): ' + bits.join('; ') + '. ' : '') + (inc.length ? 'Probleme acum: ' + inc.join('. ') + '. ' : '') + (last.length ? 'Ultimele decizii ale directorului: ' + last.join('; ') + '. ' : '') + (done.length ? 'Terminate de curând: ' + done.join('; ') + '. ' : '');
  }
  function prodShort(world, time) {
    const act = activeOrders(world); if (!act.length) return 'Nicio comandă în lucru.';
    const o = act[0], why = F.blocker(world, world.production, o, time, W);
    return `${o.title}: ${F.progress(world.production, o).pct}%${why ? ' · ' + why : ''}${act.length > 1 ? ` · încă ${act.length - 1}` : ''}`;
  }
  function crewBonds(world, crew) { const L = window.TaifasLiving, rel = world.life?.relations; if (!L || !rel) return ''; const out = [];
    for (let i = 0; i < crew.length; i++) for (let j = i + 1; j < crew.length; j++) { const r = rel[crew[i].id + '>' + crew[j].id]; if (r && (r.Tensiune > 25 || r.Prietenie > 45)) out.push(`${lifeName(crew[i])} și ${lifeName(crew[j])} ${r.Tensiune > 25 ? 's-au mai contrazis la lucru' : 'se înțeleg bine'}`); }
    return out.length ? 'Între ei: ' + out.slice(0, 5).join('; ') + '. ' : ''; }
  function lifeLine(world, m) { const x = [FL.moodText(world, m.id), ...FL.bondsText(world, m.id, lifeName, 1).map(t => t.replace('între voi', 'între ei').replace('v-ați mai contrazis', 's-au mai contrazis').replace('vă înțelegeți bine', 'se înțeleg bine').replace('începeți să vă apropiați', 'se apropie'))].filter(Boolean); return x.length ? `<small class="fx-mood">${h(x.join(' · '))}</small>` : ''; }
  function strips(world, time) {
    const out = [];
    for (const i of pending(world).slice(0, 1)) out.push(`<div class="fx-strip warn"><span><b>${h(problem(world, i))}.</b> Tu decizi.</span><span class="fx-sb">${choicesOf(i).map(x => `<button type="button" data-fxdo="decide" data-id="${h(i.id)}" data-v="${x[0]}">${h(x[1])}</button>`).join('')}</span></div>`);
    const inv = (world.life?.invites || []).find(i => i.state === 'pending' && time <= i.until), who = inv && W.find(world.members, inv.member);
    if (who && CHAR(who)) out.push(`<div class="fx-strip"><span><b>${h(lifeName(who))}</b> ${h(FL.INVITES[inv.kind].ask)}.</span><span class="fx-sb"><button type="button" data-fxdo="yes" data-id="${h(inv.id)}">Mă duc</button><button type="button" data-fxdo="no" data-id="${h(inv.id)}">Nu acum</button></span></div>`);
    if (world.digest?.lines?.length) out.push(`<div class="fx-strip"><span><b>Cât ai lipsit:</b> ${h(world.digest.lines.slice(0, 3).join(' '))}</span><span class="fx-sb"><button type="button" data-fxdo="log">Vezi</button><button type="button" data-fxdo="seen" aria-label="Închide rezumatul">✕</button></span></div>`);
    return out.length ? `<div class="fx-strips">${out.join('')}</div>` : '';
  }
  function wireFx(root, worldId) { root.querySelectorAll('[data-fxdo]').forEach(b => b.onclick = e => { e.stopPropagation(); fxDo(b, worldId); }); }
  const redraw = worldId => { if (typeof grp !== 'undefined' && grp?.factoryKey === worldId) fxLiveUI(grp); if (isOpen() && !busy && !dialog.querySelector('form:focus-within')) render(); if (typeof renderHome === 'function' && !document.getElementById('vHome').hidden) renderHome(); };
  let doing = false;
  async function fxDo(b, worldId) {
    if (doing) return; doing = true;
    const {fxdo:act, id, v} = b.dataset;
    try {
      if (act === 'decide') await decide(worldId, id, v);
      if (act === 'yes' || act === 'no') await answerInvite(worldId, id, act === 'yes');
      if (act === 'seen' || act === 'log') { await withWorld(worldId, w => { delete w.digest; }); redraw(worldId); if (act === 'log') logSheet(worldId); }
    } catch (e) { toast(e.message, 4000); redraw(worldId); } finally { doing = false; }
  }
  // ultima vizită: după cel puțin o oră, un rezumat scurt
  let seenLast = 0;
  function touchSeen(worldId) {
    const now = Date.now(); if (now - seenLast < 60e3 || document.hidden) return; seenLast = now;
    withWorld(worldId, w => { const t = W.at(w, now), prev = w.seen;
      if (prev && now - prev.real >= HOUR) { const lines = FL.digest(w, prev.time); if (lines.length) w.digest = {lines, at:now}; else delete w.digest; }
      w.seen = {real:now, time:t}; }).then(() => { if (typeof grp !== 'undefined' && grp?.factoryKey === worldId) fxLiveUI(grp); }).catch(e => console.warn('Fabrica: vizita', e));
  }
  const groupOf = worldId => typeof groups !== 'undefined' && groups.find(x => x.factoryKey === worldId);
  const onShift = (world, time) => world.members.filter(m => CHAR(m) && atWork(W.presence(world, m, time)));
  async function decide(worldId, incId, action) {
    let label = '', text = '', ids = [], sides = '';
    await withWorld(worldId, w => {
      const time = W.at(w); W.tick(w, time);
      const inc = w.production?.incidents.find(i => i.id === incId); if (!inc) throw Error('Problema nu mai există.');
      text = problem(w, inc); label = CHOICES[inc.kind].find(x => x[0] === action)?.[1] || action;
      F.decide(w.production, incId, action, time); inc.told = true;
      FL.decided(w, inc, action, time); F.finish(w, w.production, time, W);
      W.event(w, 'Decizie', `${text}. Ai decis: ${label.toLowerCase()}.`, time);
      const crew = onShift(w, time), st = (inc.stances || []).map(s => ({...s, m:W.find(w.members, s.member)})).filter(s => s.m && CHAR(s.m));
      ids = [...new Set([...st.map(s => s.m), ...crew.filter(m => m.department === (inc.kind === 'equipment' ? 'd3' : 'd1')), ...crew])].filter(m => crew.includes(m)).slice(0, 2).map(m => String(CHAR(m).id));
      sides = st.map(s => `${memberName(s.m)} susținuse ${FL.ACTIONS[s.action]}`).join('; ');
    });
    closeSheet(); redraw(worldId); toast('Decizie: ' + label.toLowerCase() + '.');
    const g = groupOf(worldId); if (!g || !window.fxPost) return;
    await window.fxPost(g, `Ai decis: ${label.toLowerCase()} (${text.charAt(0).toLowerCase() + text.slice(1)}).`);
    window.fxScene(g, {ids, max:2, note:`${text}. Directorul tocmai a decis: ${label.toLowerCase()}. ${sides ? sides + '. ' : ''}Reacționează scurt și firesc la decizie, fiecare după cum gândește: cine a fost ascultat e mulțumit, cine nu acceptă, dar poate mormăi. Nu reiau discuția.`}).catch(e => jErr(e,'decide'));
  }
  async function answerInvite(worldId, invId, yes) {
    let c, note = '', room = '';
    await withWorld(worldId, w => { const time = W.at(w), inv = FL.answer(w, invId, yes, time), m = W.find(w.members, inv.member); c = CHAR(m); room = named(w.locations, inv.location);
      W.event(w, 'Invitație', yes ? `Te-ai dus cu ${memberName(m)}: ${FL.INVITES[inv.kind].label.toLowerCase()}.` : `Ai amânat invitația de la ${memberName(m)}.`, time, m.id);
      note = `(Notă de regie, nu o menționa ca atare: l-ai chemat pe director (${FL.INVITES[inv.kind].label.toLowerCase()}) și tocmai a venit. Sunteți acum față în față, în ${room}. Începe tu conversația, cu o replică scurtă și firească, legată de motivul pentru care l-ai chemat.)`; });
    redraw(worldId);
    if (!yes) return toast('I-ai spus că nu acum.');
    if (!c) return;
    await openChat(c.id); toast(`Ești cu ${c.name} în ${room}.`);
    window.fxMeet?.(c, note);   // (în fișierul ăsta, reply e funcția vechiului chat din hale)
  }
  /* vești: problemele noi, comenzile gata și termenele depășite apar în grup; la o problemă, doi colegi susțin păreri diferite */
  let telling = false;
  async function announce() {
    if (telling || document.hidden || !chars.length || typeof groups === 'undefined' || !window.fxPost || (typeof locked !== 'undefined' && locked)) return;
    let data; try { data = load(); } catch (e) {jErr(e,'announce'); return; }
    for (const world of data.worlds) {
      const s = world.production, g = groupOf(world.id); if (!s || !g) continue;
      const time = W.at(world), inc = s.incidents.find(i => i.status === 'pending' && !i.told), fin = s.orders.find(o => o.doneAt && !o.told), late = s.orders.find(o => !o.doneAt && o.due && time > o.due && !o.lateTold), item = inc || fin || late;
      if (!item) continue;
      telling = true;
      try {
        await withWorld(world.id, w => { const p = w.production, t = W.at(w); if (inc) { const x = p.incidents.find(i => i.id === inc.id); if (x) x.told = true; } else if (fin) { const x = p.orders.find(o => o.id === fin.id); if (x) { x.told = true; FL.delivered(w, x, t); } } else { const x = p.orders.find(o => o.id === late.id); if (x) x.lateTold = true; } });
        const stale = time - (inc ? inc.time : fin ? fin.doneAt : late.due) > 24 * HOUR;
        if (stale && !inc) continue;   // vești vechi: rămân în Registru
        const crew = onShift(world, time), idOf = m => String(CHAR(m).id);
        const text = inc ? `⚠️ ${problem(world, inc)}. Alegi tu: ${choicesOf(inc).map(x => x[1].toLowerCase()).join(' sau ')}.` : fin ? `📦 Comanda ${world.events.findLast(e => e.kind === 'Comandă' && e.text.startsWith('„' + fin.title))?.text || '„' + fin.title + '” e gata.'}` : `⏰ Comanda „${late.title}” a depășit termenul.`;
        await window.fxPost(g, text); redraw(world.id);
        if (!crew.length) continue;
        if (inc) {
          const dep = inc.kind === 'equipment' ? 'd3' : 'd1', who = [...crew].sort((a, b) => Number(b.department === dep) - Number(a.department === dep) || Number(b.department === 'd0') - Number(a.department === 'd0')).slice(0, 3), ch = choicesOf(inc);
          const r = await window.fxScene(g, {ids:who.map(idOf), max:3, choices:ch.map(x => x[0]), note:`${problem(world, inc)}. Directorul trebuie să aleagă: ${ch.map(x => `${x[0]} = ${x[1]} (${x[2]})`).join('; ')}. ${ch.length > 1 && who.length > 1 ? 'Cel puțin doi susțin variante DIFERITE, fiecare cu argumentul lui concret, după fire și funcție. ' : 'Își spun părerea scurt. '}Îi cer directorului să decidă.${prodContext(world, time) ? ' ' + prodContext(world, time) : ''}`});
          const st = (r?.stances || []).map(x => ({member:world.members.find(m => CHAR(m) && idOf(m) === x.cid)?.id, action:x.action})).filter(x => x.member);
          if (st.length) { await withWorld(world.id, w => { const x = w.production?.incidents.find(i => i.id === inc.id); if (x && x.status === 'pending') x.stances = st; }); redraw(world.id); }
        } else if (fin) await window.fxScene(g, {ids:crew.slice(0, 3).map(idOf), max:2, note:`Comanda „${fin.title}” tocmai s-a terminat${fin.due ? fin.doneAt > fin.due ? ', dar cu întârziere' : ', la timp' : ''}. Reacționează scurt, ca niște oameni care au muncit la ea.`});
      } finally { telling = false; }
      return;
    }
  }
  const SAMPLES = [['Perdele pentru Hotel Carpați', 80], ['Halate pentru clinica din Sibiu', 120], ['Fețe de masă pentru nunta din Brașov', 60], ['Uniforme pentru o brutărie', 40], ['Pături pentru cabana din Bucegi', 100], ['Costume pentru teatrul din Cluj', 40]];
  function prodSheet(worldId) {
    const world = W.find(load().worlds, worldId); if (!world) return;
    const time = W.at(world), s = world.production || {orders:[], lots:[], incidents:[], stock:0}, act = activeOrders(world), fin = s.orders.filter(o => o.doneAt).slice(-12).reverse(), need = F.shortage(s);
    const dep = stage => world.production ? world.production.departments[stage] : ({materials:'d2', production:'d0', quality:'d1', shipping:'d2', repair:'d3'})[stage];
    const bar = o => { const p = F.progress(s, o), why = F.blocker(world, s, o, time, W);
      return `<article class="fx-order"><div class="fx-oh"><b>${h(o.title)}</b><span>${p.pct}%</span></div><div class="fx-bar" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
        <small>${o.quantity} bucăți · ${p.lots === 1 ? 'un lot' : p.lots + ' loturi'}${o.due ? ` · <span class="${time > o.due ? 'late' : ''}">${h(dueText(o.due, time))}</span>` : ''}</small>
        <small>${F.phases.filter(x => p.stages[x]).map(x => `${h(F.labels[x])}: ${p.stages[x]}`).concat(p.shipped ? 'Expediate: ' + p.shipped : [], p.held ? 'Oprite la control: ' + p.held : [], p.scrapped ? 'Casate: ' + p.scrapped : []).join(' · ')}</small>
        ${why ? `<small class="late">${h(why)}</small>` : '<small class="fx-okk">Se lucrează</small>'}<button type="button" class="fx-link" data-fxrm="${h(o.id)}">Anulează comanda</button></article>`; };
    const sh = fxSheet(`<h4>Producție</h4><div class="pad fx-prod">
      ${pending(world).map(i => `<section class="fx-decide"><h5>${h(problem(world, i))}</h5>${choicesOf(i).map(x => { const who = (i.stances || []).filter(q => q.action === x[0]).map(q => lifeName(W.find(world.members, q.member) || {})).filter(Boolean);
        return `<button type="button" data-fxdo="decide" data-id="${h(i.id)}" data-v="${x[0]}"><b>${h(x[1])}</b><small>${h(x[2])}</small>${who.length ? `<small class="fx-okk">${who.length > 1 ? 'Susțin' : 'Susține'} ${h(who.join(', '))}</small>` : ''}</button>`; }).join('')}</section>`).join('')}
      <h5>În lucru</h5>${act.length ? act.map(bar).join('') : '<p class="lw-muted">Nicio comandă în lucru. Pornește una mai jos.</p>'}
      <section class="fx-stock"><span>Materiale în stoc: <b>${s.stock}</b>${need ? `<small class="late">Mai trebuie ${need} pentru comenzile pornite</small>` : ''}</span><button type="button" data-fxstock="${need || 50}">Adu ${need || 50}</button></section>
      <details${act.length ? '' : ' open'}><summary>Comandă nouă</summary><form id="fxOrder"><label>Ce se face și pentru cine<input name="title" maxlength="120" required placeholder="ex. Perdele pentru Hotel Carpați"></label>
        <div class="fx-two"><label>Bucăți<input name="qty" type="number" min="1" max="500" value="40" required></label><label>Termen<select name="due"><option value="1">mâine</option><option value="2" selected>în 2 zile</option><option value="5">în 5 zile</option><option value="10">în 10 zile</option><option value="0">fără termen</option></select></label></div>
        <label class="lw-check"><input type="checkbox" name="mat" checked> Adu și materialele</label><div class="fx-two"><button type="button" id="fxSample">Dă-mi o idee</button><button class="fx-go">Pornește comanda</button></div></form></details>
      <details><summary>Cine face fiecare etapă</summary><p class="lw-muted">Dacă ai echipă puțină, aceeași secție poate face mai multe etape.</p>${F.stages.map(x => `<label class="fx-stage">${h(x === 'repair' ? 'Reparații' : F.labels[x])}<select data-fxstage="${x}">${options(world.departments, dep(x), 'Nimeni')}</select></label>`).join('')}</details>
      ${fin.length ? `<details><summary>Terminate (${fin.length})</summary>${fin.map(o => { const p = F.progress(s, o); return `<div class="fx-done"><span><b>${h(o.title)}</b><small>${o.quantity} bucăți · ${h(dt(o.doneAt))}${o.due ? o.doneAt > o.due ? ' · cu întârziere' : ' · la timp' : ''}${p.scrapped ? ' · loturi casate: ' + p.scrapped : ''}</small></span><button type="button" class="fx-link" data-fxrm="${h(o.id)}">Șterge</button></div>`; }).join('')}</details>` : ''}</div>`, 'prod');
    wireFx(sh, worldId);
    const change = async (fn, msg) => { try { await withWorld(worldId, w => { const t = W.at(w); W.tick(w, t); fn(F.stateFor(w, t), w, t); }); if (msg) toast(msg); redraw(worldId); prodSheet(worldId); } catch (e) { toast(e.message, 4000); } };
    sh.querySelector('[data-fxstock]').onclick = e => { const n = +e.currentTarget.dataset.fxstock; change(st => F.receive(st, n), 'Au ajuns materialele.'); };
    sh.querySelectorAll('[data-fxstage]').forEach(x => x.onchange = () => { const v = x.value, k = x.dataset.fxstage; change(st => { st.departments[k] = v; }); });
    sh.querySelectorAll('[data-fxrm]').forEach(x => x.onclick = () => { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Sigur? Atinge din nou'; return; } change(st => F.remove(st, x.dataset.fxrm)); });
    sh.querySelector('#fxSample').onclick = () => { const f = sh.querySelector('#fxOrder'), k = SAMPLES[(+f.dataset.k || 0) % SAMPLES.length]; f.dataset.k = (+f.dataset.k || 0) + 1; f.title.value = ''; f.elements.title.value = k[0]; f.elements.qty.value = k[1]; };
    sh.querySelector('#fxOrder').onsubmit = e => { e.preventDefault(); const f = e.target.elements, title = f.title.value.trim(), qty = Number(f.qty.value), days = Number(f.due.value), mat = f.mat.checked;
      change((st, w, t) => { const due = days ? new Date(t + days * 864e5).setHours(16, 0, 0, 0) : 0; F.order(st, title, qty, W.id, {at:t, due}); const lack = F.shortage(st); if (mat && lack) F.receive(st, lack); W.event(w, 'Comandă', `Ai pornit comanda „${title}”, ${qty} bucăți.`, t); }, 'Comanda a pornit.'); };
  }
  window.TaifasFabrica = {announce, prodSheet, refresh, decide, answerInvite, initiativePick, initiativeDone, lifeInfo, lifeDone, liveUI:fxLiveUI, context, canon, homeCards, news, open:openFactory, openTeam,
    staffContext:(id, g) => canon(charById(id), 'turn'), isFactoryChar:c => !!memberOfChar(c)};
  window.addEventListener('storage', event => { if (event.key === key) refresh(); });
  setInterval(refresh, 5000);
  refresh();
})();
