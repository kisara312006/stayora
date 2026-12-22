import { getAdminAuth, getDb } from './firebase.mjs'
import { HttpError, bearerToken } from './http.mjs'

// Works out who is calling from their Firebase login token. Nothing the browser
// says about identity is trusted.
export async function requireUser(request) {
  const token = bearerToken(request)
  if (!token) throw new HttpError(401, 'Please log in first.')

  let decoded
  try {
    decoded = await getAdminAuth().verifyIdToken(token)
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.')
  }

  const snapshot = await getDb().doc(`users/${decoded.uid}`).get()
  if (!snapshot.exists) throw new HttpError(403, 'Finish setting up your profile first.')

  const profile = snapshot.data()
  if (profile.suspended) throw new HttpError(403, 'Your account is suspended.')

  return { uid: decoded.uid, profile }
}