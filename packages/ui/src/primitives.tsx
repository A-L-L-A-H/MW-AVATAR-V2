import type { ReactNode } from 'react'

export type StatusTone = 'neutral' | 'ok' | 'warn' | 'alert' | 'accent'

export function AvatarSectionKicker({
  left,
  right,
  className = '',
}: {
  left: string
  right?: string
  className?: string
}) {
  return (
    <div className={`section-kicker ${className}`.trim()}>
      <span>{left}</span>
      {right ? <span>{right}</span> : null}
    </div>
  )
}

export function AvatarStatusLabel({
  label,
  tone = 'neutral',
}: {
  label: string
  tone?: StatusTone
}) {
  return (
    <span className={`avatar-status-label avatar-status-${tone}`} data-tone={tone}>
      <span className="avatar-status-bar" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

export function AvatarMetricCell({
  label,
  value,
  note,
}: {
  label: string
  value: string | number
  note?: string
}) {
  return (
    <div className="avatar-metric-cell">
      <span className="avatar-metric-label">{label}</span>
      <strong className="avatar-metric-value">{value}</strong>
      {note ? <span className="avatar-metric-note">{note}</span> : null}
    </div>
  )
}

export function AvatarEmptyState({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="avatar-empty-state">
      <span className="mono-label">{kicker}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div className="avatar-empty-action">{action}</div> : null}
    </div>
  )
}
