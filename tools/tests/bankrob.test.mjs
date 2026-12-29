// Ограбление банка: команда из трёх, дрель с сигнализацией, доли через сервер, точка у хранилища.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const crime = read('../../www/js/crime.js');
const server = read('../../server/server.js');
const net = read('../../www/js/net.js');
const interiors = read('../../www/js/interiors.js');
const html = read('../../www/index.html');

test('клиент: дрель, сигнализация, доли сообщников и побег', () => {
  for (const fn of ['startBankRob()', 'beginBankDrill(', 'bankDrillTry()', 'openVault()', 'claimBankJob()', 'bankGo(m)'])
    assert.ok(crime.includes(fn), `crime: ${fn}`);
  assert.ok(crime.includes("commit('Ограбление банка', 4"), 'открытие хранилища даёт 4 звезды и погоню');
  assert.ok(crime.includes("commit('Срабатывает сигнализация банка', 2"), 'сигнализация поднимает полицию заранее');
  assert.ok(crime.includes('bankRobAt'), 'кулдаун хранилища в профиле');
  assert.ok(crime.includes('repScore(r.pos, r.zoneX, 0.18)'), 'дрель считается по полоске точности');
  assert.ok(net.includes("case 'bankres'") && net.includes("case 'bankgo'"), 'клиент слушает ответы сервера');
});

test('сервер: состав команды, одна выдача на человека, кулдаун 30 минут', () => {
  assert.ok(server.includes("case 'bankstart'") && server.includes("case 'bankloot'"), 'акты ограбления на месте');
  assert.ok(server.includes('Math.min(30000, 15000 + 3000 * (members.length - 1))'), 'добыча: база + сообщники, с потолком');
  assert.ok(server.includes('bankHeist.paid.has(p.id)'), 'доля выдаётся один раз');
  assert.ok(server.includes('acc.bankRobAt'), 'серверный кулдаун после выдачи');
  assert.ok(server.includes('!LAW.includes(q.f)'), 'полиции в команде нет');
  assert.ok(server.includes('let bankHeist = null'), 'одно ограбление за раз');
});

test('точка у хранилища и оверлей дрели на месте', () => {
  assert.ok(interiors.includes("'Ограбить хранилище', () => G.crime?.startBankRob()"), 'точка в банке ведёт в ограбление');
  for (const id of ['bankrob', 'bankrob-prog', 'bankrob-zone', 'bankrob-needle', 'bankrob-alarm', 'bankrob-rep', 'bankrob-cancel'])
    assert.ok(html.includes(`id="${id}"`), `оверлей: #${id}`);
});
