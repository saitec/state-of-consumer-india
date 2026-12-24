import glob,os,sys
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':1280,'height':720})
    pg.goto('http://localhost:4796/',wait_until='commit'); pg.wait_for_timeout(1500); pg.mouse.click(600,300); pg.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=30000); pg.evaluate('__map.sharp(1)')
    print(pg.evaluate('''async()=>{const o=[];const px=new Uint8Array(4);for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,0,1]){__map.jump(i,true);await new Promise(r=>setTimeout(r,400));let n=0,js=0,t=performance.now();while(performance.now()-t<900){await new Promise(requestAnimationFrame);n++}for(let k=0;k<8;k++){const a=performance.now();__map.frame(.016);js+=performance.now()-a}o.push(__map.S.stops[i].id+' '+Math.round(n/.9)+'fps js '+(js/8).toFixed(1)+'ms')}return o.join('\\n')}''')); b.close()
