import { useId } from 'react'

const HOUSE = 'M10 31 32 11l22 20v22a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3Z'

// A house that fills with liquid while things load.
export default function LoadingScreen({ label = 'Loading…' }) {
  const id = useId().replace(/:/g, '')
  const clipId = `lq-clip-${id}`
  const gradId = `lq-grad-${id}`

  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-charcoal">
      <svg viewBox="0 0 64 64" className="lq-glow h-24 w-24 text-ink" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d={HOUSE} />
          </clipPath>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d5b98c" />
            <stop offset="0.55" stopColor="#5eead4" />
            <stop offset="1" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <g className="lq-rise">
            <path
              className="lq-wave"
              d="M0 40q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0V90H0Z"
              fill={`url(#${gradId})`}
            />
          </g>
        </g>
        <path d={HOUSE} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="27" y="36" width="10" height="10" rx="1.5" fill="currentColor" opacity="0.35" />
      </svg>
      <span className="text-sm font-medium">{label}</span>
    </div>
  )
}
