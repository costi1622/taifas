/* Taifas — arhivă ZIP simplă (fără compresie) pentru backup (17.7.2).
   De ce: backup-ul vechi era un singur JSON, cu toate pozele în base64 într-un singur șir de caractere.
   Peste câteva sute de MB, JSON.stringify depășește limita de lungime a unui șir în browser („Invalid string length”)
   și backup-ul nu mai pornea deloc. Aici fiecare poză e un fișier separat în arhivă, iar arhiva se compune din bucăți (Blob),
   deci nu există niciun șir uriaș; la restaurare, fiecare fișier se citește separat (Blob.slice), fără să încărcăm tot.
   Format: ZIP „stored” standard (se deschide și cu orice program de arhive). Fără ZIP64: max. 65 535 fișiere și 4 GB. */
(function(root){
  'use strict';
  const enc = new TextEncoder();
  let CRC = null;
  function crcTable(){ if(CRC) return CRC; CRC = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } return CRC; }
  function crc32(bytes, crc = 0){ const t = crcTable(); crc = crc ^ 0xFFFFFFFF; for(let i = 0; i < bytes.length; i++) crc = t[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; }
  function dosTime(d){ return {time:(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date:((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()}; }
  function writer(){
    const parts = [], central = [], when = dosTime(new Date());
    let offset = 0, count = 0;
    return {
      get count(){ return count; }, get size(){ return offset; },
      async add(name, data){
        const nameB = enc.encode(name);
        const blob = data instanceof Blob ? data : new Blob([typeof data === 'string' ? enc.encode(data) : data]);
        const bytes = new Uint8Array(await blob.arrayBuffer()), crc = crc32(bytes), size = bytes.length;
        if(offset + size + 200 > 0xFFFFFFFF) throw new Error('Backup-ul depășește 4 GB.');
        if(count >= 65534) throw new Error('Prea multe fișiere pentru o singură arhivă.');
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
        h.setUint16(10, when.time, true); h.setUint16(12, when.date, true); h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true);
        h.setUint16(26, nameB.length, true); h.setUint16(28, 0, true);
        parts.push(new Uint8Array(h.buffer), nameB, blob);
        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
        c.setUint16(12, when.time, true); c.setUint16(14, when.date, true); c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true);
        c.setUint16(28, nameB.length, true); c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, offset, true);
        central.push(new Uint8Array(c.buffer), nameB);
        offset += 30 + nameB.length + size; count++;
      },
      finish(type = 'application/zip'){
        const cdSize = central.reduce((a, p) => a + p.length, 0), e = new DataView(new ArrayBuffer(22));
        e.setUint32(0, 0x06054b50, true); e.setUint16(4, 0, true); e.setUint16(6, 0, true); e.setUint16(8, count, true); e.setUint16(10, count, true);
        e.setUint32(12, cdSize, true); e.setUint32(16, offset, true); e.setUint16(20, 0, true);
        return new Blob([...parts, ...central, new Uint8Array(e.buffer)], {type});
      }
    };
  }
  /* 17.54: în aplicația Android, fiecare citire din fișierul ales trece prin sistem și costă zeci de milisecunde. De aceea pozele se citesc în
     bucăți mari, în ordinea din arhivă, nu una câte una. O citire care nu răspunde se reîncearcă, apoi se spune. */
  const BUCATA = 8 * 1048576, ASTEPT = 45000;
  async function citeste(file, a, b){
    for(let t = 0; ; t++){
      let T = 0;
      try{ return await Promise.race([file.slice(a, b).arrayBuffer(), new Promise((_, rej) => { T = setTimeout(() => rej(new Error('telefonul nu răspunde la citirea fișierului')), root.__zipAstept || ASTEPT); })]); }
      catch(e){ if(t >= 2) throw e; await new Promise(r => setTimeout(r, 500 * (t + 1))); }
      finally{ clearTimeout(T); }
    }
  }
  async function isZip(file){ const b = new Uint8Array(await citeste(file, 0, 4)); return b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04; }
  async function reader(file){
    const tailLen = Math.min(file.size, 65557), tail = new DataView(await citeste(file, file.size - tailLen, file.size));
    let eocd = -1; for(let i = tailLen - 22; i >= 0; i--) if(tail.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
    if(eocd < 0) throw new Error('Arhiva nu e un ZIP valid.');
    const count = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
    const cd = new DataView(await citeste(file, cdOff, cdOff + cdSize)), dec = new TextDecoder(), entries = new Map();
    let p = 0;
    for(let n = 0; n < count; n++){
      if(cd.getUint32(p, true) !== 0x02014b50) throw new Error('Arhivă deteriorată.');
      const method = cd.getUint16(p + 10, true), crc = cd.getUint32(p + 16, true), size = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), off = cd.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
      entries.set(name, {method, crc, size, off});
      p += 46 + nl + xl + cl;
    }
    async function blob(name, type){
      const e = entries.get(name); if(!e) return null;
      if(e.method !== 0) throw new Error('Fișier comprimat în arhivă (nu e un backup Taifas).');
      const h = new DataView(await citeste(file, e.off, e.off + 30));
      if(h.getUint32(0, true) !== 0x04034b50) throw new Error('Arhivă deteriorată.');
      const start = e.off + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      return file.slice(start, start + e.size, type || '');
    }
    /* lista = [{n, …}]; pune(element, octeți | null dacă fișierul e deteriorat) primește pozele pe rând, în ordinea din arhivă */
    async function bulk(lista, pune){
      const L = lista.map(x => ({x, e:entries.get(x.n)})).filter(o => o.e).sort((p, q) => p.e.off - q.e.off);
      for(let i = 0; i < L.length;){
        const from = L[i].e.off, full = o => o.e.off + 30 + 3 * o.x.n.length + 64 + o.e.size; let j = i + 1, to = full(L[i]);
        while(j < L.length && full(L[j]) - from <= BUCATA && L[j].e.off - to < 1048576) to = Math.max(to, full(L[j++]));
        const buf = await citeste(file, from, Math.min(file.size, to));
        for(; i < j; i++){
          const {x, e} = L[i]; if(e.method !== 0) throw new Error('Fișier comprimat în arhivă (nu e un backup Taifas).');
          const at = e.off - from, h = new DataView(buf, at, 30); if(h.getUint32(0, true) !== 0x04034b50) throw new Error('Arhivă deteriorată.');
          const s = 30 + h.getUint16(26, true) + h.getUint16(28, true), bytes = at + s + e.size <= buf.byteLength ? new Uint8Array(buf, at + s, e.size) : new Uint8Array(await citeste(file, e.off + s, e.off + s + e.size));
          await pune(x, bytes.length === e.size && crc32(bytes) === e.crc ? bytes : null);
        }
      }
    }
    return {names:[...entries.keys()], bulk, has:n => entries.has(n), size:n => entries.get(n)?.size || 0, blob, async text(n){ const b = await blob(n); return b ? new TextDecoder().decode(await citeste(b, 0, b.size)) : null; },
      async verify(n){ const e = entries.get(n), b = await blob(n); return !!b && crc32(new Uint8Array(await b.arrayBuffer())) === e.crc; }};
  }
  const api = {writer, reader, isZip, crc32};
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaifasZip = api;
})(typeof window !== 'undefined' ? window : globalThis);
