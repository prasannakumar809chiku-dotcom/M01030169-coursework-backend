import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToDatabase, closeDatabase } from '../src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const seedPath = path.resolve(__dirname, '../data/seed.json');
  const raw = await fs.readFile(seedPath, 'utf8');
  const { teachers, lessons } = JSON.parse(raw);

  const { db } = await connectToDatabase();

  try {
    const teacherCollection = db.collection('teacher');
    const lessonCollection = db.collection('lesson');

    // Insert teachers idempotently by unique teacher code
    const teacherIdByCode = new Map();
    for (const teacher of teachers) {
      await teacherCollection.updateOne(
        { code: teacher.code },
        { $setOnInsert: teacher },
        { upsert: true }
      );
      const doc = await teacherCollection.findOne({ code: teacher.code });
      teacherIdByCode.set(teacher.code, doc._id.toString());
    }

    // Insert lessons idempotently by subject + location
    let insertedLessons = 0;
    for (const lesson of lessons) {
      const { teacherCode, ...lessonFields } = lesson;
      const teacherId = teacherIdByCode.get(teacherCode);
      const result = await lessonCollection.updateOne(
        { subject: lesson.subject, location: lesson.location },
        {
          $setOnInsert: {
            ...lessonFields,
            teacherId,
          },
        },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        insertedLessons += 1;
      }
    }

    const totalTeachers = await teacherCollection.countDocuments();
    const totalLessons = await lessonCollection.countDocuments();
    console.log(`Seed complete: ${totalTeachers} teachers, ${totalLessons} lessons (${insertedLessons} newly inserted).`);
  } finally {
    await closeDatabase();
  }
}

runSeed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
});
