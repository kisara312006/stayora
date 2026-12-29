import { FieldValue, Timestamp, getDb } from './firebase.mjs'
import { HttpError } from './http.mjs'

// The hold lasts 72 hours. RESERVATION_HOURS exists ONLY so you can shorten it while testing.
const configuredHours = Number(process.env.RESERVATION_HOURS)
export const HOLD_HOURS = configuredHours > 0 ? configuredHours : 72
const HOLD_MS = HOLD_HOURS * 60 * 60 * 1000

const MAX_OPEN_REQUESTS = 5
const OPEN = ['pending', 'accepted']

const availabilityOf = (listing) => listing.availabilityStatus ?? 'available'
const isPublic = (listing) => listing.status === 'published' && !listing.isPaused

function cleanId(value, label) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new HttpError(400, `Missing or invalid ${label}.`)
  }
  return value
}

// Writes an in-app notification as part of the same transaction as the change.
function notify(tx, db, userId, note) {
  tx.set(db.collection('notifications').doc(), {
    userId,
    type: note.type,
    title: note.title,
    body: note.body,
    link: note.link,
    reservationId: note.reservationId ?? null,
    listingId: note.listingId ?? null,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
}

async function loadReservation(tx, db, id) {
  const ref = db.doc(`reservations/${cleanId(id, 'reservation')}`)
  const snapshot = await tx.get(ref)
  if (!snapshot.exists) throw new HttpError(404, 'This reservation could not be found.')
  return { ref, data: snapshot.data() }
}

const listingRefOf = (db, id) => db.doc(`accommodations/${id}`)

function releaseFields() {
  return {
    availabilityStatus: 'available',
    activeReservationId: null,
    availabilityUpdatedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }
}

// ---------------------------------------------------------------- finder

export async function requestReservation({ uid, profile }, listingId) {
  cleanId(listingId, 'listing')
  const db = getDb()

  // A person may have at most a few open requests at once (spam protection).
  const mine = await db.collection('reservations').where('finderId', '==', uid).get()
  const openCount = mine.docs.filter((d) => OPEN.includes(d.data().status)).length
  if (openCount >= MAX_OPEN_REQUESTS) {
    throw new HttpError(
      429,
      `You already have ${MAX_OPEN_REQUESTS} open reservations. Cancel one before requesting another.`,
    )
  }

  const listingRef = listingRefOf(db, listingId)
  const reservationRef = db.collection('reservations').doc()
  const sameFinder = db
    .collection('reservations')
    .where('listingId', '==', listingId)
    .where('finderId', '==', uid)

  await db.runTransaction(async (tx) => {
    const [listingSnap, existing] = await Promise.all([tx.get(listingRef), tx.get(sameFinder)])

    if (!listingSnap.exists) throw new HttpError(404, 'This listing does not exist.')
    const listing = listingSnap.data()

    if (listing.isDemo) throw new HttpError(400, 'Demo listings cannot be reserved.')
    if (!isPublic(listing)) throw new HttpError(409, 'This listing is not available right now.')
    if (listing.ownerId === uid) throw new HttpError(400, 'You cannot reserve your own listing.')

    const availability = availabilityOf(listing)
    if (availability === 'reserved') {
      throw new HttpError(409, 'This listing has already been reserved by someone else.')
    }
    if (availability !== 'available') {
      throw new HttpError(409, 'This listing is no longer available.')
    }
    if ((listing.availableRooms ?? 0) <= 0) {
      throw new HttpError(409, 'This listing has no rooms available right now.')
    }
    if (existing.docs.some((d) => OPEN.includes(d.data().status))) {
      throw new HttpError(409, 'You already have an active request for this listing.')
    }

    const now = Timestamp.now()
    tx.set(reservationRef, {
      listingId,
      listingTitle: listing.title,
      listingArea: [listing.area, listing.city].filter(Boolean).join(', '),
      finderId: uid,
      finderName: profile.displayName,
      finderContact: { email: profile.email ?? null, phone: profile.phone ?? null },
      ownerId: listing.ownerId,
      ownerName: listing.ownerDisplayName ?? 'the owner',
      ownerContact: null, // shared with the finder only after the owner accepts
      status: 'pending',
      closedReason: null,
      requestedAt: now,
      respondedAt: null,
      acceptedAt: null,
      expiresAt: null,
      cancelledAt: null,
      completedAt: null,
      updatedAt: now,
    })

    notify(tx, db, listing.ownerId, {
      type: 'reservation_requested',
      title: 'New reservation request',
      body: `${profile.displayName} asked to reserve “${listing.title}” for a viewing.`,
      link: '/owner',
      reservationId: reservationRef.id,
      listingId,
    })
  })

  return { id: reservationRef.id }
}

// ---------------------------------------------------------------- owner

export async function acceptReservation({ uid, profile }, reservationId) {
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const { ref, data: reservation } = await loadReservation(tx, db, reservationId)
    if (reservation.ownerId !== uid) {
      throw new HttpError(403, 'You can only manage reservations for your own listings.')
    }
    if (reservation.status !== 'pending') {
      throw new HttpError(409, 'This request is no longer pending.')
    }

    const listingRef = listingRefOf(db, reservation.listingId)
    const listingSnap = await tx.get(listingRef)
    if (!listingSnap.exists) throw new HttpError(404, 'This listing no longer exists.')
    const listing = listingSnap.data()

    if (listing.ownerId !== uid) throw new HttpError(403, 'This is not your listing.')
    if (!isPublic(listing)) {
      throw new HttpError(409, 'This listing is not live, so the request cannot be accepted.')
    }
    const availability = availabilityOf(listing)
    if (availability === 'reserved') {
      throw new HttpError(409, 'This listing has already been reserved for another visitor.')
    }
    if (availability !== 'available') {
      throw new HttpError(409, 'This listing has already been rented.')
    }

    const nowMs = Date.now()
    const accepted = Timestamp.fromMillis(nowMs)
    const expires = Timestamp.fromMillis(nowMs + HOLD_MS)

    tx.update(ref, {
      status: 'accepted',
      respondedAt: accepted,
      acceptedAt: accepted,
      expiresAt: expires,
      ownerContact: { email: profile.email ?? null, phone: profile.phone ?? null },
      updatedAt: accepted,
    })
    tx.update(listingRef, {
      availabilityStatus: 'reserved',
      activeReservationId: ref.id,
      availabilityUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    notify(tx, db, reservation.finderId, {
      type: 'reservation_accepted',
      title: 'Reservation accepted',
      body: `Your reservation for “${reservation.listingTitle}” was accepted. Contact the owner to arrange your visit.`,
      link: '/reservations',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })
  })
}

export async function rejectReservation({ uid }, reservationId) {
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const { ref, data: reservation } = await loadReservation(tx, db, reservationId)
    if (reservation.ownerId !== uid) {
      throw new HttpError(403, 'You can only manage reservations for your own listings.')
    }
    if (reservation.status !== 'pending') {
      throw new HttpError(409, 'This request is no longer pending.')
    }
    const now = Timestamp.now()
    tx.update(ref, { status: 'rejected', closedReason: 'owner_rejected', respondedAt: now, updatedAt: now })
    notify(tx, db, reservation.finderId, {
      type: 'reservation_rejected',
      title: 'Request not accepted',
      body: `The owner could not accept your request for “${reservation.listingTitle}”.`,
      link: '/reservations',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })
  })
}

export async function completeReservation({ uid }, reservationId) {
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const { ref, data: reservation } = await loadReservation(tx, db, reservationId)
    if (reservation.ownerId !== uid) {
      throw new HttpError(403, 'You can only manage reservations for your own listings.')
    }
    if (reservation.status !== 'accepted') {
      throw new HttpError(409, 'Only an accepted reservation can be marked as rented.')
    }
    if ((reservation.expiresAt?.toMillis?.() ?? 0) <= Date.now()) {
      throw new HttpError(409, 'This reservation has expired. The listing will be released shortly.')
    }

    const listingRef = listingRefOf(db, reservation.listingId)
    const [listingSnap, siblings] = await Promise.all([
      tx.get(listingRef),
      tx.get(db.collection('reservations').where('listingId', '==', reservation.listingId)),
    ])
    if (!listingSnap.exists) throw new HttpError(404, 'This listing no longer exists.')
    const listing = listingSnap.data()
    if (listing.ownerId !== uid) throw new HttpError(403, 'This is not your listing.')
    if (availabilityOf(listing) !== 'reserved' || listing.activeReservationId !== ref.id) {
      throw new HttpError(409, 'This listing is not reserved by this reservation.')
    }

    const now = Timestamp.now()
    tx.update(ref, { status: 'completed', completedAt: now, updatedAt: now })
    tx.update(listingRef, {
      availabilityStatus: 'rented',
      activeReservationId: null,
      availableRooms: 0,
      availabilityUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    notify(tx, db, reservation.finderId, {
      type: 'listing_rented',
      title: 'Accommodation no longer available',
      body: `“${reservation.listingTitle}” has been marked as rented and is no longer available.`,
      link: '/reservations',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })

    // Anyone still waiting for this listing is told it is gone.
    siblings.docs
      .filter((d) => d.id !== ref.id && d.data().status === 'pending')
      .forEach((d) => {
        tx.update(d.ref, {
          status: 'rejected',
          closedReason: 'listing_rented',
          respondedAt: now,
          updatedAt: now,
        })
        notify(tx, db, d.data().finderId, {
          type: 'listing_rented',
          title: 'Accommodation no longer available',
          body: `“${reservation.listingTitle}” has been rented, so your request was closed.`,
          link: '/reservations',
          reservationId: d.id,
          listingId: reservation.listingId,
        })
      })
  })
}

// ---------------------------------------------------------------- either side

export async function cancelReservation({ uid }, reservationId) {
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const { ref, data: reservation } = await loadReservation(tx, db, reservationId)

    let by = null
    if (uid === reservation.finderId) by = 'finder'
    else if (uid === reservation.ownerId) by = 'owner'
    if (!by) throw new HttpError(403, 'You are not part of this reservation.')

    if (!OPEN.includes(reservation.status)) {
      throw new HttpError(409, 'This reservation can no longer be cancelled.')
    }
    if (by === 'owner' && reservation.status !== 'accepted') {
      throw new HttpError(409, 'Use Reject to decline a pending request.')
    }

    const listingRef = listingRefOf(db, reservation.listingId)
    const wasAccepted = reservation.status === 'accepted'
    const listingSnap = wasAccepted ? await tx.get(listingRef) : null

    const now = Timestamp.now()
    tx.update(ref, {
      status: by === 'finder' ? 'cancelled_by_finder' : 'cancelled_by_owner',
      closedReason: by === 'finder' ? 'finder_cancelled' : 'owner_cancelled',
      cancelledAt: now,
      updatedAt: now,
    })

    // Release the listing only if THIS reservation is the one holding it.
    if (listingSnap?.exists) {
      const listing = listingSnap.data()
      if (availabilityOf(listing) === 'reserved' && listing.activeReservationId === ref.id) {
        tx.update(listingRef, releaseFields())
      }
    }

    const otherId = by === 'finder' ? reservation.ownerId : reservation.finderId
    notify(tx, db, otherId, {
      type: by === 'finder' ? 'reservation_cancelled_by_finder' : 'reservation_cancelled_by_owner',
      title: 'Reservation cancelled',
      body:
        by === 'finder'
          ? `${reservation.finderName} cancelled their reservation for “${reservation.listingTitle}”.`
          : `The owner cancelled your reservation for “${reservation.listingTitle}”.`,
      link: by === 'finder' ? '/owner' : '/reservations',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })
  })
}

// ---------------------------------------------------------------- listing actions

export async function deactivateListing({ uid }, listingId) {
  cleanId(listingId, 'listing')
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const listingRef = listingRefOf(db, listingId)
    const [listingSnap, reservations] = await Promise.all([
      tx.get(listingRef),
      tx.get(db.collection('reservations').where('listingId', '==', listingId)),
    ])
    if (!listingSnap.exists) throw new HttpError(404, 'This listing does not exist.')
    const listing = listingSnap.data()
    if (listing.ownerId !== uid) throw new HttpError(403, 'This is not your listing.')
    if (listing.status !== 'published') {
      throw new HttpError(409, 'Only live listings can be deactivated.')
    }
    if (listing.isPaused) return // already deactivated

    const now = Timestamp.now()
    reservations.docs
      .filter((d) => OPEN.includes(d.data().status))
      .forEach((d) => {
        const reservation = d.data()
        const accepted = reservation.status === 'accepted'
        tx.update(d.ref, {
          status: accepted ? 'cancelled_by_owner' : 'rejected',
          closedReason: 'listing_deactivated',
          [accepted ? 'cancelledAt' : 'respondedAt']: now,
          updatedAt: now,
        })
        notify(tx, db, reservation.finderId, {
          type: 'listing_deactivated',
          title: accepted ? 'Reservation cancelled' : 'Request closed',
          body: `The owner has stopped offering “${reservation.listingTitle}”, so your ${
            accepted ? 'reservation' : 'request'
          } was closed.`,
          link: '/reservations',
          reservationId: d.id,
          listingId,
        })
      })

    tx.update(listingRef, {
      isPaused: true,
      activeReservationId: null,
      ...(availabilityOf(listing) === 'reserved' ? { availabilityStatus: 'available' } : {}),
      availabilityUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  })
}

export async function reactivateListing({ uid }, listingId) {
  cleanId(listingId, 'listing')
  const db = getDb()
  const ref = listingRefOf(db, listingId)
  const snapshot = await ref.get()
  if (!snapshot.exists) throw new HttpError(404, 'This listing does not exist.')
  const listing = snapshot.data()
  if (listing.ownerId !== uid) throw new HttpError(403, 'This is not your listing.')
  if (listing.status !== 'published') throw new HttpError(409, 'Only live listings can be reactivated.')
  await ref.update({
    isPaused: false,
    availabilityUpdatedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
}

// Puts a rented listing back on the market (for example when the tenant leaves).
export async function relistListing({ uid }, listingId) {
  cleanId(listingId, 'listing')
  const db = getDb()
  await db.runTransaction(async (tx) => {
    const ref = listingRefOf(db, listingId)
    const snapshot = await tx.get(ref)
    if (!snapshot.exists) throw new HttpError(404, 'This listing does not exist.')
    const listing = snapshot.data()
    if (listing.ownerId !== uid) throw new HttpError(403, 'This is not your listing.')
    if (availabilityOf(listing) !== 'rented') {
      throw new HttpError(409, 'Only a rented listing can be offered again.')
    }
    tx.update(ref, {
      availabilityStatus: 'available',
      activeReservationId: null,
      availableRooms: listing.totalRooms ?? 1,
      availabilityUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  })
}

// ---------------------------------------------------------------- expiry

// Safe to run any number of times: a reservation that is no longer "accepted"
// is skipped, so nobody gets a second notification and the listing is never released twice.
export async function expireReservation(reservationId) {
  const db = getDb()
  let outcome = 'skipped'

  await db.runTransaction(async (tx) => {
    outcome = 'skipped' // a retry starts again from here
    const ref = db.doc(`reservations/${reservationId}`)
    const snapshot = await tx.get(ref)
    if (!snapshot.exists) return

    const reservation = snapshot.data()
    const expiresMs = reservation.expiresAt?.toMillis?.() ?? Infinity
    if (reservation.status !== 'accepted' || expiresMs > Date.now()) return

    const listingRef = listingRefOf(db, reservation.listingId)
    const listingSnap = await tx.get(listingRef)

    const now = Timestamp.now()
    tx.update(ref, { status: 'expired', closedReason: 'expired', updatedAt: now })

    if (listingSnap.exists) {
      const listing = listingSnap.data()
      if (availabilityOf(listing) === 'reserved' && listing.activeReservationId === ref.id) {
        tx.update(listingRef, releaseFields())
      }
    }

    notify(tx, db, reservation.finderId, {
      type: 'reservation_expired',
      title: 'Reservation expired',
      body: `Your reservation for “${reservation.listingTitle}” has expired.`,
      link: '/reservations',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })
    notify(tx, db, reservation.ownerId, {
      type: 'reservation_expired',
      title: 'Reservation expired',
      body: `The reservation for “${reservation.listingTitle}” expired. The listing is available again.`,
      link: '/owner',
      reservationId: ref.id,
      listingId: reservation.listingId,
    })
    outcome = 'expired'
  })

  return outcome
}

export async function expireDue(limit = 100) {
  const db = getDb()
  const due = await db
    .collection('reservations')
    .where('status', '==', 'accepted')
    .where('expiresAt', '<=', Timestamp.now())
    .limit(limit)
    .get()

  let expired = 0
  for (const document of due.docs) {
    try {
      if ((await expireReservation(document.id)) === 'expired') expired += 1
    } catch (error) {
      console.error('Could not expire a reservation:', error?.code ?? error?.message)
    }
  }
  return expired
}