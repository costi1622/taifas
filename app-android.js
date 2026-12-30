/* Taifas 17.53 — aplicația Android: ce face pagina în plus când rulează în ea, și mutarea datelor din Chrome.
   Aplicația se instalează o dată; versiunile noi vin singure, de pe pagina de GitHub (android/…/Site.java). În browser, de aici se folosește doar mutarea. */
const APK_COAJA = 1;   // ce știe să facă partea Android; crește doar când pagina are nevoie de ceva nou din ea

/* ── cât e în spate ──
   Android oprește aplicațiile din fundal după câteva secunde. Dacă e ceva de terminat (poză, răspuns, mesaje pentru mai târziu), o ținem trează cel mult trei minute. */
let lucruT = 0;
async function lucruSpate(){
  if(!APK || !document.hidden || lucruT) return;
  const work = () => !!busy || prewBusy || JOBS.size > 0, t0 = Date.now(); let scrie = false;
  if(!work()){ scrie = (S.pushOn || S.pro === 'on') && bgReady() && await prewNeed().catch(e => (jErr(e, 'lucruSpate'), false)); if(!scrie || !document.hidden || lucruT) return; }
  APK.lucru(true);
  lucruT = setInterval(() => { const t = Date.now() - t0; if(document.hidden && t < 165e3 && (work() || scrie && t < 20e3)) return; clearInterval(lucruT); lucruT = 0; APK.lucru(false); }, window.__lucruMs || 1500);
}
// e vreun mesaj de scris pentru orele următoare, care nu e deja pregătit?
async function prewNeed(){
  await prewLoad(); const L = await prewDue(); if(!L.length) return false;
  for(const o of L){ const old = prewL.find(x => x.id === o.id), ch = await DB.get(chatKey(o.c.id, o.tid)); if(ch && !(old && old.key === prewKey(ch) && Math.abs(old.at - o.at) < 40 * 60e3)) return true; }
  return false;
}
document.addEventListener('visibilitychange', () => { if(document.hidden) lucruSpate().catch(e => jErr(e, 'lucruSpate')); });

/* ── notificarea unui personaj: cu poza lui; cu blocarea pornită, fără text ── */
async function apkPoza(c){
  if(!c || !c.photo) return; let st = {}; try{ st = JSON.parse(localStorage.getItem('apk-poze') || '{}'); }catch(e){ jErr(e, 'apkPoza'); } if(st[c.id] === c.photo) return;
  const b = await DB.get(c.photo); if(!(b instanceof Blob)) return; const im = await createImageBitmap(b), n = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = 192;
  const g = cv.getContext('2d'); g.beginPath(); g.arc(96, 96, 96, 0, 7); g.clip(); const f = (await faceDescs(b).catch(e => (jErr(e, 'apkPoza'), [])))[0]; let s = n, x = (im.width - n) / 2, y = Math.max(0, (im.height - n) * .15);
  if(f){ s = Math.min(n, f.box.h * 2.1 * im.height / f.H); x = (f.box.x + f.box.w / 2) * im.width / f.W - s / 2; y = (f.box.y + f.box.h / 2) * im.height / f.H - s / 2; x = Math.max(0, Math.min(im.width - s, x)); y = Math.max(0, Math.min(im.height - s, y)); }
  g.drawImage(im, x, y, s, s, 0, 0, 192, 192); im.close();
  if(APK.notifPoza('c:' + c.id, cv.toDataURL('image/png').split(',')[1])){ st[c.id] = c.photo; localStorage.setItem('apk-poze', JSON.stringify(st)); }
}

/* ── la pornirea în aplicația Android ── */
async function apkStart(){
  if(!APK) return; APK.pornit();   // pagina a pornit cu bine: versiunea asta se păstrează
  if(APK.coaja < APK_COAJA) toast('Versiunea asta are nevoie de aplicația Android nouă. Instaleaz-o peste cea veche; datele rămân.', 9000);
  if(S.bkAuto === 'folder'){ S.bkAuto = 'dl'; saveSettings(); }   // folderul ales în Chrome nu există aici: copiile merg în Descărcări
  if(chars.length && !APK.notifPermis() && (S.pushOn || !S.apkNotif)){ S.apkNotif = 1; saveSettings(); setTimeout(() => whenUnlocked(() => pushEnable().then(drawPush).catch(e => { jErr(e, 'apkStart'); S.pushOn = false; saveSettings(); })), 1500); }   // o singură întrebare; dacă nu vrei, rămân oprite
}

/* ── cheile, dintr-o apăsare ── */
const CHEI_K = ['key', 'rwKey', 'elKey'], CHEI_SEMN = 'TAIFAS-CHEI:';
const cheiText = () => CHEI_SEMN + btoa(JSON.stringify(Object.fromEntries(CHEI_K.filter(k => String(S[k] || '').trim()).map(k => [k, S[k].trim()]))));
function cheiPune(t){   // → câte chei a pus; 0 = textul nu e de la noi
  const m = String(t || '').replace(/\s+/g, '').match(/^TAIFAS-CHEI:([A-Za-z0-9+/=]+)$/); if(!m) return 0;
  let j = null; try{ j = JSON.parse(atob(m[1])); }catch(e){ jErr(e, 'cheiPune'); return 0; }
  const L = CHEI_K.filter(k => typeof j?.[k] === 'string' && /^[\x21-\x7e]{8,400}$/.test(j[k])); for(const k of L) S[k] = j[k]; if(L.includes('rwKey')) photosDirect(); if(L.length) saveSettings(); return L.length;
}

/* ── mutarea din Chrome ── */
const mutareOk = () => !APK && /Android/i.test(navigator.userAgent);
function mutareSheet(){
  const nk = CHEI_K.filter(k => String(S[k] || '').trim()).length;
  openSheet(`<h4>Mută-te în aplicația Android</h4><div class="pad mut">
    <p>Întâi instalează aplicația, apoi fă pașii de aici. Nimic nu se șterge din Chrome.</p>
    <ol><li><b>Copia completă</b><span>Conversațiile, personajele și pozele, într-un fișier din Descărcări.</span><button type="button" class="btn pri" id="mutBk">Fă copia</button></li>
      <li><b>Cheile</b><span>${nk ? 'Nu intră în copie. Le copiezi de aici și le lipești în aplicație.' : 'Nu ai nicio cheie salvată aici.'}</span><button type="button" class="btn" id="mutChei" ${nk ? '' : 'disabled'}>Copiază cheile</button></li>
      <li><b>În aplicația nouă</b><span>Deschide Taifas, apasă „Adu tot din Chrome” și alege fișierul <b id="mutNume">Taifas-backup-…zip</b>. Apoi apasă „Lipește”.</span></li></ol>
    <p class="hint">După mutare folosește doar aplicația nouă: cele două nu se sincronizează între ele.</p></div>`);
  $('#mutBk').onclick = async () => { const b = $('#mutBk'); b.disabled = true; b.textContent = 'Se face copia…'; const was = S.bkLast; await exportAll(false); if(!b.isConnected) return; b.disabled = false; const ok = S.bkLast !== was; b.textContent = ok ? 'Copia e gata' : 'Încearcă din nou'; b.classList.toggle('pri', !ok); if(ok) $('#mutNume').textContent = `Taifas-backup-${new Date().toISOString().slice(0, 10)}.zip`; };
  $('#mutChei').onclick = async () => { try{ await navigator.clipboard.writeText(cheiText()); $('#mutChei').textContent = 'Cheile sunt copiate'; }catch(e){ jErr(e, 'mutareSheet'); toast('Nu le-am putut copia. Mai încearcă o dată.', 3500); } };
}
