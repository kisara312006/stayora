import { statusLabel } from '../../utils/reservationHelpers'

const styles = {
  pending: 'bg-gold/40 text-ink',
  accepted: 'bg-navy text-white dark:bg-gold dark:text-navy',
  rejected: 'bg-taupe text-danger',
  cancelled_by_finder: 'bg-taupe text-charcoal',
  cancelled_by_owner: 'bg-taupe text-charcoal',
  expired: 'bg-taupe text-charcoal',
  completed: 'bg-navy/10 text-ink',
}

export default function ReservationStatusChip({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] ?? 'bg-taupe text-charcoal'
      }`}
    >
      {statusLabel(status)}
    </span>
  )
}