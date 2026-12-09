import { createApp } from './app.js';
import { connectToDatabase } from './db.js';

const port = Number(process.env.PORT) || 3000;
const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['*'];

async function startServer() {
  const { db } = await connectToDatabase();
  const app = createApp({ allowedOrigins, db });

  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
