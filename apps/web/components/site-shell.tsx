'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Copy, Mail, Menu, Moon, Sun, X } from 'lucide-react'
import { AvatarLogo } from '@/components/brand/avatar-logo'
import { AvatarSplitSpinner } from '@/components/brand/avatar-motion'
import { localizedPath, messages, type Locale } from '@/lib/i18n'
import { buildMailtoBrief, resolveContactTopic } from '@/lib/workshop-utils'
import {
  INQUIRY_CATEGORIES,
  INQUIRY_CATEGORY_LABELS,
  type InquiryCategory,
  type ValidatedPublicInquiry,
} from '@/lib/domain/operations'
import { getOperationsProvider } from '@/lib/repositories/provider'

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
    { code: '02', label: locale === 'id' ? 'E-ISP — Billing ISP Portabel' : 'E-ISP — Portable ISP Billing', href: localizedPath(locale, 'products/e-isp') },
    { code: '03', label: locale === 'id' ? 'CALO — AI Router Publik (5 Alias)' : 'CALO — Public AI Router (5 Aliases)', href: localizedPath(locale, 'products/calo') },
    { code: '04', label: locale === 'id' ? 'Layanan (CONNECT / HOST / BUILD / RUN)' : 'Services (CONNECT / HOST / BUILD / RUN)', href: localizedPath(locale, 'services') },
    { code: '05', label: locale === 'id' ? 'Lokakarya & Catatan Lapangan' : 'Workshop & Field Notes', href: localizedPath(locale, 'workshop') },
    { code: '06', label: locale === 'id' ? 'Tentang & Manifesto' : 'About & Manifesto', href: localizedPath(locale, 'about') },
    { code: '07', label: locale === 'id' ? 'Kontak / Spill Masalah' : 'Contact / Spill the Mess', href: localizedPath(locale, 'contact') },
    { code: 'AD', label: locale === 'id' ? 'Admin — Konsol Operasi (RBAC)' : 'Admin — Operations Console (RBAC)', href: localizedPath(locale, 'admin') },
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
              <span>AVATAR · QUICK JUMP</span>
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
              <span>ID · WIB (UTC+7) · 06°S</span>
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
      ?.setAttribute('content', next ? '#0f1012' : '#faf9f7')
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
          subtitle={locale === 'id' ? 'WARUNG OPREK INDEPENDEN' : 'INDEPENDENT WORKSHOP'}
          label={locale === 'id' ? 'Beranda AVATAR' : 'AVATAR home'}
        />
        <p>
          {t.footerLine1}{' '}
          <br />
          {t.footerLine2}
        </p>
        <Link className="footer-contact" href={localizedPath(locale, 'contact')}>
          {t.footerContact}
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="footer-collab" aria-label="A-L-L-A-H.COM X AVATAR.NET.ID">
        <span className="footer-collab-meta">06°S · WIB · MERAH PERAK</span>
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
        <span>© {new Date().getFullYear()} AVATAR · 06°S</span>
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
  const fallbackTopic = t.topics[t.topics.length - 1]
  const resolvedInitialTopic = resolveContactTopic(queryTopic, t.topics, fallbackTopic)

  const [name, setName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [organization, setOrganization] = useState('')
  const [category, setCategory] = useState<InquiryCategory>('project_proposal')
  const [topic, setTopic] = useState<string>(resolvedInitialTopic)
  const [projectScope, setProjectScope] = useState('')
  const [budgetRange, setBudgetRange] = useState('')
  const [timeline, setTimeline] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('') // Anti-bot honeypot

  const [submitting, setSubmitting] = useState(false)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [errorNote, setErrorNote] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [statusNote, setStatusNote] = useState<string | null>(null)

  useEffect(() => {
    setTopic(resolveContactTopic(queryTopic, t.topics, fallbackTopic))
  }, [queryTopic, locale, t.topics, fallbackTopic])

  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@avatar.net.id'

  function buildFullBrief() {
    const contextLines = [
      organization ? `Organization: ${organization}` : '',
      `Category: ${INQUIRY_CATEGORY_LABELS[category]}`,
      projectScope ? `Scope: ${projectScope}` : '',
      budgetRange ? `Budget: ${budgetRange}` : '',
      timeline ? `Timeline: ${timeline}` : '',
      '',
      message,
    ]
      .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
      .join('\n')

    return buildMailtoBrief({
      email,
      name,
      fromEmail,
      topic,
      message: contextLines,
      locale,
    })
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorNote(null)
    setStatusNote(null)
    setSubmitting(true)

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: fromEmail,
          organization,
          category,
          topic,
          projectScope,
          budgetRange,
          timeline,
          message,
          locale,
          website,
        }),
      })
      const payload = (await response.json()) as {
        validated?: ValidatedPublicInquiry
        error?: string
      }

      if (!response.ok || !payload.validated) {
        setErrorNote(
          payload.error ||
            (locale === 'id'
              ? 'Periksa kembali isian formulir sebelum mengirim.'
              : 'Please review the form fields before submitting.'),
        )
        return
      }

      const provider = getOperationsProvider()
      const saved = await provider.inquiries.createPublicInquiry(payload.validated)
      setSubmittedRef(saved.referenceCode)
      setStatusNote(
        locale === 'id'
          ? `Inquiry berhasil dicatat dengan kode ${saved.referenceCode}. Tim AVATAR akan meninjau dan menghubungi balik lewat ${fromEmail}.`
          : `Inquiry recorded under reference ${saved.referenceCode}. AVATAR will review it and reply to ${fromEmail}.`,
      )
      setName('')
      setFromEmail('')
      setOrganization('')
      setProjectScope('')
      setBudgetRange('')
      setTimeline('')
      setMessage('')
    } catch {
      setErrorNote(
        locale === 'id'
          ? `Koneksi penyimpanan sementara tidak tersedia. Kamu tetap bisa klik Buka draf email atau Salin draf brief agar pesanmu langsung sampai ke ${email}.`
          : `Live intake storage is temporarily unreachable. You can still use Open email draft or Copy brief to send straight to ${email}.`,
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleMailtoFallback() {
    const brief = buildFullBrief()
    setStatusNote(
      locale === 'id'
        ? `Draf email disiapkan ke ${email} dengan subjek "${brief.subject}".`
        : `Email draft ready for ${email} with subject "${brief.subject}".`,
    )
    window.location.href = brief.mailtoUrl
  }

  async function handleCopyBrief() {
    const brief = buildFullBrief()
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
    <form className="contact-form" onSubmit={(e) => void handleSubmit(e)}>
      {/* Anti-bot honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <div className="contact-form-row">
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
      </div>

      <div className="contact-form-row">
        <label>
          {locale === 'id' ? 'Organisasi / Studio (opsional)' : 'Organization / Studio (optional)'}
          <input
            name="organization"
            autoComplete="organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder={locale === 'id' ? 'Nama kantor, tim, atau proyek' : 'Office, studio, or team name'}
          />
        </label>
        <label>
          {locale === 'id' ? 'Jenis Pengajuan' : 'Inquiry Type'}
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as InquiryCategory)}
          >
            {INQUIRY_CATEGORIES.map((cat) => {
              const idLabels: Record<InquiryCategory, string> = {
                contact: 'Kontak Umum',
                project_proposal: 'Proposal Proyek',
                collaboration: 'Kolaborasi',
                partnership: 'Kemitraan',
                general: 'Umum / Lainnya',
              }
              return (
                <option key={cat} value={cat}>
                  {locale === 'id' ? idLabels[cat] : INQUIRY_CATEGORY_LABELS[cat]}
                </option>
              )
            })}
          </select>
        </label>
      </div>

      <div className="contact-form-row">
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
          {locale === 'id' ? 'Ringkasan Ruang Lingkup (opsional)' : 'Project Scope Summary (optional)'}
          <input
            name="projectScope"
            value={projectScope}
            onChange={(e) => setProjectScope(e.target.value)}
            placeholder={
              locale === 'id'
                ? 'Mis. RADAR 25 device, failover MikroTik, internal app'
                : 'e.g. RADAR for 25 devices, MikroTik failover, internal tool'
            }
          />
        </label>
      </div>

      <div className="contact-form-row">
        <label>
          {locale === 'id' ? 'Kisaran Budget (opsional)' : 'Budget Range (optional)'}
          <input
            name="budgetRange"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            placeholder={locale === 'id' ? 'Mis. IDR 15–30 jt atau belum pasti' : 'e.g. $2k–$5k or still scoping'}
          />
        </label>
        <label>
          {locale === 'id' ? 'Target Waktu (opsional)' : 'Target Timeline (optional)'}
          <input
            name="timeline"
            value={timeline}
            onChange={(e) => setTimeline(e.target.value)}
            placeholder={locale === 'id' ? 'Mis. 2 minggu / bulan depan' : 'e.g. 2 weeks / next quarter'}
          />
        </label>
      </div>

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
        <button className="button button-dark" type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <AvatarSplitSpinner size={15} label={locale === 'id' ? 'Mengirim' : 'Sending'} />
              {locale === 'id' ? 'Lagi dikirim...' : 'Sending...'}
            </>
          ) : (
            <>
              {t.submit}
              <ArrowUpRight size={17} />
            </>
          )}
        </button>
        <button className="button button-outline" type="button" onClick={handleMailtoFallback}>
          <Mail size={15} />
          {locale === 'id' ? 'Buka draf email' : 'Open email draft'}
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

      {errorNote && (
        <p className="form-status form-status-error" role="alert">
          {errorNote}
        </p>
      )}
      {statusNote && (
        <div className="form-status form-status-ok" role="status">
          {submittedRef ? <strong>REF // {submittedRef}</strong> : null}
          <p>{statusNote}</p>
        </div>
      )}
      <p className="form-note">{t.note}</p>
    </form>
  )
}
