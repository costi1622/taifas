/* 17.20 — viața fabricii: stări, relații între colegi, invitații, ce țin minte după decizii, rezumatul absenței.
   Fără rețea și fără AI: calculează doar CE se întâmplă; vorbele le scrie motorul obișnuit Taifas.
   Determinist (același timp → același rezultat). Totul stă în world.life. */
(function (root) {
  'use strict';
  const SLOT = 30 * 60000, HOUR = 36e5, MAX_SLOTS = 7 * 48;
  const INVITES = {
    cafea: {label: 'O cafea în pauză', ask: 'te cheamă la o cafea', mins: 30},
    loc: {label: 'Să-ți arate ceva la locul de lucru', ask: 'vrea să-ți arate ceva la locul de lucru', mins: 30},
    masa: {label: 'Prânz cu echipa', ask: 'te cheamă la masa de prânz cu echipa', mins: 40}
  };
  const MEET = [
    {k: 'ajutor', w: 4, d: {Familiaritate: 1.5, Prietenie: 1.2, Încredere: 1.2}, t: (a, b) => `${a} și ${b} s-au ajutat la lucru`},
    {k: 'pauza', w: 3, d: {Familiaritate: 1.5, Prietenie: 1.6, Confort: 1}, t: (a, b) => `${a} și ${b} au stat la povești în pauză`},
    {k: 'contra', w: 2, d: {Familiaritate: .8, Tensiune: 3, Respect: -.6}, t: (a, b) => `${a} și ${b} s-au contrazis pe felul în care se lucrează`},
    {k: 'impac', w: 0, d: {Tensiune: -4, Respect: 1.2, Încredere: 1}, t: (a, b) => `${a} și ${b} au lămurit lucrurile între ei`}
  ];
  const Lof = () => root.TaifasLiving;
  const working = st => st.status === 'La lucru' || st.status === 'În pauză';

  function lifeOf(world, time) {
    const l = world.life ||= {};
    l.upto ??= Math.floor(time / SLOT); l.moods ||= {}; l.relations ||= {}; l.relLog ||= []; l.relDay ||= {}; l.invites ||= []; l.mem ||= {};
    return l;
  }

  function simulate(world, time, W, nameOf) {
    const L = Lof(); if (!L) return false;
    const life = lifeOf(world, time), now = Math.floor(time / SLOT);
    let changed = false;
    for (const i of life.invites) if (i.state === 'pending' && (time > i.until || time < i.ts - HOUR)) { i.state = 'expired'; changed = true; }
    if (life.upto > now) { life.upto = now; return true; }   // ceasul a fost dat înapoi
    if (life.upto === now) return changed;
    const ids = new Set(world.members.map(m => m.id));
    for (const k of Object.keys(life.moods)) if (!ids.has(k)) delete life.moods[k];
    for (const k of Object.keys(life.mem)) if (!ids.has(k)) delete life.mem[k];
    for (const k of Object.keys(life.relations)) if (k.split('>').some(x => !ids.has(x))) delete life.relations[k];
    life.invites = life.invites.filter(i => ids.has(i.member)).slice(-40);
    const team = world.members.filter(m => nameOf(m)), prof = {alone: false, sociable: 1};
    for (let s = Math.max(life.upto + 1, now - MAX_SLOTS); s <= now; s++) {
      const t = s * SLOT, r = L.rng(world.id + ':' + s), hour = new Date(t).getHours();
      const at = team.map(m => ({m, st: W.presence(world, m, t)}));
      for (const {m, st} of at) {
        const act = working(st) || st.status === 'Deplasare' || st.status === 'În ședință' ? {kind: st.status === 'În pauză' ? 'family' : 'work'} : {kind: 'family', avail: hour >= 23 || hour < 6 ? 'doarme' : ''};
        const prev = life.moods[m.id] || {social: 50, energy: 70, mood: 0, ts: t - SLOT};
        const x = L.mood(prev, prof, t, act);
        x.mood = Math.round(x.mood * .985 * 1000) / 1000; x.energy = Math.round(x.energy * 10) / 10; x.social = Math.round(x.social * 10) / 10;   // emoțiile se mai așază
        life.moods[m.id] = x;
      }
      const on = at.filter(x => working(x.st)); if (!on.length) continue;
      // doi colegi aflați în același loc
      const rooms = [...new Set(on.map(x => x.st.location))].map(id => on.filter(x => x.st.location === id)).filter(x => x.length > 1);
      const day = L.dayKey(t); if (life.meetDay !== day) { life.meetDay = day; life.meetN = 0; }
      if (rooms.length && life.meetN < 4 && r() < .2) {
        const room = rooms[Math.floor(r() * rooms.length)], i = Math.floor(r() * room.length), j = (i + 1 + Math.floor(r() * (room.length - 1))) % room.length;
        const a = room[i], b = room[j], ten = L.bond(life.relations, a.m.id, b.m.id).Tensiune, pause = a.st.status === 'În pauză';
        const pool = MEET.map(x => ({...x, w: x.k === 'pauza' ? (pause ? 6 : 0) : x.k === 'impac' ? (ten > 35 ? 5 : 0) : x.k === 'contra' ? (pause ? 0 : x.w) : pause ? 1 : x.w}));
        let n = r() * pool.reduce((q, x) => q + x.w, 0); const ev = pool.find(x => (n -= x.w) < 0) || pool[0];
        const text = ev.t(nameOf(a.m), nameOf(b.m));
        L.nudge(life, a.m.id, b.m.id, ev.d, text, t); L.nudge(life, b.m.id, a.m.id, ev.d, text, t);
        for (const k of Object.keys(life.relations)) if (life.relations[k].kind === 'Vecini') life.relations[k].kind = 'Colegi';
        const md = ev.k === 'contra' ? -.25 : .2;
        for (const x of [a, b]) life.moods[x.m.id].mood = Math.max(-2, Math.min(2, life.moods[x.m.id].mood + md));
        life.meetN++; W.event(world, 'Colegi', text + '.', t, a.m.id);
      }
      // invitații: doar cele de acum (nu din urmă), cel mult 2 pe zi, una în așteptare
      if (world.initiative && t > time - 1.5 * HOUR && !life.invites.some(i => i.state === 'pending') && life.invites.filter(i => L.dayKey(i.ts) === day).length < 2 && r() < .16) {
        const last = id => life.invites.findLast(i => i.member === id)?.ts || 0;
        const c = [...on].sort((x, y) => last(x.m.id) - last(y.m.id) || life.moods[y.m.id].social - life.moods[x.m.id].social)[0];
        if (t - last(c.m.id) > 20 * HOUR) {
          const kind = c.st.status === 'În pauză' ? (hour >= 11 && hour <= 14 ? 'masa' : 'cafea') : r() < .5 ? 'loc' : 'cafea';
          const mood = L.moodWords(life.moods[c.m.id]).join(', ');
          life.invites.push({id: W.id(), member: c.m.id, kind, state: 'pending', ts: t, until: time + 90 * 60000, location: kind === 'loc' ? c.m.location : c.m.breakLocation || c.m.location, why: mood});
        }
      }
    }
    life.upto = now;
    return true;
  }

  function remember(world, memberId, text, time, delta = 0) {
    const life = lifeOf(world, time), list = life.mem[memberId] ||= [];
    list.push({t: time, text: String(text).slice(0, 240)}); life.mem[memberId] = list.slice(-6);
    const m = life.moods[memberId] ||= {social: 50, energy: 70, mood: 0, ts: time};
    m.mood = Math.max(-2, Math.min(2, m.mood + delta));
  }

  function answer(world, inviteId, yes, time) {
    const life = lifeOf(world, time), inv = life.invites.find(i => i.id === inviteId);
    if (!inv || inv.state !== 'pending' || time > inv.until) throw Error('Invitația nu mai este valabilă.');
    const member = world.members.find(m => m.id === inv.member); if (!member) throw Error('Personajul nu mai este în echipă.');
    inv.state = yes ? 'accepted' : 'declined'; inv.at = time;
    if (yes) {
      const until = time + INVITES[inv.kind].mins * 60000;
      member.move = {location: inv.location, from: time, until};
      world.visitLocation = inv.location; world.meet = {member: member.id, location: inv.location, from: time, until, kind: inv.kind};
      remember(world, member.id, `Directorul a acceptat invitația ta (${INVITES[inv.kind].label.toLowerCase()}).`, time, .5);
    } else remember(world, member.id, `L-ai invitat pe director (${INVITES[inv.kind].label.toLowerCase()}), dar nu a putut atunci.`, time, -.15);
    return inv;
  }
  const meeting = (world, memberId, time) => world.meet && world.meet.member === memberId && time >= world.meet.from && time < world.meet.until ? world.meet : null;

  // ce simte fiecare după o decizie: cine a fost ascultat, cine nu
  const ACTIONS = {repair: 'reparația utilajului, cu linia oprită', patch: 'o improvizație, ca linia să meargă mai departe', rework: 'refacerea lotului', scrap: 'casarea lotului'};
  function decided(world, incident, action, time) {
    const L = Lof(), pos = (incident.stances || []).filter(s => world.members.some(m => m.id === s.member));
    for (const s of pos) {
      const won = s.action === action;
      remember(world, s.member, `Directorul a ales ${ACTIONS[action]}${won ? ', cum ai susținut și tu.' : `, deși tu ai susținut ${ACTIONS[s.action]}.`}`, time, won ? .6 : -.5);
    }
    const life = lifeOf(world, time);
    if (L) for (const a of pos) for (const b of pos) if (a.member !== b.member && a.action !== b.action) L.nudge(life, a.member, b.member, {Tensiune: 2, Familiaritate: 1}, 's-au contrazis la o decizie', time);
  }
  function delivered(world, order, time) {
    const late = !!order.due && order.doneAt > order.due;
    for (const m of world.members) if (m.department) remember(world, m.id, `Comanda „${order.title}” a fost terminată${order.due ? late ? ' cu întârziere.' : ' la timp.' : '.'}`, time, late ? -.2 : .4);
  }

  function moodText(world, id) { const L = Lof(), m = world.life?.moods?.[id]; return L && m ? L.moodWords(m).join(', ') : ''; }
  function bondsText(world, id, nameOf, max = 3) {
    const L = Lof(), rel = world.life?.relations; if (!L || !rel) return [];
    return Object.keys(rel).filter(k => k.startsWith(id + '>')).map(k => ({m: world.members.find(x => x.id === k.split('>')[1]), r: rel[k]}))
      .filter(x => x.m && nameOf(x.m) && (x.r.Tensiune > 25 || x.r.Prietenie > 36)).sort((a, b) => Math.abs(b.r.Tensiune - 10) + b.r.Prietenie - Math.abs(a.r.Tensiune - 10) - a.r.Prietenie).slice(0, max)
      .map(x => `${nameOf(x.m)}: ${x.r.Tensiune > 55 ? 'e tensiune între voi' : x.r.Tensiune > 25 ? 'v-ați mai contrazis la lucru' : x.r.Prietenie > 50 ? 'vă înțelegeți bine' : 'începeți să vă apropiați'}`);
  }

  // ce s-a întâmplat de la ultima ta vizită (cel mult 5 rânduri)
  function digest(world, since) {
    const ev = world.events.filter(e => (e.real || e.time) > since), of = k => ev.filter(e => e.kind === k), lines = [];
    for (const e of of('Comandă').slice(-2)) lines.push(e.text);
    const lots = of('Producție').filter(e => /→ Expediat$/.test(e.text)).length;
    if (lots) lines.push(lots === 1 ? 'Un lot a fost expediat.' : lots + ' loturi au fost expediate.');
    for (const e of [...of('Discuție').slice(-1), ...of('Colegi').slice(-2)]) lines.push(e.text);
    return [...new Set(lines)].slice(0, 5);
  }

  const api = {SLOT, INVITES, ACTIONS, lifeOf, simulate, remember, answer, meeting, decided, delivered, moodText, bondsText, digest};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaifasFactoryLife = api;
})(typeof window !== 'undefined' ? window : globalThis);
