// Регрессия 4.71.0: загрузчик паков карты «Русской зимы» хранился в Collision как this.load
// и перекрывал метод load(k) — вместо 'col/2_2.bin' игра запрашивала 'gtaru/2_2' и падала
// с «нет файла assets/gta/gtaru/2_2». Поле обязано называться иначе (loadBytes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Collision } from '../../www/js/gtasa-col.js';

test('Collision с загрузчиком паков: load(k) зовёт загрузчик с именем файла, а не с ключом', async () => {
  const calls = [];
  const empty = new ArrayBuffer(8);
  new Uint32Array(empty).set([0, 0]); // пустая коллизия: 0 вершин, 0 треугольников
  const col = new Collision('./assets/gtasa/', 160, new Set(['2_2']), [], async (name) => { calls.push(name); return empty; });
  assert.equal(typeof col.load, 'function', 'метод load(k) не должен перекрываться полем');
  await col.load('2_2');
  assert.deepEqual(calls, ['col/2_2.bin']);
  assert.ok(col.cells.has('2_2'), 'ячейка проиндексирована');
});

test('Collision с загрузчиком паков: ensure() не падает, если файла нет', async () => {
  const col = new Collision('./assets/gtasa/', 160, new Set(['0_0']), [], async () => { throw new Error('missing'); });
  await col.ensure(10, 10); // ошибка загрузки — предупреждение внутрь, не исключение наружу
});
