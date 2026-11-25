// MARK: Local-only music library and an angular, pointer-driven click wheel.
const $=id=>document.getElementById(id),wheel=$('wheel'),display=$('display');
let behaviorWorker=null,customMenus=[],behaviorReady=false;
const emitBehavior=name=>{if(behaviorReady)behaviorWorker?.postMessage({type:'event',name,state:{title:tracks[current]?.name||'',track:current,playing,volume,shuffle,count:tracks.length}})};
const demos=[{name:'Snowfall',artist:'SnowDesktop · Original-Demo',notes:[60,64,67,71,69,67,64,62],bpm:84},{name:'Tokyo Lights',artist:'SnowDesktop · Original-Demo',notes:[57,60,64,67,64,60,62,64],bpm:108},{name:'Sunday Morning',artist:'SnowDesktop · Original-Demo',notes:[65,69,72,76,74,72,69,67],bpm:92}];
let tracks=[...demos],history=[],page='root',selected=0,stack=[],current=-1,playing=false,volume=.65,shuffle=false,clicks=true,light=false,audioContext,synthTimer,startTime=0,elapsed=0,voiceNodes=[];
const audio=new Audio();audio.volume=volume;audio.addEventListener('ended',()=>next(1));audio.addEventListener('error',()=>{playing=false;message('Diese Datei kann dein Browser nicht abspielen. Versuche MP3, M4A oder WAV.');render()});
const message=text=>{$('message').textContent=text};
function menu(){if(page==='root')return [['Musik',()=>go('music')],['Zufällige Wiedergabe',()=>{shuffle=true;playTrack(Math.floor(Math.random()*tracks.length))}],['Jetzt läuft',()=>current<0?playTrack(0):go('now')],['Verlauf',()=>go('history')],['Einstellungen',()=>go('settings')],['Über diesen iPod',()=>go('about')],...customMenus.map(m=>[m.title,()=>behaviorWorker?.postMessage({type:'menu',id:m.id})])];
 if(page==='music')return tracks.map((t,i)=>[t.name,()=>playTrack(i)]);
 if(page==='history')return history.map(i=>[tracks[i].name,()=>playTrack(i)]);
 if(page==='settings')return [['Gehäuse: '+(light?'Silber':'Graphit'),()=>{light=!light;document.querySelector('.device').classList.toggle('silver',light);render()}],['Clicker: '+(clicks?'Ein':'Aus'),()=>{clicks=!clicks;render()}],['Zufall: '+(shuffle?'Ein':'Aus'),()=>{shuffle=!shuffle;render()}],['Lautstärke: '+Math.round(volume*100)+' %',()=>go('volume')]];
 return [];
}
function go(nextPage){stack.push({page,selected});page=nextPage;selected=0;render()}
function back(){if(page==='breakout'){snowStop();page='about';render();return;}const prev=stack.pop();page=prev?.page||'root';selected=prev?.selected||0;render()}
function render(){if(page==='breakout'){snowDraw();return;}const titles={root:'iPod',music:'Musik',history:'Verlauf',settings:'Einstellungen',now:'Jetzt läuft',volume:'Lautstärke',about:'Über diesen iPod'};$('screenTitle').textContent=titles[page];$('playState').textContent=playing?'▶':current>=0?'Ⅱ':'';display.replaceChildren();
 const list=menu();selected=Math.max(0,Math.min(selected,list.length-1));
 if(list.length){for(const [i,[title,action]]of list.entries()){const row=document.createElement('button');row.className='menu-row'+(i===selected?' selected':'');row.setAttribute('aria-current',String(i===selected));const name=document.createElement('span');name.textContent=title;const arrow=document.createElement('span');arrow.className='chevron';arrow.textContent='›';row.append(name,arrow);row.onclick=()=>{selected=i;clickSound();action()};display.append(row)}display.children[selected]?.scrollIntoView({block:'nearest'});$('count').textContent=(selected+1)+' von '+list.length;}
 else if(page==='now'&&current>=0){const t=tracks[current];display.innerHTML='<div class="now"><div class="track-top"><div class="cover">♫</div><div class="track-copy"><strong></strong><p></p><p id="audioStatus"></p></div></div><div class="progress"><span id="progress"></span></div><div class="times"><span id="elapsed"></span><span id="duration"></span></div><div class="volume" id="volumeValue"></div></div>';display.querySelector('strong').textContent=t.name;display.querySelector('.track-copy p').textContent=t.artist;$('audioStatus').textContent=playing?'Wiedergabe':'Pausiert';updateProgress();$('count').textContent=(current+1)+' / '+tracks.length;}
 else {const info=document.createElement('div');info.className='info';if(page==='volume'){info.innerHTML='<strong id="volumePercent"></strong><p>Am Rad drehen, um die Lautstärke zu ändern.</p>';info.querySelector('strong').textContent=Math.round(volume*100)+' %';}else if(page==='about'){info.innerHTML='<strong>iPod, neu erlebt.</strong><p>Eine interaktive Hommage von SnowDesktop. Drei eigene Demo-Melodien und deine lokalen Audiodateien.</p>';}else info.textContent='Noch keine Titel abgespielt.';display.append(info);$('count').textContent='SnowDesktop';}
}
function context(){audioContext||=new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();return audioContext}
// MARK: Click Wheel feedback: tactile native bridge, supported vibration and subtle audio
let snowFeedbackAt=0;
function snowFeedback(kind='tick'){
 const now=performance.now(),interval=kind==='tick'?28:45;
 if(now-snowFeedbackAt<interval)return;
 snowFeedbackAt=now;
 try{
  const bridge=window.webkit?.messageHandlers?.snowHaptics;
  if(bridge){bridge.postMessage({type:kind});return}
  if(typeof navigator.vibrate==='function')navigator.vibrate(kind==='tick'?7:kind==='select'?14:10);
 }catch{}
}
function clickSound(kind='tick'){
 snowFeedback(kind);
 if(!clicks||window.snowAudioMuted?.())return;
 try{
  const ctx=context(),o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;
  o.type='triangle';o.frequency.setValueAtTime(kind==='tick'?1150:kind==='select'?950:800,now);
  o.frequency.exponentialRampToValueAtTime(kind==='tick'?750:580,now+.018);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(kind==='tick'?.018:.03,now+.003);
  g.gain.exponentialRampToValueAtTime(.0001,now+.026);
  o.connect(g).connect(ctx.destination);o.start(now);o.stop(now+.03);
 }catch{}
}
function move(n){if(page==='breakout'){snowFeedback('tick');snow.p=Math.max(0,Math.min(200,snow.p+n*5));if(!snow.live)snow.x=snow.p+20;return;}if(page==='now'||page==='volume'){volume=Math.min(1,Math.max(0,volume+n*.04));audio.volume=volume;if(page==='volume')render();else updateProgress();clickSound();return}const list=menu();if(!list.length)return;const nextIndex=Math.max(0,Math.min(list.length-1,selected+n));if(nextIndex!==selected){selected=nextIndex;clickSound();render()}}
function select(){if(page==='breakout'){snowFeedback('select');snowLaunch();return;}if(page==='now')return toggle();if(page==='volume'||page==='about')return back();menu()[selected]?.[1]()}
function stopSynth(){clearInterval(synthTimer);synthTimer=null;for(const n of voiceNodes){try{n.stop()}catch{}}voiceNodes=[];}
function note(ctx,pitch,when,length){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=440*2**((pitch-69)/12);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(volume*.14,when+.015);g.gain.exponentialRampToValueAtTime(.001,when+length);o.connect(g).connect(ctx.destination);o.start(when);o.stop(when+length+.02);voiceNodes.push(o);o.onended=()=>{voiceNodes=voiceNodes.filter(x=>x!==o)}}
function startSynth(){const ctx=context(),t=tracks[current],step=60/t.bpm/2;startTime=performance.now()-elapsed*1000;let beat=Math.floor(elapsed/step);const tick=()=>{if(!playing)return;elapsed=(performance.now()-startTime)/1000;if(elapsed>=64*step){next(1);return}const nowBeat=Math.floor(elapsed/step);if(nowBeat>=beat){const when=ctx.currentTime+.02;note(ctx,t.notes[nowBeat%t.notes.length],when,step*1.8);if(nowBeat%4===0)note(ctx,t.notes[0]-12,when,step*3.8);beat=nowBeat+1}};tick();synthTimer=setInterval(tick,50)}
async function playTrack(i){if(!tracks.length)return;audio.pause();stopSynth();current=(i+tracks.length)%tracks.length;elapsed=0;history=[current,...history.filter(x=>x!==current)].slice(0,30);playing=true;if(page!=='now')go('now');try{const t=tracks[current];if(t.url){audio.src=t.url;audio.volume=volume;await audio.play()}else startSynth();message('')}catch{playing=false;message('Tippe auf ▶Ⅱ, um die Wiedergabe zu starten.')}render();emitBehavior('track')}
async function toggle(){if(current<0)return playTrack(0);if(playing){playing=false;if(tracks[current].url)audio.pause();else{elapsed=(performance.now()-startTime)/1000;stopSynth()}}else{playing=true;try{if(tracks[current].url)await audio.play();else startSynth()}catch{playing=false;message('Die Wiedergabe konnte nicht gestartet werden.')}}render();emitBehavior(playing?'play':'pause')}
function next(direction){if(!tracks.length)return;playTrack(shuffle?Math.floor(Math.random()*tracks.length):(current+direction+tracks.length)%tracks.length)}
function action(name){if(page==='breakout'){snowFeedback(name==='select'?'select':'button');if(name==='back')back();else if(name==='select')snowLaunch();else if(name==='previous')move(-1);else if(name==='next')move(1);else if(name==='play'){snow.pause=!snow.pause;snowMusicSync()}return;}emitBehavior(name);clickSound(name==='select'?'select':'button');if(name==='back')back();if(name==='select')select();if(name==='play')toggle();if(name==='previous')current<0?move(-1):next(-1);if(name==='next')current<0?move(1):next(1)}
// Keep pointer capture on the wheel, then interpret a non-drag release as a button press.
let gesture=null,suppressClickUntil=0;
const angle=e=>{const b=wheel.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)};
wheel.addEventListener('pointerdown',e=>{if(e.button!==0)return;const b=wheel.getBoundingClientRect(),r=Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);gesture={id:e.pointerId,last:angle(e),sum:0,distance:0,ring:r>b.width*.205,action:e.target.closest('[data-action]')?.dataset.action};wheel.setPointerCapture(e.pointerId);wheel.focus({preventScroll:true});e.preventDefault()});
// MARK: Smooth Click Wheel - coalesced touch events, animation-frame updates
let wheelPending=0,wheelFrame=0;
function flushWheel(){wheelFrame=0;const steps=wheelPending;wheelPending=0;if(steps)move(steps)}
wheel.addEventListener('pointermove',e=>{
 if(!gesture||gesture.id!==e.pointerId||!gesture.ring)return;
 const samples=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];
 for(const sample of samples.length?samples:[e]){
  const a=angle(sample);let d=a-gesture.last;
  if(d>Math.PI)d-=Math.PI*2;
  if(d< -Math.PI)d+=Math.PI*2;
  // Reject implausible jumps from lost tracking.
  if(Math.abs(d)>1.1){gesture.last=a;continue}
  gesture.last=a;gesture.sum+=d;gesture.distance+=Math.abs(d);
 }
 const threshold=page==='breakout'?.105:.19;
 const steps=Math.trunc(gesture.sum/threshold);
 if(steps){gesture.sum-=steps*threshold;wheelPending+=Math.max(-12,Math.min(12,steps));if(!wheelFrame)wheelFrame=requestAnimationFrame(flushWheel)}
 e.preventDefault();
},{passive:false});
wheel.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;if(wheelFrame){cancelAnimationFrame(wheelFrame);flushWheel();}const g=gesture;gesture=null;suppressClickUntil=performance.now()+400;if(g.distance<.15&&g.action)action(g.action);if(wheel.hasPointerCapture(e.pointerId))wheel.releasePointerCapture(e.pointerId)});
wheel.addEventListener('pointercancel',()=>{if(wheelFrame){cancelAnimationFrame(wheelFrame);wheelFrame=0;wheelPending=0}gesture=null;suppressClickUntil=performance.now()+400});wheel.addEventListener('lostpointercapture',()=>{gesture=null});
wheel.addEventListener('click',e=>{if(performance.now()<suppressClickUntil)return;const a=e.target.closest('[data-action]')?.dataset.action;if(a)action(a)});
wheel.addEventListener('wheel',e=>{e.preventDefault();if(Math.abs(e.deltaY)>2)move(Math.sign(e.deltaY))},{passive:false});
wheel.addEventListener('keydown',e=>{if(e.target!==wheel&&['Enter',' '].includes(e.key))return;const keys={ArrowDown:()=>move(1),ArrowUp:()=>move(-1),ArrowRight:()=>move(1),ArrowLeft:()=>move(-1),Enter:select,Escape:back,Backspace:back,' ':toggle};if(keys[e.key]){e.preventDefault();keys[e.key]()}});
$('files').addEventListener('change',e=>{let added=0;for(const file of e.target.files){if(tracks.length>=203)break;if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name))continue;tracks.push({name:file.name.replace(/\.[^.]+$/,''),artist:'Deine Musik · nur auf diesem Gerät',url:URL.createObjectURL(file)});added++}message(added?added+' Titel hinzugefügt. Wähle sie unter Musik aus.':'Keine unterstützten Audiodateien ausgewählt.');go('music');selected=tracks.length-added;render();e.target.value=''});
function time(n){if(!Number.isFinite(n))return '–:––';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function updateProgress(){if(page!=='now'||current<0)return;const t=tracks[current],pos=t.url?audio.currentTime:playing?(performance.now()-startTime)/1000:elapsed,duration=t.url?audio.duration:64*60/t.bpm/2;$('elapsed').textContent=time(pos);$('duration').textContent=time(duration);$('progress').style.width=(Number.isFinite(duration)&&duration>0?Math.min(100,pos/duration*100):0)+'%';$('volumeValue').textContent='Lautstärke '+Math.round(volume*100)+' % · Rad drehen'}
setInterval(()=>{$('screenClock').textContent=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});updateProgress()},500);
window.addEventListener('pagehide',()=>{audio.pause();stopSynth();for(const t of tracks)if(t.url)URL.revokeObjectURL(t.url)});render();

// MARK: Restricted function bridge. Custom code cannot access the device DOM.
try{
 const params=new URLSearchParams(location.search),query=new URLSearchParams();
 for(const key of ['preview','revision'])if(params.has(key))query.set(key,params.get(key));
 behaviorWorker=new Worker('/functions/ipod-behavior.js?'+query.toString());
 let lastPong=Date.now(),windowStart=Date.now(),messages=0;
 const stopBehavior=reason=>{behaviorReady=false;behaviorWorker?.terminate();customMenus=[];clearInterval(watchdog);message(reason);render()};
 const watchdog=setInterval(()=>{if(Date.now()-lastPong>10000)return stopBehavior('Eigene Funktionen reagieren nicht. Der iPod bleibt mit seinen Standardfunktionen bedienbar.');behaviorWorker.postMessage({type:'ping'})},2000);
 behaviorWorker.onmessage=({data:d})=>{
  if(!d||typeof d!=='object')return;
  if(Date.now()-windowStart>1000){messages=0;windowStart=Date.now()}
  if(++messages>100)return stopBehavior('Eigene Funktionen gestoppt: zu viele Befehle.');
  if(d.type==='pong'){lastPong=Date.now();return}
  if(d.type==='ready'){behaviorReady=true;emitBehavior('ready');return}
  if(d.type==='error')return stopBehavior('Funktionscode: '+String(d.message).slice(0,200));
  if(d.type==='menu'&&customMenus.length<20&&Number.isInteger(d.id)&&typeof d.title==='string'){customMenus.push({id:d.id,title:d.title.slice(0,60)});render()}
  if(d.type==='play'&&Number.isInteger(d.value)&&d.value>=0&&d.value<tracks.length)playTrack(d.value);
  if(d.type==='pause'&&playing)toggle();
  if(d.type==='next')next(1);if(d.type==='previous')next(-1);
  if(d.type==='volume'&&Number.isFinite(d.value)){volume=Math.max(0,Math.min(1,d.value));audio.volume=volume;render()}
  if(d.type==='shuffle'&&typeof d.value==='boolean'){shuffle=d.value;render()}
  if(d.type==='message'&&typeof d.value==='string')message(d.value.slice(0,300));
 };
 behaviorWorker.onerror=()=>stopBehavior('Eigene Funktionen konnten nicht geladen werden. Der Standard-iPod bleibt verfügbar.');
 addEventListener('pagehide',()=>{clearInterval(watchdog);behaviorWorker?.terminate()});
}catch{message('Eigene Funktionen werden in diesem Browser nicht unterstützt. Die Standardfunktionen bleiben verfügbar.')}

// MARK: Secret SnowBreakout, five taps on About display
const snow={p:100,x:120,y:115,vx:1.8,vy:-2.5,live:false,pause:false,lives:3,level:1,score:0,best:0,bricks:[],canvas:null,frame:0,last:0};
let snowTaps=0,snowTapAt=0;
// MARK: Five-tap secret - capture real touch input anywhere on iPod LCD
const snowScreen=display.closest('.screen')||display;
snowScreen.addEventListener('pointerdown',e=>{
 if(page!=='about'){snowTaps=0;return}
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const t=performance.now();
 snowTaps=t-snowTapAt>2400?1:snowTaps+1;
 snowTapAt=t;
 if(snowTaps>=5){snowTaps=0;e.preventDefault();snowStart()}
},{capture:true,passive:false});
function snowBricks(){snow.bricks=[];let rows=Math.min(6,2+Math.floor((snow.level-1)/2));for(let r=0;r<rows;r++)for(let c=0;c<10;c++)snow.bricks.push({x:4+c*23,y:12+r*11,hp:snow.level>=8&&r===0?2:1,row:r})}
function snowReset(){snow.live=false;snow.x=snow.p+20;snow.y=115}
function snowStop(){snowMusicStop();cancelAnimationFrame(snow.frame);snow.frame=0;snow.canvas=null}
function snowStart(){snowStop();page='breakout';Object.assign(snow,{p:100,score:0,lives:3,level:1,pause:false});try{snow.best=Number(localStorage.getItem('snowbreakout-best'))||0}catch{}snowBricks();snowReset();$('screenTitle').textContent='SnowBreakout';$('playState').textContent='';display.replaceChildren();let c=document.createElement('canvas');c.width=240;c.height=140;c.style.cssText='display:block;width:100%;height:100%;touch-action:none;background:#0a1832';display.append(c);snow.canvas=c;const aim=e=>{let r=c.getBoundingClientRect();snow.p=Math.max(0,Math.min(200,(e.clientX-r.left)/r.width*240-20));if(!snow.live)snow.x=snow.p+20};c.addEventListener('pointerdown',e=>{aim(e);snowLaunch()});c.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')aim(e)});snow.last=performance.now();snow.frame=requestAnimationFrame(snowTick);snowMusicStart()}
function snowLaunch(){snowMusicStart();if(snow.lives<=0){snowStart();return}snow.pause=false;if(snow.live)return;let v=Math.min(5.6,2.2+snow.level*.18);snow.vx=v*.65;snow.vy=-v;snow.live=true}
function snowSave(){if(snow.score>snow.best){snow.best=snow.score;try{localStorage.setItem('snowbreakout-best',String(snow.best))}catch{}}}
function snowTick(now){if(page!=='breakout')return;let g=snow,dt=Math.min(2,Math.max(.1,(now-g.last)/16.67||1));g.last=now;if(g.live&&!g.pause&&g.lives>0){let ox=g.x,oy=g.y;g.x+=g.vx*dt;g.y+=g.vy*dt;if(g.x<3){g.x=3;g.vx=Math.abs(g.vx)}if(g.x>237){g.x=237;g.vx=-Math.abs(g.vx)}if(g.y<3){g.y=3;g.vy=Math.abs(g.vy)}if(g.vy>0&&oy<=120&&g.y+3>=120&&g.x>=g.p-3&&g.x<=g.p+43){let v=Math.min(6.2,2.9+g.level*.17),h=Math.max(-1,Math.min(1,(g.x-g.p-20)/20));g.vx=h*v*.87;g.vy=-Math.sqrt(Math.max(1,v*v-g.vx*g.vx));g.y=117}for(const b of g.bricks){if(b.hp<=0)continue;if(g.x+3>=b.x&&g.x-3<=b.x+21&&g.y+3>=b.y&&g.y-3<=b.y+8){b.hp--;if(b.hp===0){g.score+=g.level*10;snowSave()}if(ox+3<=b.x||ox-3>=b.x+21)g.vx=-g.vx;else g.vy=-g.vy;break}}if(g.y>143){g.lives--;snowReset();snowSave()}if(g.lives>0&&g.bricks.every(b=>b.hp<=0)){g.level++;snowBricks();snowReset();snowSave()}}snowDraw();g.frame=requestAnimationFrame(snowTick)}
const breakoutLabels = {
 de: ['SPIEL VORBEI', 'PAUSE', 'MITTE: START', 'MITTE: NEUSTART'],
 en: ['GAME OVER', 'PAUSED', 'CENTER: START', 'CENTER: RESTART'],
 th: ['จบเกม', 'หยุดชั่วคราว', 'กดปุ่มกลางเพื่อเริ่ม', 'กดปุ่มกลางเพื่อเริ่มใหม่'],
 ja: ['ゲームオーバー', '一時停止', '中央を押して開始', '中央を押して再開'],
 ko: ['게임 종료', '일시 정지', '가운데 버튼으로 시작', '가운데 버튼으로 다시 시작']
};
function gameLabels() {
 const language = document.documentElement.lang.split('-')[0];
 return breakoutLabels[language] || breakoutLabels.en;
}
function snowDraw(){let g=snow,c=g.canvas;if(!c)return;let x=c.getContext('2d');x.fillStyle='#0a1832';x.fillRect(0,0,240,140);let colors=['#ff8c7b','#ffce71','#83e2b1','#7bc9ff','#d7a1ff','#f3b5e4'];for(let b of g.bricks)if(b.hp>0){x.fillStyle=b.hp>1?'#fff':colors[b.row%6];x.fillRect(b.x,b.y,21,8)}x.fillStyle='#dbeafe';x.fillRect(g.p,122,40,6);x.fillStyle='#fff';x.beginPath();x.arc(g.live?g.x:g.p+20,g.live?g.y:115,3,0,Math.PI*2);x.fill();let label=g.lives<=0?gameLabels()[0]:g.pause?gameLabels()[1]:!g.live?gameLabels()[2]:'';if(label){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(10,76,220,36);x.fillStyle='#fff';x.font='bold 12px sans-serif';x.textAlign='center';x.fillText(label,120,91);if(g.lives<=0){x.font='10px sans-serif';x.fillText(gameLabels()[3],120,105)}}$('count').textContent='L'+g.level+' · '+g.score+' P · ♥'+g.lives}


// MARK: Mobile iPod enlarged focus mode
(()=>{
 const device=document.querySelector('.device');if(!device)return;

 const button=document.createElement('button');button.type='button';button.className='snow-zoom';button.textContent='⛶ iPod vergrößern';button.setAttribute('aria-pressed','false');device.before(button);
 let active=false,parentOverflow='',parentOverscroll='';
 function focusMode(on){
  active=on;document.body.classList.toggle('snow-focus',on);
  button.textContent=on?'✕ Vergrößerung beenden':'⛶ iPod vergrößern';button.setAttribute('aria-pressed',String(on));
  try{if(window.parent!==window){const root=window.parent.document.documentElement;if(on){parentOverflow=root.style.overflow;parentOverscroll=root.style.overscrollBehavior;root.style.overflow='hidden';root.style.overscrollBehavior='none'}else{root.style.overflow=parentOverflow;root.style.overscrollBehavior=parentOverscroll}}}catch{}
 }
 button.addEventListener('click',()=>focusMode(!active));
 addEventListener('keydown',e=>{if(e.key==='Escape'&&active)focusMode(false)});
 addEventListener('pagehide',()=>{if(active)focusMode(false)});
 device.addEventListener('touchmove',e=>{if(active&&!e.target.closest('.display'))e.preventDefault()},{passive:false});
})();

// MARK: Original retro 8-bit action soundtrack for SnowBreakout
// Original notes and rhythms; no copyrighted game melody.
const snowMusic={ctx:null,timer:null,step:0,next:0,playing:false};
const snowMelody=[76,79,83,79,74,79,81,79,76,83,86,83,79,76,74,71,76,79,83,88,86,83,79,81,74,76,79,83,81,79,76,74];
const snowBass=[40,40,43,43,45,45,38,38];
function snowNote(midi,time,duration,type,level){
 const m=snowMusic,ctx=m.ctx;if(!ctx)return;
 const osc=ctx.createOscillator(),gain=ctx.createGain();
 osc.type=type;osc.frequency.setValueAtTime(440*Math.pow(2,(midi-69)/12),time);
 gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(level,time+.008);
 gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
 osc.connect(gain).connect(ctx.destination);osc.start(time);osc.stop(time+duration+.012);
}
function snowMusicStep(){
 const m=snowMusic;if(!m.ctx||!m.playing||page!=='breakout'||snow.pause||snow.lives<=0)return;
 const tempo=Math.min(172,128+snow.level*5),stepLength=60/tempo/2;
 while(m.next<m.ctx.currentTime+.11){
  const i=m.step++,j=i%snowMelody.length;
  if(j%4!==3)snowNote(snowMelody[j],m.next,stepLength*.78,'square',.018);
  if(i%2===0)snowNote(snowBass[Math.floor(i/4)%snowBass.length],m.next,stepLength*1.6,'triangle',.034);
  if(i%4===2)snowNote(60,m.next,stepLength*.12,'sawtooth',.006);
  m.next+=stepLength;
 }
}
function snowMusicStart(){
 if(window.snowAudioMuted?.())return;
 const m=snowMusic;if(m.timer)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  m.ctx=new Audio();m.ctx.resume().catch(()=>{});
  m.step=0;m.next=m.ctx.currentTime+.035;m.playing=true;
  m.timer=setInterval(snowMusicStep,35);
 }catch{}
}
function snowMusicSync(){
 if(window.snowAudioMuted?.())return;
 const m=snowMusic;if(!m.ctx)return;
 m.playing=!snow.pause&&snow.lives>0;
 if(m.playing){m.next=m.ctx.currentTime+.035;m.ctx.resume().catch(()=>{})}
}
function snowMusicStop(){
 const m=snowMusic;if(m.timer)clearInterval(m.timer);m.timer=null;m.playing=false;
 if(m.ctx){const ctx=m.ctx;m.ctx=null;ctx.close().catch(()=>{})}
}

// MARK: HOLD switch - global audio mute for iPod, games, clicks and music
(()=>{
 const hold=document.querySelector('.hold-line');
 if(!hold)return;
 const style=document.createElement('style');
 style.textContent=".hold-line{z-index:15!important;cursor:pointer!important;pointer-events:auto!important;touch-action:manipulation!important;padding:5px 9px!important;min-height:26px!important;gap:8px!important}.hold-line i{transition:transform .16s ease,box-shadow .16s ease!important}.hold-line.snow-muted i{transform:translateX(8px)!important;box-shadow:inset -12px 0 #e8a15a!important}.hold-line.snow-muted span{color:#f5c38c!important}.hold-line:focus-visible{outline:2px solid #78bfff;outline-offset:2px}";
 document.head.append(style);
 hold.setAttribute('role','switch');hold.setAttribute('tabindex','0');hold.setAttribute('aria-label','iPod Ton stummschalten');hold.setAttribute('aria-checked','false');hold.setAttribute('title','HOLD: Ton an / aus');
 let muted=false;
 const prior=window.snowAudioMuted;
 window.snowAudioMuted=()=>muted;
 function toggle(){
  muted=!muted;hold.classList.toggle('snow-muted',muted);hold.setAttribute('aria-checked',String(muted));
  hold.setAttribute('aria-label',muted?'iPod Ton einschalten':'iPod Ton stummschalten');
  audio.muted=muted;
  try{if(audioContext){if(muted)audioContext.suspend().catch(()=>{});else audioContext.resume().catch(()=>{})}}catch{}
  try{if(snowMusic.ctx){if(muted)snowMusic.ctx.suspend().catch(()=>{});else if(!snow.pause)snowMusic.ctx.resume().catch(()=>{})}}catch{}
  message(muted?'🔇 iPod stumm':'🔊 iPod Ton eingeschaltet');
 }
 hold.addEventListener('click',toggle);
 hold.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}});
})();

