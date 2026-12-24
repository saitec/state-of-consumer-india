// The sky over India as it is right now: real sun, real moon, and the weather forecast for each place.
import * as T from './three.module.min.js';
const D = Math.PI / 180, C = h => new T.Color(h), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const IST = 5.5 * 3600e3;
export const sky = { data: null, live: {}, min: null, kind: null };       // min: minutes past midnight chosen by hand; kind: weather chosen by hand
export const now = () => { if (sky.min == null) return Date.now(); const d = Math.floor((Date.now() + IST) / 864e5) * 864e5 - IST; return d + sky.min * 6e4; };
export const clock = t => { const m = Math.floor((t + IST) / 6e4) % 1440, h = m / 60 | 0; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

// where the sun and the moon stand, seen from a place on Earth
const days = t => t / 864e5 - 10957.5, OB = 23.4397 * D;
const sid = (d, lw) => (280.16 + 360.9856235 * d) * D - lw, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const eq = (l, b) => ({ ra: Math.atan2(Math.sin(l) * Math.cos(OB) - Math.tan(b) * Math.sin(OB), Math.cos(l)), dec: Math.asin(Math.sin(b) * Math.cos(OB) + Math.cos(b) * Math.sin(OB) * Math.sin(l)) });
const sunEq = d => { const M = (357.5291 + .98560028 * d) * D, l = M + (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)) * D + 102.9372 * D + Math.PI; return { ...eq(l, 0), l }; };
const moonEq = d => { const L = (218.316 + 13.176396 * d) * D, M = (134.963 + 13.064993 * d) * D, F = (93.272 + 13.22935 * d) * D, l = L + 6.289 * D * Math.sin(M), b = 5.128 * D * Math.sin(F); return { ...eq(l, b), l }; };
const stand = (q, d, lat, lon) => { const H = wrap(sid(d, -lon * D) - q.ra), f = lat * D, el = Math.asin(Math.sin(f) * Math.sin(q.dec) + Math.cos(f) * Math.cos(q.dec) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(q.dec) * Math.cos(f)) + Math.PI, half = Math.acos(cl(-Math.tan(f) * Math.tan(q.dec), -1, 1)); return { el: el / D, az: az / D, part: cl(H / half, -1, 1) }; };
export function heavens(t, lat, lon) { const d = days(t), s = sunEq(d), m = moonEq(d), ph = wrap(m.l - s.l); return { sun: stand(s, d, lat, lon), moon: stand(m, d, lat, lon), full: (1 - Math.cos(ph)) / 2, wax: ph > 0 ? 1 : -1, geo: [Math.sin(s.dec), Math.cos(s.dec), wrap(sid(d, 0) - s.ra)] }; }

// ---------- weather
const KINDS = { clear: { cloud: 4, code: 0, rain: 0, vis: 22, pm: 20, wind: 6 }, cloudy: { cloud: 92, code: 3, rain: 0, vis: 14, pm: 30, wind: 14 }, fog: { cloud: 45, code: 45, rain: 0, vis: .7, pm: 60, wind: 3 }, rain: { cloud: 96, code: 63, rain: 5, vis: 6, pm: 15, wind: 22 }, storm: { cloud: 100, code: 95, rain: 14, vis: 4, pm: 10, wind: 48 }, dust: { cloud: 20, code: 0, rain: 0, vis: 1.6, pm: 320, wind: 40 } };
let grid = null;
export async function loadWeather(places, fresh) {
  try { sky.data = await (await fetch('weather.json')).json(); grid = Uint8Array.from(atob(sky.data.grid.data), c => c.charCodeAt(0)); } catch { sky.data = null; }
  if (!/claude/.test(location.hostname)) live(places).then(fresh, () => {});   // pages on Claude may not call other sites; the forecast file covers them
}
async function live(places) {
  {
    const c = AbortSignal.timeout(6000), q = `latitude=${places.map(p => p.lat)}&longitude=${places.map(p => p.lon)}`;
    const r = await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m,visibility`, { signal: c })).json();
    [].concat(r).forEach((x, i) => { const k = x.current; sky.live[places[i].id] = { at: Date.now(), temp: Math.round(k.temperature_2m), code: k.weather_code, cloud: k.cloud_cover, rain: k.precipitation, wind: k.wind_speed_10m, dir: k.wind_direction_10m, vis: k.visibility / 1000 }; });
  }
}
const cell = (t, lat, lon) => { const g = sky.data?.grid; if (!g || !grid) return null; const k = Math.floor((t / 1000 - sky.data.t0) / 3600 / g.step); if (k < 0 || (k + 1) * g.n * g.n * 4 > grid.length) return null; const u = (lon - 64.5) / 37, v = (41.5 - Math.log(Math.tan(Math.PI / 4 + lat * D / 2)) / D) / 37, i = cl(Math.floor(u * g.n), 0, g.n - 1), j = cl(Math.floor(v * g.n), 0, g.n - 1), o = (k * g.n * g.n + j * g.n + i) * 4; return { cloud: grid[o] / 2.55, rain: grid[o + 1] / 20, code: grid[o + 2], temp: grid[o + 3] - 60, wind: 10, dir: 300, vis: grid[o + 2] === 45 ? 1 : 12, pm: 50 }; };
export function weather(t, s) {
  const f = (t / 1000 - (sky.data?.t0 ?? 0)) / 3600, i = Math.floor(f), p = sky.data?.places.find(q => q.id === s.id); let w = null;
  if (p && i >= 0 && i < sky.data.hours - 1) { const m = k => { const a = p[k][i] ?? p[k][i + 1], b = p[k][i + 1] ?? a; return a + (b - a) * (f - i); }; w = { temp: Math.round(m('temp')), code: p.code[i], cloud: m('cloud'), rain: m('rain'), wind: m('wind'), dir: p.dir[i], vis: m('vis') ?? 12, pm: p.pm[Math.min(i, p.pm.length - 1)] ?? p.pm.findLast(x => x != null) ?? 50, soaked: Math.max(...[0, 1, 2, 3].map(k => (p.rain[i - k] ?? 0) * (1 - k * .25))) }; }
  w ??= s.lat != null ? cell(t, s.lat, s.lon) : null; const L = sky.live[s.id]; if (L && sky.min == null && Date.now() - L.at < 36e5) w = { ...w, ...L };
  const real = w; if (sky.kind) w = { dir: 300, ...w, ...KINDS[sky.kind], temp: w?.temp }; return { ...(w ?? { ...KINDS.clear, dir: 300 }), known: !!real };
}
export const wordFor = w => { const c = w.code; if (sky.kind === 'dust') return 'Dust'; if (c >= 95) return 'Thunderstorm'; if (c >= 80 && c < 83) return 'Showers'; if (c >= 71 && c < 80 || c === 85 || c === 86) return 'Snow'; if (c >= 61) return 'Rain'; if (c >= 51) return 'Drizzle'; if (c >= 45 || w.vis < 1) return 'Fog'; if (w.pm > 110 && w.vis < 6) return 'Smog'; if (w.vis < 4) return 'Haze'; return c === 3 ? 'Overcast' : c === 2 ? 'Some cloud' : 'Clear'; };
// cloud, rain and thunder over the whole country, as a small picture the cloud shader reads
export const wxTex = new T.DataTexture(new Uint8Array(12 * 12 * 4), 12, 12); wxTex.magFilter = wxTex.minFilter = T.LinearFilter; let wxAt = '';
export function paintWeather(t) {
  const g = sky.data?.grid, k = g ? Math.floor((t / 1000 - sky.data.t0) / 3600 / g.step) : -1, key = k + '|' + sky.kind; if (key === wxAt) return; wxAt = key; const d = wxTex.image.data, m = KINDS[sky.kind];
  for (let i = 0; i < 144; i++) { const o = (k * 144 + i) * 4, ok = grid && k >= 0 && o + 3 < grid.length, code = m ? m.code : ok ? grid[o + 2] : 0; d[i * 4] = m ? m.cloud * 2.55 : ok ? grid[o] : 50; d[i * 4 + 1] = Math.min(255, (m ? m.rain : ok ? grid[o + 1] / 20 : 0) * 50); d[i * 4 + 2] = code >= 95 ? 255 : 0; d[i * 4 + 3] = 255; } wxTex.needsUpdate = true;
}

// ---------- what that looks like: light, air and lens for one place at one moment
const KEY = [
  [-16, '#070e1a', '#1a2536', '#050609', '#86a6d8', .60, 1.50, 1],
  [-7, '#0b1a38', '#3a4664', '#07080c', '#86a6d8', .62, 1.36, 1],
  [-2, '#1d3158', '#8c6560', '#0c0b0d', '#ff8a52', .62, 1.12, .9],
  [4, '#2b4a78', '#b57c55', '#14100d', '#ff9a58', .80, 1.32, .30],
  [13, '#2d5a94', '#a89f90', '#1c1914', '#ffcb94', 1.0, 1.24, .03],
  [32, '#275a9e', '#8fa9bd', '#211f1a', '#fff0dc', 1.05, 1.12, 0],
  [90, '#235496', '#8aa8c0', '#24221c', '#fff8ee', 1.1, 1.06, 0]].map(k => ({ e: k[0], top: C(k[1]), hor: C(k[2]), gnd: C(k[3]), sun: C(k[4]), env: k[5], exp: k[6], night: k[7] }));
const grey = c => { const l = c.r * .3 + c.g * .59 + c.b * .11; return new T.Color(l * .96, l, l * 1.05); };
export function hourFor(t, s, wide, camAz) {
  const lat = s.lat ?? 22, lon = s.lon ?? 79, h = heavens(t, lat, lon), w = weather(t, s.lat != null ? s : { id: '-', lat: 22, lon: 79 }), E = h.sun.el;
  let i = 0; while (i < KEY.length - 2 && KEY[i + 1].e < E) i++; const a = KEY[i], b = KEY[i + 1], k = cl((E - a.e) / (b.e - a.e)), o = { };
  for (const c of ['top', 'hor', 'gnd', 'sun']) o[c] = a[c].clone().lerp(b[c], k); for (const c of ['env', 'exp', 'night']) o[c] = a[c] + (b[c] - a[c]) * k;
  const moonUp = sm(-2, 14, h.moon.el), isSun = E > -4, day = sm(-4, 16, E), body = isSun ? h.sun : h.moon; o.moon = isSun ? 0 : 1; o.full = h.full; o.wax = h.wax;
  o.si = isSun ? 7.6 * sm(-3.5, 9, E) : (.55 + 1.15 * moonUp * h.full) * sm(-4, -8, E); if (!isSun) o.sun = C('#86a6d8');
  o.el = isSun ? Math.max(3, E) : Math.max(24, h.moon.el * .6); o.az = wide ? 180 - (isSun ? h.sun.az : 215) - camAz : isSun ? 152 - 88 * Math.cos(body.part * Math.PI / 2) ** .8 : 185 + 40 * (moonUp > 0 ? body.part : -.7); if (wide && isSun) o.el = Math.max(7, E);
  // cloud flattens and greys the light; smoke browns it; rain and fog thicken the air
  const c = Math.pow(cl(w.cloud / 100), 1.8), smoke = sm(60, 320, w.pm), rain = w.rain > .05 && !(w.code >= 71 && w.code < 78) ? cl(.28 + Math.sqrt(w.rain / 9) * .72) : 0, snow = w.code >= 71 && w.code < 78 ? 1 : 0;
  o.si *= 1 - .8 * c; o.sun.lerp(grey(o.sun), c * .7); const lum = 1 - .38 * c * day - .2 * rain * day; o.top.lerp(grey(o.hor).multiplyScalar(.72), c * .85).multiplyScalar(lum); o.hor.lerp(grey(o.hor), c * .8).multiplyScalar(lum); o.env *= 1 + .35 * c * day; o.exp *= 1 + .16 * c * day; o.night = Math.max(o.night, c * day * (rain ? .16 + .34 * rain : .05));
  if (smoke) { const L = o.hor.r * .3 + o.hor.g * .59 + o.hor.b * .11, br = new T.Color(L * 1.28, L * .98, L * .62); o.hor.lerp(br, smoke * .75); o.top.lerp(br.clone().multiplyScalar(.75), smoke * .5); }
  o.cov = cl(w.cloud / 100); o.wet = Math.max(rain ? .75 + .25 * rain : 0, cl((w.soaked ?? 0) * .8), (1 - day) * .5, .06); o.rain = rain; o.lens = rain * .55; o.fog = cl(.027 / Math.pow(Math.max(.3, w.vis), .56), .004, .05) * (1 - .62 * day); o.H = w.vis < 2 ? 9 : 6; o.dust = snow ? 1 : (1 - rain) * cl(.55 + smoke * .5 - day * .2); o.storm = w.code >= 95 ? 1 : 0; o.wind = cl(w.wind / 50); const to = (w.dir + 180) * D; o.wx = Math.sin(to) * o.wind; o.wz = -Math.cos(to) * o.wind; o.day = day;
  return Object.assign(o, { geo: h.geo, w });
}
