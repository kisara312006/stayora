import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { auth, db } from '../config/firebase'

const ENDPOINT = '/.netlify/functions/reservations'

// Sends an action to the server together with the person's login token.
async function callServer(action, payload = {}) {
  const user = auth?.currentUser
  if (!user) throw new Error('Please log in first.')
  const token = await user.getIdToken()

  let response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, ...payload }),
    })
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    /* the reply was not JSON */
  }

  if (!data) {
    throw new Error(
      'The reservation service is not running. Start the site with "netlify dev" instead of "npm run dev".',
    )
  }
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}

export const requestReservation = (listingId) => callServer('request', { listingId })
export const acceptReservation = (reservationId) => callServer('accept', { reservationId })
export const rejectReservation = (reservationId) => callServer('reject', { reservationId })
export const cancelReservation = (reservationId) => callServer('cancel', { reservationId })
export const completeReservation = (reservationId) => callServer('complete', { reservationId })
export const deactivateListing = (listingId) => callServer('deactivate', { listingId })
export const reactivateListing = (listingId) => callServer('reactivate', { listingId })
export const relistListing = (listingId) => callServer('relist', { listingId })

// Live list of a person's reservations. "field" is finderId or ownerId.
export function subscribeReservations(field, uid, onData, onError) {
  if (!db) throw new Error('Firebase is not configured.')
  const reservationsQuery = query(
    collection(db, 'reservations'),
    where(field, '==', uid),
    orderBy('requestedAt', 'desc'),
  )
  return onSnapshot(
    reservationsQuery,
    (snapshot) => onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  )
}