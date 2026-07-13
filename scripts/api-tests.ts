/**
 * RepoReader API route tests (in-process, no network/AI calls required).
 *
 * Exercises the Express routes directly by importing the app and listening on a
 * free port. AI-dependent endpoints are asserted to fail gracefully (no crash)
 * when no API key is configured.
 *
 * Run with:  npm run test   (also runs the security check)
 */
import type { AddressInfo } from 'node:net';

// Prevent server.ts from auto-starting its own listener when imported, and
// ensure a deterministic "no API key" state for the AI-dependent routes.
process.env.NODE_ENV = 'test';
delete process.env.GEMINI_API_KEY;
delete process.env.GITHUB_TOKEN;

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

async function main() {
  console.log('\x1b[1mRepoReader — API Route Tests\x1b[0m');
  const { app } = await import('../server');
  const httpServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => httpServer.on('listening', () => resolve()));
  const port = (httpServer.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // 1. List repos (empty)
    const listRes = await fetch(`${base}/api/repos`);
    const listData = await listRes.json();
    ok('GET /api/repos returns 200 + array', listRes.status === 200 && Array.isArray(listData));

    // 2. Security headers are set
    ok(
      'response sets X-Content-Type-Options: nosniff',
      listRes.headers.get('x-content-type-options') === 'nosniff',
    );
    ok('response sets X-Frame-Options: DENY', listRes.headers.get('x-frame-options') === 'DENY');

    // 3. Tree for unknown repo -> 404
    const tree404 = await fetch(`${base}/api/repos/does/notexist/tree`);
    ok('GET tree for unknown repo -> 404', tree404.status === 404);

    // 4. Import a local repo
    const importRes = await fetch(`${base}/api/repos/import-local`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'apitest',
        tree: [{ path: 'src/index.ts', type: 'blob' }],
        fileContents: [{ path: 'src/index.ts', content: 'console.log(1)' }],
      }),
    });
    const importData = await importRes.json();
    const repoId = importData.repo?.id;
    ok('POST /api/repos/import-local -> 200 + repo.id', importRes.status === 200 && Boolean(repoId));

    // 5. Import with missing fields -> 400
    const badImport = await fetch(`${base}/api/repos/import-local`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x' }), // missing tree
    });
    ok('POST import-local without tree -> 400', badImport.status === 400);

    // 6. Invalid GitHub URL -> 400
    const badGh = await fetch(`${base}/api/repos/import`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'not-a-url' }),
    });
    ok('POST /api/repos/import invalid url -> 400', badGh.status === 400);

    // 7. Tree + chat for the imported repo
    const treeRes = await fetch(`${base}/api/repos/${repoId}/tree`);
    const treeData = await treeRes.json();
    ok('GET /api/repos/:id/tree -> 200 + tree array', treeRes.status === 200 && Array.isArray(treeData.tree));

    const chatRes = await fetch(`${base}/api/repos/${repoId}/chat`);
    const chatData = await chatRes.json();
    ok('GET /api/repos/:id/chat -> 200 + array (greeting)', chatRes.status === 200 && Array.isArray(chatData));

    // 8. Analyze with invalid type -> 400
    const badAnalyze = await fetch(`${base}/api/repos/${repoId}/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'bogus' }),
    });
    ok('POST analyze invalid type -> 400', badAnalyze.status === 400);

    // 9. AI-dependent endpoints fail gracefully without a key (no crash)
    const summarizeRes = await fetch(`${base}/api/repos/${repoId}/summarize`, { method: 'POST' });
    ok('POST summarize without API key -> 4xx/5xx (graceful)', summarizeRes.status >= 400);

    const chatAi = await fetch(`${base}/api/repos/${repoId}/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'hello' }),
    });
    ok('POST chat without API key -> 4xx/5xx (graceful)', chatAi.status >= 400);

    // 10. Request body size limit (1mb) -> 413
    const huge = 'x'.repeat(2_000_000);
    const bigRes = await fetch(`${base}/api/repos/import-local`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'big', tree: [{ path: huge, type: 'blob' }] }),
    });
    ok('Oversized body -> 413 Payload Too Large', bigRes.status === 413);
  } finally {
    httpServer.close();
  }

  console.log(`\n\x1b[1mResult:\x1b[0m ${passed} passed, ${failures} failed`);
  if (failures > 0) process.exit(1);
  console.log('\x1b[32mAll API route tests passed.\x1b[0m');
  process.exit(0);
}

main().catch((e) => {
  console.error('API tests crashed:', e);
  process.exit(1);
});
