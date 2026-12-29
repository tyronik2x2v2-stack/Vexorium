// Один основной мир: /ws работает, второго мира «Русская зима» больше нет —
// путь /wsru отклоняется, /statusru отвечает 404, хранилища ru2 не создаётся.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';

const canRun = typeof WebSocket === 'function' && existsSync(new URL('../../server/node_modules/ws/package.json', import.meta.url));
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitStatus(port, path, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(`http://127.0.0.1:${port}${path}`); if (r.ok) return await r.json(); } catch {}
    await sleep(200);
  }
  return null;
}

test('один мир: /ws работает, второго мира нет', { skip: !canRun && 'нужны server/node_modules и глобальный WebSocket' }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'vxmv-'));
  const port = await freePort();
  const srv = spawn(process.execPath, ['server/server.js'], {
    cwd: new URL('../..', import.meta.url).pathname,
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), DATABASE_URL: '', VX_WORLD: '', VX_NS: '' },
    stdio: 'ignore',
  });
  t.after(() => { try { srv.kill('SIGKILL'); } catch {} });
  const main = await waitStatus(port, '/status');
  assert.ok(main, 'сервер не поднялся');
  assert.equal(main.ru, undefined, 'флага второго мира в статусе больше нет');
  const gone = await fetch(`http://127.0.0.1:${port}/statusru`);
  assert.equal(gone.status, 404, 'старого статуса второго мира больше нет');

  const reg = (path) => new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    let done = false;
    const fin = (v) => { if (!done) { done = true; resolve(v); } };
    ws.onopen = () => ws.send(JSON.stringify({ t: 'auth', mode: 'reg', name: 'Test_Multiverse', pass: 'test1234', v: '99.0.0' }));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') fin({ ok: true, ru: m.ru, ws });
      if (m.t === 'authfail') fin({ ok: false, err: m.error, ws });
    };
    ws.onerror = () => fin({ ok: false, err: 'ws error', ws });
    ws.onclose = () => fin({ ok: false, err: 'closed', ws });
    setTimeout(() => fin({ ok: false, err: 'timeout', ws }), 5000);
  });

  const a = await reg('/ws');
  assert.equal(a.ok, true, `регистрация в основном мире: ${a.err}`);
  assert.equal(a.ru, undefined, 'welcome без флага второго мира');
  const b = await reg('/wsru');
  assert.equal(b.ok, false, 'подключение ко второму миру отклоняется');
  a.ws.close();
  await sleep(400);
  srv.kill('SIGTERM');
  await sleep(1500); // обработчик SIGTERM в сторах успевает сбросить файлы

  const mfile = JSON.parse(readFileSync(join(dir, 'db.json'), 'utf8'));
  assert.deepEqual(Object.keys(mfile.accounts), ['test_multiverse']);
  assert.equal(existsSync(join(dir, 'db-ru2.json')), false, 'хранилища второго мира не создаётся');
});
