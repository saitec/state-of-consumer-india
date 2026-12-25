import * as T from './three.module.min.js';
import { loadWorld, buildCities, buildLife, makeSky, toWorld, U, treeGeo } from './world.js';
import { KINDS, letters, board, podium, fmt } from './kinds.js';
import { Post, MAXP } from './post.js';
import { G, makeAir } from './surface.js';
import { kit, floor, sign, skyline } from './props.js';
import { Sparks } from './spark.js';
import { sky as SKY, now as skyNow, clock, hourFor, weather, wordFor, loadWeather, paintWeather, wxTex } from './sky.js';
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = t => t * t * t * (t * (6 * t - 15) + 10);
const phone = matchMedia('(max-width:760px)').matches, hi = !phone && !matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// a busy graphics chip can refuse at first, so ask a few times before giving up
let gl; for (let n = 0; !gl; n++) { try { gl = new T.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' }); } catch { if (n < 4 && window.WebGL2RenderingContext) { $('#pct').textContent = 'Waiting for the graphics chip'; await new Promise(r => setTimeout(r, 1200)); continue; } $('#big').textContent = 'No 3D here'; $('#pct').textContent = 'This browser could not start 3D graphics. Either the computer is very busy, or 3D is switched off. Close other heavy apps, quit the browser fully, and open this page again.'; throw new Error('no webgl'); } }
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping;
const post = new Post(gl, G.tNo.value, hi), air = makeAir(post, hi), fx = new Sparks(gl, post, G.tNo.value, hi), cam = new T.PerspectiveCamera(30, 1, 1, 2600); let ratio = Math.min(devicePixelRatio || 1, hi ? 1.5 : 1.25);
let band = 240, bandTo = 240; function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 44 : 30; const narrow = w <= 760; cam.setViewOffset(w, h, 0, band * .5, w, h); post.size(gl.domElement.width, gl.domElement.height); }
addEventListener('resize', size); band = bandTo = $('#read').offsetHeight; size(); new ResizeObserver(() => { bandTo = $('#read').offsetHeight; }).observe($('#read'));

let S = null, cur = 0, orbit = { az: 0, el: 0, z: 1 }, want = { az: 0, el: 0, z: 1 }, hour = null, envAt = -1, envT = 0, goal = {}, bolt = { t: 9, next: 3, seed: 0 };
// pos is where we are along the report: 0 is the first stop, 1 the second. Scrolling moves it; everything else reads it.
let pos = 0, tp = 0, vp = 0, rest = 0, stiff = 2, leg = null, intro = 1, still = 0, swayT = 0, scrollAt = 0, mute = 0, held = false, capNow = -2, ready = false;
const mixHour = (a, b, t) => { const o = {}; for (const k in b) o[k] = b[k]?.isColor ? a[k].clone().lerp(b[k], t) : typeof b[k] === 'number' ? (k === 'az' ? a[k] + short(b[k] - a[k]) * t : k === 'moon' || k === 'wax' ? b[k] : lerp(a[k], b[k], t)) : b[k]; return o; };

// if the graphics chip drops the page, open it again once; after that, say so
gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('map-lost') || 0; sessionStorage.setItem('map-lost', n + 1); } catch { n = 9; } if (n < 1) { location.reload(); return; } $('#load').hidden = false; $('#load').className = 'flat'; $('#load canvas')?.remove(); $('#pct').textContent = 'The graphics chip is too busy to draw the map. Close other heavy apps, then reload.'; });
setTimeout(() => { try { sessionStorage.removeItem('map-lost'); sessionStorage.removeItem('map-again'); } catch {} }, 60000);

// ---------- the opening: its own thread, its own shader, the same camera as the map behind it
let first = null, pctAt = 0; const step = n => { pctAt = n; $('#pct').textContent = n < 100 ? `Building the map, ${Math.round(n)}%` : 'Ready'; first?.postMessage({ to: n / 100 }); };
async function opening(pb) {
  const s = pb.stops.find(q => q.lon == null) ?? pb.stops[0], t = skyNow(), v = s.view ?? {}, W = innerWidth, H = innerHeight, k = Math.min(1, (hi ? 1200 : 800) / W);
  { const [x, z] = toWorld(v.lon ?? 81.6, v.lat ?? 20.2), d = (v.dist ?? 520) * fit(s), a = (v.az ?? 0) * Math.PI / 180, e = (v.el ?? 43) * Math.PI / 180; cam.position.set(x + Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d); cam.near = 60; cam.updateProjectionMatrix(); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); }
  const h = hourFor(t, {}, true, v.az ?? 0), A = (h.az + (v.az ?? 0)) * Math.PI / 180, E = h.el * Math.PI / 180, c3 = (c, m = 1) => [c.r * m, c.g * m, c.b * m], any = pb.stops.some(q => q.lon != null && weather(t, q).code >= 95);
  $('#big').textContent = `${clock(t)} in India.`; const P = pb.stops.filter(q => q.lon != null).map(q => [q.place, weather(t, q)]).filter(q => q[1].known); if (P.length > 2) { P.sort((a, b) => (b[1].rain - a[1].rain) || (b[1].pm - a[1].pm)); const hot = P.reduce((a, b) => b[1].temp > a[1].temp ? b : a), odd = P.find(q => q !== hot), cold = P.filter(q => q !== hot && q !== odd).reduce((a, b) => b[1].temp < a[1].temp ? b : a); $('#wxl').textContent = `${wordFor(odd[1])} in ${odd[0]}. ${hot[1].temp}° in ${hot[0]}, ${cold[1].temp}° in ${cold[0]}.`; }
  const look = { w: Math.round(W * k), h: Math.round(H * k), night: h.night, cov: h.cov, storm: any ? 1 : 0, sun: [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)], sunC: c3(h.sun, h.si * .32 * h.exp), top: c3(h.top, h.exp * 1.1), hor: c3(h.hor, h.exp * .9), iP: [...cam.projectionMatrixInverse.elements], cW: [...cam.matrixWorld.elements] };
  if (!first) { try { const c = document.createElement('canvas'); $('#load').prepend(c); c.style.opacity = 0; const off = c.transferControlToOffscreen(), map = await createImageBitmap(await (await fetch('first.png')).blob(), { colorSpaceConversion: 'none' }); first = new Worker('first.js'); first.addEventListener('message', e => { if (e.data === 'lit') c.style.opacity = 1; else if (e.data === 'no' && !first?.onmessage) { c.remove(); first = null; $('#load').classList.add('flat'); } }); first.onerror = () => { c.remove(); first = null; }; first.postMessage({ canvas: off, map }, [off, map]); } catch { first = null; } }
  first?.postMessage({ look, start: true, calm }); if (!first) { $('#load').classList.add('flat'); return; }
  title(W, H);
}
// the title waits a moment for its typeface, but the map never waits for the title
async function title(W, H) {
  await Promise.race([document.fonts.load('800 100px Archivo', 'State').catch(() => 0), new Promise(r => setTimeout(r, 2500))]); const lines = W < 760 ? ['State of', 'Consumer', 'Apps in India'] : ['State of Consumer', 'Apps in India'], c = document.createElement('canvas'), x = c.getContext('2d'), fs = 200, F = `800 ${fs}px Archivo,sans-serif`; x.font = F; const tw = Math.max(...lines.map(l => x.measureText(l).width)); c.width = Math.ceil(tw + 160); c.height = Math.ceil(lines.length * fs * .98 + 170); x.font = F; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
  const each = f => lines.forEach((l, i) => f(l, c.width / 2, 85 + fs * .78 + i * fs * .98)); x.fillStyle = '#f00'; each((l, a, b) => x.fillText(l, a, b)); x.shadowColor = '#0f0'; x.shadowBlur = 46; x.shadowOffsetX = 5000; x.fillStyle = '#0f0'; for (let k = 0; k < 2; k++) each((l, a, b) => x.fillText(l, a - 5000, b));
  const bmp = await createImageBitmap(c, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); first?.postMessage({ title: bmp, tsize: [Math.min(W < 760 ? .94 : .80, H * .56 / W * c.width / c.height), c.height / c.width] }, [bmp]);
}
const opened = go => new Promise(ok => { step(100); const tear = () => { $('#load').classList.add('open'); go(); }; if (!first) tear(); const end = () => { $('#load').hidden = true; $('#load').classList.remove('open'); ok(); }; if (!first) { end(); return; } const t = setTimeout(() => { tear(); end(); }, 14000); const skip = () => { if (skip.done) return; skip.done = 1; first?.postMessage({ skip: 1 }); }; skip.done = 0; for (const n of ['pointerdown', 'wheel', 'keydown']) addEventListener(n, skip, { once: true, passive: true }); first.onmessage = e => { if (e.data === 'tear') tear(); else if (e.data === 'done' || e.data === 'no') { clearTimeout(t); end(); } }; first.postMessage({ end: true }); });
async function boot(pb, go) {
  $('#load').hidden = false; let n = 0; await loadWeather(pb.stops.filter(s => s.lon != null), () => { goal = {}; chip(); }); await opening(pb); step(4);
  await new Promise(r => setTimeout(r, 30));
  const [cities, font] = await Promise.all(['cities.json', 'glyphs.json'].map(f => fetch(f).then(r => r.json()))), india = cities.filter(c => c[4]);
  await Promise.race([Promise.all(['800 40px Archivo', '800 40px "Noto Sans Devanagari"'].map(f => document.fonts.load(f, 'Aअ₹').catch(() => 0))), new Promise(r => setTimeout(r, 4000))]);
  const scene = new T.Scene(); scene.fog = new T.FogExp2(0xffffff, .001);
  const stops = pb.stops.map(s => ({ ...s, pad: s.lon != null })); const taken = [];
  for (const s of stops) { if (!s.pad) { [s.x, s.z] = toWorld(s.view?.lon ?? 81.2, s.view?.lat ?? 22.3); s.y = 0; continue; } [s.x, s.z] = toWorld(s.lon, s.lat); if (s.own) for (let k = 0; k < 60 && taken.some(t => Math.hypot(t.x - s.x, t.z - s.z) < 24.5); k++) { const [x, z] = toWorld(s.lon, s.lat), a = k * 2.4, r = 5 + k * 1.1; s.x = x + Math.cos(a) * r; s.z = z + Math.sin(a) * r; } taken.push(s); }
  const w = await loadWorld(scene, stops, hi, () => step(10 + ++n * 10)); await new Promise(r => setTimeout(r, 20));
  buildCities(scene, w, stops, india, hi); const life = buildLife(scene, w, stops); step(62); await new Promise(r => setTimeout(r, 20));
  const sky = makeSky(scene, gl), sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(hi ? 3072 : 1536); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  const spot = new T.SpotLight(0xffd3a6, 0, 60, .5, .55, 1.4); spot.castShadow = true; spot.shadow.mapSize.setScalar(hi ? 1536 : 768); spot.shadow.bias = -.0006; spot.shadow.normalBias = .03; spot.shadow.camera.near = 3; scene.add(spot, spot.target);
  const lamps = Array.from({ length: hi ? MAXP : 4 }, () => { const l = new T.PointLight(0xffb27a, 0, 34, 1.7); scene.add(l); return l; });
  for (const s of stops) {
    const make = KINDS[s.kind]; s.p = 1; if (!make) { s.b = { parts: [], pins: [] }; continue; }
    s.b = make(s, { cities: india, toWorld, at: w.at }); s.root = new T.Group(); s.root.add(s.b.group);
    if (s.pad) {
      s.root.position.set(s.x, s.y + .1, s.z); s.root.rotation.y = (s.view.az || 0) * Math.PI / 180; s.root.add(podium(!!s.water)); if (!s.water) s.root.add(floor(.2, 16.6, 7 + stops.indexOf(s) * 31, s.floor)); const K = kit(s, hi); s.root.add(K.group, skyline(s, stops.indexOf(s) + 1, hi)); s.lights = K.lights;
      if (s.big) { const t = letters(font, s.big, 1.35, 11.6, s.tod === 'night' ? '#ffe9c4' : '#fff6e2'); t.position.set(.4, /[gjpqy,]/.test(s.big) ? .72 : .42, 8.75); const plinth = new T.Mesh(new T.BoxGeometry(t.userData.w + .9, .42, .7), new T.MeshStandardMaterial({ color: '#1c1e20', roughness: .5, metalness: .6 })); plinth.position.set(.4, .21, 8.63); plinth.castShadow = plinth.receiveShadow = true; s.root.add(t, plinth); s.word = t; if (!calm) t.material.forEach(m => fx.melt(m)); s.lights.push([t.position.x, 1.7, 10.4, '#ffe2b4', .3]); }
      if (s.names) { const b = board(s.names, s.tod === 'night' || s.tod === 'dusk'); b.scale.setScalar(.74); b.position.set(8.8, 0, 6.6); b.rotation.y = -.34; s.root.add(b); }
    }
    s.signs = s.b.pins.map(p => { const g = sign(s.pin ? s.pin.replace('{}', p.v) : p.v, p.t, s.hue ?? (s.tod === 'day' ? '#fff1d8' : '#ffdca6')); g.visible = false; g.userData.lift = 0; s.root.add(g); return g; });
    scene.add(s.root); step(64 + 16 * stops.indexOf(s) / stops.length); await new Promise(r => setTimeout(r, 0));
  }
  // get every surface ready at once while the bar is still up, so the first frame never stalls
  { sky.env(); step(97); const vis = stops.flatMap(s => s.trees ?? []); vis.forEach(m => { m.visible = true; }); await new Promise(r => setTimeout(r, 30)); post.warm(); post.into(() => gl.compile(scene, cam)); post.into(() => gl.compile(air.scene, cam)); for (const t = performance.now(); performance.now() - t < 20000 && gl.info.programs.some(q => !q.isReady());) await new Promise(r => setTimeout(r, 40));
    // draw every place once now, so no flight has to stop and load one
    const signs1 = stops.flatMap(s => s.signs ?? []), all = scene.children.filter(o => !o.isLight && o.visible), vw = post.main.viewport.clone(); signs1.forEach(g => { g.visible = true; }); post.main.viewport.set(0, 0, 48, 27);
    for (const s of stops.filter(s => s.pad)) { const mine = new Set([s.root, ...s.trees]), cut = []; all.forEach(o => { o.visible = mine.has(o); }); for (const r of mine) r.traverse(o => { if (o.isMesh && o.frustumCulled) { cut.push(o); o.frustumCulled = false; } }); post.into(() => gl.render(scene, cam)); gl.shadowMap.autoUpdate = false; cut.forEach(o => { o.frustumCulled = true; }); await new Promise(r => setTimeout(r, 20)); }
    all.forEach(o => { o.visible = true; }); post.main.viewport.copy(vw); gl.shadowMap.autoUpdate = true; signs1.forEach(g => { g.visible = false; }); vis.forEach(m => { m.visible = false; }); }
  S?.sun.shadow.map?.dispose(); S?.w.drop(); S?.sky.drop();
  S?.scene.traverse(o => { o.isInstancedMesh && o.dispose(); o.geometry !== treeGeo && o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose(); m?.dispose(); }); });
  S = { pb, scene, stops, w, life, sky, sun, spot, lamps, india };
  nav(); envAt = -1;
  const i = Math.max(0, stops.findIndex(s => s.id === (go ?? location.hash.slice(1)))); leg = null; cur = i; jump(i, true); intro = calm ? 1 : 0; frame(.016); frame(.016); await opened(() => { ready = true; document.body.classList.add('ready'); });
}

// ---------- moving through the report
const fit = s => { const a = innerWidth / Math.max(1, innerHeight - band); return innerWidth < 761 ? (s.lon != null ? 1.5 : 1.5) : clamp(1.95 / a, 1, 1.5) * (innerHeight / Math.max(1, innerHeight - band)) * (s.lon != null ? 1.03 : .92); };
const viewOf = s => { const v = s.view ?? {}; return { x: s.x, y: (s.pad ? s.y + 1.1 : 0) + (v.y ?? 0), z: s.z, az: (v.az ?? 0), el: v.el ?? 20, d: (v.dist ?? 39) * fit(s) }; };
const short = d => ((d + 540) % 360 + 360) % 360 - 180, PATH = ['x', 'y', 'z', 'az', 'el', 'ld'], soft = t => t * t * (3 - 2 * t);
// from one view to another. Long dives keep the target steady on screen by panning in step with the zoom.
function path(a, b, f, five) {
  const e = five ? ss(f) : soft(f), D = Math.hypot(a.x - b.x, a.z - b.z), R = Math.log(a.d / b.d), big = Math.abs(R) > 1, hump = Math.sin(Math.PI * e) ** 2, d0 = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e)), g = big ? (a.d - d0) / (a.d - b.d) : e, t = five ? f * leg.T : 0, c = five ? t * Math.exp(-t * 2.6) * (1 - e) : 0, v = a.v ?? {};
  return { x: lerp(a.x, b.x, g) + (v.x ?? 0) * c, y: lerp(a.y, b.y, g) + (v.y ?? 0) * c, z: lerp(a.z, b.z, g) + (v.z ?? 0) * c, az: a.az + short(b.az - a.az) * e + (v.az ?? 0) * c + (big ? hump * 16 * Math.sign(R) : 0), el: lerp(a.el, b.el, e) + hump * (big ? 9 : Math.min(20, D * .16)) + (v.el ?? 0) * c, d: d0 * Math.exp((v.ld ?? 0) * c) + (big ? 0 : hump * D * .5), roll: hump * .055 * clamp((b.x - a.x) / 40, -1, 1) + (five ? (a.roll ?? 0) * (1 - e) : 0), veil: big ? Math.exp(-(((d0 - 118) / 52) ** 2)) : 0 };
}
let seen = null, vel = { x: 0, y: 0, z: 0, az: 0, el: 0, ld: 0 };
const pose = () => { if (leg) return { a: leg.a, b: leg.to, f: clamp(leg.t) }; const n = S.stops.length, i = clamp(Math.floor(pos), 0, n - 1), f = pos - i; return { a: i, b: Math.min(n - 1, i + 1), f }; };
const now = P => leg ? path(leg.from, viewOf(S.stops[leg.to]), clamp(leg.t), true) : P.f <= 0 ? { ...viewOf(S.stops[P.a]), roll: 0, veil: 0 } : path(viewOf(S.stops[P.a]), viewOf(S.stops[P.b]), P.f);
// scrolling pulls on tp, and pos follows it like something with weight. Let go and it settles on the nearest place.
function travel(dt) {
  if (leg) { leg.t += dt / leg.T; if (leg.t >= 1) { pos = tp = rest = leg.to; vp = 0; leg = null; } return; }
  if (!held && tp !== Math.round(tp) && performance.now() - scrollAt > 190) { tp = Math.abs(tp - rest) > .09 ? rest + Math.sign(tp - rest) : rest; stiff = 2.1; }
  if (calm) { if (Number.isInteger(tp)) pos = tp; vp = 0; } else { vp += (stiff * stiff * (tp - pos) - 2 * stiff * vp) * dt; vp = clamp(vp, -.7, .7); pos = clamp(pos + vp * dt, 0, S.stops.length - 1); }
  if (Number.isInteger(tp) && Math.abs(tp - pos) < .02 && rest !== tp) { rest = tp; mute = performance.now() + 700; } if (Number.isInteger(tp) && Math.abs(tp - pos) < .0008 && Math.abs(vp) < .003) { pos = tp; vp = 0; }
}
function pull(k) { if (!S || leg || !ready) return; const t = performance.now(), gap = t - scrollAt; scrollAt = t; if (t < mute && gap < 140) return; if (Math.abs(want.az) + Math.abs(want.el) > 0 || want.z !== 1) Object.assign(want, { az: 0, el: 0, z: 1 }); stiff = 5; tp = clamp(tp + k, Math.max(0, rest - 1), Math.min(S.stops.length - 1, rest + 1)); }
function jump(i, cut) {
  i = clamp(i, 0, S.stops.length - 1); if (!cut && !leg && i === tp) return; Object.assign(want, { az: 0, el: 0, z: 1 });
  if (cut || calm) { leg = null; pos = tp = rest = i; vp = 0; Object.assign(orbit, { az: 0, el: 0, z: 1 }); hour = null; goal = {}; envAt = -1; post.fresh = true; seen = null; still = 0; swayT = 0; capNow = -2; return; }
  if (!leg && Math.abs(i - pos) <= 1.2) { tp = i; stiff = 1.75; scrollAt = 0; return; }
  const b = viewOf(S.stops[i]), D = Math.hypot(seen.x - b.x, seen.z - b.z); leg = { a: cur, to: i, t: 0, T: 3.2 + Math.min(1.8, D / 90), from: { ...seen, v: { ...vel } } }; Object.assign(orbit, { az: 0, el: 0, z: 1 }); still = 0; swayT = 0; vp = 0;
}
function caption(s) {
  const c = $('#cap'); c.classList.remove('in'); requestAnimationFrame(() => {
    $('#place').textContent = s.place; $('#why').textContent = s.why ?? ''; $('#head').textContent = s.head ?? ''; $('#text').textContent = s.text ?? ''; $('#first').hidden = cur !== 0; $('#note').textContent = cur === 0 ? (S.pb.note ?? '') : '';
    $('#how').hidden = !s.key?.length; $('#keys').replaceChildren(...(s.key ?? []).map(([col, a, b]) => { const l = document.createElement('li'), i = document.createElement('i'), t = document.createElement('span'), n = document.createElement('b'); if (col[0] === '@') i.className = col.slice(1); else i.style.background = col; n.textContent = a; t.append(n, ' is ' + b[0].toLowerCase() + b.slice(1)); if (/^(India|Pakist|OTT|Android)/.test(b)) t.lastChild.textContent = ' is ' + b; l.append(i, t); return l; }));
    c.classList.toggle('recap', !!s.recap); $('#recap').hidden = !s.recap; $('#text').hidden = !!s.recap; $('#recap').replaceChildren(...(s.recap ?? []).map(([n, w, id]) => { const b = document.createElement('button'), t = document.createElement('b'); b.type = 'button'; t.textContent = n; b.append(t, w); b.onclick = () => jump(S.stops.findIndex(q => q.id === id)); return b; }));
    requestAnimationFrame(() => c.classList.add('in')); });
}
function mark() {
  $('#prev').disabled = cur === 0; $('#next').disabled = cur === S.stops.length - 1; $('#count').textContent = `${cur + 1} of ${S.stops.length}`;
  document.querySelectorAll('#line button').forEach((b, i) => { b.setAttribute('aria-current', i === cur ? 'step' : 'false'); b.classList.toggle('done', i < cur); if (i === cur && !phone) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
}
// the words follow the camera: they leave as you leave and arrive as you land
const away = on => { const r = $('#read'); if (r.away === on) return; r.away = on; r.classList.toggle('away', on); r.style.setProperty('--h', $('#cap').offsetHeight + 'px'); };
function words(P) { const i = P.f < .5 ? P.a : P.b, near = ready && Math.min(P.f, 1 - P.f) < (leg ? .1 : .17) && !(leg && P.f < .5); if (i !== cur || capNow === -2) { cur = i; capNow = -1; $('#cap').classList.remove('in'); mark(); chip(); hot = null; $('#tip').hidden = true; try { history.replaceState(null, '', '#' + S.stops[i].id); } catch {} } if (near && capNow !== i) { capNow = i; away(false); caption(S.stops[i]); } else if (!near && capNow >= 0) { capNow = -1; $('#cap').classList.remove('in'); } if (ready && !near && !calm) away(true); }
function thread(P) { const B = $('#line').children, c = k => B[k].offsetLeft + B[k].offsetWidth / 2, x = c(P.a) + (c(P.b) - c(P.a)) * P.f; $('#line').style.setProperty('--w', x + 'px'); }
function nav() { $('#report').textContent = S.pb.title ?? 'My playbook'; document.title = S.pb.title ?? 'My playbook'; const l = $('#line'); l.replaceChildren(...S.stops.map((s, i) => { const b = document.createElement('button'), t = document.createElement('span'); b.type = 'button'; t.textContent = s.place; b.append(t); b.onclick = () => jump(i); return b; })); }

// numbers stand in the scene on steel posts; when two would collide the farther one is raised
const nv = new T.Vector3(); function signs(s, dt, d) {
  const L = s.signs ?? []; if (!L.length) return; const show = still > 0 && s.p > .97, H = innerHeight, W = innerWidth, wpp = 2 * viewOf(s).d * Math.tan(cam.fov * Math.PI / 360) / H, k = (W < 760 ? 10.5 : 16) * wpp / .51, used = [], yaw = Math.atan2(cam.position.x - s.x, cam.position.z - s.z) - s.root.rotation.y;
  const order = L.map((g, i) => [g, s.b.pins[i]]).sort((a, b) => b[1].p[2] - a[1].p[2]);
  for (const [g, p] of order) {
    const u = g.userData, o = p.p; u.on = lerp(u.on ?? 0, show ? 1 : 0, 1 - Math.exp(-dt * 5)); g.visible = u.on > .02; if (!g.visible) continue;
    nv.set(o[0], o[1], o[2]).applyMatrix4(s.root.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const z = -nv.z / viewOf(s).d; nv.applyMatrix4(cam.projectionMatrix); const x = (nv.x * .5 + .5) * W, y0 = (.5 - nv.y * .5) * H, w = u.W * k / wpp, h = u.H * k / wpp; let y = y0; const x2 = W < w + 16 ? W / 2 : clamp(x, w / 2 + 8, W - w / 2 - 8);
    for (let n = 0; n < 90 && used.some(a => Math.abs(a[0] - x2) < (a[2] + w) / 2 + 6 && Math.abs(a[1] - y) < (a[3] + h) / 2 + 2); n++) y -= 6;
    if (y < 66 + h) s.stand = true; used.push([x2, y, w, h, x, y0, g, o, z]);
  }
  if (!show) s.stand = false;
  // no room to lift them: stand them in as few rows as fit, always in the left-to-right order of the things they name
  if (s.stand && used.length) {
    used.sort((a, b) => a[4] - b[4]); const n = used.length; let C;
    for (let R = 1; R <= n; R++) {
      const gap = (i, j) => j < 0 ? 0 : j === i - R ? (used[i][2] + used[j][2]) / 2 + 8 : 16, half = i => used[i][2] / 2 + (W < 760 ? 19 : 8); C = used.map(a => a[0]);
      for (let i = 0; i < n; i++) C[i] = Math.max(C[i], half(i), i ? C[i - 1] + (R > 1 ? 16 : 0) : 0, i >= R ? C[i - R] + gap(i, i - R) : 0);
      for (let i = n - 1; i >= 0; i--) C[i] = Math.min(C[i], W - half(i), i < n - 1 ? C[i + 1] - (R > 1 ? 16 : 0) : W, i + R < n ? C[i + R] - gap(i + R, i) : W);
      if (C.every((c, i) => c >= half(i) - 1) || R === n) { const off = C.reduce((t, c, i) => t + c - used[i][4], 0) / n, room = off > 0 ? Math.min(...C.map((c, i) => c - half(i))) : -Math.min(...C.map((c, i) => W - half(i) - c)); if (off > 0 ? room > 0 : room < 0) { const by = off > 0 ? Math.min(off, room) : Math.max(off, room); C = C.map(c => c - by); } used.forEach((a, i) => { a[0] = C[i]; a[1] = 70 + a[3] + (i % R) * (a[3] + 6); }); break; }
    }
  }
  for (const [x2, y, , , x, y0, g, o, z] of used) { const u = g.userData, wz = wpp * z, kz = k * z;
    u.lift = lerp(u.lift, Math.max(-9, (y0 - y) * wz), u.set ? 1 - Math.exp(-dt * 4) : 1); u.set = true; const base = .25 + u.lift; u.side = lerp(u.side ?? 0, (x2 - x) * wz, u.set2 ? 1 - Math.exp(-dt * 4) : 1); u.set2 = true; g.position.set(o[0] + Math.cos(yaw) * u.side, o[1] + base, o[2] - Math.sin(yaw) * u.side); g.scale.setScalar(kz); g.rotation.y = yaw; const f = calm ? 1 : u.on > .9 ? 1 : (Math.sin(u.on * 90) > -.2 ? u.on : .12); u.face.color.copy(u.col).multiplyScalar(lerp(2.1, 3.6, hour.day) * f); u.post.visible = base > .2; u.post.scale.set(1, Math.max(.01, base + .1) / kz, 1); u.post.position.set(0, -base / 2 / kz + .05, -.06);
  }
}

// ---------- hands
const el = $('#view'), ptr = new Map(); let moved = 0, pinch = 0, axis = 0, hot = null, mouse = null;
el.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); moved = 0; axis = 0; $('#tip').hidden = true; });
el.addEventListener('pointermove', e => { const o = ptr.get(e.pointerId); if (!o) { mouse = [e.clientX, e.clientY]; return; } const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) want.z = clamp(want.z * pinch / d, .45, 2.4); pinch = d; } else if (e.pointerType === 'touch' && (axis ||= moved > 9 ? (Math.abs(dy) > Math.abs(dx) ? 2 : 1) : 0) !== 1) { if (axis === 2) { held = true; pull(-dy / (innerHeight * .55)); } } else { want.az -= dx * .28; want.el = clamp(want.el + dy * .18, -28, 50); } });
const up = e => { ptr.delete(e.pointerId); pinch = 0; held = false; if (moved < 6 && e.type === 'pointerup') { mouse = [e.clientX, e.clientY]; tip(); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', () => { mouse = null; $('#tip').hidden = true; });
addEventListener('wheel', e => { if (e.target.closest?.('#sky')) return; e.preventDefault(); if (e.ctrlKey || e.metaKey) { want.z = clamp(want.z * Math.exp(e.deltaY * .008), .45, 2.4); return; } const y = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1); pull(clamp(y, -110, 110) / 900); }, { passive: false });
{ let y0 = null; const r = $('#read'); r.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true }); r.addEventListener('touchmove', e => { const y = e.touches[0].clientY; held = true; pull((y0 - y) / (innerHeight * .55)); y0 = y; }, { passive: true }); r.addEventListener('touchend', () => { held = false; }); }
addEventListener('keydown', e => { if (e.target.closest('input,textarea,select,dialog') || !S) return; if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key) && !e.target.closest('button,a')) { e.preventDefault(); jump(Math.round(leg ? leg.to : tp) + 1); } else if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); jump(Math.round(leg ? leg.to : tp) + 1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); jump(Math.round(leg ? leg.to : tp) - 1); } else if (e.key === '+' || e.key === '=') want.z = clamp(want.z * .85, .45, 2.4); else if (e.key === '-') want.z = clamp(want.z * 1.18, .45, 2.4); });
$('#prev').onclick = () => jump(Math.round(leg ? leg.to : tp) - 1); $('#next').onclick = () => jump(Math.round(leg ? leg.to : tp) + 1); $('#first').onclick = () => jump(1);
addEventListener('hashchange', () => { const i = S?.stops.findIndex(s => s.id === location.hash.slice(1)); if (i >= 0 && i !== cur) jump(i); });
const ray = new T.Raycaster();
function tip() { const t = $('#tip'), s = S.stops[cur]; if (!mouse || still <= 0 || s.p < 1) { t.hidden = true; return; } ray.setFromCamera(new T.Vector2(mouse[0] / innerWidth * 2 - 1, 1 - mouse[1] / innerHeight * 2), cam); let r = -1; const h = ray.intersectObject(s.b.group ?? new T.Group(), true)[0]; if (h) { const part = s.b.parts.find(p => (p.mesh ?? p.custom?.mesh) === h.object); r = part ? part.row[h.instanceId] : h.object.userData.row ?? -1; }
  const src = s.b.world ? [{ label: 'Android', text: '700 million phones' }, { label: 'Everything else', text: '40 million phones' }] : s.groups ?? s.rows, d = src?.[r]; if (!d) { t.hidden = true; return; } t.children[0].textContent = d.text ?? (s.percent != null ? d.value + '%' : fmt(d.value ?? d.count)) + (s.unit && !d.text ? ' ' + s.unit : ''); t.children[1].textContent = d.label + (d.prev ? `, up from ${fmt(d.prev)}` : ''); t.hidden = false; t.style.transform = `translate(${clamp(mouse[0] + 14, 0, innerWidth - 230)}px,${mouse[1] + 16}px)`; }

// ---------- things arriving
const m4 = new T.Matrix4(), v3 = new T.Vector3(), q4 = new T.Quaternion(), s3 = new T.Vector3(), out = t => 1 - (1 - t) ** 3, land = t => t < .72 ? (t / .72) ** 2 : 1 - .055 * Math.sin((t - .72) / .28 * Math.PI);
function arrive(s, p) {
  const was = s.was ?? p; s.was = p; if (p > was && !s.b.world && !calm) landed(s, was, p);
  for (const a of s.b.parts) {
    if (a.still || a.custom) continue;
    if (a.grow) { const i = a.row[0], n = s.b.parts.length, k = out(clamp((p * 1.5 - i / n * .5))); a.grow.scale.y = Math.max(.001, k); a.grow.visible = k > .001; continue; }
    const n = a.home.length; for (let i = 0; i < n; i++) { a.home[i].decompose(v3, q4, s3); if (a.sink) { const d = (v3.x * .5 + v3.z + 260) / 520, k = out(clamp(p * 1.7 - d * .7)); v3.y -= (1 - k) * a.sink; if (k <= 0) s3.setScalar(0); } else { const d = a.late ? .82 : i / n * .72, t = clamp((p - d) / .2); if (t <= 0) s3.setScalar(0); else if (a.late) s3.multiplyScalar(out(t)); else v3.y += (1 - land(t)) * 7; } a.mesh.setMatrixAt(i, m4.compose(v3, q4, s3)); } a.mesh.instanceMatrix.needsUpdate = true;
  }
}
// ---------- what a landing does: gold rings off a coin, dust jumps off a crate, a lamp throws embers
const LAND = { coins: ['spark', '#ffb43a', 9, 3.4, .75], crates: ['smoke', '#c9a57e', 5, 1.5, 1.5], crowd: ['spark', '#ff9a45', 5, 1.7, .9], train: ['spark', '#ffd9a0', 6, 2.6, .6] }, lp = new T.Vector3();
function landed(s, a, b) {
  const L = LAND[s.kind]; for (const q of s.b.parts) { if (q.still || q.custom || q.late) continue;
    if (q.grow) { const n = s.b.parts.length, e = q.row[0] / n * .5, done = (e + .93) / 1.5; if (a < done && b >= done) { q.grow.getWorldPosition(lp); const big = s.kind === 'dial' ? 3 : 1; fx.burst('smoke', 12 * big, lp, { color: '#d9b48a', size: 1.5, life: 2.2, spread: 2.6, radius: 1.1 * big, flat: .1, vel: [0, .4, 0] }); if (s.kind === 'towers') { lp.y += 2.5; fx.burst('spark', 34, lp, { color: '#ffd27a', life: 1.2, spread: 4.5, radius: .7, vel: [0, 5, 0] }); } } continue; }
    if (!L) continue; const n = q.home.length, hits = []; for (let i = 0; i < n; i++) { const e = i / n * .72 + .144; if (a < e && b >= e) hits.push(i); } const k = Math.min(5, hits.length); for (let j = 0; j < k; j++) { const i = hits[Math.floor((j + Math.random()) * hits.length / k)]; lp.setFromMatrixPosition(q.home[i]).applyMatrix4(s.root.matrixWorld); fx.burst(L[0], L[2] * Math.min(3, Math.sqrt(hits.length / k)), lp, { color: L[1], life: L[4], spread: L[3], radius: .45, flat: .2, vel: [0, L[0] === 'smoke' ? .5 : 1.6, 0], size: L[0] === 'smoke' ? .75 : 1 }); } }
}
// ---------- things that smoke, drip, float and light the way
const HUE = ['#ffd27a', '#ff8a4a', '#7fe0b0', '#ffb43a', '#ff6a5a', '#ffc24a', '#e8dcc4', '#8fb8ff', '#8fe08a', '#7fc8ff', '#ff8ac0'], gp = new T.Vector3(), gq = new T.Vector3(), gv = new T.Vector3(), due = {}; let guideOn = false, guideAt = 0, burstAt = 0;
const each = (k, rate, dt, f) => { due[k] = Math.min(3, (due[k] ?? 0) + rate * dt); while (due[k] >= 1) { due[k]--; f(); } };
function alive(dt, sa, sb, f, d, v, wide, moving) {
  const n = near1, pad = n.pad && wide < .35;
  if (pad) { const w = (x, y, z) => gp.set(x, y, z).applyMatrix4(n.root.matrixWorld);
    if (n.water) { each('petal', 58 * n.p, dt, () => { const a = Math.random() * 6.28, r = 10 * Math.sqrt(Math.random()); fx.burst('petal', 1, w(Math.cos(a) * r, 5 + Math.random() * 5, Math.sin(a) * r), { color: ['#ff9a1f', '#ffb52e', '#f2741a', '#e23a5a', '#ffd04a'][Math.random() * 5 | 0], life: 17, spread: .8, radius: .4, size: 1.1 }); });
      for (const [i, x, z] of [[0, 6.6, -9.0], [1, -7.4, -8.4], [2, .6, -11.0]]) each('ghat' + i, 9, dt, () => fx.burst('smoke', 1, w(x, 2.4, z), { color: '#d8c6b0', size: 1.5, life: 5, spread: .22, radius: .15, vel: [0, 1.0, 0] })); }
    else { if (n.steam) { each('pot', 20, dt, () => fx.burst('smoke', 1, w(...n.steam), { color: '#f2ece2', size: .62, life: 2.6, spread: .2, radius: .09, vel: [0, 1.1, 0] })); each('coal', 5, dt, () => fx.burst('spark', 1, w(n.steam[0], 1.25, n.steam[2]), { color: '#ff7a2a', life: 1.5, spread: .7, radius: .16, vel: [0, 2.1, 0], size: .8 })); }
      each('auto', 13, dt, () => { gv.set(.8, .2, .55).transformDirection(n.root.matrixWorld).multiplyScalar(.9); fx.burst('smoke', 1, w(9.5, .45, -5.1), { color: '#77716b', size: .55, life: 2, spread: .25, radius: .06, vel: gv.toArray() }); }); }
  }
  // one spark leads the way from place to place, and the place builds where it lands
  const go = ready && moving && sa !== sb && f > .04 && f < .93;
  if (go) { const back = leg ? false : vp < 0, to = back ? sa : sb, g = back ? 1 - f : f, dir = gq.set(to.x - v.x, 0, to.z - v.z), L = dir.length(); if (L > 1) dir.divideScalar(L); const ease = 1 - g, k = d * .115 * Math.sin(Math.PI * Math.min(1, g * 1.05)) ** .6, a = time * 2.6; gp.set(v.x, v.y, v.z).addScaledVector(dir, Math.min(L, k * 1.5)); gp.x += Math.cos(a) * k * .5; gp.z += Math.sin(a) * k * .5; gp.y += k * (.55 + .35 * Math.sin(a * .7)) + (to.pad ? 1 : 0); const s = (d / 40) ** .82; if (guideOn) { gv.copy(gp).sub(fx.gp).divideScalar(Math.max(dt, .008)).multiplyScalar(.22).clampLength(0, 9 * s); const m = 3; for (let i = 0; i < m; i++) { nv.copy(fx.gp).lerp(gp, (i + .5) / m); fx.burst('spark', 5, nv, { color: '#ffb04a', size: s * 1.5, life: 1.0, spread: 1.1 * s, radius: .07 * s, vel: gv.toArray() }); } } fx.gp = (fx.gp ?? new T.Vector3()).copy(gp); guideOn = true; }
  else if (guideOn) { guideOn = false; if (ready && !moving || f >= .93 || f <= .07) { const to = f > .5 ? sb : sa; if (to.pad && performance.now() - guideAt > 1500) { guideAt = performance.now(); gp.set(to.x, to.y + 1.3, to.z); fx.burst('spark', 320, gp, { color: '#ffb04a', life: 1.5, spread: 11, radius: .5, vel: [0, 5, 0] }); fx.shock(gp); } } }
  // the last stop is a night sky: every place in the report sends up its own rocket
  if (n.kind === 'none' && n.recap && wide > .6 && still > .25 && ready) { burstAt -= dt; if (burstAt < 0) { burstAt = .2 + Math.random() * .36; const L = S.stops.filter(q => q.pad), i = Math.random() * L.length | 0, q = L[i], z = 3.6; fx.burst('rocket', 1, gp.set(q.x, q.y + 2, q.z), { color: HUE[i % HUE.length], size: z * (.75 + Math.random() * .5), life: 4, spread: 2.5, vel: [0, 13.2 * z, 0] }); } }
  if (n !== lastPad) { lastPad = n; fx.letters(n.word ?? null); }
}
// ---------- the loop
let near1 = null, lastPad = null, locked = false, last = performance.now(), time = 40, slow = 0, frames = 0; const tv = new T.Vector3(), pv = new T.Vector3();
function frame(dt) {
  time += dt * (calm ? .15 : 1); U.time.value = time; travel(dt); if (ready || calm) intro = Math.min(1, intro + dt / 3.4); const P = pose(), sa = S.stops[P.a], sb = S.stops[P.b], f = P.f, s = f < .5 ? sa : sb, moving = !!leg || Math.min(f, 1 - f) > .012 || Math.abs(vp) > .03; still = moving ? 0 : still + dt; words(P);
  if (Math.abs(bandTo - band) > .3) { band += (bandTo - band) * (1 - Math.exp(-dt * 5)); cam.setViewOffset(innerWidth, innerHeight, 0, band * .5, innerWidth, innerHeight); }
  for (const k of ['az', 'el', 'z']) orbit[k] += (want[k] - orbit[k]) * (1 - Math.exp(-dt * 7));
  const v = now(P); swayT = clamp(swayT + (moving || calm ? -dt / 1.6 : dt / 6)); const sway = Math.sin(time * .13) * lerp(sa.pad ? 4 : 2.5, sb.pad ? 4 : 2.5, f) * ss(swayT); const azd = v.az + orbit.az + sway, eld = clamp(v.el + orbit.el, 4, 86), d = v.d * orbit.z * (1 + (1 - ss(intro)) * .16);
  { const p = { x: v.x, y: v.y, z: v.z, az: azd, el: eld, d, ld: Math.log(d), roll: v.roll }; if (seen && dt > .001) for (const k of PATH) vel[k] = lerp(vel[k], clamp((k === 'az' ? short(p[k] - seen[k]) : p[k] - seen[k]) / dt, -200, 200), .5); seen = p; }
  const az = azd * Math.PI / 180, e = eld * Math.PI / 180; tv.set(v.x, v.y, v.z); cam.position.set(v.x + Math.sin(az) * Math.cos(e) * d, v.y + Math.sin(e) * d, v.z + Math.cos(az) * Math.cos(e) * d); const g = S.w.at(cam.position.x, cam.position.z), up1 = Math.max(0, g) + 1.2 - cam.position.y; if (up1 > -3) cam.position.y += up1 > 3 ? up1 : (up1 + 3) ** 2 / 12; cam.near = clamp(d * .12, .5, 60); cam.updateProjectionMatrix(); cam.lookAt(tv); cam.rotateZ(v.roll); cam.updateMatrixWorld(); { const at = P.a + P.b * .01 + f; if (at !== thread.at) { thread.at = at; thread(P); } }
  // each place builds as you come in and comes apart as you leave, tied to the same scroll
  for (const o of S.stops) { if (!o.b) continue; const A = o === sa && (f < .62 || sa === sb), B = o === sb && f > .3 && f > 0; let p = A && !(B && f >= .62) ? 1 - clamp((f - .05) / .4) : B ? clamp((f - .56) / .4) : 0; if (o.b.world) p = o === sa && f < .5 ? 1 - clamp(f / .34) : o === sb && f >= .5 ? clamp((f - .5) / .46) : 0; if (calm) p = p > 0 ? 1 : 0; p = Math.min(p, intro * 1.25); if (Math.abs(p - o.p) > 1e-4) { o.p = p; arrive(o, p); } if (o.b.world) { o.root.visible = p > 0; continue; } o.b.tick?.(time, o.p); if (o.root) o.root.visible = (A || B) && Math.hypot(cam.position.x - o.x, cam.position.z - o.z) < 240; o.trees?.forEach(m => m.visible = !!o.root?.visible); }
  // light
  const wide = ss(clamp((d - 62) / 130)); const lk = q => { const o = goal[q.id]; return o && Math.abs(time - o.at) < .3 ? o.h : (goal[q.id] = { at: time, h: lookFor(q, viewOf(q).az) }).h; }, aim = f <= 0 || sa === sb ? lk(sa) : f >= 1 ? lk(sb) : mixHour(lk(sa), lk(sb), ss(f)); hour = !hour ? aim : mixHour(hour, aim, calm ? 1 : 1 - Math.exp(-dt * 3.2));
  const A = (v.az + hour.az) * Math.PI / 180, E = hour.el * Math.PI / 180, dir = pv.set(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)).clone(), u = S.sky.u; u.dir.value.copy(dir); u.top.value.copy(hour.top); u.hor.value.copy(hour.hor); u.gnd.value.copy(hour.gnd); u.sun.value.copy(hour.sun); U.night.value = hour.night;
  for (const q of ['cov', 'moon', 'full', 'wax', 'rain']) u[q].value = hour[q]; U.wind.value = hour.wind; u.wind.value.set(hour.wx, hour.wz); U.geo.value.set(...hour.geo, s.hold && SKY.min == null ? 0 : wide);
  // lightning: two or three soft flashes, seconds apart, never with reduced motion
  bolt.t += dt; if (hour.storm > .5 && !calm && bolt.t > bolt.next) Object.assign(bolt, { t: 0, next: 4 + Math.random() * 6, seed: Math.random() }); const fl = hour.storm > .3 && !calm ? Math.max(Math.exp(-bolt.t * 7), .7 * Math.exp(-Math.abs(bolt.t - .34) * 9) * (bolt.t > .2 ? 1 : 0)) * hour.storm * (bolt.t < 2 ? 1 : 0) : 0; u.fl.value = fl; u.seed.value = (A + Math.PI) / 6.283 - .5 + (bolt.seed - .5) * .12;
  { const sig = hour.top.g * 9 + hour.hor.r * 7 + hour.hor.b * 5 + hour.sun.g * 2 + hour.az * .02 + hour.el * .03 + hour.cov; envT += dt; if (envAt === -1 || envT > .3 && Math.abs(sig - envAt) > .04) { const f0 = u.fl.value; u.fl.value = 0; S.sky.env(); u.fl.value = f0; envAt = sig; envT = 0; } } S.scene.environmentIntensity = hour.env * (1 + fl * 2.2); const sc = S.scene.fog; sc.color.copy(hour.hor).lerp(hour.top, .45 * wide).multiplyScalar(lerp(1, .62, wide)); sc.density = lerp(.0062, .00075, clamp((d - 40) / 330)) * (1 - .5 * hour.day * clamp(1.4 - hour.fog * 60));
  const L = S.sun, r = clamp(d * .56, 17, 215); L.color.copy(hour.sun); L.intensity = hour.si; L.target.position.copy(tv); L.position.copy(tv).addScaledVector(dir, 320); const c = L.shadow.camera; if (Math.abs(c.right - r) > r * .02) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 20; c.far = 700; c.updateProjectionMatrix(); }
  U.focus.value.set(v.x, v.y, v.z); U.border.value = lerp(.25, 1, clamp((d - 60) / 150)); G.uTm.value = time; G.uWet.value = hour.wet * (1 - wide); G.uRain.value = hour.rain * (1 - wide);
  // the lamps belong to whichever stop we are nearest
  near1 = f < .48 ? sa : sb; const on = (f < .48 ? 1 - ss(clamp(f / .42)) : ss(clamp((f - .52) / .4))) * (near1.pad ? 1 : 0), V = post.volm.uniforms, lit = lerp(.06, 1, clamp(hour.night * 1.15));
  S.lamps.forEach((l, i) => { const q = near1.lights?.[i], fl = q ? 1 + .05 * Math.sin(time * 11 + i * 9) * Math.sin(time * 3.1 + i) : 0; if (q) { l.position.set(q[0], q[1], q[2]).applyMatrix4(near1.root.matrixWorld); l.color.set(q[3]); } l.intensity = q ? 95 * q[4] * on * lit * fl : 0; V.pt.value[i].set(l.position.x, l.position.y, l.position.z, 1.1); V.pc.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(q ? 9 * q[4] * on * lit * fl : 0); });
  for (let i = S.lamps.length; i < MAXP; i++) V.pc.value[i].set(0, 0, 0);
  if (near1.pad) { S.spot.position.set(-13, 16, -1).applyMatrix4(near1.root.matrixWorld); S.spot.target.position.set(1.5, 0, 2.5).applyMatrix4(near1.root.matrixWorld); S.spot.target.updateMatrixWorld(); } S.spot.intensity = 520 * on * lit;
  V.spP.value.copy(S.spot.position); V.spD.value.copy(S.spot.target.position).sub(S.spot.position).normalize(); V.spC.value.set(1, .78, .54).multiplyScalar(6 * on * lit); V.spA.value.set(Math.cos(S.spot.angle), Math.cos(S.spot.angle * .55));
  V.sunD.value.copy(dir); V.sunC.value.set(hour.sun.r, hour.sun.g, hour.sun.b).multiplyScalar(hour.si * .17); V.amb.value.set(hour.hor.r + fl * .5, hour.hor.g + fl * .6, hour.hor.b + fl * .8).multiplyScalar(.5); V.tW.value = wxTex; air.ctl.wv.value.set(hour.wx * 16, -27, hour.wz * 16); air.ctl.wo.value.addScaledVector(air.ctl.wv.value, dt); air.ctl.wd.value.addScaledVector(nv.set(hour.wx, 0, hour.wz), dt * 5); for (const q of ['wo', 'wd']) { const o = air.ctl[q].value; o.set(o.x % 40, o.y % 22, o.z % 40); } V.den.value = lerp(hour.fog, .00035, wide); V.H.value = lerp(hour.H, 9, wide); V.y0.value = near1.pad && wide < .5 ? near1.y : 0; V.far.value = lerp(190, 1400, wide); V.cloud.value = wide; V.flash.value = calm ? 0 : wide * Math.max(0, Math.sin(time * 1.9) * Math.sin(time * 7.3) * Math.sin(time * .61) - .5) * 2;
  V.plume.value[0].set(0, 0, 0, 0); if (near1.steam && on > .1) { nv.set(...near1.steam).applyMatrix4(near1.root.matrixWorld); V.plume.value[0].set(nv.x, nv.y, nv.z, .55 * on); }
  const ap = s.pad ? d * .34 * (1 - Math.sin(Math.PI * f)) * (1 - wide) + .01 : .01; air.ctl.org.value.copy(tv).lerp(cam.position, .38); air.ctl.foc.value = d * .88; air.ctl.ap.value = ap; air.dust.value = hour.dust * (1 - wide); air.rain.value = calm ? 0 : hour.rain * (1 - wide);
  if (!calm && fx.on) { const wet = near1.pad && wide < .35; alive(dt, sa, sb, f, d, v, wide, moving); fx.step(dt, { cam, d, time, ground: wet ? near1.y + (near1.water ? .05 : .13) : -1e5, centre: near1, rain: wet ? hour.rain : 0, wind: [hour.wx * 1.4, 0, hour.wz * 1.4], wet }); }
  S.life.update(time); S.sky.dome.position.copy(cam.position); signs(s, dt, d);
  post.render(S.scene, cam, { focus: s.pad ? d * .88 : d, ap, exp: hour.exp, ao: clamp(d * .035, 1.1, 8), time, sun: S.sun, spot: S.spot, scl: lerp(1, 9, wide), lensRain: hour.lens * (1 - wide), veil: calm ? 0 : v.veil, zoom: Math.log(d), haze: hour, sat: lerp(.94, 1.22, hour.day) }, air.scene, fx.on && !calm ? fx.scene : null);
  if (mouse && !ptr.size && frames % 6 === 0) tip(); frames++;
}
let even = .016; function loop(t) { requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (!S || document.hidden || window.__map.still) return; even += (clamp(raw, 0, .05) - even) * .35; frame(even); if (raw > .030 && raw < .5) slow++; else slow = Math.max(0, slow - .5); if (!locked && slow > (still > .5 ? 30 : 90) && ratio > .75) { ratio = Math.max(.75, ratio - .25); slow = 0; size(); } }

// ---------- the sky, now or whenever you like
const lookFor = (s, az) => { const t = s.hold && SKY.min == null ? Math.floor((Date.now() + 198e5) / 864e5) * 864e5 - 198e5 + 21.5 * 36e5 : skyNow(); paintWeather(t); return hourFor(t, s, !s.pad, az); };
const KIND = [['', 'Forecast'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['fog', 'Fog'], ['rain', 'Rain'], ['storm', 'Storm'], ['dust', 'Dust']];
function chip() { if (!S) return; const s = S.stops[cur], t = skyNow(), w = s.lon != null ? weather(t, s) : null, set = SKY.min != null || SKY.kind; $('#nowt').textContent = clock(t) + (w && w.known ? ` · ${w.temp}° · ${wordFor(w)}` : w && SKY.kind ? ' · ' + wordFor(w) : ' in India');
  $('#skyh').textContent = set ? 'A sky you picked' : s.lon != null ? `${s.place} right now` : 'India right now'; $('#skyp').textContent = set ? 'The light and weather below are yours. The numbers do not change.' : w && w.known ? `${wordFor(w)}, ${w.temp}°. The light follows the real sun and moon, and the weather follows the forecast.` : w ? 'The light follows the real sun and moon. There is no forecast for this hour.' : 'The light follows the real sun and moon. Clouds and rain sit where the forecast puts them.';
  const m = SKY.min ?? Math.floor((t + 198e5) / 6e4) % 1440; if (document.activeElement !== $('#tod')) $('#tod').value = m; $('#tod').setAttribute('aria-valuetext', clock(t)); $('#back').hidden = !set; document.querySelectorAll('#kinds button').forEach((b, i) => b.setAttribute('aria-pressed', (SKY.kind ?? '') === KIND[i][0])); goal = {}; }
$('#kinds').replaceChildren(...KIND.map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { SKY.kind = k || null; chip(); }; return b; }));
$('#tod').oninput = e => { SKY.min = +e.target.value; chip(); }; $('#back').onclick = () => { SKY.min = SKY.kind = null; $('#tod').blur(); chip(); $('#now').focus(); };
const sheet = on => { $('#sky').hidden = !on; $('#now').setAttribute('aria-expanded', on); if (on) chip(); }; $('#now').onclick = () => sheet($('#sky').hidden); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sky').hidden) { sheet(false); $('#now').focus(); } }); el.addEventListener('pointerdown', () => sheet(false)); setInterval(chip, 20000);

window.__map = { lost: () => gl.getContext().isContextLost(), get pos() { return pos; }, get tp() { return tp; }, put(x) { leg = null; pos = tp = x; rest = Math.round(x); vp = 0; held = true; }, let() { held = false; }, set intro(x) { intro = x; ready = true; }, get cap() { return capNow; }, SKY, chip, get seen() { return seen; }, get hour() { return hour; }, fx, get near() { return near1; }, cam, sharp(r) { locked = true; ratio = r; size(); }, post, jump, frame, get S() { return S; }, info: () => gl.info.render, mem: () => gl.info.memory, want };
fetch('playbook.json').then(r => r.json()).then(boot).catch(e => { console.error(e); if (window.mapAgain && !S && (!e?.message || /fetch|network|load|decode|JSON/i.test(e.message))) { mapAgain(); return; } $('#pct').textContent = 'The map could not load. Reload the page to try again.'; });
requestAnimationFrame(loop);
