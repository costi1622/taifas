(function (root) {
  'use strict';
  const F = root.TaifasFactory || (typeof require === 'function' && require('./factory-core.js'));
  const minute = 60000;
  const id = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const find = (rows, key) => rows.find(row => row.id === key);
  const at = (world, now = Date.now()) => world.clock.mode === 'real' ? now :
    world.clock.time + (world.clock.mode === 'hybrid' ? Math.max(0, now - world.clock.anchor) : 0);

  function factory(name, now = Date.now()) {
    const time = new Date(now);
    time.setHours(8, 0, 0, 0);
    return {
      id: id(), name, clock: {mode: 'hybrid', time: +time, anchor: now}, initiative: true,
      departments: ['Producție', 'Calitate', 'Logistică', 'Mentenanță', 'Administrație'].map((name, i) => ({id: 'd' + i, name})),
      locations: ['Hală de producție', 'Laborator', 'Depozit', 'Atelier', 'Biroul directorului', 'Sala de pauză', 'Sala de ședințe'].map((name, i) => ({id: 'l' + i, name, department: i < 5 ? 'd' + i : '', x: i % 3 + 1, y: Math.floor(i / 3) + 1})),
      roles: ['Operator', 'Șef de secție', 'Tehnician', 'Inspector', 'Coordonator'].map((name, i) => ({id: 'r' + i, name})),
      members: [], tasks: [], meetings: [], notes: [], messages: [], events: [], lastTick: +time
    };
  }

  function event(world, kind, text, time = at(world), member = '') {
    world.events.push({id: id(), kind, text, time, member});
    if (world.events.length > 300) {   // 17.20: prezențele vechi pleacă primele, ca să rămână ce contează
      const i = world.events.findIndex(row => row.kind === 'Prezență');
      world.events.splice(i >= 0 && i < 280 ? i : 0, 1); world.events = world.events.slice(-300);
    }
  }

  const clockMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

  function presence(world, member, time = at(world)) {
    const meeting = world.meetings.find(row => row.status !== 'cancelled' &&
      row.start <= time && time < row.end && row.members.includes(member.id));
    if (meeting) return {location: meeting.location, status: 'În ședință'};
    if (member.move && time >= (member.move.from ?? -Infinity) && time < member.move.until) return {location: member.move.location, status: 'Deplasare'};
    const date = new Date(time);
    const current = date.getHours() * 60 + date.getMinutes();
    const start = clockMinutes(member.start);
    const end = clockMinutes(member.end);
    const offset = (current - start + 1440) % 1440;
    const day = (date.getDay() + (current < start ? 6 : 0)) % 7;
    const active = member.days.includes(day) && offset < (end - start + 1440) % 1440;
    if (!active) return {location: '', status: 'În afara programului'};
    const breakAt = clockMinutes(member.breakAt);
    const onBreak = member.breakLocation && (current - breakAt + 1440) % 1440 < member.breakLength;
    return onBreak ? {location: member.breakLocation, status: 'În pauză'} : {location: member.location, status: 'La lucru'};
  }

  const sceneInterval = 30 * minute;
  const routines = {
    d0: ['pregătește postul pentru următoarea piesă', 'verifică reglajele la linie', 'compară o piesă cu mostra'],
    d1: ['verifică o mostră', 'compară măsurătorile cu fișa', 'discută o observație din control'],
    d2: ['pregătește materialele pentru hală', 'verifică etichetele', 'grupează materialele pentru predare'],
    d3: ['ascultă un utilaj în mers', 'pregătește sculele pentru verificare', 'verifică zona din jurul utilajului'],
    d4: ['trece în revistă programul echipei', 'pregătește informațiile pentru colegi', 'răspunde la o solicitare din hală']
  };
  const sharedRoutine = ['discută cu echipa despre schimb', 'își pregătește locul de lucru', 'trece în revistă ce urmează'];

  function activity(world, member, time) {
    const status = presence(world, member, time).status;
    if (status !== 'La lucru') return status;
    const lot = world.production?.lots.find(row => row.worker === member.id);   // 17.20: munca reală, dacă are una
    if (lot) return ({materials:'pregătește materialele', production:'lucrează', quality:'face controlul de calitate', shipping:'pregătește expedierea'}[lot.stage] || 'lucrează') +
      ' la comanda „' + world.production.orders.find(row => row.id === lot.order)?.title + '”';
    const items = routines[member.department] || sharedRoutine;
    const offset = member.id.charCodeAt(0);
    return items[((Math.floor(time / sceneInterval) + offset) % items.length + items.length) % items.length];
  }

  function ambient(world, location, time) {
    const channel = {type:'location', id:location};
    const people = participants(world, channel, time);
    if (people.length < 2) return;
    const slot = Math.floor(time / sceneInterval);
    const previous = world.messages.findLast(row => row.ambient && row.channel === location);
    if (previous && Math.floor(previous.time / sceneInterval) >= slot) return;
    const index = (slot % people.length + people.length) % people.length;
    const first = people[index], second = people[(index + 1) % people.length];
    const room = find(world.locations, location);
    const style = {
      d0: ['Mai stai puțin la linie? Aș vrea să ne uităm la piesa asta împreună.', 'Sigur. O punem lângă mostră și vedem ce diferă.'],
      d1: ['Te uiți cu mine peste măsurători? Aș vrea încă o părere.', 'Da, adu fișa lângă mostră și verificăm împreună.'],
      d2: ['Când ai un minut, mă ajuți să verific etichetele înainte de predare?', 'Da, începem cu materialele pentru hală.'],
      d3: ['Ai auzit și tu sunetul ăsta? Vrei să ascultăm împreună?', 'Da, hai să vedem de unde vine.'],
      d4: ['Ai un minut să ne uităm peste programul de azi?', 'Da. Hai să vedem și cine mai e prin hală.']
    };
    const greetings = [
      ['Cum îți merge schimbul până acum?', 'Bine. Mă bucur să te prind un minut, voiam să te întreb și eu ceva.'],
      ['După ce terminăm aici, bem o cafea?', 'Sigur. Ne vedem în pauză.'],
      ['Ai timp să trecem împreună peste ce urmează?', 'Da, sunt aici. Cu ce începem?']
    ];
    const differingViews = {
      d0:['Eu aș păstra materialul mai moale pentru piesa asta.', 'La atingere, da. Dar celălalt ține mai bine forma. Le punem alături?'],
      d1:['După măsurătoarea asta, eu aș verifica încă o mostră.', 'Mă gândeam să repetăm mai întâi aici. Poate n-am așezat-o drept prima oară.'],
      d2:['Eu aș pune rolele astea lângă ieșire.', 'Acolo ne stau în drum. Pe raftul din capăt le găsim și mâine.'],
      d3:['Cred că putem încerca încă o dată.', 'Eu aș asculta puțin înainte. Sunetul ăla nu era acolo ieri.'],
      d4:['Hai să discutăm acum cu toată lumea, să lămurim.', 'Eu aș vorbi întâi cu cele din hală. S-ar putea să vedem problema altfel după.']
    };
    const used = world.messages.filter(row => row.ambient && row.channel === location).slice(-4).map(row => row.text);
    const candidates = [style[room?.department], differingViews[room?.department], ...greetings].filter(Boolean);
    const ordered = candidates.map((_, i) => candidates[((slot + i) % candidates.length + candidates.length) % candidates.length]);
    const lines = ordered.find(pair => pair.every(text => !used.includes(text))) || ordered[0];
    for (const [i, speaker] of [first, second].entries()) {
      world.messages.push({id:id(), type:'location', channel:location, speaker:speaker.id,
        audience:people.map(member => member.id), time, text:lines[i], ambient:true});
    }
    world.messages = world.messages.slice(-600);
  }

  function tick(world, time) {
    F.advance(world, time, api);
    const previous = world.lastTick;
    if (time <= previous) return false;
    for (const meeting of world.meetings) {
      if (meeting.status === 'cancelled') continue;
      if (!meeting.started && time >= meeting.start) {
        meeting.started = true;
        event(world, 'Ședință', 'A început: ' + meeting.title, meeting.start);
      }
      if (!meeting.ended && time >= meeting.end) {
        meeting.ended = true;
        event(world, 'Ședință', 'S-a încheiat: ' + meeting.title, meeting.end);
      }
    }
    for (const task of world.tasks) {
      if (!task.warned && task.status !== 'done' && task.due && time >= task.due) {
        task.warned = true;
        event(world, 'Sarcină', 'Termen depășit: ' + task.title, task.due, task.member);
      }
    }
    for (const member of world.members) {
      const before = presence(world, member, previous);
      const after = presence(world, member, time);
      if (before.status !== after.status || before.location !== after.location) {
        event(world, 'Prezență', after.status + (after.location ? ' · ' + find(world.locations, after.location)?.name : ''), time, member.id);
      }
    }
    if (world.sceneMode && Math.floor(previous / sceneInterval) !== Math.floor(time / sceneInterval)) {
      for (const location of world.locations) ambient(world, location.id, time);
    }
    world.lastTick = time;
    return true;
  }

  function participants(world, channel, time) {
    if (['person', 'personal'].includes(channel.type)) return world.members.filter(member => member.id === channel.id);
    if (channel.type === 'meeting') {
      const meeting = find(world.meetings, channel.id);
      if (!meeting || meeting.status === 'cancelled' || time < meeting.start || time >= meeting.end) return [];
      return world.members.filter(member => meeting.members.includes(member.id) &&
        presence(world, member, time).location === meeting.location);
    }
    return world.members.filter(member => presence(world, member, time).location === channel.id);
  }

  function chatParticipants(world, channel, time) {
    if (channel.type === 'crew') return world.members;
    const present = participants(world,channel,time);
    if (channel.type !== 'location') return present;
    return [...new Set([...present,...world.members.filter(member => member.location === channel.id)])];
  }

  function channelMessages(world, channel) {
    return world.messages.filter(row => row.channel === channel.id &&
      (row.type === channel.type || channel.type === 'person' && row.type === 'personal'));
  }

  function history(world, channel, audience) {
    return channelMessages(world, channel).filter(row =>
      audience.every(member => row.audience.includes(member.id))).slice(-16);
  }

  function knowledge(world, audience, channel) {
    if (!audience.length) return [];
    return world.notes.filter(note => note.scope === 'world' ||
      (note.scope === 'department' && audience.every(member => member.department === note.target)) ||
      (note.scope === 'person' && channel.type === 'person' && audience[0].id === note.target) ||
      (note.scope === 'meeting' && channel.type === 'meeting' && channel.id === note.target)).slice(-20);
  }

  /* 17.19: notele din Organizare → Memorie, împărțite după cine are voie să le știe.
     public = toată echipa; restul doar pentru personajul care vorbește: secția lui, ședințele lui și, numai în privat, notele despre el. */
  function notesFor(world, member, scope) {
    const text = rows => rows.slice(-12).map(row => row.text.replace(/\s+/g, ' ').trim().slice(0, 600));
    if (!member) return text(world.notes.filter(note => note.scope === 'world'));
    return text(world.notes.filter(note => (note.scope === 'department' && !!member.department && note.target === member.department) ||
      (note.scope === 'meeting' && !!find(world.meetings, note.target)?.members.includes(member.id)) ||
      (note.scope === 'person' && scope === 'private' && note.target === member.id)));
  }

  const hour = 60 * minute;
  const unfinished = /[?]|\b(?:promit|rămâne|mâine|data viitoare|mai vorbim|revin|verific|interviu)\b/i;

  function conversationThreads(world, channel, people, time) {
    const rows = channelMessages(world,channel);
    const recalled = new Set(rows.filter(row => row.story?.ref).map(row => row.story.ref));
    return rows.filter(row => !row.ambient && !row.story && row.text.trim().length >= 12 &&
      time - row.time >= 30 * minute && time - row.time <= 14 * 24 * hour &&
      (row.remember || unfinished.test(row.text)) && !recalled.has(row.id) &&
      people.every(member => row.audience.includes(member.id))).slice(-3).reverse();
  }

  function storyMessage(world, channel, people, speaker, text, time, story) {
    const message = {id:id(), type:channel.type, channel:channel.id, audience:people.map(member => member.id),
      speaker, text, time, ...(story ? {story} : {})};
    world.messages.push(message);
    world.messages = world.messages.slice(-600);
    return message;
  }

  const excerpt = text => text.replace(/\s+/g,' ').trim().slice(0,125);
  const quoted = text => '„' + excerpt(text) + (text.trim().length > 125 ? '…' : '') + '”';

  function welcome(world, roomId, time) {
    ambient(world,roomId,time);
    if (!world.initiative) return;
    const channel = {type:'location', id:roomId};
    const people = participants(world,channel,time);
    if (!people.length) return;
    const rows = channelMessages(world,channel);
    const previous = rows.findLast(row => row.story?.kind === 'arrival');
    if (previous && time - previous.time < 3 * hour) return;
    const followup = conversationThreads(world,channel,people,time)[0];
    const speaker = followup && find(people,followup.speaker) ||
      people[((Math.floor(time / sceneInterval) % people.length) + people.length) % people.length];
    const openings = {
      d0:['Bine că ai trecut pe aici. Ai un minut să te uiți cu noi la mostra asta?', 'Noi încă ne contrazicem pe materialul ăsta. Tu pe care l-ai alege?'],
      d1:['Hei. Am mostra pe masă acum. Vrei să te uiți cu mine?', 'Dacă tot ai trecut, mai am o observație despre mostra de aici.'],
      d2:['Ai un minut? Voiam să-ți arăt cum am pregătit materialele pentru hală.', 'Abia te prind. Unde ți-ar fi mai ușor să găsești materialele mâine?'],
      d3:['Ești prin atelier? Vino puțin, vreau să-ți arăt ceva la utilaj.', 'Am două idei pentru utilaj. Ai chef să le auzi?'],
      d4:['Ce bine că te prind. Ai timp să ne uităm puțin peste program?', 'Voiam să te caut mai târziu. Ai un minut acum?']
    };
    const candidates = openings[find(world.locations,roomId)?.department] ||
      ['Hei, ai câteva minute să stăm de vorbă?', 'A, ai ajuns. Cum îți merge ziua?'];
    const text = followup ? 'Apropo de discuția de aici: ' + quoted(followup.text) + ' Mai revenim la asta?' :
      candidates.find(line => line !== previous?.text) || candidates[0];
    return storyMessage(world,channel,people,speaker.id,text,time,
      {kind:'arrival', ...(followup ? {ref:followup.id} : {})});
  }

  const offers = {
    date:'Mi-ar plăcea să ieșim cândva doar noi doi. Ce zici?',
    hug:'Mi-ar plăcea să te îmbrățișez. Vrei și tu?',
    kiss:'Aș vrea să te sărut. Îți dorești și tu?'
  };

  function proactive(world,time,preferences) {
    if (!world.initiative) return;
    const latest = world.messages.findLast(row => row.type === 'person' && row.story);
    if (latest && time - latest.time < 3 * hour) return;
    for (const member of world.members) {
      const preference = preferences(member);
      if (!preference || preference.mode === 'work') continue;
      const scope = {type:'person',id:member.id};
      const rows = channelMessages(world,scope);
      const last = rows.at(-1);
      const priorInitiative = rows.findLast(row => row.story);
      if (!last || time - last.time < 2 * hour || time - last.time > 14 * 24 * hour ||
          priorInitiative && (priorInitiative.story.unread || time - priorInitiative.time < 18 * hour) ||
          rows.filter(row => !row.speaker && row.text.trim()).length < 2 ||
          !rows.some(row => row.speaker && !row.story && row.text.trim())) continue;
      const relationship = world.production?.relationships.find(row => row.member === member.id);
      if (relationship?.stage === 'ended') continue;
      const thread = conversationThreads(world,scope,[member],time).find(row => time - row.time >= 6 * hour);
      const previousOffer = rows.findLast(row => row.story?.kind === 'offer');
      const offerBlocked = previousOffer && time - previousOffer.time < (previousOffer.story.state === 'declined' ? 72 : 24) * hour;
      const canOffer = preference.mode === 'romantic' && preference.adult && !offerBlocked;
      if (thread && !(canOffer && priorInitiative?.story.kind === 'memory')) {
        return storyMessage(world,scope,[member],member.id,
          'Mi-a rămas în minte ce vorbeam: ' + quoted(thread.text) + ' Cum mai stă treaba?',
          time,{kind:'memory',ref:thread.id,unread:true});
      }
      if (canOffer) {
        const stage = relationship?.stage || 'friendly';
        const justHugged = previousOffer?.story.offer === 'hug' && previousOffer.story.state === 'accepted';
        const kind = stage === 'friendly' ? 'date' : stage === 'close' || stage === 'affectionate' && justHugged ? 'kiss' : 'hug';
        return storyMessage(world,scope,[member],member.id,offers[kind],time,
          {kind:'offer',offer:kind,state:'open',unread:true});
      }
      const greetings = preference.mode === 'romantic' && preference.adult ?
        ['Mi-a făcut bine să vorbesc cu tine. Mai ai un pic de timp azi?', 'M-am gândit la tine. Cum ți-a mers ziua?'] :
        ['Mi-a plăcut că am apucat să vorbim. Ce mai faci?', 'Hei, te prind într-un moment bun? Voiam să mai stăm de vorbă.'];
      const text = greetings.find(line => line !== priorInitiative?.text) || greetings[0];
      return storyMessage(world,scope,[member],member.id,text,time,{kind:'hello',unread:true});
    }
  }

  function markRead(world,memberId) {
    let changed = false;
    for (const row of channelMessages(world,{type:'person',id:memberId})) {
      if (row.story?.unread) { row.story.unread = false; changed = true; }
    }
    return changed;
  }

  function answerOffer(world,messageId,member,character,answer,time,mode) {
    const row = find(world.messages,messageId);
    if (!member || row?.type !== 'person' || row.channel !== member.id || row.story?.kind !== 'offer' ||
        row.story.state !== 'open' || !['accept','decline'].includes(answer)) throw Error('Propunerea nu mai este disponibilă.');
    if (time < row.time || time - row.time >= 24 * hour) throw Error('Propunerea a expirat.');
    if (mode !== 'romantic' || !F.adult(character)) throw Error('Relația romantică nu este disponibilă.');
    const acceptance = answer === 'accept';
    const response = acceptance ? F.acceptOffer(world,member,character,row.story.offer,time) :
      'Sigur. E în regulă, putem vorbi despre altceva.';
    row.story.state = acceptance ? 'accepted' : 'declined';
    row.story.unread = false;
    const scope = {type:'person',id:member.id};
    storyMessage(world,scope,[member],'',acceptance ? 'Da, și eu aș vrea.' : 'Prefer să nu, acum.',time);
    storyMessage(world,scope,[member],member.id,response,time);
  }

  function checkManager(world, member, manager) {
    const seen = new Set([member]);
    while (manager) {
      if (seen.has(manager)) return false;
      seen.add(manager);
      const supervisor = find(world.members, manager);
      if (!supervisor) return false;
      manager = supervisor.manager;
    }
    return true;
  }

  function validate(world) {
    const str = (value, limit = 300) => typeof value === 'string' && value.length <= limit;
    const key = value => str(value, 120) && !!value && /^[\w.-]+$/.test(value);
    const date = value => Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15;
    const time = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
    const one = (value, options) => options.includes(value);
    const need = value => { if (!value) throw Error('Fișier Living Worlds invalid sau incompatibil.'); };
    const rows = (name, limit) => {
      const list = world[name];
      need(Array.isArray(list) && list.length <= limit && list.every(row => row && key(row.id)));
      need(new Set(list.map(row => row.id)).size === list.length);
      return list;
    };
    need(world && key(world.id) && str(world.name, 120) && world.name.trim() &&
      world.clock && one(world.clock.mode, ['manual', 'hybrid', 'real']) &&
      date(world.clock.time) && date(world.clock.anchor) && date(world.lastTick) && typeof world.initiative === 'boolean');
    need(world.sceneMode === undefined || world.sceneMode === true);
    const departments = rows('departments', 100);
    const roles = rows('roles', 100);
    const locations = rows('locations', 100);
    need(world.visitLocation === undefined || !!find(locations, world.visitLocation));
    const members = rows('members', 300);
    const meetings = rows('meetings', 300);
    const ref = (list, value) => key(value) && !!find(list, value);
    const optional = (list, value) => value === '' || ref(list, value);
    const roster = list => Array.isArray(list) && list.length <= 300 && new Set(list).size === list.length && list.every(value => ref(members, value));
    need([...departments, ...roles, ...locations].every(row => str(row.name, 120) && row.name.trim()));
    need(locations.every(row => optional(departments, row.department) && [row.x, row.y].every(n => Number.isInteger(n) && n >= 1 && n <= 12)));
    need(new Set(locations.map(row => row.x + ',' + row.y)).size === locations.length);
    need(members.every(row => str(row.catalogId, 120) && row.catalogId && optional(departments, row.department) &&
      optional(roles, row.role) && ref(locations, row.location) && optional(locations, row.breakLocation) &&
      optional(members, row.manager) && checkManager(world, row.id, row.manager) && [row.start, row.end, row.breakAt].every(time) && row.start !== row.end &&
      Array.isArray(row.days) && row.days.length <= 7 && row.days.every(day => Number.isInteger(day) && day >= 0 && day <= 6) &&
      Number.isInteger(row.breakLength) && row.breakLength >= 0 && row.breakLength <= 180 &&
      str(row.profile, 2000) && (row.chatMode === undefined || one(row.chatMode, ['normal','friends','work','romantic'])) &&
      (row.chatCloseness === undefined || Number.isInteger(row.chatCloseness) && row.chatCloseness >= 0 && row.chatCloseness <= 5) && (!row.move || ref(locations, row.move.location) && date(row.move.until) &&
        (row.move.from === undefined || date(row.move.from) && row.move.from < row.move.until))));
    need(new Set(members.map(row => row.catalogId)).size === members.length);
    need(meetings.every(row => str(row.title) && ref(locations, row.location) && roster(row.members) && row.members.length &&
      date(row.start) && date(row.end) && row.start < row.end && one(row.status, ['scheduled', 'cancelled'])));
    need(rows('tasks', 500).every(row => str(row.title) && ref(members, row.member) &&
      (row.due === null || date(row.due)) && one(row.status, ['open', 'doing', 'done']) &&
      (row.effort === undefined || Number.isInteger(row.effort) && row.effort >= 15 && row.effort <= 480 &&
        row.effort % 15 === 0 && Number.isInteger(row.worked) && row.worked >= 0 && row.worked <= row.effort)));
    need(rows('notes', 500).every(row => str(row.text, 2000) &&
      ((row.scope === 'world' && row.target === '') || ref({person: members, department: departments, meeting: meetings}[row.scope] || [], row.target))));
    need(rows('messages', 600).every(row => str(row.text, 4000) && date(row.time) && roster(row.audience) &&
      (row.remember === undefined || typeof row.remember === 'boolean') &&
      (row.story === undefined || (row.story && !!row.speaker &&
        ((row.type === 'location' && row.story.kind === 'arrival') ||
         (row.type === 'person' && one(row.story.kind, ['memory','hello','offer'])))) &&
        (row.story.ref === undefined || key(row.story.ref)) &&
        (row.story.unread === undefined || row.type === 'person' && typeof row.story.unread === 'boolean') &&
        (row.story.kind === 'offer' ? one(row.story.offer, ['date','hug','kiss']) &&
          one(row.story.state, ['open','accepted','declined']) : row.story.offer === undefined && row.story.state === undefined)) &&
      (row.ambient === undefined || row.ambient === true && row.type === 'location' && !!row.speaker) &&
      (row.type === 'crew' ? row.channel === 'crew' :
        ref({person: members, personal: members, meeting: meetings, location: locations}[row.type] || [], row.channel)) &&
      (row.photo === undefined || str(row.photo, 160) && /^(?:img|catalog-photo):[a-zA-Z0-9._-]+$/.test(row.photo)) &&
      (row.speaker === '' || row.audience.includes(row.speaker)) &&
      (!['person', 'personal'].includes(row.type) || row.audience.length === 1 && row.audience[0] === row.channel)));
    need(rows('events', 300).every(row => str(row.kind) && str(row.text, 1000) && date(row.time) && optional(members, row.member)));
    F.validate(world);
    return world;
  }

  const api = {minute, id, find, at, factory, event, tick, presence, participants, chatParticipants, channelMessages, history, knowledge, notesFor, checkManager, validate, activity, ambient, welcome, proactive, markRead, answerOffer, conversationThreads};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasWorldsCore = api;
})(globalThis);
