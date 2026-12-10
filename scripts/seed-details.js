import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToDatabase, closeDatabase } from '../src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Adds descriptive fields (ageGroup, durationMinutes, description, learningOutcomes)
 * to existing lessons and ensures teacher firstName/lastName/lessonIds are stored in Atlas
 * without modifying available lesson spaces.
 */
async function seedLessonDetails() {
  const seedPath = path.resolve(__dirname, '../data/seed.json');
  const raw = await fs.readFile(seedPath, 'utf8');
  const { teachers, lessons } = JSON.parse(raw);

  const { db } = await connectToDatabase();
  try {
    const teacherCollection = db.collection('teacher');
    const lessonCollection = db.collection('lesson');
    let updatedLessons = 0;
    let updatedTeachers = 0;

    for (const lesson of lessons) {
      const result = await lessonCollection.updateOne(
        { subject: lesson.subject, location: lesson.location },
        {
          $set: {
            ageGroup: lesson.ageGroup,
            durationMinutes: lesson.durationMinutes,
            description: lesson.description,
            learningOutcomes: lesson.learningOutcomes,
          },
        }
      );
      if (result.modifiedCount > 0) {
        updatedLessons += 1;
      }
    }

    for (const teacher of teachers) {
      const teacherDoc = await teacherCollection.findOne({ code: teacher.code });
      if (!teacherDoc) continue;

      const taught = await lessonCollection
        .find({ teacherId: teacherDoc._id.toString() })
        .toArray();
      const lessonIds = taught.map((item) => item._id.toString());

      const result = await teacherCollection.updateOne(
        { _id: teacherDoc._id },
        {
          $set: {
            firstName: teacher.firstName,
            lastName: teacher.lastName,
            lessonIds,
          },
        }
      );
      if (result.modifiedCount > 0) {
        updatedTeachers += 1;
      }
    }

    console.log(`Updated ${updatedLessons} lesson(s) and ${updatedTeachers} teacher(s) without altering spaces.`);
  } finally {
    await closeDatabase();
  }
}

seedLessonDetails().catch((error) => {
  console.error('Detail seed failed:', error.message);
  process.exitCode = 1;
});
