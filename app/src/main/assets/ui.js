(function(){
 // theme button: system -> light -> dark
 var K='listen-type-theme',btn=document.getElementById('themeBtn'),modes=['system','light','dark'];
 var rays='';for(var i=0;i<8;i++)rays+='<line x1="12" y1="1.5" x2="12" y2="4" transform="rotate('+i*45+' 12 12)"/>';
 var icons={light:'<circle cx="12" cy="12" r="5"/>'+rays,dark:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z"/>',
  system:'<circle cx="12" cy="12" r="9" fill="none"/><path d="M12 3a9 9 0 0 1 0 18z"/>'};
 function mode(){try{return localStorage.getItem(K)||'system'}catch(e){return'system'}}
 function draw(){var m=mode();btn.innerHTML='<svg viewBox="0 0 24 24">'+icons[m]+'</svg>';btn.setAttribute('aria-label','Theme: '+m);btn.title='Theme: '+m}
 function applyTheme(){
  if(window.__theme){window.__theme();return}
  var m=mode(),r=document.documentElement,dark=m==='dark'||(m==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  if(m==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',m);
  r.style.colorScheme=dark?'dark':'light';
 }
 btn.onclick=function(){var m=modes[(modes.indexOf(mode())+1)%3];try{localStorage.setItem(K,m)}catch(e){}applyTheme();draw()};
 if(window.matchMedia){var mq=window.matchMedia('(prefers-color-scheme: dark)'),onSystemTheme=function(){if(mode()==='system')applyTheme()};if(mq.addEventListener)mq.addEventListener('change',onSystemTheme);else if(mq.addListener)mq.addListener(onSystemTheme)}
 applyTheme();
 draw();
 // last 7 days: practice minutes and accuracy
 var box=document.createElement('div');box.className='week';
 var stats=document.getElementById('statsCard');stats.insertBefore(box,stats.querySelector('.attempt-chart'));
 var last='';
 function week(){try{var t=today(),d=[],max=1;
  for(var n=6;n>=0;n--){var r=S.history[t-n]||{};var min=Math.round((r.seconds||0)/60);max=Math.max(max,min);
   d.push({min:min,acc:r.attempts?Math.round(100*r.correct/r.attempts):null,day:'SMTWTFS'[new Date((t-n)*864e5).getUTCDay()]})}
  var sig=JSON.stringify(d);if(sig===last)return;last=sig;
  box.innerHTML='<strong>7 days · minutes <small>/ accuracy</small></strong><div class="bars">'+d.map(function(x){
   return '<div><b>'+x.min+'</b><i style="height:'+Math.max(3,x.min/max*70)+'px"></i><span>'+x.day+'</span><small>'+(x.acc==null?'–':x.acc+'%')+'</small></div>'}).join('')+'</div>'}catch(e){}}
 week();setInterval(week,5000);
})();
(function(){
 // answer box wraps and grows
 var a=document.getElementById('ans'),d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
 function grow(){a.style.height='auto';if(a.scrollHeight)a.style.height=a.scrollHeight+2+'px'}
 Object.defineProperty(a,'value',{get:function(){return d.get.call(a)},set:function(v){d.set.call(a,v);grow()}});
 a.addEventListener('input',function(){var v=d.get.call(a);if(/[\r\n]/.test(v))d.set.call(a,v.replace(/[\r\n]+/g,' '));grow()});
 a.addEventListener('focus',grow);window.addEventListener('resize',grow);
 // icon buttons
 var svg=function(p){return'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'};
 var icons={speak:['Play',svg('<path class="fill" d="M8 5v14l11-7z"/>')+'<span class="eq"><i></i><i></i><i></i><i></i></span><span class="spin"></span>'],
  stopSpeak:['Stop',svg('<rect class="fill" x="6" y="6" width="12" height="12" rx="2"/>')],
  check:['Submit',svg('<path pathLength="1" d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>')],
  reveal:["I don't know",svg('<path pathLength="1" d="M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18v.100"/>')]};
 Object.keys(icons).forEach(function(id){var b=document.getElementById(id);b.innerHTML=icons[id][1];b.classList.add('ico');
  b.setAttribute('aria-label',icons[id][0]);
  b.addEventListener('click',function(){b.classList.remove('tap');void b.offsetWidth;b.classList.add('tap')})});
 // playback state lives in the Play button; the text bar only returns for errors
 var bar=document.getElementById('playbackStatus'),play=document.getElementById('speak');
 function sync(){play.dataset.state=bar.dataset.state}
 new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['data-state']});sync();
})();
(function(){
 var play=document.getElementById('speak'),row=play.parentElement,c=document.getElementById('check'),r=document.getElementById('reveal'),old=c.parentElement;
 row.classList.add('actions');row.insertBefore(c,document.getElementById('stopSpeak').nextSibling);row.insertBefore(r,c.nextSibling);
 if(!old.children.length)old.remove();
})();
(function(){
 var card=document.getElementById('customCard'),sum=card.querySelector('summary'),PAGE=30;
 Array.prototype.some.call(sum.childNodes,function(n){if(n.nodeType===3&&n.textContent.trim()){n.textContent='Sentences';return true}});
 var el=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 var manage=el('details','manage');manage.appendChild(el('summary','','＋ Add · backup · reset'));
 Array.prototype.slice.call(card.childNodes).forEach(function(n){if(n!==sum)manage.appendChild(n)});
 var chips=el('div','chips'),wrap=el('div','slist-wrap'),list=el('div','slist'),up=el('button','up','↑');
 up.type='button';up.hidden=true;up.setAttribute('aria-label','Go to top');
 wrap.appendChild(list);wrap.appendChild(up);[chips,wrap,manage].forEach(function(e){card.appendChild(e)});
 var rows=[],shown=0,filter='all',sig='',open={};
 var names={all:'All',fix:'Mistakes',new:'New',done:'Done'};
 Object.keys(names).forEach(function(k){var b=el('button','',names[k]);b.type='button';b.dataset.k=k;
  b.onclick=function(){filter=k;sig='';shown=0;list.scrollTop=0;refresh()};chips.appendChild(b)});
 function build(){
  var now=cur||(prac&&prac.t),fam=knownFamilies(),target=targetLoad(),c=core();
  var items=all().map(function(s){var k=S.cards[s],st=!k?'new':errorCard(k)?'fix':isDue(s,k)?'due':'done';
   var score=st==='fix'?weak(s):st==='new'?fit(s,target,fam)+Math.min(3,newGain(s))*.3+(c.has(s)?.3:0):0;
   return{s:s,st:st,score:score}});
  // likely next: rest of the current lesson, then due mistakes, then best new ones
  var by=function(st){return items.filter(function(i){return i.st===st}).sort(function(a,b){return b.score-a.score})};
  var queue=[];lesson.concat(by('fix').filter(function(i){return isDue(i.s,S.cards[i.s])}).slice(0,1).map(function(i){return i.s}),
   by('new').slice(0,4).map(function(i){return i.s})).forEach(function(s){if(s!==now&&queue.indexOf(s)<0&&queue.length<3&&!(S.cards[s]&&!errorCard(S.cards[s])))queue.push(s)});
  var rank={now:0,next:1,fix:2,due:3,new:4,done:5};
  items.forEach(function(i){i.kind=i.st;var q=queue.indexOf(i.s);if(i.s===now){i.st='now';i.score=0}else if(q>=0){i.st='next';i.score=-q}});
  items.sort(function(a,b){return rank[a.st]-rank[b.st]||b.score-a.score});
  var n={all:items.length,fix:0,new:0,done:0};items.forEach(function(i){n[i.kind==='due'?'fix':i.kind]++});
  Array.prototype.forEach.call(chips.children,function(b){b.textContent=names[b.dataset.k]+' '+n[b.dataset.k]});
  return filter==='all'?items:items.filter(function(i){return filter==='fix'?i.kind==='fix'||i.kind==='due':i.kind===filter})}
 var tags={now:'▶ Now',next:'Next',fix:'✗ Fix',due:'↻ Due',new:'New',done:'✓'};
 function row(i){var r=el('div','srow '+i.st),text=el('span');
  // unheard sentences stay masked so dictation is not spoiled
  var hide=i.st==='now'||(i.kind==='new'&&!open[i.s]);
  text.textContent=hide?i.s.replace(/[A-Za-z0-9]/g,'•'):i.s;
  r.appendChild(el('b','',tags[i.st]));r.appendChild(text);
  if(hide&&i.st!=='now')r.onclick=function(){open[i.s]=1;text.textContent=i.s};
  return r}
 function more(){var f=document.createDocumentFragment();rows.slice(shown,shown+PAGE).forEach(function(i){f.appendChild(row(i))});
  shown=Math.min(rows.length,shown+PAGE);list.appendChild(f)}
 function refresh(){if(!card.open)return;try{
  var s=[filter,cur,prac&&prac.t,S.tot,all().length,Object.keys(S.cards).length].join('|');if(s===sig)return;sig=s;
  var keep=Math.max(PAGE,shown),top=list.scrollTop;rows=build();list.innerHTML='';shown=0;
  while(shown<Math.min(keep,rows.length))more();if(!rows.length)list.appendChild(el('div','mu','Nothing here yet.'));list.scrollTop=top;
  Array.prototype.forEach.call(chips.children,function(b){b.classList.toggle('on',b.dataset.k===filter)})}catch(e){console.error(e)}}
 list.onscroll=function(){if(list.scrollTop+list.clientHeight>list.scrollHeight-200&&shown<rows.length)more();up.hidden=list.scrollTop<300};
 up.onclick=function(){list.scrollTo({top:0,behavior:'smooth'})};
 card.addEventListener('toggle',function(){if(card.open)refresh();else{shown=0;sig='';filter='all';open={};list.innerHTML='';up.hidden=true}});
 setInterval(refresh,1500);refresh();
})();
(function(){
 var A=window.AndroidApp,play='https://play.google.com/store/apps/details?id=me.biplobsd.listentype',mail='mailto:biplobsd11@gmail.com?subject=Listen%20%26%20Type',web='https://biplobsd.me/apps/listentype/';
 var svg=function(p){return'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'};
 var link=function(href,label,p){return'<a href="'+href+'" aria-label="'+label+'" title="'+label+'">'+svg(p)+'</a>'};
 var meta=document.querySelector('meta[name="lt-version"]'),version=A?A.version():(meta&&meta.getAttribute('content'))||'';
 var who=(version?'v'+version+' · ':'')+(A?'':'Web · ')+'Biplob Sutradhar · SpeedOut Lab';
 var s=document.createElement('details');s.className='card about';
 s.innerHTML='<summary class="section-summary">About</summary><div class="who"><img src="icon.png" alt=""><span><b>Listen &amp; Type</b><small>'+who+'</small></span></div><nav>'+
  link(mail,'Email','<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>')+
  link('https://github.com/biplobsd','GitHub','<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>')+
  link(play,'Rate us','<path d="M12 3l2.800 5.700 6.200.9-4.500 4.400 1.100 6.200L12 17.300l-5.600 2.900 1.100-6.200L3 9.600l6.200-.9z"/>')+
  link(mail+'%20bug','Report a problem','<rect x="8" y="7" width="8" height="13" rx="4"/><path d="M9 4l2 3M15 4l-2 3M8 11H4M8 16H4M16 11h4M16 16h4"/>')+
  link('https://biplobsd.me/privacy','Privacy policy','<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>')+
  '<button type="button" aria-label="Share app" title="Share app">'+svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 10.500l6.800-4M8.600 13.500l6.800 4"/>')+'</button></nav><div class="mu small share-msg" role="status" aria-live="polite"></div>';
 document.getElementById('practicePanel').after(s);
 var shareBtn=s.querySelector('button'),shareMsg=s.querySelector('.share-msg'),shareTimer;
 function flash(msg){clearTimeout(shareTimer);shareBtn.title=msg;shareBtn.setAttribute('aria-label',msg);shareMsg.textContent=msg;shareTimer=setTimeout(function(){shareBtn.title='Share app';shareBtn.setAttribute('aria-label','Share app');shareMsg.textContent=''},2400)}
 function legacyCopy(text){
  try{var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();return ok?Promise.resolve():Promise.reject(new Error('copy failed'))}catch(e){return Promise.reject(e)}
 }
 function copyText(text){if(navigator.clipboard&&navigator.clipboard.writeText){try{return navigator.clipboard.writeText(text).catch(function(){return legacyCopy(text)})}catch(e){}}return legacyCopy(text)}
 shareBtn.onclick=function(){var t='Listen & Type: '+play;if(A){A.share(t);return}
  if(navigator.share){try{var p=navigator.share({title:'Listen & Type',text:t,url:web});if(p&&p.catch)p.catch(function(){});return}catch(e){}}
  copyText(web).then(function(){flash('Link copied')}).catch(function(){flash('Copy this link: '+web)})};
})();
(function(){
 // On the web, seed the bundled content pack and remember an intentional clear.
 var A=window.AndroidApp;if(A)return;
 var CK='listen-type-content-v1',CLEARED='listen-type-web-cleared';
 function cleared(){try{return localStorage.getItem(CLEARED)==='1'}catch(e){return false}}
 function markCleared(v){try{if(v)localStorage.setItem(CLEARED,'1');else localStorage.removeItem(CLEARED)}catch(e){}}
 function hasContent(){try{return !!localStorage.getItem(CK)}catch(e){return false}}
 if(!hasContent()&&!cleared()){
  fetch('./content.json').then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(raw){
   if(hasContent()||cleared())return;
   var pack=normalizePack(raw);applyContent(pack);saveContent();refreshAfterContent();
  }).catch(function(e){if(window.console&&console.warn)console.warn('Content pack not loaded:',e&&e.message||e)});
 }
 function wrap(id,after){var el=document.getElementById(id);if(!el||typeof el.onclick!=='function')return;var old=el.onclick;el.onclick=function(ev){var res=old.call(this,ev);if(after)after.call(this,res);return res}}
 wrap('packClear',function(){if(contentCount()===0)markCleared(true)});
 wrap('packReplace',function(){markCleared(false)});
 wrap('packMerge',function(){markCleared(false)});
 wrap('wordsAdd',function(){if(hasContent())markCleared(false)});
})();
(function(){
 var bar=document.getElementById('goalBar'),b=document.createElement('button');b.type='button';b.id='timerBtn';
 var pause='<path d="M8 5v14M16 5v14"/>',go='<path d="M8 5l11 7-11 7z"/>';
 function draw(){var p=!!window.timerPaused;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(p?go:pause)+'</svg>';
  b.setAttribute('aria-label',p?'Resume timer':'Pause timer');bar.classList.toggle('held',p)}
 b.onclick=function(){window.timerPaused=!window.timerPaused;draw()};
 bar.querySelector('.goal-top').appendChild(b);draw();
})();
/* guided tour: welcome sheet, spotlight steps, voice with word highlight */
(function(){
var KEY='lt-tour-v1',root,card,spot,i,muted=false,cur,raf,timers=[];
function svg(d,c){return '<svg class="'+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'}
var P={ear:'M4 14v-2a8 8 0 0116 0v2M4 14h4v6H6a2 2 0 01-2-2zM20 14h-4v6h2a2 2 0 002-2z',pen:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',up:'M3 17l6-6 4 4 8-8M15 7h6v6',clock:'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18',vol:'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6',off:'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6',box:'M4 8l8-5 8 5v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'};
var rows=[['ear','Sharper listening','Catch every sound and ending.'],['pen','Confident spelling','Missed words come back for practice.'],['up','A daily habit','Small sessions, visible progress.']];
var steps=[['goalBar','clock','Your goal time',"Choose your *daily goal*. The clock runs only while you *practise*. Try it now: *pick a time*."],
['play','ear','Listen and type',"Tap *Play*, *type* what you hear, then *send* it. Go on, *try Play* now."],
['progressCard','up','Vocabulary progress',"Every *right answer* grows your *word bank*. Watch it climb, *day by day*."]];
/* drawn icons replace the emoji already in the page */
function clean(id,d){var e=document.querySelector(id);if(!e)return;var n=e.firstChild;while(n&&!(n.nodeType==3&&n.textContent.trim()))n=n.nextSibling;if(!n)return;n.textContent=n.textContent.replace(/^[^A-Za-z']+/,'');var s=document.createElement('span');s.innerHTML=svg(P[d],'ic');e.insertBefore(s,n);s.appendChild(n)}
clean('header h1','ear');clean('#play summary','ear');clean('.goal-label','clock');
var box=document.getElementById('emptyIcon');if(box)box.innerHTML=svg(P.box,'ic');
var audio=new Audio(),tick;
function stop(){clearInterval(tick);audio.pause()}
function say(n,spans,lead){stop();if(muted){[].forEach.call(spans,function(x){x.className='in'});return}
var w=[].map.call(spans,function(x){var t=x.textContent;return t.length+2+(/[.!?]$/.test(t)?7:/[,:]$/.test(t)?4:0)}),all=w.reduce(function(a,b){return a+b},lead||0);
audio.src='voice/g'+n+'.mp3';var p=audio.play();if(p)p.catch(function(){[].forEach.call(spans,function(x){x.className='in'})});
tick=setInterval(function(){var at=audio.duration?audio.currentTime/audio.duration*all:0,sum=lead||0;[].forEach.call(spans,function(x,k){var from=sum;sum+=w[k];x.className=audio.ended?'in':at>=from?(at<sum?'in now':'in'):''});if(audio.ended)clearInterval(tick)},60)}
function wave(el){var r=el.getBoundingClientRect(),w=document.createElement('div');w.className='tr-wave';w.style.left=r.left+r.width/2+'px';w.style.top=r.top+r.height/2+'px';document.body.appendChild(w);setTimeout(function(){w.remove()},950)}
function scrollTo_(y){var a=window.scrollY,t0=performance.now();y=Math.max(0,y);(function f(t){var k=Math.max(0,Math.min(1,(t-t0)/600)),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;window.scrollTo(0,a+(y-a)*e);if(k<1)requestAnimationFrame(f)})(t0)}
function close(){if(!root)return;stop();cancelAnimationFrame(raf);try{localStorage.setItem(KEY,'1')}catch(e){}
var old=root;root=spot=null;old.style.transition='opacity .4s';old.style.opacity=0;old.style.pointerEvents='none';var c=old.querySelector('.tr-card');c.style.transition='transform .4s ease-in';c.style.transform='translateY(110%)';c.style.pointerEvents='none';
setTimeout(function(){old.remove();document.body.classList.remove('touring');document.body.style.paddingBottom=''},650);scrollTo_(0)}
function drag(c){var y=null,d=0;
c.addEventListener('pointerdown',function(e){y=e.clientY;d=0});
c.addEventListener('pointermove',function(e){if(y===null)return;d=Math.max(0,e.clientY-y);if(d>8){c.setPointerCapture(e.pointerId);c.style.animation='none';c.style.transition='none';c.style.transform='translateY('+d+'px)'}});
function end(){if(y===null)return;y=null;if(d>90)close();else{c.style.transition='transform .35s cubic-bezier(.2,.9,.3,1.2)';c.style.transform=''}}
c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)}
function newCard(cls,html){if(card&&card.parentNode){if(cls=='mini'&&card.classList.contains('mini')){card.querySelector('.tr-body').innerHTML=html;return}card.remove()}card=document.createElement('div');card.className='tr-card '+cls;card.innerHTML='<div class="tr-grab"></div><div class="tr-body">'+html+'</div>';root.appendChild(card);drag(card)}
function art(){
var bars='',k;for(k=0;k<6;k++){var x=k<3?24+k*16:244+(k-3)*16,h=[18,36,54][k<3?k:5-k];bars+='<line class="eq" style="animation-delay:-'+k*.17+'s" x1="'+x+'" x2="'+x+'" y1="'+(60-h/2)+'" y2="'+(60+h/2)+'"/>'}
var ear='<circle class="ring" cx="150" cy="62" r="30"/><circle class="ring r2" cx="150" cy="62" r="30"/><path d="M118 76V60a32 32 0 0164 0v16"/><rect x="110" y="68" width="17" height="30" rx="8"/><rect x="173" y="68" width="17" height="30" rx="8"/>'+bars;
var pen='';'receive'.split('').forEach(function(c,k){var x=48+k*34;pen+='<g class="'+(k==3?'sw a':k==4?'sw b':'')+'"><rect x="'+(x-14)+'" y="34" width="28" height="38" rx="7"/><text x="'+x+'" y="60">'+c+'</text></g>'});
pen+='<path class="draw" d="M122 96l18 14 36-28"/>';
var habit='';for(k=0;k<7;k++)habit+='<rect class="grow" style="animation-delay:'+k*.1+'s" x="'+(52+k*29)+'" y="'+(92-k*9)+'" width="18" height="'+(16+k*9)+'" rx="5"/>';
habit+='<path class="draw" d="M50 72L110 56l40 6 90-46m-18 0h18v18"/>';
return [ear,pen,habit].map(function(a){return '<svg class="tr-art" viewBox="0 0 300 120">'+a+'</svg>'}).join('')}
function open(){
if(root)return;window.scrollTo(0,0);document.body.classList.add('touring');document.documentElement.style.scrollBehavior='auto';card=null;
root=document.createElement('div');root.className='tr';root.setAttribute('role','dialog');root.setAttribute('aria-label','App guide');root.innerHTML='<div class="tr-dim"></div>';document.body.appendChild(root);
newCard('','<div class="tr-hero">'+art()+'</div><h2>This app is <mark>yours</mark>. It is here to help <mark>you grow</mark>.</h2>'+rows.map(function(r){return '<button type="button" class="tr-row"><span class="tr-ic">'+svg(P[r[0]])+'</span><span><b>'+r[1]+'</b><small>'+r[2]+'</small></span></button>'}).join('')+'<button type="button" class="tr-go">Enhance me</button>');
var R=card.querySelectorAll('.tr-row'),n=0,me=card,auto=true;
function pick(k){[].forEach.call(R,function(x,j){x.classList.toggle('on',j==k)});[].forEach.call(card.querySelectorAll('.tr-art'),function(x,j){x.classList.toggle('on',j==k)})}
[].forEach.call(R,function(x,k){x.onclick=function(){auto=false;pick(k);say(k,[])}});
pick(0);var cycle=setInterval(function(){if(!me.isConnected||!auto){clearInterval(cycle);return}pick(++n%3)},3600);
card.querySelector('.tr-go').onclick=function(){wave(this);document.body.style.paddingBottom='100vh';root.querySelector('.tr-dim').remove();spot=document.createElement('div');spot.className='tr-spot';root.insertBefore(spot,root.firstChild);i=0;pos=null;step()};
}
function step(){
var s=steps[i],t=document.getElementById(s[0]),last=i==steps.length-1;if(!t){close();return}
if(t.tagName==='DETAILS')t.open=true;
/* mark phrases between asterisks */
var on=false,words=s[3].split(' ').map(function(w){if(w[0]=='*')on=true;var x='<span>'+(on?'<mark>':'')+w.replace(/\*/g,'')+(on?'</mark>':'')+'</span>';if(/\*[.,:]?$/.test(w))on=false;return x}).join(' ');
newCard('mini','<div class="tr-seg">'+steps.map(function(x,n){return '<i class="'+(n<=i?'in':'')+'"></i>'}).join('')+'</div><div class="tr-head"><span class="tr-ic">'+svg(P[s[1]])+'</span><h2>'+s[2]+'</h2><button type="button" class="tr-mute" aria-label="Voice on or off">'+svg(P[muted?'off':'vol'])+'</button></div><p class="tr-say">'+words+'</p><button type="button" class="tr-go">'+'Next'+'</button>');
function speak(){say(3+i,card.querySelectorAll('.tr-say span'))}
card.querySelector('.tr-say').onclick=speak;
card.querySelector('.tr-mute').onclick=function(){muted=!muted;this.innerHTML=svg(P[muted?'off':'vol']);speak()};
card.querySelector('.tr-go').onclick=function(){wave(this);if(last)finale();else{i++;step()}};
speak();glide();
}
function finale(){
cancelAnimationFrame(raf);spot.remove();spot=null;var d=document.createElement('div');d.className='tr-dim';root.insertBefore(d,root.firstChild);
newCard('','<div class="tr-hero"><svg class="tr-art on" viewBox="0 0 300 120"><circle class="ring" cx="150" cy="60" r="34"/><circle class="ring r2" cx="150" cy="60" r="34"/><circle cx="150" cy="60" r="34"/><path class="draw" d="M134 60l11 12 23-25"/><path class="draw" d="M96 60H62M204 60h34M106 26L84 12M194 26l22-14M106 94l-22 14M194 94l22 14"/></svg></div><h2>You are ready. <mark>Good luck!</mark></h2><p class="tr-say">'+'Every word you practise takes you one step further. Let us begin!'.split(' ').map(function(w){return '<span>'+w+'</span>'}).join(' ')+'</p><button type="button" class="tr-go">Start practising</button>');
card.querySelector('.tr-go').onclick=function(){wave(this);close()};say(6,card.querySelectorAll('.tr-say span'),32)}
function inset(){return(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sb'))||0)+14}
function box_(r,dy){var top=r.top-dy;return{x:r.left-5,y:top-5,w:r.width+10,h:Math.max(60,Math.min(r.height+10,innerHeight-card.offsetHeight-24-top))}}
var pos;
function glide(){cancelAnimationFrame(raf);var t=document.getElementById(steps[i][0]),r=t.getBoundingClientRect(),a=window.scrollY,
end=Math.max(0,Math.min(a+r.top-inset(),document.documentElement.scrollHeight-innerHeight)),to=box_(r,end-a),
from=pos||{x:to.x+to.w/2,y:to.y+to.h/2,w:0,h:0},t0;
(function f(now){if(!root||!spot)return;if(!t0)t0=now;var k=Math.min(1,(now-t0)/650),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
if(k<1){window.scrollTo(0,a+(end-a)*e);pos={};for(var q in to)pos[q]=from[q]+(to[q]-from[q])*e}else pos=box_(t.getBoundingClientRect(),0);
spot.style.cssText='left:'+pos.x+'px;top:'+pos.y+'px;width:'+pos.w+'px;height:'+pos.h+'px';raf=requestAnimationFrame(f)})(performance.now())}
/* during a step only the card and the highlighted section respond */
document.addEventListener('click',function(e){if(root&&spot&&!card.contains(e.target)&&!document.getElementById(steps[i][0]).contains(e.target)){e.preventDefault();e.stopPropagation()}},true);
var again=document.createElement('button');again.type='button';again.textContent='Show app guide';again.className='tr-again';again.onclick=open;
(document.querySelector('main')||document.body).appendChild(again);
var seen;try{seen=localStorage.getItem(KEY)}catch(e){seen=1}
if(!seen)setTimeout(open,500);
})();
