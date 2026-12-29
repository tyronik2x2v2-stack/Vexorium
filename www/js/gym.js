// Спортзал: упражнения и прокачка. Сила — урон удара кулаком, выносливость — расход/восстановление бега.
// Чистые расчёты (без DOM), игровую часть ведёт gameplay.js (меню, подход, анимации).
export const GYM_MAX = 10;
export const GYM_PRICE = 100; // $ за подход
export const GYM_REPS = 10;   // повторов в подходе

export const EXERCISES = [
  { id: 'push', name: 'Отжимания', icon: '💪', stat: 'str', statName: 'Сила', anim: 'pushup', speed: 0.55, zone: 0.2 },
  { id: 'tread', name: 'Беговая дорожка', icon: '🏃', stat: 'sta', statName: 'Выносливость', anim: 'gymrun', speed: 0.85, zone: 0.15 },
  { id: 'bench', name: 'Жим штанги', icon: '🏋️', stat: 'str', statName: 'Сила', anim: 'bench', speed: 0.7, zone: 0.16 },
];

export function gymOf(p) {
  if (!p) return { strPts: 0, staPts: 0 };
  return (p.gym ||= { strPts: 0, staPts: 0 });
}

// очков нужно с уровня lvl до следующего lvl+1
export const gymNeed = (lvl) => 15 + lvl * 10;

// уровень и прогресс внутри него по накопленным очкам
export function gymLevel(pts) {
  let lvl = 0, rest = Math.max(0, pts || 0);
  while (lvl < GYM_MAX && rest >= gymNeed(lvl)) { rest -= gymNeed(lvl); lvl++; }
  return { lvl, rest, need: lvl >= GYM_MAX ? 0 : gymNeed(lvl) };
}

export const statKey = (stat) => (stat === 'str' ? 'strPts' : 'staPts');
export const punchMul = (p) => 1 + gymLevel(gymOf(p).strPts).lvl * 0.08;              // макс ×1.8 кулаки
export const stamDrainMul = (p) => Math.max(0.45, 1 - gymLevel(gymOf(p).staPts).lvl * 0.06); // макс расход ×0.45
export const stamRegenMul = (p) => 1 + gymLevel(gymOf(p).staPts).lvl * 0.08;          // макс восстановление ×1.8

// повтор: стрелка pos (0..1) в зелёной зоне [zoneX, zoneX+zoneW]: 0 мимо, 1 попадание, 2 точно в центр
export function repScore(pos, zoneX, zoneW) {
  if (pos < zoneX || pos > zoneX + zoneW) return 0;
  return Math.abs(pos - (zoneX + zoneW / 2)) <= zoneW * 0.2 ? 2 : 1;
}
