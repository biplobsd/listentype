# Draws the logo from one SVG: launcher icons plus Play Store icon and banner. Run from the folder holding ListenTypeApp.
import glob, os
from PIL import Image
from playwright.sync_api import sync_playwright
DEFS='''<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="110" y1="110" x2="400" y2="390"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#d9a93c"/></linearGradient>
<radialGradient id="b" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#3a3120"/><stop offset=".55" stop-color="#1f1b12"/><stop offset="1" stop-color="#121110"/></radialGradient></defs>'''
BARS=((150,50),(196,120),(241,184),(286,104),(332,44))
def wave(c): return ''.join(f'<rect x="{x}" y="{240-h/2}" width="30" height="{h}" rx="15" fill="{c}"/>' for x,h in BARS)
MARK='<rect x="88" y="120" width="336" height="304" rx="72" fill="#967423"/><rect x="88" y="92" width="336" height="296" rx="72" fill="#f0d27e"/>'+wave('#1f1b12')
# themed icon: the key with the wave cut out
MONO='<mask id="m"><rect width="512" height="512" fill="#fff"/>'+wave('#000')+'</mask><rect x="88" y="92" width="336" height="332" rx="72" fill="#fff" mask="url(#m)"/>'
BG='<rect width="512" height="512" fill="#1f1b12"/>'
def svg(body,w=512,h=512): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" style="display:block">{DEFS}{body}</svg>'
small=f'<g transform="translate(256 256) scale(.75) translate(-256 -256)">{MARK}</g>'
round_=f'<clipPath id="c"><rect x="16" y="16" width="480" height="480" rx="112"/></clipPath><g clip-path="url(#c)">{BG}{MARK}</g>'
bars=''.join(f'<rect x="{410+i*24}" y="{392-h/2}" width="7" height="{h}" rx="3.5" fill="#e6c46b" opacity=".45"/>' for i,h in enumerate([14,30,52,26,66,40,18,48,72,34,22,56,30,14]))
banner=f'<rect width="1024" height="500" fill="url(#b)"/><g transform="translate(20 70) scale(.7)">{MARK}</g><g font-family="Inter,Poppins,sans-serif"><text x="404" y="232" font-size="76" font-weight="800" fill="#fff8e6">Listen &amp; Type</text><text x="408" y="294" font-size="31" fill="#e6c46b">Hear it. Type it. Improve.</text></g>{bars}'
os.makedirs('brand',exist_ok=True)
with sync_playwright() as p:
    g=p.chromium.launch().new_page()
    def shot(name,body,w=512,h=512):
        g.set_viewport_size({'width':w,'height':h});g.set_content('<body style="margin:0">'+svg(body,w,h));g.screenshot(path='brand/'+name,omit_background=True)
    shot('icon-512.png',BG+MARK);shot('legacy.png',round_);shot('fg.png',small);shot('bg.png',BG);shot('mono.png',small.replace(MARK,MONO));shot('feature-graphic-1024x500.png',banner,1024,500)
for kind,src in (('ic_launcher','legacy'),('ic_launcher_foreground','fg'),('ic_launcher_background','bg')):
    for f in glob.glob(f'ListenTypeApp/app/src/main/res/mipmap-*/{kind}.png'):
        Image.open(f'brand/{src}.png').resize(Image.open(f).size,Image.LANCZOS).save(f)
for f in glob.glob('ListenTypeApp/app/src/main/res/mipmap-*/ic_launcher_foreground.png'):
    Image.open('brand/mono.png').resize(Image.open(f).size,Image.LANCZOS).save(f.replace('foreground','monochrome'))
