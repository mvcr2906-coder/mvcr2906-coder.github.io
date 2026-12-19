
{
const $=id=>document.getElementById(id);
const IC=n=>'<svg class="ic"><use href="#i-'+n+'"/></svg>';const escH=t=>String(t||'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LK=window.LivekitClient;
const show=id=>{document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));};
const toast=(t,ms)=>{const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display='none',ms||2600);};
const H=new URLSearchParams(location.hash.slice(1));
let SALA=H.get('s'),HK=H.get('h')||'',TIT=H.get('t')||'Reunião';
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v));}catch(e){return null}};
const teamLink=(s,t)=>location.origin+'/#s='+s+'&t='+encodeURIComponent(t);
const mobile=/Android|iPhone|iPad/i.test(navigator.userAgent);
const ini=n=>(n||'?').trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
function recent(){const r=ls('sala_rec')||[];$('cRec').style.display=r.length?'flex':'none';const b=$('rec');b.textContent='';
r.forEach(x=>{const e=document.createElement('button');const s=document.createElement('span');s.textContent=x.t;const sm=document.createElement('small');sm.textContent=(x.s[0]==='w'?'Palestra · ':'Reunião · ')+new Date(x.at).toLocaleDateString('pt-BR');e.append(s,sm);e.onclick=()=>{location.hash='s='+x.s+'&h='+x.h+'&t='+encodeURIComponent(x.t);location.reload();};b.appendChild(e);});}
let nova=null,modo='palestra';
document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{modo=b.dataset.modo;document.querySelectorAll('[data-modo]').forEach(x=>x.classList.toggle('sel',x===b));});
$('bNova').onclick=async()=>{const t=$('tit').value.trim()||'Reunião do time';$('bNova').disabled=true;
try{const r=await fetch('/api/nova',{method:'POST',body:JSON.stringify({modo})}).then(x=>x.json());nova={s:r.sala,h:r.h,t,at:Date.now()};
const rc=(ls('sala_rec')||[]).filter(x=>x.s!==nova.s);rc.unshift(nova);ls('sala_rec',rc.slice(0,8));
$('cNova').style.display='none';$('cPronta').style.display='flex';$('pTit').textContent=t;$('pLink').textContent=teamLink(nova.s,t);recent();}
catch(e){toast('Sem conexão. Tente de novo.');}$('bNova').disabled=false;};
$('bCopy').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText($('pLink').textContent).then(()=>toast('Link copiado'));};
$('bZap').onclick=()=>{const m='Entre na reunião "'+nova.t+'" pelo link: '+teamLink(nova.s,nova.t);location.href='https://wa.me/?text='+encodeURIComponent(m);};
$('bEntrarG').onclick=()=>{location.hash='s='+nova.s+'&h='+nova.h+'&t='+encodeURIComponent(nova.t);location.reload();};
let wantMic=true,wantCam=true,prevStream=null;
async function preview(){try{if(prevStream)prevStream.getTracks().forEach(t=>t.stop());prevStream=null;
if(!wantCam){$('pvv').srcObject=null;$('pvOff').style.display='grid';return;}
prevStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false});$('pvv').srcObject=prevStream;$('pvOff').style.display='none';}
catch(e){$('pvOff').textContent='Permita a câmera para aparecer no vídeo';$('pvOff').style.display='grid';}}
function tgUi(){$('tMic').classList.toggle('off',!wantMic);$('tMic').innerHTML='<svg><use href="#i-'+(wantMic?'mic':'micoff')+'"/></svg>';$('tCam').classList.toggle('off',!wantCam);$('tCam').innerHTML='<svg><use href="#i-'+(wantCam?'cam':'camoff')+'"/></svg>';}
$('tMic').onclick=()=>{wantMic=!wantMic;tgUi();};$('tCam').onclick=()=>{wantCam=!wantCam;tgUi();preview();};
$('nome').value=ls('sala_nome')||'';
$('bEntrar').onclick=entrar;$('nome').addEventListener('keydown',e=>{if(e.key==='Enter')entrar();});
let viewer=false;
let room=null,isHost=false,me='',hands=new Set(),falaOn=new Set(),t0=0,unread=0,facing='user',left=false;
async function entrar(){
const n=$('nome').value.trim();if(n.length<2){toast('Escreva seu nome');$('nome').focus();return;}ls('sala_nome',n);me=n;
$('bEntrar').disabled=true;$('bEntrar').textContent='Entrando…';
try{
const r=await fetch('/api/entrar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sala:SALA,nome:n,h:HK})}).then(x=>x.json());
if(!r.token)throw new Error(r.erro||'Falhou');isHost=r.host;
if(prevStream){prevStream.getTracks().forEach(t=>t.stop());prevStream=null;}
room=new LK.Room({adaptiveStream:true,dynacast:true,videoCaptureDefaults:{resolution:LK.VideoPresets.h540.resolution,facingMode:'user'},publishDefaults:{simulcast:true}});
bind();
await room.connect(r.url,r.token);
show('room');$('rT').textContent=TIT;t0=Date.now();myJoin=Date.now();left=false;
if(r.palestra&&!r.host){viewer=true;['cMic','cCam','cFlip','cScr','cPdf','cBg'].forEach(k=>$(k).style.display='none');}
else{try{await room.localParticipant.setMicrophoneEnabled(wantMic);}catch(e){toast('Permita o microfone para falar');}
try{await room.localParticipant.setCameraEnabled(wantCam);}catch(e){toast('Permita a câmera para aparecer');}}
try{await room.startAudio();}catch(e){}
if(!viewer){$('cFlip').style.display=mobile?'':'none';}$('cScr').style.display=viewer?'none':'';
$('hostBox').style.display=isHost?'flex':'none';
ui();render();
}catch(e){toast(String(e.message||e).includes('Link')?e.message:'Não consegui entrar. Confira a internet e tente de novo.',4000);}
$('bEntrar').disabled=false;$('bEntrar').textContent='Entrar na reunião';
}
function bind(){const E=LK.RoomEvent;
[E.ParticipantConnected,E.ParticipantDisconnected,E.TrackSubscribed,E.TrackUnsubscribed,E.TrackMuted,E.TrackUnmuted,E.LocalTrackPublished,E.LocalTrackUnpublished,E.ActiveSpeakersChanged].forEach(ev=>room.on(ev,()=>{render();ui();}));
room.on(E.LocalTrackPublished,pub=>{if(pub.source===LK.Track.Source.Camera&&bgSel.mode!=='none')setTimeout(()=>applyBg(true),300);});
room.on(E.TrackSubscribed,(track)=>{if(track.kind==='audio'){const a=track.attach();a.style.display='none';document.body.appendChild(a);}});
room.on(E.TrackUnsubscribed,(track)=>{track.detach().forEach(el=>{if(el.tagName==='AUDIO')el.remove();});});
room.on(E.ParticipantConnected,p=>{toast((p.name||'Alguém')+' entrou');if(isHost&&fimSent&&FIM){setTimeout(()=>{try{room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({t:'fim',f:FIM})),{reliable:true,destinationIdentities:[p.identity]});}catch(e){}},1500);}if(isHost)fRes();});
room.on(E.ParticipantPermissionsChanged,(prev,p)=>{if(!p||p===room.localParticipant){const pm=room.localParticipant.permissions;if(pm)setFala(!!pm.canPublish);}ppl();});
room.on(E.ParticipantDisconnected,p=>{hands.delete(p.identity);falaOn.delete(p.identity);toast((p.name||'Alguém')+' saiu');});
room.on(E.AudioPlaybackStatusChanged,()=>{if(!room.canPlaybackAudio)toast('Toque na tela para ouvir',4000);});
room.on(E.DataReceived,(payload,p)=>{let m;try{m=JSON.parse(new TextDecoder().decode(payload))}catch(e){return}onData(m,p);});
room.on(E.Disconnected,()=>{if(!left){fim('A conexão caiu','Toque em voltar para entrar de novo.');}});
}
document.addEventListener('click',()=>{if(room&&!room.canPlaybackAudio)room.startAudio().catch(()=>{});});
const send=o=>{try{room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(o)),{reliable:true});}catch(e){}};
const isHostP=p=>{try{return JSON.parse(p.metadata||'{}').host}catch(e){return false}};
function onData(m,p){
if(m.t==='chat'){addMsg(p?p.name:'?',m.x,false);if(!$('pChat').classList.contains('on')){unread++;ui();toast((p?p.name:'')+': '+m.x.slice(0,60));}}
if(m.t==='fimr'&&isHost&&m.r&&p){m.r.nome=p.name||m.r.nome;FRES.set(p.identity,m.r);fRes();toast((p.name||'')+' respondeu o final');}
if(m.t==='hand'){if(m.on)hands.add(p.identity);else hands.delete(p.identity);if(m.on)toast(p.name+' levantou a mão'+(isHost&&SALA[0]==='w'?' · abra Participantes para liberar a fala':''),5000);ppl();render();}
if(p&&isHostP(p)){
if(m.t==='fim'&&m.f&&!isHost)showFim(m.f);
if(m.t==='fala'&&m.id===room.localParticipant.identity)setTimeout(()=>setFala(!!m.on),600);
if(m.t==='muteall'){room.localParticipant.setMicrophoneEnabled(false);toast('O gerente silenciou todos. Toque no microfone para falar.',4000);ui();}
if(m.t==='end'){left=true;room.disconnect();fim('A reunião foi encerrada','O gerente encerrou a reunião.',true);}
}
}
function tiles(){const L=[];const all=[room.localParticipant,...room.remoteParticipants.values()];let spot=null;
all.forEach(p=>{const cam=p.getTrackPublication(LK.Track.Source.Camera),sc=p.getTrackPublication(LK.Track.Source.ScreenShare);
if(sc&&sc.track&&!spot)spot={p,track:sc.track,pdf:sc.trackName==='pdf'||(pdfTrack&&sc.track.mediaStreamTrack===pdfTrack)};L.push({p,cam:cam&&cam.track&&!cam.isMuted?cam.track:null,mic:p.isMicrophoneEnabled,spk:p.isSpeaking});});
return{L,spot};}
const tileEls=new Map();
function render(){if(!room)return;let {L,spot}=tiles();const total=L.length;
if(SALA[0]==='w')L=L.filter(x=>x.cam||x.mic||isHostP(x.p)||(x.p===room.localParticipant&&!viewer));
$('wait').style.display=(SALA[0]==='w'&&!L.length&&!spot)?'grid':'none';const g=$('grid'),st=$('stage');
st.classList.toggle('hasSpot',!!spot);
const sv=$('spot').querySelector('video');if(spot){if(sv.dataset.sid!==spot.track.sid){spot.track.attach(sv);sv.dataset.sid=spot.track.sid;}}else if(sv.dataset.sid){sv.srcObject=null;sv.dataset.sid='';}
const meScr=!!(spot&&!spot.pdf&&spot.p===room.localParticipant);$('spotMe').style.display=meScr?'grid':'none';sv.style.visibility=meScr?'hidden':'';
const sn=$('spotNm');if(spot&&spot.p!==room.localParticipant){sn.textContent=(spot.pdf?'Apresentação de ':'Tela de ')+(spot.p.name||'');sn.style.display='block';}else sn.style.display='none';
const n=L.length;const W=g.clientWidth||innerWidth,Hh=g.clientHeight||innerHeight;
let cols=1;if(!spot){let best=0;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),w=(W-(c-1)*8)/c,h=(Hh-(r-1)*8)/r,s=Math.min(w,h*16/9)*Math.min(h,w*9/16);if(s>best){best=s;cols=c;}}g.style.gridTemplateColumns='repeat('+cols+',1fr)';}
const seen=new Set();
L.forEach(({p,cam,mic,spk})=>{const id=p.identity;seen.add(id);let t=tileEls.get(id);
if(!t){t=document.createElement('div');t.className='tile';t.innerHTML='<div class="av"><span></span></div><video playsinline autoplay muted></video><div class="nm"><svg style="display:none"><use href="#i-micoff"/></svg><span></span></div>';tileEls.set(id,t);g.appendChild(t);}
t.classList.toggle('me',p===room.localParticipant&&facing==='user'&&!(bgSel.mode==='img'||bgSel.mode==='mine'));t.classList.toggle('spk',!!spk);
t.querySelector('.av span').textContent=ini(p.name);t.querySelector('.nm span').textContent=(p.name||'')+(p===room.localParticipant?' (você)':'');
t.querySelector('.nm svg').style.display=mic?'none':'';
const v=t.querySelector('video');if(cam){if(v.dataset.sid!==cam.sid){cam.attach(v);v.dataset.sid=cam.sid;}v.style.display='';}else{v.style.display='none';v.dataset.sid='';}t.querySelector('.av').style.display=cam?'none':'';
let hd=t.querySelector('.hand');if(hands.has(id)){if(!hd){hd=document.createElement('div');hd.className='hand';hd.innerHTML='<svg><use href="#i-hand"/></svg>';t.appendChild(hd);}}else if(hd)hd.remove();
let bd=t.querySelector('.badge');if(isHostP(p)){if(!bd){bd=document.createElement('div');bd.className='badge';bd.textContent='GERENTE';t.appendChild(bd);}}else if(bd)bd.remove();
});
tileEls.forEach((t,id)=>{if(!seen.has(id)){t.remove();tileEls.delete(id);}});
$('rN').innerHTML=IC('user')+total;ppl();}
addEventListener('resize',()=>{render();ui();});
function ui(){const cb=document.querySelector('.ctl');if(cb)$('pbar').style.bottom=(cb.offsetHeight+10)+'px';if(!room)return;const lp=room.localParticipant;const mic=lp.isMicrophoneEnabled,cam=lp.isCameraEnabled,scr=lp.isScreenShareEnabled&&!(pdfTrack&&!pdfPaused);
$('cMic').classList.toggle('off',!mic);$('cMic').innerHTML='<svg><use href="#i-'+(mic?'mic':'micoff')+'"/></svg>';
$('cCam').classList.toggle('off',!cam);$('cCam').innerHTML='<svg><use href="#i-'+(cam?'cam':'camoff')+'"/></svg>';
$('cScr').classList.toggle('act',scr);$('scrBar').classList.toggle('on',scr);$('cHand').classList.toggle('act',hands.has(lp.identity));
$('cChat').innerHTML='<svg><use href="#i-chat"/></svg>'+(unread?'<span class="dot"></span>':'');}
$('cMic').onclick=async()=>{await room.localParticipant.setMicrophoneEnabled(!room.localParticipant.isMicrophoneEnabled).catch(()=>toast('Permita o microfone'));ui();render();};
$('cCam').onclick=async()=>{await room.localParticipant.setCameraEnabled(!room.localParticipant.isCameraEnabled).catch(()=>toast('Permita a câmera'));ui();render();};
$('cFlip').onclick=async()=>{const pub=room.localParticipant.getTrackPublication(LK.Track.Source.Camera);if(!pub||!pub.track)return;facing=facing==='user'?'environment':'user';try{await pub.track.restartTrack({facingMode:facing});}catch(e){toast('Não deu para virar a câmera');}render();};
const canScr=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)&&!mobile;
$('cScr').onclick=()=>{const lp=room.localParticipant;if(lp.isScreenShareEnabled&&!pdfTrack){stopScr();return;}
['pChat','pPpl','pBg','pFim'].forEach(k=>$(k).classList.remove('on'));
$('scrOk').style.display=canScr?'flex':'none';$('scrNo').style.display=canScr?'none':'flex';$('pScr').classList.toggle('on');};
async function stopScr(){try{await room.localParticipant.setScreenShareEnabled(false);}catch(e){}ui();render();}
async function startScr(audio){$('pScr').classList.remove('on');
if(pdfTrack)await pdfHide();
const P=LK.ScreenSharePresets&&LK.ScreenSharePresets.h1080fps15;
const cap={audio:audio?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:false,contentHint:'detail',selfBrowserSurface:'exclude',surfaceSwitching:'include',systemAudio:audio?'include':'exclude',suppressLocalAudioPlayback:false};
if(P)cap.resolution=P.resolution;const pub=P?{screenShareEncoding:P.encoding}:undefined;
const cancel=e=>e&&(e.name==='NotAllowedError'||e.name==='AbortError'||/denied|cancel|abort/i.test(String(e.message||'')));
try{await room.localParticipant.setScreenShareEnabled(true,cap,pub);toast(audio?'Todos estão vendo a sua tela, com som':'Todos estão vendo a sua tela',3500);}
catch(e){if(cancel(e)){toast('Compartilhamento cancelado');}
else if(audio){try{await room.localParticipant.setScreenShareEnabled(true,{...cap,audio:false,systemAudio:'exclude'},pub);toast('Compartilhando a tela sem som',3500);}catch(e2){toast(cancel(e2)?'Compartilhamento cancelado':'Não consegui compartilhar a tela');}}
else toast('Não consegui compartilhar a tela');}
ui();render();}
$('scrGo').onclick=()=>startScr(false);$('scrGoA').onclick=()=>startScr(true);$('scrStop').onclick=stopScr;
$('scrPdf').onclick=()=>{$('pScr').classList.remove('on');$('cPdf').click();};
let PDF=null,pg=1,pdfTrack=null,pdfCv=null,pageCv=null,PR={x:0,y:0,w:1,h:1},pdfTimer=0;
const PS={black:false,zoom:null,laser:null,strokes:[],cur:null};const OW=1600,OH=900;
async function pdfLib(){if(window.pdfjsLib)return;await new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';sc.onload=ok;sc.onerror=no;document.head.appendChild(sc);});pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';}
async function renderPage(n,maxW,maxH){const p=await PDF.getPage(n);const v=p.getViewport({scale:1});const k=Math.min(maxW/v.width,maxH/v.height);const vp=p.getViewport({scale:k});const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return c;}
async function drawPage(){pageCv=await renderPage(pg,OW,OH);PR={x:(OW-pageCv.width)/2,y:(OH-pageCv.height)/2,w:pageCv.width,h:pageCv.height};PS.zoom=null;PS.strokes=[];PS.cur=null;$('pNum').textContent=pg+' / '+PDF.numPages;compose();palcoPush();}
function compose(){if(!pdfCv||!pageCv)return;const g=pdfCv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,OW,OH);if(PS.black)return;
g.drawImage(pageCv,PR.x,PR.y);
const P=(x,y)=>[PR.x+x*PR.w,PR.y+y*PR.h];
g.lineCap=g.lineJoin='round';g.strokeStyle='#ff3b30';g.lineWidth=7;g.shadowColor='rgba(255,59,48,.6)';g.shadowBlur=10;
PS.strokes.forEach(sk=>{if(!sk.length)return;g.beginPath();sk.forEach(([x,y],k)=>{const[X,Y]=P(x,y);k?g.lineTo(X,Y):g.moveTo(X,Y);});if(sk.length===1){const[X,Y]=P(sk[0][0],sk[0][1]);g.lineTo(X+.1,Y);}g.stroke();});g.shadowBlur=0;
let lz=PS.laser?P(PS.laser[0],PS.laser[1]):null;
const z=PS.zoom;if(z){g.fillStyle='rgba(0,0,0,.62)';g.fillRect(0,0,OW,OH);const sx=z[0]*PR.w,sy=z[1]*PR.h,sw=Math.max(4,z[2]*PR.w),sh=Math.max(4,z[3]*PR.h);const k=Math.min(OW*.86/sw,OH*.8/sh,3.2),tw=sw*k,th=sh*k,tx=(OW-tw)/2,ty=(OH-th)/2;
g.drawImage(pageCv,sx,sy,sw,sh,tx,ty,tw,th);g.lineWidth=6;g.strokeStyle='#FF9A3C';g.strokeRect(tx,ty,tw,th);
if(PS.laser){const lx=PS.laser[0]*PR.w,ly=PS.laser[1]*PR.h;if(lx>=sx&&lx<=sx+sw&&ly>=sy&&ly<=sy+sh)lz=[tx+(lx-sx)*k,ty+(ly-sy)*k];else lz=null;}}
if(lz){const gr=g.createRadialGradient(lz[0],lz[1],0,lz[0],lz[1],34);gr.addColorStop(0,'rgba(255,60,40,1)');gr.addColorStop(.35,'rgba(255,42,26,.9)');gr.addColorStop(1,'rgba(255,42,26,0)');g.fillStyle=gr;g.beginPath();g.arc(lz[0],lz[1],34,0,7);g.fill();}}
let pdfPaused=false;
$('cPdf').onclick=()=>{if(pdfTrack){pdfPaused?pdfShow():pdfHide();return;}$('pdfIn').value='';$('pdfIn').click();};
$('pHide').onclick=()=>{pdfPaused?pdfShow():pdfHide();};
$('pdfIn').onchange=async e=>{const f=e.target.files[0];if(!f)return;pdfOpen(await f.arrayBuffer(),false);};
async function pdfOpen(buf,paused){toast('Abrindo o PDF…',8000);
try{await pdfLib();if(pdfTrack)await pdfStop();PDF=await pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;pg=1;thumbs={};
pdfCv=document.createElement('canvas');pdfCv.width=OW;pdfCv.height=OH;await drawPage();
pdfTrack=pdfCv.captureStream(15).getVideoTracks()[0];pdfPaused=true;pdfLoop();$('pbar').classList.add('on');
if(paused){pbUi();toast('Sua apresentação está pronta. Toque em Apresentar quando quiser.',6000);}else await pdfShow();
}catch(err){console.error(err);toast('Não consegui abrir esse PDF.',4000);pdfStop();}}
async function pdfShow(){if(!pdfTrack||!room)return;const lp=room.localParticipant;
if(pdfPaused){if(lp.isScreenShareEnabled)await lp.setScreenShareEnabled(false);
await lp.publishTrack(pdfTrack,{source:LK.Track.Source.ScreenShare,name:'pdf',simulcast:false,videoEncoding:{maxBitrate:1800000,maxFramerate:15}});pdfPaused=false;}
pbUi();render();toast('Todos estão vendo a sua apresentação',2500);}
async function pdfHide(){if(!pdfTrack||pdfPaused)return;try{await room.localParticipant.unpublishTrack(pdfTrack,false);}catch(e){}pdfPaused=true;pbUi();render();toast('Apresentação pausada. Toque em Apresentar para voltar.',3500);}
function pbUi(){const on=!!pdfTrack;document.body.classList.toggle('pdfOn',on&&!pdfPaused);$('pbar').classList.toggle('paused',on&&pdfPaused);$('pHide').innerHTML=pdfPaused?IC('play')+'<span class="lb">Apresentar</span>':IC('pause')+'<span class="lb">Pausar</span>';$('pHide').title=pdfPaused?'Apresentar':'Pausar e mostrar a câmera';$('cPdf').classList.toggle('act',on&&!pdfPaused);ui();}
function pdfLoop(){clearInterval(pdfTimer);pdfTimer=setInterval(compose,(PS.laser||PS.cur)?66:250);}
async function go(d){if(!PDF)return;setPage(pg+d);}
async function setPage(n){if(!PDF)return;n=Math.max(1,Math.min(PDF.numPages,n));if(n===pg)return;pg=n;await drawPage();}
$('pPrev').onclick=()=>go(-1);$('pNext').onclick=()=>go(1);$('pStop').onclick=()=>pdfStop();
addEventListener('keydown',e=>{if(!pdfTrack||e.target.tagName==='INPUT')return;if(['ArrowRight','ArrowDown',' ','PageDown'].includes(e.key)){e.preventDefault();go(1);}if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();go(-1);}if(e.key==='b'||e.key==='B'){PS.black=!PS.black;compose();palcoPush();}if(e.key==='Escape'){PS.zoom=null;PS.strokes=[];compose();palcoPush();}});
let sx=null;$('spot').addEventListener('pointerdown',e=>{sx=e.clientX;});$('spot').addEventListener('pointerup',e=>{if(pdfTrack&&sx!=null&&Math.abs(e.clientX-sx)>50)go(e.clientX<sx?1:-1);sx=null;});
async function pdfStop(){clearInterval(pdfTimer);$('pbar').classList.remove('on','paused');document.body.classList.remove('pdfOn');$('cPdf').classList.remove('act');if(pdfTrack){if(!pdfPaused)try{await room.localParticipant.unpublishTrack(pdfTrack);}catch(e){}pdfTrack.stop();pdfTrack=null;}pdfPaused=false;PDF=null;pageCv=null;palcoPush();render();}
let PW=null,palcoOn=false,thumbs={};const PPH=new Map();
const PC=(()=>{let c=ls('sala_palco');if(!c||!c.r){const a='abcdefghjkmnpqrstuvwxyz23456789',r=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>a[x%a.length]).join('');c={r:r(10),k:r(6)};ls('sala_palco',c);}return c;})();
const PALCO_URL='https://n8n-er1i.srv2124444.hstgr.cloud/webhook/palco#r='+PC.r+'&k='+PC.k;
const pState=()=>({i:pg-1,n:PDF?PDF.numPages:0,black:PS.black,zoom:PS.zoom,verse:null,bible:false,vid:null,vplay:false,poll:null,aud:0,qn:0,audqr:false});
function pSend(id,m){try{PW&&PW.readyState===1&&PW.send(JSON.stringify({to:id,m}));}catch(e){}}
function palcoPush(){PPH.forEach((v,id)=>{if(v.ok)pSend(id,{t:'state',s:pState()});});}
async function pThumb(i){if(thumbs[i])return thumbs[i];const c=await renderPage(i+1,560,315);return thumbs[i]=c.toDataURL('image/jpeg',.72);}
function palcoStart(){if(PW&&PW.readyState<2)return;palcoOn=true;const ws=new WebSocket('wss://palco.srv2124444.hstgr.cloud/relay?room='+PC.r+'&role=host');PW=ws;
ws.onmessage=async ev=>{let o;try{o=JSON.parse(ev.data)}catch(e){return}
if(o.leave){PPH.delete(o.leave);pUi();return;}if(o.join){PPH.set(o.join,{ok:false});return;}
if(!o.from)return;const id=o.from,m=o.m||{};let c=PPH.get(id);if(!c){c={ok:false};PPH.set(id,c);}
if(!c.ok){if(m.t==='hello'&&m.k===PC.k){c.ok=true;pSend(id,{t:'state',s:pState()});pSend(id,{t:'notes',all:{}});toast('Palco conectado');pUi();}else if(m.t==='hello')pSend(id,{t:'denied'});return;}
const num=x=>typeof x==='number'&&isFinite(x);
if(m.t==='me'&&typeof m.n==='string'){c.name=m.n.slice(0,24);pUi();}
else if(m.t==='go'&&Number.isInteger(m.i))setPage(m.i+1);
else if(m.t==='black'){PS.black=!!m.on;compose();palcoPush();}
else if(m.t==='zoom'){const r=m.r;PS.zoom=(Array.isArray(r)&&r.length===4&&r.every(num))?r:null;compose();palcoPush();}
else if(m.t==='laser'){PS.laser=(Array.isArray(m.p)&&m.p.every(num))?m.p:null;pdfLoop();compose();}
else if(m.t==='pen'){if(m.a==='clear'){PS.strokes=[];PS.cur=null;}else if(Array.isArray(m.p)&&m.p.every(num)){if(m.a==='s'||!PS.cur){PS.cur=[];PS.strokes.push(PS.cur);}PS.cur.push(m.p);if(m.a==='e')PS.cur=null;}pdfLoop();compose();}
else if(m.t==='thumb'&&Number.isInteger(m.i)&&PDF&&m.i>=0&&m.i<PDF.numPages)pSend(id,{t:'thumb',i:m.i,d:await pThumb(m.i)});};
ws.onclose=()=>{if(PW!==ws)return;PPH.clear();pUi();if(palcoOn)setTimeout(palcoStart,3000);};}
function pUi(){const n=[...PPH.values()].filter(v=>v.ok).length;$('pPalco').classList.toggle('act',n>0);}
$('pPalco').onclick=async()=>{palcoStart();$('qrBox').classList.add('on');const box=$('qrImg');if(!box.dataset.ok){try{if(!window.qrcode)await new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';sc.onload=ok;sc.onerror=no;document.head.appendChild(sc);});const q=qrcode(0,'M');q.addData(PALCO_URL);q.make();box.innerHTML=q.createSvgTag({cellSize:6,margin:2,scalable:true});box.dataset.ok=1;}catch(e){box.textContent='Sem internet para gerar o QR.';}}};
const BGURL='https://raw.githubusercontent.com/mvcr2906-coder/mvcr2906-coder.github.io/sala-fundos/sala-fundos/';
const BGS=[['disal-saga','Disal · Consórcio Saga'],['consorcio-saga','Consórcio Saga'],['saga-ram','Saga RAM'],['saga-jeep','Saga Jeep'],['saga-vw','Saga Volkswagen'],['saga-bmw','Saga BMW'],['marcos-rocha','Marcos Rocha'],['drive','Drive'],['escritorio','Escritório'],['reuniao','Sala de reunião'],['estudio','Estúdio'],['home','Home office']];
let TP=null,bgProc=null,bgSel=ls('sala_bg')||{mode:'none'};
async function applyBg(quiet){if(!room)return;const pub=room.localParticipant.getTrackPublication(LK.Track.Source.Camera),tr=pub&&pub.track;if(!tr)return;
try{if(bgSel.mode==='none'){if(bgProc){await tr.stopProcessor();bgProc=null;}return;}
if(!TP)TP=await import('https://cdn.jsdelivr.net/npm/@livekit/track-processors@0.9.1/+esm');
if(!TP.supportsBackgroundProcessors()){if(!quiet)toast('Este navegador não aceita fundo virtual. Use o Chrome.',4000);return;}
const src=bgSel.mode==='mine'?ls('sala_bg_img'):bgSel.src;
const o=bgSel.mode==='blur'?{mode:'background-blur',blurRadius:14}:{mode:'virtual-background',imagePath:src};
if(bgProc&&tr.getProcessor&&tr.getProcessor()===bgProc)await bgProc.switchTo(o);else{bgProc=TP.BackgroundProcessor(o);await tr.setProcessor(bgProc);}
if(!quiet)toast('Fundo aplicado');}catch(e){console.error(e);bgProc=null;if(!quiet)toast('Não consegui aplicar o fundo neste aparelho.',4000);}}
function bgList(){const L=$('bgList');L.textContent='';
const add=(id,label,img,fn)=>{const b=document.createElement('button');b.className='bgo'+((bgSel.id||bgSel.mode)===id?' sel':'');if(img)b.style.backgroundImage='url('+img+')';const sp=document.createElement('span');sp.textContent=label;b.appendChild(sp);b.onclick=fn;L.appendChild(b);};
add('none','Sem fundo',null,()=>pick({mode:'none'}));add('blur','Desfocar',null,()=>pick({mode:'blur'}));
BGS.forEach(([f,n])=>add(f,n,BGURL+f+'.jpg',()=>pick({mode:'img',id:f,src:BGURL+f+'.jpg'})));
const mine=ls('sala_bg_img');add('mine',mine?'Minha imagem':'+ Enviar minha imagem',mine,()=>{if(mine&&bgSel.mode!=='mine')pick({mode:'mine',id:'mine'});else $('bgIn').click();});}
function pick(o){bgSel=o;ls('sala_bg',o);bgList();render();if(room&&!room.localParticipant.isCameraEnabled){toast('Ligue a câmera para ver o fundo');return;}applyBg();}
$('bgIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d');const k=Math.max(1280/im.width,720/im.height);g.drawImage(im,(1280-im.width*k)/2,(720-im.height*k)/2,im.width*k,im.height*k);ls('sala_bg_img',c.toDataURL('image/jpeg',.82));pick({mode:'mine',id:'mine'});};im.src=URL.createObjectURL(f);};
$('cBg').onclick=()=>{$('pScr').classList.remove('on');$('pChat').classList.remove('on');$('pPpl').classList.remove('on');$('pBg').classList.toggle('on');bgList();};
$('cHand').onclick=()=>{const id=room.localParticipant.identity,on=!hands.has(id);if(on)hands.add(id);else hands.delete(id);send({t:'hand',on});ui();render();};
$('cChat').onclick=()=>{$('pScr').classList.remove('on');$('pPpl').classList.remove('on');$('pBg').classList.remove('on');$('pChat').classList.toggle('on');unread=0;ui();};
$('cPpl').onclick=()=>{$('pScr').classList.remove('on');$('pFim').classList.remove('on');$('pChat').classList.remove('on');$('pBg').classList.remove('on');$('pPpl').classList.toggle('on');ppl();};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>$(b.dataset.x).classList.remove('on'));
$('qrX').onclick=()=>$('qrBox').classList.remove('on');
$('cLeave').onclick=()=>{left=true;palcoOn=false;try{PW&&PW.close()}catch(e){};clearInterval(pdfTimer);$('pbar').classList.remove('on');room.disconnect();fim('Você saiu da reunião','');};
function addMsg(n,x,mine){const d=document.createElement('div');d.className='msg'+(mine?' me':'');const b=document.createElement('b');b.textContent=mine?'Você':n;const s=document.createElement('div');s.textContent=x;d.append(b,s);$('msgs').appendChild(d);$('msgs').scrollTop=1e9;}
function sendMsg(){const x=$('msgIn').value.trim();if(!x)return;send({t:'chat',x});addMsg(me,x,true);$('msgIn').value='';}
$('msgGo').onclick=sendMsg;$('msgIn').addEventListener('keydown',e=>{if(e.key==='Enter')sendMsg();});
function ppl(){if(!room)return;const b=$('ppl');b.textContent='';const rem=[...room.remoteParticipants.values()].sort((a,c)=>(hands.has(c.identity)?1:0)-(hands.has(a.identity)?1:0));[room.localParticipant,...rem].forEach(p=>{const d=document.createElement('div');d.className='pp'+(hands.has(p.identity)?' mao':'');const i=document.createElement('i');i.textContent=ini(p.name);const s=document.createElement('span');s.textContent=(p.name||'')+(p===room.localParticipant?' (você)':'');const sm=document.createElement('small');sm.innerHTML=(isHostP(p)?'gerente ':'')+(hands.has(p.identity)?IC('hand'):'')+IC(p.isMicrophoneEnabled?'mic':'micoff');d.append(i,s,sm);if(isHost&&SALA&&SALA[0]==='w'&&p!==room.localParticipant&&!isHostP(p)){const can=falaOn.has(p.identity)||!!(p.permissions&&p.permissions.canPublish);const bt=document.createElement('button');bt.className='lib'+(can?' on':'');bt.innerHTML=can?'Tirar a fala':IC('mic')+'Liberar fala';bt.onclick=()=>fala(p,!can);d.appendChild(bt);}b.appendChild(d);});}
async function fala(p,on){try{const x=await fetch('/api/fala',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sala:SALA,h:HK,id:p.identity,on})});if(!x.ok)throw 0;if(on){falaOn.add(p.identity);hands.delete(p.identity);toast((p.name||'')+' pode falar agora');}else{falaOn.delete(p.identity);toast((p.name||'')+' voltou a só assistir');}send({t:'fala',id:p.identity,on});ppl();render();}catch(e){toast('Não consegui liberar. Tente de novo.');}}
function setFala(on){if(isHost||!SALA||SALA[0]!=='w'||on===!viewer)return;viewer=!on;['cMic','cCam','cBg','cScr'].forEach(k=>$(k).style.display=on?'':'none');$('cFlip').style.display=on&&mobile?'':'none';
if(on){if(hands.has(room.localParticipant.identity)){hands.delete(room.localParticipant.identity);send({t:'hand',on:false});}toast('O gerente liberou a sua fala. Toque no microfone para falar.',6000);}else toast('O gerente encerrou a sua fala. Obrigado!',4000);
ui();render();}
let FCFG=ls('sala_fim_cfg')||{pres:true,aval:true,qs:[]},FIM=null,FRES=new Map(),joinAt=new Map(),myJoin=Date.now(),fimSent=false;
function fqUi(){const L=$('fQs');L.textContent='';FCFG.qs.forEach((q,i)=>{const d=document.createElement('div');d.className='fq';
d.innerHTML='<input class="inp" placeholder="Ex.: Qual a meta do mês?" maxlength="140"><div class="row"><select><option value="aberta">Resposta aberta</option><option value="opcoes">Opções</option></select><button class="rm">Remover</button></div><input class="inp op" placeholder="Opções separadas por vírgula: Sim, Não, Talvez" maxlength="200">';
const [t,sel,op]=[d.querySelector('input'),d.querySelector('select'),d.querySelector('.op')];t.value=q.t||'';sel.value=q.tipo||'aberta';op.value=(q.ops||[]).join(', ');op.style.display=sel.value==='opcoes'?'':'none';
t.oninput=()=>{q.t=t.value;sv();};sel.onchange=()=>{q.tipo=sel.value;op.style.display=sel.value==='opcoes'?'':'none';sv();};op.oninput=()=>{q.ops=op.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,6);sv();};
d.querySelector('.rm').onclick=()=>{FCFG.qs.splice(i,1);sv();fqUi();};L.appendChild(d);});
$('fAdd').style.display=FCFG.qs.length>=5?'none':'';$('fPres').checked=FCFG.pres;$('fAval').checked=FCFG.aval;}
function sv(){ls('sala_fim_cfg',FCFG);}
$('fPres').onchange=()=>{FCFG.pres=$('fPres').checked;sv();};$('fAval').onchange=()=>{FCFG.aval=$('fAval').checked;sv();};
$('fAdd').onclick=()=>{FCFG.qs.push({t:'',tipo:'aberta',ops:[]});sv();fqUi();};
$('hFim').onclick=()=>{$('pPpl').classList.remove('on');$('pFim').classList.add('on');fqUi();fRes();};
function fimForm(){return{id:Date.now().toString(36),pres:FCFG.pres,aval:FCFG.aval,qs:FCFG.qs.filter(q=>q.t&&q.t.trim()).map(q=>({t:q.t.trim(),tipo:q.tipo==='opcoes'&&q.ops&&q.ops.length>1?'opcoes':'aberta',ops:q.tipo==='opcoes'?q.ops:[]})),tit:TIT};}
$('fGo').onclick=()=>{const f=fimForm();if(!f.pres&&!f.aval&&!f.qs.length){toast('Marque presença, avaliação ou escreva uma pergunta');return;}
if(fimSent&&!confirm('Enviar de novo? As respostas recebidas continuam aqui.'))return;FIM=f;fimSent=true;send({t:'fim',f});toast('Enviado para o time');fRes();};
function fRes(){const tot=room?room.remoteParticipants.size:0;const R=[...FRES.values()];
$('fResT').textContent=FIM?('Responderam '+R.length+' de '+tot+(R.some(r=>r.nota)?' · Nota média ★ '+(R.filter(r=>r.nota).reduce((a,r)=>a+r.nota,0)/Math.max(1,R.filter(r=>r.nota).length)).toFixed(1):'')):'Ainda não enviado.';
const B=$('fResB');B.textContent='';if(!FIM)return;
if(FIM.pres){const d=document.createElement('div');d.className='note';const ok=R.filter(r=>r.presenca).map(r=>r.nome);d.textContent='Presença ('+ok.length+'): '+(ok.join(', ')||'—');B.appendChild(d);
const sem=[...room.remoteParticipants.values()].map(p=>p.name).filter(n=>!ok.includes(n));if(sem.length){const e=document.createElement('div');e.className='note';e.textContent='⏳ Ainda não confirmaram: '+sem.join(', ');B.appendChild(e);}}
FIM.qs.forEach((q,i)=>{const h=document.createElement('b');h.textContent=(i+1)+'. '+q.t;B.appendChild(h);const ans=R.map(r=>({n:r.nome,a:(r.respostas||[])[i]})).filter(x=>x.a);
if(q.tipo==='opcoes'){q.ops.forEach(o=>{const c=ans.filter(x=>x.a===o).length,pc=ans.length?Math.round(c*100/ans.length):0;const r=document.createElement('div');r.className='rbar';const a=document.createElement('span');a.textContent=o;const b=document.createElement('span');b.textContent=c+' · '+pc+'%';r.append(a,b);const bar=document.createElement('i');const u=document.createElement('u');u.style.width=pc+'%';bar.appendChild(u);B.append(r,bar);});}
else ans.forEach(x=>{const d=document.createElement('div');d.className='msg';const b=document.createElement('b');b.textContent=x.n;const t=document.createElement('div');t.textContent=x.a;d.append(b,t);B.appendChild(d);});});
if(FIM.aval)R.filter(r=>r.comentario).forEach(r=>{const d=document.createElement('div');d.className='msg';const b=document.createElement('b');b.textContent=r.nome+' · '+'⭐'.repeat(r.nota||0);const t=document.createElement('div');t.textContent=r.comentario;d.append(b,t);B.appendChild(d);});}
function csv(){if(!FIM)return'';const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const H=['Nome','Presença','Minutos','Nota','Comentário',...FIM.qs.map(x=>x.t)];
const rows=[...FRES.values()].map(r=>[r.nome,r.presenca?'Sim':'Não',r.minutos,r.nota||'',r.comentario||'',...FIM.qs.map((x,i)=>(r.respostas||[])[i]||'')]);return '\ufeff'+[H,...rows].map(l=>l.map(q).join(';')).join('\r\n');}
$('fCsv').onclick=()=>{if(!FIM){toast('Envie o final primeiro');return;}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv()],{type:'text/csv'}));a.download=('final-'+TIT).replace(/[^\w\- ]+/g,'').slice(0,40)+'.csv';a.click();};
$('fZap').onclick=()=>{if(!FIM)return;const R=[...FRES.values()];let t='*'+TIT+'* — final da reunião\n';if(FIM.pres)t+='\n✅ Presença ('+R.filter(r=>r.presenca).length+'): '+R.filter(r=>r.presenca).map(r=>r.nome).join(', ');
const nt=R.filter(r=>r.nota);if(FIM.aval&&nt.length)t+='\n⭐ Nota média: '+(nt.reduce((a,r)=>a+r.nota,0)/nt.length).toFixed(1)+' ('+nt.length+' avaliações)';
FIM.qs.forEach((q,i)=>{t+='\n\n*'+(i+1)+'. '+q.t+'*';const ans=R.map(r=>(r.respostas||[])[i]).filter(Boolean);if(q.tipo==='opcoes')q.ops.forEach(o=>{t+='\n• '+o+': '+ans.filter(a=>a===o).length;});else R.forEach(r=>{const a=(r.respostas||[])[i];if(a)t+='\n• '+r.nome+': '+a;});});
location.href='https://wa.me/?text='+encodeURIComponent(t);};
let FA=null;
function showFim(f){FIM=f;FA={presenca:false,respostas:f.qs.map(()=>''),nota:0};$('fimT').textContent=f.tit||TIT;$('fimPres').style.display=f.pres?'':'none';$('fimAval').style.display=f.aval?'':'none';
$('fimPb').classList.remove('on');$('fimPb').innerHTML=IC('box')+'Confirmo minha presença ('+escH(me)+')';$('fimNote').textContent='';$('fimGo').disabled=false;$('fimGo').textContent='Enviar';$('fimCom').value='';
const Q=$('fimQs');Q.textContent='';f.qs.forEach((q,i)=>{const w=document.createElement('div');const l=document.createElement('div');l.className='lbl';l.textContent='PERGUNTA '+(i+1);const t=document.createElement('b');t.textContent=q.t;w.append(l,t);
if(q.tipo==='opcoes'){const o=document.createElement('div');o.className='fopt';o.style.marginTop='8px';q.ops.forEach(op=>{const b=document.createElement('button');b.textContent=op;b.onclick=()=>{FA.respostas[i]=op;o.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));};o.appendChild(b);});w.appendChild(o);}
else{const ta=document.createElement('textarea');ta.className='inp';ta.rows=2;ta.maxLength=300;ta.style.marginTop='8px';ta.oninput=()=>{FA.respostas[i]=ta.value.trim();};w.appendChild(ta);}Q.appendChild(w);});
const S=$('fimSt');S.textContent='';for(let k=1;k<=5;k++){const b=document.createElement('button');b.textContent='★';b.onclick=()=>{FA.nota=k;S.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j<k));};S.appendChild(b);}
$('fimF').classList.add('on');}
$('fimPb').onclick=()=>{FA.presenca=!FA.presenca;$('fimPb').classList.toggle('on',FA.presenca);$('fimPb').innerHTML=(FA.presenca?IC('check')+'Presença confirmada':IC('box')+'Confirmo minha presença')+' ('+escH(me)+')';};
$('fimGo').onclick=()=>{if(FIM.pres&&!FA.presenca){$('fimNote').textContent='Toque em "Confirmo minha presença" para registrar.';return;}if(FIM.aval&&!FA.nota){$('fimNote').textContent='Dê uma nota de 1 a 5 estrelas.';return;}
const r={id:FIM.id,nome:me,presenca:FA.presenca,minutos:Math.round((Date.now()-myJoin)/60000),respostas:FA.respostas,nota:FA.nota,comentario:$('fimCom').value.trim()};
send({t:'fimr',r});try{fetch('https://n8n-er1i.srv2124444.hstgr.cloud/webhook/sala-final',{method:'POST',mode:'no-cors',headers:{'content-type':'text/plain'},body:JSON.stringify(Object.assign({sala:SALA,reuniao:TIT},r))});}catch(e){}
$('fimGo').disabled=true;$('fimGo').textContent='Enviado ✓';$('fimNote').textContent='Obrigado! Suas respostas foram registradas.';setTimeout(()=>$('fimF').classList.remove('on'),1800);};
$('hMute').onclick=()=>{send({t:'muteall'});toast('Todos foram silenciados');};
$('hLink').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(teamLink(SALA,TIT)).then(()=>toast('Link do time copiado'));};
$('hEnd').onclick=()=>{if(!confirm('Encerrar a reunião para todos?'))return;send({t:'end'});setTimeout(()=>{left=true;room.disconnect();fim('Reunião encerrada','Você encerrou a reunião para todos.',true);},400);};
setInterval(()=>{if(!t0||!room)return;const s=Math.floor((Date.now()-t0)/1000);$('rClock').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');},1000);
function fim(t,p,ended){show('ended');$('endT').textContent=t;$('endP').textContent=p||'';$('bVolta').style.display=ended?'none':'';tileEls.forEach(t=>t.remove());tileEls.clear();$('pChat').classList.remove('on');$('pPpl').classList.remove('on');}
$('bVolta').onclick=()=>location.reload();$('bHome').onclick=()=>{location.hash='';location.reload();};
let instEv=null;const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone||/Electron/.test(navigator.userAgent);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(!standalone)$('bInst').style.display='';});
if(!standalone&&/iPhone|iPad/.test(navigator.userAgent))$('bInst').style.display='';
$('bInst').onclick=async()=>{if(instEv){instEv.prompt();try{await instEv.userChoice}catch(e){}instEv=null;$('bInst').style.display='none';}else $('cInst').style.display=$('cInst').style.display==='none'?'flex':'none';};
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
const IDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('sala',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function idb(op,k,v){const db=await IDB();return new Promise((ok,no)=>{const st=db.transaction('pdf',op==='get'?'readonly':'readwrite').objectStore('pdf');const q=op==='get'?st.get(k):op==='del'?st.delete(k):st.put(v,k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});}
let PRE=null,prPdf=null,prModo='palestra';
const prAll=()=>ls('sala_prep')||[];
const prQuando=d=>{if(!d)return'Sem data marcada';const x=new Date(d);return x.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})+' às '+x.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
const prMsg=it=>'*'+it.t+'*\n'+(it.d?prQuando(it.d)+'\n':'')+'Entre pelo link: '+teamLink(it.s,it.t);
function prLista(){const L=$('prList');L.textContent='';const A=prAll().sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));$('prEmpty').style.display=A.length?'none':'';
A.forEach(it=>{const d=document.createElement('div');d.className='pri';
const t=document.createElement('b');t.textContent=it.t;const sm=document.createElement('small');sm.textContent=prQuando(it.d)+' · '+(it.s[0]==='w'?'Palestra':'Reunião')+(it.pdf?' · PDF: '+it.pdf:'');
const r=document.createElement('div');r.className='row';
const go=document.createElement('button');go.className='big';go.style.padding='11px';go.style.fontSize='15px';go.innerHTML=IC('play')+'Começar';go.onclick=()=>prComecar(it);
const cp=document.createElement('button');cp.className='ghost';cp.innerHTML=IC('link')+'Copiar';cp.title='Copiar o link do time';cp.onclick=()=>prCopiar(teamLink(it.s,it.t),cp);
const z=document.createElement('button');z.className='ghost';z.innerHTML=IC('send')+'Enviar';z.title='Enviar no WhatsApp';z.onclick=()=>open('https://wa.me/?text='+encodeURIComponent(prMsg(it)),'_blank');
const e=document.createElement('button');e.className='ghost';e.style.flex='0 0 46px';e.innerHTML=IC('edit');e.title='Editar';e.onclick=()=>prAbrir(it);
r.append(go,cp,z,e);d.append(t,sm,r);L.appendChild(d);});}
async function prCopiar(t,btn){let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch(e){const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();try{ok=document.execCommand('copy');}catch(_){}x.remove();}
toast(ok?'Link copiado. É só colar no grupo.':'Não consegui copiar: '+t,4000);if(ok&&btn){const h=btn.innerHTML;btn.innerHTML=IC('check')+'Copiado';setTimeout(()=>btn.innerHTML=h,2000);}}
function prQsUi(){const Q=$('prQs');Q.textContent='';PRE.fim.qs.forEach((q,i)=>{const w=document.createElement('div');w.className='row';const inp=document.createElement('input');inp.className='inp';inp.maxLength=140;inp.placeholder='Pergunta '+(i+1)+' (ex.: Qual a meta da semana?)';inp.value=q.t||'';inp.oninput=()=>q.t=inp.value;
const x=document.createElement('button');x.className='ghost';x.style.flex='none';x.textContent='Remover';x.onclick=()=>{PRE.fim.qs.splice(i,1);prQsUi();};w.append(inp,x);Q.appendChild(w);});
$('prQAdd').style.display=PRE.fim.qs.length>=5?'none':'';}
function prAbrir(it){PRE=it?JSON.parse(JSON.stringify(it)):{id:Date.now().toString(36),t:'',d:'',bg:'none',pdf:'',fim:{pres:true,aval:true,qs:[]}};prPdf=null;
prModo=it?(it.s[0]==='w'?'palestra':'reuniao'):'palestra';$('prH').textContent=it?'Editar reunião':'Preparar reunião';
$('prT').value=PRE.t;$('prD').value=PRE.d||'';$('prPres').checked=PRE.fim.pres;$('prAval').checked=PRE.fim.aval;$('prPdfN').textContent=PRE.pdf||'Escolher o PDF';
document.querySelectorAll('[data-pm]').forEach(b=>b.classList.toggle('sel',b.dataset.pm===prModo));
const S=$('prBg');S.textContent='';[['none','Sem fundo'],['blur','Desfocar'],...BGS].forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;S.appendChild(o);});S.value=PRE.bg||'none';
$('prDel').style.display=it?'':'none';prQsUi();$('prep').classList.add('on');$('prep').scrollTop=0;}
document.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{prModo=b.dataset.pm;document.querySelectorAll('[data-pm]').forEach(x=>x.classList.toggle('sel',x===b));});
$('prNew').onclick=()=>prAbrir(null);$('prX').onclick=()=>$('prep').classList.remove('on');
$('prQAdd').onclick=()=>{if(PRE.fim.qs.length<5){PRE.fim.qs.push({t:'',tipo:'aberta',ops:[]});prQsUi();}};
$('prPdfB').onclick=()=>{$('prPdf').value='';$('prPdf').click();};
$('prPdf').onchange=e=>{const f=e.target.files[0];if(!f)return;prPdf=f;$('prPdfN').textContent=f.name;};
$('prSave').onclick=async()=>{const t=$('prT').value.trim();if(!t){toast('Dê um nome para a reunião');$('prT').focus();return;}
PRE.t=t;PRE.d=$('prD').value;PRE.bg=$('prBg').value;PRE.fim.pres=$('prPres').checked;PRE.fim.aval=$('prAval').checked;PRE.fim.qs=PRE.fim.qs.filter(q=>q.t&&q.t.trim());
$('prSave').disabled=true;try{
const want=prModo==='palestra';if(!PRE.s||(PRE.s[0]==='w')!==want){const r=await fetch('/api/nova',{method:'POST',body:JSON.stringify({modo:prModo})}).then(x=>x.json());if(!r.sala)throw 0;PRE.s=r.sala;PRE.h=r.h;}
if(prPdf){await idb('put',PRE.id,await prPdf.arrayBuffer());PRE.pdf=prPdf.name;}
const A=prAll().filter(x=>x.id!==PRE.id);A.push(PRE);ls('sala_prep',A);$('prep').classList.remove('on');prLista();toast('Reunião salva. Mande o link para o time quando quiser.',4000);
}catch(e){toast('Não consegui salvar. Confira a internet e tente de novo.',4000);}$('prSave').disabled=false;};
$('prDel').onclick=async()=>{if(!confirm('Excluir esta reunião preparada?'))return;ls('sala_prep',prAll().filter(x=>x.id!==PRE.id));try{await idb('del',PRE.id);}catch(e){}$('prep').classList.remove('on');prLista();};
function prComecar(it){ls('sala_fim_cfg',it.fim);const bg=it.bg||'none';ls('sala_bg',bg==='none'||bg==='blur'?{mode:bg}:{mode:'img',id:bg,src:BGURL+bg+'.jpg'});
try{sessionStorage.setItem('sala_prep_go',it.id);}catch(e){}location.hash='s='+it.s+'&h='+it.h+'&t='+encodeURIComponent(it.t);location.reload();}
setInterval(async()=>{let id=null;try{id=sessionStorage.getItem('sala_prep_go');}catch(e){}if(!id||!room||!isHost||room.state!=='connected')return;sessionStorage.removeItem('sala_prep_go');
const it=prAll().find(x=>x.id===id);if(!it)return;if(it.fim){FCFG=JSON.parse(JSON.stringify(it.fim));}
if(it.pdf){try{const buf=await idb('get',it.id);if(buf)await pdfOpen(buf,true);}catch(e){toast('Não achei o PDF desta reunião neste aparelho.',4000);}}},1000);
prLista();
if(SALA&&/^[a-z0-9]{10}$/.test(SALA)){show('pre');$('preT').textContent=TIT;viewer=SALA[0]==='w'&&!HK;
if(viewer){wantMic=false;wantCam=false;$('pv').style.display='none';document.querySelector('.tg').style.display='none';$('preNote').textContent='Você vai assistir à apresentação. Para perguntar, use o chat ou levante a mão.';$('bEntrar').textContent='Entrar e assistir';}
else{$('preNote').textContent=HK?'Você vai entrar como gerente.':'Confira câmera e microfone antes de entrar.';tgUi();preview();}}
else{show('home');recent();}
if(!LK)toast('Sem internet para carregar a sala.',6000);
}
