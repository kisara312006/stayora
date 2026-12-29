import { requireUser } from './_lib/auth.mjs'
import { HttpError, json, readJson } from './_lib/http.mjs'
import * as service from './_lib/reservations.mjs'

// Each action receives the verified user and the JSON body.
const actions = {
  request: (user, body) => service.requestReservation(user, body.listingId),
  accept: (user, body) => service.acceptReservation(user, body.reservationId),
  reject: (user, body) => service.rejectReservation(user, body.reservationId),
  cancel: (user, body) => service.cancelReservation(user, body.reservationId),
  complete: (user, body) => service.completeReservation(user, body.reservationId),
  deactivate: (user, body) => service.deactivateListing(user, body.listingId),
  reactivate: (user, body) => service.reactivateListing(user, body.listingId),
  relist: (user, body) => service.relistListing(user, body.listingId),
}

export default async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    const body = await readJson(request)
    const handler = Object.hasOwn(actions, body.action) ? actions[body.action] : null
    if (!handler) throw new HttpError(400, 'Unknown action.')

    const user = await requireUser(request)
    const result = await handler(user, body)
    return json({ ok: true, ...(result ?? {}) })
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status)
    // Log the error code only, never personal data.
    console.error('Reservation function failed:', error?.code ?? error?.message)
    return json({ error: 'Something went wrong on our side. Please try again.' }, 500)
  }
}