// Adds the Firebase Admin credentials the Netlify Functions need to your local .env file.
//   node scripts/addAdminEnv.mjs
// It reads scripts/serviceAccountKey.json. Nothing is printed or committed.
import { appendFileSync, existsSync, readFileSync } from 'node:fs'

let key
try {
  key = JSON.parse(readFileSync(new URL('./serviceAccountKey.json', import.meta.url), 'utf8'))
} catch {
  console.error('Could not read scripts/serviceAccountKey.json.')
  process.exit(1)
}

if (!key.project_id.includes('dev')) {
  console.error('This does not look like the dev project key. Stopping.')
  process.exit(1)
}

const envPath = new URL('../.env', import.meta.url)
const current = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
if (current.includes('FIREBASE_ADMIN_PROJECT_ID')) {
  console.log('The admin values are already in .env. Nothing changed.')
  process.exit(0)
}

const lines = [
  '',
  '# Server-only values for Netlify Functions. Never prefix these with VITE_.',
  `FIREBASE_ADMIN_PROJECT_ID=${key.project_id}`,
  `FIREBASE_ADMIN_CLIENT_EMAIL=${key.client_email}`,
  `FIREBASE_ADMIN_PRIVATE_KEY=${JSON.stringify(key.private_key)}`,
  '',
]
appendFileSync(envPath, lines.join('\n'))
console.log('Added the three FIREBASE_ADMIN_* values to .env.')