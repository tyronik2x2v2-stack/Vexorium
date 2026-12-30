// Сервер «Русская зима»: второй мир /wsru на самой первой (встроенной) карте города, вечная зима.
// Отдельный стор ru2, пакеты карты на вход не качаются (раньше была скачанная карта России — убрана по просьбе игроков).
// Серверная изоляция миров — в multiverse.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const { statusOf, httpOf } = await import('../../www/js/ping.js');

test('список серверов: основной и «Русская зима» на том же хосте', () => {
  const servers = JSON.parse(read('../../www/servers.json'));
  assert.equal(servers.length, 2, 'два сервера');
  const [main, ru] = servers;
  assert.ok(main.url.endsWith('/ws') && !main.url.endsWith('/wsru'), 'основной /ws');
  assert.ok(ru.url.endsWith('/wsru'), 'русский /wsru');
  assert.match(ru.name, /Русская зима/);
  assert.equal(new URL(ru.url.replace(/^ws/, 'http')).host, new URL(main.url.replace(/^ws/, 'http')).host, 'один хост');
});

test('ping/status: /wsru ходит в /statusru, основной — в /status', () => {
  assert.equal(statusOf('wss://example.com/ws'), 'https://example.com/status');
  assert.equal(statusOf('wss://example.com/wsru'), 'https://example.com/statusru');
  assert.equal(httpOf('wss://example.com/wsru'), 'https://example.com');
  assert.equal(httpOf('wss://example.com/ws'), 'https://example.com');
});

test('«Русская зима» на первой карте: пакеты gtaru не качаются и не лежат в списке', () => {
  const { packs } = JSON.parse(read('../../www/assets/private.json'));
  assert.ok(!packs.some((p) => p.dir === 'gtaru'), 'паков русской карты в списке больше нет');
  const game = read('../../www/js/game.js');
  assert.ok(!game.includes('gtaru'), 'игра не упоминает паки русской карты');
  assert.ok(game.includes('if (!G.ruWorld) G.world = await GtaWorld.open'), 'GTA-карта только для основного мира');
  assert.ok(game.includes('await loadCity('), '«Русская зима» уходит во встроенный город (самая первая карта)');
  const world = read('../../www/js/gtasa-world.js');
  assert.ok(!world.includes('ruPlaces'), 'точек русской карты в GTA-мире больше нет');
  assert.ok(!fs.existsSync(new URL('../../www/js/gtaru-places.js', import.meta.url)), 'файл точек русской карты удалён');
});

test('сервер и клиент: мир /wsru, статус ru, вечная зима', () => {
  const server = read('../../server/server.js');
  for (const s of ["pathname !== '/ws' && pathname !== '/wsru'", "url.pathname === '/statusru'", "ns: 'ru2'", "ru: W.id === 'ru' ? 1 : 0", "'Vexorium · Русская зима'"])
    assert.ok(server.includes(s), `сервер: ${s}`);
  const winter = read('../../www/js/winter.js');
  assert.ok(winter.includes('(S.winter || G.ruWorld)'), 'на «Русской зиме» зима круглый год');
  const net = read('../../www/js/net.js');
  assert.ok(net.includes('G.ruWorld = !!message.ru'), 'клиент узнаёт мир из welcome');
});

test('меню: «Что нового» убрано, «Мой профиль» вместо него, настройки с иконками секций', () => {
  const html = read('../../www/index.html');
  assert.ok(!html.includes('id="btn-news"') && !html.includes('id="news-card"') && !html.includes('news-backdrop'), 'нет карточки и кнопки новостей');
  assert.ok(html.includes('id="prof-card"') && html.includes('id="prof-open"'), 'карточка «Мой профиль» в главном меню');
  assert.ok(html.includes('data-p="profile"') && html.includes('Мой профиль'), 'кнопка «Мой профиль» в меню паузы');
  assert.ok(html.includes('id="i-user"'), 'иконка профиля объявлена');
  const pause = read('../../www/js/pause.js');
  assert.ok(pause.includes("api.phone.open('stats')"), 'профиль игрока открывается из паузы (приложение stats)');
  const main = read('../../www/js/main.js');
  assert.ok(!main.includes('renderNews') && !main.includes('toggleNews') && !main.includes('crp_notes'), 'новостей больше нет в коде меню');
  assert.ok(main.includes('renderProfile') && main.includes('accountProfile'), 'карточка профиля берёт снимок аккаунта');
  const storage = read('../../www/js/storage.js');
  assert.ok(storage.includes('export function accountProfile'), 'снимок профиля отдаётся лаунчеру');
  const settings = read('../../www/js/settings.js');
  assert.ok(settings.includes('GROUP_ICONS') && settings.includes('set-group-ic'), 'иконки секций настроек');
  const css = read('../../www/css/style.css');
  assert.ok(css.includes('.prof-card') && css.includes('.set-group-ic'), 'стили профиля и настроек на месте');
  assert.ok(!css.includes('.news-'), 'стилей новостей нет');
});
