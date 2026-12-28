import { toDate } from '../../utils/format'
import { timeLeft } from '../../utils/reservationHelpers'

const RADIUS = 15
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

// A ring that drains as the hold runs out: green, then yellow, then red.
export default function HoldRing({ reservation, now }) {
  const end = toDate(reservation.expiresAt)
  const start = toDate(reservation.acceptedAt)
  if (!end || !start) return null

  const total = Math.max(1, end.getTime() - start.getTime())
  const left = Math.max(0, end.getTime() - now)
  const fraction = Math.min(1, left / total)
  const tone = fraction > 0.5 ? 'text-ok' : fraction > 0.15 ? 'text-warn' : 'text-danger'
  const text = timeLeft(reservation.expiresAt, now)

  return (
    <span className={`inline-flex items-center gap-2 text-xs font-semibold ${tone}`} title="Time left on this reservation">
      <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 0.8s ease, color 0.6s ease' }}
        />
      </svg>
      {text}
    </span>
  )
}
