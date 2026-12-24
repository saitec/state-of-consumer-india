# At several window sizes, checks that number signs never overlap, stay on screen, and keep the order of the things they name.
import glob,os
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); q=b.new_page(viewport={'width':1440,'height':810}); q.goto('http://localhost:4796/',wait_until='commit'); q.wait_for_timeout(1200); q.keyboard.press('Shift'); q.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=30000); q.evaluate('__map.still=true;__map.intro=1;__map.post.render=()=>{}')
    for w,h in ((1440,810),(1200,675),(1920,1080),(1024,768),(390,844)):
        q.set_viewport_size({'width':w,'height':h}); q.wait_for_timeout(250)
        print(w,h,q.evaluate('''()=>{const m=__map,bad=[];m.S.stops.forEach((s,i)=>{if(!s.pad)return;m.jump(i,true);for(let k=0;k<120;k++)m.frame(.05);const V=m.cam.position.clone(),B=s.signs.map((g,j)=>{const u=g.userData,sc=g.scale.x;const P=(dx,dy)=>{const v=V.clone().set(dx,dy,0).applyMatrix4(g.matrixWorld).project(m.cam);return[(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]};g.updateMatrixWorld();const a=P(-u.W/2,u.H+.1),b=P(u.W/2,.1),pin=s.b.pins[j],t=V.clone().set(...pin.p).applyMatrix4(s.root.matrixWorld).project(m.cam).x;return{t,l:Math.min(a[0],b[0]),r:Math.max(a[0],b[0]),y0:a[1],y1:b[1],n:pin.v,on:g.visible}});
          B.forEach((a,j)=>{if(!a.on)bad.push(s.id+' '+a.n+' hidden');if(a.l<0||a.r>innerWidth||a.y0<50)bad.push(s.id+' '+a.n+' off '+[a.l,a.r,a.y0].map(Math.round));B.slice(j+1).forEach(c=>{const ox=Math.min(a.r,c.r)-Math.max(a.l,c.l),oy=Math.min(a.y1,c.y1)-Math.max(a.y0,c.y0);if(ox>4&&oy>8)bad.push(s.id+' '+a.n+' over '+c.n);if(Math.abs(a.t-c.t)>.03&&(a.t-c.t)*((a.l+a.r)-(c.l+c.r))<-12)bad.push(s.id+' '+a.n+' / '+c.n+' swapped')})})});return bad.length?bad.join('; '):'all clear'}'''),flush=True)
    b.close()
