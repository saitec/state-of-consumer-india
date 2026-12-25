// The opening. Runs on its own thread, so it keeps moving while the map is being built.
const F = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float tm,p,q,night,cov,storm,pulse;uniform mat4 iP,cW;uniform vec3 sun,sunC,top,hor;uniform sampler2D M,N,X;uniform vec2 ts;uniform float tt;
float n2(vec2 x){return texture(N,x).r;}
float n3(vec3 x){vec2 a=x.xz+x.y*vec2(.37,.21);return texture(N,a,1.5).r*.66+texture(N,a*2.7+x.y*.3,2.).r*.34;}
float ign(vec2 x){return fract(52.9829189*fract(dot(x,vec2(.06711056,.00583715))));}
float ht(vec2 u){return texture(M,u).b*15.94-4.;}
float wave(vec2 x){return length(x-vec2(-15.,45.))/255.+(n2(x*.0035)-.5)*.34;}
void main(){vec2 v=gl_FragCoord.xy/R,c=v*2.-1.;vec4 e=iP*vec4(c,1.,1.);vec3 rd=normalize((cW*vec4(normalize(e.xyz/e.w),0.)).xyz),ro=(cW*vec4(0,0,0,1)).xyz;float Q=q*q;ro+=rd*Q*150.;
vec3 col=mix(hor,top,pow(clamp(rd.y,0.,1.),.5));float P=p*1.3-.02,tg=-ro.y/min(rd.y,-1e-4);
if(rd.y<0.){vec3 g=ro+rd*tg;vec2 u=g.xz/400.+.5;vec2 uc=clamp(u,0.,1.);vec3 m=texture(M,uc).rgb;float inb=step(max(abs(u.x-.5),abs(u.y-.5)),.5),h=ht(uc)*inb-(1.-inb)*2.,sd=(m.r*255.-128.)*.0326,E=2.5/768.;
float land=smoothstep(-.04,.08,h)*inb,w=wave(g.xz),rv=smoothstep(w-.02,w+.05,P),fr=exp(-pow((P-w)/.022,2.))*(1.-smoothstep(.90,.999,p));
vec3 nn=normalize(vec3(ht(uc-vec2(E,0))-ht(uc+vec2(E,0)),1.1,ht(uc-vec2(0,E))-ht(uc+vec2(0,E))));float df=max(dot(nn,sun),0.);
// not built yet: a drawing in light, only heights and coast
float hw=max(fwidth(h*2.6),.02),ln=smoothstep(hw*1.5,0.,abs(fract(h*2.6)-.5))*land;float sw=smoothstep(.05,0.,abs(fract(sd*.9+h*2.+tm*.12)-.5)-.0)*(1.-land)*.25;
vec3 ink=vec3(.006,.011,.02)+vec3(.05,.12,.2)*ln*(.35+.65*pow(.5+.5*sin(h*3.-tm*1.6+w*9.),3.))+vec3(.02,.05,.09)*sw*smoothstep(-3.9,-.5,sd);
// built: the real country at this hour
vec3 dl=mix(vec3(.13,.17,.07),vec3(.34,.27,.17),smoothstep(.2,2.6,h+n2(g.xz*.01)*1.2));dl=mix(dl,vec3(.75,.8,.86),smoothstep(5.5,8.,h));dl*=.7+.6*n2(g.xz*.03);dl=mix(vec3(dot(dl,vec3(.33)))*vec3(.8,.88,1.),dl,smoothstep(-.1,.1,sd)*.75+.25);
vec3 sea=mix(vec3(.004,.02,.034),vec3(.01,.06,.075),smoothstep(-1.2,0.,h));vec3 real=mix(sea,dl,land)*(sunC*df*.9+mix(hor,top,.5)*.75);vec3 rf=reflect(rd,normalize(vec3((n2(g.xz*.02+tm*.004)-.5)*.16,1.,(n2(g.xz*.021-tm*.003+.4)-.5)*.16)));real+=(1.-land)*sunC*pow(max(dot(rf,sun),0.),90.)*.8;
float cl=m.g*m.g*3.2+smoothstep(.35,.9,m.g)*2.;real+=vec3(1.,.62,.28)*cl*night*(1.+.25*sin(tm*3.+g.x*3.))*smoothstep(-.1,.2,sd);
float bd=exp(-abs(sd)*mix(9.,4.5,fr))*step(-3.9,sd);real+=vec3(1.,.58,.24)*bd*(.25+1.1*night);
col=mix(ink,real,rv)+vec3(1.,.5,.16)*fr*(land*.55+bd*3.+ln*2.+.05)*(1.+pulse);float sp=n2(mat2(.8,.6,-.6,.8)*g.xz*.031+vec2(tm*.02,-tm*.05))*.6+n2(g.xz*.023-vec2(tm*.03,0.))*.4;col+=vec3(1.,.62,.3)*smoothstep(.66,.8,sp)*exp(-pow((P-w-.03)/.05,2.))*2.*(1.-smoothstep(.90,.999,p));
col=mix(col,hor*.5,smoothstep(-.10,.06,max(abs(u.x-.5),abs(u.y-.5))-.46)*.96);}
// cloud deck, thick where nothing is built yet
float a0=(19.-ro.y)/min(rd.y,-1e-4),a1=(7.-ro.y)/min(rd.y,-1e-4);if(rd.y<0.&&a1>0.){a0=max(a0,0.);float T=1.;vec3 S=vec3(0.);const int K=26;float j=ign(gl_FragCoord.xy+floor(tm*30.)*5.588),dt=(a1-a0)/float(K);
for(int i=0;i<K;i++){vec3 x=ro+rd*(a0+(float(i)+j)*dt);float w=wave(x.xz),op=smoothstep(w-.10,w+.16,P),y=(x.y-7.)/12.,f=n3(vec3(x.xz*.0021+vec2(tm*.0016,tm*.0006),0.));float cv=mix(.78,mix(.12,.62,cov),op);cv=mix(cv,1.25,smoothstep(.1,.75,q));float d=smoothstep(0.,.10,f+.12-(1.-cv*.72)-y*y*.34-max(.12-y,0.)*1.2)*3.4;if(d<.003)continue;
float f2=n3(vec3((x.xz+sun.xz*9.)*.0021+vec2(tm*.0016,tm*.0006),0.)),lt=clamp(.55+(f-f2)*4.5,0.,1.);float bo=exp(-pow((P-w)/.09,2.))*(1.-y)*(1.-smoothstep(.90,.999,p));
vec3 L=mix(hor,top,.35)*(.45+.5*y)+sunC*lt*lt*.5*(.4+.6*y)+vec3(1.,.42,.12)*bo*.9;L+=vec3(.6,.72,1.)*storm*pulse*smoothstep(.55,.8,n2(x.xz*.004+.3))*2.5;float k=exp(-d*dt*.16);S+=T*L*(1.-k);T*=k;if(T<.02)break;}col=col*T+S;}
float VT=1.;if(tt>0.){vec2 a=vec2(ts.x,ts.x*ts.y*R.x/R.y),tu=(v-vec2(.5,.60))/a+.5;float ex=smoothstep(0.,.55,q);vec2 nz=vec2(n2(v*vec2(R.x/R.y,1.)*.8+tm*.01),n2(v*vec2(R.x/R.y,1.)*.8+.5-tm*.012))-.5;tu+=nz*(ex*.16+.10*exp(-tt*1.1))*vec2(.5,1.);tu.y+=ex*.10;vec2 t2=vec2(tu.x,1.-tu.y);
float bx=step(0.,t2.x)*step(t2.x,1.)*step(0.,t2.y)*step(t2.y,1.),gr=n2(v*vec2(R.x/R.y,1.)*1.7+3.),fr=tt*.62-t2.x*.95-gr*.5+.12;float on=smoothstep(0.,.10,fr)*(1.-smoothstep(gr-.12,gr+.12,ex*1.35-.1)),hot=exp(-pow(max(fr,0.)*2.1,2.))*step(0.,fr);
vec2 X0=texture(X,t2).rg*bx;float ray=0.;vec2 st=(t2-vec2(.5,-.5))*.022;float jj=ign(gl_FragCoord.xy+floor(tm*30.)*3.1);for(int i=0;i<16;i++){vec2 y=t2-st*(float(i)+jj);float ob=step(0.,y.x)*step(y.x,1.)*step(0.,y.y)*step(y.y,1.),f2=tt*.62-y.x*.95-.13;ray+=texture(X,y).r*ob*smoothstep(0.,.2,f2)*(1.-float(i)/16.);}ray/=16.;
float mist=n3(vec3(v*vec2(R.x/R.y,1.)*.45+vec2(tm*.012,0.),tm*.01)),wisp=smoothstep(.55,.95,mist)*.55;float sheen=exp(-pow((t2.x+t2.y*.25-fract(tt*.16)*1.8+.2)/.09,2.));
vec3 face=mix(vec3(1.,.93,.82),vec3(1.,.80,.56),t2.y)*(1.02+.5*sheen);float dk=X0.g*on*.55*(1.-ex);col*=1.-dk;col+=vec3(1.,.55,.22)*(X0.g*on*.30+ray*.75)*(1.-ex)*(.8+.2*sin(tt*1.7));col=mix(col,face*1.35+vec3(1.,.45,.12)*hot*3.5,X0.r*on*(1.-wisp));col+=vec3(1.,.5,.18)*X0.r*hot*2.;}
vec2 z=v-.5;col*=1.-dot(z,z)*.7;col=1.-exp(-col*1.55);col=pow(max(col,0.),vec3(.4545));col+=(ign(gl_FragCoord.xy+tm*60.)-.5)*.018;
// at the end the cloud itself tears open onto the map
float tr=n2(v*vec2(R.x/R.y,1.)*.35+.1)*.75+n2(v*vec2(R.x/R.y,1.)*1.1)*.25,ed=length(z*vec2(R.x/R.y,1.))*.45,g=smoothstep(.42,1.,q)*1.75-.35,al=1.-smoothstep(tr+ed-.02,tr+ed+.16,g+.12*0.);al*=1.-smoothstep(.93,1.,q);al=mix(1.,al,step(.4,q));o=vec4(clamp(col,0.,1.)*al,al);}`;
let gl, U = {}, S = { to: 0, p: 0, q: 0, end: false, on: false, calm: false }, u = null, t0 = 0, last = 0, strike = 0, tT = 0, ts = [1, .3];
const tex = (i, w) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
function noise() { const n = 256, d = new Uint8Array(n * n), R = {}; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, g = f => R[f] ??= Float32Array.from({ length: f * f }, r); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { let v = 0, a = .5; for (let f = 4; f <= 128; f *= 2) { const G = g(f), X = x / n * f, Y = y / n * f, b = X | 0, c = Y | 0, e = X - b, h = Y - c, k = e * e * (3 - 2 * e), l = h * h * (3 - 2 * h), B = (b + 1) % f, C = (c + 1) % f; v += a * ((G[c * f + b] * (1 - k) + G[c * f + B] * k) * (1 - l) + (G[C * f + b] * (1 - k) + G[C * f + B] * k) * l); a *= .5; } d[i] = Math.max(0, Math.min(255, ((v - .5) * 1.8 + .5) * 255)); } return d; }
function init(m) {
  gl = m.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) { postMessage('no'); return; }
  const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}'], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); postMessage('no'); return; } gl.attachShader(P, h); }
  gl.linkProgram(P); gl.useProgram(P); U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) });
  tex(0, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m.map); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  tex(1, gl.REPEAT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.uniform1i(U.M, 0); gl.uniform1i(U.N, 1); gl.uniform1i(U.X, 2);
}
const next = self.requestAnimationFrame ? f => requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
function draw(t) {
  if (!S.on || !gl || !u) return; next(draw); if (t - last < 14) return; const dt = Math.min(.05, (t - last) / 1000); last = t; S.p += (S.to - S.p) * (1 - Math.exp(-dt * (S.end ? 5 : 1.1))); if (tT > 0) tT += dt; if (S.end && S.p > .985 && (tT ? tT > (S.calm ? 2.5 : 5.2) : t - t0 > 4000)) { if (!S.q) postMessage('tear'); S.p = 1; S.q = Math.min(1, S.q + dt / (S.calm ? .3 : 2.3)); }
  if (u.storm && !S.calm && t > strike) strike = t + 2500 + Math.random() * 4000; const pl = u.storm ? Math.exp(-Math.max(0, 2300 - (strike - t)) / 180) * (strike - t < 2300 ? 1 : 0) : 0;
  const c = gl.canvas; if (c.width !== u.w || c.height !== u.h) { c.width = u.w; c.height = u.h; } gl.viewport(0, 0, u.w, u.h); gl.uniform2f(U.R, u.w, u.h); gl.uniform1f(U.tm, (t - t0) / 1000 * (S.calm ? .2 : 1)); for (const k of ['night', 'cov', 'storm']) gl.uniform1f(U[k], u[k]); gl.uniform1f(U.p, S.p); gl.uniform1f(U.q, S.q); gl.uniform1f(U.pulse, pl); gl.uniform1f(U.tt, S.calm && tT ? 9 : tT); gl.uniform2fv(U.ts, ts); for (const k of ['sun', 'sunC', 'top', 'hor']) gl.uniform3fv(U[k], u[k]); gl.uniformMatrix4fv(U.iP, false, u.iP); gl.uniformMatrix4fv(U.cW, false, u.cW);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!S.lit) { S.lit = true; postMessage('lit'); } if (S.q >= 1) { S.on = false; postMessage('done'); }
}
onmessage = ({ data: m }) => { if (m.canvas) init(m); if (m.look) u = m.look; if (m.title && gl) { tex(2, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m.title); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); ts = m.tsize; tT = .001; } if (m.start) { S = { to: 0, p: 0, q: 0, end: false, on: true, calm: m.calm }; t0 = last = performance.now(); tT = 0; next(draw); } if (m.to != null) S.to = m.to; if (m.skip && tT) tT = Math.max(tT, 99); if (m.end) { S.to = 1; S.end = true; } if (m.hold != null) { S.p = S.to = m.hold; S.q = m.q ?? 0; } };
