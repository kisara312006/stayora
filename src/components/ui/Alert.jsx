import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'

const variants = {
  error: { Icon: AlertCircle, tone: 'alert-bad', role: 'alert' },
  success: { Icon: CheckCircle2, tone: 'alert-ok', role: 'status' },
  info: { Icon: Info, tone: 'alert-info', role: 'status' },
  warning: { Icon: TriangleAlert, tone: 'alert-warn', role: 'status' },
}

export default function Alert({ variant = 'info', children, className = '' }) {
  const { Icon, tone, role } = variants[variant]
  return (
    <div role={role} className={`alert ${tone} ${className}`}>
      <Icon className="alert-icon mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
