// Everything small that moves: sparks, smoke, petals, fireworks, splashes, and the cursor's wake.
// One set of textures on the graphics chip holds every particle. Anything in the scene can burst into it.
import * as T from './three.module.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const TINT = c => { const k = new T.Color(c); return (Math.round(Math.min(k.r, 1) * 255) << 16) + (Math.round(Math.min(k.g, 1) * 255) << 8) + Math.round(Math.min(k.b, 1) * 255); };
const v3 = () => new T.Vector3(), NB = 24;
export class Sparks {
  constructor(r, post, noise, hi) {
    this.r = r; this.post = post; this.ok = !!r.getContext().getExtension('EXT_color_buffer_float'); this.n = 0; this.flip = 0; this.queue = []; this.awake = {}; this.t = 0; this.fw = 0; this.speed = 0; this.shockT = 9; this.on = this.ok;
    const W = this.W = hi ? 256 : 128, q = hi ? 1 : .25, P = this.P = {}; let at = 0;
    // each kind is one shared pool, however many things feed it
    for (const [k, n] of [['spark', 6144], ['smoke', 2048], ['petal', 1024], ['rocket', 256], ['star', 8192], ['drop', 1024], ['splash', 4096], ['shed', 2048]]) { P[k] = { at, n: Math.round(n * q), head: 0, kind: Object.keys(P).length }; at += P[k].n; }
    const H = this.H = Math.ceil(at / W); this.total = at;
    const rt = () => new T.WebGLRenderTarget(W, H, { count: 3, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false });
    this.S = [rt(), rt()]; const N = (x = 0) => ({ value: x }), X = () => ({ value: null }), V = () => ({ value: v3() }), A4 = n => ({ value: Array.from({ length: n }, () => new T.Vector4()) });
    this.U = { tA: X(), tB: X(), tC: X(), tF: X(), tL: X(), tNo: N(noise), dt: N(), tm: N(), gy: N(-1e5), gc: V(), rain: N(), wind: V(), shock: { value: new T.Vector4(0, 0, 0, 9) }, camR: V(), camU: V(), VP: { value: new T.Matrix4() }, fk: N(1), nb: N(0), bA: A4(NB), bB: A4(NB), bC: A4(NB), bD: A4(NB), shed: N(), fr: N() };
    const D = `precision highp float;precision highp int;precision highp sampler2D;
#define W ${W}
${Object.entries(P).map(([k, p]) => `#define ${k.toUpperCase()}0 ${p.at}\n#define ${k.toUpperCase()}N ${p.n}`).join('\n')}
#define STARS ${P.star.n / 64}
uint hs(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
vec4 h4(int i,int f){uint a=hs(uint(i)*1973u+uint(f)*9277u+1u),b=hs(a+1u),c=hs(b+1u),d=hs(c+1u);return vec4(a,b,c,d)/4294967295.;}
ivec2 px(int i){return ivec2(i%W,i/W);}`;
    this.simM = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: this.U, vertexShader: VS, fragmentShader: D + `
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;layout(location=2) out vec4 oC;
uniform sampler2D tA,tB,tC,tF,tL,tNo;uniform float dt,tm,gy,rain,fk,shed,fr;uniform vec3 gc,wind,camR,camU;uniform vec4 shock;uniform mat4 VP;uniform int nb;uniform vec4 bA[${NB}],bB[${NB}],bC[${NB}],bD[${NB}];
vec3 ball(vec4 r){float z=r.x*2.-1.,a=r.y*6.2832,s=sqrt(1.-z*z);return vec3(cos(a)*s,z,sin(a)*s);}
vec3 flowAt(vec3 p,out float m){vec4 q=VP*vec4(p,1.);vec2 u=q.xy/q.w*.5+.5;if(q.w<0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){m=0.;return vec3(0.);}vec3 f=texture(tF,u).xyz;m=f.z;return (camR*f.x+camU*f.y)*fk;}
vec3 curl(vec3 p){vec2 a=texture(tNo,p.xz*.021+tm*.008).rg-.5,b=texture(tNo,p.xy*.027-tm*.006+.3).rg-.5;return vec3(a.x+b.y,(a.y-b.x)*.6,a.y+b.x);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);int i=c.y*W+c.x;vec4 a=texelFetch(tA,c,0),b=texelFetch(tB,c,0),m=texelFetch(tC,c,0);vec4 r=h4(i,int(fr)),r2=h4(i+77777,int(fr));bool live=a.w<b.w;float sc=max(m.y,.01);
if(live){ // ---- life, velocity, position
a.w+=dt;vec3 vel=b.xyz;float fm;vec3 fl=flowAt(a.xyz,fm);
if(shock.w<1.6){vec3 e=a.xyz-shock.xyz;float d=length(e.xz)+.01,w=(d-shock.w*17.)/2.4;vel+=(vec3(e.x,0.,e.z)/d*1.+vec3(0.,.4,0.))*exp(-w*w)*exp(-shock.w*2.2)*46.*dt*(i>=PETAL0&&i<ROCKET0?1.4:1.);}
fl*=min(1.,7./max(length(fl),.01));if(i<SMOKE0||i>=SHED0){vel.y-=9.8*sc*dt*(i>=SHED0?.55:.8);vel*=exp(-dt*1.1);vel+=curl(a.xyz/sc)*9.*sc*dt+wind*dt*2.;vel+=fl*dt*5.;a.xyz+=vel*dt;if(a.y<gy+.03&&vel.y<0.){a.y=gy+.03;vel=vec3(vel.x*.55,-vel.y*.38,vel.z*.55);}}
else if(i<PETAL0){float k=a.w/b.w;vel.y+=(1.1-k*.8)*sc*dt;vel*=exp(-dt*.9);vel+=curl(a.xyz/sc*.8)*4.6*sc*dt+wind*dt*1.7*k;vel+=fl*dt*4.;a.xyz+=vel*dt;}
else if(i<ROCKET0){bool down=a.y<=gy+.05;if(down){a.y=gy+.05;vel.y=max(vel.y,0.);vel.xz*=exp(-dt*1.6);vel.xz+=(wind.xz*.25+curl(a.xyz).xz*.8)*dt+fl.xz*dt*2.4;if(vel.y>.6)a.y+=vel.y*dt*2.;}
else{vel.y-=2.6*dt;vel*=exp(-dt*1.5);vel+=curl(a.xyz*1.7)*vec3(9.,3.,9.)*dt+wind*dt*1.6;vel+=fl*dt*4.5;}a.xyz+=vel*dt;}
else if(i<STAR0){vel.y-=9.8*sc*dt;a.xyz+=vel*dt;if(vel.y<.5*sc){a.w=b.w;m.w+=1.;}}
else if(i<DROP0){vel.y-=2.6*sc*dt;vel*=exp(-dt*1.75);vel+=wind*dt*.6*sc;a.xyz+=vel*dt;}
else if(i<SPLASH0){a.xyz+=vel*dt;if(a.y<gy){a.y=gy+.02;a.w=b.w;m.w+=1.;}}
else{if((i-SPLASH0)%4>0){vel.y-=11.*dt;a.xyz+=vel*dt;if(a.y<gy)a.w=b.w;}}
b.xyz=vel;}
else{ // ---- a free slot can be taken: by a burst, or by something that just died
for(int k=0;k<nb;k++){int s=int(bA[k].w),n=int(bB[k].w);if(i<s||i>=s+n)continue;float sp=bD[k].x,rad=bD[k].y,s1=bC[k].y;vec3 d=ball(r);
a.xyz=bA[k].xyz+ball(r2)*rad*sqrt(r.z)*vec3(1.,bD[k].w,1.);b.xyz=bB[k].xyz+d*sp*(.35+.65*r.w);b.w=bC[k].z*(.55+.6*r2.w);a.w=fract(r2.z*7.)*dt;m=vec4(bC[k].x,s1*(.7+.6*r.w),r2.x,m.w);}
if(i>=STAR0&&i<DROP0){int p=ROCKET0+(i-STAR0)/STARS;vec4 q=texelFetch(tC,px(p),0);if(q.w!=m.w){vec4 pp=texelFetch(tA,px(p),0);vec3 d=ball(r);float ring=step(.72,h4(p,int(q.w)).x);d=normalize(mix(d,vec3(d.x,d.y*.12,d.z),ring));a=vec4(pp.xyz,0.);b=vec4(d*q.y*15.*(.8+.28*r.w*(1.-ring))+vec3(0.,q.y*1.4,0.),1.5+r2.x*1.1);m=vec4(q.x,q.y,r2.y,q.w);}}
if(i>=DROP0&&i<SPLASH0&&rain>.02&&gy>-1e4&&r.x<rain*dt*2.4){float R=16.*sqrt(r.y),g=r.z*6.2832;a=vec4(gc.x+cos(g)*R,gy+7.+r.w*9.,gc.z+sin(g)*R,0.);b=vec4(wind.x*5.,-17.-4.*r2.x,wind.z*5.,3.);a.xz-=b.xz*(a.y-gy)/19.;m=vec4(0.,1.,r2.y,m.w);}
if(i>=SPLASH0&&i<SHED0){int j=i-SPLASH0,p=DROP0+j/4;vec4 q=texelFetch(tC,px(p),0);if(q.w!=m.w){vec4 pp=texelFetch(tA,px(p),0);a=vec4(pp.xyz,0.);float g=r.x*6.2832;b=j%4==0?vec4(0.,0.,0.,.5+.2*r.y):vec4(cos(g)*(.5+r.y),1.7+1.7*r.z,sin(g)*(.5+r.y),.6);m=vec4(0.,1.,r2.y,q.w);}}
if(i>=SHED0&&i<SHED0+SHEDN&&shed>.5&&r.x<dt*1.6){vec4 l=texelFetch(tL,ivec2((i-SHED0)%64,(i-SHED0)/64),0);float fm;vec3 f=flowAt(l.xyz,fm);if(l.w>.5&&fm>.22){a=vec4(l.xyz,0.);f*=min(1.,4.5/max(length(f),.01));b=vec4(f*(.35+.65*r.y)+ball(r2)*.9+vec3(0.,2.2*r.z,0.),.5+1.*r.w);m=vec4(16756832.,.8+.5*r2.w,r2.y,0.);}}
}oA=a;oB=b;oC=m;}` });
    // ---- how each kind looks. The same particles can be drawn twice: once in the air, once in the wet floor.
    const Q = post.volm.uniforms; this.pix = N(.001); this.sz = N(1);
    const share = { ...this.U, d: post.G.d, nf: post.G.nf, cp: post.G.cp, iVP: post.G.iVP, ps: post.G.px, tM: X(), pt: Q.pt, pc: Q.pc, spP: Q.spP, spD: Q.spD, spC: Q.spC, spA: Q.spA, sunC: Q.sunC, sunD: Q.sunD, amb: Q.amb, pix: this.pix }; this.share = share;
    const quad = new T.InstancedBufferGeometry(); quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); this.scene = new T.Scene(); this.views = [];
    const vs = D + `uniform sampler2D tA,tB,tC;uniform int base,kind;uniform float mir,gy,pix,tm;uniform vec3 cp,spP,spD,spC,sunC,sunD,amb;uniform vec2 spA;uniform vec4 pt[7];uniform vec3 pc[7];
out vec2 q;flat out vec4 col;flat out float seed;out float vz;flat out float prog;
vec3 lit(vec3 p){vec3 l=amb*1.2+sunC*(.3+1.2*pow(max(dot(normalize(p-cp),sunD),0.),4.));vec3 e=p-spP;float sd=length(e);l+=spC*smoothstep(spA.x,spA.y,dot(e/sd,spD))/(1.+sd*sd*.012)*.9;for(int k=0;k<7;k++){vec3 f=p-pt[k].xyz;l+=pc[k]/(1.+dot(f,f)*pt[k].w)*1.5;}return l;}
void main(){int i=base+gl_InstanceID;vec4 a=texelFetch(tA,px(i),0),b=texelFetch(tB,px(i),0),m=texelFetch(tC,px(i),0);q=position.xy;seed=m.z;gl_Position=vec4(2.,2.,2.,1.);col=vec4(0.);vz=1.;prog=0.;if(a.w>=b.w)return;
float k=a.w/b.w,s=m.y;prog=k;int t=int(m.x);vec3 tint=vec3(t>>16,(t>>8)&255,t&255)/255.,p=a.xyz,vel=b.xyz;if(mir>.5){p.y=2.*gy-p.y;vel.y=-vel.y;if(p.y>gy)return;}
vec4 c=viewMatrix*vec4(p,1.);float z=-c.z;if(z<.8)return;vz=z;float mn=z*pix;
if(kind==0||kind==3||kind==4||kind==7||(kind==5)||(kind==6&&gl_InstanceID%4>0)){vec3 vv=(viewMatrix*vec4(vel,0.)).xyz;vec2 dir=vv.xy;float L=length(dir);dir=L>1e-4?dir/L:vec2(0.,1.);bool water=kind>=5&&kind<7;float w0=water?.010:(kind==4?.10:kind==3?.12:.016)*s,w=max(w0,mn*(kind==4||kind==3?1.25:.7)),len=w+L*(water?.012:kind==4?.105:kind==3?.13:.030);
c.xy+=vec2(-dir.y,dir.x)*position.x*w+dir*position.y*len;float dim=min(1.,w0/w*1.6+.12);
if(water)col=vec4(lit(p)*(kind==5?.32:.75)*dim,0.);
else{float hot=kind==4?1.-smoothstep(0.,.16,k):1.-smoothstep(0.,.35,k);vec3 e=mix(tint*mix(vec3(1.),vec3(1.,.38,.12),kind==4?smoothstep(.55,1.,k)*.5:smoothstep(.1,.9,k)),vec3(1.,.93,.78),hot*.75);float tw=kind==4?mix(1.,.35+1.3*step(.45,fract(seed*17.+tm*(5.+seed*6.))),smoothstep(.5,.8,k)):1.;col=vec4(e*(kind==4?8.5:kind==3?11.:kind==7?2.6:7.)*pow(1.-k,kind==4?1.1:.8)*(.4+dim*.8)*tw,0.);}}
else if(kind==1){float S=(.16+1.25*pow(k,.7))*s;S=max(S,mn);float g=seed*6.28+tm*.22*(seed-.5),cs=cos(g),sn=sin(g);c.xy+=mat2(cs,sn,-sn,cs)*position.xy*S;float al=smoothstep(0.,.10,k)*pow(1.-k,1.5)*.30*smoothstep(2.,6.,z);vec3 l=lit(p)*tint;col=vec4(l*.7,al);}
else if(kind==2){float g=seed*40.+a.w*(1.+seed*2.)*2.2;bool dn=p.y<gy+.09&&p.y>gy-.09;vec3 X1=dn?vec3(cos(seed*44.),0.,sin(seed*44.)):normalize(vec3(cos(g),sin(g*.7)*.6,sin(g))),Y1=dn?vec3(-X1.z,.05,X1.x):normalize(cross(X1,vec3(sin(g*.5),.7,cos(g*.6))));float S=max(.17*s,mn*1.1);vec3 wp=p+(X1*position.x*.62+Y1*position.y)*S;if(dn&&mir<.5)wp.y+=.03;c=viewMatrix*vec4(wp,1.);float sh=.55+.45*abs(dot(normalize(cross(X1,Y1)),normalize(p-cp)));col=vec4(tint*(lit(p)*.62*sh+tint*.05),smoothstep(0.,.05,k)*smoothstep(1.,.88,k));}
else{float S=.05+.34*k;if(mir>.5)return;c=viewMatrix*vec4(p+vec3(position.x*S,.015,position.y*S),1.);col=vec4(lit(p)*.34*(1.-k)*smoothstep(70.,25.,z),0.);}
gl_Position=projectionMatrix*c;}`;
    const fs = `precision highp float;precision highp sampler2D;in vec2 q;flat in vec4 col;flat in float seed,prog;in float vz;out vec4 o;uniform sampler2D d,tM,tNo;uniform vec2 nf,ps;uniform mat4 iVP;uniform float mir,gy,tm;uniform vec3 cp;uniform int kind;
void main(){vec2 u=gl_FragCoord.xy*ps;float dz=texture(d,u).r,z=dz*2.-1.;z=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));float g=1.;
if(mir>.5){vec4 w=iVP*vec4(vec3(u,dz)*2.-1.,1.);w/=w.w;if(abs(w.y-gy)>.35)discard;float rf=clamp(1.-texture(tM,u).a,0.,1.);if(rf<.03)discard;vec3 V=normalize(w.xyz-cp);float n=texture(tNo,w.xz*.37-tm*.011).r;g=rf*(.05+.95*pow(1.-max(-V.y,0.),3.))*(.35+1.3*smoothstep(.35,.7,n))*.9;}else if(vz>z+.02)discard;
if(kind==1){float n=texture(tNo,q*.13+seed).r*.65+texture(tNo,q*.34+seed*3.+prog*.05).g*.35;float a=smoothstep(1.,.15,length(q)+(n-.5)*.9)*col.a*(mir>.5?g:clamp((z-vz)*.8,0.,1.));o=vec4(col.rgb*a,a);return;}
if(kind==2){float l=length(q*vec2(1.,.92)+vec2(0.,.22*q.x*q.x));float a=smoothstep(1.,.86,l)*col.a*g;vec3 c=col.rgb*(.72+.5*smoothstep(-1.,1.,q.y))*(.86+.14*step(.06,abs(q.x)));o=vec4(c*a,a);return;}
if(kind==6&&col.a==0.&&abs(q.x)<=1.){}
float a;if(kind==6&&ringOnly()){float l=length(q);a=smoothstep(.16,.0,abs(l-.82));}else a=smoothstep(1.,.0,abs(q.x))*smoothstep(1.,.25,abs(q.y));o=vec4(min(col.rgb,vec3(14.))*a*g,0.);}`.replace('if(kind==6&&col.a==0.&&abs(q.x)<=1.){}\n', '').replace('ringOnly()', 'rg>.5').replace('flat in float seed,prog;', 'flat in float seed,prog,rg;');
    const vs2 = vs.replace('flat out float prog;', 'flat out float prog,rg;').replace('prog=0.;if(', 'prog=0.;rg=kind==6&&gl_InstanceID%4==0?1.:0.;if(');
    for (const mir of [1, 0]) for (const k of ['smoke', 'petal', 'splash', 'drop', 'star', 'rocket', 'spark', 'shed']) { const p = P[k]; if (mir && (k === 'drop')) continue; const g = quad.clone(); g.instanceCount = p.n; const mt = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...share, base: N(p.at), kind: N(p.kind), mir: N(mir) }, vertexShader: vs2, fragmentShader: fs, side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); const o = new T.Mesh(g, mt); o.frustumCulled = false; o.renderOrder = this.views.length; this.scene.add(o); this.views.push({ o, k, mir }); }
    // ---- the cursor moves a small patch of fluid that covers the screen. Heat rides along and fades.
    const FW = 144, FH = 80, fr = () => new T.WebGLRenderTarget(FW, FH, { type: T.HalfFloatType, depthBuffer: false }); this.F = [fr(), fr()]; this.D = [fr(), fr()]; const e = { value: new T.Vector2(1 / FW, 1 / FH) }, fm = (f, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;uniform vec2 e;uniform sampler2D t;' + f, uniforms: { t: X(), e, ...u }, depthTest: false, depthWrite: false, blending: T.NoBlending });
    this.add = fm('uniform vec2 a,b,k;uniform float asp,dt,hit;void main(){vec4 f=texture2D(t,v-texture2D(t,v).xy*dt*vec2(1./asp,1.));f.xy*=exp(-dt*1.7);f.z*=exp(-dt*.75);vec2 p=(v-a)*vec2(asp,1.),s=(b-a)*vec2(asp,1.);float h=clamp(dot(p,s)/max(dot(s,s),1e-7),0.,1.);float w=exp(-dot(p-s*h,p-s*h)*420.)*hit;f.xy=mix(f.xy,k,w*.6);f.z=min(1.,f.z+w*min(1.,length(k)*1.3)*.55);gl_FragColor=f;}', { a: { value: new T.Vector2() }, b: { value: new T.Vector2() }, k: { value: new T.Vector2() }, asp: N(1.7), dt: N(), hit: N() });
    this.div = fm('void main(){gl_FragColor=vec4(.5*(texture2D(t,v+vec2(e.x,0.)).x-texture2D(t,v-vec2(e.x,0.)).x+texture2D(t,v+vec2(0.,e.y)).y-texture2D(t,v-vec2(0.,e.y)).y),0.,0.,1.);}');
    this.jac = fm('void main(){vec2 c=texture2D(t,v).xy;float p=texture2D(t,v+vec2(e.x,0.)).y+texture2D(t,v-vec2(e.x,0.)).y+texture2D(t,v+vec2(0.,e.y)).y+texture2D(t,v-vec2(0.,e.y)).y;gl_FragColor=vec4(c.x,(p-c.x)*.25,0.,1.);}');
    this.grad = fm('uniform sampler2D p;void main(){vec4 f=texture2D(t,v);f.xy-=.5*vec2(texture2D(p,v+vec2(e.x,0.)).y-texture2D(p,v-vec2(e.x,0.)).y,texture2D(p,v+vec2(0.,e.y)).y-texture2D(p,v-vec2(0.,e.y)).y);gl_FragColor=f;}', { p: X() });
    this.heat = { tF: this.U.tF, fs: { value: new T.Vector2(1, 1) } }; this.U.tF.value = this.F[0].texture; this.m = null; this.was = null; addEventListener('pointermove', ev => { this.m = [ev.clientX / innerWidth, 1 - ev.clientY / innerHeight]; }, { passive: true }); addEventListener('pointerout', ev => { if (!ev.relatedTarget) this.m = this.was = null; });
    this.lt = new T.DataTexture(new Float32Array(64 * 32 * 4), 64, 32, T.RGBAFormat, T.FloatType); this.lt.needsUpdate = true; this.U.tL.value = this.lt;
    if (this.ok) { r.setRenderTarget(this.S[0]); r.setClearColor(0, 0); for (const t of [...this.S, ...this.F, ...this.D]) { r.setRenderTarget(t); r.clear(); } r.setRenderTarget(null); }
  }
  // ---- anything can call this: a stove, a tyre, a landing coin
  burst(kind, n, at, o = {}) {
    if (!this.on || n < 1) return; at = at.clone(); const p = this.P[kind]; n = Math.min(Math.round(n), p.n); let s = p.head; this.awake[kind] = Math.max(this.awake[kind] ?? 0, this.t + (o.life ?? 1) * 1.2); if (kind === 'rocket') { n = 1; this.awake.star = this.t + 6; if (p.head > 62) s = 0; p.head = (s + 1) % 64; this.queue.push([p.at + s, 1, at, o]); return; }
    const a = Math.min(n, p.n - s); this.queue.push([p.at + s, a, at, o]); if (n > a) this.queue.push([p.at, n - a, at, o]); p.head = (s + n) % p.n;
  }
  shock(p) { this.U.shock.value.set(p.x, p.y, p.z, 0); }
  // letters shed sparks from points spread over their faces
  letters(mesh) {
    const a = this.lt.image.data; if (!mesh) { a.fill(0); this.lt.needsUpdate = true; this.U.shed.value = 0; return; } if (!mesh.userData.pts) { const P = mesh.geometry.attributes.position, I = mesh.geometry.index, n = (I ? I.count : P.count) / 3, A = v3(), B = v3(), C = v3(), cum = []; let sum = 0; const g = k => I ? I.getX(k) : k; mesh.geometry.computeBoundingBox(); const front = mesh.geometry.boundingBox.max.z * .6; for (let i = 0; i < n; i++) { A.fromBufferAttribute(P, g(i * 3)); B.fromBufferAttribute(P, g(i * 3 + 1)); C.fromBufferAttribute(P, g(i * 3 + 2)); const ok = Math.min(A.z, B.z, C.z) > front; sum += ok ? B.clone().sub(A).cross(C.clone().sub(A)).length() : 0; cum.push(sum); } const out = []; for (let k = 0; k < 2048; k++) { const x = Math.random() * sum; let lo = 0, hi = n - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < x ? lo = m + 1 : hi = m; } A.fromBufferAttribute(P, g(lo * 3)); B.fromBufferAttribute(P, g(lo * 3 + 1)); C.fromBufferAttribute(P, g(lo * 3 + 2)); let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; } out.push(A.clone().addScaledVector(B.sub(A), u).addScaledVector(C.sub(A), w)); } mesh.userData.pts = out; }
    mesh.updateWorldMatrix(true, false); const q = v3(); mesh.userData.pts.forEach((p, i) => { q.copy(p).applyMatrix4(mesh.matrixWorld); a.set([q.x, q.y, q.z, 1], i * 4); }); this.lt.needsUpdate = true; this.U.shed.value = 1;
  }
  // the same patch of fluid softens the letters and lights them up where you touched
  melt(m) {
    const H = this.heat, U = this.U; const was = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { was.call(this, s, r); Object.assign(s.uniforms, { tF: H.tF, tNoS: U.tNo, fs: H.fs, uTs: U.tm }); s.vertexShader = 'uniform sampler2D tF,tNoS;uniform float uTs;varying float vH;\n' + s.vertexShader.replace('#include <project_vertex>', `{vec4 c0=projectionMatrix*modelViewMatrix*vec4(transformed,1.);vec2 u=clamp(c0.xy/c0.w*.5+.5,0.,1.);vec3 f=texture2D(tF,u).xyz;vH=f.z;float n=texture2D(tNoS,vec2(transformed.x*.23,transformed.y*.05+uTs*.02)).r,n2=texture2D(tNoS,transformed.xy*.5+uTs*.05).g-.5;float k=f.z*f.z;transformed.y-=k*(.22+1.05*smoothstep(.4,.75,n))*max(transformed.y+.15,0.)*.62;transformed.xy+=f.xy*f.z*.22+n2*k*.12;}
#include <project_vertex>`); s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float h=smoothstep(.05,.9,vH);totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(6.4,1.15,.10),h*.95)+vec3(1.8,.3,.02)*h;}'); }; m.customProgramCacheKey = () => 'melt'; return m;
  }
  pass(m, to) { const p = this.post; p.q.material = m; this.r.setRenderTarget(to); this.r.render(p.sc, p.cam); }
  fluid(dt) {
    const m = this.m, w = this.was; let hit = 0; const A = this.add.uniforms, asp = innerWidth / innerHeight; if (m && w) { const dx = (m[0] - w[0]) * asp, dy = m[1] - w[1], L = Math.hypot(dx, dy); if (L > .0006) { const k = Math.min(1, 1.6 / (L / dt)) / dt; A.a.value.set(...w); A.b.value.set(...m); A.k.value.set(dx * k, dy * k); hit = 1; this.speed = Math.max(this.speed, 1); } } this.was = m ? [...m] : null;
    this.speed *= Math.exp(-dt * .9); if (this.speed < .01) { if (this.speed > 0) { this.speed = 0; for (const t of this.F) { this.r.setRenderTarget(t); this.r.clear(); } } return; }
    A.t.value = this.F[0].texture; A.asp.value = asp; A.dt.value = dt; A.hit.value = hit; this.pass(this.add, this.F[1]); this.div.uniforms.t.value = this.F[1].texture; this.pass(this.div, this.D[0]); for (let i = 0; i < 12; i++) { this.jac.uniforms.t.value = this.D[0].texture; this.pass(this.jac, this.D[1]); this.D.reverse(); }
    this.grad.uniforms.t.value = this.F[1].texture; this.grad.uniforms.p.value = this.D[0].texture; this.pass(this.grad, this.F[0]);
  }
  // o: { cam, d, ground, centre, rain, wind }
  step(dt, o) {
    if (!this.on) return; this.t += dt; const U = this.U; dt = Math.min(dt, .04); this.fluid(Math.max(dt, .004)); if (this.speed > 0) this.awake.shed = this.t + 2; if (o.rain > .02) { this.awake.drop = this.t + 1.5; this.awake.splash = this.t + 2; }
    U.shock.value.w += dt; U.dt.value = dt; U.tm.value = o.time; U.fr.value = this.n = (this.n + 1) % 100000; U.gy.value = o.ground; U.gc.value.copy(o.centre); U.rain.value = o.rain; U.wind.value.set(...o.wind); U.tF.value = this.F[0].texture; this.heat.tF.value = this.F[0].texture; const e = o.cam.matrixWorld.elements; U.camR.value.set(e[0], e[1], e[2]); U.camU.value.set(e[4], e[5], e[6]); U.VP.value.multiplyMatrices(o.cam.projectionMatrix, o.cam.matrixWorldInverse); U.fk.value = o.d * .5; this.pix.value = 2 * Math.tan(o.cam.fov * Math.PI / 360) / this.post.h2; this.share.tM.value = this.post.main.texture;
    const any = this.queue.length || Object.values(this.awake).some(t => t > this.t); if (!any) { for (const v of this.views) v.o.visible = false; return; }
    const Q = this.queue.splice(0, NB); U.nb.value = Q.length; Q.forEach(([s, n, p, q], i) => { const v = q.vel ?? [0, 0, 0]; U.bA.value[i].set(p.x, p.y, p.z, s); U.bB.value[i].set(v[0], v[1], v[2], n); U.bC.value[i].set(TINT(q.color ?? '#ffb060'), q.size ?? 1, q.life ?? 1, 0); U.bD.value[i].set(q.spread ?? 1, q.radius ?? .05, 0, q.flat ?? 1); }); if (this.queue.length > 60) this.queue.length = 60;
    const [a, b] = this.flip ? [this.S[1], this.S[0]] : this.S; U.tA.value = a.textures[0]; U.tB.value = a.textures[1]; U.tC.value = a.textures[2]; this.pass(this.simM, b); this.flip ^= 1; U.tA.value = b.textures[0]; U.tB.value = b.textures[1]; U.tC.value = b.textures[2]; this.r.setRenderTarget(null);
    for (const v of this.views) v.o.visible = (this.awake[v.k] ?? 0) > this.t && (!v.mir || o.wet); // a pool nobody feeds is not drawn
  }
}
