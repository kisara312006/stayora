// Only use this next to lists that really update in real time (Firestore live listeners).
export default function LivePill({ label = 'Live' }) {
  return (
    <span className="chip chip-ok text-[11px]" title="This list updates in real time">
      <i className="dot dot-live" aria-hidden="true" />
      {label}
    </span>
  )
}
