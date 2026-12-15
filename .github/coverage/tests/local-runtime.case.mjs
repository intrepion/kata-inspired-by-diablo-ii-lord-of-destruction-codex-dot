import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';

const exec = promisify(execFile);

test('the local launcher and server handle startup, reuse and loopback requests', { timeout: 12000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cinderwake-local-'));
  let reserved;
  let pid;
  let port;
  const launch = () => exec(process.execPath, ['scripts/launch.mjs'], {
    cwd: dir,
    env: { ...process.env, PORT: String(port) },
    timeout: 6000,
  });

  try {
    await fs.symlink(fileURLToPath(new URL('../../../scripts', import.meta.url)), path.join(dir, 'scripts'), 'dir');
    await fs.mkdir(path.join(dir, 'dist'));
    reserved = http.createServer((_req, res) => res.end('unrelated'));
    reserved.listen(0, '127.0.0.1');
    await once(reserved, 'listening');
    port = reserved.address().port;

    await assert.rejects(launch(), /Run npm run build first/);
    await fs.writeFile(path.join(dir, 'dist/index.html'), '<!doctype html><title>Local fixture</title>');
    await fs.writeFile(path.join(dir, 'dist/example.bin'), 'fixture');
    await assert.rejects(launch(), /occupied; no server was changed/);
    await assert.rejects(exec(process.execPath, ['scripts/serve.mjs'], {
      cwd: dir,
      env: { ...process.env, PORT: String(port) },
      timeout: 3000,
    }), error=>error.code===1&&/EADDRINUSE/.test(error.stderr));
    await fs.mkdir(path.join(dir, 'dist/assets'));
    await new Promise((resolve, reject) => reserved.close(error => error ? reject(error) : resolve()));
    reserved = undefined;

    const started = await launch();
    const receipt = JSON.parse(await fs.readFile(path.join(dir, '.play/server.json'), 'utf8'));
    assert.equal(receipt.cwd, dir);
    assert.equal(receipt.port, port);
    assert.ok(Number.isSafeInteger(receipt.pid) && receipt.pid > 1);
    pid = receipt.pid;
    assert.match(started.stdout, /Detached session server/);
    assert.match((await launch()).stdout, /Already running/);

    const request = (pathname, method = 'GET') => fetch(`http://127.0.0.1:${port}${pathname}`, {
      method, signal: AbortSignal.timeout(1500),
    });
    const root = await request('/');
    assert.equal(root.status, 200);
    assert.equal(root.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.match(await root.text(), /Local fixture/);
    const binary = await request('/example.bin');
    assert.equal(binary.headers.get('content-type'), 'application/octet-stream');
    assert.equal(await binary.text(), 'fixture');
    const missing = await request('/missing');
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), 'Not found');
    assert.equal((await request('/assets/')).status, 404, 'directories are not browsed');
    assert.equal((await request('/', 'HEAD')).status, 200);
  } finally {
    if (reserved?.listening) await new Promise(resolve => reserved.close(resolve));
    // A startup timeout can still create a child; the unique fixture receipt identifies it.
    if (!pid) {
      try {
        const receipt = JSON.parse(await fs.readFile(path.join(dir, '.play/server.json'), 'utf8'));
        if (receipt.cwd === dir && receipt.port === port && Number.isSafeInteger(receipt.pid) && receipt.pid > 1) pid = receipt.pid;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    if (pid) {
      try { process.kill(pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
      if (process.env.KATA_COVERAGE_RUN) {
        for (let i = 0; i < 50; i++) {
          try { await fs.access(path.join(process.env.KATA_COVERAGE_RUN, `${pid}.json`)); break; }
          catch (error) { if (error.code !== 'ENOENT') throw error; if (i === 49) throw Error('Local server did not write coverage'); }
          await delay(20);
        }
      }
    }
    await fs.rm(dir, { recursive: true, force: true });
  }
});
