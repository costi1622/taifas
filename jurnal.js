/* Taifas 17.25 — jurnalul de erori.
   Ce făcea aplicația până acum: în circa 700 de locuri o eroare era ignorată fără urmă. Acum fiecare lasă o linie aici: unde, ce, de câte ori.
   Rămâne în telefon. Nu conține conversații, poze sau chei: mesajele se curăță înainte de a fi păstrate, iar numele se scot la trimitere. */
(() => {
  'use strict';
  const KEY = 'taifas-jurnal', MAX = 150, rows = new Map();
  let timer = 0, dirty = false;
  const clean = t => String(t == null ? '' : t)
    .replace(/data:[a-z]+\/[^\s"')]+/gi, 'data:…').replace(/blob:[^\s"')]+/gi, 'blob:…')
    .replace(/,?\s*"[\s\S]*"(?:\.\.\.)? is not valid JSON/, ' (JSON greșit)')                    // Chrome pune în mesaj o bucată din răspunsul AI
    .replace(/\b(sk|pk|rk)[-_][\w-]{6,}/gi, '‹cheie›').replace(/bearer\s+\S+/gi, 'Bearer ‹cheie›')
    .replace(/(https?:\/\/[^\s"')?#]+)[?#][^\s"')]*/gi, '$1')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '‹email›')
    .replace(/\b(?=[A-Za-z_-]*\d)[\w-]{24,}\b/g, '‹ascuns›')
    .replace(/\s+/g, ' ').trim().slice(0, 220);
  const where1 = stack => { const m = String(stack || '').match(/([\w-]+\.js)(?:\?[^:)\s]*)?:(\d+)/); return m ? m[1] + ':' + m[2] : ''; };
  function put(msg, where, src, kind){
    const m = clean(msg) || 'fără mesaj', w = String(where || '').slice(0, 60), k = kind + '|' + w + '|' + m, now = Date.now();
    const x = rows.get(k) || {k:kind, w, m, s:src || '', n:0, t0:now, t1:now};
    x.n++; x.t1 = now; x.v = document.querySelector('meta[name="taifas-version"]')?.content || x.v; rows.delete(k);   // 17.46: versiunea în care s-a întâmplat ultima dată
    rows.set(k, x);
    if(rows.size > MAX) rows.delete(rows.keys().next().value);
    dirty = true; if(!timer) timer = setTimeout(save, 2500);
  }
  function save(){
    clearTimeout(timer); timer = 0; if(!dirty) return; dirty = false;
    try{ localStorage.setItem(KEY, JSON.stringify([...rows.values()])); }catch(e){}
  }
  try{ for(const x of JSON.parse(localStorage.getItem(KEY) || '[]')) if(x && x.m) rows.set(x.k + '|' + x.w + '|' + x.m, x); }catch(e){}
  // eroare ignorată voit de aplicație (merge mai departe). Întoarce mereu undefined, ca blocul gol pe care îl înlocuiește.
  window.jErr = (e, where) => { try{ if(e && e.name === 'AbortError') return; put(e && e.message || e, where, where1(e && e.stack), 'ignorată'); }catch(x){} };
  window.addEventListener('error', e => {
    if(e.target && e.target !== window && (e.target.src || e.target.href)){
      const f = String(e.target.src || e.target.href); if(/^(blob|data):/.test(f) || !/^(SCRIPT|LINK)$/.test(e.target.tagName)) return;
      put('nu s-a încărcat ' + f.replace(/[?#].*/, '').split('/').slice(-2).join('/'), 'fișier', '', 'GRAVĂ'); return;
    }
    put(e.message, '', String(e.filename || '').split('/').pop().split('?')[0] + ':' + e.lineno, 'GRAVĂ');
  }, true);
  window.addEventListener('unhandledrejection', e => { const r = e.reason; if(r && r.name === 'AbortError') return; put(r && r.message || r, '', where1(r && r.stack), 'GRAVĂ'); });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if(document.hidden) save(); });
  const when = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return p(d.getDate()) + '.' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  const list = () => [...rows.values()].sort((a, b) => (b.k === 'GRAVĂ') - (a.k === 'GRAVĂ') || b.t1 - a.t1);
  const line = x => `${when(x.t1)} · ${x.k}${x.n > 1 ? ' ×' + x.n : ''}${x.v ? ' · v' + x.v : ''} · ${[x.w, x.s].filter(Boolean).join(' @ ') || '—'} · ${x.m}`;
  window.TaifasJurnal = {
    clean, list, save, line,
    get size(){ return rows.size; }, get grave(){ return list().filter(x => x.k === 'GRAVĂ').length; },
    clear(){ rows.clear(); dirty = true; save(); },
    // info = rânduri despre telefon și versiune; names = nume de personaje și de utilizator, scoase din text
    text(info = [], names = []){
      let t = ['TAIFAS · jurnal de erori', ...info, '', rows.size ? 'Erori (' + rows.size + '), cele grave întâi:' : 'Nicio eroare notată.', ...list().map(line)].join('\n');
      for(const n of [...new Set(names.map(x => String(x || '').trim()).filter(x => x.length > 2))].sort((a, b) => b.length - a.length))
        t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'gu'), '‹nume›');
      return t;
    }
  };

  /* ── Setări → Jurnal de erori ── (folosește ce e deja în aplicație; se cheamă doar când deschizi pagina) */
  async function info(){
    const r = [], add = (k, v) => { if(v !== '' && v != null) r.push(k + ': ' + v); }, get = f => { try{ return f(); }catch(e){ return ''; } };
    add('Versiune', get(() => APP_VER) + ' (pagina ' + (document.querySelector('meta[name="taifas-version"]')?.content || '?') + ')');
    add('Data', when(Date.now())); add('Telefon', navigator.userAgent); add('Ecran', innerWidth + '×' + innerHeight + ' @' + devicePixelRatio); add('Internet', navigator.onLine ? 'da' : 'nu');
    add('Recunoașterea feței', get(() => tfBeRO() + (tfStalled ? ', blocată' : '')));
    add('Poze', get(() => S.imgProv === 'none' ? 'oprite' : 'Runware')); add('Personaje', get(() => chars.length));
    add('Corpul în poze', get(() => { const w = wayStat(), r = c => physNo(c) || audNo(c) || figNo(c); return `omul întreg întâi ${w.w} · fața întâi ${w.f} · mărimi încă nemăsurate ${chars.filter(c => bodyGap(c) && !r(c)).length}, lipsă după refuz ${chars.filter(c => bodyGap(c) && r(c)).length} · refuz la corp ${chars.filter(r).length}`; }));   // 17.59
    add('Memoria', get(() => { const F = chars.flatMap(c => c.facts || []), n = k => F.filter(f => !f.off && (f.k || '') === k).length; return `fapte ${n('')}, planuri ${n('urm')}, stări ${n('acum')}, despre ei ${n('ea')}, înlocuite ${F.filter(f => f.off).length} · respinse la verificare ${chars.reduce((a, c) => a + (c.memNo || []).length, 0)}`; }));   // 17.78: doar numere
    add('Ultima eroare Runware', get(() => S.rwLastErr ? when(S.rwLastErr.at) + ' · ' + clean(S.rwLastErr.msg) : ''));
    try{ const e = await navigator.storage.estimate(); add('Spațiu', Math.round(e.usage / 1048576) + ' MB din ' + Math.round(e.quota / 1048576) + ' MB'); }catch(e){}
    try{ add('Copii în telefon', (await caches.keys()).join(', ')); }catch(e){}
    try{ const m = await siteMissing(); add('Fișiere lipsă de pe site', m.length ? m.join(', ') : 'niciunul'); }catch(e){}
    return r;
  }
  const names = () => { try{ return [S.userName, ...chars.map(c => c.name), ...chars.map(c => String(c.name || '').split(' ')[0]), ...groups.map(g => g.name)]; }catch(e){ return []; } };
  window.TaifasJurnal.report = async () => window.TaifasJurnal.text(await info(), names());
  window.TaifasJurnal.draw = async box => {
    const J = window.TaifasJurnal, L = list(), g = L.filter(x => x.k === 'GRAVĂ').length;
    box.innerHTML = `<p class="pintro hint">Când ceva nu merge, trimite jurnalul: arată unde s-a oprit aplicația. Nu conține conversații, poze sau chei, iar numele personajelor se scot din el.</p>
      <div class="btns" style="margin-top:0"><button type="button" class="btn pri" id="stJurSend">Trimite jurnalul</button><button type="button" class="btn" id="stJurCopy">Copiază</button></div>
      <p class="hint" id="stJurSum"></p><details class="sadv"><summary>Vezi ce conține</summary><pre id="stJurTxt" class="jurtxt" tabindex="0"></pre></details>
      <div class="btns"><button type="button" class="btn sm" id="stJurClr">Golește jurnalul</button></div>`;
    const q = id => box.querySelector('#' + id);
    q('stJurSum').textContent = !L.length ? 'Nicio eroare notată.' : `${L.length} ${L.length === 1 ? 'eroare notată' : 'erori notate'}${g ? ', dintre care ' + g + (g === 1 ? ' gravă' : ' grave') : ', niciuna gravă'}. Cele ignorate sunt normale: aplicația a mers mai departe.`;
    const txt = await J.report(); if(!q('stJurTxt')) return; q('stJurTxt').textContent = txt;
    const copy = async () => { try{ await navigator.clipboard.writeText(txt); toast('Jurnalul e copiat. Lipește-l în conversație.', 3500); }catch(e){ box.querySelector('details').open = true; toast('Nu pot copia singur. Textul e deschis mai jos: ține apăsat pe el.', 4500); } };
    q('stJurCopy').onclick = copy;
    q('stJurSend').onclick = async () => {
      const f = new File([txt], 'taifas-jurnal.txt', {type:'text/plain'});
      try{ if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:'Jurnal Taifas'}); return; } if(navigator.share){ await navigator.share({title:'Jurnal Taifas', text:txt}); return; } }
      catch(e){ if(e.name === 'AbortError') return; }
      await copy();
    };
    q('stJurClr').onclick = () => { J.clear(); J.draw(box); toast('Jurnalul e gol.'); };
  };
})();
