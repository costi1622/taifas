(function (root) {
  'use strict';
  const step = 15 * 60_000;
  const phases = ['materials', 'production', 'quality', 'shipping'];
  const labels = {
    materials: 'Pregătire materiale', production: 'Producție', quality: 'Control calitate',
    shipping: 'Expediere', shipped: 'Expediat', held: 'În carantină', scrapped: 'Casat'
  };
  const roles = {materials: 'd2', production: 'd0', quality: 'd1', shipping: 'd2', repair: 'd3'};
  const stages = [...phases, 'repair'];
  const interval = 3 * step;
  const activeStage = lot => phases.includes(lot.stage);
  const productionBlocked = state => state.incidents.some(row => row.kind === 'equipment' && row.status !== 'closed');

  function stateFor(world, time) {
    return world.production ||= {
      cursor: Math.floor(time / step) * step, stock: 0, cycles: 0, orders: [], lots: [],
      incidents: [], decisions: [], departments: Object.fromEntries(stages.map(stage =>
        [stage, world.departments.some(row => row.id === roles[stage]) ? roles[stage] : ''])),
      relationships: []
    };
  }

  function order(state, title, quantity, id, extra = {}) {
    if (!title || title.length > 120 || !Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      throw Error('Introdu un nume și o cantitate între 1 și 500.');
    }
    if (state.orders.length >= 100 || state.lots.length + Math.ceil(quantity / 20) > 500) {
      throw Error('Registrul de producție a atins capacitatea.');
    }
    const row = {id: id(), title, quantity, ...(extra.at ? {at: extra.at} : {}), ...(extra.due ? {due: extra.due} : {})};   // 17.20: termen
    state.orders.push(row);
    for (let remaining = quantity; remaining > 0; remaining -= 20) {
      state.lots.push({id: id(), order: row.id, quantity: Math.min(20, remaining),
        stage: 'materials', progress: 0, worker: '', attempts: 0});
    }
    return row;
  }

  function receive(state, amount) {
    if (!Number.isInteger(amount) || amount < 1 || state.stock + amount > 1_000_000) {
      throw Error('Cantitate de materiale invalidă.');
    }
    state.stock += amount;
  }

  function incident(state, lot, kind, time, id) {
    state.incidents.push({id: id(), lot: lot.id, kind, time, status: 'pending', progress: 0});
  }

  function decide(state, incidentId, action, time) {
    const row = state.incidents.find(item => item.id === incidentId);
    if (!row || row.status !== 'pending') throw Error('Incidentul nu mai așteaptă o decizie.');
    const lot = state.lots.find(item => item.id === row.lot);
    if (row.kind === 'equipment' && action === 'repair') { row.status = 'repairing'; delete state.patched; }
    else if (row.kind === 'equipment' && action === 'patch' && !row.again) {   // 17.20: improvizație: linia merge, dar utilajul cedează iar peste două loturi
      row.status = 'closed'; state.patched = 2;
    }
    else if (row.kind === 'quality' && ['rework', 'scrap'].includes(action)) {
      lot.stage = action === 'rework' ? 'production' : 'scrapped';
      row.status = 'closed';
    } else throw Error('Decizie incompatibilă cu incidentul.');
    state.decisions.push({incident: row.id, action, time});
  }

  function stepFactory(world, state, time, W) {
    const available = world.members.filter(member => W.presence(world, member, time).status === 'La lucru');
    const take = stage => {
      const index = available.findIndex(member => member.department === state.departments[stage] &&
        !!member.department && W.find(world.locations, member.location)?.department === member.department);
      return index < 0 ? null : available.splice(index, 1)[0];
    };
    for (const row of state.incidents) {
      if (row.status !== 'repairing') continue;
      const member = take('repair');
      if (!member) continue;
      if (++row.progress === 2) {
        row.status = 'closed';
        W.event(world, 'Mentenanță', 'Utilaj repus în funcțiune.', time, member.id);
      }
    }
    for (const task of world.tasks) {
      if (!task.effort || task.status === 'done') continue;
      const index = available.findIndex(member => member.id === task.member);
      if (index < 0) continue;
      available.splice(index, 1);
      const wasOpen = task.status === 'open';
      task.worked = Math.min(task.effort, task.worked + 15);
      task.status = task.worked >= task.effort ? 'done' : 'doing';
      if (task.status === 'done' || wasOpen) W.event(world, 'Sarcină',
        (task.status === 'done' ? 'Finalizată: ' : 'În lucru: ') + task.title, time, task.member);
    }
    const blocked = productionBlocked(state);
    for (const lot of state.lots) {
      if (!activeStage(lot)) continue;
      lot.worker = '';
      const stage = lot.stage;
      if (stage === 'production' && (blocked || productionBlocked(state))) continue;
      if (stage === 'materials' && state.stock < lot.quantity) continue;
      const member = take(stage);
      if (!member) continue;
      lot.worker = member.id;
      if (stage === 'production' && ++lot.progress < interval / step) continue;
      lot.worker = '';
      lot.progress = 0;
      const next = phases[phases.indexOf(stage) + 1] || 'shipped';
      lot.stage = next;
      if (stage === 'materials') state.stock -= lot.quantity;
      if (stage === 'production') {
        lot.attempts++;
        state.cycles++;
        const again = state.patched > 0, broke = again ? --state.patched === 0 : state.cycles % 5 === 0;
        if (broke && state.incidents.length < 500) {
          incident(state, lot, 'equipment', time, W.id);
          if (again) { state.incidents.at(-1).again = true; delete state.patched; }
          W.event(world, 'Incident', again ? 'Utilajul improvizat a cedat din nou.' : 'Oprire utilaj. Mentenanța așteaptă aprobarea.', time, member.id);
        }
      }
      if (stage === 'quality' && lot.attempts === 1 &&
          (state.lots.indexOf(lot) + 1) % 3 === 0 && state.incidents.length < 500) {
        lot.stage = 'held';
        incident(state, lot, 'quality', time, W.id);
        W.event(world, 'Incident', 'Un lot a fost oprit la controlul de calitate.', time, member.id);
      }
      const title = state.orders.find(row => row.id === lot.order).title;
      W.event(world, 'Producție', title + ' · lot ' + lot.id.slice(0, 6) + ' · ' +
        labels[stage] + ' → ' + labels[lot.stage], time, member.id);
    }
  }

  // 17.20: o comandă e gata când niciun lot nu mai e în lucru sau în carantină
  function finish(world, state, time, W) {
    const done = [];
    for (const row of state.orders) {
      if (row.doneAt) continue;
      const lots = state.lots.filter(lot => lot.order === row.id);
      if (lots.some(lot => activeStage(lot) || lot.stage === 'held')) continue;
      row.doneAt = time; done.push(row);
      const lost = lots.filter(lot => lot.stage === 'scrapped').reduce((n, lot) => n + lot.quantity, 0);
      W.event(world, 'Comandă', `„${row.title}” e gata: ${row.quantity - lost} din ${row.quantity} bucăți${row.due ? time > row.due ? ', cu întârziere' : ', la timp' : ''}.`, time);
    }
    return done;
  }

  function progress(state, row) {
    const lots = state.lots.filter(lot => lot.order === row.id), of = stage => lots.filter(lot => lot.stage === stage).length;
    const points = lots.reduce((n, lot) => n + (['shipped', 'scrapped'].includes(lot.stage) ? 4 : lot.stage === 'held' ? 2 : phases.indexOf(lot.stage)), 0);
    return {lots: lots.length, shipped: of('shipped'), scrapped: of('scrapped'), held: of('held'), pct: lots.length ? Math.round(points / (lots.length * 4) * 100) : 0,
      stages: Object.fromEntries(phases.map(stage => [stage, of(stage)]))};
  }

  const shortage = state => Math.max(0, state.lots.filter(lot => lot.stage === 'materials').reduce((n, lot) => n + lot.quantity, 0) - state.stock);

  // de ce stă pe loc o comandă (primul motiv care contează), '' dacă se lucrează
  function blocker(world, state, row, time, W) {
    const lots = state.lots.filter(lot => lot.order === row.id && activeStage(lot));
    if (!lots.length) return state.lots.some(lot => lot.order === row.id && lot.stage === 'held') ? 'Un lot așteaptă decizia ta' : '';
    const why = lots.map(lot => {
      if (lot.stage === 'production' && productionBlocked(state)) return state.incidents.some(i => i.kind === 'equipment' && i.status === 'pending') ? 'Utilaj oprit: așteaptă decizia ta' : staffed('repair') === 2 ? 'Utilajul se repară' : 'Utilajul așteaptă pe cineva care să-l repare';
      if (lot.stage === 'materials' && state.stock < lot.quantity) return 'Lipsesc materiale';
      const n = staffed(lot.stage);
      return n === 2 ? '' : n === 1 ? `${labels[lot.stage]}: nimeni la lucru acum` : `${labels[lot.stage]}: nimeni repartizat`;
    });
    return why.includes('') ? '' : why[0];
    function staffed(stage) {
      const team = world.members.filter(m => m.department && m.department === state.departments[stage] && W.find(world.locations, m.location)?.department === m.department);
      return !team.length ? 0 : team.some(m => W.presence(world, m, time).status === 'La lucru') ? 2 : 1;
    }
  }

  function remove(state, orderId) {
    const lots = new Set(state.lots.filter(lot => lot.order === orderId).map(lot => lot.id));
    if (state.incidents.some(i => lots.has(i.lot) && i.kind === 'equipment' && i.status !== 'closed')) throw Error('Rezolvă întâi utilajul oprit.');
    const gone = new Set(state.incidents.filter(i => lots.has(i.lot)).map(i => i.id));
    state.orders = state.orders.filter(o => o.id !== orderId); state.lots = state.lots.filter(lot => !lots.has(lot.id));
    state.incidents = state.incidents.filter(i => !gone.has(i.id)); state.decisions = state.decisions.filter(d => !gone.has(d.incident));
  }

  function advance(world, time, W) {
    const state = world.production;
    if (!state || world.sceneMode) return;
    if (state.cursor > time + step) state.cursor = Math.floor(time / step) * step;   // ceasul a fost dat înapoi: producția merge mai departe de acum
    finish(world, state, time, W);
    if (!state.lots.some(activeStage) && !state.incidents.some(row => row.status === 'repairing') &&
        !world.tasks.some(task => task.effort && task.status !== 'done')) {
      state.cursor = Math.max(state.cursor, Math.floor(time / step) * step);
      return;
    }
    const earliest = Math.floor(time / step) * step - 30 * 24 * 60 * 60_000;
    if (state.cursor < earliest) {
      state.cursor = earliest;
      W.event(world, 'Producție', 'Recuperarea automată acoperă ultimele 30 de zile simulate.', earliest);
    }
    for (let tick = state.cursor + step; tick <= time; tick += step) {
      stepFactory(world, state, tick - 1, W);
      state.cursor = tick;
      finish(world, state, tick - 1, W);
    }
  }

  function adult(character) {
    const age = character?.photoAgeManual;
    return Number.isInteger(age) && age >= 18 && age <= 130;
  }

  const personalLabels = {
    friendly: 'Prietenie', dating: 'Relație romantică', close: 'Apropiere reciprocă', affectionate: 'Relație apropiată', ended: 'Relație încheiată'
  };

  function personal(state, member, character, action, time, eligible) {
    if (!adult(character) || !eligible) throw Error('Interacțiunea personală este disponibilă între adulți care doresc să se apropie.');
    let row = state.relationships.find(item => item.member === member.id);
    if (!row) {
      if (action !== 'talk') throw Error('Începe cu o conversație personală.');
      row = {member: member.id, stage: 'friendly', meetings: 0, lastTalk: null, changed: time, response: ''};
      state.relationships.push(row);
    }
    if (row.stage === 'ended') throw Error('Personajul a stabilit o limită pentru această relație.');
    if (action === 'talk') {
      if (row.lastTalk === null || time - row.lastTalk >= 60 * 60_000) {
        row.meetings++;
        row.lastTalk = time;
      }
      row.response = 'Îmi place să avem timp să vorbim în liniște.';
    } else if (action === 'invite' && row.stage === 'friendly') {
      const minimum = 2 + [...member.catalogId].reduce((sum, ch) => sum + ch.codePointAt(0), 0) % 3;
      if (row.meetings >= minimum) {
        row.stage = 'dating';
        row.changed = time;
        row.response = 'Da, și eu mi-aș dori să ieșim împreună.';
      } else row.response = 'Prefer să ne cunoaștem mai bine înainte de o întâlnire.';
    } else if (action === 'affection' && ['dating', 'close'].includes(row.stage)) {
      if (row.stage === 'dating' && (time - row.changed < 60 * 60_000 || row.lastTalk <= row.changed)) {
        row.response = 'Aș vrea să o luăm mai încet.';
      } else {
        if (row.stage !== 'close') row.changed = time;
        row.stage = 'close';
        row.response = 'Da, mi-ar plăcea să ne ținem de mână.';
      }
    } else if (['hug', 'kiss'].includes(action) && ['close', 'affectionate'].includes(row.stage)) {
      if (action === 'kiss' && (time - row.changed < 60 * 60_000 || row.lastTalk <= row.changed)) {
        row.response = 'Îmi place să fim aproape. Mai așteptăm cu sărutul?';
      } else {
        row.stage = 'affectionate';
        row.changed = time;
        row.response = action === 'hug' ? 'Da, și eu aș vrea să te îmbrățișez.' : 'Da, mi-ar plăcea să ne sărutăm.';
      }
    } else if (action === 'end') {
      row.stage = 'ended';
      row.changed = time;
      row.response = 'Înțeleg. Îți respect decizia.';
    } else throw Error('Acțiunea nu este disponibilă în acest moment.');
    return row;
  }

  function acceptOffer(world, member, character, kind, time) {
    if (!adult(character)) throw Error('Apropierea romantică este disponibilă între adulți.');
    const state = stateFor(world,time);
    let row = state.relationships.find(item => item.member === member.id);
    const stage = row?.stage || 'friendly';
    const allowed = kind === 'date' ? stage === 'friendly' :
      kind === 'hug' ? ['dating','close','affectionate'].includes(stage) :
      kind === 'kiss' && ['close','affectionate'].includes(stage);
    if (!allowed) throw Error('Propunerea nu mai este disponibilă în acest moment.');
    if (!row) {
      row = {member:member.id, meetings:0, lastTalk:null, response:''};
      state.relationships.push(row);
    }
    row.stage = kind === 'date' ? 'dating' : 'affectionate';
    row.changed = time;
    row.response = {date:'Mi-ar plăcea. Hai să alegem împreună când ne vedem.', hug:'Se apropie și te îmbrățișează.', kiss:'Se apropie și vă sărutați.'}[kind];
    return row.response;
  }

  function validate(world) {
    const s = world.production;
    if (s === undefined) return;
    const require = valid => { if (!valid) throw Error('Registru Living Factory invalid.'); };
    const number = (value, max = 8.64e15, min = 0) => Number.isSafeInteger(value) && value >= min && value <= max;
    const time = value => number(value, 8.64e15, -8.64e15);
    const key = value => typeof value === 'string' && /^[\w.-]{1,120}$/.test(value);
    function rows(list, identifier, max) {
      require(Array.isArray(list) && list.length <= max && list.every(row => row && key(row[identifier])));
      require(new Set(list.map(row => row[identifier])).size === list.length);
      return list;
    }
    require(s && time(s.cursor) && s.cursor % step === 0 && number(s.stock, 1_000_000) && number(s.cycles) && (s.patched === undefined || number(s.patched, 2)));
    require(s.departments && stages.every(stage => s.departments[stage] === '' ||
      world.departments.some(row => row.id === s.departments[stage])));
    const orders = rows(s.orders, 'id', 100);
    const lots = rows(s.lots, 'id', 500);
    const lotTotals = new Map(orders.map(row => [row.id, 0]));
    for (const lot of lots) {
      require(lotTotals.has(lot.order) && number(lot.quantity, 20, 1) && Object.hasOwn(labels, lot.stage) &&
        number(lot.progress, 2) && number(lot.attempts, 2) &&
        (lot.worker === '' || world.members.some(row => row.id === lot.worker)));
      lotTotals.set(lot.order, lotTotals.get(lot.order) + lot.quantity);
    }
    require(orders.every(row => typeof row.title === 'string' && row.title.trim() && row.title.length <= 120 &&
      number(row.quantity, 500, 1) && lotTotals.get(row.id) === row.quantity));
    const incidents = rows(s.incidents, 'id', 500);
    require(incidents.every(row => lots.some(lot => lot.id === row.lot) && time(row.time) &&
      ['equipment', 'quality'].includes(row.kind) && ['pending', 'repairing', 'closed'].includes(row.status) &&
      number(row.progress, 2) && (row.status !== 'repairing' || row.kind === 'equipment')));
    require(rows(s.decisions, 'incident', 500).every(row => incidents.some(item => item.id === row.incident) &&
      ['repair', 'patch', 'rework', 'scrap'].includes(row.action) && time(row.time)));
    require(rows(s.relationships, 'member', 300).every(row => world.members.some(member => member.id === row.member) &&
      Object.hasOwn(personalLabels, row.stage) && number(row.meetings) && time(row.changed) &&
      (row.lastTalk === null || time(row.lastTalk)) && typeof row.response === 'string' && row.response.length <= 300));
  }

  const api = {phases, progress, shortage, blocker, remove, finish, labels, stages, personalLabels, stateFor, order, receive, decide, advance, adult, personal, acceptOffer, validate};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasFactory = api;
})(globalThis);
