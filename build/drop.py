# Drops one file on the first try, like a flaky connection, and checks that the page recovers.
import glob,os,time
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'])
    for f in ('sky.js','height.png','playbook.json'):
        q=b.new_page(viewport={'width':900,'height':560}); n=[0]
        def cut(r):
            n[0]+=1
            if n[0]==1: r.abort('connectionreset')
            else: r.continue_()
        q.route('**/'+f,cut); t=time.time(); q.goto('http://localhost:4796/',wait_until='commit')
        try: q.wait_for_function('window.__map&&__map.S',timeout=17000); print(f,'recovered in',round(time.time()-t,1),flush=True)
        except Exception: print(f,'STUCK',q.inner_text('#pct'),n,flush=True)
        q.close()
    b.close()
