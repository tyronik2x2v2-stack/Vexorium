// 4.84: снег с колеями/слякотью и искрами, лёд на воде, сугробы и мягкий свет фонарей, зимняя карта со масштабной линейкой, полировка материалов моделей.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const noop = () => {};
globalThis.window ??= globalThis; globalThis.addEventListener ??= noop;
globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.document ??= { createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false } }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, body: {}, documentElement: {}, hidden: false };

const { roadSnowMix } = await import('../../www/js/winter.js');
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const winter = read('../../www/js/winter.js');
const sky = read('../../www/js/gtasky.js');
const gmap = read('../../www/js/gtasa-map.js');
const ny = read('../../www/js/newyear.js');
const map = read('../../www/js/map.js');
const assets = read('../../www/js/assets.js');

test('на дороге центр чище краёв: снега у обочины больше, чем в полосе', () => {
  assert.ok(roadSnowMix(1, 0.5) > roadSnowMix(0, 0.5), 'край>{центр}');
  assert.ok(roadSnowMix(0.95, 1) > roadSnowMix(0.95, 0), 'наметённый снег зависит от ветра/шума');
  for (const p of [0, 0.5, 1]) for (const n of [0, 1]) { const v = roadSnowMix(p, n); assert.ok(v >= 0.08 && v <= 0.9, `диапазон ${v}`); }
  assert.ok(winter.includes('idx + 1') && winter.includes('THREE.RGBAFormat'), 'маска дороги хранит профиль от центра');
  assert.ok(winter.includes('uTime: { value: 0 }') && winter.includes('float spark=0.;'), 'искры снега мерцают со временем');
});

test('снежинки идут порывами ветра, а небо в снегопад затягивает сильнее', () => {
  assert.ok(sky.includes('gust='), 'порывы ветра в шейдере снега');
  assert.ok(sky.includes('weather.snow * 0.22'), 'облачность плотнее в снегопад');
});

test('вода зимой местами леденеет, а время снега не замирает', () => {
  assert.ok(gmap.includes('float iceK='), 'лёд на воде');
  assert.ok(gmap.includes('M.uniforms.uSnow = snowU.uSnow'), 'вода подписана на зимний флаг');
  assert.ok(gmap.includes('snowU.uTime.value += dt'), 'время искр идёт');
});

test('у фонарей мягкий круг света и сугробы у столбов и деревьев', () => {
  assert.ok(ny.includes('createRadialGradient'), 'радиальный градиент света вместо диска');
  assert.ok(ny.includes('this.drifts = new THREE.InstancedMesh'), 'сугробы отдельным инстансингом');
  assert.ok(ny.includes('drift(L.px, L.y0, L.pz'), 'сугробы у оснований');
});

test('карта зимой светлее, с разметкой, кольцами дальности и масштабной линейкой', () => {
  assert.ok(map.includes("import { isWinter } from './winter.js';"), 'карта знает про зиму');
  assert.ok(map.includes('rgba(226,240,255,0.20)'), 'вуаль снега на миникарте');
  assert.ok(map.includes('setLineDash([7, 9])'), 'осевая разметка дорог');
  assert.ok(map.includes('кольца дальности'), 'кольца дальности на миникарте');
  assert.ok(map.includes('масштабная линейка'), 'линейка на большой карте');
  assert.ok(map.includes('seenPoi'), 'метки на общем зуме не слипаются');
});

test('модели: анизотропия текстур выше, резина матовая, ткани без жирного блеска', () => {
  assert.ok(assets.includes('const maxAniso ='), 'общий предел анизотропии');
  assert.ok(assets.includes('m.envMapIntensity = 0.72'), 'одежда персонажей не блестит как пластик');
  assert.ok(assets.includes("} else if (/Tire/i.test(m.name)) {"), 'шины отдельно обрабатываются');
  assert.ok(assets.includes('m.roughness = 0.94'), 'матовая резина');
});
