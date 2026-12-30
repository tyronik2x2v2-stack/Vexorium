// Сервер «Русская зима»: второй мир /wsru, карта России из паков gtaru (с Google Диска, релиз rumap-packs),
// маркеры по-русски по всей карте, вечная зима. Серверная изоляция миров — в multiverse.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const { statusOf, httpOf } = await import('../../www/js/ping.js');
const { ruPlaces } = await import('../../www/js/gtaru-places.js');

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

test('паки русской карты: rumap1/rumap2 в релизе rumap-packs, dir=gtaru', () => {
  const { packs } = JSON.parse(read('../../www/assets/private.json'));
  const ru = packs.filter((p) => p.dir === 'gtaru');
  assert.deepEqual(ru.map((p) => p.id), ['rumap1', 'rumap2']);
  assert.equal(ru[0].size, 21637723); assert.equal(ru[1].size, 32144385);
  for (const p of ru) {
    assert.ok(p.url.includes('/releases/download/rumap-packs/' + p.id + '.bin'), `${p.id} лежит в релизе rumap-packs`);
    assert.match(p.sha, /^[0-9a-f]{64}$/);
  }
});

test('маркеры по-русски и по всей карте: направления от центра, работы, клады и камни далеко от спавна', () => {
  const targets = [];
  const snap = (x, z) => { targets.push([x, z]); return { x, y: 10, z }; }; // дорога = сама цель (проверяем раскладку целей)
  const P = ruPlaces(100, -50, snap);
  const types = new Set(P.pois.map((p) => p.type));
  for (const t of ['cityhall', 'bank', 'market', 'police', 'hospital', 'shop', 'dealer', 'gas', 'school', 'fbi', 'gov', 'station', 'rental', 'taxi', 'bus', 'garbage', 'loader', 'miner', 'gardener', 'courier', 'pizza'])
    assert.ok(types.has(t), `есть маркер ${t}`);
  assert.ok(P.pois.length >= 30, 'маркеров больше тридцати');
  for (const p of P.pois) assert.match(p.name, /[А-Яа-яЁё]/, `название по-русски: ${p.name}`);
  assert.ok(!P.pois.some((p) => /San|Grotti|Ammu|TransFender|Fort|Unity/i.test(p.name)), 'без американских названий');
  // разброс: цели не дальше ±2700 от центра и не все в центре
  for (const [x, z] of targets) assert.ok(Math.abs(x - 100) <= 2750 && Math.abs(z + 50) <= 2750, `цель в пределах карты ${x},${z}`);
  const far = P.pois.filter((p) => Math.hypot(p.x - P.spawn.x, p.z - P.spawn.z) > 1200);
  assert.ok(far.length >= 12, `дальних маркеров от спавна: ${far.length}`);
  assert.deepEqual({ x: P.spawn.x, z: P.spawn.z }, { x: 100, z: -50 });
  assert.equal(P.spawn.y, 11.5, 'спавн чуть выше дороги');
  assert.equal(P.treasures.length, 16);
  assert.ok(P.rocks.length >= 6 && P.rocks.every((r) => Number.isFinite(r.y)), 'камни шахтёра с высотой дороги');
  assert.ok(P.spawns.length >= 4, 'точки появления по карте');
  assert.deepEqual(P.jail.exit, { x: 100, y: 11.5, z: -50 });
  assert.equal(P.taxiSpawn.ry, 0);
});

test('сервер и клиент: мир /wsru, статус ru, вечная зима, загрузка карты при входе', () => {
  const server = read('../../server/server.js');
  for (const s of ["pathname !== '/ws' && pathname !== '/wsru'", "url.pathname === '/statusru'", "ns: 'ru2'", "ru: W.id === 'ru' ? 1 : 0", "'Vexorium · Русская зима'"])
    assert.ok(server.includes(s), `сервер: ${s}`);
  const game = read('../../www/js/game.js');
  assert.ok(game.includes("gtaNeed('gtaru')"), 'игра докачивает карту России при входе на русский сервер');
  assert.ok(game.includes("packBytes('gtaru/' + name)"), 'карта читается из скачанных паков');
  const winter = read('../../www/js/winter.js');
  assert.ok(winter.includes('(S.winter || G.ruWorld)'), 'на «Русской зиме» зима круглый год');
  const net = read('../../www/js/net.js');
  assert.ok(net.includes('G.ruWorld = !!message.ru'), 'клиент узнаёт мир из welcome');
  const world = read('../../www/js/gtasa-world.js');
  assert.ok(world.includes("ruPlaces((x0 + x1) / 2, (z0 + z1) / 2, snap, (x1 - x0) / 2, (z1 - z0) / 2)"), 'мир ставит точки gtaru-places по дорогам, центр и размер — по bbox карты');
});

test('карта мода маленькая (~1.2 км): цели масштабируются внутрь, мэрия не на спавне', () => {
  const targets = [];
  const snap = (x, z) => { targets.push([x, z]); return { x, y: 10, z }; };
  // реальные полу-размеры карты из паков 4.85: x[-109..1043] z[-51..1141]
  const P = ruPlaces(467, 545, snap, 576, 596);
  for (const [x, z] of targets) assert.ok(Math.abs(x - 467) <= 576 && Math.abs(z - 545) <= 596, `цель внутри карты ${x},${z}`);
  const hall = P.pois.find((p) => p.type === 'cityhall');
  assert.ok(Math.hypot(hall.x - P.spawn.x, hall.z - P.spawn.z) > 30, 'мэрия заметно дальше спавна (подсказка «Войти» не висит на старте)');
  assert.ok(Math.hypot(P.jail.x - P.spawn.x, P.jail.z - P.spawn.z) > 100, 'тюрьма не на спавне (решётки не на точке появления)');
  assert.deepEqual({ x: P.jail.exit.x, z: P.jail.exit.z }, { x: P.spawn.x, z: P.spawn.z }, 'выход из тюрьмы — спавн');
  assert.ok(Math.hypot(P.arena.cx - P.spawn.x, P.arena.cz - P.spawn.z) > 100, 'арена не на спавне');
  // без полу-размеров — старое поведение под большую карту
  const P2 = ruPlaces(0, 0, (x, z) => ({ x, y: 0, z }));
  assert.ok(Math.abs(P2.pois.find((p) => p.type === 'miner').x) > 1500, 'по умолчанию смещения не режутся');
});
