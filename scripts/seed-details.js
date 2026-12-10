import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToDatabase, closeDatabase } from '../src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Adds descriptive fields (ageGroup, durationMinutes, description, learningOutcomes)
 * to existing lessons in Atlas without modifying available spaces.
 */
async function seedLessonDetails() {
  const seedPath = path.resolve(__dirname, '../data/seed.json');
  const raw = await fs.readFile(seedPath, 'utf8');
  const { lessons } = JSON.parse(raw);

  const { db } = await connectToDatabase();
  try {
    const lessonCollection = db.collection('lesson');
    let updatedCount = 0;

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
        updatedCount += 1;
      }
    }

    console.log(`Updated lesson detail fields for ${updatedCount} lesson(s) without altering spaces.`);
  } finally {
    await closeDatabase();
  }
}

seedLessonDetails().catch((error) => {
  console.error('Detail seed failed:', error.message);
  process.exitCode = 1;
});
