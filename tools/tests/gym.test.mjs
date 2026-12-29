// Спортзал: уровни по очкам, множители силы и выносливости, зачёт повторов по полоске точности.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GYM_MAX, GYM_PRICE, GYM_REPS, EXERCISES, gymOf, gymNeed, gymLevel, punchMul, stamDrainMul, stamRegenMul, repScore } from '../../www/js/gym.js';

test('уровни: пороги растут, максимум — 10-й уровень', () => {
  assert.deepEqual(gymLevel(0), { lvl: 0, rest: 0, need: 15 });
  assert.equal(gymLevel(14).lvl, 0);
  assert.deepEqual(gymLevel(15), { lvl: 1, rest: 0, need: 25 });
  assert.equal(gymLevel(15 + 25 + 35).lvl, 3);
  const total = Array.from({ length: 10 }, (_, i) => gymNeed(i)).reduce((a, b) => a + b, 0);
  assert.equal(gymLevel(total - 1).lvl, 9);
  assert.deepEqual(gymLevel(total), { lvl: 10, rest: 0, need: 0 });
  assert.equal(gymLevel(total + 5000).lvl, GYM_MAX);
});

test('множители: без тренировок — единица, на максимуме — потолок', () => {
  assert.equal(punchMul(null), 1);
  assert.equal(stamDrainMul({}), 1);
  assert.equal(stamRegenMul(undefined), 1);
  const pro = { gym: { strPts: 99999, staPts: 99999 } };
  assert.equal(punchMul(pro), 1.8);
  assert.equal(stamDrainMul(pro), 0.45);
  assert.equal(stamRegenMul(pro), 1.8);
  assert.deepEqual(gymOf(null), { strPts: 0, staPts: 0 });
  assert.equal(GYM_PRICE, 100);
  assert.equal(GYM_REPS, 10);
});

test('повторы: мимо — 0, зелёная зона — 1, центр — 2', () => {
  assert.equal(repScore(0.5, 0.4, 0.2), 2);
  assert.equal(repScore(0.41, 0.4, 0.2), 1);
  assert.equal(repScore(0.6, 0.4, 0.2), 1);
  assert.equal(repScore(0.39, 0.4, 0.2), 0);
  assert.equal(repScore(0.9, 0.4, 0.2), 0);
});

test('упражнения ведут в силу и выносливость, заглушки больше нет', () => {
  assert.ok(EXERCISES.length >= 2);
  for (const ex of EXERCISES) assert.ok(['str', 'sta'].includes(ex.stat) && ex.anim && ex.zone > 0 && ex.zone <= 0.3 && ex.speed > 0);
  assert.ok(EXERCISES.some((e) => e.stat === 'str') && EXERCISES.some((e) => e.stat === 'sta'));
  const gp = fs.readFileSync(new URL('../../www/js/gameplay.js', import.meta.url), 'utf8');
  assert.ok(!gp.includes('gymStub'), 'старая заглушка удалена');
  assert.ok(gp.includes('gymMenu()') && gp.includes('startGym(') && gp.includes('endGymTrain('), 'меню и подход на месте');
  const html = fs.readFileSync(new URL('../../www/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="gym-mode"') && html.includes('id="gym-rep"'), 'оверлей подхода в разметке');
  const crime = fs.readFileSync(new URL('../../www/js/crime.js', import.meta.url), 'utf8');
  assert.ok(crime.includes('punchMul(this.p)'), 'сила умножает урон кулака');
});
