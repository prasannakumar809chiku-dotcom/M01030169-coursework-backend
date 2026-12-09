import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { ObjectId } from 'mongodb';
import { createApp } from '../src/app.js';
import { createMockDb } from './mock-db.js';

async function startFullServer() {
  const teacherId = new ObjectId();
  const lessonId = new ObjectId();
  const db = createMockDb({
    teachers: [
      { _id: teacherId, code: 'T01', name: 'Priya Nair', specialty: 'STEM' },
    ],
    lessons: [
      { _id: lessonId, subject: 'Mathematics', location: 'Hendon', price: 25, spaces: 5, teacherId: teacherId.toString() },
    ],
  });
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}`, teacherId: teacherId.toString(), lessonId: lessonId.toString() };
}

test('POST /orders validates name/phone and GET /enrolment/:lessonid sums purchased spaces', async () => {
  const { server, baseUrl, lessonId } = await startFullServer();
  try {
    const badName = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Prasanna123', phone: '07123456789', items: [{ lessonId, quantity: 1 }] }),
    });
    assert.equal(badName.status, 400);

    const badPhone = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Prasanna Kumar', phone: '07123-abc', items: [{ lessonId, quantity: 1 }] }),
    });
    assert.equal(badPhone.status, 400);

    const okOrder = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Prasanna Kumar', phone: '07123456789', items: [{ lessonId, quantity: 2 }] }),
    });
    assert.equal(okOrder.status, 201);
    const saved = await okOrder.json();
    assert.equal(saved.phone, '07123456789');

    const enrolmentRes = await fetch(`${baseUrl}/enrolment/${lessonId}`);
    assert.equal(enrolmentRes.status, 200);
    const enrolment = await enrolmentRes.json();
    assert.equal(enrolment.purchasedSpaces, 2);
    assert.equal(enrolment.availableSpaces, 5);
  } finally {
    server.close();
  }
});

test('GET /teachers and GET /teachers/:id/lessons return teacher and taught lessons', async () => {
  const { server, baseUrl, teacherId } = await startFullServer();
  try {
    const listRes = await fetch(`${baseUrl}/teachers`);
    assert.equal(listRes.status, 200);
    const teachers = await listRes.json();
    assert.equal(teachers.length, 1);

    const detailRes = await fetch(`${baseUrl}/teachers/${teacherId}/lessons`);
    assert.equal(detailRes.status, 200);
    const detail = await detailRes.json();
    assert.equal(detail.teacher.name, 'Priya Nair');
    assert.equal(detail.lessons.length, 1);
    assert.equal(detail.lessons[0].subject, 'Mathematics');
  } finally {
    server.close();
  }
});
