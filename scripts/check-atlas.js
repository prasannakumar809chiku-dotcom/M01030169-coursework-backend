import { connectToDatabase, closeDatabase } from '../src/db.js';

async function checkAtlas() {
  const { db } = await connectToDatabase();
  try {
    const lessonCount = await db.collection('lesson').countDocuments();
    const teacherCount = await db.collection('teacher').countDocuments();
    const orderCount = await db.collection('order').countDocuments();
    console.log(`Atlas connected (${db.databaseName}): lesson=${lessonCount}, teacher=${teacherCount}, order=${orderCount}`);
  } finally {
    await closeDatabase();
  }
}

checkAtlas().catch((error) => {
  console.error('Atlas connection check failed:', error.message);
  process.exitCode = 1;
});
