import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore'

// Starts the Firebase Admin SDK once, using values kept in server-side environment variables.
function adminApp() {
  if (getApps().length > 0) return getApps()[0]

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase admin credentials are not configured.')
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
}

export const getDb = () => getFirestore(adminApp())
export const getAdminAuth = () => getAuth(adminApp())
export { FieldValue, Timestamp }