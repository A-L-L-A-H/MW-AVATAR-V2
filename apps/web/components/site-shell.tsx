'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { AvatarLogo } from '@/components/brand/avatar-logo'
import { localizedPath, messages, type Locale } from '@/lib/i18n'

type LocaleProps = { locale: Locale }

export function SiteHeader() {
  const pathname = usePathname()
  const locale: Locale = pathname?.split('/')[1] === 'id' ? 'id' : 'en'
  const t = messages[locale]
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  const otherLocale: Locale = locale === 'en' ? 'id' : 'en'
  const localPath = (pathname ?? '/en').replace(/^\/(en|id)/, '')
  const navSlugs = ['products', 'services', 'workshop', 'about'] as const
  function rememberLocale(next: Locale) { document.cookie = `avatar_locale=${next}; path=/; max-age=31536000; SameSite=Lax` }
  return (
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
        aria-label={locale === 'id' ? (open ? 'Tutup navigasi' : 'Buka navigasi') : (open ? 'Close navigation' : 'Open navigation')}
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
  )
}

function ThemeToggle({ locale }: LocaleProps) {
  const [dark, setDark] = useState(false)
  useEffect(() => { setDark(document.documentElement.dataset.theme === 'dark') }, [])
  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#171916' : '#eae7dd')
    document.cookie = `avatar_theme=${next ? 'dark' : 'light'}; path=/; max-age=31536000; SameSite=Lax`
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={dark ? (locale === 'id' ? 'Aktifkan tema terang' : 'Switch to light theme') : (locale === 'id' ? 'Aktifkan tema gelap' : 'Switch to dark theme')}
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
        <p>{t.footerLine1}<br />{t.footerLine2}</p>
        <Link className="footer-contact" href={localizedPath(locale, 'contact')}>
          {t.footerContact}
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="footer-collab" aria-label="A-L-L-A-H.COM X AVATAR.NET.ID">
        <span className="footer-collab-meta">UTC+7 // 06°S</span>
        <div className="footer-collab-mark">
          <span>A-L-L-A-H.COM</span>
          <span className="footer-collab-x" aria-hidden="true">X</span>
          <span>AVATAR.NET.ID</span>
        </div>
        <span className="footer-collab-meta">{t.built}</span>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AVATAR SYSTEMS WORKSHOP</span>
        <div>
          <Link href={localizedPath(locale, 'products')}>{t.products}</Link>
          <Link href={localizedPath(locale, 'services')}>{t.services}</Link>
          <Link href={localizedPath(locale, 'workshop')}>{locale === 'id' ? 'LOKAKARYA' : 'WORKSHOP'}</Link>
          <Link href={localizedPath(locale, 'about')}>{t.about}</Link>
        </div>
      </div>
    </footer>
  )
}

export function ContactForm({ locale }: LocaleProps) {
  const t = messages[locale].pages.contact
  const [topic, setTopic] = useState<string>(t.topics[6])
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@avatar.net.id'
  return (
    <form className="contact-form" action={`mailto:${email}`} method="get" encType="text/plain">
      <label>{t.formName}<input name="name" autoComplete="name" placeholder={t.namePlaceholder} required /></label>
      <label>{t.formEmail}<input type="email" name="email" autoComplete="email" placeholder={t.emailPlaceholder} required /></label>
      <label>
        {t.formTopic}
        <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {t.topics.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label>{t.formMessage}<textarea name="message" rows={5} placeholder={t.messagePlaceholder} required /></label>
      <button className="button button-dark" type="submit">{t.submit}<ArrowUpRight size={17} /></button>
      <p className="form-note">{t.note}</p>
    </form>
  )
}
