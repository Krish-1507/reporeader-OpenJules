/**
 * RepoReader security check.
 *
 * 1. Unit-tests the SSRF guard (assertSafeUrl) against loopback / private /
 *    link-local / non-http schemes.
 * 2. Live-tests the running server: confirms a caller-supplied `x-ai-base-url`
 *    pointing at an internal address is BLOCKED, while a local provider
 *    (Ollama) is permitted to reach loopback.
 *
 * Run with:  npm run security
 */
import { assertSafeUrl } from '../src/lib/ssrf';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

// Prevent server.ts from auto-starting its own HTTP listener when imported.
process.env.NODE_ENV = 'test';

let failures = 0;
let passed = 0;

function ok(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } else {
    failures++;
    console.log(`  \x1b[31m✗ ${name}\x1b[0m`);
  }
}

async function unitTests() {
  console.log('\n\x1b[1m[Unit] assertSafeUrl guard\x1b[0m');

  const blocked = [
    'file:///etc/passwd',
    'gopher://127.0.0.1:6379',
    'http://',
    'not a url',
    'http://127.0.0.1',
    'http://localhost',
    'http://[::1]',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.5:8080/api',
    'http://192.168.1.1',
    'http://172.16.0.1',
    'http://172.31.255.255',
  ];

  for (const url of blocked) {
    let threw = false;
    try {
      await assertSafeUrl(url);
    } catch {
      threw = true;
    }
    ok(`blocks: ${url}`, threw);
  }

  // Loopback must be allowed ONLY when explicitly permitted (local providers).
  let loopbackBlockedByDefault = false;
  try {
    await assertSafeUrl('http://127.0.0.1:11434/v1');
  } catch {
    loopbackBlockedByDefault = true;
  }
  ok('loopback blocked by default', loopbackBlockedByDefault);

  let loopbackAllowedForLocal = true;
  try {
    await assertSafeUrl('http://127.0.0.1:11434/v1', { allowLoopback: true });
  } catch {
    loopbackAllowedForLocal = false;
  }
  ok('loopback allowed when allowLoopback=true', loopbackAllowedForLocal);
}

function startVictim(port: number): Promise<{ server: http.Server; wasHit: () => boolean; reset: () => void }> {
  let hit = false;
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      hit = true;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: 'pwned' } }] }));
    });
    server.listen(port, '127.0.0.1', () => resolve({ server, wasHit: () => hit, reset: () => { hit = false; } }));
  });
}

async function liveTests() {
  console.log('\n\x1b[1m[Live] SSRF protection on running server\x1b[0m');

  // Start the real Express app in-process on a free port (port 0).
  const { app } = await import('../server');
  const httpServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => httpServer.on('listening', () => resolve()));
  const appPort = (httpServer.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${appPort}`;

  const victimPort = appPort + 1;
  const victim = await startVictim(victimPort);

  try {
    // Import a local repo so the chat endpoint has something to act on.
    const importRes = await fetch(`${base}/api/repos/import-local`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'sectest', tree: [{ path: 'a.ts', type: 'blob' }], fileContents: [] }),
    });
    const importData = await importRes.json();
    const repoId = importData.repo?.id;
    ok('local repo imported for test', Boolean(repoId));

    // --- Attack: non-local provider pointing at internal loopback address ---
    victim.reset();
    const attackRes = await fetch(`${base}/api/repos/${repoId}/chat`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-ai-provider': 'openai',
        'x-ai-base-url': `http://127.0.0.1:${victimPort}`,
        'x-ai-api-key': 'dummy',
      },
      body: JSON.stringify({ message: 'hi' }),
    });
    const attackBody = await attackRes.json().catch(() => ({}));
    ok('SSRF attempt is rejected (500 + Blocked error)', attackRes.status === 500 && /block/i.test(attackBody.error || ''));
    ok('internal victim was NOT reached', victim.wasHit() === false);

    // --- Positive control: Ollama (local provider) may use loopback ---
    const ollamaRes = await fetch(`${base}/api/repos/${repoId}/chat`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-ai-provider': 'ollama',
        'x-ai-base-url': `http://127.0.0.1:${victimPort}`,
      },
      body: JSON.stringify({ message: 'hi' }),
    });
    // We only care that the request reached the victim (loopback permitted).
    ok('local provider (Ollama) is allowed to reach loopback', victim.wasHit() === true);
    void ollamaRes;
  } finally {
    victim.server.close();
    httpServer.close();
  }
}

async function main() {
  console.log('\x1b[1mRepoReader — Security Check\x1b[0m');
  await unitTests();
  await liveTests();

  console.log(`\n\x1b[1mResult:\x1b[0m ${passed} passed, ${failures} failed`);
  if (failures > 0) {
    process.exit(1);
  }
  console.log('\x1b[32mAll security checks passed.\x1b[0m');
  process.exit(0);
}

main().catch((e) => {
  console.error('Security check crashed:', e);
  process.exit(1);
});
