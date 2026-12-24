import sys,glob,os,time
from playwright.sync_api import sync_playwright
ids=sys.argv[1].split(','); out=sys.argv[2]; W,H=(map(int,sys.argv[3].split('x')) if len(sys.argv)>3 else (1440,810)); js=sys.argv[4] if len(sys.argv)>4 else ''
os.makedirs('shots/rec',exist_ok=True); os.makedirs('media',exist_ok=True); exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,headless=True,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':W,'height':H},is_mobile=W<760,has_touch=W<760,device_scale_factor=1)
    seen=set()
    def log(m):
        k=m.text[:60]
        if m.type in('error','warning') and k not in seen and 'useProgram' not in k: seen.add(k); print(m.type,m.text[:1300])
    pg.on('console',log)
    pg.on('pageerror',lambda e:print('PAGEERR',e.stack[:900]))
    def serve(r):
        f='site/'+(r.request.url.split('4795/')[1].split('#')[0].split('?')[0] or 'index.html')
        r.fulfill(path=f,content_type={'html':'text/html','js':'text/javascript','json':'application/json','png':'image/png','jpg':'image/jpeg'}.get(f.rsplit('.',1)[-1],'text/plain'))
    pre=os.environ.get('PRE','')
    t=time.time(); pg.goto('http://localhost:4796/#'+ids[0].split('@')[0],wait_until='commit')
    try: pg.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=40000)
    except Exception as e: print('load timeout',pg.evaluate('document.querySelector("#pct").textContent')); pg.screenshot(path=f'shots/{out}_fail.png'); b.close(); sys.exit(1)
    print('loaded',round(time.time()-t,1),'lost',pg.evaluate('__map.lost()'))
    for i in ids:
        i,_,o=i.partition('@'); mn,_,kd=o.partition('/'); pg.evaluate('([m,k])=>{__map.SKY.min=m?+m*60:null;__map.SKY.kind=k||null;__map.chip()}',[mn,kd])
        pg.evaluate('''async i=>{const m=__map;m.sharp(1.25);m.intro=1;const k=i.startsWith('p')&&+i.slice(1)?-1:m.S.stops.findIndex(s=>s.id===i);if(k<0){m.jump(Math.floor(+i.slice(1)),true);m.put(+i.slice(1))}else m.jump(k,true);for(let n=0;n<42;n++){m.frame(n<30?.12:.02);if(n%6==0)await new Promise(r=>setTimeout(r,0))}}''',i)
        if js: pg.evaluate(js)
        pg.wait_for_timeout(500); pg.screenshot(path=f'shots/{out}_{i}{mn}{kd}.jpg',type='jpeg',quality=88)
    print(pg.evaluate('''async()=>{let n=0,t=performance.now();while(performance.now()-t<1500){await new Promise(requestAnimationFrame);n++}return {fps:n/1.5,...__map.info()}}'''))
    b.close()
