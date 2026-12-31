import json,time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
c=open('ListenTypeApp/app/src/main/assets/content.json').read()
mock="""window.AndroidApp={defaultContent:()=>%s,voices:()=>'[{"name":"English (UK)","voiceURI":"a","lang":"en-GB","localService":true}]',speak:(i)=>setTimeout(()=>__tts.ev(i,'end'),100),stop:()=>{},systemDark:()=>%%s,setBars:()=>{},statusBarDp:()=>12,version:()=>'1.0',share:()=>{},saveFile:()=>{}};"""%json.dumps(c)
seed="""const t=today();[18,32,25,47,38,52,41].forEach((m,i)=>S.history[t-6+i]={attempts:20+i*3,correct:14+i*3,covered:30+i*25,learned:i*4,ready:5+i*5,typed:200,seconds:m*60});
[...core()].slice(0,35).forEach((s,i)=>{S.cards[s]={box:2,due:t+3,pending:i%9==0?1:0};uniqueWords(s).forEach(w=>S.words[w]={attempts:3,correct:2+(i%2),run:2,days:1,lastDay:t})});
S.recent=[1,1,1,0,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1,1];S.streak=7;S.tot=400;S.ok=328;S.last=t;stats();"""
shots=[('1-practice','Listen, then type what you hear',True,None),
 ('2-correction','See your mistakes and fix them',True,"document.getElementById('reveal').click()"),
 ('3-progress','Track your progress',False,"const e=document.getElementById('statsCard');scrollTo(0,e.getBoundingClientRect().top+scrollY-150)"),
 ('4-sentences','Hundreds of practice sentences',True,"document.getElementById('customCard').open=true;setTimeout(()=>{const e=document.getElementById('customCard');scrollTo(0,e.getBoundingClientRect().top+scrollY-150)},300)")]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',52)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,title,dark,act in shots:
        g=b.new_page(viewport={'width':360,'height':600},device_scale_factor=2.6);g.on('pageerror',lambda e:errs.append(str(e)))
        g.add_init_script(mock%('true' if dark else 'false'));g.goto('file:///home/claude/ListenTypeApp/app/src/main/assets/index.html');g.wait_for_timeout(700)
        g.evaluate(seed);g.wait_for_timeout(5200)
        if act:g.evaluate("()=>{"+act+"}")
        g.wait_for_timeout(1200);g.screenshot(path='t.png')
        im=Image.new('RGB',(1080,1920),(37,88,215));d=ImageDraw.Draw(im);d.text((540,120),title,font=F,fill='white',anchor='mm')
        s=Image.open('t.png').convert('RGB');im.paste(s,((1080-s.width)//2,1920-s.height-40));im.save('store/screenshots/%s.png'%name)
ims=[Image.open('store/screenshots/%s.png'%s[0]).resize((360,640)) for s in shots]
m=Image.new('RGB',(1470,640),'white')
for i,x in enumerate(ims):m.paste(x,(i*370,0))
m.save('all.png');print(errs)
