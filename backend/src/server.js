import 'dotenv/config';
import { initFirebase } from './config/firebase.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

try {
  const { db, auth } = initFirebase();
  const app = createApp({ db, auth, frontendUrl: FRONTEND_URL });

  app.listen(PORT, () => {
    console.log(`LITTLE STEPS backend API listening on http://localhost:${PORT}`);
  });
} catch (err) {
  console.error('Failed to start LITTLE STEPS backend:', err.message);
  process.exit(1);
}
