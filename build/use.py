# Uses the page like a person. parts: hands | phone | calm | broken
import glob,os,sys,json
from playwright.sync_api import sync_playwright
import os; os.makedirs('shots',exist_ok=True)
P=sys.argv[1]; U='http://localhost:4796/'; exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
A=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']; R='window.__map&&__map.S&&document.querySelector("#load").hidden'; E=[]
def watch(q): q.on('pageerror',lambda e:E.append(str(e)[:300])); q.on('console',lambda m:m.type=='error' and E.append(m.text[:200])); return q
def go(q,h='',skip=True):
    q.goto(U+h,wait_until='commit'); q.wait_for_timeout(1500); skip and q.keyboard.press('Shift'); q.wait_for_function(R,timeout=30000)
at='[__map.S.stops[Math.round(__map.pos)].id,+__map.pos.toFixed(2),__map.cap,document.querySelector("#read").className,location.hash]'
with sync_playwright() as p:
    if P!='broken': b=p.chromium.launch(executable_path=exe,args=A)
    if P=='hands':
        q=watch(b.new_page(viewport={'width':1440,'height':810})); go(q); q.wait_for_timeout(1200); print('title',q.title(),'|',q.inner_text('#nowt'))
        q.mouse.move(700,300); [ (q.mouse.wheel(0,50),q.wait_for_timeout(30)) for _ in range(8) ]; q.wait_for_timeout(250); print('mid scroll',q.evaluate(at)); q.screenshot(path='shots/u_mid.jpg',type='jpeg'); q.wait_for_timeout(4200); print('landed',q.evaluate(at)); q.screenshot(path='shots/u_land.jpg',type='jpeg')
        [ (q.mouse.wheel(0,-60),q.wait_for_timeout(30)) for _ in range(3) ]; q.wait_for_timeout(3500); print('scroll back',q.evaluate(at)); q.keyboard.press('ArrowRight'); q.wait_for_timeout(3800); print('key',q.evaluate(at))
        a=q.evaluate('__map.want.az'); q.mouse.move(700,300); q.mouse.down(); q.mouse.move(850,320,steps=5); q.mouse.up(); print('drag',a,'->',round(q.evaluate('__map.want.az')))
        q.evaluate('__map.jump(2,true)'); q.wait_for_timeout(900); xy=q.evaluate('''()=>{const m=__map,s=m.S.stops[2],p=s.b.pins.at(-1).p,v=m.cam.position.clone().set(p[0],p[1]-2.5,p[2]+.9).applyMatrix4(s.root.matrixWorld).project(m.cam);return [(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]}'''); q.mouse.move(*xy); q.wait_for_timeout(400); print('hover',q.inner_text('#tip') if q.is_visible('#tip') else 'none')
        q.click('#now'); q.click('#kinds button:nth-child(6)'); q.evaluate("()=>{const t=document.querySelector('#tod');t.value=1200;t.dispatchEvent(new Event('input'))}"); q.wait_for_timeout(1500); print('sky',q.inner_text('#nowt'),'|',q.inner_text('#skyh')); q.screenshot(path='shots/u_sky.jpg',type='jpeg'); q.click('#back'); q.wait_for_timeout(300); print('back',q.inner_text('#nowt'),'|',q.inner_text('#skyp')); q.keyboard.press('Escape'); print('closed',q.is_hidden('#sky'),q.evaluate('document.activeElement.id'))
        q.evaluate('__map.jump(11,true)'); q.wait_for_timeout(900); q.screenshot(path='shots/u_end.jpg',type='jpeg'); q.click('#recap button:nth-child(4)'); q.wait_for_timeout(6500); print('recap ->',q.evaluate(at)); print('gone',q.evaluate("[!!document.querySelector('dialog'),document.body.innerText.toLowerCase().includes('your number')]"))
    if P=='phone':
        c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2); q=watch(c.new_page()); q.goto(U,wait_until='commit'); q.wait_for_timeout(3800); q.screenshot(path='shots/p_load.jpg',type='jpeg'); q.wait_for_function(R,timeout=30000); q.wait_for_timeout(2500); q.screenshot(path='shots/p_india.jpg',type='jpeg')
        k=c.new_cdp_session(q); T=lambda t,y:k.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':200,'y':y}]}); T('touchStart',420); [ (T('touchMove',420-i*16),q.wait_for_timeout(20)) for i in range(1,16) ]; T('touchEnd',0); q.wait_for_timeout(4800); print('swipe',q.evaluate(at)); q.screenshot(path='shots/p_jaipur.jpg',type='jpeg')
        for i,n in ((5,'mumbai'),(10,'bengaluru'),(11,'end')): q.evaluate(f'__map.jump({i},true)'); q.wait_for_timeout(1800); q.screenshot(path=f'shots/p_{n}.jpg',type='jpeg'); print(n,q.evaluate('[document.querySelector("#read").offsetHeight,document.documentElement.scrollWidth]'))
        q.tap('#now'); q.wait_for_timeout(300); q.screenshot(path='shots/p_sky.jpg',type='jpeg')
    if P=='calm':
        c=b.new_context(viewport={'width':1280,'height':720},reduced_motion='reduce'); q=watch(c.new_page()); go(q); q.click('#next'); q.wait_for_timeout(700); print('next',q.evaluate(at),q.evaluate('__map.S.stops[1].p')); q.mouse.move(600,300); q.mouse.wheel(0,110); q.mouse.wheel(0,110); q.wait_for_timeout(900); print('wheel',q.evaluate(at)); q.click('#line button:nth-child(6)'); q.wait_for_timeout(700); print('line',q.evaluate(at))
    if P=='broken':
        b=p.chromium.launch(executable_path=exe,args=['--headless=new','--disable-gpu','--disable-3d-apis']); q=b.new_page(viewport={'width':390,'height':700}); q.goto(U); q.wait_for_timeout(1500); print('no 3D:',q.inner_text('#load').replace('\n',' / ')); b.close(); b=p.chromium.launch(executable_path=exe,args=A)
        for n,f in (('no forecast',lambda r:r.fulfill(status=404)),('old forecast',lambda r:r.fulfill(content_type='application/json',body=json.dumps({**json.load(open('site/weather.json')),'t0':1780000000})))):
            q=watch(b.new_page(viewport={'width':1000,'height':600})); q.route('**/weather.json',f); q.route('**/api.open-meteo.com/**',lambda r:r.abort()); go(q,'#mumbai'); q.wait_for_timeout(700); print(n,'|',q.inner_text('#nowt'),'|',q.evaluate('document.querySelector("#skyp").textContent')); q.close()
        E[:]=[e for e in E if 'Failed to load' not in e]
    print(P,'errors',E); b.close()
