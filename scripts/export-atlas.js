import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToDatabase, closeDatabase } from '../src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultExportsDir = path.resolve(__dirname, '../../exports');

async function exportAtlasCollections() {
  const { db } = await connectToDatabase();
  try {
    await fs.mkdir(defaultExportsDir, { recursive: true });
    const collections = ['lesson', 'teacher', 'order'];
    const summary = {
      database: db.databaseName,
      exportedAt: new Date().toISOString(),
      counts: {},
    };

    for (const name of collections) {
      const docs = await db.collection(name).find({}).toArray();
      summary.counts[name] = docs.length;
      await fs.writeFile(
        path.join(defaultExportsDir, `${name}.json`),
        JSON.stringify(docs, null, 2) + '\n',
        'utf8'
      );
    }

    await fs.writeFile(
      path.join(defaultExportsDir, 'manifest.json'),
      JSON.stringify(summary, null, 2) + '\n',
      'utf8'
    );

    console.log('Exported Atlas collections to', defaultExportsDir, summary.counts);
  } finally {
    await closeDatabase();
  }
}

exportAtlasCollections().catch((error) => {
  console.error('Atlas export failed:', error.message);
  process.exitCode = 1;
});
