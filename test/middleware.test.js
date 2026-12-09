import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

async function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('GET /health returns 200 and CORS headers', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const body = await res.json();
    assert.equal(body.status, 'ok');
  } finally {
    server.close();
  }
});

test('GET /images serves existing SVG and returns 404 JSON for missing image', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const okRes = await fetch(`${baseUrl}/images/math.svg`);
    assert.equal(okRes.status, 200);
    const svgText = await okRes.text();
    assert.match(svgText, /<svg/);

    const missingRes = await fetch(`${baseUrl}/images/does-not-exist.svg`);
    assert.equal(missingRes.status, 404);
    const errBody = await missingRes.json();
    assert.equal(errBody.error, 'Image not found');
    assert.equal(errBody.requestedFile, 'does-not-exist.svg');
  } finally {
    server.close();
  }
});
