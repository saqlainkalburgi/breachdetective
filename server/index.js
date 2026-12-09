import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3001;

async function startServer() {
  await connectDatabase();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[BreachDetective] Express API server listening on http://localhost:${PORT}`);
  });
}

startServer();
