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
    world.events = world.events.slice(-300);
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
    const used = world.messages.filter(row => row.ambient && row.channel === location).slice(-4).map(row => row.text);
    const candidates = [style[room?.department], ...greetings].filter(Boolean);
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
    const hour = 60 * minute;
    if (world.initiative && Math.floor(previous / hour) < Math.floor(time / hour)) {
      const active = world.members.filter(member => presence(world, member, time).status === 'La lucru');
      const member = active[Math.floor(time / hour) % active.length];
      if (member) {
        const open = world.tasks.find(task => task.member === member.id && task.status !== 'done');
        event(world, 'Inițiativă', open ? 'Vrea să discute stadiul sarcinii „' + open.title + '”.' :
          'Vrea să discute prioritățile schimbului cu directorul.', time, member.id);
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

  const api = {minute, id, find, at, factory, event, tick, presence, participants, chatParticipants, channelMessages, history, knowledge, checkManager, validate, activity, ambient};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasWorldsCore = api;
})(globalThis);
