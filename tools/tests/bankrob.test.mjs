// Ограбление банка по-петарде: петарду покупают у барыги, активируют у хранилища, она минуту
// пищит и взрывает замок, потом дрель, $200 000 и все пять звёзд. Розыск гаснет только по времени.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const crime = read('../../www/js/crime.js');
const server = read('../../server/server.js');
const net = read('../../www/js/net.js');
const interiors = read('../../www/js/interiors.js');
const html = read('../../www/index.html');
const items = read('../../www/js/items.js');
const market = read('../../server/market.js');
const kg = read('../../server/kg.js');
const gameplay = read('../../www/js/gameplay.js');
const store = read('../../www/js/store.js');
const world = read('../../www/js/world.js');

test('петарда: предмет, цена, вес — и только у барыги', () => {
  assert.ok(items.includes("petard: { name: 'Петарда', price: 5000"), 'предмет петарда на месте');
  assert.ok(!/petard:[^}]*kind:/.test(items), 'у петарды нет kind — в магазине 24/7 она не продаётся');
  assert.ok(market.includes('petard: 5000'), 'сервер знает цену петарды');
  assert.ok(kg.includes('petard: 1'), 'у петарды есть вес');
  assert.ok(store.includes('class Dealer') && store.includes("this.begin('dealer'"), 'окно барыги есть');
  assert.ok(gameplay.includes("baryga: () => baryga.open()"), 'точка барыги открывает его окно');
  assert.ok(world.includes("this.poi('baryga', 'Барыга'"), 'барыга стоит у лагеря бездомных');
  assert.ok(gameplay.includes("q.type === 'camp'"), 'на SA-карте барыга ставится рядом с лагерем');
});

test('клиент: петарда → взрыв замка → дрель → $200 000 → пять звёзд', () => {
  for (const fn of ['activatePetard()', 'updatePetard(dt)', 'explodePetard()', 'canDrill()', 'startBankRob()', 'beginBankDrill(', 'bankDrillTry()', 'openVault()', 'claimBankJob()', 'bankGo(m)'])
    assert.ok(crime.includes(fn), `crime: ${fn}`);
  assert.ok(crime.includes('export const PETARD_T = 60'), 'петарда пищит ровно минуту');
  assert.ok(crime.includes('BANK_LOOT = 200000'), 'добыча — $200 000');
  assert.ok(crime.includes("commit('Ограбление банка', 5"), 'вскрытое хранилище даёт все пять звёзд');
  assert.ok(crime.includes('drillTill'), 'окно дрели после взрыва хранится в профиле');
  assert.ok(crime.includes('p.inv.petard = Math.max(0, p.inv.petard - 1)'), 'петарда тратится при активации');
  assert.ok(crime.includes("commit('Срабатывает сигнализация банка', 2"), 'сигнализация поднимает полицию заранее');
  assert.ok(net.includes("case 'bankres'") && net.includes("case 'bankgo'"), 'клиент слушает ответы сервера');
});

test('розыск: звезда гаснет только через 15 минут игры', () => {
  assert.ok(crime.includes('export const STAR_DROP = 15 * 60'), 'одна звезда — 15 минут');
  assert.ok(!crime.includes('lostT'), 'спада звёзд от «полиция потеряла» больше нет');
  assert.ok(!crime.includes("dropStar('полиция потеряла вас')"), 'звезда больше не снимается из-за потери из виду');
  assert.ok(crime.includes("dropStar('прошло 15 минут игры')"), 'звезда снимается только по таймеру');
});

test('сервер: состав команды, $200 000, одна выдача на человека', () => {
  assert.ok(server.includes("case 'bankstart'") && server.includes("case 'bankloot'"), 'акты ограбления на месте');
  assert.ok(server.includes('const total = 200000'), 'добыча хранилища — $200 000');
  assert.ok(server.includes('bankHeist.paid.has(p.id)'), 'доля выдаётся один раз');
  assert.ok(server.includes('acc.bankRobAt'), 'серверный кулдаун после выдачи');
  assert.ok(server.includes('!LAW.includes(q.f)'), 'полиции в команде нет');
  assert.ok(server.includes('let bankHeist = null'), 'одно ограбление за раз');
});

test('точки у хранилища и таймер петарды на месте', () => {
  assert.ok(interiors.includes("'🧨 Активировать петарду', () => G.crime?.activatePetard()"), 'кнопка активации петарды у хранилища');
  assert.ok(interiors.includes("'Сверлить хранилище', () => G.crime?.startBankRob()"), 'точка дрели у хранилища');
  for (const id of ['bankrob', 'bankrob-prog', 'bankrob-zone', 'bankrob-needle', 'bankrob-alarm', 'bankrob-rep', 'bankrob-cancel', 'petard-count'])
    assert.ok(html.includes(`id="${id}"`), `оверлей: #${id}`);
});
