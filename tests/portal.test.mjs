import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import next from 'next';
let app;
before(async () => {
  app = next({
    dev: false,
    hostname: 'localhost',
    port: 3000
  });
  await app.prepare();
});
after(async () => {
  await app.close();
});
// Drive the production handler, including proxy and route parsing, without binding a port.
async function request(path, method = 'GET', body, cookie, origin) {
  const chunks = [];
  const socket = new Duplex({
    read() {},
    write(chunk, encoding, done) {
      chunks.push(Buffer.from(chunk));
      done();
    }
  });
  const req = new IncomingMessage(socket);
  Object.assign(req, {
    method,
    url: path,
    headers: {
      host: 'localhost',
      ...(origin?{origin}:{}),
      ...(cookie ? {
        cookie
      } : {}),
      ...(body ? {
        'content-type': 'application/json',
        'content-length': String(Buffer.byteLength(body))
      } : {})
    }
  });
  if (body) req.push(Buffer.from(body));
  req.push(null);
  const res = new ServerResponse(req);
  res.assignSocket(socket);
  await app.getRequestHandler()(req, res);
  return {
    status: res.statusCode,
    headers: res.getHeaders(),
    raw: Buffer.concat(chunks).toString()
  };
}
for (const [path, title] of [['/', 'Your campus'], ['/login', 'Email address'], ['/forgot', 'Email address'], ['/signup', 'Create student account'], ['/complaints', 'Track a report'], ['/privacy', 'Privacy'], ['/terms', 'Terms of use'], ['/cookies', 'Cookies']]) {
  test('public page ' + path, async () => {
    const r = await request(path);
    assert.equal(r.status, 200);
    assert.ok(r.raw.includes(title));
  });
}
for (const path of ['/reset', '/home', '/dashboard', '/notes', '/papers', '/events', '/timetable', '/profile', '/complaints/admin']) {
  test('anonymous session redirected from ' + path, async () => {
    const r = await request(path, 'GET', undefined, 'smartcampus_demo_user=legacy');
    assert.equal(r.status, 307);
    assert.match(r.headers.location, /\/login$/);
  });
}
for (const [path, method, body, status] of [['/api/chat', 'POST', '{', 400], ['/api/chat', 'POST', '{"messages":[{"role":"user","content":"classes"}]}', 401], ['/api/notes', 'GET', null, 401], ['/api/resources/uploads', 'POST', '{}', 401], ['/api/complaints', 'POST', '{}', 400], ['/api/complaints/status', 'POST', '{"token":"invalid"}', 400], ['/api/admin/complaints/123', 'PATCH', '{}', 401], ['/api/resources/cleanup', 'GET', null, 401]]) {
  test(method + ' ' + path + ' returns ' + status, async () => assert.equal((await request(path, method, body)).status, status));
}

test('cross-origin write is denied before reading the request',async()=>assert.equal((await request('/api/complaints','POST','{}',undefined,'https://elsewhere.invalid')).status,403));

test('recovery callback without a code rejects the link', async () => {
  const response = await request('/auth/confirm?flow=recovery');
  assert.equal(response.status, 400);
  assert.match(response.raw, /invalid or expired/);
});

test('signed-out document citation requires login', async () => {
  const response = await request('/api/documents/00000000-0000-0000-0000-000000000001');
  assert.equal(response.status, 401);
  assert.equal(response.headers.location, undefined);
});
