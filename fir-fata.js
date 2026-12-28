/* Taifas — firul separat al modelelor din telefon (17.33): fața, amprenta ArcFace, poziția, silueta, vârsta, mărirea.
   Aceleași modele, praguri și pași ca în app-fidelitate.js / app-editor.js / app-apel.js (calea de rezervă, pe firul ecranului);
   dacă schimbi ceva acolo, schimbă și aici: tests/e2e_fir.py compară rezultatele celor două căi. */
'use strict';
const FA = 'vendor/face-api/', ARC_DIR = 'vendor/arc/', ORT_DIR = 'vendor/ort/', here = p => new URL(p, self.location.href).href;
let ready = null, F = null, be = '', segP = null, poseP = null, srP = null, arcP = null;
function start(order){
  return ready = ready || (async () => {
    importScripts(here(FA + 'face-api.js')); F = self.faceapi;
    const none = class {}, cv = () => new OffscreenCanvas(1, 1);
    F.env.setEnv({Canvas:OffscreenCanvas, CanvasRenderingContext2D:OffscreenCanvasRenderingContext2D, Image:none, ImageData, Video:none, createCanvasElement:cv, createImageElement:() => { throw new Error('fără imagini aici'); }, createVideoElement:() => { throw new Error('fără video aici'); }, fetch:(u, o) => fetch(here(u), o), readFile:() => { throw new Error('fără fișiere aici'); }});
    try{ F.tf.setWasmPaths(here(FA)); }catch(e){ console.warn(e); }
    for(const x of order) try{ if(await F.tf.setBackend(x)){ await F.tf.ready(); be = x; break; } }catch(e){ console.warn(x, e); }
    if(!be) throw new Error('niciun motor de calcul disponibil');
    await Promise.all(['tinyFaceDetector', 'faceLandmark68Net', 'faceRecognitionNet'].map(n => F.nets[n].loadFromUri(FA + 'model')));
    return {be};
  })();
}
const net = async n => { if(!F.nets[n].isLoaded) await F.nets[n].loadFromUri(FA + 'model'); };
const seg = () => segP = segP || F.tf.loadGraphModel(here('vendor/seg/selfie.json')).catch(e => { segP = null; throw e; });
const pose = () => poseP = poseP || F.tf.loadGraphModel(here('vendor/pose/movenet-lightning.json')).catch(e => { poseP = null; throw e; });
const sr = () => srP = srP || F.tf.loadLayersModel(here('vendor/sr/x2/model.json')).catch(e => { srP = null; throw e; });
async function canvasOf(blob, flip){
  const bm = await createImageBitmap(blob), cv = new OffscreenCanvas(bm.width, bm.height), g = cv.getContext('2d', {willReadFrequently:true});
  if(flip){ g.translate(cv.width, 0); g.scale(-1, 1); } g.drawImage(bm, 0, 0); bm.close(); return cv;
}
/* ArcFace */
async function parts(base, P){
  const bufs = await Promise.all(Array.from({length:P.n}, async (_, i) => { const r = await fetch(here(base + '.' + i)); if(!r.ok) throw new Error(base.split('/').pop() + '.' + i + ' lipsește (' + r.status + ')'); return new Uint8Array(await r.arrayBuffer()); }));
  const out = new Uint8Array(bufs.reduce((a, b) => a + b.length, 0)); let o = 0; for(const b of bufs){ out.set(b, o); o += b.length; }
  if(out.length !== P.size){
    try{ for(const k of await caches.keys()) if(/^taifas-modele-/.test(k)){ const c = await caches.open(k); for(let i = 0; i < P.n; i++) await c.delete(here(base + '.' + i)); } }catch(e){ console.warn(e); }
    throw new Error(base.split('/').pop() + ': ' + out.length + ' octeți în loc de ' + P.size + ' (o bucată lipsește sau e veche)');
  }
  return out;
}
const arc = P => arcP = arcP || (async () => {
  const t0 = performance.now(); if(!self.ort) importScripts(here(ORT_DIR + 'ort.wasm.min.js'));
  ort.env.wasm.wasmPaths = here(ORT_DIR); ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
  const [wasm, model] = await Promise.all([parts(ORT_DIR + 'ort-wasm-simd-threaded.wasm', P.wasm), parts(ARC_DIR + 'w600k_mbf.onnx', P.onnx)]);
  ort.env.wasm.wasmBinary = wasm.buffer;
  const ses = await ort.InferenceSession.create(model, {executionProviders:['wasm'], graphOptimizationLevel:'all'}); ses.ms = Math.round(performance.now() - t0); return ses;
})();
const ARC_T = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
function arc5(lm){ const m = (a, b) => { let x = 0, y = 0; for(let i = a; i <= b; i++){ x += lm[i][0]; y += lm[i][1]; } return [x / (b - a + 1), y / (b - a + 1)]; }; return [m(36, 41), m(42, 47), lm[30], lm[48], lm[54]]; }
function simT(src, dst){
  const n = src.length; let mx = 0, my = 0, ux = 0, uy = 0;
  for(let i = 0; i < n; i++){ mx += src[i][0]; my += src[i][1]; ux += dst[i][0]; uy += dst[i][1]; } mx /= n; my /= n; ux /= n; uy /= n;
  let A = 0, B = 0, D = 0;
  for(let i = 0; i < n; i++){ const px = src[i][0] - mx, py = src[i][1] - my, qx = dst[i][0] - ux, qy = dst[i][1] - uy; A += px * qx + py * qy; B += px * qy - py * qx; D += px * px + py * py; }
  const a = A / (D || 1), b = B / (D || 1); return {a, b, tx:ux - (a * mx - b * my), ty:uy - (b * mx + a * my)};
}
async function arcEmb(im, lm){
  const ses = await arcP, t = simT(arc5(lm), ARC_T), cv = new OffscreenCanvas(112, 112), g = cv.getContext('2d', {willReadFrequently:true});
  g.fillStyle = '#000'; g.fillRect(0, 0, 112, 112); g.imageSmoothingQuality = 'high'; g.setTransform(t.a, t.b, -t.b, t.a, t.tx, t.ty); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, 112, 112).data, N = 112 * 112, x = new Float32Array(3 * N);
  for(let i = 0; i < N; i++){ x[i] = (px[i * 4] - 127.5) / 127.5; x[N + i] = (px[i * 4 + 1] - 127.5) / 127.5; x[2 * N + i] = (px[i * 4 + 2] - 127.5) / 127.5; }
  const out = await ses.run({[ses.inputNames[0]]:new ort.Tensor('float32', x, [1, 3, 112, 112])}), e = out[ses.outputNames[0]].data;
  let n = 0; for(const v of e) n += v * v; n = Math.sqrt(n) || 1;
  return Array.from(e, v => Math.round(v / n * 1e4) / 1e4);
}
async function faces({blob, arc:useArc}){
  const im = await canvasOf(blob), area = im.width * im.height, big = () => F.nets.ssdMobilenetv1.isLoaded, ssd = () => F.detectAllFaces(im, new F.SsdMobilenetv1Options({minConfidence:.35})).withFaceLandmarks().withFaceDescriptors();
  let r = await F.detectAllFaces(im, new F.TinyFaceDetectorOptions({inputSize:608, scoreThreshold:.4})).withFaceLandmarks().withFaceDescriptors();
  if(r.length && useArc && Math.max(...r.map(x => x.detection.box.area)) / area < .06){
    if(!big()) return {need:'ssd'};
    const r2 = await ssd(), iou = (a, b) => { const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.width, b.x + b.width), y2 = Math.min(a.y + a.height, b.y + b.height), i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a.area + b.area - i || 1); };
    for(const y of r2) if(!r.some(x => iou(x.detection.box, y.detection.box) > .3)) r.push(y);
  }
  if(!r.length){ if(!big()) return {need:'ssd'}; r = await ssd(); }
  const B = x => x.detection.box, out = r.map(x => ({d:Array.from(x.descriptor), a:B(x).area / area, box:{x:B(x).x, y:B(x).y, w:B(x).width, h:B(x).height}, W:im.width, H:im.height,
    lm:x.landmarks && x.landmarks.positions ? x.landmarks.positions.map(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]) : null}));
  let arcErr = '';
  if(out.length && useArc) try{ for(const f of out){ if(!f.lm) throw new Error('fără puncte'); f.fa = f.d; f.d = await arcEmb(im, f.lm); f.j = 'a'; } }
  catch(e){ for(const f of out){ if(f.fa){ f.d = f.fa; delete f.fa; } delete f.j; } arcErr = String(e && e.message || e).slice(0, 100); }
  return {out, arcErr};
}
const OPS = {
  start:m => start(m.order),
  load:async m => { for(const n of m.names) await (n === 'ssd' ? net('ssdMobilenetv1') : n === 'age' ? net('ageGenderNet') : n === 'seg' ? seg() : n === 'pose' ? pose() : sr()); return true; },
  arc:async m => ({ms:(await arc(m.parts)).ms}),
  face:faces,
  async seg({bm}){
    const {tf} = F, m = await seg(), cv = new OffscreenCanvas(bm.width, bm.height); cv.getContext('2d', {willReadFrequently:true}).drawImage(bm, 0, 0); bm.close();
    const y = tf.tidy(() => { let o = m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(cv), [256, 256]).toFloat().div(255).expandDims(0)); if(Array.isArray(o)) o = o[0]; return o.reshape([256 * 256]); });
    const a = await y.data(); y.dispose(); let mn = Infinity, mx = -Infinity; for(const x of a){ if(x < mn) mn = x; if(x > mx) mx = x; }
    if(mn < -.05 || mx > 1.05) for(let i = 0; i < a.length; i++) a[i] = 1 / (1 + Math.exp(-a[i]));
    return a;
  },
  async pose({px}){   // 384×384, pregătită pe firul ecranului (exact aceiași pixeli)
    const {tf} = F, m = await pose(), kp = tf.tidy(() => m.execute(tf.image.resizeBilinear(tf.browser.fromPixels(px), [192, 192]).toInt().expandDims(0)));
    const a = (await kp.array())[0][0]; kp.dispose(); return a;
  },
  async age({blob, flip, big}){
    const im = await canvasOf(blob, flip); await net('ageGenderNet'); if(big) await net('ssdMobilenetv1');
    const r = await F.detectSingleFace(im, big ? new F.SsdMobilenetv1Options({minConfidence:.35}) : new F.TinyFaceDetectorOptions({inputSize:608, scoreThreshold:.4})).withAgeAndGender(); return r ? r.age : null;
  },
  async ageFace({px}){ await net('ageGenderNet'); const cv = new OffscreenCanvas(px.width, px.height); cv.getContext('2d', {willReadFrequently:true}).putImageData(px, 0, 0); const r = await F.nets.ageGenderNet.predictAgeAndGender(cv); return r && Number.isFinite(r.age) ? r.age : null; },
  async sr({px}){ const {tf} = F, m = await sr(), t = tf.tidy(() => m.predict(tf.browser.fromPixels(px).toFloat().expandDims(0)).squeeze().clipByValue(0, 255).toInt()); try{ return await tf.browser.toPixels(t); } finally { t.dispose(); } }
};
self.onmessage = async e => {
  const {id, op, data} = e.data;
  try{ if(op !== 'start') await ready; const v = await OPS[op](data || {}); self.postMessage({id, v}, v && v.buffer instanceof ArrayBuffer ? [v.buffer] : []); }
  catch(x){ self.postMessage({id, err:String(x && x.message || x).slice(0, 200)}); }
};
