import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { AvatarMark } from '@/components/brand/avatar-logo'
import { locales, localizedPath, messages, type Locale } from '@/lib/i18n'

export function generateStaticParams() { return locales.map((locale) => ({ locale })) }
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
 const { locale: rawLocale } = await params
 const locale = rawLocale === 'id' ? 'id' : 'en'
 const title = locale === 'id' ? 'AVATAR — Lokakarya Sistem Independen' : 'AVATAR — Independent Systems Workshop'
 const description = locale === 'id'
  ? 'Kami membangun jaringan, server, perangkat lunak, otomasi, dan hal-hal unik di antaranya.'
  : 'We build the stuff that makes the stuff work. Networks, servers, software, automation—and the weird bits in between.'
 return {
  title: { default: title, template: '%s | AVATAR' }, description,
  alternates: { canonical: `/${locale}`, languages: { en: '/en', id: '/id', 'x-default': '/en' } },
  openGraph: { title, description, url: `/${locale}`, locale: locale === 'id' ? 'id_ID' : 'en_US', alternateLocale: locale === 'id' ? ['en_US'] : ['id_ID'], siteName: 'AVATAR', type: 'website' },
  twitter: { card: 'summary', title, description },
 }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
 const { locale: rawLocale } = await params
 if (!locales.includes(rawLocale as Locale)) notFound()
 const locale = rawLocale as Locale
 const t = messages[locale].home
 const serviceRoutes = ['services/connect', 'services/host', 'services/build', 'services/run']
 return <main>
  <section className={locale==='id'?'hero hero-id':'hero'}><div className="hero-meta"><span>{t.eyebrow}</span><span className="live-dot">{messages[locale].open}</span></div><div className="hero-main"><h1>{t.headline[0]}<br/>{t.headline[1]}<br/><span className="hero-last">{t.headline[2]}</span></h1><div className="hero-stamp"><AvatarMark size={78}/><span>FIELD<br/>BUILT<br/>SYSTEMS</span><i>AV—001</i></div></div><div className="hero-bottom"><p>{t.sub}</p><div className="hero-actions"><Link className="button button-dark" href={localizedPath(locale, 'products')}>{t.see}<ArrowUpRight size={17}/></Link><Link className="text-link" href={localizedPath(locale, 'contact')}>{t.weird}<ArrowUpRight size={16}/></Link></div></div><div className="hero-coordinate">LAT 00°00′ / SOMEWHERE ONLINE</div></section>
  <div className="ticker" aria-label={t.tickerAria}><div>{t.ticker} <span>✳</span> {t.ticker2} <span>✳</span> {t.ticker3} <span>✳</span> {t.ticker} <span>✳</span> {t.ticker2} <span>✳</span></div></div>
  <section className="manifesto section-pad"><div className="section-kicker"><span>{t.manifestoKicker}</span><span>NO. 001—004</span></div><div className="manifesto-grid"><h2>{t.manifesto[0]}<br/>{t.manifesto[1]}<br/><em>{t.manifesto[2]}</em><span className="orange-dot">.</span></h2><div className="manifesto-copy"><p>{t.manifestoCopy[0]}</p><p>{t.manifestoCopy[1]}</p><p>{t.manifestoCopy[2]}</p><p className="small-copy">{t.manifestoCopy[3]}</p></div></div><div className="manifesto-mark"><span>AVATAR / INDEPENDENT SYSTEMS WORKSHOP</span><span>BUILT FOR THE BITS BETWEEN — 2026</span></div></section>
  <section className="services-section section-pad"><div className="section-kicker"><span>{t.serviceKicker}</span><span>{locale === 'id' ? 'PERLU DIBANGUN? DIPERBAIKI? DIBUAT NORMAL?' : 'NEED IT BUILT? FIXED? LESS WEIRD?'}</span></div><div className="services-heading"><h2>{t.serviceTitle[0]}<br/><span>{t.serviceTitle[1]}</span></h2><p>{t.serviceIntro}</p></div><div className="service-list">{serviceRoutes.map((route, index)=><Link href={localizedPath(locale, route)} className="service-row" key={route}><span className="service-num">0{index+1}</span><span className="service-name">{['CONNECT','HOST','BUILD','RUN'][index]}<small>{t.categories[index]}</small></span><span className="service-description">{t.serviceBlurbs[index]}</span><ArrowUpRight className="service-arrow" size={22}/></Link>)}</div><Link className="text-link service-more" href={localizedPath(locale, 'services')}>{t.seeServices}<ArrowUpRight size={16}/></Link></section>
  <section className="product-section section-pad"><div className="section-kicker"><span>{t.productKicker}</span><span>PRODUCT FILE 001</span></div><div className="product-layout"><div className="product-copy"><p className="mono-label">{t.productEyebrow}</p><h2>{t.productTitle[0]}<br/>{t.productTitle[1]}<br/>{t.productTitle[2]}<br/><span>{t.productTitle[3]}</span></h2><p>{t.productIntro}</p><Link className="button button-acid" href={localizedPath(locale, 'products/radar')}>{t.meetRadar}<ArrowUpRight size={17}/></Link></div><RadarGraphic/></div><div className="product-bottom"><span>MIKROTIK-FIRST / OFFLINE-FIRST / YOUR DATA STAYS YOURS</span><Link href={localizedPath(locale, 'products')}>{t.see}<ArrowUpRight size={15}/></Link></div></section>
  <section className="workshop-section section-pad"><div className="section-kicker"><span>{t.workshopKicker}</span><span>{locale === 'id' ? 'STATUS MEJA KERJA: BERANTAKAN' : 'WORKBENCH STATUS: MESSY'}</span></div><div className="workshop-grid"><div className="workshop-copy"><p className="mono-label">{locale === 'id' ? 'CATATAN DARI MEJA KERJA' : 'NOTES FROM THE BENCH'}</p><h2>{t.workshopTitle[0]}<br/>{t.workshopTitle[1]}<br/><em>{t.workshopTitle[2]}</em></h2><p>{t.workshopCopy}</p><Link className="text-link" href={localizedPath(locale, 'workshop')}>{t.workshopLink}<ArrowUpRight size={16}/></Link></div><div className="workshop-print"><div className="print-crop"><AvatarMark size={146}/><span className="print-serial">A / 001 / TEST UNIT</span><span className="print-cross cross-one">+</span><span className="print-cross cross-two">+</span></div><span className="print-caption">TEST. LEARN. TRY AGAIN.<br/>DOCUMENT THE USEFUL BITS.</span></div></div></section>
  <section className="closing-cta"><div className="section-kicker"><span>{t.closingKicker}</span><span>{locale === 'id' ? 'BRIEF-NYA BOLEH UNIK' : 'THE BRIEF CAN BE WEIRD'}</span></div><h2>{t.closingTitle[0]}<br/>{t.closingTitle[1]} <span>{t.closingTitle[2]}</span></h2><div className="closing-bottom"><p>{t.closingCopy}</p><Link className="button button-acid" href={localizedPath(locale, 'contact')}>{t.closingCta}<ArrowUpRight size={17}/></Link></div><ArrowDown className="closing-arrow" size={22}/></section>
 </main>
}
function RadarGraphic(){return <div className="radar-art" role="img" aria-label="RADAR network activity visualization"><div className="radar-topline"><span>RADAR / NETWORK OBSERVATION</span><span>LOCAL VIEW</span></div><div className="radar-display"><div className="radar-rings"><i/><i/><i/><b/><span className="radar-sweep"/></div><span className="radar-point point-a"/><span className="radar-point point-b"/><span className="radar-point point-c"/><span className="radar-cross">N</span></div><div className="radar-foot"><span>YOUR INTERNET IS NOT THAT INNOCENT.</span><span>R—001</span></div></div>}
