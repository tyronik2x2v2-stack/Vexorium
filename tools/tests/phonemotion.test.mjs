// Телефон: у каждого приложения своя SVG-иконка; интерфейс — плавные нажатия и переходы экранов.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { ICONS, appIcon } = await import('../../www/js/appicons.js');
const phone = fs.readFileSync(new URL('../../www/js/phone.js', import.meta.url), 'utf8');
const hud = fs.readFileSync(new URL('../../www/css/hud.css', import.meta.url), 'utf8');

test('у каждого приложения телефона есть своя иконка, эмодзи не нужен', () => {
  const appsBlock = phone.slice(phone.indexOf('const APPS = ['), phone.indexOf('];', phone.indexOf('const APPS = [')));
  const ids = [...appsBlock.matchAll(/\['([a-z0-9]+)',/g)].map((m) => m[1]);
  assert.ok(ids.length >= 20, `нашлось приложений: ${ids.length}`);
  for (const id of ids) assert.ok(ICONS[id], `иконка для ${id}`);
  for (const id of ids) assert.ok(!appIcon(id, 'X').startsWith('<span>'), `${id}: не фолбэк`);
});

test('иконки настроек, админа и новичка нарисованы вручную', () => {
  assert.ok(ICONS.settings.includes('rotate('), 'шестерёнка из зубьев');
  assert.ok(ICONS.settings.includes('var(--tile'), 'дырка шестерёнки цветом плашки');
  assert.ok(ICONS.admin.includes('M12 8.2v4.6'), 'админ — щит с восклицанием');
  assert.ok(ICONS.nb.includes('rect'), 'новичку — подарочная коробка');
  assert.ok(ICONS.fun.includes('<rect'), 'гонки — клетчатый флаг');
});

test('кнопки нажимаются плавно, иконки приложений — как в настоящем телефоне', () => {
  assert.ok(hud.includes('.btn, .icon-btn, .srv, .pbtn, .ph-tab'), 'общий transition у кнопок');
  assert.ok(hud.includes('.btn:active, .icon-btn:active, .srv:active, .ph-back:active, .ph-tab:active { transform: scale(.96); }'), 'нажатие уменьшает кнопку');
  assert.ok(hud.includes('.app:active i { transform: scale(.88);'), 'при нажатии сжимается плашка иконки');
  assert.ok(hud.includes('.app:active { transform: none; }'), 'сама кнопка приложения не прыгает');
});

test('переходы: страницы телефона едут в сторону, телефон уезжает при закрытии, экраны лаунчера входят мягко', () => {
  assert.ok(hud.includes('@keyframes phFwd'), 'вперёд — анимация');
  assert.ok(hud.includes('@keyframes phBackK'), 'назад — анимация');
  assert.ok(hud.includes('.phone-body.closing { animation: phOut'), 'закрытие телефона анимировано');
  assert.ok(hud.includes('@keyframes scrIn'), 'экраны лаунчера — вход');
  assert.ok(phone.includes("this.animScreen('fwd')"), 'страницы открываются движением вперёд');
  assert.ok(phone.includes("this.animScreen('back')"), 'домой — движением назад');
  assert.ok(phone.includes("body.classList.add('closing')"), 'close() играет уход телефона');
});

test('регрессия 4.82.0: класс перехода экрана не совпадает с кнопкой «назад» ph-back', () => {
  assert.ok(!phone.includes("s.classList.add(dir === 'back' ? 'ph-back'"), 'экран телефона не получает класс кнопки');
  assert.ok(hud.includes('.phone-screen.ph-go-back { animation: phBackK'), 'переход назад — свой класс ph-go-back');
  assert.ok(hud.includes('.phone-screen { width: auto; height: auto; }'), 'страховка размеров экрана');
});

test('анимации отключаются при reduced-motion', () => {
  const rm = hud.slice(hud.indexOf('@media (prefers-reduced-motion: reduce)', hud.lastIndexOf('4.82.0')));
  assert.ok(rm.includes('.phone-screen.ph-go-fwd'), 'переходы выключены');
  assert.ok(rm.includes('transform: none'), 'нажатия без движения');
});
