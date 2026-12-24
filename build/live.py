# Opens a hosted copy like a visitor would and reports what loaded. usage: live.py https://address/
import glob,os,sys,time
from playwright.sync_api import sync_playwright
os.makedirs('shots',exist_ok=True); exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); q=b.new_page(viewport={'width':1440,'height':810}); bad=[]; wx=[]
    q.on('response',lambda r:(r.status>=400 and bad.append((r.status,r.url))) or ('open-meteo' in r.url and wx.append(r.status))); q.on('requestfailed',lambda r:bad.append((r.failure,r.url[:120]))); q.on('pageerror',lambda e:bad.append(str(e)[:300])); q.on('console',lambda m:m.type=='error' and bad.append(m.text[:300]))
    for k in range(6):
        try: t=time.time(); q.goto(sys.argv[1],wait_until='commit'); break
        except Exception as e: print('retry',str(e)[:70]); time.sleep(3); bad.clear()
    q.wait_for_timeout(5000); q.screenshot(path='shots/live1.jpg',type='jpeg')
    try: q.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=28000)
    except Exception: print('NOT OPEN',q.inner_text('#load'),'|',bad,wx); q.screenshot(path='shots/live2.jpg',type='jpeg'); b.close(); sys.exit(1)
    print('map open after',round(time.time()-t,1)); q.wait_for_timeout(1500)
    q.keyboard.press('ArrowDown'); q.wait_for_timeout(6500); q.screenshot(path='shots/live2.jpg',type='jpeg'); print('at',q.evaluate('__map.pos'),'live weather',wx,'title',q.title()); print('problems',bad); b.close()
