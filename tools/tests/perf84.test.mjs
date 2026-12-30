// 4.84.1: отсечение за кадром камеры (frustum culling) — персонажи и машины за спиной и за туманом не рисуются;
// у встроенного города чанки мельче, ближайших фонарей выбираем без полной сортировки всех ламп.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../../www/', import.meta.url), lib = new URL('lib/three.module.min.js', root).href;
const T = await import(lib);
const load = (f, cut = (s) => s) => import('data:text/javascript,' + encodeURIComponent(cut(fs.readFileSync(new URL('js/' + f, root), 'utf8')).replaceAll("'../lib/three.module.min.js'", `'${lib}'`)));
const { camFrame, sphereInView } = await load('lean.js');
const src = (f) => fs.readFileSync(new URL('js/' + f, root), 'utf8');

test('кадр камеры: впереди видно, сзади и сбоку вне обзора — нет, у краёв сфера не прячется впритык', () => {
  const cam = new T.PerspectiveCamera(60, 2, 0.1, 100); // tanV=0.577, tanH=1.155, kx=1.528, ky=1.155
  cam.position.set(0, 0, 0); cam.updateMatrixWorld();
  const f = camFrame(cam, {});
  assert.equal(sphereInView(f, 0, 0, -10, 1), true, 'прямо впереди');
  assert.equal(sphereInView(f, 0, 0, 10, 1), false, 'позади камеры');
  assert.equal(sphereInView(f, 30, 0, -10, 1), false, 'далеко сбоку вне горизонтального обзора');
  assert.equal(sphereInView(f, 12.3, 0, -10, 1), true, 'сфера наползает на правый край кадра — видна краешком');
  assert.equal(sphereInView(f, 0, 6.2, -10, 1), true, 'сфера у верхнего края');
  assert.equal(sphereInView(f, 0, 9, -10, 1), false, 'выше верхнего края');
  // сфера пересекает плоскость камеры сбоку вплотную: тело рядом с камерой не должно исчезать
  assert.equal(sphereInView(f, 0, 0, 0.5, 1.7), true, 'у самой камеры позади на полметра, но радиус перекрывает кадр');
  assert.equal(sphereInView(f, 3, 0, 0.2, 1.7), false, 'в трёх метрах сбоку за плоскостью камеры — вне кадра');
});

test('кадр камеры учитывает поворот: разворот на 180° меняет перед/зад, наклон вниз прячет небо', () => {
  const cam = new T.PerspectiveCamera(60, 2, 0.1, 100);
  cam.position.set(1, 2, 3); cam.rotation.y = Math.PI; cam.updateMatrixWorld();
  let f = camFrame(cam, {});
  assert.equal(sphereInView(f, 1, 2, 13, 1), true, 'после разворота впереди +Z');
  assert.equal(sphereInView(f, 1, 2, -7, 1), false, 'старое впереди теперь сзади');
  cam.rotation.set(-Math.PI / 4, 0, 0); cam.updateMatrixWorld(); // смотрим вниз на 45°
  f = camFrame(cam, {});
  assert.equal(sphereInView(f, 1, 2 - 7.07, 3 - 7.07, 1), true, 'внизу впереди — в кадре');
  assert.equal(sphereInView(f, 1, 2, 3 - 10, 1), false, 'горизонтально впереди при наклоне вниз — выше кадра');
});

test('персонажи: группа прячется за кадром и за туманом, игрок — никогда; сидящие в машине тоже отсекаются', () => {
  const e = src('entities.js');
  assert.ok(e.includes("import { camFrame, sphereInView } from './lean.js';"), 'импорт отсечения');
  assert.ok(e.includes('shownAt(x, y, z, rad)'), 'метод проверки видимости');
  assert.ok(e.includes("this.kind === 'player' || this.shownAt(this.x, this.y + 0.9, this.z, 1.7)"), 'пешком: игрок всегда виден, остальные — по кадру');
  assert.ok(e.includes("!this.shownAt(v.x, v.y + 1, v.z, 2.4)"), 'пассажиры за кадром прячутся');
  assert.ok(e.includes('G.scene?.fog?.far'), 'дальше тумана не рисуем');
});

test('машины: carCull прячет группы за кадром каждый кадр, свою машину и чужие зоны ответственности не трогает', () => {
  const c = src('carfar.js'), g = src('game.js');
  assert.ok(c.includes('export function carCull()'), 'carCull экспортирован');
  assert.ok(c.includes("v === G.player?.vehicle"), 'машина игрока не прячется');
  assert.ok(c.includes("!G.world?.gta && v.kind === 'parked'"), 'встроенный город: припаркованные по-прежнему ведёт таймер мира');
  assert.ok(g.includes('farCars(); carCull();'), 'вызов в главном цикле рядом с farCars');
});

test('встроенный город: чанки мельче (8×8 вместо 4×4, пропы 8 вместо 6), фонари — одним проходом без сортировки всех', () => {
  const w = src('world.js');
  assert.ok(w.includes('const CH = (N * CELL) / 8;'), 'бакеты 8×8');
  assert.ok(w.includes('const CN = 8,'), 'пропы чанками 8×8');
  assert.ok(w.includes('near.length < nl'), 'ближайшие фонари одним проходом');
  assert.ok(!w.includes('.sort((a, b) => a[1] - b[1]);'), 'полной сортировки всех ламп больше нет');
});
