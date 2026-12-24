# Records clips frame by frame for the README. usage: record.py opening|day|fly|weather
import glob,os,sys,base64,time,shutil,subprocess
from playwright.sync_api import sync_playwright
P=sys.argv[1]; D=f'shots/rec/{P}'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); W,H=1200,675
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); q=b.new_page(viewport={'width':W,'height':H}); R='window.__map&&__map.S&&document.querySelector("#load").hidden'; t0=time.time(); n=[0]
    if P=='opening':
        c=q.context.new_cdp_session(q); fr=[]
        def got(e): fr.append((e['metadata']['timestamp'],e['data'])); c.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
        c.on('Page.screencastFrame',got); q.goto('http://localhost:4796/',wait_until='commit'); c.send('Page.startScreencast',{'format':'jpeg','quality':92,'maxWidth':W,'maxHeight':H}); q.wait_for_function(R,timeout=30000); q.wait_for_timeout(3500); c.send('Page.stopScreencast')
        with open(D+'/list.txt','w') as f:
            for i,(t,d) in enumerate(fr):
                open(f'{D}/{i:04d}.jpg','wb').write(base64.b64decode(d)); f.write(f"file '{i:04d}.jpg'\nduration {max(.01,(fr[i+1][0] if i+1<len(fr) else t+.05)-t):.4f}\n")
        print('frames',len(fr)); b.close(); sys.exit()
    q.goto('http://localhost:4796/',wait_until='commit'); q.wait_for_timeout(1200); q.keyboard.press('Shift'); q.wait_for_function(R,timeout=30000); q.evaluate('__map.sharp(1.25);__map.still=true;__map.intro=1')
    def shot(): q.screenshot(path=f'{D}/{n[0]:04d}.jpg',type='jpeg',quality=93); n[0]+=1
    def step(k=1,dt=1/24): q.evaluate('([k,d])=>{for(let i=0;i<k;i++)__map.frame(d)}',[k,dt])
    if P=='day':
        i,kind=int(sys.argv[2]),'clear'; q.evaluate(f'__map.SKY.min=300;__map.SKY.kind="{kind}";__map.jump({i},true);__map.chip()'); step(50,.05)
        for k in range(96): q.evaluate(f'__map.SKY.min=(300+{k}*15)%1440;__map.chip()'); step(4,.12); shot()
    if P=='fly':
        q.evaluate('__map.SKY.min=1110;__map.jump(0,true);__map.chip()'); step(50,.05)
        for i in (1,2,3,5): 
            q.evaluate(f'__map.jump({i})')
            for k in range(46 if i>1 else 54): step(2,1/24); q.wait_for_timeout(8); shot()
            for k in range(8): step(2,1/24); q.wait_for_timeout(40); shot()
    if P=='weather':
        q.evaluate('__map.SKY.min=960;__map.jump(5,true);__map.chip()'); step(50,.05)
        for kind in ('clear','cloudy','rain','storm','fog','dust'):
            q.evaluate(f'__map.SKY.kind="{kind}";__map.chip()')
            for k in range(20): step(2,.07); shot()
    print(P,n[0],'frames',round(time.time()-t0)); b.close()
