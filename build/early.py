# Skips the title at different moments and reports how long until the map is usable.
import glob,os,time,sys
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'])
    for ms in (300,1200,3000):
        q=b.new_page(viewport={'width':1200,'height':675}); q.on('pageerror',lambda e:print('ERR',e)); q.on('console',lambda m:print(m.type,m.text[:200]) if m.type in('error',) else 0); t=time.time(); q.goto('http://localhost:4796/',wait_until='commit'); q.wait_for_timeout(ms); q.keyboard.press('Shift')
        try: q.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=14000); print(ms,'ready',round(time.time()-t,1),flush=True)
        except Exception: print(ms,'STUCK',q.evaluate('[document.querySelector("#pct")?.textContent,!!window.__map,!!window.__map?.S,document.querySelector("#load").className,document.hidden]'),flush=True)
        q.close()
    b.close()
