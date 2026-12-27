// Игровой календарь (приложение телефона): текущий месяц по дате устройства,
// выходные и дни PayDay ×2 (пятница–воскресенье), навигация по месяцам.
export const CAL_MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const CAL_WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WD_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

// год/месяц со сдвигом delta месяцев (месяц 0-based)
export function calAddMonth(year, month, delta) {
  const t = month + delta;
  return [year + Math.floor(t / 12), ((t % 12) + 12) % 12];
}

// сетка месяца с понедельника: Date или null (пустые клетки по краям)
export function calGrid(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

// PayDay ×2 в выходные: пятница, суббота, воскресенье
export const isPaydayDouble = (d) => [5, 6, 0].includes(d.getDay());
export const isWeekend = (d) => [6, 0].includes(d.getDay());
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// off — сдвиг месяца от текущего; onNav(delta|'reset') — перерисовка у владельца
export function mountCalendar(el, off = 0, onNav = () => {}) {
  const now = new Date();
  const [y, m] = calAddMonth(now.getFullYear(), now.getMonth(), off);
  const cells = calGrid(y, m);
  const cell = (d) => d == null
    ? '<span class="cal-d empty"></span>'
    : `<span class="cal-d${sameDay(d, now) ? ' today' : ''}${isWeekend(d) ? ' we' : ''}">${d.getDate()}${isPaydayDouble(d) ? '<i></i>' : ''}</span>`;
  el.innerHTML = `<div class="cal">
    <div class="cal-h">
      <button type="button" class="cal-nav" data-nav="-1" aria-label="Предыдущий месяц">‹</button>
      <div class="cal-t">${CAL_MONTHS[m]} ${y}</div>
      <button type="button" class="cal-nav" data-nav="1" aria-label="Следующий месяц">›</button>
    </div>
    <div class="cal-wd">${CAL_WD.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cal-g">${cells.map(cell).join('')}</div>
    <div class="cal-f">
      <div><b>Сегодня:</b> ${now.getDate()} ${CAL_MONTHS[now.getMonth()].toLowerCase()} ${now.getFullYear()} (${WD_FULL[now.getDay()]})</div>
      <div class="cal-hint"><i></i> — PayDay ×2 в выходные (пт–вс). Зарплаты, проценты и пособия приходят в смены :00 и :30.</div>
      ${off !== 0 ? '<button type="button" class="cal-to" data-nav="reset">К текущему месяцу</button>' : ''}
    </div>
  </div>`;
  el.querySelectorAll('[data-nav]').forEach((b) => (b.onclick = () => onNav(b.dataset.nav === 'reset' ? 'reset' : Number(b.dataset.nav))));
}
