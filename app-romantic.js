/* 17.72 • Portrete în conversația privată.
   Se păstrează chei de scenă, fără textul brut al discuției. O variantă nouă
   se construiește din aceleași chei, cu reperele actuale ale personajului. */
const ROM_WEAR = {
  set:['Lenjerie', /\b(?:lenjeri\w*\b(?! de pat)|desu(?:uri\w*|ul)?|sutien\w*|chilot\w*|underwear|lingerie|bra|briefs|bralette|panties)\b/, 'opaque full-coverage matching lingerie set, lined full-cup bra and high-waisted briefs'],
  gown:['Cămașă de noapte', /\b(?:camasa (?:ta )?de noapte|nightgown|nightdress|neglijeu\w*)\b/, 'opaque knee-length satin nightgown with a lined bodice'],
  robe:['Halat', /\b(?:halat\w*|bathrobe|robe)\b/, 'opaque bathrobe securely closed and tied at the waist'],
  sheet:['Sub cearșaf', /\b(?:cearsaf\w*|asternut\w*|under the sheets)\b/, 'opaque sleep camisole and shorts, tucked under a thick sheet up to the underarms'],
  pj:['Pijama', /\b(?:pijama\w*|p[ay]jamas?)\b/, 'opaque two-piece pajamas, buttoned shirt and loose trousers'],
  body:['Body', /\b(?:un body|in body|body opac|bodysuit)\b/, 'opaque, fully lined bodysuit with full coverage'],
  dress:['Rochie', /\b(?:rochi\w*|dress)\b/, 'opaque midi dress'],
  tracksuit:['Trening', /\b(?:trening\w*|tracksuit)\b/, 'two-piece tracksuit'],
  tee:['Tricou', /\b(?:tricou\w*|t[ -]?shirt|tee)\b/, 'opaque T-shirt'],
  blouse:['Bluză', /\b(?:bluz\w*|blouse)\b/, 'opaque blouse'],
  sweater:['Pulover', /\b(?:pulover\w*|sweater|jumper)\b/, 'knitted sweater'],
  hoodie:['Hanorac', /\b(?:hanorac\w*|hoodie)\b/, 'hoodie'],
  cardigan:['Cardigan', /\bcardigan\w*\b/, 'buttoned cardigan'],
  shirt:['Cămașă lejeră', /\b(?:camas\w*|(?:buttoned )?(?<!t-)(?<!t )shirt)\b/, 'opaque loose buttoned cotton shirt']
};
const ROM_ROOM = {
  bed:[/\b(?:pat|patului|patul|bed)\b/, 'on the bed in the bedroom'],
  sofa:[/\b(?:canapea\w*|sofa|couch)\b/, 'on the sofa in the living room'],
  chair:[/\b(?:fotoliu\w*|armchair)\b/, 'in an armchair'],
  glass:[/\b(?:geam\w*|fereastr\w*|window)\b/, 'by the window'],
  bath:[/\b(?:baie|bathroom|dus|shower)\b/, 'in the bathroom'],
  living:[/\b(?:living|sufragerie)\b/, 'in the living room'],
  kitchen:[/\b(?:bucatarie|kitchen)\b/, 'in the kitchen'],
  bedroom:[/\b(?:dormitor\w*|bedroom)\b/, 'in the bedroom']
};
const ROM_LIGHT = {
  dawn:[/\b(?:dimineata|rasarit|morning|sunrise)\b/, 'soft early morning light'],
  candle:[/\b(?:lumanari\w*|candle\w*)\b/, 'soft candlelight and gentle fill on the face'],
  lamp:[/\b(?:veioz\w*|lampa|lamp|seara|noapte|night|evening)\b/, 'warm lamplight, face gently lit'],
  dusk:[/\b(?:apus|sunset|amurg)\b/, 'soft amber sunset light'],
  day:[/\b(?:ziua|daylight|naturala|natural light)\b/, 'diffuse daylight']
};
const ROM_BOTTOM = {jeans:[/\b(?:blug\w*|jeans)\b/], skirt:[/\b(?:fust\w*|skirt)\b/], leggings:[/\b(?:colant\w*|leggings)\b/], shorts:[/\b(?:pantaloni\w* scurti|sorturi|shorts)\b/], trousers:[/\b(?:pantalon\w*|trousers|pants)\b/]};
const ROM_COLOR = {gray:[/\b(?:gri|gr[ea]y)\b/], turquoise:[/\b(?:turcoaz|turquoise)\b/], beige:[/\b(?:bej|beige)\b/], yellow:[/\b(?:galben\w*|yellow)\b/], brown:[/\b(?:maro|brown)\b/], navy:[/\b(?:bleumarin|navy)\b/],black:[/\b(?:negr\w*|neagr\w*|black)\b/], white:[/\b(?:alb(?:a|e|i|ul|ele)?|white)\b/], red:[/\b(?:rosu|rosie|rosii|red)\b/], burgundy:[/\b(?:visini\w*|bordo|burgundy)\b/], pink:[/\b(?:roz|pink)\b/], blue:[/\b(?:albastr\w*|blue)\b/], green:[/\b(?:verd[eiz]\w*|green)\b/], purple:[/\b(?:mov|violet|purple)\b/]};
const romNorm = s => wearNorm(s).toLowerCase().replace(/\s+/g,' ').trim();
const romPick = (map, list, idx=0) => {
  for(const s of list){
    let best = '', at = -1;
    for(const [k,v] of Object.entries(map)){
      const i = s.search(v[idx]);
      if(i > at && !/\b(?:fara|nu|nici|without|not|no) (?:in |o |un )?$/.test(s.slice(0,i))){ best = k; at = i; }
    }
    if(best) return best;
  }
  return '';
};
const ROM_DIRECT = /\b(?:boudoir|intim[ae]?|romantic[ae]?|senzual[ae]?|dupa dus|sub cearsaf\w*|de noapte|doar pentru (?:noi|mine))\b/;
const ROM_STOP = /\b(?:nu (?:mai )?(?:vreau|trimite|imi trimite|face|pot|doresc)|nu[- ]mi (?:mai )?trimite|fara poze|nu acum|m-am razgandit|mai bine nu|prefer sa nu|stop|no photos?|do not send)\b/;
const romWear = s => romPick(ROM_WEAR,[s.replace(/\b(?:pantaloni\w* de pijama|pajama pants)\b/g,'trousers')],1);
const photoComment=s=>/\b(?:poza (?:aia|aceea|ta|trecuta|de ieri)|pozele tale|ultima (?:poza|fotografie)|imi place (?:mult )?poza|ce (?:frumoasa|draguta|superba) (?:e |este )?(?:poza|fotografia)|mersi (?:de|pentru) poza|multumesc (?:de|pentru) poza)\b/.test(s) && !/\b(?:trimite|alta poza|inca o|mai vreau|mai faci)\b/.test(s);
const romSpecial = s => ['set','body','gown'].includes(romWear(s)) || ROM_DIRECT.test(s);
const ROM_ASK = /\b(?:te vad|poza|poze|foto|fotograf\w*|selfie|pictures?|photos?|arata[- ]mi(?: cum)?|show me)\b/;
const romNoPhoto = s => ROM_STOP.test(s) || /\b(?:nu vreau sa|nu trimit|nu ma simt|nu sunt pregatit\w*|nu am chef|nu sunt de acord|nu astazi|nu e momentul|nu as vrea|n-as vrea|lasa pe alta data|not now|i don.t want)\b/.test(s);
const romUnsafe = s => exposureMode(s)!=='clothed' || /\b(?:transparent\w*|see.through|sheer|goala|dezbrac\w*)\b/.test(romNorm(s));
const romLocal = message => Object.assign(new Error(message), {photoKind:'local'});
const ROM_COVER = 'Pentru o fotografie romantică, alege lenjerie opacă, o cămașă de noapte sau un halat închis.';
function romIntent(c, ch, exclude, base=null, proposal=null){
  const list = [];
  for(let i=ch.msgs.length-1; i>=0 && list.length<9; i--){
    const m=ch.msgs[i]; if(m===exclude || m.pendingImg) continue;
    if(m.img || m.err || m.role==='sys') break;
    if(m.text && ['user','ai'].includes(m.role)) list.push(m);
  }
  const i=list.findIndex(m=>m.role==='user');
  if(i<0) return null;
  const ask=romNorm(list[i].text);
  if(!proposal && (!ROM_ASK.test(ask) || photoComment(ask))) return null;
  const answer=list.slice(0,i).map(wardSaid);
  const recent=list.slice(i+1,i+5).map(wardSaid);
  const current=proposal || wardrobeOf(ch,exclude);
  const own=proposal ? '' : romWear(ask);
  const generic=!own && !/\b(?:imbracat\w*|blugi|fusta|portret|doar fata|normal\w*|obisnuit\w*|fara lenjerie|no lingerie|fully clothed)\b/.test(ask);
  if(!proposal && !romSpecial(ask) && !(generic && privateWear(current))) return null;
  if(romNoPhoto(ask) || answer.some(romNoPhoto)) return {stop:true};
  if(romUnsafe(ask)) return {blocked:true};
  if(!proposal && /\b(?:impreuna|amando\w*|ambele|cu mine|cu noi|cu voi|together|couple)\b/.test(ask)) return {multiple:true};
  const said=lastSaid(ch), note=said?.id && ch.nextShot?.mid===said.id ? romNorm(ch.nextShot.t) : '';
  const wear=own || (!proposal && ask.includes('dupa dus')?'robe':'') || base?.wear || current?.wear || romWear(note) || 'gown';
  const keep=[base,current].find(w=>w?.wear===wear);
  const pieces=proposal ? proposal : wardrobeParts(ask,wear,keep);
  const hour=charNow(c).getHours();
  const frame=frameFresh(ch);
  const anchor=[...answer,romNorm(frame?.loc),romNorm(frame?.pos)];
  const ctx=proposal ? [...anchor,...recent,note] : [ask,...anchor,note,...recent,romNorm(ch.scene),romNorm(ch.where?.room)];
  const room=wear==='sheet'?'bed':romPick(ROM_ROOM,ctx) || base?.room || 'bedroom';
  const keepPose=base?.room===room ? base.pose : '';
  const position=ctx.find(s=>/\b(?:asezat\w*|sezand|stau jos|sitting|seated|in picioare|standing|intins\w*|culcat\w*|lying|reclining)\b/.test(s)) || '';
  const pose=wear==='sheet'?'lying':/\b(?:standing|in picioare)\b/.test(position)?'standing':
    /\b(?:intins\w*|culcat\w*|lying|reclining)\b/.test(position)?'lying':
    position?'sitting':keepPose || (['bed','sofa','chair'].includes(room)?'sitting':'standing');
  const cam=[proposal?'':ask,...answer,note].find(s=>/oglinda|mirror|selfie|din ochii/.test(s)) || '';
  const vibe=ctx.find(s=>/timid|sfios|rusin|jucaus|playful|shy|zamb|smil|serios|serioasa/.test(s)) || '';
  return {wear, room, pose, light:romPick(ROM_LIGHT,ctx.map(s=>s.replace(/(?:camasa (?:ta )?de noapte|nightgown)/g,''))) || base?.light || (hour>=6 && hour<18 ? 'day':'lamp'),
    color:pieces.color, lace:pieces.lace, skirt:pieces.skirt, bottom:pieces.bottom, bottomColor:pieces.bottomColor, satin:pieces.satin,
    wet:/dupa dus|parul umed|wet hair/.test(ask) || !!base?.wet, wide:/corp(?:ul)? intreg|din cap pana|full.body|head to toe/.test(ask) || !!base?.wide,
    cam:/oglinda|mirror/.test(cam)?'mirror':/selfie/.test(cam)?'selfie':/din ochii/.test(cam)?'pov':base?.cam || 'normal',
    mood:/timid|sfios|rusin|shy/.test(vibe)?'shy':/jucaus|playful/.test(vibe)?'playful':/serios|serioasa/.test(vibe)?'calm':vibe?'warm':base?.mood || 'warm'};
}

function romEdit(c,m,edit){
  if(edit.body || romUnsafe(edit.ro)) throw romLocal('Pentru acest portret se păstrează corpul din profil și o ținută opacă.');
  const p=romIntent(c,{msgs:[{role:'user',text:'Fotografie romantică. '+edit.ro}]},null,m.romScene);
  if(!p || JSON.stringify(p)===JSON.stringify(m.romScene)) throw romLocal('Precizează ce modifici, de exemplu „halat albastru, pe canapea, la apus”.');
  return p;
}
function romScene(p){
  if(p.blocked) throw romLocal(ROM_COVER);
  if(p.multiple) throw romLocal('Alege un cadru doar cu personajul, în conversația individuală.');
  if(p.stop) throw Object.assign(new DOMException('Oprit','AbortError'),{cancelFrame:true});
  for(const [map,k] of [[ROM_WEAR,p.wear],[ROM_ROOM,p.room],[ROM_LIGHT,p.light]]){
    if(!Object.hasOwn(map,k)) throw romLocal('Alege din nou scena din meniul de fotografii.');
  }
  const wear=wardrobeText(p);
  const mood=({shy:'shy half-smile',playful:'playful smile',calm:'quiet thoughtful expression',warm:'warm, tender gaze'})[p.mood] || 'soft smile';
  const cam=({mirror:'mirror selfie',selfie:'direct selfie',pov:'eye level point of view',normal:'eye level photo'})[p.cam] || 'eye level photo';
  const pose=['standing','sitting','lying'].includes(p.pose)?p.pose:'standing';
  let place=ROM_ROOM[p.room][1];
  if(pose==='standing') place=place.replace(/^(?:on|in) (the bed|the sofa|an armchair)/,'beside $1');
  if(pose==='lying' && !['bed','sofa','chair'].includes(p.room)) place='on a daybed '+place;
  const shot=[cam, p.wide?'full body':'head to thighs', (pose==='lying'?'reclining on cushions':pose)+' '+place,
    mood, p.wet?'slightly damp hair after a shower':'', ROM_LIGHT[p.light][1]].filter(Boolean).join(', ');
  return {shot,wear,where:{room:({bed:'bedroom',sofa:'living room',living:'living room',bath:'bathroom',chair:'living room',glass:'bedroom'})[p.room] || p.room,
    place:'home',position:place,posture:pose,light:ROM_LIGHT[p.light][1],outfit:wear,outfitSaid:true,ts:Date.now()}};
}
const romAdult = c => !!(c && c.photo && !duoOn(c) && clearlyAdultCharacter(c) && intimOk(c) && (c.stil || 'photo')==='photo');
const romLimit = c => Math.min(FACE_STRICT,idMax(c));
const romStamp = c => JSON.stringify([c.id,c.photo,c.photoFull,c.chatBodyPortrait,bodyVer(c),c.age,c.photoAgeManual,c.bodyOwn]);
function romPrompt(c,p,scene){
  const id=c.faceBox?.k===c.photo?c.faceBox:null, W=personWords(c,id), levels=bodyKnown(c,id);
  const age=Number(c.photoAgeManual) || parseInt(c.age,10) || requestAge(c,id);
  const features=BODY_KEYS.filter(k=>k!=='bust' || W.noun!=='man').map(k=>k==='bust' && BUST_SCALE[levels[k]]?'a '+BUST_SCALE[levels[k]]+' bust':PHYS[k].w[levels[k]]).filter(Boolean);
  return [
    'A single adult '+W.noun+(age>=18?' aged '+age:'')+', the exact person in image 1. Preserve facial geometry, eyes, nose, lips, hairline, hair color and texture, skin tone, natural age lines and eyewear.',
    'Use image 2 only for body proportions, including shoulder width relative to the head, waist, hips and limbs. Match the original chest volume and projection relative to the ribcage in either direction. Keep the natural build and posture-dependent drape.',
    features.length?'Profile proportions: '+features.join(', ')+'.':'',
    'Wardrobe: '+scene.wear+'. These replace the reference clothes. Keep chest, pelvis and buttocks fully covered in opaque fabric. Natural fit, unpadded and uncompressed.',
    'Scene: '+scene.shot+'. A private, affectionate, relaxed moment. Entire head in frame with space above the hair and the face clearly visible.',
    cameraWords(scene.shot,{k:p.wide?'full':'mid'},{pov:p.cam==='pov'},W,''), REQUEST_STYLE
  ].filter(Boolean).join(' ');
}
// Nu tratăm „hidden”, o comparație absentă sau o eroare de evaluator ca potrivire.
function romVerdict(c,a,fd){
  if(!a || a.verdict!=='ok' || a.people!==1 || !(a.age>=18 && a.age<=120) || !a.rom?.covered) return 'nu s-a confirmat un singur adult îmbrăcat, fără defecte de anatomie';
  if(!Number.isFinite(fd) || fd<0 || fd>romLimit(c) || !a.rom.clear) return 'fața nu se vede clar sau nu seamănă suficient cu profilul';
  if(!a.rom.worn) return 'ținuta din imagine nu corespunde cererii';
  if(!a.rom.look) return 'trăsăturile nu au putut fi confirmate';
  if(!a.rom.frame) return 'încadrarea sau poziția diferă de scena cerută';
  if(a.px.length || a.soft.length) return [...a.px,...a.soft].join(', ');
  const measured=bodyKnown(c), own=bodyOwnOf(c);
  for(const k of BODY_KEYS){
    if(k==='bust' && personWords(c).noun==='man') continue;
    const match=a.rom.matches[k], lvl=own[k] || measured[k];
    if(match==='different' || a.cmp[k]) return 'proporțiile diferă de reper în zona „'+PHYS[k].ro+'”';
    if(match!=='same' && (k!=='hips' || match!=='hidden')) return 'nu s-a putut compara zona „'+PHYS[k].ro+'”';
    if(lvl && (own[k] || k==='bust') && match==='same' && a.m[k]!==lvl) return 'mărimea din profil nu se confirmă pentru „'+PHYS[k].ro+'”';
  }
  return '';
}
async function romRender(c,scene,p,signal){
  if(!romAdult(c)) throw romLocal('Fotografiile romantice cer un profil foto individual, cu vârsta adultă confirmată.');
  if(!aiReady()) throw romLocal('Pentru comparația cu profilul, configurează cheia evaluatorului AI în Setări.');
  if(S.imgCheck==='off' || S.anatomyGuard==='off') throw romLocal('Verificarea foto este dezactivată. Aceste portrete cer verificarea identității și a anatomiei.');
  if(!rwFor()) throw romLocal('Verifică cheia Runware și bugetul zilnic în Setări.');
  const stamp=romStamp(c);
  const check=()=>{
    if(signal.aborted) throw signal.reason || new DOMException('Oprit','AbortError');
    if(stamp!==romStamp(c) || !romAdult(c)) throw romLocal('Profilul s-a schimbat. Cere din nou fotografia.');
  };
  pstage(signal,'Verific vârsta și reperele din profil',24);
  const age=await ageLook(c);
  if(!age || age.young || !(age.a>=18 || age.ta>=18)) throw romLocal('Nu am putut confirma vârsta adultă în portret. Verifică diagnosticul din profil.');
  check();
  await physRefOf(c,signal);
  check();
  const {shot,wear}=scene, opt={chatIdentity:true,sceneWardrobe:true,requestedExposure:'clothed',posture:scene.where.posture,usePortraitBody:chatBodyKey(c)===c.photo};
  opt.chatBodyRef=await selectChatBodyReference(c,shot,opt);
  const ref=opt.chatBodyRef;
  const missing='Adaugă în profil un reper clar de corp, cu trunchiul și șoldurile vizibile.';
  if(!ref?.b) throw romLocal(missing);
  if(ref.k===c.photo && (!physRefOk(c) || !['hips','full'].includes(c.physRef.seen)) && !(await chatBodyInputCheck(c,ref)).body) throw romLocal(missing);
  if(p.wide && !(ref.k===c.photo && physRefOk(c) && c.physRef.seen==='full') && !(await chatBodyInputCheck(c,ref)).full) throw romLocal('Pentru acest cadru adaugă un reper din cap până în picioare.');
  if(ref.k!==c.photo && !(physRefOk(c) && ref.k===c.photoFull && c.physRef.sec?.build) && !(await chatBodyInputCheck(c,ref)).body) throw romLocal(missing);
  const look=await guardLook(c,shot), body=await bodyRefFor(c,shot,opt);
  if(!look?.img || !body?.blob) throw romLocal(missing);
  const head=await sceneFace(look.img,c.photo+'|rom',c.photo);
  if(!head) throw romLocal('Lipsește reperul feței.');
  const prompt=romPrompt(c,p,scene), ph=physCheck(c,{k:p.wide?'full':'mid'},shot,false) || {v:{},props:{}};
  Object.assign(ph.props,{wear,garm:true,rom:true,age:ph.props.age || {at:parseInt(c.age,10) || age.a || age.ta,tol:10}});
  check();
  const blob=S.photoModel==='flux3'?await f3Image(prompt,[head,body.blob],S.wkSize,signal):
    await genImage(prompt,head,signal,body.blob,{model:S.wkChat || 'ancorat',px1:1024,px2:1024,force:{two:true},why:'chat'});
  addUsage(c.id,imgPrice(),'img',null,'poze');
  check();
  pstage(signal,'Compar fața, proporțiile și ținuta',96);
  let a,fd;
  try{
    [a,fd]=await Promise.all([anatomyAudit(blob,shot,1,signal,c.id,ph,body.blob,null,look),guardFace(c,{blob},shot)]);
  }catch(e){
    if(e.name==='AbortError') throw e;
    throw romLocal('Poza nu a fost afișată. '+(e.refusal?'Evaluatorul a refuzat verificarea.':'Verificarea foto nu a fost disponibilă.'));
  }
  check();
  const issue=romVerdict(c,a,fd);
  if(issue) throw romLocal('Poza nu a fost afișată. '+upFirst(issue)+'.');
  return {blob,prompt,fd,chatBodyRef:ref,garm:a.garm,anatomyLog:[{verdict:a.verdict,fd,m:a.m,ref:ph.v,cmp:a.cmp,age:a.age,ageRef:ph.props.age.at}]};
}

// 17.72 • Reconstituim ținuta din fir, inclusiv după ștergerea sau schimbarea unei replici.
const privateWear=w=>['set','body','gown'].includes(w?.wear);
const ROM_TOP=['tee','blouse','shirt','sweater','hoodie','cardigan'];
function wardrobeParts(s,wear,keep){
  const pair=ROM_TOP.includes(wear);
  const bottom=pair && romPick(ROM_BOTTOM,[s]) || '';
  const at=bottom?s.search(ROM_BOTTOM[bottom][0]):-1;
  const topAt=s.search(ROM_WEAR[wear][1]);
  const reversed=topAt>at && at>=0;
  const splitAt=(start,end)=>{
    const sep=[...s.slice(start,end).matchAll(/,\s*|\s+(?:si|and|with|cu)\s+/g)].pop();
    return sep?start+sep.index+sep[0].length:end;
  };
  const split=at<0?-1:reversed?splitAt(at,topAt):splitAt(Math.max(topAt,0),at);
  const piece=x=>x.split(/\s+(?:with|si|and|cu)\s+|,/)[0];
  const upper=piece(at<0?s:reversed?s.slice(split):s.slice(0,split));
  const lower=piece(at<0?'':reversed?s.slice(0,split):s.slice(split));
  return {wear,color:romPick(ROM_COLOR,[upper]) || keep?.color || '',
    bottom:bottom || keep?.bottom || '',bottomColor:romPick(ROM_COLOR,[lower]) || (!bottom || bottom===keep?.bottom ? keep?.bottomColor : '') || '',
    lace:!s.includes('fara dantela') && (/dantela|lace trim/.test(s) || !!keep?.lace),
    satin:wear==='dress' && (/satin/.test(s) || !!keep?.satin),
    skirt:wear==='set' && (/fusta|skirt/.test(s) || !!keep?.skirt)};
}
function wardrobeText(w){
  const color=k=>Object.hasOwn(ROM_COLOR,k)?k:'';
  const upper=[color(w.color),w.satin?'satin':'',ROM_WEAR[w.wear][2]].filter(Boolean).join(' ');
  const lower=ROM_TOP.includes(w.wear) ? [color(w.bottomColor),Object.hasOwn(ROM_BOTTOM,w.bottom)?w.bottom:w.wear==='shirt'?'sleep shorts':'trousers'].filter(Boolean).join(' ') : '';
  return upper+(w.lace?', lace trim over opaque lining':'')+(w.skirt?', with a knee-length skirt':'')+(lower?' and '+lower:'');
}
const wardrobeReset=/\b(?:a doua zi|ziua urmatoare|alta zi|peste cateva zile|next day|next morning|schimbam scena|scena noua|a trecut o zi)\b/;
const wardSaid=m=>romNorm(stripMood(m?.text || '')).replace(/„[^”]*”|"[^"]*"|«[^»]*»/g,'');
function wardrobeOf(ch,exclude){
  const now=Date.now();
  for(let i=ch.msgs.length-1;i>=Math.max(0,ch.msgs.length-80);i--){
    const m=ch.msgs[i];
    if(m===exclude || m.err || m.pendingImg || m.guest || m.via) continue;
    if(m.ts && now-m.ts>12*36e5 || m.role==='sys') break;
    if(m.role==='ai' && m.img && !m.together && !m.people && m.who==null){
      if(m.romScene && Object.hasOwn(ROM_WEAR,m.romScene.wear)) return {...m.romScene,photo:true};
      const g=romNorm(m.garm || m.wear), key=romWear(g);
      if(key && !romUnsafe(g)) return {...wardrobeParts(g,key),photo:true};
      if(g) break;
    }
    const s=wardSaid(m);
    const lines=s.split(/[.!?;\n]|,\s*(?=dar |iar |acum )/).reverse();
    for(const line of lines){
      if(wardrobeReset.test(line) && !romWear(line)) return null;
      if(/\b(?:maine|ieri|mai tarziu|as purta|as pune|poate|daca|voi purta|o sa|vreau sa|iti place|ai vrea|sa port|nu port|n-am pe mine|nu sunt in|nu mi-am|yesterday|tomorrow|would wear)\b/.test(line)) continue;
      const hit=m.role==='ai' ? /\b(?:port|am pe mine|sunt (?:imbracata? )?in|stau in|mi-am pus|imi pun|m-am (?:imbracat|schimbat) (?:cu|in)|ma imbrac (?:cu|in)|am ramas in|raman in|wearing|i put on)\b/.exec(line) :
        /\b(?:te-ai (?:imbracat|schimbat) in|te vad (?:imbracata )?in|esti imbracata in|ai pe tine|\*te imbraci in)\b/.exec(line);
      if(hit){
        const part=line.slice(hit.index+hit[0].length).trim().split(/\b(?:tu porti|iar tu|dar tu|tu ai|si tu porti|iar el|iar ea|si maine|iar maine)\b/)[0], key=romWear(part);
        if(romUnsafe(part)) return null;
        if(key) return wardrobeParts(part,key);
        if(WEAR_RO.test(part)) return null;
      }
      if(m.role==='ai' && /\b(?:mi-am dat jos|mi-am scos|m-am schimbat|ma schimb|am scos|nu mai port|imi dau jos)\b/.test(line)) return null;
    }
    if(m.role==='ai'){
      const tag=[...String(m.text||'').matchAll(FRAME_RE)].pop();
      const f=tag?parseFrame(tag[1],m.id):m.id && ch.frame?.mid===m.id?frameFresh(ch):null;
      if(f?.out){
        const out=romNorm(f.out), key=romWear(out);
        return key && !romUnsafe(out)?wardrobeParts(out,key):null;
      }
    }
    if(wardrobeReset.test(s)) break;
  }
  return null;
}
function everydayWear(ch,exclude,request){
  if(OUTFIT_ASKED.test(wearNorm(request)) && !/aceeasi tinuta|aceleasi haine|same outfit/.test(romNorm(request))) return '';
  const w=wardrobeOf(ch,exclude);
  return w && !privateWear(w) && w.wear!=='sheet'?wearList(wardrobeText(w)):'';
}

// O propunere a personajului este valabilă numai pentru replica în care apare.
const ROM_WARM=/\b(?:te iubesc|si eu te iubesc|mi[- ](?:e|a fost) dor de tine|mi-a fost dor|mi-e dor|te sarut|te pup|te strang in brate|te tin in brate|te imbratisez|ma cuibaresc|te alint|te ador|te sarut si eu|mi-ai lipsit|imi lipsesti|te iau in brate|iti dau un sarut|iubit(?:o|ule|a mea|ul meu)|dragostea mea|sufletul meu|i love you|i miss you|kiss you|hug you)\b|😘|🥰/;
const ROM_PRIVATE=/\b(?:doar (?:noi|tu si eu)|numai noi|intre noi|singur[ai]? (?:acasa|in camera)|acasa|in dormitor|in pat|pe canapea|in sufragerie|at home|in bed|bedroom|just us)\b/;
const ROM_PAUSE=/\b(?:nu (?:mai |prea )?(?:vreau|pot|acum|sunt singur\w*|sunt acasa|te iubesc|e cazul|te sarut|azi)|fara poze|nu[- ]mi|opreste\w*|mai tarziu|lasa-ma|te rog nu|nu e momentul|nu am intimitate|la (?:munca|serviciu|birou|scoala|masa cu)|birou|sedinta|colegi\w*|lume|musafiri\w*|oaspeti\w*|copi[il]\w*|familia|parintii|minor\w*|scoala|pe strada|public\w*|autobuz|metrou|restaurant|cafenea|magazin|conduc|spital|bolnav\w*|ma doare|trist\w*|supar\w*|cearta|certam|stres\w*|plang|funeralii|at work|office|kids|not alone|not now|stop)\b/;
const ROM_REFUSE=/\b(?:nu[- ]mi (?:mai )?trimite|nu (?:imi |mai )?(?:trimite|vreau|doresc|trimit|face|facem|imi trimite)|fara|opreste)\b[^.!?]{0,40}\b(?:poze\w*|poza|foto\w*|selfie\w*|imagini\w*|intim\w*|romanti\w*)\b|\b(?:stop photos|no photos|do not send|nu mai trimite nimic)\b/;
const ROM_RESUME=/\b(?:poti (?:sa )?(?:imi |sa-mi )?trimiti|poti trimite|vreau (?:iar |din nou )?|trimite-mi |imi trimiti |as vrea )[^.!?]{0,32}\b(?:poz[ea]|fotograf\w*|selfie)\b/;
function photosPaused(ch){
  for(let i=ch.msgs.length-1;i>=0;i--){
    const m=ch.msgs[i];
    if(m.role!=='user' || m.err || !m.text || !/poz|foto|selfie|imagin|intim|romant|trimite|photo|send/i.test(m.text)) continue;
    const s=wardSaid(m);
    if(ROM_REFUSE.test(s)) return true;
    if(ROM_RESUME.test(s) && !romNoPhoto(s) && (romSpecial(s) || /iar |din nou |poti /.test(s))) return false;
  }
  return false;
}
const currentShot=(ch,m)=>m?.id && ch.nextShot?.mid===m.id ? romNorm(ch.nextShot.t) : '';
const romTagged=s=>/^romantic\s*\|/.test(s);
function romEligible(c,ch,m,opts={},target=null){
  if(ch!==chat || c!==cur || ch.dead || document.hidden || $('#vChat').hidden || ch.romAuto==='off' ||
     !['rar','des'].includes(S.spont) || target || opts.pro || opts.sched || opts.cont || opts.via || opts.tag==='apel' ||
     typeof call!=='undefined' && call || !canAutoPhoto(c) || !romAdult(c) || !rwFor() || !aiReady() ||
     S.imgCheck==='off' || S.anatomyGuard==='off' || !m || ch.msgs.at(-1)!==m || m.role!=='ai' || m.guest || m._join ||
     m.pro || m.sched || m.cont || m.err || m.img || m.cut || ch.nextVid?.mid===m.id) return false;
  const u=ch.msgs.at(-2), now=Date.now();
  if(u?.role!=='user' || !u.text || u.err || u.ts && now-u.ts>10*60e3 || m.ts && now-m.ts>10*60e3) return false;
  const user=wardSaid(u);
  if(!ROM_WARM.test(user) || ROM_ASK.test(user) || PHOTO_ASK.test(user) || photosPaused(ch)) return false;
  const b=bondOf(c);
  if(b.tension>=35 || !(b.warm>=60 && b.trust>=55)) return false;
  const recent=[];
  for(let i=ch.msgs.length-1;i>=0 && recent.length<6;i--){
    const x=ch.msgs[i];
    if(x.role==='sys' || x.ts && now-x.ts>30*60e3) break;
    if(x.guest || x.via || x.pendingImg || x.err) return false;
    const t=wardSaid(x);
    if(romNoPhoto(t) || ROM_PAUSE.test(t) || romUnsafe(t)) return false;
    if(wardrobeReset.test(t)) break;
    recent.push(x);
  }
  const last=ch.msgs.findLast(x=>x.spont || x.img);
  if(last && now-(last.ts||0)<(S.spont==='des'?10:30)*60e3) return false;
  const fr=frameFresh(ch);
  const place=fr && recent.some(x=>x.id===fr.mid)?romNorm(fr.loc):'';
  const privateScene=recent.some(x=>x!==m && (x.role==='ai' ? ROM_PRIVATE : /\b(?:doar noi|suntem singuri|numai noi|just us)\b/).test(wardSaid(x)));
  if(ROM_PAUSE.test(place) || !(privateScene || fr?.mid!==m.id && ROM_PRIVATE.test(place))) return false;
  const w=wardrobeOf(ch,m);
  return !!w && w.wear!=='sheet' && recent.some(x=>x!==m && x.role==='ai' && ROM_WARM.test(wardSaid(x)));
}
function privateTurnNote(c,ch,m,opts,target){
  if(duoOn(c) || opts.via || opts.tag==='apel') return '';
  const w=wardrobeOf(ch,m);
  let note=w && (!privateWear(w) || romAdult(c)) ? ' (Ținuta ta confirmată în această scenă este '+wardrobeText(w)+'. Păstreaz-o în replici, acțiuni și fotografii până când te schimbi efectiv. Hainele interlocutorului și planurile de mai târziu sunt separate.)' : '';
  if(!romEligible(c,ch,m,opts,target)) return note;
  return note+' (Poți lua inițiativa numai dacă momentul e privat, tandru și reciproc. Decide în stilul tău dacă un portret ar adăuga ceva acum. De cele mai multe ori ajunge un gest sau câteva cuvinte. Dacă alegi fotografia, păstrează ținuta și locul, fără promisiuni, adaugă la sfârșit [poză: romantic | descriere scurtă în engleză a poziției, luminii și expresiei]. Dacă simți ezitare, te limitezi la dialog.)';
}
function romAutoPlan(c,ch,m,opts={},target=null){
  const tag=currentShot(ch,m);
  if(!romTagged(tag) || !romEligible(c,ch,m,opts,target) || romUnsafe(tag) || !ROM_WARM.test(wardSaid(m)) ||
     /\b(?:couple|together|two people|another person|group|child\w*)\b/.test(tag)) return null;
  const known=wardrobeOf(ch,m), now=wardrobeOf(ch);
  if(!now || now.wear!==known.wear || romWear(tag) && romWear(tag)!==known.wear ||
    ['color','bottom','bottomColor'].some(k=>now[k] && known[k] && now[k]!==known[k])) return null;
  const p=romIntent(c,ch,null,null,known);
  return p?.wear?p:null;
}
// Nu lăsăm o propunere privată respinsă să intre în loteria pozelor obișnuite.
function privateMoment(ch,m){
  const tag=currentShot(ch,m), w=wardrobeOf(ch);
  return !!(romTagged(tag) || romSpecial(tag) || romUnsafe(tag) || WEAR_SKIP.test(tag) ||
    photoComment(wardSaid(ch.msgs.at(-2))) || privateWear(w) || ['robe','sheet','pj'].includes(w?.wear) || romSpecial(wardSaid(m)) || ROM_WARM.test(wardSaid(ch.msgs.at(-2))));
}

// Acceptăm detalii suplimentare de croi și accesorii când piesele și culorile coincid.
function matchingWardrobe(known,planned){
  const valid=wearList(planned);
  if(!known || !valid) return known || valid;
  const current=romNorm(known), proposed=romNorm(valid);
  const top=romWear(current);
  if(!top || !ROM_WEAR[top][1].test(proposed)) return known;
  const expected=wardrobeParts(current,top), got=wardrobeParts(proposed,top);
  if(expected.bottom && expected.bottom!==got.bottom) return known;
  if(expected.color && expected.color!==got.color || expected.bottomColor && expected.bottomColor!==got.bottomColor) return known;
  return valid;
}
function applyWardrobe(plan,known){
  if(!known || !self1(plan) || plan.together || plan.faceOnly) return plan;
  const wear=matchingWardrobe(known,plan.wear);
  const align=shot=>usualShot(shot).replaceAll('in the clothes from image 2','wearing '+wear);
  if(known===wear && plan.shot && !romUnsafe(plan.shot)){
    plan.shot=align(plan.shot);
    if(plan.ro) delete plan.ro.tinuta;
    if(plan.planned) plan.planned=align(plan.planned);
  }
  if(plan.where){ plan.where.outfit=wear; plan.where.outfitSaid=true; }
  plan.wear=wear;
  return plan;
}
