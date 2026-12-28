    import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CalendarCheck } from 'lucide-react'
import Alert from '../ui/Alert'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import ReservationStatusChip from './ReservationStatusChip'
import ContactInfo from './ContactInfo'
import HoldRing from './HoldRing'
import { useAuth } from '../../hooks/useAuth'
import { useFinderReservations } from '../../hooks/useReservations'
import { useNow } from '../../hooks/useNow'
import { cancelReservation, requestReservation } from '../../services/reservationService'
import { formatDateTime } from '../../utils/format'
import { closureNote, isOpen, isPastExpiry, statusLabel } from '../../utils/reservationHelpers'

function Box({ children }) {
  return (
    <section
      aria-labelledby="reserve-heading"
      className="rounded-2xl border border-taupe bg-surface p-6 shadow-sm"
    >
      <h2 id="reserve-heading" className="flex items-center gap-2 text-lg">
        <CalendarCheck className="h-5 w-5 text-gold" aria-hidden="true" />
        Reserve for viewing
      </h2>
      <div className="mt-3 space-y-3 text-sm">{children}</div>
    </section>
  )
}

export default function ReserveForViewing({ listing }) {
  const { user, profile, authLoading, profileLoading } = useAuth()
  const location = useLocation()
  const { reservations } = useFinderReservations(user?.uid)
  const now = useNow()
  const [confirmReserve, setConfirmReserve] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const mine = reservations.filter((r) => r.listingId === listing.id)
  const active = mine.find(isOpen)
  const last = mine.find((r) => !isOpen(r))
  const availability = listing.availabilityStatus ?? 'available'

  async function run(action, onDone) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      onDone?.()
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusy(false)
      setConfirmReserve(false)
      setConfirmCancel(false)
    }
  }

  if (listing.isDemo) {
    return (
      <Box>
        <Alert variant="info">Demo listings cannot be reserved. Open a real listing to try this.</Alert>
      </Box>
    )
  }
  if (authLoading || (user && profileLoading)) {
    return (
      <Box>
        <p className="text-charcoal/80">Loading…</p>
      </Box>
    )
  }
  if (!user) {
    return (
      <Box>
        <p className="text-charcoal/90">Log in to ask the owner to hold this place for a viewing.</p>
        <Button to="/login" state={{ from: location }} className="w-full">
          Log in to reserve
        </Button>
      </Box>
    )
  }
  if (!profile) {
    return (
      <Box>
        <p className="text-charcoal/90">Finish setting up your account to make a reservation.</p>
        <Button to="/complete-profile" className="w-full">
          Complete your profile
        </Button>
      </Box>
    )
  }
  if (listing.ownerId === user.uid) return null

  if (active) {
    const past = isPastExpiry(active, now)
    return (
      <Box>
        <div className="flex flex-wrap items-center gap-2">
          <ReservationStatusChip status={active.status} />
          {active.status === 'accepted' && !past && (
            <HoldRing reservation={active} now={now} />
          )}
        </div>

        {active.status === 'pending' && (
          <p className="text-charcoal/90">
            Your request was sent on {formatDateTime(active.requestedAt)}. The owner must accept it before
            the place is held for you. Nothing is held yet.
          </p>
        )}

        {active.status === 'accepted' && !past && (
          <>
            <p className="text-charcoal/90">
              Your reservation has been accepted. Please contact the owner to arrange your visit. This
              reservation expires on <strong>{formatDateTime(active.expiresAt)}</strong>.
            </p>
            <ContactInfo contact={active.ownerContact} />
          </>
        )}
        {active.status === 'accepted' && past && (
          <p className="text-charcoal/90">This reservation has expired. The listing will be released shortly.</p>
        )}

        {message && <Alert variant={message.type}>{message.text}</Alert>}
        {!past && (
          <Button variant="dangerOutline" disabled={busy} onClick={() => setConfirmCancel(true)} className="w-full">
            {active.status === 'pending' ? 'Cancel request' : 'Cancel Reservation'}
          </Button>
        )}

        <ConfirmDialog
          open={confirmCancel}
          title="Cancel this reservation?"
          confirmLabel="Yes, cancel it"
          confirmVariant="danger"
          busy={busy}
          onConfirm={() => run(() => cancelReservation(active.id))}
          onCancel={() => setConfirmCancel(false)}
        >
          <p>The owner will be told, and the place will be available to other people again.</p>
        </ConfirmDialog>
      </Box>
    )
  }

  if (availability === 'rented') {
    return (
      <Box>
        <Alert variant="info">This accommodation has been rented and is no longer available.</Alert>
      </Box>
    )
  }
  if (availability === 'reserved') {
    return (
      <Box>
        <Alert variant="info">
          This listing is reserved for another visitor for up to 72 hours. Check back later, or look at
          other listings.
        </Alert>
        <Button to="/explore" variant="outline" className="w-full">
          Browse other places
        </Button>
      </Box>
    )
  }
  if ((listing.availableRooms ?? 0) <= 0) {
    return (
      <Box>
        <Alert variant="info">There are no rooms available right now.</Alert>
      </Box>
    )
  }

  return (
    <Box>
      <p className="text-charcoal/90">
        Ask the owner to hold this place so you can visit it. <strong>No payment is taken through Stayora.</strong>
      </p>
      {last && (
        <p className="text-xs text-charcoal/70">
          Your last request here: {statusLabel(last.status)}. {closureNote(last)}
        </p>
      )}
      {message && <Alert variant={message.type}>{message.text}</Alert>}
      <Button disabled={busy} onClick={() => setConfirmReserve(true)} className="w-full">
        Reserve for Viewing
      </Button>

      <ConfirmDialog
        open={confirmReserve}
        title="Send a reservation request?"
        confirmLabel="Send request"
        busy={busy}
        onConfirm={() =>
          run(() => requestReservation(listing.id), () =>
            setMessage({ type: 'success', text: 'Request sent. The owner will review it.' }),
          )
        }
        onCancel={() => setConfirmReserve(false)}
      >
        <ul className="list-disc space-y-1 pl-5">
          <li>The owner must accept your request first. Until then the place is not held for you.</li>
          <li>If accepted, the place is held for you for 72 hours so you can arrange a visit.</li>
          <li>Your name, email and phone number (if you added one) are shared with the owner.</li>
          <li>No payment is taken, and Stayora does not verify rental agreements.</li>
        </ul>
      </ConfirmDialog>
    </Box>
  )
}