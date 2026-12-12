import { REGISTRATION_STATUS_MAP } from '../constants/registration.constants'
import type { RegistrationStatus } from '../types/registration.types'

interface RegistrationStatusBadgeProps {
  status: RegistrationStatus | string
  labelOverride?: string
  className?: string
}

export function RegistrationStatusBadge({
  status,
  labelOverride,
  className = '',
}: RegistrationStatusBadgeProps) {
  const meta = REGISTRATION_STATUS_MAP[status] ?? {
    label: status || 'Chưa xác định',
    badgeClassName: 'bg-gray-100 text-gray-700 ring-gray-200',
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badgeClassName} ${className}`}
    >
      {labelOverride ?? meta.label}
    </span>
  )
}