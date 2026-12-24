// The ground everything stands on: real India terrain, sea, sky, cities, trees, clouds.
import * as T from './three.module.min.js';
import { G, clean } from './surface.js';
export const W = 400;                       // world is 400 units wide, 1 unit is about 10 km
const LON0 = 64.5, M1 = 41.5, SPAN = 37;
const merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
export const toWorld = (lon, lat) => [(lon - LON0) / SPAN * W - W / 2, (M1 - merc(lat)) / SPAN * W - W / 2];
export const toLonLat = (x, z) => {
  const m = M1 - (z + W / 2) / W * SPAN;
  return [LON0 + (x + W / 2) / W * SPAN, (Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 4) * 360 / Math.PI];
};
export const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const U = { time: { value: 0 }, night: { value: 0 }, detail: { value: 1 }, wind: { value: .2 }, geo: { value: new T.Vector4(0, 1, 0, 0) }, focus: { value: new T.Vector3() }, border: { value: 1 } };

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cloudSh(vec2 p,float t){return smoothstep(.52,.72,fbm(p*.022+vec2(t*.004,t*.0015)));}
`;
const kept = {}, loadImg = src => kept[src] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function loadWorld(scene, stops, hi, onStep) {
  const N = 2048;
  const [hImg, col, masks, night] = await Promise.all(['height.png', 'color.jpg', 'masks.png', 'night.jpg'].map(async s => { const i = await loadImg(s); onStep(); return i; }));
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); cx.drawImage(hImg, 0, 0);
  const px = cx.getImageData(0, 0, N, N).data, H = new Float32Array(N * N), ao = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { H[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 65535 * 16 - 4; ao[i] = px[i * 4 + 2]; }
  const at = (x, z) => {
    const u = Math.min(N - 1.001, Math.max(0, (x / W + .5) * N - .5)), v = Math.min(N - 1.001, Math.max(0, (z / W + .5) * N - .5));
    const a = u | 0, b = v | 0, f = u - a, g = v - b, k = b * N + a;
    return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N] * (1 - f) + H[k + N + 1] * f) * g;
  };
  const half = new Uint16Array(N * N * 2);
  const heightTex = new T.DataTexture(half, N, N, T.RGFormat, T.HalfFloatType);
  heightTex.magFilter = heightTex.minFilter = T.LinearFilter;
  const S = hi ? 900 : 480, geo = new T.BufferGeometry(), P = new Float32Array((S + 1) ** 2 * 3), I = new Uint32Array(S * S * 6);
  for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setIndex(new T.BufferAttribute(I, 1));
  const sync = () => {
    for (let i = 0; i < N * N; i++) { half[i * 2] = T.DataUtils.toHalfFloat(H[i]); half[i * 2 + 1] = T.DataUtils.toHalfFloat(ao[i] / 255); }
    heightTex.needsUpdate = true;
    for (let j = 0, q = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const x = (i / S - .5) * W, z = (j / S - .5) * W; P[q++] = x; P[q++] = at(x, z); P[q++] = z; }
    geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere();
  };
  // level the ground where a monument will stand
  const flatten = (x, z, r) => {
    const c = N / W, y0 = Math.max(.14, at(x, z)); let s = 0, n = 0;
    for (let a = 0; a < 24; a++) { const h = at(x + Math.cos(a) * r * .6, z + Math.sin(a) * r * .6); if (h > 0) { s += h; n++; } }
    const y = n ? (s / n + y0) / 2 : y0, R = r * 1.45;
    for (let j = Math.floor((z - R + W / 2) * c); j <= (z + R + W / 2) * c; j++) for (let i = Math.floor((x - R + W / 2) * c); i <= (x + R + W / 2) * c; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const d = Math.hypot((i + .5) / c - W / 2 - x, (j + .5) / c - W / 2 - z), k = j * N + i;
      if (d < R && H[k] > 0) { const w = 1 - T.MathUtils.smoothstep(d, r, R); H[k] += (y - H[k]) * w; ao[k] += (255 - ao[k]) * w; }
    }
    return y;
  };
  for (const s of stops) if (s.pad) s.y = flatten(s.x, s.z, 17);
  sync(); onStep();

  const tex = (img, srgb) => { const t = new T.Texture(img); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  kept.maps ??= { tC: { value: tex(col, true) }, tM: { value: tex(masks) }, tN: { value: tex(night) } }; const maps = { tH: { value: heightTex }, ...kept.maps };
  const wpos = s => { s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;'); };

  const land = clean(new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }));
  land.onBeforeCompile = s => { Object.assign(s.uniforms, G);
    Object.assign(s.uniforms, maps, { uT: U.time, uNight: U.night, uB: U.border, uF: U.focus, uGeo: U.geo }); wpos(s);
    s.fragmentShader = `varying vec3 vWP;uniform sampler2D tH,tC,tM,tN;uniform float uT,uNight,uB,uWet;uniform sampler2D tNo;uniform vec3 uF;uniform vec4 uGeo;float gSE,gN;vec2 gUV;float gPud,gAO,gWet,gD,gSd;${NOISE}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=vec2(h21(i+g),h21(i+g+17.3));vec2 r=abs(g+o*.7-f);float d=max(r.x,r.y);if(d<a){b=a;a=d;id=h21(i+g+3.1);}else if(d<b)b=d;}return vec2(b-a,id);}
` + s.fragmentShader
      .replace('#include <map_fragment>', `
gUV=vWP.xz/${W}.+.5; gD=distance(cameraPosition,vWP); {float lo=(64.5+gUV.x*37.)*.0174533,la=2.*atan(exp((41.5-gUV.y*37.)*.0174533))-1.5707963; gSE=sin(la)*uGeo.x+cos(la)*uGeo.y*cos(uGeo.z+lo); gN=mix(uNight,smoothstep(.03,-.13,gSE),uGeo.w);}
vec3 c=texture2D(tC,gUV).rgb; vec3 m=texture2D(tM,gUV).rgb; vec2 hh=texture2D(tH,gUV).rg; gAO=hh.y;
gSd=(m.r*255.-128.)*.0326; float inn=smoothstep(-.12,.12,gSd);
float L=dot(c,vec3(.3,.6,.1)); c=mix(vec3(L),c,1.32)*1.95; c=max(c,0.);
float green=clamp((c.g-max(c.r,c.b)*.86)*22.,0.,1.), flatl=1.-smoothstep(.9,2.6,hh.x);
float nearK=1.-smoothstep(45.,150.,gD);
vec2 q=vWP.xz+vec2(fbm(vWP.xz*.6),fbm(vWP.zx*.6))*.5;
vec2 f1=cell(q*1.9); float edge=smoothstep(.0,.07,f1.x);
vec3 crop=mix(vec3(.075,.13,.028),vec3(.29,.225,.085),step(.62,f1.y)); crop=mix(crop,vec3(.045,.085,.022),step(.86,f1.y)); crop=mix(crop,vec3(.17,.2,.05),step(f1.y,.2));
crop*=.75+.5*vn(q*vec2(26.,5.)+f1.y*40.); crop=mix(crop*.62,crop,edge);
c=mix(c,mix(c,crop,.62),nearK*flatl*inn*(.35+.65*green));
c*=mix(1.,.66+.68*fbm(vWP.xz*3.2),.35+.55*nearK);
c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.80,.86,.95)*.62,(1.-inn)*.8);
float line=clamp(gD*.0011,.05,.5);
gWet=smoothstep(.25,.7,m.b)*(1.-smoothstep(3.,5.,hh.x))*inn; c=mix(c,vec3(.035,.085,.09),gWet*.9);
float sl=m.g*255./10.*.0977; c=mix(c,vec3(.93,.9,.8),(1.-smoothstep(line*.35,line*.8,sl))*.34*uB*smoothstep(.35,.7,gSd));
c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.78)*.62*mix(1.,.55,uWet*nearK); {float a=texture2D(tNo,vWP.xz*.021).r,b=texture2D(tNo,vWP.xz*.17).g; c*=.55+.5*a+.5*b;} gPud=uWet*nearK*flatl*inn*smoothstep(.55,.68,texture2D(tNo,vWP.xz*.053+.4).r+.06*uWet); c=mix(c,vec3(.018,.02,.022),gPud*.8);
diffuseColor.rgb=c; float bl=(1.-smoothstep(line*.7,line*1.5,abs(gSd)))*uB;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.3),bl*.6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.96,.6,uWet),.07,max(gWet,gPud)); gRefl=max(gWet,gPud)*.9;')
      .replace('#include <normal_fragment_maps>', `
{float e=1./2048.; float s=${W}./2048.; float a=texture2D(tH,gUV-vec2(e,0)).r,b=texture2D(tH,gUV+vec2(e,0)).r,d=texture2D(tH,gUV-vec2(0,e)).r,g=texture2D(tH,gUV+vec2(0,e)).r;
vec3 n=vec3((a-b)*1.25,2.*s,(d-g)*1.25); float k=(1.-smoothstep(20.,120.,gD))*(1.-max(gWet,gPud)); n.xz*=1.-gPud;
vec2 p=vWP.xz*4.; float o=fbm(p); n.xz+=k*.16*vec2(o-fbm(p+vec2(.12,0)),o-fbm(p+vec2(0,.12)));
normal=normalize((viewMatrix*vec4(normalize(n),0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>', `
{float n=texture2D(tN,gUV).r; float z=1.-smoothstep(40.,170.,gD); vec2 g=vWP.xz*6.; float sp=smoothstep(.62,.95,h21(floor(g)))*smoothstep(.45,.05,length(fract(g)-.5))*5.;
vec3 w=mix(vec3(1.,.55,.2),vec3(1.,.82,.55),h21(floor(g)+9.)); totalEmissiveRadiance+=w*mix(n*n*1.5,(n*.10+smoothstep(.1,.6,n)*sp*.55),z)*gN*smoothstep(-.1,.2,gSd);
totalEmissiveRadiance+=vec3(1.,.60,.26)*bl*(.02+1.15*gN); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.42,.16)*exp(-gSE*gSE*420.)*.22*uGeo.w;}`)
      .replace('#include <aomap_fragment>', `
float cs=1.-.42*cloudSh(vWP.xz,uT)*(1.-uNight); reflectedLight.directDiffuse*=cs*mix(.45,1.,gAO)*mix(1.,smoothstep(-.05,.14,gSE),uGeo.w*(1.-uNight)); reflectedLight.directSpecular*=cs; reflectedLight.indirectDiffuse*=gAO*gAO*.85+.15; reflectedLight.indirectSpecular*=gAO;`);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `
{vec2 e=abs(vWP.xz)/${W / 2}.; float k=smoothstep(.84,.99,max(e.x,e.y)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(.94+.12*fbm(vWP.xz*.03)),k);}
#include <fog_fragment>`);
  };
  const HAZE = `{vec2 e=abs(vWP.xz)/${W / 2}.; float far=max(e.x,e.y),sp=.015+max(0.,far-.95)*.35,hs=0.; for(int i=-4;i<5;i++){vec2 o=vec2(float(i))*sp*.25*(e.x>e.y?vec2(0,1):vec2(1,0)); hs+=smoothstep(-.02,.1,texture2D(tH,clamp(vWP.xz/${W}.+.5+o,.002,.998)).r);} float k=smoothstep(.84,.99,far)*smoothstep(0.,1.,hs/9.)*smoothstep(1.24,.99,far+.3*fbm(vWP.xz*.03)-.12); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(.94+.12*fbm(vWP.xz*.03)),k);}\n#include <fog_fragment>`;
  const terrain = new T.Mesh(geo, land); terrain.receiveShadow = true; scene.add(terrain);

  const seaM = clean(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .1, metalness: 0, envMapIntensity: .8 }));
  seaM.onBeforeCompile = s => { Object.assign(s.uniforms, G);
    Object.assign(s.uniforms, maps, { uT: U.time, uNight: U.night }); wpos(s);
    s.fragmentShader = `varying vec3 vWP;uniform sampler2D tH;uniform float uT,uNight;float gD,gFoam;${NOISE}
float wave(vec2 p){float t=uT;return vn(p*.9+vec2(t*.35,t*.2))*.5+vn(p*2.3+vec2(-t*.5,t*.3))*.3+vn(p*5.6+vec2(t*.7,-t*.6))*.16+vn(p*13.+vec2(-t,t*1.1))*.07;}
` + s.fragmentShader
      .replace('#include <map_fragment>', `gD=distance(cameraPosition,vWP); vec2 uvm=vWP.xz/${W}.+.5; float d=mix(-texture2D(tH,clamp(uvm,0.,1.)).r,1.4,smoothstep(.475,.499,max(abs(uvm.x-.5),abs(uvm.y-.5))));
float dn=d+(.5-fbm(vWP.xz*.9))*.12; vec3 c=mix(vec3(.050,.115,.105),vec3(.012,.052,.066),smoothstep(.04,.34,dn)); c=mix(c,vec3(.004,.016,.030),smoothstep(.3,.95,dn));
c*=.82+.36*fbm(vWP.xz*.18+3.); gFoam=smoothstep(.10,.0,d)*smoothstep(.42,.62,vn(vWP.xz*4.+uT*.25)+.35*sin(d*60.+uT*1.2)*.5); gFoam*=(1.-smoothstep(60.,170.,gD)); gFoam=max(gFoam,.0);
diffuseColor.rgb=mix(c,vec3(.42,.45,.46),gFoam*.7);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.07,.34,smoothstep(20.,320.,gD)),.9,gFoam); gRefl=(1.-gFoam)*.9*(1.-smoothstep(90.,260.,gD));')
      .replace('#include <normal_fragment_maps>', `{float e=.05+gD*.0009; float a=wave(vWP.xz),b=wave(vWP.xz+vec2(e,0)),c2=wave(vWP.xz+vec2(0,e)); float k=.10/(1.+gD*.010);
float big=fbm(vWP.xz*.10+uT*.01); k*=.55+big; normal=normalize((viewMatrix*vec4(normalize(vec3((a-b)/e*k,1.,(a-c2)/e*k)),0.)).xyz);}`).replace('#include <fog_fragment>', HAZE);
  };
  const sea = new T.Mesh(new T.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), seaM); sea.receiveShadow = true; scene.add(sea);
  return { drop: () => heightTex.dispose(), at, flatten, sync, terrain, sea, mats: { land, seaM } };
}

// ---------- merging helper (positions, normals, uvs, colours)
export function merge(parts) {
  let n = 0; const list = parts.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g; if (p.m) g.applyMatrix4(p.m); n += g.attributes.position.count; return [g, new T.Color(p.c ?? 0xffffff), p.k ?? 0]; });
  const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), V = new Float32Array(n * 2), C = new Float32Array(n * 3), K = new Float32Array(n); let o = 0;
  for (const [g, c, k] of list) { const l = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); Q.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) V.set(g.attributes.uv.array, o * 2); for (let i = 0; i < l; i++) { C.set([c.r, c.g, c.b], (o + i) * 3); K[o + i] = k; } o += l; }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(Q, 3)); r.setAttribute('uv', new T.BufferAttribute(V, 2)); r.setAttribute('color', new T.BufferAttribute(C, 3)); r.setAttribute('kind', new T.BufferAttribute(K, 1)); return r;
}
export const M4 = (x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
const box = (w, h, d) => new T.BoxGeometry(w, h, d);

// walls with real window rows, lit at night. Works on any instanced or plain box.
export function windowMaterial({ glass = false, cell = .085, lit = .42, ...o } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: glass ? .22 : .85, metalness: glass ? .35 : 0, vertexColors: true, ...o });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, G);
    s.uniforms.uNight = U.night;
    s.vertexShader = 'attribute float kind;varying float vK;varying vec3 vL;varying vec3 vN2;varying float vSeed;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vK=kind;vN2=normal;
#ifdef USE_INSTANCING
vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSeed=fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*7.31);
#else
vec3 sc=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vSeed=fract(modelMatrix[3].x*3.17);
#endif
vL=position*sc;`);
    s.fragmentShader = `varying float vK;varying vec3 vL;varying vec3 vN2;varying float vSeed;uniform float uNight;float gWin,gLit;${NOISE}` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
gWin=0.;gLit=0.;if(vK<.5&&abs(vN2.y)<.5){vec2 p=vec2(abs(vN2.x)>.5?vL.z:vL.x,vL.y)/${cell.toFixed(3)};vec2 f=fract(p),i=floor(p);vec2 aa=fwidth(p)*1.2;float fade=1.-smoothstep(.35,1.1,max(aa.x,aa.y));
vec2 a=smoothstep(vec2(${glass ? '.07' : '.26'})-aa,vec2(${glass ? '.07' : '.26'})+aa,f)*(1.-smoothstep(vec2(${glass ? '.93,.86' : '.74,.78'})-aa,vec2(${glass ? '.93,.86' : '.74,.78'})+aa,f));gWin=mix(${glass ? '.7' : '.25'},a.x*a.y,fade);
gLit=(.35+.9*h21(i*1.7+3.))*step(1.-${lit.toFixed(2)},h21(i+vSeed*91.));diffuseColor.rgb*=mix(1.,.86,smoothstep(.1,.0,f.y)*fade);diffuseColor.rgb=mix(diffuseColor.rgb,${glass ? 'diffuseColor.rgb*.55' : 'vec3(.05,.06,.07)'},gWin);}
if(vK<.5&&abs(vN2.y)<.5)diffuseColor.rgb*=.8+.2*smoothstep(0.,.25,vL.y+.0001);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.12,gWin);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=mix(vec3(1.,.58,.24),vec3(1.,.8,.52),vSeed)*gWin*gLit*uNight*${glass ? '1.5' : '1.35'};`);
  };
  m.customProgramCacheKey = () => 'win' + glass + cell + lit; return m;
}

export let treeGeo, leafTex;
export function buildCities(scene, w, stops, cities, hi) {
  for (const s of stops) s.trees = [];
  const house = (tank, step) => merge([
    { g: box(1, 1, 1), m: M4(0, .5, 0) }, { g: box(1.04, .04, 1.04), m: M4(0, 1.0, 0), k: 1, c: 0xd9d2c4 }, { g: box(.9, .01, .9), m: M4(0, 1.026, 0), k: 1, c: 0x8f8a80 },
    { g: box(.34, .16, .3), m: M4(-.24, 1.1, -.2), k: 1, c: 0xe6dfd0 }, ...(tank ? [{ g: new T.CylinderGeometry(.12, .12, .16, 8), m: M4(.25, 1.11, .2), k: 1, c: 0x111111 }] : []),
    ...(step ? [{ g: box(.5, .42, .62), m: M4(.18, 1.2, -.1) }, { g: box(.54, .03, .66), m: M4(.18, 1.42, -.1), k: 1, c: 0xd9d2c4 }] : [])]);
  const mat = windowMatCache(), geos = [house(1, 0), house(1, 1), house(0, 0)];
  const pal = ['#8f8676', '#8a7c66', '#97917f', '#7d6a50', '#8d6650', '#5f7a72', '#66757c', '#907564', '#7f7a70', '#8a5640', '#95835a', '#6c6256'].map(c => new T.Color(c));
  const R = rand(77), g = () => (R() + R() + R() - 1.5) / 1.5, busy = stops.filter(s => s.pad);
  const free = (x, z, r = 17.2) => busy.every(s => Math.hypot(s.x - x, s.z - z) > r);
  const place = (list, cast) => geos.forEach((geo, k) => {
    const L = list.filter((_, i) => i % 3 === k); if (!L.length) return;
    const m = new T.InstancedMesh(geo, mat, L.length); L.forEach((b, i) => { m.setMatrixAt(i, M4(b[0], b[1] - .03, b[2], b[3], b[4], b[5], b[6])); m.setColorAt(i, pal[(R() * pal.length) | 0]); });
    m.castShadow = cast; m.receiveShadow = true; scene.add(m);
  });
  const far = [];
  for (const [, lon, lat, pop] of cities.slice(0, 260)) {
    const [x, z] = toWorld(lon, lat), n = Math.min(190, 14 + pop ** .5 * .035) * (hi ? 1 : .5) | 0, sp = .9 + Math.sqrt(n) * .17, rot = R() * 1.5;
    for (let i = 0; i < n; i++) { const a = x + g() * sp * 1.6, b = z + g() * sp * 1.6, y = w.at(a, b); if (y < .1 || !free(a, b, 44)) continue; const c = Math.exp(-((a - x) ** 2 + (b - z) ** 2) / sp); far.push([a, y, b, rot, .14 + R() * .13, .1 + R() * .16 + c * R() * .5, .14 + R() * .13]); }
  }
  place(far, true);
  // dense streets round every monument
  for (const s of []) {
    const L = [], rot = R() * 1.4, cs = Math.cos(rot), sn = Math.sin(rot), n = hi ? 42 : 32, st = .62;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      if (i % 5 === 0 || j % 7 === 0) continue;
      const u = i * st + g() * .1, v = j * st + g() * .1, x = s.x + u * cs - v * sn, z = s.z + u * sn + v * cs, d = Math.hypot(u, v);
      if (d < 17.3 || d > 24.5 + 2 * Math.sin(Math.atan2(v, u) * 5 + s.x) || R() < .1 + (d - 17.3) * .09) continue;
      const y = w.at(x, z); if (y < .1) continue; const near = 1 - (d - 17.3) / 7;
      L.push([x, y, z, -rot + g() * .06, .3 + R() * .2, .16 + R() * .34 + (R() < .12 ? near * R() * 1.1 : 0), .3 + R() * .2]);
    }
    place(L, true);
  }
  const lt = document.createElement('canvas'); lt.width = lt.height = 256; { const x = lt.getContext('2d'), q = rand(41); for (let i = 0; i < 250; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * 104, l = 9 + q() * 13; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(q() * 6.28); const v = 110 + q() * 145 | 0; x.fillStyle = `rgb(${v * .92 | 0},${v},${v * .7 | 0})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .55, l, 0); x.quadraticCurveTo(0, l * .55, -l, 0); x.fill(); x.restore(); } }
  leafTex ??= Object.assign(new T.CanvasTexture(lt), { colorSpace: T.SRGBColorSpace, anisotropy: 4 });
  const cards = []; { const q = rand(17); for (let i = 0; i < 15; i++) { const a = i * 2.4, u = 1 - 2 * (i + .5) / 15, r = Math.sqrt(1 - u * u), n = new T.Vector3(Math.cos(a) * r, u * .72, Math.sin(a) * r), g = new T.PlaneGeometry(.62, .62), m = new T.Matrix4().compose(n.clone().multiplyScalar(.27).add(new T.Vector3(0, .82, 0)), new T.Quaternion().setFromEuler(new T.Euler(q() * 3, q() * 6, q() * 3)), new T.Vector3(1, 1, 1)); g.applyMatrix4(m); const p = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < p.count; k++) { const v = new T.Vector3(p.getX(k), p.getY(k) - .72, p.getZ(k)).normalize(); N.setXYZ(k, v.x, v.y, v.z); } cards.push({ g, c: new T.Color().setScalar(.5 + .5 * (u * .5 + .5)) }); } }
  const trunk = new T.CylinderGeometry(.035, .06, .7, 5); trunk.attributes.uv.array.fill(.5); const tree = treeGeo ??= merge([{ g: trunk, m: M4(0, .32, 0), c: 0x3a2c20 }, ...cards]);
  const fr = []; for (let a = 0; a < 9; a++) { const q = new T.PlaneGeometry(.8, .15, 5, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + .4; p.setXYZ(i, t, .22 * Math.sin(t * 2.6) - t * t * .62 - Math.abs(p.getY(i)) * .5, p.getY(i) * (1.1 - t)); } q.computeVertexNormals(); fr.push({ g: q, m: M4(0, 1.18, 0, a * .7 + (a % 2) * .1), c: a % 2 ? 0xffffff : 0xc9d6a4 }); }
  const palm = merge([{ g: new T.CylinderGeometry(.025, .05, 1.2, 6), m: M4(0, .6, 0), c: 0x9a8468 }, ...fr]);
  const leaf = new T.MeshStandardMaterial({ roughness: .62, vertexColors: true, side: T.DoubleSide, map: leafTex, alphaTest: .4 }), leafP = new T.MeshStandardMaterial({ roughness: .6, vertexColors: true, side: T.DoubleSide });
  leaf.onBeforeCompile = s => { Object.assign(s.uniforms, G); s.uniforms.uT = U.time; s.uniforms.uW = U.wind; s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uT*1.4+instanceMatrix[3].x*3.+position.y*2.)*(.018+.09*uW)*position.y+uW*.05*position.y;\n#endif'); };
  for (const s of busy) {
    const coast = /Mumbai|Kochi|Chennai/.test(s.place), T1 = [], T2 = [];
    for (let i = 0, n = hi ? 210 : 110; i < n; i++) { const a = R() * 6.283, d = 18.4 + Math.pow(R(), .8) * 26, va = Math.PI / 2 - (s.view.az || 0) * Math.PI / 180; if (Math.cos(a - va) > -.05) continue; const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = w.at(x, z); if (y < .1 || y > 5 || !free(x, z)) continue; (coast && R() < .5 || R() < .05 ? T2 : T1).push([x, y, z]); }
    for (const [L, geo] of [[T1, tree], [T2, palm]]) { if (!L.length) continue; const m = new T.InstancedMesh(geo, geo === palm ? leafP : leaf, L.length), c = new T.Color(); L.forEach((b, i) => { const k = geo === palm ? 3.4 + R() * 2.2 : 2.6 + R() * 2.6; m.setMatrixAt(i, M4(b[0], b[1] - .02, b[2], R() * 6, k)); m.setColorAt(i, c.setHSL(.2 + R() * .09, .22 + R() * .2, .16 + R() * .13)); }); m.castShadow = m.receiveShadow = true; m.visible = false; s.trees.push(m); scene.add(m); }
  }
}
let _wm; const windowMatCache = () => _wm ??= windowMaterial();

// ---------- life: boats, birds, clouds
export function buildLife(scene, w, stops) {
  const R = rand(5), hull = new T.Shape(); hull.moveTo(-.5, -.16); hull.lineTo(.2, -.16); hull.quadraticCurveTo(.5, -.1, .7, 0); hull.quadraticCurveTo(.5, .1, .2, .16); hull.lineTo(-.5, .16);
  const hg = new T.ExtrudeGeometry(hull, { depth: .16, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).rotateX(-Math.PI / 2);
  const bg = merge([{ g: hg }, { g: box(.5, .02, .22), m: M4(-.1, .2, 0), c: 0x9b7a55 }, { g: box(.26, .17, .18), m: M4(-.22, .28, 0), c: 0xf4f1ea }, { g: box(.32, .02, .23), m: M4(-.22, .38, 0), c: 0x3f8f9a }, { g: new T.CylinderGeometry(.008, .008, .5, 5), m: M4(.12, .42, 0), c: 0x333333 }]);
  const list = []; for (const s of stops.filter(s => /Mumbai|Kochi|Chennai/.test(s.place))) for (let i = 0; i < 400 && list.filter(b => b.s === s).length < 26; i++) { const a = R() * 6.28, d = 18.5 + R() * 20, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (w.at(x, z) < -.12) list.push({ s, x, z, a: R() * 6.28, v: R() < .55 ? .05 + R() * .12 : 0, k: .5 + R() * .7 }); }
  const boats = new T.InstancedMesh(bg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), Math.max(1, list.length)); boats.castShadow = true; boats.frustumCulled = false;
  const bc = ['#f5f3ee', '#2f6f9f', '#c8432b', '#2e8b74', '#f0b429']; list.forEach((_, i) => boats.setColorAt(i, new T.Color(bc[i % 5])));
  const wk = new T.PlaneGeometry(3.4, .9).rotateX(-Math.PI / 2).translate(-2, .012, 0);
  const wake = new T.InstancedMesh(wk, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float y=abs(v.y-.5)*2.,w=1.-v.x;float e=smoothstep(.22,.0,abs(y-w*.9))+smoothstep(.25,.0,y)*.6;gl_FragColor=vec4(vec3(.85),e*pow(v.x,1.6)*.45);}' }), Math.max(1, list.length)); wake.frustumCulled = false;
  scene.add(boats, wake);
  // birds
  const bird = new T.BufferGeometry(); bird.setAttribute('position', new T.Float32BufferAttribute([0, 0, .12, 0, 0, -.1, .34, 0, -.04, 0, 0, .12, -.34, 0, -.04, 0, 0, -.1], 3)); bird.setAttribute('normal', new T.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const n = 34, birds = new T.InstancedMesh(bird, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: U.time, f: U.focus }, vertexShader: 'uniform float uT;uniform vec3 f;void main(){float i=instanceMatrix[3].x;vec3 p=position;p.y+=abs(p.x)*sin(uT*(5.+mod(i,3.))+i*2.)*.7*step(.2,sin(uT*.5+i));float a=uT*(.10+.03*sin(i))+i*1.7+sin(i*4.)*.5;float r=7.+5.*sin(i*3.3);vec2 d=vec2(cos(a),-sin(a));vec3 fw=vec3(-sin(a),0.,-cos(a));vec3 sd=vec3(d.x,.25,d.y);vec3 q=f+vec3(d.x*r,11.+2.5*sin(i*5.+uT*.2),d.y*r)+(sd*p.x+vec3(0,1,0)*p.y+fw*p.z)*1.0;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.03,.03,.035,1.);}' }), n);
  for (let i = 0; i < n; i++) birds.setMatrixAt(i, new T.Matrix4().makeTranslation(i + 1, 0, 0)); birds.frustumCulled = false; scene.add(birds);
  // clouds: soft puffs, kept over the sea, the neighbours and the high mountains so India stays clear
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const x = cc.getContext('2d'), rr = rand(9);
  for (let i = 0; i < 90; i++) { const a = rr() * 6.28, d = rr() ** .8 * 70, r = 22 + rr() * 34, X = 128 + Math.cos(a) * d, Y = 134 + Math.sin(a) * d * .72, gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(255,255,255,.17)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
  const spots = [[70, 14.5], [86, 13], [89, 17], [91, 10], [84, 7.5], [87.5, 31.5], [92, 33.5], [80.5, 35.5], [97, 30], [98, 22], [96, 14], [66, 31], [68, 35.5], [73, 6.8], [99, 34], [85.5, 34.5], [89.5, 14], [65.8, 25.5], [94.5, 18.5]];
  const puffs = []; spots.forEach(([lo, la], s) => { const [X, Z] = toWorld(lo, la); for (let c = 0; c < 3; c++) { const ox = X + (R() - .5) * 26, oz = Z + (R() - .5) * 20, sc = .7 + R() * .9; for (let i = 0; i < 22; i++) { const a = R() * 6.28, d = R() ** .7; puffs.push([ox + Math.cos(a) * d * 8 * sc, 15 + s % 4 + (1 - d) * 2.6 * sc * R(), oz + Math.sin(a) * d * 4 * sc, (5.5 + R() * 6) * sc, R() * 6.28]); } } });
  const cu = { map: { value: new T.CanvasTexture(cc) }, uT: U.time, lit: { value: new T.Color(1, 1, 1) }, shade: { value: new T.Color(.6, .65, .75) }, op: { value: 1 } };
  const clouds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: cu,
    vertexShader: 'varying vec2 v;varying float a,b;uniform float uT;void main(){v=uv;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz+vec3(mod(uT*.05,60.)-3.,0,0),1.);float s=length(instanceMatrix[0].xyz);float r=atan(instanceMatrix[0].z,instanceMatrix[0].x);b=position.y+.5;a=smoothstep(24.,75.,-c.z);vec2 p=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;c.xy+=p*s;b=p.y+.5;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'varying vec2 v;varying float a,b;uniform sampler2D map;uniform vec3 lit,shade;uniform float op;void main(){float d=texture2D(map,v).a;d=smoothstep(.0,1.,d);gl_FragColor=vec4(mix(shade,lit,smoothstep(.1,.75,b+d*.15)),d*a*op*.55);}' }), puffs.length);
  puffs.forEach((p, i) => clouds.setMatrixAt(i, M4(p[0], p[1], p[2], p[4], p[3]))); clouds.frustumCulled = false; clouds.renderOrder = 5; /* clouds now live in the fog pass */
  return { clouds: cu, update(t) { list.forEach((b, i) => { const a = b.a + t * b.v * .12, r = b.v ? 1.6 : 0, X = b.x + Math.cos(a) * r, Z = b.z + Math.sin(a) * r, h = b.v ? -a - Math.PI / 2 : b.a; const bob = Math.sin(t * 1.3 + i) * .015; boats.setMatrixAt(i, M4(X, bob, Z, h, b.k, b.k, b.k, 0, Math.sin(t + i * 2) * .03)); wake.setMatrixAt(i, M4(X, 0, Z, h, b.v ? b.k : 0)); }); boats.instanceMatrix.needsUpdate = wake.instanceMatrix.needsUpdate = true; } };
}

// ---------- light for each hour of the day
const C = (h) => new T.Color(h);
// az is measured from the camera, so every monument is lit from the front and one side
export const HOURS = {
  dawn:  { az: 152, el: 13, sun: C('#ffbd90'), si: 3.6, top: C('#121d2c'), hor: C('#3b4856'), gnd: C('#0d0e11'), env: .5, exp: 1.3, night: .75, fog: .017, H: 4.2, wet: .55, rain: 0, dust: .7, lens: 0 },
  day:   { az: 148, el: 34, sun: C('#b9cbdd'), si: 1.5, top: C('#1d272f'), hor: C('#4b565c'), gnd: C('#0d0f10'), env: .8, exp: 1.3, night: .8, fog: .013, H: 7, wet: 1, rain: .8, dust: 0, lens: .5 },
  gold:  { az: -138, el: 15, sun: C('#ffb883'), si: 5.2, top: C('#15263f'), hor: C('#4a4648'), gnd: C('#100d0b'), env: .5, exp: 1.15, night: .7, fog: .011, H: 6, wet: .28, rain: 0, dust: 1, lens: 0 },
  dusk:  { az: 160, el: 24, sun: C('#7f9ccc'), si: 1.5, top: C('#0a1220'), hor: C('#2b3245'), gnd: C('#07080b'), env: .62, exp: 1.45, night: 1, fog: .014, H: 6, wet: .9, rain: .35, dust: .2, lens: .25 },
  night: { az: 156, el: 36, sun: C('#86a6d8'), si: 1.35, top: C('#070e1a'), hor: C('#1a2536'), gnd: C('#050609'), env: .6, exp: 1.5, night: 1, fog: .015, H: 5, wet: .7, rain: 0, dust: .9, lens: 0 },
};
export function makeSky(scene, renderer) {
  const n = (x = 0) => ({ value: x }), u = { top: { value: C('#fff') }, hor: { value: C('#fff') }, gnd: { value: C('#fff') }, sun: { value: C('#fff') }, dir: { value: new T.Vector3(0, 1, 0) }, night: U.night, uT: U.time, cov: n(.2), moon: n(), full: n(1), wax: n(1), fl: n(), seed: n(), rain: n(), wind: { value: new T.Vector2() }, plain: n() };
  const V = 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', Fr = `varying vec3 d;uniform vec3 top,hor,gnd,sun,dir;uniform float night,uT,cov,moon,full,wax,fl,seed,rain,plain;uniform vec2 wind;${NOISE}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.52));c=mix(c,gnd,smoothstep(0.,-.12,y));float s=max(dot(n,dir),0.),clr=1.-cov*.9;
c+=sun*(1.-moon)*(pow(s,1400.)*26.+pow(s,60.)*.35+pow(s,9.)*.16)*clr;c+=sun*moon*(pow(s,90.)*.3+pow(s,14.)*.05)*full*clr;
if(moon>.5&&s>.9985){vec3 a=normalize(cross(dir,vec3(0.,1.,0.))),b=cross(a,dir);vec2 q=vec2(dot(n,a),dot(n,b))/.028;float r=dot(q,q);if(r<1.){float z=sqrt(1.-r),ph=acos(clamp(1.-2.*full,-1.,1.));vec3 l=vec3(sin(ph)*wax,0.,-cos(ph));float li=smoothstep(-.05,.15,dot(vec3(q,z),l));c+=vec3(1.,.96,.88)*li*(1.7+.9*fbm(q*3.+4.))*clr;}}
if(y>.0){vec2 g=n.xz/(y+.4)*90.;float st=step(.985,h21(floor(g)))*smoothstep(.35,.0,length(fract(g)-.5));c+=st*night*smoothstep(.05,.4,y)*1.4*(1.-cov)*(1.-plain);
vec2 p=n.xz/(y+.14)+wind*uT*.035;float f=fbm(p*vec2(.9,1.4)+uT*.004),f3=fbm(p*3.1+f*2.);f=f*.78+f3*.24;float k=smoothstep(mix(.80,.16,cov),mix(1.02,.52,cov),f);
float f2=fbm((p+dir.xz*.22)*vec2(.9,1.4)+uT*.004)*.78+f3*.24,lt=clamp(.5+(f-f2)*3.4,0.,1.);vec3 dk=mix(hor,top,.5)*mix(.75,.42,cov*(.4+.6*rain)),br=hor*1.12+sun*(1.-moon)*(.30+.9*pow(s,6.))*(1.-cov*.7)*(1.-night*.6)+sun*moon*.03*full;
vec3 cl=mix(dk,br,lt*(1.-k*cov*.45));cl+=vec3(.62,.72,1.)*fl*(.25+1.6*smoothstep(.45,.75,fbm(p*1.7+seed*9.)));c=mix(c,cl,k*smoothstep(.0,.16,y)*.95);
if(fl>.01){float az=atan(n.x,n.z)-seed*6.283;az=atan(sin(az),cos(az));float w=(vn(vec2(y*16.,seed*40.))-.5)*.16+(vn(vec2(y*60.,seed*70.))-.5)*.05,q=abs(az-w);c+=vec3(.75,.84,1.)*fl*smoothstep(.55,.30,y)*(smoothstep(.007,.0,q)*42.+.05/(.05+q*q*60.));float b=abs(az-w-(.5-y)*.34*step(y,.33));c+=vec3(.75,.84,1.)*fl*step(y,.33)*smoothstep(.004,.0,b)*14.;}}
gl_FragColor=vec4(min(c,vec3(60.)),1.);}`;
  const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: V, fragmentShader: Fr });
  const dome = new T.Mesh(new T.SphereGeometry(1000, 48, 24), mat); dome.frustumCulled = false; scene.add(dome);
  const sc = new T.Scene(); sc.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), mat)); const pm = new T.PMREMGenerator(renderer); let rt;
  return { u, dome, drop() { rt?.dispose(); pm.dispose(); }, env() { const o = rt; rt = pm.fromScene(sc, 0, .1, 100); scene.environment = rt.texture; o?.dispose(); } };
}
