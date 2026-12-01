import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import './globals.css'

import { SiteFooter, SiteHeader } from '@/components/site-shell'

export const metadata: Metadata = {
  metadataBase: new URL('https://avatar.net.id'),
  title: { default: 'AVATAR — Independent Systems Workshop', template: '%s | AVATAR' },
  description: 'We build the stuff that makes the stuff work. Networks, servers, software, automation—and the weird bits in between.',
  openGraph: { title: 'AVATAR — Independent Systems Workshop', description: 'A little chaos. A lot of engineering.', url: 'https://avatar.net.id', siteName: 'AVATAR', type: 'website' },
  icons: { icon: '/brand/favicon.svg', apple: '/brand/avatar-icon.svg' },
}

export async function generateViewport(): Promise<Viewport> {
  const cookieStore = await cookies()
  return {
    colorScheme: 'light dark',
    themeColor: cookieStore.get('avatar_theme')?.value === 'dark' ? '#171916' : '#eae7dd',
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()])
  const locale = requestHeaders.get('x-app-locale') === 'id' ? 'id' : 'en'
  const theme = cookieStore.get('avatar_theme')?.value === 'dark' ? 'dark' : 'light'
  return (
    <html lang={locale} data-theme={theme}>
      <body className="antialiased">
        <SiteHeader />
        {children}
        <SiteFooter />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
