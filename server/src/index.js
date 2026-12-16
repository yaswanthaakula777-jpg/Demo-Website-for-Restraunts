import './config/env.js';
import app, { ensureDatabaseReady } from './app.js';

const PORT = Number(process.env.PORT) || 5001;

ensureDatabaseReady()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Aurum Bistro MongoDB API listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start MongoDB backend server:', err);
    process.exit(1);
  });
