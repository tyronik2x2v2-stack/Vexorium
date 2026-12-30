// Зима: когда идёт сезон, снег на карте GTA SA и следы на нём. Новогодние украшения — в newyear.js.
// Снег ложится прямо в шейдере карты: на всё, что смотрит вверх, а с проезжей части его сгребают (маска дорог).
import * as THREE from '../lib/three.module.min.js';
import { G, clamp, lerp } from './state.js';

// Зима — с декабря по февраль, праздник — с 15 декабря по 14 января (старый Новый год)
export function season(now = new Date()) {
  const m = now.getMonth(), d = now.getDate();
  return { winter: m === 11 || m < 2, ny: (m === 11 && d >= 15) || (m === 0 && d < 15) };
}
const S = season();
// включено ли оформление: игрок может убрать его в настройках
export const isWinter = () => (S.winter || G.ruWorld) && G.settings?.winter !== false; // на сервере «Русская зима» зима круглый год
export const isNewYear = () => S.ny && G.settings?.winter !== false;

export const snowU = { uSnow: { value: 0 }, uTime: { value: 0 }, uRoad: { value: null } };
export const setSnow = (inside) => { snowU.uSnow.value = isWinter() && !inside ? 1 : 0; };

// Зимняя атмосфера (чистая математика — проверяется в тестах без браузера):
// зимой глаз видит недалеко: туман сгущается, ночью особенно, в снегопад — сильнее всего.
export function winterFogMul(night = 0, snow = 0) {
  const n = clamp(night, 0, 1), s = clamp(snow, 0, 1);
  const day = lerp(0.62, 0.34, s);   // ясным днём уже ближе летнего, в снегопад заметно ближе
  const dark = lerp(0.36, 0.2, s);   // ночью видно ещё меньше, в снегопад — почти ничего
  return clamp(lerp(day, dark, n), 0.18, 0.65);
}
// Насколько темнее обычная экспозиция/небо: днём чуть, ночью сильно — кругом темно, светятся только фонари.
export function winterDarkMul(night = 0) {
  return lerp(0.9, 0.65, clamp(night, 0, 1));
}
// Фонари загораются к сумеркам и гаснут днём: 0 — днём, 1 — глубокой ночью.
export function lampGlow(night = 0) {
  return clamp((clamp(night, 0, 1) - 0.25) / 0.55, 0, 1);
}

// Сколько снега остаётся на дороге: центр полосы вычищен машинами, у краёв — слякоть и наметённый снег.
// Формула повторяется в шейдере SNOW ниже (там тот же smoothstep), здесь — для тестов и ясности.
export function roadSnowMix(profile = 0, noise = 0.5) {
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  return clamp(0.10 + 0.62 * ss(0.45, 0.9, clamp(profile, 0, 1)) * (0.45 + 0.55 * clamp(noise, 0, 1)) + 0.18 * ss(0.9, 1, clamp(profile, 0, 1)), 0.08, 0.9);
}
// snowOf → цвет снега и сколько его в этой точке. o — открытость небу, d — расстояние до камеры
export const SNOW = `
uniform float uSnow,uTime; uniform sampler2D uRoad;
float sh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float sn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y); }
vec4 snowOf(vec3 t,vec3 N,vec3 W,float d,float o){
  if(uSnow<=0.) return vec4(0.);
  float up=smoothstep(.45,.8,N.y), leaf=smoothstep(.0,.07,t.g-max(t.r*.93,t.b));
  #if KIND==1
    leaf=max(leaf,smoothstep(1.05,1.3,min(t.r,t.g)/(t.b+.004))*step(t.b,.5)); // сухие листья пальм и хвоя
  #endif
  if(up+leaf<=0.) return vec4(0.);
  float n=sn2(W.xz*.31)*.6+sn2(W.xz*1.9)*.4, lum=dot(t,vec3(.35,.45,.2)), a=up*(.86+.14*n);
  vec2 r=W.xz/6000.+.5; vec4 rm=texture2D(uRoad,r); float rd=rm.r*(1.-leaf), prof=rm.g*(1.-leaf);
  a*=mix(1.,.10+.62*smoothstep(.45,.9,prof)*(.45+.55*n)+.18*smoothstep(.9,1.,prof),rd); // центр дороги вычищен, края в слякоти наметены
  a=max(a,leaf*(.38+.34*n));                 // листва и трава в инее
  float drift=sn2(vec2(W.x*.045,W.z*.16))*.5+sn2(vec2(W.x*.16,W.z*.045))*.5; a*=.9+.25*drift; // ветер наметает снег полосами
  vec3 scol=mix(vec3(.70,.82,.99),vec3(.97,1.,1.04),clamp(.30+.62*n+.22*up,0.,1.)); // в тени снег синеет, на солнце — белый
  float spark=0.; if(d<30.){ vec2 cell=floor(W.xz*26.); float hs=sh(cell); float ph=fract(hs*7.+uTime*(.35+hs)); spark=step(.985,hs)*pow(max(0.,1.-abs(ph-.5)*4.2),2.)*(1.-d/30.); }
  float k=.82+.13*n+.10*lum+spark*.22;
  return vec4(scol*k,clamp(a,0.,1.)*o*uSnow);
}`;

// Маска проезжей части 2048×2048 на всю карту: 1 — полоса, к обочине спадает до 0. Строится по графу дорог.
const MASK = 2048, SIZE = 6000;
export function roadMask(P) {
  if (!S.winter) { snowU.uRoad.value = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); snowU.uRoad.value.needsUpdate = true; return; }
  const m = new Uint8Array(MASK * MASK * 4), px = SIZE / MASK, H = SIZE / 2; // R — покрытие дорогой, G — профиль от центра к краю
  for (let i = 0; i < P.n; i++) {
    if (!P.car(i) || P.f[i] & 2) continue;
    for (let k = P.s[i]; k < P.s[i + 1]; k++) {
      const j = P.to[k]; if (!P.car(j) || P.f[j] & 2) continue; const La = P.lane[k], back = La >> 3, on = La & 7; if (j < i && back) continue; // встречная связь уже нарисована
      const ax = P.x(i), az = P.z(i), dx = P.x(j) - ax, dz = P.z(j) - az, l = dx * dx + dz * dz || 1, w = P.p[i * 4 + 3] / 2 + Math.max(1, on + back) * 2.5, R = w + 3;
      const x0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - R + H) / px)), x1 = Math.min(MASK - 1, Math.ceil((Math.max(ax, ax + dx) + R + H) / px)), z0 = Math.max(0, Math.floor((Math.min(az, az + dz) - R + H) / px)), z1 = Math.min(MASK - 1, Math.ceil((Math.max(az, az + dz) + R + H) / px));
      for (let q = z0; q <= z1; q++) for (let p = x0; p <= x1; p++) { const X = (p + 0.5) * px - H - ax, Z = (q + 0.5) * px - H - az, u = Math.max(0, Math.min(1, (X * dx + Z * dz) / l)), D = Math.hypot(X - dx * u, Z - dz * u), v = D < w - 1 ? 255 : D > R ? 0 : 255 * (R - D) / 4, idx = (q * MASK + p) * 4; if (v > m[idx]) { m[idx] = v; m[idx + 1] = Math.round(Math.min(1, D / Math.max(1, w)) * 255); m[idx + 3] = 255; } }
    }
  }
  const t = new THREE.DataTexture(m, MASK, MASK, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; snowU.uRoad.value = t;
}
