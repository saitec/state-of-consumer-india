// The camera: contact shade, wet reflections, light through fog, steady detail over time, lens blur, rain on glass, film.
import * as T from './three.module.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEP = `uniform sampler2D d;uniform vec2 nf;uniform mat4 iVP;uniform vec3 cp;
float Z(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
vec3 WP(vec2 u){vec4 p=iVP*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const MAXP = 7;
export class Post {
  constructor(r, noise, hi) {
    this.r = r; this.hi = hi; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); this.n = 0; this.fresh = true;
    const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true }); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.ao = rt({ type: T.UnsignedByteType }); this.vol = rt(); this.comp = rt(); this.h = [rt(), rt()]; this.lens = rt(); this.b = [0, 1, 2, 3, 4, 5].map(() => rt()); this.up = [0, 1, 2, 3, 4].map(() => rt());
    const V = (x = 0, y = 0) => ({ value: new T.Vector2(x, y) }), N = (x = 0) => ({ value: x }), V3 = () => ({ value: new T.Vector3() }), Mx = () => ({ value: new T.Matrix4() }), X = () => ({ value: null });
    this.G = { d: X(), nf: V(), iVP: Mx(), cp: V3(), px: V(), fr: N(), tm: N(), tNo: { value: noise } }; const G = this.G;
    const m = (f, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;uniform vec2 px;uniform float fr,tm;uniform sampler2D tNo;' + f, uniforms: { ...G, ...u }, depthTest: false, depthWrite: false });
    this.aom = m(DEP + `uniform float R,ky;void main(){vec3 p=WP(v);float z=Z(v);if(z>nf.y*.4){gl_FragColor=vec4(1.);return;}
vec2 a=px*2.;vec3 e=WP(v+vec2(a.x,0))-p,f=p-WP(v-vec2(a.x,0)),g=WP(v+vec2(0,a.y))-p,h=p-WP(v-vec2(0,a.y));vec3 n=normalize(cross(dot(e,e)<dot(f,f)?e:f,dot(g,g)<dot(h,h)?g:h));
float rot=ign(gl_FragCoord.xy+fr*5.588)*6.283,o=0.,rad=min(R/(z*ky)*.5,.14);for(int i=0;i<10;i++){float t=(float(i)+fract(rot*3.7))/10.,q=rot+float(i)*2.4;vec3 s=WP(v+vec2(cos(q)*px.x/px.y,sin(q))*rad*t)-p;float l=dot(s,s);o+=max(0.,dot(s,n)-z*.0022)/(l+.015*R)*smoothstep(R*R*2.,0.,l);}
gl_FragColor=vec4(vec3(clamp(1.-o*R*.26,0.,1.)),1.);}`, { R: N(1), ky: N(1) });
    // light travelling through air: moon and lamp both cast real shafts
    this.volm = m(DEP + `uniform sampler2DShadow sS,pS;uniform sampler2D tM,tW;uniform mat4 sM,pM;uniform vec3 sunD,sunC,amb,spP,spD,spC;uniform vec2 spA;uniform vec4 pt[${MAXP}];uniform vec3 pc[${MAXP}];uniform vec4 plume[2];uniform float den,H,y0,far,cloud,flash,useP;
float sh(sampler2DShadow s,mat4 M,vec3 p){vec4 q=M*vec4(p,1.);q.xyz/=q.w;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;return texture(s,vec3(q.xy,q.z-.0008));}
float n3(vec3 p){vec2 a=p.xz+p.y*vec2(.37,.21);return texture2D(tNo,a).r*.62+texture2D(tNo,a*2.7+p.y*.3).r*.38;}
void main(){vec3 w=WP(v),rd=w-cp;float L=length(rd);rd/=L;L=min(L,far);float T=1.;vec3 S=vec3(0.);float j=ign(gl_FragCoord.xy+fr*5.588);const int N=${hi ? 24 : 14};float mu=dot(rd,sunD),ph=.35+1.9*pow(max(mu,0.),6.)+.5*pow(max(mu,0.),2.);float t0=0.;
if(cloud>.5){float tt=(18.5-cp.y)/min(rd.y,-1e-3);t0=clamp(tt,0.,L);}
for(int i=0;i<N;i++){float a=(float(i)+j)/float(N),t=t0+(L-t0)*a,dt=(L-t0)/float(N);vec3 p=cp+rd*t;float h=max(p.y-y0,0.);vec3 q=p/(H*9.)+vec3(tm*.004,-tm*.002,tm*.002);float n=n3(q);
float D=den*exp(-h/H)*(.25+1.6*smoothstep(.25,.8,n));vec3 A=amb;float cl=0.;
if(cloud>0.){vec2 uvw=p.xz/400.+.5;float bd=(texture2D(tM,clamp(uvw,0.,1.)).r*255.-128.)*.0326;float out1=smoothstep(.0,-3.4,bd);float edge=smoothstep(.95,1.4,max(abs(uvw.x-.5),abs(uvw.y-.5))*2.);float lay=smoothstep(9.,11.,p.y)*smoothstep(18.,12.,p.y)*(1.-.85*edge);
vec4 wx=texture2D(tW,uvw);float ins=1.-max(out1,edge),th=mix(.80,.43,wx.r);float c=texture2D(tNo,p.xz*.0021+tm*.00025).r*.62+texture2D(tNo,p.xz*.0075-tm*.0004).g*.36+texture2D(tNo,p.xz*.026+p.y*.004).r*.2;cl=smoothstep(th+p.y*.006,th+.27,c)*lay*mix(.34,.11,ins)*cloud;cl+=wx.g*smoothstep(11.,8.,p.y)*smoothstep(.35,.8,texture2D(tNo,vec2(p.x+p.z*.4,p.y*.25+tm*.9)*.02).g)*.035*cloud;float self=smoothstep(5.,22.,p.y);A=mix(amb*1.1,amb*2.2+sunC*.55,self)+vec3(.55,.68,1.)*flash*wx.b*smoothstep(.45,.8,texture2D(tNo,p.xz*.004+floor(tm*.2)*.37).r)*5.;}
for(int k=0;k<2;k++){vec4 u=plume[k];if(u.w>0.){vec3 e=p-u.xyz;float r=.25+e.y*.22;float s=smoothstep(r*1.6,0.,length(e.xz+vec2(sin(e.y*1.3-tm),cos(e.y-tm*.8))*.13*e.y))*step(0.,e.y)*smoothstep(4.5,0.,e.y);D+=s*u.w*smoothstep(.35,.75,texture2D(tNo,e.xz*.12+vec2(e.y*.09-tm*.12,.0)).r);}}
D+=cl;if(D<1e-5)continue;vec3 l=A;if(cloud<=0.||cl<.001)l+=sunC*ph*(cloud>.4?.45:sh(sS,sM,p));
vec3 e=p-spP;float sd=length(e);float cone=smoothstep(spA.x,spA.y,dot(e/sd,spD));if(cone>0.){l+=spC*cone/(1.+sd*sd*.012)*(useP>.5?sh(pS,pM,p):1.)*(.4+.9*pow(max(dot(rd,-spD),0.),3.));}
for(int k=0;k<${MAXP};k++){vec3 f=p-pt[k].xyz;l+=pc[k]/(1.+dot(f,f)*pt[k].w);}
float x=exp(-D*dt);S+=T*l*(1.-x);T*=x;if(T<.01)break;}
gl_FragColor=vec4(S,T);}`, { sS: X(), pS: X(), tM: X(), tW: X(), sM: Mx(), pM: Mx(), sunD: V3(), sunC: V3(), amb: V3(), spP: V3(), spD: V3(), spC: V3(), spA: V(.8, .9), pt: { value: Array.from({ length: MAXP }, () => new T.Vector4(0, 0, 0, 1)) }, pc: { value: Array.from({ length: MAXP }, () => new T.Vector3()) }, plume: { value: [new T.Vector4(), new T.Vector4()] }, den: N(.01), H: N(6), y0: N(), far: N(200), cloud: N(), flash: N(), useP: N() });
    this.cmp = m(DEP + `uniform sampler2D t,ao,vol;uniform mat4 VP,Vw;uniform vec2 apx;uniform float scl,rain,foc;
vec2 uvOf(vec3 p){vec4 q=VP*vec4(p,1.);return q.xy/q.w*.5+.5;}
void main(){vec4 m4=texture2D(t,v);vec3 c=min(m4.rgb,vec3(60.));if(any(isnan(c))||any(isinf(c)))c=vec3(0.);float z=Z(v);float refl=isnan(m4.a)?0.:clamp(1.-m4.a,0.,1.);
float o=0.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)o+=texture2D(ao,v+(vec2(x,y)-.5)*apx).r;o*=.25;o=mix(o,1.,smoothstep(foc*1.5,foc*5.,z));c*=mix(o,1.,clamp(dot(c,vec3(.12)),0.,.7));
if(refl>.03&&z<nf.y*.6){vec3 p=WP(v),V=normalize(p-cp);vec2 q=p.xz/scl;vec2 r1=texture2D(tNo,q*.11+tm*.006).rg-.5,r2=texture2D(tNo,q*.37-tm*.011).rg-.5;float j=ign(gl_FragCoord.xy+fr*5.588),j2=ign(gl_FragCoord.yx+fr*3.17+11.);
vec3 n=normalize(vec3(r1.x*.09+r2.x*.07+(j-.5)*.035,1.,r1.y*.09+r2.y*.07+(j2-.5)*.07));vec3 R=reflect(V,n);R.y=abs(R.y);float F=.03+.97*pow(1.-max(dot(-V,n),0.),4.);
float s=z*.006*(1.+j);vec3 h=p+vec3(0.,z*.0008,0.);vec3 hit=vec3(0.);float ok=0.;for(int i=0;i<${hi ? 30 : 16};i++){h+=R*s;vec2 u=uvOf(h);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float hz=dot(h-cp,-vec3(Vw[0][2],Vw[1][2],Vw[2][2])),sz=Z(u);if(hz>sz+s*.05&&hz<sz+s*2.6+z*.01){hit=min(texture2D(t,u).rgb,vec3(14.));ok=smoothstep(0.,.08,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));break;}s*=1.17;}
c+=hit*ok*F*refl*1.15;}
vec4 f=vec4(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++)f+=texture2D(vol,v+(vec2(x,y)-.5)*apx);f*=.25;if(any(isnan(f)))f=vec4(0.,0.,0.,1.);c=c*f.a+f.rgb;if(any(isnan(c)))c=vec3(0.);gl_FragColor=vec4(max(c,0.),1.);}`, { t: X(), ao: X(), vol: X(), VP: Mx(), Vw: Mx(), apx: V(), scl: N(1), rain: N(), foc: N(40) });
    this.taa = m(DEP + `uniform sampler2D t,hs;uniform mat4 pVP;uniform float keep;vec3 k(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ik(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
void main(){vec3 c=k(texture2D(t,v).rgb),a=c,b=c,m=c,m2=c*c;float dz=1.;vec2 best=v;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){if(x==0&&y==0)continue;vec2 u=v+vec2(x,y)*px;vec3 s=k(texture2D(t,u).rgb);m+=s;m2+=s*s;float q=texture2D(d,u).r;if(q<dz){dz=q;best=u;}}
m/=9.;vec3 sg=sqrt(max(m2/9.-m*m,0.));vec4 p=pVP*vec4(WP(best),1.);vec2 u=p.xy/p.w*.5+.5+(v-best);if(keep<.5||u.x<0.||u.x>1.||u.y<0.||u.y>1.){gl_FragColor=vec4(ik(c),1.);return;}
vec3 h=k(texture2D(hs,u).rgb);if(any(isnan(h)))h=c;h=clamp(h,m-sg*1.35,m+sg*1.35);float mv=length((u-v)/px);gl_FragColor=vec4(ik(mix(h,c,mix(.075,.22,clamp(mv*.06,0.,1.)))),1.);}`, { t: X(), hs: X(), pVP: Mx(), keep: N() });
    // lens blur, with bright points opening into discs
    this.dof = m(DEP + `uniform sampler2D t;uniform float foc,ap;float C(float z){float c=(1./foc-1./z)*ap;return clamp(sign(c)*max(0.,abs(c)-.09)*1.1,-1.,1.);}
void main(){float z=Z(v),r=abs(C(z));vec3 s=min(texture2D(t,v).rgb,vec3(30.));float w=1.;float rot=ign(gl_FragCoord.xy)*.6;float rr=r;for(int i=0;i<6;i++){float g=float(i)*1.047;rr=max(rr,max(0.,-C(Z(v+vec2(cos(g),sin(g))*px*12.))));}
if(rr>.03)for(int i=0;i<${hi ? 44 : 22};i++){float f=sqrt((float(i)+.5)/${hi ? '44' : '22'}.),g=float(i)*2.39996+rot;vec2 u=v+vec2(cos(g),sin(g))*px*f*rr*${hi ? '15' : '9'}.;float zz=Z(u),cc=abs(C(zz));float k=smoothstep(f*rr-.1,f*rr+.05,zz<z-.02*z?cc:max(cc*.0+min(cc,1.),0.));vec3 q=min(texture2D(t,u).rgb,vec3(30.));k*=1.+min(dot(q,vec3(.33)),6.)*.8;s+=q*k;w+=k;}
gl_FragColor=vec4(s/w,1.);}`, { t: X(), foc: N(40), ap: N(4) });
    this.down = m('uniform sampler2D t;uniform vec2 sp;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec3 s=min(texture2D(t,v+vec2(x,y)*sp).rgb,vec3(30.));float k=(x==0?2.:1.)*(y==0?2.:1.)/(1.+(th>0.?max(s.r,max(s.g,s.b)):0.));c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}', { t: X(), sp: V(), th: N() });
    this.upm = m('uniform sampler2D t,s;uniform vec2 sp;uniform float k;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)c+=texture2D(t,v+vec2(x,y)*sp).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(mix(texture2D(s,v).rgb,c/16.,k),1.);}', { t: X(), s: X(), sp: V(), k: N(.62) });
    this.fin = m(`uniform sampler2D t,bl,bs;uniform float ex,wetL,asp,sat,cool,veil,zoom;uniform vec3 vA,vB;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 agx(vec3 c){const mat3 I=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);c=I*max(c,1e-6);c=clamp((log2(c)+12.47393)/(4.026069+12.47393),0.,1.);vec3 a=c*c,b=a*a;c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
vec3 s=vec3(1.38);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.32));l=dot(c,vec3(.2126,.7152,.0722));c=l+s*(c-l);const mat3 O=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(O*c,0.,1.);}
// drops sitting on the glass, some of them running
vec3 drops(vec2 u,float am){vec3 o=vec3(0.);for(int k=0;k<3;k++){float s=k==0?9.:k==1?17.:34.;vec2 p=u*vec2(asp,1.)*s;float col=floor(p.x),run=step(.86,h1(vec2(col,float(k)*7.+2.)))*step(float(k),.5);p.y+=run*(tm*.5+.6*sin(tm*.7+col))+h1(vec2(col,3.))*9.;vec2 i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*17.);if(r>am*(k==2?.62:k==0?.09:.2))continue;vec2 c=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.55;f-=c;f.y*=run>.5?.62:.85;f.x+=.05*sin(f.y*11.+r*40.);float R=mix(.07,.24,h1(i+1.7));float l=length(f);float a=smoothstep(R,R*.72,l);if(a>0.){vec2 n=f/R;o=vec3(-n*(.5+dot(n,n))*R/s*vec2(1./asp,1.)*3.4,a);}}return o;}
void main(){vec2 e=v-.5;float r2=dot(e,e);vec2 u=v;float dr=0.;vec3 D=vec3(0.);if(wetL>0.){D=drops(v,wetL);u+=D.xy;dr=D.z;}
vec2 ca=e*r2*.006;vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);
vec3 q=(texture2D(t,u+px*vec2(1,0)).rgb+texture2D(t,u-px*vec2(1,0)).rgb+texture2D(t,u+px*vec2(0,1)).rgb+texture2D(t,u-px*vec2(0,1)).rgb)*.25;c=max(c+clamp(c-q,-.25,.25)*.55*(1.-dr),0.);
if(dr>0.){vec3 bb=texture2D(bs,u).rgb;c=mix(c,mix(c,bb,.45)*(1.+.9*smoothstep(.2,1.,D.y*60.))*mix(1.,.62,smoothstep(.0,.012,length(D.xy))),dr);}
vec3 B=texture2D(bl,v).rgb;c=mix(c,B,.085)+B*vec3(1.,.42,.2)*.018;if(veil>.004){vec2 z=e*vec2(asp,1.);float al=0.,li=0.;for(int k=0;k<4;k++){float s=fract(-zoom*.9+float(k)*.25),w=sin(s*3.14159);vec2 q=z*mix(1.5,.16,s)+float(k)*.37+.2;float n=texture2D(tNo,q).r*.6+texture2D(tNo,q*2.6).g*.3+texture2D(tNo,q*6.).r*.1;float a=smoothstep(.62-.42*veil,.98-.35*veil,n)*w*veil;al=al+(1.-al)*a;li+=a*n;}c=mix(c,mix(vA,vB,clamp(li*.9,0.,1.)),min(al*1.25,.97));}c*=ex*(1.-r2*.95);
c=agx(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*mix(vec3(.90,.99,1.10),vec3(1.05,1.,.93),smoothstep(.05,.65,l)),cool);
float g=texture2D(tNo,gl_FragCoord.xy/512.+vec2(h1(vec2(fr,1.)),h1(vec2(fr,2.)))).b-.5;c+=g*.075*(1.-l)*(.3+l*1.6);c+=(h1(gl_FragCoord.xy+fr)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: X(), bl: X(), bs: X(), ex: N(1), wetL: N(), asp: N(1.7), sat: N(.92), cool: N(1), veil: N(), zoom: N(), vA: V3(), vB: V3() });
  }
  size(w, h) { this.w = w; this.h2 = h; for (const t of [this.main, this.comp, ...this.h, this.lens]) t.setSize(w, h); const a2 = w >> 1, b2 = h >> 1; this.ao.setSize(a2, b2); this.vol.setSize(a2, b2); let a = w, b = h; this.b.forEach((t, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); this.up[i]?.setSize(a, b); }); this.G.px.value.set(1 / w, 1 / h); this.fresh = true; }
  // the scene is drawn into this buffer, so its surfaces have to be prepared for it
  into(f) { this.r.setRenderTarget(this.main); const p = f(); this.r.setRenderTarget(null); return p; }
  warm() { for (const m of [this.aom, this.volm, this.cmp, this.taa, this.dof, this.down, this.upm, this.fin]) { const s = new T.Scene(), q = new T.Mesh(this.q.geometry, m); q.frustumCulled = false; s.add(q); if (m === this.fin) this.r.compile(s, this.cam); else this.into(() => this.r.compile(s, this.cam)); } }
  pass(mat, to) { this.q.material = mat; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, o, air, fx) {
    const r = this.r, G = this.G, P = cam.projectionMatrix.elements, w = this.w, h = this.h2; this.n = (this.n + 1) % 4096; const clean = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    P[8] += (halton(this.n % 8 + 1, 2) - .5) * 2 / w; P[9] += (halton(this.n % 8 + 1, 3) - .5) * 2 / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.setRenderTarget(this.main); r.render(scene, cam);
    G.d.value = this.main.depthTexture; G.nf.value.set(cam.near, cam.far); G.iVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); G.cp.value.copy(cam.position); G.fr.value = this.n % 64; G.tm.value = o.time;
    const A = this.aom.uniforms; A.R.value = o.ao; A.ky.value = Math.tan(cam.fov * Math.PI / 360); this.pass(this.aom, this.ao);
    const S = this.volm.uniforms; if (o.sun.shadow.map) { S.sS.value = o.sun.shadow.map.depthTexture; S.sM.value.copy(o.sun.shadow.matrix); S.pS.value = (o.spot.shadow.map ?? o.sun.shadow.map).depthTexture; S.pM.value.copy(o.spot.shadow.matrix); S.useP.value = o.spot.shadow.map ? 1 : 0; this.pass(this.volm, this.vol); }
    const C = this.cmp.uniforms; C.t.value = this.main.texture; C.ao.value = this.ao.texture; C.vol.value = this.vol.texture; C.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); C.Vw.value.copy(cam.matrixWorldInverse); C.apx.value.set(2 / w, 2 / h); C.scl.value = o.scl; C.foc.value = o.focus; this.pass(this.cmp, this.comp);
    const X = this.taa.uniforms, [now, was] = this.n & 1 ? this.h : [this.h[1], this.h[0]]; X.t.value = this.comp.texture; X.hs.value = was.texture; X.pVP.value.copy(this.prev ?? clean); X.keep.value = this.fresh ? 0 : 1; this.fresh = false; this.pass(this.taa, now); this.prev = clean;
    const D = this.dof.uniforms; D.t.value = now.texture; D.foc.value = o.focus; D.ap.value = o.ap; this.pass(this.dof, this.lens);
    if (air) { const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.lens); r.render(air, cam); if (fx) r.render(fx, cam); r.autoClear = ac; }
    let src = this.lens; this.b.forEach((b, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.sp.value.set(1 / src.width, 1 / src.height); u.th.value = i ? 0 : 1; this.pass(this.down, b); src = b; });
    for (let i = 4; i >= 0; i--) { const u = this.upm.uniforms; u.t.value = src.texture; u.s.value = this.b[i].texture; u.sp.value.set(1 / src.width, 1 / src.height); this.pass(this.upm, this.up[i]); src = this.up[i]; }
    const F = this.fin.uniforms; F.t.value = this.lens.texture; F.bl.value = src.texture; F.bs.value = this.b[2].texture; F.ex.value = o.exp; F.wetL.value = o.lensRain; F.asp.value = w / h; F.sat.value = o.sat ?? .92; F.veil.value = o.veil ?? 0; F.zoom.value = o.zoom ?? 0; if (o.haze) { const a = o.haze.hor, b = o.haze.sun, k = o.haze.si * .09; F.vA.value.set(a.r, a.g, a.b).multiplyScalar(.8); F.vB.value.set(a.r * 1.3 + b.r * k, a.g * 1.3 + b.g * k, a.b * 1.3 + b.b * k); } this.pass(this.fin, null);
  }
}
