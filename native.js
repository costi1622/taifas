/* 17.23 — Taifas ca APK. Fișierul nu face nimic în browser. În aplicația Android pune la loc ce avea Chrome și WebView nu are:
   vocea telefonului, dictarea, notificările, amprenta, salvarea și trimiterea fișierelor, ecranul aprins. Codul aplicației rămâne același.
   Perechea lui: android/src/ro/costi/taifas/Punte.java. Se încarcă înaintea tuturor celorlalte scripturi. */
(function () {
  'use strict';
  const N = window.TaifasNativ; if (!N || typeof N.info !== 'function') return;
  let info = {}; try { info = JSON.parse(N.info()) || {}; } catch (e) {jErr(e,'pornire');}
  let nr = 0; const nou = p => p + (++nr) + '-' + Math.floor(performance.now()), H = {};
  window.__nativ = (tip, d) => { try { (H[tip] || (() => {}))(d); } catch (e) { console.warn('nativ', tip, e); } };
  const pune = (o, k, v) => { try { Object.defineProperty(o, k, {value: v, configurable: true, writable: true}); } catch (e) { console.warn('nativ: ' + k, e); } };
  const emite = (t, tip, extra) => { const e = Object.assign(new Event(tip), extra || {}); t.dispatchEvent(e); };
  // on… ca proprietăți, peste EventTarget
  const cuOn = (cls, tipuri) => { for (const t of tipuri) { const k = Symbol(t); Object.defineProperty(cls.prototype, 'on' + t, {configurable: true, get() { return this[k]?.f || null; }, set(f) { if (this[k]) { this.removeEventListener(t, this[k].w); this[k] = null; } if (typeof f === 'function') { const w = e => f.call(this, e); this[k] = {f, w}; this.addEventListener(t, w); } }}); } };

  // service worker-ul nu are rost: fișierele vin din aplicație (Site.java)
  try { delete Navigator.prototype.serviceWorker; } catch (e) {jErr(e,'pornire');}

  /* ───── vocea telefonului ───── */
  // Google numește vocile cu coduri; genul celor cunoscute, ca aplicația să aleagă potrivit personajului
  const F = /-x-(?:vfv|sfg|tpc|tpf|iob|iog|afh|cxx|ena|end|gba|gbc|gbg|esc|eea|esd|sfb|frb|frc|vlf|kda|itb|itc)\b/, M = /-x-(?:iol|iom|tpd|gbb|gbd|rjs|esf|eed|frd|nfh|itd|kdc)\b/;
  let voci = [];
  function citesteVoci() {
    let l = []; try { l = JSON.parse(N.voci()); } catch (e) {jErr(e,'citesteVoci');}
    voci = l.map(v => Object.freeze({name: v.n + (F.test(v.n) ? ' female' : M.test(v.n) ? ' male' : ''), voiceURI: v.n, lang: v.l, localService: !v.net, default: !!v.d}));
    return voci;
  }
  class Rostire extends EventTarget { constructor(t = '') { super(); this.text = String(t); this.lang = ''; this.voice = null; this.pitch = 1; this.rate = 1; this.volume = 1; } }
  cuOn(Rostire, ['start', 'end', 'error', 'boundary', 'pause', 'resume', 'mark']);
  const coada = new Map(); let vorbeste = '';
  class Sinteza extends EventTarget {
    getVoices() { return voci.length ? voci.slice() : citesteVoci().slice(); }
    get speaking() { return !!vorbeste; } get pending() { return coada.size > (vorbeste ? 1 : 0); } get paused() { return false; }
    pause() {} resume() {}
    speak(u) {
      const id = nou('t'); coada.set(id, u); const nr = (v, d) => Number.isFinite(+v) ? +v : d;
      let ok = false; try { ok = N.spune(id, u.text, (u.voice && u.voice.lang) || u.lang || 'ro-RO', (u.voice && u.voice.voiceURI) || '', nr(u.pitch, 1), nr(u.rate, 1), nr(u.volume, 1)); } catch (e) { console.warn(e); }
      if (!ok) setTimeout(() => sfarsit(id, 'error', 'synthesis-unavailable'), 0);
    }
    cancel() { const v = [...coada.keys()]; N.taci(); for (const id of v) sfarsit(id, 'error', 'interrupted'); }
  }
  cuOn(Sinteza, ['voiceschanged']);
  const sinteza = new Sinteza();
  function sfarsit(id, tip, er) { const u = coada.get(id); if (!u) return; coada.delete(id); if (vorbeste === id) vorbeste = ''; emite(u, tip, {utterance: u, charIndex: 0, ...(er ? {error: er} : {})}); }
  H.voci = () => { citesteVoci(); emite(sinteza, 'voiceschanged'); };
  H.tts = d => { const u = coada.get(d.id); if (!u) return;
    if (d.e === 'start') { vorbeste = d.id; emite(u, 'start', {utterance: u, charIndex: 0}); }
    else if (d.e === 'boundary') emite(u, 'boundary', {utterance: u, name: 'word', charIndex: d.i, charLength: d.n});
    else sfarsit(d.id, d.e === 'end' ? 'end' : 'error', d.er); };
  pune(window, 'speechSynthesis', sinteza); pune(window, 'SpeechSynthesisUtterance', Rostire);

  /* ───── dictarea ───── */
  let activ = null;
  class Dictare extends EventTarget {
    constructor() { super(); this.lang = 'ro-RO'; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; }
    start() {
      if (this._id) throw new DOMException('Dictarea este deja pornită.', 'InvalidStateError');
      if (activ) activ.abort();
      this._gata = []; this._stop = false; this._pornit = false; activ = this; this._sesiune();
    }
    _sesiune() { this._id = nou('r'); this._partial = ''; N.asculta(this._id, this.lang || 'ro-RO', true); }
    stop() { if (!this._id) return; this._stop = true; N.gataAscultat(this._id); const id = this._id; setTimeout(() => { if (this._id === id) { if (this._partial) this._adauga(this._partial); N.nuAsculta(id); this._inchide(); } }, 2500); }   // motorul care nu mai răspunde nu ține microfonul blocat
    abort() { if (!this._id) return; N.nuAsculta(this._id); this._inchide('aborted'); }
    _inchide(er) { if (!this._id) return; this._id = ''; if (activ === this) activ = null; if (er) emite(this, 'error', {error: er, message: ''}); emite(this, 'end'); }
    _rezultat(partial) {
      const r = this._gata.map(t => ({t, f: true})).concat(partial ? [{t: partial, f: false}] : []);
      const lista = r.map(x => { const a = [{transcript: x.t, confidence: x.f ? .9 : .5}]; a.isFinal = x.f; a.item = i => a[i]; return a; }); lista.item = i => lista[i];
      emite(this, 'result', {results: lista, resultIndex: Math.max(0, lista.length - 1)});
    }
    _adauga(t) { this._gata.push((this._gata.length ? ' ' : '') + t); this._partial = ''; this._rezultat(''); }
    _ev(d) {
      if (d.id !== this._id) return;
      if (d.e === 'start') { if (!this._pornit) { this._pornit = true; emite(this, 'start'); emite(this, 'audiostart'); } }
      else if (d.e === 'speechstart') { emite(this, 'soundstart'); emite(this, 'speechstart'); }
      else if (d.e === 'speechend') { emite(this, 'speechend'); emite(this, 'soundend'); }
      else if (d.e === 'partial') { if (d.t && d.t !== this._partial) { this._partial = d.t; if (this.interimResults) this._rezultat((this._gata.length ? ' ' : '') + d.t); } }
      else if (d.e === 'final') { const t = d.t || this._partial; if (t) this._adauga(t); if (this._id !== d.id) return; if (this.continuous && !this._stop && t) this._sesiune(); else this._inchide(); }
      else if (d.e === 'error') { if (this._partial && d.er === 'no-speech') this._adauga(this._partial); if (this._id !== d.id) return; this._inchide(this._stop || (this._gata.length && d.er === 'no-speech') ? '' : d.er); }
    }
  }
  cuOn(Dictare, ['start', 'end', 'error', 'result', 'nomatch', 'audiostart', 'audioend', 'soundstart', 'soundend', 'speechstart', 'speechend']);
  H.rec = d => { if (activ) activ._ev(d); };
  let areD = false; try { areD = N.areDictare(); } catch (e) {jErr(e,'pornire');}
  pune(window, 'SpeechRecognition', areD ? Dictare : undefined); pune(window, 'webkitSpeechRecognition', areD ? Dictare : undefined);

  /* ───── fișiere ───── */
  const B = 3 * 256 * 1024;   // multiplu de 3: bucățile base64 se lipesc exact
  const b64 = b => new Promise((ok, nu) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => nu(r.error); r.readAsDataURL(b); });
  async function duce(blob, nume) {
    const id = nou('f'); if (!N.fisInceput(id, nume)) throw new Error('Nu pot scrie fișierul în telefon.');
    for (let i = 0; i < blob.size; i += B) if (!N.fisBucata(id, await b64(blob.slice(i, i + B)))) { N.fisGata(id); throw new Error('Memoria telefonului e plină sau fișierul nu poate fi scris.'); }
    if (!N.fisGata(id)) throw new Error('Fișierul nu a fost scris complet.');
  }
  const spune = (t, ms) => { if (typeof window.toast === 'function') window.toast(t, ms); };
  const click0 = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.hasAttribute('download') || !/^(?:blob|data):/i.test(this.href)) return click0.call(this);
    const nume = this.download || 'taifas', p = fetch(this.href).then(r => r.blob());   // cererea pleacă imediat: adresa blob dispare după câteva secunde
    p.then(async b => { await duce(b, nume); if (!N.salveaza(nume)) throw new Error('Telefonul nu a primit fișierul.'); spune('Salvat în Descărcări → Taifas: ' + nume, 4500); })
      .catch(e => { console.error('nativ: descărcare', e); spune('Fișierul nu s-a salvat: ' + (e.message || e), 7000); });
  };
  pune(navigator, 'canShare', d => !!d && (!d.files || d.files.length > 0) && !!(d.files || d.text || d.url || d.title));
  pune(navigator, 'share', async d => { const n = []; for (const f of d.files || []) { const nume = f.name || 'fisier'; await duce(f, nume); n.push(nume); } N.trimite(JSON.stringify(n), d.title || '', [d.text, d.url].filter(Boolean).join('\n')); });

  /* ───── mărunte ───── */
  pune(navigator, 'clipboard', {writeText: async t => { N.copiaza(String(t)); }, readText: async () => { const t = N.lipeste ? N.lipeste() : ''; if (!t) throw new DOMException('Nu e nimic copiat', 'NotAllowedError'); return t; }});
  let trezi = 0;
  class Treaz extends EventTarget { constructor() { super(); this.released = false; this.type = 'screen'; } async release() { if (this.released) return; this.released = true; if (--trezi <= 0) { trezi = 0; N.ecranAprins(false); } emite(this, 'release'); } }
  cuOn(Treaz, ['release']);
  pune(navigator, 'wakeLock', {request: async () => { trezi++; N.ecranAprins(true); return new Treaz(); }});
  if (navigator.storage) { pune(navigator.storage, 'persist', async () => true); pune(navigator.storage, 'persisted', async () => true); }   // datele unei aplicații nu sunt șterse de browser

  /* ───── amprenta ───── */
  const ast = new Map(); H.bio = d => { const f = ast.get(d.id); ast.delete(d.id); if (f) f(d.ok); };
  const amp = () => new Promise((ok, nu) => { const id = nou('b'); ast.set(id, r => r ? ok({rawId: new Uint8Array([84, 65, 73, 70, 65, 83]).buffer, type: 'public-key'}) : nu(new DOMException('Amprenta nu a fost confirmată.', 'NotAllowedError'))); N.amprenta(id); });
  pune(window, 'PublicKeyCredential', {isUserVerifyingPlatformAuthenticatorAvailable: async () => !!N.areAmprenta()});
  pune(navigator, 'credentials', {create: amp, get: amp});

  /* ───── ce folosește direct aplicația ───── */
  let nCerere = null; H.notif = d => { const f = nCerere; nCerere = null; if (f) f(!!d.ok); };
  const ver = new Map(); H.ver = d => { const f = ver.get(d.id); ver.delete(d.id); if (f) d.v ? f.ok(d.v) : f.nu(new Error(d.er || 'necunoscut')); };
  let urm = null; H.upd = d => { if (urm) urm(d); };
  let go = null; H.go = g => { if (window.__taifas && api.laGo) api.laGo(g); else go = g; };
  const api = window.TAIFAS_APK = {
    ver: info.ver || '', repo: info.repo || '', coaja: +info.coaja || 0,
    pornit: () => { if (N.pornit) N.pornit(); }, lucru: da => { if (N.lucru) N.lucru(!!da); }, notifPoza: (g, b) => N.notifPoza ? N.notifPoza(String(g), b) : false, laGo: null, goInAsteptare: () => { const g = go; go = null; return g; },
    minimizeaza: () => N.minimizeaza(),
    notifCere: () => new Promise(ok => { nCerere = ok; N.notifCere(); }), notifPermis: () => { try { return !!JSON.parse(N.info()).notif; } catch (e) {jErr(e,'notifPermis'); return false; } },
    notifPune: (id, la, titlu, text, g) => N.notifPune(String(id), la, String(titlu || 'Taifas'), String(text || ''), String(g || 'last')), notifScoate: id => N.notifScoate(String(id)), notifScoateTot: () => N.notifScoateTot(),
    notifAcum: (t, x) => N.notifAcum(t, x, 'last'),
    versiuneNoua: () => new Promise((ok, nu) => { const id = nou('v'); ver.set(id, {ok, nu}); N.verNoua(id); }),
    actualizeaza: f => { urm = f; N.actualizeaza(); }
  };
  document.documentElement.classList.add('apk');
})();
