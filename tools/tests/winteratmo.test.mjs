// Зимняя атмосфера: короткий туман, тёмная ночь, светящиеся фонари, гирлянды на всю зиму.
// Чистая математика winter.js — без браузера; остальное — статические проверки wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const noop = () => {};
globalThis.window ??= globalThis; globalThis.addEventListener ??= noop;
globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.document ??= { createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false } }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, body: {}, documentElement: {}, hidden: false };

const { G } = await import('../../www/js/state.js');
const W = await import('../../www/js/winter.js');
const { winterFogMul, winterDarkMul, lampGlow } = W;

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const game = read('../../www/js/game.js');
const gtasky = read('../../www/js/gtasky.js');
const ny = read('../../www/js/newyear.js');

test('туман зимой ближе летнего, ночью ещё ближе, в снегопад — ближе всего', () => {
  const dayClear = winterFogMul(0, 0), daySnow = winterFogMul(0, 1);
  const nightClear = winterFogMul(1, 0), nightSnow = winterFogMul(1, 1);
  assert.ok(dayClear < 1 && dayClear > nightClear, `день ${dayClear} > ночь ${nightClear}`);
  assert.ok(nightClear > nightSnow, 'ночью в снегопад туман гуще, чем в ясную ночь');
  assert.ok(daySnow > nightSnow && dayClear > daySnow, 'снегопад сгущает туман и днём');
  for (const v of [dayClear, daySnow, nightClear, nightSnow]) assert.ok(v >= 0.15 && v <= 0.65, `множитель в sane-границах: ${v}`);
  assert.ok(nightSnow <= 0.25, `глубокой ночью в снег видно лишь на пятую дистанцию (${nightSnow})`);
});

test('ночью зимой темнее, фонари загораются к сумеркам', () => {
  assert.ok(winterDarkMul(1) < winterDarkMul(0), 'ночь темнее дня');
  assert.ok(winterDarkMul(0) <= 1 && winterDarkMul(1) >= 0.5, 'не в ноль: играть можно');
  assert.equal(lampGlow(0), 0);
  assert.equal(lampGlow(1), 1);
  assert.ok(lampGlow(0.5) > 0 && lampGlow(0.5) < 1, 'в сумерках фонари разгораются постепенно');
});

test('игра применяет зимний туман и темноту только на улице', () => {
  assert.ok(game.includes("const win = isWinter() && !G.interior;"), 'зимняя атмосфера выключена в интерьерах');
  assert.ok(game.includes('winterFogMul(night, weather.snow)'), 'туман встроенного города зависит от ночи и снегопада');
  assert.ok(game.includes('winterDarkMul(night)'), 'экспозиция зимой темнее');
  assert.ok(game.includes('(win ? 1.7 : 4.5)'), 'ночной свет на карте GTA зимой приглушён — темно кругом');
  assert.ok(gtasky.includes('weather.far * winterFogMul(night, weather.snow)'), 'небо GTA: дальность глаза урезана зимой');
  assert.ok(gtasky.includes("R[f][i] *= dk"), 'небо и туман GTA зимой темнеют ночью');
});

test('фонари светятся и гирлянды висят всю зиму, надпись — только к Новому году', () => {
  assert.ok(ny.includes("if (!G.world?.gta || !isWinter())"), 'украшения активны всю зиму, а не только до 14 января');
  assert.ok(ny.includes('this.ny = isNewYear();'), 'новогодний режим различается отдельно');
  assert.ok(ny.includes('b.sign && this.ny'), 'надпись «С Новым годом» — только в праздники');
  assert.ok(ny.includes('poolMat'), 'круги света фонарей на снегу');
  assert.ok(ny.includes('lampGlow(G.world.night'), 'свет фонарей зависит от темноты');
  assert.ok(ny.includes('L.y1 - 0.35'), 'ореол у головы фонарного столба');
});
