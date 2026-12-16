import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverDir = path.resolve(__dirname, '../..');

const candidateEnvFiles = [
  path.join(serverDir, '.env.local'),
  path.join(serverDir, '.env'),
];

// Load server/.env.local (or fallback .env) regardless of current working directory;
// existing platform env vars (e.g. Vercel dashboard) are never overwritten.
for (const envPath of candidateEnvFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}
