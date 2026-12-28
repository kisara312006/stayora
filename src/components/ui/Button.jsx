import { Link } from 'react-router-dom'

const base =
  'btn-liquid inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60'

// The look of each variant lives in index.css (btn-primary, btn-success ...)
const variants = {
  primary: 'btn-primary',
  gold: 'btn-gold',
  outline: 'btn-outline',
  outlineLight: 'btn-outline-light',
  success: 'btn-success', // accept, confirm
  danger: 'btn-danger', // destructive
  dangerOutline: 'btn-danger-outline', // reject, cancel
  warn: 'btn-warn',
}

export default function Button({ to, variant = 'primary', className = '', children, ...props }) {
  const classes = `${base} ${variants[variant]} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }
  return (
    <button className={classes} {...props}>
      {children}
    </button>
  )
}
