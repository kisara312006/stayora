import Chip from '../ui/Chip'
import { statusLabel } from '../../utils/reservationHelpers'

const tones = {
  pending: 'warn', // yellow: waiting
  accepted: 'ok', // green: good news
  rejected: 'bad', // red
  cancelled_by_finder: 'orange',
  cancelled_by_owner: 'orange',
  expired: 'neutral',
  completed: 'info', // blue: finished
}

export default function ReservationStatusChip({ status }) {
  return (
    <Chip tone={tones[status] ?? 'neutral'} live={status === 'accepted'}>
      {statusLabel(status)}
    </Chip>
  )
}
