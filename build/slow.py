# Hover and recap measured in frames, not seconds, so a busy graphics chip can't fake a failure. Also logs loading progress.
import glob,os,time
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); q=b.new_page(viewport={'width':1440,'height':810}); q.on('pageerror',lambda e:print('ERR',e)); t=time.time(); q.goto('http://localhost:4796/',wait_until='commit'); last=''
    while time.time()-t<55:
        s=q.evaluate('(document.querySelector("#pct")?.textContent||"")+" "+(document.querySelector("#load")?.hidden)')
        if s!=last: print(round(time.time()-t,1),s,flush=True); last=s
        if s.endswith('true'): break
        q.wait_for_timeout(250)
    F="n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()})"; q.evaluate('__map.jump(2,true)'); q.evaluate(F,60)
    xy=q.evaluate('''()=>{const m=__map,s=m.S.stops[2],p=s.b.pins.at(-1).p,v=m.cam.position.clone().set(p[0],p[1]-2.5,p[2]+.9).applyMatrix4(s.root.matrixWorld).project(m.cam);return [(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]}'''); q.mouse.move(*xy); q.evaluate(F,8); print('hover',q.inner_text('#tip') if q.is_visible('#tip') else 'none')
    q.evaluate('__map.jump(11,true)'); q.evaluate(F,40); q.click('#recap button:nth-child(4)'); a=time.time(); 
    while time.time()-a<20 and q.evaluate('__map.pos')!=5: q.wait_for_timeout(200)
    print('recap ->',q.evaluate('__map.pos'),round(time.time()-a,1)); b.close()
