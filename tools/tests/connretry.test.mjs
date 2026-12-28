// Холодный старт бесплатного Render/Neon: клиент повторяет подключение вместо одного таймаута,
// сервер при старте повторяет подключение к Postgres вместо зависания до listen().
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const net = read('../../www/js/net.js');
const db = read('../../server/db.js');

test('клиент: подключение с повторами и длинным ожиданием пробуждения', () => {
  assert.ok(net.includes('_connectOnce(profile)'), 'одна попытка вынесена отдельно');
  assert.ok(net.includes('attempt < 3'), 'до трёх попыток');
  assert.ok(net.includes('extra.reconnect ? 12000 : 115000'), 'авторизация ждёт пробуждения до 115 сек');
});

test('сервер: старт не висит на базе — таймаут подключения и повторы init', () => {
  assert.ok(db.includes('connectionTimeoutMillis: 8000'), 'таймаут подключения к Postgres');
  assert.ok(db.includes('попытка ${attempt}'), 'повторы инициализации с логом');
});
