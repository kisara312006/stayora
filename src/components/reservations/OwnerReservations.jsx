import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../ui/Alert'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import LoadingScreen from '../ui/LoadingScreen'
import ReservationStatusChip from './ReservationStatusChip'
import ContactInfo from './ContactInfo'
import HoldRing from './HoldRing'
import LivePill from '../ui/LivePill'
import { useAuth } from '../../hooks/useAuth'
import { useOwnerReservations } from '../../hooks/useReservations'
import { useNow } from '../../hooks/useNow'
import {
  acceptReservation,
  cancelReservation,
  completeReservation,
  rejectReservation,
} from '../../services/reservationService'
import { formatDateTime } from '../../utils/format'
import { closureNote, isOpen, isPastExpiry } from '../../utils/reservationHelpers'

// What each confirmation dialog says and does.
const dialogs = {
  accept: {
    title: 'Accept this request?',
    confirmLabel: 'Accept request',
    run: acceptReservation,
    done: 'Request accepted. The listing is now reserved for this person.',
    body: (r) => (
      <>
        <p>
          Accepting reserves “{r.listingTitle}” for {r.finderName} for 72 hours. Other requests cannot be
          accepted until this reservation ends.
        </p>
        <p className="mt-2">You will share your contact details so you can arrange a visit. No payment is taken.</p>
      </>
    ),
  },
  reject: {
    title: 'Reject this request?',
    confirmLabel: 'Reject request',
    run: rejectReservation,
    done: 'Request rejected.',
    body: (r) => <p>{r.finderName} will be told their request was not accepted.</p>,
  },
  cancel: {
    title: 'Cancel this reservation?',
    confirmLabel: 'Cancel reservation',
    run: cancelReservation,
    done: 'Reservation cancelled. The listing is available again.',
    body: (r) => <p>{r.finderName} will be told, and “{r.listingTitle}” will be available to others again.</p>,
  },
  complete: {
    title: 'Mark as rented?',
    confirmLabel: 'Mark as rented',
    run: completeReservation,
    done: 'Marked as rented. The listing was removed from search.',
    body: (r) => (
      <>
        <p>
          This confirms that you and {r.finderName} agreed to go ahead outside Stayora. “{r.listingTitle}”
          will be removed from search and other waiting requests will be closed.
        </p>
        <p className="mt-2">Stayora does not verify rental agreements.</p>
      </>
    ),
  },
}

function RequestCard({ reservation, now, onAction }) {
  const past = isPastExpiry(reservation, now)
  const note = closureNote(reservation)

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
        {reservation.finderName} · requested {formatDateTime(reservation.requestedAt)}
      </p>
      {note && <p className="mt-1 text-sm text-charcoal/80">{note}</p>}

      <div className="mt-3">
        <ContactInfo contact={reservation.finderContact} />
      </div>

      {reservation.status === 'accepted' && (
        <p className="mt-3 text-sm text-charcoal/90">
          {past
            ? 'This reservation has expired. The listing will be released shortly.'
            : `Expires on ${formatDateTime(reservation.expiresAt)}.`}
        </p>
      )}

      {isOpen(reservation) && !past && (
        <div className="mt-4 flex flex-wrap gap-2">
          {reservation.status === 'pending' && (
            <>
              <Button variant="success" onClick={() => onAction('accept', reservation)}>Accept Request</Button>
              <Button variant="dangerOutline" onClick={() => onAction('reject', reservation)}>
                Reject Request
              </Button>
            </>
          )}
          {reservation.status === 'accepted' && (
            <>
              <Button variant="success" onClick={() => onAction('complete', reservation)}>Mark as Rented</Button>
              <Button variant="dangerOutline" onClick={() => onAction('cancel', reservation)}>
                Cancel Reservation
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  )
}

export default function OwnerReservations() {
  const { user } = useAuth()
  const { reservations, loading, error } = useOwnerReservations(user.uid)
  const now = useNow()
  const [dialog, setDialog] = useState(null) // { kind, reservation }
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const pending = reservations.filter((r) => r.status === 'pending')
  const accepted = reservations.filter((r) => r.status === 'accepted')
  const history = reservations.filter((r) => !isOpen(r))

  async function confirm() {
    const config = dialogs[dialog.kind]
    setBusy(true)
    setMessage(null)
    try {
      await config.run(dialog.reservation.id)
      setMessage({ type: 'success', text: config.done })
    } catch (caught) {
      setMessage({ type: 'error', text: caught.message })
    } finally {
      setBusy(false)
      setDialog(null)
    }
  }

  const handleAction = (kind, reservation) => setDialog({ kind, reservation })
  const current = dialog ? dialogs[dialog.kind] : null

  return (
    <section className="mt-10" aria-labelledby="reservations-heading">
      <h2 id="reservations-heading" className="flex flex-wrap items-center gap-3 text-2xl">
        Reservations
        <LivePill />
      </h2>
      <p className="mt-1 text-sm text-charcoal/80">
        People who asked to view your places. Accepting holds a listing for 72 hours.
      </p>

      {message && (
        <div className="mt-4">
          <Alert variant={message.type}>{message.text}</Alert>
        </div>
      )}
      {loading && <LoadingScreen label="Loading reservations…" />}
      {error && (
        <div className="mt-4">
          <Alert variant="error">
            We couldn’t load reservations. If you have just deployed the database indexes, wait a few
            minutes, then refresh.
          </Alert>
        </div>
      )}
      {!loading && !error && reservations.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-taupe p-6 text-sm text-charcoal/80">
          No reservation requests yet.
        </p>
      )}

      {!loading && !error && pending.length > 0 && (
        <div className="mt-4 space-y-4">
          <h3 className="text-lg">Waiting for your decision ({pending.length})</h3>
          {pending.map((r) => (
            <RequestCard key={r.id} reservation={r} now={now} onAction={handleAction} />
          ))}
        </div>
      )}
      {!loading && !error && accepted.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="text-lg">Accepted ({accepted.length})</h3>
          {accepted.map((r) => (
            <RequestCard key={r.id} reservation={r} now={now} onAction={handleAction} />
          ))}
        </div>
      )}
      {!loading && !error && history.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-lg font-semibold text-ink">History ({history.length})</summary>
          <div className="mt-4 space-y-4">
            {history.map((r) => (
              <RequestCard key={r.id} reservation={r} now={now} onAction={handleAction} />
            ))}
          </div>
        </details>
      )}

      <ConfirmDialog
        open={Boolean(dialog)}
        title={current?.title ?? ''}
        confirmLabel={current?.confirmLabel}
        confirmVariant={dialog && ['reject', 'cancel'].includes(dialog.kind) ? 'danger' : 'success'}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setDialog(null)}
      >
        {dialog && current.body(dialog.reservation)}
      </ConfirmDialog>
    </section>
  )
}