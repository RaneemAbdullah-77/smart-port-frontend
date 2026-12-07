
import './StatusBadge.css'

export type StatusType = 'active' | 'inactive' | 'pending' | 'warning'

type StatusBadgeProps = {
  status: StatusType
  label?: string
}

function StatusBadge({ status, label }: StatusBadgeProps) {
  const defaultLabels: Record<StatusType, string> = {
    active: 'نشط',
    inactive: 'غير نشط',
    pending: 'قيد الانتظار',
    warning: 'تحذير',
  }

  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-badge__dot" />
      {label || defaultLabels[status]}
    </span>
  )
}

export default StatusBadge
