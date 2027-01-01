/* Taifas 17.74 — ce ceri de fapt: poză, clip, refuz sau doar vorbă.
   Înainte se căutau cuvinte: „Trimite-mi rețeta”, „Fă-ți o pauză”, „Casa e goală fără tine” și chiar „Nu-mi mai trimite poze” porneau o poză plătită,
   iar „Am văzut un video amuzant” pornea un clip. Acum mesajul se citește pe bucăți de propoziție, în telefon, fără cost:
   'da' = cerere limpede; 'nu' = refuz; 'poate' = nu se știe, hotărăște personajul: dacă își pune singur semnul [poză:] sau [video:], se face; '' = altă vorbă.
   Cererile care nu sunt pentru poze îmbrăcate (exposureMode) se recunosc exact ca înainte. */
const inNorm = t => String(t || '').replace(/„[^”]*”|"[^"]*"|«[^»]*»/g, ' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-–—_*]+/g, ' ').replace(/[^\p{L}\p{N}.!?;,:\n ]+/gu, ' ').replace(/ +/g, ' ').trim();
// bucățile de propoziție, fiecare cu semnul ei de întrebare
const inParts = s => [...s.replace(/, ?((?:te|va) rog)\b/g, ' $1').matchAll(/([^.!?;,:\n]+)([.!?;,:\n]*)/g)].flatMap(x => x[1].split(/ (?:dar|insa|ci|si(?! (?:mie|noua|tu|eu|iar|lui|ei)\b)|iar|but|and) /).map(t => ({t:t.trim(), q:x[2].includes('?')}))).filter(x => x.t);
const IN_P = '(?:poz(?:a|e|ele|ei|elor|ica|uta)|fotografi(?:a|e|i|ile|ei)|foto|selfie\\w*|photos?|pictures?|pics?)', IN_V = '(?:video\\w*|clip(?:ul|uri|urile|ulet\\w*)?|filmulet\\w*)';
// făcut, găsit sau trimis de altcineva ori de tine; sau altceva de făcut cu ea
const IN_ALT = /\b(?:(?:am|ai|a|ati|au) (?:mai |si |tot )?(?:facut|gasit|vazut|primit|pus|sters|trimis|aratat|postat|salvat)|(?:iti|ti|va) (?:trimit|arat)|sa (?:mi |ne |ti |iti |va )?(?:fac|trimit|arat|pun|postez)|ma uit\w*|m am uitat|sterge\w*|sterg\w*|salve\w*|salvez\w*|pastr\w*|descarc\w*|printe\w*|tine minte|(?:aparat\w*|sedint\w*|studio\w*|magazin\w*) foto|la profil|de buletin|mai tarziu|maine|diseara|cand (?:ajungi|ai timp|poti|iesi|vii|pleci|termini))\b/;   // inclusiv „mai târziu”: atunci personajul promite, nu trimite acum
const IN_VERB = '(?:trimite\\w*|trimiti|trimita|fa|faci|facem|faceti|fac|da mi|dati|dai|vreau|vrei|as vrea|arata\\w*|arati|astept|vad|poti|puteti|pot|primesc|hai|pune|pui|mai|mi ar placea|inregistre\\w*|filme\\w*|send|show|give|take|want)';
const inKit = N => ({
  nu:new RegExp(`\\bnu(?: (?:mi|imi|ne|iti|ti|mai|vreau|doresc|sa|ma|trimite|trimiteti|trimiti|trimit|face|faci|faceti|fa|pune|primesc|alte|nicio|nici|o|un|niciun|alt|alta|acum|azi|te|rog|va))* ${N}\\b|\\b(?:fara|gata cu|ajunge cu|destul cu|opreste\\w*|opriti|termina\\w* cu|stop|no more|no|dont send|don t send|do not send) (?:alte |nicio |niciun |o |un |mai multe |atatea |toate )?${N}\\b(?! de fundal)`),
  da:new RegExp(`\\b${IN_VERB}\\b.*\\b${N}\\b`),
  scurt:new RegExp(`^(?:(?:te rog|va rog|hai|acum|un|o|inca|alta|alt|poate|macar|doar|mai|frumos) )*${N}(?: (?:cu|de|din|in|la|pe|acum|te|va|scurt\\w*|rapid\\w*|mic\\w*|nou\\w*|frumoas\\w*|rog)\\b.*)?$`),
  are:new RegExp(`\\b${N}\\b`)});
const IN_KP = inKit(IN_P), IN_KV = inKit(IN_V);
const IN_TINTA = '(?:ce porti|ce purtati|cu ce esti|cum arati|cum esti (?:imbracat\\w*|acum|azi)|cum stai|cum iti sta|cum iti vine|unde esti|ce faci|ce ai (?:gatit|facut|pe tine|cusut|cumparat|pus)|(?:\\w+ )?(?:rochi|fust|bluz|hain|tinut|outfit|pantof|costum|camas|pijam|pulover|tricou|palton|coafur|tunsoar|unghi|tatuaj|zambet)\\w*|parul|fata ta|ochii|corpul|picioarele|mainile|(?:camera|casa|bucataria|gradina|pisica) ta|cainele tau|balconul|privelistea|ce se vede)';
const IN_ARAT = new RegExp(`\\b(?:(?:arata|arati|aratati) (?:mi|ne)|(?:mi|imi|ne) (?:arati|aratati)|(?:pot|vreau|as vrea|lasa ma|hai|vrem) sa vad|show me)(?: (?:si|putin|un pic|acum|te rog|iar))* ${IN_TINTA}\\b|\\b(?:arata te|aratati va|pozeaza te|pozeaza pentru|fotografiaza te)\\b`);
const IN_VAD = /\b(vreau|as vrea|vrem|pot|putem|lasa ma|mi ar placea|hai)(?: si| iar| mai)? sa (?:te|va) vad(?: (.*))?$/;
const IN_VAD_DA = /^(?:acum|putin|un pic|o clipa|in (?:rochi|fust|bluz|hain|costum|pijam|halat|camas|bucatari|dormitor|living|gradin|oglind|pat|tinut|uniform|palton|blug|pantalon|tricou|pulover)\w*|cu (?:totul|parul|rochi\w*|ochelari\w*|halat\w*|zambet\w*)|din (?:cap|profil|spate|fata|nou acum)|fara (?:machiaj|ochelari)|imbracat\w*|mai (?:bine|aproape)|toata|intreaga|complet|asa|zambind|cum (?:arati|esti|stai|iti)|de aproape|la oglinda)\b/;
const IN_INCA = /\b(?:trimite\w*|trimiti|fa|faci|vreau|mai|da mi|dai|send me)(?: (?:mi|imi|ne|si|iar|mai|te rog|acum|repede))* (?:una|unul|alta|altul|inca una|inca unul|cateva|another|one)\b|\btrimite (?:mi|ne) o$/;
function inWant(text, K, near, more){
  let out = '', said = !!near;
  for(const {t, q} of inParts(inNorm(text))){
    const own = IN_ALT.test(t), ne = K.nu.exec(t);
    if(ne && !/\bde ce $/.test(t.slice(0, ne.index)) && !(q && /\bnu (?:mi|imi|ne) (?:mai )?(?:trimiti|faci)\b/.test(t) && !/\bsa nu\b/.test(t))) out = 'nu';
    else if(!own && (K.da.test(t) || K.scurt.test(t) && (q || /\b(?:te|va) rog\b/.test(t) || /^(?:(?:hai|acum|poate|macar|doar|mai) )*(?:o|un|inca|alta|alt)\b/.test(t) || t.split(' ').length === 1) || more(t, q) || said && IN_INCA.test(t))) out = 'da';
    if(K.are.test(t)) said = true;
  }
  return out;
}
const inVad = (t, q) => { const m = IN_VAD.exec(t); return !!m && (m[2] ? IN_VAD_DA.test(m[2]) : q || /^(?:pot|putem|lasa)/.test(m[1])); };
function photoWant(text, near){
  const t = String(text || ''); if(!t.trim()) return '';
  const w = inWant(t, IN_KP, near, (x, q) => IN_ARAT.test(x) || inVad(x, q)); if(w === 'nu') return w;
  if(exposureMode(t) !== 'clothed') return PHOTO_ASK.test(t) ? 'da' : '';
  return w || (plainFaceIntent(t) ? 'da' : PHOTO_ASK.test(t) ? 'poate' : '');
}
function videoWant(text){
  const t = String(text || ''); if(!vidAsked(t)) return '';
  return inWant(t, IN_KV, false, x => /\b(?:filmeaza (?:te|mi|ne)|sa te filmezi|te filmezi|filmati va|sa te vad miscand\w*)\b/.test(x)) || 'poate';
}
// personajul a pus el însuși poza în mesajul ăsta
const photoSaid = (ch, m) => !!m && (!!m.id && ch.nextShot?.mid === m.id || PHOTO_PROMISE.test(m.text || ''));
const photoNear = (ch, x) => { const i = ch.msgs.indexOf(x); return ch.msgs.slice(Math.max(0, i - 3), i).some(y => y.img || IN_KP.are.test(inNorm(y.text))); };
/* Cererea de care ține răspunsul m: cea din mesajele la care răspunde, sau una mai veche dacă abia acum pune poza promisă.
   Înainte, o cerere rămasă fără poză (eroare, refuz) pornea alta la fiecare mesaj de după. */
function photoFresh(ch, m){
  const ask = photoAsk(ch, m); if(!ask) return '';
  const i = ch.msgs.indexOf(m), L = i < 0 ? ch.msgs : ch.msgs.slice(0, i);
  for(let k = L.length - 1; k >= 0; k--){ const x = L[k]; if(x.role === 'ai' && !x.pendingImg) break; if(x.role === 'user' && x.text && !x.err && x.text.trim().slice(0, 900) === ask) return ask; }
  return photoSaid(ch, m) ? ask : '';
}
// „nu-mi mai trimite poze” ține până ceri tu iar una
function photosPaused(ch){
  for(let i = ch.msgs.length - 1, n = 0; i >= 0 && n < 400; i--, n++){ const x = ch.msgs[i]; if(x.role !== 'user' || x.err || !x.text || !PHOTO_ASK.test(x.text)) continue; const w = photoWant(x.text); if(w === 'nu') return true; if(w === 'da') return false; }
  return false;
}
