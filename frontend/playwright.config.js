import { defineConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// E2E runs against an isolated `jobtrack-e2e` database on the same MongoDB
// cluster. The URI is derived from backend/.env at runtime — credentials are
// never written to source files. dotenv does not override existing env vars,
// so passing MONGO_URI here takes precedence over backend/.env.
const backendEnvPath = fileURLToPath(new URL('../backend/.env', import.meta.url));
let e2eMongoUri;
try {
  const match = readFileSync(backendEnvPath, 'utf8').match(/^MONGO_URI=(.+)$/m);
  if (match) {
    // Rewrite the database name (last path segment) to jobtrack-e2e
    e2eMongoUri = match[1].trim().replace(/\/([^/?]+)(\?|$)/, '/jobtrack-e2e$2');
  }
} catch {
  // No backend/.env — backend will start without MongoDB and E2E will fail.
}

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: 0,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: '../frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 30000,
    },
    {
      command: 'npm start',
      cwd: '../backend',
      url: 'http://localhost:5000/api/health',
      // Never reuse an already-running backend — it may point at the
      // production database. Playwright must start its own test-DB backend.
      reuseExistingServer: false,
      timeout: 30000,
      env: e2eMongoUri ? { ...process.env, MONGO_URI: e2eMongoUri } : process.env,
    },
  ],
});
