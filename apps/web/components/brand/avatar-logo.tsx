import Link from 'next/link'

type LogoProps = { className?: string; size?: number; reversed?: boolean }
type AvatarLogoProps = LogoProps & { href?: string; subtitle?: string; label?: string }

/**
 * AVATAR Two-Tone Split-A Emblem.
 * Upper half: Indonesian Flag Crimson (#CE1126 / #E51932).
 * Lower half: Warm Pearl-Silver / Perak Kapur (#D8D3C8 / #ECE8DF) reflecting Putih
 * without vanishing against light gallery surfaces, locked by a 22-degree split bar.
 */
export function AvatarMark({ className, size = 34, reversed = false }: LogoProps) {
  const topMerah = reversed ? '#E51932' : '#CE1126'
  const bottomPerak = reversed ? '#ECE8DF' : '#D8D3C8'
  const contour = reversed ? '#0D0E10' : '#111214'
  const routeBar = reversed ? '#FFFFFF' : '#111214'
  const clipPrefix = reversed ? 'avatar-split-rev' : 'avatar-split-std'

  return (
    <svg
      aria-label="AVATAR Split A mark"
      role="img"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
    >
      <defs>
        <clipPath id={`${clipPrefix}-top`}>
          <rect x="0" y="0" width="48" height="24" />
        </clipPath>
        <clipPath id={`${clipPrefix}-bot`}>
          <rect x="0" y="24" width="48" height="24" />
        </clipPath>
      </defs>

      {/* Upper 50%: Sang Saka Merah */}
      <g clipPath={`url(#${clipPrefix}-top)`}>
        <path d="M7 41 23.3 6h8.1L15.1 41H7Z" fill={topMerah} />
        <path d="M25.1 6H34l13 35h-9L25.1 6Z" fill={topMerah} />
      </g>

      {/* Lower 50%: Perak Kapur (Warm Pearl-Silver reflecting Putih) */}
      <g clipPath={`url(#${clipPrefix}-bot)`}>
        <path d="M7 41 23.3 6h8.1L15.1 41H7Z" fill={bottomPerak} />
        <path d="M25.1 6H34l13 35h-9L25.1 6Z" fill={bottomPerak} />
      </g>

      {/* Structural hairline contour so Perak Kapur reads crisply on any paper */}
      <path
        d="M7 41 23.3 6h8.1L15.1 41H7Z"
        stroke={contour}
        strokeWidth={reversed ? '0.9' : '1.45'}
        strokeLinejoin="miter"
      />
      <path
        d="M25.1 6H34l13 35h-9L25.1 6Z"
        stroke={contour}
        strokeWidth={reversed ? '0.9' : '1.45'}
        strokeLinejoin="miter"
      />

      {/* Signature 22deg Split-A horizon crossbar locking Merah & Perak together */}
      <path d="M16.1 26.8h20.4v6.8H12.9l3.2-6.8Z" fill={routeBar} />
      <rect x="33.5" y="26.8" width="4.4" height="6.8" fill={topMerah} />
    </svg>
  )
}

export function AvatarLogo({
  className = '',
  size = 32,
  reversed = false,
  href = '/',
  subtitle,
  label = 'AVATAR home',
}: AvatarLogoProps) {
  return (
    <Link href={href} className={`brand-lockup ${className}`} aria-label={label}>
      <AvatarMark size={size} reversed={reversed} />
      <span className="brand-word">
        AVATAR<span className="brand-period">.</span>
        {subtitle ? <small>{subtitle}</small> : null}
      </span>
    </Link>
  )
}
