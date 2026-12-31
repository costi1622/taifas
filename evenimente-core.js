/* Taifas 17.64 — evenimentele din Viața la Bloc: motorul local.
   Calendarul (sărbători, zile de naștere, onomastici, idei ale vecinilor), cine vine și de ce nu, când sosește și când pleacă fiecare,
   programul serii, lângă cine stă fiecare și ce se întâmplă neprevăzut. Determinist: aceleași date, același rezultat.
   Fără AI, fără rețea, fără DOM. Testabil în Node: tests/evenimente.test.mjs. */
(function(root){
  'use strict';
  const L = root.TaifasLiving || (typeof require === 'function' ? require('./living-core.js') : null);
  const MIN = 60e3, H = 36e5, DAY = 864e5;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const at = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
  const list = (a, max = 9) => { const x = a.filter(Boolean); if(x.length > max) return x.slice(0, max).join(', ') + ' și încă ' + (x.length - max); return x.length > 1 ? x.slice(0, -1).join(', ') + ' și ' + x[x.length - 1] : x[0] || ''; };

  /* ───────── locurile ───────── */
  const PLACES = {
    sala:{n:'Sala de la parter', la:'în sala de la parter', ro:'fosta uscătorie de la parter, golită și aranjată: mese lipite cu fețe de masă diferite, scaune aduse de fiecare de acasă, un șir de becuri colorate, un radio mare', en:'the ground-floor common room of an old Romanian apartment block, tables pushed together with mismatched tablecloths, chairs brought from home, a string of coloured bulbs',
      spots:{masa:['La masa lungă', 'la masa lungă'], ring:['Unde se dansează', 'unde se dansează'], bufet:['Lângă bufet', 'lângă masa cu tăvi și sticle'], usa:['Afară, la aer', 'afară, în fața scării, la aer']}},
    apartament:{n:'Acasă la gazdă', la:'acasă la gazdă', ro:'un apartament de bloc, cu ușa descuiată și pantofii înșirați pe hol', en:'a lived-in apartment in an old Romanian block, shoes lined up in the hallway',
      spots:{sufragerie:['În sufragerie', 'în sufragerie'], bucatarie:['În bucătărie', 'în bucătărie'], balcon:['Pe balcon', 'pe balcon'], hol:['Pe hol', 'pe hol, lângă cuier']}},
    curte:{n:'Curtea din spatele blocului', la:'în curtea din spatele blocului', ro:'curtea din spate: masa de sub nuc, bănci vopsite, un grătar din cărămizi, rufe pe sârmă mai încolo', en:'the backyard of an old Romanian apartment block, a table under a walnut tree, painted benches, a brick barbecue',
      spots:{gratar:['La grătar', 'lângă grătar'], masa:['La masa de sub nuc', 'la masa de sub nuc'], banca:['Pe bancă', 'pe banca de lângă rondul cu flori'], alee:['Pe alee', 'pe alee, mai la o parte']}},
    terasa:{n:'Terasa blocului', la:'pe terasa blocului', ro:'terasa de sus a blocului, printre antene, cu pături și scaune pliante, tot cartierul dedesubt', en:'the rooftop terrace of an old apartment block with folding chairs and blankets, antennas, neighbourhood lights below',
      spots:{mijloc:['La mijloc, cu toți', 'în mijloc, pe scaunele pliante'], parapet:['La parapet', 'la parapet, cu fața spre cartier'], paturi:['Pe pături', 'pe pături'], scara:['La ușa terasei', 'lângă ușa terasei']}},
    scara:{n:'Holul de la intrare', la:'în holul de la intrare', ro:'holul de la intrare: cutiile poștale, avizierul, treptele pe care se stă, ecou', en:'the entrance hall of an old Romanian apartment block, metal mailboxes, notice board, worn stairs',
      spots:{avizier:['Lângă avizier', 'lângă avizier'], trepte:['Pe trepte', 'pe trepte'], cutii:['La cutiile poștale', 'la cutiile poștale'], usa:['La ușă', 'la ușa de la intrare']}},
    alt:{n:'Alt loc', la:'la locul stabilit', ro:'', en:'', spots:{mijloc:['La mijloc, cu toți', 'la mijloc, cu toți'], margine:['Mai la o parte', 'mai la o parte'], afara:['Afară', 'afară']}}
  };

  /* ───────── felurile de eveniment ─────────
     faze: [nume, minutul de la început, ce se întâmplă, {key: moment-cheie}] · fapte: ce poți face tu · nou: întâmplări ({a}, {b} = oameni prezenți) */
  const T = {
    revelion:{e:'🎆', n:'Revelionul blocului', act:'La Revelion', place:'sala', h:[20, 0], len:390, come:.8, noapte:true,
      faze:[['Sosirea', 0, 'lumea vine pe rând, cu tăvi acoperite și sticle, își lasă paltoanele pe un scaun, se caută locuri la masă'],
        ['La masă', 55, 'se mănâncă: salată de boeuf, sarmale, piftie, friptură, cozonac; fiecare laudă sau ceartă o tavă'],
        ['Muzică și dans', 130, 'muzica e dată tare, se dansează, unii povestesc la masă'],
        ['Aproape miezul nopții', 220, 'se toarnă șampania, cineva caută ora exactă, toți se strâng laolaltă'],
        ['Miezul nopții', 240, 's-a făcut Anul Nou: urări, pahare ciocnite, îmbrățișări, artificii la geam', {key:1, count:1}],
        ['După miezul nopții', 262, 'se dansează mai departe, se zic dorințe pentru anul nou, unii își sună rudele'],
        ['Pe plecate', 350, 'se strâng farfuriile, fiecare pleacă cu un pachet, se caută paltoanele']],
      fapte:['Ciocnesc un pahar cu toți', 'Invit pe cineva la dans', 'Țin un toast scurt', 'Spun ce-mi doresc la anul', 'Mă uit la artificii de la geam'],
      nou:['{a} a scăpat o tavă cu sarmale chiar la ușă', '{a} și {b} dansează împreună și toți s-au oprit să se uite', 's-a luat curentul câteva minute; s-au aprins lumânări și telefoane', '{a} și {b} se ceartă pe ce muzică să pună', '{a} a scos o sticlă de vișinată ținută zece ani', '{a} a venit cu costumul de urs și a speriat pe toată lumea']},
    ziua:{e:'🎂', n:'Ziua lui {h}', act:'La o zi de naștere', place:'apartament', h:[18, 30], len:270, come:.85,
      faze:[['Sosirea', 0, 'musafirii sună la ușă, lasă cadourile pe o noptieră, gazda îi așază'],
        ['La masă', 45, 'se mănâncă și se ciocnește în cinstea sărbătoritului'],
        ['Tortul', 120, 'se sting luminile, vine tortul cu lumânări, se cântă „Mulți ani trăiască”', {key:1}],
        ['Cadourile', 145, 'se desfac cadourile, unul câte unul, cu comentarii'],
        ['Povești și muzică', 175, 'muzică, povești vechi, cineva dansează prin sufragerie'],
        ['Pe plecate', 245, 'se strânge masa, se împart felii de tort la pachet']],
      fapte:['Dau cadoul', 'Cânt „Mulți ani trăiască”', 'Țin un toast pentru {h}', 'Ajut în bucătărie', 'Cer încă o felie de tort'],
      nou:['tortul a ajuns ușor strâmb și {a} încearcă să-l îndrepte cu un cuțit', '{a} a adus același cadou ca {b}', '{a} povestește o întâmplare veche cu {h} și {b} o tot corectează', 'lumânările nu se mai sting; erau din cele care se reaprind', '{a} a răsturnat un pahar pe fața de masă cea bună']},
    nume:{e:'💐', n:'{s}', act:'La o zi de nume', place:'apartament', h:[18, 0], len:210, come:.75,
      faze:[['Sosirea', 0, 'vecinii vin cu flori și câte o sticlă, se zice „La mulți ani” din ușă'],
        ['La masă', 40, 'se gustă de toate, se spun povești despre cine cum a primit numele'],
        ['Un pahar pentru sărbătoriți', 95, 'se ciocnește pentru cei care își serbează numele', {key:1}],
        ['Povești', 115, 'se stă la povești, fără grabă'], ['Pe plecate', 185, 'se pleacă pe rând, cu prăjituri la pachet']],
      fapte:['Spun „La mulți ani” sărbătoriților', 'Dau florile', 'Ridic paharul', 'Întreb de unde le vine numele'],
      nou:['{a} a uitat că și {b} își serbează azi numele și încearcă s-o dreagă', '{a} a făcut prea multă mâncare și îi roagă pe toți să ia acasă', '{a} scoate un album cu poze vechi', 'sună cineva la ușă cu flori pentru altcineva']},
    sedinta:{e:'📋', n:'Ședința de bloc', act:'La ședința de bloc', place:'scara', h:[19, 0], len:95, come:.6, serios:true,
      faze:[['Se strâng', 0, 'se strânge lumea, se bifează prezența, unii stau pe trepte'],
        ['Întreținerea', 12, 'se citesc cheltuielile și restanțele, cineva cere explicații la fiecare rând'],
        ['Necazurile scării', 35, 'se discută liftul, gunoiul, zgomotul de după zece seara, cine nu șterge pe jos'],
        ['Votul', 65, 'se votează cu mâna ridicată ce rămâne stabilit', {key:1}], ['Se împrăștie', 80, 'se semnează procesul-verbal, câțiva rămân la vorbă']],
      fapte:['Cer cuvântul', 'Votez pentru', 'Votez împotrivă', 'Propun un compromis', 'Mă ofer să ajut'],
      nou:['{a} a venit cu o listă de reclamații pe trei foi', '{a} și {b} vorbesc deodată și niciunul nu se oprește', 's-a stins lumina pe hol, că e pe senzor, și toți dau din mâini', '{a} descoperă că a plătit de două ori aceeași factură', 'liftul s-a oprit între etaje chiar în timpul discuției despre lift']},
    gratar:{e:'🔥', n:'Grătar în spatele blocului', act:'La grătar, în curte', place:'curte', h:[13, 0], len:300, come:.7,
      faze:[['Se face focul', 0, 'se cară mese, se aprind cărbunii, fiecare știe cum se face mai bine focul'],
        ['Pe grătar', 50, 'sfârâie micii, se taie pâinea și roșiile, miroase până la etajul patru'],
        ['La masă', 95, 'se mănâncă la masa de sub nuc, din farfurii de plastic', {key:1}],
        ['Table și povești', 165, 'se joacă table, se povestește, cineva moțăie pe bancă'], ['Strângem', 265, 'se sting cărbunii, se strâng mesele, se împarte ce a rămas']],
      fapte:['Mă bag la grătar', 'Aduc ceva rece de băut', 'Joc o tablă cu cineva', 'Laud micii', 'Ajut la strâns'],
      nou:['{a} și {b} se contrazic dacă s-au făcut micii', 'un câine a fugit cu un crenvurșt', '{a} a uitat muștarul și îl trimite pe {b} după el', 'a început o burniță și toți țin o față de masă deasupra grătarului', '{a} a luat bătaie la table de la {b} și cere revanșă']},
    colinde:{e:'🎄', n:'Seara de colinde', act:'La colinde, pe scară', place:'scara', h:[18, 0], len:180, come:.7,
      faze:[['Se strâng', 0, 'se strânge ceata la intrare, se împart foile cu versuri și clopoțeii'],
        ['Colindul pe scară', 25, 'se urcă din etaj în etaj, se cântă la uși, se primesc covrigi, nuci și mere', {key:1}],
        ['La bradul de la parter', 100, 'lângă bradul din hol, cu cozonac și vin fiert'], ['Pe plecate', 155, 'se urează Crăciun fericit și fiecare urcă la el']],
      fapte:['Cânt și eu, cum pot', 'Împart covrigi', 'Torn vin fiert', 'Urez Crăciun fericit'],
      nou:['{a} a uitat versurile la jumătate și le-a inventat', '{a} cântă surprinzător de frumos și toți au tăcut', 'cineva de la etaj n-a vrut să deschidă, apoi a coborât cu o tavă întreagă', '{a} și {b} cântă fiecare alt colind']},
    paste:{e:'🥚', n:'Masa de Paște', act:'La masa de Paște', place:'sala', h:[13, 0], len:240, come:.7,
      faze:[['Sosirea', 0, 'vin cu coșuri: ouă roșii, pască, drob'], ['Ciocnim ouă', 25, 'se ciocnesc ouă, se ține socoteala cine l-a spart pe al cui', {key:1}],
        ['La masă', 50, 'friptură de miel, drob, salată verde, pască'], ['Povești', 130, 'se povestește, se plimbă lumea prin curte'], ['Pe plecate', 215, 'se strânge și se împarte pasca rămasă']],
      fapte:['Ciocnesc un ou', 'Gust din pască', 'Urez sărbători fericite', 'Întreb rețeta de drob'],
      nou:['{a} are un ou care nu se sparge; {b} zice că e de lemn', 'pasca lui {a} s-a terminat prima', '{a} și {b} compară drobul, cu mult tact']},
    martie8:{e:'🌷', n:'Seara de 8 Martie', act:'La seara de 8 Martie', place:'sala', h:[18, 30], len:210, come:.65,
      faze:[['Sosirea', 0, 'bărbații din bloc aduc flori și prăjituri, doamnele sunt poftite la masă'], ['La masă', 35, 'prăjituri, cafea, un pahar de vin'],
        ['Dans și urări', 90, 'se dansează și se fac urări pentru doamne', {key:1}], ['Pe plecate', 185, 'fiecare pleacă cu un buchet']],
      fapte:['Împart flori', 'Invit pe cineva la dans', 'Torn cafea', 'Fac o urare'], nou:['{a} a adus o singură floare și nu știe cui s-o dea', '{a} o învață pe {b} un pas de dans', 'două prăjituri identice: {a} și {b} au aceeași rețetă']},
    unire:{e:'🇷🇴', n:'Fasole de 1 Decembrie', act:'La masa de 1 Decembrie', place:'sala', h:[13, 0], len:180, come:.65,
      faze:[['Sosirea', 0, 'miroase a fasole cu ciolan, se aduc murături'], ['La masă', 25, 'fasole cu ciolan, ceapă roșie, murături, țuică fiartă', {key:1}], ['Povești', 95, 'povești din armată, din tinerețe, de la părinți'], ['Pe plecate', 160, 'se strânge, se ia la pachet']],
      fapte:['Mai cer o porție', 'Întreb o poveste de demult', 'Aduc murături'], nou:['{a} zice că fasolea lui {b} e mai bună decât a lui, ceea ce nu s-a mai auzit', '{a} povestește ceva din tinerețe ce n-a mai spus nimănui']},
    zacusca:{e:'🫑', n:'Zacuscă la ceaun', act:'La zacuscă, în curte', place:'curte', h:[10, 0], len:300, come:.5,
      faze:[['Se coc ardeii', 0, 'se coc ardei și vinete, fum peste tot'], ['La curățat', 70, 'toți stau în cerc și curăță, cu degetele negre'], ['La ceaun', 150, 'se mestecă pe rând în ceaun', {key:1}], ['La borcane', 245, 'se umplu borcanele și se împart']],
      fapte:['Curăț ardei', 'Mestec în ceaun', 'Gust de sare', 'Umplu borcane'], nou:['{a} și {b} au păreri diferite despre cât ulei se pune', '{a} s-a frecat la ochi cu mâna de la ardei', 'nu ajung borcanele și {a} coboară cu unele de muștar']},
    curatenie:{e:'🌱', n:'Curățenie de primăvară', act:'La curățenie, în curte', place:'curte', h:[10, 0], len:180, come:.5,
      faze:[['Se împart uneltele', 0, 'se împart mături, greble și mănuși'], ['La treabă', 20, 'se mătură, se vopsesc băncile, se plantează flori', {key:1}], ['Pauză de cafea', 110, 'cafea din termos și plăcintă pe bancă'], ['Gata', 160, 'se admiră rezultatul, cineva s-a așezat pe banca proaspăt vopsită']],
      fapte:['Iau o greblă', 'Vopsesc o bancă', 'Plantez o floare', 'Aduc cafea'], nou:['{a} s-a așezat pe banca proaspăt vopsită', '{a} dă indicații, iar {b} muncește', '{a} a găsit sub tufe o minge pierdută de ani de zile']},
    film:{e:'🎬', n:'Seară de film pe terasă', act:'La film, pe terasă', place:'terasa', h:[21, 0], len:180, come:.55,
      faze:[['Ne așezăm', 0, 'se întinde cearșaful pe care se proiectează, se împart pături'], ['Filmul', 25, 'rulează filmul, comentarii șoptite, cineva râde înaintea glumei', {key:1}], ['După film', 140, 'se discută finalul, se vede tot cartierul de sus']],
      fapte:['Împart floricele', 'Șoptesc un comentariu', 'Întreb ce au înțeles din final'], nou:['{a} a văzut deja filmul și abia se ține să nu spună finalul', '{a} a adormit și sforăie încet', 'vântul mișcă cearșaful și actorii par beți']},
    jocuri:{e:'🎲', n:'Seară de jocuri', act:'La seara de jocuri', place:'sala', h:[19, 0], len:180, come:.55,
      faze:[['Ne împărțim', 0, 'se aleg mesele: table, rummy, cărți'], ['Jocul', 20, 'se joacă, se trișează puțin, se comentează mult'], ['Finala', 110, 'toți se strâng la masa finaliștilor', {key:1}], ['Pe plecate', 160, 'se strâng piesele, lipsește una']],
      fapte:['Mă așez la rummy', 'Joc table', 'Țin partea cuiva', 'Cer revanșa'], nou:['{a} îl acuză pe {b} că se uită în piesele lui', '{a} câștigă a patra oară la rând și nu mai vrea nimeni cu el', 'lipsește o piesă de rummy și toți caută pe sub masă']},
    cafea:{e:'☕', n:'Cafea la {h}', act:'La o cafea', place:'apartament', h:[11, 0], len:120, come:.8, mic:8,
      faze:[['Sosirea', 0, 'intră pe rând, în papuci de casă'], ['La cafea', 12, 'cafea, dulceață, noutățile scării', {key:1}], ['Pe plecate', 100, 'se spală ceștile, se pleacă greu din ușă']],
      fapte:['Iau o cafea', 'Întreb ce mai e nou pe scară', 'Laud dulceața'], nou:['{a} a aflat ceva și abia așteaptă să fie întrebat', '{a} a scăpat o vorbă despre {b}, care e de față']},
    petrecere:{e:'🎉', n:'Petrecere la {h}', act:'La o petrecere', place:'apartament', h:[20, 0], len:270, come:.75,
      faze:[['Sosirea', 0, 'lumea intră pe rând, muzica e încă încet'], ['În toi', 60, 'muzică, râsete, bucătăria plină', {key:1}], ['Dans', 130, 'se dansează unde e loc'], ['Pe plecate', 240, 'se dă muzica mai încet, fiecare își caută pantofii']],
      fapte:['Pun o melodie', 'Invit pe cineva la dans', 'Povestesc ceva', 'Ajut gazda'], nou:['un vecin a bătut în țeavă de la gălăgie', '{a} și {b} au pus stăpânire pe muzică', '{a} a adus pe cineva neanunțat, dar simpatic', '{a} s-a încuiat din greșeală pe balcon']},
    nunta:{e:'💍', n:'Nunta', act:'La nuntă', place:'sala', h:[17, 0], len:480, come:.9,
      faze:[['Sosirea', 0, 'invitații felicită mirii, se fac poze, se caută locurile'], ['Primul dans', 60, 'mirii deschid dansul', {key:1}], ['La masă', 95, 'aperitive, sarmale, toasturi'], ['Hora', 200, 'hore și sârbe, toată lumea pe ring'], ['Buchetul și tortul', 330, 'se aruncă buchetul, se taie tortul'], ['Spre dimineață', 420, 'ultimele dansuri, pantofi în mână']],
      fapte:['Felicit mirii', 'Intru în horă', 'Țin un toast', 'Dansez cu cineva'], nou:['buchetul a căzut drept în brațele lui {a}', '{a} plânge de emoție și {b} îi întinde o batistă', 'cineva a furat pantoful miresei', '{a} a tras pe toată lumea în horă']},
    botez:{e:'👶', n:'Masa de botez', act:'La botez', place:'sala', h:[14, 0], len:240, come:.85,
      faze:[['Sosirea', 0, 'se vede copilul, se vorbește mai încet'], ['La masă', 30, 'se mănâncă, se ciocnește pentru cel mic'], ['Urările', 110, 'nașii și musafirii fac urări', {key:1}], ['Pe plecate', 215, 'se pleacă pe vârfuri']],
      fapte:['Fac o urare', 'Întreb cu cine seamănă', 'Dau darul'], nou:['{a} și {b} nu cad de acord cu cine seamănă copilul', '{a} a adormit copilul din prima, spre uimirea tuturor']},
    cina:{e:'🍲', n:'Cină la {h}', act:'La o cină', place:'apartament', h:[19, 30], len:180, come:.85, mic:10,
      faze:[['Sosirea', 0, 'se așază lumea, miroase din bucătărie'], ['La masă', 20, 'se mănâncă și se povestește', {key:1}], ['Desertul', 110, 'desert și povești mai domoale'], ['Pe plecate', 160, 'se mulțumește gazdei']],
      fapte:['Laud mâncarea', 'Ajut la servit', 'Povestesc ceva'], nou:['{a} a mai cerut o porție și gazda strălucește', 's-a afumat ceva în cuptor']},
    altceva:{e:'📌', n:'Eveniment', act:'La un eveniment din bloc', place:'sala', h:[19, 0], len:180, come:.75,
      faze:[['Sosirea', 0, 'lumea se strânge pe rând'], ['În toi', 30, 'evenimentul e în toi', {key:1}], ['Pe plecate', 155, 'lumea începe să plece']], fapte:['Intru în vorbă', 'Ajut la ceva', 'Propun ceva'], nou:['{a} și {b} au uitat de ceilalți, prinși la vorbă', '{a} a întârziat și are o scuză bună']}
  };
  const MANUAL = ['petrecere', 'ziua', 'cina', 'gratar', 'jocuri', 'film', 'sedinta', 'nunta', 'botez', 'revelion', 'colinde', 'cafea', 'altceva'];

  /* ───────── calendarul ───────── */
  function pasteOrtodox(y){ const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, m = Math.floor((d + e + 114) / 31), z = (d + e + 114) % 31 + 1; return at(y, m, z) + 13 * DAY + 2 * H; }
  const NUME = [['01-07', 'Sfântul Ion', /^(ion|ioan|ioana|ionel|ionela|ionut|nelu|oana|jeana|enache)$/], ['01-01', 'Sfântul Vasile', /^(vasile|vasilica|sile|vasi)$/], ['01-17', 'Sfântul Antonie', /^(anton|antonia|antoaneta|toni)$/], ['04-23', 'Sfântul Gheorghe', /^(gheorghe|george|georgiana|georgeta|geta|ghita|gina|gigi)$/], ['05-21', 'Sfinții Constantin și Elena', /^(constantin|costin|costel|costica|costi|dinu|elena|ileana|leana|lenuta|constanta|tanta|ela)$/], ['06-29', 'Sfinții Petru și Pavel', /^(petru|petre|petrica|petra|petronela|pavel|paul|paula)$/], ['07-20', 'Sfântul Ilie', /^(ilie|ilinca|iliana|lica)$/], ['07-25', 'Sfânta Ana', /^(ana|anca|aneta|anisoara|anita|ani|anuta)$/], ['08-15', 'Sfânta Maria', /^(maria|marian|mariana|marioara|maricica|marin|marina|marieta|mia|maricela)$/], ['08-30', 'Sfântul Alexandru', /^(alexandru|alexandra|sandu|sanda|sandina|alex)$/], ['10-14', 'Sfânta Parascheva', /^(paraschiva|parascheva|chiva|vineta)$/], ['10-26', 'Sfântul Dumitru', /^(dumitru|dumitra|mitica|mitu|dumitrita|dima)$/], ['11-08', 'Sfinții Mihail și Gavriil', /^(mihai|mihaela|mihail|gabriel|gabriela|gavril|gabi|angela|anghel|angelica)$/], ['11-25', 'Sfânta Ecaterina', /^(ecaterina|caterina|catalin|catalina|katy|cati)$/], ['11-30', 'Sfântul Andrei', /^(andrei|andreea|andra)$/], ['12-06', 'Sfântul Nicolae', /^(nicolae|nicoleta|niculina|nicu|nae|neculai|nicole)$/], ['12-27', 'Sfântul Ștefan', /^(stefan|stefania|fanel|fane|fanica)$/]];
  const md = t => { const d = new Date(t); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* tot ce ar putea avea loc într-o zi, în ordinea importanței: [cheie, fel, extra] */
  function dayIdeas(t, people, freq){
    const d = new Date(t), y = d.getFullYear(), k = md(t), wd = d.getDay(), out = [], p2 = pasteOrtodox(y), day0 = new Date(y, d.getMonth(), d.getDate()).getTime(), r = L.rng('idee:' + y + k);
    if(k === '12-31') out.push(['revelion:' + y, 'revelion', {all:true, sarb:true}]);
    if(k === '12-23') out.push(['colinde:' + y, 'colinde', {all:true, sarb:true}]);
    if(k === '03-08') out.push(['martie8:' + y, 'martie8', {all:true, sarb:true}]);
    if(k === '12-01') out.push(['unire:' + y, 'unire', {all:true, sarb:true}]);
    if(k === '05-01') out.push(['1mai:' + y, 'gratar', {all:true, sarb:true, title:'Grătarul de 1 Mai'}]);
    if(L.dayKey(p2 + DAY) === L.dayKey(day0 + 12 * H)) out.push(['paste:' + y, 'paste', {all:true, sarb:true}]);
    for(const p of people) if(p.bday === k) out.push(['ziua:' + p.id + ':' + y, 'ziua', {host:p.id}]);
    if(freq === 'rar') return out;
    for(const [z, s, re] of NUME) if(z === k){ const who = people.filter(p => re.test(norm(p.name).replace(/^(nea|tanti|doamna|domnul|mos|baba|nenea)\s+/, '').split(/\s+/)[0])); if(who.length) out.push(['nume:' + z + ':' + y, 'nume', {host:who[Math.floor(r() * who.length)].id, fete:who.map(p => p.id), title:s + ' în bloc'}]); }
    if(d.getDate() <= 7 && wd === 4) out.push(['sedinta:' + y + '-' + d.getMonth(), 'sedinta', {all:true}]);
    // ideile vecinilor: din anotimp și din cine locuiește aici
    const m = d.getMonth() + 1, pool = [];
    if(wd === 6 || wd === 0){ if(m >= 4 && m <= 9) pool.push('gratar', 'gratar'); if(m === 9 || m === 10) pool.push('zacusca'); if(m === 4 && wd === 6) pool.push('curatenie'); if(m >= 6 && m <= 8) pool.push('film'); pool.push('cafea', 'jocuri', 'cina', 'petrecere'); }
    else if(wd === 3 || wd === 5) pool.push('jocuri', 'cina', ...(wd === 5 ? ['petrecere'] : []), ...(m >= 6 && m <= 8 ? ['film'] : []));
    const ch = {normal:wd === 6 || wd === 0 ? .42 : .1, des:wd === 6 || wd === 0 ? .8 : .3}[freq] || 0;
    if(pool.length && r() < ch){ const fel = pool[Math.floor(r() * pool.length)], ok = people.filter(p => p.prof.adult), soc = ok.filter(p => p.prof.sociable > 0), from = soc.length && r() < .7 ? soc : ok; if(from.length) out.push(['idee:' + y + k, fel, {host:from[Math.floor(r() * from.length)].id, all:['gratar', 'zacusca', 'curatenie', 'film', 'jocuri'].includes(fel)}]); }
    return out;
  }
  const kindOf = (R, a, b) => { const x = (R[a + '>' + b] || {}).kind, y = (R[b + '>' + a] || {}).kind; return String(x && x !== 'Vecini' ? x : y || x || ''); };
  const close = (R, a, b) => { const r = R[a + '>' + b] || R[b + '>' + a] || {}, k = kindOf(R, a, b); return (/famil|romant|discret/i.test(k) ? 90 : /prieten/i.test(k) ? 70 : /rival/i.test(k) ? -60 : 0) + ((Number(r.Prietenie) || 30) + (Number(r.Familiaritate) || 20)) / 4 - (Number(r.Tensiune) || 10) / 3; };
  // pe cine cheamă o gazdă la ea: apropiații întâi, apoi vecinii sociabili
  function circle(state, people, host, max){ const R = state.relations || {}, r = L.rng('cerc:' + host), h = people.find(p => p.id === host); if(!h) return people.slice(0, max).map(p => p.id); return people.filter(p => p.id !== host).map(p => ({id:p.id, v:close(R, host, p.id) + p.prof.sociable * 8 + r() * 22})).filter(x => x.v > -5).sort((a, b) => b.v - a.v).slice(0, max - 1).map(x => x.id).concat(host); }

  const NU = {tura:'e de tură', familie:'e cu familia', somn:'se culcă devreme', galagie:'nu-i place gălăgia', drum:'are drum la rude', cearta:'nu vrea să dea ochii cu gazda', chef:'n-are chef de lume', treaba:'are treabă'};
  /* cine vine, cine nu și de ce; o dată hotărât, rămâne */
  function answers(ev, state, people){
    const R = state.relations || {}, ty = T[ev.type] || T.altceva, yes = [], no = {}, night = new Date(ev.at).getHours() >= 20;
    for(const id of ev.inv){
      const p = people.find(x => x.id === id); if(!p) continue; const r = L.rng('vine:' + ev.key + ':' + id);
      if(id === ev.host || (ev.fete || []).includes(id) || ev.sure){ yes.push(id); continue; }
      const mid = ev.at + Math.min(ev.end - ev.at, 3 * H) / 2, w = p.prof.occ === 'shift' ? L.activity(p.prof, mid, id) : null; if(w && w.kind === 'work'){ no[id] = NU.tura; continue; }
      const c = ev.host ? close(R, id, ev.host) : 0; if(c < -20){ no[id] = NU.cearta; continue; }
      let v = ty.come + p.prof.sociable * .14 + Math.max(-.2, Math.min(.2, c / 400)); if(night && p.prof.age >= 76) v -= .15; if(p.prof.household === 'Cu familia' && ev.type === 'revelion') v -= .12;
      if(r() < v) yes.push(id); else no[id] = night && p.prof.age >= 70 ? NU.somn : p.prof.sociable < 0 ? (r() < .5 ? NU.galagie : NU.chef) : p.prof.household === 'Cu familia' ? NU.familie : r() < .5 ? NU.drum : NU.treaba;
    }
    return {yes, no};
  }
  /* minutele de sosire și de plecare, față de început */
  function hours(ev, people){
    const len = Math.round((ev.end - ev.at) / MIN), ty = T[ev.type] || T.altceva, key = Math.max(0, ...phases(ev).filter(f => f.key).map(f => f.min)), out = {};
    for(const id of ev.yes){ const p = people.find(x => x.id === id), r = L.rng('ore:' + ev.key + ':' + id), first = id === ev.host || (ev.fete || []).includes(id), old = p && p.prof.age >= 68;
      const a = first ? -20 : Math.round(Math.pow(r(), 1.6) * Math.min(60, len * .22)), leave = first ? len + 30 : r() < (old ? .6 : .25) ? Math.max(key + 20, Math.round(len * (.62 + r() * .25))) : Math.round(len - r() * Math.min(35, len * .12)); out[id] = [a, Math.max(a + 25, leave)]; }
    return out;
  }
  function phases(ev){ const ty = T[ev.type] || T.altceva, len = (ev.end - ev.at) / MIN, k = len / ty.len; return ty.faze.map(([name, min, txt, o]) => ({name, min:Math.round(min * k), txt, ...(o || {})})); }

  /* ───────── crearea ───────── */
  function make(o, state, people){
    const ty = T[o.type] || T.altceva, h = o.host && people.find(p => p.id === o.host), hn = h ? h.name : '', len = o.len || ty.len, start = o.at;
    let inv = (o.inv && o.inv.length ? o.inv : o.all || !o.host ? people.map(p => p.id) : circle(state, people, o.host, ty.mic || 16)).filter(id => people.some(p => p.id === id));
    for(const id of [o.host, ...(o.fete || [])]) if(id && !inv.includes(id) && people.some(p => p.id === id)) inv = [id, ...inv];
    let place = o.place || ty.place; if(!o.place && place === 'apartament' && inv.length > 18) place = 'sala'; if(place === 'apartament' && !h) place = 'sala';
    const ev = {id:o.id, key:o.key || o.id, type:T[o.type] ? o.type : 'altceva', title:(o.title || ty.n).replace('{h}', hn || 'gazdă').replace('{s}', 'Zi de nume').slice(0, 80), place, placeName:String(o.placeName || '').slice(0, 80), host:h ? h.id : null, fete:o.fete || [], inv, at:start, end:start + len * MIN, auto:!!o.auto, sure:!!o.sure, note:String(o.note || '').slice(0, 400), made:o.now || Date.now(), user:null, skip:0};
    const an = answers(ev, state, people); ev.yes = an.yes; ev.no = an.no; ev.hrs = hours(ev, people); return ev;
  }
  /* ce apare singur în următoarele zile; nimic de două ori (cheia), nimic suprapus în aceeași zi */
  function plan(state, people, now, o = {}){
    const freq = o.freq || 'normal'; if(freq === 'eu' || people.length < 3) return [];
    const evs = state.evs ||= [], gone = state.evGone ||= {}, made = [], day0 = new Date(now); day0.setHours(0, 0, 0, 0);
    for(let i = 0; i < (o.days || 7); i++){
      const d = new Date(day0); d.setDate(d.getDate() + i); const t = d.getTime();
      for(const [key, type, x] of dayIdeas(t + 12 * H, people, freq)){
        if(gone[key] || evs.some(e => e.key === key)) continue;
        const ty = T[type], when = (h, m, add = 0) => { const q = new Date(d); q.setDate(q.getDate() + add); q.setHours(h, m, 0, 0); return q.getTime(); }, busy = s => evs.some(e => !e.off && e.at < s + ty.len * MIN + 30 * MIN && e.end + 30 * MIN > s);
        let st = when(ty.h[0], ty.h[1]); if(type === 'ziua' && busy(st)) st = [when(13, 0), when(18, 30, 1), when(13, 0, 1), when(18, 30, 2)].find(s => !busy(s)) || st;   // două zile de naștere în aceeași zi sau chiar de Revelion
        if(st + ty.len * MIN < now + 20 * MIN) continue;   // s-a terminat deja
        const same = evs.filter(e => !e.off && Math.abs(e.at - st) < 20 * H); if(same.length && !(x.sarb || type === 'ziua')) continue; if(same.some(e => e.at < st + ty.len * MIN && e.end > st)) continue;
        if(!x.sarb && type !== 'ziua' && evs.some(e => !e.off && Math.abs(e.at - st) < 1.6 * DAY)) continue;
        const ev = make({...x, id:'ev' + L.hash(key + (o.salt || '')).toString(36) + (t / DAY | 0).toString(36), key, type, at:st, auto:true, now}, state, people); if(ev.yes.length < 3) continue; evs.push(ev); made.push(ev);
      }
    }
    return made;
  }

  /* ───────── cum stă acum ───────── */
  const clock = (ev, now) => now + (ev.skip || 0);
  const status = (ev, now) => ev.off ? 'anulat' : ev.over || clock(ev, now) >= ev.end ? 'gata' : clock(ev, now) >= ev.at ? 'acum' : 'urmeaza';
  function phase(ev, now){ const F = phases(ev), m = (clock(ev, now) - ev.at) / MIN; let i = 0; F.forEach((f, k) => { if(m >= f.min) i = k; }); return {...F[i], i, next:F[i + 1] ? {...F[i + 1], inMin:Math.max(0, F[i + 1].min - m)} : null, all:F}; }
  function present(ev, now){ if(status(ev, now) !== 'acum') return []; const m = (clock(ev, now) - ev.at) / MIN, out = new Set(ev.out || []); return ev.yes.filter(id => !out.has(id) && ((ev.in || []).includes(id) || (ev.hrs[id] || [0, 1e9])[0] <= m && m < (ev.hrs[id] || [0, 1e9])[1])); }
  const later = (ev, now) => { const m = (clock(ev, now) - ev.at) / MIN; return ev.yes.filter(id => !(ev.in || []).includes(id) && (ev.hrs[id] || [0])[0] > m); };
  const left = (ev, now) => { const m = (clock(ev, now) - ev.at) / MIN; return ev.yes.filter(id => (ev.out || []).includes(id) || !(ev.in || []).includes(id) && (ev.hrs[id] || [0, 1e9])[1] <= m); };
  /* lângă cine stă fiecare: se schimbă cam la 35 de minute, apropiații stau împreună */
  function spots(ev, now, state){
    const pl = PLACES[ev.place] || PLACES.alt, K = Object.keys(pl.spots), ids = present(ev, now), R = (state && state.relations) || {}, slot = Math.floor((clock(ev, now) - ev.at) / (35 * MIN)), where = {}, n = Object.fromEntries(K.map(k => [k, 0])), cap = Math.max(3, Math.ceil(ids.length / K.length) + 2);
    if(phase(ev, now).key || ids.length < 6){ for(const id of ids) where[id] = K[0]; return where; }   // la momentul mare sunt toți laolaltă
    const order = ids.map(id => ({id, o:L.rng('loc:' + ev.key + slot + id)()})).sort((a, b) => a.o - b.o);
    for(const {id, o} of order){ const fr = Object.keys(where).filter(x => close(R, id, x) > 45 && n[where[x]] < cap); let k = fr.length && o < .75 ? where[fr[0]] : K[Math.floor(o * 7919) % K.length]; if(n[k] >= cap) k = K.slice().sort((a, b) => n[a] - n[b])[0]; where[id] = k; n[k]++; }
    return where;
  }
  /* întâmplările neprevăzute: 2-3 pe eveniment, cu oameni care chiar sunt acolo */
  function twists(ev, state, nm, gen){
    const ty = T[ev.type] || T.altceva, r = L.rng('nou:' + ev.key), F = phases(ev), len = (ev.end - ev.at) / MIN, n = len > 200 ? 3 : 2, bag = ty.nou.slice(), out = [], R = (state && state.relations) || {};
    for(let i = 0; i < n && bag.length; i++){ const min = Math.round(len * (.18 + .62 * (i + r() * .8) / n)), here = ev.yes.filter(id => (ev.hrs[id] || [0, 1e9])[0] <= min && (ev.hrs[id] || [0, 1e9])[1] > min && id !== ev.host); if(here.length < 2) continue;
      const s = bag.splice(Math.floor(r() * bag.length), 1)[0], a = here[Math.floor(r() * here.length)], fight = /ceart|contrazic|acuz|deodat/.test(s), dance = /dans/.test(s), rest = here.filter(x => x !== a), w = rest.map(x => { const k = kindOf(R, a, x); return 1 + (fight && /rival/i.test(k) ? 12 : 0) + (dance && /romant|prieten/i.test(k) ? 10 : 0); }); let q = r() * w.reduce((x, y) => x + y, 0), b = rest[rest.length - 1]; for(let j = 0; j < rest.length; j++){ q -= w[j]; if(q <= 0){ b = rest[j]; break; } }
      out.push({min, a, b:/\{b\}/.test(s) ? b : null, fight, t:s.replace(/\{a\}/g, nm(a)).replace(/\{b\}/g, nm(b)).replace(/\{h\}/g, nm(ev.host) || 'gazdă')}); }
    return out.sort((x, y) => x.min - y.min);
  }
  const placeName = (ev, nm) => ev.placeName || (ev.place === 'apartament' && ev.host ? 'Acasă la ' + nm(ev.host) : (PLACES[ev.place] || PLACES.alt).n);
  const placeAt = (ev, nm) => ev.placeName ? 'la ' + ev.placeName : ev.place === 'apartament' && ev.host ? 'acasă la ' + nm(ev.host) : (PLACES[ev.place] || PLACES.alt).la;

  const api = {T, PLACES, MANUAL, MIN, make, plan, dayIdeas, answers, hours, phases, phase, status, clock, present, later, left, spots, twists, circle, close, kindOf, pasteOrtodox, placeName, placeAt, list, NUME, md};
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaifasEvCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
