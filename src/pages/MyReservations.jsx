import { useState } from 'react'
import { Link } from 'react-router-dom'
import Container from '../components/ui/Container'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import LoadingScreen from '../components/ui/LoadingScreen'
import ReservationStatusChip from '../components/reservations/ReservationStatusChip'
import ContactInfo from '../components/reservations/ContactInfo'
import HoldRing from '../components/reservations/HoldRing'
import LivePill from '../components/ui/LivePill'
import { useAuth } from '../hooks/useAuth'
import { useFinderReservations } from '../hooks/useReservations'
import { useNow } from '../hooks/useNow'
import { cancelReservation } from '../services/reservationService'
import { formatDateTime } from '../utils/format'
import { closureNote, isOpen, isPastExpiry } from '../utils/reservationHelpers'

function FinderCard({ reservation, now }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const past = isPastExpiry(reservation, now)
  const note = closureNote(reservation)

  async function handleCancel() {
    setBusy(true)
    setError('')
    try {
      await cancelReservation(reservation.id)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <article className="rounded-2xl border border-taupe bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <ReservationStatusChip status={reservation.status} />
        {reservation.status === 'accepted' && !past && (
          <HoldRing reservation={reservation} now={now} />
        )}
      </div>

      <h3 className="mt-2 text-lg">
        <Link to={`/accommodation/${reservation.listingId}`} className="hover:underline">
          {reservation.listingTitle}
        </Link>
      </h3>
      <p className="text-sm text-charcoal/80">
        {reservation.listingArea} · requested {formatDateTime(reservation.requestedAt)}
      </p>
      {note && <p className="mt-1 text-sm text-charcoal/80">{note}</p>}

      {reservation.status === 'pending' && (
        <p className="mt-3 text-sm text-charcoal/90">
          Waiting for the owner to respond. The place is not held for you yet.
        </p>
      )}

      {reservation.status === 'accepted' && (
        <div className="mt-3 space-y-3 text-sm text-charcoal/90">
          {past ? (
            <p>This reservation has expired. The listing will be released shortly.</p>
          ) : (
            <>
              <p>
                Your reservation has been accepted. Please contact the owner to arrange your visit. This
                reservation expires on <strong>{formatDateTime(reservation.expiresAt)}</strong>.
              </p>
              <ContactInfo contact={reservation.ownerContact} />
            </>
          )}
        </div>
      )}

      {isOpen(reservation) && !past && (
        <div className="mt-4">
          <Button variant="dangerOutline" disabled={busy} onClick={() => setConfirming(true)}>
            {reservation.status === 'pending' ? 'Cancel request' : 'Cancel Reservation'}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        title="Cancel this reservation?"
        confirmLabel="Yes, cancel it"
        confirmVariant="danger"
        busy={busy}
        onConfirm={handleCancel}
        onCancel={() => setConfirming(false)}
      >
        <p>The owner will be told, and the place will be available to other people again.</p>
      </ConfirmDialog>
    </article>
  )
}

export default function MyReservations() {
  const { user } = useAuth()
  const { reservations, loading, error } = useFinderReservations(user.uid)
  const now = useNow()

  const active = reservations.filter(isOpen)
  const past = reservations.filter((r) => !isOpen(r))

  return (
    <Container className="max-w-3xl py-10">
      <h1 className="flex flex-wrap items-center gap-3 text-3xl">
        My reservations
        <LivePill />
      </h1>
      <p className="mt-1 text-charcoal/80">
        Requests to view places. An accepted reservation holds the place for 72 hours. No payment is taken
        through Stayora.
      </p>

      {loading && <LoadingScreen label="Loading your reservations…" />}
      {error && (
        <div className="mt-6">
          <Alert variant="error">
            We couldn’t load your reservations. If you have just deployed the database indexes, wait a few
            minutes, then refresh.
          </Alert>
        </div>
      )}

      {!loading && !error && reservations.length === 0 && (
        <div className="mt-6 rounded-2xl border border-taupe bg-surface p-10 text-center">
          <h2 className="text-xl">No reservations yet</h2>
          <p className="mt-1 text-charcoal/80">Open a listing and choose Reserve for Viewing.</p>
          <Button to="/explore" className="mt-5">
            Browse accommodation
          </Button>
        </div>
      )}

      {!loading && !error && active.length > 0 && (
        <div className="mt-6 space-y-4">
          <h2 className="text-xl">Active</h2>
          {active.map((r) => (
            <FinderCard key={r.id} reservation={r} now={now} />
          ))}
        </div>
      )}
      {!loading && !error && past.length > 0 && (
        <div className="mt-8 space-y-4">
          <h2 className="text-xl">Past</h2>
          {past.map((r) => (
            <FinderCard key={r.id} reservation={r} now={now} />
          ))}
        </div>
      )}
    </Container>
  )
}