'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Copy, Menu, Moon, Sun, X } from 'lucide-react'
import { AvatarLogo } from '@/components/brand/avatar-logo'
import { localizedPath, messages, type Locale } from '@/lib/i18n'
import { buildMailtoBrief, resolveContactTopic } from '@/lib/workshop-utils'

type LocaleProps = { locale: Locale }

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const locale: Locale = pathname?.split('/')[1] === 'id' ? 'id' : 'en'
  const t = messages[locale]
  const [open, setOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const isEditing =
        tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable

      if (e.key === 'Escape' && paletteOpen) {
        setPaletteOpen(false)
        return
      }
      if (e.key === '/' && !isEditing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [paletteOpen])

  const otherLocale: Locale = locale === 'en' ? 'id' : 'en'
  const localPath = (pathname ?? '/en').replace(/^\/(en|id)/, '')
  const navSlugs = ['products', 'services', 'workshop', 'about'] as const
  function rememberLocale(next: Locale) {
    document.cookie = `avatar_locale=${next}; path=/; max-age=31536000; SameSite=Lax`
  }

  const quickRoutes = [
    { code: '00', label: locale === 'id' ? 'Beranda' : 'Home', href: localizedPath(locale) },
    { code: '01', label: 'RADAR — Live Workbench', href: localizedPath(locale, 'products/radar') },
    { code: '02', label: locale === 'id' ? 'Layanan (CONNECT / HOST / BUILD / RUN)' : 'Services (CONNECT / HOST / BUILD / RUN)', href: localizedPath(locale, 'services') },
    { code: '03', label: locale === 'id' ? 'Lokakarya & Catatan Lapangan' : 'Workshop & Field Notes', href: localizedPath(locale, 'workshop') },
    { code: '04', label: locale === 'id' ? 'Tentang & Manifesto' : 'About & Manifesto', href: localizedPath(locale, 'about') },
    { code: '05', label: locale === 'id' ? 'Kontak / Spill Masalah' : 'Contact / Spill the Mess', href: localizedPath(locale, 'contact') },
    { code: '99', label: locale === 'id' ? 'Studi Identitas Split-A (Hidden)' : 'Split-A Identity Studies (Hidden)', href: localizedPath(locale, 'brand-studies') },
  ]

  return (
    <>
      <header className="site-header">
        <AvatarLogo
          size={30}
          href={localizedPath(locale)}
          label={locale === 'id' ? 'Beranda AVATAR' : 'AVATAR home'}
        />
        <button
          type="button"
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label={
            locale === 'id'
              ? open
                ? 'Tutup navigasi'
                : 'Buka navigasi'
              : open
                ? 'Close navigation'
                : 'Open navigation'
          }
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav
          id="primary-navigation"
          className={open ? 'main-nav is-open' : 'main-nav'}
          aria-label={locale === 'id' ? 'Navigasi utama' : 'Main navigation'}
        >
          {t.nav.map((label, index) => {
            const slug = navSlugs[index]
            const href = localizedPath(locale, slug)
            const isCurrent = localPath === `/${slug}` || localPath.startsWith(`/${slug}/`)
            return (
              <Link
                key={label}
                href={href}
                className={isCurrent ? 'nav-link is-current' : 'nav-link'}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            )
          })}
          <Link
            className="nav-contact nav-contact-mobile"
            href={localizedPath(locale, 'contact')}
            onClick={() => setOpen(false)}
          >
            {t.start}
            <ArrowUpRight size={15} />
          </Link>
        </nav>
        <div className="header-controls">
          <Link
            className="locale-switch"
            href={localizedPath(otherLocale, localPath)}
            onClick={() => rememberLocale(otherLocale)}
            aria-label={locale === 'en' ? 'Switch language to Indonesian' : 'Ganti bahasa ke Inggris'}
          >
            {locale === 'en' ? 'ID' : 'EN'}
          </Link>
          <ThemeToggle locale={locale} />
          <Link className="nav-contact nav-contact-desktop" href={localizedPath(locale, 'contact')}>
            {t.start}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      {paletteOpen && (
        <div
          className="quick-jump-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={locale === 'id' ? 'Pintasan cepat bengkel AVATAR' : 'AVATAR workshop quick jump'}
          onClick={() => setPaletteOpen(false)}
        >
          <div className="quick-jump-box" onClick={(e) => e.stopPropagation()}>
            <div className="quick-jump-head">
              <span>AVATAR // QUICK JUMP</span>
              <button
                type="button"
                className="quick-jump-close"
                onClick={() => setPaletteOpen(false)}
                aria-label={locale === 'id' ? 'Tutup pintasan' : 'Close quick jump'}
              >
                ESC <X size={14} />
              </button>
            </div>
            <div className="quick-jump-list">
              {quickRoutes.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  className="quick-jump-item"
                  onClick={() => {
                    setPaletteOpen(false)
                    router.push(item.href)
                  }}
                >
                  <span className="quick-jump-code">{item.code}</span>
                  <span>{item.label}</span>
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
            <div className="quick-jump-foot">
              <span>UTC+7 // 06°S</span>
              <span>A-L-L-A-H.COM X AVATAR.NET.ID</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function ThemeToggle({ locale }: LocaleProps) {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark')
  }, [])
  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', next ? '#161815' : '#eae7dd')
    document.cookie = `avatar_theme=${next ? 'dark' : 'light'}; path=/; max-age=31536000; SameSite=Lax`
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={
        dark
          ? locale === 'id'
            ? 'Aktifkan tema terang'
            : 'Switch to light theme'
          : locale === 'id'
            ? 'Aktifkan tema gelap'
            : 'Switch to dark theme'
      }
      aria-pressed={dark}
    >
      {dark ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  )
}

export function SiteFooter() {
  const pathname = usePathname()
  const locale: Locale = pathname?.split('/')[1] === 'id' ? 'id' : 'en'
  const t = messages[locale]
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <AvatarLogo
          size={40}
          reversed
          href={localizedPath(locale)}
          subtitle={locale === 'id' ? 'LOKAKARYA SISTEM INDEPENDEN' : 'INDEPENDENT SYSTEMS WORKSHOP'}
          label={locale === 'id' ? 'Beranda AVATAR' : 'AVATAR home'}
        />
        <p>
          {t.footerLine1}
          <br />
          {t.footerLine2}
        </p>
        <Link className="footer-contact" href={localizedPath(locale, 'contact')}>
          {t.footerContact}
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="footer-collab" aria-label="A-L-L-A-H.COM X AVATAR.NET.ID">
        <span className="footer-collab-meta">UTC+7 // 06°S</span>
        <div className="footer-collab-mark">
          <span>A-L-L-A-H.COM</span>
          <span className="footer-collab-x" aria-hidden="true">
            X
          </span>
          <span>AVATAR.NET.ID</span>
        </div>
        <span className="footer-collab-meta">{t.built}</span>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AVATAR SYSTEMS WORKSHOP</span>
        <div>
          <span className="footer-kbd-hint" title={locale === 'id' ? 'Tekan tombol / untuk pintasan cepat' : 'Press / for quick jump'}>
            PRESS /
          </span>
          <Link href={localizedPath(locale, 'products')}>{t.products}</Link>
          <Link href={localizedPath(locale, 'services')}>{t.services}</Link>
          <Link href={localizedPath(locale, 'workshop')}>
            {locale === 'id' ? 'LOKAKARYA' : 'WORKSHOP'}
          </Link>
          <Link href={localizedPath(locale, 'about')}>{t.about}</Link>
        </div>
      </div>
    </footer>
  )
}

export function ContactForm({ locale }: LocaleProps) {
  const t = messages[locale].pages.contact
  const searchParams = useSearchParams()
  const queryTopic = searchParams.get('topic')
  const resolvedInitialTopic = resolveContactTopic(queryTopic, t.topics, t.topics[6])

  const [name, setName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [topic, setTopic] = useState<string>(resolvedInitialTopic)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [statusNote, setStatusNote] = useState<string | null>(null)

  useEffect(() => {
    setTopic(resolveContactTopic(queryTopic, t.topics, t.topics[6]))
  }, [queryTopic, locale, t.topics])

  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@avatar.net.id'

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const brief = buildMailtoBrief({
      email,
      name,
      fromEmail,
      topic,
      message,
      locale,
    })
    setStatusNote(
      locale === 'id'
        ? `Draf email disiapkan ke ${email} dengan subjek "${brief.subject}". Kalau aplikasi email belum kebuka, klik Salin draf brief.`
        : `Email draft ready for ${email} with subject "${brief.subject}". If your mail app did not open, hit Copy brief.`,
    )
    window.location.href = brief.mailtoUrl
  }

  async function handleCopyBrief() {
    const brief = buildMailtoBrief({
      email,
      name,
      fromEmail,
      topic,
      message,
      locale,
    })
    try {
      await navigator.clipboard.writeText(brief.plainText)
      setCopied(true)
      setStatusNote(
        locale === 'id'
          ? `Draf brief sudah disalin ke clipboard — tinggal tempel ke email atau chat ke ${email}.`
          : `Brief copied to clipboard — paste straight into your email app to ${email}.`,
      )
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setStatusNote(
        locale === 'id'
          ? `Browser membatasi akses clipboard. Kirim langsung ke ${email}.`
          : `Clipboard access was blocked by the browser. Send directly to ${email}.`,
      )
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <label>
        {t.formName}
        <input
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.namePlaceholder}
          required
        />
      </label>
      <label>
        {t.formEmail}
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={fromEmail}
          onChange={(e) => setFromEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
          required
        />
      </label>
      <label>
        {t.formTopic}
        <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {t.topics.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.formMessage}
        <textarea
          name="message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.messagePlaceholder}
          required
        />
      </label>
      <div className="contact-form-actions">
        <button className="button button-dark" type="submit">
          {t.submit}
          <ArrowUpRight size={17} />
        </button>
        <button className="button button-outline" type="button" onClick={() => void handleCopyBrief()}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied
            ? locale === 'id'
              ? 'Draf tersalin'
              : 'Brief copied'
            : locale === 'id'
              ? 'Salin draf brief'
              : 'Copy brief'}
        </button>
      </div>
      {statusNote && (
        <p className="form-status" role="status">
          {statusNote}
        </p>
      )}
      <p className="form-note">{t.note}</p>
    </form>
  )
}
