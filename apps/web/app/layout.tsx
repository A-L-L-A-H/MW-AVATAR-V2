import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import './globals.css'

import { SiteFooter, SiteHeader } from '@/components/site-shell'

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-barlow',
  display: 'swap',
})

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-sans',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-mono',
  display: 'swap',
})

const siteOrigin = process.env.APP_URL?.trim() || 'https://avatar.net.id'

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: 'AVATAR — Independent Systems Workshop',
    template: '%s | AVATAR',
  },
  description:
    'Cheeky on the outside, clean hands in the code. Networks, servers, software, automation, and RADAR — built from UTC+7 // 06°S.',
  openGraph: {
    title: 'AVATAR — Independent Systems Workshop',
    description:
      'Slightly rogue, properly raised. Networks, servers, software, automation, and RADAR network analytics.',
    url: siteOrigin,
    siteName: 'AVATAR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AVATAR — Independent Systems Workshop',
    description:
      'Cheeky on the outside, clean hands in the code. Networks, servers, software, automation & RADAR.',
  },
  icons: { icon: '/brand/favicon.svg', apple: '/brand/avatar-icon.svg' },
}

export async function generateViewport(): Promise<Viewport> {
  const cookieStore = await cookies()
  return {
    colorScheme: 'light dark',
    themeColor: cookieStore.get('avatar_theme')?.value === 'dark' ? '#161815' : '#eae7dd',
  }
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'AVATAR Systems Workshop',
      url: 'https://avatar.net.id',
      email: 'hello@avatar.net.id',
      description:
        'Independent systems workshop building networks, private servers, custom software, automation, and RADAR MikroTik network analytics.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'RADAR by AVATAR',
      applicationCategory: 'NetworkingApplication',
      operatingSystem: 'Linux, macOS, Windows',
      description:
        'Offline-first, MikroTik-focused network activity and domain metadata analytics engine written in zero-dependency Go.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()])
  const locale = requestHeaders.get('x-app-locale') === 'id' ? 'id' : 'en'
  const theme = cookieStore.get('avatar_theme')?.value === 'dark' ? 'dark' : 'light'
  const fontClasses = `${barlowCondensed.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`

  return (
    <html lang={locale} data-theme={theme} className={fontClasses}>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
