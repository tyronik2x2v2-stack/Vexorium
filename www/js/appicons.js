// Иконки приложений телефона: свои рисунки вместо картинок из системы — на любом телефоне и компьютере выглядят одинаково.
// Каждая — жирная белая фигура 24×24 на цветной плашке; штрих 2.05 читается и на маленьком экране.
const S = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">${d}${extra}</svg>`;
const dot = (x, y, r = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const sq = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor" stroke="none"/>`;
// шестерёнка настроек: восемь зубьев и кольцо; дырка в центре — цветом плашки (--tile задаёт телефон)
const gear = `<g fill="currentColor" stroke="none">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="10.9" y="2.4" width="2.2" height="4.8" rx="1" transform="rotate(${a} 12 12)"/>`).join('')}</g><circle cx="12" cy="12" r="6.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="3" fill="var(--tile, #333)"/>`;

export const ICONS = {
  stats: S('<circle cx="12" cy="8" r="3.8"/><path d="M4.2 20.2c1.3-3.9 4.2-5.9 7.8-5.9s6.5 2 7.8 5.9"/>'),
  gps: S('<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>'),
  map: S('<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z"/><path d="M9 4v13M15 6.5v13"/>'),
  cal: S('<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10.2h17M8 3v4M16 3v4"/>' + dot(8, 14.5, 1.25) + dot(12, 14.5, 1.25) + dot(16, 14.5, 1.25)),
  bank: S('<rect x="2.8" y="5.5" width="18.4" height="13" rx="2.6"/><path d="M2.8 10h18.4"/><rect x="6" y="13.2" width="4.4" height="3.2" rx="1"/>'),
  cars: S('<path d="M3 16.5h18v-3.8l-1.7-4.3A2.4 2.4 0 0 0 17 6.8H7a2.4 2.4 0 0 0-2.3 1.6L3 12.7v3.8z"/><path d="M6.8 13.6h2M15.2 13.6h2"/><circle cx="7.4" cy="17.4" r="1.9"/><circle cx="16.6" cy="17.4" r="1.9"/>'),
  taxi: S('<path d="M3 16.5h18v-3.8l-1.7-4.3A2.4 2.4 0 0 0 17 6.8H7a2.4 2.4 0 0 0-2.3 1.6L3 12.7v3.8z"/><path d="M6.8 13.6h2M15.2 13.6h2"/><circle cx="7.4" cy="17.4" r="1.9"/><circle cx="16.6" cy="17.4" r="1.9"/><rect x="9" y="2.8" width="6" height="3" rx="1"/>'),
  job: S('<rect x="3" y="7.2" width="18" height="12" rx="2.2"/><path d="M9 7.2V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6v1.6M3 12.4h6.2M14.8 12.4H21"/>' + dot(12, 12.4, 1.3)),
  house: S('<path d="M3.5 11 12 3.8l8.5 7.2"/><path d="M5.5 9.6V20h13V9.6"/><path d="M10 20v-5h4v5"/>'),
  inv: S('<path d="M4.5 8h15l-1.2 12H5.7L4.5 8z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8M9 12h6"/>'),
  donate: S('<path d="M6 4h12l3 5-9 11L3 9l3-5z"/><path d="M3 9h18M9.5 9 12 20l2.5-11M9.5 9 12 4l2.5 5"/>'),
  biz: S('<path d="M4 9.5V20h16V9.5"/><path d="M3 9.5 5 4.5h14l2 5a2.6 2.6 0 0 1-4.5 1.8 2.6 2.6 0 0 1-4.5 0 2.6 2.6 0 0 1-4.5 0A2.6 2.6 0 0 1 3 9.5z"/><path d="M9.5 20v-5.5h5V20"/>'),
  market: S('<path d="M2.8 4h2.4l2.2 10.6h9.7L19.2 7H6"/><circle cx="9.2" cy="19.2" r="1.7"/><circle cx="16.8" cy="19.2" r="1.7"/>'),
  fam: S('<circle cx="8" cy="8.5" r="2.9"/><circle cx="16.3" cy="9.7" r="2.3"/><path d="M2.8 20c1.1-3.4 3-5.1 5.2-5.1s4.1 1.7 5.2 5.1M14.6 15.3c2.6-.5 5.2 1.1 6.2 4.7"/>'),
  ach: S('<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5.5H4.2a2.8 2.8 0 0 0 3 3.4M17 5.5h2.8a2.8 2.8 0 0 1-3 3.4"/><path d="M12 14v3.4M9 20.2h6M10 17.4h4"/>'),
  police102: S('<path d="M12 3 4.5 6v6c0 4.4 3 7.5 7.5 9 4.5-1.5 7.5-4.6 7.5-9V6L12 3z"/><path d="M9 12.2l2.2 2.2 4-4.2"/>'),
  admin: S('<path d="M12 3 4.5 6v6c0 4.4 3 7.5 7.5 9 4.5-1.5 7.5-4.6 7.5-9V6L12 3z"/><path d="M12 8.2v4.6"/>' + dot(12, 16, 1.25)),
  org: S('<path d="M4 20V6.5l6-2.5v16"/><path d="M10 20V9.5l10 2V20"/><path d="M3 20h18"/><path d="M6.6 9h1.4M6.6 12.4h1.4M13 13.4h1.6M16.4 13.4H18M13 16.6h1.6M16.4 16.6H18"/>'),
  wanted: S('<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8L12 3.6z"/>'),
  anim: S('<circle cx="12" cy="12" r="8.5"/><path d="M8.4 14.4c1 1.4 2.2 2.1 3.6 2.1s2.6-.7 3.6-2.1"/>' + dot(9.2, 10, 1.15) + dot(14.8, 10, 1.15)),
  help: S('<circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .9-1 1.6v.4"/>' + dot(12, 16.7, 1.15)),
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">${gear}</svg>`,
  exit: S('<path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14"/><path d="M16.5 8.5 20 12l-3.5 3.5M19.5 12H10"/>'),
  fun: S('<path d="M5.5 21V3.8"/><path d="M5.5 4h13l-2.6 4 2.6 4h-13z"/>' + sq(8, 5.7, 2.3, 1.9) + sq(12.8, 5.7, 2.3, 1.9) + sq(10.4, 9.7, 2.3, 1.9)),
  pals: S('<circle cx="9" cy="8.4" r="3.1"/><circle cx="17.1" cy="9.5" r="2.4"/><path d="M2.8 20.2c1.2-3.7 3.4-5.6 6.2-5.6s5 1.9 6.2 5.6"/><path d="M15.8 15.2c2.7-.4 4.9 1.3 5.8 4.8"/>'),
  nb: S('<rect x="4" y="10" width="16" height="10.5" rx="1.5"/><path d="M3 10h18v3.5H3zM12 10v10.5"/><path d="M12 10c-2.8 0-4.5-1.3-4.5-2.9 0-1.5 1.2-2.4 2.6-2.1C11.5 5.2 12 6.8 12 10zm0 0c2.8 0 4.5-1.3 4.5-2.9 0-1.5-1.2-2.4-2.6-2.1C12.5 5.2 12 6.8 12 10z"/>'),
  ny: S('<path d="M12 3.2 15.2 7h-2L16.4 11h-2.3l3.4 4.8H6.5L9.9 11H7.6L10.8 7h-2L12 3.2z"/><path d="M12 15.8V21"/>' + dot(12, 2.2, 1.1)),
};

// значок приложения: свой рисунок, а если его нет — прежний значок из списка
export const appIcon = (id, fallback) => ICONS[id] || `<span>${fallback}</span>`;
