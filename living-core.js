/* Taifas — Living World Engine (17.7)
   Motor local și determinist pentru Viața la Bloc: profilul fiecărui locatar (din fișa lui), activitatea, prezența,
   disponibilitatea și starea lui în orice moment, recuperarea timpului cât aplicația a stat închisă, relațiile care
   evoluează din fapte, inițiativele care pornesc din starea personajului, apartamentele cu identitate stabilă și vremea simulată.
   Nu face niciun apel AI și nu atinge rețeaua. Aceleași date + același moment = același rezultat (refresh-ul nu dublează nimic).
   Testabil în Node: tests/living.test.mjs. */
(function(root){
  'use strict';
  const SLOT = 30 * 60e3, DAY = 864e5, MAX_CATCHUP = 7 * DAY;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  /* hash + PRNG mic, determinist */
  function hash(str){ let h = 2166136261 >>> 0; for(const ch of String(str)){ h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function rng(seed){ let a = hash(seed) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pickR = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const slotOf = t => Math.floor(t / SLOT);
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  /* ───────── profilul, citit din fișă ───────── */
  const OCC = [
    ['shift', /(asistent|medic|infirmier|spital|ture|tura|paramedic|politist|pompier|paznic|agent de paza)/, {work:'La spital', place:'spitalul'}],
    ['student', /(student|studenta|facultate|elev|eleva|masterand)/, {work:'La cursuri', place:'facultatea'}],
    ['retired', /(pensionar|pensionara|la pensie|pensie)/, null],
    ['home', /(croitor|croitoreas|coase pentru|lucreaza de acasa|freelanc|casnic|meditatii|traducator|traducatoare)/, {work:'Lucrează acasă', place:'acasă'}],
    ['day', /(profesor|profesoara|invatator|educatoare)/, {work:'La școală', place:'școala'}],
    ['day', /(vanzator|vanzatoare|casier|casiera|magazin|piata)/, {work:'La magazin', place:'magazinul'}],
    ['day', /(contabil|economist|birou|functionar|functionara|secretar|inginer|programator|avocat)/, {work:'La birou', place:'biroul'}],
    ['day', /(bucatar|bucatareas|cantina|restaurant|cofetar)/, {work:'La bucătărie, la restaurant', place:'restaurantul'}],
    ['day', /(sofer|mecanic|electrician|instalator|zidar|muncitor|fabrica)/, {work:'La lucru', place:'serviciul'}],
    ['day', /(ingrijitoare|administrator|administratoare)/, {work:'La treburile blocului', place:'blocul', local:true}]
  ];
  const HOBBY = [
    ['read', /(citeste|carti|lectura|biblioteca|profesoara de romana)/], ['plants', /(plante|flori|gradin|rasad|muscat)/],
    ['cook', /(gateste|gatit|prajitur|cozonac|bucatar|placint|ciorb)/], ['knit', /(croset|tricot|impleteste|mileu)/],
    ['sew', /(coase|croitor|croitoreas|masina de cusut)/], ['church', /(biserica|rugaciune|credincios|credincioasa|post|icoan)/],
    ['tv', /(seriale|televizor|tv|telenovel)/], ['walk', /(plimba|plimbare|parc|mers pe jos)/], ['sport', /(alearga|alergat|sala|fitness|yoga|sport)/],
    ['music', /(muzica|canta|chitara|pian|radio)/], ['gossip', /(barfitoare|barfa|curioasa|stie tot|afla tot)/], ['crossword', /(rebus|integrame|cuvinte incrucisate)/]
  ];
  function profile(c, p){
    c = c || {}; p = p || {};
    const txt = norm([c.tag, c.persona, c.speech, c.bio, c.prompt, c.masterPrompt, p.role, p.household].filter(Boolean).join(' '));
    const age = Number(c.age) || (/(pension|bunic|vaduv)/.test(txt) ? 70 : /(student|facultate)/.test(txt) ? 21 : 45);
    let occ = 'unknown', work = null;
    for(const [k, re, w] of OCC) if(re.test(txt)){ occ = k; work = w; break; }
    if(occ === 'unknown' && age >= 64) occ = 'retired';
    if(occ === 'unknown') { occ = 'day'; work = {work:'La serviciu', place:'serviciul'}; }
    let household = p.household && p.household !== 'Necunoscut' ? p.household : /(locuieste cu (sotul|sotia|partener)|casatorit|sotul |sotia )/.test(txt) ? 'Cu partener' : /(locuieste cu (familia|copiii|parintii))/.test(txt) ? 'Cu familia' : /(singur|singura|vaduv|divortat)/.test(txt) ? 'Singur' : 'Necunoscut';
    const status = /vaduv/.test(txt) ? 'widowed' : /divortat/.test(txt) ? 'divorced' : /(casatorit|sotul|sotia|cu partener)/.test(txt) || household === 'Cu partener' ? 'married' : /(iubit|iubita|relatie)/.test(txt) ? 'relationship' : household === 'Singur' ? 'single' : 'unknown';
    const kids = /(copii|copil|fiica|fiul|baiatul|fata ei|fata lui)/.test(txt), grandkids = /nepot/.test(txt);
    const pet = /(caine|catel|catelus)/.test(txt) ? 'dog' : /(pisic|motan|mitu)/.test(txt) ? 'cat' : null;
    const hobbies = HOBBY.filter(([, re]) => re.test(txt)).map(([k]) => k);
    const sociable = /(sociabil|vorbaret|guraliv|barfitoare|curioasa|prietenoas|primitoare|zambitoare)/.test(txt) ? 1 : /(retras|retrasa|timid|timida|morocanos|ursuz|singuratic)/.test(txt) ? -1 : 0;
    return {age, occ, work, household, status, kids, grandkids, pet, hobbies, sociable, alone:household === 'Singur', faith:hobbies.includes('church'), adult:age >= 18};
  }

  /* ───────── vremea și anotimpul (simulate, nu reale) ───────── */
  function season(t){ const m = new Date(t).getMonth(); return m < 2 || m === 11 ? 'iarnă' : m < 5 ? 'primăvară' : m < 8 ? 'vară' : 'toamnă'; }
  function weather(t){
    const s = season(t), r = rng('wx:' + dayKey(t));
    const pool = {'iarnă':[['senin și ger', -6, 2], ['înnorat', -2, 4], ['ninsoare', -4, 1], ['lapoviță', 0, 3]], 'primăvară':[['soare', 10, 19], ['ploaie măruntă', 7, 13], ['înnorat', 8, 15]],
      'vară':[['cald și senin', 26, 34], ['furtună după-amiază', 22, 29], ['soare', 24, 31]], 'toamnă':[['ceață dimineața', 6, 14], ['ploaie', 5, 11], ['soare blând', 9, 18]]}[s];
    const [text, lo, hi] = pickR(r, pool), h = new Date(t).getHours(), temp = Math.round(lo + (hi - lo) * Math.max(0, Math.sin(Math.PI * (h - 6) / 14)));
    return {season:s, text, temp, rain:/(ploaie|ninsoare|lapovi|furtun)/.test(text), simulated:true};
  }
  function specialDay(t){
    const d = new Date(t), m = d.getMonth() + 1, day = d.getDate();
    if(m === 12 && day >= 15 && day <= 24) return 'cozonaci';
    if(m === 12 && (day === 25 || day === 26)) return 'craciun';
    if((m === 9 && day >= 15) || (m === 10 && day <= 25)) return 'muraturi';
    if(m === 3 && day === 1) return 'martisor';
    if(m === 1 && day === 1) return 'anulnou';
    return '';
  }

  /* ───────── activitatea, prezența, disponibilitatea ───────── */
  // ciclul de ture: zi / noapte / liber / liber, decalat per persoană
  const shiftOf = (id, t) => ['zi', 'noapte', 'liber', 'liber'][(Math.floor(t / DAY) + (hash('sh:' + id) % 4)) % 4];
  function activity(prof, t, id){
    const d = new Date(t), h = d.getHours() + d.getMinutes() / 60, wd = d.getDay(), weekend = wd === 0 || wd === 6;
    const r = rng('act:' + id + ':' + slotOf(t)), rDay = rng('day:' + id + ':' + dayKey(t)), wx = weather(t), sp = specialDay(t);
    const out = (text, home, avail, kind) => ({text, home, avail, kind});
    const hob = prof.hobbies, has = k => hob.includes(k);
    const bed = prof.occ === 'retired' ? 21.75 + rDay() : prof.occ === 'student' ? 24 + rDay() : 22.75 + rDay() * .75;
    const wake = prof.occ === 'retired' ? 5.75 + rDay() : prof.occ === 'student' ? 8 + rDay() * 1.5 : weekend ? 7.5 + rDay() : 6.25 + rDay() * .5;
    // ture
    if(prof.occ === 'shift'){
      const s = shiftOf(id, t), prev = shiftOf(id, t - DAY);
      if(s === 'zi' && h >= 6.75 && h < 19.25) return out(prof.work.work + ' (tura de zi)', false, 'plecat', 'work');
      if(s === 'noapte' && h >= 18.75) return out(prof.work.work + ' (tura de noapte)', false, 'plecat', 'work');
      if(prev === 'noapte' && h < 7.25) return out(prof.work.work + ' (tura de noapte)', false, 'plecat', 'work');
      if(prev === 'noapte' && h >= 7.25 && h < 14) return out('Doarme după tura de noapte', true, 'doarme', 'sleep');
    }
    const asleep = h < wake || h >= bed % 24 && bed < 24 || (bed >= 24 && h < bed - 24);
    if(asleep) return out('Doarme', true, 'doarme', 'sleep');
    // muncă de zi
    if(prof.occ === 'day' && !weekend){
      if(h >= 7.25 && h < 8 && !prof.work.local) return out('Pleacă la serviciu', false, 'plecat', 'commute');
      if(h >= 7.25 && h < 8) return out('Își începe ziua prin bloc', true, 'ocupat', 'work');
      if(h >= 8 && h < 16.5) return out(prof.work.work, !!prof.work.local, prof.work.local ? 'ocupat' : 'plecat', 'work');
      if(h >= 16.5 && h < 17.5 && !prof.work.local) return out('Vine de la serviciu', false, 'plecat', 'commute');
    }
    if(prof.occ === 'student' && !weekend && h >= 9 && h < 15) return out(prof.work.work, false, 'plecat', 'work');
    if(prof.occ === 'home' && !weekend && ((h >= 9 && h < 12.5) || (h >= 14 && h < 17))) return out(has('sew') ? 'Coase la mașină o comandă' : prof.work.work, true, 'ocupat', 'work');
    // dimineața
    if(prof.pet === 'dog' && ((h >= wake && h < wake + .5) || (h >= 19.5 && h < 20))) return out('Plimbă câinele', false, 'plecat', 'pet');
    if(prof.faith && wd === 0 && h >= 8.5 && h < 11.5) return out('La biserică', false, 'plecat', 'church');
    if(prof.occ === 'retired' && !weekend && h >= 8 && h < 9.75 && rDay() < .6) return out(wx.rain ? 'La piață, cu umbrela' : 'La piață', false, 'plecat', 'errand');
    if(weekend && h >= 10 && h < 12 && rDay() < .45) return out(prof.household === 'Cu partener' ? 'La cumpărături, cu partenerul' : 'La cumpărături', false, 'plecat', 'errand');
    if(prof.grandkids && wd === 6 && h >= 12 && h < 18 && rDay() < .55) return out('Are nepoții în vizită', true, 'ocupat', 'family');
    // sezon
    if(sp === 'cozonaci' && h >= 10 && h < 15 && (has('cook') || prof.age >= 55) && rDay() < .7) return out('Face cozonaci', true, 'ocupat', 'season');
    if(sp === 'muraturi' && weekend && h >= 10 && h < 14 && (has('cook') || prof.age >= 55) && rDay() < .6) return out('Pune murături și zacuscă', true, 'ocupat', 'season');
    // mesele
    if(h >= 12.5 && h < 13.5) return out(prof.household === 'Cu familia' ? 'Pregătește masa familiei' : prof.household === 'Cu partener' ? 'Mănâncă împreună cu partenerul' : 'Mănâncă', true, 'ocupat', 'meal');
    if(h >= 18.5 && h < 19.5) return out(has('cook') ? 'Gătește ceva bun pentru seară' : 'Pregătește cina', true, 'ocupat', 'meal');
    if(prof.occ === 'retired' && h >= 13.75 && h < 15) return out('Se odihnește după masă', true, 'ocupat', 'rest');
    // timp liber, după fișă
    const free = [];
    if(has('read')) free.push('Citește', 'Citește ziarul');
    if(has('plants')) free.push(wx.season === 'iarnă' ? 'Își îngrijește florile de pe pervaz' : 'Udă florile de la balcon');
    if(has('cook')) free.push('Face o prăjitură', 'Încearcă o rețetă nouă');
    if(has('knit')) free.push('Croșetează un mileu', 'Împletește un fular');
    if(has('sew')) free.push('Cârpește ceva');
    if(has('tv')) free.push(h >= 19 ? 'Se uită la un serial' : 'Se uită la televizor');
    if(has('music')) free.push('Ascultă radio');
    if(has('crossword')) free.push('Rezolvă integrame');
    if(has('sport') && h < 20) free.push('Face mișcare acasă');
    if(has('gossip')) free.push('Stă la geam să vadă cine intră în bloc', 'Vorbește la telefon cu o prietenă');
    if(prof.pet === 'cat') free.push('Se joacă cu pisica');
    if(prof.kids && prof.age < 60) free.push('Vorbește cu copiii la telefon');
    if(prof.household === 'Cu partener') free.push('Petrece timp cu partenerul');
    if(prof.household === 'Cu familia') free.push('Petrece timp cu familia');
    if(prof.status === 'widowed') free.push('Răsfoiește un album cu fotografii vechi');
    if(!wx.rain && h >= 16 && h < 19.5 && (prof.occ === 'retired' || has('walk'))) free.push(prof.age >= 60 ? 'Stă pe bancă în fața blocului' : 'La plimbare');
    free.push('Se odihnește', 'Răsfoiește o revistă', 'Stă cu telefonul în mână', 'Își face planul pe mâine', 'Caută ceva prin casă', 'Citește știrile');
    const text = pickR(r, free);
    const away = /(La plimbare|pe bancă)/.test(text);
    return out(text, !away, away ? 'plecat' : 'liber', 'free');
  }

  /* ───────── starea (separată de activitate și prezență) ───────── */
  function mood(prev, prof, t, act){
    const st = Object.assign({social:50, energy:70, mood:0, lastSocial:0, ts:t}, prev || {});
    const dt = Math.max(0, Math.min(12, (t - (st.ts || t)) / 36e5));
    // nevoia de companie crește cu orele petrecute singur, mai repede la cei singuri și sociabili
    const rate = (prof.alone ? 4.5 : 2.5) + prof.sociable * 1.5;
    if(act && act.avail === 'doarme') st.energy = clamp(st.energy + 10 * dt); else st.energy = clamp(st.energy - (act && act.kind === 'work' ? 3.5 : 1.8) * dt);
    if(!act || !['family', 'work'].includes(act.kind)) st.social = clamp(st.social + rate * dt); else st.social = clamp(st.social - 4 * dt);
    st.mood = Math.max(-2, Math.min(2, st.mood + (st.energy < 25 ? -.15 : st.energy > 70 ? .05 : 0) * dt - (st.social > 85 ? .1 : 0) * dt));
    st.ts = t; return st;
  }
  const moodWords = st => [(st.energy < 25 ? 'obosit' : st.energy > 75 ? 'odihnit' : ''), (st.social > 75 ? 'are chef de vorbă' : st.social < 25 ? 'are nevoie de liniște' : ''), (st.mood <= -1 ? 'cam abătut' : st.mood >= 1 ? 'bine dispus' : '')].filter(Boolean);
  function socialized(st, t, amount = 35){ st = Object.assign({social:50, energy:70, mood:0}, st || {}); st.social = clamp(st.social - amount); st.mood = Math.min(2, st.mood + .3); st.lastSocial = t; return st; }

  /* ───────── relațiile ───────── */
  const DIMS = ['Familiaritate', 'Încredere', 'Prietenie', 'Afecțiune', 'Confort', 'Respect', 'Atracție', 'Tensiune'];
  const BASE = {Familiaritate:20, Încredere:40, Prietenie:30, Afecțiune:25, Confort:35, Respect:50, Atracție:0, Tensiune:10};
  function bond(rel, a, b){ const k = a + '>' + b, back = rel[b + '>' + a]; const r = rel[k] = Object.assign({kind:(back && back.kind) || 'Vecini'}, BASE, rel[k] || {}); if(r.kind === 'Vecini' && back && back.kind && back.kind !== 'Vecini') r.kind = back.kind; for(const d of DIMS) r[d] = clamp(Number(r[d]) || 0); return r; }
  /* schimbare treptată: randament descrescător spre capete, plafon zilnic per pereche și dimensiune, motiv salvat */
  function nudge(state, a, b, deltas, reason, t, opt = {}){
    state.relations ||= {}; state.relLog ||= []; state.relDay ||= {};
    const r = bond(state.relations, a, b), dk = dayKey(t), applied = {};
    for(const [d, raw] of Object.entries(deltas)){
      if(!DIMS.includes(d) || !raw) continue;
      if(d === 'Atracție' && !opt.adults) continue;   // atracția doar între adulți
      const used = state.relDay[dk + a + b + d] || 0, cap = 6, room = raw > 0 ? Math.max(0, cap - used) : Math.max(0, cap + used);
      let v = raw > 0 ? Math.min(raw, room) * (1 - r[d] / 125) : -Math.min(-raw, room) * (.4 + r[d] / 170);
      v = Math.round(v * 10) / 10; if(!v) continue;
      r[d] = clamp(Math.round((r[d] + v) * 10) / 10); state.relDay[dk + a + b + d] = used + (raw > 0 ? v : v); applied[d] = v;
    }
    if(Object.keys(applied).length){ state.relLog.push({ts:t, a, b, d:applied, why:reason}); state.relLog = state.relLog.slice(-200); }
    for(const k of Object.keys(state.relDay)) if(!k.startsWith(dk)) delete state.relDay[k];
    return applied;
  }
  function bondWords(r){
    if(!r) return 'abia vă cunoașteți';
    const f = r.Familiaritate, p = r.Prietenie, a = r.Afecțiune, tr = r.Încredere, ten = r.Tensiune;
    const base = f < 25 ? 'abia vă cunoașteți' : p > 70 ? 'sunteți prieteni apropiați' : p > 50 ? 'vă înțelegeți bine' : f > 55 ? 'vă știți bine' : 'vă salutați și mai schimbați o vorbă';
    return [base, a > 65 && 'ține la el', tr > 70 && 'are încredere în el', tr < 25 && 'nu prea are încredere', ten > 55 && 'e o tensiune între voi', /romant/i.test(r.kind || '') && r.Atracție > 50 && 'există o atracție'].filter(Boolean).join(', ');
  }

  /* ───────── apartamentul (stabil, din profil) ───────── */
  function apartment(prof, id){
    const r = rng('apt:' + id);
    const era = prof.age >= 62 ? 'mobilă din anii ’80, bibliotecă de lemn lustruit, covor persan, mileuri croșetate' : prof.age >= 40 ? 'mobilă renovată pe jumătate, bibliotecă veche lângă o canapea nouă' : 'mobilă simplă și luminoasă, câteva lucruri de la IKEA';
    const feats = [];
    if(prof.hobbies.includes('plants')) feats.push('mușcate și ficuși pe pervaz');
    if(prof.hobbies.includes('read')) feats.push('rafturi pline de cărți');
    if(prof.hobbies.includes('sew')) feats.push('o mașină de cusut lângă fereastră, cu un teanc de stofe');
    if(prof.hobbies.includes('knit')) feats.push('un coș cu gheme de lână');
    if(prof.hobbies.includes('church')) feats.push('icoane în colțul camerei');
    if(prof.hobbies.includes('cook')) feats.push('miros de prăjitură în bucătăria mică');
    if(prof.pet === 'cat') feats.push('o pisică pe calorifer'); if(prof.pet === 'dog') feats.push('un câine care latră la ușă');
    if(prof.occ === 'shift') feats.push('uniforma pusă la uscat pe balcon');
    if(prof.status === 'widowed') feats.push('fotografii de familie înrămate pe bufet');
    if(prof.grandkids) feats.push('desene ale nepoților lipite pe frigider');
    if(!feats.length) feats.push(pickR(r, ['un televizor vechi pe un mileu', 'un calendar ortodox pe perete', 'perdele de tul și un fotoliu comod']));
    const rooms = prof.household === 'Cu familia' ? 3 : prof.household === 'Cu partener' ? 2 : pickR(r, [1, 2, 2]);
    const style = prof.age >= 62 ? 'Primitor, de altădată' : prof.occ === 'shift' ? 'Practic, puțin dezordonat' : prof.hobbies.length > 2 ? 'Plin de lucruri dragi' : pickR(r, ['Luminos', 'Simplu', 'Îngrijit']);
    const ro = `${rooms === 1 ? 'Garsonieră' : rooms + ' camere'} într-un bloc vechi: ${era}; ${feats.slice(0, 3).join(', ')}.`;
    const en = `${rooms === 1 ? 'small studio' : rooms + '-room'} apartment in an old Romanian communist-era block: ${prof.age >= 62 ? '1980s polished wood furniture, persian rug, crocheted doilies' : prof.age >= 40 ? 'half-renovated, old wooden bookcase next to a newer sofa' : 'simple bright furniture'}${feats.length ? ', ' + feats.slice(0, 3).map(f => APT_EN[f] || '').filter(Boolean).join(', ') : ''}`;
    return {rooms, style, ro, en, features:feats};
  }
  const APT_EN = {'mușcate și ficuși pe pervaz':'geraniums and ficus on the windowsill', 'rafturi pline de cărți':'shelves full of books', 'o mașină de cusut lângă fereastră, cu un teanc de stofe':'a sewing machine by the window with stacked fabrics', 'un coș cu gheme de lână':'a basket of wool yarn', 'icoane în colțul camerei':'orthodox icons in the corner', 'miros de prăjitură în bucătăria mică':'a small kitchen with a homemade cake', 'o pisică pe calorifer':'a cat sleeping on the radiator', 'un câine care latră la ușă':'a small dog', 'uniforma pusă la uscat pe balcon':'a nurse uniform drying on the balcony', 'fotografii de familie înrămate pe bufet':'framed family photos on the sideboard', 'desene ale nepoților lipite pe frigider':'children drawings on the fridge', 'un televizor vechi pe un mileu':'an old TV on a doily', 'un calendar ortodox pe perete':'an orthodox calendar on the wall', 'perdele de tul și un fotoliu comod':'tulle curtains and a comfy armchair'};

  /* ───────── inițiativa: pornește din starea personajului, nu dintr-un cronometru ───────── */
  const PRESET = {'Bloc liniștit':.45, 'Viață realistă':1, 'Comunitate apropiată':1.35, 'Bloc sociabil':1.6, 'Comunitate romantică':1.2};
  function initiative(o){
    // o: {id, prof, act, st, rel (resident→user), t, preset, lastInv, pendingCount, todayCount, lastAny}
    const h = new Date(o.t).getHours(), why = [];
    if(o.act.avail !== 'liber'){ return {score:0, why:['nu e disponibil (' + o.act.avail + ')']}; }
    if(h < 9 || h >= 21) return {score:0, why:['oră nepotrivită']};
    if(o.lastInv && o.t - o.lastInv < 10 * 36e5) return {score:0, why:['pauză după ultima invitație']};
    if(o.pendingCount >= 2) return {score:0, why:['are deja invitații în așteptare']};
    if(o.todayCount >= 3) return {score:0, why:['limita zilnică a blocului']};
    if(o.lastAny && o.t - o.lastAny < 2 * 36e5) return {score:0, why:['altă invitație de curând']};
    const r = o.rel || BASE, need = o.st.social / 100, warm = (r.Familiaritate + r.Prietenie + r.Afecțiune) / 300, tense = r.Tensiune / 100;
    let s = need * .7 + warm * .5 - tense * .6 + o.prof.sociable * .08;
    why.push('chef de vorbă ' + Math.round(o.st.social), 'apropiere ' + Math.round(warm * 100));
    if(o.st.energy < 25){ s -= .25; why.push('obosit'); }
    let kind = 'coffee';
    const helpNeed = (o.prof.age >= 70 || (o.prof.alone && o.prof.age >= 60)) ? .25 : o.prof.occ === 'shift' ? .1 : .05;
    const rr = rng('ini:' + o.id + ':' + slotOf(o.t));
    if(rr() < helpNeed && r.Încredere >= 35){ kind = 'help'; s += .1; why.push('are nevoie de ajutor'); }
    else if(o.prof.adult && o.userAdult !== false && /romant|discret/i.test(r.kind || '') && r.Atracție >= 45 && rr() < (o.preset === 'Comunitate romantică' ? .5 : .3)){ kind = 'romantic'; why.push('relație romantică'); }
    s *= PRESET[o.preset] || 1;
    return {score:Math.round(s * 100) / 100, kind, why};
  }

  /* ───────── recuperarea timpului (catch-up), deterministă și idempotentă ───────── */
  /* state: starea comunității (s); people: [{id, prof, home}] ; now; opt: {userAdult}
     Procesează sloturile de 30 min de la ultima simulare (max. 7 zile). Doar evenimente locale; nimic AI. */
  function catchUp(state, people, now, opt = {}){
    const last = Number(state.simUpto) || 0, nowSlot = slotOf(now);
    const first = last ? Math.max(last + 1, slotOf(now - MAX_CATCHUP)) : nowSlot;
    const report = {from:first, to:nowSlot, slots:Math.max(0, nowSlot - first + 1), events:[], invites:[], considered:[], skipped:Math.max(0, last ? first - last - 1 : 0)};
    if(first > nowSlot){ return report; }
    state.res ||= {}; state.invitations ||= []; state.events ||= []; state.seen ||= {};
    const away = last ? (now - last * SLOT) : 0;
    const notable = new Map();   // id → set de activități remarcabile, pentru rezumat
    let invToday = state.invitations.filter(i => dayKey(i.ts) === dayKey(now)).length, lastAny = Math.max(0, ...state.invitations.map(i => i.ts || 0));
    for(let sl = first; sl <= nowSlot; sl++){
      const t = sl * SLOT + SLOT / 2;
      const acts = {};
      for(const p of people){
        const a = acts[p.id] = (opt.at && opt.at(p.id, t)) || activity(p.prof, t, p.id);   // 17.64: cine e la un eveniment nu e și pe scară
        state.res[p.id] = mood(state.res[p.id], p.prof, t, a);
        if(['work', 'church', 'season', 'family', 'errand'].includes(a.kind) && !(a.kind === 'work' && p.prof.occ === 'day')){
          const set = notable.get(p.id) || new Set(); set.add(a.text.replace(/ \(tura de (zi|noapte)\)/, m => m)); notable.set(p.id, set);
        }
      }
      // întâlniri între vecini: rare, doar când ambii sunt acasă și liberi
      const free = people.filter(p => acts[p.id].avail === 'liber');
      const hr = new Date(t).getHours();
      if(free.length >= 2 && hr >= 10 && hr < 20){
        const r = rng('meet:' + sl);
        if(r() < .06 * (PRESET[state.preset] || 1)){
          const R0 = state.relations || {}, close = free.filter(x => free.some(y => y !== x && /prieten|famil|romant|discret|rival/i.test(String((R0[x.id + '>' + y.id] || {}).kind || '') + String((R0[y.id + '>' + x.id] || {}).kind || ''))));
          const a = close.length && r() < .6 ? close[Math.floor(r() * close.length)] : free[Math.floor(r() * free.length)], others = free.filter(x => x !== a);
          // relațiile stabilite contează: prietenii, familia și cuplurile se văd mai des; rivalii se ciocnesc mai des
          const kindOf = o => { const R = state.relations || {}, k1 = (R[a.id + '>' + o.id] || {}).kind, k2 = (R[o.id + '>' + a.id] || {}).kind; return String(k1 && k1 !== 'Vecini' ? k1 : k2 || k1 || ''); };
          const wts = others.map(o => /prieten|famil|romant|discret/i.test(kindOf(o)) ? 6 : /rival/i.test(kindOf(o)) ? 3 : 1), tot = wts.reduce((x, y) => x + y, 0);
          let pickW = r() * tot, b = others[others.length - 1]; for(let q = 0; q < others.length; q++){ pickW -= wts[q]; if(pickW <= 0){ b = others[q]; break; } }
          const rk = kindOf(b), rel = bond(state.relations ||= {}, a.id, b.id);
          const tense = rel.Tensiune > 55 || (/rival/i.test(rk) && r() < .5) || r() < .08;
          const kind = tense ? 'tension' : /famil|romant|discret/i.test(rk) ? 'together' : pickR(r, ['coffee', 'stairs', 'help']);
          const secret = /discret/i.test(rk);
          const id = 'ev:' + sl + ':' + kind + ':' + a.id + ':' + b.id;
          if(!state.seen[id]){
            state.seen[id] = 1;
            const txt = {coffee:'au băut o cafea împreună', stairs:'au stat de vorbă pe scară', help:'s-au ajutat la cumpărături', together:secret ? 'au stat de vorbă' : 'au petrecut timp împreună', tension:/rival/i.test(rk) ? 's-au înțepat iar pe scară' : 's-au certat puțin pe scară, din cauza gunoiului'}[kind];
            const d = kind === 'tension' ? {Tensiune:4, Confort:-2} : kind === 'help' ? {Încredere:3, Prietenie:2, Familiaritate:1} : kind === 'together' ? {Afecțiune:2, Confort:2, Familiaritate:1} : {Prietenie:2, Familiaritate:2, Confort:1};
            nudge(state, a.id, b.id, d, txt, t); nudge(state, b.id, a.id, d, txt, t);
            state.res[a.id] = socialized(state.res[a.id], t, 25); state.res[b.id] = socialized(state.res[b.id], t, 25);
            report.events.push({id, ts:t, kind:'neighbors', a:a.id, b:b.id, text:txt, public:!secret});   // relațiile discrete nu ajung în „ce se știe pe scară”
          }
        }
      }
      // inițiative spre utilizator: doar în ultimele 12 h ale absenței (nu umplem avizierul cu invitații vechi)
      if(now - t <= 12 * 36e5){
        const pending = state.invitations.filter(i => i.state === 'pending');
        const cands = people.map(p => {
          const lastInv = Math.max(0, ...state.invitations.filter(i => i.person === p.id).map(i => i.ts || 0));
          const res = initiative({id:p.id, prof:p.prof, act:acts[p.id], st:state.res[p.id], rel:(state.relations || {})[p.id + '>user'], t, preset:state.preset, lastInv, pendingCount:pending.length, todayCount:invToday, lastAny, userAdult:opt.userAdult});
          return {p, ...res};
        }).sort((x, y) => y.score - x.score);
        if(sl === nowSlot) report.considered = cands.slice(0, 6).map(c => ({id:c.p.id, score:c.score, kind:c.kind, why:c.why}));
        const top = cands[0], r = rng('inv:' + sl);
        if(top && top.score > .55 && r() < (top.score - .45)){
          const id = sl + '-' + top.p.id;
          if(!state.invitations.some(i => i.id === id)){
            const inv = {id, person:top.p.id, kind:top.kind, state:'pending', ts:t, why:top.why};
            state.invitations.push(inv); report.invites.push(inv); invToday++; lastAny = t;
          }
        }
      }
    }
    // rezumatul absenței (doar dacă a trecut cel puțin o oră) — cel mult 6 rânduri
    if(away >= 36e5){
      const lines = [];
      for(const [id, set] of notable) lines.push({id, text:[...set].slice(0, 2).join(', ').toLowerCase()});
      report.digest = {from:last * SLOT, to:now, lines:lines.slice(0, 6), neighbors:report.events.slice(-4), invites:report.invites.length, days:Math.floor(away / DAY), capped:report.skipped > 0};
    }
    // invitațiile expiră după 4 ore
    for(const i of state.invitations) if(i.state === 'pending' && now - i.ts > 4 * 36e5){ i.state = 'expired'; i.at = now; }
    state.invitations = state.invitations.filter(i => i.state === 'pending' || now - i.ts < 7 * DAY).slice(-100);
    for(const k of Object.keys(state.seen)) if(Number(k.split(':')[1]) < nowSlot - 7 * 48) delete state.seen[k];
    state.simUpto = nowSlot;
    return report;
  }

  const api = {SLOT, DAY, hash, rng, profile, activity, mood, moodWords, socialized, weather, season, specialDay, bond, nudge, bondWords, DIMS, BASE, apartment, initiative, catchUp, slotOf, dayKey, shiftOf};
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaifasLiving = api;
})(typeof window !== 'undefined' ? window : globalThis);
