import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

// The AI call-to-action: a comet of light runs around the edge.
export default function AiButton({
  to = '/assistant',
  compact = false,
  className = '',
  children = 'Find My Perfect Stay with AI',
  ...props
}) {
  return (
    <Link to={to} className={`ai-btn ${compact ? 'ai-btn-compact' : ''} ${className}`} {...props}>
      <span className="ai-btn-face">
        <Sparkles className={`ai-spark ${compact ? 'h-4 w-4' : 'h-5 w-5'}`} aria-hidden="true" />
        <span className="ai-text">{compact ? 'Ask AI' : children}</span>
      </span>
    </Link>
  )
}
