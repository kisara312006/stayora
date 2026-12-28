import Chip from '../ui/Chip'
import { listingStatusKey } from '../../utils/ownerStatus'

const styles = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending: { label: 'In review', tone: 'warn' },
  changesRequested: { label: 'Changes requested', tone: 'orange' },
  live: { label: 'Live', tone: 'ok', live: true },
  paused: { label: 'Deactivated', tone: 'neutral' },
  rejected: { label: 'Rejected', tone: 'bad' },
  archived: { label: 'Archived', tone: 'neutral' },
  removed: { label: 'Removed', tone: 'bad' },
}

export default function StatusChip({ listing }) {
  const style = styles[listingStatusKey(listing)] ?? styles.draft
  return (
    <Chip tone={style.tone} live={style.live}>
      {style.label}
    </Chip>
  )
}
