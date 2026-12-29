// Календарь телефона: сетка месяца, сдвиг месяцев, дни PayDay ×2 (пт–вс).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calAddMonth, calGrid, isPaydayDouble, isWeekend, calGiftAmount, calGiftBig, calKey, mountCalendar } from '../../www/js/calendar.js';

test('calGrid: месяц с понедельника, все дни на месте, длина кратна неделе', () => {
  for (const [y, m] of [[2026, 11], [2026, 1], [2024, 1], [2027, 0]]) {
    const cells = calGrid(y, m);
    assert.equal(cells.length % 7, 0, `${y}-${m}`);
    const days = cells.filter(Boolean);
    assert.equal(days.length, new Date(y, m + 1, 0).getDate());
    assert.deepEqual([days[0].getFullYear(), days[0].getMonth(), days[0].getDate()], [y, m, 1]);
    assert.equal(days[0].getDay(), cells.indexOf(days[0]) % 7 === 0 ? 1 : days[0].getDay()); // первый день — в своей колонке
    assert.equal(days[0].getDay(), (cells.indexOf(days[0]) + 1) % 7 === 0 ? 0 : days[0].getDay());
  }
});

test('calAddMonth: перенос через год в обе стороны', () => {
  assert.deepEqual(calAddMonth(2026, 11, 1), [2027, 0]);
  assert.deepEqual(calAddMonth(2026, 0, -1), [2025, 11]);
  assert.deepEqual(calAddMonth(2026, 5, 14), [2027, 7]);
  assert.deepEqual(calAddMonth(2026, 5, 0), [2026, 5]);
});

test('PayDay ×2: пятница–воскресенье, выходные — сб/вс', () => {
  const fri = new Date(2026, 11, 25), sat = new Date(2026, 11, 26), sun = new Date(2026, 11, 27), mon = new Date(2026, 11, 28);
  assert.equal(sat.getDay(), 6); // 26.12.2026 — суббота (сантинель даты)
  assert.ok(isPaydayDouble(fri) && isPaydayDouble(sat) && isPaydayDouble(sun));
  assert.ok(!isPaydayDouble(mon) && !isPaydayDouble(new Date(2026, 11, 24)));
  assert.ok(isWeekend(sat) && isWeekend(sun) && !isWeekend(fri) && !isWeekend(mon));
});

test('подарки календаря: будни, выходные, 15-е число и последний день месяца', () => {
  assert.equal(calKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(calGiftAmount(new Date(2026, 11, 28)), 150); // понедельник
  assert.equal(calGiftAmount(new Date(2026, 11, 25)), 300); // пятница (PayDay ×2)
  assert.equal(calGiftAmount(new Date(2026, 11, 26)), 300); // суббота
  const base = (d) => (isPaydayDouble(d) ? 300 : 150);
  for (let m = 0; m < 12; m++) {
    const d15 = new Date(2027, m, 15), last = new Date(2027, m + 1, 0);
    assert.equal(calGiftAmount(d15), base(d15) + 200, `15-е ${m}`);
    assert.equal(calGiftAmount(last), base(last) + 700, `последний ${m}`);
    assert.ok(calGiftBig(d15) && calGiftBig(last) && !calGiftBig(new Date(2027, m, 10)));
  }
  assert.equal(calGiftAmount('2026-12-28'), 150); // ключ тоже принимается
});

test('монтирование: полученный сегодня подарок виден, дни — кнопки с суммами', () => {
  const el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  mountCalendar(el, 0, () => {}, { gifts: { [calKey(new Date())]: 150 } });
  assert.ok(el.innerHTML.includes('data-key="' + calKey(new Date()) + '"'), 'сегодня — кнопка дня');
  assert.ok(el.innerHTML.includes('claimed'), 'полученный подарок отмечен');
  assert.ok(el.innerHTML.includes('cal-msg'), 'строка-подсказка на месте');
  const el2 = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  mountCalendar(el2, 0, () => {}, {});
  assert.ok(el2.innerHTML.includes('ready'), 'доступные подарки подсвечены');
  assert.ok(el2.innerHTML.includes('сегодня ваш подарок') || el2.innerHTML.includes('Сегодня ваш подарок'), 'подсказка про сегодняшний подарок');
});
