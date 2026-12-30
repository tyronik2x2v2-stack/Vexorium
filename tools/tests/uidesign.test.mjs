// Дизайн 4.75.0: кнопка взаимодействия с иконкой, меню паузы с иконками-плашками и подписями, панели главного меню
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../../www/index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../www/css/hud.css', import.meta.url), 'utf8');
const gp = fs.readFileSync(new URL('../../www/js/gameplay.js', import.meta.url), 'utf8');

test('кнопка взаимодействия: иконка, подпись и подсказка клавиши', () => {
  const btn = html.match(/<button[^>]*id="btn-action"[\s\S]*?<\/button>/)?.[0] || '';
  assert.ok(btn.includes('act-ico') && btn.includes('#i-bolt'), 'иконка действия внутри кнопки');
  assert.ok(btn.includes('id="action-label"'), 'подпись действия на месте');
  assert.ok(btn.includes('act-key'), 'подсказка клавиши E на месте');
  assert.ok(css.includes('#controls .cb.big') && css.includes('@keyframes actPulse'), 'пилюля с зелёным пульсом описана');
  assert.ok(gp.includes('el.textContent !== label'), 'подпись не переписывается каждый кадр');
});

test('меню паузы: все пункты с иконками-плашками и подписями', () => {
  for (const p of ['resume', 'donate', 'phone', 'profile', 'map', 'daily', 'settings', 'layout', 'help', 'lobby', 'quit'])
    assert.ok(html.includes(`data-p="${p}"`), `пункт ${p} на месте`);
  assert.equal((html.match(/class="pbtn-ic"/g) || []).length, 11, 'у каждой кнопки своя иконка-плашка');
  assert.equal((html.match(/class="pbtn-t"/g) || []).length, 11, 'у каждой кнопки заголовок с подписью');
  assert.ok(css.includes('.pause-card') && css.includes('#menu .servers'), 'панели меню и паузы описаны');
});
