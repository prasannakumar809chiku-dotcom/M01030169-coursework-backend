import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { ObjectId } from 'mongodb';
import { createApp } from '../src/app.js';
import { buildLessonFilter } from '../src/routes/lessons.js';
import { createMockDb } from './mock-db.js';

async function startLessonServer(lessons, teachers = []) {
  const db = createMockDb({ lessons, teachers });
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('buildLessonFilter builds text, numeric, and teacher filters cleanly', () => {
  assert.deepEqual(buildLessonFilter({}), {});
  const searchFilter = buildLessonFilter({ q: '25' });
  assert.equal(searchFilter.$or.length, 4);
  const combined = buildLessonFilter({ q: 'math', teacherId: 't1' });
  assert.equal(combined.$and.length, 2);
});

test('GET /lessons returns all lessons and supports ?q= across subject, location, price, spaces', async () => {
  const id1 = new ObjectId();
  const id2 = new ObjectId();
  const { server, baseUrl } = await startLessonServer([
    { _id: id1, subject: 'Mathematics', location: 'Hendon', price: 25, spaces: 5, teacherId: 't1' },
    { _id: id2, subject: 'Chess', location: 'Camden', price: 18, spaces: 4, teacherId: 't2' },
  ]);

  try {
    const allRes = await fetch(`${baseUrl}/lessons`);
    assert.equal(allRes.status, 200);
    assert.equal((await allRes.json()).length, 2);

    const byPriceRes = await fetch(`${baseUrl}/lessons?q=18`);
    const byPrice = await byPriceRes.json();
    assert.equal(byPrice.length, 1);
    assert.equal(byPrice[0].subject, 'Chess');

    const bySpacesRes = await fetch(`${baseUrl}/lessons?q=4`);
    const bySpaces = await bySpacesRes.json();
    assert.equal(bySpaces.length, 1);
    assert.equal(bySpaces[0].subject, 'Chess');

    const byTeacherRes = await fetch(`${baseUrl}/lessons?teacherId=t1`);
    const byTeacher = await byTeacherRes.json();
    assert.equal(byTeacher.length, 1);
    assert.equal(byTeacher[0].subject, 'Mathematics');
  } finally {
    server.close();
  }
});

test('PUT /lessons/:id updates spaces and rejects invalid payloads', async () => {
  const id1 = new ObjectId();
  const { server, baseUrl } = await startLessonServer([
    { _id: id1, subject: 'Mathematics', location: 'Hendon', price: 25, spaces: 5 },
  ]);

  try {
    const badIdRes = await fetch(`${baseUrl}/lessons/not-an-id`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spaces: 3 }),
    });
    assert.equal(badIdRes.status, 400);

    const negSpacesRes = await fetch(`${baseUrl}/lessons/${id1}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spaces: -1 }),
    });
    assert.equal(negSpacesRes.status, 400);

    const okRes = await fetch(`${baseUrl}/lessons/${id1}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spaces: 3, price: 27 }),
    });
    assert.equal(okRes.status, 200);
    const updated = await okRes.json();
    assert.equal(updated.spaces, 3);
    assert.equal(updated.price, 27);
  } finally {
    server.close();
  }
});

test('GET /lessons/:id returns lesson with teacher details and handles missing or invalid ids', async () => {
  const teacherId = new ObjectId();
  const lessonId = new ObjectId();
  const missingId = new ObjectId();

  const { server, baseUrl } = await startLessonServer(
    [{ _id: lessonId, subject: 'Mathematics', location: 'Hendon', price: 25, spaces: 5, teacherId: teacherId.toString() }],
    [{ _id: teacherId, name: 'Priya Nair', specialty: 'STEM' }]
  );

  try {
    const badRes = await fetch(`${baseUrl}/lessons/invalid-id`);
    assert.equal(badRes.status, 400);

    const missingRes = await fetch(`${baseUrl}/lessons/${missingId}`);
    assert.equal(missingRes.status, 404);

    const okRes = await fetch(`${baseUrl}/lessons/${lessonId}`);
    assert.equal(okRes.status, 200);
    const detail = await okRes.json();
    assert.equal(detail.subject, 'Mathematics');
    assert.equal(detail.teacher.name, 'Priya Nair');
  } finally {
    server.close();
  }
});
