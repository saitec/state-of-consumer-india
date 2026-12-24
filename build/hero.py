# Hero stills at double sharpness, plus the title frame used as the cover. usage: hero.py id@hour/sky,... | hero.py cover
import glob,os,sys
from playwright.sync_api import sync_playwright
os.makedirs('shots/rec',exist_ok=True); os.makedirs('media',exist_ok=True); exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]; A=sys.argv[1]; cov=A=='cover'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); q=b.new_page(viewport={'width':1200,'height':630 if cov else 675},device_scale_factor=1 if cov else 2); q.goto('http://localhost:4796/',wait_until='commit')
    if cov:
        for k in range(26): q.wait_for_timeout(180); q.screenshot(path=f'shots/rec/cover{k:02d}.jpg',type='jpeg',quality=92)
        b.close(); sys.exit()
    q.wait_for_timeout(1200); q.keyboard.press('Shift'); q.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=30000); q.evaluate('__map.still=true;__map.intro=1;__map.sharp(2)')
    for i in A.split(','):
        i,_,o=i.partition('@'); h,_,k=o.partition('/')
        q.evaluate('''async([i,h,k])=>{const m=__map;m.SKY.min=h*60;m.SKY.kind=k||null;m.jump(m.S.stops.findIndex(s=>s.id===i),true);m.chip();for(let n=0;n<44;n++){m.frame(n<34?.12:.02);if(n%6==0)await new Promise(r=>setTimeout(r,0))}}''',[i,float(h),k]); q.wait_for_timeout(700); q.screenshot(path=f'media/{i}.jpg',type='jpeg',quality=88)
    b.close()
