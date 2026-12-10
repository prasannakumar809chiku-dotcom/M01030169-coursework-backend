import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('seed.json satisfies coursework requirements (10+ lessons, 5 initial spaces, valid teachers and images)', async () => {
  const seedRaw = await fs.readFile(path.resolve(__dirname, '../data/seed.json'), 'utf8');
  const { teachers, lessons } = JSON.parse(seedRaw);

  assert.ok(teachers.length >= 4, 'Should define at least 4 teachers');
  assert.ok(lessons.length >= 10, 'Should define at least 10 lessons');

  for (const teacher of teachers) {
    assert.equal(typeof teacher.firstName, 'string');
    assert.equal(typeof teacher.lastName, 'string');
  }

  const teacherCodes = new Set(teachers.map((t) => t.code));
  const imagesDir = path.resolve(__dirname, '../public/images');

  for (const lesson of lessons) {
    assert.equal(typeof lesson.subject, 'string');
    assert.equal(typeof lesson.location, 'string');
    assert.equal(typeof lesson.price, 'number');
    assert.equal(lesson.spaces, 5, `${lesson.subject} must start with 5 spaces`);
    assert.ok(teacherCodes.has(lesson.teacherCode), `${lesson.subject} must reference a valid teacherCode`);
    assert.equal(typeof lesson.ageGroup, 'string');
    assert.equal(typeof lesson.durationMinutes, 'number');
    assert.equal(typeof lesson.description, 'string');
    assert.ok(Array.isArray(lesson.learningOutcomes) && lesson.learningOutcomes.length >= 3);

    const imagePath = path.join(imagesDir, lesson.image);
    const stat = await fs.stat(imagePath);
    assert.ok(stat.isFile(), `Image ${lesson.image} must exist in public/images`);
  }
});
