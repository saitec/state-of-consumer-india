# The camera on a fixed 60-a-second clock, so a busy computer cannot blur the result. Reports the biggest frame-to-frame change in speed.
import glob,os
from playwright.sync_api import sync_playwright
exe=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':640,'height':360})
    pg.goto('http://localhost:4796/',wait_until='commit'); pg.wait_for_timeout(1500); pg.keyboard.press('Shift'); pg.wait_for_function('window.__map&&__map.S&&document.querySelector("#load").hidden',timeout=30000)
    print(pg.evaluate('''async()=>{const m=__map,out=[];const r0=m.post.render;m.post.render=()=>{};const run=(name,n,ev={})=>{const P=[],Q=[];for(let i=0;i<n;i++){ev[i]?.();m.frame(1/60);const c=m.cam;Q.push(m.pos);P.push([c.position.x,c.position.y,c.position.z,m.seen.d,...c.quaternion.toArray()])}
      const v=[],w=[];for(let i=1;i<n;i++){const a=P[i-1],b=P[i],s=(a[3]+b[3])/2;v.push([0,1,2].map(k=>(b[k]-a[k])/s*60));w.push(2*Math.acos(Math.min(1,Math.abs(a[4]*b[4]+a[5]*b[5]+a[6]*b[6]+a[7]*b[7])))*180/Math.PI*60)}
      const top=Math.max(...v.map(x=>Math.hypot(...x))),tw=Math.max(...w);let mv=0,mw=0,at=0;for(let i=1;i<v.length;i++){mv=Math.max(mv,Math.hypot(...v[i].map((x,k)=>x-v[i-1][k])));if(Math.abs(w[i]-w[i-1])>mw){mw=Math.abs(w[i]-w[i-1]);at=i}}
      out.push(`${name.padEnd(26)} biggest step in speed ${(mv/top*100).toFixed(1)}% of top, turning ${mw.toFixed(2)} deg/s per frame (top ${tw.toFixed(0)}, at pos ${Q[at].toFixed(2)} turn ${w.slice(at-2,at+3).map(x=>x.toFixed(0))}), ends at ${m.pos.toFixed(2)}`)};
      const wheel=(y,k)=>Object.fromEntries(Array.from({length:k},(_,i)=>[60+i*2,()=>dispatchEvent(new WheelEvent('wheel',{deltaY:y,bubbles:true,cancelable:true}))]));
      m.jump(0,true);run('rest at India',300);run('scroll in to Jaipur',420,wheel(60,20));await new Promise(r=>setTimeout(r,900));for(let i=2;i<12;i++)run('next to '+m.S.stops[i].id,420,{40:()=>m.jump(i)});run('far: India at night>Mumbai',480,{40:()=>m.jump(5)});run('change of mind mid-flight',620,{40:()=>m.jump(9),110:()=>m.jump(2)});m.post.render=r0;return out.join('\\n')}''')); b.close()
