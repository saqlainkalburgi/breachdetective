import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3001;

function startServer() {
  // Connect to MongoDB in parallel so Express binds port 3001 immediately (prevents Vite proxy ECONNREFUSED on startup)
  const dbReady = connectDatabase();
  const app = createApp({ waitForDb: () => dbReady });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BreachDetective] Express API server listening on http://localhost:${PORT}`);
  });
}

startServer();
