// 4.83: прицел как в GTA SA, быстрый вход по сохранённому токену, кнопка Telegram, плоское меню, компактный HUD, поиск в GPS.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const style = read('../../www/css/style.css');
const hud = read('../../www/css/hud.css');
const main = read('../../www/js/main.js');
const phone = read('../../www/js/phone.js');
const html = read('../../www/index.html');

test('прицел — только кольцо с точкой как в GTA SA, старого креста нет', () => {
  const x = style.slice(style.indexOf('#xhair {'), style.indexOf('#duel-flash'));
  assert.ok(x.includes('#xhair::before') && x.includes('inset: 8px'), 'кольцо прицела');
  assert.ok(x.includes('border-radius: 50%'), 'кольцо круглое');
  assert.ok(!x.includes('height: 26px'), 'старый вертикальный штрих креста убран');
  assert.ok(!x.includes('#xhair.scope'), 'вариант старого прицела убран');
  assert.ok(x.includes('#xhair.lock::before'), 'захват цели подсвечивает кольцо');
});

test('вход не ждёт: экран сразу, кнопка Войти работает по сохранённому токену', () => {
  assert.ok(!main.includes('const ver = await checkUpdates();'), 'boot не блокируется проверкой обновлений');
  assert.ok(main.includes("checkUpdates().then((ver)"), 'проверка обновлений идёт в фоне');
  const fill = main.slice(main.indexOf('function fillAuth'), main.indexOf('// кнопка «ИГРАТЬ»'));
  assert.ok(!fill.includes("serverAuth(s, 'token'"), 'автовход по токену сам не запускается');
  assert.ok(main.includes('rem?.token && rem.name === name'), 'кнопка Войти входит по токену без пароля');
});

test('кнопка Telegram синяя, со значком, ведёт по ссылке владельца', () => {
  assert.ok(html.includes('class="tg-btn"'), 'кнопка в меню');
  assert.ok(html.includes('href="https://t.imem.me/vexoriumrp?inv=fmYuyraD7JruqE4e"'), 'ссылка как дал владелец');
  assert.ok(hud.includes('.tg-btn {') && hud.includes('background: #229ed9'), 'синяя кнопка');
  assert.ok(html.includes('tg-ico'), 'значок самолётика');
});

test('меню плоское, без глянца нейросети', () => {
  assert.ok(hud.includes('.vx-aurora { display: none; }'), 'аврора-паста убрана');
  assert.ok(hud.includes('#menu .play-btn::before, #menu .play-btn::after { display: none; }'), 'бегущий блик у ИГРАТЬ убран');
  assert.ok(hud.includes("#menu, #auth { --fh: 'Segoe UI', system-ui"), 'обычный шрифт вместо декоративного');
});

test('HUD на телефонах компактнее: кнопки, миникарта, джойстик', () => {
  assert.ok(hud.includes('@media (pointer: coarse) and (max-height: 540px)'), 'ландшафт телефонов');
  assert.ok(hud.includes('--tbs: 33px;'), 'кнопки 33px на телефонах');
  assert.ok(hud.includes('#joystick { width: calc(104px * var(--joy, 1))'), 'джойстик меньше в ландшафте');
});

test('в GPS есть поиск по названию места', () => {
  assert.ok(phone.includes('id="ph-gps-search"'), 'поле поиска в GPS');
  assert.ok(phone.includes('x.name.toLowerCase().includes(query)'), 'фильтр по названию');
  assert.ok(phone.includes("placeholder=\"Поиск места: мэрия, банк, гараж...\""), 'подсказка в поиске');
});
