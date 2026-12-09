import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3000;
const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['*'];

const app = createApp({ allowedOrigins });

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
