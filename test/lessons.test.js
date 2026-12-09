import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { ObjectId } from 'mongodb';
import { createApp } from '../src/app.js';
import { buildLessonFilter } from '../src/routes/lessons.js';

function createMockDb(initialLessons) {
  const docs = initialLessons.map((item) => ({ ...item }));

  function matches(doc, filter) {
    if (!filter || Object.keys(filter).length === 0) return true;
    if (filter.$and) return filter.$and.every((sub) => matches(doc, sub));
    if (filter.$or) return filter.$or.some((sub) => matches(doc, sub));
    return Object.entries(filter).every(([key, value]) => {
      if (value instanceof RegExp) return value.test(String(doc[key] ?? ''));
      if (value instanceof ObjectId) return String(doc[key]) === String(value);
      return doc[key] === value;
    });
  }

  return {
    async command() {
      return { ok: 1 };
    },
    collection(name) {
      if (name !== 'lesson') throw new Error(`Unexpected collection: ${name}`);
      return {
        find(filter = {}) {
          return {
            async toArray() {
              return docs.filter((doc) => matches(doc, filter));
            },
          };
        },
        async findOneAndUpdate(filter, update) {
          const target = docs.find((doc) => matches(doc, filter));
          if (!target) return null;
          if (update.$set) Object.assign(target, update.$set);
          return { ...target };
        },
      };
    },
  };
}

async function startLessonServer(initialLessons) {
  const db = createMockDb(initialLessons);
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

test('GET /lessons returns all lessons and supports ?q= search', async () => {
  const id1 = new ObjectId();
  const id2 = new ObjectId();
  const { server, baseUrl } = await startLessonServer([
    { _id: id1, subject: 'Mathematics', location: 'Hendon', price: 25, spaces: 5, teacherId: 't1' },
    { _id: id2, subject: 'Chess', location: 'Camden', price: 18, spaces: 4, teacherId: 't2' },
  ]);

  try {
    const allRes = await fetch(`${baseUrl}/lessons`);
    assert.equal(allRes.status, 200);
    const all = await allRes.json();
    assert.equal(all.length, 2);

    const searchRes = await fetch(`${baseUrl}/lessons?q=18`);
    assert.equal(searchRes.status, 200);
    const filtered = await searchRes.json();
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].subject, 'Chess');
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
