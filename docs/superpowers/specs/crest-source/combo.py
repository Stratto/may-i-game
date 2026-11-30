from PIL import Image
import sys
for n in('crest-blank','crest-ruby'):
    im=Image.open(n+'.png').convert('RGBA');p=im.load()
    for x0 in(240,400):
        for y in range(440,550):
            a,b=p[x0-6,y],p[x0+6,y]
            for x in range(x0-5,x0+6):
                t=(x-x0+6)/12;p[x,y]=tuple(round(a[i]*(1-t)+b[i]*t) for i in range(4))
    if 'ruby' in n:
        from PIL import ImageDraw
        o=Image.open('crest-blank.png').convert('RGBA');m=Image.new('L',im.size,0)
        ImageDraw.Draw(m).polygon([(418,262),(572,262),(520,438),(418,434)],fill=255);im.paste(o,(0,0),m)
    im.save(n+'-c.png')
from playwright.sync_api import sync_playwright
H='''<!doctype html><meta charset=utf-8><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,800..900,50&display=block">
<style>body{margin:0;background:#0B5866;color:#FFF7E2;font:24px/1.3 system-ui;padding:34px;width:1132px}h1{font:800 40px Fraunces;margin:0 0 4px}p{margin:0 0 18px;color:#D9F3EC}.r{display:flex;gap:34px;margin-bottom:40px;align-items:flex-end}.c{text-align:center}svg{display:block;margin:0 auto 6px}</style>
<svg style="position:absolute;width:0;height:0"><defs><path id=q d="M90 530 Q320 486 550 530"/><clipPath id=L><rect width=320 height=643 /></clipPath><clipPath id=R><rect x=320 width=320 height=643 /></clipPath><linearGradient id=au x2=0 y2=1><stop stop-color="#FFE7A6"/><stop offset=1 stop-color="#C98A2B"/></linearGradient></defs></svg><script>
const tx=(t,at,sz,ol)=>`<text text-anchor=middle font-family=Fraunces font-weight=900 font-size=${sz} fill="#FFEFD2" stroke="${ol}" stroke-width=8 paint-order=stroke stroke-linejoin=round><textPath href="#q" startOffset="${at}%">${t}</textPath></text>`;
const V={split:`<image href="crest-blank-c.png" width=640 height=643 clip-path="url(#L)"/><image href="crest-ruby-c.png" width=640 height=643 clip-path="url(#R)"/><path d="M320 446V535" stroke="#7A4A10" stroke-width=10 /><path d="M320 446V535" stroke="url(#au)" stroke-width=6 />`+tx('May I?',25.5,50,'#0A3F48')+tx('Rummy',74.5,50,'#5A0F20'),
one:`<image href="crest-blank-c.png" width=640 height=643 />`+tx('May I? &amp; Rummy',50,48,'#0A3F48'),
mayi:`<image href="logo-emblem.png" width=640 height=643 />`,
rum:`<image href="crest-ruby-c.png" width=640 height=643 />`+tx('Rummy',50,74,'#5A0F20')};
const ic=`<svg viewBox="0 0 512 512" width=200 style="border-radius:44px"><defs><radialGradient id=g><stop offset=.86 stop-color="#F1E6D2"/><stop offset=1 stop-color="#F1E6D2" stop-opacity=0 /></radialGradient></defs><image href="logo-appicon.png" width=512 height=512 /><g transform="translate(316 270) rotate(11)"><ellipse rx=72 ry=104 fill="url(#g)"/><image href="jewel-diamond.png" x=-66 y=-66 width=132 height=132 /></g></svg>`;
const c=(k,w,l)=>`<div class=c><svg viewBox="0 0 640 643" width=${w}>${V[k]}</svg>${l}</div>`;
const b=(t,d,k)=>`<h1>${t}</h1><p>${d}</p><div class=r>${c(k,440,'The app: Play, opening')}${c(k,140,'Small')}${c(k,72,'Tiny')}</div>`;
document.body.insertAdjacentHTML('beforeend',b('B1. Half and half','Teal for May I?, ruby for Rummy, meeting in the middle.','split')+b('B2. Both names, all teal','Keeps the crest exactly as it is now, with both names on the ribbon.','one')+`<h1>With either one</h1><p>Each table still wears its own crest, and the icon suits both.</p><div class=r>${c('mayi',200,'May I? tables')}${c('rum',200,'Rummy tables')}<div class=c>${ic}App icon</div></div>`);
</script>'''
open('combo.html','w').write(H)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1200,'height':900});g.goto('file:///'+__import__('os').path.abspath('combo.html'));g.evaluate('document.fonts.ready');g.wait_for_timeout(1500);g.screenshot(path='combo.png',full_page=True)
