// What makes things look used: one shared layer of grime, scratches, dust and rain on every surface, plus the air itself.
import * as T from './three.module.min.js';
const R0 = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function makeNoise() {
  const N = 512, d = new Uint8Array(N * N * 4), r = R0(99), grid = {}, oct = (f, k) => grid[f + '_' + k] ??= Float32Array.from({ length: f * f }, r);
  const vn = (x, y, f, k) => { const g = oct(f, k), X = x / N * f, Y = y / N * f, a = X | 0, b = Y | 0, u = X - a, v = Y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), A = (a + 1) % f, B = (b + 1) % f; return (g[b * f + a] * (1 - s) + g[b * f + A] * s) * (1 - t) + (g[B * f + a] * (1 - s) + g[B * f + A] * s) * t; };
  const scr = new Float32Array(N * N); for (let i = 0; i < 420; i++) { let x = r() * N, y = r() * N, a = r() * 6.28; const l = 20 + r() * 150, k = .25 + r() * .75, c = (r() - .5) * .012; for (let j = 0; j < l; j++) { x += Math.cos(a); y += Math.sin(a); a += c; scr[(((y | 0) % N + N) % N) * N + (((x | 0) % N + N) % N)] = k; } }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { let s = 0, q = 0, a = .5; for (let o = 0, f = 5; o < 6; o++, f *= 2) { s += a * vn(x, y, f, 0); q += a * vn(x, y, f, 1); a *= .5; } const st = z => Math.max(0, Math.min(255, ((z - .5) * 1.75 + .5) * 255)); d[i * 4] = st(s); d[i * 4 + 1] = st(q); d[i * 4 + 2] = r() * 255; d[i * 4 + 3] = scr[i] * 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const G = { tNo: { value: makeNoise() }, uWet: { value: 0 }, uRain: { value: 0 }, uTm: { value: 0 } };
const C = T.ShaderChunk;
C.common += '\nvarying vec3 vWW;varying vec3 vWN;float gRefl=0.;\n';
C.project_vertex += `
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWW=(modelMatrix*q).xyz;}
`;
C.opaque_fragment += '\n#ifdef OPAQUE\ngl_FragColor.a=1.-clamp(gRefl,0.,1.);\n#endif\n';
const pars = `
#ifndef NOWEAR
uniform sampler2D tNo;uniform float uWet,uRain,uTm;
vec4 tri(vec3 p,vec3 w){return texture2D(tNo,p.zy)*w.x+texture2D(tNo,p.xz)*w.y+texture2D(tNo,p.xy)*w.z;}
float ring(vec2 p){float o=0.;for(int k=0;k<2;k++){vec2 q=p*(k==0?1.:1.7)+float(k)*3.3,i=floor(q),f=fract(q)-.5;float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),t=fract(uTm*.9+r);vec2 c=(vec2(fract(r*7.1),fract(r*13.7))-.5)*.5;float l=length(f-c);o+=sin((l-t*.42)*70.)*smoothstep(.05,.0,abs(l-t*.42))*(1.-t);}return o;}
#endif
`;
const wear = `
#ifndef NOWEAR
{vec3 N=inverseTransformDirection(normal,viewMatrix),w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;float dst=length(vViewPosition),near1=1.-smoothstep(60.,160.,dst);
vec4 a=tri(vWW*.085,w),b=tri(vWW*.42+.3,w),c4=tri(vWW*1.7+.7,w);float up=smoothstep(.55,.95,N.y),metal=metalnessFactor;
float gr=smoothstep(.42,.82,a.r*.55+b.g*.5);float fine=(c4.r-.5);
diffuseColor.rgb*=mix(1.,.5,gr*(.85-.35*metal))*(1.+fine*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.86,.68),smoothstep(.5,.8,b.r)*.55*(1.-metal));
roughnessFactor=clamp(roughnessFactor+(gr-.35)*.32+(b.r-.5)*.34,.05,1.);float sc=max(c4.a,b.a*.7)*near1;roughnessFactor=mix(roughnessFactor,mix(.75,.55,metal),sc*.6);diffuseColor.rgb*=1.+sc*.35;
float dustK=up*smoothstep(.45,.8,a.g*.6+b.r*.4)*(1.-uWet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.165),dustK*.38);roughnessFactor=mix(roughnessFactor,.95,dustK*.6);
float e=.02;vec3 g=vec3(tri((vWW+vec3(e*3.,0,0))*.42+.3,w).r-b.r,tri((vWW+vec3(0,e*3.,0))*.42+.3,w).r-b.r,tri((vWW+vec3(0,0,e*3.))*.42+.3,w).r-b.r);float pud=0.;
if(uWet>0.){pud=up*smoothstep(.50,.62,texture2D(tNo,vWW.xz*.047+.13).r+uWet*.13)*uWet;float damp=uWet*(.45+.55*up)*(1.-metal);diffuseColor.rgb*=mix(1.,.46,damp);float run=(1.-up)*smoothstep(.45,.75,texture2D(tNo,vec2(vWW.x+vWW.z,vWW.y*.12-uTm*.012*uRain)*.5).g);roughnessFactor=mix(roughnessFactor,mix(.42,.2,up*.7+run*.6),damp*.9);roughnessFactor=mix(roughnessFactor,.055,pud);gRefl=max(gRefl,(pud*.95+up*uWet*.34*(1.-gr*.5))*(1.-metal*.5));}
N=normalize(N-g*4.2*(1.-pud)*near1*(1.-.55*metal));if(uRain>0.&&pud>.05&&dst<90.){vec2 q=vWW.xz*1.5;float r0=ring(q);N.xz+=vec2(ring(q+vec2(.03,0))-r0,ring(q+vec2(0,.03))-r0)*.35*pud*uRain;N=normalize(N);}
normal=normalize((viewMatrix*vec4(N,0.)).xyz);}
#endif
`;
for (const k of ['standard', 'physical']) { const L = T.ShaderLib[k]; L.fragmentShader = L.fragmentShader.replace('void main() {', pars + 'void main() {').replace('#include <clearcoat_normal_fragment_begin>', wear + '#include <clearcoat_normal_fragment_begin>'); }
T.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, G); };
export const clean = m => { m.defines = { ...m.defines, NOWEAR: '' }; return m; };

// ---- dust, rain and embers, lit by the same lamps as everything else
export function makeAir(post, hi) {
  const sc = new T.Scene(), V = post.volm.uniforms, share = { d: post.G.d, nf: post.G.nf, cp: post.G.cp, tm: post.G.tm, pt: V.pt, pc: V.pc, spP: V.spP, spD: V.spD, spC: V.spC, spA: V.spA, sunC: V.sunC, sunD: V.sunD, amb: V.amb, px: post.G.px }, ctl = { box: { value: new T.Vector3(40, 22, 40) }, org: { value: new T.Vector3() }, foc: { value: 40 }, ap: { value: 4 }, wv: { value: new T.Vector3(0, -28, 0) }, wo: { value: new T.Vector3() }, wd: { value: new T.Vector3() } };
  const mk = (n, rain) => {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const r = R0(rain ? 7 : 13); g.setAttribute('rnd', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, r), 4)); g.instanceCount = n;
    const u = { ...share, ...ctl, amt: { value: 0 } }, m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: u, defines: rain ? { RAIN: '' } : {},
      vertexShader: `attribute vec4 rnd;varying vec2 q;varying vec3 col;varying float al,vz;uniform vec3 wv,wo,wd,box,org,cp,spP,spD,spC,sunC,sunD,amb;uniform vec2 spA;uniform vec4 pt[7];uniform vec3 pc[7];uniform float tm,amt,foc,ap;
void main(){q=position.xy;vec3 vel;
#ifdef RAIN
vel=wv-vec3(0.,8.*rnd.w,0.);vec3 off=wo-vec3(0.,8.*rnd.w*tm,0.);
#else
vel=vec3(0.);vec3 off=wd+vec3(.12,.05,.07)*(rnd.w+.3)*tm;
#endif
vec3 p=rnd.xyz*box+off;
#ifndef RAIN
p+=vec3(sin(tm*.31+rnd.x*40.),sin(tm*.23+rnd.y*50.),cos(tm*.27+rnd.z*60.))*.5;
#endif
p=mod(p-org+box*.5,box)-box*.5+org;float on=step(fract(rnd.w*7.31),amt);vec3 l=amb*1.2+sunC*(.25+1.6*pow(max(dot(normalize(p-cp),sunD),0.),5.));vec3 e=p-spP;float sd=length(e);l+=spC*smoothstep(spA.x,spA.y,dot(e/sd,spD))/(1.+sd*sd*.012)*.9;for(int k=0;k<7;k++){vec3 f=p-pt[k].xyz;l+=pc[k]/(1.+dot(f,f)*pt[k].w)*1.5;}
vec4 c=viewMatrix*vec4(p,1.);vz=-c.z;float coc=abs(1./foc-1./max(vz,.5))*ap*vz*.0105;
#ifdef RAIN
vec3 a=normalize((viewMatrix*vec4(vel,0.)).xyz);vec3 sd2=normalize(cross(a,normalize(c.xyz)));float wd=.007+coc*.35;c.xyz+=a*position.y*.42+sd2*position.x*wd;al=.32*.007/wd;
#else
float s=.018+.03*rnd.w*rnd.w;float S=s+coc*1.1;c.xy+=position.xy*S;al=1.5*s*s/(S*S)*max(.08,.4+.6*sin(tm*(1.+rnd.x*2.)+rnd.y*30.));al=min(al,1.);
#endif
al*=on*smoothstep(1.5,7.,vz);col=l;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `varying vec2 q;varying vec3 col;varying float al,vz;uniform sampler2D d;uniform vec2 nf,px;void main(){float z=texture2D(d,gl_FragCoord.xy*px).r*2.-1.;z=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));if(vz>z)discard;
#ifdef RAIN
float a=smoothstep(1.,.0,abs(q.x))*smoothstep(1.,.3,abs(q.y));
#else
float a=smoothstep(1.,.55,length(q));
#endif
gl_FragColor=vec4(min(col,vec3(6.))*a*al,1.);}` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; sc.add(o); return u.amt;
  };
  return { scene: sc, ctl, dust: mk(hi ? 2600 : 900, false), rain: mk(hi ? 9000 : 2600, true) };
}
