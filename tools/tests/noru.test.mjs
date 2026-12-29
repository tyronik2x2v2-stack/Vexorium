// Второго сервера «Русская зима» больше нет ни на сервере, ни на клиенте, ни в списке серверов.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('сервер: только основной мир /ws', () => {
  const server = read('../../server/server.js');
  assert.ok(server.includes("pathname !== '/ws'"), 'подключается только основной мир');
  for (const bad of ['/wsru', '/statusru', "ns: 'ru2'", "VX_WORLD === 'ru'", "W.id === 'ru'"])
    assert.ok(!server.includes(bad), `в сервере нет ${bad}`);
});

test('клиент и список серверов: без второго мира и вечной зимы', () => {
  for (const f of ['../../www/js/game.js', '../../www/js/net.js', '../../www/js/winter.js', '../../www/js/ping.js', '../../www/js/main.js']) {
    const src = read(f);
    assert.ok(!src.includes('ruWorld') && !src.includes('wsru') && !src.includes('statusru'), `${f} чист от второго мира`);
  }
  const servers = JSON.parse(read('../../www/servers.json'));
  assert.equal(servers.length, 1, 'в списке один сервер');
  assert.ok(servers[0].url.endsWith('/ws'), 'основной адрес /ws');
  const yaml = read('../../render.yaml');
  assert.ok(!yaml.includes('/wsru'), 'в blueprint подсказки про второй мир нет');
});
