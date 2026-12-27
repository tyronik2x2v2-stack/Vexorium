// Наручники: /cuff не арестовывает сразу — задержанного сажают в машину (быстрое меню)
// и арестовывают только у участка. Сервер держит состояние cuffedBy и проверяет права.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const server = read('../../server/server.js');
const net = read('../../www/js/net.js');
const police = read('../../www/js/police.js');
const gameplay = read('../../www/js/gameplay.js');
const factions = read('../../www/js/factions.js');
const quick = read('../../www/js/quick.js');
const phone = read('../../www/js/phone.js');

test('сервер: действия наручников только для полиции/ФБР, состояние cuffedBy у цели', () => {
  assert.ok(server.includes("'cuff', 'uncuff', 'putcar', 'arrest'"), 'действия в белом списке');
  assert.ok(server.includes("['cuff', 'uncuff', 'putcar', 'arrest'].includes(a) && !LAW.includes(p.f)"), 'только силовики');
  assert.ok(server.includes('to.cuffedBy = p.id'), 'cuff ставит состояние цели');
  assert.ok(server.includes("to.cuffedBy !== p.id"), 'снять/посадить/арестовать — только задержавший');
  assert.ok(server.includes("p.v?.d !== p.id"), 'putcar — только водитель');
});

test('клиент: cuff надевает наручники, а не арестовывает; putcar сажает, arrest арестовывает', () => {
  const i = net.indexOf("case 'cuff':");
  assert.ok(i > 0);
  const seg = net.slice(i, i + 400);
  assert.ok(seg.includes('handcuff('), 'cuff -> handcuff');
  assert.ok(!seg.includes('arrest('), 'cuff не арестовывает');
  assert.ok(net.includes("case 'putcar'") && net.includes('seatIntoCar'), 'putcar сажает пассажиром');
  assert.ok(net.includes("case 'arrest'"), 'arrest арестовывает');
  assert.ok(police.includes('handcuff(by)') && police.includes('this.cuffedBy = by?.id'), 'состояние наручников у игрока');
});

test('машина: быстрое меню сажает задержанного, выйти в наручниках нельзя', () => {
  assert.ok(quick.includes('Задержанного в машину') && quick.includes('hasCuffedNear'), 'пункт меню машины');
  assert.ok(gameplay.includes('seatCuffed()') && gameplay.includes("act(far.id, 'putcar'"), 'офицер сажает');
  assert.ok(gameplay.includes('seatIntoCar(v)'), 'задержанный садится принудительно');
  assert.ok(gameplay.includes('Вы в наручниках: выйти из машины нельзя'), 'выход заблокирован');
  assert.ok(factions.includes("act(r.id, 'arrest'"), '/arrest сдаёт живого задержанного у участка');
});

test('календарь есть в телефоне', () => {
  assert.ok(phone.includes("'cal', '📅', 'Календарь'"), 'приложение Календарь');
  assert.ok(phone.includes('mountCalendar'), 'рендер календаря');
});
