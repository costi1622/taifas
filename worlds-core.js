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

  function history(world, channel, audience) {
    return world.messages.filter(row => row.type === channel.type && row.channel === channel.id &&
      audience.every(member => row.audience.includes(member.id))).slice(-12);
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
    const departments = rows('departments', 100);
    const roles = rows('roles', 100);
    const locations = rows('locations', 100);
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
      str(row.profile, 2000) && (!row.move || ref(locations, row.move.location) && date(row.move.until) &&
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
      ref({person: members, personal: members, meeting: meetings, location: locations}[row.type] || [], row.channel) &&
      (row.speaker === '' || row.audience.includes(row.speaker)) &&
      (!['person', 'personal'].includes(row.type) || row.audience.length === 1 && row.audience[0] === row.channel)));
    need(rows('events', 300).every(row => str(row.kind) && str(row.text, 1000) && date(row.time) && optional(members, row.member)));
    F.validate(world);
    return world;
  }

  const api = {minute, id, find, at, factory, event, tick, presence, participants, history, knowledge, checkManager, validate};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasWorldsCore = api;
})(globalThis);
