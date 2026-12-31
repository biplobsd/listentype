(function(){
 var A=window.AndroidApp; if(!A)return;
 // Theme: WebView can't be trusted to report the system setting, so ask Android
 function mode(){try{return localStorage.getItem('listen-type-theme')||'system'}catch(e){return 'system'}}
 function apply(){var m=mode(),d=m==='dark'||(m==='system'&&A.systemDark()),r=document.documentElement;
  r.setAttribute('data-theme',d?'dark':'light');r.style.paddingTop=A.statusBarDp()+'px';r.style.setProperty('--sb',r.style.paddingTop);r.style.scrollPaddingTop=r.style.paddingTop;r.style.colorScheme=d?'dark':'light';A.setBars(d)}
 window.__theme=apply;apply();
 // First run: preload the bundled content pack
 try{if(!localStorage.getItem('listen-type-content-v1'))localStorage.setItem('listen-type-content-v1',A.defaultContent())}catch(e){}
 // Web Speech API on top of Android TextToSpeech (WebView has none)
 var cur={}, seq=0;
 function U(t){this.text=t||'';this.lang='en-GB';this.rate=1;this.pitch=1;this.volume=1;this.voice=null;this.onstart=this.onend=this.onerror=this.onboundary=null}
 var S={speaking:false,pending:false,paused:false,onvoiceschanged:null,
  getVoices:function(){try{return JSON.parse(A.voices())}catch(e){return[]}},
  speak:function(u){var id='u'+(++seq);cur[id]=u;S.pending=true;
   A.speak(id,String(u.text),u.voice?u.voice.voiceURI:'',u.lang||'en-GB',+u.rate||1,+u.pitch||1,u.volume==null?1:+u.volume)},
  cancel:function(){cur={};S.speaking=S.pending=false;A.stop()},
  pause:function(){S.cancel()},resume:function(){}};
 window.__tts={
  ready:function(){if(S.onvoiceschanged)S.onvoiceschanged()},
  ev:function(id,type){var u=cur[id];if(!u)return;
   S.pending=false;S.speaking=type==='start';if(type!=='start')delete cur[id];
   var f=u['on'+type];if(f)f.call(u,{type:type,utterance:u})}};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:S});
 window.SpeechSynthesisUtterance=U;
})();
