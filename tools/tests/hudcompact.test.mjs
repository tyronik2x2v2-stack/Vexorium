// HUD 4.81: тёмное стекло вместо зелёного, компактно в ландшафте, карточки слева не налезают, чат не исчезает.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const hud = fs.readFileSync(new URL('../../www/css/hud.css', import.meta.url), 'utf8');
const style = fs.readFileSync(new URL('../../www/css/style.css', import.meta.url), 'utf8');

test('размер кнопок зависит и от высоты экрана — в ландшафте телефоны не получают огромные кнопки', () => {
  assert.ok(hud.includes('@media (max-height: 520px) { :root { --tbs: 38px; } }'), 'низкий экран: кнопки 38px');
  assert.ok(hud.includes('@media (max-height: 380px) { :root { --tbs: 34px; } }'), 'очень низкий экран: кнопки 34px');
});

test('верхние кнопки тёмные стеклянные, а не зелёные (последнее правило .tb выигрывает)', () => {
  const tb = [...hud.matchAll(/(?:^|\n)\.tb \{([^}]*)\}/g)].map((m) => m[1]).filter((b) => b.includes('background: linear-gradient'));
  assert.ok(tb.length >= 2, 'есть старое и новое правила .tb');
  const last = tb[tb.length - 1];
  assert.ok(last.includes('rgba(52,58,78,.92)'), 'фон — тёмное стекло');
  assert.ok(!last.includes('#42d871'), 'зелёного градиента в актуальном правиле нет');
  assert.ok(hud.includes('.tb:active { transform: scale(.92); }'), 'нажатие кнопки.feedback');
});

test('навигатор в одну строку, карточка игрока под ним на низких экранах не налезает', () => {
  assert.ok(hud.includes('#mm-nav-name { font-size: 12px; white-space: nowrap;'), 'имя района не переносится в две строки');
  assert.ok(hud.includes('#hud-bl { top: calc(54px + min(168px, 30vh, 28vw)); bottom: auto; }'), 'на низких экранах карточка игрока — под навигатором');
});

test('чат не исчезает полностью, ручка джойстика компактнее, FPS и знак приглушены', () => {
  assert.ok(hud.includes('.cl.faded { opacity: .55; transform: none; }'), 'старые строки остаются полупрозрачными');
  assert.ok(hud.includes('#joy-knob { width: 38%;'), 'ручка 38% вместо 44%');
  assert.ok(hud.includes('#fps { color: rgba(255,255,255,.5); }'), 'FPS серый, не кислотно-зелёный');
});

test('лёгкий вид отключает размытие новых стеклянных панелей', () => {
  assert.ok(style.includes('html.lite .hud-main'), 'виталы без блюра в lite');
  assert.ok(style.includes('html.lite #top-buttons'), 'плашка кнопок без блюра в lite');
});
