import Link from 'next/link'

type LogoProps = { className?: string; size?: number; reversed?: boolean }
type AvatarLogoProps = LogoProps & { href?: string; subtitle?: string; label?: string }

export function AvatarMark({ className, size = 34, reversed = false }: LogoProps) {
  return <svg aria-label="AVATAR Split A mark" role="img" className={className} width={size} height={size} viewBox="0 0 48 48" fill="none"><path d="M7 41 23.3 6h8.1L15.1 41H7Z" fill={reversed ? '#EAE7DD' : 'currentColor'}/><path d="M25.1 6H34l13 35h-9L25.1 6Z" fill={reversed ? '#EAE7DD' : 'currentColor'}/><path d="M16.1 27.1h20.2v7.1H12.8l3.3-7.1Z" fill={reversed ? '#D7F04B' : '#D7F04B'}/><path d="M7 41 23.3 6h8.1L15.1 41H7Z" stroke={reversed ? '#EAE7DD' : 'currentColor'} strokeWidth="1.2"/><path d="M25.1 6H34l13 35h-9L25.1 6Z" stroke={reversed ? '#EAE7DD' : 'currentColor'} strokeWidth="1.2"/></svg>
}

export function AvatarLogo({ className = '', size = 34, reversed = false, href = '/', subtitle = 'INDEPENDENT SYSTEMS WORKSHOP', label = 'AVATAR home' }: AvatarLogoProps) {
  return <Link href={href} className={`brand-lockup ${className}`} aria-label={label}><AvatarMark size={size} reversed={reversed}/><span className="brand-word">AVATAR<span className="brand-period">.</span><small>{subtitle}</small></span></Link>
}
