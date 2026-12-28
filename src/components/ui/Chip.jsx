// A small status pill. "tone" picks the colour: ok (green), warn (yellow), bad (red),
// info (blue), violet, orange, neutral (grey), accent (gold). "live" adds a pulsing dot.
export default function Chip({ tone = 'neutral', live = false, className = '', children }) {
  return (
    <span className={`chip chip-${tone} ${className}`}>
      {live && <i className="dot dot-live" aria-hidden="true" />}
      {children}
    </span>
  )
}
