import { getDb } from './_lib/firebase.mjs'

export default async () => {
  try {
    await getDb().collection('platformSettings').doc('facilities').get()
    return Response.json({ ok: true })
  } catch (error) {
    console.error('Health check failed:', error?.code ?? error?.message)
    return Response.json(
      { ok: false, problem: 'The server could not connect to Firebase. Check the FIREBASE_ADMIN_* values.' },
      { status: 500 },
    )
  }
}