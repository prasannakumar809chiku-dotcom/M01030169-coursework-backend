import { MongoClient } from 'mongodb';

let cachedClient = null;
let cachedDb = null;

/**
 * Connects to MongoDB Atlas using the official native MongoDB Node.js driver.
 * Reuses the existing client connection across requests.
 */
export async function connectToDatabase(uri = process.env.MONGODB_URI, dbName = process.env.DATABASE_NAME || 'afterschool_m01030169') {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to backend/.env or Render environment variables.');
  }

  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();

    const db = client.db(dbName);
    await db.command({ ping: 1 });

    cachedClient = client;
    cachedDb = db;

    return { client, db };
  } catch (error) {
    await client.close().catch(() => {});
    throw new Error(
      `Atlas connection failed (${error.message}). Check MONGODB_URI and MongoDB Atlas Network Access IP allowlist.`
    );
  }
}

export async function closeDatabase() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
  }
}
