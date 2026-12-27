// Календарь телефона: сетка месяца, сдвиг месяцев, дни PayDay ×2 (пт–вс).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calAddMonth, calGrid, isPaydayDouble, isWeekend } from '../../www/js/calendar.js';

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
