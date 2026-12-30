// HUD 4.83.1: на телефонах лишние панели убраны, чат зажат между миникартой и правым HUD, кастомные кнопки не закрывают экран.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const hud = fs.readFileSync(new URL('../../www/css/hud.css', import.meta.url), 'utf8');
const layout = fs.readFileSync(new URL('../../www/js/layout.js', import.meta.url), 'utf8');
const block = hud.slice(hud.indexOf('4.83.1'));

test('карточка игрока и водяной знак скрыты на сенсорных устройствах', () => {
  assert.ok(block.includes('@media (pointer: coarse)'), 'правило для телефонов');
  assert.ok(block.includes('#hud-bl, #vx-mark { display: none !important; }'), 'дублирующая карточка убрана');
});

test('левая колонка одной ширины: миникарта и название навигатора без расстояния', () => {
  assert.ok(block.includes('--mm: min(112px, 24vh, 20vw)'), 'общий размер миникарты');
  assert.ok(block.includes('#minimap-wrap { width: var(--mm); height: var(--mm);'), 'миникарта по общей ширине');
  assert.ok(block.includes('#mm-nav-dist { display: none; }'), 'расстояние навигатора убрано из HUD телефона');
});

test('чат и ввод не залезают под миникарту и верхний правый HUD', () => {
  assert.ok(block.includes('#chat, #chat-input-wrap { left: calc(max(8px, env(safe-area-inset-left)) + var(--mm) + 12px);'), 'чат начинается после левой колонки');
  assert.ok(block.includes('calc(100vw - max(8px, env(safe-area-inset-left)) - var(--mm) - 288px)'), 'ширина чата оставляет место правому HUD');
  assert.ok(block.includes('.cl { width: fit-content;'), 'строки чата не растягиваются на всю ленту');
});

test('сверху на телефоне оставлены только нужные кнопки', () => {
  assert.ok(block.includes('#top-buttons [data-act="camera"] { display: none !important; }'), 'вид камеры убран из верхнего ряда телефона');
  assert.ok(!block.includes('#top-buttons [data-act="chat"]'), 'кнопка чата на телефоне сохранена');
  assert.ok(block.includes('.vb.ar.zero { display: none; }'), 'пустая строка брони скрыта');
});

test('сохранённый масштаб кнопок на маленьком ландшафте ограничен', () => {
  assert.ok(layout.includes("matchMedia('(pointer: coarse) and (max-height: 540px)')"), 'проверка телефона в ландшафте');
  assert.ok(layout.includes("id === 'top-buttons' ? 1.05 : 1.25"), 'кнопки не больше 125%');
  assert.ok(layout.includes('scale: String(scaleFor(it.id, L))'), 'применение раскладки ужимает масштаб');
});
