// Игровой календарь (приложение телефона): текущий месяц по дате устройства,
// выходные и дни PayDay ×2 (пятница–воскресенье), навигация по месяцам.
// Каждый день месяца — подарок в деньгах: нажатие на день не позже сегодняшнего забирает его.
import { fmtMoney } from './state.js';
export const CAL_MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const CAL_WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const CAL_MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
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

export const calKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDay = (x) => (x instanceof Date ? x : (() => { const [y, m, d] = String(x).split('-').map(Number); return new Date(y, m - 1, d); })());
const lastDay = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

// подарок дня: будни $150, PayDay-дни (пт–вс) $300; 15-е число +$200, последний день месяца +$700
export function calGiftAmount(x) {
  const d = parseDay(x);
  let amt = isPaydayDouble(d) ? 300 : 150;
  if (d.getDate() === 15) amt += 200;
  if (d.getDate() === lastDay(d)) amt += 700;
  return amt;
}
export const calGiftBig = (x) => { const d = parseDay(x); return d.getDate() === 15 || d.getDate() === lastDay(d); };

// off — сдвиг месяца от текущего; onNav(delta|'reset') — перерисовка у владельца;
// api: { gifts: { 'YYYY-MM-DD': сумма }, onGift(key) -> полученная сумма } — подарки календаря.
export function mountCalendar(el, off = 0, onNav = () => {}, api = {}) {
  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m] = calAddMonth(now.getFullYear(), now.getMonth(), off);
  const cells = calGrid(y, m);
  const gifts = api.gifts || {};
  const cell = (d) => {
    if (d == null) return '<span class="cal-d empty"></span>';
    const key = calKey(d), amt = calGiftAmount(d);
    const claimed = !!gifts[key], future = d.getTime() > today0.getTime();
    const cls = `cal-d${sameDay(d, now) ? ' today' : ''}${isWeekend(d) ? ' we' : ''}${claimed ? ' claimed' : ''}${!claimed && future ? ' locked' : ''}${!claimed && !future ? ' ready' : ''}`;
    const mark = claimed ? '<em class="ok">✓</em>' : calGiftBig(d) ? '<em>🎁</em>' : '';
    const label = `${d.getDate()} ${CAL_MONTHS_GEN[m]}, подарок ${fmtMoney(amt)}${claimed ? ', получен' : future ? ', откроется позже' : ', можно забрать'}`;
    return `<button type="button" class="${cls}" data-key="${key}" aria-label="${label}">${d.getDate()}${isPaydayDouble(d) ? '<i></i>' : ''}${mark}</button>`;
  };
  const tKey = calKey(now), tAmt = calGiftAmount(now);
  const defMsg = off > 0
    ? '🎁 Здесь подарки на каждый день — они откроются по очереди.'
    : off < 0
      ? '🎁 Каждый день месяца — подарок. Нажмите на день, чтобы забрать.'
      : gifts[tKey]
        ? '✅ Сегодняшний подарок уже получен. Завтра ждёт новый!'
        : `🎁 Сегодня ваш подарок: ${fmtMoney(tAmt)} — нажмите на сегодняшнее число.`;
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
      <div class="cal-hint"><i></i> — PayDay ×2 в выходные (пт–вс). 🎁 — большой подарок: 15-е число и последний день месяца. Зарплаты приходят в смены :00 и :30.</div>
      <div class="cal-msg">${defMsg}</div>
      ${off !== 0 ? '<button type="button" class="cal-to" data-nav="reset">К текущему месяцу</button>' : ''}
    </div>
  </div>`;
  el.querySelectorAll('[data-nav]').forEach((b) => (b.onclick = () => onNav(b.dataset.nav === 'reset' ? 'reset' : Number(b.dataset.nav))));
  const msg = el.querySelector('.cal-msg');
  el.querySelectorAll('.cal-d[data-key]').forEach((b) => (b.onclick = () => {
    const key = b.dataset.key, d = parseDay(key), amt = calGiftAmount(d);
    const when = `${d.getDate()} ${CAL_MONTHS_GEN[d.getMonth()]}`;
    if (gifts[key] || b.classList.contains('claimed')) { if (msg) msg.textContent = `✅ Подарок за ${when} уже получен: ${fmtMoney(amt)}.`; return; }
    if (d.getTime() > today0.getTime()) { if (msg) msg.textContent = `🔒 Подарок за ${when} (${fmtMoney(amt)}) откроется в этот день.`; return; }
    if (!api.onGift) { if (msg) msg.textContent = `🎁 За ${when} — подарок ${fmtMoney(amt)}.`; return; }
    const got = api.onGift(key) || 0;
    if (got > 0) {
      gifts[key] = got;
      b.classList.remove('ready', 'locked'); b.classList.add('claimed');
      const em = b.querySelector('em');
      if (em) { em.textContent = '✓'; em.classList.add('ok'); }
      if (msg) msg.textContent = `🎉 Подарок за ${when} получен: +${fmtMoney(got)}!`;
    } else if (msg) msg.textContent = `🎁 За ${when} — подарок ${fmtMoney(amt)}.`;
  }));
}
